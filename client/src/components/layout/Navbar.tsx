import React from 'react';
import { ShieldCheck, Sun, Moon, Github } from 'lucide-react';

interface NavbarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSelectDemo: (repoId: string) => void;
  activeRepoId?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  onToggleTheme,
  onSelectDemo,
  activeRepoId,
}) => {
  const demoButtons = [
    { id: 'demo-pytorch-active', label: 'PyTorch Active', activeClasses: 'bg-teal-500/20 text-teal-300 border-teal-500/30' },
    { id: 'demo-legacy-cv-2019', label: 'CVPR 2019 (Legacy)', activeClasses: 'bg-rose-500/20 text-rose-300 border-rose-500/30' },
    { id: 'demo-stale-nlp-pipeline', label: 'Bio-NER Stale', activeClasses: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.06] bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => window.location.reload()}>
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-teal-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-teal-500/15 group-hover:shadow-teal-500/25 transition-shadow">
            <ShieldCheck className="h-5.5 w-5.5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white font-mono group-hover:text-teal-100 transition-colors">DecayGuard</span>
              <span className="text-[9px] uppercase font-semibold tracking-[0.1em] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/15">
                Engine v1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-500">Prospective Dependency Decay Forecasting</p>
          </div>
        </div>

        {/* Demo Benchmarks & Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-slate-900/70 border border-white/[0.06] text-xs">
            <span className="px-2.5 text-slate-600 font-medium text-[11px]">Quick Benchmarks:</span>
            {demoButtons.map(btn => {
              const isActive = activeRepoId === btn.id;
              return (
                <button
                  key={btn.id}
                  onClick={() => onSelectDemo(btn.id)}
                  className={`px-2.5 py-1.5 rounded-lg transition-all duration-200 text-[11px] ${
                    isActive
                      ? `${btn.activeClasses} font-semibold border`
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            className="p-2 rounded-xl bg-slate-900/70 border border-white/[0.06] text-slate-400 hover:text-white hover:bg-slate-800 hover:border-white/12 transition-all"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-300" />}
          </button>

          {/* GitHub Project */}
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="p-2 rounded-xl bg-slate-900/70 border border-white/[0.06] text-slate-400 hover:text-white hover:bg-slate-800 hover:border-white/12 transition-all"
          >
            <Github className="h-4 w-4" />
          </a>
        </div>
      </div>
    </header>
  );
};
