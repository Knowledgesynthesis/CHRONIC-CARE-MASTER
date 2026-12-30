import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// COPD: exacerbations, support, stopping smoking. Pure functions, no React.
export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
export const round = (v: number, d = 0) => { const k = Math.pow(10, d); return Math.round(v * k) / k; };
const between = (R: () => number, a: number, b: number) => a + R() * (b - a);
const int = (R: () => number, a: number, b: number) => Math.round(between(R, a, b));
const pick = <T,>(R: () => number, xs: T[]) => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];

/* ───────── blood gas basics ───────── */
/** Oxygen saturation in percent from PaO2 in mmHg (Severinghaus 1979, normal curve). */
export const satOf = (po2: number) => { const p = Math.max(1, po2); return 100 / (23400 / (p ** 3 + 150 * p) + 1); };
/** pH from PaCO2 (mmHg) and bicarbonate (mmol/L). */
export const phOf = (co2: number, bic: number) => 6.1 + Math.log10(Math.max(1, bic) / (0.0307 * Math.max(5, co2)));

/* ───────── rome-size ───────── */
export interface Rome { vas: number; rr: number; hr: number; sat: number; drop: number; crp: number; gas: { ph: number; co2: number; o2: number } | null }
export type Size = 'mild' | 'moderate' | 'severe';
export const romeHits = (p: Rome) => [p.vas >= 5, p.rr >= 24, p.hr >= 95, p.sat < 92 || p.drop >= 3, p.crp >= 10];
export function romeSize(p: Rome): Size {
  if (p.gas && p.gas.co2 > 45 && p.gas.ph < 7.35) return 'severe';
  return romeHits(p).filter(Boolean).length >= 3 ? 'moderate' : 'mild';
}
const WHO = ['Marta, 63, cook', 'Leroy, 71, retired welder', 'Ingrid, 68, teacher', 'Hassan, 59, taxi driver', 'Dolores, 77, lives with her daughter', 'Pham, 66, farm worker', 'Janet, 54, cashier', 'Curtis, 74, veteran', 'Rosa, 61, cleaner', 'Emmett, 80, lives alone'];
const WHY = ['a cold that spread from a grandchild', 'two days of wildfire smoke', 'green sputum since Monday', 'a week without the inhaler, which ran out', 'no clear trigger', 'a house full of dust after repairs'];
export interface RomePt extends Rome { who: string; why: string }
export function romePt(seed: number): RomePt {
  const R = rng(seed * 7919 + 13); const level = (seed + int(R, 0, 1)) % 3; // spreads the three sizes
  const hot = level === 0 ? int(R, 0, 2) : int(R, 3, 5); const idx = [0, 1, 2, 3, 4].map((i) => [i, R()] as const).sort((a, b) => a[1] - b[1]).slice(0, hot).map((x) => x[0]);
  const on = (i: number) => idx.includes(i);
  const sat = on(3) ? int(R, 84, 91) : int(R, 92, 95);
  const gas = level === 2 ? { ph: round(between(R, 7.22, 7.34), 2), co2: int(R, 52, 78), o2: int(R, 48, 62) } : level === 1 && R() > 0.4 ? { ph: round(between(R, 7.36, 7.43), 2), co2: int(R, 38, 52), o2: int(R, 52, 66) } : null;
  return { who: pick(R, WHO), why: pick(R, WHY), vas: on(0) ? int(R, 5, 9) : int(R, 2, 4), rr: on(1) ? int(R, 24, 32) : int(R, 16, 23), hr: on(2) ? int(R, 95, 122) : int(R, 68, 94), sat, drop: on(3) ? int(R, 3, 7) : int(R, 0, 2), crp: on(4) ? int(R, 10, 96) : int(R, 1, 9), gas };
}

