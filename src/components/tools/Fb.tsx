/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Pause, Play, Plus, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict, type Tone } from '@/components/ui/Controls';
import { Crowd } from '@/components/care/Crowd';
import { GrowthChart } from '@/components/care/GrowthChart';
import { Timeline } from '@/components/care/Timeline';
import { Key, Trend } from '@/components/care/Trend';
import { BodyMap } from '@/components/skin/BodyMap';
import { atZ } from '@/lib/growth';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ASKS, CAUSES, CLUES, EMPTY30, GOOD30, HEARTS, HELP, KID, LADDERS, NONE, PEF_DRUGS, PILLARS, PILLAR_RR, SLOTS, TASKS, TRIGS, amyloid, autopilot, causesAt, childCase, course, crt, dayText, decline, dosesAt, doseWeeks, drivers, flare, fourOn, icd, mayStep, month30, pefPerson, pefPlan, product, ross, round, savedBy, snag, targetIndex, taskOk, weeksToTarget, withHr,
  type Ask, type Baby, type Clue, type Dev, type Doses, type Keep, type Kind, type Pillar, type Pef, type PefDrug, type Plan30, type Sweat, type TaskId, type Trig, type Visit,
} from '@/lib/clinical/fb';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const hsl = (h: number) => `hsl(${h} 70% 50%)`;
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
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
const Small = ({ children }: { children: ReactNode }) => <p className="mt-2 text-xs text-muted-foreground">{children}</p>;

/* ───────────── 1a. four pillars ───────────── */
function Lanes({ visits, week, draft }: { visits: Visit[]; week: number; draft: Doses }) {
  const x = (w: number) => 92 + (w / 12) * 258; const H = 36;
  return (
    <svg viewBox="0 0 360 178" className="h-auto w-full" role="img" aria-label="Dose of each pillar over 12 weeks">
      <title>{`Dose of each pillar from week 0 to week 12, now week ${week}`}</title>
      {PILLARS.map((p, i) => {
        const base = 32 + i * (H + 2); const wk = Array.from({ length: 12 }, (_, w) => ({ w, s: p.share[dosesAt(visits, w)[p.id]] })).filter((c) => c.w < week);
        return (
          <g key={p.id}>
            <rect x={92} y={base - H + 6} width={258} height={H - 6} rx={3} fill="currentColor" fillOpacity={0.06} />
            <line x1={92} x2={350} y1={base - H + 8} y2={base - H + 8} stroke={hsl(p.hue)} strokeDasharray="3 3" strokeOpacity={0.7} />
            {wk.map((c) => c.s > 0 && <rect key={c.w} x={x(c.w)} width={258 / 12 - 0.6} y={base - (H - 8) * Math.max(0.2, c.s)} height={(H - 8) * Math.max(0.2, c.s)} fill={hsl(p.hue)} fillOpacity={0.85} />)}
            {week < 12 && p.share[draft[p.id]] > 0 && <rect x={x(week)} width={258 / 12 - 0.6} y={base - (H - 8) * Math.max(0.2, p.share[draft[p.id]])} height={(H - 8) * Math.max(0.2, p.share[draft[p.id]])} fill="none" stroke={hsl(p.hue)} strokeWidth={1.6} strokeDasharray="3 2" />}
            <text x={4} y={base - 11} fontSize={10.5} fill="currentColor">{p.name}</text>
          </g>
        );
      })}
      <line x1={x(week)} x2={x(week)} y1={2} y2={148} stroke="currentColor" strokeWidth={1.3} />
      <g fontSize={10} fill="currentColor" className="text-muted-foreground">{[0, 2, 4, 6, 8, 10, 12].map((w) => <text key={w} x={x(w)} y={161} textAnchor="middle">{w}</text>)}<text x={221} y={174} textAnchor="middle">weeks (dashed line = target dose)</text></g>
    </svg>
  );
}
function FourPillars() {
  const [hid, setHid] = useState(HEARTS[0].id); const h = HEARTS.find((x) => x.id === hid) ?? HEARTS[0];
  const [visits, setVisits] = useState<Visit[]>([]); const [week, setWeek] = useState(0); const [draft, setDraft] = useState<Doses>({ ...NONE, ras: 1, sglt2: 1 }); const [breach, setBreach] = useState<string[]>([]); const [view, setView] = useState<'bp' | 'k' | 'gfr'>('bp'); const [who, setWho] = useState<'you' | 'fast' | 'slow'>('you');
  const all = useMemo(() => course(h, visits, 12), [h, visits]); const v = all[week]; const held = dosesAt(visits, week === 0 ? -1 : week);
  const reset = (id = hid) => { setHid(id); setVisits([]); setWeek(0); setDraft({ ...NONE }); setBreach([]); setWho('you'); };
  const watch = (s: 'fast' | 'slow') => { const a = autopilot(h, s); setVisits(a); setWeek(12); setDraft(a[a.length - 1].doses); setBreach([]); setWho(s); };
  const go = (gap: number) => {
    const bad = PILLARS.filter((p) => draft[p.id] > held[p.id] && mayStep(p.id, v, h, held[p.id]).call !== 'step').map((p) => `Week ${week}, ${p.name}: ${mayStep(p.id, v, h, held[p.id]).why}`);
    setBreach((b) => [...b, ...bad]); setVisits((a) => [...a, { week, doses: draft }]); setWeek(Math.min(12, week + gap));
  };
  const done = week >= 12; const yours = doseWeeks(visits); const fast = useMemo(() => autopilot(h, 'fast'), [h]); const slow = useMemo(() => autopilot(h, 'slow'), [h]); const four = fourOn(visits);
  const shown = all.filter((p) => p.week <= week); const pts = (f: (p: (typeof all)[number]) => number): [number, number][] => shown.map((p) => [p.week, round(f(p), 1)]);
  const bars: { l: string; n: number; hue: number }[] = [{ l: who === 'you' ? 'You' : 'Shown', n: yours, hue: 262 }, { l: 'Fast clinic', n: doseWeeks(fast), hue: 150 }, { l: 'One drug a month', n: doseWeeks(slow), hue: 20 }];
  return (
    <Frame id="four-pillars" title="Twelve weeks, four pillars" sub="Set today's doses, choose the next visit, see how the numbers answer. The size of each answer is a teaching model." src={['fb-strong', 'fb-esc26', 'fb-nps', 'fb-ccjm']}>
      <Segmented label="Who is in front of you" value={hid} options={HEARTS.map((x) => ({ v: x.id, l: x.name }))} onChange={(id) => reset(id)} />
      <p className="my-2 text-sm">{h.story}</p>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"><Stat label="Systolic" value={Math.round(v.sbp)} tone={v.sbp < 90 ? RED : undefined} /><Stat label="Pulse" value={Math.round(v.hr)} tone={v.hr < 50 ? RED : undefined} /><Stat label="Potassium" value={v.k.toFixed(1)} tone={v.k > 5.5 ? RED : v.k > 5 ? AMBER : undefined} /><Stat label="eGFR" value={Math.round(v.egfr)} tone={v.egfr < 0.7 * h.egfr ? RED : undefined} /></div>
      <div className="mt-3"><Lanes visits={visits} week={week} draft={draft} /></div>
      {!done ? (
        <div className="mt-2 space-y-2">
          <div className="text-sm font-semibold">Week {week}: today&apos;s decision</div>
          {PILLARS.map((p) => {
            const m = mayStep(p.id, v, h, held[p.id]); const top = Math.min(p.steps.length - 1, held[p.id] + 1); const cur = draft[p.id];
            return (
              <div key={p.id} className="rounded-xl border p-2" style={{ borderLeft: `4px solid ${hsl(p.hue)}` }}>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{p.name}: {p.steps[cur]}</div><div className="text-xs text-muted-foreground">{p.drug}</div></div>
                  <button type="button" aria-label={`${p.name}: one step down`} disabled={cur <= 0} onClick={() => setDraft({ ...draft, [p.id]: cur - 1 })} className="rounded-lg border p-2 hover:bg-muted disabled:opacity-30"><Minus className="h-4 w-4" /></button>
                  <button type="button" aria-label={`${p.name}: one step up`} disabled={cur >= top} onClick={() => setDraft({ ...draft, [p.id]: cur + 1 })} className="rounded-lg border p-2 hover:bg-muted disabled:opacity-30"><Plus className="h-4 w-4" /></button>
                </div>
                {held[p.id] < p.steps.length - 1 || m.call !== 'step' ? <div className="mt-1 text-xs" style={{ color: m.call === 'step' ? GREEN : m.call === 'hold' ? AMBER : RED }}>{m.call === 'step' ? '✓ ' : '! '}{m.why}</div> : <div className="mt-1 text-xs" style={{ color: GREEN }}>✓ At target.</div>}
                {p.id === 'ras' && h.acei && week === 0 && cur > 0 && <div className="mt-1 text-xs text-muted-foreground">Lisinopril was taken this morning: the first ARNI tablet waits 36 hours, so tomorrow evening.</div>}
              </div>
            );
          })}
          <div className="flex flex-wrap items-center gap-2"><span className="text-sm">See again in</span>{[1, 2, 4].map((g) => <Button key={g} variant={g === 1 ? 'primary' : 'soft'} onClick={() => go(g)}>{g} week{g > 1 ? 's' : ''}</Button>)}</div>
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          <Verdict tone={breach.length ? 'warn' : yours > 0.8 * doseWeeks(fast) ? 'ok' : 'info'} title={`${Math.round(yours)}% of all possible target dose-weeks used, all four on ${four === null ? 'never' : `at week ${four}`}`}>
            {breach.length ? <ul className="list-disc pl-4">{breach.slice(0, 4).map((b, i) => <li key={i}>{b}</li>)}</ul> : 'No step broke a limit.'}
          </Verdict>
          <div className="space-y-1">{bars.map((b) => <div key={b.l} className="flex items-center gap-2 text-xs"><span className="w-24 shrink-0">{b.l}</span><span className="h-3 flex-1 rounded-full bg-muted"><span className="block h-3 rounded-full" style={{ width: `${Math.min(100, b.n)}%`, background: hsl(b.hue) }} /></span><span className="w-9 text-right tabular-nums">{Math.round(b.n)}%</span></div>)}</div>
          <p className="text-sm">STRONG-HF tested this race in people leaving the hospital: full doses within 2 weeks plus 4 visits in 2 months. Dead or back in hospital with heart failure by day 180: <b>15 of 100</b> against <b>23 of 100</b> with usual care.</p>
        </div>
      )}
      <div className="mt-3 rounded-xl border p-2">
        <Segmented value={view} options={[{ v: 'bp', l: 'Pressure, pulse' }, { v: 'k', l: 'Potassium' }, { v: 'gfr', l: 'eGFR' }]} onChange={setView} />
        {view === 'bp' && <><Trend title="Systolic pressure and pulse by week" x={[0, 12]} y={[40, 140]} xLabel="Weeks" yLabel="mmHg and beats a minute" series={[{ name: 'sbp', pts: pts((p) => p.sbp), hue: 212, dots: true }, { name: 'hr', pts: pts((p) => p.hr), hue: 275, dots: true, dash: true }]} now={week} h={180} /><Key items={[{ label: 'Systolic', hue: 212 }, { label: 'Pulse', hue: 275, dash: true }]} /></>}
        {view === 'k' && <Trend title="Potassium by week" x={[0, 12]} y={[3.5, 6.5]} yTicks={[4, 5, 5.5, 6]} xLabel="Weeks" yLabel="mmol/L" band={{ lo: 4, hi: 5, label: 'free to step' }} series={[{ name: 'k', pts: pts((p) => p.k), hue: 35, dots: true }]} now={week} h={180} />}
        {view === 'gfr' && <Trend title="eGFR by week" x={[0, 12]} y={[0, 90]} xLabel="Weeks" yLabel="mL/min/1.73 m²" band={{ lo: 0.7 * h.egfr, hi: h.egfr, label: 'fall up to 30%: go on' }} series={[{ name: 'g', pts: pts((p) => p.egfr), hue: 190, dots: true }]} now={week} h={180} />}
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Start again</Button><Button variant="soft" onClick={() => watch('fast')}><Play className="h-4 w-4" /> Watch the fast clinic</Button><Button variant="soft" onClick={() => watch('slow')}><Play className="h-4 w-4" /> Watch one drug a month</Button></div>
    </Frame>
  );
}

