# 矩阵与线性代数几何直觉交互式可视化实验室 (`matrix_lab`)
## 视觉设计系统、交互美学与数值架构规范 (DESIGN_SPEC v1.0)

> **Lead Designer & Architect**: Gemini 4 Neon  
> **Target Directory**: `D:\Antigravity_projects\视频制作\线性代数\matrix_lab\`  
> **隔离红线**: 严禁触碰根目录既有的 `.tooling/`、`node_modules/`、`STORAGE_AND_SYNC.md`；本工程完全独立，使用 `npm` + Vite + React + TypeScript + KaTeX + Vitest。

---

## 1. 审美定位与核心设计哲学

融合 **3Blue1Brown 的几何直觉美感** 与 **Distill.pub / 瑞士现代主义学术出版排版**：
1. **画布即舞台（Canvas-First Editorial Space）**：桌面端 74% 以上宽度留给高帧率 Retina 数学画布；录屏纯净模式下画布占满 100% 视口。
2. **零廉价工程面板感（Anti-Dashboard Craft）**：禁用重阴影卡片堆叠、禁用刺眼渐变、禁用多余圆角胶囊边框、禁用杂乱弹窗。全界面仅用 **1px 精细发丝线（hairline rules）**、克制的留白层级、严格的等宽数字对齐（`tabular-nums`）与出版级 KaTeX 数学排版构建秩序。
3. **语义色一以贯之（Semantic Mathematical Color Language）**：跨全部 5 个模块、亮/暗双主题保持完全一致的向量与流形色彩语义，观众看一眼即懂几何角色。
4. **物理级丝滑运动（Broadcast-Ready 60fps Motion）**：所有预设切换、时间轴推进、白化变换均采用三次/五次缓动插值（`cubic-bezier` / `easeInOutCubic`），零瞬移跳变；适配 `window.devicePixelRatio`（Retina 抗锯齿）与 0.5px 网格对齐。

---

## 2. 双主题色彩令牌系统（Pixel-Exact Tokens）

在 `src/styles/tokens.css` 中通过 `[data-theme="ivory"]`（默认）与 `[data-theme="obsidian"]` 定义，Canvas 渲染器共享同一套 TypeScript 颜色对象（`src/render/themePalette.ts`），确保 DOM 与 Canvas 色阶 100% 统一。

### 2.1 主题 A：学术暖象牙 (`ivory` — 学术网站嵌入默认)
| Token | Hex / RGBA | 用途 |
| :--- | :--- | :--- |
| `--bg-canvas` | `#FAF7F2` | 主画布暖象牙出版纸底色 |
| `--bg-panel` | `#F4EFE6` | 右侧参数控制栏暖羊皮纸底色 |
| `--bg-header` | `#F7F3EC` | 顶部导航栏 |
| `--bg-hud` | `rgba(250, 247, 242, 0.88)` | 画布浮层 HUD（配 `backdrop-filter: blur(12px)`） |
| `--bg-control` | `#EDE7DC` | 按钮/滑块轨道/分段器底色 |
| `--bg-control-hover` | `#E4DDD0` | 悬停底色 |
| `--border` | `#DDD5C7` | 1px 主发丝分割线 |
| `--border-subtle` | `#EAE3D7` | 次级分割线 |
| `--ink-primary` | `#191815` | 主文字（暖炭黑） |
| `--ink-secondary` | `#565148` | 次要说明与标签 |
| `--ink-muted` | `#8A8377` | 辅助角标与刻度 |
| `grid.refMinor` | `rgba(25, 24, 21, 0.055)` | 原始参考次网格 |
| `grid.refMajor` | `rgba(25, 24, 21, 0.13)` | 原始参考主网格 |
| `grid.axis` | `rgba(25, 24, 21, 0.36)` | 坐标主轴 |
| `grid.transMinor` | `rgba(26, 102, 134, 0.14)` | 变换后次网格（普鲁士蓝） |
| `grid.transMajor` | `rgba(26, 102, 134, 0.34)` | 变换后主网格 |
| `math.iHat` | `#118A62` | 基向量 $\hat{i}$ / 第 1 列（翠绿） |
| `math.jHat` | `#D1483E` | 基向量 $\hat{j}$ / 第 2 列（赤陶珊瑚红） |
| `math.kHat` | `#C68516` | 基向量 $\hat{k}$ / 第 3 列（琥珀金） |
| `math.eigen1` | `#C47B12` | 主特征方向 $v_1$ / 左奇异 $u_1$ / PC1 / 列空间 |
| `math.eigen2` | `#7A4BB8` | 次特征方向 $v_2$ / 左奇异 $u_2$ / PC2 |
| `math.vectorB` | `#1D639B` | 目标向量 $b$ / 投影 $\hat{b}$ / 测试向量（学术钴蓝） |
| `math.residual` | `#BC355C` | 零空间 `Null(A)` / 投影残差 $e$（玫红虚线 `[5,4]`） |
| `math.areaPos` | `rgba(17, 138, 98, 0.14)` | 正行列式定向面积填充 |
| `math.areaNeg` | `rgba(209, 72, 62, 0.16)` | 负行列式定向翻转填充（叠加 45° 细斜线纹理） |

