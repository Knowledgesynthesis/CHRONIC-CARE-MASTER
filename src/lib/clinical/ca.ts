import { rng } from '@/lib/skin';
import { clamp, normals } from '@/lib/longrun';
import { atZ, phi } from '@/lib/growth';
import type { SelfTest } from './types';

// COPD: diagnosis, groups, drugs. Pure functions, no React.
export const round = (v: number, d = 0) => { const k = Math.pow(10, d); return Math.round(v * k) / k; };

/* ───────────── GLI Global 2022 reference values ───────────── */
export type Sex = 'M' | 'F';
export type Par = 'FEV1' | 'FVC' | 'RATIO';
// Spline values x 10,000 at ages 5 to 90 in one-year steps, from the official lookup tables (Bowerman 2023): [M spline, S spline].
const RAW: Record<string, [string, string]> = {
  M_FEV1: ['-830,-766,-745,-748,-757,-725,-618,-417,-146,169,491,787,1035,1230,1373,1466,1517,1536,1531,1508,1472,1428,1377,1323,1268,1212,1156,1101,1046,991,938,884,830,775,720,663,605,545,483,419,352,284,212,138,61,-19,-101,-185,-271,-359,-450,-541,-635,-730,-827,-924,-1022,-1121,-1220,-1319,-1418,-1517,-1616,-1714,-1811,-1908,-2004,-2100,-2194,-2288,-2381,-2473,-2564,-2654,-2743,-2831,-2919,-3005,-3090,-3174,-3258,-3340,-3422,-3502,-3582,-3660', '1009,723,494,308,156,31,-74,-161,-236,-299,-352,-398,-435,-466,-490,-509,-522,-530,-533,-533,-528,-521,-510,-497,-481,-464,-444,-423,-401,-377,-352,-326,-299,-271,-243,-214,-184,-154,-123,-93,-61,-30,1,33,65,96,128,160,191,222,254,285,315,346,376,406,436,466,495,524,552,580,608,636,663,690,717,743,769,794,820,845,869,894,918,942,965,988,1011,1034,1057,1079,1101,1122,1144,1165'],
  M_FVC: ['-414,-405,-428,-466,-498,-502,-461,-370,-234,-64,124,311,485,640,769,869,944,995,1028,1044,1047,1039,1024,1002,976,947,915,880,844,808,770,731,690,648,605,560,514,466,416,364,311,256,198,139,78,15,-49,-114,-181,-249,-318,-388,-459,-530,-603,-675,-748,-821,-893,-966,-1039,-1111,-1182,-1254,-1324,-1394,-1464,-1533,-1601,-1669,-1735,-1802,-1867,-1932,-1996,-2059,-2122,-2184,-2245,-2305,-2365,-2424,-2483,-2541,-2598,-2654', '807,573,386,236,114,15,-67,-135,-192,-239,-279,-312,-339,-361,-379,-392,-402,-408,-410,-409,-406,-400,-392,-381,-369,-355,-340,-324,-306,-287,-268,-247,-226,-205,-183,-160,-137,-114,-90,-66,-42,-18,6,30,54,78,102,126,150,174,198,221,244,268,290,313,336,358,380,402,423,445,466,486,507,527,547,567,587,606,625,644,663,681,700,718,735,753,770,788,804,821,838,854,870,887'],
  M_RATIO: ['-315,-321,-312,-284,-250,-202,-126,-27,83,188,278,347,393,419,430,429,420,404,385,363,340,316,293,269,247,225,204,184,164,145,126,108,89,71,53,36,19,2,-15,-32,-48,-63,-79,-94,-109,-124,-139,-153,-168,-182,-196,-210,-224,-237,-250,-264,-277,-290,-302,-315,-327,-340,-352,-364,-376,-388,-400,-411,-423,-434,-445,-456,-467,-477,-488,-498,-508,-518,-528,-537,-547,-556,-566,-575,-584,-593', '426,450,443,417,368,308,266,246,242,244,244,235,216,187,148,103,54,2,-50,-102,-151,-199,-242,-281,-314,-341,-361,-375,-383,-384,-379,-367,-349,-326,-296,-261,-220,-175,-124,-69,-10,53,120,189,262,338,415,495,577,660,744,830,917,1004,1092,1181,1269,1358,1447,1535,1623,1711,1798,1884,1970,2055,2139,2222,2305,2386,2467,2547,2626,2704,2781,2858,2933,3008,3081,3154,3226,3298,3368,3438,3506,3575'],
  F_FEV1: ['-1555,-1389,-1234,-1065,-868,-637,-380,-112,150,391,603,781,925,1038,1123,1184,1226,1253,1268,1275,1276,1271,1262,1250,1236,1218,1198,1175,1149,1121,1089,1054,1016,974,929,880,828,772,714,652,587,519,448,374,298,220,139,56,-28,-114,-201,-289,-379,-469,-560,-652,-745,-837,-930,-1023,-1116,-1208,-1301,-1393,-1485,-1576,-1667,-1757,-1847,-1936,-2024,-2112,-2199,-2285,-2370,-2455,-2538,-2621,-2703,-2784,-2864,-2943,-3021,-3099,-3175,-3251', '1562,1050,670,394,199,66,-26,-92,-141,-182,-217,-251,-283,-316,-350,-384,-418,-451,-484,-515,-544,-570,-593,-612,-628,-639,-646,-649,-648,-642,-632,-619,-601,-580,-555,-527,-496,-463,-427,-388,-348,-306,-262,-217,-170,-123,-75,-26,23,73,123,173,223,273,323,372,422,471,519,568,616,663,710,757,803,849,894,938,982,1026,1069,1112,1154,1195,1237,1277,1317,1357,1396,1435,1474,1511,1549,1586,1623,1659'],
  F_FVC: ['-994,-882,-788,-697,-596,-480,-352,-214,-73,66,198,319,428,524,608,679,740,791,835,870,899,923,941,954,962,966,965,960,951,937,920,898,872,842,808,771,730,685,637,586,532,475,415,353,289,222,154,85,14,-58,-131,-205,-279,-354,-430,-505,-581,-657,-733,-808,-884,-959,-1034,-1108,-1181,-1254,-1327,-1399,-1470,-1541,-1611,-1680,-1749,-1816,-1884,-1950,-2016,-2081,-2145,-2209,-2272,-2334,-2395,-2456,-2516,-2575', '1345,910,589,361,205,102,33,-15,-52,-84,-116,-148,-184,-222,-262,-305,-348,-392,-434,-475,-513,-548,-578,-605,-627,-645,-657,-665,-667,-665,-659,-647,-632,-612,-589,-561,-531,-497,-460,-421,-380,-336,-291,-245,-197,-148,-98,-47,4,56,108,160,211,263,315,366,417,468,519,569,618,667,716,765,812,860,906,953,998,1044,1088,1133,1176,1220,1262,1305,1346,1388,1429,1469,1509,1548,1587,1626,1664,1702'],
  F_RATIO: ['-474,-448,-405,-337,-256,-163,-55,58,164,253,320,367,396,411,415,411,400,385,366,347,326,304,283,262,240,219,199,178,158,138,118,98,79,60,42,25,8,-7,-22,-36,-48,-60,-71,-82,-91,-100,-109,-117,-125,-132,-139,-146,-153,-160,-167,-173,-180,-186,-193,-200,-206,-213,-220,-227,-233,-240,-246,-253,-259,-266,-272,-278,-284,-290,-296,-302,-308,-314,-319,-325,-331,-336,-341,-347,-352,-357', '607,518,436,360,289,223,164,112,67,25,-12,-47,-80,-109,-136,-161,-184,-204,-223,-239,-254,-266,-277,-285,-292,-295,-296,-295,-291,-285,-275,-263,-248,-230,-210,-186,-160,-131,-99,-64,-28,11,53,96,141,188,236,286,337,389,442,496,550,605,660,716,772,829,885,941,997,1053,1109,1164,1220,1274,1329,1383,1436,1489,1542,1593,1645,1695,1745,1795,1844,1892,1940,1987,2034,2080,2126,2171,2216,2260'],
};
const SPL: Record<string, [number[], number[]]> = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, v.map((s) => s.split(',').map((x) => Number(x) / 1e4)) as [number[], number[]]]));
const COEF: Record<string, { m: [number, number, number]; s: [number, number]; L: (age: number) => number }> = {
  M_FEV1: { m: [-11.399108, 2.462664, -0.011394], s: [-2.256278, 0.080729], L: () => 1.22703 },
  M_FVC: { m: [-12.629131, 2.727421, 0.009174], s: [-2.195595, 0.068466], L: () => 0.9346 },
  M_RATIO: { m: [1.022608, -0.218592, -0.027586], s: [-2.882025, 0.068889], L: (a) => 3.8243 - 0.3328 * Math.log(a) },
  F_FEV1: { m: [-10.901689, 2.385928, -0.076386], s: [-2.364047, 0.129402], L: () => 1.21388 },
  F_FVC: { m: [-12.055901, 2.621579, -0.035975], s: [-2.310148, 0.120428], L: () => 0.899 },
  F_RATIO: { m: [0.9189568, -0.1840671, -0.0461306], s: [-3.171582, 0.144358], L: (a) => 6.649 - 0.992 * Math.log(a) },
};
export const Z5 = -1.645;
export function lmsOf(par: Par, sex: Sex, ageIn: number, cmIn: number) {
  const age = clamp(ageIn, 5, 90), cm = clamp(cmIn, 90, 220); const k = `${sex}_${par}`; const c = COEF[k]; const [ms, ss] = SPL[k];
  const i = Math.min(84, Math.floor(age - 5)); const f = age - 5 - i; const at = (a: number[]) => a[i] + f * (a[i + 1] - a[i]);
  return { L: c.L(age), M: Math.exp(c.m[0] + c.m[1] * Math.log(cm) + c.m[2] * Math.log(age) + at(ms)), S: Math.exp(c.s[0] + c.s[1] * Math.log(age) + at(ss)) };
}
/** Predicted value moved by z: 0 is the average healthy person, -1.645 the lower limit of normal. */
export function gli(par: Par, sex: Sex, age: number, cm: number, z = 0) { const p = lmsOf(par, sex, age, cm); return p.M * Math.pow(Math.max(0.05, 1 + p.L * p.S * z), 1 / p.L); }
export function zGli(par: Par, sex: Sex, age: number, cm: number, v: number) { const p = lmsOf(par, sex, age, cm); return (Math.pow(Math.max(0.01, v) / p.M, p.L) - 1) / (p.L * p.S); }

