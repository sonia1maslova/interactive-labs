# 贝叶斯 MCMC 采样器交互式可视化实验室 · Design & Architecture Specification

> **Document Role**: Authoritative visual design system, pedagogical choreography, mathematical specification, and frontend engineering blueprint authored by the Lead Designer & Architect (Gemini 4 Neon).  
> **Execution Rule**: Implement strictly according to every visual token, layout proportion, mathematical formula, interaction contract, and test threshold below. Do not improvise generic dashboard styling or alter the visual identity.

---

## 1. Aesthetic Direction & Editorial Identity

### 1.1 Vision
Position the application at the level of **Distill.pub**, **Nature Interactive**, and **a Swiss scientific museum interactive exhibit**. Avoid generic SaaS admin forms, heavy drop-shadows, neon cyberpunk gradients, or cluttered control walls.

- **Default Theme (`light` — 宣纸墨青 / Archival Paper & Ink)**: Warm rag-paper canvas (`#F7F4EE`), deep academic ink typography (`#18222F`), subtle topographic contour maps rendered in muted ink-teal gradients, and restrained high-contrast semantic accents (Prussian Teal, Burnished Amber, Vermilion Coral for Divergences, Jade Emerald for healthy convergence).
- **Presentation Theme (`dark` — 暗夜投影 / Observatory Slate)**: One-click toggle for lecture projection on dark screens (`#11161D` ground, `#181F29` cards, luminous bathymetric contours, calibrated WCAG AA+ contrast).
- **Offline-First & Academic Embeddable**:
  - Pure static Vite build (`base: './'`) with **zero external CDN calls** (bundle `katex` CSS & fonts locally via npm; use locally installed CJK & academic system fonts).
  - Support URL parameters for embedding: `?preset=canyon|explosion|funnel|bimodal|regression&theme=light|dark&embed=1`.

### 1.2 Exact Color System (CSS Custom Properties)

Define all tokens in `src/styles/tokens.css` under `:root` (light default) and `[data-theme="dark"]`:

| Token | Light Mode (`宣纸白`) | Dark Mode (`暗夜投影`) | Semantic Role |
| :--- | :--- | :--- | :--- |
| `--bg-page` | `#F7F4EE` | `#11161D` | App shell background |
| `--bg-surface` | `#FCFBF8` | `#181F29` | Cards, rails, drawers |
| `--bg-surface-subtle` | `#EFECE4` | `#212A36` | Segmented tracks, wells, KPI tiles |
| `--bg-canvas` | `#FAF8F3` | `#131922` | 2D density & marginal plot ground |
| `--border-subtle` | `#E4DFD3` | `#2A3544` | 1px hairline dividers |
| `--border-strong` | `#CFC8B8` | `#3C4B60` | Hover / active input borders |
| `--ink-primary` | `#18222F` | `#EDF1F5` | Headings, primary copy, axis labels |
| `--ink-secondary` | `#4C5866` | `#A6B3C2` | Control labels, explanatory text |
| `--ink-muted` | `#7C8691` | `#6E7D8F` | Axis ticks, units, secondary metadata |
| `--accent-primary` | `#155E75` | `#38BDF8` | Primary active control, Chain 1 |
| `--accent-primary-soft` | `rgba(21, 94, 117, 0.10)` | `rgba(56, 189, 248, 0.14)` | Active pill tint |
| `--chain-1` | `#155E75` | `#38BDF8` | Chain 1 (Prussian Teal / Sky) |
| `--chain-2` | `#C97A16` | `#F59E0B` | Chain 2 (Burnished Amber) |
| `--chain-3` | `#5B4B8A` | `#A78BFA` | Chain 3 (Academic Indigo) |
| `--chain-4` | `#2F7A52` | `#34D399` | Chain 4 (Forest Pine) |
| `--semantic-ok` | `#1F8A5B` | `#34D399` | Healthy $\hat{R}$, accepted step |
| `--semantic-warn` | `#C27803` | `#FBBF24` | Marginal $\hat{R}$, low E-BFMI, U-turn |
| `--semantic-danger` | `#D63B2F` | `#FB5A4E` | Divergent transitions, rejected step, $\hat{R} > 1.05$ |
| `--hmc-trajectory` | `#D47218` | `#FB923C` | HMC Leapfrog trajectory polyline |
| `--hmc-momentum` | `#9A3412` | `#FDBA74` | Initial momentum vector arrow |
| `--nuts-forward` | `#155E75` | `#38BDF8` | NUTS forward doubling branch |
| `--nuts-backward` | `#5B4B8A` | `#A78BFA` | NUTS backward doubling branch |
| `--nuts-uturn` | `#C97A16` | `#FBBF24` | NUTS U-turn termination chord |
| `--shadow-card` | `0 1px 2px rgba(24, 34, 47, 0.04), 0 4px 16px rgba(24, 34, 47, 0.03)` | `0 1px 2px rgba(0, 0, 0, 0.28), 0 6px 20px rgba(0, 0, 0, 0.22)` | Restrained editorial elevation |
| `--shadow-float` | `0 4px 20px rgba(24, 34, 47, 0.09)` | `0 6px 24px rgba(0, 0, 0, 0.45)` | Floating transport bar / tooltip |

#### Topographic Log-Density Colormap (Canvas Perceptual Ramp)
Use a 5-stop perceptual ramp over normalized density $t \in [0, 1]$ (where $t = \exp\big(\text{clamp}((\log p - \log p_{\max}) / \text{range},\; -1, 0)\big)^{0.55}$ so subtle tails and sharp peaks are both legible without muddying sample dots):
- **Light Mode stops**: `0.00: #FAF8F3` → `0.22: #ECF1EC` → `0.48: #C8DDD8` → `0.76: #82ACA7` → `1.00: #2C5D66`. Contour iso-lines: `rgba(24, 34, 47, 0.14)` (minor), `rgba(24, 34, 47, 0.26)` (major every 3rd level).
- **Dark Mode stops**: `0.00: #131922` → `0.22: #172A35` → `0.48: #1E4656` → `0.76: #2B6D7A` → `1.00: #56A3A6`. Contour iso-lines: `rgba(237, 241, 245, 0.13)` (minor), `rgba(237, 241, 245, 0.25)` (major).

