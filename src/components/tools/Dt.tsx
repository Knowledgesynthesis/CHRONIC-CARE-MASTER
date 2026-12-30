/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Trend, Key } from '@/components/care/Trend';
import { YearRing } from '@/components/care/YearRing';
import { Crowd } from '@/components/care/Crowd';
import { BodyMap } from '@/components/skin/BodyMap';
import { REGION_NAME } from '@/lib/body';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BODY, CHECKS, CLIMBS, DOSES, FOOT_NEXT, GRADES, INS, KIDNEY_DRUGS, LOWS, PTS, REG0, TRIALS, act, awareness, basalLog, basalPt, basalRight, bolus, carbRatio, clamp, corrFactor, cost, course, day, dueNow, eyeOf, footClass, footOf, glucagonDose, goalOf, gradeEye, guidePlan, gut, icodec, left, legacy, lightAt, lowAt, nextDose, nnt, relRisk, round, rules, screenPt, severeRisk, stepWeeks, sugarDose, summary, weeksAt, clock, egfrStage,
  type Act, type Check, type Climb, type Grade, type GProd, type InsId, type Light, type Move, type Pt, type Reg, type Trial,
} from '@/lib/clinical/dt';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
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
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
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
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ───────────── 1a. five years of visits ───────────── */
function Planner() {
  const [who, setWho] = useState(0); const p: Pt = PTS[who];
  const [regs, setRegs] = useState<Reg[]>([{ ...REG0 }]);
  const q = regs.length - 1; const vis = useMemo(() => course(p, regs), [p, regs]);
  const here = vis[q]; const reg = regs[q]; const said = useMemo(() => rules(p, here, reg), [p, here, reg]);
  const guide = useMemo(() => course(p, guidePlan(p, 20)), [p]);
  const reset = (i: number) => { setWho(i); setRegs([{ ...REG0 }]); };
  const set = (k: keyof Reg, v: number) => setRegs((rs) => rs.map((r, i) => (i === q ? { ...r, [k]: v } : r)));
  const goal = goalOf(p, q);
  const event = p.event && q === p.event.q ? p.event.text : null;
  return (
    <Frame id="t2d-planner" title="Five years of visits" sub="A teaching model of A1c, weight, kidney function, lows and cost. The sizes follow the trials and labels cited here, not one real person." src={['dt-ada9', 'dt-metformin', 'dt-jardiance', 'dt-ozempic', 'dt-grade']}>
      <Presets items={PTS.map((x, i) => ({ l: x.name, v: i }))} onPick={reset} label="Patient:" />
      <p className="mb-3 text-sm text-muted-foreground">{p.who} Goal A1c under {goal}%. {p.ascvd && 'Past heart attack. '}eGFR at the start {p.egfr}, urine albumin {p.uacr} mg/g.</p>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Stat label="Month" value={q * 3} />
        <Stat label="A1c, %" value={here.a1c.toFixed(1)} tone={here.a1c > goal ? AMBER : GREEN} />
        <Stat label="Weight, kg" value={here.kg.toFixed(1)} />
        <Stat label="eGFR" value={here.egfr} tone={here.egfr < 45 ? AMBER : undefined} />
        <Stat label="Lows this quarter" value={here.lows} tone={here.lows ? RED : undefined} />
      </div>
      <Trend h={210} x={[0, Math.max(8, q)]} y={[5.5, 11]} xLabel="Visits, one every 3 months" yLabel="A1c, %" title="A1c over five years of visits" band={{ lo: 5.5, hi: goal, label: `goal under ${goal}%` }} now={q}
        marks={p.event ? [{ t: p.event.q, label: p.event.hf ? 'heart failure' : 'frailty', hue: 350 }] : []}
        series={[{ name: 'guideline plan', pts: guide.slice(0, Math.max(9, q + 1)).map((v) => [v.q, v.a1c] as [number, number]), hue: 150, dash: true }, { name: 'your plan', pts: vis.map((v) => [v.q, v.a1c] as [number, number]), hue: 212, dots: true }]} />
      <Key items={[{ label: 'your plan', hue: 212 }, { label: 'a plan that follows the rules', hue: 150, dash: true }]} />
      {event && <div className="mt-3"><Verdict tone="warn" title="Something has changed">{event}</Verdict></div>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {DOSES.map((d) => (
          <div key={d.k}>
            <div className="mb-1 text-xs font-medium">{d.name}</div>
            <div className="flex flex-wrap gap-1">{d.opts.map((o) => <Chip key={o.v} on={reg[d.k] === o.v} onClick={() => set(d.k, o.v)}>{o.l}</Chip>)}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {said.map((r) => <Verdict key={r.text} tone={r.tone} title={r.text} />)}
        <div className="text-xs text-muted-foreground">Cost of this plan: {'$'.repeat(Math.max(1, Math.min(5, cost(reg))))} of 5. Insulin and a sulfonylurea are the cheap drugs that cause lows; the GLP-1 drugs cost most.</div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => setRegs((rs) => (rs.length >= 20 ? rs : [...rs, { ...rs[rs.length - 1] }]))} disabled={q >= 19}>Next visit (3 months)</Button>
        <Button variant="outline" onClick={() => setRegs((rs) => (rs.length > 1 ? rs.slice(0, -1) : rs))} disabled={q === 0}>Back</Button>
        <Button variant="ghost" onClick={() => reset(who)}><RotateCcw className="h-4 w-4" /> Start again</Button>
      </div>
    </Frame>
  );
}

/* ───────────── 1b. weekly climb ───────────── */
function GlpLadder() {
  const [id, setId] = useState('sema'); const c: Climb = CLIMBS.find((x) => x.id === id) ?? CLIMBS[0];
  const [sens, setSens] = useState(1); const [teen, setTeen] = useState(false);
  const [log, setLog] = useState<number[]>([c.steps[0]]);
  const top = teen && c.teen ? c.teen : c.steps[c.steps.length - 1];
  const allowed = c.steps.filter((s) => s <= top);
  const dose = log[log.length - 1]; const weeks = weeksAt(log); const g = useMemo(() => gut(log, allowed[allowed.length - 1], sens), [log, allowed, sens]);
  const here = g[g.length - 1]; const idx = allowed.indexOf(dose); const canUp = idx >= 0 && idx < allowed.length - 1 && weeks >= c.minWeeks;
  const pick = (v: string) => { setId(v); const k = CLIMBS.find((x) => x.id === v) ?? CLIMBS[0]; setLog([k.steps[0]]); };
  const add = (v: number) => setLog((l) => (l.length >= 36 ? l : [...l, v]));
  return (
    <Frame id="glp-ladder" title="The weekly climb" sub="Each step needs at least 4 weeks. The gut meter is a teaching model of the gut effects in the labels, not a prediction." src={['dt-ozempic', 'dt-trulicity', 'dt-mounjaro']}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Segmented label="Drug" value={id} options={CLIMBS.map((x) => ({ v: x.id, l: x.name }))} onChange={pick} />
        <Slider label="How easily the gut reacts" value={sens} min={0.6} max={1.6} step={0.1} onChange={setSens} hint="1.0 is the average person in the trials" />
      </div>
      {c.teen && <div className="mt-2"><Toggle label={`Age 10 to 17: stop at ${c.teen} mg`} on={teen} onChange={(v) => { setTeen(v); setLog((l) => l.map((x) => Math.min(x, v && c.teen ? c.teen : 99))); }} hint="The pediatric maximum in the label" /></div>}
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label="Week" value={g.length} />
        <Stat label="Dose, mg a week" value={dose || 'missed'} />
        <Stat label="Gut effect, 0 to 10" value={here.gut.toFixed(1)} tone={here.gut > 6 ? RED : here.gut > 3 ? AMBER : GREEN} />
      </div>
      <Trend h={190} x={[1, Math.max(12, g.length)]} y={[0, 10]} xLabel="Week" yLabel="Dose (share of the top) and gut effect" title="Dose and gut effect week by week"
        series={[{ name: 'dose', pts: log.map((d, i) => [i + 1, (d / allowed[allowed.length - 1]) * 10] as [number, number]), hue: 212 }, { name: 'gut', pts: g.map((x, i) => [i + 1, x.gut] as [number, number]), hue: 32, dots: true }]} />
      <Key items={[{ label: 'dose, as a share of the top dose', hue: 212 }, { label: 'nausea, loose stool, fullness', hue: 32 }]} />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {allowed.map((s) => <Chip key={s} on={dose === s} disabled={s > dose && !(canUp && s === allowed[idx + 1])} title={s > dose && !canUp ? `${c.minWeeks} weeks needed on this step first` : undefined} onClick={() => add(s)}>{s} mg</Chip>)}
        <Chip on={false} onClick={() => add(dose)}>Another week, same dose</Chip>
        <Chip on={false} onClick={() => add(0)}>Missed a week</Chip>
      </div>
      <div className="mt-3" aria-live="polite">
        {dose === 0 ? <Verdict tone="warn" title="Missed dose">{c.missed} The level falls by about half each week, so the gut effects come back on the next dose.</Verdict>
          : here.gut > 6 ? <Verdict tone="stop" title="Do not step up yet">Strong nausea or vomiting. Hold this dose, small low-fat meals, fluids, stop eating when full. Check creatinine if vomiting lasts days.</Verdict>
            : canUp ? <Verdict tone="ok" title={`Ready for ${allowed[idx + 1]} mg`}>{weeks} weeks at {dose} mg and the gut is settled. The earliest week for the top dose of {allowed[allowed.length - 1]} mg is week {stepWeeks(c, allowed[allowed.length - 1]) + 1}.</Verdict>
              : idx === allowed.length - 1 ? <Verdict tone="ok" title="Top dose">{teen && c.teen ? 'This is the pediatric maximum.' : 'Stay here while it works and is tolerated.'}</Verdict>
                : <Verdict tone="info" title={`${c.minWeeks - weeks} more week${c.minWeeks - weeks === 1 ? '' : 's'} at this dose`}>Four weeks is the shortest time on a step, not an instruction to climb.</Verdict>}
      </div>
      <Button className="mt-3" variant="ghost" onClick={() => setLog([c.steps[0]])}><RotateCcw className="h-4 w-4" /> Start again</Button>
    </Frame>
  );
}

/* ───────────── 1c. eGFR board ───────────── */
const LIGHT: Record<Light, { bg: string; word: string }> = { go: { bg: 'bg-emerald-500', word: 'full dose' }, cut: { bg: 'bg-amber-500', word: 'change the dose' }, stop: { bg: 'bg-rose-500', word: 'stop' } };
function EgfrDose() {
  const [egfr, setEgfr] = useState(52);
  return (
    <Frame id="egfr-dose" title="Every drug at this eGFR" sub="Move the slider and watch each drug change." src={['dt-metformin', 'dt-ada9', 'dt-ada11', 'dt-sitagliptin', 'dt-kerendia']}>
      <Slider label="eGFR, mL/min/1.73 m²" value={egfr} min={10} max={120} step={1} onChange={setEgfr} hint={`Stage ${egfrStage(egfr)}`} />
      <Presets items={[{ l: 'Normal, 95', v: 95 }, { l: 'Stage 3a, 50', v: 50 }, { l: 'Stage 3b, 38', v: 38 }, { l: 'Stage 4, 22', v: 22 }, { l: 'Stage 5, 12', v: 12 }]} onPick={setEgfr} />
      <svg viewBox="0 0 360 44" className="h-auto w-full" role="img" aria-label={`eGFR scale, now ${egfr}`}>
        <title>{`eGFR ${egfr}, stage ${egfrStage(egfr)}`}</title>
        {[[10, 15, 'hsl(350 60% 45%)'], [15, 30, 'hsl(12 70% 50%)'], [30, 45, 'hsl(38 85% 50%)'], [45, 60, 'hsl(48 85% 48%)'], [60, 120, 'hsl(150 55% 42%)']].map(([a, b, c]) => <rect key={String(a)} x={6 + ((Number(a) - 10) / 110) * 348} y={10} width={((Number(b) - Number(a)) / 110) * 348} height={12} fill={String(c)} opacity={0.85} />)}
        {[15, 20, 30, 45, 60, 90].map((v) => <g key={v}><line x1={6 + ((v - 10) / 110) * 348} x2={6 + ((v - 10) / 110) * 348} y1={8} y2={26} stroke="currentColor" strokeOpacity={0.5} /><text x={6 + ((v - 10) / 110) * 348} y={38} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{v}</text></g>)}
        <circle cx={6 + ((clamp(egfr, 10, 120) - 10) / 110) * 348} cy={16} r={7} fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth={2} />
      </svg>
      <ul className="mt-3 space-y-1.5" aria-live="polite">
        {KIDNEY_DRUGS.map((d) => { const b = lightAt(d, egfr); return (
          <li key={d.id} className="flex items-start gap-2 rounded-xl border p-2 text-sm">
            <span className={cn('mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full', LIGHT[b.light].bg)} aria-hidden />
            <span className="min-w-0"><span className="font-semibold">{d.name}</span> <span className="text-xs uppercase tracking-wide text-muted-foreground">{LIGHT[b.light].word}</span><br />{b.say}</span>
          </li>
        ); })}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">An SGLT2 inhibitor drops eGFR by a few points in the first weeks and then protects it: that dip is not a reason to stop. Potassium and creatinine are checked 4 weeks after finerenone starts or changes.</p>
    </Frame>
  );
}

/* ───────────── 1d. trials as people ───────────── */
function Proof() {
  const [id, setId] = useState('empareg'); const t: Trial = TRIALS.find((x) => x.id === id) ?? TRIALS[0];
  const [row, setRow] = useState(0); const r = t.rows[Math.min(row, t.rows.length - 1)];
  const spared = Math.max(0, r.off - r.on);
  return (
    <Frame id="heart-kidney-proof" title="What the trials buy, as people" sub="1,000 people like those in the trial, followed for its length." src={TRIALS.map((x) => x.src)}>
      <div className="flex flex-wrap gap-1.5">
        {TRIALS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => { setId(x.id); setRow(0); }}>{x.name}</Chip>)}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{t.drug} against {t.vs}. {t.n.toLocaleString('en-US')} people, {t.years === 1 ? 'counted over 1 year' : `median ${t.years} years`}. {t.note}</p>
      {t.rows.length > 1 && <div className="mt-2 flex flex-wrap gap-1.5">{t.rows.map((x, i) => <Chip key={x.what} on={i === Math.min(row, t.rows.length - 1)} onClick={() => setRow(i)}>{x.what}</Chip>)}</div>}
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label={`On ${t.drug.split(' ')[0]}, per 1,000`} value={r.on} tone={BLUE} />
        <Stat label={`On ${t.vs}, per 1,000`} value={r.off} tone={RED} />
        <Stat label="People treated to spare one event" value={spared ? nnt(r.on, r.off) : 'no gain'} tone={spared ? GREEN : undefined} />
      </div>
      <Crowd n={1000} title={`${r.what}: ${r.off} of 1,000 on ${t.vs}, ${r.on} on ${t.drug}`} groups={[{ count: r.on, label: `had it on ${t.drug.split(' ')[0]} and on ${t.vs}`, hue: 350 }, { count: spared, label: 'spared by the drug', hue: 150 }]} />
      <div className="mt-3" aria-live="polite">
        <Verdict tone={r.sure ? 'ok' : 'info'} title={r.ci}>
          {r.sure ? `Of 1,000 people, ${spared} were spared this over ${t.years === 1 ? 'a year' : `${t.years} years`}; the other ${r.on} had it anyway, and ${1000 - r.off} were never going to.` : 'The confidence interval crosses no difference, so this result does not prove a gain.'}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Gray figures are the people who had no event either way: most of the room. A drug cannot help them, which is why absolute numbers matter more than percentages.</p>
    </Frame>
  );
}

/* ───────────── 2a. a day of insulin ───────────── */
interface Shot { key: number; id: InsId; units: number; at: number }
const PLANS: { l: string; v: { shots: Shot[]; meals: { at: number; g: number }[] } }[] = [
  { l: 'Basal and 3 meals', v: { shots: [{ key: 1, id: 'glargine', units: 18, at: 21 }, { key: 2, id: 'rapid', units: 4, at: 6.75 }, { key: 3, id: 'rapid', units: 5, at: 12.25 }, { key: 4, id: 'rapid', units: 6, at: 18.25 }], meals: [{ at: 7, g: 45 }, { at: 12.5, g: 60 }, { at: 18.5, g: 70 }] } },
  { l: 'NPH and regular, twice', v: { shots: [{ key: 1, id: 'nph', units: 18, at: 7 }, { key: 2, id: 'regular', units: 7, at: 6.5 }, { key: 3, id: 'nph', units: 9, at: 21 }, { key: 4, id: 'regular', units: 5, at: 18 }], meals: [{ at: 7, g: 45 }, { at: 12.5, g: 60 }, { at: 18.5, g: 70 }] } },
  { l: 'Basal only, no meal doses', v: { shots: [{ key: 1, id: 'glargine', units: 32, at: 21 }], meals: [{ at: 7, g: 45 }, { at: 12.5, g: 60 }, { at: 18.5, g: 70 }] } },
  { l: 'Stacked corrections', v: { shots: [{ key: 1, id: 'glargine', units: 18, at: 21 }, { key: 2, id: 'rapid', units: 4, at: 6.75 }, { key: 3, id: 'rapid', units: 5, at: 12.25 }, { key: 4, id: 'rapid', units: 4, at: 14 }, { key: 5, id: 'rapid', units: 4, at: 15 }, { key: 6, id: 'rapid', units: 6, at: 18.25 }], meals: [{ at: 7, g: 45 }, { at: 12.5, g: 60 }, { at: 18.5, g: 70 }] } },
];
function Curves() {
  const [shots, setShots] = useState<Shot[]>(PLANS[0].v.shots);
  const [meals, setMeals] = useState(PLANS[0].v.meals);
  const [sel, setSel] = useState(2);
  const g = useMemo(() => day(shots.map((s) => ({ ...s })), meals, BODY), [shots, meals]);
  const s = useMemo(() => summary(g), [g]);
  const shot = shots.find((x) => x.key === sel) ?? shots[0];
  const put = (patch: Partial<Shot>) => setShots((xs) => xs.map((x) => (x.key === shot.key ? { ...x, ...patch } : x)));
  const addShot = () => setShots((xs) => { if (xs.length >= 7) return xs; const key = Math.max(0, ...xs.map((x) => x.key)) + 1; setSel(key); return [...xs, { key, id: 'rapid', units: 3, at: 15 }]; });
  const pick = (v: { shots: Shot[]; meals: { at: number; g: number }[] }) => { setShots(v.shots.map((x) => ({ ...x }))); setMeals(v.meals.map((x) => ({ ...x }))); setSel(v.shots[Math.min(1, v.shots.length - 1)].key); };
  const stack = useMemo(() => { const pts: [number, number][] = []; for (let h = 0; h <= 24; h += 0.25) pts.push([h, shots.reduce((a, d) => { let v = 0; for (let k = -1; k <= 1; k++) v += d.units * act(d.id, h - d.at + 24 * k); return a + v; }, 0)]); return pts; }, [shots]);
  const tdd = shots.reduce((a, x) => a + x.units, 0);
  return (
    <Frame id="insulin-curves" title="A day of insulin" sub="A teaching model of one adult's day: 24 hours of glucose under the insulin you choose. Sizes follow the action table and the 500 and 1,800 rules." src={['dt-ispadins', 'dt-msdins', 'dt-titrate']}>
      <Presets items={PLANS} onPick={pick} label="Plan:" />
      <Trend h={200} x={[0, 24]} y={[40, 320]} xTicks={[0, 4, 8, 12, 16, 20, 24]} fmtX={(v) => (v % 24 === 0 ? '12a' : v === 12 ? '12p' : v > 12 ? `${v - 12}p` : `${v}a`)} xLabel="Clock" yLabel="Glucose, mg/dL" title="Glucose through the day"
        band={{ lo: 70, hi: 180, label: 'in range' }} series={[{ name: 'glucose', pts: g, hue: 350 }]} marks={meals.map((m) => ({ t: m.at, label: `${m.g} g`, hue: 32 }))} />
      <Trend h={150} x={[0, 24]} y={[0, Math.max(2.5, ...stack.map((p) => p[1])) * 1.1]} xTicks={[0, 4, 8, 12, 16, 20, 24]} fmtX={(v) => (v % 24 === 0 ? '12a' : v === 12 ? '12p' : v > 12 ? `${v - 12}p` : `${v}a`)} xLabel="Clock" yLabel="Insulin acting, units/h" title="Insulin acting through the day"
        series={[{ name: 'all insulin', pts: stack, hue: 212 }, ...shots.map((d) => ({ name: `s${d.key}`, hue: INS[d.id].hue, faint: true, pts: stack.map(([h]) => { let v = 0; for (let k = -1; k <= 1; k++) v += d.units * act(d.id, h - d.at + 24 * k); return [h, v] as [number, number]; }) }))]} />
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Time in range" value={`${s.tir}%`} tone={s.tir >= 70 ? GREEN : AMBER} />
        <Stat label="Time under 70" value={`${s.below}%`} tone={s.below > 4 ? RED : GREEN} />
        <Stat label="Lowest" value={`${Math.round(s.min[1])} at ${clock(s.min[0])}`} tone={s.min[1] < 70 ? RED : undefined} />
        <Stat label="Units a day" value={tdd.toFixed(1)} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {shots.map((x) => <Chip key={x.key} on={x.key === sel} onClick={() => setSel(x.key)}>{x.units} u {INS[x.id].name.split(' ')[0]} at {clock(x.at)}</Chip>)}
        <Chip on={false} onClick={addShot}>+ add a dose</Chip>
        {shots.length > 1 && <Chip on={false} onClick={() => setShots((xs) => { const left = xs.filter((x) => x.key !== shot.key); setSel(left[0].key); return left; })}>remove this one</Chip>}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Segmented label="Insulin" value={shot.id} options={(Object.keys(INS) as InsId[]).map((k) => ({ v: k, l: INS[k].name.split(' ')[0] }))} onChange={(v) => put({ id: v })} />
        <Slider label="Units" value={shot.units} min={0} max={60} step={1} unit=" units" onChange={(v) => put({ units: v })} />
        <Slider label="Time of the dose" value={shot.at} min={0} max={23.75} step={0.25} onChange={(v) => put({ at: v })} hint={clock(shot.at)} />
        <Slider label="Carbohydrate at breakfast" value={meals[0]?.g ?? 0} min={0} max={120} step={5} unit=" g" onChange={(v) => setMeals((ms) => ms.map((m, i) => (i === 0 ? { ...m, g: v } : m)))} />
      </div>
      <div className="mt-3 text-sm" aria-live="polite">
        <Verdict tone={s.below > 4 ? 'stop' : s.tir >= 70 ? 'ok' : 'warn'} title={`${INS[shot.id].name}: ${INS[shot.id].say}`}>
          {s.below > 4 ? `Glucose spends ${s.below}% of the day under 70, lowest ${Math.round(s.min[1])} mg/dL at ${clock(s.min[0])}. Look at which curve is highest then, and lower that dose.`
            : s.tir >= 70 ? `In range ${s.tir}% of the day, peak ${Math.round(s.max[1])} mg/dL at ${clock(s.max[0])}.` : `In range ${s.tir}%, peak ${Math.round(s.max[1])} mg/dL at ${clock(s.max[0])}. The gap sits where the orange meal mark has no blue curve under it.`}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The model gives this body a correction factor of {BODY.cf} mg/dL per unit and a carb ratio of 1 unit for {BODY.icr} g, which is what the 1,800 and 500 rules give at {BODY.need * 2} units a day. Dawn hours need about a quarter more insulin.</p>
    </Frame>
  );
}

/* ───────────── 2b. titrating basal ───────────── */
const MOVES: { v: Move; l: string }[] = [{ v: 'up2', l: '+2 units' }, { v: 'same', l: 'no change' }, { v: 'down2', l: '-2 units' }, { v: 'down20', l: 'cut 10 to 20%' }, { v: 'meals', l: 'stop raising: treat the meals' }];
function BasalTitrate() {
  const [seed, setSeed] = useState(1); const b = useMemo(() => basalPt(seed), [seed]);
  const [dose, setDose] = useState(10); const [turn, setTurn] = useState(0); const [said, setSaid] = useState<Move | null>(null);
  const [score, setScore] = useState({ n: 0, ok: 0 }); const [hist, setHist] = useState<[number, number][]>([]);
  const log = useMemo(() => basalLog(b, dose, seed, turn), [b, dose, seed, turn]);
  const right = useMemo(() => basalRight(b, dose, log), [b, dose, log]);
  const mean = log.fast.reduce((a, v) => a + v, 0) / log.fast.length;
  const answer = (m: Move) => { if (said) return; setSaid(m); setScore((s) => ({ n: s.n + 1, ok: s.ok + (m === right.move ? 1 : 0) })); };
  const ahead = () => { setHist((h) => [...h, [turn, mean]]); setDose((d) => nextDose(d, right.move)); setTurn((t) => t + 1); setSaid(null); };
  const fresh = () => { setSeed((s) => s + 1); setDose(10); setTurn(0); setSaid(null); setHist([]); };
  const start = { lo: Math.round(b.kg * 0.1), hi: Math.round(b.kg * 0.2) };
  return (
    <Frame id="basal-titrate" title="Titrating basal insulin" sub="A new fasting log every 3 days. Say what you would do, then see the rule. The logs are generated, not real patient data." src={['dt-titrate', 'dt-ada9']}>
      <p className="text-sm text-muted-foreground">{b.name}, {b.kg} kg, type 2 diabetes on metformin and an SGLT2 inhibitor. A start of 10 units, or 0.1 to 0.2 unit/kg, would be {start.lo} to {start.hi} units. Goal fasting 80 to 130 mg/dL.</p>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Day" value={turn * 3} />
        <Stat label="Glargine, units" value={dose} />
        <Stat label="Unit/kg" value={round(dose / b.kg, 2).toFixed(2)} tone={dose / b.kg > 0.5 ? RED : undefined} />
        <Stat label="Mean fasting" value={Math.round(mean)} tone={mean > 130 ? AMBER : mean < 80 ? RED : GREEN} />
      </div>
      <div className="mb-3 overflow-x-auto"><table className="w-full min-w-0 text-sm"><tbody>
        <tr><th scope="row" className="py-1 pr-2 text-left font-medium">Fasting, 3 mornings</th><td className="tabular-nums">{log.fast.map((v, i) => <span key={i} className={cn('mr-2 inline-block', v < 70 && 'font-bold text-rose-600 dark:text-rose-400', v > 130 && 'text-amber-700 dark:text-amber-300')}>{v}</span>)}</td></tr>
        <tr><th scope="row" className="py-1 pr-2 text-left font-medium">Bedtime, last night</th><td className="tabular-nums">{log.bed}</td></tr>
        <tr><th scope="row" className="py-1 pr-2 text-left font-medium">3 AM, when checked</th><td className={cn('tabular-nums', log.night < 70 && 'font-bold text-rose-600 dark:text-rose-400')}>{log.night}</td></tr>
        <tr><th scope="row" className="py-1 pr-2 text-left font-medium">Fall from bedtime to morning</th><td className="tabular-nums">{Math.round(log.bed - mean)} mg/dL</td></tr>
      </tbody></table></div>
      <Guess q={{ seed, guess: said, n: score.n, ok: score.ok, answer: (g: Move) => answer(g), next: () => undefined }} options={MOVES} right={right.move} ask="What do you do with the basal dose?" />
      {said && <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={said === right.move ? 'ok' : 'warn'} title={said === right.move ? 'Right' : `The rule says: ${MOVES.find((m) => m.v === right.move)?.l}`}>{right.why}</Verdict>
        {right.move === 'meals' && <p className="text-sm">Add a GLP-1 based drug if there is none, or 4 units of rapid insulin at the largest meal (or 10% of the basal dose), and take the same amount off basal if A1c is under 8%. See <Go id="dm-drugs">type 2 drugs</Go>.</p>}
      </div>}
      {hist.length > 1 && <div className="mt-3"><Trend h={160} x={[0, Math.max(6, turn)]} y={[60, 240]} xLabel="Check, one every 3 days" yLabel="Mean fasting, mg/dL" title="Mean fasting glucose over the titration" band={{ lo: 80, hi: 130, label: 'goal' }} series={[{ name: 'fasting', pts: [...hist, [turn, mean]], hue: 212, dots: true }]} /></div>}
      <div className="mt-3 rounded-xl border p-2 text-sm">
        <span className="font-semibold">If this dose moved to weekly insulin: </span>
        icodec {icodec(dose).first} units in the first week only, then {icodec(dose).then} units a week ({dose} x 7, rounded to 10; the first week is multiplied by 1.5). Adults with type 2 diabetes, and children from age 10; never type 1.
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={ahead} disabled={!said || right.move === 'meals'}>Apply the rule, 3 days on</Button>
        <Next onClick={fresh} />
      </div>
    </Frame>
  );
}

/* ───────────── 2c. bolus math ───────────── */
function BolusMath() {
  const [tdd, setTdd] = useState(40); const [carbs, setCarbs] = useState(60); const [gl, setGl] = useState(240); const [target, setTarget] = useState(120);
  const [last, setLast] = useState(0); const [since, setSince] = useState(2); const [half, setHalf] = useState(false); const [young, setYoung] = useState(false);
  const r = bolus({ tdd, ratioRule: young ? 330 : 500, corrRule: young ? 1500 : 1800, carbs, glucose: gl, target, last, since, step: half ? 0.5 : 1 });
  const units = Math.max(0, Math.min(30, r.dose));
  return (
    <Frame id="bolus-math" title="The mealtime dose" sub="Carbohydrate, correction and the insulin still working." src={['dt-ispadins']}>
      <Presets items={[{ l: 'Adult, 40 u/day', v: { tdd: 40, young: false, half: false } }, { l: 'Teen, 60 u/day', v: { tdd: 60, young: false, half: true } }, { l: 'Preschool, 8 u/day', v: { tdd: 8, young: true, half: true } }]} onPick={(v) => { setTdd(v.tdd); setYoung(v.young); setHalf(v.half); }} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="Units a day in total" value={tdd} min={4} max={120} step={1} unit=" units" onChange={setTdd} />
        <Slider label="Carbohydrate in this meal" value={carbs} min={0} max={150} step={5} unit=" g" onChange={setCarbs} />
        <Slider label="Glucose now" value={gl} min={60} max={400} step={5} unit=" mg/dL" onChange={setGl} />
        <Slider label="Target" value={target} min={90} max={180} step={10} unit=" mg/dL" onChange={setTarget} />
        <Slider label="Units in the last dose" value={last} min={0} max={15} step={0.5} unit=" units" onChange={setLast} />
        <Slider label="Hours since that dose" value={since} min={0} max={6} step={0.25} unit=" h" onChange={setSince} />
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Toggle label="Pen with half units" on={half} onChange={setHalf} hint="Rounds to 0.5 instead of 1" />
        <Toggle label="Preschool child" on={young} onChange={setYoung} hint="330 and 1,500 rules instead of 500 and 1,800" />
      </div>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="1 unit covers" value={`${round(r.icr, 1)} g`} />
        <Stat label="1 unit lowers" value={`${Math.round(r.cf)} mg/dL`} />
        <Stat label="Still working" value={`${round(r.iob, 1)} u (${Math.round(left('rapid', since) * 100)}%)`} tone={r.iob > 0.5 ? AMBER : undefined} />
        <Stat label="Give" value={`${r.dose} u`} tone={BLUE} />
      </div>
      <svg viewBox="0 0 360 120" className="h-auto w-full" role="img" aria-label={`Syringe showing ${r.dose} units of ${Math.min(30, Math.max(10, Math.ceil(units / 10) * 10))}`}>
        <title>{`Syringe drawn to ${r.dose} units`}</title>
        {(() => { const cap = units > 20 ? 50 : units > 10 ? 30 : 10; const x0 = 24, x1 = 318, w = x1 - x0; const fill = (Math.min(units, cap) / cap) * w;
          return (<g>
            <rect x={x0} y={34} width={w} height={26} rx={4} fill="none" stroke="currentColor" strokeOpacity={0.6} />
            <rect x={x0} y={34} width={fill} height={26} rx={4} fill={BLUE} opacity={0.75} />
            <rect x={x1} y={40} width={16} height={14} rx={2} fill="currentColor" fillOpacity={0.35} />
            <line x1={x1 + 16} x2={352} y1={47} y2={47} stroke="currentColor" strokeWidth={2} />
            <rect x={x0 - 14} y={30} width={14} height={34} rx={2} fill="currentColor" fillOpacity={0.3} />
            {Array.from({ length: cap / (cap > 10 ? 5 : 1) + 1 }, (_, i) => { const v = i * (cap > 10 ? 5 : 1); const x = x0 + (v / cap) * w; return <g key={v}><line x1={x} x2={x} y1={60} y2={68} stroke="currentColor" strokeOpacity={0.5} /><text x={x} y={80} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{v}</text></g>; })}
            <text x={x0} y={24} fontSize={11} className="fill-current font-semibold">{r.dose} units{units >= cap ? ' (over the barrel)' : ''}</text>
            <text x={x0} y={100} fontSize={10} className="fill-current text-muted-foreground">{`${round(r.meal, 2)} u for ${carbs} g + ${round(r.corr, 2)} u correction${r.corr > 0 && r.iob > 0 ? ` - ${round(Math.min(r.iob, r.corr), 2)} u still working` : ''}`}</text>
            <text x={x0} y={114} fontSize={10} className="fill-current text-muted-foreground">{`= ${round(r.raw, 2)} u, rounded to ${r.dose}`}</text>
          </g>); })()}
      </svg>
      <div className="mt-2" aria-live="polite">
        {gl < 70 ? <Verdict tone="stop" title="Treat the low first">At {gl} mg/dL, give {sugarDose(60, false)} g of fast sugar, wait 15 minutes, then eat and dose for the food alone.</Verdict>
          : r.corr > 0 && r.iob >= r.corr ? <Verdict tone="warn" title="The last dose already covers this high">{round(r.iob, 1)} units are still working, which is more than the {round(r.corr, 1)} units the correction asks for. Give the meal insulin only and look again in 2 hours.</Verdict>
            : r.corr < 0 ? <Verdict tone="info" title="Below target, so the correction is negative">{Math.round(gl)} is under {target}: the dose for the food is cut by {round(-r.corr, 2)} units.</Verdict>
              : <Verdict tone="ok" title={`Give ${r.dose} units, 10 to 15 minutes before eating`}>Check again in 2 hours. If the value 2 hours after meals is high day after day, change the carb ratio, not this one dose.</Verdict>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Rules of thumb: carb ratio {young ? 330 : 500} ÷ {tdd} = {round(carbRatio(tdd, young ? 330 : 500), 1)} g per unit; correction {young ? 1500 : 1800} ÷ {tdd} = {Math.round(corrFactor(tdd, young ? 1500 : 1800))} mg/dL per unit. A week of logs beats both.</p>
    </Frame>
  );
}

/* ───────────── 2d. sites ───────────── */
const SITES = ['abdomen', 'thighF', 'armB', 'buttocks'] as const;
const SITE_FACT: Record<string, string> = { abdomen: 'Fastest and steadiest. Avoid 2 inches (5 cm) around the navel.', thighF: 'Slower than the belly, and slower still if the person then walks or runs.', armB: 'Middle speed; hard to pinch alone, so use a 4 mm needle.', buttocks: 'Slowest and steadiest; the usual site for babies and toddlers.' };
function SiteMap() {
  const [used, setUsed] = useState<Record<string, number>>({ abdomen: 9, thighF: 1 });
  const [age, setAge] = useState<'infant' | 'child' | 'adult'>('adult');
  const [rotate, setRotate] = useState(false);
  const marks = useMemo(() => { const m: Record<string, number> = {}; for (const k of Object.keys(used)) m[k] = clamp(used[k] / 10, 0, 1); return m; }, [used]);
  const total = Object.values(used).reduce((a, v) => a + v, 0);
  const lump = Object.entries(used).filter(([, v]) => v >= 7).map(([k]) => REGION_NAME[k] ?? k);
  const tap = (id: string) => { if (!(SITES as readonly string[]).includes(id)) return; setUsed((u) => ({ ...u, [id]: Math.min(12, (u[id] ?? 0) + 1) })); };
  const week = (): Record<string, number> => ({ abdomen: 2, thighF: 2, armB: 2, buttocks: 1 });
  return (
    <Frame id="site-map" title="Where the insulin goes" sub="Tap the belly, thighs, arms or buttocks to inject there. Ten in the same place builds a lump." src={['dt-lumps', 'dt-ispadins']}>
      <Segmented label="Body" value={age} options={[{ v: 'infant', l: 'baby' }, { v: 'child', l: 'child' }, { v: 'adult', l: 'adult' }]} onChange={setAge} />
      <div className="mt-2"><BodyMap age={age} hue="red" title="Injection sites, front and back" marks={marks} onPick={tap} chosen={Object.keys(used).filter((k) => (used[k] ?? 0) > 0)} /></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SITES.map((k) => <Stat key={k} label={REGION_NAME[k] ?? k} value={`${used[k] ?? 0} shots`} tone={(used[k] ?? 0) >= 7 ? RED : (used[k] ?? 0) >= 4 ? AMBER : undefined} />)}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="soft" onClick={() => { setUsed(week()); setRotate(true); }}>Fill a week by rotating</Button>
        <Button variant="outline" onClick={() => { setUsed({}); setRotate(false); }}><RotateCcw className="h-4 w-4" /> Clear</Button>
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {lump.length ? <Verdict tone="stop" title={`A lump is forming: ${lump.join(' and ')}`}>Insulin leaves a lump slowly and unevenly: aspart peaks about 25% lower there. Stop using it, move to healthy skin, and cut the dose, often by more than 20%, with closer checks for some days.</Verdict>
          : rotate || total >= 6 ? <Verdict tone="ok" title="Spread out, as it should be">All four areas are in use. Keep at least 1 cm, about a finger width, between injections and use a new needle each time.</Verdict>
            : <Verdict tone="info" title="Tap a site to inject">Try ten shots in the same place and watch what happens.</Verdict>}
        <p className="text-sm">{SITE_FACT[Object.entries(used).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'abdomen']}</p>
      </div>
      <Bullets items={[
        '4 mm pen needle for children and adults; pinch a fold only under age 6 or in very thin adults.',
        'A new needle each time: a reused one is blunt and can block the pen.',
        'Feel every site at least once a year, and whenever the dose keeps climbing.',
        'Pump and sensor sites need the same rotation; change a pump set every 2 to 3 days.',
      ]} />
    </Frame>
  );
}

/* ───────────── 3a. a low, live ───────────── */
const ACTS: { v: Act; l: string }[] = [{ v: 'sugar', l: 'fast sugar' }, { v: 'choc', l: 'chocolate bar' }, { v: 'glucagon', l: 'glucagon' }, { v: 'insulin', l: 'insulin' }];
function LowNow() {
  const [who, setWho] = useState(0); const c = LOWS[who];
  const k = useClock({ rate: 4, max: 60 });
  const [acts, setActs] = useState<{ a: Act; m: number; g: number }[]>([]);
  const g = lowAt(c, acts, k.t);
  const pts = useMemo(() => { const out: [number, number][] = []; for (let m = 0; m <= Math.max(1, k.t); m += 0.5) out.push([m, lowAt(c, acts, m)]); return out; }, [c, acts, k.t]);
  const dose = sugarDose(c.kg, c.aid);
  const take = (a: Act) => setActs((x) => (x.length >= 6 || x.some((y) => y.a === a && Math.abs(y.m - k.t) < 0.5) ? x : [...x, { a, m: round(k.t, 1), g: dose }]));
  const reset = (i: number) => { setWho(i); setActs([]); k.reset(); };
  const gave = (a: Act) => acts.filter((x) => x.a === a).length;
  const late = acts.length ? Math.round(acts[0].m) : null;
  const msg = (): { tone: 'ok' | 'warn' | 'stop' | 'info'; title: string; body: string } => {
    if (gave('insulin')) return { tone: 'stop', title: 'Never insulin', body: 'Insulin lowers glucose further. This is the mistake that kills people during a low, which is why helpers are told the pen is not the answer.' };
    if (c.out && gave('sugar') + gave('choc') > 0 && !gave('glucagon')) return { tone: 'stop', title: 'Nothing by mouth', body: 'He does not answer, so food or drink can go into his lungs. Lay him on his side, give glucagon and call 911.' };
    if (c.out && gave('glucagon')) return { tone: 'ok', title: 'Right: glucagon and 911', body: 'The liver releases glucose within minutes. If there is no response after 15 minutes, a second dose from a new device. When he wakes: sugar, then food, and expect nausea.' };
    if (gave('choc')) return { tone: 'warn', title: 'Too slow', body: 'Fat in chocolate, ice cream or peanut butter slows the sugar down. Watch how late the line turns. Chocolate is for afterwards, not first.' };
    if (gave('sugar') >= 1 && g < 70 && k.t - acts[acts.length - 1].m >= 15) return { tone: 'warn', title: 'Still under 70 after 15 minutes: repeat', body: `Another ${dose} g, then check again in 15 minutes. Repeating is part of the rule, not a failure.` };
    if (gave('sugar') >= 1 && g >= 80) return { tone: 'ok', title: 'Up again', body: `${dose} g did the work${late !== null ? `, given at minute ${late}` : ''}. Now a snack or the meal if the next one is more than an hour away, and then ask what caused it.` };
    if (g < 54) return { tone: 'stop', title: `Level 2: ${g} mg/dL`, body: 'Under 54 the brain is short of fuel. Treat now; do not wait for the next sensor reading.' };
    if (g < 70) return { tone: 'warn', title: `Level 1: ${g} mg/dL`, body: `${dose} g of fast sugar${c.aid ? ', the smaller amount because the pump has already cut insulin' : ''}, then check in 15 minutes.` };
    return { tone: 'info', title: `${g} mg/dL and falling`, body: 'Press Run and act when you think it is time. Waiting has a cost.' };
  };
  const m = msg();
  return (
    <Frame id="low-now" title="A low, minute by minute" sub="A teaching model of one falling glucose; the rise after sugar follows the 15 g rule, not measured data." src={['dt-ada6', 'dt-ispadhypo', 'dt-merck']}>
      <Presets items={LOWS.map((x, i) => ({ l: x.name, v: i }))} onPick={reset} label="Scene:" />
      <p className="mb-2 text-sm text-muted-foreground">{c.text} {c.kg} kg{c.aid ? ', automated insulin delivery' : ''}.</p>
      <Trend h={200} x={[0, 60]} y={[20, 200]} xLabel="Minutes" yLabel="Glucose, mg/dL" title="Glucose minute by minute" band={{ lo: 70, hi: 180, label: 'in range' }} now={k.t}
        marks={acts.slice(0, 5).map((x) => ({ t: x.m, label: x.a === 'sugar' ? `${x.g} g` : x.a === 'choc' ? 'chocolate' : x.a, hue: x.a === 'insulin' ? 350 : 212 }))}
        series={[{ name: 'glucose', pts, hue: 350 }, { name: '54', pts: [[0, 54], [60, 54]], hue: 20, dash: true, faint: true }]} />
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label="Minute" value={Math.round(k.t)} />
        <Stat label="Glucose" value={g} tone={g < 54 ? RED : g < 70 ? AMBER : GREEN} />
        <Stat label="Level" value={g < 54 ? '2' : g < 70 ? '1' : c.out && g < 80 ? '3' : 'none'} />
      </div>
      <PlayBar c={k} label="Run the scene" />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ACTS.map((a) => <Chip key={a.v} on={false} onClick={() => take(a.v)}>{a.v === 'sugar' ? `${dose} g fast sugar` : a.l}</Chip>)}
        <Chip on={false} onClick={() => setActs([])}>undo all</Chip>
      </div>
      <div className="mt-3" aria-live="polite"><Verdict tone={m.tone} title={m.title}>{m.body}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 3b. the alarm threshold ───────────── */
function AwareLab() {
  const [lows, setLows] = useState<number[]>([0, 2, 3, 3, 2, 0, 0, 0]);
  const line = useMemo(() => awareness(lows), [lows]);
  const now = line[line.length - 1]; const quiet = (() => { let n = 0; for (let i = lows.length - 1; i >= 0 && lows[i] === 0; i--) n++; return n; })();
  const set = (i: number, v: number) => setLows((l) => l.map((x, j) => (j === i ? v : x)));
  return (
    <Frame id="aware-lab" title="Where the alarm rings" sub="A teaching model of the threshold at which warning symptoms start: lows push it down, quiet weeks bring it back." src={['dt-cryer', 'dt-cryer2', 'dt-ada6']}>
      <Trend h={210} x={[0, lows.length]} y={[36, 70]} xLabel="Week" yLabel="Glucose at which the alarm rings, mg/dL" title="Alarm threshold week by week"
        band={{ lo: 36, hi: 50, label: 'brain affected first' }}
        series={[{ name: 'alarm', pts: line.map((v, i) => [i, v] as [number, number]), hue: 350, dots: true }, { name: 'healthy', pts: [[0, 62], [lows.length, 62]], hue: 150, dash: true }]} />
      <Key items={[{ label: 'where this person feels a low', hue: 350 }, { label: 'where most people feel one, about 60', hue: 150, dash: true }]} />
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label="Alarm now" value={`${now} mg/dL`} tone={now < 50 ? RED : now < 57 ? AMBER : GREEN} />
        <Stat label="Weeks without a low" value={quiet} />
        <Stat label="Risk of a severe low" value={`${severeRisk(now)}x`} tone={severeRisk(now) > 3 ? RED : undefined} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {lows.map((v, i) => <Slider key={i} label={`Week ${i + 1}: lows under 70`} value={v} min={0} max={5} step={1} onChange={(x) => set(i, x)} />)}
      </div>
      <Presets items={[{ l: 'A rough month, then care', v: [0, 2, 3, 3, 2, 0, 0, 0] }, { l: 'Lows every week', v: [2, 2, 2, 2, 2, 2, 2, 2] }, { l: 'Three careful weeks', v: [4, 4, 0, 0, 0, 0, 0, 0] }, { l: 'No lows at all', v: [0, 0, 0, 0, 0, 0, 0, 0] }]} onPick={setLows} label="Pattern:" />
      <div className="mt-3" aria-live="polite">
        <Verdict tone={now < 50 ? 'stop' : now < 57 ? 'warn' : 'ok'} title={now < BRAIN_LINE ? 'The brain now goes first' : now < 57 ? 'The warning has moved down' : 'Warning intact'}>
          {now < BRAIN_LINE ? `Symptoms would not start until ${now} mg/dL, below the level at which thinking is already impaired. The person becomes confused before they feel anything, which is how a level 3 event happens.`
            : now < 57 ? `Symptoms start at ${now} rather than about 60. Avoiding every low for 2 to 3 weeks restores it in most people: raise the goals for those weeks, set the sensor alarm at 80, and treat early.`
              : `Symptoms start near the usual ${now} mg/dL. ${quiet >= 3 ? `${quiet} quiet weeks did that.` : 'Keep it that way: every low moves it down.'}`}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Sleep and hard exercise shift the threshold the same way for a day or two. Impaired awareness raises the risk of a severe low about sixfold, and defective counterregulation far more.</p>
    </Frame>
  );
}
const BRAIN_LINE = 50;

/* ───────────── 3c. which glucagon ───────────── */
const PRODS: { v: GProd; l: string }[] = [{ v: 'nasal', l: 'nasal powder 3 mg' }, { v: 'gvoke', l: 'ready pen (Gvoke)' }, { v: 'dasi', l: 'dasiglucagon (Zegalogue)' }, { v: 'kit', l: 'powder kit to mix' }];
function GlucagonPick() {
  const [age, setAge] = useState(8); const [kg, setKg] = useState(26); const [p, setP] = useState<GProd>('gvoke');
  const r = glucagonDose(p, age, kg);
  return (
    <Frame id="glucagon-pick" title="Which glucagon, which dose" sub="Age, weight and product decide." src={['dt-baqsimi', 'dt-gvoke', 'dt-zegalogue', 'dt-ispadhypo']}>
      <Presets items={[{ l: 'Baby, 1 year, 10 kg', v: { age: 1, kg: 10 } }, { l: 'Child, 8 years, 26 kg', v: { age: 8, kg: 26 } }, { l: 'Teen, 14 years, 60 kg', v: { age: 14, kg: 60 } }, { l: 'Adult, 58 years, 81 kg', v: { age: 58, kg: 81 } }]} onPick={(v) => { setAge(v.age); setKg(v.kg); }} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Slider label="Age" value={age} min={0} max={80} step={1} unit=" years" onChange={setAge} />
        <Slider label="Weight" value={kg} min={5} max={130} step={1} unit=" kg" onChange={setKg} />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">{PRODS.map((x) => <Chip key={x.v} on={p === x.v} onClick={() => setP(x.v)}>{x.l}</Chip>)}</div>
      <div className="my-3 grid grid-cols-2 gap-2">
        <Stat label="Dose" value={r.ok ? r.dose : 'not labeled'} tone={r.ok ? GREEN : RED} />
        <Stat label="Second dose if no answer" value={r.ok ? 'after 15 minutes, new device' : 'none'} />
      </div>
      <div aria-live="polite"><Verdict tone={r.ok ? 'ok' : 'stop'} title={r.why}>
        {r.ok ? 'Lay the person on one side. Give it, call 911, stay with them. When they wake: fast sugar, then food. Nausea and vomiting are common afterwards.' : 'Pick a product that covers this age and weight, or use what the kit holds while the ambulance is called.'}
      </Verdict></div>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[300px] text-left text-sm">
        <thead><tr className="border-b"><th scope="col" className="py-1 pr-2">Product</th><th scope="col" className="py-1 pr-2">Covers</th><th scope="col" className="py-1">Dose for this person</th></tr></thead>
        <tbody>{PRODS.map((x) => { const q = glucagonDose(x.v, age, kg); return <tr key={x.v} className="border-b last:border-0"><th scope="row" className="py-1 pr-2 text-left font-normal">{x.l}</th><td className="py-1 pr-2 text-xs text-muted-foreground">{x.v === 'nasal' ? 'from age 1' : x.v === 'gvoke' ? 'from age 2' : x.v === 'dasi' ? 'from 20 kg' : 'any, if mixed in time'}</td><td className={cn('py-1', !q.ok && 'text-muted-foreground')}>{q.ok ? q.dose.split(',')[0] : 'not labeled'}</td></tr>; })}</tbody>
      </table></div>
      <p className="mt-2 text-xs text-muted-foreground">Guidelines prefer a form that needs no mixing: under stress, a kit is often prepared wrongly or not at all. Glucagon works through the liver, so it does less after a long fast or heavy drinking. Check the expiry date once a year.</p>
    </Frame>
  );
}

/* ───────────── 4a. the year of checks ───────────── */
function ScreenRing() {
  const [seed, setSeed] = useState(1); const p = useMemo(() => screenPt(seed), [seed]);
  const [picked, setPicked] = useState<Check | undefined>(undefined);
  const due = useMemo(() => dueNow(p), [p]);
  const items = CHECKS.map((c) => ({ id: c.id, label: c.name, hue: c.hue, months: due[c.id].months }));
  const month = new Date().getMonth();
  return (
    <Frame id="screen-ring" title="This person's year of checks" sub="A new patient each time. Tap a ring to see why." src={['dt-ada12', 'dt-ada11', 'dt-msdchild', 'dt-ada4']}>
      <p className="text-sm text-muted-foreground">{p.name}, {p.age} years old, type {p.type} diabetes for {p.years === 0 ? 'less than a year' : `${p.years} year${p.years === 1 ? '' : 's'}`}. {p.age < 18 ? (p.puberty ? 'Puberty has started. ' : 'Before puberty. ') : ''}{p.dr ? 'Retinopathy was found before. ' : ''}{p.goal ? 'Glucose at goal.' : 'Above goal.'}</p>
      <YearRing items={items} now={month} title={`Checks due for ${p.name} over a year`} onPick={(id) => setPicked(id === picked ? undefined : (id as Check))} picked={picked} />
      <ul className="space-y-1.5">
        {CHECKS.map((c) => { const d = due[c.id]; return (
          <li key={c.id}>
            <button type="button" aria-pressed={picked === c.id} onClick={() => setPicked(picked === c.id ? undefined : c.id)} className={cn('flex w-full items-start gap-2 rounded-xl border p-2 text-left text-sm', picked === c.id && 'border-primary bg-primary/5')}>
              <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: `hsl(${c.hue} 68% 50%)` }} aria-hidden />
              <span className="min-w-0"><span className="font-semibold">{c.name}</span>{' '}<span className={cn('text-xs uppercase tracking-wide', d.due ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted-foreground')}>{d.due ? `${d.months.length} time${d.months.length === 1 ? '' : 's'} this year` : 'not yet'}</span><br /><span className="text-muted-foreground">{d.why}</span></span>
            </button>
          </li>
        ); })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2"><Next onClick={() => { setSeed((s) => s + 1); setPicked(undefined); }} /></div>
      <p className="mt-2 text-xs text-muted-foreground">Type 2 diabetes starts every check at diagnosis, because it has often been silent for years. Type 1 waits 5 years in an adult, or in a child until puberty or age 10 to 11 with 2 to 5 years of diabetes. Blood pressure is measured at every visit, so it has no ring here.</p>
    </Frame>
  );
}

/* ───────────── 4b. reading a retina ───────────── */
function dots(seed: number, n: number, cx: number, cy: number, r: number) {
  let s = (seed * 2654435761) % 2147483647; const next = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  return Array.from({ length: Math.max(0, Math.min(26, n)) }, () => { const a = next() * Math.PI * 2; const d = Math.sqrt(next()) * r; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9] as [number, number]; });
}
function Fundus({ eye, seed, show }: { eye: ReturnType<typeof eyeOf>; seed: number; show: boolean }) {
  const cx = 180, cy = 125, R = 112; const disc: [number, number] = [255, 118];
  const quad = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return (
    <svg viewBox="0 0 360 250" className="h-auto w-full" role="img" aria-label="Schematic view of the back of the eye">
      <title>{`Schematic retina: ${show ? GRADES[gradeEye(eye).g].name : 'grade hidden'}`}</title>
      <circle cx={cx} cy={cy} r={R} fill="hsl(18 60% 62%)" />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      <g stroke="hsl(2 65% 38%)" fill="none" strokeLinecap="round">
        {quad.map(([sx, sy], i) => <g key={i}><path d={`M${disc[0]},${disc[1]} Q${cx + sx * 30},${cy + sy * 34} ${cx + sx * 86},${cy + sy * 74}`} strokeWidth={3.2} /><path d={`M${disc[0]},${disc[1]} Q${cx + sx * 44},${cy + sy * 14} ${cx + sx * 96},${cy + sy * 34}`} strokeWidth={2.4} /></g>)}
      </g>
      <ellipse cx={disc[0]} cy={disc[1]} rx={17} ry={19} fill="hsl(44 70% 82%)" stroke="hsl(30 40% 55%)" />
      <ellipse cx={132} cy={128} rx={25} ry={23} fill="hsl(14 55% 48%)" opacity={0.5} />
      <g fontSize={11} fill="hsl(22 35% 18%)" textAnchor="middle">
        <text x={132} y={176}>macula</text>
        <text x={disc[0]} y={154}>disc</text>
      </g>
      {quad.map(([sx, sy], qi) => (
        <g key={`q${qi}`}>
          {dots(seed * 10 + qi, eye.ma[qi], cx + sx * 55, cy + sy * 52, 40).map(([x, y], i) => <circle key={`m${i}`} cx={x} cy={y} r={2} fill="hsl(2 70% 40%)" />)}
          {dots(seed * 10 + qi + 5, eye.heme[qi], cx + sx * 58, cy + sy * 50, 44).map(([x, y], i) => <ellipse key={`h${i}`} cx={x} cy={y} rx={4.6} ry={3.4} fill="hsl(356 65% 32%)" />)}
          {qi < eye.bead && <path d={`M${cx + sx * 62},${cy + sy * 20} q6,-6 12,0 q6,6 12,0 q6,-6 12,0`} fill="none" stroke="hsl(2 65% 30%)" strokeWidth={4.4} />}
          {qi < eye.irma && <path d={`M${cx + sx * 40},${cy + sy * 78} l10,-7 l9,8 l11,-6`} fill="none" stroke="hsl(2 80% 42%)" strokeWidth={2} />}
        </g>
      ))}
      {dots(seed * 7 + 3, eye.cws, cx, cy - 30, 70).map(([x, y], i) => <ellipse key={`c${i}`} cx={x} cy={y} rx={9} ry={6} fill="hsl(48 30% 88%)" opacity={0.9} transform={`rotate(${(i * 37) % 60 - 30} ${x} ${y})`} />)}
      {dots(seed * 11 + 9, eye.ex, cx + 10, cy + 20, 64).map(([x, y], i) => <circle key={`e${i}`} cx={x} cy={y} r={3} fill="hsl(50 85% 72%)" />)}
      {!!eye.nv && <g stroke="hsl(348 80% 45%)" fill="none" strokeWidth={1.5}>{Array.from({ length: 7 }, (_, i) => { const base: [number, number] = eye.nv === 1 ? disc : [cx - 40, cy - 62]; const a = (i / 7) * Math.PI * 2; return <path key={i} d={`M${base[0]},${base[1]} q${Math.cos(a) * 13},${Math.sin(a) * 13} ${Math.cos(a) * 24},${Math.sin(a) * 22}`} />; })}</g>}
      {eye.pre && <path d={`M${cx - 70},${cy + 46} q34,-24 70,-4 q-12,30 -44,30 q-24,-4 -26,-26Z`} fill="hsl(356 70% 26%)" opacity={0.85} />}
    </svg>
  );
}
function RetinaReader() {
  const q = useQuiz<Grade>(1); const eye = useMemo(() => eyeOf(q.seed), [q.seed]); const g = useMemo(() => gradeEye(eye), [eye]);
  const counts = `microaneurysms ${eye.ma.reduce((a, b) => a + b, 0)}, hemorrhages per quadrant ${eye.heme.join(', ')}, cotton wool spots ${eye.cws}, hard exudates ${eye.ex}, beaded veins in ${eye.bead} quadrant${eye.bead === 1 ? '' : 's'}, IRMA in ${eye.irma}`;
  return (
    <Frame id="retina-reader" title="Grade the retina" sub="An original schematic drawing, new each time: not a photograph and not a copy of a published figure." src={['dt-icdr', 'dt-eyewiki', 'dt-ada12']}>
      <Fundus eye={eye} seed={q.seed} show={!!q.guess} />
      <p className="mb-2 text-xs text-muted-foreground">Dark round dots are microaneurysms, larger dark blots are hemorrhages, pale fluffy patches are cotton wool spots, small yellow dots are hard exudates, a wavy thick vein is beading, a short branching line is IRMA, and fine red tufts are new vessels. Counted here: {counts}.</p>
      <Guess q={q} options={(Object.keys(GRADES) as Grade[]).map((k) => ({ v: k, l: GRADES[k].name }))} right={g.g} ask="Which grade?" />
      {q.guess && <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={q.guess === g.g ? 'ok' : 'warn'} title={`${GRADES[g.g].name}: next exam ${GRADES[g.g].next}`}>{g.why} {GRADES[g.g].refer}</Verdict>
        <Bullets items={['Severe needs just one of: 20 or more hemorrhages in each of the 4 quadrants, beaded veins in 2, or IRMA in 1.', 'Any new vessel, or blood in front of the retina, is proliferative whatever else is there.', 'Fluid at the center of the macula is graded separately and is treated within a month, usually with anti-VEGF injections.']} />
      </div>}
      <div className="mt-3"><Next onClick={q.next}>Next retina</Next></div>
    </Frame>
  );
}

/* ───────────── 4c. the foot ───────────── */
const PTS10: [number, number][] = [[80, 64], [110, 56], [140, 70], [76, 108], [110, 102], [142, 112], [86, 150], [128, 154], [104, 196], [104, 240]];
const TOES: [number, number, number][] = [[70, 36, 14], [100, 28, 11], [124, 30, 9], [144, 36, 8], [161, 44, 7]];
function FootExam() {
  const [seed, setSeed] = useState(1); const f = useMemo(() => footOf(seed), [seed]);
  const [tested, setTested] = useState<number[]>([]); const [pulse, setPulse] = useState(false); const [look, setLook] = useState(false);
  const lops = tested.filter((i) => f.numb[i]).length >= 2 || (tested.length >= 6 && f.numb.some(Boolean));
  const done = tested.length >= 6 && pulse && look;
  const cls = footClass(f.numb.some(Boolean), f.pad, !!f.deform, !!f.past);
  return (
    <Frame id="foot-exam" title="Examine the foot" sub="Press each monofilament point, feel the pulses, look at the shape." src={['dt-ada12']}>
      <p className="text-sm text-muted-foreground">{f.name}, type 2 diabetes for 14 years.</p>
      <div className="mt-2 flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        <svg viewBox="0 0 230 292" className="h-auto w-full max-w-[230px]" role="group" aria-label="Sole of the left foot with ten test points">
          <title>Sole of the left foot, ten monofilament points</title>
          <g fill="hsl(28 42% 72%)" stroke="currentColor" strokeOpacity={0.45}>
            {TOES.map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 1.2} />)}
            <path d="M70,100 L142,100 L142,146 C144,178 150,192 152,214 L58,214 C60,192 68,178 70,146Z" stroke="none" />
            <ellipse cx={106} cy={100} rx={54} ry={56} />
            <ellipse cx={104} cy={212} rx={46} ry={52} />
            <path d="M70,146 C68,178 60,192 58,214" fill="none" />
            <path d="M142,146 C144,178 152,192 154,214" fill="none" />
          </g>
          {f.deform && <text x={115} y={286} textAnchor="middle" fontSize={12} className="fill-current">{f.deform}</text>}
          {PTS10.map(([x, y], i) => { const on = tested.includes(i); const numb = f.numb[i];
            return <g key={i} role="button" tabIndex={0} aria-label={`Point ${i + 1}${on ? (numb ? ', not felt' : ', felt') : ''}`} className="cursor-pointer" onClick={() => setTested((t) => (t.includes(i) ? t : [...t, i]))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTested((t) => (t.includes(i) ? t : [...t, i])); } }}>
              <circle cx={x} cy={y} r={11} fill={on ? (numb ? RED : GREEN) : 'hsl(var(--card))'} stroke="currentColor" strokeOpacity={0.6} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={10} fill={on ? 'white' : 'currentColor'}>{on ? (numb ? '0' : '1') : i + 1}</text>
            </g>; })}
        </svg>
        <div className="w-full min-w-0 space-y-2 sm:flex-1">
          <Stat label="Points felt" value={`${tested.filter((i) => !f.numb[i]).length} of ${tested.length} tested`} tone={lops ? RED : undefined} />
          <Toggle label="Feel the pulses" on={pulse} onChange={setPulse} hint={pulse ? (f.pad ? 'Dorsalis pedis and posterior tibial not felt' : 'Both pulses easily felt') : 'Dorsalis pedis and posterior tibial'} />
          <Toggle label="Look at skin and shape" on={look} onChange={setLook} hint={look ? `${f.deform ?? 'No deformity'}${f.past ? `; history: ${f.past}` : '; no past ulcer'}` : 'Deformity, callus, nails, between the toes'} />
          <p className="text-xs text-muted-foreground">A point is felt when the 10 g nylon thread bends against the skin for a second, with the person's eyes closed. Press a numbered circle to test it.</p>
        </div>
      </div>
      {done && <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={cls >= 2 ? 'stop' : cls === 1 ? 'warn' : 'ok'} title={`Risk class ${cls}: next full foot exam ${FOOT_NEXT[cls]}`}>
          {[f.numb.some(Boolean) ? 'loss of protective sensation' : 'sensation intact', f.pad ? 'poor arterial flow' : 'pulses present', f.deform ?? 'no deformity', f.past ?? 'no past ulcer or amputation'].join(', ')}.
          {cls >= 1 && ' Look at the feet at every visit, offer therapeutic footwear, and teach a daily look at both soles.'}
          {f.pad && ' Refer for ankle and toe pressures: ankle pressure reads falsely high in stiff arteries, and a toe pressure under 30 mmHg predicts poor healing.'}
        </Verdict>
      </div>}
      {!done && <p className="mt-3 text-sm text-muted-foreground">Test at least 6 points, feel the pulses and look at the foot to get a risk class.</p>}
      <div className="mt-3"><Next onClick={() => { setSeed((s) => s + 1); setTested([]); setPulse(false); setLook(false); }}>Next foot</Next></div>
    </Frame>
  );
}

