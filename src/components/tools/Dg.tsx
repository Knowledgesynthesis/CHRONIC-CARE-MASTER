/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Crowd } from '@/components/care/Crowd';
import { Key, Trend } from '@/components/care/Trend';
import { rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  DIRECT, KIND, PHASE, SCREENS, a1cCourse, a1cOf, a1cSeen, carbRatio, clamp, correction, cvOf, density, diagnose, directBand, dxCase, eag, fold, gmi, goalFor, gymMove, half, idaa1c, isDue, mealCurve, mealDose, meanSd, mmol, needCurve, profile, r1, ranges, rangesFrom, riskEnd, screenKid, screenRule, sickMove, sickRun, stageOf, t1Risk, teplizumab,
  type Agp, type Course, type Dx, type GoalIn, type GymMove, type Kid, type Kind, type Lab, type Meal, type Move, type Phase, type Ranges, type ScreenId, type Stage,
} from '@/lib/clinical/dg';

// Diabetes: types, glucose goals, living with it, children.
const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const BROWN = 'hsl(8 65% 40%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
/** Running score for guess-first tools. */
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
const Small = ({ children }: { children: ReactNode }) => <p className="text-xs text-muted-foreground">{children}</p>;
const NextButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <Button variant="soft" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ───────────── 1a. diagnose, then type ───────────── */
/** One test as a rail: normal, prediabetes, diabetes, with the person's values as pins. */
function Rail({ y, name, unit, range, cuts, vals }: { y: number; name: string; unit: string; range: [number, number]; cuts: [number, number]; vals: { v: number; tag: string }[] }) {
  const L = 12, W = 336; const x = (v: number) => L + ((clamp(v, range[0], range[1]) - range[0]) / (range[1] - range[0])) * W;
  const zones: [number, number, string][] = [[range[0], cuts[0], GREEN], [cuts[0], cuts[1], AMBER], [cuts[1], range[1], RED]];
  return (
    <g>
      <text x={L} y={y - 24} fontSize={11.5} fontWeight={700} fill="currentColor">{name}</text>
      {zones.map(([a, b, c], i) => (b > a ? <rect key={i} x={x(a)} y={y} width={Math.max(0, x(b) - x(a) - 1)} height={11} rx={3} fill={c} fillOpacity={0.45} /> : null))}
      {(cuts[0] < cuts[1] ? cuts : [cuts[1]]).map((c) => <text key={c} x={x(c)} y={y + 23} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{c}</text>)}
      {vals.map((p, i) => { const px = x(p.v); const end = px > 270 ? 'end' : px < 60 ? 'start' : 'middle'; return <g key={`${p.tag}${i}`}><path d={`M${px},${y + 1} l-5,-9 h10z`} fill="currentColor" /><rect x={px - 1.2} y={y} width={2.4} height={11} fill="currentColor" /><text x={px} y={y - 11 - (i % 2) * 0} dy={i % 2 ? 45 : 0} fontSize={11} fontWeight={700} textAnchor={end} fill="currentColor">{p.v}{unit}{p.tag ? ` (${p.tag})` : ''}</text></g>; })}
    </g>
  );
}
function LabBoard({ labs }: { labs: Lab[] }) {
  const tag = (i: number) => (labs.length > 1 ? `day ${i + 1}` : '');
  const of = (k: 'a1c' | 'fpg' | 'ogtt' | 'random') => labs.flatMap((l, i) => (l[k] === undefined ? [] : [{ v: l[k] as number, tag: tag(i) }]));
  const rails: ReactNode[] = []; let y = 34; const step = 66;
  const put = (name: string, unit: string, range: [number, number], cuts: [number, number], vals: { v: number; tag: string }[]) => { if (!vals.length) return; rails.push(<Rail key={name} y={y} name={name} unit={unit} range={range} cuts={cuts} vals={vals} />); y += step; };
  put('A1c, %', '', [4, 13], [5.7, 6.5], of('a1c')); put('Fasting glucose, mg/dL', '', [60, 220], [100, 126], of('fpg')); put('2-hour glucose after 75 g, mg/dL', '', [60, 320], [140, 200], of('ogtt')); put('Random glucose, mg/dL (counts only with symptoms)', '', [60, 500], [200, 200], of('random'));
  return <svg viewBox={`0 0 360 ${y - (labs.length > 1 ? 24 : 32)}`} className="h-auto w-full" role="img" aria-label="Test results on their scales"><title>Test results against the normal, prediabetes and diabetes zones</title>{rails}</svg>;
}
const DX_OPTS: { v: Dx; l: string }[] = [{ v: 'diabetes', l: 'Diabetes: confirmed' }, { v: 'repeat', l: 'Repeat a test first' }, { v: 'prediabetes', l: 'Prediabetes' }, { v: 'normal', l: 'Normal' }];
const KINDS = Object.keys(KIND) as Kind[];
function typeOptions(seed: number, right: Kind): Kind[] {
  const R = rng(seed * 131 + 17); const rest = KINDS.filter((k) => k !== right); const out: Kind[] = [];
  while (out.length < 3 && rest.length) out.push(rest.splice(Math.floor(R() * rest.length), 1)[0]);
  out.splice(Math.floor(R() * 4), 0, right); return out;
}
function DmDiagnose() {
  const q = useQuiz<Dx>(); const [kind, setKind] = useState<Kind | null>(null); const [typed, setTyped] = useState({ n: 0, ok: 0 });
  const c = useMemo(() => dxCase(q.seed), [q.seed]); const d = diagnose(c.labs, c.symptoms); const p = c.persona;
  const opts = useMemo(() => (p ? typeOptions(q.seed, p.kind) : []), [p, q.seed]);
  const guessKind = (k: Kind) => { if (kind || !p) return; setKind(k); setTyped((t) => ({ n: t.n + 1, ok: t.ok + (k === p.kind ? 1 : 0) })); };
  return (
    <Frame id="dm-diagnose" title="Diagnose it, then name the type" sub="An endless clinic: read the results, decide, then use the clues. Cut-offs: ADA, nonpregnant people." src={['dg-ada-dx']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-medium">{c.who}. {c.symptoms ? 'Symptoms: yes.' : 'Symptoms: none.'}</p>
          <LabBoard labs={c.labs} />
          <Small>{c.labs.map((l, i) => `Day ${i + 1}: ${l.day.toLowerCase()}`).join('. ')}. Green normal, amber prediabetes, red over the diabetes cut.</Small>
        </div>
        <div className="min-w-0 space-y-3">
          <Guess q={q} options={DX_OPTS} right={d.dx} ask="1. What do you tell this person?" />
          {q.guess && <Verdict tone={q.guess === d.dx ? 'ok' : 'stop'} title={DX_OPTS.find((o) => o.v === d.dx)?.l ?? ''}>{d.why}</Verdict>}
          {q.guess && p && d.dx === 'diabetes' && (
            <div className="space-y-2">
              <ul className="list-disc space-y-0.5 pl-5 text-sm">{p.clues.map((x) => <li key={x}>{x}</li>)}<li>Antibodies: {p.ab}</li><li>C-peptide: {p.cpep}</li></ul>
              <div className="flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">2. Which type?</span><span className="text-xs text-muted-foreground">{typed.ok} of {typed.n} right</span></div>
              <div className="flex flex-wrap gap-1.5">{opts.map((k) => <Chip key={k} on={kind === k} disabled={!!kind} tone={kind ? (k === p.kind ? 'right' : k === kind ? 'wrong' : undefined) : undefined} onClick={() => guessKind(k)}>{KIND[k].name}</Chip>)}</div>
              {kind && <Verdict tone={kind === p.kind ? 'ok' : 'stop'} title={KIND[p.kind].name}><p>{KIND[p.kind].why}</p><p className="mt-1"><b>Next:</b> {KIND[p.kind].next}</p></Verdict>}
            </div>
          )}
          <NextButton onClick={() => { setKind(null); q.next(); }}>Next person</NextButton>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 1b. stages of type 1 ───────────── */
const STAGE: Record<Stage, { name: string; text: string; x: number }> = {
  none: { name: 'No antibodies', text: 'No sign of an immune attack today.', x: 0.04 },
  single: { name: 'One antibody', text: 'Not a stage yet. Repeat the panel: a second antibody changes the outlook.', x: 0.16 },
  s1: { name: 'Stage 1', text: 'Two or more antibodies, normal glucose, no symptoms.', x: 0.38 },
  s2: { name: 'Stage 2', text: 'Antibodies plus glucose above normal but under the diabetes cuts. No symptoms.', x: 0.62 },
  s3: { name: 'Stage 3', text: 'Glucose at diabetes level. This is clinical type 1.', x: 0.86 },
};
const betaMass = (u: number) => 100 / (1 + Math.exp((u - 0.62) * 7.5)) * 1.01;
function BetaCurve({ s }: { s: Stage }) {
  const X = (u: number) => 34 + u * 314, Y = (v: number) => 168 - v * 1.32; const pts = Array.from({ length: 51 }, (_, i) => i / 50);
  const zones: [number, number, string, string][] = [[0, 0.26, 'before', BLUE], [0.26, 0.5, 'stage 1', GREEN], [0.5, 0.74, 'stage 2', AMBER], [0.74, 1, 'stage 3', RED]]; const u = STAGE[s].x;
  return (
    <svg viewBox="0 0 360 200" className="h-auto w-full" role="img" aria-label="Beta-cell function falling through the stages of type 1">
      <title>{`Beta-cell function over the years, now at: ${STAGE[s].name}`}</title>
      {zones.map(([a, b, l, c]) => <g key={l}><rect x={X(a)} y={30} width={X(b) - X(a) - 1.5} height={138} fill={c} fillOpacity={0.13} /><text x={(X(a) + X(b)) / 2} y={24} fontSize={11} textAnchor="middle" fill="currentColor">{l}</text></g>)}
      <path d={pts.map((v, i) => `${i ? 'L' : 'M'}${X(v).toFixed(1)},${Y(betaMass(v)).toFixed(1)}`).join('')} fill="none" stroke={VIOLET} strokeWidth={3} />
      {[0, 50, 100].map((v) => <text key={v} x={30} y={Y(v) + 3} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">{v}</text>)}
      <text x={34} y={11} fontSize={10} fill="currentColor" className="text-muted-foreground">Insulin-making capacity, % (sketch)</text>
      <text x={191} y={193} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">Months to years, a different pace in each person</text>
      <line x1={X(u)} x2={X(u)} y1={30} y2={168} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" /><circle cx={X(u)} cy={Y(betaMass(u))} r={7} fill={VIOLET} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}
interface StageIn { ab: string; age: number; a1c: number; fpg: number; ogtt: number; weeks: number }
function TypeOneStages() {
  const [v, setV] = useState<StageIn>({ ab: '2', age: 9, a1c: 5.8, fpg: 98, ogtt: 156, weeks: 2 }); const [yr, setYr] = useState(5);
  const set = (p: Partial<StageIn>) => setV((o) => ({ ...o, ...p })); const s = stageOf(Number(v.ab), v.a1c, v.fpg, v.ogtt); const end = riskEnd[s]; const y = Math.min(yr, end); const risk = t1Risk(s, y); const t = teplizumab(s, v.age, v.weeks);
  return (
    <Frame id="type-one-stages" title="Type 1 before the first symptom" sub="Set the antibodies and the glucose tests: the stage, the outlook and the treatment window follow." src={['dg-ada-dx', 'dg-tzield']}>
      <Presets items={[{ l: 'Brother of a girl with type 1', v: { ab: '2', age: 6, a1c: 5.2, fpg: 84, ogtt: 118, weeks: 2 } }, { l: 'Stage 2 teenager', v: { ab: '3', age: 14, a1c: 5.9, fpg: 104, ogtt: 168, weeks: 2 } }, { l: 'Diagnosed 3 weeks ago', v: { ab: '2', age: 11, a1c: 10.4, fpg: 180, ogtt: 260, weeks: 3 } }, { l: 'One antibody', v: { ab: '1', age: 4, a1c: 5.1, fpg: 82, ogtt: 110, weeks: 2 } }]} onPick={setV} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Segmented label="Islet antibodies found (GAD, IA-2, ZnT8, insulin)" value={v.ab} onChange={(ab) => set({ ab })} options={[{ v: '0', l: 'None' }, { v: '1', l: 'One' }, { v: '2', l: 'Two' }, { v: '3', l: 'Three or more' }]} />
          <Slider label="Age" value={v.age} min={0} max={50} unit=" years" onChange={(age) => set({ age })} />
          <Slider label="A1c" value={v.a1c} min={4.6} max={11} step={0.1} unit="%" onChange={(a1c) => set({ a1c })} hint="Stage 2 also counts a rise of 10% or more over the person's own earlier A1c" />
          <Slider label="Fasting glucose" value={v.fpg} min={70} max={220} unit=" mg/dL" onChange={(fpg) => set({ fpg })} />
          <Slider label="2-hour glucose (OGTT)" value={v.ogtt} min={80} max={320} unit=" mg/dL" onChange={(ogtt) => set({ ogtt })} />
          {s === 's3' && <Slider label="Weeks since diagnosis" value={v.weeks} min={0} max={26} onChange={(weeks) => set({ weeks })} />}
        </div>
        <div className="min-w-0 space-y-3">
          <BetaCurve s={s} />
          <Verdict tone={s === 's3' ? 'stop' : s === 's2' ? 'warn' : 'info'} title={STAGE[s].name}>{STAGE[s].text}</Verdict>
          {s !== 'none' && s !== 's3' && (
            <div className="space-y-1">
              <Slider label="Look ahead" value={y} min={1} max={end} unit=" years" onChange={setYr} />
              <Crowd groups={[{ count: risk, label: `of 100 have clinical type 1 by ${y} ${y === 1 ? 'year' : 'years'}`, hue: 350 }]} title={`${Math.round(risk)} of 100 with clinical type 1 by ${y} years`} />
              <Small>Straight lines between published points: {s === 'single' ? 'about 14.5 of 100 at 10 years (no later figure used)' : s === 's1' ? '44 at 5 years, 70 at 10, 84 at 15 (children with several antibodies)' : '60 at 2 years, 75 at 5'}.</Small>
            </div>
          )}
          <Verdict tone={t.ok ? 'ok' : 'info'} title={t.ok ? 'Teplizumab: inside the label' : 'Teplizumab: outside the label'}>{t.why}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 1c. when A1c lies ───────────── */
interface Liar { life: number; assay: boolean; name: string; note: string }
const LIARS: { l: string; v: Liar }[] = [
  { l: 'Nothing unusual', v: { life: 120, assay: false, name: 'Normal red cells', note: 'A1c and glucose tell the same story.' } },
  { l: 'Sickle cell disease', v: { life: 20, assay: true, name: 'Sickle cell disease', note: 'Cells break early and there is little or no hemoglobin A to measure. Do not use A1c at all.' } },
  { l: 'Sickle cell trait', v: { life: 120, assay: true, name: 'Sickle cell trait', note: 'Cells live a normal span, but some lab methods misread the variant. Ask the lab for a method without this interference.' } },
  { l: 'Hemolysis or recent bleed', v: { life: 70, assay: false, name: 'Hemolysis or bleeding', note: 'Young cells have had little time to gather sugar: the A1c reads too low.' } },
  { l: 'Iron deficiency', v: { life: 140, assay: false, name: 'Iron deficiency', note: 'Few new cells are made, so the average cell is old: the A1c reads too high until iron is replaced.' } },
  { l: 'Erythropoietin on dialysis', v: { life: 80, assay: false, name: 'Dialysis with erythropoietin', note: 'A stream of new cells and a short life: the A1c reads too low.' } },
];
function Cells({ life, mean }: { life: number; mean: number }) {
  const n = 9; return (
    <svg viewBox="0 0 360 112" className="h-auto w-full" role="img" aria-label="Red cells from youngest to oldest, carrying more sugar with age">
      <title>{`Red cells live ${life} days`}</title>
      {Array.from({ length: n }, (_, i) => {
        const age = (life * (i + 0.5)) / n; const dots = Math.round(clamp((age * mean) / 1750, 0, 12)); const x = 24 + i * 39;
        return <g key={i}><circle cx={x} cy={44} r={16.5} fill={RED} fillOpacity={0.3} stroke={RED} strokeWidth={1.4} /><circle cx={x} cy={44} r={6} fill={RED} fillOpacity={0.18} />{Array.from({ length: dots }, (_, j) => { const a = (j / Math.max(1, dots)) * 6.283 + i; return <circle key={j} cx={x + Math.cos(a) * 11.5} cy={44 + Math.sin(a) * 11.5} r={2.7} fill={AMBER} />; })}<text x={x} y={77} fontSize={10} textAnchor="middle" fill="currentColor">{Math.round(age)} d</text></g>;
      })}
      <text x={8} y={16} fontSize={10.5} fill="currentColor">Youngest</text><text x={352} y={16} fontSize={10.5} textAnchor="end" fill="currentColor">Oldest</text>
      <text x={180} y={102} fontSize={10.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">Yellow dots: sugar stuck to hemoglobin</text>
    </svg>
  );
}
function A1cScale({ truth, seen }: { truth: number; seen: number }) {
  const x = (v: number) => 14 + ((clamp(v, 2, 14) - 2) / 12) * 332; const near = Math.abs(x(truth) - x(seen)) < 60;
  return (
    <svg viewBox="0 0 360 92" className="h-auto w-full" role="img" aria-label="Lab A1c against the A1c that fits the glucose">
      <title>{`Lab A1c ${r1(seen)}%, true ${r1(truth)}%`}</title>
      <rect x={x(2)} y={40} width={x(5.7) - x(2)} height={12} fill={GREEN} fillOpacity={0.45} /><rect x={x(5.7)} y={40} width={x(6.5) - x(5.7)} height={12} fill={AMBER} fillOpacity={0.5} /><rect x={x(6.5)} y={40} width={x(14) - x(6.5)} height={12} fill={RED} fillOpacity={0.4} />
      {[4, 5.7, 6.5, 8, 10, 12].map((v) => <text key={v} x={x(v)} y={64} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{v}</text>)}
      <path d={`M${x(truth)},39 l-6,-10 h12z`} fill={BLUE} /><text x={clamp(x(truth), 70, 290)} y={near ? 14 : 24} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">fits the glucose: {r1(truth)}%</text>
      <path d={`M${x(seen)},53 l-6,10 h12z`} fill={VIOLET} /><text x={clamp(x(seen), 46, 314)} y={82} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">lab reads: {r1(seen)}%</text>
    </svg>
  );
}
function A1cLiar() {
  const [mean, setMean] = useState(190); const [w, setW] = useState<Liar>(LIARS[3].v); const seen = a1cSeen(mean, w.life); const truth = a1cOf(mean); const gap = seen - truth;
  return (
    <Frame id="a1c-liar" title="Same glucose, different A1c" sub="A1c counts sugar on red cells, so it also counts how long the cells live. Teaching model: the reading scales with cell life (normal 120 days)." src={['dg-ada-dx', 'dg-adag']}>
      <Presets items={LIARS} onPick={setW} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Average glucose, all day" value={mean} min={90} max={320} step={5} unit=" mg/dL" onChange={setMean} hint={`${r1(mmol(mean))} mmol/L`} />
          <Slider label="Average red-cell life" value={w.life} min={15} max={150} step={5} unit=" days" onChange={(life) => setW({ ...w, life, name: 'Your own setting', assay: false, note: life < 105 ? 'Young cells: the A1c reads too low.' : life > 130 ? 'Old cells: the A1c reads too high.' : 'Close to normal: the A1c can be trusted.' })} />
          <Cells life={w.life} mean={mean} />
        </div>
        <div className="min-w-0 space-y-3">
          <A1cScale truth={truth} seen={seen} />
          <Verdict tone={w.assay || Math.abs(gap) >= 1 ? 'stop' : Math.abs(gap) >= 0.4 ? 'warn' : 'ok'} title={`${w.name}: ${w.assay ? 'the number may not be hemoglobin A1c at all' : Math.abs(gap) < 0.4 ? 'A1c fits the glucose' : `A1c is about ${Math.abs(r1(gap))} points too ${gap < 0 ? 'low' : 'high'}`}`}>{w.note}</Verdict>
          <div className="rounded-xl border p-3 text-sm"><b>What to use instead.</b> To diagnose: fasting glucose or the 2-hour test. To follow: a glucose sensor (mean, GMI, time in range), meter values, or fructosamine and glycated albumin.</div>
          <Small>Clue at the desk: meter or sensor average and A1c disagree every time, in the same direction.</Small>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2a. the 14-day profile ───────────── */
const RCOL: Record<keyof Ranges, string> = { vlow: 'hsl(350 72% 40%)', low: 'hsl(350 72% 58%)', tir: GREEN, high: 'hsl(42 92% 55%)', vhigh: 'hsl(26 90% 48%)' };
const RNAME: Record<keyof Ranges, string> = { vlow: 'under 54', low: '54 to 69', tir: '70 to 180', high: '181 to 250', vhigh: 'over 250' };
const RKEYS: (keyof Ranges)[] = ['vlow', 'low', 'tir', 'high', 'vhigh'];
const pc = (v: number) => (v > 0 && v < 1 ? '<1%' : `${Math.round(v)}%`);
function RangeBar({ r }: { r: Ranges }) {
  return (
    <div>
      <div className="flex h-5 w-full overflow-hidden rounded-lg" role="img" aria-label={RKEYS.map((k) => `${RNAME[k]} ${pc(r[k])}`).join(', ')}>{RKEYS.map((k) => <div key={k} style={{ width: `${r[k]}%`, background: RCOL[k] }} />)}</div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">{RKEYS.map((k) => <span key={k} className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: RCOL[k] }} />{RNAME[k]}: <b className="tabular-nums">{pc(r[k])}</b></span>)}</div>
    </div>
  );
}
const AGP_INFO: Record<Agp, { l: string; see: string; fix: string }> = {
  good: { l: 'On target: change nothing', see: 'A flat median, narrow bands, over 70% in range and almost no time low.', fix: 'Say so. Keep the plan, look again in 3 months, and ask what makes it work.' },
  nightLow: { l: 'Lows in the night', see: 'The lower band dips under 70 between 1 and 4 am, night after night.', fix: 'Lower the long-acting insulin or the night basal rate, and stop late correction doses. Ask about evening sport and alcohol.' },
  dawn: { l: 'Rise before breakfast', see: 'Glucose climbs from about 4 am, before any food, on every day. The night before it is flat, with no low.', fix: 'More basal in the early morning (pump or automated system), or a later or longer-acting basal dose.' },
  breakfast: { l: 'Peak after breakfast', see: 'A steep rise after the morning meal only. Lunch and dinner behave.', fix: 'Give the breakfast insulin 10 to 20 minutes earlier, sharpen the breakfast carbohydrate ratio, or change the breakfast itself.' },
  missed: { l: 'Some dinner doses missed', see: 'The median is fine, but the top band shoots up after dinner. Show the 14 days: a few evenings only.', fix: 'Do not raise the dose for all evenings. Ask without blame what happens on those days, set a reminder, count the snacks.' },
  sportLow: { l: 'Lows in the late afternoon', see: 'The lower band dips around 5 pm on most days: training time.', fix: 'Less insulin with the meal before sport, 10 to 20 g of carbohydrate at the start, or an exercise target on the pump.' },
  allHigh: { l: 'High all day and night', see: 'The whole curve sits above 180 with a normal shape.', fix: 'The plan is too weak as a whole: raise the basal insulin or add a drug. Check for missed doses, steroids and spoiled insulin first.' },
  sparse: { l: 'Not enough data to judge', see: 'Fewer than 70% of the readings are there.', fix: 'Do not change doses on this. Find out why the sensor is off: skin, cost, alarms, a phone out of range. Read again after 14 days.' },
  both: { l: 'Lows in the night', see: 'Two patterns: lows at night and a breakfast peak. Lows always come first; the peak may even follow from food taken at 3 am.', fix: 'Lower the night insulin now. Look at breakfast at the next contact.' },
};
const AGP_OPTS: { v: Agp; l: string }[] = (['nightLow', 'sportLow', 'dawn', 'breakfast', 'missed', 'allHigh', 'good', 'sparse'] as Agp[]).map((v) => ({ v, l: AGP_INFO[v].l }));
const hour = (h: number) => (h === 0 || h === 24 ? '12a' : h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`);
function AgpPlot({ seed, daysOn, hint }: { seed: number; daysOn: boolean; hint: boolean }) {
  const p = useMemo(() => profile(seed), [seed]); const f = useMemo(() => fold(p), [p]);
  const X = (t: number) => 32 + (t / 24) * 320, Y = (g: number) => 206 - ((clamp(g, 40, 340) - 40) / 300) * 190;
  const line = (k: 'p5' | 'p25' | 'p50' | 'p75' | 'p95') => f.map((b) => [X(b.t), Y(b[k])] as const);
  const area = (lo: 'p5' | 'p25', hi: 'p95' | 'p75') => `${line(hi).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')}${line(lo).reverse().map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join('')}Z`;
  const lows = f.filter((b) => b.p5 < 70), highs = f.filter((b) => b.p95 > 250 || b.p50 > 180);
  return (
    <svg viewBox="0 0 360 236" className="h-auto w-full" role="img" aria-label="Fourteen days of glucose folded into one day">
      <title>Glucose profile: median, middle half and 5th to 95th percentile by time of day</title>
      <rect x={32} y={Y(180)} width={320} height={Y(70) - Y(180)} fill={GREEN} fillOpacity={0.1} />
      {[54, 70, 180, 250, 340].map((g) => <g key={g}><line x1={32} x2={352} y1={Y(g)} y2={Y(g)} stroke={g === 70 || g === 180 ? GREEN : 'currentColor'} strokeOpacity={g === 70 || g === 180 ? 0.9 : 0.18} strokeWidth={g === 70 || g === 180 ? 1.4 : 1} />{g !== 54 && <text x={28} y={Y(g) + 3} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">{g}</text>}</g>)}
      {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => <text key={h} x={X(h)} y={220} fontSize={10} textAnchor={h === 24 ? 'end' : 'middle'} fill="currentColor" className="text-muted-foreground">{hour(h)}</text>)}
      {hint && lows.map((b) => <rect key={`l${b.t}`} x={X(b.t) - 3.4} y={16} width={6.8} height={190} fill={RED} fillOpacity={0.14} />)}
      {hint && highs.map((b) => <rect key={`h${b.t}`} x={X(b.t) - 3.4} y={16} width={6.8} height={190} fill={AMBER} fillOpacity={0.14} />)}
      {daysOn ? p.days.map((d, i) => { let pen = false; const path = d.map((g, j) => { if (g === null) { pen = false; return ''; } const c = pen ? 'L' : 'M'; pen = true; return `${c}${X(j * 0.25).toFixed(1)},${Y(g).toFixed(1)}`; }).join(''); return path ? <path key={i} d={path} fill="none" stroke={`hsl(${(i * 25) % 360} 60% 52%)`} strokeWidth={1.1} strokeOpacity={0.8} /> : null; })
        : <><path d={area('p5', 'p95')} fill={BLUE} fillOpacity={0.2} /><path d={area('p25', 'p75')} fill={BLUE} fillOpacity={0.38} /></>}
      <path d={line('p50').map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')} fill="none" stroke={BLUE} strokeWidth={2.8} />
      <text x={4} y={11} fontSize={10} fill="currentColor" className="text-muted-foreground">mg/dL</text><text x={352} y={11} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">line: median; dark: middle half; pale: 5 to 95%</text>
      <text x={192} y={233} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">Time of day</text>
    </svg>
  );
}
function AgpReader() {
  const q = useQuiz<Agp>(); const [daysOn, setDays] = useState(false); const [step, setStep] = useState('1');
  const p = useMemo(() => profile(q.seed), [q.seed]); const r = ranges(p.all); const mean = meanSd(p.all).mean; const cv = cvOf(p.all); const right: Agp = p.kind === 'both' ? 'nightLow' : p.kind; const info = AGP_INFO[p.kind];
  const f = useMemo(() => fold(p), [p]); const lowT = f.filter((b) => b.p5 < 70); const belowAll = r.vlow + r.low;
  const steps: Record<string, { ok: boolean; text: string }> = {
    '1': { ok: p.active >= 70, text: `${Math.round(p.active)}% of readings are there over 14 days. You need 70%. ${p.active >= 70 ? 'Enough: read on.' : 'Too few: stop here.'}` },
    '2': { ok: r.tir > 70, text: `Mean ${Math.round(mean)} mg/dL, GMI ${r1(gmi(mean))}%. In range ${pc(r.tir)} (goal over 70%).` },
    '3': { ok: belowAll < 4 && r.vlow < 1, text: `Under 70: ${pc(belowAll)} (goal under 4%). Under 54: ${pc(r.vlow)} (goal under 1%). ${lowT.length ? `The pale band dips under 70 near ${hour(Math.round(lowT[Math.floor(lowT.length / 2)].t))}m.` : 'No hour stands out.'}` },
    '4': { ok: r.high + r.vhigh < 25 && r.vhigh < 5, text: `Over 180: ${pc(r.high + r.vhigh)} (goal under 25%). Over 250: ${pc(r.vhigh)} (goal under 5%). Is it one meal, one part of the day, or everything?` },
    '5': { ok: cv <= 36, text: `CV ${Math.round(cv)}% (goal 36% or less). A wide pale band with a calm median means some days differ: show all 14.` },
  };
  const s = steps[step];
  return (
    <Frame id="agp-reader" title="Read the 14-day sensor profile" sub="A new person every time. Fourteen generated days are folded into one. Find what to fix first." src={['dg-ada-goal']}>
      <div className="grid gap-4 md:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0 space-y-2">
          <AgpPlot seed={q.seed} daysOn={daysOn} hint={step === '3' || step === '4' || !!q.guess} />
          <RangeBar r={r} />
          <Toggle label="Show each of the 14 days" on={daysOn} onChange={setDays} />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Read it in this order" value={step} onChange={setStep} options={[{ v: '1', l: 'Data' }, { v: '2', l: 'Mean' }, { v: '3', l: 'Lows' }, { v: '4', l: 'Highs' }, { v: '5', l: 'Spread' }]} />
          <Verdict tone={s.ok ? 'ok' : 'warn'} title={`Step ${step}: ${s.ok ? 'at goal' : 'off goal'}`}>{s.text}</Verdict>
          <Guess q={q} options={AGP_OPTS} right={right} ask="What do you act on first?" />
          {q.guess && <Verdict tone={q.guess === right ? 'ok' : 'stop'} title={info.l}><p>{info.see}</p><p className="mt-1"><b>First step:</b> {info.fix}</p></Verdict>}
          <NextButton onClick={() => { setStep('1'); setDays(false); q.next(); }}>Next profile</NextButton>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2b. A1c, mean, GMI, time in range ───────────── */
function SpreadPlot({ mean, cv }: { mean: number; cv: number }) {
  const X = (g: number) => 12 + ((g - 40) / 360) * 336; const xs = Array.from({ length: 121 }, (_, i) => 40 + i * 3); const top = Math.max(...xs.map((g) => density(mean, cv, g))); const Y = (d: number) => 138 - (d / Math.max(1e-9, top)) * 112;
  const seg: [number, number, keyof Ranges][] = [[40, 54, 'vlow'], [54, 70, 'low'], [70, 180, 'tir'], [180, 250, 'high'], [250, 400, 'vhigh']];
  return (
    <svg viewBox="0 0 360 168" className="h-auto w-full" role="img" aria-label="Spread of all glucose readings"><title>{`Readings spread around a mean of ${Math.round(mean)} mg/dL`}</title>
      {seg.map(([a, b, k]) => { const g = Array.from({ length: 25 }, (_, i) => a + ((b - a) * i) / 24); return <path key={k} d={`M${X(a)},138${g.map((v) => `L${X(v).toFixed(1)},${Y(density(mean, cv, v)).toFixed(1)}`).join('')}L${X(b)},138Z`} fill={RCOL[k]} fillOpacity={0.75} />; })}
      <line x1={X(clamp(mean, 40, 400))} x2={X(clamp(mean, 40, 400))} y1={18} y2={138} stroke="currentColor" strokeWidth={1.5} strokeDasharray="4 3" /><text x={clamp(X(mean), 40, 320)} y={12} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">mean {Math.round(mean)}</text>
      {[54, 70, 180, 250, 350].map((v, i) => <text key={v} x={X(v)} y={i === 0 ? 162 : 151} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{v}</text>)}
      <text x={200} y={164} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">Glucose, mg/dL</text>
    </svg>
  );
}
function A1cTranslate() {
  const [mean, setMean] = useState(166); const [cv, setCv] = useState(38); const [lab, setLab] = useState(7.9); const r = rangesFrom(mean, cv); const g = gmi(mean); const gap = lab - g;
  return (
    <Frame id="a1c-translate" title="One glucose, four languages" sub="Move the mean, the spread or the A1c and watch the others answer. The shares assume a log-normal spread." src={['dg-adag', 'dg-gmi', 'dg-ada-goal']}>
      <Presets items={[{ l: 'Steady at goal', v: [150, 28, 6.8] }, { l: 'Same mean, wild days', v: [150, 48, 6.8] }, { l: 'Sensor and lab disagree', v: [154, 32, 8.1] }, { l: 'New diagnosis', v: [270, 34, 11] }]} onPick={(v) => { setMean(v[0]); setCv(v[1]); setLab(v[2]); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Mean sensor glucose" value={Math.round(mean)} min={90} max={330} unit=" mg/dL" onChange={setMean} hint={`${r1(mmol(mean))} mmol/L`} />
          <Slider label="A1c that fits this mean" value={r1(clamp(a1cOf(mean), 4.8, 13.1))} min={4.8} max={13.1} step={0.1} unit="%" onChange={(a) => setMean(clamp(eag(a), 90, 330))} hint="Moves the mean: glucose = 28.7 x A1c - 46.7" />
          <Slider label="Coefficient of variation" value={cv} min={15} max={60} unit="%" onChange={setCv} hint="Standard deviation divided by mean. Goal 36% or less" />
          <Slider label="A1c from the lab" value={lab} min={4.5} max={14} step={0.1} unit="%" onChange={setLab} />
        </div>
        <div className="min-w-0 space-y-3">
          <SpreadPlot mean={mean} cv={cv} />
          <RangeBar r={r} />
          <div className="grid grid-cols-3 gap-2"><Stat label="GMI" value={`${r1(g)}%`} /><Stat label="A1c by formula" value={`${r1(a1cOf(mean))}%`} /><Stat label="Under 70" value={pc(r.vlow + r.low)} tone={r.vlow + r.low >= 4 ? RED : undefined} /></div>
          <Verdict tone={Math.abs(gap) >= 0.5 ? 'warn' : 'ok'} title={`Lab A1c minus GMI: ${gap >= 0 ? '+' : ''}${r1(gap)} points`}>{Math.abs(gap) < 0.5 ? 'Close enough: about 3 in 10 people differ by 0.5 or more.' : gap > 0 ? 'The lab reads higher than the glucose. Old red cells (iron deficiency), a personal trait, or a sensor that misses days. If the gap stays the same each time, follow the sensor for dose changes.' : 'The lab reads lower than the glucose. Think of short-lived red cells, bleeding, transfusion, a hemoglobin variant.'}</Verdict>
          <Small>At high means the two formulas part: at 270 mg/dL, A1c by formula is 11.0% and GMI 9.8%. They came from different studies.</Small>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2c. two years of A1c ───────────── */
const COURSE: Record<Course, { l: string; see: string; next: string }> = {
  steady: { l: 'At goal: carry on', see: 'Small ups and downs around one level under 7%. That is lab and daily noise.', next: 'No drug change. A1c every 6 months is enough while at goal.' },
  drift: { l: 'Climbing: act now', see: 'Each year sits above the last, and the sensor agrees. The first rises looked like noise; the line does not.', next: 'Add or raise treatment at the visit where the trend is clear, not after two more. Recheck in 3 months.' },
  stuck: { l: 'Flat but too high: act now', see: 'Stable is not the same as at goal. Two years at 8% and more with no change of plan is treatment inertia.', next: 'Name the goal, change one thing today, recheck in 3 months, repeat until there.' },
  spike: { l: 'One-off: find the cause', see: 'A jump on both lab and sensor, then back to the old level on its own.', next: 'Look for steroids, illness, missed refills. Treat the high glucose while it lasts, then return to the old plan.' },
  lie: { l: 'Trust the sensor, not the A1c', see: 'The A1c drops while the sensor stays flat. Donor red cells carry someone else’s sugar history.', next: 'Do not cut treatment. Use the sensor or meter for 3 months, then measure A1c again.' },
};
function A1cCourseTool() {
  const q = useQuiz<Course>(); const c = useMemo(() => a1cCourse(q.seed), [q.seed]); const clk = useClock({ rate: 1.6, max: 7 }); const n = q.guess ? 9 : clamp(Math.floor(clk.t) + 2, 2, 9); const info = COURSE[c.kind]; const last = c.a1c[Math.min(n, 9) - 1];
  return (
    <Frame id="a1c-course" title="Two years of A1c: noise, drift or trick?" sub="Generated visits, 3 months apart. Violet: lab A1c. Blue: GMI from the sensor. Goal under 7%." src={['dg-ada-goal', 'dg-ada-dx']}>
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0 space-y-2">
          <Trend title="A1c and sensor index over 24 months" xLabel="Months" yLabel="%" x={[0, 24]} y={[4.5, 10]} xTicks={[0, 3, 6, 9, 12, 15, 18, 21, 24]} yTicks={[5, 6, 7, 8, 9, 10]} band={{ lo: 4.5, hi: 7, label: 'goal' }} marks={q.guess && c.mark ? [{ t: c.mark.t, label: c.mark.label, hue: 350 }] : []}
            series={[{ name: 'lab', pts: c.a1c.slice(0, n), hue: 275, dots: true }, { name: 'sensor', pts: c.sensor.slice(0, n), hue: 212, dash: true }]} />
          <Key items={[{ label: 'lab A1c', hue: 275 }, { label: 'sensor GMI', hue: 212, dash: true }]} />
          <div className="flex flex-wrap items-center gap-2"><Button variant="soft" disabled={!!q.guess} onClick={() => { if (!clk.running && clk.t >= 7) clk.setT(0); clk.setRunning(!clk.running); }}>{clk.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Play two years</>}</Button></div>
          <Slider label="Visits seen so far" value={n} min={2} max={9} onChange={(v) => { clk.setRunning(false); clk.setT(v - 2); }} hint="Slide back: at which visit could you have known?" />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label={`Lab A1c, month ${last[0]}`} value={`${last[1]}%`} /><Stat label="Average glucose" value={`${Math.round(eag(last[1]))}`} /></div>
          <Guess q={q} options={(Object.keys(COURSE) as Course[]).map((v) => ({ v, l: COURSE[v].l }))} right={c.kind} ask="What do you do?" />
          {q.guess && <Verdict tone={q.guess === c.kind ? 'ok' : 'stop'} title={info.l}><p>{info.see}</p><p className="mt-1"><b>Next:</b> {info.next}</p></Verdict>}
          <NextButton onClick={() => { clk.reset(); q.next(); }}>Next person</NextButton>
          <p className="text-xs text-muted-foreground">How big a change is real: <Go id="trend-noise">noise and trend</Go>.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2d. goal setter ───────────── */
function GoalSetter() {
  const [v, setV] = useState<GoalIn>({ age: 48, type: 't2', health: 'well', lowDrug: false, severeLow: false, aid: false }); const set = (p: Partial<GoalIn>) => setV((o) => ({ ...o, ...p })); const g = goalFor(v); const x = (a: number) => 16 + ((a - 5) / 5) * 328;
  const older = g.range === 'older'; const frail = v.age >= 18 && v.health === 'frail';
  return (
    <Frame id="goal-setter" title="A goal for this person" sub="The same A1c can be too loose for one person and dangerous for another. Set the person, see the band move." src={['dg-ada-goal', 'dg-ada-child', 'dg-ispad-goal']}>
      <Presets items={[{ l: 'New type 2 at 38', v: { age: 38, type: 't2', health: 'well', lowDrug: false, severeLow: false, aid: false } as GoalIn }, { l: 'Child, 8, on a closed loop', v: { age: 8, type: 't1', health: 'well', lowDrug: true, severeLow: false, aid: true } as GoalIn }, { l: '84, frail, on glipizide', v: { age: 84, type: 't2', health: 'frail', lowDrug: true, severeLow: false, aid: false } as GoalIn }, { l: '30, type 1, a seizure last month', v: { age: 30, type: 't1', health: 'well', lowDrug: true, severeLow: true, aid: false } as GoalIn }]} onPick={setV} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Age" value={v.age} min={2} max={95} unit=" years" onChange={(age) => set({ age })} />
          <Segmented value={v.type} onChange={(type) => set({ type, ...(type === 't1' ? { lowDrug: true } : {}) })} options={[{ v: 't1', l: 'Type 1' }, { v: 't2', l: 'Type 2' }]} />
          {v.age >= 18 && <Segmented label="Other health" value={v.health} onChange={(health) => set({ health })} options={[{ v: 'well', l: 'Mostly well' }, { v: 'several', l: 'Several illnesses' }, { v: 'frail', l: 'Frail' }]} />}
          {v.type === 't2' && <Toggle label="Takes insulin or a sulfonylurea" on={v.lowDrug} onChange={(lowDrug) => set({ lowDrug })} />}
          <Toggle label="Severe low in the past year" hint="Needed another person’s help" on={v.severeLow} onChange={(severeLow) => set({ severeLow })} />
          <Toggle label="Sensor with automated insulin" on={v.aid} onChange={(aid) => set({ aid })} />
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 96" className="h-auto w-full" role="img" aria-label="A1c goal band"><title>{`Goal: ${g.text}`}</title>
            <rect x={16} y={38} width={328} height={16} rx={8} fill="currentColor" fillOpacity={0.12} /><rect x={x(g.lo)} y={34} width={x(g.hi) - x(g.lo)} height={24} rx={8} fill={GREEN} fillOpacity={0.7} />
            {[5, 6, 7, 8, 9, 10].map((a) => <g key={a}><line x1={x(a)} x2={x(a)} y1={58} y2={64} stroke="currentColor" /><text x={x(a)} y={77} fontSize={11} textAnchor="middle" fill="currentColor">{a}%</text><text x={x(a)} y={91} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{Math.round(eag(a))}</text></g>)}
            <text x={x((g.lo + g.hi) / 2)} y={25} fontSize={12} fontWeight={700} textAnchor="middle" fill="currentColor">{frail ? 'loose band' : 'goal band'}</text>
          </svg>
          <Verdict tone="info" title={g.text}>{older ? 'Sensor goals: over 50% from 70 to 180, under 1% below 70, under 10% above 250.' : 'Sensor goals: over 70% from 70 to 180, under 4% below 70, under 1% below 54, under 25% above 180.'}</Verdict>
          <ul className="space-y-1 text-sm">{g.reasons.map((r) => <li key={r.text} className="flex gap-2"><span className="font-bold" style={{ color: r.up ? AMBER : GREEN }} aria-label={r.up ? 'higher goal' : 'lower goal'}>{r.up ? '▲' : '▼'}</span><span>{r.text}</span></li>)}</ul>
          <Small>▲ pushes the goal up, ▼ pulls it down. The small numbers are average glucose in mg/dL. Pregnancy has its own tighter goals (OBGYN Master). Recheck A1c every 3 months until at goal, then twice a year.</Small>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3a. a meal ───────────── */
const PLAIN = { fiber: 0, vegFirst: false, walk: false } as const;
function Plate({ m }: { m: Meal }) {
  const c = clamp(m.carbs / 120, 0, 1) * 0.6 + 0.02, veg = clamp(m.fiber / 15, 0, 1) * 0.3 + 0.06; const fat = clamp(m.fat / 50, 0, 1) * 0.18 + 0.04; const sum = c + veg + fat; const parts: [number, string, string][] = [[c / sum, AMBER, 'starch and sugar'], [veg / sum, GREEN, 'vegetables, beans'], [fat / sum, BROWN, 'protein and fat']]; let a = -Math.PI / 2;
  return (
    <svg viewBox="0 0 360 122" className="h-auto w-full" role="img" aria-label="The plate"><title>{`Plate with ${m.carbs} g carbohydrate, ${m.fiber} g fiber, ${m.fat} g fat`}</title>
      <circle cx={66} cy={61} r={56} fill="currentColor" fillOpacity={0.07} stroke="currentColor" strokeOpacity={0.3} />
      {parts.map(([f, col, l]) => { const b = a + f * 2 * Math.PI; const d = `M66,61L${66 + 46 * Math.cos(a)},${61 + 46 * Math.sin(a)}A46,46 0 ${f > 0.5 ? 1 : 0} 1 ${66 + 46 * Math.cos(b)},${61 + 46 * Math.sin(b)}Z`; a = b; return <path key={l} d={d} fill={col} fillOpacity={0.8} />; })}
      {parts.map(([, col, l], i) => <g key={l}><rect x={140} y={16 + i * 21} width={11} height={11} rx={3} fill={col} /><text x={157} y={26 + i * 21} fontSize={12} fill="currentColor">{l}</text></g>)}
      <text x={140} y={94} fontSize={11} fill="currentColor">{m.vegFirst ? '1st green and brown, then yellow' : 'All together'}</text><text x={140} y={111} fontSize={11} fill="currentColor">{m.walk ? '+ a walk right after' : 'then sitting'}</text>
    </svg>
  );
}
function MealCurve() {
  const [m, setM] = useState<Meal>({ carbs: 75, fiber: 6, fat: 20, vegFirst: true, walk: false, who: 't2', bolus: 'before' }); const set = (p: Partial<Meal>) => setM((o) => ({ ...o, ...p }));
  const c = useMemo(() => mealCurve(m), [m]); const g0 = useMemo(() => mealCurve({ ...m, ...PLAIN, bolus: 'with' }), [m]); const top = Math.max(...c.map((p) => p[1])); const top0 = Math.max(...g0.map((p) => p[1])); const at = c.find((p) => p[1] === top)?.[0] ?? 0; const over = c.filter((p) => p[1] > 180).length * 5; const end = c[c.length - 1][1];
  return (
    <Frame id="meal-curve" title="Build a meal, watch four hours" sub="Teaching model. Food order is sized on a crossover trial in 11 adults with type 2; the walk on a review of 8 trials." src={['dg-order', 'dg-walk', 'dg-ada-live']}>
      <Presets items={[{ l: 'Pancakes and juice', v: { carbs: 105, fiber: 1, fat: 12, vegFirst: false, walk: false, who: 't2', bolus: 'with' } as Meal }, { l: 'Beans, salad, rice', v: { carbs: 60, fiber: 14, fat: 12, vegFirst: true, walk: true, who: 't2', bolus: 'with' } as Meal }, { l: 'Pizza, type 1', v: { carbs: 90, fiber: 4, fat: 45, vegFirst: false, walk: false, who: 't1', bolus: 'before' } as Meal }, { l: 'Teen who doses after eating', v: { carbs: 80, fiber: 3, fat: 15, vegFirst: false, walk: false, who: 't1', bolus: 'after' } as Meal }]} onPick={setM} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Segmented value={m.who} onChange={(who) => set({ who })} options={[{ v: 'none', l: 'No diabetes' }, { v: 't2', l: 'Type 2' }, { v: 't1', l: 'Type 1' }]} />
          <Slider label="Carbohydrate" value={m.carbs} min={0} max={120} step={5} unit=" g" onChange={(carbs) => set({ carbs })} />
          <Slider label="Fiber" value={m.fiber} min={0} max={15} unit=" g" onChange={(fiber) => set({ fiber })} hint="Day goal: at least 14 g per 1,000 kcal" />
          <Slider label="Fat" value={m.fat} min={0} max={50} step={5} unit=" g" onChange={(fat) => set({ fat })} />
          <Toggle label="Vegetables and protein first, starch last" on={m.vegFirst} onChange={(vegFirst) => set({ vegFirst })} />
          <Toggle label="A walk right after the meal" on={m.walk} onChange={(walk) => set({ walk })} />
          {m.who === 't1' && <Segmented label="Rapid insulin" value={m.bolus} onChange={(bolus) => set({ bolus })} options={[{ v: 'before', l: '15 min before' }, { v: 'with', l: 'At first bite' }, { v: 'after', l: 'After eating' }]} />}
        </div>
        <div className="min-w-0 space-y-2">
          <Plate m={m} />
          <Trend title="Glucose for four hours after the meal" xLabel="Minutes after the first bite" yLabel="mg/dL" x={[0, 240]} y={[40, 340]} xTicks={[0, 60, 120, 180, 240]} yTicks={[70, 120, 180, 250, 320]} band={{ lo: 70, hi: 180 }} series={[{ name: 'plain', pts: g0, hue: 30, dash: true, faint: true }, { name: 'meal', pts: c, hue: 212 }]} />
          <Key items={[{ label: 'your meal', hue: 212 }, { label: 'same carbs: no fiber, no order, no walk', hue: 30, dash: true }]} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Peak" value={`${top}`} tone={top > 180 ? RED : undefined} /><Stat label="Peak at" value={`${at} min`} /><Stat label="Over 180" value={`${over} min`} /></div>
          <Verdict tone={top <= 180 ? 'ok' : 'warn'} title={top0 - top > 8 ? `Peak ${top0 - top} mg/dL lower than the plain version` : top0 - top < -8 ? `Peak ${top - top0} mg/dL higher than insulin at the first bite` : 'Same peak as the plain version'}>{m.fat >= 35 ? 'Fat slows the stomach: a later first peak and a second rise at 3 hours. ' : ''}{m.who === 't1' && m.bolus === 'after' ? 'Insulin given late misses the peak and still works when the food is gone: high, then low. ' : ''}{end < 75 ? 'It ends near a low. ' : ''}{m.carbs >= 90 ? 'The largest lever is the amount of starch and sugar.' : 'Goal: under 180 mg/dL 1 to 2 hours after the start of the meal.'}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3b. sick day board ───────────── */
const SHELF: { id: string; name: string; hold: boolean; why: string }[] = [
  { id: 'met', name: 'Metformin', hold: true, why: 'Dehydration drops kidney function and the drug builds up.' },
  { id: 'emp', name: 'Empagliflozin (any SGLT2 inhibitor)', hold: true, why: 'Pulls water out and can cause ketoacidosis with near-normal glucose.' },
  { id: 'gla', name: 'Basal insulin', hold: false, why: 'Never stop it. Illness hormones raise the need even when nobody eats; the dose may change by plan.' },
  { id: 'sem', name: 'Semaglutide (not eating, vomiting)', hold: true, why: 'It adds nausea and slows the stomach. Severe belly pain needs a same-day check.' },
  { id: 'lis', name: 'Lisinopril', hold: true, why: 'With dry kidneys it can cause acute kidney injury.' },
  { id: 'hct', name: 'Chlorthalidone', hold: true, why: 'A diuretic makes dehydration worse.' },
  { id: 'ibu', name: 'Ibuprofen', hold: true, why: 'Cuts kidney blood flow. Use acetaminophen for fever.' },
  { id: 'ato', name: 'Atorvastatin', hold: false, why: 'No sick-day rule needed.' },
];
const MOVES: { v: Move; l: string }[] = [{ v: 'home', l: 'Stay home, check again' }, { v: 'call', l: 'Call the team now' }, { v: 'ed', l: 'Emergency department' }];
function SickClock() {
  const [seed, setSeed] = useState(1); const [i, setI] = useState(0); const [ans, setAns] = useState<Move | null>(null); const [sc, setSc] = useState({ n: 0, ok: 0 });
  const run = useMemo(() => sickRun(seed), [seed]); const p = run[Math.min(i, 5)]; const m = sickMove(p); const last = i >= 5 || m.move === 'ed'; const X: [number, number] = [0, run[5].t];
  const answer = (v: Move) => { if (ans) return; setAns(v); setSc((s) => ({ n: s.n + 1, ok: s.ok + (v === m.move ? 1 : 0) })); };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="min-w-0 space-y-2">
        <Trend title="Glucose since the illness began" xLabel="Hours since the illness began" yLabel="Glucose, mg/dL" h={150} x={X} y={[40, 380]} yTicks={[70, 180, 300]} xTicks={run.map((q) => q.t)} band={{ lo: 70, hi: 180 }} series={[{ name: 'glucose', pts: run.slice(0, i + 1).map((q) => [q.t, q.glucose]), hue: 212, dots: true }]} />
        <Trend title="Blood ketones since the illness began" xLabel="Hours since the illness began" yLabel="Ketones, mmol/L" h={150} x={X} y={[0, 5]} yTicks={[0.6, 1.5, 3, 5]} xTicks={run.map((q) => q.t)} band={{ lo: 0, hi: 0.6, label: 'fine' }} series={[{ name: 'ketones', pts: run.slice(0, i + 1).map((q) => [q.t, q.ketones]), hue: 350, dots: true }]} />
      </div>
      <div className="min-w-0 space-y-3">
        <p className="text-sm font-medium">Ada, 9 years, type 1, a stomach virus. Check {i + 1}, hour {p.t}.</p>
        <div className="grid grid-cols-3 gap-2"><Stat label="Glucose" value={`${p.glucose}`} tone={p.glucose < 70 ? RED : undefined} /><Stat label="Ketones" value={`${p.ketones}`} tone={p.ketones > 1.5 ? RED : undefined} /><Stat label="Vomiting" value={p.vomit ? `${p.vomit} h` : 'no'} tone={p.vomit > 2 ? RED : undefined} /></div>
        <p className="text-sm">{p.alert ? 'Awake, talking, breathing normally.' : 'Drowsy, breathing deep and fast.'}</p>
        <div><div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="font-medium">What now?</span><span className="text-xs text-muted-foreground" aria-live="polite">{sc.ok} of {sc.n} right</span></div><div className="flex flex-wrap gap-1.5">{MOVES.map((o) => <Chip key={o.v} on={ans === o.v} disabled={!!ans} tone={ans ? (o.v === m.move ? 'right' : o.v === ans ? 'wrong' : undefined) : undefined} onClick={() => answer(o.v)}>{o.l}</Chip>)}</div></div>
        {ans && <Verdict tone={ans === m.move ? 'ok' : 'stop'} title={MOVES.find((o) => o.v === m.move)?.l ?? ''}>{m.why}</Verdict>}
        <div className="flex flex-wrap gap-2">
          {!last && <Button disabled={!ans} onClick={() => { setI(i + 1); setAns(null); }}>Next check</Button>}
          <NextButton onClick={() => { setSeed(seed + 1); setI(0); setAns(null); }}>New illness</NextButton>
        </div>
        <Small>Extra insulin follows the family’s written ketone plan. Never stop insulin. Drinks: sips every 5 to 10 minutes, with sugar when glucose is under 250 mg/dL, without above it.</Small>
      </div>
    </div>
  );
}
function Shelf() {
  const [pick, setPick] = useState<Record<string, boolean>>({}); const [done, setDone] = useState(false); const ok = SHELF.filter((s) => !!pick[s.id] === s.hold).length;
  return (
    <div className="space-y-3">
      <p className="text-sm">Mr. Reyes, 63, type 2 and high blood pressure. Vomiting and diarrhea since last night, drinks little. Tap every medicine he should <b>pause</b>.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {SHELF.map((s) => { const on = !!pick[s.id]; const right = on === s.hold; return (
          <button key={s.id} type="button" aria-pressed={on} disabled={done} onClick={() => setPick((p) => ({ ...p, [s.id]: !on }))} className={cn('flex min-w-0 items-start gap-2 rounded-xl border p-2 text-left text-sm', on && 'border-primary bg-primary/10', done && (right ? 'border-emerald-500' : 'border-rose-500'))}>
            <svg viewBox="0 0 26 34" className="h-9 w-7 shrink-0" aria-hidden><rect x={5} y={1} width={16} height={6} rx={2} fill="currentColor" fillOpacity={0.4} /><rect x={2} y={8} width={22} height={25} rx={4} fill={on ? AMBER : BLUE} fillOpacity={0.7} />{on && <path d="M9,14v12M17,14v12" stroke="currentColor" strokeWidth={3} />}</svg>
            <span className="min-w-0"><span className="font-medium">{s.name}</span> <span className="text-xs text-muted-foreground">{on ? 'paused' : 'keeps going'}</span>{done && <span className="block text-xs">{right ? 'Right. ' : s.hold ? 'Pause it. ' : 'Keep it. '}{s.why}</span>}</span>
          </button>); })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {done ? <Button variant="outline" onClick={() => { setDone(false); setPick({}); }}><RotateCcw className="h-4 w-4" /> Again</Button> : <Button onClick={() => setDone(true)}>Check the shelf</Button>}
        {done && <span className="text-sm font-semibold" aria-live="polite">{ok} of {SHELF.length} right</span>}
      </div>
      <Verdict tone="info" title="Restart after 24 to 48 hours of normal eating and drinking">Write the date on the box, or the pause becomes a stop. Get help the same day if nothing stays down for 6 hours, with drowsiness, breathlessness or severe belly pain, or if glucose stays over about 325 mg/dL.</Verdict>
    </div>
  );
}
function SickDayBoard() {
  const [tab, setTab] = useState<'clock' | 'shelf'>('clock');
  return (
    <Frame id="sick-day-board" title="Sick day board" sub="Left tab: a child with type 1, check by check. Right tab: an adult’s medicine shelf. Generated illnesses, published thresholds." src={['dg-ispad-sick', 'dg-sickuk']}>
      <div className="mb-3"><Segmented value={tab} onChange={setTab} options={[{ v: 'clock', l: 'Child, type 1: the clock' }, { v: 'shelf', l: 'Adult, type 2: the shelf' }]} /></div>
      {tab === 'clock' ? <SickClock /> : <Shelf />}
    </Frame>
  );
}

/* ───────────── 3c. remission ───────────── */
function RemissionLab() {
  const [start, setStart] = useState(100); const [kg, setKg] = useState(12); const [yrs, setYrs] = useState(3); const [keep, setKeep] = useState(true);
  const b = directBand(kg); const share = (100 * b.n) / b.of; const inTrial = yrs <= 6; const X = (i: number) => 38 + i * 64;
  return (
    <Frame id="remission-lab" title="How much weight loss for remission?" sub="DiRECT: adults 20 to 65 with type 2 for up to 6 years, no insulin, BMI 27 to 45. Remission: A1c under 6.5% after at least 2 months off all glucose drugs." src={['dg-direct1', 'dg-direct5']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Weight at the start" value={start} min={65} max={160} unit=" kg" onChange={setStart} hint={`${Math.round(start * 2.205)} lb`} />
          <Slider label="Weight lost in the first year" value={kg} min={-3} max={25} unit=" kg" onChange={setKg} hint={kg > 0 ? `${r1((100 * kg) / start)}% of body weight` : 'no loss'} />
          <Slider label="Years since diagnosis" value={yrs} min={0} max={20} unit=" years" onChange={setYrs} />
          <svg viewBox="0 0 360 182" className="h-auto w-full" role="img" aria-label="Remission by weight lost at 12 months"><title>Share in remission at 12 months by weight lost, DiRECT 2018</title>
            {[0, 50, 100].map((v) => <g key={v}><line x1={30} x2={354} y1={134 - v * 1.12} y2={134 - v * 1.12} stroke="currentColor" strokeOpacity={0.18} /><text x={27} y={138 - v * 1.12} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">{v}</text></g>)}
            {DIRECT.map((d, i) => { const v = (100 * d.n) / d.of; const on = d === b; return <g key={d.label}><rect x={X(i)} y={134 - v * 1.12} width={46} height={Math.max(1.5, v * 1.12)} rx={3} fill={VIOLET} fillOpacity={on ? 0.95 : 0.35} stroke={on ? 'currentColor' : 'none'} /><text x={X(i) + 23} y={128 - v * 1.12} fontSize={12} fontWeight={on ? 700 : 500} textAnchor="middle" fill="currentColor">{Math.round(v)}%</text><text x={X(i) + 23} y={149} fontSize={10} textAnchor="middle" fill="currentColor">{['gained', '0 to 5', '5 to 10', '10 to 15', '15 +'][i]}</text><text x={X(i) + 23} y={162} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{d.n}/{d.of}</text></g>; })}
            <text x={190} y={176} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">kg lost at 12 months; % in remission</text>
          </svg>
        </div>
        <div className="min-w-0 space-y-3">
          <Crowd groups={[{ count: share, label: 'of 100 in remission at 1 year', hue: 275 }]} title={`${Math.round(share)} of 100 in remission after losing ${kg} kg`} />
          <Verdict tone={!inTrial ? 'warn' : share >= 50 ? 'ok' : 'info'} title={inTrial ? `${b.label}: ${b.n} of ${b.of} people reached remission` : 'Outside the trial: diagnosed more than 6 years ago'}>{inTrial ? (kg >= 10 ? 'More than half at this loss.' : 'Less loss, less chance; pressure and lipids still gain from 5% on.') : 'The trial enrolled no one with a longer history. Fewer beta cells are left with time, so expect less, and offer weight care for its other gains.'}</Verdict>
          <Toggle label="Support goes on for 5 years" on={keep} onChange={setKeep} />
          <Trend title="Share in remission over five years" xLabel="Years" yLabel="% in remission" h={170} x={[0, 5]} y={[0, 60]} xTicks={[0, 1, 2, 5]} yTicks={[0, 20, 40, 60]} series={[{ name: 'program', pts: keep ? [[0, 0], [1, 46], [2, 36], [5, 13]] : [[0, 0], [1, 46], [2, 36]], hue: 275, dots: true }, { name: 'usual care', pts: [[0, 0], [1, 4], [5, 5]], hue: 30, dots: true, dash: true }]} />
          <Key items={[{ label: keep ? 'program, supported to year 5' : 'program, first two years', hue: 275 }, { label: 'usual care', hue: 30, dash: true }]} />
          <Small>Of those in remission at 2 years, 26 of 100 still were at 5. Remission is not cure: A1c at least yearly, and eye, foot and kidney checks go on.</Small>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4a. a child's doses ───────────── */
function Syringe({ dose }: { dose: number }) {
  const cap = dose <= 30 ? 30 : dose <= 50 ? 50 : 100; const x = (u: number) => 52 + (u / cap) * 236; const tick = cap === 30 ? 1 : cap === 50 ? 1 : 2; const big = cap === 100 ? 10 : 5; const d = clamp(dose, 0, cap); const n = Math.round(cap / tick);
  return (
    <svg viewBox="0 0 360 96" className="h-auto w-full" role="img" aria-label={`Insulin syringe drawn up to ${dose} units`}><title>{`U-100 syringe of ${cap} units, filled to ${dose}`}</title>
      <line x1={6} x2={42} y1={42} y2={42} stroke="currentColor" strokeWidth={1.6} /><rect x={41} y={35} width={11} height={14} rx={2} fill={AMBER} />
      <rect x={52} y={26} width={236} height={32} rx={3} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.6} /><rect x={52} y={27} width={Math.max(0, x(d) - 52)} height={30} fill={BLUE} fillOpacity={0.45} />
      <rect x={x(d)} y={27} width={7} height={30} rx={1.5} fill="currentColor" fillOpacity={0.75} /><rect x={x(d) + 7} y={39} width={Math.max(0, 332 - x(d) - 7)} height={6} fill="currentColor" fillOpacity={0.35} /><rect x={330} y={28} width={7} height={28} rx={2} fill="currentColor" fillOpacity={0.5} />
      {Array.from({ length: n + 1 }, (_, i) => { const u = i * tick; const m = u % big === 0; return <g key={i}><line x1={x(u)} x2={x(u)} y1={58} y2={m ? 68 : 63} stroke="currentColor" strokeOpacity={0.7} />{m && (cap === 30 || u % (cap / 5) === 0) && <text x={x(u)} y={80} fontSize={10} textAnchor="middle" fill="currentColor">{u}</text>}</g>; })}
      <text x={52} y={17} fontSize={12} fontWeight={700} fill="currentColor">{dose} units = {(dose / 100).toFixed(3).replace(/0$/, '')} mL</text><text x={337} y={17} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">{cap}-unit syringe, U-100</text>
    </svg>
  );
}
interface DoseIn { kg: number; phase: Phase; months: number; perKg: number; basal: number; grams: number; bg: number }
function ChildDose() {
  const [v, setV] = useState<DoseIn>({ kg: 32, phase: 'child', months: 24, perKg: 0.8, basal: 40, grams: 55, bg: 210 }); const p = PHASE[v.phase];
  const set = (q: Partial<DoseIn>) => setV((o) => ({ ...o, ...q })); const setPhase = (phase: Phase) => { const n = PHASE[phase]; set({ phase, perKg: r1((n.lo + n.hi) / 2), basal: (n.basal[0] + n.basal[1]) / 2 }); };
  const perKg = clamp(v.perKg, p.lo, p.hi); const tdd = v.kg * perKg; const basal = clamp(v.basal, p.basal[0], p.basal[1]); const target = 110; const m = mealDose(v.grams, v.bg, target, tdd, p.carb); const dose = half(m.total);
  const base: Phase = v.phase === 'remission' ? 'child' : v.phase; const curve: [number, number][] = Array.from({ length: 61 }, (_, i) => [i * 0.5, r1(needCurve(base, i * 0.5) * 10) / 10]);
  return (
    <Frame id="child-dose" title="Insulin for a growing child" sub="Published ranges and starting rules; every number is then adjusted to the sensor. Meal target 110 mg/dL." src={['dg-ispad-insulin', 'dg-ispad-preschool', 'dg-remis']}>
      <Presets items={[{ l: 'Toddler, 13 kg', v: { kg: 13, phase: 'preschool', months: 14, perKg: 0.6, basal: 30, grams: 25, bg: 190 } as DoseIn }, { l: 'Honeymoon, 27 kg', v: { kg: 27, phase: 'remission', months: 5, perKg: 0.3, basal: 40, grams: 50, bg: 140 } as DoseIn }, { l: 'Growth spurt, 58 kg', v: { kg: 58, phase: 'puberty', months: 40, perKg: 1.3, basal: 45, grams: 90, bg: 240 } as DoseIn }]} onPick={setV} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Segmented value={v.phase} onChange={setPhase} options={(Object.keys(PHASE) as Phase[]).map((k) => ({ v: k, l: PHASE[k].name }))} />
          <Slider label="Weight" value={v.kg} min={8} max={90} unit=" kg" onChange={(kg) => set({ kg })} />
          <Slider label="Units per kg per day" value={perKg} min={p.lo} max={p.hi} step={0.05} onChange={(q) => set({ perKg: Math.round(q * 100) / 100 })} hint={p.note} />
          <Slider label="Basal share" value={basal} min={p.basal[0]} max={p.basal[1]} unit="%" onChange={(q) => set({ basal: q })} hint={`Usual ${p.basal[0]} to ${p.basal[1]}% of the day’s insulin`} />
          <Slider label="Next meal" value={v.grams} min={0} max={130} step={5} unit=" g carb" onChange={(grams) => set({ grams })} />
          <Slider label="Glucose now" value={v.bg} min={70} max={350} step={5} unit=" mg/dL" onChange={(bg) => set({ bg })} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Whole day" value={`${r1(tdd)} u`} /><Stat label="Basal" value={`${r1((tdd * basal) / 100)} u`} /><Stat label="1 unit covers" value={`${r1(carbRatio(tdd, p.carb))} g`} /><Stat label="1 unit lowers" value={`${Math.round(correction(tdd))}`} /></div>
          <Syringe dose={dose} />
          <div className="rounded-xl border p-3 text-sm"><div>Food: {v.grams} g ÷ {r1(carbRatio(tdd, p.carb))} g = <b>{r1(m.food)}</b></div><div>Correction: ({v.bg} - {target}) ÷ {Math.round(correction(tdd))} = <b>{r1(m.corr)}</b></div><div>Together {r1(m.total)}, rounded to the half unit: <b>{dose} units</b>, 10 to 15 minutes before eating</div></div>
          <Small>Carb ratio: {p.carb} ÷ daily dose. Correction: 1,800 ÷ daily dose, in mg/dL (100 ÷ daily dose in mmol/L). Skip the correction if insulin from the last dose is still working. At glucose under 90, eat first.</Small>
          <Trend title="Insulin need after diagnosis" xLabel="Months since diagnosis" yLabel="Units per kg per day (typical course, sketch)" h={170} x={[0, 30]} y={[0, 1.6]} xTicks={[0, 6, 12, 18, 24, 30]} yTicks={[0, 0.5, 1, 1.5]} band={{ lo: 0, hi: 0.5, label: 'honeymoon: under 0.5' }} now={clamp(v.months, 0, 30)} series={[{ name: 'need', pts: curve, hue: 325 }]} />
          <Slider label="Months since diagnosis" value={Math.min(30, v.months)} min={0} max={30} onChange={(months) => set({ months })} />
          <Small>Honeymoon test: A1c + 4 x units/kg/day of 9 or less. With A1c 7% and {perKg} units/kg: {r1(idaa1c(7, perKg))}, so {idaa1c(7, perKg) <= 9 ? 'yes' : 'no'}. In one clinic 64 of 100 children had one; it lasted 13 months on average (3 to 24).</Small>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4b. a school day ───────────── */
interface Stop { at: number; when: string; title: string; glucose: number; text: string; right: number; options: string[]; why: string }
const GYM: Record<GymMove, number> = { go: 0, snack: 1, treat: 2, wait: 3 };
function schoolStops(seed: number): Stop[] {
  const R = rng(seed * 977 + 41); const n = (lo: number, hi: number) => Math.round(lo + R() * (hi - lo)); const shuffled = (s: Omit<Stop, 'right'>): Stop => { const order = s.options.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } return { ...s, options: order.map((i) => s.options[i]), right: order.indexOf(0) }; };
  const cup = n(24, 38), lunch = n(110, 210), low = n(47, 66), pump = n(290, 360), ket = r1(1.6 + R() * 1.1); const gymG = [n(74, 118), n(128, 178), n(190, 250), n(352, 380), n(56, 68)][Math.floor(R() * 5)]; const gk = gymG > 340 ? r1(0.3 + R() * 0.8) : 0.1; const gym = gymMove(gymG, gk);
  const pool: Stop[] = [
    shuffled({ at: 9.5, when: '9:30', title: 'Pump alarm', glucose: pump, text: `Glucose ${pump} mg/dL, ketones ${ket} mmol/L, a little nausea.`, options: ['Call home, open the ketone plan, give insulin by pen, change the set', 'Back to class, check again at lunch', 'Send the child for a run to bring it down', 'Turn the alarm off, the sensor is probably wrong'], why: 'High glucose with ketones over 1.5 on a pump means that insulin is not getting in. Pen or syringe first, new set second. Sport would raise ketones.' }),
    shuffled({ at: 10.5, when: '10:30', title: 'Birthday cupcake', glucose: n(110, 170), text: `A classmate brings cupcakes, about ${cup} g of carbohydrate each.`, options: [`Eat with everyone, insulin for ${cup} g`, 'A sugar-free sticker instead', 'Eat it and leave out the insulin', 'Eat it alone in the nurse’s office'], why: 'Food is counted, not forbidden. Being left out hurts more than a cupcake, and the dose is simple arithmetic.' }),
    shuffled({ at: 11.7, when: '11:45', title: 'Lunch', glucose: lunch, text: `Glucose ${lunch} mg/dL. The tray holds 60 g of carbohydrate.`, options: ['Count, dose 10 to 15 minutes before eating', 'Eat first, dose at the end of the school day', 'Skip lunch until glucose is under 100', 'Dose the full amount and hurry off without eating'], why: 'Insulin before food flattens the peak. A child who eats little and picks may split the dose. Skipping food or eating without insulin makes the afternoon worse.' }),
    { at: 13.2, when: '1:10', title: 'Gym, 45 minutes of soccer', glucose: gymG, text: `Glucose ${gymG} mg/dL${gk > 0.2 ? `, ketones ${gk} mmol/L` : ''}.`, options: ['Go and play, sugar in the bag', '10 to 20 g of carbohydrate first', 'Fast sugar, recheck in 15 minutes, no gym yet', 'No hard sport now: check ketones and insulin'], right: GYM[gym.move], why: gym.why },
    shuffled({ at: 14.3, when: '2:20', title: 'Pale and shaky in math', glucose: low, text: `Sensor ${low} mg/dL. The child is awake and can swallow.`, options: ['Fast sugar on the spot, stay beside the child, recheck in 15 minutes', 'Walk alone to the nurse’s office', 'Wait for the 3 o’clock snack', 'A chocolate bar and back to work'], why: 'Treat a low where it happens. Never send a child with a low anywhere alone. Chocolate is slow: its fat delays the sugar.' }),
    shuffled({ at: 14.9, when: '2:55', title: 'Found on the floor, jerking', glucose: 34, text: 'Not answering, cannot swallow. Diabetes bracelet on the wrist.', options: ['Glucagon now, on the side, call 911', 'Juice into the cheek, drop by drop', 'Wait 15 minutes and check again', 'Insulin, because it may be ketoacidosis'], why: 'Nothing by mouth in someone who cannot swallow. Nasal glucagon 3 mg works from age 1 year; a second dose after 15 minutes if there is no response.' }),
  ];
  const drop = Math.floor(R() * 3); return pool.filter((_, i) => i !== drop && !(i === 5 && seed % 2 === 1));
}
function SchoolDay() {
  const [seed, setSeed] = useState(1); const [i, setI] = useState(0); const [ans, setAns] = useState<number | null>(null); const [sc, setSc] = useState({ n: 0, ok: 0 }); const stops = useMemo(() => schoolStops(seed), [seed]); const k = Math.min(i, stops.length - 1); const s = stops[k]; const last = k >= stops.length - 1;
  const X = (h: number) => 30 + ((h - 7.5) / 8) * 318, Y = (g: number) => 128 - ((clamp(g, 30, 390) - 30) / 360) * 106; const seen: [number, number][] = [[7.6, 135], ...stops.slice(0, k + 1).map((q) => [q.at, q.glucose] as [number, number])];
  return (
    <Frame id="school-day" title="A school day with type 1" sub="Sam, 8 years, pump and sensor. Each day is new. Decide at every stop as the adult in the room." src={['dg-ada-child', 'dg-ispad-ex', 'dg-ispad-sick', 'dg-baqsimi']}>
      <svg viewBox="0 0 360 158" className="h-auto w-full" role="img" aria-label="Glucose through the school day"><title>{`School day, now ${s.when}`}</title>
        <rect x={30} y={Y(180)} width={318} height={Y(70) - Y(180)} fill={GREEN} fillOpacity={0.13} />{[70, 180, 350].map((g) => <g key={g}><line x1={30} x2={348} y1={Y(g)} y2={Y(g)} stroke="currentColor" strokeOpacity={0.16} /><text x={26} y={Y(g) + 3} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">{g}</text></g>)}
        {[8, 9, 10, 11, 12, 13, 14, 15].map((h) => <text key={h} x={X(h)} y={142} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{hour(h)}</text>)}
        <path d={seen.map(([a, b], j) => { if (!j) return `M${X(a)},${Y(b)}`; const [c, d] = seen[j - 1]; const mx = (X(a) + X(c)) / 2; return `C${mx},${Y(d)} ${mx},${Y(b)} ${X(a)},${Y(b)}`; }).join('')} fill="none" stroke={BLUE} strokeWidth={2.4} />
        {seen.map(([a, b], j) => <circle key={j} cx={X(a)} cy={Y(b)} r={j === seen.length - 1 ? 6 : 3.5} fill={b < 70 || b > 250 ? RED : BLUE} />)}
        <text x={30} y={12} fontSize={10} fill="currentColor" className="text-muted-foreground">Glucose, mg/dL</text><text x={X(s.at)} y={156} fontSize={11} fontWeight={700} textAnchor={X(s.at) > 270 ? 'end' : 'middle'} fill="currentColor">{s.when} {s.title}</text>
      </svg>
      <div className="mt-3 space-y-3">
        <div className="flex items-baseline justify-between gap-2"><p className="text-sm font-medium">{s.when}, {s.title}. <span className="font-normal">{s.text}</span></p><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{sc.ok} of {sc.n} right</span></div>
        <div className="grid gap-1.5 sm:grid-cols-2">{s.options.map((o, j) => <Chip key={o} on={ans === j} disabled={ans !== null} tone={ans !== null ? (j === s.right ? 'right' : j === ans ? 'wrong' : undefined) : undefined} onClick={() => { if (ans !== null) return; setAns(j); setSc((q) => ({ n: q.n + 1, ok: q.ok + (j === s.right ? 1 : 0) })); }}>{o}</Chip>)}</div>
        {ans !== null && <Verdict tone={ans === s.right ? 'ok' : 'stop'} title={s.options[s.right]}>{s.why}</Verdict>}
        <div className="flex flex-wrap items-center gap-2">{!last && <Button disabled={ans === null} onClick={() => { setI(k + 1); setAns(null); }}>Next stop</Button>}<NextButton onClick={() => { setSeed(seed + 1); setI(0); setAns(null); }}>New day</NextButton><span className="text-xs text-muted-foreground">Papers for this day: <Go id="school-plan">the school plan</Go></span></div>
      </div>
    </Frame>
  );
}

/* ───────────── 4c. screening by age ───────────── */
function ScreenChart({ k, show }: { k: Kid; show: boolean }) {
  const X = (a: number) => 66 + (a / 18) * 284; const H = 34 + SCREENS.length * 27;
  return (
    <svg viewBox={`0 0 360 ${H + 34}`} className="h-auto w-full" role="img" aria-label="When each screen starts and when it was last done"><title>{`Screens for ${k.name}, ${k.age} years`}</title>
      {[0, 3, 6, 9, 12, 15, 18].map((a) => <g key={a}><line x1={X(a)} x2={X(a)} y1={24} y2={H} stroke="currentColor" strokeOpacity={0.12} /><text x={X(a)} y={H + 14} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{a}</text></g>)}
      <rect x={X(Math.min(11, k.pubertyAge))} y={24} width={X(18) - X(Math.min(11, k.pubertyAge))} height={H - 24} fill={VIOLET} fillOpacity={0.06} />
      {SCREENS.map((s, i) => { const r = screenRule(k, s.id); const y = 40 + i * 27; const l = k.last[s.id]; const due = isDue(k, s.id); return <g key={s.id}><text x={60} y={y + 4} fontSize={11} textAnchor="end" fill="currentColor">{s.name}</text>{r ? <><rect x={X(Math.min(18, r.from))} y={y - 5} width={Math.max(0, X(18) - X(Math.min(18, r.from)))} height={10} rx={4} fill={`hsl(${s.hue} 65% 50%)`} fillOpacity={0.32} />{l !== null && <circle cx={X(l)} cy={y} r={5} fill={`hsl(${s.hue} 65% 45%)`} />}{show && due && <text x={X(Math.min(k.age, 17)) + 7} y={y + 4} fontSize={11} fontWeight={700} fill="currentColor">due</text>}</> : <text x={X(9)} y={y + 4} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">not routine in type 2</text>}</g>; })}
      <line x1={X(k.dx)} x2={X(k.dx)} y1={20} y2={H} stroke={RED} strokeWidth={1.5} strokeDasharray="4 3" /><text x={X(k.dx)} y={k.age - k.dx < 4 ? 9 : 15} fontSize={10} fontWeight={700} textAnchor={k.age - k.dx < 4 ? 'end' : 'middle'} fill="currentColor">diagnosis</text>
      <line x1={X(k.age)} x2={X(k.age)} y1={20} y2={H} stroke="currentColor" strokeWidth={2} /><text x={X(k.age)} y={15} fontSize={10} fontWeight={700} textAnchor={k.age > 15 ? 'end' : k.age - k.dx < 4 ? 'start' : 'middle'} fill="currentColor">today</text>
      <text x={208} y={H + 29} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">Age, years. Bar: due from here on. Dot: last done.</text>
    </svg>
  );
}
function ChildScreen() {
  const [seed, setSeed] = useState(2); const [picked, setPicked] = useState<ScreenId[]>([]); const [done, setDone] = useState(false); const [sc, setSc] = useState({ n: 0, ok: 0 }); const k = useMemo(() => screenKid(seed), [seed]); const due = SCREENS.filter((s) => isDue(k, s.id)).map((s) => s.id);
  const check = () => { setDone(true); const good = due.length === picked.length && due.every((d) => picked.includes(d)); setSc((q) => ({ n: q.n + 1, ok: q.ok + (good ? 1 : 0) })); };
  return (
    <Frame id="child-screen" title="Which screens are due today?" sub="A generated child each time. The bars follow the age, puberty and years since diagnosis." src={['dg-ada-child']}>
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0"><ScreenChart k={k} show={done} /></div>
        <div className="min-w-0 space-y-3">
          <p className="text-sm"><b>{k.name}, {k.age} years</b>, {k.type === 't1' ? 'type 1' : 'type 2'} for {k.age - k.dx === 0 ? 'less than a year' : `${k.age - k.dx} ${k.age - k.dx === 1 ? 'year' : 'years'}`}. {k.age >= k.pubertyAge ? `Puberty began at ${k.pubertyAge}.` : 'Puberty has not begun.'}</p>
          <div className="flex items-baseline justify-between text-sm"><span className="font-medium">Tap all that are due</span><span className="text-xs text-muted-foreground" aria-live="polite">{sc.ok} of {sc.n} right</span></div>
          <div className="flex flex-wrap gap-1.5">{SCREENS.map((s) => <Chip key={s.id} on={picked.includes(s.id)} disabled={done} tone={done ? (due.includes(s.id) ? 'right' : picked.includes(s.id) ? 'wrong' : undefined) : undefined} onClick={() => setPicked((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}>{s.name}</Chip>)}</div>
          {done && <ul className="space-y-1 text-xs">{SCREENS.map((s) => { const r = screenRule(k, s.id); const l = k.last[s.id]; return <li key={s.id}><b>{s.name}</b> ({s.test}): {r ? `${r.text}. ${k.age < r.from ? `Starts at ${r.from}.` : l === null ? 'Never done: due.' : `Last at ${l} years: ${due.includes(s.id) ? 'due' : 'not yet due'}.`}` : 'not a routine screen in type 2.'}</li>; })}</ul>}
          <div className="flex flex-wrap gap-2"><Button disabled={done} onClick={check}>Check</Button><NextButton onClick={() => { setSeed(seed + 1); setPicked([]); setDone(false); }}>Next child</NextButton></div>
          <Small>Every visit, at any age: blood pressure, height, weight, injection sites, mood, school. Distress questions from about 7 years, anxiety from 8, depression from 12 every year. Eyes: every 2 years here; every 4 may do when A1c and past exams are good.</Small>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_DG: Record<string, () => ReactElement> = {
  'dm-diagnose': () => <DmDiagnose />,
  'type-one-stages': () => <TypeOneStages />,
  'a1c-liar': () => <A1cLiar />,
  'agp-reader': () => <AgpReader />,
  'a1c-translate': () => <A1cTranslate />,
  'a1c-course': () => <A1cCourseTool />,
  'goal-setter': () => <GoalSetter />,
  'meal-curve': () => <MealCurve />,
  'sick-day-board': () => <SickDayBoard />,
  'remission-lab': () => <RemissionLab />,
  'child-dose': () => <ChildDose />,
  'school-day': () => <SchoolDay />,
  'child-screen': () => <ChildScreen />,
};
