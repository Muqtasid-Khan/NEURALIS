import { p, h3, eq, def, note, list, table, example, code, quiz, exercises, refs, lab, chart, details, r, planet } from './helpers'
import {
  trainTestSplit, stratifiedSplit, injectMissing, fitImputer, fitPreprocessor, applyPreprocessor, pipelineCvR2, selectionLeakage,
  targetEncodeLeakage, scalingLeakage, imputationLeakage, syntheticNoiseRegression, syntheticHighCardinality, fitMixed, mixedHouseRows, foldIds, type PipelineSpec,
} from '../../ml/prep'
import { syntheticHouses, olsMulti } from '../../ml/dataprep'
import type { PlanetContent } from '../types'

const f = (x: number, d = 4) => (Number.isFinite(x) ? (Math.abs(x) < 1e-12 ? '0' : x.toFixed(d)) : String(x))
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const sdPop = (v: number[]) => { const m = mean(v); return Math.sqrt(mean(v.map(x => (x - m) ** 2))) }

// ---------------------------------------------------------------- reproducible data
const H = syntheticHouses(120, 5)
const Xh: number[][] = H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i]])
const yh = H.price
const logP = yh.map(Math.log)
const Xn = injectMissing(Xh, 0.08, 3)
const FEATS = ['area', 'rooms', 'age', 'distance']

// Split of the 120 rows: random (seed 7) and stratified by a three-level price band.
const band = logP.map(v => (v < 4.3 ? 'low' : v < 4.75 ? 'mid' : 'high'))
const split = trainTestSplit(120, 0.25, 7)
const strat = stratifiedSplit(band, 0.25, 7)
const tr = split.train, te = split.test
const bandShare = (idx: number[]) => ['low', 'mid', 'high'].map(b => { const k = idx.filter(i => band[i] === b).length; return b + ' ' + k + ' (' + (k / idx.length * 100).toFixed(1) + '%)' }).join(', ')
const nullRows = Xn.flatMap((r, i) => (r.some(v => v === null) ? [i + 1] : []))
const nullsTotal = Xn.reduce((s, r) => s + r.filter(v => v === null).length, 0)
const nullsPerCol = [0, 1, 2, 3].map(j => Xn.filter(r => r[j] === null).length)
const testNullRows = te.filter(i => Xn[i].some(v => v === null)).map(i => i + 1)

// Imputers and pipeline.
const impMean = fitImputer(Xn, 'mean'), impMed = fitImputer(Xn, 'median')
const SPEC: PipelineSpec = { impute: 'mean', scale: 'standard' }
const fitTr = fitPreprocessor(tr.map(i => Xn[i]), SPEC)
const fitAll = fitPreprocessor(Xn, SPEC)
const outTr = applyPreprocessor(tr.map(i => Xn[i]), fitTr)
const outTe = applyPreprocessor(te.map(i => Xn[i]), fitTr)
const outAll = applyPreprocessor(Xn, fitAll)
const colMean = (M: number[][], j: number) => mean(M.map(r => r[j]))
const colSd = (M: number[][], j: number) => sdPop(M.map(r => r[j]))
const obsArea = (idx: number[]) => idx.map(i => Xn[i][0]).filter((v): v is number => v !== null)
const obsTr = obsArea(tr), obsTe = obsArea(te), nObs = obsTr.length + obsTe.length
const teObsMean = mean(obsTe), allCentre = fitAll.scaler!.center[0], trCentre = fitTr.scaler!.center[0]
const completeTeMean = mean(te.map(i => Xh[i][0]))
const mixedRows = mixedHouseRows(Xn, H.neighbourhood)
const mixedFit = fitMixed(tr.map(i => mixedRows[i]), { numImpute: 'mean', scale: 'standard', catImpute: 'mode', unknown: 'zero' }, ['neighbourhood'])
const relCentre = [0, 1, 2, 3].map(j => Math.abs(fitTr.scaler!.center[j] - fitAll.scaler!.center[j]) / Math.abs(fitAll.scaler!.center[j]) * 100)

// Leakage experiments (same fold assignment seed 0 as the laboratory).
const noise = syntheticNoiseRegression()
const hc = syntheticHighCardinality()
const selK = [4, 8, 12, 16, 20].map(k => ({ k, r: selectionLeakage(noise.X, noise.y, k, 5, 0) }))
const teM = [0, 2, 5, 10, 15, 20].map(m => ({ m, r: targetEncodeLeakage(hc.categories, hc.y, m, 5, 0) }))
const sc = scalingLeakage(Xh, logP, 5, 5, 0)
const im = imputationLeakage(Xn, logP, 5, 0)
const pipeLeaky = pipelineCvR2(Xn, logP, SPEC, 5, 0, true)
const pipeProper = pipelineCvR2(Xn, logP, SPEC, 5, 0, false)
const houseTE = targetEncodeLeakage(H.neighbourhood, yh, 10, 5, 0)
const holdoutFit = fitPreprocessor(tr.map(i => Xn[i]), SPEC)
const holdoutTr = applyPreprocessor(tr.map(i => Xn[i]), holdoutFit)
const holdoutTe = applyPreprocessor(te.map(i => Xn[i]), holdoutFit)
const olsPred = (X: number[][], y: number[], Z: number[][]) => { const b = olsMulti(X, y).beta; return Z.map(row => b[0] + row.reduce((s, v, j) => s + v * b[j + 1], 0)) }
const holdoutR2 = (() => {
  const pred = olsPred(holdoutTr, tr.map(i => yh[i]), holdoutTe), y = te.map(i => yh[i]), m = mean(y)
  let sse = 0, sst = 0
  for (let i = 0; i < y.length; i++) { sse += (y[i] - pred[i]) ** 2; sst += (y[i] - m) ** 2 }
  return 1 - sse / sst
})()

const folds5 = foldIds(120, 5, 0)
const teSplit = [0, 1, 2, 3, 4].map(k => {
  const test = hc.categories.map((c, i) => ({ c, i })).filter(x => folds5[x.i] === k), train = hc.categories.filter((_, i) => folds5[i] !== k)
  return { singles: train.filter(c => train.filter(d => d === c).length === 1).length, unseen: test.filter(x => !train.includes(x.c)).length }
})
const avgSingles = mean(teSplit.map(x => x.singles)), avgUnseen = mean(teSplit.map(x => x.unseen))

