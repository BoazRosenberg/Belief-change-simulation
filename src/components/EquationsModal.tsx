import React, { useState } from 'react';
import { SimulationParameters } from '../types';
import { betaParamsFromMeanDispersion } from '../simulation/physics';
import { 
  X, 
  Copy, 
  Check, 
  Compass, 
  Users, 
  Sliders, 
  Layers,
  Calculator,
  BrainCircuit,
  User,
  Sparkles
} from 'lucide-react';

interface EquationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  params: SimulationParameters;
}

export const EquationsModal: React.FC<EquationsModalProps> = ({
  isOpen,
  onClose,
  params,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'rl' | 'social' | 'movement' | 'live'>('overview');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, sectionId: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedSection(sectionId);
      setTimeout(() => setCopiedSection(null), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col text-slate-800">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shadow-sm">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">Mathematical Model &amp; Governing Equations</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                  Unified 1D Model
                </span>
              </div>
              <p className="text-xs text-slate-500">Shared equations across Individual, Network, and Spatial perspectives</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Close equations"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 px-6 bg-slate-50/50 gap-2 pt-2 overflow-x-auto custom-scrollbar">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>1. Core Model</span>
          </button>

          <button
            onClick={() => setActiveTab('rl')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'rl'
                ? 'border-rose-600 text-rose-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5 text-rose-600" />
            <span>2. 1D Motivation τ &amp; RL</span>
          </button>

          <button
            onClick={() => setActiveTab('social')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'social'
                ? 'border-sky-600 text-sky-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-sky-600" />
            <span>3. Social Norm Weighting</span>
          </button>

          <button
            onClick={() => setActiveTab('movement')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'movement'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-purple-600" />
            <span>4. Spatial Interaction</span>
          </button>

          <button
            onClick={() => setActiveTab('live')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'live'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 text-emerald-600" />
            <span>5. Live State</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-xs">
          
          {/* TAB 1: MASTER OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
                    <span>Universal Belief Integration Equation</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(
                      "\\frac{dB_i}{dt} = k_{\\text{update}} \\cdot \\left[ W_{\\text{social}} \\cdot (\\bar{B}_i^{\\text{social}} - B_i) + (1 - W_{\\text{social}}) \\cdot (Q_i - B_i) \\right]",
                      "belief-latex"
                    )}
                    className="flex items-center gap-1 text-xs px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 transition-colors font-medium"
                  >
                    {copiedSection === 'belief-latex' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSection === 'belief-latex' ? 'Copied' : 'Copy LaTeX'}</span>
                  </button>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 text-center font-mono text-sm leading-loose text-slate-900 select-all space-y-2">
                  <div className="text-base sm:text-lg tracking-wide py-1">
                    <span className="text-slate-500">d</span><span className="text-slate-900 font-bold">B</span><sub>i</sub> / <span className="text-slate-500">dt</span> &nbsp;=&nbsp; 
                    <span className="text-amber-700 font-bold px-2 py-0.5 rounded bg-amber-50 border border-amber-200">
                      k_update
                    </span>
                    &nbsp;·&nbsp;[&nbsp;
                    <span className="text-sky-700 font-bold px-2 py-0.5 rounded bg-sky-50 border border-sky-200">
                      W<sub>eff,i</sub> · ( B̄<sub>i</sub><sup>social</sup> - B<sub>i</sub> )
                    </span>
                    &nbsp;+&nbsp;
                    <span className="text-teal-700 font-bold px-2 py-0.5 rounded bg-teal-50 border border-teal-200">
                      (1 - W<sub>eff,i</sub>) · ( Q<sub>i</sub> - B<sub>i</sub> )
                    </span>
                    &nbsp;]
                  </div>
                  <div className="text-xs text-slate-600 font-sans pt-1 border-t border-slate-100">
                    <span className="font-semibold text-slate-800">Effective Social Weight:</span> &nbsp;
                    <span className="font-mono font-bold text-indigo-700">
                      W<sub>eff,i</sub> = W<sub>social</sub> · [ (1 - M<sub>autonomy</sub>) + M<sub>autonomy</sub> · τ<sub>i</sub> ]
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      When M<sub>autonomy</sub> = 1, unbiased agents (τ=0) rely purely on their internal estimates (W<sub>eff</sub> = 0).
                    </p>
                  </div>
                </div>

                {/* Perspective Explanations */}
                <div className="grid sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-indigo-700 font-bold text-xs">
                      <User className="w-3.5 h-3.5" />
                      <span>1. Individual Agent</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Micro-scale: Direct parameter control over evidence, ambiguity, motivation τ, and external social norm.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-sky-700 font-bold text-xs">
                      <Users className="w-3.5 h-3.5" />
                      <span>2. Simple Society</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Meso-scale network: 2–20 agents on fully connected or custom topology with directional peer influence.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-purple-700 font-bold text-xs">
                      <Compass className="w-3.5 h-3.5" />
                      <span>3. Spatial Arena</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Macro-scale spatial physics: Continuous multi-agent arena with homophily attraction and collective clustering.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ASYMMETRIC RL & 1D MOTIVATION */}
          {activeTab === 'rl' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-rose-700 flex items-center gap-2">
                    <BrainCircuit className="w-4 h-4" />
                    <span>1D Motivation Parameter τ ∈ [0.0, 1.0]</span>
                  </h3>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 font-mono text-xs sm:text-sm text-slate-800 space-y-3">
                  <div>
                    <span className="text-slate-500">1. Domain:</span> &nbsp;
                    <span className="text-rose-700 font-bold">τ ∈ [0.0, 1.0]</span> &nbsp;
                    <span className="text-slate-500">(0.0 = Unbiased; 1.0 = Strong Bias to 0)</span>
                  </div>
                  <div>
                    <span className="text-slate-500">2. Prediction Error:</span> &nbsp;
                    <span className="text-slate-800 font-bold">δ<sub>i,t</sub> = e<sub>i,t</sub> - Q<sub>i</sub>(t)</span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="text-slate-700 font-bold">3. Effective Learning Rate:</div>
                    <div className="pl-3 text-emerald-700 font-bold">
                      • If δ<sub>i,t</sub> &gt; 0: &nbsp; α<sub>eff</sub> = α<sub>0</sub> · (1 - τ<sub>i</sub>)
                    </div>
                    <div className="pl-3 text-rose-700 font-bold">
                      • If δ<sub>i,t</sub> ≤ 0: &nbsp; α<sub>eff</sub> = α<sub>0</sub> · (1 + τ<sub>i</sub>)
                    </div>
                    <div className="pl-3 text-indigo-700 pt-1">
                      Q<sub>i</sub>(t + 1) = Q<sub>i</sub>(t) + α<sub>eff</sub> · δ<sub>i,t</sub>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SOCIAL NORM & LEAST-BIASED FILTERING */}
          {activeTab === 'social' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-sky-700 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>Social Norm Weighting</span>
                  </h3>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 font-mono text-center text-xs sm:text-sm text-slate-800 space-y-3">
                  <div>
                    <span className="text-slate-500">Peer Bias Metric:</span> &nbsp;
                    <span className="text-sky-700 font-bold">bias<sub>j</sub> = τ<sub>j</sub> &nbsp; ∈ [0, 1]</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Weighting:</span> &nbsp;
                    <span className="text-sky-700 font-bold">w<sub>j</sub> = ( 1 - S_motivation · bias<sub>j</sub> )<sup>(1 + 8 · S_motivation)</sup></span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SPATIAL MOVEMENT */}
          {activeTab === 'movement' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                <h3 className="font-bold text-sm text-purple-700 flex items-center gap-2">
                  <Compass className="w-4 h-4" />
                  <span>Geographic Physics</span>
                </h3>
                <div className="bg-white p-4 rounded-xl border border-slate-200 font-mono text-center text-xs sm:text-sm text-slate-800 space-y-3">
                  <div>
                    <span className="text-slate-500">Net Spatial Force:</span> &nbsp;
                    <span className="text-purple-700 font-bold">F⃗<sub>net</sub> = G_random · F⃗<sub>walk</sub> + G_homo · F⃗<sub>regional</sub></span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: LIVE PARAMETERS */}
          {activeTab === 'live' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                <h3 className="font-bold text-sm text-emerald-700 flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  <span>Live Numerical State</span>
                </h3>
                <div className="bg-white p-4 rounded-xl border border-slate-200 font-mono text-xs sm:text-sm text-slate-800 space-y-2 select-all">
                  <div><span className="text-slate-500">M_mean:</span> <strong className="text-rose-700">{params.M_mean.toFixed(2)}</strong></div>
                  <div><span className="text-slate-500">E_mean (Truth):</span> <strong className="text-emerald-700">{params.E_mean.toFixed(2)}</strong></div>
                  <div><span className="text-slate-500">B_social_weight:</span> <strong className="text-sky-700">{params.B_social_weight.toFixed(2)}</strong></div>
                  <div><span className="text-slate-500">B_update_speed:</span> <strong className="text-indigo-700">{params.B_update_speed.toFixed(2)}</strong></div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
