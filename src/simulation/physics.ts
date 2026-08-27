import { 
  Agent, 
  SimulationParameters, 
  SimulationStats,
  NetworkAgent,
  NetworkEdge,
  NetworkSocietyConfig,
  IndividualAgentConfig,
  IndividualAgentState,
  DegreeDistributionType,
  NetworkTopologyType
} from '../types';

// Standard Box-Muller transform for normal distribution
export function randomGaussian(mean = 0, stdev = 1): number {
  let u = 1 - Math.random();
  let v = Math.random();
  let z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return z * stdev + mean;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Marsaglia and Tsang's method for Gamma(alpha, 1) random variate generation.
 */
export function sampleGamma(alpha: number): number {
  if (alpha <= 0) return 0.001;

  // Case alpha < 1: Boost with uniform variable (Ahrens-Dieter)
  if (alpha < 1) {
    const u = Math.max(1e-12, Math.random());
    return sampleGamma(alpha + 1) * Math.pow(u, 1.0 / alpha);
  }

  // Case alpha >= 1: Marsaglia-Tsang method
  const d = alpha - 1.0 / 3.0;
  const c = 1.0 / Math.sqrt(9.0 * d);

  while (true) {
    let z = randomGaussian(0, 1);
    let v = 1.0 + c * z;
    if (v <= 0) continue;

    v = v * v * v;
    const u = Math.max(1e-12, Math.random());

    // Squeeze test
    if (u < 1.0 - 0.0331 * z * z * z * z) {
      return d * v;
    }

    if (Math.log(u) < 0.5 * z * z + d * (1.0 - v + Math.log(v))) {
      return d * v;
    }
  }
}

/**
 * Exact Beta(alpha, beta) random variable generator via Gamma ratio
 */
export function sampleBeta(alpha: number, beta: number): number {
  const safeAlpha = Math.max(0.01, alpha);
  const safeBeta = Math.max(0.01, beta);
  const y1 = sampleGamma(safeAlpha);
  const y2 = sampleGamma(safeBeta);
  const sum = y1 + y2;
  if (sum <= 0) return 0.5;
  return clamp(y1 / sum, 0.0001, 0.9999);
}

/**
 * Convert Beta Mean (μ) and Dispersion (s in (0, 1)) to shape parameters (alpha, beta).
 * Variance is parameterized as: Var = s * μ(1 - μ).
 * Precision phi = (1 - s) / s.
 * alpha = μ * phi, beta = (1 - μ) * phi.
 */
export function betaParamsFromMeanDispersion(mean: number, dispersion: number): { alpha: number; beta: number } {
  const safeMean = clamp(mean, 0.01, 0.99);
  const safeDisp = clamp(dispersion, 0.01, 0.98);
  const phi = (1.0 - safeDisp) / safeDisp; // Precision parameter
  const alpha = Math.max(0.05, safeMean * phi);
  const beta = Math.max(0.05, (1.0 - safeMean) * phi);
  return { alpha, beta };
}

/**
 * Log Gamma function (Lanczos approximation)
 */
function logGamma(x: number): number {
  const c = [
    57.1562356658629235, -59.5979603554754912, 14.136097974741779,
    -0.491913816097620199, 0.339946499848118887e-4, 0.465236289270485756e-4,
    -0.983744753048795646e-4, 0.158088703224370015e-3, -0.210264441724104883e-3,
    0.217439618115212643e-3, -0.16431810653676389e-3, 0.844182239838527433e-4,
    -0.261908384015814087e-4, 0.368991826595316234e-5
  ];
  if (x < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  }
  let sum = 0.99999999999999709182;
  const xx = x - 1;
  for (let i = 0; i < c.length; i++) {
    sum += c[i] / (xx + i + 1);
  }
  const t = xx + c.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (xx + 0.5) * Math.log(t) - t + Math.log(sum);
}

/**
 * Regularized incomplete beta function I_x(a, b) using continued fractions
 */
export function incBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  if (x > (a + 1) / (a + b + 2)) {
    return 1 - incBeta(1 - x, b, a);
  }

  const lbeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lbeta) / a;

  let f = 1.0, c = 1.0, d = 0.0;
  const maxIter = 60;
  const eps = 1e-10;

  for (let m = 1; m <= maxIter; m++) {
    let m2 = 2 * m;
    let numerator = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1.0 + numerator * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1.0 + numerator / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1.0 / d;
    f *= c * d;

    numerator = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1.0 + numerator * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1.0 + numerator / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1.0 / d;
    f *= c * d;

    if (Math.abs(c * d - 1.0) < eps) break;
  }

  return clamp(front * f, 0, 1);
}

export function betaPdf(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0;
  const lbeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - lbeta);
}

/**
 * Beta Quantile Function (Inverse Beta CDF) with Newton-Raphson
 */
export function betaQuantile(p: number, alpha: number, beta: number, fallbackMean: number): number {
  const clampedP = clamp(p, 0.0001, 0.9999);
  if (alpha > 400 || beta > 400) {
    return fallbackMean;
  }

  const variance = (alpha * beta) / ((alpha + beta + 1) * (alpha + beta) * (alpha + beta));
  let x = clamp(fallbackMean + (clampedP - 0.5) * Math.sqrt(variance) * 2.0, 0.01, 0.99);

  for (let iter = 0; iter < 5; iter++) {
    const fx = incBeta(x, alpha, beta) - clampedP;
    if (Math.abs(fx) < 1e-5) break;
    const dfx = betaPdf(x, alpha, beta);
    if (dfx < 1e-6) break;
    const nextX = x - fx / dfx;
    x = clamp(nextX, 0.001, 0.999);
  }

  return x;
}

