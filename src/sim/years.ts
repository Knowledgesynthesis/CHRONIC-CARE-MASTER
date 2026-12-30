import { clamp } from '@/lib/longrun';
import type { SelfTest } from '@/lib/clinical/types';

// Ten years with one patient, month by month. A teaching model: directions and rough sizes follow the cited trials, the exact course does not.
// Pure and seeded: the same seed and the same decisions always give the same ten years.

export const MONTHS = 120;
export const VISIT = 20;
export type Tone = 'info' | 'good' | 'bad';
export interface Line { m: number; text: string; tone: Tone }
export interface S {
  seed: number; m: number; v: Record<string, number>; on: Record<string, number>; did: Record<string, number[]>;
  /** share of treatment really taken, 0 to 1 */ ad: number;
  log: Line[]; ev: { m: number; key: string }[]; obs: Record<string, [number, number][]>; tru: Record<string, [number, number][]>;
  good: number; load: number; loadSum: number; used: number; dec: { m: number; id: string; off?: boolean }[]; seen: number[]; surv: number;
}
export type Group = 'look' | 'start' | 'help';
export interface Act {
  id: string; label: string; g: Group; min: number;
  /** stays on until stopped */ hold?: boolean;
  /** daily work for the patient */ load?: number;
  /** can be done once only */ once?: boolean;
  /** reason it cannot be done now */ gate?: (s: S) => string | false | undefined;
  /** what happens and what is written in the notes */ run?: (s: S) => string | [string, Tone] | void;
  /** why not, shown when stopped */ off?: (s: S) => string | [string, Tone] | void;
}
export interface Due { act: string; name: string; every: number; from?: number; until?: number; only?: (s: S) => boolean }
export interface Lesson { ok: boolean; text: string; topic: string; src: string[] }
export interface Patient {
  id: string; who: string; line: string; story: string; age: number; child?: boolean; topic: string; src: string[];
  charts: { key: string; name: string; unit: string; y: [number, number]; hue: number; band?: { lo: number; hi: number; label: string }; d?: number }[];
  /** everyday words for the count of bad events, by key */ events: Record<string, string>;
  start: { v: Record<string, number>; on?: string[]; ad: number };
  base: number; acts: Act[]; due: Due[]; life: { m: number; text: string; run?: (s: S) => void }[];
  step: (s: S) => void; good: (s: S) => boolean; goodText: string;
  usual: [number, string, 'off'?][]; careful: (s: S) => { want: string[]; stop?: string[]; next: number };
  lessons: (s: S) => Lesson[]; alive?: boolean;
}

