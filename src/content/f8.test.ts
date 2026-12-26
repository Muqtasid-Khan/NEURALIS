import { describe, expect, it } from 'vitest'
import { GUIDES } from './registry'

describe('F8 validation protocol guides', () => {
  it('logistic regression guide describes the train/validation/test threshold protocol', async () => {
    const guide = (await GUIDES['logistic-regression'].en()).default
    const text = JSON.stringify(guide)
    expect(text).toContain('threshold slider defaults to 0.5')
    expect(text).toContain('split into training, validation and test sets')
    expect(text).toContain('fitted on training only')
    expect(text).toContain('validation-selected threshold')
    expect(text).toContain('moving the slider does not change them')
  })

  it('classification simulator guide describes validation threshold selection', async () => {
    const guide = (await GUIDES['classification-sim'].en()).default
    const text = JSON.stringify(guide)
    expect(text).toContain('choose a threshold on validation data')
    expect(text).toContain('Test labels must not influence the threshold')
    expect(text).toContain('fixed at the threshold selected on validation')
    expect(text).toContain('test split is not consulted when choosing t')
  })
})