// -------------------------------------------------------------
// UNIFIED MATHEMATICAL MODEL CORE EQUATIONS
// -------------------------------------------------------------

/**
 * 1. Sample Motivation Parameter τ in [0.0, 1.0]
 * τ = 0.0: Unbiased / Objective
 * τ = 1.0: Strongly Biased to believe 0
 */
export function sampleTau(mMean: number, mDispersion: number): number {
  const clampedMean = clamp(mMean, 0.0, 1.0);
  if (mDispersion <= 0.005) {
    return clampedMean;
  }
  const { alpha, beta } = betaParamsFromMeanDispersion(clampedMean, mDispersion);
  const sample = sampleBeta(alpha, beta);
  return clamp(sample, 0.0, 1.0);
}

/**
 * 2. Asymmetric Reinforcement Learning Effective Learning Rate
 * τ in [0.0, 1.0]
 * - τ = 0.0: Unbiased (symmetric learning) => α_eff = baseAlpha for both positive and negative errors
 * - τ = 1.0: Strong motivation to believe 0 => α_eff = 0 for positive errors, 2*baseAlpha for negative errors
 */
export function calculateAsymmetricAlpha(tau: number, predictionError: number, baseAlpha = 0.22): number {
  const safeTau = clamp(tau, 0.0, 1.0);
  if (predictionError > 0) {
    // Positive evidence: throttled by (1 - tau) (at tau=0 -> baseAlpha; at tau=1 -> 0)
    return baseAlpha * (1.0 - safeTau);
  } else {
    // Negative evidence: boosted by (1 + tau) (at tau=0 -> baseAlpha; at tau=1 -> 2*baseAlpha)
    return baseAlpha * (1.0 + safeTau);
  }
}

/**
 * 3. Social Consensus Weighting Function (Overweighting of unbiased agents)
 * peers: array of peer agents with { belief, tau }
 * sMotivation: in [0, 1]
 * - When sMotivation = 0: equal weighted mean
 * - When sMotivation > 0: unbiased agents (tau ≈ 0.0) receive higher weight
 * - Extreme sMotivation = 1.0: social norm uniquely determined by least-biased agent(s) (lowest tau)
 */
export function calculateSocialNorm(
  peers: { belief: number; tau: number }[],
  sMotivation: number
): { consensus: number; totalWeight: number; weights: number[] } {
  if (peers.length === 0) {
    return { consensus: 0.5, totalWeight: 0, weights: [] };
  }

  // Extreme filtering check: at sMotivation >= 0.995, uniquely determined by least-biased agent(s) (min tau)
  if (sMotivation >= 0.995) {
    let minTau = 2.0;
    for (let i = 0; i < peers.length; i++) {
      if (peers[i].tau < minTau) {
        minTau = peers[i].tau;
      }
    }
    const weights: number[] = [];
    let sum = 0;
    let count = 0;
    for (let i = 0; i < peers.length; i++) {
      // Tolerate floating point epsilon (0.005)
      if (Math.abs(peers[i].tau - minTau) < 0.005) {
        weights.push(1.0);
        sum += peers[i].belief;
        count++;
      } else {
        weights.push(0.0);
      }
    }
    const consensus = count > 0 ? sum / count : peers[0].belief;
    return { consensus, totalWeight: count, weights };
  }

  // Graduated weighting: bias_j = tau_j in [0, 1] (0 = unbiased, 1 = biased)
  const weights: number[] = [];
  let weightedSum = 0;
  let totalWeight = 0;
  const power = 1.0 + 8.0 * sMotivation;

  for (let i = 0; i < peers.length; i++) {
    const p = peers[i];
    const bias = clamp(p.tau, 0.0, 1.0); // 0 for tau=0, 1 for tau=1
    const rawWeight = Math.max(0.0001, 1.0 - sMotivation * bias);
    const weight = Math.pow(rawWeight, power);
    weights.push(weight);
    weightedSum += p.belief * weight;
    totalWeight += weight;
  }

  const consensus = totalWeight > 0.00001 ? weightedSum / totalWeight : 0.5;
  return { consensus, totalWeight, weights };
}

// -------------------------------------------------------------
// TAB 1: INDIVIDUAL AGENT SIMULATION ENGINE
// -------------------------------------------------------------

