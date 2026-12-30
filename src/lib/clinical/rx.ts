import type { SelfTest } from './types';
import { rng } from '../skin';
import { approach, clamp, normals } from '../longrun';
import { atZ, type Sex } from '../growth';

// Medicines over years: refills, missed doses, dose steps, drug checks, stopping. Teaching models; every anchor is cited in the tools.
const pick = <T,>(R: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
const between = (R: () => number, lo: number, hi: number) => lo + R() * (hi - lo);
export const r1 = (v: number) => Math.round(v * 10) / 10;

/* ── refills ── */
export interface FillRec { day: number; supply: number }
/** Days covered in [first fill, end). An early fill waits until the old supply has run out. */
export function covered(fills: FillRec[], end: number): boolean[] {
  const out = Array.from({ length: Math.max(0, end) }, () => false); let free = 0;
  [...fills].sort((a, b) => a.day - b.day).forEach((f) => { const from = Math.max(f.day, free); for (let d = from; d < from + f.supply && d < end; d++) if (d >= 0) out[d] = true; free = from + f.supply; });
  return out;
}
export function pdc(fills: FillRec[], end: number) {
  if (!fills.length) return 0; const first = Math.min(...fills.map((f) => f.day)); const days = end - first; if (days <= 0) return 0;
  return (100 * covered(fills, end).slice(first).filter(Boolean).length) / days;
}
/** Tablets on hand each day if one is taken daily; the pile that auto-refill builds. */
export function stock(fills: FillRec[], end: number, daily = 1): number[] {
  const out: number[] = []; let s = 0; for (let d = 0; d < end; d++) { s += fills.filter((f) => f.day === d).reduce((a, f) => a + f.supply, 0); s = Math.max(0, s - daily); out.push(s); } return out;
}
export type Shape = 'steady' | 'stopped' | 'stretch' | 'holiday' | 'auto';
export const SHAPES: { v: Shape; l: string; ask: string; fix: string }[] = [
  { v: 'steady', l: 'Taken steadily', ask: '“You fill this on time every month. How do you manage that?”', fix: 'Keep the plan. If the number is still off goal, the dose or the drug is the question now.' },
  { v: 'stopped', l: 'Started, then stopped', ask: '“The last fill was a while ago. What made you stop?”', fix: 'Look for a side effect, a fear, a feeling of being cured, or a refill that ran out. A new start needs a new talk.' },
  { v: 'stretch', l: 'Stretched: every box lasts too long', ask: '“Has cost ever made you skip or stretch this?”', fix: 'Cost first, then dosing times. Look for a cheaper drug on the plan, a 90-day fill, a combination pill.' },
  { v: 'holiday', l: 'One long hole', ask: '“What was going on in those weeks?”', fix: 'A trip, a hospital stay, a lapse in insurance, a move. Plan for the next one: vacation supply, a number to call.' },
  { v: 'auto', l: 'Boxes pile up', ask: '“How many boxes are at home right now?”', fix: 'Auto-refill sends drug whether it is taken or not. PDC reads 100% here. Count the pile, ask about the last 7 days.' },
];
const PEOPLE = ['Rosa, 63', 'Dwayne, 57', 'Ines, 44', 'Mr. Kowalski, 71', 'Thandi, 39', 'Omar, 52', 'Mrs. Tran, 68', 'Caleb, 16', 'Leila, 48', 'Jorge, 60', 'Keisha, 34', 'Sam, 13'];
const WHAT = ['atorvastatin', 'lisinopril', 'metformin XR', 'losartan', 'an inhaled steroid', 'levothyroxine'];
export function refillYear(seed: number) {
  const R = rng(seed * 13 + 5); const shape = pick(R, SHAPES.map((s) => s.v)); const fills: FillRec[] = []; let d = Math.floor(R() * 6);
  const stopAt = 2 + Math.floor(R() * 4), holeAt = 2 + Math.floor(R() * 6), hole = Math.round(between(R, 38, 64)), slow = between(R, 1.45, 2.05);
  for (let i = 0; d < 360 && i < 24; i++) {
    if (shape === 'stopped' && i >= stopAt) break;
    fills.push({ day: d, supply: 30 });
    const jit = Math.round((R() - 0.45) * 5);
    d += shape === 'stretch' ? Math.round(30 * slow) + jit * 2 : shape === 'auto' ? 23 : 30 + jit + (shape === 'holiday' && i === holeAt ? hole : 0);
  }
  return { who: pick(R, PEOPLE), drug: pick(R, WHAT), shape, fills };
}

/* ── missed doses: one compartment, 100 = the usual peak ── */
export const decay = (t: number, half: number) => Math.pow(0.5, Math.max(0, t) / Math.max(0.01, half));
/** Trough as a share of the peak at steady state. */
export const troughShare = (half: number, tau: number) => decay(tau, half);
/** late: hours of delay for each dose, null = missed. Steady state before dose 0. */
export function levelAt(t: number, half: number, tau: number, late: (number | null)[]) {
  const unit = 1 - decay(tau, half); let c = (1 - unit) * decay(t, half);
  late.forEach((l, i) => { if (l === null) return; const at = i * tau + l; if (t >= at) c += unit * decay(t - at, half); });
  return 100 * c;
}
/** Hours past the due time before the level falls to `line` percent of the usual trough. */
export const spare = (half: number, line: number) => half * Math.log2(100 / clamp(line, 1, 100));
export const MISS: { id: string; name: string; half: number; tau: number; line: number; note: string; src: string }[] = [
  { id: 'levo', name: 'Levothyroxine, once a day', half: 156, tau: 24, line: 80, note: 'Half-life 6 to 7 days. A missed tablet hardly shows.', src: 'rx-levo' },
  { id: 'apix', name: 'Apixaban, twice a day', half: 12, tau: 12, line: 70, note: 'Half-life about 12 hours. Take it the same day; do not double.', src: 'rx-apix' },
  { id: 'lev', name: 'Levetiracetam in a child, twice a day', half: 5, tau: 12, line: 70, note: 'Half-life about 5 hours in children. One missed dose leaves most of a day bare.', src: 'rx-lev' },
  { id: 'li', name: 'Lithium, once a day', half: 24, tau: 24, line: 70, note: 'Half-life 18 to 36 hours.', src: 'rx-lius' },
  { id: 'amio', name: 'Amiodarone, once a day', half: 1272, tau: 24, line: 80, note: 'Half-life about 53 days. Weeks of missed tablets go unseen, and so do weeks of side effects after a stop.', src: 'rx-amio' },
];

/* ── a year of statin, placebo and nothing ── */
export type Arm = 'statin' | 'placebo' | 'none';
export type Truth = 'tablet' | 'drug' | 'same';
export function samsonYear(seed: number) {
  const R = rng(seed * 29 + 11), N = normals(seed * 31 + 3); const u = R(); const truth: Truth = u < 0.55 ? 'tablet' : u < 0.8 ? 'drug' : 'same';
  const base = between(R, 5, 12), rise = truth === 'same' ? 0 : between(R, 9, 16);
  const arms: Arm[] = []; for (let b = 0; b < 4; b++) { const g: Arm[] = ['statin', 'placebo', 'none']; for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [g[i], g[j]] = [g[j], g[i]]; } arms.push(...g); }
  const score = arms.map((a) => clamp(base + (a === 'none' ? 0 : a === 'statin' ? rise : truth === 'tablet' ? rise * 0.95 : 0) + N() * 1.5, 0, 60));
  const mean = (a: Arm) => { const v = score.filter((_, i) => arms[i] === a); return v.reduce((x, y) => x + y, 0) / Math.max(1, v.length); };
  return { truth, months: arms.map((arm, i) => ({ arm, score: r1(score[i]) })), statin: mean('statin'), placebo: mean('placebo'), none: mean('none') };
}
/** Share of the statin-period burden that a blank tablet also brings. Null when the statin brings none. */
export const nocebo = (none: number, placebo: number, statin: number) => (statin - none < 4 ? null : clamp((placebo - none) / (statin - none), 0, 1.5));

