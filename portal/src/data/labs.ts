type Entry = { number: string; id: string; title: string; en: string; domain: string; question: string; tags: string[] }
export type Lab = Entry & (
  | { status: 'live'; href: string; preview: string; quickLinks: {label: string; href: string}[] }
  | { status: 'upcoming'; plate: 'entropy' | 'signal' }
)
export const labs: Lab[] = [
  {
    "number": "01",
    "id": "mcmc",
    "title": "贝叶斯 MCMC 采样器实验室",
    "en": "Bayesian MCMC Atlas",
    "domain": "贝叶斯计算",
    "question": "为什么强相关后验与漏斗几何会让采样器失效？",
    "tags": [
      "贝叶斯统计",
      "HMC / NUTS",
      "收敛诊断"
    ],
    "status": "live",
    "href": "./mcmc/",
    "preview": "./previews/mcmc.png",
    "quickLinks": [
      {
        "label": "峡谷漫步",
        "href": "./mcmc/?preset=canyon"
      },
      {
        "label": "漏斗魔咒",
        "href": "./mcmc/?preset=funnel"
      },
      {
        "label": "交互回归",
        "href": "./mcmc/?preset=regression"
      }
    ]
  },
  {
    "number": "02",
    "id": "matrix",
    "title": "矩阵与线性代数几何实验室",
    "en": "Linear Algebra & Matrix Lab",
    "domain": "线性代数",
    "question": "SVD、特征值与白化在空间中究竟做了什么变换？",
    "tags": [
      "线性代数",
      "SVD / 特征值",
      "3D 几何"
    ],
    "status": "live",
    "href": "./matrix/",
    "preview": "./previews/matrix.png",
    "quickLinks": [
      {
        "label": "SVD 剧场",
        "href": "./matrix/?module=svd"
      },
      {
        "label": "特征相平面",
        "href": "./matrix/?module=eigen"
      },
      {
        "label": "PCA / 白化",
        "href": "./matrix/?module=pca3d"
      }
    ]
  },
  {
    "number": "03",
    "id": "dependence",
    "title": "非独立性与伪重复实验室",
    "en": "Dependence & Pseudoreplication Atlas",
    "domain": "统计与零模型",
    "question": "忽略嵌套、空间与时间依赖如何让假阳性率飙到 40%+？",
    "tags": [
      "LMM 混合效应",
      "Spin / Moran",
      "AR(1) 预白化"
    ],
    "status": "live",
    "href": "./dependence/",
    "preview": "./previews/dependence.png",
    "quickLinks": [
      {
        "label": "嵌套 LMM",
        "href": "./dependence/?module=lmm"
      },
      {
        "label": "空间零模型",
        "href": "./dependence/?module=spatial"
      },
      {
        "label": "时间预白化",
        "href": "./dependence/?module=temporal"
      }
    ]
  },
  {
    "number": "04",
    "id": "info-prior",
    "title": "信息论与贝叶斯先验沙盒",
    "en": "Information Theory & Prior Lab",
    "domain": "信息论与先验",
    "question": "香农熵、KL 非对称性与 Jeffreys 重参数化不变性如何直觉化？",
    "tags": [
      "香农熵 / KL 散度",
      "Jeffreys 先验",
      "共轭更新"
    ],
    "status": "live",
    "href": "./info-prior/",
    "preview": "./previews/info-prior.png",
    "quickLinks": [
      {
        "label": "KL 非对称",
        "href": "./info-prior/?module=entropy&preset=kl_asymmetry"
      },
      {
        "label": "Jeffreys 不变性",
        "href": "./info-prior/?module=jeffreys&preset=flat_trap"
      },
      {
        "label": "共轭更新",
        "href": "./info-prior/?module=conjugate&preset=prior_vs_data"
      }
    ]
  },
  {
    "number": "05",
    "id": "neural-signal",
    "title": "神经信号处理与统计陷阱实验室",
    "en": "Neural Signal & PAC/Granger Lab",
    "domain": "神经信号处理",
    "question": "滤波伪迹、共源混叠与 1/f 斜率如何伪造出虚假的神经耦合？",
    "tags": [
      "Morlet / Hilbert",
      "假 PAC / Granger",
      "1/f IRASA"
    ],
    "status": "live",
    "href": "./neural-signal/",
    "preview": "./previews/neural-signal.png",
    "quickLinks": [
      {
        "label": "假 PAC",
        "href": "./neural-signal/?module=pac&preset=asymmetry_trap"
      },
      {
        "label": "拼接振铃",
        "href": "./neural-signal/?module=splice&preset=seam_ringing"
      },
      {
        "label": "假 Granger",
        "href": "./neural-signal/?module=granger&preset=common_source_trap"
      },
      {
        "label": "1/f IRASA",
        "href": "./neural-signal/?module=aperiodic&preset=slope_tilt_trap"
      }
    ]
  }
]
