import React from 'react';
import { X, BookOpen, Users, Compass, BrainCircuit, Eye, Sparkles } from 'lucide-react';

interface ExplainerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExplainerModal: React.FC<ExplainerModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl p-6 text-slate-800 space-y-5 custom-scrollbar">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Simulation Guide</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Introduction */}
        <p className="text-sm text-slate-600 leading-relaxed">
          This simulation models the emergence of social belief consensus and polarization through <strong className="text-slate-900">asymmetric reinforcement learning</strong>, <strong className="text-slate-900">1D motivation biases</strong>, and <strong className="text-slate-900">network or spatial interaction</strong>.
        </p>

        {/* 1D Motivation & RL */}
        <div className="bg-rose-50/60 border border-rose-200 rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-bold text-rose-700 flex items-center gap-2">
            <BrainCircuit className="w-4 h-4 text-rose-600" />
            <span>1. Motivation Parameter τ ∈ [0.0, 0.5]</span>
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            Beliefs reside on [0, 1]. Motivation is parameterized on [0, 0.5]:
          </p>
          <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
            <li><strong className="text-slate-800">τ = 0.50 (Unbiased):</strong> Objective learning. Positive and negative prediction errors are weighted equally.</li>
            <li><strong className="text-rose-700">τ = 0.00 (Biased to 0):</strong> Strong motivated bias. Evidence supporting higher values is discounted while disconfirming evidence is reinforced.</li>
          </ul>
        </div>

        {/* Belief Integration */}
        <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-bold text-indigo-700 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>2. Belief Integration Parameters</span>
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            Belief updates are controlled via two parameters:
          </p>
          <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
            <li><strong className="text-indigo-700">Relative Weight (W_social):</strong> Balances between internal RL evidence estimate (0.0) and social peer consensus (1.0).</li>
            <li><strong className="text-amber-700">Update Speed:</strong> Controls the inertial velocity of belief change over time.</li>
          </ul>
        </div>

        {/* Close Button */}
        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
