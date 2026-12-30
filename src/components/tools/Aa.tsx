/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Trend, Key } from '@/components/care/Trend';
import { Crowd } from '@/components/care/Crowd';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ADULT_TESTS, HARM, ICS, KID_TESTS, PLANS, SEV_NAMES, SIM_PTS, USE_BANDS, actBand, advise, benefit, canisters, clamp, controlPt, covered, curves, dayVar, downPt, eprRows, ginaStart, icsBand, lr, pefDiary, planOf, regimen, round, rung, simYear, spiroPt, stopRates, update, useBand,
  type AgeBand, type Band, type Device, type Down, type Level, type NextStep, type PefKind, type Quarter,
} from '@/lib/clinical/aa';

const RED = 'hsl(350 72% 50%)', GREEN = 'hsl(150 60% 38%)', AMBER = 'hsl(32 92% 40%)', BLUE = 'hsl(212 75% 52%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick, label = 'Try:' }: { items: { l: string; v: T }[]; onPick: (v: T) => void; label?: string }) {
  return <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">{label}</span>{items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}</div>;
}
/** One question with a locked answer. */
function Ask<T extends string>({ ask, options, pick, right, onPick, open }: { ask: string; options: { v: T; l: string }[]; pick: T | null; right: T; onPick: (v: T) => void; open: boolean }) {
  return (
    <div>
      <div className="mb-1 text-sm font-medium">{ask}</div>
      <div className="flex flex-wrap gap-1.5">{options.map((o) => <Chip key={o.v} on={pick === o.v} disabled={open} tone={open ? (o.v === right ? 'right' : o.v === pick ? 'wrong' : undefined) : undefined} onClick={() => onPick(o.v)}>{o.l}</Chip>)}</div>
    </div>
  );
}
const Score = ({ ok, n }: { ok: number; n: number }) => <span className="text-xs text-muted-foreground" aria-live="polite">{ok} of {n} right</span>;
const NextBtn = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;
function useOne<T extends string>() {
  const [seed, setSeed] = useState(1); const [pick, setPick] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, pick, n, ok, open: pick !== null, answer: (v: T, right: T) => { if (pick !== null) return; setPick(v); setN((x) => x + 1); if (v === right) setOk((x) => x + 1); }, next: () => { setSeed((s) => s + 1); setPick(null); } };
}

/* ───────────── 1a. spirometry lab ───────────── */
const NEXT_L: { v: NextStep; l: string }[] = [
  { v: 'treat', l: 'Diagnose asthma, start treatment' }, { v: 'later', l: 'Not settled: retest on a bad day, diary, FeNO, challenge' }, { v: 'fixed', l: 'Look for COPD or another cause of fixed obstruction' }, { v: 'volumes', l: 'Measure lung volumes' }, { v: 'throat', l: 'Look at the larynx during symptoms' },
];
const NEXT_WHY: Record<NextStep, string> = {
  treat: 'Symptoms that vary and airflow that varies: the two halves of the diagnosis are both here. Write the numbers down before treatment changes them.',
  later: 'Normal airflow on a good day does not rule asthma out. Catch a bad day, keep a peak flow diary for 2 weeks, measure FeNO, or do a challenge test.',
  fixed: 'Obstruction that hardly moves, in a person who smoked for decades, is COPD until shown otherwise. Long-standing asthma can also lose its response.',
  volumes: 'A low forced volume with a normal or high ratio is not obstruction. Only a low total lung capacity proves restriction.',
  throat: 'The breath out is normal and the breath in is flat. That points above the trachea: inducible laryngeal obstruction, not asthma.',
};
function SpiroLab() {
  const [seed, setSeed] = useState(1); const [after, setAfter] = useState(true); const [a, setA] = useState<'yes' | 'no' | null>(null); const [b, setB] = useState<'yes' | 'no' | null>(null); const [c, setC] = useState<NextStep | null>(null); const [open, setOpen] = useState(false); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  const p = useMemo(() => spiroPt(seed), [seed]); const flat = p.kind === 'ilo';
  const pre = useMemo(() => curves(p.pre, flat), [p, flat]), post = useMemo(() => curves(p.post, flat), [p, flat]), ref = useMemo(() => curves({ fev1: p.pred.fev1, fvc: p.pred.fvc }), [p]);
  const top = Math.ceil(Math.max(pre.pef, post.pef, ref.pef) * 1.05), vmax = Math.max(1, Math.ceil(Math.max(p.pre.fvc, p.post.fvc, p.pred.fvc) * 1.1 * 2) / 2); const st = top > 8 ? 4 : 2;
  const ro = p.obstructed ? 'yes' : 'no', rr = p.responsive ? 'yes' : 'no'; const ratio = p.pre.fev1 / p.pre.fvc;
  const check = () => { setOpen(true); setN((v) => v + 1); if (a === ro && b === rr && c === p.next) setOk((v) => v + 1); };
  const next = () => { setSeed((s) => s + 1); setA(null); setB(null); setC(null); setOpen(false); };
  const YN = [{ v: 'yes' as const, l: 'Yes' }, { v: 'no' as const, l: 'No' }];
  const rows: [string, string, string, string, string][] = [
    ['FEV1, L', p.pre.fev1.toFixed(2), p.post.fev1.toFixed(2), p.pred.fev1.toFixed(2), p.pred.llnFev1.toFixed(2)],
    ['FVC, L', p.pre.fvc.toFixed(2), p.post.fvc.toFixed(2), p.pred.fvc.toFixed(2), ''],
    ['FEV1/FVC', ratio.toFixed(2), (p.post.fev1 / p.post.fvc).toFixed(2), p.pred.ratio.toFixed(2), p.pred.llnRatio.toFixed(2)],
  ];
  return (
    <Frame id="spiro-lab" title="Spirometry lab" sub="Endless new patients. The curves are built from two emptying lung parts; predicted values are GLI Global 2022." src={['aa-gina26', 'aa-ers22', 'aa-gli']}>
      <p className="mb-2 text-sm"><b>{p.sex === 'M' ? 'Male' : 'Female'}, {p.age} years, {p.ht} cm.</b> {p.story}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot h={270} x={[0, vmax]} y={[-top * 0.8, top]} xLabel="Volume breathed out, L" yLabel="Flow, L/s (out is up)" xTicks={[0, 1, 2, 3, 4, 5, 6]} yTicks={[-2 * st, -st, 0, st, 2 * st, 3 * st]} title={`Flow-volume loop, FEV1 ${p.pre.fev1.toFixed(2)} L before albuterol`}>
          {(sx, sy) => <g fill="none" strokeLinejoin="round">
            <line x1={sx(0)} x2={sx(vmax)} y1={sy(0)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.5} />
            <path d={pathOf([...ref.fv, ...ref.ins], sx, sy)} stroke="currentColor" strokeOpacity={0.45} strokeDasharray="3 4" strokeWidth={1.3} />
            {after && <path d={pathOf([...post.fv, ...post.ins], sx, sy)} stroke={GREEN} strokeWidth={2.2} strokeDasharray="7 3" />}
            <path d={pathOf([...pre.fv, ...pre.ins], sx, sy)} stroke={BLUE} strokeWidth={2.4} />
          </g>}
        </Plot>
        <Plot h={270} x={[0, 8]} y={[0, vmax]} xLabel="Seconds" yLabel="Volume, L" xTicks={[0, 1, 2, 4, 6, 8]} yTicks={[0, 1, 2, 3, 4, 5, 6]} title="Volume-time curve before and after albuterol">
          {(sx, sy) => <g fill="none">
            <line x1={sx(1)} x2={sx(1)} y1={sy(0)} y2={sy(vmax)} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="2 3" /><text x={sx(1) + 4} y={sy(vmax) + 9} fontSize={10} fill="currentColor">1 second: FEV1</text>
            <path d={pathOf(ref.vt, sx, sy)} stroke="currentColor" strokeOpacity={0.45} strokeDasharray="3 4" strokeWidth={1.3} />
            {after && <><path d={pathOf(post.vt, sx, sy)} stroke={GREEN} strokeWidth={2.2} strokeDasharray="7 3" /><circle cx={sx(1)} cy={sy(p.post.fev1)} r={4} fill={GREEN} /></>}
            <path d={pathOf(pre.vt, sx, sy)} stroke={BLUE} strokeWidth={2.4} /><circle cx={sx(1)} cy={sy(p.pre.fev1)} r={4} fill={BLUE} />
          </g>}
        </Plot>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2"><Key items={[{ label: 'before', hue: 212 }, { label: '15 minutes after albuterol', hue: 150, dash: true }]} /><span className="text-xs text-muted-foreground">Gray dashes: predicted.</span></div>
      <div className="my-3"><Toggle label="Show the breath after albuterol" on={after} onChange={setAfter} /></div>
      <div className="overflow-x-auto"><table className="w-full text-sm tabular-nums"><thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="py-1 pr-2 font-medium" /><th className="pr-2 font-medium">Before</th><th className="pr-2 font-medium">After</th><th className="pr-2 font-medium">Predicted</th><th className="font-medium">Lower limit</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]} className="border-b"><td className="py-1 pr-2">{r[0]}</td><td className="pr-2 font-semibold">{r[1]}</td><td className="pr-2">{r[2]}</td><td className="pr-2">{r[3]}</td><td>{r[4]}</td></tr>)}</tbody></table></div>
      <div className="mt-3 space-y-3">
        <Ask ask="1. Obstructed before albuterol?" options={YN} pick={a} right={ro} onPick={setA} open={open} />
        <Ask ask="2. Does albuterol change it enough?" options={YN} pick={b} right={rr} onPick={setB} open={open} />
        <Ask ask="3. What next?" options={NEXT_L} pick={c} right={p.next} onPick={setC} open={open} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">{!open && <Button onClick={check} disabled={!a || !b || !c}>Check my reading</Button>}<NextBtn onClick={next} /><Score ok={ok} n={n} /></div>
      {open && <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={a === ro ? 'ok' : 'warn'} title={p.obstructed ? `Obstructed: ratio ${ratio.toFixed(2)}, lower limit ${p.pred.llnRatio.toFixed(2)}` : `Not obstructed: ratio ${ratio.toFixed(2)}, lower limit ${p.pred.llnRatio.toFixed(2)}`}>{p.obstructed ? 'The loop is scooped out: the slow lung parts empty late, so flow falls early.' : p.kind === 'low' ? 'The loop is narrow and tall for its width. Little air, but it leaves fast.' : flat ? 'The upper half is normal. Look at the flat lower half.' : 'The falling limb is close to a straight line.'}</Verdict>
        <Verdict tone={b === rr ? 'ok' : 'warn'} title={`FEV1 ${p.d1.ml >= 0 ? '+' : ''}${p.d1.ml} mL: ${p.d1.pctBase.toFixed(0)}% of baseline, ${p.d1.pctPred.toFixed(0)}% of predicted`}>GINA, {p.child ? '6 to 17 years: 12% or more of predicted' : 'adults: 12% or more of baseline and 200 mL or more'}: {p.responsive ? 'met' : 'not met'}. ERS/ATS 2022: more than 10% of predicted: {p.d1.ers || p.dC.ers ? 'met' : 'not met'}.</Verdict>
        <Verdict tone={c === p.next ? 'ok' : 'warn'} title={NEXT_L.find((x) => x.v === p.next)?.l ?? ''}>{NEXT_WHY[p.next]}</Verdict>
      </div>}
    </Frame>
  );
}

