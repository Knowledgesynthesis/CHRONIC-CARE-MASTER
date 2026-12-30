import type { SelfTest } from './types';
import { rng } from '../skin';
import { clamp, fit, normals, rcv, sem } from '../longrun';

// Reading numbers over time: noise, home logs, targets, recheck dates. Pure functions, no React.
export { clamp, fit, rcv, sem };
const pick = <T,>(R: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];
const to = (v: number, d: number) => Number(v.toFixed(d));

/* ───────────── noise: reference change value ───────────── */
export interface Lab { id: string; name: string; unit: string; cva: number; cvi: number; d: number; lo: number; hi: number; mid: number; src: string; ratio?: [number, number]; why: string }
export const LABS: Lab[] = [
  { id: 'a1c', name: 'A1c', unit: '%', cva: 2, cvi: 1.7, d: 1, lo: 5.5, hi: 11, mid: 7.4, src: 'nm-a1cvar', why: 'Red cells average the glucose for you, so biology adds little noise. In people with diabetes the A1c truly moves more over a year than this.' },
  { id: 'hb', name: 'Hemoglobin', unit: ' g/dL', cva: 0.5, cvi: 2.74, d: 1, lo: 7.5, hi: 16, mid: 11.8, src: 'nm-hb', why: 'Held steady by the body. A drop of 1 g/dL is close to the edge of noise.' },
  { id: 'cr', name: 'Creatinine', unit: ' mg/dL', cva: 1.1, cvi: 4.4, d: 2, lo: 0.6, hi: 2.6, mid: 1.2, src: 'nm-creat', why: 'Steady in health. A cooked-meat meal, dehydration and a different lab method each move it.' },
  { id: 'k', name: 'Potassium', unit: ' mmol/L', cva: 2.3, cvi: 4.6, d: 1, lo: 3.3, hi: 5.6, mid: 4.5, src: 'nm-westgard', why: 'A small noise in percent, but the safe range is narrow. Broken red cells in the tube push it up.' },
  { id: 'ldl', name: 'LDL cholesterol', unit: ' mg/dL', cva: 3.9, cvi: 7.8, d: 0, lo: 45, hi: 200, mid: 104, src: 'nm-lipid', why: 'Eight in a hundred up or down, week to week, with nothing changed.' },
  { id: 'fer', name: 'Ferritin', unit: ' ng/mL', cva: 7.1, cvi: 14.2, d: 0, lo: 12, hi: 300, mid: 46, src: 'nm-westgard', why: 'Swings by itself and jumps with any infection or inflammation.' },
  { id: 'tsh', name: 'TSH', unit: ' mIU/L', cva: 9.7, cvi: 19.3, d: 1, lo: 0.6, hi: 12, mid: 3.2, src: 'nm-westgard', why: 'High at night and low by day, so the hour of the blood draw alone changes it.' },
  { id: 'acr', name: 'Urine albumin ratio', unit: ' mg/g', cva: 0, cvi: 48.8, d: 0, lo: 15, hi: 400, mid: 62, src: 'nm-acr', ratio: [0.26, 3.78], why: 'The noisiest common test: a repeat can be a quarter of the first or nearly four times it.' },
];
export const labOf = (id: string) => LABS.find((l) => l.id === id) ?? LABS[0];
/** Range in which a second result still fits chance alone (95%). */
export function chanceRange(l: Lab, old: number): [number, number] {
  if (l.ratio) return [old * l.ratio[0], old * l.ratio[1]];
  const p = rcv(l.cva, l.cvi) / 100; return [Math.max(0, old * (1 - p)), old * (1 + p)];
}
export type Call = 'noise' | 'real' | 'repeat';
export interface ChangeCase { lab: Lab; old: number; now: number; days: number; who: string; note: string; call: Call; trap: string }
const WHO = ['Ana, 9', 'Marcus, 15', 'Priya, 34', 'Dwayne, 52', 'Rosa, 61', 'Ken, 70', 'Fatima, 45', 'Leo, 12', 'Grace, 83', 'Omar, 28'];
const TRAPS: Record<string, string> = {
  a1c: 'Two units of blood were given three weeks ago.', hb: 'The new sample was drawn after a day of vomiting, before any fluid.', cr: 'The new sample went to another laboratory with another method.',
  k: 'The laboratory notes: sample hemolyzed.', ldl: 'The new sample was drawn on day 3 of a hospital stay for pneumonia.', fer: 'The new sample was drawn during a fever.', tsh: 'The new sample was drawn at 3 am in the emergency department; the old one at 10 am.', acr: 'The new sample was taken the morning after a hard race.',
};
const CALM = ['Same laboratory, same hour, no illness.', 'Well both times, no medicine changed.', 'Same laboratory, both in the morning.'];
/** A pair of results: most are noise, some are a real change, some cannot be compared. */
export function changeCase(seed: number): ChangeCase {
  const R = rng(seed * 7 + 3); const lab = pick(R, LABS); const span = Math.log(lab.hi / lab.lo);
  const old = to(lab.lo * Math.exp(span * (0.25 + 0.5 * R())), lab.d); const [a, b] = chanceRange(lab, old);
  const u = R(); const kind: Call = u < 0.42 ? 'noise' : u < 0.8 ? 'real' : 'repeat'; const up = R() < 0.55;
  const inside = 0.25 + 0.5 * R(), out = 1.25 + 0.5 * R(); const k = kind === 'noise' ? inside : out;
  const lim = up ? b : a; let now = lab.ratio ? old * Math.pow(lim / old, k) : old + (lim - old) * k;
  now = to(Math.max(lab.lo * 0.15, now), lab.d);
  if (kind === 'repeat') now = to(['a1c'].includes(lab.id) ? old * 0.8 : ['ldl'].includes(lab.id) ? old * 0.6 : ['tsh', 'acr', 'fer', 'cr', 'hb', 'k'].includes(lab.id) ? (lab.ratio ? old * 4.6 : old + (b - old) * 1.3) : now, lab.d);
  const real = now < a || now > b;
  return { lab, old, now, days: pick(R, [28, 42, 60, 90, 120]), who: pick(R, WHO), note: kind === 'repeat' ? TRAPS[lab.id] : pick(R, CALM), call: kind === 'repeat' ? 'repeat' : real ? 'real' : 'noise', trap: kind === 'repeat' ? TRAPS[lab.id] : '' };
}
/** Chance that at least one of n healthy results falls outside its 95% range. */
export const anyFalse = (n: number, out = 0.05) => 1 - Math.pow(1 - out, Math.max(0, n));

