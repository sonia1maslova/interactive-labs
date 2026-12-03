import { type Vec2 } from '../math/mat2';
import {
  apply3,
  type Camera,
  det3,
  I3,
  type Mat3,
  project3,
  spaces3,
  unit3,
  type Vec3,
} from '../math/mat3';
import { Plot } from './canvas2d';

const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sc = (a: Vec3, k: number) => a.map((x) => x * k) as Vec3;
const minus = (a: Vec3, b: Vec3) => add3(a, sc(b, -1));
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const faces = [
  [0, 1, 3, 2],
  [4, 6, 7, 5],
  [0, 4, 5, 1],
  [2, 3, 7, 6],
  [0, 2, 6, 4],
  [1, 5, 7, 3],
];
const cube = Array.from({ length: 8 }, (_, i): Vec3 => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
export function drawSolid(g: Plot, M: Mat3, cam: Camera) {
  const c = g.c;
  const ctx = g.ctx;
  const factor = 10 / cam.distance;
  const project = (p: Vec3) => project3(p, cam);
  const screen = (p: Vec3): Vec2 => {
    const [x, y] = project(p);
    return g.screen([x * factor, y * factor]);
  };
  const line = (a: Vec3, b: Vec3, color: string, width = 1, dash: number[] = []) =>
    g.pixels([screen(a), screen(b)], color, width, dash);
  const face = (pts: Vec3[], color: string, alpha: number, edge: string) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    g.pixels(pts.map(screen), color, 0, [], color, true);
    ctx.restore();
    g.pixels(pts.map(screen), edge, 1.05, [], undefined, true);
  };
  const axes: Vec3[] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const colors = [c.iHat, c.jHat, c.kHat];
  const o: Vec3 = [0, 0, 0];
  // The floor is split into short strokes so near and far grid lines fade continuously.
  for (let i = -8; i <= 8; i++) {
    for (let j = -8; j < 8; j++) {
      for (const swap of [false, true]) {
        const a: Vec3 = swap ? [j, i, 0] : [i, j, 0];
        const b: Vec3 = swap ? [j + 1, i, 0] : [i, j + 1, 0];
        const z = project(a)[2];
        if (z > cam.distance * 0.76) {
          continue;
        }
        ctx.save();
        ctx.globalAlpha =
          Math.max(0.12, Math.min(0.9, 0.6 + z * 0.06)) *
          (1 - Math.max(Math.abs(i), Math.abs(j)) / 11);
        line(a, b, c.axis, 0.8);
        ctx.restore();
      }
    }
  }
  axes.forEach((axis, i) => {
    line(sc(axis, -3.5), sc(axis, 3.8), c.axis, 1);
    g.labelScreen(screen(sc(axis, 3.1)), ['x', 'y', 'z'][i], c.inkMuted);
  });
  for (let n = 0; n < 8; n++) {
    for (const bit of [1, 2, 4]) {
      if (!(n & bit)) {
        line(cube[n], cube[n + bit], c.axis, 0.9, [4, 5]);
      }
    }
  }
  const world = cube.map((p) => apply3(M, p));
  const spaces = spaces3(M);
  if (spaces.rank === 2) {
    const [u, v] = spaces.columns;
    const b = unit3(cross(cross(u, v), u));
    const q = sc(u, 2.2);
    const r = sc(b, 2.2);
    ctx.save();
    ctx.shadowBlur = 11;
    ctx.shadowColor = c.eigen1;
    face([add3(q, r), minus(r, q), sc(add3(q, r), -1), minus(q, r)], c.eigen1, 0.16, c.eigen1);
    ctx.restore();
    g.labelScreen(screen(add3(sc(q, 0.66), r)), 'Col(A)', c.eigen1);
  }
  if (spaces.rank === 1) {
    const u = spaces.columns[0];
    line(sc(u, -4), sc(u, 4), c.eigen1, 2.5);
    g.labelScreen(screen(sc(u, -2)), 'Col(A)', c.eigen1);
  }
  const oriented = det3(M) < 0;
  const sorted = faces
    .map((ids) => ({
      points: ids.map((i) => world[i]),
      depth: ids.reduce((s, i) => s + project(world[i])[2], 0) / 4,
    }))
    .sort((a, b) => a.depth - b.depth);
  for (const { points: p } of sorted) {
    const normal = unit3(cross(minus(p[1], p[0]), minus(p[2], p[0])));
    const light = Math.abs(normal[0] * 0.28 + normal[1] * 0.42 + normal[2] * 0.76);
    face(
      p,
      spaces.rank < 3 ? c.eigen1 : oriented ? c.jHat : c.vectorB,
      0.075 + light * 0.15,
      spaces.rank < 3 ? c.eigen1 : c.transMajor,
    );
  }
  for (const v of spaces.kernel) {
    line(sc(v, -2.8), sc(v, 2.8), c.residual, 1.6, [5, 4]);
    g.labelScreen(screen(sc(v, -1.8)), 'Null(A)', c.residual);
  }
  axes.forEach((axis, i) => {
    const tip = apply3(M, axis);
    const n = unit3(tip);
    const len = Math.hypot(...tip);
    if (!len) {
      return;
    }
    const tangent = unit3(cross(n, Math.abs(n[2]) > 0.8 ? (I3.slice(0, 3) as Vec3) : [0, 0, 1]));
    const side = cross(n, tangent);
    const head = Math.min(0.15, len * 0.3);
    const base = minus(tip, sc(n, head));
    const ring = Array.from({ length: 8 }, (_, k) =>
      add3(
        base,
        add3(
          sc(tangent, head * 0.34 * Math.cos((k * Math.PI) / 4)),
          sc(side, head * 0.34 * Math.sin((k * Math.PI) / 4)),
        ),
      ),
    );
    line(o, base, colors[i], 2.8);
    ring.forEach((p, j) => {
      face([p, ring[(j + 1) % 8], tip], colors[i], 0.78, colors[i]);
    });
    g.labelScreen(screen(tip), ['Aî', 'Aĵ', 'Ak̂'][i], colors[i]);
  });
  g.labelScreen(screen(o), '0', c.inkMuted, [-12, 14]);
}
