/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Pause, Play, Plus, RotateCcw, Shuffle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict, type Tone } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Trend, Key } from '@/components/care/Trend';
import { YearRing } from '@/components/care/YearRing';
import { Crowd } from '@/components/care/Crowd';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BEST_PAGE, CLS, DS_RULES, FEV_KINDS, HU_MAX, LIFE, MILES, NIGHTS, PAGE_FACTS, SCD_ALWAYS, TUBE_ACTS, ageWord, allele, cells, cfDue, cftr, clamp, commas, dopAt, doppler, dsAudit, enzymes, fevRun, hours, huCount, huDose, huPatient, huRule, huStart, inSpan, lifeAge, lifeX, net, opening, pageMinutes, reached, round, scdAudit, scdRules, sickled, sweatBand, sweatOf, tcdBand, tshRun, tubeAct, tubeCall, waveMean,
  type AuditCase, type Cls, type FevKind, type Geno, type HuMove, type HuVisit, type Mods, type Organ, type Rule, type Tcd, type TshAct, type TubeAct, type TubeCall, type TubeKind,
} from '@/lib/clinical/cc';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
const BLUE = 'hsl(212 75% 52%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone, label }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong'; label?: string }) {
  return <button type="button" aria-pressed={on} aria-label={label} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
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
const PlayBar = ({ c, label = 'Play' }: { c: ReturnType<typeof useClock>; label?: string }) => (
  <div className="flex flex-wrap gap-2">
    <Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {label}</>}</Button>
    <Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
  </div>
);
const Next = ({ onClick, children = 'Next patient' }: { onClick: () => void; children?: ReactNode }) => <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {children}</Button>;
const press = (f: () => void) => ({ role: 'button', tabIndex: 0, onClick: f, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } } });

/* ───────────── 1a. the net round one child ───────────── */
function CareMap() {
  const [seed, setSeed] = useState(1); const n = useMemo(() => net(seed), [seed]);
  const [pick, setPick] = useState<string>('p-page'); const [flags, setFlags] = useState<string[]>([]); const [shown, setShown] = useState(false); const [tally, setTally] = useState({ ok: 0, all: 0 });
  const [fx, setFx] = useState({ day: false, list: false, nurse: false });
  const cols: Record<string, { x: number; ys: (i: number, c: number) => number }> = { clinic: { x: 62, ys: (i, c) => 96 + i * (170 / Math.max(1, c - 1)) }, drug: { x: 298, ys: (i, c) => 96 + i * (170 / Math.max(1, c - 1)) }, people: { x: 0, ys: () => 29 }, device: { x: 0, ys: (i) => 326 + Math.floor(i / 3) * 34 } };
  const pos = useMemo(() => {
    const out: Record<string, [number, number]> = {};
    (['clinic', 'drug', 'people', 'device'] as const).forEach((k) => { const xs = n.nodes.filter((d) => d.kind === k); xs.forEach((d, i) => { out[d.id] = [k === 'clinic' || k === 'drug' ? cols[k].x : [62, 180, 298][i % 3], cols[k].ys(i, xs.length)]; }); });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  const node = n.nodes.find((d) => d.id === pick) ?? n.nodes[0]; const faults = n.nodes.filter((d) => d.fault); const h = hours(n, fx); const h0 = hours(n, { day: false, list: false, nurse: false });
  const found = faults.filter((f) => flags.includes(f.id)).length; const wrong = flags.filter((f) => !faults.some((x) => x.id === f)).length;
  const next = () => { setSeed((s) => s + 1); setFlags([]); setShown(false); setPick('p-page'); setFx({ day: false, list: false, nurse: false }); };
  const bar = [{ l: 'care at home', v: h.direct, c: 'hsl(325 60% 52%)' }, { l: 'coordination', v: h.coord, c: 'hsl(38 85% 48%)' }, { l: 'visits and travel', v: h.travel, c: 'hsl(212 70% 52%)' }]; const top = Math.max(30, h0.all + 2);
  let x = 6;
  return (
    <Frame id="care-map" title="The net round one child" sub="A made-up child each time. Tap each part, read it, and flag what is wrong. Then see what changes would give the family back." src={['cc-aap-cmc', 'cc-kuo', 'cc-walsh', 'cc-mosquera']}>
      <p className="mb-2 text-sm"><span className="font-semibold">{n.name}, {n.age} years, {n.kg} kg.</span> {n.clinics} clinics, {n.drugs} regular drugs. <span className="text-muted-foreground">{faults.length} faults are hidden here.</span></p>
      <svg viewBox="0 0 360 378" className="h-auto w-full" role="group" aria-label={`Care net of ${n.name}`}>
        <title>{`Clinics on the left, drugs on the right, people above and devices below ${n.name}`}</title>
        {[['people', 180, 8], ['clinics', 62, 72], ['drugs', 298, 72], ['devices', 180, 306]].map(([t, tx, ty]) => <text key={String(t)} x={Number(tx)} y={Number(ty)} textAnchor="middle" fontSize={10} className="fill-current text-muted-foreground">{t}</text>)}
        {n.edges.map(([a, b, hue], i) => { const [ax, ay] = pos[a] ?? [180, 180], [bx, by] = pos[b] ?? [180, 180]; const on = a === node.id || b === node.id; const mx = 180, my = (ay + by) / 2; return <path key={`${a}-${b}-${i}`} d={`M${ax + 52},${ay}Q${mx},${my} ${by > 300 ? bx : bx - 52},${by > 300 ? by - 12 : by}`} fill="none" stroke={`hsl(${hue} 60% 50%)`} strokeWidth={on ? 3 : 1.6} strokeOpacity={on ? 1 : 0.45} />; })}
        {n.nodes.filter((d) => d.kind === 'people').map((d) => { const [px, py] = pos[d.id]; return <line key={d.id} x1={px} y1={py + 12} x2={180} y2={150} stroke="hsl(325 60% 55%)" strokeOpacity={0.35} strokeDasharray="3 3" />; })}
        <circle cx={180} cy={180} r={30} fill="hsl(var(--card))" stroke="hsl(325 60% 55%)" strokeWidth={2.5} />
        <circle cx={180} cy={170} r={7} fill="hsl(325 60% 55%)" /><path d="M168,194q0,-15 12,-15t12,15z" fill="hsl(325 60% 55%)" />
        <text x={180} y={222} textAnchor="middle" fontSize={11} fontWeight={700} className="fill-current" stroke="hsl(var(--card))" strokeWidth={4} strokeLinejoin="round" style={{ paintOrder: 'stroke' }}>{n.name}</text>
        {n.nodes.map((d) => { const [px, py] = pos[d.id]; const fl = flags.includes(d.id); const bad = shown && d.fault; return (
          <g key={d.id} {...press(() => setPick(d.id))} aria-label={`${d.name}${fl ? ', flagged' : ''}`} className="cursor-pointer">
            <rect x={px - 54} y={py - 13} width={108} height={26} rx={9} fill="hsl(var(--card))" stroke={bad ? RED : fl ? AMBER : `hsl(${d.hue} 55% 52%)`} strokeWidth={d.id === node.id || fl || bad ? 2.6 : 1.3} />
            <text x={px} y={py + 4} textAnchor="middle" fontSize={10.5} fontWeight={d.id === node.id ? 700 : 400} className="fill-current">{d.name}</text>
            {(fl || bad) && <g><circle cx={px + 50} cy={py - 12} r={7} fill={bad ? RED : AMBER} /><text x={px + 50} y={py - 8} textAnchor="middle" fontSize={10} fontWeight={700} fill="hsl(0 0% 100%)">!</text></g>}
          </g>
        ); })}
      </svg>
      <div className="mt-2 rounded-xl border p-3 text-sm" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{node.name}</span><Chip on={flags.includes(node.id)} disabled={shown} onClick={() => setFlags((f) => (f.includes(node.id) ? f.filter((y) => y !== node.id) : [...f, node.id]))}>{flags.includes(node.id) ? 'Flagged' : 'Flag this'}</Chip></div>
        <p className="mt-1">{node.text}</p>
        {shown && (node.fault ? <p className="mt-1 text-rose-700 dark:text-rose-300"><b>Fault.</b> {node.fault} <b>Fix:</b> {node.fix}</p> : <p className="mt-1 text-emerald-700 dark:text-emerald-300">Nothing wrong here.</p>)}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => { if (!shown) { setShown(true); setTally((t) => ({ ok: t.ok + found, all: t.all + faults.length })); } }} disabled={shown}>Check my flags</Button>
        <Next onClick={next}>Next child</Next>
        <span className="text-xs text-muted-foreground" aria-live="polite">{tally.ok} of {tally.all} faults found</span>
      </div>
      {shown && <div className="mt-3"><Verdict tone={found === faults.length && !wrong ? 'ok' : 'warn'} title={`${found} of ${faults.length} found${wrong ? `, ${wrong} false alarm${wrong > 1 ? 's' : ''}` : ''}`}><ul className="list-disc space-y-1 pl-5">{faults.map((f) => <li key={f.id}><b>{f.name}.</b> {f.fix}</li>)}</ul></Verdict></div>}
      <h4 className="mb-1 mt-4 text-sm font-semibold">Hours a week for this family: {h.all}</h4>
      <svg viewBox="0 0 360 62" className="h-auto w-full" role="img" aria-label={`${h.all} hours a week`}>
        <title>{`${h.all} hours a week, before any change ${h0.all}`}</title>
        {bar.map((b) => { const w = (b.v / top) * 348; const g = <g key={b.l}><rect x={x} y={14} width={Math.max(1, w)} height={20} fill={b.c} />{w > 18 && <text x={x + w / 2} y={28} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="hsl(0 0% 100%)">{b.v}</text>}</g>; x += w; return g; })}
        <line x1={6 + (h0.all / top) * 348} x2={6 + (h0.all / top) * 348} y1={8} y2={40} stroke="currentColor" strokeDasharray="2 2" /><text x={Math.min(352, 6 + (h0.all / top) * 348)} y={50} textAnchor="end" fontSize={10} className="fill-current text-muted-foreground">at the start, {h0.all}</text>
        <rect x={6 + (13 / top) * 348} y={37} width={(4 / top) * 348} height={4} rx={2} fill="currentColor" fillOpacity={0.5} /><text x={6 + (13 / top) * 348} y={59} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">survey median, 13 to 17</text>
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{bar.map((b) => <span key={b.l} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: b.c }} />{b.l}</span>)}</div>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        <Toggle label="Clinics on one day" on={fx.day} onChange={(v) => setFx({ ...fx, day: v })} hint="fewer trips, some by video" />
        <Toggle label="One list, one owner" on={fx.list} onChange={(v) => setFx({ ...fx, list: v })} hint="less phoning and refilling" />
        <Toggle label="Nursing hours filled" on={fx.nurse} onChange={(v) => setFx({ ...fx, nurse: v })} hint="someone else does part of the care" />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The hours are a teaching model, sized to a national survey: 11 to 15 hours of direct care and 2 of coordination (medians). More in <Go id="caregivers">caregivers</Go>.</p>
    </Frame>
  );
}

