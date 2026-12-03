export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const lerp = (a: number, b: number, t: number) =>
  t === 0 ? a : t === 1 ? b : a + (b - a) * t;
export function easeInOutCubic(t: number) {
  const u = clamp(t);
  return u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
}
export function smootherstep(t: number) {
  const u = clamp(t);
  return u * u * u * (u * (u * 6 - 15) + 10);
}
