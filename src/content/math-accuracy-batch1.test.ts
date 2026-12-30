/**
 * Independent numerical verification — mathematical accuracy batch 1.
 *
 * Every reference value here is computed from a closed-form formula, an analytic
 * eigenvalue, a central finite difference, or a second algorithm (corner enumeration
 * for linear programmes, direct recursion for gradient descent), NOT by re-running the
 * production implementation. The production kernels are then compared against those
 * references so a shared bug cannot cancel itself out.
 */
import { describe, expect, it } from 'vitest'
import {
  exactLineSearch, inverse, matMul, matVec, jacobiEigen, powerIteration, F05, betainc,
  mseLoss, mseGrad, logLoss, logLossGrad, gdConstant, minkowski, chebyshev, cosine, cosineDistance,
  euclidean, tanimoto, workingHotellingBand, forwardStagewise,
} from '../ml/foundations'
import { simplex, optimum, CASES, vertices } from '../ml/lp'
import { backward, forward, INIT, type Act, type Cfg } from '../ml/backprop'
import { cloud, pca3, reconstruct } from '../ml/pca3'
import { descend, loss } from '../ml/gdStory'
import { nbFit, nbLogJoint, nbPosterior, olsFit, mse, r2, treeFit, treePredict } from '../ml/more'
import { kmStep, type KState } from '../ml/core'
import { svmFit } from '../ml/svm'
import optimization from './algorithms/optimization.en'
import distance from './algorithms/distance.en'
import gradientDescent from './algorithms/gradient-descent.en'
import type { Block } from './types'

const close = (a: number, b: number, digits = 6) => expect(a).toBeCloseTo(b, digits)

/** Independent corner enumeration for {Ax <= b, x >= 0} in two variables (Cramer's rule on every pair of boundary lines). */
function corners(A: number[][], b: number[]) {
  const lines = [...A.map((r, i) => [r[0], r[1], b[i]]), [-1, 0, 0], [0, -1, 0]]
  const pts: number[][] = []
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const [p, q] = [lines[i], lines[j]], det = p[0] * q[1] - p[1] * q[0]
    if (Math.abs(det) < 1e-12) continue
    const x = (p[2] * q[1] - p[1] * q[2]) / det, y = (p[0] * q[2] - p[2] * q[0]) / det
    if (lines.every(l => l[0] * x + l[1] * y <= l[2] + 1e-9)) pts.push([x, y])
  }
  return pts
}
const seeded = (seed: number) => { let s = seed >>> 0; return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296 } }
const normalCdf = (z: number) => 0.5 * (1 + (() => { // Abramowitz–Stegun 7.1.26, |error| < 1.5e-7
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x)
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-x * x)
  return z < 0 ? -erf : erf
})())
const blocks = (g: { chapters: { blocks: Block[] }[] }) => g.chapters.flatMap(c => c.blocks)
const tables = (g: { chapters: { blocks: Block[] }[] }) => blocks(g).filter((b): b is Extract<Block, { t: 'table' }> => b.t === 'table')

describe('linear algebra and eigen-decomposition', () => {
  it('inverse solves A x = b and multiplies back to the identity', () => {
    const A = [[4, 7, 2], [3, 6, 1], [2, 5, 3]], xt = [1, 2, 3], b = matVec(A, xt)
    const x = matVec(inverse(A), b)
    x.forEach((v, i) => close(v, xt[i], 9))
    matMul(A, inverse(A)).forEach((row, i) => row.forEach((v, j) => close(v, i === j ? 1 : 0, 9)))
  })

  it('Jacobi eigenpairs match the analytic spectrum of a 3x3 tridiagonal matrix', () => {
    const A = [[2, 1, 0], [1, 2, 1], [0, 1, 2]], e = jacobiEigen(A), expected = [2 + Math.SQRT2, 2, 2 - Math.SQRT2]
    e.values.forEach((v, i) => close(v, expected[i], 9))
    e.vectors.forEach((v, k) => {
      close(v.reduce((s, x) => s + x * x, 0), 1, 9)
      matVec(A, v).forEach((av, i) => close(av, e.values[k] * v[i], 9))
    })
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) close(e.vectors[i].reduce((s, x, k) => s + x * e.vectors[j][k], 0), 0, 9)
  })

  it('power iteration finds the dominant eigenpair of [[2,1],[1,2]]', () => {
    const r = powerIteration([[2, 1], [1, 2]], { start: [1, 0], maxIter: 500, tol: 1e-12 })
    expect(r.convergence.length).toBeGreaterThan(0)
    expect(r.residual).toBeLessThan(1e-8)
    close(r.lambda, 3, 9)
    expect(Math.abs(r.vector[0])).toBeCloseTo(1 / Math.SQRT2, 6)
    expect(Math.abs(r.vector[1])).toBeCloseTo(1 / Math.SQRT2, 6)
    // eigen guide exercise: two steps from (1,0), Rayleigh quotient 122/41
    const x1 = [2 / Math.sqrt(5), 1 / Math.sqrt(5)], x2 = [5 / Math.sqrt(41), 4 / Math.sqrt(41)]
    const Ax2 = matVec([[2, 1], [1, 2]], x2), rq = x2[0] * Ax2[0] + x2[1] * Ax2[1]
    close(rq, 122 / 41, 9)
    close(x1[0], 2 / Math.sqrt(5), 12)
  })

  it('the projection, 2x2 inverse and saddle examples in the guides are exact', () => {
    const A = [[1, 2], [3, 4]], inv = inverse(A)
    close(inv[0][0], -2, 12); close(inv[0][1], 1, 12); close(inv[1][0], 1.5, 12); close(inv[1][1], -0.5, 12)
    const proj = 7 / 2, res = [3 - proj, 4 - proj] // b=(3,4) onto a=(1,1)
    close(res[0], -0.5, 12); close(res[1], 0.5, 12)
    close(res[0] + res[1], 0, 12) // residual orthogonal to a
    const H = [[2, -4], [-4, 2]], e = jacobiEigen(H)
    close(e.values[0], 6, 10); close(e.values[1], -2, 10)
  })
})