/* ───────────── spirometry: reading ───────────── */
export const gradeOf = (pct: number): 1 | 2 | 3 | 4 => (pct >= 80 ? 1 : pct >= 50 ? 2 : pct >= 30 ? 3 : 4);
export type Agree = 'both' | 'fixed' | 'lln' | 'none';
export interface Read { fvc: number; fev1: number; ratio: number; pct: number; lln: number; fixed: boolean; low: boolean; agree: Agree; grade: 1 | 2 | 3 | 4; prism: boolean; repeat: boolean; borderline: boolean }
/** Everything the page says about one post-bronchodilator test. */
export function readSpiro(sex: Sex, age: number, cm: number, ratio: number, pct: number): Read {
  const pred = gli('FEV1', sex, age, cm); const fev1 = (pred * pct) / 100; const fvc = fev1 / Math.max(0.15, ratio); const lln = gli('RATIO', sex, age, cm, Z5);
  const r = round(ratio, 2); const fixed = r < 0.7; const low = ratio < lln;
  return { fvc, fev1, ratio: r, pct, lln, fixed, low, agree: fixed && low ? 'both' : fixed ? 'fixed' : low ? 'lln' : 'none', grade: gradeOf(pct), prism: !fixed && pct < 80, repeat: r >= 0.6 && r <= 0.8, borderline: !fixed && low };
}
/** Two-speed emptying of the lung, solved so that the first second holds exactly `ratio` of the FVC. */
export function emptying(ratio: number) {
  const r = clamp(ratio, 0.2, 0.95); const fast = 0.28, a = clamp(r * 0.65, 0.1, 0.6); const f1 = 1 - Math.exp(-1 / fast);
  const need = clamp((r - a * f1) / (1 - a), 0.03, 0.995); const slow = -1 / Math.log(1 - need);
  return { a, fast, slow, vol: (t: number) => a * (1 - Math.exp(-t / fast)) + (1 - a) * (1 - Math.exp(-t / slow)), flow: (t: number) => (a / fast) * Math.exp(-t / fast) + ((1 - a) / slow) * Math.exp(-t / slow) };
}
/** Expiratory flow-volume loop and volume-time curve in liters. */
export function loops(fvc: number, ratio: number) {
  const e = emptying(ratio); const fv: [number, number][] = [[0, 0], [fvc * 0.015, fvc * e.flow(0) * 0.75], [fvc * 0.04, fvc * e.flow(0) * 0.97]], vt: [number, number][] = [[0, 0]];
  for (let i = 1; i <= 90; i++) { const t = 10 * Math.pow(i / 90, 2.2); const v = e.vol(t) / e.vol(10); vt.push([t, fvc * e.vol(t)]); if (v > 0.012) fv.push([fvc * (0.04 + 0.96 * v), fvc * e.flow(t)]); }
  return { fv, vt };
}
export interface SpiroPt { sex: Sex; age: number; cm: number; ratio: number; pct: number; packs: number; say: string }
export function spiroPatient(seed: number): SpiroPt {
  const R = rng(seed * 7919 + 13); const kind = Math.floor(R() * 4); const sex: Sex = R() < 0.5 ? 'M' : 'F'; const cm = Math.round((sex === 'M' ? 175 : 162) + (R() - 0.5) * 22);
  const age = kind === 1 ? 68 + Math.floor(R() * 18) : kind === 2 ? 30 + Math.floor(R() * 13) : 45 + Math.floor(R() * 35);
  const lln = gli('RATIO', sex, age, cm, Z5);
  const ratio = kind === 0 ? 0.36 + R() * (Math.min(0.69, lln) - 0.4) : kind === 1 ? lln + 0.008 + R() * Math.max(0, 0.69 - lln - 0.012) : kind === 2 ? 0.702 + R() * Math.max(0, lln - 0.712) : Math.max(0.72, lln + 0.02) + R() * 0.07;
  const pct = kind === 0 ? 24 + R() * 66 : kind === 1 ? 82 + R() * 20 : kind === 2 ? 78 + R() * 16 : R() < 0.5 ? 60 + R() * 18 : 88 + R() * 16;
  const packs = kind === 2 ? Math.round(R() * 12) : Math.round(R() * 45);
  const say = ['breathless on hills for a year', 'a cough most mornings', 'no complaint, checked before surgery', 'two chest infections last winter', 'slower than friends on walks'][Math.floor(R() * 5)];
  return { sex, age, cm, ratio: round(ratio, 2), pct: Math.round(pct), packs, say };
}
/** Age at which the lower limit of normal crosses 0.70. */
export function crossAge(sex: Sex, cm: number) { for (let a = 25; a <= 90; a += 0.5) if (gli('RATIO', sex, a, cm, Z5) < 0.7) return a; return 90; }

