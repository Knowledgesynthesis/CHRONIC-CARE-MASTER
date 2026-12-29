import { clamp, normals } from '@/lib/longrun';
import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// Asthma: diagnosis, control, steps. Pure functions; every generated patient and simulated year is a teaching model.
export { clamp };
export const round = (v: number, d = 0) => { const k = 10 ** d; return Number.isFinite(v) ? Math.round(v * k) / k : 0; };
const pickOf = <T>(R: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];
const between = (R: () => number, a: number, b: number) => a + (b - a) * R();

/* ───────── reference values: GLI Global 2022, spline table thinned to 28 ages (error under 0.5%) ───────── */
export type Sex = 'M' | 'F';
type Param = 'FEV1' | 'FVC' | 'RATIO';
const AGES = [5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,25,30,35,40,45,50,55,60,65,70,75,80];
const SPL: Record<string, { m: number[]; s: number[] }> = {
  M_FEV1: { m: [-0.083,-0.0766,-0.0745,-0.0748,-0.0757,-0.0725,-0.0618,-0.0417,-0.0146,0.0169,0.0491,0.0787,0.1035,0.123,0.1373,0.1466,0.1472,0.1212,0.0938,0.0663,0.0352,-0.0019,-0.045,-0.0924,-0.1418,-0.1908,-0.2381,-0.2831], s: [0.1009,0.0723,0.0494,0.0308,0.0156,0.0031,-0.0074,-0.0161,-0.0236,-0.0299,-0.0352,-0.0398,-0.0435,-0.0466,-0.049,-0.0509,-0.0528,-0.0464,-0.0352,-0.0214,-0.0061,0.0096,0.0254,0.0406,0.0552,0.069,0.082,0.0942] },
  M_FVC: { m: [-0.0414,-0.0405,-0.0428,-0.0466,-0.0498,-0.0502,-0.0461,-0.037,-0.0234,-0.0064,0.0124,0.0311,0.0485,0.064,0.0769,0.0869,0.1047,0.0947,0.077,0.056,0.0311,0.0015,-0.0318,-0.0675,-0.1039,-0.1394,-0.1735,-0.2059], s: [0.0807,0.0573,0.0386,0.0236,0.0114,0.0015,-0.0067,-0.0135,-0.0192,-0.0239,-0.0279,-0.0312,-0.0339,-0.0361,-0.0379,-0.0392,-0.0406,-0.0355,-0.0268,-0.016,-0.0042,0.0078,0.0198,0.0313,0.0423,0.0527,0.0625,0.0718] },
  M_RATIO: { m: [-0.0315,-0.0321,-0.0312,-0.0284,-0.025,-0.0202,-0.0126,-0.0027,0.0083,0.0188,0.0278,0.0347,0.0393,0.0419,0.043,0.0429,0.034,0.0225,0.0126,0.0036,-0.0048,-0.0124,-0.0196,-0.0264,-0.0327,-0.0388,-0.0445,-0.0498], s: [0.0426,0.045,0.0443,0.0417,0.0368,0.0308,0.0266,0.0246,0.0242,0.0244,0.0244,0.0235,0.0216,0.0187,0.0148,0.0103,-0.0151,-0.0341,-0.0379,-0.0261,-0.001,0.0338,0.0744,0.1181,0.1623,0.2055,0.2467,0.2858] },
  F_FEV1: { m: [-0.1555,-0.1389,-0.1234,-0.1065,-0.0868,-0.0637,-0.038,-0.0112,0.015,0.0391,0.0603,0.0781,0.0925,0.1038,0.1123,0.1184,0.1276,0.1218,0.1089,0.088,0.0587,0.022,-0.0201,-0.0652,-0.1116,-0.1576,-0.2024,-0.2455], s: [0.1562,0.105,0.067,0.0394,0.0199,0.0066,-0.0026,-0.0092,-0.0141,-0.0182,-0.0217,-0.0251,-0.0283,-0.0316,-0.035,-0.0384,-0.0544,-0.0639,-0.0632,-0.0527,-0.0348,-0.0123,0.0123,0.0372,0.0616,0.0849,0.1069,0.1277] },
  F_FVC: { m: [-0.0994,-0.0882,-0.0788,-0.0697,-0.0596,-0.048,-0.0352,-0.0214,-0.0073,0.0066,0.0198,0.0319,0.0428,0.0524,0.0608,0.0679,0.0899,0.0966,0.092,0.0771,0.0532,0.0222,-0.0131,-0.0505,-0.0884,-0.1254,-0.1611,-0.195], s: [0.1345,0.091,0.0589,0.0361,0.0205,0.0102,0.0033,-0.0015,-0.0052,-0.0084,-0.0116,-0.0148,-0.0184,-0.0222,-0.0262,-0.0305,-0.0513,-0.0645,-0.0659,-0.0561,-0.038,-0.0148,0.0108,0.0366,0.0618,0.086,0.1088,0.1305] },
  F_RATIO: { m: [-0.0474,-0.0448,-0.0405,-0.0337,-0.0256,-0.0163,-0.0055,0.0058,0.0164,0.0253,0.032,0.0367,0.0396,0.0411,0.0415,0.0411,0.0326,0.0219,0.0118,0.0025,-0.0048,-0.01,-0.0139,-0.0173,-0.0206,-0.024,-0.0272,-0.0302], s: [0.0607,0.0518,0.0436,0.036,0.0289,0.0223,0.0164,0.0112,0.0067,0.0025,-0.0012,-0.0047,-0.008,-0.0109,-0.0136,-0.0161,-0.0254,-0.0295,-0.0275,-0.0186,-0.0028,0.0188,0.0442,0.0716,0.0997,0.1274,0.1542,0.1795] },
};
const COEF: Record<string, { m: [number, number, number]; s: [number, number]; L: (age: number) => number }> = {
  M_FEV1: { m: [-11.399108, 2.462664, -0.011394], s: [-2.256278, 0.080729], L: () => 1.22703 },
  M_FVC: { m: [-12.629131, 2.727421, 0.009174], s: [-2.195595, 0.068466], L: () => 0.9346 },
  M_RATIO: { m: [1.022608, -0.218592, -0.027586], s: [-2.882025, 0.068889], L: (a) => 3.8243 - 0.3328 * Math.log(a) },
  F_FEV1: { m: [-10.901689, 2.385928, -0.076386], s: [-2.364047, 0.129402], L: () => 1.21388 },
  F_FVC: { m: [-12.055901, 2.621579, -0.035975], s: [-2.310148, 0.120428], L: () => 0.899 },
  F_RATIO: { m: [0.9189568, -0.1840671, -0.0461306], s: [-3.171582, 0.144358], L: (a) => 6.649 - 0.992 * Math.log(a) },
};
export interface Ref { M: number; lln: number }
export function gli(p: Param, sex: Sex, ageIn: number, ht: number): Ref {
  const age = clamp(ageIn, 5, 80), h = clamp(ht, 90, 210); const key = `${sex}_${p}`; const c = COEF[key], t = SPL[key];
  let i = AGES.findIndex((a) => a > age) - 1; if (i < 0) i = AGES.length - 2;
  const f = clamp((age - AGES[i]) / (AGES[i + 1] - AGES[i]), 0, 1); const at = (x: number[]) => x[i] + f * (x[i + 1] - x[i]);
  const M = Math.exp(c.m[0] + c.m[1] * Math.log(h) + c.m[2] * Math.log(age) + at(t.m)); const S = Math.exp(c.s[0] + c.s[1] * Math.log(age) + at(t.s)); const L = c.L(age);
  return { M, lln: M * Math.pow(Math.max(0.01, 1 - 1.645 * L * S), 1 / L) };
}

