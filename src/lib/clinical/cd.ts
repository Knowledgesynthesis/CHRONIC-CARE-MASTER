import { atZ, zOf, type Sex } from '@/lib/growth';
import { clamp, normals } from '@/lib/longrun';
import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// Children: weight, attention, allergy, growth. Pure functions; every simulated course is a teaching model.
export { clamp };
export const round = (v: number, d = 0) => { const k = 10 ** d; return Number.isFinite(v) ? Math.round(v * k) / k : 0; };
const pickOf = <T>(R: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];
const between = (R: () => number, a: number, b: number) => a + (b - a) * R();
export function shuffle<T>(R: () => number, xs: readonly T[]): T[] { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(R() * (i + 1))); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ───────── BMI classes: CDC 85th and 95th percentile, whole years 2 to 19, straight lines between ───────── */
const P85: Record<Sex, number[]> = {
  boy: [18.2, 17.3, 16.9, 16.8, 17.0, 17.4, 17.9, 18.6, 19.4, 20.2, 21.0, 21.8, 22.6, 23.4, 24.2, 24.9, 25.6, 26.3],
  girl: [18.0, 17.2, 16.8, 16.8, 17.1, 17.6, 18.3, 19.1, 20.0, 20.8, 21.7, 22.5, 23.3, 24.0, 24.6, 25.2, 25.7, 26.1],
};
const P95: Record<Sex, number[]> = {
  boy: [19.3, 18.2, 17.8, 17.9, 18.4, 19.1, 20.0, 21.0, 22.1, 23.2, 24.2, 25.1, 26.0, 26.8, 27.5, 28.2, 28.9, 29.7],
  girl: [19.1, 18.3, 18.0, 18.2, 18.8, 19.6, 20.6, 21.8, 22.9, 24.1, 25.2, 26.2, 27.2, 28.1, 28.9, 29.6, 30.3, 31.0],
};
const at = (t: number[], age: number) => { const x = clamp(age, 2, 19) - 2; const i = Math.min(t.length - 2, Math.floor(x)); return t[i] + (t[i + 1] - t[i]) * (x - i); };
export const p85 = (sex: Sex, age: number) => at(P85[sex], age);
export const p95 = (sex: Sex, age: number) => at(P95[sex], age);
export const bmiOf = (kg: number, cm: number) => kg / Math.pow(Math.max(30, cm) / 100, 2);
export const pct95 = (sex: Sex, age: number, bmi: number) => (100 * bmi) / p95(sex, age);
export type Cls = 'low' | 'usual' | 'over' | 'c1' | 'c2' | 'c3';
export const CLS: Record<Cls, { name: string; hue: number }> = {
  low: { name: 'Low for age', hue: 212 }, usual: { name: 'Under the 85th percentile', hue: 150 }, over: { name: 'Overweight', hue: 48 }, c1: { name: 'Obesity, class 1', hue: 32 }, c2: { name: 'Obesity, class 2 (severe)', hue: 14 }, c3: { name: 'Obesity, class 3 (severe)', hue: 345 },
};
export function clsOf(sex: Sex, age: number, bmi: number): Cls {
  const p = pct95(sex, age, bmi);
  if (p >= 140 || bmi >= 40) return 'c3'; if (p >= 120 || bmi >= 35) return 'c2'; if (p >= 100) return 'c1'; if (bmi >= p85(sex, age)) return 'over';
  if (age >= 5.1 && zOf('bmi', sex, age * 12, bmi) < -1.881) return 'low'; return 'usual';
}
/** What the 2023 AAP guideline asks for at this age and class. */
export function dueFor(age: number, c: Cls): { t: string; why: string; tone: 'do' | 'may' }[] {
  const out: { t: string; why: string; tone: 'do' | 'may' }[] = []; const ob = c === 'c1' || c === 'c2' || c === 'c3'; const sev = c === 'c2' || c === 'c3';
  if (c === 'usual') return [{ t: 'BMI once a year', why: 'For every child from 2 to 18 years.', tone: 'do' }];
  if (c === 'low') return [{ t: 'Look at the last points, ask about illness, food and eating', why: 'A low BMI, or a fast fall from a higher one, needs its own work-up.', tone: 'do' }];
  if (age >= 3) out.push({ t: 'Blood pressure at every visit', why: 'From 3 years with overweight or obesity.', tone: 'do' });
  if (age >= 10 && ob) out.push({ t: 'Lipids, glucose or A1c, ALT', why: 'From 10 years with obesity. If normal, repeat in about 2 years.', tone: 'do' });
  if (age >= 10 && c === 'over') { out.push({ t: 'Lipids', why: 'From 10 years with overweight.', tone: 'do' }); out.push({ t: 'Glucose and ALT if there are risk factors', why: 'Family diabetes, dark velvety skin folds, high pressure.', tone: 'may' }); }
  if (age < 10 && ob) out.push({ t: 'Lipids can be checked', why: 'From 2 to 9 years with obesity: optional.', tone: 'may' });
  out.push(age >= 6 ? { t: 'Family program, 26 hours or more', why: 'From 6 years: refer. Over 3 to 12 months.', tone: 'do' } : { t: 'Family program where there is one', why: 'From 2 to 5 years: may be offered.', tone: 'may' });
  if (age >= 12 && ob) out.push({ t: 'Offer a medicine beside the program', why: 'From 12 years with obesity.', tone: 'do' });
  if (age >= 13 && sev) out.push({ t: 'Offer a visit with a surgery center', why: 'From 13 years with class 2 or 3.', tone: 'do' });
  if (age < 5 && sev) out.push({ t: 'Ask about genetic causes', why: 'Severe obesity that starts before 5 years, above all with constant hunger or slow development.', tone: 'may' });
  return out;
}
/** Height along the child's own channel (WHO), weight plus a yearly gain. Returns [age, bmi]. */
export function ahead(sex: Sex, age: number, cm: number, kg: number, gain: number, years: number): [number, number][] {
  const z = clamp(zOf('height', sex, age * 12, cm), -4, 4); const out: [number, number][] = [];
  for (let t = 0; t <= years + 1e-9; t += 0.25) { const a = Math.min(19, age + t); out.push([round(a, 2), round(bmiOf(Math.max(6, kg + gain * t), t === 0 ? cm : Math.max(cm, atZ('height', sex, a * 12, z))), 2)]); }
  return out;
}

