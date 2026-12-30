import type { SelfTest } from './types';
import { rng } from '../skin';
import { clamp, normals } from '../longrun';

// The clinic as a system: panel, run chart, time, discharge, distance, carers, cost.
const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
const pickN = <T,>(R: () => number, list: T[], n: number): T[] => {
  const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
};

/* ── 1a. the panel ── */
export interface Person { id: number; a1c: number; weeks: number; rest: number; best: number; own: number; reach: number; lang: boolean; booked: boolean; tried: number }
export type Zone = 'both' | 'high' | 'mid' | 'late' | 'any';
export const ZONES: { v: Zone; l: string; hint: string }[] = [
  { v: 'both', l: 'Over 9% and not seen for 6 months', hint: 'High and lost: nobody will change their plan unless someone calls.' },
  { v: 'high', l: 'Over 9%, seen lately', hint: 'High but coming in: the visit has to change the plan, not only happen.' },
  { v: 'mid', l: '8 to 9%', hint: 'A small push now keeps many people out of the red corner.' },
  { v: 'late', l: 'Under 8%, not seen for 6 months', hint: 'At goal when last seen. Yearly eye, foot and kidney checks still go missing.' },
  { v: 'any', l: 'Anyone, down the alphabet', hint: 'Fair in form, blind to need.' },
];
export const zoneOf = (p: Person): Zone | 'ok' => (p.a1c > 9 ? (p.weeks >= 26 ? 'both' : 'high') : p.a1c >= 8 ? 'mid' : p.weeks >= 26 ? 'late' : 'ok');
export function makePanel(seed: number, n = 200): Person[] {
  const R = rng(seed + 11), N = normals(seed + 23);
  return Array.from({ length: n }, (_, id) => {
    const lang = R() < 0.25; const engaged = R();
    const best = clamp(6.9 + N() * 0.45, 5.9, 8.2); const gap = Math.max(0, (1 - engaged) * 3.6 + N() * 0.5) + (lang ? 0.35 : 0);
    const rest = clamp(best + gap, best, 12.6); const own = 0.012 + 0.07 * engaged * (lang ? 0.7 : 1);
    const weeks = Math.min(104, Math.floor(-Math.log(Math.max(0.02, R())) / own / 1.4));
    return { id, a1c: round(clamp(best + (rest - best) * (weeks > 20 ? 0.95 : 0.5 + R() * 0.4), 5.6, 12.8), 1), weeks, rest, best, own, reach: 0.25 + 0.35 * R(), lang, booked: false, tried: -9 };
  });
}
/** One week: booked and self-made visits happen, unseen people drift, then the calls go out. */
export function panelWeek(ps: Person[], o: { zone: Zone; calls: number; bridge: boolean; plan: boolean }, week: number, seed: number): Person[] {
  const R = rng(seed * 997 + week * 31 + 5);
  const draws = ps.map(() => [R(), R(), R()]);
  const next = ps.map((p, i) => {
    const seen = p.booked || draws[i][0] < p.own;
    if (seen) {
      const pull = o.plan ? 0.17 : 0.1; const a1c = p.a1c > 7.5 ? p.a1c + (p.best - p.a1c) * pull : p.a1c;
      return { ...p, a1c, weeks: 0, booked: false };
    }
    const drift = p.weeks + 1 > 13 ? 0.016 : 0; return { ...p, a1c: p.a1c + (p.rest - p.a1c) * drift, weeks: Math.min(130, p.weeks + 1), booked: false };
  });
  const rank = (p: Person) => (o.zone === 'any' ? ((p.id * 61 + week * o.calls) % ps.length) : (zoneOf(p) === o.zone ? 0 : zoneOf(p) === 'ok' ? 2000 : 1000) - p.weeks);
  const ready = next.filter((p) => week - p.tried >= 6 && p.weeks > 4).sort((a, b) => rank(a) - rank(b) || a.id - b.id).slice(0, Math.max(0, Math.round(o.calls)));
  for (const p of ready) {
    const chance = p.lang ? (o.bridge ? p.reach : p.reach * 0.35) : p.reach + (o.bridge ? 0.05 : 0);
    next[p.id] = { ...p, tried: week, booked: draws[p.id][1] < chance };
  }
  return next;
}
export const panelStats = (ps: Person[]) => {
  const pc = (xs: Person[], f: (p: Person) => boolean) => (xs.length ? (100 * xs.filter(f).length) / xs.length : 0);
  const a = ps.filter((p) => p.lang), b = ps.filter((p) => !p.lang);
  return { under8: pc(ps, (p) => p.a1c < 8), over9: pc(ps, (p) => p.a1c > 9), late: pc(ps, (p) => p.weeks >= 26), mean: ps.reduce((s, p) => s + p.a1c, 0) / Math.max(1, ps.length), langUnder8: pc(a, (p) => p.a1c < 8), restUnder8: pc(b, (p) => p.a1c < 8) };
};

