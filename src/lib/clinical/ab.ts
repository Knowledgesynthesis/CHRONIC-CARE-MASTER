import type { SelfTest } from './types';
import { rng } from '../skin';

// Asthma: inhalers, triggers, attacks, severe asthma, children.
// Pure functions only. Sizes are anchored to the sources cited in the tools that use them.

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
export const round = (v: number, d = 0) => { const k = Math.pow(10, d); return Math.round((Number.isFinite(v) ? v : 0) * k) / k; };

/* ───────────── 1. devices and deposition ───────────── */

export type DevId = 'mdi' | 'mdi-spacer' | 'mdi-mask' | 'ba-mdi' | 'dpi-low' | 'dpi-high' | 'smi' | 'neb';

export interface Device {
  id: DevId; name: string; short: string;
  /** breath the device needs, litres a minute: [slowest that works, best] */
  flow: [number, number];
  /** spray and breath have to meet */
  coord: boolean;
  /** youngest age in years the device is usually given at */
  minAge: number;
  /** best lung deposition in the published range, percent of the dose that leaves the device */
  best: number;
  note: string;
}

export const DEVICES: Device[] = [
  { id: 'mdi', name: 'Metered-dose inhaler alone', short: 'pMDI', flow: [10, 30], coord: true, minAge: 12, best: 20, note: 'Spray and breath must meet. The plume leaves at over 3 m/s, so a fast breath throws it against the throat.' },
  { id: 'mdi-spacer', name: 'Metered-dose inhaler with a spacer', short: 'pMDI + spacer', flow: [8, 30], coord: false, minAge: 4, best: 40, note: 'The spacer holds the plume, so timing stops mattering and less lands in the mouth.' },
  { id: 'mdi-mask', name: 'Metered-dose inhaler, spacer and face mask', short: 'spacer + mask', flow: [4, 20], coord: false, minAge: 0, best: 35, note: 'Ordinary breathing through a sealed mask. Two to three tidal breaths per puff empty a small chamber.' },
  { id: 'ba-mdi', name: 'Breath-actuated metered-dose inhaler', short: 'breath-fired', flow: [30, 45], coord: false, minAge: 6, best: 35, note: 'Fires itself at about 30 L/min, so no timing is needed, but a soft breath will not trigger it.' },
  { id: 'dpi-low', name: 'Low-resistance dry powder inhaler', short: 'DPI, low', flow: [30, 60], coord: false, minAge: 6, best: 30, note: 'Breathe in hard and deep from the first moment. Breezhaler and Aerolizer sit here.' },
  { id: 'dpi-high', name: 'High-resistance dry powder inhaler', short: 'DPI, high', flow: [60, 90], coord: false, minAge: 6, best: 40, note: 'Needs over 60 L/min. Easyhaler, Handihaler and Twisthaler sit here; Turbuhaler is in between.' },
  { id: 'smi', name: 'Soft mist inhaler', short: 'soft mist', flow: [8, 30], coord: true, minAge: 6, best: 50, note: 'A spring makes the mist, so the breath does not have to. Slow cloud at about 0.8 m/s; prime again after 21 days unused.' },
  { id: 'neb', name: 'Nebulizer', short: 'nebulizer', flow: [4, 20], coord: false, minAge: 0, best: 12, note: 'Ordinary breathing for several minutes. No better than a spacer in an attack, and slower to set up.' },
];
export const deviceOf = (id: DevId): Device => DEVICES.find((d) => d.id === id) ?? DEVICES[0];

export interface Technique { flow: number; shake: boolean; hold: number; exhaleFirst: boolean; upright: boolean; prime: boolean }
export const TECH0: Technique = { flow: 30, shake: true, hold: 10, exhaleFirst: true, upright: true, prime: true };

export interface Deposit { lung: number; mouth: number; exhaled: number; device: number; notes: { bad: boolean; text: string }[] }

/**
 * Where one dose lands, as a share of the dose that leaves the device.
 * Anchored to Usmani 2005 (particle size, breath speed and the mouth and throat share) and to the
 * device deposition ranges in the 2021 device review. A teaching model, not a prediction.
 */
export function deposit(id: DevId, t: Technique): Deposit {
  const d = deviceOf(id);
  const flow = clamp(t.flow, 5, 120);
  const notes: { bad: boolean; text: string }[] = [];
  let lung = d.best;
  if (flow < d.flow[0]) {
    const miss = (d.flow[0] - flow) / d.flow[0];
    lung *= 1 - 0.8 * clamp(miss, 0, 1);
    notes.push({ bad: true, text: id === 'ba-mdi' ? 'Too soft a breath: the device never fired.' : `Too slow for this device: it needs about ${d.flow[0]} L/min to break up the powder or carry the dose.` });
  } else if (flow > d.flow[1] + 20) {
    const over = clamp((flow - d.flow[1] - 20) / 60, 0, 1);
    lung *= 1 - 0.45 * over;
    notes.push({ bad: true, text: 'Too fast: a hard, quick breath throws the drug against the back of the throat.' });
  } else if (flow <= d.flow[1]) {
    notes.push({ bad: false, text: `Breath in the right band for this device, ${d.flow[0]} to ${d.flow[1]} L/min.` });
  }
  if (!t.shake && (id === 'mdi' || id === 'mdi-spacer' || id === 'mdi-mask')) {
    lung *= 0.6;
    notes.push({ bad: true, text: 'Not shaken: with a suspension such as albuterol, 30 to 60 seconds between shaking and firing can deliver 3 to 4 times the labelled dose early in the canister, and far less later.' });
  }
  if (t.hold < 5) {
    lung *= 0.75 + 0.05 * clamp(t.hold, 0, 5);
    notes.push({ bad: true, text: 'No breath-hold: fine particles are breathed straight out again. Hold about 10 seconds, or as long as is comfortable.' });
  }
  if (!t.exhaleFirst) { lung *= 0.85; notes.push({ bad: true, text: 'No breath out first: there is less room for the dose, so less of it gets past the big airways.' }); }
  if (!t.upright) { lung *= 0.9; notes.push({ bad: true, text: 'Chin down or slumped: the throat bends and catches the dose.' }); }
  if (!t.prime) { lung *= 0.7; notes.push({ bad: true, text: 'Not primed: a new inhaler, a dropped one, or one unused for weeks sprays less than the label until it is primed.' }); }
  lung = clamp(lung, 1, 70);
  const held = id === 'neb' ? 60 : id === 'mdi-spacer' || id === 'mdi-mask' ? 40 : 6;
  const space = round(Math.max(0, 100 - lung) * (held / 100));
  const exhaled = flow > 80 ? 4 : 8;
  const mouth = clamp(100 - lung - space - exhaled, 0, 90);
  return { lung: round(lung), mouth: round(mouth), exhaled, device: space, notes };
}