/* ───────── bronchodilator response, three rules ───────── */
export interface Bdr { ml: number; pctBase: number; pctPred: number; gina: boolean; ers: boolean }
/** GINA: from 18 years 12% of baseline AND 200 mL; 6 to 17 years 12% of predicted. ERS/ATS 2022: more than 10% of predicted. */
export function bdr(pre: number, post: number, pred: number, child: boolean): Bdr {
  const ml = Math.round((post - pre) * 1000); const pctBase = pre > 0 ? (100 * (post - pre)) / pre : 0; const pctPred = pred > 0 ? (100 * (post - pre)) / pred : 0;
  return { ml, pctBase, pctPred, gina: child ? pctPred >= 12 : pctBase >= 12 && ml >= 200, ers: pctPred > 10 };
}

/* ───────── generated spirometry ───────── */
export type Kind = 'asthma' | 'masked' | 'normal' | 'fixed' | 'low' | 'ilo';
export type NextStep = 'treat' | 'later' | 'fixed' | 'volumes' | 'throat';
export interface Blow { fev1: number; fvc: number }
export interface SpiroPt { seed: number; sex: Sex; age: number; ht: number; child: boolean; kind: Kind; story: string; pre: Blow; post: Blow; pred: { fev1: number; fvc: number; ratio: number; llnRatio: number; llnFev1: number }; obstructed: boolean; responsive: boolean; next: NextStep; d1: Bdr; dC: Bdr }
const STORY: Record<Kind, string[]> = {
  asthma: ['Cough and wheeze that come and go, worse at night and with colds.', 'Chest tightness on most mornings this month, clear on some days.', 'Wheeze when running and around cats.'],
  masked: ['Wheeze in spring only, feels well on the test day.', 'Night cough for two months, a parent with asthma.'],
  normal: ['Wheezed twice last month, no symptoms today.', 'Chest tightness after sport, none this week.'],
  fixed: ['Breathless on stairs every day for three years, 35 pack-years.', 'Daily cough and phlegm, smoked for 40 years.'],
  low: ['Breathless on hills, getting slowly worse, dry crackles at both bases.', 'Short of breath for a year, no wheeze, no day better than another.'],
  ilo: ['Sudden noisy breathing in during races, gone within minutes of stopping, albuterol does nothing.', 'Throat tightness at swim meets, noise on breathing in.'],
};
export const NEXT_OF: Record<Kind, NextStep> = { asthma: 'treat', masked: 'treat', normal: 'later', fixed: 'fixed', low: 'volumes', ilo: 'throat' };
export function spiroPt(seed: number): SpiroPt {
  const R = rng(seed * 7919 + 13); const kinds: Kind[] = ['asthma', 'normal', 'fixed', 'asthma', 'ilo', 'low', 'masked'];
  const kind = kinds[((Math.floor(seed) * 3) % 7 + 7) % 7]; const sex: Sex = R() < 0.5 ? 'M' : 'F';
  const age = Math.round(kind === 'fixed' ? between(R, 52, 74) : kind === 'low' ? between(R, 45, 75) : kind === 'ilo' ? between(R, 13, 19) : R() < 0.55 ? between(R, 7, 16) : between(R, 20, 55));
  const ht = Math.round(age < 18 ? clamp(77 + 6.1 * age + (age > 13 && sex === 'F' ? -4 * (age - 13) : 0) + between(R, -5, 5), 110, 182) : (sex === 'M' ? 177 : 164) + between(R, -8, 8));
  const child = age < 18; const p1 = gli('FEV1', sex, age, ht), pc = gli('FVC', sex, age, ht), pr = gli('RATIO', sex, age, ht);
  let ratio = pr.M * between(R, 0.98, 1.02), fev1 = p1.M * between(R, 0.94, 1.06), up = between(R, 0.005, 0.035);
  if (kind === 'asthma') { ratio = pr.lln - between(R, 0.04, 0.12); fev1 = p1.M * between(R, 0.56, 0.76); up = Math.max(between(R, 0.17, 0.27), 0.3 / fev1, (0.14 * p1.M) / fev1); }
  if (kind === 'masked') { ratio = (pr.M + 2 * pr.lln) / 3; fev1 = p1.M * between(R, 0.83, 0.89); up = Math.max(between(R, 0.15, 0.18), 0.24 / fev1, (0.135 * p1.M) / fev1); }
  if (kind === 'fixed') { ratio = pr.lln - between(R, 0.07, 0.16); fev1 = p1.M * between(R, 0.48, 0.68); up = between(R, 0.02, 0.06); }
  if (kind === 'low') { fev1 = p1.M * between(R, 0.6, 0.7); ratio = Math.min(0.93, pr.M + 0.05); }
  const pre: Blow = { fev1: round(fev1, 2), fvc: round(fev1 / ratio, 2) };
  const responds = kind === 'asthma' || kind === 'masked'; const f2 = round(pre.fev1 * (1 + up), 2);
  const post: Blow = { fev1: f2, fvc: round(responds ? Math.max(pre.fvc * 1.03, f2 / Math.min(0.94, ratio + (kind === 'asthma' ? 0.07 : 0.05))) : pre.fvc * 1.01, 2) };
  const d1 = bdr(pre.fev1, post.fev1, p1.M, child), dC = bdr(pre.fvc, post.fvc, pc.M, child);
  return { seed, sex, age, ht, child, kind, story: pickOf(R, STORY[kind]), pre, post, pred: { fev1: p1.M, fvc: pc.M, ratio: pr.M, llnRatio: pr.lln, llnFev1: p1.lln }, obstructed: pre.fev1 / pre.fvc < pr.lln, responsive: d1.gina || (!child && dC.gina), next: NEXT_OF[kind], d1, dC };
}
/** A forced breath out as a fast and a slow emptying part, fitted so that the volume at 1 second is the FEV1. */
export function lungModel(b: Blow) {
  const r = clamp(b.fvc > 0 ? b.fev1 / b.fvc : 0.8, 0.34, 0.97); const slowT = 2.6; const slow = 1 - Math.exp(-1 / slowT); const fast = Math.max(0.892, Math.min(0.985, r + 0.03)); const fastT = -1 / Math.log(1 - fast);
  const w = clamp((r - slow) / (fast - slow), 0, 1);
  const vol = (t: number) => (t <= 0 ? 0 : b.fvc * (w * (1 - Math.exp(-t / fastT)) + (1 - w) * (1 - Math.exp(-t / slowT))));
  const flow = (t: number) => b.fvc * ((w / fastT) * Math.exp(-t / fastT) + ((1 - w) / slowT) * Math.exp(-t / slowT)) * (1 - Math.exp(-vol(t) / (0.045 * b.fvc)));
  return { vol, flow };
}
export function curves(b: Blow, flatIn = false) {
  const m = lungModel(b); const ts = Array.from({ length: 90 }, (_, i) => 8 * Math.pow(i / 89, 2.2));
  const fv = ts.map((t) => [m.vol(t), m.flow(t)] as [number, number]); const vt = ts.map((t) => [t, m.vol(t)] as [number, number]); const pef = Math.max(...fv.map((p) => p[1])); const V = fv[fv.length - 1][0];
  const depth = pef * 0.72; const ins = Array.from({ length: 31 }, (_, i) => { const x = i / 30; const y = Math.sqrt(Math.max(0, 1 - (2 * x - 1) ** 2)) * depth; return [V * (1 - x), -(flatIn ? Math.min(y, depth * 0.3) : y)] as [number, number]; });
  return { fv, vt, ins, pef, end: V };
}

