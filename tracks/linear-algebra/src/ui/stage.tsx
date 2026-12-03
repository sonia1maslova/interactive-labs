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
export type Frame = {
  ctx: Ctx;
  canvasWidth: number;
  canvasHeight: number;
  palette: Palette;
  time: number;
};
export type Drag = (
  kind: 'down' | 'move' | 'up',
  x: number,
  y: number,
  canvasWidth: number,
  canvasHeight: number,
) => void;
export function Canvas({
  draw,
  label,
  continuous = false,
  drag,
  className = '',
}: {
  draw: (f: Frame) => void;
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
    let frameId = 0;
    let canvasWidth = 0;
    let canvasHeight = 0;
    let dpr = 1;
    let palette = readPalette(canvas);
    const paint = (time = performance.now()) => {
      if (!canvasWidth || !canvasHeight) {
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.save();
      painter.current({ ctx, canvasWidth, canvasHeight, palette, time });
      ctx.restore();
    };
    function resize() {
      const box = canvas.getBoundingClientRect();
      canvasWidth = box.width;
      canvasHeight = box.height;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvasWidth * dpr);
      canvas.height = Math.round(canvasHeight * dpr);
      paint();
    }
    function tick(time: number) {
      paint(time);
      frameId = requestAnimationFrame(tick);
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
      frameId = requestAnimationFrame(tick);
    }
    return () => {
      observer.disconnect();
      theme.disconnect();
      cancelAnimationFrame(frameId);
      redraw.current = () => {};
    };
  }, [continuous]);
  const pointer = (event: React.PointerEvent<HTMLCanvasElement>, kind: 'down' | 'move' | 'up') => {
    if (!drag) {
      return;
    }
    const canvas = event.currentTarget;
    if (kind === 'down') {
      canvas.setPointerCapture(event.pointerId);
    } else if (!canvas.hasPointerCapture(event.pointerId)) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    drag(kind, event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
    if (kind === 'up') {
      canvas.releasePointerCapture(event.pointerId);
    }
  };
  return (
    <canvas
      className={(drag ? 'draggable ' : '') + className}
      ref={ref}
      role="img"
      aria-label={label}
      onPointerDown={(event) => pointer(event, 'down')}
      onPointerMove={(event) => pointer(event, 'move')}
      onPointerUp={(event) => pointer(event, 'up')}
      onPointerCancel={(event) => pointer(event, 'up')}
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
}: {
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
        {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: Native controls bubble both pointer and keyboard activation here. */}
        <div className="controls" onChange={() => setActive(-1)} onClick={() => setActive(-1)}>
          {controls}
        </div>
        <p className="caption">{caption}</p>
      </figure>
      <div className="guidance">
        <h3>试试这样做</h3>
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
        onChange={(event) => onChange(+event.target.value)}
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
    // biome-ignore lint/a11y/useSemanticElements: Preserve the inline control group layout and its accessible name.
    <div className="modes" role="group" aria-label={label}>
      {names.map((name, i) => (
        <button type="button" key={name} aria-pressed={i === value} onClick={() => onChange(i)}>
          {name}
        </button>
      ))}
    </div>
  );
}
export type SymbolKey = 'teal' | 'gold' | 'violet' | 'green' | 'red' | 'colI' | 'colJ';
export const cssColor: Record<SymbolKey, string> = {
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