/** One number from 0 to 1 for this patient, month and event, whatever was decided before. */
export function u(seed: number, m: number, key: string) {
  let h = 2166136261 ^ Math.imul(seed + 1, 374761393) ^ Math.imul(m + 7, 668265263);
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const gauss = (seed: number, m: number, key: string) => Math.sqrt(-2 * Math.log(Math.max(1e-9, u(seed, m, `${key}a`)))) * Math.cos(2 * Math.PI * u(seed, m, `${key}b`));
export const say = (s: S, text: string, tone: Tone = 'info') => { s.log.push({ m: s.m, text, tone }); };
/** How strongly a long-term treatment works now: 0 when off, rising over ramp months, times the share taken. */
export const f = (s: S, id: string, ramp = 3) => (s.on[id] === undefined ? 0 : Math.min(1, (s.m - s.on[id]) / Math.max(1, ramp)) * s.ad);
/** The same for things that do not depend on taking them. */
export const raw = (s: S, id: string, ramp = 1) => (s.on[id] === undefined ? 0 : Math.min(1, (s.m - s.on[id]) / Math.max(1, ramp)));
export const since = (s: S, id: string) => { const d = s.did[id]; return d?.length ? s.m - d[d.length - 1] : Infinity; };
export const ever = (s: S, id: string) => !!s.did[id]?.length || s.on[id] !== undefined;
export const drift = (s: S, key: string, to: number, rate: number) => { s.v[key] += (to - s.v[key]) * rate; };
/** One event this month, at a yearly rate. */
export function hit(s: S, key: string, perYear: number, text?: string, tone: Tone = 'bad') {
  if (u(s.seed, s.m, key) >= 1 - Math.exp(-Math.max(0, perYear) / 12)) return false;
  s.ev.push({ m: s.m, key }); if (text) say(s, text, tone); return true;
}
export const measure = (s: S, key: string, sd: number, d = 1) => { const k = 10 ** d; const x = Math.round((s.v[key] + gauss(s.seed, s.m, `n${key}`) * sd) * k) / k; (s.obs[key] ??= []).push([s.m / 12, x]); return x; };

export function begin(p: Patient, seed: number): S {
  const s: S = { seed, m: 0, v: { ...p.start.v }, on: {}, did: {}, ad: p.start.ad, log: [], ev: [], obs: {}, tru: {}, good: 0, load: 0, loadSum: 0, used: 0, dec: [], seen: [0], surv: 1 };
  for (const id of p.start.on ?? []) s.on[id] = -24;
  s.load = loadOf(p, s); note(p, s); return s;
}
export const loadOf = (p: Patient, s: S) => p.acts.reduce((a, x) => a + (s.on[x.id] !== undefined ? x.load ?? 0 : 0), 0) - (ever(s, 'simple') ? 1.5 : 0);
function note(p: Patient, s: S) { for (const c of p.charts) (s.tru[c.key] ??= []).push([s.m / 12, Math.round(s.v[c.key] * 1000) / 1000]); }

function month(p: Patient, s: S) {
  s.m += 1;
  for (const l of p.life) if (l.m === s.m) { say(s, l.text); l.run?.(s); }
  s.load = Math.max(0, loadOf(p, s));
  const helped = (since(s, 'ask') <= 12 ? 0.1 : 0) + (ever(s, 'simple') ? 0.06 : 0) + (ever(s, 'cost') ? 0.05 : 0);
  const want = clamp(p.base + helped + (s.v.push ?? 0) - 0.03 * Math.max(0, s.load - 4) - (s.v.low ?? 0), 0.15, 0.95);
  if (s.v.sad && s.v.low > 0.1) s.v.low -= 0.005;
  s.ad += (want - s.ad) * 0.25;
  p.step(s);
  s.loadSum += s.load; if (p.good(s)) s.good += 1;
  note(p, s);
}
export const copy = (s: S): S => ({ ...s, v: { ...s.v }, on: { ...s.on }, did: Object.fromEntries(Object.entries(s.did).map(([k, x]) => [k, [...x]])), log: [...s.log], ev: [...s.ev], obs: Object.fromEntries(Object.entries(s.obs).map(([k, x]) => [k, [...x]])), tru: Object.fromEntries(Object.entries(s.tru).map(([k, x]) => [k, [...x]])), dec: [...s.dec], seen: [...s.seen] });

export function why(p: Patient, s: S, id: string): string | undefined {
  const a = p.acts.find((x) => x.id === id); if (!a) return 'not here';
  if (s.m >= MONTHS) return 'the ten years are over';
  if (a.hold && s.on[id] !== undefined) return 'already taking it';
  if (a.once && s.did[id]?.length) return 'already done';
  if (since(s, id) === 0) return 'done today';
  return a.gate?.(s) || undefined;
}
function doIt(p: Patient, s: S, id: string) {
  const a = p.acts.find((x) => x.id === id)!;
  (s.did[id] ??= []).push(s.m); if (a.hold) s.on[id] = s.m; s.used += a.min; s.dec.push({ m: s.m, id });
  const r = a.run?.(s); if (typeof r === 'string') say(s, r); else if (Array.isArray(r)) say(s, r[0], r[1]); else say(s, `${a.label}.`);
  s.load = Math.max(0, loadOf(p, s));
}
function stopIt(p: Patient, s: S, id: string) {
  const a = p.acts.find((x) => x.id === id); if (!a || s.on[id] === undefined) return;
  s.dec.push({ m: s.m, id, off: true }); const r = a.off?.(s); delete s.on[id];
  if (typeof r === 'string') say(s, r); else if (Array.isArray(r)) say(s, r[0], r[1]); else say(s, `Stopped: ${a.label.charAt(0).toLowerCase()}${a.label.slice(1)}.`);
  s.load = Math.max(0, loadOf(p, s));
}
export const fits = (s: S, a: Act) => s.used + a.min <= VISIT;
export function act(p: Patient, s0: S, id: string): S { const a = p.acts.find((x) => x.id === id); if (!a || why(p, s0, id) || !fits(s0, a)) return s0; const s = copy(s0); doIt(p, s, id); return s; }
export function stop(p: Patient, s0: S, id: string): S { if (s0.on[id] === undefined || s0.m >= MONTHS) return s0; const s = copy(s0); stopIt(p, s, id); return s; }
export function goOn(p: Patient, s0: S, months: number): S { const s = copy(s0); run(p, s, months); return s; }
function run(p: Patient, s: S, months: number) { for (let i = 0; i < months && s.m < MONTHS; i++) month(p, s); s.used = 0; if (s.m < MONTHS) s.seen.push(s.m); }

/** Checks that should have happened by now and have not. */
export const isDue = (p: Patient, s: S) => p.due.filter((d) => s.m >= (d.from ?? 0) && s.m <= (d.until ?? MONTHS) && (!d.only || d.only(s)) && since(s, d.act) >= d.every - 1);
/** Year by year: was each check done when it was due? */
export function onTime(p: Patient, s: S) {
  return p.due.map((d) => {
    const cells: { from: number; ok: boolean }[] = [];
    for (let a = d.from ?? 0; a + d.every <= Math.min(MONTHS, (d.until ?? MONTHS)) + 1 && a < MONTHS; a += d.every) cells.push({ from: a, ok: (s.did[d.act] ?? []).some((m) => m >= a && m < a + d.every + Math.min(3, d.every * 0.3)) });
    return { d, cells };
  });
}
export type Way = 'usual' | 'careful';
/** The same patient with someone else in charge. */
export function play(p: Patient, seed: number, way: Way): S {
  const s = begin(p, seed);
  while (s.m < MONTHS) {
    if (way === 'usual') {
      for (const [m, id, off] of p.usual) if (m >= s.m && m < s.m + 6) { if (off) stopIt(p, s, id); else if (!why(p, s, id)) doIt(p, s, id); }
      run(p, s, 6);
    } else {
      const c = p.careful(s); for (const id of c.stop ?? []) stopIt(p, s, id);
      for (const id of new Set([...c.want, ...isDue(p, s).map((d) => d.act)])) { const a = p.acts.find((x) => x.id === id); if (a && !why(p, s, id) && fits(s, a)) doIt(p, s, id); }
      run(p, s, c.next);
    }
  }
  return s;
}
/** Your own decisions, replayed on another copy of the patient who has different luck. */
export function replay(p: Patient, seed: number, dec: S['dec'], seen: number[] = []): S {
  const s = begin(p, seed); let i = 0; const at = new Set(seen);
  while (s.m < MONTHS) { while (i < dec.length && dec[i].m <= s.m) { const d = dec[i++]; if (d.off) stopIt(p, s, d.id); else if (!why(p, s, d.id)) doIt(p, s, d.id); } if (at.has(s.m) && s.m) s.seen.push(s.m); month(p, s); }
  return s;
}
export const total = (s: S) => s.ev.length;
export const LIVES = 100;
/** Bad events in 100 copies: yours, usual care and a careful plan. */
export function many(p: Patient, seed: number, dec: S['dec'], seen: number[] = []) {
  const mine: number[] = [], usual: number[] = [], careful: number[] = [];
  for (let i = 0; i < LIVES; i++) { const k = seed + 1 + i * 13; mine.push(total(replay(p, k, dec, seen))); usual.push(total(play(p, k, 'usual'))); careful.push(total(play(p, k, 'careful'))); }
  return { mine, usual, careful };
}
export const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);

