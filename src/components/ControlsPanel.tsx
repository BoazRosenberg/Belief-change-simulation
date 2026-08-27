import React, { useState } from 'react';
import { SimulationParameters } from '../types';
import { 
  Sliders, 
  RotateCcw, 
  Compass, 
  Users, 
  Eye, 
  Layers, 
  Zap, 
  BrainCircuit,
  ChevronDown,
  ChevronRight,
  Calculator,
  RefreshCw
} from 'lucide-react';

interface ControlsPanelProps {
  params: SimulationParameters;
  onChangeParams: (newParams: SimulationParameters) => void;
  onResetParams: () => void;
  onReseedPopulation: () => void;
  onOpenEquations: () => void;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  params,
  onChangeParams,
  onResetParams,
  onReseedPopulation,
  onOpenEquations,
}) => {
  const [collapsedSections, setCollapsedSections] = useState<{ [key: string]: boolean }>({
    evidence: false,
    motivation: false,
    social: false,
    beliefs: false,
    movement: true,
  });

  const toggleSection = (section: string) => {
    setCollapsedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const updateParam = <K extends keyof SimulationParameters>(key: K, value: SimulationParameters[K]) => {
    onChangeParams({
      ...params,
      [key]: value,
    });
  };

  const socialWeight = params.B_social_weight;
  const estimateWeight = 1.0 - socialWeight;

  return (
    <aside className="w-full flex flex-col h-full bg-white border-r border-slate-200 text-slate-800 shadow-sm overflow-hidden select-none">
      
      {/* Panel Top Header */}
      <div className="p-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded bg-indigo-50 text-indigo-600">
            <Sliders className="w-4 h-4" />
          </div>
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Arena Parameters
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            id="btn-reseed-pop"
            onClick={onReseedPopulation}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Reseed Agent Population"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            id="btn-open-equations-sidebar"
            onClick={onOpenEquations}
            className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 transition-colors cursor-pointer"
            title="View mathematical equations"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Math</span>
          </button>
          <button
            id="btn-reset-params"
            onClick={onResetParams}
            className="text-slate-500 hover:text-slate-800 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            title="Reset parameters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Parameters List */}
      <div className="flex-1 overflow-y-auto p-3 pb-24 space-y-3 custom-scrollbar text-xs">
        
        {/* ========================================================= */}
        {/* 1. EVIDENCE COLLAPSIBLE WINDOW */}
        {/* ========================================================= */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shrink-0">
          <button
            onClick={() => toggleSection('evidence')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-600" />
              <span className="font-bold">Evidence</span>
            </div>
            {collapsedSections['evidence'] ? <ChevronRight className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          {!collapsedSections['evidence'] && (
            <div className="p-3 pt-0 space-y-3 border-t border-slate-200/60">
              {/* Evidence Mean */}
              <div className="space-y-1 pt-2">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">True Evidence Mean <span className="font-mono text-emerald-800 text-[11px] font-bold">(μ_E)</span></span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    {params.E_mean.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-e-mean"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.E_mean}
                  onChange={e => updateParam('E_mean', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.00 (Signal to 0)</span>
                  <span>0.50</span>
                  <span>1.00 (Signal to 1)</span>
                </div>
              </div>

              {/* Variance in Mean between Individuals */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Variance in Mean Between Individuals <span className="font-mono text-emerald-800 text-[11px] font-bold">(Var(μ_E))</span></span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    {(params.E_mean_variance || 0).toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-e-mean-variance"
                  type="range"
                  min="0.0"
                  max="0.90"
                  step="0.05"
                  value={params.E_mean_variance || 0}
                  onChange={e => updateParam('E_mean_variance', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.00 (Identical means)</span>
                  <span>0.90 (High variance)</span>
                </div>
              </div>

              {/* Evidence Ambiguity (Noise) */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Evidence Ambiguity / Noise <span className="font-mono text-teal-800 text-[11px] font-bold">(σ_E)</span></span>
                  <span className="font-mono font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                    {params.E_ambiguity.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-e-ambiguity"
                  type="range"
                  min="0.0"
                  max="0.95"
                  step="0.02"
                  value={params.E_ambiguity}
                  onChange={e => updateParam('E_ambiguity', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.00 (Deterministic)</span>
                  <span>0.95 (High Noise)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 2. MOTIVATION COLLAPSIBLE WINDOW */}
        {/* ========================================================= */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shrink-0">
          <button
            onClick={() => toggleSection('motivation')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-rose-600" />
              <span className="font-bold">Motivation</span>
            </div>
            {collapsedSections['motivation'] ? <ChevronRight className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          {!collapsedSections['motivation'] && (
            <div className="p-3 pt-0 space-y-3 border-t border-slate-200/60">
              <div className="space-y-1 pt-2">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Mean Motivation <span className="font-mono text-rose-800 text-[11px] font-bold">(M_mean)</span></span>
                  <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    {params.M_mean.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-m-mean"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.01"
                  value={params.M_mean}
                  onChange={e => updateParam('M_mean', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.00 (Unbiased)</span>
                  <span>0.50 (Moderate)</span>
                  <span>1.00 (Biased to 0)</span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Population Dispersion <span className="font-mono text-rose-800 text-[11px] font-bold">(M_dispersion)</span></span>
                  <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    {params.M_dispersion.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-m-dispersion"
                  type="range"
                  min="0.01"
                  max="0.95"
                  step="0.02"
                  value={params.M_dispersion}
                  onChange={e => updateParam('M_dispersion', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.01 (Homogeneous)</span>
                  <span>0.95 (Heterogeneous)</span>
                </div>
              </div>

              {/* Diminished Social Effect for Unbiased Agents */}
              <div className="space-y-1 pt-1 border-t border-slate-200/50">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Diminished Social for Unbiased <span className="font-mono text-rose-800 text-[11px] font-bold">(M_autonomy)</span></span>
                  <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    {(params.M_unbiased_autonomy ?? 0).toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-m-unbiased-autonomy"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.M_unbiased_autonomy ?? 0}
                  onChange={e => updateParam('M_unbiased_autonomy', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium leading-tight">
                  <span>0.0 (Standard)</span>
                  <span>0.5 (Partial)</span>
                  <span>1.0 (Unbiased rely solely on estimates)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 3. SOCIAL EFFECTS COLLAPSIBLE WINDOW */}
        {/* ========================================================= */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shrink-0">
          <button
            onClick={() => toggleSection('social')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-600" />
              <span className="font-bold">Social Effects</span>
            </div>
            {collapsedSections['social'] ? <ChevronRight className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          {!collapsedSections['social'] && (
            <div className="p-3 pt-0 space-y-3 border-t border-slate-200/60">
              {/* Overweight Unbiased Agents in Social Consensus */}
              <div className="space-y-1 pt-2">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Weight of Unbiased in Consensus <span className="font-mono text-sky-800 text-[11px] font-bold">(S_motivation)</span></span>
                  <span className="font-mono font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                    {params.S_motivation.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-s-motivation"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={params.S_motivation}
                  onChange={e => updateParam('S_motivation', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.0 (Equal Mean)</span>
                  <span>0.5 (Moderate Bias)</span>
                  <span>1.0 (Dominant Unbiased)</span>
                </div>
              </div>

              {/* Spatial Norm Radius */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Social Neighborhood Radius <span className="font-mono text-sky-800 text-[11px] font-bold">(S_radius)</span></span>
                  <span className="font-mono font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                    {params.S_radius.toFixed(0)}px
                  </span>
                </div>
                <input
                  id="slider-s-radius"
                  type="range"
                  min="20"
                  max="200"
                  step="5"
                  value={params.S_radius}
                  onChange={e => updateParam('S_radius', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>20px (Local)</span>
                  <span>200px (Global)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 4. BELIEFS COLLAPSIBLE WINDOW */}
        {/* ========================================================= */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shrink-0">
          <button
            onClick={() => toggleSection('beliefs')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-indigo-600" />
              <span className="font-bold">Beliefs</span>
            </div>
            {collapsedSections['beliefs'] ? <ChevronRight className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          {!collapsedSections['beliefs'] && (
            <div className="p-3 pt-0 space-y-3.5 border-t border-slate-200/60">
              {/* Relative Weight Slider */}
              <div className="space-y-1 pt-2">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Relative Weight: Social vs. Estimate <span className="font-mono text-indigo-800 text-[11px] font-bold">(B_social_weight)</span></span>
                  <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                    {params.B_social_weight.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-b-social-weight"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.B_social_weight}
                  onChange={e => updateParam('B_social_weight', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.0 (Only Estimate)</span>
                  <span>0.5 (Balanced)</span>
                  <span>1.0 (Only Social)</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 pt-0.5 font-medium">
                  <span>Estimate: <strong className="text-teal-700">{(estimateWeight * 100).toFixed(0)}%</strong></span>
                  <span>Social: <strong className="text-sky-700">{(socialWeight * 100).toFixed(0)}%</strong></span>
                </div>
              </div>

              {/* Belief Update Speed */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Belief Update Speed <span className="font-mono text-amber-800 text-[11px] font-bold">(B_update_speed)</span></span>
                  <span className="font-mono font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                    {params.B_update_speed.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-b-update-speed"
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.05"
                  value={params.B_update_speed}
                  onChange={e => updateParam('B_update_speed', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.05 (Inertial)</span>
                  <span>0.50 (Standard)</span>
                  <span>1.00 (Rapid)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 5. GEOGRAPHIC MOVEMENT & POPULATION */}
        {/* ========================================================= */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shrink-0">
          <button
            onClick={() => toggleSection('movement')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-purple-600" />
              <span className="font-bold">Movement &amp; Population</span>
            </div>
            {collapsedSections['movement'] ? <ChevronRight className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </button>

          {!collapsedSections['movement'] && (
            <div className="p-3 pt-0 space-y-3 border-t border-slate-200/60">
              <div className="space-y-1 pt-2">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Random Walk Diffusion <span className="font-mono text-purple-800 text-[11px] font-bold">(G_random)</span></span>
                  <span className="font-mono font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                    {params.G_random.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-g-random"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.G_random}
                  onChange={e => updateParam('G_random', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Homophily Attraction <span className="font-mono text-purple-800 text-[11px] font-bold">(G_homo)</span></span>
                  <span className="font-mono font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                    {params.G_homo.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-g-homo"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.G_homo}
                  onChange={e => updateParam('G_homo', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Agent Population <span className="font-mono text-slate-800 text-[11px] font-bold">(N)</span></span>
                  <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {params.agentCount}
                  </span>
                </div>
                <input
                  id="slider-agent-count"
                  type="range"
                  min="20"
                  max="350"
                  step="10"
                  value={params.agentCount}
                  onChange={e => updateParam('agentCount', parseInt(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="font-semibold text-slate-700">Simulation Speed <span className="font-mono text-slate-800 text-[11px] font-bold">(Speed / Δt)</span></span>
                  <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {params.simulationSpeed.toFixed(1)}x
                  </span>
                </div>
                <input
                  id="slider-simulation-speed"
                  type="range"
                  min="0.2"
                  max="3.0"
                  step="0.1"
                  value={params.simulationSpeed}
                  onChange={e => updateParam('simulationSpeed', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
              </div>
            </div>
          )}
        </div>

      </div>
    </aside>
  );
};
