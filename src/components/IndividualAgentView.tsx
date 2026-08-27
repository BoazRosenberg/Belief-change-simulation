import React, { useState, useEffect, useRef, useCallback } from 'react';
import { IndividualAgentConfig, IndividualAgentState } from '../types';
import { stepIndividualAgent, calculateAsymmetricAlpha, clamp } from '../simulation/physics';
import { 
  Play, 
  Pause, 
  StepForward, 
  RotateCcw, 
  Sliders, 
  Activity,
  Zap,
  Users,
  Brain,
  ChevronDown,
  ChevronUp,
  Calculator,
  Info
} from 'lucide-react';

const DEFAULT_CONFIG: IndividualAgentConfig = {
  evidenceMean: 0.75,
  evidenceAmbiguity: 0.20,
  tau: 0.00, // 0.0 = unbiased
  M_unbiased_autonomy: 0.00, // 0 = standard relative weight, 1 = unbiased rely purely on estimates
  socialNorm: 0.40,
  B_social_weight: 0.40, // 0 = only estimate, 1 = only social
  B_update_speed: 0.50,  // general speed of belief update
  baseAlpha: 0.22,
  speed: 1.0,
};

const INITIAL_STATE: IndividualAgentState = {
  step: 0,
  belief: 0.50,
  estimate: 0.75,
  lastObservation: 0.75,
  lastPredictionError: 0.0,
  effectiveAlpha: 0.22,
  lastSocialPull: 0,
  lastEstimatePull: 0,
  recentObservations: [],
  history: [
    {
      step: 0,
      belief: 0.50,
      estimate: 0.75,
      observation: 0.75,
      socialNorm: 0.40,
      trueEvidence: 0.75,
    },
  ],
};

interface IndividualAgentViewProps {
  onOpenEquations: () => void;
}