/* ── simplify the day ── */
export const SLOTS = [{ l: 'On waking', s: 'Wake', h: 6.5 }, { l: 'Breakfast', s: 'Bkfst', h: 7.5 }, { l: 'Noon', s: 'Noon', h: 12.5 }, { l: 'Dinner', s: 'Dinner', h: 18.5 }, { l: 'Bedtime', s: 'Bed', h: 22 }];
export interface Med { id: string; name: string; now: number[]; n: number; ok: number[]; long?: { name: string; n: 1; ok: number[] }; why: string }
export const MEDS: Med[] = [
  { id: 'levo', name: 'Levothyroxine', now: [0], n: 1, ok: [0], why: 'Empty stomach on waking, 30 to 60 minutes before breakfast. Iron and calcium stay 4 hours away.' },
  { id: 'ca', name: 'Calcium carbonate', now: [1], n: 1, ok: [1, 2, 3], why: 'With a meal, and 4 hours from levothyroxine.' },
  { id: 'fe', name: 'Iron', now: [2], n: 1, ok: [1, 2, 3, 4], why: 'Any time that is 4 hours from levothyroxine.' },
  { id: 'metf', name: 'Metformin 500 mg', now: [1, 3], n: 2, ok: [1, 3], long: { name: 'extended-release, with dinner', n: 1, ok: [3] }, why: 'Twice a day with meals, or the slow form once a day with dinner.' },
  { id: 'meto', name: 'Metoprolol tartrate', now: [1, 4], n: 2, ok: [0, 1, 3, 4], long: { name: 'metoprolol succinate, once', n: 1, ok: [0, 1, 2, 3, 4] }, why: 'The tartrate form is taken twice a day, the succinate form once.' },
  { id: 'apix', name: 'Apixaban', now: [2, 4], n: 2, ok: [0, 1, 3, 4], why: 'Twice a day, about 12 hours apart. There is no once-a-day form.' },
  { id: 'lisi', name: 'Lisinopril', now: [2], n: 1, ok: [0, 1, 2, 3, 4], why: 'Once a day at any time.' },
  { id: 'aml', name: 'Amlodipine', now: [3], n: 1, ok: [0, 1, 2, 3, 4], why: 'Once a day at any time.' },
  { id: 'ator', name: 'Atorvastatin', now: [4], n: 1, ok: [0, 1, 2, 3, 4], why: 'Once a day at any time; it need not be bedtime.' },
  { id: 'furo', name: 'Furosemide', now: [2], n: 1, ok: [0, 1, 2], why: 'Early in the day, or the night is spent walking to the toilet.' },
  { id: 'sert', name: 'Sertraline', now: [4], n: 1, ok: [0, 1, 2, 3, 4], why: 'Once a day, morning or evening.' },
  { id: 'gaba', name: 'Gabapentin', now: [1, 2, 4], n: 3, ok: [0, 1, 2, 3, 4], why: 'Three times a day; its half-life is 5 to 7 hours.' },
];
export function pillDay(seed: number) { const R = rng(seed * 17 + 2); const pool = MEDS.map((m) => ({ m, k: m.id === 'gaba' ? 0.55 + R() * 0.6 : R() })).sort((a, b) => a.k - b.k).slice(0, 7).map((x) => x.m); return MEDS.filter((m) => pool.includes(m)); }
export interface Take { long: boolean; at: number[] }
const okSlots = (m: Med, long: boolean, levo: boolean) => { const o = long && m.long ? m.long.ok : m.ok; return levo && (m.id === 'ca' || m.id === 'fe') ? o.filter((s) => s !== 1 && s !== 0) : o; };
const hours = (at: number[]) => { const h = at.map((i) => SLOTS[i].h).sort((a, b) => a - b); return h.length < 2 ? 24 : Math.min(...h.slice(1).map((v, i) => v - h[i])); };
export function medFault(m: Med, t: Take, levo: boolean): string | null {
  const n = t.long && m.long ? 1 : m.n; if (t.at.length !== n) return `needs ${n === 1 ? 'one time' : `${n} times`} a day`;
  if (t.at.some((s) => !okSlots(m, t.long, levo).includes(s))) return m.why;
  if (n === 2 && hours(t.at) < 10.5) return 'two doses need about 12 hours between them';
  if (n === 3 && hours(t.at) < 3.5) return 'three doses should be spread over the day';
  return null;
}
const combos = (a: number[], n: number): number[][] => (n === 0 ? [[]] : a.flatMap((v, i) => combos(a.slice(i + 1), n - 1).map((c) => [v, ...c])));
/** Fewest times a day that satisfy every rule, with one way to do it. */
export function bestDay(meds: Med[]): { times: number[]; take: Record<string, Take> } {
  const levo = meds.some((m) => m.id === 'levo'); const masks = Array.from({ length: 31 }, (_, i) => SLOTS.map((_, s) => s).filter((s) => (i + 1) & (1 << s))).sort((a, b) => a.length - b.length);
  for (const times of masks) {
    const take: Record<string, Take> = {}; let fine = true;
    for (const m of meds) {
      const tries: Take[] = [...combos(times, m.n).map((at) => ({ long: false, at })), ...(m.long ? times.map((s) => ({ long: true, at: [s] })) : [])];
      const hit = tries.find((t) => !medFault(m, t, levo)); if (!hit) { fine = false; break; } take[m.id] = hit;
    }
    if (fine) return { times, take };
  }
  return { times: [0, 1, 2, 3, 4], take: Object.fromEntries(meds.map((m) => [m.id, { long: false, at: m.now }])) };
}
export const timesOf = (take: Record<string, Take>) => [...new Set(Object.values(take).flatMap((t) => t.at))].sort((a, b) => a - b);

