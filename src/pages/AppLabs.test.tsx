import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { FaceLab, StudentLab, SegmentLab } from './AppLabs'
it('renders the three application labs', () => { for (const L of [FaceLab, StudentLab, SegmentLab]) { const html = renderToStaticMarkup(<L />); expect(html).toContain('<svg'); expect(html).not.toContain('NaN') } })