// ---------------------------------------------------------------- charts
const selChart = chart({
  title: 'Feature-selection leakage: pooled 5-fold CV R² by number of features kept',
  xLabel: 'features kept (top by |correlation with y|)', yLabel: 'pooled out-of-fold R²', xCats: selK.map(s => 'k=' + s.k),
  caption: `Leaky selection ranks all 200 features on all 80 rows once and keeps the top k; proper selection ranks inside each training fold. Pooled R² (leaky / proper): ${selK.map(s => `k=${s.k} ${f(s.r.leakyPooled, 3)} / ${f(s.r.properPooled, 3)}`).join(', ')}. The data have 3 informative features and 197 pure-noise features, so the honest score is at or below zero for most k while the leaky score stays around 0.4.`,
  series: [
    { name: 'leaky', kind: 'line' as const, pts: selK.map((s, i) => [i, s.r.leakyPooled] as [number, number]) },
    { name: 'proper', kind: 'line' as const, pts: selK.map((s, i) => [i, s.r.properPooled] as [number, number]) },
  ],
})
const teChart = chart({
  title: 'Target-encoding leakage: pooled 5-fold CV R² by smoothing m (60 categories, 2 rows each)',
  xLabel: 'smoothing m', yLabel: 'pooled out-of-fold R²', xCats: teM.map(t => 'm=' + t.m),
  caption: `Leaky encoding builds the category means on all 120 rows once; proper encoding rebuilds them inside each training fold. Pooled R² (leaky / proper): ${teM.map(t => `m=${t.m} ${f(t.r.leakyPooled, 3)} / ${f(t.r.properPooled, 3)}`).join(', ')}. The leaky score is almost independent of m because each row's own target sits in its category mean; the proper score is highest at m = 2 (${f(teM[1].r.properPooled, 4)}) and then drifts back toward the unsmoothed value.`,
  series: [
    { name: 'leaky', kind: 'line' as const, pts: teM.map((t, i) => [i, t.r.leakyPooled] as [number, number]) },
    { name: 'proper', kind: 'line' as const, pts: teM.map((t, i) => [i, t.r.properPooled] as [number, number]) },
  ],
})
const paramChart = chart({
  title: 'Pipeline parameters fitted on the 90 training rows versus all 120 rows: area and distance',
  xLabel: 'parameter', yLabel: 'value', xCats: ['area centre', 'area scale', 'distance centre', 'distance scale'],
  caption: `Scaler centre and scale of area (feature 0) and distance (feature 3) when the impute-then-standardise pipeline is fitted on the 90 training rows (${f(fitTr.scaler!.center[0], 3)}, ${f(fitTr.scaler!.scale[0], 3)}; ${f(fitTr.scaler!.center[3], 3)}, ${f(fitTr.scaler!.scale[3], 3)}) or on all 120 rows (${f(fitAll.scaler!.center[0], 3)}, ${f(fitAll.scaler!.scale[0], 3)}; ${f(fitAll.scaler!.center[3], 3)}, ${f(fitAll.scaler!.scale[3], 3)}). The relative shifts are up to ${f(Math.max(...relCentre), 2)}% of the all-data centre.`,
  series: [
    { name: 'fitted on training rows', kind: 'bar' as const, pts: [[0, fitTr.scaler!.center[0]], [1, fitTr.scaler!.scale[0]], [2, fitTr.scaler!.center[3]], [3, fitTr.scaler!.scale[3]]] as [number, number][] },
    { name: 'fitted on all rows', kind: 'bar' as const, pts: [[0, fitAll.scaler!.center[0]], [1, fitAll.scaler!.scale[0]], [2, fitAll.scaler!.center[3]], [3, fitAll.scaler!.scale[3]]] as [number, number][] },
  ],
})

// ---------------------------------------------------------------- tables
const housesTable = table('The reproducible house table (synthetic, 120 rows): first eight rows', ['Row', 'area', 'rooms', 'age', 'distance', 'neighbourhood', 'price'], H.area.slice(0, 8).map((a, i) => [String(i + 1), String(a), String(H.rooms[i]), String(H.age[i]), String(H.distance[i]), String(H.neighbourhood[i]), String(H.price[i])]))
const splitTable = table('Random and stratified 75/25 splits of the 120 rows (seed 7): rows and price-band shares', ['Split', 'Training rows', 'Test rows', 'Training bands', 'Test bands', 'First test rows (1-based)'], [
  ['random shuffle', String(tr.length), String(te.length), bandShare(tr), bandShare(te), te.slice(0, 8).map(i => i + 1).join(', ')],
  ['stratified by price band', String(strat.train.length), String(strat.test.length), bandShare(strat.train), bandShare(strat.test), strat.test.slice(0, 8).map(i => i + 1).join(', ')],
])
const missingTable = table('Missing cells after injectMissing(X, 0.08, seed 3): counts per column and rows affected', ['Feature', 'Missing cells', 'Missing in training rows', 'Missing in test rows'], [0, 1, 2, 3].map(j => [FEATS[j], String(nullsPerCol[j]), String(tr.filter(i => Xn[i][j] === null).length), String(te.filter(i => Xn[i][j] === null).length)]))
const impTable = table('Imputation fill values: mean and median of the 120 rows against the training rows only', ['Feature', 'Mean (all 120)', 'Median (all 120)', 'Mean (training rows)', 'Training centre', 'Training scale', 'All-data centre', 'All-data scale'], [0, 1, 2, 3].map(j => [FEATS[j], f(impMean.fill[j], 4), f(impMed.fill[j], 4), f(fitTr.fill![j], 4), f(fitTr.scaler!.center[j], 4), f(fitTr.scaler!.scale[j], 4), f(fitAll.scaler!.center[j], 4), f(fitAll.scaler!.scale[j], 4)]))
const shiftTable = table('How much the stored scaler parameters shift when the fit includes the test rows', ['Feature', 'Centre train', 'Centre all', 'Relative shift', 'Scale train', 'Scale all', 'Relative shift'], [0, 1, 2, 3].map(j => [FEATS[j], f(fitTr.scaler!.center[j], 4), f(fitAll.scaler!.center[j], 4), f(relCentre[j], 2) + '%', f(fitTr.scaler!.scale[j], 4), f(fitAll.scaler!.scale[j], 4), f(Math.abs(fitTr.scaler!.scale[j] - fitAll.scaler!.scale[j]) / fitAll.scaler!.scale[j] * 100, 2) + '%']))
const rowTable = table('Three rows through the training-only pipeline: raw, after imputation, after standardisation', ['Row', 'stage', 'area', 'rooms', 'age', 'distance'], [2, 9, 13].flatMap(idx => {
  const raw = Xn[idx]
  const afterImp = raw.map((v, j) => (v === null ? fitTr.fill![j] : v))
  const out = applyPreprocessor([raw], fitTr)[0]
  return [
    [String(idx + 1), 'raw', ...raw.map(v => (v === null ? 'missing' : String(v)))],
    [String(idx + 1), 'imputed', ...afterImp.map(v => f(v, 4))],
    [String(idx + 1), 'standardised', ...out.map(v => f(v, 4))],
  ]
}))
const distTable = table('Distribution of the training and test rows after the pipeline fitted on the training rows', ['Rows', 'area mean', 'rooms mean', 'age mean', 'distance mean', 'area sd', 'rooms sd', 'age sd', 'distance sd'], [
  ['training (90)', ...[0, 1, 2, 3].map(j => f(colMean(outTr, j), 4)), ...[0, 1, 2, 3].map(j => f(colSd(outTr, j), 4))],
  ['test (30)', ...[0, 1, 2, 3].map(j => f(colMean(outTe, j), 4)), ...[0, 1, 2, 3].map(j => f(colSd(outTe, j), 4))],
])
const selTable = table('Feature-selection leakage on 80 rows and 200 features (3 informative, 197 noise): pooled and per-fold R²', ['k kept', 'Leaky pooled', 'Proper pooled', 'Leaky folds', 'Proper folds'], selK.map(s => [String(s.k), f(s.r.leakyPooled, 4), f(s.r.properPooled, 4), s.r.leaky.map(v => f(v, 3)).join(' '), s.r.proper.map(v => f(v, 3)).join(' ')]))
const teTable = table('Target-encoding leakage on 120 rows and 60 categories (two rows each): pooled R² by smoothing m', ['m', 'Leaky pooled', 'Proper pooled', 'Leaky folds', 'Proper folds'], teM.map(t => [String(t.m), f(t.r.leakyPooled, 4), f(t.r.properPooled, 4), t.r.leaky.map(v => f(v, 3)).join(' '), t.r.proper.map(v => f(v, 3)).join(' ')]))
const scTable = table('Scaling and imputation leakage on the house table with the log-price target (5-fold CV, seed 0)', ['Experiment', 'Leaky pooled R²', 'Proper pooled R²', 'Gap', 'Leaky folds', 'Proper folds'], [
  ['standard scaler on all rows + 5-NN regression', f(sc.leakyPooled, 4), f(sc.properPooled, 4), f(sc.leakyPooled - sc.properPooled, 4), sc.leaky.map(v => f(v, 3)).join(' '), sc.proper.map(v => f(v, 3)).join(' ')],
  ['mean imputer on all rows + OLS', f(im.leakyPooled, 4), f(im.properPooled, 4), f(im.leakyPooled - im.properPooled, 4), im.leaky.map(v => f(v, 3)).join(' '), im.proper.map(v => f(v, 3)).join(' ')],
  ['pipeline (mean impute, standardise) + OLS', f(pipeLeaky.pooled, 4), f(pipeProper.pooled, 4), f(pipeLeaky.pooled - pipeProper.pooled, 4), pipeLeaky.scores.map(v => f(v, 3)).join(' '), pipeProper.scores.map(v => f(v, 3)).join(' ')],
])

