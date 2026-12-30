/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Trend, Key } from '@/components/care/Trend';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  DRUGS, FLAT, GOAL0, LEAFLETS, PALUCH, PEOPLE, SIT, TALKS, VISIT, WISHES, addTurn, agenda, autoAt, bsa, card, clamp, climb, cortisol, dayFluid, dryBand, family, feverFactor, firstFail, flu, goRule, grade, habitRun, kgAt, lasts, lossFluid, metMin, missing, modEq, month, ownCortisol, r1, recall, sentence, shotUK, shotUS, sickDoseChild, span, stepGain, stepRisk, sure, visit, water, weightAt,
  type AgeBand, type Cue, type Keep, type Person, type Size, type Slip, type Slot,
} from '@/lib/clinical/pl';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
const BLUE = 'hsl(212 75% 52%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick, label = 'Try:' }: { items: { l: string; v: T }[]; onPick: (v: T) => void; label?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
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

/* ───────────── 1a. teach-back ───────────── */
function TeachBack() {
  const [id, setId] = useState('spacer'); const talk = TALKS.find((t) => t.id === id) ?? TALKS[0]; const [picks, setPicks] = useState<number[]>([]);
  const turn = picks.length; const done = turn >= talk.turns.length; const chosen = picks.map((p, i) => talk.turns[i]?.options[p]);
  const r = recall(addTurn(chosen)); const dots = Array.from({ length: r.points }, (_, i) => (i < r.right ? 0 : i < r.right + r.wrong ? 1 : 2));
  const pools = [{ l: 'kept, and right', c: GREEN, n: r.right }, { l: 'kept, but wrong', c: AMBER, n: r.wrong }, { l: 'gone at the door', c: 'currentColor', n: r.lost }];
  return (
    <Frame id="teach-back" title="Four turns of talk" sub="Pick what you say. The dots are the points you made, sorted into what the person still has at the door. A teaching model built on published recall figures." src={['pl-kessels', 'pl-ahrq5', 'pl-teachrev']}>
      <Presets label="Who:" items={TALKS.map((t) => ({ l: t.name, v: t.id }))} onPick={(v) => { setId(v); setPicks([]); }} />
      <p className="mb-2 text-sm text-muted-foreground">{talk.who}</p>
      <div className="mb-3 rounded-xl border p-3 text-sm"><div className="font-medium">What has to arrive</div><ol className="list-decimal pl-5">{talk.core.map((c) => <li key={c}>{c}</li>)}</ol></div>
      <svg viewBox="0 0 360 126" className="h-auto w-full" role="img" aria-label="Points kept, wrong and lost">
        <title>{`${r.points} points made: ${r.right} kept right, ${r.wrong} kept wrong, ${r.lost} lost`}</title>
        {pools.map((p, k) => { const x = 6 + k * 118; const mine = dots.map((d, i) => ({ d, i })).filter((o) => o.d === k); return (
          <g key={p.l}>
            <rect x={x} y={20} width={112} height={84} rx={12} fill={p.c} className={k === 2 ? 'text-muted-foreground' : undefined} fillOpacity={0.1} stroke={p.c} strokeOpacity={0.5} strokeDasharray={k === 2 ? '4 3' : undefined} />
            {mine.map((o, j) => <g key={o.i}><circle cx={x + 16 + (j % 5) * 20} cy={36 + Math.floor(j / 5) * 22} r={8} fill={p.c} className={k === 2 ? 'text-muted-foreground' : undefined} fillOpacity={k === 2 ? 0.45 : 0.95} />{k === 1 && <text x={x + 16 + (j % 5) * 20} y={40 + Math.floor(j / 5) * 22} textAnchor="middle" fontSize={11} fontWeight={700} fill="hsl(var(--card))">?</text>}</g>)}
            <text x={x + 56} y={13} textAnchor="middle" fontSize={11} fontWeight={600} fill="currentColor">{p.n}</text>
            <text x={x + 56} y={119} textAnchor="middle" fontSize={11} fill="currentColor">{p.l}</text>
          </g>
        ); })}
      </svg>
      <div className="mt-2 space-y-2" aria-live="polite">
        {chosen.map((c, i) => c && <div key={`${talk.id}-${i}`} className="rounded-xl bg-muted/60 p-2.5 text-sm"><div>{c.say}</div><div className="mt-0.5 text-muted-foreground">{c.why}</div></div>)}
      </div>
      {!done && <div className="mt-3"><div className="mb-1.5 text-sm font-medium">Turn {turn + 1} of 4. {talk.turns[turn].ask}</div><div className="grid gap-1.5">{talk.turns[turn].options.map((o, i) => <button key={o.say} type="button" onClick={() => setPicks((p) => [...p, i])} className="rounded-xl border px-3 py-2 text-left text-sm transition hover:border-primary hover:bg-primary/5">{o.say}</button>)}</div></div>}
      {done && <div className="mt-3"><Verdict tone={r.pct >= 80 ? 'ok' : r.pct >= 45 ? 'warn' : 'stop'} title={`${r.right} of ${r.points} points left the room intact`}>{r.points > 5 ? 'You said too much. The share that is kept falls with each added point. ' : 'Few points, each with an action. '}{chosen[3]?.eff.check ? 'The teach-back found what went wrong, and you said it again another way.' : 'Nobody checked, so you do not know which points are wrong. A closing teach-back takes about a minute.'}</Verdict></div>}
      <Button className="mt-3" variant="ghost" onClick={() => setPicks([])}><RotateCcw className="h-4 w-4" /> Say it again</Button>
    </Frame>
  );
}

/* ───────────── 1b. goal maker ───────────── */
function GoalMaker() {
  const [who, setWho] = useState(0); const w = WISHES[who] ?? WISHES[0]; const [g, setG] = useState({ ...GOAL0 }); const [run, setRun] = useState(0);
  const s = sure(w, g); const gaps = missing(w, g); const ok = goRule(s); const days = useMemo(() => (run ? month(w, g, run) : []), [w, g, run]);
  const planned = days.filter((d) => d > 0).length; const hit = days.filter((d) => d === 1).length; const set = (k: Partial<typeof g>) => { setG((o) => ({ ...o, ...k })); setRun(0); };
  const a = w.whats[g.what], b = w.whens[g.when], c = w.wheres[g.where];
  return (
    <Frame id="goal-maker" title="From a wish to a plan" sub="Build the goal. The dial shows how sure this person would be. 7 or more: go. Under 7: change the plan, not the person. A teaching model." src={['pl-ahrq15', 'pl-ifthen']}>
      <Presets label="Who:" items={WISHES.map((x, i) => ({ l: x.name, v: i }))} onPick={(v) => { setWho(v); setG({ ...GOAL0 }); setRun(0); }} />
      <p className="mb-3 text-sm"><span className="text-muted-foreground">{w.who}</span> <span className="font-medium">{w.wish}</span></p>
      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <div className="space-y-2.5">
          {([['What', w.whats, 'what'], ['When', w.whens, 'when'], ['Where', w.wheres, 'where']] as const).map(([l, opts, k]) => <div key={l}><div className="mb-1 text-xs font-medium">{l}</div><div className="flex flex-wrap gap-1.5">{opts.map((o, i) => <Chip key={o.l} on={g[k] === i} onClick={() => set({ [k]: i })}>{o.l}</Chip>)}</div></div>)}
          <Slider label="Days a week" value={g.days} min={1} max={7} onChange={(v) => set({ days: v })} />
          <Toggle label="If the day goes wrong, then: a smaller version" hint="An if-then plan made in advance" on={g.back} onChange={(v) => set({ back: v })} />
        </div>
        <svg viewBox="0 0 180 150" className="mx-auto h-auto w-full max-w-[220px]" role="img" aria-label={`Confidence ${s} of 10`}>
          <title>{`Confidence ${s} of 10`}</title>
          {Array.from({ length: 10 }, (_, i) => { const p = (k: number, r: number) => { const t = Math.PI * (1 - k / 10); return `${(90 + r * Math.cos(t)).toFixed(1)},${(96 - r * Math.sin(t)).toFixed(1)}`; }; const on = i < s; return <path key={i} d={`M${p(i + 0.08, 78)}A78,78 0 0 1 ${p(i + 0.92, 78)}L${p(i + 0.92, 54)}A54,54 0 0 0 ${p(i + 0.08, 54)}Z`} fill={i < 6 ? AMBER : GREEN} fillOpacity={on ? 0.95 : 0.18} />; })}
          <text x={90} y={90} textAnchor="middle" fontSize={34} fontWeight={700} fill="currentColor">{s}</text>
          <text x={90} y={118} textAnchor="middle" fontSize={13} fill="currentColor">how sure, 1 to 10</text>
          <text x={90} y={138} textAnchor="middle" fontSize={13} fontWeight={700} fill={ok ? GREEN : AMBER}>{ok ? 'go' : 'make it smaller'}</text>
        </svg>
      </div>
      <div className="mt-3"><Verdict tone={ok ? 'ok' : 'warn'} title={`${a.l}, ${b.l.charAt(0).toLowerCase()}${b.l.slice(1)}, ${c.l.charAt(0).toLowerCase()}${c.l.slice(1)}, ${g.days} day${g.days === 1 ? '' : 's'} a week`}>{gaps.length ? <ul className="list-disc pl-5">{gaps.map((x) => <li key={x}>{x}</li>)}</ul> : 'A person could tick this off tonight. Set the day you will ask how it went, within a week or two.'}</Verdict></div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><Button onClick={() => setRun((r) => r + 1)}><Play className="h-4 w-4" /> {run ? 'Another four weeks' : 'Live four weeks'}</Button>{run > 0 && <span className="text-sm" aria-live="polite">Done on {hit} of {planned} planned days ({planned ? Math.round((100 * hit) / planned) : 0}%).</span>}</div>
      {run > 0 && <div className="mt-2 grid max-w-xs grid-cols-7 gap-1" aria-hidden>{days.map((d, i) => <span key={i} className={cn('flex h-7 items-center justify-center rounded-md text-xs font-semibold', d === 1 ? 'bg-emerald-500/80 text-emerald-950' : d === 2 ? 'border border-dashed border-amber-500 text-amber-700 dark:text-amber-300' : 'bg-muted text-muted-foreground')}>{d === 1 ? '✓' : d === 2 ? '×' : ''}</span>)}</div>}
      {run > 0 && planned > hit && <p className="mt-2 text-xs text-muted-foreground">A cross is a missed day. Ask what got in the way and change the plan. A miss says something about the plan, not about the person.</p>}
    </Frame>
  );
}

