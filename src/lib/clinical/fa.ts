import { rng } from '../skin';
import type { SelfTest } from './types';

// Heart failure: types, mechanism, congestion. Pure math, no React.

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
export const round = (v: number, d = 0) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : 0);

/* ---------- 1. ejection fraction and the EF groups ---------- */

/** Ejection fraction in percent from end-diastolic and end-systolic volume in mL. */
export const efOf = (edv: number, esv: number) => (edv > 0 ? clamp(((edv - esv) / edv) * 100, 0, 100) : 0);
export const svOf = (edv: number, esv: number) => Math.max(0, edv - esv);
/** Cardiac output in L/min. */
export const coOf = (sv: number, hr: number) => (sv * hr) / 1000;

export type EfGroup = 'reduced' | 'mild' | 'preserved';
/** US 2022 groups: 40 or less, 41 to 49, 50 or more. */
export const efGroup = (ef: number): EfGroup => (ef <= 40 ? 'reduced' : ef < 50 ? 'mild' : 'preserved');
export const EF_GROUP_NAME: Record<EfGroup, string> = { reduced: 'Reduced, 40% or less', mild: 'Mildly reduced, 41 to 49%', preserved: 'Preserved, 50% or more' };
/** ESC 2026 dropped the middle group: reduced is anything under 50%. */
export const efGroupEsc = (ef: number) => (ef < 50 ? 'Reduced (under 50%)' : 'Preserved (50% or more)');
/** Improved: was 40 or less, has risen at least 10 points and is now over 40. */
export const improved = (was: number, now: number) => was <= 40 && now > 40 && now - was >= 10;
/** Lower limit of normal EF (second universal definition 2026). */
export const normalEf = (sex: 'f' | 'm') => (sex === 'f' ? 53 : 52);

/* ---------- 2. H2FPEF ---------- */

export interface H2In { bmi: number; drugs: number; af: boolean; pasp: number; age: number; ee: number }
export const h2Parts = (i: H2In) => [
  { key: 'H heavy', label: `BMI ${round(i.bmi, 1)} kg/m2`, points: i.bmi > 30 ? 2 : 0, max: 2, met: i.bmi > 30 },
  { key: 'H hypertensive', label: `${i.drugs} blood pressure drug${i.drugs === 1 ? '' : 's'}`, points: i.drugs >= 2 ? 1 : 0, max: 1, met: i.drugs >= 2 },
  { key: 'F fibrillation', label: i.af ? 'Atrial fibrillation' : 'Sinus rhythm', points: i.af ? 3 : 0, max: 3, met: i.af },
  { key: 'P pulmonary pressure', label: `Lung artery pressure ${round(i.pasp)} mmHg`, points: i.pasp > 35 ? 1 : 0, max: 1, met: i.pasp > 35 },
  { key: 'E elder', label: `Age ${round(i.age)} years`, points: i.age > 60 ? 1 : 0, max: 1, met: i.age > 60 },
  { key: "F filling pressure", label: `E/e' ${round(i.ee, 1)}`, points: i.ee > 9 ? 1 : 0, max: 1, met: i.ee > 9 },
];
export const h2fpef = (i: H2In) => h2Parts(i).reduce((a, p) => a + p.points, 0);
/** Odds of HFpEF relative to a score of 0: each point about doubles them (odds ratio 1.98). */
export const h2Odds = (score: number) => 1.98 ** clamp(score, 0, 9);
export const h2Band = (s: number) => (s <= 1 ? 'rule out' : s <= 5 ? 'in between' : 'rule in');
export const h2Text = (s: number) =>
  s <= 1 ? 'Low chance (under 25% in the first cohort). Look for another cause of the breathlessness.'
    : s <= 5 ? 'In between. The next step is a stress echo or filling pressures at catheter.'
      : 'High chance (over 90%). Treat as HFpEF and look for mimics such as amyloid.';

/* ---------- 3. natriuretic peptides ---------- */