/* ───────── o-two-target ───────── */
export interface OxPt { id: string; name: string; who: string; po2: number; slope: number; co2: number; bic: number; sens: number; over: number }
export const OXPTS: OxPt[] = [
  { id: 'ray', name: 'Raymond, 71', who: 'Long-standing COPD, keeps carbon dioxide. Woke breathless, saturation 78% on air.', po2: 43, slope: 2.1, co2: 55, bic: 30, sens: 1, over: 0 },
  { id: 'ana', name: 'Ana, 66', who: 'Moderate COPD, normal carbon dioxide last month. Saturation 84% on air.', po2: 49, slope: 2.4, co2: 43, bic: 25, sens: 0.35, over: 0 },
  { id: 'wal', name: 'Walter, 78', who: 'Severe COPD with obesity, on home oxygen. Saturation 74% on air.', po2: 40, slope: 1.8, co2: 64, bic: 34, sens: 1.25, over: 0 },
  { id: 'gra', name: 'Grace, 69', who: 'COPD, dark skin. Her finger probe reads 3 points above the blood gas.', po2: 45, slope: 2.1, co2: 53, bic: 29, sens: 0.9, over: 3 },
];
export interface OxMove { t: number; fi: number; niv: boolean }
export interface OxNow { t: number; po2: number; sat: number; probe: number; co2: number; ph: number }
/** CO2 the patient settles at: no added rise until PaO2 passes 60, then up to 34 mmHg more (the size seen in the Austin trial). */
export const co2Goal = (p: OxPt, po2: number, niv: boolean) => { const add = po2 > 60 ? 34 * p.sens * (1 - Math.exp(-(po2 - 60) / 30)) : 0; const v = p.co2 + add; return niv ? p.co2 - 6 + (v - p.co2) * 0.35 : v; };
/** Minute-by-minute course. Oxygen answers within minutes (half-time 1.5), carbon dioxide slowly (half-time 11). */
export function oxCourse(p: OxPt, moves: OxMove[], until: number): OxNow[] {
  let po2 = p.po2, co2 = p.co2; const out: OxNow[] = []; const T = clamp(Math.floor(until), 0, 60);
  for (let t = 0; t <= T; t += 1) {
    const m = [...moves].reverse().find((x) => x.t <= t) ?? { t: 0, fi: 21, niv: false };
    if (t > 0) { const goal = Math.min(260, p.po2 + p.slope * (m.fi - 21) + (m.niv ? 4 : 0)); po2 = goal + (po2 - goal) * Math.pow(0.5, 1 / 1.5); const cg = co2Goal(p, po2, m.niv); co2 = cg + (co2 - cg) * Math.pow(0.5, 1 / 11); }
    const sat = satOf(po2); const bic = p.bic + (co2 - p.co2) / 10;
    out.push({ t, po2: round(po2, 1), sat: round(sat, 1), probe: round(Math.min(100, sat + p.over), 0), co2: round(co2, 1), ph: round(phOf(co2, bic), 2) });
  }
  return out;
}
export const inBand = (xs: OxNow[]) => { const y = xs.slice(5); return y.length ? Math.round((100 * y.filter((v) => v.sat >= 87.5 && v.sat <= 92.5).length) / y.length) : 0; };

/* ───────── after-attack ───────── */
export type Place = 'home' | 'hospital';
/** Heart events per 100 person-years by days since the attack (SUMMIT, Kunisaki 2018). */
export const RATES: Record<Place, { base: number; bands: [number, number][] }> = { home: { base: 2.3, bands: [[30, 8.8], [90, 4.4], [365, 4.0]] }, hospital: { base: 2.4, bands: [[30, 26.7], [90, 9.9], [365, 4.9]] } };
export const rateOn = (w: Place, day: number) => (RATES[w].bands.find(([d]) => day <= d) ?? [0, RATES[w].base])[1];
/** Events per 1,000 people from day 0 to `day`. */
export function eventsBy(w: Place, day: number, calm = false) {
  const D = clamp(day, 0, 365); if (calm) return (RATES[w].base * D) / 36.5;
  let last = 0, sum = 0; for (const [end, r] of RATES[w].bands) { const a = Math.max(0, Math.min(D, end) - last); sum += (a * r) / 36.5; last = end; } return sum;
}
export interface Task { id: string; by: number; when: string; what: string; why: string; only?: Place }
export const TASKS: Task[] = [
  { id: 'inh', by: 0, when: 'Before home', what: 'Watch the inhaler technique, fix the maintenance plan', why: 'One moderate or severe attack is a reason to step up.', only: 'hospital' },
  { id: 'plan', by: 0, when: 'Before home', what: 'Written action plan and a stop date for the steroid', why: 'Five days, then stop. No taper is needed after 5 days.', },
  { id: 'smoke', by: 0, when: 'Before home', what: 'Start medicine to stop smoking, if the person smokes', why: 'Begun in hospital and kept going, not left for later.' },
  { id: 'call', by: 3, when: 'By 72 hours', what: 'Phone call: better, same or worse?', why: 'Checks that medicines were collected and that oxygen, if any, works.' },
  { id: 'rehab', by: 21, when: 'By 3 weeks', what: 'First rehabilitation session', why: 'Cuts readmission by about half (odds ratio 0.48).' },
  { id: 'visit', by: 30, when: 'By 1 month', what: 'Visit: heart, inhaler, saturation at rest', why: 'The month of highest heart risk. Ask about chest pain, swelling, palpitations.' },
  { id: 'three', by: 90, when: 'At 3 months', what: 'Spirometry, repeat oxygen test, vaccines', why: 'Oxygen started in an attack is retested now: many no longer need it.' },
];

