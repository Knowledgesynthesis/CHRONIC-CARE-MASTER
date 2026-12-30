import { clamp, normals } from '@/lib/longrun';
import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// Diabetes: drugs, insulin, low glucose, complications. Pure functions; every simulated course is a teaching model.
export { clamp };
export const round = (v: number, d = 0) => { const k = 10 ** d; return Number.isFinite(v) ? Math.round(v * k) / k : 0; };
const pickOf = <T>(R: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];
const between = (R: () => number, a: number, b: number) => a + (b - a) * R();

/* ───────── kidney rules ───────── */
export type Light = 'go' | 'cut' | 'stop';
export interface KidneyDrug { id: string; name: string; bands: { to: number; light: Light; say: string }[]; src: string }
/** bands run upward: the first band whose `to` is above the eGFR applies. */
export const KIDNEY_DRUGS: KidneyDrug[] = [
  { id: 'met', name: 'Metformin', src: 'dt-metformin', bands: [{ to: 30, light: 'stop', say: 'Stop. Contraindicated under 30.' }, { to: 45, light: 'cut', say: 'Do not start. If already taken: cut the dose and weigh the benefit.' }, { to: 999, light: 'go', say: 'Full dose, up to 2,550 mg a day. Between 45 and 60, pause for contrast scans.' }] },
  { id: 'sgltg', name: 'SGLT2, for glucose', src: 'dt-ada9', bands: [{ to: 30, light: 'stop', say: 'No useful glucose effect.' }, { to: 45, light: 'cut', say: 'Little glucose effect left. Dapagliflozin is not advised for glucose here.' }, { to: 999, light: 'go', say: 'Empagliflozin 10 to 25 mg or dapagliflozin 5 to 10 mg.' }] },
  { id: 'sglto', name: 'SGLT2, heart and kidney', src: 'dt-ada11', bands: [{ to: 20, light: 'cut', say: 'Do not start. If already taken, go on until dialysis or transplant.' }, { to: 25, light: 'go', say: 'Empagliflozin 10 mg can start down to 20. The dapagliflozin label starts at 25.' }, { to: 999, light: 'go', say: '10 mg once a day, whatever the A1c.' }] },
  { id: 'glp', name: 'GLP-1 and dual agonists', src: 'dt-ozempic', bands: [{ to: 30, light: 'go', say: 'No dose change, and the preferred drug for glucose here. Watch for dehydration from vomiting.' }, { to: 999, light: 'go', say: 'No dose change. Check creatinine if vomiting is bad.' }] },
  { id: 'sita', name: 'Sitagliptin', src: 'dt-sitagliptin', bands: [{ to: 30, light: 'cut', say: '25 mg once a day.' }, { to: 45, light: 'cut', say: '50 mg once a day.' }, { to: 999, light: 'go', say: '100 mg once a day.' }] },
  { id: 'su', name: 'Glipizide', src: 'dt-glipizide', bands: [{ to: 60, light: 'cut', say: 'Start at 2.5 mg, step slowly: lows are more likely and last longer.' }, { to: 999, light: 'go', say: 'Start at 5 mg before breakfast.' }] },
  { id: 'ins', name: 'Insulin', src: 'dt-ada6', bands: [{ to: 45, light: 'cut', say: 'It lasts longer. Expect to need less, and check more often.' }, { to: 999, light: 'go', say: 'Dose by glucose.' }] },
  { id: 'fin', name: 'Finerenone', src: 'dt-kerendia', bands: [{ to: 25, light: 'stop', say: 'Do not start under 25.' }, { to: 60, light: 'cut', say: 'Start 10 mg, potassium 5.0 or less; recheck at 4 weeks.' }, { to: 999, light: 'go', say: '20 mg once a day, potassium 5.0 or less at the start.' }] },
];
export const lightAt = (d: KidneyDrug, egfr: number) => d.bands.find((b) => egfr < b.to) ?? d.bands[d.bands.length - 1];
export const egfrStage = (g: number) => (g >= 90 ? '1' : g >= 60 ? '2' : g >= 45 ? '3a' : g >= 30 ? '3b' : g >= 15 ? '4' : '5');