/** Particle size and breath speed: the share reaching the throat, the big airways, the small ones, and breathed out again. */
export function sizeDeposit(um: number, flow: number) {
  const u = clamp(um, 0.5, 10);
  const f = clamp(flow, 10, 120);
  const fast = clamp((f - 30) / 70, 0, 1);
  const throat = clamp(9 + (u - 1.5) * 6.2 + fast * 14, 4, 80);
  const out = clamp(26 - u * 4.1, 1, 30);
  const lung = clamp(100 - throat - out, 5, 90);
  const pen = clamp(0.88 - 0.09 * u - 0.1 * fast, 0.2, 0.9);
  return { throat: round(throat), lung: round(lung), small: round(lung * pen), big: round(lung * (1 - pen)), out: round(out) };
}

export interface Who { age: number; flow: number; coord: boolean; hands: boolean }
/** A generated person for the device round: age, the breath they can make, coordination, hands. */
export function devicePt(seed: number): Who & { name: string; story: string } {
  const R = rng(seed * 17 + 9);
  const band = R();
  const age = band < 0.25 ? 1 + Math.floor(R() * 4) : band < 0.45 ? 5 + Math.floor(R() * 6) : band < 0.75 ? 12 + Math.floor(R() * 45) : 62 + Math.floor(R() * 28);
  const frail = age >= 70 ? R() < 0.6 : R() < 0.12;
  const flow = age < 5 ? 8 + Math.floor(R() * 12) : age < 12 ? 24 + Math.floor(R() * 36) : frail ? 25 + Math.floor(R() * 30) : 45 + Math.floor(R() * 55);
  const coord = age < 5 ? false : age < 8 ? R() < 0.4 : R() < 0.7;
  const stories = ['new diagnosis at this visit', 'says the old inhaler "does nothing"', 'back after an emergency visit', 'switched by the pharmacy last month', 'asks for whatever is cheapest'];
  return { age, flow, coord, hands: !frail, name: NAMES[Math.floor(clamp(R(), 0, 0.999) * NAMES.length)], story: stories[Math.floor(clamp(R(), 0, 0.999) * stories.length)] };
}
export interface Fit { id: DevId; ok: boolean; why: string }
/** Which devices fit this person, the ones that fit first. */
export function fitDevices(w: Who): Fit[] {
  const out: Fit[] = DEVICES.map((d) => {
    if (w.age < d.minAge) return { id: d.id, ok: false, why: `Usually from about age ${d.minAge}.` };
    if (d.id === 'mdi-mask' && w.age >= 5) return { id: d.id, ok: false, why: 'A mouthpiece reaches the lungs better once the child can seal the lips, at about age 4.' };
    if (w.flow < d.flow[0]) return { id: d.id, ok: false, why: `Needs about ${d.flow[0]} L/min; this breath measures ${Math.round(w.flow)}.` };
    if (d.coord && !w.coord) return { id: d.id, ok: false, why: 'Spray and breath have to meet, and that is the step missed most often.' };
    if (!w.hands && (d.id === 'dpi-high' || d.id === 'smi' || d.id === 'mdi')) return { id: d.id, ok: false, why: 'Needs a firm grip, or a twist and press that stiff or sore hands find hard.' };
    return { id: d.id, ok: true, why: d.note };
  });
  return [...out].sort((a, b) => (a.ok === b.ok ? deviceOf(b.id).best - deviceOf(a.id).best : a.ok ? -1 : 1));
}

/* ───────────── 2. triggers ───────────── */

export type TrigId = 'pollen' | 'virus' | 'mold' | 'mite' | 'cat' | 'work' | 'cold' | 'exercise';
export const TRIGGERS: { id: TrigId; name: string; hue: number; tell: string }[] = [
  { id: 'pollen', name: 'Grass and tree pollen', hue: 95, tell: 'Weeks in spring and early summer, worse outdoors and on windy days, with itchy eyes and sneezing.' },
  { id: 'virus', name: 'Respiratory viruses', hue: 265, tell: 'Days after a sore throat or a cold, highest in the week after school goes back and again through winter.' },
  { id: 'mold', name: 'Mold spores', hue: 35, tell: 'Damp autumn weeks, and all year in a damp home. Fixing damp is the one single measure with evidence on its own.' },
  { id: 'mite', name: 'House dust mite', hue: 200, tell: 'Steady all year, worst on waking and when beds are made, a little worse in humid months.' },
  { id: 'cat', name: 'Cat or dog', hue: 320, tell: 'Within minutes of the animal or of a home that has one, and it follows no season.' },
  { id: 'work', name: 'Something at work', hue: 20, tell: 'Better on holidays and weekends, worse by the end of a work week. About 16 of 100 adult asthma cases begin at work.' },
  { id: 'cold', name: 'Cold dry air', hue: 190, tell: 'Minutes outdoors in winter, settles indoors, with no fever and no itch.' },
  { id: 'exercise', name: 'Exercise', hue: 150, tell: 'Starts 5 to 10 minutes into hard effort or just after, worst in cold dry air, and a warm-up blunts it.' },
];

