import { useEffect, useRef } from 'react'

// A lightweight rotating geodesic-style mesh, independent of WebGL.
type Point = [number, number, number]
const vertices: Point[] = []
const edges: [number, number][] = []
const bands = 10, segments = 18
for (let j = 0; j <= bands; j++) {
  const lat = -Math.PI / 2 + Math.PI * j / bands
  for (let i = 0; i < segments; i++) {
    const lon = 2 * Math.PI * (i + (j % 2) * .5) / segments
    vertices.push([Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)])
  }
}
for (let j = 1; j < bands; j++) {
  for (let i = 0; i < segments; i++) {
    const a = j * segments + i
    edges.push([a, j * segments + (i + 1) % segments])
    edges.push([a, (j + 1) * segments + i])
    edges.push([a, (j + 1) * segments + (i + (j % 2 ? 1 : segments - 1)) % segments])
    if (j === 1) edges.push([a, i])
  }
}
function meshPath(angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const projected = vertices.map(([x, y, z]) => {
    const xx = x * c + z * s, zz = -x * s + z * c
    const yy = y * .98 - zz * .199
    const depth = y * .199 + zz * .98
    return [280 + 91 * xx, 280 - 91 * yy, depth]
  })
  let d = ''
  for (const [a,b] of edges) {
    const p = projected[a], q = projected[b]
    if (p[2] < 0 && q[2] < 0) continue
    let x1 = p[0], y1 = p[1], x2 = q[0], y2 = q[1]
    if (p[2] < 0 || q[2] < 0) {
      const t = p[2] / (p[2] - q[2])
      const x = x1 + t * (x2 - x1), y = y1 + t * (y2 - y1)
      if (p[2] < 0) { x1 = x; y1 = y } else { x2 = x; y2 = y }
    }
    d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`
  }
  return d
}
export default function GeometricGlobe({ reduced }: { reduced: boolean }) {
  const ref = useRef<SVGPathElement>(null)
  useEffect(() => {
    if (reduced) return
    let frame = 0, start: number | undefined, last = 0
    const tick = (now: number) => {
      if (start === undefined) start = now
      if (now - last >= 33) {
        ref.current?.setAttribute('d', meshPath((now - start) * .00016))
        last = now
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced])
  return <g transform="translate(280 280) scale(1.3) translate(-280 -280)">
    <circle cx="280" cy="280" r="92" fill="#08252d" />
    <circle cx="280" cy="280" r="92" fill="url(#sp-core)" opacity=".18" />
    <path ref={ref} d={meshPath(0)} fill="none" stroke="#c5ad79" strokeOpacity=".65" strokeWidth=".65" />
    <circle cx="280" cy="280" r="92" fill="none" stroke="#8fc9bf" strokeOpacity=".6" strokeWidth="1" />
  </g>
}