/* ───────── five-year planner ───────── */
export interface Pt { id: string; name: string; who: string; age: number; kg: number; bmi: number; a1c: number; egfr: number; uacr: number; ascvd: boolean; hf: boolean; frail: boolean; goal: number; event?: { q: number; text: string; hf?: boolean; frail?: boolean } }
export const PTS: Pt[] = [
  { id: 'ray', name: 'Ray, 54', who: 'Truck driver, heart attack last year.', age: 54, kg: 104, bmi: 34, a1c: 8.9, egfr: 71, uacr: 12, ascvd: true, hf: false, frail: false, goal: 7, event: { q: 8, text: 'Month 24: short of breath. Echo shows heart failure, ejection fraction 38%.', hf: true } },
  { id: 'ana', name: 'Ana, 62', who: 'Kidney disease, takes an ARB.', age: 62, kg: 78, bmi: 29, a1c: 8.2, egfr: 47, uacr: 620, ascvd: false, hf: false, frail: false, goal: 7 },
  { id: 'sam', name: 'Sam, 39', who: 'New diagnosis, two jobs, no insurance.', age: 39, kg: 118, bmi: 38, a1c: 7.8, egfr: 98, uacr: 8, ascvd: false, hf: false, frail: false, goal: 6.5 },
  { id: 'rosa', name: 'Rosa, 80', who: 'Lives alone, small appetite.', age: 80, kg: 58, bmi: 23, a1c: 8.4, egfr: 52, uacr: 25, ascvd: false, hf: false, frail: false, goal: 7.5, event: { q: 6, text: 'Month 18: two falls and 4 kg of weight loss. Rosa is now frail; the goal moves to under 8%.', frail: true } },
];
export interface Reg { met: number; sglt: number; glp: number; dpp: number; su: number; pio: number; bas: number }
export const REG0: Reg = { met: 0, sglt: 0, glp: 0, dpp: 0, su: 0, pio: 0, bas: 0 };
export const DOSES: { k: keyof Reg; name: string; opts: { v: number; l: string }[] }[] = [
  { k: 'met', name: 'Metformin, mg a day', opts: [0, 1000, 1500, 2000].map((v) => ({ v, l: v ? v.toLocaleString('en-US') : 'none' })) },
  { k: 'sglt', name: 'Empagliflozin, mg a day', opts: [0, 10, 25].map((v) => ({ v, l: v ? String(v) : 'none' })) },
  { k: 'glp', name: 'Semaglutide, mg a week', opts: [0, 0.5, 1, 2].map((v) => ({ v, l: v ? String(v) : 'none' })) },
  { k: 'dpp', name: 'Sitagliptin, mg a day', opts: [0, 100].map((v) => ({ v, l: v ? String(v) : 'none' })) },
  { k: 'su', name: 'Glipizide, mg a day', opts: [0, 5, 10, 20].map((v) => ({ v, l: v ? String(v) : 'none' })) },
  { k: 'pio', name: 'Pioglitazone, mg a day', opts: [0, 15, 30].map((v) => ({ v, l: v ? String(v) : 'none' })) },
  { k: 'bas', name: 'Glargine, units a day', opts: [0, 10, 20, 30, 45, 60].map((v) => ({ v, l: v ? String(v) : 'none' })) },
];
const G_A1C: Record<string, number> = { 0: 0, 0.5: 1.2, 1: 1.5, 2: 1.8 };
const G_KG: Record<string, number> = { 0: 0, 0.5: 3.8, 1: 5.7, 2: 6.9 };
/** Model fall in A1c (points) once a regimen has had its full effect, from a start of a1c0 at this eGFR. */
export function drop(r: Reg, a1c0: number, egfr: number, kg: number, quarters = 0) {
  const s = clamp((a1c0 - 5.6) / 2.9, 0.35, 1.5);
  const met = r.met ? 1.3 * (r.met / (r.met + 500)) : 0;
  const kid = egfr >= 60 ? 1 : egfr >= 45 ? 0.65 : egfr >= 30 ? 0.25 : 0.05;
  const sglt = r.sglt ? (r.sglt >= 25 ? 0.8 : 0.7) * kid : 0;
  const glp = G_A1C[r.glp] ?? 0; const dpp = r.dpp && !r.glp ? 0.6 : 0;
  const su = (r.su ? (r.su >= 20 ? 1.1 : r.su >= 10 ? 1 : 0.7) : 0) * Math.max(0.5, 1 - 0.05 * quarters);
  const pio = r.pio ? (r.pio >= 30 ? 0.9 : 0.6) : 0; const u = r.bas / Math.max(30, kg); const bas = 2.2 * (u / (u + 0.3));
  return s * (met + sglt + glp + dpp + su + pio) * (1 - 0.08 * Math.max(0, [met, sglt, glp, dpp, su, pio].filter((x) => x > 0).length - 1)) + bas * clamp(s, 0.6, 1.5);
}
export interface Vis { q: number; a1c: number; kg: number; egfr: number; lows: number; cost: number }
export const cost = (r: Reg) => (r.met ? 1 : 0) + (r.su ? 1 : 0) + (r.pio ? 1 : 0) + (r.dpp ? 2 : 0) + (r.sglt ? 3 : 0) + (r.glp ? 4 : 0) + (r.bas ? 2 : 0);
/** The state after each quarter; regs[i] is taken from visit i to visit i + 1. */
export function course(p: Pt, regs: Reg[]): Vis[] {
  const out: Vis[] = [{ q: 0, a1c: p.a1c, kg: p.kg, egfr: p.egfr, lows: 0, cost: 0 }]; let kg = p.kg, g = p.egfr, a = p.a1c, onSglt = 0, suQ = 0;
  regs.forEach((r, i) => {
    suQ = r.su ? suQ + 1 : 0;
    const target = clamp(p.a1c + 0.05 * (i + 1) - drop(r, p.a1c, g, kg, suQ), 5.3, 13); a += (target - a) * 0.72;
    const kgT = p.kg - (r.met ? 1.5 : 0) - (r.sglt ? 2.5 : 0) - (G_KG[r.glp] ?? 0) * (p.kg / 95) + (r.su ? 2 : 0) + (r.pio ? 0.12 * r.pio : 0) + (r.bas ? Math.min(4, r.bas * 0.07) : 0) - (p.event?.frail && i + 1 >= p.event.q ? 4 : 0);
    kg += (kgT - kg) * 0.38;
    onSglt = r.sglt ? onSglt + 1 : 0;
    const slope = (1 + (p.uacr >= 300 ? 3 : p.uacr >= 30 ? 0.8 : 0) + Math.max(0, a - 8) * 0.6) * (r.sglt ? 0.55 : 1) * (r.glp >= 1 ? 0.8 : 1);
    g = clamp(g - slope / 4 - (onSglt === 1 ? 2.5 : 0), 8, 130);
    const risk = (r.su / 10) * 0.7 + (r.bas / Math.max(30, kg)) * 1.6; const lows = risk * clamp((8.2 - a) * 1.1, 0.1, 3) * (g < 45 ? 1.6 : 1) * (p.age > 74 ? 1.4 : 1);
    out.push({ q: i + 1, a1c: round(a, 1), kg: round(kg, 1), egfr: Math.round(g), lows: Math.round(lows), cost: cost(r) });
  });
  return out;
}
export interface Rule { tone: 'ok' | 'warn' | 'stop'; text: string }
export const goalOf = (p: Pt, q: number) => (p.event?.frail && q >= p.event.q ? 8 : p.goal);
/** What the guideline says about this regimen at this visit. */
export function rules(p: Pt, v: Vis, r: Reg): Rule[] {
  const hf = p.hf || (!!p.event?.hf && v.q >= p.event.q), frail = p.frail || (!!p.event?.frail && v.q >= p.event.q); const out: Rule[] = [];
  const T = (tone: Rule['tone'], text: string) => out.push({ tone, text });
  if (r.met && v.egfr < 30) T('stop', `Metformin stops at eGFR ${v.egfr}: contraindicated under 30.`);
  else if (r.met > 1000 && v.egfr < 45) T('stop', `eGFR ${v.egfr}: cut metformin. The model uses 1,000 mg a day.`);
  if (hf && r.pio) T('stop', 'Pioglitazone holds fluid: stop it in heart failure.');
  if (r.glp && r.dpp) T('stop', 'Sitagliptin adds nothing to semaglutide: stop it.');
  if (r.sglt && v.egfr < 20 && v.q === 0) T('stop', 'Do not start an SGLT2 inhibitor under eGFR 20.');
  if (hf && !r.sglt) T('warn', 'Heart failure without an SGLT2 inhibitor. Add one, whatever the A1c.');
  if (p.ascvd && !r.sglt && !r.glp) T('warn', 'Past heart attack without a GLP-1 drug or SGLT2 inhibitor of proven benefit.');
  if ((p.uacr >= 30 || v.egfr < 60) && p.id === 'ana' && !r.sglt && !r.glp) T('warn', 'Kidney disease without an SGLT2 inhibitor or semaglutide.');
  if (r.bas / Math.max(30, v.kg) > 0.5) T('stop', `Basal is ${round(r.bas / v.kg, 2)} unit/kg, over 0.5: look at the meals.`);
  if (r.bas && !r.glp && !frail) T('warn', 'Insulin before a GLP-1 drug: usual only with symptoms, A1c over 10% or glucose 300 or more.');
  if (r.su && r.bas) T('warn', 'Glipizide with insulin: review the glipizide, lows add up.');
  if (v.lows > 1 && (r.su || r.bas)) T('stop', `${v.lows} lows in 3 months: lower or stop ${r.su ? 'glipizide' : 'insulin'} first.`);
  if (frail && (r.glp || r.su)) T('warn', `Frail and losing weight: ${r.glp ? 'semaglutide takes more weight' : 'glipizide brings lows'}. Step down.`);
  const goal = goalOf(p, v.q); if (v.a1c > goal + 1.5 && cost(r) <= 1) T('warn', `A1c ${v.a1c}% is over 1.5 points above ${goal}%: two drugs, not one.`); else if (v.a1c > goal + 0.2) T('warn', `A1c ${v.a1c}% is above the goal of ${goal}%: step up something now.`);
  if (p.id === 'sam' && cost(r) >= 7) T('warn', 'Sam pays himself. A drug he cannot buy lowers nothing: ask about price and assistance.');
  if (!out.length) T('ok', 'Nothing to change. Next check in 3 months.');
  return out;
}
/** One regimen that follows the rules, visit by visit, for comparison. */
export function guidePlan(p: Pt, n = 20): Reg[] {
  const regs: Reg[] = [];
  for (let i = 0; i < n; i++) {
    const v = course(p, regs)[i]; const prev = regs[i - 1]; const r: Reg = prev ? { ...prev } : { ...REG0 }; const goal = goalOf(p, i);
    const hf = !!p.event?.hf && i >= (p.event?.q ?? 99), frail = !!p.event?.frail && i >= (p.event?.q ?? 99);
    if (i === 0) { r.met = v.egfr >= 45 ? 1000 : 0; if (p.id === 'ray') r.glp = 0.5; if (p.id === 'ana') r.sglt = 10; if (p.id === 'rosa') r.dpp = 100; }
    else {
      if (hf) r.sglt = 10;
      if (r.met && v.egfr < 30) r.met = 0; else if (r.met > 1000 && v.egfr < 45) r.met = 1000;
      if (frail) { r.glp = 0; r.su = 0; }
      if (v.a1c > goal + 0.1 && !frail) { if (r.met && r.met < 2000 && v.egfr >= 45) r.met = 2000; else if (p.id !== 'rosa') { r.dpp = 0; r.glp = r.glp ? Math.min(2, r.glp * 2) : 0.5; } }
      else if (r.glp === 0.5 && p.id === 'ray') r.glp = 1;
    }
    regs.push(r);
  }
  return regs;
}

