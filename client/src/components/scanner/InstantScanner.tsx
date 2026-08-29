import React, { useState } from 'react';
import { Search, Terminal, ArrowRight, Code, Sparkles, AlertCircle, Loader2 } from 'lucide-react';

interface InstantScannerProps {
  onScanComplete: (scanId: string) => void;
  isScanning: boolean;
  scanProgress: number;
  scanStageMessage: string;
}

export const InstantScanner: React.FC<InstantScannerProps> = ({
  onScanComplete,
  isScanning,
  scanProgress,
  scanStageMessage,
}) => {
  const [githubUrl, setGithubUrl] = useState('');
  const [pythonVersion, setPythonVersion] = useState('3.10');
  const [activeTab, setActiveTab] = useState<'url' | 'paste'>('url');
  const [pastedManifest, setPastedManifest] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleStartScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const payload: any = {
      pythonVersion,
      manifestPath: 'requirements.txt',
    };

    if (activeTab === 'url') {
      if (!githubUrl.trim()) {
        setErrorMessage('Please enter a valid GitHub repository URL.');
        return;
      }
      payload.githubUrl = githubUrl.trim();
    } else {
      if (!pastedManifest.trim()) {
        setErrorMessage('Please paste valid requirements.txt content.');
        return;
      }
      payload.inlineManifestContent = pastedManifest.trim();
      payload.githubUrl = 'https://github.com/custom-lab/research-paper';
    }

    try {
      const res = await fetch('/api/v1/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to initialize repository scan');
      }

      const data = await res.json();
      onScanComplete(data.scanId);
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during scan dispatch.');
    }
  };

  const handleSelectPreset = (url: string, pyVer = '3.10') => {
    setGithubUrl(url);
    setPythonVersion(pyVer);
    setActiveTab('url');
  };

  return (
    <div className="w-full relative z-10 py-6 animate-fade-in-up">
      <div className="max-w-4xl mx-auto text-center space-y-5 mb-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/8 border border-teal-500/15 text-teal-400 text-xs font-medium float-gentle">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Prospective Reproducibility & Dependency Half-Life Forecaster</span>
        </div>
        <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight text-white leading-[1.15]">
          Will your environment still build in{' '}
          <span className="gradient-text">18 months?</span>
        </h1>
        <p className="text-slate-500 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          Dependabot only checks CVEs today. DecayGuard models continuous constraint drift, PyPI yank telemetry, and PSF runtime EOL schedules to project when your research codebase breaks.
        </p>
      </div>

      {/* Main Scanner Card */}
      <div className="max-w-3xl mx-auto glass-card p-5 sm:p-7 shadow-2xl relative overflow-hidden">
        {/* Shimmer overlay when idle */}
        {!isScanning && <div className="absolute inset-0 opacity-30 animate-shimmer rounded-[20px] pointer-events-none" />}

        {/* Mode Selector */}
        <div className="flex items-center justify-between border-b border-white/8 pb-4 mb-5">
          <div className="flex gap-1.5 p-0.5 rounded-lg bg-slate-900/60 border border-white/[0.04]">
            <button
              onClick={() => setActiveTab('url')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                activeTab === 'url'
                  ? 'bg-teal-500/15 text-teal-300 border border-teal-500/25 shadow-sm'
                  : 'text-slate-500 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              GitHub Repository
            </button>
            <button
              onClick={() => setActiveTab('paste')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                activeTab === 'paste'
                  ? 'bg-teal-500/15 text-teal-300 border border-teal-500/25 shadow-sm'
                  : 'text-slate-500 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Code className="h-3.5 w-3.5" />
              Paste Manifest Text
            </button>
          </div>

          {/* Python Version Selector */}
          <div className="flex items-center gap-2">
            <label className="text-[11px] text-slate-600 font-mono">Python:</label>
            <select
              value={pythonVersion}
              onChange={(e) => setPythonVersion(e.target.value)}
              className="bg-slate-900/80 border border-white/8 text-xs rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 transition-all cursor-pointer"
            >
              <option value="3.12">Python 3.12 (Active)</option>
              <option value="3.11">Python 3.11 (Active)</option>
              <option value="3.10">Python 3.10 (Active)</option>
              <option value="3.9">Python 3.9 (Security-Only)</option>
              <option value="3.8">Python 3.8 (EOL)</option>
              <option value="2.7">Python 2.7 (Legacy EOL)</option>
            </select>
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleStartScan} className="space-y-4">
          {activeTab === 'url' ? (
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-600">
                <Search className="h-4 w-4" />
              </div>
              <input
                type="text"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/huggingface/transformers"
                disabled={isScanning}
                className="w-full pl-10 pr-36 py-3.5 bg-slate-900/70 border border-white/8 rounded-xl text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 font-mono transition-all group-hover:border-white/12"
              />
              <button
                type="submit"
                disabled={isScanning}
                className="absolute right-1.5 top-1.5 bottom-1.5 px-5 rounded-lg bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/20 hover:shadow-teal-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Scanning...</span>
                  </>
                ) : (
                  <>
                    <span>Forecast Decay</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                value={pastedManifest}
                onChange={(e) => setPastedManifest(e.target.value)}
                placeholder={`Paste requirements.txt or pyproject.toml constraints here...\ne.g.\ntorch>=2.0.0\nnumpy==1.24.3\nscipy~=1.11.0`}
                rows={5}
                disabled={isScanning}
                className="w-full p-3.5 bg-slate-900/70 border border-white/8 rounded-xl text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 font-mono transition-all resize-none hover:border-white/12"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isScanning}
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-500 hover:to-teal-400 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all disabled:opacity-50"
                >
                  {isScanning ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Scanning Manifest...</span>
                    </>
                  ) : (
                    <>
                      <span>Analyze Manifest Decay</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Error Notification */}
        {errorMessage && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-500/8 border border-rose-500/20 flex items-center gap-2.5 text-rose-300 text-xs animate-fade-in">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Live SSE Progress Terminal */}
        {isScanning && (
          <div className="mt-5 p-4 rounded-xl bg-slate-950/90 border border-teal-500/20 space-y-3 text-left animate-scale-in">
            <div className="flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2 text-teal-400">
                <Terminal className="h-3.5 w-3.5 animate-pulse" />
                <span className="font-semibold">Live Pipeline Execution</span>
              </div>
              <span className="text-slate-500 tabular-nums">{scanProgress}%</span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-800/80 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-teal-500 via-cyan-400 to-indigo-500 h-1.5 transition-all duration-500 ease-out"
                style={{ width: `${scanProgress}%` }}
              />
            </div>

            <div className="text-xs text-slate-400 font-mono flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin text-teal-400 shrink-0" />
              <span className="truncate">{scanStageMessage || 'Connecting to registry telemetry feed...'}</span>
            </div>
          </div>
        )}

        {/* Preset Chips */}
        <div className="mt-5 pt-4 border-t border-white/[0.04] flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-600 font-medium">Popular Samples:</span>
          {[
            { url: 'https://github.com/pytorch/vision', pyVer: '3.11', label: 'pytorch/vision (Active)', color: 'text-slate-300 border-white/5 hover:border-white/12' },
            { url: 'https://github.com/academic-lab/cvpr2019-baseline', pyVer: '2.7', label: 'cvpr2019-baseline (Legacy)', color: 'text-rose-300 border-rose-500/15 hover:border-rose-500/30' },
            { url: 'https://github.com/research-benchmarks/bio-ner-pipeline', pyVer: '3.9', label: 'bio-ner-pipeline (Stale)', color: 'text-amber-300 border-amber-500/15 hover:border-amber-500/30' },
          ].map(preset => (
            <button
              key={preset.label}
              onClick={() => handleSelectPreset(preset.url, preset.pyVer)}
              className={`px-2.5 py-1 rounded-lg bg-slate-900/70 border font-mono text-[11px] transition-all ${preset.color}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
