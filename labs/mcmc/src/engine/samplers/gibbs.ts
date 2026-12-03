import type { KernelInput, Transition, Vec2 } from '../types';
export function gibbs({ q, target, rng }: KernelInput): Transition {
  const corner: Vec2 = [target.sampleConditional(0, q, rng), q[1]];
  const to: Vec2 = [corner[0], target.sampleConditional(1, corner, rng)];
  return {
    q: to,
    accepted: true,
    acceptProb: 1,
    divergent: false,
    geometry: { kind: 'gibbs', from: q, corner, to },
  };
}