/* ───────────── regression to the mean ───────────── */
/** Expected second reading of someone chosen for a first reading x. */
export const expectSecond = (mean: number, x: number, between: number, within: number) => mean + ((between * between) / Math.max(1e-9, between * between + within * within)) * (x - mean);
export interface RegTest { id: string; name: string; unit: string; mean: number; between: number; within: number; d: number; lo: number; hi: number; drug: number }
export const REGS: RegTest[] = [
  { id: 'sbp', name: 'Systolic pressure', unit: 'mm Hg', mean: 132, between: 13, within: 10, d: 0, lo: 100, hi: 200, drug: 8 },
  { id: 'ldl', name: 'LDL cholesterol', unit: 'mg/dL', mean: 125, between: 28, within: 11, d: 0, lo: 60, hi: 240, drug: 15 },
  { id: 'phq', name: 'PHQ-9 score', unit: 'points', mean: 7, between: 4, within: 3, d: 0, lo: 0, hi: 27, drug: 2 },
];
export interface RegRun { first: number[]; second: number[]; m1: number; m2: number; all: number }
/** 1,000 people measured; the 100 with the highest first value (mean of k readings) measured again. */
export function regress(t: RegTest, seed: number, k: number, drug: boolean): RegRun {
  const N = normals(seed * 13 + 5); const s = t.within / Math.sqrt(Math.max(1, k)); const cl = (v: number) => clamp(v, t.lo, t.hi);
  const pop = Array.from({ length: 1000 }, () => { const true_ = t.mean + N() * t.between; return { a: cl(true_ + N() * s), b: cl(true_ + N() * t.within - (drug ? t.drug : 0)) }; }).sort((p, q) => q.a - p.a).slice(0, 100);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const first = pop.map((p) => p.a), second = pop.map((p) => p.b);
  return { first, second, m1: avg(first), m2: avg(second), all: t.mean };
}

/* ───────────── slope ───────────── */
/** Standard error of a fitted slope for equally spaced points: sd = noise of one reading. */
export function slopeSe(perYear: number, years: number, sd: number) {
  const n = Math.max(2, Math.round(perYear * years) + 1); const xs = Array.from({ length: n }, (_, i) => i / Math.max(0.1, perYear)); const m = xs.reduce((a, b) => a + b, 0) / n;
  return sd / Math.sqrt(Math.max(1e-9, xs.reduce((a, x) => a + (x - m) ** 2, 0)));
}
/** Years until the 95% band of the slope no longer reaches zero, on average. 0 = not within 15 years. */
export function yearsToSee(slope: number, perYear: number, sd: number) {
  for (let i = 1; i <= 15 * perYear; i++) { const y = i / perYear; if (1.96 * slopeSe(perYear, y, sd) < Math.abs(slope)) return y; }
  return 0;
}
export function egfrPoints(seed: number, n: number, perYear: number, slope: number, sd: number): [number, number][] {
  const N = normals(seed * 17 + 1); return Array.from({ length: Math.max(1, n) }, (_, i) => [i / perYear, Math.round(clamp(62 + slope * (i / perYear) + N() * sd, 3, 120))]);
}

