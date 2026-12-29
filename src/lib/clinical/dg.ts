import type { SelfTest } from './types';
import { phi } from '../growth';
import { clamp, normals } from '../longrun';
import { rng } from '../skin';

// Diabetes: types, glucose goals, living with it, children. Pure functions, no React.
export { clamp };
export const r1 = (v: number) => Math.round(v * 10) / 10;
const pick = <T,>(R: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
const span = (R: () => number, lo: number, hi: number) => lo + R() * (hi - lo);
/** Neighboring seeds must not give look-alike patients, so stir them first. */
const stir = (seed: number, k: number) => Math.floor(Math.abs(Math.sin(seed * 127.1 + k * 311.7)) * 1e9);
/** "A 7-year-old", "An 11-year-old". */
export const an = (age: number) => (age === 8 || age === 11 || age === 18 || (age >= 80 && age < 90) ? 'An' : 'A');

/* ───────── numbers: A1c, average glucose, GMI, time in range ───────── */
/** ADAG, Nathan 2008: estimated average glucose in mg/dL. */
export const eag = (a1c: number) => 28.7 * a1c - 46.7;
export const a1cOf = (mean: number) => (mean + 46.7) / 28.7;
/** Glucose management indicator, Bergenstal 2018. */
export const gmi = (mean: number) => 3.31 + 0.02392 * mean;
export const mmol = (mg: number) => mg / 18.016;
export function meanSd(v: number[]) {
  const n = Math.max(1, v.length); const m = v.reduce((a, b) => a + b, 0) / n;
  return { mean: m, sd: Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / n) };
}
export const cvOf = (v: number[]) => { const { mean, sd } = meanSd(v); return mean > 0 ? (100 * sd) / mean : 0; };
export interface Ranges { vlow: number; low: number; tir: number; high: number; vhigh: number }
/** Share of readings (percent) under 54, 54 to 69, 70 to 180, 181 to 250, over 250. Adds to 100. */
export function ranges(v: number[]): Ranges {
  const n = Math.max(1, v.length); const p = (f: (x: number) => boolean) => (100 * v.filter(f).length) / n;
  return { vlow: p((x) => x < 54), low: p((x) => x >= 54 && x < 70), tir: p((x) => x >= 70 && x <= 180), high: p((x) => x > 180 && x <= 250), vhigh: p((x) => x > 250) };
}
/** The same shares from a mean and a CV, when glucose follows a log-normal curve. */
export function rangesFrom(mean: number, cv: number): Ranges {
  const s = Math.sqrt(Math.log(1 + (cv / 100) ** 2)); const mu = Math.log(mean) - (s * s) / 2;
  const F = (x: number) => 100 * phi((Math.log(x) - mu) / Math.max(1e-6, s));
  const a = F(54), b = F(70), c = F(180), d = F(250);
  return { vlow: a, low: b - a, tir: c - b, high: d - c, vhigh: 100 - d };
}
export const density = (mean: number, cv: number, x: number) => {
  const s = Math.sqrt(Math.log(1 + (cv / 100) ** 2)); const mu = Math.log(mean) - (s * s) / 2;
  return Math.exp(-((Math.log(x) - mu) ** 2) / (2 * s * s)) / (x * s * Math.sqrt(2 * Math.PI));
};

/* ───────── diagnosis ───────── */
export interface Lab { day: string; a1c?: number; fpg?: number; ogtt?: number; random?: number }
export type Dx = 'diabetes' | 'repeat' | 'prediabetes' | 'normal';
/** ADA rule: two results over the cut (same test twice or two tests), or a random glucose of 200 or more with symptoms. */
export function diagnose(labs: Lab[], symptoms: boolean): { dx: Dx; over: string[]; why: string } {
  const over: string[] = []; let gray = false; const times: Record<string, number> = {}; const hot = new Set<string>();
  for (const l of labs) {
    if (l.random !== undefined && l.random >= 200 && symptoms) return { dx: 'diabetes', over: [`random glucose ${l.random} mg/dL`], why: `A random glucose of ${l.random} mg/dL with clear symptoms is enough on its own. No second test, no waiting.` };
    const t: [string, number | undefined, number, number, string][] = [['A1c', l.a1c, 6.5, 5.7, '%'], ['fasting glucose', l.fpg, 126, 100, ' mg/dL'], ['2-hour glucose', l.ogtt, 200, 140, ' mg/dL']];
    for (const [n, v, cut, pre, u] of t) {
      if (v === undefined) continue;
      times[n] = (times[n] ?? 0) + 1;
      if (v >= cut) { over.push(`${n} ${v}${u}`); hot.add(n); } else if (v >= pre) gray = true;
    }
  }
  if (over.length >= 2) return { dx: 'diabetes', over, why: `Two results over the cut: ${over.join(' and ')}. The same test on two days counts, and so do two different tests on one day.` };
  if (over.length === 1) {
    const n = [...hot][0];
    if (times[n] >= 2) return { dx: 'prediabetes', over, why: `The ${n} was over the cut once and under it when repeated, so diabetes is not confirmed. The values still sit above normal: treat as prediabetes and test again within the year.` };
    return { dx: 'repeat', over, why: `Only one result is over the cut (${over[0]}) and there are no symptoms. Repeat that same test, the ${n}, before you give the diagnosis.` };
  }
  if (gray) return { dx: 'prediabetes', over, why: 'Nothing reaches a diabetes cut, but at least one value is in the prediabetes band (A1c 5.7 to 6.4%, fasting 100 to 125, 2-hour 140 to 199). Test again every year.' };
  return { dx: 'normal', over, why: 'Every value is under the prediabetes band. Test again in 3 years, sooner if weight or symptoms change.' };
}

