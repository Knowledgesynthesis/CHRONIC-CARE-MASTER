import type { Pillar, Topic } from './types';
import { DOMAINS } from './all';

export const PILLARS: Record<Pillar, { name: string; blurb: string; hue: number }> = {
  diabetes: { name: 'Diabetes', blurb: 'Types, glucose goals, drugs, insulin, low glucose, organs to protect, children, daily life', hue: 32 },
  pressure: { name: 'Hypertension', blurb: 'Measuring it right, stages and goals, drugs, resistant and severe pressure, children', hue: 352 },
  failure: { name: 'Heart failure', blurb: 'Types, the failing pump, wet or dry, the four pillars, devices, follow-up, children', hue: 12 },
  asthma: { name: 'Asthma', blurb: 'Diagnosis, control, steps, inhalers by hand, triggers, attacks, severe asthma, children', hue: 204 },
  copd: { name: 'COPD', blurb: 'Diagnosis, groups A, B and E, drugs, exacerbations, oxygen and rehab, stopping smoking', hue: 178 },
  mood: { name: 'Depression and anxiety', blurb: 'Screening and diagnosis, treatment, phases and relapse, safety, worry, panic, young people, sleep and stress', hue: 262 },
  numbers: { name: 'Reading the numbers', blurb: 'When a change is real, readings from home, whose target, and when to look again', hue: 228 },
  plan: { name: 'Medicines and the plan', blurb: 'Taking them, stepping them, watching them, stopping them, habits and sick days', hue: 292 },
  together: { name: 'Several conditions at once', blurb: 'One body and one week: heart, kidney and sugar, mind and body, later life, serious illness', hue: 142 },
  child: { name: 'Children growing up with a condition', blurb: 'Complex care, sickle cell, cystic fibrosis, Down syndrome, weight, ADHD, allergy, growth, school, adult care', hue: 325 },
  system: { name: 'The clinic as a system', blurb: 'A panel instead of a visit, home from hospital, care at a distance, carers and cost', hue: 160 },
};

export const PILLAR_ORDER: Pillar[] = ['diabetes', 'pressure', 'failure', 'asthma', 'copd', 'mood', 'numbers', 'plan', 'together', 'child', 'system'];

/** The two parts of the site. */
export const PARTS: { name: string; blurb: string; pillars: Pillar[] }[] = [
  { name: 'The six diseases', blurb: 'From diagnosis to long-term treatment', pillars: ['diabetes', 'pressure', 'failure', 'asthma', 'copd', 'mood'] },
  { name: 'The years after the diagnosis', blurb: 'What every long-term condition shares', pillars: ['numbers', 'plan', 'together', 'child', 'system'] },
];

/** Topics in teaching order: grouped by pillar, domain order within a pillar. */
export const TOPICS: Topic[] = PILLAR_ORDER.flatMap((p) => DOMAINS.flatMap((d) => d.topics).filter((t) => t.pillar === p));
export const TOPIC: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