### 2.2 主题 B：3B1B 深邃曜石 (`obsidian` — 科普视频录屏/演示模式)
| Token | Hex / RGBA | 用途 |
| :--- | :--- | :--- |
| `--bg-canvas` | `#090D16` | 深邃曜石底色（中心 `#0E1526` → 边缘 `#070A12` 极微径向晕影） |
| `--bg-panel` | `#0D1320` | 右侧控制栏 |
| `--bg-header` | `#0B101C` | 顶部导航栏 |
| `--bg-hud` | `rgba(13, 19, 32, 0.84)` | 画布浮层 HUD（配 `backdrop-filter: blur(14px)`） |
| `--bg-control` | `#151D2F` | 控件底色 |
| `--bg-control-hover` | `#1E2940` | 控件悬停 |
| `--border` | `rgba(226, 232, 240, 0.12)` | 1px 发丝线 |
| `--border-subtle` | `rgba(226, 232, 240, 0.06)` | 次级发丝线 |
| `--ink-primary` | `#F2EFE9` | 暖星光象牙白（不刺眼） |
| `--ink-secondary` | `#A2ADBF` | 次要文字 |
| `--ink-muted` | `#637086` | 辅助刻度 |
| `grid.refMinor` | `rgba(242, 239, 233, 0.045)` | 原始参考次网格 |
| `grid.refMajor` | `rgba(242, 239, 233, 0.11)` | 原始参考主网格 |
| `grid.axis` | `rgba(242, 239, 233, 0.32)` | 坐标主轴 |
| `grid.transMinor` | `rgba(88, 196, 221, 0.14)` | 变换后次网格（3B1B 青蓝） |
| `grid.transMajor` | `rgba(88, 196, 221, 0.36)` | 变换后主网格 |
| `math.iHat` | `#3BD4A2` | 基向量 $\hat{i}$（荧光翠绿） |
| `math.jHat` | `#FF6B6B` | 基向量 $\hat{j}$（荧光珊瑚红） |
| `math.kHat` | `#F7B955` | 基向量 $\hat{k}$（琥珀金） |
| `math.eigen1` | `#F7C948` | 主特征方向 / 主奇异轴 / PC1 / 列空间（3B1B 金） |
| `math.eigen2` | `#B886F8` | 次特征方向 / 次奇异轴 / PC2（星云紫） |
| `math.vectorB` | `#58C4DD` | 目标向量 $b$ / 投影 $\hat{b}$（3B1B 亮青） |
| `math.residual` | `#FF5C8A` | 零空间 / 残差 $e$（荧光玫红虚线 `[5,4]`） |
| `math.areaPos` | `rgba(59, 212, 162, 0.17)` | 正行列式面积填充 |
| `math.areaNeg` | `rgba(255, 107, 107, 0.19)` | 负行列式面积填充（叠加 45° 细斜线纹理） |