/* ── inertia ── */
/** Mean wait for one step, in months: visit gap over the chance to act. */
export const meanWait = (gap: number, chance: number) => gap / clamp(chance, 0.01, 1);
/** Median wait: first visit by which half the people have had the step. */
export const medianWait = (gap: number, chance: number) => (chance >= 0.5 ? gap : gap * Math.ceil(Math.log(0.5) / Math.log(1 - clamp(chance, 0.01, 0.99))));
export function inertiaRun(o: { gap: number; chance: number; need: number; seed: number; months?: number }) {
  const { gap, chance, need, seed } = o; const M = o.months ?? 60; const R = rng(seed * 7 + 1); const steps: number[] = [];
  let next = gap; const pts: [number, number][] = []; const drop = 1.9 / need;
  const val = (t: number) => 8.5 + 0.006 * t - steps.reduce((a, s) => a + (t > s ? drop - approach(drop, 0, 1, t - s) : 0), 0);
  const visits: { t: number; acted: boolean }[] = [];
  for (let t = 0; t <= M + 1e-9; t += 0.5) {
    if (t + 1e-9 >= next) { const settled = !steps.length || t - steps[steps.length - 1] >= 2.9; const above = val(t) > 7 && steps.length < need; const acted = above && settled && R() < chance; if (acted) steps.push(t); visits.push({ t, acted }); next += gap; }
    pts.push([t, val(t)]);
  }
  const above = pts.filter((p) => p[1] > 7).length * 0.5; const area = pts.reduce((a, p) => a + Math.max(0, p[1] - 7) * 0.5, 0);
  return { pts, steps, visits, above: Math.min(M, above), area };
}

/* ── outgrowing a dose ── */
export interface GrowDrug { id: string; name: string; unit: string; from: number; to: number; aim: (m: number) => number; band: (m: number) => [number, number]; step: number; cap: number; per: string; top: number }
export const GROW: GrowDrug[] = [
  { id: 'lev', name: 'Levetiracetam, per dose, twice a day', unit: 'mg', from: 48, to: 120, aim: () => 28, band: () => [20, 30], step: 10, cap: 1500, per: 'mg/kg per dose', top: 34 },
  { id: 'levo', name: 'Levothyroxine, once a day', unit: 'mcg', from: 12, to: 120, aim: (m) => (m < 72 ? 5.5 : 4.5), band: (m) => (m < 72 ? [5, 6] : [4, 5]), step: 12.5, cap: 200, per: 'mcg/kg a day', top: 8 },
];
export const kgAt = (sex: Sex, z: number, month: number) => atZ('weight', sex, clamp(month, 0, 120), z);
export const doseFor = (d: GrowDrug, kg: number, month: number) => Math.min(d.cap, Math.max(d.step, Math.round((d.aim(month) * kg) / d.step) * d.step));
export const perKg = (dose: number, kg: number) => dose / Math.max(0.5, kg);
export function growRun(d: GrowDrug, sex: Sex, z: number, raises: number[]) {
  const out: { m: number; kg: number; dose: number; per: number; ok: boolean }[] = []; let dose = 0;
  for (let m = d.from; m <= d.to; m++) { const kg = kgAt(sex, z, m); if (m === d.from || raises.includes(m)) dose = doseFor(d, kg, m); const per = perKg(dose, kg); const [lo, hi] = d.band(m); out.push({ m, kg, dose, per, ok: per >= lo * 0.98 && (per <= hi * 1.05) }); }
  return out;
}

/* ── does it work in this person ── */
export type Resp = 'works' | 'none' | 'fades';
export const PERIODS = [{ on: false, l: 'before' }, { on: true, l: 'on 1' }, { on: false, l: 'off 1' }, { on: true, l: 'on 2' }, { on: false, l: 'off 2' }];
export function nOf1(seed: number) {
  const R = rng(seed * 41 + 9), N = normals(seed * 43 + 7); const u = R(); const truth: Resp = u < 0.4 ? 'works' : u < 0.7 ? 'none' : 'fades';
  const base = between(R, 6, 7.6), eff = truth === 'works' ? between(R, 2.2, 3.4) : 0, bad = truth === 'none' ? between(R, 0.8, 1.6) : 0.4; const days: { d: number; v: number; p: number }[] = [];
  for (let d = 0; d < 70; d++) { const p = Math.floor(d / 14); const x = d % 14; const drug = PERIODS[p].on ? 1 - decay(x, 1.5) : p === 0 ? 0 : decay(x, 1.5); const drift = truth === 'fades' ? 4 * (1 - decay(Math.max(0, d - 8), 14)) : 0; const start = bad * decay(Math.max(0, d - 13), 2); days.push({ d, p, v: r1(clamp(base + start - eff * drug - drift + N() * 0.75, 0, 10)) }); }
  const mean = PERIODS.map((_, p) => { const v = days.filter((x) => x.p === p).map((x) => x.v); return v.reduce((a, b) => a + b, 0) / v.length; });
  return { truth, days, mean, what: pick(R, ['itch', 'nerve pain', 'headache', 'restless legs', 'knee pain', 'stomach pain']), who: pick(R, PEOPLE) };
}