### 1.3 Typography Hierarchy (100% Local Offline-Safe Stack)
- **Display / Editorial Serif (`--font-serif`)**: `"Noto Serif SC", "Source Han Serif SC", "Songti SC", "Georgia", "Cambria", serif`
  - Used for Masthead main title (`17px`, weight `600`, tracking `0.02em`), Insight Card headline (`14.5px`, weight `600`), and Formula Modal section titles.
- **UI & Analytical Sans (`--font-sans`)**: `"Noto Sans SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`
  - Base `13px`, labels `12px`, compact uppercase/spaced section headers `11px` weight `600` (`letter-spacing: 0.06em`, color `--ink-secondary`).
- **Numeric & Technical Mono (`--font-mono`)**: `"Cascadia Code", "JetBrains Mono", "Consolas", ui-monospace, monospace`
  - **MANDATORY**: Apply `font-variant-numeric: tabular-nums;` to ALL KPI numbers, slider readouts, axis ticks, coordinates, iteration counters, and table values so numbers never jitter horizontally during live animation.
- **Math Formulas**: Render via locally bundled **KaTeX** (`katex` + `katex/dist/katex.min.css`) in Insight Cards and the Math Reference Modal.

---

## 2. Layout Architecture & Viewport Budget

### 2.1 Zero-Scroll Desktop Laboratory Grid (`>= 1200px`)
Target hero viewport: **`1440×900`** and **`1280×800`** must show the entire laboratory (Masthead + Controls + Joint 2D/Marginal Stage + KPIs + Trace/ACF/Energy + Intuition Card) **with zero outer page scroll** (`height: 100vh; overflow: hidden` on desktop `>= 1200px` with `min-height: 740px`; gracefully falls back to vertical scroll below `1200px` or `height < 740px`).

```text
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│ MASTHEAD (52px height, border-bottom 1px var(--border-subtle), padding: 0 20px)                 │
│ [LogoMark] 贝叶斯 MCMC 采样器实验室  ·  Atlas   │ [峡谷漫步][步长爆炸][漏斗魔咒][双峰困陷][交互回归] │ [公式] [☀/☾] │
├───────────────────────┬───────────────────────────────────────────────┬─────────────────────────┤
│ LEFT RAIL (276px)     │ CENTER HERO STAGE (1fr, min-width: 520px)     │ RIGHT DIAGNOSTICS (364px)│
│ padding: 14px 16px    │ padding: 14px 16px                            │ padding: 14px 16px      │
│ overflow-y: auto      │ flex-col, gap: 10px                           │ flex-col, gap: 10px     │
│                       │                                               │ overflow-y: auto        │
│ • 采样算法 (2×2 Grid) │ ┌───────────────────────────────────────────┐ │ • 4-Tile KPI Strip      │
│   RWMH | Gibbs        │ │ Stage Top Bar (32px):                     │ │   [R̂] [Bulk-ESS]      │
│   HMC  | NUTS         │ │  Target Name + Math Summary | CP/NCP Pill │ │   [接受率] [Divergences]│
│                       │ │  (when Funnel) + Chain Swatches           │ │                         │
│ • 目标后验分布         │ ├───────────────────────────────┬───────────┤ │ • (When Regression:     │
│   5 clean selectable  │ │ Top Marginal θ₁ (68px height) │ Mini Info │ │    Interactive Data     │
│   cards/rows          │ │ Histogram+KDE + True PDF      │ Box 68×68 │ │    Scatter Card 168px!) │
│   + target param      │ ├───────────────────────────────┼───────────┤ │                         │
│     slider (e.g. ρ    │ │                               │ Right     │ │ • Diagnostic Charts     │
│     or modes d)       │ │   MAIN 2D TOPOGRAPHIC STAGE   │ Marginal  │ │   Card (flex: 1, min    │
│                       │ │   (100% crisp High-DPI Canvas │ θ₂ (68px  │ │   height ~260px):       │
│ • 核心超参数           │ │    + SVG axes + crosshair)    │ width)    │ │   - Always visible      │
│   Only controls valid │ │                               │ Hist+KDE  │ │     compact Traceplot   │
│   for active sampler! │ │   [Top-left subtle legend]    │ + True    │ │     (θ₁ & θ₂ toggle)    │
│   - ε (Step size)     │ │   [Bottom-center Floating     │   PDF     │ │   - Segmented lower     │
│   - L / maxTreeDepth  │ │    Transport Bar:             │           │ │     chart:              │
│   - Dual Avg / Mass M │ │    ▶/⏸ | +1步 | +200 | ↺ | 慢中快]        │ │     [ACF 自相关]        │
│   - Target δ (NUTS)   │ └───────────────────────────────┴───────────┘ │     [哈密顿能量 E-BFMI] │
│                       │                                               │                         │
│ • 链与展示设置         │ Stage Footer Status Bar (30px):               │ • 数学直觉解读卡片       │
│   - 链数 (1–4)        │  Post-warmup N · Warmup progress · ε (adapted)│   (Archival tinted box  │
│   - 预热 Warmup       │  · M⁻¹ diag · Click canvas hint               │    w/ KaTeX formula +   │
│   - 随机种子 Seed     │                                               │    1-click CTA button!) │
│   - 显示预热/轨迹开关  │                                               │                         │
└───────────────────────┴───────────────────────────────────────────────┴─────────────────────────┘
```

### 2.2 Spacing, Radii, and Restraint Rules
- **Card Radius**: `10px` (`--radius-lg`), inner control radius `7px` (`--radius-md`), pill radius `999px`.
- **Borders**: Crisp `1px solid var(--border-subtle)` on every card; avoid heavy multi-layer drop shadows except on the floating Transport Bar and hover Tooltip.
- **No Crowding**: Every section in the Left Rail separated by `14px` vertical gap and a subtle `1px` hairline or clean whitespace. Slider rows strictly use a 2-row compact layout: top row `Label (left)` + `Monospace Value (right)`, bottom row slim custom `4px` track slider with `14px` circular thumb (`--accent-primary`).
- **Embed Mode (`?embed=1`)**: Hides the preset bar text subtitle, compacts masthead to `40px`, keeping the full interactive lab self-contained for academic blog iframes.

---

## 3. Pedagogical Presets ("Aha!" Moments)

Each preset configures `(target, targetParams, sampler, samplerParams, chains, warmup, speed, initialBurst)` and attaches a concise, publication-grade Chinese mathematical insight card with KaTeX formula and a **1-click comparison CTA**:

