import type { SelfTest } from './types';
import { rng } from '../skin';
import { clamp, normals } from '../longrun';
export { clamp };

// Several conditions at once and later life: the shared week, the kidney line, mind and body, reserve, the last months.
// Curves are teaching models; each size is anchored to a trial or cohort named in the tool.
export const r1 = (v: number) => Math.round(v * 10) / 10;
const pick = <T,>(R: () => number, a: readonly T[]) => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
const between = (R: () => number, lo: number, hi: number) => Math.round(lo + R() * (hi - lo));

/* ───────── 1. the week of care ───────── */
export type Kind = 'pill' | 'check' | 'move' | 'food' | 'visit' | 'paper';
export const KIND: Record<Kind, { n: string; hue: number }> = {
  pill: { n: 'medicines', hue: 212 }, check: { n: 'checks', hue: 38 }, move: { n: 'exercise, therapy', hue: 150 }, food: { n: 'food', hue: 90 }, visit: { n: 'visits', hue: 350 }, paper: { n: 'phone, forms', hue: 285 },
};
export interface Cond { id: string; n: string; child?: boolean }
export const CONDS: Cond[] = [
  { id: 'dm', n: 'Type 2 diabetes' }, { id: 'ht', n: 'High blood pressure' }, { id: 'hf', n: 'Heart failure' }, { id: 'copd', n: 'COPD' }, { id: 'oa', n: 'Knee arthritis' }, { id: 'dep', n: 'Depression' }, { id: 'ost', n: 'Osteoporosis' }, { id: 'ckd', n: 'Kidney disease' },
  { id: 'asthma', n: 'Asthma', child: true }, { id: 'adhd', n: 'ADHD', child: true }, { id: 't1', n: 'Type 1 diabetes', child: true }, { id: 'wt', n: 'Obesity', child: true }, { id: 'ecz', n: 'Eczema', child: true },
];
export interface Task { id: string; n: string; kind: Kind; min: number; days: number[]; at: number; gain: 0 | 1 | 2 | 3; why: string; for: string[] }
const ALL = [0, 1, 2, 3, 4, 5, 6], WK = [0, 1, 2, 3, 4];
const T = (id: string, n: string, kind: Kind, min: number, days: number[], at: number, gain: 0 | 1 | 2 | 3, list: string, why: string): Task => ({ id, n, kind, min, days, at, gain, why, for: list.split(' ') });
const TASKS: Task[] = [
  T('walk', 'Walk 30 minutes', 'move', 30, WK, 10, 3, 'dm ht hf copd dep ost', 'One walk serves up to six conditions. The best use of half an hour.'),
  T('cook', 'Cook to a plan', 'food', 30, ALL, 17, 3, 'dm ht hf ckd', 'Extra time over usual cooking. One way of eating for all conditions, not four diets.'),
  T('shop', 'Shop and read labels', 'food', 45, [5], 11, 2, 'dm ht hf ckd', 'Once a week, with a fixed list.'),
  T('stick', 'Finger sticks', 'check', 10, ALL, 7, 0, 'dm', 'On tablets that do not cause lows, daily sticks change no decision. Keep them for illness or a new drug.'),
  T('foot', 'Look at the feet', 'check', 5, ALL, 21, 2, 'dm', 'Five minutes that find a sore before it is an ulcer.'),
  T('bp', 'Daily blood pressure', 'check', 5, ALL, 8, 1, 'ht ckd', 'One week before each visit gives the same answer as every day all year.'),
  T('weigh', 'Morning weight', 'check', 3, ALL, 7, 3, 'hf', 'It shows fluid days before the breath does.'),
  T('salt', 'Salt diary', 'paper', 5, ALL, 19, 0, 'ht hf', 'Nobody reads it. Three habits (no soup, no chips, no deli meat) do more.'),
  T('inh', 'Inhalers', 'pill', 10, ALL, 8, 3, 'copd', 'Keeps attacks away. Ask for one device once a day.'),
  T('rehab', 'Lung rehab', 'move', 60, [1, 3], 14, 3, 'copd', 'Among the strongest treatments for COPD, for 8 to 12 weeks.'),
  T('knee', 'Knee exercises', 'move', 20, [0, 2, 4], 11, 3, 'oa', 'Works about as well as pain tablets, without their harms.'),
  T('heat', 'Heat pack and gel', 'move', 10, ALL, 20, 1, 'oa', 'Pleasant, optional. Do it on bad days.'),
  T('talk', 'Therapy session', 'move', 60, [2], 15, 3, 'dep', 'Treats the condition that makes all the other work harder.'),
  T('diary', 'Mood diary', 'paper', 5, ALL, 21, 0, 'dep', 'A PHQ-9 every 4 weeks tells more.'),
  T('alen', 'Bone tablet, upright 30 minutes', 'pill', 30, [6], 7, 2, 'ost', 'Once a week. Ask yearly if it is still needed.'),
  T('calc', 'Calcium tablets', 'pill', 3, ALL, 12, 0, 'ost', 'Food first: dairy, beans, greens. Tablets only to fill a gap.'),
  T('kfood', 'Potassium and protein lists', 'paper', 10, ALL, 18, 0, 'ckd', 'Needed only when a blood test asks for it.'),
  T('am', 'Morning pills', 'pill', 3, ALL, 8, 3, 'dm ht hf dep ckd', 'The home for as many medicines as possible.'),
  T('noon', 'Noon pills', 'pill', 3, ALL, 12, 0, 'hf copd oa', 'Most can move to the morning or to a once-daily form.'),
  T('pm', 'Evening pills', 'pill', 3, ALL, 18, 2, 'dm ht hf', 'Two pill times are workable. More get missed.'),
  T('cin', 'Controller inhaler, twice', 'pill', 8, ALL, 7, 3, 'asthma', 'Tie it to toothbrushing.'),
  T('trig', 'Symptom diary', 'paper', 10, ALL, 19, 0, 'asthma', 'A monthly control score replaces it.'),
  T('stim', 'Morning ADHD medicine', 'pill', 3, ALL, 7, 3, 'adhd', 'Works the same day.'),
  T('chart', 'Behavior plan at home', 'move', 15, ALL, 18, 3, 'adhd', 'Parent training is first-line, and alone under 6 years.'),
  T('carb', 'Count carbs, dose insulin', 'food', 50, ALL, 12, 3, 't1', 'Cannot be cut. A pump can take over part of it.'),
  T('night', 'Night glucose checks', 'check', 15, ALL, 22, 1, 't1', 'A sensor with alarms lets the family sleep.'),
  T('play', 'Family activity', 'move', 45, WK, 17, 3, 'wt asthma adhd', 'Play helps lungs, attention, sleep and weight at once.'),
  T('log', 'Food log', 'paper', 15, ALL, 20, 0, 'wt', 'For a child it makes food a test. Change what the whole family buys instead.'),
  T('wweigh', 'Weekly weigh-in', 'visit', 45, [4], 15, 0, 'wt', 'It costs school hours and adds shame. Every 1 to 3 months is enough.'),
  T('cream', 'Moisturize twice', 'move', 20, ALL, 20, 3, 'ecz', 'Fewer flares, less itch, better sleep.'),
];
/** All tasks for a set of conditions. Visits, labs and phone time are averages per week and grow with the number of conditions. */
export function tasksFor(ids: string[]): Task[] {
  const n = ids.length; const own = TASKS.filter((t) => t.for.some((c) => ids.includes(c)));
  if (!n) return [];
  return [...own,
    T('visits', `Visits, ${n} ${n === 1 ? 'clinic' : 'clinics'}, with travel`, 'visit', 25 * n, [3], 13, 2, 'all', 'Weekly average. One clinic day for everything cuts travel and waiting by half.'),
    T('labs', 'Blood tests and pickups', 'visit', 10 * n, [1], 9, 2, 'all', 'Weekly average. One draw for all clinics.'),
    T('calls', 'Refills, forms, phone', 'paper', 8 * n, [0], 13, 0, 'all', 'Weekly average. 90-day supplies on one date make most of it vanish.')];
}
export const minutes = (ts: Task[]) => ts.reduce((a, t) => a + t.min * t.days.length, 0);
export const gainOf = (ts: Task[]) => ts.reduce((a, t) => a + t.gain * (t.for.length > 2 ? 2 : 1), 0);
export interface Slot { t: Task; d: number; s: number; e: number; clash: boolean }
/** Puts the tasks of a week on the clock. With a job, everything but visits moves out of 9 to 17 on weekdays; visits stay and cost work time. */
export function layWeek(ts: Task[], job: boolean): Slot[] {
  const out: Slot[] = [];
  for (let d = 0; d < 7; d++) {
    const busy = job && d < 5; let end = 6;
    const day = ts.filter((t) => t.days.includes(d)).map((t) => ({ t, at: busy && t.kind !== 'visit' && t.at >= 9 && t.at < 17 ? 17 : t.at })).sort((a, b) => a.at - b.at || a.t.min - b.t.min);
    for (const { t, at } of day) { const s = Math.max(at, end); const e = s + t.min / 60; end = e; out.push({ t, d, s, e, clash: busy && s < 17 && e > 9 }); }
  }
  return out;
}
/** Hours a month from the BMJ Open 2016 study: 3 conditions 49.6 to 71.0, 6 conditions 80.7. Returned as hours a week. */
export const studyWeek = (n: number) => (n === 3 ? [49.6 / 4.345, 71 / 4.345] : n >= 6 ? [80.7 / 4.345, 80.7 / 4.345] : null);
export const WEEKS: { l: string; ids: string[]; job: boolean; who: string }[] = [
  { l: 'Rosa, 76', ids: ['dm', 'ht', 'copd', 'oa', 'dep'], job: false, who: 'Retired, lives alone, no car.' },
  { l: 'Luis, 48', ids: ['dm', 'ht', 'oa'], job: true, who: 'Roofer, paid by the hour, two children.' },
  { l: 'Grace, 83', ids: ['hf', 'ckd', 'ost', 'dm'], job: false, who: 'Lives with her daughter, who works.' },
  { l: 'Malik, 10', ids: ['asthma', 'adhd', 'wt'], job: true, who: 'His mother works 9 to 5 and does the work of the plan.' },
];

