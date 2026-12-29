// Heart failure: treatment, devices, follow-up, children. Pure functions, no React.
import { rng } from '@/lib/skin';
import { approach, clamp, normals } from '@/lib/longrun';
import type { SelfTest } from './types';

export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
/** Spread neighboring seeds far apart, so that patient 5 and patient 6 differ. */
const seedOf = (n: number, salt: number) => { let h = Math.imul((Math.round(n) + 1) ^ (salt * 7919), 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) % 1000003; };
const pick = <T,>(R: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];
const between = (R: () => number, a: number, b: number) => a + (b - a) * R();

/* ───────── four pillars simulator ───────── */
export type Pillar = 'ras' | 'bb' | 'mra' | 'sglt2';
export type Doses = Record<Pillar, number>;
export const PILLARS: { id: Pillar; name: string; drug: string; hue: number; steps: string[]; share: number[] }[] = [
  { id: 'ras', name: 'ARNI', drug: 'sacubitril/valsartan, twice daily', hue: 212, steps: ['none', '24/26 mg', '49/51 mg', '97/103 mg'], share: [0, 0.25, 0.5, 1] },
  { id: 'bb', name: 'Beta blocker', drug: 'carvedilol, twice daily', hue: 275, steps: ['none', '3.125 mg', '6.25 mg', '12.5 mg', '25 mg'], share: [0, 0.125, 0.25, 0.5, 1] },
  { id: 'mra', name: 'MRA', drug: 'spironolactone, once daily', hue: 35, steps: ['none', '12.5 mg', '25 mg', '50 mg'], share: [0, 0.25, 0.5, 1] },
  { id: 'sglt2', name: 'SGLT2 inhibitor', drug: 'dapagliflozin or empagliflozin, once daily', hue: 158, steps: ['none', '10 mg'], share: [0, 1] },
];
export const NONE: Doses = { ras: 0, bb: 0, mra: 0, sglt2: 0 };
export interface Heart { id: string; name: string; story: string; sbp: number; hr: number; k: number; egfr: number; acei: boolean }
export const HEARTS: Heart[] = [
  { id: 'ray', name: 'Ray, 58', story: 'New HFrEF, EF 28%, going home today. No heart drugs yet.', sbp: 124, hr: 88, k: 4.3, egfr: 74, acei: false },
  { id: 'lola', name: 'Lola, 71', story: 'EF 32%, pressure always low, no dizziness.', sbp: 102, hr: 82, k: 4.4, egfr: 58, acei: false },
  { id: 'omar', name: 'Omar, 66', story: 'EF 30%, diabetes and kidney disease. On lisinopril until this morning.', sbp: 132, hr: 78, k: 4.8, egfr: 38, acei: true },
];
export interface Vitals { week: number; sbp: number; hr: number; k: number; egfr: number }
export interface Visit { week: number; doses: Doses }
const shareOf = (p: Pillar, lvl: number) => { const s = PILLARS.find((x) => x.id === p)!.share; return s[clamp(Math.round(lvl), 0, s.length - 1)]; };
/** Where the numbers settle on these doses. Sizes are a teaching model in the range seen in the trials. */
export function steady(h: Heart, d: Doses) {
  const r = shareOf('ras', d.ras), b = shareOf('bb', d.bb), m = shareOf('mra', d.mra), s = shareOf('sglt2', d.sglt2); const kid = h.egfr < 45 ? 1.45 : h.egfr < 60 ? 1.15 : 1;
  return { sbp: h.sbp - 13 * Math.sqrt(r) - 4 * b - 4 * m - 2 * s, hr: h.hr - 20 * Math.sqrt(b), k: h.k + kid * (0.32 * r + 0.55 * m) - 0.12 * s, egfr: h.egfr * (1 - 0.09 * r - 0.07 * m - 0.05 * s) };
}
export const dosesAt = (visits: Visit[], week: number): Doses => visits.reduce<Doses>((a, v) => (v.week <= week ? v.doses : a), NONE);
/** Weekly numbers from week 0 to `to`: each week closes most of the gap to the settled value. */
export function course(h: Heart, visits: Visit[], to = 12): Vitals[] {
  let now = { sbp: h.sbp, hr: h.hr, k: h.k, egfr: h.egfr }; const out: Vitals[] = [{ week: 0, ...now }];
  for (let w = 1; w <= to; w++) {
    const g = steady(h, dosesAt(visits, w - 1));
    now = { sbp: approach(now.sbp, g.sbp, 0.5, 1), hr: approach(now.hr, g.hr, 0.5, 1), k: approach(now.k, g.k, 0.5, 1), egfr: approach(now.egfr, g.egfr, 0.6, 1) };
    out.push({ week: w, ...now });
  }
  return out;
}
export type Call = 'step' | 'hold' | 'cut' | 'stop';
/** May this pillar go up, on these numbers? The first rule that fires wins. */
export function mayStep(p: Pillar, v: Vitals, h: Heart, lvl: number): { call: Call; why: string } {
  const fall = 100 * (1 - v.egfr / h.egfr);
  if (p === 'mra' && v.k > 6) return { call: 'stop', why: 'Potassium over 6.0: stop the MRA and recheck within days.' };
  if ((p === 'mra' || p === 'ras') && v.k > 5.5) return { call: p === 'mra' && lvl > 0 ? 'cut' : 'hold', why: 'Potassium over 5.5: cut the MRA first, look for salt substitute and NSAIDs.' };
  if (p === 'mra' && lvl === 0 && (v.k >= 5 || v.egfr <= 30)) return { call: 'hold', why: 'Start an MRA only with potassium under 5.0 and eGFR over 30.' };
  if (p === 'mra' && v.k > 5) return { call: 'hold', why: 'Potassium over 5.0: stay on this dose.' };
  if (p === 'bb' && v.hr < 50) return { call: 'cut', why: 'Pulse under 50: ECG, then step down if there are symptoms.' };
  if (p === 'bb' && v.hr < 55) return { call: 'hold', why: 'Pulse 50 to 54: hold here.' };
  if (p !== 'sglt2' && v.sbp < 90) return { call: 'hold', why: 'Systolic under 90: check dizziness and the diuretic before any step up.' };
  if (p === 'ras' && fall > 30) return { call: 'cut', why: 'eGFR down more than 30%: check volume, then reduce.' };
  if (p === 'sglt2' && lvl === 0 && v.egfr < 20) return { call: 'hold', why: 'The trials started down to an eGFR of 20.' };
  return { call: 'step', why: 'Numbers allow the next step.' };
}
/** Average share of target dose over the 12 weeks, 0 to 100. */
export function doseWeeks(visits: Visit[], to = 12) {
  let s = 0; for (let w = 0; w < to; w++) { const d = dosesAt(visits, w); s += PILLARS.reduce((a, p) => a + shareOf(p.id, d[p.id]), 0) / 4; } return (100 * s) / to;
}
export const fourOn = (visits: Visit[]) => visits.find((v) => PILLARS.every((p) => v.doses[p.id] > 0))?.week ?? null;
/** Two ways to do the same job. fast: all four on at the start, then up every 1 to 2 weeks. slow: one drug at a time, monthly. */
export function autopilot(h: Heart, style: 'fast' | 'slow'): Visit[] {
  const visits: Visit[] = []; const weeks = style === 'fast' ? [0, 1, 2, 3, 4, 6, 8, 10] : [0, 4, 8]; const order: Pillar[] = ['ras', 'bb', 'mra', 'sglt2'];
  let d: Doses = { ...NONE };
  weeks.forEach((w, i) => {
    const v = course(h, visits, Math.max(1, w))[w];
    const next = { ...d };
    if (style === 'fast') for (const p of PILLARS) { const m = mayStep(p.id, v, h, d[p.id]); if (m.call === 'step' && d[p.id] < p.steps.length - 1) next[p.id] = d[p.id] + 1; if (m.call === 'cut') next[p.id] = Math.max(0, d[p.id] - 1); if (m.call === 'stop') next[p.id] = 0; }
    else { const p = order[i]; if (mayStep(p, v, h, 0).call === 'step') next[p] = 1; if (i > 0 && mayStep('ras', v, h, d.ras).call === 'step') next.ras = Math.min(3, d.ras + 1); }
    d = next; visits.push({ week: w, doses: d });
  });
  return visits;
}
/** Hours still to wait after the last ACE inhibitor tablet before sacubitril/valsartan. */
export const washoutLeft = (hoursSince: number) => Math.max(0, 36 - Math.max(0, hoursSince));

