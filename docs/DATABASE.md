# Database Schema & Storage Design

DecayGuard uses a hybrid relational schema with indexed JSONB document snapshots to achieve relational integrity and sub-millisecond graph query performance.

## Schema DDL

```sql
-- Repositories
CREATE TABLE repositories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    github_url VARCHAR(512) NOT NULL UNIQUE,
    owner VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    default_branch VARCHAR(64) DEFAULT 'main',
    manifest_type VARCHAR(32) NOT NULL,
    manifest_path VARCHAR(255) DEFAULT 'requirements.txt',
    last_scanned_at TIMESTAMPTZ,
    current_decay_score NUMERIC(5,2),
    current_runway_months INT,
    current_risk_tier VARCHAR(32),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_repos_owner_name ON repositories(owner, name);

-- Scans
CREATE TABLE scans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    status VARCHAR(32) NOT NULL DEFAULT 'queued',
    decay_score NUMERIC(5,2),
    runway_months INT,
    total_dependencies INT DEFAULT 0,
    direct_dependencies INT DEFAULT 0,
    transitive_dependencies INT DEFAULT 0,
    yanked_dependencies_count INT DEFAULT 0,
    stale_dependencies_count INT DEFAULT 0,
    hazard_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
    graph_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    duration_ms INT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);
CREATE INDEX idx_scans_repo_id_created ON scans(repository_id, created_at DESC);

-- Historical Longitudinal Tracking
CREATE TABLE decay_score_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
    scan_id UUID NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
    decay_score NUMERIC(5,2) NOT NULL,
    runway_months INT NOT NULL,
    recorded_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_history_repo_time ON decay_score_history(repository_id, recorded_at ASC);
```

## Normalization vs. Denormalization Rationale
- **Normalized Data (`repositories`, `decay_score_history`):** Ensures referential integrity, supports fast pagination over historical scans, and provides clean foreign keys.
- **Denormalized Snapshots (`scans.graph_snapshot`, `scans.hazard_breakdown`):** The entire dependency network graph is serialized as a JSONB payload at the end of the analysis worker pipeline. When client dashboards load, the full interactive visualization loads in a single read query without performing recursive multi-table SQL joins across hundreds of individual dependency rows.
