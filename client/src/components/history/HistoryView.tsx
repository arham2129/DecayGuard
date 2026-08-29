import React from 'react';
import { History, TrendingUp, TrendingDown, Calendar, ChevronRight } from 'lucide-react';
import { ScoreHistoryPoint } from '../../types';

interface HistoryViewProps {
  history: ScoreHistoryPoint[];
  repoName: string;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ history, repoName }) => {
  if (!history || history.length === 0) {
    return (
      <div className="glass-card p-10 text-center space-y-3 animate-fade-in-up">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-900/80 flex items-center justify-center border border-white/5">
          <History className="h-7 w-7 text-slate-600" />
        </div>
        <h3 className="text-sm font-bold text-white">No Historical Scans Recorded</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
          This repository was newly scanned. Future automated background scans will populate longitudinal drift trends.
        </p>
      </div>
    );
  }

  const latest = history[history.length - 1];
  const oldest = history[0];
  const delta = latest.decayScore - oldest.decayScore;

  return (
    <div className="glass-card p-6 space-y-6 animate-fade-in-up stagger-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <History className="h-4 w-4 text-cyan-400" />
            <span>Longitudinal Reproducibility Drift & Score History</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Tracking score drift across past automated and on-demand scans for {repoName}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Overall Drift:</span>
          <span
            className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1 ${
              delta > 0
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/20'
                : delta < 0
                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/20'
                : 'bg-slate-800 text-slate-400 border border-white/5'
            }`}
          >
            {delta > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : delta < 0 ? <TrendingDown className="h-3.5 w-3.5" /> : null}
            {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} pts
          </span>
        </div>
      </div>

      {/* Historical List */}
      <div className="space-y-3">
        {history.slice().reverse().map((point, idx) => (
          <div
            key={point.id || idx}
            className={`p-4 rounded-xl bg-slate-900/60 border border-white/[0.04] flex flex-wrap items-center justify-between gap-4 font-mono text-xs hover:border-white/10 hover:bg-slate-900/80 transition-all cursor-default animate-fade-in-up stagger-${Math.min(idx + 1, 6)}`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-slate-800/80 text-cyan-400">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <span className="text-white font-bold">{new Date(point.recordedAt).toLocaleDateString()}</span>
                <span className="text-slate-600 text-[11px] ml-2 font-normal">
                  {new Date(point.recordedAt).toLocaleTimeString()}
                </span>
                <div className="text-[11px] text-slate-500 font-sans mt-0.5">
                  {point.totalDependencies} resolved packages • {point.yankedCount} yanked pins
                </div>
              </div>
            </div>

            <div className="flex items-center gap-5">
              <div className="text-right">
                <span className="text-slate-600 text-[10px] block font-sans">Runway</span>
                <span className="text-white font-bold">{point.runwayMonths} mo</span>
              </div>

              <div className="text-right">
                <span className="text-slate-600 text-[10px] block font-sans">Score</span>
                <span
                  className={`text-sm font-extrabold ${
                    point.decayScore >= 80
                      ? 'text-teal-400'
                      : point.decayScore >= 60
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {point.decayScore.toFixed(1)}
                </span>
              </div>

              <ChevronRight className="h-4 w-4 text-slate-700" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
