import { useLayoutEffect, useRef } from 'react';
import { MathFormula } from './MathFormula';

const R = String.raw;
const sections = [
  {
    name: '目标密度与梯度',
    items: [
      [
        '相关高斯',
        '两个标准正态变量的相关系数为 ρ。以下对数密度省略与参数无关的常数。',
        R`\ell=-\frac{x^2-2\rho xy+y^2}{2(1-\rho^2)},\quad \nabla\ell=-\frac{(x-\rho y,\ y-\rho x)}{1-\rho^2}`,
      ],
      [
        '香蕉形分布',
        '令 r 表示 y 相对弯曲条件均值的偏差。',
        R`r=y-b(x^2-\sigma_x^2),\quad\ell=-\frac{x^2}{2\sigma_x^2}-\frac{r^2}{2\sigma_y^2}`,
        R`\nabla\ell=\left(-x/\sigma_x^2+2bxr/\sigma_y^2,\;-r/\sigma_y^2\right)`,
      ],
      [
        '多峰混合',
        '各峰的局部梯度按当前点属于该峰的后验概率加权。',
        R`\ell=\log\sum_k w_k f_k(q),\quad r_k=\frac{w_k f_k(q)}{\sum_j w_j f_j(q)},\quad \nabla\ell=\sum_k r_k\frac{\mu_k-q}{\sigma^2}`,
      ],
      [
        '尼尔漏斗',
        '原始空间横坐标为 x。非中心化采样使用 z，换元的雅可比行列式抵消对数密度中的 −v/2。',
        R`\ell_{CP}=-\tfrac12(v^2/\sigma_v^2+v+x^2e^{-v}),\quad \nabla\ell_{CP}=(-xe^{-v},-v/\sigma_v^2-\tfrac12+\tfrac12 x^2e^{-v})`,
        R`x=ze^{v/2},\quad\ell_{NCP}=\ell_{CP}+v/2=-\tfrac12(z^2+v^2/\sigma_v^2),\quad\nabla\ell_{NCP}=(-z,-v/\sigma_v^2)`,
      ],
      [
        '贝叶斯线性回归',
        '设计矩阵的两列为常数 1 和自变量 x。噪声标准差为 0.65，系数的先验标准差为 3.5。',
        R`\ell=-\frac{\|y-X\beta\|^2}{2\sigma^2}-\frac{\|\beta\|^2}{2\tau^2},\quad\nabla\ell=X^T(y-X\beta)/\sigma^2-\beta/\tau^2`,
      ],
    ],
  },
  {
    name: '采样与预热',
    items: [
      [
        '随机游走与 Gibbs',
        '随机游走根据密度比接受对称提议。Gibbs 依次按两个条件分布更新。非高斯条件用切片采样的向外扩展和收缩步骤。',
        R`\alpha=\min(1,e^{\ell(q')-\ell(q)}),\qquad x'\sim p(x\mid y),\;y'\sim p(y\mid x')`,
      ],
      [
        '哈密顿与蛙跳积分',
        '每次转移刷新动量，依次做半步动量、整步位置、半步动量更新。能量增加超过 1000 或能量非有限时记录发散。',
        R`H=-\ell(q)+p^TM^{-1}p/2,\quad\alpha=\min(1,e^{-\Delta H})`,
        R`p_h=p+\epsilon\nabla\ell(q)/2,\quad q'=q+\epsilon M^{-1}p_h,\quad p'=p_h+\epsilon\nabla\ell(q')/2`,
      ],
      [
        'NUTS 与步长适配',
        '随机向前或向后扩展二叉树，以能量权重选择候选状态。任一端点开始折返时停止扩展。预热期间用接受统计量调整步长。',
        R`(q^+-q^-)^TM^{-1}p^{\pm}<0,\qquad w_j\propto e^{-H_j}`,
        R`\bar h_m=(1-\eta_m)\bar h_{m-1}+\eta_m(\delta-\alpha_m),\quad \log\epsilon_m=\mu-\sqrt m\,\bar h_m/\gamma`,
      ],
    ],
  },
  {
    name: '采样诊断',
    items: [
      [
        '秩归一化 Split-R̂',
        '每条链拆成两半，并列值取平均秩。分别对原值和偏离中位数的绝对值计算秩诊断，取两者较大值。',
        R`z_i=\Phi^{-1}\!\left(\frac{r_i-3/8}{S+1/4}\right),\quad \widehat R=\max(\widehat R_z,\widehat R_{\rm folded})`,
      ],
      [
        '有效样本量',
        'Bulk-ESS 衡量中心位置的采样效率。Tail-ESS 取 5% 和 95% 分位数指示变量的较小 ESS。自相关按 Geyer 初始正值、单调序列估计。',
        R`N_{\rm eff}=\frac{MN}{1+2\sum_{t\ge1}\rho_t}`,
      ],
      [
        '能量诊断 E-BFMI',
        '在每条链内，用相邻能量变化与整体能量波动比较，再对链取平均。低于 0.3 提示能量探索可能不足。',
        R`\mathrm{E\!-\!BFMI}=\frac{\sum_{i=2}^N(E_i-E_{i-1})^2}{\sum_{i=1}^N(E_i-\bar E)^2}`,
      ],
    ],
  },
];
export function FormulaModal({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="reference"
      ref={ref}
      aria-labelledby="formula-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) {
          close();
        }
      }}
    >
      <header>
        <h2 id="formula-title">公式与原理</h2>
        <button onClick={close} aria-label="关闭公式">
          ×
        </button>
      </header>
      <article>
        {sections.map((s) => (
          <section key={s.name}>
            <h3>{s.name}</h3>
            {s.items.map(([label, desc, ...tex]) => (
              <div key={label}>
                <h4>{label}</h4>
                <p>{desc}</p>
                {tex.map((t) => (
                  <MathFormula key={t} tex={t} block />
                ))}
              </div>
            ))}
          </section>
        ))}
        <footer>
          方法来源 · Neal（2003），Hoffman 与 Gelman（2014），Betancourt（2017），Vehtari
          等（2021）。
        </footer>
      </article>
    </dialog>
  );
}