/* ───────── weekly dose climb ───────── */
export interface Climb { id: string; name: string; steps: number[]; every: 'week' | 'month'; minWeeks: number; teen: number | null; src: string; missed: string; lateDays: number }
export const CLIMBS: Climb[] = [
  { id: 'sema', name: 'Semaglutide', steps: [0.25, 0.5, 1, 2], every: 'week', minWeeks: 4, teen: null, src: 'dt-ozempic', lateDays: 5, missed: 'Give it if it is no more than 5 days late. Later than that, skip it and keep the usual day.' },
  { id: 'dula', name: 'Dulaglutide', steps: [0.75, 1.5, 3, 4.5], every: 'week', minWeeks: 4, teen: 1.5, src: 'dt-trulicity', lateDays: 4, missed: 'Give it if at least 3 days are left before the next dose. Otherwise skip it.' },
  { id: 'tirz', name: 'Tirzepatide', steps: [2.5, 5, 7.5, 10, 12.5, 15], every: 'week', minWeeks: 4, teen: 10, src: 'dt-mounjaro', lateDays: 4, missed: 'Give it if it is no more than 4 days late. Otherwise skip it.' },
];
export const stepWeeks = (c: Climb, to: number) => Math.max(0, c.steps.indexOf(to)) * c.minWeeks;
/** Gut-effect meter 0 to 10 for each week of a dose log (0 = missed), sens 0.6 to 1.6. Half-life about 1 week; the gut adapts over about 3 weeks. */
export function gut(log: number[], top: number, sens: number) {
  let level = 0, adapt = 0; const out: { level: number; gut: number }[] = [];
  for (const d of log) { level = level * 0.5 + (d / Math.max(0.01, top)) * 0.5; const bump = Math.max(0, level - adapt); adapt += (level - adapt) * 0.28; out.push({ level: round(level * 100), gut: round(clamp(bump * 21 * sens + level * 1.2 * sens, 0, 10), 1) }); }
  return out;
}
export const weeksAt = (log: number[]) => { let n = 0; const d = [...log].reverse().find((x) => x > 0) ?? 0; for (let i = log.length - 1; i >= 0; i--) { if (log[i] === d) n++; else if (log[i] !== 0) break; } return d ? n : 0; };