/* ───────────── 4d. A1c and the retina ───────────── */
function RiskByA1c() {
  const [a1c, setA1c] = useState(9); const [early, setEarly] = useState(7.2); const [late, setLate] = useState(8);
  const curve = useMemo(() => { const out: [number, number][] = []; for (let x = 6; x <= 11.01; x += 0.1) out.push([round(x, 1), round(relRisk(x) * 100, 1)]); return out; }, []);
  const mine = useMemo(() => legacy(early, late), [early, late]);
  const other = useMemo(() => legacy(9.1, late), [late]);
  const at10 = mine.find((p) => p[0] === 10)?.[1] ?? 0; const other10 = other.find((p) => p[0] === 10)?.[1] ?? 1;
  return (
    <Frame id="risk-by-a1c" title="A1c and the retina" sub="Redrawn from the DCCT and EDIC relationship: a 10% lower A1c carries about 44% less risk of retinopathy getting worse." src={['dt-edic', 'dt-dcct']}>
      <Trend h={200} x={[6, 11]} y={[0, 300]} xLabel="A1c, %" yLabel="Risk of worsening, taking A1c 9% as 100" title="Risk of retinopathy progression against A1c"
        series={[{ name: 'risk', pts: curve, hue: 280 }, { name: 'here', pts: [[a1c, 0], [a1c, relRisk(a1c) * 100]], hue: 212, dash: true }]} />
      <Slider label="A1c" value={a1c} min={6} max={11} step={0.1} unit="%" onChange={setA1c} />
      <div className="my-3 grid grid-cols-3 gap-2">
        <Stat label="Risk, A1c 9% = 100" value={Math.round(relRisk(a1c) * 100)} tone={a1c > 8.5 ? RED : a1c > 7.5 ? AMBER : GREEN} />
        <Stat label="Against A1c 9%" value={`${Math.round((1 - relRisk(a1c)) * 100)}% less`} />
        <Stat label="Against A1c 8%" value={`${Math.round((1 - relRisk(a1c) / relRisk(8)) * 100)}% less`} />
      </div>
      <p className="text-sm">The curve bends: going from 10% to 9% takes away far more risk than going from 7% to 6%, and the last step buys the most lows.</p>
      <div className="mt-4 border-t pt-3">
        <h4 className="font-semibold">The memory of the early years</h4>
        <p className="mb-2 text-sm text-muted-foreground">Two people keep different A1c for 6.5 years, then both settle at the same value. The retina keeps following the old one for about a decade.</p>
        <Trend h={190} x={[0, 16.5]} y={[0, 130]} xLabel="Years" yLabel="Risk of worsening" title="Two early courses, then the same A1c"
          band={{ lo: 0, hi: 40, label: 'low risk' }} marks={[{ t: 6.5, label: 'both now the same', hue: 262 }]}
          series={[{ name: 'tight early', pts: mine, hue: 150 }, { name: 'high early', pts: other, hue: 350, dash: true }]} />
        <Key items={[{ label: `A1c ${early}% for 6.5 years`, hue: 150 }, { label: 'A1c 9.1% for 6.5 years', hue: 350, dash: true }]} />
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Slider label="First 6.5 years" value={early} min={6} max={10} step={0.1} unit="%" onChange={setEarly} />
          <Slider label="Both afterwards" value={late} min={6.5} max={10} step={0.1} unit="%" onChange={setLate} />
        </div>
        <div className="mt-3" aria-live="polite">
          <Verdict tone={at10 < other10 * 0.75 ? 'ok' : 'info'} title={`At year 10, with the same A1c, the risk differs by ${Math.round((1 - at10 / Math.max(1, other10)) * 100)}%`}>
            In the DCCT the tightly treated group still had about 70% less progression four years after the trial ended, and about 53% less at ten years, although both groups then sat near 8%. Early years are not wasted, and they are not repeatable.
          </Verdict>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Falling fast has its own cost: retinopathy worsened in the first year in 13.1% of the intensively treated group against 7.6% of the others, then reversed. Look at the eyes before a big drop and again within months, rather than leaving glucose high.</p>
    </Frame>
  );
}

export const TOOLS_DT: Record<string, () => ReactElement> = {
  't2d-planner': () => <Planner />,
  'glp-ladder': () => <GlpLadder />,
  'egfr-dose': () => <EgfrDose />,
  'heart-kidney-proof': () => <Proof />,
  'insulin-curves': () => <Curves />,
  'basal-titrate': () => <BasalTitrate />,
  'bolus-math': () => <BolusMath />,
  'site-map': () => <SiteMap />,
  'low-now': () => <LowNow />,
  'aware-lab': () => <AwareLab />,
  'glucagon-pick': () => <GlucagonPick />,
  'screen-ring': () => <ScreenRing />,
  'retina-reader': () => <RetinaReader />,
  'foot-exam': () => <FootExam />,
  'risk-by-a1c': () => <RiskByA1c />,
};