/* ───────── program hours ───────── */
export const hoursOf = (perWeek: number, minutes: number, weeks: number, share: number) => round((perWeek * minutes * weeks * clamp(share, 0, 100)) / 6000, 1);
/** Week in which the running total reaches 26 hours, or null. */
export function weekOf26(perWeek: number, minutes: number, share: number): number | null { const w = (perWeek * minutes * clamp(share, 0, 100)) / 6000; return w > 0 ? Math.ceil(26 / w - 1e-9) : null; }

/* ───────── the talk about weight ───────── */
export interface TalkTurn { scene: string; opts: { say: string; d: number; why: string }[] }
export const TALK: TalkTurn[] = [
  { scene: 'Visit 1. Maya, 11, is here for a sports form. Her BMI has crossed the 95th percentile. She pulls her sweater down.', opts: [
    { say: 'Would it be all right if we talked about how you are growing?', d: 2, why: 'Asking first gives her a say. The AAP names this step.' },
    { say: 'Maya is obese now, so we have to act.', d: -3, why: 'A label in front of the child. Use person-first words: a child with obesity.' },
    { say: 'Everything looks fine, see you next year.', d: -1, why: 'Kind, but it leaves the family without the finding or the help.' }] },
  { scene: 'She shrugs: “Kids at school say things about me.”', opts: [
    { say: 'Then losing weight will fix that.', d: -3, why: 'It makes bullying her fault. Bullying is the problem of those who bully.' },
    { say: 'I am sorry. That is not okay, and it is not your fault. What do they say?', d: 2, why: 'Teasing about weight is common and leads to low mood and binge eating. Name it, then ask.' },
    { say: 'Just ignore them.', d: -1, why: 'She has tried. The door closes.' }] },
  { scene: 'Her father: “I am big too. It is in the family.”', opts: [
    { say: 'Genes are no excuse.', d: -3, why: 'Heredity is a large part of body size. Blame ends the visit.' },
    { say: 'You are right, genes matter a lot. The family can still change what is on the table, together.', d: 2, why: 'True, and it moves the work from the child to the household.' },
    { say: 'Then there is little we can do.', d: -1, why: 'Programs work in families with obesity too.' }] },
  { scene: 'You ask what they would like to start with.', opts: [
    { say: 'What do you think would be easiest to change this month?', d: 2, why: 'Motivational interviewing: the family picks one step it believes in.' },
    { say: 'Here is a list of 12 rules.', d: -2, why: 'Too many changes, none of them theirs.' },
    { say: 'Maya should count what she eats.', d: -3, why: 'Counting and strict dieting at 11 raise the risk of an eating disorder.' }] },
  { scene: 'Visit 2, one month on. They swapped soda for water on school days. Her weight is up 0.3 kg, and she grew 0.7 cm.', opts: [
    { say: 'The scale went up. We need to be stricter.', d: -3, why: 'Her BMI fell a little: she grew. And the change they made worked.' },
    { say: 'You did what you planned. How did you manage that?', d: 2, why: 'Praise the action, not the number. The answer shows what will work next.' },
    { say: 'Good, let us add five more things.', d: -1, why: 'One step at a time keeps the first one alive.' }] },
  { scene: 'Visit 3. Maya skips breakfast and lunch now and wants to be weighed every day.', opts: [
    { say: 'Great willpower.', d: -3, why: 'Skipped meals and daily weighing are warning signs. Praise feeds them.' },
    { say: 'Thank you for telling me. I want to hear more about the skipped meals, and I would like someone who knows this well to see you soon.', d: 2, why: 'Name it calmly, check pulse and pressure, and refer to an eating disorder team early.' },
    { say: 'That is a phase.', d: -2, why: 'Early treatment changes the course. Waiting does not.' }] },
];

