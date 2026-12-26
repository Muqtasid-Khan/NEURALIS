import { useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { Bars, DataTable, LabShell, Picker, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'
import { ANSCOMBE, summarise, histogram, mad, scaledMad, spearman, kendallTau, olsSimple, kde, seededLogNormal } from '../../ml/datasci'

type DsId = 'I' | 'II' | 'III' | 'IV' | 'skewed'

export default function ExplorationLab() {
  const [ds, setDs] = useState<DsId>('I')
  const [bins, setBins] = useState(10)
  const [bw, setBw] = useState(0.35)

  const data = useMemo(() => {
    if (ds === 'skewed') {
      const y = seededLogNormal(400, 42)
      return { label: 'seeded log-normal sample (n = 400, seed 42)', x: y.map((_, i) => i + 1), y, bivariate: false }
    }
    const d = ANSCOMBE.find(a => a.label === ds)!
    return { label: `Anscombe dataset ${d.label}`, x: d.x, y: d.y, bivariate: true }
  }, [ds])

  const stats = useMemo(() => {
    const sy = summarise(data.y)
    const o = data.bivariate ? olsSimple(data.x, data.y) : null
    const rho = data.bivariate ? spearman(data.x, data.y) : NaN
    const tau = data.bivariate ? kendallTau(data.x, data.y) : NaN
    const hist = histogram(data.y, bins)
    const lo = Math.min(...data.y), hi = Math.max(...data.y)
    const xs = Array.from({ length: 80 }, (_, i) => lo + (i / 79) * (hi - lo))
    const dens = kde(data.y, xs, bw)
    return { sy, o, rho, tau, hist, dens: xs.map((x, i) => ({ x, y: dens[i] })) }
  }, [data, bins, bw])

  const scatter: ScatterSeries[] = useMemo(() => {
    const obs: ScatterSeries = { name: data.bivariate ? 'observations' : 'observations (run order)', color: '#13B8A6', kind: 'scatter', r: data.bivariate ? 4 : 2.2, pts: data.x.map((x, i) => ({ x, y: data.y[i] })) }
    if (stats.o) {
      const lo = Math.min(...data.x), hi = Math.max(...data.x)
      return [obs, { name: `OLS fit y = ${num(stats.o.intercept, 3)} + ${num(stats.o.slope, 3)}x`, color: '#E8B45B', kind: 'line', dashed: true, pts: [{ x: lo, y: stats.o.intercept + stats.o.slope * lo }, { x: hi, y: stats.o.intercept + stats.o.slope * hi }] }]
    }
    const meanY = stats.sy.mean
    return [obs, { name: `mean = ${num(meanY, 3)}`, color: '#E8B45B', kind: 'line', dashed: true, pts: [{ x: 1, y: meanY }, { x: data.y.length, y: meanY }] }]
  }, [data, stats])

  const anscombeTable = useMemo(() => ANSCOMBE.map(d => {
    const sx = summarise(d.x), sy = summarise(d.y), o = olsSimple(d.x, d.y)
    return [`Dataset ${d.label}`, num(sx.mean, 2), num(sy.mean, 2), num(sy.sd ** 2, 3), num(o.r, 3), num(spearman(d.x, d.y), 3), num(kendallTau(d.x, d.y), 3), `${num(o.intercept, 2)} + ${num(o.slope, 2)}x`]
  }), [])

  const histItems = stats.hist.counts.map((c, i) => ({ label: stats.hist.edges[i].toFixed(1), value: c }))
  const statItems: [string, string][] = [
    ['dataset', data.label],
    ['n', String(stats.sy.n)],
    ['mean', num(stats.sy.mean, 3)],
    ['median', num(stats.sy.median, 3)],
    ['sd (n − 1)', num(stats.sy.sd, 3)],
    ['IQR', num(stats.sy.iqr, 3)],
    ['skewness g₁', num(stats.sy.skewness, 3)],
    ['scaled MAD', num(scaledMad(data.y), 3)],
  ]
  if (data.bivariate && stats.o) {
    statItems.push(['Pearson r', num(stats.o.r, 4)], ['Spearman ρ', num(stats.rho, 4)], ['Kendall τ', num(stats.tau, 4)], ['OLS line', `${num(stats.o.intercept, 3)} + ${num(stats.o.slope, 3)}x`])
  }

  return <LabShell
    title="Data exploration laboratory"
    lead="Explore Anscombe's quartet and a seeded skewed sample. The summary grid, scatterplot with least-squares line, histogram and kernel density estimate are all recomputed from the selected dataset, and the comparison table shows which statistics fail to distinguish the four Anscombe datasets."
    math={<Tex tex={String.raw`\bar x=\frac{1}{n}\sum_i x_i,\quad r=\frac{\sum_i(x_i-\bar x)(y_i-\bar y)}{\sqrt{\sum_i(x_i-\bar x)^2\sum_i(y_i-\bar y)^2}},\quad \hat f_h(x)=\frac{1}{nh}\sum_i\varphi\!\left(\frac{x-x_i}{h}\right)`} display />}
    note="Quantiles use the type-7 definition (h = 1 + (n − 1)q, linear interpolation), the same default as R and NumPy. Skewness is the adjusted Fisher–Pearson g1. Pearson r is computed from the centred sums, Spearman from average ranks and Kendall from concordant minus discordant pairs over C(n, 2)."
    controls={<>
      <Picker label="Dataset" value={ds} onChange={setDs} options={[{ id: 'I', name: 'Anscombe I — noisy linear cloud' }, { id: 'II', name: 'Anscombe II — smooth curve' }, { id: 'III', name: 'Anscombe III — line with one outlier' }, { id: 'IV', name: 'Anscombe IV — one leverage point' }, { id: 'skewed', name: 'Seeded log-normal sample (n = 400)' }]} />
      <Range label="Histogram bins" v={bins} set={setBins} min={4} max={24} step={1} />
      <Range label="KDE bandwidth h" v={bw} set={setBw} min={0.1} max={0.8} step={0.05} />
      <div className="edu-lab-actions">
        <button type="button" onClick={() => { setDs('I'); setBins(10); setBw(0.35) }}>Reset</button>
        <button type="button" onClick={() => setDs('III')}>Show the outlier</button>
        <button type="button" onClick={() => setDs('IV')}>Show the leverage point</button>
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>Bandwidth only affects the density estimate; the histogram depends only on the number of bins. Compare the four Anscombe datasets in the table: the first five numeric columns stay nearly constant while Spearman and Kendall change substantially.</p>
    </>}>
    <StatGrid items={statItems} />
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Scatter aria="Scatterplot of the selected dataset with fitted line" series={scatter} xLabel={data.bivariate ? 'x' : 'observation index'} yLabel="y" width={460} height={280} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>{data.bivariate ? (ds === 'I' ? 'A noisy linear cloud: the fitted line describes the trend and the points scatter around it.' : ds === 'II' ? 'The points follow a smooth curve: the straight line misses the curvature although r is the same as for dataset I.' : ds === 'III' ? 'All points but one lie exactly on a line; the outlier tilts the fitted line and inflates the variance.' : 'Ten points share x = 8; the single point at x = 19 has enough leverage to create the fitted slope.') : 'Observations in run order: the long right tail above 4 is visible as a few late spikes, and the dashed line marks the mean.'}</p>
      </div>
      <div>
        <Bars aria="Histogram of the selected dataset" yLabel="count" height={220} items={histItems} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Histogram of y with {bins} equal-width bins of width {num(stats.hist.width, 3)} from {num(stats.hist.edges[0], 2)} to {num(stats.hist.edges[bins], 2)}. Changing the bin count changes the apparent shape — try 4, 10 and 24.</p>
      </div>
    </div>
    <div className="edu-lab-grid2 mt-4">
      <div>
        <Scatter aria="Kernel density estimate of the selected dataset" series={[{ name: `Gaussian KDE, h = ${num(bw, 2)}`, color: '#7aa7ff', kind: 'line', pts: stats.dens }]} xLabel="y" yLabel="density" width={460} height={240} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Gaussian kernel density estimate of y with bandwidth {num(bw, 2)}. Small bandwidths produce spikes around individual observations; large bandwidths oversmooth. The density integrates to 1, so its height depends on the units of y.</p>
      </div>
      <div>
        <DataTable caption="Anscombe's quartet recomputed live: means, variance, correlations and fitted lines" head={['dataset', 'mean x', 'mean y', 'var y', 'Pearson', 'Spearman', 'Kendall', 'OLS line']} rows={anscombeTable} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>All four datasets share mean x = 9, mean y ≈ 7.50, variance y ≈ 4.12, Pearson r ≈ 0.816 and a fitted line close to y = 3 + 0.5x. Spearman ranges from {num(Math.min(...ANSCOMBE.map(d => spearman(d.x, d.y))), 3)} to {num(Math.max(...ANSCOMBE.map(d => spearman(d.x, d.y))), 3)} and Kendall from {num(Math.min(...ANSCOMBE.map(d => kendallTau(d.x, d.y))), 3)} to {num(Math.max(...ANSCOMBE.map(d => kendallTau(d.x, d.y))), 3)} — and the scatterplots differ completely.</p>
      </div>
    </div>
    <p className="edu-caption" style={{ textAlign: 'left' }}>Robust spread check: scaled MAD = {num(scaledMad(data.y), 3)} versus standard deviation {num(stats.sy.sd, 3)} (raw MAD {num(mad(data.y), 3)}). For the skewed sample the standard deviation is much larger than the scaled MAD because the right tail inflates squared deviations.</p>
  </LabShell>
}
