import { useMemo, useState } from 'react'
import { Tex } from '../edu/Rich'
import { LAB_COL, LabShell, Range, Scatter, StatGrid, num, type ScatterSeries } from './parts'

type SensId = 'low' | 'medium' | 'high'
const SENS: Record<SensId, { p: number; label: string }> = { low: { p: 0.75, label: 'Low: P(E|D) = 0.75' }, medium: { p: 0.9, label: 'Medium: P(E|D) = 0.90' }, high: { p: 0.99, label: 'High: P(E|D) = 0.99' } }

const posterior = (prior: number, sens: number, fpr: number) => {
  const joint = prior * sens
  return joint / (joint + (1 - prior) * fpr)
}

export default function BayesLab() {
  const [prior, setPrior] = useState(0.01)
  const [sens, setSens] = useState<SensId>('medium')
  const [fpr, setFpr] = useState(0.05)
  const [evidence, setEvidence] = useState<'positive' | 'negative'>('positive')
  const [step, setStep] = useState(0)

  const sensP = SENS[sens].p
  const post = posterior(prior, sensP, fpr)
  const m1 = 2, s1 = 1, m0 = 0, s0 = 2
  const gauss = (x: number, m: number, s: number) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (Math.sqrt(2 * Math.PI) * s)

  const curveSeries = useMemo<ScatterSeries[]>(() => {
    const pts: [number, number][] = Array.from({ length: 201 }, (_, i) => { const x = -5 + i * 0.05; return [x, gauss(x, m1, s1)] })
    const pts2: [number, number][] = Array.from({ length: 201 }, (_, i) => { const x = -5 + i * 0.05; return [x, gauss(x, m0, s0)] })
    return [
      { name: 'p(x | class 1) ~ N(2, 1²)', color: LAB_COL[0], pts: pts.map(([x, y]) => ({ x, y })), kind: 'line' },
      { name: 'p(x | class 0) ~ N(0, 2²)', color: LAB_COL[1], pts: pts2.map(([x, y]) => ({ x, y })), kind: 'line' },
    ]
  }, [])

  // A synthetic streaming update: start at prior 0.20 and apply evidence with likelihood ratio LR = sens/fpr or (1-sens)/(1-fpr)
  const stream = useMemo(() => {
    const start = 0.2
    const lrPos = sensP / Math.max(fpr, 1e-6), lrNeg = (1 - sensP) / Math.max(1 - fpr, 1e-6)
    const odds: number[] = [start / (1 - start)]
    const clues = [1, 1, 1, 1, 0, 1, 0, 0]
    for (const c of clues) odds.push(odds[odds.length - 1] * (c ? lrPos : lrNeg))
    const seq = odds.slice(0, Math.min(odds.length, step + 1)).map((o, i) => ({ x: i, y: o / (1 + o) }))
    return { clues, lrPos, lrNeg, seq, full: odds.map(o => o / (1 + o)) }
  }, [sensP, fpr, step])

  // Two hypotheses: the binary test example. H = disease, E = positive test.
  const joint = prior * sensP
  const pPos = joint + (1 - prior) * fpr
  const ppv = joint / pPos
  const npv = ((1 - prior) * (1 - fpr)) / ((1 - prior) * (1 - fpr) + prior * (1 - sensP))
  const shownPost = evidence === 'positive' ? post : ((1 - prior) * (1 - fpr)) / ((1 - prior) * (1 - fpr) + prior * (1 - sensP))

  const priorGrid = Array.from({ length: 101 }, (_, i) => i / 100)
  const sweep = priorGrid.map((pr, i) => ({ x: i, y: posterior(pr, sensP, fpr) }))

  return <LabShell
    title="Bayes' theorem laboratory"
    lead="A screening test: H is the event of interest (prevalence p = P(H)), the test has sensitivity P(+|H) and false-positive rate P(+|Hᶜ). Move the sliders and watch how a positive or a negative changes the probability of H — the gap between sensitivity and positive predictive value is the whole point."
    math={<Tex tex={String.raw`P(H\mid E)=\frac{P(E\mid H)P(H)}{P(E\mid H)P(H)+P(E\mid H^{c})P(H^{c})}`} display />}
    note="No data are needed: all probabilities are computed from the slider values with the product rule. The likelihood curve and the sequential update use the same numbers; the stream is a hypothetical sequence of test outcomes, not measured data."
    controls={<>
      <Range label="Prior P(H) — prevalence" v={prior} set={setPrior} min={0.001} max={0.5} step={0.001} />
      <Range label="Sensitivity P(+|H)" v={sensP} set={v => setSens(v >= 0.95 ? 'high' : v >= 0.85 ? 'medium' : 'low')} min={0.75} max={0.99} step={0.12} />
      <Range label="False-positive rate P(+|Hᶜ)" v={fpr} set={setFpr} min={0.001} max={0.2} step={0.001} />
      <div className="edu-lab-actions">
        <button type="button" aria-pressed={evidence === 'positive'} onClick={() => setEvidence('positive')}>Evidence: test positive</button>
        <button type="button" aria-pressed={evidence === 'negative'} onClick={() => setEvidence('negative')}>Evidence: test negative</button>
      </div>
      <Range label="Sequential tests observed" v={step} set={setStep} min={0} max={8} step={1} />
      <p className="text-xs" style={{ color: 'var(--muted)' }}>Stream outcomes: {stream.clues.slice(0, step).map(c => (c ? '+' : '−')).join(' ') || 'none yet'}; current posterior {num(stream.seq[stream.seq.length - 1].y, 4)}.</p>
      <div className="edu-lab-actions">
        <button type="button" onClick={() => { setStep(0) }}>Reset stream</button>
        <button type="button" onClick={() => { setPrior(0.01); setSens('medium'); setFpr(0.05); setStep(0); setEvidence('positive') }}>Reset all</button>
      </div>
    </>}>
    <div className="edu-lab-grid2">
      <div>
        <Scatter aria="Class-conditional densities of a one-dimensional feature" series={curveSeries} xLabel="feature x" yLabel="density" width={440} height={240} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>The likelihood p(x|H) is not a probability of H: the same x supports whichever class-conditional density is higher only after weighting by the prior. The decision threshold is where prior × likelihood crosses.</p>
      </div>
      <div>
        <StatGrid items={[
          ['Prior P(H)', num(prior, 4)],
          ['Sensitivity P(E|H)', num(sensP, 3)],
          ['False-positive rate P(E|Hᶜ)', num(fpr, 4)],
          ['P(evidence)', num(evidence === 'positive' ? pPos : 1 - pPos, 4)],
          [evidence === 'positive' ? 'Positive predictive value P(H|+)' : 'Negative predictive value P(Hᶜ|−)', num(evidence === 'positive' ? ppv : npv, 4)],
          [evidence === 'positive' ? 'Posterior for the selected evidence' : 'Posterior for the selected evidence', num(shownPost, 4)],
          ['Likelihood ratio (positive test)', num(stream.lrPos, 3)],
          ['Likelihood ratio (negative test)', num(stream.lrNeg, 3)],
        ]} />
        <p className="edu-caption" style={{ textAlign: 'left' }}>Same test (sensitivity {num(sensP * 100, 0)}%, false positives {num(fpr * 100, 1)}%): with prevalence {num(prior * 100, 1)}%, a positive result raises the probability of H to {num(ppv * 100, 2)}%. Posterior odds = prior odds × likelihood ratio.</p>
      </div>
    </div>
    <div className="edu-lab-grid2">
      <Scatter aria="Posterior probability after each test in the stream" series={[{ name: 'posterior P(H | evidence so far)', color: LAB_COL[0], pts: stream.seq, kind: 'line' }, { name: 'posterior at every step', color: LAB_COL[0], pts: step === 0 ? stream.seq : stream.seq, r: 4 }]}
        xLabel="test number" yLabel="posterior probability" width={440} height={220} yMin={0} yMax={1} />
      <Scatter aria="Posterior as a function of the prior" series={[{ name: 'P(H | +) vs prior', color: LAB_COL[2], pts: sweep, kind: 'line' }]} xLabel="prior P(H)" yLabel="posterior P(H | +)" width={440} height={220} yMin={0} yMax={1} />
    </div>
  </LabShell>
}