/* ───────────── a lifetime of FEV1 ───────────── */
export interface Life { sex: Sex; z: number; start: number; stop: number; harm: number }
const heightAt = (sex: Sex, age: number) => atZ('height', sex === 'M' ? 'boy' : 'girl', Math.min(228, age * 12), 0);
/** Healthy FEV1 by age for a person of average height, moved by a birth or childhood z score. */
export const healthy = (sex: Sex, age: number, z = 0) => gli('FEV1', sex, age, heightAt(sex, age), z);
/** FEV1 in liters at an age. Extra yearly loss while smoking (from age 25), first-year gain of 47 mL after quitting (Lung Health Study). */
export function fev1At(l: Life, age: number) {
  const base = healthy(l.sex, age, l.z); const smokes = l.stop > l.start; if (!smokes || age <= l.start) return base;
  const from = Math.max(25, l.start); const yrs = Math.max(0, Math.min(age, l.stop) - from);
  const lost = (yrs * l.harm) / 1000; const gain = age > l.stop && yrs > 0 ? Math.min(0.047, lost) * Math.min(1, age - l.stop) : 0;
  return Math.max(0.3, base - lost + gain);
}
export const lifeLine = (l: Life): [number, number][] => Array.from({ length: 81 }, (_, i) => [5 + i, fev1At(l, 5 + i)]);
/** Share of the healthy age-25 value. */
export const share25 = (l: Life, age: number) => (100 * fev1At(l, age)) / healthy(l.sex, 25);
/** First age at which FEV1 falls under a share of the healthy age-25 value; null when it stays above to 85. */
export function crosses(l: Life, share: number) { for (let a = 25; a <= 85; a += 0.5) if (share25(l, a) < share) return a; return null; }
/** Mean yearly loss in mL between two ages. */
export const slopeMl = (l: Life, a: number, b: number) => (1000 * (fev1At(l, a) - fev1At(l, b))) / Math.max(0.5, b - a);