/* ───────── oxygen-criteria ───────── */
export interface LtotPt { po2: number; sat: number; edema: boolean; hct: number; pwave: boolean; weeks: number }
export type LtotAns = 'yes' | 'no' | 'wait';
export function ltot(p: LtotPt): { ans: LtotAns; why: string } {
  const low = p.po2 <= 55 || p.sat <= 88; const edge = (p.po2 >= 56 && p.po2 <= 59) || p.sat === 89; const sign = p.edema || p.hct >= 55 || p.pwave;
  const meets = low || (edge && sign);
  if (meets && p.weeks < 8) return { ans: 'wait', why: 'Low enough today, but the attack is too recent. Give oxygen now if needed and retest when stable, 2 to 3 months later.' };
  if (low) return { ans: 'yes', why: `${p.po2 <= 55 ? `PaO2 ${p.po2} mmHg is 55 or less` : `Saturation ${p.sat}% is 88 or less`} at rest while stable. Long-term oxygen for at least 15 hours a day.` };
  if (edge && sign) return { ans: 'yes', why: `In the band of 56 to 59 mmHg or 89%, and there is a sign of strain (${[p.edema && 'leg edema', p.hct >= 55 && `hematocrit ${p.hct}%`, p.pwave && 'P pulmonale'].filter(Boolean).join(', ')}).` };
  if (edge) return { ans: 'no', why: 'In the band of 56 to 59 mmHg or 89%, but with no edema, hematocrit under 55% and no P pulmonale. Retest later.' };
  return { ans: 'no', why: 'Above the cut. In this range long-term oxygen did not change deaths or admissions (LOTT, 738 people).' };
}
export function ltotPt(seed: number): LtotPt {
  const R = rng(seed * 104729 + 7); const kind = seed % 5;
  const po2 = kind === 0 ? int(R, 46, 55) : kind === 1 || kind === 2 ? int(R, 56, 59) : kind === 3 ? int(R, 61, 70) : int(R, 47, 55);
  const sat = Math.round(satOf(po2)); const sign = kind === 1; const which = int(R, 0, 2);
  return { po2, sat: kind === 1 || kind === 2 ? Math.max(89, sat) : sat, edema: sign && which === 0, hct: sign && which === 1 ? int(R, 55, 60) : int(R, 41, 53), pwave: sign && which === 2, weeks: kind === 4 ? int(R, 1, 3) : int(R, 9, 40) };
}
/** Constant-hazard survival drawn from one end result. */
export const survAt = (end: number, years: number, t: number) => Math.exp((Math.log(clamp(end, 0.001, 0.999)) * t) / years);

