import { useMemo, useState } from 'react';
import { evidence, predict, savageDickey } from '../engine/modelcomp';
import { normalLog } from '../engine/numeric';
import { line, text } from '../ui/graphics';
import { plot, split, whole } from '../ui/plot';
import { Canvas, Formula, type Frame, Modes, Range, Stage, Stat } from '../ui/stage';
export function Evidence() {
  const [view, setView] = useState(0);
  const [s, setS] = useState(2);
  const [effect, setEffect] = useState(0.55);
  const model = useMemo(() => evidence(effect, s), [effect, s]);
  const bf = savageDickey(effect, s);
  const best = model.scores.reduce((a, b) => (a.logEvidence > b.logEvidence ? a : b));
  function preset(i: number, w: number, v: number) {
    setView(i);
    setS(w);
    setEffect(v);
  }
  function drawDensityRatio(frame: Frame) {
    const { p: palette } = frame;

    const prior = (x: number) => Math.exp(normalLog(x, 0, s * s));
    const post = (x: number) => Math.exp(normalLog(x, bf.mu, bf.sd ** 2));
    const limit = Math.max(1.3, Math.min(3.5, s * 2));
    const peak = 1.19 * Math.max(prior(0), post(bf.mu));
    const chart = plot(
      frame,
      whole(frame),
      -limit,
      limit,
      0,
      peak,
      '零点的两根密度针',
      '效应 θ',
      '密度',
    );
    chart.curve(prior, palette.muted, 2, [5, 3]);
    chart.curve(post, palette.teal, 3);
    chart.trace(
      [
        [0, 0],
        [0, bf.prior],
      ],
      palette.muted,
      5,
    );
    chart.trace(
      [
        [0, 0],
        [0, bf.post],
      ],
      palette.teal,
      1.5,
      [2, 2],
    );
    chart.point(0, bf.prior, palette.muted, 4, false);
    chart.point(0, bf.post, palette.teal, 2.7);
  }
  function drawEvidenceComparison(frame: Frame) {
    const { c: ctx, p: palette } = frame;
    const [left, right] = split(frame, 0.56);
    const lo = Math.floor((Math.min(...model.scores.map((v) => v.logEvidence)) - 2) / 5) * 5;
    const hi = Math.ceil((Math.max(...model.scores.map((v) => v.logMax)) + 2) / 5) * 5;
    const leftX = left.x + 40;
    const rightX = left.x + left.w - 18;
    const toCanvasX = (v: number) => leftX + ((v - lo) / (hi - lo)) * (rightX - leftX);
    text(ctx, '三个模型 · 对数评分', left.x + 14, left.y + 15, palette.ink, 13);
    const top = left.y + 39;
    const bottom = left.y + left.h - 37;
    const dy = (bottom - top) / 3;
    model.scores.forEach((v, i) => {
      const y = top + dy * (i + 0.45);
      const gap = Math.min(8, dy * 0.2);
      text(ctx, ['M₁', 'M₂', 'M₃'][i], leftX - 7, y, palette.ink, 12, 'right');
      for (const [score, color, offset] of [
        [v.logMax, palette.gold, -gap],
        [v.logEvidence, palette.teal, gap],
      ] as const) {
        line(
          ctx,
          [
            [leftX, y + offset],
            [toCanvasX(score), y + offset],
          ],
          color,
          4,
        );
        ctx.fillStyle = color;
        ctx.fillRect(toCanvasX(score) - 2, y + offset - 3, 4, 6);
      }
    });
    line(
      ctx,
      [
        [leftX, bottom],
        [rightX, bottom],
      ],
      palette.strong,
    );
    for (let i = 0; i <= 3; i++) {
      const v = lo + ((hi - lo) * i) / 3;
      text(ctx, v.toFixed(0), toCanvasX(v), bottom + 12, palette.soft, 10, 'center');
    }
    text(ctx, '低 ← 对数评分 → 高', rightX, bottom + 26, palette.soft, 10, 'right');
    const chart = plot(frame, right, -1.55, 1.55, -0.7, 3.45, '观测与最佳拟合', '刺激强度 x');
    model.data.forEach((v) => {
      chart.point(v.x, v.y, palette.muted, 2.5);
    });
    model.scores.forEach((v, i) => {
      chart.curve(
        (x) => predict(v.mle, x),
        [palette.muted, palette.teal, palette.gold][i],
        i === 1 ? 2.5 : 1.5,
        i === 2 ? [4, 3] : [],
      );
    });
  }

  return (
    <>
      <Stage
        title={view ? '在零效应处比较两个密度高度' : '最佳拟合与平均证据'}
        caption={
          view
            ? '固定观测均值的标准误为 0.25。两根针分别标出先验和后验在零点的密度，两者相除得到 BF₁₀。横轴只展示零点附近的区域。'
            : '琥珀横线是最大对数似然，青色横线是对数证据，二者共用横轴。间距越大，对参数取平均带来的折减越多。拟合图中，灰实线、青实线、琥珀虚线分别是一、二、五次曲线。'
        }
        canvas={
          <Canvas
            label="嵌套多项式模型的对数证据与拟合，或零点密度的 Savage–Dickey 比值"
            draw={view ? drawDensityRatio : drawEvidenceComparison}
          />
        }
        telemetry={
          view ? (
            <>
              <Stat label="先验零点密度" value={bf.prior.toFixed(3)} color="var(--ink-muted)" />
              <Stat label="后验零点密度" value={bf.post.toFixed(3)} />
              <Stat
                label="BF₁₀"
                value={`${bf.bf.toFixed(3)} · ${bf.bf > 1 ? '偏向 H₁' : '偏向 H₀'}`}
              />
            </>
          ) : (
            <>
              <Stat label="证据最高" value={['M₁', 'M₂', 'M₃'][model.scores.indexOf(best)]} />
              {model.scores.map((v, i) => (
                <Stat
                  key={v.d}
                  label={`${['M₁', 'M₂', 'M₃'][i]} 对数证据`}
                  value={v.logEvidence.toFixed(2)}
                />
              ))}
            </>
          )
        }
        controls={
          <>
            <Modes
              label="模型比较方法"
              names={['奥卡姆剃刀 M₁–M₃', 'Savage–Dickey · BF₁₀']}
              value={view}
              onChange={setView}
            />
            <Range
              label="先验宽度 s₀"
              min={0.3}
              max={12}
              step={0.1}
              digits={1}
              value={s}
              onChange={setS}
            />
            <Range
              label={view ? '观测平均效应' : '真实二次项强度'}
              min={0}
              max={0.9}
              step={0.01}
              digits={2}
              value={effect}
              onChange={setEffect}
            />
          </>
        }
        steps={[
          ['① 五次模型拟合更好，却输掉证据', () => preset(0, 2, 0.74)],
          ['② 放宽先验，观察证据翻转', () => preset(1, 12, 0.52)],
          ['③ 由零点高度比读出 BF₁₀', () => preset(1, 0.7, 0.52)],
        ]}
      />
      <Formula
        tex={String.raw`\begin{aligned}\mathrm{BF}_{10}&=\frac{\htmlClass{teal}{p(D\mid H_1)}}{\htmlClass{gold}{p(D\mid H_0)}}\\ &=\frac{\htmlClass{muted}{p(\theta=0\mid H_1)}}{\htmlClass{teal}{p(\theta=0\mid D,H_1)}}\end{aligned}`}
        symbols={[
          ['teal', 'p(D | H₁) · 备择模型证据'],
          ['gold', 'p(D | H₀) · 零模型证据'],
          ['muted', 'p(0 | H₁) · 先验零点密度'],
          ['teal', 'p(0 | D,H₁) · 后验零点密度'],
        ]}
        note="BF₁₀ 大于 1 表示数据支持 H₁ 多于 H₀。零点密度比要求两模型嵌套，且对共同参数采用相容先验。这里 H₀ 把位置固定为 0，H₁ 给位置一个有明确宽度的正态先验。"
      />
    </>
  );
}
