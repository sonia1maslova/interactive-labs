# 非独立性与伪重复直觉实验室 · Design & Architecture Specification

> **Document Role**: Authoritative visual design system, pedagogical choreography, unified mathematical framework, and frontend engineering blueprint for `labs/dependence/`.  
> **Target Directory**: `D:\Antigravity_projects\interactive-labs\labs\dependence\`  
> **Execution Rule**: Implement strictly per every visual token, layout proportion, mathematical formula, interaction contract, performance threshold, and verification gate below. Do not invent generic SaaS dashboard widgets or hardcode fake statistics.

---

## 1. Aesthetic Identity & Unified Color Tokens

Position the application at the level of **Distill.pub**, **Nature Interactive**, and **a Swiss scientific museum interactive exhibit**, visually unified with `labs/mcmc` and `labs/matrix`.

### 1.1 Exact Color System (`src/styles/tokens.css`)
Use `:root` (`light` — **宣纸墨青 / Archival Paper & Ink**, default) and `[data-theme="dark"]` (**暗夜投影 / Observatory Slate**):

| Token | Light Mode (`宣纸墨青`) | Dark Mode (`暗夜投影`) | Semantic Role |
| :--- | :--- | :--- | :--- |
| `--bg-page` | `#F7F4EE` | `#11161D` | App shell background |
| `--bg-surface` | `#FCFBF8` | `#181F29` | Cards, rails, modal |
| `--bg-surface-subtle` | `#EFECE4` | `#212A36` | Segmented tracks, KPI wells, insight box |
| `--bg-canvas` | `#FAF8F3` | `#131922` | High-DPI Canvas stage ground |
| `--border-subtle` | `#E4DFD3` | `#2A3544` | 1px hairline dividers |
| `--border-strong` | `#CFC8B8` | `#3C4B60` | Hover / active input borders |
| `--ink-primary` | `#18222F` | `#EDF1F5` | Headings, primary copy, axis labels |
| `--ink-secondary` | `#4C5866` | `#A6B3C2` | Control labels, descriptions |
| `--ink-muted` | `#7C8691` | `#6E7D8F` | Axis ticks, units, secondary metadata |
| `--accent-primary` | `#155E75` | `#38BDF8` | Primary accent, calibrated fit, active pill |
| `--accent-primary-soft` | `rgba(21, 94, 117, 0.10)` | `rgba(56, 189, 248, 0.14)` | Active tint |
| `--semantic-ok` | `#1F8A5B` | `#34D399` | Properly calibrated method (`~5%` FPR, $p$ uniform) |
| `--semantic-warn` | `#C27803` | `#FBBF24` | Partial / misspecified warning (`1|g` missing slope) |
| `--semantic-danger` | `#D63B2F` | `#FB5A4E` | Naive / biased test, inflated FPR, false significance |
| `--semantic-danger-soft` | `rgba(214, 59, 47, 0.10)` | `rgba(251, 90, 78, 0.13)` | Biased KPI alert tint |
| `--accent-amber` | `#C97A16` | `#F59E0B` | Spin rotation / BLUP unpooled reference |
| `--accent-indigo` | `#5B4B8A` | `#A78BFA` | Secondary group / MSR eigenmodes / phase surrogate |
| `--shadow-card` | `0 1px 2px rgba(24, 34, 47, 0.04), 0 4px 16px rgba(24, 34, 47, 0.03)` | `0 1px 2px rgba(0, 0, 0, 0.28), 0 6px 20px rgba(0, 0, 0, 0.22)` | Editorial elevation |
| `--shadow-float` | `0 4px 20px rgba(24, 34, 47, 0.09)` | `0 6px 24px rgba(0, 0, 0, 0.45)` | Floating transport dock |

### 1.2 Perceptual Colormaps (`src/render/colormaps.ts`)
- **Covariance Matrix $\Sigma$ Heatmap** (diverging centered at $0$ in $[-1, 1]$):
  - Light mode: `-1.0: #5B4B8A` → `0.0: #FAF8F3` → `+0.5: #C97A16` → `+1.0: #155E75` (high-contrast Prussian teal for positive correlation, neutral rag-paper zero so diagonal/block-diagonal/Toeplitz structure reads crisply!).
  - Dark mode: `-1.0: #A78BFA` → `0.0: #131922` → `+0.5: #F59E0B` → `+1.0: #38BDF8`.
