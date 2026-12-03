import { clamp } from './mathUtils';
import type { Vec2 } from './types';
export class DualAveraging {
  private count = 0;
  private error = 0;
  private logAverage: number;
  private readonly mu: number;
  constructor(epsilon: number) {
    this.mu = Math.log(10 * epsilon);
    this.logAverage = Math.log(epsilon);
  }
  update(accept: number, target: number) {
    const m = ++this.count;
    const eta = 1 / (m + 10);
    this.error = (1 - eta) * this.error + eta * (target - accept);
    const logStep = this.mu - (Math.sqrt(m) * this.error) / 0.05;
    const weight = m ** -0.75;
    this.logAverage = weight * logStep + (1 - weight) * this.logAverage;
    return clamp(Math.exp(logStep), 1e-4, 5);
  }
  finish() {
    return clamp(Math.exp(this.logAverage), 1e-4, 5);
  }
}
export class Welford {
  private count = 0;
  private mean: Vec2 = [0, 0];
  private m2: Vec2 = [0, 0];
  add(q: Vec2) {
    this.count++;
    for (const i of [0, 1] as const) {
      const delta = q[i] - this.mean[i];
      this.mean[i] += delta / this.count;
      this.m2[i] += delta * (q[i] - this.mean[i]);
    }
  }
  metric(): Vec2 {
    if (this.count < 2) {
      return [1, 1];
    }
    const weight = this.count / (this.count + 5);
    return this.m2.map((v) =>
      clamp((weight * v) / (this.count - 1) + (1 - weight), 0.02, 50),
    ) as Vec2;
  }
}
