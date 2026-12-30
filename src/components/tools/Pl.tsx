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
  DRUGS, FLAT, GOAL0, LEAFLETS, PALUCH, PEOPLE, SIT, TALKS, VISIT, WISHES, addTurn, agenda, autoAt, bsa, card, clamp, climb, cortisol, dayFluid, dryBand, family, feverFactor, firstFail, flu, goRule, grade, habitRun, keptShare, kgAt, lasts, lossFluid, metMin, missing, modEq, month, ownCortisol, r1, recall, sentence, shotUK, shotUS, sickDoseChild, span, stepGain, stepRisk, sure, visit, water, weightAt,
  type AgeBand, type Cue, type Keep, type Person, type Size, type Slip, type Slot,
} from '@/lib/clinical/pl';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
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
      {run > 0 && <div className="mt-2 grid max-w-xs grid-cols-7 gap-1" aria-hidden>{days.map((d, i) => <span key={i} className={cn('flex h-7 items-center justify-center rounded-md text-xs font-semibold', d === 1 ? 'bg-emerald-500/80 text-emerald-950' : d === 2 ? 'border border-dashed border-amber-500 text-amber-700 dark:text-amber-300' : 'bg-muted text-muted-foreground')}>{d === 1 ? '✓' : d === 2 ? '–' : ''}</span>)}</div>}
      {run > 0 && planned > hit && <p className="mt-2 text-xs text-muted-foreground">A dash is a missed day. Ask what got in the way and change the plan. A miss says something about the plan, not about the person.</p>}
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

/* PART2 */

export const TOOLS_PL: Record<string, () => ReactElement> = {
  'teach-back': () => <TeachBack />,
  'goal-maker': () => <GoalMaker />,
  'plain-words': () => <PlainWords />,
  'visit-agenda': () => <VisitAgenda />,
};