/* ───────────── 1c. plain words ───────────── */
type GBand = 'a' | 'b' | 'c';
const bandOf = (g: number): GBand => (g <= 6 ? 'a' : g <= 12 ? 'b' : 'c');
function PlainWords() {
  const q = useQuiz<GBand>(1); const l = LEAFLETS[q.seed % LEAFLETS.length]; const [on, setOn] = useState<number[]>([]); const [cut, setCut] = useState(false);
  const none = useMemo(() => new Set<number>(), []); const start = grade(sentence(l, none, false)); const now = grade(sentence(l, new Set(on), cut)); const x = (g: number) => 10 + (clamp(g, 0, 20) / 20) * 340;
  const swaps = l.parts.filter((p) => typeof p !== 'string').length;
  return (
    <Frame id="plain-words" title="Plain words" sub="Guess the school grade of a leaflet line, then tap the hard words and cut the sentence. The grade is the Flesch-Kincaid formula; syllables are counted by rule, so allow half a grade." src={['pl-fk', 'pl-naal']}>
      <div className="mb-2 text-sm font-medium">{l.topic}</div>
      <p className="rounded-xl border p-3 text-base leading-8">
        {l.parts.map((p, i) => { if (typeof p === 'string') { const j = p.startsWith('& '); return j ? <span key={i} className={cn(cut && l.cut.includes(i) && 'font-bold text-emerald-600 dark:text-emerald-400')}>{cut && l.cut.includes(i) ? '. ' : `${p.slice(2)} `}</span> : <span key={i}>{p} </span>; } const e = on.includes(i); return <span key={i}><button type="button" disabled={!q.guess} aria-pressed={e} onClick={() => setOn((o) => (e ? o.filter((k) => k !== i) : [...o, i]))} className={cn('rounded-md px-1 underline decoration-dotted underline-offset-4', e ? 'bg-emerald-500/15 font-medium' : q.guess && 'bg-amber-500/20')}>{e ? p.easy : p.hard}</button> </span>; })}
      </p>
      <div className="mt-3"><Guess q={q} ask="Which grade does the first version need?" right={bandOf(start.grade)} options={[{ v: 'a', l: 'Grade 6 or lower' }, { v: 'b', l: 'Grade 7 to 12' }, { v: 'c', l: 'College and above' }]} /></div>
      {q.guess && <>
        <svg viewBox="0 0 360 66" className="mt-3 h-auto w-full" role="img" aria-label={`Reading grade ${now.grade.toFixed(1)}`}>
          <title>{`Reading grade ${now.grade.toFixed(1)}, started at ${start.grade.toFixed(1)}`}</title>
          <rect x={x(0)} y={24} width={x(6) - x(0)} height={14} fill={GREEN} fillOpacity={0.6} rx={3} /><rect x={x(6)} y={24} width={x(12) - x(6)} height={14} fill={AMBER} fillOpacity={0.6} /><rect x={x(12)} y={24} width={x(20) - x(12)} height={14} fill={RED} fillOpacity={0.55} rx={3} />
          {[0, 6, 8, 12, 16, 20].map((v) => <text key={v} x={x(v)} y={52} textAnchor={v === 0 ? 'start' : v === 20 ? 'end' : 'middle'} fontSize={11} fill="currentColor">{v}</text>)}
          <text x={x(3)} y={64} textAnchor="middle" fontSize={10} fill="currentColor">goal: 6 or lower</text><text x={x(16)} y={64} textAnchor="middle" fontSize={10} fill="currentColor">college</text>
          <line x1={x(start.grade)} x2={x(start.grade)} y1={20} y2={42} stroke="currentColor" strokeDasharray="2 2" />
          <path d={`M${x(now.grade)},24l-7,-11h14z`} fill="hsl(var(--primary))" /><text x={clamp(x(now.grade), 30, 330)} y={10} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{`grade ${now.grade.toFixed(1)}`}</text>
        </svg>
        <div className="mt-2 grid gap-2 sm:grid-cols-2"><Toggle label="One idea, one sentence" hint="Cuts at the joining words" on={cut} onChange={setCut} /><div className="grid grid-cols-2 gap-2"><Stat label="Words a sentence" value={(now.words / Math.max(1, now.sents)).toFixed(1)} /><Stat label="Syllables a word" value={(now.syl / Math.max(1, now.words)).toFixed(2)} /></div></div>
        <p className="mt-2 text-sm tabular-nums text-muted-foreground">0.39 × {(now.words / Math.max(1, now.sents)).toFixed(1)} + 11.8 × {(now.syl / Math.max(1, now.words)).toFixed(2)} − 15.59 = grade {now.grade.toFixed(1)}</p>
        <div className="mt-2" aria-live="polite">{now.grade <= 6 ? <Verdict tone="ok" title={`Grade ${now.grade.toFixed(1)}: within the goal`}>From {start.grade.toFixed(1)} down to here with {on.length} of {swaps} swaps{cut ? ' and shorter sentences' : ''}. The formula cannot tell whether the line is clear or right: let one patient read it back to you.</Verdict> : <Verdict tone="info" title="Keep going">{cut ? 'The sentences are short now. Swap the long words.' : 'Long sentences weigh as much as long words. Cut at “and”.'}</Verdict>}</div>
        <div className="mt-3"><Next onClick={() => { q.next(); setOn([]); setCut(false); }}>Next line</Next></div>
      </>}
    </Frame>
  );
}

