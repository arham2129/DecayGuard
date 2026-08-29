import cors from 'cors';
import express, { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { SecurityGuard } from './core/security.js';
import { Database } from './storage/db.js';
import { RepositoryRecord, ScanRecord } from './types/index.js';
import { ScanWorker } from './worker/scan-worker.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// 1. Health & Telemetry Endpoint
app.get('/api/v1/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'DecayGuard Core API & Ingestion Engine',
    version: '1.0.0',
    metrics: {
      uptimeSeconds: Math.round(process.uptime()),
      memoryUsageMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
      activeRepositories: Database.listRepositories().length,
    },
  });
});

// 2. Trigger Scan
app.post('/api/v1/scans', async (req: Request, res: Response) => {
  const { githubUrl, manifestPath = 'requirements.txt', pythonVersion = '3.10', inlineManifestContent } = req.body;

  let validatedOwner = 'custom';
  let validatedRepo = 'manifest';

  if (githubUrl) {
    const parsed = SecurityGuard.validateGitHubUrl(githubUrl);
    if (!parsed.isValid || !parsed.owner || !parsed.repo) {
      return res.status(400).json({ error: parsed.error || 'Invalid GitHub repository URL' });
    }
    validatedOwner = parsed.owner;
    validatedRepo = parsed.repo;
  }

  // Find or create repository
  let repo = githubUrl ? Database.findRepositoryByUrl(githubUrl) : undefined;
  if (!repo) {
    const repoId = uuidv4();
    repo = {
      id: repoId,
      githubUrl: githubUrl || `https://github.com/${validatedOwner}/${validatedRepo}`,
      owner: validatedOwner,
      name: validatedRepo,
      defaultBranch: 'main',
      manifestType: manifestPath.endsWith('.toml') ? 'pyproject.toml' : 'requirements.txt',
      manifestPath,
      lastScannedAt: null,
      currentDecayScore: null,
      currentRunwayMonths: null,
      currentRiskTier: null,
      totalScans: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    Database.saveRepository(repo);
  }

  const scanId = uuidv4();
  const scanRecord: ScanRecord = {
    id: scanId,
    repositoryId: repo.id,
    status: 'queued',
    progress: 5,
    stageMessage: 'Scan queued in worker engine',
    createdAt: new Date().toISOString(),
  };

  Database.saveScan(scanRecord);

  // Trigger worker asynchronously
  setTimeout(() => {
    ScanWorker.executeScan(
      scanId,
      repo!.id,
      repo!.githubUrl,
      manifestPath,
      pythonVersion,
      inlineManifestContent
    ).catch(err => {
      console.error(`[Worker Error] Scan ${scanId} failed:`, err);
    });
  }, 50);

  return res.status(202).json({
    scanId,
    repositoryId: repo.id,
    status: 'queued',
    streamUrl: `/api/v1/scans/${scanId}/stream`,
    createdAt: scanRecord.createdAt,
  });
});

// 3. SSE Live Progress Stream Endpoint
app.get('/api/v1/scans/:id/stream', (req: Request, res: Response) => {
  const scanId = req.params.id;
  const scan = Database.getScan(scanId);

  if (!scan) {
    return res.status(404).json({ error: 'Scan not found' });
  }

  // Set SSE HTTP headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  // Send initial state
  res.write(`event: progress\ndata: ${JSON.stringify({ stage: scan.status, progress: scan.progress, message: scan.stageMessage })}\n\n`);

  if (scan.status === 'completed') {
    res.write(`event: complete\ndata: ${JSON.stringify({ scanId: scan.id, decayScore: scan.decayScore, runwayMonths: scan.runwayMonths, status: 'completed' })}\n\n`);
    return res.end();
  }

  // Subscribe to worker live events
  const unsubscribe = ScanWorker.subscribe(scanId, (payload) => {
    if (payload.stage === 'complete' || payload.stage === 'error') {
      res.write(`event: ${payload.stage}\ndata: ${JSON.stringify(payload)}\n\n`);
      unsubscribe();
      res.end();
    } else {
      res.write(`event: progress\ndata: ${JSON.stringify(payload)}\n\n`);
    }
  });

  req.on('close', () => {
    unsubscribe();
  });
});

// 4. Get Scan Record
app.get('/api/v1/scans/:id', (req: Request, res: Response) => {
  const scan = Database.getScan(req.params.id);
  if (!scan) {
    return res.status(404).json({ error: 'Scan not found' });
  }

  const repo = Database.getRepository(scan.repositoryId);
  return res.json({
    ...scan,
    repository: repo,
  });
});

// 5. List Tracked Repositories
app.get('/api/v1/repos', (req: Request, res: Response) => {
  const repos = Database.listRepositories();
  return res.json({ repositories: repos });
});

// 6. Get Repository Detail
app.get('/api/v1/repos/:id', (req: Request, res: Response) => {
  const repo = Database.getRepository(req.params.id);
  if (!repo) {
    return res.status(404).json({ error: 'Repository not found' });
  }

  const history = Database.getHistory(repo.id);
  return res.json({
    repository: repo,
    history,
  });
});

// 7. Get Longitudinal History
app.get('/api/v1/repos/:id/history', (req: Request, res: Response) => {
  const repo = Database.getRepository(req.params.id);
  if (!repo) {
    return res.status(404).json({ error: 'Repository not found' });
  }

  const history = Database.getHistory(repo.id);
  return res.json({
    repositoryId: repo.id,
    history,
  });
});

// 8. Live Embeddable SVG Badge Endpoint
app.get('/api/v1/badge/:id.svg', (req: Request, res: Response) => {
  const repoId = req.params.id;
  const repo = Database.getRepository(repoId);

  const score = repo?.currentDecayScore !== null && repo?.currentDecayScore !== undefined
    ? Math.round(repo.currentDecayScore)
    : 85;
  const runway = repo?.currentRunwayMonths ?? 24;

  let badgeColor = '#0f766e'; // Teal / Healthy
  let statusText = `${score}/100 · ${runway}mo runway`;

  if (score < 40) {
    badgeColor = '#e11d48'; // Red / Critical
  } else if (score < 70) {
    badgeColor = '#d97706'; // Amber / Stale
  } else if (score < 85) {
    badgeColor = '#0284c7'; // Blue / Moderate
  }

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="210" height="24" role="img" aria-label="decayguard: ${statusText}">
  <title>DecayGuard: ${statusText}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="210" height="24" rx="4" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="80" height="24" fill="#1e293b"/>
    <rect x="80" width="130" height="24" fill="${badgeColor}"/>
    <rect width="210" height="24" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="11">
    <text aria-hidden="true" x="40" y="16" fill="#010101" fill-opacity=".3">decayguard</text>
    <text x="40" y="15">decayguard</text>
    <text aria-hidden="true" x="145" y="16" fill="#010101" fill-opacity=".3">${statusText}</text>
    <text x="145" y="15">${statusText}</text>
  </g>
</svg>`.trim();

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  return res.send(svg);
});

app.listen(PORT, () => {
  console.log(`[DecayGuard API] Server listening on http://localhost:${PORT}`);
});