/* ── 1b. run chart ── */
export const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
/** Longest run on one side of the median; points on the median are skipped. Returns length and the indexes. */
export function longestRun(v: number[], med: number) {
  let best: number[] = [], cur: number[] = [], side = 0;
  v.forEach((x, i) => { if (x === med) return; const s = x > med ? 1 : -1; cur = s === side ? [...cur, i] : [i]; side = s; if (cur.length > best.length) best = cur; });
  return best;
}
/** Longest run of points all going up or all going down; equal neighbors count once. */
export function longestTrend(v: number[]) {
  let best: number[] = [], cur: number[] = v.length ? [0] : [], dir = 0;
  for (let i = 1; i < v.length; i++) { const d = Math.sign(v[i] - v[i - 1]); if (!d) continue; cur = d === dir ? [...cur, i] : [i - 1, i]; dir = d; if (cur.length > best.length) best = cur; }
  return best;
}
/** Length-dependent shift limit: a run must be LONGER than this. */
export const shiftLimit = (useful: number) => (useful > 1 ? Math.round(Math.log2(useful) + 3) : 99);
export type Signal = 'shift' | 'trend' | 'point' | 'noise';
export function readChart(v: number[], base = 12) {
  const med = median(v.slice(0, base)); const run = longestRun(v, med), trend = longestTrend(v);
  const mad = median(v.map((x) => Math.abs(x - med))) || 1; const far = v.findIndex((x) => Math.abs(x - med) > 7 * mad && Math.abs(x - med) > 15);
  const signal: Signal = far >= 0 ? 'point' : run.length >= 6 ? 'shift' : trend.length >= 5 ? 'trend' : 'noise';
  const useful = v.filter((x) => x !== med).length;
  return { med, run, trend, far, signal, useful, limit: shiftLimit(useful), strict: run.length > shiftLimit(useful) };
}
const AIMS = [
  { what: 'A1c checked in the last 6 months, % of the diabetes registry', change: 'a monthly list and outreach calls', up: true },
  { what: 'Blood pressure repeated when the first was high, %', change: 'a second cuff reading by the medical assistant', up: true },
  { what: 'Asthma action plan in the chart, % of children', change: 'plans filled in at the huddle', up: true },
  { what: 'Phone call within 2 business days of discharge, %', change: 'a daily discharge list to one named nurse', up: true },
  { what: 'Depression score repeated by week 8, %', change: 'a care manager owns the list', up: true },
  { what: 'Follow-up within 30 days of a new ADHD medicine, %', change: 'the visit is booked before the family leaves', up: true },
];
export function chartOf(seed: number) {
  const R = rng(seed + 401); const kind: Signal = (['shift', 'noise', 'trend', 'noise', 'point', 'shift'] as Signal[])[Math.floor(R() * 6)]; const aim = AIMS[Math.floor(R() * AIMS.length)];
  for (let k = 0; k < 400; k++) {
    const N = normals(seed * 131 + k), Q = rng(seed * 77 + k); const base = 38 + Math.floor(Q() * 14); const at = 13 + Math.floor(Q() * 7);
    const v = Array.from({ length: 24 }, (_, i) => {
      const lift = kind === 'shift' && i >= 12 ? 13 : kind === 'trend' && i >= at - 1 && i < at + 5 ? (i - at + 2) * 4 : 0;
      const jump = kind === 'point' && i === at ? 34 : 0; return Math.round(clamp(base + lift + jump + N() * (kind === 'trend' ? 3.4 : 5), 2, 98));
    });
    if (readChart(v).signal === kind) return { v, kind, aim };
  }
  const v = Array.from({ length: 24 }, (_, i) => (i % 2 ? 47 : 43)); return { v, kind: 'noise' as Signal, aim };
}

/* ── 1c. hours in a day (Porter 2022, 2,500 adults) ── */
export const WORK = [
  { k: 'prev', l: 'Prevention', alone: 14.1, team: 2.0, who: 'Medical assistant and nurse with standing orders: vaccines, screening, counseling', hue: 150 },
  { k: 'chron', l: 'Long-term conditions', alone: 7.2, team: 3.6, who: 'Pharmacist and nurse: drug steps by protocol, teaching, monitoring', hue: 212 },
  { k: 'acute', l: 'New problems', alone: 2.2, team: 1.1, who: 'Triage nurse and other clinicians: simple problems by protocol', hue: 350 },
  { k: 'desk', l: 'Records and inbox', alone: 3.2, team: 2.6, who: 'Shared inbox, refills by protocol, documentation help', hue: 38 },
];
export const hoursOf = (size: number, on: boolean[]) => WORK.map((w, i) => ((on[i] ? w.team : w.alone) * size) / 2500);
export const panelFor = (hours: number, on: boolean[]) => { const per = hoursOf(1, on).reduce((a, b) => a + b, 0); return per > 0 ? Math.floor(hours / per) : 0; };

