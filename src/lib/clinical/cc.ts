import { approach, clamp, fit, normals } from '@/lib/longrun';
import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// Children with complex and inherited conditions. Pure functions; every simulated course is a teaching model.
export { clamp };
export const round = (v: number, d = 0) => { const k = 10 ** d; return Number.isFinite(v) ? Math.round(v * k) / k : 0; };
type R01 = () => number;
const pickOf = <T>(R: R01, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];
const between = (R: R01, a: number, b: number) => a + (b - a) * R();
const shuffle = <T>(R: R01, xs: readonly T[]) => xs.map((x) => [R(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const fToC = (f: number) => ((f - 32) * 5) / 9;
export const commas = (v: number) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const ageWord = (a: number) => (a < 1 / 24 ? 'newborn' : a < 2 ? `${Math.max(1, Math.round(a * 12))} months` : `${Math.floor(a + 0.01)} years`);

/* ───────── the net round one child ───────── */
export type Kind = 'clinic' | 'drug' | 'device' | 'people';
export interface NetNode { id: string; kind: Kind; name: string; text: string; fault?: string; fix?: string; hue: number }
export interface Net { name: string; age: number; kg: number; nodes: NetNode[]; edges: [string, string, number][]; direct: number; clinics: number; drugs: number }
interface Prob { id: string; clinic: string; drugs: string[]; devices: string[]; h: number; hue: number; says: string }
export const PROBS: Prob[] = [
  { id: 'lung', clinic: 'Lung', drugs: ['Budesonide neb'], devices: ['Oxygen'], h: 2, hue: 200, says: 'Lung disease of prematurity' },
  { id: 'gut', clinic: 'Gut and feeding', drugs: ['Omeprazole'], devices: ['Feeding tube'], h: 5, hue: 32, says: 'Cannot swallow safely' },
  { id: 'brain', clinic: 'Neurology', drugs: ['Levetiracetam'], devices: [], h: 1, hue: 262, says: 'Seizures' },
  { id: 'shunt', clinic: 'Neurosurgery', drugs: [], devices: ['Shunt'], h: 0.5, hue: 225, says: 'Hydrocephalus' },
  { id: 'airway', clinic: 'Ear, nose, throat', drugs: ['Saline neb'], devices: ['Tracheostomy'], h: 8, hue: 175, says: 'Narrow windpipe' },
  { id: 'heart', clinic: 'Heart', drugs: ['Furosemide'], devices: [], h: 0.5, hue: 350, says: 'Repaired heart defect' },
  { id: 'tone', clinic: 'Rehab', drugs: ['Baclofen'], devices: ['Leg braces'], h: 4, hue: 95, says: 'Tight muscles' },
  { id: 'endo', clinic: 'Hormones', drugs: ['Hydrocortisone'], devices: [], h: 0.5, hue: 312, says: 'Weak adrenal glands' },
];
const KIDS = ['Ada', 'Bilal', 'Chloe', 'Diego', 'Esra', 'Femi', 'Grace', 'Hoang', 'Isla', 'Jamal'];
export function net(seed: number): Net {
  const R = rng(seed * 13 + 5); const name = pickOf(R, KIDS); const age = 2 + Math.floor(R() * 9); const kg = round(8 + age * 1.9 + R() * 3, 0);
  const ps = [PROBS[1], ...shuffle(R, PROBS.filter((p) => p.id !== 'gut')).slice(0, 4)];
  const nodes: NetNode[] = []; const edges: [string, string, number][] = [];
  for (const p of ps) {
    const c = `c-${p.id}`; nodes.push({ id: c, kind: 'clinic', name: p.clinic, hue: p.hue, text: `${p.says}. Seen every ${pickOf(R, [3, 4, 6])} months. Last letter sent to the primary doctor.` });
    p.drugs.forEach((d, i) => { nodes.push({ id: `d-${p.id}-${i}`, kind: 'drug', name: d, hue: p.hue, text: `One prescriber, one strength, dose checked at today’s weight of ${kg} kg.` }); edges.push([c, `d-${p.id}-${i}`, p.hue]); });
    p.devices.forEach((d, i) => { nodes.push({ id: `v-${p.id}-${i}`, kind: 'device', name: d, hue: p.hue, text: 'In use. Size, date and a phone number are on the care plan. A spare or back-up plan is at home.' }); edges.push([c, `v-${p.id}-${i}`, p.hue]); });
  }
  nodes.push({ id: 'p-parents', kind: 'people', name: 'Parents', hue: 325, text: 'Both trained and checked this year. They share the nights.' });
  nodes.push({ id: 'p-page', kind: 'people', name: 'Emergency page', hue: 325, text: `Rewritten 2 months ago with the weight of ${kg} kg. Copies at school and on the phone.` });
  nodes.push({ id: 'p-lead', kind: 'people', name: 'Primary care', hue: 325, text: 'Holds the one drug list and answers first, day or night.' });
  const at = (id: string) => nodes.find((n) => n.id === id);
  const drugs = nodes.filter((n) => n.kind === 'drug'), devs = nodes.filter((n) => n.kind === 'device'), clin = nodes.filter((n) => n.kind === 'clinic');
  const d1 = pickOf(R, drugs); const d2 = pickOf(R, drugs.filter((d) => d.id !== d1.id)); const v1 = pickOf(R, devs.filter((d) => d.name !== 'Shunt').concat(devs.filter((d) => d.name === 'Shunt').slice(0, 0)));
  const other = pickOf(R, clin.filter((c) => !edges.some((e) => e[0] === c.id && e[1] === d1.id))); const [b1, b2] = shuffle(R, clin);
  const faults: (() => void)[] = [
    () => { d1.text = `Also prescribed by ${other.name}, in a bottle twice as strong. The label on each says “3 mL”.`; d1.fault = 'Two prescribers, two strengths: the child can get double the dose.'; d1.fix = 'One prescriber, one strength. Take the other bottle away and have the parent draw up a dose.'; edges.push([other.id, d1.id, other.hue]); },
    () => { d2.text = 'Last renewed 14 months ago by a doctor who has left. The bottle lasts 9 more days.'; d2.fault = 'Nobody owns this prescription. Some drugs cannot stop suddenly.'; d2.fix = 'Name an owner today and renew it. Check that it is still needed at this weight.'; const i = edges.findIndex((e) => e[1] === d2.id); if (i >= 0) edges.splice(i, 1); },
    () => { v1.text = 'In use. The family does not know the size, and there is no spare at home.'; v1.fault = 'No spare and no size: one failure at night becomes an ambulance trip.'; v1.fix = 'Order the spare (and one size smaller for a tube), write the size on the page, practice once.'; },
    () => { const p = at('p-page'); if (p) { p.text = `Written 19 months ago. Weight on it: ${Math.max(5, kg - 5)} kg. Today: ${kg} kg.`; p.fault = 'Old weight, so every dose on the page is wrong.'; p.fix = 'Rewrite after each admission, operation or dose change, and at least once a year.'; } },
    () => { const p = at('p-parents'); if (p) { p.text = 'The mother does all the care. The father was never trained. She last slept a full night in the spring.'; p.fault = 'One trained person is one illness away from an admission.'; p.fix = 'Train a second person, ask for nursing hours and respite.'; } },
    () => { b1.text = `Asks for blood every month, on a Tuesday. ${b2.name} asks for the same tests, on a Friday.`; b1.fault = 'The same blood test twice, on two days, by two clinics.'; b1.fix = 'One draw, results to both. Put the two visits on one day.'; },
    () => { const p = at('p-lead'); if (p) { p.text = 'Gets letters from three of the five clinics. The practice closes at 5 pm and has no night number.'; p.fault = 'No one has the whole picture, and nobody answers at night.'; p.fix = 'Name a lead, keep one list, and give the family a number that is answered at night.'; } },
  ];
  const chosen = shuffle(R, faults.map((_, i) => i)); let n = 0; const want = 3 + (R() < 0.4 ? 1 : 0);
  for (const i of chosen) { if (n >= want) break; faults[i](); n++; }
  return { name, age, kg, nodes, edges, direct: ps.reduce((a, p) => a + p.h, 2), clinics: clin.length, drugs: drugs.length };
}
export interface Fixes { day: boolean; list: boolean; nurse: boolean }
/** Hours a week a family spends. Teaching model, sized to the national survey medians (11 to 15 direct, 2 coordination). */
export function hours(n: Pick<Net, 'direct' | 'clinics' | 'drugs'>, f: Fixes) {
  const direct = f.nurse ? Math.max(4, n.direct * 0.55) : n.direct;
  const coord = (0.25 * n.clinics + 0.2 * n.drugs) * (f.list ? 0.55 : 1);
  const travel = n.clinics * 0.55 * (f.day ? 0.4 : 1);
  return { direct: round(direct, 1), coord: round(coord, 1), travel: round(travel, 1), all: round(direct + coord + travel, 1) };
}

/* ───────── feeding tube ───────── */
export type TubeKind = 'out' | 'blocked' | 'leak' | 'red';
export type TubeAct = 'team' | 'replace' | 'xray' | 'flush' | 'fit' | 'seen';
export interface TubeCall { kind: TubeKind; weeks: number; hours: number; deep: boolean }
export const TUBE_ACTS: { v: TubeAct; l: string }[] = [
  { v: 'team', l: 'Call the team that placed it' }, { v: 'replace', l: 'Put the spare in now' }, { v: 'xray', l: 'Hold the opening, replace under X-ray' },
  { v: 'flush', l: 'Warm water, push and pull' }, { v: 'fit', l: 'Check balloon, ring, feeds' }, { v: 'seen', l: 'Be seen today' },
];
export function tubeAct(c: TubeCall): TubeAct {
  if (c.kind === 'blocked') return 'flush';
  if (c.kind === 'leak') return 'fit';
  if (c.kind === 'red') return 'seen';
  if (c.weeks < 12) return 'team';
  return c.deep ? 'xray' : 'replace';
}
/** Drawn width of the opening, 0 to 1. Teaching model: shrinks over hours, faster in a young tract. */
export const opening = (hoursOut: number, weeks: number) => clamp(approach(1, 0.08, weeks < 12 ? 3 : 7, hoursOut), 0.05, 1);
export function tubeCall(seed: number): TubeCall & { who: string; story: string } {
  const R = rng(seed * 7 + 3); const kind = pickOf(R, ['out', 'out', 'out', 'blocked', 'leak', 'red'] as const); const weeks = pickOf(R, [3, 5, 8, 10, 20, 40, 90, 150]); const deep = kind === 'out' && weeks >= 12 && R() < 0.3; const hrs = round(between(R, 0.3, 7), 1);
  const who = `${pickOf(R, KIDS)}, ${pickOf(R, ['14 months', '3 years', '6 years', '11 years', '16 years'])}`;
  const story = kind === 'out' ? `The tube came out ${hrs} hours ago. It was placed ${weeks} weeks ago and ends in the ${deep ? 'small bowel' : 'stomach'}.`
    : kind === 'blocked' ? 'The feed will not run. It began after a crushed tablet. The tube has not moved.'
      : kind === 'leak' ? `Milk leaks round the tube since Monday. The skin is damp but calm, no fever. Placed ${weeks} weeks ago.`
        : 'Redness has spread three finger widths from the tube since yesterday. The skin is hot. Temperature 101.5 °F.';
  return { kind, weeks, hours: hrs, deep, who, story };
}

/* ───────── emergency page ───────── */
export interface PageFact { id: string; t: string; d: string }
export const PAGE_FACTS: PageFact[] = [
  { id: 'danger', t: 'What kills fast, first move', d: 'Blocked tracheostomy: suction, change the tube, bag through it.' },
  { id: 'base', t: 'Usual state', d: 'Oxygen 94% on room air. Smiles, does not speak. Moves the right side less.' },
  { id: 'id', t: 'Name, weight, language', d: 'Noor, 4 years, 14 kg. Parents speak Arabic and some English.' },
  { id: 'devices', t: 'Devices, sizes, dates', d: 'Tracheostomy size 4.0. Central line right chest. Shunt right side.' },
  { id: 'fever', t: 'Fever rule', d: 'Over 100.4 °F: culture from the line and IV antibiotic at once.' },
  { id: 'allergy', t: 'Allergies', d: 'Latex: swelling of the face.' },
  { id: 'drugs', t: 'Drugs with doses', d: 'Three drugs, in mg and mL, checked this month.' },
  { id: 'call', t: 'Who answers at night', d: 'Complex care doctor on call, neurosurgery on call.' },
  { id: 'goals', t: 'Goals of care', d: 'Full treatment. Parents want to be in the room.' },
  { id: 'ops', t: 'List of 14 operations', d: 'With dates and surgeons.' },
  { id: 'birth', t: 'Birth history', d: 'Born at 26 weeks, 820 g.' },
  { id: 'ther', t: 'Names of therapists', d: 'Speech, physical, occupational, music.' },
  { id: 'gene', t: 'Genetic report', d: 'Four pages.' },
  { id: 'ins', t: 'Insurance numbers', d: 'Two plans.' },
];
export interface Night { id: string; t: string; needs: string[]; end: string }
export const NIGHTS: Night[] = [
  { id: 'air', t: 'Oxygen 78%, chest not moving well', needs: ['danger', 'devices', 'id'], end: 'The right tube size goes in and the oxygen climbs.' },
  { id: 'fev', t: 'Temperature 102 °F, playing', needs: ['fever', 'devices', 'id', 'allergy'], end: 'Culture from the line and the first antibiotic dose, without latex gloves.' },
  { id: 'sleepy', t: 'Vomiting and hard to wake', needs: ['base', 'devices', 'call'], end: 'This is not her usual state. Brain scan and neurosurgery for the shunt.' },
  { id: 'new', t: 'Brought by a neighbor, parents on the way', needs: ['id', 'drugs', 'goals', 'allergy'], end: 'Safe doses, the right language, and the parents’ wishes are known.' },
];
/** Minutes until a stranger has what the night needs: 0.2 min per line read on the page, 9 min for each fact that must be found elsewhere. */
export function pageMinutes(page: string[], night: Night) {
  const last = Math.max(0, ...night.needs.map((n) => page.indexOf(n) + 1)); const missing = night.needs.filter((n) => !page.includes(n));
  return { min: round(last * 0.2 + missing.length * 9, 1), missing };
}
export const BEST_PAGE = ['danger', 'id', 'devices', 'base', 'fever', 'allergy', 'drugs', 'call'];

/* ───────── lifelines and audits ───────── */
/** Ages drawn on a stretched scale: early childhood gets more room. Returns 0 to 1. */
export const LIFE: [number, number][] = [[0, 0], [1, 0.14], [3, 0.28], [5, 0.37], [10, 0.5], [16, 0.63], [21, 0.71], [40, 0.88], [60, 1]];
export function lifeX(age: number, max = 60) {
  const f = (a: number) => { const v = clamp(a, 0, 60); let i = 1; while (i < LIFE.length - 1 && LIFE[i][0] < v) i++; const [a0, y0] = LIFE[i - 1], [a1, y1] = LIFE[i]; return y0 + ((v - a0) / (a1 - a0)) * (y1 - y0); };
  return clamp(f(age) / f(max), 0, 1);
}
export function lifeAge(x: number, max = 60) { let lo = 0, hi = max; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lifeX(m, max) < x) lo = m; else hi = m; } return (lo + hi) / 2; }
export type Organ = 'brain' | 'eye' | 'ear' | 'neck' | 'lung' | 'heart' | 'spleen' | 'gut' | 'kidney' | 'blood' | 'thyroid' | 'shield' | 'person';
export interface Rule { id: string; label: string; hue: number; organ: Organ; from: number; to: number; dots?: number[]; say: (age: number) => string }
export const inSpan = (r: Rule, age: number) => age >= r.from - 1e-9 && age <= r.to + 1e-9;

export type Geno = 'SS' | 'SC';
/** Penicillin V dose in mg, twice a day. 0 = not routine. */
export const penicillin = (age: number, geno: Geno = 'SS') => (geno !== 'SS' || age < 0 || age >= 5 ? 0 : age < 3 ? 125 : 250);
export type Tcd = 'normal' | 'conditional' | 'abnormal';
export const tcdBand = (v: number): Tcd => (v < 170 ? 'normal' : v < 200 ? 'conditional' : 'abnormal');
export const isScdFever = (f: number) => fToC(f) >= 38.5 - 0.005;
export const scdRules = (g: Geno): Rule[] => {
  const ss = g === 'SS';
  const all: (Rule | null)[] = [
    ss ? { id: 'pen', label: 'Penicillin', hue: 28, organ: 'spleen', from: 0, to: 5, dots: [3], say: (a) => (a < 3 ? 'Penicillin V 125 mg twice a day, started by 2 months.' : a < 5 ? 'Penicillin V 250 mg twice a day since the third birthday.' : 'Fifth birthday: stop if the pneumococcal series is complete, the spleen is still there and there was no invasive infection.') } : null,
    { id: 'vac', label: 'Extra vaccines', hue: 150, organ: 'shield', from: 0.16, to: 40, dots: [0.17, 0.5, 1, 6, 10], say: (a) => (a < 6 ? 'Pneumococcal PCV15 or PCV20 series, MenACWY early in life, flu every year from 6 months.' : a < 10 ? 'One PCV20 or PPSV23 if there was never a PCV20. MenACWY boosters, flu every year.' : 'MenB from 10 years. MenACWY boosters, flu every year.') },
    { id: 'hu', label: 'Hydroxyurea', hue: 350, organ: 'blood', from: 0.75, to: 40, say: (a) => (ss ? (a < 18 ? 'Offer from 9 months, well or not: 20 mg/kg a day, raised by blood count.' : 'Go on. Adults start at 15 mg/kg. Ask about pregnancy plans.') : 'HbSC: not routine. A decision with hematology for frequent pain or anemia.') },
    { id: 'cbc', label: 'Blood count', hue: 330, organ: 'blood', from: 0.16, to: 40, say: (a) => (a < 0.75 || !ss ? 'Blood count with reticulocytes every 6 to 12 months. Know the usual hemoglobin.' : 'Every 2 to 3 months on a steady hydroxyurea dose, every 4 weeks while adjusting.') },
    ss ? { id: 'tcd', label: 'Brain Doppler', hue: 262, organ: 'brain', from: 2, to: 16, say: () => 'Transcranial Doppler every year from 2 to 16.' } : null,
    { id: 'urine', label: 'Urine albumin', hue: 45, organ: 'kidney', from: 10, to: 40, say: (a) => (a < 18 ? 'Albumin to creatinine ratio every year from 10.' : 'Every year. Albuminuria in an adult: ACE inhibitor even with normal pressure.') },
    { id: 'eye', label: 'Dilated eye exam', hue: 200, organ: 'eye', from: 10, to: 40, say: () => (ss ? 'From 10, then every 1 to 2 years.' : 'From 10, then every 1 to 2 years. HbSC has the highest risk of eye disease.') },
    { id: 'move', label: 'Plan for adult care', hue: 180, organ: 'person', from: 12, to: 21, say: (a) => (a < 16 ? 'Start: own words for the disease, own drug names.' : 'Name the adult doctor, meet before the move, no gap in hydroxyurea.') },
  ];
  return all.filter((x): x is Rule => x !== null);
};
export const SCD_ALWAYS = 'At every visit: fever plan, spleen, pain, breathlessness, school, sleep. Echo only for symptoms.';

export interface AuditRow { id: string; label: string; text: string; gap: boolean; why: string }
export interface AuditCase { who: string; age: number; rows: AuditRow[] }
type Cand = { id: string; label: string; ok: string; whyOk: string; bad?: string; whyBad?: string };
function deal(R: R01, cands: Cand[], want: number): AuditRow[] {
  const can = shuffle(R, cands.filter((c) => c.bad)); const bad = new Set(can.slice(0, want).map((c) => c.id));
  return cands.map((c) => (bad.has(c.id) ? { id: c.id, label: c.label, text: c.bad ?? '', gap: true, why: c.whyBad ?? '' } : { id: c.id, label: c.label, text: c.ok, gap: false, why: c.whyOk }));
}
export function scdAudit(seed: number): AuditCase {
  const R = rng(seed * 17 + 2); const g: Geno = R() < 0.72 ? 'SS' : 'SC'; const age = pickOf(R, [1, 2, 4, 6, 8, 11, 13, 15, 19, 26]); const ss = g === 'SS'; const c: Cand[] = [];
  if (ss && age < 5) c.push({ id: 'pen', label: 'Penicillin V', ok: `${penicillin(age)} mg twice a day`, whyOk: 'The right dose for this age.', bad: age >= 3 ? '125 mg twice a day' : 'none; “he has had his vaccines”', whyBad: age >= 3 ? 'From the third birthday it is 250 mg twice a day.' : 'Penicillin runs beside the vaccines, from 2 months to at least 5 years.' });
  if (!ss && age < 5) c.push({ id: 'pen', label: 'Penicillin V', ok: 'none', whyOk: 'In HbSC penicillin is not routine; centers differ.' });
  c.push({ id: 'vac', label: 'Pneumococcal vaccine', ok: 'series complete with PCV20', whyOk: 'Nothing more is needed after a series with PCV20.', bad: 'two doses in infancy, none since', whyBad: 'The series is not complete.' });
  if (age >= 11) c.push({ id: 'menb', label: 'MenB vaccine', ok: 'given at 10 and 11', whyOk: 'It starts at 10.', bad: 'never', whyBad: 'MenB is advised from 10 years in sickle cell disease.' });
  if (ss) c.push({ id: 'hu', label: 'Hydroxyurea', ok: 'daily, count 7 weeks ago', whyOk: 'On a steady dose the count is every 2 to 3 months.', bad: 'not offered: “no crises yet”', whyBad: age < 18 ? 'It is offered to all children with HbSS from 9 months, before the first crisis.' : 'An adult with HbSS and no hydroxyurea needs at least the talk, and a record of why not.' });
  if (ss && age >= 3 && age <= 16) c.push({ id: 'tcd', label: 'Brain Doppler', ok: '8 months ago, 141 cm/s', whyOk: 'Yearly from 2 to 16, and normal under 170.', bad: `last at age ${Math.max(2, age - 3)}`, whyBad: 'It is due every year from 2 to 16.' });
  if (!ss && age >= 2 && age <= 16) c.push({ id: 'tcd', label: 'Brain Doppler', ok: 'never', whyOk: 'Not used in HbSC: the stroke risk it measures belongs to HbSS and HbS-beta-zero.' });
  if (age >= 11) { c.push({ id: 'urine', label: 'Urine albumin', ok: '9 months ago, normal', whyOk: 'Yearly from 10.', bad: 'never', whyBad: 'Every year from 10. It is the first sign of kidney harm.' }); c.push({ id: 'eye', label: 'Dilated eye exam', ok: '14 months ago, normal', whyOk: 'Every 1 to 2 years is enough.', bad: 'vision chart at school only', whyBad: 'A chart does not see the edge of the retina. A dilated exam starts at 10.' }); }
  c.push({ id: 'echo', label: 'Echocardiogram', ok: 'never; no breathlessness', whyOk: 'Echo is for symptoms, not a routine screen.' });
  c.push({ id: 'folic', label: 'Folic acid', ok: 'not taken', whyOk: 'No longer needed with a normal diet, by the 2024 AAP report.' });
  if (age < 18) c.push({ id: 'fever', label: 'Fever plan', ok: 'in writing, one number, one hospital', whyOk: 'One clear number is what works at 2 am.', bad: '“call us if it lasts two days”', whyBad: 'Fever is a same-hour emergency: culture and IV antibiotic.' });
  const n = Math.min(c.filter((x) => x.bad).length, 1 + Math.floor(R() * 3));
  return { who: `${pickOf(R, KIDS)}, ${age} years, Hb${g}`, age, rows: deal(R, c, n) };
}

/* ───────── Doppler wave ───────── */
export interface Dop { v: number; rate: number; shape: number; prev: number; geno: Geno; age: number }
export function doppler(seed: number): Dop {
  const R = rng(seed * 11 + 9); const band = pickOf(R, ['n', 'n', 'c', 'a'] as const);
  const v = Math.round(band === 'n' ? between(R, 105, 162) : band === 'c' ? between(R, 176, 193) : between(R, 207, 250));
  return { v, rate: Math.round(between(R, 82, 118)), shape: between(R, 0, 1), prev: Math.round(clamp(v - between(R, 5, 45), 90, 199)), geno: 'SS', age: 2 + Math.floor(R() * 14) };
}
const rawWave = (p: number, s: number) => { const q = ((p % 1) + 1) % 1; const up = 0.12; const b = 0.4 + 0.12 * s; const d = (q - up) / (1 - up); return q < up ? b + (1 - b) * Math.sin((q / up) * (Math.PI / 2)) * 1 : b + (1 - b) * Math.exp(-d * 3) + 0.1 * Math.exp(-(((d - 0.32) / 0.09) ** 2)) - (1 - b) * Math.exp(-3) * d; };
export const waveMean = (s: number) => { let a = 0; for (let i = 0; i < 400; i++) a += rawWave((i + 0.5) / 400, s); return a / 400; };
/** Speed at beat phase p for a wave whose time average is v. */
export const dopAt = (d: Pick<Dop, 'v' | 'shape'>, p: number, m = waveMean(d.shape)) => (d.v * rawWave(p, d.shape)) / m;

/* ───────── hydroxyurea ───────── */
export const HU_MAX = 35;
export const huStart = (age: number, ckd = false) => (ckd ? 7.5 : age >= 18 ? 15 : 20);
export const huDose = (kg: number, perKg: number) => { const mg = clamp(kg, 3, 150) * clamp(perKg, 0, HU_MAX); return { exact: round(mg), given: Math.min(Math.round(mg / 50) * 50, Math.floor((clamp(kg, 3, 150) * HU_MAX) / 50) * 50) }; };
export type HuMove = 'raise' | 'same' | 'hold' | 'restart';
export interface HuVisit { week: number; anc: number; plt: number; hbf: number; perKg: number; onDose: number; held: boolean; dip: boolean }
export function huRule(v: HuVisit, age: number): { move: HuMove; why: string } {
  const floor = age < 5 ? 1250 : 2000; const low = v.anc < floor || v.plt < 80;
  if (v.held) return low ? { move: 'hold', why: `Still low. Count again in a week. The floor here is an ANC of ${commas(floor)} and 80,000 platelets.` } : { move: 'restart', why: 'Recovered. Restart 5 mg/kg lower.' };
  if (low) return { move: 'hold', why: v.plt < 80 ? 'Platelets under 80,000: hold and count every week.' : `ANC under ${commas(floor)}: hold and count every week.` };
  if (v.anc <= 4000) return { move: 'same', why: v.anc < 2000 ? 'Between 1,250 and 2,000: accepted in a young child. Do not go up.' : 'In the goal of 2,000 to 4,000. This is the dose for now.' };
  if (v.perKg >= HU_MAX) return { move: 'same', why: 'Already at the maximum of 35 mg/kg. Ask about missed doses, then give it 6 months.' };
  return v.onDose < 8 ? { move: 'same', why: `Only ${v.onDose} weeks on this dose. Steps are 8 weeks apart.` } : { move: 'raise', why: 'ANC above 4,000 after 8 weeks: up by 5 mg/kg.' };
}
export interface HuPt { name: string; age: number; kg: number; base: number; mtd: number; sens: number; seed: number }
export function huPatient(seed: number): HuPt { const R = rng(seed * 19 + 4); const age = pickOf(R, [1, 2, 3, 6, 9, 12, 15, 24]); return { name: pickOf(R, KIDS), age, kg: Math.round(age < 18 ? 9 + age * 3 + R() * 4 : 58 + R() * 20), base: between(R, 7200, 11000), mtd: between(R, 21, 32), sens: between(R, 0.8, 1.2), seed }; }
/** One blood count. ANC falls with dose so that it reaches 3,000 at the child's own top dose; now and then a virus pulls it down. */
export function huCount(p: HuPt, i: number, week: number, perKg: number, onDose: number, prev?: HuVisit, held = false): HuVisit {
  const N = normals(p.seed * 101 + i * 7 + 1); const R = rng(p.seed * 31 + i * 5 + 2); const dose = held ? perKg * Math.pow(0.5, onDose / 1.2) : perKg; const eff = prev ? approach(0, 1, 3, onDose + 2) : 0;
  const dip = i > 0 && !held && perKg > 0 && R() < 0.13; const k = Math.log(p.base / 3000) / p.mtd;
  const steady = p.base * Math.exp(-k * dose * (prev ? Math.max(0.55, eff) : 0)); const wasDip = held && prev?.dip; const anc = steady * Math.exp(N() * 0.1) * (dip ? 0.3 : wasDip ? 0.75 : 1);
  const plt = 390 * Math.exp(-0.013 * dose) * Math.exp(N() * 0.08) * (dip ? 0.32 : 1);
  const goalF = 4 + 26 * (1 - Math.exp(-0.055 * perKg * p.sens)); const hbf = prev ? approach(prev.hbf, held ? 8 : goalF, 14, Math.max(1, week - prev.week)) : 7;
  return { week, anc: Math.round(clamp(anc, 150, 16000) / 50) * 50, plt: Math.round(clamp(plt, 20, 600)), hbf: round(clamp(hbf, 1, 40), 1), perKg, onDose, held, dip };
}

/* ───────── sickling ───────── */
/** Share of cells that sickle at an oxygen saturation, given HbF percent. Teaching model of a steep curve that HbF shifts. */
export const sickled = (hbf: number, sat: number, dry = false) => { const mid = 66 - 1.15 * clamp(hbf, 0, 40) + (dry ? 9 : 0); return 1 / (1 + Math.exp((clamp(sat, 10, 100) - mid) / 6.5)); };
export interface Rbc { rank: number; x0: number; lane: number; tilt: number }
export function cells(n: number, seed = 5): Rbc[] { const R = rng(seed); const ranks = shuffle(R, Array.from({ length: n }, (_, i) => (i + 0.5) / n)); return ranks.map((rank, i) => ({ rank, x0: (i + R() * 0.5) / n, lane: (i % 3) - 1 + (R() - 0.5) * 0.35, tilt: R() * 180 })); }

/* ───────── CFTR ───────── */
export type Cls = '1' | '2' | '3' | '4' | '5' | 'n';
export interface Mods { corr: boolean; pot: boolean }
export const CLS: Record<Cls, { name: string; ex: string; made: number; reach: number; open: number; pass: number; say: string }> = {
  '1': { name: 'Class 1', ex: 'stop signal', made: 0, reach: 1, open: 1, pass: 1, say: 'No protein is made. Correctors and potentiators have nothing to act on.' },
  '2': { name: 'Class 2', ex: 'F508del', made: 1, reach: 0.03, open: 0.3, pass: 1, say: 'Made, but folded wrongly and thrown away before it reaches the surface.' },
  '3': { name: 'Class 3', ex: 'G551D', made: 1, reach: 1, open: 0.02, pass: 1, say: 'Reaches the surface, but the gate stays shut.' },
  '4': { name: 'Class 4', ex: 'R117H', made: 1, reach: 1, open: 0.7, pass: 0.18, say: 'The gate opens, but little chloride passes.' },
  '5': { name: 'Class 5', ex: 'fewer copies', made: 0.12, reach: 1, open: 1, pass: 1, say: 'A normal channel, but too few of them.' },
  n: { name: 'Working copy', ex: 'no change', made: 1, reach: 1, open: 1, pass: 1, say: 'Works as it should. One such copy is enough to stay healthy: a carrier.' },
};
export function allele(c: Cls, m: Mods) {
  const a = CLS[c]; const reach = c === '2' && m.corr ? 0.35 : a.reach; const open = !m.pot ? a.open : c === '2' ? 0.7 : c === '3' ? 0.4 : c === '4' ? 0.95 : a.open;
  return { made: a.made, reach: a.made * reach, open: a.made * reach * open, flow: a.made * reach * open * a.pass };
}
export function cftr(a: Cls, b: Cls, m: Mods) { const x = allele(a, m), y = allele(b, m); const av = (k: 'made' | 'reach' | 'open' | 'flow') => (x[k] + y[k]) / 2; const flow = av('flow') * 100; return { made: av('made') * 100, reach: av('reach') * 100, open: av('open') * 100, flow, sweat: Math.round(sweatOf(flow)) }; }
/** Sweat chloride for a share of normal flow. Teaching curve: 105 with none, about 62 where triple therapy lands with one F508del, under 30 in a carrier. */
export const sweatOf = (flow: number) => 20 + 85 * Math.exp(-clamp(flow, 0, 100) / 18);
export const sweatBand = (s: number) => (s >= 60 ? 'CF range' : s >= 30 ? 'unclear range' : 'CF unlikely');

export type FevKind = 'noise' | 'attack' | 'stuck' | 'slope';
export const FEV_KINDS: { v: FevKind; l: string; act: string }[] = [
  { v: 'noise', l: 'Only noise', act: 'No new treatment. Keep the plan and blow again in 3 months. A single low value without symptoms is repeated in 1 to 2 weeks.' },
  { v: 'attack', l: 'Attack, recovered', act: 'Treated in time. Ask what set it off, and check that the best value is back.' },
  { v: 'stuck', l: 'Attack, not back', act: 'Below 90% of the old best after treatment: 1 in 5 end here. Longer or different treatment, culture for new germs, glucose test, allergy to aspergillus.' },
  { v: 'slope', l: 'Steady loss', act: 'No single visit looks bad. Look for the slow causes: missed treatment, new germ, CF diabetes, weight loss, asthma or allergy, and check modulator use.' },
];
export function fevRun(seed: number): { kind: FevKind; pts: [number, number][]; truth: [number, number][]; at: number; best: number; last: number; slope: number; start: number } {
  const R = rng(seed * 23 + 6); const kind = pickOf(R, ['noise', 'attack', 'stuck', 'slope'] as const); const start = Math.round(between(R, 58, 96)); const at = 4 + Math.floor(R() * 4); const drop = start * between(R, 0.17, 0.26); const N = normals(seed * 7 + 3); const sl = between(R, 1.35, 1.9);
  const f = (i: number) => (kind === 'noise' ? start : kind === 'slope' ? start - sl * i : i < at ? start : i === at ? start - drop : kind === 'attack' ? start - drop * (i === at + 1 ? 0.15 : 0) : start - drop * 0.72);
  const truth = Array.from({ length: 13 }, (_, i) => [i / 4, round(f(i), 1)] as [number, number]); const pts = truth.map(([t, v]) => [t, Math.round(v + clamp(N(), -1.8, 1.8) * 1.6)] as [number, number]);
  return { kind, pts, truth, at: at / 4, best: Math.max(...pts.slice(0, 5).map((p) => p[1])), last: pts[12][1], slope: round(fit(pts).slope, 1), start };
}

/** Enzyme math. Limits: 2,500 lipase units per kg per meal, 10,000 per kg per day. */
export function enzymes(kg: number, cap: number, perMeal: number, meals: number, perSnack: number, snacks: number) {
  const w = clamp(kg, 2, 150); const meal = (cap * perMeal) / w; const day = (cap * (perMeal * meals + perSnack * snacks)) / w;
  return { units: cap * perMeal, meal: round(meal), snack: round((cap * perSnack) / w), day: round(day), band: meal > 6000 ? ('danger' as const) : meal > 2500 || day > 10000 ? ('over' as const) : meal < 500 ? ('low' as const) : ('ok' as const), maxCaps: Math.floor((2500 * w) / Math.max(1, cap)) };
}

export interface CfCheck { id: string; label: string; hue: number; from: number; to: number; months: (mod: boolean) => number[]; say: string }
const Q4 = [0, 3, 6, 9];
export const CF_CHECKS: CfCheck[] = [
  { id: 'culture', label: 'Airway culture', hue: 200, from: 0, to: 80, months: () => Q4, say: 'At least every 3 months. A first Pseudomonas is treated to clear it.' },
  { id: 'weight', label: 'Weight and BMI', hue: 150, from: 0, to: 80, months: () => Q4, say: 'Every visit. Dietitian under the 50th percentile at 2 to 20 years, under 22 (women) or 23 (men), and also when it climbs too high.' },
  { id: 'fev', label: 'Lung function', hue: 246, from: 6, to: 80, months: () => Q4, say: 'Every visit once the child can blow well. Compare with the best of the last year.' },
  { id: 'liver', label: 'Liver blood tests', hue: 45, from: 0, to: 80, months: (m) => (m ? [0, 1, 2, 3, 4, 5, 6, 9] : [0]), say: 'Yearly for all. After starting a modulator: monthly for 6 months, every 3 months for a year, then yearly.' },
  { id: 'vit', label: 'Vitamins A, D, E, K', hue: 32, from: 0, to: 80, months: () => [0], say: 'Blood levels once a year.' },
  { id: 'ogtt', label: '2-hour glucose test', hue: 350, from: 10, to: 80, months: () => [6], say: 'Yearly from 10, when well. 200 mg/dL or more at 2 hours, or 126 fasting, is CF diabetes. Not A1c.' },
  { id: 'mood', label: 'PHQ-9 and GAD-7', hue: 312, from: 12, to: 80, months: () => [3], say: 'Yearly from 12, and one parent yearly. Ask again in the first 3 months of a modulator.' },
  { id: 'us', label: 'Liver ultrasound', hue: 175, from: 3, to: 18, months: () => [6], say: 'Every 2 years from 3 to the late teens. Shown here in the year it falls due.' },
  { id: 'dxa', label: 'Bone density', hue: 95, from: 18, to: 80, months: () => [9], say: 'All adults have at least one scan; the result sets the next. From 8 years with low weight, low FEV1, long steroids or a fracture.' },
  { id: 'colon', label: 'Colonoscopy', hue: 12, from: 40, to: 80, months: () => [9], say: 'From 40, every 5 years. From 30 after a transplant.' },
];
export const cfDue = (age: number) => CF_CHECKS.filter((c) => age >= c.from && age <= c.to);

/* ───────── Down syndrome ───────── */
export const DS_RULES: Rule[] = [
  { id: 'heart', label: 'Heart', hue: 350, organ: 'heart', from: 0, to: 60, dots: [0.05], say: (a) => (a < 0.1 ? 'Echocardiogram for every baby, whatever the fetal scan showed.' : a < 12 ? 'As cardiology advises. New tiredness or a murmur: echo.' : 'Listen every year for valve disease. Echo for tiredness, breathlessness or a new murmur.') },
  { id: 'blood', label: 'Blood count, iron', hue: 330, organ: 'blood', from: 0, to: 21, dots: [0.01, 1], say: (a) => (a < 0.1 ? 'Count with differential by day 3: looks for leukemia-like cells and too many red cells.' : a < 1 ? 'Next at 1 year.' : 'Count and ferritin with CRP every year. Bruises or pallor: count today.') },
  { id: 'tsh', label: 'Thyroid', hue: 200, organ: 'thyroid', from: 0, to: 60, dots: [0.02, 0.5, 1], say: (a) => (a < 0.1 ? 'TSH at birth, as some newborn screens measure only T4.' : a < 1.5 ? 'TSH at 6 and at 12 months.' : a < 21 ? 'TSH every year; every 6 months with antibodies.' : 'TSH every 1 to 2 years. Half of adults get hypothyroidism.') },
  { id: 'ear', label: 'Hearing', hue: 45, organ: 'ear', from: 0, to: 60, dots: [0.02, 0.5, 1], say: (a) => (a < 0.1 ? 'Newborn hearing test.' : a < 5 ? 'Every 6 months until both ears are proven normal.' : a < 21 ? 'Every year, each ear on its own.' : 'Every 2 years, and with any change in behavior.') },
  { id: 'eye', label: 'Eyes', hue: 180, organ: 'eye', from: 0, to: 60, dots: [0.02, 0.5], say: (a) => (a < 0.1 ? 'Red reflex: cataract.' : a < 1 ? 'Eye specialist within the first 6 months.' : a < 21 ? 'Vision check at every visit, specialist every 1 to 2 years. Keratoconus from the teens.' : 'Cataract in 16 of 100 adults. Keep the regular exam.') },
  { id: 'sleep', label: 'Sleep study', hue: 262, organ: 'lung', from: 3, to: 5, dots: [3.5], say: () => 'Once for every child between 3 and 4 years, snoring or not. Again after tonsil surgery.' },
  { id: 'neck', label: 'Neck questions', hue: 20, organ: 'neck', from: 1, to: 60, say: () => 'Ask about gait, hands, neck pain and new wetting at each well visit. Films only for signs.' },
  { id: 'gut', label: 'Celiac questions', hue: 95, organ: 'gut', from: 1, to: 60, say: (a) => (a < 21 ? 'Ask about stools, growth and mood at each visit. Test only with symptoms.' : 'Ask once a year. Test with symptoms.') },
  { id: 'autism', label: 'Autism screen', hue: 312, organ: 'person', from: 1.5, to: 2.2, dots: [1.5, 2], say: () => 'Screen at 18 and 24 months, as for all children.' },
  { id: 'a1c', label: 'A1c', hue: 32, organ: 'gut', from: 21, to: 60, dots: [21, 30], say: (a) => (a < 30 ? 'Every 2 to 3 years from 21 with obesity.' : 'Every 2 to 3 years from 30 for all.') },
  { id: 'memory', label: 'Dementia check', hue: 240, organ: 'brain', from: 40, to: 60, say: () => 'Every year from 40: memory, behavior, talking, daily skills, movement, lost skills.' },
];
export function dsAudit(seed: number): AuditCase {
  const R = rng(seed * 29 + 8); const age = pickOf(R, [0.5, 1, 2, 4, 7, 11, 16, 24, 34, 43, 52]); const c: Cand[] = [];
  if (age <= 4) c.push({ id: 'echo', label: 'Echocardiogram', ok: 'first week, normal', whyOk: 'Done once for every baby.', bad: 'not done: “no murmur, normal fetal scan”', whyBad: 'Every baby needs one. Neither a quiet chest nor a fetal scan excludes a defect.' });
  c.push({ id: 'tsh', label: 'TSH', ok: age <= 1 ? 'birth and 6 months, normal' : age < 21 ? '8 months ago, normal' : '15 months ago, normal', whyOk: age < 21 ? 'Birth, 6 and 12 months, then yearly.' : 'Every 1 to 2 years from 21.', bad: age <= 1 ? 'newborn screen only' : `${age < 21 ? 'two and a half' : 'four'} years ago`, whyBad: age <= 1 ? 'The next one is due at 6 months.' : age < 21 ? 'It is due every year.' : 'It is due every 1 to 2 years; half of adults get hypothyroidism.' });
  if (age >= 1 && age < 21) c.push({ id: 'cbc', label: 'Blood count and ferritin', ok: '10 months ago', whyOk: 'Yearly from 1 year.', bad: 'day 2 of life, none since', whyBad: 'Due every year from 1 year, with iron tests.' });
  if (age < 21) c.push({ id: 'ear', label: 'Hearing test', ok: age < 5 ? '4 months ago' : '9 months ago', whyOk: age < 5 ? 'Every 6 months until both ears are proven normal.' : 'Yearly from then on.', bad: age <= 0.5 ? 'newborn test only' : age < 5 ? '13 months ago' : '3 years ago', whyBad: age < 5 ? 'Due at 6 months and every 6 months until proven normal.' : 'Due every year.' });
  if (age <= 2) c.push({ id: 'eye', label: 'Eye specialist', ok: 'seen at 5 months', whyOk: 'Within the first 6 months.', bad: 'not seen; “he follows faces”', whyBad: 'A specialist visit belongs in the first 6 months.' });
  if (age >= 4 && age < 21) { c.push({ id: 'sleep', label: 'Sleep study', ok: 'at 3 years, normal', whyOk: 'Once between 3 and 4 years.', bad: 'none; “she does not snore”', whyBad: 'All children have one between 3 and 4 years. Parents often see nothing.' }); }
  if (age >= 4) c.push({ id: 'neck', label: 'Neck X-ray', ok: 'never; walks and runs well', whyOk: 'No routine films. Questions and an exam at each visit.' });
  if (age >= 2) c.push({ id: 'celiac', label: 'Celiac blood test', ok: 'never; normal stools and growth', whyOk: 'Tested only with symptoms, by the 2022 AAP report. Some clinics still screen all.' });
  if (age >= 11 && age < 21) c.push({ id: 'chart', label: 'BMI chart in use', ok: 'usual CDC chart', whyOk: 'From 10 years the usual chart.', bad: 'Down syndrome chart, “60th percentile”', whyBad: 'From 10 years use the usual CDC chart. The special chart hides overweight.' });
  if (age >= 21) c.push({ id: 'a1c', label: 'A1c', ok: age < 30 ? 'none; BMI 23' : '2 years ago, 5.4%', whyOk: age < 30 ? 'From 21 only with obesity.' : 'Every 2 to 3 years.', bad: age < 30 ? 'none; BMI 34' : 'never', whyBad: age < 30 ? 'With obesity it starts at 21.' : 'From 30 for all, every 2 to 3 years.' });
  if (age >= 40) c.push({ id: 'mem', label: 'Dementia check', ok: '7 months ago, no change', whyOk: 'Yearly from 40.', bad: 'never; “he is just slowing down”', whyBad: 'Yearly from 40, with someone who knows him. Slowing down is a sign, not a reason to skip it.' });
  if (age >= 34 && age < 40) c.push({ id: 'base', label: 'Dementia check', ok: 'none; video of daily skills on file', whyOk: 'The yearly check starts at 40. A baseline before that is ideal.' });
  const n = Math.min(c.filter((x) => x.bad).length, 1 + Math.floor(R() * 3));
  return { who: `${pickOf(R, KIDS)}, ${ageWord(age)}`, age, rows: deal(R, c, n) };
}

export type TshKind = 'transient' | 'steady' | 'overt';
export type TshAct = 'watch' | 'treat' | 'yearly';
export interface TshRun { kind: TshKind | 'normal'; pts: [number, number][]; ft4: ('low' | 'normal')[]; anti: boolean; goiter: boolean; cut: number; right: TshAct; why: string; later: string }
export function tshRun(seed: number): TshRun {
  const R = rng(seed * 37 + 1); const kind = pickOf(R, ['transient', 'transient', 'steady', 'overt', 'normal'] as const); const N = normals(seed * 5 + 2); const ages = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6]; const cut = 4;
  const pk = between(R, 6.6, 9.2); const anti = kind === 'overt' ? true : kind === 'steady' ? R() < 0.35 : false; const start = between(R, 2.2, 3.6);
  const f = (a: number) => (kind === 'normal' ? start : kind === 'transient' ? (a < 0.4 ? 3.5 : 3 + (pk - 3) * Math.pow(0.5, Math.max(0, a - 1.5) / 1.1)) : kind === 'steady' ? (a < 0.4 ? 3.6 : pk) : a < 0.4 ? 4 : Math.min(48, 6 + 9.5 * a));
  const pts = ages.map((a) => [a, round(clamp(f(a) * Math.exp(N() * 0.06), 0.6, 50), 1)] as [number, number]);
  const ft4 = ages.map((a) => (kind === 'overt' && a >= 1.4 ? ('low' as const) : ('normal' as const)));
  const right: TshAct = kind === 'overt' ? 'treat' : kind === 'normal' ? 'yearly' : 'watch';
  return { kind, pts, ft4, anti, goiter: kind === 'overt' && R() < 0.5, cut, right,
    why: kind === 'overt' ? 'TSH climbs at every test and free T4 is now low: true hypothyroidism. Treat.' : kind === 'normal' ? 'TSH stays under 5. Test at 6 and 12 months, then every year.' : `TSH between 5 and 10 with a normal free T4${anti ? ' and antibodies' : ''}. Repeat in months, not in a year. No treatment yet.`,
    later: kind === 'overt' ? 'Without treatment it would have gone on rising.' : kind === 'transient' ? 'It settled by itself, as in 70 to 74 of 100 children.' : kind === 'steady' ? 'It stayed a little high for years with normal T4. Fewer than half of such children go on to true hypothyroidism.' : 'Nothing happened. The yearly test goes on, because the risk is for life.' };
}

