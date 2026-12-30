/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Trend, Key } from '@/components/care/Trend';
import { Crowd } from '@/components/care/Crowd';
import { BodyMap } from '@/components/skin/BodyMap';
import { REGION_NAME } from '@/lib/body';
import { pathOf } from '@/lib/plot';
import { clamp } from '@/lib/longrun';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CUFFS, ESC_NAME, HT_PCT, ISH_NAME, KID_DRUGS, KID_STEP, KORO_AMP, LIFE, SLIPS, TRIALS, US_NAME, abpmMeans, abpmTrace, cuffFor, cuffShift, dashSodium, dipOf, escCat, heightRange, homeMean, homeWeek, huntCase, isSevere, ishCat, kidAlarm, kidCourse, kidCuts, kidDose, kidStage, kidStep, koroBeats, koroPatient, koroPhase, labReading, lifeRange, meanArterial, aapCuts, palpated, per1000, person, pulsePressure, usStage,
  type ArmPos, type CauseId, type Cuff, type Dip, type KidStep, type Life, type Pattern, type Plan, type Sex, type Slip, type Trial, type UsStage,
} from '@/lib/clinical/hm';

const RED = 'hsl(350 72% 50%)'; const GREEN = 'hsl(150 60% 38%)'; const AMBER = 'hsl(32 92% 40%)'; const BLUE = 'hsl(212 75% 52%)';
const STAGE_COLOR: Record<UsStage, string> = { normal: GREEN, elevated: AMBER, stage1: 'hsl(22 88% 50%)', stage2: RED };
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"><span className="text-muted-foreground">Try:</span>{items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}</div>;
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
/** Running score for guess-first tools. */
function useQuiz<T extends string>(first = 1) {
  const [seed, setSeed] = useState(first); const [guess, setGuess] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, guess, n, ok, answer: (g: T, right: T) => { if (guess) return; setGuess(g); setN((v) => v + 1); if (g === right) setOk((v) => v + 1); }, clear: () => setGuess(null), next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
function Guess<T extends string>({ q, options, right, ask }: { q: ReturnType<typeof useQuiz<T>>; options: { v: T; l: string }[]; right: T; ask: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{ask}</span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">{options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (o.v === right ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}</div>
    </div>
  );
}
const Next = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <Button variant="soft" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;

/* ───────────── 1. the cuff lab ───────────── */
function Seated({ pos, cuff, arm, slips, s, d }: { pos: ArmPos; cuff: Cuff; arm: number; slips: Slip[]; s: number; d: number }) {
  const has = (x: Slip) => slips.includes(x); const th = 9 + (arm - 20) * 0.34; const skin = 'hsl(24 38% 58%)', shirt = 'hsl(212 40% 60%)', trousers = 'hsl(222 24% 42%)';
  const sh = [120, 86]; const el = pos === 'desk' ? [166, 112] : pos === 'lap' ? [140, 126] : [120, 138]; const ha = pos === 'desk' ? [220, 114] : pos === 'lap' ? [178, 140] : [122, 178];
  const L = Math.hypot(el[0] - sh[0], el[1] - sh[1]); const u = [(el[0] - sh[0]) / L, (el[1] - sh[1]) / L]; const want = { small: 14, regular: 19, large: 24, xl: 29 }[cuff]; const mid = L * 0.52; const a = Math.max(2, mid - want / 2), b = Math.min(L - 2, mid + want / 2);
  const at = (q: number) => [sh[0] + u[0] * q, sh[1] + u[1] * q]; const [c0, c1] = [at(a), at(b)]; const cy = (c0[1] + c1[1]) / 2;
  return (
    <svg viewBox="0 0 360 236" className="h-auto w-full" role="img" aria-label="A seated person having blood pressure measured">
      <title>{`Reading ${s} over ${d}`}</title>
      <line x1={10} x2={350} y1={220} y2={220} stroke="currentColor" strokeOpacity={0.35} />
      <g stroke="hsl(30 35% 45%)" strokeWidth={6} strokeLinecap="round" fill="none"><path d="M76,164H138M82,164V218M134,164V218" />{!has('back') && <path d="M78,164V84" />}</g>
      {has('back') && <text x={12} y={120} fontSize={10} fill={RED}>no back rest</text>}
      <g strokeLinecap="round" fill="none"><path d="M112,154H172" stroke={trousers} strokeWidth={18} />{has('legs') ? <><path d="M170,154L150,212" stroke={trousers} strokeWidth={13} /><path d="M168,150L198,196" stroke={trousers} strokeWidth={13} /><path d="M198,196l12,-6" stroke="hsl(20 20% 30%)" strokeWidth={9} /><path d="M150,214h12" stroke="hsl(20 20% 30%)" strokeWidth={9} /></> : <><path d="M172,154V208" stroke={trousers} strokeWidth={14} /><path d="M174,214h14" stroke="hsl(20 20% 30%)" strokeWidth={9} /></>}</g>
      <rect x={92} y={70} width={38} height={92} rx={16} fill={shirt} /><rect x={105} y={58} width={13} height={16} fill={skin} /><circle cx={112} cy={44} r={18} fill={skin} />
      {has('bladder') && <><ellipse cx={111} cy={146} rx={13} ry={10} fill="hsl(200 85% 60%)" /><text x={60} y={186} fontSize={10} fill={BLUE}>full bladder</text></>}
      <path d="M106,96c-5,-6 -13,1 0,10c13,-9 5,-16 0,-10z" fill={RED} /><line x1={106} x2={226} y1={100} y2={100} stroke={RED} strokeDasharray="3 4" strokeOpacity={0.8} />
      <rect x={178} y={122} width={170} height={7} rx={2} fill="hsl(30 35% 45%)" /><path d="M338,129V218" stroke="hsl(30 35% 45%)" strokeWidth={6} />
      <g strokeLinecap="round" fill="none"><path d={`M${sh[0]},${sh[1]}L${el[0]},${el[1]}L${ha[0]},${ha[1]}`} stroke={skin} strokeWidth={th} strokeLinejoin="round" /><path d={`M${c0[0].toFixed(1)},${c0[1].toFixed(1)}L${c1[0].toFixed(1)},${c1[1].toFixed(1)}`} stroke="hsl(222 45% 30%)" strokeLinecap="butt" strokeWidth={th + 6} /></g>
      <path d={`M${c1[0].toFixed(1)},${(c1[1] + 4).toFixed(1)}C${pos === 'desk' ? '200,140 220,140 236,112' : '190,190 220,150 236,112'}`} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
      <text x={230} y={97} fontSize={10} fill={RED}>heart level</text>{pos !== 'desk' && <text x={232} y={168} fontSize={10} fill={RED}>{`cuff ${pos === 'lap' ? 'a little' : 'well'} below`}</text>}
      <rect x={236} y={12} width={108} height={74} rx={10} fill="hsl(222 30% 18%)" stroke="currentColor" strokeOpacity={0.3} /><rect x={244} y={20} width={92} height={58} rx={5} fill="hsl(150 25% 82%)" />
      <text x={330} y={47} textAnchor="end" fontSize={26} fontWeight={700} fill="hsl(222 40% 14%)">{s}</text><text x={330} y={73} textAnchor="end" fontSize={22} fontWeight={700} fill="hsl(222 40% 14%)">{d}</text><text x={249} y={33} fontSize={10} fill="hsl(222 30% 28%)">SYS</text><text x={249} y={69} fontSize={10} fill="hsl(222 30% 28%)">DIA</text>
      <path d="M290,86V122" stroke="currentColor" strokeOpacity={0.3} strokeWidth={3} />
      {has('talk') && <g><path d="M136,14h62a8,8 0 0 1 8,8v12a8,8 0 0 1 -8,8h-50l-14,8l4,-12a8,8 0 0 1 -8,-8v-8a8,8 0 0 1 6,-8z" fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.6} /><text x={168} y={32} textAnchor="middle" fontSize={11} fill="currentColor">So then I...</text></g>}
      {has('coffee') && <g><path d="M308,104h16v14a3,3 0 0 1 -3,3h-10a3,3 0 0 1 -3,-3z" fill="hsl(25 60% 40%)" /><path d="M324,108q8,2 0,8M312,100q3,-4 0,-7M319,100q3,-4 0,-7" fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.6} /></g>}
      {has('smoke') && <g><path d="M252,118h22" stroke="hsl(40 30% 85%)" strokeWidth={4} /><path d="M274,118h5" stroke={RED} strokeWidth={4} /><path d="M281,114q5,-5 0,-10" fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.6} /></g>}
      {has('rush') && <g><circle cx={34} cy={34} r={16} fill="none" stroke={AMBER} strokeWidth={3} /><path d="M34,24V34H42" fill="none" stroke={AMBER} strokeWidth={2.5} /><text x={12} y={64} fontSize={10} fill="currentColor">0 min of rest</text></g>}
      <text x={12} y={233} fontSize={10} fill="currentColor" className="text-muted-foreground">{`Middle of the cuff is ${Math.abs(cy - 100) < 9 ? 'at heart level' : cy < 100 ? 'above heart level' : 'below heart level'}`}</text>
    </svg>
  );
}
function CuffLab() {
  const [t, setT] = useState<[number, number]>([124, 76]); const [arm, setArm] = useState(36); const [cuff, setCuff] = useState<Cuff>('regular'); const [pos, setPos] = useState<ArmPos>('side'); const [slips, setSlips] = useState<Slip[]>(['talk']); const [size, setSize] = useState<'lo' | 'hi'>('lo');
  const r = labReading({ s: t[0], d: t[1], arm, cuff, pos, slips, size }); const c = cuffShift(arm, cuff); const a = usStage(...t), b = usStage(r.s, r.d); const need = CUFFS.find((x) => x.id === cuffFor(arm)) ?? CUFFS[1];
  const flip = (x: Slip) => setSlips((v) => (v.includes(x) ? v.filter((q) => q !== x) : [...v, x])); const max = Math.max(8, ...r.parts.map((p) => Math.abs(p.s)), ...r.parts.map((p) => Math.abs(p.d)));
  type P = { arm: number; cuff: Cuff; pos: ArmPos; slips: Slip[] };
  return (
    <Frame id="cuff-lab" title="The cuff lab: how a normal pressure becomes hypertension" sub="Switch the mistakes on and off. The person’s true pressure never changes. Each error is as large as the trials measured; nobody has tested them all at once, so the sum is a teaching model." src={['hm-cuffsz', 'hm-arms', 'hm-errors']}>
      <Presets<P> items={[{ l: 'Rushed clinic', v: { arm: 30, cuff: 'regular', pos: 'side', slips: ['talk', 'rush', 'legs'] } }, { l: 'Big arm, standard cuff', v: { arm: 44, cuff: 'regular', pos: 'desk', slips: [] } }, { l: 'Exam table, no chair', v: { arm: 30, cuff: 'regular', pos: 'lap', slips: ['back'] } }, { l: 'Done right', v: { arm: 36, cuff: 'large', pos: 'desk', slips: [] } }]} onPick={(p) => { setArm(p.arm); setCuff(p.cuff); setPos(p.pos); setSlips(p.slips); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Seated pos={pos} cuff={cuff} arm={arm} slips={slips} s={r.s} d={r.d} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="True pressure" value={`${t[0]}/${t[1]}`} tone={STAGE_COLOR[a]} /><Stat label="Reading" value={`${r.s}/${r.d}`} tone={STAGE_COLOR[b]} /><Stat label="Error, systolic" value={`${r.s >= t[0] ? '+' : ''}${r.s - t[0]}`} /><Stat label="Error, diastolic" value={`${r.d >= t[1] ? '+' : ''}${r.d - t[1]}`} /></div>
          <Verdict tone={a === b ? (r.parts.length ? 'info' : 'ok') : 'stop'} title={a === b ? `${US_NAME[a]}, and the reading agrees` : `Truly ${US_NAME[a].toLowerCase()}, read as ${US_NAME[b].toLowerCase()}`}>
            {r.parts.length ? `Fix first: ${[...r.parts].sort((x, y) => Math.abs(y.s) + Math.abs(y.d) - Math.abs(x.s) - Math.abs(x.d))[0].name.toLowerCase()}.` : 'Rested, quiet, back and feet supported, right cuff on a bare arm at heart level. Take a second reading after a minute and average the two.'}
          </Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Arm girth, midway from shoulder to elbow" value={arm} min={20} max={55} unit=" cm" onChange={setArm} hint={`Fits: ${need.name} (${need.lo} to ${need.hi} cm in the trial). Cuffs differ by brand: read the range line on the cuff.`} />
          <Segmented<Cuff> label="Cuff in use" value={cuff} options={CUFFS.map((x) => ({ v: x.id, l: x.name }))} onChange={setCuff} />
          {c.how === 'atleast' && <p className="text-xs text-muted-foreground">This pair is not in the paper’s text. The nearest measured pair is shown: expect at least this much.</p>}
          <Segmented<ArmPos> label="Arm" value={pos} options={[{ v: 'desk', l: 'On the desk' }, { v: 'lap', l: 'On the lap' }, { v: 'side', l: 'Hanging' }]} onChange={setPos} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Mistakes">{SLIPS.map((x) => <Chip key={x.id} on={slips.includes(x.id)} onClick={() => flip(x.id)}>{x.name}</Chip>)}</div>
          <Segmented<'lo' | 'hi'> label="Size of those errors in the studies" value={size} options={[{ v: 'lo', l: 'Smallest found' }, { v: 'hi', l: 'Largest found' }]} onChange={setSize} />
          <div className="grid grid-cols-2 gap-3"><Slider label="True systolic" value={t[0]} min={100} max={170} onChange={(v) => setT([v, Math.min(t[1], v - 20)])} /><Slider label="True diastolic" value={t[1]} min={50} max={105} onChange={(v) => setT([Math.max(t[0], v + 20), v])} /></div>
          <div className="space-y-1.5" aria-label="Error by cause">{r.parts.map((p) => <div key={p.name} className="text-xs"><div className="flex justify-between gap-2"><span className="min-w-0">{p.name}</span><span className="shrink-0 tabular-nums">{p.s > 0 ? '+' : ''}{p.s} / {p.d > 0 ? '+' : ''}{p.d}</span></div><div className="h-1.5 rounded bg-muted"><div className="h-1.5 rounded" style={{ width: `${(100 * Math.max(Math.abs(p.s), Math.abs(p.d))) / max}%`, background: p.s < 0 ? BLUE : RED }} /></div></div>)}{!!slips.length && <Bullets items={SLIPS.filter((x) => slips.includes(x.id)).map((x) => x.fix)} />}</div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. Korotkoff ───────────── */
const PHASE = ['silence', '1: clear taps', '2: soft swish', '3: loud thuds', '4: muffled', '5: gone'];
function thump(ctx: AudioContext, amp: number, soft: boolean) { const o = ctx.createOscillator(), g = ctx.createGain(); const t = ctx.currentTime; o.frequency.setValueAtTime(soft ? 70 : 110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.001, amp * 0.5), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.15); }
function Korotkoff() {
  const [seed, setSeed] = useState(3); const [how, setHow] = useState<'guess' | 'feel'>('guess'); const [rate, setRate] = useState(2); const [sound, setSound] = useState(false); const [mark, setMark] = useState<{ s: number | null; d: number | null }>({ s: null, d: null }); const [tally, setTally] = useState([0, 0]);
  const k = useMemo(() => koroPatient(seed), [seed]); const from = how === 'guess' ? 160 : palpated(k) + 30; const end = (from - 40) / rate; const c = useClock({ rate: 1, max: end }); const p = Math.max(40, from - rate * c.t); const beats = koroBeats(k, from, rate, c.t); const last = beats[beats.length - 1]; const ctx = useRef<AudioContext | null>(null);
  const count = beats.length; const amp = last ? KORO_AMP[last[1]] : 0; const ph = last ? last[1] : 0;
  useEffect(() => { if (!sound || !count || !amp || typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return; ctx.current ??= new window.AudioContext(); thump(ctx.current, amp, ph === 4 || ph === 2); }, [count, amp, ph, sound]);
  useEffect(() => () => { void ctx.current?.close?.(); ctx.current = null; }, []);
  const restart = () => { c.reset(); setMark({ s: null, d: null }); }; const done = mark.s !== null && mark.d !== null; const now = Math.round(p / 2) * 2; const good = done && Math.abs((mark.s ?? 0) - k.s) <= 6 && Math.abs((mark.d ?? 0) - k.d) <= 6;
  const tapD = () => { if (mark.d !== null || mark.s === null) return; setMark({ ...mark, d: now }); c.setRunning(false); setTally(([a, b]) => [a + (Math.abs((mark.s ?? 0) - k.s) <= 6 && Math.abs(now - k.d) <= 6 ? 1 : 0), b + 1]); };
  const ang = -135 + (clamp(p, 0, 240) / 240) * 270; const open = p >= k.s ? 0 : p <= k.d ? 1 : (k.s - p) / Math.max(1, k.s - k.d); const missed = done && k.gap && how === 'guess';
  const seen = p > k.s ? 'squeezed shut' : p > k.d ? 'opens only at the top of each beat: the jet makes the sound' : 'open all the time: smooth, silent flow';
  return (
    <Frame id="korotkoff" title="Listen down the cuff" sub="Let the pressure fall. Tap when the first clear beat comes, and again when the sound is gone. Turn the sound on or read the taps from the trace." src={['hm-aha2019', 'hm-statpearls']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label="Pressure dial and the artery under the cuff">
            <title>{`Cuff pressure ${now}`}</title>
            <circle cx={78} cy={76} r={66} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} />
            {Array.from({ length: 13 }, (_, i) => { const v = i * 20; const q = ((-135 + (v / 240) * 270 - 90) * Math.PI) / 180; return <g key={v}><line x1={78 + Math.cos(q) * 58} y1={76 + Math.sin(q) * 58} x2={78 + Math.cos(q) * 64} y2={76 + Math.sin(q) * 64} stroke="currentColor" />{i % 2 === 0 && <text x={78 + Math.cos(q) * 46} y={79 + Math.sin(q) * 46} textAnchor="middle" fontSize={10} fill="currentColor">{v}</text>}</g>; })}
            <g transform={`rotate(${ang.toFixed(1)} 78 76)`}><path d="M75,76L78,22L81,76Z" fill={RED} /></g><circle cx={78} cy={76} r={5} fill="currentColor" /><text x={78} y={122} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">{now}</text>
            <g transform="translate(262 62)"><rect x={-86} y={-52} width={172} height={20} rx={6} fill="hsl(222 45% 45%)" /><rect x={-86} y={32} width={172} height={20} rx={6} fill="hsl(222 45% 45%)" /><text y={-38} textAnchor="middle" fontSize={10} fill="hsl(0 0% 100%)">cuff</text>
              <path d={(() => { const g = 3 + 17 * open; return `M-86,-20C-40,-20 -34,${-g} 0,${-g}S40,-20 86,-20V20C40,20 34,${g} 0,${g}S-40,20 -86,20Z`; })()} fill="hsl(352 70% 58%)" stroke="hsl(352 60% 38%)" strokeWidth={2.5} />
              {amp > 0 && c.running && <g stroke={AMBER} strokeWidth={2} fill="none"><path d="M30,-8q8,8 0,16M40,-11q11,11 0,22" /></g>}
            </g><text x={262} y={132} textAnchor="middle" fontSize={10} fill="currentColor">artery {p > k.s ? 'squeezed shut' : p > k.d ? 'opening with each beat' : 'open'}</text>
          </svg>
          <Plot h={130} x={[from + 2, 38]} y={[0, 1.1]} xLabel="cuff pressure, falling" xTicks={[200, 180, 160, 140, 120, 100, 80, 60, 40].filter((v) => v <= from)} title="Sound at each heartbeat" pad={{ l: 12, r: 12, t: 12, b: 34 }}>
            {(sx, sy) => <g>{beats.map(([q, f], i) => { const h = KORO_AMP[f]; const X = sx(q), Y = sy(0.5); const e = Math.max(0.02, h) * 40; return <path key={i} d={`M${(X - 3).toFixed(1)},${Y.toFixed(1)}L${(X - 1).toFixed(1)},${(Y - e).toFixed(1)}L${(X + 1).toFixed(1)},${(Y + e * 0.8).toFixed(1)}L${(X + 3).toFixed(1)},${Y.toFixed(1)}`} fill="none" stroke={h ? BLUE : 'currentColor'} strokeOpacity={h ? 1 : 0.35} strokeWidth={1.6} />; })}
              {mark.s !== null && <line x1={sx(mark.s)} x2={sx(mark.s)} y1={sy(1.1)} y2={sy(0)} stroke={RED} strokeDasharray="4 3" />}{mark.d !== null && <line x1={sx(mark.d)} x2={sx(mark.d)} y1={sy(1.1)} y2={sy(0)} stroke={RED} strokeDasharray="4 3" />}
              {done && [k.s, k.d].filter((v) => v <= from).map((v) => <line key={v} x1={sx(v)} x2={sx(v)} y1={sy(1.1)} y2={sy(0)} stroke={GREEN} strokeWidth={2.5} />)}{done && k.gap && <text x={sx(clamp((k.gap[0] + k.gap[1]) / 2, 60, from - 8))} y={sy(1)} textAnchor="middle" fontSize={10} fill={AMBER}>gap</text>}</g>}
          </Plot>
          <p className="text-xs text-muted-foreground" aria-live="polite">{done ? `Phase now: ${PHASE[koroPhase(k, p)]}. The artery is ${seen}.` : 'Swelling at the first tap is phase 1. Silence for good is phase 5.'}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented<'guess' | 'feel'> label="How high do you pump?" value={how} options={[{ v: 'guess', l: 'To 160, as usual' }, { v: 'feel', l: 'Feel the pulse go, add 30' }]} onChange={(v) => { setHow(v); restart(); }} />
          <Slider label="Letting the air out" value={rate} min={2} max={8} unit=" mmHg a second" onChange={(v) => { setRate(v); restart(); }} hint="The rule is 2. Faster loses beats, so systolic reads low and diastolic high." />
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" disabled={done} onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Open the valve</>}</Button>
            <Button variant="outline" onClick={restart}><RotateCcw className="h-4 w-4" /> Pump up again</Button>
          </div>
          <div className="grid grid-cols-2 gap-2"><Chip on={mark.s !== null} disabled={mark.s !== null || !count} onClick={() => setMark({ s: now, d: null })}>{mark.s === null ? 'First sound now' : `First sound: ${mark.s}`}</Chip><Chip on={mark.d !== null} disabled={mark.d !== null || mark.s === null} onClick={tapD}>{mark.d === null ? 'Sound gone now' : `Sound gone: ${mark.d}`}</Chip></div>
          <Toggle label="Sound" on={sound} onChange={setSound} />
          {done && <Verdict tone={good ? 'ok' : 'warn'} title={`You: ${mark.s}/${mark.d}. True: ${k.s}/${k.d}`}>
            {missed ? `You started inside an auscultatory gap (silence from ${k.gap?.[0]} to ${k.gap?.[1]}). Pumping only to 160 hid the real first sound at ${k.s}. Feel the wrist pulse vanish, then go 20 to 30 higher.` : k.gap ? `This person has an auscultatory gap from ${k.gap[0]} to ${k.gap[1]}: sounds came, stopped and came back. You started above it.` : good ? 'Within 6 mmHg on both. Now record to the nearest even number and repeat after a minute.' : 'More than 6 mmHg off. Slow the fall to 2 a second and listen to the end: muffled is phase 4, silence is phase 5.'}
            {' '}Mean {Math.round(meanArterial(k.s, k.d))}, pulse pressure {pulsePressure(k.s, k.d)}.
          </Verdict>}
          <div className="flex flex-wrap items-center gap-3"><Next onClick={() => { setSeed((v) => v + 1); restart(); }}>Next arm</Next><span className="text-xs text-muted-foreground" aria-live="polite">{tally[0]} of {tally[1]} within 6 mmHg</span></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. a week at home ───────────── */
const PATTERN: Record<Pattern, { l: string; do: string; tone: 'ok' | 'warn' | 'stop' | 'info' }> = {
  sustained: { l: 'High in both places', tone: 'stop', do: 'Sustained hypertension. The diagnosis is confirmed: stage it by the average, measure risk, treat.' },
  whitecoat: { l: 'White-coat', tone: 'info', do: 'High only in the office. No drug for this alone. Lifestyle, and look again each year, because it can become sustained. If already on drugs, this is the white-coat effect: do not add a drug for the office number.' },
  masked: { l: 'Masked', tone: 'warn', do: 'Normal in the office, high at home. The office visit missed it. Treat it as hypertension.' },
  normal: { l: 'Normal in both', tone: 'ok', do: 'Nothing to treat. Back to a yearly check from age 40 or with raised risk, every 3 to 5 years at 18 to 39.' },
};
function HomeWeek() {
  const q = useQuiz<Pattern>(1); const [drop, setDrop] = useState(true); const [avg, setAvg] = useState(false); const [days, setDays] = useState(7);
  const w = useMemo(() => homeWeek(q.seed), [q.seed]); const seen = w.readings.filter((r) => r.day <= days); const m = homeMean(seen, drop && days > 1); const n = seen.filter((r) => !(drop && days > 1) || r.day > 1).length;
  const x = (r: (typeof seen)[number]) => r.day - 1 + (r.slot === 'am' ? 0.25 : 0.7) + (r.n - 1) * 0.1; const show = avg || !!q.guess;
  return (
    <Frame id="home-week" title="A week of home readings" sub="Two readings each morning before tablets and two each evening. One new log each time. Work out the average, compare it with the office, then name the pattern." src={['hm-aha2019', 'hm-afpsmbp', 'hm-match']}>
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap justify-between gap-2 text-sm"><span><b>{w.name}</b>, no blood pressure drug</span><span>Office average <b>{w.office[0]}/{w.office[1]}</b></span></div>
          <Trend title="Home readings over seven days" x={[0, 7]} y={[50, 170]} xTicks={[0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5]} fmtX={(v) => `day ${Math.ceil(v)}`} xLabel="" yLabel="mmHg" yTicks={[60, 80, 100, 130, 150]} series={[
            { name: 'sys', pts: seen.map((r) => [x(r), r.s]), hue: 350, line: false, dots: true }, { name: 'dia', pts: seen.map((r) => [x(r), r.d]), hue: 212, line: false, dots: true },
            { name: 'cut130', pts: [[0, 130], [7, 130]], hue: 350, dash: true, faint: true }, { name: 'cut80', pts: [[0, 80], [7, 80]], hue: 212, dash: true, faint: true },
            ...(show ? [{ name: 'ms', pts: [[drop && days > 1 ? 1 : 0, m[0]], [days, m[0]]] as [number, number][], hue: 350 }, { name: 'md', pts: [[drop && days > 1 ? 1 : 0, m[1]], [days, m[1]]] as [number, number][], hue: 212 }] : []),
          ]} />
          <Key items={[{ label: 'systolic', hue: 350 }, { label: 'diastolic', hue: 212 }, { label: 'home cut-offs 130 and 80', hue: 350, dash: true }]} />
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Days recorded" value={days} min={1} max={7} onChange={setDays} hint={days < 3 ? 'Too few: at least 3 days and 12 readings.' : days < 7 ? 'Enough to use. Seven days is better.' : 'The preferred week: 28 readings.'} />
          <Toggle label="Leave out day 1" hint="First-day readings run higher; some guidelines drop them." on={drop} onChange={setDrop} />
          <Toggle label="Show my average" on={avg} onChange={setAvg} />
          {show && <div className="grid grid-cols-2 gap-2"><Stat label={`Home average of ${n}`} value={`${Math.round(m[0])}/${Math.round(m[1])}`} tone={STAGE_COLOR[usStage(m[0], m[1])]} /><Stat label="Office" value={`${w.office[0]}/${w.office[1]}`} tone={STAGE_COLOR[usStage(...w.office)]} /></div>}
          <Guess<Pattern> q={q} ask="Which pattern?" right={w.want} options={(Object.keys(PATTERN) as Pattern[]).map((v) => ({ v, l: PATTERN[v].l }))} />
          {q.guess && <Verdict tone={PATTERN[w.want].tone} title={PATTERN[w.want].l}>{PATTERN[w.want].do}</Verdict>}
          <Next onClick={() => { q.next(); setAvg(false); setDays(7); }}>Next log</Next>
          <p className="text-xs text-muted-foreground">US cut-off at home: 130/80. ESC and the International Society of Hypertension use 135/85. Not for diagnosis in children: they need the 24-hour monitor.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. the 24-hour trace ───────────── */
const DIPS: { v: Dip; l: string }[] = [{ v: 'dipper', l: 'Normal dip (10 to 20%)' }, { v: 'nondip', l: 'No dip (under 10%)' }, { v: 'extreme', l: 'Extreme dip (20% or more)' }, { v: 'reverse', l: 'Reverse (night higher)' }];
function AbpmReader() {
  const q = useQuiz<Dip>(1); const [child, setChild] = useState(false); const a = useMemo(() => abpmTrace(q.seed), [q.seed]); const m = abpmMeans(a); const right = dipOf(m.dip);
  const clock = (h: number) => { const v = ((Math.round(h) % 24) + 24) % 24; return v === 0 ? '12 am' : v === 12 ? 'noon' : v < 12 ? `${v} am` : `${v - 12} pm`; };
  const rows: [string, [number, number], [number, number]][] = [['Awake', m.day, [130, 80]], ['Asleep', m.night, [110, 65]], ['24 hours', m.all, [125, 75]]]; const over = rows.filter(([, v, c]) => Math.round(v[0]) >= c[0] || Math.round(v[1]) >= c[1]); const onlyNight = over.length > 0 && !over.some((r) => r[0] === 'Awake');
  return (
    <Frame id="abpm-reader" title="Read a 24-hour monitor" sub="A new trace each time, a reading every 20 minutes by day and 30 by night. Judge the night first, then uncover the averages." src={['hm-aha2019', 'hm-match', 'hm-pedabpm']}>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0 space-y-2">
          <Trend h={240} title="Blood pressure over 24 hours" x={[12, 36]} y={[40, 190]} xTicks={[12, 18, 24, 30, 36]} fmtX={clock} xLabel="" yLabel="mmHg" yTicks={[60, 80, 100, 120, 140, 160, 180]} marks={[{ t: a.bed, label: 'asleep', hue: 246 }, { t: a.up, label: 'awake', hue: 40 }]} series={[{ name: 's', pts: a.pts.map((p) => [p.h, p.s]), hue: 350, dots: true }, { name: 'd', pts: a.pts.map((p) => [p.h, p.d]), hue: 212, dots: true }, ...(q.guess ? [{ name: 'm1', pts: [[12, m.day[0]], [a.bed, m.day[0]]] as [number, number][], hue: 150 }, { name: 'm2', pts: [[a.bed, m.night[0]], [a.up, m.night[0]]] as [number, number][], hue: 150 }, { name: 'm3', pts: [[a.up, m.day[0]], [36, m.day[0]]] as [number, number][], hue: 150 }] : [])]} />
          <Key items={[{ label: 'systolic', hue: 350 }, { label: 'diastolic', hue: 212 }, ...(q.guess ? [{ label: 'mean systolic', hue: 150 }] : [])]} />
          <p className="text-xs text-muted-foreground">{a.pts.filter((p) => !p.asleep).length} awake and {a.pts.filter((p) => p.asleep).length} asleep readings. A usable test has at least 20 and 7.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Guess<Dip> q={q} ask="What does the night do?" right={right} options={DIPS} />
          {q.guess && <>
            <table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">Average</th><th className="font-medium">Result</th><th className="font-medium">High from</th></tr></thead><tbody>{rows.map(([l, v, c]) => { const hi = Math.round(v[0]) >= c[0] || Math.round(v[1]) >= c[1]; return <tr key={l} className="border-t"><td className="py-1">{l}</td><td className="font-semibold tabular-nums" style={{ color: hi ? RED : GREEN }}>{Math.round(v[0])}/{Math.round(v[1])} {hi ? 'high' : 'ok'}</td><td className="tabular-nums">{c[0]}/{c[1]}</td></tr>; })}</tbody></table>
            <p className="text-sm">Dip = (awake − asleep) ÷ awake = ({Math.round(m.day[0])} − {Math.round(m.night[0])}) ÷ {Math.round(m.day[0])} = <b>{m.dip.toFixed(0)}%</b></p>
            <Verdict tone={over.length ? 'warn' : right === 'dipper' ? 'ok' : 'info'} title={over.length ? (onlyNight ? 'High only because of the night' : 'Hypertension on the monitor') : 'Averages below every cut-off'}>{a.why} {onlyNight ? 'An office or home reading would have missed this.' : ''}</Verdict>
          </>}
          <Next onClick={q.next}>Next trace</Next>
          <Toggle label="What changes for a child?" on={child} onChange={setChild} />
          {child && <Bullets items={['From 13 years the numbers are the same: 24 h 125/75, awake 130/80, asleep 110/65.', 'Under 13, use the 95th percentile of the monitor’s own tables for sex and age or height, or the teen numbers if lower.', 'Tables start at about 5 years and 120 cm.', 'With chronic kidney disease the goal is a 24-hour mean arterial pressure under the 50th percentile.']} />}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. the stage map ───────────── */
type Sys = 'us' | 'esc' | 'ish';
const ESC_COLOR = { non: GREEN, elevated: AMBER, high: RED }; const ISH_COLOR = { under: GREEN, grade1: 'hsl(22 88% 50%)', grade2: RED };
const ZONES: Record<Sys, { x: number; y: number; c: string; l: string; at: [number, number] }[]> = {
  us: [{ x: 130, y: 200, c: RED, l: 'Stage 2', at: [106, 160] }, { x: 90, y: 140, c: 'hsl(22 88% 50%)', l: 'Stage 1', at: [60, 134] }, { x: 80, y: 130, c: AMBER, l: 'Elevated', at: [62, 123.5] }, { x: 80, y: 120, c: GREEN, l: 'Normal', at: [62, 105] }],
  esc: [{ x: 130, y: 200, c: RED, l: 'Hypertension', at: [106, 160] }, { x: 90, y: 140, c: AMBER, l: 'Elevated', at: [68, 129] }, { x: 70, y: 120, c: GREEN, l: 'Not elevated', at: [59, 105] }],
  ish: [{ x: 130, y: 200, c: RED, l: 'Grade 2', at: [112, 170] }, { x: 100, y: 160, c: 'hsl(22 88% 50%)', l: 'Grade 1', at: [78, 149] }, { x: 90, y: 140, c: GREEN, l: 'Under 140/90', at: [68, 115] }],
};
function StageMap() {
  const [p, setP] = useState<[number, number]>([134, 78]); const [sys, setSys] = useState<Sys>('us'); const [risk, setRisk] = useState(false); const [organ, setOrgan] = useState(false); const drag = useRef(false); const box = useRef<SVGSVGElement>(null);
  const W = 360, H = 290, L = 38, B = 34, T = 10, R = 10; const sx = (d: number) => L + ((d - 50) / 80) * (W - L - R), sy = (s: number) => H - B - ((s - 90) / 110) * (H - B - T);
  const put = (s: number, d: number) => { const dd = clamp(Math.round(d), 50, 130); setP([clamp(Math.round(s), Math.max(90, dd + 10), 200), dd]); };
  const point = (e: React.PointerEvent) => { const r = box.current?.getBoundingClientRect(); if (!r || !r.width || !r.height) return; put(90 + ((H - B - ((e.clientY - r.top) / r.height) * H) / (H - B - T)) * 110, 50 + ((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * 80); };
  const [s, d] = p; const us = usStage(s, d), esc = escCat(s, d), ish = ishCat(s, d); const sev = isSevere(s, d);
  const act = sev ? (organ ? { tone: 'stop' as const, t: 'Hypertensive emergency', b: 'New organ damage with a pressure over 180/120: emergency department now.' } : { tone: 'warn' as const, t: 'Severe hypertension, no new organ damage', b: 'Repeat after a rest. Then start or step up long-acting tablets and see again within days to weeks, in clinic. Not a reason for the emergency department, and no fast drop with quick-acting drugs.' })
    : us === 'stage2' ? { tone: 'stop' as const, t: 'Confirm, then two drugs in one pill', b: 'Two classes from the start plus lifestyle; back in a month.' }
      : us === 'stage1' ? (risk ? { tone: 'warn' as const, t: 'Confirm, then a drug now', b: 'Cardiovascular disease, diabetes, kidney disease or a 10-year PREVENT risk of 7.5% or more: drug and lifestyle together; back in a month.' } : { tone: 'info' as const, t: 'Confirm, then lifestyle for 3 to 6 months', b: 'If the average is still 130/80 or more after that, add a drug.' })
        : us === 'elevated' ? { tone: 'info' as const, t: 'Lifestyle, see again in 3 to 6 months', b: 'No drug at this level.' } : { tone: 'ok' as const, t: 'Normal: check again in a year', b: 'Every 3 to 5 years is enough at 18 to 39 without raised risk.' };
  return (
    <Frame id="stage-map" title="One pressure, three rule books" sub="Tap or drag on the map. The higher of the two numbers sets the stage. Values are averages of repeated readings, confirmed outside the office." src={['hm-aha25', 'hm-cases25', 'hm-esc24', 'hm-ish20', 'hm-rev25']}>
      <Presets<[number, number]> items={[{ l: '128/76', v: [128, 76] }, { l: '118/84', v: [118, 84] }, { l: '142/88', v: [142, 88] }, { l: '172/72', v: [172, 72] }, { l: '192/108', v: [192, 108] }]} onPick={(v) => setP(v)} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Segmented<Sys> value={sys} label="Zones drawn" options={[{ v: 'us', l: 'US 2025' }, { v: 'esc', l: 'Europe (ESC) 2024' }, { v: 'ish', l: 'International 2020' }]} onChange={setSys} />
          <svg ref={box} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full cursor-crosshair touch-none select-none" role="img" aria-label="Map of systolic against diastolic pressure" onPointerDown={(e) => { drag.current = true; point(e); }} onPointerMove={(e) => { if (drag.current) point(e); }} onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}>
            <title>{`${s} over ${d}: ${US_NAME[us]} in the US`}</title>
            {ZONES[sys].map((z) => <rect key={z.l} x={L} y={sy(z.y)} width={sx(z.x) - L} height={sy(90) - sy(z.y)} fill="hsl(var(--card))" />)}
            {ZONES[sys].map((z, i) => { const n = ZONES[sys][i + 1]; const o = n ? `M${sx(n.x)},${sy(90)}V${sy(n.y)}H${L}` : ''; return <g key={z.l}><path d={n ? `M${L},${sy(z.y)}H${sx(z.x)}V${sy(90)}H${sx(n.x)}V${sy(n.y)}H${L}Z` : `M${L},${sy(z.y)}H${sx(z.x)}V${sy(90)}H${L}Z`} fill={z.c} fillOpacity={0.28} />{o && <path d={o} fill="none" stroke={z.c} strokeWidth={1.6} />}<text x={sx(z.at[0])} y={sy(z.at[1]) + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{z.l}</text></g>; })}
            <path d={`M${L},${sy(180)}H${sx(120)}V${sy(90)}`} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="5 4" /><text x={L + 6} y={sy(184)} fontSize={10} fill="currentColor">severe: over 180/120</text>
            <g className="text-muted-foreground" fontSize={10}>{[100, 120, 130, 140, 160, 180, 200].map((v) => <text key={v} x={L - 4} y={sy(v) + 3} textAnchor="end" fill="currentColor">{v}</text>)}{[60, 70, 80, 90, 100, 110, 120].map((v) => <text key={v} x={sx(v)} y={H - B + 13} textAnchor="middle" fill="currentColor">{v}</text>)}<text x={(L + W) / 2} y={H - 5} textAnchor="middle" fill="currentColor">Diastolic, mmHg</text><text x={11} y={H / 2} textAnchor="middle" fill="currentColor" transform={`rotate(-90 11 ${H / 2})`}>Systolic, mmHg</text></g>
            <path d={`M${L},${sy(s)}H${sx(d)}V${sy(90)}`} fill="none" stroke="currentColor" strokeDasharray="2 3" /><circle cx={sx(d)} cy={sy(s)} r={8} fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth={2.5} />
          </svg>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-3"><Slider label="Systolic" value={s} min={90} max={200} onChange={(v) => setP([v, Math.min(d, v - 10)])} /><Slider label="Diastolic" value={d} min={50} max={130} onChange={(v) => setP([Math.max(s, v + 10), v])} /></div>
          <div className="grid grid-cols-3 gap-2"><Stat label="US" value={US_NAME[us]} tone={STAGE_COLOR[us]} /><Stat label="Europe" value={ESC_NAME[esc]} tone={ESC_COLOR[esc]} /><Stat label="International" value={ISH_NAME[ish]} tone={ISH_COLOR[ish]} /></div>
          <Toggle label="Cardiovascular disease, diabetes, kidney disease, or PREVENT 7.5% or more" on={risk} onChange={setRisk} />
          <Toggle label="New organ damage now" hint="Chest pain, breathlessness, confusion, weakness, vision loss, rising creatinine" on={organ} onChange={setOrgan} />
          <Verdict tone={act.tone} title={`US first step: ${act.t}`}>{act.b}</Verdict>
          {us === 'stage1' && <p className="text-sm">In Europe this is “elevated”, not hypertension: a drug only at high risk and still 130/80 or more after 3 months of lifestyle. In the UK (NICE) hypertension starts at 140/90 in clinic and 135/85 at home.</p>}
          {organ && !sev && <p className="text-sm">Symptoms like these need same-day care for their own sake, whatever the pressure.</p>}
          <p className="text-xs text-muted-foreground">Children under 13 use percentiles: see <Go id="bp-children">blood pressure in children</Go>. Severe pressure: <Go id="bp-severe">what to do</Go>.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. start or wait ───────────── */
const PLANS: { v: Plan; l: string }[] = [{ v: 'life', l: 'No drug: lifestyle, recheck' }, { v: 'wait', l: 'Lifestyle 3 to 6 months, then decide' }, { v: 'one', l: 'One drug now, plus lifestyle' }, { v: 'two', l: 'Two drugs in one pill now' }];
function StartOrWait() {
  const q = useQuiz<Plan>(1); const [later, setLater] = useState(false); const p = useMemo(() => person(q.seed), [q.seed]); const g = usStage(p.s, p.d); const right = p.plan; const lg = usStage(p.later[0], p.later[1]);
  const flags = [p.cvd && 'Past heart attack', p.dm && 'Type 2 diabetes', p.ckd && `Kidney disease (eGFR ${p.egfr})`, p.smoker && 'Smokes'].filter(Boolean) as string[]; const w = clamp(p.risk, 0, 30) / 30;
  const why = right === 'life' ? 'Elevated, not hypertension. No drug helps at this level; the job is to stop it climbing.' : right === 'two' ? `${p.s}/${p.d} is stage 2. One drug rarely closes a gap this size: start two classes, best in one pill.` : right === 'one' ? `Stage 1 with ${p.cvd ? 'cardiovascular disease' : p.dm ? 'diabetes' : p.ckd ? 'kidney disease' : `a PREVENT risk of ${p.risk.toFixed(1)}%, at or above 7.5%`}: drug now, because the benefit per person treated is large enough. Some high-risk people in stage 1 start with two.` : `Stage 1, no high-risk condition, PREVENT ${p.risk.toFixed(1)}%: under 7.5%. Lifestyle first, with a date to decide.`;
  return (
    <Frame id="start-or-wait" title="Start a drug, or wait?" sub="New person each time, average confirmed at home. The 10-year risk is worked out with the published PREVENT base equations (total cardiovascular disease)." src={['hm-cases25', 'hm-prevent', 'hm-aha25']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="rounded-2xl border p-3"><div className="flex items-baseline justify-between gap-2"><span className="font-semibold">{p.name}, {p.age}</span><span className="text-2xl font-bold tabular-nums">{p.s}/{p.d}</span></div>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">{(flags.length ? flags : ['No other condition']).map((f) => <span key={f} className="rounded-full bg-muted px-2 py-1">{f}</span>)}<span className="rounded-full bg-muted px-2 py-1">Cholesterol {p.tc}, HDL {p.hdl} mg/dL</span><span className="rounded-full bg-muted px-2 py-1">eGFR {p.egfr}</span></div></div>
          <svg viewBox="0 0 360 84" className="h-auto w-full" role="img" aria-label="Ten-year risk"><title>{p.cvd ? 'Risk score not used after a heart attack' : `PREVENT ten-year risk ${p.risk.toFixed(1)} percent`}</title>
            <text x={16} y={14} fontSize={11} fill="currentColor">{p.cvd ? 'PREVENT is not used: already has disease' : `10-year risk, heart disease, stroke or heart failure: ${p.risk.toFixed(1)}%`}</text>
            <rect x={16} y={32} width={328} height={16} rx={8} fill="currentColor" fillOpacity={0.12} />{!p.cvd && <rect x={16} y={32} width={Math.max(4, 328 * w)} height={16} rx={8} fill={p.risk >= 7.5 ? RED : GREEN} />}
            <line x1={98} x2={98} y1={26} y2={56} stroke="currentColor" strokeWidth={2} /><text x={98} y={70} textAnchor="middle" fontSize={10} fill="currentColor">7.5%</text><text x={16} y={70} fontSize={10} fill="currentColor">0</text><text x={344} y={70} textAnchor="end" fontSize={10} fill="currentColor">30%</text></svg>
        </div>
        <div className="min-w-0 space-y-3">
          <Guess<Plan> q={q} ask="First step, US 2025?" right={right} options={PLANS} />
          {q.guess && <Verdict tone={q.guess === right ? 'ok' : 'warn'} title={`${US_NAME[g]}. ${PLANS.find((x) => x.v === right)?.l ?? ''}`}>{why}</Verdict>}
          {q.guess && (right === 'wait' || right === 'life') && !later && <Button variant="outline" onClick={() => setLater(true)}><Play className="h-4 w-4" /> Go to 5 months later</Button>}
          {later && <Verdict tone={lg === 'stage1' || lg === 'stage2' ? 'warn' : 'ok'} title={`Five months later: ${p.later[0]}/${p.later[1]}`}>{lg === 'stage1' || lg === 'stage2' ? 'Still 130/80 or more after a fair try: add a drug now and keep the lifestyle. This was never a failure of will.' : 'Under 130/80 without a drug. Keep going, and check again in 3 to 6 months: pressure creeps back when habits do.'}</Verdict>}
          <Next onClick={() => { q.next(); setLater(false); }}>Next person</Next>
          <p className="text-xs text-muted-foreground">PREVENT covers ages 30 to 79 without cardiovascular disease. Which drug: <Go id="bp-drugs">blood pressure drugs</Go>. The five-month result is a teaching model.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. lifestyle ───────────── */
function LifestyleStack() {
  const [ids, setIds] = useState<Life[]>(['dash', 'sodium']); const [s0, setS0] = useState(146); const flip = (x: Life) => setIds((v) => (v.includes(x) ? v.filter((q) => q !== x) : [...v, x])); const [lo, hi] = lifeRange(ids); const ds = dashSodium(s0); const both = ids.length === 2 && ids.includes('dash') && ids.includes('sodium');
  const on = LIFE.filter((l) => ids.includes(l.id)); const W = 360; const top = 24; const H = top + Math.max(1, on.length) * 24 + 40; const sx = (v: number) => 130 + (v / 50) * 215; const strata = [120, 135, 145, 155]; const names = ['under 130', '130s', '140s', '150 up']; const cur = s0 < 130 ? 0 : s0 < 140 ? 1 : s0 < 150 ? 2 : 3;
  return (
    <Frame id="lifestyle-stack" title="What each change is worth" sub="Trial averages for systolic pressure in people with hypertension. Falls do not simply add: the answer lies between the best single item and the plain sum." src={['hm-cases25', 'hm-dash']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Changes">{LIFE.map((l) => <Chip key={l.id} on={ids.includes(l.id)} onClick={() => flip(l.id)}>{l.name}</Chip>)}</div>
          <Slider label="Starting systolic" value={s0} min={120} max={170} unit=" mmHg" onChange={setS0} />
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Fall in systolic pressure"><title>{`Expected fall ${lo} to ${hi}`}</title>
            {[0, 10, 20, 30, 40, 50].map((v) => <g key={v}><line x1={sx(v)} x2={sx(v)} y1={top - 6} y2={H - 20} stroke="currentColor" strokeOpacity={0.14} /><text x={sx(v)} y={H - 6} textAnchor="middle" fontSize={10} fill="currentColor">{v}</text></g>)}<text x={6} y={12} fontSize={10} fill="currentColor">Fall in systolic, mmHg</text>
            {on.map((l, i) => <g key={l.id}><text x={124} y={top + i * 24 + 12} textAnchor="end" fontSize={10} fill="currentColor">{l.name.split(',')[0].replace('Potassium salt in place of table salt', 'Potassium salt').replace('More potassium from food', 'More potassium').replace('Isometric exercise (handgrip)', 'Handgrip')}</text><rect x={sx(0)} y={top + i * 24 + 3} width={sx(l.lo) - sx(0)} height={11} rx={3} fill={`hsl(${l.hue} 60% 48%)`} /><rect x={sx(l.lo)} y={top + i * 24 + 3} width={Math.max(1.5, sx(l.hi) - sx(l.lo))} height={11} rx={2} fill={`hsl(${l.hue} 60% 48%)`} fillOpacity={0.4} /></g>)}
            {on.length > 0 && <g><text x={124} y={H - 30} textAnchor="end" fontSize={11} fontWeight={700} fill="currentColor">Together</text><rect x={sx(0)} y={H - 40} width={sx(lo) - sx(0)} height={14} rx={3} fill="hsl(var(--primary))" /><rect x={sx(lo)} y={H - 40} width={Math.max(2, sx(hi) - sx(lo))} height={14} fill="hsl(var(--primary))" fillOpacity={0.35} /></g>}
          </svg>
          <div className="grid grid-cols-2 gap-2"><Stat label="Expected fall" value={on.length ? (both ? `${ds.both}` : lo === hi ? `${lo}` : `${lo} to ${hi}`) : '0'} /><Stat label="Systolic after" value={both ? `${Math.round(s0 - ds.both)}` : lo === hi ? `${s0 - lo}` : `${s0 - hi} to ${s0 - lo}`} tone={STAGE_COLOR[usStage(both ? s0 - ds.both : s0 - lo, 70)]} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          {both && <Verdict tone="ok" title={`Tested together: ${ds.both} mmHg`}>DASH and low sodium were tried as a pair. At this starting pressure sodium alone gave {ds.sodium}, DASH alone {ds.dash}, both {ds.both}. {ds.both < ds.sodium + ds.dash ? 'Less than the sum.' : 'More than the sum.'}</Verdict>}
          <figure><Plot h={190} x={[0, 4]} y={[0, 22]} yTicks={[0, 5, 10, 15, 20]} yLabel="fall, mmHg" xLabel="starting systolic" title="DASH-Sodium trial by starting systolic pressure" pad={{ l: 38, r: 8, t: 10, b: 46 }}>
            {(sx2, sy2) => <g>{strata.map((q, i) => { const r = dashSodium(q); return <g key={q} opacity={i === cur ? 1 : 0.55}>{([[r.sodium, 205], [r.dash, 140], [r.both, 275]] as [number, number][]).map(([v, h], j) => <rect key={h} x={sx2(i + 0.12 + j * 0.26)} y={sy2(v)} width={sx2(0.24) - sx2(0)} height={sy2(0) - sy2(v)} rx={2} fill={`hsl(${h} 60% 50%)`} />)}<text x={sx2(i + 0.5)} y={sy2(0) + 14} textAnchor="middle" fontSize={10} fontWeight={i === cur ? 700 : 400} fill="currentColor">{names[i]}</text></g>; })}</g>}
          </Plot><Key items={[{ label: 'low sodium', hue: 205 }, { label: 'DASH', hue: 140 }, { label: 'both', hue: 275 }]} /></figure>
          <p className="text-xs text-muted-foreground">DASH-Sodium: 412 adults on study diets; low sodium was about 1,150 mg a day. Home cooking and eating out make that hard to match.</p>
          {on.length > 0 && <Bullets items={on.map((l) => `${l.name}: ${l.dose}`)} />}
          {(ids.includes('salt') || ids.includes('potassium')) && <Verdict tone="warn" title="Check the kidneys and the drug list first">Added potassium can be dangerous with reduced kidney function, an ACE inhibitor, an ARB or spironolactone. Measure potassium.</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. lower goal: benefit and harm ───────────── */
function GoalBenefit() {
  const [id, setId] = useState<Trial>('sprint'); const [y, setY] = useState(3); const [h, setH] = useState(0); const t = TRIALS.find((x) => x.id === id) ?? TRIALS[0]; const k = Math.min(h, Math.max(0, t.harms.length - 1)); const harm = t.harms[k];
  const low = Math.round(per1000(t.low, t.years, y)), std = Math.round(per1000(t.std, t.years, y)); const hl = harm ? Math.round(per1000(harm.low, t.years, y)) : 0, hs = harm ? Math.round(per1000(harm.std, t.years, y)) : 0;
  return (
    <Frame id="goal-benefit" title="A lower goal, in 1,000 people" sub="What four large trials found when half the people aimed lower. Move the years." src={['hm-sprint', 'hm-step', 'hm-esprit', 'hm-bproad']}>
      <Segmented<Trial> value={id} label="Trial" options={TRIALS.map((x) => ({ v: x.id, l: x.name }))} onChange={(v) => { setId(v); setH(0); }} />
      <p className="my-2 text-sm">{t.who}. Systolic goal {t.goals}, for a median of {t.years} years. Hazard ratio {t.hr}.</p>
      <Slider label="Years of treatment" value={y} min={0.5} max={5} step={0.5} unit=" years" onChange={setY} hint={y > t.years + 0.5 ? 'Longer than the trial ran: extended at the same yearly rate.' : 'Rates taken as steady over the trial.'} />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0"><h4 className="mb-1 text-sm font-semibold">Benefit: {t.event}</h4><Crowd n={1000} title={`${std - low} of 1,000 avoid an event`} groups={[{ count: low, label: 'have an event even with the lower goal', hue: 350 }, { count: Math.max(0, std - low), label: 'avoid one thanks to the lower goal', hue: 150 }]} /><p className="mt-1 text-sm">Treat {std > low ? Math.round(1000 / (std - low)) : 'more than 1,000'} people for {y} years to spare one.</p></div>
        <div className="min-w-0"><h4 className="mb-1 text-sm font-semibold">Harm</h4>{harm ? <><div className="mb-2 flex flex-wrap gap-1.5">{t.harms.map((x, i) => <Chip key={x.name} on={i === k} onClick={() => setH(i)}>{x.name}</Chip>)}</div><Crowd n={1000} title={`${hl - hs} more of 1,000 have ${harm.name}`} groups={[{ count: hs, label: `have ${harm.name} with the usual goal`, hue: 212 }, { count: Math.max(0, hl - hs), label: 'more with the lower goal', hue: 38 }]} /></> : null}<p className="mt-1 text-sm">{t.harmNote}</p></div>
      </div>
      <div className="mt-3"><Verdict tone="info" title="What the guidelines made of it">US 2025: under 130/80 for all adults, with under 120 systolic encouraged. Europe 2024: 120 to 129 if tolerated. These trials measured pressure carefully, after quiet rest. A hurried office 118 is not a trial 118, and people with symptoms on standing were usually left out.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 9. one child on the band ───────────── */
function ChildBp() {
  const [sex, setSex] = useState<Sex>('boy'); const [age, setAge] = useState(8); const [col, setCol] = useState(3); const [p, setP] = useState<[number, number]>([118, 72]); const [part, setPart] = useState<'s' | 'd'>('s'); const [kg, setKg] = useState(28); const [drug, setDrug] = useState('lis');
  const cmAt = (a: number) => { const r = heightRange(a, sex); const f = [0, 0.18, 0.55, 1][Math.min(3, col)]; return col <= 3 ? r[0] + (r[1] - r[0]) * f : r[1] + (r[2] - r[1]) * [0.45, 0.82, 1][col - 4]; };
  const cm = cmAt(age); const c = kidCuts(age, sex, cm); const st = kidStage(age, sex, cm, ...p); const alarm = kidAlarm(age, sex, cm, ...p); const adult = age >= 13; const t = adult ? null : aapCuts(age, sex, cm); const i = part === 's' ? 0 : 1; const step = kidStep(st, 1, alarm);
  const ages = Array.from({ length: 17 }, (_, n) => n + 1); const line = (g: 'el' | 's1' | 's2') => ages.map((a) => [a, kidCuts(a, sex, cmAt(a))[g][i]] as [number, number]); const D = KID_DRUGS.find((x) => x.id === drug) ?? KID_DRUGS[0]; const dose = kidDose(D, kg); const f = (v: number) => (v < 10 ? Number(v.toFixed(1)) : Math.round(v));
  type V = { sex: Sex; age: number; col: number; p: [number, number]; kg: number };
  return (
    <Frame id="child-bp" title="Where does this child’s pressure sit?" sub="Under 13 the cut-offs move with age, sex and height (2017 AAP tables, built from children of normal weight). From 13 they are the adult numbers." src={['hm-aap17', 'hm-afpped', 'hm-indped']}>
      <Presets<V> items={[{ l: 'Tall boy of 8', v: { sex: 'boy', age: 8, col: 5, p: [118, 72], kg: 32 } }, { l: 'Small girl of 5', v: { sex: 'girl', age: 5, col: 0, p: [116, 70], kg: 16 } }, { l: 'Teen of 15', v: { sex: 'girl', age: 15, col: 3, p: [134, 78], kg: 82 } }, { l: 'Boy of 3, very high', v: { sex: 'boy', age: 3, col: 2, p: [140, 92], kg: 14 } }]} onPick={(v) => { setSex(v.sex); setAge(v.age); setCol(v.col); setP(v.p); setKg(v.kg); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Segmented<'s' | 'd'> value={part} label="Draw" options={[{ v: 's', l: 'Systolic' }, { v: 'd', l: 'Diastolic' }]} onChange={setPart} />
          <Plot h={250} x={[1, 17]} y={part === 's' ? [80, 160] : [40, 105]} xTicks={[1, 3, 5, 7, 9, 11, 13, 15, 17]} yTicks={part === 's' ? [80, 100, 120, 130, 140, 160] : [40, 60, 80, 90, 100]} xLabel="Age, years" yLabel={part === 's' ? 'Systolic, mmHg' : 'Diastolic, mmHg'} title="Blood pressure cut-offs by age">
            {(sx, sy) => { const top = part === 's' ? 160 : 105, bot = part === 's' ? 80 : 40; const L: ['el' | 's1' | 's2', string][] = [['el', AMBER], ['s1', 'hsl(22 88% 50%)'], ['s2', RED]]; const area = (g: 'el' | 's1' | 's2', col2: string) => <path key={g} d={`${pathOf(line(g), sx, sy)}L${sx(17)},${sy(top)}L${sx(1)},${sy(top)}Z`} fill={col2} fillOpacity={0.16} />; const v = clamp(p[i], bot, top);
              return <g><rect x={sx(1)} y={sy(top)} width={sx(17) - sx(1)} height={sy(bot) - sy(top)} fill={GREEN} fillOpacity={0.08} />{L.map(([g, q]) => area(g, q))}{L.map(([g, q]) => <path key={`l${g}`} d={pathOf(line(g), sx, sy)} fill="none" stroke={q} strokeWidth={2} />)}<line x1={sx(13)} x2={sx(13)} y1={sy(top)} y2={sy(bot)} stroke="currentColor" strokeDasharray="3 3" /><text x={sx(13) + 3} y={sy(bot) - 5} fontSize={10} fill="currentColor">adult numbers</text><text x={sx(3)} y={sy(bot) - 5} fontSize={10} fill="currentColor">percentiles</text><circle cx={sx(age)} cy={sy(v)} r={7} fill="hsl(var(--primary))" stroke="hsl(var(--card))" strokeWidth={2} /></g>; }}
          </Plot>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs"><span style={{ color: AMBER }}>■ elevated from</span><span style={{ color: 'hsl(22 88% 50%)' }}>■ stage 1 from</span><span style={{ color: RED }}>■ stage 2 from</span></div>
          <div className="grid grid-cols-3 gap-2"><Stat label="Elevated from" value={`${c.el[0]}/${c.el[1]}`} /><Stat label="Stage 1 from" value={`${c.s1[0]}/${c.s1[1]}`} /><Stat label="Stage 2 from" value={`${c.s2[0]}/${c.s2[1]}`} /></div>
          {t && <p className="text-xs text-muted-foreground">Table: 90th {t.s90}/{t.d90}, 95th {t.s95}/{t.d95}, 95th + 12 = {t.s95 + 12}/{t.d95 + 12}. Where the adult number (120/80, 130/80, 140/90) is lower, it wins.</p>}
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented<Sex> value={sex} label="Sex" options={[{ v: 'boy', l: 'Boy' }, { v: 'girl', l: 'Girl' }]} onChange={setSex} />
          <Slider label="Age" value={age} min={1} max={17} unit=" years" onChange={setAge} hint="Slide it: the same reading means less as the child grows." />
          {!adult && <Slider label="Height percentile" value={col} min={0} max={6} onChange={setCol} hint={`${HT_PCT[col]}th percentile, about ${Math.round(cm)} cm at this age`} />}
          <div className="grid grid-cols-2 gap-3"><Slider label="Systolic" value={p[0]} min={80} max={190} onChange={(v) => setP([v, Math.min(p[1], v - 15)])} /><Slider label="Diastolic" value={p[1]} min={40} max={125} onChange={(v) => setP([Math.max(p[0], v + 15), v])} /></div>
          <Verdict tone={alarm ? 'stop' : st === 'normal' ? 'ok' : st === 'elevated' ? 'info' : st === 'stage1' ? 'warn' : 'stop'} title={`${US_NAME[st]}${st === 'normal' || st === 'elevated' ? '' : ' range'}: ${KID_STEP[step].toLowerCase()}`}>{alarm ? 'More than 30 above the 95th percentile, or over 180/120 in a teenager: emergency care even if the child looks well.' : st === 'normal' ? 'Measure once a year from age 3, and at every visit with obesity, kidney disease, diabetes, an aortic arch problem or a drug that raises pressure.' : 'One visit never makes the diagnosis. Repeat by ear, right arm, right cuff, and average. Three visits in the stage 1 range, or stage 2 confirmed within a week, make the diagnosis.'}</Verdict>
          <div className="rounded-2xl border p-3"><div className="mb-2 text-sm font-semibold">If a drug is needed: starting dose by weight</div><div className="mb-2 flex flex-wrap gap-1.5">{KID_DRUGS.map((x) => <Chip key={x.id} on={x.id === drug} onClick={() => setDrug(x.id)}>{x.name.split(' (')[0]}</Chip>)}</div><Slider label="Weight" value={kg} min={8} max={100} unit=" kg" onChange={setKg} />
            <div className="mt-2 grid grid-cols-2 gap-2"><Stat label={`Start, a day (${D.start[0]} mg/kg)`} value={`${f(dose.start)} mg`} /><Stat label={`Top, a day (${D.top[0]} mg/kg)`} value={`${f(dose.top)} mg`} /></div><p className="mt-2 text-xs text-muted-foreground">{D.kind}, from {D.from}. Start never above {D.start[1]} mg, top never above {D.top[1]} mg. {dose.startCap ? 'The cap applies here. ' : ''}Step up every 2 to 4 weeks. {D.watch}{/^(lis|los)$/.test(D.id) && age < 6 ? ' This child is under the label’s 6 years.' : ''} Amlodipine is dosed flat: 2.5 to 5 mg once a day at 6 to 17 years.</p></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. visits over months ───────────── */
function ChildVisits() {
  const [seed, setSeed] = useState(0); const [at, setAt] = useState(0); const [g, setG] = useState<KidStep | null>(null); const [score, setScore] = useState([0, 0]); const kid = useMemo(() => kidCourse(seed), [seed]); const i = Math.min(at, kid.visits.length - 1); const v = kid.visits[i]; const end = i === kid.visits.length - 1;
  const opts = useMemo(() => { const all: KidStep[] = ['year', 'weeks', 'six', 'week', 'three', 'limbsSix', 'abpm', 'treat']; const near = all.filter((x) => x !== v.step); const a = [v.step, near[(seed + i) % near.length], near[(seed + i + 2) % near.length], near[(seed + i + 5) % near.length]]; return a.sort((x, y) => all.indexOf(x) - all.indexOf(y)); }, [v.step, seed, i]);
  const span = Math.max(3, v.month * 1.2); const cut = kid.cuts; const y1 = Math.max(cut.s2[0] + 14, ...kid.visits.map((q) => q.s + 4)); const flat = (n: string, val: number, hue: number) => ({ name: n, pts: [[0, val], [span, val]] as [number, number][], hue, dash: true });
  return (
    <Frame id="child-bp-visits" title="Three visits, one diagnosis" sub="A new child each time. Name the next step, then let the weeks or months pass." src={['hm-indped', 'hm-duke', 'hm-afpped']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <p className="text-sm"><b>{kid.name}</b>, {kid.age}-year-old {kid.sex}{kid.age < 13 ? `, height at the ${HT_PCT[kid.col]}th percentile` : ''}. {kid.note}</p>
          <Trend title="Systolic pressure at each visit" x={[0, span]} y={[cut.el[0] - 20, y1]} xLabel="months from the first visit" yLabel="systolic, mmHg" series={[flat('e', cut.el[0], 38), flat('1', cut.s1[0], 22), flat('2', cut.s2[0], 350), { name: 'bp', pts: kid.visits.slice(0, i + 1).map((q) => [q.month, q.s]), hue: 246, dots: true }]} />
          <Key items={[{ label: `elevated ${cut.el[0]}/${cut.el[1]}`, hue: 38, dash: true }, { label: `stage 1 ${cut.s1[0]}/${cut.s1[1]}`, hue: 22, dash: true }, { label: `stage 2 ${cut.s2[0]}/${cut.s2[1]}`, hue: 350, dash: true }]} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex items-baseline justify-between gap-2"><span className="text-sm">Visit {i + 1}{v.month ? `, ${v.month < 1 ? `${Math.round(v.month * 4)} week${v.month * 4 > 1.4 ? 's' : ''}` : `${Number(v.month.toFixed(1))} months`} in` : ''}: average by ear <b className="text-lg tabular-nums">{v.s}/{v.d}</b></span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{score[0]} of {score[1]} right</span></div>
          <div className="grid gap-1.5" role="group" aria-label="Next step">{opts.map((o) => <Chip key={o} on={g === o} disabled={!!g} tone={g ? (o === v.step ? 'right' : o === g ? 'wrong' : undefined) : undefined} onClick={() => { if (g) return; setG(o); setScore(([a, b]) => [a + (o === v.step ? 1 : 0), b + 1]); }}>{KID_STEP[o]}</Chip>)}</div>
          {g && <Verdict tone={g === v.step ? 'ok' : 'warn'} title={`${US_NAME[v.stage]}, ${['first', 'second', 'third'][Math.min(2, v.nth - 1)]} time: ${KID_STEP[v.step].toLowerCase()}`}>{v.stage === 'normal' ? 'It came down on its own. This is why one visit never makes the diagnosis.' : v.step === 'abpm' ? 'A year of elevated readings: now the monitor shows what happens at school and asleep.' : v.step === 'treat' ? (v.stage === 'stage1' ? 'Stage 1 at three visits is hypertension. First tests: urinalysis, electrolytes, creatinine, lipids; kidney ultrasound under 6 years or if urine or kidney function is off; heart echo before a drug.' : 'Stage 2 twice needs no third visit. Search for a cause, echo, start treatment or have the specialist see the child within a week.') : 'Arm and leg pressures look for a narrow aorta: the leg should read 10 to 20 mmHg higher.'}</Verdict>}
          {g && (end ? <Next onClick={() => { setSeed((s) => s + 1); setAt(0); setG(null); }}>Next child</Next> : <Button variant="soft" onClick={() => { setAt(i + 1); setG(null); }}><Play className="h-4 w-4" /> Let the time pass</Button>)}
          <p className="text-xs text-muted-foreground">Any visit with symptoms (headache with vomiting, seizure, vision change, heart failure) or a pressure 30 above the 95th percentile goes to emergency care.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. the hunt for a cause ───────────── */
function HuntOne({ q }: { q: ReturnType<typeof useQuiz<CauseId>> }) {
  const { c, age, opts } = useMemo(() => huntCase(q.seed), [q.seed]); const [looked, setLooked] = useState<string[]>([]); const [last, setLast] = useState<string | null>(null); const found = Object.keys(c.finds).filter((k) => looked.includes(k)); const marks = Object.fromEntries((q.guess ? Object.keys(c.finds) : found).map((k) => [k, 0.8]));
  const look = (id: string) => { setLast(id); setLooked((v) => (v.includes(id) ? v : [...v, id])); };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="min-w-0"><p className="mb-2 text-sm"><b>{age} years old, stage 2 on repeat.</b> {c.story}</p><BodyMap age={age < 13 ? 'child' : 'adult'} title="Tap where you want to look, listen or feel" marks={marks} chosen={last ? [last] : []} onPick={look} /></div>
      <div className="min-w-0 space-y-3">
        <div className="min-h-[3.5rem] rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">{last ? <><b className="capitalize">{REGION_NAME[last]}:</b> {c.finds[last] ?? 'nothing unusual.'}</> : 'Tap a body part. Useful places: legs for pulses, belly for a whoosh, back and armpits for skin, neck, face, nose and mouth, palms, ankles.'}</div>
        {found.length > 0 && <Bullets items={found.map((k) => c.finds[k])} />}
        <p className="text-xs text-muted-foreground">{looked.length} places examined, {found.length} of {Object.keys(c.finds).length} finding{Object.keys(c.finds).length > 1 ? 's' : ''} found.</p>
        <Guess<CauseId> q={q} ask="Most likely cause?" right={c.id} options={opts.map((o) => ({ v: o.id, l: o.name }))} />
        {q.guess && <Verdict tone={q.guess === c.id ? 'ok' : 'warn'} title={c.name}>{c.why} First test: {c.test}.<span className="mt-1 block">{Object.values(c.finds).join(' ')}</span></Verdict>}
      </div>
    </div>
  );
}
function SecondaryHunt() {
  const q = useQuiz<CauseId>(1);
  return <Frame id="secondary-hunt" title="Hunt for the cause" sub="Under 6 years a hidden cause is likelier than not, and most often the kidney. Examine the child, then decide." src={['hm-afpped', 'hm-merck']}><HuntOne key={q.seed} q={q} /><div className="mt-3"><Next onClick={q.next}>Next child</Next></div></Frame>;
}

// Hypertension: measuring, staging, children.
export const TOOLS_HM: Record<string, () => ReactElement> = {
  'cuff-lab': () => <CuffLab />,
  'korotkoff': () => <Korotkoff />,
  'home-week': () => <HomeWeek />,
  'abpm-reader': () => <AbpmReader />,
  'stage-map': () => <StageMap />,
  'start-or-wait': () => <StartOrWait />,
  'lifestyle-stack': () => <LifestyleStack />,
  'goal-benefit': () => <GoalBenefit />,
  'child-bp': () => <ChildBp />,
  'child-bp-visits': () => <ChildVisits />,
  'secondary-hunt': () => <SecondaryHunt />,
};
