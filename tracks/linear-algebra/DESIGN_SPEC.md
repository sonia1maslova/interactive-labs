# 专题 I · 线性代数、矩阵分解与高维几何 — Design & Architecture Specification

> **Document Role**: Authoritative pedagogical architecture, reading layout, pure-TS math specification, and verification gate for `tracks/linear-algebra/`.  
> **Target Directory**: `D:\Antigravity_projects\interactive-labs\tracks\linear-algebra\`  
> **Governed By**: `D:\Antigravity_projects\interactive-labs\EDITORIAL_PRINCIPLES.md`

---

## 1. Track Identity, Routing & Editorial Shell

- **Track Title**: `线性代数、矩阵分解与高维几何` · `Track I · Linear Algebra & Geometry`
- **Aesthetic Mode**: **Multi-Page Interactive Editorial Book** (Distill.pub / Bartosz Ciechanowski / Seeing Theory reading flow — **NOT** a dense 3-column lab cockpit!).
- **Hash Routing (`#/...`)** so browser refresh (`F5`), deep links, GitHub Pages, and local `file://` all work seamlessly:
  - `#/` — **专题导读与 7 章路线图** (`00`)
  - `#/01-transforms` — **第 01 章：矩阵是空间的揉捏（线性变换、行列式与秩）**
  - `#/02-projection` — **第 02 章：最小二乘只是“找最近的影子”（正交投影）**
  - `#/03-regularization` — **第 03 章：给系数画一个预算圈（Ridge $L_2$ 与 Lasso $L_1$ 几何）**
  - `#/04-eigen` — **第 04 章：只伸缩、不拐弯的骨架方向（特征值与连续流 $e^{At}$）**
  - `#/05-svd` — **第 05 章：长方形矩阵的万用骨架（SVD 与低秩逼近）**
  - `#/06-decompositions` — **第 06 章：论文里的四大分解一次分清（PCA · ICA · CCA · PLS）**
  - `#/07-high-dim` — **第 07 章：维度灾难：为什么 400 个脑区彻底颠覆三维直觉**

### 1.1 Color Tokens & Typography (`src/styles/tokens.css`)
Identical to `EDITORIAL_PRINCIPLES.md` / `labs/dependence`:
- `light` (default): `--bg-page: #F7F4EE`, `--bg-surface: #FCFBF8`, `--bg-surface-subtle: #EFECE4`, `--bg-canvas: #FAF8F3`, `--border-subtle: #E4DFD3`, `--border-strong: #CFC8B8` (for unfilled range tracks), `--ink-primary: #18222F`, `--ink-secondary: #4C5866`, `--ink-muted: #7C8691`, `--accent-primary: #155E75`, `--accent-amber: #C97A16`, `--accent-indigo: #5B4B8A`, `--semantic-ok: #1F8A5B`, `--semantic-danger: #D63B2F`.
- `dark` (toggle `T`, persisted in `localStorage` under `'interactive-labs-theme'`): `--bg-page: #11161D`, `--bg-surface: #181F29`, `--bg-surface-subtle: #212A36`, `--bg-canvas: #131922`, `--border-subtle: #2A3544`, `--border-strong: #3C4B60`, `--ink-primary: #EDF1F5`, `--ink-secondary: #A6B3C2`, `--ink-muted: #6E7D8F`, `--accent-primary: #38BDF8`, `--accent-amber: #F59E0B`, `--accent-indigo: #A78BFA`, `--semantic-ok: #34D399`, `--semantic-danger: #FB5A4E`.
- Typography: Display serif (`Noto Serif SC / Source Han Serif SC / Georgia`), UI sans (`Noto Sans SC / PingFang SC / Microsoft YaHei`), Mono (`JetBrains Mono / Cascadia Code` with `tabular-nums` on all numeric readouts). Local KaTeX with `font-display: swap` + classic IIFE Vite build (`base: './'`).

### 1.2 Page Shell Layout
- **Sticky Top Bar (`56px`)**:
  - Left: `<a className="hub-back" href="../../">← 返回总览</a>` (rendered ONLY when `window.location.protocol !== 'file:'` and `embed !== '1'`), mobile drawer toggle button (`< 1024px`), Track title.
  - Right: Chapter progress indicator (`总览` or `第 0X / 07 章`), Theme toggle (`☾ / ☀`, `T`).