/* ── the year of drug checks: months 0 to 11 ── */
export type TestId = 'cbc' | 'liver' | 'kidney' | 'level' | 'thyroid' | 'lipid' | 'ecg' | 'eye' | 'body' | 'sugar';
export const TEST: Record<TestId, { l: string; hue: number; blood: boolean }> = {
  cbc: { l: 'Blood count', hue: 350, blood: true }, liver: { l: 'Liver tests', hue: 28, blood: true }, kidney: { l: 'Kidney, salts', hue: 200, blood: true }, level: { l: 'Drug level', hue: 270, blood: true }, thyroid: { l: 'Thyroid', hue: 320, blood: true },
  lipid: { l: 'Lipids', hue: 48, blood: true }, sugar: { l: 'Glucose', hue: 165, blood: true }, ecg: { l: 'ECG', hue: 0, blood: false }, eye: { l: 'Eye check', hue: 225, blood: false }, body: { l: 'Weight, pulse, pressure', hue: 120, blood: false },
};
type Plan = Partial<Record<TestId, number[]>>;
const every = (n: number, from = 0) => Array.from({ length: 12 }, (_, i) => i).filter((m) => m >= from && (m - from) % n === 0);
export const WATCH: { id: string; name: string; first: Plan; later: Plan; limit: string; src: string[] }[] = [
  { id: 'mtx', name: 'Methotrexate', first: { cbc: [0, 1, 2, 3, 6, 9], liver: [0, 1, 2, 3, 6, 9], kidney: [0, 1, 2, 3, 6, 9] }, later: { cbc: every(3), liver: every(3), kidney: every(3) }, limit: 'Hold and call: white cells under 3.5, platelets under 140, ALT over 100, eGFR under 60.', src: ['rx-mtx', 'rx-bsr'] },
  { id: 'aza', name: 'Azathioprine', first: { cbc: every(1), liver: every(1), kidney: [0, 3, 6, 9] }, later: { cbc: every(3), liver: every(3), kidney: every(3) }, limit: 'Weekly counts in month 1 (US label); TPMT and NUDT15 before the start; never with full-dose allopurinol.', src: ['rx-azaus', 'rx-azauk'] },
  { id: 'hcq', name: 'Hydroxychloroquine', first: { kidney: [0] }, later: { kidney: [0], eye: [0] }, limit: 'Eyes yearly after 5 years; from year 1 over 5 mg/kg a day, with tamoxifen or eGFR under 60.', src: ['rx-hcq'] },
  { id: 'li', name: 'Lithium', first: { level: [0, 1, 2, 3, 6, 9], kidney: [0, 3, 6, 9], thyroid: [0, 3, 6, 9] }, later: { level: every(3), kidney: every(6), thyroid: every(6) }, limit: 'Sample 12 hours after a dose. New NSAID, thiazide, ACE inhibitor or ARB: level within days.', src: ['rx-liuk', 'rx-lius'] },
  { id: 'amio', name: 'Amiodarone', first: { thyroid: [0, 6], liver: [0, 6], kidney: [0, 6], ecg: [0] }, later: { thyroid: [0, 6], liver: [0, 6], kidney: [0, 6], ecg: [0] }, limit: 'ALT over 3 x the limit: repeat in 2 weeks. Over 5 x: stop. Thyroid tests go on 12 months after the end.', src: ['rx-amiouk'] },
  { id: 'levo', name: 'Levothyroxine', first: { thyroid: [0, 2, 4, 10] }, later: { thyroid: [0] }, limit: 'TSH 6 to 8 weeks after each change, then every 6 to 12 months. Biotin off for 2 days.', src: ['rx-levo'] },
  { id: 'statin', name: 'Statin', first: { lipid: [0, 3], liver: [0, 3] }, later: { lipid: [0] }, limit: 'ALT over 3 x the limit: stop, repeat in 1 month. CK only with muscle symptoms.', src: ['rx-statin'] },
  { id: 'metf', name: 'Metformin', first: { kidney: [0] }, later: { kidney: [0], cbc: [0] }, limit: 'Rethink under eGFR 45, stop under 30. B12 every 2 to 3 years, with one of the yearly draws.', src: ['rx-metf'] },
  { id: 'vpa', name: 'Valproate', first: { liver: [0, 1, 2, 3, 6], cbc: [0, 6], body: [0, 6] }, later: { liver: [0], cbc: [0], body: [0] }, limit: 'Bruising, vomiting or drowsiness: same day. Pregnancy possible: look for another drug.', src: ['rx-valus', 'rx-valuk'] },
  { id: 'cbz', name: 'Carbamazepine', first: { kidney: [0, 1, 2, 3], liver: [0], cbc: [0] }, later: { kidney: [0] }, limit: 'Low sodium with drowsiness or confusion: same day. HLA-B*15:02 before the start in Han Chinese or Thai ancestry.', src: ['rx-cbz'] },
  { id: 'apsy', name: 'Antipsychotic', first: { body: [0, 1, 2, 3, 6, 9], sugar: [0, 3], lipid: [0, 3] }, later: { body: every(3), sugar: [0], lipid: [0] }, limit: 'Weight up 5% or more: act now. Children gain faster.', src: ['rx-apa'] },
  { id: 'mph', name: 'Stimulant (child)', first: { body: [0, 1, 3, 6, 9] }, later: { body: every(3) }, limit: 'Height or weight falling off the curve: think about a pause.', src: ['rx-mph'] },
];
/** One plan for several drugs: for each test, months are merged when they lie within `slack` months; the closer schedule wins. */
export function mergeYear(ids: string[], phase: 'first' | 'later') {
  const sel = WATCH.filter((w) => ids.includes(w.id)); const out: Plan = {};
  sel.forEach((w) => (Object.entries(w[phase]) as [TestId, number[]][]).forEach(([t, ms]) => { out[t] = [...new Set([...(out[t] ?? []), ...ms])].sort((a, b) => a - b); }));
  const trips = [...new Set(Object.values(out).flat())].sort((a, b) => a - b); const alone = sel.reduce((a, w) => a + new Set(Object.values(w[phase]).flat()).size, 0);
  return { plan: out, trips, alone };
}