/* ───────── 2. clash finder ───────── */
export type Side = 'a' | 'b' | 'c';
interface Var { ctx: string; win: Side; why: string }
interface ClashDef { id: string; q: string; a: [string, string]; b: [string, string]; c: string; ages: [number, number]; v: [Var, Var]; src: string }
const CLASHES: ClashDef[] = [
  { id: 'nsaid', q: 'daily naproxen for a painful knee', a: ['Knee arthritis', 'Give an anti-inflammatory tablet'], b: ['Heart failure and kidney', 'No NSAIDs'], c: 'Half the dose every second day', ages: [58, 80], src: 'ol-beers', v: [{ ctx: 'has heart failure and gets breathless on stairs', win: 'b', why: 'NSAIDs hold salt and water. In heart failure with symptoms the harm comes within days. Exercise, a topical gel and a cane for the knee.' }, { ctx: 'has no heart, kidney or stomach disease; gel and exercise were not enough', win: 'a', why: 'Without the conditions that make it dangerous, a short course at the lowest dose that works is reasonable, with an end date.' }] },
  { id: 'a1c', q: 'an A1c of 7.6%', a: ['Diabetes', 'Get A1c under 7%'], b: ['Falls and frailty', 'Avoid every low'], c: 'Check A1c every month', ages: [44, 60], src: 'ol-ng56', v: [{ ctx: 'is 86, frail, takes glipizide and fell twice', win: 'b', why: 'Tight control pays after many years; a low on glipizide harms today. Loosen the goal and drop the sulfonylurea.' }, { ctx: 'is fit, was diagnosed last year and takes metformin only', win: 'a', why: 'Decades ahead, no risk of lows from the present drug: this is the person who gains from an early tight goal.' }] },
  { id: 'statin', q: 'a statin', a: ['Heart prevention', 'Give a statin'], b: ['Limited time', 'No drug that pays off later'], c: 'Take it only at weekends', ages: [60, 70], src: 'ol-ttb-statin', v: [{ ctx: 'has metastatic cancer with some months to live', win: 'b', why: 'One in 100 avoids a heart event after about 2.5 years. She or he will not reach it. Stopping is safe and lifts quality of life slightly.' }, { ctx: 'has type 2 diabetes, feels well and walks 3 miles a day', win: 'a', why: 'Many years ahead and a raised risk: time to benefit of about 2.5 years is no obstacle.' }] },
  { id: 'dip', q: 'the ACE inhibitor after a blood test', a: ['Kidney and heart protection', 'Keep the drug'], b: ['Rising creatinine', 'Stop the drug'], c: 'Swap it for an NSAID', ages: [50, 75], src: 'ol-kdigo', v: [{ ctx: 'has an eGFR 12% lower three weeks after the start, potassium 4.6', win: 'a', why: 'A fall under 30% is expected: pressure inside the filter has dropped. Stopping gives away the protection.' }, { ctx: 'has an eGFR 38% lower three weeks after the start and has been vomiting', win: 'b', why: 'Over 30% needs a reason. Pause the drug, replace fluid, look for a narrowed kidney artery if it does not recover, and restart when well.' }] },
  { id: 'bladder', q: 'oxybutynin for an urgent bladder', a: ['Bladder', 'Give an anticholinergic'], b: ['Memory', 'No anticholinergics'], c: 'Add a sleeping pill for the nights', ages: [40, 50], src: 'ol-beers', v: [{ ctx: 'is 81 and has begun to forget appointments', win: 'b', why: 'Anticholinergic drugs cloud thinking and raise falls. Bladder training, timed trips and a drug of another class come first.' }, { ctx: 'is healthy, tried bladder training and has clear thinking', win: 'a', why: 'With a young brain and no other anticholinergic the drug may be tried, with a check of benefit in 4 to 8 weeks.' }] },
  { id: 'steroid', q: 'oral prednisone', a: ['COPD', 'Give prednisone'], b: ['Diabetes', 'Steroids raise glucose'], c: 'Give prednisone without telling about glucose', ages: [55, 78], src: 'cb-gold27', v: [{ ctx: 'has a COPD attack with more breathlessness and green sputum since yesterday', win: 'a', why: 'A 5-day course shortens the attack. Watch afternoon and evening glucose, adjust, and stop on day 5.' }, { ctx: 'has stable COPD and asks for a daily tablet to breathe better', win: 'b', why: 'Long-term oral steroids do not help stable COPD and bring glucose, bone and muscle loss. Review inhalers and rehab.' }] },
  { id: 'bone', q: 'weekly alendronate', a: ['Osteoporosis', 'Give alendronate'], b: ['Kidney disease', 'Not at low clearance'], c: 'Give it lying down before sleep', ages: [68, 84], src: 'ol-alendronate', v: [{ ctx: 'has a T-score of -2.8 and a creatinine clearance of 28 mL/min', win: 'b', why: 'The label excludes a clearance under 35. Check the mineral and hormone pattern of kidney disease first, then choose another bone drug.' }, { ctx: 'has a T-score of -2.8 and a creatinine clearance of 62 mL/min', win: 'a', why: 'Clearance is over 35. Full glass of water, upright 30 minutes, once a week.' }] },
  { id: 'fruit', q: 'fruit, beans and greens', a: ['Heart and pressure', 'Eat plenty of plants'], b: ['Kidney', 'Keep potassium low'], c: 'Use a potassium salt substitute', ages: [48, 76], src: 'ol-kdigo', v: [{ ctx: 'has an eGFR of 41 and a potassium of 4.4 mEq/L', win: 'a', why: 'With a normal potassium, plant foods are good for kidney and heart. Do not restrict in advance.' }, { ctx: 'has an eGFR of 22 and a potassium of 5.9 mEq/L twice', win: 'b', why: 'Now limit the richest sources, stop salt substitutes and look at drugs and acidosis. Loosen again when potassium is normal.' }] },
  { id: 'kidibu', q: 'ibuprofen for fever', a: ['Fever and comfort', 'Ibuprofen works well'], b: ['Kidney', 'No NSAIDs'], c: 'Alternate it with aspirin', ages: [4, 12], src: 'ol-kdigo', v: [{ ctx: 'was born with one small scarred kidney (eGFR 55) and takes ramipril', win: 'b', why: 'NSAID plus ACE inhibitor in a feverish, dry child can injure the kidney. Acetaminophen by weight, and fluids.' }, { ctx: 'has well-controlled asthma, normal kidneys, drinks well and took ibuprofen before without trouble', win: 'a', why: 'Asthma alone is no reason to avoid it in a child who has tolerated it. Dose by weight.' }] },
  { id: 'kidster', q: 'a 5-day course of prednisolone', a: ['Asthma', 'Give the steroid'], b: ['Obesity and mood', 'Steroids raise appetite and temper'], c: 'Give antibiotics instead', ages: [6, 15], src: 'aa-gina26', v: [{ ctx: 'has an asthma attack that needs the rescue inhaler every 3 hours', win: 'a', why: 'A few days of hunger and temper weigh little against an attack. Then fix the controller so that the next course is not needed.' }, { ctx: 'has had 4 courses this year and coughs a little today, without wheeze', win: 'b', why: 'No attack, so no steroid. Four courses a year add up to real harm: the controller, the technique and the diagnosis need work.' }] },
];
const NAMES_F = ['Rosa', 'Mei', 'Aisha', 'Carol', 'Lucia', 'Denise', 'Hanna', 'Priya'], NAMES_M = ['Omar', 'James', 'Luis', 'Pavel', 'Tyrone', 'Minh', 'Carl', 'Yusuf'];
export interface Clash { who: string; q: string; a: [string, string]; b: [string, string]; c: string; win: Side; why: string; src: string }
export function clash(seed: number): Clash {
  const R = rng(seed * 17 + 3); const d = CLASHES[(seed * 7) % CLASHES.length]; const v = d.v[R() < 0.5 ? 0 : 1];
  const name = pick(R, R() < 0.5 ? NAMES_F : NAMES_M); const own = v.ctx.startsWith('is 8');
  return { who: `${name}${own ? '' : `, ${between(R, d.ages[0], d.ages[1])},`} ${v.ctx}.`, q: d.q, a: d.a, b: d.b, c: d.c, win: v.win, why: v.why, src: d.src };
}
export const CLASH_SRC = [...new Set(CLASHES.map((c) => c.src))];