/* ───────── ADHD: one day ───────── */
export type Form = 'ir' | 'oros' | 'ldx' | 'non';
export const FORMS: { id: Form; name: string; say: string }[] = [
  { id: 'ir', name: 'Short methylphenidate', say: 'Works within the hour, gone by about 4 hours. Needs a second dose at school.' },
  { id: 'oros', name: '12-hour methylphenidate', say: 'An outer coat gives the first part at once, the core releases the rest. Works through 12 hours in school-age trials.' },
  { id: 'ldx', name: 'Lisdexamfetamine', say: 'The body frees the active drug slowly. Slower start, smooth middle, long tail.' },
  { id: 'non', name: 'Daily non-stimulant', say: 'Atomoxetine, viloxazine or guanfacine: a lower, steady effect day and night after weeks.' },
];
const bump = (h: number, on: number, full: number, off: number, end: number) => (h <= on || h >= end ? 0 : h < full ? (h - on) / (full - on) : h <= off ? 1 : (end - h) / (end - off));
/** Share of the full effect h hours after a dose, 0 to 1. Teaching shapes. */
export function effect(f: Form, h: number): number {
  if (f === 'non') return 0.6; if (h <= 0) return 0;
  if (f === 'ir') return bump(h, 0.2, 1.4, 2.8, 5);
  if (f === 'oros') return clamp(0.62 * bump(h, 0.3, 1.2, 9.5, 13) + 0.38 * bump(h, 2, 6, 8, 12.5), 0, 1);
  return bump(h, 0.8, 3.5, 8.5, 14);
}
export function dayAt(f: Form, hour: number, first: number, second: number | null): number { return clamp(effect(f, hour - first) + (second !== null && f !== 'non' ? 0.85 * effect('ir', hour - second) : 0), 0, 1); }
export function dayCurve(f: Form, first: number, second: number | null): [number, number][] { return Array.from({ length: 73 }, (_, i) => { const h = 6 + i / 4; return [h, dayAt(f, h, first, second)]; }); }
export const covered = (f: Form, first: number, second: number | null, a: number, b: number) => { let n = 0, k = 0; for (let h = a; h <= b + 1e-9; h += 0.25) { n++; if (dayAt(f, h, first, second) >= 0.5) k++; } return Math.round((100 * k) / Math.max(1, n)); };

