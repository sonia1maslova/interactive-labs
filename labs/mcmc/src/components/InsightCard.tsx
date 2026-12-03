import type { Config, PresetId } from '../engine/types';
import { MathFormula } from './MathFormula';

const lessons = {
  canyon: {
    title: '为什么链走不出峡谷？',
    body: '两个参数高度相关时，给定一个坐标，另一个坐标的活动范围很窄。随机游走为避免撞向峡谷壁，只能用小步沿长轴探索。',
    tex: String.raw`\mathrm{sd}(\theta_2\mid\theta_1)=\sqrt{1-\rho^2}`,
    cta: '切换 NUTS 顺滑滑行',
  },
  explosion: {
    title: '蛙跳积分何时失稳？',
    body: '高斯窄轴决定积分的稳定步长。越过上限，位置和动量的误差会沿轨迹放大，发散记录会标出这些转移。',
    tex: String.raw`\epsilon_{\rm crit}=2\sqrt{1-\rho}\approx0.632`,
    cta: '降至稳定步长 ε = 0.16',
  },
  funnel: {
    title: '漏斗颈部为何难以探索？',
    body: '尺度 v 越小，横向空间就越窄，同一个步长更容易产生发散。非中心化把尺度从横坐标中分离，可以在原始空间对照两次采样。',
    tex: String.raw`x=z\,e^{v/2},\qquad z\sim\mathcal N(0,1)`,
    cta: '切换非中心化 NCP 破局',
  },
  bimodal: {
    title: '一条平稳的链够了吗？',
    body: '各条链可能分别留在不同的峰里。单看一条轨迹很难察觉，比较链间与链内方差就能发现分歧。',
    tex: String.raw`\widehat R=\sqrt{\widehat{\mathrm{var}}^{+}/W}`,
    cta: '增大步长 ε = 1.6 尝试跨峰',
  },
  regression: {
    title: '数据如何转动后验椭圆？',
    body: '当观测集中在正的 x 区间时，截距升高可以由斜率降低来补偿。把 x 的均值移到零，两个系数的后验相关随之消失。',
    tex: String.raw`x_i^{\,c}=x_i-\bar x,\qquad \textstyle\sum_i x_i^{\,c}=0`,
    cta: '一键中心化自变量 x',
  },
};
export function InsightCard({
  id,
  c,
  divergent,
  act,
  custom,
}: {
  id: PresetId;
  c: Config;
  divergent: boolean;
  act: () => void;
  custom: boolean;
}) {
  const item = lessons[id];
  const cta = custom
    ? '恢复教学预设'
    : id === 'funnel' && c.parameterization === 'ncp'
      ? '返回中心化 CP 对照'
      : id === 'canyon' && c.sampler === 'nuts'
        ? '返回随机游走 RWMH'
        : id === 'explosion' && c.epsilon === 0.16
          ? '恢复失稳步长 ε = 0.70'
          : id === 'bimodal' && c.epsilon === 1.6
            ? '恢复小步长 ε = 0.45'
            : id === 'regression' && Math.abs(c.points.reduce((s, p) => s + p.x, 0)) < 1e-8
              ? '恢复原始数据'
              : item.cta;
  return (
    <section className={'insight card' + (divergent ? ' danger-edge' : '')}>
      <h2>数学直觉</h2>
      <h3>{custom ? '怎样读这组实验？' : item.title}</h3>
      <p>
        {custom
          ? '实线表示样本估计，虚线表示目标边际密度。结合两条边际曲线、链间轨迹和有效样本量判断采样是否充分。'
          : item.body}
      </p>
      <MathFormula
        tex={
          custom
            ? String.raw`N_{\rm eff}=N/\tau`
            : id === 'explosion' && c.rho !== 0.9
              ? String.raw`\epsilon_{\rm crit}=2\sqrt{1-\rho}`
              : item.tex
        }
      />
      <button onClick={act}>
        {cta} <span>→</span>
      </button>
    </section>
  );
}
