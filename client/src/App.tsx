import React, { useState, useEffect } from 'react';
import { Navbar } from './components/layout/Navbar';
import { InstantScanner } from './components/scanner/InstantScanner';
import { ScoreGaugeHero } from './components/dashboard/ScoreGaugeHero';
import { DependencyGraph } from './components/graph/DependencyGraph';
import { GraphNodeInspector } from './components/graph/GraphNodeInspector';
import { DecayTimelineChart } from './components/timeline/DecayTimelineChart';
import { DependencyTable } from './components/dashboard/DependencyTable';
import { HistoryView } from './components/history/HistoryView';
import { GraphNode, ScanRecord, ScoreHistoryPoint } from './types';
import { Activity, History, LayoutDashboard, Layers, ShieldCheck, Sparkles } from 'lucide-react';

const tabs = [
  { id: 'graph' as const, icon: LayoutDashboard, label: 'Decay Network' },
  { id: 'timeline' as const, icon: Activity, label: 'Hazard Timeline' },
  { id: 'inventory' as const, icon: Layers, label: 'Dependency Inventory' },
  { id: 'history' as const, icon: History, label: 'Score Drift History' },
];

type TabId = typeof tabs[number]['id'];

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeTab, setActiveTab] = useState<TabId>('graph');

  // Active scan and repository state
  const [activeScan, setActiveScan] = useState<ScanRecord | null>(null);
  const [history, setHistory] = useState<ScoreHistoryPoint[]>([]);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  // Live SSE scanning state
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStageMessage, setScanStageMessage] = useState('');

  // Initial load: trigger demo
  useEffect(() => {
    loadDemo('demo-pytorch-active');
  }, []);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  const loadDemo = async (repoId: string) => {
    try {
      const res = await fetch(`/api/v1/repos/${repoId}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }

      const scanRes = await fetch('/api/v1/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          githubUrl: repoId === 'demo-pytorch-active'
            ? 'https://github.com/pytorch/vision'
            : repoId === 'demo-legacy-cv-2019'
            ? 'https://github.com/academic-lab/cvpr2019-baseline'
            : 'https://github.com/research-benchmarks/bio-ner-pipeline',
          pythonVersion: repoId === 'demo-legacy-cv-2019' ? '2.7' : '3.10',
        }),
      });

      if (scanRes.ok) {
        const scanData = await scanRes.json();
        subscribeToScan(scanData.scanId);
      }
    } catch (err) {
      console.error('Failed to load demo:', err);
    }
  };

  const subscribeToScan = (scanId: string) => {
    setIsScanning(true);
    setScanProgress(10);
    setScanStageMessage('Connecting to real-time analysis stream...');

    const eventSource = new EventSource(`/api/v1/scans/${scanId}/stream`);

    eventSource.addEventListener('progress', (e: any) => {
      try {
        const data = JSON.parse(e.data);
        setScanProgress(data.progress || 20);
        setScanStageMessage(data.message || 'Analyzing dependencies...');
      } catch (err) {
        // Parse error
      }
    });

    eventSource.addEventListener('complete', async () => {
      eventSource.close();
      setIsScanning(false);
      setScanProgress(100);
      setScanStageMessage('Scan completed.');

      const res = await fetch(`/api/v1/scans/${scanId}`);
      if (res.ok) {
        const scanData = await res.json();
        setActiveScan(scanData);

        if (scanData.repositoryId) {
          const histRes = await fetch(`/api/v1/repos/${scanData.repositoryId}/history`);
          if (histRes.ok) {
            const histData = await histRes.json();
            setHistory(histData.history || []);
          }
        }
      }
    });

    eventSource.addEventListener('error', () => {
      eventSource.close();
      setIsScanning(false);
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Background Radial Glow */}
      <div className="glow-bg" />

      {/* Top Navigation */}
      <Navbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSelectDemo={loadDemo}
        activeRepoId={activeScan?.repositoryId}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 relative z-10">
        {/* Instant Scanner Hero */}
        <InstantScanner
          onScanComplete={subscribeToScan}
          isScanning={isScanning}
          scanProgress={scanProgress}
          scanStageMessage={scanStageMessage}
        />

        {/* Scan Results Section */}
        {activeScan && activeScan.status === 'completed' && (
          <div className="space-y-6 animate-fade-in-up">
            {/* Score Hero Gauge & Overview */}
            <ScoreGaugeHero scan={activeScan} />

            {/* Dashboard Sub-navigation Tabs */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/40 border border-white/[0.05] w-fit">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-teal-500/15 text-teal-300 border border-teal-500/25 shadow-sm shadow-teal-500/10'
                        : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Views */}
            <div key={activeTab} className="animate-fade-in">
              {activeTab === 'graph' && (
                <div className="space-y-6">
                  <DependencyGraph
                    nodes={activeScan.graph?.nodes || []}
                    edges={activeScan.graph?.edges || []}
                    onSelectNode={setSelectedNode}
                    selectedNodeId={selectedNode?.id}
                  />
                </div>
              )}

              {activeTab === 'timeline' && (
                <DecayTimelineChart
                  hazardBreakdown={activeScan.hazardBreakdown}
                  runwayMonths={activeScan.runwayMonths}
                />
              )}

              {activeTab === 'inventory' && (
                <DependencyTable
                  nodes={activeScan.graph?.nodes || []}
                  onSelectNode={setSelectedNode}
                />
              )}

              {activeTab === 'history' && (
                <HistoryView
                  history={history}
                  repoName={activeScan.repository?.name || 'Repository'}
                />
              )}
            </div>
          </div>
        )}

        {/* Flyout Node Inspector */}
        <GraphNodeInspector
          node={selectedNode}
          onClose={() => setSelectedNode(null)}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] py-8 text-center text-xs text-slate-600">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-teal-500/60" />
            <span className="font-mono text-slate-500">DecayGuard — Prospective Dependency Half-Life Forecaster</span>
          </div>
          <p className="text-[11px] text-slate-700">
            Engineered for computational researchers, RSEs, and scientific OSS maintainers.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
