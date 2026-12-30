/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Trend, Key } from '@/components/care/Trend';
import { Timeline } from '@/components/care/Timeline';
import { Crowd } from '@/components/care/Crowd';
import { GrowthChart } from '@/components/care/GrowthChart';
import { rng } from '@/lib/skin';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  AQI, CALENDARS, DEVICES, HOME, TECH0, TRIGGERS, WHEEZE, aqiBand, api, attackPt, badWeek, clamp, deposit, deviceOf, eibCurve, fitDevices, firstHour, gradeAttack, heightGap, icsHeight, devicePt, matchBiologics, planFor, predniso, preschoolPt, preschoolStep, proofScore, round, severePt, sizeDeposit, triggerYear, typeTwo, wheezeAt, zones,
  type DevId, type Grade, type PreMove, type Reliever, type Severe, type Technique, type TrigId, type WheezeId,
} from '@/lib/clinical/ab';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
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
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;
function useQuiz<T extends string>() {
  const [seed, setSeed] = useState(1); const [guess, setGuess] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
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

/* ───────────── 1a. inhaler school ───────────── */
const DOTS = (n: number, seed: number, box: [number, number, number, number]) => {
  const R = rng(seed);
  return Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => {
    const x = box[0] + R() * box[2], y = box[1] + R() * box[3];
    return { k: `${seed}-${i}`, x: round(x, 1), y: round(y, 1) };
  });
};
function InhalerSchool() {
  const [id, setId] = useState<DevId>('mdi');
  const [t, setT] = useState<Technique>(TECH0);
  const d = deviceOf(id);
  const dep = useMemo(() => deposit(id, t), [id, t]);
  const set = (p: Partial<Technique>) => setT((v) => ({ ...v, ...p }));
  const best = useMemo(() => deposit(id, { ...TECH0, flow: Math.round((d.flow[0] + d.flow[1]) / 2) }), [id, d]);
  const scale = (v: number) => Math.round(clamp(v, 0, 100) / 4);
  const mouth = useMemo(() => DOTS(scale(dep.mouth), 11, [154, 22, 52, 26]), [dep.mouth]);
  const big = useMemo(() => DOTS(scale(dep.lung * 0.45), 23, [104, 96, 152, 30]), [dep.lung]);
  const small = useMemo(() => DOTS(scale(dep.lung * 0.55), 37, [58, 136, 244, 40]), [dep.lung]);
  const bad = dep.notes.filter((n) => n.bad);
  return (
    <Frame id="inhaler-school" title="Inhaler school" sub="Pick a device, then make the mistakes on purpose and watch where the dose goes. A teaching model built from the measured deposition ranges, not a prediction for one person." src={['ab-sanchis', 'ab-usmani', 'ab-devices', 'ab-gina26']}>
      <Presets items={[
        { l: 'Textbook pMDI', v: { id: 'mdi' as DevId, t: { ...TECH0, flow: 22 } } },
        { l: 'Rushed in clinic', v: { id: 'mdi' as DevId, t: { ...TECH0, flow: 85, shake: false, hold: 1 } } },
        { l: 'Dry powder, soft breath', v: { id: 'dpi-high' as DevId, t: { ...TECH0, flow: 35, exhaleFirst: false } } },
        { l: 'Toddler, mask sealed', v: { id: 'mdi-mask' as DevId, t: { ...TECH0, flow: 12, hold: 0 } } },
      ]} onPick={(v) => { setId(v.id); setT(v.t); }} label="Scene:" />
      <Segmented label="Device" value={id} options={DEVICES.map((x) => ({ v: x.id, l: x.short }))} onChange={(v) => setId(v)} />
      <p className="mt-2 text-sm text-muted-foreground">{d.name}. {d.note}</p>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="To the lung, %" value={dep.lung} tone={dep.lung >= best.lung * 0.8 ? GREEN : dep.lung >= best.lung * 0.5 ? AMBER : RED} />
        <Stat label="Mouth and throat, %" value={dep.mouth} tone={dep.mouth > 50 ? AMBER : undefined} />
        <Stat label="Left in the device, %" value={dep.device} />
        <Stat label="Best this device does, %" value={best.lung} tone={BLUE} />
      </div>
      <svg viewBox="0 0 360 190" className="h-auto w-full" role="img" aria-label={`Where the dose lands: ${dep.lung}% in the lung, ${dep.mouth}% in the mouth and throat`}>
        <title>{`Where one dose lands: lung ${dep.lung}%, mouth and throat ${dep.mouth}%, device ${dep.device}%, breathed out ${dep.exhaled}%`}</title>
        <g fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.6} className="text-muted-foreground">
          <path d="M150 18 q30 -8 60 0 q6 18 0 34 q-30 8 -60 0 q-6 -18 0 -34 Z" />
          <path d="M172 52 v30 M188 52 v30" />
          <path d="M172 82 q-50 14 -74 44 M188 82 q50 14 74 44" />
          <path d="M98 126 q-14 16 -22 34 M98 126 q10 18 14 36 M262 126 q14 16 22 34 M262 126 q-10 18 -14 36" />
          <path d="M60 166 q-8 8 -10 16 M112 162 q6 10 7 18 M284 166 q8 8 10 16 M248 162 q-6 10 -7 18" />
        </g>
        <text x={216} y={32} fontSize={10} className="fill-current text-muted-foreground">mouth and throat</text>
        <text x={20} y={112} fontSize={10} className="fill-current text-muted-foreground">big airways</text>
        <text x={20} y={186} fontSize={10} className="fill-current text-muted-foreground">small airways</text>
        <g fill={RED}>{mouth.map((p) => <circle key={p.k} cx={p.x} cy={p.y} r={2.4} />)}</g>
        <g fill={BLUE}>{big.map((p) => <circle key={p.k} cx={p.x} cy={p.y} r={2.4} />)}</g>
        <g fill={GREEN}>{small.map((p) => <circle key={p.k} cx={p.x} cy={p.y} r={2.4} />)}</g>
      </svg>
      <Key items={[{ label: 'mouth and throat', hue: 350 }, { label: 'big airways', hue: 212 }, { label: 'small airways', hue: 150 }]} />
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Slider label="Breath speed, L/min" value={t.flow} min={5} max={120} step={1} onChange={(v) => set({ flow: v })} hint={`This device wants ${d.flow[0]} to ${d.flow[1]}`} />
        <Slider label="Breath-hold, seconds" value={t.hold} min={0} max={12} step={1} unit=" seconds" onChange={(v) => set({ hold: v })} hint="About 10 seconds, or as long as is comfortable" />
        <Toggle label="Shaken immediately before firing" on={t.shake} onChange={(v) => set({ shake: v })} hint="Only matters for a pressurized canister" />
        <Toggle label="Breathed all the way out first" on={t.exhaleFirst} onChange={(v) => set({ exhaleFirst: v })} />
        <Toggle label="Sitting or standing upright" on={t.upright} onChange={(v) => set({ upright: v })} />
        <Toggle label="Primed (new, dropped, or 2 weeks unused)" on={t.prime} onChange={(v) => set({ prime: v })} />
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={bad.length === 0 ? 'ok' : bad.length > 2 ? 'stop' : 'warn'} title={bad.length === 0 ? `Clean technique: ${dep.lung}% of the dose reaches the lung` : `${bad.length} error${bad.length === 1 ? '' : 's'}: ${dep.lung}% reaches the lung instead of ${best.lung}%`}>
          {bad.length === 0 ? 'Across 144 studies, only 31 of 100 people manage this. Have the person show you, rather than tell you.' : bad.map((n) => n.text).join(' ')}
        </Verdict>
        {dep.mouth > 45 && <p className="text-xs text-muted-foreground">Most of the dose in the mouth and throat is where a hoarse voice and thrush come from, which is why a steroid dose ends with rinse and spit.</p>}
      </div>
      <Button className="mt-3" variant="ghost" onClick={() => setT(TECH0)}><RotateCcw className="h-4 w-4" /> Reset the technique</Button>
    </Frame>
  );
}