1. **`canyon` · 峡谷漫步 (Default on Initial Load)**
   - **Config**: Target = `correlated_gaussian` ($\rho = 0.94$), Sampler = `rwmh`, $\epsilon = 0.32$, Chains = `2`, Warmup = `80`, Speed = `medium`, initial pre-run = `240` steps (160 post-warmup draws per chain so the screen immediately opens alive with meaningful contours, samples, marginal curves, ACF lags, and diagnostics — never a blank empty canvas!).
   - **Insight**: 解释为何在强相关后验（$\rho=0.94$）中，各向同性随机游走 RWMH 的步长受限于窄轴方差 $\sqrt{1-\rho^2}$，被迫在峡谷壁间低效徘徊（自相关缓慢衰减、Bulk-ESS 极低）。
   - **1-Click CTA**: `切换 NUTS 顺滑滑行 →` (switches to NUTS on the same $\rho = 0.94$ landscape, keeps/resets cleanly, runs 240 draws so the user sees ESS jump by ~10×!).

2. **`explosion` · 步长爆炸 (HMC 辛积分失效)**
   - **Config**: Target = `correlated_gaussian` ($\rho = 0.90$), Sampler = `hmc`, $\epsilon = 0.70$ (strictly exceeding the exact symplectic Leapfrog stability limit $2\sqrt{1-\rho} \approx 0.6325$ for identity mass matrix!), $L = 12$, `adaptStepSize = false`, `adaptMassMatrix = false`, Chains = `2`, Warmup = `40`, Speed = `slow`, initial pre-run = `120` steps (80 post-warmup draws per chain so Split-$\hat{R}$, ESS, Energy E-BFMI, and post-warmup Divergences are immediately populated on first paint).
   - **Insight**: 展示蛙跳（Leapfrog）辛积分的稳定性阈值 $\epsilon < 2/\omega_{\max} = 2\sqrt{1-\rho} \approx 0.632$：当步长 $\epsilon = 0.70$ 越过临界值时，哈密顿量 $H(q, p)$ 不再近似守恒，能量误差 $|\Delta H|$ 指数爆炸并触发红色 **Divergent Transitions** 警报。
   - **1-Click CTA**: `降至稳定步长 ε = 0.16 →` (sets $\epsilon = 0.16$, resets and runs smoothly with 0 divergences!).