export function stepIndividualAgent(
  state: IndividualAgentState,
  config: IndividualAgentConfig,
  dt = 0.05
): IndividualAgentState {
  const effectiveDt = dt * config.speed;
  const nextStep = state.step + 1;

  // 1. Draw evidence observation: e_t ~ Beta(evidenceMean, evidenceAmbiguity)
  let observation: number;
  if (config.evidenceAmbiguity <= 0.005) {
    observation = config.evidenceMean;
  } else {
    const { alpha, beta } = betaParamsFromMeanDispersion(config.evidenceMean, config.evidenceAmbiguity);
    observation = sampleBeta(alpha, beta);
  }

  // 2. Prediction error: δ_t = e_t - Q(t)
  const predictionError = observation - state.estimate;

  // 3. Asymmetric learning rate modulated by τ in [0.0, 0.5]
  const effectiveAlpha = calculateAsymmetricAlpha(config.tau, predictionError, config.baseAlpha);

  // 4. Update RL Estimate Q smoothly
  const deltaQ = effectiveAlpha * predictionError * effectiveDt * 1.8;
  const newEstimate = clamp(state.estimate + deltaQ, 0.0001, 0.9999);

  // 5. Update Belief B: relative weighting of social norm (W_social) vs internal estimate (1 - W_social)
  const baseSocialWeight = config.B_social_weight !== undefined 
    ? clamp(config.B_social_weight, 0.0, 1.0)
    : (config.B_social !== undefined && config.B_estimate !== undefined ? config.B_social / (config.B_social + config.B_estimate + 1e-6) : 0.5);
  
  const autonomy = config.M_unbiased_autonomy !== undefined ? clamp(config.M_unbiased_autonomy, 0.0, 1.0) : 0.0;
  // Effective social weighting modulated by tau: when autonomy=1, tau=0 gets 0 social weight while tau=1 gets baseSocialWeight
  const effectiveSocialWeight = clamp(baseSocialWeight * ((1.0 - autonomy) + autonomy * config.tau), 0.0, 1.0);
  const effectiveEstimateWeight = 1.0 - effectiveSocialWeight;
  const updateSpeed = config.B_update_speed !== undefined ? clamp(config.B_update_speed, 0.05, 1.5) : 0.5;

  const socialPull = config.socialNorm - state.belief;
  const estimatePull = newEstimate - state.belief;
  const deltaBelief = updateSpeed * (effectiveSocialWeight * socialPull + effectiveEstimateWeight * estimatePull) * effectiveDt * 2.5;
  const newBelief = clamp(state.belief + deltaBelief, 0.0001, 0.9999);

  // 6. Update observation and history tracking
  const newObsItem = {
    id: nextStep,
    value: observation,
    error: predictionError,
    step: nextStep,
  };
  const recentObservations = [newObsItem, ...state.recentObservations.slice(0, 14)];

  const nextHistoryPoint = {
    step: nextStep,
    belief: newBelief,
    estimate: newEstimate,
    observation,
    socialNorm: config.socialNorm,
    trueEvidence: config.evidenceMean,
  };
  const updatedHistory = [...state.history, nextHistoryPoint];
  const trimmedHistory = updatedHistory.length > 120 ? updatedHistory.slice(updatedHistory.length - 120) : updatedHistory;

  return {
    step: nextStep,
    belief: newBelief,
    estimate: newEstimate,
    lastObservation: observation,
    lastPredictionError: predictionError,
    effectiveAlpha,
    lastSocialPull: socialPull,
    lastEstimatePull: estimatePull,
    recentObservations,
    history: trimmedHistory,
  };
}

// -------------------------------------------------------------
// TAB 2: SIMPLE SOCIETY (NETWORK) SIMULATION ENGINE
// -------------------------------------------------------------

export function generateNetworkTopology(
  agentCount: number,
  topologyType: NetworkTopologyType,
  avgDegree: number,
  degreeDistribution: DegreeDistributionType
): NetworkEdge[] {
  const edges: NetworkEdge[] = [];
  const edgeSet = new Set<string>();

  const addEdge = (u: number, v: number) => {
    if (u === v) return;
    const min = Math.min(u, v);
    const max = Math.max(u, v);
    const key = `${min}-${max}`;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push({ source: min, target: max });
    }
  };

  if (topologyType === 'fully_connected' || avgDegree >= agentCount - 1) {
    // Complete graph K_n
    for (let i = 0; i < agentCount; i++) {
      for (let j = i + 1; j < agentCount; j++) {
        addEdge(i, j);
      }
    }
    return edges;
  }

  const targetEdges = Math.round((agentCount * Math.min(avgDegree, agentCount - 1)) / 2);

  if (degreeDistribution === 'regular') {
    // Circular Ring Lattice
    const k = Math.max(1, Math.floor(avgDegree / 2));
    for (let i = 0; i < agentCount; i++) {
      for (let offset = 1; offset <= k; offset++) {
        addEdge(i, (i + offset) % agentCount);
      }
    }
  } else if (degreeDistribution === 'scale_free') {
    // Barabási-Albert preferential attachment (Hubs)
    const m = Math.max(1, Math.min(Math.floor(avgDegree / 2), 3));
    // Initial connected core of m+1 nodes
    for (let i = 0; i <= m && i < agentCount; i++) {
      for (let j = i + 1; j <= m && j < agentCount; j++) {
        addEdge(i, j);
      }
    }
    const nodeDegree = new Array(agentCount).fill(0);
    edges.forEach(e => {
      nodeDegree[e.source]++;
      nodeDegree[e.target]++;
    });

    for (let i = m + 1; i < agentCount; i++) {
      let totalDegree = nodeDegree.reduce((sum, d) => sum + d, 0) || 1;
      let added = 0;
      for (let candidate = 0; candidate < i && added < m; candidate++) {
        const prob = Math.max(0.1, nodeDegree[candidate] / totalDegree);
        if (Math.random() < prob) {
          addEdge(i, candidate);
          nodeDegree[i]++;
          nodeDegree[candidate]++;
          added++;
        }
      }
      if (added === 0 && i > 0) {
        addEdge(i, Math.floor(Math.random() * i));
        nodeDegree[i]++;
      }
    }
  } else {
    // Erdős–Rényi random graph with guaranteed minimum spanning connectivity
    // 1. Spanning tree for connectivity
    for (let i = 1; i < agentCount; i++) {
      addEdge(i, Math.floor(Math.random() * i));
    }
    // 2. Add random edges until targetEdges
    let attempts = 0;
    while (edges.length < targetEdges && attempts < 500) {
      attempts++;
      const u = Math.floor(Math.random() * agentCount);
      const v = Math.floor(Math.random() * agentCount);
      addEdge(u, v);
    }
  }

  return edges;
}

