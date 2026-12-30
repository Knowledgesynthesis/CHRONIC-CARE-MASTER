/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Trend, Key } from '@/components/care/Trend';
import { Timeline } from '@/components/care/Timeline';
import { Crowd } from '@/components/care/Crowd';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CHANNELS, CHARLSON, COVERS, DAYS, GROUPS, HELPS, NEEDS, PREPS, RISK, SLIPS, WORK, ZONES, alarms, askOf, bestPreps, carerWeek, channelFor, chartOf, cheapest, costCase, firstMonth, hoursOf, lace, leftOut, makePanel, medChart, panelFor, panelStats, panelWeek, priced, readChart, runMonth, spread, weighers, zoneOf,
  type Channel, type Help, type Person, type Prep, type Signal, type Slot, type Zone,
} from '@/lib/clinical/cl';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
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
const Next = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;
const Dot = ({ hue, label, ring }: { hue: number; label: string; ring?: boolean }) => <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={ring ? { border: `2px solid hsl(${hue} 70% 50%)` } : { background: `hsl(${hue} 70% 50%)` }} />{label}</span>;

/* ───────────── 1a. 200 people on one map ───────────── */
const SEEDS = [1, 2, 3];
function PanelBoard() {
  const [who, setWho] = useState(0); const seed = SEEDS[who];
  const [zone, setZone] = useState<Zone>('any'); const [calls, setCalls] = useState(10); const [bridge, setBridge] = useState(false); const [plan, setPlan] = useState(false);
  const start = useMemo(() => makePanel(seed), [seed]);
  const [run, setRun] = useState<{ ps: Person[]; week: number; log: [number, number][] }>(() => ({ ps: makePanel(1), week: 0, log: [[0, panelStats(makePanel(1)).under8]] }));
  const wait = useMemo(() => { let p = start; const out: [number, number][] = [[0, panelStats(p).under8]]; for (let w = 1; w <= 52; w++) { p = panelWeek(p, { zone: 'any', calls: 0, bridge: false, plan: false }, w, seed); if (w % 4 === 0) out.push([w, panelStats(p).under8]); } return { pts: out, end: panelStats(p) }; }, [start, seed]);
  const reset = (i: number) => { const p = makePanel(SEEDS[i]); setWho(i); setRun({ ps: p, week: 0, log: [[0, panelStats(p).under8]] }); };
  const go = (k: number) => setRun((r) => { let { ps, week } = r; const log = [...r.log]; for (let i = 0; i < k && week < 52; i++) { week += 1; ps = panelWeek(ps, { zone, calls, bridge, plan }, week, seed); if (week % 2 === 0 || week === 52) log.push([week, panelStats(ps).under8]); } return { ps, week, log }; });
  const s = panelStats(run.ps); const z = ZONES.find((x) => x.v === zone) ?? ZONES[0]; const done = run.week >= 52;
  return (
    <Frame id="panel-board" title="Two hundred people, ten calls a week" sub="Each dot is a person with type 2 diabetes. A teaching model: a year of calls and a visit that changes the plan moves the mean A1c by about 0.4 points against waiting, close to the 0.37 points of 120 trials." src={['cl-tricco', 'cl-wagner', 'cl-hedis25']}>
      <div className="mb-2 flex flex-wrap gap-1.5">{['Clinic A', 'Clinic B', 'Clinic C'].map((l, i) => <Chip key={l} on={who === i} onClick={() => reset(i)}>{l}</Chip>)}</div>
      <Plot h={250} x={[0, 78]} y={[5.5, 13]} xLabel="Weeks since the last visit" yLabel="A1c, %" xTicks={[0, 13, 26, 52, 78]} yTicks={[6, 7, 8, 9, 10, 11, 12]} title={`Week ${run.week}: 200 people by A1c and time since the last visit`}>
        {(sx, sy) => (
          <g>
            <rect x={sx(26)} y={sy(13)} width={sx(78) - sx(26)} height={sy(9) - sy(13)} fill="hsl(350 72% 50% / .12)" />
            <rect x={sx(0)} y={sy(8)} width={sx(26) - sx(0)} height={sy(5.5) - sy(8)} fill="hsl(150 60% 45% / .12)" />
            <text x={sx(77)} y={sy(12.4)} textAnchor="end" fontSize={10.5} className="fill-rose-700 dark:fill-rose-300">high and lost</text>
            {run.ps.map((p) => { const lit = zone === 'any' || zoneOf(p) === zone; const hue = p.a1c > 9 ? 350 : p.a1c >= 8 ? 38 : 150; const x = sx(Math.min(77, p.weeks + (p.id % 7) * 0.12)), y = sy(Math.min(12.9, p.a1c)); return p.lang ? <rect key={p.id} x={x - 2.7} y={y - 2.7} width={5.4} height={5.4} fill={`hsl(${hue} 70% 48%)`} opacity={lit ? 0.95 : 0.3} transform={`rotate(45 ${x.toFixed(1)} ${y.toFixed(1)})`} /> : <circle key={p.id} cx={x} cy={y} r={2.9} fill={`hsl(${hue} 70% 48%)`} opacity={lit ? 0.9 : 0.3} />; })}
          </g>
        )}
      </Plot>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><Dot hue={350} label="over 9%" /><Dot hue={38} label="8 to 9%" /><Dot hue={150} label="under 8%" /><span>Diamonds: 1 in 4 speak little English.</span></div>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-live="polite">
        <Stat label="Week" value={run.week} /><Stat label="A1c under 8%" value={`${Math.round(s.under8)}%`} tone={GREEN} /><Stat label="Over 9%" value={`${Math.round(s.over9)}%`} tone={RED} /><Stat label="Not seen for 6 months" value={`${Math.round(s.late)}%`} tone={AMBER} />
      </div>
      <div className="mb-1.5 text-sm font-medium">Who gets the calls first?</div>
      <div className="flex flex-wrap gap-1.5">{ZONES.map((o) => <Chip key={o.v} on={zone === o.v} onClick={() => setZone(o.v)}>{o.l}</Chip>)}</div>
      <p className="mt-1.5 text-xs text-muted-foreground">{z.hint}</p>
      <div className="my-3 grid gap-3 sm:grid-cols-3">
        <Slider label="Calls a week" value={calls} min={0} max={30} step={5} onChange={setCalls} />
        <Toggle label="Interpreter and texts" on={bridge} onChange={setBridge} hint="Calls in the person's own language" />
        <Toggle label="The visit changes the plan" on={plan} onChange={setPlan} hint="Drug steps by protocol, same day" />
      </div>
      <div className="flex flex-wrap gap-2"><Button disabled={done} onClick={() => go(1)}>One week</Button><Button variant="soft" disabled={done} onClick={() => go(13)}>One quarter</Button><Button variant="outline" onClick={() => reset(who)}><RotateCcw className="h-4 w-4" /> Start again</Button></div>
      <div className="mt-3"><Trend h={170} x={[0, 52]} y={[20, 80]} xTicks={[0, 13, 26, 39, 52]} xLabel="Week" yLabel="A1c under 8%, share of the panel" title="Share of the panel under 8% over a year" series={[{ name: 'waiting', pts: wait.pts, hue: 350, dash: true }, { name: 'you', pts: run.log, hue: 160 }]} /><Key items={[{ label: 'your year', hue: 160 }, { label: 'waiting for people to come', hue: 350, dash: true }]} /></div>
      <div className="mt-3 space-y-2">
        <Verdict tone={s.restUnder8 - s.langUnder8 > 12 ? 'warn' : 'info'} title={`Under 8%: ${Math.round(s.langUnder8)}% of people with little English, ${Math.round(s.restUnder8)}% of the rest`}>{bridge ? 'The interpreter closes the reach gap for new calls. The old gap in A1c closes more slowly.' : 'The average hides this gap. Calls in English miss most of the people behind the diamonds, so outreach can widen it.'}</Verdict>
        {done && <Verdict tone={s.under8 > wait.end.under8 + 12 ? 'ok' : 'info'} title={`After a year: ${Math.round(s.under8)}% under 8%, against ${Math.round(wait.end.under8)}% by waiting`}>{!plan ? 'People came in, but the visit left the plan as it was. Try the same calls with drug steps in the visit.' : calls < 5 ? 'The visits work harder, but the people who never come are still out there.' : 'Calls bring people in; the plan change in the visit lowers the number. Try another first group and compare the "over 9%" box.'}</Verdict>}
      </div>
    </Frame>
  );
}

