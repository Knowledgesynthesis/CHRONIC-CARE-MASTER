import type { SelfTest } from './types';
import { clamp } from '../longrun';
import { rng } from '../skin';

// The plan and the person: talking, habits, sick days, storms. Pure functions, no React.
export { clamp };
export const r1 = (v: number) => Math.round(v * 10) / 10;
export const pick = <T,>(R: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
/** Neighboring seeds must not give look-alike people, so stir them first. */
export const stir = (seed: number, k: number) => Math.floor(Math.abs(Math.sin(seed * 127.1 + k * 311.7)) * 1e9);
export function shuffle<T>(R: () => number, a: readonly T[]): T[] {
  const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(R() * (i + 1))); [b[i], b[j]] = [b[j], b[i]]; } return b;
}

/* ───────── 1. teach-back: four turns of talk ───────── */
export interface Turn { points: number; plain: number; order: number; show: number; check: number }
export interface TalkOption { say: string; eff: Partial<Turn>; why: string }
export interface Talk { id: string; name: string; who: string; core: string[]; turns: { ask: string; options: TalkOption[] }[] }
/** Teaching model. Kessels 2003: 40 to 80% is lost at once, almost half of what is kept is wrong, and more points mean a smaller share kept. */
export function recall(t: Turn) {
  const points = clamp(Math.round(t.points), 1, 14);
  const share = clamp(0.62 - 0.035 * (points - 3) + 0.1 * t.plain + 0.08 * t.order + 0.1 * t.show, 0.2, 0.9);
  const kept = share * points; const wrongShare = clamp(0.45 - 0.08 * t.plain - 0.08 * t.show, 0.15, 0.6);
  const fixed = t.check > 0; // teach-back finds what went wrong, and it is said again another way
  const wrong = fixed ? kept * wrongShare * 0.25 : kept * wrongShare;
  const right = fixed ? Math.min(points, kept - wrong + (points - kept) * 0.5) : kept - wrong;
  const R = Math.round(right), W = Math.min(points - R, Math.round(wrong));
  return { points, right: R, wrong: W, lost: points - R - W, pct: Math.round((100 * R) / points) };
}
export const TURN0: Turn = { points: 3, plain: 0, order: 0, show: 0, check: 0 };
export const addTurn = (picks: (TalkOption | undefined)[]): Turn => picks.reduce<Turn>((a, p) => (p ? { points: a.points + (p.eff.points ?? 0), plain: a.plain + (p.eff.plain ?? 0), order: a.order + (p.eff.order ?? 0), show: a.show + (p.eff.show ?? 0), check: a.check + (p.eff.check ?? 0) } : a), { ...TURN0 });
export const TALKS: Talk[] = [
  {
    id: 'spacer', name: 'Orange inhaler, age 4', who: 'Mateo is 4. His mother speaks English and Spanish and works nights. He starts a daily controller inhaler with a spacer and mask.',
    core: ['Every morning and night, also when he is well', 'Always through the spacer and mask', 'Come at once if the blue inhaler does not help'],
    turns: [
      { ask: 'Open the talk.', options: [
        { say: '“Asthma is a chronic inflammatory disorder of the airways. Let me go over the pathophysiology.”', eff: { points: 4, plain: -1 }, why: 'Four extra points in words she would never use. Each one pushes another out.' },
        { say: '“What do you already know about the orange inhaler?”', eff: { order: 1 }, why: 'Ask first. You add only what is missing, and wrong ideas show at the start.' },
        { say: '“Here is a leaflet. Read it at home and call if anything is unclear.”', eff: { points: 5 }, why: 'Written words help after a talk. In place of one they are a longer list.' }] },
      { ask: 'Say the plan.', options: [
        { say: '“Three things today. One: morning and night, also when he is well.”', eff: { order: 1, plain: 1 }, why: 'Count the points and name them. Sorting by headings raises recall.' },
        { say: '“Administer 2 actuations twice daily for prophylaxis.”', eff: { plain: -1 }, why: 'Five hard words. “Twice daily” has been read as two at one time.' },
        { say: '“This one, and the blue one, and rinse, and clean the spacer weekly, and avoid dust, and get the flu shot.”', eff: { points: 5 }, why: 'All true. Told together, the two that matter get lost. Put the rest on paper or at the next visit.' }] },
      { ask: 'Make it stick.', options: [
        { say: '“It is all in the visit summary on the portal.”', eff: {}, why: 'It may help later. Nothing changes in the room.' },
        { say: 'Take out a spacer, do it with him, then hand it over: “Now you.”', eff: { show: 2 }, why: 'Show, then watch. People who can say a dose often still go wrong with their hands.' },
        { say: 'A small drawing: sun and moon, orange inhaler next to the toothbrush.', eff: { show: 1, plain: 1 }, why: 'A simple picture tied to one action helps recall and gives the habit a cue.' }] },
      { ask: 'Close the talk.', options: [
        { say: '“Do you understand?”', eff: {}, why: 'Almost everyone says yes. You learn nothing.' },
        { say: '“Any questions?”', eff: {}, why: 'Polite, but silence is not understanding.' },
        { say: '“I want to check that I explained this well. What will you tell his grandmother tonight?”', eff: { check: 1 }, why: 'Teach-back. The test is of your words, not of her. Say again, another way, what did not come across.' }] },
    ],
  },
  {
    id: 'scale', name: 'Scale and water pill, age 72', who: 'Mr. Okafor is 72 and has heart failure. He reads slowly and has new glasses on order. He goes home with a scale.',
    core: ['Weigh each morning after the toilet, and write it down', 'Up 3 lb in a day or 5 lb in a week: call', 'Vomiting or diarrhea: call before the water pill'],
    turns: [
      { ask: 'Open the talk.', options: [
        { say: '“You have reduced ejection fraction with volume overload.”', eff: { points: 3, plain: -1 }, why: 'Three new ideas and no action.' },
        { say: '“You must stop eating salt or you will be back in here.”', eff: { points: 2 }, why: 'A threat closes the ear. It also adds a topic you have not planned for.' },
        { say: '“What worries you most about going home?”', eff: { order: 1 }, why: 'His worry decides what he can hear. Answer it first.' }] },
      { ask: 'Say the plan.', options: [
        { say: '“Take furosemide 40 mg PO daily and titrate to dry weight.”', eff: { plain: -1 }, why: '“Titrate” and “dry weight” need an explanation of their own.' },
        { say: '“Two numbers: 3 pounds in a day, 5 pounds in a week. Then you call.”', eff: { order: 1, plain: 1 }, why: 'Two numbers and one action.' },
        { say: '“Weigh, limit fluid, limit salt, exercise, raise your legs, watch your breathing, take nine tablets.”', eff: { points: 5 }, why: 'Seven duties. The share he keeps falls with each one.' }] },
      { ask: 'Make it stick.', options: [
        { say: 'Write the two numbers in large print on a card for the scale.', eff: { show: 2 }, why: 'It stands where the action happens and works without glasses.' },
        { say: 'Print the six-page heart failure booklet.', eff: { points: 3 }, why: 'Useful for some. For him it hides the two numbers.' },
        { say: '“Your daughter can look it up.”', eff: {}, why: 'Invite her to the talk instead, if he wants that.' }] },
      { ask: 'Close the talk.', options: [
        { say: '“Tomorrow the scale says 4 pounds more than today. What do you do?”', eff: { check: 1 }, why: 'Teach-back with a real morning. It tests the use of the number, not the memory of it.' },
        { say: '“Is that all clear?”', eff: {}, why: 'A yes or no question. He will say yes.' },
        { say: '“You will be fine.”', eff: {}, why: 'Kind, and empty. Nothing was checked.' }] },
    ],
  },
  {
    id: 'teen', name: 'Seizure medicine, age 15', who: 'Aaliyah is 15 and starts a seizure medicine. Her father does most of the talking.',
    core: ['One tablet at breakfast and one at supper', 'Never stop it alone, even when well', 'Thrown up within 30 minutes: one repeat, then call'],
    turns: [
      { ask: 'Open the talk.', options: [
        { say: 'Turn to her: “What would you like to be able to do this year?”', eff: { order: 1 }, why: 'The plan is hers. Driving, sleepovers or sport will be the reason she takes it.' },
        { say: 'Turn to her father: “She needs to take this twice a day.”', eff: { points: 1 }, why: 'She hears that it is his job. At 15 it is becoming hers.' },
        { say: '“Epilepsy is a tendency to unprovoked seizures. There are several syndromes.”', eff: { points: 3, plain: -1 }, why: 'True, and not today’s need.' }] },
      { ask: 'Say the plan.', options: [
        { say: '“It is BID dosing with a half-life of around 7 hours.”', eff: { plain: -1, points: 1 }, why: 'Abbreviations are for charts.' },
        { say: '“Breakfast and supper. If you throw it up within half an hour, take it once more. Twice: call us.”', eff: { plain: 1, order: 1 }, why: 'Two cues she already has, and one clear rule for a bad day.' },
        { say: '“Just do not miss any.”', eff: {}, why: 'No cue, no plan for the day it happens, and a hint of blame.' }] },
      { ask: 'Make it stick.', options: [
        { say: 'Give a list of all 31 side effects.', eff: { points: 5 }, why: 'Say the two that need a call. Give the rest in writing.' },
        { say: '“Your dad will remind you.”', eff: {}, why: 'A reminder that belongs to someone else stops when he is away.' },
        { say: 'She sets two phone alarms and names them herself.', eff: { show: 2 }, why: 'Her phone, her words, done before she leaves the room.' }] },
      { ask: 'Close the talk.', options: [
        { say: '“Any questions for me?”', eff: {}, why: 'With a parent in the room most teenagers have none.' },
        { say: '“You are at a sleepover and feel sick after the tablet. Talk me through it.”', eff: { check: 1 }, why: 'Teach-back in a scene from her life, and asked of her.' },
        { say: '“Tell me the mechanism of action.”', eff: { plain: -1 }, why: 'A school test. She needs the plan, not the mechanism.' }] },
    ],
  },
];