/* ───────────── 1b. pillar arithmetic ───────────── */
const HUE: Record<Pillar, number> = { ras: 212, bb: 275, mra: 35, sglt2: 158 };
function PillarMath() {
  const [base, setBase] = useState(300); const [order, setOrder] = useState<Pillar[]>(['bb', 'mra']);
  const rows = savedBy(base, order); const hr = product(order); const left = withHr(base, hr);
  return (
    <Frame id="pillar-math" title="Add a pillar, count the people" sub="1,000 people with reduced EF on an ACE inhibitor alone. Tap the pillars in any order." src={['fb-paradigm', 'fb-merit', 'fb-rales', 'fb-sglt2meta', 'fb-tromp', 'fb-vadu']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{(Object.keys(PILLAR_RR) as Pillar[]).map((p) => <Chip key={p} on={order.includes(p)} onClick={() => setOrder((o) => (o.includes(p) ? o.filter((x) => x !== p) : [...o, p]))}>{PILLAR_RR[p].label} <span className="text-muted-foreground">×{PILLAR_RR[p].rr.toFixed(2)}</span></Chip>)}</div>
      <Slider label="Deaths per 1,000 over the period without them" value={base} min={100} max={500} step={10} onChange={setBase} hint="About 290 in 4 years in the placebo arm of SCD-HeFT, on older drugs." />
      <div className="mt-3"><Crowd n={1000} title={`Of 1,000 people, ${Math.round(left)} die with the chosen pillars`} groups={[{ count: left, label: 'still die', hue: 350 }, ...rows.map((r) => ({ count: r.saved, label: `alive by ${PILLAR_RR[r.p].label.split(' ')[0] === 'ARNI' ? 'ARNI' : PILLAR_RR[r.p].label}`, hue: HUE[r.p] }))]} /></div>
      <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="Combined ratio" value={hr.toFixed(2)} /><Stat label="Deaths" value={`${Math.round(left)}`} tone={RED} /><Stat label="Deaths avoided" value={`${Math.round(base - left)}`} tone={GREEN} /></div>
      <p className="mt-2 text-sm tabular-nums">{order.length ? `${order.map((p) => PILLAR_RR[p].rr.toFixed(2)).join(' × ')} = ${hr.toFixed(2)}` : 'No pillar chosen: ratio 1.00'}</p>
      <Verdict tone="info" title="Order changes the credit, not the total">The pillar added last always looks smaller, because fewer deaths are left to prevent. Multiplying assumes that each drug works as well on top of the others; most people in RALES had no beta blocker. Two published checks: a network of 75 trials gives a ratio of 0.39 for all four against none, and a cross-trial estimate gives 0.53 against an ACE inhibitor or ARB plus beta blocker.</Verdict>
      <Small>Ratios are for death from any cause: PARADIGM-HF 0.84, MERIT-HF 0.66, RALES 0.70, DAPA-HF with EMPEROR-Reduced 0.87.</Small>
    </Frame>
  );
}

/* ───────────── 1c. target dose ───────────── */
function TargetDose() {
  const [id, setId] = useState('carvedilol'); const [step, setStep] = useState(1); const [kg, setKg] = useState(78);
  const l = LADDERS.find((x) => x.id === id) ?? LADDERS[0]; const top = targetIndex(l, kg); const s = Math.min(step, top); const share = Math.round((100 * l.doses[s]) / l.doses[top]); const n = l.doses.length; const bw = Math.min(62, 330 / n - 8);
  return (
    <Frame id="target-dose" title="Climb to the dose that was tested" sub="Pick a drug, put the person on a step." src={[...new Set([l.src, 'fb-esc21', 'fb-ccjm', 'fb-nps'])]}>
      <div className="flex flex-wrap gap-1.5">{LADDERS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => { setId(x.id); setStep(0); }}><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: hsl(x.hue) }} />{x.name}</Chip>)}</div>
      <svg viewBox="0 0 360 190" className="mt-3 h-auto w-full" role="img" aria-label={`Dose steps of ${l.name}`}>
        <title>{`${l.name}: ${l.labels.join(', ')}`}</title>
        {l.doses.map((d, i) => {
          const H = 26 + 100 * ((i + 1) / n); const x = 15 + (i * 330) / n + (330 / n - bw) / 2; const off = i > top;
          return (
            <g key={d} opacity={off ? 0.3 : 1}>
              <rect x={x} y={152 - H} width={bw} height={H} rx={5} fill={hsl(l.hue)} fillOpacity={i <= s ? 0.9 : 0.25} stroke={i === s ? 'currentColor' : 'none'} strokeWidth={1.8} />
              <text x={x + bw / 2} y={146 - H} textAnchor="middle" fontSize={11} fontWeight={600} fill="currentColor">{l.labels[i]}</text>
              {i === top && <text x={x + bw / 2} y={168} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">target</text>}
              {i === s && i !== top && <text x={x + bw / 2} y={168} textAnchor="middle" fontSize={11} fill="currentColor">now</text>}
            </g>
          );
        })}
        <line x1={10} x2={350} y1={152} y2={152} stroke="currentColor" strokeOpacity={0.5} /><text x={180} y={185} textAnchor="middle" fontSize={10.5} fill="currentColor" className="text-muted-foreground">{`${l.often}, ${l.weeks ? `one step ${l.every}` : 'no steps to climb'}`}</text>
      </svg>
      <div className="grid gap-3 sm:grid-cols-2">{n > 1 && <Slider label="Step now" value={s + 1} min={1} max={n} onChange={(v) => setStep(v - 1)} />}{id === 'carvedilol' && <Slider label="Weight" value={kg} min={45} max={130} unit=" kg" onChange={setKg} hint={`${Math.round(kg * 2.205)} lb. The 50 mg step opens above 85 kg.`} />}</div>
      <div className="mt-3 grid grid-cols-2 gap-2"><Stat label="Share of target" value={`${share}%`} tone={share >= 100 ? GREEN : share >= 50 ? AMBER : RED} /><Stat label="Shortest time to target" value={weeksToTarget(l, s, kg) ? `${weeksToTarget(l, s, kg)} weeks` : 'there'} /></div>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm"><li>{l.note}</li><li><b>Watch:</b> {l.watch}.</li><li><b>Limit:</b> {l.limit}.</li></ul>
      <Small>A low dose is better than none: the four drugs at a low dose come before any one drug at the full dose.</Small>
    </Frame>
  );
}

