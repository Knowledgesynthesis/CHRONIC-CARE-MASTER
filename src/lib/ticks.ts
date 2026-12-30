/** Round tick values for an axis. */
const step = (lo: number, hi: number, n: number) => { const raw = (hi - lo) / Math.max(1, n); const p = Math.pow(10, Math.floor(Math.log10(Math.max(1e-9, raw)))); const m = raw / p; return (m > 5 ? 10 : m > 2 ? 5 : m > 1 ? 2 : 1) * p; };
export const ticks = (lo: number, hi: number, n = 5) => { const s = step(lo, hi, n); const out: number[] = []; for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + 1e-9 && out.length < 40; v += s) out.push(Number(v.toFixed(6))); return out; };
