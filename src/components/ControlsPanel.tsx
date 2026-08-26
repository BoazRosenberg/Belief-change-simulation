import React, { useState } from 'react';
import { SimulationParameters } from '../types';
import { betaParamsFromMeanDispersion, betaPdf } from '../simulation/physics';
import { 
  Sliders, 
  RotateCcw, 
  Compass, 
  Users, 
  Heart, 
  Eye, 
  Layers, 
  Zap, 
  Activity, 
  ShieldAlert, 
  Info,
  ChevronDown,
  ChevronRight,
  Calculator,
  BrainCircuit,
  Sparkles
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
  const [collapsedSections, setCollapsedSections] = useState<{ [key: string]: boolean }>({});

  const toggleSection = (section: string) => {
    setCollapsedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const updateParam = <K extends keyof SimulationParameters>(key: K, value: SimulationParameters[K]) => {
    onChangeParams({
      ...params,
      [key]: value,
    });
  };

  // Compute live Beta shape parameters for previews
  const { alpha: alphaM, beta: betaM } = betaParamsFromMeanDispersion(params.M_mean, params.M_dispersion);
  const { alpha: alphaE, beta: betaE } = betaParamsFromMeanDispersion(params.E_mean, params.E_mean_variance);
  const { alpha: alphaAmbig, beta: betaAmbig } = betaParamsFromMeanDispersion(params.E_mean, params.E_ambiguity);

  // Generate SVG path for a Beta PDF curve
  const generateBetaPath = (alpha: number, beta: number, width = 200, height = 45) => {
    const points: string[] = [];
    const steps = 40;
    let maxPdf = 0.001;

    // Find max for scaling
    const vals: number[] = [];
    for (let i = 1; i < steps; i++) {
      const x = i / steps;
      const pdf = betaPdf(x, alpha, beta);
      vals.push(pdf);
      if (pdf > maxPdf && !isNaN(pdf) && isFinite(pdf)) {
        maxPdf = pdf;
      }
    }

    // Generate points
    points.push(`0,${height}`);
    for (let i = 1; i < steps; i++) {
      const x = (i / steps) * width;
      const pdf = vals[i - 1];
      const y = isNaN(pdf) || !isFinite(pdf) ? height : height - Math.min(1.0, pdf / maxPdf) * (height - 6);
      points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    points.push(`${width},${height}`);

    return points.join(' ');
  };

  return (
    <aside className="w-80 lg:w-88 flex flex-col h-full bg-[#101014] border-r border-zinc-800/90 text-zinc-200 shadow-2xl overflow-hidden select-none z-20">
      
      {/* Panel Top Header */}
      <div className="p-3.5 border-b border-zinc-800 bg-[#141418] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <h2 className="text-xs font-bold text-zinc-100 uppercase tracking-wider font-mono">
            Model Parameters
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            id="btn-open-equations-sidebar"
            onClick={onOpenEquations}
            className="flex items-center gap-1 text-[11px] font-mono px-2 py-1 bg-indigo-950/50 hover:bg-indigo-900/60 text-indigo-300 rounded border border-indigo-500/30 transition-colors"
            title="View mathematical equations & color-coded formula"
          >
            <Calculator className="w-3 h-3 text-indigo-400" />
            <span>Math</span>
          </button>
          <button
            id="btn-reset-params"
            onClick={onResetParams}
            className="text-zinc-400 hover:text-zinc-100 p-1 rounded hover:bg-zinc-800 transition-colors"
            title="Reset parameters to scenario default"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Parameters List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
        
        {/* ========================================================= */}
        {/* 1. GEOGRAPHIC MOVEMENT PARAMETERS */}
        {/* ========================================================= */}
        <div className="bg-[#15151a] rounded-xl border border-zinc-800/80 overflow-hidden shadow-sm">
          <button
            onClick={() => toggleSection('movement')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-zinc-200 hover:bg-zinc-800/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-purple-400" />
              <span>Geographic Movement</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                2 forces only
              </span>
              {collapsedSections['movement'] ? <ChevronRight className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
            </div>
          </button>

          {!collapsedSections['movement'] && (
            <div className="p-3 pt-0 space-y-3.5 border-t border-zinc-800/40">
              <div className="text-[10px] text-zinc-400 italic bg-zinc-900/60 px-2 py-1 rounded border border-zinc-800/60">
                Movement is governed by persistent random walk and regional mean belief attraction. S_radius does not affect movement.
              </div>

              {/* G_random Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-purple-400">G_random</strong>
                    <span className="text-zinc-500 text-[10px]">(Persistent Walk)</span>
                  </span>
                  <span className="text-purple-300 font-bold">{params.G_random.toFixed(2)}</span>
                </div>
                <input
                  id="slider-G-random"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.G_random}
                  onChange={e => updateParam('G_random', parseFloat(e.target.value))}
                  className="w-full accent-purple-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.0 (Stationary)</span>
                  <span>1.0 (High Directional Walk)</span>
                </div>
              </div>

              {/* G_homo Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-fuchsia-400">G_homo</strong>
                    <span className="text-zinc-500 text-[10px]">(Regional Pull Strength)</span>
                  </span>
                  <span className="text-fuchsia-300 font-bold">{params.G_homo.toFixed(2)}</span>
                </div>
                <input
                  id="slider-G-homo"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.G_homo}
                  onChange={e => updateParam('G_homo', parseFloat(e.target.value))}
                  className="w-full accent-fuchsia-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.0 (No Attraction)</span>
                  <span>1.0 (Strong Regional Separation)</span>
                </div>
              </div>

              {/* G_region_size Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-pink-400">G_region_size</strong>
                    <span className="text-zinc-500 text-[10px]">(Regional Scale)</span>
                  </span>
                  <span className="text-pink-300 font-bold">{Math.round(params.G_region_size || 110)} px</span>
                </div>
                <input
                  id="slider-G-region-size"
                  type="range"
                  min="30"
                  max="250"
                  step="5"
                  value={params.G_region_size || 110}
                  onChange={e => updateParam('G_region_size', parseInt(e.target.value, 10))}
                  className="w-full accent-pink-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>30 px (Narrow Local)</span>
                  <span>250 px (Wide Macro-Territory)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 2. SOCIAL EFFECT */}
        {/* ========================================================= */}
        <div className="bg-[#15151a] rounded-xl border border-zinc-800/80 overflow-hidden shadow-sm">
          <button
            onClick={() => toggleSection('social')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-zinc-200 hover:bg-zinc-800/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              <span>Social Effect Radius</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20">
                Homogeneous
              </span>
              {collapsedSections['social'] ? <ChevronRight className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
            </div>
          </button>

          {!collapsedSections['social'] && (
            <div className="p-3 pt-0 space-y-3.5 border-t border-zinc-800/40">
              <div className="text-[10px] text-zinc-400 italic bg-zinc-900/60 px-2 py-1 rounded border border-zinc-800/60">
                S_radius affects social cohesion reach only (not movement). S_motivation modulates peer influence and unmotivated agent susceptibility.
              </div>

              {/* S_radius Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-sky-400">S_radius</strong>
                    <span className="text-zinc-500 text-[10px]">(Social Reach)</span>
                  </span>
                  <span className="text-sky-300 font-bold">{params.S_radius} px</span>
                </div>
                <input
                  id="slider-S-radius"
                  type="range"
                  min="15"
                  max="220"
                  step="5"
                  value={params.S_radius}
                  onChange={e => updateParam('S_radius', parseInt(e.target.value))}
                  className="w-full accent-sky-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>15 px (Local Circle)</span>
                  <span>220 px (Global Arena)</span>
                </div>
              </div>

              {/* S_motivation Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-sky-300">S_motivation</strong>
                    <span className="text-zinc-500 text-[10px]">(Unmotivated Enlargement)</span>
                  </span>
                  <span className="text-sky-300 font-bold">{(params.S_motivation ?? 0).toFixed(2)}</span>
                </div>
                <input
                  id="slider-S-motivation"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={params.S_motivation ?? 0}
                  onChange={e => updateParam('S_motivation', parseFloat(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.0 (Equal Peer Effect)</span>
                  <span>1.0 (Unmotivated Dominate)</span>
                </div>
                <p className="text-[10px] text-zinc-400 leading-tight">
                  At 1.0, peer influence drops sharply for motivated surrounding peers (τ ≠ 0.5) while unmotivated agents become more susceptible.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 3. MOTIVATION (BETA DISTRIBUTION) */}
        {/* ========================================================= */}
        <div className="bg-[#15151a] rounded-xl border border-zinc-800/80 overflow-hidden shadow-sm">
          <button
            onClick={() => toggleSection('motivation')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-zinc-200 hover:bg-zinc-800/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-amber-400" />
              <span>Motivation Beta Distribution</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                τ ~ Beta(M)
              </span>
              {collapsedSections['motivation'] ? <ChevronRight className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
            </div>
          </button>

          {!collapsedSections['motivation'] && (
            <div className="p-3 pt-0 space-y-3.5 border-t border-zinc-800/40">
              <div className="text-[10px] text-zinc-400 bg-zinc-900/60 p-2 rounded border border-zinc-800/60 space-y-1">
                <div>Motivation parameter <strong className="text-amber-300 font-mono">τ</strong> is sampled per agent from <code className="text-amber-400 font-mono">Beta(M_mean, M_dispersion)</code>:</div>
                <div className="h-10 w-full bg-[#0c0c0f] rounded border border-zinc-800 relative overflow-hidden flex items-center justify-center">
                  <svg className="w-full h-full" viewBox="0 0 200 45" preserveAspectRatio="none">
                    <polygon
                      points={generateBetaPath(alphaM, betaM, 200, 45)}
                      className="fill-amber-500/20 stroke-amber-400"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <span className="absolute right-1.5 bottom-0.5 text-[8px] font-mono text-zinc-500">
                    α={alphaM.toFixed(1)}, β={betaM.toFixed(1)}
                  </span>
                </div>
              </div>

              {/* M_mean Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-amber-400">M_mean</strong>
                    <span className="text-zinc-500 text-[10px]">(Mean of Beta)</span>
                  </span>
                  <span className="text-amber-300 font-bold">{params.M_mean.toFixed(2)}</span>
                </div>
                <input
                  id="slider-M-mean"
                  type="range"
                  min="0.05"
                  max="0.95"
                  step="0.02"
                  value={params.M_mean}
                  onChange={e => updateParam('M_mean', parseFloat(e.target.value))}
                  className="w-full accent-amber-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.05 (Pref 0 Black)</span>
                  <span>0.50 (Neutral)</span>
                  <span>0.95 (Pref 1 White)</span>
                </div>
              </div>

              {/* M_dispersion Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-amber-400">M_dispersion</strong>
                    <span className="text-zinc-500 text-[10px]">(Spread / Variance)</span>
                  </span>
                  <span className="text-amber-300 font-bold">{params.M_dispersion.toFixed(2)}</span>
                </div>
                <input
                  id="slider-M-dispersion"
                  type="range"
                  min="0.02"
                  max="0.92"
                  step="0.02"
                  value={params.M_dispersion}
                  onChange={e => updateParam('M_dispersion', parseFloat(e.target.value))}
                  className="w-full accent-amber-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.02 (Homogeneous τ)</span>
                  <span>0.92 (Bimodal / Polarized τ)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 4. EVIDENCE & SUBJECT DISPERSION */}
        {/* ========================================================= */}
        <div className="bg-[#15151a] rounded-xl border border-zinc-800/80 overflow-hidden shadow-sm">
          <button
            onClick={() => toggleSection('evidence')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-zinc-200 hover:bg-zinc-800/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span>Evidence & Ambiguity</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                Beta Model
              </span>
              {collapsedSections['evidence'] ? <ChevronRight className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
            </div>
          </button>

          {!collapsedSections['evidence'] && (
            <div className="p-3 pt-0 space-y-3.5 border-t border-zinc-800/40">
              <div className="text-[10px] text-zinc-400 bg-zinc-900/60 p-2 rounded border border-zinc-800/60 space-y-1">
                <div>Hierarchical Beta evidence generator: Subject means <code className="text-emerald-300 font-mono">μ_{`{E,i}`} ~ Beta(E_mean, E_mean_var)</code> generate noisy observations <code className="text-teal-300 font-mono">e_{`{i,t}`} ~ Beta(μ_{`{E,i}`}, E_ambig)</code>.</div>
                <div className="h-10 w-full bg-[#0c0c0f] rounded border border-zinc-800 relative overflow-hidden flex items-center justify-center">
                  <svg className="w-full h-full" viewBox="0 0 200 45" preserveAspectRatio="none">
                    <polygon
                      points={generateBetaPath(alphaE, betaE, 200, 45)}
                      className="fill-emerald-500/20 stroke-emerald-400"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <span className="absolute right-1.5 bottom-0.5 text-[8px] font-mono text-zinc-500">
                    E_mean = {params.E_mean.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* E_mean Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-emerald-400">E_mean</strong>
                    <span className="text-zinc-500 text-[10px]">(True Evidence Mean)</span>
                  </span>
                  <span className="text-emerald-300 font-bold">{params.E_mean.toFixed(2)}</span>
                </div>
                <input
                  id="slider-E-mean"
                  type="range"
                  min="0.05"
                  max="0.95"
                  step="0.02"
                  value={params.E_mean}
                  onChange={e => updateParam('E_mean', parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.05 (Dark Truth)</span>
                  <span>0.50 (Neutral)</span>
                  <span>0.95 (Bright Truth)</span>
                </div>
              </div>

              {/* E_mean_variance Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-teal-400">E_mean_variance</strong>
                    <span className="text-zinc-500 text-[10px]">(Subject Means Dispersion)</span>
                  </span>
                  <span className="text-teal-300 font-bold">{params.E_mean_variance.toFixed(2)}</span>
                </div>
                <input
                  id="slider-E-mean-variance"
                  type="range"
                  min="0.02"
                  max="0.90"
                  step="0.02"
                  value={params.E_mean_variance}
                  onChange={e => updateParam('E_mean_variance', parseFloat(e.target.value))}
                  className="w-full accent-teal-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.02 (Uniform Subject Means)</span>
                  <span>0.90 (High Spread Means)</span>
                </div>
              </div>

              {/* E_ambiguity Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-teal-400">E_ambiguity</strong>
                    <span className="text-zinc-500 text-[10px]">(Observation Dispersion)</span>
                  </span>
                  <span className="text-teal-300 font-bold">{params.E_ambiguity.toFixed(2)}</span>
                </div>
                <input
                  id="slider-E-ambiguity"
                  type="range"
                  min="0.02"
                  max="0.92"
                  step="0.02"
                  value={params.E_ambiguity}
                  onChange={e => updateParam('E_ambiguity', parseFloat(e.target.value))}
                  className="w-full accent-teal-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.02 (Crisp / No Noise)</span>
                  <span>0.92 (Extreme Ambiguity)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 5. BELIEFS & ASYMMETRIC RL */}
        {/* ========================================================= */}
        <div className="bg-[#15151a] rounded-xl border border-zinc-800/80 overflow-hidden shadow-sm">
          <button
            onClick={() => toggleSection('beliefs')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-zinc-200 hover:bg-zinc-800/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-indigo-400" />
              <span>Beliefs & RL Magnitude</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                dB/dt
              </span>
              {collapsedSections['beliefs'] ? <ChevronRight className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
            </div>
          </button>

          {!collapsedSections['beliefs'] && (
            <div className="p-3 pt-0 space-y-3.5 border-t border-zinc-800/40">
              <div className="text-[10px] text-zinc-400 italic bg-zinc-900/60 px-2 py-1 rounded border border-zinc-800/60">
                Agents update estimates via Asymmetric RL with parameter τ, and visible belief combines B_social and B_estimate.
              </div>

              {/* B_social Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-sky-400">B_social</strong>
                    <span className="text-zinc-500 text-[10px]">(Social Cohesion Pull)</span>
                  </span>
                  <span className="text-sky-300 font-bold">{params.B_social.toFixed(2)}</span>
                </div>
                <input
                  id="slider-B-social"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.B_social}
                  onChange={e => updateParam('B_social', parseFloat(e.target.value))}
                  className="w-full accent-sky-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.0 (No Social Influence)</span>
                  <span>1.0 (Strict Conformity)</span>
                </div>
              </div>

              {/* B_estimate Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <strong className="text-indigo-400">B_estimate</strong>
                    <span className="text-zinc-500 text-[10px]">(RL Estimate Pull)</span>
                  </span>
                  <span className="text-indigo-300 font-bold">{params.B_estimate.toFixed(2)}</span>
                </div>
                <input
                  id="slider-B-estimate"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={params.B_estimate}
                  onChange={e => updateParam('B_estimate', parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>0.0 (Ignore RL Evidence)</span>
                  <span>1.0 (Ground in Estimate Q)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* 6. POPULATION & SIMULATION SYSTEM */}
        {/* ========================================================= */}
        <div className="bg-[#15151a] rounded-xl border border-zinc-800/80 overflow-hidden shadow-sm">
          <button
            onClick={() => toggleSection('system')}
            className="w-full px-3 py-2.5 flex items-center justify-between text-left font-semibold text-zinc-200 hover:bg-zinc-800/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-zinc-400" />
              <span>Population & Arena Setup</span>
            </div>
            {collapsedSections['system'] ? <ChevronRight className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
          </button>

          {!collapsedSections['system'] && (
            <div className="p-3 pt-0 space-y-3.5 border-t border-zinc-800/40">
              {/* Agent Count */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300">Agent Population:</span>
                  <span className="text-zinc-100 font-bold">{params.agentCount} agents</span>
                </div>
                <input
                  id="slider-agent-count"
                  type="range"
                  min="30"
                  max="350"
                  step="10"
                  value={params.agentCount}
                  onChange={e => updateParam('agentCount', parseInt(e.target.value))}
                  className="w-full accent-indigo-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
                  <span>30</span>
                  <span>180</span>
                  <span>350</span>
                </div>
              </div>

              {/* Simulation Speed */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline font-mono text-[11px]">
                  <span className="text-zinc-300">Engine Speed (dt):</span>
                  <span className="text-zinc-100 font-bold">{params.simulationSpeed.toFixed(1)}x</span>
                </div>
                <input
                  id="slider-sim-speed"
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  value={params.simulationSpeed}
                  onChange={e => updateParam('simulationSpeed', parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
              </div>

              {/* Boundary Mode */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-zinc-300 text-[11px]">Arena Boundary:</span>
                <div className="flex gap-1 bg-[#0c0c0f] p-0.5 rounded-lg border border-zinc-800">
                  <button
                    id="btn-boundary-bounce"
                    onClick={() => updateParam('boundaryMode', 'bounce')}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                      params.boundaryMode === 'bounce'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Bounce
                  </button>
                  <button
                    id="btn-boundary-wrap"
                    onClick={() => updateParam('boundaryMode', 'wrap')}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                      params.boundaryMode === 'wrap'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Wrap (Toroid)
                  </button>
                </div>
              </div>

              {/* Reseed Agents Button */}
              <button
                id="btn-reseed-population"
                onClick={onReseedPopulation}
                className="w-full py-1.5 px-3 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 border border-zinc-700 transition-colors shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Resample τ & Agent Positions</span>
              </button>
            </div>
          )}
        </div>

      </div>
    </aside>
  );
};
