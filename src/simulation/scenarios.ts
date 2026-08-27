import { SimulationParameters, UserScenario } from '../types';

export const STARTER_SCENARIOS: UserScenario[] = [
  {
    id: 'starter-homophily-sorting',
    name: 'Belief Homophily Sorting',
    description: 'High G_homo pulls agents with similar beliefs toward compatible regional belief enclaves, creating macro-regional separation without rigid clumping.',
    createdAt: 1700000000000,
    params: {
      G_random: 0.25,
      G_homo: 0.80,
      G_region_size: 120,
      S_radius: 65,
      S_motivation: 0.40,
      M_mean: 0.50,
      M_dispersion: 0.40,
      M_unbiased_autonomy: 0.00,
      E_mean: 0.50,
      E_mean_variance: 0.25,
      E_ambiguity: 0.30,
      B_social_weight: 0.65,
      B_update_speed: 0.50,
      B_social: 0.70,
      B_estimate: 0.35,
      agentCount: 160,
      simulationSpeed: 1.0,
      boundaryMode: 'bounce',
    },
  },
  {
    id: 'starter-motivated-echo-chambers',
    name: 'Asymmetric RL & Motivated Divergence',
    description: 'Bimodal distribution of motivation parameter τ creates asymmetric RL learning. Agents with high τ rapidly assimilate positive evidence, while low τ agents assimilate negative evidence.',
    createdAt: 1700000001000,
    params: {
      G_random: 0.35,
      G_homo: 0.60,
      G_region_size: 110,
      S_radius: 60,
      S_motivation: 0.80,
      M_mean: 0.50,
      M_dispersion: 0.75, // High dispersion across population
      M_unbiased_autonomy: 0.00,
      E_mean: 0.60,
      E_mean_variance: 0.20,
      E_ambiguity: 0.45,
      B_social_weight: 0.40,
      B_update_speed: 0.60,
      B_social: 0.50,
      B_estimate: 0.75,
      agentCount: 170,
      simulationSpeed: 1.0,
      boundaryMode: 'bounce',
    },
  },
  {
    id: 'starter-truth-convergence',
    name: 'Empirical Truth Convergence',
    description: 'High B_estimate and low evidence ambiguity enable asymmetric RL to overcome confirmation bias and pull the entire population toward the ground-truth evidence E_mean.',
    createdAt: 1700000002000,
    params: {
      G_random: 0.65,
      G_homo: 0.15,
      G_region_size: 100,
      S_radius: 60,
      S_motivation: 0.20,
      M_mean: 0.50,
      M_dispersion: 0.30,
      M_unbiased_autonomy: 0.50,
      E_mean: 0.80,
      E_mean_variance: 0.10,
      E_ambiguity: 0.12,
      B_social_weight: 0.25,
      B_update_speed: 0.50,
      B_social: 0.30,
      B_estimate: 0.90,
      agentCount: 160,
      simulationSpeed: 1.0,
      boundaryMode: 'bounce',
    },
  },
  {
    id: 'starter-random-walk-diffusion',
    name: 'High Random Walk Mixing',
    description: 'Dominant G_random persistent walk breaks up enclaves and continuously reshuffles the population, exposing agents to diverse peers throughout the arena.',
    createdAt: 1700000003000,
    params: {
      G_random: 0.90,
      G_homo: 0.10,
      G_region_size: 110,
      S_radius: 70,
      S_motivation: 0.10,
      M_mean: 0.50,
      M_dispersion: 0.35,
      M_unbiased_autonomy: 0.00,
      E_mean: 0.65,
      E_mean_variance: 0.20,
      E_ambiguity: 0.25,
      B_social_weight: 0.55,
      B_update_speed: 0.50,
      B_social: 0.60,
      B_estimate: 0.50,
      agentCount: 160,
      simulationSpeed: 1.0,
      boundaryMode: 'bounce',
    },
  },
];

const STORAGE_KEY = 'social_influence_user_scenarios_v3';

export function loadSavedScenarios(): UserScenario[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return STARTER_SCENARIOS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return STARTER_SCENARIOS;
  } catch (e) {
    console.error('Failed to load saved scenarios from localStorage:', e);
    return STARTER_SCENARIOS;
  }
}

export function saveScenariosToStorage(scenarios: UserScenario[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scenarios));
  } catch (e) {
    console.error('Failed to save scenarios to localStorage:', e);
  }
}

export function exportScenarioToJson(scenario: UserScenario): void {
  const jsonStr = JSON.stringify(scenario, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const sanitizedName = scenario.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `scenario-${sanitizedName || 'config'}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAllScenariosToJson(scenarios: UserScenario[]): void {
  const jsonStr = JSON.stringify(scenarios, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `social-influence-scenarios-export.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
