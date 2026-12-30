import type { SelfTest } from './types';
import { rng } from '@/lib/skin';
import { clamp, normals } from '@/lib/longrun';

// Hypertension: measuring, staging, children. Pure functions; every number is in verified-hm.md.
export type Pair = [sys: number, dia: number];
const r0 = Math.round;
export const meanArterial = (s: number, d: number) => (s + 2 * d) / 3;
export const pulsePressure = (s: number, d: number) => Math.max(0, s - d);
export const meanPair = (xs: Pair[]): Pair => (xs.length ? [xs.reduce((a, p) => a + p[0], 0) / xs.length, xs.reduce((a, p) => a + p[1], 0) / xs.length] : [0, 0]);
const pick = <T,>(R: () => number, xs: T[]) => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];

/* ───────── categories ───────── */
export type UsStage = 'normal' | 'elevated' | 'stage1' | 'stage2';
export const usStage = (s: number, d: number): UsStage => (s >= 140 || d >= 90 ? 'stage2' : s >= 130 || d >= 80 ? 'stage1' : s >= 120 ? 'elevated' : 'normal');
export type EscCat = 'non' | 'elevated' | 'high';
export const escCat = (s: number, d: number): EscCat => (s >= 140 || d >= 90 ? 'high' : s >= 120 || d >= 70 ? 'elevated' : 'non');
export type IshCat = 'under' | 'grade1' | 'grade2';
export const ishCat = (s: number, d: number): IshCat => (s >= 160 || d >= 100 ? 'grade2' : s >= 140 || d >= 90 ? 'grade1' : 'under');
export const isSevere = (s: number, d: number) => s > 180 || d > 120;
export const US_NAME: Record<UsStage, string> = { normal: 'Normal', elevated: 'Elevated', stage1: 'Stage 1', stage2: 'Stage 2' };
export const ESC_NAME: Record<EscCat, string> = { non: 'Not elevated', elevated: 'Elevated', high: 'Hypertension' };
export const ISH_NAME: Record<IshCat, string> = { under: 'Under 140/90', grade1: 'Grade 1', grade2: 'Grade 2' };

/* ───────── cuff lab ───────── */
export type Cuff = 'small' | 'regular' | 'large' | 'xl';
export const CUFFS: { id: Cuff; name: string; lo: number; hi: number }[] = [
  { id: 'small', name: 'Small', lo: 20, hi: 25 }, { id: 'regular', name: 'Regular', lo: 25.1, hi: 32 }, { id: 'large', name: 'Large', lo: 32.1, hi: 40 }, { id: 'xl', name: 'Extra-large', lo: 40.1, hi: 55 },
];
export const cuffFor = (arm: number): Cuff => (arm <= 25 ? 'small' : arm <= 32 ? 'regular' : arm <= 40 ? 'large' : 'xl');
export interface CuffShift { s: number; d: number | null; how: 'fits' | 'trial' | 'atleast' }
/** Reading minus true value for this cuff on this arm, from the Cuff(SZ) trial. atleast = that pair was not in the paper's text, nearest measured pair used. */
export function cuffShift(arm: number, cuff: Cuff): CuffShift {
  const need = cuffFor(arm); if (need === cuff) return { s: 0, d: 0, how: 'fits' };
  const k = `${need}>${cuff}`;
  const T: Record<string, CuffShift> = {
    'small>regular': { s: -3.6, d: -1.3, how: 'trial' }, 'small>large': { s: -3.6, d: -1.3, how: 'atleast' }, 'small>xl': { s: -3.6, d: -1.3, how: 'atleast' },
    'regular>small': { s: 3, d: null, how: 'trial' }, 'regular>large': { s: -1.5, d: -1, how: 'atleast' }, 'regular>xl': { s: -1.5, d: -1, how: 'atleast' },
    'large>regular': { s: 4.8, d: 1.8, how: 'trial' }, 'large>small': { s: 4.8, d: 1.8, how: 'atleast' }, 'large>xl': { s: -1.5, d: -1, how: 'atleast' },
    'xl>large': { s: 9.6, d: null, how: 'trial' }, 'xl>regular': { s: 19.5, d: 7.4, how: 'trial' }, 'xl>small': { s: 19.5, d: 7.4, how: 'atleast' },
  };
  return T[k] ?? { s: 0, d: 0, how: 'fits' };
}
export type ArmPos = 'desk' | 'lap' | 'side';
export const ARM_SHIFT: Record<ArmPos, Pair> = { desk: [0, 0], lap: [3.9, 4], side: [6.5, 4.4] };
export type Slip = 'talk' | 'legs' | 'bladder' | 'back' | 'rush' | 'coffee' | 'smoke';
export const SLIPS: { id: Slip; name: string; lo: Pair; hi: Pair; fix: string }[] = [
  { id: 'talk', name: 'Talking', lo: [4, 5], hi: [19, 14.3], fix: 'Nobody talks, staff included, from the rest until the last reading.' },
  { id: 'legs', name: 'Legs crossed at the knee', lo: [2.5, 1.4], hi: [14.9, 10.8], fix: 'Both feet flat on the floor or on a stool.' },
  { id: 'bladder', name: 'Full bladder', lo: [4.2, 2.8], hi: [33, 18.5], fix: 'Offer the bathroom before the five minutes of rest.' },
  { id: 'back', name: 'No back support', lo: [0, 6.5], hi: [0, 6.5], fix: 'A chair with a back, not the edge of the exam table.' },
  { id: 'rush', name: 'No rest before', lo: [4.2, 1.8], hi: [11.6, 4.3], fix: 'Five quiet minutes with the cuff already on.' },
  { id: 'coffee', name: 'Coffee just before', lo: [3, 2.1], hi: [14, 13], fix: 'No caffeine in the 30 minutes before.' },
  { id: 'smoke', name: 'Cigarette just before', lo: [2.8, 2], hi: [25, 18], fix: 'No smoking or vaping in the 30 minutes before.' },
];
export interface LabIn { s: number; d: number; arm: number; cuff: Cuff; pos: ArmPos; slips: Slip[]; size: 'lo' | 'hi' }
export function labReading(i: LabIn) {
  const parts: { name: string; s: number; d: number }[] = []; const c = cuffShift(i.arm, i.cuff);
  if (c.how !== 'fits') parts.push({ name: `${CUFFS.find((x) => x.id === i.cuff)?.name ?? ''} cuff on a ${i.arm} cm arm`, s: c.s, d: c.d ?? 0 });
  if (i.pos !== 'desk') parts.push({ name: i.pos === 'lap' ? 'Arm on the lap' : 'Arm hanging at the side', s: ARM_SHIFT[i.pos][0], d: ARM_SHIFT[i.pos][1] });
  SLIPS.filter((x) => i.slips.includes(x.id)).forEach((x) => parts.push({ name: x.name, s: x[i.size][0], d: x[i.size][1] }));
  const s = clamp(r0(i.s + parts.reduce((a, p) => a + p.s, 0)), 60, 260); const d = clamp(r0(i.d + parts.reduce((a, p) => a + p.d, 0)), 30, Math.min(150, s - 10));
  return { s, d, parts };
}

