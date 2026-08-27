import React from 'react';
import { UserScenario, AppTab } from '../types';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  StepForward, 
  BookOpen, 
  FolderOpen, 
  Share2, 
  Calculator,
  User,
  Users,
  Compass
} from 'lucide-react';

interface HeaderBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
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
  activeTab,
  onSelectTab,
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
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm z-30">
      {/* Title & Perspective Tabs */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm">
          <span className="font-mono text-white text-xs font-bold">RL</span>
        </div>
        <div>
          <h1 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Social Influence &amp; Belief Dynamics</span>
          </h1>
          <p className="text-[11px] text-slate-500">
            Asymmetric RL • Motivation τ • Network Topology • Spatial Emergence
          </p>
        </div>
      </div>

      {/* Main Perspective Tab Switcher */}
      <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
        <button
          id="tab-btn-individual"
          onClick={() => onSelectTab('individual')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'individual'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Individual Agent</span>
        </button>

        <button
          id="tab-btn-network"
          onClick={() => onSelectTab('network')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'network'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Simple Society</span>
        </button>

        <button
          id="tab-btn-spatial"
          onClick={() => onSelectTab('spatial')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'spatial'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Spatial Arena</span>
        </button>
      </div>

      {/* Scenario Management & Header Controls */}
      <div className="flex items-center gap-2">
        {activeTab === 'spatial' && (
          <div className="hidden xl:flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-200">
            <div className="flex items-center gap-1 px-1 text-xs">
              <FolderOpen className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-slate-600 text-xs font-medium">Scenario:</span>
            </div>

            <select
              id="scenario-select-dropdown"
              value={activeScenarioId || ''}
              onChange={e => {
                const sc = scenarios.find(s => s.id === e.target.value);
                if (sc) onSelectScenario(sc);
              }}
              className="bg-white border border-slate-200 text-slate-800 text-xs rounded-md px-2 py-1 focus:outline-none focus:border-indigo-500 font-medium max-w-[150px] truncate"
            >
              {scenarios.map(sc => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
            </select>

            <button
              id="btn-open-scenario-manager"
              onClick={onOpenScenarioModal}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors"
              title="Save current parameters, load, export, or import scenarios"
            >
              <Share2 className="w-3 h-3 text-indigo-600" />
              <span>Share</span>
            </button>
          </div>
        )}

        {/* Equations Modal Button */}
        <button
          id="btn-open-equations"
          onClick={onOpenEquations}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition-colors shadow-sm"
          title="Open Mathematical Equations and Slider Reference"
        >
          <Calculator className="w-3.5 h-3.5 text-indigo-600" />
          <span>Math</span>
        </button>

        {/* Theory & Guide Modal Button */}
        <button
          id="btn-open-guide"
          onClick={onOpenHelp}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium transition-colors shadow-sm"
          title="Open Simulation Theory & Guide"
        >
          <BookOpen className="w-3.5 h-3.5 text-slate-600" />
          <span className="hidden sm:inline">Guide</span>
        </button>

        {/* Spatial Mode Quick Play/Pause/Reset Controls */}
        {activeTab === 'spatial' && (
          <div className="flex items-center gap-1.5 pl-1 border-l border-slate-200">
            <button
              id="btn-play-pause"
              onClick={onTogglePause}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold text-xs transition-all shadow-sm active:scale-95 ${
                isPaused
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              }`}
              title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
            >
              {isPaused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3 fill-current" />}
              <span>{isPaused ? 'Run' : 'Pause'}</span>
            </button>

            {isPaused && (
              <button
                id="btn-step-frame"
                onClick={onStep}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs"
                title="Advance 1 Step"
              >
                <StepForward className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              id="btn-header-reset"
              onClick={onReset}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-colors"
              title="Reset & Reseed Arena"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
