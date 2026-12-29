import { useEffect, useRef } from 'react'
export const PAL = ['#13B8A6', '#E8B45B', '#7aa7ff', '#e07a8f', '#91A4B5']
interface P { pts: number[][]; lab: number[]; region?: (x: number, y: number) => number; cents?: number[][]; hollow?: number[][]; lines?: { a: number[]; b: number[]; c?: string }[] }
export default function Plot({ pts, lab, region, cents, hollow, lines }: P) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!, W = 640, H = 440
    // Match the screen's pixel density so points and lines stay sharp; drawing coordinates are unchanged.
    const k = Math.min(window.devicePixelRatio || 1, 2)
    if (cv.width !== W * k) { cv.width = W * k; cv.height = H * k }
    g.setTransform(k, 0, 0, k, 0, 0)
    const all = pts.concat(cents ?? []), xs = all.map(p => p[0]), ys = all.map(p => p[1])
    const x0 = Math.min(...xs) - .4, x1 = Math.max(...xs) + .4, y0 = Math.min(...ys) - .4, y1 = Math.max(...ys) + .4
    const sx = (x: number) => (x - x0) / (x1 - x0) * W, sy = (y: number) => H - (y - y0) / (y1 - y0) * H
    g.clearRect(0, 0, W, H)
    if (region) { const n = 56; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + (i + .5) / n * (x1 - x0), y = y0 + (j + .5) / n * (y1 - y0)
      g.globalAlpha = .16; g.fillStyle = PAL[region(x, y) % PAL.length]; g.fillRect(i * W / n, H - (j + 1) * H / n, W / n + 1, H / n + 1) } }
    g.globalAlpha = 1
    pts.forEach((p, i) => { g.beginPath(); g.arc(sx(p[0]), sy(p[1]), 4, 0, 7); g.fillStyle = PAL[lab[i] % PAL.length]; g.fill()
      if (hollow?.some(h => h === p)) { g.strokeStyle = '#F5F3EC'; g.lineWidth = 1.5; g.stroke() } })
    lines?.forEach(l => { g.beginPath(); g.moveTo(sx(l.a[0]), sy(l.a[1])); g.lineTo(sx(l.b[0]), sy(l.b[1])); g.strokeStyle = l.c ?? '#E8B45B'; g.lineWidth = 3; g.stroke() })
    cents?.forEach((c, j) => { g.beginPath(); g.rect(sx(c[0]) - 8, sy(c[1]) - 8, 16, 16); g.fillStyle = PAL[j % PAL.length]; g.fill(); g.strokeStyle = '#F5F3EC'; g.lineWidth = 2.5; g.stroke() })
  })
  return <canvas ref={ref} width={640} height={440} className="w-full rounded border" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }} role="img" aria-label="Scatter plot of the data" />
}