/* ── 2a. three lists ── */
export type Slip = 'missing' | 'double' | 'left' | 'dose' | 'stop' | 'hold';
export const SLIPS: Record<Slip, string> = {
  missing: 'Left off with no reason', double: 'The same drug or class twice', left: 'A hospital drug nobody stopped', dose: 'Changed or restarted by mistake', stop: 'No stop date', hold: 'Paused, never restarted',
};
export interface MedRow { id: string; drug: string; why: string; home: string; ward: string; out: string; slip?: Slip; say: string }
interface Chart { who: string; child: boolean; rows: MedRow[] }
const m = (id: string, drug: string, why: string, home: string, ward: string, out: string, say: string, slip?: Slip): MedRow => ({ id, drug, why, home, ward, out, say, ...(slip ? { slip } : {}) });
const PAPER: { who: string; child: boolean; fine: MedRow[]; bad: MedRow[] }[] = [
  { who: 'Rosa, 71, home after heart failure', child: false, fine: [
    m('fur', 'Furosemide', 'water', '40 mg once a day', 'IV, then 40 mg twice a day', '40 mg twice a day. Raised: weight up 9 lb', 'A real change with its reason written down. The next clinician can act on it.'),
    m('spi', 'Spironolactone', 'heart', '25 mg once a day', '25 mg once a day', '25 mg once a day', 'Same on all three lists.'),
    m('ibu', 'Ibuprofen, over the counter', 'knees', '400 mg most days', 'Stopped', 'STOP. It holds salt and hurts the kidney', 'Stopped on purpose, in plain words. Asking about shop-bought drugs is what found it.'),
    m('ato', 'Atorvastatin', 'arteries', '40 mg at night', '40 mg at night', '40 mg at night', 'Same on all three lists.')],
  bad: [
    m('met', 'Metoprolol succinate', 'heart', '100 mg once a day', '100 mg once a day', '100 mg once a day AND Toprol XL 100 mg once a day', 'Toprol XL is the brand of metoprolol succinate. She would take 200 mg.', 'double'),
    m('mfm', 'Metformin', 'sugar', '1,000 mg twice a day', 'Held for a contrast scan', 'Not mentioned', 'A held drug needs a restart date or a reason to stay off. Silence means her sugar climbs for weeks.', 'hold'),
    m('pan', 'Pantoprazole', 'none given', 'Not taken', 'Started on admission', '40 mg once a day, 11 refills', 'Started for the hospital stay and carried home with no reason. Stop it or write why.', 'left'),
    m('api', 'Apixaban', 'irregular heartbeat, stroke prevention', '5 mg twice a day', '5 mg twice a day', 'Not on the list', 'The drug that prevents a stroke is gone, with no note. Call today.', 'missing')] },
  { who: 'Marcus, 58, home after a COPD attack', child: false, fine: [
    m('tio', 'Tiotropium and olodaterol inhaler', 'lungs', '2 puffs once a day', 'Nebulizer instead', '2 puffs once a day', 'The nebulizer was a stand-in. The home inhaler came back.'),
    m('aml', 'Amlodipine', 'blood pressure', '5 mg once a day', '5 mg once a day', '5 mg once a day', 'Same on all three lists.'),
    m('azi', 'Azithromycin', 'chest infection', 'Not taken', 'Started', '1 tablet a day, 2 more days, then stop', 'A new short course with an end.'),
    m('nic', 'Nicotine patch', 'smoking', 'Not taken', '21 mg patch', '21 mg patch, step-down plan attached', 'Started on purpose and meant to go on at home.')],
  bad: [
    m('pre', 'Prednisone', 'attack', 'Not taken', '40 mg once a day, day 3', '40 mg once a day, 30 tablets', 'A burst needs a last day on the label. Without one it becomes a month of steroid.', 'stop'),
    m('alb', 'Albuterol inhaler', 'relief', 'As needed', 'Nebulizer every 4 hours', 'Not on the list', 'His rescue drug fell off the list with the nebulizer order.', 'missing'),
    m('zol', 'Zolpidem', 'none given', 'Not taken', 'For one bad night', '10 mg at night, 30 tablets', 'A one-night ward order went home. It raises falls and confusion, and slows breathing in lung disease.', 'left'),
    m('lis', 'Lisinopril', 'blood pressure', '20 mg once a day', '20 mg once a day', '20 mg once a day AND enalapril 10 mg twice a day', 'The hospital swapped to its own ACE inhibitor and both went home.', 'double')] },
  { who: 'Amira, 6, home after a seizure cluster', child: true, fine: [
    m('dia', 'Rescue medicine for long seizures', 'seizure over 5 minutes', 'At home and at school', 'Not needed', 'Same as before, new school form signed', 'Unchanged, and the school copy was not forgotten.'),
    m('vit', 'Vitamin D', 'bones', '1 dropper a day', 'Not given', '1 dropper a day', 'Skipped in hospital, back at home.'),
    m('pol', 'Polyethylene glycol', 'constipation', 'Half a cap a day', 'Half a cap a day', 'Half a cap a day', 'Same on all three lists.')],
  bad: [
    m('lev', 'Levetiracetam liquid, 100 mg per mL', 'seizures', '2 mL twice a day', '3 mL twice a day', '3 teaspoons twice a day', '3 teaspoons is 15 mL, five times the dose. Liquids go in mL, with an oral syringe marked to the line.', 'dose'),
    m('clo', 'Clobazam', 'seizures', 'At night', 'At night', 'Not on the list', 'A seizure drug that stops overnight can bring the next cluster.', 'missing'),
    m('amo', 'Amoxicillin liquid', 'ear infection', 'Not taken', 'Started, day 2', 'Twice a day', 'How many days? A course needs its last day in writing.', 'stop'),
    m('omp', 'Omeprazole', 'none given', 'Not taken', 'Started in intensive care', 'Once a day, with refills', 'Stomach protection from intensive care with no reason to go on.', 'left')] },
  { who: 'Diego, 11, home after an asthma attack', child: true, fine: [
    m('dex', 'Dexamethasone', 'attack', 'Not taken', 'One dose given', 'Finished. No more doses', 'The course is done and the list says so.'),
    m('cet', 'Cetirizine', 'hay fever', 'Once a day', 'Once a day', 'Once a day', 'Same on all three lists.'),
    m('spa', 'Spacer', 'with the inhaler', 'One at home', 'One used', 'Two: home and school', 'A device counts as treatment. Two places, two spacers.')],
  bad: [
    m('bud', 'Budesonide and formoterol inhaler', 'control and relief', '1 puff twice a day and as needed', 'Not given: not stocked', 'Not on the list', 'The ward did not stock it, so the printout dropped it. He goes home on relief alone, the setting for the next attack.', 'missing'),
    m('flu', 'Fluticasone inhaler', 'control', 'Replaced last year', 'Given instead of the home inhaler', 'Twice a day, plus the old combination inhaler', 'A ward stand-in now sits on top of the home controller: two steroid inhalers.', 'double'),
    m('mon', 'Montelukast', 'asthma', 'Once a day', 'Paused: new nightmares', 'Once a day', 'It was paused for a side effect, and the discharge list restarted it without a word. The note about sleep and mood was lost.', 'dose'),
    m('ome', 'Famotidine', 'none given', 'Not taken', 'Given with the steroid', 'Twice a day, 5 refills', 'Added beside the steroid and never stopped.', 'left')] },
];
/** Two or three slips plus rows that are fine, shuffled. */
export function medChart(seed: number): Chart {
  const R = rng(seed + 900); const p = PAPER[Math.abs(Math.floor(seed)) % PAPER.length]; const k = 2 + (R() < 0.55 ? 1 : 0);
  return { who: p.who, child: p.child, rows: pickN(R, [...pickN(R, p.bad, k), ...pickN(R, p.fine, 3)], 9) };
}

