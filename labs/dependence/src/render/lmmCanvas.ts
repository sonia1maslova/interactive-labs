import type { lmmSample } from '../engine/lmm';
import type { Palette } from './colormaps';
import { axes, type Ctx, circle, extent, label, line, linear, section } from './plot';
export function lmmCanvas(
  c: Ctx,
  w: number,
  h: number,
  p: Palette,
  s: ReturnType<typeof lmmSample>,
  compare: boolean,
  frame: number,
) {
  const left = 45;
  const right = w - 24;
  const top = 32;
  const breakY = Math.round(h * 0.69);
  const bottom = breakY - 42;
  const xx = s.groups.flatMap((g) => g.x);
  const yy = s.groups.flatMap((g) => g.y);
  const [a, b] = extent(xx);
  const [u, v] = extent(yy);
  const dx = (b - a) * 0.065;
  const dy = (v - u) * 0.08;
  const box = { x: left, y: top, w: right - left, h: bottom - top };
  const { sx, sy } = axes(c, box, a - dx, b + dx, u - dy, v + dy, p);
  label(c, '响应 y', left, 18, p.secondary, 11);
  label(c, '预测变量 x', right, bottom + 32, p.secondary, 11, 'right');
  c.save();
  c.beginPath();
  c.rect(left, top, box.w, box.h);
  c.clip();
  const active = Math.floor(frame) % s.groups.length;
  s.groups.forEach((g, i) => {
    const color = p.groups[i % 8];
    const bl = s.blups[i];
    const l = extent(g.x);
    const slope = s.fit.b1 + bl.u1;
    const inter = s.fit.b0 + bl.u0;
    c.globalAlpha = frame && active !== i ? 0.25 : 0.57;
    line(
      c,
      sx(l[0]),
      sy(inter + slope * l[0]),
      sx(l[1]),
      sy(inter + slope * l[1]),
      color,
      frame && active === i ? 3 : 1.45,
    );
    c.globalAlpha = frame && active !== i ? 0.27 : 0.78;
    for (let j = 0; j < g.x.length; j++) {
      circle(c, sx(g.x[j]), sy(g.y[j]), w > 700 ? 3.7 : 3.2, color);
    }
  });
  c.globalAlpha = 1;
  if (compare) {
    line(
      c,
      sx(a - dx),
      sy(s.naive.b0 + s.naive.b1 * (a - dx)),
      sx(b + dx),
      sy(s.naive.b0 + s.naive.b1 * (b + dx)),
      p.danger,
      2,
      [8, 5],
    );
  }
  line(
    c,
    sx(a - dx),
    sy(s.fit.b0 + s.fit.b1 * (a - dx)),
    sx(b + dx),
    sy(s.fit.b0 + s.fit.b1 * (b + dx)),
    p.accent,
    2.8,
  );
  c.restore();
  const area = { x: 25, y: breakY, w: w - 50, h: h - breakY };
  section(c, p, area, '部分池化 · 组截距', 'BLUP');
  label(c, '各组单独估计', area.x, breakY + 49, p.amber, 11);
  label(c, '混合模型估计', area.x + 102, breakY + 49, p.accent, 11);
  const vals = s.blups.flatMap((v) => [v.rawIntercept, v.u0 + s.fit.b0]);
  const [lo, hi] = extent(vals);
  const y = linear(lo - 0.08 * (hi - lo), hi + 0.08 * (hi - lo), h - 24, breakY + 62);
  const xs = linear(-0.5, s.groups.length - 0.5, left, right);
  line(c, left, y(s.fit.b0), right, y(s.fit.b0), p.muted, 1, [4, 4]);
  s.blups.forEach((v, i) => {
    const x = xs(i);
    const y1 = y(v.rawIntercept);
    const y2 = y(s.fit.b0 + v.u0);
    line(c, x - 5, y1, x + 5, y2, p.secondary, 1.4);
    circle(c, x - 5, y1, 3.7, p.amber);
    circle(c, x + 5, y2, 3.7, p.accent);
    label(c, String(i + 1), x, h - 5, p.muted, 10, 'center', 'mono');
  });
}