---

## 3. 排版系统与版式构图

### 3.1 字体栈（100% 本地离线稳定，无网络闪烁）
- **标题/学术衬线**：`'Noto Serif SC', 'Source Han Serif SC', 'STSong', Georgia, serif`
- **界面无衬线**：`'Inter', 'PingFang SC', 'Microsoft YaHei UI', 'Segoe UI', system-ui, sans-serif`
- **数学/数值等宽**：`'JetBrains Mono', 'Cascadia Mono', 'Consolas', monospace`（强制 `font-variant-numeric: tabular-nums;`）
- **公式渲染**：本地打包 `katex`（含其自带字体，Vite 打包至 `dist/assets/`，完全零外网依赖）。

### 3.2 视口构图（1440×900 基准，无外层页面滚动）
1. **顶部极简顶栏（高度 `52px`，底部 `1px solid var(--border)`）**：
   - 左侧：极简几何 SVG 标志（剪切单位正方形） + **`矩阵几何实验室`**（`15px` 600） + 小字英文副标 `LINEAR ALGEBRA LAB`（`10px` 大写宽字距）。
   - 中部：5 个模块下划线切换栏（`01 线性变换与秩` · `02 SVD 分解剧场` · `03 特征值与相平面` · `04 正交投影与 QR` · `05 协方差·PCA·3D`），选中项底部 `2px` 语义色强调线。
   - 右侧：
     - 主题切换按钮（太阳/星月图标 + `象牙` / `曜石`，快捷键 `T`）
     - **`录屏纯净模式`** 按钮（摄像机/全屏图标 + `录屏`，快捷键 `P`）
2. **主工作区（`height: calc(100vh - 52px)`，Flex 水平布局）**：
   - **左侧数学舞台（`flex: 1; min-width: 0; position: relative;`）**：
     - 全尺寸 Retina `<canvas>`，支持高帧率拖拽、滚轮缩放、空白处平移。
     - **左上角浮层徽章（Editorial Formula HUD）**：当前模块中文名 + 实时 KaTeX 方程/状态摘要（例如 `$A = U\Sigma V^T$`、当前几何阶段），半透明毛玻璃底 + 1px 发丝边，距左上 `16px`，不遮挡原点。
     - **底部居中电影感时间轴控制条（Cinema Transport Dock）**：在具备动画/时间轴的模块中展示，含：播放/暂停按钮（`Space`）、重置（`R`）、速度切换（`0.5× / 1× / 1.5×`）、带阶段刻度的平滑进度条（SVD 显示 `I · Vᵀ · Σ · U`，Gram-Schmidt 显示 `q₁ · 投影 · 正交化 · q₂`，白化显示 `原始 · 白化`）。
     - **左下角交互提示**：极淡 `11px` 提示（`拖拽画布基向量 · 空格播放 · P 录屏模式`），进入录屏模式后自动隐藏。
   - **右侧参数控制栏（固定宽度 `364px`，左侧 `1px solid var(--border)`，内部垂直滚动，自定义细滚动条）**：
     - **区块一：矩阵实时编辑器 (`MatrixEditor`)** — 教科书式大括号 `[ ]` 排版，单元格支持**鼠标横向拖拽无级微调（`ew-resize`）**与**点击键盘精确输入**；第 1 列微染 `iHat` 色，第 2 列微染 `jHat` 色，第 3 列（3D）微染 `kHat` 色。
     - **区块二：精选几何预设（2 列精致网格按钮）** — 点击触发 `650ms` 丝滑缓动变形，绝不生硬跳变。
     - **区块三：模块专属参数/开关**（滑块、子模式分段器、叠加层开关）。
     - **区块四：实时数值遥测条（Telemetry Grid）** — 1px 发丝线分隔的 2–3 列等宽数据，实时展示关键不变量。
     - **区块五：几何直觉批注（Distill-style Intuition Note）** — 2–3 行随矩阵状态动态演变的数学洞察（例如检测到负行列式定向翻转、秩亏塌缩、复特征值螺旋、条件数过大等立即给出严谨简明解读）。

