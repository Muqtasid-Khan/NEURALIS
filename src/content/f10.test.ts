import { describe, expect, it } from 'vitest'
import { GUIDES } from './registry'

describe('F10 linear regression protocol guide', () => {
  it('describes the split, training-only fits and separated metrics', async () => {
    const guide = (await GUIDES['linear-regression'].en()).default
    const text = JSON.stringify(guide)
    expect(text).toContain('split deterministically 60/20/20 into training, validation and test sets')
    expect(text).toContain('fitted on the training split only')
    expect(text).toContain('training, validation and final test MSE and R² separately')
    expect(text).toContain('test split is never used to fit coefficients or select settings')
    expect(text).toContain('any automatic selection should use validation data, not test data')
  })
})