/* ───────── rehab-weeks ───────── */
export type After = 'none' | 'home' | 'group';
export const AFTER: Record<After, { l: string; half: number; keep: number }> = { none: { l: 'Nothing', half: 20, keep: 0 }, home: { l: 'Own walking plan', half: 34, keep: 0.2 }, group: { l: 'A group each week', half: 50, keep: 0.6 } };
/** Meters gained and breathlessness score gained (CRQ) by week 0 to 52. Full gain 44 m and 0.79 points (Cochrane 2015). */
export function rehab(sessions: number[], after: After): { w: number; m: number; crq: number }[] {
  let k = 0; const out = [{ w: 0, m: 0, crq: 0 }];
  for (let w = 1; w <= 52; w += 1) {
    if (w <= 8) { const s = clamp(sessions[w - 1] ?? 0, 0, 3); k = s === 0 ? k * 0.92 : Math.min(1, k + [0, 0.06, 0.125, 0.14][s]); }
    else { const a = AFTER[after]; const f = k8(sessions) * a.keep; k = f + (k - f) * Math.pow(0.5, 1 / a.half); }
    out.push({ w, m: round(44 * k, 1), crq: round(0.79 * k, 2) });
  }
  return out;
}
const k8 = (s: number[]) => s.slice(0, 8).reduce((k, v) => { const x = clamp(v ?? 0, 0, 3); return x === 0 ? k * 0.92 : Math.min(1, k + [0, 0.06, 0.125, 0.14][x]); }, 0);

/* ───────── cabin-altitude ───────── */
/** PaO2 at 8,000 ft from PaO2 on the ground, mmHg (regression, Dillard; quoted in Kelly 2008 and later reviews). */
export const at8000 = (ground: number) => 0.41 * ground + 17.652;
/** Straight line between the ground value and the 8,000 ft estimate. */
export const atFeet = (ground: number, ft: number) => ground + ((Math.min(ground, at8000(ground)) - ground) * clamp(ft, 0, 8000)) / 8000;

/* ───────── copd-shots ───────── */
export type Pneu = 'none' | 'ppsv23' | 'pcv13' | 'pcv15' | 'done';
export interface ShotIn { age: number; flu: boolean; covid: boolean; rsv: boolean; pneu: Pneu; pneuYears: number; zoster: number; tdap: boolean; tdYears: number }
export interface Shot { id: string; name: string; state: 'due' | 'done' | 'wait' | 'talk'; say: string }
export function shots(p: ShotIn): Shot[] {
  const pn: Shot = p.pneu === 'done' ? { id: 'pn', name: 'Pneumococcal', state: 'done', say: 'PCV20 or PCV21 completes the series.' }
    : p.pneu === 'none' ? { id: 'pn', name: 'Pneumococcal', state: 'due', say: 'One dose of PCV20 or PCV21 and it is finished. If PCV15 is used, PPSV23 follows a year later. COPD counts from age 19.' }
      : p.pneuYears < 1 ? { id: 'pn', name: 'Pneumococcal', state: 'wait', say: 'Next dose at least 1 year after the last one.' }
        : p.pneu === 'pcv15' ? { id: 'pn', name: 'Pneumococcal', state: 'due', say: 'One dose of PPSV23 now, because it is a year or more after PCV15.' }
          : p.pneu === 'pcv13' ? { id: 'pn', name: 'Pneumococcal', state: 'due', say: 'One dose of PCV20 or PCV21, a year or more after PCV13.' }
            : { id: 'pn', name: 'Pneumococcal', state: 'due', say: 'One conjugate dose (PCV15, 20 or 21), a year or more after PPSV23. No more PPSV23.' };
  return [
    { id: 'flu', name: 'Influenza', state: p.flu ? 'done' : 'due', say: p.age >= 65 ? 'Every fall. From 65 choose an enhanced one: high-dose, adjuvanted or recombinant.' : 'Every fall, any vaccine approved for the age.' },
    { id: 'covid', name: 'COVID-19', state: p.covid ? 'done' : p.age >= 65 ? 'due' : 'talk', say: p.age >= 65 ? 'AAFP: two doses a season from 65, 6 months apart. CDC: an individual decision with the clinician.' : 'AAFP: the updated vaccine, first of all with lung disease. CDC: an individual decision with the clinician.' },
    p.rsv ? { id: 'rsv', name: 'RSV', state: 'done', say: 'One dose for now. It is not a yearly vaccine.' } : p.age >= 50 ? { id: 'rsv', name: 'RSV', state: 'due', say: `One dose${p.age >= 75 ? ', as for everyone from 75' : ' from 50 to 74, because COPD is a listed risk'}. Best in late summer or early fall.` } : { id: 'rsv', name: 'RSV', state: 'wait', say: 'Not recommended by CDC before 50, though two products are licensed from 18 for people at risk.' },
    pn,
    p.zoster >= 2 ? { id: 'zo', name: 'Zoster (recombinant)', state: 'done', say: 'Two doses complete it.' } : p.age >= 50 ? { id: 'zo', name: 'Zoster (recombinant)', state: 'due', say: p.zoster === 1 ? 'Second dose, 2 to 6 months after the first.' : 'Two doses, 2 to 6 months apart.' } : { id: 'zo', name: 'Zoster (recombinant)', state: 'wait', say: 'From 50, or earlier with a weak immune system.' },
    !p.tdap ? { id: 'td', name: 'Tdap (whooping cough)', state: 'due', say: 'One Tdap now, then Td or Tdap every 10 years.' } : p.tdYears >= 10 ? { id: 'td', name: 'Td or Tdap', state: 'due', say: 'Ten years have passed: one booster.' } : { id: 'td', name: 'Td or Tdap', state: 'done', say: `Next booster in ${10 - p.tdYears} year${10 - p.tdYears === 1 ? '' : 's'}.` },
  ];
}

