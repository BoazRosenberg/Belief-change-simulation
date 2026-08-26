import React from 'react';
import { X, BookOpen, Users, Compass, BrainCircuit, Eye, Sparkles } from 'lucide-react';

interface ExplainerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExplainerModal: React.FC<ExplainerModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#121216] border border-zinc-700/80 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl p-6 text-zinc-200 space-y-5 custom-scrollbar">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-zinc-100 font-mono">Scientific Simulation Guide</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Introduction */}
        <p className="text-sm text-zinc-300 leading-relaxed">
          This scientific simulation investigates the interplay between <strong className="text-zinc-100">asymmetric reinforcement learning (RL)</strong>, <strong className="text-zinc-100">Beta-distributed motivation & evidence</strong>, <strong className="text-zinc-100">belief homophily</strong>, and <strong className="text-zinc-100">spatial clustering</strong>.
        </p>

        {/* Movement Dynamics */}
        <div className="bg-purple-950/20 border border-purple-500/20 rounded-xl p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-purple-300 flex items-center gap-2 font-mono">
            <Compass className="w-4 h-4 text-purple-400" />
            <span>1. Geographic Movement Dynamics</span>
          </h3>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Geographic spatial displacement is governed strictly by two factors (nothing else affects movement):
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
            <div className="bg-[#18181d] p-3 rounded-lg border border-zinc-800 space-y-1">
              <span className="text-xs font-bold text-purple-300 block font-mono">G_random (Persistent Walk)</span>
              <p className="text-[11px] text-zinc-400 leading-normal">
                Degree of persistent random walk, driving exploration across the arena and diffusion across clusters.
              </p>
            </div>
            <div className="bg-[#18181d] p-3 rounded-lg border border-zinc-800 space-y-1">
              <span className="text-xs font-bold text-fuchsia-300 block font-mono">G_homo (Belief Homophily)</span>
              <p className="text-[11px] text-zinc-400 leading-normal">
                Pulls towards agents with identical beliefs (|B_i - B_j| &lt; 0.5) and actively repels from opposing beliefs.
              </p>
            </div>
          </div>
        </div>

        {/* RL & Motivation */}
        <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-2 font-mono">
            <BrainCircuit className="w-4 h-4 text-amber-400" />
            <span>2. Asymmetric RL Algorithm & Motivation</span>
          </h3>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Agents formulate internal value estimates <code className="text-indigo-300 font-mono">Q_i</code> via asymmetric reinforcement learning:
          </p>
          <ul className="text-xs text-zinc-300 space-y-1.5 list-disc list-inside">
            <li><strong className="text-amber-300">Motivation τ:</strong> Sampled from <code className="text-amber-300 font-mono">Beta(M_mean, M_dispersion)</code>. Controls learning rate asymmetry for positive vs. negative prediction errors.</li>
            <li><strong className="text-emerald-300">Hierarchical Evidence:</strong> True ground evidence <code className="text-emerald-300 font-mono">E_mean</code> generates subject means <code className="text-teal-300 font-mono">μ_{`{E,i}`} ~ Beta(E_mean, E_mean_var)</code>, from which noisy samples <code className="text-teal-300 font-mono">e_{`{i,t}`} ~ Beta(μ_{`{E,i}`}, E_ambiguity)</code> are drawn.</li>
            <li><strong className="text-indigo-300">Prediction Error Update:</strong> <code className="text-indigo-300 font-mono">δ = e - Q</code> updates internal estimate <code className="text-indigo-300 font-mono">Q_i</code>.</li>
          </ul>
        </div>

        {/* Social Influence */}
        <div className="bg-sky-950/20 border border-sky-500/20 rounded-xl p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-sky-300 flex items-center gap-2 font-mono">
            <Users className="w-4 h-4 text-sky-400" />
            <span>3. Homogeneous Social Interaction</span>
          </h3>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Within the homogeneous social radius <code className="text-sky-300 font-mono">S_radius</code>, all neighbors contribute equally to the local peer average <code className="text-sky-300 font-mono">B̄_i^social</code>. The visible belief is updated through the combination of social pull (<code className="text-sky-300 font-mono">B_social</code>) and RL estimate pull (<code className="text-indigo-300 font-mono">B_estimate</code>).
          </p>
        </div>

        {/* Visual Legend */}
        <div className="bg-[#18181d] p-3.5 rounded-lg border border-zinc-800 space-y-2">
          <span className="text-xs font-semibold text-zinc-300 block font-mono">Visual Encoding</span>
          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-black border border-zinc-600"></span>
              <span>Belief = 0.0 (Black)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-white border border-zinc-400"></span>
              <span>Belief = 1.0 (White)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-cyan-400"></span>
              <span className="text-cyan-300 font-mono">τ &lt; 0.5 (Cyan Ring)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-amber-400"></span>
              <span className="text-amber-300 font-mono">τ &ge; 0.5 (Amber Ring)</span>
            </div>
          </div>
        </div>

        {/* Close Button */}
        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold rounded-lg shadow transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