/* ───────────── 1d. fifteen minutes ───────────── */
const SLOTS: { v: Slot; l: string }[] = [{ v: 'today', l: 'You, today' }, { v: 'team', l: 'Team' }, { v: 'later', l: 'Later, with a date' }];
const KIND: Record<string, string> = { danger: RED, want: BLUE, other: AMBER };
function VisitAgenda() {
  const [seed, setSeed] = useState(1); const a = useMemo(() => agenda(seed), [seed]); const [put, setPut] = useState<Record<string, Slot | undefined>>({}); const [shown, setShown] = useState(false); const [score, setScore] = useState({ n: 0, ok: 0 });
  const v = visit(a, put); const reset = (s: number) => { setSeed(s); setPut({}); setShown(false); }; const scale = 340 / 30; let at = 1;
  return (
    <Frame id="visit-agenda" title="Fifteen minutes, five problems" sub="A generated visit. The last problem comes at the door. Sort all five, then check." src={['pl-heritage', 'pl-careplan']}>
      <p className="mb-2 text-sm font-medium">{a.who}</p>
      <svg viewBox="0 0 360 74" className="h-auto w-full" role="img" aria-label={`${v.used} of ${VISIT} minutes used`}>
        <title>{`${v.used} minutes planned in a visit of ${VISIT}`}</title>
        <rect x={10} y={22} width={VISIT * scale} height={26} rx={5} fill={GREEN} fillOpacity={0.14} stroke={GREEN} strokeOpacity={0.6} />
        <rect x={10} y={22} width={scale} height={26} fill="currentColor" fillOpacity={0.35} />
        {v.today.map((i) => { const x0 = 10 + at * scale; at += i.min; const w = Math.min(i.min, Math.max(0, 30 - (at - i.min))) * scale; return w > 0 ? <g key={i.id}><rect x={x0 + 0.5} y={22} width={Math.max(1, w - 1)} height={26} rx={3} fill={BLUE} fillOpacity={0.7} /><text x={x0 + w / 2} y={39} textAnchor="middle" fontSize={11} fontWeight={600} fill="hsl(var(--card))">{i.min}</text></g> : null; })}
        {at < 29 && <rect x={10 + at * scale} y={22} width={2 * scale} height={26} fill="currentColor" fillOpacity={0.35} />}
        <line x1={10 + VISIT * scale} x2={10 + VISIT * scale} y1={14} y2={56} stroke={RED} strokeWidth={2} />
        {[0, 5, 10, 15, 20, 25, 30].map((m) => <text key={m} x={10 + m * scale} y={68} textAnchor={m === 0 ? 'start' : m === 30 ? 'end' : 'middle'} fontSize={11} fill="currentColor">{m}</text>)}
        <text x={10 + VISIT * scale + 5} y={16} fontSize={11} fill="currentColor">next patient</text><text x={10} y={14} fontSize={11} fill="currentColor">gray: hello, and teach-back</text>
      </svg>
      <ul className="mt-2 space-y-2">
        {a.items.map((i, n) => { const p = put[i.id]; const right = p === i.best; return (
          <li key={i.id} className={cn('rounded-xl border p-2.5', shown && (right ? 'border-emerald-500/60' : 'border-rose-500/60'))}>
            <div className="flex items-start justify-between gap-2 text-sm"><span>{n === 4 && <span className="mr-1 rounded bg-muted px-1.5 py-0.5 text-xs font-semibold">at the door</span>}{i.text}</span><span className="shrink-0 tabular-nums text-muted-foreground">{i.min} min</span></div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">{SLOTS.map((s) => <Chip key={s.v} on={p === s.v} disabled={shown} tone={shown ? (s.v === i.best ? 'right' : p === s.v ? 'wrong' : undefined) : undefined} onClick={() => setPut((o) => ({ ...o, [i.id]: s.v }))}>{s.l}</Chip>)}</div>
            {shown && <p className="mt-1.5 text-sm"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ background: KIND[i.kind] }} aria-hidden />{i.why}</p>}
          </li>
        ); })}
      </ul>
      <div className="mt-3" aria-live="polite">{shown ? <Verdict tone={v.right === 5 ? 'ok' : 'warn'} title={`${v.right} of 5 placed well, ${v.used} of ${VISIT} minutes`}>Danger first, then the person’s own first wish. What another team member can do leaves your clock. The rest gets a date, not a “we will see”. Asking “Is there something else?” in the first minute brings the door-handle problem forward.</Verdict> : v.over > 0 ? <Verdict tone="stop" title={`${v.over} minutes over`}>Someone else in the waiting room pays for this.</Verdict> : null}</div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><Button disabled={!v.all || shown} onClick={() => { setShown(true); setScore((s) => ({ n: s.n + 5, ok: s.ok + v.right })); }}>Check the plan</Button><Next onClick={() => reset(seed + 1)}>Next visit</Next><span className="text-xs text-muted-foreground">{score.ok} of {score.n} placed well so far</span></div>
    </Frame>
  );
}

