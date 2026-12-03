import katex from 'katex';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { type Ctx, type Palette, readPalette } from './graphics';
export type Frame = { c: Ctx; w: number; h: number; p: Palette; time: number };
export type Drag = (
  kind: 'down' | 'move' | 'up',
  x: number,
  y: number,
  w: number,
  h: number,
) => void;
export function Canvas({
  draw,
  label,
  continuous = false,
  drag,
  className = '',
}: {
  draw: (frame: Frame) => void;
  label: string;
  continuous?: boolean;
  drag?: Drag;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const painter = useRef(draw);
  const redraw = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    painter.current = draw;
    redraw.current();
  }, [draw]);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let id = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let palette = readPalette(canvas);
    const paint = (time = performance.now()) => {
      if (!w || !h) {
        return;
      }
      // Draw in CSS pixels while the backing buffer tracks the device resolution.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      painter.current({ c: ctx, w, h, p: palette, time });
      ctx.restore();
    };
    function resize() {
      const box = canvas.getBoundingClientRect();
      w = box.width;
      h = box.height;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      paint();
    }
    function tick(time: number) {
      paint(time);
      id = requestAnimationFrame(tick);
    }
    resize();
    redraw.current = () => paint();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const theme = new MutationObserver(() => {
      palette = readPalette(canvas);
      paint();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (continuous) {
      id = requestAnimationFrame(tick);
    }
    return () => {
      observer.disconnect();
      theme.disconnect();
      cancelAnimationFrame(id);
      redraw.current = () => {};
    };
  }, [continuous]);
  const pointer = (e: React.PointerEvent<HTMLCanvasElement>, kind: 'down' | 'move' | 'up') => {
    if (!drag) {
      return;
    }
    const canvas = e.currentTarget;
    if (kind === 'down') {
      canvas.setPointerCapture(e.pointerId);
    } else if (!canvas.hasPointerCapture(e.pointerId)) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    drag(kind, e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
    if (kind === 'up') {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  return (
    <canvas
      className={(drag ? 'draggable ' : '') + className}
      ref={ref}
      role="img"
      aria-label={label}
      onPointerDown={(e) => pointer(e, 'down')}
      onPointerMove={(e) => pointer(e, 'move')}
      onPointerUp={(e) => pointer(e, 'up')}
      onPointerCancel={(e) => pointer(e, 'up')}
    >
      {label}
    </canvas>
  );
}
export function useTween() {
  const raf = useRef(0);
  const stop = useCallback(() => cancelAnimationFrame(raf.current), []);
  useEffect(() => stop, [stop]);
  const animate = (update: (t: number) => void, duration = 620) => {
    stop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update(1);
      return;
    }
    const start = performance.now();
    function frame(now: number) {
      const t = Math.min(1, (now - start) / duration);
      update(t * t * (3 - 2 * t));
      if (t < 1) {
        raf.current = requestAnimationFrame(frame);
      }
    }
    update(0);
    raf.current = requestAnimationFrame(frame);
  };
  return { animate, stop };
}
export function Stage({
  title,
  caption,
  canvas,
  telemetry,
  controls,
  steps,
  playback,
}: {
  playback?: ReactNode;
  title: string;
  caption: string;
  canvas: ReactNode;
  telemetry: ReactNode;
  controls: ReactNode;
  steps: [string, () => void][];
}) {
  const [active, setActive] = useState(-1);
  return (
    <section className="stage-section">
      <figure className="stage">
        <figcaption>
          <span className="figure-mark" aria-hidden="true">
            ▧
          </span>
          <h2>{title}</h2>
        </figcaption>
        {canvas}
        <div className="readouts">{telemetry}</div>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: Inputs and buttons handle keyboard activation. Their clicks bubble here to clear the guide. */}
        <div
          role="presentation"
          className="controls"
          onChange={() => setActive(-1)}
          onClick={() => setActive(-1)}
        >
          {controls}
        </div>
        <p className="caption">{caption}</p>
      </figure>
      <div className="guidance">
        <div className="guide-heading">
          <h3>试试这样做</h3>
          {playback}
        </div>
        <div className="steps">
          {steps.map(([name, act], i) => (
            <button
              type="button"
              key={name}
              data-step={i + 1}
              aria-pressed={active === i}
              onClick={() => {
                setActive(i);
                act();
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <span className="stat">
      <i style={{ background: color }} />
      {label} <b>{value}</b>
    </span>
  );
}
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  digits = 0,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (n: number) => void;
  digits?: number;
}) {
  return (
    <label className="range">
      <span>
        {label} <output>{value.toFixed(digits)}</output>
      </span>
      <input
        type="range"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  );
}
export function Modes({
  names,
  value,
  onChange,
  label,
}: {
  names: string[];
  value: number;
  onChange: (v: number) => void;
  label: string;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: Keep the labelled button group layout consistent with the offline book.
    <div className="modes" role="group" aria-label={label}>
      {names.map((name, i) => (
        <button type="button" key={name} aria-pressed={i === value} onClick={() => onChange(i)}>
          {name}
        </button>
      ))}
    </div>
  );
}
export type SymbolKey = 'teal' | 'gold' | 'violet' | 'green' | 'red' | 'colI' | 'colJ' | 'muted';
export const cssColor: Record<SymbolKey, string> = {
  muted: 'var(--ink-muted)',
  teal: 'var(--accent-primary)',
  gold: 'var(--accent-amber)',
  violet: 'var(--accent-indigo)',
  green: 'var(--semantic-ok)',
  red: 'var(--semantic-danger)',
  colI: 'var(--column-i)',
  colJ: 'var(--column-j)',
};
export function Formula({
  tex,
  symbols,
  note,
}: {
  tex: string;
  symbols: [SymbolKey, string][];
  note: string;
}) {
  const html = useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode: true,
        throwOnError: true,
        strict: 'ignore',
        trust: (ctx) => ctx.command === '\\htmlClass',
      }),
    [tex],
  );
  return (
    <section className="math-section">
      <h2>数学如何写下这个直觉</h2>
      <div className="formula-box">
        <div
          className="math"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: KaTeX renders static trusted LaTeX literals
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <div className="symbols">
          {symbols.map(([key, label]) => (
            <span key={label}>
              <i style={{ background: cssColor[key] }} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <p>{note}</p>
    </section>
  );
}
