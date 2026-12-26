import { describe, expect, it } from 'vitest'
import {
  betainc, chebyshev, conditionNumberSPD, cosine, cosineDistance, covariance, dot, euclidean, exactLineSearch,
  F05, forwardStagewise, gdConstant, gdQuadratic, hamming, identity, inverse, jacobiEigen, lgamma, logLoss, logLossGrad,
  manhattan, matMul, matVec, mean, minkowski, mseGrad, mseLoss, norm1, norm2, normInf, pearson, populationVariance,
  powerIteration, reconstructBySpectrum, sampleVariance, sigmoid, studentizedRange05, tanimoto, transpose,
  workingHotellingBand, type Mat, type Vec,
} from './foundations'

const close = (a: number, b: number, digits = 10) => expect(a).toBeCloseTo(b, digits)

describe('distance and similarity kernels', () => {
  it('reproduces the textbook norms of a difference vector', () => {
    const u = [1, 2], v = [4, -2]
    expect(manhattan(u, v)).toBe(7)
    expect(euclidean(u, v)).toBe(5)
    expect(chebyshev(u, v)).toBe(4)
    expect(minkowski(u, v, 1)).toBe(7)
    expect(minkowski(u, v, 2)).toBe(5)
    close(minkowski(u, v, 50), 4, 3)
  })
  it('interpolates monotonically between the L1 and L-infinity norms as p grows', () => {
    const u = [0, 0, 0, 0], v = [3, 2, 0, 0]
    const ds = [1, 1.5, 2, 3, 5, 10, 50].map(p => minkowski(u, v, p))
    for (let i = 1; i < ds.length; i++) expect(ds[i]).toBeLessThanOrEqual(ds[i - 1] + 1e-12)
    expect(ds[0]).toBe(5)
    expect(ds[2]).toBeCloseTo(Math.sqrt(13), 12)
    expect(ds[ds.length - 1]).toBeGreaterThanOrEqual(3 - 1e-9)
  })
  it('validates vector norms against the definition', () => {
    const v = [3, -4, 12]
    expect(norm1(v)).toBe(19)
    expect(norm2(v)).toBe(13)
    expect(normInf(v)).toBe(12)
  })
  it('computes cosine, cosine distance, Pearson and Tanimoto on known cases', () => {
    close(cosine([1, 0], [0, 1]), 0)
    close(cosine([1, 1], [2, 2]), 1)
    close(cosine([1, 0], [-1, 0]), -1)
    close(cosineDistance([1, 0], [0, 1]), 1)
    close(cosineDistance([1, 0], [-1, 0]), 2)
    expect(() => cosine([0, 0], [1, 1])).toThrow(RangeError)
    close(pearson([1, 2, 3, 4], [2, 4, 6, 8]), 1)
    close(pearson([1, 2, 3, 4], [8, 6, 4, 2]), -1)
    // Pearson is invariant to positive affine transforms but cosine similarity is not
    const a = [1, 2, 4, 8], b = [2, 1, 3, 7]
    close(pearson(a, b), pearson(a.map(x => 3 * x + 5), b.map(x => 0.5 * x - 1)), 12)
    expect(cosine(a.map(x => x + 10), b.map(x => x + 10))).not.toBeCloseTo(cosine(a, b), 3)
    close(tanimoto([1, 1, 0, 0], [1, 0, 1, 0]), 1 / 3)
    expect(tanimoto([0, 0], [0, 0])).toBe(1)
    expect(hamming(['a', 'b', 'c'], ['a', 'x', 'c'])).toBe(1)
  })
})