/* ───────────── 1b. peak flow diary ───────────── */
const PEF_L: { v: PefKind; l: string }[] = [{ v: 'steady', l: 'Steady: no variation that counts' }, { v: 'dips', l: 'Morning dips' }, { v: 'work', l: 'Falls on work days' }, { v: 'virus', l: 'One crash and slow recovery' }];
const PEF_WHY: Record<PefKind, string> = {
  steady: 'Ordinary spread between two blows. It does not support asthma now, and it does not rule it out: repeat when there are symptoms.',
  dips: 'Low every morning, back by evening. The classic day and night swing of untreated asthma.',
  work: 'Worse through the working day, better on days off. Ask what is in the air at work, keep the diary over 2 weeks with days off, and refer early, before the job is lost or the lungs are.',
  virus: 'A cold can lower the readings of a person without asthma too. Repeat the diary when well. The two-week average hides the crash, so read the curve and not only the number.',
};
function PeakFlowDiary() {
  const q = useOne<PefKind>(); const p = useMemo(() => pefDiary(q.seed), [q.seed]); const [day, setDay] = useState(3); const d = p.days[clamp(day, 1, 14) - 1];
  return (
    <Frame id="peak-flow-diary" title="Two weeks of peak flow" sub="Read the shape first, then the number. Each diary is new." src={['aa-gina26', 'aa-uk24', 'aa-ers-adult']}>
      <p className="mb-2 text-sm">{p.who} Best ever {p.best} L/min.</p>
      <Trend h={215} x={[0, 14]} y={[round(p.best * 0.4, -1), round(p.best * 1.1, -1)]} xLabel="Day (1 is a Monday; days 6, 7, 13, 14 are the weekend)" yLabel="Peak flow, L/min" title="Morning and evening peak flow for 14 days" xTicks={[1, 3, 5, 7, 9, 11, 13]}
        marks={[{ t: 5, label: 'weekend', hue: 262 }, { t: 12, label: 'weekend', hue: 262 }]} now={clamp(day, 1, 14) - 0.5}
        series={[{ name: 'line', pts: p.days.flatMap((x, i) => [[i + 0.25, x[0]], [i + 0.8, x[1]]] as [number, number][]), hue: 212, faint: true }, { name: 'morning', pts: p.days.map((x, i) => [i + 0.25, x[0]] as [number, number]), hue: 212, line: false }, { name: 'evening', pts: p.days.map((x, i) => [i + 0.8, x[1]] as [number, number]), hue: 32, line: false }]} />
      <Key items={[{ label: 'morning', hue: 212 }, { label: 'evening', hue: 32 }]} />
      <div className="my-3"><Slider label="Work out one day" value={clamp(day, 1, 14)} min={1} max={14} onChange={setDay} hint={`Morning ${d[0]}, evening ${d[1]}: difference ${Math.abs(d[0] - d[1])} over the mean ${round((d[0] + d[1]) / 2)} = ${dayVar(d[0], d[1]).toFixed(0)}%`} /></div>
      <Ask ask="Which pattern is it?" options={PEF_L} pick={q.pick} right={p.kind} onPick={(v) => q.answer(v, p.kind)} open={q.open} />
      <div className="mt-3 flex flex-wrap items-center gap-2"><NextBtn onClick={q.next}>Next diary</NextBtn><Score ok={q.ok} n={q.n} /></div>
      {q.open && <div className="mt-3" aria-live="polite"><Verdict tone={q.pick === p.kind ? 'ok' : 'warn'} title={`Average daily variability ${p.avg.toFixed(1)}%. GINA cut-off here: more than ${p.cut}%${p.avg > p.cut ? ', passed' : ', not passed'}`}>{PEF_WHY[p.kind]} The UK guideline asks for 20% or more ({p.avg >= 20 ? 'passed' : 'not passed'}).</Verdict></div>}
    </Frame>
  );
}

