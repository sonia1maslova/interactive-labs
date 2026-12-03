import { useLayoutEffect, useRef } from 'react';
import { clamp, mean } from '../engine/mathUtils';
import { defaultPoints, regressionPosterior } from '../engine/targets';
import type { Point, Vec2 } from '../engine/types';
export function centered(points: Point[]) {
  const m = mean(points.map((p) => p.x));
  return points.map((p) => ({ ...p, x: p.x - m }));
}
const xpx = (x: number) => 27 + ((x + 3.5) * 265) / 8;
const ypx = (y: number) => 28 + ((6 - y) * 91) / 8;
export function RegressionDataCard({
  points,
  draws,
  change,
}: {
  points: Point[];
  draws: Vec2[];
  change: (p: Point[]) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const raf = useRef(0);
  const pending = useRef<Point[] | null>(null);
  useLayoutEffect(() => () => cancelAnimationFrame(raf.current), []);
  function flush() {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    if (pending.current) {
      const next = pending.current;
      pending.current = null;
      change(next);
    }
  }
  function position(e: React.PointerEvent<SVGElement>) {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
    return {
      x: clamp(((point.x - 27) * 8) / 265 - 3.5, -3.5, 4.5),
      y: clamp(6 - ((point.y - 28) * 8) / 91, -2, 6),
    };
  }
  const remove = (i: number) => {
    if (points.length > 3) {
      change(points.filter((_, j) => i !== j));
    }
  };
  const lines = draws.slice(-24);
  const mu = regressionPosterior(points).mu;
  function endpoints([a, b]: Vec2) {
    return { x1: xpx(-3.5), x2: xpx(4.5), y1: ypx(a - 3.5 * b), y2: ypx(a + 4.5 * b) };
  }
  return (
    <section className="reg-card card">
      <div className="card-heading">
        <h3>回归数据</h3>
        <small>{points.length} 个观测点</small>
      </div>
      <svg
        ref={svg}
        viewBox="0 0 304 162"
        preserveAspectRatio="none"
        aria-label="拖动观测点，点击空白添加，Shift 点击或右键删除"
        role="img"
        onPointerDown={(e) => {
          if (e.button !== 0 || points.length >= 16) {
            return;
          }
          const xy = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            svg.current!.getScreenCTM()!.inverse(),
          );
          if (xy.x >= 27 && xy.x <= 292 && xy.y >= 28 && xy.y <= 119) {
            change([...points, position(e)]);
          }
        }}
        onPointerMove={(e) => {
          if (drag.current === null) {
            return;
          }
          const p = position(e);
          pending.current = points.map((q, i) => (i === drag.current ? p : q));
          if (!raf.current) {
            raf.current = requestAnimationFrame(flush);
          }
        }}
        onPointerUp={() => {
          drag.current = null;
          flush();
        }}
        onPointerCancel={() => {
          drag.current = null;
          flush();
        }}
      >
        <title>拖动点改变数据。点击空白添加点，Shift 点击或右键删除点。</title>
        <defs>
          <clipPath id="data-clip">
            <rect x="27" y="28" width="265" height="91" />
          </clipPath>
        </defs>
        {[-2, 0, 2, 4, 6].map((y) => (
          <g key={y}>
            <line className="gridline" x1="27" x2="292" y1={ypx(y)} y2={ypx(y)} />
            <text x="22" y={ypx(y) + 3} textAnchor="end">
              {y}
            </text>
          </g>
        ))}
        {[-3, -1, 1, 3].map((x) => (
          <text key={x} x={xpx(x)} y="132" textAnchor="middle">
            {x}
          </text>
        ))}
        <text x="294" y="132">
          x
        </text>
        <text x="3" y="32">
          y
        </text>
        <g clipPath="url(#data-clip)" pointerEvents="none">
          {lines.map((q, i) => (
            <line key={i} {...endpoints(q)} stroke="var(--accent-primary)" opacity=".16" />
          ))}
          <line {...endpoints(mu)} stroke="var(--accent-primary)" strokeWidth="2" />
        </g>
        {points.map((p, i) => (
          <g
            key={i}
            className="data-point"
            onPointerDown={(e) => {
              e.stopPropagation();
              if (e.button !== 0) {
                return;
              }
              if (e.shiftKey) {
                remove(i);
                return;
              }
              drag.current = i;
              svg.current!.setPointerCapture(e.pointerId);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              remove(i);
            }}
          >
            <title>{'x = ' + p.x.toFixed(2) + ' · y = ' + p.y.toFixed(2)}</title>
            <circle cx={xpx(clamp(p.x, -3.5, 4.5))} cy={ypx(p.y)} r="8" fill="transparent" />
            <circle
              cx={xpx(clamp(p.x, -3.5, 4.5))}
              cy={ypx(p.y)}
              r="3.5"
              fill="var(--chain-2)"
              stroke="var(--bg-surface)"
              strokeWidth="1"
            />
            {(p.x < -3.5 || p.x > 4.5) && (
              <text x={p.x < -3.5 ? 17 : 296} y={ypx(p.y) + 3}>
                {p.x < -3.5 ? '‹' : '›'}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="reg-actions">
        <button onClick={() => change(centered(points))}>中心化 x</button>
        <button
          disabled={points.length >= 16}
          onClick={() => change([...points, { x: 3.9, y: -1.3 }])}
        >
          加离群点
        </button>
        <button onClick={() => change(defaultPoints)}>重置点</button>
      </div>
    </section>
  );
}