function bell(w: number, mid: number, sd: number) {
  const d = Math.min(Math.abs(w - mid), 52 - Math.abs(w - mid));
  return Math.exp(-(d * d) / (2 * sd * sd));
}
const SEASON: Record<TrigId, (w: number) => number> = {
  pollen: (w) => bell(w, 17, 7) + 0.5 * bell(w, 23, 5),
  virus: (w) => 1.15 * bell(w, 37, 2.2) + 0.7 * bell(w, 4, 8) + 0.5 * bell(w, 46, 6),
  mold: (w) => bell(w, 41, 6) + 0.3,
  mite: () => 0.55,
  cat: () => 0.5,
  work: (w) => (w > 25 && w < 30 ? 0.1 : 0.7),
  cold: (w) => 0.9 * bell(w, 2, 7) + 0.6 * bell(w, 50, 5),
  exercise: () => 0.5,
};

export interface Year { pts: [number, number][]; truth: TrigId }
/** A generated year of symptom-days a week for one person with one leading trigger. */
export function triggerYear(seed: number): Year {
  const R = rng(seed + 11);
  const truth = TRIGGERS[Math.floor(clamp(R(), 0, 0.999) * TRIGGERS.length)].id;
  const base = 0.5 + R() * 0.8;
  const pts: [number, number][] = [];
  for (let w = 0; w < 52; w++) {
    const v = base + 5.2 * SEASON[truth](w) + 0.9 * (R() - 0.5) + 0.15 * SEASON.virus(w);
    pts.push([w, round(clamp(v, 0, 7), 1)]);
  }
  return { pts, truth };
}
/** The calendar lines the learner compares the symptoms against. */
export const CALENDARS: { id: string; name: string; hue: number; at: (w: number) => number }[] = [
  { id: 'pollen', name: 'Grass pollen count', hue: 95, at: (w) => SEASON.pollen(w) },
  { id: 'virus', name: 'Colds going round', hue: 265, at: (w) => SEASON.virus(w) },
  { id: 'mold', name: 'Mold spores', hue: 35, at: (w) => SEASON.mold(w) - 0.3 },
  { id: 'school', name: 'School term', hue: 215, at: (w) => (w >= 36 || w <= 23 ? 1 : 0.05) },
];

/** The fall in FEV1 after exercise, percent, minute by minute. ATS 2013: lowest value within 30 minutes. */
export function eibCurve(o: { minutes: number; severity: number; warmUp: boolean; pre: 'none' | 'saba' | 'ics' | 'ltra' | 'both'; cold: boolean }) {
  const mins = clamp(o.minutes, 2, 60);
  const load = clamp(mins / 8, 0.3, 1) * (mins < 6 ? 0.7 : 1);
  let peak = clamp(o.severity, 5, 55) * load * (o.cold ? 1.25 : 1);
  if (o.warmUp) peak *= 0.55;
  peak *= { none: 1, saba: 0.25, ics: 0.55, ltra: 0.6, both: 0.18 }[o.pre];
  const pts: [number, number][] = [];
  for (let t = 0; t <= 35; t++) {
    const after = t - mins;
    const v = after < 0 ? peak * 0.1 * (t / Math.max(1, mins)) : peak * Math.exp(-Math.pow(after - 7, 2) / 60);
    pts.push([t, round(clamp(v, 0, 70), 1)]);
  }
  const worst = pts.reduce((a, p) => (p[1] > a ? p[1] : a), 0);
  const grade: 'none' | 'mild' | 'moderate' | 'severe' = worst < 10 ? 'none' : worst < 25 ? 'mild' : worst < 50 ? 'moderate' : 'severe';
  return { pts, worst: round(worst, 1), grade, stop: mins };
}

/** How good the evidence is for each measure at home (NAEPP 2020 recommendations 5 to 8, GINA 2026). */
export const HOME: { id: string; room: string; label: string; proof: 'good' | 'some' | 'thin'; why: string }[] = [
  { id: 'damp', room: 'bath', label: 'Fix the leak and the damp', proof: 'good', why: 'Remediation of damp or mold is the one single measure GINA names as having evidence on its own.' },
  { id: 'pest', room: 'kitchen', label: 'Integrated pest management', proof: 'good', why: 'NAEPP recommendation 7 where there is cockroach or rodent sensitization: baits, sealing and cleaning together, not a spray alone.' },
  { id: 'smoke', room: 'living', label: 'No smoking or vaping indoors', proof: 'good', why: 'Smoking and vaping are treatable traits in every guideline, and stopping belongs in every plan.' },
  { id: 'covers', room: 'bed', label: 'Mattress and pillow covers', proof: 'some', why: 'NAEPP recommendation 8: only inside a multi-part package for someone sensitized to mite, never on their own.' },
  { id: 'wash', room: 'bed', label: 'Hot wash the bedding weekly', proof: 'some', why: 'Part of a multi-part mite package. On its own it has not shown benefit.' },
  { id: 'hepa', room: 'bed', label: 'HEPA filter in the bedroom', proof: 'some', why: 'Helps inside a package where an animal or particle trigger is proven, not for everyone.' },
  { id: 'pet', room: 'living', label: 'Keep the cat out of the bedroom', proof: 'some', why: 'Reasonable where sensitization is proven. Trials tested removing the animal, which few families accept.' },
  { id: 'carpet', room: 'bed', label: 'Take up the bedroom carpet', proof: 'thin', why: 'Often advised, little evidence on its own, and costly for the family.' },
  { id: 'ozone', room: 'living', label: 'Ozone or ioniser air cleaner', proof: 'thin', why: 'No benefit, and ozone generators irritate the airway. Not recommended.' },
  { id: 'spray', room: 'bed', label: 'Mite spray on the mattress', proof: 'thin', why: 'Mite-killing sprays alone did not change asthma outcomes in trials.' },
];
export const proofScore = (ids: string[]) => ids.reduce((a, id) => a + { good: 3, some: 1, thin: -1 }[HOME.find((h) => h.id === id)?.proof ?? 'thin'], 0);

