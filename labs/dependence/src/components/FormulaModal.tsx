import { useEffect, useRef } from 'react';
import { MathFormula } from './MathFormula';
export function FormulaModal({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const notes = [
    [
      '统一框架',
      '重复测量、相邻位置和连续时间点都可能共享信息。观测的协方差决定估计量的不确定性。',
      String.raw`\operatorname{Var}(\hat\beta_{\rm GLS})=(X^\top V^{-1}X)^{-1}`,
    ],
    [
      '嵌套观测',
      '同组的观测共享随机截距或斜率。限制最大似然估计方差分量，Satterthwaite 近似给出斜率检验的分母自由度。',
      String.raw`\nu=\frac{2v^2}{g^\top J^{-1}g},\quad g=\nabla_\psi v,\quad J=\nabla^2_\psi(-\ell_{\rm REML})`,
    ],
    [
      '空间脑图',
      'Spin 旋转整张球面脑图。Moran 谱随机化翻转空间特征向量的系数符号，保留空间自相关。',
      String.raw`\Omega=HWH=U\Lambda U^\top,\quad X^*=U\,\mathrm{diag}(s)\,U^\top X`,
    ],
    [
      '时间序列',
      '预白化先估计相邻时刻的相关，再检验两个残差序列。循环移位和相位随机化提供保留时间结构的参照。',
      String.raw`\tilde x_t=x_t-\hat\phi_x x_{t-1},\quad |\mathcal F(x^*)_k|=|\mathcal F(x)_k|`,
    ],
  ];
  return (
    <dialog
      ref={ref}
      className="formula-modal"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          close();
        }
      }}
      aria-labelledby="formula-title"
    >
      <div>
        <header>
          <h2 id="formula-title">非独立性的统一框架</h2>
          <button aria-label="关闭公式" onClick={close}>
            ×
          </button>
        </header>
        {notes.map(([title, text, tex]) => (
          <section key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
            <MathFormula tex={tex} />
          </section>
        ))}
      </div>
    </dialog>
  );
}
