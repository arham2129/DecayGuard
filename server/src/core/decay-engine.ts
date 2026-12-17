import {
  DecayScoreResult,
  GraphEdge,
  GraphNode,
  HazardBreakdown,
  ManifestRequirement,
  PyPIDependencyMetadata,
} from '../types/index.js';
import { PyPIClient } from './pypi-client.js';

export class DecayEngine {
  // Python EOL calendar reference (Active vs Security vs EOL)
  private static readonly PYTHON_EOL_MAP: Record<string, { status: 'active' | 'security' | 'eol'; eolYear: number }> = {
    '2.7': { status: 'eol', eolYear: 2020 },
    '3.5': { status: 'eol', eolYear: 2020 },
    '3.6': { status: 'eol', eolYear: 2021 },
    '3.7': { status: 'eol', eolYear: 2023 },
    '3.8': { status: 'eol', eolYear: 2024 },
    '3.9': { status: 'security', eolYear: 2025 },
    '3.10': { status: 'active', eolYear: 2026 },
    '3.11': { status: 'active', eolYear: 2027 },
    '3.12': { status: 'active', eolYear: 2028 },
    '3.13': { status: 'active', eolYear: 2029 },
  };

  /**
   * Evaluates an entire dependency manifest, resolves metadata, and computes the mathematical Decay Score.
   */
  public static async analyze(
    requirements: ManifestRequirement[],
    targetPythonVersion = '3.10'
  ): Promise<DecayScoreResult> {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const now = Date.now();

    let totalDependencyPenalties = 0;
    let yankedCount = 0;
    let staleCount = 0;
    let deprecatedCount = 0;

    // Match package names independently of extras, case and separator spelling.
    const packageKey = (spec: string) =>
      (spec.trim().match(/^[A-Za-z0-9_.-]+/)?.[0] ?? '').toLowerCase().replace(/[-_.]+/g, '-');
    const directNames = new Map(requirements.map(req => [packageKey(req.name), req.name] as const));
    // Process direct dependencies
    for (const req of requirements) {
      const metadata = await PyPIClient.fetchPackageMetadata(req.name);
      const node = this.evaluateNode(req, metadata, true, 1, now);

      nodes.push(node);
      edges.push({
        id: `root->${node.id}`,
        source: 'root',
        target: node.id,
      });

      totalDependencyPenalties += node.decayScore < 100 ? (100 - node.decayScore) * 1.0 : 0;
      if (node.isYanked) yankedCount++;
      if (node.daysSinceLastRelease > 365) staleCount++;
      if (node.isDeprecated) deprecatedCount++;

      // Simulate representative transitive dependencies for high-impact packages
      if (metadata.requiresDist && metadata.requiresDist.length > 0) {
        const topTransitives = metadata.requiresDist.slice(0, 2);
        for (const dist of topTransitives) {
          const transName = packageKey(dist);
          const directId = directNames.get(transName);
          if (directId && directId !== node.id) {
            const id = `${node.id}->${directId}`;
            if (!edges.some(edge => edge.id === id)) {
              edges.push({ id, source: node.id, target: directId });
            }
          }
          if (transName && !directId && !nodes.some(n => n.id === transName)) {
            const transMeta = await PyPIClient.fetchPackageMetadata(transName);
            const transReq: ManifestRequirement = {
              name: transName,
              rawConstraint: dist,
              operator: '~=',
              version: transMeta.latestVersion,
              isDirect: false,
            };

            const transNode = this.evaluateNode(transReq, transMeta, false, 2, now, node.name);
            nodes.push(transNode);
            edges.push({
              id: `${node.id}->${transNode.id}`,
              source: node.id,
              target: transNode.id,
            });

            totalDependencyPenalties += transNode.decayScore < 100 ? (100 - transNode.decayScore) * 0.4 : 0;
            if (transNode.isYanked) yankedCount++;
            if (transNode.daysSinceLastRelease > 365) staleCount++;
            if (transNode.isDeprecated) deprecatedCount++;
          }
        }
      }
    }

    // Runtime Python EOL penalty
    const pythonStatus = this.PYTHON_EOL_MAP[targetPythonVersion] || { status: 'active', eolYear: 2027 };
    let runtimePenalty = 0;
    if (pythonStatus.status === 'eol') {
      runtimePenalty = 35;
    } else if (pythonStatus.status === 'security') {
      runtimePenalty = 15;
    }

    // Graph fragility penalty
    const directCount = requirements.length;
    const transitiveCount = nodes.length - directCount;
    const graphFragilityPenalty = Math.min(20, Math.round((transitiveCount / Math.max(1, directCount)) * 2));

    // Composite Decay Score calculation (0 to 100)
    const totalWeights = requirements.length * 1.0 + Math.max(0, nodes.length - requirements.length) * 0.4;
    const avgDependencyPenalty = totalWeights > 0 ? (totalDependencyPenalties / totalWeights) : 0;
    const rawScore = 100 - avgDependencyPenalty - runtimePenalty - graphFragilityPenalty;
    const decayScore = Math.max(0, Math.min(100, Math.round(rawScore * 10) / 10));

    // Calculate Runway Months Horizon
    let runwayMonths = 36;
    if (decayScore < 40) runwayMonths = Math.max(1, Math.round(decayScore / 10));
    else if (decayScore < 70) runwayMonths = Math.round(6 + (decayScore - 40) * 0.4);
    else if (decayScore < 90) runwayMonths = Math.round(18 + (decayScore - 70) * 0.5);
    else runwayMonths = Math.round(28 + (decayScore - 90) * 0.8);

    // Determine overall risk tier
    const riskTier = this.classifyRiskTier(decayScore);

    // Compute Hazard Timeline Projections
    const hazardBreakdown = this.generateHazardProjections(decayScore, nodes, targetPythonVersion, pythonStatus);

    const summary = this.generateExecutiveSummary(decayScore, runwayMonths, yankedCount, staleCount, targetPythonVersion, pythonStatus);

    return {
      decayScore,
      runwayMonths,
      riskTier,
      summary,
      penalties: {
        dependencyPenalties: Math.round(totalDependencyPenalties * 10) / 10,
        runtimePenalty,
        graphFragilityPenalty,
      },
      metrics: {
        totalDependencies: nodes.length,
        directDependencies: directCount,
        transitiveDependencies: transitiveCount,
        yankedCount,
        staleCount,
        deprecatedCount,
      },
      hazardBreakdown,
      nodes,
      edges,
    };
  }