/* ───────── ADHD: weekly titration ───────── */
export const STEPS = [0, 18, 36, 54] as const;
export interface Kid { name: string; age: number; kg: number; emax: number; half: number; sens: number; pulse: number; worry: string }
export function kidOf(seed: number): Kid {
  const R = rng(seed * 71 + 5); const poor = R() < 0.22;
  return { name: pickOf(R, ['Leo', 'Amara', 'Diego', 'Hana', 'Jonah', 'Priya', 'Marcus', 'Ruth', 'Omar', 'Lena']), age: 6 + Math.floor(R() * 7), kg: Math.round(between(R, 21, 44)), emax: poor ? between(R, 0.12, 0.25) : between(R, 0.58, 0.8), half: pickOf(R, [11, 20, 30]), sens: R() < 0.3 ? between(R, 1.5, 2) : between(R, 0.5, 1), pulse: Math.round(between(R, 74, 92)), worry: pickOf(R, ['loses half the homework', 'cannot stay seated in circle time', 'is sent out of class twice a week', 'forgets the lunch box, the coat and the key']) };
}
export interface Week { dose: number; home: number; school: number; appetite: number; flat: boolean; pulse: number }
/** Ratings are percent of the starting problem level: 100 at the start, lower is better. */
export function weekOf(k: Kid, dose: number, n: number, seed: number): Week {
  const N = normals(seed * 97 + n * 13 + dose); const e = dose <= 0 ? 0 : (k.emax * dose * dose) / (dose * dose + k.half * k.half);
  const side = (dose / 54) * k.sens * 7; const noise = () => clamp(N(), -1.8, 1.8) * 3;
  return { dose, home: Math.round(clamp(100 * (1 - e * 0.92) + noise(), 5, 115)), school: Math.round(clamp(100 * (1 - e) + noise(), 5, 115)), appetite: Math.round(clamp(side, 0, 10)), flat: side > 7.4, pulse: Math.round(k.pulse + (dose / 54) * 6 * k.sens + clamp(N(), -1.5, 1.5) * 2) };
}
export type Move = 'up' | 'hold' | 'down' | 'change';
/** The teaching rule: harm first, then effect in both places, then the top dose. */
export function bestMove(w: Week): { m: Move; why: string } {
  const good = w.home <= 60 && w.school <= 60;
  if (w.flat) return w.dose > 18 ? { m: 'down', why: `Flat, tearful, not like himself or herself, and hardly eating. That is too much drug, whatever the ratings say. Go back to ${w.dose - 18} mg.` } : { m: 'change', why: 'Flat and tearful on the lowest dose. This drug does not suit: try the other stimulant family.' };
  if (good) return { m: 'hold', why: 'Problems are down by 40% or more at home and at school, and the side effects can be lived with. Hold, and see the child in a month.' };
  if (w.dose >= 54) return { m: 'change', why: 'The top label dose for 6 to 12 years, and still not enough. Check that it is taken, look again at sleep, learning and mood, then switch to an amphetamine.' };
  return { m: 'up', why: w.dose === 0 ? 'The starting week. Begin with 18 mg in the morning.' : `Not there yet, and well tolerated. One step up, to ${w.dose + 18} mg, after a week.` };
}
/** Average shortfall after t years on a stimulant: about 2 cm and 2.7 kg at 3 years, most of it early. */
export const lag = (years: number, at3: number) => { const f = (t: number) => 1 - Math.exp(-Math.max(0, t) / 1.3); return (at3 * f(years)) / f(3); };

/* ───────── epinephrine ───────── */
export const epiMg = (kg: number, teen: boolean) => round(Math.min(teen ? 0.5 : 0.3, 0.01 * Math.max(0, kg)), 3);
export function injector(kg: number): { mg: number; say: string } | null {
  if (kg < 7.5) return null; if (kg < 15) return { mg: 0.1, say: 'The 0.1 mg injector covers 7.5 to 15 kg.' };
  if (kg < 25) return { mg: 0.15, say: 'The 0.15 mg injector covers 15 to 30 kg.' };
  if (kg < 30) return { mg: 0.3, say: 'The label says 0.15 mg up to 30 kg. Many allergists change to 0.3 mg from 25 kg, because 0.15 is then under the weight dose.' };
  return { mg: 0.3, say: 'The 0.3 mg injector is for 30 kg and over.' };
}
export const nasal = (kg: number) => (kg < 15 ? null : kg < 30 ? 1 : 2);