- **Cortical Sphere Scalar Map** (diverging centered at $0$, Z-scored field):
  - Light mode: `-2.5: #155E75` → `0.0: #EAE6DC` → `+2.5: #D63B2F` (editorial cool-teal to warm terracotta/vermilion with subtle Lambertian shading so spherical curvature is immediately tangible).
  - Dark mode: `-2.5: #38BDF8` → `0.0: #293445` → `+2.5: #FB5A4E`.
- **Restrained Multi-Group Categorical Palette (Module 01 LMM, cycling cleanly across up to 20 groups with soft opacity `0.78`)**:
  - Light: `['#155E75', '#C97A16', '#5B4B8A', '#1F8A5B', '#B45309', '#2563EB', '#9D174D', '#4D7C0F']`
  - Dark: `['#38BDF8', '#F59E0B', '#A78BFA', '#34D399', '#FB923C', '#60A5FA', '#F472B6', '#A3E635']`

### 1.3 Typography & Offline Bundling
- **Display / Editorial Serif (`--font-serif`)**: `'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', Georgia, Cambria, serif`
- **UI Sans (`--font-sans`)**: `'Noto Sans SC', 'Source Han Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`
- **Numeric / Technical Mono (`--font-mono`)**: `'JetBrains Mono', 'Cascadia Code', Consolas, ui-monospace, monospace`
- **MANDATORY**: Apply `font-variant-numeric: tabular-nums;` on ALL KPI readouts, slider values, $p$-values, FPR percentages, $N_{\text{eff}}$ counts, and axis ticks.
- **KaTeX Offline Bundling (`vite.config.ts`)**:
  - `base: './'`, IIFE classic script bundle (`output: { format: 'iife', inlineDynamicImports: true }`, `cssCodeSplit: false`, `modulePreload: false`, `assetsInlineLimit: 0`) matching `matrix_lab/vite.config.ts` so `dist/index.html` opens cleanly via `file://`, `?embed=1`, and `/interactive-labs/dependence/`.
  - Transform `katex/dist/katex.min.css` to inject `font-display: swap;` on every `@font-face` rule (preventing FOIT on initial load and headless captures).
  - Zero external CDN requests.
- **URL Parameters**:
  - `?module=lmm|spatial|temporal`
  - `&preset=pseudorep|random_slope|simpson|smooth_null|subcortical_msr|ar1_drift|phase_surrogate`
  - `&theme=light|dark`
  - `&embed=1` (hides hub back-link, compacts masthead to `40px`)
  - `&present=1` (enters presentation mode)
- **Keyboard Shortcuts**: `T` (light/dark), `P` (presentation mode, `Esc` exit), `Space` (play/pause demo animation), `1` / `2` / `3` (switch module, ignored when focus is in input/textarea/select).

---

## 2. Zero-Scroll Desktop Architecture (`1440×900` & `1280×800`)

Desktop viewports (`>= 1200px` and `height >= 740px`) MUST fit the entire laboratory in a single `100vh` shell with **zero outer page scroll** (`overflow: hidden` on root shell; falls back gracefully to vertical scroll below `1200px` or `height < 740px`).

```text
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│ MASTHEAD (52px; 40px if ?embed=1; border-bottom 1px var(--border-subtle))                       │
│ [← 总览 (http only)] [Σ Grid Icon] 非独立性与伪重复实验室 · Atlas                               │
│         [ 01 嵌套 · LMM ]  [ 02 空间 · Spin & Moran ]  [ 03 时间 · AR(1) 预白化 ]               │
│                                                  [ƒ 统一框架] [录屏 P] [☾/☀]                   │
├───────────────────────┬───────────────────────────────────────────────┬─────────────────────────┤
│ LEFT RAIL (276px)     │ CENTER HERO STAGE (1fr, min-width: 520px)     │ RIGHT DIAGNOSTICS (364px)│
│                       │                                               │                         │
│ • 教学预设 (顿悟时刻) │ ┌───────────────────────────────────────────┐ │ • 协方差体检枢纽        │
│   2–3 preset rows     │ │ Stage Top Bar (34px):                     │ │   [Σ 指纹热图 118×118]  │
│                       │ │  Module/Preset Name + KaTeX Equation      │ │   + [N → N_eff 压缩条]  │
│ • 数据与依赖参数      │ │  + Method Comparison Badge                │ │   + [2×2 Sample KPI]    │
│   (Module-specific    │ ├───────────────────────────────────────────┤ │                         │
│    2-row compact      │ │                                           │ │ • 蒙特卡洛 FPR 对照     │
│    sliders & pills)   │ │   HIGH-DPI RETINA CANVAS STAGE            │ │   (H₀ α=0.05, N_sim)    │
│                       │ │   - LMM: Scatter + Regression + BLUP/Shrink│ │   - 红柱: 天真假设独立   │
│ • 蒙特卡洛设置        │ │   - Spatial: Dual 3D Spheres / Variogram  │ │   - 绿柱: 正确依赖建模   │
│   - N_sim (100/200/300)│ │   - Temporal: Dual Series + ACF / Shift  │ │   - 5% 标定虚线         │
│   - Seed + ↺ Resample │ │                                           │ │   + p 值分布直方图 (10桶)│
│                       │ │   [Bottom Floating Action Dock:           │ │                         │
│                       │ │    ▶ 演示动画 | ↺ 换样本 | 一键对比开关]  │ │ • Distill 数学直觉卡    │
│                       │ └───────────────────────────────────────────┘ │   (KaTeX + 1-click CTA) │
└───────────────────────┴───────────────────────────────────────────────┴─────────────────────────┘
```