/** EPA air quality bands and what they mean for someone with asthma. */
export const AQI: { lo: number; hi: number; name: string; hue: number; say: string }[] = [
  { lo: 0, hi: 50, name: 'Good', hue: 140, say: 'Nothing to change. A good day for outdoor exercise.' },
  { lo: 51, hi: 100, name: 'Moderate', hue: 55, say: 'Unusually sensitive people should think about shortening long or hard outdoor efforts.' },
  { lo: 101, hi: 150, name: 'Unhealthy for sensitive groups', hue: 30, say: 'Outdoor exercise is still fine, but cut the hard parts: walk instead of running, or move the session to a cleaner hour. Carry the reliever.' },
  { lo: 151, hi: 200, name: 'Unhealthy', hue: 5, say: 'Everyone cuts outdoor effort. People with asthma avoid long or hard activity outside and move it indoors.' },
  { lo: 201, hi: 300, name: 'Very unhealthy', hue: 300, say: 'Health alert. People with asthma avoid all outdoor exertion; everyone else limits it.' },
  { lo: 301, hi: 500, name: 'Hazardous', hue: 340, say: 'Emergency warnings. Stay indoors with windows shut and filtered air if you have it.' },
];
export const aqiBand = (v: number) => AQI.find((b) => clamp(v, 0, 500) <= b.hi) ?? AQI[AQI.length - 1];

/* ───────────── 3. attacks and action plans ───────────── */

/** Green, yellow and red peak flow from the personal best (NHLBI: 80 to 100, 50 to 79, under 50 percent). */
export function zones(best: number) {
  const b = clamp(best, 60, 800);
  return { best: Math.round(b), green: Math.round(b * 0.8), red: Math.round(b * 0.5) };
}
export const zoneOf = (pef: number, best: number): 'green' | 'yellow' | 'red' => {
  const z = zones(best);
  const p = clamp(pef, 0, 900);
  return p >= z.green ? 'green' : p >= z.red ? 'yellow' : 'red';
};

export type Reliever = 'air' | 'ics-saba' | 'saba';
export interface Plan { age: number; best: number; reliever: Reliever; kg: number }
export interface PlanLine { zone: 'green' | 'yellow' | 'red'; title: string; lines: string[] }

/** Oral steroid line for an attack (GINA 2026 Summary Guide). */
export function predniso(age: number, kg: number): string {
  if (age >= 12) return 'prednisolone 40 to 50 mg each morning for 5 to 7 days';
  const w = clamp(kg, 5, 90);
  return `prednisolone 1 to 2 mg/kg each morning for 3 to 5 days, which is ${predMg(w, 1)} to ${predMg(w, 2)} mg at ${Math.round(w)} kg, capped at 40 mg`;
}
/** The child dose in milligrams, with the 40 mg cap. */
export const predMg = (kg: number, perKg = 2) => Math.min(40, round(clamp(kg, 2, 120) * clamp(perKg, 1, 2), 1));

/** The person's own three-zone plan. The daily reliever limit differs at 6 to 11 years (GINA 2026). */
export function planFor(p: Plan): PlanLine[] {
  const z = zones(p.best);
  const cap = p.age < 12 ? 8 : 12;
  const relief: Record<Reliever, string> = {
    air: 'low-dose ICS-formoterol, one inhalation when you need it',
    'ics-saba': 'albuterol-budesonide, two inhalations when you need it',
    saba: 'albuterol, two puffs through a spacer',
  };
  const yellow: Record<Reliever, string[]> = {
    air: ['Keep the usual maintenance doses and take extra reliever inhalations as symptoms come, never more than 6 on one occasion.',
      `Call if symptoms worsen fast, or if more than ${cap} inhalations are needed in 24 hours. Most people need far fewer.`,
      'Every extra inhalation carries anti-inflammatory treatment with it, which is what stops a bad day becoming a bad week.'],
    'ics-saba': ['Two inhalations when symptoms come, and seek care if more than 6 doses are needed in a day.',
      'The budesonide rides along with every rescue dose, so the inflammation is treated at the moment it flares.'],
    saba: ['A SABA reliever adds no anti-inflammatory treatment, so the controller has to: raise the maintenance ICS or ICS-LABA dose for 1 to 2 weeks.',
      'Call if symptoms worsen over 2 to 3 days, or if the reliever is needed again within 3 hours.'],
  };
  return [
    { zone: 'green', title: `Green, ${z.green} to ${z.best} L/min: no night waking, symptoms twice a week or less`, lines: ['Carry on with the usual treatment. Technique and adherence get checked at every visit.', `Reliever: ${relief[p.reliever]}.`, 'One inhalation of ICS-formoterol can go before exercise or a known allergen.'] },
    { zone: 'yellow', title: `Yellow, ${z.red} to ${z.green - 1} L/min: waking at night, or more reliever than usual`, lines: yellow[p.reliever] },
    { zone: 'red', title: `Red, under ${z.red} L/min: trouble speaking a sentence, or the reliever barely helps`, lines: [`Oral steroid: ${predniso(p.age, p.kg)}.`, 'Reliever while you wait, and be seen the same day. Call an ambulance if speech, color or alertness change.', 'Every red zone is a red flag: the treatment gets reviewed within a week.'] },
  ];
}

export type Grade = 'mild' | 'moderate' | 'severe' | 'life';
export interface Vitals { name: string; story: string; age: number; kg: number; spo2: number; rr: number; talk: 'sentences' | 'phrases' | 'words'; accessory: boolean; wheeze: 'some' | 'loud' | 'quiet'; pefPct: number; drowsy: boolean }

/** The GINA 2026 four classes. Saturation 94 and 92 are the band edges, and there is no heart-rate criterion. */
export function gradeAttack(v: Vitals): Grade {
  if (v.drowsy || v.wheeze === 'quiet' || v.spo2 < 88) return 'life';
  if (v.spo2 < 92 || v.talk === 'words' || v.rr > 30 || v.pefPct < 50) return 'severe';
  if (v.spo2 < 94 || v.talk === 'phrases' || v.accessory || v.pefPct < 70) return 'moderate';
  return 'mild';
}
export const GRADE_NAME: Record<Grade, string> = { mild: 'Mild', moderate: 'Moderate', severe: 'Severe', life: 'Acutely life-threatening' };

