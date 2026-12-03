import { pearsonR } from '../engine/linalg';
import { acf, power, type temporalSample, temporalSurrogate } from '../engine/temporal';
import type { TemporalParams } from '../engine/types';
import type { Palette } from './colormaps';
import {
  axes,
  type Ctx,
  extent,
  label,
  line,
  linear,
  nullPlot,
  path,
  section,
  signedEstimate,
} from './plot';
export function temporalCanvas(
  c: Ctx,
  w: number,
  h: number,
  p: Palette,
  s: ReturnType<typeof temporalSample>,
  params: TemporalParams,
  white: boolean,
  view: boolean,
  frame: number,
  playing: boolean,
) {
  const phase = params.method === 'phase';
  const step = Math.floor(frame);
  const showSurrogate = step > 0 && params.method !== 'prewhiten';
  const whitenDemo = params.method === 'prewhiten' && frame > 0 && !white;
  const fraction = whitenDemo ? (1 - Math.cos(Math.PI * frame)) / 2 : 0;
  const x = white
    ? s.whiteX
    : whitenDemo
      ? s.x.slice(1).map((v, i) => v - fraction * s.ax[1] * s.x[i])
      : showSurrogate
        ? temporalSurrogate(s.x, params.method, step)
        : s.x;
  const y = white
    ? s.whiteY
    : whitenDemo
      ? s.y.slice(1).map((v, i) => v - fraction * s.ay[1] * s.y[i])
      : s.y;
  const spectral = phase ? !view : view;
  const panelsBottom = Math.round(h * 0.6);
  const left = 43;
  const right = w - 23;
  const max = Math.max(2, ...[...extent(x), ...extent(y)].map(Math.abs)) * 1.05;
  for (let j = 0; j < 2; j++) {
    const block = (panelsBottom - 8) / 2;
    const top = 20 + j * block;
    const b = { x: left, y: top + 8, w: right - left, h: block - 55 };
    label(
      c,
      j === 0
        ? white
          ? '残差 x̃'
          : showSurrogate
            ? '替代序列 x*'
            : '观测序列 x'
        : white
          ? '残差 ỹ'
          : '观测序列 y',
      left,
      top,
      p.ink,
      12,
      'left',
      'sans',
      600,
    );
    label(
      c,
      whitenDemo && (playing || fraction > 0)
        ? '预白化 ' + Math.round(fraction * 100) + '%'
        : 't = 0 … ' + (x.length - 1),
      right,
      top,
      p.muted,
      10,
      'right',
      'mono',
    );
    const { sx, sy } = axes(c, b, 0, x.length - 1, -max, max, p);
    const v = j === 0 ? x : y;
    path(
      c,
      v.map((_, i) => sx(i)),
      v.map(sy),
      j === 0 ? p.accent : p.indigo,
      1.9,
    );
  }
  const split = Math.floor(w * 0.53);
  const top = panelsBottom + 8;
  const base = h - 26;
  section(
    c,
    p,
    { x: 24, y: top, w: split - 38, h: 0 },
    spectral ? '功率谱' : '滞后自相关',
    spectral ? 'FFT' : 'ACF',
  );
  section(c, p, { x: split + 10, y: top, w: w - split - 34, h: 0 }, '零模型相关分布');
  const chartTop = top + 55;
  const v = spectral ? power(x) : acf(x);
  const v2 = spectral ? power(y) : acf(y);
  const xs = linear(0, v.length - 1, 33, split - 16);
  const ys = linear(
    spectral ? 0 : -0.4,
    spectral ? Math.max(...v, ...v2) * 1.04 : 1,
    base,
    chartTop,
  );
  const high = spectral ? Math.max(...v, ...v2) : 1;
  for (const value of [0, high / 2, high]) {
    line(c, 34, ys(value), split - 16, ys(value), p.line);
    label(c, value.toFixed(spectral ? 0 : 1), 29, ys(value) + 3, p.muted, 9, 'right', 'mono');
  }
  for (const [row, col] of [
    [v, p.accent],
    [v2, p.indigo],
  ] as const) {
    path(
      c,
      row.map((_, i) => xs(i)),
      row.map(ys),
      col,
      1.6,
    );
  }
  label(c, '0', 33, base + 16, p.muted, 10, 'left', 'mono');
  label(
    c,
    spectral ? '频率 / Nyquist' : '滞后 k = 20',
    split - 16,
    base + 16,
    p.muted,
    10,
    'right',
  );
  const hx = split + 13;
  nullPlot(
    c,
    p,
    { x: hx, y: chartTop + 4, w: w - hx - 28, h: base - chartTop - 4 },
    s.nulls,
    s.naive.r,
    showSurrogate ? pearsonR(x, y) : undefined,
  );
  label(
    c,
    `${params.method === 'prewhiten' ? '循环移位参照' : '替代样本'} · 实线为观测相关 r = ${signedEstimate(s.naive.r)}`,
    hx,
    top + 44,
    p.secondary,
    10,
  );
}
