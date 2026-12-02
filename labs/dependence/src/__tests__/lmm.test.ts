import { describe, it, expect } from 'vitest'
import { presets } from '../engine/presets'
import { range } from '../engine/types'
import { SeededRng } from '../engine/rng'
import { fitLmm, summarize, profile, lmmCalibration, groupBlups, sampleLmm } from '../engine/lmm'
import { cholesky, dot, solveLower, solveSPD, matrix, sum } from '../engine/linalg'
describe('精确 REML', () => {
  const rng = new SeededRng(9617),
    x = [-1, -1, -1, 1, 1, 1]
  const groups = range(10).map((g) => ({
    x,
    y: x.map((z) => 0.4 * z + g * 0.6 + rng.normal(0, 0.7)),
  }))
  const s = summarize(groups),
    fit = fitLmm(s, 'ri')
  it('balanced ANOVA variance components agree within 1e-5', () => {
    const means = groups.map((h) => sum(h.y) / 6),
      within =
        groups.reduce(
          (v, h, g) => v + h.y.reduce((t, y, i) => t + (y - means[g] - fit.b1 * x[i]) ** 2, 0),
          0,
        ) / 49
    const grand = sum(means) / 10,
      msb = (6 * means.reduce((v, m) => v + (m - grand) ** 2, 0)) / 9
    expect(Math.abs(within - fit.scale)).toBeLessThan(1e-5)
    expect(Math.abs((msb - within) / 6 - fit.sd0 ** 2)).toBeLessThan(1e-5)
  })
  it('balanced within-group Satterthwaite recovers 49', () => {
    console.log('balanced within-group denominator df', fit.df)
    expect(fit.sd0).toBeGreaterThan(0)
    expect(Math.abs(fit.df - 49)).toBeLessThan(1e-4)
  })
  it('BLUP strictly shrinks every group intercept discrepancy', () => {
    groupBlups(s, fit).forEach((u) =>
      expect(Math.abs(u.u0)).toBeLessThan(Math.abs(u.rawIntercept - fit.b0)),
    )
  })
  it('Woodbury REML equals dense Cholesky at interior and singular boundaries', () => {
    const groups = sampleLmm(presets.simpson.params, new SeededRng(849)).slice(0, 3),
      s = summarize(groups)
    const rows = groups.flatMap((h, g) => h.x.map((x, i) => ({ x, y: h.y[i], g }))),
      n = rows.length
    for (const theta of [
      [0.9, -0.4, 0.6],
      [0.9, -0.4, 0],
      [0, 0, 0],
      [0, 0.5, 0.3],
    ]) {
      const [a, b, c] = theta,
        v = rows.map((u, i) =>
          rows.map(
            (w, j) =>
              Number(i === j) +
              (u.g === w.g ? (a + b * u.x) * (a + b * w.x) + c * c * u.x * w.x : 0),
          ),
        )
      const l = cholesky(v)!,
        ones = solveLower(
          l,
          rows.map(() => 1),
        ),
        x = solveLower(
          l,
          rows.map((r) => r.x),
        ),
        y = solveLower(
          l,
          rows.map((r) => r.y),
        )
      const aa = dot(ones, ones),
        ab = dot(ones, x),
        bb = dot(x, x),
        ay = dot(ones, y),
        by = dot(x, y),
        det = aa * bb - ab * ab
      const b0 = (bb * ay - ab * by) / det,
        b1 = (aa * by - ab * ay) / det,
        rss = y.reduce((v, z, i) => v + (z - b0 * ones[i] - b1 * x[i]) ** 2, 0)
      const score =
        0.5 *
        ((n - 2) * Math.log(rss / (n - 2)) +
          Math.log(det) +
          2 * l.reduce((v, row, i) => v + Math.log(row[i]), 0))
      expect(Math.abs(profile(s, theta).score - score)).toBeLessThan(1e-8)
    }
  })
  it('zero random-intercept variance uses residual degrees of freedom', () => {
    const groups = range(10).map(() => ({ x, y: [0.3, 1.2, -0.4, 0.2, -0.7, 1.6] }))
    const fit = fitLmm(summarize(groups), 'ri')
    expect(fit.sd0).toBe(0)
    expect(fit.df).toBeCloseTo(58, 9)
  })
  it('random-slope df agrees in absolute covariance coordinates', () => {
    const groups = sampleLmm(presets.random_slope.params, new SeededRng(2026))
    const stats = summarize(groups),
      f = fitLmm(stats, 'ris'),
      n = f.n - 2
    const parameters = [f.sd0 ** 2, f.rho * f.sd0 * f.sd1, f.sd1 ** 2, f.scale]
    // Express the observed REML information in (G00,G01,G11,residual variance).
    const evaluate = (i = -1, di = 0, j = -1, dj = 0) => {
      const q = parameters.slice()
      if (i >= 0) q[i] += di
      if (j >= 0) q[j] += dj
      const [u, c, v, e] = q,
        a = Math.sqrt(u / e),
        b = c / (e * a)
      const p = profile(stats, [a, b, Math.sqrt(v / e - b * b)])
      return { nll: 0.5 * (n * Math.log(e) + p.ld + p.rss / e), variance: p.inv11 * e }
    }
    const J = matrix(4),
      g = new Float64Array(4),
      center = evaluate(),
      step = 1e-4
    for (let i = 0; i < 4; i++) {
      const a = evaluate(i, step),
        b = evaluate(i, -step)
      g[i] = (a.variance - b.variance) / (2 * step)
      J[i][i] = (a.nll + b.nll - 2 * center.nll) / step ** 2
      for (let j = 0; j < i; j++)
        J[j][i] = J[i][j] =
          (evaluate(i, step, j, step).nll -
            evaluate(i, step, j, -step).nll -
            evaluate(i, -step, j, step).nll +
            evaluate(i, -step, j, -step).nll) /
          (4 * step ** 2)
    }
    const reference = (2 * center.variance ** 2) / dot(g, solveSPD(J, g))
    expect(Math.abs(f.df - reference)).toBeLessThan(0.001)
  })
  for (const id of ['pseudorep', 'random_slope'] as const)
    it('200 real simulations · ' + id, () => {
      const t = performance.now(),
        v = lmmCalibration(presets[id].params, 200, 2026)
      const rate = (p: number[]) => p.filter((v) => v < 0.05).length / p.length
      console.log(
        id,
        'ms',
        (performance.now() - t).toFixed(1),
        'OLS / RI / full',
        rate(v.naive),
        rate(v.intercept ?? v.correct),
        rate(v.correct),
      )
      expect(performance.now() - t).toBeLessThan(150)
      expect(rate(v.naive)).toBeGreaterThan(0.3)
      if (v.intercept) expect(rate(v.intercept)).toBeGreaterThan(0.18)
      expect(rate(v.correct)).toBeGreaterThanOrEqual(0.015)
      expect(rate(v.correct)).toBeLessThanOrEqual(0.095)
    })
})
