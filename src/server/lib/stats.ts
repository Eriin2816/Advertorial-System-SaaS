/**
 * Minimal significance testing for A/B experiments (Module 10, Phase 4).
 * Two-proportion z-test, one-sided. No dependencies; standard
 * Abramowitz–Stegun erf approximation (|error| < 1.5e-7).
 */

function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) *
      t +
      0.254829592) *
      t *
      Math.exp(-ax * ax);
  return sign * y;
}

/** Standard normal CDF. */
function phi(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

export interface TwoProportionResult {
  /** z-score of leader vs runner-up (positive when a leads b). */
  z: number;
  /** One-sided p-value for "a's rate > b's rate". */
  pValue: number;
  /** Confidence that a truly beats b, in percent (0–100). */
  confidence: number;
}

/**
 * One-sided two-proportion z-test: does variant A convert better than B?
 * Returns null when a test isn't meaningful (no samples, or zero pooled
 * variance — e.g. both at 0% or both at 100%).
 */
export function twoProportionTest(
  successesA: number,
  totalA: number,
  successesB: number,
  totalB: number,
): TwoProportionResult | null {
  if (totalA <= 0 || totalB <= 0) return null;
  const pA = successesA / totalA;
  const pB = successesB / totalB;
  const pooled = (successesA + successesB) / (totalA + totalB);
  const variance = pooled * (1 - pooled) * (1 / totalA + 1 / totalB);
  if (variance <= 0) return null;

  const z = (pA - pB) / Math.sqrt(variance);
  const pValue = 1 - phi(z);
  return {
    z: Math.round(z * 1000) / 1000,
    pValue: Math.round(pValue * 10000) / 10000,
    confidence: Math.round((1 - pValue) * 1000) / 10,
  };
}
