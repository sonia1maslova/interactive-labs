import { type Palette, sigmaColor } from './colormaps';
export function sigmaHeatmap(
  canvas: HTMLCanvasElement,
  r: Float64Array[],
  p: Palette,
  naive: boolean,
) {
  const d = window.devicePixelRatio || 1;
  const size = Math.round(116 * d);
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < r.length; i++) {
    for (let j = 0; j < r[i].length; j++) {
      const x = Math.round((j * size) / r.length);
      const y = Math.round((i * size) / r.length);
      ctx.fillStyle = sigmaColor(r[i][j], p);
      ctx.fillRect(
        x,
        y,
        Math.round(((j + 1) * size) / r.length) - x,
        Math.round(((i + 1) * size) / r.length) - y,
      );
    }
  }
  if (naive) {
    ctx.setLineDash([3 * d, 3 * d]);
    ctx.globalAlpha = 0.48;
    ctx.strokeStyle = p.danger;
    ctx.lineWidth = d;
    ctx.strokeRect(d, d, size - 2 * d, size - 2 * d);
    ctx.setLineDash([]);
  }
}
