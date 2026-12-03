import type { Spectrogram } from '../engine/timefreq';

const cache = new WeakMap<Spectrogram, HTMLCanvasElement>();
export function heatImage(map: Spectrogram) {
  const previous = cache.get(map);
  if (previous) {
    return previous;
  }
  const canvas = document.createElement('canvas');
  const rows = map.rows;
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  const image = ctx.createImageData(canvas.width, canvas.height);
  const stops = [
    [19, 29, 44],
    [32, 63, 79],
    [42, 110, 128],
    [83, 157, 165],
    [190, 202, 167],
    [249, 198, 105],
  ];
  for (let i = 0; i < rows.length; i++) {
    for (let j = 0; j < canvas.width; j++) {
      const value = Math.max(
        0,
        Math.min(1, (20 * Math.log10(Math.max(rows[i][j], 1e-8)) + 36) / 42),
      );
      const v = value * (stops.length - 1);
      const k = Math.min(Math.floor(v), stops.length - 2);
      const w = v - k;
      const index = 4 * ((canvas.height - 1 - i) * canvas.width + j);
      for (let channel = 0; channel < 3; channel++) {
        image.data[index + channel] = (1 - w) * stops[k][channel] + w * stops[k + 1][channel];
      }
      image.data[index + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  cache.set(map, canvas);
  return canvas;
}
