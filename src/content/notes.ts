import type { Pillar } from './types';

export interface NoteLink { label: string; url: string }
export interface Note { id: string; name: string; pillar: Pillar; blurb: string; icon: string; hue: number; text: string; links: NoteLink[]; more?: NoteLink[] }

/** Pages that carry only guideline links and the author's own text. None yet. */
export const NOTES: Note[] = [];

/** Where a subject this site leaves out is covered, shown on the topic it belongs to and on the Sources page. */
export const ELSEWHERE: Record<string, { text: string; links: NoteLink[] }> = {
};
