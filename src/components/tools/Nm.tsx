/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Droplets, Pause, Play, Plus, RotateCcw, Shuffle, Timer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict, type Tone } from '@/components/ui/Controls';
import { Trend } from '@/components/care/Trend';
import { YearRing } from '@/components/care/YearRing';
import { Crowd } from '@/components/care/Crowd';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BENEFITS, GOALS, LABS, MEDS, MON, OXI, PANELS, REGS, SURROGATES, alive, anyFalse, balance, bloodGas, chanceRange, changeCase, clamp, dayAt, dayName, egfrPoints, expectSecond, fewest, fit, hiddenLow, homeLog, labOf, levelAt, medianLeft, needed, oxiSd, plan, posOf, rcv, recheckCase, regress, runningMean, sem, slopeSe, steadyShare, timing, worth, yearsToSee,
  type Call, type Flaw, type Lab, type Log, type Oxi, type Result, type Sex, type Tone3, type Worth,
} from '@/lib/clinical/nm';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(262 60% 58%)';
const MUTED = 'fill-current text-muted-foreground';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
const Small = ({ children }: { children: ReactNode }) => <p className="mt-2 text-xs text-muted-foreground">{children}</p>;
function Chip({ on, onClick, children, disabled, tone, label }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong'; label?: string }) {
  return <button type="button" aria-pressed={on} aria-label={label} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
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
const fx = (v: number, d: number) => v.toFixed(d);

/* ───────────── 1a. real change or chance ───────────── */
/** Bell of results that chance alone would give around the old value, with the two limits. */
function ChanceBell({ lab, old, now, open }: { lab: Lab; old: number; now: number | null; open: boolean }) {
  const [a, b] = chanceRange(lab, old); const log = !!lab.ratio; const f = (v: number) => (log ? Math.log(Math.max(0.01, v)) : v);
  const sdUp = (f(b) - f(old)) / 1.96, sdDn = (f(old) - f(a)) / 1.96; const pts = [f(old) - 3.4 * sdDn, f(old) + 3.4 * sdUp, ...(now === null ? [] : [f(now)])];
  const lo = Math.min(...pts) - 0.05 * sdUp, hi = Math.max(...pts) + 0.05 * sdUp; const X = (v: number) => 14 + ((f(v) - lo) / Math.max(1e-9, hi - lo)) * 332;
  const inv = (u: number) => (log ? Math.exp(u) : u); const Y = (u: number) => { const s = u < f(old) ? sdDn : sdUp; return 112 - 78 * Math.exp(-(((u - f(old)) / s) ** 2) / 2); };
  const curve = (u0: number, u1: number) => Array.from({ length: 41 }, (_, i) => { const u = u0 + ((u1 - u0) * i) / 40; return `L${X(inv(u)).toFixed(1)},${Y(u).toFixed(1)}`; }).join('');
  const area = (u0: number, u1: number) => `M${X(inv(u0)).toFixed(1)},112${curve(u0, u1)}L${X(inv(u1)).toFixed(1)},112Z`;
  const out = now !== null && (now < a || now > b); const nx = now === null ? 0 : X(now); const txt = (v: number) => (lab.d ? fx(v, lab.d) : String(Math.round(v)));
  return (
    <svg viewBox="0 0 360 160" className="h-auto w-full" role="img" aria-label={`Old result ${txt(old)}${now === null ? '' : `, new result ${txt(now)}`}`}>
      <title>{`Results that chance alone gives around ${txt(old)}`}</title>
      {open && <><path d={area(lo, hi)} fill={AMBER} fillOpacity={0.28} /><path d={area(f(a), f(b))} fill={BLUE} fillOpacity={0.35} /></>}
      <line x1={10} x2={350} y1={112} y2={112} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={X(old)} x2={X(old)} y1={open ? 34 : 60} y2={112} stroke="currentColor" strokeDasharray="3 3" />
      <text x={clamp(X(old), 40, 320)} y={open ? 28 : 54} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">old {txt(old)}</text>
      {open && [a, b].map((v, i) => <g key={i}><line x1={X(v)} x2={X(v)} y1={96} y2={118} stroke={BLUE} strokeWidth={2} /><text x={clamp(X(v), 20, 340)} y={130} fontSize={10.5} textAnchor="middle" fill="currentColor">{txt(v)}</text></g>)}
      {now !== null && <g><circle cx={nx} cy={112} r={7} fill={open ? (out ? RED : GREEN) : VIOLET} stroke="hsl(var(--card))" strokeWidth={2} /><text x={clamp(nx, 34, 326)} y={150} fontSize={12} fontWeight={700} textAnchor="middle" fill="currentColor">new {txt(now)}</text></g>}
    </svg>
  );
}
const CALLS: { v: Call; l: string }[] = [{ v: 'noise', l: 'Chance explains it' }, { v: 'real', l: 'A real change' }, { v: 'repeat', l: 'Not comparable: repeat it first' }];
function ChangeOrChance() {
  const q = useQuiz<Call>(1); const c = useMemo(() => changeCase(q.seed), [q.seed]); const [mode, setMode] = useState<'play' | 'table'>('play');
  const [id, setId] = useState('cr'); const lab = labOf(id); const [old, setOld] = useState(1.2); const o = clamp(old, lab.lo, lab.hi); const [a, b] = chanceRange(lab, o); const p = lab.ratio ? 0 : rcv(lab.cva, lab.cvi);
  const [x, y] = chanceRange(c.lab, c.old); const t = (v: number, l: Lab) => `${fx(v, l.d)}${l.unit}`;
  return (
    <Frame id="change-or-chance" title="Real change or chance?" sub="Two results, one question. The blue bell holds the results that 95 of 100 unchanged people would give the second time." src={['nm-westgard', 'nm-creat', 'nm-hb', 'nm-lipid', 'nm-acr']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'play', l: 'Judge a pair' }, { v: 'table', l: 'Eight tests' }]} />
      {mode === 'play' ? (
        <div className="mt-3 space-y-3">
          <p className="text-sm"><b>{c.who}.</b> {c.lab.name}, {c.days} days apart. {c.note}</p>
          <div className="grid grid-cols-2 gap-2"><Stat label="Before" value={t(c.old, c.lab)} /><Stat label="Now" value={t(c.now, c.lab)} tone={VIOLET} /></div>
          <ChanceBell lab={c.lab} old={c.old} now={c.now} open={!!q.guess} />
          <Guess q={q} options={CALLS} right={c.call} ask="What do you say?" />
          {q.guess && <Verdict tone={q.guess === c.call ? 'ok' : 'stop'} title={CALLS.find((k) => k.v === c.call)?.l ?? ''}>
            <p>Chance alone reaches from {t(x, c.lab)} to {t(y, c.lab)}. {c.call === 'noise' ? 'The new value is inside: change nothing for this number. Look again at the usual date.' : c.call === 'real' ? 'The new value is outside: something changed. Ask what (medicine, doses missed, illness, diet), confirm once if a treatment hangs on it, then act.' : `The value is outside, but the two samples were not taken alike. ${c.trap} Repeat under the old conditions before you treat a number.`}</p>
            <p className="mt-1">{c.lab.why}</p>
          </Verdict>}
          <Next onClick={q.next}>Next pair</Next>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <svg viewBox="0 0 360 216" className="h-auto w-full" role="img" aria-label="Chance limits of eight tests">
            <title>How far a second result can move by chance, in percent</title>
            {LABS.map((l, i) => { const w = l.ratio ? 278 : rcv(l.cva, l.cvi); const X = (v: number) => 128 + (Math.min(100, v) / 100) * 190; const yy = 18 + i * 23; return <g key={l.id} opacity={l.id === id ? 1 : 0.6}><text x={122} y={yy + 9} fontSize={11} textAnchor="end" fontWeight={l.id === id ? 700 : 400} fill="currentColor">{l.name}</text><rect x={128} y={yy} width={X(w) - 128} height={12} rx={3} fill={l.id === id ? VIOLET : BLUE} />{l.ratio && <path d={`M${X(100) - 12},${yy - 2} l5,16 M${X(100) - 7},${yy - 2} l5,16`} stroke="hsl(var(--card))" strokeWidth={2.5} />}<text x={X(w) + 4} y={yy + 10} fontSize={11} fill="currentColor">{l.ratio ? '+278%' : `${Math.round(w)}%`}</text></g>; })}
            <text x={128} y={212} fontSize={10} className={MUTED}>change that chance alone still explains</text>
          </svg>
          <div className="flex flex-wrap gap-1.5">{LABS.map((l) => <Chip key={l.id} on={l.id === id} onClick={() => { setId(l.id); setOld(l.mid); }}>{l.name}</Chip>)}</div>
          <Slider label={`Old ${lab.name}`} value={Number(fx(o, lab.d))} min={lab.lo} max={lab.hi} step={lab.d === 2 ? 0.01 : lab.d === 1 ? 0.1 : 1} unit={lab.unit} onChange={setOld} />
          <ChanceBell lab={lab} old={o} now={null} open />
          <Verdict tone="info" title={`From ${t(o, lab)}, chance reaches ${t(a, lab)} to ${t(b, lab)}`}>
            {lab.ratio ? 'Measured in 826 people with type 2 diabetes: a repeat fell between 0.26 and 3.78 times the first. So the limits are ratios, not plus or minus.' : <>2.77 x root({lab.cva}² + {lab.cvi}²) = {fx(p, 1)}%. The first number is the machine ({lab.cva}%), the second is the body ({lab.cvi}%).</>} {lab.why}
          </Verdict>
          <Small>Body noise is from healthy adults; illness makes it wider, and children have few data of their own. Where no machine noise was given, half the body noise is used, the usual quality goal. Hemoglobin uses the published limit.</Small>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 1b. regression to the mean ───────────── */
function Regress() {
  const [id, setId] = useState('sbp'); const t = REGS.find((r) => r.id === id) ?? REGS[0]; const [k, setK] = useState(1); const [drug, setDrug] = useState(false); const [seed, setSeed] = useState(1); const [shown, setShown] = useState(false);
  const r = useMemo(() => regress(t, seed, k, drug), [t, seed, k, drug]); const ctl = useMemo(() => regress(t, seed, k, false), [t, seed, k]);
  const Y = (v: number) => 190 - ((clamp(v, t.lo, t.hi) - t.lo) / (t.hi - t.lo)) * 164; const jit = (i: number) => ((i * 37) % 60) - 30;
  const free = r.m1 - ctl.m2, all = r.m1 - r.m2;
  return (
    <Frame id="regress" title="Pick the worst, do nothing, watch them improve" sub="1,000 simulated people are measured. The 100 highest are called back. The spreads are teaching values." src={['nm-barnett', 'nm-morton']}>
      <Segmented value={id} onChange={(v) => { setId(v); setShown(false); }} options={REGS.map((x) => ({ v: x.id, l: x.name }))} />
      <svg viewBox="0 0 360 222" className="mt-3 h-auto w-full" role="img" aria-label={`First mean ${fx(r.m1, 1)}, second mean ${shown ? fx(r.m2, 1) : 'not yet measured'}`}>
        <title>{`${t.name}: 100 people picked for a high first reading`}</title>
        {[0, 0.25, 0.5, 0.75, 1].map((u) => { const v = t.lo + u * (t.hi - t.lo); return <g key={u}><line x1={34} x2={352} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={0.13} /><text x={30} y={Y(v) + 3} fontSize={10} textAnchor="end" className={MUTED}>{Math.round(v)}</text></g>; })}
        <line x1={34} x2={352} y1={Y(t.mean)} y2={Y(t.mean)} stroke={GREEN} strokeWidth={1.5} strokeDasharray="5 4" /><text x={37} y={Y(t.mean) + 13} fontSize={10} className={MUTED}>average of all 1,000</text>
        {shown && r.first.map((v, i) => <line key={`l${i}`} x1={110 + jit(i)} y1={Y(v)} x2={250 + jit(i)} y2={Y(r.second[i])} stroke="currentColor" strokeOpacity={0.07} />)}
        {r.first.map((v, i) => <circle key={`a${i}`} cx={110 + jit(i)} cy={Y(v)} r={2.4} fill={RED} fillOpacity={0.6} />)}
        {shown && r.second.map((v, i) => <circle key={`b${i}`} cx={250 + jit(i)} cy={Y(v)} r={2.4} fill={BLUE} fillOpacity={0.6} />)}
        <line x1={74} x2={146} y1={Y(r.m1)} y2={Y(r.m1)} stroke="currentColor" strokeWidth={3} />{shown && <line x1={214} x2={286} y1={Y(r.m2)} y2={Y(r.m2)} stroke="currentColor" strokeWidth={3} />}
        <text x={110} y={206} fontSize={11} textAnchor="middle" fill="currentColor">picked on this reading</text><text x={250} y={206} fontSize={11} textAnchor="middle" fill="currentColor">{shown ? (drug ? 'weeks later, on the drug' : 'weeks later, no treatment') : 'not yet measured'}</text>
        <text x={34} y={12} fontSize={10} className={MUTED}>{t.unit}</text>
      </svg>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Toggle label={`Give a real drug (true effect ${t.drug} ${t.unit})`} on={drug} onChange={setDrug} />
        <Segmented label="Pick people on" value={String(k)} onChange={(v) => setK(Number(v))} options={[{ v: '1', l: '1 reading' }, { v: '3', l: 'mean of 3' }, { v: '10', l: 'mean of 10' }]} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => setShown(true)} disabled={shown}>Measure them again</Button><Button variant="outline" onClick={() => { setSeed((s) => s + 1); setShown(false); }}><Shuffle className="h-4 w-4" /> New 1,000 people</Button></div>
      {shown && <div className="mt-3 space-y-3">
        <div className="grid grid-cols-3 gap-2"><Stat label="First mean" value={fx(r.m1, 1)} /><Stat label="Second mean" value={fx(r.m2, 1)} /><Stat label="Fell by" value={fx(all, 1)} tone={GREEN} /></div>
        <svg viewBox="0 0 360 44" className="h-auto w-full" role="img" aria-label="Share of the fall that is not the drug"><title>What the fall is made of</title>
          {(() => { const w = Math.max(1e-6, Math.max(0, free) + Math.max(0, all - free)); const f = (Math.max(0, free) / w) * 340; return <><rect x={10} y={6} width={f} height={16} fill={AMBER} /><rect x={10 + f} y={6} width={340 - f} height={16} fill={BLUE} /></>; })()}
          <text x={10} y={38} fontSize={11} fill="currentColor">no treatment needed: {fx(free, 1)}</text><text x={350} y={38} fontSize={11} textAnchor="end" fill="currentColor">{drug ? `drug: ${fx(all - free, 1)}` : 'drug: none given'}</text>
        </svg>
        <Verdict tone={drug ? 'info' : 'warn'} title={drug ? `Only ${fx(all - free, 1)} of the ${fx(all, 1)} is the drug` : `They fell by ${fx(all, 1)} ${t.unit} and nobody did anything`}>
          People land in the top 100 partly because they are high and partly because it was a bad day. The bad day does not come back. Expected second mean without treatment: {fx(expectSecond(t.mean, r.m1, t.between, t.within / Math.sqrt(k)), 1)}. {k > 1 ? 'Averaging before you pick people shrinks the free fall.' : 'Pick on the mean of 3 readings and see it shrink.'} Only a comparison group shows what a drug adds.
        </Verdict>
      </div>}
    </Frame>
  );
}

/* ───────────── 1c. slope ───────────── */
function SlopeLab() {
  const [slope, setSlope] = useState(-3); const [cv, setCv] = useState(5); const [per, setPer] = useState('1'); const [n, setN] = useState(3); const [seed, setSeed] = useState(4); const [truth, setTruth] = useState(false);
  const py = Number(per); const max = 8 * py + 1; const m = clamp(n, 1, max); const sd = (62 * cv) / 100; const pts = useMemo(() => egfrPoints(seed, max, py, slope, sd), [seed, max, py, slope, sd]).slice(0, m);
  const f = fit(pts); const yrs = (m - 1) / py; const se = m > 2 ? slopeSe(py, yrs, sd) : 0; const lo = f.slope - 1.96 * se, hi = f.slope + 1.96 * se; const mx = yrs / 2, my = f.at0 + f.slope * mx;
  const see = m > 2 && (hi < 0 || lo > 0); const at = (s: number, x: number) => my + s * (x - mx); const end = 8; const Y = (v: number) => 176 - (clamp(v, 15, 80) - 15) * (158 / 65), X = (x: number) => 36 + (x / end) * 314;
  const need = (p: number) => { const v = yearsToSee(slope, p, sd); return v ? `${v} y` : 'over 15 y'; };
  return (
    <Frame id="slope-lab" title="How long until a fall is a fall?" sub="Add eGFR points and watch the fan of possible slopes close. Simulated person starting at 62." src={['nm-kdigo', 'nm-creat', 'nm-slope']}>
      <svg viewBox="0 0 360 212" className="h-auto w-full" role="img" aria-label={`${m} points over ${fx(yrs, 1)} years`}>
        <title>{`eGFR points with the band of slopes that fit them`}</title>
        {[20, 30, 45, 60, 75].map((v) => <g key={v}><line x1={36} x2={350} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={0.14} /><text x={32} y={Y(v) + 3} fontSize={10} textAnchor="end" className={MUTED}>{v}</text></g>)}
        {[0, 2, 4, 6, 8].map((v) => <text key={v} x={X(v)} y={190} fontSize={10} textAnchor="middle" className={MUTED}>{v}</text>)}<text x={193} y={206} fontSize={10} textAnchor="middle" className={MUTED}>Years</text><text x={36} y={10} fontSize={10} className={MUTED}>eGFR</text>
        {m > 2 && <path d={`M${X(0)},${Y(at(lo, 0))}L${X(mx)},${Y(my)}L${X(0)},${Y(at(hi, 0))}ZM${X(end)},${Y(at(lo, end))}L${X(mx)},${Y(my)}L${X(end)},${Y(at(hi, end))}Z`} fill={see ? RED : AMBER} fillOpacity={0.24} />}
        {m > 1 && <line x1={X(0)} y1={Y(at(f.slope, 0))} x2={X(end)} y2={Y(at(f.slope, end))} stroke={see ? RED : AMBER} strokeWidth={2} />}
        {truth && <line x1={X(0)} y1={Y(62)} x2={X(end)} y2={Y(62 + slope * end)} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />}
        {pts.map(([x, y], i) => <circle key={i} cx={X(x)} cy={Y(y)} r={4} fill={BLUE} stroke="hsl(var(--card))" strokeWidth={1.2} />)}
      </svg>
      <div className="mt-2 flex flex-wrap gap-2"><Button onClick={() => setN(Math.min(max, m + 1))} disabled={m >= max}><Plus className="h-4 w-4" /> Next result</Button><Button variant="outline" onClick={() => setN(2)}>Back to 2 points</Button><Button variant="outline" onClick={() => { setSeed((s) => s + 1); setTruth(false); }}><Shuffle className="h-4 w-4" /> New person</Button></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Blood tests a year" value={per} onChange={(v) => { setN(Math.max(2, Math.round(((m - 1) / py) * Number(v)) + 1)); setPer(v); }} options={[{ v: '1', l: '1' }, { v: '2', l: '2' }, { v: '4', l: '4' }]} />
        <Toggle label="Show the true line" on={truth} onChange={setTruth} />
        <Slider label="True change a year" value={slope} min={-6} max={0} step={0.5} unit=" mL/min" onChange={setSlope} />
        <Slider label="Noise of one eGFR" value={cv} min={3} max={12} step={0.5} unit="%" onChange={setCv} hint="About 5% in healthy people, more in illness" />
      </div>
      <div className="mt-3 space-y-3">
        <Verdict tone={m < 3 ? 'warn' : see ? 'stop' : 'info'} title={m < 3 ? 'Two points always make a perfect line' : `Slope ${fx(f.slope, 1)} a year, anywhere from ${fx(lo, 1)} to ${fx(hi, 1)}`}>
          {m < 3 ? 'And tell you nothing about how sure you are. Add a third.' : see ? 'The whole band lies on one side of zero: this kidney is really changing. Look for the cause and treat it.' : 'The band still holds zero: the points fit a steady kidney. Keep going; do not tell anyone their kidneys are failing on this.'}
        </Verdict>
        <div><div className="mb-1 text-sm font-medium">Usual wait until {slope === 0 ? 'the' : `a fall of ${Math.abs(slope)} a year`} {slope === 0 ? 'slope shows (there is none)' : 'shows'}</div><div className="grid grid-cols-3 gap-2">{[1, 2, 4].map((p) => <Stat key={p} label={`${p} a year`} value={slope === 0 ? 'never' : need(p)} tone={p === py ? VIOLET : undefined} />)}</div></div>
        <Small>More tests a year help less than more years do. A single fall over 20% is a different matter: that is past expected noise and needs a look now. Twenty tests on a healthy person give at least one false alarm {Math.round(anyFalse(20) * 100)} times in 100.</Small>
      </div>
    </Frame>
  );
}

/* ───────────── 2a. home log ───────────── */
const FLAWS: { v: Flaw; l: string }[] = [{ v: 'fine', l: 'Usable as it is' }, { v: 'round', l: 'Rounded numbers' }, { v: 'gaps', l: 'Evenings missing' }, { v: 'copied', l: 'Filled in later' }, { v: 'other', l: 'Two people in one log' }];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function LogDots({ log, open }: { log: Log; open: boolean }) {
  const cells = log.rows.flatMap((r, d) => r.map((v, c) => ({ d, c, v }))); const vs = log.all; const lo = Math.min(...vs) - 6, hi = Math.max(...vs) + 6;
  const X = (d: number, c: number) => 40 + (d + (c + 0.5) / 4) * 44.5, Y = (v: number) => 96 - ((v - lo) / Math.max(1, hi - lo)) * 78; const other = (d: number) => log.flaw === 'other' && log.pulse[d] > 85;
  return (
    <svg viewBox="0 0 360 122" className="h-auto w-full" role="img" aria-label="The same log as dots over seven days">
      <title>The same log as dots over seven days</title>
      {DAYS.map((d, i) => <g key={d}>{i > 0 && <line x1={X(i, -0.5)} x2={X(i, -0.5)} y1={10} y2={100} stroke="currentColor" strokeOpacity={0.12} />}<text x={X(i, 1.5)} y={115} fontSize={10.5} textAnchor="middle" className={MUTED}>{d}</text></g>)}
      {[Math.round(lo + 6), Math.round(hi - 6)].map((v, i) => <text key={i} x={34} y={Y(v) + 4} fontSize={10.5} textAnchor="end" className={MUTED}>{v}</text>)}
      {cells.map(({ d, c, v }) => v === null ? <text key={`${d}${c}`} x={X(d, c)} y={99} fontSize={12} textAnchor="middle" fill={open ? RED : 'currentColor'} fillOpacity={open ? 1 : 0.4}>x</text> : <circle key={`${d}${c}`} cx={X(d, c)} cy={Y(v)} r={3.6} fill={open && (other(d) || (log.flaw === 'copied' && d >= 3)) ? RED : c % 4 < 2 ? AMBER : BLUE} />)}
    </svg>
  );
}
/** How often each last digit turns up. Honest readings use all ten about equally. */
function Digits({ log }: { log: Log }) {
  const n = Array.from({ length: 10 }, (_, d) => log.all.filter((v) => v % 10 === d).length); const top = Math.max(1, ...n, log.all.length / 5);
  return (
    <svg viewBox="0 0 360 96" className="h-auto w-full" role="img" aria-label={`Last digits: ${n.map((v, d) => `${d} ${v} times`).join(', ')}`}>
      <title>How often each last digit turns up in this log</title>
      <line x1={24} x2={346} y1={70 - (log.all.length / 10 / top) * 54} y2={70 - (log.all.length / 10 / top) * 54} stroke={GREEN} strokeDasharray="5 4" />
      {n.map((v, d) => <g key={d}><rect x={28 + d * 32} y={70 - (v / top) * 54} width={24} height={(v / top) * 54} rx={3} fill={d % 5 === 0 ? VIOLET : BLUE} />{v > 0 && <text x={40 + d * 32} y={66 - (v / top) * 54} fontSize={10} textAnchor="middle" fill="currentColor">{v}</text>}<text x={40 + d * 32} y={83} fontSize={11} textAnchor="middle" fill="currentColor">{d}</text></g>)}
      <text x={28} y={94} fontSize={10} className={MUTED}>last digit; dashed: an even share</text>
    </svg>
  );
}
const LOGWHY: Record<Flaw, { t: Tone; use: string; why: string; ask: string }> = {
  fine: { t: 'ok', use: 'Usable: average it', why: 'Values scatter a little from day to day, as bodies do, and mornings and evenings are both there. One empty box does no harm.', ask: 'Use the average, not the highest value. For blood pressure many teams leave out day 1.' },
  round: { t: 'warn', use: 'Too coarse to steer by', why: 'Nearly every value ends in 0 or 5. A machine gives all ten digits equally. The true value could be 5 higher or lower.', ask: 'Ask for the numbers in the machine\'s memory, or a photo of the screen.' },
  gaps: { t: 'warn', use: 'Half a picture', why: 'Mornings only. Medicines wear off, and symptoms and pressure change between morning and evening.', ask: 'Ask what gets in the way in the evening: work, meals, a second home. Three days with both times are enough for an average.' },
  copied: { t: 'stop', use: 'Do not average it', why: 'From day 4 on the same values come back. Bodies do not repeat to the unit. Such a log was filled in from memory, often in the waiting room.', ask: 'No blame: in a study with hidden light sensors adults claimed 90% of diary entries on time and made 11%. Ask for 3 honest days, or let the device store them.' },
  other: { t: 'stop', use: 'Two people share the device', why: 'Two whole days jump to another level and back. No drug does that.', ask: 'Ask who else uses the machine. Take those days out, then average the rest; use the user button or a second memory from now on.' },
};
function LogDoctor() {
  const q = useQuiz<Flaw>(3); const log = useMemo(() => homeLog(q.seed), [q.seed]); const [clues, setClues] = useState(false); const open = !!q.guess; const bp = log.kind === 'bp'; const w = LOGWHY[log.flaw];
  const heads = bp ? ['am 1', 'am 2', 'pm 1', 'pm 2'] : ['wk 1 am', 'wk 1 pm', 'wk 2 am', 'wk 2 pm']; const digits = bp ? 'end in 0 or 5' : 'end in 00 or 50';
  return (
    <Frame id="log-doctor" title="Can you trust this log?" sub="A new home log each time. Look for the pattern before you use the average." src={['nm-diary', 'nm-kiddiary', 'nm-bplog', 'nm-homebp']}>
      <p className="mb-2 text-sm"><b>{log.who}.</b> {bp ? 'Upper blood pressure number, mm Hg.' : 'Two weeks of peak flow, L/min. The meter is marked in steps of 10.'}</p>
      <table className="w-full table-fixed text-center text-sm tabular-nums"><thead><tr className="text-xs text-muted-foreground"><th className="w-10 text-left font-medium">Day</th>{heads.map((h) => <th key={h} className="font-medium">{h}</th>)}{bp && <th className="font-medium">pulse</th>}</tr></thead>
        <tbody>{log.rows.map((r, d) => <tr key={d} className="border-t"><td className="py-1 text-left text-xs text-muted-foreground">{DAYS[d]}</td>{r.map((v, c) => <td key={c} className={cn(open && (v === null || (log.flaw === 'copied' && d >= 3) || (log.flaw === 'other' && log.pulse[d] > 85)) && 'bg-rose-500/20')}>{v ?? <span className="text-muted-foreground">·</span>}</td>)}{bp && <td className="text-muted-foreground">{log.pulse[d]}</td>}</tr>)}</tbody></table>
      <div className="mt-2"><LogDots log={log} open={open} /><div className="flex gap-4 text-xs text-muted-foreground"><span><span style={{ color: AMBER }}>●</span> {bp ? 'morning' : 'week 1'}</span><span><span style={{ color: BLUE }}>●</span> {bp ? 'evening' : 'week 2'}</span><span>x empty box</span></div></div>
      <div className="mt-3"><Toggle label="Count the clues for me" on={clues} onChange={setClues} /></div>
      {(clues || open) && <div className="mt-2 space-y-2"><div className="grid grid-cols-3 gap-2"><Stat label={`Values that ${digits}`} value={`${Math.round(log.ends05)}%`} /><Stat label="Empty boxes" value={`${log.missing} of 28`} /><Stat label="Same value in a row, at most" value={log.repeat} /></div>{bp && <Digits log={log} />}</div>}
      <div className="mt-3"><Guess q={q} options={FLAWS} right={log.flaw} ask="What is wrong with it, if anything?" /></div>
      {open && <div className="mt-3 space-y-3"><Verdict tone={w.t} title={`${FLAWS.find((f) => f.v === log.flaw)?.l ?? ''}. ${w.use}`}><p>{w.why}</p><p className="mt-1">{w.ask}</p></Verdict>{log.flaw === 'fine' && <div className="grid grid-cols-2 gap-2"><Stat label="Average of all" value={`${Math.round(log.mean)}`} tone={GREEN} /><Stat label="Without day 1" value={`${Math.round(log.rest)}`} /></div>}</div>}
      <div className="mt-3"><Next onClick={q.next}>Next log</Next></div>
    </Frame>
  );
}

/* ───────────── 2b. pulse oximeter ───────────── */
const TONES: { v: Tone3; l: string; fill: string }[] = [{ v: 'light', l: 'Lightest', fill: 'hsl(28 58% 80%)' }, { v: 'middle', l: 'Middle', fill: 'hsl(26 42% 54%)' }, { v: 'dark', l: 'Darkest', fill: 'hsl(20 42% 26%)' }];
function OximeterGap() {
  const [tone, setTone] = useState<Tone3>('dark'); const [dev, setDev] = useState<Oxi>('B'); const [shown, setShown] = useState(93); const [n, setN] = useState(0); const [seed, setSeed] = useState(1); const o = OXI[dev][tone]; const sd = oxiSd(dev, tone); const mu = shown - o.bias; const p = hiddenLow(dev, tone, shown);
  const X = (v: number) => 16 + ((clamp(v, 74, 101) - 74) / 27) * 330; const Y = (v: number) => 128 - 70 * Math.exp(-(((v - mu) / sd) ** 2) / 2); const top = 100;
  const area = (a: number, b: number) => (b <= a ? '' : `M${X(a).toFixed(1)},128${Array.from({ length: 41 }, (_, i) => { const v = a + ((b - a) * i) / 40; return `L${X(v).toFixed(1)},${Y(v).toFixed(1)}`; }).join('')}L${X(b).toFixed(1)},128Z`);
  const dots = Array.from({ length: n }, (_, i) => bloodGas(dev, tone, shown, seed * 100 + i)); const low = dots.filter((v) => v < 88).length; const stack: Record<number, number> = {}; const pick = (f: () => void) => { f(); setN(0); };
  return (
    <Frame id="oximeter-gap" title="What the finger clip hides" sub="The screen shows one number. The bell shows where the blood itself may be, built from 320 people under 21 with an artery blood sample. A teaching model." src={['nm-poster', 'nm-sjoding', 'nm-fdaox']}>
      <svg viewBox="0 0 360 206" className="h-auto w-full" role="img" aria-label={`Screen ${shown}%, true value about ${fx(mu, 1)}%`}>
        <title>{`Likely true saturation when the screen shows ${shown}%`}</title>
        <rect x={16} y={6} width={78} height={42} rx={9} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} /><text x={55} y={35} fontSize={22} fontWeight={700} textAnchor="middle" fill={BLUE}>{shown}%</text>
        <rect x={104} y={14} width={62} height={26} rx={13} fill={TONES.find((x) => x.v === tone)?.fill} /><rect x={148} y={18} width={15} height={18} rx={6} fill="hsl(345 60% 82%)" fillOpacity={0.7} /><rect x={94} y={22} width={12} height={10} fill="currentColor" fillOpacity={0.3} />
        <path d={area(74, Math.min(88, top))} fill={RED} fillOpacity={0.55} /><path d={area(88, top)} fill={GREEN} fillOpacity={0.35} />
        <line x1={16} x2={346} y1={128} y2={128} stroke="currentColor" strokeOpacity={0.6} />{[76, 80, 84, 88, 92, 96, 100].map((v) => <text key={v} x={X(v)} y={142} fontSize={10.5} textAnchor="middle" fontWeight={v === 88 ? 700 : 400} fill="currentColor">{v}</text>)}
        <line x1={X(shown)} x2={X(shown)} y1={52} y2={128} stroke={BLUE} strokeWidth={2} strokeDasharray="4 3" /><line x1={X(88)} x2={X(88)} y1={62} y2={128} stroke="currentColor" />
        <text x={X(88) - 4} y={66} fontSize={10.5} textAnchor="end" fill="currentColor">under 88</text><text x={clamp(X(shown) + 4, 0, 318)} y={60} fontSize={10.5} fill="currentColor">screen</text>
        {dots.map((v, i) => { const k = (stack[v] = (stack[v] ?? 0) + 1); return <circle key={i} cx={X(v)} cy={198 - (k - 1) * 7} r={3.2} fill={v < 88 ? RED : GREEN} />; })}
        <text x={16} y={160} fontSize={10} className={MUTED}>{n ? `blood tests: ${low} of ${n} under 88` : 'press the button for blood tests'}</text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-1.5">{TONES.map((t) => <Chip key={t.v} on={tone === t.v} onClick={() => pick(() => setTone(t.v))}><span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-full border" style={{ background: t.fill }} />{t.l} skin</span></Chip>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="The screen shows" value={shown} min={85} max={100} unit="%" onChange={(v) => pick(() => setShown(v))} /><Segmented label="Oximeter" value={dev} onChange={(v) => pick(() => setDev(v))} options={[{ v: 'A', l: 'Nellcor' }, { v: 'B', l: 'Masimo' }]} /></div>
      <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => setN((v) => Math.min(40, v + 10))} disabled={n >= 40}><Droplets className="h-4 w-4" /> 10 blood tests</Button><Button variant="outline" onClick={() => { setSeed((s) => s + 1); setN(0); }}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
      <div className="mt-3 grid grid-cols-2 gap-2"><Stat label="Reads too high by, on average" value={`${o.bias} points`} /><Stat label="Chance the blood is under 88%" value={p < 0.01 ? 'under 1%' : `${Math.round(p * 100)}%`} tone={p >= 0.1 ? RED : undefined} /></div>
      <div className="mt-3"><Verdict tone={p >= 0.2 ? 'stop' : p >= 0.05 ? 'warn' : 'info'} title={p >= 0.05 ? 'A calm number can hide a low one' : 'The gap is small here'}>In the study, {o.low[0]} of {o.low[1]} children in this group had a hidden low value. {tone === 'dark' ? 'The darker the skin, the wider the gap: do not wait for the screen to agree with a child who works hard to breathe.' : 'Try the darkest group at the same screen value.'} Look at the person, the trend and their own usual number.</Verdict></div>
      <div className="mt-4 text-sm font-medium">Adults: screen 92 to 96%, blood under 88%</div>
      <svg viewBox="0 0 360 104" className="h-auto w-full" role="img" aria-label="Hidden low oxygen in two adult cohorts, Black and White patients"><title>Hidden low oxygen in two adult cohorts</title>
        {([['One hospital, Black', 11.7, VIOLET], ['One hospital, White', 3.6, BLUE], ['178 hospitals, Black', 17, VIOLET], ['178 hospitals, White', 6.2, BLUE]] as [string, number, string][]).map(([l, v, c], i) => <g key={l}><text x={138} y={18 + i * 24} fontSize={11} textAnchor="end" fill="currentColor">{l}</text><rect x={144} y={8 + i * 24} width={v * 9.5} height={13} rx={3} fill={c} /><text x={150 + v * 9.5} y={19 + i * 24} fontSize={11} fill="currentColor">{v}%</text></g>)}
      </svg>
      <Small>Warm hand, no nail polish, keep still, wait until the number stops moving. Clips sold for wellness were never reviewed by FDA.</Small>
    </Frame>
  );
}