export function createNetworkAgents(config: NetworkSocietyConfig): NetworkAgent[] {
  const agents: NetworkAgent[] = [];
  const n = config.agentCount;
  const variance = config.E_mean_variance ?? 0;

  for (let i = 0; i < n; i++) {
    let tau: number;
    if (config.tauConfigMode === 'baseline_outliers') {
      if (i < config.outlierCount) {
        tau = config.outlierTau;
      } else {
        tau = config.baselineTau;
      }
    } else if (config.tauConfigMode === 'custom' && config.customTaus && config.customTaus[i] !== undefined) {
      tau = config.customTaus[i];
    } else {
      tau = sampleTau(config.M_mean, config.M_dispersion);
    }

    // Sample subject-level mean if variance between individuals > 0, otherwise uniform config.E_mean
    let subjectMean = config.E_mean;
    if (variance > 0.005) {
      const { alpha, beta } = betaParamsFromMeanDispersion(config.E_mean, variance);
      subjectMean = sampleBeta(alpha, beta);
    }

    const initialBelief = clamp((1.0 - tau) * 0.3 + subjectMean * 0.7 + (Math.random() - 0.5) * 0.05, 0.001, 0.999);

    agents.push({
      id: i,
      label: `Agent ${i + 1}`,
      tau: clamp(tau, 0.0, 1.0),
      belief: initialBelief,
      estimate: subjectMean,
      subjectMean,
      lastObservation: subjectMean,
      lastPredictionError: 0,
      lastSocialPull: 0,
      lastEstimatePull: 0,
      isStubborn: false,
      history: [{ step: 0, belief: initialBelief, estimate: subjectMean }],
    });
  }

  return agents;
}

export function stepNetworkSimulation(
  agents: NetworkAgent[],
  edges: NetworkEdge[],
  config: NetworkSocietyConfig,
  dt = 0.04
): { agents: NetworkAgent[]; consensusNorm: number } {
  const n = agents.length;
  const effectiveDt = dt * config.speed;

  // Build adjacency neighbor lookup
  const neighbors: number[][] = Array.from({ length: n }, () => []);
  for (let e = 0; e < edges.length; e++) {
    const { source, target } = edges[e];
    if (source >= 0 && source < n && target >= 0 && target < n) {
      neighbors[source].push(target);
      neighbors[target].push(source);
    }
  }

  // 1. Calculate Social Norms for each agent based on its network neighbors
  const socialNorms = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const peerIndices = neighbors[i];
    if (peerIndices.length === 0) {
      // Isolated agent uses full population as fallback or own belief
      socialNorms[i] = agents[i].belief;
      continue;
    }

    const peers = peerIndices.map(idx => ({ belief: agents[idx].belief, tau: agents[idx].tau }));
    const { consensus } = calculateSocialNorm(peers, config.S_motivation);
    socialNorms[i] = consensus;
  }

  // 2. Perform Evidence Sampling, Asymmetric RL, and Belief Update
  let globalBeliefSum = 0;

  for (let i = 0; i < n; i++) {
    const a = agents[i];

    // Evidence draw: e_t ~ Beta(E_mean, E_ambiguity)
    let observation: number;
    if (config.E_ambiguity <= 0.005) {
      observation = a.subjectMean;
    } else {
      const { alpha, beta } = betaParamsFromMeanDispersion(a.subjectMean, config.E_ambiguity);
      observation = sampleBeta(alpha, beta);
    }
    a.lastObservation = observation;

    // Prediction error δ_t = e_t - Q_i
    const predictionError = observation - a.estimate;
    a.lastPredictionError = predictionError;

    // Asymmetric effective learning rate with tau in [0.0, 0.5]
    const alphaEff = calculateAsymmetricAlpha(a.tau, predictionError, config.learningRate);
    const deltaQ = alphaEff * predictionError * effectiveDt * 1.8;
    a.estimate = clamp(a.estimate + deltaQ, 0.0001, 0.9999);

    // Belief update with relative weighting (W_social vs 1 - W_social) and update speed
    if (!a.isStubborn) {
      const baseSocialWeight = config.B_social_weight !== undefined 
        ? clamp(config.B_social_weight, 0.0, 1.0) 
        : (config.B_social !== undefined && config.B_estimate !== undefined ? config.B_social / (config.B_social + config.B_estimate + 1e-6) : 0.5);
      const autonomy = config.M_unbiased_autonomy !== undefined ? clamp(config.M_unbiased_autonomy, 0.0, 1.0) : 0.0;
      const effectiveSocialWeight = clamp(baseSocialWeight * ((1.0 - autonomy) + autonomy * a.tau), 0.0, 1.0);
      const effectiveEstimateWeight = 1.0 - effectiveSocialWeight;
      const updateSpeed = config.B_update_speed !== undefined ? clamp(config.B_update_speed, 0.05, 1.5) : 0.5;

      const socialPull = socialNorms[i] - a.belief;
      const estimatePull = a.estimate - a.belief;
      a.lastSocialPull = effectiveSocialWeight * socialPull;
      a.lastEstimatePull = effectiveEstimateWeight * estimatePull;

      const deltaBelief = updateSpeed * (effectiveSocialWeight * socialPull + effectiveEstimateWeight * estimatePull) * effectiveDt * 2.5;
      a.belief = clamp(a.belief + deltaBelief, 0.0001, 0.9999);
    }

    globalBeliefSum += a.belief;

    // Record history
    const currentStep = a.history.length > 0 ? a.history[a.history.length - 1].step + 1 : 1;
    if (currentStep % 2 === 0) {
      a.history.push({ step: currentStep, belief: a.belief, estimate: a.estimate });
      if (a.history.length > 60) {
        a.history.shift();
      }
    }
  }

  const consensusNorm = globalBeliefSum / n;
  return { agents, consensusNorm };
}

