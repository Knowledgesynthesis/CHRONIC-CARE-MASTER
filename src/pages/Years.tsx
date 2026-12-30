import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, RotateCcw, X } from 'lucide-react';
import { Key, Trend } from '@/components/care/Trend';
import { Cite } from '@/components/ui/Cite';
import { TOPIC } from '@/content/topics';
import { cn } from '@/lib/utils';
import { useLabelScale } from '@/lib/svgScale';
import { PATIENTS } from '@/sim/patients';
import { act, begin, fits, goOn, isDue, LIVES, many, mean, MONTHS, onTime, play, stop, VISIT, why, type Group, type Patient, type S } from '@/sim/years';
import { useProgress } from '@/store/progress';

const DOT = { info: 'bg-sky-500', bad: 'bg-rose-500', good: 'bg-emerald-500' };
const GROUPS: { g: Group; name: string }[] = [{ g: 'look', name: 'Look and measure' }, { g: 'start', name: 'Treat' }, { g: 'help', name: 'Help and teach' }];
const NEXT: [number, string][] = [[1, '1 month'], [3, '3 months'], [6, '6 months'], [12, '1 year']];
const when = (m: number) => `Year ${Math.min(10, Math.floor(m / 12) + 1)}, month ${(m % 12) + 1}`;
const HUE = { me: 246, usual: 14, careful: 150 };
const xs = [0, 2, 4, 6, 8, 10];

/** What happened, on a line of ten years: visits below, events above. */
function Strip({ p, s }: { p: Patient; s: S }) {
  const [ref, k] = useLabelScale(360, 1.5); const X = (m: number) => 12 + (m / MONTHS) * 336; const big = s.ev.filter((e) => p.events[e.key] && !['ill', 'gap'].includes(e.key));
  return (
    <svg ref={ref} viewBox="0 0 360 46" preserveAspectRatio="xMinYMid meet" className="h-auto w-full max-w-2xl" role="img" aria-label={`Events so far: ${s.ev.length}. Visits so far: ${s.seen.length}.`}>
      <rect x={12} y={20} width={336} height={6} rx={3} fill="currentColor" opacity={0.12} /><rect x={12} y={20} width={X(s.m) - 12} height={6} rx={3} fill={`hsl(${HUE.me} 60% 55%)`} opacity={0.6} />
      {s.seen.map((m) => <line key={m} x1={X(m)} x2={X(m)} y1={27} y2={33} stroke="currentColor" strokeOpacity={0.6} />)}
      {big.map((e, i) => <path key={i} d={`M${X(e.m)},18 l-4,-8 h8Z`} fill="hsl(350 75% 52%)"><title>{`${when(e.m)}: ${p.events[e.key]}`}</title></path>)}
      <text x={12} y={8} fontSize={9 * k} fill="currentColor" opacity={0.75}>events</text><text x={348} y={44} fontSize={9 * k} textAnchor="end" fill="currentColor" opacity={0.75}>10 years</text><text x={12} y={44} fontSize={9 * k} fill="currentColor" opacity={0.75}>visits</text>
    </svg>
  );
}

function Charts({ p, s }: { p: Patient; s: S }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">{p.charts.map((c) => <Trend key={c.key} title={`${c.name}: what you measured`} series={[{ name: 'measured', pts: s.obs[c.key] ?? [], hue: c.hue, dots: true }]} x={[0, 10]} y={c.y} xTicks={xs} xLabel="Years" yLabel={`${c.name}, ${c.unit}`} band={c.band} now={s.m / 12} h={150} />)}</div>;
}

