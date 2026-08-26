import React from 'react';
import { UserScenario } from '../types';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  StepForward, 
  BookOpen, 
  FolderOpen, 
  Share2, 
  Calculator,
  Network
} from 'lucide-react';

interface HeaderBarProps {
  isPaused: boolean;
  onTogglePause: () => void;
  onStep: () => void;
  onReset: () => void;
  scenarios: UserScenario[];
  activeScenarioId: string | null;
  onSelectScenario: (scenario: UserScenario) => void;
  onOpenScenarioModal: () => void;
  onOpenEquations: () => void;
  onOpenHelp: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  isPaused,
  onTogglePause,
  onStep,
  onReset,
  scenarios,
  activeScenarioId,
  onSelectScenario,
  onOpenScenarioModal,
  onOpenEquations,
  onOpenHelp,
}) => {
  return (
    <header className="bg-[#0e0e11]/90 backdrop-blur-md border-b border-zinc-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xl z-30">
      {/* Title & Badge */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-950/50">
          <Network className="w-4 h-4 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-zinc-100 tracking-tight flex items-center gap-2">
            <span>Social Influence & Belief Dynamics</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              Scientific Lab
            </span>
          </h1>
          <p className="text-[11px] text-zinc-400">
            Asymmetric RL • Beta Motivation & Evidence • Belief Homophily • Spatial Dynamics
          </p>
        </div>
      </div>

      {/* User Scenario Management Section */}
      <div className="flex items-center gap-2 bg-[#131317] p-1 rounded-lg border border-zinc-800">
        <div className="flex items-center gap-1.5 px-2 text-xs">
          <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-zinc-400 text-[11px] hidden sm:inline">Scenario:</span>
        </div>

        {/* Dropdown Selector for Saved Scenarios */}
        <select
          id="scenario-select-dropdown"
          value={activeScenarioId || ''}
          onChange={e => {
            const sc = scenarios.find(s => s.id === e.target.value);
            if (sc) onSelectScenario(sc);
          }}
          className="bg-[#0c0c0f] border border-zinc-700/80 text-zinc-200 text-xs rounded-md px-2.5 py-1 focus:outline-none focus:border-indigo-500 font-medium max-w-[200px] truncate"
        >
          {scenarios.map(sc => (
            <option key={sc.id} value={sc.id}>
              {sc.name}
            </option>
          ))}
        </select>

        {/* Manage / Save / Export Scenarios Button */}
        <button
          id="btn-open-scenario-manager"
          onClick={onOpenScenarioModal}
          className="flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors"
          title="Save current parameters, load, export, or import scenarios"
        >
          <Share2 className="w-3 h-3 text-indigo-300" />
          <span>Manage & Share</span>
        </button>
      </div>

      {/* Playback Controls & Equations / Guide */}
      <div className="flex items-center gap-2">
        {/* Equations Modal Button */}
        <button
          id="btn-open-equations"
          onClick={onOpenEquations}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-950/40 hover:bg-indigo-900/50 text-indigo-300 hover:text-indigo-100 border border-indigo-500/30 text-xs font-semibold transition-colors shadow-sm"
          title="Open Mathematical Equations and Slider Reference"
        >
          <Calculator className="w-3.5 h-3.5 text-indigo-400" />
          <span>Equations & Math</span>
        </button>

        {/* Play/Pause Button */}
        <button
          id="btn-play-pause"
          onClick={onTogglePause}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs transition-all shadow-md active:scale-95 ${
            isPaused
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/40'
              : 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-950/40'
          }`}
          title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
        >
          {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5 fill-current" />}
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
        </button>

        {/* Step Button (when paused) */}
        {isPaused && (
          <button
            id="btn-step-frame"
            onClick={onStep}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 text-xs font-medium transition-colors"
            title="Advance 1 Step"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>Step</span>
          </button>
        )}

        {/* Reset Button */}
        <button
          id="btn-header-reset"
          onClick={onReset}
          className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-zinc-100 border border-zinc-800 transition-colors"
          title="Reset & Reseed Arena"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        {/* Theory & Guide Modal Button */}
        <button
          id="btn-open-guide"
          onClick={onOpenHelp}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-zinc-100 border border-zinc-800 text-xs font-medium transition-colors"
          title="Open Simulation Theory & Guide"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Guide</span>
        </button>
      </div>
    </header>
  );
};