export type Kind = 't1' | 'lada' | 't2' | 'gck' | 'hnf1a' | 'neo' | 't3c' | 'ici' | 't5';
export const KIND: Record<Kind, { name: string; why: string; next: string }> = {
  t1: { name: 'Type 1', why: 'More than one islet antibody and a short, loud story: thirst, weight loss, ketones.', next: 'Insulin the same day, and teach ketone checks. Look for thyroid and celiac disease once stable.' },
  lada: { name: 'Slow type 1 of adults (LADA)', why: 'An adult, slim, tablets failing within months, and a positive GAD antibody.', next: 'Follow C-peptide and plan for insulin early. Watch for ketones.' },
  t2: { name: 'Type 2', why: 'Extra weight, family history or dark velvety skin folds, no antibodies, and a normal or high C-peptide.', next: 'Food, movement, weight care and drugs from the start. Screen eyes, feet and kidneys at diagnosis.' },
  gck: { name: 'GCK (glucokinase) diabetes', why: 'A mild, steady, lifelong fasting rise with an A1c under 7.5%, the same in a parent, no antibodies.', next: 'Genetic test. Usually no drugs outside pregnancy: the set point is high and stable.' },
  hnf1a: { name: 'HNF1A diabetes', why: 'A lean teenager or young adult with a parent and grandparent affected, no antibodies, C-peptide still present.', next: 'Genetic test. A sulfonylurea is the first drug, often in place of insulin.' },
  neo: { name: 'Neonatal (one-gene) diabetes', why: 'Diabetes found before 6 months of age is rarely autoimmune.', next: 'Insulin now, genetic test now: with a KCNJ11 or ABCC8 change many can move from insulin to a high-dose sulfonylurea.' },
  t3c: { name: 'Type 3c (from the pancreas)', why: 'Pancreatitis damaged the whole gland: enzymes, insulin and glucagon.', next: 'Think insulin early, check fecal elastase, replace enzymes, avoid incretin drugs.' },
  ici: { name: 'Checkpoint-inhibitor diabetes', why: 'Sudden high glucose within weeks to months of a cancer immunotherapy, with a very low C-peptide.', next: 'Treat as type 1: insulin at once. Check glucose before treatment and at each visit.' },
  t5: { name: 'Type 5 (malnutrition-related)', why: 'Young, very thin since childhood, grew up with too little food, low insulin output, no antibodies and no ketoacidosis.', next: 'Food first and never weight loss advice; careful insulin. Diagnostic criteria are still being written.' },
};
interface Persona { kind: Kind; who: (a: number) => string; ages: [number, number]; clues: string[]; ab: string; cpep: string; labs: (R: () => number) => Lab[]; sym: boolean }
const hi = (R: () => number): Lab[] => [{ day: 'Today', a1c: r1(span(R, 9, 13)), random: Math.round(span(R, 260, 480)) }];
const mid = (R: () => number): Lab[] => (R() < 0.5
  ? [{ day: 'Visit 1', a1c: r1(span(R, 6.7, 8.8)), fpg: Math.round(span(R, 130, 190)) }]
  : [{ day: 'Visit 1', a1c: r1(span(R, 6.6, 7.8)) }, { day: 'Visit 2, two weeks later', a1c: r1(span(R, 6.6, 7.8)) }]);
