import { describe, it, expect } from 'vitest'
import { showsFooter } from './footerRoutes'

describe('footer visibility', () => {
  it.each(['/', '/universe', '/admin', '/admin/pages'])('hides on %s', path => {
    expect(showsFooter(path)).toBe(false)
  })

  it.each([
    '/galaxy/mathematics',
    '/galaxy/mathematics/',
    '/galaxy/algorithms',
    '/galaxy/mathematics/linear-algebra',
    '/knn',
    '/pca',
    '/readiness',
    '/foundations',
    '/assessment',
  ])('shows on %s', path => {
    expect(showsFooter(path)).toBe(true)
  })
})