/* ───────── pillar arithmetic ───────── */
export const PILLAR_RR: Record<Pillar, { rr: number; label: string; trial: string }> = {
  ras: { rr: 0.84, label: 'ARNI in place of the ACE inhibitor', trial: 'PARADIGM-HF' }, bb: { rr: 0.66, label: 'Beta blocker', trial: 'MERIT-HF' }, mra: { rr: 0.7, label: 'MRA', trial: 'RALES' }, sglt2: { rr: 0.87, label: 'SGLT2 inhibitor', trial: 'DAPA-HF and EMPEROR-Reduced' },
};
export const product = (on: Pillar[]) => on.reduce((a, p) => a * PILLAR_RR[p].rr, 1);
/** Deaths per 1,000 when a hazard ratio acts on a baseline risk (both over the same years). */
export const withHr = (per1000: number, hr: number) => 1000 * (1 - Math.pow(1 - clamp(per1000, 0, 999) / 1000, hr));
export function savedBy(per1000: number, order: Pillar[]) { let hr = 1; let last = per1000; return order.map((p) => { hr *= PILLAR_RR[p].rr; const now = withHr(per1000, hr); const s = last - now; last = now; return { p, saved: s, left: now }; }); }

/* ───────── target doses ───────── */
export interface Ladder { id: string; name: string; group: string; hue: number; doses: number[]; labels: string[]; often: string; every: string; weeks: number; watch: string; limit: string; note: string; src: string }
const L = (id: string, name: string, group: string, hue: number, doses: number[], unit: string, often: string, weeks: number, watch: string, limit: string, note: string, src = 'fb-esc21', labels?: string[]): Ladder => ({ id, name, group, hue, doses, labels: labels ?? doses.map((d) => `${d}${unit}`), often, every: weeks === 1 ? 'every 1 to 2 weeks' : weeks === 0 ? 'no steps' : `every ${weeks} to ${weeks * 2} weeks`, weeks, watch, limit, note, src });
export const LADDERS: Ladder[] = [
  L('arni', 'Sacubitril/valsartan', 'ARNI', 212, [50, 100, 200], ' mg', 'twice a day', 2, 'Pressure, potassium, creatinine 1 to 2 weeks after each step', 'Never with an ACE inhibitor (36 hours apart) or after angioedema', 'Start at 49/51 mg if already on a good ACE inhibitor or ARB dose; 24/26 mg if new to these drugs, on a low dose, eGFR under 30 or moderate liver disease.', 'fb-entresto', ['24/26 mg', '49/51 mg', '97/103 mg']),
  L('enalapril', 'Enalapril', 'ACE inhibitor', 205, [2.5, 5, 10, 20], ' mg', 'twice a day', 1, 'Pressure, potassium, creatinine', 'Stop for good after angioedema; not in pregnancy', 'Target 10 to 20 mg twice a day. Used when an ARNI cannot be had.'),
  L('valsartan', 'Valsartan', 'ARB', 198, [40, 80, 160], ' mg', 'twice a day', 1, 'Pressure, potassium, creatinine', 'Not together with an ACE inhibitor or ARNI', 'For cough or intolerance on an ACE inhibitor.'),
  L('carvedilol', 'Carvedilol', 'Beta blocker', 275, [3.125, 6.25, 12.5, 25, 50], ' mg', 'twice a day', 1, 'Pulse, pressure, weight, breathlessness', 'Do not start or step up while wet or in shock', 'Target 25 mg twice a day, 50 mg twice a day only above 85 kg (187 lb).'),
  L('metoprolol', 'Metoprolol succinate', 'Beta blocker', 285, [12.5, 25, 50, 100, 200], ' mg', 'once a day', 1, 'Pulse, pressure, weight, breathlessness', 'Tartrate is not the trial drug', 'Start 12.5 mg in class III to IV, 25 mg in class II.'),
  L('bisoprolol', 'Bisoprolol', 'Beta blocker', 262, [1.25, 2.5, 5, 10], ' mg', 'once a day', 1, 'Pulse, pressure, weight', 'Do not start while wet or in shock', 'No US heart failure label, but one of the three with proof.'),
  L('spiro', 'Spironolactone', 'MRA', 35, [12.5, 25, 50], ' mg', 'once a day', 4, 'Potassium and creatinine at 1 to 2 weeks, then every 3 to 6 months', 'Start only with potassium under 5.0 and eGFR over 30', 'Usual start 25 mg; 12.5 mg when potassium or kidney function is a worry. Breast pain or swelling in 10% of men: change to eplerenone.'),
  L('epler', 'Eplerenone', 'MRA', 45, [25, 50], ' mg', 'once a day', 4, 'Potassium and creatinine at 1 to 2 weeks, then every 3 to 6 months', 'Same potassium and eGFR limits as spironolactone', 'No breast swelling. Watch strong CYP3A4 inhibitors.'),
  L('sglt2', 'Dapagliflozin or empagliflozin', 'SGLT2 inhibitor', 158, [10], ' mg', 'once a day', 0, 'Volume and diuretic dose; ketone advice on sick days', 'Not in type 1 diabetes or on dialysis', 'One dose: start is target. Dapagliflozin is not started under an eGFR of 25; the empagliflozin trials went down to 20.', 'fb-dapa'),
  L('ivab', 'Ivabradine', 'Add-on', 340, [2.5, 5, 7.5], ' mg', 'twice a day', 2, 'Pulse: aim for 50 to 60', 'Sinus rhythm only, resting pulse 70 or more on the most beta blocker the person can take, EF 35% or less', 'Usual start 5 mg; 2.5 mg with conduction disease. Flashes of light are harmless.', 'fb-corlanor'),
  L('veri', 'Vericiguat', 'Add-on', 320, [2.5, 5, 10], ' mg', 'once a day', 2, 'Pressure, hemoglobin', 'Not with PDE-5 inhibitors; not in pregnancy', 'After a recent worsening. In stable people the 2025 trial missed its goal.'),
  L('hisdn', 'Hydralazine with isosorbide dinitrate', 'Add-on', 12, [1, 2], ' tablet', 'three times a day', 2, 'Pressure, headache', 'Not with PDE-5 inhibitors', 'For self-identified Black patients in class III to IV on top of the rest, or when kidneys rule out the renin drugs.', 'fb-aheft', ['37.5/20 mg', '75/40 mg']),
];
export const targetIndex = (l: Ladder, kg: number) => (l.id === 'carvedilol' && kg <= 85 ? 3 : l.doses.length - 1);
export const weeksToTarget = (l: Ladder, from: number, kg: number) => Math.max(0, targetIndex(l, kg) - from) * l.weeks;

