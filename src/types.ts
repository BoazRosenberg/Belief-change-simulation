export interface Agent {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number; // For persistent random walk (G_random)
  radius: number;
  
  // Belief between 0.0 (red / extreme left) and 1.0 (blue / extreme right)
  belief: number;
  
  // Motivation parameter τ in [0.0, 1.0]
  // 0.0 = Unbiased / Objective (symmetric RL learning: alpha+ = alpha- = alpha0)
  // 1.0 = Strong motivation to believe 0 (ignores positive evidence: alpha+ = 0, alpha- = 2*alpha0)
  tau: number;
  
  // Subject-level true mean evidence sampled from Beta(E_mean, E_mean_variance)
  subjectMean: number;
  
  // Agent's internal estimate Q_i updated via asymmetric RL algorithm
  estimate: number;
  
  // Latest evidence observation drawn from Beta(subjectMean, E_ambiguity)
  lastObservation: number;
  
  // Latest prediction error: δ = e - Q
  lastPredictionError: number;
  
  // Historical tracks
  beliefHistory: number[];
  estimateHistory: number[];
  
  // Visual trail
  trail: { x: number; y: number }[];

  // Diagnostic tracking for inspector
  lastSocialPull: number;
  lastEstimatePull: number;
  lastHomoForce: number;
  neighborCount: number;
  isStubborn?: boolean;

  // Latent quantile ranks for smooth dynamic parameter distribution synchronization
  latentTauQuantile?: number;
  latentEvidenceQuantile?: number;
}

export interface SimulationParameters {
  // 1. Geographic movement parameters (Spatial Arena)
  G_random: number;        // [0, 1] degree of movement in random directions (persistent random walk)
  G_homo: number;          // [0, 1] strength of pull towards regions with compatible beliefs & repulsion from incompatible
  G_region_size: number;   // [30, 250] px spatial scale / radius for regional mean belief calculation

  // 2. Social effect
  S_radius: number;        // [15, 250] radius of the social effect (homogeneous within this area in Spatial tab)
  S_motivation: number;    // [0, 1] degree by which unbiased agents (tau=0.0) are overweighted in social norm; at 1.0, uniquely determined by least-biased agent

  // 3. Motivation
  M_mean: number;          // [0.0, 1.0] mean of the motivation parameter (0.0 = unbiased, 1.0 = strong bias to 0)
  M_dispersion: number;    // [0.0, 0.95] dispersion of the motivation distribution
  M_unbiased_autonomy: number; // [0.0, 1.0] diminished social effect for unbiased agents (0 = standard, 1 = unbiased rely solely on estimates)

  // 4. Evidence
  E_mean: number;          // [0.01, 0.99] the true evidence (mean of the beta distribution for subject-level means)
  E_mean_variance: number; // [0.0, 0.95] the dispersion of the beta distribution for subject-level means
  E_ambiguity: number;     // [0.0, 0.95] the subject-level dispersion of evidence (Beta distribution with subject-level mean)

  // 5. Beliefs
  B_social_weight: number; // [0.0, 1.0] relative effect (0 = only estimate, 1 = only social)
  B_update_speed: number;  // [0.05, 1.0] general speed of belief update
  B_social?: number;       // Legacy compatibility
  B_estimate?: number;     // Legacy compatibility

  // 6. System & Engine
  agentCount: number;      // [20, 400] population size
  simulationSpeed: number; // [0.1, 3.0] time step multiplier
  boundaryMode: 'bounce' | 'wrap';
}

// Simple Society (Network View) parameters & data types
export interface NetworkAgent {
  id: number;
  label: string;
  tau: number;               // [0.0, 1.0] (0.0 = unbiased, 1.0 = strongly biased to 0)
  belief: number;            // [0.0, 1.0]
  estimate: number;          // [0.0, 1.0]
  subjectMean: number;       // [0.0, 1.0]
  lastObservation: number;
  lastPredictionError: number;
  lastSocialPull: number;
  lastEstimatePull: number;
  isStubborn: boolean;
  history: { step: number; belief: number; estimate: number }[];
  x?: number;                // Canvas rendering position
  y?: number;
  vx?: number;
  vy?: number;
}

export interface NetworkEdge {
  source: number;
  target: number;
  weight?: number;
}

export type NetworkTopologyType = 'fully_connected' | 'parametric' | 'custom';
export type DegreeDistributionType = 'regular' | 'random' | 'scale_free';
export type TauConfigMode = 'baseline_outliers' | 'distribution' | 'custom';
export type NetworkLayoutType = 'force_directed' | 'circular';

