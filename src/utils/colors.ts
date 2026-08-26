/**
 * Scientific Color Scales for Belief & Motivation
 *
 * Belief: 0 (Red) -> 0.5 (Purple) -> 1.0 (Blue)
 * Represents the agent's actual current belief state.
 *
 * Motivation: 0 (Red) -> 0.5 (Gray) -> 1.0 (Blue)
 * Represents the agent's directional cognitive motivation parameter τ.
 */

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getBeliefRgb(b: number): [number, number, number] {
  const safeB = clamp(b, 0, 1);
  if (safeB <= 0.5) {
    const t = safeB / 0.5;
    // Red [239, 68, 68] to Purple [168, 85, 247]
    const r = Math.round(239 * (1 - t) + 168 * t);
    const g = Math.round(68 * (1 - t) + 85 * t);
    const blue = Math.round(68 * (1 - t) + 247 * t);
    return [r, g, blue];
  } else {
    const t = (safeB - 0.5) / 0.5;
    // Purple [168, 85, 247] to Blue [59, 130, 246]
    const r = Math.round(168 * (1 - t) + 59 * t);
    const g = Math.round(85 * (1 - t) + 130 * t);
    const blue = Math.round(247 * (1 - t) + 246 * t);
    return [r, g, blue];
  }
}

export function getBeliefHex(b: number): string {
  const [r, g, blue] = getBeliefRgb(b);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${blue.toString(16).padStart(2, '0')}`;
}

export function getBeliefCss(b: number, alpha = 1): string {
  const [r, g, blue] = getBeliefRgb(b);
  if (alpha >= 1) {
    return `rgb(${r}, ${g}, ${blue})`;
  }
  return `rgba(${r}, ${g}, ${blue}, ${alpha})`;
}

export function getMotivationRgb(tau: number): [number, number, number] {
  const safeTau = clamp(tau, 0, 1);
  if (safeTau <= 0.5) {
    const t = safeTau / 0.5;
    // Red [239, 68, 68] to Neutral Gray [156, 163, 175]
    const r = Math.round(239 * (1 - t) + 156 * t);
    const g = Math.round(68 * (1 - t) + 163 * t);
    const blue = Math.round(68 * (1 - t) + 175 * t);
    return [r, g, blue];
  } else {
    const t = (safeTau - 0.5) / 0.5;
    // Neutral Gray [156, 163, 175] to Blue [59, 130, 246]
    const r = Math.round(156 * (1 - t) + 59 * t);
    const g = Math.round(163 * (1 - t) + 130 * t);
    const blue = Math.round(175 * (1 - t) + 246 * t);
    return [r, g, blue];
  }
}

export function getMotivationHex(tau: number): string {
  const [r, g, blue] = getMotivationRgb(tau);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${blue.toString(16).padStart(2, '0')}`;
}

export function getMotivationCss(tau: number, alpha = 1): string {
  const [r, g, blue] = getMotivationRgb(tau);
  if (alpha >= 1) {
    return `rgb(${r}, ${g}, ${blue})`;
  }
  return `rgba(${r}, ${g}, ${blue}, ${alpha})`;
}