/* ───────── 3. rank by benefit ───────── */
export interface Rx { id: string; n: string; what: string; rate: number; goal: string[]; from: string }
/** Events avoided per 100 people a year, from the trial named in `from`. */
const RX: Record<string, Rx> = {
  sglt: { id: 'sglt', n: 'SGLT2 inhibitor', what: 'kidney or heart events', rate: (14.5 - 9.2) / 2.4, goal: ['hospital'], from: 'DAPA-CKD: 14.5 against 9.2 in 100 over 2.4 years' },
  glp: { id: 'glp', n: 'Weekly semaglutide', what: 'kidney or heart events', rate: (23.2 - 18.7) / 3.4, goal: ['hospital'], from: 'FLOW: 23.2 against 18.7 in 100 over 3.4 years' },
  fine: { id: 'fine', n: 'Finerenone', what: 'kidney events', rate: (21.1 - 17.8) / 2.6, goal: ['hospital'], from: 'FIDELIO: 21.1 against 17.8 in 100 over 2.6 years' },
  bone: { id: 'bone', n: 'Alendronate', what: 'clinical fractures', rate: (18.2 - 13.6) / 3, goal: ['walk'], from: 'FIT, women with a spine fracture: 18.2 against 13.6 in 100 over 3 years' },
  boneno: { id: 'boneno', n: 'Alendronate', what: 'nonvertebral fractures', rate: 12 / 12.4, goal: ['walk'], from: '1 in 100 after 12.4 months (pooled trials in osteoporosis)' },
  statin: { id: 'statin', n: 'Statin, no heart disease', what: 'major heart events', rate: 1 / 2.5, goal: ['hospital'], from: '1 in 100 after 2.5 years (pooled trials, 50 to 75 years)' },
  bp: { id: 'bp', n: 'Systolic goal under 140', what: 'major heart events', rate: 12 / 34.4, goal: ['hospital'], from: '1 in 100 after 34.4 months (pooled trials, 60 and older)' },
  fall: { id: 'fall', n: 'Balance exercise', what: 'falls', rate: (850 - 655) / 10, goal: ['walk'], from: 'Pooled trials: 850 against 655 falls per 1,000 people a year' },
};
export interface RankPt { who: string; goal: string; goalId: string; years: number; list: (Rx & { v: number })[] }
export const benefitAt = (rate: number, years: number) => rate * Math.max(0, years);
export function rankPt(seed: number): RankPt {
  const R = rng(seed * 31 + 11); const f = R() < 0.6; const age = between(R, 62, 79); const frac = f && R() < 0.55; const ckd = R() < 0.65;
  const years = age > 74 ? between(R, 2, 6) : between(R, 5, 12); const goalId = R() < 0.5 && (frac || !ckd) ? 'walk' : 'hospital';
  const ids = [...(ckd ? ['sglt', 'glp', 'fine'] : ['sglt']), ...(frac ? ['bone'] : ckd ? [] : ['boneno']), 'bp', 'statin', ...(ckd ? [] : ['fall'])];
  const list = [...new Set(ids)].slice(0, 5).map((k) => RX[k]).map((x) => ({ ...x, v: r1(benefitAt(x.rate, years)) }));
  const S = rng(seed * 5 + 1); const mixed = list.map((x) => ({ x, k: S() })).sort((a, b) => a.k - b.k).map((o) => o.x);
  const has = [ckd ? 'type 2 diabetes with kidney disease and albumin in the urine' : 'kidney disease with albumin in the urine, hip T-score -2.6', frac ? 'an old spine fracture' : '', ckd ? '' : 'two falls last year', 'no heart disease'].filter(Boolean).join(', ');
  return { who: `${pick(R, f ? NAMES_F : NAMES_M)}, ${age}: ${has}.`, goal: goalId === 'walk' ? 'Keep walking to the shops alone' : 'Stay out of the hospital', goalId, years, list: mixed };
}
export const rankRight = (p: RankPt) => [...p.list].sort((a, b) => b.rate - a.rate).map((x) => x.id);
/** Share of pairs in the right order. */
export function pairsRight(order: string[], right: string[]) {
  let ok = 0, n = 0; for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) { n++; if (right.indexOf(order[i]) < right.indexOf(order[j])) ok++; }
  return { ok, n };
}