/* ───────────── 1c. chance of asthma ───────────── */
function OddsOfAsthma() {
  const [kid, setKid] = useState(true); const [p0, setP0] = useState(50); const [res, setRes] = useState<Record<string, 'pos' | 'neg'>>({}); const [order, setOrder] = useState<string[]>([]);
  const tests = kid ? KID_TESTS : ADULT_TESTS; const seq = order.filter((id) => res[id] && tests.some((t) => t.id === id));
  const path: { id: string; p: number }[] = [{ id: 'start', p: p0 / 100 }];
  for (const id of seq) { const t = tests.find((x) => x.id === id); if (t) path.push({ id, p: update(path[path.length - 1].p, lr(t, res[id] === 'pos')) }); }
  const now = path[path.length - 1].p; const objective = seq.filter((id) => res[id] === 'pos' && id !== 'wheeze').length;
  const set = (id: string, v: 'none' | 'pos' | 'neg') => { setRes((r) => { const c = { ...r }; if (v === 'none') delete c[id]; else c[id] = v; return c; }); setOrder((o) => (v === 'none' ? o.filter((x) => x !== id) : o.includes(id) ? o : [...o, id])); };
  const reset = (k: boolean) => { setKid(k); setRes({}); setOrder([]); };
  return (
    <Frame id="odds-of-asthma" title="How far does each test move you?" sub="Set your own starting chance, then open results one at a time. Sensitivity and specificity come from the European guidelines." src={['aa-ers-child', 'aa-ers-adult']}>
      <Segmented label="Patient" value={kid ? 'kid' : 'adult'} options={[{ v: 'kid', l: 'Child, 5 to 16' }, { v: 'adult', l: 'Adult' }]} onChange={(v) => reset(v === 'kid')} />
      <div className="my-3"><Slider label="Chance before any test" value={p0} min={10} max={80} step={5} unit="%" onChange={setP0} hint="Your judgment from the story and the examination" /></div>
      <Plot h={190} x={[0, 5]} y={[0, 100]} xLabel="Results opened" yLabel="Chance of asthma, %" xTicks={[0, 1, 2, 3, 4, 5]} yTicks={[0, 25, 50, 75, 100]} title={`Chance of asthma now ${Math.round(now * 100)} percent`}>
        {(sx, sy) => <g>
          <path d={path.map((s, i) => (i ? `H${sx(i).toFixed(1)}V${sy(s.p * 100).toFixed(1)}` : `M${sx(0)},${sy(s.p * 100).toFixed(1)}`)).join('') + `H${sx(5)}`} fill="none" stroke={BLUE} strokeWidth={2.5} />
          {path.map((s, i) => <circle key={s.id} cx={sx(i)} cy={sy(s.p * 100)} r={5} fill={i === 0 ? 'hsl(262 60% 58%)' : res[s.id] === 'pos' ? GREEN : RED} />)}
        </g>}
      </Plot>
      <div className="mt-2 space-y-2">
        {tests.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2">
            <div className="min-w-0"><div className="text-sm font-medium">{t.label}</div><div className="text-xs text-muted-foreground">Positive multiplies the odds by {lr(t, true).toFixed(1)}, negative by {lr(t, false).toFixed(2)} ({t.note}).</div></div>
            <div className="flex gap-1">{([['none', 'Not done'], ['pos', 'Positive'], ['neg', 'Negative']] as const).map(([v, l]) => <Chip key={v} on={(res[t.id] ?? 'none') === v} onClick={() => set(t.id, v)}>{l}</Chip>)}</div>
          </div>
        ))}
      </div>
      <div className="my-3"><Crowd n={100} title={`Of 100 people like this, ${Math.round(now * 100)} have asthma`} groups={[{ count: Math.round(now * 100), label: 'have asthma', hue: 212 }]} /></div>
      <Verdict tone={objective >= 2 ? 'ok' : 'info'} title={`${Math.round(now * 100)} in 100 now`}>
        {objective >= 2 ? 'Two abnormal objective tests: the European guideline for children makes the diagnosis here.' : seq.length === 0 ? 'Open a result. Watch how little a single negative test takes away.' : 'One result is not enough. No single test proves asthma and none rules it out.'} {!kid && 'Peak flow and challenge tests are missing on purpose: the studies disagree so widely (sensitivity 5 to 93% and 63 to 97%) that one number would mislead.'} The sum treats the tests as independent, which overstates it: a raised FeNO and raised eosinophils show the same inflammation.
      </Verdict>
      <Button className="mt-3" variant="ghost" onClick={() => reset(kid)}><RotateCcw className="h-4 w-4" /> Clear the results</Button>
    </Frame>
  );
}