/* ───────── Korotkoff ───────── */
export interface Koro { s: number; d: number; hr: number; gap: [hi: number, lo: number] | null }
export function koroPatient(seed: number): Koro {
  const R = rng(seed); const gap = seed % 3 === 0;
  if (gap) { const s = 172 + 2 * Math.floor(R() * 8); const d = 76 + 2 * Math.floor(R() * 7); const hi = 164 + 2 * Math.floor(R() * 2); return { s, d, hr: 62 + Math.floor(R() * 20), gap: [hi, hi - 18 - 2 * Math.floor(R() * 5)] }; }
  const s = 104 + 2 * Math.floor(R() * 22); const d = Math.min(s - 30, 58 + 2 * Math.floor(R() * 17)); return { s, d, hr: 58 + Math.floor(R() * 34), gap: null };
}
export type KPhase = 0 | 1 | 2 | 3 | 4 | 5;
/** Which Korotkoff phase a beat falls in at this cuff pressure; 0 = none yet or inside the gap, 5 = gone. */
export function koroPhase(k: Koro, p: number): KPhase {
  if (p > k.s) return 0; if (p <= k.d) return 5; if (k.gap && p <= k.gap[0] && p > k.gap[1]) return 0;
  const f = (k.s - p) / Math.max(1, k.s - k.d); return f < 0.25 ? 1 : f < 0.5 ? 2 : f < 0.85 ? 3 : 4;
}
export const KORO_AMP: Record<KPhase, number> = { 0: 0, 1: 0.7, 2: 0.45, 3: 1, 4: 0.35, 5: 0 };
export const palpated = (k: Koro) => k.s - 4;
/** Beats between the start pressure and now: [cuff pressure, phase]. */
export function koroBeats(k: Koro, from: number, rate: number, t: number): [number, KPhase][] {
  const dt = 60 / k.hr; const n = Math.min(400, Math.floor(Math.max(0, t) / dt)); const out: [number, KPhase][] = [];
  for (let i = 1; i <= n; i++) { const p = from - rate * i * dt; if (p < 20) break; out.push([p, koroPhase(k, p)]); }
  return out;
}

/* ───────── a week at home ───────── */
export type Pattern = 'sustained' | 'whitecoat' | 'masked' | 'normal';
export interface Reading { day: number; slot: 'am' | 'pm'; n: 1 | 2; s: number; d: number }
export const outPattern = (office: Pair, out: Pair): Pattern => { const o = office[0] >= 130 || office[1] >= 80, h = out[0] >= 130 || out[1] >= 80; return o && h ? 'sustained' : o ? 'whitecoat' : h ? 'masked' : 'normal'; };
export const homeMean = (xs: Reading[], drop: boolean): Pair => meanPair(xs.filter((x) => !drop || x.day > 1).map((x) => [x.s, x.d]));
export function homeWeek(seed: number) {
  const want = (['whitecoat', 'sustained', 'masked', 'normal'] as Pattern[])[(seed * 7 + Math.floor(seed / 4)) % 4];
  for (let k = 0; k < 40; k++) {
    const R = rng(seed * 101 + k); const N = normals(seed * 101 + k + 7);
    const high = want === 'sustained' || want === 'masked'; const oHigh = want === 'sustained' || want === 'whitecoat';
    const hs = high ? 134 + R() * 14 : 112 + R() * 12, hd = high ? 82 + R() * 9 : 66 + R() * 9;
    const os = oHigh ? Math.max(134, hs + 4) + R() * 14 : 114 + R() * 12, od = oHigh ? 82 + R() * 10 : 68 + R() * 8;
    const readings: Reading[] = [];
    for (let day = 1; day <= 7; day++) for (const slot of ['am', 'pm'] as const) { const ds = N() * 5, dd = N() * 3; for (const n of [1, 2] as const) readings.push({ day, slot, n, s: r0(hs + ds + N() * 4 + (day === 1 ? 6 : 0) + (n === 1 ? 2 : -2)), d: r0(hd + dd + N() * 2.5 + (day === 1 ? 3 : 0)) }); }
    const office: Pair = [r0(os), r0(od)]; const m = homeMean(readings, true), all = homeMean(readings, false);
    if (outPattern(office, m) === want && outPattern(office, all) === want) return { readings, office, want, name: pick(R, ['Rosa, 52', 'Marcus, 38', 'Ines, 67', 'Tom, 45', 'Aisha, 59', 'Wei, 71', 'Dana, 33', 'Luis, 48']) };
  }
  return { readings: [{ day: 1, slot: 'am', n: 1, s: 118, d: 74 }, { day: 2, slot: 'am', n: 1, s: 118, d: 74 }] as Reading[], office: [118, 74] as Pair, want: 'normal' as Pattern, name: 'Rosa, 52' };
}