/* ───────── 4. kidney numbers ───────── */
export type Sex = 'f' | 'm';
/** CKD-EPI 2021, creatinine only (mg/dL), adults. */
export function ckdepi(scr: number, age: number, sex: Sex) {
  const k = sex === 'f' ? 0.7 : 0.9, a = sex === 'f' ? -0.241 : -0.302; const q = Math.max(0.05, scr) / k;
  return 142 * Math.pow(Math.min(q, 1), a) * Math.pow(Math.max(q, 1), -1.2) * Math.pow(0.9938, age) * (sex === 'f' ? 1.012 : 1);
}
export const schwartz = (cm: number, scr: number) => (41.3 * cm) / 100 / Math.max(0.05, scr);
export const GS = ['G1', 'G2', 'G3a', 'G3b', 'G4', 'G5'] as const;
export const AS = ['A1', 'A2', 'A3'] as const;
export const gOf = (e: number) => (e >= 90 ? 0 : e >= 60 ? 1 : e >= 45 ? 2 : e >= 30 ? 3 : e >= 15 ? 4 : 5);
export const aOf = (u: number) => (u < 30 ? 0 : u <= 300 ? 1 : 2);
/** 0 low, 1 moderate, 2 high, 3 very high. */
export const RISK = [[0, 1, 2], [0, 1, 2], [1, 2, 3], [2, 3, 3], [3, 3, 3], [3, 3, 3]];
export const CHECKS = [['1', '1', '2'], ['1', '1', '2'], ['1', '2', '3'], ['2', '3', '3'], ['3', '3', '4+'], ['4+', '4+', '4+']];
export const RISK_N = ['low', 'moderate', 'high', 'very high'];
export interface KidPt { child: boolean; who: string; scr: number; egfr: number; uacr: number; cm: number; next: string }
export function kidneyPt(seed: number, child: boolean): KidPt {
  const R = rng(seed * 13 + (child ? 500 : 0)); const g = between(R, 0, 5), a = between(R, 0, 2);
  const lo = [92, 61, 46, 31, 16, 6][g], hi = [112, 88, 58, 43, 28, 14][g]; const aim = lo + R() * (hi - lo); const uacr = a === 0 ? between(R, 4, 26) : a === 1 ? between(R, 35, 280) : between(R, 330, 2400);
  const sex: Sex = R() < 0.5 ? 'f' : 'm'; const name = pick(R, sex === 'f' ? NAMES_F : NAMES_M);
  if (child) {
    const age = between(R, 4, 14); const cm = Math.round(80 + age * 5.9 + (R() - 0.5) * 8); const scr = Math.max(0.2, Math.round(((41.3 * cm) / 100 / aim) * 100) / 100); const egfr = Math.round(schwartz(cm, scr));
    return { child, who: `${name}, ${age}, ${cm} cm`, scr, egfr, uacr, cm, next: uacr >= 30 || egfr < 90 ? 'Refer to pediatric nephrology: in a child UACR of 30 or more, or any lasting eGFR under 90, is enough.' : 'No kidney disease by these two numbers. Repeat only if there is a reason.' };
  }
  const age = between(R, 38, 84); let scr = 0.4; while (ckdepi(scr, age, sex) > aim && scr < 12) scr += 0.01; scr = Math.round(scr * 100) / 100; const egfr = Math.round(ckdepi(scr, age, sex)); const risk = RISK[gOf(egfr)][aOf(uacr)];
  return { child, who: `${name}, ${age}, ${sex === 'f' ? 'woman' : 'man'}`, scr, egfr, uacr, cm: 0, next: risk === 0 ? 'No CKD unless there is another sign of damage. Yearly check with diabetes or high blood pressure.' : egfr < 30 || uacr > 300 ? 'Confirm over 3 months, treat, and refer to nephrology.' : 'Confirm over 3 months. Start kidney protection, statin from 50 years, and work out the KFRE under eGFR 60.' };
}
/** Four-variable kidney failure risk equation. Outside North America the baseline risk is 32.9% (2 y) and 16.5% (5 y) lower. */
export function kfre(age: number, sex: Sex, egfr: number, uacr: number, na = true) {
  const L = -0.2201 * (age / 10 - 7.036) + 0.2467 * ((sex === 'm' ? 1 : 0) - 0.5642) - 0.5567 * (egfr / 5 - 7.222) + 0.451 * (Math.log(Math.max(1, uacr)) - 5.137);
  const s2 = na ? 0.975 : 1 - 0.025 * (1 - 0.329), s5 = na ? 0.924 : 1 - 0.076 * (1 - 0.165);
  return { y2: 100 * (1 - Math.pow(s2, Math.exp(L))), y5: 100 * (1 - Math.pow(s5, Math.exp(L))) };
}

/* ───────── 5. twenty years of eGFR ───────── */
export type KDrug = 'ras' | 'sglt' | 'glp' | 'fine';
export const KD: { id: KDrug; n: string; dip: number; k: number; min: number; hue: number; from: string }[] = [
  { id: 'ras', n: 'ACE inhibitor or ARB', dip: 0.05, k: 0.72, min: 0, hue: 212, from: 'RENAAL: kidney failure 28% less often' },
  { id: 'sglt', n: 'SGLT2 inhibitor', dip: 0.06, k: 0.5, min: 20, hue: 150, from: 'EMPA-KIDNEY: 6% dip, then half the yearly loss' },
  { id: 'glp', n: 'GLP-1 drug', dip: 0, k: 0.76, min: 0, hue: 32, from: 'FLOW: 24% fewer kidney events' },
  { id: 'fine', n: 'Finerenone', dip: 0.03, k: 0.82, min: 25, hue: 285, from: 'FIDELIO: 18% fewer kidney events' },
];
export type Plan = Partial<Record<KDrug, number>>;
/** eGFR each quarter over `years`. A drug planned for year y starts only if eGFR is still above its starting limit. */
export function slopeRun(e0: number, loss: number, plan: Plan, years = 20) {
  let e = e0; let k = 1; const on = new Set<KDrug>(); const refused: KDrug[] = []; const pts: [number, number][] = [[0, e0]];
  for (let i = 0; i < years * 4; i++) {
    const t = i / 4;
    for (const d of KD) { const s = plan[d.id]; if (s !== undefined && !on.has(d.id) && !refused.includes(d.id) && t >= s) { if (e >= Math.max(15, d.min)) { on.add(d.id); k *= d.k; e *= 1 - d.dip; pts.push([t + 0.05, r1(e)]); } else refused.push(d.id); } }
    e = Math.max(3, e - (loss * k) / 4); pts.push([t + 0.25, r1(e)]);
  }
  return { pts, refused, slope: loss * k };
}
/** First year under 15 (kidney failure), or null within the drawn time. */
export const failYear = (pts: [number, number][]) => pts.find((p) => p[1] < 15)?.[0] ?? null;

