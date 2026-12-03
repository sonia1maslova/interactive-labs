import { useMemo, useState } from 'react';
import { apply2, dot, norm, symmetricEigen, type Vec2 } from '../engine/linalg';
import { design, lasso, ridge } from '../engine/regularization';
import { circle, clip, fill, fmt, handle, line, path, plane, text } from '../ui/graphics';
import { Canvas, Formula, type Frame, Modes, Range, Stage, Stat, useTween } from '../ui/stage';
export function Regularization() {
  const [mode, setMode] = useState(0);
  const [lambda, setLambda] = useState(0.42);
  const [rho, setRho] = useState(0.24);
  const { animate, stop } = useTween();
  const regressionDesign = useMemo(() => design(rho), [rho]);
  const { values, vectors } = useMemo(() => symmetricEigen(regressionDesign.G), [regressionDesign]);
  const ols = ridge(regressionDesign, 0);
  const ridgeCoefficients = ridge(regressionDesign, lambda);
  const lassoCoefficients = lasso(regressionDesign, lambda);
  function draw({ ctx, canvasWidth, canvasHeight, palette }: Frame) {
    const models = mode === 0 ? [1, 2] : [mode];
    const panel = canvasWidth / models.length;
    models.forEach((model, i) => {
      const left = panel * i;
      const mid = left + panel / 2;
      const ridgeMode = model === 1;
      const color = ridgeMode ? palette.teal : palette.gold;
      const beta = ridgeMode ? ridgeCoefficients : lassoCoefficients;
      const radius = ridgeMode
        ? norm(ridgeCoefficients)
        : Math.abs(lassoCoefficients[0]) + Math.abs(lassoCoefficients[1]);
      const plotPlane = plane(
        mid - 0.05 * panel,
        canvasHeight * 0.55,
        Math.min((panel - 18) / 3.45, (canvasHeight - 66) / 3),
      );
      const toPixel = plotPlane.xy;
      const origin = toPixel([0, 0]);
      const dif: Vec2 = [beta[0] - ols[0], beta[1] - ols[1]];
      const energy = dot(dif, apply2(regressionDesign.G, dif));
      const contour = (level: number) =>
        path(140, (t) => {
          const theta = 2 * Math.PI * t;
          const local: Vec2 = [
            Math.sqrt(level / values[0]) * Math.cos(theta),
            Math.sqrt(level / values[1]) * Math.sin(theta),
          ];
          const v = apply2(vectors, local);
          return toPixel([ols[0] + v[0], ols[1] + v[1]]);
        });
      clip(ctx, left + 2, 48, panel - 4, canvasHeight - 65, () => {
        for (let k = -4; k <= 4; k++) {
          line(ctx, [toPixel([k, -6]), toPixel([k, 6])], palette.grid, 0.7);
          line(ctx, [toPixel([-6, k]), toPixel([6, k])], palette.grid, 0.7);
        }
        line(ctx, [toPixel([-6, 0]), toPixel([6, 0])], palette.strong, 1.3);
        line(ctx, [toPixel([0, -6]), toPixel([0, 6])], palette.strong, 1.3);
        for (const e of [0.035, 0.12, 0.33, 0.72, 1.22, 2.25]) {
          line(ctx, contour(e), palette.strong, 1);
        }
        const budget = ridgeMode
          ? path(110, (t) =>
              toPixel([radius * Math.cos(2 * Math.PI * t), radius * Math.sin(2 * Math.PI * t)]),
            )
          : [
              [radius, 0],
              [0, radius],
              [-radius, 0],
              [0, -radius],
              [radius, 0],
            ].map((v) => toPixel(v as Vec2));
        fill(ctx, budget, color, 0.12);
        line(ctx, budget, color, 2);
        if (energy > 1e-8) {
          line(ctx, contour(energy), palette.violet, 1.8);
        }
        circle(ctx, ...toPixel(ols), 3.2, palette.ink);
        text(ctx, 'OLS', toPixel(ols)[0] - 2, toPixel(ols)[1] - 12, palette.ink, 11, 'center');
        handle(ctx, toPixel(beta), color, palette.bg);
        text(ctx, 'β₁', left + panel - 12, origin[1] + 14, palette.soft, 14, 'right', true);
        text(ctx, 'β₂', origin[0] + 8, 58, palette.soft, 14, 'left', true);
      });
      text(
        ctx,
        ridgeMode ? 'Ridge · L₂' : 'Lasso · L₁',
        mid,
        25,
        color,
        canvasWidth < 470 ? 15 : 18,
        'center',
        true,
      );
      text(ctx, `预算半径  ${fmt(radius, 3)}`, mid, canvasHeight - 13, palette.soft, 12, 'center');
      if (i > 0) {
        line(
          ctx,
          [
            [left, 12],
            [left, canvasHeight - 12],
          ],
          palette.grid,
        );
      }
    });
  }
  function guide(lam: number, cor: number) {
    setMode(0);
    animate((t) => {
      setLambda(lambda + (lam - lambda) * t);
      setRho(rho + (cor - rho) * t);
    });
  }
  return (
    <>
      <Stage
        title="误差等高线第一次碰到预算边界"
        caption="黑点是普通最小二乘解（OLS）。同一条细椭圆上的拟合误差相等。紫色等高线经过当前解，圆或菱形的大小由解的范数算出。"
        canvas={<Canvas draw={draw} label="相切的误差等高线、Ridge 圆和 Lasso 菱形" />}
        telemetry={
          <>
            {mode !== 2 && (
              <Stat
                label="Ridge β"
                value={`(${fmt(ridgeCoefficients[0], 3)}, ${fmt(ridgeCoefficients[1], 3)})`}
              />
            )}
            {mode !== 1 && (
              <Stat
                label="Lasso β"
                value={`(${fmt(lassoCoefficients[0], 3)}, ${fmt(lassoCoefficients[1], 3)})`}
                color="var(--accent-amber)"
              />
            )}
            {mode !== 1 && lassoCoefficients[1] === 0 && (
              <Stat label="β₂ =" value="0.000 (稀疏筛选)" color="var(--semantic-ok)" />
            )}
          </>
        }
        controls={
          <>
            <Modes
              label="正则化方法"
              names={['并排对比', 'Ridge L₂', 'Lasso L₁']}
              value={mode}
              onChange={setMode}
            />
            <Range
              label="惩罚强度 λ"
              min={0}
              max={0.9}
              step={0.01}
              digits={2}
              value={lambda}
              onChange={(v) => {
                stop();
                setLambda(v);
              }}
            />
            <Range
              label="预测变量相关性 ρ"
              min={0}
              max={0.9}
              step={0.01}
              digits={2}
              value={rho}
              onChange={(v) => {
                stop();
                setRho(v);
              }}
            />
          </>
        }
        steps={[
          ['① 零惩罚 = OLS 无约束', () => guide(0, 0.2)],
          ['② 中等惩罚：Lasso 撞角置零，Ridge 仍非零', () => guide(0.55, 0.2)],
          ['③ 拉高共线性看椭圆变扁', () => guide(0.55, 0.9)],
        ]}
      />
      <Formula
        tex={String.raw`\begin{gathered}\hat\beta=\arg\min_\beta\left\{ \frac{\|y-X\beta\|_2^2}{2n}+P_\lambda(\beta)\right\}\\ P_\lambda=\htmlClass{teal}{\tfrac{\lambda}{2}\|\beta\|_2^2}\quad\text{或}\quad\htmlClass{gold}{\lambda\|\beta\|_1}\end{gathered}`}
        symbols={[
          ['teal', 'Ridge · 圆形预算'],
          ['gold', 'Lasso · 菱形预算'],
          ['violet', '与预算相切的误差等高线'],
        ]}
        note="这里固定 80 个样本，将两列预测变量标准化。图上两种方法共用惩罚强度 λ，各自的预算半径可以不同。在现实模型中，系数归零也可能随样本和变量尺度改变。"
      />
    </>
  );
}
