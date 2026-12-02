# 信息论与贝叶斯先验沙盒 · Design & Architecture Specification

> **Document Role**: Authoritative visual design system, mathematical specification, pedagogical presets, and verification blueprint for `labs/info-prior/`.  
> **Target Directory**: `D:\Antigravity_projects\interactive-labs\labs\info-prior\`  
> **Execution Rule**: Implement strictly per every visual token, layout proportion, mathematical formula, interaction contract, and test threshold below. All math must be computed honestly in pure TypeScript under `src/engine/`.

---

## 1. Aesthetic Identity & Unified Color Tokens

Position at **Distill.pub / Nature Interactive / Swiss museum exhibit** quality, sharing the exact visual language of `labs/mcmc`, `labs/matrix`, and `labs/dependence`.

### 1.1 Color System (`src/styles/tokens.css`)
Use `:root` (`light` — **宣纸墨青**) and `[data-theme="dark"]` (**暗夜投影**):
- `--bg-page`: `#F7F4EE` / `#11161D`
- `--bg-surface`: `#FCFBF8` / `#181F29`
- `--bg-surface-subtle`: `#EFECE4` / `#212A36`
- `--bg-canvas`: `#FAF8F3` / `#131922`
- `--border-subtle`: `#E4DFD3` / `#2A3544`
- `--border-strong`: `#CFC8B8` / `#3C4B60` (MUST be used for unfilled slider tracks so `0` sliders stay crisp!)
- `--ink-primary`: `#18222F` / `#EDF1F5`
- `--ink-secondary`: `#4C5866` / `#A6B3C2`
- `--ink-muted`: `#7C8691` / `#6E7D8F`
- `--accent-primary`: `#155E75` / `#38BDF8` (Target $P$, Jeffreys prior, Forward KL, Mutual Info overlap)
- `--accent-primary-soft`: `rgba(21, 94, 117, 0.10)` / `rgba(56, 189, 248, 0.14)`
- `--semantic-ok`: `#1F8A5B` / `#34D399` (Invariance satisfied / Posterior convergence)
- `--semantic-warn`: `#C27803` / `#FBBF24` (Reverse KL mode-seeking / Surprise spike)
- `--semantic-danger`: `#D63B2F` / `#FB5A4E` (Flat-prior parameterization contradiction / Biased prior)
- `--semantic-danger-soft`: `rgba(214, 59, 47, 0.10)` / `rgba(251, 90, 78, 0.13)`
- `--accent-amber`: `#C97A16` / `#F59E0B` (Approximation $Q$ / Fisher ruler ticks / Surprise)
- `--accent-indigo`: `#5B4B8A` / `#A78BFA` (Secondary density / $H(Y)$ / Comparison curve)

### 1.2 Typography, Offline Vite Build & Shortcuts
- Local offline-safe font stack (`Noto Serif SC` serif display, `Noto Sans SC` UI sans, `JetBrains Mono / Cascadia Code` mono with `font-variant-numeric: tabular-nums` on ALL KPI numbers, probabilities, entropies, KL nats/bits, and axis ticks).
- Bundle `katex` locally with `font-display: swap` + classic IIFE script build (`base: './'`, matching `labs/dependence/vite.config.ts`). Zero external CDN requests.
- URL query params: `?module=entropy|jeffreys|conjugate&preset=...&theme=light|dark&embed=1&present=1`.
- Keyboard shortcuts: `T` (toggle theme), `P` / `Esc` (presentation mode), `Space` (play/pause sequential updates or animation), `1` / `2` / `3` (switch module when not focused in input/select).

---

## 2. Zero-Scroll Desktop Architecture (`1440×900` & `1280×800`)

Desktop (`>= 1200px`, `height >= 740px`) MUST fit cleanly in `100vh` with **0 outer scroll** and **0 `.rail`/`.diagnostics` overflow** at BOTH `1440×900` and `1280×800`.

- **Masthead (`52px`; `40px` when `?embed=1`)**:
  - Left: `<a className="hub-back" href="../">← 总览</a>` ONLY when `window.location.protocol !== 'file:' && !embed`; geometric entropy-contour SVG emblem; **信息论与贝叶斯先验沙盒** · `Prior & Info Atlas`.
  - Center: 3 module tabs: `01 熵与 KL 非对称` | `02 Jeffreys 不变性` | `03 共轭逐样本更新`.
  - Right: `ƒ 公式原理` (FormulaModal), `录屏 P`, `☾/☀` theme button.