/* ───────── 6. CKM stage ───────── */
export interface Ckm { who: string; bmi: number; asian: boolean; waist: number; sex: Sex; tg: number; sbp: number; dbp: number; a1c: number; egfr: number; uacr: number; cac: number | null; prevent: number; event: string }
export function ckmStage(p: Ckm): { s: 0 | 1 | 2 | 3 | 4; why: string } {
  const risk = RISK[gOf(p.egfr)][aOf(p.uacr)];
  if (p.event) return p.egfr < 15 ? { s: 4, why: `${p.event} is clinical heart or vessel disease, with kidney failure: 4b.` } : { s: 4, why: `${p.event} is clinical heart or vessel disease, without kidney failure: 4a.` };
  if (p.cac !== null && p.cac >= 100) return { s: 3, why: `Calcium score ${p.cac}: silent artery disease (100 or more).` };
  if (risk === 3) return { s: 3, why: `${GS[gOf(p.egfr)]} ${AS[aOf(p.uacr)]} is very high risk kidney disease.` };
  if (p.prevent >= 20) return { s: 3, why: `10-year PREVENT risk ${p.prevent}% (20% or more).` };
  if (p.a1c >= 6.5) return { s: 2, why: 'Type 2 diabetes.' };
  if (risk > 0) return { s: 2, why: `${GS[gOf(p.egfr)]} ${AS[aOf(p.uacr)]}: ${RISK_N[risk]} risk kidney disease.` };
  if (p.tg >= 150) return { s: 2, why: `Triglycerides ${p.tg} mg/dL (150 or more).` };
  if (p.sbp >= 130 || p.dbp >= 80) return { s: 2, why: `Blood pressure ${p.sbp}/${p.dbp} (130/80 or more).` };
  if (p.bmi >= (p.asian ? 23 : 25)) return { s: 1, why: `BMI ${p.bmi} (${p.asian ? '23 with Asian ancestry' : '25'} or more).` };
  if (p.waist >= (p.sex === 'f' ? (p.asian ? 80 : 88) : p.asian ? 90 : 102)) return { s: 1, why: `Waist ${p.waist} cm: fat around the organs in spite of a normal BMI.` };
  if (p.a1c >= 5.7) return { s: 1, why: `A1c ${p.a1c}%: prediabetes.` };
  return { s: 0, why: 'No risk factor.' };
}
export const CKM_NEXT = [
  ['Keep it', 'Food, movement, sleep, no tobacco. Weight, waist and pressure yearly; lipids, glucose and eGFR every 5 years.'],
  ['Step back to 0', 'Weight loss of 5% or more, by food, movement and drugs if needed. Bloods every 2 to 3 years.'],
  ['Treat each risk, protect the kidney', 'Yearly bloods AND urine albumin. Statin, pressure, glucose. SGLT2 inhibitor or GLP-1 drug with diabetes; ACE inhibitor or ARB with albumin.'],
  ['Stop the first event', 'Strong lipid and pressure treatment, SGLT2 inhibitor or GLP-1 drug, and a search for silent heart failure.'],
  ['Prevent the next event', 'Secondary prevention, heart failure and kidney drugs together, one team, one list.'],
];
export function ckmPt(seed: number): Ckm {
  const R = rng(seed * 19 + 7); const aim = between(R, 0, 4); const sex: Sex = R() < 0.5 ? 'f' : 'm'; const asian = R() < 0.25; const age = between(R, 28, 76);
  const p: Ckm = { who: `${pick(R, sex === 'f' ? NAMES_F : NAMES_M)}, ${aim === 0 ? between(R, 22, 50) : age}, ${sex === 'f' ? 'woman' : 'man'}${asian ? ', Asian ancestry' : ''}`, bmi: r1(asian ? 20 + R() * 2.5 : 20 + R() * 4), asian, sex, waist: sex === 'f' ? (asian ? 74 : 78) : asian ? 84 : 90, tg: between(R, 70, 135), sbp: between(R, 106, 126), dbp: between(R, 64, 78), a1c: r1(4.9 + R() * 0.6), egfr: between(R, 92, 112), uacr: between(R, 3, 18), cac: null, prevent: between(R, 1, 6), event: '' };
  if (aim >= 1) { if (R() < 0.6 || aim > 1) { p.bmi = r1(27 + R() * 10); p.waist += 22; } else if (R() < 0.5) p.waist += 18; else p.a1c = r1(5.8 + R() * 0.5); }
  if (aim >= 2) { const w = between(R, 0, 3); if (w === 0) p.tg = between(R, 160, 340); else if (w === 1) { p.sbp = between(R, 132, 156); p.dbp = between(R, 80, 92); } else if (w === 2) p.a1c = r1(6.6 + R() * 2.4); else p.uacr = between(R, 40, 240); p.prevent = between(R, 5, 17); }
  if (aim === 3) { const w = between(R, 0, 2); if (w === 0) p.cac = between(R, 110, 620); else if (w === 1) { p.egfr = between(R, 31, 43); p.uacr = between(R, 60, 900); } else p.prevent = between(R, 20, 34); }
  if (aim === 4) { p.event = pick(R, ['A heart attack 2 years ago', 'A stroke last spring', 'Heart failure', 'Blocked leg arteries']); if (R() < 0.3) p.egfr = between(R, 8, 13); }
  return p;
}

/* ───────── 7. the two-way loop ───────── */
export type Push = 'talk' | 'pill' | 'walk' | 'body';
export const PUSH: { id: Push; n: string; what: string }[] = [
  { id: 'talk', n: 'Therapy and planned activity', what: 'works on mood over 8 to 12 weeks' }, { id: 'pill', n: 'Antidepressant', what: 'works on mood, starts after 2 to 4 weeks' },
  { id: 'walk', n: 'Walking group', what: 'works on activity and company' }, { id: 'body', n: 'Better body treatment', what: 'glucose or pain plan adjusted on time' },
];
export interface LoopPt { l: string; who: string; body: 'A1c' | 'pain'; b0: number; shock: number; at: number; what: string }
export const LOOPS: LoopPt[] = [
  { l: 'Elena, 63', who: 'Type 2 diabetes. Her husband dies in week 4.', body: 'A1c', b0: 38, shock: 10, at: 4, what: 'loss' },
  { l: 'Tyrone, 45', who: 'Back pain for 2 years. Loses his job in week 6.', body: 'pain', b0: 50, shock: 9, at: 6, what: 'job lost' },
  { l: 'Zoe, 15', who: 'Type 1 diabetes. New school, first friends gone, week 3.', body: 'A1c', b0: 44, shock: 8, at: 3, what: 'new school' },
];
export interface LoopWk { w: number; mood: number; act: number; body: number }
/** Weekly teaching model: mood (0 to 27, high is worse), activity (0 to 100) and body (0 to 100, high is worse) pull on each other. */
export function loop(p: LoopPt, starts: Partial<Record<Push, number>>, weeks = 52): LoopWk[] {
  const ramp = (id: Push, w: number, lag: number, len: number) => { const s = starts[id]; return s === undefined ? 0 : clamp((w - s - lag) / len, 0, 1); };
  let m = 5, a = 72, b = p.b0; const out: LoopWk[] = [{ w: 0, mood: m, act: a, body: b }];
  for (let w = 1; w <= weeks; w++) {
    const sh = w >= p.at ? p.shock * Math.pow(0.5, (w - p.at) / 30) : 0;
    const mT = Math.max(2, 0.1 * (100 - a) + 0.1 * (b - p.b0) + 2.2 + sh - 3.8 * ramp('talk', w, 1, 10) - 3.4 * ramp('pill', w, 2, 6));
    const aT = Math.min(86, 84 - 2.4 * m - 0.3 * (b - p.b0) + 14 * ramp('walk', w, 0, 4));
    const bT = Math.max(p.b0 * 0.45, p.b0 + 0.45 * (72 - a) + 0.9 * Math.max(0, m - 5) - 14 * ramp('body', w, 0, 6));
    m = clamp(m + (mT - m) * 0.35, 0, 27); a = clamp(a + (aT - a) * 0.35, 5, 100); b = clamp(b + (bT - b) * 0.12, 0, 100);
    out.push({ w, mood: r1(m), act: Math.round(a), body: r1(b) });
  }
  return out;
}
export const bodyShow = (p: LoopPt, b: number) => (p.body === 'A1c' ? r1(5.3 + b * 0.052) : r1(b / 10));

/* ───────── 8. whose symptom ───────── */
export type Owner = 'heart' | 'sugar' | 'drug' | 'mood';
export const OWNER: Record<Owner, { n: string; next: string }> = {
  heart: { n: 'The heart', next: 'Look for fluid: neck veins, legs, lungs. Adjust the diuretic by the written plan and find out why.' },
  sugar: { n: 'The glucose', next: 'High for days means thirst, night urine and tiredness. Check ketones if the type of diabetes allows them, look for infection or missed doses, adjust treatment.' },
  drug: { n: 'A new drug', next: 'The start date fits. Change dose or drug, and look again in 1 to 2 weeks.' },
  mood: { n: 'The mood', next: 'PHQ-9, ask about suicide directly, and start treatment with a date for the next score.' },
};
export interface Whose { who: string; say: string; weight: number[]; glucose: number[]; steps: number[]; drug: { day: number; n: string } | null; mood: string; right: Owner; why: string }
const DRUGS = ['metoprolol, dose doubled', 'gabapentin 300 mg three times a day', 'cetirizine changed to diphenhydramine', 'clonidine'];
export function whose(seed: number): Whose {
  const R = rng(seed * 23 + 5), N = normals(seed * 23 + 6); const right = (['heart', 'sugar', 'drug', 'mood'] as const)[Math.floor(R() * 4) % 4]; const f = R() < 0.5;
  const kg = between(R, 62, 104), day0 = between(R, 5, 8); const d = Array.from({ length: 14 }, (_, i) => i); const after = (i: number) => clamp((i - day0) / 3, 0, 1);
  const weight = d.map((i) => r1(kg + N() * 0.25 + (right === 'heart' ? after(i) * 3.2 : 0) - (right === 'sugar' ? after(i) * 1.4 : 0)));
  const glucose = d.map((i) => Math.round(138 + N() * 11 + (right === 'sugar' ? after(i) * 165 : 0)));
  const steps = d.map((i) => Math.max(200, Math.round((3600 + N() * 350 - (right === 'mood' ? 2300 : after(i) * 2100)) / 50) * 50));
  const drug = right === 'drug' ? { day: day0, n: pick(R, DRUGS) } : R() < 0.3 ? { day: 0, n: 'atorvastatin' } : null;
  const mood = right === 'mood' ? pick(R, ['"Nothing gives me joy, not even my grandson."', '"I have not cared about anything since spring."', '"I cry in the shower. I dropped the choir."']) : pick(R, ['"I would love to go out if I had the strength."', '"My garden is waiting. I hate sitting here."', '"I laughed with my sister yesterday."']);
  const say = pick(R, ['I am tired all day.', 'I have no energy and no appetite.', 'I wake up at night and drag myself through the day.', 'I cannot finish the housework.']);
  const why = right === 'heart' ? `Weight rose ${r1(weight[13] - weight[day0])} kg in a week, glucose and mood are steady: fluid.` : right === 'sugar' ? `Glucose climbed to ${glucose[13]} mg/dL and weight fell: sugar and water are leaving with the urine.` : right === 'drug' ? `Activity dropped from day ${day0 + 1}, the day of the new drug (${drug?.n}). Weight, glucose and mood give no other reason.` : 'All body lines are flat, activity was low from the first day, and joy is gone. Low mood and loss of interest are the two signs that belong to depression.';
  return { who: `${pick(R, f ? NAMES_F : NAMES_M)}, ${between(R, 48, 79)}: heart failure and type 2 diabetes`, say, weight, glucose, steps, drug, mood, right, why };
}