/* ───────── keep, cut or stop ───────── */
export type Keep = 'keep' | 'cut' | 'stop';
export type Trouble = 'potassium' | 'kidney' | 'pressure' | 'pulse' | 'side';
export const kCall = (k: number): Keep => (k > 6 ? 'stop' : k > 5.5 ? 'cut' : 'keep');
export const kidneyCall = (rise: number): Keep => (rise > 50 ? 'stop' : rise > 30 ? 'cut' : 'keep');
export interface Snag { kind: Trouble; drug: string; title: string; line: string; value: number; lo: number; hi: number; unit: string; cuts: number[]; right: Keep; why: string; next: string }
const SIDE: { title: string; drug: string; line: string; right: Keep; why: string; next: string }[] = [
  { title: 'Swollen lips', drug: 'sacubitril/valsartan', line: 'Lips and tongue swelled overnight.', right: 'stop', why: 'Angioedema: this drug and every ACE inhibitor are out for life.', next: 'Emergency care now, allergy label in the chart, later hydralazine with nitrate or a cautious specialist choice.' },
  { title: 'Sore breast', drug: 'spironolactone', line: 'A man has had a tender, swollen breast for 3 weeks. Potassium 4.6.', right: 'stop', why: 'Spironolactone also acts on sex hormone receptors; 10% of men had this in RALES.', next: 'Change to eplerenone 25 to 50 mg the same day, so that the pillar stays.' },
  { title: 'Genital yeast infection', drug: 'dapagliflozin', line: 'Itching and white discharge, first time. No fever.', right: 'keep', why: 'Sugar in the urine feeds yeast. One mild infection is treated while the drug goes on.', next: 'Antifungal cream, rinse and dry advice. Severe pain or swelling around the genitals is an emergency.' },
  { title: 'More tired', drug: 'carvedilol', line: 'Tired since the step to 12.5 mg ten days ago. Pulse 62, lungs clear, weight steady.', right: 'keep', why: 'Early tiredness often fades within weeks, and the number and the exam are fine.', next: 'Stay on this dose, see again in 2 weeks, then step on.' },
];
export function snag(seed: number): Snag {
  const R = rng(seedOf(seed, 1)); const kind = (['potassium', 'kidney', 'pressure', 'pulse', 'side'] as const)[Math.floor(R() * 5) % 5];
  if (kind === 'potassium') { const k = round(between(R, 4.9, 6.6), 1); const right = kCall(k); return { kind, drug: 'spironolactone 25 mg', title: 'Potassium', line: `Two weeks after the start, potassium is ${k} mmol/L (sample not hemolyzed). No ECG change.`, value: k, lo: 4, hi: 7, unit: 'mmol/L', cuts: [5.5, 6], right, why: right === 'keep' ? 'Up to 5.5 the dose stays. Nearly every person on these drugs runs a little higher.' : right === 'cut' ? 'Over 5.5: halve the MRA, and look for salt substitute, NSAIDs, trimethoprim and dehydration.' : 'Over 6.0: stop the MRA today, ECG, and repeat the test within a day or two.', next: right === 'keep' ? 'Repeat in 4 weeks, then every 3 to 6 months.' : 'A potassium binder can let the drug come back or stay.' }; }
  if (kind === 'kidney') { const rise = Math.round(between(R, 6, 68)); const right = kidneyCall(rise); return { kind, drug: 'sacubitril/valsartan 49/51 mg', title: 'Creatinine', line: `Ten days after the step up, creatinine is ${rise}% above baseline. Eating and drinking as usual.`, value: rise, lo: 0, hi: 80, unit: '% rise', cuts: [30, 50], right, why: right === 'keep' ? 'A rise up to 30% is the pressure drop inside the filter, not damage.' : right === 'cut' ? 'Between 30 and 50%: first look for too much diuretic, vomiting, NSAIDs; then go back one step.' : 'Over 50%: stop for now, check volume and the renal arteries, repeat in days.', next: right === 'keep' ? 'Repeat in 2 weeks. It usually settles by 4 weeks.' : 'Try again at a lower dose once the cause is fixed.' }; }
  if (kind === 'pressure') { const s = Math.round(between(R, 84, 104)); const sym = R() > 0.5; const dry = sym && R() > 0.45; const right: Keep = sym && !dry ? 'cut' : 'keep'; return { kind, drug: 'sacubitril/valsartan 49/51 mg', title: 'Low pressure', line: `Systolic ${s}. ${sym ? (dry ? 'Dizzy on standing, 5 lb under dry weight, still on furosemide 80 mg.' : 'Dizzy on standing for a week. Weight at dry weight, no diuretic left to cut.') : 'Feels well, walks the dog, no dizziness.'}`, value: s, lo: 80, hi: 125, unit: 'mmHg', cuts: [90, 100], right, why: !sym ? 'A low number without symptoms is no reason to give up a drug that prolongs life.' : dry ? 'The person is dry: cut the diuretic, keep the pillar.' : 'Symptoms with nothing else to remove: go back one step, or spread the doses over the day.', next: 'Look for other pressure drugs first: calcium channel blocker, alpha blocker, nitrate.' }; }
  if (kind === 'pulse') { const p = Math.round(between(R, 41, 60)); const sym = p < 50 && R() > 0.35; const right: Keep = sym ? 'cut' : 'keep'; return { kind, drug: 'metoprolol succinate 100 mg', title: 'Slow pulse', line: `Resting pulse ${p}. ${sym ? 'Lightheaded and worn out since the last step.' : 'No symptoms, ECG shows sinus rhythm, no block.'}`, value: p, lo: 36, hi: 90, unit: 'beats/min', cuts: [50, 60], right, why: sym ? 'Under 50 with symptoms: ECG for heart block, stop other rate-slowing drugs, then halve.' : p < 50 ? 'Under 50 without symptoms: get an ECG, hold the dose, do not cut by reflex.' : 'Between 50 and 60 is the goal, not a side effect.', next: 'Never stop a beta blocker in one day unless there is shock or high-grade block.' }; }
  const s = pick(R, SIDE); return { kind, ...s, value: 0, lo: 0, hi: 1, unit: '', cuts: [] };
}