describe('linear programming and the simplex tableau', () => {
  it('product-mix example: simplex equals independent corner enumeration and the guide captions', () => {
    const lp = CASES[0].lp, r = simplex(lp)
    expect(r.status).toBe('optimal')
    if (r.status !== 'optimal') return
    close(r.x[0], 2, 9); close(r.x[1], 6, 9); close(r.z, 36, 9)
    const pts = corners(lp.A, lp.b)
    const best = Math.max(...pts.map(p => lp.c[0] * p[0] + lp.c[1] * p[1]))
    close(best, 36, 9)
    expect(pts.length).toBe(5)
    expect(r.steps.length).toBe(4)
    expect(r.steps[1].note).toContain('x1 enters, s1 leaves')
    expect(r.steps[2].note).toContain('x2 enters, s3 leaves')
    expect(r.steps[3].note).toContain('s1 enters, s2 leaves')
    const captions = tables(optimization).map(t => t.caption).filter(c => /enters|Optimal|Initial tableau/.test(c))
    expect(captions.length).toBe(4)
    expect(captions[0]).toMatch(/Initial tableau.*x1 enters, s1 leaves.*ratios 4 and 6/)
    expect(captions[1]).toMatch(/x2 enters, s3 leaves.*ratios 6 and 3/)
    expect(captions[2]).toMatch(/s1 enters, s2 leaves.*ratios 4 and 2/)
    expect(captions[3]).toMatch(/Optimal/)
    // every tableau row in the guide equals the kernel tableau numerically
    const numeric = (s: string) => { const t = s.replace(/−/g, '-'), parts = t.split('/').map(Number); return parts.length === 2 ? parts[0] / parts[1] : parts[0] }
    const guideTables = tables(optimization).filter(t => /enters|Optimal|Initial tableau/.test(t.caption))
    guideTables.forEach((t, k) => {
      const rows = t.rows.map(row => row.slice(1).map(numeric))
      expect(rows.length).toBe(r.steps[k].rows.length)
      rows.forEach((row, i) => row.forEach((v, j) => close(v, r.steps[k].rows[i][j], 9)))
    })
  })

  it('tableau simplex agrees with independent corner enumeration on 30 seeded two-variable LPs', () => {
    const rand = seeded(20261227)
    for (let c = 0; c < 30; c++) {
      const A = Array.from({ length: 3 }, () => [1 + Math.floor(rand() * 4), 1 + Math.floor(rand() * 4)])
      const b = Array.from({ length: 3 }, () => 2 + Math.floor(rand() * 20))
      const obj = [Math.floor(rand() * 7), Math.floor(rand() * 7)]
      const r = simplex({ c: obj, A, b })
      expect(r.status).toBe('optimal')
      if (r.status !== 'optimal') continue
      const pts = corners(A, b)
      const best = Math.max(...pts.map(p => obj[0] * p[0] + obj[1] * p[1]))
      close(r.z, best, 7)
      A.forEach((row, i) => expect(row[0] * r.x[0] + row[1] * r.x[1]).toBeLessThanOrEqual(b[i] + 1e-7))
      close(obj[0] * r.x[0] + obj[1] * r.x[1], r.z, 8)
    }
  })

  it('classifies the other catalogue cases and the two-phase example', () => {
    expect(optimum(CASES[1].lp).status).toBe('multiple optima')
    expect(optimum(CASES[2].lp).status).toBe('optimal')
    expect(optimum(CASES[3].lp).status).toBe('unbounded')
    expect(optimum(CASES[4].lp).status).toBe('infeasible')
    // two-phase guide example: min 2x+3y s.t. x+y >= 4, x <= 3, x,y >= 0
    const pts = [[3, 1], [0, 4], [3, 4]].filter(([x, y]) => x + y >= 4 - 1e-12 && x <= 3 + 1e-12)
    const cost = (p: number[]) => 2 * p[0] + 3 * p[1]
    const best = Math.min(...pts.map(cost))
    close(best, 9, 12)
    expect(pts.find(p => cost(p) === best)).toEqual([3, 1])
  })

  it('rejects a negative right-hand side that needs phase I', () => {
    expect(() => simplex({ c: [1, 1], A: [[1, 1]], b: [-1] })).toThrow(RangeError)
  })
})