/* ───────── 9. the care manager's list ───────── */
export type Course = 'answers' | 'needs' | 'lost' | 'done';
export interface Reg { id: number; n: string; age: number; body: string; phq0: number; kind: Course; flagWk: number | null }
export interface RegState { phq: number; adj: number; last: number; seen: [number, number][]; flag: boolean; missedFlag: boolean }
const REGN: [string, number, string][] = [['Ana', 58, 'diabetes'], ['Bo', 71, 'heart disease'], ['Cleo', 34, 'asthma'], ['Dan', 49, 'back pain'], ['Eve', 66, 'COPD'], ['Finn', 17, 'type 1 diabetes'], ['Gus', 80, 'heart failure'], ['Hope', 41, 'diabetes']];
export const CAP = 2;
export function registry(seed: number): Reg[] {
  const R = rng(seed * 41 + 9); const kinds: Course[] = ['answers', 'answers', 'needs', 'needs', 'needs', 'lost', 'lost', 'done'];
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const fl = kinds.findIndex((k) => k === 'needs'); const wk = between(R, 4, 7);
  return REGN.map(([n, age, body], i) => ({ id: i, n, age, body, phq0: kinds[i] === 'done' ? 11 : between(R, 13, 21), kind: kinds[i], flagWk: i === fl ? wk : null }));
}
/** State after the weeks that have calls. A call shows the score and, when it has not halved, changes the treatment. */
export function runReg(regs: Reg[], calls: number[][]): RegState[] {
  const st: RegState[] = regs.map((r) => ({ phq: r.phq0, adj: 0, last: 0, seen: [[0, r.phq0]], flag: r.flagWk === 1, missedFlag: false }));
  calls.forEach((list, k) => {
    const w = k + 1;
    regs.forEach((r, i) => {
      const s = st[i]; const called = list.includes(r.id);
      if (s.flag && !called) s.missedFlag = true;
      if (called) { s.seen.push([w, Math.round(s.phq)]); s.last = w; if (s.phq > r.phq0 / 2) s.adj += 1; }
      s.flag = r.flagWk === w + 1 || (s.flag && !called);
      const gap = w - s.last;
      const step = r.kind === 'done' ? -0.6 : r.kind === 'answers' ? (gap <= 6 ? -0.95 : -0.3) : r.kind === 'needs' ? (s.adj >= 2 ? -1.5 : s.adj === 1 ? -0.6 : 0) : s.adj === 0 ? (w >= 3 ? 0.35 : 0) : -1.25;
      s.phq = clamp(s.phq + step, 3, 27);
    });
  });
  return st;
}
/** The rule of a good list: a safety answer first, then not improving, then longest without contact. */
export function rankReg(regs: Reg[], st: RegState[], w: number) {
  return regs.map((r, i) => { const s = st[i]; const known = s.seen[s.seen.length - 1][1]; const half = known <= r.phq0 / 2; return { id: r.id, k: (s.flag ? 1000 : 0) + (half ? 0 : 10) + (w - s.last) * (half ? 0.6 : 3) + known * 0.1 }; }).sort((a, b) => b.k - a.k).map((x) => x.id);
}
export function autoReg(regs: Reg[], weeks: number, mode: 'rule' | 'loud') {
  const calls: number[][] = []; for (let w = 1; w <= weeks; w++) calls.push(mode === 'loud' ? [regs[0].id, regs[7].id] : rankReg(regs, runReg(regs, calls), w).slice(0, CAP));
  return runReg(regs, calls);
}
export const halved = (regs: Reg[], st: RegState[]) => regs.filter((r, i) => st[i].phq <= r.phq0 / 2).length;

/* ───────── 10. reserve ───────── */
export interface Reserve { r: number; hit: number; bed: number; prehab: boolean; rehab: boolean }
export const HITS = [{ v: 14, l: 'Bladder infection' }, { v: 24, l: 'Influenza' }, { v: 40, l: 'Hip fracture' }];
export const LINE = 45;
/** Function from 12 weeks before to 52 weeks after an illness. r = reserve 20 (very frail) to 95 (fit). */
export function reserveRun(o: Reserve) {
  const r = clamp(o.r, 20, 95); const base = 38 + r * 0.6; const lift = o.prehab ? (100 - base) * 0.22 : 0; const start = base + lift; const R = clamp(r + (o.prehab ? 10 : 0), 20, 98);
  const drop = Math.min(start - 4, o.hit * (1.75 - R / 100) + o.bed * 1.5 * (1.5 - R / 100)); const half = Math.max(1, (2 + (100 - R) / 7) * (o.rehab ? 0.6 : 1));
  const lost = drop * clamp((80 - R) / 75, 0.02, 0.8) * (o.rehab ? 0.55 : 1); const pts: [number, number][] = [];
  for (let w = -12; w <= 52; w++) pts.push([w, r1(w < 0 ? base + lift * clamp((w + 12) / 10, 0, 1) : start - lost - (drop - lost) * Math.pow(0.5, w / half))]);
  const low = start - drop; const back = pts.find((p) => p[0] >= 0 && p[1] >= start - 3); const above = pts.find((p) => p[0] >= 0 && p[1] >= LINE);
  return { pts, start: r1(start), low: r1(low), end: pts[pts.length - 1][1], backWk: back ? back[0] : null, aboveWk: above ? above[0] : null };
}
export const cfsOf = (r: number) => (r >= 88 ? 2 : r >= 75 ? 3 : r >= 62 ? 4 : r >= 50 ? 5 : r >= 35 ? 6 : 7);
export const CFS = ['', 'very fit', 'fit', 'managing well', 'very mild frailty', 'mild frailty', 'moderate frailty', 'severe frailty', 'very severe frailty', 'terminally ill'];

/* ───────── 11. walking ───────── */
export const speedOf = (m: number, s: number) => m / Math.max(0.1, s);
export interface Walker { who: string; v: number; aid: string }
export function walker(seed: number): Walker { const R = rng(seed * 7 + 2); const v = [0.42, 0.58, 0.72, 0.86, 1.02, 1.22][Math.floor(R() * 6) % 6] + (R() - 0.5) * 0.06; return { who: `${pick(R, R() < 0.5 ? NAMES_F : NAMES_M)}, ${between(R, 68, 92)}`, v, aid: v < 0.6 ? 'walker' : v < 0.8 ? 'cane' : '' }; }
/** Timed Up and Go for the same person: stand, 3 m, turn, 3 m, sit. */
export const tugOf = (v: number) => 6 / v + 1.2 + 1.3 / Math.max(0.3, v);