### 2.1 Critical Tight-Height Fit Rules (`1280×800`)
- At `1280×800`, total viewport height is `800px`; after `52px` masthead, `748px` remain for the 3-column body.
- Therefore:
  - `.rail` and `.diagnostics` must be cleanly proportioned (compact `10px`–`12px` gaps, compact `12px` padding) so at default settings on BOTH `1280×800` and `1440×900`, neither `.rail` nor `.diagnostics` overflows or requires scrolling!
  - Use concise copy in the Distill Insight Card (2–3 crisp sentences, 1 KaTeX formula, 1 CTA button) so `insight.bottom <= height` at `1280×800`.
  - Floating bottom action dock sits cleanly centered near the bottom of the stage without colliding with canvas axis labels/ticks (`padding-bottom: 58px` reserve inside canvas drawing coordinates).

---

## 3. Unified Right Diagnostics Hub (Across All 3 Modules)

Every module feeds a common `DiagnosticReport` structure rendered identically by `DiagnosticsPanel.tsx`:

1. **Covariance Fingerprint Heatmap ($\Sigma$, `116×116` crisp Canvas) + $N \to N_{\text{eff}}$ Strip**:
   - Displays a $48 \times 48$ representative submatrix of the implied correlation structure $R$:
     - **LMM**: Ordered by group $1\dots G$, clearly revealing **块对角 (Block-Diagonal)** blocks whose intensity scales with ICC (plus subtle slope variation in `1+x|g`). When toggle "查看天真假设" is inspected, faint dashed outline reminds user OLS assumes $I$.
     - **Spatial**: Ordered by geodesic Hilbert/latitude sweep (or nearest-neighbor chain from pole) across $48$ vertices so the **距离衰减带与空间斑块** are unmistakable!
     - **Temporal**: First $48$ time lags showing the **Toeplitz 衰减斜带** $R_{ij} = \phi^{|i-j|}$; when **查看预白化残差** is toggled ON, smoothly/instantly updates $\Sigma$ to the **$\tilde{R} \approx I$ 洗白对角阵**!
   - Adjacent **Surface $N$ vs Effective $N_{\text{eff}}$** meter:
     - Shows `表面样本 N` vs `有效独立样本 N_eff` with compression ratio (e.g., `N = 160 → N_eff = 16.0 (×10.0 虚增)`), paired with 2×2 current-sample KPI tiles:
       - `天真 p 值` (highlighted in `--semantic-danger-soft` + bold red when `naiveP < 0.05 && h0True`)
       - `正确方法 p 值` (highlighted in `--semantic-ok` when calibrated)
       - Current effect metric (`ICC` / `Moran's I` / `Lag-1 ρ₁`)
       - Model/Null method badge