/* ── 2b. LACE ── */
export const LOS = [0, 1, 2, 3, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 7];
export const losPts = (d: number) => LOS[clamp(Math.floor(d), 0, 14)];
export const CHARLSON = [
  { k: 'mi', l: 'Past heart attack', p: 1 }, { k: 'dm', l: 'Diabetes, no organ damage', p: 1 }, { k: 'cva', l: 'Stroke or TIA', p: 1 }, { k: 'pvd', l: 'Artery disease in the legs', p: 1 },
  { k: 'chf', l: 'Heart failure', p: 2 }, { k: 'copd', l: 'COPD', p: 2 }, { k: 'ca', l: 'Cancer, not spread', p: 2 }, { k: 'dem', l: 'Dementia', p: 3 }, { k: 'ctd', l: 'Connective tissue disease', p: 3 }, { k: 'liv', l: 'Severe liver disease', p: 4 }, { k: 'met', l: 'Cancer that has spread', p: 6 },
];
export const RISK = [2.0, 2.5, 3.0, 3.5, 4.3, 5.1, 6.1, 7.3, 8.7, 10.3, 12.2, 14.4, 17.0, 19.8, 23.0, 26.6, 30.4, 34.6, 39.1, 43.7];
export function lace(days: number, acute: boolean, ids: string[], ed: number) {
  const raw = CHARLSON.filter((c) => ids.includes(c.k)).reduce((a, c) => a + c.p, 0);
  const L = losPts(days), A = acute ? 3 : 0, C = raw >= 4 ? 5 : raw, E = clamp(Math.floor(ed), 0, 4); const total = L + A + C + E;
  return { L, A, C, E, raw, total, risk: RISK[clamp(total, 0, 19)] };
}

/* ── 2c. the first month ── */
export type Prep = 'call' | 'visit' | 'owner' | 'hand' | 'ride' | 'teach' | 'gear' | 'carer';
export const PREPS: { k: Prep; l: string; note: string }[] = [
  { k: 'call', l: 'Nurse call within 2 business days', note: 'Asks about symptoms, drugs in hand and the plan.' },
  { k: 'visit', l: 'Visit within 7 days, booked before leaving', note: 'Exam, labs and drug steps.' },
  { k: 'owner', l: 'A named owner for tests still pending', note: 'Name, number and date in the letter.' },
  { k: 'hand', l: 'Medicines in hand at the door', note: 'Filled, paid and compared with home.' },
  { k: 'ride', l: 'Ride booked', note: 'Or the visit goes to the home.' },
  { k: 'teach', l: 'Teach-back with an interpreter', note: 'Three warning signs in their own words.' },
  { k: 'gear', l: 'Equipment there before the patient', note: 'Oxygen, feeding supplies, scale, walker.' },
  { k: 'carer', l: 'The carer is trained and on the call', note: 'The person who will do the work.' },
];
interface Trap { k: string; day: number; what: string; clue: string; save: Prep[]; good: string; bad: string }
const TRAPS: Trap[] = [
  { k: 'cx', day: 4, what: 'The last blood culture turns positive', clue: 'one blood culture still pending', save: ['owner'], good: 'The named doctor sees it the same day and calls.', bad: 'The result goes to a ward doctor who has rotated off. Nobody calls.' },
  { k: 'rx', day: 1, what: 'The new medicine needs approval by the insurer', clue: 'one new costly medicine', save: ['hand', 'call'], good: 'Found before the first dose was missed.', bad: 'The pharmacy says come back Monday. Six doses are missed.' },
  { k: 'ride', day: 7, what: 'The follow-up visit is 18 miles away', clue: 'no car', save: ['ride'], good: 'The ride comes. The visit happens.', bad: 'No-show. The chart says "did not attend"; the reason is a bus that does not run.' },
  { k: 'flag', day: 5, what: 'The warning sign appears', clue: 'the family speaks Spanish at home, papers in English', save: ['teach'], good: 'They know this one and call that morning.', bad: 'They read it as normal recovery and wait four days.' },
  { k: 'gear', day: 0, what: 'First night at home', clue: 'needs equipment at home', save: ['gear'], good: 'It stands beside the bed, tested.', bad: 'The delivery slot is tomorrow. They go back to the emergency room at 2 a.m.' },
  { k: 'lab', day: 9, what: 'Potassium and creatinine need a check', clue: 'a dose raised on the last day', save: ['visit'], good: 'Drawn at the visit, dose adjusted.', bad: 'Nobody ordered it. The number is found three weeks later.' },
  { k: 'care', day: 3, what: 'The daily task at home goes wrong', clue: 'someone else at home will do the daily care', save: ['carer'], good: 'The carer did it twice under a nurse\'s eyes. It goes well.', bad: 'Only the patient was taught. The carer guesses.' },
  { k: 'two', day: 2, what: 'Old and new bottles stand side by side', clue: 'ten bottles in the kitchen', save: ['call', 'hand'], good: 'The nurse goes through the bottles by name. One goes in the bin.', bad: 'Both are taken for two weeks.' },
];
const HOMES = ['Leila, 4 months, home from intensive care with a feeding tube', 'Walter, 82, home after pneumonia, lives with his daughter', 'Nadia, 16, home after a sickle cell pain crisis', 'June, 67, home after a heart failure stay', 'Theo, 9, home after a ruptured appendix', 'Ines, 54, home after a new diabetes diagnosis and a foot infection'];
export function firstMonth(seed: number) { const R = rng(seed + 55); return { who: HOMES[Math.floor(R() * HOMES.length)], traps: pickN(R, TRAPS, 4).sort((a, b) => a.day - b.day) }; }
export function runMonth(traps: Trap[], preps: Prep[]) { const seen = traps.map((t) => ({ ...t, ok: t.save.some((s) => preps.includes(s)) })); const miss = seen.filter((t) => !t.ok); return { seen, missed: miss.length, back: miss.length >= 2 }; }
/** Fewest preparations that catch every trap. */
export function bestPreps(traps: Trap[]): Prep[] { const out: Prep[] = []; let left = [...traps]; while (left.length) { const top = PREPS.map((p) => ({ k: p.k, n: left.filter((t) => t.save.includes(p.k)).length })).sort((a, b) => b.n - a.n)[0]; if (!top.n) break; out.push(top.k); left = left.filter((t) => !t.save.includes(top.k)); } return out; }