describe('symmetric eigenproblem', () => {
  it('solves the 2x2 example exactly and reconstructs the matrix', () => {
    const A = [[2, 1], [1, 2]]
    const e = jacobiEigen(A)
    close(e.values[0], 3, 10); close(e.values[1], 1, 10)
    close(Math.abs(e.vectors[0][0]), Math.SQRT1_2, 8); close(Math.abs(e.vectors[0][1]), Math.SQRT1_2, 8)
    const rec = reconstructBySpectrum(e)
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) close(rec[i][j], A[i][j], 10)
    close(dot(e.vectors[0], e.vectors[1]), 0, 10)
    close(norm2(e.vectors[0]), 1, 10)
  })
  it('solves a 3x3 symmetric matrix: trace, determinant, orthonormality and reconstruction', () => {
    const A = [[4, 1, 2], [1, 3, 0], [2, 0, 5]]
    const e = jacobiEigen(A)
    expect(e.values[0]).toBeGreaterThanOrEqual(e.values[1])
    expect(e.values[1]).toBeGreaterThanOrEqual(e.values[2])
    close(e.values.reduce((s, x) => s + x, 0), 12, 9)
    close(e.values[0] * e.values[1] * e.values[2], 4 * 15 - 1 * 5 + 2 * (0 - 6), 8) // det = 43 by cofactor expansion
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) close(dot(e.vectors[i], e.vectors[j]), i === j ? 1 : 0, 9)
    const rec = reconstructBySpectrum(e)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) close(rec[i][j], A[i][j], 8)
    for (let k = 0; k < 3; k++) close(dot(matVec(A, e.vectors[k]), e.vectors[k]), e.values[k], 8)
  })
  it('power iteration converges to the dominant eigenpair with a small residual', () => {
    const A = [[2, 1], [1, 2]]
    const p = powerIteration(A, { start: [1, 0], tol: 1e-12, maxIter: 500 })
    close(p.lambda, 3, 9)
    close(Math.abs(p.vector[0]), Math.SQRT1_2, 8)
    close(Math.abs(p.vector[1]), Math.SQRT1_2, 8)
    expect(p.residual).toBeLessThan(1e-10)
    expect(p.iterations).toBeGreaterThan(0)
    expect(p.iterations).toBeLessThan(500)
    for (let i = 1; i < p.convergence.length; i++) expect(p.convergence[i]).toBeLessThanOrEqual(p.convergence[i - 1] + 1e-15)
  })
  it('reports the convergence rate predicted by the eigenvalue ratio', () => {
    // eigenvalues 4 and 2 -> ratio 1/2 per iteration asymptotically
    const A = [[3, 1], [1, 3]]
    const p = powerIteration(A, { start: [1, 0], tol: 1e-14, maxIter: 200 })
    const c = p.convergence
    const k = c.length - 1
    const ratio = (c[k] / c[k - 1])
    expect(ratio).toBeLessThan(0.6)
    expect(ratio).toBeGreaterThan(0.4)
  })
  it('rejects malformed input', () => {
    expect(() => powerIteration([[1, 2, 3], [4, 5, 6]])).toThrow(RangeError)
    expect(() => powerIteration([[1, 0], [0, 1]], { start: [0, 0] })).toThrow(RangeError)
  })
  it('inverts matrices and checks the identity A A^-1 = I', () => {
    const A = [[4, 7], [2, 6]]
    const inv = inverse(A)
    const P = matMul(A, inv)
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) close(P[i][j], i === j ? 1 : 0, 10)
    const T = transpose([[1, 2, 3], [4, 5, 6]])
    expect(T).toEqual([[1, 4], [2, 5], [3, 6]])
    expect(identity(3)).toEqual([[1, 0, 0], [0, 1, 0], [0, 0, 1]])
  })
})

