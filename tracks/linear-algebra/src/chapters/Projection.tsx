import { useRef, useState } from 'react';
import { lineProjection, type Vec2 } from '../engine/linalg';
import { arrow, clamp, clip, fmt, grid, handle, line, path, plane, text } from '../ui/graphics';
import { Canvas, type Drag, Formula, type Frame, Range, Stage, Stat, useTween } from '../ui/stage';

const a: Vec2 = [1, 0.4];
const onLine = (t: number): Vec2 => [t, t * 0.4];
const layout = (canvasWidth: number, canvasHeight: number) =>
  plane(
    canvasWidth * 0.245,
    canvasHeight * 0.62,
    Math.min((canvasWidth * 0.65) / 5, canvasHeight / 4.7),
  );
export function Projection() {
  const [y, setY] = useState<Vec2>([1.25, 1.86]);
  const [offset, setOffset] = useState(-0.72);
  const grip = useRef('');
  const { animate, stop } = useTween();
  const foot = lineProjection(y, a, 0).foot;
  const t = foot + offset;
  const { candidate, error } = lineProjection(y, a, t);
  function draw({ ctx, canvasWidth, canvasHeight, palette }: Frame) {
    const cut = canvasWidth * 0.65;
    const plotPlane = layout(canvasWidth, canvasHeight);
    const toPixel = plotPlane.xy;
    const origin = toPixel([0, 0]);
    const targetPixel = toPixel(y);
    const candidatePixel = toPixel(candidate);
    const footPixel = toPixel(onLine(foot));
    clip(ctx, 0, 0, cut, canvasHeight, () => {
      grid(ctx, plotPlane, cut, canvasHeight, palette);
      line(ctx, [toPixel(onLine(-8)), toPixel(onLine(8))], palette.teal, 2);
      line(ctx, [targetPixel, footPixel], palette.muted, 1, [3, 4]);
      arrow(ctx, origin, targetPixel, palette.teal);
      arrow(ctx, candidatePixel, targetPixel, palette.gold);
      handle(ctx, targetPixel, palette.teal, palette.bg);
      handle(ctx, candidatePixel, palette.gold, palette.bg);
      text(ctx, 'y', targetPixel[0] + 9, targetPixel[1] - 12, palette.teal, 19, 'left', true);
      text(
        ctx,
        't a₁',
        candidatePixel[0] + 6,
        candidatePixel[1] + 18,
        palette.gold,
        15,
        'left',
        true,
      );
      text(
        ctx,
        'Col(A)',
        8,
        toPixel(onLine(plotPlane.value(8, 0)[0]))[1] - 14,
        palette.teal,
        14,
        'left',
        true,
      );
      if (Math.abs(offset) < 0.012) {
        const side = y[1] >= candidate[1] ? 1 : -1;
        const d = 9 / Math.hypot(1, 0.4);
        const u: Vec2 = [d, -0.4 * d];
        const v: Vec2 = [-0.4 * d * side, -d * side];
        line(
          ctx,
          [
            [footPixel[0] + u[0], footPixel[1] + u[1]],
            [footPixel[0] + u[0] + v[0], footPixel[1] + u[1] + v[1]],
            [footPixel[0] + v[0], footPixel[1] + v[1]],
          ],
          palette.ink,
          1.7,
        );
      }
    });
    line(
      ctx,
      [
        [cut, 0],
        [cut, canvasHeight],
      ],
      palette.strong,
    );
    const margin = canvasWidth < 480 ? 9 : 22;
    const x0 = cut + margin;
    const x1 = canvasWidth - margin;
    const y0 = canvasHeight * 0.79;
    const y1 = canvasHeight * 0.23;
    const radius = Math.max(2, Math.abs(offset) + 0.3);
    const vmax = lineProjection(y, a, foot + radius).error * 1.12;
    const chart = (b: number): Vec2 => [
      x0 + ((b - foot + radius) / (2 * radius)) * (x1 - x0),
      y0 - (lineProjection(y, a, b).error / vmax) * (y0 - y1),
    ];
    text(ctx, '误差平方', (x0 + x1) / 2, 34, palette.soft, canvasWidth < 480 ? 11 : 14, 'center');
    line(
      ctx,
      [
        [x0, y1],
        [x0, y0],
        [x1, y0],
      ],
      palette.strong,
    );
    line(
      ctx,
      path(70, (s) => chart(foot + (2 * s - 1) * radius)),
      palette.violet,
      2.5,
    );
    const errorPixel = chart(t);
    line(ctx, [[errorPixel[0], y0], errorPixel], palette.gold, 1, [3, 3]);
    handle(ctx, errorPixel, palette.gold, palette.bg);
    text(ctx, 't', x1, y0 + 17, palette.soft, 16, 'center', true);
    text(ctx, '最优', chart(foot)[0], y0 + 17, palette.soft, 11, 'center');
  }
  const drag: Drag = (kind, x, py, canvasWidth, canvasHeight) => {
    const plotPlane = layout(canvasWidth, canvasHeight);
    const toPixel = plotPlane.xy;
    const near = (v: Vec2) => Math.hypot(toPixel(v)[0] - x, toPixel(v)[1] - py);
    if (kind === 'up') {
      grip.current = '';
      return;
    }
    if (kind === 'down') {
      if (near(y) < 23) {
        grip.current = 'y';
      } else {
        grip.current = near(candidate) < 25 ? 't' : '';
      }
      if (grip.current) {
        stop();
      }
    }
    const v = plotPlane.value(
      clamp(x, 10, canvasWidth * 0.65 - 10),
      clamp(py, 15, canvasHeight - 15),
    );
    if (grip.current === 'y') {
      setY(v);
    }
    if (grip.current === 't') {
      setOffset(clamp(lineProjection(v, a, 0).foot - foot, -1.6, 1.6));
    }
  };
  const toward = (goal: number) => animate((s) => setOffset(offset + (goal - offset) * s));
  return (
    <>
      <Stage
        title="落在直线上的最近点"
        caption="拖动蓝色目标或直线上的琥珀色候选点。右图的小球与候选点共用同一个系数 t。"
        canvas={<Canvas draw={draw} drag={drag} label="左侧正交投影与右侧同步的误差抛物线" />}
        telemetry={
          <>
            <Stat label="候选系数 t" value={fmt(t)} />
            <Stat label="误差平方" value={fmt(error)} color="var(--accent-amber)" />
            <Stat label="垂足系数" value={fmt(foot)} />
          </>
        }
        controls={
          <Range
            label="相对垂足的偏移"
            min={-1.6}
            max={1.6}
            step={0.01}
            digits={2}
            value={offset}
            onChange={(n) => {
              stop();
              setOffset(n);
            }}
          />
        }
        steps={[
          [
            '① 拖动目标 y 观察垂足跟踪',
            () =>
              animate((s) => {
                setY([y[0] + (-0.45 - y[0]) * s, y[1] + (1.55 - y[1]) * s]);
                setOffset(offset * (1 - s));
              }),
          ],
          ['② 偏离垂足看误差平方升高', () => toward(1.12)],
          ['③ 一键吸附到最优垂足', () => toward(0)],
        ]}
      />
      <Formula
        tex={String.raw`\begin{gathered}\htmlClass{teal}{\hat y}=A\hat x,\quad \htmlClass{gold}{e}=y-\hat y\\ A^\top \htmlClass{gold}{e}=0,\quad \hat x=\arg\min_x\|y-Ax\|_2^2\end{gathered}`}
        symbols={[
          ['teal', '列空间 · 可拟合的方向'],
          ['gold', '残差 e · 从候选点指向目标'],
          ['violet', '误差平方曲线'],
        ]}
        note="在最优点，残差与每一列的内积都为零。即使设计矩阵的列重复，垂足仍唯一，但产生它的系数可以有多组。"
      />
    </>
  );
}
