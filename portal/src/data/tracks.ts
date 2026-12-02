type Link = { label: string; href: string }

type TrackEntry = {
  roman: string
  id: string
  title: string
  en: string
  summary: string
  chaptersCount: number
  tags: string[]
  companionLabs: Link[]
}

export type Track = TrackEntry & (
  | { status: 'live'; href: string; preview: string; chapterLinks: Link[] }
  | { status: 'upcoming' }
)

export const tracks: Track[] = [
  {
    roman: 'I', id: 'linear-algebra', status: 'live',
    title: '线性代数、矩阵分解与高维几何',
    en: 'Track I · Linear Algebra, Decompositions & High-Dim Geometry',
    summary: '从一根向量出发，循序走过线性变换、最小二乘正交投影、Ridge/Lasso 正则化、特征流、SVD 低秩逼近、PCA/ICA/CCA/PLS 对比，直到 400 维球壳与维度灾难。',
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
    companionLabs: [
      { label: '独立矩阵实验台', href: './matrix/' },
    ],
  },
  {
    roman: 'II', id: 'bayesian-info', status: 'upcoming',
    title: '概率论、信息论与贝叶斯推断',
    en: 'Track II · Probability, Information & Bayesian Inference',
    summary: '从最大熵原理、先验与似然、共轭更新与 MCMC 采样，一路延伸到变分推断 (VI)、层级部分池化与 LOO-CV 模型比较。',
    chaptersCount: 7,
    tags: ['最大熵 / KL', 'MCMC / VI', '层级模型'],
    companionLabs: [
      { label: '信息论与先验沙盒', href: './info-prior/' },
      { label: '贝叶斯 MCMC 实验室', href: './mcmc/' },
    ],
  },
  {
    roman: 'III', id: 'statistical-inference', status: 'upcoming',
    title: '统计推断、实验设计与因果图',
    en: 'Track III · Statistical Inference, Design & Causal DAGs',
    summary: '从 GLM 几何本质、统计功效与赢家诅咒、多重比较谱系 (Bonferroni/FDR/TFCE)、LMM 与空间零模型，延伸到因果 DAG 偏倚。',
    chaptersCount: 7,
    tags: ['GLM / 功效', '多重比较 / LMM', '因果 DAG'],
    companionLabs: [
      { label: '非独立性与伪重复实验室', href: './dependence/' },
    ],
  },
  {
    roman: 'IV', id: 'signal-dynamics', status: 'upcoming',
    title: '信号处理、频谱与神经动力学',
    en: 'Track IV · Signal Processing, Spectra & Neural Dynamics',
    summary: '从傅里叶与卷积直觉、滤波器因果性与时频测不准原理，到非周期 1/f、PAC/Granger 耦合，再通往相平面与吸引子动力学。',
    chaptersCount: 7,
    tags: ['时频 / 滤波', '1/f / 耦合', '相平面动力学'],
    companionLabs: [
      { label: '神经信号与统计陷阱实验室', href: './neural-signal/' },
    ],
  },
]
