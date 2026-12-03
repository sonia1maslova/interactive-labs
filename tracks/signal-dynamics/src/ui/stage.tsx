import katex from 'katex';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type Ctx, type Palette, readPalette } from './graphics';
export type Frame = { c: Ctx; w: number; h: number; p: Palette; time: number };
export type Drag = (
  kind: 'down' | 'move' | 'up',
  x: number,
  y: number,
  width: number,
  height: number,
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
    const canvas = ref.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    let animationId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let palette = readPalette(canvas);
    const paint = (time = performance.now()) => {
      if (!width || !height) {
        return;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      painter.current({ c: ctx, w: width, h: height, p: palette, time });
      ctx.restore();
    };
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      width = box.width;
      height = box.height;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      paint();
    };
    function tick(time: number) {
      paint(time);
      animationId = requestAnimationFrame(tick);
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
      animationId = requestAnimationFrame(tick);
    }
    return () => {
      observer.disconnect();
      theme.disconnect();
      cancelAnimationFrame(animationId);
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
        <div
          className="controls"
          onChange={() => setActive(-1)}
          onClickCapture={() => setActive(-1)}
        >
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
export function ButtonGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: A native fieldset paints the control border differently.
    <div className="modes" role="group" aria-label={label}>
      {children}
    </div>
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
    <ButtonGroup label={label}>
      {names.map((name, i) => (
        <button type="button" key={name} aria-pressed={i === value} onClick={() => onChange(i)}>
          {name}
        </button>
      ))}
    </ButtonGroup>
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
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 600px)').matches);
  useEffect(() => {
    const query = matchMedia('(max-width: 600px)');
    const change = () => setCompact(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  const html = useMemo(() => {
    const parts = tex.split(',\\qquad ');
    const expression =
      compact && parts.length > 1
        ? `\\begin{gathered}${parts.join('\\\\[3pt]')}\\end{gathered}`
        : tex;
    return katex.renderToString(expression, {
      displayMode: true,
      throwOnError: true,
      strict: 'ignore',
      trust: (ctx) => ctx.command === '\\htmlClass',
    });
  }, [tex, compact]);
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