const P: Persona[] = [
  { kind: 't1', who: (a) => `${an(a)} ${a}-year-old girl wets the bed again and has lost 4 kg in three weeks`, ages: [5, 14], clues: ['Ketones in the urine', 'No one else in the family has diabetes'], ab: 'GAD and IA-2 positive', cpep: 'Not needed now', labs: hi, sym: true },
  { kind: 't1', who: (a) => `${an(a)} ${a}-year-old man drinks 5 liters a day and lost 7 kg`, ages: [19, 32], clues: ['BMI 21', 'Ketones 1.8 mmol/L'], ab: 'GAD and ZnT8 positive', cpep: 'Low', labs: hi, sym: true },
  { kind: 'lada', who: (a) => `${an(a)} ${a}-year-old woman on two kinds of tablets keeps climbing after 10 months`, ages: [36, 52], clues: ['BMI 23', 'Has thyroid disease'], ab: 'GAD positive', cpep: 'Falling from visit to visit', labs: mid, sym: false },
  { kind: 't2', who: (a) => `${an(a)} ${a}-year-old man comes for a routine check`, ages: [42, 66], clues: ['BMI 33', 'Mother and brother with type 2'], ab: 'Not tested: nothing points to type 1', cpep: 'Not needed', labs: mid, sym: false },
  { kind: 't2', who: (a) => `${an(a)} ${a}-year-old boy with dark velvety skin at the neck has a screening test`, ages: [12, 17], clues: ['BMI over the 97th percentile', 'Mother had gestational diabetes'], ab: 'Panel negative', cpep: 'High', labs: mid, sym: false },
  { kind: 'gck', who: (a) => `${an(a)} ${a}-year-old girl has a raised fasting glucose found by chance. Her father has had “a touch of sugar” for 20 years`, ages: [7, 15], clues: ['Growing well, BMI on the 50th percentile', 'No change in A1c over 2 years'], ab: 'Panel negative', cpep: 'Normal', labs: (R) => [{ day: 'Visit 1', a1c: r1(span(R, 6.5, 7.2)), fpg: Math.round(span(R, 126, 142)) }], sym: false },
  { kind: 'hnf1a', who: (a) => `${an(a)} lean ${a}-year-old student whose mother and grandfather were told “type 1” at 22 and 25`.replace('An lean', 'A lean'), ages: [16, 24], clues: ['BMI 21', 'No ketones, tiny insulin need'], ab: 'Panel negative', cpep: 'Still 620 pmol/L after 3 years', labs: mid, sym: false },
  { kind: 'neo', who: (a) => `A baby of ${a} weeks feeds poorly and passes a lot of urine`, ages: [3, 20], clues: ['Small at birth', 'Parents without diabetes'], ab: 'Panel negative', cpep: 'Very low', labs: hi, sym: true },
  { kind: 't3c', who: (a) => `${an(a)} ${a}-year-old man has had three bouts of pancreatitis and pale, oily stools`, ages: [44, 63], clues: ['Losing weight', 'Low fecal elastase'], ab: 'Panel negative', cpep: 'Low', labs: mid, sym: false },
  { kind: 'ici', who: (a) => `${an(a)} ${a}-year-old woman, 9 weeks into nivolumab for melanoma, is suddenly thirsty`, ages: [48, 70], clues: ['A1c was 5.4% before treatment', 'Ketones 2.6 mmol/L'], ab: 'Negative', cpep: 'Under 80 pmol/L', labs: hi, sym: true },
  { kind: 't5', who: (a) => `${an(a)} ${a}-year-old farm worker, new in the country, is very thin, thirsty and tired`, ages: [18, 28], clues: ['BMI 16.8 since the teens', 'Hungry years as a child', 'No ketones in spite of high glucose'], ab: 'Panel negative', cpep: 'Low but present', labs: hi, sym: true },
];
export interface DxCase { labs: Lab[]; symptoms: boolean; who: string; persona: Persona | null }
/** A new person each seed. About 4 in 10 do not (yet) have diabetes, so the first question is a real one. */
export function dxCase(seed: number): DxCase {
  const R = rng(stir(seed, 7)); const roll = R();
  if (roll < 0.4) {
    const age = Math.round(span(R, 12, 68)); const who = `${an(age)} ${age}-year-old ${pick(R, age < 18 ? ['girl', 'boy'] : ['woman', 'man'])} without symptoms has a check because of ${pick(R, ['extra weight', 'a parent with type 2', 'high blood pressure', 'weight gain on a new medicine'])}`;
    const k = Math.floor(R() * 5);
    const labs: Lab[] = k === 0 ? [{ day: 'Visit 1', a1c: r1(span(R, 6.5, 6.9)), fpg: Math.round(span(R, 108, 124)) }]
      : k === 1 ? [{ day: 'Visit 1', a1c: r1(span(R, 5.7, 6.4)), fpg: Math.round(span(R, 96, 124)) }]
        : k === 2 ? [{ day: 'Visit 1', a1c: r1(span(R, 4.9, 5.5)), fpg: Math.round(span(R, 78, 97)) }]
          : k === 3 ? [{ day: 'Visit 1', fpg: Math.round(span(R, 127, 134)) }, { day: 'Visit 2, two weeks later', fpg: Math.round(span(R, 106, 123)) }]
            : [{ day: 'Visit 1', fpg: Math.round(span(R, 126, 138)) }];
    return { labs, symptoms: false, who, persona: null };
  }
  const p = pick(R, P); const age = Math.round(span(R, p.ages[0], p.ages[1]));
  return { labs: p.labs(R), symptoms: p.sym, who: p.who(age), persona: p };
}

