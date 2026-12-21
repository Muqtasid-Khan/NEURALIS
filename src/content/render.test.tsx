import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Blocks from '../components/edu/Blocks'
import { CONTENT } from './registry'
// Renders every chapter of every registered planet; any LaTeX that KaTeX cannot parse shows up as .katex-error.
describe('Urdu content renders', () => {
  for (const id of Object.keys(CONTENT)) it(`every chapter of "${id}" renders without KaTeX errors`, async () => {
    const c = (await CONTENT[id]()).default
    for (const ch of c.chapters) {
      const html = renderToStaticMarkup(<Blocks blocks={ch.blocks} Lab={() => <div>lab</div>} />)
      expect(html.length, ch.id).toBeGreaterThan(200)
      expect(html.includes('katex-error'), `KaTeX error in chapter ${ch.id}`).toBe(false)
      expect(/\$[^$<]{1,80}\$/.test(html.replace(/<annotation[^>]*>[^<]*<\/annotation>/g, '')), `unrendered $ math in ${ch.id}`).toBe(false)
    }
  })
})
