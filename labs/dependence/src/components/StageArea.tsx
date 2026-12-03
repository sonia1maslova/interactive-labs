import { useLayoutEffect, useRef } from 'react';
import type { lmmSample } from '../engine/lmm';
import { type PresetId, presets } from '../engine/presets';
import type { spatialSample } from '../engine/spatial';
import type { temporalSample } from '../engine/temporal';
import type { LmmParams, SpatialParams, TemporalParams } from '../engine/types';
import { palettes } from '../render/colormaps';
import { lmmCanvas } from '../render/lmmCanvas';
import { signedEstimate } from '../render/plot';
import { spatialCanvas } from '../render/spatialCanvas';
import { temporalCanvas } from '../render/temporalCanvas';
import { MathFormula } from './MathFormula';
export type Sample =
  | { kind: 'lmm'; p: LmmParams; s: ReturnType<typeof lmmSample> }
  | { kind: 'spatial'; p: SpatialParams; s: ReturnType<typeof spatialSample> }
  | { kind: 'temporal'; p: TemporalParams; s: ReturnType<typeof temporalSample> };
interface Props {
  data: Sample;
  preset: PresetId;
  dark: boolean;
  compare: boolean;
  view: boolean;
  play: boolean;
  togglePlay: () => void;
  toggleCompare: () => void;
  toggleView: () => void;
  resample: () => void;
}
const titles = {
  lmm: '同组的点，共享多少信息？',
  spatial: '相似的脑图，真的相关吗？',
  temporal: '相似的慢波，真的同步吗？',
};
export function StageArea({
  data,
  preset,
  dark,
  compare,
  view,
  play,
  togglePlay,
  toggleCompare,
  toggleView,
  resample,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const angle = useRef([0.4, 0.22]);
  const time = useRef(0);
  const repaint = useRef<() => void>(() => {});
  const { kind } = data;
  useLayoutEffect(() => {
    time.current = 0;
    angle.current = [0.4, 0.22];
  }, [data]);
  useLayoutEffect(() => {
    const el = canvas.current!;
    const parent = el.parentElement!;
    const c = el.getContext('2d')!;
    const p = palettes[dark ? 'dark' : 'light'];
    let id = 0;
    let last = 0;
    const draw = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      if (w === 0 || h === 0) {
        return;
      }
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = p.bg;
      c.fillRect(0, 0, w, h);
      const drawable = h - 58;
      if (data.kind === 'lmm') {
        lmmCanvas(c, w, drawable, p, data.s, compare, time.current);
      } else if (data.kind === 'spatial') {
        spatialCanvas(
          c,
          w,
          drawable,
          p,
          data.s,
          data.p,
          view,
          time.current,
          angle.current[0],
          angle.current[1],
        );
      } else {
        temporalCanvas(c, w, drawable, p, data.s, data.p, compare, view, time.current, play);
      }
    };
    const tick = (now: number) => {
      if (last) {
        time.current += Math.min(100, now - last) / 1100;
      }
      last = now;
      draw();
      id = requestAnimationFrame(tick);
    };
    repaint.current = draw;
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(parent);
    if (play) {
      id = requestAnimationFrame(tick);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(id);
    };
  }, [data, compare, dark, play, view]);
  const tex =
    kind === 'lmm'
      ? String.raw`y_{gi}=\beta_0+\beta_1 x_{gi}+u_{0g}+\varepsilon_{gi}`
      : kind === 'spatial'
        ? String.raw`\Sigma_{ij}=e^{-d_{ij}^2/(2\ell^2)}`
        : String.raw`x_t=\phi_x x_{t-1}+\eta_t`;
  const equation =
    data.kind === 'lmm' && data.p.modelMode === 'ris'
      ? String.raw`y_{gi}=\beta_0+u_{0g}+(\beta_1+u_{1g})x_{gi}+\varepsilon_{gi}`
      : tex;
  const badge =
    kind === 'lmm' ? 'OLS / REML' : kind === 'spatial' ? '置换 / 空间零模型' : 'Pearson / 时间校正';
  const subtitle =
    data.kind === 'lmm'
      ? preset === 'simpson'
        ? '同一批观测，组内与组间的回归方向可以相反。'
        : '每种颜色代表一组。沿组内拟合线，比较单组趋势与总体斜率。'
      : data.kind === 'spatial'
        ? '拖动球面查看分区。比较打乱位置与保留空间结构的零分布。'
        : '对齐观察两条序列，再比较滞后结构与校正后的相关。';
  const compareLabel =
    kind === 'lmm'
      ? compare
        ? '聚焦混合模型'
        : '查看天真假设'
      : kind === 'spatial'
        ? view
          ? '查看球面'
          : '查看变异图'
        : compare
          ? '查看原始序列'
          : '查看预白化残差';
  const method =
    data.kind === 'spatial'
      ? data.p.method === 'spin'
        ? 'Spin'
        : data.p.method === 'msr'
          ? 'MSR'
          : '置换'
      : data.kind === 'temporal'
        ? data.p.method === 'phase'
          ? '相位'
          : data.p.method === 'circular'
            ? '移位'
            : '预白化'
        : '分组';
  return (
    <main className="stage">
      <div className="stage-card">
        <div className="stage-bar">
          <span>{kind === 'lmm' ? '嵌套观测' : kind === 'spatial' ? '空间脑图' : '时间序列'}</span>
          <MathFormula tex={equation} />
          <small>{badge}</small>
        </div>
        <div className="stage-heading">
          <div className="stage-context">
            <i />
            {presets[preset].title}
          </div>
          <h2>{preset === 'simpson' ? '合在一起，斜率为何反向？' : titles[kind]}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="stage-legend">
          {data.kind === 'lmm' ? (
            <>
              <span>
                <i className="line-key" />
                混合模型 β̂ = {signedEstimate(data.s.fit.b1)}
              </span>
              {compare && (
                <span>
                  <i className="line-key dashed" />
                  合并 OLS β̂ = {signedEstimate(data.s.naive.b1)}
                </span>
              )}
              <span>
                <i className="dots-key" />
                组内观测
              </span>
              <b>
                {data.s.groups.length} 组 · {data.s.n} 个点
              </b>
            </>
          ) : data.kind === 'spatial' ? (
            <>
              <span>
                <i className="key accent" />
                负场值
              </span>
              <span>
                <i className="key danger" />
                正场值
              </span>
              <b>Fibonacci 球面 · 160 分区</b>
            </>
          ) : (
            <>
              <span>
                <i className="line-key" />
                序列 x
              </span>
              <span>
                <i className="line-key indigo" />
                序列 y
              </span>
              <button onClick={toggleView}>{view ? '切换诊断图' : '切换频谱 / ACF'}</button>
              <b>T = {data.p.length}</b>
            </>
          )}
        </div>
        <div className={'canvas-shell ' + kind}>
          <canvas
            ref={canvas}
            aria-label={titles[kind]}
            tabIndex={kind === 'spatial' ? 0 : undefined}
            onPointerDown={(e) => {
              if (kind === 'spatial') {
                drag.current = { x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
              }
            }}
            onPointerMove={(e) => {
              if (drag.current && kind === 'spatial') {
                angle.current[0] += (e.clientX - drag.current.x) * 0.012;
                angle.current[1] = Math.max(
                  -1.4,
                  Math.min(1.4, angle.current[1] + (e.clientY - drag.current.y) * 0.012),
                );
                drag.current = { x: e.clientX, y: e.clientY };
                repaint.current();
              }
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onKeyDown={(e) => {
              if (kind === 'spatial' && e.key.startsWith('Arrow')) {
                e.preventDefault();
                angle.current[e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 0 : 1] +=
                  e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -0.12 : 0.12;
                repaint.current();
              }
            }}
          />
          <div className="transport">
            <button className="play" onClick={togglePlay} aria-pressed={play}>
              {play ? 'Ⅱ 暂停' : '▶ 演示' + method}
            </button>
            <button onClick={resample}>↻ 换样本</button>
            <button
              onClick={kind === 'spatial' ? toggleView : toggleCompare}
              aria-pressed={kind === 'spatial' ? view : compare}
            >
              {compareLabel}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