2. **Monte Carlo Type I Error ($\alpha = 0.05$) Bar Comparison + $p$-Value Histogram**:
   - **FPR Comparison Bars** (with dashed `5% 名义水平` vertical marker):
     - Bar 1 (Red `--semantic-danger`): `天真独立检验 FPR` (e.g. `46.5%`)
     - Bar 2 (Amber `--semantic-warn`, shown ONLY in LMM when comparing missing random slope `1|g` vs full `1+x|g`!): `仅随机截距 1|g FPR` (e.g. `29.0%`)
     - Bar 3 (Green `--semantic-ok`): `正确依赖建模 FPR` (e.g. `5.0%`)
     - Notice: if user sets non-zero true effect ($\beta_1 \ne 0$ or $\rho_{\text{true}} > 0$), label smoothly changes from `假阳性率 (H₀ 为真)` to `拒绝率 / 检验功效 (H₁ 为真)` so statistical semantics stay 100% honest!
   - **$p$-Value Distribution Histogram (`[0, 1]` in 10 bins of width `0.10`, height ~86px SVG)**:
     - Overlaid side-by-side or semi-transparent step-bars for Naive (`--semantic-danger`) vs Calibrated (`--semantic-ok`), plus a horizontal dashed uniform reference line (`10%` per bin under $H_0$). Immediately exposes the catastrophic `[0, 0.05]` spike of pseudoreplication!

3. **Distill Intuition Card + 1-Click CTA**:
   - Left accent border (`3px solid` `--semantic-danger` when naive method is currently highlighted/biased or `--accent-primary` when fixed).
   - Explains *why* the current scenario fails or succeeds, displays 1 crisp KaTeX formula, and provides a 1-click toggle/fix CTA button.

---

## 4. Module & Mathematical Engine Specifications (`src/engine/`, ZERO React/DOM deps)

All engine code under `src/engine/` must be pure deterministic TypeScript testable directly in Node via Vitest.

### 4.1 `src/engine/rng.ts`
- `SeededRng` using **Mulberry32** + cached **Box-Muller** normal generator (`normal(mean = 0, sd = 1)`), `uniform()`, `int(min, max)`, `shuffle(arr)`, `fork(salt)`.

### 4.2 `src/engine/linalg.ts`
- `cholesky(A)`: Lower-triangular Cholesky $L$ such that $L L^\top = A$ (with jitter guard returning `null` if non-PD).
- `solveLower(L, b)`, `solveUpperT(L, b)`, `solveSPD(A, b)`
- `jacobiEigen(A, maxIter = 200, tol = 1e-12)`: Symmetric eigendecomposition returning sorted eigenvalues/eigenvectors `A V = V diag(lambda)` to `< 1e-12` precision.
- `ols(X, y)`: Normal equations/QR OLS yielding `beta`, `se`, `tStat`, `df`, `pValue`, `rSquared`.
- `pearsonR(x, y)` & `pearsonTest(x, y)`: exact $r$, $t = r \sqrt{(n-2)/(1-r^2)}$, two-sided Student-$t$ $p$-value.
- `incompleteBeta(x, a, b)` via Lentz modified continued fraction + log-beta (`lgamma`), `studentTPValue(t, df)`, `fPValue(f, d1, d2)` (verified `< 1e-7` vs exact benchmarks).
- `fft(re, im)` & `ifft(re, im)`: Radix-2 Cooley-Tukey complex FFT for power-of-two lengths ($T = 64, 128, 256$).