/* ───────── peak flow diary ───────── */
export type PefKind = 'steady' | 'dips' | 'work' | 'virus';
export interface PefDiary { child: boolean; who: string; best: number; days: [number, number][]; kind: PefKind; avg: number; cut: number; asthma: boolean }
/** Daily variability in percent: (high - low) / mean of the two. */
export const dayVar = (a: number, b: number) => { const m = (a + b) / 2; return m > 0 ? (100 * Math.abs(a - b)) / m : 0; };
export const pefVar = (days: [number, number][]) => (days.length ? days.reduce((s, d) => s + dayVar(d[0], d[1]), 0) / days.length : 0);
export function pefDiary(seed: number): PefDiary {
  const R = rng(seed * 104729 + 5), N = normals(seed * 31 + 7); const kind = (['dips', 'work', 'steady', 'virus'] as PefKind[])[((Math.floor(seed) * 3 + 1) % 4 + 4) % 4];
  const child = kind === 'work' ? false : R() < 0.55; const best = Math.round((child ? between(R, 230, 340) : between(R, 400, 560)) / 10) * 10; const hit = 5 + Math.floor(R() * 3);
  const jobs = ['a baker', 'a spray painter', 'a hairdresser', 'a cabinet maker'];
  const who = child ? `A ${7 + Math.floor(R() * 8)}-year-old, two weeks of morning and evening readings.` : kind === 'work' ? `Age ${24 + Math.floor(R() * 25)}, works Monday to Friday as ${pickOf(R, jobs)}.` : `Age ${22 + Math.floor(R() * 40)}, works Monday to Friday as ${pickOf(R, [...jobs, 'a teacher', 'a driver'])}.`;
  const days = Array.from({ length: 14 }, (_, d): [number, number] => {
    let a = 0.95, b = 0.97; const wd = d % 7 < 5;
    if (kind === 'dips') { a = 0.74 + 0.04 * Math.sin(d); b = 0.95; }
    if (kind === 'work') { a = wd ? 0.93 - 0.02 * (d % 7) : 0.95; b = wd ? 0.74 - 0.015 * (d % 7) : 0.98; }
    if (kind === 'virus') { const k = d - hit; const drop = k < 0 ? 0 : k < 3 ? 0.13 * (k + 1) : 0.39 * Math.pow(0.72, k - 2); a = 0.95 - drop; b = 0.97 - drop * 0.75; }
    const r5 = (v: number) => Math.round((best * clamp(v + 0.012 * N(), 0.35, 1.02)) / 5) * 5; return [r5(a), r5(b)];
  });
  const avg = pefVar(days), cut = child ? 13 : 10; return { child, who, best, days, kind, avg, cut, asthma: avg > cut || kind === 'virus' };
}

