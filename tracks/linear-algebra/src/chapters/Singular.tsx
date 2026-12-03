import { useMemo, useState } from 'react';
import { apply2, det2, mul, reconstruct, rotation, svd, type Vec2 } from '../engine/linalg';
import { connectivity } from '../engine/samples';
import { arrow, circle, clamp, fill, fmt, grid, line, path, plane, text } from '../ui/graphics';
import { Canvas, Formula, type Frame, Modes, Range, Stage, Stat, useTween } from '../ui/stage';

const A = mul(
  mul(rotation(0.9), [
    [1.65, 0],
    [0, 0.62],
  ]),
  rotation(-0.56),
);
const geo = svd(A);
if (det2(geo.V) < 0) {
  for (const r of [...geo.U, ...geo.V]) {
    r[1] *= -1;
  }
}
const thetaV = Math.atan2(geo.V[1][0], geo.V[0][0]);
const thetaU = Math.atan2(geo.U[1][0], geo.U[0][0]);
let sample: ReturnType<typeof connectivity> | undefined;
export function Singular() {
  const [mode, setMode] = useState(0);
  const [k, setK] = useState(3);
  const [t, setT] = useState(0.51);
  const { animate, stop } = useTween();
  sample ??= connectivity();
  const { values, factors } = sample;
  const approx = useMemo(() => reconstruct(factors, k), [k]);
  const energy =
    factors.S.slice(0, k).reduce((s, v) => s + v * v, 0) / factors.S.reduce((s, v) => s + v * v, 0);
  const times = [0, 1, 2].map((j) => clamp(3 * t - j, 0, 1));
  const transform = mul(
    mul(rotation(thetaU * times[2]), [
      [1 + (geo.S[0] - 1) * times[1], 0],
      [0, 1 + (geo.S[1] - 1) * times[1]],
    ]),
    rotation(-thetaV * times[0]),
  );
  function drawGeometry({ ctx, canvasWidth, canvasHeight, palette }: Frame) {
    const plotPlane = plane(
      canvasWidth * 0.5,
      canvasHeight * 0.51,
      Math.min(canvasHeight / 4.8, canvasWidth / 5),
    );
    const toPixel = plotPlane.xy;
    grid(ctx, plotPlane, canvasWidth, canvasHeight, palette);
    circle(ctx, ...toPixel([0, 0]), plotPlane.unit, palette.strong, false, 1.7);
    const ring = path(120, (s) =>
      toPixel(apply2(transform, [Math.cos(2 * Math.PI * s), Math.sin(2 * Math.PI * s)])),
    );
    fill(ctx, ring, palette.teal, 0.12);
    line(ctx, ring, palette.teal, 2);
    for (let j = 0; j < 16; j++) {
      const theta = (j * Math.PI) / 8;
      const x: Vec2 = [Math.cos(theta), Math.sin(theta)];
      circle(
        ctx,
        ...toPixel(apply2(transform, x)),
        j === 0 ? 5 : 2.5,
        j === 0 ? palette.gold : palette.teal,
      );
    }
    arrow(ctx, toPixel([0, 0]), toPixel(apply2(transform, [1, 0])), palette.gold);
    text(
      ctx,
      ['Ⅰ   旋转坐标', 'Ⅱ   沿两轴伸缩', 'Ⅲ   旋转至输出方向'][Math.min(2, Math.floor(t * 3))],
      canvasWidth / 2,
      24,
      palette.soft,
      14,
      'center',
    );
  }
  function drawReconstruction({ ctx, canvasWidth, canvasHeight, palette }: Frame) {
    const gap = canvasWidth < 480 ? 8 : 20;
    const margin = canvasWidth < 480 ? 9 : 22;
    const size = Math.min((canvasWidth - 2 * margin - 2 * gap) / 3, canvasHeight * 0.54);
    const y = 49;
    const start = (canvasWidth - 3 * size - 2 * gap) / 2;
    const residual = values.map((r, i) => r.map((v, j) => v - approx[i][j]));
    const names = ['原始矩阵', `秩 ${k} 重建`, '残差'];
    [values, approx, residual].forEach((matrix, q) => {
      const x = start + q * (size + gap);
      text(ctx, names[q], x + size / 2, y - 20, palette.ink, canvasWidth < 480 ? 12 : 15, 'center');
      ctx.fillStyle = palette.bg;
      ctx.fillRect(x, y, size, size);
      const cell = size / matrix.length;
      matrix.forEach((row, i) => {
        row.forEach((v, j) => {
          ctx.fillStyle = v >= 0 ? palette.teal : palette.gold;
          ctx.globalAlpha = clamp(Math.abs(v), 0, 1);
          ctx.fillRect(x + cell * j, y + cell * i, cell + 0.32, cell + 0.32);
        });
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = palette.strong;
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x, y, size, size);
    });
    const top = y + size + 29;
    const bottom = canvasHeight - 28;
    const barWidth = (canvasWidth - 2 * margin) / 28;
    text(ctx, '奇异值谱  σᵢ', margin, top, palette.soft, 12);
    line(
      ctx,
      [
        [margin, bottom],
        [canvasWidth - margin, bottom],
      ],
      palette.strong,
    );
    factors.S.forEach((v, i) => {
      const bar = ((bottom - top - 12) * v) / factors.S[0];
      ctx.fillStyle = i < k ? palette.violet : palette.strong;
      ctx.fillRect(margin + i * barWidth + 1, bottom - bar, Math.max(1, barWidth - 2), bar);
    });
    for (const i of [1, 3, 8, 16, 28]) {
      text(ctx, String(i), margin + (i - 0.5) * barWidth, bottom + 12, palette.soft, 10, 'center');
    }
  }
  function rank(target: number) {
    setMode(1);
    animate((v) => setK(Math.round(k + (target - k) * v)));
  }
  return (
    <>
      <Stage
        title={mode === 0 ? '一个变换，分成三幕' : '连接矩阵可以保留几层结构？'}
        caption={
          mode === 0
            ? '圆周上的金点标记输入方向。拖过三幕，追踪它如何随整组坐标先旋转、再伸缩、再旋转。'
            : '三个热图共用同一色标，蓝绿色为正，琥珀色为负，颜色深浅表示绝对值。底部紫柱是已保留的奇异值。'
        }
        canvas={
          <Canvas
            draw={mode === 0 ? drawGeometry : drawReconstruction}
            label={mode === 0 ? '奇异值分解的三步几何变换' : '原始、低秩、残差三个热图与奇异值谱'}
          />
        }
        telemetry={
          mode === 0 ? (
            <>
              <Stat label="伸缩倍数 σ₁" value={fmt(geo.S[0])} />
              <Stat label="σ₂" value={fmt(geo.S[1])} />
            </>
          ) : (
            <>
              <Stat label="保留秩" value={`${k} / 28`} />
              <Stat label="保留能量" value={`${fmt(100 * energy, 1)}%`} />
              <Stat
                label="残差能量"
                value={`${fmt(100 * (1 - energy), 1)}%`}
                color="var(--accent-amber)"
              />
            </>
          )
        }
        controls={
          <>
            <Modes
              label="奇异值分解视图"
              names={['直觉几何', '低秩降噪实战']}
              value={mode}
              onChange={(n) => {
                stop();
                setMode(n);
              }}
            />
            {mode === 0 ? (
              <Range
                label="三幕进度 t"
                min={0}
                max={1}
                step={0.005}
                digits={2}
                value={t}
                onChange={setT}
              />
            ) : (
              <Range
                label="保留秩 k"
                min={1}
                max={16}
                value={k}
                onChange={(n) => {
                  stop();
                  setK(n);
                }}
              />
            )}
          </>
        }
        steps={[
          ['① k = 1 只看主轮廓', () => rank(1)],
          ['② k = 3 还原三大脑模块（>90% 能量）', () => rank(3)],
          ['③ k = 16 噪声开始回流', () => rank(16)],
        ]}
      />
      <Formula
        tex={String.raw`\begin{gathered} A=U\htmlClass{violet}{\Sigma}V^\top\\ \htmlClass{teal}{A_k}=\sum_{i=1}^{k}\htmlClass{violet}{\sigma_i}u_iv_i^\top,\qquad \htmlClass{gold}{R_k}=A-A_k\end{gathered}`}
        symbols={[
          ['teal', '秩 k 重建／变形后的圆'],
          ['violet', '奇异值谱 σᵢ'],
          ['gold', '残差中的负值／标记方向'],
        ]}
        note="保留能量是前 k 个奇异值的平方和占全部平方和的比例。对按列中心化的数据，它也等于解释方差比例。此处展示合成连接矩阵的原始能量；低秩近似本身无法保证去掉的都是真实噪声。"
      />
    </>
  );
}
