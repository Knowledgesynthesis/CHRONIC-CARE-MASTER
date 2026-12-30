/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Cigarette, Footprints, Minus, Pause, Phone, Pill, Plane, Play, Plus, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Trend, Key } from '@/components/care/Trend';
import { Timeline } from '@/components/care/Timeline';
import { Crowd } from '@/components/care/Crowd';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  AFTER, FEV, LANES, MEDS, OXPTS, RATES, TASKS, at8000, atFeet, clamp, craving, eventsBy, fevAt, gumMg, inBand, ltot, ltotPt, nicotine, nnt, oxCourse, packYears, patchAt, rateOn, rehab, romeHits, romePt, romeSize, round, satOf, screen, shots, smoker, survAt, trigs,
  type Act, type After, type Did, type LtotAns, type LtotPt, type Med, type OxMove, type Place, type Pneu, type Screen, type ShotIn, type Size, type Spell,
} from '@/lib/clinical/cb';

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
const PlayBar = ({ c, label = 'Run', onReset }: { c: ReturnType<typeof useClock>; label?: string; onReset?: () => void }) => (
  <div className="flex flex-wrap gap-2">
    <Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {label}</>}</Button>
    <Button variant="outline" onClick={onReset ?? c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
  </div>
);
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ───────────── 1a. the oxygen knob ───────────── */
const deathGroup = (sat: number) => (sat < 87.5 ? { l: 'under 88%', r: 'low oxygen: heart and brain at risk', c: RED } : sat <= 92.5 ? { l: '88 to 92%', r: 'lowest death rate', c: GREEN } : sat <= 96.5 ? { l: '93 to 96%', r: 'odds of death 2.0 times', c: AMBER } : { l: '97 to 100%', r: 'odds of death 3.0 times', c: RED });
function OxygenKnob() {
  const [who, setWho] = useState(0); const p = OXPTS[who]; const [moves, setMoves] = useState<OxMove[]>([{ t: 0, fi: 21, niv: false }]);
  const c = useClock({ rate: 2, max: 60 }); const t = Math.floor(c.t); const last = moves[moves.length - 1];
  const run = useMemo(() => oxCourse(p, moves, t), [p, moves, t]); const now = run[run.length - 1]; const g = deathGroup(now.sat);
  const move = (m: Partial<OxMove>) => setMoves((xs) => { const l = xs[xs.length - 1]; const n = { ...l, ...m, t }; return l.t === t ? [...xs.slice(0, -1), n] : [...xs, n]; });
  const restart = (i: number) => { setWho(i); setMoves([{ t: 0, fi: 21, niv: false }]); c.reset(); };
  const band = inBand(run); const acid = now.ph < 7.35; const ang = -130 + ((last.fi - 21) / 59) * 260;
  return (
    <Frame id="o-two-target" title="One hour with the oxygen knob" sub="Turn the oxygen, let the minutes run and watch three numbers answer. A teaching model: the size of the carbon dioxide rise follows the Austin trial, the death odds follow 1,027 hospital patients." src={['cb-austin', 'cb-echev', 'cb-bts-niv', 'cb-oxim']}>
      <Presets label="Patient:" items={OXPTS.map((x, i) => ({ l: x.name, v: i }))} onPick={restart} />
      <p className="mb-3 text-sm text-muted-foreground">{p.who}</p>
      <div className="grid items-center gap-3 sm:grid-cols-[200px,1fr]">
        <svg viewBox="0 0 200 150" className="mx-auto h-auto w-full max-w-[220px]" role="img" aria-label={`Oxygen knob at ${last.fi} percent`}>
          <title>{`Oxygen knob at ${last.fi} percent`}</title>
          {[21, 28, 35, 45, 60, 80].map((v) => { const a = ((-130 + ((v - 21) / 59) * 260 - 90) * Math.PI) / 180; return <g key={v}><line x1={100 + 52 * Math.cos(a)} y1={78 + 52 * Math.sin(a)} x2={100 + 58 * Math.cos(a)} y2={78 + 58 * Math.sin(a)} stroke="currentColor" strokeOpacity={0.6} /><text x={100 + 68 * Math.cos(a)} y={81 + 66 * Math.sin(a)} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{v}</text></g>; })}
          <circle cx={100} cy={78} r={46} fill={g.c} fillOpacity={0.16} stroke={g.c} strokeWidth={3} />
          <g transform={`rotate(${ang.toFixed(1)} 100 78)`}><rect x={97} y={36} width={6} height={22} rx={3} fill="hsl(var(--primary))" /></g>
          <text x={100} y={82} textAnchor="middle" fontSize={20} fontWeight={700} className="fill-current">{last.fi}%</text><text x={100} y={96} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">oxygen in</text>
        </svg>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Finger probe" value={`${now.probe}%`} tone={deathGroup(now.probe).c} />
          <Stat label="PaCO2, mmHg" value={Math.round(now.co2)} tone={now.co2 > p.co2 + 8 ? RED : undefined} />
          <Stat label="pH" value={now.ph.toFixed(2)} tone={acid ? RED : GREEN} />
          <Stat label="Minute" value={now.t} />
        </div>
      </div>
      <div className="mt-2 space-y-2">
        <Slider label="Inspired oxygen" value={last.fi} min={21} max={80} unit="%" onChange={(fi) => move({ fi })} hint="24% and 28% are Venturi masks; 80% is a mask with a bag at 15 L/min" />
        <div className="flex flex-wrap gap-1.5">{[['Air', 21], ['24% Venturi', 24], ['28% Venturi', 28], ['35% Venturi', 35], ['Mask with bag', 80]].map(([l, v]) => <Chip key={String(l)} on={last.fi === v} onClick={() => move({ fi: Number(v) })}>{l}</Chip>)}</div>
        <Toggle label="Mask ventilation (NIV)" on={last.niv} onChange={(niv) => move({ niv })} hint="Washes out carbon dioxide while the lungs recover" />
      </div>
      <div className="mt-3"><Trend h={180} x={[0, 60]} y={[70, 100]} xLabel="Minutes" yLabel="Saturation in the artery, %" title="Saturation over the hour with the 88 to 92 band" band={{ lo: 88, hi: 92, label: '88 to 92%' }} now={t} series={[{ name: 'sat', pts: run.map((v) => [v.t, v.sat] as [number, number]), hue: 212 }]} />
        <Trend h={150} x={[0, 60]} y={[30, 110]} xLabel="Minutes" yLabel="PaCO2, mmHg" title="Carbon dioxide over the hour" now={t} series={[{ name: 'co2', pts: run.map((v) => [v.t, v.co2] as [number, number]), hue: 350 }]} /></div>
      <PlayBar c={c} label={t >= 60 ? 'Done' : 'Run the hour'} onReset={() => restart(who)} />
      <div className="mt-3 space-y-2">
        <Verdict tone={now.sat < 87.5 || now.sat > 96.5 ? 'stop' : now.sat > 92.5 ? 'warn' : 'ok'} title={`True saturation ${Math.round(now.sat)}%: the group ${g.l}`}>{g.r[0].toUpperCase() + g.r.slice(1)}. {now.sat < 87.5 ? 'Turn up in small steps: 24, then 28%.' : now.sat > 92.5 ? 'Turn down, do not switch off.' : 'Stay here, and take a blood gas within the hour.'}{p.over > 0 && ` Her probe reads ${p.over} points above the artery, so 88 to 92 on the probe is too low for her. Only the gas shows it.`}</Verdict>
        {acid && t >= 5 && <Verdict tone={last.niv ? 'info' : 'warn'} title={last.niv ? 'The mask is on: repeat the gas in 1 hour' : `pH ${now.ph.toFixed(2)}: controlled oxygen first, then mask ventilation if it stays under 7.35`}>{now.ph < 7.25 ? 'Under 7.25: the intensive care team should be at the bedside.' : 'High carbon dioxide with a pH of 7.35 or more would not need the mask.'}</Verdict>}
        {t >= 60 && <Verdict tone={band >= 70 ? 'ok' : 'info'} title={`${band}% of the hour in the band`}>{band >= 70 ? 'Good control. Write the target on the chart so the next team keeps it.' : 'Reset and try again: 24 to 35% is enough for all four patients.'}</Verdict>}
      </div>
    </Frame>
  );
}

