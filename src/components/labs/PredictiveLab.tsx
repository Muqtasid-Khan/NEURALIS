import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import {
  DEGRADED_WEAR, SENSORS, UNITS, defaultWhatIf, planMaintenance, unitById,
  type MaintenancePlan, type WhatIf,
} from '../../ml/predictive'

const ACCENT = '#7fe3f0'
const TONE: Record<string, string> = { good: '#7fe0b0', watch: '#f2d27a', risk: '#ffab7a', critical: '#ff7d7d' }
const money = (v: number) => 'Rs ' + Math.round(v).toLocaleString('en-US')
const pct = (v: number, d = 0) => (v * 100).toFixed(d) + '%'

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

function HealthChart({ plan }: { plan: MaintenancePlan }) {
  const W = 680, H = 210, L = 40, R = 12, T = 12, B = 26
  const series = plan.series
  const n = series.length
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, n - 1)
  const y = (v: number) => T + (1 - v / 100) * (H - T - B)
  const line = series.map((r, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(r.health).toFixed(1)}`).join(' ')
  const flagged = series.filter(r => r.anomaly)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Health index history with anomaly flags" className="w-full">
      <rect x={L} y={y(100)} width={W - L - R} height={y(50) - y(100)} fill="#7fe0b0" opacity=".05" />
      <rect x={L} y={y(50)} width={W - L - R} height={y(0) - y(50)} fill="#ffab7a" opacity=".06" />
      {[0, 25, 50, 75, 100].map(v => <g key={v}><line x1={L} y1={y(v)} x2={W - R} y2={y(v)} stroke="#ffffff" strokeOpacity=".07" /><text x={L - 6} y={y(v) + 3} textAnchor="end" fontSize="9" fill="#8fa3b3">{v}</text></g>)}
      <line x1={L} y1={y(50)} x2={W - R} y2={y(50)} stroke="#f2d27a" strokeDasharray="4 4" strokeOpacity=".55" />
      <text x={L + 4} y={y(50) - 4} fontSize="9" fill="#f2d27a">watch zone below 50</text>
      <path className="ns-series-line" pathLength={1} d={line} fill="none" stroke={ACCENT} strokeWidth="2" />
      {flagged.map((r, k) => <circle key={r.day} className="ns-dot" style={{ '--j': Math.min(30, k) } as CSSProperties} cx={x(r.day)} cy={y(r.health)} r="2.6" fill="#ffab7a"><title>{`Day ${r.day}: anomaly z = ${r.z.toFixed(1)}`}</title></circle>)}
      <text x={L} y={H - 8} fontSize="9" fill="#8fa3b3">health index HI(t) = 100·(1 − D(t)/D_fail) · orange dots = anomaly alerts · day {series[0].day} → {series[n - 1].day}</text>
    </svg>
  )
}

function RulChart({ plan }: { plan: MaintenancePlan }) {
  const W = 680, H = 210, L = 44, R = 14, T = 12, B = 26
  const series = plan.series
  const now = series[series.length - 1].day
  const rul = plan.rul
  const extra = rul.reliable && Number.isFinite(rul.rul) ? Math.ceil(rul.rul) + 10 : 30
  const end = now + extra
  const maxY = Math.max(plan.whatIf.dFail * 1.3, ...series.map(r => r.degradation)) * 1.05
  const x = (d: number) => L + ((d) * (W - L - R)) / Math.max(1, end)
  const y = (v: number) => T + (1 - v / maxY) * (H - T - B)
  const hist = series.map((r, i) => `${i === 0 ? 'M' : 'L'}${x(r.day).toFixed(1)},${y(r.degradation).toFixed(1)}`).join(' ')
  const t = rul.trend
  const fitDays: number[] = []
  for (let d = Math.max(0, now - t.window + 1); d <= end; d++) fitDays.push(d)
  const fitLine = fitDays.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(d).toFixed(1)},${y(Math.min(maxY, Math.exp(t.intercept + t.slope * d))).toFixed(1)}`).join(' ')
  const tFail = Number.isFinite(rul.rul) && rul.reliable ? (Math.log(plan.whatIf.dFail) - t.intercept) / t.slope : null
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Degradation index with fitted exponential trend and projected failure threshold" className="w-full">
      {[0, 0.5, 1].map(k => <g key={k}><line x1={L} y1={y(maxY * k)} x2={W - R} y2={y(maxY * k)} stroke="#ffffff" strokeOpacity=".07" /><text x={L - 6} y={y(maxY * k) + 3} textAnchor="end" fontSize="9" fill="#8fa3b3">{(maxY * k).toFixed(1)}</text></g>)}
      <line x1={L} y1={y(plan.whatIf.dFail)} x2={W - R} y2={y(plan.whatIf.dFail)} stroke="#ffab7a" strokeDasharray="5 4" strokeWidth="1.2" />
      <text x={L + 4} y={y(plan.whatIf.dFail) - 4} fontSize="9" fill="#ffab7a">failure threshold D_fail = {plan.whatIf.dFail.toFixed(2)}</text>
      <line x1={x(now)} y1={T} x2={x(now)} y2={H - B} stroke="#ffffff" strokeOpacity=".3" strokeDasharray="3 3" />
      <text x={x(now) - 4} y={T + 10} textAnchor="end" fontSize="9" fill="#c8d6e2">today (day {now})</text>
      <path d={fitLine} fill="none" stroke="#f2d27a" strokeWidth="1.6" strokeDasharray="5 4" />
      <path className="ns-series-line" pathLength={1} d={hist} fill="none" stroke={ACCENT} strokeWidth="2" />
      {tFail !== null && tFail <= end && <g>
        <circle cx={x(tFail)} cy={y(plan.whatIf.dFail)} r="4" fill="#ffab7a" />
        <text x={Math.min(W - R - 4, x(tFail) + 6)} y={y(plan.whatIf.dFail) + 14} textAnchor="end" fontSize="9" fill="#ffab7a">projected crossing · RUL {rul.rul.toFixed(1)} d</text>
      </g>}
      <text x={L} y={H - 8} fontSize="9" fill="#8fa3b3">degradation index D(t) (solid) · fitted ln D = a + b·t (dashed) · b = {t.slope.toFixed(4)}/day · R² = {t.r2.toFixed(2)}</text>
    </svg>
  )
}