- **Left Rail (`276px`)**: Preset cards, module-specific 2-row sliders (with `--border-strong` unfilled track), unit toggle (`nats` / `bits`), and reset/sample controls.
- **Center Hero Stage (`flex: 1; min-width: 520px`)**: Top Editorial Formula HUD bar (`34px`) + High-DPI Retina `<canvas>` + bottom floating transport dock (with `58px` bottom reserve inside canvas coordinates so ticks never collide with dock).
- **Right Diagnostics Rail (`364px`)**: 2×2 KPI strip, module-native information diagram (Decomposition & Asymmetry Bars / Info Venn Diagram / Invariance Error Gauge / Bayesian Surprise Sparkline), and Distill Math Intuition Card with KaTeX + 1-click CTA button.

---

## 3. Pure TypeScript Math Engine (`src/engine/`, ZERO React/DOM deps)

### 3.1 `src/engine/rng.ts` & `src/engine/quadrature.ts`
- `SeededRng`: Mulberry32 + Box-Muller + `fork()`.
- `lgamma(z)` (Lanczos), `digamma(x)` (recurrence + asymptotic expansion, accurate `< 1e-12`).
- Composite Simpson integration `simpson(fn, a, b, intervals = 800)` (even interval count).
- Exact densities: `normalPdf`, `betaPdf`, `gammaPdf` (shape-rate).
- Numerical functionals (supporting `unit: 'nats' | 'bits'` via scale $1 / \ln 2$):
  - `shannonEntropy(pGrid, dx)`
  - `crossEntropy(pGrid, qGrid, dx)`
  - `klDivergence(pGrid, qGrid, dx)` (with $\epsilon = 10^{-15}$ floor guard)
  - `jsDivergence(pGrid, qGrid, dx)`

### 3.2 Module 01: `src/engine/entropy.ts` (`熵与 KL 非对称 & 互信息`)
Two sub-modes / presets:
1. **`kl_asymmetry` (Default on initial load)**:
   - Bimodal target $P(x) = w\,\mathcal{N}(\mu_1, \sigma_1^2) + (1-w)\,\mathcal{N}(\mu_2, \sigma_2^2)$ (default $w=0.50, \mu_1=-2.6, \mu_2=+2.6, \sigma_1=\sigma_2=0.65$), integrated via composite Simpson (`M = 800` intervals) on quadrature domain $x \in [-10, 10]$ (canvas displays clean visual window $[-6.5, 6.5]$).
   - Variational Gaussian $Q(x) = \mathcal{N}(m, s^2)$ with interactive sliders ($m \in [-4, 4], s \in [0.35, 3.8]$) AND **draggable canvas handles** on the center curve (`m` peak + `s` half-width handle)!
   - Compute exact **Forward KL optimum** (`momentMatching`: $m^* = \mathbb{E}_P[X],\; s^* = \sqrt{\mathrm{Var}_P(X)}$ — stretches across the valley, Zero-Avoiding / Mode-Covering!) and **Reverse KL optimum** ($\arg\min_{m,s} D_{\mathrm{KL}}(Q \| P)$ via multi-start coordinate/Nelder-Mead search seeded from $(\mu_1,\sigma_1)$ and $(\mu_2,\sigma_2)$ — locks sharply onto one mode, Zero-Forcing / Mode-Seeking!).
   - Initial load shows `Q` at Forward KL optimum (Mode-Covering across the empty valley!) alongside a subtle ghost outline of the Reverse KL fit, plus bottom strip showing **Pointwise KL Integrands** ($p(x)\ln\frac{p(x)}{q(x)}$ vs $q(x)\ln\frac{q(x)}{p(x)}$) revealing why $P > 0, Q \approx 0$ explodes Forward KL while $P \approx 0, Q > 0$ explodes Reverse KL!
   - Right panel shows: Stacked bar $H(P, Q) = H(P) + D_{\mathrm{KL}}(P \| Q)$, Side-by-side Asymmetry bars $D_{\mathrm{KL}}(P \| Q)$ vs $D_{\mathrm{KL}}(Q \| P)$, and JSD.
   - 1-Click CTA: `切换为 Reverse KL（锁定单峰）→` / `切换为 Forward KL（覆盖双峰）→`.
