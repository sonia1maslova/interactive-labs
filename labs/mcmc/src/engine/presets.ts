import { defaults } from './targets';
import type { Config, PresetId } from './types';

const base: Config = {
  ...defaults,
  target: 'correlated_gaussian',
  sampler: 'rwmh',
  epsilon: 0.32,
  steps: 12,
  maxTreeDepth: 8,
  adaptStepSize: false,
  adaptMassMatrix: false,
  targetAccept: 0.8,
  chains: 2,
  warmup: 80,
  seed: 42,
  speed: 'medium',
  initialBurst: 240,
};
export const presets: Record<PresetId, Config> = {
  canyon: { ...base },
  explosion: {
    ...base,
    rho: 0.9,
    sampler: 'hmc',
    epsilon: 0.7,
    warmup: 40,
    initialBurst: 120,
    speed: 'slow',
    targetAccept: 0.65,
    seed: 218,
  },
  funnel: {
    ...base,
    target: 'neals_funnel',
    sampler: 'nuts',
    epsilon: 0.25,
    adaptStepSize: true,
    warmup: 180,
    initialBurst: 360,
    seed: 8,
  },
  bimodal: { ...base, target: 'bimodal_mixture', chains: 4, epsilon: 0.45, initialBurst: 220 },
  regression: {
    ...base,
    target: 'bayesian_regression',
    sampler: 'nuts',
    epsilon: 0.12,
    adaptStepSize: true,
    adaptMassMatrix: true,
    warmup: 120,
    initialBurst: 280,
  },
};
export const presetNames: Record<PresetId, string> = {
  canyon: '峡谷漫步',
  explosion: '步长爆炸',
  funnel: '漏斗魔咒',
  bimodal: '双峰困陷',
  regression: '交互回归',
};