### 4.3 Module 01: `src/engine/lmm.ts` (`Clustered · LMM`)
- **Parameters**: `groups` $G \in [6, 20]$, `perGroup` $m \in [6, 24]$, `icc` $\in [0.0, 0.85]$, `slopeSd` $\sigma_{u1} \in [0.0, 1.2]$, `trueSlope` $\beta_1 \in [-1.0, 1.0]$, `confoundShift` (used in `simpson` preset: group mean of $x_g$ shifts systematically upward across groups while within-group slope is negative, plus unbalanced group sizes!), `modelMode`: `'ri'` (`1|g`) vs `'ris'` (`1+x|g`).
- **Exact Fast REML Engine**:
  1. **Random Intercept (`1|g`)**:
     - For variance ratio $\lambda = \sigma_{u0}^2 / \sigma_e^2 \ge 0$, each group $g$ has covariance $V_g = I_{n_g} + \lambda \mathbf{1}\mathbf{1}^\top$, whose inverse and log-determinant are closed-form via Sherman-Morrison in $O(n_g)$:
       - $V_g^{-1} = I - \frac{\lambda}{1 + n_g\lambda} \mathbf{1}\mathbf{1}^\top$, $\log|V_g| = \log(1 + n_g\lambda)$.
     - Profile out $\hat{\beta}(\lambda) = (\sum X_g^\top V_g^{-1} X_g)^{-1} \sum X_g^\top V_g^{-1} y_g$ and $\hat{\sigma}_e^2(\lambda) = \frac{1}{N-p} \sum r_g^\top V_g^{-1} r_g$.
     - Maximize exact REML log-likelihood $\ell_{\text{REML}}(\lambda) = -\frac{1}{2}\big[(N-p)\log \hat{\sigma}_e^2 + \sum \log|V_g| + \log|\sum X_g^\top V_g^{-1} X_g|\big]$ over $\log(1+\lambda)$ using golden-section / Brent 1D search!
     - Compute exact **Satterthwaite denominator degrees of freedom** for fixed slope $\beta_1$ following `lmerTest`: compute the **first-order gradient** $g = \nabla_\psi v(\psi)$ of $v(\psi) = \text{Var}(\hat{\beta}_1)$ and the **Hessian** $J = \nabla^2_\psi (-\ell_{\text{REML}}(\psi))$ of the **full (unprofiled) negative REML log-likelihood** wrt the variance components $\psi = (\sigma_{u0}^2, \sigma_e^2)$ (or $(\theta, \sigma_e)$), then evaluate $\nu = \frac{2 v^2}{g^\top J^{-1} g}$ (if a variance component hits the boundary $0$ or $J$ is non-PD / ill-conditioned, restrict $(g, J)$ to the active interior variance components, e.g. $\sigma_e^2$ only when $\hat{\sigma}_{u0}^2 \approx 0$, and clamp $\nu \in [1, N - p]$).
     - Compute exact BLUP intercepts $\hat{u}_{0g} = \frac{n_g \lambda}{1 + n_g \lambda}(\bar{y}_g - \hat{\beta}_0 - \hat{\beta}_1 \bar{x}_g)$ and per-group unpooled OLS estimates for partial-pooling Shrinkage visualization!
  2. **Random Intercept + Slope (`1+x|g`)**:
     - Parameterize relative random-effect covariance $D = \sigma_e^{-2} G = L L^\top$ via lower Cholesky $L = \begin{pmatrix} \theta_1 & 0 \\ \theta_2 & \theta_3 \end{pmatrix}$ directly ($\theta_1, \theta_3 \ge 0$, boundary-safe `lme4` style).
     - Compute $2\times 2$ sufficient statistics per group ONCE before optimization: $S_{XX,g} = Z_g^\top Z_g$, $S_{Xy,g} = Z_g^\top y_g$, $S_{yy,g} = y_g^\top y_g$ where $Z_g = [\mathbf{1}, x_g]$.
     - Evaluate $M_g = I_2 + L^\top S_{XX,g} L$, $V_g^{-1} = I - Z_g L M_g^{-1} L^\top Z_g^\top$, and $\log|V_g| = \log|M_g|$ using **pure $2\times 2$ singular-safe matrix algebra** (no $D^{-1}$ singularity at boundary and no $n_g \times n_g$ allocations inside the optimizer!).
     - Optimize 3D REML via Nelder-Mead (bounded restarts) to get exact $(\hat{\sigma}_{u0}, \hat{\sigma}_{u1}, \hat{\rho}_u, \hat{\sigma}_e)$, $\hat{\beta}_{\text{REML}}$, exact `lmerTest` Satterthwaite $df$ ($\nu = 2 v^2 / (g^\top J^{-1} g)$ using 1st-order gradient $g = \nabla_\psi v(\psi)$ and Hessian $J = \nabla^2_\psi (-\ell_{\text{REML}}(\psi))$ over active interior parameters in $\psi = (\theta_1, \theta_2, \theta_3, \sigma_e)$, with boundary/PSD guard and $\nu \in [1, N-p]$), and BLUP $(\hat{u}_{0g}, \hat{u}_{1g})$.
- **DEFF & $N_{\text{eff}}$**:
  - Estimate ICC $= \hat{\sigma}_{u0}^2 / (\hat{\sigma}_{u0}^2 + \hat{\sigma}_e^2)$, $\text{DEFF} = 1 + (\bar{m}-1)\cdot \text{ICC}$, $N_{\text{eff}} = N / \text{DEFF}$ (and note slope attenuation when `slopeSd > 0`).