/* ───────────── home log ───────────── */
export type Flaw = 'fine' | 'round' | 'gaps' | 'copied' | 'other';
export interface Log { kind: 'bp' | 'pef'; who: string; flaw: Flaw; rows: (number | null)[][]; pulse: number[]; mean: number; all: number[]; ends05: number; missing: number; repeat: number; first: number; rest: number }
const longest = (xs: number[]) => { let best = 1, run = 1; for (let i = 1; i < xs.length; i++) { run = xs[i] === xs[i - 1] ? run + 1 : 1; best = Math.max(best, run); } return xs.length ? best : 0; };
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
/** Seven days by four boxes. Blood pressure: two morning, two evening readings (systolic). Peak flow: morning and evening over two weeks. */
export function homeLog(seed: number): Log {
  const R = rng(seed * 11 + 7), N = normals(seed * 11 + 8); const kind = R() < 0.62 ? 'bp' : 'pef';
  const flaw = pick(R, (kind === 'bp' ? ['fine', 'round', 'gaps', 'copied', 'other', 'fine'] : ['fine', 'gaps', 'gaps', 'copied', 'other', 'fine']) as Flaw[]);
  const base = kind === 'bp' ? 122 + Math.round(R() * 32) : 210 + Math.round(R() * 100); const sd = kind === 'bp' ? 6 : 14;
  const who = kind === 'bp' ? pick(R, ['Denise, 58, on two pressure medicines', 'Tyrell, 16, kidney disease', 'Mr. Alvarez, 71, new diagnosis', 'June, 49, checking a clinic reading of 148']) : pick(R, ['Mia, 9, asthma, peak flow', 'Jonah, 12, asthma, peak flow']);
  const otherRows = [1 + Math.floor(R() * 2), 4 + Math.floor(R() * 2)]; const pulse = Array.from({ length: 7 }, () => Math.round(70 + N() * 3));
  const val = (v: number) => { let x = Math.round(v); if (kind === 'pef') return Math.round(x / 10) * 10; if (flaw === 'round') x = Math.round(x / 10) * 10 + (R() < 0.2 ? 5 : 0); else if (x % 10 === 0 && R() < 0.5) x += 1 + Math.floor(R() * 3); return x; };
  const rows: (number | null)[][] = Array.from({ length: 7 }, (_, d) => Array.from({ length: 4 }, (_, c) => {
    const lift = kind === 'bp' ? (d === 0 ? 6 : 0) + (c % 2 === 0 ? 2 : -1) : (c % 2 === 0 ? -8 : 8);
    let v = base + lift + N() * sd; if (flaw === 'other' && otherRows.includes(d)) v = kind === 'bp' ? base - 27 + N() * 3 : base + 170 + N() * 12;
    return val(v);
  }));
  if (flaw === 'other') otherRows.forEach((d) => { pulse[d] = Math.round(94 + N() * 2); });
  if (flaw === 'gaps') rows.forEach((r, d) => { if (d !== 2) { if (kind === 'bp') { r[2] = null; r[3] = null; } else { r[1] = null; r[3] = null; } } });
  if (flaw === 'copied') { const src = [...rows[2]]; for (let d = 3; d < 7; d++) rows[d] = kind === 'bp' ? [src[0], src[1], src[2], src[3]] : [src[0], src[0], src[0], src[0]]; if (kind === 'bp') for (let d = 3; d < 7; d++) rows[d] = [src[0], src[0], src[2], src[2]]; }
  if (flaw === 'fine' && kind === 'pef') rows[3][1] = null;
  const all = rows.flat().filter((v): v is number => v !== null);
  const byCol = [0, 1, 2, 3].map((c) => rows.map((r) => r[c]).filter((v): v is number => v !== null));
  return { kind, who, flaw, rows, pulse, all, mean: avg(all), ends05: all.length ? (100 * all.filter((v) => v % (kind === 'bp' ? 5 : 50) === 0).length) / all.length : 0, missing: 28 - all.length, repeat: Math.max(...byCol.map(longest)), first: avg(rows[0].filter((v): v is number => v !== null)), rest: avg(rows.slice(1).flat().filter((v): v is number => v !== null)) };
}

