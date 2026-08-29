import React from 'react';
import { Calendar, TrendingDown, CheckCircle2, AlertTriangle } from 'lucide-react';
import { HazardBreakdown } from '../../types';

interface DecayTimelineChartProps {
  hazardBreakdown?: HazardBreakdown;
  runwayMonths?: number;
}

export const DecayTimelineChart: React.FC<DecayTimelineChartProps> = ({
  hazardBreakdown,
  runwayMonths = 24,
}) => {
  if (!hazardBreakdown) return null;

  const milestones = [
    { label: '6 Months', data: hazardBreakdown.horizon6m },
    { label: '12 Months', data: hazardBreakdown.horizon12m },
    { label: '24 Months', data: hazardBreakdown.horizon24m },
    { label: '36 Months', data: hazardBreakdown.horizon36m },
  ];

  return (
    <div className="glass-card p-6 space-y-6 animate-fade-in-up stagger-3">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-cyan-400" />
            <span>Forward Decay & Buildability Hazard Timeline</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Projected survival probability S(t) and anticipated break points over forward horizons.
          </p>
        </div>

        <div className="px-3.5 py-1.5 rounded-xl bg-slate-900/80 border border-white/8 text-xs font-mono text-slate-400 flex items-center gap-2">
          <span>Runway:</span>
          <span className="text-teal-400 font-bold">{runwayMonths} Months</span>
        </div>
      </div>

      {/* Visual Timeline Stepper */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {milestones.map((item, idx) => {
          const prob = item.data.survivalProbability;
          const probPercent = Math.round(prob * 100);
          const hasBreakPoints = item.data.projectedBreakPoints.length > 0;

          let badgeColor = 'bg-teal-500/10 text-teal-300 border-teal-500/30';
          let barGradient = 'from-teal-500 to-teal-400';
          let dotColor = 'bg-teal-500';

          if (prob < 0.4) {
            badgeColor = 'bg-rose-500/10 text-rose-300 border-rose-500/30';
            barGradient = 'from-rose-600 to-rose-400';
            dotColor = 'bg-rose-500';
          } else if (prob < 0.7) {
            badgeColor = 'bg-amber-500/10 text-amber-300 border-amber-500/30';
            barGradient = 'from-amber-500 to-amber-400';
            dotColor = 'bg-amber-500';
          }

          return (
            <div
              key={idx}
              className={`relative p-4 rounded-xl bg-slate-900/70 border border-white/5 space-y-3 flex flex-col justify-between hover:border-white/10 transition-all animate-fade-in-up stagger-${idx + 1}`}
            >
              {/* Connector line between cards (hidden on mobile, on the left of each card except first) */}
              {idx > 0 && (
                <div className="hidden md:block absolute -left-2 top-1/2 w-4 h-px bg-white/10" />
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 font-mono flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                    {item.label}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${badgeColor}`}>
                    {probPercent}% Survival
                  </span>
                </div>

                {/* Progress Meter */}
                <div className="w-full bg-slate-800/80 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full bg-gradient-to-r ${barGradient} transition-all duration-1000 ease-out`}
                    style={{ width: `${probPercent}%` }}
                  />
                </div>
              </div>

              {/* Breaking Hazards List */}
              <div className="pt-2.5 border-t border-white/5 space-y-1.5 flex-1">
                <span className="text-[10px] text-slate-600 uppercase tracking-wider font-semibold">
                  Forecasted Break Points:
                </span>
                {hasBreakPoints ? (
                  <ul className="space-y-1">
                    {item.data.projectedBreakPoints.map((bp, bIdx) => (
                      <li key={bIdx} className="text-[11px] text-slate-400 leading-tight flex items-start gap-1.5">
                        <AlertTriangle className="h-3 w-3 text-amber-500/80 shrink-0 mt-0.5" />
                        <span>{bp}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3 text-teal-500/60" />
                    <span>No near-term hazards detected</span>
                  </div>
                )}
              </div>

              {/* Timeline dot at bottom */}
              <div className="flex justify-center pt-1">
                <div className={`w-2 h-2 rounded-full ${dotColor} shadow-sm`} style={{ boxShadow: `0 0 8px ${prob < 0.4 ? 'rgba(225,29,72,0.4)' : prob < 0.7 ? 'rgba(217,119,6,0.4)' : 'rgba(13,148,136,0.4)'}` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