/* ───────── type 1 stages ───────── */
export type Stage = 'none' | 'single' | 's1' | 's2' | 's3';
export function stageOf(ab: number, a1c: number, fpg: number, ogtt: number): Stage {
  if (ab < 1) return 'none';
  if (a1c >= 6.5 || fpg >= 126 || ogtt >= 200) return 's3';
  if (ab < 2) return 'single';
  return a1c >= 5.7 || fpg >= 100 || ogtt >= 140 ? 's2' : 's1';
}
const lerp = (p: [number, number][], x: number) => {
  if (x <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i]; return b + ((x - a) / (c - a)) * (d - b); }
  return p[p.length - 1][1];
};
/** Chance (percent) of clinical type 1 after so many years. Anchors: ADA 2026 section 2; straight lines between them. */
export function t1Risk(s: Stage, years: number) {
  if (s === 'none') return 0;
  if (s === 's3') return 100;
  if (s === 'single') return lerp([[0, 0], [10, 14.5]], years);
  if (s === 's2') return lerp([[0, 0], [2, 60], [5, 75]], years);
  return lerp([[0, 0], [5, 44], [10, 70], [15, 84]], years);
}
export const riskEnd: Record<Stage, number> = { none: 10, single: 10, s1: 15, s2: 5, s3: 1 };
/** Label of 2026: stage 2 from 1 year; new stage 3 at 8 to 17 years within 8 weeks. */
export function teplizumab(s: Stage, age: number, weeks: number): { ok: boolean; why: string } {
  if (s === 's2') return age >= 1 ? { ok: true, why: age >= 45 ? 'Stage 2 from age 1 year: on label, though the label notes little evidence from age 45.' : 'Stage 2 from age 1 year: on label. One course of 14 daily infusions, to delay stage 3.' } : { ok: false, why: 'Under 1 year: not on label.' };
  if (s === 's3') {
    if (age < 8 || age > 17) return { ok: false, why: 'New stage 3 is on label only from 8 to 17 years.' };
    return weeks <= 8 ? { ok: true, why: 'New stage 3 at 8 to 17 years, within 8 weeks: accelerated approval since June 2026. Two 12-day courses about 6 months apart, beside insulin.' } : { ok: false, why: 'More than 8 weeks since diagnosis: outside the label.' };
  }
  return { ok: false, why: s === 's1' ? 'Stage 1: glucose is still normal. Watch, and offer trials.' : 'Fewer than two antibodies: not stage 2.' };
}

/* ───────── when A1c misleads ───────── */
/** Teaching model: sugar on hemoglobin grows with glucose and with the age of the cell, so the reading scales with red-cell life (normal 120 days). */
export const a1cSeen = (mean: number, life: number) => a1cOf(mean) * (clamp(life, 10, 160) / 120);

/* ───────── 14-day sensor profile ───────── */
export type Agp = 'good' | 'nightLow' | 'dawn' | 'breakfast' | 'missed' | 'sportLow' | 'allHigh' | 'sparse' | 'both';
export const AGP_KINDS: Agp[] = ['nightLow', 'dawn', 'breakfast', 'missed', 'good', 'sportLow', 'both', 'allHigh', 'sparse'];
const bell = (t: number, m: number, w: number) => Math.exp(-((t - m) ** 2) / (2 * w * w));
const bump = (t: number, at: number, amp: number, peak = 1.1) => { const x = (t - at) / peak; return x <= 0 ? 0 : amp * x * Math.exp(1 - x); };
export const STEP_H = 0.25;
export interface Profile { kind: Agp; days: (number | null)[][]; all: number[]; active: number }
export function profile(seed: number): Profile {
  const R = rng(stir(seed, 11)); const N = normals(stir(seed, 13));
  const kind = seed === 1 ? 'nightLow' : pick(R, AGP_KINDS);
  const missedDays = new Set([1 + Math.floor(R() * 3), 5 + Math.floor(R() * 3), 9 + Math.floor(R() * 2), 12]);
  const days = Array.from({ length: 14 }, (_, d) => {
    const base = 116 + N() * 9 + (kind === 'allHigh' ? 68 : 0); let ar = 0;
    const meal = () => clamp(60 + N() * 20, 15, 115); const b = meal(), l = meal(), s = meal(); const shift = N() * 0.3;
    const low = kind === 'nightLow' || kind === 'both' ? 63 + N() * 9 : 0;
    const off = kind === 'sparse' && (d % 2 === 1 || d > 10);
    return Array.from({ length: 96 }, (_, i) => {
      const t = i * STEP_H; ar = 0.88 * ar + N() * 6;
      if (off) return null;
      let g = base + ar + bump(t, 7.5 + shift, kind === 'breakfast' || kind === 'both' ? b + 95 : b) + bump(t, 12.5 + shift, l) + bump(t, 18.5 + shift, s);
      g -= low * bell(t, 2.6, 1.5);
      if (kind === 'dawn') g += 78 * (1 / (1 + Math.exp(-(t - 5) * 1.6))) * (1 / (1 + Math.exp((t - 10.5) * 1.1)));
      if (kind === 'missed' && missedDays.has(d)) g += bump(t, 18.6, 165, 2.1);
      if (kind === 'sportLow' && d % 7 !== 0) g -= 64 * bell(t, 16.9, 1.05);
      return Math.round(clamp(g, 41, 400));
    });
  });
  const all = days.flat().filter((v): v is number => v !== null);
  return { kind, days, all, active: (100 * all.length) / (14 * 96) };
}
export const quant = (v: number[], q: number) => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b); const k = (s.length - 1) * q; const i = Math.floor(k); return s[i] + (s[Math.min(s.length - 1, i + 1)] - s[i]) * (k - i); };
/** Percentile bands (5, 25, 50, 75, 95) for each half hour of the folded day. */
export function fold(p: Profile) {
  return Array.from({ length: 48 }, (_, h) => {
    const v = p.days.flatMap((d) => [d[h * 2], d[h * 2 + 1]]).filter((x): x is number => x !== null);
    return { t: h / 2 + 0.25, p5: quant(v, 0.05), p25: quant(v, 0.25), p50: quant(v, 0.5), p75: quant(v, 0.75), p95: quant(v, 0.95) };
  });
}

