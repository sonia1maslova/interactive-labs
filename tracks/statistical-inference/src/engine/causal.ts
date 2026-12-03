import { fit } from './glm';
import { mean, random } from './math';
export type Point = { x: number; y: number; z: number; group: number };
export type Structure = 'fork' | 'chain' | 'collider';
function regress(points: Point[], categorical: boolean) {
  const y = points.map((v) => v.y);
  const pooled = fit(
    points.map((v) => [1, v.x]),
    y,
  ).beta;
  const adjusted = fit(
    points.map((v) => (categorical ? [1, v.x, +(v.group === 1), +(v.group === 2)] : [1, v.x, v.z])),
    y,
  ).beta;
  const strata = [0, 1, 2].map((group) => {
    const members = points.filter((p) => p.group === group);
    const xs = members.map((p) => p.x);
    const intercept = categorical
      ? adjusted[0] + (group ? adjusted[group + 1] : 0)
      : adjusted[0] + adjusted[2] * mean(members.map((p) => p.z));
    return {
      intercept,
      min: Math.min(...xs),
      max: Math.max(...xs),
      within: fit(
        xs.map((x) => [1, x]),
        members.map((p) => p.y),
      ).beta[1],
    };
  });
  return { points, pooled, adjusted, strata };
}
// Reuse the same three independent noise draws to isolate the effect of changing the arrows.
export function causal(structure: Structure, w: number) {
  const rng = random(42);
  const points = Array.from({ length: 300 }, () => {
    const a = rng.normal();
    const b = rng.normal();
    const c = rng.normal();
    let x = a;
    let y = b;
    let z = c;
    if (structure === 'fork') {
      x = w * z + a;
      y = w * z + b;
    } else if (structure === 'chain') {
      z = w * x + c;
      y = w * z + b;
    } else {
      z = w * (x + y) + c;
    }
    return { x, y, z, group: 0 };
  });
  points
    .slice()
    .sort((p, q) => p.z - q.z)
    .forEach((p, i) => {
      p.group = Math.floor(i / 100);
    });
  return regress(points, false);
}
// Group offsets move both means together while the within-group slope remains negative.
export function simpson(delta: number) {
  const rng = random(207);
  const points = Array.from({ length: 240 }, (_, i) => {
    const group = Math.floor(i / 80);
    const offset = (group - 1) * delta;
    const within = rng.normal() * 0.37;
    return {
      group,
      z: group,
      x: offset + within,
      y: 1.65 * offset - 0.8 * within + 0.14 * rng.normal(),
    };
  });
  return regress(points, true);
}
