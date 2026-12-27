export interface LP { c: number[]; A: number[][]; b: number[] }
export interface Tableau { rows: number[][]; basis: number[]; note: string }
const EPS = 1e-9
const value = (c: number[], p: number[]) => c[0] * p[0] + c[1] * p[1]
/** Corner points of {Ax <= b, x >= 0} for two variables. */
export function vertices({ A, b }: LP) {
  const lines = [...A.map((r, i) => [r[0], r[1], b[i]]), [-1, 0, 0], [0, -1, 0]], out: number[][] = []
  lines.forEach((p, i) => lines.slice(i + 1).forEach(q => {
    const det = p[0] * q[1] - p[1] * q[0]; if (Math.abs(det) < EPS) return
    const v = [(p[2] * q[1] - p[1] * q[2]) / det + 0, (p[0] * q[2] - p[2] * q[0]) / det + 0]
    if (lines.every(l => l[0] * v[0] + l[1] * v[1] <= l[2] + 1e-7) && !out.some(o => Math.hypot(o[0] - v[0], o[1] - v[1]) < 1e-7)) out.push(v)
  }))
  return out
}
/** Maximise c·x subject to Ax <= b, x >= 0, with b >= 0, using Bland's rule. */
export function simplex({ c, A, b }: LP) {
  if (b.some(v => v < 0)) throw new RangeError('a negative right-hand side needs the two-phase method')
  const m = A.length, n = c.length
  const rows = [...A.map((r, i) => [...r, ...A.map((_, k) => (k === i ? 1 : 0)), b[i]]), [...c.map(v => -v), ...A.map(() => 0), 0]]
  const basis = A.map((_, i) => n + i), name = (j: number) => (j < n ? `x${j + 1}` : `s${j - n + 1}`)
  const steps: Tableau[] = [{ rows: rows.map(r => [...r]), basis: [...basis], note: 'Initial tableau: the slack variables are basic.' }]
  for (let it = 0; it < 50; it++) {
    const enter = rows[m].slice(0, -1).findIndex(v => v < -EPS)
    const x = Array.from({ length: n }, (_, j) => { const i = basis.indexOf(j); return i < 0 ? 0 : rows[i][n + m] })
    if (enter < 0) return { status: 'optimal' as const, x, z: rows[m][n + m], steps }
    let leave = -1, best = Infinity
    for (let i = 0; i < m; i++) if (rows[i][enter] > EPS) { const t = rows[i][n + m] / rows[i][enter]; if (t < best - EPS || (Math.abs(t - best) <= EPS && basis[i] < basis[leave])) { best = t; leave = i } }
    if (leave < 0) return { status: 'unbounded' as const, x, z: Infinity, steps }
    const note = `${name(enter)} enters, ${name(basis[leave])} leaves (minimum ratio ${Number(best.toFixed(4))}${best < EPS ? ', a degenerate pivot' : ''}).`
    const pivot = rows[leave][enter]
    rows[leave] = rows[leave].map(v => v / pivot)
    rows.forEach((r, i) => { if (i !== leave) { const f = r[enter]; rows[i] = r.map((v, j) => v - f * rows[leave][j] + 0) } })
    basis[leave] = enter
    steps.push({ rows: rows.map(r => [...r]), basis: [...basis], note })
  }
  throw new Error('iteration limit')
}
export function optimum(lp: LP) {
  const v = vertices(lp)
  if (!v.length) return { status: 'infeasible' as const, v, best: [] as number[][], z: NaN }
  if (lp.b.every(x => x >= 0) && simplex(lp).status === 'unbounded') return { status: 'unbounded' as const, v, best: [], z: Infinity }
  const z = Math.max(...v.map(p => value(lp.c, p))), best = v.filter(p => Math.abs(value(lp.c, p) - z) < 1e-7)
  return { status: best.length > 1 ? 'multiple optima' as const : 'optimal' as const, v, best, z }
}
export const CASES: { name: string; lp: LP }[] = [
  { name: 'product mix', lp: { c: [3, 5], A: [[1, 0], [0, 2], [3, 2]], b: [4, 12, 18] } },
  { name: 'multiple optima', lp: { c: [3, 2], A: [[1, 0], [0, 2], [3, 2]], b: [4, 12, 18] } },
  { name: 'degenerate', lp: { c: [2, 1], A: [[1, 1], [1, 0], [1, -1]], b: [4, 2, 2] } },
  { name: 'unbounded', lp: { c: [1, 1], A: [[1, -1], [-1, 1]], b: [2, 2] } },
  { name: 'infeasible', lp: { c: [1, 1], A: [[1, 1], [-1, -1]], b: [2, -5] } },
]
