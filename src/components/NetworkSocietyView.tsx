import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  NetworkAgent, 
  NetworkEdge, 
  NetworkSocietyConfig, 
  NetworkTopologyType, 
  DegreeDistributionType, 
  TauConfigMode,
  NetworkLayoutType
} from '../types';
import { 
  createNetworkAgents, 
  generateNetworkTopology, 
  stepNetworkSimulation,
  calculateAsymmetricAlpha,
  clamp
} from '../simulation/physics';
import { 
  Play, 
  Pause, 
  StepForward, 
  RotateCcw, 
  Network, 
  Users, 
  Sliders, 
  Activity, 
  Plus, 
  Minus, 
  Filter,
  Brain,
  ChevronDown,
  ChevronUp,
  Grid,
  Circle,
  Share2,
  Trash2,
  RefreshCw,
  Sparkles,
  Zap,
  Move,
  Calculator
} from 'lucide-react';

const DEFAULT_CONFIG: NetworkSocietyConfig = {
  agentCount: 8,
  topologyType: 'parametric',
  avgDegree: 3,
  degreeDistribution: 'random',
  edges: [],
  layoutType: 'force_directed', // Connection-based layout by default

  // Shared cognitive parameters (Identical to Individual Agent)
  E_mean: 0.75,
  E_ambiguity: 0.20,
  E_mean_variance: 0.00, // variance in mean between individuals (0 = identical)
  B_social_weight: 0.50, // 0 = only estimate, 1 = only social
  B_update_speed: 0.50,  // general speed of belief update
  learningRate: 0.22,
  speed: 1.0,

  // Hyperparameters for Motivation (τ) - the ONLY difference between agents
  tauConfigMode: 'baseline_outliers',
  baselineTau: 0.00, // Unbiased
  outlierCount: 2,
  outlierTau: 1.00,  // Strongly biased to 0
  M_mean: 0.25,
  M_dispersion: 0.30,
  M_unbiased_autonomy: 0.00, // 0 = standard relative weight, 1 = unbiased rely purely on estimates
  S_motivation: 0.50, // Overweighting of unbiased agents in social norm
  customTaus: [],
};

interface NetworkSocietyViewProps {
  onOpenEquations: () => void;
}

interface NodePhysics {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isDragging?: boolean;
}

