import type { KernelInput } from '../types';
import { gibbs } from './gibbs';
import { hmc } from './hmc';
import { nuts } from './nuts';
import { rwmh } from './rwmh';

const kernels = { rwmh, gibbs, hmc, nuts };
export function stepChain(input: KernelInput) {
  return kernels[input.config.sampler](input);
}