/* ───────────── 1b. run chart ───────────── */
const SIG: { v: Signal; l: string }[] = [{ v: 'shift', l: 'A shift' }, { v: 'trend', l: 'A trend' }, { v: 'point', l: 'One odd point' }, { v: 'noise', l: 'Only noise' }];
function RunChart() {
  const q = useQuiz<Signal>(3); const c = useMemo(() => chartOf(q.seed), [q.seed]); const r = useMemo(() => readChart(c.v), [c]); const [strict, setStrict] = useState(false);
  const show = !!q.guess; const lit = r.signal === 'shift' ? r.run : r.signal === 'trend' ? r.trend : r.signal === 'point' ? [r.far] : [];
  const mean = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)); const b = mean(c.v.slice(0, 12)), a = mean(c.v.slice(12));
  const why = { shift: `${r.run.length} points in a row on one side of the baseline median. Chance alone rarely does that.`, trend: `${r.trend.length} points in a row all moving the same way.`, point: 'One month is far from all the others, and the rest did not move. Ask what happened that month: a data fault, a health fair, a flu wave.', noise: `Longest run ${r.run.length}, longest climb or fall ${r.trend.length}. The mean moved from ${b} to ${a}, but so would a chart where nobody changed anything.` }[r.signal];
  return (
    <Frame id="run-chart" title="Did the change work?" sub="Endless generated clinics, 24 months each. The change came in after month 12. Read the dots in order, not two averages." src={['cl-runrules', 'cl-anhoj']}>
      <p className="mb-2 text-sm"><strong>{c.aim.what}.</strong> The change: {c.aim.change}.</p>
      <Plot h={220} x={[0.5, 24.5]} y={[0, 100]} xLabel="Month" yLabel="Percent" xTicks={[1, 6, 12, 18, 24]} yTicks={[0, 20, 40, 60, 80, 100]} title={`Run chart of 24 months: ${c.aim.what}`}>
        {(sx, sy) => (
          <g>
            <line x1={sx(12.5)} x2={sx(12.5)} y1={sy(100)} y2={sy(0)} stroke="hsl(262 60% 55%)" strokeDasharray="3 3" /><text x={sx(12.5) + 4} y={sy(94)} fontSize={10.5} fill="currentColor">change starts</text>
            {show && <g><line x1={sx(0.5)} x2={sx(24.5)} y1={sy(r.med)} y2={sy(r.med)} stroke="hsl(212 75% 52%)" strokeWidth={1.6} /><text x={sx(24.3)} y={sy(4)} textAnchor="end" fontSize={10.5} fill="currentColor">blue line: median of months 1 to 12, {r.med}</text></g>}
            <path d={pathOf(c.v.map((v, i) => [i + 1, v]), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.6} />
            {c.v.map((v, i) => { const on = show && lit.includes(i); return <circle key={i} cx={sx(i + 1)} cy={sy(v)} r={on ? 5 : 3} fill={on ? 'hsl(28 90% 50%)' : 'currentColor'} />; })}
          </g>
        )}
      </Plot>
      <Guess q={q} options={SIG} right={r.signal} ask="What does the chart show?" />
      {show && (
        <div className="mt-3 space-y-2">
          <Verdict tone={r.signal === 'shift' || r.signal === 'trend' ? 'ok' : r.signal === 'point' ? 'warn' : 'info'} title={SIG.find((x) => x.v === r.signal)?.l ?? ''}>{why}</Verdict>
          <Toggle label="Use the stricter, length-dependent rule" on={strict} onChange={setStrict} hint="A shift must be longer than log2(points off the median) + 3" />
          {strict && <Verdict tone="info" title={`Limit for ${r.useful} useful points: a run longer than ${r.limit}`}>{r.strict ? `The longest run is ${r.run.length}, so this rule sees a shift too.` : `The longest run is ${r.run.length}, so this rule stays silent.${r.signal === 'shift' ? ' The two rules disagree: collect two or three more months before you spread the change.' : ''}`} The authors of this rule found the five-point trend rule close to useless.</Verdict>}
          <Next onClick={q.next}>Next clinic</Next>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 1c. hours in a day ───────────── */
function TimeMath() {
  const [size, setSize] = useState(2500); const [on, setOn] = useState([false, false, false, false]);
  const h = hoursOf(size, on); const sum = h.reduce((a, b) => a + b, 0); const fit = panelFor(8, on);
  const arc = (from: number, to: number, r: number) => { const A = (v: number) => ((v % 24) / 24) * 2 * Math.PI - Math.PI / 2; const span = Math.min(23.98, to - from); const a = A(from), z = a + (span / 24) * 2 * Math.PI; return `M${(150 + r * Math.cos(a)).toFixed(1)},${(118 + r * Math.sin(a)).toFixed(1)}A${r},${r} 0 ${span > 12 ? 1 : 0} 1 ${(150 + r * Math.cos(z)).toFixed(1)},${(118 + r * Math.sin(z)).toFixed(1)}`; };
  const parts: { hue: number; from: number; to: number; r: number; k: string }[] = []; let t = 0;
  h.forEach((x, i) => { let a = t; const z = t + x; while (z - a > 0.01) { const lap = Math.floor(a / 24 + 1e-9); const e = Math.min(z, (lap + 1) * 24); parts.push({ hue: WORK[i].hue, from: a - lap * 24, to: e - lap * 24, r: 62 + lap * 19, k: `${i}-${lap}` }); a = e; } t = z; });
  return (
    <Frame id="time-math" title="A day has 24 hours" sub="Hours a day one primary care clinician needs to give adults every guideline-recommended service (2020 guidelines, simulated panels). Scaled in proportion to panel size." src={['cl-porter']}>
      <div className="grid items-center gap-3 sm:grid-cols-2">
        <svg viewBox="0 0 300 236" className="mx-auto h-auto w-full max-w-[340px]" role="img" aria-label="Clock of hours needed a day">
          <title>{`${sum.toFixed(1)} hours a day for ${size} adults`}</title>
          <circle cx={150} cy={118} r={62} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={15} />
          {parts.map((p) => <path key={p.k} d={arc(p.from, p.to, p.r)} fill="none" stroke={`hsl(${p.hue} 65% 50%)`} strokeWidth={15} />)}
          {[0, 6, 12, 18].map((v) => { const a = (v / 24) * 2 * Math.PI - Math.PI / 2; return <text key={v} x={150 + 43 * Math.cos(a)} y={122 + 43 * Math.sin(a)} textAnchor="middle" fontSize={11} fill="currentColor" className="text-muted-foreground">{v}</text>; })}
          <text x={150} y={118} textAnchor="middle" fontSize={24} fontWeight={700} fill="currentColor">{sum.toFixed(1)}</text><text x={150} y={134} textAnchor="middle" fontSize={11} fill="currentColor">hours a day</text>
          {sum > 24 && <text x={150} y={230} textAnchor="middle" fontSize={11} fill="currentColor">outer ring: hours past midnight</text>}
        </svg>
        <div className="space-y-2">
          <Slider label="Adults on the panel" value={size} min={500} max={3000} step={100} onChange={setSize} />
          <div className="text-sm font-medium">Hand a share to the team</div>
          {WORK.map((w, i) => <Toggle key={w.k} label={`${w.l}: ${h[i].toFixed(1)} h`} on={on[i]} onChange={(v) => setOn((o) => o.map((x, j) => (j === i ? v : x)))} hint={w.who} />)}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{WORK.map((w) => <Dot key={w.k} hue={w.hue} label={w.l} />)}</div>
      <div className="mt-3"><Verdict tone={sum > 24 ? 'stop' : sum > 9 ? 'warn' : 'ok'} title={sum > 24 ? 'It cannot be done, by anyone' : sum > 9 ? 'Longer than a working day' : 'It fits in a day'}>Formula: hours for 2,500 adults x {size} / 2,500. With these settings an 8-hour day holds {fit.toLocaleString('en-US')} adults. {on.every(Boolean) ? 'Even with the whole team, 2,500 adults need 9.3 hours.' : 'Missed care is mostly a lack of hours, not of will: change who does the task before you ask for more effort.'}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 2a. three lists ───────────── */
function MedRec() {
  const [seed, setSeed] = useState(0); const c = useMemo(() => medChart(seed), [seed]); const [flag, setFlag] = useState<string[]>([]); const [open, setOpen] = useState(false); const [tot, setTot] = useState({ hit: 0, all: 0, over: 0 });
  const bad = c.rows.filter((r) => r.slip); const hit = bad.filter((r) => flag.includes(r.id)).length; const over = flag.length - hit;
  const check = () => { setOpen(true); setTot((t) => ({ hit: t.hit + hit, all: t.all + bad.length, over: t.over + over })); };
  return (
    <Frame id="med-rec" title="Three lists, one patient" sub="Home, hospital, discharge. Tap every row where the discharge list is wrong or silent. Invented charts: the task is to compare, the doses are not advice." src={['cl-forster', 'cl-recon', 'cl-glick', 'cl-litmed']}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm"><strong>{c.who}</strong><span className="text-xs text-muted-foreground" aria-live="polite">Found {tot.hit} of {tot.all}, false alarms {tot.over}</span></div>
      <div className="space-y-1.5">
        {c.rows.map((r) => {
          const on = flag.includes(r.id);
          return (
            <button key={r.id} type="button" aria-pressed={on} disabled={open} onClick={() => setFlag((f) => (on ? f.filter((x) => x !== r.id) : [...f, r.id]))}
              className={cn('block w-full rounded-xl border p-2.5 text-left transition', on ? 'border-amber-500 bg-amber-500/10' : 'hover:bg-muted', open && r.slip && 'border-rose-500 ring-1 ring-rose-500', open && !r.slip && 'border-emerald-500/50')}>
              <span className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm"><span className="font-semibold">{r.drug}</span><span className="text-xs text-muted-foreground">for: {r.why}{on && ' · flagged'}</span></span>
              <span className="mt-1 grid gap-x-3 gap-y-0.5 text-xs sm:grid-cols-3"><span><span className="text-muted-foreground">Home: </span>{r.home}</span><span><span className="text-muted-foreground">Hospital: </span>{r.ward}</span><span><span className="text-muted-foreground">Discharge: </span><strong>{r.out}</strong></span></span>
              {open && <span className="mt-1.5 block text-xs"><strong>{r.slip ? `${SLIPS[r.slip]}. ` : 'In order. '}</strong>{r.say}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {!open ? <Button onClick={check}>Check my list ({flag.length} flagged)</Button> : (
          <>
            <Verdict tone={hit === bad.length && !over ? 'ok' : hit === bad.length ? 'info' : 'warn'} title={`${hit} of ${bad.length} slips found${over ? `, ${over} false alarm${over > 1 ? 's' : ''}` : ''}`}>Four questions for every row: is it still needed, is it there once, is the dose the one intended, and is the end or the restart date written? Then the same list goes to the family, the pharmacy and {c.child ? 'the school' : 'the clinic'}.</Verdict>
            <Next onClick={() => { setSeed((s) => s + 1); setFlag([]); setOpen(false); }}>Next discharge</Next>
          </>
        )}
      </div>
    </Frame>
  );
}

/* ───────────── 2b. LACE ───────────── */
const LP = [{ l: 'Planned knee surgery, 2 days', d: 2, a: false, c: [] as string[], e: 0 }, { l: 'Heart failure and diabetes, 5 days', d: 5, a: true, c: ['chf', 'dm'], e: 1 }, { l: 'COPD and dementia, 12 days', d: 12, a: true, c: ['copd', 'dem'], e: 3 }];
function Lace() {
  const [d, setD] = useState(5); const [a, setA] = useState(true); const [c, setC] = useState(['chf', 'dm']); const [e, setE] = useState(1); const s = lace(d, a, c, e);
  const bars = [{ k: 'L', v: s.L, hue: 212 }, { k: 'A', v: s.A, hue: 350 }, { k: 'C', v: s.C, hue: 38 }, { k: 'E', v: s.E, hue: 285 }]; let x = 20; const u = 320 / 19;
  return (
    <Frame id="lace" title="LACE, drawn" sub="Length of stay, Acute admission, Comorbidity, Emergency visits. Adults leaving medical and surgical wards for home. Not for children, not for nursing home residents." src={['cl-lace', 'cl-tcm', 'cl-hernandez']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{LP.map((p) => <Chip key={p.l} on={false} onClick={() => { setD(p.d); setA(p.a); setC(p.c); setE(p.e); }}>{p.l}</Chip>)}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Days in hospital" value={d} min={0} max={20} onChange={setD} hint="0 = less than one day" />
          <Slider label="Emergency visits in the 6 months before" value={e} min={0} max={8} onChange={setE} hint="4 or more count as 4" />
          <Toggle label="Acute admission" on={a} onChange={setA} hint="3 points" />
          <div className="flex flex-wrap gap-1.5">{CHARLSON.map((q) => <Chip key={q.k} on={c.includes(q.k)} onClick={() => setC((v) => (v.includes(q.k) ? v.filter((y) => y !== q.k) : [...v, q.k]))}>{q.l} {q.p}</Chip>)}</div>
        </div>
        <div>
          <svg viewBox="0 0 360 74" className="h-auto w-full" role="img" aria-label="LACE score as blocks"><title>{`LACE ${s.total} of 19`}</title>
            <rect x={20} y={14} width={320} height={26} rx={5} fill="currentColor" fillOpacity={0.08} />
            {bars.map((b) => { const at = x; x += b.v * u; return b.v > 0 ? <g key={b.k}><rect x={at} y={14} width={b.v * u - 1.5} height={26} rx={3} fill={`hsl(${b.hue} 65% 48%)`} /><text x={at + (b.v * u) / 2} y={54} textAnchor="middle" fontSize={11} fill="currentColor">{b.k}{b.v}</text></g> : null; })}
            <text x={340} y={70} textAnchor="end" fontSize={10.5} fill="currentColor" className="text-muted-foreground">19</text>
          </svg>
          <div className="grid grid-cols-2 gap-2"><Stat label="LACE score" value={s.total} /><Stat label="Dead or back unplanned in 30 days" value={`${s.risk}%`} tone={s.risk > 12 ? RED : s.risk > 6 ? AMBER : GREEN} /></div>
          <Plot h={150} x={[0, 19]} y={[0, 50]} xLabel="LACE score" yLabel="Risk, %" xTicks={[0, 5, 10, 15, 19]} yTicks={[0, 10, 20, 30, 40, 50]} title="Expected 30-day risk by LACE score">{(sx, sy) => <g><path d={pathOf(RISK.map((v, i) => [i, v]), sx, sy)} fill="none" stroke="hsl(212 75% 52%)" strokeWidth={2.2} /><circle cx={sx(s.total)} cy={sy(s.risk)} r={5.5} fill="hsl(28 90% 50%)" /></g>}</Plot>
        </div>
      </div>
      <Crowd groups={[{ count: s.risk, label: 'of 100 people like this die or come back within 30 days', hue: 350 }]} title={`${Math.round(s.risk)} of 100 people`} />
      <div className="mt-3"><Verdict tone={s.total >= 10 ? 'warn' : 'info'} title={s.total >= 10 ? 'Contact within 2 business days, visit within 7 days' : 'Contact within 2 business days, visit within 14 days'}>Comorbidity adds up to {s.raw}{s.raw >= 4 ? ' and counts as 5' : ''}. Many hospitals call 10 or more "high risk": that is a local habit, the paper names no cut-off. The score sorts groups (C statistic 0.68); it does not see a missing ride, a carer who is worn out or a pending result. Medicare's visit rule goes by how hard the decisions are, not by LACE.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 2c. first month ───────────── */
function FirstMonth() {
  const [seed, setSeed] = useState(1); const g = useMemo(() => firstMonth(seed), [seed]); const [picks, setPicks] = useState<Prep[]>([]); const [ran, setRan] = useState(false); const [score, setScore] = useState({ home: 0, n: 0 });
  const out = runMonth(g.traps, picks); const best = bestPreps(g.traps);
  const toggle = (k: Prep) => setPicks((p) => (p.includes(k) ? p.filter((x) => x !== k) : p.length < 4 ? [...p, k] : p));
  const go = () => { setRan(true); setScore((s) => ({ n: s.n + 1, home: s.home + (out.back ? 0 : 1) })); };
  return (
    <Frame id="first-month" title="Thirty days at home" sub="A generated discharge. You have staff time for four preparations. Read the clues, choose, then let the month run. In this game two open gaps bring the person back." src={['cl-red', 'cl-roy', 'cl-tcm', 'cl-coleman']}>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-sm"><strong>{g.who}</strong><span className="text-xs text-muted-foreground" aria-live="polite">Stayed home: {score.home} of {score.n}</span></div>
      <ul className="mb-3 list-disc pl-5 text-sm">{[...g.traps].sort((a, b) => a.k.localeCompare(b.k)).map((t) => <li key={t.k}>{t.clue}</li>)}</ul>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {PREPS.map((p) => { const on = picks.includes(p.k); return <button key={p.k} type="button" aria-pressed={on} disabled={ran || (!on && picks.length >= 4)} onClick={() => toggle(p.k)} className={cn('rounded-xl border p-2 text-left text-sm transition disabled:opacity-60', on ? 'border-primary bg-primary/15' : 'hover:bg-muted', ran && best.includes(p.k) && 'border-emerald-500')}><span className="font-medium">{p.l}</span><span className="block text-xs text-muted-foreground">{p.note}</span></button>; })}
      </div>
      {!ran ? <Button className="mt-3" onClick={go} disabled={!picks.length}>Send home ({picks.length} of 4 chosen)</Button> : (
        <div className="mt-3 space-y-3" aria-live="polite">
          <Timeline label="The first month" stops={[{ id: 'd', when: 'Day 0', what: 'Home', tone: 'plain' as const }, ...out.seen.map((t) => ({ id: t.k, when: `Day ${t.day}`, what: t.what, tone: t.ok ? ('done' as const) : ('late' as const), note: t.ok ? t.good : t.bad })), { id: 'z', when: out.back ? 'Day 12' : 'Day 30', what: out.back ? 'Back in hospital' : 'Still at home', tone: out.back ? ('late' as const) : ('done' as const) }]} />
          <Verdict tone={out.missed === 0 ? 'ok' : out.back ? 'stop' : 'warn'} title={out.missed ? `${out.missed} gap${out.missed > 1 ? 's' : ''} left open` : 'Every gap was closed'}>{out.missed ? `This home needed: ${best.map((b) => PREPS.find((p) => p.k === b)?.l.toLowerCase() ?? '').join('; ')}.` : 'You matched the preparation to the clue instead of running the same list for everyone.'} Bundles that mix several of these cut hospital use (0.314 against 0.451 visits per person per month in Project RED); one added nurse contact alone did not help children in a 966-child trial.</Verdict>
          <Next onClick={() => { setSeed((s) => s + 1); setPicks([]); setRan(false); }}>Next discharge</Next>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3a. which channel ───────────── */
function VideoOrVisit() {
  const q = useQuiz<Channel>(2); const a = askOf(q.seed); const show = !!q.guess; const W = 360, L = 118, cw = (W - L - 6) / 4;
  return (
    <Frame id="video-or-visit" title="Message, video, clinic or emergency" sub="Name what the problem needs. The right channel is the lightest one that can do all of it." src={['cl-greer', 'cl-flstat', 'cl-mosquera']}>
      <p className="mb-3 min-h-[3rem] text-sm font-medium">{a.text}</p>
      <Guess q={q} right={a.right} ask="Where does this belong?" options={CHANNELS.map((c) => ({ v: c.k, l: c.l }))} />
      <svg viewBox={`0 0 ${W} 190`} className="mt-3 h-auto w-full" role="img" aria-label="What each channel can do"><title>What each channel can do</title>
        {CHANNELS.map((c, i) => <text key={c.k} x={L + cw * i + cw / 2} y={13} textAnchor="middle" fontSize={10} fontWeight={show && c.k === a.right ? 700 : 400} fill="currentColor">{c.k === 'video' ? 'Video' : c.l}</text>)}
        {show && <rect x={L + cw * CHANNELS.findIndex((c) => c.k === a.right) + 2} y={2} width={cw - 4} height={184} rx={8} fill="hsl(150 60% 45% / .13)" stroke="hsl(150 60% 40%)" />}
        {NEEDS.map((n, r) => { const y = 34 + r * 23; const need = show && a.needs.includes(n.k); return <g key={n.k}>{need && <rect x={0} y={y - 11} width={L - 4} height={20} rx={5} fill="hsl(28 90% 50% / .22)" />}<text x={4} y={y + 3} fontSize={10.5} fontWeight={need ? 700 : 400} fill="currentColor">{n.l}</text>{CHANNELS.map((c, i) => { const ok = c.can.includes(n.k); const x = L + cw * i + cw / 2; return ok ? <circle key={c.k} cx={x} cy={y} r={6} fill="hsl(150 60% 42%)" /> : <path key={c.k} d={`M${x - 4},${y}H${x + 4}`} stroke="currentColor" strokeOpacity={0.35} strokeWidth={2} />; })}</g>; })}
      </svg>
      {show && <div className="mt-2 space-y-2"><Verdict tone={channelFor(a.needs) === 'er' ? 'stop' : q.guess === a.right ? 'ok' : 'warn'} title={`${CHANNELS.find((c) => c.k === a.right)?.l}: ${a.needs.length ? `needs ${a.needs.map((n) => NEEDS.find((x) => x.k === n)?.l.toLowerCase() ?? '').join(', ')}` : 'nothing to examine or decide'}`}>{a.why}</Verdict><Next onClick={q.next}>Next request</Next></div>}
    </Frame>
  );
}

/* ───────────── 3b. alarm limits ───────────── */
function AlarmLimits() {
  const [seed, setSeed] = useState(1); const [lim, setLim] = useState(1.5); const [conf, setConf] = useState(false); const [back, setBack] = useState('3'); const [cap, setCap] = useState(4);
  const ps = useMemo(() => weighers(seed), [seed]); const r = useMemo(() => alarms(ps, lim, Number(back), conf), [ps, lim, back, conf]);
  const curve = useMemo(() => Array.from({ length: 15 }, (_, i) => { const l = 1 + i * 0.5; const x = alarms(ps, l, Number(back), conf); return { l, per: x.perDay, got: x.caught }; }), [ps, back, conf]);
  const sx = (d: number) => 24 + (d / (DAYS - 1)) * 330, sy = (id: number) => 8 + id * 1.9; const over = r.perDay > cap;
  return (
    <Frame id="alarm-limits" title="Set the alarm" sub="100 people with heart failure weigh in every morning for 60 days; 10 of them decompensate. A teaching model of day-to-day scale noise (about 1 to 2 lb) and real fluid gain (5 to 10 lb over 1 to 2 weeks)." src={['cl-telehf', 'cl-timhf2']}>
      <svg viewBox="0 0 360 216" className="h-auto w-full" role="img" aria-label="Every alert over 60 days, one row per person"><title>{`${r.marks.length} alerts in 60 days, ${r.caught} of ${r.events} events caught early`}</title>
        <rect x={24} y={6} width={330} height={192} fill="currentColor" fillOpacity={0.04} />
        {ps.filter((p) => p.event >= 0).map((p) => <g key={p.id}><line x1={sx(Math.max(0, p.event - 12))} x2={sx(p.event)} y1={sy(p.id)} y2={sy(p.id)} stroke="hsl(350 72% 50%)" strokeOpacity={0.4} strokeWidth={3} /><path d={`M${(sx(p.event) - 3.5).toFixed(1)},${(sy(p.id) - 3.5).toFixed(1)}L${(sx(p.event) + 3.5).toFixed(1)},${(sy(p.id) + 3.5).toFixed(1)}M${(sx(p.event) + 3.5).toFixed(1)},${(sy(p.id) - 3.5).toFixed(1)}L${(sx(p.event) - 3.5).toFixed(1)},${(sy(p.id) + 3.5).toFixed(1)}`} stroke="hsl(350 72% 50%)" strokeWidth={2} /></g>)}
        {r.marks.map((m) => <circle key={`${m.id}-${m.d}`} cx={sx(m.d)} cy={sy(m.id)} r={m.real ? 2.4 : 1.3} fill={m.real ? 'hsl(150 65% 40%)' : 'currentColor'} fillOpacity={m.real ? 1 : 0.55} />)}
        <text x={12} y={102} textAnchor="middle" fontSize={10} fill="currentColor" transform="rotate(-90 12 102)">100 people</text>{[1, 20, 40, 60].map((d) => <text key={d} x={sx(d - 1)} y={211} textAnchor={d === 60 ? 'end' : 'middle'} fontSize={10} fill="currentColor">{d === 1 ? 'day 1' : d}</text>)}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>Gray dots: false alarms</span><Dot hue={150} label="true early alarm" /><span>Red line and cross: fluid building, then hospital</span></div>
      <div className="my-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Alarm at a gain of" value={lim} min={1} max={8} step={0.5} unit=" lb" onChange={setLim} />
        <Slider label="Calls the nurse can make a day" value={cap} min={1} max={20} onChange={setCap} />
        <Segmented label="Compared with" value={back} options={[{ v: '1', l: 'yesterday' }, { v: '3', l: '3 days ago' }, { v: '7', l: 'a week ago' }]} onChange={setBack} />
        <Toggle label="Must hold two mornings running" on={conf} onChange={setConf} hint="Fewer false alarms, one day later" />
      </div>
      <div className="grid grid-cols-3 gap-2" aria-live="polite"><Stat label="Alerts a day" value={r.perDay.toFixed(1)} tone={over ? RED : undefined} /><Stat label="Events caught early" value={`${r.caught}/${r.events}`} tone={r.caught >= 8 ? GREEN : AMBER} /><Stat label="Alerts that were real" value={`${Math.round(r.ppv)}%`} /></div>
      <Plot h={180} x={[1, 8]} y={[0, 10]} xLabel="Alarm limit, lb" yLabel="Alerts a day; events of 10" xTicks={[1, 2, 3, 4, 5, 6, 7, 8]} yTicks={[0, 2, 4, 6, 8, 10]} title="Alerts and events caught by alarm limit">{(sx2, sy2) => <g><path d={pathOf(curve.map((c) => [c.l, Math.min(10, c.per)]), sx2, sy2)} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="4 3" /><path d={pathOf(curve.map((c) => [c.l, c.got]), sx2, sy2)} fill="none" stroke="hsl(150 65% 40%)" strokeWidth={2.4} /><line x1={sx2(lim)} x2={sx2(lim)} y1={sy2(0)} y2={sy2(10)} stroke="hsl(28 90% 50%)" strokeWidth={1.6} /></g>}</Plot>
      <Key items={[{ label: 'events caught before the hospital', hue: 150 }]} /><span className="text-xs text-muted-foreground">Dashed: alerts a day (cut at 10).</span>
      <div className="mt-3"><Verdict tone={over ? 'stop' : r.caught < 6 ? 'warn' : 'ok'} title={over ? `${r.perDay.toFixed(1)} alerts a day for a nurse with ${cap} calls` : r.caught < 6 ? 'Quiet, and blind' : 'Workable: the calls get made and most events are seen'}>{over ? 'Unread alerts are worse than none: the family believes someone is watching. Raise the limit, ask for a second morning, or add staff.' : r.caught < 6 ? 'The limit is so high that the fluid is there before the alarm.' : 'Now write down who calls, by when, and what they may change on the phone.'} A phone line people had to call themselves changed nothing (52.3% against 51.5% back or dead); a staffed center that acted day and night did.</Verdict></div>
      <div className="mt-2 flex flex-wrap items-center gap-2"><Next onClick={() => setSeed((s) => s + 1)}>Another 100 people</Next><span className="text-xs text-muted-foreground">Home weight plans: <Go id="hf-follow-up">heart failure follow-up</Go></span></div>
    </Frame>
  );
}

/* ───────────── 3c. who is left out ───────────── */
function ReachGap() {
  const [g, setG] = useState('all'); const [phone, setPhone] = useState(false); const [helper, setHelper] = useState(false); const [door, setDoor] = useState(false); const [said, setSaid] = useState<number | null>(null);
  const grp = GROUPS.find((x) => x.k === g) ?? GROUPS[0]; const out = g === 'all' ? leftOut({ phone, helper, door }) : door ? 0 : grp.n;
  return (
    <Frame id="reach-gap" title="Who is not on the screen?" sub="Of 100 US adults aged 65 and over living at home, how many could not manage a video visit? Survey of 2018, mostly for lack of experience with technology." src={['cl-lam', 'cl-interp', 'cl-telepol']}>
      {said === null ? (
        <div><div className="mb-1.5 text-sm font-medium">Your guess, before you look:</div><div className="flex flex-wrap gap-1.5">{[8, 20, 38, 65].map((v) => <Chip key={v} on={false} onClick={() => setSaid(v)}>{v} of 100</Chip>)}</div></div>
      ) : (
        <>
          <Crowd groups={[{ count: out, label: out ? 'left out' : 'left out: every one has a way in', hue: 350 }]} title={`${out} of 100 left out`} />
          <p className="my-2 text-sm" aria-live="polite">{said === 38 ? 'Your guess of 38 was right.' : `You said ${said}. It was 38.`} {g !== 'all' && `In this group: ${grp.n} of 100.`}</p>
          <svg viewBox="0 0 360 208" className="h-auto w-full" role="img" aria-label="Not ready for video by group"><title>Not ready for video, by group</title>
            {GROUPS.map((x, i) => { const y = 6 + i * 22; const on = x.k === g; return <g key={x.k}><text x={134} y={y + 12} textAnchor="end" fontSize={10.5} fontWeight={on ? 700 : 400} fill="currentColor">{x.l}</text><rect x={140} y={y} width={x.n * 2.3} height={16} rx={4} fill={on ? 'hsl(350 72% 50%)' : 'hsl(212 60% 55%)'} fillOpacity={on ? 1 : 0.6} /><text x={146 + x.n * 2.3} y={y + 12} fontSize={10.5} fill="currentColor">{x.n}</text></g>; })}
          </svg>
          <div className="flex flex-wrap gap-1.5">{GROUPS.map((x) => <Chip key={x.k} on={g === x.k} onClick={() => setG(x.k)}>{x.l}</Chip>)}</div>
          <div className="my-3 grid gap-2 sm:grid-cols-3">
            <Toggle label="Someone helps to set it up" on={helper} onChange={setHelper} hint="Child in the home, or two people nearby" /><Toggle label="A phone call counts too" on={phone} onChange={setPhone} hint="Same doctor, no picture" /><Toggle label="The door stays open" on={door} onChange={setDoor} hint="Clinic, home, school or library room" />
          </div>
          <Verdict tone={out === 0 ? 'ok' : out > 30 ? 'warn' : 'info'} title={out === 0 ? 'Nobody is left out' : `${out} of 100 still left out`}>{g !== 'all' && !door ? 'The study gives phone and helper numbers only for all older adults together. Pick "All, 65 and over" to test them.' : out === 0 ? 'Remote care adds a way in. It becomes a wall when it replaces the others.' : phone ? 'The phone halves the gap, but one in five cannot use that either: hearing, speech, memory.' : 'A helper closes 6 of the 38. The phone does more.'} For a family that speaks another language, the interpreter joins the same call: a bedside interpreter phone raised the share who knew what each medicine was for from 88% to 97%.</Verdict>
        </>
      )}
    </Frame>
  );
}

/* ───────────── 4a. 168 hours ───────────── */
const SLOT: Record<Slot, { l: string; hue: number; s: number; li: number }> = { sleep: { l: 'sleep', hue: 230, s: 45, li: 45 }, care: { l: 'care', hue: 285, s: 65, li: 55 }, night: { l: 'care at night', hue: 330, s: 80, li: 48 }, job: { l: 'job or school', hue: 38, s: 80, li: 50 }, kids: { l: 'own children', hue: 180, s: 55, li: 42 }, own: { l: 'own time and house', hue: 140, s: 50, li: 55 } };
function CarerWeek() {
  const [seed, setSeed] = useState(0); const [helps, setHelps] = useState<Help[]>([]); const w = carerWeek(seed, helps); const base = carerWeek(seed, []); const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <Frame id="carer-week" title="A week has 168 hours" sub="One square is one hour. Strain is a teaching index from 0 to 100 built from care hours, broken nights, sleep and own time; no published scale." src={['cl-aarp', 'cl-ahcj', 'cl-schulz', 'cl-gao', 'cl-fmla']}>
      <div className="mb-2 text-sm font-semibold">{w.who}</div>
      <svg viewBox="0 0 360 158" className="h-auto w-full" role="img" aria-label="One week, hour by hour"><title>{`${w.care} hours of care, ${w.sleep} of sleep, ${w.own} of own time`}</title>
        {[0, 6, 12, 18].map((h) => <text key={h} x={33 + h * 13.5} y={10} fontSize={10} fill="currentColor">{h === 0 ? 'midnight' : h === 12 ? 'noon' : h === 6 ? '6 am' : '6 pm'}</text>)}
        {w.grid.map((row, d) => <g key={days[d]}><text x={26} y={27 + d * 20} textAnchor="end" fontSize={10} fill="currentColor">{days[d]}</text>{row.map((s, h) => { const c = SLOT[s]; return <rect key={h} x={32 + h * 13.5} y={16 + d * 20} width={12.4} height={17} rx={2.5} fill={`hsl(${c.hue} ${c.s}% ${c.li}%)`} stroke={s === 'night' ? 'currentColor' : 'none'} strokeWidth={1.2} />; })}</g>)}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{(Object.keys(SLOT) as Slot[]).map((s) => <span key={s} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: `hsl(${SLOT[s].hue} ${SLOT[s].s}% ${SLOT[s].li}%)` }} />{SLOT[s].l}</span>)}</div>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-live="polite"><Stat label="Hours of care" value={w.care} tone={w.care >= 40 ? RED : undefined} /><Stat label="Nights broken" value={w.broken} tone={w.broken > 2 ? RED : undefined} /><Stat label="Sleep a night" value={(w.sleep / 7).toFixed(1)} /><Stat label="Strain" value={w.strain} tone={w.strain > 60 ? RED : w.strain > 35 ? AMBER : GREEN} /></div>
      <svg viewBox="0 0 360 22" className="h-auto w-full" role="img" aria-label="Strain before and now"><title>{`Strain ${w.strain}, was ${base.strain}`}</title><rect x={4} y={6} width={352} height={10} rx={5} fill="currentColor" fillOpacity={0.12} /><rect x={4} y={6} width={3.52 * w.strain} height={10} rx={5} fill={w.strain > 60 ? RED : w.strain > 35 ? AMBER : GREEN} /><path d={`M${4 + 3.52 * base.strain},2v18`} stroke="currentColor" strokeWidth={2} /></svg>
      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">{HELPS.map((h) => <Toggle key={h.k} label={h.l} hint={h.note} on={helps.includes(h.k)} onChange={(v) => setHelps((x) => (v ? [...x, h.k] : x.filter((y) => y !== h.k)))} />)}</div>
      <div className="mt-3 space-y-2"><Verdict tone={w.strain > 60 ? 'stop' : w.strain > 35 ? 'warn' : 'ok'} title={helps.length ? `Strain ${base.strain} to ${w.strain}` : `${w.care} hours of care this week. The US average is about 27; 1 in 4 carers give 40 or more`}>{w.broken > 2 ? 'Start with the nights. Broken sleep weighs more than any daytime hour.' : w.strain > 35 ? 'Now look for own time: a fixed relative and a day program free whole blocks.' : 'Keep the help that worked and write down who does it when someone falls ill.'}</Verdict>
        {w.teen && <Verdict tone="info" title="She is 17">Three to five million US children may be carers. Most carer programs and job leave are built for adults, so the way in is the school: a counselor, flexible deadlines, and adult help for the tasks a teenager should not carry.</Verdict>}</div>
      <div className="mt-3"><Next onClick={() => { setSeed((s) => s + 1); setHelps([]); }}>Next carer</Next></div>
    </Frame>
  );
}

/* ───────────── 4b. cost ───────────── */
const usd = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`;
function CostCoach() {
  const [seed, setSeed] = useState(0); const c = useMemo(() => costCase(seed), [seed]); const [pick, setPick] = useState<number[]>([0, 0, 0, 0]); const [plan, setPlan] = useState(false);
  const now = priced(c.cover, c.drugs, pick), start = priced(c.cover, c.drugs, [0, 0, 0, 0]); const bestPick = cheapest(c.drugs); const best = priced(c.cover, c.drugs, bestPick); const cov = COVERS[c.cover]; const medicare = c.cover === 'd26' || c.cover === 'd27';
  const bills = plan && medicare && cov.cap ? spread(now.months, cov.cap) : now.months; const top = Math.max(50, ...start.months, ...bills); const nice = Math.ceil(top / 100) * 100;
  const said = now.unsafe.length > 0; const there = !said && now.total <= best.total + 1;
  return (
    <Frame id="cost-coach" title="The same treatment for less" sub="Prices are invented; the plan rules are real. Find the cheapest list that still treats every condition." src={['cl-partd', 'cl-kff27', 'cl-insulin', 'cl-m3p', 'cl-chandra']}>
      <div className="mb-1 text-sm"><strong>{c.who}.</strong> {cov.l}{cov.ded ? `: pays the first ${usd(cov.ded)}, then ${Math.round(cov.share * 100)}%, never more than ${usd(cov.cap ?? 0)} a year` : ': pays the full price'}{medicare ? '. Insulin: $35 a month each, no deductible' : ''}.</div>
      <div className="mt-2 space-y-2">
        {c.drugs.map((d, i) => { const o = d.opts[pick[i] ?? 0]; return (
          <div key={d.id} className="rounded-xl border p-2.5"><div className="mb-1.5 text-sm font-semibold">{d.name} <span className="font-normal text-muted-foreground">for {d.use}</span></div>
            <div className="flex flex-wrap gap-1.5">{d.opts.map((x, j) => <Chip key={x.l} on={(pick[i] ?? 0) === j} onClick={() => setPick((p) => p.map((v, k) => (k === i ? j : v)))}>{x.l} ({usd(x.list)})</Chip>)}</div>
            <p className={cn('mt-1.5 text-xs', o.safe ? 'text-muted-foreground' : 'font-medium text-rose-700 dark:text-rose-300')}>{o.safe ? '' : 'Not safe. '}{o.say}</p></div>); })}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">In brackets: full price a month.</p>
      <svg viewBox="0 0 360 150" className="mt-2 h-auto w-full" role="img" aria-label="What the person pays each month"><title>{`Paid each month, ${usd(now.total)} in the year`}</title>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={40} x2={354} y1={126 - f * 108} y2={126 - f * 108} stroke="currentColor" strokeOpacity={0.15} /><text x={36} y={130 - f * 108} textAnchor="end" fontSize={10} fill="currentColor">{usd(nice * f)}</text></g>)}
        {bills.map((b, i) => <g key={i}><rect x={44 + i * 26} y={126 - (start.months[i] / nice) * 108} width={20} height={(start.months[i] / nice) * 108} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeDasharray="3 2" /><rect x={44 + i * 26} y={126 - (b / nice) * 108} width={20} height={(b / nice) * 108} rx={2} fill={said ? 'hsl(350 72% 50%)' : 'hsl(160 60% 40%)'} /><text x={54 + i * 26} y={140} textAnchor="middle" fontSize={10} fill="currentColor">{'JFMAMJJASOND'[i]}</text></g>)}
      </svg>
      <p className="text-xs text-muted-foreground">Bars: what the person pays each month. Dashed: the list as first written.</p>
      {medicare && <div className="mt-2"><Toggle label="Spread the bills (Medicare Prescription Payment Plan)" on={plan} onChange={setPlan} hint="Joined in January. The same total, no lump at the start of the year" /></div>}
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-3" aria-live="polite"><Stat label="Paid in the year" value={usd(now.total)} /><Stat label="As first written" value={usd(start.total)} /><Stat label="Highest month" value={usd(Math.max(...bills))} /></div>
      <Verdict tone={said ? 'stop' : there ? 'ok' : 'info'} title={said ? 'Cheaper on paper, not treatment' : there ? `The cheapest safe list: ${usd(start.total - now.total)} saved` : 'There is still money on the table'}>{said ? `${now.unsafe.map((i) => c.drugs[i].name).join(', ')}: skipping and stretching is what people do in silence. Ask "how often do you go without because of the cost?" and offer one of the other rows.` : there ? 'Same conditions, same protection. Ask the pharmacist to run the new list before the visit ends.' : 'Look for a generic, a listed alternative, a 90-day supply, or a drug that is no longer needed.'}</Verdict>
      <div className="mt-3"><Next onClick={() => { setSeed((s) => s + 1); setPick([0, 0, 0, 0]); setPlan(false); }}>Next person</Next></div>
    </Frame>
  );
}

export const TOOLS_CL: Record<string, () => ReactElement> = {
  'panel-board': () => <PanelBoard />,
  'run-chart': () => <RunChart />,
  'time-math': () => <TimeMath />,
  'med-rec': () => <MedRec />,
  'lace': () => <Lace />,
  'first-month': () => <FirstMonth />,
  'video-or-visit': () => <VideoOrVisit />,
  'alarm-limits': () => <AlarmLimits />,
  'reach-gap': () => <ReachGap />,
  'carer-week': () => <CarerWeek />,
  'cost-coach': () => <CostCoach />,
};