/* ───────────── emphysema: recoil, airway, trapping ───────────── */
export interface Lung { walls: number; mucus: number; rate: number; purse: boolean }
/** Teaching model. walls: share of alveolar walls lost (0 to 0.8). mucus: airway narrowing (0 to 0.6). */
export function lungModel(l: Lung) {
  const walls = clamp(l.walls, 0, 0.8), mucus = clamp(l.mucus, 0, 0.6), rate = clamp(l.rate, 8, 36);
  const recoil = 1 - 0.85 * walls; const comp = 1 + 1.1 * walls;
  const radius = clamp((1 - mucus) * (0.55 + 0.45 * recoil) + (l.purse ? 0.12 * (1 - recoil) * 1.6 : 0), 0.25, 1);
  const res = 1 / Math.pow(radius, 3); const tau = 0.32 * res * comp; const te = (60 / rate) * 0.62; const vt = 0.5;
  const left = Math.exp(-te / tau); const trapped = Math.min(3, (vt * left) / Math.max(0.05, 1 - left));
  return { recoil, comp, radius, res, tau, te, trapped, peak: 1 / (tau / 0.32), full: te / tau };
}
/** Volume above resting level over time, breath after breath. */
export function breathing(l: Lung, secs = 30, dt = 0.1): [number, number][] {
  const m = lungModel(l); const cyc = 60 / clamp(l.rate, 8, 36); const ti = cyc * 0.38; let v = 0; const out: [number, number][] = [];
  for (let t = 0; t <= secs + 1e-9; t += dt) { const p = t % cyc; if (p < ti) v += (0.5 / ti) * dt; else v *= Math.exp(-dt / m.tau); v = Math.min(3.4, v); out.push([round(t, 2), v]); }
  return out;
}