/** Clinic rule-in threshold for NT-proBNP in pg/mL by age (HFA 2023: 125, 250, 500). */
export const ntClinic = (age: number) => (age < 50 ? 125 : age < 75 ? 250 : 500);
/** Emergency rule-in threshold by age (450, 900, 1800). */
export const ntAcute = (age: number) => (age < 50 ? 450 : age <= 75 ? 900 : 1800);
export const NT_RULE_OUT_ACUTE = 300;
export const NT_RULE_OUT_CLINIC = 125;
/** Obesity lowers the threshold: by 25, 30 and 40% from BMI 30, 35 and 40. */
export const obesityCut = (bmi: number) => (bmi >= 40 ? 0.6 : bmi >= 35 ? 0.7 : bmi >= 30 ? 0.75 : 1);
export interface NtIn { age: number; bmi: number; af: boolean; egfr: number; setting: 'clinic' | 'acute'; value: number }
export function ntRead(i: NtIn) {
  const base = i.setting === 'clinic' ? ntClinic(i.age) : ntAcute(i.age);
  const cut = Math.round(base * obesityCut(i.bmi));
  const ruleOut = i.setting === 'clinic' ? NT_RULE_OUT_CLINIC : NT_RULE_OUT_ACUTE;
  const verdict: 'out' | 'in' | 'grey' = i.value < ruleOut ? 'out' : i.value >= cut ? 'in' : 'grey';
  const pulls: string[] = [];
  if (i.bmi >= 30) pulls.push(`A BMI of ${round(i.bmi, 1)} pushes the level down, so the threshold drops by ${Math.round((1 - obesityCut(i.bmi)) * 100)}% to ${cut}.`);
  if (i.af) pulls.push('Atrial fibrillation raises the level on its own, so a value just over the line means less.');
  if (i.egfr < 60) pulls.push(`An eGFR of ${round(i.egfr)} raises the level: the kidney clears less of it.`);
  if (i.age >= 75) pulls.push('Age alone lifts the level, which is why the threshold rises with each age band.');
  return { base, cut, ruleOut, verdict, pulls };
}

/* ---------- 4. stages and class ---------- */

export type Stage = 'A' | 'B' | 'C' | 'D';
export const STAGE_NAME: Record<Stage, string> = { A: 'A, at risk', B: 'B, pre-heart-failure', C: 'C, heart failure', D: 'D, advanced' };
export interface StageIn { structure: boolean; peptide: boolean; everSymptoms: boolean; restSymptoms: boolean; recurrentAdmissions: boolean }
export function stageOf(i: StageIn): Stage {
  if (i.restSymptoms || i.recurrentAdmissions) return 'D';
  if (i.everSymptoms) return 'C';
  if (i.structure || i.peptide) return 'B';
  return 'A';
}
/** NYHA class from what the person can do. */
export const nyhaOf = (limit: 'none' | 'ordinary' | 'less' | 'rest') => (limit === 'none' ? 1 : limit === 'ordinary' ? 2 : limit === 'less' ? 3 : 4);
export const NYHA_TEXT = ['', 'I, no limit from symptoms', 'II, ordinary activity brings symptoms', 'III, less than ordinary activity brings symptoms', 'IV, symptoms at rest'];

/* ---------- 5. the pressure-volume loop ---------- */

export interface PvIn {
  /** filling pressure in mmHg (preload) */ pre: number;
  /** arterial elastance in mmHg/mL (afterload) */ ea: number;
  /** end-systolic elastance in mmHg/mL (contractility) */ ees: number;
  /** stiffness constant of the filling curve, per mL */ beta: number;
  v0?: number; v00?: number;
}
export const PV_PRESET: Record<'healthy' | 'hfref' | 'hfpef', PvIn> = {
  healthy: { pre: 8, ea: 1.5, ees: 2.8, beta: 0.018 },
  hfref: { pre: 22, ea: 2.2, ees: 0.6, beta: 0.014 },
  hfpef: { pre: 24, ea: 2.4, ees: 4.5, beta: 0.04, v00: 15 },
};
const A_ED = 1.2; // scale of the filling curve in mmHg
/** Filling pressure at a volume, from the exponential filling curve. */
export const edp = (v: number, beta: number, v00 = 10) => A_ED * (Math.exp(Math.max(0, beta * (v - v00))) - 1);
/** Volume reached at a filling pressure (the inverse of edp). */
export const edvAt = (p: number, beta: number, v00 = 10) => v00 + Math.log(Math.max(0, p) / A_ED + 1) / Math.max(1e-4, beta);