/* ───────────── 2a. steps, minutes, sitting ───────────── */
const WALKERS: { v: 'a' | 'b' | 'c'; l: string; from: number }[] = [{ v: 'a', l: 'Ana: 3,000 to 5,000', from: 3000 }, { v: 'b', l: 'Ben: 7,000 to 9,000', from: 7000 }, { v: 'c', l: 'Cy: 11,000 to 13,000', from: 11000 }];
const num = (v: number) => Math.round(v).toLocaleString('en-US');
function StepsView() {
  const [band, setBand] = useState<AgeBand>('all'); const [now, setNow] = useState(3000); const [plus, setPlus] = useState(2000); const [g, setG] = useState<'a' | 'b' | 'c' | null>(null);
  const to = Math.min(15000, now + plus); const gain = stepGain(now, to, band); const pts = Array.from({ length: 53 }, (_, i) => [2000 + i * 250, stepRisk(2000 + i * 250, band)] as [number, number]); const [f0, f1] = FLAT[band];
  const weeks = Math.ceil((to - now) / 500) * 2;
  return (
    <div>
      <Presets items={[{ l: 'Joan, 74, COPD', v: { b: 'old' as AgeBand, n: 2500, p: 1500 } }, { l: 'Marcus, 45, desk job', v: { b: 'young' as AgeBand, n: 4500, p: 3000 } }, { l: 'Lin, 38, runner', v: { b: 'young' as AgeBand, n: 11000, p: 2000 } }]} onPick={(v) => { setBand(v.b); setNow(v.n); setPlus(v.p); }} />
      <Segmented label="Age" value={band} onChange={setBand} options={[{ v: 'all', l: 'All adults' }, { v: 'young', l: 'Under 60' }, { v: 'old', l: '60 and over' }]} />
      <div className="mt-3">
        <Plot x={[2000, 15000]} y={[0.3, 1.2]} xTicks={[2000, 4000, 6000, 8000, 10000, 12000, 14000]} yTicks={[0.4, 0.6, 0.8, 1]} xLabel="steps a day" yLabel="risk of death (lowest group = 1)" title={`Risk of death by steps: from ${num(now)} to ${num(to)} steps is ${Math.round(gain)}% lower`}>
          {(sx, sy) => <>
            <rect x={sx(f0)} width={sx(f1) - sx(f0)} y={sy(1.2)} height={sy(0.3) - sy(1.2)} fill={GREEN} fillOpacity={0.12} /><text x={(sx(f0) + sx(f1)) / 2} y={sy(1.13)} textAnchor="middle" fontSize={10} fill="currentColor">{band === 'all' ? 'bend' : 'flattens'}</text>
            <path d={pathOf(pts, sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.5} />
            {band === 'all' && PALUCH.map(([s, r, lo, hi]) => <g key={s} stroke="currentColor" strokeOpacity={0.7}><line x1={sx(s)} x2={sx(s)} y1={sy(lo)} y2={sy(hi)} /><circle cx={sx(s)} cy={sy(r)} r={3.5} fill="hsl(var(--card))" /></g>)}
            <path d={`M${sx(now)},${sy(stepRisk(now, band))}H${sx(to)}V${sy(stepRisk(to, band))}`} fill="none" stroke={RED} strokeWidth={1.5} strokeDasharray="4 3" />
            <circle cx={sx(now)} cy={sy(stepRisk(now, band))} r={6} fill={AMBER} /><circle cx={sx(to)} cy={sy(stepRisk(to, band))} r={6} fill={GREEN} />
          </>}
        </Plot>
      </div>
      <p className="text-xs text-muted-foreground">Orange: now. Green: the goal. {band === 'all' ? 'Open dots: the four measured groups with their 95% ranges.' : 'Curve drawn so that it flattens where the pooled study found it for this age.'}</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label="Steps a day now" value={now} min={2000} max={14000} step={500} onChange={setNow} /><Slider label="Add" value={plus} min={500} max={6000} step={500} onChange={setPlus} /></div>
      <div className="mt-3"><Verdict tone={gain >= 15 ? 'ok' : gain >= 5 ? 'info' : 'warn'} title={`${num(now)} to ${num(to)} steps: ${Math.round(gain)}% lower risk of death in these cohorts`}>{now >= f1 ? 'This person is already on the flat part. More steps are fine for fitness or joy. Work on strength, sleep or smoking for more years.' : to <= f0 ? 'The steep part of the curve. At 100 steps a minute, ten minutes is 1,000 steps, so this is a small plan with a large return.' : 'The goal reaches the bend. Beyond it each extra 1,000 steps adds little.'} People who are ill walk less, so part of the difference is not caused by the steps.</Verdict></div>
      <div className="mt-4"><div className="mb-1 text-sm font-medium">How to get there: 500 more steps every two weeks</div>
        <Trend title={`Steps over a year: goal of ${num(to)} reached in week ${weeks}`} x={[0, 52]} y={[0, 16]} xLabel="week" yLabel="thousand steps a day" h={150} xTicks={[0, 13, 26, 39, 52]} yTicks={[0, 5, 10, 15]} series={[{ name: 'plan', hue: 212, pts: climb(now, to, 500).map(([w, s]) => [w, s / 1000]) }]} marks={[{ t: weeks, label: `week ${weeks}`, hue: 150 }]} /></div>
      <div className="mt-4 rounded-xl border p-3"><div className="mb-2 text-sm font-medium">Each adds 2,000 steps. Who gains most?</div><div className="flex flex-wrap gap-1.5">{WALKERS.map((w) => <Chip key={w.v} on={g === w.v} disabled={!!g} tone={g ? (w.v === 'a' ? 'right' : g === w.v ? 'wrong' : undefined) : undefined} onClick={() => setG(w.v)}>{w.l}</Chip>)}</div>
        {g && <div className="mt-2 space-y-1.5" aria-live="polite">{WALKERS.map((w) => { const v = stepGain(w.from, w.from + 2000, 'all'); return <div key={w.v} className="flex items-center gap-2 text-xs"><span className="w-10 shrink-0 font-medium">{w.l.split(':')[0]}</span><span className="h-4 rounded bg-emerald-500/70" style={{ width: `${Math.max(1, v * 2)}%` }} /><span className="tabular-nums">{Math.round(v)}% lower</span></div>; })}<p className="text-sm text-muted-foreground">The same walk is worth most to the person who does least.</p></div>}</div>
    </div>
  );
}
function MinutesView() {
  const [who, setWho] = useState<'child' | 'adult' | 'old'>('adult'); const [m, setM] = useState(60); const [v, setV] = useState(20); const [s, setS] = useState(1); const [bal, setBal] = useState(false);
  const eq = who === 'child' ? m + v : modEq(m, v); const goal = who === 'child' ? 420 : 150; const top = who === 'child' ? 840 : 450; const x = (q: number) => 10 + (clamp(q, 0, top) / top) * 340; const strong = who === 'child' ? 3 : 2; const met = metMin(4, m) + metMin(8, v);
  const gaps = [...(eq < goal ? [`${goal - eq} more moderate minutes a week, about ${Math.ceil((goal - eq) / 7)} a day`] : []), ...(s < strong ? [`${strong - s} more strength day${strong - s === 1 ? '' : 's'}`] : []), ...(who === 'old' && !bal ? ['balance work on 3 days'] : [])];
  return (
    <div>
      <Segmented value={who} onChange={(w) => { setWho(w); setBal(false); }} label="Who" options={[{ v: 'child', l: '5 to 17 years' }, { v: 'adult', l: '18 to 64' }, { v: 'old', l: '65 and over' }]} />
      <svg viewBox="0 0 360 74" className="mt-3 h-auto w-full" role="img" aria-label={`${eq} minutes a week against a goal of ${goal}`}>
        <title>{`${eq} minutes a week against a goal of ${goal}`}</title>
        <rect x={10} y={22} width={340} height={22} rx={6} fill="currentColor" fillOpacity={0.08} /><rect x={x(goal)} y={22} width={x(who === 'child' ? top : 300) - x(goal)} height={22} fill={GREEN} fillOpacity={0.22} />
        <rect x={10} y={26} width={Math.max(0, x(m) - 10)} height={14} fill={BLUE} /><rect x={x(m)} y={26} width={Math.max(0, x(eq) - x(m))} height={14} fill={AMBER} />
        <line x1={x(goal)} x2={x(goal)} y1={16} y2={50} stroke={GREEN} strokeWidth={2} /><text x={x(goal)} y={12} textAnchor="middle" fontSize={11} fontWeight={600} fill="currentColor">{who === 'child' ? 'average 60 a day' : 'goal 150 to 300'}</text>
        {[0, goal, ...(who === 'child' ? [840] : [300, 450])].map((q) => <text key={q} x={x(q)} y={62} textAnchor={q === 0 ? 'start' : q === top ? 'end' : 'middle'} fontSize={11} fill="currentColor">{q}</text>)}
        <text x={x(who === 'child' ? 210 : 75)} y={72} textAnchor="middle" fontSize={10} fill="currentColor">minutes a week</text>
      </svg>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <Slider label="Moderate: talking works, singing does not" value={m} min={0} max={who === 'child' ? 600 : 300} step={10} unit=" min a week" onChange={setM} />
        <Slider label="Vigorous: only a few words at a time" value={v} min={0} max={150} step={5} unit=" min a week" hint={who === 'child' ? 'Counted minute for minute in the 60' : 'Each minute counts as two'} onChange={setV} />
        <Slider label="Strength days" value={s} min={0} max={5} onChange={setS} />
        {who === 'old' && <Toggle label="Balance practice on 3 days" on={bal} onChange={setBal} />}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2"><Stat label={who === 'child' ? 'Minutes a week' : 'Counts as moderate minutes'} value={eq} /><Stat label="MET-minutes" value={num(met)} /></div>
      <p className="mt-1 text-xs text-muted-foreground">MET-minutes = 4 × moderate + 8 × vigorous (usual values; 1 MET is sitting still).</p>
      <div className="mt-3"><Verdict tone={gaps.length ? 'info' : 'ok'} title={gaps.length ? `Still to add: ${gaps.join('; ')}` : 'Meets the World Health Organization advice'}>{gaps.length ? 'Below the goal is still far better than nothing. Add 5 to 10 minutes at a time.' : 'The same advice holds for people with a chronic condition who are able.'}</Verdict></div>
    </div>
  );
}
function SittingView() {
  const [sit, setSit] = useState(true); const [act, setAct] = useState(false); const v = sit ? (act ? SIT.sitHigh : SIT.sitLow) : act ? SIT.restHigh : SIT.restLow;
  const bars = [{ k: 'sl', l: 'over 8 h sitting', s: 'little activity', r: SIT.sitLow, on: sit && !act }, { k: 'rl', l: 'under 4 h', s: 'little activity', r: SIT.restLow, on: !sit && !act }, { k: 'sh', l: 'over 8 h sitting', s: 'very active', r: SIT.sitHigh, on: sit && act }, { k: 'rh', l: 'under 4 h', s: 'very active', r: SIT.restHigh, on: !sit && act }];
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Sits over 8 hours a day" hint="Off: under 4 hours" on={sit} onChange={setSit} /><Toggle label="60 to 75 active minutes a day" hint="Off: the least active quarter" on={act} onChange={setAct} /></div>
      <svg viewBox="0 0 360 190" className="mt-3 h-auto w-full" role="img" aria-label={`Relative risk of death ${v}`}>
        <title>{`Relative risk of death ${v.toFixed(2)} for this day`}</title>
        <line x1={10} x2={350} y1={148} y2={148} stroke="currentColor" strokeOpacity={0.5} /><line x1={10} x2={350} y1={148 - 75} y2={148 - 75} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 3" /><text x={350} y={68} textAnchor="end" fontSize={10} fill="currentColor">1.0</text>
        {bars.map((b, i) => <g key={b.k} opacity={b.on ? 1 : 0.35}><rect x={22 + i * 84} y={148 - b.r * 75} width={56} height={b.r * 75} rx={5} fill={b.r > 1.2 ? RED : GREEN} /><text x={50 + i * 84} y={142 - b.r * 75} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{b.r.toFixed(2)}</text><text x={50 + i * 84} y={164} textAnchor="middle" fontSize={10} fill="currentColor">{b.l}</text><text x={50 + i * 84} y={178} textAnchor="middle" fontSize={10} fill="currentColor">{b.s}</text></g>)}
      </svg>
      <Verdict tone={v > 1.2 ? 'warn' : 'ok'} title={v === 1 ? 'The comparison group' : v < 1.1 ? 'Activity takes away nearly all of the extra risk of sitting' : `${Math.round((v - 1) * 100)}% higher risk than active people who sit little`}>{act ? 'It takes 60 to 75 minutes a day at a moderate pace, far more than the usual advice.' : sit ? 'Both levers work. 30 minutes less sitting is the easier start for many people with pain or breathlessness.' : 'Little sitting without activity still leaves risk on the table.'}</Verdict>
    </div>
  );
}
function StepCurve() {
  const [view, setView] = useState<'steps' | 'min' | 'sit'>('steps');
  return (
    <Frame id="step-curve" title="The first steps count most" sub="Pooled cohort results on steps, minutes and sitting. The steps curve is a teaching curve drawn close to the measured groups." src={view === 'steps' ? ['pl-steps22', 'pl-steps25'] : view === 'min' ? ['pl-who'] : ['pl-sit']}>
      <div className="mb-3"><Segmented value={view} onChange={setView} options={[{ v: 'steps', l: 'Steps' }, { v: 'min', l: 'Minutes' }, { v: 'sit', l: 'Sitting' }]} /></div>
      {view === 'steps' ? <StepsView /> : view === 'min' ? <MinutesView /> : <SittingView />}
    </Frame>
  );
}

