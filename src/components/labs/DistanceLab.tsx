import { useMemo, useState, type PointerEvent } from 'react'
import { Tex } from '../edu/Rich'
import { LAB_COL, LabShell, Picker, Range, Scatter, StatGrid, num, type Pt, type ScatterSeries } from './parts'
import { chebyshev, cosine, cosineDistance, euclidean, manhattan, minkowski, norm } from '../../ml/foundations'

type NormId = 'l2' | 'l1' | 'linf' | 'lp'

const normOf = (u: [number, number], v: [number, number], which: NormId, p: number) => {
  switch (which) {
    case 'l1': return manhattan(u, v)
    case 'linf': return chebyshev(u, v)
    case 'lp': return minkowski(u, v, p)
    default: return euclidean(u, v)
  }
}

/** Plot in [-3, 3]^2 where one point can be dragged. */
function DragPlane({ a, b, which, p, circle, radius, nearest, onA, onB }: {
  a: [number, number]; b: [number, number]; which: NormId; p: number; circle: Pt[]; radius: number; nearest: Pt[]; onA: (v: [number, number]) => void; onB: (v: [number, number]) => void
}) {
  const W = 440, H = 440, R = 3.4, C = W / 2, K = C - 16
  const sx = (x: number) => C + (x / R) * K
  const sy = (y: number) => C - (y / R) * K
  const viewHalf = R * (W / 2 / K)
  const clamp = (v: number) => Math.max(-3, Math.min(3, Math.round(v * 20) / 20))
  const pick = (e: PointerEvent<SVGElement>, which: 'a' | 'b') => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W, y = ((e.clientY - rect.top) / rect.height) * H
    const v: [number, number] = [clamp(((x - C) / K) * R), clamp(-((y - C) / K) * R)]
    if (which === 'a') onA(v); else onB(v)
  }
  const path = (pts: Pt[]) => pts.map((q, i) => (i ? 'L' : 'M') + sx(q.x).toFixed(1) + ' ' + sy(q.y).toFixed(1)).join(' ')
  const dp = [a[0] - b[0], a[1] - b[1]]
  return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Two draggable points, the unit distance circle and the bisector between them" className="w-full h-auto rounded edu-touch-none" style={{ background: 'var(--panel)' }}
    onPointerDown={e => { const rect = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - rect.left) / rect.width) * W, py = ((e.clientY - rect.top) / rect.height) * H; const da = Math.hypot(px - sx(a[0]), py - sy(a[1])), db = Math.hypot(px - sx(b[0]), py - sy(b[1])); pick(e, da <= db ? 'a' : 'b') }}>
    {[-3, -2, -1, 1, 2, 3].map(k => <g key={k}>
      <line x1={sx(k)} x2={sx(k)} y1={sy(-viewHalf)} y2={sy(viewHalf)} stroke="var(--line)" />
      <line x1={sx(-viewHalf)} x2={sx(viewHalf)} y1={sy(k)} y2={sy(k)} stroke="var(--line)" />
    </g>)}
    <line x1={sx(-viewHalf)} x2={sx(viewHalf)} y1={sy(0)} y2={sy(0)} stroke="var(--muted)" />
    <line x1={sx(0)} x2={sx(0)} y1={sy(-viewHalf)} y2={sy(viewHalf)} stroke="var(--muted)" />
    <path d={path(circle)} fill="none" stroke={LAB_COL[1]} strokeWidth="2" strokeDasharray="6 4" />
    {nearest.length > 1 && <path d={path(nearest)} fill="none" stroke={LAB_COL[2]} strokeWidth="1.5" opacity="0.8" />}
    <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} stroke={LAB_COL[0]} strokeWidth="1.6" strokeDasharray="3 4" opacity="0.9" />
    <circle cx={sx(0)} cy={sy(0)} r="3.5" fill="var(--muted)" />
    <g transform={`translate(${sx(a[0])} ${sy(a[1])})`} onPointerDown={e => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); pick(e, 'a') }} onPointerMove={e => { if (e.buttons) pick(e, 'a') }} style={{ cursor: 'grab' }} pointerEvents="all">
      <circle r="13" fill="transparent" /><circle r="7" fill={LAB_COL[3]} stroke="#F5F3EC" strokeWidth="1.6" />
      <text x="10" y="-9" fontSize="12" fill={LAB_COL[3]}>A ({num(a[0], 2)}, {num(a[1], 2)})</text>
    </g>
    <g transform={`translate(${sx(b[0])} ${sy(b[1])})`} onPointerDown={e => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); pick(e, 'b') }} onPointerMove={e => { if (e.buttons) pick(e, 'b') }} style={{ cursor: 'grab' }} pointerEvents="all">
      <circle r="13" fill="transparent" /><circle r="7" fill={LAB_COL[0]} stroke="#F5F3EC" strokeWidth="1.6" />
      <text x="10" y="18" fontSize="12" fill={LAB_COL[0]}>B ({num(b[0], 2)}, {num(b[1], 2)})</text>
    </g>
    <text x="8" y="16" fontSize="11" fill="var(--muted)">A − B = ({num(dp[0], 2)}, {num(dp[1], 2)}); p = {which === 'lp' ? p : which === 'l2' ? 2 : which === 'l1' ? 1 : '∞'}</text>
    <text x="8" y={H - 8} fontSize="11" fill="var(--muted)">{`dashed yellow: unit ball · blue: {P : d(P,A) = d(A,B)} at radius ${num(radius, 3)}`}</text>
  </svg>
}