/* ───────────── 1b. size the attack ───────────── */
function RomeSize() {
  const q = useQuiz<Size>(4); const p = useMemo(() => romePt(q.seed), [q.seed]); const right = romeSize(p); const hits = romeHits(p); const shown = !!q.guess;
  const rows: [string, string, number, number, string][] = [['Breathlessness', `${p.vas} of 10`, p.vas / 10, 0.5, '5'], ['Breathing rate', `${p.rr} a minute`, (p.rr - 10) / 26, 14 / 26, '24'], ['Pulse', `${p.hr} a minute`, (p.hr - 55) / 75, 40 / 75, '95'], ['Saturation', `${p.sat}% (down ${p.drop})`, (100 - p.sat) / 18, 8.5 / 18, 'under 92'], ['CRP', `${p.crp} mg/L`, Math.min(1, p.crp / 30), 1 / 3, '10']];
  return (
    <Frame id="rome-size" title="Mild, moderate or severe?" sub="New people without end. Size each attack by what you measure, not by what you gave." src={['cb-rome']}>
      <div className="mb-3 rounded-xl bg-muted/60 p-3 text-sm"><span className="font-semibold">{p.who}.</span> COPD, worse for {2 + (q.seed % 6)} days: {p.why}.</div>
      <svg viewBox="0 0 360 176" className="h-auto w-full" role="img" aria-label="Five measures against their cuts">
        <title>Five measures against their cuts</title>
        {rows.map(([n, v, x, cut, cl], i) => { const y = 14 + i * 33; const W = 344; const over = hits[i]; return (
          <g key={n}>
            <text x={8} y={y} fontSize={11} className="fill-current">{n}</text><text x={352} y={y} fontSize={11} textAnchor="end" fontWeight={700} className="fill-current">{v}</text>
            <rect x={8} y={y + 4} width={W} height={12} rx={6} fill="currentColor" fillOpacity={0.12} />
            <rect x={8} y={y + 4} width={Math.max(6, W * clamp(x, 0, 1))} height={12} rx={6} fill={shown ? (over ? 'hsl(24 85% 52%)' : 'hsl(190 45% 48%)') : 'hsl(212 40% 58%)'} />
            {shown && <g><line x1={8 + W * cut} x2={8 + W * cut} y1={y + 2} y2={y + 17} stroke="currentColor" strokeWidth={2} /><text x={12 + W * cut} y={y + 13.5} fontSize={10} fontWeight={700} className="fill-current">{over ? `past the cut, ${cl}` : `cut ${cl}`}</text></g>}
          </g>
        ); })}
      </svg>
      <div className="mb-3 rounded-xl border p-2.5 text-sm">{p.gas ? <>Blood gas on air: <b>pH {p.gas.ph.toFixed(2)}, PaCO2 {p.gas.co2}, PaO2 {p.gas.o2} mmHg</b></> : 'No blood gas taken.'}</div>
      <Guess q={q} right={right} ask="Your size?" options={[{ v: 'mild', l: 'Mild' }, { v: 'moderate', l: 'Moderate' }, { v: 'severe', l: 'Severe' }]} />
      {shown && <div className="mt-3 space-y-2">
        <Verdict tone={right === 'severe' ? 'stop' : right === 'moderate' ? 'warn' : 'ok'} title={`${right[0].toUpperCase()}${right.slice(1)}: ${hits.filter(Boolean).length} of 5 over the cut`}>
          {right === 'severe' ? 'PaCO2 over 45 with pH under 7.35 decides it, whatever the count. Hospital, controlled oxygen, and mask ventilation if it stays after an hour of treatment.' : right === 'moderate' ? `Three or more. Bronchodilator, prednisone 40 mg for 5 days, antibiotic if sputum is purulent.${p.gas ? ' The gas shows no acidosis, so not severe.' : p.sat < 90 ? ' With this saturation a blood gas is needed before you settle on moderate.' : ''}` : 'Fewer than three. More albuterol, a check of the inhaler, a call in 2 days. An antibiotic only if sputum has turned purulent and there is more of it.'}
        </Verdict>
      </div>}
      <div className="mt-3"><Next onClick={q.next} /></div>
    </Frame>
  );
}

