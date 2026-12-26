import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import SvmLab from './SvmLab'

it('renders the SVM lab with validation-selected kernel and final test metrics', () => {
  const html = renderToStaticMarkup(<SvmLab />)
  expect(html).toContain('Selected kernel (validation)')
  expect(html).toContain('Selected validation accuracy')
  expect(html).toContain('Final test accuracy (selected)')
  expect(html).toContain('Final test precision / recall (selected)')
  expect(html).toContain('Kernel selection (validation accuracy')
  expect(html).not.toContain('NaN')
})
