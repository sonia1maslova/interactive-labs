import { smootherstep } from '../../math/easing';
import { eigen2, field, orbit } from '../../math/eigen2';
import { add, type Mat2, scale, unit, type Vec2 } from '../../math/mat2';
import { fmt, type Scene } from '../../modules/types';
import { Plot, zero } from '../canvas2d';
export type Roots = [Vec2, Vec2];
function phaseField(g: Plot, A: Mat2) {
  const c = g.ctx;
  const spacing = Math.max(43, Math.min(70, g.k * 0.61));
  c.save();
  for (let sy = spacing / 2; sy < g.h; sy += spacing) {
    for (let sx = spacing / 2; sx < g.w; sx += spacing) {
      const p = g.world([sx, sy]);
      const v = field(A, p);
      const speed = Math.hypot(...v);
      if (speed < 1e-8) {
        continue;
      }
      const step = (spacing * 0.74) / 8 / g.k;
      const points = [p];
      let q = p;
      for (let j = 0; j < 8; j++) {
        const mid = add(q, scale(unit(field(A, q)), step * 0.5));
        q = add(q, scale(unit(field(A, mid)), step));
        points.push(q);
      }
      c.globalAlpha = 0.26 + 0.27 * Math.min(speed, 1);
      g.line(points, g.c.vectorB, 0.8);
      g.arrow(points[5], q, g.c.vectorB, 0.8);
    }
  }
  c.restore();
}
function inset(g: Plot, roots: Roots, history: Roots[]) {
  const w = Math.min(214, g.w * 0.42);
  const h = Math.min(184, g.h * 0.29);
  const x = g.w - w - 16;
  const y = g.h - h - 58;
  const { ctx, c } = g;
  const ox = x + w * 0.5;
  const oy = y + h * 0.57;
  const radii = roots.map((root) => Math.hypot(...root));
  const k = Math.min(w * 0.4, h * 0.34) / Math.max(1.22, 1.12 * Math.max(...radii));
  const at = ([re, im]: Vec2): Vec2 => [ox + re * k, oy - im * k];
  ctx.save();
  ctx.fillStyle = c.bgHud;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = c.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.beginPath();
  ctx.rect(x + 1, y + 1, w - 2, h - 2);
  ctx.clip();
  ctx.font = '11px "Microsoft YaHei UI", sans-serif';
  ctx.fillStyle = c.inkSecondary;
  ctx.fillText('复平面 · 特征根', x + 10, y + 17);
  g.pixels(
    [
      [x + 9, oy],
      [x + w - 8, oy],
    ],
    c.axis,
  );
  g.pixels(
    [
      [ox, y + 24],
      [ox, y + h - 8],
    ],
    c.axis,
  );
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.arc(ox, oy, k, 0, 2 * Math.PI);
  ctx.strokeStyle = c.inkMuted;
  ctx.stroke();
  ctx.setLineDash([]);
  if (roots[0][1] !== 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(ox, oy, k * radii[0], 0, 2 * Math.PI);
    ctx.setLineDash([1.5, 3.5]);
    ctx.strokeStyle = c.vectorB;
    ctx.lineWidth = 0.85;
    ctx.globalAlpha = 0.68;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = c.vectorB;
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('|λ| = ' + fmt(radii[0]), x + w - 9, y + h - 8);
    ctx.restore();
  }
  ctx.font = 'italic 11px Georgia';
  ctx.fillText('Re λ', x + w - 28, oy + 13);
  ctx.fillText('Im λ', ox + 5, y + 30);
  ctx.fillText('1', ox + k + 2, oy - 4);
  for (const j of [0, 1]) {
    const color = j ? c.eigen2 : c.eigen1;
    for (let i = 1; i < history.length; i++) {
      ctx.globalAlpha = 0.1 + (i / history.length) * 0.55;
      g.pixels([at(history[i - 1][j]), at(history[i][j])], color, 1.8);
    }
    ctx.globalAlpha = 1;
    g.dotScreen(at(roots[j]), j ? 3.4 : 5.5, color, c.bgCanvas);
  }
  ctx.restore();
  g.occupied.push([x, y, w, h]);
}
function curve(points: Vec2[], i: number, t: number): Vec2 {
  const a = points[Math.max(0, i - 1)];
  const b = points[i];
  const c = points[i + 1];
  const d = points[Math.min(i + 2, points.length - 1)];
  return b.map(
    (x, j) =>
      0.5 *
      (2 * x +
        (-a[j] + c[j]) * t +
        (2 * a[j] - 5 * x + 4 * c[j] - d[j]) * t * t +
        (-a[j] + 3 * x - 3 * c[j] + d[j]) * t ** 3),
  ) as Vec2;
}
export function renderEigen(g: Plot, s: Scene, history: Roots[]) {
  const d = eigen2(s.A);
  const { c } = g;
  g.grid();
  phaseField(g, s.A);
  g.axes();
  const full = orbit(s.A, s.v);
  const steps = s.t * 8;
  let orbitTip: Vec2 | undefined;
  d.vectors.forEach((v, i) => {
    const color = i ? c.eigen2 : c.eigen1;
    const l = d.values[i][0];
    g.infinite(v, color, 1.6);
    g.dot(v, 3.6, color);
    g.arrow(zero, scale(v, l), color, 2.4);
  });
  for (let i = 0; i < 8; i++) {
    const u = smootherstep(steps - i);
    if (!u) {
      break;
    }
    const pts = Array.from({ length: 13 }, (_, j) => curve(full, i, (j / 12) * u));
    g.line(pts, c.vectorB, 2);
    orbitTip = pts[12];
    g.dot(orbitTip, 3.5, c.vectorB);
  }
  g.arrow(zero, s.v, c.vectorB, 1.6);
  g.handle('v', s.v, c.vectorB);
  inset(g, d.values, history);

  // Keep the annotations on top of every streamline and trajectory.
  g.ctx.save();
  g.ctx.shadowColor = c.bgCanvas;
  g.ctx.shadowBlur = 3 * g.dpr;
  d.vectors.forEach((v, i) => {
    const l = d.values[i][0];
    g.label(
      scale(v, -1.65),
      'λ' + (i ? '₂' : '₁') + ' = ' + Number(l.toFixed(3)) + (l < 0 ? ' · 反向' : ''),
      i ? c.eigen2 : c.eigen1,
    );
  });
  g.label(s.v, 'x₀', c.vectorB);
  g.ctx.restore();
  if (orbitTip) {
    g.label(orbitTip, 'k = ' + Math.min(8, Math.ceil(steps)), c.vectorB);
  }
  if (d.kind === 'repeated-defective') {
    g.label(zero, '亏损退化（几何重数 = 1）', c.eigen1, [-90, 44]);
  }
  if (d.kind === 'repeated-scalar') {
    g.label(zero, '每条过原点的直线都不变', c.eigen1, [-85, 44]);
  }
}
