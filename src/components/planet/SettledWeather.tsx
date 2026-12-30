import { useEffect, useRef } from 'react'
import type { AtmosphereFamily } from '../../data/planetAtmospheres'
import { COL, bank, deposit, sweep, materialFor, type Material } from './settle'
import './settle.css'

const CARDS = '.pw-hero,.pw-feature-card,.pw-math-card,.pw-path-card,.pw-practical-card,.pw-resource-card'
const CONTROLS = 'a,button,input,select,textarea,label,summary,[role=button]'
const FILL: Record<Material, string> = { snow: 'rgba(232,243,255,.92)', water: 'rgba(110,180,230,.45)', sand: 'rgba(214,180,120,.75)', stardust: 'rgba(170,190,255,.45)', leaves: '' }
const LEAF = ['#c64b2c', '#e18a36', '#b93229', '#d9a341', '#7f8f3a']
type Bit = { x: number; y: number; vx: number; vy: number; life: number; color: string }
type Snowman = { x: number; born: number }

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, n: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(n * 12.9) * 1.6); ctx.fillStyle = LEAF[Math.abs(n * 7) % LEAF.length]
  ctx.beginPath(); ctx.ellipse(0, 0, 8, 4, 0, 0, 6.3); ctx.fill()
  ctx.strokeStyle = 'rgba(70,35,15,.7)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(7, 0); ctx.stroke(); ctx.restore()
}
function snowman(ctx: CanvasRenderingContext2D, x: number, base: number, k: number) {
  ctx.save(); ctx.translate(x, base); ctx.scale(k, k)
  ctx.fillStyle = '#eef6ff'; for (const [y, r] of [[-15, 17], [-38, 12], [-56, 8]]) { ctx.beginPath(); ctx.arc(0, y, r, 0, 6.3); ctx.fill() }
  ctx.fillStyle = '#152330'; for (const [px, py] of [[-3, -58], [3, -58], [0, -41], [0, -35]]) { ctx.beginPath(); ctx.arc(px, py, 1.4, 0, 6.3); ctx.fill() }
  ctx.fillStyle = '#e8852f'; ctx.beginPath(); ctx.moveTo(0, -55); ctx.lineTo(10, -53); ctx.lineTo(0, -52); ctx.fill()
  ctx.fillStyle = '#b93229'; ctx.fillRect(-8, -50, 16, 4); ctx.fillStyle = '#152330'; ctx.fillRect(-9, -65, 18, 3); ctx.fillRect(-6, -75, 12, 11)
  ctx.strokeStyle = '#8a6440'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-10, -40); ctx.lineTo(-24, -52); ctx.moveTo(10, -40); ctx.lineTo(24, -52); ctx.stroke()
  ctx.restore()
}

/** Weather that settles on cards and along the bottom of the screen; the pointer sweeps it away. */
export default function SettledWeather({ family }: { family: AtmosphereFamily }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const material = materialFor(family), banks = new Map<Element | 'ground', Float32Array>(), bits: Bit[] = [], men: Snowman[] = []
    let w = 0, h = 0, frame = 0, last = 0, cards: Element[] = [], scanned = -1e9, laid: ReturnType<typeof surfaces> = []
    const resize = () => { w = innerWidth; h = innerHeight; el.width = w; el.height = h; banks.clear(); men.length = 0 }
    const surfaces = () => {
      const head = document.querySelector("header")?.getBoundingClientRect().bottom ?? 60
      const list = cards.flatMap(c => { const r = c.getBoundingClientRect(); return r.top > Math.max(60, head + 8) && r.top < h - 20 && r.width > 80 ? [{ key: c as Element | 'ground', left: r.left, top: r.top, width: r.width, cap: 11 }] : [] })
      return [...list, { key: 'ground' as const, left: 0, top: h, width: w, cap: 30 }]
    }
    const heights = (key: Element | 'ground', width: number) => {
      let b = banks.get(key)
      if (!b || b.length !== bank(width).length) banks.set(key, (b = bank(width)))
      return b
    }
    const brush = (x: number, y: number) => {
      for (const s of laid) {                       // positions from the last frame: no forced layout on every touch move
        const b = banks.get(s.key)
        if (!b || y < s.top - s.cap - 28 || y > s.top + 14 || x < s.left || x > s.left + s.width) continue
        const removed = sweep(b, x - s.left, 38)
        for (let i = 0; i < Math.min(5, removed / 12); i++) bits.push({ x: x + (Math.random() - 0.5) * 40, y: s.top - Math.random() * 14, vx: (Math.random() - 0.5) * 130, vy: -30 - Math.random() * 80, life: 0.7, color: FILL[material] || LEAF[i % 5] })
      }
    }
    const move = (e: PointerEvent) => brush(e.clientX, e.clientY)
    const down = (e: PointerEvent) => {
      if (material !== 'snow' || (e.target as Element).closest?.(CONTROLS)) return
      const hit = men.findIndex(m => Math.abs(m.x - e.clientX) < 24 && e.clientY > h - 110)
      if (hit >= 0) men.splice(hit, 1)
      else if (e.clientY > h - 80) { men.push({ x: e.clientX, born: performance.now() }); if (men.length > 3) men.shift() }
      else brush(e.clientX, e.clientY)
    }
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (now - last < 33) return
      const dt = last ? Math.min((now - last) / 1000, 0.08) : 0.033; last = now
      if (now - scanned > 1500) { scanned = now; cards = [...document.querySelectorAll(CARDS)] }
      ctx.clearRect(0, 0, w, h)
      laid = surfaces()
      for (const s of laid) {
        const b = heights(s.key, s.width)
        const drops = s.width * dt * 0.05
        for (let n = Math.floor(drops + Math.random()); n > 0; n--) deposit(b, Math.floor(Math.random() * b.length), s.cap > 20 ? 2.2 : 1.1, s.cap)
        if (material === 'leaves') {
          b.forEach((v, i) => { for (let k = 0; k < Math.floor(v / 4); k++) if ((i + k) % 2 === 0) leaf(ctx, s.left + i * COL + (k % 3) * 3, s.top - 3 - k * 3.4, i * 31 + k) })
        } else {
          ctx.fillStyle = FILL[material]; ctx.beginPath(); ctx.moveTo(s.left, s.top)
          b.forEach((v, i) => ctx.lineTo(s.left + (i + 0.5) * COL, s.top - (material === 'water' ? v * 0.55 + (v > 1 ? Math.sin(now / 320 + i * 0.6) * 1.3 : 0) : v)))
          ctx.lineTo(s.left + s.width, s.top); ctx.closePath(); ctx.fill()
        }
      }
      for (const m of men) snowman(ctx, m.x, h - 4, Math.min(1, (now - m.born) / 600))
      for (let i = bits.length - 1; i >= 0; i--) {
        const p = bits[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt
        if (p.life <= 0) { bits.splice(i, 1); continue }
        ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, material === 'leaves' ? 4 : 2.4, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1
      }
    }
    const visibility = () => { cancelAnimationFrame(frame); last = 0; if (!document.hidden) frame = requestAnimationFrame(draw) }
    resize(); visibility()
    addEventListener('resize', resize); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down, { passive: true }); document.addEventListener('visibilitychange', visibility)
    return () => { cancelAnimationFrame(frame); removeEventListener('resize', resize); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); document.removeEventListener('visibilitychange', visibility) }
  }, [family])
  return <canvas ref={canvas} className="planet-settled" data-material={materialFor(family)} aria-hidden="true" />
}