### 3.3 视频录屏纯净模式（Presentation Mode — 快捷键 `P` / `Esc` 退出）
- 一键收起顶栏与右侧参数栏，画布扩展至 `100vw × 100vh` 无干扰纯净画面（适配 16:9 / 1080p OBS 录屏）。
- 保留：
  1. 左上角极简公式徽章（可单独一键隐藏/显示，满足不同剪辑需求）。
  2. 底部半透明极简悬浮播放条（鼠标静止 3 秒后可淡出至 15% 透明度，鼠标移动即唤醒；含播放/暂停、时间轴拖动、预设快切小点与「退出录屏 `Esc`」按钮）。
- 隐藏所有交互操作提示文字、辅助 UI 噪点，确保截图与录屏画面媲美 3Blue1Brown 成片。

---

## 4. 五大交互模块详细规格

### 模块 01：`01 线性变换与秩` (`transform`)
- **数学核心**：$T(x) = Ax$，$A \in \mathbb{R}^{2\times 2}$，定向面积 $\det(A)$，秩 $\text{rank}(A)$，列空间 $\text{Col}(A)$ 与零空间 $\text{Null}(A)$。
- **画布视觉分层**：
  1. 原始参考网格 + 坐标轴刻度 + 虚线参考单位圆。
  2. 随时间轴 $t \in [0, 1]$ 按 $M(t) = (1-\alpha)I + \alpha A$ 丝滑变形的网格（主线/次线清晰分明）。
  3. 变形后的单位正方形（定向平行四边形）：$\det(A) > 0$ 为翠绿半透明；$\det(A) < 0$ 为珊瑚红 + 45° 斜线阴影 + 顺/逆时针翻转指示弧。
  4. 变形后的单位圆（平滑椭圆曲线，120 采样点）。
  5. **秩亏流形自动可视化**（当 $|\det(A)| < 0.035$ 时平滑淡入）：
     - 贯穿画布的金色发光 **列空间直线 `Col(A)`**（秩 0 时高亮原点）；
     - 贯穿画布的玫红虚线 **零空间直线 `Null(A)`**（标明 $Av = 0$），并在动画播放时展示若干沿零空间分布的样本点顺滑塌缩汇入原点！
  6. 可选测试向量 $v$（画布可拖拽）及其像 $Av$。
  7. 基向量 $A\hat{i}$、$A\hat{j}$ 末端带交互拖拽光环（悬停放大，按住 `Shift` 自动吸附到 0.5 整数格或共线秩亏态）。
- **预设**：单位矩阵 `I`、旋转 `60°`、水平剪切、非均匀缩放、镜像反射 `det<0`、**秩亏塌缩 `Rank 1`**、投影至 $y=x$、零矩阵 `Rank 0`。
- **遥测指标**：`det(A)`（含定向符号）、`rank(A)`、`tr(A)`、`‖A‖_F`。