function CostChart({ plan }: { plan: MaintenancePlan }) {
  const W = 680, H = 210, L = 52, R = 14, T = 12, B = 26
  const d = plan.decision
  const maxY = Math.max(...d.curve.map(c => c.costPerDay), d.runToFailureCostPerDay) * 1.06
  const x = (k: number) => L + (k * (W - L - R)) / Math.max(1, d.horizon)
  const y = (v: number) => T + (1 - v / maxY) * (H - T - B)
  const line = d.curve.map(c => `${c.day === 0 ? 'M' : 'L'}${x(c.day).toFixed(1)},${y(c.costPerDay).toFixed(1)}`).join(' ')
  const opt = d.curve[d.optimalDay]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Expected cost per operating day against the maintenance day" className="w-full">
      {[0.25, 0.5, 0.75, 1].map(k => <g key={k}><line x1={L} y1={y(maxY * k)} x2={W - R} y2={y(maxY * k)} stroke="#ffffff" strokeOpacity=".07" /><text x={L - 6} y={y(maxY * k) + 3} textAnchor="end" fontSize="9" fill="#8fa3b3">{Math.round(maxY * k / 1000)}k</text></g>)}
      {d.deferOnly ? <text x={(L + W) / 2} y={H / 2} textAnchor="middle" fontSize="11" fill="#9fb2c2">No wear trend detected — every day of deferral is cheaper.</text> : <>
        <line x1={L} y1={y(d.runToFailureCostPerDay)} x2={W - R} y2={y(d.runToFailureCostPerDay)} stroke="#ffab7a" strokeDasharray="5 4" strokeWidth="1.2" />
        <text x={W - R} y={y(d.runToFailureCostPerDay) - 5} textAnchor="end" fontSize="9" fill="#ffab7a">run-to-failure {money(d.runToFailureCostPerDay)}/day</text>
        <path className="ns-series-line" pathLength={1} d={line} fill="none" stroke={ACCENT} strokeWidth="2.2" />
        {opt && <g>
          <line x1={x(opt.day)} y1={T} x2={x(opt.day)} y2={H - B} stroke="#7fe0b0" strokeOpacity=".5" strokeDasharray="3 3" />
          <circle className="ns-dot" style={{ '--j': 8 } as CSSProperties} cx={x(opt.day)} cy={y(opt.costPerDay)} r="4.5" fill="#7fe0b0" />
          <text x={Math.min(W - R, x(opt.day) + 8)} y={T + 12} fontSize="9" fill="#7fe0b0">optimal day {opt.day} · {money(opt.costPerDay)}/day</text>
        </g>}
      </>}
      <text x={L} y={H - 8} fontSize="9" fill="#8fa3b3">expected cost per operating day R(k) = [C_pm·P(RUL≥k) + C_fail·P(RUL&lt;k)] / [E[min(RUL,k)] + downtime] · intervention day k = 0 … {d.horizon}</text>
    </svg>
  )
}

