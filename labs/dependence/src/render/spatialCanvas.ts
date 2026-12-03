import { dot, pearsonR } from '../engine/linalg';
import {
  basis,
  type Point,
  points,
  spatialFrame,
  type spatialSample,
  variogram,
} from '../engine/spatial';
import type { SpatialParams } from '../engine/types';
import { fieldColor, type Palette } from './colormaps';
import {
  type Box,
  type Ctx,
  circle,
  label,
  line,
  linear,
  nullPlot,
  path,
  section,
  signedEstimate,
} from './plot';

const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// Spherical Voronoi cells from the circumcentres of adjacent hull faces.
let cells: Point[][] | undefined;
function geometry() {
  if (cells) {
    return cells;
  }
  const polygons: Point[][] = points.map(() => []);
  points.forEach((a, i) => {
    const neighbors = points
      .map((p, k) => ({ k, d: dot(a, p) }))
      .sort((u, v) => v.d - u.d)
      .slice(1, 10);
    for (const { k: j } of neighbors) {
      for (const { k: k } of neighbors) {
        if (j <= i || k <= j) {
          continue;
        }
        const n = cross(minus(points[j], a), minus(points[k], a));
        const length = Math.hypot(...n) * Math.sign(dot(n, a));
        if (!length) {
          continue;
        }
        const v: Point = [n[0] / length, n[1] / length, n[2] / length];
        const ad = dot(v, a);
        if (points.some((p) => dot(v, p) > ad + 1e-10)) {
          continue;
        }
        for (const t of [i, j, k]) {
          polygons[t].push(v);
        }
      }
    }
  });
  polygons.forEach((vs, i) => {
    const n = points[i];
    const u = cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
    const v = cross(n, u);
    vs.sort((a, b) => Math.atan2(dot(a, v), dot(a, u)) - Math.atan2(dot(b, v), dot(b, u)));
  });
  cells = polygons;
  return cells;
}
function project(yaw: number, pitch: number, rotation?: number[][]) {
  const a = Math.cos(yaw);
  const b = Math.sin(yaw);
  const c = Math.cos(pitch);
  const d = Math.sin(pitch);
  return (p: Point): Point => {
    let [x, y, z] = p;
    if (rotation) {
      x = p[0] * rotation[0][0] + p[1] * rotation[1][0] + p[2] * rotation[2][0];
      y = p[0] * rotation[0][1] + p[1] * rotation[1][1] + p[2] * rotation[2][1];
      z = p[0] * rotation[0][2] + p[1] * rotation[1][2] + p[2] * rotation[2][2];
    }
    const front = x * b + y * a;
    return [x * a - y * b, -z * c + front * d, z * d + front * c];
  };
}
function globe(
  c: Ctx,
  x: number,
  y: number,
  r: number,
  field: Float64Array,
  p: Palette,
  yaw: number,
  pitch: number,
  rotation?: number[][],
) {
  const proj = project(yaw, pitch, rotation);
  const polys = geometry();
  const centers = points.map(proj);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.clip();
  c.fillStyle = p.neutral;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  const order = centers
    .map((q, i) => ({ q, i }))
    .filter((o) => o.q[2] > -0.32)
    .sort((a, b) => a.q[2] - b.q[2]);
  for (const { q, i } of order) {
    const vertices = polys[i];
    const light = 0.79 + 0.22 * Math.max(0, -0.48 * q[0] - 0.51 * q[1] + 0.72 * q[2]);
    c.fillStyle = c.strokeStyle = fieldColor(field[i], p, light);
    c.lineWidth = 1.25;
    c.beginPath();
    vertices.forEach((v, j) => {
      const a = proj(v);
      if (j) {
        c.lineTo(x + r * a[0], y + r * a[1]);
      } else {
        c.moveTo(x + r * a[0], y + r * a[1]);
      }
    });
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.globalAlpha = 0.2;
  for (let k = 0; k < 8; k++) {
    c.strokeStyle = p.ink;
    c.lineWidth = 0.65;
    c.beginPath();
    let visible = false;
    for (let j = 0; j <= 90; j++) {
      const t = (j * Math.PI) / 90 - Math.PI / 2;
      const a = (k * Math.PI) / 4;
      const g = proj([Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)]);
      if (g[2] > 0) {
        if (visible) {
          c.lineTo(x + r * g[0], y + r * g[1]);
        } else {
          c.moveTo(x + r * g[0], y + r * g[1]);
        }
        visible = true;
      } else {
        visible = false;
      }
    }
    c.stroke();
  }
  c.globalAlpha = 0.68;
  for (const { q, i } of order) {
    if (q[2] > 0.06) {
      circle(c, x + r * q[0], y + r * q[1], 1.15 + 0.65 * q[2], fieldColor(field[i], p, 0.49));
    }
  }
  c.restore();
  c.strokeStyle = p.strong;
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, r, 0, 2 * Math.PI);
  c.stroke();
}
function map(c: Ctx, b: Box, field: Float64Array, p: Palette) {
  c.fillStyle = p.subtle;
  c.fillRect(b.x, b.y, b.w, b.h);
  points.forEach((q, i) => {
    const x = b.x + b.w * (Math.atan2(q[1], q[0]) / (2 * Math.PI) + 0.5);
    const y = b.y + b.h * (0.5 - Math.asin(q[2]) / Math.PI);
    circle(c, x, y, Math.max(2.3, b.w / 34), fieldColor(field[i], p));
  });
  line(c, b.x, b.y + b.h / 2, b.x + b.w, b.y + b.h / 2, p.strong, 1, [3, 4]);
}
export function spatialCanvas(
  c: Ctx,
  w: number,
  h: number,
  p: Palette,
  s: ReturnType<typeof spatialSample>,
  params: SpatialParams,
  flat: boolean,
  frame: number,
  yaw: number,
  pitch: number,
) {
  const method = params.method;
  const { field, rotation } =
    frame > 0 ? spatialFrame(s.x, method, frame) : { field: s.x, rotation: undefined };
  const top = 20;
  const mid = Math.round(h * 0.55);
  const half = w / 2;
  const r = Math.min(w * 0.195, (mid - 67) / 2);
  const cy = top + 30 + (mid - top - 64) / 2;
  const d = w / 4;
  for (let i = 0; i < 2; i++) {
    const x = i ? half + d : d;
    label(
      c,
      i ? '脑图 Y' : frame > 0 ? '替代脑图 X*' : '脑图 X',
      x,
      top + 2,
      p.ink,
      16,
      'center',
      'serif',
      600,
    );
    const fieldHere = i ? s.y : field;
    if (flat) {
      map(c, { x: x - d + 22, y: cy - r * 0.71, w: 2 * d - 44, h: r * 1.42 }, fieldHere, p);
    } else {
      globe(
        c,
        x,
        cy,
        r,
        !i && method === 'spin' ? s.x : fieldHere,
        p,
        yaw,
        pitch,
        i ? undefined : rotation,
      );
    }
  }
  const sw = Math.min(120, w / 5);
  const lx = w / 2 - sw / 2;
  const ly = mid - 13;
  for (let i = 0; i < sw; i++) {
    c.fillStyle = fieldColor((5 * i) / sw - 2.5, p);
    c.fillRect(lx + i, ly, 1.2, 5);
  }
  label(c, '−2.5', lx - 6, ly + 6, p.muted, 10, 'right', 'mono');
  label(c, '+2.5 z', lx + sw + 6, ly + 6, p.muted, 10, 'left', 'mono');
  const split = w * 0.51;
  const left = 25;
  const right = split + 12;
  const lower = h - 26;
  section(
    c,
    p,
    { x: left, y: mid + 10, w: split - left - 13, h: 0 },
    flat ? '经验半变异函数' : '空间零分布',
    flat ? 'γ(h)' : 'B = 120',
  );
  section(
    c,
    p,
    { x: right, y: mid + 10, w: w - right - 25, h: 0 },
    flat ? 'Moran 特征值谱' : '经验半变异函数',
    flat ? 'HWH' : 'γ(h)',
  );
  function curve(x: number, width: number) {
    const v = s.variogram;
    const surr = frame > 0 ? variogram(field) : undefined;
    const high = Math.max(...v, ...(surr ?? [])) * 1.1;
    const xx = linear(0, 9, x + 23, x + width);
    const yy = linear(0, high, lower, mid + 70);
    for (let i = 0; i < 3; i++) {
      const val = (high * i) / 2;
      line(c, x + 23, yy(val), x + width, yy(val), p.line);
      label(c, val.toFixed(1), x + 19, yy(val) + 3, p.muted, 9, 'right', 'mono');
    }
    path(
      c,
      v.map((_, i) => xx(i)),
      v.map(yy),
      p.accent,
      2,
    );
    v.forEach((a, i) => {
      circle(c, xx(i), yy(a), 2.8, p.accent);
    });
    if (surr) {
      path(
        c,
        surr.map((_, i) => xx(i)),
        surr.map(yy),
        p.amber,
        1.5,
      );
    }
    label(c, '0', x + 23, lower + 17, p.muted, 10, 'left', 'mono');
    label(c, '测地距离 h  /  π', x + width, lower + 17, p.muted, 10, 'right');
  }
  if (flat) {
    curve(left + 4, split - left - 20);
    const values = basis().values;
    const x = linear(0, values.length - 1, right, w - 25);
    const y = linear(values.at(-1)!, values[0], lower, mid + 66);
    values.forEach((v, i) => {
      line(c, x(i), y(0), x(i), y(v), p.indigo, Math.max(1, (w - right - 25) / 160));
    });
    label(c, 'MEM 1', right, lower + 17, p.muted, 10, 'left', 'mono');
    label(c, '160', w - 25, lower + 17, p.muted, 10, 'right', 'mono');
  } else {
    label(c, `实线为观测相关 r = ${signedEstimate(s.r)}`, left, mid + 58, p.danger, 10);
    nullPlot(
      c,
      p,
      { x: left + 3, y: mid + 72, w: split - left - 20, h: lower - mid - 72 },
      s.surrogates[method],
      s.r,
      frame ? pearsonR(field, s.y) : undefined,
    );
    curve(right + 5, w - right - 34);
  }
}