export interface Mile { id: string; name: string; typical: number; ds: number; sd?: number; mean?: number }
export const MILES: Mile[] = [
  { id: 'roll', name: 'Rolls over', typical: 5, ds: 8 }, { id: 'sit', name: 'Sits alone', typical: 7, ds: 10, mean: 9.5, sd: 6 }, { id: 'crawl', name: 'Crawls', typical: 8, ds: 12 }, { id: 'finger', name: 'Finger feeds', typical: 8, ds: 12 },
  { id: 'word', name: 'First words', typical: 10, ds: 16 }, { id: 'stand', name: 'Stands', typical: 11, ds: 20 }, { id: 'walk', name: 'Walks', typical: 13, ds: 24, mean: 24.4, sd: 7.8 }, { id: 'phrase', name: 'Two-word phrases', typical: 21, ds: 28 }, { id: 'dry', name: 'Bladder control', typical: 32, ds: 48 },
];
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
/** Share of children who have reached a step by age m, from a mean and SD, with a curve that cannot go below zero (log-normal). */
export function reached(mean: number, sd: number, m: number) { if (m <= 0) return 0; const s2 = Math.log(1 + (sd / mean) ** 2); const mu = Math.log(mean) - s2 / 2; return 0.5 * (1 + erf((Math.log(m) - mu) / Math.sqrt(2 * s2))); }