/* ───────── preserved EF plan ───────── */
export type PefDrug = 'sglt2' | 'finer' | 'incretin' | 'arni' | 'loop' | 'bp' | 'bb' | 'nitrate';
export const PEF_DRUGS: { id: PefDrug; name: string }[] = [
  { id: 'sglt2', name: 'SGLT2 inhibitor' }, { id: 'finer', name: 'Finerenone' }, { id: 'incretin', name: 'Semaglutide or tirzepatide' }, { id: 'arni', name: 'ARNI (or ARB)' },
  { id: 'loop', name: 'Loop diuretic' }, { id: 'bp', name: 'More pressure treatment' }, { id: 'bb', name: 'Beta blocker' }, { id: 'nitrate', name: 'Long-acting nitrate for symptoms' },
];
export interface Pef { age: number; sex: 'woman' | 'man'; ef: number; bmi: number; sbp: number; egfr: number; k: number; af: boolean; dm: boolean; wet: boolean; angina: boolean }
export function pefPerson(seed: number): Pef {
  const R = rng(seedOf(seed, 2)); const sbp = Math.round(between(R, 104, 164));
  return { age: Math.round(between(R, 56, 88)), sex: R() > 0.45 ? 'woman' : 'man', ef: Math.round(between(R, 42, 67)), bmi: Math.round(between(R, 22, 43)), sbp, egfr: Math.round(between(R, 18, 88)), k: round(between(R, 3.9, 5.3), 1), af: R() > 0.55, dm: R() > 0.55, wet: R() > 0.4, angina: R() > 0.75 };
}
export const finerDose = (egfr: number, k: number): [number, number] | null => (egfr < 25 || k > 5 ? null : egfr >= 60 ? [20, 40] : [10, 20]);
export function pefPlan(p: Pef): Record<PefDrug, { use: boolean; why: string }> {
  const f = finerDose(p.egfr, p.k); const arni = p.ef < 55 || (p.sex === 'woman' && p.ef < 60);
  return {
    sglt2: { use: p.egfr >= 20, why: p.egfr >= 20 ? '10 mg once a day, whatever the sugar. First drug for nearly everyone here.' : `eGFR ${p.egfr} is under the 20 at which the trials started.` },
    finer: { use: !!f, why: f ? `${f[0]} mg a day, then ${f[1]} mg after 4 weeks if potassium allows.` : p.egfr < 25 ? `eGFR ${p.egfr}: the label says do not start under 25.` : `Potassium ${p.k}: the label says do not start over 5.0. Fix it and look again.` },
    incretin: { use: p.bmi >= 30, why: p.bmi >= 30 ? `BMI ${p.bmi}: better quality of life and walking distance; tirzepatide also cut events.` : `BMI ${p.bmi}: the heart failure trials took only people at 30 or more.` },
    arni: { use: arni && p.sbp >= 110, why: !arni ? `EF ${p.ef}%: the pathway keeps an ARNI for women and for EF below 55 to 60%.` : p.sbp >= 110 ? `EF ${p.ef}%${p.sex === 'woman' ? ', woman' : ''}: reasonable add-on, best effect at the lower end.` : `EF would fit, but systolic ${p.sbp} leaves no room.` },
    loop: { use: p.wet, why: p.wet ? 'Swollen or breathless with a high venous pressure: lowest dose that dries, then review.' : 'No congestion today: no standing diuretic.' },
    bp: { use: p.sbp >= 130, why: p.sbp >= 130 ? `Systolic ${p.sbp}: goal 120 to 129.` : `Systolic ${p.sbp}: at or below goal.` },
    bb: { use: p.af || p.angina, why: p.af ? 'Only because atrial fibrillation needs rate control.' : p.angina ? 'Only because of angina.' : 'No reason to have one: it slows the pulse a stiff heart depends on.' },
    nitrate: { use: false, why: 'Class 3, no benefit, for symptoms of HFpEF.' },
  };
}
export const drivers = (p: Pef) => [
  { id: 'fat', name: 'Obesity', on: p.bmi >= 30 }, { id: 'bp', name: 'Pressure', on: p.sbp >= 130 }, { id: 'kid', name: 'Kidney', on: p.egfr < 60 }, { id: 'af', name: 'Atrium', on: p.af }, { id: 'dm', name: 'Diabetes', on: p.dm },
];

