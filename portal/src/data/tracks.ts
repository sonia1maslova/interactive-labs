type Link = { label: string; href: string };

type TrackEntry = {
  roman: string;
  id: string;
  title: string;
  en: string;
  summary: string;
  chaptersCount: number;
  tags: string[];
  companionLabs: Link[];
};

export type Track = TrackEntry &
  (
    | { status: 'live'; href: string; preview: string; chapterLinks: Link[] }
    | { status: 'upcoming' }
  );

export const tracks: Track[] = [
  {
    roman: 'I',
    id: 'linear-algebra',
    status: 'live',
    title: '线性代数、矩阵分解与高维几何',
    en: 'Track I · Linear Algebra, Decompositions & High-Dim Geometry',
    summary:
      '从一根向量出发，循序走过线性变换、最小二乘正交投影、Ridge/Lasso 正则化、特征流、SVD 低秩逼近、PCA/ICA/CCA/PLS 对比，直到 400 维球壳与维度灾难。',
    chaptersCount: 7,
    tags: ['多页交互读本', '7 章循序推导', '60fps 动态图解'],
    href: './tracks/linear-algebra/',
    preview: './previews/track-linear-algebra.png',
    chapterLinks: [
      { label: '01 线性变换', href: './tracks/linear-algebra/#/01-transforms' },
      { label: '03 Ridge 与 Lasso', href: './tracks/linear-algebra/#/03-regularization' },
      { label: '05 SVD 低秩', href: './tracks/linear-algebra/#/05-svd' },
      { label: '06 PCA / ICA / CCA / PLS', href: './tracks/linear-algebra/#/06-decompositions' },
      { label: '07 400 维球壳', href: './tracks/linear-algebra/#/07-high-dim' },
    ],
    companionLabs: [{ label: '独立矩阵实验台', href: './matrix/' }],
  },
  {
    roman: 'II',
    id: 'bayesian-info',
    status: 'live',
    title: '概率论、信息论与贝叶斯推断',
    en: 'Track II · Probability, Information & Bayesian Inference',
    summary:
      '从最大熵原理、先验与似然、共轭更新与 MCMC 采样，一路延伸到变分推断 (VI)、层级部分池化与 LOO-CV 模型比较。',
    chaptersCount: 7,
    tags: ['最大熵 / KL', 'MCMC / VI', '层级模型'],
    href: './tracks/bayesian-info/',
    preview: './previews/track-bayesian-info.png',
    chapterLinks: [
      { label: '01 最大熵', href: './tracks/bayesian-info/#/01-maxent' },
      { label: '02 共轭更新', href: './tracks/bayesian-info/#/02-bayes-conjugate' },
      { label: '03 HMC 采样', href: './tracks/bayesian-info/#/03-mcmc' },
      { label: '05 层级收缩', href: './tracks/bayesian-info/#/05-hierarchical' },
      { label: '07 LOO-CV', href: './tracks/bayesian-info/#/07-loo-cv' },
    ],
    companionLabs: [
      { label: '信息论与先验沙盒', href: './info-prior/' },
      { label: '贝叶斯 MCMC 实验室', href: './mcmc/' },
    ],
  },
  {
    roman: 'III',
    id: 'statistical-inference',
    status: 'live',
    title: '统计推断、实验设计与因果图',
    en: 'Track III · Statistical Inference, Design & Causal DAGs',
    summary:
      '从 GLM 几何本质、统计功效与赢家诅咒、多重比较谱系 (Bonferroni/FDR/TFCE)、LMM 与空间零模型，延伸到因果 DAG 偏倚。',
    chaptersCount: 7,
    tags: ['GLM / 功效', '多重比较 / LMM', '因果 DAG'],
    href: './tracks/statistical-inference/',
    preview: './previews/track-statistical-inference.png',
    chapterLinks: [
      { label: '01 GLM 几何', href: './tracks/statistical-inference/#/01-glm' },
      { label: '02 赢家诅咒', href: './tracks/statistical-inference/#/02-power-curse' },
      { label: '03 TFCE 多重比较', href: './tracks/statistical-inference/#/03-multiple-testing' },
      { label: '04 嵌套 LMM', href: './tracks/statistical-inference/#/04-lmm' },
      { label: '06 因果 DAG', href: './tracks/statistical-inference/#/06-causal-dag' },
    ],
    companionLabs: [{ label: '非独立性与伪重复实验室', href: './dependence/' }],
  },
  {
    roman: 'IV',
    id: 'signal-dynamics',
    status: 'live',
    title: '信号处理、频谱与神经动力学',
    en: 'Track IV · Signal Processing, Spectra & Neural Dynamics',
    summary:
      '从傅里叶与卷积直觉、滤波器因果性与时频测不准原理，到非周期 1/f、PAC/Granger 耦合，再通往相平面与吸引子动力学。',
    chaptersCount: 7,
    tags: ['时频 / 滤波', '1/f / 耦合', '相平面动力学'],
    href: './tracks/signal-dynamics/',
    preview: './previews/track-signal-dynamics.png',
    chapterLinks: [
      { label: '01 傅里叶缠绕', href: './tracks/signal-dynamics/#/01-fourier-conv' },
      { label: '02 相位滞后', href: './tracks/signal-dynamics/#/02-filter-phase' },
      { label: '03 STFT / 小波', href: './tracks/signal-dynamics/#/03-time-freq' },
      { label: '04 非周期 1/f', href: './tracks/signal-dynamics/#/04-aperiodic' },
      { label: '07 极限环与吸引子', href: './tracks/signal-dynamics/#/07-limit-cycle' },
    ],
    companionLabs: [{ label: '神经信号与统计陷阱实验室', href: './neural-signal/' }],
  },
];
