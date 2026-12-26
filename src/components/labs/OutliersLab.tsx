import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import { zScores, modifiedZ, tukeyFlags, grubbs, mahalanobis, lof, isolationScores, chi2Quantile } from '../../ml/dataprep'
import { seededNormal, summarise, mad } from '../../ml/datasci'

type Preset = 'clean' | 'shift' | 'masked' | 'maskedPlus' | 'revealed' | 'leverage'
type Method = 'mahalanobis' | 'lof' | 'iso'
type Alpha = '90' | '95' | '975' | '99'

const PRESETS: { id: Preset; name: string; note: string }[] = [
  { id: 'clean', name: 'Clean cloud — 60 seeded points', note: '60 points drawn from two independent seeded standard normals (seeds 11 and 12): no outliers planted.' },
  { id: 'shift', name: 'Contaminated — clean cloud + 4 shifted points', note: 'the same 60 points plus four shifted points at (5, 4.2), (−4.5, −3.6), (4.8, −4.4) and (−4.2, 4.9), far from the centre in different directions.' },
  { id: 'masked', name: 'Tight cloud — 10 points, no contamination', note: 'ten points following a tight tilted cloud, with no contamination.' },
  { id: 'maskedPlus', name: 'Masking — tight cloud + (10, 2) and (1, 8)', note: 'the ten cloud points plus two points at (10, 2) and (1, 8). Each hides the other: both Mahalanobis distances fall below the threshold.' },
  { id: 'revealed', name: 'Revealed — tight cloud + (1, 8) only', note: 'the ten cloud points plus only (1, 8): with the masking partner removed the remaining point is flagged.' },
  { id: 'leverage', name: 'Leverage — tight cloud + (20, 12)', note: "the ten cloud points plus (20, 12), far away along the cloud's own direction: its Mahalanobis distance stays below the threshold although it is far from the centre." },
]

const BX: number[][] = [[1, 2], [2, 3], [3, 3], [4, 5], [5, 4], [6, 6], [7, 5], [8, 7], [9, 6], [10, 7]]
const LEVEL: Record<Alpha, number> = { '90': 0.9, '95': 0.95, '975': 0.975, '99': 0.99 }
const LEVEL_LABEL: Record<Alpha, string> = { '90': '90%', '95': '95%', '975': '97.5%', '99': '99%' }
const SHIFTED: number[][] = [[5, 4.2], [-4.5, -3.6], [4.8, -4.4], [-4.2, 4.9]]
const V = [10, 11, 12, 12, 13, 14, 15, 15, 16, 100]