/* ───────── 12. falls ───────── */
export const HAZ: { id: string; n: string; x: number; y: number; fix: string }[] = [
  { id: 'rug', n: 'Loose rug', x: 96, y: 206, fix: 'Take it out or tape it down.' }, { id: 'stairs', n: 'Stairs, one rail', x: 190, y: 158, fix: 'A rail on both sides, a bright strip on each edge.' },
  { id: 'dark', n: 'Dark hallway', x: 250, y: 60, fix: 'Motion light between bed and bathroom.' }, { id: 'bath', n: 'Slippery bathtub', x: 314, y: 100, fix: 'Grab bar, mat and shower seat.' },
  { id: 'cord', n: 'Cord across the floor', x: 296, y: 206, fix: 'Run it along the wall.' }, { id: 'shelf', n: 'Pans on the top shelf', x: 262, y: 160, fix: 'Daily things between hip and shoulder height.' },
];
export const FALLRX = [{ id: 'zol', n: 'Zolpidem for sleep' }, { id: 'dip', n: 'Diphenhydramine from the drugstore' }, { id: 'gab', n: 'Gabapentin, high dose' }];
/** Falls per 100 people a year. Raised risk 185 (Cochrane 2023 control group), otherwise 85 (Cochrane 2019). Effects are multiplied, which no trial has tested. */
export function fallRate(high: boolean, fixed: number, off: number, exercise: boolean) {
  const home = high ? 1 - 0.38 * clamp(fixed / HAZ.length, 0, 1) : 1; const drug = 1 - 0.66 * clamp(off / FALLRX.length, 0, 1);
  return (high ? 184.7 : 85) * home * drug * (exercise ? 0.77 : 1);
}

/* ───────── 13. bone over ten years ───────── */
export type BoneDrug = 'none' | 'alen' | 'deno';
/** Yearly chance of a new spine fracture (percent) and a T-score course. Teaching model: treated 8 against 15 in 100 over 3 years (FIT), slow return after a pause (FLEX), fast rebound after denosumab. */
export function boneRun(o: { drug: BoneDrug; stop: number; prior: boolean; t0: number }) {
  const y0 = o.prior ? 5 : 1.5; let cum = 0; const T: [number, number][] = [], C: [number, number][] = [[0, 0]], U: [number, number][] = [[0, 0]]; let un = 0;
  for (let q = 0; q <= 40; q++) {
    const y = q / 4; const on = o.drug !== 'none' && y < o.stop; const since = o.drug === 'none' ? 0 : Math.max(0, y - o.stop);
    const peak = (t: number) => (o.drug === 'deno' ? 0.95 * (1 - Math.pow(0.5, t / 3)) : 0.5 * (1 - Math.pow(0.5, t / 1.5))); const treated = Math.min(y, o.stop);
    const g = o.drug === 'none' ? -0.05 * y : on ? peak(y) : o.drug === 'deno' ? peak(treated) * Math.pow(0.5, since / 0.6) - 0.05 * since : peak(treated) - 0.05 * since;
    T.push([y, Math.round((o.t0 + g) * 100) / 100]);
    const mult = o.drug === 'none' ? 1 : on ? 0.53 : o.drug === 'alen' ? 0.53 + (1 - 0.53) * clamp(since / 5, 0, 1) * clamp(5 / Math.max(1, treated), 0, 1.0) : since < 0.5 ? 0.53 : since < 2.5 ? 2 : 1;
    if (q) { cum = 100 - (100 - cum) * (1 - (y0 * mult) / 400); un = 100 - (100 - un) * (1 - y0 / 400); C.push([y, r1(cum)]); U.push([y, r1(un)]); }
  }
  return { T, C, U, cum: r1(cum), un: r1(un), atStop: T[Math.min(40, Math.round(o.stop * 4))][1] };
}
export function boneRule(o: { drug: BoneDrug; stop: number; prior: boolean; tNow: number }): { tone: 'ok' | 'warn' | 'stop' | 'info'; t: string; d: string } {
  if (o.drug === 'none') return o.prior || o.tNow <= -2.5 ? { tone: 'warn', t: 'Treat', d: o.prior ? 'A spine fracture alone is a reason, whatever the T-score.' : 'T-score of -2.5 or lower.' } : { tone: 'info', t: 'Work out the 10-year risk', d: 'Between -1 and -2.5 the FRAX result decides: hip 3% or major fracture 20%.' };
  if (o.stop >= 10) return o.drug === 'deno' ? { tone: 'ok', t: 'No gap', d: 'Denosumab every 6 months, on time.' } : { tone: 'warn', t: 'Ten years without a pause', d: 'Atypical thigh fractures climb with years of use (over 40 times the rate at 8 years or more, still rare). Ask each year from year 5.' };
  if (o.drug === 'deno') return { tone: 'stop', t: 'Do not just stop', d: 'Bone loss rebounds within months and several spine fractures may follow. Go straight on to another bone drug.' };
  if (o.stop < 3) return { tone: 'warn', t: 'Too early', d: 'Most of the gain is still ahead. Ask why: stomach, cost, the 30 minutes upright?' };
  if (o.prior || o.tNow <= -2.5) return { tone: 'warn', t: 'Still high risk: go on or change drug', d: `${o.prior ? 'An earlier spine fracture' : `T-score ${o.tNow.toFixed(1)}`} keeps the risk high. The pause is for people who have left that group.` };
  return o.stop < 5 ? { tone: 'info', t: 'Consider it from 3 to 5 years', d: 'Low risk by now: the US label allows the question from year 3, most guidance waits until 5.' } : { tone: 'ok', t: 'Holiday is right', d: 'Not high risk any more, and the drug stays in bone. Look again in 2 to 3 years, or at once after a fracture.' };
}