/* ───────── trials ───────── */
export interface Trial { id: string; name: string; cls: 'SGLT2' | 'GLP-1' | 'Dual'; pt: 'heart' | 'kidney' | 'risk'; drug: string; vs: string; n: number; years: number; src: string; rows: { what: string; on: number; off: number; ci: string; sure: boolean }[]; note: string }
export const TRIALS: Trial[] = [
  { id: 'empareg', name: 'EMPA-REG', cls: 'SGLT2', pt: 'heart', drug: 'empagliflozin', vs: 'placebo', n: 7020, years: 3.1, src: 'dt-empareg', note: 'Almost all of the gain came from fewer heart deaths and heart failure admissions, not fewer heart attacks.', rows: [{ what: 'heart death, heart attack or stroke', on: 105, off: 121, ci: 'HR 0.86 (0.74 to 0.99)', sure: true }, { what: 'death from any cause', on: 57, off: 83, ci: '32% lower risk', sure: true }, { what: 'heart failure admission', on: 27, off: 41, ci: '35% lower risk', sure: true }] },
  { id: 'declare', name: 'DECLARE', cls: 'SGLT2', pt: 'risk', drug: 'dapagliflozin', vs: 'placebo', n: 17160, years: 4.2, src: 'dt-declare', note: 'Six in ten had no heart disease yet. Heart failure and kidneys gained; heart attack and stroke did not.', rows: [{ what: 'heart death or heart failure admission', on: 49, off: 58, ci: 'HR 0.83 (0.73 to 0.95)', sure: true }, { what: 'kidney event', on: 43, off: 56, ci: 'HR 0.76 (0.67 to 0.87)', sure: true }, { what: 'heart death, heart attack or stroke', on: 88, off: 94, ci: 'HR 0.93 (0.84 to 1.03)', sure: false }] },
  { id: 'credence', name: 'CREDENCE', cls: 'SGLT2', pt: 'kidney', drug: 'canagliflozin', vs: 'placebo', n: 4401, years: 1, src: 'dt-credence', note: 'All had albumin over 300 mg/g and took an ACE inhibitor or ARB. The counts are for one year; the trial ran 2.6 years.', rows: [{ what: 'kidney failure, creatinine doubled, or kidney or heart death', on: 43, off: 61, ci: 'HR 0.70 (0.59 to 0.82)', sure: true }] },
  { id: 'leader', name: 'LEADER', cls: 'GLP-1', pt: 'heart', drug: 'liraglutide', vs: 'placebo', n: 9340, years: 3.8, src: 'dt-leader', note: 'The first GLP-1 drug to lower death from any cause in high-risk type 2 diabetes.', rows: [{ what: 'heart death, heart attack or stroke', on: 130, off: 149, ci: 'HR 0.87 (0.78 to 0.97)', sure: true }, { what: 'death from any cause', on: 82, off: 96, ci: 'HR 0.85 (0.74 to 0.97)', sure: true }] },
  { id: 'rewind', name: 'REWIND', cls: 'GLP-1', pt: 'risk', drug: 'dulaglutide', vs: 'placebo', n: 9901, years: 5.4, src: 'dt-rewind', note: 'Median A1c at the start was only 7.2%, and many had risk factors but no heart disease.', rows: [{ what: 'heart death, heart attack or stroke', on: 120, off: 134, ci: 'HR 0.88 (0.79 to 0.99)', sure: true }] },
  { id: 'soul', name: 'SOUL', cls: 'GLP-1', pt: 'heart', drug: 'oral semaglutide', vs: 'placebo', n: 9650, years: 4.1, src: 'dt-soul', note: 'A tablet with proof. All had heart or kidney disease.', rows: [{ what: 'heart death, heart attack or stroke', on: 120, off: 138, ci: 'HR 0.86 (0.77 to 0.96)', sure: true }] },
  { id: 'flow', name: 'FLOW', cls: 'GLP-1', pt: 'kidney', drug: 'semaglutide 1 mg a week', vs: 'placebo', n: 3533, years: 3.4, src: 'dt-flow', note: 'Stopped early because the result was clear. Heart deaths also fell by 29%.', rows: [{ what: 'major kidney event or heart death', on: 187, off: 232, ci: 'HR 0.76 (0.66 to 0.88)', sure: true }] },
  { id: 'cvot', name: 'SURPASS-CVOT', cls: 'Dual', pt: 'heart', drug: 'tirzepatide', vs: 'dulaglutide', n: 13165, years: 4, src: 'dt-cvot', note: 'Compared with an active drug, not placebo. Not worse for the main result; the lower death rate is exploratory.', rows: [{ what: 'heart death, heart attack or stroke', on: 122, off: 131, ci: 'HR 0.92 (0.83 to 1.01)', sure: false }, { what: 'death from any cause', on: 86, off: 102, ci: 'HR 0.84 (0.75 to 0.94), exploratory', sure: true }] },
];
export const nnt = (on: number, off: number) => (off > on ? Math.ceil(1000 / (off - on)) : 0);