/* ───────────── 1d. keep, cut, stop ───────────── */
const KEEPS: { v: Keep; l: string }[] = [{ v: 'keep', l: 'Keep the dose' }, { v: 'cut', l: 'Go back one step' }, { v: 'stop', l: 'Stop it' }];
function StopOrStay() {
  const q = useQuiz<Keep>(2); const s = useMemo(() => snag(q.seed), [q.seed]); const x = (v: number) => 20 + ((Math.min(s.hi, Math.max(s.lo, v)) - s.lo) / Math.max(1e-6, s.hi - s.lo)) * 320; const down = s.kind === 'pressure' || s.kind === 'pulse';
  const zone = s.cuts.length === 2 ? [[s.lo, s.cuts[0]], [s.cuts[0], s.cuts[1]], [s.cuts[1], s.hi]] : []; const cols = down ? [RED, AMBER, GREEN] : [GREEN, AMBER, RED];
  return (
    <Frame id="stop-or-stay" title="Keep, cut or stop?" sub="Endless calls from the lab and the living room. Most of them do not end a pillar." src={['fb-nps', 'fb-arnicons', 'fb-optim', 'fb-rales']}>
      <div className="rounded-xl border p-3"><div className="text-xs text-muted-foreground">On {s.drug}</div><div className="text-sm font-medium">{s.line}</div>
        {s.cuts.length === 2 && <svg viewBox="0 0 360 62" className="mt-2 h-auto w-full" role="img" aria-label={`${s.title}: ${s.value} ${s.unit}`}><title>{`${s.title} ${s.value} ${s.unit}`}</title>
          <rect x={20} y={26} width={320} height={12} rx={6} fill="currentColor" fillOpacity={0.12} />{q.guess && zone.map(([a, b], i) => <rect key={i} x={x(a)} width={Math.max(0, x(b) - x(a))} y={26} height={12} fill={cols[i]} fillOpacity={0.75} />)}
          <path d={`M${x(s.value)},24 l-6,-9 h12z`} fill="currentColor" /><line x1={x(s.value)} x2={x(s.value)} y1={24} y2={40} stroke="currentColor" strokeWidth={2} />
          <text x={Math.min(300, Math.max(60, x(s.value)))} y={11} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{s.value} {s.unit}</text>
          {q.guess && s.cuts.map((c) => <text key={c} x={x(c)} y={52} textAnchor="middle" fontSize={10.5} fill="currentColor">{c}</text>)}</svg>}
      </div>
      <div className="mt-3"><Guess q={q} options={KEEPS} right={s.right} ask="What happens to this drug today?" /></div>
      {q.guess && <div className="mt-3 space-y-2"><Verdict tone={q.guess === s.right ? 'ok' : 'warn'} title={`${KEEPS.find((k) => k.v === s.right)?.l}`}>{s.why} <span className="mt-1 block"><b>Next:</b> {s.next}</span></Verdict><Next onClick={q.next}>Next call</Next></div>}
      {!q.guess && <Small>Guess first. The colored zones appear after the answer. What to measure and how often for every drug: <Go id="drug-monitoring">drug monitoring</Go>.</Small>}
    </Frame>
  );
}

/* ───────────── 2a. preserved EF plan ───────────── */
const FOREST: { t: string; who: string; hr: number; lo: number; hi: number; abs: string }[] = [
  { t: 'EMPEROR-Preserved', who: 'empagliflozin', hr: 0.79, lo: 0.69, hi: 0.9, abs: '13.8 vs 17.1% in 26 months' }, { t: 'DELIVER', who: 'dapagliflozin', hr: 0.82, lo: 0.73, hi: 0.92, abs: '16.4 vs 19.5% in 2.3 years' }, { t: 'FINEARTS-HF', who: 'finerenone', hr: 0.84, lo: 0.74, hi: 0.95, abs: 'all events, EF 40% or more' }, { t: 'SUMMIT', who: 'tirzepatide, BMI 30+', hr: 0.62, lo: 0.41, hi: 0.95, abs: '9.9 vs 15.3%' }, { t: 'SPIRIT-HF', who: 'spironolactone', hr: 1.18, lo: 0.72, hi: 1.92, abs: 'half the planned size' },
];
function Forest() {
  const x = (v: number) => 176 + ((Math.log(v) - Math.log(0.4)) / (Math.log(2) - Math.log(0.4))) * 172;
  return (
    <svg viewBox="0 0 360 206" className="h-auto w-full" role="img" aria-label="Trials with preserved EF">
      <title>Hazard or rate ratio for cardiovascular death or worsening heart failure in five trials</title>
      <line x1={x(1)} x2={x(1)} y1={8} y2={176} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="3 3" />
      {FOREST.map((f, i) => { const y = 20 + i * 33; const c = f.hi < 1 ? 'hsl(150 60% 42%)' : 'hsl(30 70% 50%)'; return <g key={f.t}><text x={4} y={y} fontSize={11} fontWeight={600} fill="currentColor">{f.t}</text><text x={4} y={y + 12} fontSize={10} fill="currentColor" className="text-muted-foreground">{f.who}</text><line x1={x(f.lo)} x2={x(f.hi)} y1={y} y2={y} stroke={c} strokeWidth={2.4} /><rect x={x(f.hr) - 4.5} y={y - 4.5} width={9} height={9} fill={c} /><text x={x(f.hr)} y={y + 16} textAnchor="middle" fontSize={10} fill="currentColor">{f.hr.toFixed(2)}</text></g>; })}
      <g fontSize={10} fill="currentColor" className="text-muted-foreground">{[0.5, 0.75, 1, 1.5, 2].map((v) => <text key={v} x={x(v)} y={188} textAnchor="middle">{v}</text>)}<text x={x(0.98)} y={202} textAnchor="end">better with drug</text><text x={x(1.04)} y={202}>worse</text></g>
    </svg>
  );
}
function DriverWheel({ p }: { p: Pef }) {
  const ds = drivers(p); const at = (i: number, r: number) => { const a = -Math.PI / 2 + (i / ds.length) * 2 * Math.PI; return [150 + Math.cos(a) * r * 1.25, 100 + Math.sin(a) * r]; };
  return (
    <svg viewBox="0 0 300 204" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label="What drives this heart failure">
      <title>{`Drivers: ${ds.filter((d) => d.on).map((d) => d.name).join(', ') || 'none of the common ones'}`}</title>
      {ds.map((d, i) => { const [x, y] = at(i, 70); return <g key={d.id}><line x1={150} y1={100} x2={x} y2={y} stroke={d.on ? 'hsl(28 85% 50%)' : 'currentColor'} strokeOpacity={d.on ? 1 : 0.2} strokeWidth={d.on ? 5 : 1.5} /><ellipse cx={x} cy={y} rx={37} ry={17} fill="hsl(var(--card))" stroke={d.on ? 'hsl(28 85% 50%)' : 'currentColor'} strokeOpacity={d.on ? 1 : 0.3} strokeWidth={d.on ? 2.4 : 1} /><text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={d.on ? 700 : 400} fill="currentColor" opacity={d.on ? 1 : 0.6}>{d.name}</text></g>; })}
      <path d="M150,128 C116,104 118,76 136,76 C145,76 150,84 150,89 C150,84 155,76 164,76 C182,76 184,104 150,128Z" fill="hsl(350 65% 55%)" /><text x={150} y={104} textAnchor="middle" fontSize={11} fontWeight={700} fill="hsl(0 0% 100%)">EF {p.ef}</text>
    </svg>
  );
}
function HfpefPlan() {
  const [seed, setSeed] = useState(3); const [pick, setPick] = useState<PefDrug[]>([]); const [open, setOpen] = useState(false); const [sum, setSum] = useState([0, 0]);
  const p = useMemo(() => pefPerson(seed), [seed]); const plan = pefPlan(p); const right = PEF_DRUGS.filter((d) => plan[d.id].use === pick.includes(d.id)).length;
  const check = () => { setOpen(true); setSum(([a, b]) => [a + right, b + PEF_DRUGS.length]); };
  return (
    <Frame id="hfpef-plan" title="One label, many hearts" sub="A new person each time. Read the drivers, choose the treatments, then check each choice." src={['fb-ecdp26', 'fb-kerendia', 'fb-emperorp', 'fb-deliver', 'fb-finearts', 'fb-summit', 'fb-spirit', 'fb-guide22']}>
      <div className="grid gap-3 sm:grid-cols-2"><DriverWheel p={p} />
        <div className="grid grid-cols-3 content-start gap-1.5 text-sm"><Stat label="Person" value={`${p.age} ${p.sex === 'woman' ? 'F' : 'M'}`} /><Stat label="EF" value={`${p.ef}%`} /><Stat label="BMI" value={p.bmi} /><Stat label="Systolic" value={p.sbp} /><Stat label="eGFR" value={p.egfr} /><Stat label="K" value={p.k.toFixed(1)} /><div className="col-span-3 text-sm">{[p.af ? 'Atrial fibrillation' : 'Sinus rhythm', p.dm ? 'type 2 diabetes' : 'no diabetes', p.wet ? 'swollen ankles, high neck veins' : 'no fluid', ...(p.angina ? ['angina'] : [])].join(', ')}.</div></div></div>
      <div className="mt-3 text-sm font-medium">Tap what you would give today</div>
      <div className="mt-1 flex flex-wrap gap-1.5">{PEF_DRUGS.map((d) => <Chip key={d.id} on={pick.includes(d.id)} disabled={open} tone={open ? (plan[d.id].use === pick.includes(d.id) ? 'right' : 'wrong') : undefined} onClick={() => setPick((a) => (a.includes(d.id) ? a.filter((x) => x !== d.id) : [...a, d.id]))}>{d.name}</Chip>)}</div>
      <div className="mt-3 flex flex-wrap items-center gap-2">{!open ? <Button onClick={check}>Check the plan</Button> : <Next onClick={() => { setSeed((s) => s + 1); setPick([]); setOpen(false); }} />}<span className="text-xs text-muted-foreground" aria-live="polite">{sum[1] ? `${sum[0]} of ${sum[1]} choices right so far` : ''}</span></div>
      {open && <div className="mt-3 space-y-1.5"><Verdict tone={right >= 7 ? 'ok' : 'warn'} title={`${right} of ${PEF_DRUGS.length} choices match`} />{PEF_DRUGS.map((d) => <div key={d.id} className="flex gap-2 text-sm"><span aria-hidden style={{ color: plan[d.id].use ? GREEN : RED }} className="w-4 shrink-0 font-bold">{plan[d.id].use ? '✓' : '×'}</span><span className="min-w-0"><b>{d.name}:</b> {plan[d.id].why}</span></div>)}</div>}
      <div className="mt-4 text-sm font-semibold">How strong is the proof?</div><Forest />
      <Small>Outcome in all five: cardiovascular death or worsening heart failure. In DELIVER and FINEARTS-HF the drop in cardiovascular deaths was not significant; the gain is mostly fewer admissions and better days.</Small>
    </Frame>
  );
}