/* ───────── chance of asthma ───────── */
export interface Finding { id: string; label: string; sens: number; spec: number; note: string }
export const KID_TESTS: Finding[] = [
  { id: 'wheeze', label: 'Wheeze in the history', sens: 0.7, spec: 0.77, note: 'studies gave 55 to 86% and 64 to 90%; the middle is used' },
  { id: 'bdr', label: 'FEV1 up 12% or more after albuterol', sens: 0.35, spec: 0.9, note: 'specificity 90 to 98%; the lower figure is used' },
  { id: 'feno', label: 'FeNO 25 ppb or more', sens: 0.57, spec: 0.81, note: 'pooled' },
  { id: 'pef', label: 'Peak flow variability 12% or more', sens: 0.5, spec: 0.72, note: 'one study' },
  { id: 'exercise', label: 'FEV1 falls 10% or more after exercise', sens: 0.77, spec: 0.68, note: 'one study' },
];
export const ADULT_TESTS: Finding[] = [
  { id: 'ratio', label: 'FEV1/FVC under 77%', sens: 0.61, spec: 0.6, note: 'one study' },
  { id: 'feno', label: 'FeNO 40 ppb or more', sens: 0.61, spec: 0.82, note: 'pooled' },
  { id: 'eos', label: 'Eosinophils 5.9% or more', sens: 0.15, spec: 0.95, note: 'cut-off set for 95% specificity; the lowest sensitivity in the guideline is used' },
];
export const lr = (f: Finding, pos: boolean) => (pos ? f.sens / Math.max(0.01, 1 - f.spec) : (1 - f.sens) / Math.max(0.01, f.spec));
export const update = (p: number, k: number) => { const q = clamp(p, 0.001, 0.999); const o = (q / (1 - q)) * k; return o / (1 + o); };

/* ───────── four-week diary ───────── */
export type Level = 'well' | 'partly' | 'not';
export interface DayRow { sym: boolean; night: boolean; puffs: number; limit: boolean }
export interface ControlPt { who: string; child: boolean; days: DayRow[]; yes: boolean[]; level: Level; flags: string[]; ocs: number; cans: number; fev1: number; watch: string; next: string }
export const levelOf = (n: number): Level => (n <= 0 ? 'well' : n <= 2 ? 'partly' : 'not');
/** The four yes or no answers over 4 weeks: more than 2 days a week is more than 8 days in 28. */
export const fourAnswers = (d: DayRow[]) => [d.filter((x) => x.sym).length > 8, d.some((x) => x.night), d.filter((x) => x.puffs > 0).length > 8, d.some((x) => x.limit)];
const FLAGS = ['no steroid inhaler collected in 4 months', 'someone smokes at home', 'vapes', 'peanut allergy', 'body mass index 36', 'blocked nose all year, not treated', 'intubated for asthma at age 4', 'moved twice this year, no pharmacy'];
export function controlPt(seed: number): ControlPt {
  const R = rng(seed * 15485863 + 11); const want = [0, 4, 2, 1, 0, 3][((Math.floor(seed) % 6) + 6) % 6]; const child = R() < 0.55; const age = child ? 6 + Math.floor(R() * 11) : 20 + Math.floor(R() * 50);
  const on = [0, 1, 2, 3].map((i) => ({ i, r: R() })).sort((a, b) => a.r - b.r).slice(0, want).map((x) => x.i); const has = (i: number) => on.includes(i);
  const spread = (n: number) => { const s = new Set<number>(); let g = 0; while (s.size < n && g++ < 400) s.add(Math.floor(R() * 28)); return s; };
  const sd = spread(has(0) ? 11 + Math.floor(R() * 10) : 1 + Math.floor(R() * 5)), nd = spread(has(1) ? 1 + Math.floor(R() * 6) : 0), pd = spread(has(2) ? 11 + Math.floor(R() * 9) : 1 + Math.floor(R() * 5)), ld = spread(has(3) ? 1 + Math.floor(R() * 7) : 0);
  const days = Array.from({ length: 28 }, (_, d) => ({ sym: sd.has(d), night: nd.has(d), puffs: pd.has(d) ? 2 * (1 + Math.floor(R() * 3)) : 0, limit: ld.has(d) }));
  const ocs = R() < 0.4 ? 1 + Math.floor(R() * 2) : 0; const cans = has(2) ? 4 + Math.floor(R() * 9) : Math.floor(R() * 4); const fev1 = Math.round(R() < 0.25 ? between(R, 48, 59) : between(R, 72, 101));
  const extra = pickOf(R, FLAGS); const some = R() < 0.6; const flags: string[] = [];
  if (ocs) flags.push(`${ocs} severe attack${ocs > 1 ? 's' : ''} in the past year`); if (cans >= 3) flags.push(`${cans} albuterol canisters in the past year`); if (fev1 < 60) flags.push(`FEV1 ${fev1}% of predicted`); if (some) flags.push(extra);
  const yes = fourAnswers(days); const level = levelOf(yes.filter(Boolean).length); if (level === 'not') flags.push('symptoms not controlled');
  const next = level !== 'well' ? 'Before any step up: watch the inhaler being used, count the refills, ask about smoke, nose and work. Step up only if these are right. Review in 1 to 3 months.' : flags.length ? 'Symptoms are quiet but the risk is not. Treat the risk factor, keep the steroid inhaler going and do not step down yet.' : 'Controlled and low risk. If this has lasted 3 months, step down is a fair talk to have.';
  return { who: child ? `A ${age}-year-old` : `Age ${age}`, child, days, yes, level, flags, ocs, cans, fev1, watch: some ? extra : 'nothing else found', next };
}
export type Act = 'well' | 'low' | 'very';
/** Asthma Control Test, 5 to 25. */
export const actBand = (s: number): Act => (s >= 20 ? 'well' : s >= 16 ? 'low' : 'very');