/* ───────── 24 hours ───────── */
export type Dip = 'dipper' | 'nondip' | 'extreme' | 'reverse';
export const dipPct = (day: number, night: number) => (day > 0 ? (100 * (day - night)) / day : 0);
export const dipOf = (pct: number): Dip => (pct < 0 ? 'reverse' : pct < 10 ? 'nondip' : pct < 20 ? 'dipper' : 'extreme');
export interface Abpm { pts: { h: number; s: number; d: number; asleep: boolean }[]; bed: number; up: number; dip: Dip; why: string }
export function abpmTrace(seed: number): Abpm {
  const dip = (['nondip', 'dipper', 'reverse', 'extreme', 'dipper'] as Dip[])[(seed * 3 + Math.floor(seed / 5)) % 5]; const R = rng(seed * 13 + 5), N = normals(seed * 17 + 3);
  const base = 118 + R() * 30, bd = base * 0.6 + R() * 6; const f = { dipper: 0.13 + R() * 0.03, nondip: 0.03 + R() * 0.03, extreme: 0.235 + R() * 0.02, reverse: -0.04 - R() * 0.03 }[dip];
  const bed = 21.5 + Math.floor(R() * 4) * 0.5, up = 29.5 + Math.floor(R() * 4) * 0.5; const pts: Abpm['pts'] = [];
  for (let h = 12; h < 36; h += h >= bed && h < up ? 0.5 : 1 / 3) { const asleep = h >= bed && h < up; const surge = h >= up && h < up + 2 ? 5 : 0; const k = asleep ? 1 - f : 1; pts.push({ h, s: r0(base * k + surge + N() * 6), d: r0(bd * k + surge * 0.5 + N() * 4), asleep }); }
  const why = { dipper: 'Pressure falls 10 to 20% in sleep, as expected.', nondip: 'Think of sleep apnea, kidney disease, diabetes, salt, poor sleep during the test.', extreme: 'Ask about evening tablets and dizziness at night.', reverse: 'Night is higher than day: look hard for sleep apnea, kidney disease and autonomic neuropathy.' }[dip];
  return { pts, bed, up, dip, why };
}
export function abpmMeans(a: Abpm) { const f = (q: (p: Abpm['pts'][number]) => boolean) => meanPair(a.pts.filter(q).map((p) => [p.s, p.d])); const day = f((p) => !p.asleep), night = f((p) => p.asleep); const w = a.up - a.bed; const all: Pair = [(day[0] * (24 - w) + night[0] * w) / 24, (day[1] * (24 - w) + night[1] * w) / 24]; return { day, night, all, dip: dipPct(day[0], night[0]) }; }

/* ───────── PREVENT, total CVD, base model (Khan 2024) ───────── */
export interface PreventIn { female: boolean; age: number; tc: number; hdl: number; sbp: number; bpTx: boolean; statin: boolean; dm: boolean; smoker: boolean; egfr: number }
const PC = {
  f: [-3.307728, 0.7939329, 0.0305239, -0.1606857, -0.2394003, 0.360078, 0.8667604, 0.5360739, 0.6045917, 0.0433769, 0.3151672, -0.1477655, -0.0663612, 0.1197879, -0.0819715, 0.0306769, -0.0946348, -0.27057, -0.078715, -0.1637806],
  m: [-3.031168, 0.7688528, 0.0736174, -0.0954431, -0.4347345, 0.3362658, 0.7692857, 0.4386871, 0.5378979, 0.0164827, 0.288879, -0.1337349, -0.0475924, 0.150273, -0.0517874, 0.0191169, -0.1049477, -0.2251948, -0.0895067, -0.1543702],
};
export function prevent10(p: PreventIn) {
  const c = PC[p.female ? 'f' : 'm']; const a = (clamp(p.age, 30, 79) - 55) / 10, hdl = clamp(p.hdl, 20, 100); const nh = (clamp(p.tc, 130, 320) - hdl) * 0.02586 - 3.5, h = (hdl * 0.02586 - 1.3) / 0.3; const sbp = clamp(p.sbp, 90, 200), e = clamp(p.egfr, 15, 140);
  const s1 = (Math.min(sbp, 110) - 110) / 20, s2 = (Math.max(sbp, 110) - 130) / 20, e1 = (Math.min(e, 60) - 60) / -15, e2 = (Math.max(e, 60) - 90) / -15; const dm = +p.dm, sm = +p.smoker, bt = +p.bpTx, st = +p.statin;
  const x = c[0] + c[1] * a + c[2] * nh + c[3] * h + c[4] * s1 + c[5] * s2 + c[6] * dm + c[7] * sm + c[8] * e1 + c[9] * e2 + c[10] * bt + c[11] * st + c[12] * bt * s2 + c[13] * st * nh + c[14] * a * nh + c[15] * a * h + c[16] * a * s2 + c[17] * a * dm + c[18] * a * sm + c[19] * a * e1;
  return (100 * Math.exp(x)) / (1 + Math.exp(x));
}
export type Plan = 'none' | 'life' | 'wait' | 'one' | 'two';
export interface PlanIn { s: number; d: number; cvd: boolean; dm: boolean; ckd: boolean; risk: number }
/** First step in an adult, 2025 AHA/ACC. */
export function startPlan(p: PlanIn): Plan { const g = usStage(p.s, p.d); return g === 'normal' ? 'none' : g === 'elevated' ? 'life' : g === 'stage2' ? 'two' : p.cvd || p.dm || p.ckd || p.risk >= 7.5 ? 'one' : 'wait'; }
export interface Person { name: string; female: boolean; age: number; s: number; d: number; tc: number; hdl: number; egfr: number; dm: boolean; smoker: boolean; cvd: boolean; ckd: boolean; risk: number; plan: Plan; later: Pair }
export function person(seed: number): Person {
  const want = (['wait', 'two', 'one', 'life', 'one', 'wait'] as Plan[])[(seed * 5 + Math.floor(seed / 6)) % 6];
  for (let k = 0; k < 120; k++) {
    const R = rng(seed * 211 + k); const female = R() < 0.5; const age = 32 + Math.floor(R() * 46);
    const lvl = want === 'life' ? [121 + R() * 8, 66 + R() * 12] : want === 'two' ? [141 + R() * 22, 82 + R() * 16] : [130 + R() * 9, 74 + R() * 15]; const s = Math.floor(lvl[0]), d = Math.floor(lvl[1]);
    const dm = R() < 0.18, smoker = R() < 0.2, cvd = R() < 0.1, ckd = R() < 0.12; const egfr = ckd ? 38 + Math.floor(R() * 20) : 72 + Math.floor(R() * 34); const tc = 150 + Math.floor(R() * 90), hdl = 36 + Math.floor(R() * 32);
    const risk = prevent10({ female, age, tc, hdl, sbp: s, bpTx: false, statin: false, dm, smoker, egfr }); const plan = startPlan({ s, d, cvd, dm, ckd, risk });
    if (plan !== want || Math.abs(risk - 7.5) < 0.6) continue;
    const drop = 2 + R() * 11; const names = female ? ['Maria', 'Denise', 'Hanh', 'Olivia', 'Fatou', 'Karen'] : ['James', 'Diego', 'Sam', 'Omar', 'Andre', 'Peter'];
    return { name: pick(R, names), female, age, s, d, tc, hdl, egfr, dm, smoker, cvd, ckd, risk, plan, later: [r0(s - drop), r0(d - drop * 0.5)] };
  }
  return { name: 'Maria', female: true, age: 44, s: 134, d: 82, tc: 190, hdl: 55, egfr: 95, dm: false, smoker: false, cvd: false, ckd: false, risk: 1.9, plan: 'wait', later: [127, 78] };
}

