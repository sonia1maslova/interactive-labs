import { mean, normalPdf } from '../engine/mathUtils';
export function histogram(values: number[], lo: number, hi: number, count = 28) {
  const bins = Array<number>(count).fill(0);
  const width = (hi - lo) / count;
  for (const v of values) {
    if (v >= lo && v <= hi) {
      bins[Math.min(count - 1, Math.floor((v - lo) / width))]++;
    }
  }
  return bins.map((v) => v / (Math.max(1, values.length) * width));
}
export function kde(values: number[], grid: number[], span: number) {
  if (!values.length) {
    return grid.map(() => 0);
  }
  const center = mean(values);
  const sd = Math.sqrt(
    values.reduce((s, x) => s + (x - center) ** 2, 0) / Math.max(1, values.length - 1),
  );
  const h = Math.max(0.025 * span, 1.06 * sd * values.length ** -0.2);
  // Histogram the complete history on a fine grid; evaluate the Gaussian convolution locally.
  const lo = grid[0] - 5 * h;
  const hi = grid[grid.length - 1] + 5 * h;
  const step = (hi - lo) / 512;
  const bins = new Float64Array(512);
  for (const v of values) {
    const i = Math.floor((v - lo) / step);
    if (i >= 0 && i < 512) {
      bins[i]++;
    }
  }
  return grid.map((x) => {
    let sum = 0;
    for (
      let i = Math.max(0, Math.floor((x - 5 * h - lo) / step));
      i < Math.min(512, Math.ceil((x + 5 * h - lo) / step));
      i++
    ) {
      sum += bins[i] * normalPdf(x, lo + (i + 0.5) * step, h);
    }
    return sum / values.length;
  });
}
