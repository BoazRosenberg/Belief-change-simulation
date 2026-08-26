import React from 'react';
import { Agent, SimulationParameters, SimulationStats, TimeSeriesPoint } from '../types';
import { BarChart3, TrendingUp, Activity, Compass, Heart, Eye, BrainCircuit } from 'lucide-react';
import { getBeliefHex } from '../utils/colors';

interface AnalyticsPanelProps {
  agents: Agent[];
  stats: SimulationStats;
  params: SimulationParameters;
  timeSeries: TimeSeriesPoint[];
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  agents,
  stats,
  params,
  timeSeries,
}) => {
  // Compute 20-bin histogram of beliefs partitioned by tau (<0.5 vs >=0.5)
  const binCount = 20;
  const binsLowTau = new Array(binCount).fill(0);
  const binsHighTau = new Array(binCount).fill(0);
  const binsEstimate = new Array(binCount).fill(0);

  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    const binIdxB = Math.min(binCount - 1, Math.floor(a.belief * binCount));
    const binIdxQ = Math.min(binCount - 1, Math.floor(a.estimate * binCount));
    
    if (a.tau < 0.5) {
      binsLowTau[binIdxB]++;
    } else {
      binsHighTau[binIdxB]++;
    }
    binsEstimate[binIdxQ]++;
  }

  const maxBinTotal = Math.max(1, ...binsLowTau.map((v, i) => v + binsHighTau[i]), ...binsEstimate);

  const eMeanPercent = params.E_mean * 100;
  const meanBeliefPercent = stats.meanBelief * 100;

  return (
    <div className="flex flex-col h-full bg-[#0e0e11]/90 border border-zinc-800/80 rounded-xl overflow-hidden shadow-2xl text-zinc-200 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#121216]/80 border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-100 tracking-wide font-mono">Real-time Scientific Analytics</h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
          <span>Agents: <strong className="text-zinc-100">{agents.length}</strong></span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        
        {/* SUMMARY METRIC CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {/* Mean Belief vs E_mean */}
          <div className="bg-[#131317]/80 p-2.5 rounded-lg border border-zinc-800/90">
            <div className="text-[10px] text-zinc-400 font-medium">Mean Belief</div>
            <div className="text-lg font-bold font-mono text-purple-300 mt-0.5">
              {stats.meanBelief.toFixed(3)}
            </div>
            <div className="text-[10px] text-zinc-500 flex items-center gap-1 mt-0.5">
              <span>E_mean:</span>
              <span className="text-emerald-400 font-mono font-semibold">{params.E_mean.toFixed(2)}</span>
            </div>
          </div>

          {/* Mean RL Estimate Q */}
          <div className="bg-[#131317]/80 p-2.5 rounded-lg border border-zinc-800/90">
            <div className="text-[10px] text-zinc-400 font-medium">Mean RL Estimate (Q)</div>
            <div className="text-lg font-bold font-mono text-indigo-300 mt-0.5">
              {stats.meanEstimate.toFixed(3)}
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              Subject RL Learning
            </div>
          </div>

          {/* Discrepancy from Ground Truth */}
          <div className="bg-[#131317]/80 p-2.5 rounded-lg border border-zinc-800/90">
            <div className="text-[10px] text-zinc-400 font-medium">|Belief - E_mean| Error</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${
              stats.trueEvidenceDiscrepancy < 0.08 ? 'text-emerald-400' : stats.trueEvidenceDiscrepancy < 0.20 ? 'text-amber-400' : 'text-rose-400'
            }`}>
              {stats.trueEvidenceDiscrepancy.toFixed(3)}
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              {stats.trueEvidenceDiscrepancy < 0.08 ? 'Truth Discovered' : 'Motivated Distortion'}
            </div>
          </div>

          {/* Pearson r(tau, Belief) */}
          <div className="bg-[#131317]/80 p-2.5 rounded-lg border border-zinc-800/90">
            <div className="text-[10px] text-zinc-400 font-medium">r(τ, Belief) Motivated Bias</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${
              Math.abs(stats.tauBeliefCorrelation) > 0.5 ? 'text-amber-400' : 'text-zinc-300'
            }`}>
              r = {stats.tauBeliefCorrelation.toFixed(2)}
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              {Math.abs(stats.tauBeliefCorrelation) > 0.5 ? 'Strong Motivated Lock-in' : 'Evidence Dominates'}
            </div>
          </div>

          {/* Polarization Index */}
          <div className="bg-[#131317]/80 p-2.5 rounded-lg border border-zinc-800/90">
            <div className="text-[10px] text-zinc-400 font-medium">Polarization Spread</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${
              stats.polarizationIndex > 0.55 ? 'text-rose-400' : stats.polarizationIndex > 0.3 ? 'text-amber-400' : 'text-sky-400'
            }`}>
              {stats.polarizationIndex.toFixed(2)}
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              {stats.polarizationIndex > 0.55 ? 'Bimodal Division' : 'Unimodal Consensus'}
            </div>
          </div>

          {/* Spatial Segregation / Homophily */}
          <div className="bg-[#131317]/80 p-2.5 rounded-lg border border-zinc-800/90">
            <div className="text-[10px] text-zinc-400 font-medium">Spatial Homophily</div>
            <div className="text-lg font-bold font-mono text-purple-300 mt-0.5">
              {stats.homophilyIndex.toFixed(2)}
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              {stats.homophilyIndex > 0.75 ? 'Echo Enclaves' : 'Mixed Encounters'}
            </div>
          </div>
        </div>

        {/* 1. BELIEF DISTRIBUTION HISTOGRAM */}
        <div className="bg-[#131317]/80 p-3.5 rounded-lg border border-zinc-800/90 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-200 font-mono">
              <BarChart3 className="w-3.5 h-3.5 text-purple-400" />
              <span>Belief Distribution by Motivation τ</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-red-500"></span>
                <span className="text-zinc-400">τ &lt; 0.50 (Prefers 0)</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-blue-500"></span>
                <span className="text-zinc-400">τ &ge; 0.50 (Prefers 1)</span>
              </span>
            </div>
          </div>

          {/* Histogram Visual Canvas */}
          <div className="relative h-28 w-full bg-[#0c0c0f] rounded border border-zinc-800/90 pt-4 pb-2 px-1 flex items-end justify-between">
            
            {/* Ground Truth Vertical Marker */}
            <div 
              className="absolute top-0 bottom-0 z-20 pointer-events-none flex flex-col items-center"
              style={{ left: `${eMeanPercent}%` }}
            >
              <span className="text-[9px] font-mono font-bold bg-emerald-500 text-zinc-950 px-1 py-0.2 rounded -translate-x-1/2 -translate-y-1 shadow">
                E_mean: {params.E_mean.toFixed(2)}
              </span>
              <div className="w-0.5 h-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"></div>
            </div>

            {/* Mean Population Belief Vertical Line */}
            <div 
              className="absolute top-2 bottom-0 z-10 pointer-events-none flex flex-col items-center"
              style={{ left: `${meanBeliefPercent}%` }}
            >
              <div className="w-0.5 h-full bg-purple-400/80 border-r border-dashed border-purple-300"></div>
            </div>

            {/* 20 Histogram Bars */}
            {Array.from({ length: binCount }).map((_, idx) => {
              const count0 = binsLowTau[idx];
              const count1 = binsHighTau[idx];
              const total = count0 + count1;
              const heightPercent = (total / maxBinTotal) * 100;
              const h0Percent = total > 0 ? (count0 / total) * heightPercent : 0;
              const h1Percent = total > 0 ? (count1 / total) * heightPercent : 0;

              const binMid = (idx + 0.5) / binCount;
              const pipColor = getBeliefHex(binMid);

              return (
                <div 
                  key={idx} 
                  className="flex-1 flex flex-col justify-end items-center h-full px-0.5 group relative"
                >
                  {/* Tooltip on hover */}
                  <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center bg-zinc-800 text-zinc-200 text-[10px] px-1.5 py-1 rounded shadow-lg z-30 pointer-events-none whitespace-nowrap font-mono">
                    <span>Range: {(idx / binCount).toFixed(2)} - {((idx + 1) / binCount).toFixed(2)}</span>
                    <span>Total: {total} (Low-τ: {count0}, High-τ: {count1})</span>
                  </div>

                  {/* Stacked bar */}
                  <div className="w-full flex flex-col justify-end rounded-t overflow-hidden" style={{ height: `${heightPercent}%` }}>
                    {h1Percent > 0 && (
                      <div 
                        className="w-full bg-blue-500/85 transition-all duration-75"
                        style={{ height: `${(h1Percent / heightPercent) * 100}%` }}
                      />
                    )}
                    {h0Percent > 0 && (
                      <div 
                        className="w-full bg-red-500/85 transition-all duration-75"
                        style={{ height: `${(h0Percent / heightPercent) * 100}%` }}
                      />
                    )}
                  </div>

                  {/* Base pip */}
                  <div 
                    className="w-full h-1.5 mt-0.5 rounded-sm border border-zinc-700/60" 
                    style={{ backgroundColor: pipColor }}
                  />
                </div>
              );
            })}
          </div>

          {/* Histogram Axis Labels */}
          <div className="flex justify-between text-[10px] font-mono px-1">
            <span className="text-red-400 font-bold">0.0 (Red)</span>
            <span className="text-zinc-400">0.25</span>
            <span className="text-purple-400 font-bold">0.50 (Purple)</span>
            <span className="text-zinc-400">0.75</span>
            <span className="text-blue-400 font-bold">1.0 (Blue)</span>
          </div>
        </div>

        {/* 2. TIME-SERIES TRAJECTORY TRACKER */}
        <div className="bg-[#131317]/80 p-3.5 rounded-lg border border-zinc-800/90 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-200 font-mono">
              <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
              <span>Dynamics Trajectory: Beliefs & RL Estimates</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-emerald-400"></span>
                <span className="text-emerald-400">E_mean</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-purple-400"></span>
                <span className="text-purple-300">Mean B</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-indigo-400"></span>
                <span className="text-indigo-300">Mean Q</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-red-400"></span>
                <span className="text-red-300">Low-τ</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-blue-400"></span>
                <span className="text-blue-300">High-τ</span>
              </span>
            </div>
          </div>

          {/* Time Series SVG Chart */}
          <div className="h-28 w-full bg-[#0c0c0f] rounded border border-zinc-800/90 p-1 relative overflow-hidden">
            {timeSeries.length > 2 ? (
              <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                {/* Horizontal reference grid lines */}
                <line x1="0" y1="25" x2="100" y2="25" stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
                <line x1="0" y1="75" x2="100" y2="75" stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />

                {/* True Evidence Horizontal Line */}
                <line 
                  x1="0" 
                  y1={100 - params.E_mean * 100} 
                  x2="100" 
                  y2={100 - params.E_mean * 100} 
                  stroke="#34d399" 
                  strokeWidth="1.5" 
                  strokeDasharray="2,2" 
                />

                {/* Low Tau Group Trajectory (Red) */}
                <polyline
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1.5"
                  points={timeSeries.map((p, idx) => {
                    const x = (idx / (timeSeries.length - 1)) * 100;
                    const y = 100 - p.meanLowTau * 100;
                    return `${x},${y}`;
                  }).join(' ')}
                />

                {/* High Tau Group Trajectory (Blue) */}
                <polyline
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="1.5"
                  points={timeSeries.map((p, idx) => {
                    const x = (idx / (timeSeries.length - 1)) * 100;
                    const y = 100 - p.meanHighTau * 100;
                    return `${x},${y}`;
                  }).join(' ')}
                />

                {/* Mean Estimate Q Trajectory (Indigo) */}
                <polyline
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="1.5"
                  strokeDasharray="2,2"
                  points={timeSeries.map((p, idx) => {
                    const x = (idx / (timeSeries.length - 1)) * 100;
                    const y = 100 - p.meanEstimate * 100;
                    return `${x},${y}`;
                  }).join(' ')}
                />

                {/* Overall Mean Belief Trajectory (Purple) */}
                <polyline
                  fill="none"
                  stroke="#c084fc"
                  strokeWidth="2"
                  points={timeSeries.map((p, idx) => {
                    const x = (idx / (timeSeries.length - 1)) * 100;
                    const y = 100 - p.meanBelief * 100;
                    return `${x},${y}`;
                  }).join(' ')}
                />
              </svg>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-500 text-xs font-mono">
                Accumulating timeline history...
              </div>
            )}
          </div>
        </div>

        {/* 3. SUBGROUP COMPARISON BREAKDOWN */}
        <div className="bg-[#131317]/80 p-3.5 rounded-lg border border-zinc-800/90 space-y-2">
          <div className="font-semibold text-zinc-200 font-mono">Motivation τ Subgroups vs. Ground Truth</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-[#0c0c0f] rounded border border-red-500/20 space-y-1">
              <div className="flex justify-between items-center text-red-300 font-medium">
                <span>τ &lt; 0.45 (Motivated to 0)</span>
                <span className="w-2.5 h-2.5 rounded-full border-2 border-red-400"></span>
              </div>
              <div className="text-base font-bold font-mono text-zinc-100">
                {stats.meanBeliefLowTau.toFixed(3)}
              </div>
              <div className="text-[10px] text-zinc-400">
                RL Est Q: <span className="font-mono text-zinc-300">{stats.meanEstimateLowTau.toFixed(3)}</span>
              </div>
            </div>

            <div className="p-2 bg-[#0c0c0f] rounded border border-blue-500/20 space-y-1">
              <div className="flex justify-between items-center text-blue-300 font-medium">
                <span>τ &gt; 0.55 (Motivated to 1)</span>
                <span className="w-2.5 h-2.5 rounded-full border-2 border-blue-400"></span>
              </div>
              <div className="text-base font-bold font-mono text-zinc-100">
                {stats.meanBeliefHighTau.toFixed(3)}
              </div>
              <div className="text-[10px] text-zinc-400">
                RL Est Q: <span className="font-mono text-zinc-300">{stats.meanEstimateHighTau.toFixed(3)}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

