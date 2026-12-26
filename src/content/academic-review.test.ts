import { describe, expect, it } from 'vitest'
import { GUIDES } from './registry'
import type { Block, ChartSpec } from './types'

function chartsIn(blocks: Block[]): ChartSpec[] {
  const out: ChartSpec[] = []
  for (const block of blocks) {
    if (block.t === 'chart') out.push(block.chart)
    if (block.t === 'details') out.push(...chartsIn(block.blocks))
  }
  return out
}

async function chartOf(id: string, title: string): Promise<ChartSpec> {
  const content = (await GUIDES[id].en()).default
  const chart = content.chapters.flatMap(chapter => chartsIn(chapter.blocks)).find(c => c.title === title)
  if (!chart) throw new Error(`chart not found in ${id}: ${title}`)
  return chart
}

describe('academic review regressions', () => {
  it('Naive Bayes smoothing chart plots count/3 and Laplace (count + 1)/(3 + 2)', async () => {
    const chart = await chartOf('naive-bayes', 'Illustration of additive smoothing for a binary outcome')
    const noSmoothing = chart.series?.find(s => s.name === 'No smoothing')
    const laplace = chart.series?.find(s => s.name === 'Laplace α = 1')
    expect(noSmoothing?.pts).toEqual([0, 1, 2, 3].map(k => [k, k / 3]))
    expect(laplace?.pts).toEqual([0, 1, 2, 3].map(k => [k, (k + 1) / 5]))
  })

  it('kNN distance chart plots the actual Euclidean and Manhattan distances for (a, a)', async () => {
    const chart = await chartOf('knn', 'Illustrative distance growth for two fixed coordinate patterns')
    const euclidean = chart.series?.find(s => s.name === 'Euclidean distance')
    const manhattan = chart.series?.find(s => s.name === 'Manhattan distance')
    expect(euclidean?.pts).toEqual([0, 1, 2, 3, 4].map(a => [a, Math.SQRT2 * a]))
    expect(manhattan?.pts).toEqual([0, 1, 2, 3, 4].map(a => [a, 2 * a]))
  })

  it('logistic regression guide does not claim the lab threshold is fixed at 0.5', async () => {
    const guide = (await GUIDES['logistic-regression'].en()).default
    const text = JSON.stringify(guide)
    expect(text).not.toContain('uses threshold 0.5')
    expect(text).toContain('threshold slider defaults to 0.5')
  })
})