/* ───────── insulin action and a day of glucose ───────── */
export type InsId = 'rapid' | 'regular' | 'nph' | 'glargine' | 'degludec';
/** a, b: gamma shape and time to peak in hours; flat ones are plateau curves. End times follow the ISPAD 2022 table. */
export const INS: Record<InsId, { name: string; peak: number; end: number; hue: number; flat?: boolean; say: string }> = {
  rapid: { name: 'Rapid (lispro, aspart)', peak: 1.4, end: 4.5, hue: 212, say: 'starts 10 to 20 min, peaks 1 to 3 h, gone in 3 to 5 h' },
  regular: { name: 'Regular', peak: 3, end: 7, hue: 275, say: 'starts 30 to 60 min, peaks 2 to 4 h, gone in 5 to 8 h' },
  nph: { name: 'NPH', peak: 7, end: 17, hue: 38, say: 'starts 2 to 4 h, peaks 4 to 12 h, gone in 12 to 24 h' },
  glargine: { name: 'Glargine U-100', peak: 8, end: 24, hue: 150, flat: true, say: 'starts 2 to 4 h, almost flat, 22 to 24 h' },
  degludec: { name: 'Degludec', peak: 10, end: 42, hue: 175, flat: true, say: 'starts within 90 min, flat, over 42 h' },
};
const shape = (id: InsId, t: number) => { const i = INS[id]; if (t <= 0 || t >= i.end) return 0; if (i.flat) { const up = Math.min(1, t / (id === 'glargine' ? 3 : 2)); const dn = Math.min(1, (i.end - t) / (id === 'glargine' ? 5 : 16)); return Math.min(up, dn); } const x = t / i.peak; const tail = Math.min(1, (i.end - t) / (i.end * 0.25)); return x ** 1.6 * Math.exp(1.6 * (1 - x)) * tail; };
const AREA = Object.fromEntries((Object.keys(INS) as InsId[]).map((id) => { let s = 0; for (let t = 0.05; t < INS[id].end; t += 0.1) s += shape(id, t) * 0.1; return [id, s]; })) as Record<InsId, number>;
/** Units acting per hour, t hours after 1 unit. */
export const act = (id: InsId, t: number) => shape(id, t) / AREA[id];
/** Share of a dose still to act after t hours. */
export function left(id: InsId, t: number) { if (t <= 0) return 1; let s = 0; const h = Math.min(t, INS[id].end); for (let x = 0.05; x < h; x += 0.1) s += act(id, x) * 0.1; return clamp(1 - s, 0, 1); }
export interface Dose { key: number; id: InsId; units: number; at: number }
export interface Meal { at: number; g: number }
/** Action of one dose repeated daily, at clock hour h. */
export const dayAct = (d: Dose, h: number) => { let s = 0; for (let k = -1; k <= 2; k++) s += d.units * act(d.id, h - d.at + 24 * k); return s; };
const food = (t: number) => (t <= 0 || t > 5 ? 0 : (t / 0.9) * Math.exp(1 - t / 0.9) * 0.41);
export interface Body { cf: number; icr: number; need: number; start: number }
export const BODY: Body = { cf: 45, icr: 12.5, need: 18, start: 130 };
/** 24 hours of glucose in 6-minute steps for these doses and meals. */
export function day(doses: Dose[], meals: Meal[], b: Body = BODY): [number, number][] {
  const out: [number, number][] = [[0, b.start]]; let g = b.start; const dt = 0.1;
  for (let i = 1; i <= 240; i++) {
    const h = i * dt; const dawn = h > 3.5 && h < 8 ? 1.2 : 0.96; const liver = (b.need / 24) * b.cf * dawn;
    const eat = meals.reduce((s, m) => s + m.g * food(h - m.at), 0) * (b.cf / b.icr); const ins = doses.reduce((s, d) => s + dayAct(d, h), 0) * b.cf;
    const spill = Math.max(0, g - 180) * 0.08; const push = Math.max(0, 86 - g) * 2.4;
    g = clamp(g + (liver + eat - ins - spill + push) * dt, 30, 480); out.push([round(h, 1), round(g, 1)]);
  }
  return out;
}
export const summary = (d: [number, number][]) => { const n = Math.max(1, d.length); const inR = d.filter((p) => p[1] >= 70 && p[1] <= 180).length, lo = d.filter((p) => p[1] < 70).length; const min = d.reduce((a, p) => (p[1] < a[1] ? p : a), d[0]), max = d.reduce((a, p) => (p[1] > a[1] ? p : a), d[0]); return { tir: Math.round((inR / n) * 100), below: Math.round((lo / n) * 100), min, max }; };
export const clock = (h: number) => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; const H = Math.floor(m / 60); return `${H % 12 === 0 ? 12 : H % 12}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'AM' : 'PM'}`; };

/* ───────── basal titration ───────── */
export const basalStart = (kg: number) => ({ lo: Math.round(kg * 0.1), hi: Math.round(kg * 0.2), fixed: 10 });
export type Move = 'down20' | 'down2' | 'same' | 'up2' | 'meals';
export interface Basal { kg: number; f0: number; sens: number; bed: number; name: string }
export function basalPt(seed: number): Basal { const R = rng(seed * 7 + 3); const kg = Math.round(between(R, 62, 118)); return { kg, f0: Math.round(between(R, 175, 240)), sens: between(R, 2.2, 4.4) * (80 / kg), bed: Math.round(between(R, 150, 250)), name: `${pickOf(R, ['Mr.', 'Ms.'])} ${pickOf(R, ['Ortiz', 'Chen', 'Walker', 'Haddad', 'Pierre', 'Novak', 'Reddy', 'Cole'])}, ${Math.round(between(R, 41, 76))}` }; }
export interface Log { fast: number[]; bed: number; night: number }
export function basalLog(b: Basal, dose: number, seed: number, turn: number): Log { const N = normals(seed * 97 + turn * 13 + 5); const m = Math.max(58, b.f0 - b.sens * dose); const fast = [0, 1, 2].map(() => clamp(Math.round(m + N() * 9), 48, 400)); const bed = Math.max(Math.round(m) + 5, Math.round(b.bed - dose * 0.25 + N() * 8)); return { fast, bed, night: clamp(Math.round(m - 12 - Math.abs(N()) * 12), 44, 400) }; }
export function basalRight(b: Basal, dose: number, l: Log): { move: Move; why: string } {
  const mean = l.fast.reduce((a, v) => a + v, 0) / Math.max(1, l.fast.length); const perKg = dose / Math.max(30, b.kg); const fall = l.bed - mean;
  if (l.night < 70 || Math.min(...l.fast) < 70) return { move: 'down20', why: `A value of ${Math.min(l.night, ...l.fast)} mg/dL without a cause: cut the dose by 10 to 20%.` };
  if (perKg > 0.5) return { move: 'meals', why: `${round(perKg, 2)} unit/kg is over 0.5. More basal is not the answer: treat the meals.` };
  if (mean > 130) return fall >= 50 && perKg > 0.4 ? { move: 'meals', why: `Glucose already falls ${Math.round(fall)} mg/dL overnight at ${round(perKg, 2)} unit/kg: the meals need cover.` } : { move: 'up2', why: `Mean fasting ${Math.round(mean)} is above 130 with no low: 2 units more.` };
  if (mean < 80) return { move: 'down2', why: `Mean fasting ${Math.round(mean)} is under 80: 2 units less, before a low comes.` };
  return { move: 'same', why: `Mean fasting ${Math.round(mean)} is between 80 and 130: leave the dose alone.` };
}
export const nextDose = (d: number, m: Move) => clamp(Math.round(m === 'up2' ? d + 2 : m === 'down2' ? d - 2 : m === 'down20' ? d * 0.85 : d), 4, 90);