/* ───────── lifestyle ───────── */
export type Life = 'dash' | 'sodium' | 'salt' | 'potassium' | 'weight' | 'aerobic' | 'iso' | 'alcohol';
export const LIFE: { id: Life; name: string; lo: number; hi: number; dose: string; hue: number }[] = [
  { id: 'dash', name: 'DASH-style eating', lo: 5, hi: 8, dose: 'Vegetables, fruit, beans, nuts, whole grain, low-fat dairy; little red meat and sugar.', hue: 140 },
  { id: 'sodium', name: 'Less sodium', lo: 6, hi: 8, dose: 'Under 2,300 mg a day, ideally under 1,500. Most of it is in packaged and restaurant food.', hue: 205 },
  { id: 'salt', name: 'Potassium salt in place of table salt', lo: 5, hi: 7, dose: 'Not with kidney disease or a potassium-raising drug unless potassium is checked.', hue: 188 },
  { id: 'potassium', name: 'More potassium from food', lo: 6, hi: 6, dose: '3,500 to 5,000 mg a day from food, with the same caution.', hue: 45 },
  { id: 'weight', name: 'Weight loss, if overweight', lo: 6, hi: 8, dose: 'About 1 mmHg for each kilogram lost.', hue: 275 },
  { id: 'aerobic', name: 'Aerobic exercise', lo: 4, hi: 8, dose: '90 to 150 minutes a week.', hue: 15 },
  { id: 'iso', name: 'Isometric exercise (handgrip)', lo: 5, hi: 10, dose: 'Held squeezes of the hand; do not hold the breath.', hue: 340 },
  { id: 'alcohol', name: 'Less alcohol, if drinking', lo: 4, hi: 6, dose: 'At most 2 drinks a day for men and 1 for women; none is best.', hue: 100 },
];
/** Honest bounds for a mix: never less than the best single item, and never counted as more than the plain sum of the low ends. */
export function lifeRange(ids: Life[]): [number, number] { const x = LIFE.filter((l) => ids.includes(l.id)); return x.length ? [Math.max(...x.map((l) => l.lo)), x.reduce((a, l) => a + l.lo, 0)] : [0, 0]; }
const DS: [number, number, number, number][] = [[130, 3.2, 4.5, 5.3], [140, 8.6, 4.3, 7.5], [150, 9, 4.7, 9.7], [999, 7, 10.6, 20.8]];
/** DASH-Sodium: systolic fall for low sodium alone, DASH alone, both, by starting systolic. */
export const dashSodium = (s0: number) => { const r = DS.find((x) => s0 < x[0]) ?? DS[3]; return { sodium: r[1], dash: r[2], both: r[3] }; };

/* ───────── goals: people per 1,000 ───────── */
export type Trial = 'sprint' | 'step' | 'esprit' | 'bproad';
export interface TrialRow { id: Trial; name: string; who: string; goals: string; years: number; low: number; std: number; hr: string; event: string; harms: { name: string; low: number; std: number }[]; harmNote: string }
export const TRIALS: TrialRow[] = [
  { id: 'sprint', name: 'SPRINT', who: '9,361 adults 50 and older at raised risk, no diabetes or stroke', goals: 'under 120 against under 140', years: 3.33, low: 264 / 4678, std: 354 / 4683, hr: '0.73 (0.63 to 0.86)', event: 'heart attack, stroke, heart failure or cardiovascular death', harms: [{ name: 'low blood pressure', low: 99 / 4678, std: 58 / 4683 }, { name: 'fainting', low: 97 / 4678, std: 73 / 4683 }, { name: 'sodium or potassium off', low: 138 / 4678, std: 104 / 4683 }, { name: 'kidney injury', low: 193 / 4678, std: 115 / 4683 }, { name: 'fall with injury', low: 102 / 4678, std: 101 / 4683 }], harmNote: 'Serious events only. Injurious falls were the same in both groups.' },
  { id: 'step', name: 'STEP', who: '8,511 adults aged 60 to 80 with hypertension, China', goals: '110 to under 130 against 130 to under 150', years: 3.34, low: 147 / 4243, std: 196 / 4268, hr: '0.74 (0.60 to 0.92)', event: 'stroke, coronary event, heart failure, atrial fibrillation or cardiovascular death', harms: [], harmNote: 'Low blood pressure was more frequent with the lower goal; kidney outcomes and other safety results did not differ.' },
  { id: 'esprit', name: 'ESPRIT', who: '11,255 high-risk adults, 4,359 with diabetes and 3,022 with past stroke, China', goals: 'under 120 against under 140', years: 3.4, low: 547 / 5624, std: 623 / 5631, hr: '0.88 (0.78 to 0.99)', event: 'heart attack, revascularization, heart failure, stroke or cardiovascular death', harms: [{ name: 'fainting', low: 24 / 5624, std: 8 / 5631 }], harmNote: 'Low blood pressure, electrolytes, falls and kidney injury did not differ.' },
  { id: 'bproad', name: 'BPROAD', who: '12,821 adults 50 and older with type 2 diabetes, China', goals: 'under 120 against under 140', years: 4.2, low: 393 / 6414, std: 492 / 6407, hr: '0.79 (0.69 to 0.90)', event: 'stroke, heart attack, heart failure or cardiovascular death', harms: [], harmNote: 'Symptomatic low blood pressure and high potassium were more frequent with the lower goal.' },
];
/** Events per 1,000 after y years at a constant rate that gives share p after T years. */
export const per1000 = (p: number, T: number, y: number) => 1000 * (1 - Math.pow(1 - clamp(p, 0, 0.99), Math.max(0, y) / Math.max(0.1, T)));