/* ───────── two years of A1c ───────── */
export type Course = 'steady' | 'drift' | 'stuck' | 'spike' | 'lie';
export interface A1cCourse { kind: Course; a1c: [number, number][]; sensor: [number, number][]; mark: { t: number; label: string } | null }
/** Nine visits, 3 months apart. Drift is a rise of 1.2 to 1.8 points in 24 months. */
export function a1cCourse(seed: number): A1cCourse {
  const R = rng(stir(seed, 17)); const N = normals(stir(seed, 19)); const kinds: Course[] = ['drift', 'steady', 'lie', 'stuck', 'spike'];
  const kind = seed === 1 ? 'drift' : pick(R, kinds); const at = pick(R, [9, 12, 15]);
  const start = kind === 'stuck' ? span(R, 7.9, 8.6) : kind === 'drift' ? span(R, 6.4, 6.8) : span(R, 6.3, 6.6); const rise = span(R, 1.2, 1.8);
  const truth = (t: number) => (kind === 'drift' ? start + (rise * t) / 24 : kind === 'spike' && t >= at && t < at + 4 ? start + (t === at ? 1.4 : 0.7) : start);
  const T = Array.from({ length: 9 }, (_, i) => i * 3);
  const drop = (t: number) => (kind === 'lie' && t >= at ? (t < at + 3 ? 1.3 : t < at + 6 ? 0.6 : 0) : 0);
  return {
    kind,
    a1c: T.map((t) => [t, r1(truth(t) - drop(t) + N() * 0.1)]),
    sensor: T.map((t) => [t, r1(truth(t) + 0.05 + N() * 0.08)]),
    mark: kind === 'spike' ? { t: at, label: 'steroid tablets' } : kind === 'lie' ? { t: at - 1.5, label: 'blood transfusion' } : null,
  };
}

/* ───────── a goal for this person ───────── */
export type Health = 'well' | 'several' | 'frail';
export interface GoalIn { age: number; type: 't1' | 't2'; health: Health; lowDrug: boolean; severeLow: boolean; aid: boolean }
export interface Goal { lo: number; hi: number; text: string; range: 'adult' | 'older'; reasons: { up: boolean; text: string }[] }
export function goalFor(p: GoalIn): Goal {
  const r: Goal['reasons'] = [];
  if (p.age < 18) {
    if (p.severeLow) { r.push({ up: true, text: 'A severe low: raise the goal for some weeks and find the cause.' }); return { lo: 6.5, hi: 7.5, range: 'adult', text: 'Under 7.5% for now', reasons: r }; }
    if (p.type === 't2') { r.push({ up: false, text: 'Type 2 in youth harms kidneys and eyes early, and most drugs for it rarely cause lows.' }); return { lo: 5.8, hi: 6.5, range: 'adult', text: 'Under 6.5%', reasons: r }; }
    r.push({ up: false, text: 'Decades ahead: every point lower counts for longest.' });
    if (p.aid) { r.push({ up: false, text: 'A sensor with automated insulin makes a lower goal safe.' }); return { lo: 5.8, hi: 6.5, range: 'adult', text: 'ISPAD: 6.5% or less. ADA: under 7%, lower if it comes without lows', reasons: r }; }
    return { lo: 6, hi: 7, range: 'adult', text: 'Under 7%', reasons: r };
  }
  if (p.health === 'frail') {
    r.push({ up: true, text: 'Frail, or a short life ahead: lows and falls do harm this year, eyes and kidneys gain only after many years.' });
    if (p.lowDrug) r.push({ up: true, text: 'Insulin or a sulfonylurea: cut the dose or change the drug first.' });
    return { lo: 7.5, hi: 8.5, range: 'older', text: 'No tight A1c goal: avoid lows and the symptoms of high glucose', reasons: r };
  }
  if (p.health === 'several') r.push({ up: true, text: 'Several other illnesses: the benefit comes later than the harm of lows.' });
  if (p.severeLow) r.push({ up: true, text: 'A severe low in the past year: safety first, then ask why.' });
  if (p.lowDrug) r.push({ up: true, text: 'Insulin or a sulfonylurea can cause lows.' }); else r.push({ up: false, text: 'No drug that causes lows: going lower costs little.' });
  if (p.health === 'well' && p.age < 65) r.push({ up: false, text: 'Many years ahead in which eyes, kidneys and nerves gain.' });
  if (p.aid) r.push({ up: false, text: 'A sensor with automated insulin cuts lows, so a lower goal is safer.' });
  if (p.health === 'several') return { lo: 7, hi: 8, range: p.age >= 65 ? 'older' : 'adult', text: 'Under 8%', reasons: r };
  if (p.severeLow) return { lo: 7, hi: 8, range: 'adult', text: 'Up to 8% for now, then back down', reasons: r };
  if (!p.lowDrug || p.aid) return { lo: 5.8, hi: 6.5, range: 'adult', text: 'Under 7%, and under 6.5% if it comes without lows', reasons: r };
  return { lo: 6.2, hi: 7, range: 'adult', text: 'Under 7%', reasons: r };
}