/* ───────── 1b. goal maker ───────── */
export interface Wish { id: string; name: string; who: string; wish: string; cap: number; busy: number; whats: { l: string; load: number; unit: string }[]; whens: { l: string; cue: number }[]; wheres: { l: string; fit: number }[] }
export const WISHES: Wish[] = [
  { id: 'walk', name: 'Denise, 58', who: 'Bus driver, COPD, stopped smoking last year.', wish: '“I should get fitter.”', cap: 15, busy: 0.12,
    whats: [{ l: 'Exercise more', load: 6, unit: '' }, { l: 'Walk 10 minutes', load: 10, unit: 'min' }, { l: 'Walk 45 minutes', load: 45, unit: 'min' }],
    whens: [{ l: 'When I have time', cue: 0 }, { l: 'After I park the bus', cue: 2 }, { l: 'At 5:30 in the morning', cue: 1 }],
    wheres: [{ l: 'Somewhere nice', fit: 0 }, { l: 'Round the depot, flat', fit: 2 }, { l: 'The hill behind the house', fit: 0 }] },
  { id: 'drink', name: 'Theo, 9, and his aunt', who: 'He lives with his aunt. Three sweet drinks a day.', wish: '“He has to eat healthier.”', cap: 1.2, busy: 0.08,
    whats: [{ l: 'Eat healthier', load: 1, unit: '' }, { l: 'Water in place of one soda', load: 1, unit: 'swap' }, { l: 'No sugar at all from today', load: 4, unit: 'swaps' }],
    whens: [{ l: 'At supper', cue: 2 }, { l: 'On most days', cue: 0 }, { l: 'Whenever he asks', cue: 1 }],
    wheres: [{ l: 'At home, jug on the table', fit: 2 }, { l: 'Everywhere', fit: 0 }, { l: 'At school', fit: 1 }] },
  { id: 'pills', name: 'Ray, 44', who: 'Warehouse nights, high blood pressure, two tablets.', wish: '“I will try to remember my pills.”', cap: 2, busy: 0.15,
    whats: [{ l: 'Be better with pills', load: 1, unit: '' }, { l: 'Take both tablets together', load: 1, unit: 'step' }, { l: 'Take them, measure twice, log in an app', load: 5, unit: 'steps' }],
    whens: [{ l: 'Every morning', cue: 1 }, { l: 'When I hang up my work keys', cue: 2 }, { l: 'When I think of it', cue: 0 }],
    wheres: [{ l: 'From the bottle in the bathroom', fit: 1 }, { l: 'Wherever I am', fit: 0 }, { l: 'Pill box under the key hook', fit: 2 }] },
];
export interface GoalPick { what: number; when: number; where: number; days: number; back: boolean }
export const GOAL0: GoalPick = { what: 0, when: 0, where: 0, days: 7, back: false };
/** How sure this person would be, 1 to 10. A teaching model: load against capacity, a cue, a place, a plan for the bad day. */
export function sure(w: Wish, g: GoalPick) {
  const a = w.whats[g.what] ?? w.whats[0], b = w.whens[g.when] ?? w.whens[0], c = w.wheres[g.where] ?? w.wheres[0];
  const over = Math.max(0, a.load / Math.max(0.1, w.cap) - 0.7);
  const v = 5.2 - 2.4 * over + (a.unit ? 0.6 : -1.2) + 0.9 * b.cue + 0.5 * c.fit + (g.back ? 0.9 : 0) - 0.3 * Math.max(0, g.days - 5);
  return Math.round(clamp(v, 1, 10));
}
/** The rule: 7 or more, go. Under 7, change the plan and ask again. */
export const goRule = (n: number) => n >= 7;
export function missing(w: Wish, g: GoalPick): string[] {
  const a = w.whats[g.what] ?? w.whats[0], b = w.whens[g.when] ?? w.whens[0], c = w.wheres[g.where] ?? w.wheres[0]; const o: string[] = [];
  if (!a.unit) o.push('What exactly? You cannot tick this off.'); else if (a.load > w.cap * 1.3) o.push('Too big for this week. Cut it until it looks almost too easy.');
  if (b.cue === 0) o.push('When? Tie it to something that already happens.'); else if (b.cue === 1) o.push('A clock time or a loose moment is weaker than an event that already happens.');
  if (c.fit === 0) o.push('Where? The place should make it easy.');
  if (!g.back) o.push('What if the day goes wrong? Add an if-then plan.');
  if (g.days > 5) o.push(`${g.days} days a week leaves no room for a bad day.`);
  return o;
}
/** Four weeks of days: 0 rest, 1 done, 2 missed. */
export function month(w: Wish, g: GoalPick, seed: number): number[] {
  const R = rng(stir(seed, 3)); const s = sure(w, g); const p = clamp(0.1 + 0.085 * s - w.busy + (g.back ? 0.05 : 0), 0.05, 0.96);
  const days = clamp(Math.round(g.days), 1, 7); return Array.from({ length: 28 }, (_, i) => ((((i % 7) * days) % 7) < days ? (R() < p ? 1 : 2) : 0));
}