/* ───────── children: AAP 2017 tables ───────── */
export type Sex = 'boy' | 'girl';
type Row = [cm: number[], s90: number[], s95: number[], d90: number[], d95: number[]];
/** Ages 1 to 12; columns are the 5th, 10th, 25th, 50th, 75th, 90th and 95th height percentiles. */
const AAP: Record<Sex, Row[]> = {
  boy: [
    [[77.2, 78.3, 80.2, 82.4, 84.6, 86.7, 87.9], [98, 99, 99, 100, 100, 101, 101], [102, 102, 103, 103, 104, 105, 105], [52, 52, 53, 53, 54, 54, 54], [54, 54, 55, 55, 56, 57, 57]],
    [[86.1, 87.4, 89.6, 92.1, 94.7, 97.1, 98.5], [100, 100, 101, 102, 103, 103, 104], [104, 105, 105, 106, 107, 107, 108], [55, 55, 56, 56, 57, 58, 58], [57, 58, 58, 59, 60, 61, 61]],
    [[92.5, 93.9, 96.3, 99.0, 101.8, 104.3, 105.8], [101, 102, 102, 103, 104, 105, 105], [106, 106, 107, 107, 108, 109, 109], [58, 58, 59, 59, 60, 61, 61], [60, 61, 61, 62, 63, 64, 64]],
    [[98.5, 100.2, 102.9, 105.9, 108.9, 111.5, 113.2], [102, 103, 104, 105, 105, 106, 107], [107, 107, 108, 108, 109, 110, 110], [60, 61, 62, 62, 63, 64, 64], [63, 64, 65, 66, 67, 67, 68]],
    [[104.4, 106.2, 109.1, 112.4, 115.7, 118.6, 120.3], [103, 104, 105, 106, 107, 108, 108], [107, 108, 109, 109, 110, 111, 112], [63, 64, 65, 65, 66, 67, 67], [66, 67, 68, 69, 70, 70, 71]],
    [[110.3, 112.2, 115.3, 118.9, 122.4, 125.6, 127.5], [105, 105, 106, 107, 109, 110, 110], [108, 109, 110, 111, 112, 113, 114], [66, 66, 67, 68, 68, 69, 69], [69, 70, 70, 71, 72, 72, 73]],
    [[116.1, 118.0, 121.4, 125.1, 128.9, 132.4, 134.5], [106, 107, 108, 109, 110, 111, 111], [110, 110, 111, 112, 114, 115, 116], [68, 68, 69, 70, 70, 71, 71], [71, 71, 72, 73, 73, 74, 74]],
    [[121.4, 123.5, 127.0, 131.0, 135.1, 138.8, 141.0], [107, 108, 109, 110, 111, 112, 112], [111, 112, 112, 114, 115, 116, 117], [69, 70, 70, 71, 72, 72, 73], [72, 73, 73, 74, 75, 75, 75]],
    [[126.0, 128.3, 132.1, 136.3, 140.7, 144.7, 147.1], [107, 108, 109, 110, 112, 113, 114], [112, 112, 113, 115, 116, 118, 119], [70, 71, 72, 73, 74, 74, 74], [74, 74, 75, 76, 76, 77, 77]],
    [[130.2, 132.7, 136.7, 141.3, 145.9, 150.1, 152.7], [108, 109, 111, 112, 113, 115, 116], [112, 113, 114, 116, 118, 120, 121], [72, 73, 74, 74, 75, 75, 76], [76, 76, 77, 77, 78, 78, 78]],
    [[134.7, 137.3, 141.5, 146.4, 151.3, 155.8, 158.6], [110, 111, 112, 114, 116, 117, 118], [114, 114, 116, 118, 120, 123, 124], [74, 74, 75, 75, 75, 76, 76], [77, 78, 78, 78, 78, 78, 78]],
    [[140.3, 143.0, 147.5, 152.7, 157.9, 162.6, 165.5], [113, 114, 115, 117, 119, 121, 122], [116, 117, 118, 121, 124, 126, 128], [75, 75, 75, 75, 75, 76, 76], [78, 78, 78, 78, 78, 79, 79]],
  ],
  girl: [
    [[75.4, 76.6, 78.6, 80.8, 83.0, 84.9, 86.1], [98, 99, 99, 100, 101, 102, 102], [101, 102, 102, 103, 104, 105, 105], [54, 55, 56, 56, 57, 58, 58], [59, 59, 60, 60, 61, 62, 62]],
    [[84.9, 86.3, 88.6, 91.1, 93.7, 96.0, 97.4], [101, 101, 102, 103, 104, 105, 106], [104, 105, 106, 106, 107, 108, 109], [58, 58, 59, 60, 61, 62, 62], [62, 63, 63, 64, 65, 66, 66]],
    [[91.0, 92.4, 94.9, 97.6, 100.5, 103.1, 104.6], [102, 103, 104, 104, 105, 106, 107], [106, 106, 107, 108, 109, 110, 110], [60, 61, 61, 62, 63, 64, 65], [64, 65, 65, 66, 67, 68, 69]],
    [[97.2, 98.8, 101.4, 104.5, 107.6, 110.5, 112.2], [103, 104, 105, 106, 107, 108, 108], [107, 108, 109, 109, 110, 111, 112], [62, 63, 64, 65, 66, 67, 67], [66, 67, 68, 69, 70, 70, 71]],
    [[103.6, 105.3, 108.2, 111.5, 114.9, 118.1, 120.0], [104, 105, 106, 107, 108, 109, 110], [108, 109, 109, 110, 111, 112, 113], [64, 65, 66, 67, 68, 69, 70], [68, 69, 70, 71, 72, 73, 73]],
    [[110.0, 111.8, 114.9, 118.4, 122.1, 125.6, 127.7], [105, 106, 107, 108, 109, 110, 111], [109, 109, 110, 111, 112, 113, 114], [67, 67, 68, 69, 70, 71, 71], [70, 71, 72, 72, 73, 74, 74]],
    [[115.9, 117.8, 121.1, 124.9, 128.8, 132.5, 134.7], [106, 106, 107, 109, 110, 111, 112], [109, 110, 111, 112, 113, 114, 115], [68, 68, 69, 70, 71, 72, 72], [72, 72, 73, 73, 74, 74, 75]],
    [[121.0, 123.0, 126.5, 130.6, 134.7, 138.5, 140.9], [107, 107, 108, 110, 111, 112, 113], [110, 111, 112, 113, 115, 116, 117], [69, 70, 71, 72, 72, 73, 73], [72, 73, 74, 74, 75, 75, 75]],
    [[125.3, 127.6, 131.3, 135.6, 140.1, 144.1, 146.6], [108, 108, 109, 111, 112, 113, 114], [112, 112, 113, 114, 116, 117, 118], [71, 71, 72, 73, 73, 73, 73], [74, 74, 75, 75, 75, 75, 75]],
    [[129.7, 132.2, 136.3, 141.0, 145.8, 150.2, 152.8], [109, 110, 111, 112, 113, 115, 116], [113, 114, 114, 116, 117, 119, 120], [72, 73, 73, 73, 73, 73, 73], [75, 75, 76, 76, 76, 76, 76]],
    [[135.6, 138.3, 142.8, 147.8, 152.8, 157.3, 160.0], [111, 112, 113, 114, 116, 118, 120], [115, 116, 117, 118, 120, 123, 124], [74, 74, 74, 74, 74, 75, 75], [76, 77, 77, 77, 77, 77, 77]],
    [[142.8, 145.5, 149.9, 154.8, 159.6, 163.8, 166.4], [114, 115, 116, 118, 120, 122, 122], [118, 119, 120, 122, 124, 125, 126], [75, 75, 75, 75, 76, 76, 76], [78, 78, 78, 78, 79, 79, 79]],
  ],
};
export const HT_PCT = [5, 10, 25, 50, 75, 90, 95];
export const heightRange = (age: number, sex: Sex): [number, number, number] => { const r = AAP[sex][clamp(Math.floor(age), 1, 12) - 1][0]; return [r[0], r[3], r[6]]; };
export interface Cuts { s90: number; s95: number; d90: number; d95: number; col: number }
/** Table cuts for age (whole years) at the nearest height column, as the guideline table is read. */
export function aapCuts(age: number, sex: Sex, cm: number): Cuts { const r = AAP[sex][clamp(Math.floor(age), 1, 12) - 1]; let col = 0; r[0].forEach((h, i) => { if (Math.abs(h - cm) < Math.abs(r[0][col] - cm)) col = i; }); return { s90: r[1][col], s95: r[2][col], d90: r[3][col], d95: r[4][col], col }; }
export interface KidCuts { el: Pair; s1: Pair; s2: Pair }
/** Lower edges of elevated, stage 1 and stage 2. Under 13: the lower of percentile and adult number. */
export function kidCuts(age: number, sex: Sex, cm: number): KidCuts {
  if (age >= 13) return { el: [120, 80], s1: [130, 80], s2: [140, 90] };
  const c = aapCuts(age, sex, cm); return { el: [Math.min(c.s90, 120), Math.min(c.d90, 80)], s1: [Math.min(c.s95, 130), Math.min(c.d95, 80)], s2: [Math.min(c.s95 + 12, 140), Math.min(c.d95 + 12, 90)] };
}
export function kidStage(age: number, sex: Sex, cm: number, s: number, d: number): UsStage { const k = kidCuts(age, sex, cm); const at = (p: Pair) => s >= p[0] || d >= p[1]; return at(k.s2) ? 'stage2' : at(k.s1) ? 'stage1' : at(k.el) ? 'elevated' : 'normal'; }
/** Emergency care now: 30 mmHg above the 95th percentile, or over 180/120 in a teenager. */
export function kidAlarm(age: number, sex: Sex, cm: number, s: number, d: number) { if (age >= 13) return isSevere(s, d); const c = aapCuts(age, sex, cm); return s >= c.s95 + 30 || d >= c.d95 + 30; }
export type KidStep = 'year' | 'six' | 'weeks' | 'three' | 'limbsSix' | 'abpm' | 'treat' | 'week' | 'now';
export const KID_STEP: Record<KidStep, string> = {
  year: 'Back to the yearly check', six: 'Lifestyle talk, repeat in 6 months', weeks: 'Lifestyle talk, repeat in 1 to 2 weeks', limbsSix: 'Arm and leg pressures, repeat in 6 months', three: 'Arm and leg pressures, repeat in 3 months', abpm: '24-hour monitor and first tests', treat: '24-hour monitor, tests, and start treatment', week: 'Arm and leg pressures, repeat or refer within 1 week', now: 'Emergency care today',
};
/** What the 2017 AAP schedule asks for at the nth visit in a row at this stage. */
export function kidStep(stage: UsStage, nth: number, alarm = false): KidStep { return alarm ? 'now' : stage === 'normal' ? 'year' : stage === 'elevated' ? (nth <= 1 ? 'six' : nth === 2 ? 'limbsSix' : 'abpm') : stage === 'stage1' ? (nth <= 1 ? 'weeks' : nth === 2 ? 'three' : 'treat') : nth <= 1 ? 'week' : 'treat'; }
export const KID_WAIT: Record<KidStep, number> = { year: 12, six: 6, weeks: 0.5, limbsSix: 6, three: 3, abpm: 1, treat: 1, week: 0.25, now: 0 };
export interface KidVisit { month: number; s: number; d: number; stage: UsStage; nth: number; step: KidStep }
export interface Kid { name: string; sex: Sex; age: number; cm: number; col: number; visits: KidVisit[]; cuts: KidCuts; note: string }
export function kidCourse(seed: number): Kid {
  const path = (['stage1', 'settles', 'elevated', 'stage2', 'stage1'] as const)[(seed * 2 + Math.floor(seed / 5)) % 5]; const R = rng(seed * 31 + 11); const sex: Sex = R() < 0.5 ? 'boy' : 'girl'; const age = 4 + Math.floor(R() * 13); const col = Math.floor(R() * 7);
  const cm = age < 13 ? AAP[sex][age - 1][0][col] : (sex === 'boy' ? [156, 162, 168, 173][Math.min(3, age - 13)] : [157, 160, 162, 163][Math.min(3, age - 13)]); const cuts = kidCuts(age, sex, cm);
  const mk = (g: UsStage): Pair => { const [lo, hi] = g === 'normal' ? [cuts.el[0] - 14, cuts.el[0] - 3] : g === 'elevated' ? [cuts.el[0], cuts.s1[0] - 1] : g === 'stage1' ? [cuts.s1[0] + 1, cuts.s2[0] - 2] : [cuts.s2[0] + 1, cuts.s2[0] + 8]; const s = r0(lo + R() * Math.max(0, hi - lo)); return [s, r0(cuts.el[1] - 13 + R() * 8)]; };
  const stages: UsStage[] = path === 'settles' ? ['stage1', 'normal'] : path === 'stage2' ? ['stage2', 'stage2'] : path === 'elevated' ? ['elevated', 'elevated', 'elevated'] : ['stage1', 'stage1', 'stage1'];
  let month = 0; let nth = 0; let prev: UsStage | null = null;
  const visits = stages.map((g) => { const [s, d] = mk(g); const stage = kidStage(age, sex, cm, s, d); nth = stage === prev ? nth + 1 : 1; prev = stage; const step = kidStep(stage, nth); const v = { month, s, d, stage, nth, step }; month += KID_WAIT[step]; return v; });
  return { name: pick(R, sex === 'boy' ? ['Noah', 'Malik', 'Jin', 'Mateo', 'Eli'] : ['Ava', 'Zara', 'Lucia', 'Mei', 'Ruth']), sex, age, cm, col, visits, cuts, note: pick(R, ['No symptoms.', 'Seen for a sports form.', 'BMI at the 96th percentile.', 'Father takes a blood pressure drug.', 'Born at 31 weeks.']) };
}

