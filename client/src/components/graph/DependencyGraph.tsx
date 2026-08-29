import React, { useState, useMemo, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Search } from 'lucide-react';
import { GraphEdge, GraphNode } from '../../types';

interface DependencyGraphProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  onSelectNode: (node: GraphNode) => void;
  selectedNodeId?: string;
}

export const DependencyGraph: React.FC<DependencyGraphProps> = ({
  nodes,
  edges,
  onSelectNode,
  selectedNodeId,
}) => {
  const [zoom, setZoom] = useState(1);
  const [filterRisk, setFilterRisk] = useState<'all' | 'critical' | 'stale' | 'healthy'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Filter nodes
  const filteredNodes = useMemo(() => {
    return nodes.filter(n => {
      const matchesSearch = n.name.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      if (filterRisk === 'critical') return n.riskTier === 'critical' || n.riskTier === 'high_risk';
      if (filterRisk === 'stale') return n.riskTier === 'stale';
      if (filterRisk === 'healthy') return n.riskTier === 'healthy';
      return true;
    });
  }, [nodes, filterRisk, searchQuery]);

  // Layout node positions in concentric orbits
  const nodePositions = useMemo(() => {
    const pos = new Map<string, { x: number; y: number; r: number; color: string; glowColor: string }>();
    const centerX = 400;
    const centerY = 300;

    const directNodes = nodes.filter(n => n.isDirect);
    const transitiveNodes = nodes.filter(n => !n.isDirect);

    const directRadius = 150;
    directNodes.forEach((node, i) => {
      const angle = (i / Math.max(1, directNodes.length)) * 2 * Math.PI - Math.PI / 2;
      const x = centerX + directRadius * Math.cos(angle);
      const y = centerY + directRadius * Math.sin(angle);
      const { fill, glow } = getNodeColors(node);
      pos.set(node.id, { x, y, r: 22, color: fill, glowColor: glow });
    });

    const transRadius = 250;
    transitiveNodes.forEach((node, i) => {
      const angle = (i / Math.max(1, transitiveNodes.length)) * 2 * Math.PI - Math.PI / 2 + 0.15;
      const x = centerX + transRadius * Math.cos(angle);
      const y = centerY + transRadius * Math.sin(angle);
      const { fill, glow } = getNodeColors(node);
      pos.set(node.id, { x, y, r: 15, color: fill, glowColor: glow });
    });

    return pos;
  }, [nodes]);

  function getNodeColors(node: GraphNode): { fill: string; glow: string } {
    if (node.isYanked || node.riskTier === 'critical') return { fill: '#e11d48', glow: 'rgba(225, 29, 72, 0.4)' };
    if (node.riskTier === 'high_risk') return { fill: '#ea580c', glow: 'rgba(234, 88, 12, 0.4)' };
    if (node.riskTier === 'stale') return { fill: '#d97706', glow: 'rgba(217, 119, 6, 0.4)' };
    return { fill: '#0d9488', glow: 'rgba(13, 148, 136, 0.35)' };
  }

  // Check if an edge connects to hovered/selected node
  const isEdgeHighlighted = useCallback((edge: GraphEdge) => {
    const activeId = hoveredNodeId || selectedNodeId;
    if (!activeId) return false;
    return edge.source === activeId || edge.target === activeId;
  }, [hoveredNodeId, selectedNodeId]);

  const hoveredNode = hoveredNodeId ? nodes.find(n => n.id === hoveredNodeId) : null;
  const hoveredPos = hoveredNodeId ? nodePositions.get(hoveredNodeId) : null;

  return (
    <div className="glass-card p-5 relative overflow-hidden flex flex-col h-[580px] animate-fade-in-up stagger-2">
      {/* Graph Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10 z-10">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <span>Dependency Decay Network</span>
            <span className="text-xs text-slate-400 font-normal">({filteredNodes.length} nodes)</span>
          </h3>
        </div>

        {/* Filter & Search */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter packages..."
              className="pl-8 pr-3 py-1.5 bg-slate-900/80 border border-white/10 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 w-36 sm:w-44 font-mono transition-all"
            />
          </div>

          {/* Risk Filter Buttons */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs">
            {(['all', 'critical', 'stale', 'healthy'] as const).map(f => {
              const isActive = filterRisk === f;
              const activeClass = f === 'all' ? 'bg-slate-700 text-white' :
                f === 'critical' ? 'bg-rose-500/20 text-rose-300' :
                f === 'stale' ? 'bg-amber-500/20 text-amber-300' :
                'bg-teal-500/20 text-teal-300';
              return (
                <button
                  key={f}
                  onClick={() => setFilterRisk(f)}
                  className={`px-2.5 py-1 rounded-md transition-all duration-200 capitalize ${isActive ? `${activeClass} font-semibold` : 'text-slate-400 hover:text-white'}`}
                >
                  {f}
                </button>
              );
            })}
          </div>

          {/* Zoom Buttons */}
          <div className="flex items-center gap-1">
            {[
              { icon: ZoomIn, action: () => setZoom(z => Math.min(1.8, z + 0.15)), title: 'Zoom In' },
              { icon: ZoomOut, action: () => setZoom(z => Math.max(0.5, z - 0.15)), title: 'Zoom Out' },
              { icon: RotateCcw, action: () => setZoom(1), title: 'Reset' },
            ].map(({ icon: Icon, action, title }) => (
              <button
                key={title}
                onClick={action}
                className="p-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-slate-400 hover:text-white hover:bg-slate-800 hover:border-white/20 transition-all"
                title={title}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SVG Canvas Visualizer */}
      <div className="flex-1 w-full h-full relative overflow-hidden rounded-xl mt-3 flex items-center justify-center select-none cursor-grab active:cursor-grabbing graph-canvas-bg bg-slate-950/70 border border-white/[0.03]">
        <svg
          viewBox="0 0 800 600"
          className="w-full h-full transition-transform duration-300"
          style={{ transform: `scale(${zoom})` }}
        >
          <defs>
            {/* Glow filter for nodes */}
            <filter id="nodeGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            {/* Glow for selected */}
            <filter id="selectedGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            {/* Center radial gradient */}
            <radialGradient id="centerGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.15" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle center glow */}
          <circle cx="400" cy="300" r="80" fill="url(#centerGrad)" />

          {/* Background Orbit Guides */}
          <circle cx="400" cy="300" r="150" fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeDasharray="3 6" />
          <circle cx="400" cy="300" r="250" fill="none" stroke="rgba(255, 255, 255, 0.02)" strokeDasharray="3 6" />

          {/* Orbit labels */}
          <text x="555" y="298" fill="rgba(255,255,255,0.08)" fontSize="8" fontFamily="Inter" fontWeight="500">DIRECT</text>
          <text x="655" y="298" fill="rgba(255,255,255,0.06)" fontSize="8" fontFamily="Inter" fontWeight="500">TRANSITIVE</text>

          {/* Render Edges */}
          {edges.map(edge => {
            const isRoot = edge.source === 'root';
            const sourcePos = isRoot ? { x: 400, y: 300 } : nodePositions.get(edge.source);
            const targetPos = nodePositions.get(edge.target);

            if (!sourcePos || !targetPos) return null;

            const highlighted = isEdgeHighlighted(edge);

            return (
              <line
                key={edge.id}
                x1={sourcePos.x}
                y1={sourcePos.y}
                x2={targetPos.x}
                y2={targetPos.y}
                stroke={highlighted ? 'rgba(6, 182, 212, 0.5)' : 'rgba(255, 255, 255, 0.07)'}
                strokeWidth={highlighted ? 2 : 1}
                className="transition-all duration-200"
              />
            );
          })}

          {/* Root Center Node */}
          <g>
            <circle cx="400" cy="300" r="30" fill="#0c1220" stroke="#06b6d4" strokeWidth="2" filter="url(#nodeGlow)" />
            <circle cx="400" cy="300" r="22" fill="none" stroke="rgba(6, 182, 212, 0.2)" strokeWidth="1" strokeDasharray="2 3" />
            <text x="400" y="303" fill="#06b6d4" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="'JetBrains Mono'">
              ROOT
            </text>
          </g>

          {/* Render Nodes */}
          {filteredNodes.map((node, idx) => {
            const pos = nodePositions.get(node.id);
            if (!pos) return null;

            const isSelected = selectedNodeId === node.id;
            const isHovered = hoveredNodeId === node.id;
            const isActive = isSelected || isHovered;

            return (
              <g
                key={node.id}
                className="cursor-pointer"
                onClick={() => onSelectNode(node)}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                tabIndex={0}
                role="button"
                aria-label={`${node.name}: Score ${node.decayScore}, ${node.riskTier}`}
                style={{ animationDelay: `${idx * 30}ms` }}
              >
                {/* Outer glow ring on active */}
                {isActive && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={pos.r + 8}
                    fill="none"
                    stroke={pos.color}
                    strokeWidth="1.5"
                    strokeOpacity={isSelected ? 0.8 : 0.5}
                    filter="url(#selectedGlow)"
                  />
                )}

                {/* Ambient glow beneath node */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={pos.r + 4}
                  fill={pos.glowColor}
                  opacity={isActive ? 0.5 : 0.15}
                  className="transition-opacity duration-200"
                />

                {/* Node Circle */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={pos.r}
                  fill={pos.color}
                  stroke={isActive ? '#fff' : '#0c1220'}
                  strokeWidth={isActive ? 2.5 : 2}
                  className="transition-all duration-200"
                  style={{
                    transform: isActive ? `scale(1.15)` : 'scale(1)',
                    transformOrigin: `${pos.x}px ${pos.y}px`,
                  }}
                />

                {/* Score number inside node */}
                {pos.r >= 18 && (
                  <text
                    x={pos.x}
                    y={pos.y + 4}
                    fill="#fff"
                    fontSize="10"
                    fontWeight="700"
                    textAnchor="middle"
                    fontFamily="'JetBrains Mono'"
                    opacity={0.9}
                  >
                    {node.decayScore}
                  </text>
                )}

                {/* Node Label */}
                <text
                  x={pos.x}
                  y={pos.y + pos.r + 14}
                  fill={isActive ? '#f1f5f9' : '#94a3b8'}
                  fontSize={node.isDirect ? '10' : '9'}
                  fontWeight={node.isDirect ? '600' : '400'}
                  textAnchor="middle"
                  fontFamily="'Inter'"
                  className="pointer-events-none"
                >
                  {node.name}
                </text>
              </g>
            );
          })}

          {/* Hover tooltip */}
          {hoveredNode && hoveredPos && (
            <g className="node-tooltip">
              <rect
                x={hoveredPos.x + hoveredPos.r + 10}
                y={hoveredPos.y - 36}
                width="160"
                height="68"
                rx="10"
                fill="rgba(8, 12, 20, 0.95)"
                stroke="rgba(255, 255, 255, 0.12)"
                strokeWidth="1"
              />
              <text x={hoveredPos.x + hoveredPos.r + 20} y={hoveredPos.y - 18} fill="#f1f5f9" fontSize="11" fontWeight="700" fontFamily="'JetBrains Mono'">
                {hoveredNode.name}
              </text>
              <text x={hoveredPos.x + hoveredPos.r + 20} y={hoveredPos.y - 2} fill="#94a3b8" fontSize="9" fontFamily="'Inter'">
                {hoveredNode.constraint} → {hoveredNode.resolvedVersion}
              </text>
              <text x={hoveredPos.x + hoveredPos.r + 20} y={hoveredPos.y + 14} fill={hoveredPos.color} fontSize="10" fontWeight="600" fontFamily="'JetBrains Mono'">
                Score: {hoveredNode.decayScore}/100
              </text>
              <text x={hoveredPos.x + hoveredPos.r + 20} y={hoveredPos.y + 26} fill="#64748b" fontSize="9" fontFamily="'Inter'">
                {hoveredNode.daysSinceLastRelease}d since last release
              </text>
            </g>
          )}
        </svg>

        {/* Legend Overlay */}
        <div className="absolute bottom-3 left-3 p-2.5 rounded-xl bg-slate-950/90 border border-white/8 text-[10px] space-y-1.5 backdrop-blur-md">
          {[
            { color: '#0d9488', label: 'Healthy (≥80)' },
            { color: '#d97706', label: 'Stale (60-79)' },
            { color: '#ea580c', label: 'High Risk (45-59)' },
            { color: '#e11d48', label: 'Critical / Yanked' },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-2 text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: color }} />
              <span>{label}</span>
            </div>
          ))}
        </div>

        {/* Zoom indicator */}
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/8 text-[10px] font-mono text-slate-500 backdrop-blur-md">
          {Math.round(zoom * 100)}%
        </div>
      </div>
    </div>
  );
};
