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

export interface ScanRecord {
  id: string;
  repositoryId: string;
  status: 'queued' | 'parsing' | 'resolving' | 'computing' | 'completed' | 'failed';
  progress: number;
  stageMessage: string;
  decayScore?: number;
  runwayMonths?: number;
  riskTier?: 'healthy' | 'stale' | 'high_risk' | 'critical';
  metrics?: {
    totalDependencies: number;
    directDependencies: number;
    transitiveDependencies: number;
    yankedCount: number;
    staleCount: number;
    deprecatedCount: number;
  };
  hazardBreakdown?: HazardBreakdown;
  graph?: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
  repository?: RepositoryRecord;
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
  manifestType: string;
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