### 模块 02：`02 SVD 分解剧场` (`svd`)
- **数学核心**：$A = U \Sigma V^T$，$\sigma_1 \ge \sigma_2 \ge 0$，$U, V \in O(2)$，条件数 $\kappa(A) = \sigma_1 / \sigma_2$，Rank-1 最优逼近 $A_1 = \sigma_1 u_1 v_1^T$。
- **三幕连续动画时间轴（`t ∈ [0, 1]`）**：
  - **第一幕 `t ∈ [0, 1/3]` — $V^T$ 正交旋转对齐**：单位圆与输入右奇异基 $(v_1, v_2)$ 绕原点刚性旋转，直至 $(v_1, v_2)$ 与标准坐标轴 $(e_1, e_2)$ 完全重合；绘制淡雅的旋转扫掠圆弧。
  - **第二幕 `t ∈ [1/3, 2/3]` — $\Sigma$ 沿坐标轴纯拉伸**：沿 $x$ 轴由 $1 \to \sigma_1$、沿 $y$ 轴由 $1 \to \sigma_2$ 纯粹缩放，单位圆优雅演变为轴对齐椭圆；在半轴旁绘制精准尺寸标尺 `σ₁` 与 `σ₂`（若 $\sigma_2 = 0$ 则直观压扁至 $x$ 轴线段）。
  - **第三幕 `t ∈ [2/3, 1]` — $U$ 输出空间旋转/反射**：将拉伸后的椭圆刚性旋转（当 $\det(A) < 0$ 时平滑沿反射轴翻转并标出 `反射` 标记）至最终左奇异基 $(u_1, u_2)$ 方向，在 $t=1$ 时与 $A\hat{i}, A\hat{j}$ 完美重合！
- **特色视觉组件**：
  - **右上角奇异值谱条 HUD**：直观展示 $\sigma_1, \sigma_2$ 比例柱状条、能量占比 $\sigma_1^2/(\sigma_1^2+\sigma_2^2)$ 与条件数 $\kappa$。
  - **Rank-1 低秩逼近叠加开关**：一键在椭圆上叠加 $A_1 = \sigma_1 u_1 v_1^T$ 的一维主轴投影线段，并绘出椭圆采样点到 Rank-1 线段的垂直误差垂线（最大误差恰为 $\sigma_2$）。
  - 右侧面板实时展示分解后的 2×2 矩阵 $U$、$\Sigma$、$V^T$ 精确数值。
- **预设**：剪切拉伸、高条件数病态矩阵 (`κ ≈ 14`)、奇异秩 1 (`σ₂=0`)、对称正定 (`U=V`)、含反射变换 (`det<0`)、近圆微扰。

### 模块 03：`03 特征值与相平面` (`eigen`)
- **数学核心**：$Av = \lambda v$，特征方程 $\lambda^2 - \text{tr}(A)\lambda + \det(A) = 0$，判别式 $\Delta = \text{tr}(A)^2 - 4\det(A)$；实特征值、亏损退化（Jordan 块）、复共轭特征值 $\alpha \pm i\beta$。
- **画布视觉分层**：
  1. **相平面向量场与流线**：基于连续动力系统场 $(A - I)x$（或离散位移场 $Ax - x$）绘制细腻渐隐流线与微箭头，清晰呈现鞍点/汇点/源点/中心/螺旋态势。
  2. **不变特征直线**：当 $\Delta \ge 0$ 时，以金色与紫色绘出过原点的完整特征直线，并用箭头展示 $v_i \mapsto \lambda_i v_i$ 的纯缩放倍数（$\lambda_i < 0$ 时标注反向翻转）；亏损矩阵（$\Delta = 0$ 且非标量阵）仅显一条特征直线并醒目标注 `亏损退化 (几何重数=1)`。
  3. **迭代轨迹动画 $A^k x_0$**：画布上可自由拖拽初始向量 $x_0$，实时绘制 $x_0, Ax_0, A^2x_0, \dots, A^8x_0$ 离散轨道点与平滑连弧（带播放步进动画）。
  4. **右下角联动「复平面特征值根轨迹图」Inset (`214×184px`)**：独立小型精绘坐标系，含实轴 $\text{Re}(\lambda)$、虚轴 $\text{Im}(\lambda)$、单位圆 $|\lambda|=1$ 虚线、实时 $\lambda_1, \lambda_2$ 亮点及历史拖动轨迹尾迹！
  5. **连续过渡滑块（`实特征 → 亏损剪切 → 复旋转`）**：让观众一滑到底，亲眼见证两条实特征直线靠拢、重合为亏损剪切线、再分裂跃入复平面变为螺旋！