/* ───────── children: doses ───────── */
export interface KidDrug { id: string; name: string; kind: string; from: string; start: [perKg: number, max: number]; top: [perKg: number, max: number]; watch: string }
export const KID_DRUGS: KidDrug[] = [
  { id: 'lis', name: 'Lisinopril', kind: 'ACE inhibitor', from: '6 years', start: [0.07, 5], top: [0.61, 40], watch: 'Creatinine and potassium; cough, angioedema. Never in pregnancy; not at GFR under 30.' },
  { id: 'ena', name: 'Enalapril (oral solution exists)', kind: 'ACE inhibitor', from: 'over 1 month', start: [0.08, 5], top: [0.58, 40], watch: 'Same as lisinopril. Not in newborns.' },
  { id: 'los', name: 'Losartan', kind: 'ARB', from: '6 years', start: [0.7, 50], top: [1.4, 100], watch: 'Creatinine and potassium. Never in pregnancy; not at GFR under 30.' },
  { id: 'hct', name: 'Hydrochlorothiazide', kind: 'thiazide', from: 'any age (AFP table)', start: [1, 37.5], top: [2, 37.5], watch: 'Sodium, potassium, glucose, dizziness.' },
];
export const kidDose = (d: KidDrug, kg: number) => { const w = clamp(kg, 3, 120); const f = (p: [number, number]) => Math.min(p[1], p[0] * w); return { start: f(d.start), top: f(d.top), startCap: d.start[0] * w >= d.start[1], topCap: d.top[0] * w >= d.top[1] }; };