/* ───────── 1c. plain words ───────── */
/** Syllables by vowel groups with a silent-e rule: good to about one in ten words. */
export function syl(word: string) {
  const w = word.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return /\d/.test(word) ? 1 : 0; if (w.length <= 3) return 1;
  const m = w.replace(/(?:[^laeiouy]es|[^t]ed|[^laeiouy]e)$/, (x) => x[0]).replace(/^y/, '').match(/[aeiouy]{1,2}/g); return Math.max(1, m?.length ?? 1);
}
export function grade(text: string) {
  const sents = Math.max(1, (text.match(/[.!?](?=\s|$)/g) ?? []).length); const words = text.split(/\s+/).filter((x) => /[a-z0-9]/i.test(x)); const n = Math.max(1, words.length);
  const s = words.reduce((a, w) => a + syl(w), 0); return { words: words.length, sents, syl: s, grade: clamp(fk(n / sents, s / n), 0, 20) };
}
/** Flesch-Kincaid grade level. */
export const fk = (wordsPerSentence: number, sylPerWord: number) => 0.39 * wordsPerSentence + 11.8 * sylPerWord - 15.59;
export interface Swap { hard: string; easy: string }
export interface Leaflet { topic: string; parts: (string | Swap)[]; cut: number[] }
const W = (hard: string, easy: string): Swap => ({ hard, easy });
/** parts: text and swaps; cut: the index after which a long sentence can end. A part starting with "& " is a joining word that goes when the sentence is cut. */
export const LEAFLETS: Leaflet[] = [
  { topic: 'Asthma, a child', parts: [W('Administer', 'Give'), W('the prophylactic inhaler', 'the orange puffer'), W('twice daily', 'each morning and night'), '& and', W('discontinue exposure to', 'stay away from'), W('environmental tobacco products', 'smoke'), '& and', W('seek immediate medical attention', 'go to the emergency room'), 'if', W('respiratory difficulty', 'hard breathing'), W('persists following', 'goes on after'), 'the blue one'], cut: [3, 6] },
  { topic: 'Heart failure', parts: [W('Monitor', 'Check'), 'your weight', W('on a daily basis', 'each morning'), '& and', W('notify your physician', 'call us'), 'if it', W('increases by greater than', 'goes up more than'), '3 pounds in a day', '& because', W('fluid accumulation', 'extra water'), W('precipitates', 'makes'), W('respiratory symptoms', 'it hard to breathe')], cut: [3, 8] },
  { topic: 'Diabetes, a sick day', parts: [W('Continue', 'Keep on with'), W('insulin administration', 'your insulin'), W('irrespective of oral intake', 'even if you do not eat'), '& and', W('evaluate', 'check'), W('capillary glucose', 'your sugar'), W('at regular intervals', 'every 2 hours'), '& and', W('communicate with', 'call'), 'the clinic if', W('emesis', 'throwing up'), W('is prolonged', 'lasts 2 hours')], cut: [3, 7] },
  { topic: 'Antibiotic, a toddler', parts: [W('Utilize', 'Use'), W('the calibrated oral device', 'the syringe'), '& to', W('administer', 'give'), '5 mL', W('three times daily', 'at breakfast, lunch and bed'), '& and', W('complete the entire duration of therapy', 'finish all 7 days'), W('notwithstanding clinical improvement', 'even if he is well')], cut: [2, 6] },
  { topic: 'Blood pressure tablet', parts: [W('This medication', 'This pill'), W('may precipitate orthostatic dizziness', 'can make you dizzy when you stand'), '& so', W('transition gradually', 'get up slowly'), W('from recumbent positions', 'from bed'), '& and', W('refrain from operating a vehicle', 'do not drive'), W('subsequent to', 'after'), W('the initial administration', 'the first dose')], cut: [2, 5] },
];
export function sentence(l: Leaflet, on: Set<number>, cut: boolean) {
  const out: string[] = []; let cap = false;
  l.parts.forEach((p, i) => {
    let t = typeof p === 'string' ? p : on.has(i) ? p.easy : p.hard;
    if (t.startsWith('& ')) { if (cut && l.cut.includes(i)) { out[out.length - 1] += '.'; cap = true; return; } t = t.slice(2); }
    if (cap) { t = t[0].toUpperCase() + t.slice(1); cap = false; } out.push(t);
  });
  return `${out.join(' ')}.`;
}