/** The first hour, by class and age (GINA 2026: lower SABA doses than in the past). */
export function firstHour(g: Grade, v: Vitals): { what: string; why: string }[] {
  const saba = {
    mild: v.age < 12 ? 'Albuterol 4 puffs through a spacer, or ICS-formoterol 2 inhalations' : 'Albuterol 4 puffs through a spacer, or budesonide-formoterol 160/4.5 two inhalations',
    moderate: 'Albuterol 4 to 6 puffs through a spacer, or 2.5 mg nebulized, up to 3 times in the first hour',
    severe: 'Albuterol 6 to 10 puffs through a spacer, or 5 mg nebulized, every 20 to 30 minutes',
    life: 'Albuterol 6 to 10 puffs or 5 mg nebulized, repeated continuously if needed, with senior help at the bedside',
  }[g];
  const out: { what: string; why: string }[] = [
    { what: saba, why: 'GINA 2026 cut the recommended SABA doses: there is little evidence for high doses outside life-threatening asthma, and beta-agonist toxicity is real.' },
    { what: `Oxygen only if saturation is under 92%, then aim 92 to 95%${v.age <= 5 ? ', and 92% or more at 5 and under' : ''}`, why: 'Higher targets have not helped and can harm. A pulse oximeter can read falsely high on darker skin, and altitude shifts the number.' },
  ];
  if (g !== 'mild') {
    out.push({ what: 'Ipratropium 4 puffs with each of up to 3 doses', why: 'Added for moderate and severe presentations. With a SABA it cuts admissions in adults and children alike.' });
    out.push({ what: predniso(v.age, v.kg), why: 'Systemic steroids for moderate and severe presentations. After an emergency visit they cut relapse in the first week (RR 0.38) and later admission (RR 0.35).' });
  }
  if (g === 'severe' || g === 'life') out.push({ what: 'Intravenous magnesium if the response is poor, and prepare for intensive care', why: 'Magnesium cuts admissions. Nebulized magnesium is no longer recommended at 5 and under, where intravenous magnesium is an alternative to ipratropium.' });
  out.push(v.age < 18
    ? { what: 'Score the severity with PRAM rather than single signs', why: 'GINA 2026 recommends a validated score under 18 years. PRAM runs 0 to 12: 0 to 3 mild, 4 to 7 moderate, 8 to 12 severe.' }
    : { what: 'Measure PEF or FEV1 early and again before discharge', why: 'The attack is the chance to confirm and document the diagnosis, which many adults have never had done.' });
  if (g === 'mild') out.push({ what: 'No routine chest film, blood gas or antibiotic', why: 'Recommended against unless the person is deteriorating, responding poorly, or another diagnosis is suspected.' });
  return out;
}

const NAMES = ['Maya', 'Dante', 'Rosa', 'Kwame', 'Lily', 'Omar', 'Grace', 'Theo', 'Nour', 'Jay', 'Ines', 'Samuel'];
const STORIES = [
  'three days of a cold, reliever every three hours since yesterday',
  'woke at 4 am breathless for the second night running',
  'ran out of the controller inhaler two weeks ago',
  'was in the emergency department for asthma six weeks ago',
  'cut the grass this afternoon, then a thunderstorm came through',
  'started work in a bakery last month and is worse by Friday',
  'took ibuprofen for a headache an hour ago, with nasal polyps on record',
];
/** A generated person in an attack: child or adult, mild to life-threatening. */
export function attackPt(seed: number): Vitals {
  const R = rng(seed * 7 + 3);
  const child = R() < 0.55;
  const age = child ? 1 + Math.floor(R() * 11) : 18 + Math.floor(R() * 55);
  const kg = child ? round(Math.max(8, 2 * age + 8 + (R() - 0.5) * 6), 1) : round(55 + R() * 40, 1);
  const pick = R();
  const g: Grade = pick < 0.3 ? 'mild' : pick < 0.62 ? 'moderate' : pick < 0.9 ? 'severe' : 'life';
  const base: Record<Grade, Omit<Vitals, 'name' | 'story' | 'age' | 'kg'>> = {
    mild: { spo2: 95 + Math.floor(R() * 3), rr: child ? 24 : 18, talk: 'sentences', accessory: false, wheeze: 'some', pefPct: 72 + Math.floor(R() * 25), drowsy: false },
    moderate: { spo2: 92 + Math.floor(R() * 2), rr: child ? 30 : 24, talk: 'phrases', accessory: true, wheeze: 'loud', pefPct: 50 + Math.floor(R() * 19), drowsy: false },
    severe: { spo2: 89 + Math.floor(R() * 3), rr: child ? 46 : 32, talk: 'words', accessory: true, wheeze: 'loud', pefPct: 28 + Math.floor(R() * 21), drowsy: false },
    life: { spo2: 84 + Math.floor(R() * 4), rr: child ? 52 : 36, talk: 'words', accessory: true, wheeze: 'quiet', pefPct: 20 + Math.floor(R() * 12), drowsy: R() < 0.6 },
  };
  return { name: NAMES[Math.floor(clamp(R(), 0, 0.999) * NAMES.length)], story: STORIES[Math.floor(clamp(R(), 0, 0.999) * STORIES.length)], age, kg, ...base[g] };
}

/** A week in the yellow zone played against the plan: peak flow morning and evening. */
export function badWeek(seed: number, best: number, treated: boolean): [number, number][] {
  const R = rng(seed + 29);
  const b = clamp(best, 60, 800);
  const pts: [number, number][] = [];
  for (let h = 0; h <= 14; h++) {
    const day = h / 2;
    const dip = 1 - 0.3 * Math.exp(-Math.pow(day - 3, 2) / (treated ? 1.6 : 5.5)) * (treated ? 0.75 : 1.35);
    const am = h % 2 === 0 ? 0.94 : 1;
    pts.push([round(day, 1), Math.round(b * clamp(dip * am + (R() - 0.5) * 0.04, 0.3, 1.05))]);
  }
  return pts;
}

