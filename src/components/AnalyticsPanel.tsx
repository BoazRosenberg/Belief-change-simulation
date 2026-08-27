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
  const binCount = 20;
  const binsLowTau = new Array(binCount).fill(0);
  const binsHighTau = new Array(binCount).fill(0);
  const binsEstimate = new Array(binCount).fill(0);

  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    const binIdxB = Math.min(binCount - 1, Math.floor(a.belief * binCount));
    const binIdxQ = Math.min(binCount - 1, Math.floor(a.estimate * binCount));
    
    if (a.tau < 0.25) {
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
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm text-slate-800 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-800 tracking-wide">Real-time Analytics</h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs text-slate-500">
          <span>Agents: <strong className="text-slate-800">{agents.length}</strong></span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        
        {/* SUMMARY METRIC CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {/* Mean Belief vs E_mean */}
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Mean Belief</div>
            <div className="text-lg font-bold font-mono text-indigo-700 mt-0.5">
              {stats.meanBelief.toFixed(3)}
            </div>
            <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
              <span>E_mean:</span>
              <span className="text-emerald-700 font-mono font-bold">{params.E_mean.toFixed(2)}</span>
            </div>
          </div>

          {/* Mean RL Estimate Q */}
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Mean Estimate (Q)</div>
            <div className="text-lg font-bold font-mono text-teal-700 mt-0.5">
              {stats.meanEstimate.toFixed(3)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              RL Learning Average
            </div>
          </div>

          {/* Discrepancy from Ground Truth */}
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Truth Discrepancy</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${
              stats.trueEvidenceDiscrepancy < 0.08 ? 'text-emerald-600' : stats.trueEvidenceDiscrepancy < 0.20 ? 'text-amber-600' : 'text-rose-600'
            }`}>
              {stats.trueEvidenceDiscrepancy.toFixed(3)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {stats.trueEvidenceDiscrepancy < 0.08 ? 'Accurate Convergence' : 'Motivated Distortion'}
            </div>
          </div>

          {/* Pearson r(tau, Belief) */}
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">r(τ, Belief) Bias</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${
              Math.abs(stats.tauBeliefCorrelation) > 0.5 ? 'text-amber-700' : 'text-slate-800'
            }`}>
              r = {stats.tauBeliefCorrelation.toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {Math.abs(stats.tauBeliefCorrelation) > 0.5 ? 'Motivated Lock-in' : 'Evidence Dominates'}
            </div>
          </div>

          {/* Polarization Index */}
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Polarization Spread</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${
              stats.polarizationIndex > 0.55 ? 'text-rose-600' : stats.polarizationIndex > 0.3 ? 'text-amber-600' : 'text-sky-700'
            }`}>
              {stats.polarizationIndex.toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {stats.polarizationIndex > 0.55 ? 'Bimodal Division' : 'Unimodal Consensus'}
            </div>
          </div>

          {/* Spatial Segregation */}
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Spatial Homophily</div>
            <div className="text-lg font-bold font-mono text-purple-700 mt-0.5">
              {stats.homophilyIndex.toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {stats.homophilyIndex > 0.75 ? 'Echo Enclaves' : 'Mixed Encounters'}
            </div>
          </div>
        </div>

        {/* 1. BELIEF DISTRIBUTION HISTOGRAM */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Belief Distribution</span>
            </div>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-rose-500"></span>
                <span className="text-slate-600">τ &lt; 0.25 (Biased)</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded bg-cyan-600"></span>
                <span className="text-slate-600">τ &ge; 0.40 (Unbiased)</span>
              </span>
            </div>
          </div>

          {/* Histogram Visual Canvas */}
          <div className="relative h-28 w-full bg-white rounded-lg border border-slate-200 pt-4 pb-2 px-1 flex items-end justify-between">
            {/* Ground Truth Vertical Marker */}
            <div 
              className="absolute top-0 bottom-0 z-20 pointer-events-none flex flex-col items-center"
              style={{ left: `${eMeanPercent}%` }}
            >
              <span className="text-[9px] font-mono font-bold bg-emerald-600 text-white px-1 py-0.2 rounded -translate-x-1/2 -translate-y-1 shadow-sm">
                E_mean: {params.E_mean.toFixed(2)}
              </span>
              <div className="w-0.5 h-full bg-emerald-500"></div>
            </div>

            {/* Mean Population Belief Vertical Line */}
            <div 
              className="absolute top-2 bottom-0 z-10 pointer-events-none flex flex-col items-center"
              style={{ left: `${meanBeliefPercent}%` }}
            >
              <div className="w-0.5 h-full bg-indigo-500 border-r border-dashed border-indigo-400"></div>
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
                  <div className="w-full flex flex-col justify-end rounded-t overflow-hidden" style={{ height: `${heightPercent}%` }}>
                    {h1Percent > 0 && (
                      <div 
                        className="w-full bg-cyan-500 transition-all duration-75"
                        style={{ height: `${(h1Percent / heightPercent) * 100}%` }}
                      />
                    )}
                    {h0Percent > 0 && (
                      <div 
                        className="w-full bg-rose-500 transition-all duration-75"
                        style={{ height: `${(h0Percent / heightPercent) * 100}%` }}
                      />
                    )}
                  </div>

                  <div 
                    className="w-full h-1.5 mt-0.5 rounded-sm border border-slate-200" 
                    style={{ backgroundColor: pipColor }}
                  />
                </div>
              );
            })}
          </div>

          {/* Histogram Axis Labels */}
          <div className="flex justify-between text-[10px] font-mono px-1 text-slate-500">
            <span className="text-rose-600 font-bold">0.0 (Red)</span>
            <span>0.25</span>
            <span className="text-indigo-600 font-bold">0.50</span>
            <span>0.75</span>
            <span className="text-cyan-600 font-bold">1.00 (Blue)</span>
          </div>
        </div>

        {/* 2. TIME-SERIES TRAJECTORY TRACKER */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
              <span>Dynamics Trajectory</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-emerald-600"></span>
                <span className="text-emerald-700">E_mean</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-indigo-600"></span>
                <span className="text-indigo-700">Mean B</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 bg-rose-500"></span>
                <span className="text-rose-600">Biased</span>
              </span>
            </div>
          </div>

          {/* Time Series SVG Chart */}
          <div className="h-28 w-full bg-white rounded-lg border border-slate-200 p-1 relative overflow-hidden">
            {timeSeries.length > 2 ? (
              <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <line x1="0" y1="25" x2="100" y2="25" stroke="#f1f5f9" strokeWidth="0.8" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="#f1f5f9" strokeWidth="0.8" />
                <line x1="0" y1="75" x2="100" y2="75" stroke="#f1f5f9" strokeWidth="0.8" />

                {/* True Evidence Horizontal Line */}
                <line 
                  x1="0" 
                  y1={100 - params.E_mean * 100} 
                  x2="100" 
                  y2={100 - params.E_mean * 100} 
                  stroke="#059669" 
                  strokeWidth="1.5" 
                  strokeDasharray="2,2" 
                />

                {/* Low Tau Group Trajectory */}
                <polyline
                  fill="none"
                  stroke="#e11d48"
                  strokeWidth="1.5"
                  points={timeSeries.map((p, idx) => {
                    const x = (idx / (timeSeries.length - 1)) * 100;
                    const y = 100 - p.meanLowTau * 100;
                    return `${x},${y}`;
                  }).join(' ')}
                />

                {/* High Tau Group Trajectory */}
                <polyline
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="1.5"
                  points={timeSeries.map((p, idx) => {
                    const x = (idx / (timeSeries.length - 1)) * 100;
                    const y = 100 - p.meanHighTau * 100;
                    return `${x},${y}`;
                  }).join(' ')}
                />

                {/* Overall Mean Belief Trajectory */}
                <polyline
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="2"
                  points={timeSeries.map((p, idx) => {
                    const x = (idx / (timeSeries.length - 1)) * 100;
                    const y = 100 - p.meanBelief * 100;
                    return `${x},${y}`;
                  }).join(' ')}
                />
              </svg>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-mono">
                Accumulating timeline history...
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