/* ───────── 1d. visit agenda ───────── */
export type Slot = 'today' | 'team' | 'later';
export interface Item { id: string; text: string; min: number; best: Slot; why: string; kind: 'danger' | 'want' | 'other' }
const DANGERS: Omit<Item, 'kind' | 'best'>[] = [
  { id: 'chest', text: 'Tight chest on the stairs since last week', min: 7, why: 'New and with effort. It cannot wait, even though it came up last.' },
  { id: 'mood', text: '“Some days I do not see the point”', min: 8, why: 'Ask directly today about thoughts of suicide. Then a safety plan before the person leaves.' },
  { id: 'fall', text: 'Fell twice this month, dizzy on standing', min: 6, why: 'New falls with a possible drug cause: stand-up blood pressure and the tablet list today.' },
  { id: 'loss', text: 'Lost 14 lb without trying', min: 6, why: 'Unplanned weight loss needs a first look today and tests on the way out.' },
  { id: 'foot', text: 'A sore on the foot that he cannot feel', min: 5, why: 'A foot ulcer with numbness is looked at today, shoes and socks off.' },
];
const WANTS: Omit<Item, 'kind' | 'best'>[] = [
  { id: 'sleep', text: 'Wants to sleep better: “that is why I came”', min: 5, why: 'It is the reason for the visit. Leave it out and the visit failed in the eyes of the person.' },
  { id: 'knee', text: 'Knee pain stops the walks: “my main thing”', min: 5, why: 'It is first on the person’s list, and it blocks the plan for everything else.' },
  { id: 'side', text: 'Thinks a new tablet causes a cough: “I want off it”', min: 4, why: 'It is what the person wants, and a drug nobody takes does no work.' },
  { id: 'school', text: 'The school refuses to give the inhaler: “please fix it”', min: 4, why: 'The parent’s first wish, and one form solves it.' },
];
const OTHERS: Item[] = [
  { id: 'eye', text: 'Yearly eye check is due', min: 3, best: 'team', kind: 'other', why: 'A standing order: the team books it. No doctor time is needed.' },
  { id: 'vax', text: 'Flu shot', min: 3, best: 'team', kind: 'other', why: 'The nurse gives it before or after you.' },
  { id: 'refill', text: 'Refills for five drugs', min: 3, best: 'team', kind: 'other', why: 'One yearly renewal through the team, all on one date.' },
  { id: 'form', text: 'Form for work', min: 4, best: 'team', kind: 'other', why: 'Staff fill in the known parts. You sign later.' },
  { id: 'tech', text: 'Check the inhaler technique', min: 4, best: 'team', kind: 'other', why: 'Nurse or pharmacist, with a placebo device, today or by video.' },
  { id: 'lipid', text: 'Talk over the cholesterol result (not urgent)', min: 5, best: 'later', kind: 'other', why: 'It matters over ten years, not this week. Give it a date.' },
  { id: 'wart', text: 'Wart on a finger for a year', min: 5, best: 'later', kind: 'other', why: 'Harmless and slow. Book it or give a leaflet.' },
  { id: 'diet', text: 'Would like to talk about food', min: 8, best: 'later', kind: 'other', why: 'It deserves its own visit, or a dietitian. Eight squeezed minutes help nobody.' },
  { id: 'bp', text: 'Home blood pressure 138/84', min: 5, best: 'later', kind: 'other', why: 'Slightly over goal and stable. Two weeks of home values, then a phone visit.' },
];
export interface Agenda { seed: number; who: string; items: Item[] }
export function agenda(seed: number): Agenda {
  const R = rng(stir(seed, 11)); const who = pick(R, ['Mrs. Alvarez, 67, diabetes and heart failure', 'Mr. Chen, 74, COPD', 'Ms. Brooks, 39, asthma and a job in a bakery', 'Mr. Haddad, 56, high blood pressure and diabetes', 'Ms. Lindqvist, 48, rheumatoid arthritis']);
  const d = pick(R, DANGERS), w = pick(R, WANTS.filter((x) => x.id !== 'school')); const o = shuffle(R, OTHERS); const team = o.filter((x) => x.best === 'team').slice(0, 2), later = o.filter((x) => x.best === 'later').slice(0, 1);
  const rest = shuffle(R, [{ ...w, best: 'today' as Slot, kind: 'want' as const }, ...team, ...later]);
  return { seed, who, items: [...rest, { ...d, best: 'today', kind: 'danger' }] }; // the danger comes last, at the door handle
}
export const VISIT = 15; export const OPENING = 1; export const CLOSING = 2;
export function visit(a: Agenda, put: Record<string, Slot | undefined>) {
  const today = a.items.filter((i) => put[i.id] === 'today'); const used = OPENING + CLOSING + today.reduce((s, i) => s + i.min, 0);
  const right = a.items.filter((i) => put[i.id] === i.best).length; return { today, used, over: Math.max(0, used - VISIT), right, all: a.items.every((i) => put[i.id]) };
}