/* ───────── old severity table and the GINA start ───────── */
export interface SevIn { child: boolean; dayWk: number; allDay: boolean; nights: number; fev1: number; ocs: number }
export const SEV_NAMES = ['intermittent', 'mild persistent', 'moderate persistent', 'severe persistent'];
export function eprRows(x: SevIn) {
  const day = x.allDay && x.dayWk >= 7 ? 3 : x.dayWk >= 7 ? 2 : x.dayWk > 2 ? 1 : 0; const night = x.nights >= 26 ? 3 : x.nights > 4 ? 2 : x.nights > 2 ? 1 : 0; const lung = x.fev1 < 60 ? 3 : x.fev1 <= 80 ? 2 : 0; const risk = x.ocs >= 2 ? 1 : 0;
  return { day, night, lung, risk, worst: Math.max(day, night, lung, risk) };
}
export function ginaStart(x: SevIn) {
  const night = x.nights >= 4, low = x.fev1 < 80, bad = low || x.ocs > 0; const c = x.child;
  if ((x.dayWk >= 7 || night) && bad) return { n: 4, t: c ? 'Step 4: budesonide-formoterol 80/4.5, 1 puff twice a day plus 1 as needed, or a medium-dose ICS-LABA plus a reliever. Ask a specialist.' : 'Step 4: budesonide-formoterol 160/4.5, 2 puffs twice a day plus 1 as needed.', why: 'daily symptoms or weekly night waking, with low lung function or a recent attack' };
  if (x.dayWk >= 4 || night || low) return { n: 3, t: c ? 'Step 3: budesonide-formoterol 80/4.5, 1 puff once a day plus 1 as needed, or a low-dose ICS-LABA, or a medium-dose ICS.' : 'Step 3: budesonide-formoterol 160/4.5, 1 puff once or twice a day plus 1 as needed.', why: 'symptoms on most days, weekly night waking or low lung function' };
  if (c && x.dayWk > 2) return { n: 2, t: 'Step 2: a low-dose ICS every day, with a reliever as needed.', why: 'symptoms on 3 days a week' };
  return { n: 1, t: c ? 'Step 1: low-dose ICS-formoterol as needed, or an ICS puff with every albuterol dose.' : 'Steps 1 and 2: budesonide-formoterol 160/4.5, 1 puff as needed, nothing daily.', why: c ? 'symptoms on 2 days a week or fewer' : 'symptoms on fewer than 4 days a week and normal lung function' };
}

/* ───────── canisters ───────── */
export const canisters = (puffsWeek: number, size = 200) => (size > 0 ? (Math.max(0, puffsWeek) * 52) / size : 0);
export interface UseBand { from: number; label: string; attack: number; death: number; ci: [string, string] }
export const USE_BANDS: UseBand[] = [
  { from: 0, label: '0 to 2', attack: 1, death: 1, ci: ['reference', 'reference'] },
  { from: 3, label: '3 to 5', attack: 1.26, death: 1.26, ci: ['1.24 to 1.28', '1.14 to 1.39'] },
  { from: 6, label: '6 to 10', attack: 1.44, death: 1.67, ci: ['1.41 to 1.46', '1.49 to 1.87'] },
  { from: 11, label: '11 or more', attack: 1.77, death: 2.35, ci: ['1.72 to 1.83', '2.02 to 2.72'] },
];
export const useBand = (cans: number) => [...USE_BANDS].reverse().find((b) => cans >= b.from) ?? USE_BANDS[0];
/** Share of the prescribed controller that was collected, in percent, at most 100. */
export const covered = (inhalers: number, doses: number, perDay: number) => (perDay > 0 ? Math.min(100, (100 * inhalers * doses) / (perDay * 365)) : 0);

