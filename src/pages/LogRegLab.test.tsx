import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { LogRegLab } from './Labs2'

it('renders the logistic lab with validation exploration and fixed test metrics', () => {
  const html = renderToStaticMarkup(<LogRegLab />)
  expect(html).toContain('Validation accuracy (slider t)')
  expect(html).toContain('Selected threshold (validation)')
  expect(html).toContain('Test accuracy (selected t)')
  expect(html).toContain('Test precision (selected t)')
  expect(html).toContain('Test recall (selected t)')
  expect(html).not.toContain('NaN')
})