/* ── what to do with one result ── */
export type Act = 'go' | 'again' | 'less' | 'hold';
export const ACTS: { v: Act; l: string }[] = [{ v: 'go', l: 'Carry on' }, { v: 'again', l: 'Recheck soon' }, { v: 'less', l: 'Lower the dose' }, { v: 'hold', l: 'Hold or stop, call' }];
export interface LabCase { drug: string; test: string; unit: string; past: number[]; every: string; y: [number, number]; lo: number; hi: number; band: string; story: string; act: Act; why: string; src: string }
type Gen = (R: () => number) => LabCase;
const trail = (R: () => number, from: number, to: number, noise: number, dp = 0) => [0, 1, 2, 3].map((i) => Number((from + ((to - from) * i) / 3 + (i < 3 ? (R() - 0.5) * noise : 0)).toFixed(dp)));
const GENS: Gen[] = [
  (R) => { const x = Math.round(between(R, 44, 108)); return { drug: 'Atorvastatin', test: 'ALT', unit: 'U/L', past: trail(R, 28, x, 8), every: 'over 3 months', y: [0, 260], lo: 0, hi: 120, band: 'up to 3 x limit', story: 'She feels well. Limit of normal 40.', act: 'go', why: 'Under 3 x the upper limit (120) in a person who is well: carry on, with the next planned test. A small rise early on often settles.', src: 'rx-statin' }; },
  (R) => { const x = Math.round(between(R, 135, 240)); return { drug: 'Atorvastatin', test: 'ALT', unit: 'U/L', past: trail(R, 30, x, 8), every: 'over 3 months', y: [0, 260], lo: 0, hi: 120, band: 'up to 3 x limit', story: 'He feels well. Limit of normal 40.', act: 'hold', why: 'Over 3 x the upper limit: stop, repeat in 1 month, and look for another cause such as alcohol, a virus or a new drug.', src: 'rx-statin' }; },
  (R) => { const x = Math.round(between(R, 1100, 1900)); return { drug: 'Simvastatin', test: 'CK', unit: 'U/L', past: [160, 175, 150, x], every: 'over 2 years', y: [0, 2000], lo: 0, hi: 1000, band: 'up to 5 x limit', story: 'Sore thighs since a half marathon two days ago. Normal urine. Limit 200.', act: 'again', why: 'Over 5 x the limit after hard exercise: repeat in 7 days without training. If it stays over 5 x, stop the statin. Dark urine or weakness would make it a same-day problem.', src: 'rx-statin' }; },
  (R) => { const x = Math.round(between(R, 92, 134)); return { drug: 'Methotrexate', test: 'Platelets', unit: 'x10⁹/L', past: trail(R, 270, x, 20), every: 'every 3 months', y: [50, 350], lo: 140, hi: 350, band: 'over 140', story: 'He feels well. No new drugs that he knows of.', act: 'hold', why: 'Under 140: skip the next dose, call the specialist, repeat the count within days, check the kidneys. He feels well because platelets fall in silence.', src: 'rx-mtx' }; },
  (R) => { const x = Math.round(between(R, 146, 166)); return { drug: 'Methotrexate', test: 'Platelets', unit: 'x10⁹/L', past: [310, 262, 205, x], every: 'every 3 months', y: [50, 350], lo: 140, hi: 350, band: 'over 140', story: 'She feels well.', act: 'again', why: 'Still over 140, but three falls in a row and half of where she began. Repeat within days and look for the cause. The trend counts, not only the limit.', src: 'rx-mtx' }; },
  (R) => { const x = r1(between(R, 5.2, 8.4)); return { drug: 'Azathioprine', test: 'White cells', unit: 'x10⁹/L', past: trail(R, 6.8, x, 1.2, 1), every: 'every 3 months', y: [1, 11], lo: 3.5, hi: 11, band: 'over 3.5', story: 'Well for two years on the same dose.', act: 'go', why: 'Steady and well over 3.5. Same dose, next test in 3 months.', src: 'rx-azauk' }; },
  (R) => { const x = r1(between(R, 2.0, 3.2)); return { drug: 'Azathioprine', test: 'White cells', unit: 'x10⁹/L', past: [6.4, 6.1, 5.9, x], every: 'every 3 months', y: [1, 11], lo: 3.5, hi: 11, band: 'over 3.5', story: 'Another clinic started allopurinol for gout 5 weeks ago.', act: 'hold', why: 'Allopurinol blocks the way azathioprine leaves the body. Stop azathioprine and call the same day. This pair needs a quarter to a third of the dose, or a different gout plan.', src: 'rx-azaus' }; },
  (R) => { const x = Math.round(between(R, 128, 190)); return { drug: 'Amiodarone', test: 'ALT', unit: 'U/L', past: trail(R, 34, x, 8), every: 'every 6 months', y: [0, 320], lo: 0, hi: 120, band: 'up to 3 x limit', story: 'He feels well. Limit of normal 40.', act: 'again', why: 'Between 3 and 5 x the limit: repeat in 2 weeks and ask cardiology about a lower dose. Over 5 x the drug stops.', src: 'rx-amiouk' }; },
  (R) => { const x = Math.round(between(R, 212, 300)); return { drug: 'Amiodarone', test: 'ALT', unit: 'U/L', past: trail(R, 40, x, 8), every: 'every 6 months', y: [0, 320], lo: 0, hi: 120, band: 'up to 3 x limit', story: 'Tired for a month. Limit of normal 40.', act: 'hold', why: 'Over 5 x the limit: stop and call cardiology. With a half-life near 53 days the level stays for months, so keep testing.', src: 'rx-amiouk' }; },
  (R) => { const x = Math.round(between(R, 32, 43)); return { drug: 'Metformin 2,000 mg a day', test: 'eGFR', unit: '', past: trail(R, 62, x, 4), every: 'yearly', y: [0, 90], lo: 45, hi: 90, band: '45 and over', story: 'A1c 6.9%. He feels well.', act: 'less', why: 'Between 30 and 44: weigh benefit and risk, usually half the dose, test every 3 to 6 months, and ask why the kidney is losing ground.', src: 'rx-metf' }; },
  (R) => { const x = Math.round(between(R, 19, 28)); return { drug: 'Metformin 1,000 mg a day', test: 'eGFR', unit: '', past: trail(R, 44, x, 4), every: 'every 6 months', y: [0, 90], lo: 45, hi: 90, band: '45 and over', story: 'She feels well.', act: 'hold', why: 'Under 30 metformin stops. Choose another diabetes drug the same day, so that glucose does not drift up.', src: 'rx-metf' }; },
  (R) => { const x = r1(between(R, 1.2, 1.6)); return { drug: 'Lithium, one dose at 9 PM', test: 'Level', unit: 'mEq/L', past: [0.8, 0.9, 0.8, x], every: 'every 3 months', y: [0, 2], lo: 0.8, hi: 1, band: '0.8 to 1.0', story: 'Well. The blood was drawn at 1 AM in the emergency room, after a cut hand.', act: 'again', why: 'Drawn 4 hours after the dose, so it reads high. The target fits a sample at 12 hours. Repeat tomorrow at 9 AM. If he were shaky, sick or confused, it would be urgent whatever the hour.', src: 'rx-lius' }; },
  (R) => { const x = Math.round(between(R, 5, 25)) / 100; return { drug: 'Levothyroxine 125 mcg', test: 'TSH', unit: 'mIU/L', past: [2.1, 1.4, 0.6, x], every: 'yearly', y: [0, 6], lo: 0.4, hi: 4, band: '0.4 to 4', story: 'She has lost 11 kg this year on a new drug. Heart racing at night. No biotin.', act: 'less', why: 'A smaller body needs a smaller dose. Lower it by one step and test TSH in 6 to 8 weeks.', src: 'rx-levo' }; },
  (R) => { const x = r1(between(R, 5.4, 7.5)); return { drug: 'Levothyroxine, raised 12 days ago', test: 'TSH', unit: 'mIU/L', past: [2.4, 5.6, 8.9, x], every: 'last two 12 days apart', y: [0, 12], lo: 0.4, hi: 4, band: '0.4 to 4', story: 'He still feels tired.', act: 'again', why: 'Too early to judge. TSH settles 6 to 8 weeks after a change. Set that date and do not raise the dose on this number.', src: 'rx-levo' }; },
  (R) => { const x = Math.round(between(R, 129, 133)); return { drug: 'Carbamazepine', test: 'Sodium', unit: 'mEq/L', past: [139, 136, 134, x], every: 'in month 1 to 4', y: [115, 150], lo: 135, hi: 145, band: '135 to 145', story: 'No seizures, clear head, no new drugs.', act: 'go', why: 'Mild low sodium without symptoms is common on this drug, and it can go on. Tell him the signs (confusion, drowsiness, more seizures) and keep the planned tests.', src: 'rx-cbz' }; },
  (R) => { const x = Math.round(between(R, 31, 52)); return { drug: 'Gabapentin 2,400 mg a day', test: 'CrCl', unit: 'mL/min', past: trail(R, 74, x, 5), every: 'yearly', y: [0, 100], lo: 60, hi: 100, band: '60 and over', story: 'Sleepy by day, two falls this month.', act: 'less', why: 'At CrCl 30 to 59 the label range is 400 to 1,400 mg a day. Come down in steps over at least a week. The sleepiness is probably the drug.', src: 'rx-gaba' }; },
];
export function labCase(seed: number): LabCase { const R = rng(seed * 53 + 17); const k = (Math.floor(rng(Math.floor(seed / GENS.length) + 91)() * GENS.length) + seed * 7) % GENS.length; return GENS[k](R); }

