/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Key, Trend } from '@/components/care/Trend';
import { pathOf } from '@/lib/plot';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  EF_GROUP_NAME, LOOP_BIOAV, LOOP_HALF, NYHA_TEXT, PROFILE_MOVE, PROFILE_N, PROFILE_NAME, PV_DRUG, PV_PRESET,
  angleOffset, clamp, coOf, diurCurve, edp, efGroup, efGroupEsc, efOf, fromFurosemide, genCongestion, genHeart,
  h2Band, h2Odds, h2Parts, h2Text, h2fpef, improved, ivOf, jvpMmHg, jvpWater, meniscusAt, natriuresis, normalEf,
  ntRead, nyhaOf, profileOf, pvLoop, round, starling, starlingCurve, toFurosemide, weightCall, weightLog, weightOdds,
  type EfGroup, type Loop, type Profile, type PvIn,
} from '@/lib/clinical/fa';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(32 92% 40%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const MUSCLE = 'hsl(350 35% 58%)';
const BLOOD = 'hsl(350 80% 72%)';

function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
/** Running score for guess-first tools. */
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
const NextBtn = ({ onClick, label = 'Next patient' }: { onClick: () => void; label?: string }) => (
  <Button variant="outline" onClick={onClick}><Shuffle className="h-4 w-4" /> {label}</Button>
);
const Grid = ({ children, cols = 3 }: { children: ReactNode; cols?: number }) => (
  <div className={cn('grid gap-2', cols === 2 ? 'grid-cols-2' : cols === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3')}>{children}</div>
);

/* ─────────────── 1. ef-heart ─────────────── */

/** Where in the beat we are: 0 at end-diastole, 1 at end-systole. */
const beatPhase = (t: number) => {
  const p = (t / 0.85) % 1; // about 70 beats a minute
  return p < 0.35 ? Math.sin((p / 0.35) * (Math.PI / 2)) : p < 0.75 ? Math.cos(((p - 0.35) / 0.4) * (Math.PI / 2)) : 0;
};
function HeartCut({ edv, esv, wall, phase, label }: { edv: number; esv: number; wall: number; phase: number; label: string }) {
  const vol = edv - (edv - esv) * clamp(phase, 0, 1);
  const rx = 6.9 * Math.cbrt(Math.max(5, vol));
  const ry = rx * 1.3;
  const w = clamp(wall, 0.5, 2.2) * 13;
  const cx = 150, cy = 140;
  const open = phase < 0.1 || phase > 0.95; // the valve from the atrium
  return (
    <svg viewBox="0 0 360 252" className="h-auto w-full" role="img" aria-label={label}>
      <title>{label}</title>
      <ellipse cx={(cx - (rx + w) * 0.9).toFixed(1)} cy={cy + 6} rx={((rx + w) * 0.85).toFixed(1)} ry={((ry + w) * 0.85).toFixed(1)} fill="hsl(212 50% 72% / .55)" stroke="hsl(212 45% 55%)" strokeWidth={1.2} />
      <text x={Math.max(30, cx - (rx + w) * 1.5)} y={cy + 10} fontSize={11} textAnchor="middle" className="fill-current text-muted-foreground">right</text>
      <ellipse cx={cx} cy={cy} rx={rx + w} ry={ry + w} fill={MUSCLE} stroke="hsl(350 40% 40%)" strokeWidth={1.2} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={BLOOD} />
      <ellipse cx={cx} cy={Math.max(26, cy - ry - w - 22)} rx={28} ry={18} fill="hsl(350 60% 85%)" stroke="hsl(350 40% 50%)" strokeWidth={1.1} />
      <text x={cx} y={Math.max(30, cy - ry - w - 18)} fontSize={11} textAnchor="middle" className="fill-current text-muted-foreground">atrium</text>
      <g stroke="hsl(350 40% 40%)" strokeWidth={2} fill="none">
        {open
          ? <><path d={`M${cx - 13},${cy - ry - w - 3} l-4,14`} /><path d={`M${cx + 13},${cy - ry - w - 3} l4,14`} /></>
          : <path d={`M${cx - 15},${cy - ry - w - 1} h30`} />}
      </g>
      <path d={`M${cx + rx + w - 6},${cy - ry - w + 10} q32,-30 50,-2`} fill="none" stroke="hsl(350 55% 62%)" strokeWidth={15} strokeLinecap="round" />
      <text x={Math.min(340, cx + rx + w + 44)} y={Math.max(24, cy - ry - w - 4)} fontSize={11} textAnchor="middle" className="fill-current text-muted-foreground">aorta</text>
      <line x1={cx} y1={cy + ry} x2={cx} y2={cy + ry + w} stroke="hsl(var(--foreground))" strokeOpacity={0.6} strokeWidth={1} />
      <text x={cx + 6} y={cy + ry + w + 1} fontSize={11} className="fill-current text-muted-foreground">{`wall ${round(wall, 1)} cm`}</text>
      <text x={14} y={22} fontSize={12} className="fill-current font-semibold">{`${Math.round(vol)} mL in the chamber`}</text>
      <text x={14} y={38} fontSize={11} className="fill-current text-muted-foreground">{phase < 0.5 ? 'filling' : 'ejecting'}</text>
    </svg>
  );
}
function EfHeart() {
  const [edv, setEdv] = useState(120);
  const [ef, setEf] = useState(60);
  const [wall, setWall] = useState(0.9);
  const [hr, setHr] = useState(72);
  const [compare, setCompare] = useState(true);
  const c = useClock({ rate: 1, max: 120, start: false });
  const esv = round(edv * (1 - ef / 100), 1);
  const sv = round(edv - esv, 1);
  const group = efGroup(ef);
  const phase = c.running || c.t > 0 ? beatPhase(c.t) : 0.15;
  const tone: Record<EfGroup, string> = { reduced: RED, mild: AMBER, preserved: GREEN };
  const bigEdv = 240, bigEf = round(efOf(bigEdv, bigEdv - sv));
  return (
    <Frame id="ef-heart" title="The ventricle in cross-section" sub="A teaching model of one beat: the volumes and the wall are yours to set, the drawing follows." src={['fa-afp2023', 'fa-udef2026', 'fa-pvloop']}>
      <Presets
        items={[
          { l: 'Healthy', v: { edv: 120, ef: 60, wall: 0.9 } },
          { l: 'Dilated, EF 20%', v: { edv: 240, ef: 20, wall: 0.7 } },
          { l: 'Stiff and thick, EF 60%', v: { edv: 85, ef: 60, wall: 1.5 } },
          { l: 'Improved, EF 46%', v: { edv: 165, ef: 46, wall: 0.8 } },
        ]}
        onPick={(v) => { setEdv(v.edv); setEf(v.ef); setWall(v.wall); }}
      />
      <HeartCut edv={edv} esv={esv} wall={wall} phase={phase} label={`Left ventricle in cross-section, ${edv} mL when full, ejection fraction ${ef}%`} />
      <div className="mt-3 space-y-3">
        <PlayBar c={c} label="Beat" />
        <Slider label="Volume when full" value={edv} min={60} max={320} step={5} unit=" mL" onChange={setEdv} />
        <Slider label="Ejection fraction" value={ef} min={10} max={75} unit="%" onChange={setEf} />
        <Slider label="Wall thickness" value={wall} min={0.5} max={2} step={0.1} unit=" cm" onChange={setWall} hint="Over 1.2 cm is thick. Thick walls with small ECG voltages belong to amyloid until shown otherwise." />
        <Slider label="Heart rate" value={hr} min={45} max={130} unit=" beats a minute" onChange={setHr} />
        <Grid cols={4}>
          <Stat label="Ejection fraction" value={`${ef}%`} tone={tone[group]} />
          <Stat label="Stroke volume" value={`${sv} mL`} />
          <Stat label="Left behind" value={`${esv} mL`} />
          <Stat label="Output" value={`${round(coOf(sv, hr), 1)} L/min`} />
        </Grid>
        <Verdict tone={group === 'reduced' ? 'stop' : group === 'mild' ? 'warn' : 'info'} title={`US groups: ${EF_GROUP_NAME[group]}`}>
          Europe since 2026 calls this {efGroupEsc(ef)}, because the mildly reduced group was dropped and reduced now means under 50%. Normal starts at about {normalEf('f')}% for women and {normalEf('m')}% for men.
          {improved(20, ef) ? ' A heart that read 20% and now reads this counts as improved, and keeps every drug it improved on.' : ''}
        </Verdict>
        <Toggle label="Reach the same stroke volume from a bigger chamber" on={compare} onChange={setCompare} hint="This is why a low ejection fraction is not the same as a low output." />
        {compare && (
          <Verdict tone="info" title={`${sv} mL a beat out of 240 mL reads ${bigEf}%`}>
            Stroke volume is the millilitres that leave. Ejection fraction is the share of what was there. A dilated ventricle can hand over the same {sv} mL and read {bigEf}% instead of {ef}%, because the bottom of the fraction grew. In reduced ejection fraction the fraction falls mostly because the volume when full rose.
          </Verdict>
        )}
      </div>
    </Frame>
  );
}

/* ─────────────── 2. h2fpef ─────────────── */

function Gauge({ score }: { score: number }) {
  const s = clamp(score, 0, 9);
  const cx = 180, cy = 150, r = 110;
  const at = (v: number) => Math.PI - Math.PI * (clamp(v, 0, 9) / 9);
  const pt = (a: number, rr: number) => [cx + Math.cos(a) * rr, cy - Math.sin(a) * rr] as const;
  const arc = (from: number, to: number, rr: number) => {
    const [x1, y1] = pt(at(from), rr), [x2, y2] = pt(at(to), rr);
    return `M${x1.toFixed(1)},${y1.toFixed(1)} A${rr},${rr} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}`;
  };
  const [nx, ny] = pt(at(s), r - 24);
  return (
    <svg viewBox="0 0 360 176" className="h-auto w-full" role="img" aria-label={`H2FPEF score ${s} out of 9`}>
      <title>{`H2FPEF score ${s} of 9`}</title>
      <path d={arc(0, 1.5, r)} stroke={GREEN} strokeWidth={17} fill="none" />
      <path d={arc(1.5, 5.5, r)} stroke={AMBER} strokeWidth={17} fill="none" />
      <path d={arc(5.5, 9, r)} stroke={RED} strokeWidth={17} fill="none" />
      <line x1={cx} y1={cy} x2={nx.toFixed(1)} y2={ny.toFixed(1)} stroke="hsl(var(--foreground))" strokeWidth={4} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill="hsl(var(--foreground))" />
      <text x={cx} y={cy - 40} fontSize={30} textAnchor="middle" className="fill-current font-bold">{s}</text>
      <text x={58} y={168} fontSize={11} textAnchor="middle" className="fill-current text-muted-foreground">0 to 1: out</text>
      <text x={180} y={28} fontSize={11} textAnchor="middle" className="fill-current text-muted-foreground">2 to 5: test further</text>
      <text x={306} y={168} fontSize={11} textAnchor="middle" className="fill-current text-muted-foreground">6 to 9: in</text>
    </svg>
  );
}
function H2fpef() {
  const q = useQuiz<'rule out' | 'in between' | 'rule in'>(4);
  const [own, setOwn] = useState(false);
  const [bmi, setBmi] = useState(33);
  const [drugs, setDrugs] = useState(2);
  const [af, setAf] = useState(false);
  const [pasp, setPasp] = useState(38);
  const [age, setAge] = useState(68);
  const [ee, setEe] = useState(11);
  const g = useMemo(() => genHeart(q.seed * 31 + 5), [q.seed]);
  const input = own ? { bmi, drugs, af, pasp, age, ee } : { bmi: g.bmi, drugs: g.drugs, af: g.af, pasp: g.pasp, age: g.age, ee: g.ee };
  const score = h2fpef(input);
  const parts = h2Parts(input);
  const band = h2Band(score) as 'rule out' | 'in between' | 'rule in';
  return (
    <Frame id="h2fpef" title="H2FPEF: is this breathlessness HFpEF?" sub="Six items, nine points, built in 414 people whose filling pressures were measured at catheter." src={['fa-h2fpef', 'fa-h2val', 'fa-ecdp2026']}>
      <Gauge score={score} />
      <div className="mt-3 space-y-3">
        <Toggle label="Set the six items myself" on={own} onChange={setOwn} hint={own ? 'Switch back for a new patient each time.' : `${g.name}, ${g.age}: ${g.story}`} />
        {own ? (
          <div className="space-y-3">
            <Slider label="BMI (2 points over 30)" value={bmi} min={18} max={50} step={0.5} unit=" kg/m2" onChange={setBmi} />
            <Slider label="Blood pressure drugs (1 point for 2 or more)" value={drugs} min={0} max={5} onChange={setDrugs} />
            <Slider label="Lung artery pressure on echo (1 point over 35)" value={pasp} min={15} max={70} unit=" mmHg" onChange={setPasp} />
            <Slider label="Age (1 point over 60)" value={age} min={25} max={95} unit=" years" onChange={setAge} />
            <Slider label="E/e' (1 point over 9)" value={ee} min={4} max={25} step={0.5} onChange={setEe} />
            <Toggle label="Atrial fibrillation (3 points)" on={af} onChange={setAf} hint="The heaviest item on the list: a fibrillating atrium keeps the stiff ventricle company." />
          </div>
        ) : (
          <>
            <Guess q={q} options={[{ v: 'rule out', l: 'Out (0 to 1)' }, { v: 'in between', l: 'In between (2 to 5)' }, { v: 'rule in', l: 'In (6 to 9)' }]} right={band} ask="Where does this patient land?" />
            {q.guess && <NextBtn onClick={q.next} />}
          </>
        )}
        {(own || q.guess) && (
          <>
            <ul className="space-y-1 text-sm">
              {parts.map((p) => (
                <li key={p.key} className="flex items-baseline justify-between gap-2 rounded-lg bg-muted/60 px-2.5 py-1.5">
                  <span className="min-w-0"><span className="font-medium">{p.key}.</span> {p.label}</span>
                  <span className={cn('shrink-0 font-semibold tabular-nums', p.met ? 'text-rose-600 dark:text-rose-400' : 'text-muted-foreground')}>{p.points} of {p.max}</span>
                </li>
              ))}
            </ul>
            <Verdict tone={band === 'rule in' ? 'stop' : band === 'rule out' ? 'ok' : 'warn'} title={`${score} of 9: ${band}`}>
              {h2Text(score)} Each point about doubles the odds (odds ratio 1.98 a point, so about {round(h2Odds(score), 1)} times the odds of someone scoring 0). In a later clinic cohort 7% of those scoring 0 and 36% of those scoring 1 still had HFpEF, so a low score lowers the chance without closing the question.
            </Verdict>
          </>
        )}
      </div>
    </Frame>
  );
}

/* ─────────────── 3. bnp-lens ─────────────── */

function BnpLens() {
  const [value, setValue] = useState(420);
  const [age, setAge] = useState(68);
  const [bmi, setBmi] = useState(31);
  const [egfr, setEgfr] = useState(55);
  const [af, setAf] = useState(false);
  const [setting, setSetting] = useState<'clinic' | 'acute'>('clinic');
  const r = ntRead({ age, bmi, af, egfr, setting, value });
  const top = Math.max(value * 1.4, r.cut * 1.6, 400);
  const bar = (v: number) => `${clamp((v / top) * 100, 0, 100)}%`;
  return (
    <Frame id="bnp-lens" title="The same NT-proBNP, read four ways" sub="One number, four things that move the line it is held against." src={['fa-hfa2023', 'fa-icon', 'fa-ada2022', 'fa-udef2026']}>
      <Presets
        items={[
          { l: 'Clinic, 44 years, slim', v: { setting: 'clinic' as const, age: 44, bmi: 23, egfr: 95, af: false, value: 180 } },
          { l: 'Clinic, BMI 42', v: { setting: 'clinic' as const, age: 62, bmi: 42, egfr: 80, af: false, value: 190 } },
          { l: 'Emergency, 80 years', v: { setting: 'acute' as const, age: 80, bmi: 26, egfr: 40, af: true, value: 1500 } },
          { l: 'Emergency, rule out', v: { setting: 'acute' as const, age: 55, bmi: 24, egfr: 90, af: false, value: 180 } },
        ]}
        onPick={(v) => { setSetting(v.setting); setAge(v.age); setBmi(v.bmi); setEgfr(v.egfr); setAf(v.af); setValue(v.value); }}
      />
      <div className="space-y-3">
        <Segmented value={setting} onChange={setSetting} label="Where you are" options={[{ v: 'clinic', l: 'Clinic, weeks of it' }, { v: 'acute', l: 'Emergency, breathless now' }]} />
        <Slider label="NT-proBNP" value={value} min={20} max={6000} step={10} unit=" pg/mL" onChange={setValue} />
        <Slider label="Age" value={age} min={20} max={95} unit=" years" onChange={setAge} />
        <Slider label="BMI" value={bmi} min={17} max={50} step={0.5} unit=" kg/m2" onChange={setBmi} />
        <Slider label="eGFR" value={egfr} min={10} max={120} unit=" mL/min/1.73 m2" onChange={setEgfr} />
        <Toggle label="Atrial fibrillation" on={af} onChange={setAf} />
        <div className="space-y-1.5" aria-live="polite">
          {[
            { l: 'This value', v: value, c: BLUE },
            { l: `Rule out (${r.ruleOut})`, v: r.ruleOut, c: GREEN },
            { l: `Rule in for this age and size (${r.cut})`, v: r.cut, c: RED },
          ].map((row) => (
            <div key={row.l}>
              <div className="flex justify-between text-xs"><span className="min-w-0">{row.l}</span><span className="shrink-0 tabular-nums">{row.v} pg/mL</span></div>
              <div className="h-3 w-full rounded-full bg-muted"><div className="h-3 rounded-full" style={{ width: bar(row.v), background: row.c }} /></div>
            </div>
          ))}
        </div>
        <Verdict tone={r.verdict === 'in' ? 'stop' : r.verdict === 'out' ? 'ok' : 'warn'} title={r.verdict === 'in' ? 'Above the rule-in line' : r.verdict === 'out' ? 'Below the rule-out line' : 'In the grey band'}>
          {r.verdict === 'out' ? `Under ${r.ruleOut} pg/mL heart failure is very unlikely, and this is where the test earns its keep: in the emergency department, under 300 pg/mL carried a negative predictive value of 98%. Look elsewhere for the breathlessness.` : null}
          {r.verdict === 'in' ? `Over ${r.cut} pg/mL the diagnosis is likely enough to act on, but the number names no cause. Get the echo.` : null}
          {r.verdict === 'grey' ? `Between ${r.ruleOut} and ${r.cut} pg/mL the test has not decided. The echo and the examination do.` : null}
          {r.pulls.length > 0 && <ul className="mt-1 list-disc space-y-0.5 pl-4">{r.pulls.map((p) => <li key={p}>{p}</li>)}</ul>}
        </Verdict>
        <p className="text-xs text-muted-foreground">
          The thresholds behind the bars: clinic 125, 250 and 500 pg/mL for under 50, 50 to 74 and 75 or over; emergency 450, 900 and 1,800 pg/mL for under 50, 50 to 75 and over 75. Sacubitril raises BNP and leaves NT-proBNP alone, so in anyone taking it, follow NT-proBNP.
        </p>
      </div>
    </Frame>
  );
}

/* ─────────────── 4. hf-stage ─────────────── */

type Limit = 'none' | 'ordinary' | 'less' | 'rest';
function HfStage() {
  const q = useQuiz<'A' | 'B' | 'C' | 'D'>(2);
  const g = useMemo(() => genHeart(q.seed * 17 + 3), [q.seed]);
  const R = ((Math.imul(q.seed, 2654435761) >>> 0) % 1000) / 1000;
  const ef = round(efOf(g.edv, g.esv));
  const everSymptoms = R > 0.35;
  const restSymptoms = R > 0.86;
  const structure = ef < 50 || g.wall >= 1.2;
  const peptide = g.ee > 9;
  const stage: 'A' | 'B' | 'C' | 'D' = restSymptoms ? 'D' : everSymptoms ? 'C' : structure || peptide ? 'B' : 'A';
  const limit: Limit = restSymptoms ? 'rest' : everSymptoms ? (R > 0.6 ? 'less' : 'ordinary') : 'none';
  const nyha = nyhaOf(limit);
  const roman = ['', 'I', 'II', 'III', 'IV'];
  const [treated, setTreated] = useState(false);
  return (
    <Frame id="hf-stage" title="Stage and class: one ratchet, one dial" sub="A new person each time. The stage never goes back; the class moves with the week." src={['fa-udef2026', 'fa-afp2023', 'fa-cardioth']}>
      <div className="rounded-xl border p-3 text-sm">
        <div className="font-semibold">{g.name}, {g.age} years</div>
        <p className="mt-0.5 text-muted-foreground">{g.story}</p>
        <ul className="mt-1.5 space-y-0.5">
          <li>Echo: ejection fraction {ef}%, wall {round(g.wall, 1)} cm, E/e&apos; {round(g.ee, 1)}</li>
          <li>Symptoms: {restSymptoms ? 'breathless at rest, two admissions this year' : everSymptoms ? (R > 0.6 ? 'breathless on less than ordinary effort' : 'breathless on ordinary effort') : 'none now and none in the past'}</li>
          <li>Risks: {g.bmi >= 30 ? 'obesity, ' : ''}{g.af ? 'atrial fibrillation, ' : ''}high blood pressure</li>
        </ul>
      </div>
      <div className="mt-3 space-y-3">
        <Guess q={q} options={[{ v: 'A', l: 'A, at risk' }, { v: 'B', l: 'B, pre-HF' }, { v: 'C', l: 'C, heart failure' }, { v: 'D', l: 'D, advanced' }]} right={stage} ask="Which stage?" />
        {q.guess && (
          <>
            <Grid cols={2}>
              <Stat label="Stage" value={`Stage ${stage}`} tone={stage === 'D' ? RED : stage === 'C' ? AMBER : BLUE} />
              <Stat label="Class today" value={`NYHA ${roman[nyha]}`} />
            </Grid>
            <Verdict tone="info" title={NYHA_TEXT[nyha]}>
              Stage {stage}: {stage === 'A' ? 'risks only, nothing structural, and no symptoms ever.' : stage === 'B' ? 'the echo or the peptide is abnormal and there have never been symptoms. This is where treating risk pays most.' : stage === 'C' ? 'symptoms now or at any time in the past. Once here, always here, even when the person feels well on treatment.' : 'symptoms at rest or on the least effort, or admissions that keep coming on full treatment. Time for the advanced team.'}
            </Verdict>
            <Toggle label="Three months of treatment later" on={treated} onChange={setTreated} />
            {treated && (
              <Verdict tone="ok" title={stage === 'A' || stage === 'B' ? `Still stage ${stage}, class I` : `Still stage ${stage}, now class ${roman[Math.max(1, nyha - 1)]}`}>
                {stage === 'A' || stage === 'B'
                  ? 'Nothing to improve on the ladder: the work is to hold the pressure, the sugar and the weight so that stage C never arrives.'
                  : 'The class dropped because the person can do more. The stage did not, because it counts what has happened rather than how today went. Writing "stage B" on someone whose symptoms cleared is the classic error: they still need every drug stage C calls for.'}
              </Verdict>
            )}
            <NextBtn onClick={() => { q.next(); setTreated(false); }} />
          </>
        )}
      </div>
    </Frame>
  );
}

/* ─────────────── 5. pv-loop ─────────────── */

function PvLoopTool() {
  const [p, setP] = useState<PvIn>(PV_PRESET.hfref);
  const [drug, setDrug] = useState<keyof typeof PV_DRUG>('none');
  const base = pvLoop(p);
  const d = PV_DRUG[drug];
  const treated = pvLoop({ ...p, pre: p.pre * d.pre, ea: p.ea * d.ea, ees: p.ees * d.ees });
  const vMax = Math.max(260, Math.ceil((Math.max(base.edv, treated.edv) + 30) / 20) * 20);
  const pMax = Math.max(160, Math.ceil((Math.max(base.pes, treated.pes) + 25) / 20) * 20);
  const shown = drug === 'none' ? base : treated;
  const v0 = p.v0 ?? 10, v00 = p.v00 ?? 15;
  return (
    <Frame id="pv-loop" title="Pressure and volume in one beat" sub="A teaching model: one elastance for the muscle, one number for the arteries. Anchored to a healthy ventricle of about 120 mL and 60%." src={['fa-pvloop', 'fa-espvr', 'fa-prove']}>
      <Presets
        items={[
          { l: 'Healthy', v: 'healthy' as const },
          { l: 'Reduced EF', v: 'hfref' as const },
          { l: 'Preserved EF', v: 'hfpef' as const },
        ]}
        onPick={(k) => { setP(PV_PRESET[k]); setDrug('none'); }}
      />
      <Plot
        w={360} h={250} x={[0, vMax]} y={[0, pMax]} xLabel="Volume in the ventricle (mL)" yLabel="Pressure (mmHg)"
        xTicks={[0, 60, 120, 180, 240, 300]} yTicks={[0, 40, 80, 120, 160, 200]} title="Pressure against volume through one beat"
      >
        {(sx, sy) => {
          const esLine: [number, number][] = [[v0, 0], [Math.min(vMax, v0 + pMax / Math.max(0.2, p.ees * (drug === 'none' ? 1 : d.ees))), pMax]];
          const edLine: [number, number][] = Array.from({ length: 30 }, (_, k) => { const v = v00 + ((vMax - v00) * k) / 29; return [v, Math.min(pMax, edp(v, p.beta, v00))]; });
          return (
            <>
              <path d={pathOf(edLine, sx, sy)} fill="none" stroke={BLUE} strokeWidth={1.6} strokeDasharray="4 3" />
              <path d={pathOf(esLine, sx, sy)} fill="none" stroke={RED} strokeWidth={1.6} strokeDasharray="4 3" />
              {drug !== 'none' && <path d={`${pathOf(base.loop, sx, sy)} Z`} fill="none" stroke="hsl(var(--foreground))" strokeOpacity={0.35} strokeWidth={1.6} />}
              <path d={`${pathOf(shown.loop, sx, sy)} Z`} fill="hsl(275 55% 56% / .14)" stroke={VIOLET} strokeWidth={2.4} />
              <circle cx={sx(shown.edv)} cy={sy(shown.edPress)} r={4} fill={BLUE} />
              <circle cx={sx(shown.esv)} cy={sy(shown.pes)} r={4} fill={RED} />
              <text x={sx(shown.edv) + 4} y={sy(shown.edPress) - 6} fontSize={10} className="fill-current text-muted-foreground">full</text>
              <text x={Math.max(40, sx(shown.esv) - 30)} y={sy(shown.pes) - 7} fontSize={10} className="fill-current text-muted-foreground">end of ejection</text>
            </>
          );
        }}
      </Plot>
      <Key items={[{ label: 'Filling line (stiffness)', hue: 212, dash: true }, { label: 'End-systolic line (contractility)', hue: 350, dash: true }, { label: 'This beat', hue: 275 }]} />
      <div className="mt-3 space-y-3">
        <Slider label="Preload: filling pressure" value={round(p.pre, 1)} min={3} max={34} step={0.5} unit=" mmHg" onChange={(v) => setP({ ...p, pre: v })} hint="How full the chamber gets, read as the pressure at the end of filling." />
        <Slider label="Afterload: arterial elastance" value={round(p.ea, 1)} min={0.6} max={5} step={0.1} unit=" mmHg/mL" onChange={(v) => setP({ ...p, ea: v })} hint="The load the ventricle ejects against: end-systolic pressure divided by stroke volume." />
        <Slider label="Contractility: end-systolic elastance" value={round(p.ees, 1)} min={0.3} max={5} step={0.1} unit=" mmHg/mL" onChange={(v) => setP({ ...p, ees: v })} hint="The slope of the red line. It barely moves when you change the load, which is why it stands for the muscle itself." />
        <Slider label="Stiffness of filling" value={round(p.beta * 1000, 0)} min={6} max={80} step={1} unit=" units" onChange={(v) => setP({ ...p, beta: v / 1000 })} hint="How steeply pressure rises as the chamber fills. Steep is the HFpEF problem." />
        <Segmented
          value={drug} onChange={setDrug} label="Add a drug"
          options={[{ v: 'none', l: 'None' }, { v: 'loop', l: 'Diuretic' }, { v: 'vasod', l: 'Vasodilator' }, { v: 'beta', l: 'Beta-blocker' }, { v: 'ino', l: 'Inotrope' }]}
        />
        <Grid cols={4}>
          <Stat label="Stroke volume" value={`${shown.sv} mL`} />
          <Stat label="Ejection fraction" value={`${shown.ef}%`} />
          <Stat label="Pressure at the end of filling" value={`${shown.edPress} mmHg`} tone={shown.edPress > 18 ? RED : undefined} />
          <Stat label="Pressure at the end of ejection" value={`${shown.pes} mmHg`} />
        </Grid>
        <Verdict tone={drug === 'none' ? 'info' : 'ok'} title={drug === 'none' ? `Work done this beat: ${Math.round(base.work / 100) / 10} units` : `${d.label}: stroke volume ${base.sv} to ${treated.sv} mL, filling pressure ${base.edPress} to ${treated.edPress} mmHg`}>
          {drug === 'none'
            ? 'The loop runs counter-clockwise: fill along the blue line, squeeze with both valves shut, eject to the red line, relax. The area inside is the work of the beat, and it tracks the oxygen the muscle burns.'
            : d.why}
          {shown.edPress > 18 ? ' A filling pressure over about 18 mmHg is where fluid starts to cross into the lung: that is the breathlessness, whatever the ejection fraction reads.' : ''}
        </Verdict>
      </div>
    </Frame>
  );
}

/* ─────────────── 6. spiral ─────────────── */

const BLOCKS = [
  { id: 'rasi', label: 'ARNI or ACE inhibitor', arm: 'renin-angiotensin', hue: 12, why: 'Cuts angiotensin II, the vasoconstrictor that also drives fibrosis; the neprilysin half keeps the natriuretic peptides around longer.' },
  { id: 'beta', label: 'Beta-blocker', arm: 'sympathetic', hue: 275, why: 'Takes the adrenaline drive off the muscle. Over months the chamber shrinks and the walls work better.' },
  { id: 'mra', label: 'MRA', arm: 'aldosterone', hue: 200, why: 'Blocks aldosterone at the kidney and in the muscle: less sodium held, less scar laid down.' },
  { id: 'sglt', label: 'SGLT2 inhibitor', arm: 'kidney and salt', hue: 150, why: 'Sends sodium and glucose out in the urine and unloads the kidney. The benefit shows within weeks and holds at every ejection fraction.' },
] as const;
function Spiral() {
  const [on, setOn] = useState<string[]>([]);
  const c = useClock({ rate: 2, max: 12, start: false });
  const months = round(c.t, 1);
  const blocked = on.length;
  const drive = 1 - 0.2 * blocked; // what remains of the neurohormonal push
  const months0 = Math.max(0, months);
  const efStart = 28.2, efCeiling = efStart + 9.6 * (blocked / 4);
  const ef = round(efStart + (efCeiling - efStart) * (1 - Math.exp(-months0 / 4)), 1);
  const edvi = round(86.9 - 12.7 * (blocked / 4) * (1 - Math.exp(-months0 / 4)), 1);
  const r = 26 + 16 * ((edvi - 74.2) / 12.7) + 6 * drive; // the chamber shrinks as the volume index falls
  const cx = 180, cy = 128;
  const turn = (months0 * 26) % 360;
  return (
    <Frame id="spiral" title="The neurohormone wheel" sub="A teaching model of the first year on treatment, anchored to PROVE-HF: 794 people, ejection fraction 28.2 to 37.8% and end-diastolic volume index 86.9 to 74.2 mL/m2 over 12 months." src={['fa-neuro', 'fa-prove', 'fa-esc2026']}>
      <svg viewBox="0 0 360 250" className="h-auto w-full" role="img" aria-label={`Neurohormone wheel at ${months0} months with ${blocked} of 4 classes blocked`}>
        <title>{`Neurohormone wheel, month ${months0}, ${blocked} of 4 classes blocked`}</title>
        <g transform={`rotate(${turn.toFixed(1)} ${cx} ${cy})`}>
          {BLOCKS.map((b, i) => {
            const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
            const rr = 86;
            const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
            const off = on.includes(b.id);
            return (
              <g key={b.id}>
                <path
                  d={`M${(cx + Math.cos(a - 0.5) * rr).toFixed(1)},${(cy + Math.sin(a - 0.5) * rr).toFixed(1)} A${rr},${rr} 0 0 1 ${(cx + Math.cos(a + 0.5) * rr).toFixed(1)},${(cy + Math.sin(a + 0.5) * rr).toFixed(1)}`}
                  fill="none" stroke={`hsl(${b.hue} 65% 52%)`} strokeOpacity={off ? 0.22 : 1} strokeWidth={11} strokeLinecap="round"
                />
                <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={16} fill={off ? 'hsl(var(--muted))' : `hsl(${b.hue} 65% 52%)`} stroke={`hsl(${b.hue} 55% 40%)`} strokeWidth={1.2} />
                <g transform={`rotate(${(-turn).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`}>
                  <text x={x.toFixed(1)} y={(y + 4).toFixed(1)} fontSize={13} textAnchor="middle" className="fill-current font-semibold">{off ? 'x' : String(i + 1)}</text>
                </g>
              </g>
            );
          })}
        </g>
        <ellipse cx={cx} cy={cy} rx={Math.max(14, r)} ry={Math.max(18, r * 1.25)} fill={BLOOD} stroke={MUSCLE} strokeWidth={10} />
        <text x={cx} y={cy + 4} fontSize={12} textAnchor="middle" className="fill-current font-semibold">{`EF ${ef}%`}</text>
        <text x={14} y={20} fontSize={11} className="fill-current text-muted-foreground">{`month ${months0} of 12`}</text>
        <text x={14} y={238} fontSize={11} className="fill-current text-muted-foreground">{`${blocked} of 4 arms blocked; the wheel slows as you block them`}</text>
      </svg>
      <div className="mt-3 space-y-3">
        <PlayBar c={c} label="Run the year" />
        <div className="grid gap-2 sm:grid-cols-2">
          {BLOCKS.map((b, i) => (
            <Chip key={b.id} on={on.includes(b.id)} onClick={() => setOn((s) => (s.includes(b.id) ? s.filter((x) => x !== b.id) : [...s, b.id]))}>
              {i + 1}. {b.label}
            </Chip>
          ))}
        </div>
        <Grid cols={3}>
          <Stat label="Ejection fraction" value={`${ef}%`} tone={ef >= 40 ? GREEN : AMBER} />
          <Stat label="Volume index when full" value={`${edvi} mL/m2`} />
          <Stat label="Drive remaining" value={`${Math.round(drive * 100)}%`} tone={drive < 0.5 ? GREEN : RED} />
        </Grid>
        <Verdict tone={blocked === 4 ? 'ok' : 'warn'} title={blocked === 4 ? 'All four arms blocked' : `${4 - blocked} arm${blocked === 3 ? '' : 's'} still turning`}>
          <ul className="list-disc space-y-0.5 pl-4">
            {BLOCKS.filter((b) => on.includes(b.id)).map((b) => <li key={b.id}>{b.label}: {b.why}</li>)}
          </ul>
          {blocked === 0 && 'Unblocked, the wheel feeds itself: low output raises sympathetic drive and renin, angiotensin II and aldosterone hold salt and lay down scar, and the stretched chamber keeps output low. The peptides push the other way and are overwhelmed, and neprilysin breaks them down.'}
          {blocked > 0 && blocked < 4 && ' Each class blocks a different arm, which is why they add rather than replace each other. Reverse remodeling is slow: most of the change in the volume index came over months, not days.'}
          {blocked === 4 && ' This is what the trials measured: the chamber shrinks, the ejection fraction rises, and the peptide falls. Improvement is not permission to stop, because withdrawal of treatment brought relapse in 44% within 6 months.'}
        </Verdict>
        <p className="text-xs text-muted-foreground">Doses and the order to start them live on the HFrEF page. This wheel is only the why.</p>
      </div>
    </Frame>
  );
}

/* ─────────────── 7. starling-curves ─────────────── */

function StarlingCurves() {
  const [pre, setPre] = useState(22);
  const [contract, setContract] = useState(0.45);
  const curves = useMemo(() => ([
    { label: 'Healthy', c: 1, hue: 150 },
    { label: 'Reduced EF, untreated', c: 0.45, hue: 350 },
    { label: 'Reduced EF, on treatment', c: 0.7, hue: 212 },
  ]), []);
  const sv = starling(pre, contract);
  const wet = pre >= 18;
  const low = sv < 35;
  return (
    <Frame id="starling-curves" title="Frank and Starling, with the dot in your hands" sub="A teaching model of stroke volume against filling pressure; the shape, not a measured curve." src={['fa-pvloop', 'fa-escape', 'fa-mullens']}>
      <Plot
        w={360} h={240} x={[0, 32]} y={[0, 100]} xLabel="Filling pressure (mmHg)" yLabel="Stroke volume (mL)"
        xTicks={[0, 8, 16, 24, 32]} yTicks={[0, 25, 50, 75, 100]} title="Stroke volume against filling pressure at three levels of contractility"
      >
        {(sx, sy) => (
          <>
            <rect x={sx(18)} y={sy(100)} width={sx(32) - sx(18)} height={sy(0) - sy(100)} fill="hsl(350 70% 55% / .10)" />
            <text x={sx(25)} y={sy(96)} fontSize={10} textAnchor="middle" className="fill-current text-muted-foreground">fluid crosses into the lung</text>
            {curves.map((c) => <path key={c.label} d={pathOf(starlingCurve(c.c), sx, sy)} fill="none" stroke={`hsl(${c.hue} 65% 50%)`} strokeWidth={2.2} strokeDasharray={Math.abs(c.c - contract) < 0.02 ? undefined : '5 4'} />)}
            <circle cx={sx(clamp(pre, 0, 32))} cy={sy(clamp(sv, 0, 100))} r={6} fill={VIOLET} stroke="hsl(var(--background))" strokeWidth={2} />
          </>
        )}
      </Plot>
      <Key items={[{ label: 'Healthy', hue: 150 }, { label: 'Reduced EF', hue: 350 }, { label: 'On treatment', hue: 212 }]} />
      <div className="mt-3 space-y-3">
        <Slider label="Filling pressure" value={pre} min={2} max={32} unit=" mmHg" onChange={setPre} />
        <Segmented
          value={contract < 0.6 ? 'low' : contract < 0.85 ? 'mid' : 'norm'}
          onChange={(v) => setContract(v === 'low' ? 0.45 : v === 'mid' ? 0.7 : 1)}
          label="Which curve is this heart on"
          options={[{ v: 'low', l: 'Reduced EF' }, { v: 'mid', l: 'On treatment' }, { v: 'norm', l: 'Healthy' }]}
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => setPre((v) => clamp(v + 5, 2, 32))}>Give a litre of fluid</Button>
          <Button variant="soft" onClick={() => setPre((v) => clamp(v - 5, 2, 32))}>Take a litre off</Button>
        </div>
        <Grid cols={2}>
          <Stat label="Stroke volume" value={`${sv} mL`} tone={low ? RED : GREEN} />
          <Stat label="Filling pressure" value={`${pre} mmHg`} tone={wet ? RED : GREEN} />
        </Grid>
        <Verdict tone={wet && low ? 'stop' : wet ? 'warn' : low ? 'warn' : 'ok'} title={wet && low ? 'Wet, and still not enough output' : wet ? 'Wet: congested but perfusing' : low ? 'Dry and low: little left to give' : 'Dry and warm'}>
          {wet
            ? 'On the flat part of the curve more filling buys almost no stroke volume and all of the pressure goes to the lungs and the veins. This is the sentence behind every diuretic: you are trading pressure you do not need for symptoms you can remove.'
            : 'On the steep part, filling still buys output. Take too much off here and stroke volume falls with it, which is how over-diuresis turns a wet-warm patient into a dry-cold one.'}
          {' '}High venous pressure feeds back on the kidney: in 145 admissions, those whose kidney function worsened came in with a central venous pressure of 18 against 12 mmHg, and their cardiac index was no lower.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ─────────────── 8. warm-wet ─────────────── */

type Exam = 'neck' | 'lungs' | 'legs' | 'hands' | 'pulse';
const EXAM_LABEL: Record<Exam, string> = { neck: 'Neck veins', lungs: 'Lungs and lying flat', legs: 'Legs and belly', hands: 'Hands and feet', pulse: 'Pulse pressure and sodium' };
function WarmWet() {
  const q = useQuiz<Profile>(6);
  const [done, setDone] = useState<Exam[]>([]);
  const g = useMemo(() => genCongestion(q.seed * 13 + 1), [q.seed]);
  const right = profileOf(g.wet, g.cold);
  const found: Record<Exam, string> = {
    neck: `Top of the column ${g.jvpCm > 0 ? `${round(g.jvpCm, 1)} cm above` : `${round(-g.jvpCm, 1)} cm below`} the sternal angle, so about ${jvpMmHg(g.jvpCm)} mmHg${g.jvpCm > 3 ? '. Holding the belly for 10 seconds keeps it up.' : '.'}`,
    lungs: g.orthopnea >= 2 ? `Sleeps on ${g.orthopnea} pillows and wakes short of breath. ${g.s3 ? 'A third heart sound is there.' : 'No third sound.'} Crackles at both bases.` : `Lies flat all night. ${g.s3 ? 'A third sound is there.' : 'No third sound.'} Chest clear.`,
    legs: g.legs > 0 ? `${['', 'Ankle', 'Mid-shin', 'Thigh', 'Thigh and belly'][clamp(g.legs, 1, 4)]} swelling that pits${g.kid ? '; the liver is 3 cm down' : ''}.` : `No swelling${g.kid ? '; the liver is at the costal margin' : ''}.`,
    hands: g.cold ? 'Hands and feet cool to the wrist and ankle, and the person is sleepy in the chair.' : 'Hands warm, nail beds fill in under 2 seconds, fully awake.',
    pulse: `Blood pressure ${g.sbp}/${Math.round(g.sbp - g.pulsePressure)}, so a pulse pressure of ${g.pulsePressure} mmHg (${round((g.pulsePressure / g.sbp) * 100)}% of the systolic). Sodium ${g.na} mmol/L.`,
  };
  const cell = (p: Profile) => {
    const x = p === 'A' || p === 'L' ? 28 : 186, y = p === 'A' || p === 'B' ? 36 : 134;
    return { x, y };
  };
  return (
    <Frame id="warm-wet" title="Wet or dry, warm or cold" sub="Examine, then place the patient. Shares come from 452 admissions sorted this way at the bedside." src={['fa-nohria', 'fa-escape', 'fa-pham']}>
      <div className="rounded-xl border p-3 text-sm">
        <div className="font-semibold">{g.name}, {g.age} year{g.age === 1 ? '' : 's'}{g.kid ? ' (child)' : ''}</div>
        <p className="mt-0.5 text-muted-foreground">{g.story}</p>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {(Object.keys(EXAM_LABEL) as Exam[]).map((e) => (
          <Chip key={e} on={done.includes(e)} onClick={() => setDone((s) => (s.includes(e) ? s : [...s, e]))}>{EXAM_LABEL[e]}</Chip>
        ))}
      </div>
      {done.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm" aria-live="polite">
          {done.map((e) => <li key={e} className="rounded-lg bg-muted/60 px-2.5 py-1.5"><span className="font-medium">{EXAM_LABEL[e]}:</span> {found[e]}</li>)}
        </ul>
      )}
      <div className="mt-3">
        <svg viewBox="0 0 360 230" className="h-auto w-full" role="img" aria-label="The four profiles as a two by two grid">
          <title>{q.guess ? `Placed in profile ${right}` : 'Four profiles: wet or dry against warm or cold'}</title>
          {(['A', 'B', 'L', 'C'] as Profile[]).map((p) => {
            const { x, y } = cell(p);
            const hit = q.guess === p;
            const isRight = right === p;
            return (
              <g key={p}>
                <rect x={x} y={y} width={146} height={92} rx={12} fill={q.guess && isRight ? 'hsl(150 60% 45% / .18)' : hit ? 'hsl(350 70% 55% / .16)' : 'hsl(var(--muted))'} stroke={q.guess && isRight ? GREEN : 'hsl(var(--border))'} strokeWidth={q.guess && isRight ? 2.4 : 1} />
                <text x={x + 10} y={y + 22} fontSize={12} className="fill-current font-semibold">{PROFILE_NAME[p]}</text>
                <text x={x + 10} y={y + 42} fontSize={11} className="fill-current text-muted-foreground">{p === 'A' ? 'no congestion' : p === 'B' ? 'congested, perfusing' : p === 'C' ? 'congested, low output' : 'low output, dry'}</text>
                <text x={x + 10} y={y + 60} fontSize={11} className="fill-current text-muted-foreground">{`${PROFILE_N[p]} of 452 (${Math.round((PROFILE_N[p] / 452) * 100)}%)`}</text>
                {q.guess && isRight && <circle cx={x + 128} cy={y + 70} r={8} fill={VIOLET} />}
              </g>
            );
          })}
          <text x={180} y={14} fontSize={11} textAnchor="middle" className="fill-current text-muted-foreground">dry (left) to wet (right)</text>
          <text x={12} y={122} fontSize={11} textAnchor="middle" transform="rotate(-90 12 122)" className="fill-current text-muted-foreground">warm to cold</text>
        </svg>
      </div>
      <div className="mt-2 space-y-3">
        <Guess q={q} options={(['A', 'B', 'C', 'L'] as Profile[]).map((p) => ({ v: p, l: PROFILE_NAME[p] }))} right={right} ask={done.length < 3 ? 'Examine a few things first, then place the patient' : 'Place the patient'} />
        {q.guess && (
          <>
            <Verdict tone={q.guess === right ? 'ok' : 'warn'} title={`${PROFILE_NAME[right]}. First move:`}>
              {PROFILE_MOVE[right]}
              {g.kid ? ' In a child, read the same two questions off feeding time, sweating with feeds, the liver edge and the weight line rather than off pillows and ankles.' : ''}
            </Verdict>
            <p className="text-xs text-muted-foreground">
              What carried weight at the bedside: estimated right atrial pressure of 12 mmHg or more (odds ratio 4.6) and two or more pillows (3.6) for a high wedge pressure; a third sound raised the odds of heart failure in a breathless adult about elevenfold. Crackles are the weak sign: in one series only 0 to 9% of each group had them. Being wet or cold at discharge carried a 50% higher risk of death or readmission.
            </p>
            <NextBtn onClick={() => { q.next(); setDone([]); }} />
          </>
        )}
      </div>
    </Frame>
  );
}

/* ─────────────── 9. neck-vein ─────────────── */

function NeckVein() {
  const [deg, setDeg] = useState(30);
  const [rap, setRap] = useState(14);
  const [practice, setPractice] = useState(false);
  const q = useQuiz<'low' | 'mid' | 'high'>(9);
  const hidden = practice ? 4 + ((q.seed * 7) % 16) : rap;
  const press = practice ? hidden : rap;
  const off = angleOffset(deg);
  const above = meniscusAt(press, 5); // what the bedside 5 cm rule gives
  const aboveTrue = meniscusAt(press, off);
  const band: 'low' | 'mid' | 'high' = press < 8 ? 'low' : press <= 12 ? 'mid' : 'high';
  const px = 5; // pixels a centimetre
  const a = (deg * Math.PI) / 180;
  const pivot = [60, 192];
  const dx = 118, dy = -26;
  const sx = pivot[0] + dx * Math.cos(a) + dy * Math.sin(a);
  const sy = pivot[1] - dx * Math.sin(a) + dy * Math.cos(a);
  const topY = sy - Math.max(-4, above) * px;
  return (
    <Frame id="neck-vein" title="Reading the neck veins" sub="The column of blood is a manometer: it stands as high as the pressure in the right atrium." src={['fa-jvp', 'fa-escape', 'fa-pham']}>
      <svg viewBox="0 0 360 250" className="h-auto w-full" role="img" aria-label={`Bed at ${deg} degrees, the top of the column ${round(above, 1)} cm above the sternal angle`}>
        <title>{`Neck veins with the bed at ${deg} degrees`}</title>
        <line x1={20} y1={200} x2={340} y2={200} stroke="hsl(var(--foreground))" strokeOpacity={0.3} strokeWidth={2} />
        <g transform={`rotate(${-deg} ${pivot[0]} ${pivot[1]})`}>
          <rect x={pivot[0] - 4} y={pivot[1] - 44} width={150} height={44} rx={14} fill="hsl(212 30% 70% / .5)" stroke="hsl(212 30% 50%)" strokeWidth={1.2} />
          <rect x={pivot[0] + 138} y={pivot[1] - 42} width={30} height={22} rx={9} fill="hsl(212 30% 70% / .5)" stroke="hsl(212 30% 50%)" strokeWidth={1.2} />
          <circle cx={pivot[0] + 184} cy={pivot[1] - 40} r={21} fill="hsl(212 30% 70% / .5)" stroke="hsl(212 30% 50%)" strokeWidth={1.2} />
          <circle cx={pivot[0] + 86} cy={pivot[1] - 22} r={9} fill={MUSCLE} />
        </g>
        <line x1={sx - 44} y1={sy} x2={sx + 70} y2={sy} stroke="hsl(var(--foreground))" strokeOpacity={0.45} strokeDasharray="4 3" />
        <text x={sx + 74} y={sy + 4} fontSize={10} className="fill-current text-muted-foreground">sternal angle</text>
        {[2, 4, 6, 8, 10].map((cm) => (
          <g key={cm}>
            <line x1={sx - 6} y1={sy - cm * px} x2={sx + 6} y2={sy - cm * px} stroke="hsl(var(--foreground))" strokeOpacity={0.3} />
            <text x={sx - 10} y={sy - cm * px + 3} fontSize={9} textAnchor="end" className="fill-current text-muted-foreground">{cm}</text>
          </g>
        ))}
        <line x1={sx} y1={sy} x2={sx} y2={Math.min(sy, topY)} stroke={BLUE} strokeWidth={7} strokeLinecap="round" />
        {above > 0 && <circle cx={sx} cy={topY} r={5} fill={BLUE} />}
        <text x={14} y={226} fontSize={11} className="fill-current text-muted-foreground">{above > 0 ? `top of the column ${round(above, 1)} cm above the sternal angle` : 'the column fills below the clavicle: nothing to see'}</text>
        <text x={14} y={242} fontSize={11} className="fill-current text-muted-foreground">{`bed at ${deg} degrees, right atrium marked in red`}</text>
      </svg>
      <div className="mt-3 space-y-3">
        <Segmented value={String(deg)} onChange={(v) => setDeg(Number(v))} label="Bed angle" options={[{ v: '0', l: 'Flat' }, { v: '30', l: '30 degrees' }, { v: '45', l: '45 degrees' }]} />
        <Toggle label="Practice: hide the pressure" on={practice} onChange={(v) => { setPractice(v); }} hint="Read the height off the drawing and call the band." />
        {!practice && <Slider label="True right atrial pressure" value={rap} min={2} max={24} unit=" mmHg" onChange={setRap} />}
        {practice ? (
          <>
            <Guess q={q} options={[{ v: 'low', l: 'Under 8 mmHg' }, { v: 'mid', l: '8 to 12 mmHg' }, { v: 'high', l: 'Over 12 mmHg' }]} right={band} ask="What is the pressure?" />
            {q.guess && <><Verdict tone={q.guess === band ? 'ok' : 'warn'} title={`${press} mmHg`}>Height above the angle {round(above, 1)} cm, so {jvpWater(above)} cm of water, and {jvpWater(above)} divided by 1.36 is {jvpMmHg(above)} mmHg.</Verdict><NextBtn onClick={q.next} label="Another neck" /></>}
          </>
        ) : (
          <Grid cols={3}>
            <Stat label="Above the sternal angle" value={`${round(above, 1)} cm`} />
            <Stat label="In centimetres of water" value={`${jvpWater(above)} cm`} />
            <Stat label="In mmHg" value={`${jvpMmHg(above)} mmHg`} tone={press > 12 ? RED : press >= 8 ? AMBER : GREEN} />
          </Grid>
        )}
        <Verdict tone="info" title="How the number is built">
          Height above the sternal angle, plus 5 cm for the distance down to the atrium, gives centimetres of water. Divide by 1.36 for mmHg. More than about 3 cm above the angle is already abnormal.
          {deg >= 30 ? ` The 5 cm rule understates it once the bed is up: at ${deg} degrees the real distance is about ${off} cm, which would read ${jvpMmHg(aboveTrue > 0 ? aboveTrue : 0, off)} mmHg here.` : ' Flat, the 5 cm figure is closest to right, but the column often hides above the jaw.'}
          {' '}Pick whatever angle brings the top of the column into view; the angle is not part of the measurement.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ─────────────── 10. diuretic-lab ─────────────── */

function DiureticLab() {
  const [drug, setDrug] = useState<Loop>('furosemide');
  const [route, setRoute] = useState<'po' | 'iv'>('iv');
  const [dose, setDose] = useState(40);
  const [egfr, setEgfr] = useState(45);
  const [gut, setGut] = useState(false);
  const maxDose = drug === 'bumetanide' ? 8 : drug === 'torsemide' ? 160 : 320;
  const step = drug === 'bumetanide' ? 0.5 : drug === 'torsemide' ? 5 : 10;
  const d = clamp(dose, 0, maxDose);
  const r = natriuresis({ dose: d, drug, route, egfr, gut });
  const curve = useMemo(() => diurCurve({ drug, route, egfr, gut }, maxDose), [drug, route, egfr, gut, maxDose]);
  const low = r.urineNa < 50;
  return (
    <Frame id="diuretic-lab" title="The dose-response of a loop diuretic" sub="A teaching model of one dose: a threshold, a steep middle, a ceiling. Anchored to the thresholds and equal doses used in the trials." src={['fa-wilcox', 'fa-ellison', 'fa-esc2021', 'fa-lasix', 'fa-dose']}>
      <Plot
        w={360} h={240} x={[0, maxDose]} y={[0, 200]} xLabel={`${drug} in one dose (mg)`} yLabel="Sodium out (mmol)"
        xTicks={drug === 'bumetanide' ? [0, 2, 4, 6, 8] : drug === 'torsemide' ? [0, 40, 80, 120, 160] : [0, 80, 160, 240, 320]} yTicks={[0, 50, 100, 150, 200]}
        title="Sodium out against the size of one dose"
      >
        {(sxf, syf) => {
          const thr = fromFurosemide(drug, r.thresh) / (route === 'iv' ? 2 : 1);
          const ceil = fromFurosemide(drug, r.ceilingDose) / (route === 'iv' ? 2 : 1);
          return (
            <>
              <path d={pathOf(curve, sxf, syf)} fill="none" stroke={BLUE} strokeWidth={2.4} />
              <line x1={sxf(clamp(thr, 0, maxDose))} x2={sxf(clamp(thr, 0, maxDose))} y1={syf(0)} y2={syf(200)} stroke={AMBER} strokeDasharray="4 3" strokeWidth={1.6} />
              <text x={sxf(clamp(thr, 0, maxDose)) + 3} y={syf(188)} fontSize={10} className="fill-current text-muted-foreground">threshold</text>
              <line x1={sxf(clamp(ceil, 0, maxDose))} x2={sxf(clamp(ceil, 0, maxDose))} y1={syf(0)} y2={syf(200)} stroke={RED} strokeDasharray="4 3" strokeWidth={1.6} />
              <text x={Math.min(300, sxf(clamp(ceil, 0, maxDose)) + 3)} y={syf(170)} fontSize={10} className="fill-current text-muted-foreground">ceiling</text>
              <circle cx={sxf(d)} cy={syf(clamp(r.na, 0, 200))} r={6} fill={VIOLET} stroke="hsl(var(--background))" strokeWidth={2} />
            </>
          );
        }}
      </Plot>
      <div className="mt-3 space-y-3">
        <Segmented value={drug} onChange={(v) => { setDrug(v); setDose(v === 'bumetanide' ? 1 : v === 'torsemide' ? 20 : 40); }} label="Drug" options={[{ v: 'furosemide', l: 'Furosemide' }, { v: 'torsemide', l: 'Torsemide' }, { v: 'bumetanide', l: 'Bumetanide' }]} />
        <Segmented value={route} onChange={setRoute} label="Route" options={[{ v: 'po', l: 'By mouth' }, { v: 'iv', l: 'By vein' }]} />
        <Slider label="This dose" value={d} min={0} max={maxDose} step={step} unit=" mg" onChange={setDose} />
        <Slider label="eGFR" value={egfr} min={10} max={110} unit=" mL/min/1.73 m2" onChange={setEgfr} hint="Less kidney slides the whole curve to the right: the same dose delivers less drug to the tubule." />
        <Toggle label="Swollen gut wall" on={gut} onChange={setGut} hint="Only matters by mouth: the tablet is absorbed late and the peak never reaches the threshold." />
        <Grid cols={4}>
          <Stat label="Same as furosemide" value={`${r.furo} mg`} />
          <Stat label="Threshold" value={`${r.thresh} mg`} />
          <Stat label="Ceiling" value={`${r.ceilingDose} mg`} />
          <Stat label="Urine sodium at 2 h" value={`${r.urineNa} mmol/L`} tone={low ? RED : GREEN} />
        </Grid>
        <Verdict tone={low ? 'warn' : r.over ? 'info' : 'ok'} title={low ? 'Under the target: double the dose' : r.over ? 'Past the ceiling: add a second site instead' : 'The dose is working'}>
          {low
            ? 'A spot urine sodium under 50 to 70 mmol/L at 2 hours, or urine under 100 to 150 mL an hour at 6 hours, means the dose has not cleared the threshold. Double it rather than wait for tomorrow.'
            : r.over
              ? 'Above the ceiling, more milligrams buy almost no extra sodium. What helps is a second site in the nephron (a thiazide such as hydrochlorothiazide or metolazone, or acetazolamide) or a shorter gap between doses. Adding hydrochlorothiazide took 2.3 kg off in 72 hours against 1.5 kg, at the cost of a creatinine rise in 46.5% against 17.2%.'
              : 'Keep going and read the numbers again. By vein, half the milligrams of furosemide do the work of the tablet, because 10 to 100% of a tablet is absorbed and all of an injection is.'}
        </Verdict>
        <div className="overflow-x-auto">
          <table className="w-full min-w-0 text-sm">
            <caption className="pb-1 text-left text-xs text-muted-foreground">Doses that do the same work, and how long each lasts in heart failure</caption>
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-2">Drug</th><th className="py-1 pr-2">Equal dose</th><th className="py-1 pr-2">Half-life</th><th className="py-1">Absorbed</th></tr></thead>
            <tbody>
              {(['furosemide', 'torsemide', 'bumetanide'] as Loop[]).map((k) => (
                <tr key={k} className={cn('border-t', k === drug && 'font-semibold')}>
                  <td className="py-1 pr-2 capitalize">{k}</td>
                  <td className="py-1 pr-2 tabular-nums">{fromFurosemide(k, 40)} mg</td>
                  <td className="py-1 pr-2 tabular-nums">{LOOP_HALF[k]} h</td>
                  <td className="py-1 tabular-nums">{LOOP_BIOAV[k][0]} to {LOOP_BIOAV[k][1]}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          By mouth, {d} mg of {drug} is {toFurosemide(drug, d)} mg of furosemide, and by vein {ivOf('furosemide', toFurosemide(drug, d))} mg of furosemide does the same. Switching furosemide from vein to mouth means doubling the number; torsemide and bumetanide keep theirs. Children: furosemide starts at 1 to 2 mg/kg and is not pushed past 6 mg/kg a day.
        </p>
      </div>
    </Frame>
  );
}

/* ─────────────── 11. weight-log ─────────────── */

function WeightLogTool() {
  const q = useQuiz<'water' | 'noise'>(11);
  const [days, setDays] = useState(14);
  const g = useMemo(() => {
    const r = ((Math.imul(q.seed, 48271) >>> 0) % 1000) / 1000;
    const gain = r < 0.45 ? 0 : r < 0.75 ? 1.6 : 3.2; // kg a week
    return { gain, dry: round(62 + r * 38, 1), sd: r < 0.2 ? 0.6 : 0.35 };
  }, [q.seed]);
  const pts = useMemo(() => weightLog({ seed: q.seed * 97 + 2, days, dryKg: g.dry, gainKgPerWeek: g.gain, scaleSd: g.sd }), [q.seed, days, g]);
  const call = weightCall(pts);
  const right: 'water' | 'noise' = g.gain >= 1.5 ? 'water' : 'noise';
  const lo = Math.floor(Math.min(...pts.map((p) => p[1])) - 1);
  const hi = Math.ceil(Math.max(...pts.map((p) => p[1])) + 1);
  const weekLb = round(call.week / 0.4536, 1);
  return (
    <Frame id="weight-log" title="The home scale: water or noise" sub="A generated log. One kilogram of weight is about one litre of fluid, and the same scale also records shoes, dinner and the time of day." src={['fa-chaudhry', 'fa-ahatracker', 'fa-freshup']}>
      <Trend
        series={[{ name: 'Morning weight', pts, hue: 212, dots: true }]}
        x={[0, Math.max(2, days - 1)]} y={[lo, hi]} xLabel="Day" yLabel="kg"
        title="Morning weight day by day"
        band={{ lo: g.dry - 1, hi: g.dry + 1, label: 'dry weight, give or take 1 kg' }}
        marks={[{ t: 0, label: 'log started', hue: 275 }]}
      />
      <div className="mt-3 space-y-3">
        <Slider label="Days on the log" value={days} min={5} max={30} unit=" days" onChange={setDays} />
        <Guess q={q} options={[{ v: 'water', l: 'Real fluid going on' }, { v: 'noise', l: 'Just the noise of the scale' }]} right={right} ask="Is this trend real?" />
        {q.guess && (
          <>
            <Grid cols={3}>
              <Stat label="Since yesterday" value={`${round(call.day / 0.4536, 1)} lb`} />
              <Stat label="Over the week" value={`${weekLb} lb`} tone={weekLb >= 5 ? RED : GREEN} />
              <Stat label="Odds of admission this week" value={`${weightOdds(Math.max(0, weekLb))}x`} />
            </Grid>
            <Verdict tone={call.call ? 'stop' : right === 'water' ? 'warn' : 'ok'} title={call.call ? 'This crosses the call rule' : right === 'water' ? 'Fluid is going on, slowly' : 'Noise, not water'}>
              {call.why} The home rule is a gain over 2 to 3 lb in a day or 5 lb in a week. A day-to-day wobble of about {round((g.sd * 2) / 0.4536, 1)} lb is what one scale, one set of clothes and one dinner produce, which is why the week matters more than the day.
              {right === 'water' ? ' Weight starts drifting up at least a week before an admission: against a gain of 2 lb or less, the odds of being admitted were 2.77 for 2 to 5 lb, 4.46 for 5 to 10 lb and 7.65 above 10 lb.' : ' Reacting to every blip teaches people to distrust the scale. Set the number that triggers a call, and leave the rest alone.'}
            </Verdict>
            <NextBtn onClick={q.next} label="Another log" />
          </>
        )}
        <p className="text-xs text-muted-foreground">Weigh at the same time, after passing water, before breakfast, in the same clothes. Fluid rules are not what they were: holding chronic heart failure to 1,500 mL a day did not improve how people felt and left them thirstier, and cutting sodium under 1,500 mg a day did not cut admissions or deaths. How to write a plan the person can follow sits on the sick-day page.</p>
      </div>
    </Frame>
  );
}

export const TOOLS_FA: Record<string, () => ReactElement> = {
  'ef-heart': () => <EfHeart />,
  'h2fpef': () => <H2fpef />,
  'bnp-lens': () => <BnpLens />,
  'hf-stage': () => <HfStage />,
  'pv-loop': () => <PvLoopTool />,
  'spiral': () => <Spiral />,
  'starling-curves': () => <StarlingCurves />,
  'warm-wet': () => <WarmWet />,
  'neck-vein': () => <NeckVein />,
  'diuretic-lab': () => <DiureticLab />,
  'weight-log': () => <WeightLogTool />,
};
