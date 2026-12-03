import { chapters, href, num } from '../chapters/content';
import type { Vec2 } from '../engine/linalg';
import { type Ctx, line, path, text } from './graphics';
import { Canvas, type Frame } from './stage';

function plate({ ctx, canvasWidth, canvasHeight }: Frame) {
  const dark = document.documentElement.dataset.theme === 'dark';
  const ink = dark ? '#181F29' : '#18222F';
  const soft = '#A6B3C2';
  const mesh = '#38BDF8';
  const accent = '#F59E0B';
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  const small = canvasWidth < 480;
  for (let j = 0; j < 3; j++) {
    const width = canvasWidth / 3;
    const ox = (j + 0.5) * width;
    const oy = canvasHeight * 0.49;
    const radius = Math.min(width * 0.32, canvasHeight * 0.34);
    const stretch = [1, 1.27, 1.35][j];
    const lift = [1, 0.83, 0.1][j];
    const project = (x: number, y: number, z: number): Vec2 => [
      ox + radius * (0.86 * x * stretch - 0.5 * y),
      oy + radius * (0.23 * x * stretch + 0.38 * y - 0.9 * z * lift),
    ];
    const curve = (
      f: (u: number) => [number, number, number],
      color: string,
      alpha: number,
      lw: number,
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      line(
        ctx,
        path(90, (u) => project(...f(u * 2 * Math.PI))),
        color,
        lw,
      );
      ctx.restore();
    };
    const axis = (ctx: Ctx, end: Vec2) => line(ctx, [project(0, 0, 0), end], soft, 0.7, [2, 4]);
    axis(ctx, project(1.35, 0, 0));
    axis(ctx, project(0, 1.35, 0));
    axis(ctx, [ox, oy - radius * 1.08]);
    for (let k = -5; k <= 5; k++) {
      const phi = (k * Math.PI) / 12;
      curve(
        (t) => [Math.cos(t) * Math.cos(phi), Math.sin(t) * Math.cos(phi), Math.sin(phi)],
        k === 0 ? accent : mesh,
        k === 0 ? 0.95 : 0.48,
        k === 0 ? 1.5 : 0.78,
      );
    }
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 12;
      curve(
        (t) => [Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)],
        mesh,
        0.49,
        0.72,
      );
    }
    text(
      ctx,
      ['单位球', '沿轴伸缩', '压向平面'][j],
      ox,
      canvasHeight - 21,
      soft,
      small ? 11 : 13,
      'center',
    );
    if (j < 2) {
      text(ctx, '→', (j + 1) * width, canvasHeight * 0.49, soft, small ? 13 : 18, 'center');
    }
  }
}
export function Overview() {
  return (
    <article className="overview">
      <div className="chapter-meta">
        <span className="chapter-pill">专题 I</span>
        <span>交互式数学读本</span>
      </div>
      <h1>
        线性代数、矩阵分解
        <br className="cover-break" />
        与高维几何
      </h1>
      <p className="english-title">Track I · Linear Algebra &amp; Geometry</p>
      <p className="cover-lead">
        一个脑区的时间序列，可以写成一根向量。沿着这根向量出发，读懂回归、矩阵分解，以及 400
        个脑区构成的高维空间。
      </p>
      <a className="cta" href={href(1)}>
        从第 01 章开始 <span>→</span>
      </a>
      <figure className="cover-plate">
        <Canvas draw={plate} label="单位球经线性变换变成椭球，最终压向平面" />
        <figcaption>
          单位球的三种形态 <span>线性变换与维度</span>
        </figcaption>
      </figure>
      <section className="roadmap">
        <h2>七章路线图</h2>
        <p>
          把 fMRI 体素在各时刻的信号排成一列，就有了向量。回归寻找它的投影，Ridge 和 Lasso
          为系数设置预算。接着，矩阵分解从脑数据中提取方向，高维几何告诉我们该怎样解释这些方向。
        </p>
        <ol>
          {chapters.map((chapter, i) => (
            <li key={chapter.slug}>
              <a href={href(i + 1)}>
                <span className="road-number">{num(i + 1)}</span>
                <div>
                  <div className="road-meta">前置依赖 · {chapter.prereq}</div>
                  <h3>
                    {chapter.short}
                    <small>{chapter.sub}</small>
                  </h3>
                  <p>{chapter.question}</p>
                </div>
                <span className="road-arrow">↗</span>
              </a>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
