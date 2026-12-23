import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Blocks from '../components/edu/Blocks'
import { CONTENT } from './registry'

describe('lesson content renders', () => {
  for (const id of Object.keys(CONTENT)) it(`every chapter of "${id}" renders without KaTeX errors`, async () => {
    const content = (await CONTENT[id]()).default
    for (const chapter of content.chapters) {
      const html = renderToStaticMarkup(<Blocks blocks={chapter.blocks} Lab={() => <div>lab</div>} language="en" />)
      expect(html.length, chapter.id).toBeGreaterThan(200)
      const katexError = html.match(/<span class="katex-error"[^>]*>/)?.[0]
      expect(html.includes('katex-error'), `KaTeX error in chapter ${chapter.id}: ${katexError ?? 'unknown error'}`).toBe(false)
      expect(/\$[^$<]{1,80}\$/.test(html.replace(/<annotation[^>]*>[^<]*<\/annotation>/g, '')), `unrendered $ math in ${chapter.id}`).toBe(false)
    }
  })
})