2. **`mutual_info` (互信息 $I(X;Y)$ 与非线性通道)**:
   - Two generative regimes toggleable in Rail & CTA:
     - **Bivariate Linear Gaussian**: $\rho \in [-0.96, 0.96]$, exact $I(X;Y) = -\frac{1}{2}\ln(1-\rho^2)$, $h(X) = h(Y) = \frac{1}{2}\ln(2\pi e)$, $h(X|Y) = h(Y|X) = \frac{1}{2}\ln(2\pi e (1-\rho^2))$.
     - **Nonlinear U-Shape (`Y = X^2 + noise`)**: $X \sim \mathcal{N}(0, 1)$, $Y = X^2 + \sigma_\varepsilon \eta$ ($\sigma_\varepsilon \in [0.15, 1.5]$, default `0.35`). Compute exact Pearson $r \approx 0$ AND exact 1D+1D numerical differential entropy $h(Y)$ & $h(Y|X) = \frac{1}{2}\ln(2\pi e \sigma_\varepsilon^2) \implies I(X;Y) = h(Y) - h(Y|X) \gg 0$! (Plus 350 scatter points on canvas + joint density contours / conditional slice!)
   - Right panel renders BOTH a **fixed-geometry schematic 2-circle Information Venn Diagram** labeled with exact signed values of $h(X), h(Y), h(X|Y), h(Y|X)$ and shaded non-negative overlap $I(X;Y) \ge 0$, AND a **signed horizontal bar decomposition** ($h(Y) = h(Y|X) + I(X;Y)$) that gracefully displays negative differential conditional entropy $h(Y|X) < 0$ across zero (with a crisp inline note *"连续微分熵可为负，但互信息 $I(X;Y)\ge 0$ 恒非负"* whenever $h(Y|X) < 0$ or $h(X|Y) < 0$).
   - Default CTA on `mutual_info`: `切换非线性 U 形通道（r ≈ 0 但 I > 0）→` (starts on `linear` with $\rho = 0.85$ and toggles cleanly to `u_shape`).

### 3.3 Module 02: `src/engine/jeffreys.ts` (`无信息先验与重参数化不变性`)
Demonstrates why a naive **Flat Prior** contradicts itself under coordinate transformation $\phi = g(\theta)$, whereas **Jeffreys Prior** $\pi_J(\theta) \propto \sqrt{\mathcal{I}(\theta)}$ obeys exact Jacobian change-of-variables $\pi_{\text{pushed}}(\phi) = \pi_J(g^{-1}(\phi))\,|d\theta/d\phi| \equiv \pi_{J,\text{direct}}(\phi)$!

Three exact families on clean proper bounded domains (so every prior normalizes cleanly to `1.0` with `0` boundary divergence):
1. **`binomial` (伯努利概率 $\theta$)** — Fisher $\mathcal{I}(\theta) = \frac{1}{\theta(1-\theta)}$, $\pi_J(\theta) \propto [\theta(1-\theta)]^{-1/2}$:
   - Transform `logit` (**Log-odds $\eta = \ln\frac{\theta}{1-\theta} \in [-4, 4]$** $\iff \theta \in [\sigma(-4), \sigma(4)]$). Under Jeffreys, $\pi_{\text{pushed}}(\eta) = \pi_{J,\text{direct}}(\eta) \propto \sqrt{\sigma(\eta)(1-\sigma(\eta))}$. Under Flat, $\pi_{\text{pushed}}(\eta) \propto \sigma(\eta)(1-\sigma(\eta))$ vs $\pi_{\text{direct}}(\eta) = 1/8$ → huge bell vs rectangle contradiction!
   - Transform `arcsin` (**Arcsin $\alpha = 2\arcsin\sqrt{\theta} \in [0, \pi]$**): $\pi_J(\theta) = \frac{1}{\pi\sqrt{\theta(1-\theta)}}$ pushes forward to **exact constant $1/\pi$** (integrating in $\alpha$-space $[0, \pi]$ has zero singularity!).
   - Transform `odds` (**Odds $\omega = \frac{\theta}{1-\theta} \in [1/24, 24]$** $\iff \theta \in [0.04, 0.96]$).