/* ───────── 2a. steps, minutes, sitting ───────── */
export const PALUCH: [number, number, number, number][] = [[3553, 1, 1, 1], [5801, 0.6, 0.51, 0.71], [7842, 0.55, 0.49, 0.62], [10901, 0.47, 0.39, 0.57]];
export type AgeBand = 'all' | 'young' | 'old';
const REF: Record<AgeBand, number> = { all: 3553, young: 5000, old: 3000 }; const MID: Record<AgeBand, number> = { all: 4800, young: 5900, old: 4300 };
const rawRisk = (steps: number, band: AgeBand) => 0.47 + 0.63 / (1 + (clamp(steps, 0, 20000) / MID[band]) ** 5);
/** Teaching curve near the published quartiles (Paluch 2022) and the 2,000 against 7,000 step comparison (Ding 2025).
 *  Relative risk of death against the lowest group of that age band. */
export const stepRisk = (steps: number, band: AgeBand) => rawRisk(steps, band) / rawRisk(REF[band], band);
/** Percent lower risk when steps go from a to b. */
export const stepGain = (a: number, b: number, band: AgeBand) => 100 * (1 - stepRisk(b, band) / stepRisk(a, band));
export const FLAT: Record<AgeBand, [number, number]> = { all: [5000, 7000], young: [8000, 10000], old: [6000, 8000] };
export const metMin = (met: number, minutes: number) => met * minutes;
/** Minutes that count as moderate: one vigorous minute is worth two. */
export const modEq = (moderate: number, vigorous: number) => moderate + 2 * vigorous;
export const SIT = { restLow: 1.27, sitLow: 1.59, sitHigh: 1.04, restHigh: 1 };
/** Steps over a year when a person adds `add` steps every two weeks up to the target. */
export function climb(from: number, to: number, add: number): [number, number][] { return Array.from({ length: 53 }, (_, w) => [w, Math.min(Math.max(from, to), from + add * Math.floor(w / 2))]); }

/* ───────── 2b. habit loop ───────── */
export type Size = 'tiny' | 'fair' | 'big'; export type Cue = 'event' | 'clock' | 'none'; export type Slip = 'on' | 'double' | 'quit';
export interface HabitSet { size: Size; cue: Cue; slip: Slip; hard: boolean }
export interface HabitDay { d: number; done: boolean; auto: number; quit: boolean }
/** Share of the plateau reached: exponential approach, 95% at `d95` days (Lally: median 66). */
export const autoAt = (days: number, d95 = 66) => 1 - Math.exp((-3 * Math.max(0, days)) / Math.max(1, d95));
export const D95: Record<Size, number> = { tiny: 45, fair: 66, big: 120 };
/** One run of days. Each day done moves automaticity toward its ceiling; a single gap costs almost nothing, a run of gaps does. */
export function habitRun(s: HabitSet, seed: number, n = 84): HabitDay[] {
  const R = rng(stir(seed, 21)); const k = 3 / (D95[s.size] * (s.cue === 'event' ? 1 : s.cue === 'clock' ? 1.2 : 1.7)); const out: HabitDay[] = []; let a = 0, gap = 0, quit = false;
  for (let d = 1; d <= n; d++) {
    const trip = s.hard && d >= 36 && d <= 42; const base = { tiny: 0.88, fair: 0.72, big: 0.42 }[s.size] + { event: 0.06, clock: -0.02, none: -0.22 }[s.cue];
    const p = clamp(base + 0.3 * a - (trip ? 0.55 : 0) - (s.slip === 'double' ? 0.06 * Math.min(3, gap) : 0), 0.03, 0.98); const u = R(); const done = !quit && u < p;
    if (done) { a += k * (1 - a); gap = 0; } else { gap += 1; if (gap > 1) a *= 0.985; }
    if (!done && s.slip === 'quit' && gap >= 2 && d > 3) quit = true;
    out.push({ d, done, auto: a, quit });
  }
  return out;
}

/* ───────── 2c. weight over five years ───────── */
export interface Keep { contact: boolean; move: boolean; weigh: boolean; drug: 'none' | 'stop' | 'stay' }
/** Share of the loss still kept, years after the end of the program. No support: more than half back at 2 years, more than 80% at 5 (Hall 2018).
 *  All three supports: about half kept, as in Look AHEAD. */
export function keptShare(k: Pick<Keep, 'contact' | 'move' | 'weigh'>, years: number) {
  const f = 0.12 + (k.contact ? 0.2 : 0) + (k.move ? 0.12 : 0) + (k.weigh ? 0.08 : 0); return f + (1 - f) * Math.exp(-Math.max(0, years) / 2);
}
/** Weight at month m. Months 0 to 12: the loss. After that: keeping it, or a drug stopped at month 12 (0.4 kg a month back, BMJ 2026). */
export function weightAt(start: number, lossPct: number, k: Keep, m: number) {
  const loss = (start * lossPct) / 100; if (m <= 12) return start - loss * (1 - Math.exp((-3 * m) / 9)) / (1 - Math.exp(-4));
  const after = m - 12; if (k.drug === 'stay') return start - loss;
  if (k.drug === 'stop') { const pull = 0.4 - (k.contact ? 0.08 : 0) - (k.move ? 0.05 : 0) - (k.weigh ? 0.03 : 0); const f = 0.12 + (k.contact ? 0.2 : 0) + (k.move ? 0.12 : 0) + (k.weigh ? 0.08 : 0); return start - Math.max(loss * f * 0.6, loss - pull * after); }
  return start - loss * keptShare(k, after / 12);
}

