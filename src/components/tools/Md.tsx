/* eslint-disable react-refresh/only-export-components */
import { useMemo, useRef, useState, type PointerEvent as RPE, type ReactElement, type ReactNode } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Trend, Key } from '@/components/care/Trend';
import { Timeline } from '@/components/care/Timeline';
import { Crowd } from '@/components/care/Crowd';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import * as M from '@/lib/clinical/md';

// Depression and safety.
const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}{tone === 'right' && ' ✓'}{tone === 'wrong' && ' ✗'}</button>;
}
function Presets<T>({ items, onPick, label = 'Try:' }: { items: { l: string; v: T }[]; onPick: (v: T) => void; label?: string }) {
  return <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">{label}</span>{items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}</div>;
}
function useQuiz<T extends string>(first = 1) {
  const [seed, setSeed] = useState(first); const [guess, setGuess] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, guess, n, ok, answer: (g: T, right: T) => { if (guess) return; setGuess(g); setN((v) => v + 1); if (g === right) setOk((v) => v + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
function Guess<T extends string>({ q, options, right, ask }: { q: ReturnType<typeof useQuiz<T>>; options: { v: T; l: string }[]; right: T; ask: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{ask}</span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">{options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (o.v === right ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}</div>
    </div>
  );
}
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;
const opts = <T extends string>(m: Record<T, string>) => (Object.keys(m) as T[]).map((v) => ({ v, l: m[v] }));

/* ───────────── 1a. PHQ-9 heat map ───────────── */
const SHADE = ['currentColor', 'hsl(45 85% 52%)', 'hsl(22 88% 52%)', 'hsl(350 72% 45%)'];
function HeatMap({ grid, weeks, onCell, pickedRow }: { grid: number[][]; weeks: number[]; onCell?: (v: number, i: number) => void; pickedRow?: number | null }) {
  const L = 104, cw = 42, ch = 21, top = 20; const totals = grid.map(M.total); const H = top + 9 * ch + 78;
  return (
    <svg viewBox={`0 0 360 ${H}`} className="h-auto w-full" role="img" aria-label="Nine symptoms by visit, scored 0 to 3">
      <title>Nine symptoms by visit, scored 0 to 3, with the total below</title>
      <g fontSize={11} fill="currentColor">
        <text x={L - 8} y={13} textAnchor="end" className="fill-muted-foreground">Week</text>
        {weeks.map((w, v) => <text key={w} x={L + v * cw + cw / 2} y={13} textAnchor="middle" className="fill-muted-foreground">{w}</text>)}
        {M.ITEMS.map((n, i) => (
          <g key={n}>
            <text x={L - 8} y={top + i * ch + 14.5} textAnchor="end" fontWeight={i === 8 || i === pickedRow ? 700 : 400}>{i === 8 ? 'Death thoughts' : n}</text>
            {grid.map((g, v) => (
              <g key={weeks[v]} onClick={onCell ? () => onCell(v, i) : undefined} style={onCell ? { cursor: 'pointer' } : undefined}>
                <rect x={L + v * cw + 1.5} y={top + i * ch + 1.5} width={cw - 3} height={ch - 3} rx={4} fill={SHADE[g[i]]} fillOpacity={g[i] ? 0.9 : 0.09} stroke={i === 8 && g[i] > 0 ? 'hsl(350 80% 50%)' : 'none'} strokeWidth={2.5} />
                <text x={L + v * cw + cw / 2} y={top + i * ch + 14.5} textAnchor="middle" fontWeight={600} fill={g[i] >= 2 ? 'hsl(0 0% 100%)' : g[i] === 1 ? 'hsl(30 60% 12%)' : 'currentColor'} fillOpacity={g[i] ? 1 : 0.5}>{g[i]}</text>
              </g>
            ))}
          </g>
        ))}
        <text x={L - 8} y={top + 9 * ch + 40} textAnchor="end" fontWeight={700}>Total</text>
        {totals.map((t, v) => { const b = M.bandOf(t); const h = 4 + (t / 27) * 44; const y = top + 9 * ch + 56; return <g key={weeks[v]}><rect x={L + v * cw + 7} y={y - h} width={cw - 14} height={h} rx={3} fill={`hsl(${b.hue} 65% 45%)`} /><text x={L + v * cw + cw / 2} y={y + 14} textAnchor="middle" fontSize={13} fontWeight={700}>{t}</text></g>; })}
      </g>
    </svg>
  );
}
function PhqReader() {
  const [mode, setMode] = useState<'read' | 'fill'>('read'); const q = useQuiz<M.Status>(3); const r = useMemo(() => M.makeRecord(q.seed), [q.seed]);
  const [safe, setSafe] = useState<'yes' | 'no' | null>(null); const [own, setOwn] = useState<number[]>([2, 2, 3, 2, 1, 1, 2, 0, 0]); const [was, setWas] = useState(18);
  const next = () => { q.next(); setSafe(null); }; const done = q.guess !== null && safe !== null;
  const t0 = r.totals[0], t5 = r.totals[5]; const t = M.total(own); const b = M.bandOf(t); const st = M.statusOf(was, t);
  return (
    <Frame id="phq-reader" title="Reading six visits of PHQ-9" sub="Each row is one symptom under a short name of our own. Darker is more often. The records are made up." src={['md-phq9', 'md-mcid', 'md-canmat']}>
      <div className="mb-3"><Segmented label="Mode" value={mode} options={[{ v: 'read', l: 'Read a record' }, { v: 'fill', l: 'Score one visit' }]} onChange={setMode} /></div>
      {mode === 'read' ? (
        <>
          <p className="mb-1 text-sm font-medium">{r.name}. Treatment began in week 0.</p>
          <HeatMap grid={r.grid} weeks={M.VISIT_WEEKS} pickedRow={done ? r.stuck : null} />
          <div className="mt-3 space-y-3">
            <Guess q={q} options={opts(M.STATUS_NAME)} right={r.status} ask="Week 24 against week 0: what is it?" />
            <div><div className="mb-1.5 text-sm font-medium">Did any visit need a safety talk that same day?</div><div className="flex gap-1.5">{(['yes', 'no'] as const).map((v) => <Chip key={v} on={safe === v} disabled={safe !== null} tone={safe === null ? undefined : (v === 'yes') === r.alert ? 'right' : safe === v ? 'wrong' : undefined} onClick={() => setSafe(v)}>{v === 'yes' ? 'Yes' : 'No'}</Chip>)}</div></div>
            {done && (
              <div className="space-y-2">
                <Verdict tone={r.status === 'remission' || r.status === 'response' ? 'ok' : r.status === 'worse' ? 'stop' : 'warn'} title={`${t0} to ${t5}: ${M.STATUS_NAME[r.status]}`}>{t5 <= t0 ? `Down ${t0 - t5} points, ${Math.round(M.dropPct(t0, t5))}%.` : `Up ${t5 - t0} points.`} The rules: 5 points is a real change, half is a response, under 5 is remission. Band now: {M.bandOf(t5).name.toLowerCase()}. {r.status === 'noise' ? 'Six months without change means the plan should have changed at week 4.' : r.status === 'response' ? 'Not finished: raise, add or bring in therapy.' : r.status === 'remission' ? 'Mark the date and continue 6 to 12 months.' : 'Check diagnosis, doses taken and dose, then change the plan.'}</Verdict>
                {r.alert && <Verdict tone="stop" title={`Bottom row above 0 at week ${M.VISIT_WEEKS[r.grid.findIndex((g) => g[8] > 0)]}`}>Any answer above 0 needs a direct talk that day, whatever the total.</Verdict>}
                {r.stuck !== null && <Verdict tone="info" title={`${M.ITEMS[r.stuck]} is still ${r.grid[5][r.stuck]} of 3`}>The total hides it. Leftover symptoms raise the risk of relapse, so treat this one by name.</Verdict>}
              </div>
            )}
            <Next onClick={next}>Next record</Next>
          </div>
        </>
      ) : (
        <>
          <Slider label="Score at the start of treatment" value={was} min={5} max={27} onChange={setWas} />
          <div className="my-3 space-y-1.5">
            {M.ITEMS.map((n, i) => (
              <div key={n} className="flex items-center justify-between gap-2 text-sm"><span className={cn('min-w-0', i === 8 && 'font-semibold')}>{n}</span><span className="flex shrink-0 gap-1">{[0, 1, 2, 3].map((v) => <button key={v} type="button" aria-label={`${n}: ${v}`} aria-pressed={own[i] === v} onClick={() => setOwn((o) => o.map((x, k) => (k === i ? v : x)))} className={cn('h-8 w-9 rounded-lg border text-sm font-semibold', own[i] === v ? 'border-primary bg-primary/20' : 'text-muted-foreground hover:bg-muted')}>{v}</button>)}</span></div>
            ))}
          </div>
          <p className="mb-2 text-xs text-muted-foreground">Over the last 2 weeks. 0 not at all, 1 several days, 2 more than half the days, 3 nearly every day.</p>
          <svg viewBox="0 0 360 52" className="h-auto w-full" role="img" aria-label={`Total ${t}, ${b.name}`}>
            <title>{`Total ${t} on the scale of 0 to 27`}</title>
            {M.BANDS.map((x) => <g key={x.name}><rect x={10 + (x.lo / 28) * 340} y={16} width={((x.hi - x.lo + 1) / 28) * 340 - 2} height={14} rx={3} fill={`hsl(${x.hue} 65% 48%)`} fillOpacity={x === b ? 1 : 0.35} /><text x={10 + (x.lo / 28) * 340} y={44} fontSize={10.5} fill="currentColor">{x.lo}</text></g>)}
            <path d={`M${10 + ((t + 0.5) / 28) * 340},15 l-6,-10 h12 z`} fill="currentColor" />
          </svg>
          <div className="my-3 grid grid-cols-3 gap-2"><Stat label="Total" value={t} /><Stat label="Points down" value={was - t} /><Stat label="Change" value={`${Math.round(M.dropPct(was, t))}%`} /></div>
          <Verdict tone={own[8] > 0 ? 'stop' : t < 5 ? 'ok' : t < 10 ? 'info' : 'warn'} title={own[8] > 0 ? 'Talk about safety today' : `${b.name}. Against ${was}: ${M.STATUS_NAME[st].toLowerCase()}`}>{own[8] > 0 ? `The last item is above 0. The total of ${t} does not matter for this. ` : ''}{b.next}{own[0] < 2 && own[1] < 2 && t >= 10 ? ' Neither core symptom is present more than half the days, so major depression is less likely: look for sleep, pain or illness.' : ''}</Verdict>
        </>
      )}
    </Frame>
  );
}

/* ───────────── 1b. depression or a mimic ───────────── */
function MoodOrMimic() {
  const q = useQuiz<M.Dx>(2); const p = useMemo(() => M.makeMimic(q.seed), [q.seed]); const [asked, setAsked] = useState<M.Ask[]>([]);
  const next = () => { q.next(); setAsked([]); }; const show = (k: M.Ask) => asked.includes(k) || !!q.guess;
  return (
    <Frame id="mood-or-mimic" title="Depression, or something that looks like it?" sub="Same positive screen, five different stories. Ask as few questions as you need, then name it." src={['md-msd', 'md-bipolar', 'md-grief']}>
      <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted/60 p-3">
        <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden><circle cx="24" cy="17" r="9" fill="hsl(262 50% 60%)" /><path d="M7,46 C7,33 14,29 24,29 C34,29 41,33 41,46 Z" fill="hsl(262 50% 60%)" fillOpacity="0.7" /></svg>
        <div className="text-sm"><b>{p.who}</b>. “I am just so down.” PHQ-9 is {p.phq}, {M.bandOf(p.phq).name.toLowerCase()}.</div>
      </div>
      <div className="space-y-1.5">
        {M.ASKS.map((a) => (
          <button key={a.k} type="button" aria-expanded={show(a.k)} onClick={() => setAsked((s) => (s.includes(a.k) ? s : [...s, a.k]))} className={cn('w-full rounded-xl border px-3 py-2 text-left text-sm transition', show(a.k) ? 'bg-card' : 'hover:bg-muted', q.guess && a.k === p.tip && 'border-emerald-500 ring-2 ring-emerald-500')}>
            <span className="font-medium">{a.q}</span>{show(a.k) && <span className="mt-0.5 block text-muted-foreground">“{p.ans[a.k]}”</span>}{q.guess && a.k === p.tip && <span className="block text-xs font-semibold text-emerald-700 dark:text-emerald-300">This answer tips it</span>}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-3">
        <Guess q={q} options={opts(M.DX_NAME)} right={p.dx} ask={`Your answer after ${asked.length} question${asked.length === 1 ? '' : 's'}`} />
        {q.guess && <Verdict tone={q.guess === p.dx ? 'ok' : 'warn'} title={M.DX_NAME[p.dx]}>{p.why} <b>Next:</b> {p.next}{!asked.includes('highs') && ' You did not ask about past highs. Ask it every time, before any antidepressant.'}</Verdict>}
        <Next onClick={next} />
      </div>
    </Frame>
  );
}

/* ───────────── 1c. screening math ───────────── */
function ScreenMath() {
  const [prev, setPrev] = useState(10); const [v, setV] = useState('p9'); const s = M.SCREENS.find((x) => x.v === v) ?? M.SCREENS[0]; const m = M.screenMath(prev / 100, s.se, s.sp);
  const fn = Math.max(0, prev - Math.round(m.tp));
  return (
    <Frame id="screen-math" title="What does a positive screen mean?" sub="One hundred people fill in the form." src={['md-levis9', 'md-levis2', 'md-teen9']}>
      <Presets items={[{ l: 'Well visit, 7', v: 7 }, { l: 'General clinic, 10', v: 10 }, { l: 'Long-term illness clinic, 20', v: 20 }, { l: 'Asked for help, 40', v: 40 }]} onPick={setPrev} label="Out of 100:" />
      <Segmented label="Test" value={v} options={M.SCREENS.map((x) => ({ v: x.v, l: x.l }))} onChange={setV} />
      <div className="mt-3"><Slider label="People who truly have major depression" value={prev} min={1} max={50} unit=" of 100" onChange={setPrev} hint="The four settings above are round examples, not survey figures." /></div>
      <div className="my-3"><Crowd groups={[{ count: m.tp, label: 'positive, depressed', hue: 262 }, { count: m.fp, label: 'positive, not depressed', hue: 38 }, { count: fn, label: 'missed', hue: 350 }]} title={`Of 100 people: ${Math.round(m.tp)} true positives, ${Math.round(m.fp)} false positives, ${fn} missed`} /></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Sensitivity" value={`${M.round(s.se * 100, 1)}%`} /><Stat label="Specificity" value={`${M.round(s.sp * 100, 1)}%`} /><Stat label="Positive is right" value={`${Math.round(m.ppv * 100)}%`} tone={m.ppv < 0.5 ? AMBER : GREEN} /><Stat label="Negative is right" value={`${Math.round(m.npv * 100)}%`} tone={GREEN} /></div>
      <div className="mt-3"><Verdict tone="info" title={`${Math.round(m.tp + m.fp)} positives, ${Math.round(m.tp)} with depression`}>{m.tp.toFixed(1)} divided by {(m.tp + m.fp).toFixed(1)} is {Math.round(m.ppv * 100)}%. {m.ppv < 0.5 ? 'More than half of the positives do not have major depression: interview before you label or treat.' : 'Most positives are true, and an interview is still needed for highs, grief and illness.'} {s.note}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 2a. the first weeks ───────────── */
const TONE_ADD = 'low-dose aripiprazole';
function FirstEightWeeks() {
  const [who, setWho] = useState(0); const p = M.START_PTS[who]; const [plan, setPlan] = useState<M.Rx[]>([{ ...M.RX0, sert: 50 }]); const [end, setEnd] = useState(false);
  const i = plan.length - 1; const w = M.VISITS[i]; const rx = plan[i];
  const course = useMemo(() => M.firstWeeks(p, plan, w), [p, plan, w]); const now = course[course.length - 1];
  // weeks on the plan that ran up to this visit
  const ran = plan[Math.max(0, i - 1)]; let k = Math.max(0, i - 1); while (k > 0 && JSON.stringify(plan[k - 1]) === JSON.stringify(ran)) k--; const weeksSame = w - M.VISITS[k];
  const say = M.advise(p, w, now, i ? ran : rx, weeksSame); const last = i === M.VISITS.length - 1;
  const reset = (n: number) => { setWho(n); setPlan([{ ...M.RX0, sert: 50 }]); setEnd(false); };
  const set = (o: Partial<M.Rx>) => setPlan((a) => a.map((r, n) => (n === a.length - 1 ? { ...r, ...o } : r)));
  const changes = plan.map((r, n) => { const b = n ? plan[n - 1] : M.RX0; const t: string[] = []; if (r.sert !== b.sert) t.push(r.sert ? `sert ${r.sert}` : 'sert off'); if (r.bup !== b.bup) t.push(r.bup ? `bup ${r.bup}` : 'bup off'); if (r.therapy && !b.therapy) t.push('CBT'); if (r.add && !b.add) t.push('add-on'); return { t: M.VISITS[n], label: t.join(', ') }; }).filter((m) => m.label).slice(-4);
  return (
    <Frame id="first-eight-weeks" title="The first weeks of treatment" sub="A teaching model. On average about half respond and a third remit on a first drug, as in the guideline; each person here hides a different answer." src={['md-canmat', 'md-nice', 'md-vadose', 'md-bupropion']}>
      <Presets items={M.START_PTS.map((x, n) => ({ l: x.name, v: n }))} onPick={reset} label="Patient:" />
      <p className="mb-3 text-sm text-muted-foreground">{p.who} PHQ-9 {p.phq} at the start. No past highs, no thoughts of death.</p>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Week" value={w} /><Stat label="PHQ-9" value={now.phq} tone={now.phq < 5 ? GREEN : now.phq >= 15 ? RED : AMBER} /><Stat label="Stomach, restlessness" value={`${now.gut} of 10`} tone={now.gut >= 2.5 ? RED : undefined} /><Stat label="Sexual side effect" value={`${now.sex} of 10`} tone={now.sex >= 3 ? AMBER : undefined} />
      </div>
      <Trend h={226} x={[0, 16]} y={[0, 27]} xLabel="Weeks since the start" yLabel="PHQ-9, and side effects 0 to 10" title="PHQ-9 and side effects by week" band={{ lo: 0, hi: 4.5, label: 'remission' }} marks={changes} now={w} xTicks={[0, 2, 4, 8, 12, 16]}
        series={[{ name: 'half', pts: [[0, p.phq / 2], [16, p.phq / 2]], hue: 150, dash: true, faint: true }, { name: 'gut', pts: course.map((c) => [c.w, c.gut] as [number, number]), hue: 32 }, { name: 'sex', pts: course.map((c) => [c.w, c.sex] as [number, number]), hue: 325, dash: true }, { name: 'phq', pts: course.map((c) => [c.w, c.phq] as [number, number]), hue: 262, dots: true }]} />
      <Key items={[{ label: 'PHQ-9', hue: 262 }, { label: 'stomach, restlessness', hue: 32 }, { label: 'sexual', hue: 325, dash: true }, { label: 'half the start (response)', hue: 150, dash: true }]} />
      <div className="mt-3 space-y-2" aria-live="polite">{say.map((s) => <Verdict key={s.text} tone={s.tone} title={s.text}>{s.why}</Verdict>)}</div>
      {!end && <div className="mt-3 space-y-2.5">
        <div className="text-sm font-medium">Plan from week {w}{!last ? ` to week ${M.VISITS[i + 1]}` : ''}</div>
        <div><div className="mb-1 text-xs text-muted-foreground">Sertraline, mg each morning</div><div className="flex flex-wrap gap-1">{[0, 25, 50, 100, 150, 200].map((d) => <Chip key={d} on={rx.sert === d} onClick={() => set({ sert: d })}>{d || 'none'}</Chip>)}</div></div>
        <div><div className="mb-1 text-xs text-muted-foreground">Bupropion XL, mg each morning</div><div className="flex flex-wrap gap-1">{[0, 150, 300].map((d) => <Chip key={d} on={rx.bup === d} onClick={() => set({ bup: d })}>{d || 'none'}</Chip>)}</div></div>
        <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Weekly CBT" on={rx.therapy} onChange={(v) => set({ therapy: v })} /><Toggle label={`Add ${TONE_ADD}`} on={rx.add} onChange={(v) => set({ add: v })} hint="For a partial response" /></div>
      </div>}
      {end && <div className="mt-3"><Verdict tone="info" title="What was hidden">{p.hint} {now.phq < 5 ? 'You reached remission. Start the 6 to 12 month clock.' : now.phq <= p.phq / 2 ? 'You reached a response. Remission is the goal.' : 'Not there yet. Run it again and change the plan at week 4.'}</Verdict></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {!last ? <Button onClick={() => setPlan((a) => (a.length >= M.VISITS.length ? a : [...a, { ...a[a.length - 1] }]))}>Next contact, week {M.VISITS[i + 1]}</Button> : <Button onClick={() => setEnd(true)} disabled={end}>Finish and explain</Button>}
        <Button variant="outline" onClick={() => { setEnd(false); setPlan((a) => (a.length > 1 ? a.slice(0, -1) : a)); }} disabled={i === 0}>Back</Button>
        <Button variant="ghost" onClick={() => reset(who)}><RotateCcw className="h-4 w-4" /> Start again</Button>
      </div>
    </Frame>
  );
}

/* ───────────── 2b. matching a drug ───────────── */
function DrugMatch() {
  const [w, setW] = useState<M.Wish[]>(['sex', 'weight']); const [f, setF] = useState<M.Flag[]>([]); const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => M.rankDrugs(w, f), [w, f]); const flip = <T,>(a: T[], k: T) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]);
  const cur = list.find((r) => r.d.id === open) ?? list[0]; const old = f.includes('over60');
  return (
    <Frame id="antidepressant-match" title="Which drug fits this person?" sub="All of these beat placebo by similar amounts. The order below comes from side effects, wishes and hazards, with weights we chose for teaching." src={['md-canmat', 'md-vadose', 'md-weight', 'md-cipriani', 'md-citalopram', 'md-bupropion']}>
      <Presets<{ w: M.Wish[]; f: M.Flag[] }> items={[{ l: 'Dana, 34, new partner', v: { w: ['sex', 'weight'], f: [] } }, { l: 'Earl, 76, thin, awake at night', v: { w: ['sleep'], f: ['over60', 'bp'] } }, { l: 'Kim, 29, past bulimia', v: { w: ['weight', 'energy'], f: ['eating'] } }, { l: 'Theo, 14', v: { w: ['forget'], f: ['teen'] } }]} onPick={(v) => { setW(v.w); setF(v.f); setOpen(null); }} />
      <div className="mb-2"><div className="mb-1 text-sm font-medium">What matters to the person</div><div className="flex flex-wrap gap-1.5">{M.WISHES.map((x) => <Chip key={x.k} on={w.includes(x.k)} onClick={() => setW((a) => flip(a, x.k))}>{x.l}</Chip>)}</div></div>
      <div className="mb-3"><div className="mb-1 text-sm font-medium">What you know from the chart</div><div className="flex flex-wrap gap-1.5">{M.FLAGS.map((x) => <Chip key={x.k} on={f.includes(x.k)} onClick={() => setF((a) => flip(a, x.k))}>{x.l}</Chip>)}</div></div>
      <div className="space-y-1" role="list" aria-label="Drugs in order of fit">
        {list.map((r) => (
          <button key={r.d.id} type="button" role="listitem" onClick={() => setOpen(r.d.id)} className={cn('grid w-full grid-cols-[6.4rem_1fr] items-center gap-2 rounded-lg px-1.5 py-1 text-left hover:bg-muted', cur.d.id === r.d.id && 'bg-muted')}>
            <span className={cn('text-xs font-medium sm:text-sm', r.out && 'text-muted-foreground line-through')}>{r.d.name}</span>
            {r.out ? <span className="text-xs text-rose-700 dark:text-rose-300">not this one</span> : <span className="h-3.5 overflow-hidden rounded-full bg-muted-foreground/15"><span className="block h-full rounded-full transition-all" style={{ width: `${r.score * 10}%`, background: `hsl(${r.d.hue} 65% 50%)` }} /></span>}
          </button>
        ))}
      </div>
      <div className="mt-3"><Verdict tone={cur.out ? 'stop' : cur.warn.length ? 'warn' : 'ok'} title={`${cur.d.name}: ${cur.out ? 'ruled out' : f.includes('teen') ? 'see the youth doses' : cur.d.dose}`}>
        {cur.out && <p>{cur.out}.</p>}
        {!cur.out && old && <p>Older adult: {cur.d.old}.</p>}
        {!cur.out && f.includes('teen') && <p>{cur.d.id === 'flu' ? 'Approved from age 8. Start 10 mg, usual 20 mg.' : 'Approved from age 12. Label start 10 mg; many start at 5 mg.'}</p>}
        {cur.pro.length > 0 && <p>For: {cur.pro.join('; ')}.</p>}{cur.con.length > 0 && <p>Against: {cur.con.join('; ')}.</p>}{!cur.out && cur.warn.length > 0 && <p>Watch: {cur.warn.join('; ')}.</p>}
        {!cur.out && !cur.pro.length && !cur.con.length && <p>No strong point for or against with these wishes. Ask what worked before.</p>}
      </Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">Before any of them: ask about past highs. A drug that worked before, or for a close relative, moves to the top.</p>
    </Frame>
  );
}

/* ───────────── 2c. STAR*D ───────────── */
function SteppedTrials() {
  const [n, setN] = useState(1); const [which, setWhich] = useState<'paper' | 'again'>('paper'); const r = M.STARD[which]; const people = M.stardPeople(which); const sum = people.slice(0, n).reduce((a, b) => a + b, 0);
  // rounded so that the drawn figures add up to the rounded total
  let run = 0; const counts = people.map((x) => { const a = Math.round(run); run += x; return Math.round(run) - a; }); const hues = [150, 190, 262, 325];
  return (
    <Frame id="stepped-trials" title="One, two, three, four treatments" sub="STAR*D followed real outpatients through up to four steps. Everyone began with citalopram." src={['md-stard', 'md-stard2']}>
      <Segmented label="Whose count?" value={which} options={[{ v: 'paper', l: 'Report of 2006' }, { v: 'again', l: 'Reanalysis of 2023' }]} onChange={setWhich} />
      <div className="my-3"><Slider label="Treatment steps taken" value={n} min={1} max={4} onChange={setN} /></div>
      <Crowd groups={counts.slice(0, n).map((c, i) => ({ count: c, label: `well after step ${i + 1}`, hue: hues[i] }))} title={`Of 100 starters, ${Math.round(sum)} in remission after ${n} steps`} />
      <svg viewBox="0 0 360 128" className="mt-3 h-auto w-full" role="img" aria-label="Remission rate at each step">
        <title>Remission rate among those who entered each step</title>
        {r.map((v, i) => { const x = 24 + i * 84; const h = v * 2.2; return <g key={i} opacity={i < n ? 1 : 0.55}><rect x={x} y={104 - h} width={56} height={h} rx={5} fill={`hsl(${hues[i]} 60% 48%)`} /><text x={x + 28} y={98 - h} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{v}%</text><text x={x + 28} y={120} textAnchor="middle" fontSize={11} fill="currentColor">step {i + 1}</text></g>; })}
        <line x1={10} x2={350} y1={104} y2={104} stroke="currentColor" strokeOpacity={0.4} />
      </svg>
      <div className="mt-3"><Verdict tone={n < 3 ? 'info' : 'warn'} title={`${Math.round(sum)} of 100 well after ${n} step${n === 1 ? '' : 's'}`}>
        {which === 'paper' ? 'The 67% total assumes that people who left did as well as people who stayed, and it used a self-rating scale.' : 'Counted with the planned interviewer scale, among all 3,110 who began. People who left count as not well.'} {n >= 3 ? 'After two failed steps the chance per step falls to about 1 in 8: think of rTMS, esketamine, ECT, and of a wrong diagnosis.' : 'The second step still helps about one in four: do not stop after one drug.'}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 3a. the classic curve, rebuilt ───────────── */
function PhaseCurve() {
  const [well, setWell] = useState(6); const [ep, setEp] = useState('2'); const [left, setLeft] = useState(false); const [how, setHow] = useState<M.How>('sudden'); const drag = useRef(false);
  const risk = M.relapseYear({ episodes: Number(ep), monthsWell: well, leftover: left, how }); const base = M.relapseYear({ episodes: Number(ep), monthsWell: well, leftover: left, how: 'sudden' });
  const X0 = 40, X1 = 350, T = 26, B = 190, months = 30, rem = 3; const sx = (m: number) => X0 + (m / months) * (X1 - X0); const sy = (v: number) => B - (v / 24) * (B - T);
  const stop = rem + well; const floor = left ? 7 : 3; const fall = (m: number) => floor + (19 - floor) * Math.exp(-((m / 1.35) ** 1.5));
  const path = (f: (m: number) => number, a: number, b: number) => { const n = 40; return Array.from({ length: n + 1 }, (_, i) => { const m = a + ((b - a) * i) / n; return `${i ? 'L' : 'M'}${sx(m).toFixed(1)},${sy(f(m)).toFixed(1)}`; }).join(''); };
  const back = (m: number) => floor + (17 - floor) / (1 + Math.exp(-(m - stop - 4) * 1.5)); const endM = Math.min(months, stop + 12);
  const move = (e: RPE<SVGSVGElement>) => { if (!drag.current) return; const r = e.currentTarget.getBoundingClientRect(); if (!r.width) return; const m = (((e.clientX - r.left) / r.width) * 360 - X0) / (X1 - X0) * months - rem; setWell(Math.round(M.clamp(m, 0, 15))); };
  return (
    <Frame id="phase-curve" title="Response, remission, relapse" sub="Drag the stop line. The split after it shows the chance of relapse in the next 12 months. Trial averages set the middle; the shifts for episodes, early stopping and leftover symptoms are teaching assumptions." src={['md-taper', 'md-geddes', 'md-canmat', 'md-recur']}>
      <svg viewBox="0 0 360 226" className="h-auto w-full touch-pan-y select-none" role="img" aria-label="Severity over months with the stop date" onPointerMove={move} onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}>
        <title>{`Depression score over 30 months; treatment stops ${well} months after remission`}</title>
        <rect x={X0} y={T} width={sx(rem) - X0} height={B - T} fill="hsl(38 90% 55%)" fillOpacity={0.12} /><rect x={sx(rem)} y={T} width={sx(rem + 9) - sx(rem)} height={B - T} fill="hsl(212 80% 55%)" fillOpacity={0.12} /><rect x={sx(rem + 9)} y={T} width={X1 - sx(rem + 9)} height={B - T} fill="hsl(150 60% 45%)" fillOpacity={0.1} />
        <g fontSize={10.5} fill="currentColor"><text x={X0 + 1} y={T - 6}>acute</text><text x={(sx(rem) + sx(rem + 9)) / 2} y={T - 6} textAnchor="middle">continuation</text><text x={(sx(rem + 9) + X1) / 2} y={T - 6} textAnchor="middle">maintenance</text></g>
        {[{ v: 19, l: 'start' }, { v: 9.5, l: 'half' }, { v: 4.5, l: 'under 5' }].map((g) => <g key={g.l}><line x1={X0} x2={X1} y1={sy(g.v)} y2={sy(g.v)} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 4" /><text x={X0 - 4} y={sy(g.v) + 3.5} textAnchor="end" fontSize={10} className="fill-muted-foreground">{g.l}</text></g>)}
        <path d={`M${X0},${T}V${B}H${X1}`} fill="none" stroke="currentColor" strokeOpacity={0.5} />
        {[0, 6, 12, 18, 24, 30].map((m) => <text key={m} x={sx(m)} y={B + 13} textAnchor="middle" fontSize={10} className="fill-muted-foreground">{m}</text>)}
        <text x={(X0 + X1) / 2} y={B + 27} textAnchor="middle" fontSize={10.5} className="fill-muted-foreground">Months since treatment began</text>
        <path d={path(fall, 0, stop)} fill="none" stroke="hsl(262 65% 58%)" strokeWidth={3} strokeLinecap="round" />
        <path d={path(back, stop, endM)} fill="none" stroke="hsl(350 72% 52%)" strokeWidth={1.5 + risk * 9} strokeLinecap="round" strokeOpacity={0.85} />
        <path d={path(fall, stop, endM)} fill="none" stroke="hsl(150 60% 42%)" strokeWidth={1.5 + (1 - risk) * 9} strokeLinecap="round" strokeOpacity={0.85} />
        <text x={Math.min(X1 - 2, sx(endM))} y={sy(20.3)} textAnchor="end" fontSize={11.5} fontWeight={700} fill="hsl(350 72% 52%)">{Math.round(risk * 100)} of 100 relapse</text>
        <text x={Math.min(X1 - 2, sx(endM))} y={sy(floor) - 12} textAnchor="end" fontSize={12} fontWeight={700} className="fill-emerald-700 dark:fill-emerald-300">{100 - Math.round(risk * 100)} stay well</text>
        <g onPointerDown={() => { drag.current = true; }} style={{ cursor: 'ew-resize' }}><rect x={sx(stop) - 16} y={T} width={32} height={B - T} fill="transparent" /><line x1={sx(stop)} x2={sx(stop)} y1={T} y2={B} stroke="currentColor" strokeWidth={2} /><circle cx={sx(stop)} cy={T + 8} r={7} fill="currentColor" /></g>
      </svg>
      <div className="mt-2 space-y-3">
        <Slider label={how === 'stay' ? 'Months well at this review' : 'Months well before stopping'} value={well} min={0} max={15} unit=" months" onChange={setWell} />
        <Segmented label="What do you do?" value={how} options={(Object.keys(M.HOW) as M.How[]).map((v) => ({ v, l: M.HOW[v].l }))} onChange={setHow} />
        <div className="grid gap-2 sm:grid-cols-2"><Segmented label="Episodes so far" value={ep} options={[{ v: '1', l: 'One' }, { v: '2', l: 'Two' }, { v: '3', l: 'Three or more' }]} onChange={setEp} /><div className="self-end"><Toggle label="Symptoms left over (PHQ-9 about 7)" on={left} onChange={setLeft} /></div></div>
        <Verdict tone={well < 6 && how !== 'stay' ? 'stop' : risk > 0.4 ? 'warn' : 'ok'} title={well < 6 && how !== 'stay' ? `Too early: ${well} month${well === 1 ? '' : 's'} well, guidelines ask for 6 to 12` : how === 'stay' ? 'Staying on halves the risk' : how === 'slowTx' ? 'About as safe as staying on' : 'A taper with therapy would do better'}>
          {M.HOW[how].l}: {M.HOW[how].note}. {how !== 'sudden' && `Against sudden stopping, ${Math.max(0, Math.round((base - risk) * 100))} of 100 are spared a relapse this year.`} {left && 'Treat the leftover symptoms first: this is not yet remission.'} {ep === '3' && how !== 'stay' && 'With three or more episodes, 2 years or more of treatment is the usual advice.'}
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 3b. discontinuation or relapse ───────────── */
function TaperOrRelapse() {
  const q = useQuiz<M.After>(1); const p = useMemo(() => M.makeWeeks(q.seed), [q.seed]); const [day, setDay] = useState(84); const max = p.pts[p.pts.length - 1][0];
  return (
    <Frame id="taper-or-relapse" title="Twelve weeks after the last tablet" sub="Read the timing and the kind of symptom. Generated records." src={['md-canmat', 'md-nice', 'md-henssler']}>
      <p className="mb-2 text-sm"><b>{p.drug}</b>, {p.how}.</p>
      <Trend h={200} x={[0, max]} y={[0, 21]} xLabel="Days since the last tablet" yLabel="PHQ-9" title="PHQ-9 in the weeks after stopping" band={{ lo: 0, hi: 4.5, label: 'remission' }} now={day} xTicks={[0, 14, 28, 42, 56, 70, 84]} series={[{ name: 'phq', pts: p.pts.filter((x) => x[0] <= day), hue: 262, dots: true }]} />
      <Slider label="Look back to day" value={day} min={0} max={max} step={6} onChange={setDay} />
      <ul className="my-3 space-y-1.5" aria-label="Diary">{p.signs.map((s) => <li key={s.t} className={cn('flex items-center gap-2 text-sm transition', s.d > day && 'opacity-25')}><span className="w-14 shrink-0 text-right text-xs font-semibold tabular-nums text-muted-foreground">day {s.d}</span><span className={cn('shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium', s.body ? 'bg-amber-500/20' : 'bg-violet-500/20')}>{s.body ? 'body' : 'mood, life'}</span><span className="min-w-0">{s.t}</span></li>)}</ul>
      <div className="space-y-3">
        <Guess q={q} options={opts(M.AFTER_NAME)} right={p.kind} ask="What is this?" />
        {q.guess && <Verdict tone={q.guess === p.kind ? 'ok' : 'warn'} title={M.AFTER_NAME[p.kind]}>{p.why} <b>Do:</b> {p.act}</Verdict>}
        <Next onClick={() => { q.next(); setDay(84); }} />
      </div>
    </Frame>
  );
}

/* ───────────── 3c. keep or stop ───────────── */
function KeepOrStop() {
  const [on, setOn] = useState<string[]>(['long', 'side']); const t = M.tilt(on); const deg = M.clamp(t * 2.4, -12, 12);
  const flip = (k: string) => setOn((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a.filter((x) => x !== M.CLASH[k]), k]));
  const L = on.filter((k) => M.REASONS.find((r) => r.k === k)?.side === 'stay').length, R = on.length - L;
  return (
    <Frame id="keep-or-stop" title="Stay on, or stop?" sub="ANTLER: 478 people in UK general practice who had taken an antidepressant for a long time and felt well enough to stop. One year, tablets hidden from both sides." src={['md-antler', 'md-canmat', 'md-nice']}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><div className="mb-1 text-sm font-medium">100 who stayed on</div><Crowd groups={[{ count: 39, label: 'relapsed', hue: 350 }, { count: 61, label: 'did not', hue: 150 }]} title="Of 100 who stayed on, 39 relapsed" /></div>
        <div><div className="mb-1 text-sm font-medium">100 who stopped</div><Crowd groups={[{ count: 39, label: 'relapse on either plan', hue: 350 }, { count: 17, label: 'relapse because they stopped', hue: 32 }, { count: 44, label: 'did not relapse', hue: 150 }]} title="Of 100 who stopped, 56 relapsed" /></div>
      </div>
      <p className="mt-2 text-sm">56 minus 39 is 17 of 100: about 6 people stay on for a year to spare one a relapse. Splitting the orange group from the red is a way to read averages; no one can say which person is which.</p>
      <div className="mt-4 text-sm font-medium">Now one person. Tap what is true.</div>
      <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label={t < 0 ? 'The scale leans to staying on' : t > 0 ? 'The scale leans to stopping' : 'The scale is level'}>
        <title>A balance of reasons to stay on or to stop</title>
        <path d="M180,62 L166,138 H194 Z" fill="currentColor" fillOpacity={0.25} />
        <g transform={`translate(180 62) rotate(${deg})`}>
          <rect x={-118} y={-3} width={236} height={6} rx={3} fill="currentColor" />
          <rect x={-150} y={5} width={70} height={9} rx={4} fill="hsl(212 75% 52%)" /><rect x={80} y={5} width={70} height={9} rx={4} fill="hsl(32 88% 52%)" />
          {Array.from({ length: L }, (_, i) => <circle key={`l${i}`} cx={-140 + (i % 3) * 25} cy={-6 - Math.floor(i / 3) * 15} r={7} fill="hsl(212 75% 52%)" />)}
          {Array.from({ length: R }, (_, i) => <circle key={`r${i}`} cx={92 + (i % 3) * 25} cy={-6 - Math.floor(i / 3) * 15} r={7} fill="hsl(32 88% 52%)" />)}
        </g>
        <circle cx={180} cy={62} r={6} fill="hsl(262 60% 58%)" /><g fontSize={12} fontWeight={700} fill="currentColor"><text x={8} y={144}>stay on</text><text x={352} y={144} textAnchor="end">taper</text></g>
      </svg>
      <div className="grid gap-2 sm:grid-cols-2">{(['stay', 'stop'] as const).map((s) => <div key={s}><div className="mb-1 text-xs text-muted-foreground">{s === 'stay' ? 'Reasons to stay on' : 'Reasons to taper'}</div><div className="flex flex-wrap gap-1.5">{M.REASONS.filter((r) => r.side === s).map((r) => <Chip key={r.k} on={on.includes(r.k)} onClick={() => flip(r.k)}>{r.l}</Chip>)}</div></div>)}</div>
      <div className="mt-3"><Verdict tone={on.includes('short') ? 'stop' : t <= -2 ? 'info' : t >= 2 ? 'ok' : 'warn'} title={on.includes('short') ? 'Not yet: finish 6 months of being well' : t <= -2 ? 'The balance leans to staying on' : t >= 2 ? 'A taper is reasonable' : 'Close call: talk it through'}>
        {on.includes('short') ? 'Early stopping carries the highest risk. Treat a side effect in another way for now.' : t <= -2 ? 'Offer 2 years or more, with a review every 6 months. If the wish to stop is strong, put therapy in place first.' : t >= 2 ? 'Slowly, over more than 4 weeks, with psychological support and visits after the last tablet. Write down the early signs first.' : 'Ask what a relapse would cost this person this year, and what the tablets cost them now.'} The weights are ours, for teaching. The decision is the person’s.
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 4a. visits in the first 12 weeks ───────────── */
const SEV_HUE: Record<M.Sev, string> = { mild: 'Mild', moderate: 'Moderate', severe: 'Severe' };
type Twist = 'none' | 'restless' | 'flat' | 'high' | 'better';
const TWISTS: { v: Twist; l: string }[] = [{ v: 'none', l: 'Nothing special' }, { v: 'restless', l: 'New agitation' }, { v: 'flat', l: 'No better by week 6' }, { v: 'high', l: 'Sudden high, no sleep' }, { v: 'better', l: 'PHQ-A under 5' }];
function twistText(t: Twist, sev: M.Sev, drug: boolean): { tone: 'ok' | 'warn' | 'stop' | 'info'; title: string; body: string } {
  if (t === 'restless') return { tone: 'stop', title: 'See or call today', body: drug ? 'New agitation, anger or sleeplessness after a start or a step can come with thoughts of suicide. Ask directly, call the prescriber, lower or stop the drug under supervision.' : 'Ask directly about thoughts of suicide, bullying and substances. Review the safety plan.' };
  if (t === 'flat') return { tone: 'warn', title: sev === 'mild' ? 'Start therapy now' : drug ? 'Optimize, then switch' : 'Add a drug or change the therapy', body: sev === 'mild' ? 'Six to eight weeks of active monitoring without lift is the signal.' : drug ? 'Doses taken? Dose high enough for 4 weeks? By week 8 with little gain: switch to a second SSRI with CBT.' : 'By week 6 to 8 with little gain, offer fluoxetine (from 8) or escitalopram (from 12).' };
  if (t === 'high') return { tone: 'stop', title: 'Think of bipolar disorder', body: 'High energy on little sleep for days: stop the antidepressant with the prescriber’s guidance and get a same-week specialist visit.' };
  if (t === 'better') return { tone: 'ok', title: 'Keep going', body: drug ? 'Remission starts the clock: about a year more, monthly visits, then a slow taper in a calm school term.' : 'Finish the therapy course, add boosters, watch for early signs and see them monthly for a while.' };
  return { tone: 'info', title: 'At every contact', body: 'Time alone. Mood, sleep, school, friends, doses taken, side effects, and one direct question about suicide. Then the parent.' };
}
function TeenVisits() {
  const [age, setAge] = useState(14); const [sev, setSev] = useState<M.Sev>('moderate'); const [combo, setCombo] = useState(true); const [pickId, setPick] = useState('w1'); const [tw, setTw] = useState<Twist>('none');
  const kg = Math.round(12 + age * 2.9); const plan = M.youthPlan(age, sev, kg, combo); const drug = (sev === 'severe' || (sev === 'moderate' && combo)) && age >= 8;
  const what = (w: number) => (w === 0 ? plan.first : drug ? (w === 1 ? 'Call or visit: side effects, agitation, safety, doses taken' : w === 4 ? 'PHQ-A. Under 20% better: next dose step, weekly contact again' : w === 8 ? 'PHQ-A. Little gain: change the plan' : w === 12 ? 'PHQ-A. Aim for remission by now' : 'Safety, side effects, school') : w >= 6 && sev === 'mild' ? 'PHQ-A. Not lifted: start therapy' : w === 12 ? 'PHQ-A. Aim for remission by now' : w === 6 || w === 8 ? 'PHQ-A. Little gain: add a drug' : 'Safety, sleep, activity, school');
  const ids = plan.weeks.map((w) => `w${w}`); const cur = ids.includes(pickId) ? pickId : ids[1] ?? ids[0]; const cw = Number(cur.slice(1)); const t = twistText(tw, sev, drug);
  return (
    <Frame id="teen-visits" title="Twelve weeks with a young person" sub="Set age and severity. The visits follow." src={['md-aafp', 'md-glad1', 'md-chop', 'md-fluoxetine', 'md-escitalopram']}>
      <Presets items={[{ l: 'Lily, 13, mild', v: [13, 'mild', false] as const }, { l: 'Omar, 9, moderate', v: [9, 'moderate', false] as const }, { l: 'Jess, 16, severe', v: [16, 'severe', true] as const }]} onPick={(v) => { setAge(v[0]); setSev(v[1]); setCombo(v[2]); setPick('w1'); setTw('none'); }} />
      <div className="grid gap-3 sm:grid-cols-2"><Slider label="Age" value={age} min={6} max={18} unit=" years" onChange={setAge} hint={`Drawn for about ${kg} kg`} /><Segmented label="Severity" value={sev} options={opts(SEV_HUE)} onChange={setSev} /></div>
      {sev === 'moderate' && <div className="mt-2"><Toggle label="Start a drug with the therapy" on={combo && age >= 8} onChange={setCombo} hint={age < 8 ? 'No approved drug under 8' : 'Works faster: 71% against 43% with therapy alone at 12 weeks (ages 12 to 17)'} /></div>}
      <div className="my-3 rounded-xl border p-3 text-sm"><div className="font-semibold">{plan.title}</div><div className="text-muted-foreground">Drug: {plan.drug}</div>{sev === 'severe' && <div className="mt-1 text-muted-foreground">Psychosis, a plan for suicide or a parent with bipolar disorder: specialist before any drug.</div>}</div>
      <Timeline label="Contacts in the first 12 weeks" picked={cur} onPick={setPick} stops={plan.weeks.map((w) => ({ id: `w${w}`, when: w === 0 ? 'Today' : `Week ${w}`, what: what(w), tone: w < cw ? 'done' as const : w === cw ? 'due' as const : 'plain' as const }))} />
      <div className="mt-3"><Segmented label={`What if, at week ${cw}…`} value={tw} options={TWISTS} onChange={setTw} /></div>
      <div className="mt-3"><Verdict tone={t.tone} title={t.title}>{t.body}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 4b. the boxed warning ───────────── */
function BoxedWarning() {
  const [n, setN] = useState(100); const [show, setShow] = useState<'gain' | 'harm' | 'both'>('both'); const [age, setAge] = useState(0);
  const gain = Math.round((n * 11) / 100), harm = Math.round((n * 14) / 1000 * 10) / 10; const a = M.LABEL_DIFF[age]; const zero = 188;
  return (
    <Frame id="boxed-warning" title="The boxed warning, both sides" sub="What short trials in children and teenagers found, against placebo." src={['md-escitalopram', 'md-bridge', 'md-box26']}>
      <Segmented label="Show" value={show} options={[{ v: 'both', l: 'Both' }, { v: 'gain', l: 'Benefit' }, { v: 'harm', l: 'Risk' }]} onChange={setShow} />
      <div className="my-3"><Crowd groups={[...(show !== 'harm' ? [{ count: 11, label: 'better because of the drug', hue: 150 }] : []), ...(show !== 'gain' ? [{ count: 2, label: 'new suicidal thoughts or behavior because of the drug', hue: 350 }] : [])]} title="Of 100 young people on an antidepressant: 11 better and 2 with new thoughts because of the drug" /></div>
      <p className="text-sm">On placebo about 2 of 100 reported new thoughts or behavior, on a drug about 4. No one in the 24 trials died. One group may overlap with the other: the drawing shows sizes, not persons.</p>
      <div className="my-3"><Slider label="Young people you treat" value={n} min={10} max={500} step={10} onChange={setN} /></div>
      <div className="grid grid-cols-2 gap-2"><Stat label="Extra who get better" value={gain} tone={GREEN} /><Stat label="Extra with new thoughts" value={harm} tone={RED} /></div>
      <p className="mt-1 text-xs text-muted-foreground">11 of 100 (7 to 15) from 15 trials in depression; 14 of 1,000 from the US label. The older “4 against 2 of 100” rounds to 20 of 1,000.</p>
      <div className="mt-4 text-sm font-medium">The sign changes with age (per 1,000, from the label)</div>
      <svg viewBox="0 0 360 142" className="h-auto w-full" role="img" aria-label="Difference in suicidal thoughts or behavior by age">
        <title>Extra or fewer people per 1,000 with suicidal thoughts or behavior on an antidepressant, by age</title>
        <line x1={zero} x2={zero} y1={8} y2={122} stroke="currentColor" strokeOpacity={0.6} />
        {M.LABEL_DIFF.map((r, i) => { const w = Math.abs(r.d) * 9.6; const y = 12 + i * 28; return <g key={r.age} opacity={i === age ? 1 : 0.55}><text x={4} y={y + 14} fontSize={11.5} fontWeight={i === age ? 700 : 400} fill="currentColor">{r.age}</text><rect x={r.d > 0 ? zero : zero - w} y={y} width={w} height={20} rx={4} fill={r.d > 0 ? 'hsl(350 72% 52%)' : 'hsl(150 60% 42%)'} /><text x={r.d > 0 ? zero + w + 5 : zero + 6} y={y + 14.5} fontSize={11.5} fontWeight={700} fill="currentColor">{r.d > 0 ? `+${r.d}` : `${Math.abs(r.d)} fewer`}</text></g>; })}
        <text x={zero} y={137} textAnchor="middle" fontSize={10.5} className="fill-muted-foreground">same as placebo</text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-1.5">{M.LABEL_DIFF.map((r, i) => <Chip key={r.age} on={i === age} onClick={() => setAge(i)}>{r.age}</Chip>)}</div>
      <div className="mt-3"><Verdict tone={a.d >= 5 ? 'warn' : 'info'} title={`${a.age}: ${a.d > 0 ? `${a.d} more` : `${Math.abs(a.d)} fewer`} per 1,000`}>{age === 0 ? 'So: prescribe when it is needed, explain the list of warning changes to the family, and make contact weekly for 4 weeks.' : age === 1 ? 'The US warning covers this age too. First contact within 1 week.' : 'No added risk on average. Depression itself is the risk, and the first 4 weeks still deserve a contact.'} The warning was still on US labels in late December 2026.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 5a. a conversation ───────────── */
function AskDirectly() {
  const [who, setWho] = useState(0); const [said, setSaid] = useState<number[]>([]); const t = M.TALKS[who]; const i = said.length; const over = i >= t.turns.length;
  const trust = M.clamp(40 + said.reduce((a, c, k) => a + [-18, 2, 13][t.turns[k].lines[c].good], 0), 0, 100); const best = said.filter((c, k) => t.turns[k].lines[c].good === 2).length;
  const pickWho = (n: number) => { setWho(n); setSaid([]); };
  return (
    <Frame id="ask-directly" title="Asking directly" sub="Two invented visits. Choose your words and see what comes back." src={['md-nimh5', 'md-bssa', 'md-gould']}>
      <Presets items={M.TALKS.map((x, n) => ({ l: x.name, v: n }))} onPick={pickWho} label="Visit:" />
      <div className="mb-2 rounded-xl bg-muted/60 p-3 text-sm"><b>{t.name}.</b> {t.who}</div>
      <div className="mb-3 flex items-center gap-2 text-xs"><span className="w-12 shrink-0 text-muted-foreground">Trust</span><span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted-foreground/15"><span className="block h-full rounded-full transition-all" style={{ width: `${trust}%`, background: trust > 60 ? GREEN : trust > 30 ? AMBER : RED }} /></span></div>
      <div className="space-y-2 text-sm">
        <p className="w-fit max-w-[88%] rounded-2xl rounded-bl-sm bg-violet-500/15 px-3 py-2">{t.open}</p>
        {said.map((c, k) => { const l = t.turns[k].lines[c]; return (
          <div key={t.turns[k].goal} className="space-y-1.5"><p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-sm bg-primary/15 px-3 py-2">{l.say}</p><p className="w-fit max-w-[88%] rounded-2xl rounded-bl-sm bg-violet-500/15 px-3 py-2">{l.back}</p><p className={cn('text-xs font-medium', l.good === 2 ? 'text-emerald-700 dark:text-emerald-300' : l.good === 1 ? 'text-amber-700 dark:text-amber-300' : 'text-rose-700 dark:text-rose-300')}>{l.good === 2 ? '✓' : l.good === 1 ? '~' : '✗'} {l.why}</p></div>); })}
      </div>
      {!over ? <div className="mt-4"><div className="mb-1.5 text-sm font-medium">Step {i + 1} of {t.turns.length}: {t.turns[i].goal.toLowerCase()}. What do you say?</div><div className="space-y-1.5">{t.turns[i].lines.map((l, c) => <button key={l.say} type="button" onClick={() => setSaid((s) => [...s, c])} className="w-full rounded-xl border px-3 py-2 text-left text-sm transition hover:border-primary hover:bg-primary/5">{l.say}</button>)}</div></div>
        : <div className="mt-4"><Verdict tone={best >= 4 ? 'ok' : 'warn'} title={`${best} of ${t.turns.length} steps opened the talk`}>{best >= 4 ? t.end : 'Go back over the lines marked ✗: most of them asked for a “no”, or closed the talk. Then try again.'} Asking does not cause suicidal thoughts.</Verdict></div>}
      <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" disabled={!i} onClick={() => setSaid((s) => s.slice(0, -1))}>Take the last line back</Button><Button variant="ghost" onClick={() => setSaid([])}><RotateCcw className="h-4 w-4" /> Start again</Button></div>
    </Frame>
  );
}

/* ───────────── 5b. the safety plan ───────────── */
function SafetyPlan() {
  const [who, setWho] = useState(0); const p = M.PLAN_PTS[who]; const [put, setPut] = useState<Record<string, number>>({}); const [held, setHeld] = useState<string | null>(null); const [checked, setChecked] = useState(false);
  const order = useMemo(() => ['e', 'g', 'b', 'f', 'a', 'h', 'd', 'c'].map((id) => p.pieces.find((x) => x.id === id)).filter((x): x is M.Piece => !!x), [p]); const r = M.checkPlan(p, put);
  const reset = (n: number) => { setWho(n); setPut({}); setHeld(null); setChecked(false); };
  const drop = (part: number) => { if (held) { setPut((o) => ({ ...o, [held]: part })); setHeld(null); setChecked(false); } };
  const free = order.filter((x) => put[x.id] === undefined);
  return (
    <Frame id="safety-plan" title="Build the six-part plan" sub="Tap a card, then the part it belongs to. Two cards do not belong in any plan." src={['md-plan', 'md-stanley', 'md-988']}>
      <Presets items={M.PLAN_PTS.map((x, n) => ({ l: x.name, v: n }))} onPick={reset} label="Person:" />
      <p className="mb-3 text-sm text-muted-foreground">{p.who}</p>
      <div className="mb-3 flex min-h-10 flex-wrap gap-1.5">{free.length ? free.map((x) => <Chip key={x.id} on={held === x.id} onClick={() => setHeld((h) => (h === x.id ? null : x.id))}>{x.t}</Chip>) : <span className="text-sm text-muted-foreground">No cards left.</span>}</div>
      <ol className="space-y-1.5" aria-label="The plan, from the first step to the last">
        {M.PARTS.map((name, i) => { const here = p.pieces.filter((x) => put[x.id] === i); return (
          <li key={name} style={{ marginLeft: i * 7 }}>
            <div className={cn('rounded-xl border-l-4 border bg-card p-2', held && 'border-dashed border-primary')} style={{ borderLeftColor: `hsl(${150 + i * 40} 60% 48%)` }}>
              <button type="button" disabled={!held} onClick={() => drop(i)} className="flex w-full items-baseline gap-2 text-left text-sm font-medium disabled:cursor-default"><span className="tabular-nums text-muted-foreground">{i + 1}</span><span className="min-w-0 flex-1">{name}</span>{held && <span className="text-xs text-primary">put here</span>}</button>
              {here.map((x) => { const ok = x.part === i; return <div key={x.id} className="mt-1 flex items-start gap-2 text-sm"><span className="min-w-0 flex-1">“{x.t}”{checked && <span className={cn('block text-xs font-medium', ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}>{ok ? `✓ ${x.why}` : `✗ ${x.part < 0 ? x.why : `Belongs in part ${x.part + 1}.`}`}</span>}</span><button type="button" aria-label={`Take back: ${x.t}`} onClick={() => { setPut((o) => { const c = { ...o }; delete c[x.id]; return c; }); setChecked(false); }} className="shrink-0 rounded-md px-1.5 text-muted-foreground hover:bg-muted">×</button></div>; })}
            </div>
          </li>); })}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => setChecked(true)}>Check the plan</Button><Button variant="ghost" onClick={() => reset(who)}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
      {checked && <div className="mt-3"><Verdict tone={r.done ? 'ok' : 'warn'} title={r.done ? 'A complete plan' : `${r.right} of 6 parts right`}>
        {r.gaps.length > 0 && <p>Empty: {r.gaps.map((g) => M.PARTS[g].toLowerCase()).join('; ')}.</p>}{r.wrong.length > 0 && <p>{r.wrong.length} card{r.wrong.length === 1 ? '' : 's'} in the wrong place.</p>}
        {r.done && <p>Now ask: “How likely are you to use each step? What could get in the way?” Give a copy, keep one in the chart, and call within 48 hours. In danger, skip to part 5.</p>}
        <p>Why this order: first what the person can do alone at any hour, then people, then services. The home comes last in the talk because it goes better once the person sees other options.</p>
      </Verdict></div>}
    </Frame>
  );
}

/* ───────────── 5c. level of care ───────────── */
function LevelOfCare() {
  const q = useQuiz<M.Level>(1); const s = useMemo(() => M.makeSit(q.seed), [q.seed]); const at = { clinic: 0, soon: 1, now: 2 }[s.level];
  return (
    <Frame id="level-of-care" title="What happens today?" sub="Generated situations after an honest talk. Judge the whole row of facts, then choose." src={['md-asqpath', 'md-bssa', 'md-nimhfaq', 'md-cssrs']}>
      <p className="mb-2 text-sm font-medium">{s.who}</p>
      <dl className="mb-3 divide-y rounded-xl border text-sm">{s.rows.map((r) => <div key={r.l} className={cn('grid grid-cols-[6.2rem_1fr] gap-2 px-3 py-1.5', q.guess && r.w === 2 && 'bg-rose-500/15', q.guess && r.w === 1 && 'bg-amber-500/15')}><dt className="text-muted-foreground">{r.l}</dt><dd className="min-w-0 font-medium">{r.v}{q.guess && r.w > 0 && <span className="ml-1 text-xs font-normal text-muted-foreground">({r.w === 2 ? 'decides' : 'raises'})</span>}</dd></div>)}</dl>
      <Guess q={q} options={opts(M.LEVEL_NAME)} right={s.level} ask="Where does this person belong?" />
      {q.guess && <>
        <svg viewBox="0 0 360 74" className="mt-3 h-auto w-full" role="img" aria-label={`Level: ${M.LEVEL_NAME[s.level]}`}>
          <title>{`Three levels of care, now ${M.LEVEL_NAME[s.level]}`}</title>
          {['clinic plan', 'same day', 'emergency'].map((l, i) => <g key={l}><rect x={8 + i * 116} y={44 - i * 14} width={112} height={12 + i * 14} rx={4} fill={['hsl(150 55% 45%)', 'hsl(38 88% 52%)', 'hsl(350 72% 52%)'][i]} fillOpacity={i === at ? 1 : 0.3} /><text x={64 + i * 116} y={70} textAnchor="middle" fontSize={11.5} fontWeight={i === at ? 700 : 400} fill="currentColor">{l}</text></g>)}
          <circle cx={64 + at * 116} cy={34 - at * 14} r={6} fill="currentColor" />
        </svg>
        <div className="mt-2"><Verdict tone={s.level === 'now' ? 'stop' : s.level === 'soon' ? 'warn' : 'ok'} title={M.LEVEL_NAME[s.level]}>{s.level === 'clinic' ? 'No present thoughts, no plan or intent, clear thinking and company tonight.' : `Decided by: ${s.key}.`} {s.act} When in doubt, choose the higher level and ask a colleague.</Verdict></div>
      </>}
      <div className="mt-3"><Next onClick={q.next}>Next situation</Next></div>
    </Frame>
  );
}

export const TOOLS_MD: Record<string, () => ReactElement> = {
  'phq-reader': () => <PhqReader />,
  'mood-or-mimic': () => <MoodOrMimic />,
  'screen-math': () => <ScreenMath />,
  'first-eight-weeks': () => <FirstEightWeeks />,
  'antidepressant-match': () => <DrugMatch />,
  'stepped-trials': () => <SteppedTrials />,
  'phase-curve': () => <PhaseCurve />,
  'taper-or-relapse': () => <TaperOrRelapse />,
  'keep-or-stop': () => <KeepOrStop />,
  'teen-visits': () => <TeenVisits />,
  'boxed-warning': () => <BoxedWarning />,
  'ask-directly': () => <AskDirectly />,
  'safety-plan': () => <SafetyPlan />,
  'level-of-care': () => <LevelOfCare />,
};
