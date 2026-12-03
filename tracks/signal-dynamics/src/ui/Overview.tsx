import { useMemo } from 'react';
import { chapters, href, num } from '../chapters/content';
import { trajectory } from '../engine/dynamics';
import { computeMorlet, twinSignal } from '../engine/timefreq';
import { circle, line, text, type Vec2 } from './graphics';
import { heatImage } from './heat';
import { Canvas, type Frame } from './stage';
export function Overview() {
  const illustration = useMemo(
    () => ({ map: computeMorlet(8), orbit: trajectory([1.5, -0.35], 0.55, 1900).slice(-690) }),
    [],
  );
  function draw({ c: ctx, w: canvasWidth, h: height }: Frame) {
    const mobile = canvasWidth < 500;
    const margin = mobile ? 10 : 22;
    const gap = mobile ? 10 : 20;
    const width = (canvasWidth - margin * 2 - gap * 2) / 3;
    ctx.fillStyle = '#17232e';
    ctx.fillRect(0, 0, canvasWidth, height);
    const labels = ['时域波形', '时频谱', '状态轨迹'];
    const accents = ['#8ac9cd', '#edbd78', '#a8a4d8'];
    for (let panelIndex = 0; panelIndex < 3; panelIndex++) {
      const x = margin + panelIndex * (width + gap);
      const top = mobile ? 35 : 40;
      const bottom = height - 22;
      if (panelIndex) {
        line(
          ctx,
          [
            [x - gap / 2, 13],
            [x - gap / 2, height - 14],
          ],
          '#364552',
          0.9,
        );
      }
      text(ctx, labels[panelIndex], x, 18, '#e7e7db', mobile ? 11 : 13);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, top, width, bottom - top);
      ctx.clip();
      if (panelIndex === 0) {
        for (let k = 0; k < 4; k++) {
          line(
            ctx,
            [
              [x, top + ((bottom - top) * k) / 3],
              [x + width, top + ((bottom - top) * k) / 3],
            ],
            '#33444e',
            0.7,
          );
        }
        const points = Array.from(
          twinSignal.slice(225, 390),
          (v, i): Vec2 => [x + (i * width) / 164, (top + bottom) / 2 - v * (bottom - top) * 0.135],
        );
        line(ctx, points, accents[panelIndex], 1.45);
      } else if (panelIndex === 1) {
        ctx.drawImage(heatImage(illustration.map), x, top, width, bottom - top);
      } else {
        const map = ([v, z]: Vec2): Vec2 => [
          x + ((v + 2.3) * width) / 4.6,
          bottom - ((z + 0.65) * (bottom - top)) / 2.4,
        ];
        line(ctx, [map([-2.3, 0]), map([2.3, 0])], '#47515f');
        line(ctx, [map([0, -0.65]), map([0, 1.75])], '#47515f');
        const pts = illustration.orbit.map(map);
        line(ctx, pts, accents[panelIndex], 2);
        circle(ctx, ...pts[pts.length - 1], 3, '#edbd78');
      }
      ctx.restore();
    }
  }
  return (
    <article className="overview">
      <header>
        <div className="chapter-meta">
          <span className="chapter-pill">专题 IV</span>
          <span>专题导读 · 共七章</span>
        </div>
        <h1>
          信号处理、频谱
          <br />
          与神经动力学
        </h1>
        <p className="english-title">Signal Processing, Spectra &amp; Neural Dynamics</p>
        <p className="cover-lead">
          一段脑电记录里，有持续的节律、短暂的爆发，也有滤波留下的痕迹。前五章拆开波形，学会判断一项测量能支持什么结论；后两章从变化规则出发，看神经系统怎样生成节律、保留记忆。
        </p>
        <a className="cta" href={href(1)}>
          从第 01 章开始 →
        </a>
      </header>
      <figure className="cover-plate">
        <Canvas label="从时域波形、时频小波谱到神经极限环相平面的三幕演变" draw={draw} />
        <figcaption>
          <span>从观测记录到生成模型</span>
          <span>波形 → 频谱 → 相平面</span>
        </figcaption>
      </figure>
      <section className="roadmap">
        <h2>七章路线图</h2>
        <p>沿顺序阅读，或从一个熟悉的问题进入。</p>
        <ol>
          {chapters.map((chapter, i) => (
            <li key={chapter.slug}>
              <a href={href(i + 1)}>
                <span className="road-number">{num(i + 1)}</span>
                <div>
                  <div className="road-meta">前置 · {chapter.prereq}</div>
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
