import type { KernelInput, Transition, Vec2 } from '../types';
export function rwmh({ q, target, rng, epsilon }: KernelInput): Transition {
  const proposed: Vec2 = [rng.normal(q[0], epsilon), rng.normal(q[1], epsilon)];
  const ratio = target.logp(proposed) - target.logp(q);
  const acceptProb = Number.isNaN(ratio) ? 0 : Math.exp(Math.min(0, ratio));
  const accepted = rng.uniform() < acceptProb;
  return {
    q: accepted ? proposed : q,
    accepted,
    acceptProb,
    divergent: false,
    geometry: { kind: 'rwmh', from: q, proposed, sigma: [epsilon, epsilon], accepted },
  };
}