- **预设**：双曲鞍点、稳定节点 (汇)、亏损剪切 (Jordan)、纯旋转中心、螺旋吸引、螺旋发散。

### 模块 04：`04 正交投影与 QR` (`projection`)
- **三大子视图无缝切换**（面板顶部精致分段器）：
  1. **`向量正交投影`**：
     - 画布可拖拽子空间方向向量 $a$ 与目标向量 $b$。
     - 展示子空间直线 $\mathcal{S} = \text{span}(a)$、投影向量 $\hat{b} = Pb$、玫红虚线残差 $e = b - \hat{b}$、**严格直角正交符号 `∟`**、以及以 $b$ 为圆心、$\|e\|$ 为半径与子空间 $\mathcal{S}$ 恰好相切的「最近距离圆」！
     - 右侧实时给出投影矩阵 $P = A(A^TA)^{-1}A^T$（并验证 $P^2=P, P^T=P$）与法方程 $a^T(b - \hat{x}a) = 0$。
  2. **`最小二乘回归几何`**：
     - 画布展示可拖拽的二维数据点集 $(x_i, y_i)$（默认 6 个点，支持直接拖拽任意数据点实时重算！）与最优拟合直线 $y = \hat{\beta}_0 + \hat{\beta}_1 x$。
     - 每个数据点到直线的垂直残差线段 $e_i$（玫红）及可选「残差平方和几何正方形」视觉化，直观呈现最小化 $\|Ax - b\|_2^2$；同步展示法方程解 $\hat{\beta} = (A^TA)^{-1}A^Tb$ 与 $R^2$、RMSE。
  3. **`Gram-Schmidt / QR 分解剧场`**：
     - 画布可拖拽二维基向量 $a_1, a_2$，通过四幕连续时间轴 `t ∈ [0, 1]` 逐步演示：
       - `① 归一化 a₁ → q₁`（标出 $r_{11}=\|a_1\|$）
       - `② 投影 a₂ 至 q₁`（标出分量 $r_{12}q_1$ 与直角符号）
       - `③ 减去投影得正交向量 u₂`（动画展示 $a_2$ 沿垂直路径滑动消去平行分量）
       - `④ 归一化 u₂ → q₂`（标出 $r_{22}=\|u_2\|$，完成标准正交基 $(q_1, q_2)$ 落在单位圆上）
     - 右侧实时给出分解矩阵 $Q$、上三角矩阵 $R$ 及正交性残差 $\|Q^TQ - I\|_F$。