const chapters = [
  { id: 'fundamentals', title: 'Splitting, Fitting and Applying: What a Preprocessing Pipeline Is', kind: 'fundamentals' as const, blocks: [
    p(r`A preprocessing pipeline is a fixed sequence of transformations that turns raw rows into the feature matrix a model consumes: imputing missing values, scaling columns, encoding categories. Its defining property is that every step has two phases. A fit phase estimates parameters from data — a column mean, a median, a centre, a scale — and an apply phase uses exactly those stored parameters to transform any rows, old or new. The parameters are part of the fitted model. A pipeline that is fitted on the right rows and applied unchanged is reproducible; one whose parameters are recomputed on each new batch is not.`),
    def('Preprocessing pipeline', r`An ordered sequence of fit-then-apply transformations, such as impute then scale, whose fitted parameters are estimated on training rows only and reused unchanged for validation, test and future rows.`),
    p(r`The order of operations matters. Imputation must come before scaling when the scaler cannot accept missing values, because the scaler's mean and standard deviation are computed on the imputed column. The laboratory's pipeline is mean imputation followed by standard scaling; the guide uses the same two steps on a reproducible synthetic table of 120 houses with four numeric features — area, rooms, age and distance to the centre — and a price target. In the laboratory, and for the leakage experiments and the cross-validated pipeline in this guide, the target is the log of the price; the scaling and imputation examples use the raw price.`),
    table('The reproducible house table (synthetic, 120 rows): first eight rows', ['Row', 'area', 'rooms', 'age', 'distance', 'neighbourhood', 'price'], H.area.slice(0, 8).map((a, i) => [String(i + 1), String(a), String(H.rooms[i]), String(H.age[i]), String(H.distance[i]), String(H.neighbourhood[i]), String(H.price[i])])),
    note('info', 'Synthetic data in this planet', r`The house table is generated by syntheticHouses(120, 5) from a fixed seed: area in square metres, rooms as a count, age in years, distance to the centre in kilometres, one of five neighbourhoods and a price in currency units. It is synthetic and reproducible; it is not a sample of real listings. Every table, chart and score in this guide is computed from it or from the two other seeded tables — 80 rows with 200 features for selection leakage and 120 rows with 60 categories for target encoding.`),
    p(r`The guide follows the pipeline through its life. Chapter two describes the train/test split, why it is random or stratified, and what can go wrong when it is neither. Chapter three derives the imputer, the scaler and the pipeline formulas, and shows the difference between fitting on the training rows and fitting on all rows. Chapter four analyses leakage in its four classic forms — feature selection, target encoding, scaling and imputation — and shows how large each effect is on the seeded tables. Chapter five gives the practical rules and pitfalls.`),
    example('Why fitting on all rows is wrong, in one number',
      'A scaler is fitted on all 120 houses. Its centre for area is the mean of all 120 values. What information from the 30 test rows does that centre contain, and how would you see it without looking at the test labels?',
      [`${obsTr.length} of the ${tr.length} training rows have an observed area, with mean ${f(trCentre, 4)}`, `${obsTe.length} of the ${te.length} test rows have an observed area, with mean ${f(teObsMean, 4)}`, `all-data centre (mean of the ${nObs} observed areas): ${f(allCentre, 4)}`],
      String.raw`c_{\text{all}} = \frac{n^{\text{obs}}_{\text{tr}}\,\bar x_{\text{tr}} + n^{\text{obs}}_{\text{te}}\,\bar x_{\text{te}}}{n^{\text{obs}}_{\text{tr}} + n^{\text{obs}}_{\text{te}}} = \frac{${obsTr.length}(${f(trCentre, 4)}) + ${obsTe.length}(${f(teObsMean, 4)})}{${nObs}}`,
      [`Training centre: ${f(trCentre, 4)}. All-data centre: ${f(allCentre, 4)}.`, `Check: (${obsTr.length} × ${f(trCentre, 4)} + ${obsTe.length} × ${f(teObsMean, 4)}) / ${nObs} = ${f((obsTr.length * trCentre + obsTe.length * teObsMean) / nObs, 4)}.`, `The two centres differ by ${f(allCentre - trCentre, 4)}, a relative shift of ${f(relCentre[0], 2)}%.`, `Before cells were removed, the ${te.length} test rows had mean area ${f(completeTeMean, 4)}. The pipeline never sees that number, so it does not enter the calculation.`],
      `The all-data centre is a weighted average of the training mean and the test mean; the test rows supplied ${obsTe.length} of its ${nObs} values, about a quarter. No test label was used, yet every training row's scaled area depends on the test rows.`,
      r`Leakage is any information from the held-out rows influencing the fitted transformation. It does not require the target. The size of the shift is small for a mean on this table — a few percent — which is why scaling leakage is easy to miss; chapter four shows that the same mistake with target encoding produces a much larger optimism.`),
    p(r`The next chapter makes the split explicit and shows how random and stratified splits differ on the same 120 rows.`),
  ] },
  { id: 'concepts', title: 'Train/Test Splits, Stratification and the Order of Steps', kind: 'concepts' as const, blocks: [
    p(r`A train/test split divides the rows into a training set used to fit every parameter and a test set held back until the very end. The test rows must behave like future data: they must not influence any fitted quantity, including imputation means, scaler centres, feature selections, encodings and hyperparameters. The split is therefore the first step of the pipeline, before anything is fitted.`),
    eq('Train/test split', r`\{1, \dots, n\} = \mathcal T_{\text{train}} \sqcup \mathcal T_{\text{test}},\qquad |\mathcal T_{\text{test}}| = \mathrm{round}(f\,n),\qquad \mathcal T_{\text{train}} \cap \mathcal T_{\text{test}} = \emptyset`),
    p(r`The random split shuffles the row indices with a seeded generator and takes the first $\mathrm{round}(f n)$ as the test set. With $n = 120$ and $f = 0.25$ the test set has 30 rows and the training set 90. The seed makes the split reproducible: the same seed gives the same rows every time. On the house table with seed 7 the first test rows are 2, 4, 5, 16, 19, 20, 23 and 27 (1-based).`),
    table('Random and stratified 75/25 splits of the 120 rows (seed 7): rows and price-band shares', ['Split', 'Training rows', 'Test rows', 'Training bands', 'Test bands', 'First test rows (1-based)'], [
      ['random shuffle', String(tr.length), String(te.length), bandShare(tr), bandShare(te), te.slice(0, 8).map(i => i + 1).join(', ')],
      ['stratified by price band', String(strat.train.length), String(strat.test.length), bandShare(strat.train), bandShare(strat.test), strat.test.slice(0, 8).map(i => i + 1).join(', ')],
    ]),
    p(r`The price of the houses spans a wide range, and for the laboratory the target is the log of the price, which is split into three bands: low (log price below 4.3, 60 rows), mid (4.3 to 4.75, 30 rows) and high (above 4.75, 30 rows). The random split gives the training set 45 low, 25 mid and 20 high rows (50.0%, 27.8%, 22.2%) and the test set 15 low, 5 mid and 10 high rows (50.0%, 16.7%, 33.3%). The test set has a third of its rows in the high band against a fifth in training: by chance, the test rows are richer than the training rows. The stratified split draws about 25% of each band into the test set, giving 15 low, 8 mid and 8 high test rows (48.4%, 25.8%, 25.8%) against 45, 22 and 22 in training (50.6%, 24.7%, 24.7%).`),
    eq('Stratified split', r`n_{c,\text{test}} = \mathrm{round}(f\,n_c)\ \text{(at least 1 when } n_c \ge 2\text{)},\qquad \frac{n_{c,\text{test}}}{n_{\text{test}}} \approx \frac{n_c}{n}\quad \text{for every class } c`),
    p(r`Stratification matters most when a class is rare. If a class has ten rows and the test fraction is 0.25, a random split can give it zero or four test rows; the stratified split gives it two or three. The rule in the shared function is to take at least one test row from any class with two or more rows and to leave at least one training row, so no class disappears from either side.`),
    p(r`The order of steps inside the pipeline is part of its definition. Imputation must precede scaling when the scaler rejects nulls; encoding of categorical columns is fitted on the training rows and applied to the test rows with a fixed vocabulary; feature selection is done inside each training fold, never before the split. The fitted object stores the fill values, the centre and the scale, and applyPreprocessor uses exactly those numbers for every row it is given.`),
    code('typescript', `import { trainTestSplit, injectMissing, fitPreprocessor, applyPreprocessor } from './ml/prep'
import { syntheticHouses } from './ml/dataprep'

const H = syntheticHouses(120, 5)
const X = H.area.map((a, i) => [a, H.rooms[i], H.age[i], H.distance[i]])
const Xm = injectMissing(X, 0.08, 3)                     // 31 cells set to null, deterministically
const { train, test } = trainTestSplit(120, 0.25, 7)      // 90 training rows, 30 test rows

// Fit on the training rows only, then apply the stored parameters to both sets.
const fitted = fitPreprocessor(train.map(i => Xm[i]), { impute: 'mean', scale: 'standard' })
const Xtr = applyPreprocessor(train.map(i => Xm[i]), fitted)
const Xte = applyPreprocessor(test.map(i => Xm[i]), fitted)

// fitted.fill     -> column means of the training rows
// fitted.scaler   -> centre and scale computed on the imputed training rows
console.log(fitted.fill, fitted.scaler?.center, fitted.scaler?.scale)`, 'Fitting a pipeline on the training rows and applying it to the test rows.'),
    example('Counting the rows of a stratified split',
      'A three-class target has 30 rows of each class. Split it 70/30 with stratification and state how many test rows each class receives.',
      ['class counts: a 30, b 30, c 30; test fraction 0.3; seed 5'],
      r`n_{c,\text{test}} = \mathrm{round}(0.3 \times 30) = 9,\qquad n_{c,\text{train}} = 30 - 9 = 21`,
      [r`Each class contributes round(0.3 × 30) = 9 rows to the test set.`, r`Training: 21 rows per class, 63 in total. Test: 9 rows per class, 27 in total.`, r`Shares: each class is 1/3 of the training set and 1/3 of the test set.`],
      r`Every class keeps the same share on both sides: 9 of 27 test rows and 21 of 63 training rows per class.`,
      r`The stratified function applies the rounding class by class and shuffles within each class using the seeded generator; the counts above are exact because 0.3 × 30 is an integer. When the product is not an integer the counts can differ by one between classes, but the shares stay within one row of the overall fraction.`),
  ] },
  { id: 'math', title: 'The Pipeline Formulas: Imputation, Scaling and the Shift from Fitting on All Rows', kind: 'math' as const, blocks: [
    p(r`Mean imputation replaces every null in column $j$ by the mean of the observed values in that column: the fill value is computed on the rows the imputer is fitted on and stored. Median imputation uses the median instead. The imputer is a fit-then-apply transformation like any other: fitImputer returns the fill vector, and applyImputer substitutes it wherever a cell is null.`),
    eq('Mean imputation', r`\mu_j = \frac{1}{|O_j|}\sum_{i \in O_j} x_{ij},\qquad \tilde x_{ij} = \begin{cases} x_{ij} & x_{ij} \text{ observed} \\ \mu_j & x_{ij} \text{ null} \end{cases}`),
    p(r`The reproducible table has 31 null cells out of 480 (8% of the 120 × 4 matrix): ${nullsPerCol[0]} in area, ${nullsPerCol[1]} in rooms, ${nullsPerCol[2]} in age and ${nullsPerCol[3]} in distance. They lie in ${nullRows.length} rows — ${nullRows.slice(0, 12).join(', ')} and ${nullRows.length - 12} others — and ${testNullRows.length} of those rows are in the test set (${testNullRows.join(', ')}). The all-data mean fills are ${impMean.fill.map(v => f(v, 4)).join(', ')}; the training-row means are ${fitTr.fill!.map(v => f(v, 4)).join(', ')}. The median fill for area is ${f(impMed.fill[0], 4)} against a mean of ${f(impMean.fill[0], 4)}: for area the median sits above the mean.`),
    table('Missing cells after injectMissing(X, 0.08, seed 3): counts per column and rows affected', ['Feature', 'Missing cells', 'Missing in training rows', 'Missing in test rows'], [0, 1, 2, 3].map(j => [FEATS[j], String(nullsPerCol[j]), String(tr.filter(i => Xn[i][j] === null).length), String(te.filter(i => Xn[i][j] === null).length)])),
    table('Imputation fill values: mean and median of the 120 rows against the training rows only', ['Feature', 'Mean (all 120)', 'Median (all 120)', 'Mean (training rows)', 'Training centre', 'Training scale', 'All-data centre', 'All-data scale'], [0, 1, 2, 3].map(j => [FEATS[j], f(impMean.fill[j], 4), f(impMed.fill[j], 4), f(fitTr.fill![j], 4), f(fitTr.scaler!.center[j], 4), f(fitTr.scaler!.scale[j], 4), f(fitAll.scaler!.center[j], 4), f(fitAll.scaler!.scale[j], 4)])),
    p(r`Standard scaling is applied to the imputed matrix. For each column the centre is the mean and the scale is the sample standard deviation (divisor n − 1) of the dense column the scaler is fitted on; the transformed value is the centred value divided by the scale. The pipeline therefore has two fitted objects: the fill vector of the imputer and the centre-and-scale pair of the scaler.`),
    eq('Pipeline: impute then standardise', r`\tilde x_{ij} = \begin{cases} x_{ij} & x_{ij} \text{ observed} \\ \mu_j & x_{ij} \text{ null} \end{cases},\qquad z_{ij} = \frac{\tilde x_{ij} - c_j}{s_j},\qquad c_j = \frac{1}{n}\sum_i \tilde x_{ij},\quad s_j = \sqrt{\frac{1}{n-1}\sum_i (\tilde x_{ij} - c_j)^2}`),
    p(r`Fitted on the 90 training rows, the pipeline stores centres ${fitTr.scaler!.center.map(v => f(v, 3)).join(', ')} and scales ${fitTr.scaler!.scale.map(v => f(v, 3)).join(', ')} for area, rooms, age and distance. Fitted on all 120 rows it stores centres ${fitAll.scaler!.center.map(v => f(v, 3)).join(', ')} and scales ${fitAll.scaler!.scale.map(v => f(v, 3)).join(', ')}. The centres differ by up to ${f(Math.max(...relCentre), 2)}% and the scales by up to ${f(Math.max(...[0, 1, 2, 3].map(j => Math.abs(fitTr.scaler!.scale[j] - fitAll.scaler!.scale[j]) / fitAll.scaler!.scale[j] * 100)), 2)}%.`),
    paramChart,
    shiftTable,
    p(r`Three rows show the two stages. Row 3 has a missing area: the raw value is null, the imputed value is the stored training mean ${f(fitTr.fill![0], 4)}, and the standardised value is zero because the fill equals the centre (to four decimals it prints as 0). Row 10 has a missing distance: the imputed value is the stored mean ${f(fitTr.fill![3], 4)} and the standardised value is again zero. Row 14 has a missing area and an age of zero, so after standardisation its age is well below the mean. Every null becomes the fill value before the scaler sees it; the transformed cell is zero only when the fill equals the centre, which happens for mean imputation followed by standard scaling on the same rows.`),
    rowTable,
    p(r`When the pipeline is fitted on the training rows only, the training rows after transformation have mean zero and sample standard deviation one in every column. The test rows do not: they are transformed with the training parameters, so their means are not zero and their standard deviations are not one. That is the correct behaviour. A test mean of zero would mean the scaler had been refitted on the test rows, which is leakage.`),
    eq('Training rows have mean 0 and sample sd 1; test rows do not', r`\frac{1}{n_{\text{tr}}}\sum_{i \in \mathcal T_{\text{train}}} z_{ij} = 0,\quad \mathrm{sd}_{\text{tr}}(z_{\cdot j}) = 1,\qquad \frac{1}{n_{\text{te}}}\sum_{i \in \mathcal T_{\text{test}}} z_{ij} \neq 0\ \text{in general}`),
    distTable,
    p(r`The training rows have means of 0 and sample standard deviation 1. The table reports the population standard deviation (divisor n), which is $\sqrt{89/90}$, or ${f(colSd(outTr, 0), 4)}, in every column. The test rows show means between ${f(Math.min(...[0, 1, 2, 3].map(j => colMean(outTe, j))), 4)} and ${f(Math.max(...[0, 1, 2, 3].map(j => colMean(outTe, j))), 4)} and standard deviations from ${f(Math.min(...[0, 1, 2, 3].map(j => colSd(outTe, j))), 4)} to ${f(Math.max(...[0, 1, 2, 3].map(j => colSd(outTe, j))), 4)}. The random split put more large houses in the test set, so the test rows sit above the training centre on area and rooms, and the test rows are more dispersed on area and age than the training rows.`),
    p(r`In the hold-out sense — fit on the training rows, apply to the test rows, then score the test rows — the pipeline fitted on the 90 training rows gives a test-set R² of ${f(holdoutR2, 4)} on the raw price. The training rows' predictions are not an estimate of this: the model has seen them.`),
    example('Hand-computing one imputed and scaled cell',
      'Row 3 of the house table has a missing area, two rooms, an age of 31.2 and a distance of 0.5. Using the pipeline fitted on the 90 training rows, compute its standardised rooms, age and distance values.',
      [`training centres: area ${f(fitTr.scaler!.center[0], 4)}, rooms ${f(fitTr.scaler!.center[1], 4)}, age ${f(fitTr.scaler!.center[2], 4)}, distance ${f(fitTr.scaler!.center[3], 4)}`, `training scales: ${fitTr.scaler!.scale.map(v => f(v, 4)).join(', ')}`],
      r`z_{ij} = \frac{\tilde x_{ij} - c_j}{s_j}`,
      [r`Rooms: (2 − ${f(fitTr.scaler!.center[1], 4)}) / ${f(fitTr.scaler!.scale[1], 4)} = ${f((2 - fitTr.scaler!.center[1]) / fitTr.scaler!.scale[1], 4)}.`, r`Age: (31.2 − ${f(fitTr.scaler!.center[2], 4)}) / ${f(fitTr.scaler!.scale[2], 4)} = ${f((31.2 - fitTr.scaler!.center[2]) / fitTr.scaler!.scale[2], 4)}.`, r`Distance: (0.5 − ${f(fitTr.scaler!.center[3], 4)}) / ${f(fitTr.scaler!.scale[3], 4)} = ${f((0.5 - fitTr.scaler!.center[3]) / fitTr.scaler!.scale[3], 4)}.`, r`Area: the null is replaced by the fill ${f(fitTr.fill![0], 4)}, giving (${f(fitTr.fill![0], 4)} − ${f(fitTr.scaler!.center[0], 4)}) / ${f(fitTr.scaler!.scale[0], 4)} = 0.`],
      r`Standardised row 3: area 0, rooms ${f((2 - fitTr.scaler!.center[1]) / fitTr.scaler!.scale[1], 4)}, age ${f((31.2 - fitTr.scaler!.center[2]) / fitTr.scaler!.scale[2], 4)}, distance ${f((0.5 - fitTr.scaler!.center[3]) / fitTr.scaler!.scale[3], 4)}.`,
      r`The house is old (age is more than one standard deviation above the training mean) and very close to the centre (distance is almost two standard deviations below it). Its missing area is set to the average house rather than guessed from the other three features; a model-based imputer would predict a larger area for a house with two rooms and an age of 31 years, but it too would have to be fitted on the training rows only.`),
  ] },
  { id: 'advanced', title: 'Leakage: How Fitting Before the Split Inflates the Score', kind: 'advanced' as const, blocks: [
    p(r`Leakage is the use of information from the held-out rows when fitting a transformation or a model, so that the held-out score is no longer an estimate of performance on new data. It has a precise form: a transformation $\phi$ is fitted on all rows — training and held-out together — before the folds are formed, and the cross-validation then evaluates a model that has already seen the held-out rows through $\phi$. The proper procedure fits $\phi$ on the training rows of each fold and applies it unchanged to the held-out fold.`),
    eq('Pooled out-of-fold R²', r`R^2_{\text{pooled}} = 1 - \frac{\sum_{i=1}^{n} (y_i - \hat y_i)^2}{\sum_{i=1}^{n} (y_i - \bar y)^2},\qquad \hat y_i = f_{\hat\phi_k}^{(-k)}(x_i)\ \text{ for } i \in \text{fold } k`),
    eq('Leaky versus proper cross-validation', r`\text{leaky: } \hat\phi = \mathrm{fit}(X),\quad \hat y_i = f_{\hat\phi}^{(-k)}(x_i)\ \text{ for } i \in \text{fold } k;\qquad \text{proper: } \hat\phi_k = \mathrm{fit}(X^{(-k)}),\quad \hat y_i = f_{\hat\phi_k}^{(-k)}(x_i)`),
    p(r`The four classic forms differ in which transformation leaks. Feature selection by correlation with the target on all rows leaks the target into the choice of features. Target encoding on all rows leaks each row's own target into its encoded value. Scaling on all rows leaks the held-out rows' feature distribution into the centre and scale. Mean imputation on all rows leaks the held-out rows' feature values into the fill. The first two are large because the target is involved; the last two are small on a clean table because a mean over all rows is close to a mean over the training rows.`),
    h3('Feature-selection leakage'),
    p(r`The seeded table has 80 rows, 200 features, of which 3 are informative and 197 are pure noise, and a target with noise standard deviation 2. The leaky pipeline ranks all 200 features by the absolute correlation with the target on all 80 rows once and keeps the top $k$. Because there are 197 noise features, the top of the ranking is dominated by noise features that happen to correlate with the target across all 80 rows — including the 16 rows that will be held out. The proper pipeline ranks inside each training fold of 64 rows and evaluates on the 16 held-out rows.`),
    selChart,
    selTable,
    p(r`With $k = 4$ the leaky pooled R² is ${f(selK[0].r.leakyPooled, 4)} against ${f(selK[0].r.properPooled, 4)} proper. With $k = 8$ the gap widens to ${f(selK[1].r.leakyPooled - selK[1].r.properPooled, 4)} (${f(selK[1].r.leakyPooled, 4)} against ${f(selK[1].r.properPooled, 4)}), with $k = 12$ to ${f(selK[2].r.leakyPooled - selK[2].r.properPooled, 4)} and with $k = 16$ to ${f(selK[3].r.leakyPooled - selK[3].r.properPooled, 4)}. The proper pooled score is at or below zero for most values of $k$ — the noise features carry no out-of-sample information, so the model does worse than predicting the mean — while the leaky score stays around 0.4. The leaky estimate is not a little optimistic; it is an estimate of a different quantity.`),
    h3('Target-encoding leakage'),
    p(r`The high-cardinality table has 120 rows and 60 categories with exactly two rows each; each category has a group effect drawn from a normal distribution with standard deviation 2 and each row adds noise with standard deviation 1. Target encoding replaces each category by its smoothed mean: the category's mean target shrunk toward the overall prior with weight $m$. The leaky pipeline computes those means on all 120 rows once; the proper pipeline recomputes them inside each training fold of 96 rows, where on average ${f(avgSingles, 1)} training rows are the only member of their category, and ${f(avgUnseen, 1)} of the 24 held-out rows belong to a category that is unseen in training and falls back to the prior.`),
    eq('Smoothed target encoding', r`\mathrm{te}(c) = \frac{\sum_{i:\,x_i = c} y_i + m\,\bar y}{n_c + m},\qquad \bar y = \frac{1}{n}\sum_{i=1}^n y_i`),
    teChart,
    teTable,
    p(r`For every $m$ from 0 to 20 the leaky pooled R² is ${f(teM[0].r.leakyPooled, 4)}: the leaky score barely depends on the smoothing, because the encoded value of a row contains its own target and the regression simply reads it back. The proper score is far lower — ${f(teM[0].r.properPooled, 4)} at $m = 0$ — and among the values shown it is highest at $m = 2$ (${f(teM[1].r.properPooled, 4)}): a small amount of smoothing helps because it pulls a one-row category mean toward the prior, and more smoothing then drifts back toward the prior-only prediction. The gap of ${f(teM[0].r.leakyPooled - teM[0].r.properPooled, 4)} at $m = 0$ is the largest in this guide.`),
    h3('Scaling and imputation leakage'),
    p(r`The house table with the log-price target shows the small forms. The standard scaler is fitted on all 120 rows once and a 5-nearest-neighbour regression is cross-validated; the proper pipeline refits the scaler in each training fold. The leaky pooled R² is ${f(sc.leakyPooled, 4)} against ${f(sc.properPooled, 4)} proper, a gap of ${f(sc.leakyPooled - sc.properPooled, 4)} that is actually negative: on this table the all-data scaler happens to be slightly worse out of sample than the per-fold scaler, because the test rows are only a quarter of the data and barely move a mean. Mean imputation on the same table, followed by OLS, gives ${f(im.leakyPooled, 4)} leaky against ${f(im.properPooled, 4)} proper, a gap of ${f(im.leakyPooled - im.properPooled, 4)}.`),
    scTable,
    p(r`The full pipeline — mean imputation, standard scaling, OLS on the log price — refitted inside each fold gives ${f(pipeProper.pooled, 4)} pooled against ${f(pipeLeaky.pooled, 4)} for the pipeline fitted once on all rows: a gap of ${f(pipeLeaky.pooled - pipeProper.pooled, 4)}. The per-fold scores are ${pipeProper.scores.map(v => f(v, 3)).join(', ')} for the proper pipeline and ${pipeLeaky.scores.map(v => f(v, 3)).join(', ')} for the leaky one. The two pipelines differ only in where the fill values and the centre and scale came from.`),
    p(r`The size of the leakage depends on the transformation and the data, not on the intention. A transformation that uses the target, or that selects among many candidates using the target, leaks strongly. A transformation that computes an unsupervised summary — a mean, a standard deviation — leaks weakly when the held-out set is a modest fraction of the data, and the sign of the effect can be negative. The rule is the same in both cases: fit on the training rows only, and the estimate is an estimate of what new data will do.`),
    note('warn', 'The leakage checklist', r`Every transformation that has a fit phase must be fitted after the split and inside each cross-validation fold: imputers, scalers, encoders, feature selectors, resamplers, dimensionality reducers, hyperparameter choices. If a pipeline is fitted once on all rows and then cross-validated, the score is optimistic or meaningless. The test set must not be touched until the final evaluation.`),
    details('Why the gap can be negative', [
      p(r`The leaky and proper scores differ only in which rows the transformation was fitted on. If the held-out rows are a quarter of the data, the all-data mean is a weighted average of the training mean and the held-out mean, and the held-out rows are transformed using a centre that partly reflects themselves. Whether that helps or hurts on a particular fold is a matter of chance: on the house table the all-data scaler is slightly worse for kNN (${f(sc.leakyPooled, 4)} against ${f(sc.properPooled, 4)}), while the all-data mean imputer is slightly better for OLS (${f(im.leakyPooled, 4)} against ${f(im.properPooled, 4)}). The proper procedure is not chosen because it always gives a lower number; it is chosen because it is the only one whose number estimates performance on new data.`),
    ]),
  ] },
  { id: 'applications', title: 'Building a Leakage-Free Pipeline in Practice', kind: 'applications' as const, blocks: [
    p(r`The practical recipe is short: split first, fit inside each training fold, apply unchanged to the held-out rows, and only then touch the test set. In code, this means the pipeline object is created inside the cross-validation loop rather than before it, and the fitted object is reused for every row that is scored. The laboratory's pipeline panel implements exactly this: fitPreprocessor is called on the 90 training rows and applyPreprocessor transforms the 30 test rows with the stored parameters.`),
    list([
      'Split the rows before any transformation; use a seeded random split, or a stratified split when a class or band is rare.',
      'Fit the imputer on the training rows only and store the fill vector; apply it to training and test rows.',
      'Fit the scaler on the imputed training rows only and store the centre and scale; apply them to both sets.',
      'Fit encoders on the training rows only and apply them with the training vocabulary; unseen categories fall back to a reserved bucket or the prior.',
      'Inside cross-validation, repeat all of the above on each training fold; never fit a transformation on all rows before forming the folds.',
      'Reserve the test set for one final evaluation; use a separate validation split or nested cross-validation for tuning.',
    ], true),
    code('typescript', `import { fitPreprocessor, applyPreprocessor, pipelineCvR2 } from './ml/prep'

const spec = { impute: 'mean' as const, scale: 'standard' as const }

// Honest: the pipeline is refitted inside every fold.
const honest = pipelineCvR2(Xm, logPrice, spec, 5, 0, false)
// Leaky: the pipeline is fitted once on all rows before the folds.
const leaky = pipelineCvR2(Xm, logPrice, spec, 5, 0, true)

console.log('honest pooled R2', honest.pooled.toFixed(4))   // 0.8914
console.log('leaky pooled R2 ', leaky.pooled.toFixed(4))    // 0.8928

// Final evaluation: fit on the training rows, apply to the test rows once.
const fitted = fitPreprocessor(train.map(i => Xm[i]), spec)
const Xtr = applyPreprocessor(train.map(i => Xm[i]), fitted)
const Xte = applyPreprocessor(test.map(i => Xm[i]), fitted)`, 'Honest versus leaky cross-validation and the final hold-out transformation.'),
    h3('Mixing numerical and categorical columns'),
    p(r`Real tables hold both kinds of column, and each needs its own steps. Numbers are imputed and then scaled. Categories are imputed (with the training mode or a constant) and then one-hot encoded. Every fill value, centre, scale and vocabulary comes from the training rows. The neighbourhood is removed from every 17th row of the house table so there is a categorical gap to fill.`),
    table('Parameters learned from the training rows by the mixed pipeline', ['Quantity', 'Value'], [['Training vocabulary', mixedFit.encoders[0].categories.join(', ')], ['Fill for a missing neighbourhood (mode)', mixedFit.catFill[0]], ['Indicator columns', mixedFit.encoders[0].columns.join(', ')]]),
    code('typescript', `const fitted = fitMixed(train.map(i => rows[i]), { numImpute: 'mean', scale: 'standard', catImpute: 'mode', unknown: 'zero' }, ['neighbourhood'])
const Xte = applyMixed(test.map(i => rows[i]), fitted)   // fitted is reused, never refitted`, 'Fit on training rows, apply to test rows.'),
    p(r`A neighbourhood that first appears at test time is not added to the vocabulary. With the zero policy all its indicators are 0; with the error policy the pipeline stops and names the value. The laboratory lets you type such a value and see both.`),
    p(r`The order of checks in a project is: build the pipeline as a single object; confirm that it can be cloned and refitted; confirm that the cross-validation loop refits the clone on each training fold; confirm that the test set is transformed only with the object fitted on the training set. A pipeline that cannot be refitted is the usual source of leakage, because the convenient way to use it is to fit once and reuse — including on the rows that were supposed to be held out.`),
    example('Choosing the smoothing of a target encoder without leakage',
      'A target encoder on 60 categories with two rows each is tuned by 5-fold cross-validation over smoothing values m. Explain how to choose m without leakage and why the leaky scores cannot be used for the choice.',
      [`pooled R² (leaky / proper): m=0 ${f(teM[0].r.leakyPooled, 4)} / ${f(teM[0].r.properPooled, 4)}, m=2 ${f(teM[1].r.leakyPooled, 4)} / ${f(teM[1].r.properPooled, 4)}, m=5 ${f(teM[2].r.leakyPooled, 4)} / ${f(teM[2].r.properPooled, 4)}, m=10 ${f(teM[3].r.leakyPooled, 4)} / ${f(teM[3].r.properPooled, 4)}`],
      r`m^* = \arg\max_{m} \mathrm{CV}_{\text{proper}}(m)`,
      [r`Leaky scores are ${f(teM[0].r.leakyPooled, 4)}, ${f(teM[1].r.leakyPooled, 4)}, ${f(teM[2].r.leakyPooled, 4)} and ${f(teM[3].r.leakyPooled, 4)} for m = 0, 2, 5 and 10: they barely differ, so the leaky comparison cannot distinguish the smoothing values.`, r`Proper scores are ${f(teM[0].r.properPooled, 4)}, ${f(teM[1].r.properPooled, 4)}, ${f(teM[2].r.properPooled, 4)} and ${f(teM[3].r.properPooled, 4)}: they favour small smoothing, with the largest value at m = 2.`, r`The encoder must be rebuilt inside each training fold, and the same m chosen by the proper cross-validation is then used in the final model fitted on the training set.`],
      r`The proper cross-validation selects m = 2 (${f(teM[1].r.properPooled, 4)}) among the values shown. The leaky scores cannot be used for the choice because they reflect the row's own target rather than generalisation.`,
      r`Tuning a hyperparameter on the same cross-validation that produced the leaky scores compounds the problem: the choice itself becomes part of the information from the held-out rows. Tuning must happen on proper scores, inside the training data.`),
  ] },
  { id: 'lab', title: 'Preprocessing Pipeline and Leakage Laboratory', kind: 'lab' as const, blocks: [
    lab(),
    p(r`The laboratory uses the same 120-row house table with 31 cells (8%) set to missing by seed 3 and the log of the price as the target. The first panel splits the rows into training and test sets — random or stratified by price band, with a test fraction you choose — and fits an impute-then-scale pipeline either on the training rows only or, for comparison, on all 120 rows. It shows the fitted fill values, centres and scales, the relative shift between the two fits, and any row through the pipeline stage by stage. The second panel reproduces the four leakage experiments — feature selection, target encoding, scaling and imputation — as per-fold and pooled out-of-fold R², and shows the full pipeline cross-validation refitted per fold against fitted once on all rows.`),
    list([
      'Keep the random split at 25%: the test set has 15 low, 5 mid and 10 high rows while training has 45, 25 and 20. Switch to stratified and watch the test bands become 15, 8 and 8.',
      'Inspect row 3: its area is missing, becomes the stored fill value, and its standardised area prints as 0 because the fill equals the centre. Rows 23, 52, 53, 66, 80, 103 and 113 have missing cells in the test set.',
      'Toggle “Fit on training rows only” to “Fit on all rows (leaky)”: the area centre moves from 110.834 to 111.777, a shift of 0.84%.',
      'In the leakage panel choose feature selection and move k from 4 to 16: the leaky pooled R² stays around 0.4 while the proper value falls from 0.098 to −0.101.',
      'Choose target encoding: the leaky pooled R² is 0.8826 for every smoothing, the proper value is 0.5370 at m = 0 and among the slider values it is highest at m = 2 (0.5664).',
      'Choose scaling and then imputation: the gaps are −0.0031 and +0.0014 — small and of either sign. The full pipeline refitted per fold gives 0.8914 against 0.8928 leaky.',
    ]),
  ] },
  { id: 'practice', title: 'Practice', kind: 'practice' as const, blocks: [
    h3('Check your understanding'),
    quiz([
      { q: 'When must a preprocessing pipeline be fitted?', options: ['On all rows before the split', 'On the training rows only, and refitted inside each cross-validation fold', 'On the test rows', 'On each row individually'], correct: 1, why: 'The fit phase estimates parameters from training rows only; inside cross-validation the pipeline is refitted on each training fold.' },
      { q: 'A scaler fitted on all 120 rows has its centre equal to what?', options: ['The mean of the 90 training rows', 'A weighted average of the training mean and the test mean', 'The median of the training rows', 'The mean of the test rows'], correct: 1, why: `For area, the all-data centre weights the two means by observed values: (${obsTr.length} × training mean + ${obsTe.length} × test mean) / ${nObs}.` },
      { q: 'After a pipeline fitted on the training rows is applied to the test rows, what are the test column means?', options: ['Exactly zero', 'Exactly one', 'Not zero in general; they are whatever the training parameters produce', 'Undefined'], correct: 2, why: 'Only the rows the scaler was fitted on are centred at zero. The test rows are transformed with the training centre and scale and their means are not zero.' },
      { q: 'Which leakage experiment gives the largest optimism on the seeded tables?', options: ['Scaling + kNN', 'Mean imputation + OLS', 'Target encoding on 60 categories', 'Stratified splitting'], correct: 2, why: 'Target encoding gives a pooled gap of 0.8826 − 0.5370 = 0.3456 at m = 0; scaling and imputation gaps are under 0.004 in magnitude.' },
      { q: 'Why can the scaling-leakage gap be negative?', options: ['Because the scaler is fitted on the test rows', 'Because the all-data centre is only slightly different from the training centre and can be slightly worse out of sample by chance', 'Because kNN is not a model', 'Because the test rows have no variance'], correct: 1, why: 'The held-out rows are a quarter of the data and barely move a mean; whether the all-data parameters help or hurt on a fold is chance.' },
      { q: 'With k = 8 features kept in the selection experiment, what is the proper pooled R²?', options: ['0.4052', '−0.0013', '0.0978', '0.3615'], correct: 1, why: 'At k = 8 the leaky pooled R² is 0.4052 and the proper pooled R² is −0.0013; the noise features carry no out-of-sample information.' },
      { q: 'What does stratification guarantee?', options: ['Every class has the same number of test rows', 'Each class contributes about the same share to the test set as to the full data', 'The test set is larger', 'The classes are balanced in the full data'], correct: 1, why: 'The stratified split draws about testFraction of each class into the test set (at least one row when the class has two or more), so the class shares match.' },
      { q: 'In the target-encoding experiment, why is the leaky pooled R² almost independent of the smoothing m?', options: ['Because the categories are ordered', 'Because each row’s own target is inside its category mean, so the model reads the answer whatever m is', 'Because m is not used by the encoder', 'Because the proper score is also flat'], correct: 1, why: 'Each category has two rows and the in-sample mean includes the row itself; smoothing shrinks the mean but does not remove the row’s own target.' },
      { q: 'A pipeline has steps impute, scale and select features. In which order do they run inside a fold?', options: ['Select, scale, impute', 'Impute, scale, select — all fitted on the training fold', 'Scale, impute, select — fitted on all rows', 'Select on all rows, then impute and scale per fold'], correct: 1, why: 'Imputation must precede scaling, and every step including selection is fitted on the training fold only.' },
      { q: 'What is the correct use of the test set?', options: ['Tuning the smoothing parameter', 'Choosing the scaler', 'One final evaluation after all fitting and tuning are complete', 'Fitting the imputer'], correct: 2, why: 'The test set is held back until the final evaluation; tuning uses proper cross-validation on the training data.' },
    ]),
    exercises([
      { level: 'basic', q: 'A training set has observed areas 80, 100, 120, 150 and one missing value. Compute the mean fill value.', hint: 'Mean of the four observed values.', answer: '(80 + 100 + 120 + 150) / 4 = 112.5. The missing cell becomes 112.5 before scaling.' },
      { level: 'basic', q: 'A column of training rows has mean 10 and population standard deviation 4. Compute the standardised values of 6, 10 and 18.', hint: 'z = (x − 10) / 4.', answer: '−1, 0 and 2.' },
      { level: 'intermediate', q: `${obsTr.length} training rows have an observed area with mean ${f(trCentre, 4)}; ${obsTe.length} test rows have an observed area with mean ${f(teObsMean, 4)}. Compute the mean of all ${nObs} observed areas and its shift relative to the all-data mean.`, hint: 'Weight each mean by its number of observed values, not by the number of rows.', answer: `(${obsTr.length} × ${f(trCentre, 4)} + ${obsTe.length} × ${f(teObsMean, 4)}) / ${nObs} = ${f(allCentre, 4)}; shift = (${f(allCentre, 4)} − ${f(trCentre, 4)}) / ${f(allCentre, 4)} = ${f(relCentre[0], 2)}%.` },
      { level: 'intermediate', q: 'A target-encoding experiment has 120 rows and 60 categories with two rows each. In a fold that holds out 24 rows, about how many of the 96 training rows are the only training row of their category, and about how many held-out rows have an unseen category?', hint: 'Given one row, its partner is one of the other 119 rows, 24 of which are held out.', answer: `A training row is a single when its partner is held out: 96 × 24/119 ≈ 19.4. A held-out row is unseen only when its partner is also held out: 24 × 23/119 ≈ 4.6. The five folds used in this guide average ${f(avgSingles, 1)} and ${f(avgUnseen, 1)}. Most held-out rows are therefore encoded from a single training row, which is very noisy.` },
      { level: 'challenge', q: 'A colleague reports 5-fold cross-validated R² of 0.88 for a model that uses a target encoder on a high-cardinality column, but the model scores 0.52 on new data. Explain the discrepancy with the numbers from the seeded table and propose a fix.', hint: 'Compare leaky and proper pooled R² at m = 0.', answer: 'The 0.88 matches the leaky pooled R² (0.8826) of an encoder fitted on all rows before the folds; the new-data score 0.52 matches the proper pooled R² (0.5370 at m = 0). The encoder was fitted outside the cross-validation. Fix: rebuild the encoder inside each training fold (fit on the training rows, apply to the held-out rows with the prior for unseen categories), choose smoothing on the proper scores, and fit the final encoder on the training set only.' },
      { level: 'challenge', q: 'Design a leakage-free procedure for a dataset with missing values, two categorical columns (one with 3,000 categories), numeric columns on wildly different scales, and 200 candidate features. List the steps in order and say where each is fitted.', hint: 'Follow the fit-then-apply principle inside each fold.', answer: '1) Split into training and test (stratified if the target is a class); 2) inside each cross-validation training fold: fit the imputer on the training rows, apply it to training and validation rows; 3) fit the scaler on the imputed training rows, apply to both; 4) fit one-hot on the low-cardinality column and smoothed target encoding (or hashing) on the 3,000-category column on the training rows, apply to validation with the prior for unseen categories; 5) select the top features by correlation on the training rows only; 6) fit the model; 7) evaluate on the validation fold. After tuning, refit all steps on the full training set, transform the test set once with the stored parameters, and evaluate once.' },
    ]),
    refs([
      'Kaufman, S., Rosset, S., Perlich, C., & Stitelman, O. (2012). Leakage in data mining: Formulation, detection, and avoidance. ACM Transactions on Knowledge Discovery from Data, 6(4), 15. https://doi.org/10.1145/2382577.2382579',
      'Hastie, T., Tibshirani, R., & Friedman, J. (2009). The Elements of Statistical Learning (2nd ed.). Springer. https://doi.org/10.1007/978-0-387-84858-7',
      'Géron, A. (2022). Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow (3rd ed.). O’Reilly Media.',
      'Kapoor, S., & Narayanan, A. (2023). Leakage and the reproducibility crisis in machine-learning-based science. Patterns, 4(9), 100804. https://doi.org/10.1016/j.patter.2023.100804',
      'sklearn developers. Pipeline and ColumnTransformer. scikit-learn User Guide. https://scikit-learn.org/stable/modules/compose.html',
      'sklearn developers. Common pitfalls and recommended practices. scikit-learn User Guide. https://scikit-learn.org/stable/common_pitfalls.html',
    ]),
  ] },
]

const content: PlanetContent = planet({
  id: 'preprocessing',
  title: 'Data Preprocessing',
  subtitle: 'Train/test and stratified splits, fit-then-apply pipelines, and leakage from fitting before the split',
  intro: r`Preprocessing turns raw rows into a model-ready matrix: impute missing values, scale columns, encode categories. The discipline that makes it trustworthy is fit-then-apply: every parameter is estimated on the training rows only and reused unchanged on test and future rows. This planet builds an impute-then-standardise pipeline on a reproducible 120-row synthetic house table with 8% of cells missing, shows the stored fill values, centres and scales and how they shift when the fit includes the test rows, and reproduces four leakage experiments — feature selection, target encoding, scaling and imputation — on seeded tables. The laboratory lets you split the rows, fit the pipeline on training rows only or on all rows, inspect any row stage by stage, and compare leaky and proper cross-validated scores.`,
}, chapters)

export default content
