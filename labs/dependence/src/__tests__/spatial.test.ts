import { describe, expect, it } from 'vitest';
import { dot } from '../engine/linalg';
import { presets } from '../engine/presets';
import { SeededRng } from '../engine/rng';
import {
  basis,
  fields,
  moran,
  quaternion,
  rotation,
  spatialCalibration,
  spatialFrame,
  spatialSurrogate,
  variogram,
} from '../engine/spatial';

describe('空间零模型', () => {
  const p = presets.smooth_null.params;
  const rng = new SeededRng(881);
  it('Shoemake proper orthogonal rotations', () => {
    for (let k = 0; k < 20; k++) {
      const a = rotation(quaternion(rng));
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          expect(Math.abs(dot(a[i], a[j]) - Number(i === j))).toBeLessThan(1e-12);
        }
      }
      const [u, v, w] = a;
      const det =
        u[0] * (v[1] * w[2] - v[2] * w[1]) -
        u[1] * (v[0] * w[2] - v[2] * w[0]) +
        u[2] * (v[0] * w[1] - v[1] * w[0]);
      expect(Math.abs(det - 1)).toBeLessThan(1e-12);
    }
  });
  it('MSR preserves variance and Moran I to machine precision', () => {
    const { x } = fields(p, rng);
    for (let i = 0; i < 8; i++) {
      const y = spatialSurrogate(x, 'msr', i);
      expect(Math.abs(moran(x) - moran(y))).toBeLessThan(1e-10);
      expect(Math.abs((dot(x, x) - dot(y, y)) / 159)).toBeLessThan(1e-10);
    }
  });
  it('animated MSR frames preserve the same quadratic form', () => {
    const { x } = fields(p, rng);
    for (const t of [0.33, 1.76, 4.29]) {
      expect(Math.abs(moran(x) - moran(spatialFrame(x, 'msr', t).field))).toBeLessThan(1e-10);
    }
  });
  it('short-distance semivariogram increases', () => {
    const { x } = fields(p, rng);
    const v = variogram(x);
    expect(v[0]).toBeLessThan(v[1]);
    expect(v[1]).toBeLessThan(v[2]);
  });
  it('200 paired fields × 120 null replicates', () => {
    basis();
    fields(p, rng);
    spatialCalibration(p, 12, 12, true);
    const times: number[] = [];
    let v: ReturnType<typeof spatialCalibration>;
    for (let i = 0; i < 3; i++) {
      const t = performance.now();
      v = spatialCalibration(p, 200, 2026 + i, true);
      times.push(performance.now() - t);
    }
    v = spatialCalibration(p, 200, 2026, true);
    const rates = [v.naive, v.spin, v.msr].map((row) => row.filter((x) => x < 0.05).length / 200);
    console.log(
      'spatial 200 × 120 cached ms',
      times.map((t) => +t.toFixed(1)),
      'permutation / Spin / MSR',
      rates,
    );
    expect([...times].sort((a, b) => a - b)[1]).toBeLessThan(300);
    expect(rates[0]).toBeGreaterThan(0.3);
    rates.slice(1).forEach((r) => {
      expect(r).toBeGreaterThanOrEqual(0.015);
      expect(r).toBeLessThanOrEqual(0.095);
    });
  });
});