/* ───────── food labels ───────── */
export type Ans = 'no' | 'ask' | 'ok';
export interface Label { who: string; allergen: string; product: string; list: string[]; contains: string | null; may: string | null; ans: Ans; hit: string; why: string }
const FOODS: Record<string, { names: string[]; tricky: string[]; decoy: [string, string][]; prod: string[] }> = {
  milk: { names: ['whey (milk)', 'sodium caseinate (milk)', 'butter', 'nonfat dry milk', 'cream'], tricky: ['milk'], decoy: [['cocoa butter', 'Cocoa butter is fat from the cocoa bean.'], ['coconut milk', 'Coconut milk is not dairy.'], ['cream of tartar', 'Cream of tartar is an acid from grapes.']], prod: ['Granola bar', 'Vegetable soup', 'Crackers', 'Instant noodles'] },
  egg: { names: ['albumin (egg)', 'dried egg whites', 'mayonnaise (egg yolk, oil, vinegar)', 'lysozyme (egg)'], tricky: ['egg'], decoy: [['eggplant', 'Eggplant is a vegetable.'], ['lecithin (sunflower)', 'This lecithin comes from sunflower.']], prod: ['Frozen waffles', 'Pasta salad kit', 'Marshmallow bar', 'Veggie burger'] },
  peanut: { names: ['peanut flour', 'partially defatted peanuts', 'peanut butter'], tricky: ['peanuts'], decoy: [['butternut squash', 'A squash, no nut.'], ['nutmeg', 'A seed spice, not a nut.'], ['water chestnut', 'A root vegetable.']], prod: ['Chili sauce', 'Trail cookies', 'Cereal', 'Energy bites'] },
  cashew: { names: ['cashew butter', 'cashew pieces', 'nut paste (cashew)'], tricky: ['cashews'], decoy: [['nutmeg', 'A seed spice, not a nut.'], ['butternut squash', 'A squash, no nut.']], prod: ['Vegan cheese', 'Pesto', 'Chocolate bar', 'Curry sauce'] },
  wheat: { names: ['semolina (wheat)', 'enriched flour (wheat)', 'malted wheat'], tricky: ['wheat'], decoy: [['buckwheat', 'Buckwheat is a seed from another plant family.'], ['corn starch', 'Corn, not wheat.']], prod: ['Soy sauce', 'Meatless nuggets', 'Tomato soup', 'Oat cookies'] },
  sesame: { names: ['tahini (sesame)', 'sesame oil', 'spices (sesame)'], tricky: ['sesame'], decoy: [['sunflower seeds', 'Another seed.'], ['poppy seeds', 'Another seed.']], prod: ['Hummus chips', 'Burger buns', 'Salad dressing', 'Snack mix'] },
  shrimp: { names: ['shrimp powder', 'seasoning (shrimp)'], tricky: ['shrimp'], decoy: [['oyster extract', 'Oyster is a mollusk. US law names only crustaceans, and shrimp allergy crosses to mollusks in 10 to 20 of 100.']], prod: ['Rice crackers', 'Noodle cup', 'Stir-fry sauce', 'Chips'] },
};
const BASE = ['sugar', 'salt', 'rice flour', 'canola oil', 'onion powder', 'citric acid', 'tomato paste', 'garlic', 'oats', 'corn syrup', 'natural flavor', 'yeast extract', 'potato starch', 'paprika'];
export function labelOf(seed: number): Label {
  const R = rng(seed * 53 + 11); const allergen = pickOf(R, Object.keys(FOODS)); const f = FOODS[allergen]; const who = `${pickOf(R, ['Nia, 4', 'Sam, 7', 'Tariq, 9', 'Ellie, 12', 'Mateo, 15', 'Joy, 17'])}, ${allergen} allergy`;
  const base = shuffle(R, BASE).slice(0, 6); const kind = pickOf(R, ['name', 'name', 'contains', 'may', 'decoy', 'decoy', 'loose', 'clean', 'other'] as const); const product = pickOf(R, f.prod);
  const put = (x: string) => { const a = [...base]; a.splice(1 + Math.floor(R() * 5), 0, x); return a; }; const L = { who, allergen, product, contains: null, may: null };
  if (kind === 'name') { const x = pickOf(R, f.names); return { ...L, list: put(x), ans: 'no', hit: x, why: `It is in the list: “${x}”. A maker may name the allergen in the list alone, with no “Contains” line, so read every word every time.` }; }
  if (kind === 'contains') { const x = f.tricky[0]; return { ...L, list: base, contains: x, ans: 'no', hit: x, why: `“Contains ${x}” is a legal statement. The source may hide in a flavor or spice, and this line is where you learn of it.` }; }
  if (kind === 'may') { const x = f.tricky[0]; return { ...L, list: base, may: `May contain ${x}.`, ans: 'ask', hit: x, why: 'A “may contain” line is voluntary. It says that cross-contact is possible, not how much. Most allergy teams say avoid it, or agree a personal rule with the family.' }; }
  if (kind === 'loose') return { ...L, product: `${product}, sold loose at a counter`, list: [], ans: 'ask', hit: '', why: 'Most food sold unpacked has no allergen label by law. Ask what is in it and what shares the tray, the oil and the knife. If nobody knows, leave it.' };
  if (kind === 'decoy') { const [x, w] = pickOf(R, f.decoy); return { ...L, list: put(x), ans: 'ok', hit: x, why: `${w} Nothing on this label declares ${allergen}. No “may contain” line does not prove that the factory is free of it: call the maker if a past reaction was severe.` }; }
  if (kind === 'other') { const o = pickOf(R, Object.keys(FOODS).filter((k) => k !== allergen)); return { ...L, list: base, contains: FOODS[o].tricky[0], ans: 'ok', hit: '', why: `It contains ${FOODS[o].tricky[0]}, a different allergen. For ${allergen} nothing is declared. Avoid only what this child reacts to.` }; }
  return { ...L, list: base, ans: 'ok', hit: '', why: `No ${allergen} in the list and no warning line. All nine major allergens must be named in plain words, so “natural flavor” cannot hide it. Read it again next time: recipes change.` };
}

