import { useMemo, useState } from 'react'
import { Bars, DataTable, LabShell, Range, StatGrid } from './parts'

const history = [91, 95, 94, 101, 104, 102, 111, 116, 113, 121, 128, 134]
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const sd = (xs: number[]) => Math.sqrt(mean(xs.map(x => (x - mean(xs)) ** 2)))
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

export default function FmcgDemandLab() {
  const [promo, setPromo] = useState(12)
  const [lead, setLead] = useState(9)
  const [stock, setStock] = useState(420)
  const [incoming, setIncoming] = useState(120)
  const [season, setSeason] = useState(1.08)
  const model = useMemo(() => {
    const recent = history.slice(-4), weeklyMean = mean(recent)
    const trend = (recent[3] - recent[0]) / 3
    const baseline = Math.max(1, weeklyMean + trend * 2)
    const daily = baseline / 7 * (1 + promo / 100) * season
    const weekly = Array.from({ length: 4 }, (_, i) => daily * 7 * (1 + trend * (i + 1) / Math.max(weeklyMean, 1)))
    const dailySigma = sd(history) / Math.sqrt(7)
    const safety = 1.645 * dailySigma * Math.sqrt(lead)
    const reorderPoint = daily * lead + safety
    const target = daily * (lead + 7) + safety
    const available = stock + incoming
    const qty = Math.max(0, Math.ceil(target - available))
    const stockoutGap = Math.max(0, reorderPoint - available) / Math.max(reorderPoint, 1)
    const excess = Math.max(0, available - target) / Math.max(target, 1)
    const score = clamp(100 - 70 * stockoutGap - 30 * excess, 0, 100)
    const cover = available / Math.max(daily, 1)
    return { weekly, daily, safety, reorderPoint, target, qty, score, cover, trend, stockoutGap }
  }, [promo, lead, stock, incoming, season])
  return <LabShell title="FMCG demand intelligence & replenishment" lead="A transparent, illustrative weekly-demand model that converts a forecast into a lead-time-aware inventory action. All figures are synthetic teaching data, not a live retailer feed." math="ROP = \hat d L + z\sigma_d\sqrt L;\quad Q = \max(0,S- I - O)" controls={<>
    <Range label="Promotion uplift (%)" v={promo} set={setPromo} min={0} max={40} step={1} />
    <Range label="Supplier lead time (days)" v={lead} set={setLead} min={2} max={28} step={1} />
    <Range label="On-hand inventory (units)" v={stock} set={setStock} min={0} max={900} step={10} />
    <Range label="Open purchase orders (units)" v={incoming} set={setIncoming} min={0} max={500} step={10} />
    <Range label="Seasonality multiplier" v={season} set={setSeason} min={0.75} max={1.45} step={0.01} />
  </>}>
    <StatGrid items={[
      ['Daily forecast', model.daily.toFixed(1) + ' units'],
      ['Days of cover', model.cover.toFixed(1) + ' days'],
      ['Reorder point', Math.ceil(model.reorderPoint) + ' units'],
      ['Safety stock', Math.ceil(model.safety) + ' units'],
      ['Replenishment score', model.score.toFixed(0) + ' / 100'],
      ['Suggested order', model.qty + ' units'],
    ]} />
    <Bars aria="Four-week FMCG demand forecast" yLabel="Units / week" items={model.weekly.map((value, i) => ({ label: 'W' + (i + 1), value: Math.max(0, value) }))} />
    <div className="edu-callout" style={{ marginTop: 12 }}>
      <b>{model.qty > 0 ? 'Replenishment recommended' : 'No immediate replenishment indicated'}</b>
      <p>{model.qty > 0 ? 'Order ' + model.qty + ' units now. The estimated available stock is below the model target for the lead-time and review window.' : 'Available stock covers the estimated lead-time and review window. Recheck when demand, incoming supply or lead time changes.'}</p>
    </div>
    <DataTable caption="Decision trace — calculated from the controls above" head={['Quantity / measure', 'Model value']} rows={[
      ['Available stock (on hand + incoming)', String(stock + incoming) + ' units'],
      ['Forecast demand over lead time', (model.daily * lead).toFixed(1) + ' units'],
      ['Reorder point (lead demand + safety)', Math.ceil(model.reorderPoint) + ' units'],
      ['Target stock (lead + 7-day review)', Math.ceil(model.target) + ' units'],
      ['Trend estimate from recent weeks', (model.trend >= 0 ? '+' : '') + model.trend.toFixed(2) + ' units/week'],
    ]} />
    <p className="edu-caption">Replenishment score definition: 100 − 70 × normalised reorder-point shortfall − 30 × normalised excess above target, clipped to 0–100. It is an operational teaching index, not a calibrated probability or industry standard.</p>
  </LabShell>
}
