import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import { SCALING_TABLE, fitScaler, applyScaler, columnStats, nearestNeighbours, gramCondition, gdPath, type ScaleMethod } from '../../ml/prep'
import { jacobiEigen } from '../../ml/foundations'
import { olsMulti } from '../../ml/dataprep'
import { quantile, median } from '../../ml/datasci'

type MethodId = ScaleMethod | 'raw'
type ProbeId = '0' | '4' | '7'

const METHOD_NAMES: Record<MethodId, string> = {
  raw: 'no scaling (raw units)',
  standard: 'standard (z-score): (x − mean) / sd',
  minmax: 'min-max: (x − min) / (max − min)',
  maxabs: 'max-abs: x / max |x|',
  robust: 'robust: (x − median) / IQR',
}

const METHOD_OPTIONS: { id: MethodId; name: string }[] = [
  { id: 'raw', name: 'none — raw units' },
  { id: 'standard', name: 'standard (z-score)' },
  { id: 'minmax', name: 'min-max to [0, 1]' },
  { id: 'maxabs', name: 'max-abs' },
  { id: 'robust', name: 'robust (median, IQR)' },
]

export default function ScalingLab() {
  const { columns, rows } = SCALING_TABLE
  const [method, setMethod] = useState<MethodId>('standard')
  const [probe, setProbe] = useState<ProbeId>('0')
  const [steps, setSteps] = useState(100)
  const [lrExp, setLrExp] = useState(-10)

  const transform = (m: MethodId, data: number[][]): number[][] => (m === 'raw' ? data : applyScaler(data, fitScaler(data, m)))

  const Z = useMemo(() => transform(method, rows), [method])
  const stats = useMemo(() => columnStats(Z), [Z])

  // Scatter on the same two axes (age horizontal, income vertical) before and after the chosen transform.
  const rawSeries: ScatterSeries[] = [
    { name: 'raw age, income', color: '#91A4B5', kind: 'scatter', r: 3.6, pts: rows.map(r => ({ x: r[0], y: r[1] })) },
  ]
  const transformedSeries: ScatterSeries[] = [
    { name: METHOD_NAMES[method] + ' of age, income', color: '#13B8A6', kind: 'scatter', r: 3.6, pts: Z.map(r => ({ x: r[0], y: r[1] })) },
  ]

  // Nearest neighbours of the probe row in raw and in transformed three-dimensional space.
  const q = Number(probe)
  const rawNN = useMemo(() => nearestNeighbours(rows, rows[q], 4), [q])
  const scaledNN = useMemo(() => nearestNeighbours(Z, Z[q], 4), [q, Z])
  const nnRows = rawNN.map((n, i) => [
    String(i + 1),
    String(n.index + 1),
    num(n.dist, 1),
    String(scaledNN[i].index + 1),
    num(scaledNN[i].dist, 4),
  ])

  // Condition number and gradient-descent behaviour for spend regressed on age and income.
  const y = useMemo(() => rows.map(r => r[2]), [rows])
  const Xraw = useMemo(() => rows.map(r => [r[0], r[1]]), [rows])
  const Xz = useMemo(() => applyScaler(Xraw, fitScaler(Xraw, 'standard')), [Xraw])
  const kappaRaw = useMemo(() => gramCondition(Xraw), [Xraw])
  const kappaZ = useMemo(() => gramCondition(Xz), [Xz])
  const lossStar = useMemo(() => olsMulti(Xraw, y).sse / y.length, [Xraw, y])
  const lr = 10 ** lrExp
  const gdRaw = useMemo(() => gdPath(Xraw, y, lr, 200), [Xraw, y, lr])
  const gdZ = useMemo(() => gdPath(Xz, y, lr, 200), [Xz, y, lr])
  const finite = (v: number) => Number.isFinite(v)
  const lossText = (v: number) => (Number.isFinite(v) ? (v > 1e6 ? 'overflowed (' + v.toExponential(1) + ')' : num(v, 4)) : 'overflowed')
  const lossRows = [0, 1, 5, 10, 25, 50, 100, 200].map(t => [
    String(t), lossText(gdRaw.losses[t]), lossText(gdZ.losses[t]),
  ])
  const lossSeries: ScatterSeries[] = [
    { name: 'raw age, income', color: '#e07a8f', kind: 'line', pts: gdRaw.losses.map((v, t) => ({ x: t, y: Number.isFinite(v) ? Math.min(v, 1e6) : 1e6 })) },
    { name: 'standardised age, income', color: '#13B8A6', kind: 'line', pts: gdZ.losses.map((v, t) => ({ x: t, y: Number.isFinite(v) ? Math.min(v, 1e6) : 1e6 })) },
  ]
  // Optimal loss and stability thresholds on the same axes.
  const lineStar = [
    { a: { x: 0, y: lossStar }, b: { x: 200, y: lossStar }, color: '#E8B45B', dash: [5, 4], width: 1.4 },
    { a: { x: 0, y: 1e6 }, b: { x: 200, y: 1e6 }, color: 'var(--muted)', dash: [2, 4], width: 1 },
  ]

  // Spectral constants of the normal-equation matrix for the learning-rate guidance.
  const eigOf = (X: number[][]) => {
    const A = X.map(r => [1, ...r])
    const G = A[0].map((_, i) => A[0].map((_, j) => A.reduce((s, r) => s + r[i] * r[j], 0) / A.length))
    const eig = jacobiEigen(G)
    return { lmax: Math.max(...eig.values), lmin: Math.min(...eig.values) }
  }
  const eRaw = useMemo(() => eigOf(Xraw), [Xraw])
  const eZ = useMemo(() => eigOf(Xz), [Xz])

  const statItems: [string, string][] = [
    ['transformation', METHOD_NAMES[method]],
    ['age: min → max', num(stats[0].min, 3) + ' → ' + num(stats[0].max, 3)],
    ['income: min → max', num(stats[1].min, 3) + ' → ' + num(stats[1].max, 3)],
    ['spend: min → max', num(stats[2].min, 3) + ' → ' + num(stats[2].max, 3)],
    ['age: mean, sd', num(stats[0].mean, 3) + ', ' + num(stats[0].sd, 3)],
    ['income: mean, sd', num(stats[1].mean, 3) + ', ' + num(stats[1].sd, 3)],
    ['spend: mean, sd', num(stats[2].mean, 3) + ', ' + num(stats[2].sd, 3)],
    ['condition number κ (raw)', kappaRaw > 1e12 ? kappaRaw.toExponential(2) : num(kappaRaw, 1)],
    ['condition number κ (standardised)', num(kappaZ, 1)],
    ['learning rate η', lr.toExponential(1)],
    ['raw: loss at step 200', finite(gdRaw.losses[200]) ? (gdRaw.losses[200] > 1e6 ? 'overflowed (' + gdRaw.losses[200].toExponential(1) + ')' : gdRaw.losses[200].toExponential(3)) : 'overflowed (diverged)'],
    ['scaled: loss at step 200', lossText(gdZ.losses[200])],
  ]

  const bars = columns.map((c, j) => ({ label: c, value: stats[j].sd, color: ['#13B8A6', '#E8B45B', '#7aa7ff'][j] }))
  const reset = () => { setMethod('standard'); setProbe('0'); setSteps(100); setLrExp(-10) }

  return <LabShell
    title="Feature scaling laboratory"
    lead="A reproducible customer table (10 rows, three columns on very different scales: age in years, income in currency units, spend on a 0–10 score). Pick a transformation to see every feature value before and after, the column statistics, how the nearest-neighbour order changes, and how standardisation changes the conditioning of the normal equations and the convergence of gradient descent."
    math={String.raw`z_{ij}=\frac{x_{ij}-c_j}{s_j},\qquad \kappa(G)=\frac{\lambda_{\max}(G)}{\lambda_{\min}(G)},\qquad \beta_{t+1}=\beta_t-\eta\,\nabla L(\beta_t)`}
    note="The scaler is fitted on the same ten rows it transforms, which is the correct classroom view of what a scaler does; in a real model the center c and scale s must be fitted on the training rows only and then applied unchanged to new rows (the Data Preprocessing planet shows why). The gradient-descent panel regresses spend on age and income from zero coefficients: raw features give a normal-equation matrix with condition number about 3.6 × 10^11, so any learning rate small enough to be stable moves the loss imperceptibly, while a rate that is large enough to move is unstable. Standardised features bring the condition number down to about 185."
    controls={<>
      <Picker label="Transformation" value={method} onChange={setMethod} options={METHOD_OPTIONS} />
      <Picker label="Probe row (nearest neighbours)" value={probe} onChange={setProbe} options={[{ id: '0', name: 'row 1 (age 25)' }, { id: '4', name: 'row 5 (age 55)' }, { id: '7', name: 'row 8 (age 61)' }]} />
      <Range label="Gradient-descent steps" v={steps} set={setSteps} min={0} max={200} step={5} />
      <Range label="Learning-rate exponent (η = 10^e)" v={lrExp} set={n => setLrExp(Math.round(n * 4) / 4)} min={-12} max={0} step={0.25} />
      <div className="edu-lab-actions"><button type="button" onClick={reset}>Reset</button></div>
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Start with standard scaling: each column now has mean 0 and standard deviation 1, so age, income and spend contribute comparably to a Euclidean distance. Switch to min-max and every value lies in [0, 1], but the spread of each column depends on its extreme values. Switch to robust and the centre is the median and the unit is the interquartile range. Then look at the gradient-descent table at η = 10^−10 (raw crawls, scaled converges) and at η = 10^−9 or larger (raw explodes).</p>
    </>}>
    <StatGrid items={statItems} />
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Customer table after ' + METHOD_NAMES[method] + ' — every feature value, rounded to four decimals'} head={['row', ...columns.map(c => c + ' (transformed)'), 'raw age', 'raw income', 'raw spend']} rows={rows.map((r, i) => [String(i + 1), ...Z[i].map(v => num(v, 4)), String(r[0]), String(r[1]), String(r[2])])} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Each row is one customer. Under standard scaling the values are z-scores: row 8 (age 61, income 118000) is about 1.6–1.9 standard deviations above the mean on every column; under min-max the smallest value in each column becomes 0 and the largest becomes 1; under max-abs the largest magnitude becomes 1 and values keep their sign; under robust scaling the median is 0 and one IQR is 1, so extreme rows can exceed 1.</p>
      </div>
      <div>
        <Bars aria="Standard deviation of each transformed column" yLabel="standard deviation" height={220} items={bars} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Column standard deviations after {METHOD_NAMES[method]}. Standard scaling makes every bar exactly 1; min-max and robust give different spreads for each column because they divide by the range or IQR rather than the standard deviation. Raw values are not shown on this axis because income's standard deviation (27621) dwarfs the others.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Scatter aria="Scatter of raw age against raw income" series={rawSeries} xLabel="age (years)" yLabel="income (currency units)" width={440} height={260} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Raw features: the horizontal axis spans 36 years and the vertical axis spans 86,000 currency units. A Euclidean distance computed on these two columns is almost entirely an income difference.</p>
      </div>
      <div>
        <Scatter aria="Scatter of transformed age against transformed income" series={transformedSeries} xLabel={'age (' + METHOD_NAMES[method] + ')'} yLabel={'income (' + METHOD_NAMES[method] + ')'} width={440} height={260} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>After {METHOD_NAMES[method]} the two axes are on comparable units, so distance reflects disagreement on both features. Standard scaling makes both columns mean 0, sd 1; min-max squeezes both into [0, 1]; robust centres on the median with one IQR as the unit.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Four nearest neighbours of row ' + (q + 1) + ' (age ' + rows[q][0] + ', income ' + rows[q][1] + ', spend ' + rows[q][2] + ') in raw units versus ' + METHOD_NAMES[method]} head={['rank', 'raw: row', 'raw: distance', 'scaled: row', 'scaled: distance']} rows={nnRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Raw nearest neighbours are ranked almost purely by income: row 4 (income 39000) is 7000 away while row 9 (age 34, income 45000) is 13000 away even though it is far closer in age. After scaling, the ranking mixes age, income and spend; the identity of the second and third neighbour can change with the transformation. The distance column shows the units: raw distances are in thousands, transformed distances are dimensionless.</p>
      </div>
      <div>
        <Scatter aria="Gradient descent loss for raw versus standardised features" series={lossSeries} xLabel="iteration" yLabel="MSE loss (capped at 1e6)" width={440} height={260} lines={lineStar} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Full-batch gradient descent on spend ~ age + income at η = {lr.toExponential(1)}, {steps} iterations shown. The dashed teal line is the optimal least-squares MSE {num(lossStar, 4)}; the grey dotted line at 10^6 is a visual cap — a value at the cap means the loss has overflowed far above it. The gap between the two curves at the same learning rate is the practical cost of poor conditioning.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Gradient-descent loss at selected iterations for η = ' + lr.toExponential(1) + ' (raw versus standardised age and income)'} head={['iteration', 'raw MSE', 'standardised MSE']} rows={lossRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>With raw features the largest eigenvalue of the normal-equation matrix is about {eRaw.lmax.toExponential(3)} and the smallest about {eRaw.lmin.toExponential(3)}; with standardised features they are {num(eZ.lmax, 4)} and {num(eZ.lmin, 5)}. Stability of gradient descent needs η &lt; 2/λmax: about {(2 / eRaw.lmax).toExponential(2)} raw versus {num(2 / eZ.lmax, 3)} scaled. The optimal rate is 2/(λmax + λmin).</p>
      </div>
      <div>
        <DataTable caption="Column statistics of the customer table before scaling (n = 10)" head={['column', 'min', 'max', 'mean', 'sd', 'median', 'IQR']} rows={columns.map((c, j) => {
          const col = rows.map(r => r[j])
          const m = col.reduce((s, v) => s + v, 0) / col.length
          const sd = Math.sqrt(col.reduce((s, v) => s + (v - m) ** 2, 0) / (col.length - 1))
          return [c, num(Math.min(...col), 1), num(Math.max(...col), 1), num(m, 2), num(sd, 3), num(median(col), 2), num(quantile(col, 0.75) - quantile(col, 0.25), 3)]
        })} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The raw standard deviations differ by a factor of about 15,500 (income 27621 against spend 1.78), which is exactly what standard scaling removes. The median and IQR are the robust equivalents used by robust scaling: the median is unaffected by the extreme customers and the IQR measures the middle half of the data.</p>
      </div>
    </div>
  </LabShell>
}
