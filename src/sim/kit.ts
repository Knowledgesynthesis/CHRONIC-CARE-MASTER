import type { Act, Lesson, S } from './years';
import { ever, measure, say, since } from './years';

export const last = (s: S, key: string) => { const o = s.obs[key]; return o?.length ? o[o.length - 1][1] : undefined; };
/** The newest result, only if it is recent. */
export const fresh = (s: S, key: string, months = 4) => { const o = s.obs[key]; return o?.length && s.m / 12 - o[o.length - 1][0] <= months / 12 + 1e-6 ? o[o.length - 1][1] : undefined; };
export const count = (s: S, key: string) => s.ev.filter((e) => e.key === key).length;
export const done = (s: S, id: string) => s.did[id]?.length ?? 0;
export const firstDid = (s: S, id: string) => s.did[id]?.[0] ?? Infinity;
export const L = (ok: boolean, yes: string, no: string, topic: string, src: string[]): Lesson => ({ ok, text: ok ? yes : no, topic, src });
const tens = (x: number) => Math.round(x * 10) * 10;

export const ask: Act = { id: 'ask', label: 'Ask, without blame, what is really taken', g: 'help', min: 3, run: (s) => [`Really taken: about ${tens(s.ad)}% of the treatment. ${s.load > 6 ? 'The daily load is the main reason given.' : s.ad < 0.6 ? 'Missed doses are mostly evenings and weekends.' : 'The few misses are when days are busy.'}`, s.ad < 0.6 ? 'bad' : 'good'] };
export const simple: Act = { id: 'simple', label: 'Make it simpler: fewer times a day, one list', g: 'help', min: 4, once: true, run: () => ['Everything that can be is now once a day, tied to breakfast, on one written list.', 'good'] };
export const cost: Act = { id: 'cost', label: 'Sort out cost and refills', g: 'help', min: 4, once: true, run: () => ['90-day refills, and the cheaper version of two drugs.', 'good'] };
export const shots: Act = { id: 'shots', label: 'Flu and other vaccines due this year', g: 'help', min: 2, gate: (s) => since(s, 'shots') < 9 && 'given this year', run: () => 'Vaccines given.' };
export const mood: Act = { id: 'mood', label: 'Mood questions (PHQ-2, then PHQ-9 if positive)', g: 'look', min: 2, run: (s) => (s.v.sad ? ['PHQ-2 is 4, PHQ-9 is 14: depression, and it explains the missed doses.', 'bad'] : 'PHQ-2 is 0 or 1: no sign of depression.') };
export const treatMood: Act = { id: 'treatmood', label: 'Treat the depression, with a care manager calling', g: 'help', min: 6, gate: (s) => (!s.v.sad ? 'no depression found' : since(s, 'mood') > 3 ? 'ask the mood questions first' : false), run: (s) => { s.v.sad = 0; s.v.low = 0.04; return ['Treatment and a care manager who calls every 2 weeks.', 'good']; } };
/** From this month on the person is depressed, which nobody sees unless they ask. */
export const saddens = (m: number, text: string) => ({ m, text, run: (s: S) => { s.v.sad = 1; s.v.low = 0.22; } });
export const lab = (id: string, label: string, min: number, key: string, name: string, unit: string, sd: number, d = 1, more?: (s: S, x: number) => [string, 'good' | 'bad' | 'info'] | undefined): Act => ({
  id, label, g: 'look', min, run: (s) => { const x = measure(s, key, sd, d); const extra = more?.(s, x); return extra ? [`${name} ${x}${unit}. ${extra[0]}`, extra[1]] : `${name} ${x}${unit}.`; },
});
export const every = (id: string, step: number, from = 0, to = 119): [number, string][] => { const out: [number, string][] = []; for (let m = from; m <= to; m += step) out.push([m, id]); return out; };
export { ever, say, since };