/* ───────────── 4. severe asthma and biologics ───────────── */

/** A generated person for the biologic round. */
export function severePt(seed: number): Severe & { name: string } {
  const R = rng(seed * 23 + 7);
  const child = R() < 0.3;
  const age = child ? 6 + Math.floor(R() * 11) : 20 + Math.floor(R() * 55);
  const t2 = R();
  return {
    name: NAMES[Math.floor(clamp(R(), 0, 0.999) * NAMES.length)],
    age, kg: child ? round(18 + age * 2.4 + (R() - 0.5) * 8, 0) : round(55 + R() * 45, 0),
    eos: t2 < 0.25 ? Math.floor(R() * 140) : t2 < 0.85 ? 160 + Math.floor(R() * 700) : 1500 + Math.floor(R() * 900),
    feno: Math.floor(R() * 70), ige: Math.floor(R() * 900),
    sensitized: R() < 0.5, polyps: R() < 0.3, eczema: R() < 0.3, ocs: R() < 0.25, attacks: Math.floor(R() * 4),
  };
}
export interface Severe { age: number; kg: number; eos: number; feno: number; ige: number; sensitized: boolean; polyps: boolean; eczema: boolean; ocs: boolean; attacks: number }
export interface Bio { id: string; name: string; target: string; ages: string; dose: string; every: number; fits: boolean; why: string; strength: number; trial: string }

/** Which biologics this person could start, with the reason. Label ranges plus the GINA 2026 severe asthma guide. */
export function matchBiologics(p: Severe): Bio[] {
  const age = clamp(p.age, 1, 90), kg = clamp(p.kg, 8, 200), eos = clamp(p.eos, 0, 5000), feno = clamp(p.feno, 0, 200), ige = clamp(p.ige, 0, 3000);
  const trialMg = round(0.016 * ige * kg, 0);
  const igeBand = age >= 12 ? ige >= 30 && ige <= 700 && kg >= 30 && kg <= 150 : ige >= 30 && ige <= 1300 && kg >= 20 && kg <= 150;
  const out: Bio[] = [
    { id: 'oma', name: 'Omalizumab', target: 'IgE', ages: '6 years and over', every: 2, trial: 'ab-xolair',
      dose: `75 to 375 mg under the skin every 2 or 4 weeks by weight and pretreatment IgE. At ${Math.round(kg)} kg with IgE ${Math.round(ige)} IU/mL the trial rule of 0.016 mg/kg per IU/mL asks for at least ${trialMg} mg per 4 weeks, and no more than 150 mg goes into one injection site`,
      fits: age >= 6 && igeBand && p.sensitized,
      why: age < 6 ? 'Licensed from 6 years.' : !p.sensitized ? 'Needs proven sensitization to a year-round inhaled allergen.' : !igeBand ? `IgE ${Math.round(ige)} IU/mL at ${Math.round(kg)} kg falls outside the dosing table (IgE 30 to 700 from 12 years, 30 to 1300 at 6 to 11; 30 to 150 kg and 20 to 150 kg).` : 'Allergen-driven disease and childhood onset are the best predictors of response.',
      strength: p.sensitized && ige >= 30 ? 2 + (p.eczema ? 1 : 0) : 0 },
    { id: 'mep', name: 'Mepolizumab', target: 'IL-5', ages: '6 years and over', every: 4, trial: 'ab-mensa',
      dose: age >= 12 ? '100 mg under the skin every 4 weeks' : '40 mg under the skin every 4 weeks at 6 to 11 years',
      fits: age >= 6 && eos >= 150,
      why: age < 6 ? 'Licensed from 6 years.' : eos < 150 ? `Eosinophils ${Math.round(eos)}/microL. Repeat the count up to 3 times, on the lowest steroid dose, before ruling this out.` : 'Higher eosinophils, more attacks, adult onset, nasal polyps and maintenance steroids all predict a good response.',
      strength: eos >= 300 ? 3 + (p.polyps ? 1 : 0) : eos >= 150 ? 2 : 0 },
    { id: 'ben', name: 'Benralizumab', target: 'IL-5 receptor', ages: 'label 6 and over; the GINA guide lists 12 and over', every: 8, trial: 'ab-sirocco',
      dose: '30 mg every 4 weeks for 3 doses, then every 8 weeks; 10 mg at 6 to 11 years under 35 kg',
      fits: age >= 6 && eos >= 150,
      why: age < 6 ? 'Licensed from 6 years.' : eos < 150 ? 'Needs eosinophilic disease on repeated counts.' : 'The same predictors as other anti-IL-5 drugs, with an 8-week interval that suits people who travel.',
      strength: eos >= 300 ? 3 : eos >= 150 ? 2 : 0 },
    { id: 'dep', name: 'Depemokimab', target: 'IL-5, long acting', ages: '12 years and over', every: 26, trial: 'ab-swift',
      dose: '100 mg under the skin every 26 weeks, so twice a year',
      fits: age >= 12 && eos >= 150,
      why: age < 12 ? 'Licensed from 12 years.' : eos < 150 ? 'Needs eosinophilic disease on repeated counts.' : 'Two injections a year, and the first trial is judged over 6 months rather than 4. Switching from mepolizumab may be considered; from benralizumab the evidence is thinner.',
      strength: eos >= 300 ? 3 : eos >= 150 ? 2 : 0 },
    { id: 'dup', name: 'Dupilumab', target: 'IL-4 receptor alpha', ages: '6 years and over', every: 2, trial: 'ab-quest',
      dose: age >= 12 ? '400 then 200 mg every 2 weeks, or 600 then 300 mg with maintenance steroids, eczema or nasal polyps' : 'At 6 to 11 years, 300 mg every 4 weeks from 15 to under 30 kg, and 200 mg every 2 weeks at 30 kg and over',
      fits: age >= 6 && eos < 1500 && (eos >= 150 || feno >= 25 || p.ocs),
      why: age < 6 ? 'Licensed from 6 years.' : eos >= 1500 ? `Eosinophils ${Math.round(eos)}/microL sits above the 1,500 ceiling. A transient rise happens in 4 to 13% on treatment, and hypereosinophilia needs working up first.` : eos < 150 && feno < 25 && !p.ocs ? 'Needs eosinophils 150 or more, FeNO 25 or more, or maintenance oral steroids.' : 'High eosinophils and high FeNO both predict a strong response, and it treats eczema and nasal polyps too.',
      strength: (eos >= 300 ? 2 : eos >= 150 ? 1 : 0) + (feno >= 25 ? 1 : 0) + (p.eczema || p.polyps ? 1 : 0) },
    { id: 'tez', name: 'Tezepelumab', target: 'TSLP', ages: '12 years and over', every: 4, trial: 'ab-navigator',
      dose: '210 mg under the skin every 4 weeks',
      fits: age >= 12 && p.attacks >= 1,
      why: age < 12 ? 'Licensed from 12 years.' : p.attacks < 1 ? 'The label and the trials ask for a severe attack in the past year.' : 'No biomarker threshold, so it is the option when eosinophils and FeNO are low, though higher values still predict more benefit.',
      strength: 2 + (eos >= 300 ? 1 : 0) + (feno >= 25 ? 1 : 0) },
  ];
  return out.sort((a, b) => (a.fits === b.fits ? b.strength - a.strength : a.fits ? -1 : 1));
}

