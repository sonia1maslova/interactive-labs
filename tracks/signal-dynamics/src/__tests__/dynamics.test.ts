import { expect, it } from 'vitest';
import {
  eigenvalues,
  equilibrium,
  field,
  hopfCurrent,
  memoryStep,
  orbitAmplitude,
  rk4Step,
} from '../engine/dynamics';

it('solves the two nullcline equations and locates the lower Hopf threshold', () => {
  for (const I of [0, 0.1, 0.3, hopfCurrent, 0.4, 0.55, 0.9]) {
    const [v, w] = equilibrium(I);
    expect(Math.hypot(...field(v, w, I))).toBeLessThan(1e-12);
  }
  expect(hopfCurrent).toBeCloseTo(0.3313, 4);
  expect(eigenvalues(equilibrium(0.3)[0]).trace).toBeLessThan(0);
  expect(eigenvalues(equilibrium(0.4)[0]).trace).toBeGreaterThan(0);
  const e = eigenvalues(equilibrium(hopfCurrent)[0]);
  expect(Math.abs(e.trace)).toBeLessThan(1e-12);
  expect(e.determinant).toBeGreaterThan(0);
});
it('converges under RK4 step refinement', () => {
  const run = (dt: number) => {
    let p: [number, number] = [-0.5, 0.3];
    for (let j = 0; j < 2 / dt; j++) {
      p = rk4Step(p, 0.55, dt);
    }
    return p;
  };
  const ref = run(0.00625);
  const error = (dt: number) => Math.hypot(...run(dt).map((v, i) => v - ref[i]));
  expect(error(0.1) / error(0.05)).toBeGreaterThan(12);
});
it('reaches the same oscillation amplitude from inside and outside', () => {
  const [v, w] = equilibrium(0.55);
  const inner = orbitAmplitude([v + 0.08, w], 0.55);
  const outer = orbitAmplitude([1.9, -0.5], 0.55);
  expect(inner).toBeGreaterThan(3);
  expect(Math.abs(inner - outer)).toBeLessThan(0.05);
  expect(orbitAmplitude([1.9, -0.5], 0.1)).toBeLessThan(0.01);
});
it('retains each pulse sign after the 0.6 s input returns to zero', () => {
  let x = -1;
  for (const sign of [1, -1]) {
    for (let i = 0; i < 60; i++) {
      x = memoryStep(x, 1, sign * 5, 0.01);
    }
    for (let i = 0; i < 1500; i++) {
      x = memoryStep(x, 1, 0, 0.01);
    }
    expect(x).toBeCloseTo(sign, 7);
  }
});
