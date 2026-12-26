import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import { syntheticSurvey, imputeColumn, linRegImpute, knnImpute, emGaussian, type NumCell } from '../../ml/dataprep'
import { summarise } from '../../ml/datasci'

type Mech = 'MCAR' | 'MAR' | 'MNAR'
type Strat = 'complete' | 'mean' | 'median' | 'regression' | 'knn' | 'em'

const STRATS: { id: Strat; name: string; short: string }[] = [
  { id: 'complete', name: 'Complete-case analysis (drop rows with missing income)', short: 'CC' },
  { id: 'mean', name: 'Mean imputation', short: 'mean' },
  { id: 'median', name: 'Median imputation', short: 'median' },
  { id: 'regression', name: 'Regression imputation on age and spend', short: 'regr' },
  { id: 'knn', name: 'k-nearest-neighbour imputation (standardised)', short: 'kNN' },
  { id: 'em', name: 'EM under a multivariate Gaussian (200 iterations)', short: 'EM' },
]
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length

export default function MissingValuesLab() {
  const [mech, setMech] = useState<Mech>('MAR')
  const [strat, setStrat] = useState<Strat>('regression')
  const [k, setK] = useState(5)

  const res = useMemo(() => {
    const s = syntheticSurvey(mech, 7, 200, 0.25)
    const col = s.incomeMissing
    const miss = s.missingIdx
    const n = s.n
    const obs = col.filter((v): v is number => v !== null)
    const obsMean = mean(obs)
    const X: NumCell[][] = s.age.map((a, i) => [a, s.spend[i], col[i]])
    const truth = miss.map(i => s.income[i])
    const rmseVec = (v: number[]) => Math.sqrt(miss.reduce((acc, i) => acc + (v[i] - s.income[i]) ** 2, 0) / miss.length)
    const meanImp = imputeColumn(col, 'mean')
    const medImp = imputeColumn(col, 'median')
    const reg = linRegImpute(X, 2)
    const kn = knnImpute(X, 2, k)
    const em = emGaussian(X, 200)
    const emCol = em.imputed.map(r => r[2])
    const mk = (filled: number[] | null, estimate: number, rmse: number) => ({ filled, estimate, rmse, sd: summarise(filled ?? obs).sd })
    const map: Record<Strat, { filled: number[] | null; estimate: number; rmse: number; sd: number }> = {
      complete: mk(null, obsMean, Math.sqrt(truth.reduce((a, t) => a + (obsMean - t) ** 2, 0) / truth.length)),
      mean: mk(meanImp.values, mean(meanImp.values), rmseVec(meanImp.values)),
      median: mk(medImp.values, mean(medImp.values), rmseVec(medImp.values)),
      regression: mk(reg.values, mean(reg.values), rmseVec(reg.values)),
      knn: mk(kn.values, mean(kn.values), rmseVec(kn.values)),
      em: mk(emCol, mean(emCol), rmseVec(emCol)),
    }
    return { s, col, miss, obs, obsMean, truth, map, regBeta: reg.beta, emIters: em.loglik.length - 1, trueMean: mean(s.income) }
  }, [mech, k])

  const sel = res.map[strat]
  const bias = sel.estimate - res.trueMean

  const biasItems = STRATS.map(st => ({ label: st.short, value: Math.abs(res.map[st.id].estimate - res.trueMean), color: st.id === strat ? '#13B8A6' : '#91A4B5' }))
  const rmseItems = STRATS.map(st => ({ label: st.short, value: res.map[st.id].rmse, color: st.id === strat ? '#13B8A6' : '#91A4B5' }))

  const scatter: ScatterSeries[] = useMemo(() => {
    const s = res.s
    const obsPts = s.age.map((a, i) => ({ a, v: res.col[i] })).filter(p => p.v !== null).map(p => ({ x: p.a, y: p.v as number }))
    const out: ScatterSeries[] = [{ name: 'observed income', color: '#13B8A6', kind: 'scatter', r: 3, pts: obsPts }]
    if (sel.filled) {
      out.push({ name: 'imputed income (selected strategy)', color: '#E8B45B', kind: 'scatter', r: 4.2, pts: res.miss.map(i => ({ x: s.age[i], y: sel.filled![i] })) })
    }
    out.push({ name: 'true income of the missing rows', color: '#e07a8f', kind: 'scatter', r: 2.6, pts: res.miss.map(i => ({ x: s.age[i], y: s.income[i] })) })
    return out
  }, [res, sel])

  const rows = res.miss.slice(0, 6).map(i => [
    String(i + 1), num(res.s.age[i], 1), num(res.s.spend[i], 1), num(res.s.income[i], 1),
    sel.filled ? num(sel.filled[i], 1) : '—',
    sel.filled ? num(sel.filled[i] - res.s.income[i], 1) : '—',
  ])

  const statItems: [string, string][] = [
    ['mechanism', mech],
    ['strategy', STRATS.find(s => s.id === strat)!.short],
    ['true mean income', num(res.trueMean, 3)],
    ['observed mean (complete cases)', num(res.obsMean, 3)],
    ['estimate of the mean', num(sel.estimate, 3)],
    ['bias of the estimate', (bias >= 0 ? '+' : '') + num(bias, 3)],
    ['RMSE on the 50 missing values', num(sel.rmse, 3)],
    ['sd observed', num(summarise(res.obs).sd, 3)],
    ['sd after strategy', num(sel.sd, 3)],
    ['missing rows / n', res.miss.length + ' / ' + res.s.n],
  ]

  return <LabShell
    title="Missing-data laboratory"
    lead="A synthetic survey of 200 respondents records age, spend and income; 25% of the income values are removed by a chosen mechanism (MCAR, MAR or MNAR). Pick an imputation strategy and watch the estimate of the mean, its bias, the RMSE on the 50 hidden incomes and the completed scatterplot recompute. The six bars compare absolute bias across every strategy on the same mechanism."
    math={String.raw`\bar x_{\text{obs}}=\frac{1}{n_{\text{obs}}}\sum_{i\in\text{obs}} x_i,\qquad \hat x_i = E\!\left[x_i \mid x_{i,\text{obs}};\,\hat\mu,\hat\Sigma\right]`}
    note="Data come from syntheticSurvey(mechanism, seed 7, n 200, rate 0.25): income is a linear function of age plus Gaussian noise, spend depends on income, and missingness is assigned to the 50 respondents with the highest mechanism score. Regression imputation fits income on age and spend with observed income rows, kNN standardises the two predictors and averages the k nearest complete rows, and EM fits a three-variable Gaussian by maximum likelihood for 200 iterations, stopping early on convergence. RMSE is measured against the hidden true incomes, which only a simulation can know."
    controls={<>
      <Picker label="Missingness mechanism" value={mech} onChange={setMech} options={[{ id: 'MCAR', name: 'MCAR — missing completely at random' }, { id: 'MAR', name: 'MAR — depends on observed age' }, { id: 'MNAR', name: 'MNAR — depends on income itself' }]} />
      <Picker label="Strategy" value={strat} onChange={setStrat} options={STRATS.map(s => ({ id: s.id, name: s.name }))} />
      <Range label="k (kNN imputation)" v={k} set={setK} min={1} max={12} step={1} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => { setMech('MAR'); setStrat('regression'); setK(5) }}>Reset</button>
        <button type="button" onClick={() => { setMech('MNAR'); setStrat('mean') }}>MNAR with mean fill</button>
        <button type="button" onClick={() => { setMech('MAR'); setStrat('em') }}>MAR with EM</button>
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Compare mechanisms: under MCAR the complete-case mean is nearly unbiased; under MAR the observed incomes are systematically higher than the missing ones, so complete cases and mean or median fills pull the estimate down while regression, kNN and EM recover it from age and spend. Under MNAR every method that ignores the missingness mechanism remains biased, because the missing incomes are higher than anything the observed data can predict.</p>
    </>}>
    <StatGrid items={statItems} />
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Bars aria="Absolute bias of the estimated mean by strategy" yLabel="absolute bias of mean" height={220} items={biasItems} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Absolute difference between each strategy's estimate of the mean income and the true mean of all 200 respondents ({num(res.trueMean, 2)}). The highlighted bar is the strategy currently selected; under {mech} the smallest bar is the least biased mean estimate on this sample.</p>
      </div>
      <div>
        <Bars aria="RMSE on the hidden incomes by strategy" yLabel="RMSE on missing incomes" height={220} items={rmseItems} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Root mean squared error of the filled values against the 50 true incomes. Mean and median fill replace every missing value with one number, so their error reflects the spread of income; regression, kNN and EM use age and spend and reduce it sharply under MCAR and MAR.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Scatter aria="Observed, imputed and true income against age" series={scatter} xLabel="age" yLabel="income" width={460} height={280} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Observed incomes (teal) trace the upward age trend. Gold points are the selected strategy's imputed values for the 50 missing rows, and small pink points are the true hidden incomes. {strat === 'complete' ? 'Complete-case analysis imputes nothing: the missing rows simply disappear from the analysis.' : strat === 'mean' || strat === 'median' ? 'Mean and median imputation place every gold point on one horizontal line, ignoring age — that is why the imputed cloud is flat.' : 'Regression, kNN and EM place the imputed points along the age trend, close to the true values; EM and regression are essentially the same here because the three variables are jointly Gaussian and the observed predictors fully determine the conditional mean, which for a multivariate normal is a linear function of the observed entries.'}</p>
      </div>
      <div>
        <DataTable caption={'First six rows with missing income under ' + mech + ', filled by ' + STRATS.find(s => s.id === strat)!.short} head={['respondent', 'age', 'spend', 'true income', 'imputed', 'imputed − true']} rows={rows} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The table lists the first six of the 50 rows whose income was removed. Regression coefficients from the observed rows: intercept {num(res.regBeta[0], 3)}, age {num(res.regBeta[1], 4)}, spend {num(res.regBeta[2], 4)}. The EM fit converged after {res.emIters} of the 200 allowed iterations on this dataset. Standard deviations: observed {num(summarise(res.obs).sd, 3)} versus {num(sel.sd, 3)} after the selected strategy — {strat === 'mean' || strat === 'median' ? 'filling every gap with one number shrinks the spread below the observed sd, the variance deflation the guide derives' : 'the spread stays close to the observed sd because the imputed values follow the predictors, but treating them as known still ignores the uncertainty of the imputation itself'}.</p>
      </div>
    </div>
  </LabShell>
}
