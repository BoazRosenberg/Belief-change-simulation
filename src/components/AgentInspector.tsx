import React from 'react';
import { Agent, SimulationParameters } from '../types';
import { X, Heart, Eye, BrainCircuit, Activity, Users, Compass } from 'lucide-react';
import { getBeliefHex, getMotivationHex } from '../utils/colors';

interface AgentInspectorProps {
  agent: Agent | null;
  params: SimulationParameters;
  onClose: () => void;
  onUpdateAgent: (agentId: number, updater: (a: Agent) => Agent) => void;
}

export const AgentInspector: React.FC<AgentInspectorProps> = ({
  agent,
  params,
  onClose,
  onUpdateAgent,
}) => {
  if (!agent) return null;

  const beliefHex = getBeliefHex(agent.belief);
  const tauHex = getMotivationHex(agent.tau);

  const toggleStubborn = () => {
    onUpdateAgent(agent.id, a => ({
      ...a,
      isStubborn: !a.isStubborn,
    }));
  };

  return (
    <div className="absolute bottom-4 left-4 z-30 w-84 bg-[#121216]/95 backdrop-blur-md border border-zinc-700/80 rounded-xl shadow-2xl p-3.5 text-xs text-zinc-200 animate-in fade-in slide-in-from-bottom-2 duration-150">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <div 
            className="w-5 h-5 rounded-full border border-zinc-500 shadow-inner flex items-center justify-center font-bold text-[10px]"
            style={{ 
              backgroundColor: beliefHex,
              color: '#fff'
            }}
          />
          <div>
            <div className="font-semibold text-zinc-100 flex items-center gap-1.5 font-mono">
              <span>Agent #{agent.id}</span>
              {agent.isStubborn && (
                <span className="px-1.5 py-0.2 text-[9px] rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                  Stubborn
                </span>
              )}
            </div>
            <div className="text-[10px] text-zinc-400">Micro-Level Diagnostics</div>
          </div>
        </div>
        <button
          id="btn-close-inspector"
          onClick={onClose}
          className="text-zinc-400 hover:text-white p-1 rounded hover:bg-zinc-800 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Primary Stats Grid */}
      <div className="space-y-2 font-mono">
        <div className="flex justify-between items-center bg-[#0c0c0f] p-1.5 rounded border border-zinc-800">
          <span className="text-zinc-400 font-sans text-[11px]">Visible Belief (B_i):</span>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full border border-zinc-700" style={{ backgroundColor: beliefHex }}></span>
            <span className="text-zinc-100 font-bold text-sm">{agent.belief.toFixed(3)}</span>
          </div>
        </div>

        {/* Motivation Parameter τ */}
        <div className="bg-[#0c0c0f] p-2 rounded border border-zinc-800 space-y-1">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-zinc-400 font-sans flex items-center gap-1">
              <Heart className="w-3 h-3 text-red-400" />
              <span>Motivation (τ_i):</span>
            </span>
            <span className="font-bold font-mono" style={{ color: tauHex }}>
              {agent.tau.toFixed(3)} {agent.tau > 0.5 ? '(Prefers 1)' : agent.tau < 0.5 ? '(Prefers 0)' : '(Neutral)'}
            </span>
          </div>
          <input
            id="inspector-tau-slider"
            type="range"
            min="0.01"
            max="0.99"
            step="0.02"
            value={agent.tau}
            onChange={e => onUpdateAgent(agent.id, a => ({ ...a, tau: parseFloat(e.target.value) }))}
            className="w-full accent-indigo-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
            <span className="text-red-400">0.0 (Pref 0)</span>
            <span className="text-zinc-400">0.5 (Neutral)</span>
            <span className="text-blue-400">1.0 (Pref 1)</span>
          </div>
        </div>

        {/* Asymmetric RL Diagnostics */}
        <div className="bg-[#0c0c0f] p-2 rounded border border-zinc-800 space-y-1 font-sans">
          <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider font-mono flex items-center gap-1">
            <BrainCircuit className="w-3 h-3 text-indigo-400" />
            <span>Asymmetric RL Learning State</span>
          </div>
          
          <div className="flex justify-between text-[11px]">
            <span className="text-indigo-300">RL Estimate (Q_i):</span>
            <span className="font-mono text-zinc-100 font-bold">{agent.estimate.toFixed(3)}</span>
          </div>

          <div className="flex justify-between text-[11px]">
            <span className="text-emerald-300">Subject Mean (μ_E,i):</span>
            <span className="font-mono text-zinc-200">{agent.subjectMean.toFixed(3)}</span>
          </div>

          <div className="flex justify-between text-[11px]">
            <span className="text-teal-300">Latest Evidence (e_i,t):</span>
            <span className="font-mono text-zinc-200">{agent.lastObservation.toFixed(3)}</span>
          </div>

          <div className="flex justify-between text-[11px]">
            <span className="text-zinc-400">Prediction Error (δ):</span>
            <span className={`font-mono ${agent.lastPredictionError > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {agent.lastPredictionError > 0 ? `+${agent.lastPredictionError.toFixed(3)}` : agent.lastPredictionError.toFixed(3)}
            </span>
          </div>
        </div>

        {/* Social Neighborhood & Forces */}
        <div className="bg-[#0c0c0f] p-2 rounded border border-zinc-800 space-y-1 font-sans">
          <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider font-mono flex items-center gap-1">
            <Users className="w-3 h-3 text-sky-400" />
            <span>Social & Geographic Effects</span>
          </div>

          <div className="flex justify-between text-[11px]">
            <span className="text-sky-300">Peers in S_radius:</span>
            <span className="font-mono text-zinc-200">{agent.neighborCount} agents</span>
          </div>

          <div className="flex justify-between text-[11px]">
            <span className="text-sky-300">Social Pull (B_social):</span>
            <span className="font-mono text-zinc-200">{agent.lastSocialPull > 0 ? `+${agent.lastSocialPull.toFixed(4)}` : agent.lastSocialPull.toFixed(4)}</span>
          </div>

          <div className="flex justify-between text-[11px]">
            <span className="text-fuchsia-300">Homophily Force (G_homo):</span>
            <span className="font-mono text-zinc-200">{agent.lastHomoForce.toFixed(3)}</span>
          </div>
        </div>

        {/* Belief Sparkline */}
        {agent.beliefHistory.length > 2 && (
          <div className="bg-[#0c0c0f] p-1.5 rounded border border-zinc-800">
            <div className="text-[10px] text-zinc-400 font-sans mb-1">Recent Belief Trend (vs E_mean):</div>
            <div className="h-9 w-full">
              <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <line x1="0" y1={100 - params.E_mean * 100} x2="100" y2={100 - params.E_mean * 100} stroke="#10b981" strokeWidth="1" strokeDasharray="2,2" />
                <polyline
                  fill="none"
                  stroke="#a855f7"
                  strokeWidth="2"
                  points={agent.beliefHistory.map((b, idx) => {
                    const x = (idx / (agent.beliefHistory.length - 1)) * 100;
                    const y = 100 - b * 100;
                    return `${x},${y}`;
                  }).join(' ')}
                />
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Quick Agent Actions */}
      <div className="mt-2.5 pt-2 border-t border-zinc-800 flex gap-1.5">
        <button
          id="btn-toggle-stubborn"
          onClick={toggleStubborn}
          className={`flex-1 py-1 px-2 rounded text-[11px] font-medium transition-colors ${
            agent.isStubborn 
              ? 'bg-rose-600 hover:bg-rose-500 text-white' 
              : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
          }`}
        >
          {agent.isStubborn ? 'Make Receptive' : 'Make Stubborn'}
        </button>

        <button
          id="btn-flip-tau"
          onClick={() => onUpdateAgent(agent.id, a => ({ ...a, tau: Math.round((1 - a.tau) * 100) / 100 }))}
          className="flex-1 py-1 px-2 rounded text-[11px] font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors font-mono"
        >
          Flip τ ({agent.tau > 0.5 ? '→0' : '→1'})
        </button>
      </div>
    </div>
  );
};

