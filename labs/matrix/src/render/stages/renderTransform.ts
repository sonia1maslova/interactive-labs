import { smootherstep } from '../../math/easing';
import {
  add,
  apply2,
  col,
  det2,
  perp,
  rank2,
  scale,
  transformAt,
  type Vec2,
} from '../../math/mat2';
import { svd2 } from '../../math/svd2';
import { type Scene } from '../../modules/types';
import { circle, Plot, zero } from '../canvas2d';
export function renderTransform(g: Plot, s: Scene) {
  const { c } = g;
  const M = transformAt(s.A, s.t);
  const i = col(M, 0);
  const j = col(M, 1);
  const det = det2(M);
  g.grid();
  g.grid(M);
  g.axes();
  g.line(circle(), c.axis, 1, [4, 5]);
  const square = [zero, i, add(i, j), j];
  g.line(square, det < 0 ? c.jHat : c.iHat, 1.25, [], det < 0 ? c.areaNeg : c.areaPos, true);
  if (det < 0) {
    g.hatch(square);
    const center = scale(add(i, j), 0.5);
    const arc = Array.from(
      { length: 28 },
      (_, k): Vec2 =>
        add(center, [0.22 * Math.cos(0.7 - k * 0.11), 0.22 * Math.sin(0.7 - k * 0.11)]),
    );
    g.line(arc, c.jHat, 1.4);
    g.arrow(arc[22], arc[27], c.jHat, 1.4);
    g.label(center, '定向翻转', c.jHat, [16, 17]);
  }
  g.line(circle(M), c.vectorB, 2);
  const fade = smootherstep(1 - Math.abs(det2(s.A)) / 0.035);
  if (fade) {
    const d = svd2(s.A);
    const rank = rank2(s.A);
    const v = col(d.V, 1);
    const u = col(d.U, 0);
    g.ctx.save();
    g.ctx.globalAlpha *= fade;
    if (rank) {
      g.ctx.shadowBlur = 6;
      g.ctx.shadowColor = c.eigen1;
      g.infinite(u, c.eigen1, 1.8);
      g.ctx.shadowBlur = 0;
      g.label(scale(u, -1.6), rank === 1 ? 'Col(A)' : '近似列空间方向', c.eigen1);
      g.infinite(v, c.residual, 1.6, [5, 4]);
      g.label(scale(v, -1.9), rank === 1 ? 'Null(A) · Av = 0' : '近似零方向', c.residual);
    } else {
      g.dot(zero, 7, c.eigen1);
      g.label(zero, 'Col(A) = {0}   ·   Null(A) = ℝ²', c.eigen1, [12, 34]);
    }
    for (const dir of rank ? [v] : [v, perp(v)]) {
      for (let k = -5; k <= 5; k++) {
        if (k) {
          g.dot(apply2(M, scale(dir, k * 0.44)), 3, c.residual);
        }
      }
    }
    g.ctx.restore();
  }
  if (s.testVector) {
    const out = apply2(M, s.v);
    g.line([zero, s.v], c.vectorB, 1.5, [4, 4]);
    g.label(s.v, 'v', c.vectorB);
    g.arrow(zero, out, c.vectorB, 2, 'Av');
    g.handle('v', s.v, c.vectorB);
  }
  g.arrow(zero, i, c.iHat, 3, 'Aî');
  g.arrow(zero, j, c.jHat, 3, 'Aĵ');
  g.handle('col0', i, c.iHat);
  g.handle('col1', j, c.jHat);
}
