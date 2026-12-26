import { describe, expect, it } from 'vitest'
import { GUIDES } from './registry'

describe('F9 SVM validation protocol guide', () => {
  it('describes training-only fits, validation selection, tie-break and fixed final test metrics', async () => {
    const guide = (await GUIDES['svm'].en()).default
    const text = JSON.stringify(guide)
    expect(text).toContain('fitted on training data only')
    expect(text).toContain('ranked by validation accuracy')
    expect(text).toContain('ties keep the order linear, polynomial, RBF')
    expect(text).toContain('validation-selected kernel')
    expect(text).toContain('switching the viewed kernel')
    expect(text).toContain('choose C, gamma and kernel by validation')
  })
})