### 模块 05：`05 协方差·PCA·3D` (`pca3d`)
- **双核心视图切换**（面板顶部清晰分段器）：
  1. **`协方差 · PCA · 白化`**（默认视图）：
     - 确定性种子生成 $N = 150$ 个二维数据点（零均值居中），支持通过滑块调节 $\sigma_x, \sigma_y$、相关系数 $\rho \in [-0.95, 0.95]$ 或旋转角，也支持在画布上直接拖拽主椭圆控制柄改变点云拉伸与倾角。
     - 绘出 $1\sigma, 2\sigma, 3\sigma$ **马氏距离等高椭圆**，与主成分正交轴 `PC1`（金色）、`PC2`（紫色）。
     - **PCA 降维误差开关**：显示所有样本点向 `PC1` 垂足投影的细虚线及投影点，实时读出 `PC1 解释方差比` 与 `降维均方误差 λ₂`。
     - **一键白化动画（`PCA 白化` vs `ZCA 白化`）**：时间轴 `t ∈ [0, 1]` 丝滑插值变换矩阵 $W(t)$（`PCA`: 先旋转对齐再缩放至单位圆；`ZCA`: $Q\Lambda^{-1/2}Q^T$ 保持空间原始朝向的同时将斜椭圆拉成标准正圆！），右侧实时展示变换后样本协方差 $\Sigma(t)$ 精确收敛至 $I_2$。
  2. **`3D 线性变换与体积塌缩`**（自研零依赖 60fps 透视 3D Canvas 引擎）：
     - 鼠标自由左键拖拽轨道旋转（带平滑惯性阻尼）、滚轮缩放。
     - 绘出带深度衰减的 3D 参考地面网格与坐标轴、变换后的 3D 平行六面体（半透明面片按深度排序 Painter's Algorithm + 细腻边缘高光 + 法线明暗着色）、带立体箭头锥体的基向量 $A\hat{i}$（翠绿）、$A\hat{j}$（珊瑚红）、$A\hat{k}$（琥珀金）。
     - 时间轴 `t ∈ [0, 1]` 丝滑演示单位立方体 $[0,1]^3 \to A([0,1]^3)$ 的连续变形：
       - `rank = 3`：标注体积缩放倍数 $|\det(A)|$ 及定向翻转告警（$\det < 0$）；
       - `rank = 2`（平面塌缩）：高亮显示塌缩后的金色二维列空间平面，并用玫红虚线穿透绘制一维零空间直线；
       - `rank = 1`（直线塌缩）：高亮显示一维列空间直线。
     - 3×3 实时矩阵编辑器 + 6 个 3D 预设（3D 剪切、绕轴旋转、各向异性缩放、镜像反射、**塌缩至平面 `Rank 2`**、**塌缩至直线 `Rank 1`**）。

---

## 5. URL 状态同步与静态部署规范

- 支持以下 URL 查询参数以便学术网站 `<iframe>` 精准嵌入与自动化截图验证：
  - `?module=transform|svd|eigen|projection|pca3d`
  - `&theme=ivory|obsidian`
  - `&present=1`（直接进入录屏纯净模式）
  - `&sub=project|lsq|qr`（模块 4 子视图）或 `&sub=pca|3d`（模块 5 子视图）
  - `&t=0.0..1.0`（指定初始时间轴进度，且默认暂停在该帧便于截图/嵌入）
  - `&preset=<presetId>`（指定初始预设）
- `vite.config.ts` 必须配置 `base: './'`，确保 `npm run build` 产出的 `matrix_lab/dist/` 可直接离线或挂载到任意子路径静态托管。

---

## 6. 纯 TypeScript 线性代数数值内核与测试验收标准

所有数值算法位于 `matrix_lab/src/math/`，零外部数学库依赖，全部双精度浮点（IEEE-754 `number`），并由 `matrix_lab/src/math/__tests__/*.test.ts` 通过 `vitest` 严格自证：

1. **`svd2.ts`**：
   - $\|U \Sigma V^T - A\|_F < 10^{-10}$
   - $\|U^T U - I\|_F < 10^{-10}$ 且 $\|V^T V - I\|_F < 10^{-10}$
   - $\sigma_1 \ge \sigma_2 \ge 0$
   - 覆盖测试用例：常规非对称阵、奇异秩 1 阵、零矩阵、反射阵（$\det < 0$）、标量阵/重奇异值阵（$\sigma_1 = \sigma_2$）、高条件数病态矩阵（$\kappa \ge 10^5$）；同时验证 `svdStepMatrix(svd, 0) === I` 且 `svdStepMatrix(svd, 1) ≈ A`（误差 `< 1e-10`）。
2. **`eigen2.ts`**：
   - 实/复特征值均满足 $\text{tr}(A) = \lambda_1 + \lambda_2$ 与 $\det(A) = \lambda_1 \lambda_2$（误差 `< 1e-10`）；
   - 所有实特征向量满足 $\|A v_i - \lambda_i v_i\|_2 < 10^{-10}$ 且 $\|v_i\|_2 = 1$；
   - 正确识别亏损矩阵（Jordan 块：`kind === 'repeated-defective'`）、标量阵（`kind === 'repeated-scalar'`）、复共轭对（`kind === 'complex'`）。