/* ───────── 3a. sick card ───────── */
export type Rule = 'pause' | 'never' | 'call' | 'keep' | 'food';
export interface Drug { id: string; name: string; rule: Rule; say: string; dry: number; child?: boolean }
export const DRUGS: Drug[] = [
  { id: 'insulin', name: 'Insulin', rule: 'never', say: 'Never stop it. The dose may go up or down. Check glucose and ketones by your diabetes plan.', dry: 0, child: true },
  { id: 'steroid', name: 'Daily steroid tablets (over 3 to 4 weeks)', rule: 'never', say: 'Never stop it. Take the sick-day dose. Cannot keep it down: injection and emergency care.', dry: 0, child: true },
  { id: 'seizure', name: 'Seizure medicine', rule: 'never', say: 'Do not skip. Thrown up within 30 minutes: give it once more when sips stay down. Thrown up again: do not repeat, call neurology.', dry: 0, child: true },
  { id: 'transplant', name: 'Transplant medicine', rule: 'call', say: 'Do not stop it by yourself. Call the transplant team the same day: vomiting and diarrhea change the level.', dry: 0.1, child: true },
  { id: 'metformin', name: 'Metformin', rule: 'pause', say: 'Pause until you eat and drink normally for 24 to 48 hours.', dry: 0.05, child: true },
  { id: 'sglt2', name: 'SGLT2 inhibitor (-gliflozin)', rule: 'pause', say: 'Pause when not eating or drinking. Risk: ketoacidosis with a glucose that looks fine.', dry: 0.35 },
  { id: 'raas', name: 'ACE inhibitor, ARB or ARNI', rule: 'pause', say: 'Pause while dry. The kidney needs this pressure control when volume is low.', dry: 0.4, child: true },
  { id: 'diuretic', name: 'Water pill', rule: 'pause', say: 'Pause while losing fluid. With heart failure, call the clinic the same day and keep weighing.', dry: 0.6 },
  { id: 'nsaid', name: 'Ibuprofen, naproxen (NSAID)', rule: 'pause', say: 'Do not take while dry. Use acetaminophen by the label for fever.', dry: 0.45, child: true },
  { id: 'su', name: 'Sulfonylurea (glipizide, glimepiride)', rule: 'food', say: 'No food, no tablet: glucose can go too low. Check it.', dry: 0 },
  { id: 'glp1', name: 'GLP-1 drug, weekly', rule: 'food', say: 'If vomiting on the day it is due, wait and call. It slows the stomach.', dry: 0.15, child: true },
  { id: 'lithium', name: 'Lithium', rule: 'call', say: 'Call the same day. The blood level rises when the body is dry.', dry: 0 },
  { id: 'controller', name: 'Asthma or COPD controller inhaler', rule: 'keep', say: 'Keep going. Follow the asthma or COPD action plan.', dry: 0, child: true },
  { id: 'statin', name: 'Statin', rule: 'keep', say: 'A few missed days do no harm. Start again when you eat.', dry: 0 },
];
export interface Person { id: string; name: string; who: string; kg: number; child: boolean; drugs: string[]; weak?: 'transplant' | 'spleen' | 'chemo'; }
export const PEOPLE: Person[] = [
  { id: 'rosa', name: 'Rosa, 71', who: 'Type 2 diabetes, high blood pressure and heart failure. 78 kg.', kg: 78, child: false, drugs: ['metformin', 'sglt2', 'raas', 'diuretic', 'statin'] },
  { id: 'eli', name: 'Eli, 6', who: 'Congenital adrenal hyperplasia. 21 kg.', kg: 21, child: true, drugs: ['steroid'] },
  { id: 'nia', name: 'Nia, 13', who: 'Kidney transplant 3 years ago, seizures. 44 kg.', kg: 44, child: true, drugs: ['transplant', 'seizure', 'raas', 'steroid'], weak: 'transplant' },
  { id: 'sam', name: 'Sam, 34', who: 'Type 1 diabetes and asthma. 72 kg. Takes ibuprofen for his back.', kg: 72, child: false, drugs: ['insulin', 'controller', 'nsaid'] },
];
/** Daily fluid need, Holliday and Segar: 100, 50, 20 mL/kg for the first, second and further 10 kg; adults capped at 2.4 L. */
export function dayFluid(kg: number) { const k = clamp(kg, 1, 200); return Math.min(2400, 100 * Math.min(k, 10) + 50 * clamp(k - 10, 0, 10) + 20 * Math.max(0, k - 20)); }
/** CDC 2003: extra drink for losses: 10 mL/kg for each watery stool, 2 mL/kg for each vomit. For adults a cup (240 mL) for each stool is used here. */
export const lossFluid = (kg: number, child: boolean, stools: number, vomits: number) => (child ? kg * (10 * stools + 2 * vomits) : 240 * stools + 120 * vomits);
export interface FluHour { h: number; stool: number; vomit: number; dry: number; kidney: number; eats: boolean }
/** Three days of stomach flu, hour by hour. dry = percent of body weight lost as water; kidney = strain 0 to 100, a teaching model. */
export function flu(p: Person, drugs: string[], o: { sips: boolean; pause: boolean }, seed = 1): FluHour[] {
  const R = rng(stir(seed, 31)); const out: FluHour[] = []; let ml = 0, kidney = 5; const per = p.child ? 0.8 : 0.4; const need = dayFluid(p.kg) / 24; const on = DRUGS.filter((d) => drugs.includes(d.id));
  const back = 40;
  for (let h = 0; h <= 72; h++) {
    const sick = h < 6 ? 1 : h < 30 ? 0.8 : h < 44 ? 0.4 : 0.08; const vomit = R() < (h < 14 ? 0.32 : h < 26 ? 0.12 : 0.01) ? 1 : 0; const stool = R() < 0.3 * sick ? 1 : 0;
    const eats = h > 46; const dose = on.filter((d) => d.dry > 0 && !(o.pause && (d.rule === 'pause' || d.rule === 'food') && h > 4)).reduce((a, d) => a + d.dry, 0);
    const lost = per * p.kg * (9 * stool + 3 * vomit) + need * (0.8 - 0.05 * Math.min(6, (100 * ml) / (p.kg * 1000))) + (on.some((d) => d.id === 'diuretic' || d.id === 'sglt2') && !(o.pause && h > 4) ? need * 0.35 : 0);
    const drunk = (o.sips ? (vomit ? 0.3 : 0.55 + 0.7 * Math.min(1, h / 30)) : h < back ? 0.4 : 1.25) * need + (o.sips ? per * p.kg * (6 * stool + 1 * vomit) : 0);
    ml = Math.max(0, ml + lost - drunk); const dry = clamp((100 * ml) / (p.kg * 1000), 0, 12);
    const goal = clamp(5 + dry * 6 + dry * dose * 9 + (dry < 1 ? 0 : dose * 4), 0, 100); kidney += (goal - kidney) * 0.12; out.push({ h, stool, vomit, dry, kidney, eats });
  }
  return out;
}
export const dryBand = (pct: number) => (pct < 3 ? 'little or none' : pct <= 9 ? 'mild to moderate' : 'severe');
/** The parts of the card for a set of drugs. */
export function card(drugs: string[]) {
  const on = DRUGS.filter((d) => drugs.includes(d.id)); const by = (...r: Rule[]) => on.filter((d) => r.includes(d.rule));
  return { never: by('never'), pause: by('pause', 'food'), call: by('call'), keep: by('keep') };
}