/* ───────────── 1c. the year after ───────────── */
function AfterAttack() {
  const [place, setPlace] = useState<Place>('hospital'); const [done, setDone] = useState<string[]>(['inh']); const [pick, setPick] = useState('call');
  const c = useClock({ rate: 8, max: 365 }); const day = Math.floor(c.t); const tasks = TASKS.filter((k) => !k.only || k.only === place); const cur = tasks.find((k) => k.id === pick) ?? tasks[0];
  const curve = useMemo(() => { const out: [number, number][] = []; for (let d = 0; d <= 365; d += 5) { out.push([d, rateOn(place, d)]); } return out; }, [place]);
  const ev = eventsBy(place, day), calm = eventsBy(place, day, true); const late = tasks.filter((k) => !done.includes(k.id) && day > k.by);
  return (
    <Frame id="after-attack" title="The year after the attack" sub="Play the days. Tick off each job before it is late, and watch the heart risk fall." src={['cb-summit', 'cb-exacos', 'cb-bundle', 'cb-ers23', 'cb-ers17']}>
      <Segmented label="Where was the attack treated?" value={place} options={[{ v: 'home', l: 'At home or any place' }, { v: 'hospital', l: 'In hospital' }]} onChange={(v) => { setPlace(v); setPick('call'); }} />
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label="Day" value={day} /><Stat label="Heart events per 1,000 so far" value={round(ev, 0)} tone={RED} /><Stat label="Without an attack" value={round(calm, 0)} /></div>
      <Trend h={190} x={[0, 365]} y={[0, place === 'hospital' ? 30 : 12]} xLabel="Days since the attack" yLabel="Heart events per 100 people a year" title="Rate of heart events after an attack" now={day} xTicks={[0, 30, 90, 180, 270, 365]} series={[{ name: 'after', pts: curve, hue: 350 }, { name: 'base', pts: [[0, RATES[place].base], [365, RATES[place].base]], hue: 212, dash: true }]} />
      <Key items={[{ label: 'after an attack', hue: 350 }, { label: 'same people outside attacks', hue: 212, dash: true }]} />
      <div className="mt-3 flex flex-wrap items-end gap-3"><PlayBar c={c} label="Play the year" /><div className="min-w-[160px] flex-1"><Slider label="Day" value={day} min={0} max={365} onChange={(v) => { c.setRunning(false); c.setT(v); }} /></div></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Timeline label="Jobs after the attack" picked={cur.id} onPick={setPick} stops={tasks.map((k) => ({ id: k.id, when: k.when, what: k.what, tone: done.includes(k.id) ? 'done' : day > k.by ? 'late' : day >= k.by - 7 ? 'due' : 'plain' }))} />
        <div className="space-y-2">
          <div className="rounded-xl border p-3 text-sm"><div className="font-semibold">{cur.what}</div><p className="mt-1 text-muted-foreground">{cur.why}</p><Button className="mt-2" variant="soft" onClick={() => setDone((d) => (d.includes(cur.id) ? d.filter((x) => x !== cur.id) : [...d, cur.id]))}>{done.includes(cur.id) ? 'Mark as not done' : 'Mark as done'}</Button></div>
          <Verdict tone={late.length ? 'warn' : 'ok'} title={late.length ? `${late.length} overdue on day ${day}` : 'Nothing overdue'}>{late.length ? `Next: ${late[0].what.toLowerCase()}.` : day <= 30 ? 'The first month holds the highest heart risk. Ask about chest pain, swelling and palpitations at each contact.' : 'The risk is lower but still above the line. Keep heart drugs going.'}</Verdict>
          <p className="text-xs text-muted-foreground">Rates from SUMMIT: people with moderate COPD and heart disease or its risk factors. In others both lines lie lower.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2a. who gets oxygen ───────────── */
const LT0: LtotPt = { po2: 57, sat: 89, edema: false, hct: 47, pwave: false, weeks: 14 };
function OxygenCriteria() {
  const [p, setP] = useState<LtotPt>(LT0); const [mode, setMode] = useState<'try' | 'quiz'>('try'); const q = useQuiz<LtotAns>(3);
  const [trial, setTrial] = useState<'mrc' | 'nott' | 'redox' | 'lott'>('mrc');
  const x = mode === 'quiz' ? ltotPt(q.seed) : p; const r = ltot(x); const show = mode === 'try' || !!q.guess; const set = (m: Partial<LtotPt>) => setP((o) => ({ ...o, ...m }));
  const X = (v: number) => 20 + ((clamp(v, 44, 75) - 44) / 31) * 320;
  const yrs = [0, 1, 2, 3, 4, 5];
  return (
    <Frame id="oxygen-criteria" title="Long-term oxygen: yes, no or wait?" sub="Move the values, or guess for new patients. Values are at rest, awake, on air." src={['cb-ats-ox', 'cb-cw', 'cb-mrc', 'cb-nott', 'cb-redox', 'cb-lott']}>
      <Segmented value={mode} options={[{ v: 'try', l: 'Move the sliders' }, { v: 'quiz', l: 'New patients' }]} onChange={setMode} />
      <svg viewBox="0 0 360 84" className="mt-3 h-auto w-full" role="img" aria-label={`PaO2 ${x.po2} on the oxygen scale`}>
        <title>{`PaO2 ${x.po2} mmHg on the scale of who qualifies`}</title>
        <rect x={X(44)} y={34} width={X(55.5) - X(44)} height={16} fill={show ? GREEN : 'currentColor'} fillOpacity={show ? 0.75 : 0.2} /><rect x={X(55.5)} y={34} width={X(59.5) - X(55.5)} height={16} fill={show ? AMBER : 'currentColor'} fillOpacity={show ? 0.75 : 0.3} /><rect x={X(59.5)} y={34} width={X(75) - X(59.5)} height={16} fill="currentColor" fillOpacity={0.16} />
        {[45, 55, 60, 65, 70, 75].map((v) => <text key={v} x={X(v)} y={64} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{v}</text>)}
        <text x={180} y={79} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">PaO2, mmHg</text>
        {show && <g fontSize={10} className="fill-current"><text x={X(49.8)} y={46} textAnchor="middle" fontWeight={700}>qualifies</text><text x={X(67)} y={46} textAnchor="middle">no gain shown</text></g>}
        <path d={`M${X(x.po2)},32l-7,-12h14z`} fill="hsl(var(--primary))" /><text x={X(x.po2)} y={15} textAnchor="middle" fontSize={12} fontWeight={700} className="fill-current">{x.po2}</text>
      </svg>
      {mode === 'try' ? <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Slider label="PaO2" value={p.po2} min={44} max={75} unit=" mmHg" onChange={(po2) => set({ po2, sat: Math.round(satOf(po2)) })} hint="Moving it sets the saturation that fits" />
        <Slider label="Saturation" value={p.sat} min={78} max={97} unit="%" onChange={(sat) => set({ sat })} />
        <Slider label="Hematocrit" value={p.hct} min={36} max={62} unit="%" onChange={(hct) => set({ hct })} />
        <Slider label="Weeks since the last attack" value={p.weeks} min={1} max={52} onChange={(weeks) => set({ weeks })} />
        <Toggle label="Leg edema" on={p.edema} onChange={(edema) => set({ edema })} /><Toggle label="P pulmonale on the ECG" on={p.pwave} onChange={(pwave) => set({ pwave })} />
      </div> : <div className="mt-2 space-y-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><Stat label="Saturation" value={`${x.sat}%`} /><Stat label="Hematocrit" value={`${x.hct}%`} /><Stat label="Leg edema" value={x.edema ? 'yes' : 'no'} /><Stat label="P pulmonale" value={x.pwave ? 'yes' : 'no'} /><Stat label="Weeks since attack" value={x.weeks} /></div>
        <Guess q={q} right={r.ans} ask="Long-term oxygen?" options={[{ v: 'yes', l: 'Yes, 15 hours a day' }, { v: 'wait', l: 'Too soon: retest when stable' }, { v: 'no', l: 'No' }]} />
      </div>}
      {show && <div className="mt-3"><Verdict tone={r.ans === 'yes' ? 'ok' : r.ans === 'wait' ? 'warn' : 'info'} title={r.ans === 'yes' ? 'Qualifies' : r.ans === 'wait' ? 'Not yet a lasting decision' : 'Does not qualify'}>{r.why}</Verdict></div>}
      {mode === 'quiz' && <div className="mt-3"><Next onClick={q.next} /></div>}
      <div className="mt-5 border-t pt-4">
        <Segmented label="What the trials say about hours" value={trial} options={[{ v: 'mrc', l: '0 or 15 h' }, { v: 'nott', l: 'Night or day' }, { v: 'redox', l: '15 or 24 h' }, { v: 'lott', l: 'Mild lack' }]} onChange={setTrial} />
        <div className="mt-3">
          {trial === 'mrc' && <><Trend h={180} x={[0, 5]} y={[0, 100]} xLabel="Years" yLabel="Alive, out of 100" title="Survival with and without oxygen, MRC trial" xTicks={yrs} series={[{ name: 'oxygen', pts: yrs.map((y) => [y, 100 * survAt(23 / 42, 5, y)] as [number, number]), hue: 150 }, { name: 'none', pts: yrs.map((y) => [y, 100 * survAt(15 / 45, 5, y)] as [number, number]), hue: 350 }]} /><Key items={[{ label: '15 hours a day: 55 of 100 alive at 5 years', hue: 150 }, { label: 'no oxygen: 33 of 100', hue: 350 }]} /><p className="mt-2 text-xs text-muted-foreground">MRC 1981, 87 people. Smooth curves drawn from the result at 5 years, not from patient data.</p></>}
          {trial === 'nott' && <Verdict tone="ok" title="NOTT 1980: night only gave 1.94 times the deaths">203 people with severe lack of oxygen. More hours beat the night alone. With MRC, this set the rule of at least 15 hours.</Verdict>}
          {trial === 'redox' && <Verdict tone="info" title="REDOX 2024: 24 hours did no better than 15">241 people. Admission or death: 124.7 against 124.5 per 100 person-years. The hours off are free for living.</Verdict>}
          {trial === 'lott' && <Verdict tone="info" title="LOTT 2016: no gain with a mild lack or a drop on walking">738 people. Death or first admission: hazard ratio 0.94 (0.79 to 1.12). This is why 91% does not earn a tank.</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2b. eight weeks of rehab ───────────── */
function RehabWeeks() {
  const [s, setS] = useState<number[]>([2, 2, 2, 2, 0, 2, 2, 2]); const [after, setAfter] = useState<After>('none'); const [base, setBase] = useState(290);
  const c = useClock({ rate: 5, max: 52 }); const w = Math.floor(c.t); const run = useMemo(() => rehab(s, after), [s, after]); const now = run[Math.min(52, w)]; const dist = base + now.m; const at8 = run[8];
  const legs = Math.max(0, dist / 30); const lap = Math.floor(legs); const part = legs - lap; const x = lap % 2 === 0 ? 40 + part * 280 : 320 - part * 280;
  return (
    <Frame id="rehab-weeks" title="Eight weeks, then the rest of the year" sub="Set the sessions, choose what follows, press play. A teaching model: the full gain is the average of 38 trials (44 m, breathlessness 0.79); the speed of fading is a sketch." src={['cb-cochrane-pr', 'cb-cochrane-keep', 'cb-ats-pr']}>
      <div className="mb-1 text-sm font-medium">Sessions in each week (tap to change)</div>
      <div className="grid grid-cols-8 gap-1">{s.map((n, i) => <button key={i} type="button" aria-label={`Week ${i + 1}: ${n} sessions`} onClick={() => setS((o) => o.map((v, j) => (j === i ? (v + 1) % 4 : v)))} className={cn('rounded-lg border py-1 text-center transition', n ? 'bg-primary/10' : 'border-dashed')}><span className="block text-[10px] text-muted-foreground">{i + 1}</span><span className="block text-base font-bold tabular-nums">{n}</span></button>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Segmented label="After week 8" value={after} options={(['none', 'home', 'group'] as After[]).map((v) => ({ v, l: AFTER[v].l }))} onChange={setAfter} /><Slider label="6-minute walk at the start" value={base} min={120} max={480} step={10} unit=" m" onChange={setBase} /></div>
      <svg viewBox="0 0 360 92" className="mt-3 h-auto w-full" role="img" aria-label={`Six-minute walk ${Math.round(dist)} meters`}>
        <title>{`Six-minute walk of ${Math.round(dist)} meters in a 30 meter corridor`}</title>
        <rect x={24} y={30} width={312} height={34} rx={6} fill="currentColor" fillOpacity={0.08} /><line x1={40} x2={320} y1={47} y2={47} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="6 5" />
        {[40, 320].map((cx) => <path key={cx} d={`M${cx - 6},58h12l-6,-18z`} fill="hsl(24 90% 54%)" />)}
        <g transform={`translate(${x.toFixed(1)} 34)`} fill="hsl(var(--primary))"><circle cx={0} cy={0} r={5} /><rect x={-4.5} y={6} width={9} height={14} rx={4} /><path d="M-3,19l-4,9M3,19l4,9" stroke="hsl(var(--primary))" strokeWidth={3} strokeLinecap="round" /></g>
        <text x={24} y={20} fontSize={11} className="fill-current">{Math.floor(dist / 30)} lengths of a 30 m corridor in 6 minutes</text><text x={180} y={84} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-current">{Math.round(dist)} m</text>
      </svg>
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label="Week" value={w} /><Stat label="Walk gained, m" value={Math.round(now.m)} tone={now.m >= 30 ? GREEN : AMBER} /><Stat label="Breath score gained" value={now.crq.toFixed(2)} tone={now.crq >= 0.5 ? GREEN : AMBER} /></div>
      <Trend h={190} x={[0, 52]} y={[0, 50]} xLabel="Weeks" yLabel="Meters gained in 6 minutes" title="Walk distance gained over a year" now={w} band={{ lo: 30, hi: 50, label: 'a change people notice: 30 m or more' }} marks={[{ t: 8, label: 'course ends' }]} xTicks={[0, 8, 16, 26, 39, 52]} series={[{ name: 'gain', pts: run.map((r) => [r.w, r.m] as [number, number]), hue: 200 }]} />
      <div className="mt-2 flex flex-wrap items-end gap-3"><PlayBar c={c} label="Play the year" /><div className="min-w-[150px] flex-1"><Slider label="Week" value={w} min={0} max={52} onChange={(v) => { c.setRunning(false); c.setT(v); }} /></div></div>
      <div className="mt-3"><Verdict tone={now.m >= 30 ? 'ok' : w < 8 ? 'info' : 'warn'} title={w < 8 ? `Week ${w}: training` : now.m >= 30 ? 'Still a gain that can be felt' : at8.m < 30 ? 'The course was too thin' : 'The gain has faded'}>{w < 8 ? 'Two or three sessions a week build it; a missed week takes a little back.' : now.m >= 30 ? 'Keep moving. After an attack, start a new course within 3 weeks.' : at8.m < 30 ? `Only ${s.reduce((a, b) => a + b, 0)} sessions. Ask what got in the way: a ride, work, fear. Video sessions work as well as a center.` : 'Muscle goes when training stops. A group holds quality of life; for distance the trials are not certain (26 m, from 1 m worse to 53 m better).'}</Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground"><Footprints className="mr-1 inline h-3.5 w-3.5" aria-hidden />Breath score: the Chronic Respiratory Questionnaire, breathlessness part. A change of 0.5 counts.</p>
    </Frame>
  );
}

/* ───────────── 2c. the cabin ───────────── */
function Cabin() {
  const [ground, setGround] = useState(68); const [ft, setFt] = useState(8000); const [infant, setInfant] = useState(false); const [probe, setProbe] = useState(88);
  const po2 = atFeet(ground, ft); const sat = satOf(po2); const gs = satOf(ground); const est = at8000(ground); const y = 150 - (ft / 8000) * 104;
  const test = gs <= 95;
  return (
    <Frame id="cabin-altitude" title="What the cabin does to oxygen" sub="Climb and watch the estimate. It raises the question; a test with 15% oxygen answers it." src={['cb-bts-air', 'cb-hast', 'cb-hast-eq', 'cb-ats-child']}>
      <Segmented value={infant ? 'infant' : 'adult'} options={[{ v: 'adult', l: 'Adult with COPD' }, { v: 'infant', l: 'Infant with chronic lung disease' }]} onChange={(v) => setInfant(v === 'infant')} />
      {!infant ? <>
        <svg viewBox="0 0 360 190" className="mt-3 h-auto w-full" role="img" aria-label={`Cabin at ${ft} feet, estimated saturation ${Math.round(sat)} percent`}>
          <title>{`Cabin at ${ft} feet, estimated saturation ${Math.round(sat)} percent`}</title>
          <rect x={0} y={0} width={360} height={160} rx={10} fill="hsl(205 80% 55%)" fillOpacity={0.12} />{[[60, 40], [300, 28], [250, 96], [110, 104]].map(([a, b]) => <g key={a} fill="currentColor" fillOpacity={0.09}><ellipse cx={a} cy={b} rx={26} ry={8} /><ellipse cx={a + 10} cy={b - 6} rx={14} ry={8} /></g>)}
          <path d="M0,160 L70,138 L130,158 L210,130 L290,158 L360,146 L360,170 L0,170z" fill="hsl(150 40% 40%)" fillOpacity={0.35} />
          {[0, 2000, 4000, 6000, 8000].map((v) => <g key={v}><line x1={40} x2={46} y1={150 - (v / 8000) * 104} y2={150 - (v / 8000) * 104} stroke="currentColor" strokeOpacity={0.5} /><text x={37} y={153.5 - (v / 8000) * 104} textAnchor="end" fontSize={10} className="fill-current text-muted-foreground">{v}</text></g>)}
          <g transform={`translate(150 ${y.toFixed(1)}) rotate(${ft > 0 && ft < 8000 ? -8 : 0})`}><path d="M-46,0 Q-46,-10 -30,-10 H34 Q56,-10 60,2 Q56,9 34,9 H-30 Q-44,9 -46,0z" fill="hsl(var(--card))" stroke="hsl(var(--primary))" strokeWidth={2.5} /><path d="M-40,-8l-12,-16h10l16,16z M-6,6l-20,20h12l26,-20z" fill="hsl(var(--primary))" fillOpacity={0.7} />{[-22, -10, 2, 14, 26].map((v) => <circle key={v} cx={v} cy={-2} r={2.6} fill="hsl(var(--primary))" />)}</g>
          <g transform="translate(290 86)"><circle r={36} fill="hsl(var(--card))" stroke={po2 < 50 ? RED : po2 < 55 ? AMBER : GREEN} strokeWidth={4} /><text textAnchor="middle" y={0} fontSize={20} fontWeight={700} className="fill-current">{Math.round(sat)}%</text><text textAnchor="middle" y={15} fontSize={10} className="fill-current text-muted-foreground">{Math.round(po2)} mmHg</text></g>
          <text x={4} y={184} fontSize={10} className="fill-current text-muted-foreground">Cabin altitude in feet (the plane itself flies far higher)</text>
        </svg>
        <div className="mt-2 grid gap-2 sm:grid-cols-2"><Slider label="PaO2 on the ground" value={ground} min={45} max={95} unit=" mmHg" onChange={setGround} hint={`Saturation about ${Math.round(gs)}% at sea level`} /><Slider label="Cabin altitude" value={ft} min={0} max={8000} step={500} unit=" ft" onChange={setFt} /></div>
        <Presets items={[{ l: 'Mild COPD, 82', v: 82 }, { l: 'Moderate, 68', v: 68 }, { l: 'Severe, 58', v: 58 }]} onPick={(v) => { setGround(v); setFt(8000); }} />
        <p className="text-xs text-muted-foreground">Estimate at 8,000 ft = 0.41 × {ground} + 17.65 = {est.toFixed(1)} mmHg. Below 8,000 ft a straight line is drawn between the two.</p>
        <div className="mt-3 space-y-2">
          <Verdict tone={ground <= 55 ? 'stop' : est < 50 ? 'stop' : test ? 'warn' : 'ok'} title={ground <= 55 ? 'Needs oxygen on the ground already: add 2 L/min in flight' : est < 50 ? 'Likely to need oxygen: test to be sure' : test ? 'At 95% or less on the ground: test before booking' : 'Over 95%: no test from the number alone'}>{ground <= 55 ? 'Book it with the airline, and plan for stops and delays.' : 'Test: 20 minutes on 15% oxygen. Under 50 mmHg or 85%, oxygen on board. Also test if walking is limited or a walk takes the saturation under 84%.'}</Verdict>
          <p className="text-xs text-muted-foreground"><Plane className="mr-1 inline h-3.5 w-3.5" aria-hidden />In 27 people tested, most with COPD, the average fell from 75 to 58 mmHg, and from 95 to 89%. The authors of that study warn against using an equation in place of the test.</p>
        </div>
      </> : <div className="mt-3 space-y-3">
        <p className="text-sm text-muted-foreground">Under 1 year with chronic lung disease of prematurity: no equation. The child sits with a parent while 15% oxygen flows, and the probe decides.</p>
        <Slider label="Saturation on 15% oxygen" value={probe} min={74} max={99} unit="%" onChange={setProbe} />
        <svg viewBox="0 0 360 46" className="h-auto w-full" role="img" aria-label={`Test saturation ${probe} percent`}><title>{`Test saturation ${probe} percent`}</title>{[[74, 85, RED], [85, 90.5, AMBER], [90.5, 99, GREEN]].map(([a, b, col]) => <rect key={String(a)} x={10 + ((Number(a) - 74) / 25) * 340} y={14} width={((Number(b) - Number(a)) / 25) * 340} height={12} fill={String(col)} fillOpacity={0.75} />)}{[85, 90].map((v) => <text key={v} x={10 + ((v - 74) / 25) * 340} y={40} textAnchor="middle" fontSize={10} className="fill-current">{v}%</text>)}<circle cx={10 + ((probe - 74) / 25) * 340} cy={20} r={8} fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth={2} /></svg>
        <Verdict tone={probe < 85 ? 'stop' : probe <= 90 ? 'warn' : 'ok'} title={probe < 85 ? 'Oxygen on the flight' : probe <= 90 ? '85 to 90%: the lung doctor decides' : 'No oxygen needed'}>{probe < 85 ? 'Arrange it with the airline, with a cannula that fits.' : probe <= 90 ? 'Look at growth, colds, feeding and length of the flight.' : 'Put the trip off if a cold starts.'} A preterm infant who has not reached the due date should have oxygen at hand.</Verdict>
        <p className="text-xs text-muted-foreground">More on these children: <Go id="preterm-years">the preterm years</Go>.</p>
      </div>}
    </Frame>
  );
}

/* ───────────── 2d. vaccines ───────────── */
const SH0: ShotIn = { age: 58, flu: false, covid: false, rsv: false, pneu: 'none', pneuYears: 3, zoster: 0, tdap: false, tdYears: 4 };
const ST = { due: { w: 'due now', c: 'border-primary bg-primary/10', d: 'bg-primary' }, talk: { w: 'decide together', c: 'border-amber-500/50 bg-amber-500/10', d: 'bg-amber-500' }, done: { w: 'up to date', c: 'opacity-80', d: 'bg-emerald-500' }, wait: { w: 'not yet', c: 'border-dashed', d: 'bg-muted-foreground/50' } };
function CopdShots() {
  const [p, setP] = useState<ShotIn>(SH0); const set = (m: Partial<ShotIn>) => setP((o) => ({ ...o, ...m })); const xs = shots(p); const due = xs.filter((x) => x.state === 'due').length;
  return (
    <Frame id="copd-shots" title="Which vaccines are due?" sub="An adult with COPD. Set the age and the history; the board answers. Checked December 2026." src={['cb-cdc-rsv', 'cb-cdc-pn', 'cb-cdc-pnrisk', 'cb-cdc-adult', 'cb-aafp-vax', 'cb-cdc-covid']}>
      <Presets items={[{ l: '44, never vaccinated', v: { ...SH0, age: 44 } }, { l: '58, PPSV23 only', v: { ...SH0, pneu: 'ppsv23' as Pneu, tdap: true } }, { l: '76, nearly complete', v: { ...SH0, age: 76, flu: true, pneu: 'done' as Pneu, zoster: 1, tdap: true, tdYears: 11 } }]} onPick={setP} />
      <Slider label="Age" value={p.age} min={35} max={90} onChange={(age) => set({ age })} />
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Toggle label="Flu shot this season" on={p.flu} onChange={(flu) => set({ flu })} /><Toggle label="COVID-19 shot this season" on={p.covid} onChange={(covid) => set({ covid })} /><Toggle label="RSV vaccine, ever" on={p.rsv} onChange={(rsv) => set({ rsv })} /><Toggle label="Tdap, ever" on={p.tdap} onChange={(tdap) => set({ tdap })} />
      </div>
      <div className="mt-3 space-y-2">
        <Segmented label="Pneumococcal so far" value={p.pneu} options={[{ v: 'none', l: 'None' }, { v: 'ppsv23', l: 'PPSV23' }, { v: 'pcv13', l: 'PCV13' }, { v: 'pcv15', l: 'PCV15' }, { v: 'done', l: 'PCV20 or 21' }]} onChange={(pneu) => set({ pneu })} />
        <div className="grid gap-2 sm:grid-cols-3">{p.pneu !== 'none' && p.pneu !== 'done' && <Slider label="Years since that dose" value={p.pneuYears} min={0} max={15} onChange={(pneuYears) => set({ pneuYears })} />}{p.tdap && <Slider label="Years since Tdap or Td" value={p.tdYears} min={0} max={20} onChange={(tdYears) => set({ tdYears })} />}<Slider label="Zoster doses (recombinant)" value={p.zoster} min={0} max={2} onChange={(zoster) => set({ zoster })} /></div>
      </div>
      <div className="mt-3 text-sm font-semibold" aria-live="polite">{due} due now</div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">{xs.map((x) => <div key={x.id} className={cn('rounded-xl border p-3 text-sm', ST[x.state].c)}><div className="flex items-center gap-2"><svg width="30" height="14" viewBox="0 0 30 14" aria-hidden className="shrink-0"><rect x={4} y={3} width={16} height={8} rx={2} fill="none" stroke="currentColor" strokeWidth={1.4} /><rect x={5} y={4} width={x.state === 'done' ? 1 : 13} height={6} fill="hsl(var(--primary))" fillOpacity={0.7} /><path d="M20,7h9M1,3v8M1,7h3" stroke="currentColor" strokeWidth={1.4} /></svg><span className="font-semibold">{x.name}</span><span className="ml-auto inline-flex items-center gap-1 text-xs"><span className={cn('h-2 w-2 rounded-full', ST[x.state].d)} />{ST[x.state].w}</span></div><p className="mt-1 text-muted-foreground">{x.say}</p></div>)}</div>
      <p className="mt-3 text-xs text-muted-foreground">More than one can go in at one visit, in different places. If a person has never had PCV15, 20 or 21 and lives where serotype 4 is common (Alaska, Colorado, New Mexico, Navajo Nation, Oregon), CDC expects PCV20 to cover more than PCV21.</p>
    </Frame>
  );
}

/* ───────────── 3a. twelve weeks ───────────── */
const ACTS: { v: Act; l: string; say: string }[] = [
  { v: 'aid', l: 'Gum or lozenge now', say: 'Nicotine peaks in about 30 minutes, so chew at the first sign, not at the worst moment.' },
  { v: 'move', l: 'Walk away for 10 minutes', say: 'The wave broke. A craving passes whether you smoke or not.' },
  { v: 'call', l: 'Text or call: 1-800-QUIT-NOW', say: 'Two minutes of talk and a plan for next time.' },
  { v: 'smoke', l: 'Have one cigarette', say: 'A slip. The medicine goes on, today still counts, and the next wave will be a little higher.' },
];
function QuitSim() {
  const [seed, setSeed] = useState(1); const [med, setMed] = useState<Med>('var'); const [cigs, setCigs] = useState(20); const [first30, setFirst30] = useState(true); const [help, setHelp] = useState(true); const [did, setDid] = useState<Did[]>([]);
  const ts = useMemo(() => trigs(seed), [seed]); const next = ts[did.length]; const stop = next ? next.day : 84;
  const c = useClock({ rate: 4, max: stop }); const { setRunning } = c; const day = Math.min(84, Math.floor(c.t + 1e-6)); const dep = clamp((cigs > 30 ? 4 : cigs > 20 ? 3 : cigs > 10 ? 2 : 1) + (first30 ? 3 : 0), 1, 7);
  const at = !!next && day >= next.day; const start = () => { setDid([]); c.reset(); };
  useEffect(() => { if (did.length > 0) setRunning(true); }, [did.length, setRunning]);
  const m = MEDS.find((x) => x.id === med) ?? MEDS[0]; const pts = useMemo(() => Array.from({ length: day + 1 }, (_, d) => { const tr = ts.find((x, i) => x.day === d && i <= did.length); return [d, clamp(craving(d, dep, med, help, did) + (tr ? tr.hit : 0), 0, 10)] as [number, number]; }), [day, dep, med, help, did, ts]);
  const plain = useMemo(() => Array.from({ length: 85 }, (_, d) => [d, craving(d, dep, 'none', false, [])] as [number, number]), [dep]);
  const now = pts[pts.length - 1][1]; const slips = did.filter((d) => d.act === 'smoke').length; const lastAct = did[did.length - 1]; const over = day >= 84 && !next; const wk = Math.max(1, Math.ceil(day / 7));
  const pill = med === 'var' ? '1 mg twice a day' : med === 'bup' ? '150 mg twice a day' : med === 'patch' || med === 'combo' ? (patchAt(cigs, wk) ? `patch ${patchAt(cigs, wk)} mg${med === 'combo' ? ` + gum ${gumMg(first30)} mg` : ''}` : 'patch finished') : med === 'gum' ? `gum ${gumMg(first30)} mg` : 'none';
  return (
    <Frame id="quit-sim" title="Twelve weeks without a cigarette" sub="Choose the medicine, press play and answer each trigger. The craving curve is a teaching model; the crowd below counts real people from 319 trials." src={['cb-nma', 'cb-curve', 'cb-chantix', 'cb-patch', 'cb-gum', 'cb-zyban']}>
      <div className="grid gap-2 sm:grid-cols-2"><Slider label="Cigarettes a day before" value={cigs} min={5} max={40} onChange={(v) => { setCigs(v); start(); }} /><Toggle label="First one within 30 minutes of waking" on={first30} onChange={(v) => { setFirst30(v); start(); }} hint="The best single sign of dependence" /></div>
      <div className="mt-3 mb-1 text-sm font-medium"><Pill className="mr-1 inline h-4 w-4" aria-hidden />Medicine</div>
      <div className="flex flex-wrap gap-1.5">{MEDS.map((x) => <Chip key={x.id} on={med === x.id} onClick={() => { setMed(x.id); start(); }}>{x.name}</Chip>)}</div>
      <p className="mt-2 text-sm text-muted-foreground">{m.dose(cigs, first30)}</p>
      <div className="mt-2"><Toggle label="Counseling: calls in weeks 1, 2, 4, 8 and 12" on={help} onChange={(v) => { setHelp(v); start(); }} /></div>
      <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Day after quitting" value={day} /><Stat label="Craving, 0 to 10" value={now.toFixed(1)} tone={now > 6 ? RED : now > 3 ? AMBER : GREEN} /><Stat label="Slips" value={slips} tone={slips ? AMBER : undefined} /><Stat label="Dose today" value={pill} /></div>
      <Trend h={200} x={[0, 84]} y={[0, 10]} xLabel="Days after the quit day" yLabel="Craving" title="Craving over twelve weeks" now={day} xTicks={[0, 8, 28, 56, 84]} band={{ lo: 0, hi: 3, label: 'easy to ride out' }} marks={did.filter((d) => d.act === 'smoke').slice(0, 5).map((d) => ({ t: d.day, label: 'slip', hue: 350 }))} series={[{ name: 'none', pts: plain, hue: 350, dash: true, faint: true }, { name: 'you', pts, hue: 24 }]} />
      <Key items={[{ label: 'this person', hue: 24 }, { label: 'no medicine, no help, no triggers', hue: 350, dash: true }]} />
      {at && next ? <div className="mt-3 rounded-xl border-2 border-primary p-3" aria-live="polite"><div className="font-semibold">Day {next.day}: {next.text}</div><p className="mt-1 text-sm text-muted-foreground">Craving jumps to {now.toFixed(1)}. What now?</p><div className="mt-2 flex flex-wrap gap-1.5">{ACTS.map((a) => <Chip key={a.v} on={false} onClick={() => setDid((d) => [...d, { day: next.day, act: a.v }])}>{a.v === 'call' ? <Phone className="mr-1 inline h-3.5 w-3.5" aria-hidden /> : a.v === 'smoke' ? <Cigarette className="mr-1 inline h-3.5 w-3.5" aria-hidden /> : null}{a.l}</Chip>)}</div></div>
        : <div className="mt-3 space-y-3">{lastAct && !over && <Verdict tone={lastAct.act === 'smoke' ? 'warn' : 'ok'} title={lastAct.act === 'smoke' ? 'A slip is not a relapse' : 'Through that one'}>{ACTS.find((a) => a.v === lastAct.act)?.say}</Verdict>}
          {over ? <Verdict tone={slips <= 1 ? 'ok' : 'info'} title={slips ? `Week 12, ${slips} slip${slips === 1 ? '' : 's'}, still going` : 'Week 12, not one cigarette'}>{med === 'var' ? 'Go on for 12 more weeks: the longer course holds better.' : med === 'none' ? 'Hard-won. Next time, offer medicine first.' : 'Step down as planned, and keep gum in a pocket for surprises.'} Book a call at 6 months.</Verdict> : <PlayBar c={c} label={day ? 'Go on' : 'Start the quit day'} onReset={start} />}
          {day <= 8 && !over && <p className="text-xs text-muted-foreground">Most relapses fall in these first 8 days.</p>}</div>}
      <div className="mt-3"><Next onClick={() => { setSeed((s) => s + 1); start(); }}>New person, new triggers</Next></div>
      <div className="mt-5 border-t pt-4"><div className="mb-2 text-sm font-medium">100 adults use: {m.name.toLowerCase()}. Not smoking at 6 months:</div>
        <Crowd n={100} title={`${m.per100} of 100 stopped with ${m.name.toLowerCase()}`} groups={[{ count: 6, label: 'would stop without medicine', hue: 212 }, { count: m.per100 - 6, label: 'more because of the medicine', hue: 150 }]} />
        <p className="mt-2 text-sm">{m.per100 > 6 ? `Treat ${Math.round(nnt(m.per100, 6))} people for one more who stops.` : 'The comparison group in these trials. Many of them had counseling.'}{med === 'combo' && ' The figure for the pair is worked out from its odds ratio of 1.93.'}</p>
      </div>
    </Frame>
  );
}

/* ───────────── 3b. nicotine in the blood ───────────── */
function NicotineLevels() {
  const [cigs, setCigs] = useState(20); const [patch, setPatch] = useState(21); const [gum, setGum] = useState(9); const [mg, setMg] = useState<'2' | '4'>('4'); const [h, setH] = useState(3);
  const run = useMemo(() => nicotine({ cigs, patch, gum, gumMg: Number(mg) }), [cigs, patch, gum, mg]); const now = run[Math.min(96, Math.round(h * 4))]; const clock = (v: number) => { const x = (6 + v) % 24; const w = Math.floor(x); return `${w % 12 === 0 ? 12 : w % 12}${w < 12 ? 'a' : 'p'}`; };
  const day = run.filter((r) => r.h >= 2 && r.h <= 16); const mean = (k: 'cig' | 'both') => day.reduce((a, r) => a + r[k], 0) / Math.max(1, day.length); const share = mean('cig') > 0 ? (100 * mean('both')) / mean('cig') : 0;
  return (
    <Frame id="nicotine-levels" title="Nicotine in the blood, morning to morning" sub="Cigarettes spike, the patch is a plateau, gum adds hills. A model built on published peaks and a half-life of 2 hours." src={['cb-benowitz', 'cb-patch', 'cb-gum', 'cb-nrt']}>
      <Trend h={230} x={[0, 24]} y={[0, 60]} xLabel="Time of day" yLabel="Nicotine, ng/mL" title="Blood nicotine over one day" now={h} xTicks={[0, 3, 6, 9, 12, 15, 18, 21, 24]} fmtX={clock} band={{ lo: 10, hi: 37 }} series={[{ name: 'cig', pts: run.map((r) => [r.h, r.cig] as [number, number]), hue: 350 }, { name: 'patch', pts: run.map((r) => [r.h, r.patch] as [number, number]), hue: 212, dash: true }, { name: 'both', pts: run.map((r) => [r.h, r.both] as [number, number]), hue: 150 }]} />
      <Key items={[{ label: 'cigarettes', hue: 350 }, { label: 'patch alone', hue: 212, dash: true }, { label: 'patch and gum together', hue: 150 }]} />
      <p className="mt-1 text-xs text-muted-foreground">Shaded: 10 to 37 ng/mL, the usual low points of a daily smoker.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Slider label="Cigarettes a day" value={cigs} min={5} max={40} onChange={setCigs} /><Slider label="Pieces of gum a day" value={gum} min={0} max={24} onChange={setGum} hint="At least 9 a day in the first 6 weeks when used alone; 24 at most" />
        <Segmented label="Patch" value={String(patch)} options={[{ v: '0', l: 'none' }, { v: '7', l: '7 mg' }, { v: '14', l: '14 mg' }, { v: '21', l: '21 mg' }]} onChange={(v) => setPatch(Number(v))} /><Segmented label="Gum strength" value={mg} options={[{ v: '2', l: '2 mg' }, { v: '4', l: '4 mg' }]} onChange={setMg} />
        <Slider label="Hours after 6 am" value={h} min={0} max={24} step={0.5} onChange={setH} />
      </div>
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label={`Smoking, ${clock(h)}`} value={now.cig.toFixed(0)} tone={RED} /><Stat label="Patch" value={now.patch.toFixed(0)} tone={BLUE} /><Stat label="Patch + gum" value={now.both.toFixed(0)} tone={GREEN} /></div>
      <Verdict tone={share < 40 ? 'warn' : 'ok'} title={`Replaces about ${Math.round(share)}% of the daytime level from cigarettes`}>{share < 40 ? 'Likely too little: withdrawal through the day. Go up a strength, or add the second product.' : share < 95 ? 'A usual result. Replacement seldom reaches the smoking level, and none of it hits the brain in 10 to 20 seconds as smoke does. That is why it is far less addictive.' : 'As much as smoking gave in this model. If nausea or a racing pulse comes, use fewer pieces.'}</Verdict>
      <p className="mt-2 text-xs text-muted-foreground">Look at 6 to 7 am: the smoker wakes near the low point, which is why the first cigarette comes early. A fresh patch needs hours to rise, so a piece of gum on waking fills the gap.</p>
    </Frame>
  );
}

/* ───────────── 3c. the years after ───────────── */
function YearsAfter() {
  const [sex, setSex] = useState<'man' | 'woman'>('man'); const [quitAge, setQuit] = useState(52); const [yrs, setYrs] = useState(5);
  const ages = Array.from({ length: 41 }, (_, i) => 45 + i); const age = Math.min(85, quitAge + yrs); const real = age - quitAge; const a = fevAt(sex, age, quitAge), b = fevAt(sex, age, 999); const early = fevAt(sex, 85, quitAge), never = fevAt(sex, 85, 999);
  return (
    <Frame id="years-after" title="Stop at this age: what comes back, what is kept" sub="The classic picture of lung function over a life, redrawn with slopes measured over 11 years in people with early COPD. Averages, not one person." src={['cb-lhs', 'cb-cdc-quit']}>
      <div className="grid gap-2 sm:grid-cols-2"><Segmented value={sex} options={[{ v: 'man', l: 'Man' }, { v: 'woman', l: 'Woman' }]} onChange={setSex} /><Presets items={[{ l: 'Stops at 45', v: 45 }, { l: '55', v: 55 }, { l: '65', v: 65 }]} onPick={setQuit} /></div>
      <Slider label="Age on the quit day" value={quitAge} min={45} max={75} onChange={setQuit} /><div className="mt-2"><Slider label="Years since" value={yrs} min={0} max={25} onChange={setYrs} /></div>
      <div className="mt-2"><Trend h={210} x={[45, 85]} y={[0, 3.5]} xLabel="Age" yLabel="FEV1, liters" title="FEV1 by age, smoking on or stopping" now={age} xTicks={[45, 55, 65, 75, 85]} marks={[{ t: quitAge, label: 'stops', hue: 150 }]} series={[{ name: 'on', pts: ages.map((x) => [x, fevAt(sex, x, 999)] as [number, number]), hue: 350, dash: true }, { name: 'quit', pts: ages.map((x) => [x, fevAt(sex, x, quitAge)] as [number, number]), hue: 150 }]} /></div>
      <Key items={[{ label: `stops at ${quitAge}: then ${FEV[sex].quit} mL a year`, hue: 150 }, { label: `smokes on: ${FEV[sex].smoke} mL a year`, hue: 350, dash: true }]} />
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label={`FEV1 at ${age}`} value={`${a.toFixed(1)} L`} tone={GREEN} /><Stat label="Had smoking gone on" value={`${b.toFixed(1)} L`} tone={RED} /><Stat label="Kept by 85" value={`${Math.round((early - never) * 1000)} mL`} /></div>
      <div className="mb-1 text-sm font-medium">The rest of the body, {real} year{real === 1 ? '' : 's'} on</div>
      <ul className="space-y-2">{LANES.map((l) => { const k = clamp((real / l.to) * 100, 0, 100); const hit = real >= l.to, mid = !hit && real >= l.from; return <li key={l.id} className="text-sm"><div className="flex flex-wrap justify-between gap-x-2"><span className="font-medium">{l.name}</span><span className="text-xs text-muted-foreground">{hit ? l.end : mid ? l.half : `starts to show at about ${l.from < 1 ? '1 month' : `${l.from} year${l.from === 1 ? '' : 's'}`}`}</span></div><svg viewBox="0 0 340 12" className="h-auto w-full" aria-hidden><rect width={340} height={8} y={2} rx={4} fill="currentColor" fillOpacity={0.12} /><rect width={Math.max(4, 3.4 * k)} height={8} y={2} rx={4} fill={hit ? GREEN : mid ? AMBER : 'hsl(212 40% 58%)'} /></svg></li>; })}</ul>
      <div className="mt-3"><Verdict tone="info" title="No age is too late">{quitAge >= 65 ? 'The gap opens later but it still opens, and the heart gains within 1 to 2 years at any age.' : 'What is lost does not return. What is kept grows every year.'} At 11 years, 38 of 100 who smoked on had an FEV1 under 60% of predicted, against 10 of 100 who stopped.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 3d. pack-years ───────────── */
const WHY: Record<Screen, string> = { yes: 'Age 50 to 80, 20 pack-years or more, and smoking now or stopped within 15 years.', age: 'Outside 50 to 80 years.', dose: 'Fewer than 20 pack-years.', quit: 'Stopped more than 15 years ago.' };
function Area({ spells, age, show }: { spells: Spell[]; age: number; show: boolean }) {
  const hi = Math.max(age, 30); const X = (a: number) => 34 + ((a - 10) / (hi - 10)) * 316; const Y = (c: number) => 120 - (Math.min(60, c) / 60) * 100;
  return (
    <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label="Cigarettes a day by age"><title>Cigarettes a day by age; the area is the pack-years</title>
      {[0, 20, 40, 60].map((v) => <g key={v}><line x1={34} x2={350} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v === 20 ? 0.45 : 0.14} strokeDasharray={v === 20 ? '4 3' : undefined} /><text x={30} y={Y(v) + 3.5} textAnchor="end" fontSize={10} className="fill-current text-muted-foreground">{v}</text></g>)}
      {spells.map((s, i) => { const w = Math.max(0, X(Math.min(age, s.to)) - X(s.from)); const py = packYears([s]); return <g key={i}><rect x={X(s.from)} y={Y(s.cigs)} width={w} height={120 - Y(s.cigs)} fill={`hsl(${24 + i * 14} 80% 52%)`} fillOpacity={0.6} stroke="hsl(var(--card))" />{show && w > 34 && <text x={X(s.from) + w / 2} y={Math.min(116, Y(s.cigs) + 14)} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-current">{round(py, 1)}</text>}</g>; })}
      {[10, 20, 30, 40, 50, 60, 70, 80].filter((v) => v <= hi).map((v) => <text key={v} x={X(v)} y={133} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{v}</text>)}
      <text x={192} y={146} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">Age</text><text x={34} y={11} fontSize={10} className="fill-current text-muted-foreground">Cigarettes a day (20 = one pack)</text>
    </svg>
  );
}
function PackYears() {
  const [mode, setMode] = useState<'mine' | 'quiz'>('mine'); const [start, setStart] = useState(17); const [age, setAge] = useState(61); const [parts, setParts] = useState<{ y: number; c: number }[]>([{ y: 12, c: 10 }, { y: 20, c: 25 }]); const q = useQuiz<Screen>(2);
  const spells = useMemo(() => { const out: Spell[] = []; let a = start; for (const p of parts) { const to = Math.min(age, a + p.y); out.push({ from: a, to, cigs: p.c }); a = to; } return out; }, [parts, start, age]);
  const end = spells.length ? spells[spells.length - 1].to : start; const g = useMemo(() => smoker(q.seed), [q.seed]); const quiz = mode === 'quiz'; const S = quiz ? g.spells : spells; const A = quiz ? g.age : age; const since = quiz ? g.since : age - end; const py = packYears(S); const r = screen(A, py, since); const show = !quiz || !!q.guess;
  const upd = (i: number, m: Partial<{ y: number; c: number }>) => setParts((o) => o.map((p, j) => (j === i ? { ...p, ...m } : p)));
  return (
    <Frame id="pack-years" title="Pack-years are an area" sub="Width is years, height is cigarettes a day. Then: does this person need a yearly scan?" src={['cb-usp-lung']}>
      <Segmented value={mode} options={[{ v: 'mine', l: 'Build a history' }, { v: 'quiz', l: 'New people' }]} onChange={setMode} />
      <div className="mt-3"><Area spells={S} age={A} show={show} /></div>
      {!quiz ? <div className="mt-2 space-y-2">
        <div className="grid gap-2 sm:grid-cols-2"><Slider label="Age now" value={age} min={30} max={88} onChange={setAge} /><Slider label="Age at the first cigarette" value={start} min={10} max={28} onChange={setStart} /></div>
        {parts.map((p, i) => <div key={i} className="grid gap-2 rounded-xl border p-2 sm:grid-cols-2"><Slider label={`Stretch ${i + 1}: years`} value={p.y} min={1} max={50} onChange={(y) => upd(i, { y })} /><Slider label="Cigarettes a day" value={p.c} min={1} max={60} onChange={(c) => upd(i, { c })} /></div>)}
        <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={parts.length >= 4} onClick={() => setParts((o) => (o.length >= 4 ? o : [...o, { y: 5, c: 15 }]))}><Plus className="h-4 w-4" /> Stretch</Button><Button variant="outline" disabled={parts.length <= 1} onClick={() => setParts((o) => (o.length <= 1 ? o : o.slice(0, -1)))}><Minus className="h-4 w-4" /> Stretch</Button></div>
        <p className="text-xs text-muted-foreground">{spells.map((s) => `${s.to - s.from} years × ${s.cigs} ÷ 20 = ${round(packYears([s]), 1)}`).join('; ')}. Sum {round(py, 1)} pack-years.</p>
      </div> : <div className="mt-2 space-y-3"><p className="text-sm">Age {g.age}. {g.spells.map((s) => `${s.cigs} a day from ${s.from} to ${s.to}`).join(', then ')}. {g.now ? 'Still smoking.' : `Stopped ${g.since} year${g.since === 1 ? '' : 's'} ago.`}</p><Guess q={q} right={r} ask="Yearly low-dose CT?" options={[{ v: 'yes', l: 'Yes' }, { v: 'age', l: 'No: age' }, { v: 'dose', l: 'No: too few pack-years' }, { v: 'quit', l: 'No: stopped too long ago' }]} /></div>}
      {show && <div className="mt-3 space-y-3"><div className="grid grid-cols-3 gap-2"><Stat label="Pack-years" value={round(py, 1)} /><Stat label="Years since" value={since} /><Stat label="Scan" value={r === 'yes' ? 'yes' : 'no'} tone={r === 'yes' ? GREEN : undefined} /></div><Verdict tone={r === 'yes' ? 'ok' : 'info'} title={r === 'yes' ? 'Offer a yearly low-dose CT' : 'Does not meet the USPSTF rule'}>{WHY[r]} {r === 'yes' ? 'Stop at 15 years without smoking, or when illness would rule out treatment. A scan does not replace help to quit.' : 'Help to stop is due all the same.'}</Verdict></div>}
      {quiz && <div className="mt-3"><Next onClick={q.next}>Next person</Next></div>}
    </Frame>
  );
}

export const TOOLS_CB: Record<string, () => ReactElement> = {
  'o-two-target': () => <OxygenKnob />,
  'rome-size': () => <RomeSize />,
  'after-attack': () => <AfterAttack />,
  'oxygen-criteria': () => <OxygenCriteria />,
  'rehab-weeks': () => <RehabWeeks />,
  'cabin-altitude': () => <Cabin />,
  'copd-shots': () => <CopdShots />,
  'quit-sim': () => <QuitSim />,
  'nicotine-levels': () => <NicotineLevels />,
  'years-after': () => <YearsAfter />,
  'pack-years': () => <PackYears />,
};