/* ------------------------------------------------------------------ lab */

export default function PredictiveLab() {
  const [whatIf, setWhatIf] = useState<WhatIf>(() => defaultWhatIf('P-102'))
  const plan = useMemo(() => planMaintenance(whatIf), [whatIf])
  const set = (patch: Partial<WhatIf>) => setWhatIf(w => ({ ...w, ...patch }))
  // Fleet view: the same policy and cost assumptions applied to every pump.
  const fleet = useMemo(() => UNITS.map(u => planMaintenance({
    ...defaultWhatIf(u.id), zThreshold: whatIf.zThreshold, window: whatIf.window, dFail: whatIf.dFail,
    preventiveCost: whatIf.preventiveCost, failureCost: whatIf.failureCost, loadAdjust: whatIf.loadAdjust,
    gainScale: whatIf.gainScale, noiseScale: whatIf.noiseScale,
  })), [whatIf])
  const bandTone = TONE[plan.riskBand.tone]
  const rulText = plan.rul.reliable && Number.isFinite(plan.rul.rul) ? `${plan.rul.rul.toFixed(1)} d` : 'No trend'
  const rulSub = plan.rul.reliable && Number.isFinite(plan.rul.rul) ? `80% interval ${plan.rul.lo.toFixed(0)}–${plan.rul.hi.toFixed(0)} d · hidden truth ${plan.trueRul.toFixed(1)} d` : 'Wear trend not significant in this window'
  const warningDay = plan.series.find(r => r.health < 50)?.day

  return (
    <section className="space-y-5" data-lab="interactive" aria-label="Predictive maintenance intelligence laboratory">
      <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
        <p className="text-xs uppercase tracking-[.2em] text-white/50">Predictive maintenance · condition monitoring & RUL decision</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold text-white">{plan.unit.name} <span className="text-sm font-normal text-white/45">· {plan.unit.service}</span></h3>
            <p className="mt-1 text-sm text-white/60">Synthetic daily telemetry: {SENSORS.map(s => s.label.toLowerCase()).join(', ')} · {plan.series.length} days · failure day hidden from the model</p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Choose a pump">
            {UNITS.map(u => (
              <button key={u.id} type="button" role="tab" aria-selected={u.id === whatIf.unitId} onClick={() => set({ unitId: u.id })} className={`rounded-lg border px-3 py-1.5 text-xs transition ${u.id === whatIf.unitId ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-50' : 'border-white/10 text-white/60 hover:bg-white/5'}`}>{u.id}</button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Health index" value={plan.healthNow.toFixed(0)} sub={`D = ${plan.degradationNow.toFixed(2)} of ${whatIf.dFail.toFixed(2)} failure threshold`} tone={plan.healthNow < 30 ? '#ffab7a' : plan.healthNow < 60 ? '#f2d27a' : '#7fe0b0'} />
          <Kpi label="Estimated RUL" value={rulText} sub={rulSub} tone={bandTone} />
          <Kpi label="Risk band" value={plan.riskBand.label} sub={`conservative RUL ${plan.rul.reliable ? Math.max(0, plan.rul.rul - 1.2816 * plan.rul.sigma).toFixed(0) + ' d' : '—'}`} tone={bandTone} />
          <Kpi label="Optimal maintenance day" value={plan.decision.deferOnly ? 'Defer' : `+${plan.decision.optimalDay} d`} sub={plan.decision.deferOnly ? 'no wear trend' : `expected cost ${money(plan.decision.expectedCostAtOptimal)}`} />
          <Kpi label="Cost per operating day" value={plan.decision.deferOnly ? '—' : money(plan.decision.optimalCostPerDay)} sub={plan.decision.deferOnly ? 'routine monitoring' : `run-to-failure ${money(plan.decision.runToFailureCostPerDay)}`} />
          <Kpi label="Anomaly alerts" value={`${plan.anomaly.flagged} d`} sub={`precision ${pct(plan.anomaly.precision)} · recall ${pct(plan.anomaly.recall)}`} />
        </div>
        <div className="ns-decision" data-float="decision" role="note" aria-label="Recommended action">
          <p className="ns-decision-kicker"><span className="ns-decision-signal" aria-hidden="true" />Recommended action</p>
          <p className="ns-decision-text">{plan.recommendation}</p>
        </div>
      </div>

      {/* Sensor cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {plan.sensorSummary.map(s => (
          <div key={s.key} className="rounded-xl border border-white/10 bg-black/20 p-4">
            <p className="text-[10px] uppercase tracking-[.16em] text-white/45">{s.label}</p>
            <p className="mt-1 text-lg font-semibold text-white">{s.latest.toFixed(2)} <span className="text-xs font-normal text-white/45">{s.unit}</span></p>
            <p className="text-[11px] text-white/50">healthy baseline {s.baseline} {s.unit} · 7-day mean vs first 14 days: <span style={{ color: s.changePct > 0.03 ? '#ffab7a' : '#7fe0b0' }}>{s.changePct >= 0 ? '+' : ''}{pct(s.changePct, 1)}</span></p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(4, Math.abs(s.deviation) * 55))}%`, background: s.deviation > 1 ? '#ffab7a' : s.deviation > 0.4 ? '#f2d27a' : '#7fe0b0' }} /></div>
            <p className="mt-1 text-[11px] text-white/45">normalised deviation {s.deviation >= 0 ? '+' : ''}{s.deviation.toFixed(2)} σ</p>
          </div>
        ))}
      </div>

      {/* Charts + controls */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(260px,1fr)]">
        <div className="space-y-5">
          <Card title="Condition monitoring: health index and anomaly alerts" subtitle="Health index HI(t) = 100·(1 − D(t)/D_fail) where D(t) = Σ w_k·max(0, d_k(t)) combines load-compensated, sign-corrected sensor deviations. Orange dots are days whose robust z-score against the healthy reference window exceeds the alert threshold.">
            <HealthChart plan={plan} />
          </Card>
          <Card title="Remaining useful life: exponential wear trend to the failure threshold" subtitle="A straight line is fitted to ln D(t) over the trailing window; extrapolating it to D_fail gives RUL = ln(D_fail / D_now) / b, and the slope standard error gives the 80% interval.">
            <RulChart plan={plan} />
          </Card>
          <Card title="Maintenance decision: expected cost per operating day" subtitle="Age-replacement policy: choosing intervention day k trades the preventive cost against the probability that the unit fails first. The minimum of R(k) is the recommended maintenance day.">
            <CostChart plan={plan} />
          </Card>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
          <div className="flex items-center justify-between"><h3 className="text-lg font-semibold text-white">What-if controls</h3><button type="button" onClick={() => setWhatIf(defaultWhatIf(whatIf.unitId))} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5">Reset</button></div>
          <p className="mt-1 text-xs leading-5 text-white/50">Each change re-scores the telemetry, refits the trend, re-estimates RUL and re-optimises the maintenance day.</p>
          <div className="mt-4 space-y-4">
            <Slider label="Anomaly alert threshold" value={whatIf.zThreshold} min={2} max={6} step={0.25} display={`z > ${whatIf.zThreshold.toFixed(2)}`} onChange={v => set({ zThreshold: v })} hint="Lower thresholds catch wear earlier but raise false alarms." />
            <Slider label="Trend window" value={whatIf.window} min={14} max={60} step={1} display={`${whatIf.window} days`} onChange={v => set({ window: v })} hint="Days of history used to fit ln D(t) = a + b·t." />
            <Slider label="Failure threshold D_fail" value={whatIf.dFail} min={0.8} max={1.3} step={0.01} display={whatIf.dFail.toFixed(2)} onChange={v => set({ dFail: v })} hint="Degradation index at which the unit is considered failed." />
            <Slider label="Preventive maintenance cost" value={whatIf.preventiveCost} min={10000} max={150000} step={5000} display={money(whatIf.preventiveCost)} onChange={v => set({ preventiveCost: v })} />
            <Slider label="Failure cost" value={whatIf.failureCost} min={100000} max={800000} step={10000} display={money(whatIf.failureCost)} onChange={v => set({ failureCost: v })} />
            <Slider label="Load normalisation" value={whatIf.loadAdjust} min={0} max={1} step={0.05} display={whatIf.loadAdjust.toFixed(2)} onChange={v => set({ loadAdjust: v })} hint="0 = raw readings; 1 = remove the full measured load effect before scoring deviations." />
            <Slider label="Sensor calibration gain" value={whatIf.gainScale} min={0.7} max={1.3} step={0.02} display={`×${whatIf.gainScale.toFixed(2)}`} onChange={v => set({ gainScale: v })} hint="Scales all sensor deviations — models a calibration offset or a different engineering scale." />
            <Slider label="Data quality (noise multiplier)" value={whatIf.noiseScale} min={0.5} max={2.5} step={0.05} display={`×${whatIf.noiseScale.toFixed(2)}`} onChange={v => set({ noiseScale: v })} hint="Scales the slope standard error, widening the RUL interval and the failure probability." />
          </div>
          <div className="mt-4 rounded-xl border border-white/10 bg-white/[.03] p-3 text-[11px] leading-5 text-white/55">
            <b className="text-white/80">First warning:</b> {warningDay !== undefined ? `health index crossed 50 on day ${warningDay}, ${plan.series.length - 1 - warningDay} days before today.` : 'health index has not fallen below 50 in the recorded window.'} The hidden truth marks a unit as degraded when wear exceeds {DEGRADED_WEAR} ({plan.series.filter(r => r.degraded).length} days in this record).
          </div>
        </div>
      </div>

      {/* Fleet table + anomaly scoring */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Fleet view — all four pumps under the same policy" subtitle="Click a row to load that pump. Policy settings and costs are shared so the comparison is like for like; each pump keeps its own telemetry and hidden failure day.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead><tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45"><th className="py-2 font-medium">Pump</th><th className="py-2 text-right font-medium">Health</th><th className="py-2 text-right font-medium">RUL estimate</th><th className="py-2 text-right font-medium">Optimal day</th><th className="py-2 text-right font-medium">Band</th></tr></thead>
              <tbody>
                {fleet.map(p => {
                  const tone = TONE[p.riskBand.tone]
                  return (
                    <tr key={p.unit.id} onClick={() => set({ unitId: p.unit.id })} className={`cursor-pointer border-b border-white/5 transition hover:bg-white/[.04] ${p.unit.id === whatIf.unitId ? 'bg-cyan-300/[.07]' : ''}`}>
                      <td className="py-2 pr-3"><span className="font-medium text-white/90">{p.unit.id}</span><span className="block text-[11px] text-white/40">{p.unit.service}</span></td>
                      <td className="py-2 text-right font-mono text-white/80">{p.healthNow.toFixed(0)}</td>
                      <td className="py-2 text-right font-mono text-white/80">{p.rul.reliable ? `${p.rul.rul.toFixed(1)} d` : 'No trend'}</td>
                      <td className="py-2 text-right font-mono text-white/80">{p.decision.deferOnly ? 'Defer' : `+${p.decision.optimalDay} d`}</td>
                      <td className="py-2 text-right"><span className="rounded-md px-2 py-0.5 text-xs" style={{ color: tone, background: tone + '1f' }}>{p.riskBand.label}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Anomaly detection score" subtitle="The robust z-score compares D(t) with the median and MAD of the healthy reference window (first 21 days). Ground truth: a day is degraded when the hidden wear exceeds 12% of the failure wear.">
          <div className="grid grid-cols-3 gap-3">
            <Kpi label="Precision" value={pct(plan.anomaly.precision)} sub={`${plan.anomaly.truePositives} true / ${plan.anomaly.falsePositives} false`} />
            <Kpi label="Recall" value={pct(plan.anomaly.recall)} sub={`${plan.anomaly.falseNegatives} degraded days missed`} />
            <Kpi label="F1" value={plan.anomaly.f1.toFixed(2)} sub={`${plan.anomaly.flagged} days flagged`} />
          </div>
          <p className="mt-3 text-xs leading-5 text-white/55">Raising the threshold trades recall for precision: fewer false alarms, but the first alert arrives later. The cost-optimal maintenance day is driven by the RUL estimate and its uncertainty, not by single alerts.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/45"><th className="py-2 font-medium">Threshold z</th><th className="py-2 text-right font-medium">Flagged days</th><th className="py-2 text-right font-medium">Precision</th><th className="py-2 text-right font-medium">Recall</th></tr></thead>
              <tbody>
                {[2.5, 3.5, 4.5, 6].map(z => {
                  const p = planMaintenance({ ...whatIf, zThreshold: z })
                  return <tr key={z} className={`border-b border-white/5 ${Math.abs(z - whatIf.zThreshold) < 0.01 ? 'text-white' : 'text-white/60'}`}><td className="py-1.5 font-mono">{z.toFixed(1)}</td><td className="py-1.5 text-right font-mono">{p.anomaly.flagged}</td><td className="py-1.5 text-right font-mono">{pct(p.anomaly.precision)}</td><td className="py-1.5 text-right font-mono">{pct(p.anomaly.recall)}</td></tr>
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Method */}
      <Card title="Method and formulas" subtitle="Telemetry, scoring, RUL estimation and the decision are recomputed in the browser from the seeded simulation on every change.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#080d14] p-4 font-mono text-[12px] leading-6 text-cyan-100">
            <div>d_k(t) = dir_k · (x_k(t) − load_k(t)) / s_k</div>
            <div>D(t) = Σ_k w_k · max(0, d_k(t)),   HI(t) = 100·(1 − D(t)/D_fail)</div>
            <div className="mt-2">z(t) = (D(t) − median(D_ref)) / (1.4826·MAD(D_ref))</div>
            <div className="mt-2">ln D(t) = a + b·t   (OLS over the trailing window)</div>
            <div>RUL = ln(D_fail / D_now) / b,   σ_RUL ≈ RUL · σ_b / b</div>
            <div className="mt-2">R(k) = [C_pm·P(RUL ≥ k) + C_fail·P(RUL &lt; k)]</div>
            <div className="pl-9">/ [E[min(RUL, k)] + d_pm·P(RUL ≥ k) + d_fail·P(RUL &lt; k)]</div>
            <div>k* = argmin_k R(k)</div>
          </div>
          <div className="text-sm leading-6 text-white/65">
            <p><b className="text-white/90">Sensors and health index.</b> Four sensors with different units are converted to dimensionless deviations from their healthy baselines using an engineering scale s_k; load compensation removes the measured operating-load effect, and the pressure sign is flipped so that every deviation means "worse". The weighted positive part forms the degradation index D(t); the health index rescales it so that 100 is as-new and 0 is the failure threshold.</p>
            <p className="mt-2"><b className="text-white/90">Anomaly detection.</b> A robust z-score against the first 21 days (median and MAD, scaled by 1.4826) needs no labels and is insensitive to a few noisy readings. On this simulation the hidden truth is the wear trajectory, so precision and recall can be measured honestly — in a real plant the ground truth would come from maintenance records.</p>
            <p className="mt-2"><b className="text-white/90">RUL.</b> Degradation grows exponentially, so ln D(t) is approximately linear in time. The OLS slope b and its standard error give RUL and an 80% interval; a flat or noisy window (R² ≤ 0.5) is reported as "no trend" instead of a false countdown.</p>
            <p className="mt-2"><b className="text-white/90">Decision.</b> The age-replacement rule (Barlow &amp; Hunter, 1960) picks the intervention day k that minimises expected cost per operating day, balancing preventive cost C_pm, failure cost C_fail and the downtime of each outcome. Because it uses the whole RUL distribution, higher uncertainty shifts the optimum earlier.</p>
            <p className="mt-2 text-xs text-white/45">The simulation is synthetic and seeded for teaching. A production system would add vibration spectra, oil analysis, operating regimes, censored histories from similar units, and periodic re-validation of RUL error against actual failures.</p>
          </div>
        </div>
      </Card>
    </section>
  )
}