/* ───────── outgrowing ───────── */
export type OFood = 'milk' | 'egg' | 'peanut'; export type Ige = 'low' | 'mid' | 'high';
/** Share still allergic at the last measured age. Milk by IgE: 23% resolved at 10 or more, others by the hazard ratios 2.66 and 5.74. */
const STAY: Record<OFood, { end: number; s: (i: Ige) => number }> = { milk: { end: 66, s: (i) => Math.pow(0.77, i === 'high' ? 1 : i === 'mid' ? 2.66 : 5.74) }, egg: { end: 72, s: () => 0.11 }, peanut: { end: 72, s: () => 0.71 } };
export function gone(f: OFood, month: number, i: Ige = 'mid'): number { const { end, s } = STAY[f]; const t = clamp((month - 12) / (end - 12), 0, 1); return 1 - Math.pow(s(i), t); }
/** Chance to lose it by the last measured age when still allergic now. */
export const goneYet = (f: OFood, month: number, i: Ige) => { const e = STAY[f].end; const a = 1 - gone(f, month, i); return a > 0 ? 1 - (1 - gone(f, e, i)) / a : 0; };
export const endOf = (f: OFood) => STAY[f].end;
/** Chance of tolerance after a fall of IgE within 12 months (Shek 2004), straight line between a 50% and a 90% fall. */
export function afterFall(f: 'milk' | 'egg', fall: number): { p: number; edge: 'under' | 'in' } { const [a, b] = f === 'egg' ? [0.52, 0.78] : [0.31, 0.66]; if (fall < 50) return { p: a, edge: 'under' }; const k = clamp((fall - 50) / 40, 0, 1); return { p: a + (b - a) * k, edge: 'in' }; }

/* ───────── first peanut ───────── */
export type Ecz = 'none' | 'mild' | 'severe'; export type Test = 'none' | 'low' | 'mid' | 'high';
export interface Start { from: number; where: 'home' | 'clinic' | 'specialist' | 'test'; title: string; body: string }
export function startPlan(ecz: Ecz, egg: boolean, test: Test): Start {
  if (ecz === 'severe' || egg) {
    if (test === 'none') return { from: 4, where: 'test', title: 'Test first, soon', body: 'Severe eczema or egg allergy: this baby has the most to gain and may already react. Peanut IgE blood test or skin prick now, so that peanut can start between 4 and 6 months.' };
    if (test === 'low') return { from: 4, where: 'home', title: 'Start now, at home or in the office', body: 'IgE under 0.35 or a wheal of 0 to 2 mm: a reaction is unlikely.' };
    if (test === 'mid') return { from: 4, where: 'clinic', title: 'First taste under supervision', body: 'A wheal of 3 to 7 mm, or a positive blood test: feed in the allergy office. Many of these babies tolerate peanut and then go on at home.' };
    return { from: 4, where: 'specialist', title: 'Probably allergic already', body: 'A wheal of 8 mm or more: no peanut at home. The allergist plans the next steps.' };
  }
  if (ecz === 'mild') return { from: 6, where: 'home', title: 'Around 6 months, at home', body: 'Mild to moderate eczema: no test needed. Give other solids first.' };
  return { from: 6, where: 'home', title: 'With the other solids, freely', body: 'No eczema and no food allergy: whenever solids start and the family wishes. No test, no fixed amount.' };
}