/* ───────────── 2b. amyloid clues ───────────── */
const ringPt = (r: number, a: number) => `${(100 + r * Math.cos(a)).toFixed(1)},${(88 + r * Math.sin(a)).toFixed(1)}`;
function ShortAxis({ wall }: { wall: number }) {
  const out = 62, inn = Math.max(14, out - wall * 2.2);
  return (
    <svg viewBox="0 0 200 186" className="h-auto w-full" role="img" aria-label={`Left ventricle cut across, wall ${wall} mm`}>
      <title>{`Cross-section of the left ventricle, wall ${wall} mm`}</title>
      <path d="M46,60 C6,64 8,132 52,130 C40,108 38,82 46,60Z" fill="hsl(215 45% 60%)" fillOpacity={0.5} stroke="hsl(350 40% 45%)" strokeWidth={4} />
      <circle cx={100} cy={88} r={out} fill="hsl(350 55% 58%)" /><circle cx={100} cy={88} r={inn} fill="hsl(355 70% 32%)" />
      {wall >= 12 && Array.from({ length: 26 }, (_, i) => { const r = inn + (out - inn) * (0.25 + 0.5 * ((i * 7) % 10) / 10); return <circle key={i} cx={ringPt(r, i * 0.2417 * 2).split(',')[0]} cy={ringPt(r, i * 0.2417 * 2).split(',')[1]} r={1.6} fill="hsl(45 90% 80%)" />; })}
      <path d={`M${100 + inn},88 H${100 + out}`} stroke="hsl(0 0% 100%)" strokeWidth={2} /><text x={100} y={92} textAnchor="middle" fontSize={11} fill="hsl(0 0% 100%)">cavity</text>
      <text x={100} y={168} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{`wall ${wall} mm`}</text><text x={100} y={182} textAnchor="middle" fontSize={10.5} fill="currentColor" className="text-muted-foreground">normal: 6 to 10</text>
    </svg>
  );
}
function LimbLead({ mv }: { mv: number }) {
  const a = mv * 50; const beat = (x: number) => `L${x + 8},88 q4,-6 8,0 h8 l2,4 l4,${-(a + 4)} l4,${a + 10} l3,-10 h12 q8,-14 16,0`;
  return (
    <svg viewBox="0 0 200 186" className="h-auto w-full" role="img" aria-label={`Limb lead, QRS height ${mv} mV`}>
      <title>{`Limb lead with a QRS of ${mv} millivolts`}</title>
      <g stroke="hsl(350 70% 60%)" strokeOpacity={0.35} strokeWidth={0.6}>{Array.from({ length: 21 }, (_, i) => <line key={`v${i}`} x1={i * 10} x2={i * 10} y1={8} y2={138} strokeWidth={i % 5 ? 0.5 : 1.1} />)}{Array.from({ length: 14 }, (_, i) => <line key={`h${i}`} x1={0} x2={200} y1={8 + i * 10} y2={8 + i * 10} strokeWidth={i % 5 ? 0.5 : 1.1} />)}</g>
      <path d={`M0,88 ${beat(0)} ${beat(66)} ${beat(132)} H200`} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" />
      <text x={100} y={168} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">{`QRS ${mv.toFixed(1)} mV in limb leads`}</text><text x={100} y={182} textAnchor="middle" fontSize={10.5} fill="currentColor" className="text-muted-foreground">low: 0.5 or less in every one</text>
    </svg>
  );
}
function AmyloidClues() {
  const [wall, setWall] = useState(15); const [mv, setMv] = useState(0.4); const [clues, setClues] = useState<Clue[]>(['wrist']);
  const r = amyloid(wall, mv, clues); const sx = (v: number) => 44 + ((v - 8) / 14) * 300, sy = (v: number) => 176 - ((v - 0.2) / 1.6) * 156;
  const body: Record<string, number> = { wrist: clues.includes('wrist') ? 1 : 0, palm: clues.includes('wrist') ? 0.6 : 0, armF: clues.includes('biceps') ? 0.9 : 0, lowerBack: clues.includes('spine') ? 0.9 : 0, foot: clues.includes('nerve') ? 0.8 : 0, sole: clues.includes('nerve') ? 0.8 : 0, chest: clues.includes('block') ? 0.7 : 0 };
  return (
    <Frame id="amyloid-clues" title="Thick wall, small voltage" sub="Real muscle makes big volts. A wall thickened by protein does not." src={['fb-amyrev', 'fb-amyacc', 'fb-attract', 'fb-attribute', 'fb-helios']}>
      <Presets items={[{ l: 'Hypertension heart', v: [14, 1.4, []] as [number, number, Clue[]] }, { l: 'Amyloid', v: [16, 0.4, ['wrist', 'spine', 'bp']] as [number, number, Clue[]] }, { l: 'Normal', v: [9, 0.9, []] as [number, number, Clue[]] }, { l: 'Early: only the wrists', v: [11, 0.8, ['wrist', 'biceps']] as [number, number, Clue[]] }]} onPick={([w, m, c]) => { setWall(w); setMv(m); setClues(c); }} />
      <div className="grid grid-cols-2 gap-2"><ShortAxis wall={wall} /><LimbLead mv={mv} /></div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label="Wall thickness" value={wall} min={8} max={22} unit=" mm" onChange={setWall} /><Slider label="QRS height, limb leads" value={mv} min={0.2} max={1.8} step={0.1} unit=" mV" onChange={(v) => setMv(round(v, 1))} /></div>
      <svg viewBox="0 0 360 212" className="mt-3 h-auto w-full" role="img" aria-label="Map of wall thickness against voltage"><title>{`Wall ${wall} mm and ${mv} mV on the mismatch map`}</title>
        <rect x={sx(12)} y={sy(0.5)} width={sx(22) - sx(12)} height={sy(0.2) - sy(0.5)} fill="hsl(45 90% 50%)" fillOpacity={0.35} /><path d={`M${sx(10)},${sy(0.9)} L${sx(22)},${sy(1.8)} H${sx(14)} L${sx(10)},${sy(1.3)}Z`} fill="hsl(212 70% 50%)" fillOpacity={0.18} />
        <g stroke="currentColor" strokeOpacity={0.6}><path d={`M44,16 V176 H346`} fill="none" /></g>
        <g fontSize={10.5} fill="currentColor"><text x={sx(21.8)} y={sy(0.28)} textAnchor="end" fontWeight={700}>mismatch: think amyloid</text><text x={sx(17.5)} y={sy(1.52)} textAnchor="middle">pressure or valve: volts rise</text><text x={sx(17.5)} y={sy(1.42)} textAnchor="middle">with the wall</text></g>
        <g fontSize={10} fill="currentColor" className="text-muted-foreground">{[8, 12, 16, 20].map((v) => <text key={v} x={sx(v)} y={189} textAnchor="middle">{v}</text>)}{[0.5, 1, 1.5].map((v) => <text key={v} x={39} y={sy(v) + 3} textAnchor="end">{v}</text>)}<text x={195} y={205} textAnchor="middle">wall, mm</text><text x={6} y={11}>volts, mV</text></g>
        <circle cx={sx(wall)} cy={sy(mv)} r={7} fill={RED} stroke="hsl(var(--card))" strokeWidth={2} /></svg>
      <div className="mt-2 grid gap-3 sm:grid-cols-2"><div><div className="mb-1 text-sm font-medium">Clues outside the heart</div><div className="flex flex-wrap gap-1.5">{CLUES.map((c) => <Chip key={c.id} on={clues.includes(c.id)} onClick={() => setClues((a) => (a.includes(c.id) ? a.filter((x) => x !== c.id) : [...a, c.id]))}>{c.name}</Chip>)}</div></div><BodyMap age="adult" marks={body} title="Where the clues sit" className="max-w-[230px]" /></div>
      <div className="mt-3"><Verdict tone={r.level === 'test' ? 'stop' : r.level === 'look' ? 'warn' : 'ok'} title={r.level === 'test' ? 'Suspect amyloid: two tests, both, now' : r.level === 'look' ? 'Not enough alone: look again on purpose' : 'No reason to test today'}>
        {r.level === 'test' ? <ol className="list-decimal space-y-1 pl-4"><li><b>Monoclonal protein in blood and urine:</b> serum free light chains with serum and urine immunofixation. Abnormal: hematology within days, because AL amyloid gets worse within weeks, and a biopsy settles the type.</li><li><b>Bone-tracer heart scan with SPECT</b> (pyrophosphate). It only means ATTR when test 1 is clean. Then a TTR gene test for the family.</li></ol> : r.level === 'look' ? (wall >= 12 ? 'A thick wall with fitting voltage: blood pressure and the aortic valve first. Ask about wrists, back, biceps and feet.' : 'Wrists and tendons can come years before the heart. ECG and echo now, and again if breathless.') : 'Wall and voltage fit each other.'}
        {r.mismatch && <span className="mt-1 block">Low voltage is a late and partial sign: about 1 in 4 with ATTR and half with AL have it.</span>}
      </Verdict></div>
      <Small>The rule here (12 mm or more plus one clue) is a teaching rule. In one review about 13% of people with HFpEF had amyloid in the heart.</Small>
    </Frame>
  );
}

