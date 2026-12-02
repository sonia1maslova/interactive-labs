import { type Scene, fmt } from '../../modules/types'
import { type Vec2, add, sub, unit, dot, scale, col, perp } from '../../math/mat2'
import { project, regress } from '../../math/qrProjection'
import { smootherstep } from '../../math/easing'
import { Plot, circle, zero } from '../canvas2d'
const mix = (a: Vec2, b: Vec2, t: number) => add(a, scale(sub(b, a), t))
export function renderProjectionQr(g: Plot, s: Scene) {
  g.grid()
  g.axes()
  const { c } = g,
    a = col(s.A, 0),
    b = col(s.A, 1),
    u = unit(a)
  if (s.sub === 'lsq') {
    const f = regress(s.points)
    g.infinite([1, f.slope], c.vectorB, 2.4, [], [0, f.intercept])
    s.points.forEach((p, i) => {
      const foot: Vec2 = [p[0], f.intercept + f.slope * p[0]],
        end = mix(p, foot, smootherstep(s.t)),
        dy = p[1] - end[1]
      if (s.squares)
        g.line([p, end, add(end, [dy, 0]), add(p, [dy, 0])], c.residual, 0.7, [], c.areaNeg, true)
      g.line([p, end], c.residual, 1.4, [5, 4])
      g.handle('point' + i, p, c.vectorB)
    })
    return
  }
  if (s.sub === 'project') {
    const pr = project([[a[0]], [a[1]]], b),
      foot = pr.bHat as Vec2,
      e = sub(b, foot),
      f = smootherstep(s.t)
    const end = mix(b, foot, f),
      r = Math.hypot(...e)
    if (Math.hypot(...a)) g.infinite(a, c.eigen1, 1.6)
    if (r) g.line(circle(undefined, r * f, b), c.axis, 1, [3, 5])
    g.arrow(zero, a, c.iHat, 2.5, 'a')
    g.arrow(zero, b, c.vectorB, 2.5, 'b')
    g.line([b, end], c.residual, 1.8, [5, 4])
    g.label(mix(b, end, 0.5), 'e', c.residual)
    if (f > 0.98) {
      g.right(foot, scale(u, -1), e)
      g.arrow(zero, foot, c.vectorB, 3, 'b̂')
      g.dot(foot, 3, c.vectorB)
    }
    g.handle('col0', a, c.iHat)
    g.handle('col1', b, c.vectorB)
    return
  }
  g.line(circle(), c.axis, 1, [4, 5])
  const stages = s.t * 4,
    k1 = smootherstep(stages),
    k2 = smootherstep(stages - 1),
    k3 = smootherstep(stages - 2),
    k4 = smootherstep(stages - 3)
  const r12 = dot(b, u),
    par = scale(u, r12),
    v = sub(b, par),
    r22 = Math.hypot(...v)
  const dep = r22 <= Number.EPSILON * 8 * Math.hypot(...b)
  if (!Math.hypot(...a)) {
    const hasDirection = Math.hypot(...b) > 0
    g.arrow(zero, mix(b, unit(b), k4), c.jHat, 2.8, k4 === 1 && hasDirection ? 'q₁' : 'a₂')
    g.label(zero, hasDirection ? 'a₁ = 0 · 从第二列取基' : '列空间 = {0}', c.eigen1, [12, 32])
    g.handle('col0', a, c.iHat)
    g.handle('col1', b, c.jHat)
    return
  }
  const normal = perp(u),
    awayFromProjection = r12 < 0 ? u : scale(u, -1),
    firstTip = mix(a, u, k1),
    projectionTip = scale(par, k2),
    tip = mix(mix(b, v, k3), dep ? zero : unit(v), k4),
    sliding = k3 > 0.05 && k3 < 0.98
  g.line([zero, a], c.iHat, 1, [3, 4])
  g.line([zero, b], c.jHat, 1, [3, 4])
  g.arrow(zero, firstTip, c.iHat, 2.8)
  if (k2) {
    g.arrow(zero, projectionTip, c.eigen1, 2)
    g.line([b, mix(b, par, k2)], c.residual, 1.4, [5, 4])
    if (k2 === 1) g.right(par, scale(u, -1), v)
  }
  g.arrow(zero, tip, c.jHat, 2.8)
  if (k4 === 1 && !dep) g.right(zero, u, tip)
  g.handle('col0', a, c.iHat)
  g.handle('col1', b, c.jHat)

  g.label(firstTip, k1 === 1 ? 'q₁' : 'a₁', c.iHat, { normal, gap: 8 })
  if (k2) {
    const aboveFoot = add(projectionTip, scale(normal, 20 / g.k))
    g.label(aboveFoot, 'r₁₂ q₁', c.eigen1, { normal: r12 < 0 ? scale(u, -1) : u, gap: 8 })
  }
  if (sliding) {
    g.ctx.save()
    g.ctx.globalAlpha *= 0.6
    g.line([b, tip], c.jHat, 1, [3, 5])
    g.label(b, 'a₂', c.jHat)
    g.ctx.restore()
  }
  let tipLabel = 'a₂'
  if (k4 === 1) tipLabel = dep ? 'u₂ = 0' : 'q₂'
  else if (k3 >= 0.98) tipLabel = 'u₂'
  else if (sliding) tipLabel = 'u₂(t)'
  g.label(tip, tipLabel, c.jHat, sliding ? { normal: awayFromProjection, gap: 8 } : undefined)
  g.label(scale(a, 0.8), 'r₁₁ = ' + fmt(Math.hypot(...a)), c.iHat, {
    normal: scale(normal, -1), gap: 22,
  })
  if (k3) g.label(scale(v, 0.6), 'r₂₂ = ' + fmt(r22), c.jHat, { normal: awayFromProjection, gap: 9 })
}