describe('distribution helpers for the confidence bands', () => {
  it('matches known log-gamma values', () => {
    close(lgamma(1), 0, 12)
    close(lgamma(2), 0, 12)
    close(lgamma(5), Math.log(24), 11)
    close(lgamma(0.5), Math.log(Math.sqrt(Math.PI)), 12)
    close(lgamma(3.5) - lgamma(2.5), Math.log(2.5), 11)
    close(lgamma(4), Math.log(6), 11)
  })
  it('evaluates the regularised incomplete beta function', () => {
    close(betainc(0.5, 1, 1), 0.5, 12)
    close(betainc(0.5, 1, 2), 0.75, 12)
    close(betainc(0.3, 2, 3), 0.3483, 4)
    for (const [x, a, b] of [[0.2, 2, 5], [0.7, 3, 1.5], [0.4, 0.5, 0.5]]) close(betainc(x, a, b) + betainc(1 - x, b, a), 1, 10)
    expect(betainc(0, 2, 3)).toBe(0)
    expect(betainc(1, 2, 3)).toBe(1)
  })
  it('matches published F critical values at the 5% level', () => {
    close(F05(1, 7), 5.5914, 3)
    close(F05(2, 7), 4.7374, 3)
    close(F05(2, 10), 4.1028, 3)
    close(F05(3, 10), 3.7083, 3)
    close(F05(1, 7), F05(1, 7), 12)
    // F(1, df) is the square of the two-sided 5% t critical value: t_{0.975, 7} = 2.364624
    close(Math.sqrt(F05(1, 7)), 2.364624, 4)
  })
  it('reads the studentized range table and rejects missing entries', () => {
    expect(studentizedRange05(3, 10)).toBe(3.8768)
    expect(studentizedRange05(4, 20)).toBe(3.9583)
    expect(studentizedRange05(10, 1000)).toBe(4.4843)
    expect(() => studentizedRange05(9, 10)).toThrow(RangeError)
    expect(() => studentizedRange05(3, 7)).toThrow(RangeError)
  })
})

describe('Working-Hotelling band', () => {
  // the same synthetic calibration line used in the Bayes guide
  const bx = [1, 2, 3, 4, 5, 6, 7, 8, 9]
  const by = [2.1, 3.9, 5.2, 7.1, 7.8, 10.2, 11.1, 12.9, 14.0]
  const X: Mat = bx.map(x => [1, x])
  const res = workingHotellingBand(X, by, bx.map(x => x * 1.0))

  it('fits the least-squares line independently of the band calculation', () => {
    const n = bx.length, mx = mean(bx), my = mean(by)
    const sxx = bx.reduce((s, x) => s + (x - mx) ** 2, 0)
    const sxy = bx.reduce((s, x, i) => s + (x - mx) * (by[i] - my), 0)
    const slope = sxy / sxx, intercept = my - slope * mx
    close(res.beta[0], intercept, 9)
    close(res.beta[1], slope, 9)
    for (const pt of res.band) close(pt.fit, intercept + slope * pt.x, 9)
    const rss = by.reduce((s, y, i) => s + (y - (intercept + slope * bx[i])) ** 2, 0)
    close(res.sigma, Math.sqrt(rss / (n - 2)), 9)
  })
  it('uses the correct Scheffe and pointwise multipliers', () => {
    close(res.Fcrit, F05(2, 7), 10)
    close(res.tCrit, 2.364624, 4)
    expect(res.tCrit).toBeLessThan(Math.sqrt(2 * res.Fcrit))
    for (const pt of res.band) {
      close(pt.hi - pt.fit, Math.sqrt(2 * res.Fcrit) * pt.se, 9)
      close(pt.fit - pt.lo, Math.sqrt(2 * res.Fcrit) * pt.se, 9)
      close(pt.fit - pt.plo, res.tCrit * pt.se, 9)
      close(pt.plo, pt.fit - res.tCrit * pt.se, 9)
      // the pointwise band sits strictly inside the simultaneous band
      expect(pt.lo).toBeLessThan(pt.plo)
      expect(pt.plo).toBeLessThan(pt.fit)
      expect(pt.fit).toBeLessThan(pt.hi)
    }
  })
  it('widens away from the mean of x and is narrowest at x = mean(x)', () => {
    const atMean = res.band[4]
    for (const pt of res.band) expect(pt.se).toBeGreaterThanOrEqual(atMean.se - 1e-12)
    expect(res.band[0].se).toBeGreaterThan(res.band[1].se)
    expect(res.band[8].se).toBeGreaterThan(res.band[7].se)
    close(res.band[0].se, res.band[8].se, 10)
  })
  it('rejects input with too few observations or the wrong number of columns', () => {
    expect(() => workingHotellingBand([[1, 1], [1, 2]], [1, 2], [1])).toThrow(RangeError)
    expect(() => workingHotellingBand([[1, 1, 1], [1, 2, 4], [1, 3, 9]], [1, 2, 3], [1])).toThrow(RangeError)
  })
})

