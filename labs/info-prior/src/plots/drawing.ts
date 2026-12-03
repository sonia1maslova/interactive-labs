export type Context = CanvasRenderingContext2D;
export type Range = [number, number];
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export function palette(el: HTMLElement) {
  const css = getComputedStyle(el);
  const token = (name: string) => css.getPropertyValue('--' + name).trim();
  return {
    ink: token('ink-primary'),
    muted: token('ink-secondary'),
    grid: token('border-subtle'),
    edge: token('border-strong'),
    teal: token('accent-primary'),
    amber: token('accent-amber'),
    red: token('semantic-danger'),
    indigo: token('accent-indigo'),
    ok: token('semantic-ok'),
    bg: token('bg-canvas'),
  };
}
export type Palette = ReturnType<typeof palette>;
export const fmt = (n: number, d = 2) =>
  Math.abs(n) < 0.5 * 10 ** -d ? '0' : Number(n.toFixed(d)).toString();
export function label(
  g: Context,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'left',
  size = 12,
  mono = false,
) {
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.font =
    size +
    'px ' +
    (mono
      ? '"JetBrains Mono", "Cascadia Code", Consolas, monospace'
      : '"Noto Sans SC","Microsoft YaHei",sans-serif');
  g.fillText(text, x, y);
}
export function line(
  g: Context,
  x: number,
  y: number,
  x2: number,
  y2: number,
  color: string,
  width = 1,
  dash: number[] = [],
) {
  g.beginPath();
  g.setLineDash(dash);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.moveTo(x, y);
  g.lineTo(x2, y2);
  g.stroke();
  g.setLineDash([]);
}
export function section(g: Context, c: Palette, text: string, end: string, y: number, w: number) {
  line(g, 16, y - 20, w - 16, y - 20, c.grid);
  label(g, text, 20, y, c.ink, 'left', 13);
  label(g, end, w - 20, y, c.muted, 'right', 11);
}
export class Plot {
  constructor(
    readonly g: Context,
    readonly c: Palette,
    readonly box: Box,
    readonly xr: Range,
    readonly yr: Range,
    readonly logX = false,
  ) {}
  x(value: number) {
    const [a, b] = this.xr;
    return (
      this.box.left +
      (this.box.right - this.box.left) *
        (this.logX ? Math.log(value / a) / Math.log(b / a) : (value - a) / (b - a))
    );
  }
  value(px: number) {
    const f = (px - this.box.left) / (this.box.right - this.box.left);
    const [a, b] = this.xr;
    return this.logX ? a * (b / a) ** f : a + (b - a) * f;
  }
  y(value: number) {
    const [a, b] = this.yr;
    return this.box.bottom - ((this.box.bottom - this.box.top) * (value - a)) / (b - a);
  }
  clip(draw: () => void) {
    const { g, box: b } = this;
    g.save();
    g.beginPath();
    g.rect(b.left, b.top, b.right - b.left, b.bottom - b.top);
    g.clip();
    draw();
    g.restore();
  }
  axes(xTicks: number[], yTicks: number[], xName = '', yName = '') {
    const { g, box: b, c } = this;
    for (const val of yTicks) {
      const y = this.y(val);
      line(g, b.left, y, b.right, y, c.grid);
      label(g, fmt(val), b.left - 7, y, c.muted, 'right', 11, true);
    }
    line(g, b.left, b.bottom, b.right, b.bottom, c.edge);
    for (const val of xTicks) {
      const x = this.x(val);
      line(g, x, b.bottom, x, b.bottom + 4, c.edge);
      label(g, fmt(val), x, b.bottom + 15, c.muted, 'center', 11, true);
    }
    if (xName) {
      label(g, xName, b.right, b.bottom + 32, c.muted, 'right', 11);
    }
    if (yName) {
      label(g, yName, b.left, b.top - 15, c.muted, 'left', 11);
    }
  }
  curve(fn: (x: number) => number, color: string, width = 2.4, dash: number[] = [], fill = 0) {
    const { g, box: b } = this;
    this.clip(() => {
      g.beginPath();
      const steps = Math.max(200, Math.ceil(b.right - b.left));
      for (let i = 0; i <= steps; i++) {
        const px = b.left + ((b.right - b.left) * i) / steps;
        const value = fn(this.value(px));
        const py = Math.max(b.top - 1000, Math.min(b.bottom + 1000, this.y(value)));
        if (i === 0) {
          g.moveTo(px, py);
        } else {
          g.lineTo(px, py);
        }
      }
      if (fill) {
        g.save();
        g.lineTo(b.right, this.y(0));
        g.lineTo(b.left, this.y(0));
        g.closePath();
        g.fillStyle = color;
        g.globalAlpha = fill;
        g.fill();
        g.restore();
        if (width) {
          this.curve(fn, color, width, dash);
        }
        return;
      }
      g.lineWidth = width;
      g.strokeStyle = color;
      g.setLineDash(dash);
      g.stroke();
    });
  }
  band(p: (x: number) => number, q: (x: number) => number, color: string) {
    const { g, box: b } = this;
    this.clip(() => {
      g.beginPath();
      for (let i = 0; i <= 240; i++) {
        const px = b.left + ((b.right - b.left) * i) / 240;
        const y = this.y(p(this.value(px)));
        if (i) {
          g.lineTo(px, y);
        } else {
          g.moveTo(px, y);
        }
      }
      for (let i = 240; i >= 0; i--) {
        const px = b.left + ((b.right - b.left) * i) / 240;
        g.lineTo(px, this.y(q(this.value(px))));
      }
      g.closePath();
      g.globalAlpha = 0.15;
      g.fillStyle = color;
      g.fill();
    });
  }
}
export const ticks = (max: number, count = 4) =>
  Array.from({ length: count + 1 }, (_, i) => (max * i) / count);
export function niceMax(value: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(1e-8, value)));
  return (Math.ceil((value / power) * 2) / 2) * power;
}
export function gridMax(fn: (x: number) => number, [a, b]: Range, low = 0, high = 1) {
  let m = 0;
  for (let i = 0; i <= 320; i++) {
    const v = fn(a + (b - a) * (low + ((high - low) * i) / 320));
    if (Number.isFinite(v)) {
      m = Math.max(m, v);
    }
  }
  return m;
}
