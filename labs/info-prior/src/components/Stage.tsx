import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { palette } from '../plots/drawing';
import { drawExperiment, type Experiment, type Handle } from '../plots/experiments';
import { MathFormula } from './MathFormula';
export function Stage({
  title,
  subtitle,
  formula,
  legend,
  experiment,
  dark,
  onDrag,
  children,
}: {
  title: string;
  subtitle: string;
  formula: string;
  legend: [string, string][];
  experiment: Experiment;
  dark: boolean;
  onDrag: (key: 'm' | 's', v: number) => void;
  children: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handles = useRef<Handle[]>([]);
  const dragging = useRef<Handle | null>(null);
  useLayoutEffect(() => {
    const el = canvas.current!;
    const g = el.getContext('2d')!;
    const paint = () => {
      const { width: w, height: h } = el.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      if (w <= 0 || h <= 0) {
        return;
      }
      const rw = Math.round(w * ratio);
      const rh = Math.round(h * ratio);
      if (el.width !== rw || el.height !== rh) {
        el.width = rw;
        el.height = rh;
      }
      g.setTransform(rw / w, 0, 0, rh / h, 0, 0);
      g.clearRect(0, 0, w, h);
      handles.current = drawExperiment(g, palette(el), w, h, experiment);
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    return () => observer.disconnect();
  }, [experiment, dark]);
  return (
    <section className="stage" aria-label="交互图表">
      <div className="stage-heading">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="plot-frame">
        <div className="hud">
          <MathFormula tex={formula} />
        </div>
        <div className="legend">
          {legend.map(([name, color]) => (
            <span key={name}>
              <i className={color} />
              {name}
            </span>
          ))}
        </div>
        <div className="canvas-wrap">
          <canvas
            ref={canvas}
            aria-label={title + '。' + subtitle}
            onPointerDown={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - r.left;
              const y = e.clientY - r.top;
              const h = handles.current.find((h) => Math.hypot(h.x - x, h.y - y) < 15);
              if (h) {
                dragging.current = h;
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.style.cursor = 'grabbing';
              }
            }}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - r.left;
              const y = e.clientY - r.top;
              const h = dragging.current;
              if (h) {
                onDrag(h.key, h.value(x));
              } else {
                e.currentTarget.style.cursor = handles.current.some(
                  (h) => Math.hypot(h.x - x, h.y - y) < 15,
                )
                  ? 'grab'
                  : 'default';
              }
            }}
            onLostPointerCapture={() => {
              dragging.current = null;
            }}
            onPointerUp={(e) => {
              dragging.current = null;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
          />
          <div className="dock">{children}</div>
        </div>
      </div>
    </section>
  );
}
