import { type CloudParams } from './types'
import { generateCloud, statistics, principal } from '../math/pcaWhitening'
function make(params: CloudParams) {
  const points = generateCloud(150, 71, ...params),
    { cov } = statistics(points)
  return { points, cov, ...principal(cov) }
}
let last: CloudParams | undefined, cache: ReturnType<typeof make>
export function cloudData(params: CloudParams) {
  if (!last || params.some((x, i) => last![i] !== x)) {
    last = [...params]
    cache = make(params)
  }
  return cache
}
