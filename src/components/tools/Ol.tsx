/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Cite } from '@/components/ui/Cite';
import { Trend, Key } from '@/components/care/Trend';
import { Crowd } from '@/components/care/Crowd';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  AS, CAP, CFS, CHECKS, CKM_NEXT, CONDS, FALLRX, GS, HAZ, HITS, KD, KIND, LINE, LOOPS, OWNER, PATHS, PUSH, RISK, RISK_N, WEEKS, aOf, autoReg, benefitAt, bodyShow, boneRule, boneRun, cfsOf, ckmPt, ckmStage, clamp, clash, failYear, fallRate, gOf, gainOf, halved, kfre, kidneyPt, layWeek, loop, minutes, pairsRight, pathAt, pathPt, r1, rankPt, rankReg, rankRight, registry, reserveRun, runReg, slopeRun, speedOf, stopPt, studyWeek, tasksFor, tugOf, walker, whose,
  type Act, type BoneDrug, type KDrug, type Owner, type Path, type Plan, type Push, type Sex, type Side,
} from '@/lib/clinical/ol';

// Several conditions at once and later life.
const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone, title }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong'; title?: string }) {
  return <button type="button" aria-pressed={on} disabled={disabled} title={title} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<V>({ items, onPick, label = 'Try:' }: { items: { l: string; v: V }[]; onPick: (v: V) => void; label?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
function useQuiz<V extends string>(first = 1) {
  const [seed, setSeed] = useState(first); const [guess, setGuess] = useState<V | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, guess, n, ok, answer: (g: V, right: V) => { if (guess) return; setGuess(g); setN((v) => v + 1); if (g === right) setOk((v) => v + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
function Guess<V extends string>({ q, options, right, ask }: { q: ReturnType<typeof useQuiz<V>>; options: { v: V; l: string }[]; right: V; ask: string }) {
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
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ───────────── 1a. the week of care ───────────── */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function WeekOfCare() {
  const [ids, setIds] = useState<string[]>(WEEKS[0].ids); const [job, setJob] = useState(WEEKS[0].job); const [cut, setCut] = useState<string[]>([]); const [sel, setSel] = useState('walk'); const [who, setWho] = useState(WEEKS[0].l);
  const child = CONDS.find((c) => c.id === ids[0])?.child ?? false; const all = useMemo(() => tasksFor(ids), [ids]);
  const kept = all.filter((t) => !cut.includes(t.id)); const slots = layWeek(kept, job); const h = minutes(kept) / 60, h0 = minutes(all) / 60; const gain = all.length ? Math.round((100 * gainOf(kept)) / Math.max(1, gainOf(all))) : 0;
  const lost = slots.filter((s) => s.clash).reduce((a, s) => a + s.e - s.s, 0); const study = child ? null : studyWeek(ids.length); const pick = all.find((t) => t.id === sel) ?? all[0]; const preset = WEEKS.find((w) => w.l === who);
  const toggle = (id: string) => { setWho(''); setCut([]); setIds((v) => { const c = CONDS.find((x) => x.id === id); const same = v.filter((x) => CONDS.find((y) => y.id === x)?.child === c?.child); return same.includes(id) ? same.filter((x) => x !== id) : [...same, id]; }); };
  const X = (d: number) => 30 + d * 46.5, Y = (t: number) => 18 + (Math.min(24, t) - 6) * 14;
  const good = gain >= 80 && h <= h0 * 0.62;
  return (
    <Frame id="week-of-care" title="One person, one week, every guideline" sub="Add conditions and watch the week fill. Then cut what helps least. Task times are rough teaching values, scaled to a published count." src={['ol-workload', 'ol-ng56', 'ol-russell']}>
      <Presets items={WEEKS.map((w) => ({ l: w.l, v: w }))} onPick={(w) => { setIds(w.ids); setJob(w.job); setCut([]); setWho(w.l); }} />
      {preset && <p className="mb-2 text-sm text-muted-foreground">{preset.who}</p>}
      <div className="mb-3 space-y-1.5">{[false, true].map((ch) => <div key={String(ch)} className="flex flex-wrap items-center gap-1"><span className="mr-1 text-xs text-muted-foreground">{ch ? 'Child' : 'Adult'}</span>{CONDS.filter((c) => !!c.child === ch).map((c) => <Chip key={c.id} on={ids.includes(c.id)} onClick={() => toggle(c.id)}>{c.n}</Chip>)}</div>)}</div>
      <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Hours of care a week" value={h.toFixed(1)} tone={h > 14 ? RED : h > 8 ? AMBER : GREEN} /><Stat label="Before cutting" value={h0.toFixed(1)} />
        <Stat label="Benefit kept" value={`${gain}%`} tone={gain >= 80 ? GREEN : gain >= 60 ? AMBER : RED} /><Stat label="Work or school hours lost" value={lost.toFixed(1)} tone={lost > 1 ? RED : undefined} />
      </div>
      <svg viewBox="0 0 360 276" className="h-auto w-full" role="img" aria-label={`A week of care: ${h.toFixed(1)} hours`}>
        <title>{`A week of care: ${h.toFixed(1)} hours`}</title>
        <g fontSize={10} className="text-muted-foreground">
          {DAYS.map((d, i) => <text key={d} x={X(i) + 21} y={12} textAnchor="middle" fill="currentColor">{d}</text>)}
          {[6, 9, 12, 15, 18, 21, 24].map((t) => <g key={t}><text x={26} y={Y(t) + 3} textAnchor="end" fill="currentColor">{t}</text><line x1={29} x2={355} y1={Y(t)} y2={Y(t)} stroke="currentColor" strokeOpacity={0.15} /></g>)}
          {DAYS.map((d, i) => <rect key={d} x={X(i)} y={18} width={43} height={252} rx={4} fill="currentColor" fillOpacity={0.05} />)}
          {job && [0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={X(i)} y={Y(9)} width={43} height={Y(17) - Y(9)} rx={3} fill="currentColor" fillOpacity={0.16} /><text x={X(i) + 21} y={Y(11)} textAnchor="middle" fill="currentColor">work</text></g>)}
        </g>
        {slots.map((s) => <rect key={`${s.t.id}-${s.d}`} x={X(s.d) + 2} y={Y(s.s)} width={39} height={Math.max(2.4, Y(s.e) - Y(s.s) - 0.6)} rx={1.5} fill={`hsl(${KIND[s.t.kind].hue} 68% 52%)`} stroke={s.clash ? RED : pick?.id === s.t.id ? 'currentColor' : 'none'} strokeWidth={1.6} onClick={() => setSel(s.t.id)} className="cursor-pointer" />)}
      </svg>
      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">{Object.values(KIND).map((k) => <span key={k.n} className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: `hsl(${k.hue} 68% 52%)` }} />{k.n}</span>)}</div>
      <Toggle label={child ? 'The parent who does the work has a 9 to 5 job' : 'This person has a 9 to 5 job'} on={job} onChange={setJob} />
      <div className="mt-3 text-sm font-medium">Tap a task to cut it or bring it back</div>
      <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
        {all.map((t) => { const off = cut.includes(t.id); return (
          <button key={t.id} type="button" aria-pressed={!off} onClick={() => { setSel(t.id); setCut((v) => (off ? v.filter((x) => x !== t.id) : [...v, t.id])); }} className={cn('flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition hover:border-primary', off && 'opacity-50')}>
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: `hsl(${KIND[t.kind].hue} 68% 52%)` }} /><span className={cn('min-w-0 flex-1', off && 'line-through')}>{t.n}</span><span className="shrink-0 tabular-nums text-muted-foreground">{((t.min * t.days.length) / 60).toFixed(1)} h</span><span className="shrink-0 text-muted-foreground">{off ? 'cut' : 'kept'}</span>
          </button>); })}
      </div>
      <div className="mt-3 space-y-2">
        {pick && <div className="rounded-xl bg-muted/60 p-2.5 text-sm" aria-live="polite"><b>{pick.n}.</b> {pick.why} <span className="text-muted-foreground">Help: {['little', 'some', 'good', 'strong'][pick.gain]}.</span></div>}
        {!all.length ? <Verdict tone="info" title="Pick a condition to start" /> : <Verdict tone={good ? 'ok' : gain < 80 ? 'warn' : 'info'} title={good ? `${(h0 - h).toFixed(1)} hours a week given back` : gain < 80 ? 'You cut something that works' : 'There is more to give back'}>{good ? 'Most of the benefit stays. Ask the person what the free hours are for: that is the goal of the plan.' : gain < 80 ? 'Bring back the tasks marked good or strong, and cut the ones that change no decision.' : 'Look for checks and lists that change no decision, a third pill time and paper work.'}</Verdict>}
        {study && <p className="text-xs text-muted-foreground">Published count for {ids.length} conditions with every guideline followed: {study[0] === study[1] ? `about ${study[0].toFixed(0)}` : `${study[0].toFixed(0)} to ${study[1].toFixed(0)}`} hours a week.</p>}
        <Button variant="outline" onClick={() => setCut(all.filter((t) => t.gain === 0).map((t) => t.id))}>Cut everything with little help</Button>
      </div>
    </Frame>
  );
}

/* ───────────── 1b. clash finder ───────────── */
function wrap(s: string, n = 21) { const out: string[] = ['']; s.split(' ').forEach((w) => { if ((out[out.length - 1] + ' ' + w).trim().length > n) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); }); return out.slice(0, 3); }
function ClashFinder() {
  const q = useQuiz<Side>(1); const c = useMemo(() => clash(q.seed), [q.seed]); const pull = !q.guess ? 0 : c.win === 'a' ? -1 : c.win === 'b' ? 1 : 0; const kx = 180 + pull * 46;
  return (
    <Frame id="clash-finder" title="Two guidelines, one person" sub="Both rules are right on their own. Which one wins here?" src={['ol-beers', 'ol-kdigo', 'ol-ttb-statin', 'ol-ng56']}>
      <p className="mb-2 text-sm"><b>{c.who}</b> The question: {c.q}.</p>
      <svg viewBox="0 0 360 120" className="h-auto w-full" role="img" aria-label={`Tug of war between ${c.a[0]} and ${c.b[0]}`}>
        <title>{`Tug of war between ${c.a[0]} and ${c.b[0]}`}</title>
        {([['a', c.a, 4, 212], ['b', c.b, 216, 32]] as const).map(([k, t, x, hue]) => { const lose = q.guess && c.win !== k; return (
          <g key={k} opacity={lose ? 0.45 : 1}><rect x={x} y={6} width={140} height={62} rx={9} fill={`hsl(${hue} 70% 50% / .14)`} stroke={`hsl(${hue} 65% 50%)`} strokeWidth={q.guess && !lose ? 2.4 : 1} /><text x={x + 70} y={22} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{t[0]}</text>{wrap(t[1]).map((l, i) => <text key={i} x={x + 70} y={37 + i * 12.5} textAnchor="middle" fontSize={11} fill="currentColor">{l}</text>)}</g>); })}
        <g stroke="currentColor" className="text-muted-foreground"><line x1={74} y1={68} x2={74} y2={92} strokeOpacity={0.6} /><line x1={286} y1={68} x2={286} y2={92} strokeOpacity={0.6} /><line x1={74} y1={92} x2={286} y2={92} strokeWidth={3} strokeOpacity={0.6} /><line x1={180} y1={80} x2={180} y2={106} strokeDasharray="2 3" /></g>
        <circle cx={kx} cy={92} r={8} fill={pull ? GREEN : 'hsl(262 60% 55%)'} /><text x={kx} y={114} textAnchor="middle" fontSize={10} fill="currentColor">{pull ? 'wins here' : 'the person'}</text>
      </svg>
      <div className="mt-2"><Guess q={q} ask="Which way for this person?" right={c.win} options={[{ v: 'a', l: c.a[1] }, { v: 'b', l: c.b[1] }, { v: 'c', l: c.c }]} /></div>
      {q.guess && <div className="mt-3"><Verdict tone={q.guess === c.win ? 'ok' : 'warn'} title={c.win === 'a' ? c.a[1] : c.b[1]}>{c.why} <Cite ids={[c.src]} /></Verdict></div>}
      <div className="mt-3"><Next onClick={q.next}>Next clash</Next></div>
    </Frame>
  );
}

/* ───────────── 1c. rank by benefit ───────────── */
const RH = [212, 32, 150, 285, 350];
function PriorityRank() {
  const [seed, setSeed] = useState(1); const p = useMemo(() => rankPt(seed), [seed]); const [order, setOrder] = useState<string[]>([]); const [yr, setYr] = useState(p.years); const [score, setScore] = useState({ ok: 0, n: 0 });
  const right = rankRight(p); const done = order.length === p.list.length; const res = pairsRight(order, right);
  const load = (s: number) => { setSeed(s); setOrder([]); setYr(rankPt(s).years); };
  const tap = (id: string) => { if (order.includes(id)) return; const o = [...order, id]; setOrder(o); if (o.length === p.list.length) { const r = pairsRight(o, right); setScore((v) => ({ ok: v.ok + r.ok, n: v.n + r.n })); } };
  const small = p.list.filter((x) => x.id !== 'fall'); const top = Math.max(4, ...small.map((x) => benefitAt(x.rate, 12)));
  return (
    <Frame id="priority-rank" title="What helps this person most?" sub="Tap the five treatments in order of events avoided per 100 people like this one. Then see the lines." src={['ol-dapackd', 'ol-flow', 'ol-fidelio', 'ol-fit', 'ol-ttb-statin', 'ol-ttb-bp', 'ol-ttb-bone', 'ol-exercise']}>
      <p className="text-sm"><b>{p.who}</b> Likely years ahead: about {p.years}.</p>
      <p className="mb-2 text-sm">Goal: <b>{p.goal}.</b></p>
      <div className="grid gap-1.5">
        {p.list.map((x) => { const k = order.indexOf(x.id); return (
          <button key={x.id} type="button" onClick={() => tap(x.id)} aria-pressed={k >= 0} className={cn('flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-sm transition hover:border-primary', k >= 0 && 'bg-muted')}>
            <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold', k >= 0 && 'border-primary bg-primary/15')}>{k >= 0 ? k + 1 : ''}</span><span className="min-w-0 flex-1"><span className="font-medium">{x.n}</span> <span className="text-xs text-muted-foreground">prevents {x.what}</span></span>
            {done && <span className={cn('shrink-0 text-xs font-semibold', right.indexOf(x.id) === k ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300')}>{right.indexOf(x.id) + 1}{x.goal.includes(p.goalId) ? ' ★' : ''}</span>}
          </button>); })}
      </div>
      {!done ? <p className="mt-2 text-xs text-muted-foreground">{order.length ? <button type="button" className="underline" onClick={() => setOrder([])}>Clear the order</button> : 'Tap the first one.'}</p> : (
        <div className="mt-3 space-y-3">
          <Trend h={200} x={[0, 12]} y={[0, top]} xLabel="Years of treatment" yLabel="Events avoided per 100 people" title="Benefit over time" now={yr} series={small.map((x, i) => ({ name: x.n, hue: RH[i % 5], pts: [[0, 0], [12, benefitAt(x.rate, 12)]] as [number, number][] }))} />
          <Key items={small.map((x, i) => ({ label: `${x.n}: ${r1(benefitAt(x.rate, yr))}`, hue: RH[i % 5] }))} />
          <Slider label="Years this person is likely to have" value={yr} min={0} max={12} step={1} unit=" years" onChange={setYr} hint="Straight lines through one trial result each: a simplification that gets weaker after the trial years." />
          {p.list.some((x) => x.id === 'fall') && <p className="text-sm">Balance exercise is off this scale: about {Math.round(benefitAt(19.5, yr))} falls avoided per 100 people in {yr} {yr === 1 ? 'year' : 'years'}. Falls are counted, not people, and most do not break a bone.</p>}
          <Verdict tone={res.ok >= res.n * 0.8 ? 'ok' : 'warn'} title={`${res.ok} of ${res.n} pairs in the right order`}>★ marks what also serves the goal. Start with the highest line that does. Add the next one only when the first is settled.</Verdict>
          <ul className="space-y-0.5 text-xs text-muted-foreground">{p.list.map((x) => <li key={x.id}>{x.n}. {x.from}.</li>)}</ul>
        </div>)}
      <div className="mt-3 flex flex-wrap items-center gap-3"><Next onClick={() => load(seed + 1)} /><span className="text-xs text-muted-foreground" aria-live="polite">{score.n ? `${Math.round((100 * score.ok) / score.n)}% of pairs right so far` : 'No list finished yet'}</span></div>
    </Frame>
  );
}

/* ───────────── 2a. twenty years of eGFR ───────────── */
const KP: { l: string; e: number; loss: number; plan: Plan; who: string; teen?: boolean }[] = [
  { l: 'Dwayne, 54', e: 65, loss: 4, plan: { ras: 0, sglt: 1 }, who: 'Type 2 diabetes, UACR 340 mg/g.' },
  { l: 'Late start', e: 65, loss: 4, plan: { ras: 8, sglt: 9 }, who: 'The same man, treated 8 years later.' },
  { l: 'Fast loss', e: 48, loss: 6, plan: {}, who: 'UACR over 2,000 mg/g, nothing started.' },
  { l: 'Noor, 14', e: 49, loss: 2, plan: { ras: 0 }, who: 'One scarred kidney since birth. Trials of the three newer drugs were done in adults.', teen: true },
];
function KidneySlope() {
  const [k, setK] = useState(0); const [e, setE] = useState(65); const [loss, setLoss] = useState(4); const [plan, setPlan] = useState<Plan>(KP[0].plan); const c = useClock({ rate: 2.2, max: 20 });
  const teen = !!KP[k].teen; const run = useMemo(() => slopeRun(e, loss, plan), [e, loss, plan]); const none = useMemo(() => slopeRun(e, loss, {}), [e, loss]); const best = useMemo(() => slopeRun(e, loss, teen ? { ras: 0 } : { ras: 0, sglt: 0, glp: 0, fine: 0 }), [e, loss, teen]);
  const t = c.t > 0 ? c.t : 20; const cutTo = (p: [number, number][]) => p.filter((x) => x[0] <= t + 0.01); const f = failYear(run.pts), f0 = failYear(none.pts); const y = (v: number | null) => (v === null ? 'over 20' : v.toFixed(0));
  const dipAt = KD.map((d) => ({ d, s: plan[d.id] })).filter((x) => x.s !== undefined && !run.refused.includes(x.d.id));
  const load = (i: number) => { setK(i); setE(KP[i].e); setLoss(KP[i].loss); setPlan(KP[i].plan); c.reset(); };
  return (
    <Frame id="kidney-slope" title="Twenty years of kidney" sub="Choose the year each drug starts. Teaching model: each drug bends the slope by the size of its trial result; effects are multiplied." src={['ol-empa-slope', 'ol-renaal', 'ol-flow', 'ol-fidelio', 'ol-kdigo']}>
      <Presets items={KP.map((p, i) => ({ l: p.l, v: i }))} onPick={load} />
      <p className="mb-2 text-sm text-muted-foreground">{KP[k].who}</p>
      <Trend h={230} x={[0, 20]} y={[0, 110]} xLabel="Years" yLabel="eGFR" title="eGFR over 20 years with and without treatment" now={c.t > 0 && c.t < 20 ? c.t : undefined} marks={dipAt.slice(0, 4).map((x) => ({ t: x.s ?? 0, label: x.d.id === 'ras' ? 'ACE/ARB' : x.d.id === 'sglt' ? 'SGLT2' : x.d.id === 'glp' ? 'GLP-1' : 'finerenone', hue: x.d.hue }))}
        series={[{ name: 'failure', pts: [[0, 15], [20, 15]], hue: 20 }, { name: 'none', pts: none.pts, hue: 350, dash: true }, { name: 'all at year 0', pts: best.pts, hue: 150, dash: true }, { name: 'your plan', pts: cutTo(run.pts), hue: 212 }]} />
      <Key items={[{ label: 'your plan', hue: 212 }, { label: 'no treatment', hue: 350, dash: true }, { label: 'kidney failure: under 15', hue: 20 }, { label: teen ? 'ACE inhibitor from year 0' : 'all four from year 0', hue: 150, dash: true }]} />
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Years to failure, your plan" value={y(f)} tone={f === null ? GREEN : RED} /><Stat label="Without drugs" value={y(f0)} /><Stat label="Loss a year at the end" value={run.slope.toFixed(1)} /></div>
      <div className="mt-3"><PlayBar c={c} label="Play the years" /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="eGFR today" value={e} min={25} max={105} step={1} onChange={setE} /><Slider label="Loss a year without treatment" value={loss} min={1} max={8} step={0.5} onChange={setLoss} hint="About 1 is ageing. The more albumin, the faster." />
        {KD.map((d) => { const s = plan[d.id]; const off = teen && d.id !== 'ras'; return (
          <div key={d.id} className={cn('rounded-xl border p-2.5', off && 'opacity-50')}>
            <div className="mb-1 flex items-center justify-between gap-2 text-sm"><span className="inline-flex items-center gap-1.5 font-medium"><span className="h-2.5 w-2.5 rounded-full" style={{ background: `hsl(${d.hue} 65% 52%)` }} />{d.n}</span><button type="button" disabled={off} aria-pressed={s !== undefined} className="rounded-full border px-2 py-0.5 text-xs font-semibold" onClick={() => setPlan((p) => { const n = { ...p }; if (n[d.id as KDrug] === undefined) n[d.id as KDrug] = 0; else delete n[d.id as KDrug]; return n; })}>{s === undefined ? 'start' : 'remove'}</button></div>
            {s !== undefined ? <Slider label="From year" value={s} min={0} max={19} step={1} onChange={(v) => setPlan((p) => ({ ...p, [d.id]: v }))} /> : <p className="text-xs text-muted-foreground">{d.from}</p>}
          </div>); })}
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {run.refused.map((r) => { const d = KD.find((x) => x.id === r); return <Verdict key={r} tone="stop" title={`${d?.n}: too late to start`}>By that year eGFR is under {Math.max(15, d?.min ?? 0)}. Started in time, it is continued below that line.</Verdict>; })}
        <Verdict tone={f === null ? 'ok' : 'warn'} title={f === null ? 'No kidney failure within 20 years' : f0 !== null && f > f0 ? `${(f - f0).toFixed(0)} more years without dialysis` : `Kidney failure in year ${f.toFixed(0)}`}>
          {dipAt.length ? 'Look at the small step down when a drug starts: that is lower pressure inside the filter. The line after it is flatter, and the gain grows with every year.' : 'Start a drug and move it from year 0 to year 8. The same drug, much less kidney.'}
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 2b. the grid ───────────── */
const RC = [150, 50, 28, 350];
function CkdGrid() {
  const [mode, setMode] = useState<'a' | 'c'>('a'); const q = useQuiz<string>(1); const p = useMemo(() => kidneyPt(q.seed, mode === 'c'), [q.seed, mode]); const g = gOf(p.egfr), a = aOf(p.uacr); const right = `${g}-${a}`; const risk = RISK[g][a];
  const X = (i: number) => 74 + i * 94, Y = (i: number) => 44 + i * 31; const pick = (i: number, j: number) => q.answer(`${i}-${j}`, right);
  const gt = ['90 and up', '60 to 89', '45 to 59', '30 to 44', '15 to 29', 'under 15'], at = ['under 30', '30 to 300', 'over 300'];
  return (
    <Frame id="ckd-grid" title="Two numbers, one square" sub="Tap the square for this person: eGFR down, albumin across." src={['ol-kdigo-full', 'ol-heatmap', 'ol-ckdepi', 'ol-child-gfr']}>
      <Segmented value={mode} onChange={(v) => { setMode(v); q.next(); }} options={[{ v: 'a', l: 'Adult' }, { v: 'c', l: 'Child' }]} />
      <div className="my-3 rounded-xl bg-muted/60 p-3 text-sm"><b>{p.who}.</b> Creatinine {p.scr.toFixed(2)} mg/dL, urine albumin-to-creatinine {p.uacr} mg/g.<div className="mt-1">{p.child ? <>Bedside equation: 41.3 x {(p.cm / 100).toFixed(2)} / {p.scr.toFixed(2)} = <b>{p.egfr}</b></> : <>CKD-EPI 2021: eGFR <b>{p.egfr}</b> mL/min/1.73 m²</>}</div></div>
      <svg viewBox="0 0 360 236" className="h-auto w-full" role="group" aria-label="Grid of eGFR and albumin stages">
        <title>Grid of eGFR and albumin stages</title>
        <g fontSize={10.5} fill="currentColor">
          {AS.map((s, j) => <g key={s}><text x={X(j) + 45} y={18} textAnchor="middle" fontWeight={700}>{s}</text><text x={X(j) + 45} y={33} textAnchor="middle" className="fill-muted-foreground">{at[j]}</text></g>)}
          {GS.map((s, i) => <g key={s}><text x={4} y={Y(i) + 13} fontWeight={700}>{s}</text><text x={4} y={Y(i) + 25} className="fill-muted-foreground">{gt[i]}</text></g>)}
        </g>
        {GS.map((s, i) => AS.map((u, j) => { const on = q.guess === `${i}-${j}`, ok = !!q.guess && right === `${i}-${j}`; return (
          <g key={s + u} role="button" tabIndex={0} aria-label={`${s} ${u}`} className="cursor-pointer" onClick={() => pick(i, j)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i, j); } }}>
            <rect x={X(j)} y={Y(i)} width={90} height={28} rx={5} fill={`hsl(${RC[RISK[i][j]]} 75% 50%)`} fillOpacity={q.guess ? 0.55 : 0.22} stroke={ok ? GREEN : on ? RED : 'none'} strokeWidth={3} />
            {q.guess && <text x={X(j) + 45} y={Y(i) + 18} textAnchor="middle" fontSize={11} fontWeight={ok ? 700 : 400} fill="currentColor">{CHECKS[i][j]} a year</text>}
          </g>); }))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-muted-foreground">{RISK_N.map((n, i) => <span key={n} className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: `hsl(${RC[i]} 75% 50%)` }} />{n} risk</span>)}</div>
      {q.guess && <div className="mt-3"><Verdict tone={q.guess === right ? 'ok' : 'warn'} title={`${GS[g]} ${AS[a]}: ${RISK_N[risk]} risk, ${CHECKS[g][a]} ${CHECKS[g][a] === '1' ? 'check' : 'checks'} a year`}>{p.next}{p.child ? ' The number of checks comes from adults; a child is seen more often because of growth and blood pressure.' : ''}</Verdict></div>}
      <div className="mt-3 flex items-center gap-3"><Next onClick={q.next} /><span className="text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
    </Frame>
  );
}

/* ───────────── 2c. kidney failure risk ───────────── */
function Kfre() {
  const [age, setAge] = useState(62); const [sex, setSex] = useState<Sex>('m'); const [e, setE] = useState(32); const [lu, setLu] = useState(2.7); const [na, setNa] = useState(true);
  const u = Math.round(Math.pow(10, lu)); const r = kfre(age, sex, e, u, na); const f = (v: number) => (v < 0.1 ? 'under 0.1%' : v < 10 ? `${v.toFixed(1)}%` : `${Math.round(v)}%`);
  const line = useMemo(() => Array.from({ length: 51 }, (_, i) => { const x = 10 + i; const k = kfre(age, sex, x, u, na); return [x, k.y5, k.y2] as const; }), [age, sex, u, na]);
  const act = r.y2 >= 40 ? { tone: 'stop' as const, t: 'Prepare now', d: 'Over 40% in 2 years: plan access, home or center dialysis, and a transplant before dialysis if possible.' } : r.y2 >= 10 ? { tone: 'warn' as const, t: 'Kidney team', d: 'Over 10% in 2 years: nephrologist, nurse, dietitian, pharmacist and social worker together.' } : r.y5 >= 3 ? { tone: 'warn' as const, t: 'Refer to nephrology', d: '5-year risk at or over the 3 to 5% line.' } : { tone: 'ok' as const, t: 'Stay in primary care', d: 'Protect the kidney, check by the grid, and work the risk out again each year.' };
  return (
    <Frame id="kfre" title="Chance of kidney failure" sub="Four-variable equation for adults with G3 to G5. Not for children, not on a sick day." src={['ol-kfre', 'ol-kfre-corr', 'ol-kfre-eq', 'ol-kdigo']}>
      <Presets items={[{ l: 'Referral line', v: [70, 'f', 41, 2.45] }, { l: 'Young, much albumin', v: [38, 'm', 35, 3.3] }, { l: 'Old, no albumin', v: [84, 'f', 34, 1.1] }, { l: 'Close to dialysis', v: [57, 'm', 14, 3.4] }] as { l: string; v: [number, Sex, number, number] }[]} onPick={(v) => { setAge(v[0]); setSex(v[1]); setE(v[2]); setLu(v[3]); }} />
      <Plot h={230} x={[60, 10]} y={[0, 100]} xLabel="eGFR (falling to the right)" yLabel="Risk of kidney failure, %" xTicks={[60, 50, 40, 30, 20, 10]} yTicks={[0, 10, 20, 40, 60, 80, 100]} title="Risk of kidney failure against eGFR">
        {(sx, sy) => (<g>
          <line x1={sx(60)} x2={sx(10)} y1={sy(40)} y2={sy(40)} stroke={RED} strokeDasharray="4 3" /><text x={sx(59)} y={sy(40) - 4} fontSize={10} fill="currentColor">2-year 40%: prepare</text>
          <line x1={sx(60)} x2={sx(10)} y1={sy(10)} y2={sy(10)} stroke={AMBER} strokeDasharray="4 3" /><text x={sx(59)} y={sy(10) - 4} fontSize={10} fill="currentColor">2-year 10%: team</text>
          <path d={pathOf(line.map((p) => [p[0], p[1]]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} /><path d={pathOf(line.map((p) => [p[0], p[2]]), sx, sy)} fill="none" stroke="hsl(285 60% 55%)" strokeWidth={2.4} strokeDasharray="6 3" />
          <circle cx={sx(e)} cy={sy(r.y5)} r={5} fill={BLUE} /><circle cx={sx(e)} cy={sy(r.y2)} r={5} fill="hsl(285 60% 55%)" />
        </g>)}
      </Plot>
      <Key items={[{ label: 'within 5 years', hue: 212 }, { label: 'within 2 years', hue: 285, dash: true }]} />
      <div className="my-3 grid grid-cols-2 gap-2"><Stat label="Within 2 years" value={f(r.y2)} tone={r.y2 >= 10 ? RED : undefined} /><Stat label="Within 5 years" value={f(r.y5)} tone={r.y5 >= 3 ? AMBER : GREEN} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="eGFR" value={e} min={10} max={59} step={1} onChange={setE} /><Slider label={`Urine albumin: ${u} mg/g`} value={lu} min={0.7} max={3.7} step={0.05} onChange={setLu} hint="The slider moves in tenfold steps (log scale)." />
        <Slider label="Age" value={age} min={18} max={95} step={1} unit=" years" onChange={setAge} hint="Older age lowers the risk: more people die of something else first." />
        <Segmented label="Sex" value={sex} onChange={setSex} options={[{ v: 'f', l: 'Woman' }, { v: 'm', l: 'Man' }]} />
        <Segmented label="Lives in" value={na ? 'na' : 'x'} onChange={(v) => setNa(v === 'na')} options={[{ v: 'na', l: 'North America' }, { v: 'x', l: 'Elsewhere' }]} />
      </div>
      <div className="mt-3"><Crowd title={`Kidney failure within 5 years: ${Math.round(r.y5)} of 100`} groups={[{ count: Math.round(r.y2), label: 'within 2 years', hue: 285 }, { count: Math.round(r.y5) - Math.round(r.y2), label: 'in years 3 to 5', hue: 212 }]} /></div>
      <div className="mt-3"><Verdict tone={act.tone} title={act.t}>{act.d}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 2d. CKM stage ───────────── */
function CkmStageTool() {
  const q = useQuiz<string>(1); const p = useMemo(() => ckmPt(q.seed), [q.seed]); const r = ckmStage(p); const show = !!q.guess;
  const rows: [string, string][] = [['BMI', String(p.bmi)], ['Waist', `${p.waist} cm`], ['Blood pressure', `${p.sbp}/${p.dbp}`], ['Triglycerides', `${p.tg} mg/dL`], ['A1c', `${p.a1c}%`], ['eGFR', String(p.egfr)], ['UACR', `${p.uacr} mg/g`], ['Calcium score', p.cac === null ? 'not done' : String(p.cac)], ['PREVENT, 10 years', `${p.prevent}%`], ['Events', p.event || 'none']];
  const H = [150, 90, 50, 28, 350];
  return (
    <Frame id="ckm-stage" title="Which step of the stairs?" sub="A new person each time. The highest finding sets the CKM stage (2026 guideline, adults)." src={['ol-ckm', 'ol-ckm-top', 'ol-ckm-neph']}>
      <p className="mb-2 text-sm font-semibold">{p.who}</p>
      <dl className="mb-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-2 border-b border-dashed"><dt className="text-muted-foreground">{a}</dt><dd className="text-right font-medium tabular-nums">{b}</dd></div>)}</dl>
      <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label="Stairs of CKM stages 0 to 4">
        <title>Stairs of CKM stages 0 to 4</title>
        {['no risk', 'fat tissue', 'risk factors', 'silent disease', 'clinical'].map((l, i) => <g key={l}><rect x={6 + i * 70} y={118 - i * 18} width={68} height={26 + i * 18} rx={4} fill={`hsl(${H[i]} 70% 50%)`} fillOpacity={show && r.s === i ? 0.75 : 0.25} /><text x={40 + i * 70} y={131 - i * 18} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">Stage {i}</text><text x={40 + i * 70} y={142 - i * 18} textAnchor="middle" fontSize={10} fill="currentColor">{l}</text></g>)}
        {show && <g transform={`translate(${40 + r.s * 70} ${92 - r.s * 18})`} fill="hsl(var(--primary))"><circle cx={0} cy={0} r={6} /><rect x={-6} y={8} width={12} height={16} rx={5} /></g>}
        {show && r.s > 0 && r.s < 4 && <text x={34 + r.s * 70 - 40} y={96 - r.s * 18} fontSize={10} textAnchor="middle" fill="currentColor">step back</text>}
      </svg>
      <div className="mt-2"><Guess q={q} ask="Stage?" right={String(r.s)} options={[0, 1, 2, 3, 4].map((s) => ({ v: String(s), l: `Stage ${s}` }))} /></div>
      {show && <div className="mt-3"><Verdict tone={q.guess === String(r.s) ? 'ok' : 'warn'} title={`Stage ${r.s}. ${r.why}`}><b>{CKM_NEXT[r.s][0]}.</b> {CKM_NEXT[r.s][1]}</Verdict></div>}
      <div className="mt-3"><Next onClick={q.next} /></div>
    </Frame>
  );
}

/* ───────────── 3a. the loop ───────────── */
function TwoWay() {
  const [i, setI] = useState(0); const p = LOOPS[i]; const [st, setSt] = useState<Partial<Record<Push, number>>>({}); const c = useClock({ rate: 4, max: 52 }); const w = Math.floor(c.t);
  const run = useMemo(() => loop(p, st), [p, st]); const none = useMemo(() => loop(p, {}), [p]); const now = run[Math.min(52, w)]; const upTo = run.slice(0, w + 1);
  const load = (k: number) => { setI(k); setSt({}); c.reset(); }; const press = (id: Push) => setSt((s) => { const n = { ...s }; if (n[id] === undefined) n[id] = w; else delete n[id]; return n; });
  const bad = { mood: clamp(now.mood / 20, 0, 1), act: clamp((86 - now.act) / 60, 0, 1), body: clamp((now.body - p.b0 + 10) / 50, 0, 1) }; const col = (v: number) => `hsl(${Math.round(150 - v * 150)} 65% 48%)`; const show = (v: number) => bodyShow(p, v); const unit = p.body === 'A1c' ? '%' : ' of 10';
  const A = (id: string, x1: number, y1: number, x2: number, y2: number, v: number, l: string, lx: number, ly: number) => <g key={id}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col(v)} strokeWidth={1.5 + v * 6} strokeLinecap="round" /><circle cx={x2} cy={y2} r={4 + v * 3} fill={col(v)} /><text x={lx} y={ly} fontSize={10} textAnchor="middle" fill="currentColor">{l}</text></g>;
  const N = (x: number, y: number, l: string, val: string, v: number) => <g key={l}><circle cx={x} cy={y} r={34} fill={col(v)} fillOpacity={0.22} stroke={col(v)} strokeWidth={2} /><text x={x} y={y - 3} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{l}</text><text x={x} y={y + 12} textAnchor="middle" fontSize={11} fill="currentColor">{val}</text></g>;
  const end = run[52], e0 = none[52];
  return (
    <Frame id="two-way" title="The loop, for a year" sub="Teaching model. Run the weeks and push where you like: the push starts in the week you press it." src={['ol-mezuk', 'ol-katon', 'ol-rutledge', 'ol-distress']}>
      <Presets items={LOOPS.map((x, k) => ({ l: x.l, v: k }))} onPick={load} />
      <p className="mb-2 text-sm text-muted-foreground">{p.who}</p>
      <svg viewBox="0 0 360 180" className="h-auto w-full" role="img" aria-label="Mood, activity and body pull on each other">
        <title>Mood, activity and body pull on each other</title>
        {A('ma', 144, 58, 88, 108, bad.mood, 'less energy', 82, 76)}{A('ab', 100, 142, 258, 142, bad.act, 'less movement, missed doses', 180, 159)}{A('bm', 270, 106, 216, 58, bad.body, 'symptoms, worry', 288, 76)}
        {N(180, 38, 'Low mood', `${now.mood.toFixed(0)} of 27`, bad.mood)}{N(62, 138, 'Activity', `${now.act}%`, bad.act)}{N(298, 138, p.body === 'A1c' ? 'Glucose' : 'Pain', `${show(now.body)}${unit}`, bad.body)}
        <text x={6} y={14} fontSize={11} fontWeight={700} fill="currentColor">Week {w}</text>
      </svg>
      <Trend h={190} x={[0, 52]} y={[0, 27]} xLabel="Weeks" yLabel="Depression score, 0 to 27" title="Depression score over a year" band={{ lo: 0, hi: 5, label: 'under 5: remission' }} now={w} marks={[{ t: p.at, label: p.what, hue: 350 }, ...PUSH.filter((x) => st[x.id] !== undefined).map((x) => ({ t: st[x.id] ?? 0, label: x.id === 'talk' ? 'therapy' : x.id === 'pill' ? 'drug' : x.id === 'walk' ? 'group' : 'body', hue: 150 }))].slice(0, 5)} series={[{ name: 'no help', pts: none.map((x) => [x.w, x.mood]), hue: 350, dash: true, faint: true }, { name: 'you', pts: upTo.map((x) => [x.w, x.mood]), hue: 262 }]} />
      <Trend h={150} x={[0, 52]} y={p.body === 'A1c' ? [5, 10] : [0, 10]} xLabel="Weeks" yLabel={p.body === 'A1c' ? 'A1c, %' : 'Pain, 0 to 10'} title="Body measure over a year" now={w} series={[{ name: 'no help', pts: none.map((x) => [x.w, show(x.body)]), hue: 350, dash: true, faint: true }, { name: 'you', pts: upTo.map((x) => [x.w, show(x.body)]), hue: 32 }]} />
      <Key items={[{ label: 'mood', hue: 262 }, { label: p.body === 'A1c' ? 'A1c' : 'pain', hue: 32 }, { label: 'without help', hue: 350, dash: true }]} />
      <div className="mt-3 flex flex-wrap items-center gap-2"><PlayBar c={c} label="Run the weeks" /><Button variant="outline" onClick={() => c.setT(Math.min(52, w + 4))}>+4 weeks</Button></div>
      <div className="mt-3 grid gap-1.5 sm:grid-cols-2">{PUSH.map((x) => <button key={x.id} type="button" aria-pressed={st[x.id] !== undefined} onClick={() => press(x.id)} className={cn('rounded-xl border px-3 py-2 text-left text-sm transition hover:border-primary', st[x.id] !== undefined && 'border-primary bg-primary/10')}><span className="font-medium">{x.n}</span><span className="block text-xs text-muted-foreground">{st[x.id] !== undefined ? `since week ${st[x.id]}` : x.what}</span></button>)}</div>
      <div className="mt-3">{w >= 52 ? <Verdict tone={end.mood <= 7 ? 'ok' : 'warn'} title={`After a year: score ${end.mood.toFixed(0)}, ${p.body === 'A1c' ? 'A1c' : 'pain'} ${show(end.body)}${unit}`}>Without help: score {e0.mood.toFixed(0)}, {p.body === 'A1c' ? 'A1c' : 'pain'} {show(e0.body)}{unit}. Mood treatment moves the body line too, and body treatment alone moves the mood only a little. In the trial that treated both, A1c ended 0.6 points lower than with usual care.</Verdict> : <Verdict tone="info" title="Try this">Run to week 8. Push one thing. Then start again and push in week 20 instead: the same help, a harder climb.</Verdict>}</div>
    </Frame>
  );
}

/* ───────────── 3b. whose symptom ───────────── */
function Strip({ v, y, h, lo, hi, hue, label, unit, bars }: { v: number[]; y: number; h: number; lo: number; hi: number; hue: number; label: string; unit: string; bars?: boolean }) {
  const X = (i: number) => 14 + i * 24.5; const Y = (a: number) => y + h - ((clamp(a, lo, hi) - lo) / Math.max(1e-6, hi - lo)) * h; const c = `hsl(${hue} 65% 52%)`;
  return (
    <g>
      <text x={6} y={y - 5} fontSize={10.5} fontWeight={600} fill="currentColor">{label}</text><text x={354} y={y - 5} fontSize={10.5} textAnchor="end" fill="currentColor">{v[0]} to {v[v.length - 1]} {unit}</text>
      <rect x={4} y={y} width={352} height={h} rx={4} fill="currentColor" fillOpacity={0.05} />
      {bars ? v.map((a, i) => <rect key={i} x={X(i) - 7} y={Y(a)} width={14} height={Math.max(1, y + h - Y(a))} fill={c} fillOpacity={0.75} />) : <><path d={v.map((a, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(a).toFixed(1)}`).join('')} fill="none" stroke={c} strokeWidth={2.2} />{v.map((a, i) => <circle key={i} cx={X(i)} cy={Y(a)} r={2.6} fill={c} />)}</>}
    </g>
  );
}
function WhoseSymptom() {
  const q = useQuiz<Owner>(1); const p = useMemo(() => whose(q.seed), [q.seed]); const mw = Math.min(...p.weight);
  return (
    <Frame id="whose-symptom" title="Whose fatigue is it?" sub="Two weeks of home data. The heart, the glucose, a drug, or the mood?" src={['ol-rutledge', 'ol-distress', 'ol-beers']}>
      <p className="mb-1 text-sm"><b>{p.who}.</b> “{p.say}”</p>
      <p className="mb-2 text-sm text-muted-foreground">When you ask what they enjoy: {p.mood}</p>
      <svg viewBox="0 0 360 226" className="h-auto w-full" role="img" aria-label="Two weeks of weight, glucose and steps">
        <title>Two weeks of weight, glucose and steps</title>
        <Strip v={p.weight} y={18} h={42} lo={mw - 1} hi={mw + 5} hue={212} label="Morning weight" unit="kg" /><Strip v={p.glucose} y={84} h={42} lo={80} hi={340} hue={32} label="Fasting glucose" unit="mg/dL" /><Strip v={p.steps} y={150} h={42} lo={0} hi={4600} hue={150} label="Steps a day" unit="" bars />
        {p.drug && <g><line x1={14 + p.drug.day * 24.5} x2={14 + p.drug.day * 24.5} y1={18} y2={194} stroke="hsl(285 60% 55%)" strokeDasharray="3 3" strokeWidth={1.6} /><text x={clamp(14 + p.drug.day * 24.5, 6, 200)} y={219} fontSize={10.5} fill="currentColor">new: {p.drug.n}</text></g>}
        <g fontSize={10} className="fill-muted-foreground">{[1, 4, 7, 10, 14].map((d) => <text key={d} x={14 + (d - 1) * 24.5} y={205} textAnchor="middle">{d === 1 ? 'day 1' : d}</text>)}</g>
      </svg>
      <div className="mt-2"><Guess q={q} ask="Most likely owner?" right={p.right} options={(Object.keys(OWNER) as Owner[]).map((k) => ({ v: k, l: OWNER[k].n }))} /></div>
      {q.guess && <div className="mt-3"><Verdict tone={q.guess === p.right ? 'ok' : 'warn'} title={OWNER[p.right].n}>{p.why} <b>Next:</b> {OWNER[p.right].next}</Verdict></div>}
      <div className="mt-3"><Next onClick={q.next} /></div>
    </Frame>
  );
}

/* ───────────── 3c. the list ───────────── */
const RWK = 12;
function Spark({ pts, base }: { pts: [number, number][]; base: number }) {
  const X = (w: number) => 4 + (w / RWK) * 82, Y = (v: number) => 26 - (v / 27) * 23;
  return <svg viewBox="0 0 92 30" className="h-8 w-24 shrink-0" aria-hidden><line x1={4} x2={88} y1={Y(base / 2)} y2={Y(base / 2)} stroke={GREEN} strokeDasharray="3 2" strokeWidth={1} /><path d={pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('')} fill="none" stroke="hsl(262 60% 58%)" strokeWidth={2} />{pts.map((p) => <circle key={p[0]} cx={X(p[0])} cy={Y(p[1])} r={2.4} fill="hsl(262 60% 58%)" />)}</svg>;
}
function CareManager() {
  const [seed, setSeed] = useState(1); const regs = useMemo(() => registry(seed), [seed]); const [calls, setCalls] = useState<number[][]>([]); const [pick, setPick] = useState<number[]>([]); const [say, setSay] = useState('');
  const st = useMemo(() => runReg(regs, calls), [regs, calls]); const w = calls.length + 1; const done = calls.length >= RWK; const mine = halved(regs, st);
  const rule = useMemo(() => halved(regs, autoReg(regs, RWK, 'rule')), [regs]); const loud = useMemo(() => halved(regs, autoReg(regs, RWK, 'loud')), [regs]); const missed = st.some((s) => s.missedFlag);
  const tap = (id: number) => { if (done) return; setPick((v) => (v.includes(id) ? v.filter((x) => x !== id) : v.length >= CAP ? [...v.slice(1), id] : [...v, id])); };
  const go = () => {
    if (done) return; const flagged = regs.filter((r, i) => st[i].flag && !pick.includes(r.id)); const order = rankReg(regs, st, w); const best = order.slice(0, CAP); const other = best.find((x) => !pick.includes(x)); const r = regs.find((x) => x.id === other); const s = r ? st[r.id] : null;
    setSay(flagged.length ? `${flagged[0].n} answered yes to the safety question and was not called. That call comes before all others, the same day.` : !r || !s ? 'You called the two who needed it most.' : `The list pointed to ${r.n}: last known score ${s.seen[s.seen.length - 1][1]}, ${w - s.last} ${w - s.last === 1 ? 'week' : 'weeks'} without contact.`);
    setCalls((v) => [...v, pick]); setPick([]);
  };
  const reset = (s: number) => { setSeed(s); setCalls([]); setPick([]); setSay(''); };
  return (
    <Frame id="care-manager" title="Eight people, two calls a week" sub="You know a score only from the last contact. A call shows the new score and changes the treatment if it has not halved. Teaching model." src={['ol-katon', 'md-canmat']}>
      <div className="mb-3 grid grid-cols-3 gap-2"><Stat label="Week" value={done ? 'end' : `${w} of ${RWK}`} /><Stat label="Known to be halved" value={`${regs.filter((r, i) => st[i].seen[st[i].seen.length - 1][1] <= r.phq0 / 2).length} of 8`} /><Stat label="Calls left" value={done ? 0 : CAP - pick.length} /></div>
      <ul className="space-y-1.5">
        {regs.map((r, i) => { const s = st[i]; const last = s.seen[s.seen.length - 1][1]; const on = pick.includes(r.id); return (
          <li key={r.id}><button type="button" aria-pressed={on} onClick={() => tap(r.id)} className={cn('flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-left text-sm transition hover:border-primary', on && 'border-primary bg-primary/10', s.flag && 'border-rose-500')}>
            <span className="min-w-0 flex-1"><span className="font-medium">{r.n}, {r.age}</span><span className="block text-xs text-muted-foreground">{r.body} · {s.last === 0 ? 'start score' : `called week ${s.last}`}</span>{s.flag && <span className="block text-xs font-semibold text-rose-600 dark:text-rose-300">Safety question: yes, today</span>}</span>
            <Spark pts={s.seen} base={r.phq0} /><span className="w-9 shrink-0 text-right font-bold tabular-nums" style={{ color: last <= r.phq0 / 2 ? GREEN : last >= 15 ? RED : undefined }}>{last}</span><span className="w-8 shrink-0 text-xs text-muted-foreground">{on ? 'call' : ''}</span>
          </button></li>); })}
      </ul>
      <p className="mt-1 text-xs text-muted-foreground">The dashed green line is half of the start score: the goal by 8 to 12 weeks.</p>
      <div className="mt-3 flex flex-wrap gap-2"><Button onClick={go} disabled={done || pick.length === 0}>Make {pick.length || 'the'} {pick.length === 1 ? 'call' : 'calls'}, next week</Button><Button variant="outline" onClick={() => reset(seed + 1)}><Shuffle className="h-4 w-4" /> New list</Button></div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {!done && say && <Verdict tone={say.includes('safety') ? 'stop' : say.startsWith('You called') ? 'ok' : 'info'} title={`Week ${w - 1}`}>{say}</Verdict>}
        {done && <Verdict tone={missed ? 'stop' : mine >= rule - 1 ? 'ok' : 'warn'} title={`${mine} of 8 have halved their score`}>By the list’s rule: {rule}. Calling the same two who always answer: {loud}. {missed ? 'A safety answer waited. In real life that is the one call that cannot wait.' : 'The rule: safety first, then those who are not improving, then those not reached for longest.'}</Verdict>}
      </div>
    </Frame>
  );
}

/* ───────────── 4a. reserve ───────────── */
function ReserveLab() {
  const [r, setR] = useState(48); const [hit, setHit] = useState(24); const [bed, setBed] = useState(5); const [pre, setPre] = useState(false); const [reh, setReh] = useState(false); const c = useClock({ rate: 9, max: 64 });
  const o = { hit, bed, prehab: pre, rehab: reh }; const me = useMemo(() => reserveRun({ r, hit, bed, prehab: pre, rehab: reh }), [r, hit, bed, pre, reh]); const fit = useMemo(() => reserveRun({ r: 92, hit, bed, prehab: false, rehab: false }), [hit, bed]); const w = c.t > 0 ? c.t - 12 : 52; const cutTo = (p: [number, number][]) => p.filter((x) => x[0] <= w); const lvl = cfsOf(r);
  const now = cutTo(me.pts); const v = now[now.length - 1]?.[1] ?? me.start; const top = 24 + (1 - v / 100) * 86;
  return (
    <Frame id="reserve-lab" title="The same illness, two people" sub="Function before and for a year after an illness. Teaching model; the shares below come from a cohort of older adults after a hospital stay." src={['ol-recover', 'ol-cfs', 'ol-exercise']}>
      <Presets items={[{ l: 'Fit at 80', v: [85, 24, 3] }, { l: 'Frail, influenza', v: [48, 24, 5] }, { l: 'Frail, bladder infection', v: [30, 14, 4] }, { l: 'Hip fracture', v: [55, 40, 6] }]} onPick={(x) => { setR(x[0]); setHit(x[1]); setBed(x[2]); setPre(false); setReh(false); c.reset(); }} />
      <Trend h={230} x={[-12, 52]} y={[0, 100]} xLabel="Weeks before and after the illness" yLabel="Function, 0 to 100" title="Function after an illness for a fit and a frail person" band={{ lo: LINE, hi: 100, label: 'independent' }} marks={[{ t: 0, label: 'illness', hue: 350 }]} now={c.t > 0 && c.t < 64 ? w : undefined} xTicks={[-12, 0, 12, 24, 36, 48]} series={[{ name: 'fit', pts: cutTo(fit.pts), hue: 150 }, { name: 'this person', pts: now, hue: 32 }]} />
      <Key items={[{ label: 'this person', hue: 32 }, { label: 'a fit person, same illness', hue: 150 }]} />
      <svg viewBox="0 0 360 128" className="mt-2 h-auto w-full" role="img" aria-label="Reserve as a tank of water">
        <title>Reserve as a tank of water</title>
        {([['This person', 40, top, 32], ['Fit person', 210, 24 + (1 - (cutTo(fit.pts).slice(-1)[0]?.[1] ?? 90) / 100) * 86, 150]] as const).map(([l, x, y, hue]) => <g key={l}><rect x={x} y={24} width={110} height={86} rx={8} fill="none" stroke="currentColor" strokeOpacity={0.5} /><rect x={x + 2} y={y} width={106} height={Math.max(1, 108 - y)} rx={5} fill={`hsl(${hue} 65% 52% / .6)`} /><line x1={x - 5} x2={x + 115} y1={24 + (1 - LINE / 100) * 86} y2={24 + (1 - LINE / 100) * 86} stroke={RED} strokeDasharray="4 3" /><text x={x + 55} y={16} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{l}</text></g>)}
        <text x={180} y={124} textAnchor="middle" fontSize={10} fill="currentColor">red line: below it, daily help is needed</text>
      </svg>
      <div className="mt-2"><PlayBar c={c} label="Play the year" /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Reserve before the illness" value={r} min={20} max={95} step={1} onChange={setR} hint={`About level ${lvl} on the frailty scale: ${CFS[lvl]}.`} />
        <Slider label="Days in bed" value={bed} min={0} max={14} step={1} unit=" days" onChange={setBed} />
        <Segmented label="Illness" value={String(hit)} onChange={(x) => setHit(Number(x))} options={HITS.map((h) => ({ v: String(h.v), l: h.l }))} />
        <div className="space-y-2"><Toggle label="Strength training for 10 weeks before" on={pre} onChange={setPre} /><Toggle label="Out of bed on day 1, rehab at home" on={reh} onChange={setReh} /></div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Lowest point" value={Math.round(me.low)} tone={me.low < LINE ? RED : undefined} /><Stat label="After a year" value={Math.round(me.end)} tone={me.end < LINE ? RED : GREEN} /><Stat label="Back to before" value={me.backWk === null ? 'not in a year' : `week ${me.backWk}`} /></div>
      <div className="mt-3"><Verdict tone={me.end < LINE ? 'stop' : me.backWk === null ? 'warn' : 'ok'} title={me.end < LINE ? 'Independence is lost' : me.backWk === null ? 'Independent, but lower than before' : 'Back on their feet'}>{o.prehab && o.rehab ? 'Reserve before and movement after: the drop is smaller and the climb faster. Both cost legs, not pills.' : bed >= 7 ? 'Take away days in bed: each one costs strength, most of all with little reserve.' : 'Turn on training and early movement and look at the end of the line.'}</Verdict></div>
      <div className="mt-3"><Crowd title="One year after leaving the hospital with a new loss of daily activities" groups={[{ count: 41, label: 'died', hue: 350 }, { count: 29, label: 'alive, not back', hue: 38 }, { count: 30, label: 'back at the old level', hue: 150 }]} /><p className="text-xs text-muted-foreground">Older adults followed for a year. Of those who left at their old level, 18 died, 15 lost ground and 67 kept it.</p></div>
    </Frame>
  );
}

/* ───────────── 4b. walk test ───────────── */
function WalkTest() {
  const [seed, setSeed] = useState(1); const [mode, setMode] = useState<'w' | 't'>('w'); const p = useMemo(() => walker(seed), [seed]); const c = useClock({ rate: 1, max: 60 }); const t = c.t; const total = mode === 'w' ? 4 / p.v : tugOf(p.v);
  const up = 1.2, turn = 0.65 / Math.max(0.3, p.v); const out = 3 / p.v; const tug = t < up ? 0 : t < up + out ? (t - up) * p.v : t < up + out + turn ? 3 : t < up + 2 * out + turn ? 3 - (t - up - out - turn) * p.v : 0;
  const m = mode === 'w' ? Math.min(4.7, t * p.v) : clamp(tug, 0, 3); const sit = mode === 't' && (t < 0.5 || t > up + 2 * out + turn + 0.4); const X = (d: number) => 46 + d * (mode === 'w' ? 58 : 82);
  const stopped = !c.running && t > 0; const off = t - total; const fine = Math.abs(off) <= 0.6; const v = speedOf(4, t); const load = (s: number, k = mode) => { setSeed(s); setMode(k); c.reset(); };
  const back = mode === 't' && t > up + out + turn / 2; const swing = m > 0 && c.running ? Math.sin(t * 9) * 5 : 3;
  return (
    <Frame id="walk-test" title="Time the walk" sub="Press start, watch, and stop the clock at the right moment." src={['ol-ng56', 'ol-gait', 'ol-tug', 'ol-steadi']}>
      <Segmented value={mode} onChange={(k) => load(seed, k)} options={[{ v: 'w', l: '4 meters' }, { v: 't', l: 'Timed Up and Go' }]} />
      <p className="my-2 text-sm"><b>{p.who}.</b> Usual pace{p.aid ? `, with the usual ${p.aid}` : ', no aid'}. {mode === 'w' ? 'Stop when the body crosses the 4-meter line.' : 'Stand up, 3 meters, turn, back, sit. Stop when seated.'}</p>
      <svg viewBox="0 0 360 126" className="h-auto w-full" role="img" aria-label="A walking course with a person and a stopwatch">
        <title>A walking course with a person and a stopwatch</title>
        <line x1={10} x2={350} y1={96} y2={96} stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />
        {(mode === 'w' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]).map((d) => { const edge = d === 0 || d === (mode === 'w' ? 4 : 3); return <g key={d}><line x1={X(d)} x2={X(d)} y1={edge ? 40 : 90} y2={102} stroke={edge ? BLUE : 'currentColor'} strokeOpacity={edge ? 1 : 0.5} strokeWidth={edge ? 2 : 1} /><text x={X(d)} y={116} textAnchor="middle" fontSize={11} fill="currentColor">{d} m</text></g>; })}
        {mode === 't' && <path d={`M${X(0) - 26},60 V96 M${X(0) - 26},80 H${X(0) - 6} V96`} fill="none" stroke="currentColor" strokeWidth={3} strokeOpacity={0.6} />}
        <g transform={`translate(${(X(m) - (mode === 't' && sit ? 14 : 0)).toFixed(1)} ${sit ? 6 : 0})`} stroke={AMBER} strokeWidth={5} strokeLinecap="round">
          <circle cx={0} cy={48} r={7} fill={AMBER} stroke="none" /><line x1={0} y1={58} x2={0} y2={74} /><line x1={0} y1={74} x2={sit ? 11 : swing} y2={sit ? 76 : 93} /><line x1={0} y1={74} x2={sit ? 11 : -swing} y2={sit ? 88 : 93} />
          {p.aid && !sit && <line x1={back ? -10 : 10} y1={68} x2={back ? -13 : 13} y2={94} stroke="currentColor" strokeWidth={2} strokeOpacity={0.7} />}
        </g>
        <text x={350} y={24} textAnchor="end" fontSize={20} fontWeight={700} fill="currentColor">{t.toFixed(1)} s</text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-2"><Button onClick={() => { if (c.running) c.setRunning(false); else { if (t > 0) c.setT(0); c.setRunning(true); } }}>{c.running ? 'Stop' : t > 0 ? 'Again' : 'Start'}</Button><Next onClick={() => load(seed + 1)}>Next person</Next></div>
      {stopped && <div className="mt-3 space-y-2">
        {t < total - 0.6 ? <Verdict tone="info" title="Stopped too early">{mode === 'w' ? `Only ${Math.min(4, m).toFixed(1)} meters were walked. Start again.` : 'The person was not back in the chair. Start again.'}</Verdict> : mode === 'w' ? <>
          <div className="grid grid-cols-3 gap-2"><Stat label="Your time" value={`${t.toFixed(1)} s`} /><Stat label="4 / time" value={`${v.toFixed(2)} m/s`} tone={v < 0.8 ? RED : GREEN} /><Stat label="True speed" value={`${p.v.toFixed(2)} m/s`} /></div>
          <Verdict tone={p.v < 0.8 ? 'warn' : 'ok'} title={p.v < 0.6 ? 'Well under 0.8 m/s: look for frailty now' : p.v < 0.8 ? 'Under 0.8 m/s: over 5 seconds' : p.v < 1 ? 'Over the line, not fast' : 'Fast walker'}>{p.v < 0.8 ? 'Check falls, leg strength, drugs, pressure on standing, weight. Offer strength and balance training and time the walk again in 3 months.' : 'Write it down: next year’s value tells you more than this one.'} {fine ? 'Your stopwatch was within 0.6 seconds.' : 'You stopped late: a slow finger makes a fit person look frail.'}</Verdict></> : <>
          <div className="grid grid-cols-2 gap-2"><Stat label="Your time" value={`${t.toFixed(1)} s`} /><Stat label="True time" value={`${total.toFixed(1)} s`} tone={total > 12 ? RED : GREEN} /></div>
          <Verdict tone={total > 12 ? 'warn' : 'ok'} title={total > 12 ? 'Over 12 seconds: raised risk of falling' : '12 seconds or less'}>{total > 12 ? 'Look at which part was slow. Out of the chair: legs. The turn: balance. The walk: pain, heart, lungs or brain.' : 'No sign of a mobility problem in this test. Ask the three falls questions all the same.'}</Verdict></>}
      </div>}
      <div className="mt-3"><Plot h={190} x={[0, 1]} y={[0, 100]} yLabel="Alive after 10 years, %" yTicks={[0, 25, 50, 75, 100]} title="Ten-year survival at age 75 by walking speed">
        {(sx, sy) => <g>{([['Men', 0.08, 19, 87, 212], ['Women', 0.55, 35, 91, 285]] as const).map(([l, x, a, b, h]) => <g key={l}><rect x={sx(x)} y={sy(a)} width={50} height={sy(0) - sy(a)} rx={3} fill={`hsl(${h} 60% 55%)`} fillOpacity={0.5} /><rect x={sx(x) + 60} y={sy(b)} width={50} height={sy(0) - sy(b)} rx={3} fill={`hsl(${h} 60% 55%)`} /><g fontSize={10.5} textAnchor="middle" fill="currentColor"><text x={sx(x) + 25} y={sy(a) - 4}>{a}</text><text x={sx(x) + 85} y={sy(b) - 4}>{b}</text><text x={sx(x) + 25} y={sy(0) + 12}>slowest</text><text x={sx(x) + 85} y={sy(0) + 12}>fastest</text><text x={sx(x) + 55} y={sy(0) + 27} fontWeight={700}>{l}, age 75</text></g></g>)}</g>}
      </Plot></div>
    </Frame>
  );
}

/* ───────────── 4c. the house ───────────── */
function FallHouse() {
  const [fix, setFix] = useState<string[]>([]); const [off, setOff] = useState<string[]>([]); const [ex, setEx] = useState(false); const [high, setHigh] = useState(true); const [sel, setSel] = useState('');
  const start = fallRate(high, 0, 0, false), now = fallRate(high, fix.length, off.length, ex); const h = HAZ.find((x) => x.id === sel); const tap = (id: string) => { setSel(id); setFix((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id])); }; const ink = 'currentColor';
  const parts: [string, number, boolean][] = [['Home', high ? 1 - 0.38 * (fix.length / HAZ.length) : 1, fix.length > 0], ['Drugs', 1 - 0.66 * (off.length / FALLRX.length), off.length > 0], ['Exercise', ex ? 0.77 : 1, ex]];
  return (
    <Frame id="fall-house" title="Six traps and three pills" sub="Tap what you would fix. Falls per 100 people like this one in a year. The effects are multiplied, which no trial has tested." src={['ol-home', 'ol-exercise', 'ol-psychotropic', 'ol-steadi']}>
      <Segmented value={high ? 'h' : 'l'} onChange={(v) => setHigh(v === 'h')} options={[{ v: 'h', l: 'Fell last year' }, { v: 'l', l: 'Never fell, walks well' }]} />
      <svg viewBox="0 0 360 232" className="mt-3 h-auto w-full" role="group" aria-label="A house on two floors with six hazards">
        <title>A house on two floors with six hazards</title>
        <g stroke={ink} strokeOpacity={0.55} fill="none" strokeWidth={2}>
          <path d="M8,34 L180,6 L352,34" /><rect x={16} y={34} width={328} height={186} fill="currentColor" fillOpacity={0.03} /><path d="M16,122 H158 M222,122 H344" /><path d="M214,34 V88 M276,34 V88 M276,122 V88" strokeOpacity={0.35} />
          <path d="M158,220 V208 H168 V194 H178 V180 H188 V166 H198 V152 H208 V138 H218 V122" strokeWidth={2.5} /><path d="M150,196 L206,112" strokeWidth={2} strokeOpacity={fix.includes('stairs') ? 1 : 0.35} /><path d="M172,220 L230,132" strokeWidth={2} strokeOpacity={fix.includes('stairs') ? 1 : 0} />
          <path d="M30,122 V96 H104 V122 M30,104 H50 M104,108 H30" /><path d="M292,122 V108 H338 V122" /><path d={fix.includes('bath') ? 'M294,84 H330' : ''} stroke={GREEN} strokeWidth={4} />
          <path d="M28,220 V188 H36 V204 H64 V188 H72 V220" /><path d="M246,220 V182 H334 V220 M246,190 H334" /><path d="M246,148 H300" />
        </g>
        <rect x={215} y={35} width={60} height={86} fill="currentColor" fillOpacity={fix.includes('dark') ? 0 : 0.4} />{fix.includes('dark') && <circle cx={245} cy={46} r={7} fill={AMBER} />}
        {!fix.includes('rug') && <path d="M84,218 q8,-7 16,0 t16,0 t16,0" fill="none" stroke="hsl(350 60% 52%)" strokeWidth={4} />}
        {!fix.includes('cord') && <path d="M272,217 q12,-9 22,0 t22,0 t22,0" fill="none" stroke={ink} strokeWidth={2.4} />}
        {!fix.includes('shelf') ? <g fill="hsl(212 50% 52%)"><rect x={250} y={138} width={12} height={9} /><rect x={282} y={138} width={12} height={9} /></g> : <g fill="hsl(212 50% 52%)"><rect x={252} y={172} width={12} height={9} /><rect x={272} y={172} width={12} height={9} /></g>}
        <g fontSize={10} className="fill-muted-foreground"><text x={24} y={50}>bedroom</text><text x={282} y={50}>bathroom</text><text x={24} y={138}>living room</text><text x={304} y={138}>kitchen</text></g>
        {HAZ.map((z, i) => { const on = fix.includes(z.id); return <g key={z.id} role="button" tabIndex={0} aria-pressed={on} aria-label={z.n} className="cursor-pointer" onClick={() => tap(z.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(z.id); } }}><circle cx={z.x} cy={z.y} r={15} fill="transparent" /><circle cx={z.x} cy={z.y} r={10} fill={on ? GREEN : RED} stroke="hsl(var(--background))" strokeWidth={2} /><text x={z.x} y={z.y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="hsl(var(--background))">{on ? '✓' : i + 1}</text></g>; })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-1.5">{HAZ.map((z, i) => <Chip key={z.id} on={fix.includes(z.id)} onClick={() => tap(z.id)}>{i + 1}. {z.n}</Chip>)}</div>
      {h && <p className="mt-2 rounded-xl bg-muted/60 p-2.5 text-sm" aria-live="polite"><b>{h.n}.</b> {h.fix}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div><div className="mb-1 text-sm font-medium">Taper and stop</div><div className="flex flex-wrap gap-1.5">{FALLRX.map((d) => <Chip key={d.id} on={off.includes(d.id)} onClick={() => setOff((v) => (v.includes(d.id) ? v.filter((x) => x !== d.id) : [...v, d.id]))}>{d.n}</Chip>)}</div></div>
        <Toggle label="Balance and strength class" hint="Two or more times a week, for months" on={ex} onChange={setEx} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2"><Stat label="Falls per 100 people a year" value={Math.round(now)} tone={now < start * 0.6 ? GREEN : now < start ? AMBER : RED} /><Stat label="Before" value={Math.round(start)} /></div>
      <svg viewBox="0 0 360 74" className="mt-2 h-auto w-full" role="img" aria-label="Share of falls that remains after each step"><title>Share of falls that remains after each step</title>{parts.map(([l, v, on], i) => <g key={l}><text x={62} y={17 + i * 23} textAnchor="end" fontSize={11} fill="currentColor">{l}</text><rect x={68} y={6 + i * 23} width={230} height={15} rx={4} fill="currentColor" fillOpacity={0.1} /><rect x={68} y={6 + i * 23} width={Math.max(2, 230 * v)} height={15} rx={4} fill={on ? GREEN : 'currentColor'} fillOpacity={on ? 0.8 : 0.3} /><text x={304} y={17 + i * 23} fontSize={11} fill="currentColor">{Math.round(v * 100)}%</text></g>)}</svg>
      <div className="mt-2">{!high && fix.length > 0 ? <Verdict tone="info" title="The house does not matter here yet">In people without raised risk, clearing the home changed nothing. Exercise is what helps this person.</Verdict> : <Verdict tone={now < start * 0.5 ? 'ok' : 'info'} title={`${Math.round(start - now)} falls fewer per 100 people a year`}>{off.length ? 'The drug effect is large but comes from one trial of 93 people, and many went back to their pills. Taper one at a time.' : 'Try each part alone. Then add the drugs: they are the part most often forgotten.'}</Verdict>}</div>
      <p className="mt-2 text-xs text-muted-foreground">How to taper: <Go id="stopping-drugs">stopping drugs</Go>.</p>
    </Frame>
  );
}

/* ───────────── 4d. bone ───────────── */
function BoneYears() {
  const [drug, setDrug] = useState<BoneDrug>('alen'); const [stop, setStop] = useState(5); const [prior, setPrior] = useState(true); const [t0, setT0] = useState(-2.7); const [who, setWho] = useState<'w' | 'a'>('w');
  const b = useMemo(() => boneRun({ drug, stop, prior, t0 }), [drug, stop, prior, t0]); const rule = boneRule({ drug, stop, prior, tNow: drug === 'none' ? t0 : b.atStop }); const [hip, aff] = who === 'w' ? [149, 2] : [91, 8]; const top = prior ? 45 : 18;
  return (
    <Frame id="bone-years" title="Ten years of bone" sub="Choose a drug and the year it stops. Teaching model, built on three trials; without an earlier fracture the starting risk is assumed." src={['ol-fit', 'ol-flex', 'ol-aff', 'ol-deno', 'ol-bhof', 'ol-alendronate']}>
      <Presets items={[{ l: 'Holiday at 5', v: ['alen', 5, false, -2.4] }, { l: 'High risk: go on', v: ['alen', 10, true, -2.9] }, { l: 'Denosumab stopped', v: ['deno', 5, true, -2.8] }, { l: 'Never treated', v: ['none', 10, true, -2.7] }] as { l: string; v: [BoneDrug, number, boolean, number] }[]} onPick={(v) => { setDrug(v[0]); setStop(v[1]); setPrior(v[2]); setT0(v[3]); }} />
      <Trend h={180} x={[0, 10]} y={[-4, -1]} xLabel="Years" yLabel="Hip T-score" title="T-score over ten years" band={{ lo: -2.5, hi: -1, label: 'above -2.5' }} marks={drug !== 'none' && stop < 10 ? [{ t: stop, label: 'stopped', hue: 350 }] : []} series={[{ name: 'T-score', pts: b.T, hue: 32 }]} />
      <Trend h={190} x={[0, 10]} y={[0, top]} xLabel="Years" yLabel="New spine fractures so far, per 100 women" title="Spine fractures over ten years" marks={drug !== 'none' && stop < 10 ? [{ t: stop, label: 'stopped', hue: 350 }] : []} series={[{ name: 'untreated', pts: b.U, hue: 350, dash: true }, { name: 'this plan', pts: b.C, hue: 212 }]} />
      <Key items={[{ label: `this plan: ${Math.round(b.cum)} in 100`, hue: 212 }, { label: `untreated: ${Math.round(b.un)} in 100`, hue: 350, dash: true }]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Drug" value={drug} onChange={setDrug} options={[{ v: 'none', l: 'None' }, { v: 'alen', l: 'Alendronate' }, { v: 'deno', l: 'Denosumab' }]} />
        <Slider label={stop >= 10 ? 'Taken for 10 years, no stop' : 'Stopped after'} value={stop} min={1} max={10} step={1} unit=" years" onChange={setStop} />
        <Slider label="Hip T-score at the start" value={t0} min={-3.5} max={-1.5} step={0.1} onChange={setT0} /><Toggle label="Already had a spine fracture" on={prior} onChange={setPrior} />
      </div>
      <div className="mt-3"><Verdict tone={rule.tone} title={rule.t}>{rule.d}</Verdict></div>
      <div className="mt-4 text-sm font-medium">The trade after 3 years of a bisphosphonate, per 10,000 women</div>
      <Segmented value={who} onChange={setWho} options={[{ v: 'w', l: 'White women' }, { v: 'a', l: 'Asian women' }]} />
      <svg viewBox="0 0 360 62" className="mt-2 h-auto w-full" role="img" aria-label={`${hip} hip fractures prevented, ${aff} atypical thigh fractures caused`}><title>{`${hip} hip fractures prevented, ${aff} atypical thigh fractures caused`}</title>
        <rect x={4} y={16} width={(hip / 150) * 300} height={14} rx={3} fill={GREEN} fillOpacity={0.8} /><text x={4} y={12} fontSize={11} fill="currentColor">hip fractures prevented: {hip}</text><rect x={4} y={46} width={Math.max(3, (aff / 150) * 300)} height={14} rx={3} fill={RED} /><text x={4} y={43} fontSize={11} fill="currentColor">atypical thigh fractures caused: {aff}</text></svg>
      <p className="mt-1 text-xs text-muted-foreground">Ancestry stands here for a difference seen in one California cohort, not for biology in one person. The rate of thigh fractures climbs with years of use and falls quickly after stopping.</p>
    </Frame>
  );
}

/* ───────────── 5a. three paths ───────────── */
const PK: Path[] = ['cancer', 'organ', 'frail'];
function ThreePaths() {
  const q = useQuiz<Path>(1); const p = useMemo(() => pathPt(q.seed), [q.seed]); const [t, setT] = useState(0.5); const at = q.guess ? t : 0; const ph = t < 0.5 ? 0 : t < 0.78 ? 1 : 2; const P = PATHS[p.right];
  const answer = (k: Path) => { if (!q.guess) { q.answer(k, p.right); setT(p.at); } };
  return (
    <Frame id="three-paths" title="Three ways that illness moves" sub="Which path is this person on? Then see where they stand and what to plan now. Schematic curves after two classic papers." src={['ol-murray', 'ol-lunney', 'ol-feudtner']}>
      <p className="mb-2 rounded-xl bg-muted/60 p-3 text-sm">{p.who}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {PK.map((k) => { const on = q.guess === k, ok = !!q.guess && k === p.right; const X = (v: number) => 12 + v * 184, Y = (v: number) => 92 - v * 0.78; return (
          <button key={k} type="button" aria-pressed={on} onClick={() => answer(k)} className={cn('rounded-xl border p-2 text-left transition hover:border-primary', ok && 'border-emerald-500 ring-2 ring-emerald-500', on && !ok && 'border-rose-500 ring-2 ring-rose-500')}>
            <div className="text-sm font-semibold">{PATHS[k].n}</div>{q.guess && <div className="text-xs text-muted-foreground">{PATHS[k].sub}</div>}
            <svg viewBox="0 0 208 108" className="h-auto w-full" aria-hidden><path d="M12,10 V92 H198" fill="none" stroke="currentColor" strokeOpacity={0.5} /><path d={Array.from({ length: 121 }, (_, i) => `${i ? 'L' : 'M'}${X(i / 120).toFixed(1)},${Y(pathAt(k, i / 120)).toFixed(1)}`).join('')} fill="none" stroke={`hsl(${PATHS[k].hue} 68% 52%)`} strokeWidth={3} strokeLinejoin="round" />{ok && <g><line x1={X(at)} x2={X(at)} y1={10} y2={92} stroke="currentColor" strokeDasharray="3 3" /><circle cx={X(at)} cy={Y(pathAt(k, at))} r={6} fill="hsl(var(--primary))" stroke="hsl(var(--background))" strokeWidth={2} /></g>}<text x={14} y={105} fontSize={12} fill="currentColor">time</text><text x={16} y={9} fontSize={12} fill="currentColor">function</text></svg>
          </button>); })}
      </div>
      <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</p>
      {q.guess && <div className="mt-2 space-y-3">
        <Verdict tone={q.guess === p.right ? 'ok' : 'warn'} title={P.n}>{p.why}</Verdict>
        <Slider label="Move along the path" value={Math.round(t * 100)} min={0} max={100} step={1} onChange={(v) => setT(v / 100)} hint="0 is the diagnosis, 100 the end. Nobody knows the real place on it: the shape is what helps." />
        <div className="grid gap-2 sm:grid-cols-3">{['Early', 'The turn', 'Late'].map((l, i) => <div key={l} className={cn('rounded-xl border p-2.5 text-sm', i === ph ? 'border-primary bg-primary/10' : 'opacity-60')}><div className="font-semibold">{l}</div>{P.plan[i]}</div>)}</div>
      </div>}
      <div className="mt-3"><Next onClick={q.next}>Next person</Next></div>
    </Frame>
  );
}

/* ───────────── 5b. the talk ───────────── */
interface Turn { they: string; o: [string, number, string][] }
const TALKS: { l: string; set: string; turns: Turn[]; end: string }[] = [
  { l: 'Cancer has grown', set: 'Sara, 59, with her husband, two days after a scan. Sit down, phone off, tissues in reach.', end: 'She wants the summer at the lake, no more hospital weeks, and her husband to decide if she cannot. Plan: palliative team this week, no third-line treatment for now, a surrogate form, a call on Friday.', turns: [
    { they: '"So, what did the scan show?"', o: [['"The lesions have progressed with new hepatic involvement."', -1, 'She looks at her husband: "Is that good?"'], ['"Before I tell you: what is your own sense of how things are going?"', 2, '"Not well. I am losing weight. I think it is back."'], ['"Let us talk about the next treatment."', -1, '"So it is bad. Why do you not say it?"']] },
    { they: '"I think it has grown."', o: [['"You are right. It has grown, also in the liver. I had hoped for better."', 2, 'She is silent. Tears come.'], ['"A little, but we have other options!"', -1, 'She grips the word "little". Later she will feel misled.'], ['"The response rate of the next drug is 9%."', -1, 'She hears nothing after the number.']] },
    { they: 'She cries and says nothing.', o: [['"Please try to stay positive."', -2, 'She stops crying and stops talking.'], ['Explain the next scan', -1, 'The words pass her by.'], ['Wait. Then: "This is so hard to hear."', 2, '"I promised my daughter I would be at her wedding in September."']] },
    { they: '"Will I be there in September?"', o: [['"I hope so. It may be months, it could be shorter. Can we plan for both?"', 2, '"If it is short, I do not want to spend it here."'], ['"Nobody can say."', -1, '"But you know more than I do."'], ['"You have about 5 months."', -1, 'She begins to count days.']] },
    { they: '"I do not want to spend it here."', o: [['"Do you want us to do everything?"', -1, '"Of course", says her husband. She looks away.'], ['"Tell me more. What would good days look like, and what would you not accept?"', 2, '"The lake. My own bed. No tubes."'], ['"Then we will stop treating you."', -2, '"So you give up on me?"']] },
    { they: '"The lake. My own bed."', o: [['"From what you say, I suggest care at home with the palliative team, and no more chemotherapy now. Does that fit?"', 2, '"Yes. That is what I wanted to say."'], ['"Here is a form with all the options. Tick what you like."', -1, 'She puts it in her bag, unread.'], ['"Let us decide at the next visit."', 0, 'The next visit may come too late.']] }] },
  { l: 'After the third crisis', set: 'Mr. Bell, 77, COPD on oxygen, home for ten days after a week on a breathing mask.', end: 'He would take the mask again for a few days, never a tube. His sister speaks for him. It is written in the chart and on the refrigerator.', turns: [
    { they: '"That was a close one, wasn’t it?"', o: [['"You did great! Let us check your inhaler."', -1, 'He nods and says no more.'], ['"It was. How was it for you?"', 2, '"I thought I would die in there. I was so scared."'], ['"You must come earlier next time."', -2, '"I called as soon as I could."']] },
    { they: '"I was so scared."', o: [['"That sounds terrifying. What scared you most?"', 2, '"Not getting air. And nobody asking me what I want."'], ['"There is no need to be scared."', -1, '"Easy for you to say."'], ['"I can give you a pill for that."', 0, '"It is not about a pill."']] },
    { they: '"Nobody asked me what I want."', o: [['"The hospital had to act fast."', -1, 'True, and it closes the subject.'], ['"I will send you a leaflet."', -1, 'It joins the others.'], ['"I am asking now. If it happens again, what should we do, and what never?"', 2, '"The mask was all right. A tube, no. My brother died on one."']] },
    { they: '"The mask, yes. A tube, no."', o: [['"If you refuse the tube we cannot help you."', -2, '"Then why should I come?"'], ['"So: hospital and mask for some days, no tube, and if it fails, comfort. Did I get that right?"', 2, '"Exactly right."'], ['"You may think differently in the moment."', -1, '"I have thought about it for years."']] },
    { they: '"Exactly right."', o: [['"Who should speak for you if you cannot? Let us write it all down today."', 2, '"My sister. She is outside. Can she come in?"'], ['"Good. I will remember that."', -1, 'You will not be there at 3 in the morning.'], ['"We should wait for the lung specialist."', 0, 'One more person who has not asked him.']] }] },
  { l: 'Parents of a 7-year-old', set: 'Theo has a severe brain disease from birth. Third pneumonia this winter. His parents, Ines and Marc.', end: 'Home first. Antibiotics yes, breathing machine no longer. Hospice beside his treatments, a nurse to call at night, and his sister Lia will be told the truth on Sunday.', turns: [
    { they: '"He always comes back. He is a fighter."', o: [['"He is. And you know him best. What have you noticed since last winter?"', 2, 'Ines: "He laughs less. Each time he comes back with less."'], ['"This time he may not."', -1, 'Marc stands up and walks to the window.'], ['"Yes, let us stay hopeful."', 0, 'A warm moment. Nothing has been opened.']] },
    { they: '"Each time he comes back with less."', o: [['"That is what the scans show."', -1, 'Ines: "I did not need a scan."'], ['"I see it too, and I worry that these infections will not stop."', 2, 'Marc cries. Ines holds his hand.'], ['"We could try a stronger antibiotic."', -1, 'A drug in answer to a grief.']] },
    { they: '"Are we bad parents if we do not want the machine again?"', o: [['"That is for you to decide."', -1, 'Marc: "Alone?"'], ['"Most parents choose it."', -2, 'Shame fills the room.'], ['"No. You are asking what is good for Theo. That is what good parents do."', 2, 'Ines breathes out for the first time today.']] },
    { they: '"What would good care look like?"', o: [['"What makes a day a good one for him?"', 2, '"The bath. Lia singing. Being held, with no wires."'], ['"Comfort care, or full treatment: which one?"', -1, 'Marc: "Is there nothing between?"'], ['"The team will discuss it."', -1, 'They wait outside a door again.']] },
    { they: '"The bath. Lia singing. No wires."', o: [['"Then we need to stop his treatments and call hospice."', -2, 'Under 21 on Medicaid nothing needs to stop. They close up.'], ['"Then let us plan for home, with hospice beside his treatment, antibiotics if they help, and no machine."', 2, 'Marc: "And someone we can call at night?" "Yes."'], ['"I will write that down for next time."', -1, 'Next time may be this week.']] }] },
];
function TheTalk() {
  const [s, setS] = useState(0); const [log, setLog] = useState<number[]>([]); const [pend, setPend] = useState<number | null>(null); const T = TALKS[s]; const i = Math.min(log.length, T.turns.length - 1); const done = log.length >= T.turns.length && pend === null; const turn = T.turns[i];
  const trust = log.reduce<number[]>((a, c, k) => [...a, clamp(a[a.length - 1] + T.turns[k].o[c][1], 0, 5 + 2 * T.turns.length)], [4]); if (pend !== null) trust.push(clamp(trust[trust.length - 1] + turn.o[pend][1], 0, 5 + 2 * T.turns.length));
  const max = 5 + 2 * T.turns.length; const best = 4 + 2 * T.turns.length; const load = (k: number) => { setS(k); setLog([]); setPend(null); }; const n = T.turns.length; const shuffle = (k: number) => [(k + s) % 3, (k + s + 1) % 3, (k + s + 2) % 3];
  return (
    <Frame id="the-talk" title="The talk" sub="Choose your words and watch the trust line. Each good turn is one step of REMAP or SPIKES." src={['ol-remap', 'ol-spikes', 'ol-wright', 'ol-kreicbergs']}>
      <Presets items={TALKS.map((x, k) => ({ l: x.l, v: k }))} onPick={load} label="Room:" />
      <p className="mb-2 text-sm text-muted-foreground">{T.set}</p>
      <svg viewBox="0 0 360 84" className="h-auto w-full" role="img" aria-label="Trust during the talk"><title>Trust during the talk</title>
        <rect x={40} y={6} width={312} height={62} rx={6} fill="currentColor" fillOpacity={0.05} /><g fontSize={10} fill="currentColor"><text x={36} y={16} textAnchor="end">open</text><text x={36} y={66} textAnchor="end">closed</text>{T.turns.map((_, k) => <text key={k} x={40 + ((k + 1) / n) * 300} y={80} textAnchor="middle">{k + 1}</text>)}</g>
        <path d={trust.map((v, k) => `${k ? 'L' : 'M'}${(40 + (k / n) * 300).toFixed(1)},${(66 - (v / max) * 58).toFixed(1)}`).join('')} fill="none" stroke="hsl(285 60% 58%)" strokeWidth={2.6} />{trust.map((v, k) => <circle key={k} cx={40 + (k / n) * 300} cy={66 - (v / max) * 58} r={4} fill={k && v < trust[k - 1] ? RED : 'hsl(285 60% 58%)'} />)}
      </svg>
      {!done && <div className="mt-2 space-y-2">
        <div className="mr-8 rounded-2xl rounded-bl-sm bg-muted p-3 text-sm">{turn.they}</div>
        <div className="grid gap-1.5">{shuffle(i).map((k) => { const [txt, d] = turn.o[k]; return <button key={k} type="button" disabled={pend !== null} onClick={() => setPend(k)} className={cn('ml-8 rounded-2xl rounded-br-sm border px-3 py-2 text-left text-sm transition', pend === null && 'hover:border-primary hover:bg-primary/5', pend === k && (d > 0 ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10'), pend !== null && pend !== k && 'opacity-50')}>{txt}</button>; })}</div>
        {pend !== null && <div aria-live="polite"><div className="mr-8 rounded-2xl rounded-bl-sm bg-muted p-3 text-sm">{turn.o[pend][2]}</div><div className="mt-2 flex justify-end"><Button onClick={() => { setLog((v) => [...v, pend]); setPend(null); }}>{turn.o[pend][1] > 0 ? 'Go on' : 'Go on, a little wiser'}</Button></div></div>}
      </div>}
      {done && <div className="mt-3"><Verdict tone={trust[trust.length - 1] >= best - 2 ? 'ok' : 'warn'} title={`${log.filter((c, k) => T.turns[k].o[c][1] === 2).length} of ${n} turns opened the door`}>{T.end}</Verdict><div className="mt-3"><Button variant="outline" onClick={() => load(s)}><RotateCcw className="h-4 w-4" /> Same room again</Button></div></div>}
    </Frame>
  );
}

/* ───────────── 5c. what to stop ───────────── */
const AN: Record<Act, string> = { keep: 'Keep', stop: 'Stop', taper: 'Taper' };
function WhatToStop() {
  const [seed, setSeed] = useState(1); const p = useMemo(() => stopPt(seed), [seed]); const [a, setA] = useState<Record<number, Act>>({}); const [checked, setChecked] = useState(false); const [tot, setTot] = useState({ ok: 0, n: 0 });
  const full = p.items.every((_, i) => a[i]); const ok = p.items.filter((x, i) => a[i] === x.act).length; const next = () => { setSeed((s) => s + 1); setA({}); setChecked(false); }; const lg = (m: number) => Math.log10(Math.max(0.5, m)); const X = (m: number) => 14 + ((lg(m) - lg(0.5)) / (lg(200) - lg(0.5))) * 330;
  return (
    <Frame id="what-to-stop" title="Does it still earn its place?" sub="Six items from a list and an estimate of the time left. Keep, stop or taper?" src={['ol-kutner', 'ol-ttb-statin', 'ol-ttb-bone', 'ol-beers', 'ol-hospice']}>
      <p className="mb-2 text-sm"><b>{p.who}</b></p>
      <svg viewBox="0 0 360 84" className="h-auto w-full" role="img" aria-label="Time left against the time that treatments need"><title>Time left against the time that treatments need</title>
        <line x1={14} x2={344} y1={48} y2={48} stroke="currentColor" strokeOpacity={0.4} strokeWidth={2} /><rect x={14} y={44} width={Math.max(2, X(p.months) - 14)} height={8} rx={4} fill="hsl(285 60% 58%)" />
        {([[0.5, 'pain relief'], [12, 'bone tablet'], [30, 'statin'], [120, 'screening']] as const).map(([m, l], i) => <g key={l}><circle cx={X(m)} cy={48} r={5} fill={m <= p.months ? GREEN : RED} /><text x={X(m)} y={i % 2 ? 37 : 24} textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'} fontSize={10.5} fill="currentColor">{l}</text><line x1={X(m)} x2={X(m)} y1={i % 2 ? 39 : 27} y2={43} stroke="currentColor" strokeOpacity={0.4} /></g>)}
        <g fontSize={10} className="fill-muted-foreground">{([[1, '1 month'], [12, '1 year'], [120, '10 years']] as const).map(([m, l]) => <text key={l} x={X(m)} y={66} textAnchor="middle">{l}</text>)}<text x={14} y={80}>purple: time this person probably has; dots: when a treatment starts to pay</text></g>
      </svg>
      <ul className="mt-2 space-y-2">
        {p.items.map((x, i) => <li key={x.n} className="rounded-xl border p-2.5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 text-sm font-medium">{x.n}</span><span className="flex gap-1">{(['keep', 'stop', 'taper'] as const).map((k) => <Chip key={k} on={a[i] === k} disabled={checked} tone={checked ? (k === x.act ? 'right' : a[i] === k ? 'wrong' : undefined) : undefined} onClick={() => setA((v) => ({ ...v, [i]: k }))}>{AN[k]}</Chip>)}</span></div>{checked && <p className="mt-1 text-sm text-muted-foreground">{x.why}</p>}</li>)}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2"><Button disabled={!full || checked} onClick={() => { setChecked(true); setTot((t) => ({ ok: t.ok + ok, n: t.n + p.items.length })); }}>Check</Button><Next onClick={next}>Next list</Next><span className="text-xs text-muted-foreground" aria-live="polite">{tot.n ? `${tot.ok} of ${tot.n} right so far` : 'Mark all six first'}</span></div>
      {checked && <div className="mt-3"><Verdict tone={ok >= 5 ? 'ok' : 'warn'} title={`${ok} of ${p.items.length} right`}>Three questions for each line: Does it help today? Will it pay off in time? What happens if it stops suddenly? Then ask the person: some keep a pill for reasons of their own.</Verdict></div>}
    </Frame>
  );
}

export const TOOLS_OL: Record<string, () => ReactElement> = {
  'week-of-care': () => <WeekOfCare />,
  'clash-finder': () => <ClashFinder />,
  'priority-rank': () => <PriorityRank />,
  'kidney-slope': () => <KidneySlope />,
  'ckd-grid': () => <CkdGrid />,
  'kfre': () => <Kfre />,
  'ckm-stage': () => <CkmStageTool />,
  'two-way': () => <TwoWay />,
  'whose-symptom': () => <WhoseSymptom />,
  'care-manager': () => <CareManager />,
  'reserve-lab': () => <ReserveLab />,
  'walk-test': () => <WalkTest />,
  'fall-house': () => <FallHouse />,
  'bone-years': () => <BoneYears />,
  'three-paths': () => <ThreePaths />,
  'the-talk': () => <TheTalk />,
  'what-to-stop': () => <WhatToStop />,
};
