import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import {
  CALENDAR, FMCG_SKUS, HISTORY_DAYS, MODEL_IDS, MODEL_LABELS, SCORE_WEIGHTS, aggregate, defaultWhatIf, historyFor,
  planReplenishment, pkr, skuById, zForService,
  type ModelId, type ReplenishmentPlan, type WhatIf,
} from '../../ml/fmcg'

const TONE: Record<string, string> = { good: '#7fe0b0', watch: '#f2d27a', risk: '#ffab7a', critical: '#ff7d7d' }
const ACCENT = '#7fe3f0'
const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
const pct = (v: number, d = 1) => (v * 100).toFixed(d) + '%'

/* ------------------------------------------------------------------ small UI atoms */

function Slider({ label, value, min, max, step, display, onChange, hint }: { label: string; value: number; min: number; max: number; step: number; display: string; onChange: (v: number) => void; hint?: string }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm text-white/75"><span>{label}</span><strong className="font-mono text-cyan-100">{display}</strong></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} className="mt-2 w-full accent-cyan-300" aria-label={label} />
      {hint && <span className="mt-1 block text-[11px] leading-4 text-white/40">{hint}</span>}
    </label>
  )
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[.03] p-3" data-float="metric">
      <p className="text-[10px] uppercase tracking-[.16em] text-white/45">{label}</p>
      <p className="mt-1 text-xl font-semibold text-white" style={tone ? { color: tone } : undefined}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] leading-4 text-white/50">{sub}</p>}
    </div>
  )
}

