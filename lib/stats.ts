/**
 * Numerical math engine for luck calculation.
 * Closed-form implementations of normal CDF and chi-square survival function.
 */

export const RARITY_ORDER = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
] as const;

export type Rarity = (typeof RARITY_ORDER)[number];

/**
 * P(Z <= z) for a standard normal distribution.
 * Uses erf(z/sqrt2) = P(1/2, z^2/2) via the lower incomplete gamma function.
 */
export function normalCdf(z: number): number {
  if (isNaN(z)) return 0.5;
  const p = lowerIncompleteGamma(0.5, (z * z) / 2);
  return z >= 0 ? 0.5 * (1 + p) : 0.5 * (1 - p);
}

/** Regularised lower incomplete gamma P(a, x) by series expansion. */
function lowerGammaSeries(a: number, x: number): number {
  let ap = a;
  let total = 1 / a;
  let delta = total;
  for (let i = 0; i < 1000; i++) {
    ap += 1;
    delta *= x / ap;
    total += delta;
    if (Math.abs(delta) < Math.abs(total) * 1e-14) break;
  }
  return total * Math.exp(-x + a * Math.log(x) - logGamma(a));
}

/** Regularised upper incomplete gamma Q(a, x) by continued fraction. */
function upperGammaCf(a: number, x: number): number {
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = b !== 0 ? 1 / b : 1 / tiny;
  let h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-14) break;
  }
  return h * Math.exp(-x + a * Math.log(x) - logGamma(a));
}

/** Lanczos approximation, g=7, n=9. */
function logGamma(z: number): number {
  const g = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zz = z - 1;
  let x = g[0];
  for (let i = 1; i < 9; i++) x += g[i] / (zz + i);
  const t = zz + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (zz + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Regularised lower incomplete gamma P(a, x). */
function lowerIncompleteGamma(a: number, x: number): number {
  if (x <= 0) return 0;
  return x < a + 1 ? lowerGammaSeries(a, x) : 1 - upperGammaCf(a, x);
}

/** P(X > stat) for chi-square with df degrees of freedom. */
export function chi2Sf(stat: number, df: number): number {
  if (df <= 0 || stat <= 0) return 1;
  const a = df / 2;
  const x = stat / 2;
  return x >= a + 1 ? upperGammaCf(a, x) : 1 - lowerGammaSeries(a, x);
}

/** Inverse normal CDF (probit function) via Beasley-Springer-Moro rational approximation */
export function normalInv(p: number): number {
  if (isNaN(p) || p <= 0) return -6;
  if (p >= 1) return 6;
  if (p === 0.5) return 0;

  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];

  const q = p < 0.5 ? p : 1 - p;
  let r: number;
  if (q > 0.02425) {
    const u = q - 0.5;
    const v = u * u;
    r = u * (((((a[0] * v + a[1]) * v + a[2]) * v + a[3]) * v + a[4]) * v + a[5]) /
            (((((b[0] * v + b[1]) * v + b[2]) * v + b[3]) * v + b[4]) * v + 1);
  } else {
    const v = Math.sqrt(-2 * Math.log(q));
    r = (((((c[0] * v + c[1]) * v + c[2]) * v + c[3]) * v + c[4]) * v + c[5]) /
        ((((d[0] * v + d[1]) * v + d[2]) * v + d[3]) * v + 1);
  }
  return p < 0.5 ? -Math.abs(r) : Math.abs(r);
}