/** What the type 2 work-up says before any biologic. */
export function typeTwo(p: Severe) {
  const eos = clamp(p.eos, 0, 5000);
  const flags: { tone: 'ok' | 'warn' | 'stop' | 'info'; text: string }[] = [];
  if (eos >= 1500) flags.push({ tone: 'stop', text: 'Eosinophils 1,500/microL or more: think EGPA and other hypereosinophilic causes before treating this as asthma alone.' });
  else if (eos >= 300) flags.push({ tone: 'warn', text: 'Eosinophils 300/microL or more: look for and treat parasites, Strongyloides above all, before oral steroids or a biologic.' });
  if (eos < 150 && p.feno < 20 && !p.sensitized) flags.push({ tone: 'info', text: 'Nothing type 2 on this reading. Repeat eosinophils and FeNO up to 3 times, on the lowest possible steroid dose or after a skipped dose, before calling it type 2 low.' });
  if (p.ocs) flags.push({ tone: 'warn', text: 'Maintenance oral steroids suppress both markers, so these numbers understate the inflammation.' });
  if (p.ige >= 500 && p.sensitized) flags.push({ tone: 'info', text: 'Total IgE 500 IU/mL or more with fungal sensitization: check Aspergillus-specific IgG, the eosinophil count and the imaging for ABPA.' });
  return { t2: eos >= 150 || p.feno >= 20 || p.sensitized, flags };
}

/* ───────────── 5. children ───────────── */

export type WheezeId = 'transient' | 'intermediate' | 'late' | 'persistent';
/** Wheezing patterns from birth cohorts (Tucson 1995 shares, ALSPAC 2008 atopy links). */
export const WHEEZE: { id: WheezeId; name: string; share: number; hue: number; atopy: string; curve: (age: number) => number }[] = [
  { id: 'transient', name: 'Early, then gone before age 3', share: 19.9, hue: 95, atopy: 'Not linked to atopy or raised IgE. Linked to smaller airways at birth and to smoking in the household.', curve: (a) => 85 * Math.exp(-Math.pow(a - 0.8, 2) / 1.6) },
  { id: 'intermediate', name: 'Started at about 18 months', share: 9, hue: 320, atopy: 'The strongest allergy link of all the patterns: odds of atopy 8.36 (5.2 to 13.4).', curve: (a) => (a < 1.2 ? 6 : 68 * (1 - Math.exp(-(a - 1.2) / 1.1)) * (1 - 0.12 / (1 + Math.exp(-(a - 9))))) },
  { id: 'late', name: 'Started after about 3.5 years', share: 15, hue: 35, atopy: 'Also strongly linked to allergy: odds of atopy 6.6 (4.7 to 9.4).', curve: (a) => (a < 3 ? 2 : 62) * (1 - Math.exp(-(a - 3) / 2.2)) },
  { id: 'persistent', name: 'Wheezed throughout', share: 13.7, hue: 350, atopy: 'Linked to a mother with asthma and to raised IgE, with lower airway function by age 6.', curve: (a) => 68 + 6 * Math.sin(a / 2) },
];
/** Share of this pattern's children wheezing at an age, 0 to 100. */
export const wheezeAt = (id: WheezeId, age: number) => {
  const w = WHEEZE.find((x) => x.id === id) ?? WHEEZE[0];
  const a = clamp(age, 0, 18);
  const v = w.curve(a);
  return round(clamp(Number.isFinite(v) ? v : 0, 0, 100), 1);
};