/* ───────── amyloid ───────── */
export const CLUES = [
  { id: 'wrist', name: 'Carpal tunnel surgery, both sides', w: 2 }, { id: 'biceps', name: 'Biceps tendon tore without a strong pull', w: 2 }, { id: 'spine', name: 'Lumbar spinal stenosis', w: 1 }, { id: 'nerve', name: 'Numb feet, dizzy on standing', w: 1 }, { id: 'bp', name: 'Old high pressure "cured itself"; ACE inhibitor not tolerated', w: 1 }, { id: 'block', name: 'Pacemaker or slow conduction', w: 1 },
] as const;
export type Clue = (typeof CLUES)[number]['id'];
/** Teaching rule: a wall of 12 mm or more plus any mismatch or clue outside the heart asks for tests. */
export function amyloid(wall: number, mv: number, clues: Clue[]) {
  const low = mv <= 0.5; const mismatch = wall >= 12 && low; const pts = CLUES.filter((c) => clues.includes(c.id)).reduce((a, c) => a + c.w, 0);
  const level: 'no' | 'look' | 'test' = wall >= 12 && (low || pts >= 1) ? 'test' : wall >= 12 || pts >= 3 ? 'look' : 'no';
  return { low, mismatch, pts, level };
}

/* ───────── devices ───────── */
export interface Dev { ef: number; qrs: number; shape: 'lbbb' | 'other'; nyha: 1 | 2 | 3 | 4; months: number; mi: number | null; woman: boolean; sinus: boolean; year: boolean }
export type Cls = '1' | '2a' | '2b' | '3';
/** CRT class for sinus rhythm and EF 35% or less, 2023 HRS/APHRS/LAHRS guideline. */
export function crt(d: Dev): { cls: Cls; why: string } {
  if (d.ef > 35) return { cls: '3', why: 'EF is over 35%. (A pacemaker that will pace more than 40% of beats is a separate reason at EF 36 to 50%.)' };
  if (d.qrs < 120) return { cls: '3', why: 'QRS under 120 ms: the two walls already move together.' };
  if (d.shape === 'lbbb') {
    if (d.nyha === 1) return d.qrs >= 150 && d.ef <= 30 ? { cls: '2b', why: 'Class I, LBBB 150 ms or more, EF 30% or less: may be considered.' } : { cls: '3', why: 'No symptoms and not wide enough for the class I exception.' };
    return d.qrs >= 150 ? { cls: '1', why: 'LBBB of 150 ms or more with symptoms: the group with the clearest gain.' } : { cls: d.woman ? '1' : '2a', why: d.woman ? 'LBBB 120 to 149 ms in a woman: smaller hearts gain at narrower widths.' : 'LBBB 120 to 149 ms: reasonable.' };
  }
  if (d.qrs >= 150) return d.nyha >= 3 ? { cls: '2a', why: 'Wide but not LBBB, class III to IV: reasonable.' } : d.nyha === 2 ? { cls: '2b', why: 'Wide but not LBBB, class II: weak evidence.' } : { cls: '3', why: 'No symptoms, not LBBB: no benefit.' };
  return d.nyha >= 3 ? { cls: '2b', why: 'Not LBBB, 120 to 149 ms, class III to IV: little to gain.' } : { cls: '3', why: 'Not LBBB and under 150 ms in class I to II: no benefit.' };
}
export function icd(d: Dev): { say: 'yes' | 'wait' | 'no'; why: string } {
  if (!d.year) return { say: 'no', why: 'Expected survival under 1 year: a shock box adds pain, not time.' };
  const fits = (d.ef <= 35 && (d.nyha === 2 || d.nyha === 3)) || (d.ef <= 30 && d.nyha === 1 && d.mi !== null);
  if (d.nyha === 4) return { say: 'no', why: 'Class IV that does not improve: only with CRT, a pump or a transplant plan.' };
  if (d.mi !== null && d.mi < 40 && (fits || d.ef <= 35)) return { say: 'wait', why: `Day ${d.mi} after the infarct: wait until day 40. Early implants did not save lives (DINAMIT).` };
  if (!fits) return { say: 'no', why: d.ef > 35 ? 'EF over 35%.' : 'This EF and class do not meet the rule.' };
  if (d.months < 3) return { say: 'wait', why: `${d.months} months on full treatment: give the drugs at least 3 months, then repeat the echo.` };
  return { say: 'yes', why: 'EF still low after at least 3 months of best tolerated drugs, symptoms, and more than a year to live.' };
}

/* ───────── when to call the advanced team ───────── */
export const HELP = [
  { l: 'I', name: 'Inotropes', what: 'needed an inotrope drip' }, { l: 'N', name: 'NYHA', what: 'class IIIb or IV, or peptides that stay high' }, { l: 'E', name: 'End organs', what: 'kidney or liver worse' }, { l: 'E', name: 'EF', what: 'EF very low: 35% or less in this version, 20% or less in others' }, { l: 'D', name: 'Defibrillator', what: 'the ICD had to shock' },
  { l: 'H', name: 'Hospital', what: 'more than one admission in 12 months' }, { l: 'E', name: 'Edema', what: 'swelling despite rising diuretic' }, { l: 'L', name: 'Low pressure', what: 'systolic 90 or less, fast pulse' }, { l: 'P', name: 'Prognostic drugs', what: 'pillars cut back for pressure or kidneys' },
] as const;
export interface Decline { on: (number | null)[]; first: number; third: number; stable: boolean }
/** Month (0 to 11) in which each marker lights up; EF is always low and does not count alone. */
export function decline(seed: number): Decline {
  const R = rng(seedOf(seed, 3)); const stable = R() < 0.25; const on: (number | null)[] = HELP.map(() => null); on[3] = 0;
  if (!stable) { const order = [8, 6, 7, 5, 1, 2, 4, 0]; let m = 1 + Math.floor(R() * 5); for (const i of order) { if (R() < 0.25) continue; if (m > 11) break; on[i] = m; m += 1 + Math.floor(R() * 3); } }
  const ms = on.filter((v, i): v is number => v !== null && i !== 3).sort((a, b) => a - b);
  return { on, first: ms[0] ?? 12, third: ms[2] ?? 12, stable: !ms.length };
}

