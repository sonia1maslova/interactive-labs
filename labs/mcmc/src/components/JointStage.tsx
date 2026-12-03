import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clamp } from '../engine/mathUtils';
import { Runner } from '../engine/runner';
import type { Config, Geometry, Speed, TargetDistribution, Vec2 } from '../engine/types';
import type { Theme } from '../render/colormap';
import { densityLayer } from '../render/contours';
import { histogram, kde } from '../render/kde';
import { type Change, Segment } from './ControlRail';

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  useLayoutEffect(() => {
    const el = ref.current!;
    const read = () => {
      const r = el.getBoundingClientRect();
      setSize((prev) => (prev[0] === r.width && prev[1] === r.height ? prev : [r.width, r.height]));
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, size };
}
function ticks(lo: number, hi: number) {
  const target = (hi - lo) / 6;
  const unit = 10 ** Math.floor(Math.log10(target));
  const m = target / unit;
  const step = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * unit;
  const result: number[] = [];
  for (let x = Math.ceil((lo + 1e-9) / step) * step; x < hi - 1e-9; x += step) {
    result.push(+x.toFixed(5));
  }
  return result;
}
function Marginal({
  axis,
  values,
  target,
}: {
  axis: 0 | 1;
  values: number[];
  target: TargetDistribution;
}) {
  const { xMin, xMax, yMin, yMax } = target.bounds;
  const [lo, hi] = axis === 0 ? [xMin, xMax] : [yMin, yMax];
  const grid = useMemo(
    () => Array.from({ length: 257 }, (_, i) => lo + (i / 256) * (hi - lo)),
    [lo, hi],
  );
  const truth = useMemo(
    () => grid.map((x) => (axis === 0 ? target.marginalPdfX : target.marginalPdfY)(x)),
    [axis, target, grid],
  );
  const { bins, smooth } = useMemo(
    () => ({ bins: histogram(values, lo, hi, 32), smooth: kde(values, grid, hi - lo) }),
    [values, lo, hi, grid],
  );
  const high = Math.max(...truth, ...bins, ...smooth, 1e-12);
  const line = (data: number[]) =>
    data
      .map(
        (v, i) =>
          (i ? 'L' : 'M') +
          ((i / (data.length - 1)) * 1000).toFixed(2) +
          ' ' +
          (60 - (55 * v) / high).toFixed(2),
      )
      .join(' ');
  return (
    <svg
      className={'marginal ' + (axis ? 'marg-y' : 'marg-x')}
      preserveAspectRatio="none"
      viewBox={axis ? '0 0 60 1000' : '0 0 1000 60'}
      role="img"
      aria-label={target.paramLabels[axis] + ' 的样本直方图、核密度与理论边际密度'}
    >
      <g transform={axis ? 'matrix(0 -1 -1 0 60 1000)' : undefined}>
        {bins.map((v, i) => (
          <rect
            key={i}
            x={(i * 1000) / bins.length + 1}
            y={60 - (55 * v) / high}
            width={1000 / bins.length - 1.5}
            height={(55 * v) / high}
            fill="var(--accent-primary)"
            opacity=".22"
          />
        ))}
        <path
          d={line(smooth)}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="1.7"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={line(truth)}
          fill="none"
          stroke="var(--ink-primary)"
          strokeDasharray="4 3"
          strokeWidth="1.25"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}
type Painter = {
  ctx: CanvasRenderingContext2D;
  point: (q: Vec2) => Vec2;
  ink: (s: string) => string;
  w: number;
  h: number;
};
function geometryLayer(
  { ctx, point, ink, w, h }: Painter,
  g: Geometry,
  f: number,
  mapped: boolean,
) {
  function line(path: Vec2[], color: string, width = 1.7, dash: number[] = []) {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.strokeStyle = ink(color);
    ctx.lineWidth = width;
    let open = false;
    for (const q of path) {
      const [x, y] = point(q);
      if (!Number.isFinite(x + y)) {
        open = false;
        continue;
      }
      if (open) {
        ctx.lineTo(x, y);
      } else {
        ctx.moveTo(x, y);
      }
      open = true;
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function trajectory(nodes: Vec2[], color: string, width: number) {
    if (!mapped || nodes.length < 2) {
      return line(nodes, color, width);
    }
    // Geometry is stored in (z, v). line() projects each substep into the displayed funnel.
    const path: Vec2[] = [nodes[0]];
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1];
      const b = nodes[i];
      for (let j = 1; j < 8; j++) {
        const t = j / 8;
        path.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
      path.push(b);
    }
    line(path, color, width);
  }
  function dot(q: Vec2, r: number, c: string, fill = false) {
    const [x, y] = point(q);
    if (!Number.isFinite(x + y) || x < -12 || y < -12 || x > w + 12 || y > h + 12) {
      return;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = ctx.fillStyle = ink(c);
    if (fill) {
      ctx.fill();
    } else {
      ctx.stroke();
    }
  }
  function arrow(a: Vec2, b: Vec2, col: string) {
    line([a, b], col);
    const [x, y] = point(b);
    const [xa, ya] = point(a);
    const ang = Math.atan2(y - ya, x - xa);
    if (!Number.isFinite(x + y + ang)) {
      return;
    }
    ctx.fillStyle = ink(col);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7 * Math.cos(ang - 0.42), y - 7 * Math.sin(ang - 0.42));
    ctx.lineTo(x - 7 * Math.cos(ang + 0.42), y - 7 * Math.sin(ang + 0.42));
    ctx.fill();
  }
  if (g.kind === 'rwmh') {
    for (const k of [1, 2]) {
      const ellipse = Array.from(
        { length: 65 },
        (_, i): Vec2 => [
          g.from[0] + k * g.sigma[0] * Math.cos((i * Math.PI) / 32),
          g.from[1] + k * g.sigma[1] * Math.sin((i * Math.PI) / 32),
        ],
      );
      line(ellipse, '--ink-secondary', 1, [3, 4]);
    }
    line([g.from, g.proposed], '--ink-primary', 1.5, [4, 3]);
    if (g.accepted) {
      dot(g.proposed, 8, '--semantic-ok');
      const [x, y] = point(g.proposed);
      ctx.strokeStyle = ink('--semantic-ok');
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x - 1, y + 3);
      ctx.lineTo(x + 4, y - 3);
      ctx.stroke();
    } else {
      const [x, y] = point(g.proposed);
      ctx.strokeStyle = ink('--semantic-danger');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 4);
      ctx.lineTo(x + 4, y + 4);
      ctx.moveTo(x - 4, y + 4);
      ctx.lineTo(x + 4, y - 4);
      ctx.stroke();
    }
  } else if (g.kind === 'gibbs') {
    const [x, y] = point(g.corner);
    ctx.strokeStyle = ink('--ink-muted');
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
    ctx.setLineDash([]);
    line([g.from, g.corner], '--hmc-trajectory', 2);
    arrow(g.corner, g.to, '--hmc-trajectory');
  } else if (g.kind === 'hmc') {
    const pts = g.points.slice(0, Math.max(1, Math.ceil(f * g.points.length)));
    const start = g.points[0];
    ctx.shadowColor = ink('--hmc-trajectory');
    ctx.shadowBlur = 3;
    trajectory(pts, '--hmc-trajectory', 2);
    ctx.shadowBlur = 0;
    pts.forEach((q) => {
      dot(q, 2, '--hmc-trajectory', true);
    });
    arrow(
      start,
      [start[0] + 0.32 * g.initialMomentum[0], start[1] + 0.32 * g.initialMomentum[1]],
      '--hmc-momentum',
    );
  } else {
    const cutoff = Math.ceil(f * (g.forward.length + g.backward.length));
    for (const [nodes, color] of [
      [g.forward, '--nuts-forward'],
      [g.backward, '--nuts-backward'],
    ] as const) {
      const shown = nodes.filter((n) => n.order <= cutoff);
      trajectory([g.origin, ...shown.map((n) => n.q)], color, 2.2);
      shown.forEach((n) => {
        dot(n.q, 1.9 + 0.38 * n.depth, color, true);
      });
    }
    if (f === 1) {
      if (g.uTurnPair) {
        line(g.uTurnPair, '--nuts-uturn', 2.2, [5, 3]);
        g.uTurnPair.forEach((q) => {
          dot(q, 4.2, '--nuts-uturn');
        });
      }
      dot(g.selected, 7, '--semantic-ok');
    }
  }
}
function summary(c: Config) {
  switch (c.target) {
    case 'correlated_gaussian':
      return 'ρ = ' + c.rho.toFixed(2);
    case 'rosenbrock':
      return 'b = ' + c.curvature.toFixed(2);
    case 'bimodal_mixture':
      return c.modes + ' 峰 · d = ' + c.separation.toFixed(2);
    case 'neals_funnel':
      return 'σᵥ = 2.5';
    case 'bayesian_regression':
      return 'σ = 0.65';
  }
}
interface StageProps {
  runner: Runner;
  version: number;
  theme: Theme;
  warm: boolean;
  trails: boolean;
  playing: boolean;
  speed: Speed;
  toggle: () => void;
  advance: (n: number) => void;
  reset: () => void;
  setSpeed: (s: Speed) => void;
  restart: (q: Vec2) => void;
  change: Change;
}
export function JointStage({
  runner: r,
  version,
  theme,
  warm,
  trails,
  playing,
  speed,
  toggle,
  advance,
  reset,
  setSpeed,
  restart,
  change,
}: StageProps) {
  const c = r.config;
  const shape =
    c.target === 'correlated_gaussian'
      ? c.rho
      : c.target === 'rosenbrock'
        ? c.curvature
        : c.target === 'bimodal_mixture'
          ? [c.modes, c.separation].join('/')
          : c.target === 'neals_funnel'
            ? r.displayTarget.paramLabels[0]
            : JSON.stringify(c.points);
  // Keep the topography and analytic marginals when only sampler settings or seed change.
  const t = useMemo(() => r.displayTarget, [c.target, shape]);
  const b = t.bounds;
  const {
    ref: field,
    size: [w, h],
  } = useSize<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<Vec2 | null>(null);
  const [progress, setProgress] = useState(1);
  useLayoutEffect(() => {
    if (!playing || speed !== 'slow' || !trails) {
      setProgress(1);
      return;
    }
    let frame = 0;
    let start = performance.now();
    setProgress(0);
    const tick = (now: number) => {
      const frac = Math.min(1, (now - start) / 820);
      setProgress(frac);
      if (frac < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [version, playing, speed, trails]);
  const layer = useMemo(() => densityLayer(t, theme), [t, theme]);
  const post = useMemo(
    () => r.chains.flatMap((ch) => ch.records.filter((d) => !d.isWarmup).map((d) => d.displayQ)),
    [r, version],
  );
  const xs = useMemo(() => post.map((q) => q[0]), [post]);
  const ys = useMemo(() => post.map((q) => q[1]), [post]);
  const xt = useMemo(() => ticks(b.xMin, b.xMax), [b]);
  const yt = useMemo(() => ticks(b.yMin, b.yMax), [b]);
  const xp = (x: number) => (x - b.xMin) / (b.xMax - b.xMin);
  const yp = (y: number) => (b.yMax - y) / (b.yMax - b.yMin);
  const last = r.chains[0].records.at(-1);
  const hasDivergences = useMemo(
    () => r.chains.some((ch) => ch.records.some((s) => !s.isWarmup && s.divergent)),
    [r, version],
  );
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el || !w || !h) {
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    const ctx = el.getContext('2d')!;
    const style = getComputedStyle(el);
    const ink = (k: string) => style.getPropertyValue(k).trim();
    ctx.setTransform(el.width / w, 0, 0, el.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(layer.image, 0, 0, w, h);
    layer.levels.forEach((parts, i) => {
      ctx.strokeStyle =
        theme === 'light'
          ? i % 3 === 0
            ? 'rgba(24,34,47,.26)'
            : 'rgba(24,34,47,.14)'
          : i % 3 === 0
            ? 'rgba(237,241,245,.25)'
            : 'rgba(237,241,245,.13)';
      ctx.lineWidth = i % 3 === 0 ? 1 : 0.8;
      ctx.beginPath();
      for (const [a, z] of parts) {
        ctx.moveTo(a[0] * w, a[1] * h);
        ctx.lineTo(z[0] * w, z[1] * h);
      }
      ctx.stroke();
    });
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = ink('--ink-secondary');
    ctx.globalAlpha = 0.16;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    xt.forEach((x) => {
      ctx.moveTo(xp(x) * w, 0);
      ctx.lineTo(xp(x) * w, h);
    });
    yt.forEach((y) => {
      ctx.moveTo(0, yp(y) * h);
      ctx.lineTo(w, yp(y) * h);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    const pixel = (q: Vec2): Vec2 => [xp(q[0]) * w, yp(q[1]) * h];
    const point = (q: Vec2) => pixel(r.display(q));
    const inside = ([x, y]: Vec2) => x >= 0 && x <= w && y >= 0 && y <= h;
    const circle = ([x, y]: Vec2, rad: number, fill: boolean) => {
      if (!inside([x, y])) {
        return;
      }
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, 2 * Math.PI);
      if (fill) {
        ctx.fill();
      } else {
        ctx.stroke();
      }
    };
    r.chains.forEach((ch, i) => {
      ctx.fillStyle = ink('--chain-' + (i + 1));
      ctx.strokeStyle = ink('--ink-muted');
      ctx.lineWidth = 1;
      for (const s of ch.records) {
        if (s.isWarmup && !warm) {
          continue;
        }
        ctx.globalAlpha = s.isWarmup ? 0.28 : 0.52;
        circle(pixel(s.displayQ), s.isWarmup ? 2 : 2.4, !s.isWarmup);
      }
    });
    ctx.globalAlpha = 1;
    if (last && trails) {
      geometryLayer({ ctx, point, ink, w, h }, last.geometry, progress, r.mapped);
    }
    r.chains.forEach((ch, i) => {
      const xy = point(ch.q);
      ctx.strokeStyle = ink('--bg-surface');
      ctx.lineWidth = 2.4;
      ctx.fillStyle = ink('--chain-' + (i + 1));
      circle(xy, 4.5, true);
      circle(xy, 5, false);
    });
    ctx.strokeStyle = ctx.fillStyle = ink('--semantic-danger');
    ctx.lineWidth = 1.8;
    ctx.shadowColor = theme === 'light' ? 'rgba(214,59,47,.22)' : 'rgba(251,90,78,.22)';
    ctx.shadowBlur = 4;
    for (const ch of r.chains) {
      for (const s of ch.records) {
        if (!s.divergent || s.isWarmup) {
          continue;
        }
        const xy = s.divergentPoint ? point(s.divergentPoint) : pixel(s.displayQ);
        const origin =
          s.geometry.kind === 'hmc'
            ? s.geometry.points[0]
            : s.geometry.kind === 'nuts'
              ? s.geometry.origin
              : s.q;
        const marker = inside(xy) ? xy : point(origin);
        circle(marker, 6, false);
        circle(marker, 2.5, true);
      }
    }
    ctx.shadowBlur = 0;
  }, [w, h, r, version, theme, warm, trails, progress, layer, xt, yt, last]);
  const location = (e: React.PointerEvent | React.MouseEvent): Vec2 => {
    const rect = field.current!.getBoundingClientRect();
    return [
      b.xMin + clamp((e.clientX - rect.left) / w, 0, 1) * (b.xMax - b.xMin),
      b.yMax - clamp((e.clientY - rect.top) / h, 0, 1) * (b.yMax - b.yMin),
    ];
  };
  return (
    <main className="stage-column">
      <div className="column-label">
        <h2>联合后验</h2>
        <span>Joint posterior</span>
      </div>
      <section className="stage card">
        <header className="stage-head">
          <div>
            <strong>{t.nameZh}</strong>
            <span className="mono">{summary(c)}</span>
          </div>
          {c.target === 'neals_funnel' && (
            <Segment
              label="参数化"
              value={c.parameterization}
              items={[
                ['cp', 'CP'],
                ['ncp', 'NCP'],
              ]}
              onChange={(parameterization) => change({ parameterization })}
            />
          )}
          <div className="chains">
            {r.chains.map((_, i) => (
              <small key={i}>
                <i style={{ background: 'var(--chain-' + (i + 1) + ')' }} />链 {i + 1}
              </small>
            ))}
          </div>
          <div className="stage-key">
            <span>
              <i /> 样本密度
            </span>
            <span>
              <i /> 理论边际
            </span>
            {hasDivergences && <span className="div-key">◉ 发散</span>}
          </div>
        </header>
        <div className="plot-grid">
          <div className="top-cell">
            <Marginal axis={0} values={xs} target={t} />
          </div>
          <div className="emblem">
            <small>
              {c.target === 'neals_funnel'
                ? c.parameterization.toUpperCase() +
                  ' · ' +
                  (c.viewSpace === 'original' ? '原始' : '采样')
                : '预热后 N'}
            </small>
            <b>{post.length}</b>
            <div className="chains">
              {r.chains.map((_, i) => (
                <i key={i} style={{ background: 'var(--chain-' + (i + 1) + ')' }} />
              ))}
            </div>
          </div>
          <div className="main-cell">
            <svg className="y-axis" aria-label="纵轴">
              <text className="axis-label" x="3" y="13">
                {t.paramLabels[1]}
              </text>
              {yt.map((y) => (
                <text key={y} x="85%" y={yp(y) * h} textAnchor="end" dominantBaseline="central">
                  {y}
                </text>
              ))}
            </svg>
            <div
              className="field"
              ref={field}
              onPointerMove={(e) => setHover(location(e))}
              onPointerLeave={() => setHover(null)}
              onClick={(e) => {
                if (!playing) {
                  restart(r.sampling(location(e)));
                }
              }}
            >
              <canvas ref={canvas} aria-label="联合后验密度、采样点及最新一步路径" />
              {last?.geometry.kind === 'hmc' && trails && (
                <small className="energy-error">ΔH = {last.energyError?.toExponential(2)}</small>
              )}
              {last?.geometry.kind === 'nuts' && trails && (
                <small className="energy-error">
                  树深 {last.treeDepth} · {last.leapfrogSteps} 次蛙跳
                  {last.divergent ? ' · 发散' : last.geometry.uTurnPair ? ' · 掉头' : ''}
                </small>
              )}
              {hover && (
                <>
                  <i className="cross vx" style={{ left: xp(hover[0]) * 100 + '%' }} />
                  <i className="cross hy" style={{ top: yp(hover[1]) * 100 + '%' }} />
                  <output className="coords">
                    {t.paramLabels[0]} = {hover[0].toFixed(2)} · {t.paramLabels[1]} ={' '}
                    {hover[1].toFixed(2)} · log p = {t.logp(hover).toFixed(2)}
                  </output>
                </>
              )}
            </div>
            <svg className="x-axis" aria-label="横轴">
              {xt.map((x) => (
                <text key={x} x={xp(x) * w} y="13" textAnchor="middle">
                  {x}
                </text>
              ))}
              <text className="axis-label" x="100%" y="23" textAnchor="end">
                {t.paramLabels[0]}
              </text>
            </svg>
            <div className="transport">
              <button className="play" onClick={toggle}>
                {playing ? 'Ⅱ 暂停' : '▶ 播放'}
              </button>
              <button onClick={() => advance(1)}>+1 步</button>
              <button onClick={() => advance(200)}>+200</button>
              <button onClick={reset}>↺ 重置</button>
              <Segment
                label="播放速度"
                value={speed}
                items={[
                  ['slow', '慢'],
                  ['medium', '中'],
                  ['fast', '快'],
                ]}
                onChange={setSpeed}
              />
            </div>
          </div>
          <div className="right-cell">
            <Marginal axis={1} values={ys} target={t} />
          </div>
        </div>
        <footer className="stage-status">
          <span title="链 1 的预热进度">
            预热{' '}
            <b>
              {Math.min(r.iteration, c.warmup)}/{c.warmup}
            </b>
          </span>
          <span>
            迭代 <b>{r.iteration}</b>
          </span>
          {c.sampler !== 'gibbs' && (
            <span title="链 1 的当前步长">
              ε <b>{r.chains[0].epsilon.toFixed(3)}</b>
            </span>
          )}
          {(c.sampler === 'nuts' || c.sampler === 'hmc') && (
            <span title="链 1 逆质量矩阵对角线">
              M⁻¹ <b>{r.chains[0].invMass.map((x) => x.toFixed(2)).join(' · ')}</b>
            </span>
          )}
        </footer>
      </section>
      <div className="stage-caption">
        <span>◎</span> 暂停时点击密度图，可从指定位置重新初始化链 1。
      </div>
    </main>
  );
}
