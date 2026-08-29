# DecayGuard REST & SSE API Reference

Base Endpoint: `/api/v1`

---

### 1. Trigger Repository Scan
- **Route:** `POST /api/v1/scans`
- **Request Headers:** `Content-Type: application/json`
- **Request Body:**
```json
{
  "githubUrl": "https://github.com/pytorch/vision",
  "manifestPath": "requirements.txt",
  "pythonVersion": "3.10"
}
```
- **Response (`202 Accepted`):**
```json
{
  "scanId": "7e3b6f21-9952-4f2a-892f-bcfb2b7194a0",
  "repositoryId": "demo-pytorch-active",
  "status": "queued",
  "streamUrl": "/api/v1/scans/7e3b6f21-9952-4f2a-892f-bcfb2b7194a0/stream",
  "createdAt": "2026-08-29T21:40:00Z"
}
```

---

### 2. Live SSE Progress Stream
- **Route:** `GET /api/v1/scans/:id/stream`
- **Response Headers:** `Content-Type: text/event-stream`
- **Event Protocol:**
  - `event: progress` — `{"stage": "fetching_pypi", "progress": 40, "message": "Parsed 12 direct dependencies"}`
  - `event: complete` — `{"scanId": "...", "decayScore": 92.4, "runwayMonths": 30, "status": "completed"}`

---

### 3. Fetch Scan Details & Dependency DAG
- **Route:** `GET /api/v1/scans/:id`
- **Response (`200 OK`):**
```json
{
  "id": "7e3b6f21-9952-4f2a-892f-bcfb2b7194a0",
  "repositoryId": "demo-pytorch-active",
  "status": "completed",
  "decayScore": 92.4,
  "runwayMonths": 30,
  "riskTier": "healthy",
  "metrics": {
    "totalDependencies": 19,
    "directDependencies": 6,
    "transitiveDependencies": 13,
    "yankedCount": 0,
    "staleCount": 0
  },
  "hazardBreakdown": {
    "horizon6m": { "survivalProbability": 0.98, "riskLevel": "low", "projectedBreakPoints": [] },
    "horizon12m": { "survivalProbability": 0.88, "riskLevel": "low", "projectedBreakPoints": [] },
    "horizon24m": { "survivalProbability": 0.68, "riskLevel": "moderate", "projectedBreakPoints": [] },
    "horizon36m": { "survivalProbability": 0.45, "riskLevel": "moderate", "projectedBreakPoints": [] }
  },
  "graph": {
    "nodes": [
      {
        "id": "torch",
        "name": "torch",
        "resolvedVersion": "2.4.0",
        "constraint": "torch>=2.0.0",
        "isDirect": true,
        "decayScore": 98.0,
        "riskTier": "healthy",
        "daysSinceLastRelease": 15,
        "isYanked": false,
        "isDeprecated": false
      }
    ],
    "edges": [
      { "id": "root->torch", "source": "root", "target": "torch" }
    ]
  }
}
```

---

### 4. Dynamic SVG Repository Health Badge
- **Route:** `GET /api/v1/badge/:repoId.svg`
- **Response Headers:** `Content-Type: image/svg+xml`, `Cache-Control: public, max-age=3600`
- **Visual:** Returns clean vector badge with live score and colorblind-safe styling.
