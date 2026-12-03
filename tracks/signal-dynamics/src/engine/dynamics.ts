export type Point = [number, number];
export const a = 0.7;
export const b = 0.8;
export const tau = 12.5;
export const cubic = (v: number, I: number) => v - v ** 3 / 3 + I;
export const recovery = (v: number) => (v + a) / b;
export const field = (v: number, w: number, I: number): Point => [
  cubic(v, I) - w,
  (v + a - b * w) / tau,
];
/** Halve a Newton step until it reduces the mismatch between the two nullclines. */
export function equilibrium(I: number): Point {
  let v = -1;
  for (let iter = 0; iter < 40; iter++) {
    const residual = cubic(v, I) - recovery(v);
    if (Math.abs(residual) < 2e-15) {
      break;
    }
    let delta = residual / (1 - v * v - 1 / b);
    while (Math.abs(cubic(v - delta, I) - recovery(v - delta)) > Math.abs(residual)) {
      delta *= 0.5;
    }
    v -= delta;
  }
  return [v, recovery(v)];
}
export function eigenvalues(v: number) {
  const trace = 1 - v * v - b / tau;
  const determinant = (1 - b * (1 - v * v)) / tau;
  const discriminant = trace * trace - 4 * determinant;
  const root = Math.sqrt(Math.abs(discriminant)) / 2;
  return {
    trace,
    determinant,
    real: [trace / 2 + (discriminant >= 0 ? root : 0), trace / 2 - (discriminant >= 0 ? root : 0)],
    imag: discriminant >= 0 ? [0, 0] : [root, -root],
  };
}
/** At the lower Hopf point the Jacobian has zero trace and positive determinant. */
export const hopfV = -Math.sqrt(1 - b / tau);
export const hopfCurrent = recovery(hopfV) - cubic(hopfV, 0);
/** Sample the coupled field at four RK4 stages, advancing both variables from the same state. */
export function rk4Step([v, w]: Point, I: number, dt = 0.06): Point {
  const [av, aw] = field(v, w, I);
  const [bv, bw] = field(v + (dt * av) / 2, w + (dt * aw) / 2, I);
  const [cv, cw] = field(v + (dt * bv) / 2, w + (dt * bw) / 2, I);
  const [dv, dw] = field(v + dt * cv, w + dt * cw, I);
  return [v + (dt * (av + 2 * bv + 2 * cv + dv)) / 6, w + (dt * (aw + 2 * bw + 2 * cw + dw)) / 6];
}
export function trajectory(initial: Point, I: number, steps: number, dt = 0.06) {
  let state = initial;
  return Array.from({ length: steps }, () => (state = rk4Step(state, I, dt)));
}
export function orbitAmplitude(initial: Point, I: number) {
  let state = initial;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < 6000; i++) {
    state = rk4Step(state, I, 0.1);
    if (i >= 4800) {
      low = Math.min(low, state[0]);
      high = Math.max(high, state[0]);
    }
  }
  return high - low;
}
export const potential = (x: number, r: number, h: number) => x ** 4 / 4 - (r * x * x) / 2 - h * x;
export function memoryStep(x: number, r: number, h: number, dt: number, noise = 0) {
  const velocity = (v: number) => r * v - v ** 3 + h + noise;
  const k1 = velocity(x);
  const k2 = velocity(x + (dt * k1) / 2);
  const k3 = velocity(x + (dt * k2) / 2);
  const k4 = velocity(x + dt * k3);
  return x + (dt * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
}
