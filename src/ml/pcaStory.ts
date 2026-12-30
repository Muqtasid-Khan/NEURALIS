import { dot, type V } from './pca3'
/** Fraction e of the single rigid rotation taking the data axes onto the principal axes. */
export function partialRotation(vectors: V[], e: number) {
  const [a, b, c] = vectors
  const det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])
  const R = [a, b, det < 0 ? c.map(x => -x) : c]
  const th = Math.acos(Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2)))
  let k = [R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]]
  if (Math.sin(th) < 1e-6) {
    const cols = [0, 1, 2].map(j => R.map((r, i) => r[j] + (i === j ? 1 : 0)))
    k = cols.sort((x, y) => dot(y, y) - dot(x, x))[0]
  }
  const len = Math.hypot(...k) || 1, u = k.map(x => x / len), cos = Math.cos(e * th), sin = Math.sin(e * th)
  return (p: V) => {
    const x = [u[1] * p[2] - u[2] * p[1], u[2] * p[0] - u[0] * p[2], u[0] * p[1] - u[1] * p[0]], d = dot(u, p)
    return p.map((v, i) => v * cos + x[i] * sin + u[i] * d * (1 - cos))
  }
}