/* ───────────── 2a. four weeks ───────────── */
const LEVEL_L: { v: Level; l: string }[] = [{ v: 'well', l: 'Well controlled' }, { v: 'partly', l: 'Partly controlled' }, { v: 'not', l: 'Not controlled' }];
const FOUR = ['Day symptoms more than twice a week', 'Any night waking', 'Albuterol more than twice a week', 'Any activity given up'];
function ControlCheck() {
  const q = useOne<Level>(); const p = useMemo(() => controlPt(q.seed), [q.seed]); const [was, setWas] = useState(21); const [is, setIs] = useState(17); const [flags, setFlags] = useState(false);
  const count = [p.days.filter((d) => d.sym).length, p.days.filter((d) => d.night).length, p.days.filter((d) => d.puffs).length, p.days.filter((d) => d.limit).length]; const band = actBand(is); const diff = is - was;
  return (
    <Frame id="control-check" title="Four weeks on one page" sub="A new diary each time. Read the calendar, answer the four questions, name the level, then look at the risk." src={['aa-gina26', 'aa-act', 'aa-actmid', 'aa-cact']}>
      <p className="mb-2 text-sm">{p.who}, reliever is albuterol. Last 28 days:</p>
      <svg viewBox="0 0 360 208" className="h-auto w-full" role="img" aria-label={`Diary: ${count[0]} symptom days, ${count[1]} nights, ${count[2]} albuterol days, ${count[3]} limited days`}>
        <title>{`Four-week diary of ${p.who.toLowerCase()}`}</title>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => <text key={i} x={49 + i * 47} y={11} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{l}</text>)}
        {p.days.map((d, i) => { const x = 27 + (i % 7) * 47, y = 16 + Math.floor(i / 7) * 48; return (
          <g key={i}>
            {i % 7 === 0 && <text x={2} y={y + 26} fontSize={10} className="fill-current text-muted-foreground">wk{i / 7 + 1}</text>}
            <rect x={x} y={y} width={44} height={44} rx={7} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.2} />
            {d.sym && <circle cx={x + 12} cy={y + 13} r={6} fill={AMBER} />}
            {d.night && <path d={`M${x + 34},${y + 6}a7,7 0 1 0 5,11a6,6 0 0 1 -5,-11z`} fill="hsl(262 60% 58%)" />}
            {d.puffs > 0 && <g><rect x={x + 5} y={y + 25} width={15} height={14} rx={3} fill={BLUE} /><text x={x + 12.5} y={y + 35.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="hsl(0 0% 100%)">{d.puffs}</text></g>}
            {d.limit && <path d={`M${x + 27},${y + 26}l11,11m0,-11l-11,11`} stroke={RED} strokeWidth={3} strokeLinecap="round" />}
          </g>); })}
      </svg>
      <div className="mb-3 mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs"><span><b style={{ color: AMBER }}>●</b> day symptoms</span><span><b style={{ color: 'hsl(262 60% 58%)' }}>☾</b> woke at night</span><span><b style={{ color: BLUE }}>■</b> albuterol puffs</span><span><b style={{ color: RED }}>✕</b> gave something up</span></div>
      <Ask ask="Level of control?" options={LEVEL_L} pick={q.pick} right={p.level} onPick={(v) => q.answer(v, p.level)} open={q.open} />
      <div className="mt-3 flex flex-wrap items-center gap-2"><NextBtn onClick={() => { q.next(); setFlags(false); }} /><Score ok={q.ok} n={q.n} /></div>
      {q.open && <div className="mt-3 space-y-2" aria-live="polite">
        <ul className="space-y-1 text-sm">{FOUR.map((f, i) => <li key={f} className="flex justify-between gap-3 border-b pb-1"><span>{f}</span><b style={{ color: p.yes[i] ? RED : GREEN }}>{p.yes[i] ? 'yes' : 'no'} ({count[i]} in 28)</b></li>)}</ul>
        <Verdict tone={q.pick === p.level ? 'ok' : 'warn'} title={`${p.yes.filter(Boolean).length} yes: ${LEVEL_L.find((x) => x.v === p.level)?.l.toLowerCase()}`}>None is well controlled, 1 or 2 partly, 3 or 4 not controlled.</Verdict>
        {!flags ? <Button variant="soft" onClick={() => setFlags(true)}>Now ask about risk</Button> : <Verdict tone={p.flags.length ? 'warn' : 'ok'} title={p.flags.length ? `Risk of an attack: ${p.flags.join('; ')}` : 'No added risk found'}>{p.next}</Verdict>}
      </div>}
      <div className="mt-5 border-t pt-4">
        <h4 className="mb-2 text-sm font-semibold">The score from the waiting room (Asthma Control Test, 5 to 25)</h4>
        <div className="grid gap-3 sm:grid-cols-2"><Slider label="Last visit" value={was} min={5} max={25} onChange={setWas} /><Slider label="Today" value={is} min={5} max={25} onChange={setIs} /></div>
        <svg viewBox="0 0 360 56" className="mt-2 h-auto w-full" role="img" aria-label={`Score ${is} today, ${was} last visit`}>
          <title>{`Score ${is} today, ${was} last visit`}</title>
          {([[5, 15.5, RED, '5 to 15 very poor'], [15.5, 19.5, AMBER, '16 to 19'], [19.5, 25, GREEN, '20 to 25 well']] as const).map(([lo, hi, col, l]) => <g key={l}><rect x={10 + (lo - 5) * 17} y={16} width={(hi - lo) * 17 - 2} height={14} rx={3} fill={col} /><text x={10 + ((lo + hi) / 2 - 5) * 17} y={48} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{l}</text></g>)}
          <circle cx={10 + (was - 5) * 17} cy={23} r={6} fill="hsl(var(--card))" stroke="currentColor" strokeWidth={2} /><path d={`M${10 + (is - 5) * 17},14l-6,-10h12z`} fill="currentColor" />
        </svg>
        <Verdict tone={band === 'well' ? 'ok' : band === 'low' ? 'warn' : 'stop'} title={`${is}: ${band === 'well' ? 'well controlled' : band === 'low' ? 'not well controlled' : 'very poorly controlled'}. Change ${diff > 0 ? '+' : ''}${diff}`}>{Math.abs(diff) >= 3 ? 'Three points or more is a change that matters.' : 'Under 3 points: not a change to act on by itself.'} From 4 to 11 years the childhood version runs 0 to 27, and 19 or less means not controlled. No score asks about attacks in the past year: ask yourself.</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 2b. old severity table against the GINA start ───────────── */