describe('optimization worked examples: gradient descent, steepest descent, Newton, Lagrange, KKT', () => {
  it('two descent steps on (x-3)^2 with step 0.1', () => {
    const xs = gdConstant({ a: 1, b: -6, c: 9 }, 0, 0.1, 2)
    close(xs[1], 0.6, 12); close(xs[2], 1.08, 12)
    close((xs[2] - 3) / (xs[1] - 3), 0.8, 12)
  })

  it('exact line search on diag(1,100) matches the closed form and orthogonalises the gradient', () => {
    const H = [[1, 0], [0, 100]], g = [1, 100], d = [-1, -100]
    const alpha = exactLineSearch(g, d, H), expected = 10001 / 1000001
    close(alpha, expected, 12)
    const theta1 = [1 - alpha * 1, 1 - alpha * 100]
    close(theta1[0], 0.98999901, 7); close(theta1[1], -0.00009901, 7)
    const gNew = [g[0] + alpha * 1 * d[0], g[1] + alpha * 100 * d[1]]
    close(gNew[0] * d[0] + gNew[1] * d[1], 0, 10) // new gradient orthogonal to the search direction
  })

  it('steepest-descent example on the ill-conditioned quadratic (analytic 2x2 reference)', () => {
    const H = [[1.02, 0.98], [0.98, 1.02]], c = [-2.82, -3.18]
    const f = (x: number[]) => 0.5 * (x[0] * (H[0][0] * x[0] + H[0][1] * x[1]) + x[1] * (H[1][0] * x[0] + H[1][1] * x[1])) + c[0] * x[0] + c[1] * x[1]
    const g = (x: number[]) => [H[0][0] * x[0] + H[0][1] * x[1] + c[0], H[1][0] * x[0] + H[1][1] * x[1] + c[1]]
    const eig = jacobiEigen(H)
    close(eig.values[0], 2, 10); close(eig.values[1], 0.04, 10); close(eig.values[0] / eig.values[1], 50, 8)
    const xStar = [-H[1][1] * c[0] + H[0][1] * c[1], H[1][0] * c[0] - H[0][0] * c[1]].map(v => v / (H[0][0] * H[1][1] - H[0][1] * H[1][0]))
    close(xStar[0], -3, 9); close(xStar[1], 6, 9); close(f(xStar), -5.31, 9)
    const x0 = [0, 5], g0 = g(x0), Hg0 = [H[0][0] * g0[0] + H[0][1] * g0[1], H[1][0] * g0[0] + H[1][1] * g0[1]]
    const alpha = (g0[0] * g0[0] + g0[1] * g0[1]) / (g0[0] * Hg0[0] + g0[1] * Hg0[1])
    close(alpha, 0.500784, 6)
    const x1 = [x0[0] - alpha * g0[0], x0[1] - alpha * g0[1]], g1 = g(x1)
    close(x1[0], -1.04163, 4); close(x1[1], 4.03849, 4)
    close(g1[0], 0.07526, 4); close(g1[1], -0.08153, 4)
    close(g0[0] * g1[0] + g0[1] * g1[1], 0, 9)
    close(f(x0), -3.15, 10); close(f(x1), -5.156341, 5)
    // one Newton step on a quadratic reaches the minimum exactly
    const newton = [x0[0] - (H[1][1] * g0[0] - H[0][1] * g0[1]) / (H[0][0] * H[1][1] - H[0][1] * H[1][0]), x0[1] - (-H[1][0] * g0[0] + H[0][0] * g0[1]) / (H[0][0] * H[1][1] - H[0][1] * H[1][0])]
    close(newton[0], -3, 9); close(newton[1], 6, 9)
  })

  it('Lagrange multiplier and KKT examples satisfy their first-order conditions', () => {
    // min x^2+y^2 s.t. x+y=2
    const x = 1, y = 1, lambda = 2
    close(2 * x, lambda, 12); close(2 * y, lambda, 12); close(x + y, 2, 12); close(x * x + y * y, 2, 12)
    // min (x-3)^2 s.t. x <= 1: stationarity 2(x-3)+mu=0, mu >= 0, mu*g=0
    const xk = 1, mu = 4, gk = xk - 1
    close(2 * (xk - 3) + mu, 0, 12); expect(mu).toBeGreaterThanOrEqual(0); expect(gk).toBeLessThanOrEqual(0); close(mu * gk, 0, 12)
    // Hessian test f = x^3 - 3x + y^2 at (1,0) and (-1,0)
    const e1 = jacobiEigen([[6, 0], [0, 2]]), e2 = jacobiEigen([[-6, 0], [0, 2]])
    expect(e1.values.every(v => v > 0)).toBe(true); expect(e2.values[0] * e2.values[1]).toBeLessThan(0)
    close(1 - 3 + 0, -2, 12); close(-1 + 3 + 0, 2, 12)
  })

  it('gradient story: first step, losses, and the stopping step', () => {
    const path = descend(0.3)
    close(path[1][0], 1.68, 12); close(path[1][1], -0.24, 12); close(loss(path[1]), 1.5264, 12)
    close(loss(path[0]), 5.76, 12)
    expect(path.length).toBe(17) // steps 0..16: the first iterate with ||grad|| < 0.01 is step 16
    const g = (w: number[]) => Math.hypot(w[0], 4 * w[1])
    expect(g(path[path.length - 1])).toBeLessThan(0.01)
    expect(g(path[path.length - 2])).toBeGreaterThanOrEqual(0.01)
    // divergence: with eta = 0.9 the very first step would have |w2| = 3.12 > 3, so the path stops at once;
    // with eta = 0.51 the second coordinate oscillates with growing magnitude 1.2 * 1.04^k and leaves the plot
    expect(descend(0.9).length).toBe(1)
    const divergent = descend(0.51)
    expect(divergent.length).toBeGreaterThan(20)
    expect(Math.abs(divergent[divergent.length - 1][1])).toBeGreaterThan(2.5)
    expect(Math.hypot(divergent[divergent.length - 1][0], 4 * divergent[divergent.length - 1][1])).toBeGreaterThan(0.01)
  })

  it('cleans the line-search exercise text and keeps the wait artefact out of the guides', () => {
    const text = blocks(gradientDescent).map(b => JSON.stringify(b)).join(' ')
    expect(text).not.toMatch(/— wait, compute/)
    expect(text).toContain('0.9900, −0.0001')
  })
})