/* ───────── 14. three paths ───────── */
export type Path = 'cancer' | 'organ' | 'frail';
export const PATHS: Record<Path, { n: string; hue: number; sub: string; plan: [string, string, string] }> = {
  cancer: { n: 'Late steep fall', hue: 350, sub: 'most cancers', plan: ['Palliative visits beside treatment. Name a surrogate. Ask what matters.', 'New help needed with daily tasks is the turn. Ask before the next treatment line: what would it buy?', 'Weeks: hospice, comfort drugs in the house, family called.'] },
  organ: { n: 'Crises and part recovery', hue: 212, sub: 'heart, lung, kidney, liver', plan: ['Full treatment and a written action plan for the next crisis.', 'Two weeks after each hospital stay: what would you want next time? Hospital, breathing machine, home?', 'Any crisis may be the last. Hospice plus the drugs that control breath; talk about the defibrillator.'] },
  frail: { n: 'Long low dwindling', hue: 32, sub: 'frailty, dementia, some conditions from birth', plan: ['Talk now, while the person can speak. Surrogate, home, what a good day is.', 'Hospital or not for the next infection? Less testing, fewer pills, help for the caregiver.', 'Swallowing fails, infections return. Food for pleasure, comfort at home.'] },
};
/** Function 0 to 100 over the course 0 to 1. */
export function pathAt(p: Path, t: number) {
  const x = clamp(t, 0, 1);
  if (p === 'cancer') return x < 0.72 ? 92 - x * 14 : Math.max(0, 82 * (1 - Math.pow((x - 0.72) / 0.28, 1.4)));
  if (p === 'organ') { const dips: [number, number][] = [[0.22, 22], [0.45, 26], [0.66, 27], [0.84, 28]]; const base = 74 - 40 * x; const d = dips.reduce((a, [c, h]) => a + (x >= c ? h * Math.pow(0.5, (x - c) / 0.035) : x > c - 0.02 ? h * (1 - (c - x) / 0.02) : 0), 0); return x > 0.96 ? Math.max(0, (base - 6) * (1 - (x - 0.96) / 0.04)) : Math.max(4, base - d); }
  return Math.max(0, 44 - 30 * x + 3 * Math.sin(x * 34) - (x > 0.94 ? (x - 0.94) * 230 : 0));
}
export interface PathPt { who: string; right: Path; at: number; why: string }
const PP: [string, Path, number, string][] = [
  ['Martin, 61: colon cancer in the liver. Works half days. Since last week he needs help to shower.', 'cancer', 0.8, 'New help with daily tasks in cancer is the turn: the steep part has begun.'],
  ['Lucia, 57: breast cancer in the bones, stable on tablets, gardening.', 'cancer', 0.4, 'Good function for a long time, then a steep fall.'],
  ['Omar, 74: COPD on oxygen, third hospital stay in 12 months, home again, walks to the mailbox.', 'organ', 0.75, 'Sudden crises with recovery that never quite reaches the old level.'],
  ['Denise, 69: heart failure, one hospital stay two years ago, plays cards twice a week.', 'organ', 0.32, 'Organ failure early on: long quiet stretches, one crisis behind her.'],
  ['Carl, 86: Alzheimer disease, no longer knows his street, eats well, needs help to dress.', 'frail', 0.45, 'Long, slow loss from a low level. Plan while something can still be asked.'],
  ['Hanna, 91: no single diagnosis, lost 6 kg, sleeps 16 hours, second pneumonia this winter.', 'frail', 0.85, 'Dwindling, with an infection that may be the last.'],
  ['Pavel, 52: liver cirrhosis, fluid tapped twice, one bleed, not a transplant candidate.', 'organ', 0.6, 'Liver failure moves in crises, like heart and lungs.'],
  ['Amara, 9: leukemia back for the second time, plays on most days.', 'cancer', 0.62, 'Good days until late. In children too the fall may be fast: plan now, with hospice beside treatment.'],
  ['Theo, 7: a severe metabolic brain disease from birth, fed by tube, more chest infections each winter.', 'frail', 0.6, 'Years of low, slowly falling function. This is the commonest picture in pediatric palliative care: not cancer.'],
];
export function pathPt(seed: number): PathPt { const [who, right, at, why] = PP[(seed * 4 + 1) % PP.length]; return { who, right, at, why }; }

/* ───────── 15. what to stop ───────── */
export type Act = 'keep' | 'stop' | 'taper';
interface Item { n: string; use: string; f: (m: number) => [Act, string] }
const far = (need: number, why: string) => (m: number): [Act, string] => (m < need ? ['stop', why] : ['keep', 'With this much time ahead it can still pay off. Ask again when things change.']);
const ITEMS: Item[] = [
  { n: 'Atorvastatin, no heart disease', use: 'prevention', f: far(30, 'Pays off after about 2.5 years. Stopping is safe.') },
  { n: 'Alendronate weekly', use: 'prevention', f: far(12, 'Pays off after about a year, and 30 minutes upright is hard now.') },
  { n: 'Furosemide for heart failure', use: 'symptom', f: () => ['keep', 'Controls breath and swelling today. Among the last to stop.'] },
  { n: 'Inhalers for COPD', use: 'symptom', f: () => ['keep', 'Relieve breathlessness. Change to a nebulizer or spacer when the hands get weak.'] },
  { n: 'Glipizide', use: 'glucose', f: (m) => (m < 24 ? ['stop', 'Eating falls, so lows come. The gain needs many years.'] : ['stop', 'The Beers list advises against the whole class in later life. Another drug if one is needed.']) },
  { n: 'Finger sticks 4 times a day, tablets only', use: 'check', f: () => ['stop', 'It hurts four times a day and changes nothing.'] },
  { n: 'Levetiracetam for seizures', use: 'symptom', f: () => ['keep', 'A sudden stop brings seizures. Plan a form for when swallowing fails.'] },
  { n: 'Lorazepam every night for 9 years', use: 'sleep', f: () => ['taper', 'Causes falls and confusion, but a sudden stop is dangerous. Small steps over weeks, or leave it when only days to weeks remain.'] },
  { n: 'Aspirin, no heart disease', use: 'prevention', f: () => ['stop', 'Bleeding risk now, no gain in the time left. No one should start it for this in later life.'] },
  { n: 'Prednisone 10 mg a day for 2 years', use: 'inflammation', f: () => ['taper', 'Never stop suddenly: the adrenal glands sleep. Go down slowly, or keep it for appetite and well-being.'] },
  { n: 'Laxative beside morphine', use: 'symptom', f: () => ['keep', 'It belongs to the opioid for as long as the opioid is taken.'] },
  { n: 'Screening mammogram', use: 'screening', f: far(120, 'Finds what would never have caused trouble in the time left.') },
  { n: 'Screening colonoscopy', use: 'screening', f: far(120, 'The preparation alone is a burden, and the gain is many years away.') },
  { n: 'Vitamin D, zinc and fish oil', use: 'supplement', f: () => ['stop', 'Three large pills with no gain that can be felt.'] },
  { n: 'Influenza vaccine this fall', use: 'prevention', f: (m) => (m < 2 ? ['stop', 'It needs about two weeks to work. Vaccinate the family instead.'] : ['keep', 'Works within about two weeks and prevents a miserable illness.']) },
  { n: 'Sertraline that lifted her mood', use: 'mood', f: () => ['keep', 'Mood is a symptom too. A sudden stop brings dizziness and low mood.'] },
];
export interface StopPt { who: string; months: number; range: string; items: { n: string; use: string; act: Act; why: string }[] }
const STAGES: [number, string, string][] = [[1, 'days to weeks', 'sleeps most of the day'], [4, 'weeks to months', 'needs help to wash and dress'], [10, 'months', 'walks indoors with a walker'], [36, 'a few years', 'tires early, still cooks'], [150, 'more than 10 years', 'is well and walks daily']];
export function stopPt(seed: number): StopPt {
  const R = rng(seed * 29 + 13); const [m, range, state] = STAGES[Math.floor(R() * 5) % 5]; const a = [...ITEMS]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return { who: `${pick(R, NAMES_F)}, ${m > 100 ? between(R, 65, 68) : between(R, 70, 88)}, ${state}. Best estimate of time: ${range}.`, months: m, range, items: a.slice(0, 6).map((x) => { const [act, why] = x.f(m); return { n: x.n, use: x.use, act, why }; }) };
}

const DW = slopeRun(60, 3, {}, 20);
export const TESTS: SelfTest[] = [
  ['CKD-EPI 2021, woman 50, creatinine 0.7: 142 x 0.9938^50 x 1.012', ckdepi(0.7, 50, 'f'), 105.3, 0.2],
  ['CKD-EPI 2021, man 60, creatinine 1.8: 142 x 2^-1.2 x 0.9938^60', ckdepi(1.8, 60, 'm'), 42.55, 0.2],
  ['bedside equation, 130 cm, creatinine 0.9', schwartz(130, 0.9), 59.66, 0.01],
  ['KFRE, all variables at the center: 5-year risk', kfre(70.36, 'm', 36.11, 170.2).y5, 8.42, 0.02],
  ['KFRE 2-year, man 80, eGFR 20, UACR 900', kfre(80, 'm', 20, 900).y2, 25.2, 0.1],
  ['KFRE outside North America, baseline 5-year', 100 * (1 - (1 - 0.076 * 0.835)), 6.346, 0.001],
  ['gait speed, 4 m in 5 s', speedOf(4, 5), 0.8, 0.001],
  ['time burden: walk and foot check, minutes a week', minutes(TASKS.filter((t) => t.id === 'walk' || t.id === 'foot')), 185, 0],
  ['study hours a week for 3 conditions, upper end', studyWeek(3)?.[1] ?? 0, 16.34, 0.01],
  ['eGFR 60 losing 3 a year without treatment, year 10', DW.pts[40][1], 30, 0.3],
  ['falls: raised risk, home fixed', fallRate(true, 6, 0, false), 114.5, 0.1],
  ['DAPA-CKD: events avoided per 100 a year', RX.sglt.rate, 2.208, 0.001],
];
