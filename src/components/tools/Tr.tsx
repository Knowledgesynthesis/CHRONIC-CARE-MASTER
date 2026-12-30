/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock, RotateCcw, Shuffle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Trend, Key } from '@/components/care/Trend';
import { Timeline } from '@/components/care/Timeline';
import { Crowd } from '@/components/care/Crowd';
import { GrowthChart } from '@/components/care/GrowthChart';
import { BodyMap } from '@/components/skin/BodyMap';
import { pathOf } from '@/lib/plot';
import type { Measure, Sex } from '@/lib/growth';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CURVES, DECIDERS, GMFCS, HIP_ACTS, HIP_RISK, MARKS, MONTHS, ODDS, PATTERNS, PLACES, SKILLS, TONE_TOOLS, WHY, absence, bestFix, botox, canLearn, checksFor, correctedWeeks, dayGrid, erRatio, gmfm, hipPlan, inMonths, ironDose, makeCase, makeHip, makePreemie, makePupil, makeTeen, makeTone, makeWalker, meet, migration, mileAt, mileNext, nearestLevel, nextTwo, nirsevimab, oddsAt, oddsQuiz, pretermGrowth, schoolWeek, stageOf, stillOut,
  type Cond, type Days, type Decider, type HipAct, type HipKid, type Level, type OddsKey, type Outcome, type Papers, type Pattern, type Place, type SchoolPlan, type ToneTool, type Why,
} from '@/lib/clinical/tr';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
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
const Dot = ({ hue, label }: { hue: number; label: string }) => <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: `hsl(${hue} 70% 50%)` }} />{label}</span>;