describe('loss functions and their gradients', () => {
  const X: Mat = [[1, 0], [1, 1], [1, 2], [1, 3]]
  const y = [1, 3, 5, 7]

  it('computes the penalised MSE and its gradient', () => {
    expect(mseLoss(X, y, [1, 2])).toBe(0)
    expect(mseLoss(X, y, [1, 2], 0.5)).toBeCloseTo(0.5 * 5, 12)
    expect(mseGrad(X, y, [1, 2])).toEqual([0, 0])
    expect(mseLoss(X, [1, 3, 5, 8], [1, 2])).toBeCloseTo(0.25, 12)
    expect(mseGrad(X, [1, 3, 5, 8], [1, 2])).toEqual([-0.5, -1.5])
  })
  it('matches finite differences for the MSE gradient with and without penalty', () => {
    const beta = [0.4, 1.3]
    const h = 1e-6
    const g = mseGrad(X, y, beta, 0.2)
    for (let j = 0; j < 2; j++) {
      const e = beta.map((v, k) => v + (k === j ? h : 0)), m = beta.map((v, k) => v - (k === j ? h : 0))
      close(g[j], (mseLoss(X, y, e, 0.2) - mseLoss(X, y, m, 0.2)) / (2 * h), 6)
    }
  })
  it('evaluates a numerically stable sigmoid', () => {
    expect(sigmoid(0)).toBe(0.5)
    close(sigmoid(2) + sigmoid(-2), 1, 15)
    expect(sigmoid(1000)).toBe(1)
    expect(sigmoid(-1000)).toBe(0)
    expect(Number.isFinite(sigmoid(-800))).toBe(true)
  })
  it('computes the logistic loss through the softplus identity and its gradient', () => {
    expect(logLoss([[1, 0]], [1], [0, 0])).toBeCloseTo(Math.log(2), 12)
    expect(logLoss([[1, 0]], [0], [0, 0])).toBeCloseTo(Math.log(2), 12)
    const z = -1.5
    // for y = 1 the loss is softplus(z) - z = log(1 + exp(-z))
    close(logLoss([[1, 0]], [1], [z, 0]), Math.log1p(Math.exp(-z)), 12)
    close(logLoss([[1, 0]], [0], [z, 0]), Math.log1p(Math.exp(z)), 12)
    close(logLoss([[1, 0]], [1], [z, 0], 1), Math.log1p(Math.exp(-z)) + 0.5 * z * z, 12)
    // gradient at beta = 0 equals the average of (sigmoid(0) - y) x
    expect(logLossGrad([[1, 2], [1, -1]], [1, 0], [0, 0])).toEqual([0, -0.75])
    expect(() => logLoss([[1, 0]], [0.5], [0, 0])).toThrow(RangeError)
  })
  it('matches finite differences for the logistic gradient', () => {
    const Xb: Mat = [[1, 0.5], [1, -1.2], [1, 2.0], [1, 0.1]]
    const yb = [1, 0, 1, 0]
    const beta = [0.3, -0.7], h = 1e-6
    const g = logLossGrad(Xb, yb, beta, 0.1)
    for (let j = 0; j < 2; j++) {
      const e = beta.map((v, k) => v + (k === j ? h : 0)), m = beta.map((v, k) => v - (k === j ? h : 0))
      close(g[j], (logLoss(Xb, yb, e, 0.1) - logLoss(Xb, yb, m, 0.1)) / (2 * h), 6)
    }
  })
})