function Visit({ p, s, set, hints }: { p: Patient; s: S; set: (n: S) => void; hints: boolean }) {
  const due = new Set(hints ? isDue(p, s).map((d) => d.act) : []); const on = p.acts.filter((a) => s.on[a.id] !== undefined);
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-baseline justify-between text-sm"><span className="font-semibold">Time left in this visit</span><span className="tabular-nums">{VISIT - s.used} of {VISIT} min</span></div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${100 - (100 * s.used) / VISIT}%` }} /></div>
      </div>
      {on.length > 0 && (
        <div>
          <h3 className="mb-1.5 text-sm font-semibold">Going on now <span className="font-normal text-muted-foreground">(press to stop)</span></h3>
          <div className="flex flex-wrap gap-2">{on.map((a) => <button key={a.id} type="button" aria-label={`Stop: ${a.label}`} onClick={() => set(stop(p, s, a.id))} className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-left text-sm">{a.label} <X className="h-3.5 w-3.5 shrink-0" /></button>)}</div>
        </div>
      )}
      {GROUPS.map(({ g, name }) => (
        <div key={g}>
          <h3 className="mb-1.5 text-sm font-semibold">{name}</h3>
          <div className="flex flex-wrap gap-2">
            {p.acts.filter((a) => a.g === g && s.on[a.id] === undefined).map((a) => {
              const no = why(p, s, a.id); const full = !no && !fits(s, a);
              return <button key={a.id} type="button" disabled={!!no || full} onClick={() => set(act(p, s, a.id))} className={cn('rounded-xl border px-3 py-2 text-left text-sm font-medium', no || full ? 'opacity-55' : 'hover:bg-muted', due.has(a.id) && !no && 'border-amber-500 bg-amber-500/10')}>{a.label} <span className="text-xs font-normal text-muted-foreground">{no ?? (full ? 'no time left' : `${a.min} min${due.has(a.id) ? ', due' : ''}`)}</span></button>;
            })}
          </div>
        </div>
      ))}
      <div className="rounded-xl bg-muted/60 p-3">
        <h3 className="mb-1.5 text-sm font-semibold">See the patient again in</h3>
        <div className="flex flex-wrap gap-2">{NEXT.map(([m, t]) => <button key={m} type="button" onClick={() => set(goOn(p, s, m))} className="rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">{t}</button>)}</div>
      </div>
    </div>
  );
}

function Lives({ rows, unit }: { rows: { name: string; hue: number; x: number[] }[]; unit: string }) {
  const [ref, k] = useLabelScale(360, 1.5); const top = Math.max(4, ...rows.flatMap((r) => r.x)); const bin = Math.max(1, Math.ceil((top + 1) / 24)); const n = Math.ceil((top + 1) / bin); const H = 54; const w = 330 / n;
  const bars = rows.map((r) => { const b = Array(n).fill(0) as number[]; r.x.forEach((v) => { b[Math.min(n - 1, Math.floor(v / bin))] += 1; }); return b; }); const peak = Math.max(...bars.flat());
  return (
    <svg ref={ref} viewBox={`0 0 360 ${rows.length * (H + 18) + 26}`} preserveAspectRatio="xMinYMid meet" className="h-auto w-full max-w-xl" role="img" aria-label={rows.map((r) => `${r.name}: ${mean(r.x).toFixed(1)}`).join(', ')}>
      {rows.map((r, i) => { const y = i * (H + 18) + 14; const mx = 15 + ((mean(r.x) + 0.5) / bin) * w; return (
        <g key={r.name}>
          <text x={15} y={y - 3} fontSize={11 * k} fill="currentColor">{r.name}: average {mean(r.x).toFixed(1)}</text>
          {bars[i].map((c, j) => c > 0 && <rect key={j} x={15 + j * w + 0.5} width={Math.max(1, w - 1)} y={y + H - (c / peak) * (H - 6)} height={(c / peak) * (H - 6)} fill={`hsl(${r.hue} 65% 55%)`} rx={1} />)}
          <line x1={15} x2={345} y1={y + H} y2={y + H} stroke="currentColor" strokeOpacity={0.4} /><line x1={mx} x2={mx} y1={y + 6} y2={y + H + 3} stroke="currentColor" strokeWidth={1.5} strokeDasharray="3 2" />
        </g>); })}
      {[0, 0.5, 1].map((q) => <text key={q} x={15 + q * 330} y={rows.length * (H + 18) + 10} textAnchor={q === 0 ? 'start' : q === 1 ? 'end' : 'middle'} fontSize={10 * k} fill="currentColor" opacity={0.75}>{Math.round(q * bin * n)}</text>)}
      <text x={180} y={rows.length * (H + 18) + 23} textAnchor="middle" fontSize={10 * k} fill="currentColor" opacity={0.75}>{unit}</text>
    </svg>
  );
}

function Debrief({ p, s, seed, again, other }: { p: Patient; s: S; seed: number; again: (fresh: boolean) => void; other: () => void }) {
  const usual = useMemo(() => play(p, seed, 'usual'), [p, seed]); const careful = useMemo(() => play(p, seed, 'careful'), [p, seed]); const lives = useMemo(() => many(p, seed, s.dec, s.seen), [p, seed, s.dec, s.seen]);
  const runs = [{ name: 'You', s, hue: HUE.me }, { name: 'Slow, usual care', s: usual, hue: HUE.usual }, { name: 'Careful plan', s: careful, hue: HUE.careful }];
  const grid = onTime(p, s); const n = (r: S, key: string) => r.ev.filter((e) => e.key === key).length; const lessons = p.lessons(s); const got = lessons.filter((l) => l.ok).length;
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="text-xl font-bold">Ten years later</h2>
        <p className="mt-1 text-muted-foreground">The same person with the same luck, three ways. Slow, usual care waits longer at each step and asks less.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left"><th className="py-1.5 pr-2 font-medium">In ten years</th>{runs.map((r) => <th key={r.name} className="px-1.5 py-1.5 text-right align-bottom font-semibold" style={{ color: `hsl(${r.hue} 60% 45%)` }}>{r.name}</th>)}</tr></thead>
            <tbody className="tabular-nums">
              {Object.entries(p.events).map(([k, name]) => <tr key={k} className="border-b"><td className="py-1.5 pr-2">{name.charAt(0).toUpperCase() + name.slice(1)}</td>{runs.map((r) => <td key={r.name} className="px-1.5 text-right">{n(r.s, k)}</td>)}</tr>)}
              <tr className="border-b"><td className="py-1.5 pr-2">{p.goodText}: share of the time</td>{runs.map((r) => <td key={r.name} className="px-1.5 text-right">{Math.round((100 * r.s.good) / MONTHS)}%</td>)}</tr>
              {p.alive && <tr className="border-b"><td className="py-1.5 pr-2">Chance of being alive today</td>{runs.map((r) => <td key={r.name} className="px-1.5 text-right">{Math.round(100 * r.s.surv)}%</td>)}</tr>}
              <tr className="border-b"><td className="py-1.5 pr-2">Treatment really taken, at the end</td>{runs.map((r) => <td key={r.name} className="px-1.5 text-right">{Math.round(100 * r.s.ad)}%</td>)}</tr>
              <tr><td className="py-1.5 pr-2">Visits</td>{runs.map((r) => <td key={r.name} className="px-1.5 text-right">{r.s.seen.length}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => again(false)} className="inline-flex items-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"><RotateCcw className="h-4 w-4" /> Same ten years again</button>
          <button type="button" onClick={() => again(true)} className="rounded-xl border px-4 py-2 text-sm font-medium">Same patient, new luck</button>
          <button type="button" onClick={other} className="rounded-xl border px-4 py-2 text-sm font-medium">Another patient</button>
        </div>
      </section>
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">What was really going on</h2>
        <p className="mb-2 text-sm text-muted-foreground">The true course under your measurements.</p>
        <Key items={runs.map((r) => ({ label: r.name, hue: r.hue, dash: r.name !== 'You' }))} />
        <div className="mt-2 grid gap-4 md:grid-cols-2">{p.charts.map((c) => <Trend key={c.key} title={`${c.name}, true course in three runs`} series={[...runs].reverse().map((r) => ({ name: r.name, pts: r.s.tru[c.key] ?? [], hue: r.hue, dash: r.name !== 'You' }))} x={[0, 10]} y={c.y} xTicks={xs} xLabel="Years" yLabel={`${c.name}, ${c.unit}`} band={c.band} h={180} />)}</div>
      </section>
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">Was it skill or luck?</h2>
        <p className="mb-3 text-sm text-muted-foreground">Your decisions, in the same months, for {LIVES} people like this one. Each has other luck.</p>
        <div className="max-w-xl"><Lives unit="bad events in ten years, counted as above" rows={[{ name: 'Your decisions', hue: HUE.me, x: lives.mine }, { name: 'Slow, usual care', hue: HUE.usual, x: lives.usual }, { name: 'Careful plan', hue: HUE.careful, x: lives.careful }]} /></div>
      </section>
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">Checks, when they were due</h2>
        <div className="mt-2 space-y-1.5">
          {grid.map(({ d, cells }) => (
            <div key={d.act} className="flex items-center gap-2 text-sm"><span className="w-28 shrink-0 sm:w-44">{d.name}</span>
              <span className="relative h-4 flex-1 rounded bg-muted" role="img" aria-label={`${d.name}: ${cells.filter((c) => c.ok).length} of ${cells.length} on time`}>{cells.map((c) => <span key={c.from} className={cn('absolute inset-y-0 rounded-sm border-r border-card', c.ok ? 'bg-emerald-500' : 'bg-rose-500/70')} style={{ left: `${(100 * c.from) / MONTHS}%`, width: `${(100 * Math.min(d.every, MONTHS - c.from)) / MONTHS}%` }} />)}</span>
              <span className="w-12 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{cells.filter((c) => c.ok).length}/{cells.length}</span></div>
          ))}
          <div className="flex gap-4 pt-1 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> done</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-500/70" /> missed</span></div>
        </div>
      </section>
      <section className="space-y-3 rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">What made the difference: {got} of {lessons.length}</h2>
        <ul className="space-y-3">{lessons.map((l) => <li key={l.text} className="flex gap-3 text-sm"><span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white', l.ok ? 'bg-emerald-600' : 'bg-rose-600')}>{l.ok ? <Check className="h-3.5 w-3.5" aria-label="done" /> : <X className="h-3.5 w-3.5" aria-label="missed" />}</span><span className="min-w-0"><span className="block">{l.text}</span><span className="mt-1 flex flex-wrap items-center gap-2"><Link to={`/learn/${l.topic}`} className="font-medium text-primary hover:underline">{TOPIC[l.topic]?.name ?? l.topic}</Link><Cite ids={l.src} /></span></span></li>)}</ul>
      </section>
    </div>
  );
}

function Game({ p, back }: { p: Patient; back: () => void }) {
  const [seed, setSeed] = useState(() => Date.now() % 100000); const [s, setS] = useState<S>(() => begin(p, seed)); const [hints, setHints] = useState(false); const [all, setAll] = useState(false);
  const over = s.m >= MONTHS; const top = useRef<HTMLDivElement>(null);
  const move = (n: S) => { if (n.m !== s.m) top.current?.scrollIntoView?.({ block: 'start' }); setS(n); };
  const again = (fresh: boolean) => { const k = fresh ? (seed + 7919) % 1000003 : seed; setSeed(k); setS(begin(p, k)); top.current?.scrollIntoView?.({ block: 'start' }); };
  const prev = s.seen.length > 1 ? s.seen[s.seen.length - 2] : -1; const log = [...s.log].reverse(); const shown = all ? log : log.filter((l) => l.m > prev).slice(0, 12);
  return (
    <div ref={top} className="scroll-mt-20 space-y-4">
      <button type="button" onClick={back} className="inline-flex items-center gap-1 text-sm font-medium text-primary"><ArrowLeft className="h-4 w-4" /> All patients</button>
      <section className="rounded-2xl border bg-card p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h1 className="text-xl font-bold">{p.who.replace(/\d+$/, String(p.age + Math.floor(s.m / 12)))}</h1><span className="text-sm font-semibold tabular-nums text-primary">{over ? 'Ten years are over' : when(s.m)}</span></div>
        <p className="mt-1 text-sm">{p.line} <span className="text-muted-foreground">{p.story}</span> <Cite ids={p.src} /></p>
        <div className="mt-2 max-w-2xl"><Strip p={p} s={s} /></div>
      </section>
      {over ? <Debrief p={p} s={s} seed={seed} again={again} other={back} /> : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-4">
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{all ? 'The whole record' : s.m === 0 ? 'First visit' : 'Since the last visit'}</h2>{s.log.length > 0 && <button type="button" onClick={() => setAll(!all)} className="text-sm font-medium text-primary">{all ? 'Only the latest' : 'Whole record'}</button>}</div>
              {shown.length ? <ul className="max-h-72 space-y-1 overflow-y-auto text-sm" aria-live="polite">{shown.map((l, i) => <li key={`${l.m}-${i}-${l.text.slice(0, 10)}`} className="flex gap-2"><span className="w-16 shrink-0 text-xs leading-5 tabular-nums text-muted-foreground">Y{Math.floor(l.m / 12) + 1} M{(l.m % 12) + 1}</span><span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', DOT[l.tone])} /><span className={cn(l.tone === 'bad' && 'font-medium text-rose-700 dark:text-rose-300')}>{l.text}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">{s.m === 0 ? 'Nothing measured yet. What do you want to know, and what do you start?' : 'Nothing happened that anyone told you about.'}</p>}
            </div>
            <Visit p={p} s={s} set={move} hints={hints} />
          </section>
          <section className="min-w-0 space-y-3 rounded-2xl border bg-card p-4">
            <h2 className="font-semibold">What you have measured</h2>
            <Charts p={p} s={s} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hints} onChange={(e) => setHints(e.target.checked)} className="h-4 w-4" /> Mark the checks that are due</label>
          </section>
        </div>
      )}
    </div>
  );
}

export default function Years() {
  const visit = useProgress((p) => p.visit); const [id, setId] = useState<string>();
  useEffect(() => visit('years'), [visit]);
  const p = PATIENTS.find((x) => x.id === id);
  if (p) return <Game key={p.id} p={p} back={() => { setId(undefined); window.scrollTo(0, 0); }} />;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Ten years</h1>
        <p className="mt-1 max-w-3xl text-muted-foreground">One person, ten years, 20 minutes a visit. Choose what to check, what to start and stop, whom to help, and when to see them again. Some trouble is silent, and some is only told when asked. At the end, compare your ten years with slow, usual care and with a careful plan.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PATIENTS.map((x) => (
          <button key={x.id} type="button" onClick={() => { setId(x.id); window.scrollTo(0, 0); }} className="flex min-w-0 flex-col items-start rounded-2xl border bg-card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="font-semibold">{x.who}</span><span className="mt-1 text-sm">{x.line}</span>
            <span className="mt-auto pt-2 text-xs text-muted-foreground">{x.child ? 'Growing up, ' : 'Adult, '}{x.age} to {x.age + 10} years</span>
          </button>
        ))}
      </div>
      <p className="max-w-3xl text-sm text-muted-foreground">This is a teaching model. The direction and rough size of each effect follow the cited trials and guidelines. The exact course, the event rates and the share of treatment taken are set by the model, so do not use them to predict for a real person. Blood pressure drugs are left out: see <Link to="/learn/bp-drugs" className="font-medium text-primary hover:underline">the guideline page</Link>.</p>
    </div>
  );
}
