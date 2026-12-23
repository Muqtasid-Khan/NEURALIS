import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Stat } from './ui'

describe('responsive metric tiles', () => {
  it('keeps long labels and high-precision values inside the card', () => {
    const html = renderToStaticMarkup(
      <Stat k="Train log-loss / validation diagnostic" v="0.000000000000000000004812" />,
    )
    expect(html).toContain('min-w-0')
    expect(html).toContain('overflow-hidden')
    expect(html).toContain('overflow-wrap:anywhere')
    expect(html).toContain('0.000000000000000000004812')
  })

  it('keeps ordinary and signed decimal values as intact strings', () => {
    const html = renderToStaticMarkup(
      <Stat k="Coefficient" v="3.27  ·  -0.045" />,
    )
    expect(html).toContain('white-space:nowrap')
    expect(html).toContain('3.27  ·  -0.045')
  })

  it('supports long metric values without fixed-width clipping', () => {
    const html = renderToStaticMarkup(<Stat k="Precision" v="0.999999999999999999" />)
    expect(html).toContain('whitespace-nowrap')
    expect(html).toContain('overflow-x-auto')
    expect(html).toContain('tabular-nums')
    expect(html).toContain('white-space:nowrap')
    expect(html).toContain('0.999999999999999999')
  })
})