/* ───────── children: the hunt ───────── */
export type CauseId = 'coarct' | 'renovasc' | 'kidney' | 'nf1' | 'steroid' | 'thyroid' | 'apnea' | 'drug' | 'primary';
export interface Cause { id: CauseId; name: string; age: [number, number]; story: string; finds: Record<string, string>; test: string; why: string }
export const CAUSES: Cause[] = [
  { id: 'coarct', name: 'Coarctation of the aorta', age: [3, 12], story: 'Legs tire early at soccer.', finds: { thighF: 'Pulses in the legs are weak and late; leg pressure is 24 mmHg LOWER than the arm.', upperBack: 'Soft murmur between the shoulder blades.' }, test: 'Echocardiogram', why: 'Leg pressure is normally 10 to 20 mmHg higher than the arm. Lower means the aorta is narrow above the legs.' },
  { id: 'renovasc', name: 'Renal artery narrowing', age: [1, 11], story: 'Premature baby with an umbilical artery catheter. Pressure is stage 2.', finds: { abdomen: 'A soft whoosh over the upper belly, beside the midline.' }, test: 'Kidney artery imaging (Doppler, then CT or MR angiography)', why: 'A narrow renal artery makes the kidney release renin. High numbers in a small, lean child fit.' },
  { id: 'kidney', name: 'Kidney disease', age: [2, 12], story: 'Many fevers without a source as a toddler. Still wets the bed at night.', finds: { ankle: 'The socks leave a deep mark: mild swelling.', cheeks: 'Puffy around the eyes in the morning; pale.' }, test: 'Urinalysis, creatinine, kidney ultrasound', why: 'Scarred or inflamed kidneys are the most common secondary cause in children.' },
  { id: 'nf1', name: 'Neurofibromatosis type 1', age: [4, 11], story: 'Mother has “many birthmarks”.', finds: { lowerBack: 'Seven flat, light-brown spots over 5 mm.', axilla: 'Tiny freckles in the armpits.' }, test: 'Kidney artery imaging; metanephrines if spells', why: 'Neurofibromatosis brings narrow renal arteries, a narrow mid-aorta and pheochromocytoma.' },
  { id: 'steroid', name: 'Too much cortisol or steroid medicine', age: [5, 16], story: 'Height has stalled for a year while weight climbs. Asthma treated with many steroid courses.', finds: { cheeks: 'Round, red face.', abdomen: 'Wide purple stretch marks.' }, test: 'List every steroid; then cortisol tests', why: 'Common obesity comes with normal or tall growth. Weight up with height stalled points to cortisol.' },
  { id: 'thyroid', name: 'Overactive thyroid', age: [8, 17], story: 'Grades fell, sleeps badly, always hot, losing weight.', finds: { neck: 'Smooth, enlarged thyroid.', palm: 'Warm, moist, with a fine tremor; pulse 118.' }, test: 'TSH and free T4', why: 'Systolic pressure and pulse rise together, with a wide pulse pressure.' },
  { id: 'apnea', name: 'Sleep apnea', age: [4, 15], story: 'Snores every night, with pauses. Hard to wake, restless in class.', finds: { midface: 'Breathes through the mouth; large tonsils nearly touch.' }, test: 'Overnight sleep study', why: 'Repeated airway closure raises pressure by day and night, and removes the night dip.' },
  { id: 'drug', name: 'A medicine or substance', age: [7, 17], story: 'New stimulant 6 weeks ago, plus a cold remedy with pseudoephedrine and two energy drinks a day.', finds: { palm: 'Cool, slightly sweaty; pulse 104.' }, test: 'Remove what can go, repeat the pressure', why: 'Stimulants, decongestants, caffeine, steroids and birth control pills can all raise pressure. Ask before testing.' },
  { id: 'primary', name: 'Primary hypertension', age: [9, 17], story: 'Father and grandmother take blood pressure pills. BMI at the 97th percentile. Growing well.', finds: { nape: 'Dark, velvety skin at the back of the neck.' }, test: 'Basic tests only: urinalysis, electrolytes, creatinine, lipids, A1c, liver enzymes', why: 'Age 6 or more, family history or obesity, and nothing else on history or exam: no wide search is needed.' },
];
export function huntCase(seed: number) { const c = CAUSES[(seed * 4 + Math.floor(seed / 9)) % CAUSES.length]; const R = rng(seed * 7 + 3); const age = c.age[0] + Math.floor(R() * (c.age[1] - c.age[0] + 1)); const others = CAUSES.filter((x) => x.id !== c.id); const opts = [c]; while (opts.length < 4) { const o = pick(R, others); if (!opts.includes(o)) opts.push(o); } opts.sort((a, b) => a.name.localeCompare(b.name)); return { c, age, opts }; }