const toy: Patient = { id: 'toy', who: '', line: '', story: '', age: 1, topic: '', src: [], charts: [{ key: 'x', name: '', unit: '', y: [0, 1], hue: 0 }], events: {}, start: { v: { x: 1 }, ad: 0.5 }, base: 0.5, acts: [{ id: 'a', label: 'A', g: 'start', min: 15, hold: true, load: 1 }, { id: 'b', label: 'B', g: 'look', min: 10 }], due: [{ act: 'b', name: 'b', every: 12 }], life: [], step: (s) => { drift(s, 'x', 0, 0.5); hit(s, 'e', 1); }, good: (s) => s.v.x < 0.3, goodText: '', usual: [[0, 'b']], careful: () => ({ want: ['b'], next: 12 }), lessons: () => [] };
export const TESTS: SelfTest[] = [
  ['ten years end at month 120', play(toy, 1, 'usual').m, 120, 0],
  ['same seed, same events', total(play(toy, 9, 'careful')) - total(play(toy, 9, 'careful')), 0, 0],
  ['a replay of nothing meets the same luck', total(replay(toy, 9, [])) - total(play(toy, 9, 'careful')), 0, 0],
  ['1 event a year for 10 years averages 10', mean(Array.from({ length: 300 }, (_, i) => total(play(toy, i, 'usual')))), 9.6, 0.6],
  ['a second act that does not fit is refused', act(toy, act(toy, begin(toy, 1), 'a'), 'b').dec.length, 1, 0],
  ['yearly check, done every year', onTime(toy, play(toy, 1, 'careful'))[0].cells.filter((c) => c.ok).length, 10, 0],
];