describe('distance and similarity', () => {
  it('Minkowski example values and the 0.5-order triangle violation', () => {
    const a = [2, 1], b = [-0.5, 0.8], c = [0, 0]
    close(minkowski(a, b, 1), 2.7, 12); close(minkowski(a, b, 2), Math.sqrt(6.29), 12); close(chebyshev(a, b), 2.5, 12)
    const dp = (u: number[], v: number[], p: number) => Math.pow(Math.abs(u[0] - v[0]) ** p + Math.abs(u[1] - v[1]) ** p, 1 / p)
    close(dp(a, b, 0.5), 4.1142, 4); close(minkowski(a, c, 1), 3, 12); close(minkowski(a, c, 2), Math.sqrt(5), 12)
    expect(() => minkowski(a, b, 0.5)).toThrow(RangeError) // the kernel accepts only p >= 1
    expect(dp([1, 0], [0, 1], 0.5)).toBeGreaterThan(dp([1, 0], [0, 0], 0.5) + dp([0, 0], [0, 1], 0.5))
  })

  it('rank swap between B and C happens near p = 1.342, not 1.36', () => {
    const a = [2, 1], b = [-0.5, 0.8], c = [0, 0]
    const diff = (p: number) => minkowski(a, b, p) - minkowski(a, c, p)
    expect(diff(1.33)).toBeLessThan(0); expect(diff(1.35)).toBeGreaterThan(0)
    let lo = 1.33, hi = 1.35
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (diff(m) < 0) lo = m; else hi = m }
    close((lo + hi) / 2, 1.34167, 4)
    expect(tables(distance).length).toBeGreaterThan(0)
  })

  it('exercise: cosine and Euclidean rankings for query (0.9, 0.1)', () => {
    const q = [0.9, 0.1], cands = [[1, 0], [1, 1], [0, 1]]
    close(euclidean(q, cands[0]), 0.141421, 5); close(euclidean(q, cands[1]), 0.905539, 5); close(euclidean(q, cands[2]), 1.272792, 5)
    close(cosine(q, cands[0]), 0.993884, 5); close(cosine(q, cands[1]), 0.780869, 5); close(cosine(q, cands[2]), 0.110432, 5)
    const answers = blocks(distance).filter((b): b is Extract<Block, { t: 'exercises' }> => b.t === 'exercises').flatMap(b => b.items.map(i => i.answer)).join(' ')
    expect(answers).toContain('0.110')
    expect(answers).not.toContain('0.078')
  })

  it('cosine distance breaks the triangle inequality off the unit sphere; tanimoto agrees with Jaccard', () => {
    const u = [1, 0], v = [1, 0.1], w = [0, 1]
    close(cosineDistance(u, w), 1, 12)
    const detour = cosineDistance(u, v) + cosineDistance(v, w)
    close(detour, 0.905459, 5); expect(detour).toBeLessThan(cosineDistance(u, w))
    close(tanimoto([1, 1, 1, 0], [0, 1, 1, 1]), 0.5, 12)
  })
})