/* ── kidneys over five years ── */
export const cg = (age: number, kg: number, cr: number, woman: boolean) => (((140 - age) * kg) / (72 * Math.max(0.1, cr))) * (woman ? 0.85 : 1);
/** CKD-EPI 2021, race-free. */
export const ckdepi = (cr: number, age: number, woman: boolean) => { const k = woman ? 0.7 : 0.9, a = woman ? -0.241 : -0.302; const x = cr / k; return 142 * Math.pow(Math.min(x, 1), a) * Math.pow(Math.max(x, 1), -1.2) * Math.pow(0.9938, age) * (woman ? 1.012 : 1); };
/** Creatinine that gives this eGFR (the inverse of ckdepi). */
export function crFor(egfr: number, age: number, woman: boolean) { const k = woman ? 0.7 : 0.9, a = woman ? -0.241 : -0.302; const q = clamp(egfr, 3, 200) / (142 * Math.pow(0.9938, age) * (woman ? 1.012 : 1)); return clamp(q >= 1 ? k * Math.pow(q, 1 / a) : k * Math.pow(q, 1 / -1.2), 0.2, 15); }
export type Light = 'ok' | 'less' | 'stop';
export interface KidneyState { age: number; kg: number; egfr: number; crcl: number; cr: number }
export const KDRUGS: { id: string; name: string; src: string; at: (s: KidneyState) => { light: Light; text: string } }[] = [
  { id: 'metf', name: 'Metformin', src: 'rx-metf', at: (s) => (s.egfr < 30 ? { light: 'stop', text: 'stop' } : s.egfr < 45 ? { light: 'less', text: 'rethink, half dose' } : { light: 'ok', text: 'usual dose' }) },
  { id: 'gaba', name: 'Gabapentin', src: 'rx-gaba', at: (s) => (s.crcl < 30 ? { light: 'less', text: '200 to 700 mg a day' } : s.crcl < 60 ? { light: 'less', text: '400 to 1,400 mg a day' } : { light: 'ok', text: '900 to 3,600 mg a day' }) },
  { id: 'nsaid', name: 'Ibuprofen', src: 'rx-beers', at: (s) => (s.crcl < 30 ? { light: 'stop', text: 'avoid' } : s.crcl < 60 ? { light: 'less', text: 'short, or not at all' } : { light: 'ok', text: 'with care at this age' }) },
  { id: 'li', name: 'Lithium', src: 'rx-lius', at: (s) => (s.crcl < 30 ? { light: 'stop', text: 'not recommended' } : s.crcl < 60 ? { light: 'less', text: 'closer levels, lower dose' } : { light: 'ok', text: 'usual checks' }) },
  { id: 'apix', name: 'Apixaban (AF)', src: 'rx-apix', at: (s) => ([s.age >= 80, s.kg <= 60, s.cr >= 1.5].filter(Boolean).length >= 2 ? { light: 'less', text: '2.5 mg twice a day' } : { light: 'ok', text: '5 mg twice a day' }) },
  { id: 'hcq', name: 'Hydroxychloroquine', src: 'rx-hcq', at: (s) => (s.egfr < 60 ? { light: 'less', text: 'yearly eye check now' } : { light: 'ok', text: 'eyes yearly from year 5' }) },
];
export function kidneyCourse(o: { egfr: number; fall: number; age: number; kg: number; woman: boolean }) {
  return Array.from({ length: 21 }, (_, i) => { const t = i / 4; const age = o.age + t; const egfr = clamp(o.egfr - o.fall * t, 8, 130); const cr = crFor(egfr, age, o.woman); const st: KidneyState = { age, kg: o.kg, egfr, cr, crcl: cg(age, o.kg, cr, o.woman) }; return { t, ...st, drugs: KDRUGS.map((d) => d.at(st)) }; });
}

/* ── cascades ── */
interface Chain { a: string; use: string; symptom: string; b: string; fix: string; src: string; child?: boolean }
const CHAINS: Chain[] = [
  { a: 'Amlodipine', use: 'blood pressure', symptom: 'Swollen ankles', b: 'Furosemide', fix: 'Lower or change amlodipine; the water tablet then goes. A water tablet clears this swelling poorly.', src: 'rx-ccb' },
  { a: 'Hydrochlorothiazide', use: 'blood pressure', symptom: 'Leaking urine', b: 'Oxybutynin', fix: 'Change the water tablet or its hour before you treat the bladder.', src: 'rx-think' },
  { a: 'Risperidone', use: 'agitation', symptom: 'Stiff, slow, shaking', b: 'Benztropine', fix: 'Lower or stop the antipsychotic with its prescriber. The second drug adds confusion.', src: 'rx-think' },
  { a: 'Lorazepam', use: 'sleep', symptom: 'Failing memory', b: 'Donepezil', fix: 'Plan a slow way off the benzodiazepine by the national guidance, then test memory again.', src: 'rx-think' },
  { a: 'Venlafaxine', use: 'low mood', symptom: 'Awake at night', b: 'Zolpidem', fix: 'Move the dose to the morning or lower it before adding a sleeping tablet.', src: 'rx-think' },
  { a: 'Naproxen', use: 'knee pain', symptom: 'Rising blood pressure', b: 'Lisinopril', fix: 'Stop the NSAID, measure at home for some weeks, then decide on the pressure drug.', src: 'rx-think' },
  { a: 'Oxybutynin', use: 'bladder', symptom: 'New confusion', b: 'Donepezil', fix: 'Stop the bladder drug (3 anticholinergic points) and look at the memory again. The two drugs also work against each other.', src: 'rx-gill' },
  { a: 'Tamsulosin', use: 'prostate', symptom: 'Dizzy on standing', b: 'Meclizine', fix: 'Measure the pressure standing up. Change the time or the drug. This is not the inner ear.', src: 'rx-think' },
  { a: 'Donepezil', use: 'memory', symptom: 'Sudden urge to pass urine', b: 'Oxybutynin', fix: 'Weigh what donepezil still brings. A bladder drug with anticholinergic action undoes it.', src: 'rx-gill' },
  { a: 'Methylphenidate ER', use: 'ADHD', symptom: 'Cannot fall asleep', b: 'Melatonin', fix: 'Give it earlier or use a shorter form before adding a drug for sleep.', src: 'rx-mph', child: true },
  { a: 'Montelukast', use: 'asthma', symptom: 'Nightmares, anger', b: 'Guanfacine', fix: 'Stop montelukast (boxed warning since 2020) and watch for 4 weeks before any behavior drug.', src: 'rx-monte', child: true },
];
const BYSTAND = { adult: ['Atorvastatin', 'Levothyroxine', 'Metformin XR', 'Vitamin D', 'Allopurinol', 'Losartan'], child: ['Budesonide inhaler', 'Vitamin D', 'Cetirizine', 'Polyethylene glycol'] };
export interface Lane { name: string; use: string; from: number; role: 'start' | 'answer' | 'by' }
export function cascade(seed: number) {
  const R = rng(seed * 61 + 23); const c = CHAINS[(seed * 4 + Math.floor(R() * 2)) % CHAINS.length]; const none = R() < 0.22;
  const t0 = Math.round(between(R, 5, 13)); const sym = none ? Math.max(1, t0 - Math.round(between(R, 2, 4))) : t0 + Math.round(between(R, 1, 3)); const t1 = Math.max(t0, sym) + 1 + Math.floor(R() * 2);
  const pool = [...BYSTAND[c.child ? 'child' : 'adult']].filter((n) => n !== c.a && n !== c.b); const by: Lane[] = [];
  for (let i = 0; i < (c.child ? 2 : 4); i++) { const j = Math.floor(R() * pool.length); const [name] = pool.splice(j, 1); by.push({ name, use: 'long-term', from: Math.round(between(R, 0, 21)), role: 'by' }); }
  const lanes: Lane[] = [...by, { name: c.a, use: c.use, from: t0, role: 'start' as const }, { name: c.b, use: c.symptom.toLowerCase(), from: t1, role: 'answer' as const }].sort((x, y) => x.from - y.from);
  const age = c.child ? 7 + Math.floor(R() * 7) : 66 + Math.floor(R() * 20);
  return { who: `${pick(R, c.child ? ['A boy', 'A girl'] : ['A woman', 'A man'])}, ${age}`, lanes, symptom: { name: c.symptom, at: sym }, right: none ? 'none' : c.a, a: c.a, b: c.b, fix: none ? `The ${c.symptom.toLowerCase()} came before ${c.a} was started, so ${c.a} did not cause it. Look for another reason; ${c.b} may be a fair answer.` : c.fix, src: c.src, none };
}
export const ACB: Record<string, number> = { Oxybutynin: 3, Amitriptyline: 3, Diphenhydramine: 3, Hydroxyzine: 3, Paroxetine: 3, Quetiapine: 3, Olanzapine: 3, Carbamazepine: 2, Cyclobenzaprine: 2, Furosemide: 1, 'Metoprolol succinate': 1, Metoprolol: 1, Digoxin: 1, Warfarin: 1, Trazodone: 1 };
export const acbSum = (names: string[]) => names.reduce((a, n) => a + (ACB[n] ?? 0), 0);