/* ───────── a meal ───────── */
export interface Meal { carbs: number; fiber: number; fat: number; vegFirst: boolean; walk: boolean; who: 'none' | 't2' | 't1'; bolus: 'before' | 'with' | 'after' }
/** Teaching model of the four hours after a meal, in mg/dL. Vegetables and protein first is sized on Shukla 2015. */
export function mealCurve(m: Meal): [number, number][] {
  const base = m.who === 'none' ? 90 : m.who === 't2' ? 130 : 125; const k = m.who === 'none' ? 0.62 : m.who === 't2' ? 1.55 : 1.5;
  let amp = m.carbs * k * (1 - 0.018 * m.fiber) * (1 - 0.005 * m.fat); let peak = (m.who === 'none' ? 42 : 70) + m.fat * 0.9 + m.fiber * 0.8;
  if (m.vegFirst) { amp *= 0.5; peak += 14; }
  if (m.walk) amp *= 0.8;
  if (m.who === 't1') amp *= m.bolus === 'before' ? 0.7 : m.bolus === 'with' ? 1 : 1.35;
  const tail = m.fat * (m.who === 'none' ? 0.15 : 0.7);
  return Array.from({ length: 49 }, (_, i) => {
    const t = i * 5; const x = t / peak; let g = base + (x <= 0 ? 0 : amp * Math.pow(x, 1.4) * Math.exp(1.4 * (1 - x))) + tail * bell(t, 190, 55) * Math.min(1, t / 60);
    if (m.who === 't1' && m.bolus === 'after') g -= 34 * bell(t, 230, 45);
    return [t, Math.round(clamp(g, 45, 380))];
  });
}

/* ───────── sick days ───────── */
export type Move = 'home' | 'call' | 'ed';
export interface SickPoint { t: number; glucose: number; ketones: number; vomit: number; alert: boolean }
/** ISPAD 2022 for children with type 1: under 0.6 fine; over 1.5 or vomiting past 2 hours call now; 3.0 or more, drowsy or deep breathing: emergency department. */
export function sickMove(p: SickPoint): { move: Move; why: string } {
  if (!p.alert) return { move: 'ed', why: 'Drowsy or breathing deep and fast: emergency department now, whatever the numbers.' };
  if (p.ketones >= 3) return { move: 'ed', why: `Ketones ${p.ketones} mmol/L: 3.0 or more suggests ketoacidosis. Go now.` };
  if (p.vomit > 2) return { move: 'call', why: `Vomiting for ${p.vomit} hours: past 2 hours, get urgent advice. Vomiting means too little insulin until shown otherwise.` };
  if (p.ketones > 1.5) return { move: 'call', why: `Ketones ${p.ketones} mmol/L: over 1.5 needs the team on the phone now, with the written ketone plan open.` };
  if (p.glucose < 70) return { move: 'call', why: `Glucose ${p.glucose} mg/dL while food will not stay down: sugar by mouth, recheck in 15 minutes, and call for a dose plan. Do not stop insulin.` };
  if (p.ketones >= 0.6) return { move: 'home', why: `Ketones ${p.ketones} mmol/L: raised but not over 1.5. Fluids, the written ketone plan, and check again in 1 to 2 hours.` };
  return { move: 'home', why: 'Ketones under 0.6 and drinking: stay home. Check glucose and ketones every 1 to 2 hours while unwell.' };
}
export function sickRun(seed: number): SickPoint[] {
  const R = rng(stir(seed, 23)); const kind = seed === 1 ? 1 : Math.floor(R() * 4); // 0 settles, 1 ketones climb, 2 vomiting, 3 low
  const end = kind === 1 ? span(R, 3.1, 4.4) : kind === 2 ? span(R, 1.2, 2.6) : 0.9; const top = span(R, 0.7, 1.3); const drowsy = end > 3.8;
  return Array.from({ length: 6 }, (_, i) => {
    const q = i / 5; const ket = kind === 0 ? 0.2 + (top - 0.2) * Math.sin(Math.PI * q) : 0.3 + (end - 0.3) * Math.pow(q, 1.3);
    const glu = kind === 3 ? 150 - 88 * Math.min(1, q * 1.5) : kind === 0 ? 170 + 95 * Math.sin(Math.PI * q) : 190 + 150 * q; const vomit = kind === 2 ? Math.max(0, i - 1) * 1.5 : 0;
    return { t: i * (kind === 0 ? 6 : 3), glucose: Math.round(glu + (R() - 0.5) * 16), ketones: r1(Math.max(0.1, ket)), vomit, alert: !(kind === 1 && i === 5 && drowsy) };
  });
}

