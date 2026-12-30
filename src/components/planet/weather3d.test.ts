import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { BURST_MAX, createSim, heroWeatherPlan, seeded, stepSim } from './weather3d'
import { makeCloudMaterial, makeHalo, makePlanetMaterial } from '../../three/planets'

describe('heroWeatherPlan: planet-specific 3D weather selection', () => {
  it('maps each volumetric family to its phenomenon', () => {
    expect(heroWeatherPlan('dataset-repository', 'high', false, false)).toMatchObject({ mode: 'rain', lightning: false })
    expect(heroWeatherPlan('k-means', 'high', false, false)).toMatchObject({ mode: 'storm', lightning: true })
    expect(heroWeatherPlan('calculus', 'high', false, false)).toMatchObject({ mode: 'snow', lightning: false })
    expect(heroWeatherPlan('linear-algebra', 'high', false, false)).toMatchObject({ mode: 'diamond', lightning: false })
    expect(heroWeatherPlan('statistics', 'high', false, false)).toMatchObject({ mode: 'dust', tint: [228, 190, 134] })
    expect(heroWeatherPlan('outliers', 'high', false, false)).toMatchObject({ mode: 'embers', lightning: false })
    expect(heroWeatherPlan('optimization', 'high', false, false)).toMatchObject({ mode: 'embers' })
    expect(heroWeatherPlan('missing-values', 'high', false, false)).toMatchObject({ mode: 'fog' })
  })

  it('keeps non-volumetric identities (aurora, pollen, jet streams, prism, data pulses, ring dust) on the overlay only', () => {
    for (const id of ['knn', 'logistic-regression', 'svm', 'pca', 'complexity-experiments', 'face-detection', 'no-such-planet']) {
      expect(heroWeatherPlan(id, 'high', false, false)).toBeNull()
    }
  })

  it('returns nothing under reduced motion', () => {
    expect(heroWeatherPlan('k-means', 'high', false, true)).toBeNull()
    expect(heroWeatherPlan('outliers', 'high', false, true)).toBeNull()
  })

  it('scales particle budgets by tier and device class without changing the phenomenon', () => {
    const high = heroWeatherPlan('k-means', 'high', false, false)!, balanced = heroWeatherPlan('k-means', 'balanced', false, false)!, light = heroWeatherPlan('k-means', 'light', false, false)!
    expect(high.count).toBeGreaterThan(balanced.count); expect(balanced.count).toBeGreaterThan(light.count)
    const coarse = heroWeatherPlan('k-means', 'high', true, false)!
    expect(coarse.count).toBeLessThan(high.count); expect(coarse.mode).toBe('storm')
    expect(light.count).toBeGreaterThanOrEqual(18)
    expect(heroWeatherPlan('dataset-repository', 'high', false, false)!.count).toBeLessThan(high.count)
  })

  it('haze and wind follow the phenomenon: dust and fog reduce visibility most, storm wind is stronger than rain', () => {
    const dust = heroWeatherPlan('statistics', 'high', false, false)!, fog = heroWeatherPlan('missing-values', 'high', false, false)!
    const storm = heroWeatherPlan('k-means', 'high', false, false)!, rain = heroWeatherPlan('dataset-repository', 'high', false, false)!
    const snow = heroWeatherPlan('calculus', 'high', false, false)!, embers = heroWeatherPlan('outliers', 'high', false, false)!
    expect(dust.haze).toBeGreaterThan(snow.haze); expect(fog.haze).toBeGreaterThan(embers.haze)
    expect(dust.wind).toBeGreaterThan(embers.wind); expect(storm.wind).toBeGreaterThan(rain.wind)
    expect(embers.flash).not.toBe(storm.flash)
  })
})