/* ───────── a year of visits ───────── */
export interface Plan { id: string; track: 0 | 1 | 2; step: number; adult: string; kid: string; attack: number; sym: number; maint: number; kidMaint: number }
export const PLANS: Plan[] = [
  { id: 'saba', track: 0, step: 0, adult: 'Albuterol alone', kid: 'Albuterol alone', attack: 1, sym: 0, maint: 0, kidMaint: 0 },
  { id: 'air', track: 1, step: 1, adult: 'Budesonide-formoterol as needed', kid: 'Budesonide-formoterol 80/4.5 as needed', attack: 0.42, sym: 0.45, maint: 0, kidMaint: 0 },
  { id: 'mart3', track: 1, step: 3, adult: 'Low-dose MART', kid: 'MART, 1 puff a day', attack: 0.28, sym: 0.72, maint: 400, kidMaint: 100 },
  { id: 'mart4', track: 1, step: 4, adult: 'Medium-dose MART', kid: 'MART, 1 puff twice a day', attack: 0.2, sym: 0.85, maint: 800, kidMaint: 200 },
  { id: 'ics', track: 2, step: 2, adult: 'Low-dose ICS daily', kid: 'Low-dose ICS daily', attack: 0.44, sym: 0.6, maint: 400, kidMaint: 200 },
  { id: 'laba3', track: 2, step: 3, adult: 'Low-dose ICS-LABA', kid: 'Low-dose ICS-LABA', attack: 0.4, sym: 0.72, maint: 400, kidMaint: 200 },
  { id: 'laba4', track: 2, step: 4, adult: 'Medium-dose ICS-LABA', kid: 'Medium-dose ICS-LABA', attack: 0.3, sym: 0.85, maint: 800, kidMaint: 400 },
];
export const planOf = (id: string) => PLANS.find((p) => p.id === id) ?? PLANS[0];
export interface SimPt { id: string; name: string; who: string; child: boolean; base: number; attacks: number; adh: number; tech: number; pollen: number; virus: number }
export const SIM_PTS: SimPt[] = [
  { id: 'mia', name: 'Mia, 9', who: 'Wheezes with colds, two emergency visits since school started. Albuterol only.', child: true, base: 2.4, attacks: 4, adh: 0.6, tech: 0.6, pollen: 0.5, virus: 2.2 },
  { id: 'luis', name: 'Luis, 34', who: 'Roofer, tight chest most weeks, worse in spring. Albuterol only, 7 canisters last year.', child: false, base: 3.6, attacks: 4, adh: 0.55, tech: 0.7, pollen: 1.8, virus: 1.1 },
  { id: 'ruth', name: 'Ruth, 61', who: 'Symptoms daily, one hospital stay. Albuterol only since her insurance changed.', child: false, base: 6, attacks: 6, adh: 0.8, tech: 0.5, pollen: 0.4, virus: 1.4 },
];
export interface Quarter { plan: string; checked: boolean }
export interface SimYear { weeks: [number, number][]; attacks: { w: number; why: string }[]; ics: number; ocs: number; perQ: { sym: number; attacks: number }[] }
/** Use of the inhaler, 0 to 1: how much of the prescribed effect arrives. An as-needed steroid still arrives with every reliever puff. */
export const reach = (p: SimPt, plan: Plan, checked: boolean) => { const tech = checked ? 1 : p.tech, adh = checked ? Math.min(0.95, p.adh + 0.25) : p.adh; return plan.track === 0 ? 1 : plan.track === 1 ? tech * (0.5 + 0.5 * adh) + (1 - tech) * 0.4 : tech * adh; };
export function simYear(p: SimPt, qs: Quarter[], seed = 3): SimYear {
  const R = rng(seed * 991 + p.attacks * 17 + p.name.length), N = normals(seed * 77 + p.name.length); const n = p.attacks;
  const slots = p.pollen > 1 ? [6, 16, 20, 44, 3, 48] : [5, 37, 41, 47, 10, 19]; const order = Array.from({ length: n }, (_, i) => ({ i, r: R() })).sort((a, b) => a.r - b.r).map((x) => x.i);
  const ev = Array.from({ length: n }, (_, i) => ({ w: slots[i % slots.length], u: (order[i] + 0.5) / n })); const attacks: SimYear['attacks'] = []; const weeks: [number, number][] = []; let ics = 0; const perQ: SimYear['perQ'] = [];
  const total = qs.length * 13; let hit = -9;
  for (let w = 0; w < total; w++) {
    const q = Math.floor(w / 13); const plan = planOf(qs[q].plan), k = reach(p, plan, qs[q].checked); perQ[q] ??= { sym: 0, attacks: 0 };
    const season = 1 + p.pollen * 0.5 * Math.exp(-(((w - 17) / 5) ** 2)) + p.virus * 0.35 * (Math.exp(-(((w - 39) / 4) ** 2)) + Math.exp(-(((w - 4) / 5) ** 2)));
    const e = ev.find((x) => x.w === w); if (e && e.u < 1 - (1 - plan.attack) * k) { attacks.push({ w, why: w >= 13 && w < 24 && p.pollen > 1 ? 'pollen' : 'a cold' }); hit = w; perQ[q].attacks++; }
    const s = clamp(p.base * season * (1 - plan.sym * k) + (w - hit < 3 ? 2.5 : 0) + 0.35 * N(), 0, 7); weeks.push([w, round(s, 1)]); perQ[q].sym += s / 13;
    ics += (p.child ? plan.kidMaint : plan.maint) * 7 * (qs[q].checked ? Math.min(0.95, p.adh + 0.25) : p.adh) + (plan.track === 1 ? s * 1.5 * (p.child ? 100 : 200) : 0);
  }
  return { weeks, attacks, ics: Math.round(ics / 1000), ocs: attacks.length * (p.child ? 120 : 200), perQ };
}
export interface Advice { move: 'up' | 'down' | 'stay' | 'check' | 'switch'; title: string; why: string }
export function advise(p: SimPt, qs: Quarter[], y: SimYear): Advice {
  const q = qs.length - 1; const last = y.perQ[q] ?? { sym: 0, attacks: 0 }; const plan = planOf(qs[q].plan); const poor = last.sym > 2 || last.attacks > 0;
  if (plan.track === 0) return { move: 'switch', title: 'Stop treating with albuterol alone', why: 'Every step of asthma treatment contains an inhaled steroid. Albuterol alone leaves the inflammation and the attacks.' };
  if (poor && !qs[q].checked) return { move: 'check', title: 'Check the inhaler before you step up', why: `${last.sym.toFixed(1)} symptom days a week${last.attacks ? ' and an attack' : ''}. Technique and missed doses come first: a higher dose of a drug that does not arrive changes nothing.` };
  if (poor && plan.step >= 4) return { move: 'stay', title: 'Top of this ladder: refer', why: 'Still not controlled on a medium dose with a good technique. This is difficult-to-treat asthma: look again at the diagnosis, add a LAMA, ask a specialist.' };
  if (poor) return { move: 'up', title: 'Step up', why: `The inhaler is used well and there are still ${last.sym.toFixed(1)} symptom days a week${last.attacks ? ' and an attack' : ''}. One step up, then review in 1 to 3 months.` };
  const quiet = [...y.perQ].reverse().findIndex((x) => x.sym > 2 || x.attacks > 0); const months = (quiet < 0 ? y.perQ.length : quiet) * 3; const nextQ = (q + 1) % 4;
  if (plan.step > 1 && months >= 3 && nextQ !== 3 && !(nextQ === 1 && p.pollen > 1)) return { move: 'down', title: 'Controlled for 3 months: one step down is fair', why: 'Cut the steroid dose by 25 to 50%, never to nothing, keep the plan for bad days and look again in 3 months.' };
  if (plan.step > 1 && months >= 3) return { move: 'stay', title: 'Controlled, but wait', why: nextQ === 1 ? 'Pollen season is about to start. Step down after it.' : 'The season of colds is starting. Step down after it.' };
  return { move: 'stay', title: 'Stay here', why: 'Controlled on the lowest step that still contains a steroid. Keep the reliever with the steroid in it.' };
}
/** The next rung on the same track. */
export const rung = (id: string, dir: 1 | -1) => { const p = planOf(id); const l = PLANS.filter((x) => x.track === p.track).sort((a, b) => a.step - b.step); const i = l.findIndex((x) => x.id === id) + dir; return i >= 0 && i < l.length ? l[i].id : null; };