/* ───────────── 1a. a school week ───────────── */
const CONDS: { v: Cond; l: string }[] = [{ v: 'diabetes', l: 'Diabetes' }, { v: 'asthma', l: 'Asthma' }, { v: 'seizure', l: 'Seizures' }, { v: 'allergy', l: 'Allergy' }];
const ROOM: Record<Place, [number, number, number, number]> = { field: [8, 8, 108, 72], gym: [122, 8, 92, 72], lunch: [220, 8, 132, 72], class: [8, 106, 108, 72], bus: [220, 106, 132, 32], trip: [220, 146, 132, 32] };
const OFFICE: [number, number, number, number] = [122, 106, 92, 72];
const LOOK: Record<Outcome, { l: string; hue: number; icon: ReactNode }> = { covered: { l: 'covered', hue: 150, icon: <Check className="h-4 w-4" /> }, late: { l: 'late', hue: 38, icon: <Clock className="h-4 w-4" /> }, missed: { l: 'not covered', hue: 350, icon: <X className="h-4 w-4" /> } };
const POOR: SchoolPlan = { med: 'office', page: false, away: false, rights: false, order: true, nurse: 2 };
function SchoolMap({ at, med, out, child }: { at: Place | null; med: SchoolPlan['med']; out: Outcome | null; child: string }) {
  const mid = (r: [number, number, number, number]): [number, number] => [r[0] + r[2] / 2, r[1] + r[3] / 2 + 8];
  const room = (r: [number, number, number, number], l: string, on: boolean, fill: string) => <g key={l}><rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} rx={6} fill={fill} stroke={on ? 'hsl(var(--primary))' : 'currentColor'} strokeOpacity={on ? 1 : 0.35} strokeWidth={on ? 2.4 : 1} /><text x={r[0] + 7} y={r[1] + 14} fontSize={11} fill="currentColor">{l}</text></g>;
  const [ox, oy] = mid(OFFICE); const c = at ? (at === 'bus' || at === 'trip' ? [ROOM[at][0] + 104, ROOM[at][1] + 17] : mid(ROOM[at])) : null;
  const kit = (x: number, y: number) => <g transform={`translate(${x} ${y})`}><rect x={-8} y={-6} width={16} height={12} rx={2.5} fill="hsl(350 72% 50%)" /><path d="M0,-3.6V3.6M-3.6,0H3.6" stroke="hsl(0 0% 98%)" strokeWidth={2} /></g>;
  const far = at === 'bus' || at === 'trip';
  return (
    <svg viewBox="0 0 360 204" className="h-auto w-full" role="img" aria-label={`School map: ${at ? PLACES[at].l : 'start of the week'}`}>
      {(Object.keys(ROOM) as Place[]).map((p) => room(ROOM[p], PLACES[p].l, at === p, p === 'field' ? 'hsl(120 40% 50% / .16)' : p === 'bus' ? 'hsl(45 90% 50% / .2)' : p === 'trip' ? 'hsl(200 70% 50% / .14)' : 'hsl(var(--muted))'))}
      {room(OFFICE, 'Nurse office', false, 'hsl(212 75% 52% / .14)')}
      <text x={286} y={97} textAnchor="middle" fontSize={10.5} fill="currentColor" fillOpacity={0.7}>corridor</text>
      {med === 'office' && c && !far && <path d={`M${c[0]},${c[1]}L${c[0]},93L${ox},93L${ox},${oy}`} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="4 4" />}
      {med === 'office' && kit(ox, oy)}
      {med === 'home' && <g><text x={9} y={198} fontSize={10.5} fill="currentColor">The rescue medicine is at home</text>{kit(172, 194)}</g>}
      {c && <g><circle cx={c[0]} cy={c[1]} r={10} fill={out ? `hsl(${LOOK[out].hue} 70% 45%)` : 'hsl(var(--primary))'} /><text x={c[0]} y={c[1] + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="hsl(0 0% 100%)">{child[0]}</text>{med === 'child' && kit(c[0] + 15, c[1] + 7)}</g>}
      {med === 'child' && <text x={9} y={198} fontSize={10.5} fill="currentColor">The rescue medicine travels with the child</text>}
      {med === 'office' && <text x={9} y={198} fontSize={10.5} fill="currentColor">Dashed: the way to the medicine. Walk it twice.</text>}
    </svg>
  );
}
function SchoolWeek() {
  const [cond, setCond] = useState<Cond>('allergy'); const [seed, setSeed] = useState(1); const [plan, setPlan] = useState<SchoolPlan>(POOR); const [at, setAt] = useState(1);
  const ev = useMemo(() => schoolWeek(cond, seed), [cond, seed]); const res = ev.map((e) => meet(e, plan, cond)); const n = Math.min(at, ev.length); const cur = n > 0 ? ev[n - 1] : null; const r = n > 0 ? res[n - 1] : null; const done = n >= ev.length;
  const set = (p: Partial<SchoolPlan>) => setPlan((o) => ({ ...o, ...p })); const count = (o: Outcome) => res.slice(0, n).filter((x) => x.out === o).length; const fix = done ? bestFix(ev, plan, cond) : null; const child = { diabetes: 'Ana', asthma: 'Dante', seizure: 'Mei', allergy: 'Yusuf' }[cond];
  const clock = (h: number) => `${Math.floor(h) > 12 ? Math.floor(h) - 12 : Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
  return (
    <Frame id="school-week" title="One week at school, no parent in the room" sub="Set the plan, then let the week happen. Events are generated. Walking times and the 5-minute line are a teaching model." src={['tr-fl1002', 'tr-ocr504', 'tr-flseiz', 'tr-nces']}>
      <Segmented label={`${child}, 10 years old, lives with`} value={cond} options={CONDS} onChange={(v) => { setCond(v); setAt(1); }} />
      <div className="mt-3"><SchoolMap at={cur?.place ?? null} med={plan.med} out={r?.out ?? null} child={child} /></div>
      <div className="mt-2 grid grid-cols-5 gap-1">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => (
          <div key={d} className={cn('min-w-0 rounded-lg border p-1 text-center', i < plan.nurse ? 'bg-sky-500/10' : 'bg-muted/40')}>
            <div className="text-xs font-medium">{d}</div>
            <div className="mt-1 flex min-h-[1.75rem] flex-wrap justify-center gap-1">{ev.map((e, k) => (e.day !== i ? null : k < n ? <button key={k} type="button" aria-label={`${d}, ${PLACES[e.place].l}: ${LOOK[res[k].out].l}`} aria-pressed={k === n - 1} onClick={() => setAt(k + 1)} className={cn('grid h-7 w-7 place-items-center rounded-full text-white', k === n - 1 && 'ring-2 ring-primary ring-offset-1 ring-offset-background')} style={{ background: `hsl(${LOOK[res[k].out].hue} 65% 36%)` }}>{LOOK[res[k].out].icon}</button> : <span key={k} className="h-7 w-7 rounded-full border border-dashed border-muted-foreground/50" aria-label="not yet" role="img" />))}</div>
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Blue days: a nurse is in the building.</p>
      {cur && r && <div className="mt-3"><Verdict tone={r.out === 'covered' ? 'ok' : r.out === 'late' ? 'warn' : 'stop'} title={`${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][cur.day]} ${clock(cur.hour)}, ${PLACES[cur.place].l.toLowerCase()}: ${LOOK[r.out].l}${r.min !== null ? `, about ${r.min} min to help` : ''}`}><p><strong>{cur.what}</strong> {r.why}</p><p className="mt-1">What good looks like: {cur.right}</p></Verdict></div>}
      <div className="my-3 flex flex-wrap gap-2"><Button disabled={done} onClick={() => setAt(n + 1)}>Next event</Button><Button variant="soft" disabled={done} onClick={() => setAt(ev.length)}>Finish the week</Button><Next onClick={() => { setSeed((s) => s + 1); setAt(1); }}>New week</Next></div>
      <div className="space-y-2">
        <Segmented label="Where is the rescue medicine?" value={plan.med} options={[{ v: 'home', l: 'At home' }, { v: 'office', l: 'Nurse office' }, { v: 'child', l: cond === 'seizure' ? 'Class go bag' : 'With the child' }]} onChange={(med) => set({ med })} />
        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle label="Every adult has read the one page" on={plan.page} onChange={(page) => set({ page })} hint="Teachers, coach, cafeteria, substitutes" />
          <Toggle label="Trained adult on bus and trips" on={plan.away} onChange={(away) => set({ away })} hint="By name" />
          <Toggle label="504 plan in writing" on={plan.rights} onChange={(rights) => set({ rights })} hint="Snacks, tests, make-up work, bullying" />
          <Toggle label="New orders go out the same day" on={plan.order} onChange={(order) => set({ order })} hint="Clinic to school nurse" />
        </div>
        <Slider label="Days a week with a nurse" value={plan.nurse} min={0} max={5} onChange={(nurse) => set({ nurse })} hint="56% of Florida public schools had a full-time nurse in 2020 to 2021, 60% in the US." />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2" aria-live="polite"><Stat label="Covered" value={count('covered')} tone={GREEN} /><Stat label="Late" value={count('late')} tone={AMBER} /><Stat label="Not covered" value={count('missed')} tone={RED} /></div>
      {done && <div className="mt-3 space-y-2">{fix ? <><Verdict tone="info" title={`Biggest single step this week: ${fix.l}`}>It repairs more of this week than any other change. Then look for the next one.</Verdict><Button variant="outline" onClick={() => setPlan(fix.plan)}>Make this change</Button></> : <Verdict tone="ok" title="The plan holds this week">No single change adds more. In Florida, carrying needs written approval from a parent and a physician or prescriber. Practice with the child before you sign.</Verdict>}</div>}
    </Frame>
  );
}

/* ───────────── 1b. which paper ───────────── */
const PAPER: { id: keyof Papers; l: string; hint: string; hue: number }[] = [
  { id: 'health', l: 'Health plan and orders', hint: 'Medicine or action is needed at school', hue: 350 }, { id: 's504', l: '504 plan', hint: 'The condition limits a major activity', hue: 45 }, { id: 'iep', l: 'IEP', hint: 'Needs special teaching because of a listed disability', hue: 262 },
];
function PlanPicker() {
  const [seed, setSeed] = useState(1); const [sel, setSel] = useState<Papers>({ health: false, s504: false, iep: false }); const [open, setOpen] = useState(false); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  const k = useMemo(() => makePupil(seed), [seed]); const same = PAPER.every((p) => sel[p.id] === k.want[p.id]); const X = (v: number) => 44 + v * 300, Y = (v: number) => 176 - v * 160;
  const why = [k.want.health ? 'Medicine or an emergency step is needed at school, so the nurse needs a health plan and signed orders.' : 'Nothing has to be given at school, so no health plan.', k.want.iep ? 'Special teaching is needed because of a listed disability: an IEP. The access rights go inside it, so a separate 504 plan is not needed.' : k.want.s504 ? 'The condition limits a major activity when active, and treatment does not count against that. No special teaching is needed: a 504 plan.' : 'No major activity is limited, so neither law applies.'];
  return (
    <Frame id="plan-picker" title="Which papers does this child need?" sub="Endless generated pupils. Pick none, one or two papers, then check." src={['tr-ocr504', 'tr-idea', 'tr-fl1002']}>
      <div className="rounded-xl border p-3 text-sm"><strong>{k.name}, {k.age}, {k.cond}.</strong> {k.story} {k.med ? 'Medicine or a rescue step may be needed during the school day.' : 'No medicine during the school day.'}</div>
      <div className="my-3 grid gap-2 sm:grid-cols-3">{PAPER.map((p) => <Toggle key={p.id} label={p.l} hint={p.hint} on={sel[p.id]} onChange={(v) => { if (!open) setSel((o) => ({ ...o, [p.id]: v })); }} />)}</div>
      <div className="mb-3 flex flex-wrap items-center gap-2"><Button disabled={open} onClick={() => { setOpen(true); setN((v) => v + 1); if (same) setOk((v) => v + 1); }}>{sel.health || sel.s504 || sel.iep ? 'Check' : 'Check: no paper needed'}</Button>{open && <Next onClick={() => { setSeed((s) => s + 1); setOpen(false); setSel({ health: false, s504: false, iep: false }); }}>Next pupil</Next>}<span className="ml-auto text-xs text-muted-foreground" aria-live="polite">{ok} of {n} right</span></div>
      <svg viewBox="0 0 360 214" className="h-auto w-full" role="img" aria-label="Map of two questions: does the condition limit a major activity, and is special teaching needed">
        <rect x={44} y={16} width={300} height={80} fill="hsl(262 60% 55% / .18)" /><rect x={194} y={96} width={150} height={80} fill="hsl(45 90% 50% / .22)" /><rect x={44} y={96} width={150} height={80} fill="hsl(var(--muted))" />
        <g fontSize={12} fontWeight={700} fill="currentColor"><text x={54} y={34}>IEP</text><text x={204} y={114}>504 plan</text><text x={54} y={114}>No legal plan</text></g>
        <g fontSize={10.5} fill="currentColor"><text x={54} y={48}>rights and special teaching</text><text x={204} y={128}>rights, usual teaching</text><text x={194} y={190} textAnchor="middle">Limits a major activity when active?</text><text x={50} y={206}>no</text><text x={338} y={206} textAnchor="end">yes</text><text x={30} y={96} textAnchor="middle" transform="rotate(-90 30 96)">Needs special teaching?</text></g>
        {open && <g><circle cx={X(k.limits)} cy={Y(k.teach)} r={11} fill="hsl(var(--primary))" stroke="hsl(var(--background))" strokeWidth={2} /><text x={X(k.limits)} y={Y(k.teach) + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="hsl(var(--primary-foreground))">{k.name[0]}</text>{k.want.health && <g transform={`translate(${X(k.limits) + 15} ${Y(k.teach) - 9})`}><rect x={-8} y={-6} width={16} height={12} rx={2.5} fill={RED} /><path d="M0,-3.6V3.6M-3.6,0H3.6" stroke="hsl(0 0% 98%)" strokeWidth={2} /></g>}</g>}
      </svg>
      {open && <div className="mt-3"><Verdict tone={same ? 'ok' : 'warn'} title={`${same ? 'Right' : 'Not quite'}: ${PAPER.filter((p) => k.want[p.id]).map((p) => p.l).join(' and ') || 'no paper needed'}`}><p>{why.join(' ')}</p><p className="mt-1 font-medium">What goes in</p><ul className="ml-4 list-disc">{k.items.map((i) => <li key={i}>{i}</li>)}</ul></Verdict></div>}
      <p className="mt-2 text-xs text-muted-foreground">The school team decides, not the clinic. Your letter names the condition, what it limits and what helps.</p>
    </Frame>
  );
}

/* ───────────── 1c. absence ───────────── */
const PUPILS: { l: string; days: number; miss: Days }[] = [
  { l: 'Dante, asthma, December', days: 70, miss: { flare: 4, visits: 1, mild: 3, worry: 0, other: 1 } },
  { l: 'Priya, migraine, February', days: 100, miss: { flare: 3, visits: 4, mild: 2, worry: 5, other: 1 } },
  { l: 'Sam, diabetes, October', days: 40, miss: { flare: 0, visits: 2, mild: 1, worry: 0, other: 0 } },
];
function AbsenceMeter() {
  const [days, setDays] = useState(70); const [miss, setMiss] = useState<Days>(PUPILS[0].miss); const [on, setOn] = useState<Partial<Record<Why, boolean>>>({}); const [who, setWho] = useState(0);
  const a = absence(days, miss, on); const grid = useMemo(() => dayGrid(days, miss, 7), [days, miss]); const hueOf = (id: string) => WHY.find((w) => w.id === id)?.hue ?? 0; const top = 30; const W = (p: number) => 10 + (Math.min(top, p) / top) * 340;
  const load = (i: number) => { setWho(i); setDays(PUPILS[i].days); setMiss(PUPILS[i].miss); setOn({}); };
  const tone = a.pct >= 10 ? 'stop' : a.pct >= 5 ? 'warn' : 'ok'; const big = [...WHY].filter((w) => w.id !== 'other').sort((x, y) => miss[y.id] - miss[x.id])[0];
  return (
    <Frame id="absence-meter" title="Days missed, by reason" sub="A 180-day year as 180 squares. The size of each lever is our estimate for teaching, not a trial result." src={['tr-aapabs', 'tr-rand', 'tr-sbteam']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{PUPILS.map((p, i) => <Chip key={p.l} on={who === i} onClick={() => load(i)}>{p.l}</Chip>)}</div>
      <svg viewBox="0 0 360 60" className="h-auto w-full" role="img" aria-label={`Calendar of 180 school days: ${a.missed} missed of ${days}`}>
        {grid.map((g, i) => { const x = 3 + Math.floor(i / 5) * 9.9, y = 3 + (i % 5) * 11; const m = g !== 'in' && g !== 'future'; return <g key={i}><rect x={x} y={y} width={8} height={9.4} rx={1.5} fill={m ? `hsl(${hueOf(g)} 70% 48%)` : g === 'in' ? 'hsl(150 40% 45% / .38)' : 'currentColor'} fillOpacity={g === 'future' ? 0.1 : 1} />{m && <path d={`M${x + 1.8},${y + 2.4}l4.4,4.6m0,-4.6l-4.4,4.6`} stroke="hsl(0 0% 100%)" strokeWidth={1.1} />}</g>; })}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{WHY.map((w) => <Dot key={w.id} hue={w.hue} label={`${w.l}: ${miss[w.id]}`} />)}<span>Each column is a school week.</span></div>
      <svg viewBox="0 0 360 74" className="mt-3 h-auto w-full" role="img" aria-label={`${a.pct.toFixed(1)} percent missed so far; year-end ${a.end.toFixed(1)} percent`}>
        <rect x={W(0)} y={28} width={W(5) - W(0)} height={16} fill="hsl(150 60% 42% / .35)" /><rect x={W(5)} y={28} width={W(10) - W(5)} height={16} fill="hsl(38 92% 50% / .4)" /><rect x={W(10)} y={28} width={W(30) - W(10)} height={16} fill="hsl(350 72% 50% / .35)" />
        <g fontSize={10.5} fill="currentColor">{[0, 5, 10, 20, 30].map((v) => <text key={v} x={W(v)} y={57} textAnchor={v === 0 ? 'start' : v === 30 ? 'end' : 'middle'}>{v}%</text>)}<text x={W(10) + 4} y={70}>10%: chronic absence</text></g>
        <path d={`M${W(a.pct)},27l-6,-10h12z`} fill="hsl(var(--primary))" /><text x={Math.min(318, Math.max(30, W(a.pct)))} y={12} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">now {a.pct.toFixed(1)}%</text>
        <line x1={W(a.end)} x2={W(a.end)} y1={24} y2={48} stroke="currentColor" strokeWidth={2.4} strokeDasharray="3 2" />
      </svg>
      <p className="text-xs text-muted-foreground">Triangle: so far. Dashed line: year-end with your changes.</p>
      <div className="my-3 grid grid-cols-3 gap-2" aria-live="polite"><Stat label="Missed so far" value={a.missed} /><Stat label="Year-end, no change" value={a.sameDays} tone={a.endSame >= 10 ? RED : undefined} /><Stat label="Year-end, your changes" value={a.endDays} tone={a.end >= 10 ? RED : GREEN} /></div>
      <Verdict tone={tone} title={a.pct >= 10 ? 'Chronic absence: at or over 10%' : a.pct >= 5 ? 'Over 5%: act now, before the line' : 'Under 5%'}>{a.missed} of {days} days is {a.pct.toFixed(1)}%. Excused days count the same. {a.missed < 18 ? `This child can miss ${a.room} more ${a.room === 1 ? 'day' : 'days'} and still end the year under 18.` : 'The 18 days of a whole year are already used up.'}{miss[big.id] > 0 ? ` Biggest reason: ${big.l.toLowerCase()}. ${big.act}` : ''}</Verdict>
      <div className="mt-3 mb-1.5 text-sm font-medium">What will the clinic change?</div>
      <div className="grid gap-2 sm:grid-cols-2">{WHY.filter((w) => w.lever).map((w) => <Toggle key={w.id} label={w.lever} hint={w.act} on={!!on[w.id]} onChange={(v) => setOn((o) => ({ ...o, [w.id]: v }))} />)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="School days so far" value={days} min={20} max={180} step={5} onChange={setDays} />
        {WHY.map((w) => <Slider key={w.id} label={w.l} value={miss[w.id]} min={0} max={15} onChange={(v) => setMiss((o) => ({ ...o, [w.id]: v }))} unit=" days" accent={`hsl(${w.hue} 70% 48%)`} />)}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Worry as a reason to stay home: <Go id="anxiety-children">Anxiety in children</Go>.</p>
    </Frame>
  );
}

/* ───────────── 2a. readiness ladder ───────────── */
type Teen = ReturnType<typeof makeTeen>;
function ReadyLadder() {
  const [seed, setSeed] = useState(2); const first = useMemo(() => makeTeen(seed), [seed]); const [t, setT] = useState<Teen>(() => makeTeen(2)); const [sel, setSel] = useState<string[]>([]); const [log, setLog] = useState<{ l: string; ok: boolean; why: string }[]>([]);
  const left = SKILLS.filter((s) => !t.has.includes(s.id)); const over = left.length === 0 || t.age >= 22;
  const start = (s: number) => { setSeed(s); setT(makeTeen(s)); setSel([]); setLog([]); };
  const toggle = (id: string) => setSel((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id].slice(-2)));
  const teach = () => {
    const has = [...t.has]; const out: typeof log = [];
    for (const s of SKILLS.filter((x) => sel.includes(x.id))) {
      const ok = canLearn(s, has, t.age); const miss = s.pre.filter((p) => !has.includes(p)).map((p) => SKILLS.find((x) => x.id === p)?.l.toLowerCase());
      if (ok) has.push(s.id);
      out.push({ l: s.l, ok, why: ok ? s.teach : miss.length ? `Does not hold yet. First: ${miss.join(', ')}.` : `Too early. This one usually fits from about ${s.from}.` });
    }
    setLog(out); setT({ ...t, has, age: Math.min(22, t.age + 0.5) }); setSel([]);
  };
  const hint = nextTwo(t.has, t.age);
  return (
    <Frame id="ready-ladder" title="Twelve skills, two at a time" sub="Endless generated teens. Pick two skills for this visit; the next visit is 6 months later. The ages are our teaching order, not a validated score." src={['tr-six', 'tr-hct18']}>
      <div className="mb-3 rounded-xl border p-3 text-sm"><strong>{t.name}, {t.age} years, {t.cond}.</strong> {stageOf(t.age)}</div>
      <div className="relative mb-3 h-7 rounded-full bg-muted" role="img" aria-label={`Age ${t.age} on a line from 12 to 22`}>
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary/25" style={{ width: `${((t.age - 12) / 10) * 100}%` }} />
        {[12, 14, 16, 18, 20, 22].map((a) => <span key={a} className={cn('absolute top-1.5 text-xs tabular-nums', a === 18 && 'font-bold')} style={{ left: `calc(${((a - 12) / 10) * 92}% + 6px)` }}>{a}</span>)}
      </div>
      <div className="mx-auto max-w-md border-x-4 border-amber-700/50 px-1.5 py-2 dark:border-amber-500/40">
        {[...SKILLS].reverse().map((s) => { const has = t.has.includes(s.id); const on = sel.includes(s.id); return (
          <button key={s.id} type="button" disabled={has || over} aria-pressed={on} onClick={() => toggle(s.id)} className={cn('mb-1.5 flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left text-sm transition last:mb-0', has ? 'border-emerald-500/50 bg-emerald-500/15' : on ? 'border-primary bg-primary/15 font-semibold' : 'border-dashed hover:bg-muted')}>
            <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border', has && 'border-transparent bg-emerald-700 text-white')}>{has && <Check className="h-3.5 w-3.5" />}</span><span className="min-w-0 flex-1">{s.l}</span><span className="shrink-0 text-xs text-muted-foreground">{s.from}+</span>
          </button>); })}
      </div>
      <div className="my-3 flex flex-wrap gap-2"><Button disabled={over || sel.length === 0} onClick={teach}>Teach {sel.length === 1 ? 'this one' : 'these two'}</Button><Button variant="soft" disabled={over || hint.length === 0} onClick={() => setSel(hint.map((h) => h.id))}>Show a good pair</Button><Button variant="outline" onClick={() => start(seed)}><RotateCcw className="h-4 w-4" /> Same teen again</Button><Next onClick={() => start(seed + 1)}>New teen</Next></div>
      {hint.length === 0 && !over && <div className="mb-2"><Verdict tone="info" title="Nothing new holds at this age">Repeat what is there, and let time pass.<span className="mt-2 block"><Button variant="outline" onClick={() => { setLog([]); setT({ ...t, age: Math.min(22, t.age + 0.5) }); setSel([]); }}>Six months later</Button></span></Verdict></div>}
      <div className="space-y-2" aria-live="polite">{log.map((x) => <Verdict key={x.l} tone={x.ok ? 'ok' : 'warn'} title={`${x.l}: ${x.ok ? 'learned' : 'not yet'}`}>{x.why}</Verdict>)}
        {over && <Verdict tone={left.length === 0 && t.age <= 18.5 ? 'ok' : 'warn'} title={left.length === 0 ? `All 12 by ${t.age}, starting at ${first.age}` : `22 years old with ${left.length} open`}>{left.length === 0 ? 'Ready for transfer at a calm time. Transfer closes only after the first adult visit.' : 'Transfer anyway, with support for the open skills, and write them into the packet.'}</Verdict>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{t.has.length} of 12 done. A teen with a disability climbs the same ladder with helpers on some rungs.</p>
    </Frame>
  );
}

/* ───────────── 2b. the gap ───────────── */
type Ill = 't1' | 'scd' | 'tx';
function GapRisk() {
  const [ill, setIll] = useState<Ill>('t1'); const [gap, setGap] = useState(8); const [sup, setSup] = useState(3); const [call, setCall] = useState(false); const [coord, setCoord] = useState(false);
  const reach = call ? Math.min(gap, 4) : gap; const bare = Math.max(0, reach - sup); const step = 260 / Math.max(6, gap); const x0 = 50;
  const curve = (k: 't1' | 'scd'): [number, number][] => Array.from({ length: 37 }, (_, i) => [i / 2, stillOut(k, i / 2)]);
  const text = ill === 't1' ? { t: gap === 0 ? 'No gap: the reference' : `About ${erRatio(gap).toFixed(1)} times the emergency visits of no gap`, b: `Duke cohort, 214 people: 7% more for each month (3 to 11%), so ${erRatio(gap, 1.03).toFixed(1)} to ${erRatio(gap, 1.11).toFixed(1)} times at ${gap} months. An association: people with less money and more moves also have longer gaps. A1c was not linked.` }
    : ill === 'scd' ? { t: gap >= 6 ? 'About twice the hospital admissions' : gap < 2 ? 'The reference group: under 2 months' : 'Between the two groups that were compared', b: 'St. Jude cohort, 356 people: a gap of 6 months or more against under 2 months gave 1.89 times the inpatient risk at 2 years and 2.01 times at 8 years.' }
      : { t: 'No month count is known. Age at transfer is.', b: 'Among 440 US recipients, those moved before 21 had a 57% higher risk of graft loss than age-mates moved later. A day without rejection medicine is a risk in itself: bridge every month.' };
  return (
    <Frame id="gap-risk" title="The bridge between two clinics" sub="Set how long the gap lasts and who looks after it. The curves are fits through published medians and quartiles." src={['tr-t1gap', 'tr-scdgap', 'tr-kidney', 'tr-t1rct', 'tr-six']}>
      <Segmented value={ill} options={[{ v: 't1', l: 'Type 1 diabetes' }, { v: 'scd', l: 'Sickle cell' }, { v: 'tx', l: 'Kidney transplant' }]} onChange={setIll} label="Condition" />
      <svg viewBox="0 0 360 142" className="mt-3 h-auto w-full" role="img" aria-label={`Bridge of ${gap} months; ${bare} months without medicine`}>
        <path d="M0,70H50V142H0zM310,70H360V142H310z" fill="hsl(25 35% 45% / .45)" /><path d="M50,136q22,-7 44,0t44,0t44,0t44,0t44,0t44,0" fill="none" stroke="hsl(205 70% 50% / .6)" strokeWidth={2} />
        <g fontSize={10.5} fill="currentColor"><text x={4} y={88}>Child</text><text x={4} y={100}>clinic</text><text x={318} y={88}>Adult</text><text x={318} y={100}>clinic</text></g>
        <path d="M50,40Q180,74 310,40" fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.6} />
        {Array.from({ length: gap }, (_, i) => { const m = i + 1; const good = m <= sup || (call && m > 4); const x = x0 + (260 / gap) * i; const w = 260 / gap; return good ? <rect key={m} x={x + 0.7} y={70} width={w - 1.4} height={8} rx={1.5} fill="hsl(150 55% 40%)" /> : <path key={m} d={`M${x + 1},71l${(w * 0.35).toFixed(1)},9M${x + w - 1},71l${(-w * 0.35).toFixed(1)},9`} stroke={RED} strokeWidth={2} fill="none" />; })}
        {gap === 0 && <rect x={50} y={70} width={260} height={8} fill="hsl(150 55% 40%)" />}
        {call && gap >= 4 && <g><line x1={x0 + (260 / gap) * 4} x2={x0 + (260 / gap) * 4} y1={22} y2={70} stroke="hsl(262 60% 55%)" strokeWidth={2} /><text x={Math.min(268, x0 + (260 / gap) * 4)} y={17} textAnchor="middle" fontSize={10.5} fill="currentColor">call at month 4</text></g>}
        {gap > 0 && [1, Math.ceil(gap / 2), gap].filter((v, i, a) => a.indexOf(v) === i).map((m) => <text key={m} x={x0 + (260 / gap) * (m - 0.5)} y={96} textAnchor="middle" fontSize={10.5} fill="currentColor">{m}</text>)}
        {gap > 0 && <text x={180} y={111} textAnchor="middle" fontSize={10.5} fill="currentColor">month since the last child visit</text>}
        {gap === 0 && step > 0 && <text x={180} y={96} textAnchor="middle" fontSize={10.5} fill="currentColor">first adult visit in the same month</text>}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><Dot hue={150} label="plank: medicine in hand" /><Dot hue={350} label="broken plank: refills have run out" /></div>
      <div className="my-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Months to the first adult visit" value={gap} min={0} max={18} onChange={setGap} unit=" months" />
        <Slider label="Refills given for the gap" value={sup} min={0} max={12} onChange={setSup} unit=" months" />
        <Toggle label="The child clinic calls at month 4" on={call} onChange={setCall} hint="The sixth core element: 3 to 6 months after the last visit" />
        <Toggle label="A coordinator texts and phones" on={coord} onChange={setCoord} hint="Tested in type 1 diabetes, 17 to 18 years" />
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2" aria-live="polite"><Stat label="Months without refills" value={bare} tone={bare ? RED : GREEN} /><Stat label={ill === 'tx' ? 'Graft loss if moved before 21' : ill === 't1' ? 'Emergency visits, times' : 'Admissions, times'} value={ill === 'tx' ? '+57%' : ill === 't1' ? erRatio(gap).toFixed(1) : gap >= 6 ? '1.9' : gap < 2 ? '1.0' : 'not reported'} /></div>
      <Verdict tone={bare > 0 ? 'stop' : gap >= 6 ? 'warn' : 'ok'} title={text.t}>{text.b}{bare > 0 ? ' And here the medicine runs out before anyone notices.' : ''}{call && gap > 4 ? ' The call at month 4 finds the gap: refill, rebook, remind.' : ''}</Verdict>
      <div className="mt-4 text-sm font-medium">How many are still between clinics?</div>
      <Trend h={190} x={[0, 18]} y={[0, 100]} xTicks={[0, 3, 6, 9, 12, 15, 18]} xLabel="Months since the last child visit" yLabel="Without an adult visit, of 100 who moved" title="Share still without an adult visit, by month" now={gap} series={[{ name: 'diabetes', pts: curve('t1'), hue: 212, faint: ill === 'scd' }, { name: 'sickle', pts: curve('scd'), hue: 350, faint: ill === 't1' }]} />
      <Key items={[{ label: 'type 1 diabetes, median 8.0 months', hue: 212 }, { label: 'sickle cell disease, median 1.4 months', hue: 350 }]} />
      <p className="mt-1 text-xs text-muted-foreground">Only people who did move are counted. In the diabetes center 900 of 1,114 had not moved to the linked adult clinic after 3 years.</p>
      <div className="mt-4 text-sm font-medium">No visit at all in the first year, trial of 203 people</div>
      <Crowd title={`No diabetes visit in a year: ${coord ? 12 : 47} of 100`} groups={[{ count: coord ? 12 : 47, label: coord ? 'no visit, with a coordinator' : 'no visit, usual care', hue: 350 }]} />
      <p className="mt-1 text-xs text-muted-foreground">47.1% with usual care, 11.9% with a coordinator. A1c and ketoacidosis did not differ.</p>
    </Frame>
  );
}

/* ───────────── 2c. who decides ───────────── */
const STAIRS = ['time, plain words', 'chosen helpers', 'health proxy', 'guardian advocate', 'guardian'];
function WhoDecides() {
  const q = useQuiz<Decider>(1); const c = useMemo(() => makeCase(q.seed), [q.seed]); const X = (a: number) => 14 + ((Math.min(26, Math.max(8, a)) - 8) / 18) * 332; const step = c.who === 'court' ? 3 : c.who === 'support' ? 1 : -1;
  return (
    <Frame id="who-decides" title="Who says yes?" sub="Generated patients in Florida, law as of December 2026. Other states differ. A teaching summary, not legal advice." src={['tr-fl1014', 'tr-flminor', 'tr-flsdm', 'tr-six']}>
      <div className="mb-3 rounded-xl border p-3 text-sm"><strong>{c.name}, {c.age},</strong> {c.text}</div>
      <svg viewBox="0 0 360 98" className="mb-3 h-auto w-full" role="img" aria-label={`Age line from 8 to 26: ${c.name} is ${c.age}`}>
        <rect x={X(8)} y={36} width={X(18) - X(8)} height={18} fill="hsl(38 90% 50% / .3)" /><rect x={X(13)} y={48} width={X(18) - X(13)} height={6} fill="hsl(262 60% 55% / .6)" /><rect x={X(18)} y={36} width={X(26) - X(18)} height={18} fill="hsl(150 60% 42% / .35)" />
        <line x1={X(18)} x2={X(18)} y1={33} y2={57} stroke="currentColor" strokeWidth={2} />
        <g fontSize={10.5} fill="currentColor"><text x={X(8)} y={30}>parent consents</text><text x={X(26)} y={30} textAnchor="end">patient decides</text>{[8, 13, 18, 19, 21, 26].map((a) => <text key={a} x={a === 19 ? X(a) + 2 : X(a)} y={68} textAnchor={a === 8 ? 'start' : a === 26 ? 'end' : 'middle'}>{a}</text>)}<text x={X(8)} y={82}>Violet: from 13, evaluation for mental health.</text><text x={X(8)} y={95}>19 child Medicaid, 21 EPSDT, 26 parent plan end.</text></g>
        <path d={`M${X(c.age)},36l-6,-11h12z`} fill="hsl(var(--primary))" /><text x={Math.min(330, Math.max(24, X(c.age)))} y={14} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="currentColor">{c.name}</text>
      </svg>
      <Guess q={q} options={DECIDERS} right={c.who} ask="Whose yes do you need?" />
      {q.guess && (
        <div className="mt-3 space-y-3">
          <Verdict tone={q.guess === c.who ? 'ok' : 'warn'} title={DECIDERS.find((d) => d.v === c.who)?.l ?? ''}>{c.why}</Verdict>
          {step >= 0 && (
            <div><svg viewBox="0 0 360 128" className="h-auto w-full" role="img" aria-label="Five steps of help with decisions, from least to most">
              {STAIRS.map((s, i) => <g key={s}><rect x={4 + i * 26} y={104 - i * 24} width={352 - i * 26} height={22} rx={3} fill={i === step ? 'hsl(var(--primary) / .35)' : 'hsl(var(--muted))'} stroke={i === step ? 'hsl(var(--primary))' : 'currentColor'} strokeOpacity={i === step ? 1 : 0.25} /><text x={12 + i * 26} y={119 - i * 24} fontSize={11} fontWeight={i === step ? 700 : 400} fill="currentColor">{i + 1}. {s}</text></g>)}
            </svg><p className="text-xs text-muted-foreground">Start at the lowest step that works. Steps 4 and 5 need a court.</p></div>
          )}
          <Next onClick={q.next}>Next person</Next>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3a. corrected age ───────────── */
const mo = (w: number) => { const m = inMonths(w); return m < 2.3 ? `${Math.round(w)} wk` : `${m.toFixed(1)} mo`; };
const BABIES: { l: string; b: number; a: number; s: Sex }[] = [{ l: '28 weeks, 9 months old', b: 28, a: 39, s: 'girl' }, { l: '24 weeks, 4 months old', b: 24, a: 17, s: 'boy' }, { l: '35 weeks, 10 months old', b: 35, a: 43, s: 'boy' }, { l: '32 weeks, 2 years old', b: 32, a: 104, s: 'girl' }];
function CorrectedAge() {
  const [b, setB] = useState(28); const [a, setA] = useState(39); const [sex, setSex] = useState<Sex>('girl'); const [m, setM] = useState<Measure>('weight');
  const c = correctedWeeks(b, a); const early = 40 - b; const end = Math.max(46, b + a) + 2; const X = (w: number) => 10 + ((w - 20) / (end - 20)) * 340; const pts = useMemo(() => pretermGrowth(b, a, sex, m), [b, a, sex, m]); const raw = pts.map(([t, v]) => [t + early / 52.18, v] as [number, number]);
  const cm = inMonths(c), rm = inMonths(a); const now = mileAt(cm), wrong = mileAt(rm), next = mileNext(cm); const on = BABIES.findIndex((p) => p.b === b && p.a === a);
  return (
    <Frame id="corrected-age" title="Two ages, one child" sub="Move the birth and the calendar. The growth points are generated to show a usual catch-up; they are not a forecast." src={['tr-corr', 'tr-cdcmile', 'tr-afp14', 'tr-vlbw']}>
      <div className="mb-3 flex flex-wrap gap-1.5">{BABIES.map((p, i) => <Chip key={p.l} on={on === i} onClick={() => { setB(p.b); setA(p.a); setSex(p.s); }}>{p.l}</Chip>)}</div>
      <svg viewBox="0 0 360 106" className="h-auto w-full" role="img" aria-label={`Born at ${b} weeks, ${early} weeks early; ${a} weeks since birth; corrected age ${c} weeks`}>
        <rect x={X(20)} y={44} width={X(b) - X(20)} height={16} fill="hsl(325 60% 55% / .28)" /><rect x={X(b)} y={44} width={Math.max(0, X(Math.min(40, b + a)) - X(b))} height={16} fill="hsl(38 92% 50% / .6)" />{b + a > 40 && <rect x={X(40)} y={44} width={X(b + a) - X(40)} height={16} fill="hsl(212 75% 52% / .65)" />}
        <line x1={X(40)} x2={X(40)} y1={36} y2={70} stroke="currentColor" strokeWidth={1.8} strokeDasharray="3 2" />
        <path d={`M${X(b)},38V32H${X(b + a)}V38`} fill="none" stroke="currentColor" strokeOpacity={0.7} /><text x={Math.min(300, Math.max(62, (X(b) + X(b + a)) / 2))} y={26} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="currentColor">since birth: {mo(a)}</text>
        {c > 0 && <path d={`M${X(40)},66V72H${X(b + a)}V66`} fill="none" stroke="hsl(212 75% 52%)" strokeWidth={1.6} />}<text x={Math.min(290, Math.max(X(40) + 4, (X(40) + X(b + a)) / 2 - 40))} y={86} fontSize={11.5} fontWeight={700} fill="currentColor">{c >= 0 ? `corrected: ${mo(c)}` : `${-c} wk before the due date`}</text>
        <g fontSize={10.5} fill="currentColor"><text x={X(40)} y={102} textAnchor="middle">due date</text></g>
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><Dot hue={325} label={`${b} weeks in the womb`} /><Dot hue={38} label={`${early} weeks early`} /><Dot hue={212} label="corrected age" /></div>
      <div className="my-3 grid gap-3 sm:grid-cols-2"><Slider label="Born at" value={b} min={22} max={39} onChange={setB} unit=" weeks" /><Slider label="Time since birth" value={a} min={1} max={130} onChange={setA} unit=" weeks" /></div>
      <div className="mb-3 grid grid-cols-2 gap-2" aria-live="polite"><Stat label="Vaccines follow" value={mo(a)} /><Stat label="Growth and milestones follow" value={a > 104 ? `${mo(a)}, real age` : c < 0 ? 'not yet term' : mo(c)} tone="hsl(212 75% 52%)" /></div>
      <Verdict tone="info" title={`${a} - (40 - ${b}) = ${c} weeks`}>{c < 0 ? 'Before the due date nothing is late. Count from there.' : a > 104 ? 'Past the second birthday the correction usually stops; some clinics plot growth this way to 3 years.' : <>Three of four children by {now ? `${now.m} months: ${now.l}` : 'now: milestones start at 2 months'}. {next ? `Next, by ${next.m} months: ${next.l}.` : ''} {wrong && wrong.m !== now?.m ? `With the wrong clock you would expect “${wrong.l}” and call this child late.` : ''}</>}</Verdict>
      {pts.length > 0 ? (
        <div className="mt-4 space-y-2">
          <div className="grid gap-2 sm:grid-cols-2"><Segmented value={m} options={[{ v: 'weight', l: 'Weight' }, { v: 'height', l: 'Length' }]} onChange={setM} label="Growth" /><Segmented value={sex} options={[{ v: 'girl', l: 'Girl' }, { v: 'boy', l: 'Boy' }]} onChange={setSex} label="Chart" /></div>
          <GrowthChart measure={m} sex={sex} from={0} to={Math.max(1, Math.min(2.5, raw[raw.length - 1][0] + 0.15))} pts={pts} extra={[{ name: 'uncorrected', pts: raw, hue: 38 }]} title={`Growth of a child born at ${b} weeks, plotted at corrected and at real age`} />
          <Key items={[{ label: 'plotted at corrected age: right', hue: 246 }, { label: 'same points at the real age: looks like failure to thrive', hue: 38 }]} />
          <p className="text-xs text-muted-foreground">Before about 50 weeks after the last period, use the 2025 Fenton preterm chart instead.</p>
        </div>
      ) : <p className="mt-3 text-sm text-muted-foreground">Until the due date, growth goes on the Fenton preterm chart (third generation, 2025). The WHO chart opens here at corrected age zero.</p>}
    </Frame>
  );
}

/* ───────────── 3b. odds ───────────── */
const OK_KEYS = Object.keys(ODDS) as OddsKey[];
function OddsPlot({ k, week, hide }: { k: OddsKey; week: number; hide?: boolean }) {
  const o = ODDS[k]; const top = k === 'alive' ? 100 : o.top; const row = oddsAt(k, week);
  return (
    <Plot h={210} x={[21.5, 41.5]} y={[0, top]} xLabel="Weeks at birth" yLabel="Of 100 children" xTicks={[22, 25, 28, 31, 34, 37, 40]} yTicks={k === 'alive' ? [0, 25, 50, 75, 100] : k === 'school' ? [0, 10, 20, 30] : k === 'cp' ? [0, 5, 10, 15] : [0, 2, 4, 6, 8]} title={`${o.l} by weeks at birth`}>
      {(sx, sy) => <g>{!hide && o.rows.map((r) => <g key={r.lo}><rect x={sx(r.lo - 0.44)} y={sy(r.v)} width={sx(r.hi + 0.44) - sx(r.lo - 0.44)} height={Math.max(1, sy(0) - sy(r.v))} fill={`hsl(${o.hue} 65% 50%)`} fillOpacity={row === r ? 0.95 : 0.35} />{(row === r || r.hi > r.lo) && <text x={sx((r.lo + r.hi) / 2)} y={sy(r.v) - 4} textAnchor="middle" fontSize={10.5} fontWeight={row === r ? 700 : 400} fill="currentColor">{r.v}</text>}</g>)}{row && !hide && row.hi > row.lo ? <path d={`M${sx(week)},${sy(0) - 1}V${sy(row.v) + 1}`} stroke="hsl(var(--background))" strokeWidth={2} strokeDasharray="3 3" /> : !row && <path d={`M${sx(week)},${sy(0)}V${sy(top)}`} stroke="currentColor" strokeDasharray="3 3" strokeOpacity={0.6} />}</g>}
    </Plot>
  );
}
function PretermOdds() {
  const [mode, setMode] = useState<'look' | 'guess'>('look'); const [k, setK] = useState<OddsKey>('school'); const [w, setW] = useState(26);
  const [seed, setSeed] = useState(1); const [g, setG] = useState(20); const [open, setOpen] = useState(false); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  const quiz = useMemo(() => oddsQuiz(seed), [seed]); const row = oddsAt(k, w); const o = ODDS[k]; const Q = ODDS[quiz.k]; const near = Math.abs(g - quiz.v) <= Math.max(3, quiz.v * 0.15);
  return (
    <Frame id="preterm-odds" title="What each week changes" sub="Published rates, as people out of 100. Each outcome comes from another study and country, so read down a chart, not across." src={['tr-bell', 'tr-mackay', 'tr-himpens', 'tr-asd']}>
      <Segmented value={mode} options={[{ v: 'look', l: 'Explore' }, { v: 'guess', l: 'Guess first' }]} onChange={setMode} />
      {mode === 'look' ? (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-1.5">{OK_KEYS.map((x) => <Chip key={x} on={k === x} onClick={() => setK(x)}>{ODDS[x].l}</Chip>)}</div>
          <Slider label="Born at" value={w} min={22} max={41} onChange={setW} unit=" weeks" />
          {row ? <Crowd title={`${row.v} of 100 children born at ${w} weeks ${o.long}`} groups={[{ count: row.v, label: `${o.long}: ${row.v}%`, hue: o.hue }]} /> : <Verdict tone="info" title={`No figure for ${w} weeks in this source`}>{k === 'alive' ? 'The study covered 22 to 28 weeks. Survival goes on rising after that.' : 'The study starts at 24 weeks.'}</Verdict>}
          <OddsPlot k={k} week={w} />
          <Verdict tone="info" title={k === 'school' ? 'A slope, not a cliff' : k === 'alive' ? 'The steepest weeks of all' : k === 'cp' ? 'The drop is sharp after 31 weeks' : 'Small numbers, clear order'}>{k === 'school' ? 'Even 37 weeks carries more than 40. Far more babies are born at 37 to 39 weeks, so together they make up more of the children who need help than the very preterm do.' : k === 'alive' ? 'From 22 to 24 weeks survival rises from 11 to 70 of 100. Of survivors born at 22 to 26 weeks, 49 of 100 had no or mild impairment at 2 years, 29 moderate, 21 severe.' : k === 'cp' ? 'So look for it early in every child born before 32 weeks: movements, HINE and MRI before 5 months of corrected age.' : 'Screen everyone at 18 and 24 months of corrected age. Ninety-four of 100 children born at 22 to 27 weeks do not have autism.'} Source: {o.from}.</Verdict>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm"><strong>Of 100 children born at {quiz.week} weeks, how many {Q.long}?</strong> <span className="text-muted-foreground">({Q.from})</span></p>
          <Slider label="Your guess" value={g} min={0} max={100} onChange={(v) => { if (!open) setG(v); }} unit=" of 100" />
          <div className="flex flex-wrap items-center gap-2"><Button disabled={open} onClick={() => { setOpen(true); setN((v) => v + 1); if (near) setOk((v) => v + 1); }}>Show</Button>{open && <Next onClick={() => { setSeed((s) => s + 1); setOpen(false); }}>Next question</Next>}<span className="ml-auto text-xs text-muted-foreground" aria-live="polite">{ok} of {n} close</span></div>
          <Crowd title={open ? `Answer: ${quiz.v} of 100` : `Your guess: ${g} of 100`} groups={[{ count: open ? quiz.v : g, label: open ? `answer: ${quiz.v}` : `your guess: ${g}`, hue: open ? Q.hue : 246 }]} />
          {open && <><Verdict tone={near ? 'ok' : 'warn'} title={`${quiz.v} of 100. You said ${g}.`}>{near ? 'Close enough to counsel a parent.' : g > quiz.v ? 'Most people guess too high. Parents hear that number and carry it for years, so give the real one.' : 'Higher than you thought. That is why the checks have dates.'}</Verdict><OddsPlot k={quiz.k} week={quiz.week} /></>}
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3c. from intensive care to school ───────────── */
const age = (m: number) => (m < 24 ? `${m} months` : `${Math.floor(m / 12)} years${m % 12 ? ` ${m % 12} months` : ''}`);
function NicuToSchool() {
  const [seed, setSeed] = useState(3); const { c, checks, gaps, done } = useMemo(() => makePreemie(seed), [seed]); const [sel, setSel] = useState<string[]>([]); const [open, setOpen] = useState(false); const [n, setN] = useState(0); const [ok, setOk] = useState(0); const [kg, setKg] = useState(4);
  const right = gaps.length === sel.length && gaps.every((g) => sel.includes(g)); const names = (ids: string[]) => checks.filter((x) => ids.includes(x.id)).map((x) => x.l.toLowerCase());
  const extra = sel.filter((s) => !gaps.includes(s)); const missed = gaps.filter((g) => !sel.includes(g)); const count = checksFor(c).length;
  return (
    <Frame id="nicu-to-school" title="From intensive care to first grade" sub="Generated children with holes in the chart. Tap every check that is due today and not done." src={['tr-afp14', 'tr-afp25', 'tr-rop', 'tr-jcih', 'tr-rsv26', 'tr-bpkid']}>
      <div className="rounded-xl border p-3 text-sm"><strong>{c.name}, {age(c.age)} old, seen in {MONTHS[c.month]}.</strong> Born at {c.weeks} weeks, {c.grams.toLocaleString('en-US')} g, {c.stay} days in intensive care{c.ecmo ? ', on ECMO' : ''}. Now {c.kg} kg.{c.age <= 12 ? ` ${c.milk === 'breast' ? 'Breast milk, no formula.' : 'Iron-fortified formula.'}` : ''}{c.age < 8 ? ` Mother ${c.vaccinated ? 'had the RSV vaccine in time' : 'had no RSV vaccine'}.` : ''}<div className="mt-1.5"><span className="font-medium">In the chart as done: </span>{names(done).join('; ') || 'nothing from this list'}.</div></div>
      <div className="my-3 flex flex-wrap gap-1.5">{checks.map((x) => <Chip key={x.id} on={sel.includes(x.id)} disabled={open} tone={open ? (gaps.includes(x.id) ? 'right' : sel.includes(x.id) ? 'wrong' : undefined) : undefined} onClick={() => setSel((o) => (o.includes(x.id) ? o.filter((y) => y !== x.id) : [...o, x.id]))}>{x.l}</Chip>)}</div>
      <div className="mb-3 flex flex-wrap items-center gap-2"><Button disabled={open} onClick={() => { setOpen(true); setN((v) => v + 1); if (right) setOk((v) => v + 1); }}>{sel.length ? 'Check' : 'Check: nothing is missing'}</Button>{open && <Next onClick={() => { setSeed((s) => s + 1); setSel([]); setOpen(false); }}>Next child</Next>}<span className="ml-auto text-xs text-muted-foreground" aria-live="polite">{ok} of {n} right</span></div>
      {open && <div className="space-y-3"><Verdict tone={right ? 'ok' : 'warn'} title={right ? 'Right' : 'Look again'}>{gaps.length === 0 ? 'Nothing is overdue today. ' : `Due today: ${names(gaps).join('; ')}. `}{missed.length > 0 ? `You left out: ${names(missed).join('; ')}. ` : ''}{extra.length > 0 ? `Done already or not due yet: ${names(extra).join('; ')}.` : ''}</Verdict><Timeline label={`Calendar of ${count} checks`} stops={checks.map((x) => ({ id: x.id, when: x.when, what: x.l, note: x.why, tone: gaps.includes(x.id) ? 'late' as const : done.includes(x.id) ? 'done' as const : 'plain' as const }))} /></div>}
      <div className="mt-4 rounded-xl border p-3"><div className="mb-2 text-sm font-medium">Doses by weight</div><Slider label="Weight today" value={kg} min={1.8} max={12} step={0.1} onChange={setKg} unit=" kg" /><div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3" aria-live="polite"><Stat label="Iron, breast milk, 2 mg/kg a day" value={`${ironDose(kg)} mg a day`} /><Stat label="Nirsevimab, first season" value={`${nirsevimab(kg, false)} mg once`} /><Stat label="Nirsevimab, second season" value={`${nirsevimab(kg, true)} mg once`} /></div><p className="mt-2 text-xs text-muted-foreground">Very low birth weight: iron 2 to 3 mg/kg a day, more if ferritin is under 35 mcg/L. First season: 50 mg under 5 kg, 100 mg from 5 kg. Second season only at 8 to 19 months with a reason, such as birth before 32 weeks.</p></div>
    </Frame>
  );
}

/* ───────────── 4a. motor curves ───────────── */
const LEVELS = GMFCS.map((l) => ({ v: l as string, l: `Level ${l}` }));
function CurvePlot({ dot, lit, h = 270 }: { dot?: [number, number]; lit?: Level; h?: number }) {
  return (
    <Plot h={h} x={[0, 13.6]} y={[0, 100]} xLabel="Age, years" yLabel="Motor score (GMFM-66)" xTicks={[0, 2, 4, 6, 8, 10, 12]} yTicks={[0, 20, 40, 60, 80, 100]} title="Average motor curves for the five GMFCS levels">
      {(sx, sy) => (
        <g>
          {MARKS.map((m) => <g key={m.v}><line x1={sx(0)} x2={sx(12)} y1={sy(m.v)} y2={sy(m.v)} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="2 4" /><text x={sx(11.9)} y={m.v === 16 ? sy(m.v) + 11 : sy(m.v) - 3} textAnchor="end" fontSize={10.5} fill="currentColor" fillOpacity={0.85}>{m.l}</text></g>)}
          {CURVES.map((c, i) => { const on = lit === undefined || lit === i; return <g key={i} opacity={on ? 1 : 0.3}>{lit === i && <rect x={sx(8)} width={sx(12) - sx(8)} y={sy(c.hi)} height={sy(c.lo) - sy(c.hi)} fill={`hsl(${c.hue} 70% 50% / .22)`} />}<path d={pathOf(Array.from({ length: 49 }, (_, j) => [j / 4, gmfm(i, j / 4)]), sx, sy)} fill="none" stroke={`hsl(${c.hue} 70% 45%)`} strokeWidth={lit === i ? 3.2 : 2} /><circle cx={sx(c.age90)} cy={sy(c.limit * 0.9)} r={3.4} fill="hsl(var(--background))" stroke={`hsl(${c.hue} 70% 45%)`} strokeWidth={2} /><text x={sx(12.2)} y={sy(gmfm(i, 12)) + 4} fontSize={11.5} fontWeight={700} fill="currentColor">{GMFCS[i]}</text></g>; })}
          {dot && <g><circle cx={sx(dot[0])} cy={sy(dot[1])} r={6} fill="hsl(var(--primary))" stroke="hsl(var(--background))" strokeWidth={2} /></g>}
        </g>
      )}
    </Plot>
  );
}
function MotorCurves() {
  const [mode, setMode] = useState<'child' | 'place'>('child'); const q = useQuiz<string>(1); const k = useMemo(() => makeWalker(q.seed), [q.seed]);
  const [a, setA] = useState(3); const [s, setS] = useState(50); const near = nearestLevel(a, s); const c = CURVES[near]; const K = CURVES[k.level]; const share = (l: Level, y: number) => Math.round((100 * gmfm(l, y)) / CURVES[l].limit);
  return (
    <Frame id="gmfcs-curves" title="Where the motor curve is heading" sub="Average curves redrawn from the published limits and ages (657 children, Ontario). Open circle: the age at 90% of the ceiling." src={['tr-rosen']}>
      <Segmented value={mode} options={[{ v: 'child', l: 'Name the level' }, { v: 'place', l: 'Place a child' }]} onChange={setMode} />
      {mode === 'child' ? (
        <div className="mt-3 space-y-3">
          <div className="rounded-xl border p-3 text-sm"><strong>{k.name}, {k.age} years,</strong> {k.text}.</div>
          <Guess q={q} options={LEVELS} right={GMFCS[k.level]} ask="Which GMFCS level?" />
          <CurvePlot dot={q.guess ? [k.age, k.score] : undefined} lit={q.guess ? k.level : undefined} />
          {q.guess && <><Verdict tone={q.guess === GMFCS[k.level] ? 'ok' : 'warn'} title={`Level ${GMFCS[k.level]}: ${K.does}`}>The motor score today is {k.score}; the average for level {GMFCS[k.level]} at this age is {Math.round(gmfm(k.level, k.age))}. The average child at this level has reached {share(k.level, k.age)}% of a ceiling of {K.limit}. Half of the children end between {K.lo} and {K.hi} (shaded). The level comes from how the child moves in daily life, not from the score.</Verdict><Next onClick={q.next}>Next child</Next></>}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2"><Slider label="Age" value={a} min={1} max={12} step={0.5} onChange={setA} unit=" years" /><Slider label="Motor score" value={s} min={0} max={100} onChange={setS} /></div>
          <CurvePlot dot={[a, s]} lit={near} />
          <Verdict tone="info" title={`Nearest average curve: level ${GMFCS[near]}`}>{a >= c.age90 ? `At ${a} years the average child on this curve has passed 90% of the ceiling. Large jumps in the score are unlikely, but strength, speed, pain, aids and independence can still change.` : `The average child on this curve reaches 90% of the ceiling at ${c.age90} years: about ${(c.age90 - a).toFixed(1)} years of fast learning are left. Use them.`} {s >= 81 ? 'A score of 81 gives an even chance of stairs with alternating feet and no rail.' : s >= 56 ? 'A score of 56 gives an even chance of walking 10 steps alone.' : s >= 32 ? 'A score of 32 gives an even chance of sitting on the floor without hands; walking alone has an even chance at 56.' : s >= 16 ? 'A score of 16 gives an even chance of lifting the head well when pulled to sit.' : 'Under 16, head control is the first goal.'}</Verdict>
          <p className="text-xs text-muted-foreground">Confirm the level by watching the child move. A child far under the curve of the known level needs a look for pain, seizures, hips or a wrong diagnosis.</p>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 4b. hips ───────────── */
const R0 = 23, EDGE = 92;
const headAt = (mp: number): [number, number] => [EDGE - R0 + (2 * R0 * mp) / 100, 141 - mp * 0.1];
/** Half a pelvis, drawn for the side that lies to the right of the picture; mirrored for the other. */
function HalfPelvis({ mp }: { mp: number }) {
  const [x, y] = headAt(mp); const steep = Math.min(12, mp * 0.2); const bone = { fill: 'hsl(210 12% 74% / .72)', stroke: 'hsl(210 15% 92%)', strokeWidth: 1.1 };
  return (
    <g>
      <path d={`M44,${120 + steep * 0.3}Q72,${100 - steep * 0.5} ${EDGE},${109 - steep}L${EDGE - 1.6},${103 - steep}Q84,${92 - steep} 98,72Q112,60 114,50Q112,30 88,24Q54,18 33,42Q24,62 27,92L30,118Z`} {...bone} />
      <path d="M44,124Q28,130 4,146V176Q14,186 26,190Q40,204 56,196Q68,184 60,164Q54,146 54,130Z" {...bone} />
      <ellipse cx={36} cy={163} rx={13} ry={15} fill="hsl(215 25% 9%)" stroke="hsl(210 15% 88%)" strokeWidth={0.8} />
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        <path d="M9,-13L36,6Q46,-2 52,8Q56,22 50,36L46,112H22L24,50Q22,34 4,19Z" {...bone} />
        <circle r={R0} fill="hsl(210 14% 80%)" stroke="hsl(210 15% 96%)" strokeWidth={1.3} />
      </g>
    </g>
  );
}
function Film({ k }: { k: HipKid }) {
  const right = k.side === 'right' ? k.mp : k.other, left = k.side === 'left' ? k.mp : k.other;
  return (
    <g>
      <rect x={0} y={0} width={360} height={250} fill="hsl(215 25% 9%)" />
      <path d="M156,22H204L196,88Q180,108 164,88Z" fill="hsl(210 12% 64% / .6)" stroke="hsl(210 15% 86%)" strokeWidth={0.8} />{[40, 56, 72].map((y) => <g key={y} fill="hsl(215 25% 12%)"><circle cx={170} cy={y} r={2.2} /><circle cx={190} cy={y} r={2.2} /></g>)}
      <g transform="translate(180 0) scale(-1 1)"><HalfPelvis mp={right} /></g><g transform="translate(180 0)"><HalfPelvis mp={left} /></g>
      <text x={8} y={18} fontSize={13} fontWeight={700} fill="hsl(0 0% 96%)">R</text><text x={352} y={18} textAnchor="end" fontSize={13} fontWeight={700} fill="hsl(0 0% 96%)">L</text>
    </g>
  );
}
type Lines = { inner: number; edge: number; outer: number };
const startLines = (seed: number): Lines => { const o = [[-7, 9, 6], [5, -8, 9], [-6, 7, -8]][seed % 3]; const k = makeHip(seed); const [x] = headAt(k.mp); return { inner: Math.round(x - R0 + o[0]), edge: EDGE + o[1], outer: Math.round(x + R0 + o[2]) }; };
function HipWatch() {
  const q = useQuiz<HipAct>(1); const k = useMemo(() => makeHip(q.seed), [q.seed]); const [ln, setLn] = useState<Lines>(() => startLines(1)); const [read, setRead] = useState(false);
  const s = k.side === 'left' ? 1 : -1; const X = (d: number) => 180 + s * d; const mine = Math.round(migration(ln.inner, ln.edge, ln.outer)); const plan = hipPlan(k.level, k.age, k.mp, k.change, k.abd, k.pain); const [hx] = headAt(k.mp); const truth: Lines = { inner: hx - R0, edge: EDGE, outer: hx + R0 }; const off = Math.abs(mine - k.mp);
  const next = () => { q.next(); setLn(startLines(q.seed + 1)); setRead(false); };
  const line = (d: number, hue: number, id: string, dash?: string) => <line key={id} x1={X(d)} x2={X(d)} y1={96} y2={172} stroke={`hsl(${hue} 95% 62%)`} strokeWidth={0.9} strokeDasharray={dash} />;
  const cx = X(EDGE - 2) - 48; const pre = k.course.length > 1 ? k.course[k.course.length - 2] : null;
  return (
    <Frame id="hip-watch" title="Measure the hip, then set the date" sub="Endless generated pelvis films (clean drawings, not patients). Put the lines on the bone, read the migration percentage, decide." src={['tr-hipcnh', 'tr-hipaac', 'tr-soo', 'tr-hiprev']}>
      <div className="mb-3 rounded-xl border p-3 text-sm"><strong>{k.name}, {k.age} years, GMFCS level {GMFCS[k.level]}.</strong> {k.change === null ? 'First film.' : `Same hip a year ago: ${pre?.[1] ?? k.mp - k.change}%.`} The {k.side} hip opens {k.abd} degrees. {k.pain ? 'Cries when the leg is moved.' : 'No pain.'}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <svg viewBox="0 0 360 250" className="h-auto w-full rounded-lg" role="img" aria-label={`Pelvis film, measure the ${k.side} hip`}><Film k={k} /><rect x={cx} y={94} width={100} height={80} fill="none" stroke="hsl(45 95% 60%)" strokeWidth={1.6} strokeDasharray="5 3" /></svg>
        <div>
          <svg viewBox={`${cx} 94 100 80`} className="h-auto w-full rounded-lg" role="img" aria-label={`Enlarged ${k.side} hip with your three lines; migration ${mine} percent`}>
            <Film k={k} />
            {read && [line(truth.inner, 150, 'ti', '1.5 1.5'), line(truth.edge, 150, 'te', '1.5 1.5'), line(truth.outer, 150, 'to', '1.5 1.5')]}
            {line(ln.inner, 45, 'inner')}{line(ln.outer, 45, 'outer')}{line(ln.edge, 195, 'edge')}
            <rect x={Math.min(X(ln.edge), X(ln.outer))} y={167} width={Math.max(0, ln.outer - ln.edge)} height={3} fill="hsl(350 90% 60%)" /><rect x={Math.min(X(ln.inner), X(ln.outer))} y={171} width={Math.max(0, ln.outer - ln.inner)} height={2} fill="hsl(45 95% 60%)" />
          </svg>
          <p className="mt-1 text-xs text-muted-foreground">Blue: Perkins line, on the outer edge of the socket roof. Yellow: both edges of the head.{read ? ' Green dashes: the true edges.' : ''}</p>
        </div>
      </div>
      <div className="my-3 grid gap-2 sm:grid-cols-3">
        <Slider label="Socket edge (blue)" value={ln.edge} min={70} max={112} onChange={(edge) => { if (!read) setLn((o) => ({ ...o, edge })); }} hint="Higher: farther from the midline" />
        <Slider label="Inner edge of the head" value={ln.inner} min={52} max={108} onChange={(inner) => { if (!read) setLn((o) => ({ ...o, inner, outer: Math.max(o.outer, inner + 10) })); }} />
        <Slider label="Outer edge of the head" value={ln.outer} min={78} max={136} onChange={(outer) => { if (!read) setLn((o) => ({ ...o, outer, inner: Math.min(o.inner, outer - 10) })); }} />
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2" aria-live="polite"><Stat label="Your reading" value={`${mine}%`} tone={mine > 30 ? RED : undefined} /><Stat label="Hips that move out at this level" value={`${HIP_RISK[k.level]} of 100`} /></div>
      <p className="mb-2 text-xs text-muted-foreground">Migration = {Math.max(0, ln.outer - ln.edge)} outside ÷ {ln.outer - ln.inner} full width × 100 = {mine}%.</p>
      {!read ? <Button onClick={() => setRead(true)}>Check my lines</Button> : <Verdict tone={off <= 4 ? 'ok' : 'warn'} title={`True value ${k.mp}%. Your reading is ${off === 0 ? 'exact' : `${off} ${off === 1 ? 'point' : 'points'} off`}.`}>{off <= 4 ? 'Good. A turned pelvis alone can move the number by a few points, so compare films taken in the same position.' : 'Look at the green dashes. The usual slip is to set the socket line on the bump of the pelvis, not on the outer edge of the roof.'}</Verdict>}
      {read && <div className="mt-3 space-y-3">
        <Guess q={q} options={HIP_ACTS} right={plan.act} ask="What now?" />
        {q.guess && <><Verdict tone={plan.act === 'refer' ? 'stop' : 'info'} title={HIP_ACTS.find((x) => x.v === plan.act)?.l ?? ''}>{plan.why}{plan.act === 'refer' ? ' One trigger is enough. Over 40% most programs operate.' : ' Refer earlier with pain, abduction under 30 degrees, or a rise of more than 10 points in 12 months.'}</Verdict>
          <Trend h={170} x={[0, 14]} y={[0, 70]} xTicks={[0, 2, 4, 6, 8, 10, 12, 14]} yTicks={[0, 10, 20, 30, 40, 50, 60, 70]} xLabel="Age, years" yLabel="Migration, %" title={`Migration of the ${k.side} hip by age`} band={{ lo: 0, hi: 30, label: 'under 30%' }} series={[{ name: 'hip', pts: k.course, hue: k.mp > 30 ? 350 : 212, dots: true }]} />
          <Next onClick={next}>Next film</Next></>}
      </div>}
    </Frame>
  );
}

/* ───────────── 4c. tone ───────────── */
const ARM = ['armF', 'antecubital', 'forearmF', 'wrist', 'palm'], LEG = ['thighF', 'knee', 'shin', 'ankle', 'foot'];
const marksOf = (p: Pattern): Record<string, number> => { const arm = p === 'di' ? 0.12 : p === 'quad' ? 1 : 0.95, leg = p === 'hemi' ? 0.7 : 1; return Object.fromEntries([...ARM.map((r) => [r, arm] as const), ...LEG.map((r) => [r, leg] as const), ...(p === 'quad' ? [['chest', 0.4], ['abdomen', 0.4], ['neck', 0.4]] as const : [])]); };
function ToneBody({ p, side }: { p: Pattern; side: 'right' | 'left' }) {
  const m = marksOf(p); const title = 'Front view: the darker the area, the stiffer';
  if (p !== 'hemi') return <div className="mx-auto w-full max-w-[170px]"><BodyMap age="child" views={['front']} marks={m} hue="violet" title={title} /></div>;
  return <div className="relative mx-auto w-full max-w-[170px]"><BodyMap age="child" views={['front']} title={title} /><div className="absolute inset-0" style={{ clipPath: side === 'right' ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)' }} aria-hidden><BodyMap age="child" views={['front']} marks={m} hue="violet" title={title} /></div></div>;
}
const NAME: Record<Pattern, string> = { hemi: 'One side, arm usually more than leg. About 38 of 100. Most walk. Look for seizures and for a stroke before birth.', di: 'Legs more than arms. About 37 of 100. Typical after a very early birth, with white matter injury.', quad: 'All four limbs and the trunk. About 24 of 100. Swallowing, lungs, hips and epilepsy need the most care.' };
function ToneMap() {
  const [seed, setSeed] = useState(1); const k = useMemo(() => makeTone(seed), [seed]); const [p, setP] = useState<Pattern | null>(null); const [t, setT] = useState<ToneTool | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  const [kg, setKg] = useState(20); const [limb, setLimb] = useState<'arm' | 'leg'>('leg'); const d = botox(kg, limb); const W = (u: number) => 8 + (Math.min(400, u) / 400) * 344;
  return (
    <Frame id="tone-map" title="Name the pattern, then treat the problem" sub="Generated children with spastic cerebral palsy. Tone is treated when it hurts or gets in the way, not because it is there." src={['tr-novak17', 'tr-novak20', 'tr-botox', 'tr-aapcp']}>
      <div className="grid items-center gap-3 sm:grid-cols-[190px_1fr]">
        <div><ToneBody p={k.p} side={k.side} /><p className="text-center text-xs text-muted-foreground">Darker: stiffer. Front view, the child’s right is on your left.</p></div>
        <div className="space-y-3">
          <div className="rounded-xl border p-3 text-sm"><strong>{k.name}, {k.age} years,</strong> {k.t}</div>
          <div><div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="font-medium">1. Which pattern?</span><span className="text-xs text-muted-foreground" aria-live="polite">{ok} of {n} right</span></div><div className="flex flex-wrap gap-1.5">{PATTERNS.map((o) => <Chip key={o.v} on={p === o.v} disabled={!!p} tone={p ? (o.v === k.p ? 'right' : o.v === p ? 'wrong' : undefined) : undefined} onClick={() => { setP(o.v); setN((v) => v + 1); if (o.v === k.p) setOk((v) => v + 1); }}>{o.l}</Chip>)}</div>{p && <p className="mt-1.5 text-sm text-muted-foreground" aria-live="polite">{NAME[k.p]}</p>}</div>
          {p && <div><div className="mb-1.5 text-sm font-medium">2. Which tool fits this problem best?</div><div className="flex flex-wrap gap-1.5">{TONE_TOOLS.map((o) => <Chip key={o.v} on={t === o.v} disabled={!!t} tone={t ? (o.v === k.tool ? 'right' : o.v === t ? 'wrong' : undefined) : undefined} onClick={() => { setT(o.v); setN((v) => v + 1); if (o.v === k.tool) setOk((v) => v + 1); }}>{o.l}</Chip>)}</div></div>}
        </div>
      </div>
      {t && <div className="mt-3 space-y-3"><Verdict tone={t === k.tool ? 'ok' : 'warn'} title={TONE_TOOLS.find((x) => x.v === k.tool)?.l ?? ''}>{k.why}</Verdict><Next onClick={() => { setSeed((v) => v + 1); setP(null); setT(null); }}>Next child</Next></div>}
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 text-sm font-medium">OnabotulinumtoxinA: label range from 2 years</div>
        <div className="grid gap-3 sm:grid-cols-2"><Slider label="Weight" value={kg} min={10} max={70} onChange={setKg} unit=" kg" /><Segmented value={limb} options={[{ v: 'leg', l: 'One leg' }, { v: 'arm', l: 'One arm' }]} onChange={setLimb} /></div>
        <svg viewBox="0 0 360 66" className="mt-3 h-auto w-full" role="img" aria-label={`${d.lo} to ${d.hi} units for one ${limb}; at most ${d.total} units in 3 months`}>
          <rect x={W(0)} y={24} width={W(400) - W(0)} height={12} rx={3} fill="hsl(var(--muted))" /><rect x={W(d.lo)} y={24} width={Math.max(3, W(d.hi) - W(d.lo))} height={12} fill="hsl(170 65% 40%)" /><line x1={W(d.cap)} x2={W(d.cap)} y1={18} y2={42} stroke={RED} strokeWidth={2} /><path d={`M${W(d.total)},38l-5,9h10z`} fill="currentColor" />
          <g fontSize={10.5} fill="currentColor"><text x={W(d.cap)} y={13} textAnchor="middle">cap {d.cap}</text><text x={Math.min(290, Math.max(60, W(d.total)))} y={60} textAnchor="middle">3-month total {d.total}</text></g>
        </svg>
        <div className="grid grid-cols-2 gap-2" aria-live="polite"><Stat label={`One ${limb}, ${limb === 'leg' ? '4 to 8' : '3 to 6'} units/kg`} value={d.lo === d.hi ? `${d.hi} units` : `${d.lo} to ${d.hi} units`} /><Stat label="All sites in 3 months, at most" value={`${d.total} units`} /></div>
        <p className="mt-2 text-xs text-muted-foreground">{d.capped ? 'The cap applies: the weight-based top would be higher. ' : ''}Total: the lower of 10 units/kg and 340 units. Units are not the same between brands. Weak voice, swallowing or breathing in the days to weeks after: emergency department.</p>
      </div>
    </Frame>
  );
}

export const TOOLS_TR: Record<string, () => ReactElement> = {
  'school-week': () => <SchoolWeek />,
  'plan-picker': () => <PlanPicker />,
  'absence-meter': () => <AbsenceMeter />,
  'ready-ladder': () => <ReadyLadder />,
  'gap-risk': () => <GapRisk />,
  'who-decides': () => <WhoDecides />,
  'corrected-age': () => <CorrectedAge />,
  'preterm-odds': () => <PretermOdds />,
  'nicu-to-school': () => <NicuToSchool />,
  'hip-watch': () => <HipWatch />,
  'gmfcs-curves': () => <MotorCurves />,
  'tone-map': () => <ToneMap />,
};
