/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { Trend, Key } from '@/components/care/Trend';
import { Crowd } from '@/components/care/Crowd';
import { useClock } from '@/lib/useClock';
import { phi } from '@/lib/growth';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BANDS, CAMS, CAUSES, DIS, DRINKS, GAD_ITEMS, LADDERS, RELAPSE, asleep, bodyCase, caffeineAt, climb, clinic, dayCurve, diary, doseAt, drugPlan, efficiency, fearAt, firstWindow, gadBand, gadChange, gadRecord, hhmm, hm, inBed, mean, nextPeak, nnt, pulseAt, relapsed, returnDays, returned, round, sleeper, twoYears, weeksOf, windowRule, windowWeek,
  type Age, type Cause, type Change, type Dis, type Drink, type Drug, type Move, type Plan, type Reply,
} from '@/lib/clinical/ax';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(262 65% 58%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone, title }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong'; title?: string }) {
  return <button type="button" aria-pressed={on} disabled={disabled} title={title} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick, label = 'Try:' }: { items: { l: string; v: T }[]; onPick: (v: T) => void; label?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
function useQuiz<T extends string>(first = 1) {
  const [seed, setSeed] = useState(first); const [guess, setGuess] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, guess, n, ok, answer: (g: T, right: T) => { if (guess) return; setGuess(g); setN((v) => v + 1); if (g === right) setOk((v) => v + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
function Guess<T extends string>({ q, options, right, ask }: { q: ReturnType<typeof useQuiz<T>>; options: { v: T; l: string }[]; right: T; ask: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{ask}</span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (o.v === right ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}
      </div>
    </div>
  );
}
const PlayBar = ({ c, label = 'Run' }: { c: ReturnType<typeof useClock>; label?: string }) => (
  <div className="flex flex-wrap gap-2">
    <Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {label}</>}</Button>
    <Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
  </div>
);
const Next = ({ onClick, children = 'Next person' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ───────────── 1a. one week of fear: which disorder ───────────── */
const DIS_KEYS = Object.keys(DIS) as Dis[];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function AnxietySorter() {
  const q = useQuiz<Dis>(1); const d = useMemo(() => diary(q.seed), [q.seed]); const [at, setAt] = useState(0); const [cmp, setCmp] = useState<Dis | null>(null);
  const e = d.events[Math.min(at, d.events.length - 1)]; const D = DIS[d.kind];
  const hue = q.guess ? D.hue : 262;
  const other = useMemo(() => { if (!cmp) return null; for (let s = 500; s < 600; s++) { const x = diary(s); if (x.kind === cmp) return x; } return null; }, [cmp]);
  const next = () => { q.next(); setAt(0); setCmp(null); };
  return (
    <Frame id="anxiety-sorter" title="Read the week, name the fear" sub="A generated diary: fear from 0 to 10, hour by hour for one week. Tap a numbered dot to read the note written at that moment." src={['ax-gad', 'ax-panic', 'ax-sep', 'ax-afp22']}>
      <div className="mb-2 text-sm"><b>{d.who}.</b> Like this for {d.since}. {d.cost[0].toUpperCase() + d.cost.slice(1)}.</div>
      <Plot x={[0, 168]} y={[0, 10]} yTicks={[0, 2, 4, 6, 8, 10]} yLabel="fear" title={`One week of fear for ${d.who}`} h={215} pad={{ l: 34, r: 8, t: 14, b: 24 }}>
        {(sx, sy) => (
          <>
            {DAYS.map((n, i) => <g key={n}>{i % 2 === 0 && <rect x={sx(i * 24)} width={sx(24) - sx(0)} y={sy(10)} height={sy(0) - sy(10)} fill="currentColor" fillOpacity={0.05} />}<text x={sx(i * 24 + 12)} y={208} textAnchor="middle" fontSize={11} fill="currentColor" className="text-muted-foreground">{n}</text></g>)}
            {other && <path d={pathOf(other.pts, sx, sy)} fill="none" stroke={`hsl(${DIS[other.kind].hue} 65% 50%)`} strokeOpacity={0.5} strokeWidth={1.3} strokeDasharray="3 3" />}
            <path d={`${pathOf(d.pts, sx, sy)} L${sx(168).toFixed(1)},${sy(0).toFixed(1)} L${sx(0).toFixed(1)},${sy(0).toFixed(1)} Z`} fill={`hsl(${hue} 70% 55% / .16)`} />
            <path d={pathOf(d.pts, sx, sy)} fill="none" stroke={`hsl(${hue} 65% 52%)`} strokeWidth={1.9} strokeLinejoin="round" />
            {d.events.map((v, i) => { const x = sx(v.t), y = Math.max(20, sy(v.v)); return <g key={v.t + v.note} onClick={() => setAt(i)} className="cursor-pointer"><circle cx={x} cy={y} r={14} fill="transparent" /><circle cx={x} cy={y} r={i === at ? 9.5 : 7.5} fill={`hsl(${hue} 65% 46%)`} stroke="hsl(var(--card))" strokeWidth={1.5} /><text x={x} y={y + 3.6} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="hsl(0 0% 100%)">{i + 1}</text></g>; })}
          </>
        )}
      </Plot>
      <div className="mt-1 flex flex-wrap gap-1.5" role="group" aria-label="Diary notes">{d.events.map((v, i) => <Chip key={v.t + v.note} on={i === at} onClick={() => setAt(i)}>Note {i + 1}</Chip>)}</div>
      <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite"><span className="text-xs text-muted-foreground">{DAYS[Math.min(6, Math.floor(e.t / 24))]}, {hhmm((e.t % 24) * 60)}, fear {round(e.v)}</span><div className="font-medium">"{e.note}"</div></div>
      <div className="mt-3"><Guess q={q} ask="What fits best?" right={d.kind} options={DIS_KEYS.map((k) => ({ v: k, l: DIS[k].name }))} /></div>
      {q.guess && (
        <div className="fade-in mt-3 space-y-3">
          <Verdict tone={q.guess === d.kind ? 'ok' : 'warn'} title={`${q.guess === d.kind ? 'Yes' : 'Not quite'}: ${D.name}, ${D.look}`}>
            <p>{D.why}</p>{q.guess !== d.kind && <p className="mt-1">{DIS[q.guess].name} would look like {DIS[q.guess].look}.</p>}<p className="mt-1"><b>Next:</b> {D.next}</p>
            {d.kind === 'separation' && <p className="mt-1">It needs at least 4 weeks in a child.</p>}{d.kind === 'gad' && <p className="mt-1">It needs 6 months: {d.since} counts.</p>}
          </Verdict>
          <div><div className="mb-1 text-sm font-medium">Lay another pattern over this week (dashed)</div><div className="flex flex-wrap gap-1.5">{DIS_KEYS.filter((k) => k !== d.kind).map((k) => <Chip key={k} on={cmp === k} onClick={() => setCmp(cmp === k ? null : k)}>{DIS[k].name}</Chip>)}</div></div>
          <Next onClick={next}>Next diary</Next>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 1b. GAD-7 over visits ───────────── */
const CH: Record<Change, { l: string; why: (a: number, b: number) => string; next: string }> = {
  remission: { l: 'Remission', why: (a, b) => `From ${a} to ${b}: under 5, with few symptoms left.`, next: 'Stay on what works. For a drug, about 12 more months. Agree on early signs.' },
  response: { l: 'Response, not yet well', why: (a, b) => `From ${a} to ${b}: down by half or more, but still 5 or higher.`, next: 'Push on to under 5: next dose step, or the next rungs of exposure.' },
  partial: { l: 'Real, but too little', why: (a, b) => `From ${a} to ${b}: a drop of 4 or more that people tend to feel, and less than half.`, next: 'Check doses taken and sessions held, then step up or add the other treatment.' },
  noise: { l: 'Too small to call', why: (a, b) => `From ${a} to ${b}: less than 4 points either way.`, next: 'After a fair trial (full dose, 12 weeks) no change means change the plan.' },
  worse: { l: 'Worse', why: (a, b) => `From ${a} to ${b}: up by 4 or more.`, next: 'Ask today about safety, new stress, caffeine, new medicines and depression.' },
};
function GadReader() {
  const q = useQuiz<Change>(2); const r = useMemo(() => gadRecord(q.seed), [q.seed]); const [cell, setCell] = useState<[number, number]>([0, 0]);
  const last = r.totals.length - 1; const right = gadChange(r.totals[0], r.totals[last]); const W = ['not at all', 'several days', 'more than half the days', 'nearly every day'];
  const cw = 40, x0 = 118, rh = 21, y0 = 30;
  return (
    <Frame id="gad-reader" title="Five visits on one page" sub="The GAD-7 as a heat map: one row per question, one column per visit. Tap a square to read it. The columns add up to the total." src={['ax-gad7', 'ax-mcid']}>
      <div className="mb-1 text-sm font-medium">{r.who}</div>
      <svg viewBox="0 0 330 262" className="h-auto w-full max-w-xl" role="img" aria-label={`GAD-7 heat map, totals ${r.totals.join(', ')}`}>
        <title>{`GAD-7 heat map, totals ${r.totals.join(', ')}`}</title>
        <g fontSize={11} fill="currentColor">
          {r.weeks.map((w, k) => <text key={w} x={x0 + k * cw + cw / 2} y={20} textAnchor="middle">{w === 0 ? 'start' : `wk ${w}`}</text>)}
          {GAD_ITEMS.map((n, i) => <text key={n} x={x0 - 6} y={y0 + i * rh + 14} textAnchor="end">{n}</text>)}
        </g>
        {r.items.map((col, k) => col.map((v, i) => <g key={`${k}-${i}`} onClick={() => setCell([k, i])} className="cursor-pointer"><rect x={x0 + k * cw + 1.5} y={y0 + i * rh + 1} width={cw - 3} height={rh - 2} rx={4} fill={`hsl(350 75% 50% / ${[0.06, 0.28, 0.55, 0.9][v]})`} stroke={cell[0] === k && cell[1] === i ? 'currentColor' : 'none'} strokeWidth={1.6} /><text x={x0 + k * cw + cw / 2} y={y0 + i * rh + 14.5} textAnchor="middle" fontSize={11} fontWeight={600} fill={v === 3 ? 'hsl(0 0% 100%)' : 'currentColor'}>{v}</text></g>))}
        {r.totals.map((v, k) => { const b = BANDS[gadBand(v)]; const h = (v / 21) * 44; return <g key={k}><rect x={x0 + k * cw + 8} y={246 - h} width={cw - 16} height={h} rx={3} fill={`hsl(${b.hue} 70% 46%)`} /><text x={x0 + k * cw + cw / 2} y={242 - h} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{v}</text></g>; })}
        <text x={x0 - 6} y={240} textAnchor="end" fontSize={11} fill="currentColor" fontWeight={700}>Total (0 to 21)</text>
        <line x1={x0} x2={x0 + cw * 5} y1={246} y2={246} stroke="currentColor" strokeOpacity={0.5} />
      </svg>
      <p className="text-sm" aria-live="polite"><b>{GAD_ITEMS[cell[1]]}</b>, {cell[0] === 0 ? 'at the start' : `week ${r.weeks[cell[0]]}`}: {r.items[cell[0]][cell[1]]}, {W[r.items[cell[0]][cell[1]]]} in the last 2 weeks.</p>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">{BANDS.map((b, i) => <span key={b.name} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: `hsl(${b.hue} 70% 46%)` }} />{b.lo} to {i < 3 ? BANDS[i + 1].lo - 1 : 21} {b.name}</span>)}</div>
      <div className="mt-3"><Guess q={q} ask="First visit against last: what happened?" right={right} options={(Object.keys(CH) as Change[]).map((k) => ({ v: k, l: CH[k].l }))} /></div>
      {q.guess && <div className="fade-in mt-3 space-y-3"><Verdict tone={right === 'worse' ? 'stop' : right === 'remission' ? 'ok' : right === 'noise' ? 'info' : 'warn'} title={`${q.guess === right ? 'Yes' : 'No'}: ${CH[right].l.toLowerCase()}`}><p>{CH[right].why(r.totals[0], r.totals[last])}</p><p className="mt-1"><b>Next:</b> {CH[right].next}</p></Verdict><Next onClick={() => { q.next(); setCell([0, 0]); }} /></div>}
      <p className="mt-2 text-xs text-muted-foreground">The 4-point step comes from a trial of depression. Generated records.</p>
    </Frame>
  );
}

/* ───────────── 1c. body or worry ───────────── */
function BodyOrWorry() {
  const q = useQuiz<Cause>(1); const c = useMemo(() => bodyCase(q.seed), [q.seed]); const [open, setOpen] = useState(1); const C = CAUSES[c.cause];
  return (
    <Frame id="body-or-worry" title="Body or worry?" sub="A day of pulse from a wrist sensor, 6 am to 6 am. The shape of a fast pulse says a lot. Use as few clues as you can, then choose the next test." src={['ax-mimic', 'ax-panic', 'ax-nice']}>
      <div className="mb-1 text-sm"><b>{c.who}:</b> "My heart races and I feel anxious."</div>
      <Plot x={[0, 24]} y={[40, 190]} yTicks={[40, 70, 100, 130, 160, 190]} yLabel="pulse per minute" title={`Pulse over 24 hours for ${c.who}`} h={210} pad={{ l: 44, r: 10, t: 22, b: 24 }}>
        {(sx, sy) => (
          <>
            <rect x={sx(17.5)} width={sx(24) - sx(17.5)} y={sy(190)} height={sy(40) - sy(190)} fill="hsl(230 60% 55% / .12)" />
            <text x={sx(20.7)} y={sy(181)} textAnchor="middle" fontSize={11} fill="currentColor">asleep</text>
            {[0, 6, 12, 18, 24].map((t) => <text key={t} x={sx(t)} y={202} textAnchor={t === 0 ? 'start' : t === 24 ? 'end' : 'middle'} fontSize={11} fill="currentColor" className="text-muted-foreground">{['6 am', 'noon', '6 pm', 'midnight', '6 am'][t / 6]}</text>)}
            <path d={pathOf(c.pts, sx, sy)} fill="none" stroke={RED} strokeWidth={1.8} strokeLinejoin="round" />
            {c.at.map((e) => <g key={`${e.t}${e.label}`}><path d={`M${sx(e.t)},${sy(47)} l-4,7 h8 z`} fill="currentColor" /><text x={Math.min(300, sx(e.t) + 7)} y={sy(43)} fontSize={11} fill="currentColor">{e.label}</text></g>)}
          </>
        )}
      </Plot>
      <div className="mt-2 rounded-xl bg-muted/60 p-3"><Bullets items={c.clues.slice(0, open)} />{open < c.clues.length && !q.guess && <button type="button" onClick={() => setOpen(open + 1)} className="mt-2 text-sm font-medium text-primary hover:underline">Ask one more question</button>}</div>
      <div className="mt-3"><Guess q={q} ask="What do you do next?" right={c.cause} options={(Object.keys(CAUSES) as Cause[]).map((k) => ({ v: k, l: CAUSES[k].test }))} /></div>
      {q.guess && <div className="fade-in mt-3 space-y-3"><Verdict tone={q.guess === c.cause ? 'ok' : 'warn'} title={`${C.name}: ${C.shape}`}><p>{C.why}</p>{q.guess !== c.cause && <p className="mt-1">You chose "{CAUSES[q.guess].test}". For that the pulse would show {CAUSES[q.guess].shape}.</p>}<p className="mt-1 text-xs">Clues used: {open} of {c.clues.length}.</p></Verdict><Next onClick={() => { q.next(); setOpen(1); }} /></div>}
      <p className="mt-2 text-xs text-muted-foreground">Generated traces with typical shapes. Real days are messier, and two causes can be present together.</p>
    </Frame>
  );
}

/* ───────────── 2a. twenty minutes of panic ───────────── */
interface Go1 { peak: number; left: number | null; guess: number }
function PanicCycle() {
  const [runs, setRuns] = useState<Go1[]>([]); const [peak, setPeak] = useState(9); const [left, setLeft] = useState<number | null>(null); const [bet, setBet] = useState(9); const c = useClock({ rate: 1.6, max: 20 });
  const t = c.t; const done = t >= 20; const fear = fearAt(t, peak, left); const started = t > 0;
  const pts = useMemo(() => Array.from({ length: 81 }, (_, i) => [i / 4, fearAt(i / 4, peak, left)] as [number, number]), [peak, left]);
  const shown = pts.filter((p) => p[0] <= t + 0.001);
  const again = (gap = 0) => { const n = nextPeak(peak, left === null); const p = gap ? returned(n, 9, gap) : n; setRuns((r) => [...r, { peak, left, guess: bet }].slice(-6)); setPeak(round(p, 2)); setLeft(null); setBet(Math.round(p)); c.setT(0); c.setRunning(false); };
  const all = () => { setRuns([]); setPeak(9); setLeft(null); setBet(9); c.reset(); };
  return (
    <Frame id="panic-cycle" title="Stay or run: 20 minutes in the checkout line" sub="Start the attack. Leave whenever you like, or stay to the end. Then go again and see what the brain has learned. A teaching model: the peak within 10 minutes is from the literature, the sizes are drawn." src={['ax-nma', 'ax-expose', 'ax-panic']}>
      <div className="mb-3 max-w-md"><Slider label="My prediction: fear at minute 20 if I stay" value={bet} min={0} max={10} unit=" / 10" onChange={(v) => { if (!started) setBet(v); }} hint={started ? 'Locked while the attack runs.' : 'Set it before you start. Testing it is the lesson.'} /></div>
      <Plot x={[0, 20]} y={[0, 10]} xTicks={[0, 5, 10, 15, 20]} yTicks={[0, 2, 4, 6, 8, 10]} xLabel="minutes" yLabel="fear" title={`Fear over 20 minutes, attack number ${runs.length + 1}`} h={225}>
        {(sx, sy) => (
          <>
            {runs.map((r, i) => <path key={i} d={pathOf(Array.from({ length: 41 }, (_, k) => [k / 2, fearAt(k / 2, r.peak, r.left)] as [number, number]), sx, sy)} fill="none" stroke={r.left === null ? GREEN : AMBER} strokeOpacity={0.18 + 0.07 * i} strokeWidth={1.5} />)}
            {!started && <text x={sx(10)} y={sy(5.2)} textAnchor="middle" fontSize={12} fill="currentColor" className="text-muted-foreground">Press "Start the attack"</text>}
            {done && <g><line x1={sx(19.2)} x2={sx(20)} y1={sy(bet)} y2={sy(bet)} stroke={VIOLET} strokeWidth={3} /><text x={sx(19)} y={sy(bet) + (bet > 9 ? 11 : 4)} textAnchor="end" fontSize={11} fill="currentColor">predicted {bet}</text></g>}
            {shown.length > 1 && <path d={pathOf(shown, sx, sy)} fill="none" stroke={RED} strokeWidth={2.8} strokeLinejoin="round" />}
            {started && <circle cx={sx(Math.min(20, t))} cy={sy(fear)} r={5} fill={RED} />}
            {left !== null && <g><line x1={sx(left)} x2={sx(left)} y1={sy(0)} y2={sy(9.6)} stroke={AMBER} strokeDasharray="3 3" /><text x={sx(Math.min(16.5, left)) + 4} y={sy(9.3)} fontSize={11} fill="currentColor">left the store</text></g>}
          </>
        )}
      </Plot>
      <div className="mt-2 grid grid-cols-3 gap-2"><Stat label="Minute" value={round(t, 0)} /><Stat label="Fear" value={round(fear, 1)} tone={fear > 6 ? RED : fear > 3 ? AMBER : GREEN} /><Stat label="Pulse" value={pulseAt(fear)} /></div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!done && <Button onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {started ? 'Go on' : 'Start the attack'}</>}</Button>}
        {started && !done && left === null && <Button variant="outline" onClick={() => setLeft(round(t, 2))}>Leave now</Button>}
        {started && !done && <Button variant="outline" onClick={() => { c.setT(20); c.setRunning(false); }}>Skip to minute 20</Button>}
        {done && <><Button onClick={() => again()}>Same place, next day</Button><Button variant="outline" onClick={() => again(8)}>Come back after 8 weeks</Button></>}
        <Button variant="outline" onClick={all}><RotateCcw className="h-4 w-4" /> New start</Button>
      </div>
      {done && (
        <div className="mt-3"><Verdict tone={left === null ? 'ok' : 'warn'} title={left === null ? `You stayed. Predicted ${bet}, got ${round(fear)}` : `You left at minute ${round(left)}: quick relief, dear price`}>
          {left === null ? <p>The attack peaked by about minute 8 and fell by itself. {bet - fear >= 3 ? 'The gap between prediction and result is what teaches.' : 'Your prediction is getting close: the brain has learned this one. Change the store, the hour or the company.'} Next time it starts lower.</p> : <p>The fear fell within minutes, and the brain credits the door. It never saw the fall that comes without leaving. Next time starts higher, and other stores may join.</p>}
        </Verdict></div>
      )}
      {runs.length > 0 && (
        <div className="mt-3"><div className="mb-1 text-sm font-medium">Peak of each attack</div>
          <svg viewBox="0 0 340 86" className="h-auto w-full max-w-lg" role="img" aria-label="Peak fear of each attack"><title>Peak fear of each attack</title>
            {[...runs, { peak, left: null, guess: 0 }].map((r, i, a) => { const now = i === a.length - 1; const w = 44, h = r.peak * 5.4; return <g key={i}><rect x={4 + i * (w + 4)} y={64 - h} width={w} height={h} rx={4} fill={now ? RED : r.left === null ? GREEN : AMBER} fillOpacity={now ? 0.35 : 0.8} /><text x={4 + i * (w + 4) + w / 2} y={60 - h} textAnchor="middle" fontSize={11} fill="currentColor">{round(r.peak, 1)}</text><text x={4 + i * (w + 4) + w / 2} y={79} textAnchor="middle" fontSize={11} fill="currentColor">{now ? 'next' : r.left === null ? 'stayed' : 'left'}</text></g>; })}
          </svg></div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Staying lowers the next peak, leaving raises it, and a long gap lets part of the fear return. Real courses are bumpier.</p>
    </Frame>
  );
}

/* ───────────── 2b. fear ladder ───────────── */
function FearLadder() {
  const [id, setId] = useState(LADDERS[0].id); const L = LADDERS.find((x) => x.id === id) ?? LADDERS[0];
  const [o, setO] = useState({ start: 1, times: 4, vary: true, prop: false, breakAt: 5, breakLen: 4 }); const [wk, setWk] = useState(4);
  const run = useMemo(() => climb(o), [o]); const now = run[Math.min(run.length, Math.max(1, wk)) - 1]; const set = (p: Partial<typeof o>) => setO((v) => ({ ...v, ...p }));
  const end = run[run.length - 1]; const top = run.find((r) => r.step === 7); const refused = run.some((r) => !r.off && r.fear > 7.5); const before = run[o.breakAt - 2], after = run[o.breakAt + o.breakLen - 2];
  return (
    <Frame id="fear-ladder" title="Climb the fear ladder" sub="Pick a ladder, a first rung and how to practice. Then move the week slider: where is the person, and what does a break do? A teaching model of exposure, not one real child." src={['ax-expose', 'ax-afp22', 'ax-nice']}>
      <Segmented label="Whose ladder" value={id} onChange={setId} options={LADDERS.map((x) => ({ v: x.id, l: x.name }))} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <svg viewBox="0 -22 340 290" className="h-auto w-full" role="img" aria-label={`Ladder, on rung ${now.step + 1} in week ${now.week}`}>
          <title>{`Ladder, on rung ${now.step + 1} in week ${now.week}`}</title>
          <g stroke="currentColor" strokeOpacity={0.45} strokeWidth={5} strokeLinecap="round"><path d="M20,262 L34,8 M78,262 L64,8" fill="none" /></g>
          {L.steps.map((s, i) => { const y = 250 - i * 32; const on = i === now.step; const under = i < now.step; return <g key={s} onClick={() => set({ start: i })} className="cursor-pointer"><line x1={22 + i * 1.7} x2={76 - i * 1.7} y1={y} y2={y} stroke={on ? RED : under ? GREEN : 'currentColor'} strokeOpacity={on || under ? 1 : 0.35} strokeWidth={5} strokeLinecap="round" /><rect x={90} y={y - 13} width={246} height={25} rx={7} fill={on ? 'hsl(350 72% 50% / .16)' : 'currentColor'} fillOpacity={on ? 1 : 0.05} /><text x={97} y={y + 4} fontSize={12} fill="currentColor" fontWeight={on ? 700 : 400}>{i + 1}. {s}</text></g>; })}
          <g fill={now.off ? 'hsl(215 15% 55%)' : BLUE}><circle cx={49} cy={250 - now.step * 32 - 27} r={6} /><rect x={43} y={250 - now.step * 32 - 20} width={12} height={16} rx={4} /></g>
        </svg>
        <div className="space-y-3">
          <Slider label="Week" value={wk} min={1} max={16} onChange={setWk} accent={RED} />
          <Trend h={190} x={[1, 16]} y={[0, 10]} xLabel="week" yLabel="fear, 0 to 10" title="Fear at the current rung and at the top rung" now={wk} xTicks={[1, 4, 8, 12, 16]} marks={o.breakLen > 0 ? [{ t: o.breakAt, label: 'break starts', hue: 38 }] : []} series={[{ name: 'Top rung', pts: run.map((r) => [r.week, r.top]), hue: 262, dash: true }, { name: 'This rung', pts: run.map((r) => [r.week, r.fear]), hue: 350 }]} />
          <Key items={[{ label: 'fear at the current rung', hue: 350 }, { label: 'fear at the top rung', hue: 262, dash: true }]} />
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="First rung" value={o.start + 1} min={1} max={8} onChange={(v) => set({ start: v - 1 })} />
        <Slider label="Practice per week" value={o.times} min={0} max={7} unit=" times" onChange={(v) => set({ times: v })} />
        <Slider label="Break of" value={o.breakLen} min={0} max={7} unit=" weeks" onChange={(v) => set({ breakLen: v })} hint={`from week ${o.breakAt}`} />
        <Slider label="Break starts in week" value={o.breakAt} min={3} max={10} onChange={(v) => set({ breakAt: v })} />
        <Toggle label="Vary the place, time and people" on={o.vary} onChange={(v) => set({ vary: v })} />
        <Toggle label="Keep a safety prop" hint="a parent's hand, a phone call, a pill in the pocket" on={o.prop} onChange={(v) => set({ prop: v })} />
      </div>
      <div className="mt-3"><Verdict tone={end.step >= 7 ? 'ok' : refused ? 'stop' : 'warn'} title={end.step >= 7 ? `At the top by week ${top?.week ?? 16}` : o.times === 0 ? 'No practice, no change' : `On rung ${end.step + 1} of 8 after 16 weeks`}>
        {refused && <p>A rung feared above 7.5 is refused, and the person steps down. Start where the fear is 3 to 5.</p>}
        {o.breakLen > 0 && before && after && <p>The break: fear at the top rung went from {before.top} to {after.top}. That return is expected. {o.vary ? 'Varied practice makes it smaller.' : 'It is larger when practice was always the same.'}</p>}
        {o.prop && <p>The prop gets half the credit, so the climb is slower.</p>}{o.times > 0 && o.times < 3 && <p>Practice under 3 times a week leaves time for the fear to creep back.</p>}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 3a. two years ───────────── */
const PLANS: { v: Plan; l: string }[] = [{ v: 'none', l: 'No treatment' }, { v: 'cbt', l: 'CBT' }, { v: 'drug', l: 'Drug' }, { v: 'both', l: 'Both' }];
function AnxietyYear() {
  const [plan, setPlan] = useState<Plan>('drug'); const [stop, setStop] = useState(12); const [seed, setSeed] = useState(3); const [tally, setTally] = useState<{ n: number; r: number }>({ n: 0, r: 0 }); const c = useClock({ rate: 3, max: 24 });
  const drug = plan === 'drug' || plan === 'both'; const y = useMemo(() => twoYears({ plan, stop, seed }), [plan, stop, seed]); const m = Math.floor(c.t + 1e-6); const shown = y.pts.filter((p) => p[0] <= Math.max(0, m)); const v = y.pts[Math.min(24, m)][1];
  const change = (f: () => void) => { f(); c.reset(); setTally({ n: 0, r: 0 }); };
  const person = () => { setTally((x) => ({ n: x.n + 1, r: x.r + (y.when ? 1 : 0) })); setSeed((s) => s + 1); c.reset(); };
  const span = Math.max(0, 24 - stop); const off = Math.round(relapsed(RELAPSE.off, Math.min(12, span)) * 100), on = Math.round(relapsed(RELAPSE.on, Math.min(12, span)) * 100);
  return (
    <Frame id="anxiety-year" title="Two years with generalized anxiety" sub="Choose the treatment and the month the drug stops, then run 24 months. The courses are drawn; the relapse risk is set to the pooled trials: 36 in 100 within a year after stopping, 16 in 100 when going on." src={['ax-relapse', 'ax-nice', 'ax-cbt-long']}>
      <Segmented label="Treatment from month 0" value={plan} onChange={(x) => change(() => setPlan(x))} options={PLANS} />
      {drug && <div className="mt-3 max-w-md"><Slider label="Stop the drug in month" value={stop} min={2} max={24} onChange={(x) => change(() => setStop(x))} hint={stop === 24 ? 'Goes on through both years.' : stop < 6 ? 'Before the gain is firm.' : stop < 12 ? 'Earlier than NICE advises for generalized anxiety.' : 'After a year, as NICE advises.'} /></div>}
      <div className="mt-3"><Trend h={225} x={[0, 24]} y={[0, 21]} xLabel="months" yLabel="GAD-7" title="GAD-7 over 24 months" xTicks={[0, 3, 6, 9, 12, 15, 18, 21, 24]} yTicks={[0, 5, 10, 15, 20]} band={{ lo: 0, hi: 4.5, label: 'well: under 5' }} now={Math.min(24, c.t)} marks={drug && stop < 24 ? [{ t: stop, label: 'drug stopped', hue: 38 }] : []} series={[{ name: 'GAD-7', pts: shown, hue: 262, dots: true }]} /></div>
      <div className="mt-2 grid grid-cols-3 gap-2"><Stat label="Month" value={Math.min(24, m)} /><Stat label="GAD-7" value={v} /><Stat label="Band" value={BANDS[gadBand(v)].name} /></div>
      <div className="mt-3 flex flex-wrap gap-2"><PlayBar c={c} label="Run 24 months" /><Button variant="outline" onClick={() => { c.setT(24); c.setRunning(false); }}>Skip to the end</Button><Next onClick={person} /></div>
      {m >= 24 && <div className="mt-3"><Verdict tone={plan === 'none' ? 'stop' : y.when ? 'warn' : 'ok'} title={plan === 'none' ? 'Two years, little change' : y.when ? `Relapse in month ${y.when}` : 'Stayed well'}>
        {plan === 'none' ? <p>Untreated generalized anxiety goes up and down for years.</p> : y.when ? <p>{y.when > stop ? 'It came back after the drug stopped. Restart what worked and use the time to add CBT.' : 'It came back while on the drug. That happens in about 1 in 6 each year. Check doses, stress, alcohol and depression.'}</p> : plan === 'cbt' ? <p>After CBT part of the gain fades over the years, though some lasts. Booster sessions are cheap insurance.</p> : <p>This person stayed well. Press "Next person" several times: chance decides for one, the plan for a hundred.</p>}
        {tally.n > 0 && <p className="mt-1 text-xs">So far with this plan: {tally.r} of {tally.n} people relapsed.</p>}
      </Verdict></div>}
      {drug && span > 0 && <div className="mt-4"><div className="mb-1 text-sm font-medium">100 people who are well at month {stop}, over the next {Math.min(12, span)} month{Math.min(12, span) === 1 ? '' : 's'}</div><Crowd title={`${off} of 100 relapse after stopping, ${on} of 100 when going on`} groups={[{ count: on, label: 'relapse either way', hue: 350 }, { count: Math.max(0, off - on), label: 'relapse because the drug stopped', hue: 38 }]} /><p className="mt-1 text-xs text-muted-foreground">Gray figures stay well. The trials are not able to say whether waiting 12 months in place of 6 lowers the later risk.</p></div>}
    </Frame>
  );
}

/* ───────────── 3b. slow breathing, honestly ───────────── */
function WorryTime() {
  const [rate, setRate] = useState(6); const [out, setOut] = useState(60); const [b, setB] = useState<number | null>(null); const [a, setA] = useState<number | null>(null); const c = useClock({ rate: 1, max: 300 });
  const cyc = 60 / rate; const inn = cyc * (1 - out / 100); const ph = c.t % cyc; const isIn = ph < inn; const k = isIn ? ph / inn : 1 - (ph - inn) / Math.max(0.1, cyc - inn); const r = 34 + 40 * (0.5 - 0.5 * Math.cos(Math.PI * k));
  const g = 0.32; const better = Math.round(phi(g) * 100);
  const wave = Array.from({ length: 121 }, (_, i) => { const t = i / 4; const p = t % cyc; const q = p < inn ? p / inn : 1 - (p - inn) / Math.max(0.1, cyc - inn); return [t, 72 + (rate <= 7 ? 7 : rate <= 10 ? 4.5 : 2.5) * (q - 0.5) * 2] as [number, number]; });
  const bell = (m: number) => Array.from({ length: 81 }, (_, i) => { const x = -4 + i / 10; return [x, Math.exp(-((x - m) ** 2) / 2)] as [number, number]; });
  return (
    <Frame id="worry-time" title="Slow breathing, and what it is worth" sub="Follow the circle for up to 5 minutes. Rate your tension before and after. Then look at the size of the effect in trials." src={['ax-breath', 'ax-sigh', 'ax-nice']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-medium">Tension now, 0 to 10</div>
          <div className="flex flex-wrap gap-1">{Array.from({ length: 11 }, (_, i) => <Chip key={i} on={b === i} onClick={() => { setB(i); setA(null); }}>{i}</Chip>)}</div>
          <svg viewBox="0 0 200 172" className="mx-auto mt-2 h-auto w-full max-w-[260px]" role="img" aria-label="Breathing circle"><title>Breathing circle</title>
            <circle cx={100} cy={86} r={78} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeDasharray="4 5" /><circle cx={100} cy={86} r={r} fill="hsl(190 65% 50% / .3)" stroke="hsl(190 65% 45%)" strokeWidth={2.5} />
            <text x={100} y={84} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">{c.t === 0 ? 'ready' : isIn ? 'in' : 'out'}</text><text x={100} y={102} textAnchor="middle" fontSize={11} fill="currentColor">{Math.floor(c.t / 60)}:{String(Math.floor(c.t % 60)).padStart(2, '0')}</text>
          </svg>
          <PlayBar c={c} label="Breathe" />
        </div>
        <div className="space-y-3">
          <Slider label="Breaths per minute" value={rate} min={4} max={14} onChange={setRate} hint="About 5 to 6 is the usual slow pace." />
          <Slider label="Share of the breath spent going out" value={out} min={40} max={75} step={5} unit="%" onChange={setOut} />
          <Plot x={[0, 30]} y={[60, 84]} xTicks={[0, 10, 20, 30]} yTicks={[60, 72, 84]} xLabel="seconds" yLabel="pulse" title="Pulse rising with each breath in and falling with each breath out" h={150}>{(sx, sy) => <path d={pathOf(wave, sx, sy)} fill="none" stroke={RED} strokeWidth={2.2} />}</Plot>
          <p className="text-xs text-muted-foreground">The pulse goes up a little on the way in and down on the way out. Slow breathing makes this swing larger. Drawn, not measured on you.</p>
        </div>
      </div>
      {b !== null && c.t > 0 && <div className="mt-3"><div className="mb-1 text-sm font-medium">And now?</div><div className="flex flex-wrap gap-1">{Array.from({ length: 11 }, (_, i) => <Chip key={i} on={a === i} onClick={() => setA(i)}>{i}</Chip>)}</div>{a !== null && <p className="mt-2 text-sm" aria-live="polite">{a < b ? `Down ${b - a}. Some of that is the breathing, some the pause, some the wish to feel better.` : a === b ? 'No change. That is a common result, and no failure.' : 'Up. Watching the breath makes some people more tense. Try it with your eyes open, or walk instead.'}</p>}</div>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Plot x={[-4, 4]} y={[0, 1.15]} title="Calm after breathwork and after a control, as two overlapping curves" h={150} pad={{ l: 8, r: 8, t: 10, b: 24 }}>{(sx, sy) => <><path d={`${pathOf(bell(0), sx, sy)}Z`} fill="hsl(215 15% 55% / .3)" stroke="hsl(215 15% 55%)" strokeWidth={1.5} /><path d={`${pathOf(bell(g), sx, sy)}Z`} fill="hsl(190 65% 45% / .25)" stroke="hsl(190 65% 45%)" strokeWidth={2} /><text x={sx(-3.9)} y={143} fontSize={11} fill="currentColor">less calm</text><text x={sx(3.9)} y={143} textAnchor="end" fontSize={11} fill="currentColor">calmer</text></>}</Plot>
        <Verdict tone="info" title="A small push in the right direction"><p>In pooled trials breathwork lowered anxiety by 0.32 standard deviations. The blue curve moves by that much against the gray control. {better} of 100 who practice do better than the average person who does not. Pure chance would give 50.</p><p className="mt-1">Good uses: before sleep, before a hard step on the ladder. Poor use: as the way out of every panic attack. See <Go id="panic">panic</Go>.</p></Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 3c. drug steps ───────────── */
const DRUGS: { v: Drug; l: string }[] = [{ v: 'escitalopram', l: 'Escitalopram' }, { v: 'sertraline', l: 'Sertraline' }, { v: 'duloxetine', l: 'Duloxetine' }, { v: 'buspirone', l: 'Buspirone' }];
function AnxDose() {
  const [d, setD] = useState<Drug>('escitalopram'); const [age, setAge] = useState<Age>('adult'); const [liver, setLiver] = useState(false); const [wk, setWk] = useState(4); const [well, setWell] = useState(9);
  const p = drugPlan(d, age, liver); const cap = p.doses.filter((x) => x.wk <= (well === 0 ? 99 : well)).length - 1; const now = doseAt(p, wk, cap); const top = Math.max(10, ...p.doses.map((x) => x.mg));
  const path = p.doses.slice(0, cap + 1); const end = path[path.length - 1].mg;
  const phase = wk < 2 ? { t: 'warn' as const, h: 'Weeks 0 and 1: side effects first', b: 'Nausea, jitters or poor sleep may come before any gain. Say so on day 1. Under 30: see or call within a week and ask about thoughts of suicide.' } : wk < 4 ? { t: 'info' as const, h: 'Weeks 2 and 3: too early to judge', b: 'First changes may be sleep and irritability. Do not switch yet.' } : wk < 12 ? { t: 'info' as const, h: `Week ${wk}: measure and step`, b: 'Repeat the GAD-7. Down less than half and the drug is tolerated: next dose. Improvement usually shows between weeks 3 and 6.' } : { t: 'ok' as const, h: `Week ${wk}: decide`, b: 'Well: stay on this dose for about 12 months. Not well on a full dose taken daily: change the drug or add CBT.' };
  return (
    <Frame id="anx-dose" title="Start, step, target, wait" sub="Choose the drug and the person. The stairs show an example schedule inside the label limits: start low, climb only while symptoms remain." src={['ax-escit', 'ax-sert', 'ax-dulox', 'ax-buspi', 'ax-nice']}>
      <div className="space-y-3">
        <Segmented label="Drug" value={d} onChange={setD} options={DRUGS} />
        <Segmented label="Age" value={age} onChange={setAge} options={[{ v: 'child', l: '7 to 17' }, { v: 'adult', l: '18 to 64' }, { v: 'older', l: '65 and over' }]} />
        <Toggle label="Mild liver disease" on={liver} onChange={setLiver} />
      </div>
      {!p.ok ? <div className="mt-3"><Verdict tone="stop" title={`${DRUGS.find((x) => x.v === d)?.l}: ${p.status}`}><Bullets items={p.notes} /></Verdict></div> : (
        <>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-sm"><span>For <b>{p.use}</b>: {p.status}</span><span>Maximum here <b>{p.max} mg a day</b></span></div>
          <Plot x={[0, 16]} y={[0, top * 1.18]} xTicks={[0, 2, 4, 6, 8, 12, 16]} yTicks={[...new Set(p.doses.map((x) => x.mg))]} xLabel="weeks" yLabel="mg a day" title={`Dose steps of ${d}`} h={215}>
            {(sx, sy) => (
              <>
                <rect x={sx(0)} width={sx(2) - sx(0)} y={sy(top * 1.18)} height={sy(0) - sy(top * 1.18)} fill="hsl(38 92% 50% / .14)" /><rect x={sx(3)} width={sx(6) - sx(3)} y={sy(top * 1.18)} height={sy(0) - sy(top * 1.18)} fill="hsl(150 60% 45% / .14)" />
                <text x={sx(1)} y={sy(top * 1.18) + 11} textAnchor="middle" fontSize={10.5} fill="currentColor">jitters</text><text x={sx(4.5)} y={sy(top * 1.18) + 11} textAnchor="middle" fontSize={10.5} fill="currentColor">first gain</text>
                {path.map((x, i) => { const to = path[i + 1]?.wk ?? 16; return <g key={x.wk}><rect x={sx(x.wk)} width={sx(to) - sx(x.wk)} y={sy(x.mg)} height={sy(0) - sy(x.mg)} fill={x.wk <= wk ? 'hsl(212 75% 52% / .55)' : 'hsl(212 75% 52% / .18)'} stroke={BLUE} strokeWidth={1.2} /></g>; })}
                <line x1={sx(wk)} x2={sx(wk)} y1={sy(0)} y2={sy(top * 1.02)} stroke="currentColor" strokeWidth={1.6} /><circle cx={sx(wk)} cy={sy(now)} r={4.5} fill="currentColor" />
                <line x1={sx(12)} x2={sx(12)} y1={sy(0)} y2={sy(top * 1.1)} stroke={GREEN} strokeDasharray="4 3" /><text x={sx(12) + 4} y={sy(top * 1.08)} fontSize={10.5} fill="currentColor">decide</text>
              </>
            )}
          </Plot>
          <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label="Look at week" value={wk} min={0} max={16} onChange={setWk} /><Slider label="Well since week (0 = still ill)" value={well} min={0} max={16} onChange={(v) => setWell(v)} hint="The climb stops when the person is well." /></div>
          <div className="mt-3 grid grid-cols-2 gap-2"><Stat label={`Dose in week ${wk}`} value={`${now} mg a day`} /><Stat label="Dose to stay on" value={`${end} mg a day`} /></div>
          <div className="mt-3 space-y-3"><Verdict tone={phase.t} title={phase.h}>{phase.b}</Verdict><Bullets items={p.notes} /></div>
        </>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Boxed warning for the three antidepressants: thoughts of suicide in children, teenagers and young adults. When the time comes to stop: <Go id="stopping-drugs">stopping drugs</Go>.</p>
    </Frame>
  );
}

/* ───────────── 4a. CAMS ───────────── */
type Arm = (typeof CAMS)[number]['id'];
function CamsArms() {
  const [arm, setArm] = useState<Arm>('cbt'); const [vs, setVs] = useState<Arm>('plac'); const [g, setG] = useState(50); const [shown, setShown] = useState(false); const [seed, setSeed] = useState(1); const [later, setLater] = useState(false);
  const A = CAMS.find((x) => x.id === arm) ?? CAMS[0], B = CAMS.find((x) => x.id === vs) ?? CAMS[3]; const lo = Math.round(Math.min(A.pct, B.pct)), hi = Math.round(Math.max(A.pct, B.pct)); const n = nnt(A.pct, B.pct); const kids = clinic(seed, 10, A.pct); const got = kids.filter(Boolean).length;
  const pick = (f: () => void) => { f(); setShown(false); setLater(false); };
  return (
    <Frame id="cams-arms" title="100 anxious children, 12 weeks" sub="CAMS: 488 children of 7 to 17 with separation, generalized or social anxiety. Guess first, then see how many were much or very much improved." src={['ax-cams', 'ax-camels6', 'ax-camels4']}>
      <div className="space-y-3"><Segmented label="Treatment" value={arm} onChange={(v) => pick(() => setArm(v))} options={CAMS.map((c) => ({ v: c.id, l: c.name }))} /><Segmented label="Compare with" value={vs} onChange={(v) => pick(() => setVs(v))} options={CAMS.map((c) => ({ v: c.id, l: c.name }))} /></div>
      {!shown ? <div className="mt-3 max-w-md space-y-3"><Slider label={`Your guess for ${A.name}`} value={g} min={0} max={100} unit=" in 100" onChange={setG} /><Button onClick={() => setShown(true)}>Show the result</Button></div> : (
        <div className="fade-in mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">{[A, B].map((x, i) => <div key={i}><div className="mb-1 text-sm font-semibold">{x.name}: {Math.round(x.pct)} in 100</div><Crowd title={`${x.name}: ${Math.round(x.pct)} of 100 improved`} groups={[{ count: Math.round(x.pct), label: 'improved', hue: x.hue }]} /></div>)}</div>
          <Verdict tone={Math.abs(g - A.pct) <= 7 ? 'ok' : 'info'} title={`You said ${g}, the trial found ${A.pct}`}>{n === null ? <p>Choose two different treatments to compare.</p> : <p>{A.pct > B.pct ? A.name : B.name} helped {hi - lo} more children in 100 than {A.pct > B.pct ? B.name : A.name}. Treat about {n} this way for one more to improve. {arm === 'both' || vs === 'both' ? 'Combined treatment beat each one alone.' : arm !== 'plac' && vs !== 'plac' ? 'CBT and sertraline were about equal.' : ''}</p>}</Verdict>
          <div className="rounded-xl border p-3"><div className="text-sm font-medium">Your own clinic: 10 children on {A.name}</div><div className="my-2 flex flex-wrap gap-2" aria-live="polite">{kids.map((k, i) => <span key={i} title={k ? 'improved' : 'not improved'} className={cn('flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold', k ? 'border-emerald-500 bg-emerald-500/20' : 'border-dashed opacity-60')}>{k ? '+' : '-'}</span>)}</div><p className="text-sm">{got} of 10 improved. The trial says {Math.round(A.pct / 10)}. Ten children cannot tell you which treatment is better.</p><Button className="mt-2" variant="outline" onClick={() => setSeed((s) => s + 1)}><Shuffle className="h-4 w-4" /> Another 10</Button></div>
          <Toggle label="Six years later" hint="all treatments together" on={later} onChange={setLater} />
          {later && <div className="fade-in"><Crowd title="47 of 100 free of anxiety disorders six years later" groups={[{ count: 47, label: 'free of the first anxiety disorders', hue: 150 }]} /><p className="mt-1 text-sm">Which treatment they had made no difference by then. Children who got well early did better (odds ratio 1.83), and still 48 in 100 of them relapsed at some point. Over four more yearly visits only 22 in 100 stayed well every time.</p></div>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 4b. rescue, push or support ───────────── */
const MORN: { s: string; o: Record<Reply, string> }[] = [
  { s: 'Monday, 7:40. "My tummy hurts. I cannot go."', o: { rescue: 'Stay home today, sweetheart.', support: 'Tummies hurt when we worry. I know you can go. Shoes on.', push: 'Stop this nonsense and get in the car!' } },
  { s: 'Bedtime. "Stay until I am asleep."', o: { rescue: 'I will lie here with you.', support: 'It is hard, and you can do it. I will look in once in 5 minutes.', push: 'You are too old for this. Door shut, lights out.' } },
  { s: 'The tenth time: "Are you sure you will come back?"', o: { rescue: 'Yes, I promise, I promise.', support: 'You know the answer. I trust you to handle the worry.', push: 'Ask once more and there is no TV.' } },
  { s: 'A birthday party. "I do not know anyone there."', o: { rescue: 'We will tell them you are sick.', support: 'New rooms are scary. Go for one hour, then I pick you up.', push: 'You are going. End of story.' } },
  { s: 'The waiter asks what the child wants. Silence.', o: { rescue: 'She will have the pasta.', support: 'Take your time. You can point and say one word.', push: 'Speak up! What is wrong with you?' } },
  { s: 'The school phones: the child wants to come home.', o: { rescue: 'I am on my way.', support: 'Five minutes with the counselor, then back to class. See you at 3.', push: 'Tell him that I am very angry.' } },
  { s: 'A sleepover at a cousin\'s house.', o: { rescue: 'Your cousin can come here instead.', support: 'You will miss us, and you will manage. We call at 8, once.', push: 'Everyone your age does this. Pack.' } },
  { s: 'Swim class. "What if I sink?"', o: { rescue: 'We can skip today.', support: 'I see you are afraid. Sit on the edge first, then the steps.', push: 'Just jump in.' } },
];
const REPL: Record<Reply, { l: string; hue: number }> = { rescue: { l: 'Rescue', hue: 38 }, support: { l: 'Support', hue: 150 }, push: { l: 'Push', hue: 350 } };
function Accommodate() {
  const [rs, setRs] = useState<Reply[]>([]); const start = 6.5; const ms = weeksOf(start, rs); const f = ms.length ? ms[ms.length - 1].fear : start; const k = rs.length; const done = k >= MORN.length; const M = MORN[Math.min(k, MORN.length - 1)];
  const order = (['rescue', 'push', 'support'] as Reply[]).map((_, i, a) => a[(i + k) % 3]); const last = rs[k - 1];
  const all = (r: Reply) => weeksOf(start, MORN.map(() => r)).map((m, i) => [i + 1, m.fear] as [number, number]);
  return (
    <Frame id="accommodate" title="Eight weeks of hard mornings" sub="One scene each week. Choose what the parent says. Watch two lines: distress that day, and the size of the fear itself. A teaching model built on the idea that SPACE tests." src={['ax-space', 'ax-accom']}>
      {!done ? <div className="rounded-xl border-2 border-dashed p-3"><div className="text-xs text-muted-foreground">Week {k + 1} of {MORN.length}</div><div className="font-medium">{M.s}</div><div className="mt-2 grid gap-2">{order.map((r) => <button key={r} type="button" onClick={() => setRs([...rs, r])} className="rounded-xl border p-2.5 text-left text-sm transition hover:border-primary hover:bg-primary/5">"{M.o[r]}"</button>)}</div></div>
        : <Verdict tone={f < 3 ? 'ok' : f > start ? 'stop' : 'warn'} title={`After 8 weeks the fear is ${round(f, 1)} of 10 (it was ${start})`}><p>{rs.filter((r) => r === 'support').length} times support, {rs.filter((r) => r === 'rescue').length} times rescue, {rs.filter((r) => r === 'push').length} times push.</p><p className="mt-1">{f < 3 ? 'Harder days at first, easier ones by the end. That is the trade.' : f > start ? 'Every rescue made that day easy and the next one harder.' : 'Mixed messages. Pick one scene and hold the same answer for 2 weeks.'}</p></Verdict>}
      {last && <p className="fade-in mt-2 text-sm" aria-live="polite"><b style={{ color: `hsl(${REPL[last].hue} 65% 42%)` }}>{REPL[last].l}.</b> {last === 'rescue' ? 'Calm within a minute. The brain notes: that was too dangerous for me.' : last === 'support' ? 'Tears, then it passed. The child did it, with help and no way out.' : 'A fight. The fear got no answer, and shame joined it.'}</p>}
      <div className="mt-3"><Trend h={210} x={[0, 8]} y={[0, 10]} xLabel="week" yLabel="0 to 10" title="Size of the fear and distress on the day over 8 weeks" xTicks={[0, 1, 2, 3, 4, 5, 6, 7, 8]} series={[...(done ? [{ name: 'always rescue', pts: [[0, start] as [number, number], ...all('rescue')], hue: 38, faint: true, dash: true }, { name: 'always support', pts: [[0, start] as [number, number], ...all('support')], hue: 150, faint: true, dash: true }] : []), { name: 'distress', pts: ms.map((m, i) => [i + 1, m.today] as [number, number]), hue: 212, line: false, dots: true }, { name: 'fear', pts: [[0, start] as [number, number], ...ms.map((m, i) => [i + 1, m.fear] as [number, number])], hue: 350, dots: true }]} /><Key items={[{ label: 'size of the fear', hue: 350 }, { label: 'distress that day (dots)', hue: 212 }, ...(done ? [{ label: 'rescue every week', hue: 38, dash: true }, { label: 'support every week', hue: 150, dash: true }] : [])]} /></div>
      <div className="mt-3 flex flex-wrap items-center gap-2">{rs.map((r, i) => <span key={i} className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: `hsl(${REPL[r].hue} 65% 50% / .2)` }}>{i + 1} {REPL[r].l}</span>)}<Button variant="outline" onClick={() => setRs([])}><RotateCcw className="h-4 w-4" /> Start over</Button></div>
      <p className="mt-2 text-xs text-muted-foreground">Try it twice: rescue every time, then support every time.</p>
    </Frame>
  );
}

/* ───────────── 4c. return to school ───────────── */
function SchoolReturn() {
  const [missed, setMissed] = useState(8); const [first, setFirst] = useState(2); const [add, setAdd] = useState(1); const [every, setEvery] = useState(2); const [no, setNo] = useState<number[]>([5]); const full = 6.5;
  const days = useMemo(() => returnDays({ first, add, every, full, refused: no }), [first, add, every, no]); const when = days.findIndex((d) => d.h >= full && !d.no); const hrs = days.reduce((a, d) => a + (d.no ? 0 : d.h), 0);
  const slow = when < 0 || when > 14, steep = first >= 5 && missed > 15; const cw = 62, ch = 52;
  return (
    <Frame id="school-return" title="Plan the way back to school" sub="Four weeks from tomorrow. Set the first day, the step and the pace. Tap a day to mark it refused and see the plan answer: the same step again the next day, never two steps back." src={['ax-refuse03', 'ax-refuse', 'ax-avoid']}>
      <Presets items={[{ l: 'Age 6, 3 days out', v: [3, 4, 1.5, 1] }, { l: 'Age 11, 3 weeks out', v: [15, 2, 1, 2] }, { l: 'Age 15, 3 months out', v: [60, 1, 0.5, 3] }]} onPick={([m, f, a, e]) => { setMissed(m); setFirst(f); setAdd(a); setEvery(e); setNo([]); }} />
      <div className="grid gap-3 sm:grid-cols-2"><Slider label="School days missed so far" value={missed} min={1} max={60} onChange={setMissed} /><Slider label="Hours on the first day" value={first} min={0.5} max={6.5} step={0.5} unit=" h" onChange={setFirst} /><Slider label="Add at each step" value={add} min={0.5} max={3} step={0.5} unit=" h" onChange={setAdd} /><Slider label="Good days before the next step" value={every} min={1} max={5} onChange={setEvery} /></div>
      <svg viewBox="0 0 350 252" className="mt-3 h-auto w-full max-w-xl" role="group" aria-label="Four weeks of school days">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => <text key={d} x={34 + i * cw + cw / 2} y={14} textAnchor="middle" fontSize={11} fill="currentColor">{d}</text>)}
        {days.map((d, i) => { const x = 34 + (i % 5) * cw, y = 20 + Math.floor(i / 5) * (ch + 4); const h = ((ch - 6) * d.h) / full; return (
          <g key={i} role="button" tabIndex={0} aria-label={`Day ${i + 1}: ${d.no ? 'refused' : `${d.h} hours`}`} className="cursor-pointer outline-none focus-visible:[&>rect:first-child]:stroke-2" onClick={() => setNo((v) => (v.includes(i) ? v.filter((q) => q !== i) : [...v, i]))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setNo((v) => (v.includes(i) ? v.filter((q) => q !== i) : [...v, i])); } }}>
            <rect x={x + 1.5} y={y} width={cw - 3} height={ch} rx={7} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.25} />
            {!d.no && <rect x={x + 4} y={y + ch - 3 - h} width={cw - 8} height={h} rx={5} fill={d.h >= full ? 'hsl(150 60% 42% / .55)' : 'hsl(325 65% 55% / .45)'} />}
            {d.no ? <g><path d={`M${x + 22},${y + 12} l18,18 m0,-18 l-18,18`} stroke={RED} strokeWidth={3} strokeLinecap="round" /><text x={x + cw / 2} y={y + 45} textAnchor="middle" fontSize={10.5} fill="currentColor">refused</text></g> : <text x={x + cw / 2} y={y + ch / 2 + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">{d.h} h</text>}
          </g>); })}
        {[1, 2, 3, 4].map((w) => <text key={w} x={2} y={20 + (w - 1) * (ch + 4) + ch / 2 + 4} fontSize={11} fill="currentColor">wk {w}</text>)}
      </svg>
      <div className="mt-2 grid grid-cols-3 gap-2"><Stat label="First full day" value={when < 0 ? 'later' : `day ${when + 1}`} tone={slow ? AMBER : GREEN} /><Stat label="School hours in 4 weeks" value={round(hrs)} /><Stat label="Of all hours" value={`${round((hrs / (20 * full)) * 100)}%`} /></div>
      <div className="mt-3"><Verdict tone={slow ? 'warn' : steep ? 'warn' : 'ok'} title={slow ? 'Too slow: over 3 weeks to a full day' : steep ? 'Steep after a long absence' : 'A brisk plan the child can do'}><p>{slow ? 'Each week out makes the return harder. Take larger steps or fewer days on each.' : steep ? 'After more than 3 weeks out, a full first day often fails. Begin with less, at the start of the morning.' : missed <= 5 ? 'With so few days missed, most children can go back to full days within a week.' : 'Early return with steps. Write it down with the school and give each person a copy.'}</p>{no.length > 2 && <p className="mt-1">{no.length} refused days: meet again with the school this week, and look for bullying, learning problems or low mood.</p>}</Verdict></div>
      <div className="mt-3"><Bullets items={['Morning first: arrive with everyone, leave early if needed. Never the other way round.', 'One named adult meets the child at the door. Goodbye in under a minute.', 'Home in school hours is dull: no games, no screens, no treats.', 'After every holiday and every illness: go on the first possible day.', missed > 20 ? 'More than 4 weeks out: get therapy going now, and check for depression.' : 'No sick note without a sickness.']} /></div>
      <p className="mt-2 text-xs text-muted-foreground">The step sizes are a planning aid. No trial has compared schedules.</p>
    </Frame>
  );
}

/* ───────────── 5a. sleep window ───────────── */
const NIGHT0 = 120, NIGHT1 = 960; // 8 pm to 10 am, in minutes from 6 pm
const clock = (m: number) => hhmm(m + 1080);
function SleepWindow() {
  const [seed, setSeed] = useState(1); const s = useMemo(() => sleeper(seed), [seed]); const [g, setG] = useState(70); const [stage, setStage] = useState<0 | 1 | 2>(0); const [w, setW] = useState(480); const [up, setUp] = useState(750);
  const [log, setLog] = useState<{ w: number; got: number; eff: number; move: Move | null; right: Move }[]>([]);
  const tst = mean(s.nights.map(asleep)), tib = mean(s.nights.map(inBed)), eff = efficiency(tst, tib); const best = firstWindow(tst);
  const reset = (n: number) => { setSeed(n); setStage(0); setLog([]); setG(70); setW(480); setUp(750); };
  const week = (win: number, prev: typeof log) => { const k = prev.length + 1; const r = windowWeek(win, k, s, seed); return [...prev, { w: win, got: r.got, eff: r.eff, move: null, right: windowRule(r.eff, s.old) }]; };
  const begin = () => { setLog(week(w, [])); setStage(2); };
  const cur = log[log.length - 1]; const [ok, n] = [log.filter((x) => x.move === x.right).length, log.filter((x) => x.move).length];
  const move = (m: Move) => { if (!cur || cur.move) return; const marked = [...log.slice(0, -1), { ...cur, move: m }]; const nw = Math.min(570, Math.max(300, cur.w + (m === 'widen' ? 20 : m === 'cut' ? -20 : 0))); setLog(marked.length >= 6 ? marked : week(nw, marked)); };
  const bars = s.nights; const x = (m: number) => 34 + ((m - NIGHT0) / (NIGHT1 - NIGHT0)) * 318; const nowW = cur ? cur.w : w; const done = n >= 6; const lastDone = [...log].reverse().find((l) => l.move);
  return (
    <Frame id="sleep-window" title="Set the sleep window" sub="Read two weeks of diary, work out the efficiency, set the window, then steer six weeks by the rule. Generated sleepers; the rule is Spielman's." src={['ax-spiel', 'ax-aasm21', 'ax-trauer']}>
      <div className="mb-1 text-sm font-medium">{s.who}</div>
      <svg viewBox="0 0 360 232" className="h-auto w-full max-w-2xl" role="img" aria-label="Fourteen nights in bed, asleep and awake"><title>Fourteen nights in bed, asleep and awake</title>
        {[120, 240, 360, 480, 600, 720, 840, 960].map((m) => <g key={m}><line x1={x(m)} x2={x(m)} y1={18} y2={214} stroke="currentColor" strokeOpacity={0.13} />{m % 240 === 0 && <text x={x(m)} y={12} textAnchor={m === 960 ? 'end' : 'middle'} fontSize={10.5} fill="currentColor">{clock(m).replace(':00', '')}</text>}</g>)}
        {stage > 0 && <rect x={x(up - nowW)} width={x(up) - x(up - nowW)} y={17} height={198} fill="hsl(150 60% 45% / .18)" stroke={GREEN} strokeDasharray="4 3" />}
        {bars.map((b, i) => { const y = 21 + i * 13.8; const s1 = b.bed + b.sol, mid = s1 + asleep(b) * 0.55; return <g key={i}><text x={29} y={y + 8.5} textAnchor="end" fontSize={10} fill="currentColor">{i + 1}</text><rect x={x(b.bed)} width={x(b.out) - x(b.bed)} y={y} height={10} rx={3} fill="hsl(38 92% 50% / .45)" /><rect x={x(s1)} width={x(mid) - x(s1)} y={y} height={10} rx={2} fill={BLUE} /><rect x={x(mid + b.waso)} width={Math.max(0, x(b.out) - x(mid + b.waso))} y={y} height={10} rx={2} fill={BLUE} /></g>; })}
        <text x={34} y={228} fontSize={10.5} fill="currentColor">Blue: asleep. Yellow: awake in bed.{stage > 0 ? ' Green frame: window.' : ''}</text>
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-2"><Stat label="Average time in bed" value={hm(tib)} /><Stat label="Average time asleep" value={hm(tst)} /></div>
      {stage === 0 && <div className="mt-3 max-w-md space-y-3"><Slider label="Sleep efficiency: asleep divided by in bed" value={g} min={30} max={100} unit="%" onChange={setG} /><Button onClick={() => setStage(1)}>Check</Button></div>}
      {stage >= 1 && <div className="mt-3"><Verdict tone={Math.abs(g - eff) <= 3 ? 'ok' : 'info'} title={`Efficiency ${round(eff)}% (you said ${g}%)`}><p>{round(tst)} minutes asleep out of {round(tib)} in bed. {s.old ? 'At this age 80 to 85% is fair.' : '85% or more is usual in good sleepers.'} {hm(tib - tst)} of each night is spent awake in bed.</p></Verdict></div>}
      {stage === 1 && (
        <div className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2"><Slider label="Window, in minutes" value={w} min={240} max={600} step={15} onChange={setW} hint={hm(w)} /><Slider label="Fixed wake time, minutes after 6 am" value={up - 720} min={-60} max={120} step={15} onChange={(v) => setUp(v + 720)} hint={`up at ${clock(up)}, to bed at ${clock(up - w)}`} /></div>
          <Verdict tone={w < 300 ? 'stop' : Math.abs(w - best) <= 15 ? 'ok' : w <= best + 30 && w > best ? 'info' : 'warn'} title={w < 300 ? 'Under the 5-hour floor' : Math.abs(w - best) <= 15 ? 'That is the window' : w <= best + 30 && w > best ? 'A gentle version: average sleep plus 30 minutes' : w > best ? 'Too wide: the empty hours stay' : 'Tighter than the average sleep'}><p>{w < 300 ? 'No one starts below 5 hours. Sleepiness gets dangerous.' : `The first window is the average time asleep (${hm(tst)}), not under 5 hours: about ${hm(best)}.`}</p></Verdict>
          <Button disabled={w < 300} onClick={begin}>Start week 1</Button>
        </div>
      )}
      {stage === 2 && cur && (
        <div className="mt-3 space-y-3">
          <Plot x={[0.5, 6.5]} y={[60, 100]} xTicks={[1, 2, 3, 4, 5, 6]} yTicks={[60, 70, 80, 85, 90, 100]} xLabel="week" yLabel="efficiency, %" title="Sleep efficiency by week" h={185}>
            {(sx, sy) => <><rect x={sx(0.5)} width={sx(6.5) - sx(0.5)} y={sy(100)} height={sy(s.old ? 85 : 90) - sy(100)} fill="hsl(150 60% 45% / .16)" /><rect x={sx(0.5)} width={sx(6.5) - sx(0.5)} y={sy(s.old ? 80 : 85)} height={sy(60) - sy(s.old ? 80 : 85)} fill="hsl(350 72% 50% / .1)" /><text x={sx(6.45)} y={sy(98.5) + 5} textAnchor="end" fontSize={10.5} fill="currentColor">widen</text><text x={sx(6.45)} y={sy(s.old ? 82 : 87) + 3} textAnchor="end" fontSize={10.5} fill="currentColor">keep</text><text x={sx(6.45)} y={sy(70)} textAnchor="end" fontSize={10.5} fill="currentColor">cut</text>
              {log.length > 1 && <path d={pathOf(log.map((l, i) => [i + 1, Math.max(60, l.eff)] as [number, number]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2} />}{log.map((l, i) => <g key={i}><circle cx={sx(i + 1)} cy={sy(Math.max(60, l.eff))} r={5} fill={BLUE} /><text x={sx(i + 1)} y={sy(Math.max(60, l.eff)) + 17} textAnchor="middle" fontSize={10.5} fill="currentColor">{l.eff}</text></g>)}</>}
          </Plot>
          <div className="grid grid-cols-3 gap-2"><Stat label="Week" value={log.length} /><Stat label="Window" value={hm(cur.w)} /><Stat label="Asleep" value={hm(cur.got)} /></div>
          {!done && <div><div className="mb-1.5 text-sm font-medium">Efficiency {cur.eff}%{s.old ? ' in an older adult' : ''}. What now?</div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => move('widen')}>Widen by 20 min</Button><Button variant="outline" onClick={() => move('keep')}>Keep</Button><Button variant="outline" onClick={() => move('cut')}>Cut by 20 min</Button></div></div>}
          {lastDone && <Verdict tone={lastDone.move === lastDone.right ? 'ok' : 'warn'} title={lastDone.move === lastDone.right ? 'By the rule' : `The rule says ${lastDone.right}`}><p>{lastDone.eff}%: {lastDone.right === 'widen' ? `${s.old ? 85 : 90}% or more, so add 15 to 30 minutes.` : lastDone.right === 'keep' ? `between ${s.old ? '80 and 85' : '85 and 90'}%, so leave it another week.` : `under ${s.old ? 80 : 85}%, so take 15 to 30 minutes off, down to 5 hours.`}</p></Verdict>}
          {done && <Verdict tone="info" title={`Six weeks: ${ok} of 6 by the rule`}><p>From {round(eff)}% to {cur.eff}% efficiency. Asleep {hm(cur.got)}, against {hm(tst)} at the start. The night got solid first and longer later. In trials the gain is about 10 points of efficiency, 26 minutes less awake and 8 minutes more sleep.</p></Verdict>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2"><Next onClick={() => reset(seed + 1)}>Next sleeper</Next></div>
      <p className="mt-2 text-xs text-muted-foreground">Not for epilepsy, sleepwalking, untreated breathing problems in sleep, or people who drive or run heavy machines for a living.</p>
    </Frame>
  );
}

/* ───────────── 5b. two processes ───────────── */
const h12 = (h: number) => hhmm(h * 60);
function TwoProcess() {
  const D = { wake: 6.5, bed: 22.5, nap: 0, napAt: 16, caf: 0, cafAt: 15, light: false }; const [o, setO] = useState({ ...D, nap: 90, napAt: 17 }); const set = (p: Partial<typeof D>) => setO((v) => ({ ...v, ...p }));
  const y = useMemo(() => dayCurve(o), [o]), base = useMemo(() => dayCurve({ ...o, nap: 0, caf: 0, light: false }), [o]); const lag = Math.max(0, Math.round((y.onset - o.bed) * 60)); const x1 = Math.max(30, Math.ceil(y.onset + 0.5));
  const parts = [{ l: 'nap', v: y.onset - dayCurve({ ...o, nap: 0 }).onset, on: o.nap > 0 }, { l: 'caffeine', v: y.onset - dayCurve({ ...o, caf: 0 }).onset, on: o.caf > 0 }, { l: 'bright light at night', v: y.onset - dayCurve({ ...o, light: false }).onset, on: o.light }].filter((p) => p.on);
  const naps = y.pts.filter((p) => p.nap);
  return (
    <Frame id="two-process" title="Pressure and clock: when will sleep come?" sub="Red is sleep pressure, building since waking. The blue line is the clock's gate. Sleep starts when pressure passes the gate and the person is in bed. A drawn model with usual time constants, not a personal forecast." src={['ax-twop', 'ax-cafpk']}>
      <Presets items={[{ l: 'Plain day', v: D }, { l: 'Evening nap', v: { ...D, nap: 90, napAt: 17 } }, { l: 'Late energy drink', v: { ...D, caf: 200, cafAt: 18 } }, { l: 'Teen weekend', v: { ...D, wake: 11.5, bed: 23, light: true } }]} onPick={(v) => setO(v)} />
      <Plot x={[Math.min(6, o.wake), x1]} y={[0, 1]} yLabel="sleep pressure" title={`Sleep pressure through the day, asleep at ${h12(y.onset)}`} h={240} pad={{ l: 26, r: 10, t: 16, b: 26 }}>
        {(sx, sy) => (
          <>
            {[6, 10, 14, 18, 22, 26, 30, 34].filter((h) => h <= x1 && h >= Math.min(6, o.wake)).map((h) => <g key={h}><line x1={sx(h)} x2={sx(h)} y1={sy(1)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.12} /><text x={sx(h)} y={229} textAnchor={h >= x1 - 1 ? 'end' : 'middle'} fontSize={10.5} fill="currentColor" className="text-muted-foreground">{hhmm(h * 60).replace(':00', '')}</text></g>)}
            <rect x={sx(o.bed)} width={Math.max(0, sx(Math.min(x1, y.onset)) - sx(o.bed))} y={sy(1)} height={sy(0) - sy(1)} fill="hsl(38 92% 50% / .18)" />
            {naps.length > 0 && <rect x={sx(naps[0].h)} width={Math.max(2, sx(naps[naps.length - 1].h) - sx(naps[0].h))} y={sy(1)} height={sy(0) - sy(1)} fill="hsl(350 72% 50% / .1)" />}
            {naps.length > 0 && <text x={(sx(naps[0].h) + sx(naps[naps.length - 1].h)) / 2} y={sy(0.05)} textAnchor="middle" fontSize={10.5} fill="currentColor">nap</text>}
            <path d={pathOf(base.pts.map((p) => [p.h, p.s] as [number, number]), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 4" strokeWidth={1.5} />
            <path d={pathOf(y.pts.map((p) => [p.h, p.g] as [number, number]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} />
            {o.caf > 0 && <path d={pathOf(y.pts.map((p) => [p.h, p.felt] as [number, number]), sx, sy)} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="6 3" />}
            <path d={pathOf(y.pts.map((p) => [p.h, p.s] as [number, number]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.6} />
            <line x1={sx(o.bed)} x2={sx(o.bed)} y1={sy(1)} y2={sy(0)} stroke="currentColor" strokeWidth={1.2} /><text x={sx(o.bed) - 3} y={sy(0.95)} textAnchor="end" fontSize={11} fill="currentColor">in bed</text>
            <circle cx={sx(y.onset)} cy={sy(y.pts[y.pts.length - 1].felt)} r={5} fill={VIOLET} />
          </>
        )}
      </Plot>
      <Key items={[{ label: 'sleep pressure', hue: 350 }, { label: 'clock gate', hue: 212 }, ...(o.caf > 0 ? [{ label: 'pressure you feel, masked by caffeine', hue: 38, dash: true }] : [])]} />
      <p className="text-xs text-muted-foreground">Gray dashes: the same day with no nap, caffeine or late light.</p>
      <div className="mt-2 grid grid-cols-3 gap-2"><Stat label="Asleep at" value={h12(y.onset)} tone={lag > 45 ? RED : lag > 25 ? AMBER : GREEN} /><Stat label="Awake in bed" value={`${lag} min`} /><Stat label="Pressure at bedtime" value={`${round((y.pts.find((p) => p.h >= o.bed)?.s ?? 0) * 100)}%`} /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Wake time" value={o.wake} min={5} max={12} step={0.5} onChange={(v) => set({ wake: v, napAt: Math.max(o.napAt, v + 3), cafAt: Math.max(o.cafAt, v) })} hint={h12(o.wake)} /><Slider label="Into bed" value={o.bed} min={20} max={26} step={0.5} onChange={(v) => set({ bed: v })} hint={h12(o.bed)} />
        <Slider label="Nap" value={o.nap} min={0} max={150} step={10} unit=" min" onChange={(v) => set({ nap: v })} /><Slider label="Nap starts" value={o.napAt} min={Math.min(19, o.wake + 3)} max={20} step={0.5} onChange={(v) => set({ napAt: v })} hint={h12(o.napAt)} />
        <Slider label="Caffeine" value={o.caf} min={0} max={400} step={20} unit=" mg" onChange={(v) => set({ caf: v })} /><Slider label="Caffeine at" value={o.cafAt} min={o.wake} max={22} step={0.5} onChange={(v) => set({ cafAt: v })} hint={h12(o.cafAt)} />
        <Toggle label="Bright light and games until bed" on={o.light} onChange={(v) => set({ light: v })} />
      </div>
      <div className="mt-3"><Verdict tone={lag > 45 ? 'stop' : lag > 25 ? 'warn' : 'ok'} title={lag > 25 ? `${hm(lag)} awake in bed` : 'Asleep soon after lights out'}>
        {parts.map((p) => <p key={p.l}>Without the {p.l}: {Math.round(p.v * 60) <= 0 ? 'no change tonight' : `${Math.round(p.v * 60)} minutes earlier`}.</p>)}{o.wake > 8 && <p>Waking at {h12(o.wake)} starts the pressure late and pulls the clock later. A fixed wake time is the strongest lever.</p>}{o.bed < 22 && <p>Going to bed before the gate opens buys time awake, not sleep.</p>}{!parts.length && o.wake <= 8 && o.bed >= 22 && <p>High pressure and an open gate at the same time.</p>}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 5c. caffeine clock ───────────── */
function CaffeineClock() {
  const [ds, setDs] = useState<(Drink & { id: number; name: string })[]>([{ id: 1, name: 'Coffee, 12 oz', mg: 180, t: 7 }, { id: 2, name: 'Coffee, 12 oz', mg: 180, t: 13 }, { id: 3, name: 'Cola, 12 oz', mg: 50, t: 18 }]); const [half, setHalf] = useState(5); const [bed, setBed] = useState(23); const [sel, setSel] = useState(2);
  const at = caffeineAt(ds, bed, half), total = ds.reduce((a, d) => a + d.mg, 0); const s = ds.find((d) => d.id === sel) ?? ds[0]; const top = Math.max(200, Math.ceil(Math.max(...Array.from({ length: 121 }, (_, i) => caffeineAt(ds, 5 + i / 5, half))) / 100) * 100);
  const pts = (h: number) => Array.from({ length: 121 }, (_, i) => [5 + i / 5, caffeineAt(ds, 5 + i / 5, h)] as [number, number]);
  const add = (name: string, mg: number) => setDs((v) => { if (v.length >= 7) return v; const id = Math.max(0, ...v.map((d) => d.id)) + 1; setSel(id); return [...v, { id, name, mg, t: 15 }]; });
  // Just before bed nothing is absorbed yet, so look from 1 hour before.
  let lastCup: number | null = null; for (let t = bed - 1; t >= 5; t -= 0.25) if (caffeineAt([{ t, mg: 180 }], bed, half) <= 50) { lastCup = t; break; }
  const tone = at > 75 ? 'stop' : at > 50 ? 'warn' : 'ok';
  return (
    <Frame id="caffeine-clock" title="The caffeine still in you at bedtime" sub="Add drinks, move them through the day and change how fast the body clears them. The level is shown in milligrams still in the body." src={['ax-cafda', 'ax-cafpk', 'ax-cafpill', 'ax-cafpreg', 'ax-cafrct']}>
      <Presets label="Who:" items={[{ l: 'Usual, 5 h', v: 5 }, { l: 'On the birth control pill, 8 h', v: 8 }, { l: 'End of pregnancy, 10.5 h', v: 10.5 }, { l: 'Fast, 3 h', v: 3 }]} onPick={setHalf} />
      <Plot x={[5, 29]} y={[0, top]} yTicks={[0, 50, 100, 200, 300, 400, 600, 800].filter((v) => v <= top && !(top > 400 && v === 50))} yLabel="mg in the body" title={`Caffeine in the body, ${round(at)} mg at bedtime`} h={235} pad={{ l: 40, r: 10, t: 14, b: 26 }}>
        {(sx, sy) => (
          <>
            <rect x={sx(bed)} width={Math.max(0, sx(29) - sx(bed))} y={sy(top)} height={sy(0) - sy(top)} fill="hsl(230 60% 55% / .14)" /><rect x={sx(5)} width={sx(29) - sx(5)} y={sy(50)} height={sy(0) - sy(50)} fill="hsl(150 60% 45% / .16)" />
            {[6, 9, 12, 15, 18, 21, 24, 27].map((h) => <text key={h} x={sx(h)} y={225} textAnchor="middle" fontSize={10.5} fill="currentColor" className="text-muted-foreground">{hhmm(h * 60).replace(':00', '')}</text>)}
            {half !== 5 && <path d={pathOf(pts(5), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeDasharray="4 4" strokeWidth={1.5} />}
            <path d={pathOf(pts(half), sx, sy)} fill="none" stroke={AMBER} strokeWidth={2.6} />
            {ds.map((d) => <g key={d.id} className="cursor-pointer" onClick={() => setSel(d.id)}><rect x={sx(d.t) - 6} y={sy(0) - 13} width={12} height={12} rx={3} fill={d.id === s?.id ? RED : 'hsl(25 50% 38%)'} /><path d={`M${sx(d.t) + 6},${sy(0) - 10} q5,2.5 0,6`} fill="none" stroke={d.id === s?.id ? RED : 'hsl(25 50% 38%)'} strokeWidth={1.6} /></g>)}
            <line x1={sx(bed)} x2={sx(bed)} y1={sy(0)} y2={sy(top)} stroke="currentColor" /><circle cx={sx(bed)} cy={sy(Math.min(top, at))} r={5} fill={at > 75 ? RED : at > 50 ? AMBER : GREEN} /><text x={sx(bed) + (bed > 24 ? -6 : 7)} y={Math.max(24, sy(Math.min(top, at)) - 7)} textAnchor={bed > 24 ? 'end' : 'start'} fontSize={12} fontWeight={700} fill="currentColor">{round(at)} mg</text>
          </>
        )}
      </Plot>
      {half !== 5 && <p className="text-xs text-muted-foreground">Gray dashes: the same drinks at a half-life of 5 hours ({round(caffeineAt(ds, bed, 5))} mg at bedtime).</p>}
      <div className="mt-2 grid grid-cols-3 gap-2"><Stat label="At bedtime" value={`${round(at)} mg`} tone={at > 75 ? RED : at > 50 ? AMBER : GREEN} /><Stat label="Whole day" value={`${total} mg`} tone={total > 400 ? RED : undefined} /><Stat label="Last coffee by" value={lastCup === null ? 'none' : h12(lastCup)} /></div>
      <div className="mt-3"><div className="mb-1 text-sm font-medium">Your drinks (tap one to move it)</div><div className="flex flex-wrap gap-1.5">{ds.map((d) => <Chip key={d.id} on={d.id === s?.id} onClick={() => setSel(d.id)}>{d.name.split(',')[0]}, {h12(d.t)}</Chip>)}{!ds.length && <span className="text-sm text-muted-foreground">None. Add one below.</span>}</div></div>
      {s && <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label={`${s.name.split(',')[0]} at`} value={s.t} min={5} max={23} step={0.5} hint={h12(s.t)} onChange={(v) => setDs((x) => x.map((d) => (d.id === s.id ? { ...d, t: v } : d)))} /><Slider label="Milligrams in it" value={s.mg} min={0} max={400} step={10} unit=" mg" onChange={(v) => setDs((x) => x.map((d) => (d.id === s.id ? { ...d, mg: v } : d)))} /></div>}
      <div className="mt-3 flex flex-wrap gap-1.5">{DRINKS.map((d) => <button key={d.id} type="button" disabled={ds.length >= 7} onClick={() => add(d.name, d.mg)} className="rounded-full border px-2.5 py-1 text-xs font-medium hover:border-primary disabled:opacity-50">+ {d.name} ({d.mg} mg)</button>)}{s && <button type="button" onClick={() => setDs((x) => x.filter((d) => d.id !== s.id))} className="rounded-full border border-rose-500/50 px-2.5 py-1 text-xs font-medium">Remove {s.name.split(',')[0].toLowerCase()}, {h12(s.t)}</button>}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Half-life" value={half} min={1.5} max={12} step={0.5} unit=" h" onChange={setHalf} hint="1.5 to 9.5 hours between healthy adults" /><Slider label="Bedtime" value={bed} min={20} max={26} step={0.5} onChange={setBed} hint={h12(bed)} /></div>
      <div className="mt-3"><Verdict tone={tone} title={tone === 'ok' ? 'Little left at bedtime' : tone === 'warn' ? 'A gray zone' : 'Enough left to cost sleep'}><p>In a crossover trial 400 mg taken 12 hours before bed still disturbed sleep, which leaves about 75 mg at the usual half-life. 100 mg taken 4 hours before did not, which leaves about 57 mg. So under 50 mg is likely fine and over 75 mg is likely not.</p>{total > 400 && <p className="mt-1">{total} mg is over the 400 mg a day that most adults handle.</p>}{half >= 10 && <p className="mt-1">In pregnancy the usual advice is under 200 mg a day.</p>}</Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">Drink sizes are typical values inside the FDA ranges; brewed coffee runs from 113 to 247 mg in 12 oz. The 50 and 75 mg lines are worked out here from one trial in 23 young men.</p>
    </Frame>
  );
}

// Anxiety, panic, sleep and stress.
export const TOOLS_AX: Record<string, () => ReactElement> = {
  'anxiety-sorter': () => <AnxietySorter />,
  'gad-reader': () => <GadReader />,
  'body-or-worry': () => <BodyOrWorry />,
  'panic-cycle': () => <PanicCycle />,
  'fear-ladder': () => <FearLadder />,
  'anxiety-year': () => <AnxietyYear />,
  'anx-dose': () => <AnxDose />,
  'worry-time': () => <WorryTime />,
  'cams-arms': () => <CamsArms />,
  'accommodate': () => <Accommodate />,
  'school-return': () => <SchoolReturn />,
  'sleep-window': () => <SleepWindow />,
  'two-process': () => <TwoProcess />,
  'caffeine-clock': () => <CaffeineClock />,
};
