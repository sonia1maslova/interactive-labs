import { energy, isDivergent, leapfrogStep } from '../leapfrog';
import type { KernelInput, Transition, Vec2 } from '../types';
export function hmc({ q, target, rng, epsilon, config, invMass }: KernelInput): Transition {
  const momentum: Vec2 = [
    rng.normal() / Math.sqrt(invMass[0]),
    rng.normal() / Math.sqrt(invMass[1]),
  ];
  let phase = { q, p: momentum };
  const h0 = energy(target, phase, invMass);
  const points = [q];
  let h = h0;
  let divergentPoint: Vec2 | undefined;
  for (let i = 0; i < config.steps; i++) {
    phase = leapfrogStep(phase.q, phase.p, target.gradLogp, epsilon, invMass);
    points.push(phase.q);
    h = energy(target, phase, invMass);
    if (isDivergent(h, h0) && !divergentPoint) {
      divergentPoint = phase.q;
    }
    if (!Number.isFinite(h)) {
      break;
    }
  }
  const divergent = divergentPoint !== undefined;
  const energyError = h - h0;
  const acceptProb = divergent ? 0 : Math.exp(Math.min(0, -energyError));
  const accepted = rng.uniform() < acceptProb;
  return {
    q: accepted ? phase.q : q,
    accepted,
    acceptProb,
    divergent,
    divergentPoint,
    energy: h0,
    energyError,
    leapfrogSteps: points.length - 1,
    geometry: { kind: 'hmc', points, initialMomentum: momentum, accepted, divergent, energyError },
  };
}