/* ── 3a. which channel ── */
export type Need = 'hist' | 'look' | 'home' | 'touch' | 'listen' | 'lab' | 'now';
export const NEEDS: { k: Need; l: string }[] = [{ k: 'hist', l: 'Talk it over' }, { k: 'look', l: 'See the person' }, { k: 'home', l: 'See the home' }, { k: 'touch', l: 'Feel or press' }, { k: 'listen', l: 'Listen, look in ears' }, { k: 'lab', l: 'Lab, ECG, vaccine' }, { k: 'now', l: 'Treat within minutes' }];
export type Channel = 'msg' | 'video' | 'clinic' | 'er';
export const CHANNELS: { k: Channel; l: string; can: Need[] }[] = [{ k: 'msg', l: 'Message', can: [] }, { k: 'video', l: 'Video or phone', can: ['hist', 'look', 'home'] }, { k: 'clinic', l: 'Clinic', can: ['hist', 'look', 'touch', 'listen', 'lab'] }, { k: 'er', l: 'Emergency', can: ['hist', 'look', 'touch', 'listen', 'lab', 'now'] }];
export const channelFor = (needs: Need[]): Channel => (needs.includes('now') ? 'er' : needs.some((n) => n === 'touch' || n === 'listen' || n === 'lab') ? 'clinic' : needs.length ? 'video' : 'msg');
interface Ask { text: string; needs: Need[]; why: string }
const ASKS: Ask[] = [
  { text: 'A mother asks for a second copy of the school inhaler form.', needs: [], why: 'Nothing to examine or decide. A message answered the same day.' },
  { text: 'A man, 60, sends 12 home blood pressures. All are at his goal. He feels well.', needs: [], why: 'Numbers, no symptoms, no change. A short written answer with the next date.' },
  { text: 'A woman, 44, asks if she can take her thyroid pill at night instead.', needs: [], why: 'One simple question with one answer. No visit.' },
  { text: 'A girl, 9, on the same ADHD medicine for a year. Grades fine. Height, weight and blood pressure were taken at school last week.', needs: ['hist', 'look'], why: 'The measuring is done. The rest is talk with the child on screen. A yearly visit in person still stands.' },
  { text: 'A teenager, 15, week 4 of treatment for depression. Sleeping better, no thoughts of death at the last visit.', needs: ['hist', 'look'], why: 'Mostly conversation. Check the address, a call-back number and privacy first: is a parent in the room?' },
  { text: 'A man, 72, falls twice at home. He gets up well. The physical therapist wants to see the stairs and rugs.', needs: ['home', 'hist'], why: 'Video sees what the clinic never does: rugs, lamps, the bathtub. The exam for the cause is a second step.' },
  { text: 'A woman, 58, on a new insulin dose. Her sensor data are shared online. Two lows last week.', needs: ['hist', 'look'], why: 'The trace is already on the screen. Lows need a talk today or tomorrow, not in 3 weeks.' },
  { text: 'A boy, 5, stable asthma check. His father films the inhaler and spacer in use.', needs: ['look', 'hist'], why: 'Technique and symptom control can be checked on video. Lung function needs a visit by plan.' },
  { text: 'A man, 66, with heart failure: up 4 lb in a week, ankles tight, sleeps flat, talks easily.', needs: ['touch', 'listen', 'lab'], why: 'Weight and ankles need hands, a chest exam, potassium and creatinine. Within a day or two.' },
  { text: 'A girl, 3, ear pain and fever of 102 for two days, drinking well.', needs: ['listen'], why: 'An eardrum cannot be judged by phone. Same-day clinic.' },
  { text: 'A woman, 50, with diabetes sends a photo of a sore under her big toe. No fever, no spreading redness.', needs: ['touch', 'lab'], why: 'Pulses, feeling, depth and a probe need hands. This week, sooner if it spreads.' },
  { text: 'A boy, 12, due for vaccines and his yearly growth check.', needs: ['lab', 'touch'], why: 'Vaccines, height, weight, spine and puberty checks cannot be done by video.' },
  { text: 'A man, 45, new belly pain in the lower right side since last night, walking bent over.', needs: ['touch', 'now'], why: 'A belly that hurts to walk may need surgery today. Not a video visit, not a slot tomorrow.' },
  { text: 'A woman, 70, booked for a video visit about her knee. On screen her mouth droops and her speech slurs.', needs: ['now'], why: 'Stay on the call, dial 911 for the address she is at now, and note the time she was last well.' },
  { text: 'A child, 7, with asthma: speaks single words on the phone, reliever given twice without effect.', needs: ['now', 'listen'], why: '911. Keep the line open and follow the action plan while help comes.' },
  { text: 'A man, 34, writes at 11 p.m. through the portal: "I do not want to be alive any more."', needs: ['now'], why: 'Call him at once, ask directly, stay on the line and bring in 988 or 911 with his address. This is why the portal needs a line on who reads it, and when.' },
];
export const askOf = (seed: number) => { const R = rng(Math.floor(seed / ASKS.length) + 71); const order = pickN(R, ASKS.map((_, i) => i), ASKS.length); const a = ASKS[order[Math.abs(seed) % ASKS.length]]; return { ...a, right: channelFor(a.needs) }; };

