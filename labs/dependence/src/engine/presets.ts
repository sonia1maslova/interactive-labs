import type { LmmParams, ModuleId, SpatialParams, TemporalParams } from './types';
export const presets = {
  pseudorep: {
    seed: 2030,
    module: 'lmm',
    title: '伪重复爆表',
    hint: '同一组内反复测量',
    params: {
      groups: 10,
      perGroup: 16,
      icc: 0.65,
      slopeSd: 0,
      trueSlope: 0,
      confoundShift: false,
      modelMode: 'ri',
    },
  },
  random_slope: {
    seed: 2042,
    module: 'lmm',
    title: '漏掉随机斜率之坑',
    hint: '各组斜率不同 · Barr 等',
    params: {
      groups: 12,
      perGroup: 14,
      icc: 0.4,
      slopeSd: 0.85,
      trueSlope: 0,
      confoundShift: false,
      modelMode: 'ri',
    },
  },
  simpson: {
    seed: 2026,
    module: 'lmm',
    title: 'Simpson 悖论与部分池化',
    hint: '组内与组间趋势相反',
    params: {
      groups: 8,
      perGroup: 14,
      icc: 0.6,
      slopeSd: 0,
      trueSlope: -0.8,
      confoundShift: true,
      modelMode: 'ri',
    },
  },
  smooth_null: {
    seed: 2027,
    module: 'spatial',
    title: '平滑脑图伪相关',
    hint: '球面上彼此独立的两个场',
    params: { length: 0.45, rho: 0, method: 'spin' },
  },
  subcortical_msr: {
    seed: 2027,
    module: 'spatial',
    title: 'Moran 谱随机化',
    hint: '皮层下也能构造的零模型',
    params: { length: 0.38, rho: 0, method: 'msr' },
  },
  ar1_drift: {
    seed: 2032,
    module: 'temporal',
    title: '慢波漂移伪相关',
    hint: '两个独立的自相关序列',
    params: { length: 128, phiX: 0.85, phiY: 0.85, rho: 0, method: 'prewhiten' },
  },
  phase_surrogate: {
    seed: 2034,
    module: 'temporal',
    title: '傅里叶相位随机化',
    hint: '保留功率谱的零模型',
    params: { length: 128, phiX: 0.8, phiY: 0.8, rho: 0, method: 'phase' },
  },
} as const satisfies Record<
  string,
  {
    seed: number;
    module: ModuleId;
    title: string;
    hint: string;
    params: LmmParams | SpatialParams | TemporalParams;
  }
>;
export type PresetId = keyof typeof presets;
export const defaultPreset: Record<ModuleId, PresetId> = {
  lmm: 'pseudorep',
  spatial: 'smooth_null',
  temporal: 'ar1_drift',
};
