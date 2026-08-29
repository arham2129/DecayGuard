export type ManifestType = 'requirements.txt' | 'pyproject.toml';

export interface ManifestRequirement {
  name: string;
  rawConstraint: string;
  operator: '==' | '>=' | '<=' | '~=' | '!=' | '>' | '<' | 'unpinned';
  version: string | null;
  environmentMarker?: string;
  isDirect: boolean;
}

export interface PyPIReleaseInfo {
  version: string;
  uploadTime: string;
  isYanked: boolean;
  yankedReason?: string;
}

export interface PyPIDependencyMetadata {
  name: string;
  summary: string;
  latestVersion: string;
  latestReleaseDate: string;
  releases: PyPIReleaseInfo[];
  requiresPython: string | null;
  classifiers: string[];
  isDeprecated: boolean;
  deprecationReason?: string;
  requiresDist?: string[];
}

export interface GraphNode {
  id: string;
  name: string;
  resolvedVersion: string;
  constraint: string;
  isDirect: boolean;
  depth: number;
  decayScore: number;
  riskTier: 'healthy' | 'stale' | 'high_risk' | 'critical';
  daysSinceLastRelease: number;
  isYanked: boolean;
  yankedReason?: string;
  isDeprecated: boolean;
  requiresPython: string | null;
  parentName?: string;
  penalties: {
    staleness: number;
    yanked: number;
    deprecated: number;
    rigidity: number;
    transitive: number;
  };
  remediation?: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

export interface HazardMilestone {
  horizonMonths: number;
  survivalProbability: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  projectedBreakPoints: string[];
}

export interface HazardBreakdown {
  horizon6m: HazardMilestone;
  horizon12m: HazardMilestone;
  horizon24m: HazardMilestone;
  horizon36m: HazardMilestone;
}

export interface DecayScoreResult {
  decayScore: number;
  runwayMonths: number;
  riskTier: 'healthy' | 'stale' | 'high_risk' | 'critical';
  summary: string;
  penalties: {
    dependencyPenalties: number;
    runtimePenalty: number;
    graphFragilityPenalty: number;
  };
  metrics: {
    totalDependencies: number;
    directDependencies: number;
    transitiveDependencies: number;
    yankedCount: number;
    staleCount: number;
    deprecatedCount: number;
  };
  hazardBreakdown: HazardBreakdown;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface ScanRecord {
  id: string;
  repositoryId: string;
  status: 'queued' | 'parsing' | 'resolving' | 'computing' | 'completed' | 'failed';
  progress: number;
  stageMessage: string;
  decayScore?: number;
  runwayMonths?: number;
  riskTier?: 'healthy' | 'stale' | 'high_risk' | 'critical';
  metrics?: DecayScoreResult['metrics'];
  hazardBreakdown?: HazardBreakdown;
  graph?: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
  errorMessage?: string;
  durationMs?: number;
  createdAt: string;
  completedAt?: string;
}

export interface RepositoryRecord {
  id: string;
  githubUrl: string;
  owner: string;
  name: string;
  defaultBranch: string;
  manifestType: ManifestType;
  manifestPath: string;
  lastScannedAt: string | null;
  currentDecayScore: number | null;
  currentRunwayMonths: number | null;
  currentRiskTier: 'healthy' | 'stale' | 'high_risk' | 'critical' | null;
  totalScans: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScoreHistoryPoint {
  id: string;
  scanId: string;
  recordedAt: string;
  decayScore: number;
  runwayMonths: number;
  totalDependencies: number;
  yankedCount: number;
}
