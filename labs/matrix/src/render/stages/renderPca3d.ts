import { smootherstep } from '../../math/easing';
import { apply2, col, dot, I2, type Mat2, mul2, scale } from '../../math/mat2';
import { type Camera, det3, I3, mix3, rank3 } from '../../math/mat3';
import { principal, statistics, whitening } from '../../math/pcaWhitening';
import { cloudData } from '../../modules/cloud';
import { fmt, type Scene } from '../../modules/types';
import { circle, Plot, zero } from '../canvas2d';
import { drawSolid } from '../canvas3d';
export function renderPca3d(g: Plot, s: Scene, cam: Camera) {
  const c = g.c;
  if (s.sub === '3d') {
    const M = mix3(I3, s.B, smootherstep(s.t));
    const rank = rank3(M);
    drawSolid(g, M, cam);
    g.labelScreen(
      [16, Math.max(105, g.h - 108)],
      '体积 × ' +
        fmt(Math.abs(det3(M)), 3) +
        '   ·   rank ' +
        rank +
        (det3(M) < -1e-12 ? '   ·   定向翻转' : ''),
      rank < 3 ? c.eigen1 : c.inkSecondary,
      [0, 0],
    );
    return;
  }
  const cloud = cloudData(s.cloud);
  const W = whitening(cloud.cov, s.white, s.t);
  const pts = cloud.points.map((p) => apply2(W, p));
  const initial: Mat2 = mul2(cloud.Q, [
    Math.sqrt(cloud.values[0]),
    0,
    0,
    Math.sqrt(cloud.values[1]),
  ]);
  const ellipse = mul2(W, initial);
  g.grid();
  g.axes();
  for (let r = 3; r >= 1; r--) {
    g.line(
      circle(ellipse, r),
      r === 1 ? c.vectorB : c.transMajor,
      r === 1 ? 1.6 : 1,
      r === 3 ? [4, 5] : [],
      r === 1 ? c.transMinor : undefined,
      true,
    );
    const label = apply2(ellipse, [r * Math.cos(-0.78), r * Math.sin(-0.78)]);
    g.label(label, r + 'σ', c.inkSecondary, [5, 9]);
  }
  const current = principal(statistics(pts).cov);
  // At isotropy, keep the continuously transported axes; every orthogonal basis is principal.
  const Q =
    current.values[0] - current.values[1] < 1e-10 ? (s.white === 'pca' ? I2 : cloud.Q) : current.Q;
  const axis = col(Q, 0);
  if (s.errors) {
    g.ctx.save();
    g.ctx.globalAlpha = 0.43;
    pts.forEach((p) => {
      const foot = scale(axis, dot(p, axis));
      g.line([p, foot], c.residual, 0.75, [3, 4]);
      g.dot(foot, 1.6, c.eigen1);
    });
    g.ctx.restore();
  }
  g.ctx.save();
  g.ctx.globalAlpha = 0.73;
  pts.forEach((p) => {
    g.dot(p, 2.8, c.vectorB);
  });
  g.ctx.restore();
  for (const j of [0, 1]) {
    const dir = col(Q, j);
    const tip = scale(dir, 2 * Math.sqrt(current.values[j]));
    const color = j ? c.eigen2 : c.eigen1;
    g.line([scale(tip, -1), zero], color, 1.2, [4, 4]);
    g.arrow(zero, tip, color, 2, 'PC' + (j + 1));
    if (s.t === 0) {
      g.handle('pc' + j, tip, color);
    }
  }
}