export interface PvOut { edv: number; esv: number; sv: number; ef: number; pes: number; edPress: number; loop: [number, number][]; work: number }
/** One beat as a closed loop. A teaching model: elastance for the ventricle, one number for the arteries. */
export function pvLoop(i: PvIn): PvOut {
  const v0 = i.v0 ?? 10, v00 = i.v00 ?? 10;
  const beta = clamp(i.beta, 0.004, 0.09), ees = clamp(i.ees, 0.2, 6), ea = clamp(i.ea, 0.4, 6);
  const edv = clamp(edvAt(clamp(i.pre, 2, 40), beta, v00), v00 + 2, 400);
  const esvRaw = (ees * v0 + ea * edv) / (ees + ea);
  const esv = clamp(esvRaw, Math.min(v0 + 1, edv - 1), edv - 1);
  const sv = edv - esv;
  const pes = clamp(ea * sv, 1, 300);
  const pEd = edp(edv, beta, v00);
  const pDia = Math.max(pEd + 2, pes * 0.78); // the aortic valve opens here
  const pk = (f: number) => pDia + (pes - pDia) * f;
  const loop: [number, number][] = [];
  for (let s = 0; s <= 10; s++) { const v = esv + ((edv - esv) * s) / 10; loop.push([v, edp(v, beta, v00)]); } // filling
  for (let s = 1; s <= 4; s++) loop.push([edv, pEd + ((pDia - pEd) * s) / 4]); // squeeze with the valves shut
  for (let s = 1; s <= 12; s++) { const f = s / 12; const v = edv - (edv - esv) * f; loop.push([v, pk(Math.sin(f * Math.PI) * 0.3 + f * 0.7)]); } // ejection
  for (let s = 1; s <= 4; s++) loop.push([esv, pes - ((pes - edp(esv, beta, v00)) * s) / 4]); // relaxation
  let work = 0;
  for (let n = 0; n < loop.length; n++) { const [x1, y1] = loop[n]; const [x2, y2] = loop[(n + 1) % loop.length]; work += (x1 * y2 - x2 * y1) / 2; }
  return { edv: round(edv, 1), esv: round(esv, 1), sv: round(sv, 1), ef: round(efOf(edv, esv)), pes: round(pes), edPress: round(pEd, 1), loop, work: Math.abs(work) };
}
/** What a drug class does to the three knobs of the loop. */
export const PV_DRUG: Record<string, { label: string; pre: number; ea: number; ees: number; why: string }> = {
  none: { label: 'No drug', pre: 1, ea: 1, ees: 1, why: 'The untreated loop.' },
  loop: { label: 'Loop diuretic', pre: 0.6, ea: 1, ees: 1, why: 'Takes salt and water out, so the filling pressure falls and the loop slides left. Stroke volume barely moves in a dilated ventricle and falls in a stiff one.' },
  vasod: { label: 'Vasodilator or ARNI', pre: 0.85, ea: 0.7, ees: 1, why: 'Lowers the load the ventricle ejects against. On a shallow end-systolic line stroke volume rises a lot; on a steep one the pressure falls instead.' },
  beta: { label: 'Beta-blocker, months later', pre: 0.9, ea: 1.02, ees: 1.5, why: 'Slows the heart now, and over months the ventricle shrinks and the end-systolic line steepens.' },
  ino: { label: 'Inotrope', pre: 0.9, ea: 0.9, ees: 1.9, why: 'Steepens the end-systolic line at once. Stroke volume rises and so does the oxygen the muscle burns.' },
};

/* ---------- 6. Frank-Starling ---------- */

/** Stroke volume against filling pressure for a given contractility, as a teaching curve. */
export const starling = (pre: number, contract: number) => {
  const p = clamp(pre, 0, 32);
  return round(contract * 95 * (1 - Math.exp(-p / 7)) - 0.45 * contract * Math.max(0, p - 20), 1);
};
export const starlingCurve = (contract: number): [number, number][] => Array.from({ length: 33 }, (_, p) => [p, Math.max(0, starling(p, contract))]);

/* ---------- 7. congestion: profiles, neck veins, water ---------- */

