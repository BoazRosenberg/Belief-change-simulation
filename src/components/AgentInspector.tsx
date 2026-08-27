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
    <div className="absolute bottom-4 left-4 z-30 w-84 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg p-3.5 text-xs text-slate-800 animate-in fade-in slide-in-from-bottom-2 duration-150">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div 
            className="w-5 h-5 rounded-full border border-slate-300 shadow-inner flex items-center justify-center font-bold text-[10px]"
            style={{ 
              backgroundColor: beliefHex,
              color: '#fff'
            }}
          />
          <div>
            <div className="font-bold text-slate-900 flex items-center gap-1.5 font-mono">
              <span>Agent #{agent.id}</span>
              {agent.isStubborn && (
                <span className="px-1.5 py-0.2 text-[9px] rounded bg-rose-50 text-rose-700 border border-rose-200">
                  Stubborn
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-500">Micro-Level Diagnostics</div>
          </div>
        </div>
        <button
          id="btn-close-inspector"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Primary Stats Grid */}
      <div className="space-y-2 font-mono">
        <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
          <span className="text-slate-600 font-sans text-xs font-medium">Visible Belief (B_i):</span>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full border border-slate-300" style={{ backgroundColor: beliefHex }}></span>
            <span className="text-slate-900 font-bold text-sm">{agent.belief.toFixed(3)}</span>
          </div>
        </div>

        {/* Motivation Parameter τ */}
        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-700 font-sans font-medium flex items-center gap-1">
              <BrainCircuit className="w-3.5 h-3.5 text-rose-600" />
              <span>Motivation (τ_i):</span>
            </span>
            <span className="font-bold font-mono text-slate-900">
              {agent.tau.toFixed(3)} {agent.tau < 0.25 ? '(Biased to 0)' : '(Unbiased)'}
            </span>
          </div>
          <input
            id="inspector-tau-slider"
            type="range"
            min="0.0"
            max="0.5"
            step="0.02"
            value={agent.tau}
            onChange={e => onUpdateAgent(agent.id, a => ({ ...a, tau: parseFloat(e.target.value) }))}
            className="w-full h-1.5 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-medium font-sans">
            <span className="text-rose-600">0.0 (Strong Bias)</span>
            <span className="text-slate-700">0.5 (Neutral)</span>
          </div>
        </div>

        {/* Asymmetric RL Diagnostics */}
        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1.5 font-sans">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1">
            <span>RL Learning State</span>
          </div>
          
          <div className="flex justify-between text-xs">
            <span className="text-slate-600">RL Estimate (Q_i):</span>
            <span className="font-mono text-teal-700 font-bold">{agent.estimate.toFixed(3)}</span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-600">Observation (e_i,t):</span>
            <span className="font-mono text-slate-800">{agent.lastObservation.toFixed(3)}</span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-600">Prediction Error (δ):</span>
            <span className={`font-mono font-bold ${agent.lastPredictionError > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {agent.lastPredictionError > 0 ? `+${agent.lastPredictionError.toFixed(3)}` : agent.lastPredictionError.toFixed(3)}
            </span>
          </div>
        </div>

        {/* Social Neighborhood & Forces */}
        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1.5 font-sans">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1">
            <Users className="w-3 h-3 text-sky-600" />
            <span>Social Neighborhood</span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-600">Neighbors in S_radius:</span>
            <span className="font-mono font-bold text-slate-800">{agent.neighborCount}</span>
          </div>

          <div className="flex justify-between text-xs">
            <span className="text-slate-600">Social Pull:</span>
            <span className="font-mono text-sky-700">{agent.lastSocialPull > 0 ? `+${agent.lastSocialPull.toFixed(4)}` : agent.lastSocialPull.toFixed(4)}</span>
          </div>
        </div>

        {/* Belief Sparkline */}
        {agent.beliefHistory.length > 2 && (
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
            <div className="text-[10px] text-slate-500 font-sans mb-1">Belief Trend (vs E_mean):</div>
            <div className="h-9 w-full">
              <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <line x1="0" y1={100 - params.E_mean * 100} x2="100" y2={100 - params.E_mean * 100} stroke="#059669" strokeWidth="1" strokeDasharray="2,2" />
                <polyline
                  fill="none"
                  stroke="#4f46e5"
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
      <div className="mt-2.5 pt-2 border-t border-slate-100 flex gap-1.5">
        <button
          id="btn-toggle-stubborn"
          onClick={toggleStubborn}
          className={`flex-1 py-1 px-2 rounded-lg text-xs font-semibold transition-colors ${
            agent.isStubborn 
              ? 'bg-rose-600 hover:bg-rose-700 text-white' 
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          {agent.isStubborn ? 'Receptive' : 'Make Stubborn'}
        </button>

        <button
          id="btn-flip-tau"
          onClick={() => onUpdateAgent(agent.id, a => ({ ...a, tau: a.tau === 0 ? 0.5 : 0 }))}
          className="flex-1 py-1 px-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
        >
          Set τ = {agent.tau === 0 ? '0.5' : '0.0'}
        </button>
      </div>
    </div>
  );
};