/* ───────── bolus ───────── */
export const carbRatio = (tdd: number, rule = 500) => rule / Math.max(1, tdd);
export const corrFactor = (tdd: number, rule = 1800) => rule / Math.max(1, tdd);
export function bolus(i: { tdd: number; ratioRule: number; corrRule: number; carbs: number; glucose: number; target: number; last: number; since: number; step: number }) {
  const icr = carbRatio(i.tdd, i.ratioRule), cf = corrFactor(i.tdd, i.corrRule); const meal = Math.max(0, i.carbs) / icr; const corr = (i.glucose - i.target) / cf; const iob = i.last * left('rapid', i.since);
  const fix = corr > 0 ? Math.max(0, corr - iob) : corr; const raw = Math.max(0, meal + fix); const st = Math.max(0.05, i.step); return { icr, cf, meal, corr, iob, fix, raw, dose: round(Math.floor(raw / st + 0.5) * st, 2) };
}
export const icodec = (daily: number) => { const w = Math.round((daily * 7) / 10) * 10; return { first: Math.round((daily * 7 * 1.5) / 10) * 10, then: w }; };

/* ───────── low glucose ───────── */
export const sugarDose = (kg: number, aid: boolean) => (aid ? clamp(Math.round(kg * 0.15), 3, 10) : clamp(Math.round(kg * 0.3), 3, 15));
export type Act = 'sugar' | 'choc' | 'glucagon' | 'insulin';
export interface LowCase { id: string; name: string; kg: number; start: number; fall: number; aid: boolean; out: boolean; text: string }
export const LOWS: LowCase[] = [
  { id: 'adult', name: 'Adult at work', kg: 74, start: 82, fall: 1.5, aid: false, out: false, text: 'Priya, 33, took lunch insulin and then a call. Awake, shaky.' },
  { id: 'child', name: 'Child, 20 kg', kg: 20, start: 80, fall: 1.3, aid: false, out: false, text: 'Leo, 6, on injections, stops playing and sits down.' },
  { id: 'aid', name: 'On an automated pump', kg: 66, start: 80, fall: 0.6, aid: true, out: false, text: 'Dana, 27. Her system has already cut the basal insulin.' },
  { id: 'out', name: 'Not waking', kg: 81, start: 46, fall: 0.5, aid: false, out: true, text: 'Omar, 58, is found on the floor. He breathes and does not answer.' },
];
const RISE: Record<Exclude<Act, 'insulin'>, { gain: (c: LowCase, g: number) => number; lag: number; half: number }> = {
  sugar: { gain: (c, g) => (g / Math.max(3, c.kg * 0.3)) * 62 * (c.kg > 50 ? c.kg * 0.3 / 15 : 1), lag: 4, half: 5 },
  choc: { gain: (c, g) => (g / Math.max(3, c.kg * 0.3)) * 55 * (c.kg > 50 ? c.kg * 0.3 / 15 : 1), lag: 14, half: 19 },
  glucagon: { gain: () => 125, lag: 4, half: 9 },
};
/** Glucose m minutes into the scene after these actions. The fall fades as the insulin wears off. */
export function lowAt(c: LowCase, acts: { a: Act; m: number; g: number }[], m: number) {
  let v = c.start - c.fall * 40 * (1 - Math.exp(-m / 40)); for (const x of acts) { const t = m - x.m; if (t <= 0) continue; if (x.a === 'insulin') { v -= 50 * (1 - Math.exp(-t / 30)); continue; } const k = RISE[x.a]; v += t > k.lag ? k.gain(c, x.g) * (1 - Math.pow(0.5, (t - k.lag) / k.half)) : 0; }
  return clamp(Math.round(v), 22, 400);
}
export const level = (g: number) => (g < 54 ? 2 : g < 70 ? 1 : 0);

/** Alarm threshold week by week. Healthy 62; each low in a week pulls it down, quiet weeks bring it back with a half-life of about 1 week. */
export function awareness(lows: number[], start = 62) { let t = start; const out = [t]; for (const n of lows) { const floor = 62 - Math.min(24, n * 6); t = n > 0 ? t + (Math.min(t, floor) - t) * 0.6 : t + (62 - t) * 0.52; out.push(round(t, 1)); } return out; }
export const BRAIN = 50;
export const severeRisk = (alarm: number) => round(1 + 5 * clamp((60 - alarm) / 14, 0, 1), 1);

export type GProd = 'nasal' | 'gvoke' | 'dasi' | 'kit';
export function glucagonDose(p: GProd, age: number, kg: number): { ok: boolean; dose: string; mg: number; why: string } {
  if (p === 'nasal') return age >= 1 ? { ok: true, dose: '3 mg, one spray in one nostril', mg: 3, why: 'One dose for everyone from age 1.' } : { ok: false, dose: 'not labeled', mg: 0, why: 'Labeled from age 1.' };
  if (p === 'gvoke') return age < 2 ? { ok: false, dose: 'not labeled', mg: 0, why: 'Labeled from age 2.' } : age >= 12 || kg >= 45 ? { ok: true, dose: '1 mg under the skin', mg: 1, why: age >= 12 ? 'Age 12 and older: 1 mg.' : 'Under 12 but 45 kg or more: 1 mg.' } : { ok: true, dose: '0.5 mg under the skin', mg: 0.5, why: 'Age 2 to 11 and under 45 kg: 0.5 mg.' };
  if (p === 'dasi') return kg >= 20 ? { ok: true, dose: '0.6 mg under the skin', mg: 0.6, why: 'One dose from 20 kg (label 2026).' } : { ok: false, dose: 'not labeled', mg: 0, why: 'Labeled from 20 kg.' };
  return kg >= 25 ? { ok: true, dose: '1 mg into muscle or under the skin', mg: 1, why: 'ISPAD: 1 mg from 25 kg.' } : { ok: true, dose: '0.5 mg into muscle or under the skin', mg: 0.5, why: 'ISPAD: 0.5 mg under 25 kg.' };
}

