import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Agent, 
  SimulationParameters, 
  SimulationStats, 
  TimeSeriesPoint, 
  ViewOptions, 
  UserScenario,
  AppTab
} from './types';
import { 
  createAgents, 
  stepSimulation, 
  SpatialGrid, 
  clamp, 
  sampleBeta,
  betaParamsFromMeanDispersion
} from './simulation/physics';
import { 
  STARTER_SCENARIOS, 
  loadSavedScenarios, 
  saveScenariosToStorage 
} from './simulation/scenarios';
import { HeaderBar } from './components/HeaderBar';
import { ArenaCanvas } from './components/ArenaCanvas';
import { ControlsPanel } from './components/ControlsPanel';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { AgentInspector } from './components/AgentInspector';
import { ExplainerModal } from './components/ExplainerModal';
import { EquationsModal } from './components/EquationsModal';
import { ScenarioManagerModal } from './components/ScenarioManagerModal';
import { IndividualAgentView } from './components/IndividualAgentView';
import { NetworkSocietyView } from './components/NetworkSocietyView';

const DEFAULT_PARAMS: SimulationParameters = {
  G_random: 0.35,
  G_homo: 0.50,
  G_region_size: 110,
  S_radius: 65,
  S_motivation: 0.0,
  M_mean: 0.50,
  M_dispersion: 0.25,
  M_unbiased_autonomy: 0.0,
  E_mean: 0.70,
  E_mean_variance: 0.15,
  E_ambiguity: 0.20,
  B_social_weight: 0.45,
  B_update_speed: 0.50,
  B_social: 0.45,
  B_estimate: 0.50,
  agentCount: 160,
  simulationSpeed: 1.0,
  boundaryMode: 'bounce',
};

