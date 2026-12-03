import { matrix, svd } from './linalg';
export function randomStream(seed: number) {
  function uniform() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  }
  let spare: number | undefined;
  function normal() {
    if (spare !== undefined) {
      const x = spare;
      spare = undefined;
      return x;
    }
    const r = Math.sqrt(-2 * Math.log(uniform()));
    const theta = 2 * Math.PI * uniform();
    spare = r * Math.sin(theta);
    return r * Math.cos(theta);
  }
  return { uniform, normal };
}
export function connectivity() {
  const { normal } = randomStream(52928);
  const group = (i: number) => Math.floor((i * 3) / 28);
  const values = matrix(28, 28, () => 0);
  for (let i = 0; i < 28; i++) {
    for (let j = 0; j <= i; j++) {
      const module = group(i);
      const x = (module === group(j) ? [0.86, 0.69, 0.78][module] : -0.12) + 0.083 * normal();
      values[i][j] = values[j][i] = x;
    }
  }
  return { values, factors: svd(values) };
}