function Card({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-5" data-float="chart">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-lg font-semibold text-white">{title}</h3>{subtitle && <p className="mt-1 max-w-2xl text-xs leading-5 text-white/50">{subtitle}</p>}</div>
        {right}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ charts */

function DemandChart({ plan, history, horizon }: { plan: ReplenishmentPlan; history: number[]; horizon: number }) {
  const W = 680, H = 250, L = 46, R = 14, T = 14, B = 30
  const hist = history.slice(-56)
  const fc = plan.forecast.points.slice(0, horizon)
  const n = hist.length + fc.length
  const maxY = Math.max(...hist, ...fc.map(p => p.hi95)) * 1.06
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, n - 1)
  const y = (v: number) => T + (1 - v / maxY) * (H - T - B)
  const histPath = hist.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const base = hist.length - 1
  const meanPath = fc.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(base + i).toFixed(1)},${y(p.mean).toFixed(1)}`).join(' ')
  const band = [
    ...fc.map((p, i) => `${x(base + i).toFixed(1)},${y(p.hi95).toFixed(1)}`),
    ...fc.slice().reverse().map((p, i) => `${x(base + fc.length - 1 - i).toFixed(1)},${y(p.lo95).toFixed(1)}`),
  ].join(' ')
  const histCal = CALENDAR.slice(HISTORY_DAYS - 56, HISTORY_DAYS)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(k => Math.round(maxY * k))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Daily sales history and probabilistic demand forecast" className="w-full">
      {ticks.map(t => <g key={t}><line x1={L} y1={y(t)} x2={W - R} y2={y(t)} stroke="#ffffff" strokeOpacity=".07" /><text x={L - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="#8fa3b3">{fmt(t)}</text></g>)}
      {histCal.map((d, i) => d.promo ? <line key={d.iso} x1={x(i)} y1={H - B} x2={x(i)} y2={H - B + 5} stroke="#f2d27a" strokeWidth="2" /> : null)}
      {fc.map((p, i) => p.promo ? <line key={p.iso} x1={x(base + i)} y1={H - B} x2={x(base + i)} y2={H - B + 5} stroke="#f2d27a" strokeWidth="2" /> : null)}
      <polygon points={band} fill={ACCENT} opacity=".14" />
      <path className="ns-series-line" pathLength={1} d={histPath} fill="none" stroke="#c6d6e2" strokeWidth="1.4" opacity=".85" />
      <path className="ns-series-line" pathLength={1} d={meanPath} fill="none" stroke={ACCENT} strokeWidth="2.2" />
      <line x1={x(base)} y1={T} x2={x(base)} y2={H - B} stroke="#ffffff" strokeOpacity=".28" strokeDasharray="3 4" />
      <text x={x(base) + 5} y={T + 10} fontSize="9" fill="#b9c8d4">today → forecast</text>
      <text x={L} y={H - 8} fontSize="9" fill="#8fa3b3">last 56 days actual</text>
      <text x={W - R} y={H - 8} textAnchor="end" fontSize="9" fill="#8fa3b3">{horizon}-day forecast · shaded 95% interval · gold ticks = promotions</text>
    </svg>
  )
}

function WeeklyBars({ plan }: { plan: ReplenishmentPlan }) {
  const W = 680, H = 190, L = 46, R = 12, T = 12, B = 34
  const weeks = plan.weekly
  const maxY = Math.max(...weeks.map(w => w.hi95)) * 1.05
  const bw = (W - L - R) / weeks.length
  const y = (v: number) => T + (1 - v / maxY) * (H - T - B)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Weekly demand forecast with 95% intervals" className="w-full">
      {[0.25, 0.5, 0.75, 1].map(k => <g key={k}><line x1={L} y1={y(maxY * k)} x2={W - R} y2={y(maxY * k)} stroke="#ffffff" strokeOpacity=".07" /><text x={L - 6} y={y(maxY * k) + 3} textAnchor="end" fontSize="9" fill="#8fa3b3">{fmt(maxY * k)}</text></g>)}
      {weeks.map((w, i) => {
        const cx = L + bw * i + bw / 2
        return <g key={w.iso}>
          <rect className="ns-bar" style={{ '--j': i } as CSSProperties} x={cx - bw * 0.3} y={y(w.mean)} width={bw * 0.6} height={Math.max(1, y(0) - y(w.mean))} rx="2" fill={w.promoDays > 0 ? '#f2d27a' : ACCENT} opacity={w.promoDays > 0 ? 0.78 : 0.7} />
          <line x1={cx} y1={y(w.lo95)} x2={cx} y2={y(w.hi95)} stroke="#ffffff" strokeOpacity=".5" strokeWidth="1" />
          <line x1={cx - 3} y1={y(w.hi95)} x2={cx + 3} y2={y(w.hi95)} stroke="#ffffff" strokeOpacity=".5" />
          <text x={cx} y={H - 18} textAnchor="middle" fontSize="8.5" fill="#8fa3b3">{w.label}</text>
          <text x={cx} y={H - 6} textAnchor="middle" fontSize="8.5" fill="#c8d6e2">{fmt(w.mean)}</text>
        </g>
      })}
    </svg>
  )
}

function StockChart({ plan }: { plan: ReplenishmentPlan }) {
  const W = 680, H = 200, L = 46, R = 12, T = 12, B = 28
  const pts = plan.projection
  const maxY = Math.max(...pts.map(p => Math.max(p.onHand, p.orderUpTo)), 1) * 1.08
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, pts.length - 1)
  const y = (v: number) => T + (1 - v / maxY) * (H - T - B)
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.onHand).toFixed(1)}`).join(' ')
  const arrival = pts.findIndex(p => p.incoming > 0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Projected on-hand inventory against reorder point and order-up-to level" className="w-full">
      {[0.5, 1].map(k => <g key={k}><line x1={L} y1={y(maxY * k)} x2={W - R} y2={y(maxY * k)} stroke="#ffffff" strokeOpacity=".07" /><text x={L - 6} y={y(maxY * k) + 3} textAnchor="end" fontSize="9" fill="#8fa3b3">{fmt(maxY * k)}</text></g>)}
      <line x1={L} y1={y(plan.reorderPoint)} x2={W - R} y2={y(plan.reorderPoint)} stroke="#ffab7a" strokeDasharray="5 4" strokeWidth="1.2" />
      <text x={L + 4} y={y(plan.reorderPoint) - 4} fontSize="9" fill="#ffab7a">reorder point {fmt(plan.reorderPoint)}</text>
      <line x1={L} y1={y(plan.orderUpTo)} x2={W - R} y2={y(plan.orderUpTo)} stroke="#7fe0b0" strokeDasharray="2 4" strokeWidth="1.2" />
      <text x={L + 4} y={y(plan.orderUpTo) - 4} fontSize="9" fill="#7fe0b0">order-up-to {fmt(plan.orderUpTo)}</text>
      <path className="ns-series-line" pathLength={1} d={line} fill="none" stroke={ACCENT} strokeWidth="2.2" />
      {arrival >= 0 && <g><line x1={x(arrival)} y1={T} x2={x(arrival)} y2={H - B} stroke="#ffffff" strokeOpacity=".3" strokeDasharray="3 3" /><text x={x(arrival) + 4} y={T + 10} fontSize="9" fill="#c8d6e2">arrival day {arrival}: +{fmt(pts[arrival].incoming)}</text></g>}
      <text x={L} y={H - 8} fontSize="9" fill="#8fa3b3">projected on-hand stock · day 0 = today · lead time {plan.whatIf.leadTimeDays} d · review {plan.whatIf.reviewPeriodDays} d</text>
    </svg>
  )
}