/* ───────────── 3a. device check ───────────── */
const SHAPE: Record<string, [number, number][]> = {
  l1: [[0, 0], [0.07, 0.12], [0.45, -1], [0.62, -0.88], [1, 0]], l6: [[0, 0], [0.2, 0.85], [0.42, 0.7], [0.6, 1], [1, 0]], r1: [[0, 0], [0.14, 0.35], [0.34, -0.35], [0.7, 0.95], [1, 0]], r6: [[0, 0], [0.1, -0.1], [0.28, 0.9], [0.48, -0.15], [0.75, -0.4], [1, 0]], n1: [[0, 0], [0.2, 0.25], [0.55, -0.9], [1, 0]], n6: [[0, 0], [0.12, -0.12], [0.45, 1], [0.75, -0.2], [1, 0]],
};
function QrsStrip({ qrs, shape }: { qrs: number; shape: 'lbbb' | 'other' }) {
  const k = qrs < 120 ? 'n' : shape === 'lbbb' ? 'l' : 'r'; const w = qrs * 0.3; const lead = (key: string, x0: number, tUp: boolean) => { let d = `M${x0},70 h14 q6,-7 12,0 h14 `; const q = x0 + 40; SHAPE[key].forEach(([a, b]) => { d += `L${(q + a * w).toFixed(1)},${(70 - b * 42).toFixed(1)} `; }); return `${d}h12 q12,${tUp ? -22 : 20} 24,0 h${Math.max(2, 82 - w).toFixed(1)}`; };
  return (
    <svg viewBox="0 0 360 142" className="h-auto w-full" role="img" aria-label={`QRS of ${qrs} ms`}><title>{`Leads V1 and V6 with a QRS of ${qrs} ms`}</title>
      <g stroke="hsl(350 70% 60%)" strokeOpacity={0.4}>{Array.from({ length: 31 }, (_, i) => <line key={`v${i}`} x1={i * 12} x2={i * 12} y1={8} y2={122} strokeWidth={i % 5 ? 0.4 : 1} />)}{Array.from({ length: 10 }, (_, i) => <line key={`h${i}`} x1={0} x2={360} y1={8 + i * 12} y2={8 + i * 12} strokeWidth={i % 5 ? 0.4 : 1} />)}</g>
      <path d={lead(`${k}1`, 4, k !== 'r')} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" /><path d={lead(`${k}6`, 184, k !== 'l')} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
      {[44, 224].map((x) => <path key={x} d={`M${x},126 v5 h${w} v-5`} fill="none" stroke={BLUE} strokeWidth={1.6} />)}
      <g fontSize={11} fontWeight={700} fill="currentColor"><text x={8} y={20}>V1</text><text x={188} y={20}>V6</text></g><text x={44 + w + 6} y={136} fontSize={11} fill="currentColor">{`${qrs} ms, ${k === 'n' ? 'narrow' : k === 'l' ? 'LBBB' : 'not LBBB (here RBBB)'}`}</text>
    </svg>
  );
}
const D0: Dev = { ef: 28, qrs: 158, shape: 'lbbb', nyha: 2, months: 4, mi: null, woman: false, sinus: true, year: true };
function DeviceCheck() {
  const [d, setD] = useState<Dev>(D0); const set = (p: Partial<Dev>) => setD((x) => ({ ...x, ...p })); const i = icd(d), c = crt(d); const early = d.months < 3; const good = c.cls === '1' || c.cls === '2a';
  const both = i.say === 'yes' && good ? 'CRT with a defibrillator (CRT-D)' : i.say === 'yes' ? 'Defibrillator (ICD)' : good && !early && d.year ? 'CRT; decide on the shock part together' : i.say === 'wait' || (good && early) ? 'Wait, treat, look again' : 'No device today';
  return (
    <Frame id="device-check" title="Shock box, pacing on both sides, or wait" sub="Sinus rhythm. Change the heart, the ECG and the calendar." src={['fb-icd', 'fb-hrs', 'fb-scdheft', 'fb-danish', 'fb-dinamit', 'fb-carehf']}>
      <Presets items={[{ l: 'New diagnosis, 6 weeks', v: { ...D0, months: 1.5 } }, { l: 'After an infarct', v: { ...D0, qrs: 96, mi: 12, months: 0 } }, { l: 'Woman, LBBB 134', v: { ...D0, woman: true, qrs: 134, months: 6 } }, { l: 'RBBB, class II', v: { ...D0, shape: 'other' as const, months: 8 } }]} onPick={setD} />
      <QrsStrip qrs={d.qrs} shape={d.shape} />
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <Slider label="QRS width" value={d.qrs} min={80} max={200} step={2} unit=" ms" onChange={(v) => set({ qrs: v })} /><Slider label="EF" value={d.ef} min={15} max={50} unit="%" onChange={(v) => set({ ef: v })} />
        <Slider label="Months on full drugs" value={d.months} min={0} max={12} step={0.5} onChange={(v) => set({ months: v })} /><Slider label="Days since an infarct" value={d.mi ?? 0} min={0} max={90} onChange={(v) => set({ mi: v === 0 ? null : v })} hint={d.mi === null ? 'No recent infarct' : undefined} />
        <Segmented label="Shape when wide" value={d.shape} options={[{ v: 'lbbb', l: 'LBBB' }, { v: 'other', l: 'Not LBBB' }]} onChange={(v) => set({ shape: v })} /><Segmented label="Symptoms (NYHA)" value={String(d.nyha)} options={[{ v: '1', l: 'I' }, { v: '2', l: 'II' }, { v: '3', l: 'III' }, { v: '4', l: 'IV' }]} onChange={(v) => set({ nyha: Number(v) as Dev['nyha'] })} />
        <Toggle label="Woman" on={d.woman} onChange={(v) => set({ woman: v })} /><Toggle label="Likely to live more than a year" on={d.year} onChange={(v) => set({ year: v })} />
      </div>
      <div className="mt-3 space-y-2"><Verdict tone={i.say === 'yes' || (good && !early) ? 'ok' : i.say === 'wait' || good ? 'warn' : 'info'} title={both} />
        <div className="grid gap-2 sm:grid-cols-2"><div className="rounded-xl border p-3 text-sm"><div className="font-semibold">Defibrillator: {i.say === 'yes' ? 'meets the rule' : i.say === 'wait' ? 'not yet' : 'no'}</div>{i.why}</div><div className="rounded-xl border p-3 text-sm"><div className="font-semibold">CRT: class {c.cls}{c.cls === '3' ? ', no benefit' : ''}</div>{c.why}{good && early && ' First 3 months of drugs: the EF may rise past the limit.'}</div></div></div>
      <Small>What the shock box buys: SCD-HeFT 22 against 29 deaths per 100 in about 4 years. DANISH, without coronary disease and on modern drugs: 21.6 against 23.4, not a clear difference, though sudden deaths halved.</Small>
    </Frame>
  );
}

