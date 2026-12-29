import { rng } from './skin';
import type { SelfTest } from './clinical/types';

// Small pure helpers for anything followed over months and years. Deterministic: the same seed gives the same patient.

/** Seeded normal numbers with mean 0 and SD 1. */
export function normals(seed: number) { const R = rng(seed); return () => Math.sqrt(-2 * Math.log(Math.max(1e-9, R()))) * Math.cos(2 * Math.PI * R()); }

/** A value moving from `from` to `to` with a half-life; same time unit for t and half. */
export const approach = (from: number, to: number, half: number, t: number) => (t <= 0 ? from : to + (from - to) * Math.pow(0.5, t / Math.max(1e-6, half)));

/** Reference change value in percent: the smallest difference between two results that chance rarely explains.
 *  cva = analytic CV, cvi = within-person biologic CV, both in percent. z 1.96 for two-sided 95%. */
export const rcv = (cva: number, cvi: number, z = 1.96) => Math.SQRT2 * z * Math.sqrt(cva * cva + cvi * cvi);

/** Repeated readings around a true course: noise sd, optional slow drift per step. */
export function readings(seed: number, times: number[], truth: (t: number) => number, sd: number, round = 1): [number, number][] {
  const N = normals(seed); const k = Math.pow(10, round); return times.map((t) => [t, Math.round((truth(t) + N() * sd) * k) / k]);
}
/** Least-squares slope and intercept of points [x, y]; slope 0 when it cannot be worked out. */
export function fit(pts: [number, number][]) {
  const n = pts.length; if (n < 2) return { slope: 0, at0: pts[0]?.[1] ?? 0 };
  const mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0); const slope = sxx ? pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / sxx : 0;
  return { slope, at0: my - slope * mx };
}
/** Mean of n readings: how much the noise shrinks. */
export const sem = (sd: number, n: number) => sd / Math.sqrt(Math.max(1, n));
export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

export const TESTS: SelfTest[] = [
  ['half-life: 100 to 0 after 2 half-lives', approach(100, 0, 3, 6), 25, 0.001],
  ['reference change value, CVa 2, CVi 5', rcv(2, 5), 14.93, 0.02],
  ['slope of a straight line', fit([[0, 60], [1, 57], [2, 54]]).slope, -3, 0.001],
  ['mean of 4 readings, SD 8', sem(8, 4), 4, 0.001],
];
