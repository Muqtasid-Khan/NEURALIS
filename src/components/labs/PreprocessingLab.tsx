import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import {
  trainTestSplit, stratifiedSplit, injectMissing, fitPreprocessor, applyPreprocessor, pipelineCvR2, selectionLeakage, targetEncodeLeakage,
  scalingLeakage, imputationLeakage, syntheticNoiseRegression, syntheticHighCardinality, fitMixed, applyMixed, type MixedRow, type MixedSpec,
  mixedHouseRows,
} from '../../ml/prep'
import { syntheticHouses, olsMulti } from '../../ml/dataprep'

type LeakId = 'selection' | 'target' | 'scaling' | 'imputation'
type SplitId = 'random' | 'stratified'
type TransformId = 'mean_standard' | 'median_standard' | 'mean_minmax' | 'standard_only'

const LEAK_NAMES: Record<LeakId, string> = {
  selection: 'feature selection by |correlation with y| on all rows, then OLS on the top k',
  target: 'target encoding of 60 categories fitted on all rows, then OLS',
  scaling: 'standard scaler fitted on all rows, then 5-nearest-neighbour regression',
  imputation: 'mean imputer fitted on all rows, then OLS',
}
const LEAK_OPTIONS: { id: LeakId; name: string }[] = [
  { id: 'selection', name: 'feature selection (80 rows, 200 noise features)' },
  { id: 'target', name: 'target encoding (120 rows, 60 categories)' },
  { id: 'scaling', name: 'scaling + kNN (120 houses, 4 features)' },
  { id: 'imputation', name: 'mean imputation + OLS (120 houses, 31 cells removed)' },
]

const SPECS: Record<TransformId, { impute: 'mean' | 'median' | 'none'; scale: 'standard' | 'minmax' | 'none'; name: string }> = {
  mean_standard: { impute: 'mean', scale: 'standard', name: 'mean imputation → standard scaling' },
  median_standard: { impute: 'median', scale: 'standard', name: 'median imputation → standard scaling' },
  mean_minmax: { impute: 'mean', scale: 'minmax', name: 'mean imputation → min-max scaling' },
  standard_only: { impute: 'none', scale: 'standard', name: 'standard scaling only (complete rows)' },
}

const FEATURE_NAMES = ['area', 'rooms', 'age', 'distance']