export default function DistanceLab() {
  const [a, setA] = useState<[number, number]>([2, 1])
  const [b, setB] = useState<[number, number]>([-0.5, 0.8])
  const [which, setWhich] = useState<NormId>('l2')
  const [p, setP] = useState(2.5)

  const unitCircle = useMemo(() => {
    const pts: Pt[] = []
    for (let i = 0; i <= 240; i++) {
      const t = (i / 240) * 2 * Math.PI
      const u: [number, number] = [Math.cos(t), Math.sin(t)]
      const k = normOf(u, [0, 0], which, p)
      if (k > 0) pts.push({ x: u[0] / k, y: u[1] / k })
    }
    return pts
  }, [which, p])

  const dAB = normOf(a, b, which, p)
  const radius = normOf(a, b, which, p) / 2
  const nearest = useMemo(() => {
    const c = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }
    const pts: Pt[] = []
    for (let i = 0; i <= 360; i++) {
      const t = (i / 360) * 2 * Math.PI
      const k = normOf([Math.cos(t), Math.sin(t)], [0, 0], which, p)
      if (k > 0) pts.push({ x: c.x + (radius * Math.cos(t)) / k, y: c.y + (radius * Math.sin(t)) / k })
    }
    return pts
  }, [a, b, which, p, radius])

  // Effect of p on distances from one fixed pair.
  const family = useMemo(() => {
    const ps = Array.from({ length: 36 }, (_, i) => 1 + i / 10)
    const u: [number, number] = [2, 1], v: [number, number] = [-0.5, 0.8], w: [number, number] = [0, 0]
    return {
      series: [
        { name: 'd_p(A,B)', color: LAB_COL[0], pts: ps.map(q => ({ x: q, y: minkowski(u, v, q) })), kind: 'line' as const },
        { name: 'd_p(A,C) with C=(0,0)', color: LAB_COL[1], pts: ps.map(q => ({ x: q, y: minkowski(u, w, q) })), kind: 'line' as const },
      ] as ScatterSeries[],
    }
  }, [])

  // Standardisation experiment (synthetic, fixed): each feature is rescaled to zero mean and unit variance.
  const std = useMemo(() => {
    const raw: [number, number, number][] = [[0, 0, 0], [9, 1, 0], [4, 17, 1], [12, 21, 1], [-7, 3, 0], [22, 19, 1], [1, 31, 1]]
    const m1 = raw.reduce((s, r) => s + r[0], 0) / raw.length, m2 = raw.reduce((s, r) => s + r[1], 0) / raw.length
    const v1 = raw.reduce((s, r) => s + (r[0] - m1) ** 2, 0) / (raw.length - 1), v2 = raw.reduce((s, r) => s + (r[1] - m2) ** 2, 0) / (raw.length - 1)
    const z = raw.map(r => [(r[0] - m1) / Math.sqrt(v1), (r[1] - m2) / Math.sqrt(v2), r[2]] as [number, number, number])
    const near = (pts: [number, number, number][], i: number) => {
      const ds = pts.map((q, k) => (k === i ? Infinity : Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])))
      return { j: ds.indexOf(Math.min(...ds)), d: Math.min(...ds) }
    }
    const rows = raw.map((r, i) => {
      const a = near(raw, i), b = near(z, i)
      return [String(i), `${num(r[0], 0)} / ${num(r[1], 0)}`, `(${num(z[i][0], 2)}, ${num(z[i][1], 2)})`, `${a.j} (${num(a.d, 2)})`, `${b.j} (${num(b.d, 2)})`, a.j !== b.j ? 'changes' : 'same']
    })
    return { rows, m1, m2, s1: Math.sqrt(v1), s2: Math.sqrt(v2) }
  }, [])

  return <LabShell
    title="Distance and similarity laboratory"
    lead="Drag the two points A and B on the plane. The dashed yellow curve is the unit circle of the selected norm, the blue polyline locates A and B, and the dash-dot curve is the set of points equidistant from A and B."
    math={<Tex tex={String.raw`d_p(u,v)=\Big(\sum_j|u_j-v_j|^p\Big)^{1/p},\qquad \cos(u,v)=\frac{u^{\top}v}{\lVert u\rVert_2\lVert v\rVert_2}`} display />}
    note="Distances are computed with the same metric functions the neighbourhood models use: Minkowski with p = 1 (Manhattan), p = 2 (Euclidean), p = ∞ (Chebyshev) or any p between 1 and 5. (For p < 1 the triangle inequality fails, so d_p is not a metric.)"
    controls={<>
      <Picker label="Metric" value={which} onChange={setWhich} options={[{ id: 'l2', name: 'Euclidean (p = 2)' }, { id: 'l1', name: 'Manhattan (p = 1)' }, { id: 'linf', name: 'Chebyshev (p = ∞)' }, { id: 'lp', name: 'Minkowski (arbitrary p)' }]} />
      {which === 'lp' && <Range label="Order p" v={p} set={setP} min={1} max={5} step={0.5} />}
      <Range label="A.x" v={a[0]} set={x => setA([x, a[1]])} min={-3} max={3} step={0.05} />
      <Range label="A.y" v={a[1]} set={y => setA([a[0], y])} min={-3} max={3} step={0.05} />
      <Range label="B.x" v={b[0]} set={x => setB([x, b[1]])} min={-3} max={3} step={0.05} />
      <Range label="B.y" v={b[1]} set={y => setB([b[0], y])} min={-3} max={3} step={0.05} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => { setA([2, 1]); setB([-0.5, 0.8]); setWhich('l2'); setP(2.5) }}>Reset</button>
        <button type="button" onClick={() => { setA([1.5, 1]); setB([0, 0]) }}>A=(1.5,1), B=0</button>
      </div>
      <p className="text-xs" style={{ color: 'var(--muted)' }}>Drag the dots directly; sliders move them by 0.05.</p>
    </>}>
    <div className="edu-lab-grid2">
      <div>
        <DragPlane a={a} b={b} which={which} p={p} circle={unitCircle} radius={radius} nearest={nearest} onA={setA} onB={setB} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Every point on the dashed curve has the same distance to 0 as (1, 0) — that is the unit ball in this norm. The blue polyline is ‖A‖ times that unit ball. When the metric is not Euclidean the dash-dot bisector can be a polygon, not a line.</p>
      </div>
      <div>
        <StatGrid items={[
          ['d(A, B) in selected norm', num(dAB, 4)],
          ['Euclidean ‖A − B‖₂', num(euclidean(a, b), 4)],
          ['Manhattan ‖A − B‖₁', num(manhattan(a, b), 4)],
          ['Chebyshev ‖A − B‖∞', num(chebyshev(a, b), 4)],
          ['‖A‖₂ · ‖B‖₂', num(norm(a, 2) * norm(b, 2), 4)],
          ['cos(A, B)', norm(a, 2) > 0 && norm(b, 2) > 0 ? num(cosine(a, b), 4) : 'undefined (zero vector)'],
          ['Cosine distance 1 − cos', norm(a, 2) > 0 && norm(b, 2) > 0 ? num(cosineDistance(a, b), 4) : '—'],
          ['Triangle check d(A,B) ≤ ‖A‖+‖B‖', dAB <= norm(a, 2) + norm(b, 2) + 1e-12 ? 'holds' : 'violated'],
        ]} />
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Scatter aria="Minkowski distance as a function of the order p" series={family.series} xLabel="order p" yLabel="distance" width={440} height={230} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>d_p(A, B) falls from 2.7 at p = 1 toward the Chebyshev value 2.5; d_p(A, C) with C = (0, 0) falls from 3.0 toward 2.0 and crosses it near p ≈ 1.36. The nearest candidate to A therefore swaps from B to C as p grows: rankings depend on the choice of norm.</p>
      </div>
      <div>
        <div className="edu-tablewrap">
          <div className="edu-tcap">Nearest neighbour before and after z-score standardisation (synthetic 7-point data, features x₁ in millimetres and x₂ in metres)</div>
          <div className="edu-scroll"><table className="edu-table"><thead><tr>{['i', 'raw x₁ / x₂', 'standardised (z₁, z₂)', 'nearest in raw units (d)', 'nearest after z-score (d)', 'verdict'].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{std.rows.map(r => <tr key={r[0]}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
        </div>
        <p className="edu-caption" style={{ textAlign: 'left' }}>Raw means ({num(std.m1, 1)}, {num(std.m2, 1)}) and sample standard deviations ({num(std.s1, 2)}, {num(std.s2, 2)}). Without scaling the feature with the larger numerical spread dominates the Euclidean sum; standardising each feature by its mean and sample standard deviation puts the units on equal footing (correlation-based distance is then equivalent to Euclidean distance on z-scores).</p>
      </div>
    </div>
  </LabShell>
}
