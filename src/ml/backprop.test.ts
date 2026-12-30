import { describe, expect, it } from 'vitest'
import { INIT, backward, forward, train, type Act, type Cfg } from './backprop'
describe('backpropagation', () => {
  it('matches finite differences for every parameter and activation', () => {
    for (const act of ['sigmoid', 'tanh', 'relu'] as Act[]) for (const linear of [false, true]) {
      const c: Cfg = { x: [1, 0.5], y: 0.9, act, linear }, g = backward(INIT, c).grad, h = 1e-6
      INIT.forEach((_, i) => {
        const at = (d: number) => forward(INIT.map((v, j) => (j === i ? v + d : v)), c).loss
        expect((at(h) - at(-h)) / (2 * h)).toBeCloseTo(g[i], 6)
      })
    }
  })
  it('learns with a moderate rate', () => {
    const t = train(INIT, { x: [1, 0.5], y: 0.9, act: 'sigmoid' }, 0.5, 100)
    expect(t[100].loss).toBeLessThan(t[0].loss / 5)
  })
})