/* ───────── screening ───────── */
export type Check = 'eye' | 'kidney' | 'foot' | 'dental' | 'lipid';
export const CHECKS: { id: Check; name: string; hue: number }[] = [{ id: 'eye', name: 'Eye exam', hue: 280 }, { id: 'kidney', name: 'Urine albumin and eGFR', hue: 212 }, { id: 'foot', name: 'Full foot exam', hue: 32 }, { id: 'dental', name: 'Dentist', hue: 150 }, { id: 'lipid', name: 'Lipids', hue: 350 }];
export interface ScreenPt { name: string; type: 1 | 2; age: number; years: number; puberty: boolean; dr: boolean; goal: boolean; sinceEye: number; uacr: number; risk: 0 | 1 | 2 }
export function screenPt(seed: number): ScreenPt {
  const R = rng(seed * 31 + 11); const type = R() < 0.55 ? 1 : 2; const kid = R() < 0.5; const age = kid ? Math.round(between(R, type === 1 ? 6 : 11, 17)) : Math.round(between(R, 24, 78)); const years = Math.round(type === 1 ? between(R, 0, Math.min(age - 1, kid ? 9 : 14)) : between(R, 0, kid ? 4 : 14));
  const eyes = eyeStarts(type, age, years); const dr = eyes && years > 3 && R() < 0.35; return { name: pickOf(R, ['Maya', 'Jonah', 'Elif', 'Marcus', 'Ines', 'Tariq', 'Hana', 'Luis', 'Grace', 'Dmitri']), type, age, years, puberty: age >= 11, dr, goal: R() < 0.55, sinceEye: years === 0 ? 99 : Math.min(years, Math.round(between(R, 1, 3))), uacr: eyes && R() < 0.3 ? Math.round(between(R, 45, 420)) : Math.round(between(R, 4, 24)), risk: age > 30 && years > 6 ? pickOf(R, [0, 1, 2] as const) : 0 };
}
export const eyeStarts = (type: 1 | 2, age: number, years: number) => type === 2 || (age < 18 ? age >= 11 && years >= 3 : years >= 5);
export function dueNow(p: ScreenPt): Record<Check, { due: boolean; months: number[]; why: string }> {
  const start = eyeStarts(p.type, p.age, p.years); const kidT1 = p.type === 1 && p.age < 18;
  const gap = p.dr ? 1 : kidT1 ? 2 : p.goal && p.age >= 18 ? 2 : 1; const eye = start && p.sinceEye >= gap;
  const first = p.type === 2 ? 'type 2: from diagnosis' : p.age < 18 ? 'type 1 in a child: at puberty or 10 to 11 years, once diabetes has lasted 2 to 5 years' : 'type 1 in an adult: from 5 years after diagnosis';
  const kid = start ? (p.uacr >= 300 ? [1, 4, 7, 10] : p.uacr >= 30 ? [2, 8] : [2]) : []; const foot = start ? (p.risk === 2 ? [0, 4, 8] : p.risk === 1 ? [3, 9] : [3]) : [];
  return {
    eye: { due: eye, months: eye ? [2] : [], why: !start ? `Not yet; ${first}.` : p.sinceEye === 99 ? `First exam now; ${first}.` : eye ? `Last exam ${p.sinceEye} year${p.sinceEye === 1 ? '' : 's'} ago. ${p.dr ? 'With retinopathy: at least yearly.' : gap === 2 ? 'Healthy eyes: 2 years have passed.' : 'Above goal or youth with type 2: yearly.'}` : `Healthy eyes, last exam ${p.sinceEye} year ago: next year is soon enough.` },
    kidney: { due: start, months: kid, why: start ? (p.uacr >= 300 ? `UACR ${p.uacr} mg/g: up to 4 times a year.` : p.uacr >= 30 ? `UACR ${p.uacr} mg/g: repeat within 3 to 6 months, 2 of 3 must be raised.` : `UACR ${p.uacr} mg/g: once a year.`) : `Not yet; ${first}.` },
    foot: { due: start, months: foot, why: start ? (p.risk ? `Foot risk ${p.risk}: every ${p.risk === 2 ? '3 to 6' : '6 to 12'} months.` : 'Foot risk 0: once a year.') : `Not yet; ${first}. Look at the feet anyway if there is a complaint.` },
    dental: { due: true, months: [5], why: 'Everyone, once a year.' },
    lipid: { due: p.type === 2 || p.age >= 10, months: p.type === 2 || p.age >= 10 ? [2] : [], why: p.type === 2 ? 'Type 2: at diagnosis and yearly.' : p.age >= 18 ? 'Adult: part of the yearly heart review.' : p.age >= 10 ? 'Type 1 from age 10: a first panel once glucose is stable; if normal, every 3 years.' : 'Type 1: the first panel comes at age 10, or later once stable.' },
  };
}