/* ───────── the first 30 days ───────── */
export const TASKS = [
  { id: 'weigh', name: 'Scale at home, dry weight written down', best: 0, last: 0 }, { id: 'pills', name: 'One pill list, old boxes out', best: 0, last: 0 }, { id: 'call', name: 'Phone call', best: 3, last: 3 },
  { id: 'visit', name: 'Clinic visit', best: 7, last: 14 }, { id: 'labs', name: 'Potassium and creatinine', best: 7, last: 14 }, { id: 'step', name: 'Next step up of the pillars', best: 7, last: 14 }, { id: 'rehab', name: 'Cardiac rehabilitation starts', best: 14, last: 30 }, { id: 'echo', name: 'Repeat echo', best: 90, last: 120 },
] as const;
export type TaskId = (typeof TASKS)[number]['id'];
export type Plan30 = Record<TaskId, number | null>;
export const SLOTS = [0, 3, 7, 14, 30, 90];
export const EMPTY30: Plan30 = { weigh: null, pills: null, call: null, visit: null, labs: null, step: null, rehab: null, echo: null };
export const GOOD30: Plan30 = { weigh: 0, pills: 0, call: 3, visit: 7, labs: 7, step: 7, rehab: 14, echo: 90 };
export const taskOk = (id: TaskId, d: number | null) => { const t = TASKS.find((x) => x.id === id)!; return d !== null && d <= t.last && (id !== 'echo' || d >= 90); };
export const FAULTS = ['The old furosemide bottle and the new one: she takes neither, to be safe.', 'His son brings canned soup every day.', 'She takes ibuprofen for her knee.', 'The pharmacy did not stock the new tablets.', 'He halves the water pill because of the bus ride.'];
export interface Month { pts: [number, number][]; start: number; seen: number | null; how: string; home: boolean; fault: string; dry: number }
/** Weight by day after discharge. A trigger starts on a random day; the first contact that would notice it stops the climb. */
export function month30(seed: number, plan: Plan30): Month {
  const R = rng(seedOf(seed, 4)), N = normals(seedOf(seed, 9)); const start = 2 + Math.floor(R() * 13); const rate = between(R, 0.75, 1.15); const f = Math.floor(R() * FAULTS.length); const dry = Math.round(between(R, 138, 216));
  const drugFault = f === 0 || f === 3; const none = drugFault && taskOk('pills', plan.pills);
  let seen: number | null = null, how = '';
  const tell = (d: number, h: string) => { if (d >= start + 2 && (seen === null || d < seen)) { seen = d; how = h; } };
  if (plan.weigh !== null) tell(Math.max(plan.weigh, start + Math.ceil(3.2 / rate)), 'the home scale: 3 lb up, she called');
  if (plan.call !== null) tell(plan.call, 'the phone call'); if (plan.visit !== null) tell(plan.visit, 'the clinic visit'); if (plan.rehab !== null) tell(plan.rehab, 'the rehabilitation nurse');
  let w = 0, back = false; const pts: [number, number][] = [];
  for (let d = 0; d <= 30; d++) {
    if (!none && d >= start && !back) { if (seen !== null && d >= seen) w = Math.max(0, w - 1.3); else w += rate; }
    if (w >= 11) back = true;
    pts.push([d, round(dry + w + (back ? 0 : 0.35 * N()), 1)]);
    if (back) break;
  }
  return { pts, start: none ? 31 : start, seen: none ? null : seen, how: none ? 'nothing to find: the pill list was cleared on day 0' : how, home: !back, fault: FAULTS[f], dry };
}

/* ───────── what tipped it over ───────── */
export type Trig = 'pills' | 'salt' | 'nsaid' | 'infection' | 'rhythm' | 'ischemia' | 'pressure' | 'kidney';
export type Ask = 'story' | 'box' | 'kitchen' | 'exam' | 'ecg' | 'labs';
export const TRIGS: { id: Trig; name: string }[] = [
  { id: 'pills', name: 'Missed or changed pills' }, { id: 'salt', name: 'Salt load' }, { id: 'nsaid', name: 'A drug that holds salt' }, { id: 'infection', name: 'Infection' }, { id: 'rhythm', name: 'New rhythm' }, { id: 'ischemia', name: 'Ischemia' }, { id: 'pressure', name: 'High pressure' }, { id: 'kidney', name: 'Kidney or blood count' },
];
export const ASKS: { id: Ask; name: string }[] = [{ id: 'story', name: 'What changed?' }, { id: 'box', name: 'Open the pill box' }, { id: 'kitchen', name: 'Food and shop pills' }, { id: 'exam', name: 'Exam and vitals' }, { id: 'ecg', name: 'ECG' }, { id: 'labs', name: 'Blood tests' }];
const CLEAN: Record<Ask, string[]> = {
  story: ['More breathless over a week, two pillows instead of one.', 'Shoes tight since Sunday, sleeps in the chair.'], box: ['Weekly box: every slot of the past week is empty, as it should be.', 'Refills picked up on time.'], kitchen: ['Cooks at home, no salt substitute, only acetaminophen.', 'Same meals as always. No shop medicines.'],
  exam: ['98.4 °F, BP 118/70, pulse 78 and regular, crackles at both bases.', '98.1 °F, BP 112/68, pulse 74 and regular, ankle edema.'], ecg: ['Sinus rhythm, same as last year.', 'Sinus rhythm, no new change.'], labs: ['Creatinine and hemoglobin as before, troponin not raised.', 'Kidney numbers steady, hemoglobin 13.1, troponin flat.'],
};
const TELL: Record<Trig, Partial<Record<Ask, string>>> = {
  pills: { box: 'Four days of furosemide are still in the box. The refill cost $60.', story: 'Breathless for 4 days, passes much less urine than usual.' },
  salt: { kitchen: 'A family weekend: ham, pickles, canned soup, chips.', story: 'Up 6 lb since the weekend at her sister\'s.' },
  nsaid: { kitchen: 'Naproxen from the shop twice a day for 10 days: a sore shoulder.', labs: 'Creatinine up 25%, potassium 5.3.' },
  infection: { exam: '101.6 °F, breaths 26, crackles on the right only.', story: 'Cough and chills for 3 days, a grandchild had influenza.' },
  rhythm: { exam: '98.2 °F, BP 108/70, pulse 126 and irregular.', ecg: 'Atrial fibrillation, 128 a minute. Sinus rhythm last month.' },
  ischemia: { ecg: 'New ST depression in V4 to V6.', labs: 'Troponin raised and rising. Kidney numbers steady.', story: 'Tight chest on the stairs for 2 days, then breathless at night.' },
  pressure: { exam: '98.3 °F, BP 196/108, pulse 92, crackles to mid-chest.', box: 'Amlodipine and valsartan ran out two weeks ago; furosemide taken every day.' },
  kidney: { labs: 'Hemoglobin 7.9 (was 11.8), ferritin 9. Creatinine steady.', story: 'Black stools for 2 weeks, tired, then swollen.' },
};
export interface Flare { who: string; right: Trig; says: Record<Ask, string>; best: Ask[] }
export function flare(seed: number): Flare {
  const R = rng(seedOf(seed, 5)); const right = TRIGS[Math.floor(R() * TRIGS.length) % TRIGS.length].id; const age = Math.round(between(R, 17, 86));
  const who = `${pick(R, ['Ana', 'Dwight', 'Mei', 'Samir', 'Grace', 'Luis', 'Ruth', 'Tariq'])}, ${age}, EF ${Math.round(between(R, 22, 58))}%, ${Math.round(between(R, 5, 12))} lb up in a week`;
  const says = Object.fromEntries(ASKS.map((a) => [a.id, TELL[right][a.id] ?? pick(R, CLEAN[a.id])])) as Record<Ask, string>;
  return { who, right, says, best: ASKS.map((a) => a.id).filter((a) => TELL[right][a]) };
}

