import type { Experiment } from '../lab';
import { area, extent, linear, Plot, ticks, ymarks } from './plot';

const pad = 22;
type Pac = Extract<Experiment, { id: 'pac' }>;
type Splice = Extract<Experiment, { id: 'splice' }>;
type Granger = Extract<Experiment, { id: 'granger' }>;
type Irasa = Extract<Experiment, { id: 'aperiodic' }>;
export function stage(plot: Plot, e: Experiment, time: number, highlight: boolean) {
  const h = plot.h - 58;
  switch (e.id) {
    case 'pac':
      return pac(plot, e, h, time);
    case 'splice':
      return splice(plot, e, h, time);
    case 'granger':
      return granger(plot, e, h, time);
    case 'aperiodic':
      return spectrum(plot, e, h, time, highlight);
  }
}
function section(p: Plot, y: number) {
  p.line(pad, y, p.w - pad, y, p.strong);
}
function pac(p: Plot, e: Pac, h: number, t: number) {
  const { d } = e;
  const left = 46;
  const right = 24;
  const split = Math.round(h * 0.53);
  const a = Math.floor(t * 6 * d.fs);
  const end = a + 2 * d.fs;
  p.title('波形与高频包络', pad, 24);
  p.text('2.0 s 窗口', p.w - pad, 24, { align: 'right', face: 'mono' });
  p.legend(
    [
      ['原始信号', p.teal],
      ['高频分量', p.red],
      ['振幅包络', p.amber],
    ],
    pad,
    49,
  );
  const wb = area(left, 76, p.w - left - right, split - 118);
  const limit = Math.max(1.4, Math.max(...d.raw.slice(a, end).map(Math.abs)) * 1.07);
  p.axes(wb, ticks(a / d.fs, a / d.fs + 2, 4), ymarks(-limit, limit, [-1, 0, 1]), true);
  p.path(wb, d.raw, [-limit, limit], p.teal, a, end, 1.7);
  p.path(wb, d.ripple, [-limit, limit], p.red, a, end, 1.25);
  p.path(wb, d.amp, [-limit, limit], p.amber, a, end, 1.8);
  p.text('时间 / s', wb.x + wb.w / 2, wb.y + wb.h + 30, { align: 'center' });
  section(p, split);
  const mid = p.w * 0.505;
  const y = split + 26;
  p.title('相位分箱', pad, y);
  p.title('耦合强度图', mid + 17, y);
  p.text('各相位的平均振幅', pad, y + 23);
  p.text('振幅频率 / Hz', mid + 17, y + 23);
  p.line(mid, split + 16, mid, h - 8);
  const b = area(left, y + 48, mid - left - 17, h - y - 94);
  const vals = d.binMeans;
  const vmax = Math.max(...vals) * 1.12;
  const uniform = vals.reduce((a, v) => a + v, 0) / vals.length;
  p.axes(
    b,
    [
      [0, '−π'],
      [0.5, '0'],
      [1, 'π'],
    ],
    [
      [0, '0'],
      [0.5, (vmax / 2).toFixed(2)],
      [1, vmax.toFixed(2)],
    ],
  );
  const gap = b.w / 18;
  vals.forEach((v, i) => {
    p.fill(
      area(b.x + i * gap + 1, b.y + b.h * (1 - v / vmax), Math.max(1, gap - 2), (b.h * v) / vmax),
      p.teal,
      0.58 + (0.42 * v) / vmax,
    );
  });
  p.line(
    b.x,
    b.y + b.h * (1 - uniform / vmax),
    b.x + b.w,
    b.y + b.h * (1 - uniform / vmax),
    p.amber,
    1.7,
    [4, 3],
  );
  p.legend([['相位均匀时的期望', p.amber, true]], b.x, h - 8);
  const m = area(mid + 46, b.y, p.w - mid - 70, b.h);
  const peak = Math.max(...d.comod.flatMap((v) => Array.from(v)), 1e-12);
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 6; i++) {
      p.fill(
        area(m.x + (i * m.w) / 6, m.y + ((7 - j) * m.h) / 8, m.w / 6 - 1, m.h / 8 - 1),
        p.color(d.comod[j][i] / peak),
      );
    }
  }
  for (const j of [0, 3, 7]) {
    p.text(d.ampFreqs[j].toFixed(0), m.x - 7, m.y + ((7.5 - j) * m.h) / 8, {
      align: 'right',
      size: 10,
      face: 'mono',
    });
  }
  for (const i of [0, 2, 5]) {
    p.text(d.phaseFreqs[i].toFixed(i === 2 ? 1 : 0), m.x + ((i + 0.5) * m.w) / 6, m.y + m.h + 13, {
      align: 'center',
      size: 10,
      face: 'mono',
    });
  }
  p.text('相位频率 / Hz', m.x, h - 8, { size: 10 });
  const ramp = Math.min(54, m.w * 0.23);
  p.ramp(area(m.x + m.w - ramp - 34, h - 10, ramp, 5));
  p.text(peak.toFixed(3), m.x + m.w, h - 8, { align: 'right', size: 9, face: 'mono' });
}
const images = new WeakMap<object, Map<boolean, HTMLCanvasElement>>();
function raster(p: Plot, e: Splice) {
  let cache = images.get(e.d.tfr);
  if (!cache) {
    cache = new Map();
    images.set(e.d.tfr, cache);
  }
  const prior = cache.get(p.dark);
  if (prior) {
    return prior;
  }
  const rows = e.d.tfr.power;
  const image = document.createElement('canvas');
  image.width = rows[0].length;
  image.height = rows.length;
  const c = image.getContext('2d')!;
  const data = c.createImageData(image.width, image.height);
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < image.width; i++) {
      const db = 10 * Math.log10(Math.max(1e-8, rows[j][i]));
      const rgb = p.table[Math.round(255 * Math.max(0, Math.min(1, (db + 32) / 47)))];
      const k = 4 * ((rows.length - 1 - j) * image.width + i);
      data.data[k] = rgb[0];
      data.data[k + 1] = rgb[1];
      data.data[k + 2] = rgb[2];
      data.data[k + 3] = 255;
    }
  }
  c.putImageData(data, 0, 0);
  cache.set(p.dark, image);
  return image;
}
function splice(p: Plot, e: Splice, h: number, t: number) {
  const d = e.d;
  const split = h * 0.47;
  const a = area(47, 80, p.w - 74, split - 119);
  p.title('连续记录与试次边界', pad, 24);
  p.legend(
    [
      ['原始试次', p.teal],
      ['25–55 Hz 分量 ×3', p.red],
      ['包络 ×3', p.amber],
    ],
    pad,
    49,
  );
  const r = d.ripple.map((v) => 3 * v);
  const env = d.amp.map((v) => 3 * v);
  const bounds: [number, number] = [
    Math.min(-1.5, ...d.raw, ...r),
    Math.max(1.5, ...d.raw, ...env, ...r),
  ];
  p.axes(a, ticks(0, 4, 4), ymarks(...bounds, [-1, 0, 1]));
  p.path(a, d.raw, bounds, p.teal);
  p.path(a, r, bounds, p.red);
  p.path(a, env, bounds, p.amber);
  for (let i = 1; i < 4; i++) {
    const x = a.x + (i / 4) * a.w;
    p.line(x, a.y - 3, x, a.y + a.h, p.amber, 1, [4, 3]);
    p.text('接缝 ' + i, x, a.y - 11, { align: 'center', size: 10, color: p.amber });
  }
  p.text('时间 / s', a.x + a.w / 2, a.y + a.h + 30, { align: 'center' });
  section(p, split);
  p.title('Morlet 时频功率', pad, split + 25);
  p.text('频率 / Hz', pad, split + 49);
  const rw = 75;
  p.ramp(area(p.w - pad - rw - 44, split + 46, rw, 6));
  p.text('−32', p.w - pad - rw - 51, split + 49, { align: 'right', size: 10 });
  p.text('15 dB', p.w - pad, split + 49, { align: 'right', size: 10 });
  const b = area(a.x, split + 66, a.w, h - split - 108);
  p.axes(b, ticks(0, 4, 4), ymarks(4, 60, [4, 15, 30, 45, 60]));
  p.ctx.drawImage(raster(p, e), b.x, b.y, b.w, b.h);
  for (let i = 1; i < 4; i++) {
    p.line(b.x + (i / 4) * b.w, b.y, b.x + (i / 4) * b.w, b.y + b.h, p.ink, 0.8, [3, 5]);
  }
  if (t > 0) {
    for (const q of [a, b]) {
      p.line(q.x + t * q.w, q.y, q.x + t * q.w, q.y + q.h, p.indigo, 1.5);
    }
  }
  p.text('时间 / s', b.x + b.w / 2, h - 7, { align: 'center' });
}
function arrow(p: Plot, x: number, y: number, u: number, v: number, color: string, dash = false) {
  const angle = Math.atan2(v - y, u - x);
  const length = 7;
  p.line(x, y, u, v, color, 1.8, dash ? [3, 4] : []);
  p.line(
    u,
    v,
    u - length * Math.cos(angle - 0.47),
    v - length * Math.sin(angle - 0.47),
    color,
    1.8,
  );
  p.line(
    u,
    v,
    u - length * Math.cos(angle + 0.47),
    v - length * Math.sin(angle + 0.47),
    color,
    1.8,
  );
}
function node(p: Plot, x: number, y: number, name: string, color: string) {
  const c = p.ctx;
  c.beginPath();
  c.arc(x, y, 14, 0, 2 * Math.PI);
  c.fillStyle = p.page;
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 1.7;
  c.stroke();
  p.text(name, x, y, { align: 'center', color, face: 'serif', bold: true, size: 16 });
}
function granger(p: Plot, e: Granger, h: number, t: number) {
  const split = h * 0.48;
  const gWidth = Math.min(p.w * 0.36, 250);
  const d = e.d;
  const a = Math.floor(t * (512 - 160));
  const mx = gWidth / 2;
  p.title('生成关系', pad, 24);
  p.title('同步双通道', gWidth + 15, 24);
  p.text('隐变量与观测通道', pad, 49);
  p.legend(
    [
      ['X', p.teal],
      ['Y', p.indigo],
    ],
    gWidth + 15,
    49,
  );
  p.line(gWidth, 18, gWidth, split - 15);
  const top = 72;
  const low = Math.min(split - 57, top + 92);
  const x1 = mx - 44;
  const x2 = mx + 44;
  if (e.p.commonMix > 0) {
    arrow(p, mx - 8, top + 13, x1 + 7, low - 14, p.muted);
    arrow(p, mx + 8, top + 13, x2 - 7, low - 14, p.muted);
  }
  node(p, mx, top, 'Z', e.p.commonMix ? p.muted : p.strong);
  if (e.p.trueCausal > 0) {
    arrow(p, x1 + 15, low, x2 - 16, low, p.ok);
  }
  node(p, x1, low, 'X', p.teal);
  node(p, x2, low, 'Y', p.indigo);
  p.text('正序推断', mx, low + 26, { align: 'center', size: 10 });
  const stronger = d.forward.xToY >= d.forward.yToX;
  const significant = (stronger ? d.forward.pXtoY : d.forward.pYtoX) < 0.05;
  const inferred = significant ? (stronger ? 'X → Y' : 'Y → X') : '未达显著';
  p.text(inferred, mx, low + 44, {
    align: 'center',
    face: 'mono',
    bold: true,
    color: significant ? (e.p.trueCausal ? p.ok : p.red) : p.muted,
    size: 15,
  });
  const b = area(gWidth + 39, 77, p.w - gWidth - 62, split - 121);
  const range =
    Math.max(0.2, ...d.x.slice(a, a + 160).map(Math.abs), ...d.y.slice(a, a + 160).map(Math.abs)) *
    1.05;
  p.axes(b, ticks(a / 200, a / 200 + 0.8, 2), ymarks(-range, range, [0]), true);
  p.path(b, d.y, [-range, range], p.indigo, a, a + 160, 1.25);
  p.path(b, d.x, [-range, range], p.teal, a, a + 160, 1.75);
  p.text('时间 / s', b.x + b.w / 2, b.y + b.h + 31, { align: 'center' });
  section(p, split);
  p.title('正序与倒序的预测增益', pad, split + 26);
  p.legend(
    [
      ['正序', p.teal],
      ['倒序', p.indigo],
    ],
    pad,
    split + 51,
  );
  const chart = area(52, split + 76, p.w - 81, h - split - 147);
  const max =
    Math.max(0.05, ...[d.forward, d.reversed].flatMap((o) => [o.xToY, o.yToX, Math.abs(o.net)])) *
    1.15;
  const min = Math.min(0, d.forward.net, d.reversed.net) < 0 ? -max : 0;
  const y = linear(min, max, chart.y + chart.h, chart.y);
  p.axes(
    chart,
    [],
    [
      [0, min.toFixed(2)],
      [0.5, ((max + min) / 2).toFixed(2)],
      [1, max.toFixed(2)],
    ],
  );
  const groups = [
    ['X → Y', d.forward.xToY, d.reversed.xToY],
    ['Y → X', d.forward.yToX, d.reversed.yToX],
    ['净方向 ΔF', d.forward.net, d.reversed.net],
  ] as const;
  groups.forEach(([label, a, b], i) => {
    const x = chart.x + (chart.w * (i + 0.5)) / 3;
    const w = Math.min(28, chart.w / 12);
    [a, b].forEach((v, j) => {
      p.fill(
        area(x + (j ? 2 : -w - 2), Math.min(y(0), y(v)), w, Math.max(1, Math.abs(y(0) - y(v)))),
        j ? p.indigo : p.teal,
      );
    });
    p.text(label, x, chart.y + chart.h + 16, { align: 'center', size: 12 });
  });
  const flip = d.forward.net * d.reversed.net < 0;
  const color = flip ? p.ok : p.red;
  p.fill(area(pad, h - 32, p.w - 2 * pad, 29), color, 0.09);
  p.text(
    flip ? '净方向翻转 · 与延迟传递一致' : '净方向同号 · 预测优势在倒序后仍存在',
    p.w / 2,
    h - 17,
    { align: 'center', color, bold: true, size: 12 },
  );
}
function spectrum(p: Plot, e: Irasa, h: number, t: number, focus: boolean) {
  const { a, b } = e.d;
  const split = h * 0.52;
  const left = 56;
  const right = 27;
  p.title('混合功率谱与非周期背景', pad, 24);
  p.legend(
    [
      ['条件 A', p.teal],
      ['条件 B', p.amber],
      ['背景拟合', p.muted, true],
    ],
    pad,
    49,
  );
  const plot = area(left, 83, p.w - left - right, split - 122);
  const coord = (f: number) => Math.log(f / 2) / Math.log(30);
  const xf = (i: number) => coord(a.freqs[i]);
  const xt: [number, string][] = [2, 4, 8, 16, 30, 60].map((f) => [coord(f), String(f)]);
  const lo = Math.floor(Math.log10(Math.min(...a.mix.slice(4, 121), ...b.mix.slice(4, 121))));
  const hi = Math.ceil(Math.log10(Math.max(...a.mix.slice(4, 121), ...b.mix.slice(4, 121))));
  p.axes(
    plot,
    xt,
    Array.from({ length: hi - lo + 1 }, (_, j) => [j / (hi - lo), '1e' + (lo + j)]),
  );
  for (const [low, high, label, color] of [
    [8, 12, 'α', p.teal],
    [30, 55, 'γ', p.amber],
  ] as const) {
    const x = plot.x + coord(low) * plot.w;
    const w = (coord(high) - coord(low)) * plot.w;
    p.fill(area(x, plot.y, w, plot.h), color, 0.09);
    p.text(label, x + w / 2, plot.y - 9, { align: 'center', color, bold: true });
  }
  for (const [c, color] of [
    [a, p.teal],
    [b, p.amber],
  ] as const) {
    p.path(plot, c.mix.map(Math.log10), [lo, hi], color, 4, 121, 1.9, [], xf);
    p.path(
      plot,
      c.freqs.map((f) => (c.intercept - c.slope * Math.log(Math.max(f, 0.1))) / Math.LN10),
      [lo, hi],
      color,
      8,
      101,
      1.5,
      [5, 3],
      xf,
    );
  }
  p.text('频率 / Hz · 对数刻度', plot.x + plot.w / 2, plot.y + plot.h + 30, { align: 'center' });
  section(p, split);
  p.title('分离后的振荡功率谱', pad, split + 25);
  p.text('混合功率谱 − IRASA 背景估计', pad, split + 49);
  const q = area(left, split + 75, plot.w, h - split - 118);
  const aa = extent(a.osc, 4, 121);
  const bb = extent(b.osc, 4, 121);
  const yl = Math.min(0, aa[0], bb[0]);
  const yh = Math.max(aa[1], bb[1]) * 1.07;
  const x = (f: number) => (f - 2) / 58;
  p.axes(
    q,
    [2, 10, 20, 30, 42, 55, 60].map((f) => [x(f), String(f)]),
    [
      [0, yl.toFixed(2)],
      [1, yh.toFixed(2)],
      ...(yl < 0 && -yl / (yh - yl) > 0.12 ? [[-yl / (yh - yl), '0'] as [number, string]] : []),
    ],
  );
  p.fill(
    area(q.x + x(30) * q.w, q.y, (x(55) - x(30)) * q.w, q.h),
    focus ? p.ok : p.amber,
    focus ? 0.17 : 0.07,
  );
  for (const [c, color] of [
    [a, p.teal],
    [b, p.amber],
  ] as const) {
    p.path(q, c.osc, [yl, yh], color, 4, 121, 1.8, c === a ? [] : [4, 2], (i) => x(c.freqs[i]));
  }
  p.text('γ  30–55 Hz', q.x + x(42.5) * q.w, q.y + 12, {
    color: focus ? p.ok : p.muted,
    align: 'center',
    size: 11,
  });
  if (t > 0) {
    const f = 2 + 58 * t;
    p.line(q.x + x(f) * q.w, q.y, q.x + x(f) * q.w, q.y + q.h, p.indigo);
    p.line(
      plot.x + coord(f) * plot.w,
      plot.y,
      plot.x + coord(f) * plot.w,
      plot.y + plot.h,
      p.indigo,
    );
  }
  p.text('频率 / Hz', q.x + q.w / 2, h - 7, { align: 'center' });
}