/* ───────────── 1b. feeding tube ───────────── */
function TubeWall({ c }: { c: TubeCall }) {
  const old = c.weeks >= 12; const w = c.kind === 'out' ? 4 + 13 * opening(c.hours, c.weeks) : 17; const gap = old ? 0 : 14; const s = 150 + gap; const cx = 118; const inTube = c.kind !== 'out';
  const layer = (y: number, h: number, fill: string, k: string) => <g key={k}><rect x={8} y={y} width={cx - 8 - w / 2} height={h} fill={fill} /><rect x={cx + w / 2} y={y} width={226 - cx - w / 2} height={h} fill={fill} /></g>;
  return (
    <svg viewBox="0 0 360 236" className="h-auto w-full" role="img" aria-label="Belly wall and stomach in cross-section">
      <title>{`Tube tract ${c.weeks} weeks old, ${c.kind === 'out' ? `tube out for ${c.hours} hours` : 'tube in place'}`}</title>
      {layer(60, 14, c.kind === 'red' ? 'hsl(4 75% 58%)' : 'hsl(24 45% 66%)', 'skin')}{layer(74, 40, 'hsl(44 75% 72%)', 'fat')}{layer(114, 36, 'hsl(8 48% 52%)', 'muscle')}{layer(s, 14, 'hsl(345 50% 62%)', 'stomach')}
      {!old && <g><rect x={8} y={150} width={218} height={14} fill="hsl(205 60% 60% / .3)" /><text x={14} y={161} fontSize={10} className="fill-current">free space</text></g>}
      <path d={`M8,${s + 14}h218v${194 - s}q-109,34 -218,0z`} fill="hsl(345 40% 60% / .16)" stroke="hsl(345 50% 62%)" strokeWidth={2} />
      {old && <path d={`M${cx - w / 2},60V${s + 14}M${cx + w / 2},60V${s + 14}`} stroke="hsl(345 55% 42%)" strokeWidth={3} />}
      {inTube ? (
        <g><rect x={cx - 7} y={20} width={14} height={s} rx={5} fill="hsl(205 25% 88%)" stroke="hsl(205 30% 45%)" /><rect x={cx - 26} y={c.kind === 'leak' ? 44 : 52} width={52} height={7} rx={3} fill="hsl(205 40% 55%)" /><ellipse cx={cx} cy={s + 24} rx={c.kind === 'leak' ? 12 : 20} ry={c.kind === 'leak' ? 6 : 10} fill="hsl(205 60% 70% / .85)" stroke="hsl(205 40% 45%)" />
          {c.kind === 'blocked' && <rect x={cx - 5} y={80} width={10} height={26} rx={4} fill="hsl(30 45% 35%)" />}
          {c.kind === 'leak' && [0, 1, 2].map((i) => <ellipse key={i} cx={cx + 24 + i * 15} cy={56 + (i % 2) * 2} rx={5} ry={3} fill="hsl(45 70% 80%)" stroke="hsl(40 50% 55%)" />)}
          {c.kind === 'red' && <rect x={48} y={52} width={140} height={8} rx={4} fill="hsl(4 80% 55% / .55)" />}
        </g>
      ) : <g><path d={`M${cx},14v32M${cx - 6},22l6,-8l6,8`} stroke="currentColor" fill="none" strokeWidth={1.6} /><text x={cx + 12} y={30} fontSize={10} className="fill-current">out {c.hours} h</text><text x={cx + 12} y={50} fontSize={10} className="fill-current">opening {Math.round(opening(c.hours, c.weeks) * 100)}%</text></g>}
      <g fontSize={10} className="fill-current text-muted-foreground">{[['skin', 70], ['fat', 97], ['muscle', 135], ['stomach wall', s + 11], ['stomach', 202]].map(([t, y]) => <text key={String(t)} x={234} y={Number(y)}>{t}</text>)}</g>
      <text x={234} y={24} fontSize={11} fontWeight={700} fill={old ? GREEN : RED}>{old ? 'healed tract' : 'young tract'}</text><text x={234} y={38} fontSize={10} className="fill-current">{c.weeks} weeks</text>
    </svg>
  );
}
const TUBE_SAY: Record<TubeAct, { tone: Tone; t: string; b: string[] }> = {
  team: { tone: 'stop', t: 'Young tract: call the team that placed the tube', b: ['Nobody pushes a tube in blind: the stomach may have dropped away, and the tube would end in the belly.', 'Cover the opening, no feeds, bring the old tube.', 'Placement is confirmed by contrast before any feed.', 'Centers draw the line between 6 and 12 weeks. This tool uses 12.'] },
  replace: { tone: 'ok', t: 'Healed tract: put a tube in now', b: ['Aim for under 4 hours.', 'Same size first, then one size smaller. No force. If it will not pass, a clean smaller catheter keeps the way open: go to the hospital.', 'Fill the balloon with water, draw back stomach fluid, then feed.', 'No fluid or any doubt: no feeds until a contrast X-ray.'] },
  xray: { tone: 'warn', t: 'Small-bowel tube: hold the opening, replace under X-ray', b: ['The tip has to pass the stomach outlet, which nobody can do at the bedside.', 'A stomach tube of the same size can hold the opening. Do not feed through it.', 'Think of the missed feeds and drugs: sugar, fluids, seizure drugs by another way.'] },
  flush: { tone: 'info', t: 'Blocked: warm water, gentle push and pull', b: ['10 to 20 mL, again and again, over several minutes.', 'No force, no wire, no cola.', 'If it stays blocked, the tube is changed. In a young tract that is for the team.', 'Prevent it: flush before and after every feed and drug; ask for liquids.'] },
  fit: { tone: 'info', t: 'Leaking: look for the reason', b: ['Balloon water: is the full volume there?', 'Outer ring: does it sit loosely on the skin, not tight, not far away?', 'Feed too fast, constipation, cough, a fuller stomach than before?', 'A bigger tube stretches the opening and leaks again. Protect the skin with a barrier cream.'] },
  seen: { tone: 'stop', t: 'Infection: be seen today', b: ['Spreading redness, heat and fever need an exam and an antibiotic.', 'Mark the edge with a pen so that the next person sees whether it moves.', 'Check that the outer ring is not buried in the skin.', 'With a central line as well, follow the fever rule for the line.'] },
};
function TubeTrouble() {
  const [mode, setMode] = useState<'try' | 'calls'>('try'); const [c, setC] = useState<TubeCall>({ kind: 'out', weeks: 5, hours: 2, deep: false }); const q = useQuiz<TubeAct>(1); const call = useMemo(() => tubeCall(q.seed), [q.seed]);
  const cur = mode === 'try' ? c : call; const act = tubeAct(cur); const s = TUBE_SAY[act];
  return (
    <Frame id="tube-trouble" title="Feeding tube trouble at 9 pm" sub="The age of the tract decides, then the clock. How fast the opening shrinks is a teaching model." src={['cc-rch-peg', 'cc-aspen-g']}>
      <Segmented value={mode} options={[{ v: 'try', l: 'Explore' }, { v: 'calls', l: 'Take the calls' }]} onChange={setMode} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <TubeWall c={cur} />
        <div className="min-w-0 space-y-3">
          {mode === 'try' ? (
            <>
              <Segmented label="What happened" value={c.kind} options={[{ v: 'out' as TubeKind, l: 'Out' }, { v: 'blocked', l: 'Blocked' }, { v: 'leak', l: 'Leaking' }, { v: 'red', l: 'Red, hot' }]} onChange={(k) => setC({ ...c, kind: k })} />
              <Slider label="Placed" value={c.weeks} min={1} max={104} unit=" weeks ago" onChange={(v) => setC({ ...c, weeks: v })} />
              {c.kind === 'out' && <><Slider label="Out for" value={c.hours} min={0} max={24} step={0.5} unit=" hours" onChange={(v) => setC({ ...c, hours: v })} /><Toggle label="The tip sits in the small bowel" on={c.deep} onChange={(v) => setC({ ...c, deep: v })} /></>}
            </>
          ) : (
            <><p className="text-sm"><b>{call.who}.</b> {call.story}</p><Guess q={q} ask="What do you say first?" options={TUBE_ACTS} right={act} /></>
          )}
        </div>
      </div>
      {(mode === 'try' || q.guess) && <div className="mt-3"><Verdict tone={s.tone} title={s.t}><ul className="list-disc space-y-1 pl-5">{s.b.map((b) => <li key={b}>{b}</li>)}</ul>{mode === 'try' && c.kind === 'out' && c.hours > 4 && act === 'replace' && <p className="mt-1 font-medium">Out for more than 4 hours: expect to need a smaller size, and go in if the first gentle try fails.</p>}</Verdict></div>}
      {mode === 'calls' && <div className="mt-3"><Next onClick={q.next}>Next call</Next></div>}
    </Frame>
  );
}

