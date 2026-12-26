import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { LinRegLab } from './Labs2'

it('renders the linear regression lab with distinct training, validation and final test metrics', () => {
  const html = renderToStaticMarkup(<LinRegLab />)
  expect(html).toContain('Training MSE')
  expect(html).toContain('Training R²')
  expect(html).toContain('Validation MSE')
  expect(html).toContain('Validation R²')
  expect(html).toContain('Final test MSE')
  expect(html).toContain('Final test R²')
  expect(html).toContain('Initial training objective')
  expect(html).toContain('Final training objective')
  expect(html).not.toContain('NaN')
})