/* ───────────── groups ───────────── */
export type Rule = 'r2011' | 'r2023' | 'r2026';
export interface GoldPt { name: string; age: number; mmrc: number; cat: number; mod: number; hosp: number; fev1: number; eos: number; asthma: boolean; line: string }
export const highSym = (p: Pick<GoldPt, 'mmrc' | 'cat'>) => p.mmrc >= 2 || p.cat >= 10;
export function highRisk(p: Pick<GoldPt, 'mod' | 'hosp' | 'fev1'>, r: Rule) { return r === 'r2026' ? p.mod >= 1 || p.hosp >= 1 : p.mod >= 2 || p.hosp >= 1 || (r === 'r2011' && p.fev1 < 50); }
export function groupOf(p: GoldPt, r: Rule) { const s = highSym(p), e = highRisk(p, r); return r === 'r2011' ? (e ? (s ? 'D' : 'C') : s ? 'B' : 'A') : e ? 'E' : s ? 'B' : 'A'; }
export function whyRisk(p: GoldPt, r: Rule) {
  const bits: string[] = [];
  if (p.hosp) bits.push(`${p.hosp} hospital stay${p.hosp > 1 ? 's' : ''}`);
  if (p.mod) bits.push(`${p.mod} moderate attack${p.mod > 1 ? 's' : ''}`);
  if (r === 'r2011' && p.fev1 < 50) bits.push(`FEV1 ${p.fev1}%`);
  return bits.length ? bits.join(' and ') : 'no attack in the past year';
}
export function firstDrug(p: GoldPt, r: Rule): { drug: string; why: string } {
  if (p.asthma) return { drug: 'A plan with an inhaled steroid, as for asthma', why: 'Asthma beside COPD is treated as asthma: never a long-acting bronchodilator without an inhaled steroid.' };
  const g = groupOf(p, r);
  if (g === 'A') return r === 'r2026' ? { drug: 'LAMA', why: 'GOLD 2027 names the LAMA for group A. A short-acting drug alone only if a LAMA cannot be had or paid for.' } : { drug: 'A bronchodilator, short or long', why: 'Before GOLD 2027 any bronchodilator was accepted in group A.' };
  if (r === 'r2011') return { drug: g === 'B' ? 'LABA or LAMA' : 'LABA + inhaled steroid, or LAMA', why: 'The advice of that time. Today LABA + LAMA replaces both.' };
  if (g === 'B') return { drug: 'LABA + LAMA', why: 'Two bronchodilators beat one and cost no extra side effects.' };
  return p.eos >= 300 ? { drug: 'LABA + LAMA, or triple from the start', why: `Eosinophils ${p.eos}: at 300 or more, adding the inhaled steroid at the start can be considered.` } : { drug: 'LABA + LAMA', why: `Eosinophils ${p.eos}: under 300, start with two bronchodilators and hold the inhaled steroid.` };
}
const NAMES = ['Mr. Alvarez', 'Ms. Greene', 'Mr. Nowak', 'Mrs. Pham', 'Mr. Baptiste', 'Ms. Ortiz', 'Mr. Whitfield', 'Mrs. Desai', 'Ms. Kowalski', 'Mr. Tran', 'Mrs. Jackson', 'Mr. Haddad'];
const JOBS = ['roofer', 'cook', 'school bus driver', 'retired nurse', 'fishing guide', 'hotel cleaner', 'welder', 'farm worker', 'teacher', 'mechanic'];
export function goldPatient(seed: number): GoldPt {
  const R = rng(seed * 104729 + 7); const g = Math.floor(R() * 4); const name = NAMES[Math.floor(R() * NAMES.length)], age = 47 + Math.floor(R() * 36);
  const sym = g === 1 || (g > 1 && R() < 0.65); const mmrc = sym ? 2 + Math.floor(R() * 3) : Math.floor(R() * 2); const cat = sym ? 10 + Math.floor(R() * 21) : 2 + Math.floor(R() * 8);
  const mod = g === 2 ? 1 : g === 3 ? Math.floor(R() * 4) : 0; const hosp = g === 3 && (mod < 2 || R() < 0.3) ? 1 : 0;
  const fev1 = Math.round((sym ? 34 : 52) + R() * 38); const eos = Math.round((40 + Math.pow(R(), 1.8) * 560) / 10) * 10;
  return { name, age, mmrc, cat, mod, hosp, fev1, eos, asthma: seed % 9 === 5, line: `${JOBS[Math.floor(R() * JOBS.length)]}, ${age}` };
}

/* ───────────── breathlessness scale ───────────── */
export const MMRC = [
  { g: 0, say: 'Only hard exercise', body: 'Breathless only with strenuous exercise.' },
  { g: 1, say: 'Hills and hurry', body: 'Short of breath when hurrying on the flat or walking up a slight hill.' },
  { g: 2, say: 'Slower than others', body: 'Walks slower than people of the same age on the flat, or has to stop for breath at their own pace.' },
  { g: 3, say: 'Stops at 100 meters', body: 'Stops for breath after about 100 meters, or a few minutes on the flat.' },
  { g: 4, say: 'Dressing', body: 'Too breathless to leave the house, or breathless when dressing.' },
];
const STORY: string[][] = [
  ['jogs twice a week and is breathless only on the last sprint', 'carries a kayak to the beach; only racing the grandchildren leaves them short of breath', 'swims 20 lengths and notices breath only on the fast ones'],
  ['is fine on the flat but puffs on the ramp to the parking deck', 'keeps up with friends but gets short of breath when late for the bus', 'walks the dog easily, until the small hill by the canal'],
  ['lets friends walk ahead in the mall because they are too fast now', 'walks at their own pace on the flat and still pauses to catch breath', 'is the last of the group on every flat walk, though the group is their own age'],
  ['rests on the bench halfway to the mailbox, about 100 meters away', 'can walk for two or three minutes on the flat, then has to stop', 'stops for air after one row of parked cars'],
  ['has not left the apartment for two months because of breath', 'sits down to rest between putting on a shirt and trousers', 'gets short of breath when washing and dressing'],
];
export function mmrcCase(seed: number) { const R = rng(seed * 3571 + 3); const g = Math.floor(R() * 5); const s = STORY[g]; return { g, who: NAMES[Math.floor(R() * NAMES.length)], age: 45 + Math.floor(R() * 40), story: s[Math.floor(R() * s.length)] }; }

/* ───────────── BODE ───────────── */
export const bodePts = (b: { bmi: number; fev1: number; mmrc: number; walk: number }) => {
  const parts = { bmi: b.bmi <= 21 ? 1 : 0, fev1: b.fev1 >= 65 ? 0 : b.fev1 >= 50 ? 1 : b.fev1 >= 36 ? 2 : 3, mmrc: b.mmrc <= 1 ? 0 : b.mmrc === 2 ? 1 : b.mmrc === 3 ? 2 : 3, walk: b.walk >= 350 ? 0 : b.walk >= 250 ? 1 : b.walk >= 150 ? 2 : 3 };
  return { ...parts, total: parts.bmi + parts.fev1 + parts.mmrc + parts.walk };
};
export const bodeSurvival = (t: number) => (t <= 2 ? 80 : t <= 4 ? 67 : t <= 6 ? 57 : 18);

