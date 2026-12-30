import { normals } from '../longrun';
import { rng } from '../skin';
import type { SelfTest } from './types';

// Depression and safety. Pure math and seeded patients, no React.

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
export const round = (v: number, d = 0) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : 0);
const pick = <T,>(R: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
/** A well-mixed seed, so that neighbors do not look alike. */
const mix = (s: number) => ((s * 2654435761) >>> 0) % 2147483647 || 7;

/* ---------- 1a. PHQ-9 ---------- */

/** Own short labels for the nine items, not the questionnaire wording. */
export const ITEMS = ['Interest', 'Low mood', 'Sleep', 'Energy', 'Appetite', 'Self-worth', 'Focus', 'Pace', 'Thoughts of death'] as const;
export const total = (v: number[]) => v.reduce((a, b) => a + clamp(Math.round(b), 0, 3), 0);
export interface Band { lo: number; hi: number; name: string; hue: number; next: string }
export const BANDS: Band[] = [
  { lo: 0, hi: 4, name: 'Minimal', hue: 150, next: 'Under treatment this is remission. Untreated: screen again when there is a reason.' },
  { lo: 5, hi: 9, name: 'Mild', hue: 90, next: 'Interview. Activity, support and a repeat in 2 to 4 weeks.' },
  { lo: 10, hi: 14, name: 'Moderate', hue: 45, next: 'Positive screen. Interview; if it is depression, therapy or a drug.' },
  { lo: 15, hi: 19, name: 'Moderately severe', hue: 22, next: 'Interview now. Therapy, a drug, or both.' },
  { lo: 20, hi: 27, name: 'Severe', hue: 350, next: 'Interview now. Drug plus therapy, and early specialist advice.' },
];
export const bandOf = (t: number) => BANDS.find((b) => t >= b.lo && t <= b.hi) ?? BANDS[t < 0 ? 0 : 4];
/** Percent drop from the start. Positive is better. */
export const dropPct = (from: number, to: number) => (from > 0 ? ((from - to) / from) * 100 : 0);
export type Status = 'remission' | 'response' | 'real' | 'noise' | 'worse';
export const STATUS_NAME: Record<Status, string> = { remission: 'Remission', response: 'Response, not remission', real: 'Real change, no response yet', noise: 'No real change', worse: 'Really worse' };
export function statusOf(from: number, to: number): Status {
  if (to >= from + 5) return 'worse';
  if (to < 5 && from >= 10) return 'remission';
  if (dropPct(from, to) >= 50) return 'response';
  return from - to >= 5 ? 'real' : 'noise';
}
export const VISIT_WEEKS = [0, 2, 4, 8, 12, 24];
export interface PhqRecord { id: number; name: string; grid: number[][]; totals: number[]; status: Status; alert: boolean; stuck: number | null }
const NAMES = ['Ana, 29', 'Luis, 44', 'Bea, 67', 'Tom, 35', 'Aisha, 51', 'Minh, 23', 'Carol, 72', 'Jamal, 38', 'Ines, 58', 'Peter, 47'];
/** Six visits of nine answers. The path is chosen first, then spread over the items. */
export function makeRecord(seed: number): PhqRecord {
  const R = rng(mix(seed + 11)); const N = normals(mix(seed + 71));
  const start = 12 + Math.floor(R() * 11); const path = pick(R, ['well', 'half', 'some', 'flat', 'worse', 'well', 'half'] as const);
  const end = path === 'well' ? 1 + Math.floor(R() * 4) : path === 'half' ? Math.max(5, Math.floor(start * 0.45)) : path === 'some' ? Math.max(start - 6, Math.ceil(start * 0.58)) : path === 'flat' ? start - 1 : Math.min(25, start + 6);
  const stuck = R() < 0.4 ? pick(R, [2, 3]) : null; const alertV = R() < 0.35 ? 2 + Math.floor(R() * 4) : -1;
  const w = ITEMS.map((_, i) => (i < 2 ? 1.35 : i === 7 ? 0.6 : i === 8 ? 0 : 0.8 + R() * 0.5));
  const grid = VISIT_WEEKS.map((wk, v) => {
    const goal = v === 0 ? start : v === 5 ? end : Math.round(end + (start - end) * Math.pow(0.5, wk / 5) + N() * 0.8);
    const row = ITEMS.map(() => 0); row[8] = v === alertV ? 1 : 0;
    if (stuck !== null && goal > 2) row[stuck] = Math.min(3, goal - row[8]);
    let left = clamp(goal, 0, 24) - row[8] - (stuck !== null ? row[stuck] : 0);
    while (left > 0) { let b = -1, best = -1; for (let i = 0; i < 8; i++) { const s = row[i] < 3 ? w[i] / (row[i] + 1) : -1; if (s > best) { best = s; b = i; } } if (b < 0) break; row[b]++; left--; }
    return row;
  });
  const totals = grid.map(total);
  return { id: seed, name: NAMES[Math.abs(seed) % NAMES.length], grid, totals, status: statusOf(totals[0], totals[5]), alert: grid.some((g) => g[8] > 0), stuck: stuck !== null && grid[5][stuck] >= 2 ? stuck : null };
}

/* ---------- 1b. what a positive screen means ---------- */

export interface Screen { v: string; l: string; se: number; sp: number; note: string }
export const SCREENS: Screen[] = [
  { v: 'p9', l: 'PHQ-9, 10+', se: 0.88, sp: 0.85, note: 'Adults, 29 studies.' },
  { v: 'p2', l: 'PHQ-2, 2+', se: 0.91, sp: 0.67, note: 'Misses few, but one in three healthy people is positive.' },
  { v: 'p3', l: 'PHQ-2, 3+', se: 0.72, sp: 0.85, note: 'Misses more than a quarter of cases.' },
  { v: 'seq', l: 'PHQ-2, then PHQ-9', se: 0.82, sp: 0.87, note: '57% fewer people fill in the long form.' },
  { v: 'teen', l: 'Teen PHQ-9, 11+', se: 0.895, sp: 0.775, note: '442 teenagers aged 13 to 17.' },
];
export function screenMath(prev: number, se: number, sp: number, n = 100) {
  const p = clamp(prev, 0, 1); const tp = n * p * se, fn = n * p * (1 - se), fp = n * (1 - p) * (1 - sp), tn = n * (1 - p) * sp;
  return { tp, fn, fp, tn, ppv: tp + fp > 0 ? tp / (tp + fp) : 0, npv: tn + fn > 0 ? tn / (tn + fn) : 0 };
}

/* ---------- 1c. depression or a mimic ---------- */

export type Dx = 'mdd' | 'bipolar' | 'grief' | 'medical' | 'adjust';
export const DX_NAME: Record<Dx, string> = { mdd: 'Major depression', bipolar: 'Bipolar depression', grief: 'Grief', medical: 'Medical cause', adjust: 'Adjustment disorder' };
export type Ask = 'highs' | 'loss' | 'body' | 'time' | 'worth' | 'joy';
export const ASKS: { k: Ask; q: string }[] = [
  { k: 'time', q: 'When did it start, and what was going on?' },
  { k: 'highs', q: 'Any days of high energy on little sleep?' },
  { k: 'loss', q: 'Has anyone close to you died?' },
  { k: 'joy', q: 'Does anything still give you pleasure?' },
  { k: 'worth', q: 'How do you feel about yourself?' },
  { k: 'body', q: 'Weight, cold, snoring, new medicines?' },
];
export interface Mimic { who: string; phq: number; ans: Record<Ask, string>; dx: Dx; tip: Ask; why: string; next: string }
export function makeMimic(seed: number): Mimic {
  const R = rng(mix(seed + 303)); const dx = pick(R, ['mdd', 'bipolar', 'grief', 'medical', 'adjust'] as const);
  const age = dx === 'bipolar' ? 17 + Math.floor(R() * 14) : dx === 'grief' ? 40 + Math.floor(R() * 40) : 16 + Math.floor(R() * 60);
  const job = age < 19 ? 'student' : pick(R, ['driver', 'nurse', 'cook', 'teacher', 'roofer', 'cashier', 'accountant', 'musician']); const older = age > 66 ? `retired ${job}` : job;
  const phq = dx === 'adjust' ? 8 + Math.floor(R() * 4) : 10 + Math.floor(R() * 10); const wk = 3 + Math.floor(R() * 8);
  const med = pick(R, [
    { a: 'Always cold, constipated, 6 kg heavier since spring.', n: 'TSH first. It is probably an underactive thyroid.' },
    { a: 'Loud snoring, wakes choking, asleep at red lights.', n: 'A sleep study first, and no driving when sleepy.' },
    { a: 'Heavy periods for a year, breathless on stairs.', n: 'Blood count and ferritin first.' },
    { a: 'It began two weeks after a course of steroid tablets.', n: 'Talk to the prescriber about the steroid.' },
  ]);
  const base: Record<Ask, string> = { time: `It crept up ${wk} weeks ago. Nothing special happened.`, highs: 'No, never.', loss: 'No.', joy: pick(R, ['Nothing. Not even my dog.', 'I stopped music. It means nothing now.']), worth: pick(R, ['I am a burden to everyone.', 'I fail at all of it.']), body: 'Nothing new. I sleep badly and eat little.' };
  if (dx === 'mdd') { if (R() < 0.35) base.loss = 'My uncle, five years ago. I think of him fondly.'; return { who: `${age}-year-old ${older}`, phq, ans: base, dx, tip: 'joy', why: 'Weeks of constant low mood with no pleasure and harsh self-blame, no past highs, no loss and no illness that explains it.', next: 'Therapy, a drug or both, by severity and wish.' }; }
  if (dx === 'bipolar') return { who: `${age}-year-old ${older}`, phq, dx, tip: 'highs', ans: { ...base, time: 'The third time since school. Each one starts within days.', highs: pick(R, ['Last year I slept 3 hours for a week and felt amazing. Friends were worried.', 'In May I started four projects, talked all night and spent my savings.']), body: 'I sleep 12 hours and eat all day.' }, why: 'A past spell of days with high energy, little need for sleep and odd choices, seen by others. The third episode at a young age and long sleep also point there.', next: 'No antidepressant alone. Early referral.' };
  if (dx === 'grief') return { who: `${age}-year-old ${older}`, phq, dx, tip: 'worth', ans: { ...base, time: `It comes in waves, since ${wk} weeks.`, loss: pick(R, ['My wife, in the spring.', 'My brother. We spoke every day.', 'My mother. I cared for her at home.']), joy: 'Yes, when the grandchildren tell stories about old times.', worth: 'I did right by them. I just miss them.' }, why: 'Waves tied to the person, with pleasure and self-worth preserved. The death alone does not settle it: depression can follow a death too.', next: 'Support, and a visit in 2 to 4 weeks to see that it moves.' };
  if (dx === 'medical') return { who: `${age}-year-old ${older}`, phq, dx, tip: 'body', ans: { ...base, joy: 'I would enjoy things if I had any energy.', worth: 'I am fine. My body is not.', body: med.a }, why: 'Body symptoms lead, self-worth is kept, and there is a cause you can test or remove.', next: `${med.n} Repeat the PHQ-9 after treatment.` };
  return { who: `${age}-year-old ${older}`, phq, dx, tip: 'time', ans: { ...base, time: pick(R, ['Since I lost my job a month ago. Before that I was fine.', 'Since the divorce papers came, five weeks ago.', 'Since we moved here in summer and I lost my friends.']), joy: 'Yes, at the weekend with my friends I forget it.', worth: 'I am worried, but I will get through it.', body: 'I sleep a bit less.' }, why: 'A clear stressor just before, fewer than five symptoms, and good hours in between.', next: 'Problem-solving, support and a repeat PHQ-9 in 2 to 4 weeks. It can grow into depression.' };
}

/* ---------- 2a. ranking drugs by what matters ---------- */

export type Wish = 'sex' | 'weight' | 'sleep' | 'forget' | 'energy' | 'stopEasy';
export type Flag = 'eating' | 'seizure' | 'qt' | 'over60' | 'bp' | 'bleed' | 'teen';
export const WISHES: { k: Wish; l: string }[] = [
  { k: 'sex', l: 'Keep my sex life' }, { k: 'weight', l: 'No weight gain' }, { k: 'sleep', l: 'I cannot sleep' }, { k: 'energy', l: 'Not be sleepier' }, { k: 'forget', l: 'I forget tablets' }, { k: 'stopEasy', l: 'Easy to stop later' },
];
export const FLAGS: { k: Flag; l: string }[] = [
  { k: 'over60', l: 'Over 60' }, { k: 'bp', l: 'High blood pressure' }, { k: 'qt', l: 'Long QT' }, { k: 'seizure', l: 'Seizures' }, { k: 'eating', l: 'Anorexia or bulimia, ever' }, { k: 'bleed', l: 'Takes a blood thinner' }, { k: 'teen', l: 'Age 12 to 17' },
];
export interface Drug { id: string; name: string; dose: string; old: string; fit: Record<Wish, number>; hue: number }
/** fit: -1 worse than most, 0 average, 1 better than most. From the CANMAT text, labels and the 2024 weight cohort. */
export const DRUGS: Drug[] = [
  { id: 'sert', name: 'Sertraline', dose: '50 mg, up to 200 mg', old: 'start 25 mg', hue: 212, fit: { sex: -1, weight: 0, sleep: 0, energy: 0, forget: 0, stopEasy: 0 } },
  { id: 'esc', name: 'Escitalopram', dose: '10 mg, up to 20 mg', old: 'start 5 mg, usual limit 10 mg', hue: 190, fit: { sex: -1, weight: -0.5, sleep: 0, energy: 0, forget: 0, stopEasy: 0 } },
  { id: 'cit', name: 'Citalopram', dose: '20 mg, up to 40 mg', old: 'start 10 mg, limit 20 mg', hue: 170, fit: { sex: -1, weight: -0.2, sleep: 0, energy: 0, forget: 0, stopEasy: 0 } },
  { id: 'flu', name: 'Fluoxetine', dose: '20 mg, up to 80 mg', old: 'start 10 mg', hue: 45, fit: { sex: -1, weight: 0.2, sleep: -0.5, energy: 0.5, forget: 1, stopEasy: 1 } },
  { id: 'ven', name: 'Venlafaxine XR', dose: '75 mg, up to 225 mg', old: 'start 37.5 mg', hue: 22, fit: { sex: -1, weight: -0.2, sleep: 0, energy: 0, forget: -1, stopEasy: -1 } },
  { id: 'dul', name: 'Duloxetine', dose: '30 mg, then 60 mg', old: 'start 20 mg', hue: 325, fit: { sex: -0.5, weight: -0.5, sleep: 0, energy: 0, forget: -0.5, stopEasy: -0.3 } },
  { id: 'bup', name: 'Bupropion XL', dose: '150 mg, then 300 mg', old: 'start 150 mg', hue: 150, fit: { sex: 1, weight: 1, sleep: -1, energy: 1, forget: 0, stopEasy: 1 } },
  { id: 'mir', name: 'Mirtazapine', dose: '15 mg at night, up to 45 mg', old: 'start 7.5 mg', hue: 262, fit: { sex: 1, weight: -1, sleep: 1, energy: -1, forget: 0, stopEasy: 1 } },
];
const GOOD: Record<Wish, string> = { sex: 'few sexual side effects', weight: 'least weight gain', sleep: 'helps sleep', energy: 'not sedating', forget: 'leaves the body slowly, forgives a missed dose', stopEasy: 'few symptoms on stopping' };
const BAD: Record<Wish, string> = { sex: 'often delays orgasm or lowers desire', weight: 'more weight gain', sleep: 'can keep you awake', energy: 'makes many people sleepy', forget: 'a missed dose is felt within a day', stopEasy: 'needs a slow taper' };
export interface Ranked { d: Drug; score: number; pro: string[]; con: string[]; out: string | null; warn: string[] }
export function rankDrugs(w: Wish[], f: Flag[]): Ranked[] {
  const has = (x: Flag) => f.includes(x);
  return DRUGS.map((d) => {
    const pro: string[] = [], con: string[] = [], warn: string[] = []; let s = 5; let out: string | null = null;
    w.forEach((k) => { const v = d.fit[k]; s += v * 1.6; if (v >= 0.4) pro.push(GOOD[k]); if (v <= -0.4) con.push(BAD[k]); });
    if (d.id === 'bup' && has('eating')) out = 'Contraindicated after anorexia or bulimia: seizure risk';
    if (d.id === 'bup' && has('seizure')) out = 'Contraindicated with a seizure disorder';
    if (d.id === 'cit' && has('qt')) out = 'Lengthens the QT interval';
    if (has('teen') && d.id !== 'flu' && d.id !== 'esc') out = 'Not approved for depression at this age in the US';
    if (d.id === 'esc' && has('qt')) { s -= 1.5; warn.push('close relative of citalopram: ECG and advice first'); }
    if (d.id === 'cit' && has('over60')) { s -= 1; warn.push('limit 20 mg over 60'); }
    if (has('bp') && (d.id === 'ven' || d.id === 'dul')) { s -= d.id === 'ven' ? 1.5 : 0.7; warn.push('can raise blood pressure'); }
    if (has('bp') && d.id === 'bup') { s -= 0.7; warn.push('check blood pressure'); }
    const ser = !['bup', 'mir'].includes(d.id);
    if (has('bleed') && ser) { s -= 1.2; warn.push('adds to bleeding risk'); }
    if (has('over60') && ser) warn.push('check sodium');
    return { d, score: out ? 0 : clamp(s, 0.5, 10), pro, con, out, warn };
  }).sort((a, b) => b.score - a.score);
}

/* ---------- 2b. the first months: a simulated course ---------- */

export type Rx = { sert: number; bup: number; therapy: boolean; add: boolean };
export const RX0: Rx = { sert: 0, bup: 0, therapy: false, add: false };
export const VISITS = [0, 1, 2, 4, 6, 8, 12, 16];
export interface StartPt { name: string; who: string; phq: number; sert: number; bup: number; gut: number; sex: number; hint: string }
/** sert, bup: share of symptoms removed at full effect. Average people in trials: about half respond. */
export const START_PTS: StartPt[] = [
  { name: 'Marcus, 41', who: 'Warehouse lead, first episode.', phq: 18, sert: 0.72, bup: 0.45, gut: 0.8, sex: 0.7, hint: 'He answered to sertraline, but only at a proper dose.' },
  { name: 'Lena, 26', who: 'Nurse on night shifts, second episode.', phq: 16, sert: 0.18, bup: 0.62, gut: 1, sex: 0.3, hint: 'Sertraline did little for her at any dose. The switch was the key.' },
  { name: 'Sam, 63', who: 'Retired, lives alone, pain in both knees.', phq: 21, sert: 0.45, bup: 0.3, gut: 0.6, sex: 0.4, hint: 'A partial responder: a second treatment on top closed the gap.' },
  { name: 'Ivy, 33', who: 'Baker. Stomach upsets easily.', phq: 17, sert: 0.68, bup: 0.4, gut: 1.7, sex: 0.5, hint: 'Rough first two weeks, then a full response.' },
];
export const doseFx = (sert: number) => (sert <= 0 ? 0 : clamp(0.45 + (0.55 * (sert - 25)) / 125, 0.3, 1));
export interface Wk { w: number; phq: number; gut: number; sex: number }
/** plan[i] is what the person takes from VISITS[i] on. Weekly steps up to week `to`. */
export function firstWeeks(p: StartPt, plan: Rx[], to: number): Wk[] {
  const at = (w: number) => { let k = 0; VISITS.forEach((v, i) => { if (v <= w && i < plan.length) k = i; }); return plan[k] ?? RX0; };
  let gain = 0, gut = 0, sex = 0; let prev: Rx = RX0; const out: Wk[] = [{ w: 0, phq: p.phq, gut: 0, sex: 0 }];
  for (let w = 1; w <= to; w++) {
    const r = at(w - 1); const up = Math.max(0, r.sert - prev.sert) / 50 + Math.max(0, r.bup - prev.bup) / 200;
    gut = clamp(gut * 0.55 + up * 3.4 * p.gut, 0, 10);
    sex += (clamp((r.sert / 100) * p.sex * 6 * (r.bup ? 0.55 : 1), 0, 10) - sex) * 0.35;
    const drug = Math.max(p.sert * doseFx(r.sert), r.bup ? p.bup * (r.bup >= 300 ? 1 : 0.65) : 0); const both = r.sert > 0 && r.bup > 0 ? 0.08 : 0;
    const goal = clamp(1 - (1 - 0.14) * (1 - drug) * (1 - (r.therapy ? 0.25 : 0)) * (1 - (r.add && drug > 0.2 ? 0.25 : 0)) + both, 0, 0.93);
    const active = r.sert > 0 || r.bup > 0 || r.therapy; gain += ((active ? goal : 0.14) - gain) * (w <= 1 ? 0.06 : 0.24);
    prev = r; out.push({ w, phq: round(p.phq * (1 - gain)), gut: round(gut, 1), sex: round(sex, 1) });
  }
  return out;
}
export interface Say { tone: 'ok' | 'warn' | 'stop' | 'info'; text: string; why: string }
export function advise(p: StartPt, w: number, now: Wk, r: Rx, weeksSame: number): Say[] {
  const out: Say[] = []; const d = dropPct(p.phq, now.phq); const none = !r.sert && !r.bup && !r.therapy;
  if (w === 0) return [none ? { tone: 'info', text: 'Choose a start', why: 'Usual start: sertraline 50 mg. Therapy can begin the same day if there is a place.' } : { tone: r.sert > 50 || r.bup > 150 ? 'warn' : 'ok', text: r.sert > 50 || r.bup > 150 ? 'High for a first dose' : 'A sound start', why: r.sert > 50 || r.bup > 150 ? 'A higher start brings more side effects and no faster benefit.' : 'Warn now: side effects in days, benefit in weeks. First contact in 1 to 2 weeks.' }];
  if (none) out.push({ tone: 'stop', text: 'No treatment running', why: `At a PHQ-9 of ${p.phq} at the start, waiting without a plan is not enough.` });
  if (now.gut >= 2.5) out.push({ tone: 'warn', text: 'Stomach upset or restlessness', why: 'It peaks in the first 2 weeks after a start or a step and fades. Hold the dose, take it with food, do not step up yet.' });
  if (now.phq < 5) out.push({ tone: 'ok', text: 'Remission', why: 'PHQ-9 under 5. Keep this treatment for 6 to 12 months from today.' });
  else if (w < 4 && !none) out.push({ tone: 'info', text: 'Too early to judge benefit', why: 'Check safety, side effects and whether the tablets are taken.' });
  else if (d >= 50) out.push({ tone: 'ok', text: `Response: ${Math.round(d)}% better`, why: 'Now aim for remission. Leftover symptoms invite relapse: full dose, therapy, or an added drug.' });
  else if (d < 20 && !none) out.push({ tone: 'stop', text: `Only ${Math.max(0, Math.round(d))}% better`, why: weeksSame < 3 ? 'You changed the plan less than 3 weeks ago. Give it 4 weeks.' : r.sert > 0 && r.sert < 150 ? 'Under 20% at 4 weeks or later: raise the dose if it is tolerated.' : 'Under 20% on a full dose: switch, and add therapy.' });
  else if (!none) out.push({ tone: 'warn', text: `Partly better: ${Math.round(d)}%`, why: r.sert > 0 && r.sert < 100 ? 'Room to raise the dose.' : 'Well tolerated and partly working: add therapy or a second drug rather than starting over.' });
  if (now.sex >= 3) out.push({ tone: 'warn', text: 'Sexual side effect', why: 'Ask, since few people say it. Options: lower dose, change to bupropion, or add bupropion.' });
  if (r.sert > 0 && r.add && w < 4) out.push({ tone: 'warn', text: 'A second drug this early', why: 'Adjuncts are for a partial response after a proper trial.' });
  return out;
}

/* ---------- 2c. STAR*D ---------- */

export const STARD = { paper: [36.8, 30.6, 13.7, 13.0], again: [25.5, 21.3, 13.2, 10.4] };
/** People of 100 starters in remission after each step. The 2006 total assumes that no one leaves; the 2023 one counts those who stayed (1,134, 325 and 106 of 3,110). */
export function stardPeople(which: 'paper' | 'again') {
  if (which === 'again') { const n = [3110, 1134, 325, 106]; return STARD.again.map((r, i) => (r * n[i]) / 3110); }
  let left = 100; return STARD.paper.map((r) => { const x = (left * r) / 100; left -= x; return x; });
}

/* ---------- 3a. relapse after stopping ---------- */

export type How = 'sudden' | 'slow' | 'slowTx' | 'stay';
/** Relative risks against sudden stopping: network meta-analysis of 76 trials, 2026. */
export const HOW: Record<How, { l: string; rr: number; note: string }> = {
  sudden: { l: 'Stop suddenly', rr: 1, note: 'the comparison group' },
  slow: { l: 'Slow taper', rr: 0.81, note: 'relative risk 0.81 (0.56 to 1.18): not clearly better' },
  slowTx: { l: 'Slow taper + therapy', rr: 0.52, note: 'relative risk 0.52 (0.38 to 0.72)' },
  stay: { l: 'Stay on', rr: 0.51, note: 'relative risk 0.51 (0.46 to 0.58)' },
};
const toOdds = (p: number) => p / (1 - p);
const fromOdds = (o: number) => o / (1 + o);
/** One-year relapse. 41% is the trial average on placebo. Episodes, months well and leftover symptoms shift it by assumed odds. */
export function relapseYear(o: { episodes: number; monthsWell: number; leftover: boolean; how: How }) {
  let odds = toOdds(0.41) * [0.7, 1, 1.6][clamp(Math.round(o.episodes), 1, 3) - 1];
  if (o.monthsWell < 6) odds *= 1 + ((6 - clamp(o.monthsWell, 0, 6)) / 6) * 0.9;
  if (o.leftover) odds *= 1.6;
  return clamp(fromOdds(odds) * HOW[o.how].rr, 0.02, 0.95);
}
export const nnt = (a: number, b: number) => (Math.abs(a - b) > 1e-6 ? 1 / Math.abs(a - b) : 0);
export const ANTLER = { stay: 92 / 238, stop: 135 / 240 };

/* ---------- 3b. discontinuation, relapse or a bad week ---------- */

export type After = 'disc' | 'relapse' | 'dip';
export const AFTER_NAME: Record<After, string> = { disc: 'Discontinuation symptoms', relapse: 'Relapse', dip: 'An ordinary bad week' };
export interface Weeks { drug: string; how: string; pts: [number, number][]; signs: { d: number; t: string; body: boolean }[]; kind: After; why: string; act: string }
export function makeWeeks(seed: number): Weeks {
  const R = rng(mix(seed + 907)); const N = normals(mix(seed + 31)); const kind = pick(R, ['disc', 'relapse', 'dip'] as const);
  const drug = kind === 'disc' ? pick(R, ['venlafaxine XR 75 mg', 'paroxetine 20 mg', 'escitalopram 10 mg', 'sertraline 50 mg']) : pick(R, ['venlafaxine XR 75 mg', 'fluoxetine 20 mg', 'sertraline 50 mg', 'mirtazapine 15 mg', 'escitalopram 10 mg']);
  const how = pick(R, ['stopped from this dose in one step', 'stopped after a 2-week taper', 'stopped after a 10-week taper']); const base = 2 + Math.floor(R() * 2); const at = kind === 'disc' ? 2 + Math.floor(R() * 3) : kind === 'relapse' ? 35 + Math.floor(R() * 30) : 21 + Math.floor(R() * 40);
  const f = (d: number) => (kind === 'disc' ? (d < at ? 0 : 6 * Math.exp(-(d - at) / 9)) : kind === 'relapse' ? 13 / (1 + Math.exp(-(d - at - 12) / 6)) : 5 * Math.exp(-(((d - at) / 5) ** 2)));
  const pts = Array.from({ length: 15 }, (_, i): [number, number] => { const d = i * 6; return [d, clamp(Math.round(base + f(d) + N() * 0.5), 0, 27)]; });
  const signs = kind === 'disc' ? [{ d: at, t: pick(R, ['brief electric zaps in the head', 'dizzy when turning']), body: true }, { d: at + 1, t: pick(R, ['nausea, sweats', 'flu-like aches without fever']), body: true }, { d: at + 2, t: 'vivid dreams, irritable', body: true }]
    : kind === 'relapse' ? [{ d: at, t: 'stops calling friends', body: false }, { d: at + 9, t: pick(R, ['wakes at 4 am, as in the last episode', 'food has no taste, as last time']), body: false }, { d: at + 16, t: '“I am useless again”', body: false }]
      : [{ d: at, t: pick(R, ['argument at work', 'child ill, three short nights']), body: false }, { d: at + 3, t: 'tearful one evening', body: false }, { d: at + 8, t: 'laughs at a film with friends', body: false }];
  return { drug, how, pts, signs, kind,
    why: kind === 'disc' ? `It began on day ${at}, with body symptoms that were not part of the old illness, and is already fading.` : kind === 'relapse' ? `It built up from about week ${Math.round(at / 7)}, with the person’s old pattern and no body symptoms, and it is still climbing.` : 'A cause, a few days, and back to normal. The score never stayed up for two weeks.',
    act: kind === 'disc' ? 'Reassure. If it is hard to bear, return to the last good dose: relief within a day or so confirms it. Then taper in smaller steps.' : kind === 'relapse' ? 'See the person this week, ask about safety, restart the treatment that worked, and offer therapy.' : 'No tablet. Name it as normal, check again in a week or two, and keep the early-sign list at hand.' };
}

/* ---------- 3c. balance of reasons ---------- */

export const REASONS: { k: string; l: string; side: 'stay' | 'stop'; w: number }[] = [
  { k: 'ep3', l: 'Three or more episodes', side: 'stay', w: 3 }, { k: 'left', l: 'Symptoms left over', side: 'stay', w: 3 }, { k: 'sev', l: 'Last episode very severe', side: 'stay', w: 2 }, { k: 'year', l: 'Hard year ahead', side: 'stay', w: 1 }, { k: 'short', l: 'Well for under 6 months', side: 'stay', w: 3 },
  { k: 'one', l: 'Only one episode', side: 'stop', w: 2 }, { k: 'long', l: 'Well for over a year', side: 'stop', w: 2 }, { k: 'side', l: 'Side effects that matter', side: 'stop', w: 2 }, { k: 'cbt', l: 'Therapy available', side: 'stop', w: 2 }, { k: 'wish', l: 'Strong wish to stop', side: 'stop', w: 2 },
];
/** Two pairs cannot both be true. */
export const CLASH: Record<string, string> = { ep3: 'one', one: 'ep3', long: 'short', short: 'long' };
export const tilt = (on: string[]) => REASONS.filter((r) => on.includes(r.k)).reduce((a, r) => a + (r.side === 'stay' ? -r.w : r.w), 0);

/* ---------- 4. youth ---------- */

export type Sev = 'mild' | 'moderate' | 'severe';
export interface Plan12 { weeks: number[]; title: string; first: string; drug: string }
export const visitWeeks = (drug: boolean) => (drug ? [0, 1, 2, 3, 4, 6, 8, 12] : [0, 2, 4, 6, 8, 12]);
export function youthPlan(age: number, sev: Sev, kg: number, combo: boolean): Plan12 {
  const drug = age < 8 ? 'No approved drug under 8: child psychiatry.' : age < 12 ? `Fluoxetine ${kg < 30 ? '5 to 10 mg; a small child often stays at 10 mg' : '10 mg, then 20 mg after 4 weeks if needed'}.` : 'Fluoxetine 10 mg (usual 20, maximum 60) or escitalopram 5 to 10 mg (maximum 20).';
  if (sev === 'mild') return { weeks: visitWeeks(false), title: 'Active monitoring', first: 'Support, sleep, activity, school, safety plan. No drug.', drug: 'None now.' };
  if (sev === 'moderate') return { weeks: visitWeeks(combo && age >= 8), title: combo && age >= 8 ? 'Therapy and a drug' : 'Therapy first', first: 'CBT or interpersonal therapy, weekly.', drug: combo ? drug : 'Held in reserve: add at week 6 to 8 if there is little gain.' };
  return { weeks: visitWeeks(age >= 8), title: 'Therapy and a drug, with child psychiatry', first: 'Start both. Same-week specialist contact.', drug };
}
/** Extra people per 1,000 with new suicidal thoughts or behavior on an antidepressant, against placebo (US label). */
export const LABEL_DIFF: { age: string; d: number }[] = [{ age: 'Under 18', d: 14 }, { age: '18 to 24', d: 5 }, { age: '25 to 64', d: -1 }, { age: '65 and over', d: -6 }];

/* ---------- 5a. a conversation ---------- */

export interface Line { say: string; good: 2 | 1 | 0; back: string; why: string }
export interface Talk { name: string; who: string; open: string; turns: { goal: string; lines: Line[] }[]; end: string }
export const TALKS: Talk[] = [
  { name: 'Zoe, 15', who: 'Sore throat visit. PHQ-A 13, last item 1. Her father is in the room.', open: '“I’m fine. Can we just do the throat?”',
    turns: [
      { goal: 'Make it possible to talk', lines: [
        { say: 'To her father: “I see every teenager alone for part of the visit.”', good: 2, back: 'He goes for coffee. She sits up a little.', why: 'Making it routine takes the blame off her.' },
        { say: '“Your form looks bad. Is that right, sir?”', good: 0, back: 'She looks at the floor. Her father says it is just school.', why: 'Now her answer is shared before she agreed.' },
        { say: '“We will do that another day, then.”', good: 0, back: '“Okay.” She leaves.', why: 'The last item was above 0. It is for today.' }] },
      { goal: 'Say what stays private', lines: [
        { say: '“Tell me anything. I will never tell anyone.”', good: 0, back: '“Really? Never?”', why: 'You cannot keep that promise, and breaking it costs more.' },
        { say: '“What you say stays with me, unless I worry that someone is in danger. Then we tell your dad together.”', good: 2, back: 'She nods. “Okay.”', why: 'Honest limits, and a promise of “together”.' },
        { say: '“The law is complicated. Just answer, please.”', good: 1, back: 'She shrugs.', why: 'True, but it gives her nothing to hold on to.' }] },
      { goal: 'Ask', lines: [
        { say: '“You’re not thinking of doing something silly?”', good: 0, back: '“No.”', why: 'The question asks for a no, and calls it silly.' },
        { say: '“Are you safe?”', good: 1, back: '“I guess.”', why: 'Safe from what? It is too vague.' },
        { say: '“When people feel this low, they sometimes think of suicide. Has that happened to you?”', good: 2, back: 'A long pause. “Sometimes. At night.”', why: 'Direct, normal in tone, and open to a yes.' }] },
      { goal: 'Stay with the yes', lines: [
        { say: '“Thank you for telling me. When was the last time?”', good: 2, back: '“Tuesday. I would not do it. I have a dog.”', why: 'Thanks first, then how recent. She offers what holds her here.' },
        { say: '“You have so much to live for!”', good: 0, back: '“Yeah. Sorry.”', why: 'She hears that she should not feel this.' },
        { say: '“Why would you think that?”', good: 1, back: '“I don’t know.”', why: '“Why” can sound like blame. “When” and “how often” are easier.' }] },
      { goal: 'Plan and hand over', lines: [
        { say: '“Promise me you will be good.”', good: 0, back: '“Sure.”', why: 'A promise is not a plan.' },
        { say: '“Let’s write what helps at night, then tell your dad together. I’ll call on Thursday.”', good: 2, back: '“Can I tell him the first part?”', why: 'Plan, parent, and a call within 48 hours.' },
        { say: '“Here is a number. Good luck.”', good: 1, back: 'She folds the card very small.', why: '988 belongs in the plan. Alone it is not a plan.' }] },
    ], end: 'She told you in under five minutes, because you asked alone, plainly, and stayed calm.' },
  { name: 'Frank, 74', who: 'Widower, new heart failure. PHQ-2 is 4. He jokes a lot.', open: '“At my age, doc, who’s counting?”',
    turns: [
      { goal: 'Notice', lines: [
        { say: 'Laugh, and go on to the ankles.', good: 0, back: 'He laughs too. The moment has gone.', why: 'Jokes about not mattering are often a test of whether you listen.' },
        { say: '“You said that lightly. Tell me more about it.”', good: 2, back: '“Well. The house is quiet since Marie.”', why: 'You took it seriously without alarm.' },
        { say: '“That’s normal for your age.”', good: 0, back: '“I suppose so.”', why: 'Depression is not part of normal aging.' }] },
      { goal: 'Ask', lines: [
        { say: '“Do you ever wish you were dead, or think of ending your life?”', good: 2, back: '“I’ve wished not to wake up. Not the other.”', why: 'Both levels in one plain question. He could answer exactly.' },
        { say: '“You wouldn’t do that to your children, would you?”', good: 0, back: '“No, no.”', why: 'Guilt closes the door.' },
        { say: '“Do you feel down?”', good: 1, back: '“Sometimes.”', why: 'Fine as an opening. It does not ask about suicide.' }] },
      { goal: 'Find out how strong', lines: [
        { say: '“Good, then we can leave it.”', good: 0, back: 'He looks out of the window.', why: 'Passive thoughts still need the next questions.' },
        { say: '“How often? Have you ever thought about how, or meant to act?”', good: 2, back: '“Most evenings. No plan. I would not.”', why: 'Frequency, plan and intent decide the next step.' },
        { say: '“Since when are you like this?”', good: 1, back: '“Since spring.”', why: 'Useful, but plan and intent come first.' }] },
      { goal: 'Hold on to life', lines: [
        { say: '“What gets you through those evenings?”', good: 2, back: '“My grandson calls on Sundays. And the radio.”', why: 'His own answers become parts 2 and 3 of the plan.' },
        { say: '“You should join a club.”', good: 1, back: '“Maybe.”', why: 'Company helps, but let him name it.' },
        { say: '“Think about how lucky you are.”', good: 0, back: '“I know, I know.”', why: 'It adds guilt.' }] },
      { goal: 'Next step', lines: [
        { say: '“See you in 3 months for your heart.”', good: 0, back: '“If I’m still here.”', why: 'He has told you twice now.' },
        { say: '“We make a plan, treat this, and I call you on Friday. May I ring your daughter with you?”', good: 2, back: '“She’d like that.”', why: 'Plan, treatment, call, family, with his consent.' },
        { say: '“I’ll refer you. They will write.”', good: 1, back: '“All right.”', why: 'Right idea, but nobody is holding the weeks in between.' }] },
    ], end: 'Older men rarely say it straight. The joke was the opening.' },
];

/* ---------- 5b. the safety plan ---------- */

export const PARTS = ['My warning signs', 'Things I do on my own', 'People and places that distract me', 'People I ask for help', 'Professionals and 988', 'A safer home'] as const;
export interface Piece { id: string; t: string; part: number; why: string }
export const PLAN_PTS: { name: string; who: string; pieces: Piece[] }[] = [
  { name: 'Nadia, 19', who: 'College student. Bad hours come late at night after she scrolls old messages.', pieces: [
    { id: 'a', t: 'I stop answering my friends', part: 0, why: 'An early sign she can notice herself.' }, { id: 'b', t: 'Hot shower, then my drawing playlist', part: 1, why: 'She can do it alone, at 2 am.' }, { id: 'c', t: 'The 24-hour study hall', part: 2, why: 'Company and light, with no need to explain.' }, { id: 'd', t: 'My cousin Rana, any hour', part: 3, why: 'Someone she tells that it is a crisis.' }, { id: 'e', t: 'Campus counselor; call or text 988', part: 4, why: 'Numbers written down, not looked up.' }, { id: 'f', t: 'Rana and I make my room safer today', part: 5, why: 'A task, a person and a day.' },
    { id: 'g', t: 'I promise not to feel this way', part: -1, why: 'Not a step. No one can promise a feeling.' }, { id: 'h', t: 'Be stronger', part: -1, why: 'Not something you can do at 2 am.' }] },
  { name: 'Walter, 61', who: 'Veteran, home from the hospital for 4 days. Evenings are worst.', pieces: [
    { id: 'a', t: 'I pace, and I skip supper', part: 0, why: 'His body tells him first.' }, { id: 'b', t: 'Walk around the lake, count the herons', part: 1, why: 'Alone, simple, free.' }, { id: 'c', t: 'Dominoes at the diner on Main Street', part: 2, why: 'People and noise. He need not talk about it.' }, { id: 'd', t: 'My brother Ray, who knows the plan', part: 3, why: 'Ray agreed to be asked.' }, { id: 'e', t: 'My clinic nurse; 988 and then 1', part: 4, why: '1 is the Veterans Crisis Line.' }, { id: 'f', t: 'Ray looks after making the house safer', part: 5, why: 'Given to a trusted person, today.' },
    { id: 'g', t: 'Do not bother anyone', part: -1, why: 'The opposite of part 4. Ask where the thought comes from.' }, { id: 'h', t: 'Sign here that I will not do it', part: -1, why: 'No-suicide contracts have no evidence.' }] },
];
/** Score of a plan: each piece in its own part. */
export function checkPlan(p: { pieces: Piece[] }, put: Record<string, number>) {
  const placed = Object.keys(put); const right = p.pieces.filter((x) => x.part >= 0 && put[x.id] === x.part).length;
  const wrong = p.pieces.filter((x) => placed.includes(x.id) && put[x.id] !== x.part); const gaps = PARTS.map((_, i) => i).filter((i) => !p.pieces.some((x) => put[x.id] === i));
  return { right, wrong, gaps, done: right === PARTS.length && wrong.length === 0 };
}

/* ---------- 5c. level of care ---------- */

export type Level = 'clinic' | 'soon' | 'now';
export const LEVEL_NAME: Record<Level, string> = { clinic: 'Clinic plan, visit in 3 days', soon: 'Same day, mental health within 72 h', now: 'Emergency care now' };
export interface Sit { who: string; rows: { l: string; v: string; w: 0 | 1 | 2 }[]; level: Level; key: string; act: string }
/** Weight 2 on one row means emergency; any 1 means same day. */
export const levelOf = (w: number[]): Level => (w.some((x) => x >= 2) ? 'now' : w.some((x) => x === 1) ? 'soon' : 'clinic');
export function makeSit(seed: number): Sit {
  const R = rng(mix(seed + 5501)); const aim = pick(R, ['clinic', 'soon', 'now'] as const);
  const teen = R() < 0.45; const who = teen ? pick(R, ['14-year-old, with his mother', '16-year-old, with her father', '12-year-old, with her grandmother']) : pick(R, ['28-year-old line cook', '45-year-old teacher', '67-year-old retired welder', '33-year-old new to the city', '52-year-old nurse']);
  const T0 = pick(R, ['Passing wish not to wake up, last week', 'Fleeting thoughts a month ago, none since', 'Wished to be dead after a bad night, not since']); const T1 = pick(R, ['Active thoughts most days this week', 'Active thoughts yesterday, less today']); const T2 = 'Active thoughts at this moment';
  const w = [0, 0, 0, 0, 0] as (0 | 1 | 2)[];
  if (aim === 'soon') { w[0] = 1; if (R() < 0.35) w[2] = 1; }
  if (aim === 'now') { const k = Math.floor(R() * 4); w[0] = k === 0 ? 2 : 1; if (k === 0) w[1] = 2; if (k === 1) w[2] = 2; if (k === 2) w[3] = 2; if (k === 3) { w[1] = 2; w[4] = 2; } }
  const rows: Sit['rows'] = [
    { l: 'Thoughts', v: w[0] === 2 ? T2 : w[0] ? T1 : T0, w: w[0] }, { l: 'Intent or plan', v: w[1] === 2 ? 'Yes, means to act tonight' : 'None', w: w[1] },
    { l: 'Attempt before', v: w[2] === 2 ? 'Yes, two days ago' : w[2] ? 'One, four years ago' : 'Never', w: w[2] }, { l: 'Thinking clearly', v: w[3] === 2 ? 'No: hears a voice giving orders' : 'Yes', w: w[3] },
    { l: 'Tonight', v: w[4] === 2 ? (teen ? 'No adult can be at home' : 'Alone, and will not let you call anyone') : pick(R, teen ? ['With a parent who knows the plan', 'Two adults at home'] : ['With family who know the plan', 'A friend stays over', 'Partner at home, and informed']), w: w[4] },
  ];
  const level = levelOf(w); const key = rows.filter((r) => r.w === (level === 'now' ? 2 : level === 'soon' ? 1 : 0)).map((r) => r.l.toLowerCase()).join(' and ');
  return { who, rows, level, key, act: level === 'now' ? 'Stay with the person, call 911 or go together, tell the receiving team what you heard, and call the family.' : level === 'soon' ? 'Safety plan now, a safer home today, the next visit booked before the person leaves, a call within 48 hours.' : 'Safety plan, treat the illness, a call within 48 hours and a visit in 3 days. Ask again each time.' };
}

export const TESTS: SelfTest[] = [
  ['PHQ-9 items to total', total([3, 3, 2, 2, 1, 2, 1, 0, 0]), 14, 0],
  ['PHQ-9 of 14 is moderate (band starts at 10)', bandOf(14).lo, 10, 0],
  ['18 to 12 is a 33% drop', dropPct(18, 12), 33.33, 0.01],
  ['18 to 12 is a real change, not a response', statusOf(18, 12) === 'real' ? 1 : 0, 1, 0],
  ['positive predictive value, 10%, 88/85', screenMath(0.1, 0.88, 0.85).ppv * 100, 39.46, 0.02],
  ['false positives of 100', screenMath(0.1, 0.88, 0.85).fp, 13.5, 0.001],
  ['STAR*D 2006 adds up to 67%', stardPeople('paper').reduce((a, b) => a + b, 0), 67.1, 0.3],
  ['STAR*D again adds up to 35%', stardPeople('again').reduce((a, b) => a + b, 0), 35.0, 0.1],
  ['one-year relapse, trial average, sudden stop', relapseYear({ episodes: 2, monthsWell: 9, leftover: false, how: 'sudden' }), 0.41, 0.001],
  ['the same, staying on', relapseYear({ episodes: 2, monthsWell: 9, leftover: false, how: 'stay' }), 0.2091, 0.001],
  ['one row of weight 2 means emergency', levelOf([1, 2, 0, 0, 0]) === 'now' ? 1 : 0, 1, 0],
  ['ANTLER number needed to treat', nnt(ANTLER.stay, ANTLER.stop), 5.68, 0.02],
];
