export type W = [number, number]
export const START: W = [2.4, 1.2]
export const loss = ([a, b]: W) => 0.5 * (a * a + 4 * b * b)
export const grad = ([a, b]: W): W => [a, 4 * b]
/** Gradient descent path; stops at ||grad|| < tol, on leaving the plot (|w| > 3), or after max steps. */
export function descend(eta: number, max = 60, tol = 0.01): W[] {
  const path: W[] = [START]
  while (path.length <= max) {
    const w = path[path.length - 1], g = grad(w)
    if (Math.hypot(...g) < tol) break
    const n: W = [w[0] - eta * g[0], w[1] - eta * g[1]]
    if (Math.max(Math.abs(n[0]), Math.abs(n[1])) > 3) break
    path.push(n)
  }
  return path
}