const DEFAULT_VIEW_OPTIONS: ViewOptions = {
  showLinks: true,
  showRadii: false,
  showTauRings: true,
  showTrails: false,
  showVectors: false,
  colorMode: 'belief',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('spatial');
  const [params, setParams] = useState<SimulationParameters>(DEFAULT_PARAMS);
  const [viewOptions, setViewOptions] = useState<ViewOptions>(DEFAULT_VIEW_OPTIONS);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [isEquationsOpen, setIsEquationsOpen] = useState<boolean>(false);
  const [isScenarioModalOpen, setIsScenarioModalOpen] = useState<boolean>(false);

  // User-defined scenarios state
  const [scenarios, setScenarios] = useState<UserScenario[]>(() => loadSavedScenarios());
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(() => {
    const saved = loadSavedScenarios();
    return saved.length > 0 ? saved[0].id : null;
  });

  // Simulation References and State for Spatial Tab
  const agentsRef = useRef<Agent[]>([]);
  const [, setRenderTrigger] = useState<number>(0);
  const gridRef = useRef<SpatialGrid>(new SpatialGrid(1200, 800, 70));
  const influenceLinksRef = useRef<{ from: number; to: number; weight: number }[]>([]);
  
  const [stats, setStats] = useState<SimulationStats>({
    step: 0,
    time: 0,
    meanBelief: 0.5,
    medianBelief: 0.5,
    meanEstimate: 0.5,
    meanBeliefLowTau: 0.5,
    meanBeliefHighTau: 0.5,
    meanEstimateLowTau: 0.5,
    meanEstimateHighTau: 0.5,
    meanTau: 0.5,
    tauBeliefCorrelation: 0,
    tauEstimateCorrelation: 0,
    standardDeviation: 0,
    polarizationIndex: 0,
    spatialClusteringIndex: 0,
    homophilyIndex: 0.5,
    averageNeighborCount: 0,
    trueEvidenceDiscrepancy: 0,
  });

  const [timeSeries, setTimeSeries] = useState<TimeSeriesPoint[]>([]);
  const animFrameIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const tickCounterRef = useRef<number>(0);

  // Initialize Arena Population
  const initPopulation = useCallback((currentParams: SimulationParameters) => {
    const w = 900;
    const h = 650;
    gridRef.current = new SpatialGrid(w, h, currentParams.S_radius);
    const newAgents = createAgents(currentParams.agentCount, w, h, currentParams);
    agentsRef.current = newAgents;
    setSelectedAgentId(null);
    setTimeSeries([]);
    setRenderTrigger(t => t + 1);
  }, []);

  // Initialize on mount using active scenario if present
  useEffect(() => {
    const initialScenario = scenarios.find(s => s.id === activeScenarioId);
    if (initialScenario) {
      setParams(initialScenario.params);
      initPopulation(initialScenario.params);
    } else {
      initPopulation(DEFAULT_PARAMS);
    }
  }, []);

  // Update agent count when slider changes
  useEffect(() => {
    const currentCount = agentsRef.current.length;
    const targetCount = params.agentCount;

    if (currentCount !== targetCount && currentCount > 0) {
      if (targetCount > currentCount) {
        const additional = createAgents(targetCount - currentCount, 900, 650, params);
        additional.forEach((a, idx) => {
          a.id = currentCount + idx;
        });
        agentsRef.current = [...agentsRef.current, ...additional];
      } else {
        agentsRef.current = agentsRef.current.slice(0, targetCount);
        if (selectedAgentId !== null && selectedAgentId >= targetCount) {
          setSelectedAgentId(null);
        }
      }
      setRenderTrigger(t => t + 1);
    }
  }, [params.agentCount]);

  // Main Spatial Simulation Animation Loop (RAF)
  useEffect(() => {
    let isRunning = true;

    const loop = (currentTime: number) => {
      if (!isRunning) return;

      const elapsed = Math.min((currentTime - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = currentTime;

      if (activeTab === 'spatial' && !isPaused && agentsRef.current.length > 0) {
        const container = document.getElementById('arena-canvas-container');
        const w = container ? container.clientWidth : 900;
        const h = container ? container.clientHeight : 650;

        if (gridRef.current.width !== w || gridRef.current.height !== h) {
          gridRef.current = new SpatialGrid(w, h, params.S_radius);
        }

        const { stats: newStats, influenceLinks } = stepSimulation(
          agentsRef.current,
          params,
          w,
          h,
          elapsed,
          gridRef.current
        );

        influenceLinksRef.current = influenceLinks;

        tickCounterRef.current++;
        // Update stats and time series at ~10Hz
        if (tickCounterRef.current % 6 === 0) {
          setStats(newStats);
          setTimeSeries(prev => {
            const nextPoint: TimeSeriesPoint = {
              time: tickCounterRef.current,
              meanBelief: newStats.meanBelief,
              meanEstimate: newStats.meanEstimate,
              meanLowTau: newStats.meanBeliefLowTau,
              meanHighTau: newStats.meanBeliefHighTau,
              trueEvidence: params.E_mean,
              polarization: newStats.polarizationIndex,
            };
            const updated = [...prev, nextPoint];
            return updated.length > 60 ? updated.slice(updated.length - 60) : updated;
          });
        }

        // Trigger Canvas Re-render
        setRenderTrigger(t => t + 1);
      }

      animFrameIdRef.current = requestAnimationFrame(loop);
    };

    animFrameIdRef.current = requestAnimationFrame(loop);

    return () => {
      isRunning = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [isPaused, params, activeTab]);

  // Manual Step Forward 1 Tick
  const handleStep = useCallback(() => {
    if (agentsRef.current.length === 0) return;
    const container = document.getElementById('arena-canvas-container');
    const w = container ? container.clientWidth : 900;
    const h = container ? container.clientHeight : 650;

    const { stats: newStats, influenceLinks } = stepSimulation(
      agentsRef.current,
      params,
      w,
      h,
      0.03,
      gridRef.current
    );

    influenceLinksRef.current = influenceLinks;
    setStats(newStats);
    setRenderTrigger(t => t + 1);
  }, [params]);

  // Scenario Management Callbacks
  const handleSelectScenario = (scenario: UserScenario) => {
    setActiveScenarioId(scenario.id);
    setParams(scenario.params);
    initPopulation(scenario.params);
  };

  const handleSaveScenario = (name: string, description: string, scenarioParams?: SimulationParameters) => {
    const newScenario: UserScenario = {
      id: 'user-scenario-' + Date.now(),
      name,
      description,
      createdAt: Date.now(),
      params: scenarioParams ? { ...scenarioParams } : { ...params },
    };
    const updated = [newScenario, ...scenarios];
    setScenarios(updated);
    setActiveScenarioId(newScenario.id);
    saveScenariosToStorage(updated);
  };

  const handleDeleteScenario = (id: string) => {
    const updated = scenarios.filter(s => s.id !== id);
    setScenarios(updated);
    saveScenariosToStorage(updated);
    if (activeScenarioId === id) {
      setActiveScenarioId(updated.length > 0 ? updated[0].id : null);
    }
  };

  const handleImportScenario = (scenario: UserScenario) => {
    const updated = [scenario, ...scenarios];
    setScenarios(updated);
    setActiveScenarioId(scenario.id);
    saveScenariosToStorage(updated);
    setParams(scenario.params);
    initPopulation(scenario.params);
  };

  // Add agent at location
  const handleAddAgent = (x: number, y: number, tauVal?: number, isStubborn = false) => {
    const normMean = Math.max(0.02, Math.min(0.98, params.M_mean / 0.5));
    const { alpha: alphaM, beta: betaM } = betaParamsFromMeanDispersion(normMean, params.M_dispersion);
    const { alpha: alphaE, beta: betaE } = betaParamsFromMeanDispersion(params.E_mean, params.E_mean_variance);
    const tau = tauVal !== undefined ? tauVal : sampleBeta(alphaM, betaM) * 0.5;
    const subjectMean = sampleBeta(alphaE, betaE);
    const initialEstimate = subjectMean;
    const initialBelief = initialEstimate;

    const newAgent: Agent = {
      id: agentsRef.current.length > 0 ? Math.max(...agentsRef.current.map(a => a.id)) + 1 : 0,
      x,
      y,
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
      radius: 5.5,
      heading: Math.random() * Math.PI * 2,
      belief: initialBelief,
      tau,
      subjectMean,
      estimate: initialEstimate,
      beliefHistory: [initialBelief],
      estimateHistory: [initialEstimate],
      trail: [{ x, y }],
      lastSocialPull: 0,
      lastEstimatePull: 0,
      lastHomoForce: 0,
      lastObservation: params.E_mean,
      lastPredictionError: 0,
      neighborCount: 0,
      isStubborn,
    };

    agentsRef.current = [...agentsRef.current, newAgent];
    setParams(p => ({ ...p, agentCount: agentsRef.current.length }));
    setRenderTrigger(t => t + 1);
  };

  // Manual Perturb / Scatter Pulse tool
  const handleManualPerturb = (x: number, y: number) => {
    const burstRadius = 180;
    for (let i = 0; i < agentsRef.current.length; i++) {
      const a = agentsRef.current[i];
      const dx = a.x - x;
      const dy = a.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < burstRadius && dist > 0.01) {
        const force = (1 - dist / burstRadius) * 14.0;
        a.vx += (dx / dist) * force;
        a.vy += (dy / dist) * force;
        a.belief = clamp(a.belief + (Math.random() - 0.5) * 0.15, 0, 1);
      }
    }
    setRenderTrigger(t => t + 1);
  };

  // Update specific agent (from Inspector)
  const handleUpdateAgent = (agentId: number, updater: (a: Agent) => Agent) => {
    agentsRef.current = agentsRef.current.map(a => a.id === agentId ? updater(a) : a);
    setRenderTrigger(t => t + 1);
  };

  const selectedAgent = selectedAgentId !== null 
    ? agentsRef.current.find(a => a.id === selectedAgentId) || null 
    : null;

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-100 text-slate-800 overflow-hidden font-sans">
      {/* Top Navigation & Perspective Bar */}
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isPaused={isPaused}
        onTogglePause={() => setIsPaused(p => !p)}
        onStep={handleStep}
        onReset={() => initPopulation(params)}
        scenarios={scenarios}
        activeScenarioId={activeScenarioId}
        onSelectScenario={handleSelectScenario}
        onOpenScenarioModal={() => setIsScenarioModalOpen(true)}
        onOpenEquations={() => setIsEquationsOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
      />

      {/* Main Body View Switching */}
      <div className="flex-1 min-h-0 overflow-hidden">
        
        {/* VIEW 1: INDIVIDUAL AGENT LAB */}
        {activeTab === 'individual' && (
          <IndividualAgentView onOpenEquations={() => setIsEquationsOpen(true)} />
        )}

        {/* VIEW 2: SIMPLE SOCIETY NETWORK */}
        {activeTab === 'network' && (
          <NetworkSocietyView onOpenEquations={() => setIsEquationsOpen(true)} />
        )}

        {/* VIEW 3: SPATIAL ARENA (3-Column Layout) */}
        {activeTab === 'spatial' && (
          <main className="h-full p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
            
            {/* LEFT COLUMN: Controls & Sliders Panel (3 cols) */}
            <section className="lg:col-span-3 h-full min-h-0 overflow-hidden">
              <ControlsPanel
                params={params}
                onChangeParams={updater => {
                  setActiveScenarioId(null);
                  setParams(updater);
                }}
                onResetParams={() => {
                  const initialScenario = scenarios.find(s => s.id === activeScenarioId);
                  if (initialScenario) {
                    setParams(initialScenario.params);
                  } else {
                    setParams(DEFAULT_PARAMS);
                  }
                }}
                onReseedPopulation={() => initPopulation(params)}
                onOpenEquations={() => setIsEquationsOpen(true)}
              />
            </section>

            {/* MIDDLE COLUMN: 2D Simulation Arena (6 cols) */}
            <section className="lg:col-span-6 h-full min-h-0 flex flex-col relative">
              <ArenaCanvas
                agents={agentsRef.current}
                params={params}
                viewOptions={viewOptions}
                selectedAgentId={selectedAgentId}
                onSelectAgent={setSelectedAgentId}
                onAddAgent={handleAddAgent}
                onManualPerturb={handleManualPerturb}
                influenceLinks={influenceLinksRef.current}
                isPaused={isPaused}
                onTogglePause={() => setIsPaused(p => !p)}
                onOpenEquations={() => setIsEquationsOpen(true)}
              />

              {/* Agent Inspector Popup */}
              {selectedAgent && (
                <AgentInspector
                  agent={selectedAgent}
                  params={params}
                  onClose={() => setSelectedAgentId(null)}
                  onUpdateAgent={handleUpdateAgent}
                />
              )}
            </section>

            {/* RIGHT COLUMN: Real-Time Analytics & Belief Distribution (3 cols) */}
            <section className="lg:col-span-3 h-full min-h-0 overflow-hidden">
              <AnalyticsPanel
                agents={agentsRef.current}
                stats={stats}
                params={params}
                timeSeries={timeSeries}
              />
            </section>
          </main>
        )}
      </div>

      {/* Equations and Parameter Mapping Modal */}
      <EquationsModal
        isOpen={isEquationsOpen}
        onClose={() => setIsEquationsOpen(false)}
        params={params}
      />

      {/* Scenario Manager Modal */}
      <ScenarioManagerModal
        isOpen={isScenarioModalOpen}
        onClose={() => setIsScenarioModalOpen(false)}
        currentParams={params}
        scenarios={scenarios}
        activeScenarioId={activeScenarioId}
        onSelectScenario={handleSelectScenario}
        onSaveScenario={handleSaveScenario}
        onDeleteScenario={handleDeleteScenario}
        onImportScenario={handleImportScenario}
      />

      {/* Explainer Modal */}
      <ExplainerModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
      />
    </div>
  );
}
