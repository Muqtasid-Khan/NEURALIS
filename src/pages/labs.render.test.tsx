import { describe, it, expect } from 'vitest'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { LABS } from './labs'

// Every registered lab must survive its first render with default settings.
describe('every lab renders', () => {
  for (const [id, Lab] of Object.entries(LABS)) {
    it(id, () => { expect(() => renderToString(<MemoryRouter><Lab /></MemoryRouter>)).not.toThrow() })
  }
})