3. **`funnel` · 漏斗魔咒 (Neal's Funnel · CP ↔ NCP)**
   - **Config**: Target = `neals_funnel` (`parameterization = 'cp'`, `viewSpace = 'original'`, $\sigma_v = 2.5$), Sampler = `nuts`, $\epsilon = 0.25$, `maxTreeDepth = 8`, `adaptStepSize = true`, `adaptMassMatrix = false`, `targetAccept = 0.80`, Chains = `2`, Warmup = `180`, Speed = `medium`, initial pre-run = `360` steps (180 post-warmup draws per chain — enough to finish warmup and show unmistakable red divergences concentrated in the funnel throat $v \in [-4.5, -1.5]$ plus right-marginal $v$ tail truncation!).
   - **Insight**: 揭示层级贝叶斯模型中经典的几何病态——Neal's Funnel：中心化参数化（CP）在漏斗颈部（$v \ll 0$）曲率呈指数爆炸 $e^{-v}$，全局步长必然导致发散与下尾截断；通过重参数化 $x = z \cdot e^{v/2}$ 转为非中心化（NCP），采样几何瞬间化为标准高斯。
   - **1-Click CTA**: `切换非中心化 NCP 破局 →` (toggles between `cp` and `ncp`, auto-runs 360 steps to display 0 divergences and perfect marginal fit!).

4. **`bimodal` · 双峰困陷 (Mode Trapping)**
   - **Config**: Target = `bimodal_mixture` (`modes = 2`, `separation = 2.25`), Sampler = `rwmh`, $\epsilon = 0.45$, Chains = `4` (explicitly initialized dispersed across both modes!), Warmup = `80`, Speed = `medium`, initial pre-run = `220` steps (140 post-warmup draws per chain).
   - **Insight**: 展示局部采样器跨越低密度能量势垒的困难：单条链的轨迹看似平稳收敛，但 4 条分散初始化链各自困于不同模态，导致多链 **Split-$\hat{R} \gg 1.05$** 亮红报警——印证 Gelman-Rubin 多链诊断的不可替代性。
   - **1-Click CTA**: `增大步长 ε = 1.6 尝试跨峰 →` (adjusts $\epsilon = 1.6$ and resets so students see acceptance rate drop while chains begin hopping between modes).

5. **`regression` · 交互贝叶斯回归 (Data → Posterior)**
   - **Config**: Target = `bayesian_regression`, Sampler = `nuts`, Chains = `2`, Warmup = `120`, Speed = `medium`, initial pre-run = `280` steps (160 post-warmup draws per chain).
   - **Insight**: 实时连接数据空间 $(x_i, y_i)$ 与参数后验 $(\beta_0, \beta_1)$。当自变量未中心化（$\bar{x} > 0$）时，截距与斜率高度负相关；在右侧数据图中拖拽任意点或一键中心化 $x$，即可直观看到后验等高线旋转、收缩与预测直线簇同步形变。
   - **1-Click CTA**: `一键中心化自变量 x →` (centers $x_i \leftarrow x_i - \bar{x}$ and re-samples, visually rotating the tilted posterior ellipse into an axis-aligned ellipse!).

---

## 4. Mathematical Engine Specification (100% From-Scratch TypeScript)

All code under `src/engine/` must have **zero React/DOM dependencies** (pure deterministic TypeScript modules testable directly under Vitest).

### 4.1 Deterministic PRNG (`src/engine/rng.ts`)
- Implement `SeededRng` using **Mulberry32** (32-bit state) + **Box-Muller** transform (caching the spare standard normal).
- Provide `uniform(): number` in $(0, 1)$, `normal(mean = 0, sd = 1): number`, `int(min, max): number`, `fork(salt: number): SeededRng` so Chain $c$ is deterministically seeded via `deriveChainSeed(baseSeed, chainIndex)`.

### 4.2 Target Distributions (`src/engine/targets.ts`)

Common interface:
```ts
export type Vec2 = [number, number];
export interface Bounds2D { xMin: number; xMax: number; yMin: number; yMax: number; }
export interface TargetDistribution {
  id: TargetId;
  nameZh: string;
  nameEn: string;
  paramLabels: [string, string]; // e.g. ['θ₁', 'θ₂'], ['x', 'v'], ['β₀ (截距)', 'β₁ (斜率)']
  bounds: Bounds2D;
  logp(q: Vec2): number;
  gradLogp(q: Vec2): Vec2;
  /** Exact 1D marginal PDFs for overlaying on the Top/Right Marginal panels */
  marginalPdfX(x: number): number;
  marginalPdfY(y: number): number;
  /** Exact conditional sampler for Gibbs along axis 0 or 1 */
  sampleConditional(axis: 0 | 1, current: Vec2, rng: SeededRng): number;
  /** Initial dispersed starting points for chains 0..3 */
  initialPoint(chainIndex: number, rng: SeededRng): Vec2;
  /** Optional map from sampling space to display/original space (for Neal's Funnel NCP) */
  toOriginalSpace?(q: Vec2): Vec2;
}
```

Exact mathematical definitions:
1. **`correlated_gaussian`** (`rho` $\in [-0.98, 0.98]$, default `0.94`, $\sigma_1=\sigma_2=1$, $\mu=(0,0)$):
   - $\log p(x, y) = -\frac{x^2 - 2\rho x y + y^2}{2(1-\rho^2)} - \log(2\pi\sqrt{1-\rho^2})$.
   - $\nabla \log p = \big(-\frac{x - \rho y}{1-\rho^2},\; -\frac{y - \rho x}{1-\rho^2}\big)$.
   - Marginals: both $\mathcal{N}(0, 1)$. Bounds: `[-3.6, 3.6] × [-3.6, 3.6]`.
   - Gibbs conditional: $x \mid y \sim \mathcal{N}(\rho y, 1-\rho^2)$, $y \mid x \sim \mathcal{N}(\rho x, 1-\rho^2)$.

2. **`rosenbrock`** (Smooth Bayesian Banana, $\sigma_x = 1.25$, $\sigma_y = 0.32$, curvature $b \in [0.15, 0.80]$, default $b = 0.45$):
   - $x \sim \mathcal{N}(0, \sigma_x^2)$, $y \mid x \sim \mathcal{N}\big(b(x^2 - \sigma_x^2), \sigma_y^2\big)$.
   - Let $r_y = y - b(x^2 - \sigma_x^2)$.
   - $\log p(x, y) = -\frac{x^2}{2\sigma_x^2} - \frac{r_y^2}{2\sigma_y^2} - \log(2\pi\sigma_x\sigma_y)$.
   - $\frac{\partial \log p}{\partial x} = -\frac{x}{\sigma_x^2} + \frac{2 b x r_y}{\sigma_y^2}$, $\frac{\partial \log p}{\partial y} = -\frac{r_y}{\sigma_y^2}$.
   - Marginals: `marginalPdfX` is exact $\mathcal{N}(0, \sigma_x^2)$; `marginalPdfY` computed via deterministic adaptive Simpson (or composite Gauss-Legendre) quadrature exploiting even symmetry $2\int_0^{7\sigma_x} p(x, y)\,dx$ with tail truncation $< 10^{-11}$ and absolute quadrature accuracy $< 10^{-8}$.
   - Gibbs conditional: axis `1` is exact $\mathcal{N}(b(x^2 - \sigma_x^2), \sigma_y^2)$; axis `0` uses exact 1D Slice Sampling (Neal 2003 stepping-out + shrinkage on $f(x) = \log p(x, y)$).
   - Bounds: `[-3.8, 3.8] × [-2.0, 4.4]`.

3. **`bimodal_mixture`** (`modes: 2 | 3`, `separation d` $\in [1.2, 3.2]$, default `modes = 2, d = 2.25`, component $\sigma = 0.55$):
   - `modes = 2`: equal weights $(0.5, 0.5)$, centers $(-0.85d, -0.55d)$ and $(+0.85d, +0.55d)$, isotropic $\sigma^2 I$.
   - `modes = 3`: weights $(0.35, 0.35, 0.30)$, centers $(0, 0.95d)$, $(-0.85d, -0.55d)$, $(+0.85d, -0.55d)$, isotropic $\sigma^2 I$.
   - Stable `logSumExp` for `logp`; exact gradient $\sum_k r_k(q) \nabla \log \mathcal{N}_k(q)$ where $r_k(q) = \text{softmax}_k(\log w_k + \log \mathcal{N}_k(q))$.
   - Exact analytic 1D Gaussian mixture marginals & exact 1D conditional mixture Gibbs sampler.
   - Bounds: `[-4.2, 4.2] × [-3.8, 3.8]`.
   - `initialPoint`: Place chains 0, 2 near mode 0 and chains 1, 3 near mode 1 (with small jitter) so Mode Trapping immediately manifests in multi-chain $\hat{R}$!

4. **`neals_funnel`** ($\sigma_v = 2.5$, `parameterization: 'cp' | 'ncp'`, `viewSpace: 'sampling' | 'original'`):
   - Note coordinate order: **`q = [x, v]` (CP)** or **`q = [z, v]` (NCP)** so the horizontal axis is $x$ (or $z$) and the vertical axis is $v$ (making the contour visually an **upright funnel**!).
   - **CP (`q = [x, v]`)**:
     - Guard extreme $v$: if $v < -50$ or $v > 50$, return `-Infinity` (avoid silent float overflow so divergence detection fires reliably).
     - $\log p(x, v) = -\frac{v^2}{2\sigma_v^2} - \frac{1}{2}\log(2\pi\sigma_v^2) - \frac{v}{2} - \frac{x^2}{2 e^v} - \frac{1}{2}\log(2\pi)$.
     - $\frac{\partial \log p}{\partial x} = -x e^{-v}$, $\frac{\partial \log p}{\partial v} = -\frac{v}{\sigma_v^2} - \frac{1}{2} + \frac{x^2}{2} e^{-v}$.
     - Marginals: `marginalPdfY(v)` = exact $\mathcal{N}(0, \sigma_v^2)$; `marginalPdfX(x)` via deterministic adaptive Simpson / composite Gauss-Legendre quadrature over $v \in [-7\sigma_v, 7\sigma_v]$ (accurate to $< 10^{-8}$).
     - Bounds: `x ∈ [-10.5, 10.5]`, `v ∈ [-7.2, 6.2]`.
     - Gibbs conditional: axis `0` ($x \mid v$) exact $\mathcal{N}(0, e^v)$; axis `1` ($v \mid x$) via exact 1D Slice Sampling.
   - **NCP (`q = [z, v]`)**:
     - $\log p(z, v) = -\frac{z^2}{2} - \frac{v^2}{2\sigma_v^2} - \log(2\pi\sigma_v)$.
     - $\frac{\partial \log p}{\partial z} = -z$, $\frac{\partial \log p}{\partial v} = -\frac{v}{\sigma_v^2}$.
     - `toOriginalSpace([z, v]) = [z * Math.exp(0.5 * v), v]`.
     - When `viewSpace === 'sampling'`, plot in $(z, v)$ bounds `[-4.2, 4.2] × [-7.2, 6.2]` with NCP contours and $\mathcal{N}(0,1)$ / $\mathcal{N}(0,\sigma_v^2)$ marginals.
     - When `viewSpace === 'original'` (recommended default when switching to NCP so students directly compare against CP!), plot the **original Funnel contours** in $(x, v)$ bounds `[-10.5, 10.5] × [-7.2, 6.2]` and map every NCP sample & trajectory point via `toOriginalSpace`, showing the funnel throat completely filled with 0 divergences!

5. **`bayesian_regression`** (Interactive 2D Bayesian Linear Regression):
   - Data: `points: Array<{ x: number; y: number }>` (default 8 points around $y = 0.6 + 1.1x + \varepsilon$ with $x \in [0.5, 3.1]$ so posterior $(\beta_0, \beta_1)$ has strong negative correlation $\rho \approx -0.88$).
   - Likelihood noise $\sigma = 0.65$, prior $(\beta_0, \beta_1) \sim \mathcal{N}(0, \tau^2 I)$ with $\tau = 3.5$.
   - Exact `logp` and `gradLogp` computed directly from prior + sum of Gaussian log-likelihoods over `points`.
   - Exact closed-form conjugate posterior $(\mu_N, \Sigma_N)$ computed in $O(n)$ to supply exact `marginalPdfX`, `marginalPdfY`, exact Gibbs conditionals, and auto-fitted/stable viewport bounds (centered smoothly around $\mu_N$ with padding $\pm 4\sigma$, clamped neatly so dragging a point never violently snaps the camera).

### 4.3 Four MCMC Samplers (`src/engine/samplers/`)

All samplers implement a common `ChainState` + `stepChain(...)` producing a `StepRecord`:
- `q: Vec2` (accepted/current state in sampling space)
- `displayQ: Vec2` (mapped via `toOriginalSpace` if applicable)
- `isWarmup: boolean`
- `accepted: boolean`
- `acceptProb: number`
- `divergent: boolean`
- `divergentPoint?: Vec2`
- `energy?: number` ($H(q, p)$ for HMC/NUTS)
- `energyError?: number` ($\Delta H = H_{\text{new}} - H_0$)
- `treeDepth?: number` (NUTS)
- `leapfrogSteps?: number` (HMC/NUTS)
- `geometry`: Discriminated union carrying exact visualization primitives for the latest step:
  - `rwmh`: `{ kind: 'rwmh'; from: Vec2; proposed: Vec2; accepted: boolean; sigma: Vec2 }`
  - `gibbs`: `{ kind: 'gibbs'; from: Vec2; corner: Vec2; to: Vec2 }`
  - `hmc`: `{ kind: 'hmc'; points: Vec2[]; initialMomentum: Vec2; accepted: boolean; divergent: boolean; energyError: number }`
  - `nuts`: `{ kind: 'nuts'; forward: Array<{ q: Vec2; depth: number }>; backward: Array<{ q: Vec2; depth: number }>; origin: Vec2; selected: Vec2; uTurnPair?: [Vec2, Vec2]; divergentPoint?: Vec2; treeDepth: number }`

#### Symplectic Leapfrog Integrator (`src/engine/leapfrog.ts`)
Pure reusable function `leapfrogStep(q, p, gradLogp, epsilon, invMassDiag)`:
1. $p_{1/2} = p + \frac{\epsilon}{2} \nabla \log p(q)$
2. $q_{\text{new}} = q + \epsilon \cdot (M^{-1} \odot p_{1/2})$
3. $g_{\text{new}} = \nabla \log p(q_{\text{new}})$
4. $p_{\text{new}} = p_{1/2} + \frac{\epsilon}{2} g_{\text{new}}$
- Strictly time-reversible: advancing $L$ steps then negating $p \to -p$ and advancing $L$ steps MUST return to $(q_0, -p_0)$ within $< 10^{-10}$!

#### Dual Averaging & Windowed Diagonal Mass Matrix (`src/engine/adaptation.ts`)
- **Nesterov Dual Averaging** (Hoffman & Gelman 2014 Algorithm 5/6):
  - $\mu = \log(10 \epsilon_0)$, $\gamma = 0.05$, $t_0 = 10$, $\kappa = 0.75$.
  - On each warmup iteration $m$:
    $$\bar{H}_m = \left(1 - \frac{1}{m + t_0}\right)\bar{H}_{m-1} + \frac{1}{m + t_0}(\delta - \alpha_m)$$
    $$\log \epsilon_m = \mu - \frac{\sqrt{m}}{\gamma} \bar{H}_m, \qquad \log \bar{\epsilon}_m = m^{-\kappa} \log \epsilon_m + (1 - m^{-\kappa}) \log \bar{\epsilon}_{m-1}$$
  - Clamp $\epsilon_m \in [10^{-4}, 5.0]$ for numerical safety; upon exiting warmup, freeze $\epsilon = \bar{\epsilon}$.
- **Windowed Diagonal Mass Matrix** (when `adaptMassMatrix = true`):
  - Welford online variance accumulator during middle warmup window (`[0.15 * W, 0.85 * W]`).
  - Shrinkage toward identity (Stan's `n / (n + 5)` regularization) clamped to `[0.02, 50]` to prevent degenerate scaling.
  - Reset dual averaging cleanly after mass matrix update so final 15% of warmup calibrates $\epsilon$ to the adapted metric $M^{-1}$.

#### NUTS Implementation (`src/engine/samplers/nuts.ts`)
- Multinomial trajectory sampling (Betancourt 2017 / Stan 2.10+):
  - Draw $p_0 \sim \mathcal{N}(0, M)$, compute $H_0 = -\log p(q_0) + \frac{1}{2}\sum_i p_{0,i}^2 M_{ii}^{-1}$.
  - Maintain `qMinus, pMinus, qPlus, pPlus`, `logSumWeight = 0` (relative to $-H_0$), `qProp = q0`.
  - Loop `depth = 0 .. maxTreeDepth - 1`:
    - Pick direction $v \in \{-1, +1\}$ with probability 0.5.
    - Call `buildTree(edgeQ, edgeP, v, depth, epsilon, H0, invMassDiag, target, rng)`:
      - Base case `depth === 0`: 1 leapfrog step in direction $v \cdot \epsilon$; compute $H_1$; `divergent = !Number.isFinite(H1) || (H1 - H0) > 1000`; `logWeight = divergent ? -Infinity : (H0 - H1)`; `acceptStat = divergent ? 0 : Math.min(1, Math.exp(H0 - H1))`.
      - Recursive case `depth > 0`: build first subtree; if not `stop`, build second subtree from outer edge; merge proposals via multinomial log-weight sampling (`prob = exp(logW2 - logSumExp(logW1, logW2))`); check generalized U-turn on merged endpoints `(qMinus, pMinus, qPlus, pPlus, invMassDiag)`.
    - Biased progressive transition from old tree to new subtree (`prob = Math.min(1, Math.exp(sub.logWeight - totalLogWeight))`) if `!sub.stop`.
    - Merge `totalLogWeight = logSumExp(totalLogWeight, sub.logWeight)`.
    - Check full-tree generalized U-turn:
      $$\text{isUTurn}(q^-, p^-, q^+, p^+, M^{-1}) \iff (q^+ - q^-) \cdot (M^{-1} p^-) < 0 \;\lor\; (q^+ - q^-) \cdot (M^{-1} p^+) < 0$$
    - Break if `sub.stop || isUTurn`.
  - Compute mean `acceptProb = sumAcceptStat / nLeapfrog` for Dual Averaging!
  - Store `forward` and `backward` ordered nodes + `uTurnPair` so Canvas visualizes the exact NUTS doubling tree!

### 4.4 Diagnostics Engine (`src/engine/diagnostics.ts`)
Implement exact Stan / Vehtari et al. (2021) formulas:
- `invNormCDF(p: number): number` — Peter Acklam's rational approximation (relative error $< 1.15 \times 10^{-9}$).
- `rankNormalize(chains: number[][]): number[][]` — average ranks for ties + Blom transform $z = \Phi^{-1}((r - 3/8)/(S + 1/4))$.
- `splitChains(chains: number[][]): number[][]` — splits each chain of length $N$ into two halves of length $\lfloor N/2 \rfloor$ (requires $N \ge 4$).
- `computeSplitRhat(chains: number[][]): number | null` — standard split-$\hat{R} = \sqrt{\widehat{\text{var}}^+ / W}$.
- `computeRankSplitRhat(chains: number[][]): number | null` — $\max(\hat{R}_{\text{bulk}}, \hat{R}_{\text{tail}})$ where bulk uses rank-normalized values and tail uses rank-normalized folded $|x - \text{median}(x)|$.
- `computeESS(chains: number[][]): { bulkEss: number | null; tailEss: number | null; tau: number | null }` — Geyer initial monotone positive sequence across split chains.
- `computeACF(chains: number[][], maxLag = 30): number[]` — pooled post-warmup autocorrelation lags $0 \dots 30$.
- `computeEBFMI(energiesPerChain: number[][]): number | null` — mean E-BFMI across chains: $\frac{\sum_{t=1}^{N-1}(E_t - E_{t-1})^2}{\sum_{t=0}^{N-1}(E_t - \bar{E})^2}$.
- **Multi-parameter summary**: Always compute diagnostics for both $\theta_1$ and $\theta_2$ (in display/original space when in Funnel NCP original view, or sampling space otherwise) and surface the conservative worst-case ($\max \hat{R}$, $\min \text{Bulk-ESS}$, $\min \text{Tail-ESS}$) on the KPI strip, with exact per-dimension breakdown shown clearly inside the KPI tooltip / subtitle!

---

## 5. High-DPI Canvas & Interactive Visualization Details

### 5.1 Joint Stage (2D Density + Aligned Marginals)
- Use CSS Grid inside the Stage card:
  - `grid-template-columns: 1fr 76px;`
  - `grid-template-rows: 68px 1fr;`
  - Cell `(1,1)`: **Top Marginal ($\theta_1$)** — SVG or High-DPI Canvas aligned strictly to the exact X pixel bounds of the 2D Canvas! Draws translucent filled histogram + smooth Gaussian KDE curve (combined post-warmup draws, or per-chain faint outlines when multi-chain) overlaid with the **dashed deep-ink exact true marginal PDF**.
  - Cell `(1,2)`: **Corner Status Emblem (`76×68px`)** — quiet editorial stamp displaying post-warmup count `N`, active chain color dots, and current space label (e.g. `CP` / `NCP`).
  - Cell `(2,1)`: **Main 2D Topographic Canvas** — responsive `ResizeObserver` + `window.devicePixelRatio` scaling:
    1. Offscreen cached `160×160` perceptual density heatmap + **Marching Squares** smooth contour iso-lines (only recomputed when target, target params, or theme changes!).
    2. Subtle coordinate grid & clean axis tick labels inset slightly along left/bottom edges (so top/right marginals align 100% flush with plot data bounds!).
    3. Sample cloud:
       - Optional warmup points (muted open circles `opacity: 0.28`, toggleable, default subtle on).
       - Post-warmup points colored by `--chain-1..4` (`r = 2.4px`, `opacity: 0.52`, crisp anti-aliased).
       - Divergent transitions: unmistakable `--semantic-danger` ring (`r = 6px`, `strokeWidth = 1.8px`) + solid center dot (`r = 2.5px`) + subtle glow (`rgba(214,59,47,0.22)`), drawn **on top of all regular samples** so they can never be buried!
    4. Active step geometry overlay (for Chain 1 — or all chains' current heads + Chain 1's detailed geometry so it stays visually uncluttered!):
       - **RWMH**: Dashed 1σ & 2σ proposal ellipses around `from`, dashed vector to `proposed` with emerald check halo (accept) or vermilion `×` (reject).
       - **Gibbs**: Dashed orthogonal guide crosshair through `corner` + crisp 2-segment right-angle staircase arrow `from → corner → to`.
       - **HMC**: Smooth glowing copper polyline tracing every Leapfrog point `q_0..q_L` (animated progressively in `慢` mode!), subtle bead dots at each leapfrog step, initial momentum vector arrow from `q_0`, and compact floating badge showing `ΔH = +0.012`.
       - **NUTS**: Forward subtree polyline in `--nuts-forward`, backward subtree polyline in `--nuts-backward`, leaf/node beads sized slightly by tree depth, amber dashed chord connecting `uTurnPair` when U-turn triggers, emerald ring on selected next state, vermilion burst if divergent!
    5. Hover Crosshair: Moving mouse over the 2D canvas shows faint hairline crosshair and a crisp floating coordinates pill (`x = 1.24, y = -0.38 · log p = -2.14`) in the bottom-right corner of the canvas. Clicking the canvas when paused repositions Chain 1's starting point so users can test arbitrary initializations!
    6. **Floating Transport Bar** anchored cleanly at bottom-center (`bottom: 12px`) with translucent frosted paper surface (`backdrop-filter: blur(8px)`):
       - `[▶ 播放 / ⏸ 暂停]` (Primary filled pill)
       - `[+1 步]` (Single-step with geometry inspection)
       - `[+200]` (Instant burst)
       - `[↺ 重置]`
       - Divider + 3-way speed toggle `[慢 | 中 | 快]`
  - Cell `(2,2)`: **Right Marginal ($\theta_2$)** — rotated 90° aligned strictly to the exact Y pixel bounds of the 2D Canvas, showing histogram + KDE + dashed exact true marginal PDF!

### 5.2 Right Diagnostics Column
1. **4-Tile Health KPI Strip (2×2 compact grid)**:
   - **Split-$\hat{R}$** (Rank-normalized, with green/amber/red status dot; displays `—` with subtle caption `需 ≥ 2 链` or `预热中` before ready).
   - **Bulk-ESS** (plus `Tail` sub-value in small mono muted text, e.g. `Bulk 412 · Tail 358`).
   - **接受率 (Accept)** (with target reference e.g. `目标 0.80` for NUTS or `0.65` for HMC).
   - **发散步 (Divergences)** (turns soft vermilion-tinted surface `#FDF2F1` / dark `rgba(251,90,78,0.12)` with bold vermilion count whenever `> 0`!).
2. **Bayesian Regression Interactive Data Panel** *(rendered cleanly above Diagnostic Charts ONLY when `target === 'bayesian_regression'`)***:
   - Compact SVG scatter plot (`height: 162px`) in data space $(x, y) \in [-3.5, 4.5] \times [-2, 6]$.
   - Draws ~24 translucent sampled posterior regression lines $y = \beta_0 + \beta_1 x$ from the latest post-warmup chain draws + bold posterior mean line!
   - Draggable data points (pointer capture drag in real time, updating posterior contours & re-centering smoothly), click empty space to add a point (up to 16), right-click / Shift-click a point to remove (min 3), plus mini toolbar buttons: `中心化 x`, `加离群点`, `重置点`.
3. **Live Diagnostic Charts Card** (clean SVG charts with tabular-nums axes):
   - **Upper Chart — Traceplot (多链轨迹图)**:
     - Dimension switch pill `[θ₁ | θ₂]` right in the card header (shows exact parameter symbol e.g. `[x | v]` or `[β₀ | β₁]`).
     - Multi-chain polylines colored `--chain-1..4`, shaded left warmup region (optional subtle vertical dashed line marking warmup end), and tiny vermilion tick marks along the top edge wherever a Divergence occurred!
   - **Lower Chart — Tabbed `[ACF 自相关 | 哈密顿能量 E-BFMI]`**:
     - **ACF Tab**: Crisp vertical lollipop/bar chart for lags `0..30`, shaded `±1.96/√N` confidence band, separate toggle or overlaid thin bars for `θ₁` and `θ₂`.
     - **Energy Tab** (for HMC/NUTS; shows graceful note for RWMH/Gibbs explaining why gradient-free samplers have no Hamiltonian energy): Stan-style overlaid density histograms of **Marginal Energy $\pi_E(E - \bar{E})$** vs **Transition Energy $\pi_{\Delta E}(E_i - E_{i-1})$**, plus live **E-BFMI** badge (green if $\ge 0.3$, amber/red if $< 0.3$).
4. **Curated Mathematical Intuition Card (`数学直觉`)**:
   - Warm subtle recessed card (`--bg-surface-subtle` with `3px` left accent border in `--accent-primary` or `--semantic-danger` when Divergences > 0).
   - Crisp serif title, 2–3 concise sentences of Chinese statistical insight, one clean inline/display **KaTeX** equation, and a single crisp **Action CTA Button** (e.g., `切换非中心化 NCP 破局 →`).

### 5.3 Math Reference Modal (`公式与原理` button in Masthead)
- Clean editorial overlay modal (dismissible via `Esc` or backdrop click) summarizing with KaTeX:
  1. Target log-densities & gradients (all 5 targets including CP vs NCP Jacobian change of variables).
  2. Sampler transition kernels (RWMH acceptance, Gibbs conditional scan, HMC Leapfrog symplectic equations, NUTS U-turn criterion & Dual Averaging).
  3. Diagnostic definitions (Vehtari Rank-Normalized Split-$\hat{R}$, Bulk/Tail-ESS, E-BFMI).

---

## 6. File Structure

Everything resides exclusively inside `D:\projects\课程作业\贝叶斯统计\mcmc_lab\`:

```text
mcmc_lab/
├── DESIGN_SPEC.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── styles/
│   │   ├── tokens.css
│   │   └── global.css
│   ├── engine/
│   │   ├── types.ts
│   │   ├── rng.ts
│   │   ├── mathUtils.ts        # logSumExp, normalPdf, invNormCDF, 1D slice sampler, quadrature
│   │   ├── targets.ts          # All 5 distributions + exact logp/grad/marginals/conditionals
│   │   ├── leapfrog.ts         # Symplectic leapfrog integrator + Hamiltonian energy
│   │   ├── adaptation.ts       # Nesterov Dual Averaging + Windowed Welford Diagonal Mass Matrix
│   │   ├── samplers/
│   │   │   ├── index.ts
│   │   │   ├── rwmh.ts
│   │   │   ├── gibbs.ts
│   │   │   ├── hmc.ts
│   │   │   └── nuts.ts         # Complete BuildTree + U-turn + multinomial sampling
│   │   ├── diagnostics.ts      # Rank Split-Rhat, Bulk/Tail ESS, ACF, E-BFMI
│   │   ├── runner.ts           # Multi-chain orchestration + deterministic seeding
│   │   └── presets.ts          # 5 curated "Aha!" presets + Chinese intuition copy & KaTeX
│   ├── render/
│   │   ├── colormap.ts         # Perceptual light/dark topographic ramps
│   │   ├── contours.ts         # Marching Squares contour extraction + offscreen density renderer
│   │   └── kde.ts              # Fast 1D histogram + Gaussian KDE for marginals & energy plot
│   ├── components/
│   │   ├── Masthead.tsx
│   │   ├── ControlRail.tsx
│   │   ├── JointStage.tsx      # 2D Canvas + Top/Right Marginals + Floating Transport Bar
│   │   ├── DiagnosticsPanel.tsx
│   │   ├── TraceChart.tsx
│   │   ├── AcfChart.tsx
│   │   ├── EnergyChart.tsx
│   │   ├── RegressionDataCard.tsx
│   │   ├── InsightCard.tsx
│   │   ├── FormulaModal.tsx
│   │   └── MathFormula.tsx     # Safe synchronous KaTeX renderer wrapper
│   └── __tests__/
│       ├── targets.test.ts     # Analytic vs central finite-difference gradients (< 1e-6) & marginals
│       ├── leapfrog.test.ts    # Time-reversibility (< 1e-10) & symplectic energy conservation
│       ├── samplers.test.ts    # RWMH/Gibbs/HMC/NUTS statistical recovery & NUTS U-turn/Funnel CP vs NCP
│       └── diagnostics.test.ts # Split-Rhat, Rank-Rhat, Bulk/Tail ESS, ACF, E-BFMI exact benchmarks
```

---

## 7. Mandatory Numerical Verification & Quality Gates

All Vitest tests (`npm run test`) and production static build (`npm run build`) must pass with **0 errors and 0 TypeScript warnings**:

1. **Gradient Verification (`targets.test.ts`)**:
   - Across ALL 5 target distributions (including Neal's Funnel CP & NCP, Bimodal & Trimodal Mixture, Rosenbrock, Correlated Gaussian, and Bayesian Linear Regression), compare `gradLogp(q)` against central finite differences $\frac{\log p(q + h e_i) - \log p(q - h e_i)}{2h}$ ($h = 10^{-6}$) across at least 10 interior points per distribution: **max absolute & relative error `< 1e-6`**.
   - Verify `marginalPdfX` and `marginalPdfY` integrate to `1.0 ± 1e-3` across all targets.
   - Verify Bayesian Linear Regression direct likelihood+prior `logp` matches the closed-form conjugate Gaussian posterior up to an additive constant (`std < 1e-9`).
2. **Symplectic Integrator Verification (`leapfrog.test.ts`)**:
   - **Exact Time-Reversibility**: Run $L = 25$ leapfrog steps forward on Rosenbrock and Correlated Gaussian, negate momentum $p \leftarrow -p$, run $L = 25$ steps back: **$\|q_{\text{back}} - q_0\|_2 < 10^{-10}$ and $\|p_{\text{back}} + p_0\|_2 < 10^{-10}$**.
   - **Energy Conservation**: On standard 2D Gaussian with $\epsilon = 0.05$, $L = 40$, $|\Delta H| < 10^{-3}$; confirm $O(\epsilon^2)$ global error scaling when halving $\epsilon$.
3. **Sampler Correctness & Phenomenon Verification (`samplers.test.ts`)**:
   - Deterministic reproducibility: identical `(seed, config)` produces bit-identical trajectories.
   - **Statistical Moment Recovery**: Each of RWMH, Gibbs, HMC, and NUTS run with fixed seeds on Correlated 2D Gaussian ($\rho = 0.7$) recovers sample mean within `0.12` of `(0, 0)`, marginal variances within `0.18` of `1.0`, and sample correlation within `0.10` of `0.7`.
   - **NUTS U-Turn & Binary Tree Verification**: Unit test `isUTurn` directly on opposing/aligned momentum vectors with non-identity mass matrix; verify NUTS terminates below `maxTreeDepth` on standard Gaussian and adapts step size via Dual Averaging so post-warmup acceptance rate is near target $\delta = 0.80$ ($\pm 0.12$).
   - **Neal's Funnel CP vs NCP Verification**: Confirm CP produces divergent transitions or tail truncation under fixed moderate step size, whereas NCP with identical seed/budget produces **0 divergences** and accurately recovers $\text{sd}(v) \approx 2.5$.
4. **Diagnostics Verification (`diagnostics.test.ts`)**:
   - Independent i.i.d. $\mathcal{N}(0, 1)$ multi-chain draws: Split-$\hat{R} \in [0.99, 1.02]$, Bulk-ESS $\approx N_{\text{total}}$ (within 25%), lag-1 ACF $\approx 0$.
   - Disjoint shifted chains (simulated Mode Trapping: chains at $-3$ and $+3$): Split-$\hat{R} > 2.0$.
   - Strongly autocorrelated AR(1) chains ($\phi = 0.95$): Bulk-ESS dramatically smaller than $N_{\text{total}}$ ($< 0.15 N_{\text{total}}$), lag-1 ACF $\approx 0.95$.
   - E-BFMI: i.i.d. normal energies yield E-BFMI $\approx 2.0$; slow random-walk energies yield E-BFMI $< 0.2$.
5. **Build & Static Verification**:
   - `npx tsc --noEmit` exits `0`.
   - `npm run test` exits `0` with all suites green.
   - `npm run build` exits `0`, producing self-contained static bundle in `mcmc_lab/dist/` with zero broken asset paths and zero external network font/script dependencies.