export type Profile = 'A' | 'B' | 'C' | 'L';
export const PROFILE_NAME: Record<Profile, string> = { A: 'A, dry and warm', B: 'B, wet and warm', C: 'C, wet and cold', L: 'L, dry and cold' };
/** How many of the 452 admissions sat in each profile (Nohria 2003). */
export const PROFILE_N: Record<Profile, number> = { A: 123, B: 222, C: 91, L: 16 };
export const profileOf = (wet: boolean, cold: boolean): Profile => (wet ? (cold ? 'C' : 'B') : cold ? 'L' : 'A');
export const PROFILE_MOVE: Record<Profile, string> = {
  A: 'Nothing to take off. Check that the drug classes are at the doses the trials used and look for another reason for the symptoms.',
  B: 'Take water off: a loop diuretic by vein at one to two times the home dose, then read the urine sodium at 2 hours.',
  C: 'Still take water off, but watch pressure and perfusion while you do it, and call the team that handles low output (Cardio Master covers the drips).',
  L: 'Rare. Before adding anything, ask whether the diuretic has been pushed too far, and check for too much beta-blocker or too slow a rate.',
};

/** Neck veins: the top of the column so many cm above the sternal angle, in cm of water and in mmHg. */
export const jvpWater = (aboveAngle: number, angleToAtrium = 5) => round(aboveAngle + angleToAtrium, 1);
export const jvpMmHg = (aboveAngle: number, angleToAtrium = 5) => round((aboveAngle + angleToAtrium) / 1.36, 1);
/** Where an atrial pressure puts the top of the column, in cm above the sternal angle. */
export const meniscusAt = (mmHg: number, angleToAtrium = 5) => round(mmHg * 1.36 - angleToAtrium, 1);
/** The gap from the sternal angle down to the atrium grows as the bed is raised. */
export const angleOffset = (deg: number) => round(deg >= 45 ? 9.7 : deg >= 30 ? 8 : 5 + (clamp(deg, 0, 30) / 30) * 3, 1);

/* ---------- 8. loop diuretics ---------- */

export type Loop = 'furosemide' | 'torsemide' | 'bumetanide';
/** Equal doses in mg: 40 furosemide = 20 torsemide = 1 bumetanide. */
export const LOOP_EQ: Record<Loop, number> = { furosemide: 40, torsemide: 20, bumetanide: 1 };
export const toFurosemide = (drug: Loop, dose: number) => round((dose * 40) / LOOP_EQ[drug], 2);
export const fromFurosemide = (drug: Loop, furoDose: number) => round((furoDose * LOOP_EQ[drug]) / 40, 2);
/** Mouth to vein: only furosemide is halved, the other two keep the same number. */
export const ivOf = (drug: Loop, oralDose: number) => (drug === 'furosemide' ? round(oralDose / 2, 1) : oralDose);
export const LOOP_HALF: Record<Loop, number> = { furosemide: 2.7, torsemide: 6, bumetanide: 1.3 };
export const LOOP_BIOAV: Record<Loop, [number, number]> = { furosemide: [10, 100], torsemide: [68, 100], bumetanide: [80, 100] };

export interface DiurIn { dose: number; drug: Loop; route: 'po' | 'iv'; egfr: number; gut: boolean }
/** Sodium out after one dose: nothing below the threshold, a steep middle, a ceiling above it. */
export function natriuresis(i: DiurIn) {
  const furo = toFurosemide(i.drug, i.dose) * (i.route === 'iv' ? 2 : 1); // by vein, half the number does the same work
  const egfr = clamp(i.egfr, 5, 120);
  const shift = egfr >= 90 ? 1 : 90 / egfr; // less kidney, the curve slides right
  const gut = i.route === 'po' && i.gut ? 1.6 : 1; // a swollen gut wall blunts the peak
  const thresh = 20 * shift * gut;
  const ceilingDose = 80 * shift * gut;
  const maxNa = 180 * Math.min(1, egfr / 60) ** 0.5; // mmol in the hours after one dose
  const x = Math.max(0, furo - thresh) / Math.max(1e-6, ceilingDose - thresh);
  const na = round(maxNa * (1 - Math.exp(-2.2 * x)), 1);
  const urineNa = round(clamp(20 + na * 0.55, 10, 130)); // spot sodium at 2 hours, mmol/L
  return { furo: round(furo, 1), thresh: round(thresh), ceilingDose: round(ceilingDose), na, urineNa, maxNa: round(maxNa), over: furo > ceilingDose * 1.5 };
}
export const diurCurve = (i: Omit<DiurIn, 'dose'>, maxDose = 320): [number, number][] =>
  Array.from({ length: 41 }, (_, k) => { const d = (maxDose * k) / 40; return [d, natriuresis({ ...i, dose: d }).na]; });

