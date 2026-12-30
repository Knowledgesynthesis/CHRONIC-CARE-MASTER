/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Cite } from '@/components/ui/Cite';
import { Trend, Key } from '@/components/care/Trend';
import { YearRing } from '@/components/care/YearRing';
import { rangeFill } from '@/lib/range';
import { pathOf } from '@/lib/plot';
import { clamp } from '@/lib/longrun';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import type { Sex } from '@/lib/growth';
import { Frame, Stat } from './Frame';
import {
  ACB, ACTS, GROW, KDRUGS, MISS, PERIODS, SHAPES, SLOTS, STOPS, TEST, WATCH, bestDay, burden, cascade, covered, doseFor, growRun, inertiaRun, kidneyCourse, labCase, levelAt, meanWait, medFault, medianWait, mergeYear, nOf1, nocebo, pdc, pillDay, pillTable, r1, refillYear, samsonYear, spare, stock, stopCurve, timesOf, troughShare, verbOk,
  type Act, type Arm, type Med, type Resp, type Shape, type Take, type TestId, type Truth, type Verb,
} from '@/lib/clinical/rx';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone, title }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong'; title?: string }) {
  return <button type="button" aria-pressed={on} aria-label={title} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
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
function Guess<T extends string>({ q, options, right, ask }: { q: Pick<ReturnType<typeof useQuiz<T>>, 'guess' | 'n' | 'ok' | 'answer'>; options: { v: T; l: string }[]; right: T; ask: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{ask}</span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (o.v === right ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}
      </div>
    </div>
  );
}
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;
/** A slider over a list of values, with the value written out. */
function Pick({ label, text, value, max, onChange, hint }: { label: string; text: string; value: number; max: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <label className="block">
      <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm"><span className="font-medium">{label}</span><span className="ml-auto text-base font-semibold tabular-nums">{text}</span></span>
      <input type="range" min={0} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full" style={rangeFill(value, 0, max)} aria-label={label} aria-valuetext={text} />
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

/* ───────────── 1a. refill reader ───────────── */
const MLEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MNAME = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MSTART = MLEN.map((_, i) => MLEN.slice(0, i).reduce((a, b) => a + b, 0));
function RefillReader() {
  const q = useQuiz<Shape>(3); const [box, setBox] = useState(false); const y = useMemo(() => refillYear(q.seed), [q.seed]);
  const cov = useMemo(() => covered(y.fills, 365), [y]); const pile = useMemo(() => stock(y.fills, 365), [y]); const p = pdc(y.fills, 365); const first = y.fills[0]?.day ?? 0;
  const s = SHAPES.find((x) => x.v === y.shape) ?? SHAPES[0]; const left = pile[364]; const gap = useMemo(() => { let g = 0, m = 0; cov.forEach((c, i) => { if (i < first) return; g = c ? 0 : g + 1; m = Math.max(m, g); }); return m; }, [cov, first]);
  const cw = 10.1, ch = 14;
  return (
    <Frame id="refill-reader" title="Read a year of refills" sub="Each square is a day. Filled: there was drug at home. Ring: a box was picked up. Generated records." src={['rx-pdc', 'rx-pqa', 'rx-cost']}>
      <p className="mb-2 text-sm">{y.who}, takes {y.drug}, 30 tablets a box, one a day.</p>
      <svg viewBox={`0 0 360 ${12 * ch + 20}`} className="h-auto w-full" role="img" aria-label={`Refill calendar with ${y.fills.length} fills`}>
        <title>{`Refill calendar of ${y.who}: ${y.fills.length} fills in one year`}</title>
        <g className="text-muted-foreground" fontSize={10} fill="currentColor">{[1, 10, 20, 30].map((d) => <text key={d} x={40 + (d - 0.5) * cw} y={9} textAnchor="middle">{d}</text>)}</g>
        {MNAME.map((m, i) => (
          <g key={m}>
            <text x={2} y={14 + i * ch + 10} fontSize={10} fill="currentColor" className="text-muted-foreground">{m}</text>
            {Array.from({ length: MLEN[i] }, (_, d) => { const day = MSTART[i] + d; const on = cov[day]; const x = 40 + d * cw, yy = 14 + i * ch; const before = day < first; const fill = y.fills.some((f) => f.day === day);
              return <g key={d}><rect x={x + 0.6} y={yy + 1} width={cw - 1.2} height={ch - 3} rx={2} fill={on ? 'hsl(292 55% 58%)' : 'currentColor'} fillOpacity={on ? 0.85 : before ? 0.03 : 0.1} />{!on && !before && <line x1={x + 3} x2={x + cw - 3} y1={yy + ch / 2 - 0.5} y2={yy + ch / 2 - 0.5} stroke="currentColor" strokeOpacity={0.45} />}{fill && <circle cx={x + cw / 2} cy={yy + ch / 2 - 0.5} r={4} fill="hsl(var(--card))" stroke="hsl(var(--foreground))" strokeWidth={1.8} />}</g>; })}
          </g>
        ))}
      </svg>
      <div className="my-3"><Toggle label="Show tablets at home" hint="If one is taken each day. A saw is healthy; a rising line is not." on={box} onChange={setBox} /></div>
      {box && <Trend h={170} x={[0, 365]} y={[0, Math.max(60, Math.max(...pile) + 10)]} xLabel="Day of the year" yLabel="Tablets in the house" title="Tablets on hand over the year" series={[{ name: 'tablets', pts: pile.map((v, d) => [d, v] as [number, number]), hue: 292 }]} />}
      <Guess q={q} ask="Which pattern is this?" right={y.shape} options={SHAPES.map((x) => ({ v: x.v, l: x.l }))} />
      {q.guess && (
        <div className="mt-3 space-y-3" aria-live="polite">
          <div className="grid grid-cols-3 gap-2"><Stat label="PDC" value={`${Math.round(p)}%`} tone={p < 80 ? RED : GREEN} /><Stat label="Longest gap, days" value={gap} /><Stat label="Left at year end" value={left} tone={left > 60 ? AMBER : undefined} /></div>
          <Verdict tone={q.guess === y.shape ? 'ok' : 'warn'} title={q.guess === y.shape ? `Yes: ${s.l.toLowerCase()}` : `Look again: ${s.l.toLowerCase()}`}>
            <p><b>Ask:</b> {s.ask}</p><p className="mt-1"><b>Then:</b> {s.fix}</p>
          </Verdict>
          <p className="text-xs text-muted-foreground">PDC = {cov.slice(first).filter(Boolean).length} covered days / {365 - first} days since the first fill. The quality cut is 80%. {y.shape === 'holiday' && p >= 80 ? 'Here the cut is met and there was still a hole of weeks: read the shape, not only the share.' : ''}</p>
          <Next onClick={q.next}>Next record</Next>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 1b. missed dose ───────────── */
const HALVES = [2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 24, 30, 36, 48, 72, 96, 156, 240, 600, 1272];
const inWords = (h: number) => (h < 48 ? `${r1(h)} hours` : `${r1(h / 24)} days`);
function MissedDose() {
  const [id, setId] = useState('apix'); const [hi, setHi] = useState(HALVES.indexOf(12)); const [tau, setTau] = useState<'12' | '24'>('12'); const [line, setLine] = useState(70);
  const [d, setD] = useState<(0 | 6 | null)[]>([0, 0, 0, null, 0, 0, 0, 0]);
  const half = HALVES[hi] ?? 12, T = Number(tau); const m = MISS.find((x) => x.id === id);
  const end = 10 * T; const trough = 100 * troughShare(half, T); const cut = (trough * line) / 100;
  const pts = useMemo(() => Array.from({ length: 241 }, (_, i) => { const t = (i * end) / 240; return [t / 24, levelAt(t, half, T, [...d, 0, 0])] as [number, number]; }), [d, half, T, end]);
  const under = (pts.filter((p) => p[1] < cut - 0.01).length * end) / 240; const low = Math.min(...pts.map((p) => p[1])); const room = spare(half, line);
  const load = (x: string) => { const w = MISS.find((v) => v.id === x) ?? MISS[0]; setId(w.id); setHi(Math.max(0, HALVES.indexOf(w.half))); setTau(w.tau === 12 ? '12' : '24'); setLine(w.line); };
  const missed = d.filter((v) => v === null).length;
  return (
    <Frame id="missed-dose" title="Miss a dose, watch the level" sub="Tap a dose: taken, 6 hours late, missed. 100 is the usual peak. A one-compartment teaching model." src={m ? [m.src] : ['rx-apix']}>
      <Presets label="Drug:" items={MISS.map((x) => ({ l: x.name.split(',')[0].replace(' in a child', ', child'), v: x.id }))} onPick={load} />
      <Trend h={215} x={[0, end / 24]} y={[0, 110]} xLabel="Days" yLabel="Level, % of the usual peak" title={`Level over ${end / 24} days with ${missed} missed doses`} band={{ lo: cut, hi: 110, label: 'enough' }} xTicks={T === 12 ? [0, 1, 2, 3, 4, 5] : [0, 2, 4, 6, 8, 10]} series={[{ name: 'level', pts, hue: 292 }]} />
      <div className="mt-1 grid grid-cols-8 gap-1">
        {d.map((v, i) => <button key={i} type="button" aria-label={`Dose ${i + 1}: ${v === null ? 'missed' : v ? '6 hours late' : 'taken'}. Tap to change.`} onClick={() => { setD((o) => o.map((x, j) => (j === i ? (x === 0 ? 6 : x === 6 ? null : 0) : x))); }} className={cn('rounded-lg border py-1.5 text-center text-[11px] font-semibold', v === null ? 'border-rose-500 bg-rose-500/15' : v ? 'border-amber-500 bg-amber-500/15' : 'bg-muted')}>{v === null ? 'no' : v ? '+6 h' : 'yes'}</button>)}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Pick label="Half-life" text={inWords(half)} value={hi} max={HALVES.length - 1} onChange={(v) => { setHi(v); setId(''); }} />
        <Slider label="Effect needs this share of the usual trough" value={line} min={30} max={95} step={5} unit="%" onChange={(v) => { setLine(v); setId(''); }} />
        <Segmented label="Dose every" value={tau} onChange={(v) => { setTau(v); setId(''); }} options={[{ v: '12', l: '12 hours' }, { v: '24', l: '24 hours' }]} />
      </div>
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label="Lowest level" value={`${Math.round(low)}%`} /><Stat label="Hours too low" value={Math.round(under)} tone={under > 1 ? RED : GREEN} /><Stat label="Spare time" value={inWords(room)} /></div>
      <Verdict tone={under < 1 ? 'ok' : under < T ? 'warn' : 'stop'} title={under < 1 ? (missed ? 'Forgiven: the level stays in the band' : 'No dose is missing') : `Too low for ${Math.round(under)} hours`}>
        The spare time is how late a dose may come before the level leaves the band: half-life x log2(100 / {line}) = {inWords(room)}. {m ? m.note : ''} The general rule: same day when you remember, skip if the next is close, never two at once.
      </Verdict>
      <p className="mt-2 text-xs text-muted-foreground">The effect can outlast the level (aspirin on platelets, a PPI on acid) or lag behind it (warfarin). The share needed is a slider because it differs by drug and by person.</p>
    </Frame>
  );
}

/* ───────────── 1c. a SAMSON year ───────────── */
const ARM: Record<Arm, { l: string; s: string; c: string }> = { statin: { l: 'statin', s: 'S', c: 'hsl(292 60% 52%)' }, placebo: { l: 'placebo', s: 'P', c: 'hsl(212 70% 55%)' }, none: { l: 'no tablet', s: '0', c: 'hsl(215 14% 60%)' } };
function SamsonYear() {
  const q = useQuiz<Truth>(2); const [sort, setSort] = useState(false); const y = useMemo(() => samsonYear(q.seed), [q.seed]); const share = nocebo(y.none, y.placebo, y.statin);
  const ms = useMemo(() => { const a = y.months.map((m, i) => ({ ...m, i })); const k: Arm[] = ['none', 'placebo', 'statin']; return sort ? a.sort((p, r) => k.indexOf(p.arm) - k.indexOf(r.arm) || p.i - r.i) : a; }, [y, sort]);
  const why: Record<Truth, string> = { tablet: 'The placebo months are as bad as the statin months, and both are worse than months without a tablet. This is the pattern of most SAMSON participants. The symptoms are real; the drug is not what brings them. Offer a restart with this chart in hand.', drug: 'Only the statin months are worse; placebo looks like no tablet. This person does react to the drug. Try a lower dose, another statin or another class.', same: 'The three kinds of month look alike. The aches belong to life, not to the tablet. Look for another cause and restart.' };
  return (
    <Frame id="samson-year" title="Twelve months, three kinds of bottle" sub="One person rates symptoms every day from 0 to 100. Four months each on statin (S), placebo (P) and no tablet (0), in random order. Generated after the SAMSON design." src={['rx-samson', 'rx-ctt']}>
      <Plot h={210} x={[0, 12]} y={[0, 40]} yTicks={[0, 10, 20, 30, 40]} xLabel={sort ? 'Months, sorted by bottle' : 'Months, in the order they happened'} yLabel="Mean symptom score" title="Symptom score by month">
        {(sx, sy) => <g>
          {ms.map((m, i) => <g key={m.i}><rect x={sx(i) + 3} width={sx(1) - sx(0) - 6} y={sy(Math.min(40, m.score))} height={Math.max(0, sy(0) - sy(Math.min(40, m.score)))} rx={3} fill={ARM[m.arm].c} /><text x={sx(i + 0.5)} y={sy(0) + 12} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{ARM[m.arm].s}</text></g>)}
          {q.guess && (['none', 'placebo', 'statin'] as Arm[]).map((a, i) => <g key={a}><line x1={sx(sort ? i * 4 : 0)} x2={sx(sort ? i * 4 + 4 : 12)} y1={sy(Math.min(40, y[a]))} y2={sy(Math.min(40, y[a]))} stroke={ARM[a].c} strokeWidth={2} strokeDasharray="5 3" /></g>)}
        </g>}
      </Plot>
      <div className="mb-3 mt-1"><Segmented value={sort ? 'b' : 'a'} onChange={(v) => setSort(v === 'b')} options={[{ v: 'a', l: 'As it happened' }, { v: 'b', l: 'Sort by bottle' }]} /></div>
      <Guess q={q} ask="What brings this person’s symptoms?" right={y.truth} options={[{ v: 'tablet', l: 'Taking any tablet' }, { v: 'drug', l: 'The statin itself' }, { v: 'same', l: 'Neither' }]} />
      {q.guess && <div className="mt-3 space-y-3" aria-live="polite">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="No tablet" value={r1(y.none)} /><Stat label="Placebo" value={r1(y.placebo)} /><Stat label="Statin" value={r1(y.statin)} /><Stat label="Nocebo share" value={share === null ? 'none' : `${Math.round(share * 100)}%`} /></div>
        <Verdict tone={q.guess === y.truth ? 'ok' : 'warn'} title={q.guess === y.truth ? 'Right' : 'Sort the bars and look again'}>{why[y.truth]}</Verdict>
        <p className="text-xs text-muted-foreground">Nocebo share = (placebo - none) / (statin - none). In the trial: 8.0, 15.4 and 16.3, so 90%. 30 of the 60 were back on a statin 6 months later. The mix of people here is wider than in the trial, so that you see all three patterns.</p>
        <Next onClick={q.next}>Next person</Next>
      </div>}
    </Frame>
  );
}

/* ───────────── 1d. simplify the day ───────────── */
const hueOf = (i: number) => (i * 47 + 292) % 360;
function Simplify() {
  const [seed, setSeed] = useState(4); const meds = useMemo(() => pillDay(seed), [seed]); const start = useMemo(() => Object.fromEntries(meds.map((m) => [m.id, { long: false, at: m.now }])) as Record<string, Take>, [meds]);
  const [mine, setMine] = useState<Record<string, Take>>({}); const take = useMemo(() => Object.fromEntries(meds.map((m) => [m.id, mine[m.id] ?? start[m.id]])) as Record<string, Take>, [meds, mine, start]); const best = useMemo(() => bestDay(meds), [meds]); const levo = meds.some((m) => m.id === 'levo');
  const faults = meds.map((m) => medFault(m, take[m.id], levo)); const bad = faults.filter(Boolean).length; const used = timesOf(take); const was = timesOf(start).length;
  const flip = (m: Med, s: number) => setMine((o) => { const t = take[m.id]; const n = t.long && m.long ? 1 : m.n; const at = t.at.includes(s) ? t.at.filter((x) => x !== s) : n === 1 ? [s] : [...t.at, s].slice(-n); return { ...o, [m.id]: { ...t, at } }; });
  const X = [36, 108, 180, 252, 324]; const col = SLOTS.map((_, s) => meds.map((m, i) => ({ m, i })).filter(({ m }) => take[m.id].at.includes(s)));
  const done = !bad && used.length === best.times.length;
  return (
    <Frame id="simplify" title="Seven drugs, fewest times a day" sub="Move the capsules. Each drug has rules: food, spacing, hours apart. How few times can this day hold?" src={['rx-claxton', 'rx-levo', 'rx-metf', 'rx-coleman']}>
      <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label="The day with its pill times"><title>{`Pills taken at ${used.length} times of day`}</title>
        <line x1={14} x2={346} y1={126} y2={126} stroke="currentColor" strokeOpacity={0.4} />
        {SLOTS.map((s, i) => <g key={s.l}><rect x={X[i] - 32} y={6} width={64} height={116} rx={8} fill={`hsl(${[35, 45, 50, 25, 235][i]} 70% 55% / ${used.includes(i) ? 0.2 : 0.06})`} /><text x={X[i]} y={141} fontSize={11} textAnchor="middle" fill="currentColor" className={used.includes(i) ? '' : 'text-muted-foreground'}>{s.s}</text>
          {col[i].map(({ m, i: k }, j) => <g key={m.id} transform={`translate(${X[i] - 15 + (j % 2) * 30} ${110 - Math.floor(j / 2) * 22})`}><rect x={-13} y={-8} width={26} height={16} rx={8} fill={`hsl(${hueOf(k)} 60% 45%)`} /><text x={0} y={4} fontSize={11} fontWeight={700} textAnchor="middle" fill="hsl(0 0% 100%)">{k + 1}</text></g>)}</g>)}
      </svg>
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label="Times a day, before" value={was} /><Stat label="Now" value={used.length} tone={used.length < was ? GREEN : undefined} /><Stat label="Rules broken" value={bad} tone={bad ? RED : GREEN} /></div>
      <ul className="space-y-2">
        {meds.map((m, i) => { const t = take[m.id]; return (
          <li key={m.id} className="rounded-xl border p-2">
            <div className="flex flex-wrap items-center gap-2 text-sm"><span className="inline-flex h-5 w-7 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: `hsl(${hueOf(i)} 60% 45%)` }}>{i + 1}</span><span className="font-medium">{m.name}</span>{m.long && <Chip on={t.long} onClick={() => setMine((o) => ({ ...o, [m.id]: { long: !t.long, at: t.long ? m.now : [m.long?.ok.includes(t.at[0]) ? t.at[0] : 3] } }))}>{m.long.name}</Chip>}</div>
            <div className="mt-1.5 grid grid-cols-5 gap-1">{SLOTS.map((s, k) => <button key={s.l} type="button" aria-pressed={t.at.includes(k)} aria-label={`${m.name}: ${s.l}`} onClick={() => flip(m, k)} className={cn('rounded-lg border py-1 text-[11px]', t.at.includes(k) ? 'border-primary bg-primary/15 font-semibold' : 'text-muted-foreground hover:bg-muted')}>{s.s}</button>)}</div>
            {faults[i] && <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">{faults[i]}</p>}
          </li>); })}
      </ul>
      <div className="mt-3 space-y-3">
        <Verdict tone={done ? 'ok' : bad ? 'warn' : 'info'} title={done ? `Done: ${used.length} ${used.length === 1 ? 'time' : 'times'} a day is the fewest that keeps every rule` : bad ? 'A rule is broken' : `It works. Can you do it in ${best.times.length}?`}>In electronic monitoring people took 79% of doses at once a day, 69% at twice, 65% at three times and 51% at four times. A swap of form is a new prescription: write it, and cancel the old one.</Verdict>
        <div className="flex flex-wrap gap-2"><Button variant="soft" onClick={() => setMine(best.take)}>Show one best day</Button><Button variant="outline" onClick={() => setMine({})}><RotateCcw className="h-4 w-4" /> Reset</Button><Next onClick={() => { setSeed((s) => s + 1); setMine({}); }}>New list</Next></div>
      </div>
    </Frame>
  );
}

/* ───────────── 2a. inertia ───────────── */
function InertiaClock() {
  const [gap, setGap] = useState(4); const [ch, setCh] = useState(15); const [need, setNeed] = useState(2); const [seed, setSeed] = useState(2);
  const a = useMemo(() => inertiaRun({ gap, chance: ch / 100, need, seed }), [gap, ch, need, seed]); const b = useMemo(() => inertiaRun({ gap: 0.5, chance: 1, need, seed: 1 }), [need]);
  const wait = meanWait(gap, ch / 100), med = medianWait(gap, ch / 100);
  return (
    <Frame id="inertia-clock" title="The clock of doing nothing" sub="A1c 8.5%, goal under 7%. A step can only happen at a visit, and only if somebody acts. A teaching model; each step here lowers A1c by the same share." src={['rx-inert', 'rx-visits']}>
      <Presets items={[{ l: 'Like the UK cohort', v: [4, 13] }, { l: 'Every 3 months, half act', v: [3, 50] }, { l: 'Every 2 weeks, written ladder', v: [0.5, 90] }]} onPick={([g, c]) => { setGap(g); setCh(c); }} />
      <Trend h={215} x={[0, 60]} y={[6, 9.5]} xLabel="Months" yLabel="A1c, %" title="A1c over five years under two styles of care" band={{ lo: 6, hi: 7 }} marks={a.steps.slice(0, 3).map((s, i) => ({ t: s, label: `step ${i + 1}`, hue: 270 }))} xTicks={[0, 12, 24, 36, 48, 60]}
        series={[{ name: 'ladder', pts: b.pts, hue: 150, dash: true }, { name: 'this clinic', pts: a.pts, hue: 270 }]} />
      <Key items={[{ label: 'this clinic', hue: 270 }, { label: 'a step every 3 months until the goal', hue: 150, dash: true }, { label: 'goal: the shaded band', hue: 152 }]} />
      <svg viewBox="0 0 360 26" className="mt-1 h-auto w-full" role="img" aria-label="Visits over five years"><title>{`${a.visits.length} visits, ${a.steps.length} with a step`}</title><line x1={36} x2={350} y1={12} y2={12} stroke="currentColor" strokeOpacity={0.3} />{a.visits.filter((_, i) => a.visits.length < 40 || i % 3 === 0 || a.visits[i].acted).map((v) => <circle key={v.t} cx={36 + (v.t / 60) * 314} cy={12} r={v.acted ? 5 : 2.4} fill={v.acted ? 'hsl(270 65% 55%)' : 'currentColor'} fillOpacity={v.acted ? 1 : 0.45} />)}</svg>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        <Slider label="Time between visits" value={gap} min={0.5} max={12} step={0.5} unit=" months" onChange={setGap} />
        <Slider label="Chance of a step when due" value={ch} min={5} max={100} step={1} unit="%" onChange={setCh} />
        <Slider label="Steps this person needs" value={need} min={1} max={3} onChange={setNeed} />
      </div>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Months over goal" value={Math.round(a.above)} tone={a.above > 18 ? RED : a.above > 9 ? AMBER : GREEN} /><Stat label="Same, with a ladder" value={Math.round(b.above)} /><Stat label="Mean wait per step" value={`${r1(wait)} mo`} /><Stat label="Half wait longer than" value={`${r1(med)} mo`} /></div>
      <Verdict tone={med > 12 ? 'stop' : med > 5 ? 'warn' : 'ok'} title={`Mean wait = ${gap} months / ${ch}% = ${r1(wait)} months for each step`}>In 81,573 people in the UK the second drug came a median of 1.6 years after an A1c over 8.0% and 2.9 years after 7.0%. In this model a visit every 4 months with a 13% chance to act gives a median of 20 months. Halving the visit gap shortens the mean wait as much as doubling the chance to act; a written next step moves the chance.</Verdict>
      <div className="mt-3"><Next onClick={() => setSeed((s) => s + 1)}>Same clinic, next person</Next></div>
    </Frame>
  );
}

/* ───────────── 2b. outgrow ───────────── */
function Outgrow() {
  const [k, setK] = useState<'lev' | 'levo'>('lev'); const d = GROW.find((x) => x.id === k) ?? GROW[0]; const [sex, setSex] = useState<Sex>('boy'); const [z, setZ] = useState(0); const [raises, setRaises] = useState<number[]>([]); const [auto, setAuto] = useState(false);
  const span = d.to - d.from; const c = useClock({ rate: 8, max: span }); const m = d.from + Math.min(span, Math.floor(c.t));
  const plan = useMemo(() => (auto ? Array.from({ length: Math.floor(span / 6) }, (_, i) => d.from + 6 * (i + 1)) : raises), [auto, raises, span, d.from]);
  const run = useMemo(() => growRun(d, sex, z, plan), [d, sex, z, plan]); const here = run[Math.min(run.length - 1, m - d.from)] ?? run[0]; const seen = run.filter((r) => r.m <= m);
  const inBand = Math.round((100 * seen.filter((r) => r.ok).length) / Math.max(1, seen.length)); const firstOut = seen.find((r) => !r.ok); const [lo, hi] = d.band(m); const next = doseFor(d, here.kg, m);
  const reset = () => { c.reset(); setRaises([]); }; const capped = here.dose >= d.cap;
  const maxKg = Math.max(...run.map((r) => r.kg)); const topKg = Math.ceil(maxKg / 10) * 10 + 5; const size = 0.55 + 0.45 * clamp(here.kg / 45, 0, 1);
  const age = (v: number) => `${Math.floor(v / 12)} y ${v % 12} mo`;
  return (
    <Frame id="outgrow" title="Outgrowing a dose" sub="The dose in the bottle stays. The child does not. Press play and raise the dose when it is due. Weights follow the WHO reference." src={['rx-lev', 'rx-levo', 'rx-who-growth']}>
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <Segmented label="Drug" value={k} onChange={(v) => { setK(v); reset(); }} options={[{ v: 'lev', l: 'Levetiracetam, 4 to 10 y' }, { v: 'levo', l: 'Levothyroxine, 1 to 10 y' }]} />
        <Segmented label="Child" value={sex} onChange={(v) => { setSex(v); reset(); }} options={[{ v: 'boy', l: 'Boy' }, { v: 'girl', l: 'Girl' }]} />
      </div>
      <Slider label="Weight track (0 is the median)" value={z} min={-1.5} max={2} step={0.5} unit=" SD" onChange={(v) => { setZ(v); reset(); }} />
      <div className="mt-2">
        <Plot h={150} x={[d.from / 12, d.to / 12]} y={[0, topKg]} yTicks={[0, 10, 20, 30, 40, 50, 60]} xTicks={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} yLabel="Weight, kg" title="Weight by age" pad={{ l: 44, r: 12, t: 10, b: 18 }}>
          {(sx, sy) => <g>
            <path d={pathOf(run.map((r) => [r.m / 12, r.kg] as [number, number]), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
            <path d={pathOf(seen.map((r) => [r.m / 12, r.kg] as [number, number]), sx, sy)} fill="none" stroke="hsl(212 75% 52%)" strokeWidth={2.4} />
            <g transform={`translate(${clamp(sx(m / 12), 62, 335)} ${sy(here.kg) - 4}) scale(${size.toFixed(3)})`} fill="hsl(212 75% 45%)"><circle cx={0} cy={-34} r={7} /><rect x={-7} y={-25} width={14} height={16} rx={5} /><rect x={-6} y={-11} width={5} height={11} rx={2} /><rect x={1} y={-11} width={5} height={11} rx={2} /></g>
          </g>}
        </Plot>
        <Plot h={190} x={[d.from / 12, d.to / 12]} y={[0, d.top]} yTicks={d.id === 'lev' ? [0, 10, 20, 30] : [0, 2, 4, 6, 8]} xTicks={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} xLabel="Age, years" yLabel={d.per} title={`Dose per kg by age, ${d.name}`}>
          {(sx, sy) => <g>
            <path d={`${run.map((r, i) => `${i ? 'L' : 'M'}${sx(r.m / 12).toFixed(1)},${sy(d.band(r.m)[1]).toFixed(1)}`).join('')}${[...run].reverse().map((r) => `L${sx(r.m / 12).toFixed(1)},${sy(d.band(r.m)[0]).toFixed(1)}`).join('')}Z`} fill="hsl(150 60% 45% / .18)" />
            <path d={pathOf(seen.map((r) => [r.m / 12, Math.min(d.top, r.per)] as [number, number]), sx, sy)} fill="none" stroke="hsl(270 65% 55%)" strokeWidth={2.4} />
            {plan.filter((x) => x <= m).map((x) => <g key={x}><path d={`M${sx(x / 12)},${sy(0) - 2}l-4,8h8z`} fill="hsl(270 65% 55%)" /></g>)}
            <circle cx={sx(m / 12)} cy={sy(Math.min(d.top, here.per))} r={5} fill={here.ok ? GREEN : RED} stroke="hsl(var(--card))" strokeWidth={1.5} />
          </g>}
        </Plot>
      </div>
      <Slider label="Age" value={r1(m / 12)} min={d.from / 12} max={d.to / 12} step={0.1} unit=" years" onChange={(v) => { c.setRunning(false); c.setT(clamp(Math.round(v * 12) - d.from, 0, span)); }} />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="soft" onClick={() => (c.t >= span ? reset() : c.setRunning(!c.running))}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {c.t >= span ? 'Start again' : 'Grow'}</>}</Button>
        <Button disabled={auto || next === here.dose} onClick={() => setRaises((r) => [...r.filter((x) => x !== m), m].sort((p, q) => p - q))}>Weigh and set to {next} {d.unit}</Button>
        <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
      </div>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Age" value={age(m)} /><Stat label={`Dose, ${d.unit}`} value={here.dose} /><Stat label={d.per} value={r1(here.per)} tone={here.ok ? GREEN : RED} /><Stat label="Time in range so far" value={`${inBand}%`} /></div>
      <Toggle label="Check at every 6-month visit" hint="Weigh, divide, change the dose if it moved." on={auto} onChange={setAuto} />
      <div className="mt-3"><Verdict tone={here.ok ? 'ok' : 'stop'} title={here.ok ? `${here.dose} ${d.unit} / ${r1(here.kg)} kg = ${r1(here.per)}: in the range of ${lo} to ${hi}` : here.per < lo ? `${here.dose} ${d.unit} / ${r1(here.kg)} kg = ${r1(here.per)}: under ${lo}${capped ? ', and at the adult maximum' : ''}` : `${r1(here.per)} is over ${hi} for this age`}>
        {firstOut ? `The dose first left the range at ${age(firstOut.m)}, ${firstOut.m - ([...plan.filter((x) => x <= firstOut.m), d.from].sort((p, q) => q - p)[0] ?? d.from)} months after it was last set. ` : 'It has not left the range yet. '}
        {k === 'levo' ? 'The need per kg falls with age, from 5 to 6 mcg/kg at 1 to 5 years to 4 to 5 at 6 to 12, so TSH steers here, every 3 to 12 months; the weight only warns you.' : 'A child who is well on a dose that has become small may not need it any more: ask that before you raise. The maximum is 1,500 mg per dose.'}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 2c. n of 1 ───────────── */
function RespondOrNot() {
  const q = useQuiz<Resp>(1); const [early, setEarly] = useState<'yes' | 'no' | null>(null); const [fooled, setFooled] = useState(0); const y = useMemo(() => nOf1(q.seed), [q.seed]);
  const cut = early ? 70 : 28; const shown = y.days.filter((x) => x.d < cut);
  const say: Record<Resp, string> = { works: 'Better in both “on” periods, worse in both “off” periods. The drug works for this person. Keep it, and repeat the test in a year.', none: 'The scores do not follow the drug. The first week looked better because treatment started in a bad week. Stop it and try something else.', fades: 'It gets better the whole time, on and off. The trouble is ending by itself. Stop the drug and say why.' };
  return (
    <Frame id="respond-or-not" title="Does it work in you?" sub="A score from 0 to 10 each day. First you see two weeks before and two weeks on the drug, as in a normal follow-up visit. Generated diaries." src={['rx-samson']}>
      <p className="mb-2 text-sm">{y.who}. Daily {y.what}, a new drug from day 14.</p>
      <Plot h={215} x={[0, 70]} y={[0, 10]} xTicks={[0, 14, 28, 42, 56, 70]} yTicks={[0, 2, 4, 6, 8, 10]} xLabel="Day" yLabel="Score (10 is worst)" title={`Diary over ${cut} days`} pad={{ l: 40, r: 10, t: 22, b: 36 }}>
        {(sx, sy) => <g>
          {PERIODS.map((p, i) => i * 14 < cut && <g key={p.l}><rect x={sx(i * 14)} width={sx(14) - sx(0)} y={sy(10)} height={sy(0) - sy(10)} fill={p.on ? 'hsl(270 65% 55% / .13)' : 'transparent'} /><text x={sx(i * 14 + 7)} y={14} fontSize={11} textAnchor="middle" fontWeight={p.on ? 700 : 400} fill="currentColor">{p.on ? 'ON' : i ? 'off' : 'before'}</text></g>)}
          {shown.map((x) => <circle key={x.d} cx={sx(x.d + 0.5)} cy={sy(x.v)} r={2.8} fill={PERIODS[x.p].on ? 'hsl(270 65% 55%)' : 'hsl(215 16% 50%)'} />)}
          {q.guess && y.mean.map((v, i) => <line key={PERIODS[i].l} x1={sx(i * 14 + 1)} x2={sx(i * 14 + 13)} y1={sy(v)} y2={sy(v)} stroke="hsl(28 90% 50%)" strokeWidth={3} />)}
        </g>}
      </Plot>
      {!early ? (
        <div className="mt-2"><div className="mb-1.5 text-sm font-medium">Day 28, the usual visit: does the drug work?</div><div className="flex flex-wrap gap-2">{(['yes', 'no'] as const).map((v) => <Chip key={v} on={false} onClick={() => { setEarly(v); if ((v === 'yes') !== (y.truth === 'works')) setFooled((f) => f + 1); }}>{v === 'yes' ? 'Yes, it helps' : 'No, it does not'}</Chip>)}</div></div>
      ) : (
        <div className="mt-2 space-y-3">
          <p className="text-sm text-muted-foreground">You said {early === 'yes' ? 'yes' : 'no'}. Now see six more weeks: off, on, off.</p>
          <Guess q={q} ask="And now?" right={y.truth} options={[{ v: 'works', l: 'It works' }, { v: 'none', l: 'It does nothing' }, { v: 'fades', l: 'Getting better by itself' }]} />
          {q.guess && <div className="space-y-3" aria-live="polite">
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{PERIODS.map((p) => <th key={p.l} className="px-1 text-left text-xs font-medium text-muted-foreground">{p.l}</th>)}</tr></thead><tbody><tr>{y.mean.map((v, i) => <td key={PERIODS[i].l} className={cn('px-1 font-semibold tabular-nums', PERIODS[i].on && 'text-primary')}>{v.toFixed(1)}</td>)}</tr></tbody></table></div>
            <Verdict tone={q.guess === y.truth ? 'ok' : 'warn'} title={q.guess === y.truth ? 'Right' : 'Compare each “on” with the “off” on both sides'}>{say[y.truth]}</Verdict>
            <p className="text-xs text-muted-foreground">Your day-28 verdict was wrong in {fooled} of {q.n} people. Good for a drug that acts and leaves within days on a steady symptom. Not for a drug that must be tapered.</p>
            <Next onClick={() => { q.next(); setEarly(null); }}>Next person</Next>
          </div>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3a. ring of checks ───────────── */
function MonitorRing() {
  const [ids, setIds] = useState<string[]>(['mtx', 'hcq', 'statin']); const [phase, setPhase] = useState<'first' | 'later'>('later'); const [sel, setSel] = useState<string | undefined>(undefined);
  const g = useMemo(() => mergeYear(ids, phase), [ids, phase]); const items = (Object.entries(g.plan) as [TestId, number[]][]).filter(([, m]) => m.length).map(([t, m]) => ({ id: t, label: TEST[t].l, months: m, hue: TEST[t].hue }));
  const picked = items.some((i) => i.id === sel) ? sel : undefined; const draws = g.trips.filter((m) => items.some((i) => TEST[i.id as TestId].blood && i.months.includes(m))).length;
  return (
    <Frame id="monitor-ring" title="One ring for all the checks" sub="Pick up to four long-term drugs. The ring merges what each one needs into one year. The first test is drawn in January." src={['rx-mtx', 'rx-liuk', 'rx-levo', 'rx-apa']}>
      <div className="flex flex-wrap gap-1.5">{WATCH.map((w) => <Chip key={w.id} on={ids.includes(w.id)} disabled={!ids.includes(w.id) && ids.length >= 4} onClick={() => setIds((o) => (o.includes(w.id) ? o.filter((x) => x !== w.id) : o.length < 4 ? [...o, w.id] : o))}>{w.name}</Chip>)}</div>
      <div className="my-3"><Segmented value={phase} onChange={setPhase} options={[{ v: 'first', l: 'First year' }, { v: 'later', l: 'Steady years' }]} /></div>
      {items.length ? <div className="grid items-center gap-3 sm:grid-cols-2">
        <YearRing items={items} title="Checks over one year" onPick={(t) => setSel((s) => (s === t ? undefined : t))} picked={picked} />
        <ul className="space-y-1 text-sm">{items.map((i) => <li key={i.id}><button type="button" aria-pressed={picked === i.id} onClick={() => setSel((s) => (s === i.id ? undefined : i.id))} className={cn('flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-muted', picked === i.id && 'bg-muted')}><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: `hsl(${i.hue} 68% 50%)` }} /><span className="flex-1">{i.label}</span><span className="tabular-nums text-xs text-muted-foreground">{i.months.length} x a year</span></button></li>)}</ul>
      </div> : <p className="py-8 text-center text-sm text-muted-foreground">Pick a drug.</p>}
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label="Trips, each drug alone" value={g.alone} /><Stat label="Trips, merged" value={g.trips.length} tone={g.trips.length < g.alone ? GREEN : undefined} /><Stat label="With a blood draw" value={draws} /></div>
      <div className="space-y-2">{WATCH.filter((w) => ids.includes(w.id)).map((w) => <div key={w.id} className="rounded-xl border p-2.5 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{w.name}</span><Cite ids={w.src} /></div><p className="text-muted-foreground">{w.limit}</p></div>)}</div>
      <p className="mt-2 text-xs text-muted-foreground">Adults without extra risk. Weekly or two-weekly tests within a month show as one dot. Age, kidney disease, a dose change or a second drug bring the close schedule back. Children: weight at each visit.</p>
    </Frame>
  );
}

/* ───────────── 3b. one result ───────────── */
function LabStop() {
  const q = useQuiz<Act>(1); const y = useMemo(() => labCase(q.seed), [q.seed]); const now = y.past[3];
  return (
    <Frame id="lab-stop" title="A result comes in" sub="A long-term drug, four results, one decision. Generated values against published limits." src={['rx-mtx', 'rx-statin', 'rx-amiouk', 'rx-metf']}>
      <p className="mb-2 text-sm"><b>{y.drug}.</b> {y.story}</p>
      <Trend h={190} x={[0, 3.3]} y={y.y} xTicks={[0, 1, 2, 3]} fmtX={(v) => ['1st', '2nd', '3rd', 'today'][v] ?? ''} xLabel={`Results, ${y.every}`} yLabel={`${y.test}${y.unit ? `, ${y.unit}` : ''}`} title={`${y.test}: ${y.past.join(', ')}`} band={{ lo: Math.max(y.lo, y.y[0]), hi: Math.min(y.hi, y.y[1]), label: y.band }} series={[{ name: y.test, pts: y.past.map((v, i) => [i, v] as [number, number]), hue: 200, dots: true }]} />
      <div className="my-3 grid grid-cols-2 gap-2"><Stat label={`${y.test} today`} value={`${now} ${y.unit}`.trim()} /><Stat label="Before that" value={y.past.slice(0, 3).join(', ')} /></div>
      <Guess q={q} ask="What do you do?" right={y.act} options={ACTS} />
      {q.guess && <div className="mt-3 space-y-3" aria-live="polite"><Verdict tone={q.guess === y.act ? 'ok' : 'warn'} title={q.guess === y.act ? 'Right' : `Better: ${(ACTS.find((a) => a.v === y.act)?.l ?? '').toLowerCase()}`}>{y.why}</Verdict><div className="flex flex-wrap items-center justify-between gap-2"><Next onClick={q.next}>Next result</Next><Cite ids={[y.src]} /></div></div>}
    </Frame>
  );
}

/* ───────────── 3c. eGFR drift ───────────── */
const LIGHT = { ok: { c: 'hsl(150 55% 42%)', g: '' }, less: { c: 'hsl(38 92% 50%)', g: '↓' }, stop: { c: 'hsl(350 72% 50%)', g: '×' } };
function DriftDose() {
  const [o, setO] = useState({ egfr: 62, fall: 5, age: 77, kg: 58, woman: true }); const [i, setI] = useState(8); const set = (k: 'egfr' | 'fall' | 'age' | 'kg', v: number) => setO((s) => ({ ...s, [k]: v }));
  const run = useMemo(() => kidneyCourse(o), [o]); const h = run[i] ?? run[0]; const X = (t: number) => 14 + (t / 5.25) * 332;
  const changes = KDRUGS.flatMap((d, k) => run.slice(1).flatMap((r, j) => (r.drugs[k].text !== run[j].drugs[k].text ? [{ t: r.t, d: d.name, to: r.drugs[k].text, light: r.drugs[k].light }] : []))).sort((a, b) => a.t - b.t);
  return (
    <Frame id="drift-dose" title="The kidney drifts, the doses stay" sub="Six drugs over five years. Slide through time and see which dose has to change and when." src={['rx-metf', 'rx-gaba', 'rx-beers', 'rx-apix', 'rx-nkf']}>
      <Presets items={[{ l: 'Small woman, 77', v: { egfr: 62, fall: 5, age: 77, kg: 58, woman: true } }, { l: 'Heavy man, 60', v: { egfr: 58, fall: 4, age: 60, kg: 112, woman: false } }, { l: 'Slow ager, 70', v: { egfr: 72, fall: 1, age: 70, kg: 74, woman: false } }]} onPick={setO} />
      <Trend h={185} x={[0, 5.25]} y={[0, 120]} xLabel="Years" yLabel="mL/min" title="eGFR and creatinine clearance over five years" now={h.t} xTicks={[0, 1, 2, 3, 4, 5]} yTicks={[0, 30, 45, 60, 90, 120]} series={[{ name: 'eGFR', pts: run.map((r) => [r.t, r.egfr] as [number, number]), hue: 200 }, { name: 'CrCl', pts: run.map((r) => [r.t, Math.min(120, r.crcl)] as [number, number]), hue: 28, dash: true }]} />
      <Key items={[{ label: 'eGFR (CKD-EPI 2021)', hue: 200 }, { label: 'creatinine clearance (Cockcroft-Gault)', hue: 28, dash: true }]} />
      <svg viewBox={`0 0 360 ${KDRUGS.length * 32 + 8}`} className="mt-2 h-auto w-full" role="img" aria-label="Dose changes by drug over five years"><title>{`${changes.length} dose changes in five years`}</title>
        {KDRUGS.map((d, k) => <g key={d.id}><text x={14} y={k * 32 + 12} fontSize={11} fill="currentColor">{d.name}: <tspan fontWeight={700}>{h.drugs[k].text}</tspan></text>{run.map((r, j) => { const l = LIGHT[r.drugs[k].light]; return <g key={r.t}><rect x={X(r.t)} y={k * 32 + 16} width={332 / 21 - 1} height={11} rx={2} fill={l.c} fillOpacity={j === i ? 1 : 0.5} stroke={j === i ? 'hsl(var(--foreground))' : 'none'} strokeWidth={1.4} />{l.g && <text x={X(r.t) + 7.4} y={k * 32 + 25.5} fontSize={10} fontWeight={700} textAnchor="middle" fill="hsl(0 0% 100%)">{l.g}</text>}</g>; })}</g>)}
      </svg>
      <p className="mb-2 text-xs text-muted-foreground">Green: usual. Amber with ↓: lower, space out or watch. Red with ×: do not use.</p>
      <Pick label="Time" text={`year ${h.t.toFixed(2).replace(/\.?0+$/, '')}`} value={i} max={20} onChange={setI} />
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Age" value={Math.floor(h.age)} /><Stat label="Creatinine, mg/dL" value={h.cr.toFixed(2)} /><Stat label="eGFR" value={Math.round(h.egfr)} /><Stat label="CrCl, mL/min" value={Math.round(h.crcl)} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="eGFR at the start" value={o.egfr} min={35} max={100} onChange={(v) => set('egfr', v)} /><Slider label="Fall each year" value={o.fall} min={0} max={10} onChange={(v) => set('fall', v)} />
        <Slider label="Age at the start" value={o.age} min={40} max={88} unit=" years" onChange={(v) => set('age', v)} /><Slider label="Weight" value={o.kg} min={40} max={130} unit=" kg" onChange={(v) => set('kg', v)} />
      </div>
      <div className="mt-2"><Segmented value={o.woman ? 'w' : 'm'} onChange={(v) => setO((s) => ({ ...s, woman: v === 'w' }))} options={[{ v: 'w', l: 'Woman' }, { v: 'm', l: 'Man' }]} /></div>
      <div className="mt-3"><Verdict tone={Math.abs(h.egfr - h.crcl) > 15 ? 'warn' : 'info'} title={Math.abs(h.egfr - h.crcl) > 15 ? `The two estimates are ${Math.round(Math.abs(h.egfr - h.crcl))} apart` : 'The two estimates agree here'}>CrCl = (140 - {Math.floor(h.age)}) x {h.kg} / (72 x {h.cr.toFixed(2)}){o.woman ? ' x 0.85' : ''} = {Math.round(h.crcl)}. {Math.abs(h.egfr - h.crcl) > 15 ? 'eGFR is stated per 1.73 m² of body surface; a small person has less, a large one more. Turn eGFR back to the real body size and take the safer band for a risky drug.' : 'Either number leads to the same band for most drugs.'}</Verdict></div>
      {changes.length > 0 && <ul className="mt-3 space-y-1 text-sm">{changes.slice(0, 8).map((x) => <li key={`${x.d}-${x.t}-${x.to}`} className="flex gap-2"><span className="w-16 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">Year {x.t.toFixed(2).replace(/\.?0+$/, '')}</span><span>{x.d}: {x.to}</span></li>)}</ul>}
    </Frame>
  );
}

/* ───────────── 4a. cascade hunt ───────────── */
function CascadeHunt() {
  const q = useQuiz<string>(1); const y = useMemo(() => cascade(q.seed), [q.seed]); const X = (m: number) => 12 + (m / 24) * 336; const H = 30; const top = 40; const n = y.lanes.length; const done = !!q.guess;
  const ia = y.lanes.findIndex((l) => l.role === 'start'), ib = y.lanes.findIndex((l) => l.role === 'answer'); const rowY = (i: number) => top + i * H;
  const col = (r: string) => (!done || y.none ? 'hsl(212 40% 55%)' : r === 'start' ? 'hsl(350 72% 50%)' : r === 'answer' ? 'hsl(38 92% 46%)' : 'hsl(212 40% 55%)');
  return (
    <Frame id="cascade-hunt" title="Find the first link" sub="A new symptom, then a new drug for it. Did an older drug start it? Bars begin when each drug began. Generated records." src={['rx-think', 'rx-ccb', 'rx-gill']}>
      <p className="mb-1 text-sm">{y.who}. Month {y.symptom.at}: <b>{y.symptom.name.toLowerCase()}</b>. {y.b} is started for it.</p>
      <svg viewBox={`0 0 360 ${top + n * H + 22}`} className="h-auto w-full" role="img" aria-label="Drug timeline over two years"><title>{`Timeline: ${y.lanes.map((l) => `${l.name} from month ${l.from}`).join(', ')}`}</title>
        <rect x={X(y.symptom.at) - 2} y={22} width={4} height={top + n * H - 24} fill="hsl(325 70% 50% / .35)" /><path d={`M${X(y.symptom.at)},8l7,7l-7,7l-7,-7z`} fill="hsl(325 70% 50%)" /><text x={X(y.symptom.at) + (y.symptom.at > 14 ? -11 : 11)} y={19} fontSize={11} fontWeight={700} textAnchor={y.symptom.at > 14 ? 'end' : 'start'} fill="currentColor">{y.symptom.name}</text>
        {y.lanes.map((l, i) => <g key={l.name}><line x1={12} x2={348} y1={rowY(i) + 19} y2={rowY(i) + 19} stroke="currentColor" strokeOpacity={0.12} /><rect x={X(l.from)} y={rowY(i) + 14} width={X(24) - X(l.from)} height={10} rx={4} fill={col(l.role)} fillOpacity={done && !y.none && l.role === 'by' ? 0.35 : 0.85} /><text x={l.from > 13 ? 348 : X(l.from) + 1} y={rowY(i) + 10} fontSize={10.5} textAnchor={l.from > 13 ? 'end' : 'start'} fill="currentColor" stroke="hsl(var(--card))" strokeWidth={3} paintOrder="stroke">{l.name} ({l.use})</text></g>)}
        {done && !y.none && ia >= 0 && ib >= 0 && <path d={`M${X(y.lanes[ia].from) + 5},${rowY(ia) + 26}Q${X(y.symptom.at) - 14},${(rowY(ia) + rowY(ib)) / 2 + 22} ${X(y.lanes[ib].from) - 3},${rowY(ib) + 19}`} fill="none" stroke="hsl(350 72% 50%)" strokeWidth={2} strokeDasharray="4 3" />}
        <g className="text-muted-foreground" fontSize={10} fill="currentColor">{[0, 6, 12, 18, 24].map((m) => <text key={m} x={X(m)} y={top + n * H + 14} textAnchor={m === 24 ? 'end' : m ? 'middle' : 'start'}>{m === 0 ? 'month 0' : m}</text>)}</g>
      </svg>
      <div className="mt-3"><Guess q={q} ask="Which drug started it?" right={y.right} options={[...y.lanes.filter((l) => l.role !== 'answer').map((l) => ({ v: l.name, l: l.name })), { v: 'none', l: 'None of these' }]} /></div>
      {q.guess && <div className="mt-3 space-y-3" aria-live="polite"><Verdict tone={q.guess === y.right ? 'ok' : 'warn'} title={y.none ? 'No cascade: the symptom was there first' : `${y.a}, then ${y.symptom.name.toLowerCase()}, then ${y.b}`}>{y.fix}</Verdict>
        <p className="text-xs text-muted-foreground">Three checks: did the drug begin BEFORE the symptom, within weeks to a few months? Is it a known effect? Does it fade when the first drug is lowered?</p>
        <div className="flex flex-wrap items-center justify-between gap-2"><Next onClick={q.next}>Next record</Next><Cite ids={[y.src]} /></div></div>}
    </Frame>
  );
}

/* ───────────── 4b. fourteen drugs ───────────── */
const VERBS: { v: Verb; l: string }[] = [{ v: 'stop', l: 'Stop' }, { v: 'lower', l: 'Lower' }, { v: 'keep', l: 'Keep' }];
function PillTable() {
  const [seed, setSeed] = useState(2); const [pick, setPick] = useState<Record<string, Verb>>({}); const [first, setFirst] = useState<string | null>(null); const [check, setCheck] = useState(false);
  const y = useMemo(() => pillTable(seed), [seed]); const was = burden(y.pills, {}); const now = burden(y.pills, pick); const n = Object.keys(pick).length;
  const right = y.pills.filter((p) => pick[p.name] && verbOk(p, pick[p.name])).length; const order = y.pills.filter((p) => p.right !== 'keep').sort((a, b) => b.harm - a.harm); const top = order[0]?.harm ?? 0; const good = first !== null && (order.find((p) => p.name === first)?.harm ?? 0) >= top - 1;
  const rows: [string, number, number, number][] = [['Drugs', was.drugs, now.drugs, 14], ['Tablets a day', was.tablets, now.tablets, 22], ['Anticholinergic points', was.acb, now.acb, 10], ['Drugs that add to falls', was.falls, now.falls, 7]];
  const fresh = () => { setSeed((s) => s + 1); setPick({}); setFirst(null); setCheck(false); };
  return (
    <Frame id="pill-table" title="Fourteen boxes on the table" sub="Decide for each: stop, lower or keep. Then choose which one goes first. Generated people." src={['rx-five', 'rx-beers', 'rx-acb', 'rx-gaba']}>
      <p className="mb-2 text-sm"><b>{y.who}.</b> {y.facts.join(', ')}.</p>
      <svg viewBox="0 0 360 132" className="h-auto w-full" role="img" aria-label="Burden before and now"><title>{`Drugs ${was.drugs} to ${now.drugs}, tablets ${was.tablets} to ${now.tablets}`}</title>
        {rows.map(([l, a, b, m], i) => <g key={l} transform={`translate(0 ${i * 32})`}><text x={4} y={12} fontSize={11} fill="currentColor">{l}</text><text x={356} y={12} fontSize={11} fontWeight={700} textAnchor="end" fill="currentColor">{a === b ? a : `${a} to ${b}`}</text><rect x={4} y={17} width={(Math.min(m, a) / m) * 352} height={8} rx={4} fill="currentColor" fillOpacity={0.16} /><rect x={4} y={17} width={(Math.min(m, b) / m) * 352} height={8} rx={4} fill="hsl(325 65% 50%)" /></g>)}
      </svg>
      <ul className="mt-2 divide-y">
        {y.pills.map((p) => { const v = pick[p.name]; const ok = v ? verbOk(p, v) : false; return (
          <li key={p.name} className="py-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 text-sm"><span className={cn('font-medium', v === 'stop' && 'line-through opacity-60')}>{p.name}</span> <span className="text-xs text-muted-foreground">{p.dose}{p.perDay > 1 ? `, ${p.perDay} x a day` : ''}{ACB[p.name] ? `, ${ACB[p.name]} ACB` : ''}</span></span>
              <span className="flex gap-1">{VERBS.map((x) => <Chip key={x.v} on={v === x.v} title={`${p.name}: ${x.l}`} onClick={() => setPick((o) => ({ ...o, [p.name]: x.v }))} tone={check && v === x.v ? (ok ? 'right' : 'wrong') : undefined}>{x.l}</Chip>)}</span></div>
            {check && <p className={cn('mt-1 text-xs', v && !ok ? 'text-rose-700 dark:text-rose-300' : 'text-muted-foreground')}>{v && !ok ? `Better ${p.right}. ` : ''}{p.why}</p>}
          </li>); })}
      </ul>
      <div className="mt-3 text-sm font-medium">Which one goes first?</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">{y.pills.filter((p) => pick[p.name] === 'stop' || pick[p.name] === 'lower').map((p) => <Chip key={p.name} on={first === p.name} onClick={() => setFirst(p.name)}>{p.name}</Chip>)}{!Object.values(pick).some((v) => v !== 'keep') && <span className="text-xs text-muted-foreground">Mark a drug to stop or lower first.</span>}</div>
      <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => setCheck(true)} disabled={n < 14}>{n < 14 ? `${14 - n} still open` : 'Check'}</Button><Button variant="soft" onClick={() => { setPick(Object.fromEntries(y.pills.map((p) => [p.name, p.right]))); setFirst(order[0]?.name ?? null); setCheck(true); }}>Show the answer</Button><Next onClick={fresh}>Next person</Next></div>
      {check && <div className="mt-3 space-y-3" aria-live="polite">
        <Verdict tone={right >= 12 ? 'ok' : 'warn'} title={`${right} of 14 fit. ${good ? 'A good first one.' : `First: ${order[0]?.name ?? 'none'}.`}`}>Most harm first, one change at a time, 2 to 4 weeks apart. Cascades from the first link: amlodipine before furosemide.</Verdict>
        <ol className="space-y-1 text-sm">{order.map((p, i) => <li key={p.name} className="flex gap-2"><span className="w-16 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">{i ? `week ${i * 3}` : 'today'}</span><span>{p.name}: {p.right}</span></li>)}</ol>
      </div>}
    </Frame>
  );
}

/* ───────────── 4c. how to stop ───────────── */
function StopHow() {
  const [id, setId] = useState('beta'); const d = STOPS.find((x) => x.id === id) ?? STOPS[0]; const [w, setW] = useState(0); const maxW = Math.max(1, Math.round((d.span * 0.6) / 7)); const wk = Math.min(w, maxW);
  const now = useMemo(() => stopCurve(d, wk * 7), [d, wk]); const cut = useMemo(() => stopCurve(d, 0), [d]); const enough = wk * 7 >= d.min; const quiet = d.push === 0;
  const u = d.span / 7;
  return (
    <Frame id="stop-how" title="At once or in steps?" sub="The body pushes back against a drug. Take the drug away faster than the push fades, and the push shows. A teaching model: heights are not measured values." src={['rx-meto', 'rx-cloni', 'rx-rebound', 'rx-steroid', 'rx-nice']}>
      <Presets label="Drug:" items={STOPS.map((x) => ({ l: x.short, v: x.id }))} onPick={(v) => { setId(v); setW(0); }} />
      <p className="mb-1 text-sm font-medium">{d.name}</p>
      <Trend h={215} x={[0, u]} y={[0, 100]} xLabel="Weeks since the last full dose" yLabel="Strength" yTicks={[0, 25, 50, 75, 100]} title={`Course after stopping ${d.short}`} marks={wk > 0 ? [{ t: wk, label: 'last tablet', hue: 262 }] : []} series={quiet ? [{ name: 'back', pts: now.back.map(([t, v]) => [t / 7, v] as [number, number]), hue: 212, dash: true }] : [{ name: 'at once', pts: cut.reb.map(([t, v]) => [t / 7, v] as [number, number]), hue: 350, faint: wk > 0 }, { name: 'your plan', pts: now.reb.map(([t, v]) => [t / 7, v] as [number, number]), hue: 325 }]} />
      <Key items={quiet ? [{ label: d.id === 'levo' ? 'the deficiency comes back' : 'LDL climbs back; nothing is felt', hue: 212, dash: true }] : [{ label: 'stopped at once', hue: 350 }, { label: 'your plan', hue: 325 }]} />
      <div className="mt-3"><Slider label="Come down over" value={wk} min={0} max={maxW} unit=" weeks" onChange={setW} hint={wk === 0 ? 'At once' : 'Evenly, step by step'} /></div>
      <div className="my-3 grid grid-cols-2 gap-2"><Stat label={quiet ? 'Rebound' : 'Rebound peak, % of a sudden stop'} value={quiet ? 'none' : `${Math.round((100 * now.peak) / Math.max(1, cut.peak))}%`} tone={quiet || now.peak < cut.peak * 0.6 ? GREEN : AMBER} /><Stat label={quiet ? 'Half of the change by' : 'Worst around'} value={quiet ? `day ${Math.round(d.e)}` : `day ${Math.round(now.at)}`} /></div>
      <div className="space-y-2">
        <Verdict tone={d.id === 'levo' ? 'stop' : enough ? 'ok' : 'stop'} title={d.id === 'levo' ? 'Do not stop' : enough ? 'Fits the rule' : 'Too fast for this drug'}>{d.rule}</Verdict>
        <div className="rounded-xl border p-3 text-sm"><p><b>What comes back:</b> {d.returns}</p><p className="mt-1"><b>Watch:</b> {d.watch}</p><div className="mt-2 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{d.id === 'ssri' ? <>Relapse and how long to stay: <Go id="depression-course">the course of depression</Go></> : d.id === 'pred' ? <>The rule for illness: <Go id="sick-days">sick days</Go></> : 'Heights compare plans for one drug, not two drugs.'}</span><Cite ids={[d.src]} /></div></div>
      </div>
    </Frame>
  );
}

export const TOOLS_RX: Record<string, () => ReactElement> = {
  'refill-reader': () => <RefillReader />,
  'missed-dose': () => <MissedDose />,
  'samson-year': () => <SamsonYear />,
  'simplify': () => <Simplify />,
  'inertia-clock': () => <InertiaClock />,
  'outgrow': () => <Outgrow />,
  'respond-or-not': () => <RespondOrNot />,
  'monitor-ring': () => <MonitorRing />,
  'lab-stop': () => <LabStop />,
  'drift-dose': () => <DriftDose />,
  'cascade-hunt': () => <CascadeHunt />,
  'pill-table': () => <PillTable />,
  'stop-how': () => <StopHow />,
};