export default function OutliersLab() {
  const [preset, setPreset] = useState<Preset>('shift')
  const [method, setMethod] = useState<Method>('mahalanobis')
  const [alpha, setAlpha] = useState<Alpha>('975')
  const [k, setK] = useState(5)

  const base = useMemo(() => {
    const a = seededNormal(60, 11), b = seededNormal(60, 12)
    return a.map((v, i) => [v, b[i]])
  }, [])

  const points = useMemo<number[][]>(() => {
    switch (preset) {
      case 'clean': return base
      case 'shift': return [...base, ...SHIFTED]
      case 'masked': return BX
      case 'maskedPlus': return [...BX, [10, 2], [1, 8]]
      case 'revealed': return [...BX, [1, 8]]
      case 'leverage': return [...BX, [20, 12]]
    }
  }, [preset, base])

  const res = useMemo(() => {
    const X = points
    const mh = mahalanobis(X)
    const a = LEVEL[alpha]
    const thr = Math.sqrt(chi2Quantile(a, 2))
    const kk = Math.max(1, Math.min(k, X.length - 1))
    const l = lof(X, kk)
    const iso = isolationScores(X, { trees: 100, subsample: Math.min(64, X.length), seed: 42 })
    return {
      mh, thr, kk, l, iso,
      mhF: mh.d.map(d => d > thr),
      lofF: l.lof.map(v => v > 2),
      isoF: iso.map(v => v > 0.6),
    }
  }, [points, alpha, k])

  const uni = useMemo(() => {
    const z = zScores(V), mz = modifiedZ(V), tk = tukeyFlags(V), gr = grubbs(V)
    return { z, mz, tk, gr, s: summarise(V) }
  }, [])

  const score = method === 'mahalanobis' ? res.mh.d : method === 'lof' ? res.l.lof : res.iso
  const flagged = method === 'mahalanobis' ? res.mhF : method === 'lof' ? res.lofF : res.isoF
  const nFlag = flagged.filter(Boolean).length
  const counts = { mh: res.mhF.filter(Boolean).length, lof: res.lofF.filter(Boolean).length, iso: res.isoF.filter(Boolean).length }

  const scatter: ScatterSeries[] = useMemo(() => {
    const inPts: { x: number; y: number }[] = [], outPts: { x: number; y: number }[] = []
    points.forEach((p, i) => (flagged[i] ? outPts : inPts).push({ x: p[0], y: p[1] }))
    return [
      { name: 'not flagged', color: '#13B8A6', kind: 'scatter', r: 3, pts: inPts },
      { name: 'flagged by ' + (method === 'mahalanobis' ? 'Mahalanobis distance' : method === 'lof' ? 'LOF' : 'isolation score'), color: '#e07a8f', kind: 'scatter', r: 4.8, pts: outPts },
    ]
  }, [points, flagged, method])

  const order = points.map((_, i) => i).sort((a, b) => score[b] - score[a]).slice(0, 6)
  const flagText = (i: number) => {
    const f: string[] = []
    if (res.mhF[i]) f.push('MH')
    if (res.lofF[i]) f.push('LOF')
    if (res.isoF[i]) f.push('iso')
    return f.length ? f.join(', ') : '—'
  }
  const topRows = order.map(i => [
    String(i + 1), num(points[i][0], 2), num(points[i][1], 2),
    num(res.mh.d[i], 2), num(res.l.lof[i], 2), num(res.iso[i], 3), flagText(i),
  ])

  const uniRows = V.map((v, i) => [String(v), num(uni.z[i], 2), Number.isFinite(uni.mz[i]) ? num(uni.mz[i], 2) : String(uni.mz[i]), uni.tk[i] ? 'yes' : 'no', uni.gr.index === i && uni.gr.isOutlier ? 'yes' : 'no'])

  const presetInfo = PRESETS.find(p => p.id === preset)!
  const statItems: [string, string][] = [
    ['dataset', presetInfo.name.split(' — ')[0]],
    ['n', String(points.length)],
    ['chi-square quantile', LEVEL_LABEL[alpha]],
    ['Mahalanobis threshold', num(res.thr, 3)],
    ['LOF neighbours k', String(res.kk)],
    ['flagged: Mahalanobis', String(counts.mh)],
    ['flagged: LOF > 2', String(counts.lof)],
    ['flagged: isolation > 0.6', String(counts.iso)],
  ]

  return <LabShell
    title="Outlier detection laboratory"
    lead="Choose a two-dimensional dataset, a detection method and its threshold. The scatterplot colours the points flagged by the selected method, the table ranks the six most suspicious points by that method's score, and the bar chart compares how many points each method flags. The univariate panel below always shows the ten-value example from the guide with z-scores, modified z-scores, Tukey fences and the Grubbs test."
    math={String.raw`d_M(x)=\sqrt{(x-\mu)^\top \Sigma^{-1}(x-\mu)},\qquad \text{flag if } d_M(x) > \sqrt{\chi^2_{2}(q)}`}
    note="Mahalanobis distance uses the sample mean and covariance of the displayed points (n − 1 denominator) and the chi-square quantile with two degrees of freedom at the chosen quantile level; the 97.5% default gives the threshold 2.716 that the guide uses as its two-sided 95% rule. LOF uses Euclidean distance with k neighbours, counting every point at or inside the k-th neighbour distance, and flags values above 2. Isolation scores use 100 trees, a subsample of min(64, n) points and seed 42, and flag scores above 0.6; scores near 0.5 are typical of inliers and the highest scores deserve inspection. k is capped at n − 1, which matters for the ten-point clouds."
    controls={<>
      <Picker label="Dataset" value={preset} onChange={setPreset} options={PRESETS.map(p => ({ id: p.id, name: p.name }))} />
      <Picker label="Method" value={method} onChange={setMethod} options={[{ id: 'mahalanobis', name: 'Mahalanobis distance (chi-square threshold)' }, { id: 'lof', name: 'Local Outlier Factor' }, { id: 'iso', name: 'Isolation forest score' }]} />
      <Picker label="Chi-square level (Mahalanobis)" value={alpha} onChange={setAlpha} options={[{ id: '90', name: '90% quantile' }, { id: '95', name: '95% quantile' }, { id: '975', name: '97.5% quantile (guide default)' }, { id: '99', name: '99% quantile' }]} />
      <Range label="k (LOF neighbours)" v={k} set={setK} min={2} max={12} step={1} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => { setPreset('shift'); setMethod('mahalanobis'); setAlpha('975'); setK(5) }}>Reset</button>
        <button type="button" onClick={() => { setPreset('maskedPlus'); setMethod('mahalanobis') }}>Show masking</button>
        <button type="button" onClick={() => { setPreset('leverage'); setMethod('mahalanobis') }}>Show leverage</button>
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>The current dataset is {presetInfo.note} Switch between the masking and revealed presets with the same Mahalanobis threshold: the pair at (10, 2) and (1, 8) inflates the covariance enough to hide each other, and only removing one exposes the other. The leverage preset adds a point that sits along the cloud's main direction, so the covariance stretches towards it and its distance stays modest — a reminder that Mahalanobis distance measures distance relative to the covariance, not distance from the centre.</p>
    </>}>
    <StatGrid items={statItems} />
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Scatter aria="Scatterplot of the selected dataset with flagged points highlighted" series={scatter} xLabel="x1" yLabel="x2" width={460} height={280} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>{nFlag === 0 ? 'No point is flagged by the selected method at the current threshold on this dataset.' : nFlag + ' point' + (nFlag === 1 ? ' is' : 's are') + ' flagged by the selected method. '}The dataset is {presetInfo.note} Points flagged by other methods remain teal in this view; their flags appear in the table.</p>
      </div>
      <div>
        <Bars aria="Number of points flagged by each method" yLabel="points flagged" height={220} items={[{ label: 'MH', value: counts.mh, color: method === 'mahalanobis' ? '#13B8A6' : '#91A4B5' }, { label: 'LOF', value: counts.lof, color: method === 'lof' ? '#13B8A6' : '#91A4B5' }, { label: 'iso', value: counts.iso, color: method === 'iso' ? '#13B8A6' : '#91A4B5' }]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Flagged counts on the same points: Mahalanobis at {LEVEL_LABEL[alpha]} (threshold {num(res.thr, 3)}), LOF with k = {res.kk} and cut-off 2, and isolation forest with cut-off 0.6. Methods disagree by design — Mahalanobis assumes an elliptical cloud, LOF looks at local density and the isolation score looks at how quickly a point is isolated by random splits.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Six highest-scoring points by ' + (method === 'mahalanobis' ? 'Mahalanobis distance' : method === 'lof' ? 'LOF' : 'isolation score') + ' on the ' + presetInfo.name.split(' — ')[0] + ' dataset'} head={['point', 'x1', 'x2', 'Mahalanobis d', 'LOF', 'isolation', 'flags']} rows={topRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Point numbers are 1-based positions in the displayed dataset. Flags use all three rules at once: MH is Mahalanobis above {num(res.thr, 3)}, LOF is a factor above 2, iso is an isolation score above 0.6. Rows with no flag read as a dash.</p>
      </div>
      <div>
        <DataTable caption={'Univariate example: mean ' + num(uni.s.mean, 2) + ', sd ' + num(uni.s.sd, 3) + ', median ' + num(uni.s.median, 2) + ', MAD ' + num(mad(V), 3) + ', Grubbs G ' + num(uni.gr.G, 3) + ' vs critical ' + num(uni.gr.critical, 3)} head={['value', 'z-score', 'modified z', 'Tukey fence', 'Grubbs']} rows={uniRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The ten values {V.join(', ')}: only 100 lies outside the Tukey fences (Q1 − 1.5 IQR to Q3 + 1.5 IQR), and Grubbs flags index {uni.gr.index + 1} with G = {num(uni.gr.G, 3)} against a critical value of {num(uni.gr.critical, 3)} at the 5% level. The z-score of 100 is only {num(uni.z[9], 2)} because the outlier itself inflates the standard deviation, while the modified z-score is {num(uni.mz[9], 2)}.</p>
      </div>
    </div>
  </LabShell>
}
