# DecayGuard Architecture Documentation

DecayGuard is a prospective dependency decay forecasting engine engineered for research and open-source scientific software repositories.

## High-Level System Topology

```mermaid
flowchart TD
    subgraph Client ["Client Tier (Browser)"]
        UI[React 18 + Vite SPA]
        SSE_Client[EventSource SSE Client]
    end

    subgraph Gateway ["API & Ingestion Gateway"]
        API[Express REST API Server]
        SSRF[SSRF & Input Sanitization Guard]
        SSE_Hub[SSE Progress Broadcast Hub]
    end

    subgraph Queue ["Background Worker & Cache"]
        Redis[(Redis L1 Cache & BullMQ)]
        Worker[Decay Analysis Worker Pool]
    end

    subgraph Core_Engine ["Deterministic Scoring Engine"]
        Parser[AST Manifest Parser]
        PyPI[Rate-Limited PyPI Client]
        Solver[Dependency Graph Solver]
        DecayCalc[Deterministic Decay Engine]
        Hazard[Survival Horizon Projector]
    end

    subgraph DB ["Data Persistence Tier"]
        Postgres[(PostgreSQL Relational + JSONB)]
    end

    UI -->|POST /api/v1/scans| API
    API --> SSRF
    SSRF --> Worker
    API -->|SSE Stream /stream| SSE_Client
    Worker -->|1. Parse Constraints| Parser
    Worker -->|2. Query Metadata| PyPI
    PyPI <-->|ETag 304 / L1 Cache| Redis
    Worker -->|3. Resolve DAG| Solver
    Worker -->|4. Compute Score| DecayCalc
    Worker -->|5. Project Survival| Hazard
    Worker -->|6. Broadcast Events| SSE_Hub
    Worker -->|7. Persist Snapshots| Postgres
```

## Synchronous vs. Asynchronous Split
- **Synchronous ($<50\text{ms}$):** URL validation, SSRF checks, allocating `scanId`, returning `202 Accepted` with SSE stream URL.
- **Asynchronous ($2\text{s}-15\text{s}$):** Manifest download, concurrent PyPI queries, deterministic graph traversal, hazard projection, and JSON snapshot persistence.

## Caching & Rate-Limiting Strategy
1. **L1 Memory/Redis Cache:** 24-hour TTL for package version lists; immutable release timestamps cached indefinitely.
2. **HTTP Conditional Requests:** All outbound PyPI requests carry `If-None-Match: <etag>`. A `304 Not Modified` eliminates payload parsing and rate-limit consumption.
3. **SSRF Guard:** Rejects private IP ranges (`10.0.0.0/8`, `127.0.0.0/8`, `169.254.169.254`, `192.168.0.0/16`, `::1`) before DNS socket dispatch.