// -------------------------------------------------------------
// TAB 3: SPATIAL ARENA SIMULATION ENGINE
// -------------------------------------------------------------

export class SpatialGrid {
  cellSize: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
  grid: number[][];

  constructor(width: number, height: number, cellSize: number) {
    this.width = width;
    this.height = height;
    this.cellSize = Math.max(20, cellSize);
    this.cols = Math.ceil(width / this.cellSize);
    this.rows = Math.ceil(height / this.cellSize);
    this.grid = Array.from({ length: this.cols * this.rows }, () => []);
  }

  clear() {
    for (let i = 0; i < this.grid.length; i++) {
      this.grid[i].length = 0;
    }
  }

  insert(agentIndex: number, x: number, y: number) {
    const col = Math.floor(clamp(x, 0, this.width - 1) / this.cellSize);
    const row = Math.floor(clamp(y, 0, this.height - 1) / this.cellSize);
    const cellIdx = row * this.cols + col;
    if (cellIdx >= 0 && cellIdx < this.grid.length) {
      this.grid[cellIdx].push(agentIndex);
    }
  }

  queryRadius(x: number, y: number, radius: number): number[] {
    const minCol = Math.max(0, Math.floor((x - radius) / this.cellSize));
    const maxCol = Math.min(this.cols - 1, Math.floor((x + radius) / this.cellSize));
    const minRow = Math.max(0, Math.floor((y - radius) / this.cellSize));
    const maxRow = Math.min(this.rows - 1, Math.floor((y + radius) / this.cellSize));

    const results: number[] = [];
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const cellIdx = r * this.cols + c;
        const cell = this.grid[cellIdx];
        for (let i = 0; i < cell.length; i++) {
          results.push(cell[i]);
        }
      }
    }
    return results;
  }
}

export function syncAgentParameters(agents: Agent[], params: SimulationParameters) {
  const n = agents.length;
  if (n === 0) return;

  const isTauZeroDispersion = params.M_dispersion <= 0.005;
  const isEZeroVariance = params.E_mean_variance <= 0.005;

  let alphaM = 1, betaM = 1;
  if (!isTauZeroDispersion) {
    const pM = betaParamsFromMeanDispersion(params.M_mean, params.M_dispersion);
    alphaM = pM.alpha;
    betaM = pM.beta;
  }

  let alphaE = 1, betaE = 1;
  if (!isEZeroVariance) {
    const pE = betaParamsFromMeanDispersion(params.E_mean, params.E_mean_variance);
    alphaE = pE.alpha;
    betaE = pE.beta;
  }

  for (let i = 0; i < n; i++) {
    const a = agents[i];
    if (a.latentTauQuantile === undefined) {
      a.latentTauQuantile = (i + 0.5) / n;
    }
    if (a.latentEvidenceQuantile === undefined) {
      a.latentEvidenceQuantile = ((i * 17 + 7) % n + 0.5) / n;
    }

    // Sync tau parameter in [0.0, 1.0]
    if (isTauZeroDispersion) {
      a.tau = clamp(params.M_mean, 0.0, 1.0);
    } else {
      const normSample = betaQuantile(a.latentTauQuantile, alphaM, betaM, params.M_mean);
      a.tau = clamp(normSample, 0.0, 1.0);
    }

    // Sync subjectMean parameter
    if (isEZeroVariance) {
      a.subjectMean = clamp(params.E_mean, 0.0, 1.0);
    } else {
      a.subjectMean = betaQuantile(a.latentEvidenceQuantile, alphaE, betaE, params.E_mean);
    }
  }
}