/* ───────────── inhaled steroid: gain against harm ───────────── */
/** Rate ratio for attacks, triple against LABA + LAMA. Fixed at the two ends reported by IMPACT (0.88 under 90, 0.56 at 310 or more), straight line in the log between. */
export function rrTriple(eos: number) { const k = clamp((eos - 90) / 220, 0, 1); return Math.exp(Math.log(0.88) + k * (Math.log(0.56) - Math.log(0.88))); }
export const PNEU = [
  { id: 'impact', l: 'IMPACT', off: 50, on: 80, note: 'people with pneumonia in one year, fluticasone furoate' },
  { id: 'torch', l: 'TORCH', off: 52, on: 88, note: 'pneumonias per 1,000 treatment-years, high-dose fluticasone' },
  { id: 'ethos', l: 'ETHOS', off: 23, on: 42, note: 'people with confirmed pneumonia in one year, budesonide' },
] as const;
/** Per 1,000 people treated for one year. */
export function icsBalance(eos: number, base: number, trial = 0) {
  const p = PNEU[clamp(Math.round(trial), 0, PNEU.length - 1)]; const before = 1000 * base, after = before * rrTriple(eos);
  return { before, after, saved: before - after, pneu: p.on - p.off, net: (before - after) / (p.on - p.off) };
}

/* ───────────── two years of visits ───────────── */
export type Base = 'none' | 'lama' | 'dual' | 'triple';
export type Add = 'ensi' | 'roflu' | 'azi' | 'dupi' | 'mepo';
export interface YPt { id: string; name: string; who: string; mmrc: number; cat: number; rate: number; eos: number; fev1: number; cb: boolean; smokes: boolean; hearing: boolean; frail: boolean }
export const YPTS: YPt[] = [
  { id: 'a', name: 'Ms. Greene, 58', who: 'Cook. Hills only, no attack last year.', mmrc: 1, cat: 8, rate: 0.35, eos: 140, fev1: 74, cb: false, smokes: true, hearing: false, frail: false },
  { id: 'b', name: 'Mr. Nowak, 66', who: 'Retired welder. Slower than his wife on flat walks, no attack.', mmrc: 2, cat: 17, rate: 0.5, eos: 90, fev1: 55, cb: false, smokes: false, hearing: false, frail: false },
  { id: 'c', name: 'Mrs. Pham, 71', who: 'Two courses of prednisone last year, phlegm every morning.', mmrc: 2, cat: 21, rate: 1.7, eos: 380, fev1: 44, cb: true, smokes: false, hearing: false, frail: false },
  { id: 'd', name: 'Mr. Baptiste, 74', who: 'One hospital stay, BMI 20, pneumonia two years ago.', mmrc: 3, cat: 24, rate: 1.5, eos: 60, fev1: 38, cb: true, smokes: false, hearing: true, frail: true },
];
export interface Plan { base: Base; adds: Add[]; smokes: boolean; rehab: boolean; taught: boolean }
/** Attacks per year on a plan. LAMA and dual steps are teaching sizes; triple, azithromycin and the biologics use the trial ratios. */
export function attackRate(p: YPt, x: Plan) {
  let r = p.rate * (x.smokes ? 1.1 : 1);
  if (x.base !== 'none') { let rr = x.base === 'lama' ? 0.85 : 0.76; if (x.base === 'triple') rr *= rrTriple(p.eos); if (!x.taught) rr = 1 - (1 - rr) * 0.5; r *= rr; }
  if (x.adds.includes('azi')) r *= x.smokes ? 0.95 : 0.81;
  if (x.adds.includes('roflu')) r *= p.cb && p.fev1 < 50 ? 0.85 : 1;
  if (x.adds.includes('ensi')) r *= 0.85;
  if (x.adds.includes('dupi') && p.eos >= 300 && p.cb) r *= 0.68; else if (x.adds.includes('mepo') && p.eos >= 300) r *= 0.79;
  return r;
}
export const pneuRate = (p: YPt, x: Plan) => (x.base === 'triple' ? 0.08 : 0.05) * (p.frail ? 1.8 : 1);
export function catOn(p: YPt, x: Plan) { const k = x.taught ? 1 : 0.5; return clamp(p.cat - k * (x.base === 'none' ? 0 : x.base === 'lama' ? 2 : x.base === 'dual' ? 3.2 : 4) - (x.rehab ? 3 : 0) - (x.adds.includes('ensi') ? 1.5 : 0) + (x.smokes ? 1 : 0), 0, 40); }
export interface Quarter { q: number; cat: number; attack: number; pneu: number; rate: number }
/** Replays the plans quarter by quarter; the same seed gives the same luck, so only the plan changes the result. */
export function twoYears(p: YPt, plans: Plan[], seed: number): Quarter[] {
  const R = rng(seed * 997 + p.name.length * 31); const N = normals(seed * 13 + 5); const luck = Array.from({ length: 8 }, () => ({ a: R(), p: R(), n: N() })); let carry = 0;
  return plans.slice(0, 8).map((x, i) => { const rate = attackRate(p, x), l = luck[i]; const attack = l.a < 1 - Math.exp(-rate / 4) ? 1 : 0; const pneu = l.p < 1 - Math.exp(-pneuRate(p, x) / 4) ? 1 : 0; carry = carry * 0.4 + attack * 3 + pneu * 4; return { q: i + 1, cat: round(clamp(catOn(p, x) + carry + l.n * 0.8, 0, 40), 0), attack, pneu, rate }; });
}
/** What the rules say about a plan. */
export function planNotes(p: YPt, x: Plan): { tone: 'ok' | 'warn' | 'stop' | 'info'; text: string }[] {
  const out: { tone: 'ok' | 'warn' | 'stop' | 'info'; text: string }[] = []; const e = p.rate >= 1, sym = p.mmrc >= 2 || p.cat >= 10;
  if (x.base === 'none') out.push({ tone: 'warn', text: `Group ${e ? 'E' : sym ? 'B' : 'A'} needs a long-acting drug every day: ${e || sym ? 'LABA + LAMA' : 'a LAMA'}.` });
  if (x.base === 'lama' && (e || sym)) out.push({ tone: 'warn', text: `Group ${e ? 'E' : 'B'} starts with two bronchodilators, not one.` });
  if (x.base === 'triple' && !e) out.push({ tone: 'stop', text: 'Triple without attacks: the pneumonia risk is paid and little is bought.' });
  if (x.base === 'triple' && e && p.eos < 100) out.push({ tone: 'warn', text: `Eosinophils ${p.eos}: an inhaled steroid does little under 100. Azithromycin or roflumilast fit better.` });
  if (x.base === 'triple' && e && p.eos >= 300) out.push({ tone: 'ok', text: `Eosinophils ${p.eos}: this is the person an inhaled steroid helps most.` });
  if (x.adds.includes('azi') && x.smokes) out.push({ tone: 'warn', text: 'Azithromycin works poorly in people who smoke now.' });
  if (x.adds.includes('azi') && p.hearing) out.push({ tone: 'stop', text: 'Hearing loss: the azithromycin trial shut such people out, and it damaged hearing in others.' });
  if (x.adds.includes('roflu') && !(p.cb && p.fev1 < 50)) out.push({ tone: 'warn', text: 'Roflumilast needs chronic bronchitis and an FEV1 under 50%.' });
  if (x.adds.includes('roflu') && p.frail) out.push({ tone: 'warn', text: 'Roflumilast takes weight off: a poor fit at BMI 20.' });
  if ((x.adds.includes('dupi') || x.adds.includes('mepo')) && (p.eos < 300 || x.base !== 'triple')) out.push({ tone: 'stop', text: 'The two approved biologics are for eosinophils of 300 or more, on top of triple.' });
  if (x.adds.includes('dupi') && p.eos >= 300 && !p.cb) out.push({ tone: 'warn', text: 'GOLD keeps dupilumab for people with chronic bronchitis.' });
  if (x.adds.includes('dupi') && x.adds.includes('mepo')) out.push({ tone: 'stop', text: 'One biologic at a time.' });
  if (x.adds.includes('ensi') && x.base === 'none') out.push({ tone: 'warn', text: 'Ensifentrine is an add-on to long-acting bronchodilators.' });
  if (!x.taught) out.push({ tone: 'warn', text: 'Nobody has watched the inhaler being used yet. Half the benefit may be lost.' });
  if (x.smokes) out.push({ tone: 'info', text: 'Still smoking: help with quitting is the only step here that halves the loss of FEV1.' });
  if (!x.rehab && (e || sym)) out.push({ tone: 'info', text: 'Pulmonary rehabilitation is essential care in groups B and E.' });
  return out.length ? out : [{ tone: 'ok', text: 'This plan follows the rules for this person.' }];
}

