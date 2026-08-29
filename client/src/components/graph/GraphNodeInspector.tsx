import React from 'react';
import { X, ShieldAlert, Calendar, GitCommit, AlertTriangle, ArrowUpRight, CheckCircle2, Wrench, Package } from 'lucide-react';
import { GraphNode } from '../../types';

interface GraphNodeInspectorProps {
  node: GraphNode | null;
  onClose: () => void;
}

export const GraphNodeInspector: React.FC<GraphNodeInspectorProps> = ({ node, onClose }) => {
  if (!node) return null;

  let tierBadge = 'bg-teal-500/10 text-teal-300 border-teal-500/30';
  let tierLabel = 'Healthy (Low Risk)';
  let tierColor = '#0d9488';
  if (node.riskTier === 'critical') {
    tierBadge = 'bg-rose-500/10 text-rose-300 border-rose-500/30';
    tierLabel = 'Critical Decay';
    tierColor = '#e11d48';
  } else if (node.riskTier === 'high_risk') {
    tierBadge = 'bg-orange-500/10 text-orange-300 border-orange-500/30';
    tierLabel = 'High Fragility';
    tierColor = '#ea580c';
  } else if (node.riskTier === 'stale') {
    tierBadge = 'bg-amber-500/10 text-amber-300 border-amber-500/30';
    tierLabel = 'Stale Upstream';
    tierColor = '#d97706';
  }

  const barWidth = `${Math.max(4, node.decayScore)}%`;
  const barColor = node.decayScore >= 80 ? 'from-teal-500 to-teal-400' :
    node.decayScore >= 60 ? 'from-amber-500 to-amber-400' :
    'from-rose-600 to-rose-400';

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 animate-fade-in"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 w-full sm:w-[420px] bg-slate-950/97 border-l border-white/8 backdrop-blur-2xl p-6 shadow-2xl z-50 overflow-y-auto animate-slide-from-right">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/8 pb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="p-1.5 rounded-lg" style={{ backgroundColor: `${tierColor}15` }}>
                <Package className="h-4 w-4" style={{ color: tierColor }} />
              </div>
              <h3 className="text-lg font-bold font-mono text-white truncate">{node.name}</h3>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${tierBadge}`}>
                {tierLabel}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                {node.isDirect ? 'Direct Dependency' : `Transitive (via ${node.parentName || 'parent'})`}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-white hover:bg-slate-800 transition-all ml-3 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Score & Health Card */}
        <div className="mt-5 p-4 rounded-xl bg-slate-900/80 border border-white/5 space-y-3 animate-fade-in-up stagger-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Node Decay Score</span>
            <span className="text-2xl font-extrabold font-mono text-white">{node.decayScore} <span className="text-xs font-normal text-slate-600">/ 100</span></span>
          </div>

          <div className="w-full bg-slate-800/80 rounded-full h-2 overflow-hidden">
            <div
              className={`h-2 rounded-full bg-gradient-to-r ${barColor} transition-all duration-700 ease-out`}
              style={{ width: barWidth }}
            />
          </div>
        </div>

        {/* Telemetry Breakdown */}
        <div className="mt-5 space-y-3 animate-fade-in-up stagger-2">
          <h4 className="text-[10px] font-semibold text-slate-600 uppercase tracking-[0.15em]">
            Registry Telemetry
          </h4>

          <div className="space-y-2 text-xs font-mono">
            {[
              { icon: GitCommit, iconColor: 'text-cyan-400', label: 'Pinned Constraint', value: node.constraint },
              { icon: CheckCircle2, iconColor: 'text-teal-400', label: 'Resolved Version', value: node.resolvedVersion },
              {
                icon: Calendar,
                iconColor: 'text-amber-400',
                label: 'Days Since Release',
                value: `${node.daysSinceLastRelease} days (~${Math.round(node.daysSinceLastRelease / 30)} mo)`,
                flagged: node.daysSinceLastRelease > 365,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/50 border border-white/[0.04] hover:border-white/8 transition-all">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Icon className={`h-3.5 w-3.5 ${item.iconColor}`} />
                    {item.label}:
                  </span>
                  <span className={item.flagged ? 'text-amber-400 font-semibold' : 'text-slate-200'}>
                    {item.value}
                  </span>
                </div>
              );
            })}

            {node.isYanked && (
              <div className="p-3.5 rounded-xl bg-rose-500/8 border border-rose-500/20 text-rose-300 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-xs">
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                  <span>Yanked on PyPI</span>
                </div>
                <p className="text-[11px] leading-relaxed text-rose-300/80">
                  {node.yankedReason || 'The author marked this release as broken/yanked.'}
                </p>
              </div>
            )}

            {node.isDeprecated && (
              <div className="p-3.5 rounded-xl bg-orange-500/8 border border-orange-500/20 text-orange-300 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-xs">
                  <ShieldAlert className="h-3.5 w-3.5 text-orange-400" />
                  <span>Package Deprecated</span>
                </div>
                <p className="text-[11px] leading-relaxed text-orange-300/80">
                  Upstream classifiers indicate this project is inactive or abandoned.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Remediation Guidance */}
        <div className="mt-6 p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-950 border border-teal-500/20 space-y-2 animate-fade-in-up stagger-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
            <Wrench className="h-4 w-4" />
            <span>Recommended Remediation</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            {node.remediation || 'Maintain current configuration and monitor upstream releases.'}
          </p>
        </div>

        {/* External PyPI Link */}
        <div className="mt-6 pt-4 border-t border-white/8 animate-fade-in stagger-4">
          <a
            href={`https://pypi.org/project/${node.name}`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/8 hover:border-white/12 text-xs font-medium text-slate-300 flex items-center justify-center gap-2 transition-all"
          >
            <span>View on PyPI Registry</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
          </a>
        </div>
      </div>
    </>
  );
};