/* ───────── quit-sim ───────── */
export type Med = 'none' | 'patch' | 'gum' | 'combo' | 'bup' | 'var';
export interface MedInfo { id: Med; name: string; ease: number; per100: number; dose: (cig: number, first30: boolean) => string }
/** per100: still not smoking at 6 months or more. Cochrane network 2023; the pair patch plus gum is worked out from its odds ratio 1.93. */
export const MEDS: MedInfo[] = [
  { id: 'none', name: 'No medicine', ease: 0, per100: 6, dose: () => 'Nothing to take. The first 8 days carry most relapses.' },
  { id: 'patch', name: 'Patch', ease: 0.3, per100: 8, dose: (c) => patchPlan(c) },
  { id: 'gum', name: 'Gum or lozenge', ease: 0.3, per100: 9, dose: (_, f) => `${gumMg(f)} mg, one every 1 to 2 hours for 6 weeks, then every 2 to 4 hours for 3 weeks, then every 4 to 8 hours for 3 weeks.` },
  { id: 'combo', name: 'Patch plus gum', ease: 0.48, per100: 11, dose: (c, f) => `${patchPlan(c)} Plus ${gumMg(f)} mg gum or lozenge for cravings.` },
  { id: 'bup', name: 'Bupropion SR', ease: 0.32, per100: 9, dose: () => '150 mg once a day for 3 days, then 150 mg twice a day, at least 8 hours apart. Start 1 week before the quit day, 7 to 12 weeks.' },
  { id: 'var', name: 'Varenicline', ease: 0.55, per100: 14, dose: () => '0.5 mg once a day on days 1 to 3, 0.5 mg twice a day on days 4 to 7, then 1 mg twice a day. Quit on day 8. 12 weeks, then 12 more if stopped.' },
];
export const gumMg = (first30: boolean) => (first30 ? 4 : 2);
/** Patch strength in mg by week (over-the-counter label). */
export const patchAt = (cig: number, week: number) => (cig > 10 ? (week <= 6 ? 21 : week <= 8 ? 14 : week <= 10 ? 7 : 0) : week <= 6 ? 14 : week <= 8 ? 7 : 0);
export const patchPlan = (cig: number) => (cig > 10 ? '21 mg a day for 6 weeks, 14 mg for 2 weeks, 7 mg for 2 weeks.' : '14 mg a day for 6 weeks, then 7 mg for 2 weeks.');
export interface Trig { day: number; text: string; hit: number }
const TRIG = ['The first coffee of the morning, and the hand reaches for a pack.', 'A row on the phone with the landlord.', 'Friday night, two drinks, a friend holds out a cigarette.', 'Stuck in traffic for forty minutes.', 'A break at work: everyone goes outside.', 'Bad news from the family.', 'A big meal, and the old habit after it.', 'Bored on a rainy Sunday.', 'A party, and somebody offers a vape.'];
export function trigs(seed: number): Trig[] {
  const R = rng(seed * 613 + 5); const pool = TRIG.map((t) => [t, R()] as const).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  return [int(R, 1, 2), int(R, 4, 6), int(R, 8, 11), int(R, 17, 24), int(R, 36, 48), int(R, 60, 74)].map((day, i) => ({ day, text: pool[i % pool.length], hit: round(between(R, 2, 3.4), 1) }));
}
export type Act = 'aid' | 'move' | 'call' | 'smoke';
export interface Did { day: number; act: Act }
/** Craving 0 to 10 on a day after the quit day. Peaks in the first days, fades over weeks; a cigarette sets it back. */
export function craving(day: number, dep: number, med: Med, support: boolean, did: Did[]) {
  const ease = (MEDS.find((m) => m.id === med) ?? MEDS[0]).ease; const slips = did.filter((d) => d.act === 'smoke' && d.day < day);
  const base = (3.5 + dep * 0.65) * Math.pow(0.5, Math.max(0, day) / 16) + 0.6;
  const back = slips.reduce((a, d) => a + 2.2 * Math.pow(0.5, (day - d.day) / 7), 0);
  const good = did.filter((d) => d.act !== 'smoke' && d.day < day).length * 0.15;
  return clamp(round(base * (1 - ease) * (support ? 0.88 : 1) + back - good, 1), 0, 10);
}
export const nnt = (a: number, b: number) => (Math.abs(a - b) < 1e-9 ? 0 : 100 / Math.abs(a - b));

