import type { SelfTest } from './types';
import { rng } from '../skin';
import { clamp, normals } from '../longrun';
import { atZ, type Measure, type Sex } from '../growth';

// Growing up with a condition: school papers and days, the move to adult care, corrected age, hips and motor curves.
const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
const pick = <T,>(R: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
const shuffle = <T,>(R: () => number, list: readonly T[]): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const between = (R: () => number, lo: number, hi: number) => lo + Math.floor(R() * (hi - lo + 1));
const NAMES = ['Imani', 'Leo', 'Sofia', 'Tariq', 'Mei', 'Jonah', 'Ana', 'Dev', 'Ruth', 'Malik', 'Clara', 'Yusuf', 'Nia', 'Owen', 'Lucia', 'Hana'] as const;

const nameOf = (seed: number, k = 0) => NAMES[(Math.abs(seed) * 5 + k) % NAMES.length];

/* ── 1a. a school week ── */
export type Cond = 'diabetes' | 'asthma' | 'seizure' | 'allergy';
export type Place = 'class' | 'gym' | 'lunch' | 'field' | 'bus' | 'trip';
export type MedAt = 'home' | 'office' | 'child';
export type Need = 'rescue' | 'people' | 'rights' | 'order';
export interface SchoolPlan { med: MedAt; page: boolean; away: boolean; rights: boolean; order: boolean; nurse: number }
export interface SchoolEvent { day: number; hour: number; place: Place; need: Need; what: string; right: string }
export type Outcome = 'covered' | 'late' | 'missed';
export const PLACES: Record<Place, { l: string; walk: number }> = {
  class: { l: 'Classroom', walk: 2 }, gym: { l: 'Gym', walk: 3 }, lunch: { l: 'Cafeteria', walk: 2 }, field: { l: 'Field', walk: 5 }, bus: { l: 'Bus', walk: 99 }, trip: { l: 'Field trip', walk: 99 },
};
type Seed = Omit<SchoolEvent, 'day' | 'hour'>;
const E = (place: Place, need: Need, what: string, right: string): Seed => ({ place, need, what, right });
const WEEK: Record<Cond, Seed[]> = {
  diabetes: [
    E('class', 'rights', 'The sensor reads 64 mg/dL in the middle of a math test.', 'Fast sugar at the desk, the test clock stops, and it starts again when the brain has fuel.'),
    E('lunch', 'order', 'The lunch dose was changed on Monday. Which dose does the nurse give?', 'The new order reached the school the same day.'),
    E('field', 'rescue', 'Very low during soccer: confused, cannot swallow safely.', 'Glucagon now, call 911, then the parents.'),
    E('bus', 'people', 'Shaky on the bus home, 20 minutes from any stop.', 'The driver knows the signs and lets the child eat at once.'),
    E('trip', 'rescue', 'Lunch is an hour late at the museum, and the glucose is falling.', 'The kit came along: sugar, meter, glucagon, and an adult who can use them.'),
    E('gym', 'rights', 'The coach forbids snacks and water in the gym.', 'Food, water and toilet at any time are written down as a right.'),
    E('class', 'people', 'A substitute teacher tells the child to put the phone away. The phone shows the glucose.', 'The one-page plan lies in the substitute folder.'),
  ],
  asthma: [
    E('gym', 'rescue', 'Wheeze after four laps.', 'Stop, sit up, quick-relief puffs through the spacer, stay and watch.'),
    E('class', 'order', 'The daily controller is now given at school, but the form says “at home”.', 'The nurse holds the new order and gives the dose.'),
    E('field', 'rescue', 'Cough and a tight chest in cold air at recess.', 'The inhaler is in a pocket, not behind a locked door.'),
    E('trip', 'rescue', 'A farm visit: hay, cats, and a child who cannot finish a sentence.', 'Puffs now, 911 if speech does not come back, and an adult who knows both steps.'),
    E('class', 'rights', 'Three days missed after an attack. A test was held on day two.', 'Make-up work without a penalty.'),
    E('bus', 'people', 'Coughing hard on the bus. The driver thinks it is a cold.', 'The driver has read the page and lets the child use the inhaler.'),
    E('lunch', 'people', 'Quiet, hunched forward, not eating.', 'An adult sees that quiet can be worse than wheezing, and acts.'),
  ],
  seizure: [
    E('lunch', 'people', 'A 90-second seizure, like the usual ones.', 'Clear the space, turn on the side, time it, stay. No ambulance for the usual short pattern if the plan says so.'),
    E('gym', 'rescue', 'A seizure that has passed the time written in the plan.', 'Give the rescue medicine at the minute the plan names, and call 911.'),
    E('class', 'order', 'The neurologist raised the noon dose on Tuesday.', 'The new order reached the nurse the same day.'),
    E('class', 'people', 'Stops writing and stares for 20 seconds. The teacher marks “not listening”.', 'The teacher knows this sign, writes down the time, and repeats the task.'),
    E('trip', 'rescue', 'A trip to the beach, two hours away.', 'Rescue medicine and a trained adult travel along, and somebody stays close at the water.'),
    E('class', 'rights', 'Sleepy after a seizure, with a test in an hour.', 'Rest first and take the test on another day.'),
    E('bus', 'people', 'A seizure on the morning bus.', 'The driver stops, times it, and knows when to call.'),
  ],
  allergy: [
    E('lunch', 'rescue', 'Hives and a hoarse cough ten minutes after lunch.', 'Epinephrine first, then 911. The antihistamine does not come first.'),
    E('class', 'people', 'Birthday cupcakes without a label.', 'The teacher knows: no label, no cupcake. A safe treat waits in the drawer.'),
    E('trip', 'rescue', 'A picnic in the park. Vomiting and pale after a cookie.', 'Two devices came along, and an adult who has practiced.'),
    E('bus', 'rescue', 'Swollen lips on the bus after sharing a snack.', 'The child carries the device, and the driver calls 911.'),
    E('class', 'rights', 'Classmates wave peanuts in his face and film it.', 'The school must act: this is harassment about a disability.'),
    E('gym', 'order', 'He has outgrown the lower-dose device. The school still holds the old one.', 'The new order and the new device arrived together.'),
    E('field', 'people', 'A sting, and he says that he feels strange.', 'The coach believes him and opens the plan.'),
  ],
};
/** Five or six events over five days; the trip is always on a Thursday. */
export function schoolWeek(cond: Cond, seed: number): SchoolEvent[] {
  const R = rng(seed * 131 + cond.length * 17); const all = WEEK[cond]; const trip = all.filter((e) => e.place === 'trip'); const rest = shuffle(R, all.filter((e) => e.place !== 'trip')).slice(0, 5);
  const days = [0, 1, 2, 4, between(R, 0, 4)]; if (days[4] === 3) days[4] = 1;
  const base: Record<Place, number> = { class: 9, gym: 10.5, lunch: 12, field: 13, bus: 15.5, trip: 11 };
  const out = [...rest.map((e, i) => ({ ...e, day: days[i], hour: base[e.place] + (i === 4 ? 0.7 : 0) })), ...trip.map((e) => ({ ...e, day: 3, hour: 11 }))];
  return out.sort((a, b) => a.day - b.day || a.hour - b.hour);
}
/** Minutes until the right help. A teaching model: walking times are typical, not measured. */
export function meet(e: SchoolEvent, p: SchoolPlan, cond: Cond): { out: Outcome; min: number | null; why: string } {
  const outside = e.place === 'bus' || e.place === 'trip';
  if (e.need === 'rights') return p.rights ? { out: 'covered', min: null, why: 'It is written in the 504 plan, so nobody has to be asked for a favor.' } : { out: 'missed', min: null, why: 'Nothing in writing gives the child this right, so it depends on the mood of the day.' };
  if (e.need === 'order') return p.order ? { out: 'covered', min: null, why: 'Your clinic sent the change the same day.' } : { out: 'missed', min: null, why: 'The school follows the paper it holds, and that paper is old.' };
  const knows = outside ? p.away : p.page; const see = knows ? 1 : cond === 'seizure' ? 8 : 5;
  if (e.need === 'people') return knows ? { out: 'covered', min: see, why: 'The adult there has read the plan and knows the sign.' } : { out: 'missed', min: null, why: outside ? 'Nobody trained was on board.' : 'The adult in the room had never seen the plan.' };
  if (p.med === 'home') return { out: 'missed', min: null, why: 'The rescue medicine was at home. Only 911 is left.' };
  if (p.med === 'child') { const min = see; return min <= 5 ? { out: knows ? 'covered' : 'late', min, why: knows ? 'The medicine was beside the child and the adult knew what to do.' : 'The medicine was there, but nobody else knew when or how to use it.' } : { out: 'late', min, why: 'The medicine was in the bag. It took minutes until somebody knew that it was meant for this.' }; }
  if (outside) return { out: 'missed', min: null, why: 'The medicine was in the office at school, miles away.' };
  const key = e.day < p.nurse ? 0 : 6; const min = see + 2 * PLACES[e.place].walk + key;
  return { out: min <= 5 ? 'covered' : 'late', min, why: `Somebody ran to the office and back${key ? ', and then looked for the key: no nurse that day' : ''}.` };
}
export interface Fix { id: string; l: string; plan: SchoolPlan; gain: number }
const POINTS: Record<Outcome, number> = { covered: 2, late: 1, missed: 0 };
export const weekScore = (ev: SchoolEvent[], p: SchoolPlan, c: Cond) => ev.reduce((s, e) => s + POINTS[meet(e, p, c).out], 0);
/** The single change that helps this week most. */
export function bestFix(ev: SchoolEvent[], p: SchoolPlan, c: Cond): Fix | null {
  const now = weekScore(ev, p, c); const tries: Fix[] = [];
  if (p.med !== 'child') tries.push({ id: 'med', l: 'let the rescue medicine travel with the child', plan: { ...p, med: 'child' }, gain: 0 });
  if (!p.page) tries.push({ id: 'page', l: 'have every adult at school read the one-page plan', plan: { ...p, page: true }, gain: 0 });
  if (!p.away) tries.push({ id: 'away', l: 'name a trained adult for bus and trips', plan: { ...p, away: true }, gain: 0 });
  if (!p.rights) tries.push({ id: 'rights', l: 'put the rights into a 504 plan', plan: { ...p, rights: true }, gain: 0 });
  if (!p.order) tries.push({ id: 'order', l: 'send changed orders the same day', plan: { ...p, order: true }, gain: 0 });
  const best = tries.map((t) => ({ ...t, gain: weekScore(ev, t.plan, c) - now })).sort((a, b) => b.gain - a.gain)[0];
  return best && best.gain > 0 ? best : null;
}

/* ── 1b. which paper ── */
export interface Papers { health: boolean; s504: boolean; iep: boolean }
export interface Pupil { name: string; age: number; cond: string; story: string; limits: number; teach: number; med: boolean; items: string[]; want: Papers }
/** limits and teach run 0 to 1; over 0.5 counts as yes. An IEP carries the access rights inside it, so no second paper is needed. */
export const papersFor = (limits: boolean, teach: boolean, med: boolean): Papers => ({ health: med, iep: teach, s504: limits && !teach });
const KIDS: { cond: string; limits: boolean; med: boolean; ok: string; behind?: string; items: string[] }[] = [
  { cond: 'type 1 diabetes', limits: true, med: true, ok: 'Top of the class. Wears a pump.', behind: 'Also has dyslexia and needs a reading specialist four times a week.', items: ['Insulin and glucagon orders', 'Snacks, water, toilet at any time', 'Test clock stops during a low', 'Phone allowed for the sensor'] },
  { cond: 'asthma', limits: true, med: true, ok: 'Well controlled on a daily inhaler. Wheezes with hard exercise.', items: ['Quick-relief inhaler in the pocket', 'Warm-up before gym, no exclusion', 'Make-up work after sick days'] },
  { cond: 'epilepsy', limits: true, med: true, ok: 'One seizure in 3 months. Keeps up with the class.', behind: 'Two grade levels behind in reading. Needs specially designed teaching.', items: ['Seizure action plan signed by clinician and parent', 'Training for every adult who works with the child', 'Rest after a seizure, test on another day'] },
  { cond: 'peanut allergy', limits: true, med: true, ok: 'No reaction for two years. Good grades.', items: ['Two epinephrine devices, carried', 'Food rules for parties and trips', 'Trained adult on the bus'] },
  { cond: 'ADHD', limits: true, med: false, ok: 'One long-acting dose at home. Learns well with extra time and fewer distractions.', behind: 'Medicine at home helps, yet writing is far behind and needs a special teacher.', items: ['Seat near the teacher', 'Extra time', 'Tasks in short steps', 'A daily report card'] },
  { cond: 'sickle cell disease', limits: true, med: true, ok: 'Misses about a day a month with pain. Catches up alone.', behind: 'After a stroke, memory is weak. Needs a special teacher every day.', items: ['Water bottle and toilet at any time', 'Pain medicine order', 'Warm clothes, no cold pool', 'Fever: call the parents at once'] },
  { cond: 'cystic fibrosis', limits: true, med: true, ok: 'Takes enzymes with every meal. Good student.', items: ['Enzymes carried by the child', 'Toilet at any time', 'School work during hospital stays'] },
  { cond: 'juvenile arthritis', limits: true, med: false, ok: 'Stiff until ten in the morning. Medicine once a week at home.', items: ['Late start without penalty', 'Typing in place of handwriting', 'A second set of books'] },
  { cond: 'dyslexia, otherwise healthy', limits: true, med: false, ok: '', behind: 'Reads two years below grade and needs a trained reading teacher.', items: ['Structured reading lessons', 'Goals written with the parents', 'Yearly review'] },
  { cond: 'mild hay fever', limits: false, med: false, ok: 'Sneezes in March. One tablet at home. Never misses a lesson.', items: ['Nothing at school', 'Ask again if it starts to limit sleep or breathing'] },
  { cond: 'a cold last week', limits: false, med: false, ok: 'Well again. No medicine.', items: ['Nothing at school', 'A note with the return date if the school asks'] },
];
export function makePupil(seed: number): Pupil {
  const R = rng(seed * 71 + 3); const k = KIDS[(seed * 7 + 5) % KIDS.length]; const teach = !k.ok || (!!k.behind && seed % 3 === 0); const j = () => R() * 0.26;
  return { name: nameOf(seed, 3), age: between(R, 7, 15), cond: k.cond, story: teach ? (k.behind ?? '') : k.ok, limits: k.limits ? 0.66 + j() : 0.1 + j(), teach: teach ? 0.66 + j() : 0.1 + j(), med: k.med, items: teach && k.ok ? ['Special teaching with written goals', ...k.items] : k.items, want: papersFor(k.limits, teach, k.med) };
}

/* ── 1c. absence ── */
export const absencePct = (missed: number, days: number) => (days > 0 ? (100 * Math.max(0, missed)) / days : 0);
export type Why = 'flare' | 'visits' | 'mild' | 'worry' | 'other';
export const WHY: { id: Why; l: string; hue: number; lever: string; act: string; keep: number }[] = [
  { id: 'flare', l: 'Flares of the condition', hue: 350, lever: 'Better control', act: 'Treat the cause: controller given at school, a step up, a new action plan.', keep: 0.5 },
  { id: 'visits', l: 'Clinic visits', hue: 212, lever: 'First, last or video slot', act: 'Visits before or after school, or by video. Two clinics on one day.', keep: 0.25 },
  { id: 'mild', l: 'Mild colds, kept home to be safe', hue: 38, lever: 'A “can go to school” rule', act: 'Tell the family in writing which signs mean home and which mean school.', keep: 0.4 },
  { id: 'worry', l: 'Worry, poor sleep, bullying', hue: 285, lever: 'Ask and treat', act: 'See the child alone, treat anxiety and sleep, write to the school about bullying.', keep: 0.5 },
  { id: 'other', l: 'Family, travel, other', hue: 170, lever: '', act: '', keep: 1 },
];
export type Days = Record<Why, number>;
/** Year-end share if the rest of the year runs at today's pace, or at the pace left after the chosen levers. */
export function absence(days: number, miss: Days, on: Partial<Record<Why, boolean>>, year = 180) {
  const missed = WHY.reduce((s, w) => s + miss[w.id], 0); const left = Math.max(0, year - days); const rate = (w: Why) => miss[w] / Math.max(1, days);
  const next = WHY.map((w) => ({ id: w.id, days: rate(w.id) * left * (on[w.id] ? w.keep : 1) })); const more = next.reduce((s, x) => s + x.days, 0);
  const same = WHY.reduce((s, w) => s + rate(w.id) * left, 0);
  return { missed, pct: absencePct(missed, days), end: absencePct(missed + more, year), endSame: absencePct(missed + same, year), endDays: Math.round(missed + more), sameDays: Math.round(missed + same), room: Math.max(0, Math.ceil(year * 0.1) - 1 - missed) };
}
/** 180 squares, 36 weeks of 5 days: which reason fills which day so far. */
export function dayGrid(days: number, miss: Days, seed: number): (Why | 'in' | 'future')[] {
  const g: (Why | 'in' | 'future')[] = Array.from({ length: 180 }, (_, i) => (i < days ? 'in' : 'future')); const slots = shuffle(rng(seed + 41), Array.from({ length: Math.max(0, Math.min(180, days)) }, (_, i) => i)); let k = 0;
  for (const w of WHY) for (let i = 0; i < miss[w.id] && k < slots.length; i++) g[slots[k++]] = w.id;
  return g;
}

/* ── 2a. readiness ladder ── */
export interface Skill { id: string; l: string; from: number; pre: string[]; teach: string }
export const SKILLS: Skill[] = [
  { id: 'name', l: 'Says what the condition is', from: 12, pre: [], teach: 'Ask the teen, not the parent: “How would you explain it to a friend?”' },
  { id: 'drug', l: 'Names each medicine and its job', from: 12, pre: ['name'], teach: 'Three words each: name, when, why.' },
  { id: 'alone', l: 'Talks 5 minutes alone with you', from: 12, pre: ['name'], teach: 'Same for everyone this age. Say first what stays private.' },
  { id: 'dose', l: 'Takes doses without a reminder', from: 13, pre: ['drug'], teach: 'Parent steps back one dose at a time, and checks once a week.' },
  { id: 'sick', l: 'Knows the sick-day plan', from: 14, pre: ['drug'], teach: 'Play it through: “It is Saturday night and you vomit. What now?”' },
  { id: 'rights', l: 'Knows what stays private', from: 14, pre: ['alone'], teach: 'State rules on consent, and the limits: danger to self or others, abuse.' },
  { id: 'refill', l: 'Orders a refill in time', from: 15, pre: ['dose'], teach: 'The teen makes the call in the clinic, on speaker.' },
  { id: 'book', l: 'Books an own visit', from: 15, pre: ['alone'], teach: 'The next visit is booked by the teen at the desk.' },
  { id: 'risk', l: 'Can plan for alcohol, sex, driving', from: 15, pre: ['rights'], teach: 'Alone, without a lecture: what does each do to this disease?' },
  { id: 'sum', l: 'Carries a one-page summary', from: 16, pre: ['sick'], teach: 'Write it together. A photo of it lives on the phone.' },
  { id: 'cover', l: 'Knows the insurance and its end date', from: 17, pre: ['refill'], teach: 'Dates at 18, 19, 21 and 26 go into the chart and the phone.' },
  { id: 'adult', l: 'Has the first adult visit booked', from: 17, pre: ['book', 'sum'], teach: 'Name, date, address, refills across the gap.' },
];
export const canLearn = (s: Skill, has: string[], age: number) => !has.includes(s.id) && age >= s.from && s.pre.every((p) => has.includes(p));
export const nextTwo = (has: string[], age: number) => SKILLS.filter((s) => canLearn(s, has, age)).slice(0, 2);
export function makeTeen(seed: number) {
  const R = rng(seed * 97 + 13); const age = 12 + ((seed * 3 + 1) % 5); const rate = 0.25 + R() * 0.35; const has: string[] = [];
  for (const s of SKILLS) if (canLearn(s, has, age - 1) && R() < rate + 0.15) has.push(s.id);
  return { name: nameOf(seed, 6), age, has, cond: pick(R, ['type 1 diabetes', 'sickle cell disease', 'epilepsy', 'Crohn disease', 'a kidney transplant', 'asthma', 'congenital heart disease'] as const) };
}
export const stageOf = (age: number) => (age < 14 ? 'Share the transition policy. Begin time alone.' : age < 16 ? 'First readiness checks, repeated every year.' : age < 17 ? 'Teach what the checks show. Put the coverage dates in the chart.' : age < 18 ? 'Settle now whether help with decisions will be needed.' : age < 22 ? 'Adult privacy and consent. Transfer at a calm time, with a packet and a call.' : 'Transfer is due if it has not happened. Close it after the first adult visit.');

/* ── 2b. the gap ── */
/** Lognormal fit through published medians and quartiles: share still without an adult visit after t months. */
const Phi = (z: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989422804 * Math.exp((-z * z) / 2); const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; };
export const GAP = { t1: { med: 8, sd: Math.log(15.1 / 3.5) / 1.349 }, scd: { med: 1.4, sd: Math.log(6 / 1.4) / 1.175 } } as const;
export const stillOut = (k: keyof typeof GAP, months: number) => (months <= 0 ? 100 : 100 * (1 - Phi(Math.log(months / GAP[k].med) / GAP[k].sd)));
/** Duke cohort: each month of gap multiplies the emergency visit rate by 1.07 (1.03 to 1.11). */
export const erRatio = (months: number, per = 1.07) => Math.pow(per, Math.max(0, months));

/* ── 2c. who decides (Florida, December 2026) ── */
export type Decider = 'parent' | 'teen' | 'adult' | 'support' | 'court' | 'doctor';
export const DECIDERS: { v: Decider; l: string }[] = [
  { v: 'parent', l: 'A parent, in writing' }, { v: 'teen', l: 'The teen alone' }, { v: 'doctor', l: 'You, now' }, { v: 'adult', l: 'The young adult alone' }, { v: 'support', l: 'The young adult, with chosen helpers' }, { v: 'court', l: 'A person named by a court' },
];
export type Matter = 'routine' | 'sti' | 'mind' | 'therapy' | 'emergency' | 'results' | 'form' | 'none';
export function decider(age: number, m: Matter): { who: Decider; why: string; src: string } {
  if (age >= 18) {
    if (m === 'none') return { who: 'court', why: 'This person cannot express a choice even with support, and no paper was signed before. A guardian advocate (limited to named tasks) or a guardian needs a court. Parents do not keep the right by habit, so this should start by 17.', src: 'tr-flsdm' };
    if (m === 'form') return { who: 'support', why: 'Help with long words is not a lack of the right to decide. Florida has recognized supported decision-making as a form of power of attorney since July 2024, and a court must look at such steps before guardianship.', src: 'tr-flsdm' };
    return { who: 'adult', why: m === 'results' ? 'At 18 the results belong to the patient. Ask first, then talk to the parent if there is a release.' : 'At 18 the young adult consents. Parents may be in the room if invited.', src: 'tr-six' };
  }
  if (m === 'emergency') return { who: 'doctor', why: 'Emergency care of a minor may go ahead when no parent can be reached in time. Keep trying to call and write down each attempt.', src: 'tr-flminor' };
  if (m === 'sti') return { who: 'teen', why: 'Testing and treatment for a sexually transmitted infection is an exception in its own statute. A 2026 bill to end it died in March 2026; a new one is filed for 2027.', src: 'tr-flminor' };
  if (m === 'mind' && age >= 13) return { who: 'teen', why: 'From 13, a minor in Florida may ask for a mental health evaluation alone. More than two therapy visits in a week need a parent. Safety limits to privacy still hold.', src: 'tr-flminor' };
  if (m === 'mind') return { who: 'parent', why: 'The exception for a mental health evaluation starts at 13. Under that age a parent consents.', src: 'tr-flminor' };
  if (m === 'therapy') return { who: 'parent', why: 'The exception covers the evaluation and up to two therapy visits in a week. Beyond that a parent consents.', src: 'tr-flminor' };
  return { who: 'parent', why: 'Section 1014.06 asks for written parental consent before you provide, arrange or prescribe care for a minor. The teen’s own agreement still matters: ask for it.', src: 'tr-fl1014' };
}
const MATTERS: { m: Matter; lo: number; hi: number; t: string }[] = [
  { m: 'routine', lo: 13, hi: 17, t: 'comes alone and asks for a new daily asthma inhaler.' },
  { m: 'routine', lo: 14, hi: 17, t: 'wants to change from tablets to an injection for arthritis. The parents are at work.' },
  { m: 'sti', lo: 14, hi: 17, t: 'asks for a test for a sexually transmitted infection and does not want the parents to know.' },
  { m: 'mind', lo: 13, hi: 17, t: 'asks to see a counselor for low mood, for a first evaluation.' },
  { m: 'mind', lo: 11, hi: 12, t: 'asks to see a counselor for worries, without telling the parents.' },
  { m: 'therapy', lo: 13, hi: 17, t: 'is offered an intensive therapy program: four sessions a week.' },
  { m: 'emergency', lo: 8, hi: 17, t: 'arrives from the school field unconscious. Nobody answers the parents’ phones.' },
  { m: 'routine', lo: 18, hi: 22, t: 'needs a consent for an endoscopy. The mother has filled in the form.' },
  { m: 'results', lo: 18, hi: 21, t: 'had blood tests. The father phones for the results. There is no release on file.' },
  { m: 'form', lo: 18, hi: 24, t: 'has Down syndrome, says clearly what is wanted, and gets lost in the long consent form.' },
  { m: 'form', lo: 18, hi: 24, t: 'has cerebral palsy, speaks with a device, and wants the brother to help with papers.' },
  { m: 'none', lo: 18, hi: 22, t: 'has a severe brain injury since birth and shows no choice, even with every support. A planned operation is due.' },
];
export function makeCase(seed: number) {
  const R = rng(seed * 53 + 29); const q = MATTERS[(seed * 5 + 2) % MATTERS.length]; const age = between(R, q.lo, q.hi);
  return { name: nameOf(seed, 9), age, m: q.m, text: q.t, ...decider(age, q.m) };
}

/* ── 3a. corrected age ── */
export const correctedWeeks = (birthWeeks: number, ageWeeks: number) => ageWeeks - (40 - birthWeeks);
export const inMonths = (weeks: number) => weeks / 4.348;
export const MILES: { m: number; l: string }[] = [
  { m: 2, l: 'holds the head up on the tummy' }, { m: 6, l: 'rolls from tummy to back' }, { m: 9, l: 'gets to sitting alone' }, { m: 12, l: 'pulls up to stand' }, { m: 15, l: 'takes a few steps' }, { m: 18, l: 'walks without holding on' }, { m: 24, l: 'kicks a ball' },
];
export const mileAt = (months: number) => [...MILES].reverse().find((x) => months >= x.m) ?? null;
export const mileNext = (months: number) => MILES.find((x) => months < x.m) ?? null;
/** Visits from the due date on: [corrected years, value]. The child starts low and climbs toward z over about 9 months. */
export function pretermGrowth(birthWeeks: number, ageWeeks: number, sex: Sex, measure: Measure): [number, number][] {
  const start = -0.35 - (40 - birthWeeks) * 0.085; const goal = -0.25 - Math.max(0, 32 - birthWeeks) * 0.04; const end = correctedWeeks(birthWeeks, ageWeeks); const out: [number, number][] = [];
  const at = (w: number) => { const m = inMonths(w); const z = goal + (start - goal) * Math.pow(0.5, m / 4) + 0.09 * Math.sin(w * 1.7); return round(atZ(measure, sex, m, z), 2); };
  for (const w of [0, 4, 9, 17, 26, 39, 52, 65, 78, 104]) if (w < end - 1) out.push([w / 52.18, at(w)]);
  if (end >= 0) out.push([end / 52.18, at(end)]);
  return out;
}

/* ── 3b. odds by weeks ── */
export interface OddsRow { lo: number; hi: number; v: number }
export const ODDS: Record<'alive' | 'school' | 'cp' | 'autism', { l: string; long: string; hue: number; src: string; from: string; rows: OddsRow[]; top: number }> = {
  alive: { l: 'Goes home alive', long: 'left the hospital alive', hue: 150, src: 'tr-bell', from: 'US research hospitals, births 2013 to 2018', top: 100, rows: [[22, 10.9], [23, 49.4], [24, 69.9], [25, 79.2], [26, 87.6], [27, 90.3], [28, 94]].map(([w, v]) => ({ lo: w, hi: w, v })) },
  school: { l: 'Extra help at school', long: 'had a special educational need', hue: 38, src: 'tr-mackay', from: 'Scotland, about 400,000 schoolchildren', top: 34, rows: [{ lo: 24, hi: 27, v: 29.5 }, { lo: 28, hi: 32, v: 12.8 }, { lo: 33, hi: 36, v: 7.1 }, { lo: 37, hi: 37, v: 6.1 }, { lo: 38, hi: 38, v: 5.4 }, { lo: 39, hi: 39, v: 4.7 }, { lo: 40, hi: 40, v: 4.4 }, { lo: 41, hi: 41, v: 4.1 }] },
  cp: { l: 'Cerebral palsy', long: 'had cerebral palsy', hue: 212, src: 'tr-himpens', from: 'a 2008 review of studies in children who survived', top: 16, rows: [{ lo: 22, hi: 27, v: 14.6 }, { lo: 28, hi: 31, v: 6.2 }, { lo: 32, hi: 36, v: 0.7 }, { lo: 37, hi: 41, v: 0.1 }] },
  autism: { l: 'Autism', long: 'had a diagnosis of autism', hue: 285, src: 'tr-asd', from: 'a large birth cohort, Pediatrics 2021', top: 8, rows: [{ lo: 22, hi: 27, v: 6.1 }, { lo: 28, hi: 33, v: 2.6 }, { lo: 34, hi: 36, v: 1.9 }, { lo: 37, hi: 38, v: 1.6 }, { lo: 39, hi: 41, v: 1.4 }] },
};
export type OddsKey = keyof typeof ODDS;
export const oddsAt = (k: OddsKey, w: number) => ODDS[k].rows.find((r) => w >= r.lo && w <= r.hi) ?? null;
export function oddsQuiz(seed: number) { const R = rng(seed * 37 + 7); const k = pick(R, ['alive', 'school', 'cp', 'autism', 'school', 'alive'] as const); const row = pick(R, ODDS[k].rows); return { k, week: between(R, row.lo, row.hi), v: row.v }; }

/* ── 3c. from intensive care to school ── */
export const ironDose = (kg: number, perKg = 2) => round(clamp(kg, 0, 60) * perKg, 1);
export const nirsevimab = (kg: number, second: boolean) => (second ? 200 : kg < 5 ? 50 : 100);
export interface Preemie { name: string; weeks: number; grams: number; stay: number; ecmo: boolean; age: number; kg: number; month: number; milk: 'breast' | 'formula'; vaccinated: boolean }
export interface Check { id: string; l: string; when: string; at: number; why: string; src: string; now: boolean }
export const SEASON = [9, 10, 11, 0, 1, 2];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** What should have happened by this age (months since birth). at = month by which it is due; now = due already. */
export function checksFor(c: Preemie): Check[] {
  const early = (40 - c.weeks) / 4.348; const out: Omit<Check, 'now'>[] = []; const home = c.stay / 30.4; const on = SEASON.includes(c.month);
  if (c.milk === 'breast' && c.age <= 12) out.push({ id: 'iron', l: 'Iron drops', when: '1 to 12 mo', at: 1, why: `Breast milk alone does not fill the iron stores that the last weeks of pregnancy would have filled: 2 mg/kg a day, here ${ironDose(c.kg)} mg.`, src: 'tr-afp14' });
  if (c.age < 8 && on && !c.vaccinated) out.push({ id: 'rsv1', l: 'RSV antibody, first season', when: 'now', at: 0, why: `Under 8 months, in season, mother not vaccinated: nirsevimab ${nirsevimab(c.kg, false)} mg at ${c.kg} kg, or clesrovimab 105 mg.`, src: 'tr-rsv26' });
  if (c.age >= 8 && c.age <= 19 && on && c.weeks < 32) out.push({ id: 'rsv2', l: 'RSV antibody, second season', when: 'now', at: 8, why: 'Born before 32 weeks and 8 to 19 months old: nirsevimab 200 mg. New in the 2026 AAP guidance, with or without lung disease.', src: 'tr-rsv26' });
  if (c.weeks <= 30 || c.grams <= 1500) out.push({ id: 'eye', l: 'Eye doctor after discharge', when: `by ${Math.round(home + 6)} mo`, at: home + 6, why: 'Four to 6 months after discharge, even if no retinopathy was found: squint, focus errors and amblyopia are common.', src: 'tr-rop' });
  if (c.ecmo) out.push({ id: 'ear', l: 'Audiology', when: `by ${Math.round(home + 3)} mo`, at: home + 3, why: 'After ECMO: within 3 months, then yearly to school age. A newborn pass is not enough.', src: 'tr-jcih' });
  else if (c.stay > 5) out.push({ id: 'ear', l: 'Audiology', when: 'by 9 mo', at: 9, why: 'More than 5 days in intensive care: a hearing test by 9 months, whatever the newborn screen said.', src: 'tr-jcih' });
  out.push({ id: 'dev9', l: 'Development screen, 9 months', when: `${round(9 + early)} mo`, at: 9 + early + 1, why: 'With a standard tool, at 9 months corrected.', src: 'tr-afp25' });
  out.push({ id: 'dev18', l: 'Development and autism screen, 18 months', when: `${round(18 + early)} mo`, at: 18 + early + 1, why: 'Both screens at 18 months corrected; autism again at 24.', src: 'tr-afp25' });
  out.push({ id: 'bp', l: 'First blood pressure', when: 'before 3 y', at: 24, why: 'An early birth is a reason to measure before the usual start at 3 years.', src: 'tr-bpkid' });
  out.push({ id: 'dev30', l: 'Development screen, 30 months', when: `${round(30 + early)} mo`, at: 30 + early + 1, why: 'The last of the three standard screens.', src: 'tr-afp25' });
  out.push({ id: 'school', l: 'Check before school', when: '5 y', at: 60, why: 'Attention, language, hand skill, vision and hearing. A normal score at 2 does not promise an easy start.', src: 'tr-afp14' });
  return out.map((x) => ({ ...x, now: c.age >= x.at })).sort((a, b) => a.at - b.at);
}
export function makePreemie(seed: number): { c: Preemie; checks: Check[]; done: string[]; gaps: string[] } {
  const R = rng(seed * 61 + 19); const weeks = between(R, 25, 36); const age = pick(R, [3, 5, 7, 11, 14, 17, 22, 28, 36, 62] as const);
  const grams = Math.round((760 + (weeks - 25) * 160 + (R() - 0.5) * 240) / 10) * 10; const stay = Math.max(3, Math.min(age * 30 - 7, Math.round((37.5 - weeks) * 7 + (R() - 0.4) * 14))); const corr = Math.max(0, age - (40 - weeks) / 4.348);
  const c: Preemie = { name: nameOf(seed, 12), weeks, grams, stay, ecmo: weeks >= 34 && R() < 0.5, age, kg: round(atZ('weight', R() < 0.5 ? 'girl' : 'boy', Math.min(120, corr), -0.6), 1), month: Math.floor(R() * 12), milk: R() < 0.6 ? 'breast' : 'formula', vaccinated: R() < 0.3 };
  const checks = checksFor(c); const due = checks.filter((x) => x.now); const gaps = shuffle(R, due).slice(0, Math.min(due.length, between(R, 1, 3))).map((x) => x.id);
  return { c, checks, gaps, done: due.filter((x) => !gaps.includes(x.id)).map((x) => x.id) };
}

/* ── 4a. motor curves ── */
export const GMFCS = ['I', 'II', 'III', 'IV', 'V'] as const;
export type Level = 0 | 1 | 2 | 3 | 4;
export const CURVES: { limit: number; age90: number; lo: number; hi: number; hue: number; does: string }[] = [
  { limit: 87.7, age90: 4.8, lo: 80.1, hi: 92.8, hue: 150, does: 'walks and climbs stairs without a rail; running and balance are limited' },
  { limit: 68.4, age90: 4.4, lo: 59.6, hi: 76.1, hue: 190, does: 'walks alone, holds the rail on stairs, tires on long ways' },
  { limit: 54.3, age90: 3.7, lo: 48.5, hi: 60, hue: 45, does: 'walks with a walker, uses a wheelchair for distance' },
  { limit: 40.4, age90: 3.5, lo: 35.6, hi: 45.4, hue: 22, does: 'sits with support, drives a powered chair or is pushed' },
  { limit: 22.3, age90: 2.7, lo: 16.6, hi: 29.2, hue: 345, does: 'needs support for head and trunk and is moved by others' },
];
export const MARKS = [{ v: 16, l: 'lifts head' }, { v: 32, l: 'sits' }, { v: 56, l: 'walks 10 steps' }, { v: 81, l: 'stairs' }];
/** Rosenbaum 2002: score = limit x (1 - e^(-r x age)), with r set by the age at 90% of the limit. */
export const gmfm = (l: number, age: number) => { const c = CURVES[clamp(Math.round(l), 0, 4)]; return c.limit * (1 - Math.exp((-Math.LN10 * Math.max(0, age)) / c.age90)); };
export const nearestLevel = (age: number, score: number): Level => { let b = 0; for (let i = 1; i < 5; i++) if (Math.abs(gmfm(i, age) - score) < Math.abs(gmfm(b, age) - score)) b = i; return b as Level; };
const MOVES: string[][] = [
  ['runs after his brother and climbs stairs without the rail, but falls more than friends', 'walks to school and jumps, and is last in every race'],
  ['walks indoors and in the yard, and pulls on the rail for each stair', 'walks alone but asks to be carried in the mall'],
  ['walks in the classroom with a walker and rolls in a chair to the park', 'gets about at home with a walker and climbs stairs only with an adult holding on'],
  ['sits in a seat with side support and steers a powered chair', 'stands for a transfer with an adult and is pushed over any distance'],
  ['cannot hold the head up for long, and an adult moves the chair', 'needs support for head and trunk in every position'],
];
export function makeWalker(seed: number) {
  const R = rng(seed * 83 + 31); const N = normals(seed * 17 + 5); const level = ((seed * 3 + 1) % 5) as Level; const age = round(2.5 + R() * 5.5, 1); const c = CURVES[level]; const score = Math.round(clamp(gmfm(level, age) + N() * ((c.hi - c.lo) / 2.7) * 0.8, 3, 98));
  return { name: nameOf(seed, 15), level, age, score, text: pick(R, MOVES[level]).replace('his brother', 'a brother') };
}

/* ── 4b. hips ── */
/** Migration percentage: width of the head outside the socket edge over its full width. x grows toward the outside. */
export const migration = (inner: number, edge: number, outer: number) => { const w = outer - inner; return w > 0 ? clamp((100 * (outer - edge)) / w, 0, 100) : 0; };
export type HipAct = 'refer' | 'six' | 'year' | 'later';
export const HIP_ACTS: { v: HipAct; l: string }[] = [{ v: 'refer', l: 'Refer to orthopedics now' }, { v: 'six', l: 'Film again in 6 months' }, { v: 'year', l: 'Film again in 12 months' }, { v: 'later', l: 'Pause: next film at a set age' }];
/** change = points gained in the last 12 months; null = first film. */
export function hipPlan(level: Level, age: number, mp: number, change: number | null, abd: number, pain: boolean): { act: HipAct; why: string } {
  const hit = [mp > 30 && `migration ${Math.round(mp)}% is over 30%`, change !== null && change > 10 && `it rose ${Math.round(change)} points in 12 months, more than 10`, abd < 30 && `the hip opens only ${abd} degrees, under 30`, pain && 'the hip hurts'].filter(Boolean) as string[];
  if (hit.length) return { act: 'refer', why: `${hit.join('; ')}.` };
  const L = GMFCS[level];
  if (level === 0) return { act: 'later', why: 'Level I: examine at 3 and at 5 years, film only with a reason. In the population study none of these hips moved out.' };
  if (change === null) return level === 1 ? { act: 'year', why: 'Level II, first film fine: one more after 12 months.' } : { act: 'six', why: `Level ${L}, first film fine: the second film comes after 6 months. One film cannot show a speed.` };
  if (level === 1) return { act: 'later', why: 'Level II, two stable films: the next ones are at 4 to 5 and at 8 to 10 years.' };
  if (level === 4) return age < 7 ? { act: 'six', why: 'Level V: every 6 months until age 7, stable or not. Nine in ten of these hips move out.' } : { act: 'year', why: 'Level V from age 7: yearly until growth ends.' };
  if (age >= 7 && age < 10) return { act: 'later', why: `Level ${L}, under 30% and stable at 7: pause, then yearly again from just before puberty until growth ends.` };
  return { act: 'year', why: age < 7 ? `Level ${L} and stable: once a year.` : `Level ${L}, puberty: yearly until growth ends.` };
}
export interface HipKid { name: string; level: Level; age: number; side: 'right' | 'left'; mp: number; other: number; change: number | null; abd: number; pain: boolean; course: [number, number][] }
export function makeHip(seed: number): HipKid {
  const R = rng(seed * 101 + 43); const level = ([3, 4, 2, 1, 4, 2, 3] as const)[seed % 7] as Level; const first = seed % 5 === 1; const kind = ((seed * 7 + 4) % 20) / 20;
  const age = first ? 2 : pick(R, level === 1 ? [3, 4] : [3, 4, 5, 6, 8, 9, 12, 13] as const);
  const mp = kind < 0.3 ? between(R, 33, 58) : kind < 0.45 && !first ? between(R, 20, 28) : between(R, 8, 26);
  const change = first ? null : kind < 0.3 ? between(R, 4, 18) : kind < 0.45 ? between(R, 12, 15) : between(R, 0, 6); const calm = kind >= 0.45;
  const abd = mp > 30 ? between(R, 20, 36) : calm && kind > 0.92 ? between(R, 20, 27) : between(R, 34, 48); const pain = mp > 40 ? R() < 0.4 : calm && kind > 0.87 && kind < 0.92;
  const prev = change === null ? mp : Math.max(2, mp - change); const course: [number, number][] = change === null ? [[age, mp]] : age <= 3 ? [[age - 1, prev], [age, mp]] : [[Math.max(2, age - 2), Math.max(2, prev - Math.max(1, Math.round((mp - prev) * 0.5)))], [age - 1, prev], [age, mp]];
  return { name: nameOf(seed, 18), level, age, side: R() < 0.5 ? 'right' : 'left', mp, other: Math.max(4, Math.round(mp * 0.45)), change: change === null ? null : mp - prev, abd, pain, course };
}
export const HIP_RISK = [0, 15, 41, 69, 90];

/* ── 4c. tone ── */
export type Pattern = 'hemi' | 'di' | 'quad';
export const PATTERNS: { v: Pattern; l: string }[] = [{ v: 'hemi', l: 'Hemiplegia' }, { v: 'di', l: 'Diplegia' }, { v: 'quad', l: 'Quadriplegia' }];
export type ToneTool = 'train' | 'toxin' | 'sdr' | 'whole' | 'short' | 'leave';
export const TONE_TOOLS: { v: ToneTool; l: string }[] = [
  { v: 'train', l: 'One-hand or two-hand training' }, { v: 'toxin', l: 'Botulinum toxin, cast, practice' }, { v: 'sdr', l: 'Selective dorsal rhizotomy' }, { v: 'whole', l: 'Drug by mouth or baclofen pump' }, { v: 'short', l: 'A few days of diazepam' }, { v: 'leave', l: 'Leave the tone alone' },
];
const TONE_KIDS: { p: Pattern; t: string; tool: ToneTool; why: string }[] = [
  { p: 'hemi', t: 'uses the weaker hand only when reminded. Tone is mild. Wants to button a coat.', tool: 'train', why: 'The hand needs practice, not a weaker muscle. Constraint and two-handed training are both on the green list.' },
  { p: 'hemi', t: 'walks on the toes of one foot. The calf is short and catches on a fast stretch.', tool: 'toxin', why: 'One muscle is in the way: treat that muscle. A cast about 4 weeks later and practice keep the gain.' },
  { p: 'di', t: 'walks alone, legs strong but stiff from hip to ankle. Arms nearly free.', tool: 'sdr', why: 'Stiffness of both whole legs in a child who walks, with good strength: the setting in which cutting selected sensory roots helps. It cannot be undone, so a specialist team selects.' },
  { p: 'di', t: 'stands and transfers by locking stiff knees. No pain, care is easy.', tool: 'leave', why: 'This child stands on the stiffness. Take it away and standing may go too. Train strength and look again in 6 months.' },
  { p: 'quad', t: 'is stiff in every limb. Washing and dressing hurt, and nights are broken.', tool: 'whole', why: 'The tone is everywhere and it causes pain: a drug by mouth, or a pump if that fails or sedates. Never stop baclofen suddenly.' },
  { p: 'quad', t: 'had a hip operation this morning and has painful spasms.', tool: 'short', why: 'A short spell with a known end: diazepam is made for this. Watch breathing and sleepiness, and plan the stop date.' },
  { p: 'quad', t: 'has one tight adductor group that makes diaper changes hard. The other limbs are manageable.', tool: 'toxin', why: 'Four limbs are involved, but one muscle group is the problem. Treat the problem, not the label. Watch swallowing: spread is more dangerous at level V.' },
];
export function makeTone(seed: number) { const R = rng(seed * 47 + 11); const k = TONE_KIDS[(seed * 3 + 2) % TONE_KIDS.length]; return { name: nameOf(seed, 21), age: between(R, 4, 9), side: (R() < 0.5 ? 'right' : 'left') as 'right' | 'left', ...k }; }
/** Label ranges for onabotulinumtoxinA from 2 years. */
export function botox(kg: number, limb: 'arm' | 'leg') {
  const [a, b, cap] = limb === 'leg' ? [4, 8, 300] : [3, 6, 200];
  return { lo: Math.round(Math.min(cap, a * kg)), hi: Math.round(Math.min(cap, b * kg)), cap, capped: b * kg > cap, total: Math.round(Math.min(340, 10 * kg)) };
}

export const TESTS: SelfTest[] = [
  ['corrected age: born at 32 weeks, 16 weeks old', correctedWeeks(32, 16), 8, 0.001],
  ['corrected age: born at 28 weeks, 39 weeks old', correctedWeeks(28, 39), 27, 0.001],
  ['migration: head 40 wide, 12 outside the edge', migration(100, 128, 140), 30, 0.001],
  ['absence: 11 of 100 days', absencePct(11, 100), 11, 0.001],
  ['absence room left after 9 days in a 180-day year', absence(100, { flare: 9, visits: 0, mild: 0, worry: 0, other: 0 }, {}).room, 8, 0.001],
  ['nirsevimab at 4.9 kg', nirsevimab(4.9, false), 50, 0.001],
  ['nirsevimab at 5 kg', nirsevimab(5, false), 100, 0.001],
  ['nirsevimab second season', nirsevimab(9, true), 200, 0.001],
  ['iron at 3 kg', ironDose(3), 6, 0.001],
  ['motor curve level I at 4.8 years is 90% of 87.7', gmfm(0, 4.8), 78.93, 0.01],
  ['emergency rate ratio after 8 months of gap', erRatio(8), 1.718, 0.001],
  ['diabetes gap: half still out at 8 months', stillOut('t1', 8), 50, 0.1],
  ['sickle cell gap: 12% still out at 6 months', stillOut('scd', 6), 12, 0.1],
  ['toxin leg dose at 20 kg, upper end', botox(20, 'leg').hi, 160, 0.001],
  ['toxin leg dose at 50 kg is capped', botox(50, 'leg').hi, 300, 0.001],
];
