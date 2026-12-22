import { describe, it, expect } from 'vitest'
import type { Block, ChartSpec, PlanetContent, ContentLanguage } from './types'
import { CONTENT, CONTENT_STATUS, GUIDES, languagesFor } from './registry'
import { audit, isComplete, THRESHOLDS } from './audit'
import { GALAXIES } from '../data/universe'
const planets = GALAXIES.flatMap(g => g.planets)

function chartsIn(blocks: Block[]): ChartSpec[] {
  const charts: ChartSpec[] = []
  for (const block of blocks) {
    if (block.t === 'chart') charts.push(block.chart)
    if (block.t === 'details') charts.push(...chartsIn(block.blocks))
  }
  return charts
}

function chartsInContent(content: PlanetContent): ChartSpec[] {
  return content.chapters.flatMap(chapter => chartsIn(chapter.blocks))
}

describe('language-aware learning content registry', () => {
  it('only registers existing planets and declares every status', () => {
    for (const id of Object.keys(GUIDES)) {
      expect(planets.some(p => p.id === id), id).toBe(true)
      expect(CONTENT_STATUS[id], id).toBeTruthy()
      expect(languagesFor(GUIDES[id]).length, id + ' has no language').toBeGreaterThan(0)
    }
    expect(Object.keys(CONTENT_STATUS).sort()).toEqual(Object.keys(GUIDES).sort())
    expect(Object.keys(CONTENT).sort()).toEqual(Object.keys(GUIDES).sort())
  })

  it('planet ids are globally unique', () => {
    expect(new Set(planets.map(p => p.id)).size).toBe(planets.length)
  })

  for (const id of Object.keys(GUIDES)) {
    for (const language of languagesFor(GUIDES[id])) {
      it(`content for "${id}" (${language}) is structurally valid`, async () => {
        const c = (await GUIDES[id][language as ContentLanguage]!()).default
        const p = planets.find(x => x.id === id)!
        const m = audit(c, !!p.lab)
        expect(c.id).toBe(id)
        if (language === 'en') {
          expect(c.language, id + ' English guide must declare language').toBe('en')
          expect(c.title, id + ' English guide must use English title').toBeTruthy()
        }
        expect(m.problems, m.problems.join('; ')).toEqual([])
        if (CONTENT_STATUS[id] === 'complete') {
          expect(isComplete(m), JSON.stringify({ language, m, THRESHOLDS })).toBe(true)
        }
      })

      it(`parameterised charts for "${id}" (${language}) recompute their plotted data`, async () => {
        const content = (await GUIDES[id][language as ContentLanguage]!()).default
        for (const chart of chartsInContent(content)) {
          if (!chart.params?.length) continue
          expect(chart.build, chart.title + ' has controls but no data builder').toBeTypeOf('function')
          const initial = Object.fromEntries(chart.params.map(param => [param.id, param.init]))
          const baseline = chart.build!(initial)
          expect(baseline.length, chart.title).toBeGreaterThan(0)
          for (const param of chart.params) {
            expect(param.min, param.id).toBeLessThan(param.max)
            expect(param.init, param.id).toBeGreaterThanOrEqual(param.min)
            expect(param.init, param.id).toBeLessThanOrEqual(param.max)
            const changedValue = param.init === param.max ? param.min : param.max
            const changed = chart.build!({ ...initial, [param.id]: changedValue })
            expect(JSON.stringify(changed), chart.title + ' did not respond to ' + param.label).not.toBe(JSON.stringify(baseline))
          }
        }
      })
    }
  }

  it('defaults to English whenever an English version is registered', () => {
    for (const [id, versions] of Object.entries(GUIDES)) {
      if (versions.en) expect(CONTENT[id]).toBe(versions.en)
      else expect(CONTENT[id]).toBe(versions.ur)
    }
  })

  it('supports an English lesson without Urdu-script text', () => {
    const m = audit({ id:'sample', language:'en', title:'Sample', subtitle:'English lesson', intro:'A short English introduction.', chapters:[
      { id:'basics', title:'Core ideas', kind:'fundamentals', blocks:[{t:'p',text:'A model maps inputs to predictions.'}] }
    ] }, false)
    expect(m.problems).toEqual([])
    expect(m.words).toBeGreaterThan(0)
  })
})