/* ───────── nicotine-levels ───────── */
const KE = Math.LN2 / 2; // per hour, half-life 2 hours
/** Rise and fall of one fast dose, peak 1 at about half an hour. */
const wave = (h: number) => { if (h <= 0) return 0; const ka = 6; const f = (x: number) => Math.exp(-KE * x) - Math.exp(-ka * x); const tm = Math.log(ka / KE) / (ka - KE); return f(h) / f(tm); };
export interface NicIn { cigs: number; patch: number; gum: number; gumMg: number }
/** Blood nicotine in ng/mL by the hour from 6 am to 6 am on a settled day. */
export function nicotine(p: NicIn): { h: number; cig: number; patch: number; gum: number; both: number }[] {
  const awake = 16; const times = (n: number) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => 1 + (i * (awake - 0.5)) / Math.max(1, Math.round(n) - 1 || 1));
  const cT = times(p.cigs), gT = times(p.gum); const boost = 11, gumPeak = p.gumMg === 4 ? 10 : 6; const top = p.patch === 21 ? 20 : p.patch === 14 ? 13.5 : p.patch === 7 ? 7 : 0;
  const sum = (ts: number[], h: number, f: (x: number) => number) => ts.reduce((a, t) => a + f(h - t) + f(h - t + 24), 0);
  return Array.from({ length: 97 }, (_, i) => {
    const h = i / 4; const cig = sum(cT, h, (x) => (x > 0 ? boost * Math.exp(-KE * x) : 0));
    const gum = sum(gT, h, (x) => gumPeak * 0.62 * wave(x)); const up = h < 1 ? 0.55 * Math.pow(0.5, h / 3) : 0.7 + 0.3 * Math.min(1, (h - 1) / 5) - 0.35 * (Math.max(0, h - 7) / 17);
    const patch = top * (h < 1 ? 0.65 : up); return { h, cig: round(cig, 1), patch: round(patch, 1), gum: round(gum, 1), both: round(patch + gum, 1) };
  });
}