- **Presets**:
  1. `pseudorep` (**伪重复爆表**, Default on load): $G=10, m=16$ ($N=160$), $\text{ICC}=0.65$, $\sigma_{\text{slope}}=0$, $\beta_1=0$, within-group $x_{gi}$ sampled with realistic between-group variance ($\text{ICC}_x = 0.50$, which is what triggers severe pseudoreplication under pooled OLS!). Naive OLS FPR `~45%+` vs `1|g` LMM FPR `~5%`.
  2. `random_slope` (**漏掉随机斜率之坑 · Barr et al.**): $G=12, m=14$, $\text{ICC}=0.40$, $\sigma_{\text{slope}}=0.85$, $\beta_1=0$. Naive OLS FPR `~55%`, `1|g` (missing random slope!) STILL yields `~28–40%` FPR, while `1+x|g` LMM restores `~5%`!
  3. `simpson` (**Simpson 悖论与部分池化**): $G=8$, unbalanced group sizes ($6\dots 22$), within-group slope $\beta_1 = -0.80$ while between-group confounding creates pooled OLS slope $\approx +0.65$! Canvas shows pooled OLS sloping UP (danger dashed) while LMM & group BLUP lines slope DOWN, plus a clean bottom/inset **Shrinkage / 部分池化条** comparing raw group OLS vs shrunk LMM BLUP estimates!

### 4.4 Module 02: `src/engine/spatial.ts` (`Spatial · Spin & Moran`)
- **Sphere & Kernel**:
  - Generate $N = 160$ Fibonacci lattice points $p_i \in \mathbb{S}^2$ sorted cleanly by polar latitude + azimuthal stripe so the $\Sigma$ matrix displays structured spatial blocks/bands.
  - Exact geodesic distance matrix $D_{ij} = \arccos(\text{clamp}(p_i \cdot p_j, -1, 1))$.
  - Spatial smoothing kernel $\Sigma_{ij}(\ell) = \exp(-D_{ij}^2 / (2\ell^2)) + 10^{-5}\delta_{ij}$; cache exact Cholesky $L$ keyed by $\ell$!
  - Generate independent (or $\rho_{\text{true}}$-coupled) smooth fields: $X = L z_1$, $Y = L (\rho_{\text{true}} z_1 + \sqrt{1-\rho_{\text{true}}^2} z_2)$, standardized to zero mean / unit variance.
- **Spatial Metrics**:
  - Empirical semivariogram $\gamma(h_k) = \frac{1}{2|N_k|}\sum_{(i,j)\in N_k}(X_i - X_j)^2$ over 10 geodesic bins $[0, \pi]$.
  - Spatial weight matrix $W_{ij} = \exp(-D_{ij}^2 / (2 \cdot 0.35^2)) (1 - \delta_{ij})$ row-normalized (or symmetric normalized), exact **Moran's $I$**.
  - **Clifford-Richardson $N_{\text{eff}}$**: Compute $1 + \frac{\text{tr}(R_X H)\text{tr}(R_Y H)}{\text{tr}(R_X H R_Y H)}$ (using spatial correlation $R$ from the kernel) to quantify how smooth fields collapse $N = 160$ parcels down to $N_{\text{eff}} \approx 12\text{–}30$!
