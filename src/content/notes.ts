// Pages that carry guideline links and the author's own text. Edit the text in ./notes/<id>.md.
import type { Pillar } from './types';
import drugs from './notes/bp-drugs.md?raw';
import resistant from './notes/bp-resistant.md?raw';
import severe from './notes/bp-severe.md?raw';

export interface NoteLink { label: string; url: string }
export interface Note { id: string; name: string; pillar: Pillar; blurb: string; icon: string; hue: number; text: string; links: NoteLink[]; more?: NoteLink[] }

const clean = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').trim();
const US: NoteLink = { label: 'American Heart Association and American College of Cardiology 2025. High blood pressure guideline', url: 'https://professional.heart.org/en/science-news/2025-high-blood-pressure-guideline' };
const ESC: NoteLink = { label: 'European Society of Cardiology 2024. Guidelines for elevated blood pressure and hypertension', url: 'https://www.escardio.org/Guidelines/Clinical-Practice-Guidelines/Elevated-blood-pressure-and-hypertension' };
const SISTERS: NoteLink[] = [
  { label: 'Hypertension: drugs, doses and a titration simulator, on Therapy Master', url: 'https://therapy-master.vercel.app/topics/htn' },
  { label: 'Hypertension, on Cardio Master', url: 'https://cardio-master.vercel.app/learn/hypertension' },
];

export const NOTES: Note[] = [
  { id: 'bp-drugs', name: 'Blood pressure drugs', pillar: 'pressure', blurb: "Guideline links and the author's notes", icon: 'Pill', hue: 352, text: clean(drugs), links: [US, ESC, { label: 'NICE NG136. Hypertension in adults: diagnosis and management', url: 'https://nice.org.uk/guidance/ng136/resources/hypertension-in-adults-diagnosis-andmanagement-pdf-66141722710213' }], more: SISTERS },
  { id: 'bp-resistant', name: 'Resistant and secondary hypertension', pillar: 'pressure', blurb: "Guideline links and the author's notes", icon: 'ScanSearch', hue: 20, text: clean(resistant), links: [US, { label: 'American Heart Association 2018. Resistant hypertension: scientific statement', url: 'https://professional.heart.org/en/guidelines-statements/resistant-hypertension-detection-evaluation-and-management-a-scientifichypd1800016' }, { label: 'Endocrine Society 2025. Primary aldosteronism guideline', url: 'https://www.endocrine.org/clinical-practice-guidelines/primary-aldosteronism-2' }], more: SISTERS },
  { id: 'bp-severe', name: 'Very high readings', pillar: 'pressure', blurb: "Guideline links and the author's notes", icon: 'Zap', hue: 0, text: clean(severe), links: [US, { label: 'American Heart Association 2024. Elevated blood pressure in the acute care setting: scientific statement', url: 'https://professional.heart.org/en/science-news/management-of-elevated-blood-pressure-in-the-acute-care-setting' }], more: SISTERS },
];

/** Where a subject this site leaves out is covered, shown on the topic it belongs to and on the Sources page. */
export const ELSEWHERE: Record<string, { text: string; links: NoteLink[] }> = {
  'dm-complications': { text: 'Treating ketoacidosis and the hyperosmolar state:', links: [{ label: 'Emergency Master', url: 'https://emergency-master.vercel.app/learn/dka-hhs' }] },
  'asthma-attacks': { text: 'Severe attacks in the emergency department, minute by minute:', links: [{ label: 'Emergency Master', url: 'https://emergency-master.vercel.app/learn/asthma-copd' }] },
  'food-allergy': { text: 'Treating anaphylaxis:', links: [{ label: 'Emergency Master', url: 'https://emergency-master.vercel.app/learn/anaphylaxis' }] },
  'hf-mechanism': { text: 'Valves, heart tracings and heart failure from the inside:', links: [{ label: 'Cardio Master', url: 'https://cardio-master.vercel.app' }] },
  'copd-diagnosis': { text: 'Reading spirometry, flow loops and lung volumes in depth:', links: [{ label: 'Pulmonologic Master', url: 'https://pulmonologic-master.vercel.app' }] },
};
