import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
const render = (tex: string, display: boolean) => { try { return katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore' }) } catch { return tex } }
// Math is always an LTR island inside RTL text, so equations never reorder.
export function Tex({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = useMemo(() => render(tex, display), [tex, display])
  return <span dir="ltr" className={display ? 'edu-eq' : 'edu-ix'} dangerouslySetInnerHTML={{ __html: html }} />
}
const LATIN = /([A-Za-z0-9][A-Za-z0-9\-_.\/'+*=<>]*(?: [A-Za-z0-9][A-Za-z0-9\-_.\/'+*=<>]*)*)/g
function plain(s: string, key: string) {
  return s.split(/\*\*([^*]+)\*\*/g).map((seg, i) => {
    const inner = seg.split(LATIN).map((x, j) => j % 2 ? <bdi key={j} dir="ltr" className="edu-latin">{x}</bdi> : x)
    return i % 2 ? <strong key={key + i}>{inner}</strong> : <span key={key + i}>{inner}</span>
  })
}
// Inline syntax: $tex$ for math, **bold**; Latin terms are isolated as LTR runs.
export default function Rich({ text }: { text: string }) {
  return <>{text.split(/\$([^$]+)\$/g).map((seg, i) => i % 2 ? <Tex key={i} tex={seg} /> : plain(seg, 'p' + i))}</>
}
