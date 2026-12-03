import type { TargetDistribution, Vec2 } from './types';
export interface PhasePoint {
  q: Vec2;
  p: Vec2;
}
export function leapfrogStep(
  q: Vec2,
  p: Vec2,
  gradLogp: (q: Vec2) => Vec2,
  epsilon: number,
  invMassDiag: Vec2,
): PhasePoint {
  const g = gradLogp(q);
  const half: Vec2 = [p[0] + 0.5 * epsilon * g[0], p[1] + 0.5 * epsilon * g[1]];
  const next: Vec2 = [
    q[0] + epsilon * invMassDiag[0] * half[0],
    q[1] + epsilon * invMassDiag[1] * half[1],
  ];
  const end = gradLogp(next);
  return { q: next, p: [half[0] + 0.5 * epsilon * end[0], half[1] + 0.5 * epsilon * end[1]] };
}
export function energy(target: TargetDistribution, { q, p }: PhasePoint, invMass: Vec2) {
  return -target.logp(q) + 0.5 * (p[0] ** 2 * invMass[0] + p[1] ** 2 * invMass[1]);
}
export const isDivergent = (h: number, h0: number) => !Number.isFinite(h) || h - h0 > 1000;
