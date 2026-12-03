import { useState } from 'react';
import { bestTau, pooling } from '../engine/hierarchical';
import { series } from '../engine/numeric';
import { arrow, line, text } from '../ui/graphics';
import { type Box, plot, split } from '../ui/plot';
import { Canvas, Formula, type Frame, Modes, Range, Stage, Stat, useTween } from '../ui/stage';

const low = 0.05;
const high = 25;
const toLog = (v: number) => Math.log10(v);
const trace = series(121, (i) => {
  const tau = low * (high / low) ** (i / 120);
  return { x: toLog(tau), mse: pooling(tau).mse };
});
const none = pooling(Infinity).mse;
const all = pooling(0).mse;
function poolingMode(tau: number) {
  if (tau < 0.051) {
    return 0;
  }
  return tau > 24.99 ? 2 : 1;
}

export function Hierarchy() {
  const [tau, setTau] = useState(bestTau);
  const [truth, setTruth] = useState(true);
  const tween = useTween();
  const model = pooling(tau);
  function move(t: number) {
    tween.animate((v) => setTau(tau * (t / tau) ** v));
  }
  function select(i: number) {
    move([low, bestTau, high][i]);
  }
  function drawGroupEstimates(frame: Frame, left: Box) {
    const { c: ctx, p: palette } = frame;

    text(ctx, '个体效应 · 按试验数排列', left.x + 14, left.y + 15, palette.ink, 13);
    const leftEdge = left.x + 61;
    const rightEdge = left.x + left.w - 15;
    const topEdge = left.y + 35;
    const bottomEdge = left.y + left.h - 29;
    const toCanvasX = (v: number) => leftEdge + ((rightEdge - leftEdge) * (v + 7)) / 21;
    line(
      ctx,
      [
        [toCanvasX(model.mu), topEdge - 6],
        [toCanvasX(model.mu), bottomEdge + 3],
      ],
      palette.gold,
      1.4,
      [4, 3],
    );
    model.rows.forEach((s, i) => {
      const y = topEdge + ((bottomEdge - topEdge) * i) / 7;
      text(ctx, `n = ${s.n}`, leftEdge - 8, y, palette.soft, 10, 'right');
      line(
        ctx,
        [
          [leftEdge, y],
          [rightEdge, y],
        ],
        palette.grid,
        0.7,
      );
      line(
        ctx,
        [
          [toCanvasX(s.y - s.se), y - 3],
          [toCanvasX(s.y + s.se), y - 3],
        ],
        palette.red,
        1.6,
      );
      const observed = toCanvasX(s.y);
      const pooled = toCanvasX(s.estimate);
      if (Math.abs(observed - pooled) > 9) {
        arrow(ctx, [observed, y - 2], [pooled, y + 2], palette.teal, 1);
      }
      line(
        ctx,
        [
          [toCanvasX(s.estimate - s.sd), y + 3],
          [toCanvasX(s.estimate + s.sd), y + 3],
        ],
        palette.teal,
        2,
      );
      ctx.strokeStyle = palette.red;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(observed, y - 3, 3, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = palette.teal;
      ctx.beginPath();
      ctx.arc(pooled, y + 3, 3, 0, 2 * Math.PI);
      ctx.fill();
      if (truth) {
        line(
          ctx,
          [
            [toCanvasX(s.truth), y - 6],
            [toCanvasX(s.truth), y + 6],
          ],
          palette.green,
          2,
        );
      }
    });
    for (const x of [-5, 0, 5, 10]) {
      text(ctx, String(x), toCanvasX(x), bottomEdge + 16, palette.soft, 10, 'center');
    }
  }
  function drawPoolingError(frame: Frame, right: Box) {
    const { c: ctx, p: palette } = frame;
    const errorBounds: Box = { ...right, h: right.h - 21 };
    const chart = plot(
      frame,
      errorBounds,
      toLog(low),
      toLog(high),
      0,
      Math.max(none, all) * 1.13,
      '估计与真值的均方误差',
      'log₁₀ τ',
    );
    chart.trace(
      trace.map((v) => [v.x, v.mse]),
      palette.teal,
      2.5,
    );
    chart.trace(
      [
        [toLog(bestTau), 0],
        [toLog(bestTau), pooling(bestTau).mse],
      ],
      palette.gold,
      1.5,
      [3, 2],
    );
    chart.point(toLog(tau), model.mse, palette.teal, 4);
    text(
      ctx,
      `经验贝叶斯 τ̂ = ${bestTau.toFixed(2)}`,
      right.x + 14,
      right.y + right.h - 12,
      palette.soft,
      11,
    );
  }

  return (
    <>
      <Stage
        title="八名被试，各自向群体均值靠近多少？"
        caption="红色空心点和横线是样本均值及一个标准误。青色实点和横线是收缩后的估计及一个条件后验标准差。琥珀竖线是群体均值，绿色短线是模拟真值。MSE 对八人的平方误差取平均。"
        canvas={
          <Canvas
            label="八名被试的收缩箭头、误差线、真实效应与均方误差曲线"
            draw={(frame) => {
              const [left, right] = split(frame, 0.68);
              drawGroupEstimates(frame, left);
              drawPoolingError(frame, right);
            }}
          />
        }
        telemetry={
          <>
            <Stat label="群体均值" value={model.mu.toFixed(2)} color="var(--accent-amber)" />
            <Stat label="当前 MSE" value={model.mse.toFixed(2)} />
            <Stat label="完全 / 不池化 MSE" value={`${all.toFixed(2)} / ${none.toFixed(2)}`} />
            <Stat label="对数边际似然" value={model.logLikelihood.toFixed(2)} />
          </>
        }
        controls={
          <>
            <Range
              label="群体异质性 τ"
              min={low}
              max={high}
              step={0.05}
              digits={2}
              value={tau}
              onChange={(v) => {
                tween.stop();
                setTau(v);
              }}
            />
            <Modes
              label="池化程度"
              names={['完全池化近似', '层级部分池化', '不池化近似']}
              value={poolingMode(tau)}
              onChange={select}
            />
            <label className="check">
              <input type="checkbox" checked={truth} onChange={(e) => setTruth(e.target.checked)} />
              显示真实潜值
            </label>
          </>
        }
        steps={[
          [
            '① 不池化：观察 n=4 的估计',
            () => {
              setTruth(true);
              select(2);
            },
          ],
          ['② 完全池化：个体差异消失', () => select(0)],
          [
            '③ 部分池化：按精度借力',
            () => {
              setTruth(true);
              select(1);
            },
          ],
        ]}
      />
      <Formula
        tex={String.raw`\begin{aligned}\hat\theta_j&=\htmlClass{teal}{w_j}y_j+(1-\htmlClass{teal}{w_j})\htmlClass{gold}{\hat\mu}\\ \htmlClass{teal}{w_j}&=\frac{\tau^2}{\tau^2+\htmlClass{red}{\sigma_j^2}}\end{aligned}`}
        symbols={[
          ['teal', 'wⱼ · 个体数据权重'],
          ['gold', 'μ̂ · 群体均值'],
          ['red', 'σⱼ · 测量标准误'],
        ]}
        note="群体均值用 1/(τ²+σⱼ²) 作权重。此处用边际似然估计 τ，并将群体均值和 τ 代入，因此误差线以这些估计为条件。经验贝叶斯选 τ 时只看观测；本组模拟保留了真值，才能另行核算 MSE。"
      />
    </>
  );
}