2. **`normal_sd` (正态尺度 $\sigma \in [0.25, 4.0]$)** — Fisher $\mathcal{I}(\sigma) = 2/\sigma^2$, $\pi_J(\sigma) \propto 1/\sigma$:
   - Transforms: `variance` ($v = \sigma^2$), `precision` ($\tau = 1/\sigma^2$), `log_sd` ($\xi = \ln\sigma$, where Jeffreys becomes exact flat!).
3. **`poisson` (泊松速率 $\lambda \in [0.2, 12.0]$)** — Fisher $\mathcal{I}(\lambda) = 1/\lambda$, $\pi_J(\lambda) \propto \lambda^{-1/2}$:
   - Transforms: `sqrt` ($u = \sqrt{\lambda}$, where Jeffreys becomes exact flat!) and `log` ($\nu = \ln\lambda$).

- **Stage Visuals**:
  - Left plot: Original $\theta$-space showing $\pi(\theta)$ + subtle dashed Fisher $\sqrt{\mathcal{I}(\theta)}$.
  - Right plot: Transformed $\phi$-space overlaying **Jacobian Pushed $\pi_{\text{pushed}}(\phi)$** (Prussian teal solid) vs **Direct Rule in $\phi$-space $\pi_{\text{direct}}(\phi)$** (vermilion dashed with shaded discrepancy area!).
  - Bottom strip: **Fisher Information Ruler** — ticks spaced at equal Fisher geodesic distance $\int \sqrt{\mathcal{I}(\theta)}\,d\theta$ showing how Jeffreys assigns equal prior mass to equal statistical distinguishability!
- **Presets**:
  1. `flat_trap` (**扁平先验重参数化陷阱 · Default for Module 02**): Binomial + `logit` + `Flat`, vivid mismatch (directed $D_{\mathrm{KL}}(\pi_{\text{pushed}} \| \pi_{\text{direct}}) \approx 0.229\text{ nats}$, symmetric Jeffreys divergence $\approx 0.515\text{ nats}$, red alert badge `不自洽`), CTA: `切换 Jeffreys 先验消除矛盾 →`!
  2. `arcsin_geometry` (**Arcsin 几何展平**): Binomial + `arcsin` + `Jeffreys`, shows Beta(0.5, 0.5) U-curve unfolding into an exact horizontal line $1/\pi$!
  3. `variance_scale` (**正态方差 / 精度 / 对数尺度**): `normal_sd` + `precision` ($\tau = 1/\sigma^2$), starting `Flat` so user sees $\pi(\sigma)=c$ violently distort under $\tau = 1/\sigma^2$.

### 3.4 Module 03: `src/engine/conjugate.ts` (`共轭先验与逐样本动态更新`)
- Three conjugate families:
  1. **Beta-Binomial** (parameters $(\alpha_0, \beta_0)$ + $\theta_{\text{true}}$): exact posterior $\mathrm{Beta}(\alpha_n, \beta_n)$ + closed-form Beta KL & quantile 95% CrI. Reference curve uses exact proper Jeffreys prior $\mathrm{Beta}(0.5, 0.5)$.
  2. **Normal-Normal (known likelihood $\sigma=1.2$)** (prior $\mathcal{N}(\mu_0, \tau_0^2)$ + true $\mu_{\text{true}}$): exact posterior $\mathcal{N}(\mu_n, \tau_n^2)$ + exact Normal KL. Because the flat location Jeffreys prior $\pi(\mu)\propto 1$ is improper at $n=0$, the reference track explicitly uses a proper **weakly informative reference prior $\mathcal{N}(0, 10^2)$** (`弱信息参考先验 N(0, 10²)`, with a concise note explaining why $D_{\mathrm{KL}}(p_t \| p_0)$ requires a proper $n=0$ prior).
  3. **Gamma-Poisson** (prior $\mathrm{Gamma}(\alpha_0, \beta_0)$ + true $\lambda_{\text{true}}$): exact posterior $\mathrm{Gamma}(\alpha_n, \beta_n)$ + exact Gamma KL. Because the exact Jeffreys rate prior $\pi_J(\lambda) \propto \lambda^{-1/2}$ is improper on $(0, \infty)$ at $n=0$, the reference track uses a proper **weakly informative Jeffreys-shape reference prior $\mathrm{Gamma}(0.5, 0.01)$** (`弱信息参考先验 Gamma(0.5, 0.01)`).
