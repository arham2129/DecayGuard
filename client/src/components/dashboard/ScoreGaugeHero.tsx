import React from 'react';
import { ShieldAlert, ShieldCheck, Clock, GitBranch, AlertTriangle, Layers, Calendar, ExternalLink } from 'lucide-react';
import { ScanRecord } from '../../types';

interface ScoreGaugeHeroProps {
  scan: ScanRecord;
}

export const ScoreGaugeHero: React.FC<ScoreGaugeHeroProps> = ({ scan }) => {
  const score = scan.decayScore ?? 0;
  const runwayMonths = scan.runwayMonths ?? 0;
  const riskTier = scan.riskTier ?? 'healthy';
  const metrics = scan.metrics || {
    totalDependencies: 0,
    directDependencies: 0,
    transitiveDependencies: 0,
    yankedCount: 0,
    staleCount: 0,
    deprecatedCount: 0,
  };

  // Color configurations based on colorblind-safe tiers
  let tierColor = '#0d9488';
  let tierLabel = 'Robust & Healthy';
  let tierBadgeBg = 'bg-teal-500/10 text-teal-300 border-teal-500/30';
  let glowOpacity = '0.12';

  if (riskTier === 'critical' || score < 45) {
    tierColor = '#e11d48';
    tierLabel = 'Critical Decay Hazard';
    tierBadgeBg = 'bg-rose-500/10 text-rose-300 border-rose-500/30';
    glowOpacity = '0.15';
  } else if (riskTier === 'high_risk' || score < 60) {
    tierColor = '#ea580c';
    tierLabel = 'High Fragility';
    tierBadgeBg = 'bg-orange-500/10 text-orange-300 border-orange-500/30';
    glowOpacity = '0.12';
  } else if (riskTier === 'stale' || score < 80) {
    tierColor = '#d97706';
    tierLabel = 'Moderate Staleness';
    tierBadgeBg = 'bg-amber-500/10 text-amber-300 border-amber-500/30';
    glowOpacity = '0.12';
  }

  // Radial gauge calculations
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const metricTiles = [
    { icon: Layers, label: 'Total Deps', value: metrics.totalDependencies, sub: `${metrics.directDependencies} direct`, color: 'text-cyan-400', flagged: false },
    { icon: AlertTriangle, label: 'Yanked Pins', value: metrics.yankedCount, sub: null, color: 'text-rose-400', flagged: metrics.yankedCount > 0 },
    { icon: Calendar, label: 'Stale (>1yr)', value: metrics.staleCount, sub: null, color: 'text-amber-400', flagged: metrics.staleCount > 0 },
    { icon: ShieldAlert, label: 'Deprecated', value: metrics.deprecatedCount, sub: null, color: 'text-orange-400', flagged: metrics.deprecatedCount > 0 },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Hero Banner Card */}
      <div className="glass-card p-6 sm:p-8 relative overflow-hidden">
        {/* Background accent glow */}
        <div
          className="absolute -top-20 -left-20 w-60 h-60 rounded-full blur-3xl pointer-events-none"
          style={{ backgroundColor: tierColor, opacity: glowOpacity }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
          {/* Radial Score Gauge */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 border-b lg:border-b-0 lg:border-r border-white/8">
            <div className="relative w-44 h-44 flex items-center justify-center float-gentle">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 170 170">
                {/* Background Ring */}
                <circle
                  cx="85"
                  cy="85"
                  r={radius}
                  stroke="rgba(255, 255, 255, 0.06)"
                  strokeWidth="10"
                  fill="transparent"
                />
                {/* Subtle track ring */}
                <circle
                  cx="85"
                  cy="85"
                  r={radius}
                  stroke="rgba(255, 255, 255, 0.03)"
                  strokeWidth="12"
                  fill="transparent"
                />
                {/* Score Progress Ring — animated */}
                <circle
                  cx="85"
                  cy="85"
                  r={radius}
                  stroke={tierColor}
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="score-ring"
                  style={{ filter: `drop-shadow(0 0 6px ${tierColor})` }}
                />
              </svg>
              {/* Center Text */}
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-4xl font-extrabold tracking-tight font-mono text-white animate-count-up">
                  {score.toFixed(1)}
                </span>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-[0.15em] mt-0.5">
                  Decay Score
                </span>
              </div>
            </div>

            <div className={`mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${tierBadgeBg} animate-fade-in stagger-3`}>
              {score >= 80 ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
              <span>{tierLabel}</span>
            </div>
          </div>

          {/* Runway & Executive Telemetry */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 animate-fade-in stagger-1">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <span>{scan.repository?.owner || 'Repository'} / {scan.repository?.name || 'Analysis'}</span>
                  {scan.repository?.githubUrl && (
                    <a
                      href={scan.repository.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-500 hover:text-white transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </h2>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <GitBranch className="h-3.5 w-3.5" />
                    {scan.repository?.defaultBranch || 'main'}
                  </span>
                  <span className="text-slate-700">•</span>
                  <span>Manifest: {scan.repository?.manifestPath || 'requirements.txt'}</span>
                  <span className="text-slate-700">•</span>
                  <span>Scanned: {new Date(scan.completedAt || scan.createdAt).toLocaleDateString()}</span>
                </p>
              </div>

              {/* Embed Badge Preview */}
              <div className="p-1.5 rounded-xl bg-slate-900/80 border border-white/8 flex items-center gap-2 hover:border-white/15 transition-colors">
                <img
                  src={`/api/v1/badge/${scan.repositoryId || scan.id}.svg`}
                  alt="DecayGuard Badge"
                  className="h-6"
                />
              </div>
            </div>

            {/* Estimated Runway Banner */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-white/8 flex items-start gap-3.5 animate-fade-in-up stagger-2 hover:border-white/12 transition-all">
              <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    Estimated Survival Runway:
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-teal-500/15 text-teal-300 font-mono font-bold text-xs border border-teal-500/20">
                    {runwayMonths} Months
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {score >= 80
                    ? `Environment has low probability of constraint dead-ends over the next ${runwayMonths} months. Standard minor patch upgrades recommended.`
                    : score >= 60
                    ? `Environment will likely encounter transitive constraint conflicts within ${runwayMonths} months due to unmaintained sub-dependencies.`
                    : `High immediate risk. PyPI yanks or Python runtime deprecations project install resolution failure in <${runwayMonths} months.`}
                </p>
              </div>
            </div>

            {/* Metric Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {metricTiles.map((tile, idx) => {
                const Icon = tile.icon;
                return (
                  <div
                    key={tile.label}
                    className={`p-3.5 rounded-xl bg-slate-900/60 border border-white/5 hover:border-white/10 transition-all animate-fade-in-up stagger-${idx + 3}`}
                  >
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mb-1.5">
                      <Icon className={`h-3.5 w-3.5 ${tile.color}`} />
                      <span className="font-medium">{tile.label}</span>
                    </div>
                    <div className={`text-xl font-bold font-mono ${tile.flagged ? tile.color : 'text-white'}`}>
                      {tile.value}
                      {tile.sub && (
                        <span className="text-xs font-normal text-slate-600 ml-1.5">
                          ({tile.sub})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