/* ───────── exact regimens ───────── */
export type AgeBand = '6' | '12' | '18';
export type Device = 'bf' | 'icssaba' | 'sep' | 'aero';
export interface Regimen { am: number; pm: number; prn: number; limit: number; drug: string; daily: string; asNeeded: string; note: string; off?: boolean; src: string }
export function regimen(age: AgeBand, dev: Device, step: 1 | 2 | 3 | 4, ): Regimen | { stop: string } {
  const kid = age === '6';
  if (dev === 'bf') {
    const am = step <= 2 ? 0 : kid ? 1 : step === 3 ? 1 : 2, pm = step <= 2 ? 0 : kid ? (step === 3 ? 0 : 1) : step === 3 ? 1 : 2;
    return { am, pm, prn: 1, limit: kid ? 8 : 12, drug: kid ? 'Budesonide-formoterol 80/4.5' : 'Budesonide-formoterol 160/4.5', daily: am + pm ? `${am} puff${am > 1 ? 's' : ''} ${pm ? 'morning and evening' : 'once a day'}` : 'nothing daily', asNeeded: '1 puff when symptoms come, again after a few minutes if needed', note: step === 3 && !kid ? 'Once a day is also a Step 3 dose.' : step <= 2 && kid ? 'New in GINA 2026 at Step 1. The trial in children used 2 puffs of a 50/3 inhaler each time.' : 'One inhaler does both jobs.', off: true, src: 'aa-gina25' };
  }
  if (dev === 'icssaba') {
    if (age !== '18') return { stop: 'Albuterol-budesonide in one inhaler is labeled for adults only. The label says that it is not established from 4 to 17 years.' };
    return { am: 0, pm: 0, prn: 2, limit: 12, drug: 'Albuterol-budesonide 90/80', daily: step === 1 ? 'nothing daily' : step === 2 ? 'low-dose ICS from another inhaler' : step === 3 ? 'low-dose ICS-LABA from another inhaler' : 'medium-dose ICS-LABA from another inhaler', asNeeded: '2 puffs when symptoms come', note: 'At most 6 doses, which is 12 puffs, in 24 hours. It replaces albuterol; it is not a twice-daily controller.', src: 'aa-airsupra' };
  }
  if (dev === 'aero') {
    if (kid) return { stop: 'Not established under 12 years. Use an inhaler with a pediatric label, or budesonide-formoterol 80/4.5 as GINA and the US guideline describe.' };
    if (step <= 2) return { stop: 'This inhaler is labeled for twice-daily use only. Steps 1 and 2 need an as-needed plan: choose another inhaler.' };
    return { am: 2, pm: 2, prn: 0, limit: 4, drug: step === 3 ? 'Budesonide-formoterol Aerosphere 80/4.8' : 'Budesonide-formoterol Aerosphere 160/4.8', daily: '2 puffs morning and evening', asNeeded: 'a separate reliever: albuterol, or albuterol-budesonide from 18 years', note: 'Labeled for asthma from 12 years since April 2026. The label says no more than 2 puffs twice a day, so no extra puffs.', src: 'aa-aero' };
  }
  return { am: step === 1 ? 0 : 1, pm: step === 1 ? 0 : 1, prn: 2, limit: 0, drug: 'Albuterol 90 plus a steroid inhaler', daily: step === 1 ? 'nothing daily' : step === 2 ? 'low-dose ICS' : step === 3 ? (kid ? 'low-dose ICS-LABA or medium-dose ICS' : 'low-dose ICS-LABA') : 'medium-dose ICS-LABA', asNeeded: step === 1 ? '2 puffs of albuterol, and a low dose of ICS every time' : '2 puffs of albuterol', note: 'Call the clinic if albuterol is needed again within 3 hours, or on most days.', src: 'aa-gina26' };
}

/* ───────── steroid doses ───────── */
export interface IcsDrug { id: string; name: string; adult: [number, number, number]; kid?: [number, number, number]; once?: string }
/** Total daily metered dose, mcg: [bottom of low, top of low, top of medium]. */
export const ICS: IcsDrug[] = [
  { id: 'bud', name: 'Budesonide, powder', adult: [200, 400, 800], kid: [100, 200, 400] },
  { id: 'fp', name: 'Fluticasone propionate', adult: [100, 250, 500], kid: [50, 100, 200] },
  { id: 'bdp', name: 'Beclomethasone, extrafine', adult: [100, 200, 400], kid: [50, 100, 200] },
  { id: 'cic', name: 'Ciclesonide', adult: [80, 160, 320], kid: [80, 80, 160] },
];
export type Band = 'under' | 'low' | 'medium' | 'high';
export const icsBand = (d: number, b: [number, number, number]): Band => (d < b[0] ? 'under' : d <= b[1] ? 'low' : d <= b[2] ? 'medium' : 'high');
/** Teaching curve: 85% of the most a steroid can do is reached near the top of the low range. x = dose as a share of that top. */
export const benefit = (x: number) => (x <= 0 ? 0 : (100 * x) / (x + 0.176));
export const HARM: Record<Band, { hr: number; extra: number }> = { under: { hr: 1, extra: 0 }, low: { hr: 1, extra: 0 }, medium: { hr: 2.25, extra: 1000 / 230 }, high: { hr: 4.09, extra: 1000 / 93 } };