describe('probability, statistics and Bayes', () => {
  it('eight-observation t interval: mean, s, SE, t crit and interval', () => {
    const x = [2, 4, 4, 4, 5, 5, 7, 9], n = x.length, mean = x.reduce((s, v) => s + v, 0) / n
    const ss = x.reduce((s, v) => s + (v - mean) ** 2, 0), s2 = ss / (n - 1), se = Math.sqrt(s2 / n), t = 2.364624
    close(mean, 5, 12); close(ss, 32, 12); close(s2, 32 / 7, 12); close(Math.sqrt(s2), 2.13809, 5); close(se, 0.755929, 5)
    close(mean - t * se, 3.21255, 4); close(mean + t * se, 6.78745, 4)
    // t crit for df 7 is also produced by the kernel's working-hotelling band (n=8, p=2 -> df 6 is different)
    const band = workingHotellingBand([[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [1, 8]], [2, 4, 4, 4, 5, 5, 7, 9], [4])
    close(band.Fcrit, F05(2, 6), 9); close(band.tCrit, 2.446912, 4) // t(0.975, 6)
    close(band.band[0].fit, 5 - (34 / 42) * 0.5, 9) // fitted mean at x = 4 for this sample
  })

  it('z-test and fair-die CLT tail', () => {
    close(2 * (1 - normalCdf(2)), 0.0455003, 6)
    close(35 / 12, 2.916667, 6); close(91 / 6, 15.166667, 6)
    const se = Math.sqrt((35 / 12) / 36), z = 0.5 / se
    close(se, 0.284637, 5); close(z, 1.75662, 4); close(1 - normalCdf(z), 0.03949, 4)
  })

  it('regression example (1,2)...(5,5): slope 0.6, intercept 2.2, R^2 0.6', () => {
    const x = [1, 2, 3, 4, 5], y = [2, 4, 5, 4, 5]
    const f = olsFit(x, y)
    close(f.a, 0.6, 12); close(f.b, 2.2, 12); close(f.a * 6 + f.b, 5.8, 12); close(r2(x, y, f.a, f.b), 0.6, 12)
    // independent sums
    const mx = 3, my = 4, Sxx = x.reduce((s, v) => s + (v - mx) ** 2, 0), Sxy = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0)
    close(Sxx, 10, 12); close(Sxy, 6, 12); close(Sxy / Sxx, 0.6, 12); close(my - (Sxy / Sxx) * mx, 2.2, 12)
  })

  it('Bayes screening: PPV at 1% prevalence and after a positive then a negative', () => {
    // guide example: sensitivity 90%, false-positive rate 5%, prevalence 1%
    const prior = 0.01, sens = 0.9, fpr = 0.05, pPos = prior * sens + (1 - prior) * fpr
    close(pPos, 0.0585, 12); close(prior * sens / pPos, 0.153846, 6)
    close(sens / fpr, 18, 12); close((1 - sens) / (1 - fpr), 0.105263, 6)
    const postPos = prior * sens / pPos, odds = (postPos / (1 - postPos)) * ((1 - sens) / (1 - fpr))
    close(odds / (1 + odds), 0.01878, 4)
  })

  it('Gaussian Naive Bayes worked example matches an independent log-density computation', () => {
    const X = [[1, 2], [3, 4], [5, 5], [7, 9]], y = [0, 0, 1, 1], m = nbFit({ X, y })
    const q = [3, 4], s = nbLogJoint(m, q), p = nbPosterior(m, q)
    close(s[0], -3.531025, 5); close(s[1], -8.849171, 5); close(p[0], 0.995122, 5); close(p[0] + p[1], 1, 12)
    const logN = (x: number, mu: number, v: number) => -0.5 * Math.log(2 * Math.PI * v) - (x - mu) ** 2 / (2 * v)
    const ref0 = Math.log(0.5) + logN(3, 2, 1) + logN(4, 3, 1), ref1 = Math.log(0.5) + logN(3, 6, 1) + logN(4, 7, 4)
    close(ref0, s[0], 5); close(ref1, s[1], 5)
    close(1 / (1 + Math.exp(ref0 - ref1)), p[1], 5)
  })
})

