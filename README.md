<div align="center">

# 🛡️ DecayGuard

### Prospective Dependency Decay & Reproducibility Forecasting Engine

**Will your research environment still build in 18 months?**

[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](https://react.dev/)

</div>

---

## The Problem

Research repositories (papers, ML models, data-science pipelines) become **non-reproducible over time** as their dependencies drift — packages get yanked, APIs deprecated, transitive constraints go unsatisfiable, Python/Node runtimes stop being supported.

Existing tools (Dependabot, Renovate, Snyk, pip-audit) only answer *"is this insecure right now?"*

**None answer: "will this environment still install in 18 months?"**

## What DecayGuard Does

DecayGuard is a **deterministic decay forecasting engine** that computes an empirical **Decay Score (0–100)** and **Survival Runway** for Python dependency manifests by analyzing:

- 📦 **Staleness signals** — days since last PyPI release per package
- ⚠️ **Yank telemetry** — whether pinned versions have been yanked on PyPI
- 🔒 **Constraint rigidity** — exact pins (`==`) vs. flexible ranges (`>=`, `~=`)
- 🌳 **Transitive depth penalties** — deep dependency chains amplify fragility
- 🐍 **Python runtime EOL** — PSF end-of-life schedules for Python versions
- 📉 **Forward hazard projection** — survival probability at 6/12/24/36 month horizons

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React 18 SPA (Vite)                   │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐ │
│  │Score Gauge│ │Dep Graph │ │ Timeline │ │ Inventory  │ │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘ │
└──────────────────────┬──────────────────────────────────┘
                       │ SSE Stream
┌──────────────────────┴──────────────────────────────────┐
│                 Express API Server                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐ │
│  │ Manifest │ │  PyPI    │ │  Decay   │ │   Badge    │ │
│  │ Parser   │ │ Resolver │ │  Engine  │ │ Generator  │ │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘ │
└─────────────────────────────────────────────────────────┘
```

## Scoring Model

The decay score is **fully deterministic** — no ML, no LLM. Given the same manifest and the same PyPI state, the score is always identical.

```
DecayScore = 100 − Σ(penalties)

Penalties:
  • Staleness:    days_since_release / 365 × weight
  • Yanked:       −30 per yanked pin
  • Deprecated:   −20 per deprecated package
  • Rigidity:     −5 for exact pins (==)
  • Transitive:   −2 × depth for deep chains
```

## Quick Start

### Prerequisites
- Node.js 20+
- npm 9+

### Installation

```bash
# Clone the repository
git clone https://github.com/arham2129/DecayGuard.git
cd DecayGuard

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### Running Locally

```bash
# Terminal 1: Start the backend API server
cd server
npm run dev        # → http://localhost:4000

# Terminal 2: Start the frontend dev server
cd client
npm run dev        # → http://localhost:3000
```

Navigate to `http://localhost:3000` to use the application.

## Features

### 🎯 Instant Scanner
Paste a GitHub URL or raw `requirements.txt` content and get a full decay analysis in seconds.

### 📊 Interactive Dependency Graph
Force-directed orbit visualization showing direct vs transitive dependencies with risk-tier coloring and hover tooltips.

### 📈 Hazard Timeline Projection
Forward-looking survival probability at 6, 12, 24, and 36 month horizons with specific break-point forecasts.

### 📋 Dependency Inventory
Sortable, searchable table of all resolved packages with decay scores, staleness indicators, and remediation guidance.

### 🏷️ Embeddable SVG Badge
Auto-generated badge for README files: `![DecayGuard](your-instance/api/v1/badge/repo-id.svg)`

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 18, Vite, Tailwind CSS v4     |
| Backend   | Node.js, Express, TypeScript        |
| Scoring   | Custom deterministic engine          |
| Streaming | Server-Sent Events (SSE)            |
| Registry  | PyPI JSON API with ETag caching     |

## Project Structure

```
decayguard/
├── client/                  # React SPA
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/   # ScoreGaugeHero, DependencyTable
│   │   │   ├── graph/       # DependencyGraph, GraphNodeInspector
│   │   │   ├── layout/      # Navbar
│   │   │   ├── scanner/     # InstantScanner
│   │   │   ├── timeline/    # DecayTimelineChart
│   │   │   └── history/     # HistoryView
│   │   ├── App.tsx
│   │   ├── types.ts
│   │   └── index.css
│   └── vite.config.ts
├── server/                  # Express API
│   ├── src/
│   │   ├── core/            # decay-engine, manifest-parser
│   │   ├── routes/          # API endpoints
│   │   └── worker/          # Background scan worker
│   └── package.json
└── docs/                    # Architecture & API docs
```

## License

MIT

---

<div align="center">
  <sub>Engineered for computational researchers, RSEs, and scientific OSS maintainers.</sub>
</div>