/* ───────── step down or not ───────── */
export type Down = 'down' | 'wait' | 'up';
export interface DownPt { who: string; on: string; months: number; rows: { l: string; v: string; bad: boolean }[]; right: Down; why: string; first: string }
const ON = [
  { on: 'medium-dose MART, 2 puffs twice a day', first: 'Go to 1 puff twice a day, same inhaler as reliever.' }, { on: 'medium-dose ICS-LABA twice a day', first: 'Halve the steroid part and keep the LABA.' },
  { on: 'low-dose ICS-LABA twice a day', first: 'Go to once a day, or to as-needed ICS-formoterol from 12 years. Do not drop the steroid and keep the LABA.' }, { on: 'low-dose ICS twice a day', first: 'Go to once a day, or to as-needed ICS-formoterol from 12 years. Do not stop the steroid.' },
];
export function downPt(seed: number): DownPt {
  const R = rng(seed * 7877 + 3); const right = (['down', 'wait', 'up', 'down', 'wait'] as Down[])[((Math.floor(seed) * 2) % 5 + 5) % 5]; const child = R() < 0.5; const age = child ? 7 + Math.floor(R() * 10) : 22 + Math.floor(R() * 45); const t = pickOf(R, ON);
  let months = 4 + Math.floor(R() * 8), sym = Math.floor(R() * 2), fev1 = Math.round(between(R, 84, 101)), block = 'none', attack = 'none in 12 months', why = 'Controlled for 3 months or more, no attack, good lung function and a quiet season ahead.'; let k = -1;
  if (right === 'wait') { k = Math.floor(R() * (child ? 3 : 4)); if (k === 0) { months = 1 + Math.floor(R() * 2); why = `Only ${months} month${months > 1 ? 's' : ''} of control. Wait for 3.`; } if (k === 1) { block = 'school starts in 2 weeks, colds follow'; why = 'The season of colds is starting. Step down in a quiet stretch.'; } if (k === 2) { block = 'leaves for a long trip next week'; why = 'Nobody can review the change on a trip. Step down when a follow-up is possible.'; } if (k === 3) { block = 'pregnant, 14 weeks'; why = 'Not in pregnancy: an attack is the larger risk to mother and baby. Keep the dose that works.'; } }
  if (right === 'up') { sym = 4 + Math.floor(R() * 3); months = 0; attack = R() < 0.6 ? '5 weeks ago, oral steroids' : 'none in 12 months'; fev1 = Math.round(between(R, 62, 80)); why = 'Not controlled. Watch the technique, count refills, then step up if both are right.'; }
  return { who: `${child ? `A ${age}-year-old` : `Age ${age}`}`, on: t.on, months, rows: [{ l: 'Months of good control', v: String(months), bad: months < 3 }, { l: 'Symptom days a week', v: String(sym), bad: sym > 2 }, { l: 'Last severe attack', v: attack, bad: attack.includes('ago') }, { l: 'FEV1, % predicted', v: String(fev1), bad: fev1 < 80 }, { l: 'Coming up', v: block, bad: block !== 'none' }], right, why, first: t.first };
}
/** Out of 100 people in the stopping trials: risk ratio 2.35 and risk difference 23 fix both rates. */
export const stopRates = (rrv = 2.35, rd = 23) => { const keep = rrv > 1 ? rd / (rrv - 1) : 0; return { keep, stop: keep + rd }; };

export const TESTS: SelfTest[] = [
  ['GLI thinned table: man 40 y, 175 cm, FEV1', gli('FEV1', 'M', 40, 175).M, 3.835, 0.01],
  ['GLI thinned table: man 40 y, 175 cm, lower limit of FEV1', gli('FEV1', 'M', 40, 175).lln, 2.939, 0.01],
  ['GLI thinned table: girl 10 y, 140 cm, FVC', gli('FVC', 'F', 10, 140).M, 2.156, 0.01],
  ['bronchodilator: 2.00 to 2.30 L, predicted 2.60: % of predicted', bdr(2, 2.3, 2.6, true).pctPred, 11.54, 0.01],
  ['bronchodilator: 1.50 to 1.69 L is over 12% but under 200 mL in an adult', bdr(1.5, 1.69, 2.6, false).gina ? 1 : 0, 0, 0],
  ['curve gives back its FEV1', lungModel({ fev1: 1.9, fvc: 3.1 }).vol(1), 1.9, 0.005],
  ['peak flow day: 300 and 400', dayVar(300, 400), 28.57, 0.01],
  ['ACT bands: 20 well, 19 and 16 low, 15 very low', [20, 19, 16, 15].map(actBand).join() === 'well,low,low,very' ? 1 : 0, 1, 0],
  ['canisters: 12 puffs a week', canisters(12), 3.12, 0.001],
  ['controller collected: 4 inhalers of 120, 4 puffs a day', covered(4, 120, 4), 32.88, 0.01],
  ['MART step 4: 4 maintenance puffs leave 8 of 12', (() => { const r = regimen('12', 'bf', 4); return 'stop' in r ? 0 : r.limit - r.am - r.pm; })(), 8, 0],
  ['FeNO 25 ppb positive in a child, 50% before', 100 * update(0.5, lr(KID_TESTS[2], true)), 75, 0.01],
  ['stopping trials: keep rate', stopRates().keep, 17.04, 0.01],
  ['old table: 5 nights a month is moderate', eprRows({ child: false, dayWk: 1, allDay: false, nights: 5, fev1: 95, ocs: 0 }).worst, 2, 0],
];