/* ───────────── 2b. habit loop ───────────── */
const HABITS: { l: string; v: { size: Size; cue: Cue; slip: Slip; hard: boolean } }[] = [
  { l: 'Inhaler by the toothbrush', v: { size: 'tiny', cue: 'event', slip: 'on', hard: true } }, { l: 'Walk after supper', v: { size: 'fair', cue: 'event', slip: 'double', hard: true } }, { l: 'Gym, five times a week, some day', v: { size: 'big', cue: 'none', slip: 'quit', hard: true } },
];
function HabitLoop() {
  const [s, setS] = useState(HABITS[1].v); const [seed, setSeed] = useState(4); const c = useClock({ rate: 8, max: 84 });
  const run = useMemo(() => habitRun(s, seed), [s, seed]); const d = Math.floor(clamp(c.t, 0, 84)); const seen = run.slice(0, d); const last = seen[seen.length - 1]; const doneN = seen.filter((x) => x.done).length; const over = d >= 84; const quitDay = run.find((x) => x.quit)?.d;
  const many = useMemo(() => { const r = Array.from({ length: 100 }, (_, i) => habitRun(s, i + 1)[83]); return { hab: r.filter((x) => x.auto >= 0.8 && !x.quit).length, quit: r.filter((x) => x.quit).length }; }, [s]);
  const set = (k: Partial<typeof s>) => { setS((o) => ({ ...o, ...k })); c.reset(); };
  return (
    <Frame id="habit-loop" title="Twelve weeks of a new habit" sub="Choose the habit, its cue and what happens after a miss, then press play. A teaching model set on a median of 66 days to 95% of the plateau; real people took 18 to 254 days." src={['pl-lally', 'pl-habitrev']}>
      <Presets items={HABITS} onPick={(v) => { setS(v); c.reset(); }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Size" value={s.size} onChange={(v) => set({ size: v })} options={[{ v: 'tiny', l: '1 minute' }, { v: 'fair', l: '10 minutes' }, { v: 'big', l: 'An hour' }]} />
        <Segmented label="Cue" value={s.cue} onChange={(v) => set({ cue: v })} options={[{ v: 'event', l: 'After an event' }, { v: 'clock', l: 'Alarm' }, { v: 'none', l: 'None' }]} />
        <Segmented label="After a miss" value={s.slip} onChange={(v) => set({ slip: v })} options={[{ v: 'on', l: 'Just go on' }, { v: 'double', l: 'Make up for it' }, { v: 'quit', l: '“I failed”' }]} />
        <Toggle label="A bad week in week 6" hint="Travel, a sick child, night shifts" on={s.hard} onChange={(v) => set({ hard: v })} />
      </div>
      <div className="mt-3"><Trend title={`How automatic the habit is: ${Math.round((last?.auto ?? 0) * 100)}% on day ${d}`} x={[0, 84]} y={[0, 100]} xLabel="day" yLabel="how automatic, %" xTicks={[0, 14, 28, 42, 56, 70, 84]} yTicks={[0, 25, 50, 75, 100]} h={190} now={d} marks={s.hard ? [{ t: 39, label: 'bad week', hue: 38 }] : []}
        series={[{ name: 'never missed', hue: 212, dash: true, pts: Array.from({ length: 43 }, (_, i) => [i * 2, 100 * autoAt(i * 2)]) }, { name: 'this person', hue: 150, pts: [[0, 0], ...seen.map((x) => [x.d, 100 * x.auto] as [number, number])] }]} /></div>
      <Key items={[{ label: 'this person', hue: 150 }, { label: 'average course, no day missed', hue: 212, dash: true }]} />
      <svg viewBox="0 0 360 76" className="mt-2 h-auto w-full" role="img" aria-label={`${doneN} of ${d} days done`}>
        <title>{`${doneN} of ${d} days done`}</title>
        {run.map((x, i) => { const w = Math.floor(i / 7), k = i % 7; const vis = i < d; return <rect key={x.d} x={14 + w * 28.2} y={4 + k * 10} width={24} height={8} rx={2} fill={vis && x.done ? GREEN : 'currentColor'} fillOpacity={vis ? (x.done ? 0.9 : 0.35) : 0.07} />; })}
      </svg>
      <p className="mb-2 text-xs text-muted-foreground">One column is one week. Green: done. Gray: missed.</p>
      <div className="flex flex-wrap items-center gap-2"><PlayBar c={c} label="Play 12 weeks" /><Next onClick={() => { setSeed((v) => v + 1); c.reset(); }} /></div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Day" value={d} /><Stat label="Days done" value={doneN} /><Stat label="Automatic" value={`${Math.round((last?.auto ?? 0) * 100)}%`} /></div>
      {over && <div className="mt-3"><Verdict tone={quitDay ? 'stop' : (last?.auto ?? 0) >= 0.8 ? 'ok' : 'warn'} title={quitDay ? `Stopped on day ${quitDay}, after two misses in a row` : (last?.auto ?? 0) >= 0.8 ? 'It runs by itself now' : 'Still an effort each day'}>{quitDay ? 'The misses did not end the habit. The story told about them did. Plan the restart before the first miss.' : s.cue === 'none' ? 'Without a cue each day needs a new decision. Tie it to something that already happens.' : s.size === 'big' ? 'An hour a day fails on busy days. Keep a 5-minute version for those.' : 'Single missed days hardly move the curve. Coming back the next day is the skill.'}</Verdict></div>}
      <p className="mt-2 text-sm text-muted-foreground">Same choices, 100 simulated people: {many.hab} have a firm habit after 12 weeks, {many.quit} have stopped.</p>
    </Frame>
  );
}

/* ───────────── 2c. weight over the years ───────────── */
function Regain() {
  const [start, setStart] = useState(100); const [loss, setLoss] = useState(10); const [k, setK] = useState<Keep>({ contact: true, move: false, weigh: true, drug: 'none' }); const [yr, setYr] = useState(5);
  const bare: Keep = { contact: false, move: false, weigh: false, drug: k.drug === 'stay' ? 'stop' : k.drug }; const line = (q: Keep) => Array.from({ length: 73 }, (_, m) => [m / 12, weightAt(start, loss, q, m)] as [number, number]);
  const w = weightAt(start, loss, k, 12 + yr * 12); const lost = (start * loss) / 100; const kept = clamp((100 * (start - w)) / Math.max(0.1, lost), 0, 100); const pct = (100 * (start - w)) / start; const lo = Math.floor((start - lost - 4) / 5) * 5, hi = Math.ceil((start + 2) / 5) * 5;
  const set = (x: Partial<Keep>) => setK((o) => ({ ...o, ...x }));
  return (
    <Frame id="regain" title="After the diet: five more years" sub="One year of losing weight, then five of living. Averages from trials in adults, joined by a teaching model; single people differ widely." src={['pl-regain', 'pl-lookahead', 'pl-stopdrug']}>
      <Presets items={[{ l: 'Diet, then nothing', v: { contact: false, move: false, weigh: false, drug: 'none' as const } }, { l: 'Diet, then support', v: { contact: true, move: true, weigh: true, drug: 'none' as const } }, { l: 'Drug stopped at 1 year', v: { contact: false, move: false, weigh: false, drug: 'stop' as const } }]} onPick={(v) => { setK(v); setLoss(v.drug === 'none' ? 10 : 15); }} />
      <Trend title={`Weight over 6 years: ${w.toFixed(1)} kg, ${yr} years after the program`} x={[0, 6]} y={[lo, hi]} xLabel="years" yLabel="weight, kg" xTicks={[0, 1, 2, 3, 4, 5, 6]} now={1 + yr} marks={[{ t: 1, label: k.drug === 'stop' ? 'drug stopped' : k.drug === 'stay' ? 'drug goes on' : 'program ends', hue: 38 }]}
        series={[{ name: 'no support', hue: 350, dash: true, pts: line(bare) }, { name: 'this plan', hue: 150, pts: line(k) }]} />
      <Key items={[{ label: 'this plan', hue: 150 }, { label: 'left alone after year 1', hue: 350, dash: true }]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Starting weight" value={start} min={60} max={180} unit=" kg" hint={`${Math.round(start * 2.205)} lb`} onChange={setStart} /><Slider label="Lost in year 1" value={loss} min={3} max={20} unit="%" onChange={setLoss} />
        <Slider label="Look at year" value={yr} min={1} max={5} unit=" years after" onChange={setYr} />
        <Segmented label="Weight-loss drug" value={k.drug} onChange={(v) => set({ drug: v })} options={[{ v: 'none', l: 'None' }, { v: 'stop', l: 'Stopped' }, { v: 'stay', l: 'Goes on' }]} />
        <Toggle label="Contact every month" on={k.contact} onChange={(v) => set({ contact: v })} /><Toggle label="Moves over 250 minutes a week" on={k.move} onChange={(v) => set({ move: v })} /><Toggle label="Weighs once a week" on={k.weigh} onChange={(v) => set({ weigh: v })} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label={`Weight, ${yr} y after`} value={`${w.toFixed(1)} kg`} /><Stat label="Loss still kept" value={`${Math.round(kept)}%`} /><Stat label="Below the start" value={`${pct.toFixed(1)}%`} /></div>
      <div className="mt-3"><Verdict tone={pct >= 5 ? 'ok' : pct >= 2 ? 'warn' : 'info'} title={pct >= 5 ? 'Still 5% or more below the start: enough to help glucose and pressure' : 'Most of the loss has come back'}>{k.drug === 'stay' ? 'Drawn flat as an assumption: the drug works while it is taken. The question for the visit is how long, at what cost, and what follows.' : k.drug === 'stop' ? 'After stopping, weight came back at 0.4 kg a month on average, faster than after a behavior program. Plan the stop as carefully as the start.' : `The body pulls back: it now burns about ${Math.round(lost * 20)} to ${Math.round(lost * 30)} kcal a day less, and appetite rises by about ${Math.round(lost * 100)} kcal a day. That is biology, not weak will.`}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 3a. the sick-day card and three days of flu ───────────── */
function SickCard() {
  const [pid, setPid] = useState(PEOPLE[0].id); const p: Person = PEOPLE.find((x) => x.id === pid) ?? PEOPLE[0]; const [drugs, setDrugs] = useState<string[]>(PEOPLE[0].drugs); const [sips, setSips] = useState(true); const [pause, setPause] = useState(true); const c = useClock({ rate: 6, max: 72 });
  const run = useMemo(() => flu(p, drugs, { sips, pause }, 3), [p, drugs, sips, pause]); const h = Math.floor(clamp(c.t, 0, 72)); const at = run[h] ?? run[0]; const seen = run.slice(0, h + 1); const k = card(drugs);
  const stools = seen.filter((x) => x.stool).length, vomits = seen.filter((x) => x.vomit).length; const peak = Math.max(...run.map((x) => x.dry)), strain = Math.max(...run.map((x) => x.kidney)); const over = h >= 72; const can = DRUGS.filter((d) => !p.child || d.child); const hf = drugs.includes('diuretic');
  const load = (id: string) => { const q = PEOPLE.find((x) => x.id === id) ?? PEOPLE[0]; setPid(q.id); setDrugs(q.drugs); c.reset(); };
  const rows = [{ t: 'Never stop', d: k.never, cls: 'border-emerald-500/50 bg-emerald-500/10' }, { t: 'Pause while you cannot eat and drink', d: k.pause, cls: 'border-amber-500/50 bg-amber-500/10' }, { t: 'Call the same day about', d: k.call, cls: 'border-sky-500/50 bg-sky-500/10' }, { t: 'Just go on', d: k.keep, cls: '' }].filter((r) => r.d.length);
  return (
    <Frame id="sick-card" title="One card, three days of stomach flu" sub="Pick the person and the drugs. The card writes itself. Then run the illness against it. The curves are a teaching model: no trial has shown that pausing drugs prevents kidney injury." src={['pl-sad24', 'pl-sadscope', 'pl-cdcfluid', 'pl-kdigo']}>
      <Presets label="Who:" items={PEOPLE.map((x) => ({ l: x.name, v: x.id }))} onPick={load} />
      <p className="mb-2 text-sm text-muted-foreground">{p.who}</p>
      <div className="mb-3 flex flex-wrap gap-1.5">{can.map((d) => <Chip key={d.id} on={drugs.includes(d.id)} onClick={() => { setDrugs((o) => (o.includes(d.id) ? o.filter((x) => x !== d.id) : [...o, d.id])); c.reset(); }}>{d.name}</Chip>)}</div>
      <div className="rounded-2xl border-2 border-dashed p-3">
        <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">Sick-day card: {p.name}</span><span className="text-xs text-muted-foreground">{p.kg} kg</span></div>
        {rows.map((r) => <div key={r.t} className={cn('mt-2 rounded-xl border p-2.5 text-sm', r.cls)}><div className="font-semibold">{r.t}</div><ul className="mt-0.5 space-y-0.5">{r.d.map((d) => <li key={d.id}><span className="font-medium">{d.name}.</span> {d.say}</li>)}</ul></div>)}
        {!drugs.length && <p className="mt-2 text-sm text-muted-foreground">No daily drugs: the card holds only drinks and phone numbers.</p>}
        <div className="mt-2 rounded-xl border p-2.5 text-sm"><div className="font-semibold">Drink</div>{p.child ? `Rehydration solution, 5 mL at a time. For each watery stool ${lossFluid(p.kg, true, 1, 0)} mL more, for each vomit ${lossFluid(p.kg, true, 0, 1)} mL. Normal food as soon as it stays down. No soda, no juice.` : `Small sips all day, about ${(dayFluid(p.kg) / 1000).toFixed(1)} L in 24 hours plus a cup for each watery stool.${hf ? ' With heart failure, agree the amount with the clinic.' : ''}`}</div>
        {p.weak && <div className="mt-2 rounded-xl border border-rose-500/50 bg-rose-500/10 p-2.5 text-sm"><span className="font-semibold">Fever 100.4 °F (38.0 °C) or more:</span> call the transplant center now, day or night.</div>}
        <div className="mt-2 rounded-xl border p-2.5 text-sm"><div className="font-semibold">Call</div>Cannot keep drinks down, hardly any urine, very sleepy or confused, blood in the stool.</div>
        {k.pause.length > 0 && <div className="mt-2 text-sm"><span className="font-semibold">Start again:</span> after 24 to 48 hours of normal eating and drinking. Date: ______ Not sure? Call.</div>}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2"><Toggle label="Small sips from the first hour" on={sips} onChange={(v) => { setSips(v); c.reset(); }} /><Toggle label="Uses the card and pauses" hint="From hour 5" on={pause} onChange={(v) => { setPause(v); c.reset(); }} /></div>
      <div className="mt-3"><Trend title={`Water lost at hour ${h}: ${at.dry.toFixed(1)}% of body weight`} x={[0, 72]} y={[0, 12]} xLabel="hours" yLabel="water lost, % of weight" xTicks={[0, 12, 24, 36, 48, 60, 72]} yTicks={[0, 3, 6, 9, 12]} h={170} now={h} band={{ lo: 0, hi: 3, label: 'little or none' }} marks={[{ t: 47, label: 'eats again', hue: 150 }]} series={[{ name: 'water lost', hue: 212, pts: seen.map((x) => [x.h, x.dry]) }]} /></div>
      <svg viewBox="0 0 360 62" className="h-auto w-full" role="img" aria-label={`${stools} watery stools, ${vomits} vomits, kidney strain ${Math.round(at.kidney)} of 100`}>
        <title>{`${stools} watery stools and ${vomits} vomits so far; kidney strain ${Math.round(at.kidney)} of 100`}</title>
        <text x={4} y={12} fontSize={10} fill="currentColor">vomit</text><text x={4} y={27} fontSize={10} fill="currentColor">stool</text><text x={4} y={48} fontSize={10} fill="currentColor">kidney</text><text x={4} y={59} fontSize={10} fill="currentColor">strain</text>
        {seen.map((x) => { const q = 40 + (x.h / 72) * 306; return <g key={x.h}>{x.vomit > 0 && <circle cx={q} cy={9} r={3} fill={AMBER} />}{x.stool > 0 && <rect x={q - 2.5} y={20} width={5} height={7} rx={1} fill={BLUE} />}</g>; })}
        <rect x={40} y={42} width={306} height={12} rx={6} fill="currentColor" fillOpacity={0.1} /><rect x={40} y={42} width={Math.max(2, 3.06 * clamp(at.kidney, 0, 100))} height={12} rx={6} fill={at.kidney > 60 ? RED : at.kidney > 30 ? AMBER : GREEN} />
      </svg>
      <div className="mt-1"><PlayBar c={c} label="Play 72 hours" /></div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Hour" value={h} /><Stat label="Water lost" value={`${at.dry.toFixed(1)}%`} /><Stat label="Kidney strain" value={Math.round(at.kidney)} /></div>
      {over && <div className="mt-3"><Verdict tone={peak > 6 || strain > 60 ? 'stop' : peak > 3 || strain > 30 ? 'warn' : 'ok'} title={`Worst point: ${peak.toFixed(1)}% of weight lost (${dryBand(peak)}), strain ${Math.round(strain)}`}>{!sips ? 'Drinking did most of the harm or good here. Sips from the first hour matter more than any tablet rule.' : pause && k.pause.length ? 'Drinks held the volume, and the paused drugs were out of the way.' : k.pause.length ? 'The drinks held the volume, but the drugs went on acting on a dry kidney.' : 'Drinks held the volume. Nothing on this list had to be paused.'}{k.never.length ? ` ${k.never.map((d) => d.name).join(' and ')} went on through all of it.` : ''}{pause && k.pause.length ? ' Hour 72 is the moment most cards fail: write the restart date now.' : ''}</Verdict></div>}
    </Frame>
  );
}

/* ───────────── 3b. steroid cover ───────────── */
type Ill = 'well' | 'cold' | 'fever' | 'vomit' | 'op';
function SteroidStress() {
  const [age, setAge] = useState(7); const [kg, setKg] = useState(kgAt(7)); const [ill, setIll] = useState<Ill>('fever'); const [temp, setTemp] = useState(38.8);
  const a = bsa(kg); const child = age < 18; const day = child ? r1(12 * a) : 20; const f = ill === 'fever' ? feverFactor(temp) : 1; const uk = child ? sickDoseChild(kg) : { day: 40, each: 10 }; const shot = shotUS(age), shotB = shotUK(age); const inject = ill === 'vomit' || ill === 'op'; const more = ill === 'fever' && f > 1;
  const usual = [{ h: 7, mg: day * 0.5 }, { h: 12, mg: day * 0.25 }, { h: 17, mg: day * 0.25 }]; const doses = inject ? [{ h: 8, mg: shot }] : usual.map((d) => ({ h: d.h, mg: d.mg * f }));
  const T = Array.from({ length: 97 }, (_, i) => i / 4); const need = ill === 'well' || ill === 'cold' || (ill === 'fever' && f === 1) ? 0 : inject ? 2 : 1;
  const setA = (v: number) => { setAge(v); setKg(kgAt(v)); }; const lb = age < 1 ? 'under 1 year' : `${age} year${age === 1 ? '' : 's'}`;
  return (
    <Frame id="steroid-stress" title="Cover for the missing stress hormone" sub="For a person whose adrenal glands cannot answer: primary adrenal insufficiency, congenital adrenal hyperplasia, long steroid treatment. The curve is a teaching model of cortisol over one day." src={['pl-pai16', 'pl-cah', 'pl-bsped', 'pl-ukadult']}>
      <Presets items={[{ l: 'Toddler, throwing up', v: { a: 2, i: 'vomit' as Ill, t: 38 } }, { l: 'Girl, 7, 101.8 °F', v: { a: 7, i: 'fever' as Ill, t: 38.8 } }, { l: 'Man, 45, 39.4 °C', v: { a: 45, i: 'fever' as Ill, t: 39.4 } }, { l: 'Boy, 15, exam week', v: { a: 15, i: 'well' as Ill, t: 37 } }]} onPick={(v) => { setA(v.a); setIll(v.i); setTemp(Math.max(37.5, v.t)); }} />
      <Segmented value={ill} onChange={setIll} label="Today" options={[{ v: 'well', l: 'Well, exam, sport' }, { v: 'cold', l: 'Cold, no fever' }, { v: 'fever', l: 'Fever' }, { v: 'vomit', l: 'Cannot keep it down' }, { v: 'op', l: 'Surgery, big injury' }]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Age" value={age} min={0} max={80} unit=" years" onChange={setA} /><Slider label="Weight" value={kg} min={3} max={120} unit=" kg" hint={`Body surface ${a.toFixed(2)} m² from weight`} onChange={setKg} />{ill === 'fever' && <Slider label="Temperature" value={temp} min={37.5} max={41} step={0.1} unit=" °C" hint={`${(temp * 1.8 + 32).toFixed(1)} °F`} onChange={setTemp} />}</div>
      <div className="mt-3"><Trend title="Cortisol over one day: what a healthy gland makes and what this plan gives" x={[0, 24]} y={[0, 14]} xLabel="hour of the day" yLabel="cortisol, relative" xTicks={[0, 4, 8, 12, 16, 20, 24]} yTicks={[]} h={180} marks={inject ? [{ t: 8, label: 'injection', hue: 350 }] : usual.map((d, i) => ({ t: d.h, label: i === 0 ? 'morning' : i === 1 ? 'noon' : 'late day', hue: 262 }))} series={[{ name: 'healthy gland', hue: 212, dash: true, pts: T.map((t) => [t, ownCortisol(t, need as 0 | 1 | 2)]) }, { name: 'this plan', hue: 150, pts: T.map((t) => [t, cortisol(doses, a, t)]) }]} /></div>
      <Key items={[{ label: 'healthy gland in the same state', hue: 212, dash: true }, { label: 'this plan', hue: 150 }]} />
      <div className="mt-3 grid items-center gap-3 sm:grid-cols-[1fr_170px]">
        <div aria-live="polite">{inject ? <Verdict tone="stop" title={`Hydrocortisone ${shot} mg into the muscle, then the emergency room`}>{ill === 'op' ? 'Surgery and major injury need cover by injection. The team repeats it. ' : 'Tablets that do not stay down do not work. Do not wait for the clinic to call back. '}UK table for this age: {shotB} mg{shotB === shot ? ', the same' : ''}. In doubt, inject: a dose that was not needed does far less harm than a missing one.</Verdict>
          : more ? <Verdict tone="warn" title={`Take ${f === 2 ? 'double' : 'triple'}: ${r1(day * f)} mg over the day, for 2 to 3 days`}>Usual {day} mg a day × {f}. Then straight back to the usual dose, with no taper. {child ? `UK children: 30 mg/m² a day, here ${uk.day} mg, as ${uk.each} mg every 6 hours.` : 'UK adults: 20 mg at once, then 10 mg every 6 hours (40 mg a day).'}{temp <= 38.5 ? ' The guideline for congenital adrenal hyperplasia starts at 38.5 °C.' : ''}</Verdict>
            : <Verdict tone="ok" title={`Usual dose: ${day} mg a day in three parts`}>{ill === 'well' ? 'Exams, worry and ordinary sport need no extra dose. Extra tablets on many days add up to too much steroid.' : ill === 'cold' ? 'A cold without fever needs no extra. Measure the temperature and keep the card near.' : '38.0 °C or less: usual dose. Measure again later today.'}</Verdict>}
          <p className="mt-2 text-xs text-muted-foreground">{child ? `Usual dose here: 12 mg/m² a day (range 10 to 15) × ${a.toFixed(2)} m².` : 'Usual dose here: 20 mg a day (range 15 to 25).'} The written plan of the person’s own endocrine team comes first.</p>
        </div>
        <svg viewBox="0 0 170 100" className="mx-auto h-auto w-full max-w-[220px]" role="img" aria-label={`Emergency injection for ${lb}: ${shot} mg`}>
          <title>{`Emergency injection for ${lb}: ${shot} mg in the US table, ${shotB} mg in the UK table`}</title>
          <text x={85} y={13} textAnchor="middle" fontSize={11} fontWeight={600} fill="currentColor">{`Emergency kit, ${lb}`}</text>
          <rect x={34} y={28} width={96} height={24} rx={4} fill="none" stroke="currentColor" strokeWidth={1.5} /><rect x={35} y={29.5} width={0.94 * shot} height={21} rx={3} fill={inject ? RED : GREEN} fillOpacity={0.75} />
          <line x1={8} x2={34} y1={40} y2={40} stroke="currentColor" strokeWidth={1.5} /><line x1={130} x2={156} y1={40} y2={40} stroke="currentColor" strokeWidth={5} strokeOpacity={0.5} /><line x1={157} x2={157} y1={28} y2={52} stroke="currentColor" strokeWidth={3} />
          {[25, 50, 100].map((m) => <g key={m}><line x1={35 + 0.94 * m} x2={35 + 0.94 * m} y1={52} y2={57} stroke="currentColor" /><text x={35 + 0.94 * m} y={68} textAnchor="middle" fontSize={11} fill="currentColor">{m}</text></g>)}
          <text x={85} y={90} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{`${shot} mg (UK ${shotB} mg)`}</text>
        </svg>
      </div>
    </Frame>
  );
}

/* ───────────── 3c. seven days without power ───────────── */
const NOT: { id: string; pack: string; why: string }[] = [
  { id: 'x-garage', pack: 'Generator in the garage, door open', why: 'Carbon monoxide kills in a garage, open door or not. At least 20 feet from any window or door.' },
  { id: 'x-ice', pack: 'Insulin pressed against ice packs', why: 'Frozen insulin is thrown away. Room temperature is safer than ice.' },
  { id: 'x-car', pack: 'Spare inhalers in the parked car', why: 'Inhalers and epinephrine pens fail in a hot car.' },
];
function StormKit() {
  const [seed, setSeed] = useState(3); const fam = useMemo(() => family(seed), [seed]); const [packed, setPacked] = useState<string[]>([]); const [gal, setGal] = useState(7); const [guess, setGuess] = useState<string | null>(null); const c = useClock({ rate: 14, max: 168 }); const [score, setScore] = useState({ n: 0, ok: 0 });
  const h = Math.floor(clamp(c.t, 0, 168)); const first = firstFail(fam); const wet = water(fam.n, 7); const traps = [NOT[seed % 3], NOT[(seed + 1) % 3]]; const opts = [...fam.needs.map((n) => ({ id: n.id, pack: n.pack })), ...traps].sort((a, b) => a.pack.localeCompare(b.pack)); const started = c.t > 0; const over = h >= 168;
  const rows = fam.needs.map((n) => ({ ...n, end: lasts(n, packed.includes(n.id)) })); const dryAt = Math.floor((gal / fam.n) * 24); const failed = rows.filter((r) => r.end < 168); const bad = traps.filter((t) => packed.includes(t.id)); const X = (t: number) => 8 + (clamp(t, 0, 168) / 168) * 344;
  const next = () => { setSeed((s) => s + 1); setPacked([]); setGal(7); setGuess(null); c.reset(); };
  const bars = [...rows.map((r) => ({ id: r.id, l: `${r.what} (${r.who})`, end: r.end })), { id: 'fridge', l: 'Food in the closed fridge', end: 4 }, { id: 'water', l: `Water: ${gal} gallons for ${fam.n}`, end: dryAt }];
  return (
    <Frame id="storm-kit" title="Seven days without power" sub="A generated Florida family, two days before landfall. Name what fails first, pack, then let the storm come." src={['pl-insulin-store', 'pl-outage', 'pl-fl-shelter', 'pl-fl-refill', 'pl-fl-kit']}>
      <p className="text-sm font-medium">{fam.name.charAt(0).toUpperCase() + fam.name.slice(1)}: {fam.people.join('; ')}</p>
      <ul className="mb-3 mt-1 flex flex-wrap gap-1.5 text-xs">{fam.needs.map((n) => <li key={n.id} className="rounded-full bg-muted px-2.5 py-1">{n.what} <span className="text-muted-foreground">({n.who})</span></li>)}</ul>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">With nothing packed, what stops first?</span><span className="shrink-0 text-xs text-muted-foreground">{score.ok} of {score.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">{fam.needs.map((n) => { const right = n.hours === first.hours; return <Chip key={n.id} on={guess === n.id} disabled={!!guess} tone={guess ? (right ? 'right' : guess === n.id ? 'wrong' : undefined) : undefined} onClick={() => { setGuess(n.id); setScore((s) => ({ n: s.n + 1, ok: s.ok + (right ? 1 : 0) })); }}>{n.what}</Chip>; })}</div>
      {guess && <>
        <p className="mt-2 text-sm" aria-live="polite"><span className="font-medium">{first.what}: {span(first.hours)}.</span> {first.why}</p>
        <div className="mt-3 text-sm font-medium">Pack</div>
        <div className="mt-1 grid gap-1.5 sm:grid-cols-2">{opts.map((o) => <Chip key={o.id} on={packed.includes(o.id)} disabled={started} onClick={() => setPacked((p) => (p.includes(o.id) ? p.filter((x) => x !== o.id) : [...p, o.id]))}>{packed.includes(o.id) ? '✓ ' : ''}{o.pack}</Chip>)}</div>
        <div className="mt-3"><Slider label="Water" value={gal} min={0} max={40} unit=" gallons" hint={`1 gallon a person a day: ${fam.n} × 7 = ${wet}`} onChange={(v) => { if (!started) setGal(v); }} /></div>
        <svg viewBox={`0 0 360 ${bars.length * 34 + 26}`} className="mt-3 h-auto w-full" role="img" aria-label={`Hour ${h} of 168`}>
          <title>{`Day ${Math.min(7, Math.floor(h / 24) + 1)} of 7: what still works`}</title>
          {bars.map((b, i) => { const y = i * 34; const end = Math.min(168, b.end); const dead = started && h >= b.end; const full = b.end >= 168; return <g key={b.id}><text x={8} y={y + 12} fontSize={11} fill="currentColor">{b.l}</text>{(full || dead) && <text x={352} y={y + 12} textAnchor="end" fontSize={10} fontWeight={700} fill={full ? GREEN : RED}>{full ? 'all week' : span(b.end)}</text>}<rect x={8} y={y + 17} width={344} height={9} rx={4.5} fill="currentColor" fillOpacity={0.1} />{end > 0 && <rect x={8} y={y + 17} width={Math.max(3, X(end) - 8)} height={9} rx={4.5} fill={full ? GREEN : AMBER} fillOpacity={dead ? 0.4 : 0.85} />}</g>; })}
          {started && <line x1={X(h)} x2={X(h)} y1={0} y2={bars.length * 34} stroke={RED} strokeWidth={1.5} strokeOpacity={0.5} />}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((d) => <text key={d} x={X(d * 24)} y={bars.length * 34 + 10} textAnchor={d === 0 ? 'start' : d === 7 ? 'end' : 'middle'} fontSize={11} fill="currentColor">{d}</text>)}
          <text x={180} y={bars.length * 34 + 23} textAnchor="middle" fontSize={11} fill="currentColor">days without power</text>
        </svg>
        <div className="mt-2 flex flex-wrap gap-2"><PlayBar c={c} label="Power goes out" /><Next onClick={next}>Next family</Next></div>
        {over && <div className="mt-3"><Verdict tone={bad.length || failed.length > 1 ? 'stop' : failed.length || gal < wet ? 'warn' : 'ok'} title={failed.length ? `${failed.length} thing${failed.length === 1 ? '' : 's'} did not last: ${failed.map((r) => r.what).join(', ')}` : bad.length ? 'It lasted, with a danger in the kit' : gal < wet ? 'Everything medical lasted. The water did not' : 'A week without power, and nobody went without'}>
          {bad.map((b) => <p key={b.id} className="mb-1"><span className="font-medium">{b.pack}:</span> {b.why}</p>)}
          {failed.map((r) => <p key={r.id} className="mb-1"><span className="font-medium">{r.what}:</span> {r.why}</p>)}
          {gal < wet && <p>Water ran out {dryAt < 24 ? 'on the first day' : `on day ${Math.floor(dryAt / 24) + 1}`}. Plan {wet} gallons.</p>}
          {!failed.length && !bad.length && gal >= wet && <p>Now put the same list in the chart, with a review date in May, before the season.</p>}
        </Verdict></div>}
      </>}
      <p className="mt-3 text-sm text-muted-foreground">Living with insulin through all of this: <Go id="dm-living">diabetes, day by day</Go>.</p>
    </Frame>
  );
}


export const TOOLS_PL: Record<string, () => ReactElement> = {
  'teach-back': () => <TeachBack />,
  'goal-maker': () => <GoalMaker />,
  'plain-words': () => <PlainWords />,
  'visit-agenda': () => <VisitAgenda />,
  'step-curve': () => <StepCurve />,
  'habit-loop': () => <HabitLoop />,
  'regain': () => <Regain />,
  'sick-card': () => <SickCard />,
  'steroid-stress': () => <SteroidStress />,
  'storm-kit': () => <StormKit />,
};