describe('weather simulation', () => {
  const plan = (id: string) => heroWeatherPlan(id, 'high', false, false)!
  const run = (id: string, seconds: number, dt = 0.05) => {
    const sim = createSim(plan(id))
    const n = Math.round(seconds / dt)
    for (let i = 0; i < n; i++) stepSim(sim, dt)
    return sim
  }
  const finite = (a: Float32Array) => Array.from(a).every(Number.isFinite)

  it('is deterministic for a planet seed and clamps large time steps', () => {
    const a = createSim(plan('k-means')), b = createSim(plan('k-means'))
    for (let i = 0; i < 40; i++) { stepSim(a, 0.05); stepSim(b, 0.05) }
    expect(Array.from(a.pos)).toEqual(Array.from(b.pos))
    const c = createSim(plan('calculus')); stepSim(c, 10)
    expect(c.time).toBeCloseTo(0.05, 12)
    expect(seeded(7)()).toBe(seeded(7)())
  })

  it('rain falls and stays inside the weather box; streaks trail up-wind', () => {
    const sim = run('dataset-repository', 1.2)
    expect(sim.streak).toBe(true); expect(finite(sim.pos)).toBe(true)
    for (let i = 0; i < sim.count; i++) {
      const x = sim.pos[i * 6], y = sim.pos[i * 6 + 1], z = sim.pos[i * 6 + 2]
      const tx = sim.pos[i * 6 + 3], ty = sim.pos[i * 6 + 4], tz = sim.pos[i * 6 + 5]
      expect(Math.abs(x)).toBeLessThanOrEqual(2.56); expect(Math.abs(y)).toBeLessThanOrEqual(2.06); expect(Math.abs(z)).toBeLessThanOrEqual(2.56)
      expect(ty).toBeGreaterThan(y); expect(tx).toBeGreaterThanOrEqual(x - 1e-5); expect(tz).toBeCloseTo(z, 5)
    }
    expect(sim.glow).toBe(0)
    // Over a single step every drop either falls or wraps to the top (torus recycling keeps the box mean near zero).
    const fresh = createSim(plan('dataset-repository'))
    const before = Float32Array.from(fresh.pos)
    stepSim(fresh, 0.05)
    let fell = 0
    for (let i = 0; i < fresh.count; i++) {
      const y0 = before[i * 6 + 1], y1 = fresh.pos[i * 6 + 1]
      if (y1 > y0) { expect(y0).toBeLessThan(-1.8); expect(y1).toBeCloseTo(2.05, 4) } // wrapped from the bottom back to the top
      else { expect(y1).toBeLessThan(y0); fell++ }
    }
    expect(fell).toBeGreaterThan(fresh.count * 0.7)
  })

  it('storm lightning triggers, illuminates (glow), decays, and picks a finite flash position', () => {
    const sim = createSim(plan('k-means'))
    let maxGlow = 0, sawFlash = false
    for (let i = 0; i < 160; i++) {
      stepSim(sim, 0.05)
      maxGlow = Math.max(maxGlow, sim.glow)
      if (sim.flash > 0.5) sawFlash = true
    }
    expect(sawFlash).toBe(true); expect(maxGlow).toBeGreaterThan(0.9)
    expect(sim.flashPos.every(Number.isFinite)).toBe(true)
    const radius = Math.hypot(...sim.flashPos)
    expect(radius).toBeGreaterThan(0.5); expect(radius).toBeLessThan(2.4)
    // after the flash the glow decays back down between strikes
    let low = false
    for (let i = 0; i < 200 && !low; i++) { stepSim(sim, 0.05); if (sim.glow < 0.05) low = true }
    expect(low).toBe(true)
  })

  it('dust streams downwind (+x) with tails behind, and snow falls', () => {
    const dust = createSim(plan('statistics'))
    const dx0 = Float32Array.from(dust.pos)
    stepSim(dust, 0.05)
    let moved = 0
    for (let i = 0; i < dust.count; i++) {
      const x0 = dx0[i * 6], x1 = dust.pos[i * 6]
      if (x1 < x0 - 4) expect(x0).toBeGreaterThan(2.3) // wrapped across the box edge
      else { expect(x1).toBeGreaterThan(x0); moved++ }
      expect(dust.pos[i * 6 + 3]).toBeLessThan(x1) // tail trails upwind
    }
    expect(moved).toBeGreaterThan(dust.count * 0.7)
    expect(finite(dust.pos)).toBe(true)
    const snow = createSim(plan('calculus'))
    const sy0 = Float32Array.from(snow.pos)
    stepSim(snow, 0.05)
    let dropped = 0
    for (let i = 0; i < snow.count; i++) {
      const y0 = sy0[i * 3 + 1], y1 = snow.pos[i * 3 + 1]
      if (y1 > y0) { expect(y0).toBeLessThan(-1.8); expect(y1).toBeCloseTo(2.05, 4) }
      else { expect(y1).toBeLessThan(y0); dropped++ }
    }
    expect(dropped).toBeGreaterThan(snow.count * 0.7)
  })

  it('embers rise, ash falls, and an eruption throws a finite burst that decays', () => {
    const sim = createSim(plan('outliers'))
    expect(sim.burstLife.every(v => v === 0)).toBe(true)
    let maxBurst = 0, maxGlow = 0
    for (let i = 0; i < 140; i++) { stepSim(sim, 0.05); maxBurst = Math.max(maxBurst, sim.burstLife.filter(v => v > 0).length); maxGlow = Math.max(maxGlow, sim.glow) }
    expect(maxBurst).toBeGreaterThan(5); expect(maxBurst).toBeLessThanOrEqual(BURST_MAX)
    expect(maxGlow).toBeGreaterThan(0.3)
    expect(finite(sim.burstPos)).toBe(true); expect(finite(sim.pos)).toBe(true)
    // burst particles that have expired are parked far away; active ones carry positive life
    for (let b = 0; b < BURST_MAX; b++) {
      if (sim.burstLife[b] <= 0) expect(sim.burstPos[b * 3 + 1]).toBe(50)
      else expect(Math.hypot(sim.burstPos[b * 3], sim.burstPos[b * 3 + 1], sim.burstPos[b * 3 + 2])).toBeLessThan(5)
    }
  })
})

describe('shader materials expose the weather light uniforms', () => {
  const color = new THREE.Color('#4a7fb5'), sun = new THREE.Color('#fff4e4')
  it('planet, cloud and halo materials have uFlash = 0 and a flash colour by default', () => {
    const planet = makePlanetMaterial('storm', 0, color, 12, sun, 4, true, new THREE.Vector3(3, 2, 4), 1, 'supercell')
    const cloud = makeCloudMaterial(12, sun, 4, new THREE.Vector3(3, 2, 4), 1)
    const halo = makeHalo('storm', 0, 1.28, new THREE.Vector3(3, 2, 4), 'supercell')
    for (const m of [planet, cloud, halo]) {
      expect(m.uniforms.uFlash.value).toBe(0)
      expect(m.uniforms.uFlashColor.value).toBeInstanceOf(THREE.Color)
      expect(m.fragmentShader).toContain('uFlash')
      expect(m.fragmentShader).toContain('uFlashColor')
    }
    planet.dispose(); cloud.dispose(); halo.dispose()
  })
})
