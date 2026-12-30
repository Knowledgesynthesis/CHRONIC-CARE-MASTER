/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Droplets, Pause, Play, Plus, RotateCcw, Shuffle, Timer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict, type Tone } from '@/components/ui/Controls';
import { Trend, Key } from '@/components/care/Trend';
import { YearRing } from '@/components/care/YearRing';
import { Crowd } from '@/components/care/Crowd';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BENEFITS, GOALS, LABS, MEDS, MON, OXI, PANELS, REGS, SURROGATES, alive, anyFalse, balance, bloodGas, chanceRange, changeCase, clamp, dayAt, dayName, egfrPoints, expectSecond, fewest, fit, hiddenLow, homeLog, labOf, levelAt, medianLeft, needed, oxiSd, phi, plan, posOf, rcv, recheckCase, regress, runningMean, sem, slopeSe, steadyShare, timing, worth, yearsToSee,
  type Call, type Flaw, type Lab, type Log, type Oxi, type Result, type Sex, type Tone3, type Worth,
} from '@/lib/clinical/nm';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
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
        <line x1={34} x2={352} y1={Y(t.mean)} y2={Y(t.mean)} stroke={GREEN} strokeWidth={1.5} strokeDasharray="5 4" /><text x={350} y={Y(t.mean) + 13} fontSize={10} textAnchor="end" className={MUTED}>average of all 1,000</text>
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
