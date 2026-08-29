import { RepositoryRecord, ScanRecord, ScoreHistoryPoint } from '../types/index.js';

/**
 * High-performance in-memory and persistence data store for DecayGuard.
 * Seeded with canonical scientific and machine learning research benchmark repositories.
 */
export class Database {
  private static repositories = new Map<string, RepositoryRecord>();
  private static scans = new Map<string, ScanRecord>();
  private static history = new Map<string, ScoreHistoryPoint[]>();

  static {
    this.seedDemoData();
  }

  public static seedDemoData() {
    // 1. Modern Active PyTorch ML Repo
    const repo1: RepositoryRecord = {
      id: 'demo-pytorch-active',
      githubUrl: 'https://github.com/pytorch/vision',
      owner: 'pytorch',
      name: 'vision',
      defaultBranch: 'main',
      manifestType: 'requirements.txt',
      manifestPath: 'requirements.txt',
      lastScannedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      currentDecayScore: 92.4,
      currentRunwayMonths: 30,
      currentRiskTier: 'healthy',
      totalScans: 4,
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 2. Legacy 2019 Computer Vision Research Baseline (High Decay)
    const repo2: RepositoryRecord = {
      id: 'demo-legacy-cv-2019',
      githubUrl: 'https://github.com/academic-lab/cvpr2019-baseline',
      owner: 'academic-lab',
      name: 'cvpr2019-baseline',
      defaultBranch: 'master',
      manifestType: 'requirements.txt',
      manifestPath: 'requirements.txt',
      lastScannedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
      currentDecayScore: 34.0,
      currentRunwayMonths: 3,
      currentRiskTier: 'critical',
      totalScans: 2,
      createdAt: new Date(Date.now() - 86400000 * 60).toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 3. Stale Data Science Pipeline (Moderate Decay)
    const repo3: RepositoryRecord = {
      id: 'demo-stale-nlp-pipeline',
      githubUrl: 'https://github.com/research-benchmarks/bio-ner-pipeline',
      owner: 'research-benchmarks',
      name: 'bio-ner-pipeline',
      defaultBranch: 'main',
      manifestType: 'requirements.txt',
      manifestPath: 'requirements.txt',
      lastScannedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
      currentDecayScore: 68.5,
      currentRunwayMonths: 14,
      currentRiskTier: 'stale',
      totalScans: 3,
      createdAt: new Date(Date.now() - 86400000 * 45).toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.repositories.set(repo1.id, repo1);
    this.repositories.set(repo2.id, repo2);
    this.repositories.set(repo3.id, repo3);

    // Seed historical score trends
    this.history.set(repo1.id, [
      { id: 'h1', scanId: 's1', recordedAt: new Date(Date.now() - 86400000 * 30).toISOString(), decayScore: 96.0, runwayMonths: 34, totalDependencies: 16, yankedCount: 0 },
      { id: 'h2', scanId: 's2', recordedAt: new Date(Date.now() - 86400000 * 15).toISOString(), decayScore: 94.2, runwayMonths: 32, totalDependencies: 18, yankedCount: 0 },
      { id: 'h3', scanId: 's3', recordedAt: new Date(Date.now() - 3600000 * 4).toISOString(), decayScore: 92.4, runwayMonths: 30, totalDependencies: 19, yankedCount: 0 },
    ]);

    this.history.set(repo2.id, [
      { id: 'h4', scanId: 's4', recordedAt: new Date(Date.now() - 86400000 * 60).toISOString(), decayScore: 58.0, runwayMonths: 12, totalDependencies: 14, yankedCount: 0 },
      { id: 'h5', scanId: 's5', recordedAt: new Date(Date.now() - 3600000 * 12).toISOString(), decayScore: 34.0, runwayMonths: 3, totalDependencies: 14, yankedCount: 1 },
    ]);

    this.history.set(repo3.id, [
      { id: 'h6', scanId: 's6', recordedAt: new Date(Date.now() - 86400000 * 45).toISOString(), decayScore: 82.0, runwayMonths: 24, totalDependencies: 22, yankedCount: 0 },
      { id: 'h7', scanId: 's7', recordedAt: new Date(Date.now() - 86400000 * 20).toISOString(), decayScore: 74.0, runwayMonths: 18, totalDependencies: 24, yankedCount: 0 },
      { id: 'h8', scanId: 's8', recordedAt: new Date(Date.now() - 3600000 * 24).toISOString(), decayScore: 68.5, runwayMonths: 14, totalDependencies: 25, yankedCount: 0 },
    ]);
  }

  // Repository Methods
  public static getRepository(id: string): RepositoryRecord | undefined {
    return this.repositories.get(id);
  }

  public static findRepositoryByUrl(url: string): RepositoryRecord | undefined {
    const cleanUrl = url.trim().toLowerCase();
    for (const repo of this.repositories.values()) {
      if (repo.githubUrl.toLowerCase() === cleanUrl) {
        return repo;
      }
    }
    return undefined;
  }

  public static listRepositories(): RepositoryRecord[] {
    return Array.from(this.repositories.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  public static saveRepository(repo: RepositoryRecord): void {
    this.repositories.set(repo.id, repo);
  }

  // Scan Methods
  public static getScan(id: string): ScanRecord | undefined {
    return this.scans.get(id);
  }

  public static saveScan(scan: ScanRecord): void {
    this.scans.set(scan.id, scan);
  }

  // History Methods
  public static getHistory(repoId: string): ScoreHistoryPoint[] {
    return this.history.get(repoId) || [];
  }

  public static addHistoryPoint(repoId: string, point: ScoreHistoryPoint): void {
    const list = this.history.get(repoId) || [];
    list.push(point);
    this.history.set(repoId, list);
  }
}