/* ── 3b. alarm limits: 100 people with heart failure weigh at home for 60 days ── */
export const DAYS = 60;
export interface Scale { id: number; w: number[]; event: number }
export function weighers(seed: number, noise = 1.6): Scale[] {
  const R = rng(seed + 300);
  return Array.from({ length: 100 }, (_, id) => {
    const N = normals(seed * 211 + id); const sick = id % 10 === 3; const event = sick ? 16 + Math.floor(R() * 40) : -1; const rise = 5 + R() * 5; const slow = R() < 0.3 ? 14 : 7;
    let wander = 0;
    return { id, event, w: Array.from({ length: DAYS }, (_, d) => { wander = wander * 0.85 + N() * 0.45; const up = event >= 0 && d > event - slow && d <= event ? (rise * (d - event + slow)) / slow : event >= 0 && d > event ? Math.max(0, rise * (1 - (d - event) / 4)) : 0; return round(wander + up + N() * noise * 0.6, 1); }) };
  });
}
/** Alerts when today is at least `limit` lb above the value `back` days ago; confirm = the next morning must agree. */
export function alarms(ps: Scale[], limit: number, back: number, confirm: boolean) {
  const marks: { id: number; d: number; real: boolean }[] = []; const caught = new Set<number>();
  for (const p of ps) for (let d = back + 1; d < DAYS; d++) {
    if (p.event >= 0 && d > p.event && d <= p.event + 6) continue;
    const hit = (k: number) => p.w[k] - p.w[Math.max(0, k - back)] >= limit;
    if (!hit(d) || (confirm && !hit(d - 1))) continue;
    const real = p.event >= 0 && d <= p.event && d > p.event - 12; marks.push({ id: p.id, d, real }); if (real && d < p.event) caught.add(p.id);
  }
  const events = ps.filter((p) => p.event >= 0).length; const real = marks.filter((x) => x.real).length;
  return { marks, perDay: marks.length / DAYS, caught: caught.size, events, ppv: marks.length ? (100 * real) / marks.length : 0 };
}

/* ── 3c. who is left out (Lam 2020, age 65 and over, 2018) ── */
export const GROUPS = [
  { k: 'all', l: 'All, 65 and over', n: 38 }, { k: 'a65', l: '65 to 74', n: 25 }, { k: 'a85', l: '85 and over', n: 72 }, { k: 'w', l: 'White', n: 32 }, { k: 'b', l: 'Black', n: 60 }, { k: 'h', l: 'Hispanic', n: 71 },
  { k: 'ed', l: 'No high school diploma', n: 74 }, { k: 'inc', l: 'Lowest fifth of income', n: 67 }, { k: 'ill', l: 'Poor health', n: 77 },
];
/** Left out of 100 older adults for each offer; the four measured values of the study. */
export const leftOut = (o: { phone: boolean; helper: boolean; door: boolean }) => (o.door ? 0 : o.phone ? (o.helper ? 16 : 20) : o.helper ? 32 : 38);