/* ───────── 3b. steroid cover ───────── */
/** Body surface from weight alone: (4 x kg + 7) / (kg + 90). */
export const bsa = (kg: number) => (4 * kg + 7) / (kg + 90);
/** Median-like weight for age in kg, for the example only. */
export const kgAt = (age: number) => (age < 1 ? 7 : age <= 5 ? 2 * age + 8 : age <= 12 ? 3 * age + 4 : age < 18 ? 40 + (age - 12) * 5 : 72);
/** Emergency hydrocortisone injection in mg. US (Endocrine Society): infant and preschool 25, school age 50, adolescent and adult 100. UK (BSPED): under 1 y 25, 1 to 5 y 50, 6 y and over 100. */
export const shotUS = (age: number) => (age < 6 ? 25 : age < 13 ? 50 : 100);
export const shotUK = (age: number) => (age < 1 ? 25 : age < 6 ? 50 : 100);
/** Sick-day hydrocortisone, UK children: 30 mg/m2 a day in 4 doses, each rounded up to 0.5 mg. */
export function sickDoseChild(kg: number) { const day = 30 * bsa(kg); return { day: r1(day), each: Math.ceil((day / 4) * 2) / 2 }; }
/** US rule for fever in primary adrenal insufficiency: the factor on the usual dose. */
export const feverFactor = (c: number) => (c > 39 ? 3 : c > 38 ? 2 : 1);
/** Cortisol after tablets over 24 h: sum of doses, rise 1 h, half-life 1.7 h. Relative units, teaching model. */
export function cortisol(doses: { h: number; mg: number }[], area: number, t: number) {
  const ka = 2.2, ke = Math.LN2 / 1.7; return doses.reduce((a, d) => { let x = 0; for (const s of [t - d.h, t - d.h + 24]) if (s > 0) x += (d.mg / Math.max(0.2, area)) * (ka / (ka - ke)) * (Math.exp(-ke * s) - Math.exp(-ka * s)); return a + x; }, 0);
}
/** What a healthy gland makes: a morning peak when well, high and flat when ill. */
export const ownCortisol = (t: number, ill: 0 | 1 | 2) => (ill === 0 ? 1.1 + 2.3 * Math.exp(-(((t - 8 + 24) % 24 > 12 ? ((t - 8 + 24) % 24) - 24 : (t - 8 + 24) % 24) ** 2) / 14) : ill === 1 ? 3.6 + 0.5 * Math.cos(((t - 8) / 24) * 2 * Math.PI) : 6 + 0.4 * Math.cos(((t - 8) / 24) * 2 * Math.PI));