/* ------------------------------------------------------------------ lab */

export default function FmcgLab() {
  const [whatIf, setWhatIf] = useState<WhatIf>(() => defaultWhatIf('yogurt'))
  const [horizon, setHorizon] = useState(35)
  const plan = useMemo(() => planReplenishment(whatIf), [whatIf])
  const history = useMemo(() => historyFor(plan.sku), [plan.sku])
  const set = (patch: Partial<WhatIf>) => setWhatIf(w => ({ ...w, ...patch }))
  const selectSku = (id: string) => setWhatIf(defaultWhatIf(id))

  // The same policy settings are applied to every SKU so the portfolio table compares like with like.
  const portfolio = useMemo(() => FMCG_SKUS.map(s => {
    const base = defaultWhatIf(s.id)
    return planReplenishment({
      ...base,
      serviceLevel: whatIf.serviceLevel, leadTimeDays: whatIf.leadTimeDays, reviewPeriodDays: whatIf.reviewPeriodDays,
      demandShift: whatIf.demandShift, volatility: whatIf.volatility, model: whatIf.model,
      promoUplift: Math.min(0.6, Math.max(0, s.promoUplift + (whatIf.promoUplift - skuById(whatIf.skuId).promoUplift))),
    })
  }), [whatIf])

  const fc7 = plan.forecast.points.slice(0, 7).reduce((s, p) => s + p.mean, 0)
  const fc28 = plan.forecast.points.slice(0, 28).reduce((s, p) => s + p.mean, 0)
  const promoUpliftUnits = plan.forecast.points.reduce((s, p) => s + (p.promo ? p.mean * (1 - 1 / (1 + (whatIf.promoUplift - plan.sku.promoUplift))) : 0), 0)
  const peakWeek = plan.weekly.reduce((a, b) => (b.mean > a.mean ? b : a), plan.weekly[0])
  const bandTone = TONE[plan.band.tone]
  const parts = [
    { key: 'service', label: 'Service level (1 − stockout risk)', value: plan.parts.service, weight: SCORE_WEIGHTS.service },
    { key: 'efficiency', label: 'Inventory efficiency (no excess)', value: plan.parts.efficiency, weight: SCORE_WEIGHTS.efficiency },
    { key: 'freshness', label: 'Freshness (1 − expiry risk)', value: plan.parts.freshness, weight: SCORE_WEIGHTS.freshness },
    { key: 'accuracy', label: 'Forecast accuracy (1 − WAPE)', value: plan.parts.accuracy, weight: SCORE_WEIGHTS.accuracy },
  ]
  const bandLabels: Record<string, string> = { good: 'Healthy', watch: 'Watch', risk: 'At risk', critical: 'Critical' }

  return (
    <section className="space-y-5" data-lab="interactive" aria-label="FMCG demand intelligence and replenishment laboratory">
      {/* Header */}
      <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
        <p className="text-xs uppercase tracking-[.2em] text-white/50">FMCG demand intelligence · replenishment control tower</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold text-white">{plan.sku.name} <span className="text-sm font-normal text-white/45">· {plan.sku.category}</span></h3>
            <p className="mt-1 text-sm text-white/60">Synthetic 52-week sales history (ending 27 Dec 2026) · {plan.sku.casePack} units/case · {plan.sku.shelfLifeDays}-day shelf life · {pkr(plan.sku.price)}/unit</p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Choose a product">
            {FMCG_SKUS.map(s => (
              <button key={s.id} type="button" role="tab" aria-selected={s.id === whatIf.skuId} onClick={() => selectSku(s.id)} className={`rounded-lg border px-3 py-1.5 text-xs transition ${s.id === whatIf.skuId ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-50' : 'border-white/10 text-white/60 hover:bg-white/5'}`}>{s.name.split(' ').slice(0, 2).join(' ')}</button>
            ))}
          </div>
        </div>

        {/* KPI cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
          <Kpi label="Forecast · next 7 days" value={fmt(fc7)} sub={`next 28 days: ${fmt(fc28)} units`} />
          <Kpi label="Reorder point" value={fmt(plan.reorderPoint)} sub={`μ_L ${fmt(plan.muL)} + SS ${fmt(plan.safetyStock)}`} />
          <Kpi label="Safety stock" value={fmt(plan.safetyStock)} sub={`z = ${plan.z} at ${pct(whatIf.serviceLevel, 1)} service`} />
          <Kpi label="Suggested order" value={fmt(plan.orderQty)} sub={`${plan.cases} cases · order-up-to ${fmt(plan.orderUpTo)}`} />
          <Kpi label="Days of cover" value={plan.daysOfCover.toFixed(1)} sub={`inventory position ${fmt(plan.inventoryPosition)} units`} />
          <Kpi label="Replenishment Score" value={plan.score.toFixed(1)} sub={`${plan.band.label} · 0–100`} tone={bandTone} />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/[.03] p-3">
            <p className="text-[10px] uppercase tracking-[.16em] text-white/45">Stockout risk in lead time</p>
            <p className="mt-1 text-lg font-semibold" style={{ color: plan.stockoutRisk > 0.2 ? '#ffab7a' : plan.stockoutRisk > 0.05 ? '#f2d27a' : '#7fe0b0' }}>{pct(plan.stockoutRisk)}</p>
            <p className="text-[11px] leading-4 text-white/45">P(demand over {whatIf.leadTimeDays} d exceeds inventory position {fmt(plan.inventoryPosition)})</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="text-[10px] uppercase tracking-[.16em] text-white/45">Overstock / expiry risk</p>
            <p className="mt-1 text-lg font-semibold" style={{ color: plan.expiryRisk > 0.25 ? '#ffab7a' : plan.expiryRisk > 0.1 ? '#f2d27a' : '#7fe0b0' }}>{pct(plan.expiryRisk)}</p>
            <p className="text-[11px] leading-4 text-white/45">P(shelf-life demand below on-hand {fmt(whatIf.onHand)}) · excess above S: {fmt(plan.excess)} units</p>
          </div>
          <div className="ns-decision" data-float="decision" role="note" aria-label="Recommended action">
            <p className="ns-decision-kicker"><span className="ns-decision-signal" aria-hidden="true" />Recommended action</p>
            <p className="ns-decision-text">{plan.recommendation}</p>
          </div>
        </div>
      </div>

      {/* Charts + controls */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(260px,1fr)]">
        <div className="space-y-5">
          <Card title="Demand history & probabilistic forecast" subtitle={`Model: ${MODEL_LABELS[plan.model]}${plan.modelChosenByBacktest ? ' (chosen automatically by backtest)' : ' (manually selected)'}. The shaded band is the 95% predictive interval σ_t = σ̂·√(1 + xᵀ(XᵀX + λI)⁻¹x).`}
            right={<div className="flex gap-1.5">{([21, 35, 56] as const).map(h => <button key={h} type="button" onClick={() => setHorizon(h)} className={`rounded-md border px-2.5 py-1 text-[11px] ${horizon === h ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-50' : 'border-white/10 text-white/55 hover:bg-white/5'}`}>{h} d</button>)}</div>}>
            <DemandChart plan={plan} history={history} horizon={horizon} />
          </Card>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card title="Weekly demand plan" subtitle="Daily forecasts summed per Mon–Sun week; whiskers are 95% intervals (variances add because daily errors are treated as independent).">
              <WeeklyBars plan={plan} />
            </Card>
            <Card title="Inventory projection" subtitle="On-hand stock after today's order arrives on the lead-time day, drawn against the reorder point and order-up-to level.">
              <StockChart plan={plan} />
            </Card>
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
          <div className="flex items-center justify-between"><h3 className="text-lg font-semibold text-white">What-if controls</h3><button type="button" onClick={() => setWhatIf(defaultWhatIf(whatIf.skuId))} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5">Reset</button></div>
          <p className="mt-1 text-xs leading-5 text-white/50">Every change re-runs the forecast, the backtest, the inventory equations, the risk estimates and the score.</p>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="flex items-baseline justify-between text-sm text-white/75"><span>Cycle service level target</span><strong className="font-mono text-cyan-100">{pct(whatIf.serviceLevel, 1)} · z = {zForService(whatIf.serviceLevel)}</strong></span>
              <select value={whatIf.serviceLevel} onChange={e => set({ serviceLevel: Number(e.target.value) })} className="mt-2 w-full rounded-lg border border-white/15 bg-[#0a141d] px-3 py-2 text-sm text-white" aria-label="Cycle service level target">
                {[0.9, 0.95, 0.975, 0.99].map(v => <option key={v} value={v}>{pct(v, 1)} service level</option>)}
              </select>
            </label>
            <Slider label="Supplier lead time" value={whatIf.leadTimeDays} min={0} max={14} step={1} display={`${whatIf.leadTimeDays} days`} onChange={v => set({ leadTimeDays: v })} hint="Longer lead time raises μ_L, σ_L, safety stock and the reorder point." />
            <Slider label="Review period" value={whatIf.reviewPeriodDays} min={1} max={14} step={1} display={`${whatIf.reviewPeriodDays} days`} onChange={v => set({ reviewPeriodDays: v })} hint="Order-up-to level covers lead time + review period." />
            <Slider label="On-hand stock" value={whatIf.onHand} min={0} max={Math.max(plan.sku.casePack * 10, Math.round(plan.orderUpTo * 2.2))} step={1} display={`${fmt(whatIf.onHand)} units`} onChange={v => set({ onHand: v })} />
            <Slider label="On-order (already in transit)" value={whatIf.onOrder} min={0} max={Math.round(plan.orderUpTo)} step={plan.sku.casePack} display={`${fmt(whatIf.onOrder)} units`} onChange={v => set({ onOrder: v })} />
            <Slider label="Future promo uplift" value={whatIf.promoUplift} min={0} max={0.6} step={0.01} display={pct(whatIf.promoUplift, 0)} onChange={v => set({ promoUplift: v })} hint={`Historical uplift for this SKU is ${pct(plan.sku.promoUplift, 0)}; changing it rescales future promo days only.`} />
            <Slider label="Demand shift" value={whatIf.demandShift} min={-0.25} max={0.25} step={0.01} display={`${whatIf.demandShift >= 0 ? '+' : ''}${pct(whatIf.demandShift, 0)}`} onChange={v => set({ demandShift: v })} hint="A planned distribution gain or loss applied to the whole forecast." />
            <Slider label="Demand volatility multiplier" value={whatIf.volatility} min={0.5} max={2} step={0.05} display={`×${whatIf.volatility.toFixed(2)}`} onChange={v => set({ volatility: v })} hint="Scales forecast uncertainty σ — and therefore safety stock, risks and score." />
            <label className="block">
              <span className="text-sm text-white/75">Forecast model</span>
              <select value={whatIf.model} onChange={e => set({ model: e.target.value as ModelId | 'auto' })} className="mt-2 w-full rounded-lg border border-white/15 bg-[#0a141d] px-3 py-2 text-sm text-white" aria-label="Forecast model">
                <option value="auto">Auto — lowest backtest WAPE ({MODEL_LABELS[plan.backtests.reduce((a, b) => (b.wape < a.wape ? b : a)).model]})</option>
                {MODEL_IDS.map(m => <option key={m} value={m}>{MODEL_LABELS[m]}</option>)}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Score + model comparison */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Replenishment Score decomposition" subtitle="RHS = 100 × [0.40·(1 − P_stockout) + 0.25·(1 − min(1, excess/S)) + 0.20·(1 − P_expiry) + 0.15·(1 − min(1, WAPE))]. Each part lies in [0, 1], so the score is bounded in [0, 100].">
          <div className="flex items-center gap-5">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4" style={{ borderColor: bandTone }}>
              <div className="text-center"><div className="text-2xl font-semibold text-white">{plan.score.toFixed(1)}</div><div className="text-[10px] uppercase tracking-wider" style={{ color: bandTone }}>{plan.band.label}</div></div>
            </div>
            <div className="flex-1 space-y-2.5">
              {parts.map(p => (
                <div key={p.key}>
                  <div className="flex justify-between text-xs text-white/65"><span>{p.label} <span className="text-white/35">· weight {p.weight.toFixed(2)}</span></span><span className="font-mono text-white/80">{p.value.toFixed(3)}</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, p.value)) * 100}%`, background: p.value > 0.9 ? '#7fe0b0' : p.value > 0.75 ? '#f2d27a' : '#ff9a7a' }} /></div>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 text-xs leading-5 text-white/50">Bands: Healthy ≥ 95 · Watch ≥ 85 · At risk ≥ 70 · Critical &lt; 70. Excess value above the order-up-to level: {pkr(plan.excessValue)}.</p>
        </Card>

        <Card title="Forecast model comparison" subtitle="Rolling-origin backtest: each model is fitted on the first 308 days and scored on the final 56 days. WAPE = Σ|y − ŷ| / Σy; bias = Σ(ŷ − y) / Σy.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead><tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45"><th className="py-2 font-medium">Model</th><th className="py-2 text-right font-medium">WAPE</th><th className="py-2 text-right font-medium">MAE</th><th className="py-2 text-right font-medium">RMSE</th><th className="py-2 text-right font-medium">Bias</th></tr></thead>
              <tbody>
                {plan.backtests.map(b => (
                  <tr key={b.model} className={`border-b border-white/5 ${b.model === plan.model ? 'text-white' : 'text-white/60'}`}>
                    <td className="py-2 pr-2">{MODEL_LABELS[b.model]}{b.model === plan.model && <span className="ml-2 rounded bg-cyan-300/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-cyan-100">in use</span>}</td>
                    <td className="py-2 text-right font-mono">{pct(b.wape)}</td><td className="py-2 text-right font-mono">{b.mae.toFixed(1)}</td><td className="py-2 text-right font-mono">{b.rmse.toFixed(1)}</td><td className="py-2 text-right font-mono">{b.bias >= 0 ? '+' : ''}{pct(b.bias)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs leading-5 text-white/50">Harmonic regression can use promo and holiday flags; Holt–Winters only sees the weekly cycle; seasonal naive simply repeats the value from seven days earlier, so it copies a promotion week into the next one.</p>
        </Card>
      </div>

      {/* Portfolio table */}
      <Card title="Portfolio view — all six food SKUs under the same policy" subtitle="Click a row to load that product into the control tower. Policy settings (service level, lead time, review period, demand shift, volatility, model) are shared; each SKU keeps its own stock position and promo baseline.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead><tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45"><th className="py-2 font-medium">SKU</th><th className="py-2 text-right font-medium">7-day forecast</th><th className="py-2 text-right font-medium">Reorder point</th><th className="py-2 text-right font-medium">On hand</th><th className="py-2 text-right font-medium">Suggested order</th><th className="py-2 text-right font-medium">Stockout risk</th><th className="py-2 text-right font-medium">Expiry risk</th><th className="py-2 text-right font-medium">Score</th></tr></thead>
            <tbody>
              {portfolio.map(p => {
                const tone = TONE[p.band.tone], active = p.sku.id === whatIf.skuId
                return (
                  <tr key={p.sku.id} onClick={() => selectSku(p.sku.id)} className={`cursor-pointer border-b border-white/5 transition hover:bg-white/[.04] ${active ? 'bg-cyan-300/[.07]' : ''}`}>
                    <td className="py-2 pr-3"><span className="font-medium text-white/90">{p.sku.name}</span><span className="block text-[11px] text-white/40">{p.sku.category}</span></td>
                    <td className="py-2 text-right font-mono text-white/80">{fmt(p.forecast.points.slice(0, 7).reduce((s, x) => s + x.mean, 0))}</td>
                    <td className="py-2 text-right font-mono text-white/80">{fmt(p.reorderPoint)}</td>
                    <td className="py-2 text-right font-mono text-white/80">{fmt(p.whatIf.onHand)}</td>
                    <td className="py-2 text-right font-mono text-white/80">{fmt(p.orderQty)} <span className="text-white/40">({p.cases})</span></td>
                    <td className="py-2 text-right font-mono" style={{ color: p.stockoutRisk > 0.2 ? '#ffab7a' : p.stockoutRisk > 0.05 ? '#f2d27a' : '#7fe0b0' }}>{pct(p.stockoutRisk)}</td>
                    <td className="py-2 text-right font-mono" style={{ color: p.expiryRisk > 0.25 ? '#ffab7a' : p.expiryRisk > 0.1 ? '#f2d27a' : '#7fe0b0' }}>{pct(p.expiryRisk)}</td>
                    <td className="py-2 text-right"><span className="rounded-md px-2 py-0.5 font-mono text-xs" style={{ color: tone, background: tone + '1f' }}>{p.score.toFixed(1)} · {p.band.label}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Insights + weekly table */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Business insights" subtitle="Generated from the current scenario — change a control and the reading changes.">
          <ul className="space-y-2.5 text-sm leading-6 text-white/70">
            <li><b className="text-white/90">Replenish:</b> {plan.recommendation}</li>
            <li><b className="text-white/90">Risk:</b> stockout risk during the {whatIf.leadTimeDays}-day lead time is {pct(plan.stockoutRisk)}; expiry risk is {pct(plan.expiryRisk)}. {whatIf.leadTimeDays === 0 ? 'With zero lead time an order arrives today, so no lead-time buffer is required.' : `Safety stock of ${fmt(plan.safetyStock)} units protects a ${pct(whatIf.serviceLevel, 1)} cycle service level.`}</li>
            <li><b className="text-white/90">Peak demand:</b> week of {peakWeek.label} is the busiest at {fmt(peakWeek.mean)} units (95% range {fmt(peakWeek.lo95)}–{fmt(peakWeek.hi95)}), with {peakWeek.promoDays} promo day{peakWeek.promoDays === 1 ? '' : 's'}.</li>
            <li><b className="text-white/90">Promotions:</b> {plan.forecast.points.filter(p => p.promo).length} promo days fall in the next 84 days; {plan.promoDaysInLeadTime} inside the lead time. The forecast uses a {pct(whatIf.promoUplift, 0)} uplift on those days{Math.abs(promoUpliftUnits) > 0.5 ? ` (about ${fmt(promoUpliftUnits)} extra units over the horizon)` : ''}.</li>
            <li><b className="text-white/90">Model:</b> {MODEL_LABELS[plan.model]} with backtest WAPE {pct(plan.wape)} and bias {(plan.backtests.find(b => b.model === plan.model)?.bias ?? 0) >= 0 ? '+' : ''}{pct(plan.backtests.find(b => b.model === plan.model)?.bias ?? 0)}. Accuracy contributes {(plan.parts.accuracy * SCORE_WEIGHTS.accuracy * 100).toFixed(1)} of the 100 score points.</li>
            <li><b className="text-white/90">Capital:</b> {plan.excess > 0 ? `${fmt(plan.excess)} units (${pkr(plan.excessValue)}) sit above the order-up-to level — excess stock reduces the score through the efficiency term.` : `Inventory position ${fmt(plan.inventoryPosition)} is within the order-up-to level ${fmt(plan.orderUpTo)}; no excess capital is tied up.`}</li>
          </ul>
        </Card>

        <Card title="Weekly demand plan (table)" subtitle="Same numbers as the weekly chart; promo and holiday days are counted from the trade calendar.">
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-[#0b1620]"><tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45"><th className="py-2 font-medium">Week of</th><th className="py-2 text-right font-medium">Forecast</th><th className="py-2 text-right font-medium">95% interval</th><th className="py-2 text-right font-medium">Promo days</th></tr></thead>
              <tbody>
                {plan.weekly.map(w => (
                  <tr key={w.iso} className="border-b border-white/5 text-white/75">
                    <td className="py-1.5 font-mono text-xs">{w.iso}{w.holidayDays > 0 && <span className="ml-2 text-[10px] text-amber-200/80">holiday</span>}</td>
                    <td className="py-1.5 text-right font-mono">{fmt(w.mean)}</td>
                    <td className="py-1.5 text-right font-mono text-white/50">{fmt(w.lo95)}–{fmt(w.hi95)}</td>
                    <td className="py-1.5 text-right font-mono">{w.promoDays}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Method */}
      <Card title="Method and formulas" subtitle="Everything above is computed in the browser from the seeded history; no result is stored or hard-coded.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#080d14] p-4 font-mono text-[12px] leading-6 text-cyan-100">
            <div>ŷ_t = β₀ + β₁·t + Σₖ₌₁² [aₖ sin(2πkt/7) + bₖ cos(2πkt/7)]</div>
            <div className="pl-10">+ Σₖ₌₁² [cₖ sin(2πkt/365.25) + dₖ cos(2πkt/365.25)]</div>
            <div className="pl-10">+ β_p·promo_t + β_h·holiday_t</div>
            <div className="mt-2">σ̂ = √(Σeₜ² / (n − p)),  ŝ_t = σ̂·√(1 + xₜᵀ(XᵀX + λI)⁻¹xₜ)</div>
            <div className="mt-2">SS = z_α·σ_L,  ROP = μ_L + SS</div>
            <div>S = μ_(L+R) + z_α·σ_(L+R),  Q = ⌈(S − IP)⁺ / pack⌉·pack</div>
            <div className="mt-2">P_stockout = 1 − Φ((IP − μ_L)/σ_L)</div>
            <div>P_expiry = Φ((on-hand − μ_shelf)/σ_shelf)</div>
          </div>
          <div className="text-sm leading-6 text-white/65">
            <p><b className="text-white/90">Why these pieces.</b> μ_L = Σ f_d for d = 1…L is the expected demand over the supplier lead time and σ_L = √(Σ σ_d²) its standard deviation; the safety factor z_α is the (service-level) quantile of the standard normal, e.g. z = 1.645 at 95%. The reorder point triggers an order before the lead-time demand is likely to exhaust stock; the order-up-to level covers the lead time plus the review period, and the order quantity is rounded up to whole cases.</p>
            <p className="mt-2"><b className="text-white/90">Risk estimates.</b> Stockout risk is the normal tail probability that lead-time demand exceeds the inventory position. Expiry risk is the probability that demand over the remaining shelf-life window is smaller than the stock physically on hand — the overstock failure mode that matters most for chilled food.</p>
            <p className="mt-2"><b className="text-white/90">Score.</b> The Replenishment Score trades four bounded quantities: service (weight {SCORE_WEIGHTS.service}), inventory efficiency ({SCORE_WEIGHTS.efficiency}), freshness ({SCORE_WEIGHTS.freshness}) and forecast accuracy ({SCORE_WEIGHTS.accuracy}). Weights sum to one, so the score is a weighted average on a 0–100 scale — easy to audit and to change if a business values waste or service differently.</p>
            <p className="mt-2 text-xs text-white/45">All data is synthetic and seeded for teaching. A real deployment would re-estimate the models on live sales, include lost-sales censoring, supplier reliability and promotional calendars, and monitor forecast drift.</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-white/40">Current scenario summary: lead time {whatIf.leadTimeDays} d · review {whatIf.reviewPeriodDays} d · service {pct(whatIf.serviceLevel, 1)} (z = {plan.z}) · promo {pct(whatIf.promoUplift, 0)} · shift {whatIf.demandShift >= 0 ? '+' : ''}{pct(whatIf.demandShift, 0)} · volatility ×{whatIf.volatility.toFixed(2)} · on hand {fmt(whatIf.onHand)} · on order {fmt(whatIf.onOrder)} · band {bandLabels[plan.band.tone]}.</p>
      </Card>
    </section>
  )
}

// Keep the aggregator import exercised so the module's weekly/monthly helpers stay tree-shake safe in tests.
export const fmcgBucketLabels = (plan: ReplenishmentPlan) => aggregate(plan.forecast.points, 'month').map(b => b.label)