/* ── fourteen drugs on the table ── */
export type Verb = 'stop' | 'lower' | 'keep';
export interface Pill { name: string; dose: string; perDay: number; right: Verb; also?: Verb; why: string; harm: number; falls?: boolean }
export interface Person { who: string; facts: string[]; pills: Pill[] }
export function pillTable(seed: number): Person {
  const R = rng(seed * 71 + 31); const age = 74 + Math.floor(R() * 16); const stent = R() < 0.5, ulcer = R() < 0.35, af = R() < 0.4, crcl = Math.round(between(R, 26, 62)), a1c = r1(between(R, 6.1, 8.4)), stand = Math.round(between(R, 98, 134)), pain = R() < 0.6;
  const low = stand < 112; const P: Pill[] = [
    { name: 'Aspirin', dose: '81 mg', perDay: 1, right: stent && !af ? 'keep' : 'stop', why: stent && !af ? 'With a stent, aspirin prevents a second event.' : af ? 'Already on apixaban. Aspirin on top mostly adds bleeding; check with cardiology if there is a recent stent.' : 'No vessel disease. At this age bleeding outweighs a first event prevented.', harm: af ? 8 : 5 },
    { name: 'Omeprazole', dose: '20 mg', perDay: 1, right: ulcer ? 'keep' : 'stop', also: ulcer ? undefined : 'lower', why: ulcer ? 'A past bleeding ulcer is a reason to stay.' : 'Started in the hospital, no reason today. Stop, or lower and use on demand. Warn about 2 to 4 weeks of rebound.', harm: 3 },
    { name: 'Diphenhydramine', dose: '50 mg at night', perDay: 1, right: 'stop', why: 'Three anticholinergic points: confusion, dry mouth, urine retention, falls. It can stop at once.', harm: 9, falls: true },
    { name: 'Glipizide', dose: '5 mg', perDay: 1, right: a1c < 7.5 ? 'stop' : 'lower', also: a1c < 7.5 ? 'lower' : 'stop', why: a1c < 7.5 ? `A1c ${a1c}% leaves room, and a low sugar at this age means a fall.` : `A1c ${a1c}% is fine for this person. A sulfonylurea brings lows: change to a drug that does not.`, harm: a1c < 7.5 ? 8 : 5, falls: true },
    { name: 'Amlodipine', dose: '10 mg', perDay: 1, right: low ? 'lower' : 'keep', also: low ? 'stop' : 'lower', why: low ? `Standing pressure ${stand}. Come down; the ankles may thin as well.` : `Standing pressure ${stand}. It earns its place; 5 mg swells the ankles less.`, harm: low ? 6 : 0, falls: low },
    { name: 'Furosemide', dose: '20 mg', perDay: 1, right: 'stop', also: 'lower', why: 'Given for ankles that amlodipine made swell; no heart failure in the chart. The second link of a cascade goes when the first is lowered.', harm: 6, falls: true },
    { name: 'Atorvastatin', dose: '40 mg', perDay: 1, right: 'keep', why: stent ? 'Vessel disease: it still pays off.' : 'No harm felt, and years ahead. Look again when health changes.', harm: 0 },
    { name: 'Metoprolol succinate', dose: '50 mg', perDay: 1, right: stent || af ? 'keep' : 'lower', also: stent || af ? 'lower' : 'stop', why: stent || af ? 'There is a reason in the heart. If it ever stops: slowly.' : 'No clear reason now. Come down over 1 to 2 weeks and watch the pulse.', harm: stent || af ? 0 : 3 },
    { name: 'Gabapentin', dose: '600 mg', perDay: 3, right: 'lower', also: pain ? undefined : 'stop', why: `1,800 mg a day with CrCl ${crcl}: the label range is ${crcl < 30 ? '200 to 700' : crcl < 60 ? '400 to 1,400' : '900 to 3,600'} mg.${crcl >= 60 ? ' Inside the range, yet it adds to falls: find the lowest dose that helps.' : ''} Steps over at least a week.`, harm: 7, falls: true },
    { name: pain ? 'Acetaminophen' : 'Vitamin B complex', dose: pain ? '650 mg' : '1 tablet', perDay: pain ? 3 : 1, right: pain ? 'keep' : 'stop', why: pain ? 'Helps the knee and does the least harm of the pain drugs.' : 'No deficiency known.', harm: 1 },
    af ? { name: 'Apixaban', dose: '5 mg', perDay: 2, right: 'keep', why: 'Atrial fibrillation: prevents stroke. Check age, weight and creatinine for the dose.', harm: 0 } : { name: 'Multivitamin', dose: '1 tablet', perDay: 1, right: 'stop', why: 'Harmless, and no known benefit here. One box less.', harm: 1 },
    { name: 'Oxybutynin', dose: '5 mg', perDay: 2, right: 'stop', why: 'Three points, and part of the bladder trouble came with furosemide.', harm: 8, falls: true },
    { name: 'Levothyroxine', dose: '75 mcg', perDay: 1, right: 'keep', why: 'Replaces a missing hormone; TSH is in range.', harm: 0 },
    { name: 'Glucosamine', dose: '1 tablet', perDay: 2, right: 'stop', why: 'Two more tablets a day with little to show for them.', harm: 1 },
  ];
  return { who: `${pick(R, ['Mrs. Abara', 'Mr. Lund', 'Mrs. Ferreira', 'Mr. Haddad', 'Mrs. Novak', 'Mr. Chen'])}, ${age}`, facts: [stent ? 'stent 2 years ago' : 'no heart attack, stroke or stent', af ? 'atrial fibrillation' : 'regular pulse', ulcer ? 'bleeding ulcer in 2019' : 'no ulcer', `A1c ${a1c}%`, `standing pressure ${stand}`, `CrCl ${crcl} mL/min`, 'two falls this year'], pills: P };
}
export function burden(p: Pill[], done: Record<string, Verb>) { const left = p.filter((x) => (done[x.name] ?? 'keep') !== 'stop'); return { drugs: left.length, tablets: left.reduce((a, x) => a + x.perDay, 0), acb: acbSum(left.map((x) => x.name)), falls: left.filter((x) => x.falls && (done[x.name] ?? 'keep') === 'keep').length }; }
export const verbOk = (p: Pill, v: Verb) => v === p.right || v === p.also;