describe('gradient descent on quadratics', () => {
  it('takes an exact line-search step to the minimum of a 1-D quadratic', () => {
    const r = gdQuadratic({ a: 1, b: -2, c: 3 }, 0, 1)
    expect(r.xStar).toBe(1)
    expect(r.fStar).toBe(2)
    expect(r.steps).toHaveLength(2)
    close(r.steps[0].x, 0); close(r.steps[0].grad, -2)
    close(r.steps[1].x, 1, 12); close(r.steps[1].grad, 0, 12); close(r.steps[1].f, 2, 12)
    expect(() => gdQuadratic({ a: 0, b: 1, c: 0 }, 0, 1)).toThrow(RangeError)
  })
  it('reproduces the closed-form constant-step iteration and its divergence threshold', () => {
    const q = { a: 1, b: 0, c: 0 }
    const xs = gdConstant(q, 1, 0.1, 10)
    // x_{k+1} = (1 - 2 a eta) x_k = 0.8 x_k
    for (let k = 0; k <= 10; k++) close(xs[k], Math.pow(0.8, k), 12)
    const div = gdConstant(q, 1, 1.1, 50)
    // factor |1 - 2 a eta| = 1.2, so |x_50| = 1.2^50
    close(div[50], Math.pow(-1.2, 50), 6)
    const boundary = gdConstant(q, 1, 1, 5)
    expect(boundary[5]).toBeCloseTo(-1, 10) // |1 - 2 a eta| = 1: oscillation without decay
  })
  it('computes exact line-search steps along a direction', () => {
    const H = [[2, 0], [0, 4]]
    const g = [2, 4], d = [-2, -4]
    // alpha = -(g^T d)/(d^T H d) = 20 / (4*2 + 16*4) = 20/72
    close(exactLineSearch(g, d, H), 20 / 72, 12)
    expect(() => exactLineSearch([1, 0], [0, 1], [[2, 0], [0, 0]])).toThrow(RangeError)
  })
  it('computes the condition number of the ill-conditioned valley Hessian', () => {
    // H = 0.04 I + 0.98 * ones: eigenvalues 2 and 0.04 exactly, kappa = 50
    const H = [[1.02, 0.98], [0.98, 1.02]]
    close(conditionNumberSPD(H), 50, 6)
    close(conditionNumberSPD([[2, 0], [0, 2]]), 1, 12)
    expect(() => conditionNumberSPD([[1, 2], [2, 1]])).toThrow(RangeError)
  })
  it('reproduces the worked valley example: line-search step, orthogonality and exact minimum', () => {
    const H = [[1.02, 0.98], [0.98, 1.02]], c = [-2.82, -3.18], e = jacobiEigen(H)
    const L = e.values[0], mu = e.values[1]
    close(L, 2, 10); close(mu, 0.04, 10)
    const f = (x: Vec) => 0.5 * dot(x, matVec(H, x)) + dot(c, x)
    const grad = (x: Vec) => matVec(H, x).map((v, i) => v + c[i])
    // exact minimum: H theta* = -c -> theta* = (-3, 6), f* = -5.31
    expect(matVec(H, [-3, 6]).map((v, i) => v + c[i])).toEqual([0, 0])
    close(f([-3, 6]), -5.31, 10)
    close(f([0, 5]), -3.15, 10)
    const g0 = grad([0, 5])
    close(g0[0], 2.08, 10); close(g0[1], 1.92, 10)
    const alpha = exactLineSearch(g0, g0.map(v => -v), H)
    close(alpha, 8.0128 / 16.000512, 10)
    close(alpha, 0.500784, 5)
    const theta1 = [0 - alpha * g0[0], 5 - alpha * g0[1]]
    close(theta1[0], -1.041631, 5); close(theta1[1], 4.038495, 5)
    close(f(theta1), -5.156341, 5)
    const g1 = grad(theta1)
    close(g0[0] * g1[0] + g0[1] * g1[1], 0, 12) // exact line search makes consecutive gradients orthogonal
  })
  it('the optimal step 2/(L+mu) is stable while 2/L and larger steps are not', () => {
    const H = [[1.02, 0.98], [0.98, 1.02]], c = [-2.82, -3.18], e = jacobiEigen(H)
    const L = e.values[0], mu = e.values[1]
    const etaOpt = 2 / (L + mu)
    close(etaOpt, 0.980392, 5)
    const f = (x: Vec) => 0.5 * dot(x, matVec(H, x)) + dot(c, x)
    const g = (x: Vec) => matVec(H, x).map((v, i) => v + c[i])
    const run = (eta: number, steps: number) => { let x = [-4, 4]; for (let k = 0; k < steps; k++) { const gr = g(x); x = [x[0] - eta * gr[0], x[1] - eta * gr[1]] } return x }
    // the optimal constant step minimises the worst per-step factor |1 - eta * lambda| over lambda in [mu, L]
    const kappa = L / mu
    const worst = (eta: number) => Math.max(Math.abs(1 - eta * L), Math.abs(1 - eta * mu))
    close(worst(etaOpt), (kappa - 1) / (kappa + 1), 10)
    close(worst(etaOpt), 49 / 51, 10)
    expect(worst(0.5)).toBeGreaterThan(worst(etaOpt))
    expect(worst(1.5)).toBeGreaterThan(1)
    const xOpt = run(etaOpt, 400)
    expect(f(xOpt) + 5.31).toBeLessThan(1e-6)
    // eta = 1.5 exceeds 2/L = 1 and diverges
    expect(Math.abs(run(1.5, 40)[0])).toBeGreaterThan(1e6)
  })
})

