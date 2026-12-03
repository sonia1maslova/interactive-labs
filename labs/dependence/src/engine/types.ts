export type ModuleId = 'lmm' | 'spatial' | 'temporal';
export type LmmParams = {
  groups: number;
  perGroup: number;
  icc: number;
  slopeSd: number;
  trueSlope: number;
  confoundShift: boolean;
  modelMode: 'ri' | 'ris';
};
export type SpatialParams = { length: number; rho: number; method: 'naive' | 'spin' | 'msr' };
export type TemporalParams = {
  length: number;
  phiX: number;
  phiY: number;
  rho: number;
  method: 'prewhiten' | 'circular' | 'phase';
};
export type Calibration = { naive: number[]; correct: number[]; intercept?: number[] };
export interface DiagnosticReport {
  n: number;
  effective: number;
  naiveP: number;
  correctP: number;
  effect: number;
  effectLabel: string;
  method: string;
  naiveDirectionReversed?: boolean;
  h0True: boolean;
  matrix: Float64Array[];
  calibration: Calibration;
}
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export function resamplingP(observed: number, samples: ArrayLike<number>) {
  let count = 1;
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i]) + 1e-14 >= Math.abs(observed)) {
      count++;
    }
  }
  return count / (samples.length + 1);
}
export function histogram(p: ArrayLike<number>, bins = 10, lo = 0, hi = 1) {
  const h = new Array<number>(bins).fill(0);
  for (let i = 0; i < p.length; i++) {
    h[Math.min(bins - 1, Math.max(0, Math.floor(((p[i] - lo) / (hi - lo)) * bins)))]++;
  }
  return h;
}
