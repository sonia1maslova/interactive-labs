import { rwmh } from './rwmh'
import { gibbs } from './gibbs'
import { hmc } from './hmc'
import { nuts } from './nuts'
import type { KernelInput } from '../types'
const kernels = { rwmh, gibbs, hmc, nuts }
export function stepChain(input: KernelInput) {
  return kernels[input.config.sampler](input)
}
