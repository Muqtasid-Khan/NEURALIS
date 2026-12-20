// Structured, bounded diagnostics for rendering problems. No three.js import: usable from anywhere.
// Open the site with ?diag=1 for the on-screen panel (fps, tier, dpr, recent events, "Copy report"), or call window.__nlDiag.report() in the console.
export interface DiagEvent { t: number; k: string; [key: string]: unknown }
const MAX = 400, buf: DiagEvent[] = [], subs = new Set<() => void>(), providers = new Map<string, () => unknown>(), counters: Record<string, number> = {}
const recent = new Map<string, number>()
export const diagEnabled = () => { try { return new URLSearchParams(location.search).has('diag') || !!localStorage.getItem('nl-diag') } catch { return false } }
/** Append an event. `every` rate-limits an event kind (ms) so a problem that repeats cannot flood the log. */
export function diag(k: string, data: Record<string, unknown> = {}, every = 0) {
  const now = Math.round(performance.now()); counters[k] = (counters[k] ?? 0) + 1
  if (every && now - (recent.get(k) ?? -1e9) < every) return
  recent.set(k, now); buf.push({ t: now, k, ...data }); if (buf.length > MAX) buf.shift()
  subs.forEach(f => f())
  if (diagEnabled()) console.debug('[nl]', k, data)
}
export const bump = (k: string, n = 1) => { counters[k] = (counters[k] ?? 0) + n }
export const setGauge = (k: string, v: number) => { counters[k] = v }
export const diagCounters = () => counters
export const diagEvents = () => buf
export const registerDiagProvider = (name: string, fn: () => unknown) => { providers.set(name, fn) }
export const subscribeDiag = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export function diagReport() {
  const extra: Record<string, unknown> = {}; providers.forEach((fn, n) => { try { extra[n] = fn() } catch (e) { extra[n] = String(e) } })
  return { when: new Date().toISOString(), url: location.href.replace(/[?#].*$/, '') + location.hash, ua: navigator.userAgent, screen: `${screen.width}x${screen.height}@${devicePixelRatio}`, viewport: `${innerWidth}x${innerHeight}`, counters: { ...counters }, ...extra, events: buf.slice(-250) }
}
let installed = false
/** Global listeners, installed once: page errors, visibility, resizes, and WebGL-related console output. */
export function installDiagnostics() {
  if (installed || typeof window === 'undefined') return; installed = true
  ;(window as unknown as Record<string, unknown>).__nlDiag = { report: diagReport, clear: () => { buf.length = 0 } }
  window.addEventListener('error', e => diag('page-error', { msg: String(e.message).slice(0, 200), src: String(e.filename).split('/').pop() }, 500))
  window.addEventListener('unhandledrejection', e => diag('unhandled-rejection', { msg: String((e.reason as Error)?.message ?? e.reason).slice(0, 200) }, 500))
  document.addEventListener('visibilitychange', () => diag('visibility', { hidden: document.hidden }))
  let rt = 0; window.addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(() => diag('window-resize', { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, fs: !!document.fullscreenElement }), 250) })
  document.addEventListener('fullscreenchange', () => diag('fullscreen', { on: !!document.fullscreenElement }))
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) diag('longtask', { ms: Math.round(e.duration) }, 400) }).observe({ type: 'longtask', buffered: false }) } catch { /* not supported */ }   // main-thread blocks >50 ms
  for (const lvl of ['warn', 'error'] as const) {
    const orig = console[lvl].bind(console)
    console[lvl] = (...a: unknown[]) => { const m = a.map(x => typeof x === 'string' ? x : '').join(' '); if (/three|webgl|shader|context/i.test(m)) diag('console-' + lvl, { msg: m.slice(0, 240) }, 400); orig(...a) }
  }
}