export function createAgents(
  count: number,
  width: number,
  height: number,
  params: SimulationParameters
): Agent[] {
  const agents: Agent[] = [];
  const baseRadius = 5.5;

  for (let i = 0; i < count; i++) {
    const latentTauQuantile = (i + 0.5) / count;
    const latentEvidenceQuantile = ((i * 17 + 7) % count + 0.5) / count;

    const heading = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 0.8;

    const margin = 25;
    const x = margin + Math.random() * (width - 2 * margin);
    const y = margin + Math.random() * (height - 2 * margin);

    agents.push({
      id: i,
      x,
      y,
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed,
      heading,
      radius: baseRadius,
      belief: 0.5,
      tau: 0.0,
      subjectMean: params.E_mean,
      estimate: params.E_mean,
      lastObservation: params.E_mean,
      lastPredictionError: 0,
      beliefHistory: [0.5],
      estimateHistory: [params.E_mean],
      trail: [{ x, y }],
      lastSocialPull: 0,
      lastEstimatePull: 0,
      lastHomoForce: 0,
      neighborCount: 0,
      latentTauQuantile,
      latentEvidenceQuantile,
    });
  }

  syncAgentParameters(agents, params);

  for (let i = 0; i < count; i++) {
    const a = agents[i];
    a.estimate = a.subjectMean;
    const initialBelief = clamp((1.0 - a.tau) * 0.3 + a.subjectMean * 0.7 + (Math.random() - 0.5) * 0.05, 0.001, 0.999);
    a.belief = initialBelief;
    a.lastObservation = a.subjectMean;
    a.beliefHistory = [initialBelief];
    a.estimateHistory = [a.estimate];
  }

  return agents;
}

export interface StepResult {
  stats: SimulationStats;
  influenceLinks: { from: number; to: number; weight: number }[];
}