/* ───────── remission ───────── */
/** DiRECT 2018, all participants at 12 months: weight lost and number in remission. */
export const DIRECT: { lo: number; hi: number; label: string; n: number; of: number }[] = [
  { lo: -99, hi: 0, label: 'gained weight', n: 0, of: 76 }, { lo: 0, hi: 5, label: '0 to 5 kg', n: 6, of: 89 }, { lo: 5, hi: 10, label: '5 to 10 kg', n: 19, of: 56 }, { lo: 10, hi: 15, label: '10 to 15 kg', n: 16, of: 28 }, { lo: 15, hi: 99, label: '15 kg or more', n: 31, of: 36 },
];
export const directBand = (kg: number) => DIRECT.find((b) => kg >= b.lo && kg < b.hi) ?? DIRECT[DIRECT.length - 1];

/* ───────── children: insulin ───────── */
export type Phase = 'remission' | 'preschool' | 'child' | 'puberty';
export const PHASE: Record<Phase, { name: string; lo: number; hi: number; basal: [number, number]; carb: number; note: string }> = {
  remission: { name: 'Honeymoon', lo: 0.2, hi: 0.5, basal: [30, 50], carb: 500, note: 'Under 0.5 units/kg/day. Keep some insulin going, and expect the need to rise.' },
  preschool: { name: 'Under 6 years', lo: 0.4, hi: 0.8, basal: [20, 40], carb: 330, note: '0.4 to 0.8 units/kg/day. Less basal, more with meals; the 500 rule gives too little, so use 330 or 250.' },
  child: { name: 'Before puberty', lo: 0.7, hi: 1, basal: [30, 50], carb: 500, note: '0.7 to 1.0 units/kg/day once the honeymoon is over.' },
  puberty: { name: 'Puberty', lo: 1, hi: 2, basal: [30, 50], carb: 500, note: '1 to 2 units/kg/day: growth hormone and sex steroids make insulin work less well.' },
};
export const carbRatio = (tdd: number, rule = 500) => rule / Math.max(1, tdd);
export const correction = (tdd: number, rule = 1800) => rule / Math.max(1, tdd);
export const half = (v: number) => Math.round(v * 2) / 2;
/** Partial remission: A1c plus 4 times the daily dose per kg, 9 or less. */
export const idaa1c = (a1c: number, perKg: number) => a1c + 4 * perKg;
export function mealDose(grams: number, glucose: number, target: number, tdd: number, rule: number) {
  const food = grams / carbRatio(tdd, rule); const corr = Math.max(0, (glucose - target) / correction(tdd)); return { food, corr, total: food + corr };
}
/** Typical need after diagnosis, units/kg/day: falls into the honeymoon, then climbs back (teaching curve; mean remission 13 months). */
export function needCurve(phase: Phase, months: number) {
  const full = phase === 'puberty' ? 1.3 : phase === 'preschool' ? 0.6 : 0.85; const dip = 0.35; const down = 1 / (1 + Math.exp(-(months - 1.6) * 2.2)); const back = 1 / (1 + Math.exp(-(months - 14) * 0.45));
  return clamp(full * (1 - down) + (dip * (1 - back) + full * back) * down, 0.1, 2);
}

/* ───────── children: a school day ───────── */
export type GymMove = 'go' | 'snack' | 'treat' | 'wait';
/** Before gym: ADA 2026 section 14 and ISPAD. */
export function gymMove(g: number, ket: number): { move: GymMove; why: string } {
  if (g < 70) return { move: 'treat', why: 'Under 70 is a low: fast sugar (15 g, or about 0.3 g/kg in a small child), recheck in 15 minutes, no gym until it is up and holding.' };
  if (ket > 1.5) return { move: 'wait', why: `Ketones ${ket} mmol/L: over 1.5 with too little insulin rules out sport. Exercise would push glucose and ketones higher. Open the written ketone plan and call home.` };
  if (g >= 350) return { move: 'wait', why: '350 mg/dL or more: put off hard exercise, check ketones, find out whether insulin was missed.' };
  if (g < 126) return { move: 'snack', why: 'Under 126 before a run or game: 10 to 20 g of carbohydrate first. Under 90, wait until it climbs.' };
  return { move: 'go', why: g <= 180 ? '126 to 180 mg/dL is the band to start in. Sugar in the bag, sensor on.' : 'Above 180 with low ketones: gym is fine and will bring it down. Watch the sensor.' };
}

