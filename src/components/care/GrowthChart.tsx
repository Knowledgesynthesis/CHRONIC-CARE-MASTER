import { atZ, RANGE, type Measure, type Sex } from '@/lib/growth';
import { ticks } from '@/lib/ticks';
import { useLabelScale } from '@/lib/svgScale';

const Z: [number, string][] = [[-1.881, '3'], [-1.036, '15'], [0, '50'], [1.036, '85'], [1.881, '97']];
const UNIT: Record<Measure, string> = { height: 'Height, cm', weight: 'Weight, kg', bmi: 'BMI, kg/m²' };

/** WHO percentile curves (3, 15, 50, 85, 97) with a child's points joined. from and to are ages in years; pts are [age in years, value]. */
export function GrowthChart({ measure, sex, from, to, pts, extra = [], title, h = 270 }: { measure: Measure; sex: Sex; from: number; to: number; pts: [number, number][]; extra?: { name: string; pts: [number, number][]; hue: number }[]; title: string; h?: number }) {
  const W = 360, L = 38, R = 26, T = 18, B = 32; const [ref, k] = useLabelScale(W, 1.5); const f = 10 * Math.min(1.25, k);
  const lo = Math.max(RANGE[measure][0] / 12, Math.min(from, to - 0.5)), hi = Math.min(RANGE[measure][1] / 12, Math.max(to, lo + 0.5));
  const ages = Array.from({ length: 41 }, (_, i) => lo + ((hi - lo) * i) / 40);
  const all = [...pts, ...extra.flatMap((e) => e.pts)].map((p) => p[1]).filter(Number.isFinite);
  const y0 = Math.floor(Math.min(...ages.map((a) => atZ(measure, sex, a * 12, -2.4)), ...all)); const y1 = Math.ceil(Math.max(...ages.map((a) => atZ(measure, sex, a * 12, 2.3)), ...all));
  const sx = (a: number) => L + ((a - lo) / (hi - lo)) * (W - L - R); const sy = (v: number) => h - B - ((v - y0) / Math.max(1, y1 - y0)) * (h - B - T);
  const line = (p: [number, number][]) => p.map(([a, v], i) => `${i ? 'L' : 'M'}${sx(a).toFixed(1)},${sy(v).toFixed(1)}`).join('');
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${h}`} className="h-auto w-full" role="img" aria-label={title}>
      <title>{title}</title>
      <g fontSize={f} className="text-muted-foreground">
        {ticks(y0, y1, 6).map((v) => <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="currentColor" strokeOpacity={0.12} /><text x={L - 4} y={sy(v) + 3} textAnchor="end" fill="currentColor">{v}</text></g>)}
        {ticks(lo, hi, 7).map((v) => <text key={v} x={sx(v)} y={h - B + f + 3} textAnchor="middle" fill="currentColor">{v}</text>)}
        <text x={(L + W - R) / 2} y={h - 3} textAnchor="middle" fill="currentColor">Age, years (WHO reference)</text><text x={L} y={10} fill="currentColor">{UNIT[measure]}</text>
        {Z.map(([z, l]) => <g key={l}><path d={line(ages.map((a) => [a, atZ(measure, sex, a * 12, z)]))} fill="none" stroke="currentColor" strokeOpacity={z === 0 ? 0.75 : 0.4} strokeWidth={z === 0 ? 1.4 : 0.9} /><text x={W - R + 3} y={sy(atZ(measure, sex, hi * 12, z)) + 3} fill="currentColor">{l}</text></g>)}
      </g>
      {[...extra, { name: 'child', pts, hue: 246 }].map((e) => <g key={e.name} stroke={`hsl(${e.hue} 70% 55%)`} fill={`hsl(${e.hue} 70% 55%)`}><path d={line(e.pts)} fill="none" strokeWidth={2.2} />{e.pts.map(([a, v], i) => <circle key={i} cx={sx(a)} cy={sy(v)} r={3.2} strokeWidth={0} />)}</g>)}
    </svg>
  );
}
