import { expect, it } from 'vitest';
import { apply3, det3, type Mat3, project3, rank3, spaces3 } from '../mat3';
import { near } from './checks';

const cases: [Mat3, number, number][] = [
  [[1, 2, 3, 0, 1, 4, 5, 6, 0], 1, 3],
  [[-1, 0, 0, 0, 1, 0, 0, 0, 1], -1, 3],
  [[1, 0, 1, 0, 1, 1, 1, 1, 2], 0, 2],
  [[1, 2, 3, 2, 4, 6, 0, 0, 0], 0, 1],
  [[0, 0, 0, 0, 0, 0, 0, 0, 0], 0, 0],
];
it.each(cases)('rank and null space of %j', (A, d, r) => {
  near([det3(A)], [d]);
  expect(rank3(A)).toBe(r);
  const { columns, kernel } = spaces3(A);
  expect(columns).toHaveLength(r);
  expect(kernel).toHaveLength(3 - r);
  kernel.forEach((v) => {
    near(apply3(A, v), [0, 0, 0]);
    near([Math.hypot(...v)], [1]);
  });
});
it('perspective orbit keeps origin fixed', () => {
  near(project3([0, 0, 0], { yaw: 1, pitch: 0.5, distance: 9 }).slice(0, 2), [0, 0]);
});
