import type { TargetDistribution, Vec2 } from '../engine/types';
import { colorTable, type Theme } from './colormap';

type Segment = [Vec2, Vec2];
export interface DensityLayer {
  image: HTMLCanvasElement;
  levels: Segment[][];
}
const size = 160;
// The four edges follow the clockwise vertex order. Interpolate crossings in grid space.
export function densityLayer(target: TargetDistribution, theme: Theme): DensityLayer {
  const { xMin, xMax, yMin, yMax } = target.bounds;
  const values = new Float64Array(size * size);
  let peak = -Infinity;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const logp = target.logp([
        xMin + (i / (size - 1)) * (xMax - xMin),
        yMax - (j / (size - 1)) * (yMax - yMin),
      ]);
      values[j * size + i] = logp;
      peak = Math.max(peak, logp);
    }
  }
  const image = document.createElement('canvas');
  image.width = size;
  image.height = size;
  const ctx = image.getContext('2d')!;
  const pixels = ctx.createImageData(size, size);
  const table = colorTable(theme);
  const expMin = Math.exp(-4.2);
  for (let k = 0; k < values.length; k++) {
    const delta = Math.max(-12, Math.min(0, values[k] - peak));
    const raw = Math.exp((delta / 12) * 4.2);
    const t = Math.pow(Math.max(0, (raw - expMin) / (1 - expMin)), 0.62);
    const rgb = table[Math.max(0, Math.min(255, Math.round(t * 255)))];
    pixels.data.set([...rgb, 255], 4 * k);
  }
  ctx.putImageData(pixels, 0, 0);
  const offsets = [0, 1, size + 1, size];
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const levels = [0.14, 0.35, 0.65, 1, 1.5, 2.15, 3, 4.1, 5.4, 7, 9, 11.5].map((drop) => {
    const level = peak - drop;
    const segments: Segment[] = [];
    for (let j = 0; j < size - 1; j++) {
      for (let i = 0; i < size - 1; i++) {
        const k = j * size + i;
        const v = offsets.map((o) => values[k + o]);
        const cuts: Vec2[] = [];
        for (let a = 0; a < 4; a++) {
          const b = (a + 1) % 4;
          if (v[a] >= level === v[b] >= level) {
            continue;
          }
          const f = (level - v[a]) / (v[b] - v[a]);
          cuts.push([
            (i + corners[a][0] + f * (corners[b][0] - corners[a][0])) / (size - 1),
            (j + corners[a][1] + f * (corners[b][1] - corners[a][1])) / (size - 1),
          ]);
        }
        if (cuts.length === 4) {
          // Asymptotic decider for ambiguous saddle cells.
          const positive = (v[0] - level) * (v[2] - level) > (v[1] - level) * (v[3] - level);
          segments.push(
            positive ? [cuts[0], cuts[1]] : [cuts[0], cuts[3]],
            positive ? [cuts[2], cuts[3]] : [cuts[1], cuts[2]],
          );
        } else if (cuts.length === 2) {
          segments.push([cuts[0], cuts[1]]);
        }
      }
    }
    return segments;
  });
  return { image, levels };
}
