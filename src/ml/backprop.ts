export type Act = 'sigmoid' | 'tanh' | 'relu'
/** 2-2-1 network. p = [w11, w12, w21, w22, b1, b2, v1, v2, c]; w_ij joins input j to hidden unit i. */
export type Params = number[]
export const INIT: Params = [0.5, -0.4, 0.3, 0.8, 0.1, -0.2, 0.7, -0.6, 0.2]
export const NAMES = ['w11', 'w12', 'w21', 'w22', 'b1', 'b2', 'v1', 'v2', 'c']
const sig = (z: number) => 1 / (1 + Math.exp(-z))
export const F: Record<Act, { f: (z: number) => number; d: (z: number) => number }> = {
  sigmoid: { f: sig, d: z => sig(z) * (1 - sig(z)) },
  tanh: { f: Math.tanh, d: z => 1 - Math.tanh(z) ** 2 },
  relu: { f: z => Math.max(0, z), d: z => (z > 0 ? 1 : 0) },
}
export interface Cfg { x: [number, number]; y: number; act: Act; linear?: boolean }
export function forward(p: Params, { x, y, act, linear }: Cfg) {
  const z = [p[0] * x[0] + p[1] * x[1] + p[4], p[2] * x[0] + p[3] * x[1] + p[5]]
  const h = z.map(F[act].f), zo = p[6] * h[0] + p[7] * h[1] + p[8], out = linear ? zo : sig(zo)
  return { z, h, zo, out, loss: 0.5 * (out - y) ** 2 }
}
export function backward(p: Params, c: Cfg) {
  const n = forward(p, c), dOut = (n.out - c.y) * (c.linear ? 1 : n.out * (1 - n.out))
  const dH = [0, 1].map(i => dOut * p[6 + i] * F[c.act].d(n.z[i]))
  const grad = [dH[0] * c.x[0], dH[0] * c.x[1], dH[1] * c.x[0], dH[1] * c.x[1], dH[0], dH[1], dOut * n.h[0], dOut * n.h[1], dOut]
  return { ...n, dOut, dH, grad }
}
export const update = (p: Params, c: Cfg, eta: number) => { const g = backward(p, c).grad; return p.map((v, i) => v - eta * g[i]) }
export function train(p: Params, c: Cfg, eta: number, steps: number) {
  const history = [forward(p, c)]
  for (let k = 0; k < steps; k++) { p = update(p, c, eta); history.push(forward(p, c)) }
  return history
}