- **Two-Zone Desktop Layout (`>= 1024px`)**:
  - **Left Chapter Sidebar (`248px`, sticky below 56px top bar)**: Track overview link (`00 专题路线图`) + numbered chapter list (`01`–`07`, clear active marker & short 2–5 word subtitles) + bottom subtle cross-link to standalone sandbox (`独立全屏矩阵实验室 ↗` → `../../matrix/`, hidden when `file://`).
  - **Main Reading Column (`flex: 1`, centered container `max-width: 820px`, generous padding `36px 28px 80px`, normal comfortable vertical document scroll — ZERO cramped sub-panes!)**:
    - Each chapter `01`–`07` strictly follows the **4-Beat Narrative Structure**:
      1. **Header + Beat 1（直觉引子）**：Chapter pill, prerequisite note (`前置依赖：...`), serif `H1`, 1-line motivating question, 2–3 calm, accessible paragraphs grounding the idea in intuition & brain science.
      2. **Beat 2（互动实验舞台卡片）**：High-DPI 60fps `<canvas>` (`height: 360px`–`400px` desktop, responsive on mobile) + crisp live telemetry badges + **1–3 focused controls** + **2–3 clickable「试试这样做」guided micro-step pills** that smoothly animate the scene!
      3. **Beat 3（数学如何写下这个直觉）**：1 clean KaTeX formula box paired with **color-coded symbol pills** linking math terms directly to canvas colors.
      4. **Beat 4（带走一句话 & 章节翻页）**：Highlighted archival takeaway box + `← 上一章` / `下一章 →` navigation footer (also keyboard `←` / `→` when not focused in input).

---

## 2. Detailed 8-Page Blueprint & Mathematical Spec (`src/engine/`, ZERO React/DOM deps)

### 2.1 Page `00` (`#/`) — 专题路线图与导读
- Explains cleanly *why* cognitive neuroscience & statistical modeling stand on linear algebra (fMRI voxel time series as vectors, regression as orthogonal projection, Ridge/Lasso as geometric budgets, PCA/ICA/CCA/PLS as matrix factorizations, and 400-ROI connectomes living in high-dimensional geometry).
- Displays a 7-step vertical progression roadmap showing prerequisites & core question of Chapters `01`–`07`, plus `从第 01 章开始 →` primary CTA.

### 2.2 Page `01` (`#/01-transforms`) — 矩阵是空间的揉捏（线性变换、行列式与秩）
- **Intuition**: Don't memorize row-times-column multiplication first; watch what a $2\times 2$ matrix does to the entire coordinate sheet! Each column tells you *where* $\hat{i}$ and $\hat{j}$ land.
- **Interactive Stage**:
  - Retina 2D Canvas showing reference unit grid, morphed grid $M(t) = (1 - \alpha)I + \alpha A$, unit square area shaded green ($\det > 0$) or coral with hatch ($\det < 0$), and directly **draggable arrowheads** for $A\hat{i}$ and $A\hat{j}$!
  - Controls (only 2): `▶ 播放变形` button + `矩阵预设 / 重置` + 3 guided micro-steps:
    1. `① 旋转 45°（面积不变）`
    2. `② 水平剪切（形状歪了，面积仍为 1）`
    3. `③ 压扁成一条线（det = 0 · 降秩坍缩）`