/* ───────── retina ───────── */
export type Grade = 'none' | 'mild' | 'moderate' | 'severe' | 'pdr';
export const GRADES: Record<Grade, { name: string; next: string; refer: string }> = {
  none: { name: 'No retinopathy', next: '1 to 2 years', refer: 'No referral.' }, mild: { name: 'Mild', next: '6 to 12 months', refer: 'No referral if the macula is flat.' }, moderate: { name: 'Moderate', next: '3 to 6 months', refer: 'Refer to an ophthalmologist.' }, severe: { name: 'Severe', next: 'under 3 months', refer: 'Refer promptly. Laser in some.' }, pdr: { name: 'Proliferative', next: 'within 1 month', refer: 'Refer urgently: anti-VEGF injections or laser.' },
};
export interface Eye { ma: number[]; heme: number[]; cws: number; ex: number; bead: number; irma: number; nv: 0 | 1 | 2; pre: boolean }
export function eyeOf(seed: number): Eye {
  const R = rng(seed * 53 + 17); const g = pickOf(R, ['none', 'mild', 'mild', 'moderate', 'moderate', 'severe', 'severe', 'pdr', 'pdr'] as const); const q = (a: number, b: number) => [0, 1, 2, 3].map(() => Math.round(between(R, a, b)));
  const z = [0, 0, 0, 0]; if (g === 'none') return { ma: z, heme: z, cws: 0, ex: 0, bead: 0, irma: 0, nv: 0, pre: false };
  if (g === 'mild') return { ma: q(0.6, 3), heme: z, cws: 0, ex: 0, bead: 0, irma: 0, nv: 0, pre: false };
  if (g === 'moderate') return { ma: q(1, 4), heme: q(1, 6), cws: Math.round(between(R, 0, 3)), ex: Math.round(between(R, 0, 6)), bead: R() < 0.3 ? 1 : 0, irma: 0, nv: 0, pre: false };
  const k = Math.floor(R() * 3); const sev: Eye = { ma: q(2, 5), heme: k === 0 ? q(20, 25) : q(4, 12), cws: Math.round(between(R, 1, 4)), ex: Math.round(between(R, 0, 6)), bead: k === 1 ? 2 : 0, irma: k === 2 ? 1 : 0, nv: 0, pre: false };
  if (g === 'severe') return sev;
  return { ...sev, heme: q(2, 10), nv: R() < 0.5 ? 1 : 2, pre: R() < 0.35 };
}
export function gradeEye(e: Eye): { g: Grade; why: string } {
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  if (e.nv || e.pre) return { g: 'pdr', why: `${e.nv === 1 ? 'New vessels on the optic disc' : e.nv === 2 ? 'New vessels away from the disc' : 'Blood in front of the retina'}${e.pre && e.nv ? ', with blood in front of the retina' : ''}. That alone decides, whatever else is seen.` };
  if (e.heme.every((n) => n >= 20)) return { g: 'severe', why: '20 or more hemorrhages in each of the 4 quadrants.' };
  if (e.bead >= 2) return { g: 'severe', why: 'Beaded veins in 2 quadrants.' };
  if (e.irma >= 1) return { g: 'severe', why: 'Abnormal small vessels (IRMA) in 1 quadrant.' };
  if (sum(e.heme) || e.cws || e.ex || e.bead) return { g: 'moderate', why: `More than microaneurysms: ${[sum(e.heme) ? 'blot hemorrhages' : '', e.cws ? 'cotton wool spots' : '', e.ex ? 'hard exudates' : '', e.bead ? 'one beaded vein' : ''].filter(Boolean).join(', ')}, but short of severe.` };
  return sum(e.ma) ? { g: 'mild', why: 'Microaneurysms and nothing else.' } : { g: 'none', why: 'No lesion in any quadrant.' };
}

/* ───────── feet ───────── */
export interface Foot { name: string; numb: boolean[]; pad: boolean; deform: string | null; past: string | null }
export const footClass = (lops: boolean, pad: boolean, deform: boolean, past: boolean): 0 | 1 | 2 | 3 => ((lops || pad) && past ? 3 : Number(lops) + Number(pad) + Number(deform) >= 2 ? 2 : lops || pad ? 1 : 0);
export const FOOT_NEXT = ['once a year', 'every 6 to 12 months', 'every 3 to 6 months', 'every 1 to 3 months'];
export function footOf(seed: number): Foot {
  const R = rng(seed * 41 + 23); const lops = R() < 0.6; const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; const n = lops ? Math.round(between(R, 3, 8)) : 0; const numb = order.map((i) => i < n);
  const past = R() < 0.35 ? pickOf(R, ['healed ulcer under the big toe, 2 years ago', 'fifth toe amputated last year', 'on dialysis']) : null;
  return { name: `${pickOf(R, ['Mr.', 'Ms.'])} ${pickOf(R, ['Bell', 'Kaya', 'Lopez', 'Nguyen', 'Osei', 'Fischer', 'Barakat', 'Young'])}, ${Math.round(between(R, 44, 81))}`, numb, pad: R() < 0.35, deform: R() < 0.45 ? pickOf(R, ['claw toes', 'bunion', 'high arch with callus']) : null, past };
}

/* ───────── A1c and retinopathy ───────── */
export const EXP = Math.log(0.56) / Math.log(0.9);
/** Risk of retinopathy progression relative to a reference A1c: 10% lower A1c gives 44% lower risk. */
export const relRisk = (a1c: number, ref = 9) => Math.pow(Math.max(4, a1c) / ref, EXP);
/** Relative risk over time when A1c is early for 6.5 years and late after; the retina follows A1c with a half-life of 10 years. */
export function legacy(early: number, late: number, years = 16.5): [number, number][] { const out: [number, number][] = []; for (let t = 0; t <= years + 1e-9; t += 0.5) { const e = t <= 6.5 ? early : late + (early - late) * Math.pow(0.5, (t - 6.5) / 10); out.push([round(t, 1), round(relRisk(e) * 100, 1)]); } return out; }

export const TESTS: SelfTest[] = [
  ['correction factor at 40 units a day', corrFactor(40), 45, 0.001],
  ['carb ratio at 40 units a day', carbRatio(40), 12.5, 0.001],
  ['bolus: TDD 30, 50 g, 240 to 120', bolus({ tdd: 30, ratioRule: 500, corrRule: 1800, carbs: 50, glucose: 240, target: 120, last: 0, since: 0, step: 1 }).dose, 5, 0.001],
  ['basal start at 90 kg, upper end', basalStart(90).hi, 18, 0.001],
  ['earliest week for semaglutide 1 mg', stepWeeks(CLIMBS[0], 1), 8, 0.001],
  ['earliest week for tirzepatide 15 mg', stepWeeks(CLIMBS[2], 15), 20, 0.001],
  ['metformin light at eGFR 29 is stop', lightAt(KIDNEY_DRUGS[0], 29).light === 'stop' ? 1 : 0, 1, 0],
  ['metformin light at eGFR 45 is go', lightAt(KIDNEY_DRUGS[0], 45).light === 'go' ? 1 : 0, 1, 0],
  ['foot class: numb and claw toes', footClass(true, false, true, false), 2, 0],
  ['foot class: poor flow and past ulcer', footClass(false, true, false, true), 3, 0],
  ['icodec first week from 20 units a day', icodec(20).first, 210, 0],
  ['A1c 8.1 against 9.0: relative risk', relRisk(8.1), 0.56, 0.001],
  ['sugar for 20 kg', sugarDose(20, false), 6, 0],
  ['rapid insulin left at the end', left('rapid', 6), 0, 0.02],
  ['one unit acts as one unit', left('nph', 17), 0, 0.02],
  ['people treated to spare one death, EMPA-REG', nnt(57, 83), 39, 0],
];