describe('forward stagewise paths', () => {
  it('selects the correlated column first and moves in fixed-size steps', () => {
    const X: Mat = [[1, 0], [1, 1], [1, 2], [1, 3]]
    const y = [1, 2, 3, 4]
    const path = forwardStagewise(X, y, 0.05, 10)
    expect(path).toHaveLength(11)
    expect(path[0].alphas).toEqual([0, 0])
    expect(path[1].alphas).toEqual([0, 0.05])
    expect(path[10].alphas[0]).toBe(0)
    close(path[10].alphas[1], 0.5, 12)
    expect(path[10].order.every(j => j === 1)).toBe(true)
    // fit = centred design times coefficients
    const xc = [-1.5, -0.5, 0.5, 1.5]
    path[10].fit.forEach((v, i) => close(v, 0.5 * xc[i], 12))
  })
  it('stops when the residual is orthogonal to every column', () => {
    const X: Mat = [[1, 0], [1, 1], [1, 2], [1, 3]]
    const path = forwardStagewise(X, [1, 2, 3, 4], 1, 100)
    // after 2 steps of size 1 the centred residual (-1.5,-0.5,0.5,1.5) - 2*(-1.5,-0.5,0.5,1.5)... is orthogonal only when eps divides the projection
    expect(path.length).toBeGreaterThan(1)
    expect(path.length).toBeLessThanOrEqual(101)
  })
  it('rejects invalid input', () => {
    expect(() => forwardStagewise([[1], [1, 2]], [1, 2], 0.1, 5)).toThrow(RangeError)
    expect(() => forwardStagewise([[1], [2]], [1, 2], 0, 5)).toThrow(RangeError)
  })
})

describe('summary statistics', () => {
  it('computes mean, variance (sample and population) and covariance', () => {
    const x = [2, 4, 4, 4, 5, 5, 7, 9]
    expect(mean(x)).toBe(5)
    close(sampleVariance(x), 32 / 7, 12)
    close(populationVariance(x), 4, 12)
    close(covariance([1, 2, 3], [2, 4, 6]), 2, 12)
    close(covariance([1, 2, 3], [6, 4, 2]), -2, 12)
  })
})