/* ───────── years-after ───────── */
export const FEV: Record<'man' | 'woman', { start: number; smoke: number; quit: number }> = { man: { start: 3.1, smoke: 66.1, quit: 30.2 }, woman: { start: 2.3, smoke: 54.2, quit: 21.5 } };
/** FEV1 in liters at an age, from 45, smoking until quitAge (999 = never stops). Lung Health Study slopes. */
export function fevAt(sex: 'man' | 'woman', age: number, quitAge: number) { const s = FEV[sex]; const a = clamp(age, 45, 85); const y = Math.max(0, Math.min(a, quitAge) - 45); const z = Math.max(0, a - Math.max(45, quitAge)); return Math.max(0.4, s.start - (y * s.smoke + z * s.quit) / 1000); }
export interface Lane { id: string; name: string; from: number; to: number; half: string; end: string }
export const LANES: Lane[] = [
  { id: 'air', name: 'Cough and breath', from: 0.08, to: 1, half: 'less cough and breathlessness', end: 'done within 1 to 12 months' },
  { id: 'mi', name: 'Heart attack', from: 1, to: 2, half: 'risk drops sharply', end: 'sharp fall within 1 to 2 years' },
  { id: 'chd', name: 'Heart disease', from: 3, to: 15, half: 'added risk half gone by 3 to 6 years', end: 'close to a never-smoker at 15 years' },
  { id: 'mouth', name: 'Mouth and throat cancer', from: 5, to: 20, half: 'added risk half gone by 5 to 10 years', end: 'close to a never-smoker at 20 years' },
  { id: 'lung', name: 'Lung cancer', from: 10, to: 15, half: 'added risk falling', end: 'added risk half gone after 10 to 15 years; it stays above a never-smoker' },
];

/* ───────── pack-years ───────── */
export interface Spell { from: number; to: number; cigs: number }
export const packYears = (xs: Spell[]) => xs.reduce((a, s) => a + (Math.max(0, s.to - s.from) * Math.max(0, s.cigs)) / 20, 0);
export type Screen = 'yes' | 'age' | 'dose' | 'quit';
/** USPSTF 2021: age 50 to 80, 20 pack-years or more, smoking now or stopped within 15 years. */
export function screen(age: number, py: number, since: number): Screen { return age < 50 || age > 80 ? 'age' : py < 20 ? 'dose' : since > 15 ? 'quit' : 'yes'; }
export interface Smoker { age: number; spells: Spell[]; since: number; now: boolean }
export function smoker(seed: number): Smoker {
  const R = rng(seed * 4099 + 3); const kind = seed % 5; const age = kind === 1 ? int(R, 40, 49) : int(R, 52, 78); const start = int(R, 15, 20);
  const since = kind === 2 ? int(R, 16, Math.min(24, age - start - 12)) : kind === 3 ? 0 : int(R, 0, 12); const end = age - since; const mid = start + Math.max(4, Math.round((end - start) * between(R, 0.3, 0.7)));
  const a = kind === 4 ? 5 : pick(R, [15, 20, 25, 30]), b = kind === 4 ? pick(R, [5, 10]) : pick(R, [10, 15, 20]);
  return { age, spells: [{ from: start, to: Math.min(mid, end), cigs: a }, { from: Math.min(mid, end), to: end, cigs: b }], since, now: since === 0 };
}

export const TESTS: SelfTest[] = [
  ['pack-years: 10 a day for 20 years, then 30 a day for 10', packYears([{ from: 20, to: 40, cigs: 10 }, { from: 40, to: 50, cigs: 30 }]), 25, 0.001],
  ['PaO2 at 8,000 ft from 70 on the ground', at8000(70), 46.35, 0.01],
  ['patch in week 7, 20 cigarettes a day', patchAt(20, 7), 14, 0],
  ['patch in week 7, 8 cigarettes a day', patchAt(8, 7), 7, 0],
  ['treat how many: 14 against 6 per 100', nnt(14, 6), 12.5, 0.001],
  ['prednisone 40 mg for 5 days, total mg', 40 * 5, 200, 0],
  ['saturation at PaO2 60', satOf(60), 90.6, 0.6],
  ['pH at PaCO2 40, bicarbonate 24', phOf(40, 24), 7.39, 0.01],
  ['heart events per 1,000 in 30 days after hospital', eventsBy('hospital', 30), 21.95, 0.05],
  ['FEV1 of a man at 65 who stopped at 55', fevAt('man', 65, 55), 2.137, 0.002],
  ['full rehab reaches 44 m at week 8', rehab([2, 2, 2, 2, 2, 2, 2, 2], 'none')[8].m, 44, 0.1],
  ['carbon dioxide of a retainer does not climb at PaO2 58', co2Goal(OXPTS[0], 58, false), 55, 0.001],
];