/* ───────────── next drug ───────────── */
export type Reg = 'one' | 'two' | 'labaics' | 'three';
export interface FuPt { who: string; prob: 'breath' | 'attacks'; reg: Reg; eos: number; fev1: number; cb: boolean; smokes: boolean; hearing: boolean; pneu: boolean }
export type Move = 'two' | 'three' | 'check' | 'roflu' | 'azi' | 'bio' | 'stopics';
export const MOVE: Record<Move, string> = { two: 'LABA + LAMA', three: 'Triple: add an inhaled steroid', check: 'Check the device and other causes; ensifentrine is an add-on', roflu: 'Add roflumilast', azi: 'Add azithromycin', bio: 'Add dupilumab or mepolizumab', stopics: 'Take the inhaled steroid away' };
export const REG: Record<Reg, string> = { one: 'one long-acting bronchodilator', two: 'LABA + LAMA', labaics: 'LABA + inhaled steroid', three: 'triple' };
export function nextMove(p: FuPt): { move: Move; why: string } {
  if (p.pneu && (p.reg === 'three' || p.reg === 'labaics') && p.eos < 300) return { move: 'stopics', why: `Repeated pneumonia on an inhaled steroid with eosinophils ${p.eos}: the harm is real and the gain small. Keep LABA + LAMA and watch.` };
  if (p.prob === 'breath') return p.reg === 'one' ? { move: 'two', why: 'Breathless on one bronchodilator: go to two.' } : p.reg === 'labaics' ? { move: 'two', why: 'No attacks, so the inhaled steroid buys nothing: change to two bronchodilators.' } : { move: 'check', why: 'Two or three drugs and still breathless: watch the technique, change the device or molecule, and look for heart failure, anemia or loss of fitness. Ensifentrine can be added for symptoms.' };
  if (p.reg === 'one') return p.eos >= 300 ? { move: 'three', why: `Attacks on one drug with eosinophils ${p.eos} (300 or more): straight to triple may be right.` } : { move: 'two', why: `Attacks on one drug with eosinophils ${p.eos}: two bronchodilators first.` };
  if (p.reg === 'two' && p.eos >= 100) return { move: 'three', why: `Attacks on two drugs, eosinophils ${p.eos}: from 100 up, add the inhaled steroid.` };
  if (p.reg === 'labaics') return p.eos >= 100 ? { move: 'three', why: `Attacks on LABA + inhaled steroid, eosinophils ${p.eos}: add the LAMA.` } : { move: 'two', why: `Eosinophils ${p.eos}: the steroid does little. Change to LABA + LAMA.` };
  if (p.reg === 'three' && p.eos >= 300) return { move: 'bio', why: `Attacks on triple with eosinophils ${p.eos}: a biologic. Dupilumab with chronic bronchitis, mepolizumab with or without.` };
  if (!p.smokes && !p.hearing) { if (!(p.cb && p.fev1 < 50)) return { move: 'azi', why: 'No smoking now, hearing and ECG fine, and no fit for roflumilast: azithromycin.' }; return { move: 'azi', why: 'Both tablets could be used. No smoking now, good hearing and a normal QT favor azithromycin; weight loss counts against roflumilast.' }; }
  return { move: 'roflu', why: `${p.smokes ? 'Smokes now' : 'Hearing loss'}, so not azithromycin. Chronic bronchitis and FEV1 ${p.fev1}% fit roflumilast.` };
}
export function followPatient(seed: number): FuPt {
  const R = rng(seed * 6151 + 11); const kind = (seed * 3 + Math.floor(R() * 2)) % 10; const eosLow = 20 + Math.round(R() * 7) * 10, eosMid = 110 + Math.round(R() * 17) * 10, eosHi = 310 + Math.round(R() * 30) * 10;
  const p: FuPt = { who: `${NAMES[Math.floor(R() * NAMES.length)]}, ${50 + Math.floor(R() * 34)}`, prob: 'attacks', reg: 'two', eos: eosMid, fev1: 52 + Math.floor(R() * 24), cb: false, smokes: false, hearing: false, pneu: false };
  if (kind === 0) return { ...p, prob: 'breath', reg: 'one' };
  if (kind === 1) return { ...p, prob: 'breath', reg: R() < 0.5 ? 'two' : 'three' };
  if (kind === 2) return { ...p, reg: 'one', eos: R() < 0.5 ? eosHi : eosMid };
  if (kind === 3) return p;
  if (kind === 4) return { ...p, eos: eosLow, cb: false };
  if (kind === 5) return { ...p, eos: eosLow, reg: R() < 0.5 ? 'two' : 'three', cb: true, fev1: 32 + Math.floor(R() * 16), smokes: true };
  if (kind === 6) return { ...p, reg: 'three', eos: eosHi, cb: R() < 0.6 };
  if (kind === 7) return { ...p, reg: 'three', eos: eosLow, pneu: true, prob: 'breath' };
  if (kind === 8) return { ...p, reg: 'labaics', prob: 'breath' };
  return { ...p, reg: 'three', eos: eosMid, cb: true, fev1: 30 + Math.floor(R() * 18), hearing: true };
}

