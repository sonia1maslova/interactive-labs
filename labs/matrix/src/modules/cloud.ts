import { generateCloud, principal, statistics } from '../math/pcaWhitening';
import { type CloudParams } from './types';

function make(params: CloudParams) {
  const points = generateCloud(150, 71, ...params);
  const { cov } = statistics(points);
  return { points, cov, ...principal(cov) };
}
let last: CloudParams | undefined;
let cache: ReturnType<typeof make>;
export function cloudData(params: CloudParams) {
  if (!last || params.some((x, i) => last![i] !== x)) {
    last = [...params];
    cache = make(params);
  }
  return cache;
}