const near: HuVisit = { week: 8, anc: 5200, plt: 310, hbf: 9, perKg: 20, onDose: 8, held: false, dip: false };
export const TESTS: SelfTest[] = [
  ['penicillin just under 3 years', penicillin(2.9), 125, 0], ['penicillin from the third birthday', penicillin(3), 250, 0],
  ['hydroxyurea 14 kg at 20 mg/kg, exact', huDose(14, 20).exact, 280, 0], ['hydroxyurea rounded to 50 mg', huDose(14, 20).given, 300, 0], ['hydroxyurea never above 35 mg/kg', huDose(20, 35).given, 700, 0],
  ['ANC 5,200 at 8 weeks: raise', huRule(near, 5).move === 'raise' ? 1 : 0, 1, 0], ['ANC 1,500 at 9 years: hold', huRule({ ...near, anc: 1500 }, 9).move === 'hold' ? 1 : 0, 1, 0], ['ANC 1,500 at 2 years: same dose', huRule({ ...near, anc: 1500 }, 2).move === 'same' ? 1 : 0, 1, 0],
  ['TCD 169, 170, 199, 200', ['normal', 'conditional', 'conditional', 'abnormal'].filter((b, i) => tcdBand([169, 170, 199, 200][i]) === b).length, 4, 0],
  ['Doppler wave averages to its velocity', Array.from({ length: 200 }, (_, i) => dopAt({ v: 180, shape: 0.4 }, (i + 0.5) / 200)).reduce((a, b) => a + b, 0) / 200, 180, 0.5],
  ['enzymes: 6 capsules of 12,000 in 24 kg', enzymes(24, 12000, 6, 3, 3, 2).meal, 3000, 0], ['enzymes per kg per day', enzymes(24, 12000, 4, 3, 2, 2).day, 8000, 0], ['most capsules of 12,000 at 24 kg', enzymes(24, 12000, 4, 3, 2, 2).maxCaps, 5, 0],
  ['101.3 °F in °C', fToC(101.3), 38.5, 0.01], ['101.3 °F is a sickle cell fever', isScdFever(101.3) ? 1 : 0, 1, 0],
  ['tube out at 4 weeks: call the team', tubeAct({ kind: 'out', weeks: 4, hours: 1, deep: false }) === 'team' ? 1 : 0, 1, 0],
  ['page: danger first, needs 1, 2 and 3', pageMinutes(BEST_PAGE, NIGHTS[0]).min, 0.6, 0.001],
  ['one F508del on triple therapy: sweat chloride near 63', sweatOf(12.25), 63.0, 0.3],
  ['half walk by the median, log-normal', reached(24.4, 7.8, 24.4 / Math.sqrt(1 + (7.8 / 24.4) ** 2)), 0.5, 0.001],
  ['life scale runs back and forth', lifeAge(lifeX(12)), 12, 0.01],
];