export const NetworkSocietyView: React.FC<NetworkSocietyViewProps> = ({ onOpenEquations }) => {
  const [collapsedWindows, setCollapsedWindows] = useState<Record<string, boolean>>({
    topology: false,
    evidence: false,
    motivation: false,
    social: false,
    beliefs: false,
  });

  const toggleWindow = (key: string) => {
    setCollapsedWindows(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const [config, setConfig] = useState<NetworkSocietyConfig>(() => {
    const initialEdges = generateNetworkTopology(
      DEFAULT_CONFIG.agentCount,
      DEFAULT_CONFIG.topologyType,
      DEFAULT_CONFIG.avgDegree,
      DEFAULT_CONFIG.degreeDistribution
    );
    return { ...DEFAULT_CONFIG, edges: initialEdges };
  });

  const [agents, setAgents] = useState<NetworkAgent[]>(() => createNetworkAgents(config));
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const [connectingSourceId, setConnectingSourceId] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [consensusNorm, setConsensusNorm] = useState<number>(0.5);
  const [showMatrixModal, setShowMatrixModal] = useState<boolean>(false);
  const [hoveredMatrixCell, setHoveredMatrixCell] = useState<{ r: number; c: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const tickAccRef = useRef<number>(0);
  const nodePhysicsRef = useRef<NodePhysics[]>([]);
  const draggingNodeIdRef = useRef<number | null>(null);

  // Helper to update config
  const updateConfig = <K extends keyof NetworkSocietyConfig>(key: K, value: NetworkSocietyConfig[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  // Re-generate topology from parameters
  const rebuildTopology = useCallback((cfg: NetworkSocietyConfig) => {
    const edges = generateNetworkTopology(
      cfg.agentCount,
      cfg.topologyType,
      cfg.avgDegree,
      cfg.degreeDistribution
    );
    setConfig(prev => ({ ...prev, edges }));
  }, []);

  // Initialize node physics positions
  const initNodePhysics = useCallback((count: number, width = 700, height = 450) => {
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.36;
    const newPhysics: NodePhysics[] = [];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      // Add slight jitter for force-directed initial distribution
      const jitterX = (Math.random() - 0.5) * 20;
      const jitterY = (Math.random() - 0.5) * 20;
      newPhysics.push({
        x: cx + Math.cos(angle) * radius + jitterX,
        y: cy + Math.sin(angle) * radius + jitterY,
        vx: 0,
        vy: 0,
        isDragging: false,
      });
    }
    nodePhysicsRef.current = newPhysics;
  }, []);

  // Initialize physics positions on mount or agent count change
  useEffect(() => {
    if (nodePhysicsRef.current.length !== config.agentCount) {
      initNodePhysics(config.agentCount);
    }
  }, [config.agentCount, initNodePhysics]);

  // Re-initialize population
  const resetPopulation = useCallback(() => {
    const newAgents = createNetworkAgents(config);
    setAgents(newAgents);
    setSelectedAgentId(null);
    setConnectingSourceId(null);
    initNodePhysics(config.agentCount);
  }, [config, initNodePhysics]);

  // Handle agent count change
  const handleAgentCountChange = (newCount: number) => {
    const clampedCount = clamp(newCount, 2, 20);
    const newEdges = generateNetworkTopology(
      clampedCount,
      config.topologyType,
      Math.min(config.avgDegree, clampedCount - 1),
      config.degreeDistribution
    );
    const updatedCfg: NetworkSocietyConfig = {
      ...config,
      agentCount: clampedCount,
      avgDegree: Math.min(config.avgDegree, clampedCount - 1),
      edges: newEdges,
    };
    setConfig(updatedCfg);
    setAgents(createNetworkAgents(updatedCfg));
    initNodePhysics(clampedCount);
    if (selectedAgentId !== null && selectedAgentId >= clampedCount) {
      setSelectedAgentId(null);
    }
  };

  // Toggle edge between node u and v (preserves current topology and switches to custom)
  const handleToggleEdge = (u: number, v: number) => {
    if (u === v) return;
    const min = Math.min(u, v);
    const max = Math.max(u, v);
    setConfig(prev => {
      const existing = prev.edges.some(e => Math.min(e.source, e.target) === min && Math.max(e.source, e.target) === max);
      let updatedEdges: NetworkEdge[];
      if (existing) {
        updatedEdges = prev.edges.filter(e => !(Math.min(e.source, e.target) === min && Math.max(e.source, e.target) === max));
      } else {
        updatedEdges = [...prev.edges, { source: min, target: max }];
      }
      return { ...prev, edges: updatedEdges, topologyType: 'custom' };
    });
  };

  // Quick matrix actions
  const setAllEdges = () => {
    const n = config.agentCount;
    const fullEdges: NetworkEdge[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        fullEdges.push({ source: i, target: j });
      }
    }
    setConfig(prev => ({ ...prev, edges: fullEdges, topologyType: 'custom' }));
  };

  const clearAllEdges = () => {
    setConfig(prev => ({ ...prev, edges: [], topologyType: 'custom' }));
  };

  const invertEdges = () => {
    const n = config.agentCount;
    const currentSet = new Set(config.edges.map(e => `${Math.min(e.source, e.target)}-${Math.max(e.source, e.target)}`));
    const inverted: NetworkEdge[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const key = `${i}-${j}`;
        if (!currentSet.has(key)) {
          inverted.push({ source: i, target: j });
        }
      }
    }
    setConfig(prev => ({ ...prev, edges: inverted, topologyType: 'custom' }));
  };

  const setRingTopology = () => {
    const n = config.agentCount;
    const ringEdges: NetworkEdge[] = [];
    for (let i = 0; i < n; i++) {
      ringEdges.push({ source: i, target: (i + 1) % n });
    }
    setConfig(prev => ({ ...prev, edges: ringEdges, topologyType: 'custom' }));
  };

  const setHubTopology = () => {
    const n = config.agentCount;
    const hubEdges: NetworkEdge[] = [];
    for (let i = 1; i < n; i++) {
      hubEdges.push({ source: 0, target: i });
    }
    setConfig(prev => ({ ...prev, edges: hubEdges, topologyType: 'custom' }));
  };

  // Preset tau allocations
  const applyTauPreset = (preset: 'all_unbiased' | 'half_biased' | 'single_biased' | 'linear_gradient') => {
    const n = config.agentCount;
    let newTaus: number[] = [];

    if (preset === 'all_unbiased') {
      newTaus = Array(n).fill(0.00);
      const nextCfg: NetworkSocietyConfig = {
        ...config,
        tauConfigMode: 'baseline_outliers',
        baselineTau: 0.00,
        outlierCount: 0,
        outlierTau: 1.00,
        customTaus: newTaus,
      };
      setConfig(nextCfg);
      setAgents(createNetworkAgents(nextCfg));
    } else if (preset === 'single_biased') {
      newTaus = Array(n).fill(0.00);
      newTaus[0] = 1.00;
      const nextCfg: NetworkSocietyConfig = {
        ...config,
        tauConfigMode: 'baseline_outliers',
        baselineTau: 0.00,
        outlierCount: 1,
        outlierTau: 1.00,
        customTaus: newTaus,
      };
      setConfig(nextCfg);
      setAgents(createNetworkAgents(nextCfg));
    } else if (preset === 'half_biased') {
      const half = Math.floor(n / 2);
      newTaus = Array(n).fill(0.00).map((_, i) => (i < half ? 1.00 : 0.00));
      const nextCfg: NetworkSocietyConfig = {
        ...config,
        tauConfigMode: 'baseline_outliers',
        baselineTau: 0.00,
        outlierCount: half,
        outlierTau: 1.00,
        customTaus: newTaus,
      };
      setConfig(nextCfg);
      setAgents(createNetworkAgents(nextCfg));
    } else if (preset === 'linear_gradient') {
      newTaus = Array.from({ length: n }, (_, i) => i / Math.max(1, n - 1));
      const nextCfg: NetworkSocietyConfig = {
        ...config,
        tauConfigMode: 'custom',
        customTaus: newTaus,
      };
      setConfig(nextCfg);
      setAgents(createNetworkAgents(nextCfg));
    }
  };

  // Step 1 iteration manually
  const handleStep = useCallback(() => {
    const result = stepNetworkSimulation(agents, config.edges, config, 0.05);
    setAgents([...result.agents]);
    setConsensusNorm(result.consensusNorm);
  }, [agents, config]);

  // Main animation and physics layout loop
  useEffect(() => {
    let running = true;

    const loop = (time: number) => {
      if (!running) return;
      const dt = Math.min((time - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = time;

      // 1. Simulation belief updates
      if (!isPaused) {
        tickAccRef.current += dt * config.speed;
        if (tickAccRef.current >= 0.04) {
          tickAccRef.current = 0;
          setAgents(prev => {
            const result = stepNetworkSimulation(prev, config.edges, config, 0.04);
            setConsensusNorm(result.consensusNorm);
            return [...result.agents];
          });
        }
      }

      // 2. Physics layout update for Connection-Based (Force-Directed) mode
      updateForceDirectedPhysics();

      // 3. Render Canvas
      drawNetwork();
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      running = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isPaused, config, selectedAgentId, connectingSourceId]);

  // Connection-Based (Force-Directed) Simulation Step
  const updateForceDirectedPhysics = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width;
    const height = canvas.height;
    const cx = width / 2;
    const cy = height / 2;

    const n = agents.length;
    const nodes = nodePhysicsRef.current;
    if (nodes.length !== n) return;

    if (config.layoutType === 'circular') {
      // Smoothly interpolate nodes toward their fixed circular targets
      const radius = Math.min(width, height) * 0.38;
      for (let i = 0; i < n; i++) {
        if (nodes[i].isDragging) continue;
        const targetAngle = (i / n) * Math.PI * 2 - Math.PI / 2;
        const tx = cx + Math.cos(targetAngle) * radius;
        const ty = cy + Math.sin(targetAngle) * radius;
        nodes[i].x += (tx - nodes[i].x) * 0.15;
        nodes[i].y += (ty - nodes[i].y) * 0.15;
        nodes[i].vx = 0;
        nodes[i].vy = 0;
      }
      return;
    }

    // Force-directed layout physics
    const kRepel = 7000;
    const kSpring = 0.035;
    const naturalLength = n <= 6 ? 130 : n <= 12 ? 100 : 75;
    const kGravity = 0.012;
    const damping = 0.82;

    // A. Node-Node Repulsion (Coulomb)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const distSq = dx * dx + dy * dy + 100; // soft min distance
        const dist = Math.sqrt(distSq);
        const force = kRepel / distSq;

        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        if (!nodes[i].isDragging) {
          nodes[i].vx -= fx;
          nodes[i].vy -= fy;
        }
        if (!nodes[j].isDragging) {
          nodes[j].vx += fx;
          nodes[j].vy += fy;
        }
      }
    }

    // B. Edge Attraction (Hooke Springs)
    const edges = config.edges;
    for (let e = 0; e < edges.length; e++) {
      const { source, target } = edges[e];
      if (source >= n || target >= n) continue;

      const dx = nodes[target].x - nodes[source].x;
      const dy = nodes[target].y - nodes[source].y;
      const dist = Math.sqrt(dx * dx + dy * dy) + 0.01;
      const displacement = dist - naturalLength;
      const force = displacement * kSpring;

      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      if (!nodes[source].isDragging) {
        nodes[source].vx += fx;
        nodes[source].vy += fy;
      }
      if (!nodes[target].isDragging) {
        nodes[target].vx -= fx;
        nodes[target].vy -= fy;
      }
    }

    // C. Center Gravitational Anchor & Boundary Box
    const pad = 35;
    for (let i = 0; i < n; i++) {
      if (nodes[i].isDragging) continue;

      // Pull toward canvas center
      nodes[i].vx += (cx - nodes[i].x) * kGravity;
      nodes[i].vy += (cy - nodes[i].y) * kGravity;

      // Apply damping
      nodes[i].vx *= damping;
      nodes[i].vy *= damping;

      // Cap speed
      const speed = Math.hypot(nodes[i].vx, nodes[i].vy);
      if (speed > 8) {
        nodes[i].vx = (nodes[i].vx / speed) * 8;
        nodes[i].vy = (nodes[i].vy / speed) * 8;
      }

      // Update position
      nodes[i].x += nodes[i].vx;
      nodes[i].y += nodes[i].vy;

      // Keep within canvas bounds
      nodes[i].x = clamp(nodes[i].x, pad, width - pad);
      nodes[i].y = clamp(nodes[i].y, pad, height - pad);
    }
  };

  // Draw arrow utility
  const drawArrow = (
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    nodeRadius: number,
    color: string,
    width: number,
    arrowSize = 7
  ) => {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.hypot(dx, dy);
    if (dist <= nodeRadius * 2 + 8) return;

    const startX = fromX + (dx / dist) * (nodeRadius + 4);
    const startY = fromY + (dy / dist) * (nodeRadius + 4);
    const endX = toX - (dx / dist) * (nodeRadius + 7);
    const endY = toY - (dy / dist) * (nodeRadius + 7);

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    const angle = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - arrowSize * Math.cos(angle - Math.PI / 7),
      endY - arrowSize * Math.sin(angle - Math.PI / 7)
    );
    ctx.lineTo(
      endX - arrowSize * Math.cos(angle + Math.PI / 7),
      endY - arrowSize * Math.sin(angle + Math.PI / 7)
    );
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  // Canvas Drawing
  const drawNetwork = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Background fill
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, width, height);

    // Subtle grid background for topology orientation
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
    ctx.lineWidth = 1;
    for (let x = 40; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 40; y < height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const n = agents.length;
    const nodes = nodePhysicsRef.current;
    const nodeRadius = n <= 8 ? 22 : n <= 14 ? 18 : 15;

    // 1. Draw Network Edges with Directional Influence Arrows
    const edges = config.edges;
    for (let e = 0; e < edges.length; e++) {
      const { source, target } = edges[e];
      if (source >= n || target >= n || !nodes[source] || !nodes[target]) continue;
      const p1 = nodes[source];
      const p2 = nodes[target];

      const isConnectedToSelected = selectedAgentId === source || selectedAgentId === target;
      
      let edgeColor = 'rgba(148, 163, 184, 0.65)'; // slate-400
      let edgeWidth = 1.6;

      if (selectedAgentId !== null) {
        if (isConnectedToSelected) {
          edgeColor = '#4f46e5'; // indigo-600
          edgeWidth = 2.6;
        } else {
          edgeColor = 'rgba(203, 213, 225, 0.25)'; // dimmed
          edgeWidth = 1.0;
        }
      }

      drawArrow(ctx, p1.x, p1.y, p2.x, p2.y, nodeRadius, edgeColor, edgeWidth, isConnectedToSelected ? 9 : 7);
      drawArrow(ctx, p2.x, p2.y, p1.x, p1.y, nodeRadius, edgeColor, edgeWidth, isConnectedToSelected ? 9 : 7);
    }

    // 2. Draw Linking Guide line if linking mode active
    if (connectingSourceId !== null && connectingSourceId < n && nodes[connectingSourceId]) {
      const pSource = nodes[connectingSourceId];
      ctx.beginPath();
      ctx.arc(pSource.x, pSource.y, nodeRadius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = '#0284c7';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Draw Nodes (Outer Ring = Motivation τ, Inner Circle = Belief B)
    for (let i = 0; i < n; i++) {
      const a = agents[i];
      const pos = nodes[i];
      if (!pos) continue;

      const isSelected = selectedAgentId === i;
      const isConnectingSource = connectingSourceId === i;

      // Color mapping for Belief B in [0, 1]
      const b = clamp(a.belief, 0, 1);
      let r = 0, g = 0, bCol = 0;
      if (b < 0.5) {
        const t = b / 0.5;
        r = Math.round(225 + (120 - 225) * t);
        g = Math.round(29 + (80 - 29) * t);
        bCol = Math.round(72 + (220 - 72) * t);
      } else {
        const t = (b - 0.5) / 0.5;
        r = Math.round(120 + (2 - 120) * t);
        g = Math.round(80 + (132 - 80) * t);
        bCol = Math.round(220 + (199 - 220) * t);
      }

      // Outer Ring for Motivation τ in [0.0, 1.0] (0 = unbiased slate, 1 = biased rose)
      const tauVal = clamp(a.tau, 0, 1);
      const ringColor = tauVal < 0.25 ? '#475569' : tauVal > 0.65 ? '#e11d48' : '#d97706';

      // Selection Halo
      if (isSelected || isConnectingSource) {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, nodeRadius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = isConnectingSource ? '#0284c7' : '#4f46e5';
        ctx.lineWidth = 3.0;
        ctx.stroke();
      }

      // Motivation Ring (Outer Circle)
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, nodeRadius + 3, 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3.0;
      ctx.stroke();

      // Inner Node Body (Belief Circle)
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, nodeRadius, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${r}, ${g}, ${bCol})`;
      ctx.fill();

      // Inner text / Label
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${n <= 8 ? '11px' : n <= 14 ? '9.5px' : '8.5px'} sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`A${i + 1}`, pos.x, pos.y - (n <= 12 ? 3 : 2));

      // Inner sub-text for belief value
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.font = `${n <= 8 ? '8.5px' : '7.5px'} monospace`;
      ctx.fillText(a.belief.toFixed(2), pos.x, pos.y + (n <= 12 ? 7 : 6));

      // Sub-label for tau underneath node
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(`τ=${a.tau.toFixed(2)}`, pos.x, pos.y + nodeRadius + 13);
    }
  };

  // Canvas Mouse / Touch Handlers for Dragging & Selection
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    const n = agents.length;
    const nodes = nodePhysicsRef.current;
    const nodeRadius = n <= 8 ? 26 : 22;

    let clickedId: number | null = null;
    for (let i = 0; i < n; i++) {
      if (!nodes[i]) continue;
      const dist = Math.hypot(x - nodes[i].x, y - nodes[i].y);
      if (dist <= nodeRadius) {
        clickedId = i;
        break;
      }
    }

    if (clickedId !== null) {
      draggingNodeIdRef.current = clickedId;
      nodes[clickedId].isDragging = true;

      if (connectingSourceId !== null) {
        if (connectingSourceId !== clickedId) {
          handleToggleEdge(connectingSourceId, clickedId);
        }
        setConnectingSourceId(null);
      } else {
        setSelectedAgentId(clickedId);
      }
    } else {
      setSelectedAgentId(null);
      setConnectingSourceId(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (draggingNodeIdRef.current === null) return;
    const { x, y } = getCanvasCoords(e);
    const id = draggingNodeIdRef.current;
    const nodes = nodePhysicsRef.current;
    if (nodes[id]) {
      nodes[id].x = clamp(x, 25, (canvasRef.current?.width || 700) - 25);
      nodes[id].y = clamp(y, 25, (canvasRef.current?.height || 450) - 25);
      nodes[id].vx = 0;
      nodes[id].vy = 0;
    }
  };

  const handleMouseUp = () => {
    if (draggingNodeIdRef.current !== null) {
      const id = draggingNodeIdRef.current;
      if (nodePhysicsRef.current[id]) {
        nodePhysicsRef.current[id].isDragging = false;
      }
      draggingNodeIdRef.current = null;
    }
  };

  const selectedAgent = selectedAgentId !== null ? agents[selectedAgentId] : null;

  // Build Adjacency Matrix Lookup
  const matrixLookup: boolean[][] = Array.from({ length: config.agentCount }, () => 
    Array(config.agentCount).fill(false)
  );
  config.edges.forEach(e => {
    if (e.source < config.agentCount && e.target < config.agentCount) {
      matrixLookup[e.source][e.target] = true;
      matrixLookup[e.target][e.source] = true;
    }
  });

  return (
    <div className="flex-1 min-h-0 h-full p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-1 gap-4 overflow-y-auto font-sans bg-slate-50 text-slate-900">
      
      {/* LEFT COLUMN: Controls & Unified Parameters (4 cols) - Independently Scrollable */}
      <section className="lg:col-span-4 h-full min-h-0 max-h-full flex flex-col gap-3 overflow-y-auto pr-1.5 sm:pr-2.5 pb-20 custom-scrollbar">
        
        {/* Header Bar with Reset & Math */}
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Network Society Controls
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenEquations}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Math</span>
            </button>
            <button
              onClick={resetPopulation}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              title="Reseed / Reset Population"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 1. SOCIETY STRUCTURE & TOPOLOGY COLLAPSIBLE WINDOW */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('topology')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-indigo-50 text-indigo-600">
                <Network className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Structure &amp; Topology (N = {config.agentCount})</span>
            </div>
            {collapsedWindows.topology ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.topology && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700">Agent Population (N):</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleAgentCountChange(config.agentCount - 1)}
                    disabled={config.agentCount <= 2}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 cursor-pointer"
                    title="Decrease Count"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-mono font-bold text-indigo-700 px-2">{config.agentCount}</span>
                  <button
                    onClick={() => handleAgentCountChange(config.agentCount + 1)}
                    disabled={config.agentCount >= 20}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 cursor-pointer"
                    title="Increase Count"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Topology Type Radio Buttons */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-600">Topology Generator:</label>
                  <button
                    onClick={() => setShowMatrixModal(true)}
                    className="text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>Adjacency Matrix</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  <button
                    onClick={() => {
                      const nextCfg = { ...config, topologyType: 'fully_connected' as NetworkTopologyType };
                      setConfig(nextCfg);
                      rebuildTopology(nextCfg);
                    }}
                    className={`p-2 rounded-lg text-center font-semibold border transition-all cursor-pointer ${
                      config.topologyType === 'fully_connected'
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Full Mesh
                  </button>

                  <button
                    onClick={() => {
                      const nextCfg = { ...config, topologyType: 'parametric' as NetworkTopologyType };
                      setConfig(nextCfg);
                      rebuildTopology(nextCfg);
                    }}
                    className={`p-2 rounded-lg text-center font-semibold border transition-all cursor-pointer ${
                      config.topologyType === 'parametric'
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Parametric
                  </button>

                  <button
                    onClick={() => updateConfig('topologyType', 'custom')}
                    className={`p-2 rounded-lg text-center font-semibold border transition-all cursor-pointer ${
                      config.topologyType === 'custom'
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Custom ({config.edges.length})
                  </button>
                </div>
              </div>

              {/* Parametric Controls */}
              {config.topologyType === 'parametric' && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex justify-between items-baseline">
                    <span className="text-slate-700 font-medium">Avg Degree per Agent:</span>
                    <span className="text-indigo-700 font-bold font-mono">{config.avgDegree}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max={Math.max(1, config.agentCount - 1)}
                    step="1"
                    value={config.avgDegree}
                    onChange={e => {
                      const d = parseInt(e.target.value, 10);
                      const nextCfg = { ...config, avgDegree: d };
                      setConfig(nextCfg);
                      rebuildTopology(nextCfg);
                    }}
                    className="w-full cursor-pointer py-1"
                  />
                </div>
              )}

              {/* Custom Matrix Quick Links Bar */}
              {config.topologyType === 'custom' && (
                <div className="p-2.5 rounded-lg bg-indigo-50/50 border border-indigo-100 flex items-center justify-between text-xs">
                  <span className="text-indigo-800 font-medium">
                    Editing custom network ({config.edges.length} edges)
                  </span>
                  <button
                    onClick={() => setShowMatrixModal(true)}
                    className="px-2 py-1 bg-white hover:bg-slate-50 text-indigo-700 border border-indigo-200 rounded font-semibold text-[11px] shadow-sm cursor-pointer"
                  >
                    Edit Grid
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 2. EVIDENCE COLLAPSIBLE WINDOW (Mean, Ambiguity, Learning Rate, Smoothing, Variance in Mean) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('evidence')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-emerald-50 text-emerald-600">
                <Brain className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Evidence</span>
            </div>
            {collapsedWindows.evidence ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.evidence && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              {/* Evidence Mean */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">True Evidence Mean <span className="font-mono text-emerald-800 text-[11px] font-bold">(μ_E)</span>:</span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">{config.E_mean.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={config.E_mean}
                  onChange={e => {
                    const em = parseFloat(e.target.value);
                    const nextCfg = { ...config, E_mean: em };
                    setConfig(nextCfg);
                    setAgents(createNetworkAgents(nextCfg));
                  }}
                  className="w-full cursor-pointer py-1"
                />
              </div>

              {/* Variance in Mean between Individuals */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Variance in Mean Between Individuals <span className="font-mono text-emerald-800 text-[11px] font-bold">(σ_μ_E)</span>:</span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    {(config.E_mean_variance || 0).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="0.90"
                  step="0.05"
                  value={config.E_mean_variance || 0}
                  onChange={e => {
                    const emv = parseFloat(e.target.value);
                    const nextCfg = { ...config, E_mean_variance: emv };
                    setConfig(nextCfg);
                    setAgents(createNetworkAgents(nextCfg));
                  }}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.00 (Identical means)</span>
                  <span>0.90 (High subject variance)</span>
                </div>
              </div>

              {/* Evidence Ambiguity */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Evidence Noise / Ambiguity <span className="font-mono text-teal-800 text-[11px] font-bold">(σ_E)</span>:</span>
                  <span className="font-mono font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">{config.E_ambiguity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="0.90"
                  step="0.02"
                  value={config.E_ambiguity}
                  onChange={e => {
                    const ea = parseFloat(e.target.value);
                    const nextCfg = { ...config, E_ambiguity: ea };
                    setConfig(nextCfg);
                    setAgents(createNetworkAgents(nextCfg));
                  }}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.00 (Deterministic)</span>
                  <span>0.90 (High Noise)</span>
                </div>
              </div>

              {/* Base Learning Rate */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Base Learning Rate <span className="font-mono text-slate-800 text-[11px] font-bold">(α₀)</span>:</span>
                  <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {config.learningRate.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.60"
                  step="0.01"
                  value={config.learningRate}
                  onChange={e => {
                    const lr = parseFloat(e.target.value);
                    const nextCfg = { ...config, learningRate: lr };
                    setConfig(nextCfg);
                    setAgents(createNetworkAgents(nextCfg));
                  }}
                  className="w-full cursor-pointer py-1"
                />
              </div>

              {/* Smoothing / Simulation Speed */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Smoothing / Speed <span className="font-mono text-slate-800 text-[11px] font-bold">(Speed)</span>:</span>
                  <span className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {config.speed.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  value={config.speed}
                  onChange={e => updateConfig('speed', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
              </div>
            </div>
          )}
        </div>

        {/* 3. MOTIVATION COLLAPSIBLE WINDOW (Tau / Distribution / Outliers) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('motivation')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-rose-50 text-rose-600">
                <Users className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Motivation</span>
            </div>
            {collapsedWindows.motivation ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.motivation && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              {/* Mode Selector */}
              <div className="grid grid-cols-3 gap-1 text-[11px] font-semibold">
                <button
                  onClick={() => updateConfig('tauConfigMode', 'baseline_outliers')}
                  className={`p-1.5 rounded border text-center transition-all cursor-pointer ${
                    config.tauConfigMode === 'baseline_outliers'
                      ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Outliers
                </button>
                <button
                  onClick={() => updateConfig('tauConfigMode', 'distribution')}
                  className={`p-1.5 rounded border text-center transition-all cursor-pointer ${
                    config.tauConfigMode === 'distribution'
                      ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Distribution
                </button>
                <button
                  onClick={() => updateConfig('tauConfigMode', 'custom')}
                  className={`p-1.5 rounded border text-center transition-all cursor-pointer ${
                    config.tauConfigMode === 'custom'
                      ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Direct / List
                </button>
              </div>

              {/* Mode A: Baseline + Outliers */}
              {config.tauConfigMode === 'baseline_outliers' && (
                <div className="space-y-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="space-y-1">
                    <div className="flex justify-between items-baseline">
                      <span className="font-medium text-slate-700">Baseline Population τ <span className="font-mono text-rose-800 text-[11px] font-bold">(τ_base)</span>:</span>
                      <span className="font-mono font-bold text-slate-800">{config.baselineTau.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.05"
                      value={config.baselineTau}
                      onChange={e => {
                        const bTau = parseFloat(e.target.value);
                        const nextCfg = { ...config, baselineTau: bTau };
                        setConfig(nextCfg);
                        setAgents(createNetworkAgents(nextCfg));
                      }}
                      className="w-full cursor-pointer py-1"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-baseline">
                      <span className="font-medium text-rose-700">Biased Outlier Count <span className="font-mono text-rose-800 text-[11px] font-bold">(K)</span>:</span>
                      <span className="font-mono font-bold text-rose-700">{config.outlierCount} / {config.agentCount}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={config.agentCount}
                      step="1"
                      value={config.outlierCount}
                      onChange={e => {
                        const oc = parseInt(e.target.value, 10);
                        const nextCfg = { ...config, outlierCount: oc };
                        setConfig(nextCfg);
                        setAgents(createNetworkAgents(nextCfg));
                      }}
                      className="w-full cursor-pointer py-1"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-baseline">
                      <span className="font-medium text-rose-700">Outlier Motivation τ <span className="font-mono text-rose-800 text-[11px] font-bold">(τ_outlier)</span>:</span>
                      <span className="font-mono font-bold text-rose-700">{config.outlierTau.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.05"
                      value={config.outlierTau}
                      onChange={e => {
                        const oTau = parseFloat(e.target.value);
                        const nextCfg = { ...config, outlierTau: oTau };
                        setConfig(nextCfg);
                        setAgents(createNetworkAgents(nextCfg));
                      }}
                      className="w-full cursor-pointer py-1"
                    />
                  </div>
                </div>
              )}

              {/* Mode B: Population Distribution */}
              {config.tauConfigMode === 'distribution' && (
                <div className="space-y-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="space-y-1">
                    <div className="flex justify-between items-baseline">
                      <span className="font-medium text-slate-700">Mean Motivation <span className="font-mono text-rose-800 text-[11px] font-bold">(M_mean)</span>:</span>
                      <span className="font-mono font-bold text-slate-800">{config.M_mean.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.05"
                      value={config.M_mean}
                      onChange={e => {
                        const mean = parseFloat(e.target.value);
                        const nextCfg = { ...config, M_mean: mean };
                        setConfig(nextCfg);
                        setAgents(createNetworkAgents(nextCfg));
                      }}
                      className="w-full cursor-pointer py-1"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-baseline">
                      <span className="font-medium text-slate-700">Dispersion <span className="font-mono text-rose-800 text-[11px] font-bold">(M_dispersion)</span>:</span>
                      <span className="font-mono font-bold text-slate-800">{config.M_dispersion.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="0.95"
                      step="0.05"
                      value={config.M_dispersion}
                      onChange={e => {
                        const disp = parseFloat(e.target.value);
                        const nextCfg = { ...config, M_dispersion: disp };
                        setConfig(nextCfg);
                        setAgents(createNetworkAgents(nextCfg));
                      }}
                      className="w-full cursor-pointer py-1"
                    />
                  </div>
                </div>
              )}

              {/* Mode C: Direct / Custom Assignment */}
              {config.tauConfigMode === 'custom' && (
                <div className="space-y-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs max-h-80 overflow-y-auto custom-scrollbar">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 sticky top-0 bg-slate-50 z-10">
                    <span className="font-semibold text-slate-700">Agent τ Values</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => applyTauPreset('all_unbiased')}
                        className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] hover:bg-slate-100 cursor-pointer shadow-xs"
                      >
                        All 0
                      </button>
                      <button
                        onClick={() => applyTauPreset('single_biased')}
                        className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] hover:bg-slate-100 cursor-pointer shadow-xs"
                      >
                        1 Biased
                      </button>
                      <button
                        onClick={() => applyTauPreset('linear_gradient')}
                        className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] hover:bg-slate-100 cursor-pointer shadow-xs"
                      >
                        Gradient
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-0.5">
                    {agents.map((a, idx) => (
                      <div key={a.id} className="flex items-center justify-between gap-2.5 py-1 px-1 rounded hover:bg-slate-100/70 transition-colors">
                        <span className="font-medium text-slate-700 w-8">{a.label}</span>
                        <input
                          type="range"
                          min="0.0"
                          max="1.0"
                          step="0.05"
                          value={a.tau}
                          onChange={e => {
                            const newTau = parseFloat(e.target.value);
                            const updatedAgents = agents.map(ag => ag.id === a.id ? { ...ag, tau: newTau } : ag);
                            setAgents(updatedAgents);
                            const customTaus = updatedAgents.map(ag => ag.tau);
                            setConfig(prev => ({ ...prev, customTaus }));
                          }}
                          className="flex-1 cursor-pointer"
                        />
                        <span className="font-mono text-rose-700 font-bold w-9 text-right">{a.tau.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Diminished Social for Unbiased (M_unbiased_autonomy) */}
              <div className="space-y-1 pt-1 border-t border-slate-100">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Diminished Social for Unbiased <span className="font-mono text-rose-800 text-[11px] font-bold">(M_autonomy)</span>:</span>
                  <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    {(config.M_unbiased_autonomy ?? 0).toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-network-m-autonomy"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={config.M_unbiased_autonomy ?? 0}
                  onChange={e => updateConfig('M_unbiased_autonomy', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium leading-tight">
                  <span>0.0 (Standard)</span>
                  <span>0.5 (Partial)</span>
                  <span>1.0 (Unbiased rely only on estimates)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. SOCIAL EFFECTS COLLAPSIBLE WINDOW (Weight of Unbiased in Groups) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('social')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-sky-50 text-sky-600">
                <Users className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Social Effects</span>
            </div>
            {collapsedWindows.social ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.social && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Weight of Unbiased Agents in Norm <span className="font-mono text-sky-800 text-[11px] font-bold">(S_motivation)</span>:</span>
                  <span className="font-mono font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                    {config.S_motivation.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={config.S_motivation}
                  onChange={e => updateConfig('S_motivation', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.0 (Equal Mean)</span>
                  <span>0.5 (Moderate Weight)</span>
                  <span>1.0 (Dominant Unbiased)</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 5. BELIEFS COLLAPSIBLE WINDOW (Relative Weight & Update Speed) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
          <button
            onClick={() => toggleWindow('beliefs')}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-indigo-50 text-indigo-600">
                <Zap className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800">Beliefs</span>
            </div>
            {collapsedWindows.beliefs ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
          </button>

          {!collapsedWindows.beliefs && (
            <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-100 text-xs">
              {/* Relative Weight */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Relative Weight: Social vs. Estimate <span className="font-mono text-indigo-800 text-[11px] font-bold">(B_social_weight)</span>:</span>
                  <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                    {config.B_social_weight.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-network-b-social-weight"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={config.B_social_weight}
                  onChange={e => updateConfig('B_social_weight', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                  <span>0.0 (Only Estimate)</span>
                  <span>0.5 (Balanced)</span>
                  <span>1.0 (Only Social)</span>
                </div>
              </div>

              {/* Belief Update Speed */}
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-slate-700">Belief Update Speed <span className="font-mono text-amber-800 text-[11px] font-bold">(B_update_speed)</span>:</span>
                  <span className="font-mono font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                    {config.B_update_speed.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-network-b-update-speed"
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.05"
                  value={config.B_update_speed}
                  onChange={e => updateConfig('B_update_speed', parseFloat(e.target.value))}
                  className="w-full cursor-pointer py-1"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>0.05 (Inertial)</span>
                  <span>0.50 (Standard)</span>
                  <span>1.00 (Rapid)</span>
                </div>
              </div>
            </div>
          )}
        </div>

      </section>

      {/* CENTER / RIGHT COLUMN: Static & Connection-Based Network Canvas (8 cols) - Independently Scrollable */}
      <section className="lg:col-span-8 h-full min-h-0 max-h-full flex flex-col gap-4 overflow-y-auto pr-1.5 sm:pr-2.5 pb-20 custom-scrollbar">
        
        {/* Canvas Card */}
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col flex-1 min-h-[440px]">
          
          {/* Header Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
            
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-slate-800">Directional Influence Network</span>
              <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                Consensus Norm: <strong className="text-indigo-700">{consensusNorm.toFixed(3)}</strong>
              </span>
            </div>

            {/* Layout Toggle & Action Controls */}
            <div className="flex items-center gap-2">
              
              {/* Layout Switcher (Connection-Based vs Circular) */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                <button
                  onClick={() => updateConfig('layoutType', 'force_directed')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded font-semibold transition-all cursor-pointer ${
                    config.layoutType === 'force_directed'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Connection-Based Physics Layout"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Connection Layout</span>
                </button>
                <button
                  onClick={() => updateConfig('layoutType', 'circular')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded font-semibold transition-all cursor-pointer ${
                    config.layoutType === 'circular'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Fixed Circular Perimeter Layout"
                >
                  <Circle className="w-3.5 h-3.5" />
                  <span>Circle Layout</span>
                </button>
              </div>

              {/* Play / Pause */}
              <button
                onClick={() => setIsPaused(p => !p)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer ${
                  isPaused ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5 fill-current" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>

              {/* Step Button */}
              {isPaused && (
                <button
                  onClick={handleStep}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer"
                >
                  <StepForward className="w-3.5 h-3.5" />
                  <span>Step</span>
                </button>
              )}

              {/* Reset Button */}
              <button
                onClick={resetPopulation}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 cursor-pointer"
                title="Reset Society"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Network Canvas */}
          <div className="flex-1 w-full relative min-h-[360px] bg-slate-50 rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={700}
              height={450}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="w-full h-full cursor-pointer select-none"
            />
          </div>

          {/* Canvas Footer / Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-slate-100 text-xs text-slate-500 font-medium">
            <div className="flex items-center gap-3">
              <span>Node Fill: <strong>Belief B</strong></span>
              <span>Ring: <strong>Motivation τ (0=Slate, 1=Rose)</strong></span>
              <span>Arrows: <strong>Peer Influence</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-600 font-normal">Click &amp; drag nodes or click to toggle links</span>
            </div>
          </div>

        </div>

        {/* Selected Agent Inspector Card */}
        {selectedAgent && (
          <div className="p-4 rounded-xl bg-white border border-indigo-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                <span className="text-xs font-bold text-slate-800">{selectedAgent.label} Inspector</span>
                <span className="text-[11px] text-slate-500">ID: {selectedAgent.id}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConnectingSourceId(selectedAgent.id)}
                  className={`text-xs px-2.5 py-1 rounded-lg border font-semibold transition-colors cursor-pointer ${
                    connectingSourceId === selectedAgent.id
                      ? 'bg-sky-50 border-sky-300 text-sky-700'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                  }`}
                >
                  {connectingSourceId === selectedAgent.id ? 'Click target node to link...' : 'Add / Remove Link'}
                </button>
                <button
                  onClick={() => setSelectedAgentId(null)}
                  className="text-xs text-slate-400 hover:text-slate-700 px-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Current Belief</div>
                <div className="text-sm font-bold font-mono text-indigo-700">{selectedAgent.belief.toFixed(3)}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">RL Estimate (Q)</div>
                <div className="text-sm font-bold font-mono text-teal-700">{selectedAgent.estimate.toFixed(3)}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Motivation (τ)</div>
                <div className="text-sm font-bold font-mono text-rose-700">{selectedAgent.tau.toFixed(2)}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Active Peer Links</div>
                <div className="text-sm font-bold font-mono text-slate-800">
                  {config.edges.filter(e => e.source === selectedAgent.id || e.target === selectedAgent.id).length}
                </div>
              </div>
            </div>

            {/* Individual τ Slider Override */}
            <div className="space-y-1 pt-1">
              <div className="flex justify-between items-baseline text-xs">
                <span className="font-semibold text-rose-700">Override Motivation τ for this Agent:</span>
                <span className="font-mono font-bold text-rose-700">{selectedAgent.tau.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.02"
                value={selectedAgent.tau}
                onChange={e => {
                  const newTau = parseFloat(e.target.value);
                  setAgents(prev => prev.map(a => a.id === selectedAgent.id ? { ...a, tau: newTau } : a));
                }}
                className="w-full h-1.5 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                <span>0.00 (Unbiased)</span>
                <span>0.50 (Moderate)</span>
                <span>1.00 (Biased to 0)</span>
              </div>
            </div>
          </div>
        )}

      </section>

      {/* ADJACENCY MATRIX MODAL */}
      {showMatrixModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col text-slate-800">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shadow-sm">
                  <Grid className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Custom Adjacency Matrix</h2>
                  <p className="text-xs text-slate-500">
                    Click any cell (i, j) to toggle the connection between Agent A<sub>i</sub> and Agent A<sub>j</sub>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowMatrixModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Matrix Quick Tool Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 bg-slate-50/50 border-b border-slate-200 text-xs">
              <span className="text-slate-600 font-medium">
                Total Connections: <strong className="text-indigo-700">{config.edges.length}</strong>
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={setAllEdges}
                  className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-semibold text-xs transition-colors cursor-pointer"
                >
                  Full Mesh
                </button>
                <button
                  onClick={setRingTopology}
                  className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-semibold text-xs transition-colors cursor-pointer"
                >
                  Ring Lattice
                </button>
                <button
                  onClick={setHubTopology}
                  className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-semibold text-xs transition-colors cursor-pointer"
                >
                  Star Hub
                </button>
                <button
                  onClick={invertEdges}
                  className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-semibold text-xs transition-colors cursor-pointer"
                >
                  Invert
                </button>
                <button
                  onClick={clearAllEdges}
                  className="px-2.5 py-1 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded font-semibold text-xs transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* The Adjacency Grid */}
            <div className="p-6 overflow-auto max-h-[50vh] flex flex-col items-center justify-center">
              <table className="border-collapse select-none">
                <thead>
                  <tr>
                    <th className="p-1 text-[11px] font-mono text-slate-400"></th>
                    {agents.map((a, i) => (
                      <th key={a.id} className="p-1 text-[11px] font-mono font-bold text-slate-700 text-center w-8">
                        A{i + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {agents.map((rowAgent, r) => (
                    <tr key={rowAgent.id}>
                      <th className="p-1 text-[11px] font-mono font-bold text-slate-700 text-right pr-2">
                        A{r + 1}
                      </th>
                      {agents.map((colAgent, c) => {
                        const isSelf = r === c;
                        const isConnected = matrixLookup[r][c];
                        const isHovered = hoveredMatrixCell?.r === r || hoveredMatrixCell?.c === c;

                        return (
                          <td
                            key={colAgent.id}
                            onMouseEnter={() => setHoveredMatrixCell({ r, c })}
                            onMouseLeave={() => setHoveredMatrixCell(null)}
                            onClick={() => !isSelf && handleToggleEdge(r, c)}
                            className={`w-8 h-8 text-center border border-slate-200 text-[11px] font-mono transition-colors ${
                              isSelf
                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                : isConnected
                                ? 'bg-indigo-600 text-white font-bold hover:bg-indigo-700 cursor-pointer shadow-sm'
                                : isHovered
                                ? 'bg-indigo-50 text-indigo-400 cursor-pointer'
                                : 'bg-white text-slate-300 hover:bg-slate-50 cursor-pointer'
                            }`}
                            title={isSelf ? 'Self loop' : `Toggle link between A${r + 1} and A${c + 1}`}
                          >
                            {isSelf ? '—' : isConnected ? '1' : '0'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setShowMatrixModal(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm cursor-pointer"
              >
                Apply &amp; Return
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
