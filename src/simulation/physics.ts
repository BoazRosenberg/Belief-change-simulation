import { Agent, SimulationParameters, SimulationStats } from '../types';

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
 * Supports all alpha > 0.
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
 * Regularized incomplete beta function I_x(a, b) using continued fractions
 */
export function incBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  // Symmetry transformation
  if (x > (a + 1) / (a + b + 2)) {
    return 1 - incBeta(1 - x, b, a);
  }

  const lbeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lbeta) / a;

  // Lentz continued fraction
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

/**
 * Beta Quantile Function (Inverse Beta CDF) with Newton-Raphson
 */
export function betaQuantile(p: number, alpha: number, beta: number, fallbackMean: number): number {
  const clampedP = clamp(p, 0.0001, 0.9999);
  if (alpha > 400 || beta > 400) {
    return fallbackMean;
  }

  // Initial guess: normal approximation around mean
  const variance = (alpha * beta) / ((alpha + beta + 1) * (alpha + beta) * (alpha + beta));
  let x = clamp(fallbackMean + (clampedP - 0.5) * Math.sqrt(variance) * 2.0, 0.01, 0.99);

  // Newton-Raphson refinement
  for (let iter = 0; iter < 5; iter++) {
    const fx = incBeta(x, alpha, beta) - clampedP;
    if (Math.abs(fx) < 1e-5) break;
    const dfx = betaPdf(x, alpha, beta);
    if (dfx <= 1e-8) break;
    x = clamp(x - fx / dfx, 0.0001, 0.9999);
  }
  return x;
}

/**
 * Beta probability density function (PDF) evaluator for chart visualizers
 */
export function betaPdf(x: number, alpha: number, beta: number): number {
  if (x <= 0 || x >= 1) return 0;
  if (alpha <= 0 || beta <= 0) return 0;
  
  // ln(Beta(a, b)) = ln(Gamma(a)) + ln(Gamma(b)) - ln(Gamma(a + b))
  const logBeta = logGamma(alpha) + logGamma(beta) - logGamma(alpha + beta);
  const logPdf = (alpha - 1) * Math.log(x) + (beta - 1) * Math.log(1 - x) - logBeta;
  return Math.exp(logPdf);
}

// Lanczos approximation for log-gamma
export function logGamma(z: number): number {
  const c = [
    57.1562356658629235,
    -59.5979603554754912,
    14.1360979747417471,
    -0.491913816097620199,
    0.339946499848118887e-4,
    0.465236289270485756e-4,
    -0.983744753048795646e-4,
    0.158088703224378388e-3,
    -0.210264441724104883e-3,
    0.217439618115212643e-3,
    -0.164318106536763890e-3,
    0.844182239838527433e-4,
    -0.261908384015814087e-4,
    0.368991826595316234e-5,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  z -= 1;
  let base = 0.99999999999999709182;
  for (let i = 0; i < c.length; i++) {
    base += c[i] / (z + i + 1);
  }
  const t = z + c.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(base);
}

// Spatial partitioning grid for fast O(N) neighbor lookups
export class SpatialGrid {
  cellSize: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
  grid: number[][]; // stores agent indices

  constructor(width: number, height: number, cellSize: number) {
    this.width = Math.max(10, width);
    this.height = Math.max(10, height);
    this.cellSize = Math.max(10, cellSize);
    this.cols = Math.ceil(this.width / this.cellSize);
    this.rows = Math.ceil(this.height / this.cellSize);
    this.grid = Array.from({ length: this.cols * this.rows }, () => []);
  }

  clear() {
    for (let i = 0; i < this.grid.length; i++) {
      this.grid[i].length = 0;
    }
  }

  insert(index: number, x: number, y: number) {
    const col = Math.floor(clamp(x, 0, this.width - 1) / this.cellSize);
    const row = Math.floor(clamp(y, 0, this.height - 1) / this.cellSize);
    const cellIdx = row * this.cols + col;
    if (this.grid[cellIdx]) {
      this.grid[cellIdx].push(index);
    }
  }

  getNeighbors(x: number, y: number, radius: number): number[] {
    const results: number[] = [];
    const minCol = Math.max(0, Math.floor((x - radius) / this.cellSize));
    const maxCol = Math.min(this.cols - 1, Math.floor((x + radius) / this.cellSize));
    const minRow = Math.max(0, Math.floor((y - radius) / this.cellSize));
    const maxRow = Math.min(this.rows - 1, Math.floor((y + radius) / this.cellSize));

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const cellIdx = r * this.cols + c;
        const cell = this.grid[cellIdx];
        if (cell) {
          for (let i = 0; i < cell.length; i++) {
            results.push(cell[i]);
          }
        }
      }
    }
    return results;
  }
}