- **Formula + Color Badges**: $T(\mathbf{x}) = x_1 {\color{#118A62}A\hat{i}} + x_2 {\color{#D1483E}A\hat{j}}$ & $\det(A) = \text{有向面积缩放倍数}$.

### 2.3 Page `02` (`#/02-projection`) — 最小二乘只是“找最近的影子”（正交投影）
- **Intuition**: Why can't $A x = y$ be solved exactly when we have 100 observations and only 2 predictors? Because $y$ sticks *out* of the plane/line spanned by $A$'s columns — so linear regression literally drops a perpendicular shadow $\hat{y}$ onto $\mathrm{Col}(A)$!
- **Interactive Stage**:
  - Left 65% of canvas: Vector line/subspace $\mathrm{Col}(A)$ through origin, draggable **target vector $y$**, draggable candidate point $\tilde{y} = t\,a_1$ along $\mathrm{Col}(A)$, residual vector $e = y - \tilde{y}$, and right-angle square symbol appearing crisply when $\tilde{y}$ reaches exact projection $\hat{y}$!
  - Right 35% of canvas: Live parabola of squared error $E(t) = \|y - t a_1\|_2^2$ with moving ball showing that **only the orthogonal foot minimizes squared error**.
  - Guided micro-steps: `① 拖动目标 y 观察垂足跟踪` · `② 偏离垂足看误差平方升高` · `③ 一键吸附到最优垂足`.

### 2.4 Page `03` (`#/03-regularization`) — 给系数画一个预算圈（Ridge $L_2$ 与 Lasso $L_1$ 几何）
- **Intuition**: When two brain predictors are strongly correlated ($X_1, X_2$ move together), ordinary least squares slopes bounce wildly. Regularization puts a *budget fence* around $(\beta_1, \beta_2)$ — and the *shape* of that fence decides whether tiny coefficients shrink smoothly ($L_2$ circle) or hit zero abruptly ($L_1$ diamond corner)!
- **Pure-TS Solver (`src/engine/regularization.ts`)**:
  - Deterministic correlated bivariate design ($n = 80$ standardized columns $x_1, x_2$ with correlation $\rho \in [0, 0.92]$, true $\beta^* = (1.1, 0.35)$ + small fixed noise $\varepsilon$ so OLS optimum $\hat{\beta}_{\text{OLS}}$ sits cleanly in quadrant I off the axes).
  - Scaled objective $L(\beta) = \frac{1}{2n}\|y - X\beta\|_2^2 + P_\lambda(\beta)$:
    - **Ridge**: exact closed-form $\hat{\beta}_{\text{ridge}} = (\frac{1}{n}X^\top X + \lambda I_2)^{-1}\frac{1}{n}X^\top y$.
    - **Lasso**: exact coordinate descent (soft thresholding, tolerance `< 1e-12`), computing exact budget radius $t_{L1} = \|\hat{\beta}_{\text{lasso}}\|_1$ and $t_{L2} = \|\hat{\beta}_{\text{ridge}}\|_2$ so the OLS contour ellipse passing through $\hat{\beta}$ is **geometrically tangent** to the displayed constraint boundary!
- **Interactive Stage**:
  - $(\beta_1, \beta_2)$ plane showing OLS center $\hat{\beta}_{\text{OLS}}$, smooth elliptical contours of $\frac{1}{2n}\|y - X\beta\|_2^2$, shaded $L_2$ disk and/or $L_1$ diamond tangent right at $\hat{\beta}(\lambda)$, and live numerical badges $(\hat{\beta}_1, \hat{\beta}_2)$ lighting up `β₂ = 0.000 (稀疏筛选)` when Lasso snaps to the axis!
  - Controls (3 max): Mode pill (`并排对比` / `Ridge L₂` / `Lasso L₁`), Slider `惩罚强度 λ ∈ [0, 0.90]`, Slider `预测变量相关性 ρ ∈ [0, 0.90]`.
  - Guided micro-steps: `① 零惩罚 = OLS 无约束` · `② 中等惩罚：Lasso 撞角置零，Ridge 仍非零` · `③ 拉高共线性看椭圆变扁`.

### 2.5 Page `04` (`#/04-eigen`) — 只伸缩、不拐弯的骨架方向（特征值与连续流 $e^{At}$）
- **Intuition**: Most vectors turn when multiplied by $A$. A handful of special "skeleton directions" stay on their exact line ($Av = \lambda v$) — and when a neural population evolves continuously as $\dot{x} = Ax$, those directions dictate whether activity decays to equilibrium, escapes along a saddle, or spirals into an oscillation!
- **Pure-TS Matrix Exponential (`src/engine/linalg.ts`)**:
  - Exact closed-form 2×2 `matrixExp2(A, t)` via traceless split $A = \mu I + B$ and Cayley-Hamilton ($\Delta = \det B$ handling hyperbolic $\cosh/\sinh$, Jordan $I + tB$, and oscillatory $\cos/\sin$ with `< 1e-13` precision!).
- **Interactive Stage**:
  - Single-canvas dual-mode or smoothly integrated view with 2 guided modes:
    - **Mode A (`旋转探测仪 · 寻找特征向量`)**: 60fps sweeping (or draggable) unit vector $v(\theta)$ alongside $Av(\theta)$; whenever $\angle(v, Av) \to 0^\circ$ or $180^\circ$, the invariant line locks & highlights with $\lambda_i$ readout!
    - **Mode B (`连续动力流 x(t) = e^{At}x₀`)**: 60fps animated streamline particles & draggable seed trajectory $x(t) = e^{At} x_0$ across 3 clean presets (`稳定汇点 λ₁,λ₂<0` / `双曲鞍点 λ₁>0,λ₂<0` / `振荡螺旋 α±iω`).

### 2.6 Page `05` (`#/05-svd`) — 长方形矩阵的万用骨架（SVD 与低秩逼近）
- **Intuition**: Real brain matrices aren't $2\times 2$ square transforms — they are $N_{\text{neurons}} \times T_{\text{time}}$ or $N_{\text{regions}} \times N_{\text{regions}}$ rectangular tables! SVD extends eigenvalue thinking to ANY matrix ($A = U\Sigma V^\top$) and lets us peel off signal rank by rank.
- **Pure-TS Jacobi SVD (`src/engine/linalg.ts`)**:
  - General symmetric Jacobi eigendecomposition + exact thin SVD (`svd(A)` for arbitrary $m \times n$ matrices).
  - Precomputed deterministic $28 \times 28$ structured neuroimaging connectivity-like pattern (3 clear spatial functional modules + mild Gaussian noise) decomposed once by exact `svd`.
- **Interactive Stage**:
  - Top/Left toggle between:
    - **直觉几何 (2×2 三幕剧)**：Single scrubber $t \in [0, 1]$ animating $V^\top$ rotate → $\Sigma$ stretch → $U$ rotate.
    - **低秩降噪实战 ($28 \times 28$ 矩阵降维)**：Original noisy matrix | Rank-$k$ reconstruction $\sum_{i=1}^k \sigma_i u_i v_i^\top$ | Residual noise heatmap + bottom **Singular Value Spectrum Scree Bar**!
  - Only **1 slider** (`保留秩 k = 1..16`) + 3 guided micro-steps (`k = 1 只看主轮廓` · `k = 3 还原三大脑模块 (>90% 方差)` · `k = 16 噪声开始回流`).

### 2.7 Page `06` (`#/06-decompositions`) — 论文里的四大分解一次分清（PCA · ICA · CCA · PLS）
- **Intuition**: Brain papers throw around PCA, ICA, CCA, and PLS like alphabet soup — yet each optimizes a completely different geometric objective!
- **Pure-TS Solvers (`src/engine/decompositions.ts`)**:
  - **Tab A (`单组信号拆分：PCA vs ICA`)**:
    - Synthesize $n = 600$ two-channel mixed EEG (`8 Hz` sub-Gaussian sine + super-Gaussian blink spikes via full-rank $2\times 2$ mixing $X = A S$).
    - Compute exact **PCA** (orthogonal eigenvectors of $\Sigma_X$) AND from-scratch **FastICA** (whitening + $\tanh(u)$ negentropy contrast fixed-point iteration to `< 1e-10`).
    - Canvas displays 2D scatter with overlaid basis vectors (`PCA 正交` vs `ICA 非正交独立`) AND synced reconstructed time-series traces proving PCA leaves blinks mixed into both components while ICA cleanly isolates the $8\text{ Hz}$ rhythm and blink artifact (`|r| > 0.97`)!
  - **Tab B (`双模态关联：CCA vs PLS`)**:
    - Synthesize $n = 200$ paired brain features $X \in \mathbb{R}^{n \times 6}$ (adjustable within-brain collinearity $\rho \in [0.0, 0.96]$) and behavior $Y \in \mathbb{R}^{n \times 3}$ driven by a shared latent gradient plus noise.
    - Compute exact **SVD-PLS** (maximizing $\mathrm{Cov}(Xu, Yv)$ with $\|u\|_2=\|v\|_2=1$) and **CCA** (maximizing $\mathrm{Corr}(Xa, Yb)$ via $\Sigma_{XX}^{-1/2} \Sigma_{XY} \Sigma_{YY}^{-1/2}$).
    - Canvas plots side-by-side: Latent score correlation vs covariance readouts + bar chart of weight norm / coefficient stability as collinearity $\rho \to 0.96$, visibly exposing CCA weight blow-up vs PLS stability!

### 2.8 Page `07` (`#/07-high-dim`) — 维度灾难：为什么 400 个脑区彻底颠覆三维直觉
- **Intuition**: In 2D or 3D, most volume sits near the core and two random arrows can point anywhere. In a 400-ROI parcellation ($d = 400$), ALL intuitive spatial rules break cleanly and predictably.
- **Pure-TS Engine (`src/engine/highdim.ts`)**:
  - Exact shell volume fraction $V_{\text{shell}}(d, \epsilon) = 1 - (1 - \epsilon)^d$ (default $\epsilon = 0.10$, outer 10% rind).
  - Pre-sampled deterministic $N_{\text{pairs}} = 300$ standard normal matrix pairs so sweeping `d` smoothly from `2` to `500` runs at **60fps (`< 2ms` per step)** and updates:
    1. **球壳体积占比**：Radial cross-section visual + curve $1 - (1-\epsilon)^d$ (`d=2: 19%`, `d=50: 99.5%`, `d=400: 100.0%`);
    2. **随机向量夹角分布直方图**：Angles $\arccos(\hat{u}^\top \hat{v}) \in [0^\circ, 180^\circ]$ narrowing into a razor spike around **$90^\circ$**;
    3. **距离集中比 $d_{\max}/d_{\min}$**：Computed across 80 random points on $[-1, 1]^d$ / Gaussian cloud, visibly collapsing toward `1.0` as $d \to 500$!
  - Controls: Single master slider `维度 d ∈ [2, 500]` + `▶ 从 d=2 增至 d=500 (60fps)` playback button + 3 guided milestones (`d = 3 三维直觉` / `d = 30 常见组件数` / `d = 400 全脑 Schaefer 图谱`).

---

## 3. Mandatory Verification & Screenshot Gates (`tracks/linear-algebra/`)

1. `npx tsc --noEmit` exits `0`.
2. `npm run test` (Vitest) passes **100%** across 4 suites (`linalg.test.ts`, `regularization.test.ts`, `decompositions.test.ts`, `highdim.test.ts`):
   - `linalg.test.ts`: General $m\times n$ SVD reconstruction $\|A - U\Sigma V^\top\|_F < 10^{-10}$, orthogonal $U^\top U = I$, $V^\top V = I$; 2×2 `matrixExp2` matches 16-term scaling-and-squaring (`< 10^{-10}`) across real distinct, Jordan repeated, and complex spiral matrices; projection orthogonality $A^\top(y - A\hat{x}) = 0$ (`< 10^{-12}`).
   - `regularization.test.ts`: Ridge matches closed-form normal equations (`< 10^{-11}`); Lasso coordinate descent satisfies exact KKT optimality conditions (`|g_j + λ sign(β_j)| < 10^{-8}` for active $\beta_j \ne 0$ and `|g_j| <= λ + 10^{-8}` for $\beta_j = 0$) and produces exact zero sparsity `β₂ === 0` at moderate $\lambda$ while Ridge remains nonzero.
   - `decompositions.test.ts`: PCA orthogonality & variance ordering; FastICA unmixes mixed 8 Hz + spike sources to `|r| > 0.95`; CCA achieves canonical correlation `>=` PLS correlation (`-1e-10` tol) while unit-norm PLS achieves latent covariance `>=` unit-norm normalized CCA weights (`-1e-10` tol).
   - `highdim.test.ts`: Exact shell formula $1 - (1-\epsilon)^d$; at $d = 200$, empirical mean $|\cos\theta| < 0.08$ & angle SD `< 8°`; distance ratio $d_{\max}/d_{\min}$ at $d = 200$ strictly smaller than at $d = 3$.
3. `npm run build` exits `0`, producing self-contained `dist/index.html`.
4. `npm run test:ui` (`scripts/verify-ui.mjs`) runs via `playwright-core` + local Windows Chrome/Edge on offline `file://`:
   - Checks ALL 8 hash routes (`#/`, `#/01-transforms` .. `#/07-high-dim`) at `1440×900` & `390×844`.
   - Verifies 0 console/page errors, 0 external HTTP requests, 0 horizontal overflow, non-blank Canvas on all chapters `01`–`07`, KaTeX rendered, guided micro-step buttons & Next/Prev chapter pagination working, `T` theme toggle working.
   - Captures 6 screenshots in `tracks/linear-algebra/.qa/`:
     - `00-overview-light.png`
     - `03-regularization-light.png`
     - `04-eigen-dark.png`
     - `05-svd-lowrank-light.png`
     - `06-ica-vs-pca-light.png`
     - `07-high-dim-light.png`