describe('core ML algorithms against independent references', () => {
  it('k-means five-number example: inertia checkpoints 168.000001, 67.990001, 43.998001, 6.666001', () => {
    const X = [[1], [2.001], [4], [10], [12]]
    // checkpoint after moving the centres to 1 and 7.00025 but before reassigning (independent arithmetic)
    const moved = (2.001 - 7.00025) ** 2 + (4 - 7.00025) ** 2 + (10 - 7.00025) ** 2 + (12 - 7.00025) ** 2
    close(moved, 67.990001, 5)
    const s0: KState = { cents: [[1], [2]], labels: [0, 1, 1, 1, 1], inertia: 168.000001, iter: 0, converged: false }
    // kmStep performs move + reassign together, so it reports the post-reassignment inertia
    const s1 = kmStep(X, s0), s2 = kmStep(X, s1), s3 = kmStep(X, s2)
    close(s1.inertia, 43.998001, 5); close(s2.inertia, 6.666001, 5); close(s3.inertia, 6.666001, 5)
    expect(s1.labels).toEqual([0, 0, 0, 1, 1]); expect(s2.labels).toEqual([0, 0, 0, 1, 1]); expect(s3.converged).toBe(true)
    close(s2.cents[0][0], 7.001 / 3, 9); close(s2.cents[1][0], 11, 9)
  })

  it('backprop gradients match central finite differences for every activation and output link', () => {
    const h = 1e-6
    for (const act of ['sigmoid', 'tanh', 'relu'] as Act[]) for (const linear of [false, true]) {
      const cfg: Cfg = { x: [0.7, -1.3], y: 0.4, act, linear }, g = backward(INIT, cfg).grad
      expect(g.every(Number.isFinite)).toBe(true)
      g.forEach((gi, i) => {
        const plus = INIT.map((v, j) => (j === i ? v + h : v)), minus = INIT.map((v, j) => (j === i ? v - h : v))
        const fd = (forward(plus, cfg).loss - forward(minus, cfg).loss) / (2 * h)
        expect(Math.abs(gi - fd)).toBeLessThan(1e-5)
      })
      expect(forward(INIT, cfg).out).toBeGreaterThanOrEqual(0)
    }
  })

  it('PCA worked example: covariance, eigenpairs, explained share and reconstruction error', () => {
    const X = [[-2, -1], [-1, -2], [1, 2], [2, 1]], n = X.length
    const mean = [0, 1].map(j => X.reduce((s, r) => s + r[j], 0) / n)
    mean.forEach(v => close(v, 0, 12))
    const cov = [0, 1].map(i => [0, 1].map(j => X.reduce((s, r) => s + (r[i] - mean[i]) * (r[j] - mean[j]), 0) / (n - 1)))
    close(cov[0][0], 10 / 3, 12); close(cov[0][1], 8 / 3, 12); close(cov[1][1], 10 / 3, 12)
    const e = jacobiEigen(cov)
    close(e.values[0], 6, 10); close(e.values[1], 2 / 3, 10)
    expect(Math.abs(e.vectors[0][0])).toBeCloseTo(1 / Math.SQRT2, 8)
    expect(Math.abs(e.vectors[0][1])).toBeCloseTo(1 / Math.SQRT2, 8)
    close(6 / (6 + 2 / 3), 0.9, 12)
    close(2 / (n - 1), 2 / 3, 12) // sum of squared projection errors (0.5 each) divided by n-1
  })

  it('PCA lab identity: per-sample reconstruction MSE = (n-1)/n x discarded eigenvalues', () => {
    const X = cloud(80, 0.85, 0.3, 4), p = pca3(X), n = X.length
    close(reconstruct(p, 1).mse, ((n - 1) / n) * (p.values[1] + p.values[2]), 9)
    close(reconstruct(p, 2).mse, ((n - 1) / n) * p.values[2], 9)
    close(reconstruct(p, 3).mse, 0, 12)
    // covariance is symmetric and the eigenpairs satisfy C v = lambda v
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) close(p.cov[i][j], p.cov[j][i], 12)
    p.vectors.forEach((v, k) => matVec(p.cov, v).forEach((cv, i) => close(cv, p.values[k] * v[i], 8)))
  })

  it('decision tree split example: threshold 3.5 is chosen and the impurities match', () => {
    const X = [1, 2, 3, 4, 5, 6, 7, 8].map(v => [v]), y = [0, 0, 0, 1, 0, 1, 1, 1]
    const gini = (ys: number[]) => { const p = ys.filter(v => v === 1).length / ys.length; return 1 - p * p - (1 - p) * (1 - p) }
    close(gini(y), 0.5, 12)
    const left = y.filter((_, i) => X[i][0] <= 3.5), right = y.filter((_, i) => X[i][0] > 3.5)
    close((left.length * gini(left) + right.length * gini(right)) / y.length, 0.2, 12)
    close(gini([0, 0, 0, 1]), 0.375, 12); close(gini([0, 1, 1, 1]), 0.375, 12)
    const entropy = (ys: number[]) => { const p = ys.filter(v => v === 1).length / ys.length; return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)) }
    close(1 - (5 / 8) * entropy([1, 0, 1, 1, 1]), 0.548795, 5)
    const t = treeFit(X, y, 1)
    expect('t' in t && t.t).toBe(3.5)
    expect(treePredict(t, [1])).toBe(0); expect(treePredict(t, [8])).toBe(1)
  })

  it('SVM three-point example: w = (0.5, 0.5), b = 0, width 2.828427, primal = dual = 0.25', () => {
    const d = { X: [[1, 1], [2, 2], [-1, -1]], y: [1, 1, 0] }
    const m = svmFit(d, 10, 'linear', 1)
    expect(m.converged).toBe(true)
    close(m.alpha[0], 0.25, 4); expect(Math.abs(m.alpha[1])).toBeLessThan(1e-3); close(m.alpha[2], 0.25, 4)
    close(m.b, 0, 3)
    close(m.f([1, 1]), 1, 3); close(m.f([2, 2]), 2, 3); close(m.f([-1, -1]), -1, 3); close(m.f([0.5, 1]), 0.75, 3)
    close(m.width, 2 * Math.SQRT2, 3)
    close(0.5 * (0.5 ** 2 + 0.5 ** 2), 0.25, 12)
  })

  it('loss-function examples: BCE, squared error, Huber location, and one gradient step', () => {
    close(logLoss([[1, 0]], [1], [2, 0]), Math.log(1 + Math.exp(-2)), 12) // 0.126928
    const sig2 = 1 / (1 + Math.exp(-2)); close((sig2 - 1) ** 2, 0.014212, 5)
    const data = [1, 2, 3, 4, 100], mean = data.reduce((s, v) => s + v, 0) / data.length
    close(mean, 22, 12)
    const sq = (p: number) => data.reduce((s, v) => s + (v - p) ** 2, 0) / data.length
    close(sq(22), 1522, 9); close(sq(3), 1883, 9)
    // Huber(delta=1) subgradient at p=3 is zero: residuals -2,-1,0,1,97 -> -1,-1,0,1,1
    const sub = [-2, -1, 0, 1, 97].reduce((s, r) => s + (Math.abs(r) > 1 ? Math.sign(r) : r), 0)
    close(sub, 0, 12)
    // one gradient step on (1,2),(2,4),(3,5),(4,8) with eta=0.05 from zero
    const x = [1, 2, 3, 4], y = [2, 4, 5, 8], n = 4
    const gb = (2 / n) * y.reduce((s, v) => s - v, 0), gw = (2 / n) * x.reduce((s, v, i) => s - v * y[i], 0)
    close(gb, -9.5, 12); close(gw, -28.5, 12)
    const b1 = -0.05 * gb, w1 = -0.05 * gw
    close(b1, 0.475, 12); close(w1, 1.425, 12)
    close(mse(x, y, w1, b1), 0.9646875, 9); close(mse(x, y, 0, 0), 27.25, 12)
    const f = olsFit(x, y); close(f.a, 1.9, 12); close(f.b, 0, 12); close(mse(x, y, f.a, f.b), 0.175, 12)
    // gradient of the MSE objective matches finite differences and the analytic 2/n X^T (Xb - y)
    const Xd = [[1, 1], [1, 2], [1, 3], [1, 4]], beta = [0.475, 1.425], h = 1e-6
    const g = mseGrad(Xd, y, beta)
    g.forEach((gi, i) => { const p = beta.map((v, j) => j === i ? v + h : v), m = beta.map((v, j) => j === i ? v - h : v); close(gi, (mseLoss(Xd, y, p) - mseLoss(Xd, y, m)) / (2 * h), 6) })
    const r = y.map((v, i) => beta[0] + beta[1] * x[i] - v)
    close(g[0], (2 / n) * r.reduce((s, v) => s + v, 0), 10); close(g[1], (2 / n) * r.reduce((s, v, i) => s + v * x[i], 0), 10)
    const gl = logLossGrad(Xd, [0, 0, 1, 1], [0.2, 0.3])
    gl.forEach((gi, i) => { const p = [0.2, 0.3].map((v, j) => j === i ? v + h : v), m = [0.2, 0.3].map((v, j) => j === i ? v - h : v); close(gi, (logLoss(Xd, [0, 0, 1, 1], p) - logLoss(Xd, [0, 0, 1, 1], m)) / (2 * h), 6) })
  })

  it('calculus guide: gradient, directional derivative, Hessian and Jacobian by finite differences', () => {
    const f = (x: number, y: number) => x * x + 3 * x * y, h = 1e-6
    const gx = (f(1 + h, 2) - f(1 - h, 2)) / (2 * h), gy = (f(1, 2 + h) - f(1, 2 - h)) / (2 * h)
    close(gx, 8, 6); close(gy, 3, 6); close(0.6 * gx + 0.8 * gy, 7.2, 6)
    close(Math.hypot(gx, gy), Math.sqrt(73), 5)
    const q = (x: number, y: number) => x * x + y * y - x * y, h2 = 1e-4
    const H = [[(q(1 + h2, 0) - 2 * q(1, 0) + q(1 - h2, 0)) / h2 ** 2, (q(h2, h2) - q(h2, -h2) - q(-h2, h2) + q(-h2, -h2)) / (4 * h2 * h2)], [0, (q(0, 1 + h2) - 2 * q(0, 1) + q(0, 1 - h2)) / h2 ** 2]]
    H[1][0] = H[0][1]
    const e = jacobiEigen(H); close(e.values[0], 3, 4); close(e.values[1], 1, 4)
    // Jacobian of (xy, x+y) at (2,3): rows (3,2) and (1,1)
    const j00 = ((2 + h) * 3 - (2 - h) * 3) / (2 * h), j01 = (2 * (3 + h) - 2 * (3 - h)) / (2 * h)
    const j10 = ((2 + h) + 3 - (2 - h) - 3) / (2 * h), j11 = (2 + 3 + h - 2 - 3 + h) / (2 * h)
    close(j00, 3, 6); close(j01, 2, 6); close(j10, 1, 6); close(j11, 1, 6)
  })

  it('regularization guide: stagewise path and ridge crossing on the nine-point cubic', () => {
    const XS = [0.4, 0.9, 1.3, 1.8, 2.2, 2.7, 3.1, 3.6, 4.0], YS = [1.6, 2.3, 2.0, 3.4, 3.8, 4.0, 5.1, 5.8, 6.0]
    const X = XS.map(x => { const t = (x - 2.2) / 1.5; return [t, t * t, t * t * t] }), y = YS.map(v => v - 3.8)
    const path = forwardStagewise(X, y, 0.05, 120), end = path[path.length - 1].alphas
    expect(path[1].order).toEqual([2]) // the cubic term is selected first
    expect(path.findIndex(s => s.order.includes(0))).toBe(7) // six cubic steps, then the linear term enters
    expect(path.findIndex(s => s.order.includes(1))).toBe(43) // the quadratic term enters only at step 43
    close(end[0], 2.15, 9); close(end[1], 0.15, 9); close(end[2], -0.2, 9)
    // ridge coefficients (X^T X + lambda I)^-1 X^T y computed with the production inverse, checked against the guide's claims
    const XtX = [0, 1, 2].map(i => [0, 1, 2].map(j => X.reduce((s, r) => s + r[i] * r[j], 0)))
    const Xty = [0, 1, 2].map(i => X.reduce((s, r, k) => s + r[i] * y[k], 0))
    const ridge = (lam: number) => matVec(inverse(XtX.map((r, i) => r.map((v, j) => v + (i === j ? lam : 0)))), Xty)
    const c3 = (lam: number) => ridge(lam)[2]
    expect(c3(0.1)).toBeLessThan(0); expect(c3(0.3)).toBeGreaterThan(0)
    let lo = 0.1, hi = 0.3
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (c3(m) < 0) lo = m; else hi = m }
    close((lo + hi) / 2, 0.1261, 3) // the cubic coefficient crosses zero near lambda = 0.126, not 0.3
    const e = jacobiEigen(XtX); close(e.values[0] / e.values[2], 26.01, 2) // Gram condition number in the chart caption
  })

  it('quantile helpers used in the statistics guide: F(0.95; 1,7), F(0.95; 2,10), F(0.95; 5,20) and Beta CDF', () => {
    close(F05(1, 7), 5.5914, 3); close(F05(2, 10), 4.1028, 3); close(F05(5, 20), 2.7109, 3)
    close(betainc(0.5, 2, 3), 0.6875, 10) // integral of Beta(2,3) density up to 0.5 = 11/16
    close(betainc(0.3, 1, 1), 0.3, 12)
  })

  it('vertex helper agrees with the independent corner enumeration on the catalogue cases', () => {
    const lp = CASES[0].lp, v = vertices(lp).map(p => p.map(x => +x.toFixed(6))).sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const c = corners(lp.A, lp.b).map(p => p.map(x => +x.toFixed(6))).sort((a, b) => a[0] - b[0] || a[1] - b[1])
    expect(v).toEqual(c)
  })
})