/* ───────── children ───────── */
export type Sweat = 'none' | 'mild' | 'marked' | 'rest';
export interface Baby { feed: number; breaths: number; sweat: Sweat; growing: boolean; atRest: boolean }
/** Modified Ross class for infants. */
export function ross(b: Baby): { cls: 1 | 2 | 3 | 4; why: string } {
  if (b.atRest || b.sweat === 'rest') return { cls: 4, why: 'Signs at rest: fast breathing, retractions, grunting or sweating without any effort.' };
  if (b.sweat === 'marked' || b.breaths > 70 || (b.feed > 40 && !b.growing)) return { cls: 3, why: 'Marked fast breathing or sweating at the feed, or long feeds with poor growth.' };
  if (b.sweat === 'mild' || b.breaths > 50 || b.feed > 40 || !b.growing) return { cls: 2, why: 'Mild fast breathing or sweating with feeds, growth still holding or only just slowing.' };
  return { cls: 1, why: 'No symptoms.' };
}
export interface KidDrug { id: string; name: string; hue: number; often: string; unit: string; from: number; src: string; note: string; dose: (kg: number, mo: number) => { start: number; goal: number; cap: number; label: string } | null }
const per = (kg: number, a: number, b: number, capA: number, cap: number, label: string) => ({ start: Math.min(capA, a * kg), goal: Math.min(cap, b * kg), cap, label });
export const KID: KidDrug[] = [
  { id: 'arni', name: 'Sacubitril/valsartan', hue: 212, often: 'twice a day', unit: 'mg', from: 12, src: 'fb-entresto', note: 'FDA label, 1 year and older. The mg count both drugs together. 36 hours after the last ACE inhibitor dose. Half the start dose if new to these drugs or on a low dose.', dose: (kg) => (kg < 40 ? per(kg, 1.6, 3.1, 64, 124, '1.6, then 2.3, then 3.1 mg/kg') : kg < 50 ? { start: 50, goal: 150, cap: 150, label: '24/26, then 49/51, then 72/78 mg' } : { start: 100, goal: 200, cap: 200, label: '49/51, then 72/78, then 97/103 mg' }) },
  { id: 'enal', name: 'Enalapril', hue: 200, often: 'twice a day', unit: 'mg', from: 0, src: 'fb-kidrev', note: 'Network dose for children under 50 kg. Check creatinine and potassium within 1 to 2 weeks; newborns are the most sensitive.', dose: (kg) => per(kg, 0.05, 0.2, 2.5, 10, '0.05 to 0.1, up to 0.2 mg/kg') },
  { id: 'capt', name: 'Captopril', hue: 190, often: 'three times a day', unit: 'mg', from: 0, src: 'fb-kidrev', note: 'Short acting, so often first in small infants in hospital.', dose: (kg) => per(kg, 0.33, 1, 6.25, 50, '0.33, up to 1 mg/kg') },
  { id: 'carv', name: 'Carvedilol', hue: 275, often: 'twice a day', unit: 'mg', from: 0, src: 'fb-kidrev', note: 'Start only when dry. The child trial (0.2 or 0.4 mg/kg, max 25 mg) showed no clear gain, and a trend to harm when the main ventricle is a right one.', dose: (kg) => per(kg, 0.05, 0.5, 3.125, 25, '0.05, doubled every 2 weeks, up to 0.5 mg/kg') },
  { id: 'spiro', name: 'Spironolactone', hue: 35, often: 'once a day', unit: 'mg', from: 0, src: 'fb-kidrev', note: 'Potassium and creatinine at 1 to 2 weeks. Capped here at the adult 25 and 50 mg.', dose: (kg) => per(kg, 0.5, 1, 25, 50, '0.5 to 1 mg/kg') },
  { id: 'ivab', name: 'Ivabradine', hue: 340, often: 'twice a day', unit: 'mg', from: 6, src: 'fb-corlanor', note: 'FDA label: dilated cardiomyopathy, 6 months and older, sinus rhythm, fast pulse. Aim: pulse 20% lower.', dose: (kg, mo) => (kg >= 40 ? { start: 2.5, goal: 7.5, cap: 7.5, label: '2.5 mg, up to 7.5 mg' } : per(kg, 0.05, mo < 12 ? 0.2 : 0.3, 7.5, 7.5, `0.05, up to ${mo < 12 ? '0.2' : '0.3'} mg/kg`)) },
  { id: 'dapa', name: 'Dapagliflozin', hue: 158, often: 'once a day', unit: 'mg', from: 0, src: 'fb-kidrev', note: 'Not labeled for heart failure in children. Small studies only. Hold when not eating or vomiting: ketoacidosis with a normal sugar.', dose: (kg) => per(kg, 0.1, 0.2, 10, 10, '0.1 to 0.2 mg/kg') },
  { id: 'furo', name: 'Furosemide', hue: 215, often: 'once or twice a day', unit: 'mg', from: 0, src: 'fb-kidstate', note: 'For fluid only, no effect on survival. Total up to 6 mg/kg a day. The first dose is capped here at the usual adult 40 mg.', dose: (kg) => per(kg, 1, 1, 40, 40, '1 mg/kg') },
  { id: 'digo', name: 'Digoxin', hue: 12, often: 'twice a day', unit: 'mcg', from: 1, src: 'fb-kidstate', note: 'Low dose, no loading, level 0.5 to 0.9 ng/mL, less with weak kidneys. Specialist drug: 10-fold mistakes happen with the 50 mcg/mL liquid.', dose: (kg) => per(kg, 3, 5, 125, 125, '3 to 5 mcg/kg') },
];
export type Kind = 'shunt' | 'block' | 'muscle' | 'rhythm' | 'load';
export interface Cause { id: string; name: string; kind: Kind; from: number; to: number; clue: string }
/** Ages in days. */
export const CAUSES: Cause[] = [
  { id: 'asph', name: 'Low oxygen at birth, sepsis, low sugar', kind: 'muscle', from: 0, to: 7, clue: 'Hard delivery or fever; weak pulses in all limbs' }, { id: 'left', name: 'Duct-dependent left side (hypoplastic left heart, critical stenosis)', kind: 'block', from: 0, to: 30, clue: 'Gray and mottled as the duct closes, days 2 to 14' }, { id: 'coarc', name: 'Coarctation of the aorta', kind: 'block', from: 2, to: 90, clue: 'Weak femoral pulses, arm pressure above leg pressure' }, { id: 'svt', name: 'Fast rhythm for hours', kind: 'rhythm', from: 0, to: 540, clue: 'Pulse over 220 that never varies' }, { id: 'chb', name: 'Complete heart block', kind: 'rhythm', from: 0, to: 60, clue: 'Pulse 50 in a newborn; mother with anti-Ro antibodies' }, { id: 'pda', name: 'Open duct in a preterm baby', kind: 'shunt', from: 3, to: 120, clue: 'Bounding pulses, cannot come off the ventilator' }, { id: 'vsd', name: 'Large ventricular septal defect, AV canal', kind: 'shunt', from: 28, to: 365, clue: 'Well at birth, sweats at feeds from 6 to 8 weeks' }, { id: 'alcapa', name: 'Left coronary from the lung artery', kind: 'muscle', from: 45, to: 365, clue: 'Pale crying spells at feeds, Q waves in I and aVL' }, { id: 'met', name: 'Metabolic (Pompe disease)', kind: 'muscle', from: 30, to: 540, clue: 'Floppy, large tongue, very thick heart walls' }, { id: 'dcm', name: 'Dilated cardiomyopathy', kind: 'muscle', from: 60, to: 6570, clue: 'Big weak heart, relatives with heart failure or early sudden death' }, { id: 'myo', name: 'Myocarditis', kind: 'muscle', from: 14, to: 6570, clue: 'Virus a week ago, belly pain, pulse out of proportion to fever' }, { id: 'rhd', name: 'Rheumatic heart disease', kind: 'load', from: 1460, to: 6570, clue: 'Sore throat weeks ago, joints, new blowing murmur' }, { id: 'bp', name: 'Severe hypertension (kidney)', kind: 'load', from: 730, to: 6570, clue: 'Dark urine, puffy face, pressure far above the 95th percentile' }, { id: 'chemo', name: 'After anthracycline or chest radiation', kind: 'muscle', from: 730, to: 6570, clue: 'Cancer treated months to decades ago' }, { id: 'anemia', name: 'Severe anemia, iron overload', kind: 'load', from: 180, to: 6570, clue: 'Pale, flow murmur, many transfusions' }, { id: 'late', name: 'Repaired heart, single ventricle', kind: 'block', from: 365, to: 6570, clue: 'Old scar on the chest, tired sooner each year' },
];
export const causesAt = (day: number) => CAUSES.filter((c) => day >= c.from && day <= c.to);
export const dayText = (d: number) => (d < 14 ? `${Math.round(d)} day${Math.round(d) === 1 ? '' : 's'}` : d < 60 ? `${Math.round(d / 7)} weeks` : d < 730 ? `${Math.round(d / 30.4)} months` : `${Math.round(d / 365)} years`);
export function childCase(seed: number) {
  const R = rng(seedOf(seed, 6)); const c = CAUSES[Math.floor(R() * CAUSES.length) % CAUSES.length]; const u = between(R, 0.2, 0.7); const day = Math.exp(Math.log(c.from + 1) + u * (Math.log(c.to + 1) - Math.log(c.from + 1))) - 1;
  const others = CAUSES.filter((x) => x.id !== c.id && x.kind !== c.kind); const three: Cause[] = []; while (three.length < 3 && others.length) three.push(others.splice(Math.floor(R() * others.length), 1)[0]);
  const at = Math.floor(R() * 4); const options = [...three]; options.splice(at, 0, c); return { cause: c, day, options };
}