export interface NetworkSocietyConfig {
  agentCount: number;                 // 2 to 20
  topologyType: NetworkTopologyType;
  avgDegree: number;                  // 1 to N-1
  degreeDistribution: DegreeDistributionType;
  edges: NetworkEdge[];               // Explicit adjacency edge list
  layoutType: NetworkLayoutType;      // 'force_directed' (connection-based) | 'circular'
  
  // Shared cognitive & evidence parameters (Identical to Individual Agent)
  E_mean: number;                     // [0.0, 1.0] true evidence mean
  E_ambiguity: number;                // [0.0, 1.0] evidence ambiguity
  E_mean_variance: number;            // [0.0, 0.95] variance in mean between individuals
  B_social_weight: number;            // [0.0, 1.0] relative effect (0 = only estimate, 1 = only social)
  B_update_speed: number;             // [0.05, 1.0] general speed of belief update
  learningRate: number;               // base alpha
  speed: number;

  // Hyperparameters for Motivation (τ) - the ONLY difference between agents in Simple Society
  tauConfigMode: TauConfigMode;
  baselineTau: number;                // e.g. 0.00 (unbiased)
  outlierCount: number;               // e.g. 2 agents
  outlierTau: number;                 // e.g. 1.00 (strongly biased to 0)
  M_mean: number;                     // [0.0, 1.0]
  M_dispersion: number;               // [0.0, 0.95]
  M_unbiased_autonomy: number;        // [0.0, 1.0] diminished social effect for unbiased agents
  S_motivation: number;               // [0.0, 1.0] overweighting of unbiased agents (extreme = uniquely least-biased)
  customTaus?: number[];              // Optional direct per-agent tau array

  B_social?: number;                  // Legacy compatibility
  B_estimate?: number;                // Legacy compatibility
}

// Individual Agent laboratory parameters & state
export interface IndividualAgentConfig {
  evidenceMean: number;       // [0.0, 1.0]
  evidenceAmbiguity: number;  // [0.0, 1.0]
  tau: number;                // [0.0, 1.0] (0.0 = unbiased, 1.0 = strong bias to 0)
  M_unbiased_autonomy?: number; // [0.0, 1.0] diminished social effect for unbiased agents
  socialNorm: number;         // [0.0, 1.0] external social norm
  B_social_weight: number;    // [0.0, 1.0] relative weight (0 = only estimate, 1 = only social)
  B_update_speed: number;     // [0.05, 1.0] general speed of belief update
  baseAlpha: number;          // [0.05, 0.6] base learning rate
  speed: number;
  B_social?: number;          // Legacy compatibility
  B_estimate?: number;        // Legacy compatibility
}

export interface IndividualAgentState {
  step: number;
  belief: number;
  estimate: number;
  lastObservation: number;
  lastPredictionError: number;
  effectiveAlpha: number;
  lastSocialPull: number;
  lastEstimatePull: number;
  recentObservations: { id: number; value: number; error: number; step: number }[];
  history: { step: number; belief: number; estimate: number; observation: number; socialNorm: number; trueEvidence: number }[];
}

export type AppTab = 'individual' | 'network' | 'spatial';

export interface SimulationStats {
  step: number;
  time: number;
  meanBelief: number;
  medianBelief: number;
  meanEstimate: number;
  meanTau: number;
  meanSubjectMean: number;
  meanBeliefLowTau: number;     // for biased agents with tau < 0.25
  meanBeliefHighTau: number;    // for unbiased agents with tau >= 0.40
  meanEstimateLowTau: number;
  meanEstimateHighTau: number;
  tauBeliefCorrelation: number; // Pearson r between tau and belief
  tauEstimateCorrelation: number; // Pearson r between tau and RL estimate
  standardDeviation: number;
  polarizationIndex: number;    // bimodality / spread
  spatialClusteringIndex: number;
  homophilyIndex: number;       // peer similarity within S_radius
  averageNeighborCount: number;
  trueEvidenceDiscrepancy: number; // |meanBelief - E_mean|
}

export interface TimeSeriesPoint {
  time: number;
  meanBelief: number;
  meanEstimate: number;
  meanLowTau: number;
  meanHighTau: number;
  trueEvidence: number;
  polarization: number;
}

export interface UserScenario {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  params: SimulationParameters;
}

export interface ViewOptions {
  showLinks: boolean;
  showRadii: boolean;
  showTauRings: boolean;
  showTrails: boolean;
  showVectors: boolean;
  colorMode: 'belief' | 'estimate' | 'disagreement' | 'tau';
}
