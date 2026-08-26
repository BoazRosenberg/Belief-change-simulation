export interface Agent {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number; // For persistent random walk (G_random)
  radius: number;
  
  // Belief between 0.0 (pitch black) and 1.0 (pure white)
  belief: number;
  
  // Motivation parameter τ sampled from Beta(M_mean, M_dispersion)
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
  // 1. Geographic movement parameters
  G_random: number;        // [0, 1] degree of movement in random directions (persistent random walk)
  G_homo: number;          // [0, 1] strength of pull towards regions with compatible beliefs & repulsion from incompatible
  G_region_size: number;   // [30, 250] px spatial scale / radius for regional mean belief calculation

  // 2. Social effect
  S_radius: number;        // [15, 250] radius of the social effect (homogeneous within this area)
  S_motivation: number;    // [0, 1] degree by which social cohesion effects are enlarged for unmotivated agents & decreased for motivated peers

  // 3. Motivation
  M_mean: number;          // [0.01, 0.99] mean of the motivation beta distribution
  M_dispersion: number;    // [0.01, 0.95] dispersion of the motivation beta distribution (variance fraction)

  // 4. Evidence
  E_mean: number;          // [0.01, 0.99] the true evidence (mean of the beta distribution for subject-level means)
  E_mean_variance: number; // [0.01, 0.95] the dispersion of the beta distribution for subject-level means
  E_ambiguity: number;     // [0.01, 0.95] the subject-level dispersion of evidence (Beta distribution with subject-level mean)

  // 5. Beliefs
  B_social: number;        // [0, 1] magnitude of the social effect on beliefs (social cohesion)
  B_estimate: number;      // [0, 1] magnitude of the estimates on beliefs

  // 6. System & Engine
  agentCount: number;      // [20, 400] population size
  simulationSpeed: number; // [0.1, 3.0] time step multiplier
  boundaryMode: 'bounce' | 'wrap';
}

export interface SimulationStats {
  step: number;
  time: number;
  meanBelief: number;
  medianBelief: number;
  meanEstimate: number;
  meanTau: number;
  meanSubjectMean: number;
  meanBeliefLowTau: number;     // for agents with tau < 0.45
  meanBeliefHighTau: number;    // for agents with tau > 0.55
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