export function stepSimulation(
  agents: Agent[],
  params: SimulationParameters,
  width: number,
  height: number,
  dt: number,
  grid: SpatialGrid
): StepResult {
  const n = agents.length;
  if (n === 0) {
    return {
      stats: {
        step: 0,
        time: 0,
        meanBelief: 0.5,
        medianBelief: 0.5,
        meanEstimate: 0.5,
        meanTau: 0.5,
        meanSubjectMean: params.E_mean,
        meanBeliefLowTau: 0.5,
        meanBeliefHighTau: 0.5,
        meanEstimateLowTau: 0.5,
        meanEstimateHighTau: 0.5,
        tauBeliefCorrelation: 0,
        tauEstimateCorrelation: 0,
        standardDeviation: 0,
        polarizationIndex: 0,
        spatialClusteringIndex: 0,
        homophilyIndex: 0.5,
        averageNeighborCount: 0,
        trueEvidenceDiscrepancy: 0,
      },
      influenceLinks: [],
    };
  }

  syncAgentParameters(agents, params);

  grid.clear();
  for (let i = 0; i < n; i++) {
    grid.insert(i, agents[i].x, agents[i].y);
  }

  const fx = new Float32Array(n);
  const fy = new Float32Array(n);
  const socialBeliefPull = new Float32Array(n);
  const neighborCounts = new Int32Array(n);

  const sRadius = params.S_radius;
  const sRadiusSq = sRadius * sRadius;
  const sMotivation = params.S_motivation !== undefined ? params.S_motivation : 0.0;
  const gRegionSize = Math.max(20.0, params.G_region_size || 110.0);
  const gRegionSizeSq = gRegionSize * gRegionSize;

  const influenceLinks: { from: number; to: number; weight: number }[] = [];
  const homoForceMagnitudes = new Float32Array(n);

  const queryRadius = Math.max(sRadius, gRegionSize);
  const effectiveDt = dt * params.simulationSpeed;

  for (let i = 0; i < n; i++) {
    const a = agents[i];
    const candidateIndices = grid.queryRadius(a.x, a.y, queryRadius);

    let regionalPullX = 0;
    let regionalPullY = 0;
    let totalRegionalWeight = 0;

    const peersInSocialRadius: { belief: number; tau: number; id: number }[] = [];

    for (let c = 0; c < candidateIndices.length; c++) {
      const j = candidateIndices[c];
      if (i === j) continue;
      const b = agents[j];

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;

      if (distSq > queryRadius * queryRadius || distSq === 0) continue;
      const dist = Math.sqrt(distSq);
      const normDx = dx / dist;
      const normDy = dy / dist;

      // Soft physical collision
      const minDist = (a.radius + b.radius) * 1.15;
      if (dist < minDist) {
        const sepMag = ((minDist - dist) / minDist) * 6.0;
        fx[i] -= normDx * sepMag;
        fy[i] -= normDy * sepMag;
      }

      // Regional Mean Belief Attraction over G_region_size
      if (distSq <= gRegionSizeSq) {
        const beliefDiff = Math.abs(a.belief - b.belief);
        const cohesion = 1.0 - 2.0 * beliefDiff; // in [-1.0, +1.0]
        const distWeight = 1.0 - dist / gRegionSize;

        regionalPullX += normDx * cohesion * distWeight;
        regionalPullY += normDy * cohesion * distWeight;
        totalRegionalWeight += distWeight;
      }

      // Social Effect: Collect peers within S_radius
      if (distSq <= sRadiusSq) {
        peersInSocialRadius.push({ belief: b.belief, tau: b.tau, id: j });
      }
    }

    neighborCounts[i] = peersInSocialRadius.length;

    // Social consensus calculation using unified function
    if (peersInSocialRadius.length > 0) {
      const { consensus, weights } = calculateSocialNorm(peersInSocialRadius, sMotivation);
      socialBeliefPull[i] = consensus - a.belief;

      for (let p = 0; p < peersInSocialRadius.length; p++) {
        if (influenceLinks.length < 1500 && (i < peersInSocialRadius[p].id || Math.random() < 0.2)) {
          influenceLinks.push({ from: i, to: peersInSocialRadius[p].id, weight: weights[p] || 0.5 });
        }
      }
    } else {
      socialBeliefPull[i] = 0;
    }

    // Apply Regional Belief Attraction force: G_homo
    if (totalRegionalWeight > 0.01) {
      const normPullX = (regionalPullX / (totalRegionalWeight + 0.4)) * 5.0;
      const normPullY = (regionalPullY / (totalRegionalWeight + 0.4)) * 5.0;
      fx[i] += normPullX * params.G_homo;
      fy[i] += normPullY * params.G_homo;
      homoForceMagnitudes[i] = Math.hypot(normPullX, normPullY) * params.G_homo;
    } else {
      homoForceMagnitudes[i] = 0;
    }

    // Geographic Movement: G_random persistent random walk
    const headingJitter = (Math.random() - 0.5) * Math.PI * (0.15 + params.G_random * 1.6);
    a.heading += headingJitter * effectiveDt * 6.0;

    const walkSpeed = params.G_random * 3.5;
    fx[i] += Math.cos(a.heading) * walkSpeed;
    fy[i] += Math.sin(a.heading) * walkSpeed;
  }

  // 3. Movement Integration & Belief Updating
  const friction = 0.88;
  const maxSpeed = 1.0 + params.G_random * 3.5 + params.G_homo * 2.5;

  for (let i = 0; i < n; i++) {
    const a = agents[i];

    a.vx = (a.vx + fx[i] * 0.16) * friction;
    a.vy = (a.vy + fy[i] * 0.16) * friction;

    const speed = Math.hypot(a.vx, a.vy);
    if (speed > maxSpeed && speed > 0.001) {
      a.vx = (a.vx / speed) * maxSpeed;
      a.vy = (a.vy / speed) * maxSpeed;
    }

    a.x += a.vx * effectiveDt * 22.0;
    a.y += a.vy * effectiveDt * 22.0;

    // Boundaries
    if (params.boundaryMode === 'bounce') {
      const pad = a.radius + 2;
      if (a.x < pad) {
        a.x = pad;
        a.vx = Math.abs(a.vx) * 0.8;
        a.heading = Math.PI - a.heading;
      } else if (a.x > width - pad) {
        a.x = width - pad;
        a.vx = -Math.abs(a.vx) * 0.8;
        a.heading = Math.PI - a.heading;
      }
      if (a.y < pad) {
        a.y = pad;
        a.vy = Math.abs(a.vy) * 0.8;
        a.heading = -a.heading;
      } else if (a.y > height - pad) {
        a.y = height - pad;
        a.vy = -Math.abs(a.vy) * 0.8;
        a.heading = -a.heading;
      }
    } else {
      if (a.x < 0) a.x += width;
      if (a.x > width) a.x -= width;
      if (a.y < 0) a.y += height;
      if (a.y > height) a.y -= height;
    }

    // Trails
    if (Math.random() < 0.20) {
      a.trail.push({ x: a.x, y: a.y });
      if (a.trail.length > 10) {
        a.trail.shift();
      }
    }

    // Evidence draw
    let observation: number;
    if (params.E_ambiguity <= 0.005) {
      observation = a.subjectMean;
    } else {
      const { alpha: aObs, beta: bObs } = betaParamsFromMeanDispersion(a.subjectMean, params.E_ambiguity);
      observation = sampleBeta(aObs, bObs);
    }
    a.lastObservation = observation;

    // Prediction error δ = e - Q
    const predictionError = observation - a.estimate;
    a.lastPredictionError = predictionError;

    // Asymmetric learning rate with tau in [0.0, 0.5]
    const alphaEff = calculateAsymmetricAlpha(a.tau, predictionError, 0.22);
    const deltaQ = alphaEff * predictionError * effectiveDt * 1.8;
    a.estimate = clamp(a.estimate + deltaQ, 0.0001, 0.9999);

    // Belief update with relative weighting (W_social vs 1 - W_social) and update speed
    if (!a.isStubborn) {
      const baseSocialWeight = params.B_social_weight !== undefined 
        ? clamp(params.B_social_weight, 0.0, 1.0) 
        : (params.B_social !== undefined && params.B_estimate !== undefined ? params.B_social / (params.B_social + params.B_estimate + 1e-6) : 0.5);
      const autonomy = params.M_unbiased_autonomy !== undefined ? clamp(params.M_unbiased_autonomy, 0.0, 1.0) : 0.0;
      const effectiveSocialWeight = clamp(baseSocialWeight * ((1.0 - autonomy) + autonomy * a.tau), 0.0, 1.0);
      const effectiveEstimateWeight = 1.0 - effectiveSocialWeight;
      const updateSpeed = params.B_update_speed !== undefined ? clamp(params.B_update_speed, 0.05, 1.5) : 0.5;

      const dSocial = socialBeliefPull[i] * effectiveSocialWeight;
      const dEstimate = (a.estimate - a.belief) * effectiveEstimateWeight;
      const deltaB = updateSpeed * (dSocial + dEstimate) * effectiveDt * 2.5;
      a.belief = clamp(a.belief + deltaB, 0.0001, 0.9999);

      a.lastSocialPull = dSocial;
      a.lastEstimatePull = dEstimate;
    } else {
      a.lastSocialPull = 0;
      a.lastEstimatePull = 0;
    }

    a.lastHomoForce = homoForceMagnitudes[i];
    a.neighborCount = neighborCounts[i];

    if (Math.random() < 0.25) {
      a.beliefHistory.push(a.belief);
      if (a.beliefHistory.length > 50) a.beliefHistory.shift();
      a.estimateHistory.push(a.estimate);
      if (a.estimateHistory.length > 50) a.estimateHistory.shift();
    }
  }

  // Aggregate statistics
  let sumB = 0;
  let sumQ = 0;
  let sumTau = 0;
  let sumSubj = 0;

  let sumBLow = 0, countLow = 0;
  let sumBHigh = 0, countHigh = 0;
  let sumQLow = 0;
  let sumQHigh = 0;

  const beliefs = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const a = agents[i];
    sumB += a.belief;
    sumQ += a.estimate;
    sumTau += a.tau;
    sumSubj += a.subjectMean;
    beliefs[i] = a.belief;

    if (a.tau <= 0.20) {
      sumBLow += a.belief;
      sumQLow += a.estimate;
      countLow++;
    } else if (a.tau >= 0.70) {
      sumBHigh += a.belief;
      sumQHigh += a.estimate;
      countHigh++;
    }
  }

  const meanBelief = sumB / n;
  const meanEstimate = sumQ / n;
  const meanTau = sumTau / n;
  const meanSubjectMean = sumSubj / n;

  const meanBeliefLowTau = countLow > 0 ? sumBLow / countLow : meanBelief;
  const meanBeliefHighTau = countHigh > 0 ? sumBHigh / countHigh : meanBelief;
  const meanEstimateLowTau = countLow > 0 ? sumQLow / countLow : meanEstimate;
  const meanEstimateHighTau = countHigh > 0 ? sumQHigh / countHigh : meanEstimate;

  // Standard deviation & polarization index
  let varSum = 0;
  let skewSum = 0;
  let kurtSum = 0;
  for (let i = 0; i < n; i++) {
    const diff = agents[i].belief - meanBelief;
    varSum += diff * diff;
    skewSum += diff * diff * diff;
    kurtSum += diff * diff * diff * diff;
  }
  const variance = varSum / n;
  const stdDev = Math.sqrt(variance);

  // Pearson correlations
  let covTauBelief = 0;
  let covTauEst = 0;
  let varTau = 0;
  let varEst = 0;
  for (let i = 0; i < n; i++) {
    const dTau = agents[i].tau - meanTau;
    const dB = agents[i].belief - meanBelief;
    const dQ = agents[i].estimate - meanEstimate;
    covTauBelief += dTau * dB;
    covTauEst += dTau * dQ;
    varTau += dTau * dTau;
    varEst += dQ * dQ;
  }
  const tauBeliefCorr = varTau > 0 && varSum > 0 ? covTauBelief / Math.sqrt(varTau * varSum) : 0;
  const tauEstCorr = varTau > 0 && varEst > 0 ? covTauEst / Math.sqrt(varTau * varEst) : 0;

  // Sarle's Bimodality Coefficient
  let bimodality = 0;
  if (stdDev > 0.001) {
    const skewness = (skewSum / n) / Math.pow(variance, 1.5);
    const kurtosis = (kurtSum / n) / Math.pow(variance, 2.0);
    bimodality = (skewness * skewness + 1) / (kurtosis + 3 * ((n - 1) * (n - 1) / ((n - 2) * (n - 3))));
  }

  // Median
  const sortedBeliefs = Array.from(beliefs).sort((a, b) => a - b);
  const medianBelief = sortedBeliefs[Math.floor(n / 2)];

  let totalNeighbors = 0;
  for (let i = 0; i < n; i++) totalNeighbors += neighborCounts[i];
  const avgNeighbors = totalNeighbors / n;

  return {
    stats: {
      step: 0,
      time: 0,
      meanBelief,
      medianBelief,
      meanEstimate,
      meanTau,
      meanSubjectMean,
      meanBeliefLowTau,
      meanBeliefHighTau,
      meanEstimateLowTau,
      meanEstimateHighTau,
      tauBeliefCorrelation: tauBeliefCorr,
      tauEstimateCorrelation: tauEstCorr,
      standardDeviation: stdDev,
      polarizationIndex: bimodality,
      spatialClusteringIndex: 0.5,
      homophilyIndex: 0.5,
      averageNeighborCount: avgNeighbors,
      trueEvidenceDiscrepancy: Math.abs(meanBelief - params.E_mean),
    },
    influenceLinks,
  };
}