/* ───────── growth reader ───────── */
export type Dx = 'small' | 'delay' | 'hormone' | 'food' | 'celiac' | 'steroid' | 'turner' | 'extra';
export const DX: { id: Dx; name: string }[] = [{ id: 'small', name: 'Small family' }, { id: 'delay', name: 'Late developer' }, { id: 'hormone', name: 'Hormone shortage' }, { id: 'food', name: 'Too little food' }, { id: 'celiac', name: 'Celiac disease' }, { id: 'steroid', name: 'Steroid effect' }, { id: 'turner', name: 'Turner syndrome' }, { id: 'extra', name: 'Extra weight, growing well' }];
const ramp = (t: number, a: number, b: number) => clamp((t - a) / Math.max(0.1, b - a), 0, 1);
export interface GrowKid { dx: Dx; sex: Sex; name: string; h: [number, number][]; w: [number, number][]; onset: number; target: number; bone: string; story: string; why: string; next: string }
export function growKid(seed: number): GrowKid {
  const R = rng(seed * 37 + 3); const dx = DX[Math.floor(R() * DX.length) % DX.length].id; const sex: Sex = dx === 'turner' ? 'girl' : R() < 0.5 ? 'boy' : 'girl'; const N = normals(seed + 900);
  const on = round(between(R, 3, 5), 1); const j = () => clamp(N(), -1.5, 1.5) * 0.05; const base = between(R, -0.4, 0.7);
  const zh = (a: number) => ({ small: -1.95 + base * 0.2, delay: base * 0.4 - 1.85 * ramp(a, 0.8, 2.8), hormone: base - 2.9 * ramp(a, on, on + 6), food: base * 0.5 - 1.3 * ramp(a, on + 1.2, on + 6), celiac: base * 0.5 - 1.5 * ramp(a, on + 0.9, on + 5.5), steroid: base - 1.6 * ramp(a, on, on + 5), turner: -1.4 + base * 0.2 - 1.2 * ramp(a, 2, 9), extra: base + 0.7 * ramp(a, on, on + 5) }[dx]);
  const zw = (a: number) => ({ small: -1.7 + base * 0.2, delay: base * 0.4 - 1.6 * ramp(a, 0.8, 2.8), hormone: base + 0.1 * ramp(a, on, 10), food: base * 0.5 - 2.6 * ramp(a, on, on + 3), celiac: base * 0.5 - 2.4 * ramp(a, on, on + 3), steroid: base + 1.7 * ramp(a, on, on + 3), turner: -0.7 + base * 0.2, extra: base + 2 * ramp(a, on, on + 4) }[dx]);
  const ages = [1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10]; const h = ages.map((a) => [a, round(atZ('height', sex, a * 12, zh(a) + j()), 1)] as [number, number]); const w = ages.map((a) => [a, round(atZ('weight', sex, a * 12, zw(a) + j()), 1)] as [number, number]);
  const tz = dx === 'small' ? -1.7 + base * 0.2 : dx === 'turner' ? 0.4 : base * 0.6; const target = Math.round(atZ('height', sex, 228, tz));
  const bone = { small: '10 years, as old as the child', delay: '7.5 years, well behind', hormone: '6.5 years, far behind', food: '8 years, behind', celiac: '8 years, behind', steroid: '8.5 years, behind', turner: '9.5 years, about right', extra: '11 years, a little ahead' }[dx];
  const story = { small: 'Well, eats well, no complaints. Both parents are short.', delay: 'Well and active. One parent had a growth spurt at 17.', hormone: 'Tired, cold hands, falls asleep early. School work is the same.', food: 'Food runs short at the end of the month. No diarrhea.', celiac: 'Pale, bloated, cross. An aunt has thyroid disease.', steroid: 'Four or five steroid courses for asthma each year, and a rounder face.', turner: 'Frequent ear infections. Puffy feet as a newborn. Tall parents.', extra: 'Well. Wears the biggest size in class and is the second tallest.' }[dx];
  const why = { small: 'Both lines run low but parallel to the curves, the bone age fits, and the parents’ target is low too. A steady channel is health.', delay: 'Height slides down in the first 2 to 3 years, then runs parallel. The bones are younger than the child, so growth time is left. Adult height is usually normal.', hormone: 'Height leaves its channel while weight keeps its own. When a child gets shorter for age but not thinner, think of thyroid and growth hormone.', food: 'Weight falls first. Height follows about a year later. Too little energy in: ask about food at home, then about loss and illness.', celiac: 'Weight falls first, height later, as in any shortage of energy. Pallor and a bloated belly point to the gut: tTG-IgA with total IgA.', steroid: 'Weight climbs while height slows. In simple obesity height speeds up. This cross-over means steroid, from outside or inside.', turner: 'A girl who drifts lower than her tall parents predict. Weight is spared. Short stature without a cause in a girl is reason enough for a karyotype.', extra: 'Weight climbs and height climbs with it. Extra energy makes children taller for their age, which argues against a hormone disease.' }[dx];
  const next = { small: 'Measure again in 6 to 12 months.', delay: 'Bone age once, height every 6 months, explain and wait. Refer if no puberty at 13 (girl) or 14 (boy).', hormone: 'TSH, free T4, then IGF-1 with endocrinology.', food: 'Ask the two food questions, connect to WIC, school meals and SNAP, weigh in 4 weeks.', celiac: 'tTG-IgA and total IgA while still eating wheat, blood count, iron.', steroid: 'Count the courses, fix the asthma plan, check for adrenal suppression with endocrinology.', turner: 'Karyotype, then heart, kidney and hearing checks.', extra: 'Percent of the 95th, blood pressure, the family program.' }[dx];
  return { dx, sex, name: sex === 'boy' ? pickOf(R, ['Eli', 'Karim', 'Tomas', 'Andre', 'Wei']) : pickOf(R, ['Rosa', 'Layla', 'Grace', 'Mina', 'Zoe']), h, w, onset: on, target, bone, story, why, next };
}

