import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { tiltAngles, tiltMaxFor, canTilt } from './observatoryMotion'
import { sameSeriesShape, interpolateSeries } from '../components/edu/Chart'
import Blocks from '../components/edu/Blocks'
import type { Series } from '../content/types'

/** Minimal element stub: node tests have no DOM, so model only what `canTilt` reads. */
function card(kind: string, hasControl = false): HTMLElement {
  return {
    dataset: { float: kind },
    querySelector: (sel: string) => (hasControl && sel.includes('a') ? ({} as Element) : null),
  } as unknown as HTMLElement
}

describe('observatory motion: tilt angles', () => {
  it('maps pointer position to clamped rotateX / rotateY degrees', () => {
    expect(tiltAngles(0, 0, 2)).toEqual({ rx: 0, ry: 0 })
    expect(tiltAngles(1, -1, 2)).toEqual({ rx: 2, ry: 2 })
    expect(tiltAngles(-1, 1, 2.4)).toEqual({ rx: -2.4, ry: -2.4 })
  })

  it('clamps out-of-range pointer values and rounds to two decimals', () => {
    expect(tiltAngles(5, -5, 3)).toEqual({ rx: 3, ry: 3 })
    expect(tiltAngles(0.333, 0.333, 2.4)).toEqual({ rx: -0.8, ry: 0.8 })
  })

  it('stays finite for a zero tilt budget', () => {
    expect(tiltAngles(0.7, -0.4, 0)).toEqual({ rx: 0, ry: 0 })
  })
})

describe('observatory motion: personality budgets', () => {
  it('keeps formulas, charts, cosmic panels and study cards flat', () => {
    for (const kind of ['formula', 'chart', 'cosmic', 'study']) expect(tiltMaxFor(kind), kind).toBe(0)
  })

  it('gives each moving personality a small, bounded budget', () => {
    expect(tiltMaxFor('knowledge')).toBeGreaterThan(0)
    expect(tiltMaxFor('application')).toBeGreaterThan(tiltMaxFor('knowledge'))
    expect(tiltMaxFor('decision')).toBeGreaterThan(tiltMaxFor('resource'))
    for (const kind of ['knowledge', 'application', 'decision', 'resource', 'path', 'note', 'metric']) {
      expect(tiltMaxFor(kind)).toBeLessThanOrEqual(3)
    }
  })

  it('returns zero for unknown personalities', () => {
    expect(tiltMaxFor('')).toBe(0)
    expect(tiltMaxFor('mystery')).toBe(0)
  })
})

describe('observatory motion: canTilt guards', () => {
  it('allows tilt only for fine pointers with motion on', () => {
    expect(canTilt(card('knowledge'), true, true)).toBe(true)
    expect(canTilt(card('knowledge'), false, true)).toBe(false)
    expect(canTilt(card('knowledge'), true, false)).toBe(false)
  })

  it('never tilts flat personalities or cards containing interactive controls', () => {
    expect(canTilt(card('formula'), true, true)).toBe(false)
    expect(canTilt(card('chart'), true, true)).toBe(false)
    expect(canTilt(card('knowledge', true), true, true)).toBe(false)
    expect(canTilt(card('application', true), true, true)).toBe(false)
  })
})

describe('chart tweening', () => {
  const a: Series[] = [{ name: 'f', kind: 'line', pts: [[0, 0], [1, 10]] }]
  const b: Series[] = [{ name: 'f', kind: 'line', pts: [[0, 2], [1, 20]] }]

  it('detects matching and mismatched dataset shapes', () => {
    expect(sameSeriesShape(a, b)).toBe(true)
    expect(sameSeriesShape(a, [{ name: 'f', kind: 'line', pts: [[0, 0]] }])).toBe(false)
    expect(sameSeriesShape(a, [{ name: 'f', kind: 'bar', pts: [[0, 0], [1, 10]] }])).toBe(false)
    expect(sameSeriesShape(a, [])).toBe(false)
  })

  it('interpolates between endpoints and clamps t', () => {
    expect(interpolateSeries(a, b, 0)).toEqual(a)
    expect(interpolateSeries(a, b, 1)).toEqual(b)
    expect(interpolateSeries(a, b, 0.5)[0].pts).toEqual([[0, 1], [1, 15]])
    expect(interpolateSeries(a, b, -1)[0].pts).toEqual(a[0].pts)
    expect(interpolateSeries(a, b, 2)[0].pts).toEqual(b[0].pts)
  })

  it('returns the target unchanged when shapes differ', () => {
    const c: Series[] = [{ name: 'g', kind: 'bar', pts: [[0, 1], [1, 2], [2, 3]] }]
    expect(interpolateSeries(a, c, 0.4)).toBe(c)
  })
})

describe('motion personalities are present in rendered markup', () => {
  it('tags formula, note and application blocks in edu content', () => {
    const html = renderToStaticMarkup(
      <Blocks
        language="en"
        Lab={() => <div>lab</div>}
        blocks={[
          { t: 'eq', tex: 'x^2', label: 'Identity' },
          { t: 'def', term: 'Slope', text: 'Rate of change.' },
          { t: 'lab' },
        ]}
      />,
    )
    expect(html).toContain('data-float="formula"')
    expect(html).toContain('data-float="note"')
    expect(html).toContain('data-float="application"')
  })

  it('tags charts and their animated primitives', () => {
    const html = renderToStaticMarkup(
      <Blocks
        language="en"
        blocks={[
          {
            t: 'chart',
            chart: {
              title: 'Line', xLabel: 'x', yLabel: 'y', caption: 'A line.',
              series: [{ name: 's', kind: 'line', pts: [[0, 0], [1, 1], [2, 4]] }],
            },
          },
        ]}
      />,
    )
    expect(html).toContain('data-float="chart"')
    expect(html).toContain('ns-series-line')
  })
})
