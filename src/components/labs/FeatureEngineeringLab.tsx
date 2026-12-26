import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import { syntheticHouses, boxCox, yeoJohnson, boxCoxLambda, equalWidthBins, quantileBins, polyFeatures, targetEncode, olsMulti, cvR2 } from '../../ml/dataprep'
import { histogram, skewness } from '../../ml/datasci'

type VarId = 'price' | 'area'
type Tf = 'none' | 'log' | 'sqrt' | 'boxcox' | 'yeojohnson'
type SetId = 'area' | 'core' | 'quad' | 'te'

const TF_NAMES: Record<Tf, string> = {
  none: 'none (raw values)',
  log: 'natural log',
  sqrt: 'square root',
  boxcox: 'Box-Cox with the chosen lambda',
  yeojohnson: 'Yeo-Johnson with the chosen lambda',
}
const EDGE_LABEL = (v: number, w: number) => (w >= 10 ? v.toFixed(0) : w >= 1 ? v.toFixed(1) : v.toFixed(2))

export default function FeatureEngineeringLab() {
  const [varId, setVarId] = useState<VarId>('price')
  const [tf, setTf] = useState<Tf>('boxcox')
  const [lambda, setLambda] = useState(0)
  const [degree, setDegree] = useState(2)
  const [smoothing, setSmoothing] = useState(10)
  const [loo, setLoo] = useState(false)
  const [bins, setBins] = useState(4)

  const H = useMemo(() => syntheticHouses(120, 5), [])
  const logP = useMemo(() => H.price.map(Math.log), [H])
  const x = varId === 'price' ? H.price : H.area
  const best = useMemo(() => boxCoxLambda(varId === 'price' ? H.price : H.area), [varId, H])

  const y = useMemo(() => {
    if (tf === 'none') return x
    if (tf === 'log') return x.map(Math.log)
    if (tf === 'sqrt') return x.map(Math.sqrt)
    if (tf === 'boxcox') return boxCox(x, lambda)
    return yeoJohnson(x, lambda)
  }, [x, tf, lambda])
  const skBefore = useMemo(() => skewness(x), [x])
  const skAfter = useMemo(() => skewness(y), [y])
  const histBefore = useMemo(() => histogram(x, 10), [x])
  const histAfter = useMemo(() => histogram(y, 10), [y])

  const te = useMemo(() => targetEncode(H.neighbourhood, H.price, smoothing, loo), [H, smoothing, loo])
  const sets = useMemo<{ id: SetId; name: string; X: number[][] }[]>(() => {
    const teCol = H.neighbourhood.map(nb => te.mapping[nb])
    return [
      { id: 'area', name: 'area', X: H.area.map(a => [a]) },
      { id: 'core', name: 'core', X: H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i]]) },
      { id: 'quad', name: 'core + area²', X: H.area.map((a, i) => [a, a * a, H.rooms[i], H.age[i], H.distance[i]]) },
      { id: 'te', name: 'core + target encoding', X: H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i], teCol[i]]) },
    ]
  }, [H, te])
  const setRes = useMemo(() => sets.map(s => {
    const fit = olsMulti(s.X, logP)
    return { id: s.id, name: s.name, p: s.X[0].length, train: fit.r2, adj: fit.adjR2, cv: cvR2(s.X, logP, 5, 0) }
  }), [sets, logP])
  const setRows = setRes.map(s => [s.name, String(s.p), num(s.train, 4), num(s.adj, 4), num(s.cv, 4)])
  const setBars = setRes.map(s => ({ label: s.id === 'quad' ? 'quad' : s.id === 'te' ? 'core+TE' : s.name, value: s.cv }))

  const degRes = useMemo(() => [1, 2, 3, 4].map(d => {
    const X = polyFeatures(H.area, d)
    const fr = olsMulti(X, H.price), fl = olsMulti(X, logP)
    return { d, rawTrain: fr.r2, rawCv: cvR2(X, H.price, 5, 0), logTrain: fl.r2, logCv: cvR2(X, logP, 5, 0) }
  }), [H, logP])
  const degRows = degRes.map(r => [String(r.d), num(r.rawTrain, 4), num(r.rawCv, 4), num(r.logTrain, 4), num(r.logCv, 4)])

  const curve = useMemo(() => {
    const X = polyFeatures(H.area, degree)
    const fit = olsMulti(X, logP)
    const grid = Array.from({ length: 60 }, (_, i) => 35 + (i / 59) * 205)
    const G = polyFeatures(grid, degree)
    return { fit, cv: cvR2(X, logP, 5, 0), pts: grid.map((g, i) => ({ x: g, y: G[i].reduce((s, v, j) => s + v * fit.beta[j + 1], fit.beta[0]) })) }
  }, [H, logP, degree])
  const curveSeries: ScatterSeries[] = [
    { name: 'houses (area, log price)', color: '#13B8A6', kind: 'scatter', r: 2.6, pts: H.area.map((a, i) => ({ x: a, y: logP[i] })) },
    { name: `degree ${degree} polynomial fit`, color: '#E8B45B', kind: 'line', pts: curve.pts },
  ]

  const cats = ['A', 'B', 'C', 'D', 'E']
  const teRows = cats.map(cat => {
    const idx = H.neighbourhood.map((v, i) => (v === cat ? i : -1)).filter(i => i >= 0)
    const meanPrice = idx.reduce((s, i) => s + H.price[i], 0) / idx.length
    return [cat, String(idx.length), num(meanPrice, 2), num(te.mapping[cat], 2)]
  })
  const teBars = cats.map(cat => ({ label: cat, value: te.mapping[cat] }))

  const ew = useMemo(() => equalWidthBins(H.distance, bins), [H, bins])
  const qb = useMemo(() => quantileBins(H.distance, bins), [H, bins])
  const meanPriceByBin = (bin: number[], b: number) => {
    const idx = bin.map((v, i) => (v === b ? i : -1)).filter(i => i >= 0)
    return idx.length ? idx.reduce((s, i) => s + H.price[i], 0) / idx.length : NaN
  }
  const binRows = Array.from({ length: bins }, (_, b) => [
    `${num(ew.edges[b], 2)} to ${num(ew.edges[b + 1], 2)}`, String(ew.bin.filter(v => v === b).length), num(meanPriceByBin(ew.bin, b), 1),
    `${num(qb.edges[b], 2)} to ${num(qb.edges[b + 1], 2)}`, String(qb.bin.filter(v => v === b).length), num(meanPriceByBin(qb.bin, b), 1),
  ])
  const ewBars = Array.from({ length: bins }, (_, b) => ({ label: 'b' + (b + 1), value: ew.bin.filter(v => v === b).length }))
  const qbBars = Array.from({ length: bins }, (_, b) => ({ label: 'b' + (b + 1), value: qb.bin.filter(v => v === b).length }))

  const statItems: [string, string][] = [
    ['variable', varId],
    ['transform', TF_NAMES[tf]],
    ['lambda used', tf === 'boxcox' || tf === 'yeojohnson' ? num(lambda, 2) : '—'],
    ['skewness before', num(skBefore, 4)],
    ['skewness after', num(skAfter, 4)],
    ['best Box-Cox lambda (MLE)', num(best.lambda, 4)],
    ['profile log-likelihood at best', num(best.loglik, 2)],
    ['mean before → after', num(x.reduce((s, v) => s + v, 0) / x.length, 2) + ' → ' + num(y.reduce((s, v) => s + v, 0) / y.length, 2)],
    ['prior price (target encoding)', num(te.prior, 2)],
    ['degree', String(degree)],
    ['5-fold CV R² of degree fit', num(curve.cv, 4)],
    ['smoothing m', String(smoothing)],
  ]

  const bw = histBefore.width, aw = histAfter.width

  return <LabShell
    title="Feature engineering laboratory"
    lead="A reproducible synthetic house table (120 rows, seed 5) with area, rooms, age, distance to the centre, a neighbourhood label and a right-skewed price. The transformation panel compares raw and transformed distributions; the model panel refits polynomial degrees on log price with five-fold cross-validation; the encoding and binning panels recompute smoothed target encodings and the two binning schemes live."
    math={String.raw`x^{(\lambda)}=\frac{x^{\lambda}-1}{\lambda}\;(\lambda\neq 0),\qquad x^{(0)}=\ln x,\qquad \hat y_i=\frac{\sum_{j:\,c_j=c_i} y_j + m\,\bar y}{n_{c_i}+m}`}
    note="Box-Cox requires positive values, so only price and area are offered; Yeo-Johnson extends the same idea to zero and negative values. The best lambda is found by maximising the profile log-likelihood on a grid from −2 to 2 refined by golden-section search. Cross-validated R² shuffles the 120 rows with seed 0, splits into five folds, refits ordinary least squares on four folds and pools the out-of-fold predictions. Target encodings use the current smoothing m and, when enabled, leave-one-out subtraction of each row's own price; the feature-set table applies the same encoding to the whole table before cross-validation, so its CV score is optimistic — the guide's leakage section explains why the encoding belongs inside each fold."
    controls={<>
      <Picker label="Variable to transform" value={varId} onChange={setVarId} options={[{ id: 'price', name: 'price (right-skewed)' }, { id: 'area', name: 'area (symmetric)' }]} />
      <Picker label="Transformation" value={tf} onChange={setTf} options={[{ id: 'none', name: 'none — raw values' }, { id: 'log', name: 'log' }, { id: 'sqrt', name: 'square root' }, { id: 'boxcox', name: 'Box-Cox' }, { id: 'yeojohnson', name: 'Yeo-Johnson' }]} />
      <Range label="lambda" v={lambda} set={n => setLambda(Math.round(n * 20) / 20)} min={-2} max={2} step={0.05} />
      <Range label="Polynomial degree (log price)" v={degree} set={setDegree} min={1} max={4} step={1} />
      <Range label="Smoothing m (target encoding)" v={smoothing} set={setSmoothing} min={0} max={100} step={5} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => setLoo(v => !v)} aria-pressed={loo}>{loo ? 'Leave-one-out: on' : 'Leave-one-out: off'}</button>
        <button type="button" onClick={() => { setVarId('price'); setTf('boxcox'); setLambda(0); setDegree(2); setSmoothing(10); setLoo(false); setBins(4) }}>Reset</button>
      </div>
      <Range label="Bins (distance)" v={bins} set={setBins} min={2} max={8} step={1} />
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>For price the best Box-Cox lambda is close to zero, so Box-Cox at lambda = 0 is the log transform; area is nearly symmetric and its best lambda is closer to one, which means little transformation is needed. Watch skewness after the transform: a good transform brings it near zero. For target encoding, switch leave-one-out on and off at a small smoothing value: the encoded values shift slightly, and at m = 0 each neighbourhood's encoding becomes the plain mean of its prices without smoothing.</p>
    </>}>
    <StatGrid items={statItems} />
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Bars aria={'Histogram of ' + varId + ' before transformation'} yLabel="count" height={220} items={histBefore.counts.map((c, i) => ({ label: EDGE_LABEL(histBefore.edges[i], bw), value: c }))} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Raw {varId}: 10 equal-width bins from {num(histBefore.edges[0], 2)} to {num(histBefore.edges[10], 2)}, width {num(bw, 2)}. Skewness {num(skBefore, 4)}.</p>
      </div>
      <div>
        <Bars aria={'Histogram of ' + varId + ' after ' + TF_NAMES[tf]} yLabel="count" height={220} items={histAfter.counts.map((c, i) => ({ label: EDGE_LABEL(histAfter.edges[i], aw), value: c, color: '#E8B45B' }))} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>After {TF_NAMES[tf]}: range {num(histAfter.edges[0], 2)} to {num(histAfter.edges[10], 2)}, skewness {num(skAfter, 4)}. {Math.abs(skAfter) < Math.abs(skBefore) ? 'The transform reduced the asymmetry of the distribution.' : 'This transform did not reduce the asymmetry — try another lambda or the log transform.'}</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Polynomial degree comparison on area alone: raw price versus log price (train R² and 5-fold CV R²)'} head={['degree', 'raw train', 'raw CV', 'log train', 'log CV']} rows={degRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Each degree adds powers of area to the design matrix. On raw price a quadratic term helps because the relationship is curved and the spread grows with area; on log price the straight line already captures the multiplicative structure, so extra powers barely move training R² and can cost cross-validated accuracy.</p>
      </div>
      <div>
        <Scatter aria="Log price against area with the fitted polynomial curve" series={curveSeries} xLabel="area (square metres)" yLabel="log price" width={460} height={260} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Degree {degree} fit on log price: training R² {num(curve.fit.r2, 4)}, five-fold CV R² {num(curve.cv, 4)}. The curve is the fitted polynomial evaluated on a grid from 35 to 240 square metres; it is drawn on the log scale, where the relationship is close to linear.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Feature-set progression on log price: p predictors, training, adjusted and 5-fold CV R² (target encoding with m = ' + smoothing + (loo ? ', leave-one-out' : ', in-sample') + ')'} head={['feature set', 'p', 'train R²', 'adjusted R²', 'CV R²']} rows={setRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The adjusted R² penalises extra predictors, and the CV R² measures out-of-fold accuracy. Adding rooms, age and distance lifts CV R² well above area alone; the quadratic term changes it little on the log scale; the target-encoded neighbourhood adds the location effect. Because the encoding here is fitted on all rows before the folds are formed, its CV score is optimistically biased — a proper pipeline refits the encoding inside every fold.</p>
      </div>
      <div>
        <Bars aria="Five-fold cross-validated R squared for each feature set" yLabel="5-fold CV R²" height={220} max={1} items={setBars} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Cross-validated R² of the four feature sets with the current encoding settings. The axis starts at zero so the bars are directly comparable; the table gives the exact values to four decimals. Changing the smoothing or the leave-one-out switch only moves the last bar.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Smoothed target encoding of the neighbourhood by price: prior ' + num(te.prior, 2) + ', smoothing m = ' + smoothing + ', ' + (loo ? 'leave-one-out' : 'in-sample')} head={['neighbourhood', 'n', 'mean price', 'encoded value']} rows={teRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The encoded value shrinks each neighbourhood's mean price towards the overall prior with strength m: small categories move most. With leave-one-out enabled the encoded value for a row excludes that row's own price, which is the correct construction when the encoding feeds a model fitted on the same rows.</p>
      </div>
      <div>
        <Bars aria="Target-encoded value for each neighbourhood" yLabel="encoded value" height={220} items={teBars} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Encoded value per neighbourhood at m = {smoothing} and {loo ? 'leave-one-out' : 'in-sample'} encoding. As m grows the bars shrink towards the prior {num(te.prior, 2)}; at m = 0 each bar is the category's own mean price.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Binning distance to the centre into ' + bins + ' bins: equal-width versus quantile edges, counts and mean price per bin'} head={['equal-width range', 'count', 'mean price', 'quantile range', 'count', 'mean price']} rows={binRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Equal-width bins have the same width but uneven counts when the distribution is skewed; quantile bins put roughly the same number of houses in each bin and therefore have unequal widths. Mean price per bin shows how much signal the binned feature carries; compare the bin means across the two schemes and with the un-binned correlation of distance and price.</p>
      </div>
      <div>
        <div className="edu-lab-grid2">
          <div>
            <Bars aria="Counts per equal-width bin" yLabel="count" height={190} width={260} items={ewBars} />
            <p className="edu-caption" style={{ textAlign: 'left' }}>Equal-width counts</p>
          </div>
          <div>
            <Bars aria="Counts per quantile bin" yLabel="count" height={190} width={260} items={qbBars} />
            <p className="edu-caption" style={{ textAlign: 'left' }}>Quantile counts</p>
          </div>
        </div>
        <p className="edu-caption" style={{ textAlign: 'left' }}>The quantile scheme balances the bars by construction; the equal-width scheme lets the density of distance values decide the counts. Both use the same underlying distances, so the totals match the 120 houses.</p>
      </div>
    </div>
  </LabShell>
}