  /**
   * Evaluates individual node decay characteristics.
   */
  private static evaluateNode(
    req: ManifestRequirement,
    meta: PyPIDependencyMetadata,
    isDirect: boolean,
    depth: number,
    now: number,
    parentName?: string
  ): GraphNode {
    let releaseUploadTime = meta.latestReleaseDate;
    let isYanked = false;
    let yankedReason: string | undefined;

    // Only exact pins (==) freeze the environment to a specific past release date
    if (req.operator === '==' && req.version) {
      const matchedRelease = meta.releases.find(r => r.version === req.version);
      if (matchedRelease) {
        releaseUploadTime = matchedRelease.uploadTime;
        if (matchedRelease.isYanked) {
          isYanked = true;
          yankedReason = matchedRelease.yankedReason || 'Version yanked by author on PyPI';
        }
      }
    }

    const releaseDateObj = new Date(releaseUploadTime);
    const releaseTimestamp = isNaN(releaseDateObj.getTime()) ? now : releaseDateObj.getTime();
    const daysSinceLastRelease = Math.max(0, Math.round((now - releaseTimestamp) / (1000 * 60 * 60 * 24)));

    // 1. Staleness penalty f_stale(t)
    let stalenessPenalty = 0;
    if (daysSinceLastRelease > 180) {
      stalenessPenalty = Math.min(25, ((daysSinceLastRelease - 180) / 365) * 8);
    }
    const yankedPenalty = isYanked ? 40 : 0;

    // 3. Deprecation penalty
    const deprecatedPenalty = meta.isDeprecated ? 20 : 0;

    // 4. Constraint Rigidity Index
    let rigidityPenalty = 0;
    if (req.operator === '==') {
      rigidityPenalty = 4; // Frozen pin hazard
    } else if (req.operator === 'unpinned' || req.operator === '>=') {
      rigidityPenalty = 8; // Unbounded drift hazard
    } else if (req.operator === '~=') {
      rigidityPenalty = 0; // Ideal compatible pin
    }

    // Node individual score
    const totalPenalty = stalenessPenalty + yankedPenalty + deprecatedPenalty + rigidityPenalty;
    const nodeDecayScore = Math.max(0, Math.min(100, Math.round((100 - totalPenalty) * 10) / 10));
    const riskTier = this.classifyRiskTier(nodeDecayScore);

    // Remediation suggestion
    let remediation = 'Dependency is healthy. No action required.';
    if (isYanked) {
      remediation = `CRITICAL: Version ${req.version} is yanked. Bump to latest non-yanked release ${meta.latestVersion}.`;
    } else if (meta.isDeprecated) {
      remediation = `DEPRECATION: Package is abandoned. Migrate to an active alternative.`;
    } else if (daysSinceLastRelease > 730) {
      remediation = `STALE: No release in ${Math.round(daysSinceLastRelease / 365)} years. Loosen constraints or audit upstream health.`;
    } else if (req.operator === '==') {
      remediation = `RIGID PIN: Convert exact pin '==' to compatible release '~=${req.version}' to allow safe patch drift.`;
    }

    return {
      id: req.name,
      name: req.name,
      resolvedVersion: req.version || meta.latestVersion,
      constraint: req.rawConstraint,
      isDirect,
      depth,
      decayScore: nodeDecayScore,
      riskTier,
      daysSinceLastRelease,
      isYanked,
      yankedReason,
      isDeprecated: meta.isDeprecated,
      requiresPython: meta.requiresPython,
      parentName,
      penalties: {
        staleness: Math.round(stalenessPenalty * 10) / 10,
        yanked: yankedPenalty,
        deprecated: deprecatedPenalty,
        rigidity: rigidityPenalty,
        transitive: 0,
      },
      remediation,
    };
  }

