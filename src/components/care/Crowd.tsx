/** People out of 100 or 1,000 as figures: absolute risk with and without treatment. Groups fill in order; the rest are gray. */
export function Crowd({ n = 100, groups, title, cols }: { n?: number; groups: { count: number; label: string; hue: number }[]; title: string; cols?: number }) {
  const c = cols ?? (n > 200 ? 40 : 20); const cell = n > 200 ? 9 : 17; const rows = Math.ceil(n / c);
  const ends = groups.reduce<number[]>((a, g) => [...a, Math.min(n, (a[a.length - 1] ?? 0) + Math.max(0, Math.round(g.count)))], []);
  const hue = (i: number) => { const k = ends.findIndex((e) => i < e); return k < 0 ? null : groups[k].hue; };
  return (
    <figure>
      <svg viewBox={`0 0 ${c * cell} ${rows * cell * 1.15}`} className="h-auto w-full" role="img" aria-label={title}>
        <title>{title}</title>
        {Array.from({ length: n }, (_, i) => { const q = hue(i); const x = (i % c) * cell + cell / 2, y = Math.floor(i / c) * cell * 1.15; const f = q === null ? 'currentColor' : `hsl(${q} 70% 50%)`; return <g key={i} fill={f} fillOpacity={q === null ? 0.2 : 1}><circle cx={x} cy={y + cell * 0.26} r={cell * 0.17} /><rect x={x - cell * 0.22} y={y + cell * 0.47} width={cell * 0.44} height={cell * 0.55} rx={cell * 0.16} /></g>; })}
      </svg>
      <figcaption className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">{groups.map((g) => <span key={g.label} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: `hsl(${g.hue} 70% 50%)` }} />{Math.max(0, Math.round(g.count))} {g.label}</span>)}</figcaption>
    </figure>
  );
}
