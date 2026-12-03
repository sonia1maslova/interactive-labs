import { chapters, href, num } from '../chapters/content';
import { arrow, circle, fill, line, path, text } from './graphics';
import { Canvas, type Frame } from './stage';

function plate({ ctx, canvasWidth, canvasHeight }: Frame) {
  const step = canvasWidth / 3;
  const cy = canvasHeight * 0.48;
  const radius = Math.min(step * 0.29, canvasHeight * 0.31);
  const blue = '#62c6d7';
  const gold = '#f7b965';
  const white = '#e3ecee';
  ctx.fillStyle = '#1b2a35';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.strokeStyle = '#33434b';
  ctx.lineWidth = 0.55;
  for (let i = 0; i < canvasWidth; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, canvasHeight);
    ctx.stroke();
  }
  for (let i = 0; i < canvasHeight; i += 14) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(canvasWidth, i);
    ctx.stroke();
  }
  const x = step * 0.5;
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 10; i++) {
      const columnValues = [1, Number(i > 4), (i % 4) / 3];
      ctx.globalAlpha = 0.22 + 0.73 * columnValues[j];
      ctx.fillStyle = j === 1 ? gold : blue;
      ctx.fillRect(
        x - radius + j * radius * 0.25,
        cy - radius * 0.8 + i * radius * 0.16,
        radius * 0.21,
        radius * 0.12,
      );
    }
  }
  ctx.globalAlpha = 1;
  const origin: [number, number] = [x - radius * 0.12, cy + radius * 0.66];
  const foot: [number, number] = [x + radius * 0.67, cy + radius * 0.26];
  const tip: [number, number] = [x + radius * 0.22, cy - radius * 0.53];
  line(ctx, [origin, [x + radius, cy + radius * 0.09]], white, 1);
  arrow(ctx, origin, tip, blue, 2);
  line(ctx, [tip, foot], gold, 1.6, [3, 3]);
  circle(ctx, ...foot, 2.6, gold);
  const center = 1.5 * step;
  const base = cy + radius * 0.7;
  const curve = (mu: number, t: number): [number, number] => [
    center + (2 * t - 1) * radius * 1.3,
    base - radius * 1.45 * Math.exp(-0.5 * ((t - mu) / 0.18) ** 2),
  ];
  const tail = path(35, (t) => curve(0.62, 0.68 + t * 0.32));
  fill(ctx, [[tail[0][0], base], ...tail, [tail.at(-1)![0], base]], gold, 0.45);
  line(
    ctx,
    path(70, (t) => curve(0.36, t)),
    blue,
    2,
  );
  line(
    ctx,
    path(70, (t) => curve(0.62, t)),
    gold,
    2,
  );
  line(
    ctx,
    [
      [center - 1.3 * radius, base],
      [center + 1.3 * radius, base],
    ],
    white,
    0.8,
  );
  const mid = 2.5 * step;
  const dag = (dx: number, dy: number, collider: boolean) => {
    const node = (i: number): [number, number] => [
      mid + dx + (i - 1) * radius * 0.58,
      cy + dy + (i === 1 ? -1 : 1) * radius * 0.18,
    ];
    for (const i of [0, 2]) {
      const start = node(collider ? i : 1);
      const end = node(collider ? 1 : i);
      arrow(ctx, start, end, collider ? gold : blue, 1.5);
    }
    for (let i = 0; i < 3; i++) {
      circle(ctx, ...node(i), 4.2, white);
    }
  };
  dag(-radius * 0.13, -radius * 0.4, false);
  dag(radius * 0.13, radius * 0.4, true);
  ['设计矩阵与投影', '显著门槛与功效', '开放与阻断路径'].forEach((label, i) => {
    text(
      ctx,
      label,
      step * (i + 0.5),
      canvasHeight - 20,
      white,
      canvasWidth < 480 ? 10 : 13,
      'center',
    );
  });
  for (const i of [1, 2]) {
    text(ctx, '→', i * step, cy, '#95aab4', 15, 'center');
  }
}
export function Overview() {
  return (
    <article className="overview">
      <div className="chapter-meta">
        <span className="chapter-pill">专题 III</span>
        <span>交互式统计读本</span>
      </div>
      <h1>
        统计推断、实验设计
        <br />
        与因果图
      </h1>
      <p className="english-title">Track III · Statistical Inference, Design &amp; Causal DAGs</p>
      <p className="cover-lead">
        从一次记忆训练实验出发，看设计怎样决定比较，误差怎样改变结论，以及同一张散点图为什么容得下两种因果解释。
      </p>
      <a className="cta" href={href(1)}>
        从第 01 章开始 <span>→</span>
      </a>
      <figure className="cover-plate">
        <Canvas
          draw={plate}
          label="从一般线性模型设计矩阵、统计功效检验力分布到三节点因果有向无环图"
        />
        <figcaption>
          从观测到因果解释<span>七个可重复的实验</span>
        </figcaption>
      </figure>
      <section className="roadmap">
        <h2>七章路线图</h2>
        <p>先建立比较，再检查显著性筛选与观测之间的依赖。最后引入因果图，决定哪些变量应该控制。</p>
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
