import { chapters, href, num } from '../chapters/content';
import { bestTau, pooling } from '../engine/hierarchical';
import { maxent } from '../engine/maxent';
import { runHMC } from '../engine/mcmc';
import { circle, line, path, text, type Vec2 } from './graphics';
import { Canvas, type Frame } from './stage';

const mass = maxent('mean_var', 5);
const chain = runHMC('canyon', 28, 0.15, 50);
const group = pooling(bestTau);
function plate({ c: ctx, w, h }: Frame) {
  ctx.fillStyle = '#18222F';
  ctx.fillRect(0, 0, w, h);
  const width = w / 3;
  const cyan = '#65C8D6';
  const amber = '#F3AC59';
  const soft = '#C4CDD7';
  const grid = '#46535F';
  for (let j = 0; j < 3; j++) {
    const left = (j + 0.1) * width;
    const right = (j + 0.9) * width;
    const top = h * 0.18;
    const bottom = h * 0.73;
    const xy = (x: number, y: number): Vec2 => [
      left + (right - left) * x,
      bottom - (bottom - top) * y,
    ];
    if (j === 0) {
      line(ctx, [xy(0, 0), xy(1, 0)], grid);
      const max = Math.max(...mass.optimum);
      const uniform = 1 / (mass.optimum.length * max);
      line(ctx, [xy(0, uniform), xy(1, uniform)], cyan, 1.4, [4, 3]);
      line(
        ctx,
        mass.optimum.map((v, i) => xy(i / 120, v / max)),
        amber,
        2,
      );
    } else if (j === 1) {
      const center = (x: number, y: number) => xy(0.5 + 0.132 * x, 0.5 + 0.134 * y);
      for (const s of [1, 2, 3]) {
        line(
          ctx,
          path(80, (u) => {
            const t = 2 * Math.PI * u;
            return center(
              s * Math.cos(t),
              s * (0.92 * Math.cos(t) + Math.sqrt(1 - 0.92 ** 2) * Math.sin(t)),
            );
          }),
          grid,
          1,
        );
      }
      line(
        ctx,
        chain.moves.flatMap((m) => (m.accepted ? m.path.map((v) => center(...v)) : [])),
        cyan,
        1.4,
      );
      circle(ctx, ...center(...chain.moves.at(-1)!.point), 3, amber);
    } else {
      const xx = (x: number) => (x + 3) / 14;
      const mx = xx(group.mu);
      line(ctx, [xy(mx, -0.02), xy(mx, 1.05)], grid, 1, [3, 3]);
      group.rows.forEach((s, i) => {
        const t = i / 7;
        line(ctx, [xy(xx(s.y), t), xy(xx(s.estimate), t)], cyan, 1.5);
        circle(ctx, ...xy(xx(s.y), t), 2, soft, false);
        circle(ctx, ...xy(xx(s.estimate), t), 2.5, amber);
      });
    }
    text(
      ctx,
      ['约束分布', '探索后验', '个体收缩'][j],
      (j + 0.5) * width,
      h - 21,
      soft,
      w < 500 ? 11 : 13,
      'center',
    );
    if (j < 2) {
      text(ctx, '→', (j + 1) * width, h * 0.48, soft, w < 500 ? 12 : 17, 'center');
    }
  }
}
export function Overview() {
  return (
    <article className="overview">
      <div className="chapter-meta">
        <span className="chapter-pill">专题 II</span>
        <span>交互式数学读本</span>
      </div>
      <h1>
        概率论、信息论
        <br />
        与贝叶斯推断
      </h1>
      <p className="english-title">Track II · Probability, Information &amp; Bayesian Inference</p>
      <p className="cover-lead">
        一次答对能改变多少信念？从一串辨认任务的作答出发，观察证据如何改变概率，以及模型怎样预测一名尚未见过的被试。
      </p>
      <a className="cta" href={href(1)}>
        从第 01 章开始 <span>→</span>
      </a>
      <figure className="cover-plate">
        <Canvas draw={plate} label="从最大熵先验、共轭更新到层级收缩与模型比较的三幕演化" />
        <figcaption>
          从一组概率到一组个体估计<span>分布 · 采样 · 收缩</span>
        </figcaption>
      </figure>
      <section className="roadmap">
        <h2>七章路线图</h2>
        <p>
          前两章建立分布并用数据更新它。第三、四章比较两种求后验的方法。最后三章把问题扩展到多名被试、多个模型和样本外预测。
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
