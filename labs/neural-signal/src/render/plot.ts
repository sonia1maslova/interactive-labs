import { colorTable } from './colormaps';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Rect = [number, number, number, number];
export const area = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
export const linear = (from: number, to: number, a: number, b: number) => (v: number) =>
  a + ((v - from) / (to - from)) * (b - a);
export const extent = (v: ArrayLike<number>, start = 0, end = v.length) => {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = start; i < end; i++) {
    lo = Math.min(lo, v[i]);
    hi = Math.max(hi, v[i]);
  }
  return [lo, hi] as const;
};
const format = (v: number) => (Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2))));
export class Plot {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  dark: boolean;
  ink: string;
  muted: string;
  border: string;
  strong: string;
  page: string;
  bg: string;
  teal: string;
  amber: string;
  indigo: string;
  red: string;
  ok: string;
  table: number[][];
  constructor(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    dark: boolean,
    styles: CSSStyleDeclaration,
  ) {
    this.ctx = ctx;
    this.w = w;
    this.h = h;
    this.dark = dark;
    const get = (name: string) => styles.getPropertyValue('--' + name).trim();
    this.ink = get('ink-primary');
    this.muted = get('ink-secondary');
    this.border = get('border-subtle');
    this.strong = get('border-strong');
    this.page = get('bg-surface');
    this.bg = get('bg-canvas');
    this.teal = get('accent-primary');
    this.amber = get('accent-amber');
    this.indigo = get('accent-indigo');
    this.red = get('semantic-danger');
    this.ok = get('semantic-ok');
    this.table = palettes[Number(dark)];
  }
  text(
    s: string,
    x: number,
    y: number,
    opts: {
      size?: number;
      color?: string;
      align?: CanvasTextAlign;
      face?: 'serif' | 'mono';
      bold?: boolean;
    } = {},
  ) {
    const c = this.ctx;
    const { size = 11, color = this.muted, align = 'left', face, bold = false } = opts;
    const font =
      face === 'mono'
        ? '"Cascadia Code",Consolas,monospace'
        : face === 'serif'
          ? '"Noto Serif SC","Songti SC",SimSun,serif'
          : '"Noto Sans SC","Microsoft YaHei",sans-serif';
    c.font = (bold ? '600 ' : '') + size + 'px ' + font;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  line(
    x: number,
    y: number,
    x2: number,
    y2: number,
    color = this.border,
    width = 1,
    dash: number[] = [],
  ) {
    const c = this.ctx;
    c.beginPath();
    c.setLineDash(dash);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
    c.setLineDash([]);
  }
  fill(b: Box, color: string, alpha = 1) {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fillRect(b.x, b.y, b.w, b.h);
    c.restore();
  }
  title(s: string, x: number, y: number) {
    this.text(s, x, y, { size: 16, bold: true, face: 'serif', color: this.ink });
  }
  legend(items: [string, string, boolean?][], x: number, y: number) {
    for (const [label, color, dashed] of items) {
      this.line(x, y, x + 14, y, color, 2, dashed ? [3, 2] : []);
      this.text(label, x + 19, y, { size: 11 });
      x += this.ctx.measureText(label).width + 34;
    }
  }
  axes(b: Box, xTicks: [number, string][], yTicks: [number, string][], gridX = false) {
    for (const [t, label] of yTicks) {
      const y = b.y + (1 - t) * b.h;
      this.line(b.x, y, b.x + b.w, y);
      this.text(label, b.x - 7, y, { size: 10, align: 'right', face: 'mono' });
    }
    for (const [t, label] of xTicks) {
      const x = b.x + t * b.w;
      if (gridX) {
        this.line(x, b.y, x, b.y + b.h, this.border, 1, [2, 4]);
      }
      this.text(label, x, b.y + b.h + 13, { size: 10, align: 'center', face: 'mono' });
    }
    this.line(b.x, b.y + b.h, b.x + b.w, b.y + b.h, this.strong);
  }
  path(
    b: Box,
    ys: ArrayLike<number>,
    yRange: readonly [number, number],
    color: string,
    start = 0,
    end = ys.length,
    width = 1.6,
    dash: number[] = [],
    xCoord?: (i: number) => number,
  ) {
    const c = this.ctx;
    const y = linear(yRange[0], yRange[1], b.y + b.h, b.y);
    c.save();
    c.beginPath();
    c.rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
    c.clip();
    c.beginPath();
    c.setLineDash(dash);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.lineJoin = 'round';
    for (let i = start; i < end; i++) {
      const px = b.x + b.w * (xCoord ? xCoord(i) : (i - start) / Math.max(1, end - 1 - start));
      const py = y(ys[i]);
      if (i === start) {
        c.moveTo(px, py);
      } else {
        c.lineTo(px, py);
      }
    }
    c.stroke();
    c.restore();
  }
  ramp(b: Box) {
    for (let i = 0; i < 64; i++) {
      this.fill(area(b.x + (i * b.w) / 64, b.y, b.w / 64 + 1, b.h), this.color(i / 63));
    }
  }
  color(v: number) {
    return 'rgb(' + this.table[Math.round(255 * Math.max(0, Math.min(1, v)))].join(',') + ')';
  }
}
const palettes = [colorTable(false), colorTable(true)];
export const ticks = (lo: number, hi: number, steps: number): [number, string][] =>
  Array.from({ length: steps + 1 }, (_, i) => [i / steps, format(lo + ((hi - lo) * i) / steps)]);
export const ymarks = (lo: number, hi: number, values: number[]): [number, string][] =>
  values.map((v) => [(v - lo) / (hi - lo), format(v)]);