/* ── 4a. the 168-hour week ── */
export type Slot = 'sleep' | 'care' | 'night' | 'job' | 'kids' | 'own';
export type Help = 'day' | 'sib' | 'respite' | 'simple' | 'leave' | 'night';
export const HELPS: { k: Help; l: string; note: string }[] = [
  { k: 'day', l: 'Day program, 2 days', note: 'Adult day center, or medical day care and school for a child' }, { k: 'sib', l: 'A relative takes 2 evenings', note: 'Fixed days, a fixed task' }, { k: 'respite', l: 'Respite, 4 hours on Saturday', note: 'In the home or outside it' },
  { k: 'simple', l: 'Simpler treatment plan', note: 'Fewer dose times, fewer trips: ask the clinic' }, { k: 'leave', l: 'Job-protected leave, 1 day a week', note: 'FMLA can be split. It is unpaid' }, { k: 'night', l: 'Night help or monitor', note: 'Fewer times up at night' },
];
const WEEKS = [
  { who: 'Denise, 53, works full time and looks after her father with dementia', job: 40, am: 2, eve: 4, day: 0, nights: 3, kids: false }, { who: 'Omar, 35, father of a girl, 4, with a tracheostomy', job: 40, am: 2, eve: 4, day: 0, nights: 5, kids: true },
  { who: 'Ruth, 76, looks after her husband after a stroke', job: 0, am: 4, eve: 5, day: 4, nights: 4, kids: false }, { who: 'Keisha, 17, in school, helps her mother with multiple sclerosis', job: 35, am: 1, eve: 4, day: 0, nights: 1, kids: false },
  { who: 'Lan, 41, two children, her mother has heart failure and diabetes', job: 40, am: 1, eve: 3, day: 0, nights: 2, kids: true },
];
export function carerWeek(seed: number, helps: Help[]) {
  const c = WEEKS[Math.abs(seed) % WEEKS.length]; const R = rng(seed + 61); const on = (h: Help) => helps.includes(h);
  const am = Math.max(1, c.am - (on('simple') ? 1 : 0)); const eve = Math.max(1, c.eve + (R() < 0.4 ? 1 : 0) - (on('simple') ? 1 : 0)); const badNights = pickN(R, [0, 1, 2, 3, 4, 5, 6], c.nights);
  const grid: Slot[][] = Array.from({ length: 7 }, (_, d) => {
    const work = c.job > 0 && d < 5; const off = work && on('leave') && d === 2; const bad = badNights.includes(d) && !(on('night') && badNights.indexOf(d) > 0);
    return Array.from({ length: 24 }, (_, h): Slot => {
      if (h < 6) return bad && (h === 2 || h === 3) ? 'night' : 'sleep';
      if (h < 6 + am) return 'care';
      if (work && !off && h >= 9 && h < 9 + c.job / 5) return 'job';
      if (!work && c.day > 0 && h >= 11 && h < 11 + c.day) return on('day') && (d === 1 || d === 3) ? 'own' : on('respite') && d === 5 ? 'own' : 'care';
      if (!work && c.day === 0 && h >= 10 && h < 16) return (on('respite') && d === 5 && h >= 12) || (off && h >= 13) ? 'own' : h < 14 || !c.kids ? (h < 14 ? 'care' : 'own') : 'kids';
      if (h >= 22) return h === 23 ? 'sleep' : bad ? 'care' : 'own';
      if (h >= 22 - eve && h < 22) { if (on('sib') && (d === 1 || d === 3)) return 'own'; if (on('day') && c.job > 0 && (d === 1 || d === 3) && h < 19) return 'own'; return 'care'; }
      return c.kids && h >= 16 ? 'kids' : 'own';
    });
  });
  const count = (s: Slot) => grid.flat().filter((x) => x === s).length; const care = count('care') + count('night'), sleep = count('sleep'), own = count('own'), broken = grid.filter((g) => g.includes('night')).length;
  const strain = Math.round(clamp(care * 0.5 + broken * 5 + Math.max(0, 49 - sleep) * 1.2 + Math.max(0, 35 - own) * 0.6 + (c.job ? 6 : 0) - 8, 0, 100));
  return { who: c.who, teen: c.who.startsWith('Keisha'), grid, care, sleep, own, broken, job: count('job'), kids: count('kids'), strain };
}