/* ───────────── 2c. how many readings ───────────── */
const MEAS: { id: string; l: string; sd: number; truth: number; unit: string; within: number; max: number; step: number; tip: (n: number) => string }[] = [
  { id: 'bp', l: 'Home pressure', sd: 9, truth: 134, unit: 'mm Hg', within: 5, max: 12, step: 1, tip: (n) => `Two in the morning and two in the evening: ${Math.max(1, Math.ceil(n / 4))} ${n <= 4 ? 'day' : 'days'}. The usual plan is at least 3 days, better 7.` },
  { id: 'pef', l: 'Peak flow, child', sd: 14, truth: 260, unit: 'L/min', within: 10, max: 25, step: 1, tip: (n) => `Morning and evening: ${Math.max(1, Math.ceil(n / 2))} ${n <= 2 ? 'day' : 'days'}.` },
  { id: 'ldl', l: 'LDL', sd: 10.5, truth: 120, unit: 'mg/dL', within: 10, max: 25, step: 1, tip: (n) => `${n} blood ${n === 1 ? 'draw' : 'draws'}. This is why two results are averaged before a lifelong tablet, and why a small step of LDL means little.` },
  { id: 'kg', l: 'Scale at 75 kg', sd: 0.6, truth: 75, unit: 'kg', within: 0.5, max: 2, step: 0.1, tip: (n) => `${n} ${n === 1 ? 'morning' : 'mornings'} on the same scale, after the toilet, before breakfast.` },
];
function HowMany() {
  const [id, setId] = useState('bp'); const m = MEAS.find((x) => x.id === id) ?? MEAS[0]; const [w0, setW] = useState(5); const within = clamp(w0, m.step === 1 ? 2 : 0.2, m.max); const [n, setN] = useState(3); const [seed, setSeed] = useState(2); const [off, setOff] = useState(false);
  const N = 30; const need = needed(m.sd, within); const shift = off ? m.sd * 1.1 : 0; const run = useMemo(() => runningMean(seed, m.sd, N), [seed, m.sd]); const half = 1.96 * sem(m.sd, n); const top = m.sd * 2.6; const X = (i: number) => 40 + ((i - 1) / (N - 1)) * 308, Y = (v: number) => 98 - (clamp(v, -top, top) / top) * 82; const d = m.step === 1 ? 0 : 1;
  const edge = Array.from({ length: N }, (_, i) => [i + 1, 1.96 * sem(m.sd, i + 1)] as [number, number]); const now = run[n - 1]?.[1] ?? 0;
  return (
    <Frame id="how-many" title="How many readings are enough?" sub="Each new reading joins the average. Simulated person; day-to-day spreads are teaching values, LDL from published variation." src={['nm-homebp', 'nm-three', 'nm-scale', 'nm-cuff']}>
      <div className="flex flex-wrap gap-1.5">{MEAS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => { setId(x.id); setW(x.within); }}>{x.l}</Chip>)}</div>
      <svg viewBox="0 0 360 212" className="mt-2 h-auto w-full" role="img" aria-label={`After ${n} readings the average is within ${fx(half, 1)} ${m.unit}`}>
        <title>{`Average of the first readings with the band where it should lie`}</title>
        <rect x={40} width={308} y={Y(within)} height={Math.max(1, Y(-within) - Y(within))} fill={GREEN} fillOpacity={0.18} />
        <path d={`${edge.map(([i, v], k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')}${[...edge].reverse().map(([i, v]) => `L${X(i).toFixed(1)},${Y(-v).toFixed(1)}`).join('')}Z`} fill={BLUE} fillOpacity={0.16} />
        <line x1={40} x2={348} y1={Y(0)} y2={Y(0)} stroke="currentColor" strokeDasharray="4 3" />{[-1, 0, 1].map((k) => { const v = k * Number((m.sd * 2).toFixed(d)); return <text key={k} x={36} y={Y(v) + 4} fontSize={10.5} textAnchor="end" className={MUTED}>{fx(m.truth + v, d)}</text>; })}
        <path d={run.slice(0, n).map(([i, v], k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v + shift).toFixed(1)}`).join('')} fill="none" stroke={VIOLET} strokeWidth={2.4} />{run.slice(0, n).map(([i, v]) => <circle key={i} cx={X(i)} cy={Y(v + shift)} r={3} fill={VIOLET} />)}
        {need <= N && <line x1={X(need)} x2={X(need)} y1={16} y2={180} stroke={GREEN} strokeWidth={1.5} />}{need <= N && <text x={clamp(X(need), 62, 326)} y={11} fontSize={10.5} textAnchor="middle" fill="currentColor">enough: {need}</text>}
        {[1, 5, 10, 15, 20, 25, 30].map((v) => <text key={v} x={X(v)} y={194} fontSize={10.5} textAnchor="middle" className={MUTED}>{v}</text>)}<text x={194} y={208} fontSize={10.5} textAnchor="middle" className={MUTED}>readings averaged</text>
      </svg>
      <div className="flex flex-wrap gap-x-4 text-xs text-muted-foreground"><span><span style={{ color: VIOLET }}>●</span> average so far</span><span><span style={{ color: BLUE }}>■</span> where chance leaves it</span><span><span style={{ color: GREEN }}>■</span> close enough for you</span></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Readings taken" value={n} min={1} max={N} onChange={setN} /><Slider label="I need it within" value={Number(fx(within, d))} min={m.step === 1 ? 2 : 0.2} max={m.max} step={m.step} unit={` ${m.unit}`} onChange={setW} /></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2"><Toggle label="The device is off" hint="Wrong cuff, scale on carpet, worn meter" on={off} onChange={setOff} /><Button variant="outline" onClick={() => setSeed((s) => s + 1)}><Shuffle className="h-4 w-4" /> Another week</Button></div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="True value" value={fx(m.truth, d)} /><Stat label="Average now" value={fx(m.truth + now + shift, d)} tone={VIOLET} /><Stat label="Chance error" value={`± ${fx(half, d === 0 ? 1 : 2)}`} /></div>
      <div className="mt-3"><Verdict tone={off ? 'stop' : n >= need ? 'ok' : 'warn'} title={off ? 'More readings do not cure a wrong device' : n >= need ? `Enough: ${need} readings do it` : `${need} readings needed, ${need - n} to go`}>{off ? 'The average settles nicely, on the wrong value. A regular cuff on an extra-large arm reads 19.5 mm Hg too high every time. Check the device once a year against the clinic, then count.' : <>(1.96 x {m.sd} / {fx(within, d)})² = {fx(((1.96 * m.sd) / within) ** 2, 1)}, rounded up. {m.tip(need)} Half the error costs four times the readings.</>}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 3a. time to benefit ───────────── */
const HEALTH: { v: string; l: string; k: number; d: string }[] = [{ v: 'fit', l: 'Very fit', k: 0.6, d: 'walks far, no long-term illness' }, { v: 'avg', l: 'Average', k: 1, d: 'the US life table' }, { v: 'ill', l: 'Several illnesses', k: 2, d: 'heart, lung or kidney disease' }, { v: 'frail', l: 'Frail', k: 4, d: 'needs help every day' }];
const WORTH: Record<Worth, { l: string; t: Tone; c: string }> = { yes: { l: 'Time to gain', t: 'ok', c: GREEN }, talk: { l: 'Close: talk it over', t: 'warn', c: AMBER }, no: { l: 'Too late to help most', t: 'stop', c: RED } };
function TimeToBenefit() {
  const [sex, setSex] = useState<Sex>('f'); const [age, setAge] = useState(76); const [h, setH] = useState('ill'); const [sel, setSel] = useState('statin'); const k = HEALTH.find((x) => x.v === h)?.k ?? 1;
  const list = BENEFITS.filter((b) => !b.only || b.only === sex); const b = list.find((x) => x.id === sel) ?? list[0]; const w = worth(b, sex, age, k); const med = medianLeft(sex, age, k); const M = 18;
  const X = (t: number) => 34 + (clamp(t, 0, M) / M) * 312, Y = (s: number) => 128 - s * 108; const at = alive(sex, age, k, b.t); const yrs = (t: number) => (t < 2 ? `${Math.round(t * 12)} months` : `${fx(t, 1)} years`);
  const curve = Array.from({ length: 73 }, (_, i) => { const t = (i / 72) * M; return `${i ? 'L' : 'M'}${X(t).toFixed(1)},${Y(alive(sex, age, k, t)).toFixed(1)}`; }).join('');
  return (
    <Frame id="time-to-benefit" title="Will the benefit come in time?" sub="Top: of 100 people like this, how many are alive after each year. Below: when each treatment starts to pay back." src={['nm-life', 'nm-ttb-statin', 'nm-ttb-bp', 'nm-ttb-bone', 'nm-ttb-a1c', 'nm-ttb-screen']}>
      <Presets items={[{ l: 'Fit woman, 72', v: ['f', 72, 'fit'] }, { l: 'Man, 84, heart failure', v: ['m', 84, 'ill'] }, { l: 'Woman, 91, nursing home', v: ['f', 91, 'frail'] }, { l: 'Man, 58', v: ['m', 58, 'avg'] }] as { l: string; v: [Sex, number, string] }[]} onPick={([s, a, x]) => { setSex(s); setAge(a); setH(x); }} />
      <svg viewBox={`0 0 360 ${158 + list.length * 27}`} className="h-auto w-full" role="img" aria-label={`Half are alive after ${fx(med, 1)} years`}>
        <title>Years left against the time each treatment needs</title>
        {[0, 0.5, 1].map((v) => <g key={v}><line x1={34} x2={346} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v === 0.5 ? 0.4 : 0.15} strokeDasharray={v === 0.5 ? '4 3' : undefined} /><text x={30} y={Y(v) + 4} fontSize={10.5} textAnchor="end" className={MUTED}>{v * 100}</text></g>)}
        <path d={`${curve}L${X(M)},128L34,128Z`} fill={BLUE} fillOpacity={0.16} /><path d={curve} fill="none" stroke={BLUE} strokeWidth={2.5} />
        {med < M && <><line x1={X(med)} x2={X(med)} y1={Y(0.5)} y2={150 + list.length * 27 - 8} stroke="currentColor" strokeWidth={1.3} strokeDasharray="3 3" /><circle cx={X(med)} cy={Y(0.5)} r={4} fill="currentColor" /><text x={X(med) + (med > 13 ? -6 : 6)} y={Y(0.5) + (med > 13 ? 15 : -6)} fontSize={10.5} textAnchor={med > 13 ? 'end' : 'start'} fill="currentColor">half alive: {fx(med, 1)} y</text></>}
        {[0, 3, 6, 9, 12, 15, 18].map((v) => <text key={v} x={X(v)} y={142} fontSize={10.5} textAnchor="middle" className={MUTED}>{v}</text>)}
        {list.map((x, i) => { const y = 164 + i * 27; const c = WORTH[worth(x, sex, age, k)].c; const on = x.id === b.id; const right = x.t < 6; return <g key={x.id} opacity={on ? 1 : 0.62} role="button" tabIndex={0} aria-label={`${x.name}: ${WORTH[worth(x, sex, age, k)].l}`} className="cursor-pointer" onClick={() => setSel(x.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(x.id); } }}>
          <rect x={4} y={y - 12} width={350} height={25} rx={6} fill="currentColor" fillOpacity={on ? 0.09 : 0} />
          <line x1={X(x.lo)} x2={Math.max(X(x.lo) + 1, X(x.hi))} y1={y} y2={y} stroke={c} strokeWidth={5} strokeOpacity={0.4} strokeLinecap="round" /><circle cx={X(x.t)} cy={y} r={6} fill={c} stroke="hsl(var(--card))" strokeWidth={1.5} />
          <text x={right ? X(x.hi) + 9 : X(x.lo) - 9} y={y + 4} fontSize={11.5} textAnchor={right ? 'start' : 'end'} fontWeight={on ? 700 : 500} fill="currentColor" stroke="hsl(var(--card))" strokeWidth={3} paintOrder="stroke">{x.name}</text></g>; })}
      </svg>
      <p className="text-xs text-muted-foreground">Years from today. Dot: best estimate, bar: its range. Tap a treatment.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Segmented label="Sex" value={sex} onChange={setSex} options={[{ v: 'f', l: 'Woman' }, { v: 'm', l: 'Man' }]} /><Slider label="Age" value={age} min={50} max={95} unit=" years" onChange={setAge} /></div>
      <div className="mt-3"><Segmented label="Health" value={h} onChange={setH} options={HEALTH.map((x) => ({ v: x.v, l: x.l }))} /><p className="mt-1 text-xs text-muted-foreground">{HEALTH.find((x) => x.v === h)?.d}; yearly risk of death x {k}</p></div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Half live longer than" value={`${fx(med, 1)} y`} /><Stat label="Pays back after" value={yrs(b.t)} /><Stat label="Alive by then" value={`${Math.round(at * 100)} of 100`} tone={WORTH[w].c} /></div>
      <div className="mt-3"><Verdict tone={WORTH[w].t} title={`${b.name}: ${WORTH[w].l.toLowerCase()}`}><p>{b.what} for {b.per === 'first effect' ? 'the group' : b.per} treated, after {yrs(b.t)}. The burden starts on day 1: {b.now.charAt(0).toLowerCase() + b.now.slice(1)}</p><p className="mt-1">{w === 'yes' ? 'Most people like this live to collect the gain. Offer it.' : w === 'talk' ? 'The gain may or may not arrive in time. Ask what matters: more years at any cost, or fewer tablets now?' : 'More than half have died before the first benefit, and all of them carry the burden. Not starting, or stopping, is good care.'}</p></Verdict></div>
      <Small>The average row follows the 2024 US life table within half a year. The other health rows are a teaching model, not a prognosis tool. {sex === 'm' ? 'The bone drug trials pooled here enrolled women after menopause, so it is not drawn for men.' : 'See '}{sex === 'f' && <Go id="later-life">later life</Go>}{sex === 'f' && ' for the whole talk.'}</Small>
    </Frame>
  );
}

/* ───────────── 3b. goal tradeoff ───────────── */
function GoalTradeoff() {
  const [id, setId] = useState('accord'); const g = GOALS.find((x) => x.id === id) ?? GOALS[0]; const [row, setRow] = useState('low'); const r = g.rows.find((x) => x.id === row) ?? g.rows[0]; const [w, setW] = useState<Record<string, number>>({}); const wt = (x: string, d: number) => w[`${g.id}-${x}`] ?? d;
  const bal = balance(g.rows, Object.fromEntries(g.rows.map((x) => [x.id, wt(x.id, x.weight)]))); const nx = 180 + clamp(bal / 13, -1, 1) * 160; const diff = r.loose - r.tight;
  return (
    <Frame id="goal-tradeoff" title="A tighter goal: who gains, who pays?" sub="Real trials. Each figure is one person of 100 after the trial. Then set how much each outcome matters to your patient." src={['nm-accord', 'nm-escape', 'nm-choir', 'nm-lodestar']}>
      <div className="flex flex-wrap gap-1.5">{GOALS.map((x) => <Chip key={x.id} on={x.id === g.id} onClick={() => setId(x.id)}>{x.name}</Chip>)}</div>
      <p className="mt-2 text-xs text-muted-foreground">{g.n}. {g.years}.</p>
      {g.rows.length > 1 && <div className="mt-2 flex flex-wrap gap-1.5">{g.rows.map((x) => <Chip key={x.id} on={x.id === r.id} onClick={() => setRow(x.id)}>{x.name}</Chip>)}</div>}
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div><div className="mb-1 text-sm font-medium">{g.tight}</div><Crowd n={100} groups={[{ count: r.tight, label: `of 100 (exactly ${r.tight}%)`, hue: 350 }]} title={`${r.name}: ${r.tight} of 100 with the tight goal`} /></div>
        <div><div className="mb-1 text-sm font-medium">{g.loose}</div><Crowd n={100} groups={[{ count: r.loose, label: `of 100 (exactly ${r.loose}%)`, hue: 212 }]} title={`${r.name}: ${r.loose} of 100 with the looser goal`} /></div>
      </div>
      <p className="mt-2 text-sm"><b>{r.name}:</b> {Math.abs(diff) < 0.05 ? 'no difference' : `${fx(Math.abs(diff), 1)} ${diff > 0 ? 'fewer' : 'more'} per 100 with the tight goal`}{r.sure ? '.' : ', a gap that chance can explain.'}</p>
      <div className="mt-4 text-sm font-medium">How much does each matter to this person? (0 to 10)</div>
      <div className="mt-1 grid gap-3 sm:grid-cols-2">{g.rows.map((x) => <Slider key={x.id} label={x.name} value={wt(x.id, x.weight)} min={0} max={10} onChange={(v) => setW((o) => ({ ...o, [`${g.id}-${x.id}`]: v }))} hint={x.sure ? undefined : 'not proven different: does not count'} />)}</div>
      <svg viewBox="0 0 360 66" className="mt-3 h-auto w-full" role="img" aria-label={`Balance ${bal > 0.05 ? 'toward the tight goal' : bal < -0.05 ? 'toward the looser goal' : 'even'}`}><title>Balance of the proven differences</title>
        <rect x={20} y={28} width={160} height={12} rx={4} fill={BLUE} fillOpacity={0.3} /><rect x={180} y={28} width={160} height={12} rx={4} fill={GREEN} fillOpacity={0.3} /><rect x={Math.min(180, nx)} y={28} width={Math.abs(nx - 180)} height={12} fill={bal > 0 ? GREEN : BLUE} /><path d={`M${nx},26l-7,-12h14Z`} fill="currentColor" /><text x={20} y={56} fontSize={11} fill="currentColor">looser goal</text><text x={340} y={56} fontSize={11} textAnchor="end" fill="currentColor">tight goal</text><text x={180} y={56} fontSize={11} textAnchor="middle" className={MUTED}>even</text>
      </svg>
      <Verdict tone={bal > 0.05 ? 'ok' : bal < -0.05 ? 'stop' : 'info'} title={bal > 0.05 ? 'For this person the tight goal wins' : bal < -0.05 ? 'For this person the looser goal wins' : 'Nothing proven tips the scale: choose the simpler plan'}>{g.lesson}</Verdict>
    </Frame>
  );
}

/* ───────────── 3c. surrogate trap ───────────── */
const RES: { v: Result; l: string }[] = [{ v: 'better', l: 'People did better' }, { v: 'same', l: 'No proven difference' }, { v: 'worse', l: 'People did worse' }];
function SurrogateTrap() {
  const q = useQuiz<Result>(1); const s = SURROGATES[(q.seed * 3) % SURROGATES.length]; const X = (v: number) => 24 + ((clamp(v, s.lo, s.hi) - s.lo) / Math.max(1e-9, s.hi - s.lo)) * 312; const top = Math.max(s.off, s.on, 1) * 1.3; const rel = s.off === 100; const dir = X(s.to) > X(s.from) ? 1 : -1;
  return (
    <Frame id="surrogate-trap" title="The number improved. Did the people?" sub="Seven real trials. You see what happened to the number; say what happened to the people." src={['nm-accelerate', 'nm-escape', 'nm-accord', 'nm-choir', 'nm-thrive', 'nm-ada-goal', 'nm-wharf']}>
      <p className="text-sm"><b>{s.drug}.</b> {s.who}.</p>
      <svg viewBox="0 0 360 84" className="mt-1 h-auto w-full" role="img" aria-label={`${s.num}: from ${s.from} to ${s.to} ${s.unit}`}><title>{`${s.num} moved from ${s.from} to ${s.to}`}</title>
        <text x={24} y={14} fontSize={11.5} fontWeight={700} fill="currentColor">{s.num} ({s.unit})</text><line x1={24} x2={336} y1={52} y2={52} stroke="currentColor" strokeOpacity={0.25} strokeWidth={6} strokeLinecap="round" />
        <line x1={X(s.from)} x2={X(s.to) - dir * 12} y1={52} y2={52} stroke={VIOLET} strokeWidth={5} /><path d={`M${X(s.to) - dir * 1},52l${-dir * 13},-8v16Z`} fill={VIOLET} /><circle cx={X(s.from)} cy={52} r={6} fill={AMBER} />
        <text x={X(s.from)} y={38} fontSize={12} textAnchor="middle" fill="currentColor">{s.from}</text><text x={X(s.to)} y={38} fontSize={12} fontWeight={700} textAnchor="middle" fill="currentColor">{s.to}</text><text x={24} y={76} fontSize={10.5} className={MUTED}>dot: comparison group; arrow: treated group</text></svg>
      <Guess q={q} options={RES} right={s.right} ask="And the people?" />
      {q.guess && <div className="mt-3 space-y-3">
        <svg viewBox="0 0 360 86" className="h-auto w-full" role="img" aria-label={`${s.off} against ${s.on}`}><title>{`Share who ${s.people}`}</title>
          {([['comparison', s.off, AMBER], ['treated', s.on, VIOLET]] as [string, number, string][]).map(([l, v, c], i) => <g key={l}><text x={84} y={22 + i * 30} fontSize={11.5} textAnchor="end" fill="currentColor">{l}</text><rect x={90} y={9 + i * 30} width={(v / top) * 256} height={18} rx={4} fill={c} /><text x={96 + (v / top) * 256} y={23 + i * 30} fontSize={12} fontWeight={700} fill="currentColor">{v}{rel ? '' : '%'}</text></g>)}
          <text x={90} y={80} fontSize={10} className={MUTED}>{rel ? 'relative to standard care = 100' : 'out of 100 people'}</text></svg>
        <p className="text-sm">Counted: {s.people}.</p>
        <Verdict tone={q.guess === s.right ? 'ok' : 'stop'} title={RES.find((x) => x.v === s.right)?.l ?? ''}>{s.why}</Verdict>
      </div>}
      <div className="mt-3"><Next onClick={q.next}>Next trial</Next></div>
    </Frame>
  );
}

/* ───────────── 4a. steady state ───────────── */
function SteadyState() {
  const [id, setId] = useState('t4'); const m = MEDS.find((x) => x.id === id) ?? MEDS[0]; const [slow, setSlow] = useState(1); const [mode, setMode] = useState<'start' | 'raise'>('start'); const half = m.half * slow; const max = 8 * half; const ck = useClock({ rate: max / 14, max }); const t = Math.min(ck.t, max); const [test, setTest] = useState<number | null>(null); const goal = mode === 'start' ? 100 : 150;
  const f = (x: number) => (mode === 'start' ? levelAt(half, m.tau, x) : levelAt(half, m.tau, x + m.tau * Math.ceil((14 * half) / m.tau)) + 0.5 * levelAt(half, m.tau, x));
  const reset = () => { ck.reset(); setTest(null); }; const day = (h: number) => (h >= 48 ? `${fx(h / 24, h < 240 ? 1 : 0)} days` : `${Math.round(h)} hours`);
  const pts = useMemo(() => { const n = 260; const g = (x: number) => (mode === 'start' ? levelAt(half, m.tau, x) : levelAt(half, m.tau, x + m.tau * Math.ceil((14 * half) / m.tau)) + 0.5 * levelAt(half, m.tau, x)); return Array.from({ length: n + 1 }, (_, i) => [(i / n) * 8, g((i / n) * max)] as [number, number]); }, [half, m.tau, mode, max]);
  const seen = pts.filter(([x]) => x * half <= t); const T = test === null ? 0 : test; const share = steadyShare(T / half); const since = (T % m.tau) / m.tau; const trough = since > 0.8 || since < 0.02 || m.half > 48; const early = share < 0.94; const nh = T / half;
  return (
    <Frame id="steady-state" title="Is it too early to test?" sub="Equal doses, one curve. The blood needs about 5 half-lives to settle, whatever the drug. Press play, then test when you think it is fair." src={['nm-steady', 'nm-alberta', 'nm-ucl', 'nm-levo']}>
      <div className="flex flex-wrap gap-1.5">{MEDS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => { setId(x.id); reset(); }}>{x.name}</Chip>)}</div>
      <Trend h={214} x={[0, 8]} y={[0, mode === 'start' ? 220 : 300]} xTicks={[0, 1, 2, 3, 4, 5, 6, 7, 8]} yTicks={[0, 50, 100, 150, 200]} xLabel="Half-lives" yLabel="Level, % of the old steady average" title={`${m.name}: level over 8 half-lives`} band={{ lo: goal * 0.94, hi: goal * 1.06 }} now={t / half} series={[{ name: 'path', pts, hue: 212, faint: true }, { name: 'level', pts: seen.length > 1 ? seen : pts.slice(0, 2), hue: 262 }, ...(test === null ? [] : [{ name: 'test', pts: [[test / half, f(test)]] as [number, number][], hue: 350, line: false, dots: true }])]} />
      <div className="mt-1 flex justify-between text-sm"><span>{day(t)} on this dose</span><span className="text-muted-foreground">{fx(t / half, 1)} half-lives</span></div>
      <div className="mt-2 flex flex-wrap gap-2"><Button onClick={() => { if (t >= max) reset(); ck.setRunning(!ck.running); }}>{ck.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {ck.running ? 'Pause' : 'Play'}</Button><Button variant="outline" onClick={() => { ck.setRunning(false); setTest(t); }}><Timer className="h-4 w-4" /> Test now</Button><Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Back to day 0</Button></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Or go to" value={Number((t / half).toFixed(1))} min={0} max={8} step={0.1} unit=" half-lives" onChange={(v) => { ck.setRunning(false); ck.setT(v * half); }} /><Slider label="Drug clears more slowly" value={slow} min={1} max={3} step={0.5} unit="x" onChange={(v) => { setSlow(v); reset(); }} hint={`Kidney or liver disease. Half-life now ${day(half)}`} /></div>
      <div className="mt-3"><Segmented value={mode} onChange={(v) => { setMode(v); reset(); }} options={[{ v: 'start', l: 'First dose' }, { v: 'raise', l: 'Dose raised by half' }]} /></div>
      <div className="mt-3 space-y-3"><Verdict tone={test === null ? 'info' : early ? 'stop' : trough ? 'ok' : 'warn'} title={test === null ? `Settled after about ${day(5 * half)}` : early ? `Too early: ${Math.round(share * 100)}% of the way after ${fx(nh, 1)} half-lives` : trough ? `Fair: ${Math.round(share * 100)}% of the way` : 'Settled, but the wrong hour'}>
        {test === null ? 'After 1, 2, 3, 4 and 5 half-lives it is 50, 75, 88, 94 and 97% of the way.' : early ? 'The level is still climbing. It reads low, you raise the dose, and two steps arrive on top of each other a week later.' : trough ? 'What you measure now belongs to this dose.' : 'Between two doses the level swings. Compare like with like: sample just before the next dose.'} {m.note}</Verdict>
        <div className="grid grid-cols-5 gap-1 text-center text-xs">{[1, 2, 3, 4, 5].map((x) => <div key={x} className="rounded-lg bg-muted/60 p-1.5"><div className="font-bold">{Math.round(steadyShare(x) * 100)}%</div><div className="text-muted-foreground">{day(x * half)}</div></div>)}</div></div>
      <Small>A teaching model of one compartment with instant uptake. Green band: the settled average. Your lab gives the exact sampling rule for each drug.</Small>
    </Frame>
  );
}

/* ───────────── 4b. recheck map ───────────── */
function RecheckMap() {
  const [seed, setSeed] = useState(1); const c = useMemo(() => recheckCase(seed), [seed]); const [p, setP] = useState(45); const [done, setDone] = useState(false); const [n, setN] = useState(0); const [ok, setOk] = useState(0); const day = dayAt(p); const r = timing(c, day);
  const X = (d: number) => 18 + (posOf(d) / 100) * 324; const tone = r === 'right' ? GREEN : r === 'early' ? AMBER : RED;
  return (
    <Frame id="recheck-map" title="Pick the date" sub="Something changed, or nothing did. When do you look again? Days on the left, months on the right." src={['nm-levo', 'nm-kdigo', 'nm-lipid26', 'nm-kerendia', 'nm-birt', 'nm-ada-goal', 'nm-ispad', 'nm-ucl']}>
      <div className="flex items-baseline justify-between gap-2"><p className="text-sm"><b>{c.who}.</b> {c.change}</p><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{ok} of {n} right</span></div>
      <p className="mt-1 text-sm">When is the next <b>{c.test}</b> due?</p>
      <svg viewBox="0 0 360 112" className="mt-1 h-auto w-full" role="img" aria-label={`Chosen: ${dayName(day)}`}><title>{`Recheck timeline, chosen date ${dayName(day)}`}</title>
        <line x1={18} x2={342} y1={62} y2={62} stroke="currentColor" strokeOpacity={0.3} strokeWidth={6} strokeLinecap="round" />
        {done && <><rect x={X(c.lo)} y={50} width={Math.max(6, X(c.hi) - X(c.lo))} height={24} rx={6} fill={GREEN} fillOpacity={0.4} /><text x={clamp((X(c.lo) + X(c.hi)) / 2, 60, 300)} y={105} fontSize={11.5} fontWeight={700} textAnchor="middle" fill="currentColor">{dayName(c.lo)} to {dayName(c.hi)}</text></>}
        {([[1, '1 d'], [3, '3 d'], [7, '1 wk'], [14, '2 wk'], [30, '1 mo'], [91, '3 mo'], [182, '6 mo'], [365, '1 y']] as [number, string][]).map(([d, l]) => <g key={d}><line x1={X(d)} x2={X(d)} y1={56} y2={68} stroke="currentColor" strokeOpacity={0.6} /><text x={X(d)} y={87} fontSize={10.5} textAnchor="middle" className={MUTED}>{l}</text></g>)}
        <line x1={X(day)} x2={X(day)} y1={30} y2={68} stroke={done ? tone : VIOLET} strokeWidth={3} /><circle cx={X(day)} cy={62} r={7} fill={done ? tone : VIOLET} stroke="hsl(var(--card))" strokeWidth={2} /><text x={clamp(X(day), 40, 320)} y={22} fontSize={13} fontWeight={700} textAnchor="middle" fill="currentColor">{dayName(day)}</text></svg>
      <label className="block text-sm font-medium">Move the date<input type="range" min={0} max={100} step={0.5} value={p} disabled={done} onChange={(e) => setP(Number(e.target.value))} aria-label="Date of the next check" aria-valuetext={dayName(day)} className="mt-1 w-full" /></label>
      <div className="mt-2 flex flex-wrap gap-2"><Button disabled={done} onClick={() => { setDone(true); setN((v) => v + 1); if (r === 'right') setOk((v) => v + 1); }}>Book it</Button><Next onClick={() => { setSeed((s) => s + 1); setDone(false); }} /></div>
      {done && <div className="mt-3 space-y-2"><Verdict tone={r === 'right' ? 'ok' : r === 'early' ? 'warn' : 'stop'} title={r === 'right' ? 'A good date' : r === 'early' ? 'Too early' : 'Too late'}>{c[r]}</Verdict>{r !== 'right' && <p className="text-sm">{c.right}</p>}</div>}
      <Small>Three questions set every date: how fast can it change, how bad is it if missed, and would the answer change what you do?</Small>
    </Frame>
  );
}

/* ───────────── 4c. bundle the year ───────────── */
function BundleYear() {
  const [id, setId] = useState('jay'); const p = PANELS.find((x) => x.id === id) ?? PANELS[0]; const [v, setV] = useState<number[]>([1, 6, 10]); const [pick, setPick] = useState<string | undefined>(undefined);
  const res = plan(p, v); const best = useMemo(() => fewest(p), [p]); const bad = res.filter((r) => !r.ok); const apart = p.needs.reduce((a, x) => a + Math.round(12 / x.every), 0); const all = !bad.length;
  return (
    <Frame id="bundle-year" title="One year, fewest trips" sub="Tap the months of the visits. Every check must fall due in time, and the year repeats." src={['nm-birt', 'nm-ada-goal', 'nm-ispad', 'nm-kdigo']}>
      <div className="flex flex-wrap gap-1.5">{PANELS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => { setId(x.id); setPick(undefined); }}>{x.name}</Chip>)}</div>
      <p className="mt-2 text-sm">{p.who}</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <YearRing title={`Checks of ${p.name} over the year`} items={res.map((r) => ({ id: r.need.id, label: r.need.what, months: r.months, hue: r.need.hue }))} onPick={(x) => setPick((o) => (o === x ? undefined : x))} picked={pick} />
        <ul className="space-y-1 self-center text-sm">{res.map((r) => <li key={r.need.id} className="flex items-start gap-2"><span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: `hsl(${r.need.hue} 68% 50%)` }} /><span className="min-w-0 flex-1">{r.need.what}<span className="block text-xs text-muted-foreground">{r.need.season ? `only in ${r.need.season.map((m) => MON[m]).join(' or ')}` : r.need.every === 12 ? 'once a year' : `every ${r.need.every} months`}</span></span><span className={cn('shrink-0 text-xs font-semibold', r.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>{r.ok ? 'in time' : 'missed'}</span></li>)}</ul>
      </div>
      <div className="mt-3 grid grid-cols-6 gap-1.5" role="group" aria-label="Months with a visit">{MON.map((m, i) => { const on = v.includes(i); return <button key={m} type="button" aria-pressed={on} onClick={() => setV((o) => (on ? o.filter((x) => x !== i) : [...o, i]))} className={cn('rounded-lg border py-1.5 text-sm transition', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{m}</button>; })}</div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Trips, one per check" value={apart} /><Stat label="Your trips" value={v.length} tone={VIOLET} /><Stat label="Fewest that work" value={best.length} tone={GREEN} /></div>
      <div className="mt-3"><Verdict tone={all ? (v.length <= best.length ? 'ok' : 'info') : 'warn'} title={!v.length ? 'No visit booked' : all ? (v.length <= best.length ? 'Nothing missed, no trip wasted' : `Nothing missed, ${v.length - best.length} ${v.length - best.length === 1 ? 'trip' : 'trips'} could go`) : `${bad.length} ${bad.length === 1 ? 'check slips' : 'checks slip'}`}>{all ? (v.length <= best.length ? `${apart - v.length} trips saved in a year for ${p.name.split(',')[0]}.` : 'Try to land the flu vaccine and the yearly tests on visits that are needed anyway.') : `${bad.map((r) => r.need.what).join(', ')}: ${bad.some((r) => r.need.season) ? 'mind the season, and ' : ''}keep the gap between visits no longer than the interval, from December into January too.`}</Verdict></div>
      <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" onClick={() => setV(best)}>Show one answer</Button><Button variant="outline" onClick={() => setV([])}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
      <Small>Intervals here belong to stable people; after a change the dates in the tool above come first.</Small>
    </Frame>
  );
}

export const TOOLS_NM: Record<string, () => ReactElement> = {
  'change-or-chance': () => <ChangeOrChance />,
  'regress': () => <Regress />,
  'slope-lab': () => <SlopeLab />,
  'log-doctor': () => <LogDoctor />,
  'oximeter-gap': () => <OximeterGap />,
  'how-many': () => <HowMany />,
  'time-to-benefit': () => <TimeToBenefit />,
  'goal-tradeoff': () => <GoalTradeoff />,
  'surrogate-trap': () => <SurrogateTrap />,
  'steady-state': () => <SteadyState />,
  'recheck-map': () => <RecheckMap />,
  'bundle-year': () => <BundleYear />,
};