- **Three Null Models**:
  1. `naive`: Random vertex permutation (`shuffle(X)`), ignoring spatial autocorrelation.
  2. `spin`: Exact Haar-uniform random $SO(3)$ rotation matrix $Q \in SO(3)$ via Shoemake unit quaternion, map each $Q p_i$ to nearest parcel $\arg\max_j (Q p_i) \cdot p_j$ (fast $160 \times 160$ dot product), compute surrogate correlation $r(X_{\pi}, Y)$.
  3. `msr`: **Moran Spectral Randomization (Wagner & Dray 2015)** — Jacobi eigendecompose doubly-centered symmetric spatial weight matrix $\Omega = H W H = U \Lambda U^\top$ (cached ONCE!). Project $X$ into Moran Eigenvector Map (MEM) coordinates $c = U^\top X$, randomize signs of pairs/blocks or apply orthogonal transformation preserving $\sum c_k^2 \lambda_k$ (for exact singleton/block sign randomization $s_k \in \{-1, +1\}$ on orthonormal eigenvectors $u_k$, $X_{\text{msr}} = U \text{diag}(s) c$ preserves $\|X_{\text{msr}}\|^2$ and $X_{\text{msr}}^\top \Omega X_{\text{msr}}$ — hence Moran's $I$ — to **machine precision `< 1e-10`**!).
- **Fast Monte Carlo Calibration**:
  - Cache Cholesky $L(\ell)$, $B=120$ Spin permutation index tables (precomputed per load!) and MEM basis $U$. Evaluating 200 simulated $(X^{(s)}, Y^{(s)})$ pairs against 120 surrogates (Naive vs Spin vs MSR) takes `< 80ms`!
- **Stage Visuals**:
  - **3D Sphere View (default)**: Dual interactive draggable 3D spheres side-by-side (`脑图 X` / `旋转或随机化 X*` on left, `脑图 Y` on right) with crisp parcel circles shaded by Lambert illumination + subtle sphere rim & meridian arcs, plus an interactive **Null Distribution & Variogram strip** at bottom! Clicking `▶ 演示 Spin / MSR` smoothly interpolates an $SO(3)$ 3D rotation (or flips MSR eigenmodes) and adds live markers onto the null histogram!
  - **2D / Variogram View**: 2D Equirectangular/Mollweide cortical map pair + full detailed empirical semivariogram $\gamma(h)$ and MEM Moran spectrum bar chart!
- **Presets**:
  1. `smooth_null` (**平滑脑图伪相关**): $\ell = 0.45$, $\rho_{\text{true}} = 0$, active null comparison `spin`. Naive permutation FPR `~48%` vs Spin `~5%`.
  2. `subcortical_msr` (**Moran 谱随机化 · 皮层下普适方案**): $\ell = 0.38$, highlights MSR (`msr`) and explains why Spin fails on non-spherical / subcortical nuclei while MSR preserves Moran's $I$ via eigenmodes of $HWH$.

### 4.5 Module 03: `src/engine/temporal.ts` (`Temporal · AR(1) & Surrogates`)
- **Process**: Stationary Gaussian AR(1) with exact initial variance $x_0 \sim \mathcal{N}(0, 1)$, $x_t = \phi_x x_{t-1} + \sqrt{1 - \phi_x^2}\varepsilon_t$ (and $y_t$ optionally coupled with innovation correlation $\rho_{\text{innov}}$ so under $H_0$, $\rho_{\text{innov}} = 0$). Lengths $T \in \{64, 128, 256\}$.
- **Diagnostics**:
  - Sample ACF at lags $0\dots 20$;
  - Pyper-Peterman (1998) effective degrees of freedom $N_{\text{eff}} = T / \big(1 + 2\sum_{k=1}^{K} \hat{r}_{xx}(k)\hat{r}_{yy}(k)\big)$ (capped smoothly at $[3, T]$).
- **Three Correction / Surrogate Methods**:
  1. `prewhiten`: Estimate $\hat{\phi}_x, \hat{\phi}_y$ (lag-1 autocorrelation), form whitened residuals $\tilde{x}_t = x_t - \hat{\phi}_x x_{t-1}$ ($t=1\dots T-1$), run Pearson test on $(\tilde{x}, \tilde{y})$. Also compute **whitened correlation matrix $\tilde{R}$** so when user clicks "查看预白化残差", BOTH the waveform and the $\Sigma$ heatmap transform cleanly!
  2. `circular`: Exact Circular Shift surrogate distribution $r(x_{(t+\tau)\bmod T}, y_t)$ across $\tau \in [0, T-1]$ (excluding tiny $\pm 1$ window or full cyclic shifts).
  3. `phase`: **Exact Fourier Phase Randomization** — compute radix-2 FFT of zero-mean $x$, keep amplitudes $|X_k|$ untouched, replace phases $\theta_k$ ($1 \le k < T/2$) uniformly in $[0, 2\pi)$ while enforcing Hermitian conjugate symmetry $X_{T-k} = \overline{X_k}$ ($k=0$ and Nyquist real), IFFT back to real surrogate $\tilde{x}_{\text{surr}}$ whose power spectrum matches $x$ to `< 1e-10`!
- **Presets**:
  1. `ar1_drift` (**慢波漂移伪相关**): $T=128$, $\phi_x = \phi_y = 0.85$, $\rho_{\text{true}} = 0$, method `'prewhiten'`. Naive FPR `~55%+` vs Pre-whitening `~5%`.
  2. `phase_surrogate` (**傅里叶相位随机化 · 谱守恒零模型**): $T=128$, $\phi_x = 0.80, \phi_y = 0.80$, method `'phase'`. Bottom panel shows synchronized Power Spectrum / Lag-ACF + Surrogate Null Distribution!

---

## 5. File Structure (`labs/dependence/`)

```text
labs/dependence/
├── DESIGN_SPEC.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── scripts/
│   └── verify-ui.mjs
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/
    │   ├── tokens.css
    │   └── global.css
    ├── engine/
    │   ├── types.ts
    │   ├── rng.ts
    │   ├── linalg.ts
    │   ├── lmm.ts
    │   ├── spatial.ts
    │   ├── temporal.ts
    │   └── presets.ts
    ├── render/
    │   ├── colormaps.ts
    │   ├── lmmCanvas.ts
    │   ├── spatialCanvas.ts
    │   ├── temporalCanvas.ts
    │   └── sigmaHeatmap.ts
    ├── components/
    │   ├── Masthead.tsx
    │   ├── ControlRail.tsx
    │   ├── StageArea.tsx
    │   ├── DiagnosticsPanel.tsx
    │   ├── SigmaCard.tsx
    │   ├── FprChart.tsx
    │   ├── PValueHist.tsx
    │   ├── InsightCard.tsx
    │   ├── FormulaModal.tsx
    │   └── MathFormula.tsx
    └── __tests__/
        ├── linalg.test.ts
        ├── lmm.test.ts
        ├── spatial.test.ts
        └── temporal.test.ts
```

---

## 6. Mandatory Quality & Verification Gates

1. `npx tsc --noEmit` exits `0` (strict TS, `noUnusedLocals: true`).
2. `npm run test` (Vitest) passes **100%** across all 4 suites:
   - `linalg.test.ts`: Cholesky reconstruction `< 1e-12`, Jacobi eigensolver orthogonality & residuals `< 1e-11`, Student-$t$ two-sided $p$-values (`df=10, t=2.228139` $\to 0.05 \pm 10^{-6}$, `df=30, t=2.750` $\to 0.009999 \pm 10^{-5}$), FFT/IFFT roundtrip & Parseval identity `< 1e-11`.
   - `lmm.test.ts`: REML `1|g` matches analytical balanced ANOVA variance components `< 1e-5`; Satterthwaite df on balanced within-group design ($G=10, m=6, x=[-1,-1,-1,1,1,1]$ per group with interior $\hat{\sigma}_{u0}^2 > 0$) recovers exact $\nu = 49 \pm 10^{-4}$; `1+x|g` 2×2 Woodbury REML log-likelihood matches direct dense $N\times N$ Cholesky REML `< 1e-8`; BLUP shrinkage strictly pulls noisy group estimates toward pooled mean; Monte Carlo $H_0$ calibration (`N_sim=200`): Naive OLS FPR `> 0.30` while REML `1|g` FPR $\in [0.015, 0.095]$; with random slopes (`slopeSd=0.85`), `1|g` FPR `> 0.18` while `1+x|g` FPR $\in [0.015, 0.095]$.
   - `spatial.test.ts`: Shoemake $SO(3)$ rotations satisfy $Q^\top Q = I$ and $\det(Q) = +1$ (`< 1e-12`); MSR preserves sample variance & Moran's $I$ (`< 1e-9`); smooth field empirical Variogram grows monotonically at short range; Monte Carlo $H_0$ calibration: Naive FPR `> 0.30` while Spin and MSR FPR $\in [0.015, 0.095]$.
   - `temporal.test.ts`: AR(1) pre-whitening collapses lag-1 residual ACF to `|acf1| < 0.25` from `phi=0.85`; Fourier Phase Randomization preserves exact FFT power spectrum (`< 1e-10`) while matching variance; Monte Carlo $H_0$ calibration: Naive FPR `> 0.35` while Pre-whitening and Phase Randomization FPR $\in [0.015, 0.095]$.
3. `npm run build` exits `0` and produces offline self-contained `dist/index.html`.
4. `npm run test:ui` (`scripts/verify-ui.mjs`) passes with **0 console/page errors**, **0 external HTTP requests**, **0 outer scroll at both `1440×900` and `1280×800`**, **0 button overflow**, and exports 6 screenshots in `.qa/`:
   - `lmm-light-1440.png`
   - `lmm-simpson-1440.png`
   - `spatial-spin-light-1440.png`
   - `spatial-spin-dark-1440.png`
   - `temporal-ar1-1440.png`
   - `lmm-1280.png`