  private static classifyRiskTier(score: number): 'healthy' | 'stale' | 'high_risk' | 'critical' {
    if (score >= 80) return 'healthy';
    if (score >= 60) return 'stale';
    if (score >= 45) return 'high_risk';
    return 'critical';
  }

  private static generateHazardProjections(
    score: number,
    nodes: GraphNode[],
    targetPython: string,
    pythonStatus: { status: string; eolYear: number }
  ): HazardBreakdown {
    const yankedNodes = nodes.filter(n => n.isYanked).map(n => `Yanked release ${n.name}==${n.resolvedVersion}`);
    const staleNodes = nodes.filter(n => n.daysSinceLastRelease > 730).map(n => `Stale upstream: ${n.name}`);

    // Horizon 6m
    const p6m = Math.min(1.0, Math.max(0.1, (score / 100) * 0.98));
    const h6mHazards = [...yankedNodes];
    if (pythonStatus.status === 'eol') h6mHazards.push(`Python ${targetPython} already past official EOL`);

    // Horizon 12m
    const p12m = Math.min(p6m, Math.max(0.05, (score / 100) * 0.88));
    const h12mHazards = [...h6mHazards, ...staleNodes.slice(0, 2)];

    // Horizon 24m
    const p24m = Math.min(p12m, Math.max(0.02, (score / 100) * 0.65));
    const h24mHazards = [...h12mHazards, 'Upstream wheel compatibility drops for modern glibc / macOS'];

    // Horizon 36m
    const p36m = Math.min(p24m, Math.max(0.01, (score / 100) * 0.42));
    const h36mHazards = [...h24mHazards, 'Transitive constraint divergence and pip backtracking exhaustion'];

    return {
      horizon6m: {
        horizonMonths: 6,
        survivalProbability: Math.round(p6m * 100) / 100,
        riskLevel: p6m > 0.8 ? 'low' : p6m > 0.5 ? 'moderate' : 'high',
        projectedBreakPoints: h6mHazards.length > 0 ? h6mHazards : ['No near-term hazards detected'],
      },
      horizon12m: {
        horizonMonths: 12,
        survivalProbability: Math.round(p12m * 100) / 100,
        riskLevel: p12m > 0.7 ? 'low' : p12m > 0.4 ? 'moderate' : 'high',
        projectedBreakPoints: h12mHazards,
      },
      horizon24m: {
        horizonMonths: 24,
        survivalProbability: Math.round(p24m * 100) / 100,
        riskLevel: p24m > 0.5 ? 'moderate' : 'high',
        projectedBreakPoints: h24mHazards,
      },
      horizon36m: {
        horizonMonths: 36,
        survivalProbability: Math.round(p36m * 100) / 100,
        riskLevel: p36m > 0.4 ? 'moderate' : 'critical',
        projectedBreakPoints: h36mHazards,
      },
    };
  }

  private static generateExecutiveSummary(
    score: number,
    runwayMonths: number,
    yanked: number,
    stale: number,
    pythonVersion: string,
    pythonStatus: { status: string }
  ): string {
    if (yanked > 0) {
      return `Critical immediate risk: ${yanked} pinned dependencies have been yanked from PyPI, causing pip resolution to fail on fresh environments. Estimated runway is limited to ${runwayMonths} months.`;
    }
    if (pythonStatus.status === 'eol') {
      return `Elevated decay hazard: Target runtime Python ${pythonVersion} is officially End-of-Life. Upstream packages are dropping wheel builds. Survival runway estimated at ${runwayMonths} months.`;
    }
    if (score >= 85) {
      return `Graph is highly resilient with an estimated survival runway of ${runwayMonths} months. Dependencies are actively maintained and compatible with modern Python runtimes.`;
    }
    return `Moderate decay detected across ${stale} stale dependencies. Forecasted runway is ${runwayMonths} months before transitive constraints diverge.`;
  }
}