/* ───────────── 1c. emergency page ───────────── */
function EmergencyPage() {
  const [page, setPage] = useState<string[]>(['birth', 'ops', 'gene', 'drugs', 'id', 'ther', 'devices', 'ins']); const [tested, setTested] = useState(false);
  const runs = NIGHTS.map((n) => ({ n, r: pageMinutes(page, n) })); const worst = Math.max(...runs.map((r) => r.r.min)); const best = NIGHTS.map((n) => pageMinutes(BEST_PAGE, n).min);
  const change = (p: string[]) => { setPage(p); }; const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= page.length) return; const p = [...page]; [p[i], p[j]] = [p[j], p[i]]; change(p); };
  const fact = (id: string) => PAGE_FACTS.find((f) => f.id === id) ?? PAGE_FACTS[0]; const rest = PAGE_FACTS.filter((f) => !page.includes(f.id)); const top = Math.max(30, worst);
  return (
    <Frame id="emergency-page" title="One page for a stranger at night" sub="Eight lines, no more. Choose them and put them in order, then let four nights test the page. Reading and searching times are a teaching model." src={['cc-eif']}>
      <Presets label="Start from:" items={[{ l: 'A typical chart summary', v: ['birth', 'ops', 'gene', 'drugs', 'id', 'ther', 'devices', 'ins'] }, { l: 'An empty page', v: [] as string[] }, { l: 'A page that works', v: [...BEST_PAGE] }]} onPick={(v) => { change([...v]); setTested(false); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-lg border-2 border-dashed bg-card p-3">
          <div className="mb-2 border-b pb-1 text-sm font-bold">EMERGENCY INFORMATION</div>
          {!page.length && <p className="text-sm text-muted-foreground">Nothing on the page yet. Add lines from the list.</p>}
          <ol className="space-y-1.5">
            {page.map((id, i) => { const f = fact(id); return (
              <li key={id} className="flex items-start gap-1.5 text-sm"><span className="w-4 shrink-0 pt-0.5 text-xs font-bold tabular-nums text-muted-foreground">{i + 1}</span><span className="min-w-0 flex-1"><b>{f.t}</b><span className="block text-xs text-muted-foreground">{f.d}</span></span>
                <span className="flex shrink-0"><button type="button" aria-label={`Move ${f.t} up`} disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1.5 hover:bg-muted disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button><button type="button" aria-label={`Move ${f.t} down`} disabled={i === page.length - 1} onClick={() => move(i, 1)} className="rounded p-1.5 hover:bg-muted disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" /></button><button type="button" aria-label={`Remove ${f.t}`} onClick={() => change(page.filter((x) => x !== id))} className="rounded p-1.5 hover:bg-muted"><X className="h-3.5 w-3.5" /></button></span>
              </li>
            ); })}
          </ol>
        </div>
        <div className="min-w-0">
          <div className="mb-1 text-sm font-medium">Not on the page ({page.length} of 8 used)</div>
          <div className="flex flex-wrap gap-1.5">{rest.map((f) => <button key={f.id} type="button" disabled={page.length >= 8} onClick={() => change([...page, f.id])} className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs hover:bg-muted disabled:opacity-40"><Plus className="h-3 w-3" />{f.t}</button>)}</div>
          <Button className="mt-3" onClick={() => setTested(true)} disabled={!page.length}>Test it on four nights</Button>
        </div>
      </div>
      {tested && page.length > 0 && (
        <div className="mt-4" aria-live="polite">
          <svg viewBox="0 0 360 172" className="h-auto w-full" role="img" aria-label="Minutes until the right action, four nights">
            <title>{`Longest wait ${worst} minutes`}</title>
            {runs.map(({ n, r }, i) => <g key={n.id}><text x={6} y={14 + i * 41} fontSize={10.5} className="fill-current">{n.t}</text><rect x={6} y={19 + i * 41} width={Math.max(3, (r.min / top) * 285)} height={13} rx={3} fill={r.min > 9 ? RED : r.min > 1.6 ? AMBER : GREEN} /><text x={12 + Math.max(3, (r.min / top) * 285)} y={30 + i * 41} fontSize={10.5} fontWeight={700} className="fill-current">{r.min} min</text></g>)}
          </svg>
          <div className="space-y-2">{runs.map(({ n, r }, i) => <p key={n.id} className="text-sm"><b>{n.t}:</b> {r.missing.length ? <>not on the page: {r.missing.map((m) => fact(m).t.toLowerCase()).join(', ')}. About 9 minutes each to find by phone or in the chart.</> : <>everything found. {n.end}{r.min > best[i] + 0.3 && ' Higher on the page would be faster.'}</>}</p>)}</div>
          <div className="mt-2"><Verdict tone={worst <= 1.8 ? 'ok' : 'warn'} title={worst <= 1.8 ? 'This page works for a stranger' : `Slowest night: ${worst} minutes`}>Order it by what kills first: danger and first move, who and how heavy, devices, usual state, fever rule, allergies, drugs, who answers. Goals of care go on when the family has set limits. Redo it after each admission, operation or dose change.</Verdict></div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── shared: lifeline, organ figure, record audit ───────────── */
const ORGAN: Record<Organ, [number, number, string]> = { brain: [40, 16, 'brain'], eye: [46, 25, 'eyes'], ear: [26, 26, 'ears'], neck: [40, 41, 'neck'], thyroid: [40, 47, 'thyroid'], heart: [45, 64, 'heart'], lung: [31, 62, 'lungs and airway'], spleen: [51, 80, 'spleen'], gut: [40, 97, 'gut'], kidney: [29, 86, 'kidneys'], blood: [14, 82, 'blood'], shield: [66, 58, 'vaccines'], person: [40, 122, 'the person'] };
function Figure({ rules }: { rules: Rule[] }) {
  const on = Array.from(new Map(rules.map((r) => [r.organ, r.hue] as const)).entries());
  return (
    <svg viewBox="0 0 80 172" className="mx-auto h-auto w-full max-w-[120px]" role="img" aria-label={`Due now: ${on.map(([o]) => ORGAN[o][2]).join(', ') || 'nothing'}`}>
      <title>{`Places with a check due: ${on.map(([o]) => ORGAN[o][2]).join(', ') || 'none'}`}</title>
      <g fill="currentColor" className="text-muted-foreground" fillOpacity={0.22}><circle cx={40} cy={22} r={15} /><rect x={36} y={36} width={8} height={10} /><rect x={22} y={45} width={36} height={62} rx={10} /><rect x={10} y={48} width={9} height={52} rx={4.5} /><rect x={61} y={48} width={9} height={52} rx={4.5} /><rect x={25} y={104} width={13} height={62} rx={6} /><rect x={42} y={104} width={13} height={62} rx={6} /></g>
      {on.map(([o, hue]) => <g key={o}><circle cx={ORGAN[o][0]} cy={ORGAN[o][1]} r={7.5} fill={`hsl(${hue} 70% 50%)`} fillOpacity={0.25} /><circle cx={ORGAN[o][0]} cy={ORGAN[o][1]} r={4} fill={`hsl(${hue} 70% 48%)`} /></g>)}
    </svg>
  );
}
function Lifeline({ rules, age, max, onPick, picked, title }: { rules: Rule[]; age: number; max: number; onPick: (id: string) => void; picked: string; title: string }) {
  const L = 104, W = 360, rh = 21; const H = 26 + rules.length * rh + 18; const X = (a: number) => L + lifeX(a, max) * (W - L - 12);
  const marks = LIFE.map((l) => l[0]).filter((a) => a <= max);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="group" aria-label={title}>
      <title>{title}</title>
      {marks.map((a) => <g key={a}><line x1={X(a)} x2={X(a)} y1={18} y2={H - 16} stroke="currentColor" strokeOpacity={0.12} /><text x={X(a)} y={H - 4} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">{a}</text></g>)}
      <text x={4} y={H - 4} fontSize={10} className="fill-current text-muted-foreground">age, years</text>
      {rules.map((r, i) => { const y = 24 + i * rh; const on = inSpan(r, age); const a = X(r.from), b = X(Math.min(max, r.to)); return (
        <g key={r.id} {...press(() => onPick(r.id))} aria-label={`${r.label}${on ? ', due at this age' : ''}`} className="cursor-pointer">
          <rect x={0} y={y - 2} width={W} height={rh - 2} rx={5} fill={picked === r.id ? 'hsl(var(--muted))' : 'transparent'} />
          <text x={4} y={y + 11} fontSize={10.5} fontWeight={on ? 700 : 400} className="fill-current" fillOpacity={on ? 1 : 0.6}>{r.label}</text>
          <rect x={a} y={y + 3} width={Math.max(5, b - a)} height={11} rx={5.5} fill={`hsl(${r.hue} 65% 50%)`} fillOpacity={on ? 0.9 : 0.3} />
          {(r.dots ?? []).map((d) => <circle key={d} cx={X(d)} cy={y + 8.5} r={3.4} fill="hsl(var(--card))" stroke={`hsl(${r.hue} 70% 35%)`} strokeWidth={1.4} />)}
        </g>
      ); })}
      <line x1={X(age)} x2={X(age)} y1={12} y2={H - 16} stroke="hsl(var(--primary))" strokeWidth={2} /><circle cx={X(age)} cy={11} r={5} fill="hsl(var(--primary))" />
    </svg>
  );
}
function Audit({ make, note }: { make: (seed: number) => AuditCase; note: string }) {
  const [seed, setSeed] = useState(1); const a = useMemo(() => make(seed), [make, seed]); const [pick, setPick] = useState<string[]>([]); const [shown, setShown] = useState(false); const [t, setT] = useState({ ok: 0, n: 0 });
  const right = a.rows.every((r) => r.gap === pick.includes(r.id)); const gaps = a.rows.filter((r) => r.gap).length;
  return (
    <div>
      <p className="mb-2 text-sm"><b>{a.who}.</b> Tap every line that is overdue or wrong. Some records are odd but fine.</p>
      <ul className="space-y-1.5">
        {a.rows.map((r) => { const on = pick.includes(r.id); const good = on === r.gap; return (
          <li key={r.id}>
            <button type="button" aria-pressed={on} disabled={shown} onClick={() => setPick((p) => (p.includes(r.id) ? p.filter((x) => x !== r.id) : [...p, r.id]))} className={cn('w-full rounded-xl border px-3 py-2 text-left text-sm transition', on ? 'border-primary bg-primary/10' : 'hover:bg-muted', shown && (good ? 'border-emerald-500' : 'border-rose-500 ring-1 ring-rose-500'))}>
              <span className="flex flex-wrap justify-between gap-x-3"><span className="font-medium">{r.label}</span><span className="text-muted-foreground">{r.text}</span></span>
              {shown && <span className="mt-1 block text-xs"><b>{r.gap ? 'Gap. ' : 'Fine. '}</b>{r.why}</span>}
            </button>
          </li>
        ); })}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button disabled={shown} onClick={() => { setShown(true); setT((v) => ({ ok: v.ok + (right ? 1 : 0), n: v.n + 1 })); }}>Check the record</Button>
        <Next onClick={() => { setSeed((s) => s + 1); setPick([]); setShown(false); }}>Next record</Next>
        <span className="text-xs text-muted-foreground" aria-live="polite">{t.ok} of {t.n} records fully right</span>
      </div>
      {shown && <div className="mt-3"><Verdict tone={right ? 'ok' : 'warn'} title={right ? `All ${gaps} found, no false alarm` : `There ${gaps === 1 ? 'was 1 gap' : `were ${gaps} gaps`}`}>{note}</Verdict></div>}
    </div>
  );
}
function LifeTool({ rules, max, first, always, title }: { rules: Rule[]; max: number; first: number; always: string; title: string }) {
  const c = useClock({ rate: 0.055, max: 1 }); const [age, setAge] = useState(first); const [pick, setPick] = useState(rules[0].id);
  const started = c.t > 0; const now = started ? round(lifeAge(c.t, max), 2) : age; const due = rules.filter((r) => inSpan(r, now)); const sel = rules.find((r) => r.id === pick) ?? rules[0];
  const slide = (x: number) => { c.setRunning(false); c.setT(0); setAge(round(lifeAge(x / 200, max), 2)); };
  return (
    <div>
      <Slider label="Age" value={Math.round(lifeX(now, max) * 200)} min={0} max={200} onChange={slide} hint={`${ageWord(now)}. Early years are stretched, because most happens there.`} />
      <div className="my-2 flex flex-wrap items-center gap-2"><Button variant="soft" onClick={() => { if (c.running) { c.setRunning(false); return; } if (!started || c.t >= 1) c.setT(c.t >= 1 ? 0.001 : Math.max(0.001, lifeX(now, max) >= 0.99 ? 0.001 : lifeX(now, max))); c.setRunning(true); }}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Let the years run</>}</Button><span className="text-lg font-bold tabular-nums">{ageWord(now)}</span></div>
      <Lifeline rules={rules} age={now} max={max} onPick={setPick} picked={sel.id} title={title} />
      <p className="mt-1 rounded-lg bg-muted/60 px-3 py-2 text-sm" aria-live="polite"><b>{sel.label}.</b> {inSpan(sel, now) ? sel.say(now) : now < sel.from ? `Not yet: starts at ${ageWord(sel.from)}.` : `Over: ended at ${ageWord(sel.to)}.`}</p>
      <div className="mt-3 grid grid-cols-[84px_1fr] gap-3 sm:grid-cols-[120px_1fr]">
        <Figure rules={due} />
        <ul className="min-w-0 space-y-1.5 text-sm">{due.map((r) => <li key={r.id} className="flex gap-2"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `hsl(${r.hue} 65% 50%)` }} /><span><b>{r.label}.</b> {r.say(now)}</span></li>)}</ul>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{always}</p>
    </div>
  );
}

/* ───────────── 2a. sickle cell by year ───────────── */
function SickleYears() {
  const [mode, setMode] = useState<'line' | 'audit'>('line'); const [g, setG] = useState<Geno>('SS'); const rules = useMemo(() => scdRules(g), [g]);
  return (
    <Frame id="sickle-years" title="Forty years of sickle cell disease" sub="Move the age or let it run. Then audit made-up records." src={['cc-aap-scd', 'cc-aafp-scd', 'cc-ash-chronic', 'cc-ash-hu']}>
      <div className="mb-3 grid gap-2 sm:grid-cols-2"><Segmented value={mode} options={[{ v: 'line', l: 'Lifeline' }, { v: 'audit', l: 'Find the gaps' }]} onChange={setMode} />{mode === 'line' && <Segmented value={g} options={[{ v: 'SS', l: 'HbSS, S-beta-zero' }, { v: 'SC', l: 'HbSC' }]} onChange={setG} />}</div>
      {mode === 'line' ? <LifeTool key={g} rules={rules} max={40} first={4} always={SCD_ALWAYS} title="What is due from birth to 40 in sickle cell disease" /> : <Audit make={scdAudit} note="Each age has its own list: penicillin by 2 months and 250 mg from 3, hydroxyurea from 9 months, Doppler from 2 to 16 in HbSS, urine and eyes from 10. Echo and folic acid are not routine." />}
    </Frame>
  );
}

/* ───────────── 2b. sickling lab ───────────── */
function CellShape({ x, y, s, tilt }: { x: number; y: number; s: boolean; tilt: number }) {
  return s ? <path d="M-9,1.5Q0,-9 9,1.5Q0,-3.5 -9,1.5Z" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(tilt / 3 - 30).toFixed(0)})`} fill="hsl(345 70% 38%)" stroke="hsl(345 70% 28%)" strokeWidth={0.6} /> : <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><circle r={6.2} fill="hsl(4 72% 55%)" /><circle r={2.6} fill="hsl(4 75% 68%)" /></g>;
}
function SicklingLab() {
  const [f, setF] = useState(8); const [sat, setSat] = useState(58); const [dry, setDry] = useState(false); const c = useClock({ rate: 1, start: true }); const list = useMemo(() => cells(30), []);
  const share = sickled(f, sat, dry); const lung = sickled(f, 97, dry); const speed = 0.075 * (1 - 0.88 * Math.min(1, share * 1.35)); const wide = (u: number) => (u < 0.3 ? 30 : u > 0.72 ? 30 : u < 0.4 ? 30 - ((u - 0.3) / 0.1) * 19 : u > 0.62 ? 11 + ((u - 0.62) / 0.1) * 19 : 11);
  const wall = (d: 1 | -1) => Array.from({ length: 41 }, (_, i) => [i / 40, 66 + d * (wide(i / 40) + 3)] as const).map(([u, y], i) => `${i ? 'L' : 'M'}${(u * 360).toFixed(1)},${y.toFixed(1)}`).join(' ');
  const plug = share > 0.35;
  return (
    <Frame id="sickling-lab" title="Sickling lab" sub="Cells give up oxygen in the small vessels. HbF keeps the rods from forming. The curve is a teaching model, not a lab test." src={['cc-estepp', 'cc-babyhug']}>
      <svg viewBox="0 0 360 132" className="h-auto w-full" role="img" aria-label={`Small vessel with ${Math.round(share * 100)} percent of cells sickled`}>
        <title>{`${Math.round(share * 100)} of 100 cells sickled in the capillary`}</title>
        <path d={`${wall(-1)}L360,132L0,132Z`} fill="hsl(4 60% 60% / .12)" /><path d={wall(-1)} fill="none" stroke="hsl(4 45% 55%)" strokeWidth={3} /><path d={wall(1)} fill="none" stroke="hsl(4 45% 55%)" strokeWidth={3} />
        <rect x={0} y={102} width={360} height={30} fill="hsl(var(--card))" />
        {list.map((r, i) => { const u = (r.x0 + c.t * speed) % 1; const inCap = u > 0.42 && u < 0.62; const loc = u < 0.36 ? lung : u < 0.42 ? (lung + share) / 2 : u < 0.86 ? share : (share + lung) / 2; const w = wide(u); const y = 66 + (inCap ? 0 : r.lane * (w - 7) * 0.62); return <CellShape key={i} x={u * 360} y={y} s={r.rank < loc} tilt={r.tilt} />; })}
        {plug && <text x={180} y={44} textAnchor="middle" fontSize={11} fontWeight={700} fill={RED}>slow, blocked flow</text>}
        <g fontSize={10} className="fill-current text-muted-foreground"><text x={6} y={116}>artery, 97%</text><text x={180} y={116} textAnchor="middle">small vessel, {sat}%</text><text x={354} y={116} textAnchor="end">vein</text></g>
      </svg>
      <div className="my-2 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="Sickled in the small vessel" value={`${Math.round(share * 100)}%`} tone={share > 0.35 ? RED : share > 0.12 ? AMBER : GREEN} /><Stat label="Sickled in the artery" value={`${Math.round(lung * 100)}%`} /><Stat label="HbF" value={`${f}%`} /><Stat label="Flow, share of normal" value={`${Math.round((speed / 0.075) * 100)}%`} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="HbF" value={f} min={0} max={35} unit="%" onChange={setF} hint="Often 5 to 10 without treatment. A good response to hydroxyurea: over 20." />
          <Slider label="Oxygen left on hemoglobin in the tissue" value={sat} min={30} max={95} unit="%" onChange={setSat} hint="Falls with fever, exertion, cold skin, lung disease." />
          <Toggle label="Dehydrated" on={dry} onChange={setDry} hint="Less water in the cell, more crowded HbS" />
          <PlayBar c={c} />
        </div>
        <Plot x={[30, 100]} y={[0, 100]} xLabel="Oxygen saturation, %" yLabel="Cells sickled, %" xTicks={[30, 40, 50, 60, 70, 80, 90, 100]} yTicks={[0, 25, 50, 75, 100]} title={`Sickling curve at HbF ${f}% beside HbF 5%`}>
          {(sx, sy) => { const line = (h: number, d: boolean) => Array.from({ length: 71 }, (_, i) => [30 + i, sickled(h, 30 + i, d) * 100] as [number, number]); return <g fill="none"><path d={pathOf(line(5, false), sx, sy)} stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.6} strokeDasharray="5 4" /><path d={pathOf(line(f, dry), sx, sy)} stroke={RED} strokeWidth={2.6} /><circle cx={sx(sat)} cy={sy(share * 100)} r={5} fill={RED} /></g>; }}
        </Plot>
      </div>
      <Key items={[{ label: 'this child', hue: 350 }, { label: 'gray dashes: HbF 5%, enough water', hue: 220, dash: true }]} />
      <div className="mt-3"><Verdict tone={f > 20 ? 'ok' : 'info'} title={f > 20 ? 'HbF over 20%: the goal' : 'HbF of 20% or less'}>In 230 children on hydroxyurea, HbF of 20% or less went with twice the odds of admission (2.1, 1.5 to 3.0) and 2.6 times the odds of acute chest syndrome, compared with over 20%. Warmth, water and early care of fever move the other two sliders.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 2c. Doppler reader ───────────── */
function TcdReader() {
  const q = useQuiz<Tcd>(3); const d = useMemo(() => doppler(q.seed), [q.seed]); const m = useMemo(() => waveMean(d.shape), [d]); const [line, setLine] = useState(120); const L = 34, W = 360, H = 200, top = 8, base = 170; const max = 400; const sy = (v: number) => base - (clamp(v, 0, max) / max) * (base - top); const beats = d.rate / 60 * 3;
  const pts = Array.from({ length: 163 }, (_, i) => { const x = L + i * 2; const p = (i / 162) * beats; return [x, dopAt(d, p, m), p] as const; }); const band = tcdBand(d.v); const near = Math.abs(line - d.v) <= 12;
  const say: Record<Tcd, { tone: Tone; t: string; b: string }> = { normal: { tone: 'ok', t: `${d.v} cm/s: normal, under 170`, b: 'Repeat in one year. Keep hydroxyurea going: a normal result on treatment is not a reason to stop it.' }, conditional: { tone: 'warn', t: `${d.v} cm/s: conditional, 170 to 199`, b: 'Repeat within months, not a year (often within 6; no trial has set the interval). Check doses taken and growth of the hydroxyurea dose.' }, abnormal: { tone: 'stop', t: `${d.v} cm/s: abnormal, 200 or more`, b: 'Confirm quickly: a second value of 200 or more, or one above 220, is enough. Then monthly transfusion with HbS under 30%. In the trial 11 of 67 children had a stroke without it and 1 of 63 with it. After at least a year, hydroxyurea may take over if the vessels look good.' } };
  return (
    <Frame id="tcd-reader" title="Read the brain Doppler" sub="The number that counts is the mean over the whole beat, not the peak. Lay the line so that the peaks above it fill the valleys below it." src={['cc-aafp-scd', 'cc-ash-cns', 'cc-stop', 'cc-twitch']}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full rounded-lg" role="img" aria-label="Doppler trace of the middle cerebral artery">
        <title>{`Doppler trace, heart rate ${d.rate}, your line at ${line} centimeters per second`}</title>
        <rect x={L} y={top} width={W - L - 2} height={base - top} fill="hsl(225 35% 10%)" />
        {[0, 100, 200, 300].map((v) => <g key={v}><line x1={L} x2={W - 2} y1={sy(v)} y2={sy(v)} stroke="hsl(210 20% 70%)" strokeOpacity={0.25} /><text x={L - 4} y={sy(v) + 3} textAnchor="end" fontSize={10} className="fill-current text-muted-foreground">{v}</text></g>)}
        {pts.map(([x, v], i) => <g key={i}><rect x={x} y={sy(v)} width={2.1} height={Math.max(0, sy(v * 0.62) - sy(v))} fill={`hsl(${38 + (i % 5) * 3} 90% ${58 + ((i * 37) % 11)}%)`} /><rect x={x} y={sy(v * 0.62)} width={2.1} height={Math.max(0, base - sy(v * 0.62))} fill={`hsl(18 80% ${30 + ((i * 53) % 13)}%)`} fillOpacity={0.75} /></g>)}
        <line x1={L} x2={W - 2} y1={sy(line)} y2={sy(line)} stroke="hsl(190 95% 65%)" strokeWidth={2} />
        {q.guess && <g><line x1={L} x2={W - 2} y1={sy(d.v)} y2={sy(d.v)} stroke="hsl(120 80% 65%)" strokeWidth={2} strokeDasharray="6 4" /><text x={W - 6} y={sy(d.v) + (line > d.v ? 13 : -5)} textAnchor="end" fontSize={11} fontWeight={700} fill="hsl(120 80% 75%)">true mean {d.v}</text></g>}
        <text x={L} y={base + 14} fontSize={10} className="fill-current text-muted-foreground">3 seconds, middle cerebral artery</text><text x={W - 4} y={base + 14} fontSize={10} textAnchor="end" className="fill-current text-muted-foreground">cm/s</text>
      </svg>
      <p className="my-2 text-sm">Child of {d.age} years with HbSS, well, no fever. Last year: {d.prev} cm/s.</p>
      <Slider label="Your mean line" value={line} min={60} max={320} step={1} unit=" cm/s" onChange={setLine} />
      <div className="mt-3"><Guess q={q} ask="Which band?" right={band} options={[{ v: 'normal', l: 'Normal' }, { v: 'conditional', l: 'Conditional' }, { v: 'abnormal', l: 'Abnormal' }]} /></div>
      {q.guess && <div className="mt-3 space-y-2"><Verdict tone={say[band].tone} title={say[band].t}>{say[band].b}</Verdict><p className="text-sm text-muted-foreground">Your line was {near ? 'close' : `${Math.abs(line - d.v)} cm/s too ${line > d.v ? 'high' : 'low'}`}. The peak here is {Math.round(Math.max(...pts.map((p) => p[1])))} cm/s: reading the peak would call too many children abnormal. Anemia, fever and pain raise the speed too, so test a well child.</p>
        {band === 'abnormal' && <Crowd title="Strokes in 100 children with an abnormal Doppler over the trial, no transfusion" groups={[{ count: 2, label: 'stroke even with transfusion', hue: 350 }, { count: 14, label: 'strokes that transfusion prevented', hue: 38 }]} />}</div>}
      <div className="mt-3"><Next onClick={() => { q.next(); setLine(120); }}>Next child</Next></div>
    </Frame>
  );
}

/* ───────────── 2d. hydroxyurea steps ───────────── */
const HU_MOVES: { v: HuMove; l: string }[] = [{ v: 'raise', l: 'Raise by 5 mg/kg' }, { v: 'same', l: 'Same dose' }, { v: 'hold', l: 'Hold' }, { v: 'restart', l: 'Restart, 5 lower' }];
function HydroxySteps() {
  const [seed, setSeed] = useState(3); const p = useMemo(() => huPatient(seed), [seed]); const [log, setLog] = useState<HuVisit[]>(() => { const s = huPatient(3); return [huCount(s, 0, 0, huStart(s.age), 0)]; }); const [score, setScore] = useState({ ok: 0, n: 0 }); const [last, setLast] = useState<{ ok: boolean; text: string } | null>(null); const [kg, setKg] = useState(p.kg);
  const v = log[log.length - 1]; const rule = huRule(v, p.age); const dose = huDose(kg, v.perKg); const floor = p.age < 5 ? 1250 : 2000; const done = log.length >= 22; const start = log.length === 1;
  const begin = (s: number) => { const n = huPatient(s); setSeed(s); setKg(n.kg); setLog([huCount(n, 0, 0, huStart(n.age), 0)]); setLast(null); };
  const act = (m: HuMove) => {
    if (done) return; const want: HuMove = start ? 'same' : rule.move; const ok = m === want; if (!start) { setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1 })); setLast({ ok, text: rule.why }); }
    const held = m === 'hold' || (v.held && m !== 'restart'); const perKg = m === 'raise' ? Math.min(HU_MAX, v.perKg + 5) : m === 'restart' ? Math.max(5, v.perKg - 5) : v.perKg; const wk = held ? 1 : 4; const fresh = perKg !== v.perKg || held !== v.held; const on = (fresh ? 0 : v.onDose) + wk;
    setLog((l) => [...l, huCount(p, l.length, v.week + wk, perKg, on, v, held)]);
  };
  const endW = Math.max(24, v.week);
  return (
    <Frame id="hydroxy-steps" title="Hydroxyurea, count by count" sub="Choose at each blood count. Every child here has their own top dose. A teaching model; the rules are those of the NHLBI and ASH guides." src={['cc-ash-hu', 'cc-aafp-scd', 'cc-estepp']}>
      <p className="mb-2 text-sm"><b>{p.name}, {p.age} {p.age === 1 ? 'year' : 'years'}, HbSS.</b> {start ? `First dose ${huStart(p.age)} mg/kg once a day. This is the count before the start.` : v.held ? 'The drug is on hold; counts every week.' : 'Counts every 4 weeks.'}</p>
      <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-5"><Stat label="Week" value={v.week} /><Stat label="ANC, per µL" value={commas(v.anc)} tone={v.anc < floor ? RED : v.anc <= 4000 ? GREEN : AMBER} /><Stat label="Platelets, per µL" value={`${v.plt},000`} tone={v.plt < 80 ? RED : undefined} /><Stat label="HbF, %" value={v.hbf} tone={v.hbf > 20 ? GREEN : undefined} /><Stat label="Dose, mg/kg" value={v.held ? 'on hold' : v.perKg} /></div>
      <Trend h={215} x={[0, endW]} y={[0, 12]} xLabel="Weeks" yLabel="ANC, thousands per µL" title="Neutrophil count over the weeks" band={{ lo: 2, hi: 4, label: 'goal 2 to 4' }} series={[{ name: 'ANC', pts: log.map((l) => [l.week, l.anc / 1000] as [number, number]), hue: 212, dots: true }, { name: 'HbF', pts: log.map((l) => [l.week, l.hbf / 3] as [number, number]), hue: 350, dash: true }, { name: 'dose', pts: log.map((l) => [l.week, l.held ? 0 : l.perKg / 4] as [number, number]), hue: 150, faint: true }]} />
      <Key items={[{ label: 'neutrophils (ANC)', hue: 212 }, { label: 'HbF, one third of its percent', hue: 350, dash: true }, { label: 'dose, one quarter of mg/kg', hue: 150 }]} />
      <div className="mt-3">
        {start ? <Button onClick={() => act('same')}>Start {huStart(p.age)} mg/kg, count in 4 weeks</Button> : <><div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="font-medium">What now?</span><span className="text-xs text-muted-foreground" aria-live="polite">{score.ok} of {score.n} by the rules</span></div><div className="flex flex-wrap gap-1.5">{HU_MOVES.map((m) => <Chip key={m.v} on={false} disabled={done || (m.v === 'restart' && !v.held) || (m.v === 'raise' && (v.held || v.perKg >= HU_MAX)) || (m.v === 'same' && v.held)} onClick={() => act(m.v)}>{m.v === 'hold' && v.held ? 'Keep holding' : m.l}</Chip>)}</div></>}
      </div>
      {last && <div className="mt-3"><Verdict tone={last.ok ? 'ok' : 'warn'} title={last.ok ? 'As the rules say' : 'The rules say something else'}>{last.text}{v.dip && ' This new count dipped suddenly: ask about a virus.'}</Verdict></div>}
      {done && <div className="mt-3"><Verdict tone={v.hbf > 20 ? 'ok' : 'info'} title={`After ${v.week} weeks: HbF ${v.hbf}%`}>{v.hbf > 20 ? 'Over 20%: fewer admissions and less chest syndrome in cohort data.' : 'Under 20%. Ask how many doses are missed in a week, then give the top dose 6 months before calling it a failure.'}</Verdict></div>}
      <div className="mt-4 rounded-xl border p-3"><Slider label="Weight today" value={kg} min={5} max={100} unit=" kg" onChange={setKg} /><p className="mt-2 text-sm" aria-live="polite">{v.perKg} mg/kg × {kg} kg = {commas(dose.exact)} mg a day. Rounded to 50 mg: <b>{commas(dose.given)} mg once a day</b> ({round(dose.given / kg, 1)} mg/kg). Never above {HU_MAX} mg/kg, here {commas(kg * HU_MAX)} mg. The pharmacy picks liquid, tablets or capsules; recalculate at each visit as the child grows.</p></div>
      <div className="mt-3 flex flex-wrap gap-2"><Next onClick={() => begin(seed + 1)} /><Button variant="ghost" onClick={() => begin(seed)}><RotateCcw className="h-4 w-4" /> Same patient again</Button></div>
    </Frame>
  );
}

/* ───────────── 3a. CFTR gate ───────────── */
const CLS_OPT = (Object.keys(CLS) as Cls[]).map((k) => ({ v: k, l: CLS[k].name }));
function CftrGate() {
  const [a, setA] = useState<Cls>('2'); const [b, setB] = useState<Cls>('2'); const [m, setM] = useState<Mods>({ corr: false, pot: false }); const c = useClock({ rate: 1, start: true }); const r = cftr(a, b, m); const off = cftr(a, b, { corr: false, pot: false });
  // ten places on the surface: five per gene copy
  const slots = ([a, b] as Cls[]).flatMap((k, g) => { const f = allele(k, m); const at = Math.min(5, Math.round(f.reach * 5 + (f.reach > 0 && f.reach < 0.1 ? 0.35 : 0))); const share = f.reach > 0 ? f.open / f.reach : 0; const op = Math.round(at * share); return Array.from({ length: 5 }, (_, i) => ({ g, there: i < at, open: i < op, thin: CLS[k].pass < 1 })); });
  const X = (i: number) => 26 + i * 34; const memb = 62; const phase = (c.t * 0.5) % 1;
  const lost = [a, b].map((k) => { const f = allele(k, m); return f.made > 0 ? 1 - f.reach / f.made : 0; }); const made = [a, b].map((k) => allele(k, m).made);
  const changed = off.sweat - r.sweat; const w = (k: Cls) => `${CLS[k].name} (${CLS[k].ex})`;
  return (
    <Frame id="cftr-gate" title="The chloride channel, from gene to sweat" sub="Pick the two gene copies, then add drugs. Flow and sweat chloride come from a teaching model set to the triple-therapy trial." src={['cc-cf-types', 'cc-trikafta', 'cc-cf-dx']}>
      <Presets items={[{ l: 'Two F508del', v: ['2', '2'] as Cls[] }, { l: 'F508del and class 1', v: ['2', '1'] as Cls[] }, { l: 'F508del and gating', v: ['2', '3'] as Cls[] }, { l: 'Two class 1', v: ['1', '1'] as Cls[] }, { l: 'Carrier', v: ['2', 'n'] as Cls[] }]} onPick={(v) => { setA(v[0]); setB(v[1]); setM({ corr: false, pot: false }); }} />
      <svg viewBox="0 0 360 268" className="h-auto w-full" role="img" aria-label={`Chloride flow ${Math.round(r.flow)} percent of normal`}>
        <title>{`Cell surface with ${slots.filter((s) => s.there).length} of 10 channels in place and ${slots.filter((s) => s.open).length} open`}</title>
        <rect x={0} y={0} width={360} height={memb - 8} fill={`hsl(200 70% 60% / ${(0.08 + Math.min(0.3, r.flow / 160)).toFixed(2)})`} /><path d={`M0,14Q90,${24 - r.flow / 8} 180,14T360,14V0H0Z`} fill={`hsl(45 45% 60% / ${(0.75 - Math.min(0.5, r.flow / 80)).toFixed(2)})`} />
        <text x={6} y={40} fontSize={10} className="fill-current">airway side: mucus {r.flow > 30 ? 'thin' : r.flow > 10 ? 'thicker' : 'thick, dry'}</text>
        {[0, 1].map((y) => <line key={y} x1={0} x2={360} y1={memb - 6 + y * 14} y2={memb - 6 + y * 14} stroke="hsl(38 60% 55%)" strokeWidth={4} />)}
        {slots.map((s, i) => { const x = X(i); if (!s.there) return <rect key={i} x={x - 9} y={memb - 11} width={18} height={24} rx={5} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeDasharray="3 2" />; const gap = s.open ? (s.thin ? 2 : 5) : 0; const col = s.g ? 'hsl(262 55% 55%)' : 'hsl(180 60% 38%)'; return (
          <g key={i}><rect x={x - 11} y={memb - 14} width={10 - gap / 2} height={30} rx={4} fill={col} /><rect x={x + 1 + gap / 2} y={memb - 14} width={10 - gap / 2} height={30} rx={4} fill={col} />{!s.open && <path d={`M${x - 8},${memb + 12}l16,0`} stroke={RED} strokeWidth={3} />}
            {s.open && [0, 1, 2].filter((k) => !s.thin || k === 0).map((k) => { const q = (phase + k / 3) % 1; return <circle key={k} cx={x} cy={memb + 40 - q * 62} r={2.3} fill="hsl(140 65% 42%)" />; })}</g>
        ); })}
        <text x={354} y={96} textAnchor="end" fontSize={10} className="fill-current text-muted-foreground">green dots: chloride</text>
        {[a, b].map((k, g) => { const x0 = 10 + g * 178; const col = g ? 'hsl(262 55% 55%)' : 'hsl(180 60% 38%)'; const n = Math.round(made[g] * 5); const l = Math.round(lost[g] * n); return (
          <g key={g}><rect x={x0} y={112} width={162} height={148} rx={12} fill="hsl(var(--muted))" fillOpacity={0.6} /><text x={x0 + 8} y={127} fontSize={11} fontWeight={700} fill={col}>copy {g + 1}: {CLS[k].name.toLowerCase()}</text>
            <path d={`M${x0 + 10},146c10,-9 10,9 20,0s10,9 20,0s10,9 20,0`} fill="none" stroke={col} strokeWidth={2.4} />{k === '1' && <text x={x0 + 78} y={150} fontSize={10} fill={RED}>stop: no protein</text>}{k !== '1' && <text x={x0 + 78} y={150} fontSize={10} className="fill-current text-muted-foreground">message</text>}
            <rect x={x0 + 8} y={160} width={146} height={34} rx={8} fill="none" stroke="hsl(38 55% 55%)" strokeWidth={1.6} /><text x={x0 + 12} y={206} fontSize={10} className="fill-current text-muted-foreground">folding{k === '2' ? (m.corr ? ', with a corrector' : ', goes wrong') : ''}</text>
            {Array.from({ length: n }, (_, i) => { const badFold = i < l; const cx = x0 + 24 + i * 28; return badFold ? <path key={i} d={`M${cx - 8},182l5,-10l4,8l5,-9l3,11z`} fill={RED} fillOpacity={0.75} /> : <rect key={i} x={cx - 7} y={168} width={14} height={18} rx={4} fill={col} />; })}
            <text x={x0 + 12} y={224} fontSize={10} fill={l ? RED : 'currentColor'}>{l ? `${l} of ${n} thrown away` : n ? 'all sent to the surface' : 'nothing to send'}</text>
            <text x={x0 + 12} y={246} fontSize={10.5} className="fill-current">flow from this copy: {Math.round(allele(k, m).flow * 100)}%</text></g>
        ); })}
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="At the surface" value={`${Math.round(r.reach)}%`} /><Stat label="Chloride flow" value={`${Math.round(r.flow)}%`} tone={r.flow > 30 ? GREEN : r.flow > 10 ? AMBER : RED} /><Stat label="Sweat chloride" value={r.sweat} tone={r.sweat >= 60 ? RED : r.sweat >= 30 ? AMBER : GREEN} /><Stat label="Reads as" value={sweatBand(r.sweat)} /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Segmented label="Gene copy 1" value={a} options={CLS_OPT} onChange={setA} /><Segmented label="Gene copy 2" value={b} options={CLS_OPT} onChange={setB} /><Toggle label="Correctors" on={m.corr} onChange={(v) => setM({ ...m, corr: v })} hint="elexacaftor or vanzacaftor, with tezacaftor: folding" /><Toggle label="Potentiator" on={m.pot} onChange={(v) => setM({ ...m, pot: v })} hint="ivacaftor or deutivacaftor: gate" /></div>
      <Plot h={180} x={[0, 60]} y={[0, 110]} xLabel="Chloride flow, % of normal" yLabel="Sweat chloride" xTicks={[0, 10, 20, 30, 40, 50, 60]} yTicks={[0, 30, 60, 90]} title="Sweat chloride falls as flow returns">
        {(sx, sy) => <g><rect x={sx(0)} y={sy(110)} width={sx(60) - sx(0)} height={sy(60) - sy(110)} fill="hsl(350 70% 55% / .12)" /><rect x={sx(0)} y={sy(60)} width={sx(60) - sx(0)} height={sy(30) - sy(60)} fill="hsl(38 85% 55% / .14)" /><path d={pathOf(Array.from({ length: 61 }, (_, i) => [i, sweatOf(i)] as [number, number]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} />{changed > 0 && <circle cx={sx(clamp(off.flow, 0, 60))} cy={sy(off.sweat)} r={4} fill="none" stroke={BLUE} strokeWidth={2} />}<circle cx={sx(clamp(r.flow, 0, 60))} cy={sy(r.sweat)} r={5.5} fill={BLUE} /><g fontSize={10} className="fill-current text-muted-foreground"><text x={sx(59)} y={sy(98)} textAnchor="end">60 or more: CF</text><text x={sx(59)} y={sy(44)} textAnchor="end">30 to 59: unclear</text></g></g>}
      </Plot>
      <Verdict tone={r.flow > 30 ? 'ok' : r.flow > 10 ? 'info' : 'warn'} title={m.corr || m.pot ? (changed >= 5 ? `Sweat chloride falls by ${changed} mmol/L` : 'These drugs change almost nothing here') : a === b ? w(a) : `${w(a)} with ${w(b)}`}>{CLS[a].say} {a !== b && CLS[b].say} {(m.corr || m.pot) && changed < 5 ? 'Pick the drug by what is broken: a corrector for folding, a potentiator for the gate, and nothing works where no protein is made.' : a === '2' && b === '1' && m.corr && m.pot ? 'This is the group of the trial: sweat chloride fell by 42 and ppFEV1 rose by 14.3 points against placebo.' : ''}</Verdict>
    </Frame>
  );
}

/* ───────────── 3b. FEV1 trend ───────────── */
function FevTrend() {
  const q = useQuiz<FevKind>(1); const f = useMemo(() => fevRun(q.seed), [q.seed]); const [n, setN] = useState(7); const seen = q.guess ? 13 : n; const pts = f.pts.slice(0, seen); const cur = pts[pts.length - 1][1]; const prev = pts[pts.length - 2]?.[1] ?? cur; const best = Math.max(...pts.slice(-5).map((p) => p[1])); const first = Math.max(...f.pts.slice(0, 5).map((p) => p[1])); const k = FEV_KINDS.find((x) => x.v === f.kind) ?? FEV_KINDS[0]; const d = (v: number) => `${v > 0 ? '+' : ''}${v}`;
  const lo = Math.max(0, Math.floor((Math.min(...f.pts.map((p) => p[1])) - 8) / 10) * 10), hi = Math.min(120, Math.ceil((Math.max(...f.pts.map((p) => p[1])) + 6) / 10) * 10);
  return (
    <Frame id="fev-trend" title="Three years of FEV1" sub="A blow every 3 months, with the usual scatter. Say what is going on as early as you can. Generated courses, a teaching model." src={['cc-cf-var', 'cc-cf-pex', 'cc-cf-slope']}>
      <Trend h={220} x={[0, 3]} y={[lo, hi]} xLabel="Years" yLabel="ppFEV1, % predicted" title="Lung function every 3 months" xTicks={[0, 0.5, 1, 1.5, 2, 2.5, 3]} now={(seen - 1) / 4}
        series={[...(q.guess ? [{ name: 'true course', pts: f.truth, hue: 150, dash: true }] : []), { name: 'measured', pts, hue: 212, dots: true }]} />
      <Key items={[{ label: 'measured', hue: 212 }, ...(q.guess ? [{ label: 'true course', hue: 150, dash: true }] : [])]} />
      <div className="my-3 grid grid-cols-3 gap-2"><Stat label="Now" value={`${cur}%`} /><Stat label="Against the last visit" value={d(cur - prev)} /><Stat label="Against the best of the year" value={d(cur - best)} tone={cur < best * 0.9 ? RED : cur < best * 0.95 ? AMBER : undefined} /></div>
      {!q.guess && <Button className="mb-3" variant="soft" disabled={n >= 13} onClick={() => setN((v) => Math.min(13, v + 1))}>Next visit, 3 months later</Button>}
      <Guess q={q} ask="What is this course?" right={f.kind} options={FEV_KINDS} />
      {q.guess && <div className="mt-3"><Verdict tone={f.kind === 'noise' || f.kind === 'attack' ? 'ok' : 'warn'} title={`${k.l}: ${d(f.slope)} points a year, now ${Math.round((f.last / Math.max(1, first)) * 100)}% of the first year’s best`}>{k.act} {f.kind === 'slope' ? 'Without a modulator the mean loss in the registry is 1.92 points a year; this child loses faster.' : ''}</Verdict></div>}
      <p className="mt-2 text-xs text-muted-foreground">Compared with the last visit, a slow slide always looks small. The usual alarm, a 10% fall, is close to test noise, so symptoms and weight decide. See <Go id="trend-noise">when a change is real</Go>.</p>
      <div className="mt-3"><Next onClick={() => { q.next(); setN(7); }} /></div>
    </Frame>
  );
}

/* ───────────── 3c. enzymes ───────────── */
interface Enz { kg: number; cap: number; meal: number; meals: number; snack: number; snacks: number; grease: boolean }
function EnzymeDose() {
  const [v, setV] = useState<Enz>({ kg: 24, cap: 12000, meal: 4, meals: 3, snack: 2, snacks: 2, grease: true }); const [baby, setBaby] = useState(false); const [feed, setFeed] = useState(3000); const [feeds, setFeeds] = useState(8); const [bkg, setBkg] = useState(4);
  const r = enzymes(v.kg, v.cap, v.meal, v.meals, v.snack, v.snacks); const bm = Math.round(feed / bkg), bd = Math.round((feed * feeds) / bkg); const meal = baby ? bm : r.meal, day = baby ? bd : r.day; const over = meal > 2500 || day > 10000; const danger = meal > 6000;
  const gx = (u: number) => 8 + (clamp(u, 0, 7000) / 7000) * 344; const dx = (u: number) => 8 + (clamp(u, 0, 16000) / 16000) * 344; const set = (p: Partial<Enz>) => setV({ ...v, ...p });
  const nextCaps = v.meal + 1; const nextUnits = enzymes(v.kg, v.cap, nextCaps, v.meals, v.snack, v.snacks);
  return (
    <Frame id="enzyme-dose" title="Pancreatic enzymes: how much is enough" sub="Count lipase units per kilogram for each meal and for the day." src={['cc-cf-pert', 'cc-cf-infant']}>
      <Segmented value={baby ? 'b' : 'c'} options={[{ v: 'c', l: 'Over 2 years' }, { v: 'b', l: 'Under 2 years' }]} onChange={(x) => setBaby(x === 'b')} />
      <div className="mt-3">
        {baby ? <><Presets items={[{ l: '3 weeks, 3.6 kg', v: [3.6, 2500, 8] }, { l: '6 months, 7 kg', v: [7, 4000, 6] }, { l: '14 months, 10 kg', v: [10, 5000, 5] }]} onPick={(x) => { setBkg(x[0]); setFeed(x[1]); setFeeds(x[2]); }} /><div className="grid gap-3 sm:grid-cols-3"><Slider label="Weight" value={bkg} min={2.5} max={14} step={0.1} unit=" kg" onChange={setBkg} /><Slider label="Lipase a feed" value={feed} min={1000} max={12000} step={500} unit=" units" onChange={setFeed} hint="Usual range 2,000 to 5,000" /><Slider label="Feeds a day" value={feeds} min={3} max={12} onChange={setFeeds} /></div></>
          : <><Presets items={[{ l: 'Age 7, 24 kg, greasy stools', v: { kg: 24, cap: 12000, meal: 4, meals: 3, snack: 2, snacks: 2, grease: true } }, { l: 'Age 7, on too much', v: { kg: 24, cap: 12000, meal: 6, meals: 3, snack: 3, snacks: 3, grease: true } }, { l: 'Age 15, 50 kg', v: { kg: 50, cap: 24000, meal: 4, meals: 3, snack: 2, snacks: 2, grease: false } }, { l: 'Adult, 68 kg', v: { kg: 68, cap: 24000, meal: 5, meals: 3, snack: 2, snacks: 1, grease: false } }]} onPick={(x) => setV(x)} />
            <div className="grid gap-3 sm:grid-cols-2"><Slider label="Weight" value={v.kg} min={8} max={100} unit=" kg" onChange={(x) => set({ kg: x })} /><Segmented label="Lipase units in one capsule" value={String(v.cap)} options={['3000', '6000', '12000', '24000', '36000'].map((x) => ({ v: x, l: commas(Number(x)) }))} onChange={(x) => set({ cap: Number(x) })} /><Slider label="Capsules with a meal" value={v.meal} min={1} max={15} onChange={(x) => set({ meal: x })} /><Slider label="Meals a day" value={v.meals} min={1} max={5} onChange={(x) => set({ meals: x })} /><Slider label="Capsules with a snack" value={v.snack} min={0} max={10} onChange={(x) => set({ snack: x })} hint="Usually half the meal dose" /><Slider label="Snacks a day" value={v.snacks} min={0} max={5} onChange={(x) => set({ snacks: x })} /></div>
            <div className="mt-2"><Toggle label="Still greasy stools, gas or poor weight gain" on={v.grease} onChange={(x) => set({ grease: x })} /></div></>}
      </div>
      <svg viewBox="0 0 360 142" className="mt-3 h-auto w-full" role="img" aria-label={`${meal} units per kilogram per ${baby ? 'feed' : 'meal'}, ${day} per day`}>
        <title>{`${commas(meal)} lipase units per kg per ${baby ? 'feed' : 'meal'} and ${commas(day)} per kg per day`}</title>
        <text x={8} y={12} fontSize={11} fontWeight={700} className="fill-current">units per kg, each {baby ? 'feed' : 'meal'}: {commas(meal)}</text>
        {[[0, 500, 'hsl(210 15% 60%)'], [500, 2500, 'hsl(150 55% 42%)'], [2500, 6000, 'hsl(38 88% 50%)'], [6000, 7000, 'hsl(350 70% 50%)']].map(([a, b, c]) => <rect key={String(a)} x={gx(Number(a))} y={26} width={gx(Number(b)) - gx(Number(a))} height={14} fill={String(c)} fillOpacity={0.85} />)}
        {[500, 2500, 6000].map((t) => <text key={t} x={gx(t)} y={53} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">{commas(t)}</text>)}
        <path d={`M${gx(meal)},24l-6,-8h12z`} fill="currentColor" /><rect x={gx(meal) - 1} y={24} width={2} height={18} fill="currentColor" />
        <text x={8} y={80} fontSize={11} fontWeight={700} className="fill-current">units per kg, whole day: {commas(day)}</text>
        <rect x={dx(0)} y={94} width={dx(10000) - dx(0)} height={14} fill="hsl(150 55% 42%)" fillOpacity={0.85} /><rect x={dx(10000)} y={94} width={dx(16000) - dx(10000)} height={14} fill="hsl(38 88% 50%)" fillOpacity={0.85} /><text x={dx(10000)} y={121} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">10,000</text>
        <path d={`M${dx(day)},92l-6,-8h12z`} fill="currentColor" /><rect x={dx(day) - 1} y={92} width={2} height={18} fill="currentColor" />
        <text x={8} y={138} fontSize={10} className="fill-current text-muted-foreground">green: advised. orange: above the limit. red: harm seen.</text>
      </svg>
      <div className="mt-2"><Verdict tone={danger ? 'stop' : over ? 'warn' : !baby && r.band === 'low' ? 'info' : 'ok'} title={danger ? 'Over 6,000 per kg per meal: this range has scarred the colon' : over ? 'Above the limit' : !baby && r.band === 'low' ? 'Under the usual start of 500 per kg per meal' : 'Within the limits'}>
        {over ? 'Bring it down and look for the reason it seems not to work: given after the meal, chewed or crushed, old or hot capsules, constipation, too much stomach acid, juice all day, or another disease such as celiac.' : baby ? 'Give at the start of each feed in a spoon of apple sauce, and check the mouth for beads. Go up with growth and stools, to 2,500 per kg per feed and 10,000 per kg per day at most.'
          : v.grease ? (nextUnits.meal <= 2500 && nextUnits.day <= 10000 ? `Room to go up. First ask about timing and grazing. Then ${nextCaps} capsules a meal would give ${commas(nextUnits.meal)} per kg.` : `No room for another capsule: ${nextCaps} would pass a limit. Look for another cause instead of a higher dose.`) : `Stay here and recalculate as weight changes. The most for one meal at ${v.kg} kg is ${r.maxCaps} capsule${r.maxCaps === 1 ? '' : 's'} of ${commas(v.cap)}.`}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 3d. CF visits ───────────── */
function CfVisit() {
  const [age, setAge] = useState(12); const [mod, setMod] = useState(true); const [now, setNow] = useState(0); const due = cfDue(age); const [pick, setPick] = useState('liver'); const sel = due.find((d) => d.id === pick) ?? due[0]; const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']; const month = due.filter((d) => d.months(mod).includes(now)); const newNow = due.filter((d) => d.from === age && age > 0);
  return (
    <Frame id="cf-visit" title="One year at the CF center" sub="Set the age and turn the year. Months are examples; the spacing is what counts." src={['cc-cf-infant', 'cc-cfrd', 'cc-cf-liver', 'cc-cf-mood', 'cc-cf-bone', 'cc-cf-colon', 'cc-trikafta']}>
      <div className="grid gap-3 sm:grid-cols-2"><Slider label="Age" value={age} min={0} max={60} unit=" years" onChange={setAge} /><Toggle label="Modulator started in January" on={mod} onChange={setMod} hint={age < 2 ? 'Trikafta starts at 2 years' : 'liver tests come monthly for 6 months'} /></div>
      <Presets items={[{ l: '1 year', v: 1 }, { l: '6', v: 6 }, { l: '10', v: 10 }, { l: '12', v: 12 }, { l: '18', v: 18 }, { l: '40', v: 40 }]} onPick={setAge} label="Ages where the list grows:" />
      {newNow.length > 0 && <p className="mb-2 text-sm"><b>New at {age}:</b> {newNow.map((d) => d.label.toLowerCase().replace('phq', 'PHQ').replace('gad', 'GAD')).join(', ')}.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <YearRing title={`Checks in one year at age ${age}`} now={now} picked={sel.id} onPick={setPick} items={due.map((d) => ({ id: d.id, label: d.label, hue: d.hue, months: d.months(mod && age >= 2) }))} />
        <div className="min-w-0 space-y-3">
          <Slider label="Month" value={now + 1} min={1} max={12} onChange={(v) => setNow(v - 1)} hint={M[now]} />
          <div className="text-sm" aria-live="polite"><b>{M[now]}:</b> {month.length ? month.map((d) => d.label).join(', ') : 'nothing planned; airway care, exercise and drugs go on'}.</div>
          <div className="flex flex-wrap gap-1.5">{due.map((d) => <button key={d.id} type="button" aria-pressed={d.id === sel.id} onClick={() => setPick(d.id)} className={cn('inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs', d.id === sel.id ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}><span className="h-2.5 w-2.5 rounded-full" style={{ background: `hsl(${d.hue} 68% 50%)` }} />{d.label}</button>)}</div>
          <Verdict tone="info" title={sel.label}>{sel.say}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4a. Down syndrome calendar ───────────── */
function DsCalendar() {
  const [mode, setMode] = useState<'line' | 'audit'>('line');
  return (
    <Frame id="ds-calendar" title="The Down syndrome calendar, birth to 60" sub="Move the age or let it run: the figure lights up where a check is due. Then audit made-up records." src={['cc-ds-kids', 'cc-ds-list', 'cc-ds-adult', 'cc-ds-watch']}>
      <div className="mb-3"><Segmented value={mode} options={[{ v: 'line', l: 'Calendar' }, { v: 'audit', l: 'Find the gaps' }]} onChange={setMode} /></div>
      {mode === 'line' ? <LifeTool rules={DS_RULES} max={60} first={0.5} title="Checks from birth to 60 in Down syndrome" always="White dots mark single tests: birth, 6 and 12 months, and the sleep study. Vaccines, teeth, weight and mood go beside this list at every visit." /> : <Audit make={dsAudit} note="Some checks are for all by age (echo, TSH, count, hearing, eyes, sleep study, dementia check). Others only for signs: neck films and celiac blood tests. Both kinds of mistake cost something." />}
    </Frame>
  );
}

/* ───────────── 4b. milestones ───────────── */
function MilestoneWindow() {
  const [m, setM] = useState(20); const [pick, setPick] = useState('walk'); const s = MILES.find((x) => x.id === pick) ?? MILES[0]; const L = 104, W = 360, rh = 25; const X = (v: number) => L + (clamp(v, 0, 54) / 54) * (W - L - 8); const H = 16 + MILES.length * rh + 30;
  const share = s.mean && s.sd ? reached(s.mean, s.sd, m) : null; const behind = m >= s.ds; const past = MILES.filter((x) => m >= x.ds).length;
  return (
    <Frame id="milestone-window" title="Milestones: the later, wider window" sub="Average ages for typical children and for children with Down syndrome. For sitting and walking a cohort also gives the spread." src={['cc-ds-mile', 'cc-ds-motor']}>
      <Slider label="Child’s age" value={m} min={1} max={54} unit=" months" onChange={setM} />
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-auto w-full" role="group" aria-label="Average ages of milestones">
        <title>{`At ${m} months, ${past} of ${MILES.length} average ages for Down syndrome have passed`}</title>
        {[0, 12, 24, 36, 48].map((t) => <g key={t}><line x1={X(t)} x2={X(t)} y1={10} y2={H - 28} stroke="currentColor" strokeOpacity={0.14} /><text x={X(t)} y={H - 16} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">{t}</text></g>)}
        <text x={(L + W) / 2} y={H - 3} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">months</text>
        {MILES.map((x, i) => { const y = 14 + i * rh; const on = x.id === s.id; return (
          <g key={x.id} {...press(() => setPick(x.id))} aria-label={`${x.name}: typical ${x.typical} months, Down syndrome ${x.ds} months`} className="cursor-pointer">
            <rect x={0} y={y} width={W} height={rh - 3} rx={5} fill={on ? 'hsl(var(--muted))' : 'transparent'} /><text x={4} y={y + 14} fontSize={10.5} fontWeight={on ? 700 : 400} className="fill-current">{x.name}</text>
            {x.mean && x.sd && <rect x={X(Math.max(1, x.mean - x.sd))} y={y + 5} width={X(x.mean + x.sd) - X(Math.max(1, x.mean - x.sd))} height={12} rx={6} fill="hsl(262 60% 58% / .28)" />}
            <line x1={X(x.typical)} x2={X(x.ds)} y1={y + 11} y2={y + 11} stroke="hsl(262 60% 58%)" strokeWidth={3} strokeOpacity={0.55} /><rect x={X(x.typical) - 4} y={y + 7} width={8} height={8} fill="hsl(200 25% 55%)" /><circle cx={X(x.ds)} cy={y + 11} r={5} fill="hsl(262 65% 55%)" />
          </g>
        ); })}
        <line x1={X(m)} x2={X(m)} y1={8} y2={H - 28} stroke="hsl(var(--primary))" strokeWidth={2} />
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5" style={{ background: 'hsl(200 25% 55%)' }} />typical average</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: 'hsl(262 65% 55%)' }} />Down syndrome average</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full" style={{ background: 'hsl(262 60% 58% / .28)' }} />one standard deviation each way</span></div>
      {share !== null && s.mean && s.sd ? (
        <div className="mt-3">
          <Crowd title={`Of 100 children with Down syndrome at ${m} months`} groups={[{ count: Math.round(share * 100), label: `${s.id === 'walk' ? 'walk' : 'sit alone'} by ${m} months`, hue: 262 }]} />
          <p className="mt-1 text-xs text-muted-foreground">Worked out from the cohort’s mean of {s.mean} months and standard deviation of {s.sd}, as a skewed curve that starts at birth: an estimate, not a count.</p>
        </div>
      ) : <p className="mt-3 text-sm text-muted-foreground">Only averages are published in this source for “{s.name.toLowerCase()}”: half of the children are later than the average, and that alone is not a warning.</p>}
      <div className="mt-3"><Verdict tone={share !== null && share > 0.9 ? 'warn' : behind ? 'info' : 'ok'} title={`${s.name} at ${m} months: ${share !== null && share > 0.9 ? 'late even for Down syndrome' : behind ? 'past the average' : 'before the average'}`}>{share !== null && share > 0.9 ? 'Look for a second reason: heart, thyroid, hearing or sight, seizures, a pressed neck cord, autism. Do not call it “just Down syndrome”.' : 'Therapy starts at birth and does not wait for a missed date. Compare the child with their own last visit. A skill that is lost is always a warning, at any age.'}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 4c. TSH ───────────── */
const TSH_ACTS: { v: TshAct; l: string }[] = [{ v: 'yearly', l: 'Usual schedule' }, { v: 'watch', l: 'Repeat in months, no drug' }, { v: 'treat', l: 'Start levothyroxine' }];
function TshInDs() {
  const q = useQuiz<TshAct>(1); const r = useMemo(() => tshRun(q.seed), [q.seed]); const show = q.guess ? r.pts.length : r.cut; const now = r.pts[r.cut - 1]; const hi = Math.max(12, ...r.pts.slice(0, show).map((p) => p[1])) * 1.1;
  return (
    <Frame id="tsh-in-ds" title="A raised TSH: wait, watch or treat?" sub="Four tests to 18 months of age, then your decision, then the years that followed. Generated, a teaching model." src={['cc-ds-tsh', 'cc-ds-kids']}>
      <Trend h={215} x={[0, q.guess ? 6 : 2]} y={[0, Math.ceil(hi / 5) * 5]} xLabel="Age, years" yLabel="TSH, mIU/L" title="TSH over the first years" band={{ lo: 0.5, hi: 5, label: 'up to 5' }} now={now[0]} marks={q.guess ? [{ t: now[0], label: 'your decision', hue: 262 }] : []} series={[{ name: 'TSH', pts: r.pts.slice(0, show), hue: 200, dots: true }]} />
      <div className="mt-2 overflow-x-auto"><table className="w-full text-xs tabular-nums sm:text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-1 font-medium">Age</th>{r.pts.slice(0, r.cut).map((p) => <th key={p[0]} className="px-2 font-medium">{p[0] === 0 ? 'birth' : `${p[0] * 12} mo`}</th>)}</tr></thead><tbody><tr className="border-t"><td className="py-1">TSH</td>{r.pts.slice(0, r.cut).map((p) => <td key={p[0]} className={cn('px-2', p[1] > 5 && 'font-bold text-amber-700 dark:text-amber-300')}>{p[1]}</td>)}</tr><tr className="border-t"><td className="py-1">Free T4</td>{r.pts.slice(0, r.cut).map((p, i) => <td key={p[0]} className={cn('px-2', r.ft4[i] === 'low' && 'font-bold text-rose-700 dark:text-rose-300')}>{r.ft4[i]}</td>)}</tr></tbody></table></div>
      <p className="my-2 text-sm">Antibodies: {r.anti ? 'positive' : 'negative'}. Goiter: {r.goiter ? 'yes' : 'no'}.</p>
      <Guess q={q} ask="At 18 months, what do you do?" right={r.right} options={TSH_ACTS} />
      {q.guess && <div className="mt-3"><Verdict tone={r.right === 'treat' ? 'stop' : r.right === 'watch' ? 'info' : 'ok'} title={r.why}>{r.later}</Verdict></div>}
      <div className="mt-3"><Next onClick={q.next}>Next child</Next></div>
      <p className="mt-2 text-xs text-muted-foreground">The rule used here: low free T4 is treated; TSH above 5 with normal free T4 is repeated within months. Many consider treatment above 10 with antibodies or a goiter. There is no worldwide agreement, and babies are treated sooner. Dose: Endo Master.</p>
    </Frame>
  );
}

// Children with complex and inherited conditions.
export const TOOLS_CC: Record<string, () => ReactElement> = {
  'care-map': () => <CareMap />,
  'tube-trouble': () => <TubeTrouble />,
  'emergency-page': () => <EmergencyPage />,
  'sickle-years': () => <SickleYears />,
  'sickling-lab': () => <SicklingLab />,
  'tcd-reader': () => <TcdReader />,
  'hydroxy-steps': () => <HydroxySteps />,
  'cftr-gate': () => <CftrGate />,
  'fev-trend': () => <FevTrend />,
  'enzyme-dose': () => <EnzymeDose />,
  'cf-visit': () => <CfVisit />,
  'ds-calendar': () => <DsCalendar />,
  'milestone-window': () => <MilestoneWindow />,
  'tsh-in-ds': () => <TshInDs />,
};
