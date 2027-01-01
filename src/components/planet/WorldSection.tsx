import { useMemo, useState } from 'react'
import type { AtmosphereFamily } from '../../data/planetAtmospheres'
import { BIOMES, type BiomeId, type PlanetKind } from '../../data/biomes'
import { CLIMATE_DEFAULTS, KIND_LABEL, climateDefaults, climateModel, kelvinToC, type ClimateParams } from './climate'

const FAMILY_NOTE: Record<AtmosphereFamily, string> = {
  s: 'snow, ice crystals and diamond dust', r: 'rain, storm cells and sheet lightning', a: 'auroral curtains and vertical rays',
  m: 'freezing fog banks', d: 'wind-blown sand and dust sheets', l: 'pollen, fireflies and drifting leaves',
  w: 'jet-stream cloud bands or optical-fibre pulses', b: 'scanning beams and refracted light', p: 'sparks, embers, ash and heat shimmer',
  o: 'ice grains drifting out of the ring plane',
}

const STOPS: [number, [number, number, number]][] = [
  [100, [128, 160, 230]], [180, [140, 190, 228]], [240, [132, 186, 172]], [273, [176, 198, 140]],
  [295, [224, 190, 118]], [340, [222, 118, 74]], [460, [255, 96, 44]],
]
function tempColor(k: number) {
  if (k <= STOPS[0][0]) return `rgb(${STOPS[0][1].join(',')})`
  for (let i = 1; i < STOPS.length; i++) {
    if (k <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], t = (k - a) / (b - a)
      return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * t)).join(',')})`
    }
  }
  return `rgb(${STOPS[STOPS.length - 1][1].join(',')})`
}

const CX = 210, CY = 125, R = 94
const syLat = (lat: number) => CY - R * Math.sin((lat * Math.PI) / 180)

function Arrow({ y, dir, half }: { y: number; dir: 1 | -1; half: number }) {
  const x1 = CX - dir * half, x2 = CX + dir * half, hx = x2 - dir * 7
  return <g stroke="#ffffff" strokeOpacity=".62" strokeWidth="1.4" fill="none" strokeLinecap="round">
    <line x1={x1} y1={y} x2={x2} y2={y} />
    <polyline points={`${hx},${y - 4} ${x2},${y} ${hx},${y + 4}`} />
  </g>
}

export default function WorldSection({ biomeId, kind, weatherLabel, family, accent }: { biomeId: BiomeId; kind: PlanetKind; weatherLabel: string; family: AtmosphereFamily; accent: string }) {
  const biome = BIOMES[biomeId]
  const defaults = useMemo(() => climateDefaults(kind, biomeId), [kind, biomeId])
  const [params, setParams] = useState<ClimateParams>(defaults)
  const set = (k: keyof ClimateParams, v: number) => setParams(p => ({ ...p, [k]: v }))
  const m = useMemo(() => climateModel(params), [params])
  const modified = (Object.keys(defaults) as (keyof ClimateParams)[]).some(k => Math.abs(defaults[k] - params[k]) > 1e-6)
  const windRows: { lat: number; dir: 1 | -1 }[] = []
  if (m.cells === 1) { for (const s of [-1, 1]) { windRows.push({ lat: s * 22, dir: -1 }); windRows.push({ lat: s * 58, dir: -1 }) } }
  else {
    for (const s of [-1, 1]) {
      windRows.push({ lat: s * Math.max(10, m.hadley * 0.45), dir: -1 })
      windRows.push({ lat: s * Math.min(52, (m.hadley + 60) / 2), dir: 1 })
      windRows.push({ lat: s * 76, dir: -1 })
    }
  }
  const iceBands: [number, number][] = m.ice.state === 'global' ? [[-90, 90]] : m.ice.state === 'partial' && m.ice.lat !== null ? [[m.ice.lat, 90], [-90, -m.ice.lat]] : []
  const iceText = m.ice.state === 'global' ? 'global ice cover' : m.ice.state === 'none' ? 'ice-free' : `ice beyond ±${m.ice.lat!.toFixed(0)}°`
  return <section id="environment" className="pw-section">
    <div className="pw-section-head">
      <div><span className="pw-overline">02 / WORLD &amp; ATMOSPHERE</span><h2>{biome.label}</h2></div>
      <span className="pw-section-tag">{weatherLabel.toUpperCase()} · {KIND_LABEL[kind].toUpperCase()}</span>
    </div>
    <div className="pw-world-grid">
      <article className="pw-world-card" data-float="cosmic">
        <span className="pw-card-label">BIOME DOSSIER</span>
        <h3>{biome.label}</h3>
        <p className="pw-world-summary">{biome.summary}</p>
        <dl className="pw-world-facts">
          <div><dt>Atmosphere</dt><dd>{biome.atmosphere}</dd></div>
          <div><dt>Climate</dt><dd>{biome.climate}</dd></div>
          <div><dt>Signature phenomenon</dt><dd>{biome.phenomenon}</dd></div>
          <div><dt>Weather layer</dt><dd><b>{weatherLabel}</b> — {FAMILY_NOTE[family]}.</dd></div>
          <div><dt>Surface model</dt><dd>{KIND_LABEL[kind]} · biome {biome.index + 1} in the {kind} shader family</dd></div>
        </dl>
        <p className="pw-world-link"><b>WHY THIS WORLD FOR THIS TOPIC</b>{biome.link}</p>
      </article>
      <details className="pw-env"><summary>Explore this planet’s environment (an energy-balance climate model, separate from the lesson)</summary>
      <div className="pw-world-model" data-world-model={biomeId} data-float="chart">
        <div className="pw-visual-top"><span>CLIMATE RESPONSE MODEL</span><span>COMPUTED · ENERGY BALANCE</span></div>
        <svg viewBox="0 0 420 250" role="img" aria-label={`Climate model for ${biome.label}: mean surface temperature ${m.tSurface.toFixed(0)} kelvin`} className="pw-plot">
          <defs>
            <clipPath id="pw-world-disc"><circle cx={CX} cy={CY} r={R} /></clipPath>
            <radialGradient id="pw-world-shade" cx="34%" cy="30%" r="78%"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
          </defs>
          <rect x="0" y="0" width="420" height="250" fill="rgba(7,21,34,.35)" rx="10" />
          <g clipPath="url(#pw-world-disc)">
            {m.bands.map(b => <rect key={b.lat0} x={CX - R} y={syLat(b.lat1)} width={R * 2} height={Math.max(1, syLat(b.lat0) - syLat(b.lat1))} fill={tempColor(b.temp)} />)}
            {iceBands.map(([a, b]) => <rect key={`${a}-${b}`} x={CX - R} y={syLat(b)} width={R * 2} height={syLat(a) - syLat(b)} fill="#eef6ff" opacity=".62" />)}
            {windRows.map((w, i) => { const y = syLat(w.lat), half = Math.max(8, Math.sqrt(Math.max(0, R * R - (y - CY) ** 2)) - 16); return <Arrow key={i} y={y} dir={w.dir} half={half} /> })}
            <circle cx={CX} cy={CY} r={R} fill="url(#pw-world-shade)" />
          </g>
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(231,216,190,.45)" strokeWidth="1.2" />
          {[90, 60, 30, 0, -30, -60, -90].map(lat => <text key={lat} x={CX - R - 8} y={syLat(lat) + 3} textAnchor="end" fill="#8198a9" fontSize="7.5">{lat === 0 ? '0°' : `${Math.abs(lat)}°${lat > 0 ? 'N' : 'S'}`}</text>)}
          <g fill="#9fb3c2" fontSize="8" letterSpacing="1.2">
            <text x={CX + R + 14} y={CY - 26}>equator</text><text x={CX + R + 14} y={CY - 15} fill="#e9d9b8">{kelvinToC(m.tEquator).toFixed(0)}°C</text>
            <text x={CX + R + 14} y={CY + 20}>pole</text><text x={CX + R + 14} y={CY + 31} fill="#bcd5e6">{kelvinToC(m.tPole).toFixed(0)}°C</text>
            <text x={CX + R + 14} y={CY + 68} fill={accent}>wind</text><text x={CX + R + 14} y={CY + 79} fill="#e9d9b8">{m.wind.toFixed(0)} m/s</text>
          </g>
        </svg>
        <div className="pw-probe-controls pw-world-controls">
          <label><span>stellar flux (× Earth)</span><input type="range" min={0.05} max={2.5} step={0.05} value={params.flux} onChange={e => set('flux', Number(e.target.value))} /><output>{params.flux.toFixed(2)}</output></label>
          <label><span>albedo (reflectivity)</span><input type="range" min={0.05} max={0.7} step={0.01} value={params.albedo} onChange={e => set('albedo', Number(e.target.value))} /><output>{params.albedo.toFixed(2)}</output></label>
          <label><span>greenhouse warming (K)</span><input type="range" min={0} max={80} step={1} value={params.greenhouse} onChange={e => set('greenhouse', Number(e.target.value))} /><output>{params.greenhouse.toFixed(0)}</output></label>
          <label><span>internal heat (K)</span><input type="range" min={0} max={120} step={1} value={params.internal} onChange={e => set('internal', Number(e.target.value))} /><output>{params.internal.toFixed(0)}</output></label>
          <label><span>rotation period (h)</span><input type="range" min={6} max={240} step={2} value={params.rotation} onChange={e => set('rotation', Number(e.target.value))} /><output>{params.rotation.toFixed(0)}</output></label>
        </div>
        <dl className="pw-probe-metrics pw-world-metrics">
          <div><dt>mean surface temperature</dt><dd>{m.tSurface.toFixed(0)} K · {kelvinToC(m.tSurface).toFixed(1)} °C</dd></div>
          <div><dt>effective (no-greenhouse) temperature</dt><dd>{m.tEff.toFixed(0)} K</dd></div>
          <div><dt>pole-to-equator contrast</dt><dd>{m.contrast.toFixed(0)} K</dd></div>
          <div><dt>ice line</dt><dd>{iceText}</dd></div>
          <div><dt>circulation</dt><dd>{m.cells === 1 ? 'one Hadley cell per hemisphere' : 'three cells: Hadley, Ferrel, polar'} (Hadley ±{m.hadley.toFixed(0)}°)</dd></div>
          <div><dt>prevailing wind scale</dt><dd>{m.wind.toFixed(1)} m/s</dd></div>
        </dl>
        <p className="pw-visual-note">An illustrative one-dimensional energy-balance model: T̄ = 278.5 · S<sup>1/4</sup> · (1 − A)<sup>1/4</sup> + ΔT<sub>greenhouse</sub> + ΔT<sub>internal</sub>, with a rotation-dependent pole-to-equator contrast. Colours map the latitude bands to temperature and arrows show the wind belts implied by the circulation cells. It is a teaching model, not a general-circulation simulation.{modified && <> <button type="button" className="pw-probe-reset" onClick={() => setParams(defaults)}>Restore {biome.label} defaults</button></>}</p>
      </div>
      </details>
    </div>
  </section>
}