/* ───────────── self-tests ───────────── */
const LHS: Life = { sex: 'M', z: 0, start: 18, stop: 90, harm: 31 };
export const TESTS: SelfTest[] = [
  ['ca: GLI man 40 y 175 cm FEV1 predicted', gli('FEV1', 'M', 40, 175), 3.8355, 0.002],
  ['ca: GLI man 40 y 175 cm FEV1 lower limit', gli('FEV1', 'M', 40, 175, Z5), 2.9388, 0.002],
  ['ca: GLI man 80 y 175 cm ratio lower limit', gli('RATIO', 'M', 80, 175, Z5), 0.614, 0.002],
  ['ca: ratio 2.0 of 3.2 L', emptying(2.0 / 3.2).vol(1), 0.625, 0.002],
  ['ca: grade at 49%', gradeOf(49), 3, 0],
  ['ca: man of 80, ratio 0.66: under 0.7 but over the limit', readSpiro('M', 80, 175, 0.66, 90).agree === 'fixed' ? 1 : 0, 1, 0],
  ['ca: man of 25, ratio 0.72: over 0.7 but under the limit', readSpiro('M', 25, 178, 0.72, 88).agree === 'lln' ? 1 : 0, 1, 0],
  ['ca: BODE 20 kg/m2, FEV1 40%, mMRC 3, walk 200 m', bodePts({ bmi: 20, fev1: 40, mmrc: 3, walk: 200 }).total, 7, 0],
  ['ca: extra loss, smoker against never smoker, 40 to 50', slopeMl(LHS, 40, 50) - slopeMl({ ...LHS, stop: 18 }, 40, 50), 31, 0.01],
  ['ca: one moderate attack is E now', highRisk({ mod: 1, hosp: 0, fev1: 70 }, 'r2026') ? 1 : 0, 1, 0],
  ['ca: one moderate attack was not E in 2023', highRisk({ mod: 1, hosp: 0, fev1: 70 }, 'r2023') ? 1 : 0, 0, 0],
  ['ca: attacks saved at 310 cells, 1.21 a year', icsBalance(310, 1.21).saved, 532.4, 0.5],
  ['ca: phi check for the 5th percentile', phi(Z5), 0.05, 0.001],
];
