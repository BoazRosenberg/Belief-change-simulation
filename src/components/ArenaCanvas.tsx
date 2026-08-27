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
  const [showEquationHUD, setShowEquationHUD] = useState(false);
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

    // Clean modern light arena background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
    ctx.lineWidth = 1;
    const gridSize = 40;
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
          ctx.strokeStyle = `rgba(99, 102, 241, 0.8)`;
          ctx.lineWidth = 2.0;
        } else {
          const beliefDiff = Math.abs(a.belief - b.belief);
          if (beliefDiff < 0.25) {
            ctx.strokeStyle = `rgba(99, 102, 241, ${0.15 * (link.weight || 1)})`;
          } else {
            ctx.strokeStyle = `rgba(239, 68, 68, ${0.12 * (link.weight || 1)})`;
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
          ctx.strokeStyle = getBeliefCss(a.belief, 0.25);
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
      ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.8)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Pulse ring around selected agent
      ctx.beginPath();
      ctx.arc(selectedAgent.x, selectedAgent.y, selectedAgent.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 4. Draw All Social Radii if toggle on
    if (viewOptions.showRadii && !selectedAgent) {
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.05)';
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
        fillColor = getBeliefCss(a.belief);
      } else if (viewOptions.colorMode === 'estimate') {
        fillColor = getBeliefCss(a.estimate);
      } else if (viewOptions.colorMode === 'disagreement') {
        const err = Math.abs(a.belief - params.E_mean);
        fillColor = getBeliefCss(1 - err);
      } else {
        fillColor = getMotivationCss(a.tau);
      }

      // Draw agent body
      ctx.beginPath();
      ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      // Outer border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Motivation parameter τ ring
      if (viewOptions.showTauRings) {
        ctx.beginPath();
        ctx.arc(a.x, a.y, r + 2.4, 0, Math.PI * 2);
        const tauColor = getMotivationCss(a.tau, 0.9);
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
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.6)';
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
      className="relative w-full h-full min-h-[420px] bg-white rounded-xl overflow-hidden border border-slate-200 shadow-sm flex flex-col"
    >
      {/* Top Overlay Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Tool Selectors */}
        <div className="flex items-center gap-1 bg-white/95 backdrop-blur-md p-1 rounded-xl border border-slate-200 pointer-events-auto shadow-sm">
          <button
            id="tool-inspect-btn"
            onClick={() => setActiveTool('inspect')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTool === 'inspect'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Inspect & Drag Agents"
          >
            <MousePointer className="w-3.5 h-3.5" />
            <span>Select &amp; Inspect</span>
          </button>

          <button
            id="tool-add-btn"
            onClick={() => setActiveTool('add')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTool === 'add'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Click Arena to Add New Agent"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Agent</span>
          </button>

          <button
            id="tool-burst-btn"
            onClick={() => setActiveTool('burst')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTool === 'burst'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
            title="Click Arena to Scatter Nearby Cluster"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Stir Pulse</span>
          </button>
        </div>

        {/* Live Visual Legend */}
        <div className="flex flex-wrap items-center gap-3 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 pointer-events-auto shadow-sm text-xs">
          {/* Belief Scale */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-600 font-semibold">Belief (Body):</span>
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" title="0.0"></span>
            <span className="text-red-600 font-bold font-mono text-[11px]">0</span>
            <div 
              className="w-16 h-2 rounded border border-slate-300" 
              style={{ background: 'linear-gradient(to right, #ef4444, #818cf8, #06b6d4)' }}
              title="Continuous 0 -> 0.5 -> 1"
            />
            <span className="text-cyan-600 font-bold font-mono text-[11px]">1</span>
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" title="1.0"></span>
          </div>

          <div className="h-3 w-px bg-slate-200 hidden sm:block"></div>

          {/* Motivation Scale */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-600 font-semibold">Motivation τ:</span>
            <span className="text-rose-600 font-bold font-mono text-[11px]">0</span>
            <div 
              className="w-16 h-2 rounded border border-slate-300" 
              style={{ background: 'linear-gradient(to right, #e11d48, #475569)' }}
              title="0.0 (Biased Red) -> 0.5 (Unbiased Slate)"
            />
            <span className="text-slate-700 font-bold font-mono text-[11px]">0.5</span>
          </div>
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

      {/* Floating Status Notification if Paused */}
      {isPaused && (
        <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[1px] flex items-center justify-center pointer-events-none z-20">
          <div className="bg-white border border-slate-200 text-slate-800 px-4 py-2 rounded-xl text-sm font-semibold tracking-wide shadow-lg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
            Simulation Paused — Click Run or Step to continue
          </div>
        </div>
      )}
    </div>
  );
};
