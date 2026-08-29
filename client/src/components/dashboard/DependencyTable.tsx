import React, { useState, useMemo } from 'react';
import { ArrowUpDown, Search, Package } from 'lucide-react';
import { GraphNode } from '../../types';

interface DependencyTableProps {
  nodes: GraphNode[];
  onSelectNode: (node: GraphNode) => void;
}

export const DependencyTable: React.FC<DependencyTableProps> = ({ nodes, onSelectNode }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'decayScore' | 'name' | 'daysSinceLastRelease'>('decayScore');
  const [sortAsc, setSortAsc] = useState(true);

  const sortedNodes = useMemo(() => {
    return [...nodes]
      .filter(n => n.name.toLowerCase().includes(searchTerm.toLowerCase()) || n.constraint.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => {
        let diff = 0;
        if (sortField === 'decayScore') diff = a.decayScore - b.decayScore;
        else if (sortField === 'daysSinceLastRelease') diff = a.daysSinceLastRelease - b.daysSinceLastRelease;
        else diff = a.name.localeCompare(b.name);
        return sortAsc ? diff : -diff;
      });
  }, [nodes, searchTerm, sortField, sortAsc]);

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="glass-card p-6 space-y-4 animate-fade-in-up stagger-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Package className="h-4 w-4 text-cyan-400" />
            Dependency Inventory & Remediation Matrix
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Comprehensive audit of direct and transitive package pins, staleness, and suggested bumps.
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search inventory..."
            className="pl-8 pr-3 py-1.5 bg-slate-900/80 border border-white/10 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 w-52 font-mono transition-all"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto rounded-xl border border-white/[0.04]">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-900/80 text-slate-500 font-mono uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('name')}>
                <div className="flex items-center gap-1.5">
                  <span>Package</span>
                  <ArrowUpDown className="h-3 w-3" />
                </div>
              </th>
              <th className="py-3 px-4">Pin / Constraint</th>
              <th className="py-3 px-4">Resolved</th>
              <th className="py-3 px-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('daysSinceLastRelease')}>
                <div className="flex items-center gap-1.5">
                  <span>Last Release</span>
                  <ArrowUpDown className="h-3 w-3" />
                </div>
              </th>
              <th className="py-3 px-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('decayScore')}>
                <div className="flex items-center gap-1.5">
                  <span>Decay Score</span>
                  <ArrowUpDown className="h-3 w-3" />
                </div>
              </th>
              <th className="py-3 px-4">Remediation Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04] font-mono text-[11px]">
            {sortedNodes.map((node, idx) => {
              let scoreColor = 'text-teal-400';
              let badgeBg = 'bg-teal-500/10 text-teal-300 border-teal-500/20';

              if (node.isYanked || node.decayScore < 45) {
                scoreColor = 'text-rose-400';
                badgeBg = 'bg-rose-500/10 text-rose-300 border-rose-500/20';
              } else if (node.decayScore < 60) {
                scoreColor = 'text-orange-400';
                badgeBg = 'bg-orange-500/10 text-orange-300 border-orange-500/20';
              } else if (node.decayScore < 80) {
                scoreColor = 'text-amber-400';
                badgeBg = 'bg-amber-500/10 text-amber-300 border-amber-500/20';
              }

              return (
                <tr
                  key={node.id}
                  className="hover:bg-white/[0.03] cursor-pointer transition-colors group"
                  onClick={() => onSelectNode(node)}
                >
                  <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                    <span className="group-hover:text-teal-300 transition-colors">{node.name}</span>
                    {node.isDirect ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-slate-800/80 text-slate-400 border border-white/5">
                        Direct
                      </span>
                    ) : (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/15">
                        Trans.
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-400">{node.constraint}</td>
                  <td className="py-3 px-4 text-slate-400">{node.resolvedVersion}</td>
                  <td className="py-3 px-4 text-slate-500">
                    {node.daysSinceLastRelease > 365 ? (
                      <span className="text-amber-400 font-semibold">{node.daysSinceLastRelease}d ago</span>
                    ) : (
                      <span>{node.daysSinceLastRelease}d ago</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${badgeBg}`}>
                      {node.decayScore}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-sans max-w-xs truncate text-[11px]">
                    {node.remediation}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
