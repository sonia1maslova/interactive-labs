import { type Experiment, signed } from '../lab';
import { area, linear, Plot, ymarks } from './plot';
export const diagTitles = {
  pac: '谐波功率谱',
  splice: '接缝附近的高频包络',
  granger: '时间反转检验',
  aperiodic: '频段功率分解',
};
export function diagnostic(p: Plot, e: Experiment, focus: boolean) {
  const b = area(39, 28, p.w - 55, p.h - 57);
  switch (e.id) {
    case 'pac': {
      const { psd, freqs } = e.d.spectrum;
      const db = psd.map((v) => 10 * Math.log10(Math.max(1e-12, v)));
      const lo = -60;
      const hi = 0;
      p.axes(
        b,
        [
          [0, '0'],
          [0.5, '15'],
          [1, '30 Hz'],
        ],
        ymarks(lo, hi, [-60, -30, 0]),
      );
      for (let i = 1; i <= 4; i++) {
        const x = b.x + ((6 * i) / 30) * b.w;
        p.line(x, b.y, x, b.y + b.h, i === 1 ? p.teal : p.amber, 1, [3, 3]);
        p.text(i === 1 ? 'f₀' : i + 'f₀', x, b.y - 10, {
          align: 'center',
          size: 11,
          color: i === 1 ? p.teal : p.amber,
        });
      }
      p.path(
        b,
        db,
        [lo, hi],
        p.teal,
        0,
        freqs.findIndex((f) => f > 30),
        1.8,
      );
      break;
    }
    case 'splice': {
      const max = Math.max(...e.d.profile) * 1.1;
      p.axes(
        b,
        [
          [0, '−0.25'],
          [0.5, '0'],
          [1, '+0.25 s'],
        ],
        [
          [0, '0'],
          [1, max.toFixed(2)],
        ],
      );
      p.fill(area(b.x + 0.43 * b.w, b.y, 0.14 * b.w, b.h), p.amber, 0.14);
      p.line(b.x + b.w / 2, b.y, b.x + b.w / 2, b.y + b.h, p.amber, 1, [3, 3]);
      p.path(b, e.d.profile, [0, max], e.p.mode === 'trial_first' ? p.ok : p.red, 0, 129, 1.8);
      p.text('三处接缝的平均包络', b.x, b.y - 11, { size: 10 });
      break;
    }
    case 'granger': {
      const vals = [e.d.forward.net, e.d.reversed.net];
      const mx = Math.max(0.01, ...vals.map(Math.abs)) * 1.3;
      const x = linear(-mx, mx, 50, p.w - 48);
      p.line(x(0), 12, x(0), p.h - 26, p.strong, 1, [3, 3]);
      vals.forEach((v, i) => {
        const y = 20 + i * (p.h - 58);
        const color = i ? p.indigo : p.teal;
        p.text(i ? '倒序' : '正序', 2, y + 8);
        p.fill(area(Math.min(x(0), x(v)), y, Math.max(1, Math.abs(x(v) - x(0))), 15), color);
        p.text(signed(v, 3), v >= 0 ? x(v) + 4 : x(v) - 4, y + 8, {
          align: v >= 0 ? 'left' : 'right',
          face: 'mono',
          size: 10,
        });
      });
      p.text('Y → X', 52, p.h - 9, { size: 10 });
      p.text('0', x(0), p.h - 9, { align: 'center', size: 10 });
      p.text('X → Y', p.w - 48, p.h - 9, { align: 'right', size: 10 });
      break;
    }
    case 'aperiodic': {
      p.legend(
        [
          ['条件 A', p.teal],
          ['条件 B', p.amber],
        ],
        9,
        10,
      );
      const all = [...e.d.a.bands, ...e.d.b.bands];
      const mx = Math.max(...all.map((v) => Math.max(v.raw, v.osc))) * 1.03;
      const mn = Math.min(0, ...all.map((v) => v.osc));
      const y = linear(mn, mx, b.y + b.h, b.y);
      p.axes(
        b,
        [],
        [
          [1, mx.toFixed(2)],
          [-mn / (mx - mn), '0'],
        ],
      );
      for (let i = 0; i < 3; i++) {
        const center = b.x + (b.w * (i + 0.5)) / 3;
        const w = Math.min(10, b.w / 17);
        if (focus && i === 2) {
          p.fill(area(center - 2.6 * w, b.y, 5.2 * w, b.h), p.ok, 0.1);
        }
        const vals = [e.d.a.bands[i], e.d.b.bands[i]];
        [vals[0].raw, vals[1].raw, vals[0].osc, vals[1].osc].forEach((v, j) => {
          const left = center + (j - 2) * w + (j >= 2 ? 1 : -1);
          const top = Math.min(y(0), y(v));
          const height = Math.max(1, Math.abs(y(0) - y(v)));
          const color = j % 2 ? p.amber : p.teal;
          if (j < 2) {
            p.fill(area(left, top, w - 1, height), color);
          } else {
            p.ctx.strokeStyle = color;
            p.ctx.lineWidth = 1;
            p.ctx.strokeRect(left + 0.5, top + 0.5, w - 2, Math.max(0, height - 1));
          }
        });
        p.text(['α', 'β', 'γ'][i], center, b.y + b.h + 13, {
          align: 'center',
          face: 'serif',
          size: 12,
        });
      }
      break;
    }
  }
}
