import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Agent, SimulationParameters, ViewOptions } from '../types';
import { MousePointer, Plus, Sparkles, Sliders, Calculator, ChevronUp, ChevronDown, BookOpen } from 'lucide-react';
import { getBeliefRgb, getBeliefCss, getMotivationRgb, getMotivationCss } from '../utils/colors';

interface ArenaCanvasProps {
  agents: Agent[];
  params: SimulationParameters;
  viewOptions: ViewOptions;
  selectedAgentId: number | null;
  onSelectAgent: (id: number | null) => void;
  onAddAgent: (x: number, y: number, tau?: number, isStubborn?: boolean) => void;
  onManualPerturb: (x: number, y: number) => void;
  influenceLinks: { from: number; to: number; weight: number }[];
  isPaused: boolean;
  onTogglePause: () => void;
  onOpenEquations?: () => void;
}

export const ArenaCanvas: React.FC<ArenaCanvasProps> = ({
  agents,
  params,
  viewOptions,
  selectedAgentId,
  onSelectAgent,
  onAddAgent,
  onManualPerturb,
  influenceLinks,
  isPaused,
  onTogglePause,
  onOpenEquations,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [activeTool, setActiveTool] = useState<'inspect' | 'add' | 'burst'>('inspect');
  const [isDraggingAgent, setIsDraggingAgent] = useState(false);
  const [showEquationHUD, setShowEquationHUD] = useState(true);
  const draggedAgentIndexRef = useRef<number | null>(null);

  // Resize canvas to match container with devicePixelRatio
  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, []);

  // Main Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Deep modern dark arena background
    ctx.fillStyle = '#09090c';
    ctx.fillRect(0, 0, w, h);

    // Coordinate grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 1;
    const gridSize = 50;
    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(1, 1, w - 2, h - 2);

    const selectedAgent = selectedAgentId !== null ? agents.find(a => a.id === selectedAgentId) : null;

    // 1. Draw Homogeneous Social Links (if enabled)
    if (viewOptions.showLinks && influenceLinks.length > 0) {
      ctx.lineWidth = 1;
      for (let i = 0; i < influenceLinks.length; i++) {
        const link = influenceLinks[i];
        const a = agents[link.from];
        const b = agents[link.to];
        if (!a || !b) continue;

        const isSelectedLink = selectedAgent && (a.id === selectedAgent.id || b.id === selectedAgent.id);
        
        if (isSelectedLink) {
          ctx.strokeStyle = `rgba(168, 85, 247, 0.8)`;
          ctx.lineWidth = 2.0;
        } else {
          const beliefDiff = Math.abs(a.belief - b.belief);
          if (beliefDiff < 0.25) {
            ctx.strokeStyle = `rgba(168, 85, 247, ${0.12 * (link.weight || 1)})`;
          } else {
            ctx.strokeStyle = `rgba(239, 68, 68, ${0.10 * (link.weight || 1)})`;
          }
          ctx.lineWidth = 0.8;
        }

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // 2. Draw Trails (if enabled)
    if (viewOptions.showTrails) {
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (a.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(a.trail[0].x, a.trail[0].y);
          for (let t = 1; t < a.trail.length; t++) {
            ctx.lineTo(a.trail[t].x, a.trail[t].y);
          }
          ctx.strokeStyle = getBeliefCss(a.belief, 0.2);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

    // 3. Draw Selected Agent Homogeneous Social Radius
    if (selectedAgent) {
      // Social Radius Circle S_radius (strictly social reach)
      ctx.beginPath();
      ctx.arc(selectedAgent.x, selectedAgent.y, params.S_radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Pulse ring around selected agent
      ctx.beginPath();
      ctx.arc(selectedAgent.x, selectedAgent.y, selectedAgent.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 4. Draw All Social Radii if toggle on
    if (viewOptions.showRadii && !selectedAgent) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.04)';
      ctx.lineWidth = 0.8;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        ctx.beginPath();
        ctx.arc(a.x, a.y, params.S_radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 5. Draw Agents
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      const r = a.radius;

      // Color mode
      let fillColor = '#ef4444';
      if (viewOptions.colorMode === 'belief') {
        // Continuous Red (0) -> Purple (0.5) -> Blue (1)
        fillColor = getBeliefCss(a.belief);
      } else if (viewOptions.colorMode === 'estimate') {
        fillColor = getBeliefCss(a.estimate);
      } else if (viewOptions.colorMode === 'disagreement') {
        const err = Math.abs(a.belief - params.E_mean);
        fillColor = getBeliefCss(1 - err);
      } else {
        // Motivation color: 0 = Red, 0.5 = Gray, 1 = Blue
        fillColor = getMotivationCss(a.tau);
      }

      // Draw agent body
      ctx.beginPath();
      ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      // Outer border
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Motivation parameter τ ring
      // Continuous Red (0) -> Gray (0.5) -> Blue (1)
      if (viewOptions.showTauRings) {
        ctx.beginPath();
        ctx.arc(a.x, a.y, r + 2.4, 0, Math.PI * 2);
        
        const tauColor = getMotivationCss(a.tau, 0.85);
        ctx.strokeStyle = tauColor;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Stubborn marker
      if (a.isStubborn) {
        ctx.beginPath();
        ctx.arc(a.x, a.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      // Velocity vectors
      if (viewOptions.showVectors) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x + a.vx * 6, a.y + a.vy * 6);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [agents, params, viewOptions, selectedAgentId, influenceLinks]);

  // Handle Canvas Mouse Interactions
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (activeTool === 'inspect') {
      let clickedAgentId: number | null = null;
      let minDistance = 18;

      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        const dist = Math.hypot(a.x - x, a.y - y);
        if (dist < minDistance) {
          minDistance = dist;
          clickedAgentId = a.id;
          draggedAgentIndexRef.current = i;
        }
      }

      onSelectAgent(clickedAgentId);
      if (clickedAgentId !== null) {
        setIsDraggingAgent(true);
      }
    } else if (activeTool === 'add') {
      onAddAgent(x, y);
    } else if (activeTool === 'burst') {
      onManualPerturb(x, y);
    }
  }, [activeTool, agents, onSelectAgent, onAddAgent, onManualPerturb]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingAgent || draggedAgentIndexRef.current === null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const agent = agents[draggedAgentIndexRef.current];
    if (agent) {
      agent.x = x;
      agent.y = y;
      agent.vx = 0;
      agent.vy = 0;
    }
  }, [isDraggingAgent, agents]);

  const handleMouseUp = useCallback(() => {
    setIsDraggingAgent(false);
    draggedAgentIndexRef.current = null;
  }, []);

  return (
    <div 
      id="arena-canvas-container" 
      ref={containerRef} 
      className="relative w-full h-full min-h-[420px] bg-[#09090c] rounded-xl overflow-hidden border border-zinc-800/80 shadow-2xl flex flex-col"
    >
      {/* Top Overlay Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Tool Selectors */}
        <div className="flex items-center gap-1 bg-[#121216]/90 backdrop-blur-md p-1 rounded-lg border border-zinc-800 pointer-events-auto shadow-xl">
          <button
            id="tool-inspect-btn"
            onClick={() => setActiveTool('inspect')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTool === 'inspect'
                ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-sm'
                : 'text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80'
            }`}
            title="Inspect & Drag Agents"
          >
            <MousePointer className="w-3.5 h-3.5" />
            <span>Select & Inspect</span>
          </button>

          <button
            id="tool-add-btn"
            onClick={() => setActiveTool('add')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTool === 'add'
                ? 'bg-zinc-100 text-zinc-950 font-semibold shadow-sm'
                : 'text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80'
            }`}
            title="Click Arena to Add New Agent"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Agent</span>
          </button>

          <button
            id="tool-burst-btn"
            onClick={() => setActiveTool('burst')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTool === 'burst'
                ? 'bg-amber-500 text-zinc-950 font-semibold shadow-sm'
                : 'text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/80'
            }`}
            title="Click Arena to Scatter & Stir Nearby Cluster"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Stir Pulse</span>
          </button>
        </div>

        {/* Live Visual Legend */}
        <div className="flex flex-wrap items-center gap-3 bg-[#121216]/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-zinc-800 pointer-events-auto shadow-xl text-xs">
          {/* Belief Scale */}
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-400 font-medium">Belief (Body):</span>
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" title="0.0 (Red)"></span>
            <span className="text-red-400 text-[10px] font-mono">0</span>
            <div 
              className="w-16 h-2 rounded border border-zinc-700" 
              style={{ background: 'linear-gradient(to right, #ef4444, #a855f7, #3b82f6)' }}
              title="Continuous Red -> Purple -> Blue"
            />
            <span className="text-blue-400 text-[10px] font-mono">1</span>
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" title="1.0 (Blue)"></span>
          </div>

          <div className="h-3 w-px bg-zinc-800 hidden sm:block"></div>

          {/* Motivation Scale */}
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-400 font-medium">Motivation τ (Ring):</span>
            <span className="text-red-400 text-[10px] font-mono">0 (Red)</span>
            <div 
              className="w-16 h-2 rounded border border-zinc-700" 
              style={{ background: 'linear-gradient(to right, #ef4444, #9ca3af, #3b82f6)' }}
              title="Continuous Red -> Gray -> Blue"
            />
            <span className="text-blue-400 text-[10px] font-mono">1 (Blue)</span>
          </div>

          {onOpenEquations && (
            <button
              onClick={onOpenEquations}
              className="ml-auto flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 bg-indigo-950/60 hover:bg-indigo-900/80 text-indigo-300 rounded border border-indigo-500/30 transition-colors"
            >
              <Calculator className="w-3 h-3 text-indigo-400" />
              <span>Equations</span>
            </button>
          )}
        </div>
      </div>

      {/* Main HTML5 Canvas */}
      <canvas
        id="arena-simulation-canvas"
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        className={`w-full h-full flex-1 touch-none ${
          activeTool === 'inspect' ? (isDraggingAgent ? 'cursor-grabbing' : 'cursor-default') : 'cursor-crosshair'
        }`}
      />

      {/* On-Screen Color-Coded Equation Strip */}
      <div className="bg-[#101014]/95 border-t border-zinc-800/90 px-3 py-2 text-xs font-mono select-text z-10 flex flex-col gap-1.5 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-3.5 h-3.5 text-indigo-400" />
            <span className="font-bold text-zinc-200">Live Mathematical Equations & Notation:</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEquationHUD(!showEquationHUD)}
              className="text-[10px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1"
            >
              <span>{showEquationHUD ? 'Collapse' : 'Expand'}</span>
              {showEquationHUD ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            </button>
            {onOpenEquations && (
              <button
                onClick={onOpenEquations}
                className="text-[10px] text-indigo-400 hover:text-indigo-300 underline font-sans"
              >
                Detailed Reference ↗
              </button>
            )}
          </div>
        </div>

        {showEquationHUD && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 text-[11px] leading-relaxed">
            {/* Equation 1: Belief Integration */}
            <div className="p-2 rounded bg-[#0b0b0e] border border-zinc-800 space-y-1">
              <div className="text-zinc-400 font-bold flex items-center justify-between">
                <span>1. Belief Update ODE:</span>
                <span className="text-[9px] px-1 bg-zinc-800 rounded text-zinc-300">Continuous</span>
              </div>
              <div className="text-zinc-100 font-bold">
                dB<sub>i</sub>/dt = <span className="text-sky-400">B_social · (B̄<sub>i</sub><sup>social</sup> - B<sub>i</sub>)</span> + <span className="text-indigo-400">B_estimate · (Q<sub>i</sub> - B<sub>i</sub>)</span>
              </div>
              <div className="text-[10px] text-zinc-400 font-sans">
                Active: <span className="text-sky-300 font-mono">{params.B_social.toFixed(2)}</span> · ΔB<sub>soc</sub> + <span className="text-indigo-300 font-mono">{params.B_estimate.toFixed(2)}</span> · ΔB<sub>est</sub>
              </div>
            </div>

            {/* Equation 2: Asymmetric RL */}
            <div className="p-2 rounded bg-[#0b0b0e] border border-zinc-800 space-y-1">
              <div className="text-zinc-400 font-bold flex items-center justify-between">
                <span>2. Asymmetric RL:</span>
                <span className="text-[9px] px-1 bg-amber-950/60 border border-amber-500/30 rounded text-amber-300">τ ~ Beta</span>
              </div>
              <div className="text-zinc-100">
                Q<sub>i</sub>(t+1) = Q<sub>i</sub> + <span className="text-amber-400 font-bold">α<sub>eff</sub>(τ<sub>i</sub>)</span> · (e<sub>i,t</sub> - Q<sub>i</sub>)
              </div>
              <div className="text-[10px] text-zinc-400 font-sans">
                α<sub>eff</sub> = 2τ if δ &gt; 0, else 2(1-τ). Obs e ~ Beta(μ<sub>E,i</sub>, {params.E_ambiguity.toFixed(2)})
              </div>
            </div>

            {/* Equation 3: Social Reach & Motivation */}
            <div className="p-2 rounded bg-[#0b0b0e] border border-zinc-800 space-y-1">
              <div className="text-zinc-400 font-bold flex items-center justify-between">
                <span>3. Social Reach & S_mot:</span>
                <span className="text-[9px] px-1 bg-sky-950/60 border border-sky-500/30 rounded text-sky-300">S_rad={params.S_radius}px</span>
              </div>
              <div className="text-zinc-100">
                w<sub>j</sub> = max(0, 1 - <span className="text-sky-400 font-bold">S_mot</span> · 2|τ<sub>j</sub> - 0.5|)
              </div>
              <div className="text-[10px] text-zinc-400 font-sans">
                B̄<sub>i</sub><sup>social</sup> is peer consensus within S_radius. S_rad doesn't affect movement.
              </div>
            </div>

            {/* Equation 4: Geographic Movement */}
            <div className="p-2 rounded bg-[#0b0b0e] border border-zinc-800 space-y-1">
              <div className="text-zinc-400 font-bold flex items-center justify-between">
                <span>4. Regional Movement:</span>
                <span className="text-[9px] px-1 bg-purple-950/60 border border-purple-500/30 rounded text-purple-300">G_reg={Math.round(params.G_region_size || 110)}px</span>
              </div>
              <div className="text-zinc-100">
                F⃗ = <span className="text-purple-400 font-bold">G_rand · F⃗<sub>walk</sub></span> + <span className="text-fuchsia-400 font-bold">G_homo · F⃗<sub>region</sub></span>
              </div>
              <div className="text-[10px] text-zinc-400 font-sans">
                Attracted to matching regional mean beliefs over G_region_size. S_radius has 0 effect on movement.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Status Notification if Paused */}
      {isPaused && (
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center pointer-events-none z-20">
          <div className="bg-[#121216]/95 border border-zinc-700 text-zinc-200 px-4 py-2 rounded-xl text-sm font-medium tracking-wide shadow-2xl flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
            Simulation Paused — Adjust parameters or click Resume
          </div>
        </div>
      )}
    </div>
  );
};