/* ── 4b. what a year of medicines costs ── */
export type Cover = 'd26' | 'd27' | 'high' | 'none';
export const COVERS: Record<Cover, { l: string; ded: number; share: number; cap: number | null; ins: number | null }> = {
  d26: { l: 'Medicare Part D, 2026', ded: 615, share: 0.25, cap: 2100, ins: 35 }, d27: { l: 'Medicare Part D, 2027', ded: 700, share: 0.25, cap: 2400, ins: 35 },
  high: { l: 'High-deductible job plan', ded: 3000, share: 0.2, cap: 6000, ins: null }, none: { l: 'No insurance', ded: 0, share: 1, cap: null, ins: null },
};
/** What the person pays each month for `list` dollars of drugs plus insulins under a monthly cap. */
export function yearCost(c: Cover, months: number[], insulins = 0, insulinList = 0) {
  const p = COVERS[c]; let used = 0, paid = 0;
  return months.map((list) => {
    const cost = Math.max(0, list) + (p.ins === null ? insulins * insulinList : 0); let pay = 0;
    const inDed = Math.min(cost, Math.max(0, p.ded - used)); pay += inDed + (cost - inDed) * p.share; used += cost;
    if (p.ins !== null) pay += insulins * p.ins;
    if (p.cap !== null) pay = Math.min(pay, Math.max(0, p.cap - paid));
    paid += pay; return round(pay, 2);
  });
}
/** Medicare Prescription Payment Plan bills when joined in January. */
export function spread(oop: number[], cap: number) {
  let bal = 0; return oop.map((c, i) => { const left = 12 - i; bal += c; const bill = i === 0 ? Math.min(bal, cap / 12) : bal / left; const b = round(bill, 2); bal = Math.max(0, bal - b); return b; });
}
export interface Rx { id: string; name: string; use: string; insulin?: boolean; opts: { l: string; list: number; safe: boolean; say: string }[] }
const r = (id: string, name: string, use: string, opts: [string, number, boolean, string][], insulin = false): Rx => ({ id, name, use, ...(insulin ? { insulin } : {}), opts: opts.map(([l, list, safe, say]) => ({ l, list, safe, say })) });
const RXS: Rx[] = [
  r('sta', 'Lipitor', 'cholesterol', [['Brand, as written', 400, true, 'Same molecule as the generic at many times the price.'], ['Generic atorvastatin, 90 days', 6, true, 'Same drug. The prescriber or pharmacist can switch it today.'], ['Stop it, he feels fine', 0, false, 'Feeling fine is what a statin is for. Cost cuts hit exactly these silent drugs.']]),
  r('inh', 'Combination inhaler for asthma', 'asthma', [['Brand, as written', 390, true, 'Fine drug, high share before the deductible is met.'], ['Generic of the same two drugs, on the list', 95, true, 'Same drugs. Check the device: show it once and watch once.'], ['Only the rescue inhaler', 35, false, 'Relief alone leaves the airway inflamed. Attacks rise.']]),
  r('ins', 'Long-acting insulin', 'diabetes', [['As written, 1 a month', 300, true, 'Medicare: 35 dollars a month for each insulin, no deductible.'], ['Lower-price version of the same insulin', 90, true, 'The same insulin or an interchangeable one. Ask the pharmacist which version the plan lists.'], ['Use half to make it last', 150, false, 'Rationed insulin ends in high sugar and, in type 1, in ketoacidosis.']], true),
  r('ant', 'Blood thinner for an irregular heartbeat', 'stroke prevention', [['Brand, as written', 560, true, 'Needed. Look for the plan\'s negotiated price and help programs.'], ['Listed alternative, agreed with the prescriber', 380, true, 'A switch for price needs the prescriber: kidney function, dose and other drugs.'], ['Every second day', 280, false, 'Half the doses is not half the protection: the drug is gone for a day at a time.']]),
  r('hbp', 'Two separate blood pressure pills', 'blood pressure', [['Two brands, as written', 210, true, 'Two copays for a job one pill can do.'], ['One generic pill with both, 90 days', 12, true, 'One copay, one pill a day.'], ['Split days between the two', 105, false, 'Each day leaves half the plan out.']]),
  r('dep', 'Antidepressant', 'depression', [['Brand, as written', 330, true, 'The generic has been on the market for years.'], ['Generic, 90 days', 10, true, 'Same drug.'], ['Stop until payday', 0, false, 'Gaps bring discontinuation symptoms and relapse.']]),
  r('gel', 'Omeprazole on prescription', 'heartburn, now gone', [['Keep it, as written', 60, true, 'Safe for most, but is it still needed?'], ['Ask: can this stop?', 0, true, 'The cheapest drug is the one no longer needed. Step down with the prescriber, not alone.'], ['Double it instead of a visit', 120, false, 'More drug for a symptom nobody has looked at.']]),
];
const BUYERS: { who: string; cover: Cover; must: string[] }[] = [
  { who: 'Harold, 74, Social Security income', cover: 'd26', must: ['ant'] }, { who: 'Teresa, 68, type 2 diabetes', cover: 'd27', must: ['ins'] }, { who: 'Jay, 29, bartender, between jobs', cover: 'none', must: ['ins'] }, { who: 'The Nguyen family, plan with a high deductible, son of 8 with asthma', cover: 'high', must: ['inh'] },
];
export function costCase(seed: number) { const R = rng(seed + 17); const b = BUYERS[Math.abs(seed) % BUYERS.length]; const rest = pickN(R, RXS.filter((x) => !b.must.includes(x.id) && !(b.cover === 'high' && x.id === 'ant')), 3); return { ...b, drugs: [...RXS.filter((x) => b.must.includes(x.id)), ...rest] }; }
export function priced(c: Cover, drugs: Rx[], pick: number[]) {
  const ins = drugs.findIndex((d) => d.insulin); const at = (i: number) => drugs[i].opts[clamp(pick[i] ?? 0, 0, 2)]; const list = drugs.reduce((a, d, i) => a + (d.insulin ? 0 : at(i).list), 0);
  const months = yearCost(c, Array(12).fill(list), ins >= 0 ? 1 : 0, ins >= 0 ? at(ins).list : 0); return { months, total: round(months.reduce((a, b) => a + b, 0)), unsafe: drugs.map((_, i) => i).filter((i) => !at(i).safe) };
}
/** Cheapest option for each drug that is still safe. */
export const cheapest = (drugs: Rx[]) => drugs.map((d) => d.opts.map((o, i) => ({ i, o })).filter((x) => x.o.safe).sort((a, b) => a.o.list - b.o.list)[0].i);

const w9 = spread([525, 525, 525, 525, 0, 0, 0, 0, 0, 0, 0, 0], 2100);
export const TESTS: SelfTest[] = [
  ['LACE: 5 days, acute, heart failure and diabetes, 1 ED visit', lace(5, true, ['chf', 'dm'], 1).total, 11, 0],
  ['LACE 11: expected risk', lace(5, true, ['chf', 'dm'], 1).risk, 14.4, 0.01],
  ['LACE top score', lace(20, true, ['met'], 9).total, 19, 0],
  ['median of 24, 30, 26, 28', median([24, 30, 26, 28]), 27, 0],
  ['run of 6 above the median, one point on it skipped', longestRun([1, 9, 9, 5, 9, 9, 9, 9, 2], 5).length, 6, 0],
  ['trend 3 4 4 5 6 7 counts 5', longestTrend([3, 4, 4, 5, 6, 7]).length, 5, 0],
  ['shift limit for 20 points', shiftLimit(20), 7, 0],
  ['one clinician alone, 2,500 adults, hours', hoursOf(2500, [false, false, false, false]).reduce((a, b) => a + b, 0), 26.7, 0.01],
  ['with a team', hoursOf(2500, [true, true, true, true]).reduce((a, b) => a + b, 0), 9.3, 0.01],
  ['adults that fit 8 hours with a team', panelFor(8, [true, true, true, true]), 2150, 1],
  ['Part D 2026: 10,000 list dollars stop at the cap', yearCost('d26', Array(12).fill(10000 / 12)).reduce((a, b) => a + b, 0), 2100, 0.05],
  ['Part D 2027: 5,000 list dollars', yearCost('d27', [5000]).reduce((a, b) => a + b, 0), 1775, 0.01],
  ['Medicare payment plan, February of the official example', w9[1], 79.55, 0.01],
  ['Medicare payment plan, April to December', w9[3], 190.38, 0.02],
  ['Insulin only, Medicare, a year', yearCost('d26', Array(12).fill(0), 1, 300).reduce((a, b) => a + b, 0), 420, 0.01],
  ['limit 99 lb never alarms', alarms(weighers(1), 99, 3, false).marks.length, 0, 0],
  ['100 people, 10 events', alarms(weighers(1), 3, 3, false).events, 10, 0],
];