/* ───────── 3c. storm kit ───────── */
export interface Need { id: string; who: string; what: string; hours: number; pack: string; fix: number; why: string }
const NEEDS: Omit<Need, 'who'>[] = [
  { id: 'oxygen', what: 'Oxygen concentrator', hours: 0, pack: 'Backup oxygen tank and a registered shelter place', fix: 168, why: 'It stops with the power. Register with the county before the season, tell the power company and the oxygen supplier.' },
  { id: 'feed', what: 'Feeding pump', hours: 6, pack: 'Charged battery and gravity feeding bags', fix: 168, why: 'The battery buys hours. Gravity bags need no power; teach them before the storm.' },
  { id: 'neb', what: 'Nebulizer', hours: 0, pack: 'Inhaler with spacer', fix: 168, why: 'An inhaler with a spacer does the same work with no plug.' },
  { id: 'pump', what: 'Insulin pump and sensor', hours: 48, pack: 'Pens or syringes, strips, a written injection plan', fix: 168, why: 'Pumps run out of charge, and the insulin inside spoils above 98.6 °F.' },
  { id: 'insulin', what: 'Insulin vials and pens', hours: 672, pack: 'Cooling pouch, shade, never next to ice', fix: 672, why: 'Room temperature, 59 to 86 °F, is fine for 28 days. Frozen insulin is thrown away. Hotter than 86 °F it gets weaker.' },
  { id: 'biologic', what: 'Biologic pen from the fridge', hours: 24, pack: 'Ask the pharmacist for its room-temperature days; cooler', fix: 168, why: 'CDC rule: after a day without power refrigerated drugs go, unless the label allows more.' },
  { id: 'cpap', what: 'CPAP', hours: 0, pack: 'Battery pack made for the device', fix: 48, why: 'A few nights without it are unpleasant, seldom dangerous. A battery covers one or two nights.' },
  { id: 'steroid', what: 'Daily hydrocortisone', hours: 72, pack: 'Two weeks of tablets and the injection kit', fix: 336, why: 'The tablets keep, the supply does not. Closed pharmacies are the risk, so refill early.' },
  { id: 'seizure', what: 'Seizure medicine', hours: 72, pack: 'Early 30-day refill and the rescue medicine', fix: 720, why: 'Missed days bring seizures. Florida law lets you refill early under a hurricane warning.' },
  { id: 'warm', what: 'Tablets for blood pressure and heart', hours: 72, pack: 'Early 30-day refill, list in a waterproof bag', fix: 720, why: 'Most tablets do well in the heat of a house, not in a parked car.' },
];
export interface Family { seed: number; name: string; people: string[]; n: number; needs: Need[]; start: number }
const NAMES = ['the Rivera family', 'the Okoye family', 'the Nguyen family', 'the Baptiste family', 'the Kowalski family', 'the Haddad family'];
export function family(seed: number): Family {
  const R = rng(stir(seed, 41)); const kid = Math.floor(2 + R() * 13); const old = Math.floor(66 + R() * 20); const mid = Math.floor(31 + R() * 20); const third = R() < 0.6; const people = [`child, ${kid}`, `parent, ${mid}`, `grandparent, ${old}`, ...(third ? ['baby, 1'] : [])];
  const kidN = pick(R, [['neb'], ['pump', 'insulin'], ['seizure'], ['feed', 'seizure'], ['steroid']]); const oldN = pick(R, [['oxygen', 'warm'], ['cpap', 'warm'], ['insulin', 'warm'], ['warm']]); const midN = pick(R, [['biologic'], [], ['cpap'], ['biologic']]);
  const mk = (ids: string[], who: string) => ids.map((id) => { const x = NEEDS.find((q) => q.id === id) ?? NEEDS[0]; return { ...x, who }; }); const seen = new Set<string>();
  const needs = [...mk(kidN, `child, ${kid}`), ...mk(midN, `parent, ${mid}`), ...mk(oldN, `grandparent, ${old}`)].filter((x) => { if (seen.has(x.id)) return false; seen.add(x.id); return true; });
  return { seed, name: pick(R, NAMES), people, n: people.length, needs, start: pick(R, [0, 1, 2]) };
}
export const water = (people: number, days: number) => people * days;
/** The need that fails first when nothing is packed. */
export const firstFail = (f: Family) => [...f.needs].sort((a, b) => a.hours - b.hours || NEEDS.findIndex((x) => x.id === a.id) - NEEDS.findIndex((x) => x.id === b.id))[0];
/** Hour at which a need fails, given what is packed. Heat halves insulin time only as a warning, not here. */
export const lasts = (n: Need, packed: boolean) => (packed ? Math.max(n.hours, n.fix) : n.hours);
export const span = (h: number) => (h === 0 ? 'at once' : h < 48 ? `after ${h} hours` : `after ${Math.round(h / 24)} days`);

export const TESTS: SelfTest[] = [
  ['pl MET-minutes: 4 METs for 150 min', metMin(4, 150), 600, 0.001],
  ['pl moderate minutes: 60 moderate + 45 vigorous', modEq(60, 45), 150, 0.001],
  ['pl Flesch-Kincaid: 20 words a sentence, 1.8 syllables', fk(20, 1.8), 13.45, 0.001],
  ['pl fluid for 24 h at 23 kg', dayFluid(23), 1560, 0.001],
  ['pl extra fluid: 12 kg, 3 stools, 2 vomits', lossFluid(12, true, 3, 2), 408, 0.001],
  ['pl body surface at 20 kg', bsa(20), 87 / 110, 0.0001],
  ['pl UK sick-day dose at 20 kg: 23.7 mg a day, 6 mg each', sickDoseChild(20).each, 6, 0.001],
  ['pl injection at 6 years, US', shotUS(6), 50, 0], ['pl injection at 6 years, UK', shotUK(6), 100, 0], ['pl injection at 3 years, US', shotUS(3), 25, 0],
  ['pl fever 39.4 triples', feverFactor(39.4), 3, 0],
  ['pl regain: under half kept at 2 years', keptShare({ contact: false, move: false, weigh: false }, 2), 0.4437, 0.001],
  ['pl regain: under 20% kept at 5 years', keptShare({ contact: false, move: false, weigh: false }, 5), 0.1922, 0.001],
  ['pl drug stopped: 6 kg back in 15 months', weightAt(100, 12, { contact: false, move: false, weigh: false, drug: 'stop' }, 27), 94, 0.01],
  ['pl habit: 95% of the plateau at day 66', autoAt(66), 0.9502, 0.001],
  ['pl confidence 7 goes', goRule(7) ? 1 : 0, 1, 0], ['pl confidence 6 waits', goRule(6) ? 1 : 0, 0, 0],
  ['pl water for 4 people, 7 days', water(4, 7), 28, 0],
  ['pl steps 7,842 near the published 0.55', stepRisk(7842, 'all'), 0.55, 0.03],
  ['pl steps 7,000 against 2,000 near the published 0.53', stepRisk(7000, 'all') / stepRisk(2000, 'all'), 0.53, 0.04],
];