/* ───────── children: screens ───────── */
export type ScreenId = 'tsh' | 'celiac' | 'lipid' | 'uacr' | 'eye' | 'foot';
export interface Kid { type: 't1' | 't2'; age: number; dx: number; pubertyAge: number; name: string; last: Record<ScreenId, number | null> }
export const SCREENS: { id: ScreenId; name: string; hue: number; test: string }[] = [
  { id: 'tsh', name: 'Thyroid', hue: 205, test: 'TSH' }, { id: 'celiac', name: 'Celiac', hue: 38, test: 'tTG-IgA with total IgA' },
  { id: 'lipid', name: 'Lipids', hue: 280, test: 'Lipid panel' }, { id: 'uacr', name: 'Kidney', hue: 335, test: 'Urine albumin-to-creatinine ratio' },
  { id: 'eye', name: 'Eyes', hue: 160, test: 'Dilated exam or retinal photo' }, { id: 'foot', name: 'Feet', hue: 20, test: '10-g monofilament and tuning fork' },
];
/** First due age and interval in years. ADA 2026 section 14. */
export function screenRule(k: Pick<Kid, 'type' | 'dx' | 'pubertyAge'>, id: ScreenId): { from: number; every: number; text: string } | null {
  const p = Math.min(11, k.pubertyAge);
  if (k.type === 't2') return id === 'tsh' || id === 'celiac' ? null : { from: k.dx, every: 1, text: 'Type 2: at diagnosis, then every year' };
  if (id === 'tsh') return { from: k.dx, every: 2, text: 'Soon after diagnosis, then every 1 to 2 years' };
  if (id === 'celiac') return { from: k.dx, every: 3, text: 'Soon after diagnosis, within 2 years, again after 5 years' };
  if (id === 'lipid') return { from: k.dx, every: 3, text: 'Soon after diagnosis, at 9 to 11 years, then every 3 years if LDL is 100 or less' };
  if (id === 'eye') return { from: Math.max(p, k.dx + 3), every: 2, text: 'From 11 years or puberty, once 3 to 5 years with type 1; every 2 years' };
  return { from: Math.max(p, k.dx + 5), every: 1, text: 'From 11 years or puberty, once 5 years with type 1; every year' };
}
export const isDue = (k: Kid, id: ScreenId) => { const r = screenRule(k, id); if (!r || k.age < r.from) return false; const l = k.last[id]; return l === null || k.age - l >= r.every; };
export function screenKid(seed: number): Kid {
  const R = rng(stir(seed, 29)); const type = R() < 0.72 ? 't1' : 't2'; const pubertyAge = Math.round(span(R, 10, 13));
  const age = Math.round(type === 't2' ? span(R, 12, 17) : span(R, 7, 17)); const years = type === 't2' ? Math.round(span(R, 0, 4)) : Math.round(span(R, 1, Math.min(10, age - 2))); const dx = Math.max(type === 't2' ? 10 : 1, age - years);
  const k: Kid = { type, age, dx, pubertyAge, name: pick(R, ['Amira', 'Diego', 'Noah', 'Lena', 'Kofi', 'Mei', 'Sofia', 'Yusuf', 'Ruth', 'Tyrell']), last: { tsh: null, celiac: null, lipid: null, uacr: null, eye: null, foot: null } };
  for (const s of SCREENS) {
    const r = screenRule(k, s.id); if (!r || r.from > age) continue;
    const late = R() < 0.5; const l = age - r.every * (late ? span(R, 1.2, 1.7) : span(R, 0.3, 0.75));
    k.last[s.id] = l >= r.from ? r1(l) : late ? null : r1(Math.max(r.from, age - 0.2 * r.every));
  }
  return k;
}

const sum = (r: Ranges) => r.vlow + r.low + r.tir + r.high + r.vhigh;
export const TESTS: SelfTest[] = [
  ['eAG at A1c 7% is 154 mg/dL', eag(7), 154.2, 0.05],
  ['A1c from a mean of 154.2', a1cOf(154.2), 7, 0.001],
  ['GMI at 150 mg/dL', gmi(150), 6.898, 0.001],
  ['CV of 100, 150, 200', cvOf([100, 150, 200]), 27.217, 0.01],
  ['500 rule at 40 units a day', carbRatio(40), 12.5, 0.001],
  ['1800 rule at 40 units a day', correction(40), 45, 0.001],
  ['ranges of readings add to 100', sum(ranges([40, 60, 120, 200, 300])), 100, 1e-9],
  ['ranges from mean and CV add to 100', sum(rangesFrom(160, 34)), 100, 1e-6],
  ['one of five in range is 20%', ranges([40, 60, 120, 200, 300]).tir, 20, 1e-9],
  ['meal dose: 60 g, 200 to 110, 40 units a day', mealDose(60, 200, 110, 40, 500).total, 6.8, 0.001],
  ['partial remission: A1c 7, 0.4 units/kg', idaa1c(7, 0.4), 8.6, 1e-9],
  ['stage 1 risk at 10 years', t1Risk('s1', 10), 70, 1e-9],
  ['DiRECT 12 kg band, percent', (100 * directBand(12).n) / directBand(12).of, 57.14, 0.01],
  ['one result over the cut asks for a repeat', diagnose([{ day: '1', a1c: 6.6, fpg: 118 }], false).dx === 'repeat' ? 1 : 0, 1, 0],
  ['two tests over the cut on one day make the diagnosis', diagnose([{ day: '1', a1c: 6.6, fpg: 130 }], false).dx === 'diabetes' ? 1 : 0, 1, 0],
];