/* ---------- 9. daily weights ---------- */

export interface WeightIn { seed: number; days: number; dryKg: number; gainKgPerWeek: number; scaleSd?: number }
/** A home scale: a true trend plus the noise of clothes, scale and time of day. */
export function weightLog(i: WeightIn): [number, number][] {
  const R = rng(i.seed);
  const sd = i.scaleSd ?? 0.35;
  return Array.from({ length: Math.max(2, Math.round(i.days)) }, (_, d) => {
    const n = (R() + R() + R() + R() - 2) * sd; // near-normal noise
    return [d, round(i.dryKg + (i.gainKgPerWeek * d) / 7 + n, 1)] as [number, number];
  });
}
export const KG_PER_LB = 0.4536;
/** The home rule: more than 2 to 3 lb in a day or 5 lb in a week means call. */
export function weightCall(pts: [number, number][]) {
  if (pts.length < 2) return { day: 0, week: 0, call: false, why: 'Not enough readings yet.' };
  const last = pts[pts.length - 1][1];
  const day = round(last - pts[pts.length - 2][1], 1);
  const back = pts[Math.max(0, pts.length - 8)][1];
  const week = round(last - back, 1);
  const call = day / KG_PER_LB > 3 || week / KG_PER_LB >= 5;
  return {
    day, week, call,
    why: call
      ? `Up ${round(day / KG_PER_LB, 1)} lb since yesterday and ${round(week / KG_PER_LB, 1)} lb over the week: that crosses the rule, so this is a call, not a wait.`
      : `Up ${round(day / KG_PER_LB, 1)} lb since yesterday and ${round(week / KG_PER_LB, 1)} lb over the week: inside what one scale and one pair of shoes can explain.`,
  };
}
/** Odds of being admitted with heart failure for a 7-day gain in pounds (Chaudhry 2007). */
export const weightOdds = (lbWeek: number) => (lbWeek <= 2 ? 1 : lbWeek <= 5 ? 2.77 : lbWeek <= 10 ? 4.46 : 7.65);

/* ---------- 10. generated patients ---------- */

export interface Gen { name: string; age: number; sex: 'f' | 'm'; edv: number; esv: number; wall: number; ee: number; bmi: number; af: boolean; pasp: number; drugs: number; story: string }
const NAMES: [string, 'f' | 'm'][] = [['Maya', 'f'], ['Darnell', 'm'], ['Rosa', 'f'], ['Henry', 'm'], ['Amara', 'f'], ['Tomas', 'm'], ['Ingrid', 'f'], ['Wei', 'm'], ['Priya', 'f'], ['Samir', 'm'], ['Jolene', 'f'], ['Abel', 'm']];
/** An endless series of hearts for the EF and type tools. */
export function genHeart(seed: number): Gen {
  const R = rng(seed);
  const [name, sex] = NAMES[Math.floor(R() * NAMES.length)];
  const kind = R();
  const age = Math.round(38 + R() * 48);
  if (kind < 0.42) { // dilated, thin walls
    const edv = Math.round(170 + R() * 130); const ef = 15 + R() * 24;
    return { name, age, sex, edv, esv: Math.round(edv * (1 - ef / 100)), wall: round(0.7 + R() * 0.2, 1), ee: round(10 + R() * 8, 1), bmi: round(22 + R() * 8, 1), af: R() < 0.25, pasp: Math.round(30 + R() * 20), drugs: Math.round(R() * 2), story: 'Breathless on a flat walk for three months, now sleeping on two pillows.' };
  }
  if (kind < 0.8) { // stiff, thick walls
    const edv = Math.round(80 + R() * 35); const ef = 54 + R() * 14;
    return { name, age: Math.round(58 + R() * 28), sex, edv, esv: Math.round(edv * (1 - ef / 100)), wall: round(1.2 + R() * 0.4, 1), ee: round(11 + R() * 8, 1), bmi: round(30 + R() * 11, 1), af: R() < 0.55, pasp: Math.round(36 + R() * 18), drugs: 2 + Math.round(R()), story: 'Can no longer keep up on the stairs; ankles swell by evening.' };
  }
  if (kind < 0.9) { // mildly reduced
    const edv = Math.round(130 + R() * 50); const ef = 41 + R() * 8;
    return { name, age, sex, edv, esv: Math.round(edv * (1 - ef / 100)), wall: round(0.9 + R() * 0.2, 1), ee: round(9 + R() * 6, 1), bmi: round(25 + R() * 8, 1), af: R() < 0.3, pasp: Math.round(30 + R() * 14), drugs: 1 + Math.round(R()), story: 'Tired since a heart attack last year, no swelling.' };
  }
  const edv = Math.round(105 + R() * 35); const ef = 55 + R() * 12; // a normal heart, breathless from elsewhere
  return { name, age: Math.round(30 + R() * 35), sex, edv, esv: Math.round(edv * (1 - ef / 100)), wall: round(0.8 + R() * 0.2, 1), ee: round(5 + R() * 3, 1), bmi: round(21 + R() * 6, 1), af: false, pasp: Math.round(20 + R() * 10), drugs: 0, story: 'Breathless when the pollen is high; worse lying down only when the nose blocks.' };
}