export const TESTS: SelfTest[] = [
  ['mean arterial pressure 120/80', meanArterial(120, 80), 93.33, 0.01],
  ['home average drops day 1', homeMean([{ day: 1, slot: 'am', n: 1, s: 150, d: 90 }, { day: 2, slot: 'am', n: 1, s: 130, d: 80 }, { day: 3, slot: 'am', n: 1, s: 134, d: 84 }], true)[0], 132, 0.001],
  ['stage by the higher number: 128/92 is stage 2', ['normal', 'elevated', 'stage1', 'stage2'].indexOf(usStage(128, 92)), 3, 0],
  ['128/76 elevated in the US', ['normal', 'elevated', 'stage1', 'stage2'].indexOf(usStage(128, 76)), 1, 0],
  ['AAP table: boy 6 y, 118.9 cm, 95th systolic', aapCuts(6, 'boy', 118.9).s95, 111, 0],
  ['AAP table: girl 12 y, 154.8 cm, 90th systolic', aapCuts(12, 'girl', 155).s90, 118, 0],
  ['boy 6 y stage 2 starts at 95th + 12', kidCuts(6, 'boy', 119).s2[0], 123, 0],
  ['night dip 140 to 119', dipPct(140, 119), 15, 0.001],
  ['PREVENT worked example, woman 50', prevent10({ female: true, age: 50, tc: 240, hdl: 55, sbp: 160, bpTx: true, statin: false, dm: false, smoker: false, egfr: 90 }), 5.4, 0.06],
  ['extra-large arm in a regular cuff, true 125', labReading({ s: 125, d: 75, arm: 44, cuff: 'regular', pos: 'desk', slips: [], size: 'lo' }).s, 145, 0.6],
  ['SPRINT standard group per 1,000 at 3.33 y', per1000(354 / 4683, 3.33, 3.33), 75.6, 0.05],
  ['lisinopril start at 30 kg', kidDose(KID_DRUGS[0], 30).start, 2.1, 0.001],
  ['lisinopril start is capped at 5 mg', kidDose(KID_DRUGS[0], 90).start, 5, 0.001],
];
