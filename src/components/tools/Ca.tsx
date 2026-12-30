/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Trend, Key } from '@/components/care/Trend';
import { Crowd } from '@/components/care/Crowd';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  MMRC, MOVE, PNEU, REG, YPTS, Z5, bodePts, bodeSurvival, breathing, crossAge, crosses, fev1At, firstDrug, followPatient, gli, goldPatient, groupOf, healthy, highRisk, highSym, icsBalance, lifeLine, loops, lungModel, mmrcCase, nextMove, planNotes, readSpiro, round, rrTriple, share25, slopeMl, spiroPatient, twoYears, whyRisk,
  type Add, type Agree, type Base, type GoldPt, type Life, type Move, type Plan, type Rule, type Sex,
} from '@/lib/clinical/ca';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}{tone === 'right' ? ' ✓' : tone === 'wrong' ? ' ✗' : ''}</button>;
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
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ───────────── 1a. spirometry, two rules ───────────── */
const AGREE: Record<Agree, string> = { both: 'Low by both rules', fixed: 'Low by 0.70 only', lln: 'Low by the limit only', none: 'Not low' };
function LoopPair({ sex, age, cm, fvc, ratio }: { sex: Sex; age: number; cm: number; fvc: number; ratio: number }) {
  const [view, setView] = useState<'fv' | 'vt'>('fv');
  const pf = gli('FVC', sex, age, cm), pr = gli('RATIO', sex, age, cm);
  const me = useMemo(() => loops(fvc, ratio), [fvc, ratio]); const ref = useMemo(() => loops(pf, pr), [pf, pr]);
  const vmax = Math.ceil(Math.max(fvc, pf) + 0.3); const fmax = Math.ceil(Math.max(...ref.fv.map((p) => p[1]), ...me.fv.map((p) => p[1])) / 2) * 2 + 1;
  return (
    <div className="min-w-0">
      <Segmented value={view} options={[{ v: 'fv', l: 'Flow and volume' }, { v: 'vt', l: 'Volume and time' }]} onChange={setView} />
      {view === 'fv' ? (
        <Plot h={230} x={[0, vmax]} y={[0, fmax]} xLabel="Liters breathed out" yLabel="Flow, L per second" xTicks={[0, 1, 2, 3, 4, 5, 6, 7]} yTicks={[0, 2, 4, 6, 8, 10, 12, 14]} title="Flow against volume while breathing out">
          {(sx, sy) => <g fill="none" strokeWidth={2.2} strokeLinejoin="round"><path d={pathOf(ref.fv, sx, sy)} stroke="currentColor" strokeOpacity={0.45} strokeDasharray="5 4" /><path d={`${pathOf(me.fv, sx, sy)}L${sx(0)},${sy(0)}Z`} fill={BLUE} fillOpacity={0.12} stroke="none" /><path d={pathOf(me.fv, sx, sy)} stroke={BLUE} /></g>}
        </Plot>
      ) : (
        <Plot h={230} x={[0, 10]} y={[0, vmax]} xLabel="Seconds" yLabel="Liters breathed out" xTicks={[0, 1, 2, 4, 6, 8, 10]} yTicks={[0, 1, 2, 3, 4, 5, 6, 7]} title="Volume against time while breathing out">
          {(sx, sy) => <g fill="none" strokeWidth={2.2}><path d={pathOf(ref.vt, sx, sy)} stroke="currentColor" strokeOpacity={0.45} strokeDasharray="5 4" /><path d={pathOf(me.vt, sx, sy)} stroke={BLUE} /><line x1={sx(1)} x2={sx(1)} y1={sy(0)} y2={sy(fvc * ratio)} stroke={RED} strokeDasharray="3 3" /><circle cx={sx(1)} cy={sy(fvc * ratio)} r={4} fill={RED} /><text x={sx(1) + 8} y={sy(fvc * ratio) + 12} fontSize={11} fill="currentColor">FEV1 {(fvc * ratio).toFixed(2)} L</text></g>}
        </Plot>
      )}
      <Key items={[{ label: 'this person', hue: 212 }, { label: 'average for age, sex and height (dashed gray)', hue: 220, dash: true }]} />
    </div>
  );
}
function RuleMap({ sex, cm, age, ratio, hide }: { sex: Sex; cm: number; age: number; ratio: number; hide?: boolean }) {
  const ages = useMemo(() => Array.from({ length: 36 }, (_, i) => 20 + i * 2), []); const lln = ages.map((a) => [a, gli('RATIO', sex, a, cm, Z5)] as [number, number]); const mid = ages.map((a) => [a, gli('RATIO', sex, a, cm)] as [number, number]);
  const x0 = crossAge(sex, cm); const young = lln.filter((p) => p[0] <= x0), old = lln.filter((p) => p[0] >= x0);
  return (
    <Plot h={230} x={[20, 90]} y={[0.3, 0.95]} xLabel="Age, years" yLabel="FEV1/FVC" xTicks={[20, 30, 40, 50, 60, 70, 80, 90]} yTicks={[0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]} title="The fixed cut of 0.70 and the lower limit of normal by age">
      {(sx, sy) => (
        <g>
          <path d={`${pathOf([...young, [x0, 0.7]], sx, sy)}L${sx(20)},${sy(0.7)}Z`} fill="hsl(38 92% 50% / .3)" />
          <path d={`${pathOf([[x0, 0.7], ...old], sx, sy)}L${sx(90)},${sy(0.7)}Z`} fill="hsl(285 60% 55% / .28)" />
          <path d={pathOf(mid, sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeDasharray="5 4" />
          <path d={pathOf(lln, sx, sy)} fill="none" stroke={GREEN} strokeWidth={2.2} />
          <line x1={sx(20)} x2={sx(90)} y1={sy(0.7)} y2={sy(0.7)} stroke={RED} strokeWidth={2} />
          <g fontSize={10} fill="currentColor"><text x={sx(89)} y={sy(0.7) - 5} textAnchor="end">0.70</text><text x={sx(89)} y={sy(lln[lln.length - 1][1]) + 14} textAnchor="end">lower limit</text><text x={sx(24)} y={sy(0.62)} >missed by 0.70</text><line x1={sx(27)} x2={sx(24)} y1={sy(0.635)} y2={sy(0.715)} stroke="currentColor" strokeOpacity={0.5} /><text x={sx(58)} y={sy(0.55)} textAnchor="middle">overcalled by 0.70</text><line x1={sx(64)} x2={sx(74)} y1={sy(0.565)} y2={sy(0.67)} stroke="currentColor" strokeOpacity={0.5} /></g>
          {!hide && <circle cx={sx(age)} cy={sy(Math.max(0.3, ratio))} r={6} fill={BLUE} stroke="hsl(var(--background))" strokeWidth={2} />}
        </g>
      )}
    </Plot>
  );
}
const SP = [
  { l: 'Man, 83, no symptoms', v: { sex: 'M' as Sex, age: 83, cm: 175, ratio: 0.67, pct: 96, sym: false } },
  { l: 'Woman, 27, born early', v: { sex: 'F' as Sex, age: 27, cm: 165, ratio: 0.73, pct: 78, sym: true } },
  { l: 'Man, 62, smoker', v: { sex: 'M' as Sex, age: 62, cm: 175, ratio: 0.48, pct: 45, sym: true } },
  { l: 'Woman, 58, ratio kept', v: { sex: 'F' as Sex, age: 58, cm: 162, ratio: 0.77, pct: 68, sym: true } },
];
function SpiroLab() {
  const [mode, setMode] = useState<'set' | 'guess'>('set'); const [s, setS] = useState(SP[2].v); const q = useQuiz<Agree>(3);
  const p = useMemo(() => spiroPatient(q.seed), [q.seed]);
  const cur = mode === 'set' ? s : { ...p, sym: !p.say.startsWith('no complaint') || p.packs >= 10 }; const top = Math.floor(Math.min(120, (138 * cur.ratio) / gli('RATIO', cur.sex, cur.age, cur.cm))); const pct = Math.min(cur.pct, mode === 'set' ? top : 200);
  const r = readSpiro(cur.sex, cur.age, cur.cm, cur.ratio, pct); const set = (v: Partial<typeof s>) => setS((o) => ({ ...o, ...v })); const show = mode === 'set' || !!q.guess;
  const text = r.fixed
    ? r.low ? (cur.sym ? `COPD if the story fits and the test was done after a bronchodilator. GOLD grade ${r.grade} (FEV1 ${pct}%).` : `Obstruction, grade ${r.grade}, without symptoms or exposure. Look again at the story and other causes.`)
      : `Under 0.70, but above the limit of ${r.lln.toFixed(2)} for this age. ${cur.sym ? 'With symptoms GOLD calls it COPD, ERS/ATS does not: repeat the test and look for other causes.' : 'Without symptoms this is most likely normal aging.'}`
    : r.low ? `Over 0.70, but under the limit of ${r.lln.toFixed(2)} for this age. GOLD 2027 files this as pre-COPD. In a young adult think of small lungs from birth, asthma and alpha-1.`
      : r.prism ? `No obstruction, but FEV1 is ${pct}%: PRISm. Measure lung volumes, look at weight and the heart, repeat in a year.` : 'No obstruction by either rule. If symptoms go on, look elsewhere: heart, blood count, fitness, CT.';
  return (
    <Frame id="copd-spiro" title="One test, two rules" sub="Limits and averages from the GLI Global tables. The curve shapes are drawn from the numbers, not recorded." src={['ca-gli', 'ca-ersats', 'ca-gold23', 'ca-gold27']}>
      <Segmented value={mode} options={[{ v: 'set', l: 'Set the numbers' }, { v: 'guess', l: 'Read a new patient' }]} onChange={setMode} />
      <div className="mt-3">
        {mode === 'set' ? <Presets items={SP} onPick={setS} /> : <p className="mb-3 text-sm"><b>{p.sex === 'M' ? 'Man' : 'Woman'}, {p.age}</b>, {p.cm} cm, {p.packs} pack-years, {p.say}. After a bronchodilator: ratio <b>{p.ratio.toFixed(2)}</b>, FEV1 <b>{r.fev1.toFixed(2)} L ({p.pct}%)</b>.</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <LoopPair sex={cur.sex} age={cur.age} cm={cur.cm} fvc={r.fvc} ratio={cur.ratio} />
        <div className="min-w-0 md:pt-9"><RuleMap sex={cur.sex} cm={cur.cm} age={cur.age} ratio={cur.ratio} hide={!show} />{!show && <p className="text-xs text-muted-foreground">Find the point yourself, then answer.</p>}</div>
      </div>
      {mode === 'set' ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Slider label="Age" unit=" years" value={s.age} min={20} max={90} onChange={(v) => set({ age: v })} />
          <Slider label="Height" unit=" cm" value={s.cm} min={145} max={200} onChange={(v) => set({ cm: v })} />
          <Slider label="FEV1/FVC after bronchodilator" value={s.ratio} min={0.3} max={0.9} step={0.01} onChange={(v) => set({ ratio: v })} accent={BLUE} />
          <Slider label="FEV1, % of predicted" unit="%" value={pct} min={15} max={Math.max(16, top)} onChange={(v) => set({ pct: v })} />
          <Segmented label="Sex" value={s.sex} options={[{ v: 'F', l: 'Female' }, { v: 'M', l: 'Male' }]} onChange={(v) => set({ sex: v })} />
          <Toggle label="Symptoms or exposure" on={s.sym} onChange={(v) => set({ sym: v })} hint="Cough, phlegm, breathlessness, smoke, dust, preterm birth" />
        </div>
      ) : (
        <div className="mt-3"><Guess q={q} ask="How do the two rules read this ratio?" right={r.agree} options={(Object.keys(AGREE) as Agree[]).map((k) => ({ v: k, l: AGREE[k] }))} /></div>
      )}
      {show && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="FEV1" value={`${r.fev1.toFixed(2)} L`} /><Stat label="FVC" value={`${r.fvc.toFixed(2)} L`} /><Stat label="Limit for this age" value={r.lln.toFixed(2)} /><Stat label="GOLD grade" value={r.fixed ? r.grade : 'none'} tone={r.fixed ? AMBER : undefined} /></div>
          <Verdict tone={r.agree === 'both' ? 'stop' : r.agree === 'none' && !r.prism ? 'ok' : 'warn'} title={AGREE[r.agree]}>{text}{r.repeat && r.fixed ? ' A first ratio between 0.60 and 0.80 needs a second test on another day.' : ''}</Verdict>
        </div>
      )}
      {mode === 'guess' && <div className="mt-3"><Next onClick={q.next} /></div>}
    </Frame>
  );
}

/* ───────────── 1b. a lifetime of FEV1 ───────────── */
const LIVES: { l: string; v: Life }[] = [
  { l: 'Smokes from 18, quits at 45', v: { sex: 'M', z: 0, start: 18, stop: 45, harm: 40 } },
  { l: 'Quits at 65', v: { sex: 'M', z: 0, start: 18, stop: 65, harm: 40 } },
  { l: 'Born very preterm, never smokes', v: { sex: 'F', z: -0.8, start: 18, stop: 18, harm: 40 } },
  { l: 'Low start and smoking', v: { sex: 'F', z: -1.8, start: 16, stop: 50, harm: 31 } },
];
function Decline() {
  const [l, setL] = useState<Life>(LIVES[0].v); const c = useClock({ rate: 8, max: 80, start: false }); const [manual, setManual] = useState(60);
  const age = c.running || c.t > 0 ? Math.round(5 + c.t) : manual; const smokes = l.stop > l.start; const set = (v: Partial<Life>) => setL((o) => ({ ...o, ...v }));
  const all = healthy(l.sex, 25); const pc = (x: Life, upto = 85) => lifeLine(x).filter((p) => p[0] <= upto).map(([a, v]) => [a, (100 * v) / all] as [number, number]);
  const never: Life = { ...l, stop: l.start }, on: Life = { ...l, stop: 90 }; const cross = crosses(l, 30), crossOn = crosses(on, 30);
  const f = fev1At(l, age); const lossA = Math.max(25, Math.min(80, age)); const loss = slopeMl(l, lossA, lossA + 5);
  return (
    <Frame id="lung-decline" title="A lifetime of breath" sub="After Fletcher and Peto. A teaching model: healthy aging from GLI Global, extra loss and the gain after quitting from the Lung Health Study." src={['ca-fletcher', 'ca-lhs', 'ca-lange', 'ca-preterm', 'ca-gli']}>
      <Presets items={LIVES} onPick={(v) => { setL(v); c.reset(); }} label="Life:" />
      <Trend h={250} x={[5, 85]} y={[0, 115]} xLabel="Age, years" yLabel="FEV1, % of healthy at 25" title="FEV1 over a lifetime" now={age} xTicks={[5, 15, 25, 35, 45, 55, 65, 75, 85]} yTicks={[0, 25, 50, 75, 100]}
        band={{ lo: 0, hi: 0.01 }} marks={smokes ? [{ t: l.start, label: 'starts', hue: 350 }, ...(l.stop < 85 ? [{ t: l.stop, label: 'quits', hue: 150 }] : [])] : []}
        series={[{ name: 'line', pts: [[25, 30], [85, 30]], hue: 38, dash: true }, { name: 'never', pts: pc(never), hue: 150, faint: smokes }, ...(smokes && l.stop < 85 ? [{ name: 'on', pts: pc(on), hue: 350, faint: true }] : []), { name: 'life', pts: pc(l, Math.max(6, age)), hue: 212 }]} />
      <Key items={[{ label: 'this life', hue: 212 }, { label: 'same start, never smoked', hue: 150 }, { label: 'never quits', hue: 350 }, { label: 'severe breathlessness likely (teaching line, 30%)', hue: 38, dash: true }]} />
      <div className="my-3 flex flex-wrap gap-2">
        <Button variant="soft" onClick={() => { if (c.t >= 80) c.setT(0); c.setRunning(!c.running); }}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Live this life</>}</Button>
        <Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Look at age" unit=" years" value={age} min={6} max={85} onChange={(v) => { c.reset(); setManual(v); }} />
        <Slider label="Lungs at the start (z score)" value={l.z} min={-2.5} max={1} step={0.1} onChange={(v) => set({ z: v })} hint="0 average; about -0.8 after very preterm birth" />
        <Slider label="Starts smoking at" unit=" years" value={l.start} min={12} max={40} onChange={(v) => set({ start: v, stop: Math.max(v, l.stop) })} accent={RED} />
        <Slider label="Quits at" unit=" years" value={Math.max(l.start, l.stop)} min={l.start} max={90} onChange={(v) => set({ stop: v })} hint="Same age as the start = never smoked. 90 = never quits" accent={GREEN} />
        <Slider label="Extra loss while smoking" unit=" mL a year" value={l.harm} min={0} max={90} onChange={(v) => set({ harm: v })} hint="Lung Health Study average 31; the spread between people is wide" />
        <Segmented label="Sex" value={l.sex} options={[{ v: 'F', l: 'Female' }, { v: 'M', l: 'Male' }]} onChange={(v) => set({ sex: v })} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label={`FEV1 at ${age}`} value={`${f.toFixed(1)} L`} /><Stat label="Of healthy at 25" value={`${Math.round(share25(l, age))}%`} tone={share25(l, age) < 30 ? RED : undefined} /><Stat label="Loss, mL a year" value={Math.max(0, Math.round(loss))} tone={loss > 50 ? RED : undefined} /></div>
      <div className="mt-3"><Verdict tone={cross ? (cross < 65 ? 'stop' : 'warn') : 'ok'} title={cross ? `Crosses the line at ${Math.round(cross)}` : 'Stays over the line to 85'}>
        {smokes ? (crossOn && l.stop < 85 ? (cross ? `Without quitting it would be ${Math.round(crossOn)}: quitting at ${l.stop} bought ${Math.max(0, Math.round(cross - crossOn))} years.` : `Without quitting it would be crossed at ${Math.round(crossOn)}. The lost part stays lost, the slope is normal again.`) : 'The slope never turns: quitting at any age would bend it.') : l.z <= -0.7 ? 'No fast loss at all, and still less reserve: the low start does it. Half of adults with COPD came this way.' : 'A normal start and a normal slope leave a wide margin.'}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 1c. recoil and trapping ───────────── */
function LungDrawing({ walls, radius, mucus, vol, out }: { walls: number; radius: number; mucus: number; vol: number; out: boolean }) {
  const cx = 250, cy = 105, R = 58 + Math.min(1, vol / 1.6) * 16; const n = 12; const lost = Math.round(walls * n); const gap = (6 + 20 * (out ? radius : Math.min(1, radius + 0.22))) / 2; const y0 = cy;
  const springs = [70, 100, 130, 160];
  return (
    <svg viewBox="0 0 360 205" className="h-auto w-full" role="img" aria-label="An airway held open by the walls around it, ending in a cluster of air sacs">
      <title>{`Airway ${Math.round(radius * 100)}% open while breathing out`}</title>
      <circle cx={cx} cy={cy} r={R} fill="hsl(200 70% 60% / .14)" stroke={BLUE} strokeWidth={2.5} />
      {Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.26, gone = (i * 5) % n < lost; return gone ? <g key={i}><line x1={cx + Math.cos(a) * R} y1={cy + Math.sin(a) * R} x2={cx + Math.cos(a) * R * 0.84} y2={cy + Math.sin(a) * R * 0.84} stroke={BLUE} strokeWidth={2.5} strokeOpacity={0.5} /></g> : <line key={i} x1={cx + Math.cos(a) * R} y1={cy + Math.sin(a) * R} x2={cx + Math.cos(a) * R * 0.3} y2={cy + Math.sin(a) * R * 0.3} stroke={BLUE} strokeWidth={2.5} />; })}
      {lost < 5 && <circle cx={cx} cy={cy} r={R * 0.3} fill="none" stroke={BLUE} strokeWidth={2} />}
      <path d={`M24,${y0 - 18}H56C70,${y0 - 18} 74,${y0 - gap} 90,${y0 - gap}H150C168,${y0 - gap} 172,${y0 - 13} ${cx - R + 4},${y0 - 13}`} fill="none" stroke="hsl(20 60% 50%)" strokeWidth={4} />
      <path d={`M24,${y0 + 18}H56C70,${y0 + 18} 74,${y0 + gap} 90,${y0 + gap}H150C168,${y0 + gap} 172,${y0 + 13} ${cx - R + 4},${y0 + 13}`} fill="none" stroke="hsl(20 60% 50%)" strokeWidth={4} />
      {mucus > 0.05 && <path d={`M92,${y0 + gap - 2}q14,${-gap * mucus * 1.4} 28,0q12,${-gap * mucus} 26,0z`} fill="hsl(65 60% 50%)" />}
      {springs.map((x, i) => { const cut = i / 4 < walls - 0.05; const top = 34, bot = 176; const z = (a: number, b: number) => { const k = 6; return Array.from({ length: k + 1 }, (_, j) => `${j ? 'L' : 'M'}${x + (j === 0 || j === k ? 0 : j % 2 ? 5 : -5)},${(a + ((b - a) * j) / k).toFixed(1)}`).join(''); }; const e = i === 0 ? 16 : gap; return <g key={x} stroke="currentColor" className="text-muted-foreground" fill="none" strokeWidth={1.6} strokeOpacity={cut ? 0.35 : 0.9} strokeDasharray={cut ? '2 3' : undefined}><path d={cut ? `M${x},${top}V${top + 14}` : z(top, y0 - e - 3)} /><path d={cut ? `M${x},${bot}V${bot - 14}` : z(bot, y0 + e + 3)} /></g>; })}
      <line x1={56} x2={174} y1={34} y2={34} stroke="currentColor" strokeOpacity={0.35} /><line x1={56} x2={174} y1={176} y2={176} stroke="currentColor" strokeOpacity={0.35} />
      <path d={out ? `M62,${y0}H30m7,-5l-7,5l7,5` : `M24,${y0}H56m-7,-5l7,5l-7,5`} fill="none" stroke={out ? AMBER : GREEN} strokeWidth={2.5} />
      <g fontSize={11} fill="currentColor"><text x={115} y={24} textAnchor="middle">walls pull the airway open</text><text x={cx} y={198} textAnchor="middle">air sacs</text><text x={115} y={194} textAnchor="middle">{out ? 'breathing out' : 'breathing in'}</text></g>
    </svg>
  );
}
function EmphysemaLab() {
  const [walls, setWalls] = useState(0.5), [mucus, setMucus] = useState(0.2), [rate, setRate] = useState(16), [purse, setPurse] = useState(false); const c = useClock({ rate: 1, max: 600, start: false });
  const l = { walls, mucus, rate, purse }; const m = lungModel(l); const pts = useMemo(() => breathing({ walls, mucus, rate, purse }, 30), [walls, mucus, rate, purse]); const cyc = 60 / rate; const at = c.t % 30; const vol = pts[Math.min(pts.length - 1, Math.round(at * 10))][1]; const out = at % cyc > cyc * 0.38;
  const ok = lungModel({ walls: 0, mucus: 0, rate, purse: false });
  return (
    <Frame id="emphysema-lab" title="Why the air stays in" sub="A teaching model of one airway and its air sacs. Break the walls, narrow the airway, then make the person hurry." src={['ca-gold23', 'ca-gold27']}>
      <Presets items={[{ l: 'Healthy', v: [0, 0, 14] }, { l: 'Bronchitis', v: [0.1, 0.5, 18] }, { l: 'Emphysema', v: [0.75, 0.1, 18] }, { l: 'Emphysema on the stairs', v: [0.75, 0.2, 30] }]} onPick={(v) => { setWalls(v[0]); setMucus(v[1]); setRate(v[2]); setPurse(false); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><LungDrawing walls={walls} radius={m.radius} mucus={mucus} vol={vol} out={out} /></div>
        <div className="min-w-0"><Trend h={205} x={[0, 30]} y={[0, 3.5]} xLabel="Seconds" yLabel="Liters above the resting level" title="Lung volume breath after breath" now={c.t > 0 ? at : undefined} yTicks={[0, 1, 2, 3]} series={[{ name: 'v', pts, hue: 212 }]} /></div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2"><Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Breathe</>}</Button><Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Air sac walls lost" unit="%" value={Math.round(walls * 100)} min={0} max={80} step={5} onChange={(v) => setWalls(v / 100)} accent={RED} />
        <Slider label="Swelling and mucus" unit="%" value={Math.round(mucus * 100)} min={0} max={60} step={5} onChange={(v) => setMucus(v / 100)} accent={AMBER} />
        <Slider label="Breaths a minute" value={rate} min={8} max={36} onChange={setRate} />
        <Toggle label="Purse the lips" on={purse} onChange={setPurse} hint="Back pressure holds the airway open while breathing out" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Elastic pull" value={`${Math.round(m.recoil * 100)}%`} /><Stat label="Airway open" value={`${Math.round(m.radius * 100)}%`} tone={m.radius < 0.6 ? RED : undefined} /><Stat label="Air trapped" value={`${m.trapped.toFixed(1)} L`} tone={m.trapped > 0.4 ? RED : GREEN} /></div>
      <div className="mt-3" aria-live="polite"><Verdict tone={m.trapped > 0.6 ? 'stop' : m.trapped > 0.15 ? 'warn' : 'ok'} title={m.trapped > 0.6 ? 'Each breath starts before the last one ended' : m.trapped > 0.15 ? 'A little air stays behind' : 'The lung empties in time'}>{`Time to breathe out ${m.te.toFixed(1)} s. The lung needs about ${(m.tau * 3).toFixed(1)} s (a healthy one ${(ok.tau * 3).toFixed(1)} s). `}{m.trapped > 0.15 ? 'Slower breathing, pursed lips and a long-acting bronchodilator all give the same thing: time or width.' : 'Now raise the breaths a minute, as on stairs.'}</Verdict></div>
    </Frame>
  );
}
/* ───────────── 2a. the grid ───────────── */
const RULES: { v: Rule; l: string }[] = [{ v: 'r2011', l: '2011' }, { v: 'r2023', l: '2023' }, { v: 'r2026', l: '2026 and 2027' }];
function GridDrawing({ p, rule, show }: { p: GoldPt; rule: Rule; show: boolean }) {
  const old = rule === 'r2011'; const s = highSym(p), e = highRisk(p, rule); const g = groupOf(p, rule); const L = 92, W = 124, T = 22, H = 74; const x = L + (s ? W * 1.5 : W * 0.5), y = T + (e ? H * 0.5 : H * 1.5);
  const box = (id: string, bx: number, by: number, w: number, hue: number) => <g key={id}><rect x={bx} y={by} width={w} height={H} rx={8} fill={`hsl(${hue} 65% 50% / ${show && g === id ? 0.42 : 0.14})`} stroke={`hsl(${hue} 65% 45%)`} strokeWidth={show && g === id ? 3 : 1} /><text x={bx + 10} y={by + 24} fontSize={20} fontWeight={700} fill="currentColor">{id}</text></g>;
  return (
    <svg viewBox="0 0 360 218" className="h-auto w-full" role="img" aria-label="Group grid: attacks up, symptoms across">
      <title>{`Groups by the ${old ? '2011' : rule === 'r2023' ? '2023' : '2026'} rule`}</title>
      {old ? [box('C', L, T, W - 3, 38), box('D', L + W, T, W - 3, 350)] : box('E', L, T, W * 2 - 3, 350)}
      {box('A', L, T + H + 3, W - 3, 150)}{box('B', L + W, T + H + 3, W - 3, 212)}
      <g fontSize={10} fill="currentColor">
        {(old ? ['2 attacks or', '1 in hospital or', 'FEV1 under 50%'] : rule === 'r2023' ? ['2 attacks or', '1 in hospital'] : ['1 attack', 'or more']).map((t, i) => <text key={t} x={L - 6} y={T + 30 + i * 13} textAnchor="end">{t}</text>)}
        {(rule === 'r2026' ? ['no attack'] : ['0 to 1 attack,', 'none in hospital']).map((t, i) => <text key={t} x={L - 6} y={T + H + 38 + i * 13} textAnchor="end">{t}</text>)}
        <text x={L + W / 2} y={T + H * 2 + 18} textAnchor="middle">mMRC 0 to 1</text><text x={L + W / 2} y={T + H * 2 + 31} textAnchor="middle">and CAT under 10</text>
        <text x={L + W * 1.5} y={T + H * 2 + 18} textAnchor="middle">mMRC 2 or more</text><text x={L + W * 1.5} y={T + H * 2 + 31} textAnchor="middle">or CAT 10 or more</text>
        <text x={L} y={14}>Post-bronchodilator ratio under 0.70</text>
      </g>
      {show && <g transform={`translate(${x},${y + 6})`} fill={BLUE}><circle cx={0} cy={-13} r={7} /><rect x={-9} y={-4} width={18} height={24} rx={8} /></g>}
    </svg>
  );
}
function GoldGrid() {
  const [rule, setRule] = useState<Rule>('r2026'); const q = useQuiz<string>(4); const p = useMemo(() => goldPatient(q.seed), [q.seed]); const g = groupOf(p, rule); const d = firstDrug(p, rule); const show = !!q.guess;
  const moved = RULES.map((r) => `${r.l}: ${groupOf(p, r.v)}`).join(', ');
  return (
    <Frame id="gold-grid" title="Place the patient" sub="New patients without end. Answer by the current rule, then switch the year and watch the same person move." src={['ca-gold26umn', 'ca-g2011', 'ca-g2023', 'ca-gold27epo', 'ca-gold23']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <p className="text-sm"><b>{p.name}</b>, {p.line}. COPD confirmed twice.{p.asthma && ' Asthma since childhood.'}</p>
          <div className="grid grid-cols-3 gap-2"><Stat label="mMRC" value={p.mmrc} /><Stat label="CAT, 0 to 40" value={p.cat} /><Stat label="FEV1" value={`${p.fev1}%`} /><Stat label="Prednisone or antibiotic courses, 12 months" value={p.mod} /><Stat label="Hospital stays, 12 months" value={p.hosp} /><Stat label="Eosinophils" value={p.eos} /></div>
          <Guess q={q} ask="Which group today?" right={groupOf(p, 'r2026')} options={['A', 'B', 'E'].map((v) => ({ v, l: `Group ${v}` }))} />
        </div>
        <div className="min-w-0"><Segmented label="Rule of the year" value={rule} options={RULES} onChange={setRule} /><div className="mt-2"><GridDrawing p={p} rule={rule} show={show} /></div></div>
      </div>
      {show && (
        <div className="mt-3 space-y-2">
          <Verdict tone={g === 'A' ? 'ok' : g === 'B' ? 'info' : 'warn'} title={`Group ${g} by the ${RULES.find((r) => r.v === rule)?.l} rule`}>{`${highSym(p) ? 'High' : 'Low'} symptoms (mMRC ${p.mmrc}, CAT ${p.cat}); ${whyRisk(p, rule)}. `}{new Set(RULES.map((r) => groupOf(p, r.v))).size > 1 ? `The letter depends on the year: ${moved}.` : 'All three rules agree here.'}</Verdict>
          <Verdict tone="info" title={`First inhaler: ${d.drug}`}>{d.why} Next: <Go id="copd-drugs">drugs</Go>, <Go id="quit-smoking">quitting</Go>, <Go id="copd-support">rehabilitation</Go>.</Verdict>
        </div>
      )}
      <div className="mt-3"><Next onClick={q.next} /></div>
    </Frame>
  );
}

/* ───────────── 2b. how far before the breath stops them ───────────── */
const SPOT: { x: number; y: number }[] = [{ x: 334, y: 50 }, { x: 258, y: 103 }, { x: 188, y: 126 }, { x: 118, y: 126 }, { x: 46, y: 126 }];
function Walk({ at, onPick, reveal, guess }: { at: number | null; onPick: (g: number) => void; reveal: boolean; guess: number | null }) {
  return (
    <svg viewBox="0 0 360 190" className="h-auto w-full" role="img" aria-label="A walk from the bedroom to a steep climb">
      <title>Where does breath stop this person?</title>
      <path d="M0,136H214C234,136 240,112 262,112H284L292,112V100H302V88H312V76H322V64H360V190H0Z" fill="hsl(110 35% 45% / .28)" stroke="hsl(110 35% 38%)" strokeWidth={2} />
      <path d="M20,136V84L46,62L72,84V136Z" fill="hsl(30 60% 55% / .35)" stroke="hsl(30 50% 45%)" strokeWidth={2} /><rect x={56} y={108} width={11} height={28} fill="hsl(30 50% 40% / .6)" />
      <g stroke="hsl(212 50% 50%)" strokeWidth={2.5} fill="none"><path d="M134,136V112M128,112h14v-9h-14z" /></g>
      {[150, 168].map((x) => <g key={x} fill="hsl(280 35% 55% / .8)"><circle cx={x + 52} cy={101} r={5} /><rect x={x + 46} y={107} width={12} height={18} rx={5} /></g>)}
      <g fontSize={10} fill="currentColor"><text x={46} y={152} textAnchor="middle">home</text><text x={128} y={152} textAnchor="middle">100 meters</text><text x={204} y={152} textAnchor="middle">with friends</text><text x={262} y={152} textAnchor="middle">slight hill</text><text x={326} y={152} textAnchor="middle">hard climb</text></g>
      {SPOT.map((_, g) => { const right = reveal && at === g, mine = guess === g; return (
        <g key={g} role="button" tabIndex={0} aria-label={`Grade ${g}: ${MMRC[g].say}`} onClick={() => onPick(g)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(g); } }} style={{ cursor: reveal ? 'default' : 'pointer' }}>
          <circle cx={[326, 262, 204, 128, 46][g]} cy={172} r={13} fill={right ? GREEN : reveal && mine ? RED : 'hsl(var(--background))'} stroke={right ? GREEN : reveal && mine ? RED : 'currentColor'} strokeWidth={1.5} />
          <text x={[326, 262, 204, 128, 46][g]} y={176.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={right || (reveal && mine) ? 'hsl(0 0% 100%)' : 'currentColor'}>{g}</text>
        </g>); })}
      {reveal && at !== null && <g transform={`translate(${SPOT[at].x},${SPOT[at].y})`} fill={BLUE}><circle cx={0} cy={-26} r={6.5} /><rect x={-7} y={-18} width={14} height={at === 0 ? 30 : 26} rx={6} /></g>}
    </svg>
  );
}
function BreathlessScale() {
  const q = useQuiz<string>(2); const c = useMemo(() => mmrcCase(q.seed), [q.seed]); const [read, setRead] = useState(2); const done = !!q.guess;
  const g = done ? c.g : read;
  return (
    <Frame id="breathless-scale" title="How far before breath stops them?" sub="Read the story and tap the grade on the path. Grades in our own words." src={['ca-mmrc', 'ca-gold26rev']}>
      <p className="mb-2 rounded-xl bg-muted/60 p-3 text-sm"><b>{c.who}, {c.age}</b>, {c.story}.</p>
      <Walk at={c.g} reveal={done} guess={q.guess ? Number(q.guess) : null} onPick={(v) => q.answer(String(v), String(c.g))} />
      <div className="mt-2"><Guess q={q} ask="mMRC grade?" right={String(c.g)} options={MMRC.map((m) => ({ v: String(m.g), l: `${m.g}: ${m.say}` }))} /></div>
      {done ? <div className="mt-3 space-y-3"><Verdict tone={c.g >= 2 ? 'warn' : 'ok'} title={`Grade ${c.g}: ${MMRC[c.g].say.toLowerCase()}`}>{MMRC[c.g].body} {c.g >= 2 ? 'Grade 2 or more counts as high symptoms: group B, or E if there was an attack.' : 'Low symptoms by this scale. Check the CAT too: 10 or more would still make it group B.'}</Verdict><Next onClick={q.next} /></div>
        : <div className="mt-3"><Slider label="Read the grades" value={g} min={0} max={4} onChange={setRead} hint={MMRC[read].body} /></div>}
    </Frame>
  );
}

/* ───────────── 2c. BODE ───────────── */
function Gauge({ v }: { v: number }) {
  const a = (k: number) => Math.PI * (1 - k / 10); const P = (k: number, r: number) => `${(180 + Math.cos(a(k)) * r).toFixed(1)},${(140 - Math.sin(a(k)) * r).toFixed(1)}`;
  const seg: [number, number, number][] = [[0, 2.5, 150], [2.5, 4.5, 75], [4.5, 6.5, 35], [6.5, 10, 350]];
  return (
    <svg viewBox="0 0 360 172" className="h-auto w-full" role="img" aria-label={`BODE index ${v} of 10`}>
      <title>{`BODE index ${v} of 10`}</title>
      {seg.map(([f, t, h]) => <path key={h} d={`M${P(f, 112)}A112,112 0 0 1 ${P(t, 112)}L${P(t, 84)}A84,84 0 0 0 ${P(f, 84)}Z`} fill={`hsl(${h} 65% 48%)`} fillOpacity={0.8} />)}
      <g fontSize={11} fill="currentColor" textAnchor="middle">{[0, 2, 4, 6, 8, 10].map((k) => { const [x, y] = P(k, 124).split(',').map(Number); return <text key={k} x={x} y={y + 3}>{k}</text>; })}</g>
      <path d={`M180,140L${P(v, 78)}`} stroke="currentColor" strokeWidth={4} strokeLinecap="round" /><circle cx={180} cy={140} r={7} fill="currentColor" />
      <text x={180} y={167} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor">{v} of 10</text>
    </svg>
  );
}
function Bode() {
  const [b, setB] = useState({ bmi: 24, fev1: 45, mmrc: 2, walk: 280 }); const set = (v: Partial<typeof b>) => setB((o) => ({ ...o, ...v })); const p = bodePts(b); const s = bodeSurvival(p.total);
  const parts = [{ k: 'B', n: p.bmi, m: 1 }, { k: 'O', n: p.fev1, m: 3 }, { k: 'D', n: p.mmrc, m: 3 }, { k: 'E', n: p.walk, m: 3 }];
  return (
    <Frame id="bode" title="BODE: four numbers, one outlook" sub="Survival at 4 years from a calculator page; the index itself was tested in 625 people." src={['ca-bode', 'ca-bodecalc', 'ca-ishlt']}>
      <Presets items={[{ l: 'Early', v: { bmi: 27, fev1: 70, mmrc: 1, walk: 460 } }, { l: 'Middle', v: { bmi: 24, fev1: 45, mmrc: 2, walk: 280 } }, { l: 'Late', v: { bmi: 19, fev1: 28, mmrc: 4, walk: 130 } }]} onPick={setB} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><Gauge v={p.total} /><div className="mt-1 grid grid-cols-4 gap-1.5">{parts.map((x) => <div key={x.k} className="rounded-lg bg-muted/60 p-1.5 text-center text-xs"><b className="text-base">{x.k}</b><div>{x.n} of {x.m}</div></div>)}</div></div>
        <div className="min-w-0 space-y-3">
          <Slider label="BMI" value={b.bmi} min={14} max={40} step={0.5} onChange={(v) => set({ bmi: v })} hint="21 or less: 1 point" />
          <Slider label="Obstruction: FEV1, % of predicted" unit="%" value={b.fev1} min={12} max={100} onChange={(v) => set({ fev1: v })} hint="65 or more: 0; 50 to 64: 1; 36 to 49: 2; 35 or less: 3" />
          <Slider label="Dyspnea: mMRC" value={b.mmrc} min={0} max={4} onChange={(v) => set({ mmrc: v })} hint={MMRC[b.mmrc].body} />
          <Slider label="Exercise: 6-minute walk" unit=" m" value={b.walk} min={50} max={600} step={10} onChange={(v) => set({ walk: v })} hint="350 or more: 0; 250 to 349: 1; 150 to 249: 2; under 150: 3" />
        </div>
      </div>
      <div className="mt-3"><Crowd title={`${s} of 100 people alive after 4 years`} groups={[{ count: s, label: 'alive after 4 years', hue: 160 }, { count: 100 - s, label: 'died', hue: 350 }]} /></div>
      <div className="mt-3"><Verdict tone={p.total >= 7 ? 'stop' : p.total >= 5 ? 'warn' : 'info'} title={p.total >= 7 ? 'Very high risk' : p.total >= 5 ? 'Time to plan ahead' : 'Work on the parts that move'}>{p.total >= 5 ? <>Ask what matters to this person, and ask a transplant center early (referral from 5, listing from 7). See <Go id="serious-illness">serious illness</Go>. </> : null}The walk and the breathlessness can improve with <Go id="copd-support">rehabilitation</Go>, weight with food and training. FEV1 hardly moves.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 3a. two years of visits ───────────── */
const BASES: { v: Base; l: string }[] = [{ v: 'none', l: 'Rescue only' }, { v: 'lama', l: 'LAMA' }, { v: 'dual', l: 'LABA + LAMA' }, { v: 'triple', l: 'Triple' }];
const ADDS: { v: Add; l: string }[] = [{ v: 'ensi', l: 'Ensifentrine' }, { v: 'roflu', l: 'Roflumilast' }, { v: 'azi', l: 'Azithromycin' }, { v: 'dupi', l: 'Dupilumab' }, { v: 'mepo', l: 'Mepolizumab' }];
function CopdYear() {
  const [who, setWho] = useState(2); const p = YPTS[who]; const [seed, setSeed] = useState(1); const start = (i: number): Plan => ({ base: 'none', adds: [], smokes: YPTS[i].smokes, rehab: false, taught: false });
  const [plan, setPlan] = useState<Plan>(() => start(2)); const [done, setDone] = useState<Plan[]>([]); const res = useMemo(() => twoYears(p, done, seed), [p, done, seed]);
  const reset = (i: number, s = seed) => { setWho(i); setSeed(s); setDone([]); setPlan(start(i)); }; const set = (v: Partial<Plan>) => setPlan((o) => ({ ...o, ...v })); const over = done.length >= 8;
  const cat: [number, number][] = [[0, p.cat], ...res.map((r) => [r.q * 3, r.cat] as [number, number])]; const att = res.reduce((a, r) => a + r.attack, 0), pn = res.reduce((a, r) => a + r.pneu, 0); const notes = planNotes(p, plan); const last = res[res.length - 1];
  return (
    <Frame id="copd-year" title="Two years, eight visits" sub="Choose a plan, move three months, see the answer. A teaching model: triple, azithromycin and the antibodies use trial results; the other sizes are for teaching. Luck plays a part, as in life." src={['ca-impact', 'ca-impact-eos', 'ca-azi', 'ca-boreas', 'ca-matinee', 'ca-gold23']}>
      <Presets items={YPTS.map((x, i) => ({ l: x.name, v: i }))} onPick={(i) => reset(i)} label="Patient:" />
      <p className="mb-3 text-sm text-muted-foreground">{p.who} mMRC {p.mmrc}, CAT {p.cat}, FEV1 {p.fev1}%, eosinophils {p.eos}{p.cb ? ', phlegm every day' : ''}{p.hearing ? ', hearing loss' : ''}{p.smokes ? ', smokes now' : ''}.</p>
      <Trend h={200} x={[0, 24]} y={[0, 40]} xLabel="Months" yLabel="CAT, 0 to 40 (lower is better)" title="CAT score over two years" xTicks={[0, 3, 6, 9, 12, 15, 18, 21, 24]} yTicks={[0, 10, 20, 30, 40]} band={{ lo: 0, hi: 10, label: 'low burden' }} now={done.length * 3} series={[{ name: 'cat', pts: cat, hue: 212, dots: true }]} />
      <div className="my-2 grid grid-cols-8 gap-1" aria-label="What happened in each quarter">{Array.from({ length: 8 }, (_, i) => { const r = res[i]; return <div key={i} className={cn('rounded-md border p-1 text-center text-xs', !r && 'opacity-40')}><div className="text-muted-foreground">{(i + 1) * 3}</div><div className="font-bold" style={{ color: r?.attack || r?.pneu ? RED : r ? GREEN : undefined }}>{!r ? '·' : `${r.attack ? 'A' : ''}${r.pneu ? 'P' : ''}` || '✓'}</div></div>; })}</div>
      <p className="text-xs text-muted-foreground">A attack, P pneumonia, ✓ quiet quarter.</p>
      <div className="mt-3 space-y-3">
        <Segmented label="Daily inhaler" value={plan.base} options={BASES} onChange={(v) => set({ base: v })} />
        <div><div className="mb-1 text-sm font-medium">Add-on</div><div className="flex flex-wrap gap-1.5">{ADDS.map((a) => <Chip key={a.v} on={plan.adds.includes(a.v)} onClick={() => set({ adds: plan.adds.includes(a.v) ? plan.adds.filter((x) => x !== a.v) : [...plan.adds, a.v] })}>{a.l}</Chip>)}</div></div>
        <div className="grid gap-2 sm:grid-cols-3"><Toggle label="Technique watched" on={plan.taught} onChange={(v) => set({ taught: v })} /><Toggle label="Rehabilitation" on={plan.rehab} onChange={(v) => set({ rehab: v })} />{p.smokes && <Toggle label="Quit smoking" on={!plan.smokes} onChange={(v) => set({ smokes: !v })} />}</div>
        <div className="space-y-1.5" aria-live="polite">{notes.map((n) => <Verdict key={n.text} tone={n.tone} title={n.text} />)}</div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Attacks so far" value={att} tone={att ? RED : undefined} /><Stat label="Pneumonias" value={pn} tone={pn ? RED : undefined} /><Stat label="Expected attacks a year" value={last ? last.rate.toFixed(1) : p.rate.toFixed(1)} /></div>
      {over && <div className="mt-3"><Verdict tone={att <= 1 && pn === 0 ? 'ok' : 'warn'} title={`Two years: ${att} attack${att === 1 ? '' : 's'}, ${pn} pneumonia${pn === 1 ? '' : 's'}`}>{`Untreated, about ${round(p.rate * 2, 1)} attacks were expected. Run it again with another plan and the same luck, or draw new luck.`}</Verdict></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={over} onClick={() => setDone((d) => (d.length >= 8 ? d : [...d, plan]))}>Next 3 months</Button>
        <Button variant="outline" disabled={!done.length} onClick={() => setDone((d) => d.slice(0, -1))}>Back</Button>
        <Button variant="outline" onClick={() => reset(who)}><RotateCcw className="h-4 w-4" /> Same luck</Button>
        <Button variant="outline" onClick={() => reset(who, seed + 1)}><Shuffle className="h-4 w-4" /> New luck</Button>
      </div>
    </Frame>
  );
}

/* ───────────── 3b. gain and harm of the inhaled steroid ───────────── */
function EosIcs() {
  const [eos, setEos] = useState(240), [base, setBase] = useState(1.2), [tr, setTr] = useState<'0' | '1' | '2'>('0'); const t = Number(tr); const b = icsBalance(eos, base, t);
  const curve = useMemo(() => Array.from({ length: 61 }, (_, i) => [i * 10, icsBalance(i * 10, base, t).saved] as [number, number]), [base, t]); const top = Math.max(200, Math.ceil(icsBalance(600, base, t).saved / 200) * 200);
  const low = eos < 100; const few = base < 0.6; const trial = PNEU[t];
  return (
    <Frame id="eos-ics" title="What the steroid buys, what it costs" sub="1,000 people for one year, triple against LABA + LAMA. Rate ratios from IMPACT at both ends, a straight line on the log scale between them." src={['ca-impact-eos', 'ca-impact-pn', 'ca-torch', 'ca-breztri']}>
      <Presets items={[{ l: 'Two attacks, 420 cells', v: [420, 2] }, { l: 'One attack, 160 cells', v: [160, 1] }, { l: 'No attack, 60 cells', v: [60, 0.3] }]} onPick={(v) => { setEos(v[0]); setBase(v[1]); }} />
      <Plot h={240} x={[0, 600]} y={[0, top]} xLabel="Blood eosinophils per microliter" yLabel="Events per 1,000 a year" xTicks={[0, 100, 200, 300, 400, 500, 600]} yTicks={[0, 0.25, 0.5, 0.75, 1].map((k) => k * top)} title="Attacks prevented and pneumonias caused by eosinophil count">
        {(sx, sy) => (
          <g>
            {[[0, 100, 350], [100, 300, 38], [300, 600, 150]].map(([a, z, h]) => <rect key={h} x={sx(a)} width={sx(z) - sx(a)} y={sy(top)} height={sy(0) - sy(top)} fill={`hsl(${h} 70% 50% / .1)`} />)}
            <path d={`${pathOf(curve, sx, sy)}L${sx(600)},${sy(0)}L${sx(0)},${sy(0)}Z`} fill="hsl(150 60% 42% / .22)" /><path d={pathOf(curve, sx, sy)} fill="none" stroke={GREEN} strokeWidth={2.5} />
            <line x1={sx(0)} x2={sx(600)} y1={sy(b.pneu)} y2={sy(b.pneu)} stroke={RED} strokeWidth={2.5} strokeDasharray="6 4" />
            <line x1={sx(eos)} x2={sx(eos)} y1={sy(0)} y2={sy(b.saved)} stroke="currentColor" strokeWidth={1.5} /><circle cx={sx(eos)} cy={sy(b.saved)} r={6} fill={BLUE} stroke="hsl(var(--background))" strokeWidth={2} />
            <g fontSize={10} fill="currentColor"><text x={sx(50)} y={sy(top) + 12} textAnchor="middle">little</text><text x={sx(200)} y={sy(top) + 12} textAnchor="middle">may help</text><text x={sx(450)} y={sy(top) + 12} textAnchor="middle">likely to help</text></g>
          </g>
        )}
      </Plot>
      <Key items={[{ label: 'attacks prevented', hue: 150 }, { label: 'extra pneumonias', hue: 350, dash: true }]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Eosinophils" value={eos} min={0} max={600} step={10} onChange={setEos} hint="Mean of 2 to 3 counts, taken when well" />
        <Slider label="Attacks a year on LABA + LAMA" value={base} min={0.1} max={3} step={0.1} onChange={setBase} hint="1.21 in IMPACT, where everyone had a recent attack" />
      </div>
      <div className="mt-3"><Segmented label="Pneumonia numbers from" value={tr} options={PNEU.map((x, i) => ({ v: String(i) as '0' | '1' | '2', l: x.l }))} onChange={setTr} /><p className="mt-1 text-xs text-muted-foreground">{trial.l}: {trial.off} without and {trial.on} with the steroid per 1,000 ({trial.note}).</p></div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Rate ratio" value={rrTriple(eos).toFixed(2)} /><Stat label="Attacks prevented" value={Math.round(b.saved)} tone={GREEN} /><Stat label="Extra pneumonias" value={b.pneu} tone={RED} /></div>
      <div className="mt-3"><Verdict tone={low || few ? 'stop' : eos >= 300 ? 'ok' : 'warn'} title={few ? 'Few attacks: little to prevent' : low ? 'Under 100: the gain may be nothing' : `${round(b.net, 1)} attacks prevented for each extra pneumonia`}>{few ? 'An inhaled steroid is for attacks. Without them only the harm is left.' : low ? 'IMPACT found a ratio of 0.88 here, with an interval of 0.74 to 1.04: no effect is possible. Azithromycin or roflumilast fit better.' : 'An attack treated at home and a pneumonia are not equal harms. Age 55 or more, FEV1 under 50%, a recent attack and BMI under 25 raise the pneumonia line for this person.'}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 3c. the next drug ───────────── */
const NODES: { id: Move; x: number; y: number; l: string[] }[] = [
  { id: 'two', x: 116, y: 74, l: ['LABA +', 'LAMA'] }, { id: 'three', x: 206, y: 74, l: ['triple'] }, { id: 'bio', x: 306, y: 30, l: ['biologic', 'eos 300+'] }, { id: 'azi', x: 306, y: 82, l: ['azithromycin', 'not smoking'] }, { id: 'roflu', x: 306, y: 134, l: ['roflumilast', 'FEV1 under 50'] }, { id: 'check', x: 116, y: 166, l: ['technique,', 'other causes'] }, { id: 'stopics', x: 206, y: 134, l: ['steroid', 'out'] },
];
function PathMap({ from, to }: { from: string; to: Move | null }) {
  const at = from === 'one' ? { x: 32, y: 74 } : from === 'three' ? { x: 206, y: 74 } : from === 'labaics' ? { x: 32, y: 134 } : { x: 116, y: 74 }; const edges = 'M62,74H84M148,74H174M238,66L262,40M238,76L262,80M238,84L262,124M148,86C196,108 220,112 262,92M116,96V144M206,96V112M62,134C80,134 84,110 96,96';
  const goal = NODES.find((n) => n.id === to);
  const node = (x: number, y: number, l: string[], w: number, on: boolean, here: boolean) => <g key={l.join()}><rect x={x - w / 2} y={y - 20} width={w} height={40} rx={9} fill={on ? 'hsl(150 60% 42% / .35)' : here ? 'hsl(212 75% 52% / .3)' : 'hsl(var(--muted))'} stroke={on ? GREEN : here ? BLUE : 'currentColor'} strokeOpacity={on || here ? 1 : 0.35} strokeWidth={on || here ? 2.5 : 1} />{l.map((t, i) => <text key={t} x={x} y={y + 3.5 + (i - (l.length - 1) / 2) * 12} textAnchor="middle" fontSize={10} fill="currentColor">{t}</text>)}</g>;
  return (
    <svg viewBox="0 0 360 196" className="h-auto w-full" role="img" aria-label="Map of steps after the first inhaler">
      <title>{goal ? `Next step: ${MOVE[goal.id]}` : 'Map of steps'}</title>
      <path d={edges} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.6} />
      {node(32, 74, ['one'], 58, false, from === 'one')}{node(32, 134, ['LABA +', 'ICS'], 58, false, from === 'labaics')}
      {NODES.map((n) => node(n.x, n.y, n.l, n.x > 300 ? 90 : n.id === 'check' ? 76 : 64, to === n.id, (from === 'two' && n.id === 'two') || (from === 'three' && n.id === 'three')))}
      <circle cx={at.x} cy={at.y - 26} r={5} fill={BLUE} />
    </svg>
  );
}
function FollowUp() {
  const q = useQuiz<Move>(1); const p = useMemo(() => followPatient(q.seed), [q.seed]); const n = nextMove(p); const done = !!q.guess;
  const facts: [string, string][] = [['Takes now', REG[p.reg]], ['Main problem', p.pneu ? 'two pneumonias this year, no attack' : p.prob === 'breath' ? 'breathless, no attack' : 'two attacks this year'], ['Eosinophils', String(p.eos)], ['FEV1', `${p.fev1}%`], ['Phlegm most days', p.cb ? 'yes' : 'no'], ['Smokes now', p.smokes ? 'yes' : 'no'], ['Hearing and ECG', p.hearing ? 'hearing loss' : 'normal']];
  return (
    <Frame id="follow-up-path" title="What next?" sub="The first inhaler is not enough, or too much. Technique was checked and is good. New patients without end." src={['ca-gold23', 'ca-gold27epo', 'ca-gold26rev']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><p className="mb-2 text-sm font-semibold">{p.who}</p><dl className="divide-y rounded-xl border text-sm">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-3 px-3 py-1.5"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl></div>
        <div className="min-w-0"><PathMap from={p.reg} to={done ? n.move : null} /><p className="text-xs text-muted-foreground">Blue: where this person stands. Green: the next step, after your answer. ICS: inhaled steroid.</p></div>
      </div>
      <div className="mt-3"><Guess q={q} ask="Your next step?" right={n.move} options={(['two', 'three', 'check', 'azi', 'roflu', 'bio', 'stopics'] as Move[]).map((m) => ({ v: m, l: MOVE[m] }))} /></div>
      {done && <div className="mt-3 space-y-3"><Verdict tone={q.guess === n.move ? 'ok' : 'warn'} title={MOVE[n.move]}>{n.why}</Verdict><Next onClick={q.next} /></div>}
    </Frame>
  );
}

export const TOOLS_CA: Record<string, () => ReactElement> = {
  'copd-spiro': () => <SpiroLab />,
  'lung-decline': () => <Decline />,
  'emphysema-lab': () => <EmphysemaLab />,
  'gold-grid': () => <GoldGrid />,
  'breathless-scale': () => <BreathlessScale />,
  'bode': () => <Bode />,
  'copd-year': () => <CopdYear />,
  'eos-ics': () => <EosIcs />,
  'follow-up-path': () => <FollowUp />,
};
