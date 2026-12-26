import { useEffect, useRef, useState } from 'react'
/** Collapsible section list built from the headings actually rendered on the page. */
export default function PageContents() {
  const ref = useRef<HTMLDetailsElement>(null), [items, setItems] = useState<HTMLElement[]>([])
  useEffect(() => {
    const root = ref.current?.parentElement; if (!root) return
    const scan = () => { const next = [...root.querySelectorAll<HTMLElement>('h2')].filter(h => h.textContent?.trim()); setItems(prev => (prev.length === next.length && prev.every((h, i) => h === next[i]) ? prev : next)) }
    scan(); const o = new MutationObserver(scan); o.observe(root, { childList: true, subtree: true }); return () => o.disconnect()
  }, [])
  return <details ref={ref} style={{ position: 'fixed', right: 12, bottom: 76, zIndex: 50, maxWidth: 'min(320px, calc(100vw - 24px))', background: '#0b1b2a', color: '#e8f1f8', border: '1px solid #3b5368', borderRadius: 12 }}>
    <summary style={{ cursor: 'pointer', padding: '10px 14px' }}>Page contents</summary>
    <ol style={{ maxHeight: '55vh', overflowY: 'auto', padding: '0 14px 10px' }}>{items.map((h, i) => <li key={i}><button type="button" style={{ textAlign: 'left', padding: '6px 0' }} onClick={() => { if (ref.current) ref.current.open = false; h.scrollIntoView() }}>{h.textContent}</button></li>)}</ol>
  </details>
}