const base: Dev = { ef: 30, qrs: 160, shape: 'lbbb', nyha: 2, months: 4, mi: null, woman: false, sinus: true, year: true };
const CLS = { '1': 1, '2a': 2, '2b': 3, '3': 4 } as const; const KEEP = { keep: 0, cut: 1, stop: 2 } as const;
export const TESTS: SelfTest[] = [
  ['pillar product 0.84 x 0.66 x 0.70 x 0.87', product(['ras', 'bb', 'mra', 'sglt2']), 0.3376, 0.0005],
  ['hazard ratio 0.5 on 360 per 1,000 leaves 200', withHr(360, 0.5), 200, 0.01],
  ['washout left 24 h after an ACE inhibitor', washoutLeft(24), 12, 0],
  ['potassium 5.5 keeps the MRA', KEEP[kCall(5.5)], 0, 0], ['potassium 5.6 cuts it', KEEP[kCall(5.6)], 1, 0], ['potassium 6.1 stops it', KEEP[kCall(6.1)], 2, 0],
  ['CRT: LBBB 160 ms class II is class 1', CLS[crt(base).cls], 1, 0], ['CRT: other shape 160 ms class II is 2b', CLS[crt({ ...base, shape: 'other' }).cls], 3, 0], ['CRT: LBBB 130 ms man is 2a', CLS[crt({ ...base, qrs: 130 }).cls], 2, 0], ['CRT: 110 ms is no', CLS[crt({ ...base, qrs: 110 }).cls], 4, 0],
  ['ICD waits at 2 months of drugs', icd({ ...base, months: 2 }).say === 'wait' ? 1 : 0, 1, 0], ['ICD waits at day 20 after MI', icd({ ...base, mi: 20 }).say === 'wait' ? 1 : 0, 1, 0],
  ['sacubitril/valsartan goal at 20 kg', KID[0].dose(20, 72)!.goal, 62, 0.001], ['carvedilol start at 10 kg', KID[3].dose(10, 14)!.start, 0.5, 0.001], ['ivabradine cap for an infant of 8 kg', KID[5].dose(8, 8)!.goal, 1.6, 0.001],
  ['finerenone start at eGFR 45', finerDose(45, 4.5)![0], 10, 0], ['Ross: long feeds and no growth is III', ross({ feed: 50, breaths: 45, sweat: 'none', growing: false, atRest: false }).cls, 3, 0], ['carvedilol target at 80 kg is 25 mg', LADDERS[3].doses[targetIndex(LADDERS[3], 80)], 25, 0],
];
