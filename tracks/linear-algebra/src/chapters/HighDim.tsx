import { useRef, useState } from 'react';
import { prepareGeometry, shellFraction } from '../engine/highdim';
import { circle, fmt, line, path, text } from '../ui/graphics';
import { Canvas, Formula, type Frame, Range, Stage, Stat, useTween } from '../ui/stage';

let lookup: ReturnType<typeof prepareGeometry> | undefined;
export function HighDim() {
  lookup ??= prepareGeometry();
  const stats = lookup;
  const [d, setD] = useState(2);
  const [playing, setPlaying] = useState(false);
  const { animate, stop } = useTween();
  const resume = useRef(false);
  const metrics = stats(d);
  const pct = `${(100 * metrics.shell).toFixed(1)}%`;
  function go(to: number) {
    setPlaying(false);
    resume.current = false;
    animate((t) => setD(Math.round(d + (to - d) * t)));
  }
  const playLabel = resume.current ? '▶ 继续播放' : '▶ 从 d=2 增至 d=500';
  function play() {
    if (playing) {
      stop();
      setPlaying(false);
      resume.current = true;
      return;
    }
    const from = resume.current ? d : 2;
    resume.current = false;
    setPlaying(true);
    animate(
      (t) => {
        setD(Math.round(from + (500 - from) * t));
        if (t === 1) {
          setPlaying(false);
        }
      },
      ((501 - from) * 1000) / 60,
    );
  }
  function draw(frame: Frame) {
    const { ctx, canvasWidth, canvasHeight, palette } = frame;
    const small = canvasWidth < 480;
    const cut = canvasWidth * 0.45;
    const top = 25;
    const margin = small ? 12 : 24;
    text(ctx, '外层 10% 的球壳', margin, top, palette.ink, small ? 12 : 15);
    text(ctx, '随机向量夹角', cut + margin, top, palette.ink, small ? 12 : 15);
    const radius = Math.min(cut * 0.22, canvasHeight * 0.165);
    const cx = cut * 0.5;
    const cy = canvasHeight * 0.26;
    circle(ctx, cx, cy, radius, palette.teal);
    circle(ctx, cx, cy, radius * 0.9, palette.bg);
    circle(ctx, cx, cy, radius * 0.9, palette.teal, false, 1);
    line(
      ctx,
      [
        [cx, cy],
        [cx + radius * 0.9, cy],
      ],
      palette.strong,
      1,
      [3, 3],
    );
    circle(ctx, cx, cy, 2, palette.teal);
    text(ctx, pct, cx, cy + radius + 13, palette.teal, small ? 14 : 18, 'center');
    const left = margin;
    const right = cut - margin;
    const base = canvasHeight * 0.615;
    const upper = canvasHeight * 0.49;
    const lx = (n: number) => Math.log(n / 2) / Math.log(250);
    const dx = (t: number) => 2 * 250 ** t;
    const shellPt = (n: number): [number, number] => [
      left + lx(n) * (right - left),
      base - shellFraction(Math.max(2, Math.round(n))) * (base - upper),
    ];
    line(
      ctx,
      [
        [left, upper],
        [left, base],
        [right, base],
      ],
      palette.strong,
    );
    line(
      ctx,
      path(100, (t) => shellPt(dx(t))),
      palette.teal,
      1.8,
    );
    circle(ctx, ...shellPt(d), 3.2, palette.teal);
    text(ctx, '2', left, base + 12, palette.soft, 10);
    text(ctx, '维度 d', (left + right) / 2, base + 12, palette.soft, 10, 'center');
    text(ctx, '500', right, base + 12, palette.soft, 10, 'right');
    line(
      ctx,
      [
        [cut, 12],
        [cut, canvasHeight * 0.69],
      ],
      palette.grid,
    );
    drawAngleHistogram(frame, cut, margin, small);
    const titleY = canvasHeight * 0.745;
    const lo = canvasHeight - 21;
    const hi = titleY + 14;
    line(
      ctx,
      [
        [margin, titleY - 17],
        [canvasWidth - margin, titleY - 17],
      ],
      palette.grid,
    );
    text(ctx, '最远／最近距离', margin, titleY, palette.ink, small ? 12 : 15);
    text(
      ctx,
      `${fmt(metrics.distanceRatio, 2)} ×`,
      canvasWidth - margin,
      titleY,
      palette.gold,
      small ? 14 : 17,
      'right',
    );
    const yMax = Math.log(stats(2).distanceRatio) * 1.03;
    const coord = (n: number): [number, number] => [
      left + lx(n) * (canvasWidth - 2 * margin),
      lo - (Math.log(stats(n).distanceRatio) / yMax) * (lo - hi),
    ];
    line(
      ctx,
      [
        [left, lo],
        [canvasWidth - margin, lo],
      ],
      palette.strong,
    );
    line(
      ctx,
      path(150, (t) => coord(Math.round(dx(t)))),
      palette.gold,
      2,
    );
    circle(ctx, ...coord(d), 3.5, palette.gold);
    text(ctx, 'd = 2', left, canvasHeight - 8, palette.soft, 10);
    text(ctx, '500', canvasWidth - margin, canvasHeight - 8, palette.soft, 10, 'right');
    text(ctx, '1 ×', canvasWidth - margin, lo - 10, palette.soft, 10, 'right');
  }
  function drawAngleHistogram(
    { ctx, canvasWidth, canvasHeight, palette }: Frame,
    cut: number,
    margin: number,
    small: boolean,
  ) {
    const x0 = cut + margin + (small ? 10 : 17);
    const x1 = canvasWidth - margin;
    const barW = (x1 - x0) / metrics.histogram.length;
    const bottom = canvasHeight * 0.615;
    const peak = Math.max(...stats(500).histogram, ...metrics.histogram);
    line(
      ctx,
      [
        [x0, canvasHeight * 0.16],
        [x0, bottom],
        [x1, bottom],
      ],
      palette.strong,
    );
    const tick = 100;
    const tickY = bottom - (tick / peak) * (bottom - canvasHeight * 0.16);
    line(
      ctx,
      [
        [x0, tickY],
        [x1, tickY],
      ],
      palette.grid,
      0.8,
    );
    text(ctx, String(tick), x0 - 3, tickY, palette.soft, 9, 'right');
    text(ctx, '向量对', x0, canvasHeight * 0.12, palette.soft, 9);
    line(
      ctx,
      [
        [(x0 + x1) / 2, canvasHeight * 0.14],
        [(x0 + x1) / 2, bottom],
      ],
      palette.gold,
      1,
      [4, 3],
    );
    metrics.histogram.forEach((v, i) => {
      const barHeight = (v / peak) * (bottom - canvasHeight * 0.16);
      ctx.fillStyle = palette.violet;
      ctx.fillRect(x0 + i * barW + 0.25, bottom - barHeight, Math.max(0.9, barW - 0.6), barHeight);
    });
    for (const [fraction, label] of [
      [0, '0°'],
      [0.5, '90°'],
      [1, '180°'],
    ] as [number, string][]) {
      text(ctx, label, x0 + fraction * (x1 - x0), bottom + 12, palette.soft, 11, 'center');
    }
  }
  return (
    <>
      <Stage
        title={`同一批随机坐标在 ${d} 维空间中的表现`}
        caption="圆环标出固定的径向厚度，百分比给出实际 d 维体积分数。直方图来自 300 对独立高斯向量。底图比较 80 个均匀立方体样本的全部 3,160 对距离，横轴维度和底图纵轴采用对数刻度。"
        canvas={<Canvas draw={draw} label="球壳体积、随机夹角直方图与最大最小距离比随维度变化" />}
        telemetry={
          <>
            <Stat label="球壳体积" value={pct} />
            <Stat
              label="夹角标准差"
              value={`${fmt(metrics.angleSD, 1)}°`}
              color="var(--accent-indigo)"
            />
            <Stat label="距离比" value={fmt(metrics.distanceRatio)} color="var(--accent-amber)" />
          </>
        }
        controls={
          <>
            <Range
              label="维度 d"
              min={2}
              max={500}
              value={d}
              onChange={(v) => {
                stop();
                setPlaying(false);
                resume.current = false;
                setD(v);
              }}
            />
            <button type="button" onClick={play}>
              {playing ? 'Ⅱ 暂停' : playLabel}
            </button>
          </>
        }
        steps={[
          ['① d = 3 三维直觉', () => go(3)],
          ['② d = 30 常见组件数', () => go(30)],
          ['③ d = 400 全脑 Schaefer 图谱', () => go(400)],
        ]}
      />
      <Formula
        tex={String.raw`\begin{gathered}\htmlClass{teal}{V_{\rm shell}/V}=1-(1-\epsilon)^d\\ \htmlClass{violet}{\theta}=\arccos(\hat u^\top\hat v),\quad \htmlClass{gold}{R}=d_{\max}/d_{\min}\end{gathered}`}
        symbols={[
          ['teal', '球壳体积分数'],
          ['violet', '两向量之间的夹角'],
          ['gold', '最远与最近距离之比'],
        ]}
        note="单位球半径缩至 1−ε，体积就乘以 (1−ε)ᵈ。壳层百分数按一位小数显示。近直角依赖各向同性，距离集中也取决于采样分布与样本数。400 个高度相关的真实脑区，可能只占据一个低维子空间。"
      />
    </>
  );
}