export default function PreprocessingLab() {
  const [splitId, setSplitId] = useState<SplitId>('random')
  const [testFrac, setTestFrac] = useState(25)
  const [fitOn, setFitOn] = useState<'train' | 'all'>('train')
  const [transform, setTransform] = useState<TransformId>('mean_standard')
  const [leakId, setLeakId] = useState<LeakId>('selection')
  const [kFeat, setKFeat] = useState(12)
  const [smoothing, setSmoothing] = useState(5)
  const [inspect, setInspect] = useState(0)
  const [catImpute, setCatImpute] = useState<MixedSpec['catImpute']>('mode')
  const [unknown, setUnknown] = useState<MixedSpec['unknown']>('zero')
  const [testCat, setTestCat] = useState('harbour')

  // The reproducible house table with 8% of cells set to null by seed 3.
  const H = useMemo(() => syntheticHouses(120, 5), [])
  const logP = useMemo(() => H.price.map(Math.log), [H])
  const Xh = useMemo(() => H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i]]), [H])
  const Xn = useMemo(() => injectMissing(Xh, 0.08, 3), [Xh])

  // Split of the 120 rows: random or stratified by a three-level price band.
  const band = useMemo(() => logP.map(v => (v < 4.3 ? 'low' : v < 4.75 ? 'mid' : 'high')), [logP])
  const split = useMemo(() => (splitId === 'random' ? trainTestSplit(120, testFrac / 100, 7) : stratifiedSplit(band, testFrac / 100, 7)), [splitId, testFrac, band])
  const trainShare = split.train.length / 120
  const splitBars = ['low', 'mid', 'high'].map(b => ({ label: b, value: (split.test.filter(i => band[i] === b).length / Math.max(1, split.test.length)) * 100, color: '#E8B45B' }))
  const trainBars = ['low', 'mid', 'high'].map(b => ({ label: b, value: (split.train.filter(i => band[i] === b).length / Math.max(1, split.train.length)) * 100, color: '#13B8A6' }))

  // Fit the pipeline on the training rows only, or (the leaky variant) on all 120 rows.
  const spec = SPECS[transform]
  // Without imputation only complete rows can be fitted or scaled; incomplete rows are shown as "—".
  const complete = (r: (number | null)[]) => r.every(v => v !== null)
  const candidates = fitOn === 'train' ? split.train.map(i => Xn[i]) : Xn
  const rowsForFit = spec.impute === 'none' ? candidates.filter(complete) : candidates
  const fitted = useMemo(() => fitPreprocessor(rowsForFit, { impute: spec.impute, scale: spec.scale }), [fitOn, transform, splitId, testFrac])
  const allFitted = useMemo(() => fitPreprocessor(Xn, { impute: 'mean', scale: 'standard' }), [Xn])
  const applied = useMemo(() => Xn.map(r => (fitted.spec.impute === 'none' && !complete(r) ? r.map(() => NaN) : applyPreprocessor([r], fitted)[0])), [Xn, fitted])
  const row = applied[inspect]
  const rawRow = Xn[inspect]
  const trainN = split.train.length
  const hasNull = rawRow.some(v => v === null)

  // Mixed workflow: fit on the training rows, then transform one test row whose neighbourhood can be edited.
  const mixedRows: MixedRow[] = useMemo(() => mixedHouseRows(Xn, H.neighbourhood), [Xn, H])
  const mixedFit = useMemo(() => fitMixed(split.train.map(i => mixedRows[i]), { numImpute: 'mean', scale: 'standard', catImpute, unknown }, ['neighbourhood']), [mixedRows, split, catImpute, unknown])
  const testRow = split.test[0]
  const mixed = (() => {
    try { return { out: applyMixed([{ num: mixedRows[testRow].num, cat: [testCat.trim() || null] }], mixedFit), error: '' } }
    catch (e) { return { out: null, error: (e as Error).message } }
  })()

  // Leakage experiment.
  const noise = useMemo(() => syntheticNoiseRegression(), [])
  const hc = useMemo(() => syntheticHighCardinality(), [])
  const leak = useMemo(() => {
    if (leakId === 'selection') return selectionLeakage(noise.X, noise.y, kFeat, 5, 0)
    if (leakId === 'target') return targetEncodeLeakage(hc.categories, hc.y, smoothing, 5, 0)
    if (leakId === 'scaling') return scalingLeakage(Xh, logP, 5, 5, 0)
    return imputationLeakage(Xn, logP, 5, 0)
  }, [leakId, kFeat, smoothing, noise, hc, Xh, Xn, logP])
  const leakBars = leak.leaky.map((v, f) => ({ label: 'fold ' + (f + 1), value: v, color: '#e07a8f' }))
  const properBars = leak.proper.map((v, f) => ({ label: 'fold ' + (f + 1), value: v, color: '#13B8A6' }))
  const gap = leak.leakyPooled - leak.properPooled

  // Full pipeline cross-validation, refitted per fold (honest) versus fitted once on all rows (leaky).
  const pipeHonest = useMemo(() => pipelineCvR2(Xn, logP, { impute: 'mean', scale: 'standard' }, 5, 0, false), [Xn, logP])
  const pipeLeaky = useMemo(() => pipelineCvR2(Xn, logP, { impute: 'mean', scale: 'standard' }, 5, 0, true), [Xn, logP])

  const pairSeries: ScatterSeries[] = [
    { name: 'fitted on training rows', color: '#13B8A6', kind: 'scatter', r: 4, pts: [0, 1, 2, 3].map(j => ({ x: j, y: fitted.scaler ? fitted.scaler.center[j] : 0 })) },
    { name: 'fitted on all 120 rows', color: '#e07a8f', kind: 'scatter', r: 4, pts: [0, 1, 2, 3].map(j => ({ x: j, y: allFitted.scaler ? allFitted.scaler.center[j] : 0 })) },
  ]
  // Normalised comparison: relative difference of the stored parameters.
  const rel = [0, 1, 2, 3].map(j => {
    const a = fitted.scaler ? fitted.scaler.center[j] : 0, b = allFitted.scaler ? allFitted.scaler.center[j] : 0
    return { label: FEATURE_NAMES[j], value: Math.abs(a - b) / Math.abs(b) * 100, color: '#7aa7ff' }
  })

  const statItems: [string, string][] = [
    ['split', splitId === 'random' ? 'random shuffle, seed 7' : 'stratified by price band, seed 7'],
    ['train / test rows', trainN + ' / ' + split.test.length],
    ['train share', (trainShare * 100).toFixed(1) + '%'],
    ['pipeline', spec.name],
    ['fitted on', fitOn === 'train' ? 'the ' + trainN + ' training rows' : 'all 120 rows (leaky)'],
    ['imputation fill (area)', fitted.fill ? num(fitted.fill[0], 2) : 'not imputed'],
    ['scaler centre (area)', fitted.scaler ? num(fitted.scaler.center[0], 2) : 'none'],
    ['scaler scale (area)', fitted.scaler ? num(fitted.scaler.scale[0], 3) : 'none'],
    ['leakage experiment', leakId],
    ['pooled CV R² leaky', num(leak.leakyPooled, 4)],
    ['pooled CV R² proper', num(leak.properPooled, 4)],
    ['optimistic gap', (gap >= 0 ? '+' : '') + num(gap, 4)],
  ]

  const selectFeatureRows = [4, 8, 12, 16, 20].map(k => {
    const r = selectionLeakage(noise.X, noise.y, k, 5, 0)
    return [String(k), num(r.leakyPooled, 4), num(r.properPooled, 4), num(r.leakyPooled - r.properPooled, 4)]
  })
  const teRows = [0, 2, 5, 10].map(m => {
    const r = targetEncodeLeakage(hc.categories, hc.y, m, 5, 0)
    return [String(m), num(r.leakyPooled, 4), num(r.properPooled, 4), num(r.leakyPooled - r.properPooled, 4)]
  })

  return <LabShell
    title="Preprocessing pipeline and leakage laboratory"
    lead="A reproducible 120-row synthetic house table with 31 cells (8%) set to missing by seed 3, and a log-price target. The first panel splits the rows into training and test sets and fits an impute-then-scale pipeline on the training rows only or on all rows, showing how each row's feature values change and how the stored parameters differ. The second panel reproduces four classic leakage experiments: the same transformation fitted before versus inside the cross-validation folds."
    math={String.raw`\phi^{(t)}=\mathrm{fit}\big(X_{\text{train}}^{(t)}\big),\qquad \tilde X_{\text{val}}^{(t)}=\phi^{(t)}\big(X_{\text{val}}^{(t)}\big),\qquad R^2=1-\frac{\sum_i(y_i-\hat y_i)^2}{\sum_i(y_i-\bar y)^2}`}
    note="A pipeline fitted on the training rows stores its fill values (column means or medians), its centre and its scale, and then applies exactly those numbers to every training and test row. Fitting on all rows uses the test rows to compute the fill values and the centre and scale, which is the smallest form of leakage; the second panel shows that the effect is tiny for scaling and imputation on this clean table but dramatic for target encoding and feature selection. Pooled CV R² is computed from the out-of-fold predictions of all rows; per-fold bars show how much the score varies from fold to fold. The noise-regression table has three informative features and 197 pure-noise features; the high-cardinality table has 60 categories with two rows each."
    controls={<>
      <Picker label="Split" value={splitId} onChange={setSplitId} options={[{ id: 'random', name: 'random shuffle' }, { id: 'stratified', name: 'stratified by price band' }]} />
      <Range label="Test fraction (%)" v={testFrac} set={setTestFrac} min={10} max={50} step={5} />
      <Picker label="Pipeline" value={transform} onChange={setTransform} options={Object.entries(SPECS).map(([id, s]) => ({ id: id as TransformId, name: s.name }))} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => setFitOn(fitOn === 'train' ? 'all' : 'train')} aria-pressed={fitOn === 'train'}>{fitOn === 'train' ? 'Fit on training rows only ✓' : 'Fit on all rows (leaky)'}</button>
      </div>
      <Range label="Inspect row (0-based index)" v={inspect} set={setInspect} min={0} max={119} step={1} />
      <Picker label="Leakage experiment" value={leakId} onChange={setLeakId} options={LEAK_OPTIONS} />
      <Range label="k features kept (selection)" v={kFeat} set={setKFeat} min={1} max={20} step={1} />
      <Range label="Target-encoding smoothing m" v={smoothing} set={setSmoothing} min={0} max={20} step={1} />
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>In the first panel, toggle “Fit on training rows only” and watch the fill values, centres and scales shift slightly: with 90 training rows against 120 total they differ in the third significant digit. Then look at row {inspect + 1} in the transformed table: the missing cells have become the stored fill value before scaling. In the second panel, compare the pink leaky bars with the teal proper bars: for feature selection and target encoding the leaky pooled R² is far above the honest one; for scaling and imputation the gap is small (under 0.002) and can even be slightly negative, because the test rows are only a quarter of the data and barely move a mean.</p>
    </>}>
    <StatGrid items={statItems} />
    <div className="mt-4">
      <h4>Numerical and categorical columns together</h4>
      <p className="edu-caption" style={{ textAlign: 'left' }}>Numbers: mean imputation, then standard scaling. Neighbourhood: imputation, then one-hot. All of it is fitted on the {trainN} training rows. Edit the neighbourhood of test row {testRow + 1}; clear the box to make it missing.</p>
      <label className="block text-sm mb-2">Neighbourhood of the test row
        <input type="text" value={testCat} onChange={e => setTestCat(e.target.value)} maxLength={40} className="w-full rounded border px-2 py-1 text-sm" style={{ borderColor: 'var(--line)', background: 'var(--panel)', color: 'var(--text)' }} />
      </label>
      <div className="edu-lab-grid2">
        <Picker label="Missing category" value={catImpute} onChange={setCatImpute} options={[{ id: 'mode', name: 'fill with the training mode' }, { id: 'constant', name: 'fill with "(missing)"' }]} />
        <Picker label="Unseen category" value={unknown} onChange={setUnknown} options={[{ id: 'zero', name: 'all-zero indicators' }, { id: 'error', name: 'raise an error' }]} />
      </div>
      {mixed.error && <p role="alert" className="edu-caption" style={{ textAlign: 'left' }}>Error: {mixed.error}. No prediction is made for this row.</p>}
      {mixed.out && <>
        <DataTable caption={'Transformed test row ' + (testRow + 1) + (mixed.out.unknown ? ' (unseen category: every indicator is 0)' : '')} head={[...FEATURE_NAMES, ...mixed.out.columns]} rows={[mixed.out.matrix[0].map((v, j) => (j < 4 ? num(v, 3) : String(v)))]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Training vocabulary: {mixedFit.encoders[0].categories.join(', ')}. Training fill for a missing neighbourhood: {mixedFit.catFill[0]}.</p>
      </>}
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Fitted pipeline parameters: ' + spec.name + ', fitted on ' + (fitOn === 'train' ? 'the ' + trainN + ' training rows' : 'all 120 rows (leaky)')} head={['feature', 'fill value', 'scaler centre', 'scaler scale', 'all-data centre', 'all-data scale']} rows={FEATURE_NAMES.map((f, j) => [
          f,
          fitted.fill ? num(fitted.fill[j], 3) : '—',
          fitted.scaler ? num(fitted.scaler.center[j], 3) : '—',
          fitted.scaler ? num(fitted.scaler.scale[j], 3) : '—',
          allFitted.scaler ? num(allFitted.scaler.center[j], 3) : '—',
          allFitted.scaler ? num(allFitted.scaler.scale[j], 3) : '—',
        ])} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>With the training-only pipeline the scaler is fitted after imputation, on the dense training matrix. The fill values equal the column means (or medians) of the training rows; the all-data columns show the leaky alternative. The difference between the two sets of parameters is the information the test rows contribute when the fit is done on all rows.</p>
      </div>
      <div>
        <Bars aria="Relative difference between training-only and all-data scaler centres" yLabel="relative difference (%)" height={220} items={rel} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Relative difference |centre_train − centre_all| / |centre_all| in percent for each feature. A small bar means the leakage from scaling is small; the test rows are only 30 of 120 and barely move a mean. This is why scaling leakage is subtle: it rarely changes a score much, but the principle is the same as for the other steps.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Row ' + (inspect + 1) + ' through the pipeline: raw (with missing cells as null), imputed only, and fully transformed'} head={['stage', ...FEATURE_NAMES]} rows={[
          ['raw', ...rawRow.map(v => (v === null ? 'missing' : num(v, 2)))],
          ['after imputation', ...rawRow.map((v, j) => (v !== null ? num(v, 3) : fitted.fill ? num(fitted.fill[j], 3) : '—'))],
          ['after pipeline', ...row.map(v => (Number.isNaN(v) ? '—' : num(v, 4)))],
        ]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Row {inspect + 1} {hasNull ? 'contains a missing cell: it is filled with the stored fill value and then scaled like every other value, so the transformed cell is not zero unless the fill equals the centre.' : 'has no missing cells: imputation leaves it unchanged and only the scaling step moves its values.'} Use the slider to find rows with missing values: there are 31 missing cells across the 480, in the rows numbered 3, 10, 14, 23, 24, 28, 30 and others; every null in the raw row is shown as “missing”.</p>
      </div>
      <div>
        <Scatter aria="Stored scaler centres: training-only versus all-data" series={pairSeries} xLabel="feature index (0 area, 1 rooms, 2 age, 3 distance)" yLabel="scaler centre" width={440} height={240} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Centres on the raw scale differ between the two fits only slightly; their effect on the final score is shown by the pipeline cross-validation at the bottom of the lab. What matters is not the size of the shift but that a pipeline which has seen the test rows is no longer an honest estimator.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Split: ' + split.train.length + ' training rows and ' + split.test.length + ' test rows' + (splitId === 'stratified' ? ' (stratified by price band)' : ' (random shuffle)')} head={['band', 'test rows', 'test share', 'train rows', 'train share']} rows={['low', 'mid', 'high'].map(b => {
          const te = split.test.filter(i => band[i] === b).length, tr = split.train.filter(i => band[i] === b).length
          return [b, String(te), (te / Math.max(1, split.test.length) * 100).toFixed(1) + '%', String(tr), (tr / Math.max(1, split.train.length) * 100).toFixed(1) + '%']
        })} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The test rows are {split.test.map(i => i + 1).join(', ')} (1-based). A random split can give the test set a different mix of price bands from the training set by chance; the stratified split draws about {Math.round(testFrac)}% of each band into the test set, so the class or price-band proportions match. The first test row under the random split is row {split.test[0] + 1}.</p>
      </div>
      <div>
        <div className="edu-lab-grid2">
          <Bars aria="Price-band shares of the test rows" yLabel="share of test rows (%)" height={200} width={260} items={splitBars} />
          <Bars aria="Price-band shares of the training rows" yLabel="share of training rows (%)" height={200} width={260} items={trainBars} />
        </div>
        <p className="edu-caption" style={{ textAlign: 'left' }}>Gold: test rows; teal: training rows. Under stratification the two distributions are close; under a random split the smaller test set fluctuates more. Stratification is essential when a class is rare, because a random split can leave too few test rows of that class to measure performance.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption={'Leakage experiment: ' + LEAK_NAMES[leakId] + ' — 5-fold CV R² per fold and pooled'} head={['fold', 'leaky R²', 'proper R²', 'gap']} rows={[...leak.leaky.map((v, f) => ['fold ' + (f + 1), num(v, 4), num(leak.proper[f], 4), num(v - leak.proper[f], 4)]), ['pooled', num(leak.leakyPooled, 4), num(leak.properPooled, 4), num(gap, 4)]]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Leaky: the transformation is fitted once on all rows before the folds are formed, so the held-out rows helped fit it. Proper: the transformation is fitted on the four training folds only and applied unchanged to the held-out fold. Pooled R² uses every row's out-of-fold prediction: {num(leak.leakyPooled, 4)} leaky against {num(leak.properPooled, 4)} proper, an optimism of {num(gap, 4)}. {leakId === 'selection' ? 'The 197 noise features have no true relationship with y; the leaky pipeline picks the ones that happen to correlate with y across all 80 rows, including in the held-out rows, and then reports a score that will not survive new data.' : leakId === 'target' ? 'Each of the 60 categories has two rows; in-sample target encoding puts a category mean that includes the held-out row into the feature, so the model partly reads the answer.' : leakId === 'scaling' ? 'The standard scaler uses the held-out rows to compute its centre and scale; with kNN the effect is small here and can even be negative, because the features are on moderate scales and the held-out rows barely shift the parameters.' : 'The mean imputer uses the held-out rows to compute the column means; with only 31 missing cells the effect is small but positive.'}</p>
      </div>
      <div>
        <div className="edu-lab-grid2">
          <Bars aria="Per-fold R squared of the leaky pipeline" yLabel="leaky R²" height={200} width={260} items={leakBars} />
          <Bars aria="Per-fold R squared of the proper pipeline" yLabel="proper R²" height={200} width={260} items={properBars} />
        </div>
        <p className="edu-caption" style={{ textAlign: 'left' }}>Pink: leaky; teal: proper. The pooled values are {num(leak.leakyPooled, 4)} and {num(leak.properPooled, 4)}. Bars below zero mean the model did worse than predicting the fold mean on that fold, which happens when the selected features carry no information out of sample.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <DataTable caption="Feature-selection leakage on 80 rows and 200 features (3 informative, 197 noise): pooled 5-fold CV R² by number of features kept" head={['features kept', 'leaky R²', 'proper R²', 'gap']} rows={selectFeatureRows} />
        <DataTable caption="Target-encoding leakage on 120 rows and 60 categories (2 rows each): pooled 5-fold CV R² by smoothing" head={['smoothing m', 'leaky R²', 'proper R²', 'gap']} rows={teRows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Both tables are recomputed by the same functions the sliders call. Feature selection: the leaky gap grows with the number of features kept because more noise features get a chance to correlate with y on the held-out rows; the proper pipeline picks features inside each fold and its score is at or below zero for most k. Target encoding: the leaky score barely moves with smoothing because the held-out row's own target dominates its category mean; the proper score is much lower, peaks at a small positive smoothing (about 0.57 at m = 2) and then drifts back toward the unsmoothed value as m grows.</p>
      </div>
      <div>
        <DataTable caption="Full pipeline (mean imputation → standard scaling → OLS) refitted inside each fold versus fitted once on all rows" head={['pipeline', 'fold 1', 'fold 2', 'fold 3', 'fold 4', 'fold 5', 'pooled']} rows={[
          ['fitted once on all rows (leaky)', ...pipeLeaky.scores.map(v => num(v, 4)), num(pipeLeaky.pooled, 4)],
          ['refitted per fold (proper)', ...pipeHonest.scores.map(v => num(v, 4)), num(pipeHonest.pooled, 4)],
        ]} />
        <DataTable caption="Other leakage kernels with the same fold assignment (seed 0)" head={['experiment', 'leaky pooled R²', 'proper pooled R²', 'gap']} rows={[
          ['scaling (standard) + kNN, 120 houses', num(scalingLeakage(Xh, logP, 5, 5, 0).leakyPooled, 4), num(scalingLeakage(Xh, logP, 5, 5, 0).properPooled, 4), num(scalingLeakage(Xh, logP, 5, 5, 0).leakyPooled - scalingLeakage(Xh, logP, 5, 5, 0).properPooled, 4)],
          ['imputation (mean) + OLS, 31 missing cells', num(imputationLeakage(Xn, logP, 5, 0).leakyPooled, 4), num(imputationLeakage(Xn, logP, 5, 0).properPooled, 4), num(imputationLeakage(Xn, logP, 5, 0).leakyPooled - imputationLeakage(Xn, logP, 5, 0).properPooled, 4)],
          ['full pipeline refitted per fold', num(pipeLeaky.pooled, 4), num(pipeHonest.pooled, 4), num(pipeLeaky.pooled - pipeHonest.pooled, 4)],
        ]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The pipeline that refits imputation and scaling inside each fold gives {num(pipeHonest.pooled, 4)} against {num(pipeLeaky.pooled, 4)} for the pipeline fitted once on all rows. The gap of {num(pipeLeaky.pooled - pipeHonest.pooled, 4)} is small on this clean table (the leaky pipeline is barely optimistic here), which is the point: leakage from scaling and imputation is usually subtle, while leakage from target encoding and feature selection is not. Use the honest number, whatever its size.</p>
      </div>
    </div>
    <div className="mt-4">
      <DataTable caption={'All 120 rows after the pipeline (first 12 shown; fitted on ' + (fitOn === 'train' ? 'training rows' : 'all rows') + ', ' + spec.name + ')'} head={['row', 'raw area', 'raw rooms', 'raw age', 'raw distance', 'area →', 'rooms →', 'age →', 'distance →']} rows={applied.slice(0, 12).map((r, i) => [String(i + 1), ...Xn[i].map(v => (v === null ? 'missing' : num(v, 2))), ...r.map(v => (Number.isNaN(v) ? '—' : num(v, 3)))])} />
      <p className="edu-caption" style={{ textAlign: 'left' }}>Each row is shown as it enters the pipeline (nulls as “missing”) and as it leaves (imputed and scaled). The scaled columns have mean 0 and standard deviation 1 over the rows the pipeline was fitted on; when the fit is done on the training rows only, the test rows are not forced to have mean 0 themselves — they are transformed with the training parameters.</p>
    </div>
  </LabShell>
}
