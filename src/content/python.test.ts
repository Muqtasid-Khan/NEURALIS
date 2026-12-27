import { describe, it, expect } from 'vitest'
import { GUIDES } from './registry'
describe('Python planets', () => {
  for (const id of ["python-basics","numpy","pandas","matplotlib","model-implementation","code-examples","python-lab"]) it(id + ' has maths, code, an interactive chart and practice', async () => {
    const blocks = (await GUIDES[id].en()).default.chapters.flatMap(c => c.blocks)
    for (const t of ['eq', 'code', 'chart', 'quiz', 'exercises']) expect(blocks.some(b => b.t === t), t).toBe(true)
  })
})