/* ── how to stop: the body pushes back, and the push outlives the drug ── */
export interface StopDrug { id: string; name: string; short: string; e: number; a: number; push: number; back: number; span: number; min: number; rule: string; returns: string; watch: string; src: string }
export const STOPS: StopDrug[] = [
  { id: 'ppi', name: 'Omeprazole, 6 months', short: 'PPI', e: 2, a: 9, push: 1, back: 0, span: 84, min: 0, rule: 'Stop at once or step down: neither has been shown to be better.', returns: 'Heartburn from extra acid. In healthy volunteers 44% had symptoms in the 4 weeks after stopping, 15% on placebo.', watch: 'Antacid when needed; look back at 4 and 12 weeks. Still there at 12 weeks: it is probably the disease.', src: 'rx-rebound' },
  { id: 'beta', name: 'Metoprolol with coronary disease', short: 'Beta blocker', e: 0.4, a: 4, push: 1, back: 0, span: 42, min: 7, rule: 'Come down over 1 to 2 weeks.', returns: 'Fast pulse, angina, in the worst case an infarct.', watch: 'Less exertion during these weeks; chest pain means emergency care.', src: 'rx-meto' },
  { id: 'cloni', name: 'Clonidine ER 0.4 mg a day, a child with ADHD', short: 'Clonidine', e: 0.6, a: 3, push: 1, back: 0, span: 56, min: 9, rule: 'No more than 0.1 mg less every 3 to 7 days: from 0.4 mg that is 9 to 28 days.', returns: 'Pressure and pulse jump, headache, agitation.', watch: 'Pressure and pulse at each step. Several missed doses in a row act like a stop.', src: 'rx-cloni' },
  { id: 'gaba', name: 'Gabapentin for nerve pain', short: 'Gabapentin', e: 0.3, a: 5, push: 0.8, back: 0, span: 42, min: 7, rule: 'Over at least 1 week, longer after high doses.', returns: 'Poor sleep, sweating, worry, pain; seizures in people with epilepsy.', watch: 'A pain and sleep score each day.', src: 'rx-gaba' },
  { id: 'pred', name: 'Prednisone, 4 months', short: 'Steroid', e: 0.5, a: 30, push: 1, back: 0, span: 210, min: 56, rule: 'Longer than 3 to 4 weeks: down to a physiologic dose (4 to 6 mg), then slowly or by morning cortisol. Under 3 to 4 weeks: just stop.', returns: 'Tiredness, aches, nausea, low pressure: the adrenal glands still sleep.', watch: 'Sick-day rule until the axis is proven awake.', src: 'rx-steroid' },
  { id: 'ssri', name: 'Sertraline, 2 years, well', short: 'SSRI', e: 1.1, a: 12, push: 0.9, back: 0, span: 168, min: 28, rule: 'In shares of the last dose over weeks to months, slower at the end.', returns: 'Dizziness, vivid dreams, irritability, "zaps" within days. Relapse comes later and builds slowly.', watch: 'If symptoms are hard: back to the last dose, then smaller steps.', src: 'rx-nice' },
  { id: 'statin', name: 'Atorvastatin', short: 'Statin', e: 6, a: 1, push: 0, back: 0.5, span: 84, min: 0, rule: 'Can stop in one day.', returns: 'Nothing felt. LDL climbs back to its old value within weeks.', watch: 'Decide by risk, not by feeling. Weeks to live: a stop is safe and comfortable.', src: 'rx-kutner' },
  { id: 'levo', name: 'Levothyroxine after thyroid removal', short: 'Thyroid', e: 6.5, a: 1, push: 0, back: 1, span: 84, min: 0, rule: 'Not to be stopped. It replaces a missing hormone, for life.', returns: 'The deficiency itself, slowly over weeks as the level halves every 6 to 7 days.', watch: 'If tablets run out: a week is not an emergency, a month is.', src: 'rx-levo' },
];
/** Rebound (push minus drug effect) and return of the old state by day, for a stop spread evenly over `taper` days. 100 = full drug effect. */
export function stopCurve(d: StopDrug, taper: number) {
  const dt = 0.25; let E = 1, A = 1; const reb: [number, number][] = [[0, 0]], back: [number, number][] = [[0, 0]]; const every = Math.max(1, Math.round(d.span / 84)); let peak = 0, at = 0, bad = 0;
  for (let i = 1; i <= d.span / dt; i++) {
    const t = i * dt; const dose = taper <= 0 ? 0 : clamp(1 - t / taper, 0, 1); E += (dose - E) * (1 - decay(dt, d.e)); A += (E - A) * (1 - decay(dt, d.a));
    const v = 100 * d.push * Math.max(0, A - E); if (v > peak) { peak = v; at = t; } if (v > 25) bad += dt;
    if (i % (4 * every) === 0) { reb.push([t, v]); back.push([t, 100 * d.back * (1 - E)]); }
  }
  return { reb, back, peak, at, bad };
}

export const TESTS: SelfTest[] = [
  ['PDC: 30 tablets on day 0 and day 20 in 90 days', pdc([{ day: 0, supply: 30 }, { day: 20, supply: 30 }], 90), 66.67, 0.01],
  ['PDC: one 30-day fill in 100 days', pdc([{ day: 0, supply: 30 }], 100), 30, 0.001],
  ['mg/kg: 270 mg at 27 kg', perKg(270, 27), 10, 0.001],
  ['half-life decay: 24 h at 12 h', decay(24, 12), 0.25, 0.0001],
  ['steady level keeps its peak when no dose is missed', levelAt(48, 12, 12, [0, 0, 0, 0, 0]), 100, 0.001],
  ['spare hours: line at 50% of trough is one half-life', spare(12, 50), 12, 0.001],
  ['Cockcroft-Gault, woman 78 y, 52 kg, creatinine 1.1', cg(78, 52, 1.1, true), 34.6, 0.05],
  ['CKD-EPI 2021 inverse', ckdepi(crFor(48, 70, false), 70, false), 48, 0.001],
  ['anticholinergic sum: oxybutynin, amitriptyline, furosemide', acbSum(['Oxybutynin', 'Amitriptyline', 'Furosemide']), 7, 0],
  ['nocebo share, SAMSON means', nocebo(8, 15.4, 16.3) ?? 0, 0.89, 0.005],
  ['wait for a step: 6-month visits, 50% chance', meanWait(6, 0.5), 12, 0.001],
  ['levetiracetam dose per intake, 20 kg at 28 mg/kg', doseFor(GROW[0], 20, 60), 560, 0.001],
];
