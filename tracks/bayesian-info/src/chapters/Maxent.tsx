import { useMemo, useState } from 'react';
import { type Constraint, maxent, xGrid } from '../engine/maxent';
import { dot } from '../engine/numeric';
import { line, text } from '../ui/graphics';
import { type Box, plot, split } from '../ui/plot';
import { Canvas, Formula, type Frame, Modes, Range, Stage, Stat } from '../ui/stage';

const modes: Constraint[] = ['range', 'mean', 'mean_var'];
export function Maxent() {
  const [mode, setMode] = useState(2);
  const [mu, setMu] = useState(4.4);
  const [alpha, setAlpha] = useState(0.42);
  const model = useMemo(() => maxent(modes[mode], mu, 1.44, alpha), [mode, mu, alpha]);
  const mean = dot(xGrid, model.optimum);
  const sd = Math.sqrt(
    dot(
      model.optimum,
      xGrid.map((x) => (x - mean) ** 2),
    ),
  );
  function preset(nextMode: number, nextMean: number, nextPreference: number) {
    setMode(nextMode);
    setMu(nextMean);
    setAlpha(nextPreference);
  }
  function drawProbabilityMass(frame: Frame, left: Box) {
    const { p: palette } = frame;

    const peak = Math.max(...model.optimum, ...model.perturbed) * 1.16;
    const chart = plot(frame, left, 0, 10, 0, peak, '概率质量', '刻度 x');
    if (mode) {
      chart.trace(
        [
          [mean, 0],
          [mean, peak * 0.98],
        ],
        palette.green,
        1.4,
        [4, 3],
      );
      if (mode === 2) {
        for (const x of [mean - sd, mean + sd]) {
          chart.trace(
            [
              [x, 0],
              [x, peak * 0.88],
            ],
            palette.green,
            0.8,
            [1, 4],
          );
        }
      }
    }
    chart.trace(
      xGrid.map((x, i) => [x, model.optimum[i]]),
      palette.gold,
      3,
    );
    chart.trace(
      xGrid.map((x, i) => [x, model.perturbed[i]]),
      palette.teal,
      2,
      [4, 3],
    );
    xGrid.forEach((x, i) => {
      if (i % 8 === 0) {
        chart.point(x, model.perturbed[i], palette.green, 1.9);
      }
    });
  }
  function drawEntropy(frame: Frame, right: Box) {
    const { c: ctx, p: palette } = frame;
    text(ctx, '熵 · nat', right.x + 14, right.y + 15, palette.ink, 13);
    const barLeft = right.x + 16;
    const barWidth = right.w - 34;
    const firstBarY = right.y + right.h * 0.31;
    [
      [model.hStar, palette.gold, '最大熵'],
      [model.h, palette.teal, '扰动后'],
    ].forEach((row, i) => {
      const [v, color, name] = row as [number, string, string];
      const y = firstBarY + i * Math.min(61, right.h * 0.28);
      text(ctx, name, barLeft, y - 13, palette.soft, 11);
      text(ctx, v.toFixed(3), barLeft + barWidth, y - 13, color, 12, 'right');
      line(
        ctx,
        [
          [barLeft, y],
          [barLeft + barWidth, y],
        ],
        palette.grid,
        6,
      );
      line(
        ctx,
        [
          [barLeft, y],
          [barLeft + (barWidth * v) / Math.log(121), y],
        ],
        color,
        6,
      );
    });
    text(
      ctx,
      `差值  ${model.divergence.toFixed(3)} nat`,
      barLeft,
      right.y + right.h - 16,
      palette.ink,
      12,
    );
  }

  return (
    <>
      <Stage
        title="同一组约束，可以容纳多少种分布？"
        caption="每个刻度代表一个可能结果。琥珀线给出最大熵解，青色虚线加入额外偏好，绿点标出离散概率。绿色竖线指示当前约束的均值，细虚线指示均值两侧一个标准差。"
        canvas={
          <Canvas
            label="最大熵与可行扰动的概率质量、熵及 KL 差"
            draw={(frame) => {
              const [left, right] = split(frame, 0.69);
              drawProbabilityMass(frame, left);
              drawEntropy(frame, right);
            }}
          />
        }
        telemetry={
          <>
            <Stat label="最大熵" value={model.hStar.toFixed(4)} color="var(--accent-amber)" />
            <Stat label="扰动熵" value={model.h.toFixed(4)} />
            <Stat label="KL 散度" value={model.divergence.toFixed(4)} />
          </>
        }
        controls={
          <>
            <Modes
              label="已知约束"
              names={['仅知范围', '固定均值 μ', '均值与方差']}
              value={mode}
              onChange={setMode}
            />
            <Range
              label="额外偏好 α"
              min={0}
              max={1}
              step={0.01}
              digits={2}
              value={alpha}
              onChange={setAlpha}
            />
            <fieldset disabled={!mode} className="range-field">
              <Range
                label="约束均值 μ"
                min={2.2}
                max={6.8}
                step={0.1}
                digits={1}
                value={mu}
                onChange={setMu}
              />
            </fieldset>
          </>
        }
        steps={[
          ['① 仅知范围：均匀分配', () => preset(0, 5, 0)],
          ['② 固定均值：指数倾斜', () => preset(1, 3.1, 0)],
          ['③ 加入额外偏好：熵降等于 KL', () => preset(2, 4.4, 1)],
        ]}
      />
      <Formula
        tex={String.raw`\begin{aligned}H(p)&=-\sum_i\htmlClass{green}{p_i}\ln\htmlClass{green}{p_i}\\ H(\htmlClass{gold}{p^*})-H(\htmlClass{teal}{p})&=D_{\rm KL}(\htmlClass{teal}{p}\,\|\,\htmlClass{gold}{p^*})\end{aligned}`}
        symbols={[
          ['green', 'pᵢ · 各刻度的概率'],
          ['gold', 'p* · 最大熵分布'],
          ['teal', 'p · 可行扰动'],
        ]}
        note="这里的熵针对有限网格，单位为 nat。两条曲线必须满足同一组约束，熵差才等于这个方向的 KL 散度。只知范围时各格等概率。固定均值后，对数概率随刻度线性变化，所以分布呈指数形。在本例中再固定方差，对数概率成为开口向下的二次函数，得到截断的高斯形状。"
      />
    </>
  );
}
