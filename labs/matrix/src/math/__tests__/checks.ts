import { expect } from 'vitest';
export const near = (a: number[], b: number[], eps = 1e-10) => {
  expect(a.length).toBe(b.length);
  expect(Math.hypot(...a.map((v, i) => v - b[i]))).toBeLessThan(eps);
};