/* ───────── velocity ───────── */
/** SD of one careful height reading, cm. */
export const SD1 = 0.25;
export const velocity = (h1: number, h2: number, months: number) => ((h2 - h1) * 12) / Math.max(1, months);
/** Half-width of the 95% range of a yearly rate from two readings. */
export const velErr = (months: number, sd = SD1) => (1.96 * Math.SQRT2 * sd * 12) / Math.max(1, months);
/** Gain that keeps the same WHO channel. */
export const channelGain = (sex: Sex, age: number, h1: number, months: number) => atZ('height', sex, age * 12 + months, clamp(zOf('height', sex, age * 12, h1), -4, 4)) - h1;
export const usual = (age: number) => (age < 1 ? [23, 27] : age < 2 ? [10, 14] : age < 3 ? [7.5, 8.5] : age < 5 ? [6.5, 7.5] : [5, 6]);
export const medianRate = (sex: Sex, age: number) => atZ('height', sex, (age + 0.5) * 12, 0) - atZ('height', sex, (age - 0.5) * 12, 0);
export const target = (father: number, mother: number, sex: Sex) => (father + mother + (sex === 'boy' ? 13 : -13)) / 2;

export const TESTS: SelfTest[] = [
  ['percent of the 95th: girl 12, BMI 30.24', pct95('girl', 12, 30.24), 120, 0.05],
  ['CDC example: girl 12, 136 lb, 5 ft: BMI', bmiOf(61.69, 152.4), 26.6, 0.06],
  ['CDC example is class 1', clsOf('girl', 12, 26.6) === 'c1' ? 1 : 0, 1, 0],
  ['BMI 35 is class 2 even under 120%', clsOf('girl', 18, 35.1) === 'c2' ? 1 : 0, 1, 0],
  ['mid-parental, boy, 180 and 165', target(180, 165, 'boy'), 179, 0.001],
  ['mid-parental, girl, 175 and 160', target(175, 160, 'girl'), 161, 0.001],
  ['velocity 2.4 cm in 6 months', velocity(120, 122.4, 6), 4.8, 0.001],
  ['error of a yearly rate over 12 months', velErr(12), 0.693, 0.001],
  ['epinephrine 18 kg', epiMg(18, false), 0.18, 0.0001],
  ['epinephrine cap, child 45 kg', epiMg(45, false), 0.3, 0.0001],
  ['nasal dose at 30 kg', nasal(30) ?? 0, 2, 0],
  ['z of the WHO median height is 0', zOf('height', 'boy', 72, 115.9509), 0, 0.001],
  ['2 sessions of 60 min for 13 weeks', hoursOf(2, 60, 13, 100), 26, 0.001],
  ['egg allergy gone by 72 months', gone('egg', 72), 0.89, 0.001],
  ['milk, IgE under 2, by 66 months', gone('milk', 66, 'low'), 0.777, 0.002],
  ['stimulant lag at 3 years', lag(3, 2), 2, 0.001],
];