export interface Pre { name: string; age: number; episodes: number; acute: number; interval: number; parent: boolean; eczema: boolean; eos: number; sens: boolean }
/** A generated preschool wheezer. */
export function preschoolPt(seed: number): Pre {
  const R = rng(seed * 13 + 5);
  return {
    name: NAMES[Math.floor(clamp(R(), 0, 0.999) * NAMES.length)],
    age: round(1.2 + R() * 3.4, 1),
    episodes: 1 + Math.floor(R() * 6),
    acute: Math.floor(R() * 3),
    interval: round(R() * 4, 1),
    parent: R() < 0.45,
    eczema: R() < 0.4,
    eos: Math.floor(R() * 700),
    sens: R() < 0.5,
  };
}
export interface ApiResult { major: number; minor: number; risk: boolean; stringent: boolean; loose: boolean; odds: string }
/** The asthma predictive index, stringent and loose (Castro-Rodriguez 2000). */
export function api(p: Pre): ApiResult {
  const major = (p.parent ? 1 : 0) + (p.eczema ? 1 : 0);
  const minor = (p.eos >= 400 ? 1 : 0) + (p.sens ? 1 : 0) + (p.interval > 1 ? 1 : 0);
  const risk = major >= 1 || minor >= 2;
  const stringent = p.episodes >= 4 && risk;
  return { major, minor, risk, stringent, loose: p.episodes >= 1 && risk, odds: stringent ? '4.3 to 9.8 times' : risk ? '2.6 to 5.5 times' : 'no raised odds on this index' };
}
export type PreMove = 'intermittent' | 'trial' | 'maintain';
/** What GINA 2026 advises for this preschool child. */
export function preschoolStep(p: Pre): { move: PreMove; step: number; say: string; next: string } {
  const a = api(p);
  if (p.acute >= 1 || p.interval > 2) return { move: 'maintain', step: 2, say: 'Daily low-dose ICS with an as-needed SABA. One or more clinician-confirmed wheezing episodes needing acute care in 12 months, or symptoms between episodes more than twice a week, is what calls for maintenance ICS.', next: 'Review at 2 to 3 months. Fewer episodes fits the diagnosis, and a good response should prompt a dose reduction rather than carrying on at the same dose.' };
  if (p.episodes >= 2 && a.risk) return { move: 'trial', step: 2, say: 'A 2 to 3 month trial of daily low-dose ICS with an as-needed SABA, run as the diagnostic trial.', next: 'If nothing changes, stop it and look again at the diagnosis instead of stepping up.' };
  return { move: 'intermittent', step: 1, say: 'Occasional non-severe symptoms with viral colds: intermittent ICS may be considered, and the evidence for maintenance ICS here is insufficient.', next: 'Record "suspected asthma" and keep following up, because only one or two of the three criteria are met.' };
}

/** Height on and off ICS: about 0.48 cm lost in year 1, little measurable after (Cochrane 2014; CAMP adult height 1.2 cm). */
export function icsHeight(years: number, startCm: number, perYear: number, on: boolean): [number, number][] {
  const pts: [number, number][] = [];
  const n = Math.max(1, Math.round(clamp(years, 1, 14)));
  let h = clamp(startCm, 60, 200);
  const rate = clamp(perYear, 2, 9);
  for (let y = 0; y <= n; y++) {
    pts.push([y, round(h, 1)]);
    const lost = on ? (y === 0 ? 0.48 : y === 1 ? 0.14 : 0) : 0;
    h += Math.max(0, rate - lost);
  }
  return pts;
}
export const heightGap = (years: number, startCm: number, perYear: number) => {
  const off = icsHeight(years, startCm, perYear, false);
  const on = icsHeight(years, startCm, perYear, true);
  return round(off[off.length - 1][1] - on[on.length - 1][1], 2);
};

/** Days a canister lasts: actuations divided by puffs a day. */
export const daysSupply = (actuations: number, puffsADay: number) => (puffsADay <= 0 ? 0 : Math.floor(clamp(actuations, 1, 400) / clamp(puffsADay, 0.5, 40)));
export const daysSupplyText = (actuations: number, puffsADay: number) => (puffsADay <= 0 ? 'no doses taken, so it does not run out' : `${daysSupply(actuations, puffsADay)} days`);
/** Tidal breaths that empty a spacer (Schultz 2010): 2 for a small chamber, 3 for a 500 mL one. */
export const spacerBreaths = (mL: number) => (clamp(mL, 50, 900) >= 400 ? 3 : 2);

export const TESTS: SelfTest[] = [
  ['green zone at a personal best of 400', zones(400).green, 320, 0],
  ['red zone at a personal best of 400', zones(400).red, 200, 0],
  ['peak flow 210 of a best of 400 is the yellow zone', zoneOf(210, 400) === 'yellow' ? 1 : 0, 1, 0],
  ['prednisolone 2 mg/kg at 14 kg', predMg(14), 28, 0.01],
  ['prednisolone 2 mg/kg at 35 kg hits the 40 mg cap', predMg(35), 40, 0.01],
  ['omalizumab trial rule at 40 kg and IgE 300, mg per 4 weeks', round(0.016 * 300 * 40, 0), 192, 0.5],
  ['a 200-dose canister at 4 puffs a day', daysSupply(200, 4), 50, 0],
  ['breaths to empty a 145 mL spacer', spacerBreaths(145), 2, 0],
  ['breaths to empty a 500 mL spacer', spacerBreaths(500), 3, 0],
  ['6 micron particles hit the throat more than 1.5 micron ones', sizeDeposit(6, 30).throat - sizeDeposit(1.5, 30).throat > 20 ? 1 : 0, 1, 0],
  ['1.5 micron particles are breathed out again more', sizeDeposit(1.5, 30).out - sizeDeposit(6, 30).out > 10 ? 1 : 0, 1, 0],
  ['a warm-up roughly halves the fall in FEV1', round(eibCurve({ minutes: 20, severity: 30, warmUp: true, pre: 'none', cold: false }).worst / eibCurve({ minutes: 20, severity: 30, warmUp: false, pre: 'none', cold: false }).worst, 2), 0.55, 0.03],
  ['saturation 90% with words only grades as severe', gradeAttack({ ...attackPt(1), spo2: 90, talk: 'words', drowsy: false, wheeze: 'loud', rr: 28, pefPct: 55 }) === 'severe' ? 1 : 0, 1, 0],
  ['a quiet chest grades as life-threatening', gradeAttack({ ...attackPt(1), spo2: 95, talk: 'sentences', drowsy: false, wheeze: 'quiet', rr: 20, pefPct: 80 }) === 'life' ? 1 : 0, 1, 0],
  ['height given up over 5 years on ICS, centimetres', heightGap(5, 110, 6), 0.6, 0.01],
  ['air quality 120 is unhealthy for sensitive groups', aqiBand(120).lo, 101, 0],
];
