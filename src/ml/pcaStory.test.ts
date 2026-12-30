import { expect, it } from 'vitest'
import { cloud, dot, pca3 } from './pca3'
import { partialRotation } from './pcaStory'
it('rotation is rigid and ends on the principal axes', () => {
  for (const rho of [0, 0.3, 0.8]) for (const seed of [1, 4, 9]) {
    const p = pca3(cloud(60, rho, 0.3, seed)), x = p.centred[0]
    const half = partialRotation(p.vectors, 0.5)(x), full = partialRotation(p.vectors, 1)(x)
    expect(Math.hypot(...half)).toBeCloseTo(Math.hypot(...x), 8)
    p.vectors.forEach((v, j) => expect(Math.abs(full[j])).toBeCloseTo(Math.abs(dot(x, v)), 6))
  }
})
