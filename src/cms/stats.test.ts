import { describe, expect, it } from 'vitest'
import { DEFAULTS, EMPTY_CMS, UNIVERSE_SIZE, reconcileStats, sanitize, type Content } from '../../api/_schema'
import { GALAXIES, PLANET_COUNT } from '../data/universe'
import { reconcileUniverseStats } from './stats'
import { handle, type Doc, type Store } from '../../api/_handler'

const withStats = (stat1: string, stat2 = '10 GALAXIES'): Content => ({ ...DEFAULTS, 'intro.stat1': stat1, 'intro.stat2': stat2 })

describe('intro statistics match the live registry', () => {
  it('keeps the CMS defaults and the server migration constant in step with the universe', () => {
    expect(PLANET_COUNT).toBe(100)
    expect(GALAXIES).toHaveLength(10)
    expect(UNIVERSE_SIZE).toEqual({ planets: PLANET_COUNT, galaxies: GALAXIES.length })
    expect(DEFAULTS['intro.stat1']).toBe('100 PLANETS')
    expect(DEFAULTS['intro.stat2']).toBe('10 GALAXIES')
  })

  it('rewrites the stale 97-planet statistic to the live count', () => {
    const fixed = reconcileUniverseStats(withStats('97 PLANETS'))
    expect(fixed['intro.stat1']).toBe('100 PLANETS')
    expect(fixed['intro.stat2']).toBe('10 GALAXIES')
    expect(fixed).not.toBe(DEFAULTS)
  })

  it('repairs a stale galaxy count and keeps casing and wording of the tail', () => {
    expect(reconcileUniverseStats(withStats('100 PLANETS', '9 galaxies'))['intro.stat2']).toBe('10 galaxies')
    expect(reconcileUniverseStats(withStats('98 planets'))['intro.stat1']).toBe('100 planets')
  })

  it('leaves correct or non-numeric statistics untouched and returns the same object', () => {
    const custom = withStats('100 PLANETS', '10 GALAXIES')
    expect(reconcileUniverseStats(custom)).toBe(custom)
    const prose = withStats('ONE OBSERVATORY', '10 GALAXIES')
    expect(reconcileUniverseStats(prose)).toBe(prose)
    const labelled = withStats('100 PLANETS · ONE OBSERVATORY')
    expect(reconcileUniverseStats(labelled)).toBe(labelled)
  })

  it('reconciles a remote CMS document that still carries 97 PLANETS on read', async () => {
    const stored: Doc = {
      draft: withStats('97 PLANETS'), published: withStats('97 PLANETS'),
      cmsDraft: EMPTY_CMS, cmsPublished: EMPTY_CMS, history: [],
    }
    const store: Store = { read: async () => stored, write: async () => {} }
    const res = await handle(new Request('https://example.test/api/content'), store)
    expect(res.status).toBe(200)
    const body = await res.json() as { published: Content }
    expect(body.published['intro.stat1']).toBe('100 PLANETS')
    // The stored document is sanitised on the way out without losing the rest of its copy.
    expect(body.published['intro.title']).toBe(DEFAULTS['intro.title'])
  })

  it('falls back to a 100-planet default when the CMS is unreachable', () => {
    expect(sanitize(undefined)['intro.stat1']).toBe('100 PLANETS')
    expect(reconcileStats(DEFAULTS, PLANET_COUNT, GALAXIES.length)).toBe(DEFAULTS)
  })
})
