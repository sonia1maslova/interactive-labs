import { add, apply2, col, det2, dot, perp, scale, sub, unit, type Vec2 } from '../../math/mat2';
import { svd2, svdStepMatrix } from '../../math/svd2';
import { fmt, type Scene } from '../../modules/types';
import { circle, Plot, zero } from '../canvas2d';

function ruler(g: Plot, v: Vec2, name: string, color: string, avoid: Vec2[][], left = false) {
  let n = perp(unit(v));
  if (!n[0] && !n[1]) {
    n = left ? [-1, 0] : [0, 1];
  }
  if (left && n[0] > 0) {
    n = scale(n, -1);
  }
  const offset = scale(n, 17 / g.k);
  const cap = scale(n, 4 / g.k);
  const end = add(offset, v);
  g.line([offset, end], color, 1);
  for (const p of [offset, end]) {
    g.line([sub(p, cap), add(p, cap)], color);
  }
  g.label(add(offset, scale(v, left ? 0.58 : 0.72)), name, color, { normal: n, gap: 13, avoid });
}
export function renderSvd(g: Plot, s: Scene) {
  const d = svd2(s.A);
  const M = svdStepMatrix(d, s.t);
  const c = g.c;
  const ellipse = circle(M);
  g.grid();
  g.grid(M);
  g.axes();
  g.line(circle(), c.axis, 1, [4, 5]);
  g.line(ellipse, c.vectorB, 2.2, [], det2(M) < 0 ? c.areaNeg : c.areaPos, true);
  const v1 = col(d.V, 0);
  const v2 = col(d.V, 1);
  const a = apply2(M, v1);
  const b = apply2(M, v2);
  g.arrow(zero, a, c.eigen1, 2.8, s.t < 1 / 3 ? 'v₁' : s.t >= 1 ? 'σ₁u₁' : '主轴 1');
  g.arrow(zero, b, c.eigen2, 2.8, s.t < 1 / 3 ? 'v₂' : s.t >= 1 ? 'σ₂u₂' : '主轴 2');
  if (s.t <= 1 / 3) {
    const start = Math.atan2(v1[1], v1[0]);
    const end = Math.atan2(a[1], a[0]);
    g.line(
      Array.from(
        { length: 50 },
        (_, i): Vec2 => [
          0.78 * Math.cos(start + ((end - start) * i) / 49),
          0.78 * Math.sin(start + ((end - start) * i) / 49),
        ],
      ),
      c.eigen1,
      2,
    );
  } else {
    const avoid = [ellipse, [zero, a], [zero, b], [zero, col(M, 0)], [zero, col(M, 1)]].map(
      (path) => path.map(g.screen),
    );
    ruler(g, a, 'σ₁ → ' + fmt(d.s[0]), c.eigen1, avoid);
    ruler(g, b, 'σ₂ → ' + fmt(d.s[1]), c.eigen2, avoid, true);
    if (s.t > 2 / 3 && det2(d.U) < 0) {
      g.label(scale(a, -0.85), 'U · 反射', c.jHat);
    }
  }
  if (s.lowRank) {
    const major = col(d.U, 0);
    const first = scale(major, d.s[0]);
    const second = scale(col(d.U, 1), d.s[1]);
    if (s.t < 1) {
      g.line(circle(s.A), c.vectorB, 0.9, [3, 5]);
    }
    g.line([scale(first, -1), first], c.eigen1, 3.5);
    g.label(scale(first, -1), 'A₁', c.eigen1);
    for (let k = 0; k < 24; k++) {
      const t = (k * Math.PI) / 12;
      const p = add(scale(first, Math.cos(t)), scale(second, Math.sin(t)));
      const foot = scale(major, dot(major, p));
      g.line([p, foot], c.residual, 1, [3, 4]);
      g.dot(p, 1.8, c.residual);
    }
  }
  g.arrow(zero, col(M, 0), c.iHat, 1.6, s.t < 0.99 ? 'î′' : 'Aî');
  g.arrow(zero, col(M, 1), c.jHat, 1.6, s.t < 0.99 ? 'ĵ′' : 'Aĵ');
}
