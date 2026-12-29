import { useLabelScale } from '@/lib/svgScale';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export interface RingItem { id: string; label: string; months: number[]; hue: number }

/** One year of care as a ring: one track per kind of check, a dot in each month (0 to 11) it is due. now marks the present month. */
export function YearRing({ items, now, title, onPick, picked, labels = MONTHS }: { items: RingItem[]; now?: number; title: string; onPick?: (id: string) => void; picked?: string; labels?: string[] }) {
  const [ref, k] = useLabelScale(300, 1.5); const c = 150; const R0 = 112; const gap = Math.min(17, 78 / Math.max(1, items.length));
  const at = (m: number, r: number) => { const a = (m / labels.length) * 2 * Math.PI - Math.PI / 2; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; };
  return (
    <svg ref={ref} viewBox="0 0 300 300" className="mx-auto h-auto w-full max-w-[320px]" role={onPick ? 'group' : 'img'} aria-label={title}>
      <title>{title}</title>
      {labels.map((m, i) => { const [x, y] = at(i, 134); const on = now === i; return <text key={m} x={x} y={y + 4} textAnchor="middle" fontSize={11 * k} fontWeight={on ? 700 : 400} className={on ? 'fill-primary' : 'fill-current text-muted-foreground'}>{m}</text>; })}
      {now !== undefined && (() => { const [x, y] = at(now, 122); return <line x1={c} y1={c} x2={x} y2={y} stroke="hsl(var(--primary))" strokeWidth={1.5} strokeOpacity={0.6} />; })()}
      {items.map((it, i) => {
        const r = R0 - i * gap; const on = picked === undefined || picked === it.id;
        return (
          <g key={it.id} opacity={on ? 1 : 0.25} {...(onPick ? { role: 'button', tabIndex: 0, 'aria-label': `${it.label}: ${it.months.length ? it.months.map((m) => labels[m] ?? '').join(', ') : 'not due'}`, className: 'cursor-pointer', onClick: () => onPick(it.id), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(it.id); } } } : {})}>
            <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeOpacity={0.14} strokeWidth={Math.max(3, gap - 6)} />
            {it.months.map((m) => { const [x, y] = at(m, r); return <circle key={m} cx={x} cy={y} r={Math.min(6.5, gap / 2 - 1)} fill={`hsl(${it.hue} 68% 50%)`} />; })}
          </g>
        );
      })}
    </svg>
  );
}