- **Dual-Prior Race**: Tracks BOTH **Strong Biased Prior** (amber/vermilion) AND **Proper Jeffreys / Weakly Informative Reference Prior** (Prussian teal) simultaneously on the same observed stream!
- Computes at every step $t$:
  - Exact **Step Bayesian Surprise** $S_t = D_{\mathrm{KL}}(p_t \| p_{t-1})$ (using exact closed-form KL + verified against Simpson quadrature in tests!);
  - **Cumulative KL from Prior** $D_{\mathrm{KL}}(p_t \| p_0)$;
  - **Posterior Entropy** $H(p_t)$ and **95% Equal-Tailed Credible Interval**;
  - Interactive transport controls: `+1 样本` | `+10 样本` | `+80 样本` | `⚡ 注入冲突观测` | `▶/⏸ 自动播放 (Space)` | `↺ 重置`.
- **Presets**:
  1. `prior_vs_data`: Beta-Binomial, $\theta_{\text{true}} = 0.75$, Skeptical Prior $\mathrm{Beta}(12, 28)$ (mean $0.30$) vs Jeffreys $\mathrm{Beta}(0.5, 0.5)$, initial `n = 10` observations pre-run so divergence and updating curve are immediately clear; CTA `+80 样本见证先验褪色 →`.
  2. `surprise_spike`: Normal-Normal ($\mu_0 = 0, \tau_0 = 0.6$, $\mu_{\text{true}} = 0.2$), initial `n = 14` with an injected $3.5\sigma$ surprise spike at step 10 so the lower **Bayesian Surprise $S_t$ Trajectory** shows a dramatic peak!

---

## 4. Mandatory Quality & Verification Gates (`labs/info-prior/`)

1. `npx tsc --noEmit` exits `0`.
2. `npm run test` (Vitest) passes **100%** across 4 suites (`quadrature.test.ts`, `entropy.test.ts`, `jeffreys.test.ts`, `conjugate.test.ts`):
   - Simpson PDF integral `1.0 ± 1e-10`; Gaussian entropy & KL match closed form `< 1e-8`; `digamma` matches recurrence & known values (`psi(1) = -γ`, `psi(2) = 1 - γ`) `< 1e-11`.
   - `kl_asymmetry`: strict asymmetry `|D_KL(P||Q_fwd) - D_KL(Q_fwd||P)| > 0.5`, Forward KL optimum matches analytic mixture moments `< 1e-6`, Reverse KL optimum achieves strictly lower $D_{\mathrm{KL}}(Q\|P)$ than Forward KL (`D_rev < D_fwd - 0.5` and `|m_rev| > 2.4, s_rev < 0.85`).
   - `mutual_info`: Gaussian MI matches $-\frac{1}{2}\ln(1-\rho^2)$ `< 1e-4`; chain rule `|I(X;Y) - (h(Y) - h(Y|X))| < 1e-9`; U-shape `Y = X^2 + noise` has `|r| < 0.15` while `I(X;Y) > 0.4` bits.
   - `jeffreys`: Across ALL 3 families & ALL transforms, Jeffreys prior satisfies `klDiscrepancy < 1e-7` & `maxAbsDiff < 1e-7`; Arcsin Beta$(0.5, 0.5)$ equals `1/π` (`< 1e-10`); Flat prior on Binomial $\theta$ vs Logit $\eta \in [-4, 4]$ yields directed `klDiscrepancy > 0.20` (and symmetric Jeffreys divergence `> 0.50`).
   - `conjugate`: Closed-form KL matches Simpson quadrature `< 1e-6` across Beta, Normal, and Gamma; monotonic Bernstein-von Mises convergence (`diff(n=800) < diff(n=200) < diff(n=20)`, `diff(n=200) < 0.10`, and `diff(n=800) < 0.03`); an extreme conflict observation yields strictly larger Bayesian Surprise $S_t$ than a typical inlier.
3. `npm run build` exits `0` producing self-contained `dist/index.html`.
4. `npm run test:ui` (`scripts/verify-ui.mjs`) passes offline via local Chrome/Edge with 0 errors, 0 external HTTP, 0 overflow at `1440×900` & `1280×800`, 52px/40px masthead, 1-click CTAs verified, and 6 screenshots in `labs/info-prior/.qa/`:
   - `entropy-kl-1440.png`
   - `entropy-mi-1440.png`
   - `jeffreys-flat-trap-1440.png`
   - `jeffreys-dark-1440.png`
   - `conjugate-update-1440.png`
   - `entropy-kl-1280.png`
