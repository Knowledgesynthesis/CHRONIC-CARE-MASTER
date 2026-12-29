import { cn } from '@/lib/utils';

export interface Stop { id: string; when: string; what: string; tone?: 'plain' | 'done' | 'due' | 'late'; note?: string }
const DOT = { plain: 'bg-muted-foreground/40', done: 'bg-emerald-500', due: 'bg-primary', late: 'bg-rose-500' };
const WORD = { plain: '', done: 'done', due: 'due', late: 'overdue' };

/** A vertical list of visits or checks in time order. Works at any width. With onPick each stop is a button. */
export function Timeline({ stops, onPick, picked, label }: { stops: Stop[]; onPick?: (id: string) => void; picked?: string; label: string }) {
  return (
    <ol className="relative space-y-1 before:absolute before:bottom-4 before:left-[5.6rem] before:top-4 before:w-0.5 before:bg-border" aria-label={label}>
      {stops.map((s) => {
        const t = s.tone ?? 'plain';
        const inner = <><span className="w-[4.6rem] shrink-0 pt-0.5 text-right text-xs font-semibold tabular-nums text-muted-foreground">{s.when}</span><span className={cn('relative z-10 mt-1.5 h-3 w-3 shrink-0 rounded-full ring-4 ring-card', DOT[t])} /><span className="min-w-0 flex-1 text-sm"><span className="font-medium">{s.what}</span>{WORD[t] && <span className="ml-1.5 text-xs text-muted-foreground">({WORD[t]})</span>}{s.note && <span className="block text-xs text-muted-foreground">{s.note}</span>}</span></>;
        return <li key={s.id}>{onPick ? <button type="button" aria-pressed={picked === s.id} onClick={() => onPick(s.id)} className={cn('flex w-full gap-3 rounded-lg p-1.5 text-left hover:bg-muted', picked === s.id && 'bg-muted')}>{inner}</button> : <div className="flex gap-3 p-1.5">{inner}</div>}</li>;
      })}
    </ol>
  );
}
