import React, { useState } from 'react';
import { SimulationParameters } from '../types';
import { betaParamsFromMeanDispersion } from '../simulation/physics';
import { 
  X, 
  Copy, 
  Check, 
  Compass, 
  Users, 
  Heart, 
  Eye, 
  Sliders, 
  Layers,
  Calculator,
  BrainCircuit,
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
  const [activeTab, setActiveTab] = useState<'overview' | 'rl' | 'movement' | 'social' | 'live'>('overview');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, sectionId: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedSection(sectionId);
      setTimeout(() => setCopiedSection(null), 2000);
    });
  };

  const { alpha: alphaM, beta: betaM } = betaParamsFromMeanDispersion(params.M_mean, params.M_dispersion);
  const { alpha: alphaE, beta: betaE } = betaParamsFromMeanDispersion(params.E_mean, params.E_mean_variance);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#101014] border border-zinc-700/80 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col text-zinc-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4 bg-[#141418]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-inner">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-100 font-mono">Mathematical Model & Governing Equations</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-semibold">
                  Scientific Reference
                </span>
              </div>
              <p className="text-xs text-zinc-400">Color-coded mathematical definitions, parameter mappings, and live evaluations</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Close equations"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-zinc-800 px-6 bg-[#0d0d10] gap-1.5 pt-2 overflow-x-auto custom-scrollbar">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-indigo-500 text-indigo-300'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>1. Master Model & Table</span>
          </button>

          <button
            onClick={() => setActiveTab('rl')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'rl'
                ? 'border-amber-500 text-amber-300'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5 text-amber-400" />
            <span>2. Asymmetric RL & Beta Motivation</span>
          </button>

          <button
            onClick={() => setActiveTab('social')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'social'
                ? 'border-sky-500 text-sky-300'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-sky-400" />
            <span>3. Homogeneous Social Effect</span>
          </button>

          <button
            onClick={() => setActiveTab('movement')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'movement'
                ? 'border-purple-500 text-purple-300'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-purple-400" />
            <span>4. Geographic Movement (G_random & G_homo)</span>
          </button>

          <button
            onClick={() => setActiveTab('live')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'live'
                ? 'border-emerald-500 text-emerald-300'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 text-emerald-400" />
            <span>5. Live Parameter Evaluation</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-xs">
          
          {/* TAB 1: MASTER OVERVIEW & TABLE */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              
              {/* Master Equation Card */}
              <div className="bg-[#141419] p-5 rounded-xl border border-zinc-800/90 shadow-lg space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm font-mono">
                    <span>1. Continuous Belief Integration Equation</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(
                      "\\frac{dB_i}{dt} = B_{\\text{social}} \\cdot (\\bar{B}_i^{\\text{social}} - B_i) + B_{\\text{estimate}} \\cdot (Q_i - B_i)",
                      "belief-latex"
                    )}
                    className="flex items-center gap-1 text-[11px] px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-700 transition-colors font-mono"
                  >
                    {copiedSection === 'belief-latex' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSection === 'belief-latex' ? 'Copied LaTeX' : 'Copy LaTeX'}</span>
                  </button>
                </div>

                {/* Display Equation Box */}
                <div className="bg-[#0b0b0e] p-4 rounded-xl border border-zinc-800 text-center font-mono text-sm leading-loose text-zinc-100 select-all">
                  <div className="text-base sm:text-lg tracking-wide py-2">
                    <span className="text-zinc-300">d</span><span className="text-zinc-100 font-bold">B</span><sub>i</sub> / <span className="text-zinc-300">dt</span> &nbsp;=&nbsp; 
                    <span className="text-sky-400 font-bold px-2 py-0.5 rounded bg-sky-950/40 border border-sky-500/30">
                      B_social · ( B̄<sub>i</sub><sup>social</sup> - B<sub>i</sub> )
                    </span>
                    &nbsp;+&nbsp;
                    <span className="text-indigo-400 font-bold px-2 py-0.5 rounded bg-indigo-950/40 border border-indigo-500/30">
                      B_estimate · ( Q<sub>i</sub> - B<sub>i</sub> )
                    </span>
                  </div>
                </div>

                {/* Component explanations */}
                <div className="grid sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-sky-950/20 border border-sky-500/20 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-sky-300 font-bold text-xs">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
                      <span>Social Cohesion Pull (B_social)</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">
                      Pulls visible belief towards the homogeneous local neighborhood average <code className="text-sky-300 font-mono">B̄_i^social</code> of peers within <code className="text-sky-300 font-mono">S_radius</code>.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-indigo-950/20 border border-indigo-500/20 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-indigo-300 font-bold text-xs">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
                      <span>RL Estimate Pull (B_estimate)</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">
                      Pulls visible belief towards the agent's internal asymmetric reinforcement learning estimate <code className="text-indigo-300 font-mono">Q_i</code>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Master Parameter Legend Table */}
              <div className="bg-[#141419] p-5 rounded-xl border border-zinc-800/90 space-y-3">
                <h3 className="font-bold text-zinc-100 text-sm flex items-center gap-2 font-mono">
                  <Sliders className="w-4 h-4 text-indigo-400" />
                  <span>Exact Slider ↔ Mathematical Parameter Mapping</span>
                </h3>
                <p className="text-xs text-zinc-400">
                  Every slider in the user interface corresponds strictly to a defined scientific parameter:
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px] border-collapse font-sans">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-400 font-mono">
                        <th className="py-2 px-3">Symbol</th>
                        <th className="py-2 px-3">UI Slider Name</th>
                        <th className="py-2 px-3">Domain</th>
                        <th className="py-2 px-3">Active Value</th>
                        <th className="py-2 px-3">Scientific Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/60 font-mono">
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-purple-400">G_random</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Persistent Walk</td>
                        <td className="py-2 px-3 text-zinc-400">[0.0, 1.0]</td>
                        <td className="py-2 px-3 text-purple-300 font-bold">{params.G_random.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Degree of movement in random directions (correlated walk)</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-fuchsia-400">G_homo</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Regional Pull Strength</td>
                        <td className="py-2 px-3 text-zinc-400">[0.0, 1.0]</td>
                        <td className="py-2 px-3 text-fuchsia-300 font-bold">{params.G_homo.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Pull towards matching regional mean beliefs & repulsion from opposing beliefs</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-pink-400">G_region_size</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Regional Scale</td>
                        <td className="py-2 px-3 text-zinc-400">[30, 250] px</td>
                        <td className="py-2 px-3 text-pink-300 font-bold">{Math.round(params.G_region_size || 110)} px</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Spatial radius / window for regional mean belief calculation</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-sky-400">S_radius</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Social Effect Radius</td>
                        <td className="py-2 px-3 text-zinc-400">[15, 220] px</td>
                        <td className="py-2 px-3 text-sky-300 font-bold">{params.S_radius} px</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Radius of social interaction (does NOT affect movement)</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-sky-400">S_motivation</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Motivation Moderation</td>
                        <td className="py-2 px-3 text-zinc-400">[0.0, 1.0]</td>
                        <td className="py-2 px-3 text-sky-300 font-bold">{params.S_motivation.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Enlarges social cohesion for unmotivated peers (τ=0.5); drops when τ≠0.5</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-amber-400">M_mean</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Motivation Beta Mean</td>
                        <td className="py-2 px-3 text-zinc-400">[0.01, 0.99]</td>
                        <td className="py-2 px-3 text-amber-300 font-bold">{params.M_mean.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Mean of Beta distribution for motivation parameter τ</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-amber-400">M_dispersion</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Motivation Beta Dispersion</td>
                        <td className="py-2 px-3 text-zinc-400">[0.01, 0.95]</td>
                        <td className="py-2 px-3 text-amber-300 font-bold">{params.M_dispersion.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Dispersion / heterogeneity variance of motivation τ</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-emerald-400">E_mean</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">True Evidence</td>
                        <td className="py-2 px-3 text-zinc-400">[0.01, 0.99]</td>
                        <td className="py-2 px-3 text-emerald-300 font-bold">{params.E_mean.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">True ground evidence (mean of Beta for subject-level means)</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-teal-400">E_mean_variance</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Subject Means Dispersion</td>
                        <td className="py-2 px-3 text-zinc-400">[0.01, 0.95]</td>
                        <td className="py-2 px-3 text-teal-300 font-bold">{params.E_mean_variance.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Dispersion of Beta distribution for subject-level means μ_{`{E,i}`}</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-teal-400">E_ambiguity</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Observation Dispersion</td>
                        <td className="py-2 px-3 text-zinc-400">[0.01, 0.95]</td>
                        <td className="py-2 px-3 text-teal-300 font-bold">{params.E_ambiguity.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Subject-level observation dispersion around μ_{`{E,i}`}</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-sky-400">B_social</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Social Cohesion Magnitude</td>
                        <td className="py-2 px-3 text-zinc-400">[0.0, 1.0]</td>
                        <td className="py-2 px-3 text-sky-300 font-bold">{params.B_social.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Magnitude of the social effect on beliefs</td>
                      </tr>
                      <tr className="hover:bg-zinc-800/30">
                        <td className="py-2 px-3 font-bold text-indigo-400">B_estimate</td>
                        <td className="py-2 px-3 font-sans text-zinc-200">Estimate Magnitude</td>
                        <td className="py-2 px-3 text-zinc-400">[0.0, 1.0]</td>
                        <td className="py-2 px-3 text-indigo-300 font-bold">{params.B_estimate.toFixed(2)}</td>
                        <td className="py-2 px-3 font-sans text-zinc-300">Magnitude of the RL estimates on beliefs</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: ASYMMETRIC RL & MOTIVATION */}
          {activeTab === 'rl' && (
            <div className="space-y-4">
              <div className="bg-[#141419] p-5 rounded-xl border border-zinc-800/90 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-amber-300 flex items-center gap-2 font-mono">
                    <BrainCircuit className="w-4 h-4" />
                    <span>Asymmetric Reinforcement Learning Algorithm & Beta Motivation</span>
                  </h3>
                  <button
                    onClick={() => copyToClipboard(
                      "\\tau_i \\sim \\text{Beta}(M_{\\text{mean}}, M_{\\text{dispersion}}), \\quad e_{i,t} \\sim \\text{Beta}(\\mu_{E,i}, E_{\\text{ambiguity}}), \\quad \\delta_{i,t} = e_{i,t} - Q_i(t), \\quad Q_i(t+1) = Q_i(t) + \\alpha_{\\text{eff}} \\delta_{i,t}",
                      "rl-latex"
                    )}
                    className="flex items-center gap-1 text-[11px] px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-700 transition-colors font-mono"
                  >
                    {copiedSection === 'rl-latex' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>Copy LaTeX</span>
                  </button>
                </div>

                <div className="bg-[#0b0b0e] p-4 rounded-xl border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 space-y-3 select-all">
                  <div>
                    <span className="text-zinc-400">1. Motivation Sampling:</span> &nbsp;
                    <span className="text-amber-400 font-bold">τ<sub>i</sub> ~ Beta( M_mean, M_dispersion )</span>
                  </div>
                  <div>
                    <span className="text-zinc-400">2. Subject Mean Sampling:</span> &nbsp;
                    <span className="text-emerald-400 font-bold">μ<sub>E,i</sub> ~ Beta( E_mean, E_mean_variance )</span>
                  </div>
                  <div>
                    <span className="text-zinc-400">3. Dynamic Observation:</span> &nbsp;
                    <span className="text-teal-400 font-bold">e<sub>i,t</sub> ~ Beta( μ<sub>E,i</sub>, E_ambiguity )</span>
                  </div>
                  <div>
                    <span className="text-zinc-400">4. Prediction Error:</span> &nbsp;
                    <span className="text-zinc-200 font-bold">δ<sub>i,t</sub> = e<sub>i,t</sub> - Q<sub>i</sub>(t)</span>
                  </div>
                  <div className="p-3 rounded bg-zinc-900 border border-zinc-800 space-y-1.5">
                    <div className="text-zinc-300 font-bold">5. Asymmetric Learning Update:</div>
                    <div className="pl-3 text-emerald-400 font-bold">
                      • If δ<sub>i,t</sub> &gt; 0 (Positive Error): &nbsp; α<sub>eff</sub> = α<sub>0</sub> · 2 τ<sub>i</sub>
                    </div>
                    <div className="pl-3 text-rose-400 font-bold">
                      • If δ<sub>i,t</sub> ≤ 0 (Negative Error): &nbsp; α<sub>eff</sub> = α<sub>0</sub> · 2 (1 - τ<sub>i</sub>)
                    </div>
                    <div className="pl-3 text-indigo-300 pt-1">
                      Q<sub>i</sub>(t + 1) = Q<sub>i</sub>(t) + α<sub>eff</sub> · δ<sub>i,t</sub>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs text-zinc-300">
                  <div className="p-3 rounded-lg bg-[#18181f] border border-zinc-800 space-y-1">
                    <strong className="text-amber-300 block">Cognitive Motivation (τ ∈ (0, 1)):</strong>
                    <p className="text-zinc-400 text-[11px] leading-relaxed">
                      When <code className="text-amber-300">τ &gt; 0.50</code>, positive prediction errors are learned faster than negative errors, pulling internal estimate <code className="text-indigo-300">Q_i</code> upward toward 1.0. When <code className="text-cyan-300">τ &lt; 0.50</code>, negative errors dominate, pulling <code className="text-indigo-300">Q_i</code> toward 0.0.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#18181f] border border-zinc-800 space-y-1">
                    <strong className="text-emerald-300 block">Evidence Assimilation:</strong>
                    <p className="text-zinc-400 text-[11px] leading-relaxed">
                      With low <code className="text-teal-300">E_ambiguity</code>, evidence draws <code className="text-teal-300">e_{`{i,t}`}</code> remain sharply focused around <code className="text-emerald-300">μ_{`{E,i}`}</code>, grounding agent learning firmly in reality.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HOMOGENEOUS SOCIAL EFFECT */}
          {activeTab === 'social' && (
            <div className="space-y-4">
              <div className="bg-[#141419] p-5 rounded-xl border border-zinc-800/90 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-sky-300 flex items-center gap-2 font-mono">
                    <Users className="w-4 h-4" />
                    <span>Homogeneous Social Effect Model</span>
                  </h3>
                  <button
                    onClick={() => copyToClipboard(
                      "N_i = \\{ j \\neq i \\mid d_{ij} \\le S_{\\text{radius}} \\}, \\quad \\bar{B}_i^{\\text{social}} = \\frac{1}{|N_i|} \\sum_{j \\in N_i} B_j, \\quad \\Delta B_i^{\\text{social}} = B_{\\text{social}} \\cdot (\\bar{B}_i^{\\text{social}} - B_i)",
                      "social-latex"
                    )}
                    className="flex items-center gap-1 text-[11px] px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-700 transition-colors font-mono"
                  >
                    {copiedSection === 'social-latex' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>Copy LaTeX</span>
                  </button>
                </div>

                <div className="bg-[#0b0b0e] p-4 rounded-xl border border-zinc-800 font-mono text-center text-xs sm:text-sm text-zinc-100 space-y-3 select-all">
                  <div>
                    <span className="text-zinc-400">Neighborhood Definition:</span> &nbsp;
                    <span className="text-sky-300 font-bold">N<sub>i</sub> = {`{ j ≠ i | d_{ij} ≤ S_radius }`}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400">Peer Motivation Weight:</span> &nbsp;
                    <span className="text-sky-300 font-bold">w<sub>j</sub> = max(0, 1 - S_motivation · 2|τ<sub>j</sub> - 0.5|)</span>
                  </div>
                  <div>
                    <span className="text-zinc-400">Moderated Local Consensus:</span> &nbsp;
                    <span className="text-sky-300 font-bold">B̄<sub>i</sub><sup>social</sup> = ( ∑<sub>j ∈ N<sub>i</sub></sub> w<sub>j</sub> B<sub>j</sub> ) / ( ∑<sub>j ∈ N<sub>i</sub></sub> w<sub>j</sub> )</span>
                  </div>
                  <div>
                    <span className="text-zinc-400">Social Cohesion Pull:</span> &nbsp;
                    <span className="text-sky-400 font-bold">ΔB<sub>i</sub> = B_social · ( B̄<sub>i</sub><sup>social</sup> - B<sub>i</sub> )</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-zinc-300 leading-relaxed">
                  <p>
                    <strong className="text-sky-300">S_radius Decoupled from Movement:</strong> <code className="text-sky-300 font-mono">S_radius = {params.S_radius}px</code> strictly dictates the spatial neighborhood for social peer belief integration. It has zero effect on geographic physics/movement forces.
                  </p>
                  <p>
                    <strong className="text-sky-300">S_motivation Moderation:</strong> When <code className="text-sky-300 font-mono">S_motivation = 1.0</code>, social influence drops sharply for peers whose motivation deviates from 0.5 (only unbiased peers exert full social cohesion). When <code className="text-sky-300 font-mono">S_motivation = 0.0</code>, all surrounding peers inside <code className="text-sky-300 font-mono">S_radius</code> have equal weight (1.0).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GEOGRAPHIC MOVEMENT */}
          {activeTab === 'movement' && (
            <div className="space-y-4">
              <div className="bg-[#141419] p-5 rounded-xl border border-zinc-800/90 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-purple-300 flex items-center gap-2 font-mono">
                    <Compass className="w-4 h-4" />
                    <span>Regional Belief Attraction: G_random, G_homo & G_region_size</span>
                  </h3>
                  <button
                    onClick={() => copyToClipboard(
                      "\\vec{F}_i = G_{\\text{random}} \\cdot \\vec{F}_i^{\\text{walk}} + G_{\\text{homo}} \\cdot \\frac{1}{\\sum W_j} \\sum_{j \\in N_{\\text{region}}(i)} (1 - 2|B_i - B_j|) W(d_{ij}) \\hat{u}_{ij}",
                      "movement-latex"
                    )}
                    className="flex items-center gap-1 text-[11px] px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-700 transition-colors font-mono"
                  >
                    {copiedSection === 'movement-latex' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>Copy LaTeX</span>
                  </button>
                </div>

                <div className="bg-[#0b0b0e] p-4 rounded-xl border border-zinc-800 font-mono text-center text-xs sm:text-sm text-zinc-100 space-y-3 select-all">
                  <div>
                    <span className="text-zinc-400">Total Net Spatial Force:</span> &nbsp;
                    <span className="text-purple-400 font-bold">G_random · F⃗<sub>walk</sub></span>
                    <span className="text-zinc-300 font-bold"> + </span>
                    <span className="text-fuchsia-400 font-bold">G_homo · F⃗<sub>regional</sub></span>
                  </div>
                  <div>
                    <span className="text-zinc-400">Regional Belief Cohesion:</span> &nbsp;
                    <span className="text-fuchsia-300 font-bold">C(B<sub>i</sub>, B<sub>j</sub>) = 1 - 2 | B<sub>i</sub> - B<sub>j</sub> | &nbsp; ∈ [-1, 1] &nbsp; (over G_region_size)</span>
                  </div>
                  <div>
                    <span className="text-zinc-400">Velocity Update:</span> &nbsp;
                    <span className="text-zinc-200 font-bold">v⃗<sub>i</sub>(t + Δt) = ( v⃗<sub>i</sub>(t) + 0.16 · F⃗<sub>i</sub> ) · μ<sub>friction</sub></span>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-purple-950/20 border border-purple-500/20 space-y-1">
                    <span className="font-bold text-purple-300 block font-mono">1. G_random (Persistent Walk)</span>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Correlated random walk where agents maintain persistent headings, exploring the arena and mixing between different territories.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-fuchsia-950/20 border border-fuchsia-500/20 space-y-1">
                    <span className="font-bold text-fuchsia-300 block font-mono">2. G_homo (Regional Pull)</span>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Pulls agents toward spatial regions whose mean belief aligns with their own, and away from opposing regional belief territories.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-pink-950/20 border border-pink-500/20 space-y-1">
                    <span className="font-bold text-pink-300 block font-mono">3. G_region_size (Scale)</span>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Spatial radius over which regional beliefs are integrated, governing macro territory boundaries without rigid micro-clumping.
                    </p>
                  </div>
                </div>
                <div className="text-[11px] text-zinc-400 italic bg-zinc-900/60 p-2 rounded border border-zinc-800">
                  Strict Rule: S_radius has zero effect on movement (only governs social peer belief influence).
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: LIVE PARAMETER EVALUATION */}
          {activeTab === 'live' && (
            <div className="space-y-4">
              <div className="bg-[#141419] p-5 rounded-xl border border-zinc-800/90 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-emerald-300 flex items-center gap-2 font-mono">
                    <Calculator className="w-4 h-4" />
                    <span>Live Numerical Coefficient Substitution</span>
                  </h3>
                  <span className="text-[10px] font-mono text-zinc-400">
                    Real-Time Dynamic Evaluation
                  </span>
                </div>

                <div className="bg-[#0b0b0e] p-4 rounded-xl border border-zinc-800 font-mono text-xs sm:text-sm text-zinc-100 space-y-4 overflow-x-auto select-all">
                  <div className="leading-relaxed">
                    <span className="text-zinc-400 font-bold block pb-1">// 1. Active Belief Integration ODE:</span>
                    <span className="text-zinc-200">dB<sub>i</sub> / dt = </span>
                    <span className="text-sky-300 font-bold">{params.B_social.toFixed(2)}</span>
                    <span className="text-sky-400"> · (B̄<sub>i</sub><sup>social</sup> - B<sub>i</sub>)</span>
                    <span className="text-zinc-400"> + </span>
                    <span className="text-indigo-300 font-bold">{params.B_estimate.toFixed(2)}</span>
                    <span className="text-indigo-400"> · (Q<sub>i</sub> - B<sub>i</sub>)</span>
                  </div>

                  <div className="leading-relaxed border-t border-zinc-800/80 pt-3">
                    <span className="text-zinc-400 font-bold block pb-1">// 2. Active Beta Shape Parameters:</span>
                    <span className="text-amber-400 font-bold">Motivation Beta(M_mean, M_dispersion): </span>
                    <span className="text-zinc-200">α_M = {alphaM.toFixed(2)}, β_M = {betaM.toFixed(2)}</span>
                    <br />
                    <span className="text-emerald-400 font-bold">Evidence Beta(E_mean, E_mean_var): </span>
                    <span className="text-zinc-200">α_E = {alphaE.toFixed(2)}, β_E = {betaE.toFixed(2)}</span>
                  </div>

                  <div className="leading-relaxed border-t border-zinc-800/80 pt-3">
                    <span className="text-zinc-400 font-bold block pb-1">// 3. Active Geographic Multipliers:</span>
                    <span className="text-purple-400 font-bold">Persistent Walk: </span>
                    <span className="text-zinc-100">G_random = {params.G_random.toFixed(2)}</span>
                    <span className="text-zinc-500"> | </span>
                    <span className="text-fuchsia-400 font-bold">Regional Pull: </span>
                    <span className="text-zinc-100">G_homo = {params.G_homo.toFixed(2)}</span>
                    <span className="text-zinc-500"> | </span>
                    <span className="text-pink-400 font-bold">Regional Size: </span>
                    <span className="text-zinc-100">G_region_size = {Math.round(params.G_region_size || 110)} px</span>
                    <span className="text-zinc-500"> | </span>
                    <span className="text-sky-400 font-bold">Social Radius: </span>
                    <span className="text-zinc-100">S_radius = {params.S_radius} px</span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