3. **`qrProjection.ts`**：
   - Gram-Schmidt / QR 分解满足 $\|Q^T Q - I\|_F < 10^{-10}$、$\|QR - A\|_F < 10^{-10}$、$R$ 下三角元素绝对值 `< 1e-12`、对角线非负；
   - 投影矩阵 $P = A(A^T A)^{-1}A^T$ 满足幂等性 $\|P^2 - P\|_F < 10^{-10}$、对称性 $\|P^T - P\|_F < 10^{-10}$、残差正交性 $\|A^T(b - \hat{b})\|_2 < 10^{-10}$；
   - 覆盖 2D 投影与多点最小二乘回归（如 $m \times 2$ 矩阵）。
4. **`pcaWhitening.ts`**：
   - PCA 白化与 ZCA 白化变换后的样本协方差矩阵均满足 $\|\Sigma_{\text{white}} - I_2\|_F < 10^{-10}$；
   - 验证 ZCA 白化保持对称变换性（$W_{\text{ZCA}}^T = W_{\text{ZCA}}$）且与原始方向最接近；
   - 验证主成分轴正交且特征值之和等于总方差 $\text{tr}(\Sigma)$。
5. **`mat3.ts`**：
   - 验证 3×3 行列式、秩判定（Rank 3 / 2 / 1 / 0）、零空间向量满足 $\|Av\|_2 < 10^{-10}$。

---

## 7. 目录结构规划

```text
D:\Antigravity_projects\视频制作\线性代数\matrix_lab\
├── DESIGN_SPEC.md
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── styles/
│   │   ├── tokens.css
│   │   └── layout.css
│   ├── math/
│   │   ├── mat2.ts
│   │   ├── svd2.ts
│   │   ├── eigen2.ts
│   │   ├── qrProjection.ts
│   │   ├── pcaWhitening.ts
│   │   ├── mat3.ts
│   │   ├── easing.ts
│   │   └── __tests__/
│   │       ├── svd2.test.ts
│   │       ├── eigen2.test.ts
│   │       ├── qrProjection.test.ts
│   │       ├── pcaWhitening.test.ts
│   │       └── mat3.test.ts
│   ├── render/
│   │   ├── themePalette.ts
│   │   ├── canvas2d.ts          # DPR 适配、世界↔屏幕坐标变换、网格、发光向量箭头、直角标记、斜线纹理
│   │   ├── canvas3d.ts          # 轻量 3D 透视相机、轨道控制、深度排序平行六面体与 3D 箭头
│   │   └── stages/
│   │       ├── renderTransform.ts
│   │       ├── renderSvd.ts
│   │       ├── renderEigen.ts
│   │       ├── renderProjectionQr.ts
│   │       └── renderPca3d.ts
│   ├── components/
│   │   ├── Header.tsx
│   │   ├── MathFormula.tsx      # KaTeX 封装组件
│   │   ├── MatrixEditor.tsx     # 教科书式括号 + 拖拽微调 + 点击输入（支持 2×2 与 3×3）
│   │   ├── TransportDock.tsx    # 底部电影感时间轴/播放控制条（适配普通模式与录屏纯净模式）
│   │   ├── TelemetryGrid.tsx    # 发丝线等宽指标条
│   │   └── InteractiveCanvas.tsx# 统一 60fps requestAnimationFrame 循环 + 鼠标/触控拖拽/滚轮缩放管理
│   └── modules/
│       ├── types.ts
│       ├── presets.ts
│       ├── TransformPanel.tsx
│       ├── SvdPanel.tsx
│       ├── EigenPanel.tsx
│       ├── ProjectionQrPanel.tsx
│       └── Pca3dPanel.tsx
└── dist/                        # npm run build 产出的纯静态可部署包
```