// Synchronize agent parameters with parameter distributions dynamically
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

    // Sync tau parameter
    if (isTauZeroDispersion) {
      a.tau = clamp(params.M_mean, 0.0, 1.0);
    } else {
      a.tau = betaQuantile(a.latentTauQuantile, alphaM, betaM, params.M_mean);
    }

    // Sync subjectMean parameter
    if (isEZeroVariance) {
      a.subjectMean = clamp(params.E_mean, 0.0, 1.0);
    } else {
      a.subjectMean = betaQuantile(a.latentEvidenceQuantile, alphaE, betaE, params.E_mean);
    }
  }
}

// Initializer for Agents population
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

    // Initial heading for persistent random walk
    const heading = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 0.8;

    // Position spread across arena with margin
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
      tau: 0.5,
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

  // Synchronize initial tau and subjectMean
  syncAgentParameters(agents, params);

  // Initialize estimates and beliefs
  for (let i = 0; i < count; i++) {
    const a = agents[i];
    a.estimate = a.subjectMean;
    const initialBelief = clamp(a.tau * 0.35 + a.subjectMean * 0.65 + (Math.random() - 0.5) * 0.05, 0.001, 0.999);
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

/**
 * Main Simulation Step Function implementing the exact user-specified scientific model:
 * 1. Geographic Movement:
 *    - G_random: persistent random walk
 *    - G_homo: pull toward same beliefs and repulsion from different beliefs
 *    - Nothing else affects movement.
 * 2. Social effect:
 *    - S_radius: homogeneous within this area (flat unweighted neighbor average).
 * 3. Motivation:
 *    - Beta distribution (M_mean, M_dispersion) defining τ_i.
 * 4. Evidence:
 *    - E_mean, E_mean_variance, E_ambiguity (hierarchical Beta model).
 * 5. Asymmetric Learning RL:
 *    - δ = e - Q; positive/negative errors scaled by τ_i.
 * 6. Beliefs:
 *    - B_social (social cohesion) + B_estimate (RL estimate grounding).
 */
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
        meanSubjectMean: 0.5,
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

  // Synchronize dynamic parameters (tau, subjectMean) across all agents
  syncAgentParameters(agents, params);

  // 1. Rebuild spatial partitioning grid
  grid.clear();
  for (let i = 0; i < n; i++) {
    grid.insert(i, agents[i].x, agents[i].y);
  }

  const sRadius = params.S_radius;
  const sRadiusSq = sRadius * sRadius;
  const sMotivation = params.S_motivation !== undefined ? params.S_motivation : 0.0;
  const gRegionSize = Math.max(20.0, params.G_region_size || 110.0);
  const gRegionSizeSq = gRegionSize * gRegionSize;

  const influenceLinks: { from: number; to: number; weight: number }[] = [];

  // Intermediate accumulator buffers
  const fx = new Float32Array(n);
  const fy = new Float32Array(n);
  const socialBeliefPull = new Float32Array(n);
  const neighborCounts = new Int32Array(n);
  const homoForceMagnitudes = new Float32Array(n);

  // Maximum search radius for spatial grid query
  const queryRadius = Math.max(sRadius, gRegionSize);
  const effectiveDt = dt * params.simulationSpeed;

  // 2. Spatial Neighbors, Social Effects & Movement Forces Loop
  for (let i = 0; i < n; i++) {
    const a = agents[i];
    const candidateIndices = grid.getNeighbors(a.x, a.y, queryRadius);

    let weightedBeliefSum = 0;
    let totalPeerWeight = 0;
    let countInSocialRadius = 0;

    let regionalPullX = 0;
    let regionalPullY = 0;
    let totalRegionalWeight = 0;

    for (let c = 0; c < candidateIndices.length; c++) {
      const j = candidateIndices[c];
      if (j === i) continue;

      const b = agents[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < 0.0001) continue;

      const dist = Math.sqrt(distSq);
      const normDx = dx / dist;
      const normDy = dy / dist;

      // -------------------------------------------------------------
      // A. GEOGRAPHIC MOVEMENT FORCES (Strictly G_region_size & G_homo)
      // "Calculate regional mean beliefs and have agent be attracted to regional
      //  beliefs which work with their own. S_radius shouldn't affect movement."
      // -------------------------------------------------------------
      // 1. Soft physical collision (only for immediate physical overlap)
      const minDist = (a.radius + b.radius) * 1.15;
      if (dist < minDist) {
        const sepMag = ((minDist - dist) / minDist) * 6.0;
        fx[i] -= normDx * sepMag;
        fy[i] -= normDy * sepMag;
      }

      // 2. Regional Mean Belief Attraction over G_region_size
      if (distSq <= gRegionSizeSq) {
        // Cohesion between agent's belief and peer's belief in the region:
        // +1.0 for identical beliefs, 0.0 for |ΔB|=0.5, -1.0 for opposite beliefs
        const beliefDiff = Math.abs(a.belief - b.belief);
        const cohesion = 1.0 - 2.0 * beliefDiff; // in [-1.0, +1.0]

        // Smooth distance falloff within regional window
        const distWeight = 1.0 - dist / gRegionSize;

        // Vector pointing in direction of compatible regional beliefs
        regionalPullX += normDx * cohesion * distWeight;
        regionalPullY += normDy * cohesion * distWeight;
        totalRegionalWeight += distWeight;
      }

      // -------------------------------------------------------------
      // B. SOCIAL EFFECT (Governed strictly by S_radius and S_motivation)
      // -------------------------------------------------------------
      if (distSq <= sRadiusSq) {
        countInSocialRadius++;

        // S_motivation:
        // "the degree by which the social cohesion effects is enlarged for unmotivated agents.
        // if it is at 1 - social effects decrease sharply for surrounding agents which have a motivation != 0.5.
        // if it is 0 they all have an equal effect."
        const peerTauDev = 2.0 * Math.abs(b.tau - 0.5); // 0 when b.tau = 0.5 (unmotivated), 1 when b.tau = 0 or 1 (motivated)
        const peerWeight = Math.max(0.0, 1.0 - sMotivation * peerTauDev);

        weightedBeliefSum += b.belief * peerWeight;
        totalPeerWeight += peerWeight;

        // Record a link for visual representation
        if (influenceLinks.length < 1500 && (i < j || Math.random() < 0.2)) {
          influenceLinks.push({ from: i, to: j, weight: peerWeight });
        }
      }
    }

    neighborCounts[i] = countInSocialRadius;

    // Agent's own receptivity / enlargement for unmotivated agents:
    const myTauDev = 2.0 * Math.abs(a.tau - 0.5); // 0 when unmotivated, 1 when polarized
    const myReceptivity = 1.0 + sMotivation * (1.0 - myTauDev);

    if (totalPeerWeight > 0.001) {
      const weightedConsensus = weightedBeliefSum / totalPeerWeight;
      socialBeliefPull[i] = (weightedConsensus - a.belief) * myReceptivity;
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

    // GEOGRAPHIC MOVEMENT: G_random
    // Update persistent heading angle
    const headingJitter = (Math.random() - 0.5) * Math.PI * (0.15 + params.G_random * 1.6);
    a.heading += headingJitter * effectiveDt * 6.0;

    // Persistent random walk velocity vector
    const walkSpeed = params.G_random * 3.5;
    fx[i] += Math.cos(a.heading) * walkSpeed;
    fy[i] += Math.sin(a.heading) * walkSpeed;
  }

  // 3. Movement Integration & Belief Updating
  const friction = 0.88;
  const maxSpeed = 1.0 + params.G_random * 3.5 + params.G_homo * 2.5;

  for (let i = 0; i < n; i++) {
    const a = agents[i];

    // --- MOVEMENT INTEGRATION ---
    a.vx = (a.vx + fx[i] * 0.16) * friction;
    a.vy = (a.vy + fy[i] * 0.16) * friction;

    // Clamp speed
    const speed = Math.hypot(a.vx, a.vy);
    if (speed > maxSpeed && speed > 0.001) {
      a.vx = (a.vx / speed) * maxSpeed;
      a.vy = (a.vy / speed) * maxSpeed;
    }

    a.x += a.vx * effectiveDt * 22.0;
    a.y += a.vy * effectiveDt * 22.0;

    // Arena boundary conditions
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
      // Wrap around
      if (a.x < 0) a.x += width;
      if (a.x > width) a.x -= width;
      if (a.y < 0) a.y += height;
      if (a.y > height) a.y -= height;
    }

    // Update trails
    if (Math.random() < 0.20) {
      a.trail.push({ x: a.x, y: a.y });
      if (a.trail.length > 10) {
        a.trail.shift();
      }
    }

    // --- ASYMMETRIC REINFORCEMENT LEARNING FOR ESTIMATE Q_i ---
    // Sample evidence observation e_{i,t} ~ Beta(subjectMean, E_ambiguity)
    let observation: number;
    if (params.E_ambiguity <= 0.005) {
      observation = a.subjectMean; // Zero ambiguity: exact deterministic observation
    } else {
      const { alpha: aObs, beta: bObs } = betaParamsFromMeanDispersion(a.subjectMean, params.E_ambiguity);
      observation = sampleBeta(aObs, bObs);
    }
    a.lastObservation = observation;

    // Prediction error: δ_{i,t} = e_{i,t} - Q_i(t)
    const predictionError = observation - a.estimate;
    a.lastPredictionError = predictionError;

    // Asymmetric learning rates modulated by motivation parameter τ_i:
    // If prediction error > 0 (positive evidence): learning rate scales with τ_i
    // If prediction error <= 0 (negative evidence): learning rate scales with (1 - τ_i)
    const baseAlpha = 0.22;
    let alphaEff = baseAlpha;
    if (predictionError > 0) {
      alphaEff = baseAlpha * 2.0 * a.tau;
    } else {
      alphaEff = baseAlpha * 2.0 * (1.0 - a.tau);
    }

    // Update RL Estimate Q_i
    const deltaQ = alphaEff * predictionError * effectiveDt * 10.0;
    a.estimate = clamp(a.estimate + deltaQ, 0.0001, 0.9999);

    // --- BELIEFS INTEGRATION ---
    // "B_social: magnitude of the social effect on beliefs (social cohesion)"
    // "B_estimate: magnitude of the estimates on beliefs"
    if (!a.isStubborn) {
      const dSocial = socialBeliefPull[i] * params.B_social;
      const dEstimate = (a.estimate - a.belief) * params.B_estimate;

      const totalDeltaBelief = (dSocial + dEstimate) * effectiveDt * 12.0;
      a.belief = clamp(a.belief + totalDeltaBelief, 0.0001, 0.9999);

      a.lastSocialPull = dSocial;
      a.lastEstimatePull = dEstimate;
      a.lastHomoForce = homoForceMagnitudes[i];
      a.neighborCount = neighborCounts[i];

      // History tracking
      if (Math.random() < 0.12) {
        a.beliefHistory.push(a.belief);
        if (a.beliefHistory.length > 40) a.beliefHistory.shift();

        a.estimateHistory.push(a.estimate);
        if (a.estimateHistory.length > 40) a.estimateHistory.shift();
      }
    }
  }

  // 4. Compute Aggregate Statistics
  let sumBelief = 0;
  let sumEstimate = 0;
  let sumTau = 0;
  let sumSubjectMean = 0;
  let sumBeliefLowTau = 0;
  let countLowTau = 0;
  let sumBeliefHighTau = 0;
  let countHighTau = 0;
  let sumEstLowTau = 0;
  let sumEstHighTau = 0;
  let totalNeighbors = 0;

  const beliefs: number[] = new Array(n);
  const estimates: number[] = new Array(n);
  const taus: number[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const b = agents[i].belief;
    const est = agents[i].estimate;
    const t = agents[i].tau;
    const sm = agents[i].subjectMean;

    beliefs[i] = b;
    estimates[i] = est;
    taus[i] = t;

    sumBelief += b;
    sumEstimate += est;
    sumTau += t;
    sumSubjectMean += sm;
    totalNeighbors += neighborCounts[i];

    if (t < 0.45) {
      sumBeliefLowTau += b;
      sumEstLowTau += est;
      countLowTau++;
    } else if (t > 0.55) {
      sumBeliefHighTau += b;
      sumEstHighTau += est;
      countHighTau++;
    }
  }

  const meanBelief = sumBelief / n;
  const meanEstimate = sumEstimate / n;
  const meanTau = sumTau / n;
  const meanSubjectMean = sumSubjectMean / n;

  const meanBeliefLowTau = countLowTau > 0 ? sumBeliefLowTau / countLowTau : meanBelief;
  const meanBeliefHighTau = countHighTau > 0 ? sumBeliefHighTau / countHighTau : meanBelief;
  const meanEstLowTau = countLowTau > 0 ? sumEstLowTau / countLowTau : meanEstimate;
  const meanEstHighTau = countHighTau > 0 ? sumEstHighTau / countHighTau : meanEstimate;

  // Standard deviation & Pearson correlation r(tau, belief) and r(tau, estimate)
  let varBeliefSum = 0;
  let varTauSum = 0;
  let varEstSum = 0;
  let covTauBeliefSum = 0;
  let covTauEstSum = 0;

  for (let i = 0; i < n; i++) {
    const diffB = beliefs[i] - meanBelief;
    const diffT = taus[i] - meanTau;
    const diffE = estimates[i] - meanEstimate;

    varBeliefSum += diffB * diffB;
    varTauSum += diffT * diffT;
    varEstSum += diffE * diffE;

    covTauBeliefSum += diffB * diffT;
    covTauEstSum += diffE * diffT;
  }

  const stdevBelief = Math.sqrt(varBeliefSum / n);
  const stdevTau = Math.sqrt(varTauSum / n);
  const stdevEst = Math.sqrt(varEstSum / n);

  const tauBeliefCorr = (stdevBelief > 0.001 && stdevTau > 0.001)
    ? clamp(covTauBeliefSum / (n * stdevBelief * stdevTau), -1, 1)
    : 0;

  const tauEstCorr = (stdevEst > 0.001 && stdevTau > 0.001)
    ? clamp(covTauEstSum / (n * stdevEst * stdevTau), -1, 1)
    : 0;

  // Polarization Index
  let polarizationSum = 0;
  for (let i = 0; i < n; i++) {
    polarizationSum += Math.abs(beliefs[i] - 0.5) * 2.0;
  }
  const polarizationIndex = clamp((polarizationSum / n) * (stdevBelief > 0.15 ? 1.0 : 0.6), 0, 1);

  // Spatial clustering & homophily index within S_radius
  let spatialNumerator = 0;
  let spatialWeightTotal = 0;
  let homophilyNumerator = 0;

  if (stdevBelief > 0.001) {
    for (let l = 0; l < influenceLinks.length; l++) {
      const link = influenceLinks[l];
      const diffA = agents[link.from].belief - meanBelief;
      const diffB = agents[link.to].belief - meanBelief;
      spatialNumerator += link.weight * diffA * diffB;
      spatialWeightTotal += link.weight;

      const sim = 1.0 - Math.abs(agents[link.from].belief - agents[link.to].belief);
      homophilyNumerator += link.weight * sim;
    }
  }

  const spatialClusteringIndex = spatialWeightTotal > 0 && stdevBelief > 0.001
    ? clamp(spatialNumerator / (spatialWeightTotal * (stdevBelief * stdevBelief)), -1, 1)
    : 0;

  const homophilyIndex = spatialWeightTotal > 0 ? (homophilyNumerator / spatialWeightTotal) : 0.5;

  // Median belief
  const sortedBeliefs = [...beliefs].sort((a, b) => a - b);
  const medianBelief = n % 2 === 0
    ? (sortedBeliefs[n / 2 - 1] + sortedBeliefs[n / 2]) / 2
    : sortedBeliefs[Math.floor(n / 2)];

  const stats: SimulationStats = {
    step: 0,
    time: 0,
    meanBelief,
    medianBelief,
    meanEstimate,
    meanTau,
    meanSubjectMean,
    meanBeliefLowTau,
    meanBeliefHighTau,
    meanEstimateLowTau: meanEstLowTau,
    meanEstimateHighTau: meanEstHighTau,
    tauBeliefCorrelation: tauBeliefCorr,
    tauEstimateCorrelation: tauEstCorr,
    standardDeviation: stdevBelief,
    polarizationIndex,
    spatialClusteringIndex,
    homophilyIndex,
    averageNeighborCount: totalNeighbors / n,
    trueEvidenceDiscrepancy: Math.abs(meanBelief - params.E_mean),
  };

  return { stats, influenceLinks };
}