export interface GenWet { name: string; age: number; kid: boolean; jvpCm: number; orthopnea: number; s3: boolean; legs: number; pulsePressure: number; sbp: number; na: number; story: string; wet: boolean; cold: boolean }
/** An endless series of people to examine for the wet and cold grid. */
export function genCongestion(seed: number): GenWet {
  const R = rng(seed);
  const [name] = NAMES[Math.floor(R() * NAMES.length)];
  const wet = R() < 0.68, cold = R() < 0.34;
  const kid = R() < 0.22;
  return {
    name, age: kid ? Math.round(1 + R() * 15) : Math.round(45 + R() * 40), kid, wet, cold,
    jvpCm: wet ? round(4 + R() * 7, 1) : round(-1 + R() * 3, 1),
    orthopnea: wet ? Math.round(2 + R() * 2) : Math.round(R()),
    s3: wet ? R() < 0.6 : R() < 0.12,
    legs: wet ? Math.round(1 + R() * 3) : 0,
    pulsePressure: cold ? Math.round(18 + R() * 7) : Math.round(38 + R() * 20),
    sbp: cold ? Math.round(82 + R() * 18) : Math.round(104 + R() * 36),
    na: cold ? Math.round(126 + R() * 6) : Math.round(134 + R() * 6),
    story: kid
      ? (wet ? 'Feeds stop after five minutes, sweaty on the forehead, and the weight line has flattened.' : 'Tires at soccer practice, eats well, growing along the line.')
      : (wet ? 'Shoes stopped fitting two weeks ago; sleeps upright in a chair.' : 'Walks the dog without stopping; no swelling.'),
  };
}

/* ---------- self-tests ---------- */

const pvHealthy = pvLoop(PV_PRESET.healthy);
export const TESTS: SelfTest[] = [
  ['ejection fraction, 150 mL to 90 mL', efOf(150, 90), 40, 0.01],
  ['H2FPEF, every point scored', h2fpef({ bmi: 32, drugs: 2, af: true, pasp: 40, age: 70, ee: 12 }), 9, 0],
  ['H2FPEF, young and slim in sinus rhythm', h2fpef({ bmi: 24, drugs: 1, af: false, pasp: 28, age: 54, ee: 7 }), 0, 0],
  ['neck veins 7 cm above the sternal angle, in mmHg', jvpMmHg(7), 8.8, 0.06],
  ['80 mg of furosemide as bumetanide', fromFurosemide('bumetanide', 80), 2, 0.001],
  ['20 mg of torsemide as furosemide', toFurosemide('torsemide', 20), 40, 0.001],
  ['80 mg of furosemide by mouth, as the dose by vein', ivOf('furosemide', 80), 40, 0.001],
  ['NT-proBNP clinic threshold at 68 years with BMI 36', ntRead({ age: 68, bmi: 36, af: false, egfr: 70, setting: 'clinic', value: 300 }).cut, 175, 0.5],
  ['stroke volume of the healthy loop (hand-worked: 123.2 minus 49.5 mL)', pvHealthy.sv, 73.7, 0.3],
  ['ejection fraction of the healthy loop', pvHealthy.ef, 60, 3],
  ['cardiac output, stroke volume 70 at 72 beats', coOf(70, 72), 5.04, 0.01],
  ['odds of admission after a 7 lb week', weightOdds(7), 4.46, 0.001],
];