/* ───────────── 3b. I NEED HELP ───────────── */
function NeedHelp() {
  const [seed, setSeed] = useState(2); const c = useClock({ rate: 0.8, max: 11 }); const [call, setCall] = useState<number | 'none' | null>(null); const [sum, setSum] = useState([0, 0]);
  const p = useMemo(() => decline(seed), [seed]); const m = Math.floor(c.t); const lit = p.on.filter((v, i) => v !== null && i !== 3 && v <= m).length; const show = call !== null;
  const good = call === null ? false : call === 'none' ? p.stable : !p.stable && call >= p.first && call <= Math.max(p.first + 2, p.third - 1);
  const decide = (v: number | 'none') => { if (call !== null) return; c.setRunning(false); setCall(v); const ok = v === 'none' ? p.stable : !p.stable && v >= p.first && v <= Math.max(p.first + 2, p.third - 1); setSum(([a, b]) => [a + (ok ? 1 : 0), b + 1]); };
  const x = (i: number) => 122 + i * 19.4;
  return (
    <Frame id="need-help" title="A year on the slope: when do you call?" sub="Run the months. Markers of advanced heart failure light up. Refer at the right moment, not at the last one." src={['fb-needhelp', 'fb-esc26', 'fb-momentum']}>
      <svg viewBox="0 0 360 236" className="h-auto w-full" role="img" aria-label="Markers by month"><title>{`Month ${m + 1}: ${lit} markers besides the low EF`}</title>
        {HELP.map((h, r) => { const y = 26 + r * 21; const on = p.on[r]; return <g key={r}><rect x={2} y={y - 9} width={17} height={17} rx={4} fill={on !== null && on <= m ? RED : 'currentColor'} fillOpacity={on !== null && on <= m ? 1 : 0.15} /><text x={10.5} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={on !== null && on <= m ? 'hsl(0 0% 100%)' : 'currentColor'}>{h.l}</text><text x={24} y={y + 4} fontSize={10.5} fill="currentColor">{h.name}</text>
          {Array.from({ length: 12 }, (_, i) => { const lights = on !== null && i >= on && (i <= m || show); return <rect key={i} x={x(i)} y={y - 8} width={17} height={15} rx={3} fill={lights ? (r === 3 ? AMBER : RED) : 'currentColor'} fillOpacity={lights ? (i <= m ? 0.9 : 0.35) : 0.07} />; })}</g>; })}
        <line x1={x(m) + 8.5} x2={x(m) + 8.5} y1={12} y2={208} stroke="currentColor" strokeWidth={1.4} />{typeof call === 'number' && <path d={`M${x(call) + 8.5},8 l-5,-7 h10z`} fill={BLUE} />}
        <g fontSize={10} fill="currentColor" className="text-muted-foreground">{[0, 2, 4, 6, 8, 10].map((i) => <text key={i} x={x(i) + 8.5} y={218} textAnchor="middle">{i + 1}</text>)}<text x={234} y={232} textAnchor="middle">month</text></g></svg>
      <Slider label="Month" value={m + 1} min={1} max={12} onChange={(v) => { c.setRunning(false); c.setT(v - 1); }} />
      <div className="mt-3 flex flex-wrap gap-2"><Button variant="soft" disabled={show} onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run the year</>}</Button><Button disabled={show} onClick={() => decide(m)}><Plus className="h-4 w-4" /> Refer now</Button><Button variant="outline" disabled={show || m < 11} onClick={() => decide('none')}>No referral this year</Button></div>
      {show && <div className="mt-3 space-y-2"><Verdict tone={good ? 'ok' : 'warn'} title={good ? 'Good timing' : p.stable ? 'No marker beyond a low EF' : call === 'none' ? 'Markers were there' : typeof call === 'number' && call < p.first ? 'Before the first marker' : 'Late'}>
        {p.stable ? 'A low EF alone, with steady weight, drugs and kidneys: stay with the regular team and look again at each visit.' : `The first marker lit in month ${p.first + 1}${p.third < 12 ? `, the third in month ${p.third + 1}` : ''}. One marker is enough for a phone call to the advanced team. By the third, kidneys, muscle and nutrition may already rule out a pump or a transplant.`}</Verdict>
        <ul className="list-disc space-y-0.5 pl-5 text-sm">{HELP.map((h, i) => ({ h, i, on: p.on[i] })).filter((z) => z.on !== null).map((z) => <li key={z.i}><b>{z.h.name}</b> (month {(z.on ?? 0) + 1}): {z.h.what}</li>)}</ul></div>}
      <div className="mt-3 flex flex-wrap items-center gap-3"><Next onClick={() => { setSeed((s) => s + 1); setCall(null); c.reset(); }} /><span className="text-xs text-muted-foreground" aria-live="polite">{sum[0]} of {sum[1]} well timed</span></div>
      <Small>The letters spell I NEED HELP. A pump (LVAD) is an option for some: 58 of 100 were alive at 5 years in MOMENTUM 3.</Small>
    </Frame>
  );
}