/* ───────────── 1b. device picker ───────────── */
function DevicePicker() {
  const [age, setAge] = useState(8);
  const [flow, setFlow] = useState(45);
  const [coord, setCoord] = useState(true);
  const [hands, setHands] = useState(true);
  const fits = useMemo(() => fitDevices({ age, flow, coord, hands }), [age, flow, coord, hands]);
  const good = fits.filter((f) => f.ok);
  const q = useQuiz<DevId>();
  const [round2, setRound] = useState(false);
  const gen = useMemo(() => devicePt(q.seed), [q.seed]);
  const hidden = round2 && !q.guess;
  const newRound = () => { const g = devicePt(q.seed + 1); setAge(g.age); setFlow(g.flow); setCoord(g.coord); setHands(g.hands); setRound(true); q.next(); };
  const startRound = () => { setAge(gen.age); setFlow(gen.flow); setCoord(gen.coord); setHands(gen.hands); setRound(true); };
  const x = (v: number) => 88 + (clamp(v, 0, 120) / 120) * 262;
  return (
    <Frame id="device-picker" title="Which device fits this person" sub="Age, the breath they can make on a bad day, coordination and hands. The flow bands come from the device review; the age steps from the GINA-derived table." src={['ab-devices', 'ab-sina', 'ab-rch', 'ab-gina26']}>
      <Presets items={[
        { l: '2-year-old', v: { age: 2, flow: 12, coord: false, hands: true } },
        { l: '5-year-old', v: { age: 5, flow: 30, coord: false, hands: true } },
        { l: 'Teenager', v: { age: 15, flow: 75, coord: true, hands: true } },
        { l: '80, arthritis', v: { age: 80, flow: 38, coord: false, hands: false } },
      ]} onPick={(v) => { setAge(v.age); setFlow(v.flow); setCoord(v.coord); setHands(v.hands); }} label="Patient:" />
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="Age, years" value={age} min={0} max={90} step={1} unit=" years" onChange={setAge} />
        <Slider label="Peak breath in through the device, L/min" value={flow} min={5} max={120} step={1} onChange={setFlow} hint="Measure it on a bad day, not a good one" />
        <Toggle label="Can press and breathe in at the same moment" on={coord} onChange={setCoord} />
        <Toggle label="Steady hands and a firm grip" on={hands} onChange={setHands} />
      </div>
      <svg viewBox="0 0 360 160" className="mt-3 h-auto w-full" role="img" aria-label={`Flow bands of each device against a breath of ${flow} litres a minute`}>
        <title>{`Each device's flow band against this person's ${flow} L/min`}</title>
        <g fontSize={10} className="text-muted-foreground">
          {[0, 30, 60, 90, 120].map((v) => <g key={v}><line x1={x(v)} x2={x(v)} y1={14} y2={124} stroke="currentColor" strokeOpacity={0.15} /><text x={x(v)} y={138} textAnchor="middle" fill="currentColor">{v}</text></g>)}
          <text x={219} y={156} textAnchor="middle" fill="currentColor">breath in, litres a minute</text>
        </g>
        {DEVICES.slice(0, 7).map((dv, i) => {
          const f = fits.find((q) => q.id === dv.id);
          const y = 22 + i * 15;
          return (
            <g key={dv.id}>
              <rect x={x(dv.flow[0])} y={y - 5} width={Math.max(3, x(dv.flow[1]) - x(dv.flow[0]))} height={10} rx={3} fill={f?.ok ? 'hsl(150 60% 45% / .55)' : 'hsl(0 0% 50% / .25)'} />
              <text x={4} y={y + 3} fontSize={9} className="fill-current text-muted-foreground">{dv.short}</text>
            </g>
          );
        })}
        <line x1={x(flow)} x2={x(flow)} y1={10} y2={128} stroke={BLUE} strokeWidth={2} />
        <text x={clamp(x(flow), 34, 320)} y={9} fontSize={10} textAnchor="middle" fill={BLUE}>{flow}</text>
      </svg>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!round2 ? <Button variant="soft" onClick={startRound}><Shuffle className="h-4 w-4" /> Clinic round: a generated patient</Button>
          : <><Button variant="ghost" onClick={() => { setRound(false); }}>Leave the round</Button><Next onClick={newRound} /></>}
      </div>
      {round2 && <p className="mt-2 text-sm text-muted-foreground">{gen.name}, {gen.age} years: {gen.story}. Breath {gen.flow} L/min, {gen.coord ? 'can time a press with a breath' : 'cannot time a press with a breath'}, {gen.hands ? 'steady hands' : 'stiff or weak hands'}.</p>}
      {round2 && <div className="mt-2"><Guess q={q} right={good[0]?.id ?? 'neb'} ask="Which device fits best?" options={DEVICES.filter((x) => x.id !== 'neb').map((x) => ({ v: x.id, l: x.short }))} /></div>}
      <div className={cn('mt-2 space-y-1.5', hidden && 'hidden')} aria-live="polite">
        {fits.map((f) => (
          <div key={f.id} className="flex items-start gap-2 rounded-xl border p-2 text-sm">
            <span className={cn('mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full', f.ok ? 'bg-emerald-500' : 'bg-muted-foreground/40')} aria-hidden />
            <span className="min-w-0"><span className="font-semibold">{deviceOf(f.id).name}</span> <span className="text-xs uppercase tracking-wide text-muted-foreground">{f.ok ? 'fits' : 'not this one'}</span><br />{f.why}</span>
          </div>
        ))}
      </div>
      <div className={cn('mt-3', hidden && 'hidden')} aria-live="polite">
        <Verdict tone={good.length ? 'ok' : 'stop'} title={good.length ? `${good.length} device${good.length === 1 ? '' : 's'} fit, best first: ${deviceOf(good[0].id).short}` : 'Nothing on this list fits'}>
          {good.length ? 'Among devices that fit equally, discuss cost and environmental impact, then teach it and have them show you back. Check again at the next visit.' : 'A breath this soft with these hands leaves a spacer with a mask, or a nebulizer while the picture is sorted out. Re-measure the breath when the person is well.'}
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 1c. particle size ───────────── */
const SIZES: { l: string; v: number }[] = [
  { l: 'pMDI, about 3.5', v: 3.5 }, { l: 'Fine-particle pMDI, 1.2', v: 1.2 }, { l: 'Dry powder, 2.5', v: 2.5 }, { l: 'Soft mist, 3.7', v: 3.7 }, { l: 'Nebulizer, 5', v: 5 },
];
function AirwayDeposit() {
  const [um, setUm] = useState(3.5);
  const [flow, setFlow] = useState(30);
  const d = useMemo(() => sizeDeposit(um, flow), [um, flow]);
  const slow = useMemo(() => Array.from({ length: 20 }, (_, i) => [0.5 + i * 0.5, sizeDeposit(0.5 + i * 0.5, 25).throat] as [number, number]), []);
  const fast = useMemo(() => Array.from({ length: 20 }, (_, i) => [0.5 + i * 0.5, sizeDeposit(0.5 + i * 0.5, 95).throat] as [number, number]), []);
  return (
    <Frame id="airway-deposit" title="Particle size and the floor it stops at" sub="Measured with labelled albuterol at 1.5, 3 and 6 microns: the bigger particles bronchodilated MORE." src={['ab-usmani', 'ab-devices']}>
      <Presets items={SIZES} onPick={setUm} label="Typical size:" />
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="Particle size, microns" value={um} min={0.5} max={10} step={0.1} onChange={setUm} hint="Mass median aerodynamic diameter" />
        <Slider label="Breath speed, L/min" value={flow} min={10} max={120} step={5} onChange={setFlow} hint="Faster throws more at the throat" />
      </div>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Mouth and throat, %" value={d.throat} tone={d.throat > 40 ? RED : undefined} />
        <Stat label="Big airways, %" value={d.big} tone={BLUE} />
        <Stat label="Small airways, %" value={d.small} tone={GREEN} />
        <Stat label="Breathed out again, %" value={d.out} tone={d.out > 15 ? AMBER : undefined} />
      </div>
      <svg viewBox="0 0 360 120" className="h-auto w-full" role="img" aria-label={`Deposition at ${um} microns`}>
        <title>{`At ${um} microns and ${flow} litres a minute: throat ${d.throat}%, big airways ${d.big}%, small airways ${d.small}%, breathed out ${d.out}%`}</title>
        {[['mouth and throat', d.throat, RED, 14], ['big airways', d.big, BLUE, 42], ['small airways', d.small, GREEN, 70], ['breathed out again', d.out, 'hsl(265 60% 55%)', 98]].map(([label, v, c, y]) => (
          <g key={String(label)}>
            <rect x={120} y={Number(y)} width={Math.max(2, (Number(v) / 100) * 220)} height={16} rx={4} fill={String(c)} opacity={0.85} />
            <text x={116} y={Number(y) + 12} textAnchor="end" fontSize={10} className="fill-current text-muted-foreground">{String(label)}</text>
            <text x={124 + Math.max(2, (Number(v) / 100) * 220)} y={Number(y) + 12} fontSize={10} className="fill-current text-muted-foreground">{Number(v)}%</text>
          </g>
        ))}
      </svg>
      <div className="mt-2">
        <Trend h={170} x={[0.5, 10]} y={[0, 80]} xLabel="Particle size, microns" yLabel="Share landing in the mouth and throat, %" title="Throat deposition against particle size, at two breath speeds"
          marks={[{ t: clamp(um, 0.6, 9.8), label: `${um} micron`, hue: 262 }]}
          series={[{ name: 'slow breath, 25 L/min', pts: slow, hue: 150 }, { name: 'fast breath, 95 L/min', pts: fast, hue: 350, dash: true }]} />
        <Key items={[{ label: 'slow breath, 25 L/min', hue: 150 }, { label: 'fast breath, 95 L/min', hue: 350, dash: true }]} />
      </div>
      <div className="mt-3" aria-live="polite">
        <Verdict tone={d.throat > 40 ? 'warn' : 'info'} title={um < 2 ? 'Small particles reach furthest and are breathed back out' : um > 5 ? 'Large particles stop high up' : 'Mid-range: most of it reaches the airways'}>
          {um < 2 ? 'At 1.5 microns, 22% of the dose was exhaled again against 2% at 6 microns, and the smaller particles produced LESS bronchodilation, because the smooth muscle that answers sits in the proximal airways.'
            : um > 5 ? 'At 6 microns, 43% landed in the mouth and throat. A spacer catches much of that before it gets there.'
              : `A faster breath moves the dose upward: at ${flow} L/min this size puts ${d.throat}% in the mouth and throat. Slow and deep is the instruction for every pressurized inhaler.`}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Small particles are not simply better. See <Go id="asthma-inhalers">inhalers and technique</Go> for what each device asks of the breath.</p>
    </Frame>
  );
}

/* ───────────── 2a. a generated year ───────────── */
function TriggerYear() {
  const q = useQuiz<TrigId>();
  const [show, setShow] = useState<string[]>(['virus', 'pollen']);
  const y = useMemo(() => triggerYear(q.seed), [q.seed]);
  const truth = TRIGGERS.find((t) => t.id === y.truth) ?? TRIGGERS[0];
  const worst = y.pts.reduce((a, p) => (p[1] > a[1] ? p : a), y.pts[0]);
  const lines = CALENDARS.filter((c) => show.includes(c.id)).map((c) => ({
    name: c.name, hue: c.hue, dash: true,
    pts: y.pts.map((p) => [p[0], round(clamp(c.at(p[0]), 0, 2) * 3.2, 2)] as [number, number]),
  }));
  return (
    <Frame id="trigger-year" title="A year of symptoms, and what it was" sub="A generated diary: symptom-days a week across 52 weeks, against the pollen, virus, mold and school calendars. Guess the trigger, then see the tell." src={['ab-johnston', 'ab-september', 'ab-gina26', 'ab-occ']}>
      <p className="mb-2 text-sm text-muted-foreground">Patient {q.seed}. Worst week of the year: week {worst[0]}, with {worst[1]} symptom-days.</p>
      <Trend h={210} x={[0, 51]} y={[0, 7]} xTicks={[0, 9, 17, 26, 35, 44, 51]} fmtX={(v) => ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov', 'Dec'][[0, 9, 17, 26, 35, 44, 51].indexOf(v)] ?? ''}
        xLabel="Week of the year" yLabel="Symptom-days a week" title="A year of symptom-days against the trigger calendars"
        marks={[{ t: 37, label: 'school back', hue: 215 }]}
        series={[{ name: 'symptoms', pts: y.pts, hue: 350 }, ...lines]} />
      <Key items={[{ label: 'symptom-days', hue: 350 }, ...CALENDARS.filter((c) => show.includes(c.id)).map((c) => ({ label: c.name, hue: c.hue, dash: true }))]} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {CALENDARS.map((c) => <Chip key={c.id} on={show.includes(c.id)} onClick={() => setShow((s) => (s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id]))}>{c.name}</Chip>)}
      </div>
      <div className="mt-3">
        <Guess q={q} right={y.truth} ask="Which trigger fits this year?" options={TRIGGERS.map((t) => ({ v: t.id, l: t.name }))} />
      </div>
      {q.guess && (
        <div className="mt-3 space-y-2" aria-live="polite">
          <Verdict tone={q.guess === y.truth ? 'ok' : 'warn'} title={q.guess === y.truth ? `Right: ${truth.name}` : `It was ${truth.name}`}>{truth.tell}</Verdict>
          <p className="text-sm text-muted-foreground">Viruses are found in 80 to 85% of attacks in school-age children, and the week after school returns, week 38, runs at about 2.2 times background. Before you buy covers and filters, see whether the diary tracks a season at all.</p>
          <Next onClick={q.next} children="Next year" />
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2b. room by room ───────────── */
const ROOMS: { id: string; label: string; box: [number, number, number, number] }[] = [
  { id: 'bed', label: 'Bedroom', box: [8, 14, 164, 76] },
  { id: 'bath', label: 'Bathroom', box: [180, 14, 172, 76] },
  { id: 'living', label: 'Living room', box: [8, 98, 164, 76] },
  { id: 'kitchen', label: 'Kitchen', box: [180, 98, 172, 76] },
];
function RoomByRoom() {
  const [on, setOn] = useState<string[]>([]);
  const [room, setRoom] = useState('bed');
  const score = proofScore(on);
  const here = HOME.filter((h) => h.room === room);
  const picked = HOME.filter((h) => on.includes(h.id));
  const goods = picked.filter((h) => h.proof === 'good').length;
  const thin = picked.filter((h) => h.proof === 'thin');
  return (
    <Frame id="room-by-room" title="Room by room: what actually helps" sub="Tap a room, then the measures. Each one shows how good the evidence is, so a family spends effort where it pays." src={['ab-naepp', 'ab-gina26']}>
      <svg viewBox="0 0 360 188" className="h-auto w-full" role="group" aria-label="A home in four rooms">
        <title>{'A home drawn as four rooms: tap one to see the measures for it'}</title>
        {ROOMS.map((r) => {
          const n = HOME.filter((h) => h.room === r.id && on.includes(h.id)).length;
          const sel = room === r.id;
          return (
            <g key={r.id} role="button" tabIndex={0} aria-label={`${r.label}, ${n} measures chosen`} className="cursor-pointer" onClick={() => setRoom(r.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRoom(r.id); } }}>
              <rect x={r.box[0]} y={r.box[1]} width={r.box[2]} height={r.box[3]} rx={6} fill={sel ? 'hsl(var(--primary) / .12)' : 'hsl(var(--muted))'} stroke={sel ? 'hsl(var(--primary))' : 'currentColor'} strokeOpacity={sel ? 1 : 0.3} strokeWidth={sel ? 2 : 1} className="text-muted-foreground" />
              <text x={r.box[0] + 8} y={r.box[1] + 18} fontSize={11} fontWeight={sel ? 700 : 500} className="fill-current">{r.label}</text>
              {n > 0 && Array.from({ length: n }, (_, i) => <circle key={i} cx={r.box[0] + 12 + i * 12} cy={r.box[1] + 34} r={4.5} fill={GREEN} />)}
              {r.id === 'bed' && <g stroke="currentColor" strokeOpacity={0.45} fill="none"><rect x={r.box[0] + 96} y={r.box[1] + 42} width={54} height={24} rx={3} /><line x1={r.box[0] + 96} y1={r.box[1] + 50} x2={r.box[0] + 150} y2={r.box[1] + 50} /></g>}
              {r.id === 'bath' && <g stroke="currentColor" strokeOpacity={0.45} fill="none"><path d={`M${r.box[0] + 104} ${r.box[1] + 46} h46 v18 a6 6 0 0 1 -6 6 h-34 a6 6 0 0 1 -6 -6 Z`} /><path d={`M${r.box[0] + 112} ${r.box[1] + 40} v6`} /></g>}
              {r.id === 'living' && <g stroke="currentColor" strokeOpacity={0.45} fill="none"><rect x={r.box[0] + 98} y={r.box[1] + 46} width={52} height={22} rx={5} /><line x1={r.box[0] + 98} y1={r.box[1] + 58} x2={r.box[0] + 150} y2={r.box[1] + 58} /></g>}
              {r.id === 'kitchen' && <g stroke="currentColor" strokeOpacity={0.45} fill="none"><rect x={r.box[0] + 104} y={r.box[1] + 44} width={44} height={26} rx={3} /><circle cx={r.box[0] + 116} cy={r.box[1] + 54} r={4} /><circle cx={r.box[0] + 134} cy={r.box[1] + 54} r={4} /></g>}
            </g>
          );
        })}
      </svg>
      <div className="mt-3 space-y-1.5">
        {here.map((h) => (
          <button key={h.id} type="button" aria-pressed={on.includes(h.id)} onClick={() => setOn((s) => (s.includes(h.id) ? s.filter((x) => x !== h.id) : [...s, h.id]))}
            className={cn('flex w-full items-start gap-2 rounded-xl border p-2 text-left text-sm transition', on.includes(h.id) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
            <span className={cn('mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full', h.proof === 'good' ? 'bg-emerald-500' : h.proof === 'some' ? 'bg-amber-500' : 'bg-rose-500')} aria-hidden />
            <span className="min-w-0"><span className="font-semibold">{h.label}</span> <span className="text-xs uppercase tracking-wide text-muted-foreground">{h.proof === 'good' ? 'good evidence' : h.proof === 'some' ? 'some, inside a package' : 'little or none'}</span>{on.includes(h.id) && <span className="block text-xs text-muted-foreground">{h.why}</span>}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Measures chosen" value={picked.length} />
        <Stat label="With good evidence" value={goods} tone={goods ? GREEN : undefined} />
        <Stat label="Effort score" value={score} tone={score >= 4 ? GREEN : score <= 0 ? RED : AMBER} />
      </div>
      <div className="mt-3" aria-live="polite">
        <Verdict tone={goods >= 1 && thin.length === 0 ? 'ok' : thin.length ? 'warn' : 'info'} title={goods >= 1 && thin.length === 0 ? 'This is where the evidence is' : thin.length ? `${thin.length} of these have little or no evidence on their own` : 'Nothing chosen yet'}>
          {thin.length ? `${thin.map((h) => h.label).join(', ')}: money and effort a family may not have. Routine allergen avoidance is not recommended for the general asthma population, and mattress covers count only inside a multi-part package.`
            : goods >= 1 ? 'Fixing damp or mold, integrated pest management where there is cockroach or rodent sensitization, and a smoke-free home are the measures that stand up. Everything else belongs in a package, for a proven and symptomatic trigger.'
              : 'Start with the proven trigger. With no sensitization and no symptom link, the honest answer is that avoidance measures are not routine care.'}
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 2c. exercise plan ───────────── */
const PRE: { v: 'none' | 'saba' | 'ics' | 'ltra' | 'both'; l: string }[] = [
  { v: 'none', l: 'Nothing' }, { v: 'saba', l: 'SABA 15 min before' }, { v: 'ics', l: 'Daily ICS' }, { v: 'ltra', l: 'Daily LTRA' }, { v: 'both', l: 'Daily ICS + SABA before' },
];
function ExercisePlan() {
  const [minutes, setMinutes] = useState(20);
  const [severity, setSeverity] = useState(30);
  const [warmUp, setWarmUp] = useState(false);
  const [cold, setCold] = useState(false);
  const [pre, setPre] = useState<'none' | 'saba' | 'ics' | 'ltra' | 'both'>('none');
  const c = useMemo(() => eibCurve({ minutes, severity, warmUp, pre, cold }), [minutes, severity, warmUp, pre, cold]);
  const bare = useMemo(() => eibCurve({ minutes, severity, warmUp: false, pre: 'none', cold }), [minutes, severity, cold]);
  const [aqi, setAqi] = useState(45);
  const band = aqiBand(aqi);
  return (
    <Frame id="exercise-plan" title="Exercise, minute by minute" sub="A teaching model of the fall in FEV1 after exercise, sized to the ATS thresholds: over 10% is diagnostic, 25% moderate, 50% severe." src={['ab-eib', 'ab-gina26']}>
      <Presets items={[
        { l: 'Soccer match, mild EIB', v: { minutes: 25, severity: 22, cold: false, warmUp: false, pre: 'none' as const } },
        { l: 'Winter running', v: { minutes: 30, severity: 35, cold: true, warmUp: false, pre: 'none' as const } },
        { l: 'Treated properly', v: { minutes: 25, severity: 35, cold: false, warmUp: true, pre: 'both' as const } },
      ]} onPick={(v) => { setMinutes(v.minutes); setSeverity(v.severity); setCold(v.cold); setWarmUp(v.warmUp); setPre(v.pre); }} label="Scene:" />
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="Minutes of hard effort" value={minutes} min={2} max={60} step={1} unit=" minutes" onChange={setMinutes} />
        <Slider label="How reactive the airway is" value={severity} min={5} max={55} step={1} onChange={setSeverity} hint="The untreated fall this person tends to show" />
        <Toggle label="Cold, dry air" on={cold} onChange={setCold} hint="Raises the fall by about a quarter" />
        <Toggle label="Interval warm-up first" on={warmUp} onChange={setWarmUp} hint="A strong recommendation for everyone with EIB" />
      </div>
      <div className="mt-2"><Segmented label="Before exercise" value={pre} options={PRE} onChange={setPre} /></div>
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label="Worst fall in FEV1, %" value={c.worst} tone={c.worst >= 25 ? RED : c.worst >= 10 ? AMBER : GREEN} />
        <Stat label="Untreated, this effort" value={`${bare.worst}%`} />
        <Stat label="Grade" value={c.grade === 'none' ? 'not EIB' : c.grade} tone={c.grade === 'none' ? GREEN : c.grade === 'mild' ? AMBER : RED} />
      </div>
      <Trend h={200} x={[0, 35]} y={[0, 60]} xLabel="Minutes from the start of exercise" yLabel="Fall in FEV1, %" title="Fall in FEV1 after exercise, with and without treatment"
        band={{ lo: 0, hi: 10, label: 'under 10%: not EIB' }} marks={[{ t: clamp(c.stop, 1, 34), label: 'exercise stops', hue: 215 }]}
        series={[{ name: 'this plan', pts: c.pts, hue: 212 }, { name: 'untreated', pts: bare.pts, hue: 350, dash: true }]} />
      <Key items={[{ label: 'this plan', hue: 212 }, { label: 'nothing before exercise, no warm-up', hue: 350, dash: true }]} />
      <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={c.worst >= 25 ? 'stop' : c.worst >= 10 ? 'warn' : 'ok'} title={c.worst >= 10 ? `${c.grade === 'mild' ? 'Mild' : c.grade === 'moderate' ? 'Moderate' : 'Severe'} exercise-induced bronchoconstriction, worst fall ${c.worst}%` : `Fall of ${c.worst}%: below the 10% threshold`}>
          {pre === 'none' ? 'A SABA about 15 minutes before exercise and an interval warm-up are both strong ATS recommendations for everyone with EIB. Add them and watch the curve.'
            : pre === 'ics' || pre === 'ltra' ? 'Daily ICS or a daily leukotriene antagonist is for people who still have symptoms on a pre-exercise SABA, or who need it daily. ICS takes 2 to 4 weeks to reach full effect, and ICS given only before exercise is advised against.'
              : 'Measured properly, FEV1 is taken before exercise and at 5, 10, 15 and 30 minutes after, and the lowest value within 30 minutes is the one that counts.'}
        </Verdict>
        {pre === 'saba' && <p className="text-xs text-muted-foreground">If a pre-exercise SABA is needed every day, that is the signal to add a controller rather than to keep raising the reliever: daily beta-agonist use shortens the protection and slows recovery.</p>}
      </div>
      <div className="mt-3">
        <Slider label="Air quality index outside today" value={aqi} min={0} max={320} step={5} onChange={setAqi} hint={band.name} />
        <svg viewBox="0 0 360 40" className="mt-1 h-auto w-full" role="img" aria-label={`Air quality index ${aqi}: ${band.name}`}>
          <title>{`Air quality index ${aqi}, which is ${band.name}`}</title>
          {AQI.map((a) => <rect key={a.name} x={6 + (a.lo / 500) * 348} y={8} width={Math.max(2, ((a.hi - a.lo) / 500) * 348)} height={12} fill={`hsl(${a.hue} 70% 50%)`} opacity={0.8} />)}
          {[50, 100, 150, 200, 300].map((v) => <text key={v} x={6 + (v / 500) * 348} y={34} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{v}</text>)}
          <circle cx={6 + (clamp(aqi, 0, 500) / 500) * 348} cy={14} r={7} fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth={2} />
        </svg>
        <p className="mt-1 text-sm" aria-live="polite"><span className="font-semibold">{band.name}:</span> <span className="text-muted-foreground">{band.say}</span></p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Low-dose ICS-formoterol can be the dose taken before exercise. See <Go id="asthma-steps">the steps</Go>.</p>
    </Frame>
  );
}

/* ───────────── 3a. the plan maker ───────────── */
const RELIEVERS: { v: Reliever; l: string }[] = [{ v: 'air', l: 'ICS-formoterol' }, { v: 'ics-saba', l: 'Albuterol-budesonide' }, { v: 'saba', l: 'Albuterol alone' }];
const ZONE_CLS = { green: 'border-emerald-500/50 bg-emerald-500/10', yellow: 'border-amber-500/50 bg-amber-500/10', red: 'border-rose-500/50 bg-rose-500/10' };
function PlanMaker() {
  const [age, setAge] = useState(34);
  const [kg, setKg] = useState(70);
  const [best, setBest] = useState(420);
  const [reliever, setReliever] = useState<Reliever>('air');
  const [week, setWeek] = useState(false);
  const z = zones(best);
  const plan = useMemo(() => planFor({ age, best, reliever, kg }), [age, best, reliever, kg]);
  const followed = useMemo(() => badWeek(7, best, true), [best]);
  const not = useMemo(() => badWeek(7, best, false), [best]);
  const low = not.reduce((a, p) => Math.min(a, p[1]), 999);
  return (
    <Frame id="plan-maker" title="Make this person's plan, then test it" sub="Three zones from their own personal best, then a bad week played against the plan. The week is a teaching model; the zone cuts and reliever limits are the published ones." src={['ab-nhlbi', 'ab-gina26', 'ab-ginasum', 'ab-selfman']}>
      <Presets items={[
        { l: 'Adult on MART', v: { age: 34, kg: 70, best: 420, reliever: 'air' as Reliever } },
        { l: 'Child of 8', v: { age: 8, kg: 26, best: 220, reliever: 'air' as Reliever } },
        { l: 'Adult on albuterol only', v: { age: 52, kg: 84, best: 480, reliever: 'saba' as Reliever } },
        { l: 'Teen on ICS-SABA', v: { age: 16, kg: 58, best: 400, reliever: 'ics-saba' as Reliever } },
      ]} onPick={(v) => { setAge(v.age); setKg(v.kg); setBest(v.best); setReliever(v.reliever); }} label="Patient:" />
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="Age, years" value={age} min={5} max={85} step={1} unit=" years" onChange={setAge} hint={age < 12 ? 'Child limits: 8 reliever inhalations in 24 hours' : 'Adult and adolescent limits: 12 in 24 hours'} />
        <Slider label="Weight, kg" value={kg} min={15} max={120} step={1} unit=" kg" onChange={setKg} hint={age < 12 ? 'Sets the steroid dose, capped at 40 mg' : 'The adult steroid dose is not by weight'} />
        <Slider label="Personal best peak flow, L/min" value={best} min={80} max={700} step={5} onChange={setBest} hint="Their own meter, their own best, not a predicted value" />
        <div><Segmented label="Reliever" value={reliever} options={RELIEVERS} onChange={setReliever} /></div>
      </div>
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label="Green from" value={`${z.green}`} tone={GREEN} />
        <Stat label="Yellow from" value={`${z.red}`} tone={AMBER} />
        <Stat label="Red under" value={`${z.red}`} tone={RED} />
      </div>
      <div className="space-y-2">
        {plan.map((p) => (
          <div key={p.zone} className={cn('rounded-xl border p-3', ZONE_CLS[p.zone])}>
            <div className="text-sm font-semibold">{p.title}</div>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{p.lines.map((l) => <li key={l}>{l}</li>)}</ul>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant={week ? 'soft' : 'primary'} onClick={() => setWeek((v) => !v)}>{week ? 'Hide the bad week' : 'Play a bad week against it'}</Button>
        <Button variant="ghost" onClick={() => { setWeek(false); setReliever('air'); }}><RotateCcw className="h-4 w-4" /> Reset</Button>
      </div>
      {week && (
        <div className="mt-3 space-y-2" aria-live="polite">
          <Trend h={200} x={[0, 7]} y={[Math.max(40, Math.round(best * 0.35)), Math.round(best * 1.05)]} xLabel="Day of a cold" yLabel="Peak flow, L/min" title="A week of a cold, with the plan followed and not followed"
            band={{ lo: z.green, hi: Math.round(best * 1.05), label: 'green zone' }}
            series={[{ name: 'plan followed', pts: followed, hue: 150, dots: true }, { name: 'nothing changed', pts: not, hue: 350, dash: true, dots: true }]} />
          <Key items={[{ label: 'plan followed from day 1', hue: 150 }, { label: 'nothing changed until it was bad', hue: 350, dash: true }]} />
          <Verdict tone="info" title={`Lowest reading without the plan: ${low} L/min, which is ${Math.round((low / best) * 100)}% of best`}>
            {low < z.red ? `That is the red zone, where the plan says ${predniso(age, kg)} and the same-day visit. Acting in the yellow zone is what keeps the week out of the red one.` : 'The week stayed in the yellow zone. Self-management education with regular review cut hospital admissions by about a third across 36 trials, and this is the mechanism.'}
          </Verdict>
          <p className="text-xs text-muted-foreground">The morning dip is drawn into the week because asthma is worst on waking: a plan judged on evening readings alone misses it. See <Go id="home-numbers">numbers at home</Go>.</p>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3b. how big is this attack ───────────── */
const GRADES: { v: Grade; l: string }[] = [{ v: 'mild', l: 'Mild' }, { v: 'moderate', l: 'Moderate' }, { v: 'severe', l: 'Severe' }, { v: 'life', l: 'Life-threatening' }];
function AttackSize() {
  const q = useQuiz<Grade>();
  const v = useMemo(() => attackPt(q.seed), [q.seed]);
  const right = gradeAttack(v);
  const plan = useMemo(() => firstHour(right, v), [right, v]);
  const rows: [string, string, boolean][] = [
    ['Age', v.age < 12 ? `${v.age} years, ${v.kg} kg` : `${v.age} years`, false],
    ['Speech', v.talk === 'sentences' ? 'full sentences' : v.talk === 'phrases' ? 'phrases only' : 'single words', v.talk !== 'sentences'],
    ['Oxygen saturation on air', `${v.spo2}%`, v.spo2 < 94],
    ['Breaths a minute', `${v.rr}`, v.rr > 30],
    ['Accessory muscles', v.accessory ? 'using them' : 'not using them', v.accessory],
    ['Chest', v.wheeze === 'quiet' ? 'almost silent' : v.wheeze === 'loud' ? 'loud wheeze throughout' : 'some wheeze', v.wheeze === 'quiet'],
    ['Peak flow, % of best', v.age >= 6 ? `${v.pefPct}%` : 'not attempted under 6', v.pefPct < 70],
    ['Alertness', v.drowsy ? 'drowsy' : 'alert', v.drowsy],
  ];
  return (
    <Frame id="attack-size" title="How big is this attack" sub="A generated child or adult at the door. Grade it on the 2026 classes, then see the first hour. There is no heart-rate criterion." src={['ab-gina26', 'ab-ginasum', 'ab-cps', 'ab-dex']}>
      <p className="mb-2 text-sm text-muted-foreground">{v.name}, {v.age < 12 ? `${v.age} years old` : `${v.age}`}: {v.story}.</p>
      <div className="mb-3 overflow-x-auto">
        <table className="w-full min-w-0 text-sm"><tbody>
          {rows.map(([k, val, flag]) => (
            <tr key={k} className="border-b last:border-0"><th scope="row" className="py-1 pr-2 text-left font-medium">{k}</th>
              <td className={cn('py-1 tabular-nums', flag && 'font-semibold text-rose-600 dark:text-rose-400')}>{val}</td></tr>
          ))}
        </tbody></table>
      </div>
      <Guess q={q} right={right} ask="Which class is this presentation?" options={GRADES} />
      {q.guess && (
        <div className="mt-3 space-y-2" aria-live="polite">
          <Verdict tone={q.guess === right ? 'ok' : 'warn'} title={q.guess === right ? `Right: ${GRADES.find((g) => g.v === right)?.l}` : `This is ${GRADES.find((g) => g.v === right)?.l.toLowerCase()}`}>
            {right === 'life' ? 'Drowsy, confused, cyanosed or a silent chest defines the acutely life-threatening class. A chest that has gone quiet is not a chest that is improving.'
              : right === 'severe' ? 'Saturation under 92%, words only, more than 30 breaths a minute, or peak flow under 50%: any one of these makes it severe.'
                : right === 'moderate' ? 'Phrases, accessory muscles, saturation 92 to 93%, or peak flow 50 to 70%. Ipratropium and systemic steroids start here.'
                  : 'Sentences, saturation 94% or more, peak flow over 70%. ICS-formoterol is an alternative to a SABA here and eases the handover to the right discharge treatment.'}
          </Verdict>
          <ol className="space-y-1.5">
            {plan.map((p, i) => (
              <li key={p.what} className="flex gap-2 rounded-xl border p-2 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
                <span className="min-w-0"><span className="font-medium">{p.what}.</span> <span className="text-muted-foreground">{p.why}</span></span>
              </li>
            ))}
          </ol>
          {v.age < 18 && <p className="text-xs text-muted-foreground">Under 18, score it with PRAM rather than reading single signs: 0 to 3 mild, 4 to 7 moderate, 8 to 12 severe.</p>}
          <Next onClick={q.next} />
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 4a. biologic match ───────────── */
const SEV0: Severe = { age: 42, kg: 78, eos: 320, feno: 38, ige: 120, sensitized: false, polyps: false, eczema: false, ocs: false, attacks: 2 };
function BiologicMatch() {
  const [p, setP] = useState<Severe>(SEV0);
  const set = (q: Partial<Severe>) => setP((v) => ({ ...v, ...q }));
  const list = useMemo(() => matchBiologics(p), [p]);
  const t2 = useMemo(() => typeTwo(p), [p]);
  const fit = list.filter((b) => b.fits);
  const q = useQuiz<string>();
  const [round2, setRound] = useState(false);
  const hidden = round2 && !q.guess;
  const load = (seed: number) => { const g = severePt(seed); setP({ age: g.age, kg: g.kg, eos: g.eos, feno: g.feno, ige: g.ige, sensitized: g.sensitized, polyps: g.polyps, eczema: g.eczema, ocs: g.ocs, attacks: g.attacks }); setRound(true); };
  return (
    <Frame id="biologic-match" title="Who qualifies for which biologic" sub="Label ranges and the GINA 2026 guide. Check local payer criteria first: this shows what the labels and the guide allow, with the predictors of a good response." src={['ab-ginasevere', 'ab-xolair', 'ab-nucala', 'ab-fasenra', 'ab-dupixent', 'ab-tezspire', 'ab-exdensur']}>
      <Presets items={[
        { l: 'Adult, eosinophilic', v: SEV0 },
        { l: 'Allergic since childhood', v: { ...SEV0, age: 24, kg: 62, eos: 180, feno: 22, ige: 340, sensitized: true, eczema: true } },
        { l: 'Type 2 low', v: { ...SEV0, eos: 90, feno: 12, ige: 40, sensitized: false, attacks: 2 } },
        { l: 'Child of 9', v: { ...SEV0, age: 9, kg: 34, eos: 480, feno: 40, ige: 260, sensitized: true, eczema: true } },
        { l: 'On maintenance steroids', v: { ...SEV0, eos: 110, feno: 16, ocs: true, polyps: true } },
      ]} onPick={setP} label="Patient:" />
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="Age, years" value={p.age} min={4} max={85} step={1} unit=" years" onChange={(v) => set({ age: v })} />
        <Slider label="Weight, kg" value={p.kg} min={15} max={160} step={1} unit=" kg" onChange={(v) => set({ kg: v })} />
        <Slider label="Blood eosinophils, per microlitre" value={p.eos} min={0} max={2000} step={10} onChange={(v) => set({ eos: v })} hint="Repeat up to 3 times, on the lowest steroid dose" />
        <Slider label="FeNO, ppb" value={p.feno} min={0} max={120} step={1} unit=" ppb" onChange={(v) => set({ feno: v })} />
        <Slider label="Total IgE, IU/mL" value={p.ige} min={0} max={1500} step={10} onChange={(v) => set({ ige: v })} />
        <Slider label="Severe attacks in the past year" value={p.attacks} min={0} max={8} step={1} onChange={(v) => set({ attacks: v })} />
        <Toggle label="Sensitized to a year-round inhaled allergen" on={p.sensitized} onChange={(v) => set({ sensitized: v })} />
        <Toggle label="Nasal polyps" on={p.polyps} onChange={(v) => set({ polyps: v })} />
        <Toggle label="Atopic dermatitis" on={p.eczema} onChange={(v) => set({ eczema: v })} />
        <Toggle label="On maintenance oral steroids" on={p.ocs} onChange={(v) => set({ ocs: v })} />
      </div>
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label="Type 2 markers" value={t2.t2 ? 'present' : 'not on this reading'} tone={t2.t2 ? GREEN : AMBER} />
        <Stat label="Options that fit" value={fit.length} tone={fit.length ? BLUE : RED} />
        <Stat label="Attacks last year" value={p.attacks} tone={p.attacks >= 2 ? AMBER : undefined} />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {!round2 ? <Button variant="soft" onClick={() => load(q.seed)}><Shuffle className="h-4 w-4" /> Clinic round: a generated patient</Button>
          : <><Button variant="ghost" onClick={() => setRound(false)}>Leave the round</Button><Next onClick={() => { load(q.seed + 1); q.next(); }} /></>}
      </div>
      {round2 && <div className="mb-3"><Guess q={q} right={fit[0]?.id ?? 'none'} ask="Which biologic would you start?" options={[...list.map((b) => ({ v: b.id, l: b.name })), { v: 'none', l: 'None of them yet' }]} /></div>}
      <svg viewBox="0 0 360 104" className={cn('mb-3 h-auto w-full', hidden && 'hidden')} role="img" aria-label="Markers against their thresholds">
        <title>{`Eosinophils ${p.eos}, FeNO ${p.feno} ppb and IgE ${p.ige} IU/mL against the thresholds`}</title>
        {([['Eosinophils', p.eos, 2000, [150, 300, 1500], 150], ['FeNO, ppb', p.feno, 120, [20, 25, 50], 110], ['IgE, IU/mL', p.ige, 1500, [30, 700], 1500]] as [string, number, number, number[], number][]).map(([label, val, max, cuts], i) => {
          const y = 18 + i * 32; const sx = (v: number) => 92 + (clamp(v, 0, max) / max) * 256;
          return (
            <g key={label}>
              <text x={88} y={y + 4} textAnchor="end" fontSize={10} className="fill-current text-muted-foreground">{label}</text>
              <rect x={92} y={y - 4} width={256} height={8} rx={4} fill="hsl(var(--muted))" />
              {cuts.map((c) => <g key={c}><line x1={sx(c)} x2={sx(c)} y1={y - 9} y2={y + 9} stroke="hsl(262 60% 55%)" strokeWidth={1.4} /><text x={sx(c)} y={y + 20} textAnchor="middle" fontSize={9} className="fill-current text-muted-foreground">{c}</text></g>)}
              <circle cx={sx(val)} cy={y} r={6} fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth={2} />
            </g>
          );
        })}
      </svg>
      {t2.flags.length > 0 && <div className={cn('mb-3 space-y-2', hidden && 'hidden')} aria-live="polite">{t2.flags.map((f) => <Verdict key={f.text} tone={f.tone} title={f.text} />)}</div>}
      <ul className={cn('space-y-1.5', hidden && 'hidden')} aria-live="polite">
        {list.map((b) => (
          <li key={b.id} className="rounded-xl border p-2 text-sm">
            <div className="flex items-start gap-2">
              <span className={cn('mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full', b.fits ? (b.strength >= 3 ? 'bg-emerald-500' : 'bg-emerald-500/50') : 'bg-muted-foreground/40')} aria-hidden />
              <span className="min-w-0">
                <span className="font-semibold">{b.name}</span> <span className="text-xs uppercase tracking-wide text-muted-foreground">anti-{b.target}, {b.ages}</span>
                <span className="block">{b.why}</span>
                {b.fits && <span className="mt-1 block text-xs text-muted-foreground">{b.dose}. Review the response at 3 to 4 months{b.every === 26 ? ', and judge the first trial over 6 months for this one' : ''}.</span>}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Before any of this: confirm the diagnosis, watch the technique, measure adherence, address exposures, and give it 3 to 6 months on optimized treatment. See <Go id="asthma-severe">severe asthma</Go>.</p>
    </Frame>
  );
}

/* ───────────── 4b. the type 2 map ───────────── */
const BLOCKS: { id: string; name: string; cuts: string[]; say: string }[] = [
  { id: 'none', name: 'Nothing blocked', cuts: [], say: 'Epithelial alarms (TSLP, IL-33, IL-25) wake ILC2 and Th2 cells. IL-5 builds and feeds eosinophils; IL-4 and IL-13 drive IgE, FeNO and mucus.' },
  { id: 'oma', name: 'Omalizumab', cuts: ['ige-mast'], say: 'Free IgE is mopped up before it reaches the mast cell, so the allergen arrives and finds nothing to trigger. Needs proven sensitization, and the dose comes from IgE and weight.' },
  { id: 'mep', name: 'Mepolizumab or depemokimab', cuts: ['il5-eos'], say: 'IL-5 is intercepted, so eosinophils are not recruited or kept alive. Depemokimab is the same block with a 26-week interval.' },
  { id: 'ben', name: 'Benralizumab', cuts: ['il5-eos', 'eos-out'], say: 'The IL-5 receptor on the eosinophil is targeted directly and the cell is depleted, rather than starved.' },
  { id: 'dup', name: 'Dupilumab', cuts: ['il4-ige', 'il13-feno'], say: 'One receptor subunit serves both IL-4 and IL-13, so IgE class switching, FeNO and mucus all fall. Eosinophils can rise transiently in 4 to 13%.' },
  { id: 'tez', name: 'Tezepelumab', cuts: ['tslp-cell', 'il5-eos', 'il4-ige', 'il13-feno'], say: 'Blocking TSLP upstream quiets the whole branch, which is why it works even when eosinophils and FeNO are low.' },
];
function TypeTwoMap() {
  const [id, setId] = useState('none');
  const b = BLOCKS.find((x) => x.id === id) ?? BLOCKS[0];
  const dead = (edge: string) => b.cuts.includes(edge);
  const line = (edge: string) => (dead(edge) ? 'hsl(0 0% 55%)' : 'hsl(262 60% 55%)');
  const faded = (edge: string) => (dead(edge) ? 0.3 : 1);
  return (
    <Frame id="type-two-map" title="The type 2 pathway, and where each drug cuts it" sub="Tap a drug to cut its link and see what goes quiet downstream." src={['ab-ginasevere', 'ab-gina26', 'ab-navigator']}>
      <div className="flex flex-wrap gap-1.5">
        {BLOCKS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => setId(x.id)}>{x.name}</Chip>)}
      </div>
      <svg viewBox="0 0 360 250" className="mt-3 h-auto w-full" role="img" aria-label={`Type 2 pathway with ${b.name}`}>
        <title>{`The type 2 pathway with ${b.name}`}</title>
        <g className="text-muted-foreground" fontSize={10}>
          <rect x={8} y={10} width={344} height={22} rx={4} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.3} />
          <text x={14} y={25} className="fill-current">airway lining: virus, allergen, smoke, pollution</text>
          <g opacity={faded('tslp-cell')}><line x1={90} y1={32} x2={90} y2={64} stroke={line('tslp-cell')} strokeWidth={2} /><text x={96} y={52} className="fill-current">TSLP, IL-33, IL-25</text></g>
          <rect x={30} y={64} width={120} height={26} rx={13} fill="hsl(262 60% 55% / .18)" stroke={line('tslp-cell')} />
          <text x={44} y={81} className="fill-current">ILC2 and Th2 cells</text>
          <g opacity={faded('il5-eos')}><path d="M60 90 v34" stroke={line('il5-eos')} strokeWidth={2} /><text x={8} y={110} className="fill-current">IL-5</text></g>
          <g opacity={faded('il4-ige')}><path d="M120 90 q30 20 40 34" stroke={line('il4-ige')} strokeWidth={2} fill="none" /><text x={124} y={112} className="fill-current">IL-4</text></g>
          <g opacity={faded('il13-feno')}><path d="M146 90 q60 20 94 34" stroke={line('il13-feno')} strokeWidth={2} fill="none" /><text x={214} y={108} className="fill-current">IL-13</text></g>
          <g opacity={faded('eos-out')}>
            <rect x={14} y={124} width={96} height={26} rx={6} fill="hsl(150 60% 45% / .18)" stroke={line('il5-eos')} />
            <text x={22} y={141} className="fill-current">eosinophils</text>
            <path d="M62 150 v26" stroke={line('eos-out')} strokeWidth={2} />
            <text x={14} y={192} className="fill-current">airway damage,</text><text x={14} y={204} className="fill-current">attacks</text>
          </g>
          <g opacity={faded('il4-ige')}>
            <rect x={126} y={124} width={74} height={26} rx={6} fill="hsl(32 70% 50% / .18)" stroke={line('il4-ige')} />
            <text x={140} y={141} className="fill-current">IgE</text>
            <g opacity={faded('ige-mast')}><path d="M162 150 v26" stroke={line('ige-mast')} strokeWidth={2} /><text x={128} y={192} className="fill-current">mast cells,</text><text x={128} y={204} className="fill-current">immediate wheeze</text></g>
          </g>
          <g opacity={faded('il13-feno')}>
            <rect x={240} y={124} width={106} height={26} rx={6} fill="hsl(212 70% 50% / .18)" stroke={line('il13-feno')} />
            <text x={248} y={141} className="fill-current">FeNO, mucus</text>
            <path d="M292 150 v26" stroke={line('il13-feno')} strokeWidth={2} />
            <text x={244} y={192} className="fill-current">plugging, cough</text>
          </g>
          <text x={8} y={232} className="fill-current">Gray means this drug has cut the link above it.</text>
          <text x={8} y={244} className="fill-current">Nothing here blocks the job of the inhaled steroid, which goes on alongside.</text>
        </g>
      </svg>
      <div className="mt-2" aria-live="polite"><Verdict tone="info" title={b.name}>{b.say}</Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">Markers read the pathway from outside: eosinophils 150 or more, FeNO 20 or more, sputum eosinophils 2% or more, or allergen-driven disease. Steroids suppress all of them, which is why they are repeated up to three times.</p>
    </Frame>
  );
}

/* ───────────── 5a. the preschool path ───────────── */
const MOVES: { v: PreMove; l: string }[] = [
  { v: 'intermittent', l: 'Intermittent ICS with colds' }, { v: 'trial', l: '2 to 3 month ICS trial' }, { v: 'maintain', l: 'Daily maintenance ICS' },
];
function PreschoolPath() {
  const q = useQuiz<PreMove>();
  const p = useMemo(() => preschoolPt(q.seed), [q.seed]);
  const right = useMemo(() => preschoolStep(p), [p]);
  const a = useMemo(() => api(p), [p]);
  const stops = useMemo(() => [
    { id: 's1', when: 'Now', what: `${p.episodes} confirmed episodes in a year, ${p.acute} needing acute care`, tone: 'due' as const, note: `Interval symptoms ${p.interval} days a week` },
    { id: 's2', when: '2 to 3 months', what: right.move === 'intermittent' ? 'Review the pattern; no daily controller yet' : 'Judge the ICS trial on episodes and interval symptoms', tone: 'plain' as const, note: right.next },
    { id: 's3', when: '6 months', what: right.move === 'maintain' ? 'If controlled, reduce the dose' : 'If nothing changed, stop and rethink the diagnosis', tone: 'plain' as const },
    { id: 's4', when: '12 months', what: 'Height and weight, technique and adherence, and the plan rewritten', tone: 'plain' as const, note: 'Height at least yearly, ideally every 3 to 6 months at this age' },
    { id: 's5', when: '2 to 3 years', what: 'Many children remit: trial off treatment with a planned review', tone: 'plain' as const, note: 'Say plainly that symptoms may return later' },
  ], [p, right]);
  return (
    <Frame id="preschool-path" title="A wheezy toddler, three years at a time" sub="A generated preschool child. Choose the move, then follow the course GINA 2026 sets out." src={['ab-gina26', 'ab-api', 'ab-mist', 'ab-infant', 'ab-rch']}>
      <p className="mb-2 text-sm text-muted-foreground">{p.name}, {p.age} years old.</p>
      <div className="mb-3 overflow-x-auto"><table className="w-full min-w-0 text-sm"><tbody>
        {([
          ['Clinician-confirmed episodes in a year', `${p.episodes}`, p.episodes >= 4],
          ['Episodes needing acute care', `${p.acute}`, p.acute >= 1],
          ['Symptoms between colds, days a week', `${p.interval}`, p.interval > 2],
          ['Parent with asthma', p.parent ? 'yes' : 'no', false],
          ['Eczema', p.eczema ? 'yes' : 'no', false],
          ['Blood eosinophils, per microlitre', `${p.eos}`, p.eos >= 400],
          ['Sensitized to an inhaled allergen', p.sens ? 'yes' : 'no', false],
        ] as [string, string, boolean][]).map(([k, v, flag]) => (
          <tr key={k} className="border-b last:border-0"><th scope="row" className="py-1 pr-2 text-left font-medium">{k}</th><td className={cn('py-1 tabular-nums', flag && 'font-semibold text-amber-700 dark:text-amber-300')}>{v}</td></tr>
        ))}
      </tbody></table></div>
      <div className="mb-3 grid grid-cols-3 gap-2">
        <Stat label="Major factors" value={`${a.major} of 2`} />
        <Stat label="Minor factors" value={`${a.minor} of 3`} />
        <Stat label="Predictive index" value={a.stringent ? 'stringent positive' : a.loose ? 'loose positive' : 'negative'} tone={a.stringent ? AMBER : undefined} />
      </div>
      <Guess q={q} right={right.move} ask="What does GINA 2026 advise now?" options={MOVES} />
      {q.guess && (
        <div className="mt-3 space-y-2" aria-live="polite">
          <Verdict tone={q.guess === right.move ? 'ok' : 'warn'} title={q.guess === right.move ? 'Right' : `The step is: ${MOVES.find((m) => m.v === right.move)?.l}`}>{right.say}</Verdict>
          <Timeline label="The next three years" stops={stops} />
          <p className="text-sm text-muted-foreground">The index carried {a.odds} the odds of active asthma between 6 and 13. It sorts groups well and single children poorly, so GINA suggests a trial of low-dose ICS even where the markers are absent, and MIST showed an intermittent high-dose course started early in a cold held its own against daily treatment at about a third of the steroid exposure.</p>
          <Next onClick={q.next} children="Next child" />
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 5b. patterns of wheeze ───────────── */
function WheezeCourse() {
  const [pick, setPick] = useState<WheezeId | 'all'>('all');
  const ages = useMemo(() => Array.from({ length: 37 }, (_, i) => i * 0.5), []);
  const series = WHEEZE.map((w) => ({
    name: w.name, hue: w.hue, faint: pick !== 'all' && pick !== w.id,
    pts: ages.map((a) => [a, wheezeAt(w.id, a)] as [number, number]),
  }));
  const one = WHEEZE.find((w) => w.id === pick);
  return (
    <Frame id="wheeze-course" title="Patterns of wheeze, birth to 18" sub="The birth cohort patterns drawn over time. Shares are the Tucson cohort at age 6; the allergy links are from ALSPAC." src={['ab-tucson', 'ab-alspac', 'ab-covar']}>
      <div className="flex flex-wrap gap-1.5">
        <Chip on={pick === 'all'} onClick={() => setPick('all')}>All patterns</Chip>
        {WHEEZE.map((w) => <Chip key={w.id} on={pick === w.id} onClick={() => setPick(w.id)}>{w.name}</Chip>)}
      </div>
      <div className="mt-3">
        <Trend h={210} x={[0, 18]} y={[0, 100]} xTicks={[0, 3, 6, 9, 12, 15, 18]} xLabel="Age, years" yLabel="Share of this group wheezing, %" title="Wheezing patterns from birth to 18 years"
          marks={[{ t: 3, label: 'age 3', hue: 215 }, { t: 6, label: 'age 6', hue: 215 }]} series={series} />
        <Key items={WHEEZE.map((w) => ({ label: w.name, hue: w.hue }))} />
      </div>
      <div className="mt-3">
        <Crowd n={100} title="100 children at age 6 in the Tucson cohort" groups={[
          { count: 51.5, label: 'never wheezed', hue: 210 },
          { count: 19.9, label: 'wheezed before 3, not at 6', hue: 95 },
          { count: 15, label: 'started after 3', hue: 35 },
          { count: 13.7, label: 'wheezed throughout', hue: 350 },
        ]} />
      </div>
      <div className="mt-3" aria-live="polite">
        <Verdict tone="info" title={one ? one.name : 'Four patterns, one clinic visit'}>
          {one ? `${one.atopy} About ${one.share} of every 100 children in the cohort followed this pattern.`
            : 'At the first visit these patterns look identical. What separates them later is the age at onset: wheeze starting at about 18 months or after 42 months carries the allergy, while early wheeze that stops by 3 was about airway size and household smoke.'}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Followed into adolescence, asthma remitted in 6%, was periodic in 39% and persistent in 55%, and 4 years of controller treatment did not change which group a child fell into.</p>
    </Frame>
  );
}

/* ───────────── 5c. growth on ICS ───────────── */
function GrowthIcs() {
  const [years, setYears] = useState(5);
  const [start, setStart] = useState(110);
  const [rate, setRate] = useState(6);
  const [sex, setSex] = useState<'boy' | 'girl'>('boy');
  const on = useMemo(() => icsHeight(years, start, rate, true), [years, start, rate]);
  const off = useMemo(() => icsHeight(years, start, rate, false), [years, start, rate]);
  const gap = heightGap(years, start, rate);
  const age0 = 5;
  return (
    <Frame id="growth-ics" title="What inhaled steroids cost in centimetres" sub="Drawn on the WHO height reference (US practice uses the CDC charts from age 2). The ICS effect is the measured one: 0.48 cm in the first year, little after." src={['ab-zhang', 'ab-camp', 'ab-gina26']}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="Years of treatment" value={years} min={1} max={10} step={1} unit=" years" onChange={setYears} />
        <Slider label="Height at the start, cm" value={start} min={85} max={150} step={1} unit=" cm" onChange={setStart} hint={`From age ${age0}`} />
        <Slider label="Usual growth, cm a year" value={rate} min={4} max={8} step={0.5} unit=" cm" onChange={setRate} />
        <div><Segmented label="Reference curves" value={sex} options={[{ v: 'boy', l: 'Boys' }, { v: 'girl', l: 'Girls' }]} onChange={setSex} /></div>
      </div>
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label="Height on ICS, cm" value={on[on.length - 1][1]} />
        <Stat label="Height without, cm" value={off[off.length - 1][1]} />
        <Stat label="Difference, cm" value={gap} tone={gap > 1 ? AMBER : GREEN} />
      </div>
      <GrowthChart measure="height" sex={sex} from={age0} to={age0 + years} title={`Height over ${years} years on and off inhaled steroid, against the WHO reference`}
        pts={on.map((p) => [age0 + p[0], p[1]] as [number, number])}
        extra={[{ name: 'without ICS', pts: off.map((p) => [age0 + p[0], p[1]] as [number, number]), hue: 150 }]} />
      <Key items={[{ label: 'on inhaled steroid', hue: 246 }, { label: 'without it', hue: 150 }]} />
      <p className="mt-1 text-xs text-muted-foreground">The two lines all but overlap at this scale, which is the size of the effect.</p>
      <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone="info" title={`About ${gap} cm over ${years} years, almost all of it in the first`}>
          Across 25 trials and 8,471 children, growth velocity fell by 0.48 cm (0.30 to 0.65) in the first year and showed no significant difference in the second (-0.19, -0.48 to 0.11). In CAMP, budesonide 400 mcg a day for a mean 4.3 years left adult height 1.2 cm lower (0.5 to 1.9), not progressive and not cumulative. GINA puts it at about 0.7% of adult height.
        </Verdict>
        <p className="text-sm text-muted-foreground">Set beside that: attacks, emergency visits, missed school and the oral steroid courses that come with uncontrolled asthma, whose harms begin at about four lifetime courses. Measure height at least once a year, every 3 to 6 months in preschoolers, and say the number out loud to parents before they find it online. See <Go id="growth-watch">watching growth</Go>.</p>
      </div>
    </Frame>
  );
}

/* MARKER: next tools go above this line */
export const TOOLS_AB: Record<string, () => ReactElement> = {
  'inhaler-school': () => <InhalerSchool />,
  'device-picker': () => <DevicePicker />,
  'airway-deposit': () => <AirwayDeposit />,
  'trigger-year': () => <TriggerYear />,
  'room-by-room': () => <RoomByRoom />,
  'exercise-plan': () => <ExercisePlan />,
  'plan-maker': () => <PlanMaker />,
  'attack-size': () => <AttackSize />,
  'biologic-match': () => <BiologicMatch />,
  'type-two-map': () => <TypeTwoMap />,
  'preschool-path': () => <PreschoolPath />,
  'wheeze-course': () => <WheezeCourse />,
  'growth-ics': () => <GrowthIcs />,
};