const GRID: [string, string[]][] = [
  ['Day symptoms', ['2 a week or less', 'over 2 a week', 'daily', 'all day']],
  ['Night waking', ['2 a MONTH or less', '3 to 4 a month', 'over 1 a WEEK', 'often nightly']],
  ['FEV1, % pred.', ['over 80', 'over 80', '60 to 80', 'under 60']],
  ['Steroid courses', ['0 to 1 a year', '2 or more', '2 or more', '2 or more']],
];
function SeverityOldNew() {
  const [x, setX] = useState({ child: false, dayWk: 3, allDay: false, nights: 6, fev1: 84, ocs: 0 }); const r = eprRows(x); const g = ginaStart(x); const at = [r.day, r.night, r.lung, r.risk];
  const HUE = [150, 48, 28, 350];
  return (
    <Frame id="severity-old-new" title="The 2007 severity table against today's start" sub="Move the patient. The old table takes the worst row. GINA asks only which first treatment fits, and names severity later." src={['aa-epr3', 'aa-gina26', 'aa-nhlbi']}>
      <Presets items={[{ l: 'Two wheezy days a week', v: { child: true, dayWk: 2, allDay: false, nights: 1, fev1: 96, ocs: 2 } }, { l: 'Six nights a month', v: { child: false, dayWk: 3, allDay: false, nights: 6, fev1: 84, ocs: 0 } }, { l: 'Every day, low FEV1', v: { child: false, dayWk: 7, allDay: true, nights: 12, fev1: 56, ocs: 1 } }]} onPick={setX} />
      <Segmented value={x.child ? 'c' : 'a'} label="Age" options={[{ v: 'c', l: '6 to 11 years' }, { v: 'a', l: '12 and over' }]} onChange={(v) => setX((s) => ({ ...s, child: v === 'c' }))} />
      <div className="my-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Days with symptoms, per week" value={x.dayWk} min={0} max={7} onChange={(v) => setX((s) => ({ ...s, dayWk: v }))} />
        <Slider label="Nights woken, per month" value={x.nights} min={0} max={30} onChange={(v) => setX((s) => ({ ...s, nights: v }))} />
        <Slider label="FEV1, % of predicted" value={x.fev1} min={35} max={110} onChange={(v) => setX((s) => ({ ...s, fev1: v }))} />
        <Slider label="Oral steroid courses in a year" value={x.ocs} min={0} max={4} onChange={(v) => setX((s) => ({ ...s, ocs: v }))} />
      </div>
      <Toggle label="Symptoms all through the day" on={x.allDay && x.dayWk >= 7} onChange={(v) => setX((s) => ({ ...s, allDay: v, dayWk: v ? 7 : s.dayWk }))} />
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[21rem] table-fixed border-separate border-spacing-0.5 text-[11px] sm:text-xs">
        <thead><tr><th className="w-[19%]" />{SEV_NAMES.map((n, i) => <th key={n} className={cn('p-1 text-left align-bottom font-semibold [hyphens:auto]', r.worst === i && 'underline')}>{n}</th>)}</tr></thead>
        <tbody>{GRID.map(([l, cells], row) => <tr key={l}><th className="p-1 text-left font-medium">{l}</th>{cells.map((c, i) => { const on = row === 3 ? (at[3] ? i === 1 : i === 0) : row === 2 && at[2] === 0 ? i <= 1 : at[row] === i; return <td key={`${l}-${i}`} className={cn('rounded-md border p-1 align-top', on ? 'font-bold' : 'opacity-60')} style={on ? { background: `hsl(${HUE[row === 2 && at[2] === 0 ? 0 : i]} 75% 50% / .25)`, borderColor: `hsl(${HUE[i]} 70% 45%)` } : undefined}>{on ? '▸ ' : ''}{c}</td>; })}</tr>)}</tbody>
      </table></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-live="polite">
        <Verdict tone="info" title={`2007 table: ${SEV_NAMES[r.worst]}`}>The worst row decides. Meant only for people not yet on a controller. Watch the units: night waking counts per month in the mild columns and per week in the others.</Verdict>
        <Verdict tone="ok" title={g.t}>Reason: {g.why}. Then review in 1 to 3 months. Severity is named only after that, from the treatment it takes to keep control.</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 2c. canisters ───────────── */
function PuffCounter() {
  const [puffs, setPuffs] = useState(20); const [got, setGot] = useState(4); const [per, setPer] = useState<'2' | '4'>('4');
  const c = canisters(puffs); const n = Math.ceil(c - 1e-9); const b = useBand(n); const cov = covered(got, 120, Number(per)); const need = Math.ceil((Number(per) * 365) / 120);
  const bar = (v: number) => ((v - 0) / 2.5) * 200;
  return (
    <Frame id="puff-counter" title="Count the canisters" sub="Sweden, 365,324 people aged 12 to 45 followed for 7 years. A cohort: the canister marks the risk, it need not be the cause." src={['aa-sabina', 'aa-gina25']}>
      <Slider label="Albuterol puffs a week" value={puffs} min={0} max={70} step={1} onChange={setPuffs} hint={`${puffs} x 52 weeks / 200 puffs = ${c.toFixed(1)} canisters a year`} />
      <Presets items={[{ l: 'Before soccer only, 4', v: 4 }, { l: 'Most days, 16', v: 16 }, { l: 'Every day, 28', v: 28 }, { l: 'One canister a month, 46', v: 46 }]} onPick={setPuffs} />
      <svg viewBox="0 0 360 92" className="h-auto w-full" role="img" aria-label={`${n} canisters a year`}>
        <title>{`${n} canisters of 200 puffs a year`}</title>
        {Array.from({ length: 19 }, (_, i) => { const x = 6 + (i % 10) * 35, y = 4 + Math.floor(i / 10) * 45; const on = i < n; const col = i < 2 ? GREEN : i < 5 ? AMBER : i < 10 ? 'hsl(20 85% 50%)' : RED; return <g key={i} opacity={on ? 1 : 0.22} fill={on ? col : 'currentColor'}><rect x={x + 4} y={y} width={12} height={20} rx={3} fillOpacity={0.75} /><path d={`M${x},${y + 15}h20v19h9v7h-29z`} /><text x={x + 10} y={y + 30} textAnchor="middle" fontSize={10} fontWeight={700} fill="hsl(0 0% 100%)">{i + 1}</text></g>; })}
      </svg>
      <svg viewBox="0 0 360 150" className="mt-1 h-auto w-full" role="img" aria-label={`Attack risk ${b.attack} times, death ${b.death} times`}>
        <title>{`Risk against 0 to 2 canisters a year: attack ${b.attack}, death ${b.death}`}</title>
        <line x1={90 + bar(1)} x2={90 + bar(1)} y1={16} y2={146} stroke="currentColor" strokeDasharray="2 3" strokeOpacity={0.6} /><text x={90 + bar(1)} y={11} textAnchor="middle" fontSize={10} className="fill-current">same risk</text>
        {USE_BANDS.map((u, i) => { const y = 20 + i * 33; const on = u === b; return <g key={u.label} opacity={on ? 1 : 0.42}><text x={84} y={y + 16} textAnchor="end" fontSize={11} fontWeight={on ? 700 : 400} className="fill-current">{u.label}</text><rect x={90} y={y} width={bar(u.attack)} height={11} rx={3} fill={AMBER} /><rect x={90} y={y + 13} width={bar(u.death)} height={11} rx={3} fill={RED} /><text x={94 + bar(u.attack)} y={y + 9.5} fontSize={10} className="fill-current">{u.attack.toFixed(2)}</text><text x={94 + bar(u.death)} y={y + 22.5} fontSize={10} className="fill-current">{u.death.toFixed(2)}</text></g>; })}
      </svg>
      <Key items={[{ label: 'severe attack, hazard ratio', hue: 38 }, { label: 'death from any cause, hazard ratio', hue: 350 }]} />
      <div className="mt-2" aria-live="polite"><Verdict tone={n >= 11 ? 'stop' : n >= 3 ? 'warn' : 'ok'} title={`${n} canister${n === 1 ? '' : 's'} a year`}>{n < 3 ? 'Under 3 a year. Still make sure that every plan contains an inhaled steroid.' : `Attack ${b.attack} (${b.ci[0]}), death ${b.death} (${b.ci[1]}), against 0 to 2 canisters. ${n >= 12 ? 'GINA marks 12 or more a year as a sign of a much higher risk of dying from asthma. Call this person in now.' : 'Three or more is the GINA line for higher risk: book a visit before the next refill.'}`} Refills can also be spares for school or a lost inhaler: ask.</Verdict></div>
      <div className="mt-5 border-t pt-4">
        <h4 className="mb-2 text-sm font-semibold">The other half of the pharmacy record: the steroid inhaler</h4>
        <Segmented label="Prescribed puffs a day" value={per} options={[{ v: '2', l: '2 puffs a day' }, { v: '4', l: '4 puffs a day' }]} onChange={setPer} />
        <div className="mt-2"><Slider label="Inhalers of 120 puffs collected in a year" value={got} min={0} max={14} onChange={setGot} hint={`${got} x 120 / (${per} x 365) = ${cov.toFixed(0)}% of the year covered. Full cover needs ${need}.`} /></div>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-muted" aria-hidden><div className="h-full rounded-full" style={{ width: `${cov}%`, background: cov >= 75 ? GREEN : cov >= 50 ? AMBER : RED }} /></div>
        <p className="mt-2 text-sm text-muted-foreground">{cov < 75 ? 'Much of the prescribed steroid was never collected. Ask what gets in the way (cost, memory, worry about steroids) before raising the dose.' : 'The inhalers were collected. Now watch one being used.'} See <Go id="taking-medicine">taking medicine</Go>.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 3a. a year of steps ───────────── */
const Q_NAMES = ['Jan to Mar', 'Apr to Jun', 'Jul to Sep', 'Oct to Dec'];
function StepSim() {
  const [who, setWho] = useState(0); const p = SIM_PTS[who]; const [qs, setQs] = useState<Quarter[]>([{ plan: 'saba', checked: false }]); const [seen, setSeen] = useState(false); const [good, setGood] = useState(0);
  const y = useMemo(() => simYear(p, qs), [p, qs]); const ghost = useMemo(() => simYear(p, Array.from({ length: 4 }, () => ({ plan: 'saba', checked: false }))), [p]);
  const q = qs.length - 1; const cur = qs[q]; const plan = planOf(cur.plan); const adv = advise(p, qs, y); const done = seen && q === 3; const here = y.perQ[q];
  const reset = (i: number) => { setWho(i); setQs([{ plan: 'saba', checked: false }]); setSeen(false); setGood(0); };
  const name = (id: string) => (p.child ? planOf(id).kid : planOf(id).adult); const up = rung(cur.plan, 1), down = rung(cur.plan, -1);
  const go = (n: Quarter, move: string) => { if (q >= 3) return; if (move === adv.move) setGood((g) => g + 1); setQs((s) => [...s, n]); };
  return (
    <Frame id="step-sim" title="A year of steps" sub="A teaching model with colds and pollen. Attack rates follow the trials: as-needed budesonide-formoterol about 0.4 of albuterol alone, MART about 0.7 of ICS-LABA plus albuterol." src={['aa-sygma1', 'aa-start', 'aa-smart', 'aa-gina26']}>
      <Presets label="Patient:" items={SIM_PTS.map((x, i) => ({ l: x.name, v: i }))} onPick={reset} />
      <p className="mb-3 text-sm text-muted-foreground">{p.who}</p>
      {!seen ? (
        <div>
          <Trend h={200} x={[0, 52]} y={[0, 7]} xLabel="Week of last year" yLabel="Symptom days a week" title="Last year on albuterol alone" band={{ lo: 0, hi: 2, label: 'controlled: 2 or fewer' }} xTicks={[0, 13, 26, 39, 52]} marks={ghost.attacks.slice(0, 5).map((a, i) => ({ t: a.w, label: `attack ${i + 1}`, hue: 350 }))} series={[{ name: 'albuterol alone', pts: ghost.weeks, hue: 32 }]} />
          <p className="mb-3 text-sm"><b>Last year, on albuterol alone:</b> {ghost.attacks.length} attacks, {ghost.ocs} mg of oral steroid. The same colds and pollen come again this year.</p>
          <div className="mb-2 text-sm font-medium">It is January. Which treatment do you start?</div>
          <div className="flex flex-wrap gap-1.5">{PLANS.map((x) => <Chip key={x.id} on={cur.plan === x.id} onClick={() => setQs([{ plan: x.id, checked: cur.checked }])}>{p.child ? x.kid : x.adult}</Chip>)}</div>
          <div className="my-2"><Toggle label="Teach the inhaler and check the refills at this visit" on={cur.checked} onChange={(v) => setQs([{ plan: cur.plan, checked: v }])} /></div>
          <Button onClick={() => setSeen(true)}>Run three months</Button>
        </div>
      ) : (<>
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Attacks so far" value={y.attacks.length} tone={y.attacks.length ? RED : GREEN} /><Stat label="On albuterol alone" value={ghost.attacks.filter((a) => a.w < qs.length * 13).length} /><Stat label="Oral steroid, mg" value={y.ocs} tone={y.ocs ? AMBER : undefined} /><Stat label="Inhaled steroid, mg" value={y.ics} /></div>
        <Trend h={220} x={[0, 52]} y={[0, 7]} xLabel="Week of the year" yLabel="Symptom days a week" title="Symptom days a week over one year" band={{ lo: 0, hi: 2, label: 'controlled: 2 or fewer' }} xTicks={[0, 13, 26, 39, 52]} now={Math.min(52, qs.length * 13)}
          marks={y.attacks.slice(0, 5).map((a, i) => ({ t: a.w, label: `attack ${i + 1}`, hue: 350 }))}
          series={[{ name: 'albuterol alone', pts: ghost.weeks.slice(0, qs.length * 13), hue: 32, dash: true, faint: true }, { name: 'your plan', pts: y.weeks, hue: 212 }]} />
        <Key items={[{ label: 'your plan', hue: 212 }, { label: 'same person, albuterol alone', hue: 32, dash: true }]} />
        <ol className="my-3 space-y-1 text-sm">{qs.map((s, i) => <li key={i} className="flex flex-wrap justify-between gap-x-3 border-b pb-1"><span><b>{Q_NAMES[i]}</b> {name(s.plan)}{s.checked ? ', inhaler checked' : ''}</span><span className="tabular-nums text-muted-foreground">{y.perQ[i]?.sym.toFixed(1)} days a week, {y.perQ[i]?.attacks} attack{y.perQ[i]?.attacks === 1 ? '' : 's'}</span></li>)}</ol>
        {!done ? (
          <div aria-live="polite">
            <div className="mb-1.5 text-sm font-medium">Visit after {Q_NAMES[q]}: {here.sym.toFixed(1)} symptom days a week, {here.attacks} attack{here.attacks === 1 ? '' : 's'}. You choose:</div>
            <div className="flex flex-wrap gap-1.5">
              {!cur.checked && <Chip on={false} onClick={() => go({ ...cur, checked: true }, 'check')}>Same drug, check the inhaler and the refills</Chip>}
              <Chip on={false} onClick={() => go(cur, 'stay')}>Stay, no change</Chip>
              {up && <Chip on={false} onClick={() => go({ ...cur, plan: up }, 'up')}>Up: {name(up)}</Chip>}
              {down && <Chip on={false} onClick={() => go({ ...cur, plan: down }, 'down')}>Down: {name(down)}</Chip>}
              {plan.track !== 1 && <Chip on={false} onClick={() => go({ ...cur, plan: plan.step >= 4 ? 'mart4' : plan.step === 3 ? 'mart3' : 'air' }, plan.track === 0 ? 'switch' : 'swap')}>Switch: {name(plan.step >= 4 ? 'mart4' : plan.step === 3 ? 'mart3' : 'air')}</Chip>}
              {plan.track === 0 && <Chip on={false} onClick={() => go({ ...cur, plan: 'ics' }, 'switch')}>Switch: {name('ics')}</Chip>}
            </div>
            <details className="mt-2 rounded-xl border px-3 py-2 text-sm"><summary className="cursor-pointer font-medium">What the rules say at this visit</summary><p className="mt-1"><b>{adv.title}.</b> {adv.why}</p></details>
          </div>
        ) : (
          <Verdict tone={y.attacks.length < ghost.attacks.length ? 'ok' : 'warn'} title={`The year: ${y.attacks.length} attack${y.attacks.length === 1 ? '' : 's'} instead of ${ghost.attacks.length} on albuterol alone. You matched the rules at ${good} of 3 visits`}>
            {y.ocs} mg of oral steroid instead of {ghost.ocs} mg. {adv.title}: {adv.why}
          </Verdict>
        )}
      </>)}
      <Button className="mt-3" variant="ghost" onClick={() => reset(who)}><RotateCcw className="h-4 w-4" /> Start the year again</Button>
    </Frame>
  );
}

/* ───────────── 3b. exact regimen ───────────── */
function TrackPicker() {
  const [age, setAge] = useState<AgeBand>('12'); const [dev, setDev] = useState<Device>('bf'); const [step, setStep] = useState<'1' | '2' | '3' | '4'>('3'); const [extra, setExtra] = useState(3);
  const r = regimen(age, dev, Number(step) as 1 | 2 | 3 | 4); const bad = 'stop' in r; const base = bad ? 0 : r.am + r.pm; const total = bad ? 0 : dev === 'bf' || dev === 'icssaba' ? base + extra : base; const over = !bad && r.limit > 0 && (dev === 'bf' || dev === 'icssaba') && total > r.limit;
  const cells = Math.max(16, total);
  return (
    <Frame id="track-picker" title="The exact regimen" sub="Pick the age, the inhaler at hand and the step. US puffs are delivered doses: 160/4.5 here is 200/6 in GINA's metered numbers, 80/4.5 is 100/6." src={['aa-gina25', 'aa-gina26', 'aa-nhlbi', 'aa-airsupra', 'aa-aero']}>
      <div className="space-y-2">
        <Segmented label="Age" value={age} options={[{ v: '6', l: '6 to 11' }, { v: '12', l: '12 to 17' }, { v: '18', l: '18 and over' }]} onChange={setAge} />
        <Segmented label="Inhaler" value={dev} options={[{ v: 'bf', l: 'Budesonide-formoterol' }, { v: 'icssaba', l: 'Albuterol-budesonide' }, { v: 'aero', l: 'Symbicort Aerosphere' }, { v: 'sep', l: 'Albuterol plus separate steroid' }]} onChange={setDev} />
        <Segmented label="Step" value={step} options={[{ v: '1', l: 'Step 1' }, { v: '2', l: 'Step 2' }, { v: '3', l: 'Step 3' }, { v: '4', l: 'Step 4' }]} onChange={setStep} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Five years and under: another plan, on the page <Go id="asthma-children">asthma in young children</Go>.</p>
      {bad ? <div className="mt-3"><Verdict tone="stop" title="Not this inhaler here">{r.stop}</Verdict></div> : (<>
        <div className="mt-3 rounded-xl border p-3 text-sm" aria-live="polite">
          <div className="font-semibold">{r.drug}</div>
          <div><b>Every day:</b> {r.daily}.</div><div><b>When needed:</b> {r.asNeeded}.</div>
          {r.limit > 0 && (dev === 'bf' || dev === 'icssaba') && <div><b>Get help the same day above:</b> {r.limit} puffs in 24 hours, daily puffs included.</div>}
          <div className="mt-1 text-muted-foreground">{r.note}</div>
        </div>
        {(dev === 'bf' || dev === 'icssaba') && <>
          <div className="mt-3"><Slider label="As-needed puffs taken today" value={extra} min={0} max={14} onChange={setExtra} /></div>
          <svg viewBox="0 0 360 76" className="mt-2 h-auto w-full" role="img" aria-label={`${total} puffs today, limit ${r.limit}`}>
            <title>{`${total} puffs today, limit ${r.limit}`}</title>
            {Array.from({ length: cells }, (_, i) => { const w = 340 / cells; const x = 10 + i * w; const kind = i < base ? 'd' : i < total ? 'p' : 'n'; return <g key={i}><rect x={x + 1} y={22} width={w - 2} height={26} rx={4} fill={kind === 'n' ? 'currentColor' : i >= r.limit ? RED : kind === 'd' ? BLUE : AMBER} fillOpacity={kind === 'n' ? 0.1 : 1} /></g>; })}
            <line x1={10 + (340 / cells) * r.limit} x2={10 + (340 / cells) * r.limit} y1={14} y2={56} stroke={RED} strokeWidth={2.5} /><text x={10 + (340 / cells) * r.limit} y={11} textAnchor="middle" fontSize={10} className="fill-current">limit {r.limit}</text>
            <text x={10} y={68} fontSize={10} className="fill-current">{base} daily + {extra} as needed = {total} puffs</text>
          </svg>
          <Key items={[{ label: 'daily puffs', hue: 212 }, { label: 'as-needed puffs', hue: 38 }]} />
          <div className="mt-2"><Verdict tone={over ? 'stop' : total === r.limit ? 'warn' : 'ok'} title={over ? 'Over the limit: medical care today' : `${r.limit - total} puff${r.limit - total === 1 ? '' : 's'} left before the limit`}>{over ? 'Needing this much means an attack is under way. Do not simply take more.' : 'The limit is a line for calling, not a target. As-needed use on most days for weeks also means a visit.'}</Verdict></div>
        </>}
        {r.off && <p className="mt-2 text-xs text-muted-foreground">As-needed use is not on the US label of any budesonide-formoterol inhaler: GINA and the US guideline recommend it, some insurers limit refills. Write "daily and as needed" and the puffs a day on the prescription.</p>}
      </>)}
    </Frame>
  );
}

/* ───────────── 3c. steroid dose ───────────── */
const BAND_HUE: Record<Band, number> = { under: 210, low: 150, medium: 38, high: 350 };
function IcsDose() {
  const [kid, setKid] = useState(false); const [id, setId] = useState('fp'); const [k, setK] = useState(60); const d = ICS.find((x) => x.id === id) ?? ICS[0]; const b = kid && d.kid ? d.kid : d.adult;
  const max = b[2] * 1.5; const dose = Math.max(10, Math.round((clamp(k, 5, 100) / 100) * max / 10) * 10); const band = icsBand(dose, b); const x = dose / b[1]; const ben = benefit(x); const h = HARM[band]; const top = max / b[1];
  const W = (v: number) => 12 + (v / max) * 336;
  return (
    <Frame id="ics-dose" title="Low, medium, high: what you gain" sub="Bands are GINA total daily metered doses. The benefit curve is a teaching curve fitted to one finding: 80 to 90% of the effect is reached by the top of the low range." src={['aa-gina25', 'aa-beasley', 'aa-bloom', 'aa-camp']}>
      <div className="space-y-2"><Segmented label="Age" value={kid ? 'k' : 'a'} options={[{ v: 'k', l: '6 to 11 years' }, { v: 'a', l: '12 and over' }]} onChange={(v) => setKid(v === 'k')} /><Segmented label="Steroid" value={id} options={ICS.map((i) => ({ v: i.id, l: i.name }))} onChange={setId} /></div>
      <div className="mt-3"><Slider label="Total a day" value={dose} min={10} max={Math.round(max / 10) * 10} step={10} unit=" mcg" onChange={(v) => setK((v / max) * 100)} /></div>
      <svg viewBox="0 0 360 58" className="h-auto w-full" role="img" aria-label={`${dose} micrograms a day is ${band}`}>
        <title>{`${d.name} ${dose} micrograms a day: ${band}`}</title>
        {([['', 0, b[0], 210], ['low', b[0], Math.max(b[1], b[0] * 1.06), 150], ['medium', b[1], b[2], 38], ['high', b[2], max, 350]] as const).map(([l, lo, hi, hue]) => <g key={`${l}-${lo}`}><rect x={W(lo)} y={18} width={Math.max(0, W(hi) - W(lo) - 1.5)} height={18} rx={3} fill={`hsl(${hue} 65% 48%)`} fillOpacity={l ? 0.85 : 0.35} />{l && W(hi) - W(lo) > 30 && <text x={(W(lo) + W(hi)) / 2} y={31} textAnchor="middle" fontSize={11} fontWeight={700} fill="hsl(0 0% 100%)">{l}</text>}</g>)}
        {[...new Set(b)].map((v) => <text key={v} x={W(v)} y={50} textAnchor="middle" fontSize={10} className="fill-current">{v}</text>)}
        <path d={`M${W(Math.min(dose, max))},17l-6,-11h12z`} fill="currentColor" />
      </svg>
      <Plot h={215} x={[0, top]} y={[0, 100]} xLabel="Dose as a multiple of the top of the low range" yLabel="% of the most it can do" xTicks={[0, 1, 2, 3]} yTicks={[0, 25, 50, 75, 100]} title={`Benefit ${ben.toFixed(0)} percent, harm band ${band}`}>
        {(sx, sy) => <g fill="none">
          {([[0, 1, 0], [1, b[2] / b[1], 1], [b[2] / b[1], top, 2]] as const).map(([lo, hi, i]) => i > 0 && <rect key={i} x={sx(lo)} width={Math.max(0, sx(hi) - sx(lo))} y={sy(i === 1 ? 24 : 44)} height={sy(0) - sy(i === 1 ? 24 : 44)} fill={RED} fillOpacity={0.22} />)}
          <text x={sx((1 + b[2] / b[1]) / 2)} y={sy(8)} textAnchor="middle" fontSize={10} fill="currentColor">pneumonia x2.3</text><text x={sx((b[2] / b[1] + top) / 2)} y={sy(28)} textAnchor="middle" fontSize={10} fill="currentColor">x4.1</text>
          <path d={pathOf(Array.from({ length: 60 }, (_, i) => [(top * i) / 59, benefit((top * i) / 59)] as [number, number]), sx, sy)} stroke={GREEN} strokeWidth={2.6} /><circle cx={sx(Math.min(x, top))} cy={sy(ben)} r={5} fill={GREEN} />
        </g>}
      </Plot>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"><Stat label="Band" value={band === 'under' ? 'below low' : band} tone={`hsl(${BAND_HUE[band]} 70% 42%)`} /><Stat label="Share of full benefit" value={`${ben.toFixed(0)}%`} /><Stat label="Extra pneumonias, 1,000 adults, 1 year" value={h.extra.toFixed(0)} tone={h.extra ? RED : undefined} /></div>
      <div className="mt-3" aria-live="polite"><Verdict tone={band === 'high' ? 'stop' : band === 'medium' ? 'warn' : 'ok'} title={band === 'high' ? 'High dose: a short stay, with a specialist' : band === 'medium' ? 'Medium: only if low, taken well, is not enough' : band === 'low' ? 'Low: where most people belong' : 'Below the low range'}>{band === 'high' || band === 'medium' ? 'The curve is flat here: adding a long-acting bronchodilator usually gains more than doubling the steroid.' : 'Most of the effect for almost none of the harm.'} The harm bars come from UK adults new to inhaled steroids (low up to 200, medium 201 to 599, high 600 mcg or more of beclomethasone equivalent), and sicker people get higher doses. In children, 400 mcg of budesonide a day for 4 to 6 years cost 1.2 cm of adult height, lost in the first 2 years: measure height at least once a year.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 3d. step down now? ───────────── */
const DOWN_L: { v: Down; l: string }[] = [{ v: 'down', l: 'Step down now' }, { v: 'wait', l: 'Controlled, but wait' }, { v: 'up', l: 'Not controlled: check, then step up' }];
function StepDown() {
  const q = useOne<Down>(); const p = useMemo(() => downPt(q.seed), [q.seed]); const [how, setHow] = useState<'keep' | 'stop'>('stop'); const s = stopRates();
  return (
    <Frame id="step-down" title="Is it time to step down?" sub="A new patient each time. Look for 3 months of control, then for a reason to wait." src={['aa-gina26', 'aa-rank']}>
      <p className="mb-2 text-sm"><b>{p.who}</b>, on {p.on}.</p>
      <ul className="mb-3 grid gap-1.5 text-sm sm:grid-cols-2">{p.rows.map((r) => <li key={r.l} className="flex justify-between gap-3 rounded-xl bg-muted/60 px-3 py-1.5"><span className="text-muted-foreground">{r.l}</span><b className="text-right">{r.v}</b></li>)}</ul>
      <svg viewBox="0 0 360 44" className="mb-2 h-auto w-full" role="img" aria-label={`${p.months} months of control, 3 needed`}>
        <title>{`${p.months} months of good control; 3 are needed`}</title>
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={6 + i * 29} y={6} width={27} height={16} rx={4} fill={i < p.months ? GREEN : 'currentColor'} fillOpacity={i < p.months ? 0.9 : 0.12} />)}
        <line x1={6 + 3 * 29 - 1} x2={6 + 3 * 29 - 1} y1={2} y2={28} stroke="currentColor" strokeWidth={2} /><text x={6 + 3 * 29 + 2} y={39} textAnchor="middle" fontSize={10} className="fill-current">3 months of control</text>
      </svg>
      <Ask ask="Today?" options={DOWN_L} pick={q.pick} right={p.right} onPick={(v) => q.answer(v, p.right)} open={q.open} />
      <div className="mt-3 flex flex-wrap items-center gap-2"><NextBtn onClick={q.next} /><Score ok={q.ok} n={q.n} /></div>
      {q.open && <div className="mt-3" aria-live="polite"><Verdict tone={q.pick === p.right ? 'ok' : 'warn'} title={DOWN_L.find((x) => x.v === p.right)?.l ?? ''}>{p.why} {p.right === 'down' && <><b>First move:</b> {p.first} Leave a written plan for bad days and look again in 2 to 3 months.</>}</Verdict></div>}
      <div className="mt-5 border-t pt-4">
        <h4 className="mb-2 text-sm font-semibold">Why never to zero: 100 people well controlled on a low dose, 27 weeks later</h4>
        <Segmented value={how} options={[{ v: 'keep', l: 'Go on with the low dose' }, { v: 'stop', l: 'Stop the inhaled steroid' }]} onChange={setHow} />
        <div className="mt-2"><Crowd n={100} title={`${Math.round(how === 'stop' ? s.stop : s.keep)} of 100 had an attack`} groups={how === 'stop' ? [{ count: Math.round(s.keep), label: 'attack anyway', hue: 38 }, { count: Math.round(s.stop) - Math.round(s.keep), label: 'attack because the steroid was stopped', hue: 350 }] : [{ count: Math.round(s.keep), label: 'attack', hue: 38 }]} /></div>
        <p className="mt-1 text-xs text-muted-foreground">Seven trials: risk ratio 2.35, 23 more per 100. The two rates here are worked out from those two numbers. "Attack" was defined broadly in most trials.</p>
      </div>
    </Frame>
  );
}

// Asthma: diagnosis, control, steps.
export const TOOLS_AA: Record<string, () => ReactElement> = {
  'spiro-lab': () => <SpiroLab />,
  'peak-flow-diary': () => <PeakFlowDiary />,
  'odds-of-asthma': () => <OddsOfAsthma />,
  'control-check': () => <ControlCheck />,
  'severity-old-new': () => <SeverityOldNew />,
  'puff-counter': () => <PuffCounter />,
  'step-sim': () => <StepSim />,
  'track-picker': () => <TrackPicker />,
  'ics-dose': () => <IcsDose />,
  'step-down': () => <StepDown />,
};