/* ───────────── pulse oximeter ───────────── */
export type Tone3 = 'light' | 'middle' | 'dark';
export type Oxi = 'A' | 'B';
/** Bias (shown minus true) and spread by skin tone group: children in the 2025 catheter study. Spread worked back from the confidence interval: SD = half-width / 1.96 x root n. */
export const OXI: Record<Oxi, Record<Tone3, { bias: number; half: number; n: number; low: [number, number] }>> = {
  A: { light: { bias: 0.86, half: 0.415, n: 81, low: [0, 81] }, middle: { bias: 1.12, half: 0.435, n: 84, low: [2, 84] }, dark: { bias: 2.43, half: 0.785, n: 56, low: [4, 56] } },
  B: { light: { bias: 1.37, half: 0.515, n: 88, low: [3, 88] }, middle: { bias: 1.34, half: 0.445, n: 89, low: [3, 89] }, dark: { bias: 3.67, half: 0.925, n: 60, low: [5, 60] } },
};
export const oxiSd = (d: Oxi, t: Tone3) => { const o = OXI[d][t]; return (o.half / 1.96) * Math.sqrt(o.n); };
/** Normal distribution function. */
export function phi(z: number) { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const p = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
/** Chance that the true saturation is under the cut when the screen shows s. */
export const hiddenLow = (d: Oxi, t: Tone3, shown: number, cut = 88) => phi((cut - (shown - OXI[d][t].bias)) / oxiSd(d, t));
export const bloodGas = (d: Oxi, t: Tone3, shown: number, seed: number) => { const N = normals(seed * 19 + 4); return to(clamp(shown - OXI[d][t].bias + N() * oxiSd(d, t), 60, 100), 0); };

/* ───────────── how many readings ───────────── */
export const needed = (sd: number, within: number) => Math.max(1, Math.ceil(((1.96 * sd) / Math.max(1e-6, within)) ** 2 - 1e-9));
export function runningMean(seed: number, sd: number, n: number): [number, number][] { const N = normals(seed * 23 + 2); let s = 0; return Array.from({ length: Math.max(1, n) }, (_, i) => { s += N() * sd; return [i + 1, s / (i + 1)]; }); }

/* ───────────── years left ───────────── */
export type Sex = 'm' | 'f';
/** Yearly risk of death a·e^(b·age), fitted to the 2024 US life table: within 0.4 years of its life expectancy from 50 to 90. */
const GOMP: Record<Sex, [number, number]> = { m: [Math.exp(-10.48), 0.0955], f: [Math.exp(-11.6), 0.1055] };
export const alive = (sex: Sex, age: number, k: number, t: number) => { const [a, b] = GOMP[sex]; return Math.exp(-k * (a / b) * (Math.exp(b * (age + Math.max(0, t))) - Math.exp(b * age))); };
export function yearsLeft(sex: Sex, age: number, k: number) { let s = 0; for (let t = 0.05; t < 70; t += 0.1) s += alive(sex, age, k, t) * 0.1; return s; }
export function medianLeft(sex: Sex, age: number, k: number) { const [a, b] = GOMP[sex]; return Math.log(1 + (Math.LN2 * b) / (k * a * Math.exp(b * age))) / b; }
export interface Benefit { id: string; name: string; what: string; per: string; t: number; lo: number; hi: number; src: string; only?: Sex; hue: number; now: string }
export const BENEFITS: Benefit[] = [
  { id: 'bone', name: 'Bone drug', what: 'bisphosphonate for osteoporosis: one broken bone (not spine) spared', per: '1 in 100', t: 12.4 / 12, lo: 6.3 / 12, hi: 18.4 / 12, src: 'nm-ttb-bone', only: 'f', hue: 292, now: 'Swallowing upright, stomach upset, and calcium and kidney checks come from day 1.' },
  { id: 'statin', name: 'Statin', what: 'no heart disease yet: one heart attack, stroke or similar event spared', per: '1 in 100', t: 2.5, lo: 1.7, hi: 3.4, src: 'nm-ttb-statin', hue: 212, now: 'One more daily tablet, and muscle symptoms in some people.' },
  { id: 'bp', name: 'Tighter pressure goal', what: 'one major heart or brain event spared', per: '1 in 100', t: 34.4 / 12, lo: 22.7 / 12, hi: 59.8 / 12, src: 'nm-ttb-bp', hue: 350, now: 'Dizziness on standing, more tablets, more blood tests.' },
  { id: 'a1c', name: 'Tight glucose', what: 'fewer eye, kidney and nerve complications', per: 'first effect', t: 8, lo: 8, hi: 8, src: 'nm-ttb-a1c', hue: 32, now: 'Low glucose from week 1 if the drugs are insulin or a sulfonylurea.' },
  { id: 'colon', name: 'Stool blood test', what: 'one death from bowel cancer spared', per: '1 in 1,000', t: 10.3, lo: 6, hi: 16.4, src: 'nm-ttb-screen', hue: 150, now: 'False alarms, colonoscopy and its complications.' },
  { id: 'breast', name: 'Mammogram', what: 'one death from breast cancer spared', per: '1 in 1,000', t: 10.7, lo: 4.4, hi: 21.6, src: 'nm-ttb-screen', only: 'f', hue: 325, now: 'False alarms, biopsies, and cancers treated that would never have hurt.' },
];
export type Worth = 'yes' | 'talk' | 'no';
/** Likely to live long enough: half or more alive at the late edge = yes; under half alive at the middle estimate = no. */
export const worth = (b: Benefit, sex: Sex, age: number, k: number): Worth => (alive(sex, age, k, b.t) < 0.5 ? 'no' : alive(sex, age, k, b.hi) >= 0.5 && alive(sex, age, k, b.t) >= 0.7 ? 'yes' : 'talk');

/* ───────────── trials: tight goal against looser goal ───────────── */
export interface Outcome { id: string; name: string; tight: number; loose: number; sure: boolean; weight: number }
export interface Goal { id: string; name: string; tight: string; loose: string; n: string; years: string; src: string; rows: Outcome[]; lesson: string }
export const GOALS: Goal[] = [
  { id: 'accord', name: 'A1c in type 2', tight: 'A1c under 6.0 (reached 6.4)', loose: 'A1c 7.0 to 7.9 (reached 7.5)', n: '10,251 adults, long-standing type 2, high heart risk', years: '3.5 years, stopped early', src: 'nm-accord', lesson: 'Lower was not better here: no proven gain at the heart, more deaths, three times the severe lows.', rows: [
    { id: 'heart', name: 'Heart attack, stroke or heart death', tight: 6.9, loose: 7.2, sure: false, weight: 8 }, { id: 'death', name: 'Death, any cause', tight: 5.0, loose: 4.0, sure: true, weight: 10 }, { id: 'low', name: 'Low glucose needing medical help', tight: 10.5, loose: 3.5, sure: true, weight: 5 }, { id: 'kg', name: 'Gained over 10 kg', tight: 27.8, loose: 14.1, sure: true, weight: 2 }] },
  { id: 'escape', name: 'Pressure in children with kidney disease', tight: '24-hour mean pressure under the 50th percentile', loose: '50th to 95th percentile', n: '385 children, 3 to 18 years, all on ramipril', years: '5 years', src: 'nm-escape', lesson: 'Here the tighter goal won: 12 fewer of 100 children lost half their kidney function or reached kidney failure. A target is only as good as the trial behind it, in people like yours.', rows: [
    { id: 'kidney', name: 'Lost half the kidney function, or kidney failure', tight: 29.9, loose: 41.7, sure: true, weight: 10 }] },
  { id: 'choir', name: 'Hemoglobin in kidney disease', tight: 'Hemoglobin 13.5 with epoetin', loose: 'Hemoglobin 11.3', n: '1,432 adults with chronic kidney disease', years: '16 months', src: 'nm-choir', lesson: 'Closer to normal was worse, and people did not feel better.', rows: [
    { id: 'event', name: 'Death, heart attack, stroke or heart failure stay', tight: 17.5, loose: 13.5, sure: true, weight: 10 }] },
  { id: 'lodestar', name: 'LDL goal or fixed dose', tight: 'Adjust the statin to LDL 50 to 70', loose: 'Fixed high-intensity statin', n: '4,400 adults with coronary disease', years: '3 years', src: 'nm-lodestar', lesson: 'Two roads, one result: the average LDL was 69 and 68. Aiming at a number is worth the visits only when it changes what you give.', rows: [
    { id: 'event', name: 'Death, heart attack, stroke or artery procedure', tight: 8.1, loose: 8.7, sure: false, weight: 10 }] },
];
/** Weighted balance per 100 people: positive favors the tight goal. Only differences the trial proved count. */
export const balance = (rows: Outcome[], w: Record<string, number>) => rows.reduce((a, r) => a + (r.sure ? (r.loose - r.tight) * (w[r.id] ?? r.weight) : 0), 0) / 10;

export type Result = 'better' | 'same' | 'worse';
export interface Surrogate { id: string; drug: string; who: string; num: string; from: number; to: number; lo: number; hi: number; unit: string; people: string; off: number; on: number; right: Result; why: string; src: string }
export const SURROGATES: Surrogate[] = [
  { id: 'evace', drug: 'Evacetrapib against placebo, 30 months', who: '12,092 adults with vascular disease, most on a statin', num: 'LDL cholesterol', from: 84, to: 55, lo: 40, hi: 110, unit: 'mg/dL', people: 'had a heart or stroke event', off: 12.7, on: 12.8, right: 'same', why: 'LDL fell by a third and HDL more than doubled (46 to 104). Not one event in 100 was spared. The way a drug moves the number matters.', src: 'nm-accelerate' },
  { id: 'escape', drug: 'A lower pressure goal, 5 years', who: '385 children with chronic kidney disease', num: '24-hour mean pressure, percentile goal', from: 75, to: 45, lo: 0, hi: 100, unit: 'percentile', people: 'lost half their kidney function or reached kidney failure', off: 41.7, on: 29.9, right: 'better', why: 'Hazard ratio 0.65 (0.44 to 0.94). Pressure drives kidney scarring directly, so this number carries real weight. The bar shows the two goal zones, not measured averages.', src: 'nm-escape' },
  { id: 'accord', drug: 'Very tight glucose, 3.5 years', who: '10,251 adults with long-standing type 2 diabetes', num: 'A1c', from: 7.5, to: 6.4, lo: 5.5, hi: 9, unit: '%', people: 'died', off: 4.0, on: 5.0, right: 'worse', why: 'Hazard ratio for death 1.22 (1.01 to 1.46). The number was better and the people were not.', src: 'nm-accord' },
  { id: 'choir', drug: 'Epoetin to hemoglobin 13.5, not 11.3', who: '1,432 adults with chronic kidney disease', num: 'Hemoglobin goal', from: 11.3, to: 13.5, lo: 9, hi: 16, unit: 'g/dL', people: 'died or had a heart attack, stroke or heart failure stay', off: 13.5, on: 17.5, right: 'worse', why: 'Hazard ratio 1.34 (1.03 to 1.74), with the same quality of life. Normal looking blood was bought at a price.', src: 'nm-choir' },
  { id: 'niacin', drug: 'Niacin with laropiprant against placebo', who: 'Adults with vascular disease on a statin', num: 'HDL, average change', from: 0, to: 6, lo: -5, hi: 15, unit: 'mg/dL', people: 'had a major vascular event', off: 13.7, on: 13.2, right: 'same', why: 'Rate ratio 0.96 (0.90 to 1.03): no proven gain. Diabetes, infections and bleeding all rose, so the balance was harm.', src: 'nm-thrive' },
  { id: 'dcct', drug: 'Intensive insulin in type 1 diabetes', who: 'The DCCT: people with type 1 diabetes', num: 'A1c', from: 9, to: 7, lo: 5.5, hi: 10, unit: '%', people: 'small-vessel complications, with standard care set at 100', off: 100, on: 37, right: 'better', why: 'Eye, kidney and nerve complications fell by 50 to 76% (the bar uses the middle, 63%). The same number that misled in ACCORD earns its place in type 1, over many years.', src: 'nm-ada-goal' },
  { id: 'wharf', drug: 'Daily weight and symptom reports by machine', who: '280 adults with advanced heart failure', num: 'Readings sent each day', from: 0, to: 1, lo: 0, hi: 2, unit: 'a day', people: 'hospital stays, with usual care set at 100', off: 100, on: 100, right: 'same', why: 'More numbers did not mean fewer hospital stays. Deaths were lower with the machine, but hospital stays were the goal the trial was built to test.', src: 'nm-wharf' },
];

/* ───────────── steady state ───────────── */
export const steadyShare = (halves: number) => 1 - Math.pow(0.5, Math.max(0, halves));
/** Level by superposition of equal doses; 100 = average level at steady state. */
export function levelAt(half: number, tau: number, t: number) {
  const k = Math.LN2 / Math.max(0.01, half), T = Math.max(0.01, tau); if (t < 0) return 0;
  const n = Math.floor(t / T + 1e-9); const since = t - n * T; const dose = 100 * k * T; const r = Math.exp(-k * T);
  return dose * Math.exp(-k * since) * ((1 - Math.pow(r, n + 1)) / Math.max(1e-9, 1 - r));
}
export interface Med { id: string; name: string; half: number; tau: number; note: string; src: string }
export const MEDS: Med[] = [
  { id: 't4', name: 'Levothyroxine', half: 156, tau: 24, note: 'Half-life 6 to 7 days, 9 to 10 in an underactive thyroid. The pituitary then needs more time: TSH at 6 to 8 weeks.', src: 'nm-levo' },
  { id: 'pb', name: 'Phenobarbital', half: 96, tau: 24, note: 'Half-life 2 to 6 days: a change shows fully after 10 to 30 days.', src: 'nm-alberta' },
  { id: 'dig', name: 'Digoxin', half: 37, tau: 24, note: 'Half-life 30 to 45 hours, longer when the kidneys fail.', src: 'nm-alberta' },
  { id: 'vpaC', name: 'Valproate, child', half: 10, tau: 12, note: 'Half-life 8 to 13 hours in children, 12 to 16 in adults. Take the sample just before the morning dose.', src: 'nm-ucl' },
  { id: 'lev', name: 'Levetiracetam, child', half: 5.5, tau: 12, note: 'Half-life 5 to 6 hours in children, 10 to 11 in older people.', src: 'nm-ucl' },
];

/* ───────────── recheck dates ───────────── */
export interface Recheck { who: string; change: string; test: string; lo: number; hi: number; src: string; early: string; right: string; late: string }
const NAMES = { a: ['Mrs. Boyd, 66', 'Hector, 54', 'Lin, 47', 'Mr. Okafor, 73', 'Teresa, 59'], c: ['Noah, 11', 'Aaliyah, 14', 'Sofia, 8', 'Eli, 16'] };
const REC: (Omit<Recheck, 'who'> & { age: 'a' | 'c' | string })[] = [
  { age: 'a', change: 'Levothyroxine raised from 75 to 88 mcg.', test: 'TSH', lo: 42, hi: 56, src: 'nm-levo', early: 'Levothyroxine has a half-life of about a week, and the pituitary lags behind it. TSH is still falling: you would raise the dose twice for one problem.', right: '6 to 8 weeks: the level is steady and the pituitary has caught up.', late: 'Months of too much or too little hormone before anyone knows.' },
  { age: 'Baby Zoe, 5 weeks, congenital hypothyroidism', change: 'Levothyroxine raised after the last TSH.', test: 'TSH and free T4', lo: 12, hi: 18, src: 'nm-levo', early: 'Too soon to see the new dose.', right: '2 weeks after any change: the brain is growing now, and the dose outgrows the baby.', late: 'Adult timing of 6 to 8 weeks is too slow for a baby: weeks of low hormone cost brain growth.' },
  { age: 'a', change: 'Second diabetes drug added, A1c 8.4%.', test: 'A1c', lo: 80, hi: 110, src: 'nm-ada-goal', early: 'Half of the A1c comes from the last month and the rest from before the drug. An early A1c hides a good drug. Look at meter or sensor values meanwhile.', right: 'About 3 months: old red cells are gone and the A1c shows the new drug.', late: 'A drug that fails keeps failing for half a year.' },
  { age: 'a', change: 'Lisinopril started, eGFR 48.', test: 'creatinine and potassium', lo: 14, hi: 28, src: 'nm-kdigo', early: 'The drop in filtration is still under way. In someone frail or with high potassium, an early extra check is fair.', right: '2 to 4 weeks: go on unless creatinine is up by more than 30% or potassium is high.', late: 'High potassium has no symptoms. This check guards against harm, so it must not slip.' },
  { age: 'a', change: 'Statin started, LDL 162.', test: 'lipid panel', lo: 28, hi: 84, src: 'nm-lipid26', early: 'The LDL is still falling.', right: '4 to 12 weeks: the full effect shows, and so does a prescription that was never filled.', late: 'No danger, but a missed start stays hidden for longer.' },
  { age: 'a', change: 'Finerenone started, potassium 4.6.', test: 'potassium and eGFR', lo: 25, hi: 33, src: 'nm-kerendia', early: 'Before the new steady level.', right: '4 weeks after the start and after each dose change, as the label says.', late: 'Potassium can climb without a sign.' },
  { age: 'a', change: 'Nothing changed. Pressure at goal for a year on the same two tablets.', test: 'pressure visit', lo: 150, hi: 200, src: 'nm-birt', early: 'Over 3 years, visits every 3 months controlled no better than every 6 months. Extra checks mostly find noise.', right: 'About 6 months: as good as 3 in 609 people.', late: 'Past 6 months the evidence runs out, and refills and kidney tests fall behind.' },
  { age: 'a', change: 'Nothing changed. A1c 6.7% twice, on metformin.', test: 'A1c', lo: 150, hi: 200, src: 'nm-ada-goal', early: 'At goal and stable, twice a year is enough. In a US cohort, extra tests were followed by extra drugs.', right: 'About 6 months: at least twice a year when stable at goal.', late: 'At least two a year are advised, since diabetes drifts upward.' },
  { age: 'c', change: 'Type 1 diabetes, insulin doses adjusted with the team.', test: 'A1c and clinic visit', lo: 80, hi: 100, src: 'nm-ispad', early: 'The sensor tells you more this week than an A1c can.', right: 'Every 3 months in children: they grow, and doses grow with them.', late: 'In half a year a growing child outgrows the doses.' },
  { age: 'c', change: 'Chronic kidney disease, pressure at goal.', test: 'pressure in clinic', lo: 90, hi: 180, src: 'nm-kdigo', early: 'Nothing changed and it was at goal.', right: 'Every 3 to 6 months in clinic, plus a 24-hour monitor once a year.', late: 'High pressure in children is silent, and it speeds up kidney loss.' },
  { age: 'Sam, 7, epilepsy', change: 'Valproate dose raised.', test: 'valproate level, before the morning dose', lo: 3, hi: 14, src: 'nm-ucl', early: 'Under 5 half-lives the level still climbs, reads low, and tempts you to raise the dose again.', right: 'From day 3 on: 5 half-lives of 8 to 13 hours have passed.', late: 'If the level was worth measuring, the answer was needed sooner.' },
  { age: 'a', change: 'First urine albumin ratio of 58 mg/g, well, no infection.', test: 'a second urine sample', lo: 7, hi: 95, src: 'nm-kdigo', early: 'The same fever, hard exercise or infection could still be there.', right: 'Within 3 months: a repeat can be a quarter or nearly four times the first. Chronic means present for 3 months.', late: 'The treatment that protects the kidney waits for no reason.' },
];
export function recheckCase(seed: number): Recheck { const R = rng(seed * 29 + 11); const c = REC[Math.floor(R() * REC.length) % REC.length]; const { age, ...r } = c; return { ...r, who: age === 'a' ? pick(R, NAMES.a) : age === 'c' ? pick(R, NAMES.c) : age }; }
export const timing = (r: { lo: number; hi: number }, day: number): 'early' | 'right' | 'late' => (day < r.lo ? 'early' : day > r.hi ? 'late' : 'right');
/** Slider position 0 to 100 to a day from 1 to 365, stretched so that days and months both have room. */
export const dayAt = (p: number) => Math.round(Math.exp((clamp(p, 0, 100) / 100) * Math.log(365)));
export const posOf = (day: number) => (100 * Math.log(clamp(day, 1, 365))) / Math.log(365);
export const dayName = (d: number) => (d < 14 ? `${d} ${d === 1 ? 'day' : 'days'}` : d < 85 ? `${Math.round(d / 7)} weeks` : `${Math.round(d / 30.4)} months`);

/* ───────────── bundling visits ───────────── */
export interface Need { id: string; what: string; every: number; hue: number; season?: number[] }
export interface Panel { id: string; name: string; who: string; needs: Need[] }
export const PANELS: Panel[] = [
  { id: 'rosa', name: 'Rosa, 61', who: 'Type 2 diabetes at goal, hypertension at goal, thyroid tablets. Two bus rides to clinic.', needs: [{ id: 'a1c', what: 'A1c', every: 6, hue: 32 }, { id: 'bp', what: 'Pressure visit', every: 6, hue: 350 }, { id: 'kid', what: 'Kidney blood and urine tests', every: 12, hue: 200 }, { id: 'tsh', what: 'TSH', every: 12, hue: 262 }, { id: 'eye', what: 'Eye exam', every: 12, hue: 150 }, { id: 'flu', what: 'Flu vaccine', every: 12, hue: 96, season: [8, 9] }] },
  { id: 'jay', name: 'Jay, 10', who: 'Type 1 diabetes and asthma. School from August to May; his mother loses pay for each visit.', needs: [{ id: 'a1c', what: 'A1c and insulin doses', every: 3, hue: 32 }, { id: 'ast', what: 'Asthma review', every: 6, hue: 204 }, { id: 'grow', what: 'Height, weight, pressure', every: 6, hue: 292 }, { id: 'flu', what: 'Flu vaccine', every: 12, hue: 96, season: [8, 9] }, { id: 'school', what: 'School forms', every: 12, hue: 325, season: [6, 7] }] },
  { id: 'walt', name: 'Walter, 79', who: 'Heart failure and kidney disease, stable on his medicines. His daughter drives him.', needs: [{ id: 'hf', what: 'Heart failure review', every: 6, hue: 12 }, { id: 'kid', what: 'Creatinine and potassium', every: 4, hue: 200 }, { id: 'acr', what: 'Urine albumin ratio', every: 12, hue: 48 }, { id: 'flu', what: 'Flu vaccine', every: 12, hue: 96, season: [8, 9] }, { id: 'plan', what: 'Talk about what matters', every: 12, hue: 262 }] },
];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Place each need on the chosen visit months. The year repeats, so gaps wrap around. ok = no gap longer than its interval. */
export function plan(p: Panel, visits: number[]) {
  const v = [...new Set(visits)].filter((m) => m >= 0 && m < 12).sort((a, b) => a - b);
  return p.needs.map((n) => {
    if (n.season) { const m = v.find((x) => n.season!.includes(x)); return { need: n, months: m === undefined ? [] : [m], ok: m !== undefined }; }
    if (!v.length) return { need: n, months: [], ok: false };
    let best: { months: number[]; ok: boolean } = { months: v, ok: false };
    for (const start of v) { const ms = [start]; let cur = start, ok = true; const end = start + 12;
      while (cur + n.every < end) { const next = [...v, ...v.map((x) => x + 12)].filter((x) => x > cur && x <= cur + n.every && x < end).pop(); if (next === undefined) { ok = false; break; } ms.push(next % 12); cur = next; }
      if (ok && (!best.ok || ms.length < best.months.length)) best = { months: ms.sort((a, b) => a - b), ok: true }; }
    return { need: n, months: best.months, ok: best.ok };
  });
}
/** Fewest visits that meet every need, by trying all sets of months. */
export function fewest(p: Panel) { for (let k = 1; k <= 6; k++) for (let mask = 1; mask < 4096; mask++) { const v: number[] = []; for (let i = 0; i < 12; i++) if (mask & (1 << i)) v.push(i); if (v.length === k && plan(p, v).every((x) => x.ok)) return v; } return [0, 2, 4, 6, 8, 10]; }

export const TESTS: SelfTest[] = [
  ['nm: RCV creatinine, CVa 1.1, CVi 4.4', rcv(1.1, 4.4), 12.57, 0.02],
  ['nm: RCV TSH, CVa 9.7, CVi 19.3', rcv(9.7, 19.3), 59.9, 0.1],
  ['nm: A1c 7.0 stays within 0.5 by chance', chanceRange(labOf('a1c'), 7)[1] - 7, 0.51, 0.01],
  ['nm: steady state after 4 half-lives', steadyShare(4) * 100, 93.75, 0.001],
  ['nm: expected second reading, first 160, mean 130, SD 12 and 9', expectSecond(130, 160, 12, 9), 149.2, 0.01],
  ['nm: slope of 62, 59, 56, 53', fit([[0, 62], [1, 59], [2, 56], [3, 53]]).slope, -3, 0.001],
  ['nm: slope error, yearly points over 4 years, SD 3', slopeSe(1, 4, 3), 0.9487, 0.001],
  ['nm: SEM of 12 readings, SD 9', sem(9, 12), 2.598, 0.001],
  ['nm: readings for within 5, SD 9', needed(9, 5), 13, 0],
  ['nm: 20 tests, one or more false', anyFalse(20) * 100, 64.15, 0.01],
  ['nm: oximeter spread, darkest group, device A', oxiSd('A', 'dark'), 2.997, 0.01],
  ['nm: woman of 75, years left near the 2024 table (13.2)', yearsLeft('f', 75, 1), 13.0, 0.15],
  ['nm: man of 80, years left near the 2024 table (8.6)', yearsLeft('m', 80, 1), 8.6, 0.15],
  ['nm: average steady level is 100', Array.from({ length: 240 }, (_, i) => levelAt(37, 24, 1200 + i / 10)).reduce((a, b) => a + b, 0) / 240, 100, 0.6],
  ['nm: Rosa needs 2 visits', fewest(PANELS[0]).length, 2, 0],
  ['nm: Jay needs 4 visits', fewest(PANELS[1]).length, 4, 0],
];
