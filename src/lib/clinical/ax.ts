import { rng } from '../skin';
import { approach, clamp, normals } from '../longrun';
import type { SelfTest } from './types';

// Anxiety, panic, sleep and stress: scoring, generated diaries and teaching models. Deterministic: same seed, same person.

export const round = (v: number, k = 0) => { const p = Math.pow(10, k); return Math.round(v * p) / p; };
/** Neighboring seeds must give unrelated people, so scramble the seed first. */
const seeded = (seed: number, salt: number) => { let h = (Math.imul(Math.floor(Math.abs(seed)) + 1, 2654435761) ^ Math.imul(salt + 1, 1597334677)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; return rng((h ^ (h >>> 16)) >>> 0); };
const pick = <T,>(R: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
/** Minutes after midnight as a clock time, any day. */
export const hhmm = (min: number) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 === 0 ? 12 : h % 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const hm = (min: number) => { const m = Math.max(0, Math.round(min)); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };

/* ───────────── GAD-7 ───────────── */
export const BANDS = [{ lo: 0, name: 'minimal', hue: 150 }, { lo: 5, name: 'mild', hue: 75 }, { lo: 10, name: 'moderate', hue: 32 }, { lo: 15, name: 'severe', hue: 350 }] as const;
export const gadBand = (n: number) => (n >= 15 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0);
export const GAD_ITEMS = ['Nervous', 'Cannot stop worry', 'Many worries', 'Hard to relax', 'Restless', 'Irritable', 'Fears the worst'];
export type Change = 'remission' | 'response' | 'partial' | 'noise' | 'worse';
export const dropPct = (a: number, b: number) => (a > 0 ? ((a - b) / a) * 100 : 0);
/** What the last total means against the first. Order matters: remission, then half, then 4 points. */
export function gadChange(a: number, b: number): Change {
  if (b - a >= 4) return 'worse';
  if (a - b < 4) return 'noise';
  if (b < 5) return 'remission';
  return dropPct(a, b) >= 50 ? 'response' : 'partial';
}
export interface GadRec { items: number[][]; totals: number[]; weeks: number[]; who: string }
const GAD_WHO = ['Ana, 29, teacher', 'Marcus, 44, bus driver', 'Lin, 17, junior', 'Fatima, 61, grandmother of four', 'Dale, 52, roofer', 'Zoe, 35, nurse on nights', 'Andre, 23, student', 'Ruth, 58, bookkeeper'];
export function gadRecord(seed: number): GadRec {
  const R = seeded(seed, 7); const want = pick(R, ['remission', 'response', 'partial', 'noise', 'worse'] as const);
  const start = want === 'worse' ? 7 + Math.floor(R() * 5) : 12 + Math.floor(R() * 7);
  const end = want === 'remission' ? 1 + Math.floor(R() * 4) : want === 'response' ? Math.max(5, Math.floor(start / 2) - Math.floor(R() * 2)) : want === 'partial' ? start - 4 - Math.floor(R() * 2) : want === 'noise' ? start + Math.floor(R() * 5) - 2 : start + 5 + Math.floor(R() * 4);
  const weeks = [0, 4, 8, 12, 16]; const lean = GAD_ITEMS.map(() => R());
  const items = weeks.map((_, k) => {
    const tot = clamp(Math.round(k === 4 ? end : k === 0 ? start : approach(start, end, 1.2, k) + (R() - 0.5) * 2.4), 0, 21);
    const row = GAD_ITEMS.map(() => 0); let left = tot;
    for (let g = 0; left > 0 && g < 400; g++) { const i = Math.floor(R() * 7); if (row[i] < 3 && R() < 0.35 + lean[i] * 0.65) { row[i]++; left--; } }
    for (let i = 0; left > 0; i = (i + 1) % 7) if (row[i] < 3) { row[i]++; left--; }
    return row;
  });
  return { items, totals: items.map((r) => r.reduce((a, b) => a + b, 0)), weeks, who: GAD_WHO[seed % GAD_WHO.length] };
}
/** Of n screened with a given share ill: true and false positives. */
export const screened = (n: number, prev: number, sens: number, spec: number) => ({ tp: n * prev * sens, fp: n * (1 - prev) * (1 - spec) });

/* ───────────── the diary: which disorder ───────────── */
export type Dis = 'gad' | 'panic' | 'social' | 'phobia' | 'separation' | 'normal';
export const DIS: Record<Dis, { name: string; hue: number; look: string; why: string; next: string }> = {
  gad: { name: 'Generalized anxiety', hue: 262, look: 'a high floor that never comes down', why: 'The line stays high on every day and the notes name many different worries. No single cue, no sudden peak.', next: 'CBT, or an SSRI or SNRI. Ask about sleep, muscles and focus.' },
  panic: { name: 'Panic disorder', hue: 5, look: 'spikes from nowhere, low in between', why: 'The spikes come without a cue, once even at rest or out of sleep, and are over within the hour. Fear of the next one fills the gaps.', next: 'Rule out the body once, explain the loop, then exposure to the feelings, or an SSRI from a low dose.' },
  social: { name: 'Social anxiety', hue: 190, look: 'spikes only when others watch', why: 'Every spike sits on a moment of being seen or judged. The fear starts rising before the event.', next: 'CBT with practice in front of people. An SSRI or SNRI is the drug choice.' },
  phobia: { name: 'Specific phobia', hue: 38, look: 'spikes at one kind of thing', why: 'All spikes share one object. Away from it the line is flat and life is calm.', next: 'Exposure to that one thing, in steps. Drugs add little.' },
  separation: { name: 'Separation anxiety', hue: 325, look: 'spikes at every parting', why: 'The spikes sit on drop-off, bedtime and a parent who is late. With the parent near, the line is low.', next: 'Short, warm goodbyes, brave steps, and fewer rescues by the family.' },
  normal: { name: 'Normal stress', hue: 150, look: 'one hill with an end', why: 'The line climbs toward one real event and falls when it is over. Nothing was avoided.', next: 'Say so kindly. No label, no drug. Look at sleep and caffeine.' },
};
export interface Diary { kind: Dis; who: string; since: string; pts: [number, number][]; events: { t: number; v: number; note: string }[]; cost: string }
const NOTES: Record<Dis, { who: string[]; notes: string[]; cost: string[]; since: string[] }> = {
  gad: { who: ['Hugo, 38, office worker', 'Nadia, 45, mother of two', 'Sam, 11, fifth grade'], notes: ['What if we run out of money?', 'The mole. What if it is cancer?', 'Will the car last?', 'Grandma sounded tired', 'Did I lock the door?', 'The storm on the news', 'I may get a bad grade or review'], cost: ['tired, tense, asleep at 1 am', 'snaps at the family, cannot focus'], since: ['9 months', '3 years', '8 months'] },
  panic: { who: ['Ines, 26, barista', 'Paul, 33, electrician', 'Keisha, 21, student'], notes: ['On the sofa. Heart pounding, no reason', 'In the store line, out of nowhere', 'Woke at 3 am, could not breathe', 'Driving a road I know. Tingling, unreal', 'Watching TV. Thought I would die'], cost: ['no longer drives alone', 'has given up the gym'], since: ['3 months', '7 weeks', '5 months'] },
  social: { who: ['Owen, 15, sophomore', 'Mei, 28, analyst', 'Carl, 42, technician'], notes: ['Had to speak in the meeting or in class', 'Ate where people could see me', 'Phone call with others listening', 'Walked in late, all heads turned', 'A stranger asked me a question'], cost: ['turned down a promotion or a team place', 'eats alone'], since: ['1 year', '6 years', '2 years'] },
  phobia: { who: ['Bea, 9, third grade', 'Tom, 50, mail carrier', 'Jia, 31, designer'], notes: ['A dog by the gate', 'A dog off the leash in the park', 'Neighbor\'s puppy in the elevator', 'A bark behind the fence'], cost: ['takes a longer way to avoid dogs', 'no visits to friends with a dog'], since: ['10 months', '20 years', '4 years'] },
  separation: { who: ['Noah, 6, first grade', 'Ella, 8, second grade', 'Kai, 10, fourth grade'], notes: ['School drop-off', 'Mom ten minutes late', 'Bedtime in his or her own bed', 'Dad left for a work trip', 'Asked to sleep over at a cousin\'s'], cost: ['calls home from school each day', 'sleeps in the parents\' room'], since: ['6 weeks', '3 months', '7 months'] },
  normal: { who: ['Priya, 24, before her board exam', 'Leon, 17, before a final match', 'Marta, 36, before a move'], notes: ['Two days to go', 'The night before', 'The day itself', 'It is over. Slept 9 hours'], cost: ['nothing missed', 'went anyway'], since: ['5 days', '1 week', '4 days'] },
};
/** One week, hour by hour, fear 0 to 10. */
export function diary(seed: number): Diary {
  const R = seeded(seed, 13); const kind = pick(R, ['gad', 'panic', 'social', 'phobia', 'separation', 'normal'] as const); const N = NOTES[kind];
  const wi = Math.floor(R() * N.who.length); const events: Diary['events'] = []; const used = N.notes.map((_, i) => i).sort(() => R() - 0.5);
  const n = kind === 'normal' ? 4 : kind === 'gad' ? 5 : 4;
  for (let i = 0; i < n; i++) {
    const note = kind === 'normal' ? N.notes[i] : N.notes[used[i % used.length]];
    const night = /3 am/.test(note), bed = /Bedtime/.test(note), drop = /drop-off/.test(note);
    const day = kind === 'normal' ? [2, 3, 4, 5][i] : Math.floor((i * 7) / n + R() * 1.2);
    const hour = night ? 3 : bed ? 20 : drop ? 8 : kind === 'normal' ? [20, 21, 10, 12][i] : 9 + Math.floor(R() * 11);
    events.push({ t: Math.min(166, day * 24 + hour), v: kind === 'gad' ? 7 + R() : kind === 'normal' ? [5, 7, 8, 1.5][i] : 8 + R() * 2, note });
  }
  events.sort((a, b) => a.t - b.t);
  const Z = normals(seed + 90);
  const pts: [number, number][] = Array.from({ length: 169 }, (_, h) => {
    const hod = h % 24; const sleep = hod < 6 ? 0.45 : 1; let v: number;
    if (kind === 'gad') v = (5.6 + 0.8 * Math.sin(h / 9)) * (hod < 5 ? 0.6 : 1);
    else if (kind === 'normal') { const x = h <= 106 ? 1 + 6.5 * Math.pow(h / 106, 2.4) : 1 + 6.5 * Math.pow(0.5, (h - 106) / 4); v = x * (hod < 5 ? 0.7 : 1); }
    else v = (kind === 'panic' ? 2.2 : 1) * sleep;
    if (kind !== 'normal') for (const e of events) {
      const d = h - e.t; const pre = kind === 'panic' ? 0.25 : kind === 'gad' ? 2 : 2.2; const post = kind === 'panic' ? 0.7 : kind === 'gad' ? 3 : 1.4;
      const k = d < 0 ? Math.exp(d / pre) : Math.exp(-d / post); v = Math.max(v, e.v * k);
    }
    return [h, round(clamp(v + Z() * 0.22, 0, 10), 2)];
  });
  return { kind, who: N.who[wi], since: N.since[wi], pts, events, cost: pick(R, N.cost) };
}

/* ───────────── body or worry ───────────── */
export type Cause = 'thyroid' | 'caffeine' | 'rhythm' | 'asthma' | 'panic';
export const CAUSES: Record<Cause, { name: string; test: string; shape: string; why: string }> = {
  thyroid: { name: 'Overactive thyroid', test: 'TSH', shape: 'fast all day, and fast in sleep too', why: 'Worry lets go in sleep. A pulse of 95 at 3 am with weight loss, heat and tremor asks for a TSH.' },
  caffeine: { name: 'Caffeine', test: 'Count the milligrams, then step down', shape: 'a hill after each drink', why: 'Each hill starts within the hour after a drink and fades over about 5 hours. Cutting down is the test and the treatment.' },
  rhythm: { name: 'Heart rhythm problem', test: 'ECG, and a recording during an attack', shape: 'an instant jump, flat top, instant stop', why: 'A pulse that switches on and off like a lamp is electrical. Fear builds and fades. Diagnosis and treatment are on Cardio Master.' },
  asthma: { name: 'Asthma', test: 'Peak flow in the attack, then spirometry', shape: 'rises with cough at night and with exercise', why: 'Night cough and trouble after running point to the airways. Peak flow drops in asthma and stays normal in panic.' },
  panic: { name: 'Panic attacks', test: 'Nothing more: explain and treat', shape: 'a steep hill, down within half an hour', why: 'It climbs over minutes, peaks by about 10 and fades. ECG, oxygen and TSH were normal once. More tests feed the fear.' },
};
export interface BodyCase { cause: Cause; who: string; clues: string[]; pts: [number, number][]; at: { t: number; label: string }[] }
const BWHO: Record<Cause, string[]> = {
  thyroid: ['Gloria, 48, cook', 'Yusuf, 31, driver', 'Tess, 14, swimmer'], caffeine: ['Ben, 39, night guard', 'Lola, 17, gamer', 'Chris, 28, coder'], rhythm: ['Mina, 19, dancer', 'Oscar, 55, florist', 'Jade, 11, sixth grade'], asthma: ['Ravi, 8, third grade', 'Elena, 34, painter', 'Mo, 16, sprinter'], panic: ['Sofia, 25, clerk', 'Dan, 40, pilot trainee', 'Amy, 18, freshman'],
};
const BCLUE: Record<Cause, string[]> = {
  thyroid: ['Lost 9 lb (4 kg) and eats more', 'Always warm, fine tremor of the hands', 'Loose stools, hair coming out'], caffeine: ['Shaky hands and a full bladder', 'Falls asleep at 2 am', 'Feels rough on days off, better after a cup'], rhythm: ['"It starts like a switch"', 'Can come while reading, stops in a second', 'Felt faint once'], asthma: ['Coughs at night', 'Tight chest after running', 'Hay fever in spring'], panic: ['Tingling fingers, fear of dying', 'ECG, oxygen and TSH normal last month', 'Now avoids the highway'],
};
/** 24 hours of pulse, one point each 10 minutes; times start at 6 am. */
export function bodyCase(seed: number): BodyCase {
  const R = seeded(seed, 17); const cause = pick(R, ['thyroid', 'caffeine', 'rhythm', 'asthma', 'panic'] as const); const Z = normals(seed + 7);
  const at: BodyCase['at'] = []; const a = 3 + R() * 3, b = 10 + R() * 3;
  if (cause === 'caffeine') { at.push({ t: 1.5, label: 'coffee' }, { t: 6 + R(), label: 'energy drink' }, { t: 11 + R(), label: 'coffee' }); }
  if (cause === 'rhythm') at.push({ t: a, label: 'attack' }, { t: b, label: 'attack' });
  if (cause === 'panic') at.push({ t: a, label: 'attack' }, { t: b, label: 'attack' });
  if (cause === 'asthma') at.push({ t: 9.5, label: 'ran' }, { t: 21, label: 'cough' });
  const pts: [number, number][] = Array.from({ length: 145 }, (_, i) => {
    const t = i / 6; const asleep = t > 17.5 && t < 24; let v = (cause === 'thyroid' ? 104 : 74) - (asleep ? (cause === 'thyroid' ? 8 : 16) : 0) + 4 * Math.sin(t / 1.7);
    for (const e of at) {
      const d = t - e.t; if (d < 0) continue;
      if (cause === 'caffeine') v += 24 * Math.min(1, d / 0.7) * Math.pow(0.5, d / 2.6);
      if (cause === 'rhythm' && d < 0.9) v = 172;
      if (cause === 'panic') v += 58 * Math.min(1, (d + 0.05) / 0.17) * Math.pow(0.5, Math.max(0, d - 0.17) / 0.18);
      if (cause === 'asthma' && d < 2.5) v += 34 * Math.sin(Math.PI * Math.min(1, d / 2.5));
    }
    return [round(t, 3), Math.round(clamp(v + (cause === 'rhythm' && at.some((e) => t >= e.t && t < e.t + 0.9) ? 0 : Z() * 2.2), 45, 185))];
  });
  return { cause, who: BWHO[cause][seed % 3], clues: BCLUE[cause], pts, at };
}

/* ───────────── panic: fear over 20 minutes ───────────── */
export const PEAK_MIN = 8;
/** Fear 0 to 10 at minute t. peak = height; leftAt = minute of leaving, or null when the person stays. */
export function fearAt(t: number, peak: number, leftAt: number | null) {
  const wave = (m: number) => (m <= 0 ? 0 : (m / PEAK_MIN) * Math.exp(1 - m / PEAK_MIN));
  const f = (m: number) => Math.min(10, 1 + (peak - 1) * Math.pow(wave(m), m > PEAK_MIN ? 1.9 : 1));
  if (leftAt === null || t <= leftAt) return f(Math.max(0, t));
  return 1 + (f(leftAt) - 1) * Math.pow(0.5, (t - leftAt) / 1.4);
}
export const pulseAt = (fear: number) => Math.round(70 + 6 * fear);
/** Height of the next attack in the same place. */
export const nextPeak = (peak: number, stayed: boolean) => clamp(stayed ? 1 + (peak - 1) * 0.76 : peak + 0.5, 2, 10);
/** Part of the lost fear that returns after weeks without practice (up to 45%). */
export const returned = (now: number, first: number, weeks: number) => now + (first - now) * 0.45 * (1 - Math.pow(0.5, Math.max(0, weeks) / 3));

/* ───────────── fear ladder over weeks ───────────── */
export interface LadderSet { id: string; name: string; steps: string[] }
export const LADDERS: LadderSet[] = [
  { id: 'dog', name: 'Dogs, age 8', steps: ['Look at photos of dogs', 'Watch a dog from across the street', 'Stand 10 feet from a dog on a leash', 'Stand next to it with a parent', 'Touch its back once', 'Pet it for a minute', 'Walk it down the block', 'Visit a friend who has a dog'] },
  { id: 'class', name: 'Speaking up, age 13', steps: ['Say hello to one classmate', 'Ask a friend a question in class', 'Read one line aloud to the teacher', 'Answer one question a day', 'Order lunch aloud', 'Read a page to a small group', 'Give a talk to five people', 'Give a talk to the class'] },
  { id: 'lift', name: 'Elevators, adult', steps: ['Stand near the doors', 'Step in and out, doors open', 'Ride one floor with a friend', 'Ride one floor alone', 'Ride five floors alone', 'Ride when it is full', 'Ride in a strange building', 'Ride to the top, twice'] },
];
export interface LadderWeek { week: number; step: number; fear: number; top: number; off: boolean }
/** Weekly course: fear at each step falls with practice; a break lets part of it return. Fear of step i starts at 2 + i. */
export function climb(o: { start: number; times: number; vary: boolean; prop: boolean; breakAt: number; breakLen: number; weeks?: number }): LadderWeek[] {
  const n = 8; const base = Array.from({ length: n }, (_, i) => 2 + i * 1.1); const learned = base.map(() => 0); let step = clamp(Math.round(o.start), 0, n - 1); const out: LadderWeek[] = []; let stuck = 0;
  const power = (1 - Math.pow(0.82, o.times)) * (o.prop ? 0.5 : 1); const loss = o.vary ? 0.05 : 0.12;
  for (let w = 1; w <= (o.weeks ?? 16); w++) {
    const off = w >= o.breakAt && w < o.breakAt + o.breakLen; const fear = () => clamp(base[step] * (1 - learned[step]), 0.5, 10);
    if (off) { for (let i = 0; i < n; i++) learned[i] *= 1 - loss; }
    else if (fear() > 7.5) { stuck++; if (stuck >= 2 && step > 0) { step--; stuck = 0; } }
    else {
      learned[step] += (1 - learned[step]) * power;
      for (let i = 0; i < n; i++) if (i !== step) learned[i] += (1 - learned[i]) * power * (o.vary ? 0.32 : 0.2) * Math.pow(0.75, Math.abs(i - step) - 1);
    }
    out.push({ week: w, step, fear: round(fear(), 1), top: round(clamp(base[n - 1] * (1 - learned[n - 1]), 0.5, 10), 1), off });
    if (!off && fear() <= 2.6 && step < n - 1) { step++; stuck = 0; }
  }
  return out;
}

/* ───────────── two years of treatment ───────────── */
export type Plan = 'none' | 'cbt' | 'drug' | 'both';
export const RELAPSE = { off: 0.364, on: 0.164 };
/** Share relapsed by m months at a constant monthly risk that gives the one-year figure of the pooled trials. */
export const relapsed = (year: number, m: number) => 1 - Math.pow(1 - clamp(year, 0, 0.999), Math.max(0, m) / 12);
export interface YearOpt { plan: Plan; stop: number; seed: number }
/** GAD-7 by month, 0 to 24. The drug is stopped at month `stop` (25 = never). One person: relapse is drawn from the seed. */
export function twoYears({ plan, stop, seed }: YearOpt) {
  const R = seeded(seed, 11), Z = normals(seed + 40); const drug = plan === 'drug' || plan === 'both'; const luck = R();
  const low = plan === 'none' ? 12.5 : plan === 'cbt' ? 6.5 : plan === 'drug' ? 6.5 : 4.5; const half = plan === 'none' ? 6 : plan === 'both' ? 0.9 : 1.3;
  let when = 99; // month of relapse
  if (drug) for (let m = 6; m <= 24; m++) { const off = m - Math.max(6, stop); const on = Math.min(m, Math.max(6, stop)) - 6; const p = 1 - (1 - relapsed(RELAPSE.on, on)) * (1 - relapsed(RELAPSE.off, Math.max(0, off))); if (p > luck) { when = m; break; } }
  if (drug && stop < 6) when = Math.min(when, luck < 0.6 ? stop + 1 + Math.floor(luck * 4) : 99);
  const pts: [number, number][] = Array.from({ length: 25 }, (_, m) => {
    let v = approach(15, low, half, m); if (plan === 'cbt' && m > 5) v += 1.2 * (1 - Math.pow(0.5, (m - 5) / 8));
    if (m >= when) v = approach(low, 13.5, 0.8, m - when + 0.6);
    return [m, clamp(Math.round(v + (m ? Z() * 0.9 : 0)), 0, 21)];
  });
  return { pts, when: when > 24 ? null : when };
}

/* ───────────── drug steps ───────────── */
export type Drug = 'escitalopram' | 'sertraline' | 'duloxetine' | 'buspirone';
export type Age = 'child' | 'adult' | 'older';
export interface DrugPlan { doses: { wk: number; mg: number }[]; max: number; use: string; status: string; notes: string[]; ok: boolean }
export function drugPlan(d: Drug, a: Age, liver: boolean): DrugPlan {
  if (d === 'escitalopram') { const flat = a === 'older' || liver; return { ok: true, max: flat ? 10 : 20, use: 'generalized anxiety', status: 'US label from 7 years', doses: flat ? [{ wk: 0, mg: 10 }] : [{ wk: 0, mg: 10 }, { wk: 4, mg: 20 }], notes: [a === 'child' ? 'The label allows 20 mg after 2 weeks or more. Four weeks tells you more.' : flat ? '10 mg once a day is the label dose for older adults and in liver disease.' : 'The label allows 20 mg after 1 week or more. Four weeks tells you more.', 'Lengthens the QT a little. Check other drugs that do the same.'] }; }
  if (d === 'sertraline') {
    if (liver) return { ok: true, max: 100, use: 'panic or social anxiety', status: 'US label for adults', doses: [{ wk: 0, mg: 12.5 }, { wk: 1, mg: 25 }, { wk: 4, mg: 50 }, { wk: 8, mg: 100 }], notes: ['Mild liver disease: half the usual start and maximum. Not advised in moderate or severe disease.', a === 'child' ? 'Off label for anxiety under 18.' : 'Check sodium in older adults and with diuretics.'] };
    return { ok: true, max: 200, use: 'panic or social anxiety', status: a === 'child' ? 'off label for anxiety (child label: OCD from 6 years)' : 'US label for adults', doses: [{ wk: 0, mg: 25 }, { wk: 1, mg: 50 }, { wk: 4, mg: 100 }, { wk: 6, mg: 150 }, { wk: 8, mg: 200 }], notes: ['Steps of 25 to 50 mg, no closer than a week apart. Stop climbing when the person is well.', a === 'child' ? 'In CAMS children started at 25 mg and could reach 200 mg by week 8.' : a === 'older' ? 'Check sodium: low sodium is more common at this age.' : 'The low start limits early jitters.'] };
  }
  if (d === 'duloxetine') {
    if (liver) return { ok: false, max: 0, use: 'generalized anxiety', status: 'avoid', doses: [{ wk: 0, mg: 0 }], notes: ['The label says to avoid duloxetine in chronic liver disease and with heavy drinking.', 'Choose another drug, or CBT.'] };
    return { ok: true, max: 60, use: 'generalized anxiety', status: 'US label from 7 years', doses: a === 'adult' ? [{ wk: 0, mg: 30 }, { wk: 1, mg: 60 }] : [{ wk: 0, mg: 30 }, { wk: 2, mg: 60 }], notes: [a === 'adult' ? 'Many adults can start at 60 mg. A week at 30 mg is easier on the stomach.' : 'Two weeks at 30 mg first.', 'Some go higher in 30 mg steps; 120 mg is the most studied. More than 60 mg showed no added gain in adults. Check blood pressure and pulse.'] };
  }
  if (a === 'child') return { ok: false, max: 0, use: 'generalized anxiety', status: 'no better than placebo at 6 to 17 years', doses: [{ wk: 0, mg: 0 }], notes: ['Two trials with 559 children found no gain over placebo.', 'Escitalopram and duloxetine have a label from 7 years. CBT comes first or alongside.'] };
  return { ok: true, max: 60, use: 'generalized anxiety', status: 'US label for adults', doses: [{ wk: 0, mg: 15 }, { wk: 1, mg: 20 }, { wk: 2, mg: 30 }, { wk: 6, mg: 45 }, { wk: 8, mg: 60 }], notes: ['Total for the day, split into 2 or 3 doses. The label steps by 5 mg every 2 to 3 days. Usual total: 20 to 30 mg.', liver ? 'Not advised in severe liver disease.' : 'Always with food or always without. No large amounts of grapefruit juice.'] };
}
export const doseAt = (p: DrugPlan, wk: number, cap = 99) => p.doses.filter((x, i) => i <= cap && x.wk <= wk).slice(-1)[0]?.mg ?? 0;

/* ───────────── children ───────────── */
export const CAMS = [{ id: 'both', name: 'CBT plus sertraline', pct: 80.7, hue: 150 }, { id: 'cbt', name: 'CBT', pct: 59.7, hue: 212 }, { id: 'sert', name: 'Sertraline', pct: 54.9, hue: 38 }, { id: 'plac', name: 'Placebo', pct: 23.7, hue: 350 }] as const;
export const nnt = (a: number, b: number) => (Math.abs(a - b) < 0.05 ? null : Math.ceil(100 / Math.abs(a - b) - 1e-9));
/** How many of n children improve in one small clinic. */
export const clinic = (seed: number, n: number, pct: number) => { const R = seeded(seed, 19); return Array.from({ length: n }, () => R() * 100 < pct); };

export type Reply = 'rescue' | 'support' | 'push';
export interface Morning { fear: number; today: number }
/** One week with one reply. fear = size of the fear (0 to 10); today = distress on the day. */
export function reply(fear: number, r: Reply): Morning {
  if (r === 'rescue') return { fear: clamp(fear + 0.55, 0.5, 10), today: round(clamp(fear * 0.3, 0, 10), 1) };
  if (r === 'push') return { fear: clamp(fear - 0.1, 0.5, 10), today: round(clamp(fear + 2, 0, 10), 1) };
  return { fear: clamp(fear * 0.84, 0.5, 10), today: round(clamp(fear + 0.4, 0, 10), 1) };
}
export function weeksOf(start: number, rs: Reply[]) { const out: Morning[] = []; let f = start; for (const r of rs) { const m = reply(f, r); out.push(m); f = m.fear; } return out; }

/** Hours at school on each school day. A refused day (index) repeats its step the next day. */
export function returnDays(o: { first: number; add: number; every: number; full: number; refused: number[]; days?: number }) {
  const out: { h: number; no: boolean }[] = []; let h = clamp(o.first, 0.5, o.full), good = 0;
  for (let d = 0; d < (o.days ?? 20); d++) { const no = o.refused.includes(d); out.push({ h: round(h, 1), no }); if (no) { good = 0; continue; } good++; if (good >= Math.max(1, o.every)) { h = Math.min(o.full, h + o.add); good = 0; } }
  return out;
}

/* ───────────── sleep window ───────────── */
export interface Night { bed: number; sol: number; waso: number; out: number }
/** All in minutes; bed and out count from 6 pm. */
export const asleep = (n: Night) => Math.max(0, n.out - n.bed - n.sol - n.waso);
export const inBed = (n: Night) => Math.max(1, n.out - n.bed);
export const efficiency = (sleep: number, bed: number) => (bed > 0 ? (sleep / bed) * 100 : 0);
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
export const r15 = (m: number) => Math.round(m / 15) * 15;
export interface Sleeper { who: string; old: boolean; nights: Night[]; need: number; base: number; firm: number }
const SWHO: [string, boolean][] = [['Priya, 49, bookkeeper', false], ['Walter, 71, retired', true], ['Dina, 33, new job', false], ['Joe, 56, plumber', false], ['Helen, 68, choir singer', true], ['Sana, 27, graduate student', false]];
export function sleeper(seed: number): Sleeper {
  const R = seeded(seed, 23), Z = normals(seed + 60); const [who, old] = SWHO[seed % SWHO.length]; const bed0 = 180 + Math.floor(R() * 8) * 15, out0 = 720 + Math.floor(R() * 5) * 15;
  const eff = 0.6 + R() * 0.14; const base = clamp((out0 - bed0) * eff, 290, 410);
  const nights = Array.from({ length: 14 }, () => {
    const bed = Math.round(bed0 + Z() * 18), out = Math.round(out0 + Z() * 20); const s = clamp(base + Z() * 38, 180, out - bed - 30); const lost = out - bed - s; const share = 0.3 + R() * 0.4;
    return { bed, sol: Math.round(lost * share), waso: Math.round(lost * (1 - share)), out };
  });
  return { who, old, nights, need: base + 55, base, firm: R() };
}
/** Smallest first window: the average sleep, not under 5 hours, to the nearest 15 minutes. */
export const firstWindow = (sleep: number) => Math.max(300, r15(sleep));
export type Move = 'widen' | 'keep' | 'cut';
export const windowRule = (eff: number, old: boolean): Move => (eff >= (old ? 85 : 90) ? 'widen' : eff >= (old ? 80 : 85) ? 'keep' : 'cut');
/** A week in a window of w minutes. What the body can hold together grows a little each week of solid sleep. */
export function windowWeek(w: number, week: number, s: Sleeper, seed: number) {
  const N = normals(seed * 3 + week); const can = s.base * (0.93 + 0.02 * Math.min(week, 5)) + (s.need - s.base) * Math.min(1, week / 7); const top = w * Math.min(0.955, 0.845 + s.firm * 0.07 + 0.03 * Math.min(week, 3));
  const got = clamp(Math.min(top, can - Math.max(0, w - can) * 0.12) + N() * 9, 150, w * 0.97); return { got: Math.round(got), eff: round(efficiency(got, w)) };
}

/* ───────────── two processes ───────────── */
export const TAU = { up: 18.2, down: 4.2 };
export const wakeS = (s0: number, h: number) => 1 - (1 - s0) * Math.exp(-Math.max(0, h) / TAU.up);
export const sleepS = (s0: number, h: number) => s0 * Math.exp(-Math.max(0, h) / TAU.down);
/** Clock gate for falling asleep, lowest near 4 am for a wake time of 6.5; it opens after about 10 pm. shift in hours, later positive. */
export const gate = (h: number, shift = 0) => 0.56 + 0.17 * Math.cos((2 * Math.PI * (h - 18.2 - shift)) / 24);
export interface DayOpt { wake: number; bed: number; nap: number; napAt: number; caf: number; cafAt: number; light: boolean; half?: number }
/** From waking (hour of day) to the moment sleep pressure passes the clock gate. */
export function dayCurve(o: DayOpt) {
  const shift = (o.light ? 1 : 0) + clamp((o.wake - 6.5) * 0.6, -1, 3); const pts: { h: number; s: number; felt: number; g: number; nap: boolean }[] = [];
  let s = 0.17; const dt = 0.1; let onset: number | null = null; const napEnd = o.napAt + o.nap / 60;
  for (let h = o.wake; h <= o.wake + 26; h += dt) {
    const nap = o.nap > 0 && h >= o.napAt && h < napEnd; s = nap ? sleepS(s, dt) : wakeS(s, dt);
    const c = caffeineAt([{ t: o.cafAt, mg: o.caf }], h, o.half ?? 5); const felt = s * (1 - 0.22 * Math.min(1, c / 250)); const g = gate(h, shift);
    pts.push({ h: round(h, 2), s, felt, g, nap });
    if (onset === null && h >= Math.max(o.bed, napEnd) && h > o.wake + 8 && felt > g + 0.05) onset = h;
    if (onset !== null && h > onset + 0.05) break;
  }
  return { pts, onset: onset ?? o.wake + 26, shift };
}

/* ───────────── caffeine ───────────── */
export interface Drink { t: number; mg: number }
/** Milligrams in the body at time t (hours). Absorbed over 45 minutes, then halved every `half` hours. */
export const caffeineAt = (ds: Drink[], t: number, half: number) => ds.reduce((a, d) => { const x = t - d.t; return x <= 0 ? a : a + d.mg * Math.min(1, x / 0.75) * Math.pow(0.5, x / Math.max(0.5, half)); }, 0);
export const DRINKS = [{ id: 'coffee', name: 'Coffee, 12 oz', mg: 180 }, { id: 'black', name: 'Black tea, 12 oz', mg: 71 }, { id: 'green', name: 'Green tea, 12 oz', mg: 37 }, { id: 'soda', name: 'Cola, 12 oz', mg: 50 }, { id: 'energy', name: 'Energy drink, 12 oz', mg: 145 }] as const;

export const TESTS: SelfTest[] = [
  ['GAD-7 of 12 is moderate (band 2)', gadBand(12), 2, 0],
  ['response: 16 to 6 is a fall of 62.5%', dropPct(16, 6), 62.5, 0.001],
  ['screen 100, 10% ill, 81/78: positives', screened(100, 0.1, 0.81, 0.78).tp + screened(100, 0.1, 0.81, 0.78).fp, 27.9, 0.001],
  ['efficiency: 6 h asleep in 9 h', efficiency(360, 540), 66.667, 0.001],
  ['first window from 5 h 50 min, nearest 15 min', firstWindow(350), 345, 0],
  ['first window never under 5 h', firstWindow(250), 300, 0],
  ['caffeine: 200 mg after 10 h, half-life 5 h', caffeineAt([{ t: 0, mg: 200 }], 10, 5), 50, 0.001],
  ['caffeine: 200 mg after 10 h, half-life 10 h', caffeineAt([{ t: 0, mg: 200 }], 10, 10), 100, 0.001],
  ['fear peaks at 8 minutes', fearAt(8, 9, null), 9, 0.001],
  ['CAMS, combined against placebo: number needed to treat', nnt(80.7, 23.7) ?? 0, 2, 0],
  ['relapse after stopping: one year', relapsed(0.364, 12) * 100, 36.4, 0.001],
  ['sleep pressure after 16 h awake from 0.17', wakeS(0.17, 16), 0.655, 0.002],
];