export const IndividualAgentView: React.FC<IndividualAgentViewProps> = ({ onOpenEquations }) => {
  const [config, setConfig] = useState<IndividualAgentConfig>(DEFAULT_CONFIG);
  const [state, setState] = useState<IndividualAgentState>(INITIAL_STATE);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showFormulaDetails, setShowFormulaDetails] = useState<boolean>(false);
  const [collapsedWindows, setCollapsedWindows] = useState<Record<string, boolean>>({
    evidence: false,
    motivation: false,
    social: false,
    beliefs: false,
  });

  const toggleWindow = (key: string) => {
    setCollapsedWindows(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const animRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const tickAccRef = useRef<number>(0);

  // Helper to update config
  const updateConfig = <K extends keyof IndividualAgentConfig>(key: K, value: IndividualAgentConfig[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  // Step 1 iteration
  const handleSingleStep = useCallback(() => {
    setState(prev => stepIndividualAgent(prev, config, 0.05));
  }, [config]);

  // Reset
  const handleReset = useCallback(() => {
    setState({
      step: 0,
      belief: 0.50,
      estimate: config.evidenceMean,
      lastObservation: config.evidenceMean,
      lastPredictionError: 0,
      effectiveAlpha: config.baseAlpha,
      lastSocialPull: 0,
      lastEstimatePull: 0,
      recentObservations: [],
      history: [
        {
          step: 0,
          belief: 0.50,
          estimate: config.evidenceMean,
          observation: config.evidenceMean,
          socialNorm: config.socialNorm,
          trueEvidence: config.evidenceMean,
        },
      ],
    });
  }, [config.evidenceMean, config.baseAlpha, config.socialNorm]);

  // Continuous animation loop
  useEffect(() => {
    let running = true;

    const loop = (time: number) => {
      if (!running) return;
      const dt = Math.min((time - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = time;

      if (!isPaused) {
        tickAccRef.current += dt * config.speed;
        if (tickAccRef.current >= 0.04) {
          tickAccRef.current = 0;
          setState(prev => stepIndividualAgent(prev, config, 0.04));
        }
      }

      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      running = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isPaused, config]);

  // Derived effective learning rates
  const alphaPos = calculateAsymmetricAlpha(config.tau, +1.0, config.baseAlpha);
  const alphaNeg = calculateAsymmetricAlpha(config.tau, -1.0, config.baseAlpha);

  // Compute color for belief in [0, 1]
  const getBeliefColor = (b: number) => {
    const safeB = clamp(b, 0, 1);
    if (safeB < 0.5) {
      const t = safeB / 0.5;
      const r = Math.round(225 + (120 - 225) * t);
      const g = Math.round(29 + (80 - 29) * t);
      const bCol = Math.round(72 + (220 - 72) * t);
      return `rgb(${r}, ${g}, ${bCol})`;
    } else {
      const t = (safeB - 0.5) / 0.5;
      const r = Math.round(120 + (2 - 120) * t);
      const g = Math.round(80 + (132 - 80) * t);
      const bCol = Math.round(220 + (199 - 220) * t);
      return `rgb(${r}, ${g}, ${bCol})`;
    }
  };

  // Motivation tau ring color (0.0 = slate/unbiased, 1.0 = rose/biased to 0)
  const tauNorm = clamp(config.tau, 0, 1);
  const ringColor = tauNorm < 0.25 ? '#475569' : tauNorm > 0.65 ? '#e11d48' : '#d97706';
  const beliefNodeColor = getBeliefColor(state.belief);

  // Positions on [0, 1] 1D axis
  const agentBeliefPct = clamp(state.belief * 100, 2, 98);
  const estimatePct = clamp(state.estimate * 100, 2, 98);
  const socialNormPct = clamp(config.socialNorm * 100, 2, 98);
  const trueEvidencePct = clamp(config.evidenceMean * 100, 2, 98);

  const autonomy = config.M_unbiased_autonomy !== undefined ? clamp(config.M_unbiased_autonomy, 0.0, 1.0) : 0.0;
  const baseSocialWeight = config.B_social_weight;
  const effectiveSocialWeight = clamp(baseSocialWeight * ((1.0 - autonomy) + autonomy * config.tau), 0.0, 1.0);
  const effectiveEstimateWeight = 1.0 - effectiveSocialWeight;

  return (
    <div className="flex-1 min-h-0 h-full p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-1 gap-4 overflow-y-auto font-sans bg-slate-50 text-slate-900">
      
      {/* LEFT COLUMN: Clean Collapsible Parameter Windows (4 cols) - Independently Scrollable */}
      <section className="lg:col-span-4 h-full min-h-0 max-h-full flex flex-col gap-3 overflow-y-auto pr-1.5 sm:pr-2.5 pb-20 custom-scrollbar">
        
        {/* Top Header Card with Math Button & Reset */}
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Agent Parameters
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenEquations}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Math</span>
            </button>
            <button
              onClick={handleReset}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              title="Reset state"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 1. EVIDENCE COLLAPSIBLE WINDOW */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('evidence')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-emerald-50 text-emerald-600">
                <Brain className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Evidence</span>
            </div>
            {collapsedWindows.evidence ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.evidence && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              {/* Evidence Mean */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">True Evidence Mean <span className="font-mono text-emerald-800 text-[11px] font-bold">(μ_E)</span>:</span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    {config.evidenceMean.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-single-ev-mean"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={config.evidenceMean}
                  onChange={e => updateConfig('evidenceMean', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.00 (Signal to 0)</span>
                  <span>0.50</span>
                  <span>1.00 (Signal to 1)</span>
                </div>
              </div>

              {/* Evidence Ambiguity / Noise */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Evidence Ambiguity / Noise <span className="font-mono text-teal-800 text-[11px] font-bold">(σ_E)</span>:</span>
                  <span className="font-mono font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                    {config.evidenceAmbiguity.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-single-ev-ambiguity"
                  type="range"
                  min="0.0"
                  max="0.90"
                  step="0.02"
                  value={config.evidenceAmbiguity}
                  onChange={e => updateConfig('evidenceAmbiguity', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.00 (Deterministic)</span>
                  <span>0.90 (High Noise)</span>
                </div>
              </div>

              {/* Base Learning Rate */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Base Learning Rate <span className="font-mono text-slate-800 text-[11px] font-bold">(α₀)</span>:</span>
                  <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {config.baseAlpha.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-single-base-alpha"
                  type="range"
                  min="0.05"
                  max="0.60"
                  step="0.01"
                  value={config.baseAlpha}
                  onChange={e => updateConfig('baseAlpha', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.05 (Slow)</span>
                  <span>0.60 (Fast)</span>
                </div>
              </div>

              {/* Smoothing / Simulation Speed */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Evidence Smoothing / Speed <span className="font-mono text-slate-800 text-[11px] font-bold">(Speed)</span>:</span>
                  <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {config.speed.toFixed(1)}x
                  </span>
                </div>
                <input
                  id="slider-single-speed"
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  value={config.speed}
                  onChange={e => updateConfig('speed', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
              </div>
            </div>
          )}
        </div>

        {/* 2. MOTIVATION COLLAPSIBLE WINDOW */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('motivation')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-rose-50 text-rose-600">
                <Brain className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Motivation</span>
            </div>
            {collapsedWindows.motivation ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.motivation && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              <div className="space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Motivation Parameter <span className="font-mono text-rose-800 text-[11px] font-bold">(τ)</span>:</span>
                  <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    {config.tau.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-single-tau"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.01"
                  value={config.tau}
                  onChange={e => updateConfig('tau', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.00 (Unbiased)</span>
                  <span>0.50 (Moderate)</span>
                  <span>1.00 (Biased to 0)</span>
                </div>
              </div>

              {/* Diminished Social for Unbiased */}
              <div className="space-y-1 pt-1 border-t border-slate-100">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Diminished Social for Unbiased <span className="font-mono text-rose-800 text-[11px] font-bold">(M_autonomy)</span>:</span>
                  <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    {(config.M_unbiased_autonomy ?? 0).toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-single-m-autonomy"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={config.M_unbiased_autonomy ?? 0}
                  onChange={e => updateConfig('M_unbiased_autonomy', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium leading-tight">
                  <span>0.0 (Standard)</span>
                  <span>0.5 (Partial)</span>
                  <span>1.0 (Unbiased rely only on estimates)</span>
                </div>
              </div>

              {/* Diagnostic Alpha readout */}
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                <div className="flex justify-between text-emerald-700">
                  <span>Positive error rate (α⁺):</span>
                  <span className="font-mono font-bold">{alphaPos.toFixed(3)}</span>
                </div>
                <div className="flex justify-between text-rose-700">
                  <span>Negative error rate (α⁻):</span>
                  <span className="font-mono font-bold">{alphaNeg.toFixed(3)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. SOCIAL EFFECTS COLLAPSIBLE WINDOW */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('social')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-sky-50 text-sky-600">
                <Users className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Social Effects</span>
            </div>
            {collapsedWindows.social ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.social && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">External Social Norm <span className="font-mono text-sky-800 text-[11px] font-bold">(S_norm)</span>:</span>
                  <span className="font-mono font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                    {config.socialNorm.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-single-social-norm"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={config.socialNorm}
                  onChange={e => updateConfig('socialNorm', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.00</span>
                  <span>0.50</span>
                  <span>1.00</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. BELIEFS COLLAPSIBLE WINDOW */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('beliefs')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-indigo-50 text-indigo-600">
                <Zap className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Beliefs</span>
            </div>
            {collapsedWindows.beliefs ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.beliefs && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              {/* Relative Weight: Estimates vs Society */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Relative Weight: Social vs. Estimate <span className="font-mono text-indigo-800 text-[11px] font-bold">(B_social_weight)</span>:</span>
                  <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                    {config.B_social_weight.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-single-b-social-weight"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={config.B_social_weight}
                  onChange={e => updateConfig('B_social_weight', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.0 (Only Estimate)</span>
                  <span>0.5 (Balanced)</span>
                  <span>1.0 (Only Social)</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 pt-0.5 font-medium">
                  <span>Effective Estimate: <strong className="text-teal-700">{(effectiveEstimateWeight * 100).toFixed(0)}%</strong></span>
                  <span>Effective Social: <strong className="text-sky-700">{(effectiveSocialWeight * 100).toFixed(0)}%</strong></span>
                </div>
              </div>

              {/* Belief Update Speed */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Belief Update Speed <span className="font-mono text-amber-800 text-[11px] font-bold">(B_update_speed)</span>:</span>
                  <span className="font-mono font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                    {config.B_update_speed.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-single-b-update-speed"
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.05"
                  value={config.B_update_speed}
                  onChange={e => updateConfig('B_update_speed', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.05 (Inertial)</span>
                  <span>0.50 (Standard)</span>
                  <span>1.00 (Rapid)</span>
                </div>
              </div>
            </div>
          )}
        </div>

      </section>

      {/* CENTER / RIGHT COLUMN: 1D Axis Stage & Real-Time Belief (8 cols) - Independently Scrollable */}
      <section className="lg:col-span-8 h-full min-h-0 flex flex-col gap-4 overflow-y-auto pr-1 sm:pr-2 pb-28 custom-scrollbar">
        
        {/* Main Card */}
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-5">
          
          {/* Header & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                <span>Single-Agent Continuum</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Observe the agent&apos;s smooth belief adaptation along the 1D spectrum.
              </p>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center gap-2">
              <button
                id="btn-single-play-pause"
                onClick={() => setIsPaused(p => !p)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all ${
                  isPaused
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5 fill-current" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>

              {isPaused && (
                <button
                  id="btn-single-step"
                  onClick={handleSingleStep}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors"
                >
                  <StepForward className="w-3.5 h-3.5" />
                  <span>Step</span>
                </button>
              )}

              <button
                id="btn-single-reset"
                onClick={handleReset}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-colors"
                title="Reset Agent State"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200">
                Step: <strong className="text-slate-800">{state.step}</strong>
              </span>
            </div>
          </div>

          {/* 1D UNIDIMENSIONAL UNCOLORED AXIS STAGE */}
          <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 space-y-6">
            
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span className="text-slate-700">0.00 (Belief = 0)</span>
              <span className="text-slate-400 font-normal">Unidimensional Belief Axis [0.0 → 1.0]</span>
              <span className="text-slate-700">1.00 (Belief = 1)</span>
            </div>

            {/* 1D Clean Uncolored Axis Line with Markers */}
            <div className="relative w-full h-44 my-2 flex items-center justify-center select-none">
              
              {/* Clean Uncolored Neutral Track */}
              <div className="absolute top-1/2 left-0 right-0 h-2 -translate-y-1/2 rounded-full bg-slate-200 border border-slate-300 shadow-inner" />
              
              {/* Ticks along the axis */}
              <div className="absolute top-1/2 left-0 -translate-y-1/2 h-4 w-0.5 bg-slate-400" />
              <div className="absolute top-1/2 left-1/4 -translate-y-1/2 h-3 w-0.5 bg-slate-300" />
              <div className="absolute top-1/2 left-1/2 -translate-y-1/2 h-5 w-0.5 bg-slate-400" />
              <div className="absolute top-1/2 left-3/4 -translate-y-1/2 h-3 w-0.5 bg-slate-300" />
              <div className="absolute top-1/2 right-0 -translate-y-1/2 h-4 w-0.5 bg-slate-400" />
              
              {/* Tick labels */}
              <div className="absolute top-[58%] left-1/4 -translate-x-1/2 text-[10px] font-mono text-slate-400">0.25</div>
              <div className="absolute top-[58%] left-1/2 -translate-x-1/2 text-[10px] font-mono text-slate-500 font-bold">0.50</div>
              <div className="absolute top-[58%] left-3/4 -translate-x-1/2 text-[10px] font-mono text-slate-400">0.75</div>

              {/* 1. True Evidence Pin (Top) */}
              <div 
                className="absolute top-1 flex flex-col items-center -translate-x-1/2 transition-all duration-150 z-10"
                style={{ left: `${trueEvidencePct}%` }}
              >
                <div className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-600 text-white shadow whitespace-nowrap">
                  True Value: {config.evidenceMean.toFixed(2)}
                </div>
                <div className="w-0.5 h-6 bg-emerald-600" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 -mt-1 ring-2 ring-white shadow" />
              </div>

              {/* 2. RL Internal Estimate Pin (Q) */}
              <div 
                className="absolute top-9 flex flex-col items-center -translate-x-1/2 transition-all duration-100 z-10"
                style={{ left: `${estimatePct}%` }}
              >
                <div className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-600 text-white shadow whitespace-nowrap">
                  Estimate (Q): {state.estimate.toFixed(2)}
                </div>
                <div className="w-0.5 h-6 bg-teal-600" />
                <div className="w-2.5 h-2.5 rounded-full bg-teal-500 -mt-1 ring-2 ring-white shadow" />
              </div>

              {/* 3. External Social Norm Pin (Bottom) */}
              <div 
                className="absolute bottom-1 flex flex-col items-center -translate-x-1/2 transition-all duration-150 z-10"
                style={{ left: `${socialNormPct}%` }}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-sky-500 -mb-1 ring-2 ring-white shadow" />
                <div className="w-0.5 h-6 bg-sky-600" />
                <div className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-600 text-white shadow whitespace-nowrap">
                  Social Norm: {config.socialNorm.toFixed(2)}
                </div>
              </div>

              {/* 4. THE AGENT NODE (Outer ring = Motivation τ, Inner circle = Belief B) */}
              <div 
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-all duration-100 z-20"
                style={{ left: `${agentBeliefPct}%` }}
              >
                {/* Agent Avatar Node */}
                <div 
                  className="relative w-14 h-14 rounded-full flex items-center justify-center shadow-lg cursor-pointer bg-white"
                  style={{
                    boxShadow: `0 4px 14px ${beliefNodeColor}55`
                  }}
                >
                  {/* Outer Motivation Ring (τ) */}
                  <div 
                    className="absolute inset-0 rounded-full border-[3.5px] transition-colors"
                    style={{ borderColor: ringColor }}
                  />

                  {/* Inner Belief Circle (B) */}
                  <div 
                    className="w-10 h-10 rounded-full flex flex-col items-center justify-center text-white shadow-inner transition-colors"
                    style={{ backgroundColor: beliefNodeColor }}
                  >
                    <span className="text-[11px] font-bold font-mono leading-none">
                      {state.belief.toFixed(2)}
                    </span>
                    <span className="text-[8px] font-medium opacity-90 uppercase tracking-tighter">
                      Belief
                    </span>
                  </div>
                </div>

                {/* Sub-label badge below node */}
                <div className="mt-1 px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-white whitespace-nowrap shadow-sm">
                  Agent (τ={config.tau.toFixed(2)})
                </div>
              </div>

            </div>

            {/* Dynamic Pull Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-teal-200 shadow-sm">
                <span className="text-teal-800 font-medium flex items-center gap-1.5">
                  <Brain className="w-4 h-4 text-teal-600" />
                  <span>Pull to Estimate (Q = {state.estimate.toFixed(2)}):</span>
                </span>
                <span className="font-mono font-bold text-teal-700">
                  {((state.estimate - state.belief) * effectiveEstimateWeight > 0 ? '+' : '') + ((state.estimate - state.belief) * effectiveEstimateWeight).toFixed(3)}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-sky-200 shadow-sm">
                <span className="text-sky-800 font-medium flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-sky-600" />
                  <span>Pull to Social Norm (Norm = {config.socialNorm.toFixed(2)}):</span>
                </span>
                <span className="font-mono font-bold text-sky-700">
                  {((config.socialNorm - state.belief) * effectiveSocialWeight > 0 ? '+' : '') + ((config.socialNorm - state.belief) * effectiveSocialWeight).toFixed(3)}
                </span>
              </div>
            </div>

          </div>

          {/* Real-Time Values Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Belief B */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-[11px] text-slate-500 font-semibold uppercase">Current Belief (B)</div>
              <div className="text-xl font-bold font-mono text-indigo-700">
                {state.belief.toFixed(3)}
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full transition-all duration-100"
                  style={{ 
                    width: `${state.belief * 100}%`,
                    backgroundColor: beliefNodeColor 
                  }}
                />
              </div>
            </div>

            {/* RL Estimate Q */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-[11px] text-slate-500 font-semibold uppercase">RL Estimate (Q)</div>
              <div className="text-xl font-bold font-mono text-teal-700">
                {state.estimate.toFixed(3)}
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-teal-500 transition-all duration-100"
                  style={{ width: `${state.estimate * 100}%` }}
                />
              </div>
            </div>

            {/* True Value */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-[11px] text-slate-500 font-semibold uppercase">True Value (μ_E)</div>
              <div className="text-xl font-bold font-mono text-emerald-700">
                {config.evidenceMean.toFixed(3)}
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500"
                  style={{ width: `${config.evidenceMean * 100}%` }}
                />
              </div>
            </div>

            {/* Social Norm */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-[11px] text-slate-500 font-semibold uppercase">Social Norm</div>
              <div className="text-xl font-bold font-mono text-sky-700">
                {config.socialNorm.toFixed(3)}
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-sky-500"
                  style={{ width: `${config.socialNorm * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Collapsible Details & Formula Section */}
          <div className="border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
            <button
              onClick={() => setShowFormulaDetails(p => !p)}
              className="w-full p-3.5 flex items-center justify-between text-left font-semibold text-xs text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-600" />
                <span>Asymmetric Learning Rates &amp; Formula Details</span>
              </div>
              {showFormulaDetails ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
            </button>

            {showFormulaDetails && (
              <div className="p-4 pt-0 space-y-3 border-t border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-white border border-emerald-200 space-y-1">
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="font-semibold text-emerald-800">α⁺ (Positive error, δ &gt; 0):</span>
                      <span className="font-mono font-bold text-emerald-700">{alphaPos.toFixed(3)}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      α⁺ = α₀ · (1 - τ) = {(config.baseAlpha).toFixed(2)} · {(1 - config.tau).toFixed(2)}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-white border border-rose-200 space-y-1">
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="font-semibold text-rose-800">α⁻ (Negative error, δ ≤ 0):</span>
                      <span className="font-mono font-bold text-rose-700">{alphaNeg.toFixed(3)}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      α⁻ = α₀ · (1 + τ) = {(config.baseAlpha).toFixed(2)} · {(1 + config.tau).toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-700 space-y-1">
                  <div className="font-semibold text-slate-800">Belief Update ODE:</div>
                  <div>
                    dB/dt = <strong className="text-amber-700">{config.B_update_speed.toFixed(2)}</strong> · [ 
                    <strong className="text-sky-700"> {effectiveSocialWeight.toFixed(2)} · (Norm - B)</strong> + 
                    <strong className="text-teal-700"> {effectiveEstimateWeight.toFixed(2)} · (Q - B)</strong> ]
                  </div>
                  {autonomy > 0 && (
                    <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 font-sans">
                      Effective Social Weight: <span className="font-mono text-slate-700 font-bold">{effectiveSocialWeight.toFixed(2)}</span> = {config.B_social_weight.toFixed(2)} · [ (1 - {autonomy.toFixed(2)}) + {autonomy.toFixed(2)} · {config.tau.toFixed(2)} ]
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>

      </section>
    </div>
  );
};