/* ───────────── 4a. the first 30 days ───────────── */
function ThirtyDays() {
  const [plan, setPlan] = useState<Plan30>(EMPTY30); const [seed, setSeed] = useState(4); const [run, setRun] = useState(false); const [sum, setSum] = useState([0, 0]);
  const r = useMemo(() => month30(seed, plan), [seed, plan]); const put = (id: TaskId, d: number) => { setRun(false); setPlan((p) => ({ ...p, [id]: p[id] === d ? null : d })); };
  const ok = TASKS.filter((t) => taskOk(t.id, plan[t.id])).length; const last = r.pts[r.pts.length - 1][0];
  const stops = TASKS.filter((t) => plan[t.id] !== null).map((t) => ({ t, d: plan[t.id] ?? 0 })).sort((a, b) => a.d - b.d).map(({ t, d }) => ({ id: t.id, when: d === 0 ? 'leaving' : `day ${d}`, what: t.name, tone: taskOk(t.id, d) ? 'done' as const : 'late' as const, note: taskOk(t.id, d) ? undefined : t.id === 'echo' ? 'too early: the drugs need 3 months at full dose' : `wanted by day ${t.last}` }));
  return (
    <Frame id="thirty-days" title="Thirty days to stay home" sub="Place eight tasks after discharge, then let the month run. Every patient here meets one hidden trap." src={['fb-tk', 'fb-hernandez', 'fb-kp', 'fb-strong', 'fb-ahaweight']}>
      <div className="space-y-1.5">{TASKS.map((t) => <div key={t.id} className="sm:flex sm:items-center sm:gap-2"><div className="text-sm sm:w-64">{t.name}</div><div className="flex gap-1">{SLOTS.map((d) => <button key={d} type="button" aria-pressed={plan[t.id] === d} aria-label={`${t.name}: ${d === 0 ? 'day of discharge' : `day ${d}`}`} onClick={() => put(t.id, d)} className={cn('min-w-[2.4rem] flex-1 rounded-lg border px-1 py-1 text-xs tabular-nums sm:flex-none', plan[t.id] === d ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{d}</button>)}</div></div>)}</div>
      <Small>Numbers are days after leaving the hospital; 0 is the day itself.</Small>
      <div className="mt-3 flex flex-wrap items-center gap-2"><Button disabled={run} onClick={() => { setRun(true); setSum(([a, b]) => [a + (r.home ? 1 : 0), b + 1]); }}><Play className="h-4 w-4" /> Run the month</Button><Button variant="soft" onClick={() => { setPlan(GOOD30); setRun(false); }}>Fill in a good plan</Button><Button variant="outline" onClick={() => { setPlan(EMPTY30); setRun(false); }}><RotateCcw className="h-4 w-4" /> Clear</Button><span className="text-xs text-muted-foreground" aria-live="polite">{sum[1] ? `${sum[0]} of ${sum[1]} still home at day 30` : ''}</span></div>
      {stops.length > 0 && <div className="mt-3"><Timeline stops={stops} label="Your plan after discharge" /></div>}
      {run && <div className="mt-3 space-y-2">
        <Trend title={`Weight by day, dry weight ${r.dry} lb`} x={[0, 30]} y={[r.dry - 4, r.dry + 14]} xLabel="Days at home" yLabel="Weight, lb" band={{ lo: r.dry - 2, hi: r.dry + 3, label: 'dry weight, up to +3 lb' }} series={[{ name: 'w', pts: r.pts, hue: r.home ? 150 : 350, dots: true }]} marks={[...(r.start <= Math.min(30, last) ? [{ t: r.start, label: 'trap', hue: 20 }] : []), ...(r.seen !== null && r.seen <= last ? [{ t: r.seen, label: 'noticed', hue: 212 }] : [])]} />
        <Verdict tone={r.home ? 'ok' : 'stop'} title={r.home ? 'Still home on day 30' : `Back in the ED on day ${last}, ${Math.round(r.pts[r.pts.length - 1][1] - r.dry)} lb up`}><b>The trap:</b> {r.fault} <span className="block">{r.how ? `Noticed by ${r.how}.` : 'Nobody saw the weight climb.'}</span><span className="block">{ok} of {TASKS.length} tasks on time.</span></Verdict>
        <Next onClick={() => { setSeed((s) => s + 1); setRun(false); }}>Next patient, same plan</Next></div>}
      <Small>Real life: about 21 of 100 Medicare patients were back within 30 days, for any cause. The course drawn here is a teaching model, not a forecast.</Small>
    </Frame>
  );
}

/* ───────────── 4b. trigger hunt ───────────── */
const FIX: Record<Trig, string> = {
  pills: 'Ask what the pills cost and who fills the box. Generic drugs, 90-day fills, one list. Restart furosemide, call in 2 days.', salt: 'No blame. Extra diuretic for a few days by the written plan, then a plan for the next family weekend.', nsaid: 'Stop naproxen for good: it holds salt, blunts the diuretic and hurts the kidney. Acetaminophen, heat, a steroid cream or physical therapy for the shoulder.', infection: 'Test for influenza and treat within hours, chest film, keep the heart drugs unless pressure falls. Vaccines after recovery.', rhythm: 'ECG confirms the rhythm. Rate, clot prevention and rhythm control are on Cardio Master; the fluid needs treating too.', ischemia: 'This is an acute coronary syndrome with heart failure: emergency department now.', pressure: 'Pressure first: restart the lost drugs, and find out why they ran out. With crackles and 196 systolic this is a hospital visit.', kidney: 'Bleeding with iron loss: hemoglobin 7.9 makes the heart work harder. Find the source, treat the anemia.',
};
function TriggerHunt() {
  const q = useQuiz<Trig>(3); const [seen, setSeen] = useState<Ask[]>([]); const [pts, setPts] = useState(0); const f = useMemo(() => flare(q.seed), [q.seed]);
  const look = (a: Ask) => setSeen((s) => (s.includes(a) ? s : [...s, a])); const pick = (t: Trig) => { if (q.guess) return; if (t === f.right) setPts((p) => p + Math.max(1, 6 - seen.length)); q.answer(t, f.right); };
  return (
    <Frame id="trigger-hunt" title="Why now? Find the trigger" sub="Someone stable for months is filling up. Ask as little as you need: fewer looks, more points." src={['fb-optimize', 'fb-nsaid', 'fb-ivve', 'fb-esc26']}>
      <div className="grid grid-cols-[1fr_auto] items-start gap-3"><div><div className="text-base font-semibold">{f.who}</div>
        <div className="mt-2 flex flex-wrap gap-1.5">{ASKS.map((a) => <Chip key={a.id} on={seen.includes(a.id)} disabled={!!q.guess && !seen.includes(a.id)} onClick={() => look(a.id)}>{a.name}</Chip>)}</div></div><div className="w-24"><BodyMap age="adult" views={['front']} marks={{ chest: 0.6, ankle: 0.9, foot: 0.8, shin: 0.5 }} hue="blue" title="Fluid in the lungs and legs" /></div></div>
      <ul className="mt-3 space-y-1.5" aria-live="polite">{seen.length ? seen.map((a) => <li key={a} className="rounded-lg bg-muted/60 px-3 py-2 text-sm"><b>{ASKS.find((x) => x.id === a)?.name}</b> {f.says[a]}</li>) : <li className="text-sm text-muted-foreground">No card open yet. Start with a question.</li>}</ul>
      <div className="mt-3"><div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="font-medium">What tipped it over?</span><span className="text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right, {pts} points</span></div>
        <div className="flex flex-wrap gap-1.5">{TRIGS.map((t) => <Chip key={t.id} on={q.guess === t.id} disabled={!!q.guess || !seen.length} tone={q.guess ? (t.id === f.right ? 'right' : t.id === q.guess ? 'wrong' : undefined) : undefined} onClick={() => pick(t.id)}>{t.name}</Chip>)}</div></div>
      {q.guess && <div className="mt-3 space-y-2"><Verdict tone={q.guess === f.right ? 'ok' : 'warn'} title={TRIGS.find((t) => t.id === f.right)?.name ?? ''}>The cards that show it: {f.best.map((a) => ASKS.find((x) => x.id === a)?.name).join(', ')} <span className="mt-1 block">{FIX[f.right]}</span></Verdict><Next onClick={() => { q.next(); setSeen([]); }} /></div>}
      <Small>In 48,612 US admissions, 61 of 100 had at least one trigger on the chart: lung infection 15, ischemia 15, rhythm 14. Often there are two.</Small>
    </Frame>
  );
}

/* ───────────── 5a. infant ───────────── */
const SIGN: Record<string, (b: Baby) => string> = {
  scalp: (b) => (b.sweat === 'none' ? 'Head dry.' : b.sweat === 'rest' ? 'Head wet while lying still: a sign at rest.' : 'Head wet with sweat at the breast or bottle: feeding is this baby\'s treadmill.'), forehead: (b) => (b.sweat === 'none' ? 'Forehead dry.' : 'Beads of sweat on the forehead. Clothes are not the reason.'),
  chest: (b) => (b.atRest ? `${b.breaths} breaths a minute with retractions and grunting, asleep.` : b.breaths > 50 ? `${b.breaths} breaths a minute, no cough, no fever: count for a full minute, asleep.` : `${b.breaths} breaths a minute: normal for an infant.`),
  abdomen: (b) => (b.breaths > 50 || !b.growing ? 'Liver edge 3 to 4 cm below the ribs: the best sign of a full right side in a baby. Ankles stay thin.' : 'Liver edge at 1 to 2 cm: normal.'), foot: (b) => (b.atRest ? 'Cool feet, slow color return: low output.' : 'Feet warm.'), cheeks: (b) => (b.atRest ? 'Gray around the mouth.' : 'Pink.'), groin: () => 'Always feel both femoral pulses here. Weak ones mean coarctation until the echo says no.',
};
function FeedClock({ min }: { min: number }) {
  const a = (Math.min(59.9, min) / 60) * 2 * Math.PI; const p = (r: number, t: number) => [90 + r * Math.sin(t), 84 - r * Math.cos(t)]; const [x, y] = p(60, a); const col = min > 40 ? RED : min > 30 ? AMBER : GREEN; const [lx, ly] = p(60, Math.PI), [mx, my] = p(74, Math.PI);
  return (
    <svg viewBox="0 0 180 186" className="h-auto w-full" role="img" aria-label={`Feed lasts ${min} minutes`}><title>{`One feed takes ${min} minutes`}</title>
      <circle cx={90} cy={84} r={60} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeOpacity={0.4} /><path d={`M90,84 L90,24 A60,60 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(1)},${y.toFixed(1)}Z`} fill={col} fillOpacity={0.55} />
      {Array.from({ length: 12 }, (_, i) => { const [x1, y1] = p(54, (i / 12) * 2 * Math.PI), [x2, y2] = p(60, (i / 12) * 2 * Math.PI); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={i % 3 ? 1 : 2.2} />; })}
      <line x1={lx} y1={ly} x2={mx} y2={my} stroke={AMBER} strokeWidth={2} /><text x={90} y={90} textAnchor="middle" fontSize={20} fontWeight={700} fill="currentColor">{min}</text><text x={90} y={104} textAnchor="middle" fontSize={11} fill="currentColor">min</text><text x={90} y={176} textAnchor="middle" fontSize={11.5} fill="currentColor">{min > 40 ? 'too long' : min > 30 ? 'getting long' : 'a normal feed'}</text>
    </svg>
  );
}
const B0: Baby = { feed: 48, breaths: 64, sweat: 'marked', growing: false, atRest: false };
function InfantHf() {
  const [b, setB] = useState<Baby>(B0); const [spot, setSpot] = useState<string>('abdomen'); const r = ross(b); const set = (p: Partial<Baby>) => setB((v) => ({ ...v, ...p }));
  const drop = b.growing ? 0 : 0.42; const pts = [0, 1, 2, 3, 4].map((m): [number, number] => [m / 12, round(atZ('weight', 'girl', m, 0 - drop * m), 2)]);
  const marks: Record<string, number> = { scalp: b.sweat === 'none' ? 0 : 0.7, forehead: b.sweat === 'none' ? 0 : 0.8, chest: b.breaths > 50 || b.atRest ? 0.8 : 0, abdomen: b.breaths > 50 || !b.growing ? 0.7 : 0, foot: b.atRest ? 0.7 : 0 };
  return (
    <Frame id="infant-hf" title="A 4-month-old who cannot finish a bottle" sub="Babies do not get swollen ankles. Set the story, tap the body, read the Ross class." src={['fb-kidstate', 'fb-kidold', 'fb-ross']}>
      <Presets items={[{ l: 'Healthy', v: { feed: 20, breaths: 38, sweat: 'none', growing: true, atRest: false } as Baby }, { l: 'Class II', v: { feed: 34, breaths: 54, sweat: 'mild', growing: true, atRest: false } as Baby }, { l: 'Class III', v: B0 }, { l: 'Class IV', v: { feed: 55, breaths: 82, sweat: 'rest', growing: false, atRest: true } as Baby }]} onPick={setB} />
      <div className="grid grid-cols-2 gap-2"><BodyMap age="infant" views={['front']} marks={marks} onPick={setSpot} chosen={[spot]} title="Tap the infant: head, chest, belly, groin, feet" /><FeedClock min={b.feed} /></div>
      <div className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-sm" aria-live="polite">{(SIGN[spot] ?? (() => 'Nothing to find here. Try the head, chest, belly, groin or feet.'))(b)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Length of one feed" value={b.feed} min={10} max={60} unit=" min" onChange={(v) => set({ feed: v })} /><Slider label="Breaths a minute, asleep" value={b.breaths} min={28} max={90} onChange={(v) => set({ breaths: v })} />
        <Segmented label="Sweating" value={b.sweat} options={[{ v: 'none' as Sweat, l: 'None' }, { v: 'mild', l: 'Mild, feeds' }, { v: 'marked', l: 'Marked' }, { v: 'rest', l: 'At rest' }]} onChange={(v) => set({ sweat: v })} /><div className="space-y-2"><Toggle label="Growing on the curve" on={b.growing} onChange={(v) => set({ growing: v })} /><Toggle label="Retractions or grunting at rest" on={b.atRest} onChange={(v) => set({ atRest: v })} /></div></div>
      <div className="mt-3 grid grid-cols-4 gap-1" aria-hidden>{[1, 2, 3, 4].map((c) => <div key={c} className={cn('rounded-lg border py-1.5 text-center text-sm font-bold', r.cls === c && 'text-white')} style={r.cls === c ? { background: [GREEN, AMBER, 'hsl(18 80% 48%)', RED][c - 1] } : undefined}>{['I', 'II', 'III', 'IV'][c - 1]}</div>)}</div>
      <div className="mt-2"><Verdict tone={(['ok', 'warn', 'stop', 'stop'] as Tone[])[r.cls - 1]} title={`Ross class ${['I', 'II', 'III', 'IV'][r.cls - 1]}`}>{r.why} <span className="mt-1 block"><b>Today:</b> {['Routine care. Feeding time belongs in every well visit.', 'Pediatric cardiology within days: ECG, echo, saturation in a hand and a foot.', 'Same-day cardiology and echo, natriuretic peptide, feeding plan with more calories in less milk.', 'Emergency department by ambulance. Think of sepsis, coarctation, fast rhythm and myocarditis together.'][r.cls - 1]}</span></Verdict></div>
      <div className="mt-3"><GrowthChart measure="weight" sex="girl" from={0} to={0.5} pts={pts} title="Weight from birth to 4 months" h={220} /></div>
      <Small>Weight falls away first, length later, head last. Class sizes here use 50 and 70 breaths and a 40-minute feed as cut lines: the classification itself says only mild or marked.</Small>
    </Frame>
  );
}

/* ───────────── 5b. child doses ───────────── */
const show = (v: number, u: string) => `${v >= 20 ? Math.round(v) : v >= 2 ? round(v, 1) : round(v, 2)} ${u}`;
function ChildDose() {
  const [id, setId] = useState('arni'); const [kg, setKg] = useState(18); const [mo, setMo] = useState(60); const d = KID.find((x) => x.id === id) ?? KID[0]; const young = mo < d.from; const r = d.dose(kg, mo);
  const xs = Array.from({ length: 135 }, (_, i) => 3 + i * 0.5); const all = xs.map((w) => ({ w, r: d.dose(w, mo) })); const top = Math.max(1e-6, ...all.map((a) => a.r?.goal ?? 0)) * 1.12;
  const x = (w: number) => 46 + ((w - 3) / 67) * 300, y = (v: number) => 176 - (v / top) * 150; const line = (f: 'start' | 'goal') => all.map((a, i) => `${i ? 'L' : 'M'}${x(a.w).toFixed(1)},${y(a.r?.[f] ?? 0).toFixed(1)}`).join('');
  return (
    <Frame id="child-hf-dose" title="From mg per kg to one dose" sub="Start and goal for one dose, with the cap. A specialist team writes these; know what is in the bottle." src={[...new Set([d.src, 'fb-entresto', 'fb-kidrev', 'fb-corlanor', 'fb-panorama', 'fb-carvkid'])]}>
      <Presets items={[{ l: 'Infant, 5 kg', v: [5, 5] }, { l: '14 months, 10 kg', v: [10, 14] }, { l: '5 years, 18 kg', v: [18, 60] }, { l: '14 years, 52 kg', v: [52, 168] }]} onPick={([w, m]) => { setKg(w); setMo(m); }} />
      <div className="flex flex-wrap gap-1.5">{KID.map((k) => <Chip key={k.id} on={k.id === id} onClick={() => setId(k.id)}><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: hsl(k.hue) }} />{k.name}</Chip>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Slider label="Weight" value={kg} min={3} max={70} step={0.5} unit=" kg" onChange={setKg} hint={`${Math.round(kg * 2.205)} lb`} /><Slider label="Age" value={mo} min={1} max={204} unit=" months" onChange={setMo} hint={mo >= 24 ? `${Math.floor(mo / 12)} years` : undefined} /></div>
      <svg viewBox="0 0 360 214" className="mt-3 h-auto w-full" role="img" aria-label={`Dose of ${d.name} by weight`}><title>{`${d.name}: start and goal dose by weight, now ${kg} kg`}</title>
        <path d="M46,20 V176 H348" fill="none" stroke="currentColor" strokeOpacity={0.6} />
        <path d={`${line('goal')} L${x(70)},${y(all[all.length - 1].r?.start ?? 0)} ${[...all].reverse().map((a) => `L${x(a.w).toFixed(1)},${y(a.r?.start ?? 0).toFixed(1)}`).join('')}Z`} fill={hsl(d.hue)} fillOpacity={0.16} /><path d={line('goal')} fill="none" stroke={hsl(d.hue)} strokeWidth={2.4} /><path d={line('start')} fill="none" stroke={hsl(d.hue)} strokeWidth={2} strokeDasharray="5 4" />
        {r && <g><line x1={x(kg)} x2={x(kg)} y1={20} y2={176} stroke="currentColor" strokeWidth={1.2} strokeDasharray="2 3" /><circle cx={x(kg)} cy={y(r.goal)} r={5} fill={hsl(d.hue)} /><circle cx={x(kg)} cy={y(r.start)} r={5} fill="hsl(var(--card))" stroke={hsl(d.hue)} strokeWidth={2.2} /></g>}
        <g fontSize={10} fill="currentColor" className="text-muted-foreground">{[10, 20, 30, 40, 50, 60, 70].map((v) => <text key={v} x={x(v)} y={189} textAnchor="middle">{v}</text>)}{[0.33, 0.66, 1].map((k) => <text key={k} x={42} y={y(k * top / 1.12) + 3} textAnchor="end">{round(k * top / 1.12, top > 20 ? 0 : top > 3 ? 1 : 2)}</text>)}<text x={197} y={205} textAnchor="middle">weight, kg (solid line goal, dashed line start)</text><text x={6} y={12}>{`${d.unit} in one dose`}</text></g></svg>
      {young || !r ? <Verdict tone="stop" title={`No dose under ${d.from} month${d.from === 1 ? '' : 's'} here`}>The source gives no dose at this age.</Verdict> : <><div className="grid grid-cols-2 gap-2"><Stat label={`Start, ${d.often}`} value={show(r.start, d.unit)} /><Stat label={`Goal, ${d.often}`} value={show(r.goal, d.unit)} tone={GREEN} /></div><p className="mt-2 text-sm">{r.label}; {show(r.cap, d.unit)} is the most in one dose at this size{r.goal >= r.cap ? ' and the cap is reached' : ''}.</p></>}
      <p className="mt-1 text-sm">{d.note}</p>
      <Small>Of these, only sacubitril/valsartan and ivabradine carry a US heart failure label for children. The rest rests on network and expert practice. Round to a volume that can be measured, and write mg and mL.</Small>
    </Frame>
  );
}

/* ───────────── 5c. cause by age ───────────── */
const KIND: Record<Kind, { l: string; hue: number }> = { shunt: { l: 'Too much flow', hue: 212 }, block: { l: 'Blocked or built differently', hue: 275 }, muscle: { l: 'Weak muscle', hue: 350 }, rhythm: { l: 'Rhythm', hue: 40 }, load: { l: 'Load from outside', hue: 158 } };
function CauseByAge() {
  const [u, setU] = useState(42); const [pick, setPick] = useState('vsd'); const q = useQuiz<string>(1); const max = Math.log(6571); const day = Math.exp((u / 100) * max) - 1; const now = causesAt(day); const x = (d: number) => 8 + (Math.log(d + 1) / max) * 344; const c = CAUSES.find((k) => k.id === pick) ?? CAUSES[0]; const k = useMemo(() => childCase(q.seed), [q.seed]);
  return (
    <Frame id="cause-by-age" title="Same failing heart, different age, different cause" sub="Slide from the first day to 18 years. Tap a row for its clue." src={['fb-merck', 'fb-kidold', 'fb-kidstate']}>
      <Slider label={`Age: ${dayText(day)}`} value={u} min={0} max={100} onChange={setU} hint={`${now.length} causes fit this age`} />
      <svg viewBox={`0 0 360 ${CAUSES.length * 20 + 26}`} className="mt-2 h-auto w-full" role="group" aria-label="Causes of heart failure by age"><title>{`Causes at ${dayText(day)}`}</title>
        {CAUSES.map((z, i) => { const y = 14 + i * 20; const on = now.includes(z); return <g key={z.id} role="button" tabIndex={0} aria-label={`${z.name}${on ? ', fits this age' : ''}`} className="cursor-pointer" onClick={() => setPick(z.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPick(z.id); } }}><rect x={0} y={y - 12} width={360} height={19} fill="currentColor" fillOpacity={pick === z.id ? 0.1 : 0} /><text x={8} y={y - 1} fontSize={10.3} fontWeight={on ? 700 : 400} fill="currentColor" opacity={on ? 1 : 0.5}>{z.name}</text><rect x={x(z.from)} y={y + 2} width={Math.max(4, x(z.to) - x(z.from))} height={4} rx={2} fill={hsl(KIND[z.kind].hue)} fillOpacity={on ? 1 : 0.35} /></g>; })}
        <line x1={x(day)} x2={x(day)} y1={2} y2={CAUSES.length * 20 + 6} stroke="currentColor" strokeWidth={1.4} /><g fontSize={10} fill="currentColor" className="text-muted-foreground">{([[1, 'day 1'], [7, '1 wk'], [30, '1 mo'], [182, '6 mo'], [730, '2 y'], [3650, '10 y']] as const).map(([d, l]) => <text key={l} x={x(d)} y={CAUSES.length * 20 + 20} textAnchor="middle">{l}</text>)}</g></svg>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">{(Object.keys(KIND) as Kind[]).map((z) => <span key={z} className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: hsl(KIND[z].hue) }} />{KIND[z].l}</span>)}</div>
      <div className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-sm" aria-live="polite"><b>{c.name}:</b> {c.clue}. Usual ages: {dayText(c.from)} to {dayText(c.to)}.</div>
      <div className="mt-4 rounded-xl border p-3"><div className="text-sm font-semibold">Quick fire: {dayText(k.day)} old, breathing fast, big liver</div><p className="mb-2 text-sm">{k.cause.clue}.</p>
        <Guess q={q} options={k.options.map((o) => ({ v: o.id, l: o.name }))} right={k.cause.id} ask="Most likely cause?" />{q.guess && <div className="mt-2 space-y-2"><Verdict tone={q.guess === k.cause.id ? 'ok' : 'warn'} title={k.cause.name}>{KIND[k.cause.kind].l}. Usual ages: {dayText(k.cause.from)} to {dayText(k.cause.to)}.</Verdict><Next onClick={q.next}>Next child</Next></div>}</div>
      <Small>Bars show the usual ages, not hard limits. Repairs, sounds and defects are on Cardio Master. In a newborn, treat for sepsis while you look for the heart.</Small>
    </Frame>
  );
}

export const TOOLS_FB: Record<string, () => ReactElement> = {
  'four-pillars': () => <FourPillars />,
  'pillar-math': () => <PillarMath />,
  'target-dose': () => <TargetDose />,
  'stop-or-stay': () => <StopOrStay />,
  'hfpef-plan': () => <HfpefPlan />,
  'amyloid-clues': () => <AmyloidClues />,
  'device-check': () => <DeviceCheck />,
  'need-help': () => <NeedHelp />,
  'thirty-days': () => <ThirtyDays />,
  'trigger-hunt': () => <TriggerHunt />,
  'infant-hf': () => <InfantHf />,
  'child-hf-dose': () => <ChildDose />,
  'cause-by-age': () => <CauseByAge />,
};
