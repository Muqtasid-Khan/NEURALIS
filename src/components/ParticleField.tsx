import { useEffect, useRef } from 'react'
type P = [number, number, number]
const TAU = Math.PI * 2, U = 150, V = 18
/** Closed curves that a tube of points is wrapped around. */
const CURVES: ((t: number) => P)[] = [
  t => [(Math.sin(t) + 2 * Math.sin(2 * t)) / 3, (Math.cos(t) - 2 * Math.cos(2 * t)) / 3, -Math.sin(3 * t) / 2.5],
  t => [Math.cos(t), Math.sin(t), Math.sin(2 * t) * 0.25],
  t => { const r = 0.7 + 0.28 * Math.cos(5 * t); return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.35 * Math.sin(5 * t)] },
]
function tube(curve: (t: number) => P) {
  const out = new Float32Array(U * V * 3)
  for (let i = 0; i < U; i++) {
    const t = i / U * TAU, c = curve(t), n = curve(t + 0.001)
    let d = [n[0] - c[0], n[1] - c[1], n[2] - c[2]]; const l = Math.hypot(...d); d = d.map(x => x / l)
    let a = [-d[1], d[0], 0]; const al = Math.hypot(...a) || 1; a = a.map(x => x / al)
    const b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]]
    for (let j = 0; j < V; j++) { const q = j / V * TAU; for (let k = 0; k < 3; k++) out[(i * V + j) * 3 + k] = c[k] + 0.24 * (Math.cos(q) * a[k] + Math.sin(q) * b[k]) }
  }
  return out
}
export default function ParticleField({ shape, moving }: { shape: number; moving: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), live = useRef({ shape, moving }); live.current = { shape, moving }
  useEffect(() => {
    const c = ref.current!, x = c.getContext('2d'); if (!x) return
    const shapes = CURVES.map(tube), pts = shapes[0].slice(), coarse = matchMedia('(pointer: coarse)').matches
    let raf = 0, angle = 0.4, last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      const { shape: s, moving: m } = live.current, goal = shapes[s % shapes.length]
      if (m) angle += dt * 0.22
      const k = m ? 1 - Math.exp(-dt * 3) : 1
      const dpr = Math.min(devicePixelRatio, coarse ? 1.25 : 1.75), w = c.clientWidth, h = c.clientHeight
      if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'
      const ca = Math.cos(angle), sa = Math.sin(angle), cb = Math.cos(0.45), sb = Math.sin(0.45), R = Math.min(w, h) * 0.34, step = coarse ? 2 : 1
      for (let i = 0; i < U * V; i += step) {
        const n = i * 3; for (let j = 0; j < 3; j++) pts[n + j] += (goal[n + j] - pts[n + j]) * k
        const px = pts[n] * ca + pts[n + 2] * sa, z0 = pts[n + 2] * ca - pts[n] * sa, py = pts[n + 1] * cb - z0 * sb, z = pts[n + 1] * sb + z0 * cb
        const f = 3 / (3 - z), r = Math.max(0.7, 1.1 * f + z * 0.5)
        x.fillStyle = i % 7 < 3 ? '#63d8ff' : '#b39dff'; x.globalAlpha = Math.max(0.15, 0.55 + z * 0.35)
        x.fillRect(w / 2 + px * R * f, h / 2 + py * R * f, r, r)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} aria-hidden className="w-full h-full block" />
}
