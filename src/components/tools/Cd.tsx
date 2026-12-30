/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Trend, Key } from '@/components/care/Trend';
import { Crowd } from '@/components/care/Crowd';
import { GrowthChart } from '@/components/care/GrowthChart';
import { Timeline } from '@/components/care/Timeline';
import { BodyMap } from '@/components/skin/BodyMap';
import { atZ, pct, phi, zOf, type Sex } from '@/lib/growth';
import { normals } from '@/lib/longrun';
import { pathOf } from '@/lib/plot';
import { rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CLS, DX, FORMS, SD1, TALK, afterFall, ahead, bestMove, bmiOf, channelGain, clamp, clsOf, covered, dayAt, dayCurve, dueFor, endOf, epiMg, gone, goneYet, growKid, hoursOf, injector, kidOf, labelOf, lag, medianRate, nasal, p85, p95, pct95, round, shuffle, startPlan, target, usual, velErr, velocity, weekOf, weekOf26,
  type Ans, type Dx, type Ecz, type Form, type Ige, type Move, type OFood, type Test,
} from '@/lib/clinical/cd';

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
const Next = ({ onClick, children = 'Next child' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;
const SexPick = ({ v, on }: { v: Sex; on: (s: Sex) => void }) => <Segmented value={v} onChange={on} label="Chart" options={[{ v: 'girl', l: 'Girl' }, { v: 'boy', l: 'Boy' }]} />;
const ftIn = (cm: number) => { const t = Math.round(cm / 2.54); return `${Math.floor(t / 12)} ft ${t % 12} in`; };
const lb = (kg: number) => `${Math.round(kg * 2.20462)} lb`;

/* ───────────── 1a. BMI map ───────────── */
const AGES35 = Array.from({ length: 35 }, (_, i) => 2 + i * 0.5);
const KIDS: { l: string; v: { sex: Sex; age: number; cm: number; kg: number } }[] = [
  { l: 'Girl, 12', v: { sex: 'girl', age: 12, cm: 152, kg: 61.5 } }, { l: 'Boy, 4', v: { sex: 'boy', age: 4, cm: 104, kg: 24.5 } }, { l: 'Boy, 9, big frame', v: { sex: 'boy', age: 9, cm: 140, kg: 38 } }, { l: 'Girl, 16', v: { sex: 'girl', age: 16, cm: 163, kg: 104 } },
];
function BmiMap() {
  const [k, setK] = useState(KIDS[0].v); const [gain, setGain] = useState(3);
  const bmi = bmiOf(k.kg, k.cm); const c = clsOf(k.sex, k.age, bmi); const p = pct95(k.sex, k.age, bmi); const due = dueFor(k.age, c);
  const path = useMemo(() => ahead(k.sex, k.age, k.cm, k.kg, gain, 3), [k, gain]); const end = path[path.length - 1]; const endC = clsOf(k.sex, end[0], end[1]);
  const top = 46; const cut = (m: number, cap: number) => (a: number) => Math.min(cap, p95(k.sex, a) * m);
  const lines: { f: (a: number) => number; l: string; hue: number }[] = [{ f: (a) => p85(k.sex, a), l: '85th', hue: 48 }, { f: (a) => p95(k.sex, a), l: '95th', hue: 32 }, { f: cut(1.2, 35), l: '120%', hue: 14 }, { f: cut(1.4, 40), l: '140%', hue: 345 }];
  const set = (x: Partial<typeof k>) => setK((o) => ({ ...o, ...x }));
  return (
    <Frame id="bmi-map" title="Where does this child stand?" sub="US cut-offs by age and sex. The dashed line plays three years forward: the child grows along the same height channel and gains the weight you set. A teaching model." src={['cd-ema-95', 'cd-aap-flow', 'cd-cdc-bmi', 'cd-cdc-85', 'cd-aap-key']}>
      <Presets items={KIDS} onPick={setK} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Plot x={[2, 20.6]} y={[12, top]} xTicks={[2, 5, 8, 11, 14, 17, 20]} yTicks={[15, 20, 25, 30, 35, 40, 45]} xLabel="Age, years" yLabel="BMI, kg/m²" h={270} title={`BMI ${bmi.toFixed(1)} at ${k.age} years: ${CLS[c].name}`}>
            {(sx, sy) => (
              <g>
                {lines.map((l, i) => { const up = i < 3 ? lines[i + 1].f : () => top; return <path key={l.l} d={`${pathOf(AGES35.map((a) => [a, l.f(a)]), sx, sy)} ${pathOf([...AGES35].reverse().map((a) => [a, up(a)]), sx, sy).replace('M', 'L')}Z`} fill={`hsl(${l.hue} 80% 55% / .16)`} />; })}
                {lines.map((l) => <g key={l.l}><path d={pathOf(AGES35.map((a) => [a, l.f(a)]), sx, sy)} fill="none" stroke={`hsl(${l.hue} 75% 48%)`} strokeWidth={1.6} /><text x={sx(19.1)} y={sy(l.f(19)) + 3} fontSize={10} className="fill-current">{l.l}</text></g>)}
                <path d={pathOf(path.map(([a, b]) => [a, clamp(b, 12, top)]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.2} strokeDasharray="4 3" />
                <circle cx={sx(end[0])} cy={sy(clamp(end[1], 12, top))} r={3.5} fill="none" stroke={BLUE} strokeWidth={2} />
                <circle cx={sx(k.age)} cy={sy(clamp(bmi, 12, top))} r={5.5} fill={BLUE} />
              </g>
            )}
          </Plot>
          <div className="mt-2 grid grid-cols-3 gap-2"><Stat label="BMI, kg/m²" value={bmi.toFixed(1)} /><Stat label="% of the 95th" value={`${Math.round(p)}%`} tone={`hsl(${CLS[c].hue} 70% 45%)`} /><Stat label="In 3 years" value={end[1].toFixed(1)} /></div>
        </div>
        <div className="space-y-3">
          <SexPick v={k.sex} on={(sex) => set({ sex })} />
          <Slider label="Age" unit=" years" value={k.age} min={2} max={19} step={0.5} onChange={(age) => set({ age })} />
          <Slider label="Height" unit=" cm" value={k.cm} min={80} max={195} onChange={(cm) => set({ cm })} hint={ftIn(k.cm)} />
          <Slider label="Weight" unit=" kg" value={k.kg} min={9} max={150} step={0.5} onChange={(kg) => set({ kg })} hint={lb(k.kg)} />
          <Slider label="Weight gain from now" unit=" kg a year" value={gain} min={0} max={12} step={0.5} onChange={setGain} />
        </div>
      </div>
      <div className="mt-3 space-y-3">
        <Verdict tone={c === 'usual' ? 'ok' : c === 'low' || c === 'over' ? 'info' : 'warn'} title={CLS[c].name}>
          {bmi.toFixed(1)} ÷ {p95(k.sex, k.age).toFixed(1)} (the 95th percentile here) = {Math.round(p)}%. {c === 'c2' || c === 'c3' ? 'Above the 95th, plain percentiles bunch up at 99. Percent of the 95th is the number to follow.' : c === 'usual' ? 'One more point a year is all that is needed.' : 'One point is a position. Two or more show the direction.'}
          {k.age >= 5.5 && <> On the WHO reference the same BMI is {zOf('bmi', k.sex, k.age * 12, bmi).toFixed(1)} SD from the middle.</>}
        </Verdict>
        <Verdict tone="info" title={gain === 0 ? 'Growing into the weight' : `At ${gain} kg a year`}>
          After {round(end[0] - k.age, 1)} years: BMI {end[1].toFixed(1)}, {Math.round(pct95(k.sex, end[0], end[1]))}% of the 95th, {CLS[endC].name.toLowerCase()}. {k.age < 12 ? 'A child who is still growing often needs no loss at all: a slower gain does the work.' : 'Late in puberty height gives less help, so waiting costs more.'}
        </Verdict>
        <div className="grid gap-2 sm:grid-cols-2">{due.map((d) => <div key={d.t} className="rounded-xl border p-3 text-sm"><div className="flex items-start justify-between gap-2"><span className="font-semibold">{d.t}</span><span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs', d.tone === 'do' ? 'bg-primary/15' : 'bg-muted')}>{d.tone === 'do' ? 'do' : 'may'}</span></div><div className="text-muted-foreground">{d.why}</div></div>)}</div>
      </div>
    </Frame>
  );
}

/* ───────────── 1b. program hours ───────────── */
function ProgramDose() {
  const [per, setPer] = useState(1); const [min, setMin] = useState(60); const [weeks, setWeeks] = useState(16); const [share, setShare] = useState(75); const [move, setMove] = useState(true); const [travel, setTravel] = useState(40);
  const h = hoursOf(per, min, weeks, share); const at = weekOf26(per, min, share); const full = h >= 26 - 1e-9;
  const pts: [number, number][] = Array.from({ length: weeks + 1 }, (_, w) => [w, hoursOf(per, min, w, share)]);
  const planned = hoursOf(per, min, weeks, 100); const maxH = Math.max(40, Math.ceil(planned / 20) * 20);
  const fixes = [
    { l: 'Everyone comes every time', v: hoursOf(per, min, weeks, 100) }, { l: 'One more session a week', v: hoursOf(per + 1, min, weeks, share) }, { l: '30 minutes longer', v: hoursOf(per, min + 30, weeks, share) }, { l: '8 weeks more', v: hoursOf(per, min, weeks + 8, share) },
  ];
  const rows = [{ l: 'All programs', m: -0.7, lo: -1, hi: -0.3, n: '28 trials, 4,494 children', on: !(full && move) }, { l: '26 h or more, with activity', m: -1.4, lo: -2.2, hi: -0.6, n: '11 trials, 1,087 children', on: full && move }];
  return (
    <Frame id="program-dose" title="How many hours does it take?" sub="Contact time is the dose of a family program. Build one and see which trial group it belongs to." src={['cd-uspstf', 'cd-aap-key']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Trend h={210} x={[0, Math.max(12, weeks)]} y={[0, maxH]} xLabel="Week" yLabel="Hours with the family" title={`${h} hours by week ${weeks}`} band={{ lo: 26, hi: maxH, label: '26 hours or more' }}
            series={[{ name: 'planned', pts: Array.from({ length: weeks + 1 }, (_, w) => [w, hoursOf(per, min, w, 100)] as [number, number]), hue: 212, dash: true, faint: true }, { name: 'attended', pts, hue: 32 }]} />
          <Key items={[{ label: 'attended', hue: 32 }, { label: 'planned', hue: 212, dash: true }]} />
          <Plot h={120} x={[-2.6, 0.5]} y={[0, 2]} xTicks={[-2.5, -2, -1.5, -1, -0.5, 0]} xLabel="BMI change against usual care, kg/m²" title="Trial results by hours" pad={{ l: 14, r: 12, t: 6, b: 34 }}>
            {(sx, sy) => rows.map((r, i) => { const y = sy(1.35 - i); return <g key={r.l} opacity={r.on ? 1 : 0.35}><text x={sx(-2.55)} y={y - 9} fontSize={10} className="fill-current">{r.l}</text><line x1={sx(r.lo)} x2={sx(r.hi)} y1={y} y2={y} stroke={r.on ? GREEN : 'currentColor'} strokeWidth={3} strokeLinecap="round" /><rect x={sx(r.m) - 5} y={y - 5} width={10} height={10} fill={r.on ? GREEN : 'currentColor'} /></g>; })}
          </Plot>
        </div>
        <div className="space-y-3">
          <Slider label="Sessions a week" value={per} min={1} max={4} onChange={setPer} />
          <Slider label="Length of a session" unit=" min" value={min} min={30} max={120} step={15} onChange={setMin} />
          <Slider label="Weeks" value={weeks} min={4} max={52} onChange={setWeeks} />
          <Slider label="Sessions the family can come to" unit="%" value={share} min={30} max={100} step={5} onChange={setShare} />
          <Slider label="Travel, both ways" unit=" min" value={travel} min={0} max={180} step={10} onChange={setTravel} />
          <Toggle label="Activity during the sessions" on={move} onChange={setMove} hint="Moving together, not only talking about it" />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Hours attended" value={h} tone={full ? GREEN : AMBER} /><Stat label="26 h reached" value={at === null ? 'never' : `week ${at}`} /><Stat label="Family travel" value={`${Math.round((per * weeks * share * travel) / 6000)} h`} /></div>
      <div className="mt-3 space-y-3">
        <Verdict tone={full && move ? 'ok' : 'warn'} title={full ? (move ? 'A full dose' : 'Enough hours, but sitting still') : `${round(26 - h, 1)} hours short`}>
          {full && move ? 'In 11 trials like this, BMI ended 1.4 lower than with usual care (0.6 to 2.2), and weight 2.6 kg lower.' : `Expect the average of all programs: BMI 0.7 lower than usual care (0.3 to 1.0). ${full ? 'The larger effect came from programs with supervised activity.' : ''}`} The programs did not raise disordered eating.
        </Verdict>
        {!full && <div className="flex flex-wrap gap-2 text-xs">{fixes.map((f) => <span key={f.l} className={cn('rounded-full border px-2.5 py-1', f.v >= 26 && 'border-emerald-500 bg-emerald-500/10')}>{f.l}: {f.v} h{f.v >= 26 ? ', enough' : ''}</span>)}</div>}
      </div>
    </Frame>
  );
}

/* ───────────── 1c. the talk ───────────── */
function KidTalk() {
  const [i, setI] = useState(0); const [log, setLog] = useState<number[]>([]); const [run, setRun] = useState(1);
  const done = i >= TALK.length; const turn = TALK[Math.min(i, TALK.length - 1)]; const picked = log[i];
  const order = useMemo(() => shuffle(rng(run * 17 + i * 5), [0, 1, 2]), [run, i]);
  const score = log.reduce((a, o, j) => a + (TALK[j]?.opts[o]?.d ?? 0), 0); const trust = clamp(50 + score * 6, 0, 100);
  const course = log.map((_, j) => [j + 1, clamp(50 + log.slice(0, j + 1).reduce((a, o, m) => a + (TALK[m]?.opts[o]?.d ?? 0), 0) * 6, 0, 100)] as [number, number]);
  return (
    <Frame id="kid-talk" title="Talking about weight without shame" sub="Three visits with Maya and her father. Pick what you say, then watch how open she stays. The trust line is a teaching device." src={['cd-aap-full']}>
      <Trend h={130} x={[0, 6]} y={[0, 100]} yTicks={[0, 50, 100]} xTicks={[0, 1, 2, 3, 4, 5, 6]} xLabel="Turn of the talk" yLabel="How open Maya is" title={`Openness ${trust} of 100`} series={[{ name: 'trust', pts: [[0, 50], ...course], hue: 32, dots: true }]} marks={[{ t: 4, label: 'visit 2' }, { t: 5, label: 'visit 3' }]} />
      {!done ? (
        <div className="mt-3 space-y-3">
          <p className="rounded-xl bg-muted/60 p-3 text-sm">{turn.scene}</p>
          <div className="grid gap-2">{order.map((o) => <Chip key={o} on={picked === o} disabled={picked !== undefined} tone={picked === undefined ? undefined : turn.opts[o].d > 0 ? 'right' : picked === o ? 'wrong' : undefined} onClick={() => setLog((l) => [...l.slice(0, i), o])}>“{turn.opts[o].say}”</Chip>)}</div>
          {picked !== undefined && <><Verdict tone={turn.opts[picked].d > 0 ? 'ok' : turn.opts[picked].d < -1 ? 'stop' : 'warn'} title={turn.opts[picked].d > 0 ? 'She looks up' : 'She looks at the floor'}>{turn.opts[picked].why}</Verdict><Button onClick={() => setI((v) => v + 1)}>Go on</Button></>}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <Verdict tone={score >= 10 ? 'ok' : score >= 2 ? 'info' : 'warn'} title={score >= 10 ? 'She will come back' : 'Some doors closed'}>Ask first. Person before condition. Name bullying as wrong. Praise what the family did, not the number. Watch for skipped meals, secret eating, vomiting and daily weighing, and refer early.</Verdict>
          <Button variant="outline" onClick={() => { setI(0); setLog([]); setRun((r) => r + 1); }}><RotateCcw className="h-4 w-4" /> Again</Button>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2a. a day on a stimulant ───────────── */
const hhmm = (h: number) => { const q = Math.round(h * 4) / 4; const H = Math.floor(q), m = Math.round((q - H) * 60); return `${((H + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${H % 24 < 12 ? 'AM' : 'PM'}`; };
function StimDay() {
  const [f, setF] = useState<Form>('oros'); const [first, setFirst] = useState(7); const [two, setTwo] = useState(false); const [second, setSecond] = useState(12); const [bed, setBed] = useState(21);
  const c = useClock({ rate: 1.2, max: 18 }); const now = 6 + c.t;
  const s = two && f !== 'non' ? second : null; const pts = useMemo(() => dayCurve(f, first, s), [f, first, s]);
  const school = covered(f, first, s, 8, 15); const home = covered(f, first, s, 16, 18); const eat = [12, 18].map((h) => dayAt(f, h, first, s)); const atBed = dayAt(f, bed, first, s);
  const word = (e: number) => (f === 'non' ? 'steady' : e >= 0.5 ? 'low' : e >= 0.2 ? 'less' : 'usual');
  const here = dayAt(f, now, first, s); const scene = now < first ? 'Before the dose: breakfast now, while the appetite is there.' : now < 8 ? 'Getting ready. A dose works only once it is in: allow half an hour or more.' : now < 15 ? (here >= 0.5 ? 'School, and the drug is working.' : 'School, with little drug effect.') : now < 16 ? 'On the way home. A sharp drop can bring an hour of irritability.' : now < 18.25 ? (here >= 0.5 ? 'Homework with cover.' : 'Homework without cover: short blocks, breaks, a quiet place.') : now < bed ? 'Evening: appetite returns when the drug leaves. A second supper is fine.' : here >= 0.2 ? 'Bedtime, and the drug is still there: sleep comes late.' : 'Bedtime, drug gone.';
  return (
    <Frame id="stim-day" title="One day on ADHD medicine" sub="The curve is the share of the full effect. Shapes are teaching curves built from the label times." src={['cd-concerta', 'cd-amph', 'cd-aap-adhd']}>
      <Segmented value={f} onChange={setF} label="Medicine" options={FORMS.map((x) => ({ v: x.id, l: x.name }))} />
      <p className="mt-2 text-sm text-muted-foreground">{FORMS.find((x) => x.id === f)?.say}</p>
      <div className="mt-3 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0">
          <Plot h={230} x={[6, 24]} y={[0, 1.12]} xTicks={[6, 9, 12, 15, 18, 21, 24]} yTicks={[0, 0.5, 1]} xLabel="Hour of the day" yLabel="Effect" title={`Effect over the day, ${FORMS.find((x) => x.id === f)?.name ?? ''}`}>
            {(sx, sy) => (
              <g>
                {[{ a: 8, b: 15, l: 'school', h: 212 }, { a: 16, b: 18, l: 'home', h: 38 }, { a: bed, b: 24, l: 'sleep', h: 262 }].map((z) => <g key={z.l}><rect x={sx(z.a)} y={sy(1.12)} width={Math.max(1, sx(z.b) - sx(z.a))} height={sy(0) - sy(1.12)} fill={`hsl(${z.h} 70% 55% / .13)`} /><text x={(sx(z.a) + sx(z.b)) / 2} y={sy(1.12) + 11} textAnchor="middle" fontSize={10} className="fill-current">{z.l}</text></g>)}
                <path d={`${pathOf(pts, sx, sy)} L${sx(24)},${sy(0)} L${sx(6)},${sy(0)}Z`} fill="hsl(20 80% 55% / .22)" /><path d={pathOf(pts, sx, sy)} fill="none" stroke="hsl(20 80% 50%)" strokeWidth={2.4} />
                <line x1={sx(6)} x2={sx(24)} y1={sy(0.5)} y2={sy(0.5)} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 3" />
                {[7.5, 12, 18].map((m) => <g key={m} transform={`translate(${sx(m)} ${sy(0) - 9})`} className="text-muted-foreground"><circle r={5} fill="hsl(var(--card))" stroke="currentColor" /><circle r={2} fill="currentColor" /></g>)}
                {[first, ...(s !== null ? [s] : [])].map((d, i) => <path key={i} d={`M${sx(d)},${sy(0) - 2}l-4,8h8Z`} fill={RED} />)}
                <line x1={sx(Math.min(24, now))} x2={sx(Math.min(24, now))} y1={sy(1.12)} y2={sy(0)} stroke="currentColor" strokeWidth={1.4} /><circle cx={sx(Math.min(24, now))} cy={sy(here)} r={4} fill="currentColor" />
              </g>
            )}
          </Plot>
          <div className="text-xs text-muted-foreground">Red mark: dose. Ring: meal. Dashed line: half the full effect.</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="soft" onClick={() => { if (c.t >= 18) c.setT(0); c.setRunning(!c.running); }}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Play the day</>}</Button>
            <Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Morning</Button>
          </div>
          <p className="mt-2 rounded-xl bg-muted/60 p-2.5 text-sm" aria-live="polite"><b>{hhmm(Math.min(24, now))}</b> {scene}</p>
        </div>
        <div className="space-y-3">
          <Slider label={`First dose: ${hhmm(first)}`} value={first} min={6} max={11} step={0.25} onChange={setFirst} />
          {f !== 'non' && <Toggle label="Short dose later in the day" on={two} onChange={setTwo} hint="A second short tablet, or a booster after a long one" />}
          {f !== 'non' && two && <Slider label={`Second dose: ${hhmm(second)}`} value={second} min={11} max={18} step={0.25} onChange={setSecond} />}
          <Slider label={`Bedtime: ${hhmm(bed)}`} value={bed} min={19} max={23} step={0.25} onChange={setBed} />
          <div className="grid grid-cols-2 gap-2"><Stat label="School covered" value={`${school}%`} tone={school >= 80 ? GREEN : AMBER} /><Stat label="Homework covered" value={`${home}%`} tone={home >= 80 ? GREEN : AMBER} /><Stat label="Appetite, lunch" value={word(eat[0])} /><Stat label="Appetite, supper" value={word(eat[1])} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={f !== 'non' && atBed >= 0.2 ? 'warn' : school >= 80 ? 'ok' : 'info'} title={f === 'non' ? 'No peak and no gap' : atBed >= 0.2 ? 'Still working at bedtime' : school >= 80 ? 'The school day is covered' : 'A gap at school'}>
        {f === 'non' ? 'The average effect is smaller (0.7 against 1.0 for stimulants), but it is there at breakfast and at night. Give it weeks, not days.' : atBed >= 0.2 ? 'Move the dose earlier, choose a shorter form, or drop the late dose before you add anything for sleep.' : school >= 80 ? 'Ask what matters most: school, homework, the bus, sport, driving at night. The form follows the need.' : 'Change the form or add a noon dose. Do not raise the dose to stretch the hours: a higher peak is what brings flatness and lost appetite.'}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 2b. titration ───────────── */
const MOVES: { v: Move; l: string }[] = [{ v: 'up', l: 'One step up' }, { v: 'hold', l: 'Hold' }, { v: 'down', l: 'One step down' }, { v: 'change', l: 'Change the drug' }];
function AdhdTitrate() {
  const [seed, setSeed] = useState(3); const [doses, setDoses] = useState<number[]>([0]); const [said, setSaid] = useState<{ m: Move; ok: boolean; best: Move; why: string } | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  const k = useMemo(() => kidOf(seed), [seed]); const weeks = useMemo(() => doses.map((d, i) => weekOf(k, d, i, seed)), [k, doses, seed]); const w = weeks[weeks.length - 1];
  const best = useMemo(() => { const b = bestMove(w); const flatAbove = weeks.some((x) => x.flat && x.dose === w.dose + 18); return b.m === 'up' && flatAbove ? { m: 'change' as Move, why: `At ${w.dose} mg it does too little, one step higher it flattens the child. There is no good dose of this drug here: try the other stimulant family.` } : b; }, [w, weeks]);
  const over = said?.ok && (best.m === 'hold' || best.m === 'change');
  const act = (m: Move) => { if (said) return; const right = m === best.m; setSaid({ m, ok: right, best: best.m, why: best.why }); setN((v) => v + 1); if (right) setOk((v) => v + 1); };
  const go = () => { if (!said) return; const step = said.best === 'up' ? 18 : said.best === 'down' ? -18 : 0; setDoses((d) => [...d, clamp(w.dose + step, 0, 54)]); setSaid(null); };
  const fresh = () => { setSeed((x) => x + 1); setDoses([0]); setSaid(null); };
  const last = Math.max(4, weeks.length - 1);
  return (
    <Frame id="adhd-titrate" title="Find the dose, week by week" sub="A new child each time on 12-hour methylphenidate. Home and school rate the problems each week: 100 is where they started. Aim: 60 or less in both places, with a child who is still himself or herself." src={['cd-concerta', 'cd-aap-adhd']}>
      <p className="mb-2 text-sm"><b>{k.name}</b>, {k.age} years, {k.kg} kg. Diagnosed with ADHD, in a behavior program, and still {k.worry}.</p>
      <Trend h={200} x={[0, last]} y={[0, 120]} yTicks={[0, 30, 60, 90, 120]} xTicks={Array.from({ length: last + 1 }, (_, i) => i)} xLabel="Week" yLabel="Problems, % of the start" title={`Ratings over ${weeks.length} weeks`} band={{ lo: 0, hi: 60, label: 'good response' }}
        series={[{ name: 'home', pts: weeks.map((x, i) => [i, x.home]), hue: 38, dots: true }, { name: 'school', pts: weeks.map((x, i) => [i, x.school]), hue: 212, dots: true }]} />
      <Key items={[{ label: 'home', hue: 38 }, { label: 'school', hue: 212 }]} />
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs" aria-label="Doses so far">{doses.map((d, i) => <span key={i} className="rounded-lg bg-muted px-2 py-1 tabular-nums">wk {i}: {d} mg</span>)}</div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Dose now" value={`${w.dose} mg`} /><Stat label="Appetite loss, 0 to 10" value={w.appetite} tone={w.appetite >= 7 ? RED : undefined} /><Stat label="Pulse" value={w.pulse} /><Stat label="Mood" value={w.flat ? 'flat, tearful' : 'as usual'} tone={w.flat ? RED : undefined} /></div>
      <div className="mt-3">
        <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">What now?</span><span className="text-xs text-muted-foreground" aria-live="polite">{ok} of {n} right</span></div>
        <div className="flex flex-wrap gap-1.5">{MOVES.map((m) => <Chip key={m.v} on={said?.m === m.v} disabled={!!said} tone={said ? (m.v === said.best ? 'right' : m.v === said.m ? 'wrong' : undefined) : undefined} onClick={() => act(m.v)}>{m.l}</Chip>)}</div>
      </div>
      {said && <div className="mt-3"><Verdict tone={said.ok ? 'ok' : 'warn'} title={said.ok ? 'Yes' : `Better: ${MOVES.find((m) => m.v === said.best)?.l.toLowerCase() ?? ''}`}>{said.why}</Verdict></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {said && !over && <Button onClick={go}>{said.best === 'hold' || said.best === 'change' ? 'See one more week' : 'Next week'}</Button>}
        <Next onClick={fresh} />
      </div>
    </Frame>
  );
}

/* ───────────── 2c. growth on a stimulant ───────────── */
function GrowthOnStim() {
  const [m, setM] = useState<'height' | 'weight'>('height'); const [sex, setSex] = useState<Sex>('boy'); const [z, setZ] = useState(0); const [years, setYears] = useState(3); const [mult, setMult] = useState(1); const [off, setOff] = useState(false);
  const a0 = 6; const base = m === 'height' ? 2 : 2.7; const keep = m === 'weight' && off ? 0.55 : 1; const top = m === 'weight' ? 10 : 13;
  const loss = (t: number) => { const on = lag(t, base) * mult * keep; const wob = m === 'weight' && off ? 0.35 * mult * Math.sin(2 * Math.PI * t) : 0; return Math.max(0, on + wob); };
  const ts = Array.from({ length: Math.round(years * 4) + 1 }, (_, i) => i / 4);
  const free: [number, number][] = ts.map((t) => [a0 + t, round(atZ(m, sex, (a0 + t) * 12, z), 1)]); const on: [number, number][] = ts.map((t) => [a0 + t, round(Math.max(8, atZ(m, sex, (a0 + t) * 12, z) - loss(t)), 1)]);
  const endAge = a0 + years; const d = loss(years); const zEnd = zOf(m, sex, endAge * 12, on[on.length - 1][1]); const drop = z - zEnd;
  return (
    <Frame id="growth-on-stim" title="Three years of growth on a stimulant" sub="Average size of the effect from the label: about 2 cm and 2.7 kg over 3 years. The curve between is a teaching model." src={['cd-concerta', 'cd-waxmonsky', 'cd-mta']}>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0">
          <GrowthChart measure={m} sex={sex} from={5} to={Math.min(top, Math.max(8, endAge + 1))} pts={on} extra={[{ name: 'without', pts: free, hue: 150 }]} title={`${m} from 6 to ${endAge} years`} />
          <Key items={[{ label: 'on the medicine', hue: 246 }, { label: 'without', hue: 150 }]} />
        </div>
        <div className="space-y-3">
          <Segmented value={m} onChange={(v) => { setM(v); setYears((y) => Math.min(y, v === 'weight' ? 4 : 6)); }} label="Show" options={[{ v: 'height', l: 'Height' }, { v: 'weight', l: 'Weight' }]} />
          <SexPick v={sex} on={setSex} />
          <Slider label="Start channel, SD" value={z} min={-1.5} max={1.5} step={0.5} onChange={setZ} />
          <Slider label="Years on the medicine" value={years} min={1} max={m === 'weight' ? 4 : 6} step={0.5} onChange={setYears} />
          <Slider label="This child’s effect, times the average" value={mult} min={0} max={3} step={0.25} onChange={setMult} />
          <Toggle label="Breaks in the summer" on={off} onChange={setOff} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label={`Behind, ${m === 'height' ? 'cm' : 'kg'}`} value={d.toFixed(1)} /><Stat label="Fall in SD" value={Math.max(0, drop).toFixed(2)} tone={drop >= 0.5 ? AMBER : undefined} /><Stat label="Percentile now" value={Math.round(pct(zEnd))} /></div>
      <div className="mt-3 space-y-2">
        <Verdict tone={drop >= 0.5 ? 'warn' : 'ok'} title={drop >= 0.5 ? 'More than a medicine usually does' : 'Within the usual effect'}>{drop >= 0.5 ? 'A drop of half an SD deserves a full look: food, sleep, dose, celiac disease, thyroid. Do not write it all off to the tablet.' : 'Keep plotting every 3 to 6 months. In this model most of the gap opens early.'}</Verdict>
        <Verdict tone="info" title={off ? 'What the breaks bought' : 'What about a break?'}>{m === 'height' ? 'In a 30-month trial, children who were falling behind got drug holidays, an extra 150 kcal drink, or watching alone. None of the three sped up height.' : 'In the same 30-month trial, weight recovered in all three groups: holidays, an extra drink, and watching alone.'} Ask what the break would cost at home and in summer school before you offer it.</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 3a. epinephrine ───────────── */
const BANDS = [{ k: 'pen 0.1', lo: 7.5, hi: 15, l: '0.1 mg', row: 0 }, { k: 'pen 0.15', lo: 15, hi: 30, l: '0.15 mg', row: 0 }, { k: 'pen 0.3', lo: 30, hi: 70, l: '0.3 mg', row: 0 }, { k: 'nose 1', lo: 15, hi: 30, l: '1 mg', row: 1 }, { k: 'nose 2', lo: 30, hi: 70, l: '2 mg', row: 1 }];
function EpiDevice() {
  const [kg, setKg] = useState(18); const [age, setAge] = useState(5); const [dev, setDev] = useState<'pen' | 'nose' | 'vial'>('pen');
  const c = useClock({ rate: 1.5, max: 20 }); const min = c.t;
  const teen = age >= 13; const mg = epiMg(kg, teen); const pen = injector(kg); const nose = nasal(kg); const gap = 5;
  const site = dev === 'nose' ? 'one nostril' : 'middle of the outer thigh';
  const steps = [
    { t: 0, w: dev === 'nose' ? `Spray ${nose === null ? '' : `${nose} mg `}into one nostril. Do not test-spray, do not let the child sniff.` : dev === 'pen' ? `Injector into the ${site}, through clothes if needed. Hold as the label says.` : `Draw up ${mg.toFixed(2)} mL of the 1 mg/mL solution. Inject into the muscle of the ${site}.`, l: 'Epinephrine first' },
    { t: 1, w: 'Lie flat with the legs raised. Sit up if breathing is hard. Do not stand or walk.', l: 'Position' }, { t: 2, w: 'Say “anaphylaxis”. Note the time of the dose.', l: 'Call 911' },
    { t: gap, w: dev === 'nose' ? 'Symptoms still there or back: second spray, same nostril, new device.' : 'Symptoms still there or back after 5 to 15 minutes: second dose.', l: 'Second dose' }, { t: 15, w: 'Even if all is well: a second wave comes in about 6 or 7 of 100 (0.4 to 20 in studies).', l: 'To the hospital' },
  ];
  const cur = [...steps].reverse().find((s) => min >= s.t) ?? steps[0];
  const wide = dev === 'pen' && pen ? pen.mg / kg : dev === 'vial' ? mg / kg : null;
  const L = 52, R = 350; const x = (v: number) => L + ((clamp(v, 5, 70) - 5) / 65) * (R - L);
  return (
    <Frame id="epi-device" title="Which device, which dose, what next" sub="Weight sets the dose. Set the child, pick the device, then play the first 20 minutes." src={['cd-anaph', 'cd-neffy', 'cd-wao']}>
      <Presets items={[{ l: 'Toddler, 11 kg', v: [1, 11] }, { l: 'Kindergarten, 18 kg', v: [5, 18] }, { l: 'Third grade, 27 kg', v: [8, 27] }, { l: 'Teen, 58 kg', v: [15, 58] }]} onPick={([a, w]) => { setAge(a); setKg(w); c.reset(); }} />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 132" className="h-auto w-full" role="img" aria-label={`Device bands for ${kg} kg`}>
            <title>{`Device bands for ${kg} kg`}</title>
            <g fontSize={10} className="fill-current"><text x={2} y={35}>Injector</text><text x={2} y={75}>Nasal</text>{[5, 15, 30, 45, 60, 70].map((v) => <text key={v} x={x(v)} y={112} textAnchor="middle">{v}</text>)}<text x={(L + R) / 2} y={128} textAnchor="middle">Weight, kg</text></g>
            {BANDS.map((b) => { const on = kg >= b.lo && (kg < b.hi || b.hi === 70); return <g key={b.k}><rect x={x(b.lo) + 1} y={18 + b.row * 40} width={x(b.hi) - x(b.lo) - 2} height={27} rx={6} fill={b.row ? 'hsl(262 60% 58%)' : 'hsl(5 75% 55%)'} fillOpacity={on ? 0.55 : 0.16} stroke={on ? 'currentColor' : 'none'} /><text x={(x(b.lo) + x(b.hi)) / 2} y={35 + b.row * 40} textAnchor="middle" fontSize={10} className="fill-current">{b.l}</text></g>; })}
            <rect x={x(25)} y={18} width={x(30) - x(25)} height={27} fill="none" stroke="currentColor" strokeDasharray="3 2" />
            <line x1={x(kg)} x2={x(kg)} y1={10} y2={98} stroke={BLUE} strokeWidth={2.4} /><circle cx={x(kg)} cy={10} r={4} fill={BLUE} />
          </svg>
          <p className="text-xs text-muted-foreground">Dashed box: 25 to 30 kg, where many allergists already use the 0.3 mg injector. 45 kg = 99 lb, 30 kg = 66 lb, 15 kg = 33 lb.</p>
          <Slider label="Weight" unit=" kg" value={kg} min={5} max={90} onChange={(v) => { setKg(v); }} hint={lb(kg)} />
          <Slider label="Age" unit=" years" value={age} min={0} max={18} onChange={setAge} hint={teen ? 'Teen or adult: the most in one injection is 0.5 mg.' : 'Child: the most in one injection is 0.3 mg.'} />
          <Segmented value={dev} onChange={setDev} label="Device" options={[{ v: 'pen', l: 'Auto-injector' }, { v: 'nose', l: 'Nasal spray' }, { v: 'vial', l: 'Vial, in clinic' }]} />
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2"><Stat label="0.01 mg/kg is" value={`${mg.toFixed(2)} mg`} /><Stat label="This device gives" value={dev === 'pen' ? (pen ? `${pen.mg} mg` : 'none fits') : dev === 'nose' ? (nose ? `${nose} mg` : 'none fits') : `${mg.toFixed(2)} mL`} tone={(dev === 'pen' && !pen) || (dev === 'nose' && !nose) ? RED : undefined} /></div>
          {wide !== null && <p className="text-xs text-muted-foreground">That is {wide.toFixed(4).replace(/0+$/, '')} mg per kg.</p>}
          <BodyMap className="max-w-[200px]" views={['front']} age={age < 2 ? 'infant' : age < 13 ? 'child' : 'adult'} marks={dev === 'nose' ? {} : { thighF: 0.7 }} title={dev === 'nose' ? 'The spray goes into one nostril' : 'Injection into the outer middle of the thigh'} />
        </div>
      </div>
      <div className="mt-3 space-y-3">
        <Verdict tone={(dev === 'pen' && !pen) || (dev === 'nose' && !nose) ? 'stop' : 'ok'} title={dev === 'pen' ? (pen ? `Prescribe the ${pen.mg} mg injector, always two` : 'No injector is made for under 7.5 kg') : dev === 'nose' ? (nose ? `Prescribe the ${nose} mg spray, always two` : 'The spray starts at 15 kg') : `${mg.toFixed(2)} mg = ${mg.toFixed(2)} mL of 1 mg/mL`}>
          {dev === 'pen' ? pen?.say ?? 'Many allergists prescribe the 0.1 mg injector anyway, because the alternative at home is a syringe and minutes lost. Decide with the family.' : dev === 'nose' ? (nose ? 'The nasal milligrams are larger because the lining lets only part through. They are never swapped with injected milligrams.' : 'Use an injector. The label dropped its age limit in 2026; the weight limit stays.') : 'Into the thigh muscle, not under the skin, not into a vein.'}
        </Verdict>
        <div className="flex flex-wrap items-center gap-2"><Button variant="soft" onClick={() => { if (c.t >= 20) c.setT(0); c.setRunning(!c.running); }}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Play 20 minutes</>}</Button><Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button><span className="text-sm font-semibold tabular-nums">minute {Math.floor(min)}</span></div>
        <Timeline label="The first 20 minutes" stops={steps.map((s) => ({ id: s.l, when: s.t === 15 ? 'after' : `${s.t} min`, what: s.l, note: s.w, tone: s === cur ? 'due' : min > s.t ? 'done' : 'plain' }))} />
      </div>
    </Frame>
  );
}

/* ───────────── 3b. label detective ───────────── */
const ANS: { v: Ans; l: string }[] = [{ v: 'no', l: 'Leave it: it is in there' }, { v: 'ask', l: 'Not clear: ask or skip' }, { v: 'ok', l: 'Fine by the label' }];
function LabelDetective() {
  const q = useQuiz<Ans>(1); const x = useMemo(() => labelOf(q.seed), [q.seed]);
  return (
    <Frame id="label-detective" title="Read the label" sub="Endless made-up packages. Decide before you look at the answer. US labeling law, nine major allergens." src={['cd-fda-label', 'cd-cross']}>
      <p className="mb-2 text-sm">Shopping for <b>{x.who}</b></p>
      <div className="mx-auto max-w-md rounded-xl border-2 border-foreground/70 bg-card p-3 text-sm">
        <div className="border-b-4 border-foreground/70 pb-1 text-lg font-extrabold">{x.product}</div>
        {x.list.length ? <p className="mt-2 leading-relaxed"><b>INGREDIENTS:</b> {x.list.map((w, i) => <span key={`${w}-${i}`}><span className={cn(q.guess && w === x.hit && (x.ans === 'no' ? 'rounded bg-rose-500/25 px-1 font-bold' : 'rounded bg-emerald-500/25 px-1 font-bold'))}>{w}</span>{i < x.list.length - 1 ? ', ' : '.'}</span>)}</p> : <p className="mt-2 text-muted-foreground">No package, no list. A handwritten price tag.</p>}
        {x.contains && <p className={cn('mt-2 font-bold uppercase', q.guess && x.ans === 'no' && 'rounded bg-rose-500/25 px-1')}>Contains: {x.contains}</p>}
        {x.may && <p className={cn('mt-2', q.guess && 'rounded bg-amber-500/25 px-1')}>{x.may}</p>}
      </div>
      <div className="mt-3"><Guess q={q} ask="May this child eat it?" options={ANS} right={x.ans} /></div>
      {q.guess && <div className="mt-3 space-y-3"><Verdict tone={x.ans === 'ok' ? 'ok' : x.ans === 'ask' ? 'warn' : 'stop'} title={ANS.find((a) => a.v === x.ans)?.l ?? ''}>{x.why}</Verdict><Next onClick={q.next}>Next package</Next></div>}
    </Frame>
  );
}

/* ───────────── 3c. outgrowing ───────────── */
const IGE: { v: Ige; l: string }[] = [{ v: 'low', l: 'under 2' }, { v: 'mid', l: '2 to 9.9' }, { v: 'high', l: '10 or more' }];
const FOOD3: { v: OFood; l: string; hue: number }[] = [{ v: 'egg', l: 'Egg', hue: 42 }, { v: 'milk', l: 'Milk', hue: 212 }, { v: 'peanut', l: 'Peanut', hue: 20 }];
function OutgrowCurve() {
  const [f, setF] = useState<OFood>('egg'); const [ige, setIge] = useState<Ige>('mid'); const [age, setAge] = useState(24); const [then, setThen] = useState(8); const [now, setNow] = useState(3);
  const e = endOf(f); const m = Math.min(age, e); const p = gone(f, m, ige); const ahead2 = goneYet(f, m, ige);
  const line = (x: OFood) => Array.from({ length: Math.floor((endOf(x) - 12) / 6) + 1 }, (_, i) => [12 + i * 6, round(100 * gone(x, 12 + i * 6, ige), 1)] as [number, number]);
  const fall = Math.max(0, round((100 * (then - now)) / Math.max(0.1, then))); const shek = f === 'peanut' ? null : afterFall(f, fall);
  return (
    <Frame id="outgrow-curve" title="Will it go away?" sub="Cohorts from infancy: egg and peanut to 6 years, milk to 5½. End points are measured; the path between is a teaching curve." src={['cd-healthnuts', 'cd-milk', 'cd-shek']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Trend h={220} x={[12, 72]} y={[0, 100]} xTicks={[12, 24, 36, 48, 60, 72]} xLabel="Age, months" yLabel="Allergy gone, of 100" title={`Share who outgrew ${f} allergy`} now={m} series={FOOD3.map((x) => ({ name: x.l, pts: line(x.v), hue: x.hue, faint: x.v !== f }))} />
          <Key items={FOOD3.map((x) => ({ label: x.l, hue: x.hue }))} />
          <div className="mt-3"><Crowd groups={[{ count: 100 * p, label: `already past it at ${m} months`, hue: 150 }, { count: 100 * (gone(f, e, ige) - p), label: `will be by ${e} months`, hue: 90 }]} title={`Of 100 children with ${f} allergy at 1 year`} /></div>
        </div>
        <div className="space-y-3">
          <Segmented value={f} onChange={(v) => { setF(v); setAge((a) => Math.min(a, endOf(v))); }} label="Food" options={FOOD3} />
          <Slider label="Age now" unit=" months" value={m} min={12} max={e} step={2} onChange={setAge} />
          {f === 'milk' && <Segmented value={ige} onChange={setIge} label="Milk IgE at the start, kUA/L" options={IGE} />}
          {f !== 'peanut' ? <>
            <Slider label="IgE a year ago" unit=" kUA/L" value={then} min={1} max={50} step={0.5} onChange={setThen} />
            <Slider label="IgE today" unit=" kUA/L" value={now} min={0.1} max={50} step={0.1} onChange={setNow} />
          </> : <p className="rounded-xl bg-muted/60 p-3 text-sm">A peanut wheal of 8 mm or more at 1 year more than doubled the odds that the allergy stayed (odds ratio 2.35).</p>}
          <div className="grid grid-cols-2 gap-2"><Stat label={`Still ahead by ${e} months`} value={`${Math.round(100 * ahead2)}%`} /><Stat label="IgE fall in a year" value={f === 'peanut' ? 'not used' : `${fall}%`} /></div>
        </div>
      </div>
      <div className="mt-3">
        {shek ? <Verdict tone={fall >= 50 ? 'ok' : now > then ? 'warn' : 'info'} title={fall >= 50 ? `A fall of ${fall}% in a year: time to talk about a challenge` : now > then ? 'IgE is rising: test again in a year' : 'A small fall: test again in a year'}>{fall >= 50 ? `In one cohort, a fall of this size went with a chance of about ${Math.round(100 * shek.p)} in 100 that the allergy was gone. Only a supervised oral food challenge proves it.` : 'The cohort began to show useful chances at a fall of half.'} Never test tolerance at home after a reaction.</Verdict>
          : <Verdict tone="info" title="Peanut stays in about 7 of 10">Recheck about once a year in the first years, then less often. When skin and blood tests shrink, the allergist offers a challenge.</Verdict>}
      </div>
    </Frame>
  );
}

/* ───────────── 3d. early start ───────────── */
const SERV: { id: string; l: string; g: number }[] = [{ id: 'pb', l: '2 tsp smooth peanut butter, thinned', g: 2 }, { id: 'pow', l: '2 tsp peanut powder in puree', g: 2 }, { id: 'puff', l: '21 peanut puffs, softened', g: 2 }, { id: 'half', l: 'Half a portion, then full', g: 1 }];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function EarlyStart() {
  const [ecz, setEcz] = useState<Ecz>('severe'); const [egg, setEgg] = useState(false); const [test, setTest] = useState<Test>('none'); const [mo, setMo] = useState(5); const [wk, setWk] = useState<Record<number, string>>({ 0: 'pb', 3: 'pow' }); const [srv, setSrv] = useState('pb');
  const high = ecz === 'severe' || egg; const plan = startPlan(ecz, egg, high ? test : 'none'); const late = mo > plan.from + 2; const grams = Object.values(wk).reduce((a, s) => a + (SERV.find((x) => x.id === s)?.g ?? 0), 0); const feeds = Object.keys(wk).length;
  const enough = grams >= 6 && feeds >= 3; const pos = high && (test === 'mid' || test === 'high'); const [av, ea] = pos ? [35, 11] : [14, 2];
  const tap = (d: number) => setWk((w) => { const n = { ...w }; if (n[d]) delete n[d]; else n[d] = srv; return n; });
  const toneHue = plan.where === 'home' ? 150 : plan.where === 'test' ? 212 : plan.where === 'clinic' ? 38 : 350;
  return (
    <Frame id="early-start" title="First peanut: when, where, how much" sub="The earlier peanut comes, the less often allergy follows. Set the baby, then build a week of feedings." src={['cd-niaid', 'cd-niaid-home', 'cd-niaid-full', 'cd-leap']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Segmented value={ecz} onChange={setEcz} label="Eczema" options={[{ v: 'none', l: 'None' }, { v: 'mild', l: 'Mild to moderate' }, { v: 'severe', l: 'Severe' }]} />
          <Toggle label="Egg allergy" on={egg} onChange={setEgg} />
          {high && <Segmented value={test} onChange={setTest} label="Peanut test" options={[{ v: 'none', l: 'Not done' }, { v: 'low', l: 'Wheal 0 to 2 mm' }, { v: 'mid', l: '3 to 7 mm' }, { v: 'high', l: '8 mm up' }]} />}
          <Slider label="Age now" unit=" months" value={mo} min={3} max={12} onChange={setMo} />
        </div>
        <div className="min-w-0">
          <svg viewBox="0 0 360 92" className="h-auto w-full" role="img" aria-label={`Window from ${plan.from} months, baby is ${mo} months`}>
            <title>{`Window from ${plan.from} months, baby is ${mo} months`}</title>
            {(() => { const x = (m: number) => 18 + ((m - 3) / 9) * 324; const hi = high ? 6 : plan.from + 2; return <g fontSize={10} className="fill-current">
              <rect x={18} y={34} width={324} height={16} rx={8} fill="currentColor" fillOpacity={0.1} /><rect x={x(plan.from)} y={34} width={x(hi) - x(plan.from)} height={16} rx={8} fill={`hsl(${toneHue} 60% 45%)`} fillOpacity={0.6} />
              <text x={(x(plan.from) + x(hi)) / 2} y={27} textAnchor="middle">{high ? 'aim: 4 to 6 months' : ecz === 'mild' ? 'aim: around 6 months' : 'with other solids'}</text>
              {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => <text key={m} x={x(m)} y={66} textAnchor="middle">{m}</text>)}<text x={180} y={84} textAnchor="middle">Age, months</text>
              <circle cx={x(mo)} cy={42} r={8} fill={BLUE} /></g>; })()}
          </svg>
          <Verdict tone={plan.where === 'home' ? 'ok' : plan.where === 'specialist' ? 'stop' : plan.where === 'clinic' ? 'warn' : 'info'} title={mo < plan.from ? `Not yet: from ${plan.from} months` : plan.title}>{plan.body}{late && plan.where !== 'specialist' && ' It is not too late: start now, by the same rules.'}</Verdict>
        </div>
      </div>
      {plan.where === 'home' && (
        <div className="mt-4 space-y-3">
          <div className="text-sm font-medium">Build a week: pick a portion, tap the days</div>
          <div className="flex flex-wrap gap-1.5">{SERV.map((s) => <Chip key={s.id} on={srv === s.id} onClick={() => setSrv(s.id)}>{s.l} ({s.g} g protein)</Chip>)}</div>
          <div className="grid grid-cols-7 gap-1">{DAYS.map((d, i) => { const g = SERV.find((x) => x.id === wk[i])?.g ?? 0; return <button key={d} type="button" aria-pressed={!!wk[i]} aria-label={`${d}, ${g} g`} onClick={() => tap(i)} className={cn('rounded-lg border py-2 text-center text-xs', wk[i] ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{d}<span className="block tabular-nums">{g ? `${g} g` : '·'}</span></button>; })}</div>
          <Verdict tone={ecz === 'none' && !egg ? 'info' : enough ? 'ok' : 'warn'} title={`${grams} g of peanut protein in ${feeds} ${feeds === 1 ? 'feeding' : 'feedings'}`}>{ecz === 'none' && !egg ? 'For a baby without eczema there is no set amount: offer it often, like any food.' : enough ? 'That meets the trial dose: about 6 to 7 g a week in 3 or more feedings.' : 'Aim for about 6 to 7 g a week in 3 or more feedings. In the trial, children kept this up to 5 years.'}</Verdict>
          <p className="text-sm text-muted-foreground">First time: a healthy baby, at home, an adult free for 2 hours. A little on the tip of a spoon, wait 10 minutes, then the rest slowly. Never whole nuts or thick lumps of peanut butter: they choke.</p>
        </div>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><div className="mb-1 text-sm font-medium">Peanut avoided to age 5</div><Crowd groups={[{ count: av, label: 'of 100 allergic at 5 years', hue: 5 }]} title={`${av} of 100 allergic`} /></div><div><div className="mb-1 text-sm font-medium">Peanut eaten from infancy</div><Crowd groups={[{ count: ea, label: 'of 100 allergic at 5 years', hue: 5 }]} title={`${ea} of 100 allergic`} /></div></div>
      <p className="mt-2 text-xs text-muted-foreground">LEAP trial, babies with severe eczema or egg allergy, {pos ? 'wheal 1 to 4 mm at the start: 35.3% against 10.6%' : 'skin test negative at the start: 13.7% against 1.9%'}.</p>
    </Frame>
  );
}

/* ───────────── 4a. growth reader ───────────── */
function GrowthReader() {
  const q = useQuiz<Dx>(4); const k = useMemo(() => growKid(q.seed), [q.seed]); const [ask, setAsk] = useState<string[]>([]);
  const opts = useMemo(() => { const R = rng(q.seed * 13 + 1); return shuffle(R, [k.dx, ...shuffle(R, DX.filter((d) => d.id !== k.dx).map((d) => d.id)).filter((d) => !(d === 'turner' && k.sex === 'boy') && !([k.dx, d].includes('food') && [k.dx, d].includes('celiac'))).slice(0, 3)]).map((id) => ({ v: id, l: DX.find((d) => d.id === id)?.name ?? '' })); }, [q.seed, k]);
  const zH = k.h.map(([a, v]) => [a, zOf('height', k.sex, a * 12, v)] as [number, number]); const zW = k.w.map(([a, v]) => [a, zOf('weight', k.sex, a * 12, v)] as [number, number]);
  const lastH = k.h[k.h.length - 1][1]; const rate = k.h[k.h.length - 1][1] - k.h[k.h.length - 2][1]; const lo = Math.min(-3, ...zH.map((p) => p[1]), ...zW.map((p) => p[1])); const hi = Math.max(3, ...zW.map((p) => p[1]));
  const hints = [{ id: 'story', l: 'Ask the family', t: k.story }, { id: 'target', l: 'Parents’ target', t: `Target height ${k.target} cm (${ftIn(k.target)}), ${pct(zOf('height', k.sex, 228, k.target)).toFixed(0)}th percentile for adults.` }, { id: 'bone', l: 'Bone age', t: `Child is 10. Hand X-ray reads ${k.bone}.` }];
  return (
    <Frame id="growth-reader" title="Read the growth chart" sub="A new child each time, measured from 1 to 10 years. Look first, ask only what you need, then name the pattern. The WHO reference is drawn; US clinics use CDC curves from 2 years." src={['cd-short', 'cd-short25', 'cd-turner']}>
      <p className="mb-2 text-sm"><b>{k.name}</b>, 10 years, {k.sex}. Height {lastH} cm, grew {rate.toFixed(1)} cm in the last year.</p>
      <div className="grid gap-3 md:grid-cols-2"><div className="min-w-0"><GrowthChart measure="height" sex={k.sex} from={1} to={10} pts={k.h} title={`Height of ${k.name}`} /></div><div className="min-w-0"><GrowthChart measure="weight" sex={k.sex} from={1} to={10} pts={k.w} title={`Weight of ${k.name}`} /></div></div>
      <div className="mt-2 flex flex-wrap gap-1.5">{hints.map((x) => <Chip key={x.id} on={ask.includes(x.id)} onClick={() => setAsk((a) => (a.includes(x.id) ? a : [...a, x.id]))}>{x.l}</Chip>)}</div>
      {ask.length > 0 && <ul className="mt-2 space-y-1 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">{hints.filter((x) => ask.includes(x.id)).map((x) => <li key={x.id}>{x.t}</li>)}</ul>}
      <div className="mt-3"><Guess q={q} ask="Which pattern is it?" options={opts} right={k.dx} /></div>
      {q.guess && (
        <div className="mt-3 space-y-3">
          <Trend h={170} x={[1, 10]} y={[Math.floor(lo), Math.ceil(hi)]} xLabel="Age, years" yLabel="SD from the middle" title="Height and weight channels" band={{ lo: -2, hi: 2, label: '-2 to +2 SD' }} series={[{ name: 'height', pts: zH, hue: 212, dots: true }, { name: 'weight', pts: zW, hue: 32, dots: true }]} />
          <Key items={[{ label: 'height', hue: 212 }, { label: 'weight', hue: 32 }]} />
          <Verdict tone={q.guess === k.dx ? 'ok' : 'warn'} title={`${DX.find((d) => d.id === k.dx)?.name ?? ''}${ask.length ? `, ${ask.length} ${ask.length === 1 ? 'question' : 'questions'} asked` : ', from the lines alone'}`}>{k.why} <b>Next:</b> {k.next}</Verdict>
          <Next onClick={() => { q.next(); setAsk([]); }} />
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 4b. velocity ───────────── */
function Velocity() {
  const [sex, setSex] = useState<Sex>('girl'); const [age, setAge] = useState(7); const [h1, setH1] = useState(118); const [d, setD] = useState(1.4); const [mo, setMo] = useState(4); const [sd, setSd] = useState(SD1); const [roll, setRoll] = useState(1);
  const v = velocity(h1, h1 + d, mo); const err = velErr(mo, sd); const [lo, hi] = usual(age); const need = channelGain(sex, age, h1, mo); const mid = medianRate(sex, age);
  const sims = useMemo(() => { const N = normals(roll * 31 + 7); return [3, 6, 12].map((m) => ({ m, pts: Array.from({ length: 14 }, () => clamp(((5.5 * m) / 12 + (clamp(N(), -2.4, 2.4) - clamp(N(), -2.4, 2.4)) * sd) * (12 / m), -4, 15)) })); }, [roll, sd]);
  const sure = v + err < lo ? 'slow' : v - err > lo ? 'fine' : 'unsure';
  return (
    <Frame id="velocity" title="How fast is this child growing?" sub="Two heights give a speed, and each height carries an error. The shorter the wait, the bigger that error becomes." src={['cd-short', 'cd-stadio']}>
      <Presets items={[{ l: 'Too soon', v: [7, 118, 1.4, 4] }, { l: 'Clearly slow', v: [8, 124, 3, 12] }, { l: 'Fine', v: [5, 109, 6.2, 12] }]} onPick={([a, h, g, m]) => { setAge(a); setH1(h); setD(g); setMo(m); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Plot h={105} x={[0, 14]} y={[0, 1]} xTicks={[0, 2, 4, 6, 8, 10, 12, 14]} xLabel="Growth, cm a year" title={`${v.toFixed(1)} cm a year, plus or minus ${err.toFixed(1)}`} pad={{ l: 14, r: 14, t: 8, b: 34 }}>
            {(sx, sy) => <g><rect x={sx(lo)} width={sx(hi) - sx(lo)} y={sy(1)} height={sy(0) - sy(1)} fill={GREEN} fillOpacity={0.25} /><text x={sx((lo + hi) / 2)} y={sy(1) + 10} textAnchor="middle" fontSize={10} className="fill-current">usual</text><line x1={sx(clamp(v - err, 0, 14))} x2={sx(clamp(v + err, 0, 14))} y1={sy(0.35)} y2={sy(0.35)} stroke={BLUE} strokeWidth={4} strokeLinecap="round" strokeOpacity={0.6} /><circle cx={sx(clamp(v, 0, 14))} cy={sy(0.35)} r={6.5} fill={BLUE} /></g>}
          </Plot>
          <div className="text-sm font-medium">14 clinics measure the same child, who truly grows 5.5 cm a year</div>
          <Plot h={150} x={[-4, 15]} y={[0, 3]} xTicks={[-3, 0, 3, 6, 9, 12, 15]} xLabel="Speed they report, cm a year" title="Spread of reported growth speed after 3, 6 and 12 months" pad={{ l: 46, r: 12, t: 6, b: 34 }}>
            {(sx, sy) => <g>{sims.map((s, i) => <g key={s.m}><text x={42} y={sy(2.5 - i) + 4} textAnchor="end" fontSize={10} className="fill-current">{s.m} mo</text>{s.pts.map((p, j) => <circle key={j} cx={sx(p)} cy={sy(2.5 - i) + ((j % 3) - 1) * 7} r={3.4} fill={`hsl(${[5, 38, 150][i]} 65% 50%)`} fillOpacity={0.8} />)}</g>)}<line x1={sx(5.5)} x2={sx(5.5)} y1={sy(3)} y2={sy(0)} stroke="currentColor" strokeDasharray="3 3" /></g>}
          </Plot>
          <Button variant="outline" onClick={() => setRoll((r) => r + 1)}><Shuffle className="h-4 w-4" /> Measure again</Button>
        </div>
        <div className="space-y-3">
          <SexPick v={sex} on={setSex} />
          <Slider label="Age at the first height" unit=" years" value={age} min={2} max={10} step={0.5} onChange={setAge} />
          <Slider label="First height" unit=" cm" value={h1} min={75} max={155} step={0.5} onChange={setH1} />
          <Slider label="Gain since then" unit=" cm" value={d} min={0} max={10} step={0.1} onChange={setD} />
          <Slider label="Months between" value={mo} min={2} max={18} onChange={setMo} />
          <Slider label="Error of one reading, SD" unit=" cm" value={sd} min={0.2} max={1} step={0.05} onChange={setSd} hint="0.2 to 0.3 with a wall stadiometer and trained hands. Higher values are an assumption for a floppy arm or shoes on." />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Speed, cm a year" value={v.toFixed(1)} /><Stat label="Give or take" value={err.toFixed(1)} /><Stat label="Gain that keeps the channel" value={`${need.toFixed(1)} cm`} /></div>
      <div className="mt-3"><Verdict tone={sure === 'slow' ? 'warn' : sure === 'fine' ? 'ok' : 'info'} title={sure === 'slow' ? 'Slow, and the error does not explain it' : sure === 'fine' ? 'Growing at a usual speed or faster' : 'Too close to call'}>({d.toFixed(1)} cm ÷ {mo} months) × 12 = {v.toFixed(1)} cm a year. Usual at this age: {lo} to {hi}; the WHO middle here is {mid.toFixed(1)}. {sure === 'slow' ? 'Plot it, look at the weight line, and start the work-up. Under 5 cm a year between 5 years and puberty is a reason to refer.' : sure === 'unsure' ? 'Measure three times, take the mean, and come back when 6 to 12 months have passed since the first height.' : 'Keep plotting once a year.'}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 4c. target height ───────────── */
function ParentTarget() {
  const [sex, setSex] = useState<Sex>('girl'); const [fa, setFa] = useState(178); const [mo, setMo] = useState(165); const [age, setAge] = useState(8); const [h, setH] = useState(117);
  const t = target(fa, mo, sex); const z = clamp(zOf('height', sex, age * 12, h), -5, 5); const end = atZ('height', sex, 228, z); const gap = end - t; const shortParent = zOf('height', 'boy', 228, fa) < -2 || zOf('height', 'girl', 228, mo) < -2;
  const x0 = 130, x1 = 210; const dens = (v: number) => Math.exp(-0.5 * zOf('height', sex, 228, v) ** 2); const share = Math.round(100 * phi(zOf('height', sex, 228, t)));
  return (
    <Frame id="parent-target" title="What did the parents’ heights predict?" sub="Mid-parental height, its range, and where the child’s own channel leads if it stays the same. Late or early puberty changes the end point." src={['cd-short']}>
      <Presets items={[{ l: 'Tall parents, short girl', v: { s: 'girl' as Sex, f: 178, m: 165, a: 8, h: 117 } }, { l: 'Small family', v: { s: 'boy' as Sex, f: 163, m: 152, a: 7, h: 112 } }, { l: 'Right on target', v: { s: 'boy' as Sex, f: 180, m: 165, a: 10, h: 140 } }]} onPick={(p) => { setSex(p.s); setFa(p.f); setMo(p.m); setAge(p.a); setH(p.h); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Plot h={215} x={[x0, x1]} y={[0, 1.25]} xTicks={[130, 140, 150, 160, 170, 180, 190, 200, 210]} xLabel="Adult height, cm" title={`Target ${t.toFixed(0)} cm, channel leads to ${end.toFixed(0)} cm`} pad={{ l: 12, r: 12, t: 24, b: 36 }}>
            {(sx, sy) => (
              <g fontSize={10}>
                <rect x={sx(clamp(t - 10, x0, x1))} width={Math.max(1, sx(clamp(t + 10, x0, x1)) - sx(clamp(t - 10, x0, x1)))} y={sy(1.1)} height={sy(0) - sy(1.1)} fill={GREEN} fillOpacity={0.2} />
                <path d={`${pathOf(Array.from({ length: 81 }, (_, i) => [x0 + i, dens(x0 + i)]), sx, sy)} L${sx(x1)},${sy(0)} L${sx(x0)},${sy(0)}Z`} fill="currentColor" fillOpacity={0.08} stroke="currentColor" strokeOpacity={0.5} />
                <line x1={sx(t)} x2={sx(t)} y1={sy(1.1)} y2={sy(0)} stroke={GREEN} strokeWidth={2.5} /><text x={sx(clamp(t, 145, 196))} y={sy(1.14)} textAnchor="middle" className="fill-current">target {t.toFixed(1)}</text>
                {(() => { const e = clamp(end, x0 + 1, x1 - 1); return <g><path d={`M${sx(e)},${sy(0) - 2}l-6,-11h12Z`} fill={BLUE} /><text x={sx(clamp(e, 141, 199))} y={sy(0) - 18} textAnchor="middle" className="fill-current">channel {end.toFixed(0)}</text></g>; })()}
              </g>
            )}
          </Plot>
          <p className="text-xs text-muted-foreground">Gray hill: adults of this sex (WHO reference at 19 years). Green: target, 10 cm either way, where most children end.</p>
        </div>
        <div className="space-y-3">
          <SexPick v={sex} on={setSex} />
          <Slider label="Father" unit=" cm" value={fa} min={145} max={205} onChange={setFa} hint={ftIn(fa)} />
          <Slider label="Mother" unit=" cm" value={mo} min={135} max={195} onChange={setMo} hint={ftIn(mo)} />
          <Slider label="Child’s age" unit=" years" value={age} min={2} max={14} step={0.5} onChange={setAge} />
          <Slider label="Child’s height" unit=" cm" value={h} min={75} max={185} step={0.5} onChange={setH} hint={ftIn(h)} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Target, cm" value={t.toFixed(1)} /><Stat label="Channel now, SD" value={z.toFixed(1)} /><Stat label="End minus target" value={`${gap > 0 ? '+' : ''}${gap.toFixed(0)} cm`} tone={gap < -10 ? RED : undefined} /></div>
      <div className="mt-3 space-y-2">
        <Verdict tone={gap < -10 ? 'warn' : 'ok'} title={gap < -10 ? 'More than 10 cm under the family’s own range' : gap > 10 ? 'Taller than the family predicts' : 'Inside the family’s range'}>({fa} + {mo} {sex === 'boy' ? '+' : '-'} 13) ÷ 2 = {t.toFixed(1)} cm ({ftIn(t)}), about the {share}th of 100 adults. {gap < -10 ? (sex === 'girl' ? 'Look for a cause. In a girl, that includes a karyotype for Turner syndrome.' : 'Look for a cause: speed, weight line, bone age, first blood tests.') : gap > 10 ? 'Usually extra weight or an early start of puberty. Check the speed and the puberty stage.' : 'Reassuring, if the speed is steady too.'}</Verdict>
        {shortParent && <Verdict tone="info" title="A very short parent can hide a cause">When a parent is more than 2 SD under the middle, the parent may carry a condition too. Then a low target explains nothing by itself: ask about proportions, fractures and family history.</Verdict>}
        <p className="text-sm text-muted-foreground">Formula: add 13 cm for a boy, take off 13 cm for a girl, halve the sum. More on patterns in <Go id="growth-watch">growth</Go>.</p>
      </div>
    </Frame>
  );
}

// Children: weight, attention, allergy, growth.
export const TOOLS_CD: Record<string, () => ReactElement> = {
  'bmi-map': () => <BmiMap />,
  'program-dose': () => <ProgramDose />,
  'kid-talk': () => <KidTalk />,
  'stim-day': () => <StimDay />,
  'adhd-titrate': () => <AdhdTitrate />,
  'growth-on-stim': () => <GrowthOnStim />,
  'epi-device': () => <EpiDevice />,
  'label-detective': () => <LabelDetective />,
  'outgrow-curve': () => <OutgrowCurve />,
  'early-start': () => <EarlyStart />,
  'growth-reader': () => <GrowthReader />,
  'velocity': () => <Velocity />,
  'parent-target': () => <ParentTarget />,
};
