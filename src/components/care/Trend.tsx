import { useId } from 'react';
import { useLabelScale } from '@/lib/svgScale';
import { ticks } from '@/lib/ticks';

export interface Series { name: string; pts: [number, number][]; hue?: number; dash?: boolean; dots?: boolean; line?: boolean; faint?: boolean }
export interface Mark { t: number; label: string; hue?: number }

/**
 * A value over time: target band, event marks (drug started, visit, illness) and any number of series.
 * band shades the goal range. now draws a vertical line. Values outside the range are clipped to the frame.
 */
export function Trend({ series, x, y, xLabel, yLabel, title, band, marks = [], now, h = 220, xTicks, yTicks, fmtX }: {
  series: Series[]; x: [number, number]; y: [number, number]; xLabel: string; yLabel: string; title: string;
  band?: { lo: number; hi: number; label?: string }; marks?: Mark[]; now?: number; h?: number; xTicks?: number[]; yTicks?: number[]; fmtX?: (v: number) => string;
}) {
  const W = 360; const id = useId().replace(/:/g, ''); const [ref, k] = useLabelScale(W, 1.6); const f = 10 * Math.min(1.25, k);
  const top = marks.length ? 34 : 12; const L = 36 + (f - 10) * 2, R = 10, B = 32 + (f - 10) * 2;
  const sx = (v: number) => L + ((v - x[0]) / Math.max(1e-9, x[1] - x[0])) * (W - L - R);
  const sy = (v: number) => h - B - ((Math.min(y[1], Math.max(y[0], v)) - y[0]) / Math.max(1e-9, y[1] - y[0])) * (h - B - top);
  const n = (v: number) => v.toFixed(1);
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${h}`} className="h-auto w-full" role="img" aria-label={title}>
      <title>{title}</title>
      <defs><clipPath id={id}><rect x={L} y={top - 4} width={W - L - R} height={h - B - top + 8} /></clipPath></defs>
      {band && <g><rect x={L} width={W - L - R} y={sy(band.hi)} height={Math.max(1, sy(band.lo) - sy(band.hi))} fill="hsl(150 60% 45% / .16)" />{band.label && <text x={W - R - 3} y={Math.min(h - B - 4, sy(band.hi) + f + 1)} textAnchor="end" fontSize={f * 0.92} className="fill-emerald-700 dark:fill-emerald-300">{band.label}</text>}</g>}
      <g className="text-muted-foreground" fontSize={f}>
        {(yTicks ?? ticks(y[0], y[1], 5)).map((v) => <g key={`y${v}`}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="currentColor" strokeOpacity={0.14} /><text x={L - 4} y={sy(v) + f / 3} textAnchor="end" fill="currentColor">{v}</text></g>)}
        {(xTicks ?? ticks(x[0], x[1], 6)).map((v) => <g key={`x${v}`}><line x1={sx(v)} x2={sx(v)} y1={h - B} y2={h - B + 3} stroke="currentColor" strokeOpacity={0.6} /><text x={sx(v)} y={h - B + f + 3} textAnchor={fmtX && sx(v) > W - 18 ? 'end' : 'middle'} fill="currentColor">{fmtX ? fmtX(v) : v}</text></g>)}
        <path d={`M${L},${top - 4}V${h - B}H${W - R}`} fill="none" stroke="currentColor" strokeOpacity={0.6} />
        <text x={(L + W - R) / 2} y={h - 3} textAnchor="middle" fill="currentColor">{xLabel}</text>
        <text x={L} y={top > 20 ? 9 : 8} fill="currentColor">{yLabel}</text>
      </g>
      {marks.map((m, i) => <g key={`${m.t}-${m.label}`}><line x1={sx(m.t)} x2={sx(m.t)} y1={top - 6 + (i % 2) * 3} y2={h - B} stroke={`hsl(${m.hue ?? 262} 60% 55%)`} strokeDasharray="2 3" /><text x={Math.min(W - R - 2, Math.max(L + 2, sx(m.t)))} y={top - 8 - (i % 2) * (f + 0.5)} textAnchor={sx(m.t) > W * 0.72 ? 'end' : sx(m.t) < W * 0.28 ? 'start' : 'middle'} fontSize={f * 0.95} fill="currentColor">{m.label}</text></g>)}
      <g clipPath={`url(#${id})`}>
        {series.map((s) => (
          <g key={s.name} opacity={s.faint ? 0.4 : 1} stroke={`hsl(${s.hue ?? 246} 65% 55%)`} fill={`hsl(${s.hue ?? 246} 65% 55%)`}>
            {s.line !== false && s.pts.length > 1 && <path d={s.pts.map(([a, b], i) => `${i ? 'L' : 'M'}${n(sx(a))},${n(sy(b))}`).join('')} fill="none" strokeWidth={2.2} strokeLinejoin="round" strokeDasharray={s.dash ? '5 4' : undefined} />}
            {(s.dots || s.line === false) && s.pts.map(([a, b], i) => <circle key={i} cx={n(sx(a))} cy={n(sy(b))} r={3} strokeWidth={0} />)}
          </g>
        ))}
        {now !== undefined && <line x1={sx(now)} x2={sx(now)} y1={top - 4} y2={h - B} stroke="currentColor" strokeWidth={1.4} />}
      </g>
    </svg>
  );
}

/** Color key for a Trend, below the drawing. */
export function Key({ items }: { items: { label: string; hue: number; dash?: boolean }[] }) {
  return <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{items.map((i) => <span key={i.label} className="inline-flex items-center gap-1.5"><svg width="18" height="6" aria-hidden><line x1="0" x2="18" y1="3" y2="3" stroke={`hsl(${i.hue} 65% 55%)`} strokeWidth="2.5" strokeDasharray={i.dash ? '4 3' : undefined} /></svg>{i.label}</span>)}</div>;
}
