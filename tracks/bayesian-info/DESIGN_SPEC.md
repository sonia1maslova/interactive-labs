# 专题 II · 概率论、信息论与贝叶斯推断 — Design & Architecture Specification

> **Document Role**: Authoritative pedagogical architecture, reading layout, pure-TS math specification, and verification gate for `tracks/bayesian-info/`.  
> **Target Directory**: `D:\Antigravity_projects\interactive-labs\tracks\bayesian-info\`  
> **Governed By**: `D:\Antigravity_projects\interactive-labs\EDITORIAL_PRINCIPLES.md`  
> **Reference Implementation (Read-Only)**: `D:\Antigravity_projects\interactive-labs\tracks\linear-algebra\`

---

## 1. Track Identity, Routing & Editorial Shell

- **Track Title**: `概率论、信息论与贝叶斯推断` · `Track II · Probability, Information & Bayesian Inference`
- **Aesthetic Mode**: **Multi-Page Interactive Editorial Book** matching `tracks/linear-algebra/` verbatim in typography, paper/ink & slate color tokens (`interactive-labs-theme`), 56 px sticky top bar, 248 px collapsible sidebar (mobile drawer below `1024px`), `max-width: 820px` calm reading column, 4-beat chapter choreography, bundled offline KaTeX (`font-display: swap`), and classic single-file IIFE Vite build (`base: './'`).
- **Hash Routing (`#/...`)**:
  - `#/` (`00`) — **专题导读与 7 章路线图**
  - `#/01-maxent` (`01`) — **第 01 章：最大熵原理（在已知约束下，最诚实的分布是什么？）**
  - `#/02-bayes-conjugate` (`02`) — **第 02 章：先验、似然与共轭更新（数据怎样一步步重塑信念？）**
  - `#/03-mcmc` (`03`) — **第 03 章：MCMC 与哈密顿采样（当解析积分失效，如何用脚步丈量高维地形？）**
  - `#/04-vi` (`04`) — **第 04 章：变分推断与 KL 方向（用速度换形状，为什么它会低估不确定性？）**
  - `#/05-hierarchical` (`05`) — **第 05 章：层级模型与部分池化（为什么小样本脑区要向群体“借力”？）**
  - `#/06-bayes-factor` (`06`) — **第 06 章：贝叶斯因子与奥卡姆剃刀（为什么复杂模型会自动“交税”？）**
  - `#/07-loo-cv` (`07`) — **第 07 章：LOO-CV 与 PSIS 诊断（用样本外预测力评判模型）**

### 1.1 Shell Links & Navigation
- Top bar left: `<a className="hub-back" href="../../">← 返回总览</a>` (rendered ONLY when `window.location.protocol !== 'file:'` and `new URLSearchParams(window.location.search).get('embed') !== '1'`), drawer/sidebar toggle, `<span className="book-mark"/> 专题 II · 概率与贝叶斯`.
- Top bar right: Progress (`总览` or `第 0X / 07 章`), Theme toggle (`☾ / ☀`, `T` key, persisted in `localStorage` `'interactive-labs-theme'`).
- Sidebar bottom companion links (rendered ONLY when `window.location.protocol !== 'file:'`):
  - `<a className="companion-link" href="../../info-prior/">信息论与先验沙盒 ↗</a>`
  - `<a className="companion-link" href="../../mcmc/">贝叶斯 MCMC 实验室 ↗</a>`
- Keyboard navigation: `T` toggles theme; `←` / `→` move prev/next chapter (disabled inside inputs/selects and when mobile drawer open).

---

## 2. Detailed 8-Page Blueprint & Pure-TS Solvers (`src/engine/`, ZERO React/DOM deps)

Every chapter obeys the **4-Beat Narrative Choreography**:
1. **直觉引子**: Single core question grounded in cognitive neuroscience & everyday uncertainty.
2. **动态互动舞台**: Retina 2D Canvas (high-DPI, smooth 60fps animation) + live `tabular-nums` telemetry + **1–3 focused controls** + **3 guided micro-steps (`data-step="1".."3"`)**.
3. **数学如何写下这个直觉**: 1 clean KaTeX display formula + color-coded symbol legend matching Canvas strokes.
4. **带走一句话 & 承上启下**: Archival takeaway card + Next/Prev chapter bridge.

### 2.1 Page `00` (`#/`) — 专题导读与 7 章路线图
- Cover `<Canvas>` (`label="从最大熵先验、共轭更新到层级收缩与模型比较的三幕演化"`): clean archival slate plate illustrating 3 linked panels: Maximum Entropy uniform/Gaussian spread → MCMC trajectory contours → Hierarchical shrinkage toward group mean.
- Displays 7-step progression roadmap cards showing prerequisites & core questions of Chapters `01`–`07` plus CTA `从第 01 章开始 →`.

### 2.2 Page `01` (`#/01-maxent`) — 最大熵原理：在已知约束下，最诚实的分布是什么？
- **Intuition**: Assigning probabilities means refusing to smuggle in hidden assumptions. Given *only* the constraints we truly know (finite bounds, mean, or mean + variance), which distribution preserves maximum ignorance?
- **Pure-TS Solver (`src/engine/maxent.ts`)**:
  - Discretized support `xGrid` of $M = 121$ equally spaced points on `[0, 10]` (so `max(H)` and moments are exact on the discrete grid).
  - Real damped Newton-Raphson solver on Lagrange multipliers $\lambda$ minimizing log-partition $\ln Z(\lambda) - \lambda^\top c_{\text{target}}$ with log-sum-exp stabilization across 3 regimes:
    1. `range`: constraint $[1]$, yields exact Uniform $p^*(x) = 1/M$.
    2. `mean`: constraints $[1, x]$ with $\mathbb{E}[X] = \mu \in [2.0, 8.0]$, yields exact discrete Exponential $p^*(x) \propto e^{-\lambda_1 x}$ (convergence tolerance `< 1e-11` on moment residual $|\sum p_i x_i - \mu|$).
    3. `mean_var`: constraints $[1, x, (x-\mu)^2]$ with $\mathbb{E}[X]=\mu, \mathrm{Var}(X)=\sigma^2$, yields exact truncated Gaussian max-entropy solution (`< 1e-11`).
  - Constraint-preserving perturbation family $p_\alpha$: constructs a strictly feasible bimodal/peaked alternative $q_{\text{feas}}$ matching the exact same moments via nullspace projection / reweighting, then mixes $p_\alpha = (1-\alpha)p^* + \alpha q_{\text{feas}}$, verifying numerically that $H(p_\alpha) < H(p^*)$ for all $\alpha > 0$ and the exact identity:
    $$H(p^*) - H(p_\alpha) = D_{\mathrm{KL}}(p_\alpha \| p^*) \ge 0$$
- **Interactive Stage**:
  - Top/left PMF distribution plot comparing optimal MaxEnt $p^*(x)$ (amber/ink solid curve) vs perturbed distribution $p_\alpha(x)$ (cyan dashed bars/curve) with identical mean/variance markers; right/bottom Shannon entropy meter showing $H(p^*)$ vs $H(p_\alpha)$ and exact gap $D_{\mathrm{KL}}(p_\alpha \| p^*)$.
  - Controls (3): Constraint tabs (`仅知范围` / `固定均值 μ` / `均值与方差`), Slider `额外偏见扰动 α ∈ [0, 1]`, Slider `约束均值 μ ∈ [2.2, 6.8]`.
  - Guided micro-steps (`data-step="1".."3"`): `① 仅知范围：均匀分布最诚实` · `② 固定均值：指数分布胜出` · `③ 施加额外偏见：熵降 = KL 距离`.
- **KaTeX**: $H(p) = -\sum_i {\color{#118A62}p_i}\ln {\color{#118A62}p_i}, \qquad H({\color{#C97A16}p^*}) - H({\color{#155E75}p}) = D_{\mathrm{KL}}({\color{#155E75}p}\,\|\,{\color{#C97A16}p^*})$

### 2.3 Page `02` (`#/02-bayes-conjugate`) — 先验、似然与共轭更新：数据怎样一步步重塑信念？
- **Intuition**: Prior beliefs and incoming observations are just two weights on a scale; when prior and likelihood belong to conjugate families, updating literally adds weighted pseudo-counts!
- **Pure-TS Solver (`src/engine/bayes.ts`)**:
  - Accurate Lanczos `logGamma(z)` and continued-fraction regularized incomplete beta `betainc(a, b, x)` (`< 1e-12`), plus `betaPdf` and exact bisection quantiles `betaQuantile(a, b, q)` for exact equal-tailed 95% credible intervals $[q_{0.025}, q_{0.975}]$.
  - Deterministic Bernoulli sequence of $N_{\max} = 80$ cognitive task responses (`hits` generated with underlying rate $\theta_{\text{true}} = 0.68$, exact cumulative successes $k(n)$).
  - Computes prior $\text{Beta}(\alpha_0, \beta_0)$, normalized binomial likelihood curve $\mathcal{L}(\theta \mid k, n)$, exact posterior $\text{Beta}(\alpha_0+k, \beta_0+n-k)$, prior/data precision weights $\frac{\alpha_0+\beta_0}{\alpha_0+\beta_0+n}$ and $\frac{n}{\alpha_0+\beta_0+n}$, posterior mean, and 95% CrI.
- **Interactive Stage**:
  - Smooth 60fps density evolution showing prior curve (dashed muted ink), normalized likelihood (amber thin line), posterior density (thick cyan curve + shaded 95% CrI band), plus horizontal sample sequence ribbon (`1`/`0` ticks up to $n$).
  - Controls (3): Prior preset (`无信息 Beta(1,1)` / `乐观先验 Beta(8,2)` / `怀疑先验 Beta(2,8)`), Slider `已观测样本量 n ∈ [0, 80]`, Button `▶ 逐次观测 (60fps)`.
  - Guided micro-steps: `① n = 0：完全听先验的话` · `② n = 8：小样本下先验拉锯` · `③ n = 75：观察 75 次后，数据权重增大，不同先验的后验均值明显趋近`.
- **KaTeX**: ${\color{#155E75}p(\theta\mid k,n)} = \mathrm{Beta}(\theta;\,\alpha_0+k,\,\beta_0+n-k) \propto {\color{#7C8691}\mathrm{Beta}(\theta;\,\alpha_0,\beta_0)}\,{\color{#C97A16}\theta^k(1-\theta)^{n-k}}$

### 2.4 Page `03` (`#/03-mcmc`) — MCMC 采样：当解析积分失效，如何用脚步丈量高维地形？
- **Intuition**: Most real posteriors don't have neat Beta formulas. MCMC walks across the probability landscape instead — blindly staggering like a drunk walker (Metropolis) gets trapped in narrow ridges, while borrowing momentum slides smoothly along curved canyons (HMC)!
- **Pure-TS Solver (`src/engine/mcmc.ts`)**:
  - Two analytical 2D log-posteriors + exact analytical gradients `gradLogP(x, y)`:
    1. `canyon`: bivariate Gaussian $\rho = 0.92$, $\sigma_1 = \sigma_2 = 1$.
    2. `banana`: $x \sim \mathcal{N}(0, 1.15^2)$, $y \mid x \sim \mathcal{N}(0.55(x^2 - 1), 0.34^2)$.
  - Genuine deterministic PRNG (Mulberry32) implementations of:
    - Random-Walk Metropolis-Hastings (`runRWMH`) with isotropic Gaussian proposals $\mathcal{N}(0, \sigma^2 I_2)$.
    - Hamiltonian Monte Carlo (`runHMC`) with $L = 12$ leapfrog steps, step size $\varepsilon$, and exact Metropolis energy acceptance $\min(1, e^{-(H' - H)})$.
  - Exact initial positive sequence / truncated lag autocorrelation **ESS** calculator and acceptance rate tracker.
- **Interactive Stage**:
  - Log-posterior contour terrain + 60fps animated walker path (`RWMH` vs `HMC`, with side-by-side split view or single view) showing accepted jumps vs rejected proposals (`×`), marginal density histogram strip on edge, and live `ESS / 步数` + `接受率` telemetry.
  - Controls (3): Sampler mode (`Metropolis 漫步` / `HMC 哈密顿` / `并排对比`), Target (`相关峡谷` / `香蕉弯道`), Slider `步长缩放 ∈ [0.15, 1.8]`. (Animated play/pause button integrated cleanly as playback toggle alongside guided micro-steps).
  - Guided micro-steps: `① Metropolis 陷入相关峡谷原地踏步` · `② HMC 沿动量滑行横穿香蕉弯道` · `③ 步长过大导致接受率骤降`.
- **KaTeX**: $H(q, p) = {\color{#155E75}U(q)} + \tfrac{1}{2}{\color{#C97A16}p^\top M^{-1} p}, \qquad \dot{q} = p,\;\; \dot{p} = -\nabla_q U(q)$

### 2.5 Page `04` (`#/04-vi`) — 变分推断（VI）：用速度换形状，为什么它会低估不确定性？
- **Intuition**: When MCMC is too slow for massive brain datasets, Variational Inference replaces sampling with *optimization* — fitting a simpler factorized curve $q(z)$ to minimize $\mathrm{KL}(q \| p)$. That asymmetry has a price!
- **Pure-TS Solver (`src/engine/vi.ts`)**:
  - **Mode 1 (`相关高斯椭圆`)**: Correlated 2D target $p(z_1, z_2) = \mathcal{N}(0, \Sigma(\rho))$ ($\sigma_1 = \sigma_2 = 1$). Exact Mean-Field VI $q(z) = q_1(z_1) q_2(z_2)$ yields analytical optimum marginal SD $s_i^* = \sqrt{1 - \rho^2} < 1$, exact $\mathrm{KL}(q^* \| p) = -\frac{1}{2}\ln(1 - \rho^2)$, plus iterative coordinate-ascent ELBO convergence sequence.
  - **Mode 2 (`双峰后验`)**: Target $p(x) = 0.5\mathcal{N}(-2.2, 0.65^2) + 0.5\mathcal{N}(+2.2, 0.65^2)$. Using exact 21-point Gauss-Hermite quadrature gradient optimization for Gaussian $q = \mathcal{N}(\mu, s^2)$:
    - **Reverse KL $\mathrm{KL}(q \| p)$ (VI)**: locks tightly onto a single mode (**mode-seeking**, underestimates global spread!).
    - **Forward KL $\mathrm{KL}(p \| q)$ (EP / moment matching)**: exact mean $\mu = 0$ and total variance $\sigma^2 = 2.2^2 + 0.65^2 \approx 5.26$ (**mass-covering**, bridges across the low-density valley!).
- **Interactive Stage**:
  - Mode 1: Overlaid target $1\sigma/2\sigma$ tilted ellipse $p$ vs axis-aligned VI ellipse $q^*$ visibly shrinking inside $p$ as $\rho$ increases, plus live ELBO rise curve. Mode 2: 1D/ridge bimodal density $p(x)$ vs fitted $q(x)$ comparing mode-seeking vs mass-covering.
  - Controls (3): Target toggle (`相关椭圆 · 低估方差` / `双峰后验 · KL 方向`), Slider `相关性 ρ ∈ [0, 0.92]` (or step progress), Divergence toggle (`反向 KL · 锁单峰` / `正向 KL · 全覆盖`).
  - Guided micro-steps: `① 高相关下的均值场收缩 (√(1−ρ²))` · `② 双峰反向 KL 只抓住右峰` · `③ 正向 KL 自动做矩匹配`.
- **KaTeX**: $\mathrm{ELBO}(q) = \mathbb{E}_q[\ln p(x, z)] - \mathbb{E}_q[\ln q(z)] = \ln p(x) - {\color{#D63B2F}\mathrm{KL}\big({\color{#155E75}q(z)}\,\|\,{\color{#C97A16}p(z\mid x)}\big)}$

### 2.6 Page `05` (`#/05-hierarchical`) — 层级模型与部分池化：为什么小样本脑区要向群体“借力”？
- **Intuition**: Suppose you record only $n=4$ noisy trials from Subject 1, while Subject 8 has $n=80$ trials. Treating everyone identically (Complete Pooling) erases real individual differences; fitting everyone separately (No Pooling) lets small-sample noise explode. Hierarchical Bayes shares statistical strength proportionally!
- **Pure-TS Solver (`src/engine/hierarchical.ts`)**:
  - Deterministic $J = 8$ subjects dataset with known true latent effects $\theta_{\text{true}}$ (`mean 4.0`, `true heterogeneity tau ≈ 2.6`), widely varying trial counts $n_j = [4, 6, 8, 12, 20, 35, 50, 80]$, measurement SEs $\sigma_j = \sigma_{\text{obs}} / \sqrt{n_j}$, and observed estimates $y_j$.
  - Exact closed-form normal-normal hierarchical formulas for any group heterogeneity parameter $\tau \in [0.05, 25]$:
    - $\hat{\mu}(\tau) = \frac{\sum_j y_j / (\tau^2 + \sigma_j^2)}{\sum_j 1 / (\tau^2 + \sigma_j^2)}$
    - Shrinkage factor $w_j(\tau) = \frac{\tau^2}{\tau^2 + \sigma_j^2}$ (close to `0` when $\sigma_j \gg \tau$, close to `1` when $\sigma_j \ll \tau$)
    - Exact posterior mean $\hat{\theta}_j(\tau) = w_j y_j + (1 - w_j)\hat{\mu}(\tau)$ and posterior SD $\sqrt{w_j \sigma_j^2}$.
  - Exact empirical/marginal Bayes likelihood curve identifying optimal $\hat{\tau}_{\text{MLE}}$, plus exact **Total MSE vs $\theta_{\text{true}}$** proving Partial Pooling beats both Complete Pooling ($\tau \to 0$) and No Pooling ($\tau \to \infty$)!
- **Interactive Stage**:
  - Left 68%: Shrinkage Caterpillar Chart sorted by sample size $n_j$, showing No-Pooling estimates $y_j \pm 1\sigma_j$, Partial-Pooling $\hat{\theta}_j(\tau) \pm 1\text{SD}$, animated shrinkage arrows pulling noisy small-$n$ points much farther toward $\hat{\mu}$ than large-$n$ points, and optional $\theta_{\text{true}}$ markers!
  - Right 32%: Smooth MSE vs $\tau$ curve with live ball showing the U-shaped James-Stein / Stein-shrinkage sweet spot.
  - Controls (3): Slider `群体异质性 τ ∈ [0.05, 25]`, Regime buttons (`完全池化 τ≈0` / `层级部分池化` / `完全不池化 τ≫σ`), Toggle `显示真实潜值 θ_true`.
  - Guided micro-steps: `① 不池化：n=4 被试被噪声甩飞` · `② 完全池化：真实差异被抹平` · `③ 部分池化：按精度借力、MSE 最低`.
- **KaTeX**: $\hat{\theta}_j = {\color{#155E75}w_j} y_j + (1 - {\color{#155E75}w_j})\hat{\mu}, \qquad {\color{#155E75}w_j} = \frac{\tau^2}{\tau^2 + {\color{#D63B2F}\sigma_j^2}}$

### 2.7 Page `06` (`#/06-bayes-factor`) — 贝叶斯因子与奥卡姆剃刀：为什么复杂模型会自动“交税”？
- **Intuition**: Maximum likelihood always rewards more parameters on training data. Marginal likelihood $p(y \mid M)$ averages over ALL parameter values weighted by the prior — so a flexible model spreads its prior probability thinly and pays an automatic Occam tax unless data truly falls inside the extra dimensions!
- **Pure-TS Solver (`src/engine/modelcomp.ts`)**:
  - **View A (`奥卡姆剃刀 · 边际似然`)**: Exact Cholesky Gaussian log marginal likelihood $\log p(y \mid M_k) = \log \mathcal{N}(y \mid 0, \sigma^2 I + s_0^2 X_k X_k^\top)$ on deterministic $n = 24$ data with controllable true quadratic strength $c_2 \in [0, 0.9]$ comparing nested models: $M_1$ (degree 1), $M_2$ (degree 2), $M_3$ (degree 5). Shows `log L_max` (monotonically increasing $M_1 < M_2 < M_3$) vs `log p(y | M_k)` (peaking sharply at $M_2$ on quadratic data, proving Occam preference!).
  - **View B (`Savage-Dickey · BF₁₀`)**: Conjugate normal-location hypothesis test $H_0: \theta = 0$ vs $H_1: \theta \sim \mathcal{N}(0, s_0^2)$ with closed-form prior density $p(\theta=0\mid H_1)$ and posterior density $p(\theta=0\mid D, H_1)$, exact $\mathrm{BF}_{10} = \frac{p(\theta=0 \mid H_1)}{p(\theta=0 \mid D, H_1)}$ visibly rising or even flipping in favor of $H_0$ (Lindley's paradox!) when prior width $s_0$ grows overly vague!
- **Interactive Stage**:
  - View A: Bar comparison of Log Maximum Likelihood vs Log Marginal Likelihood (showing Occam penalty = gap between peak fit & evidence) + small fitted curves inset. View B: Overlapping prior vs posterior density curves highlighting the two vertical pins at $\theta = 0$ whose ratio gives $\mathrm{BF}_{10}$.
  - Controls (3): View toggle (`奥卡姆剃刀 M₁–M₃` / `Savage-Dickey · BF₁₀`), Slider `先验宽度 s₀ ∈ [0.3, 12]`, Slider `真实效应 / 非线性强度`.
  - Guided micro-steps: `① 二次数据：M₃ 拟合更好却输掉边际似然` · `② 无限放宽先验触发 Lindley 悖论` · `③ 从 Savage-Dickey 高度比直接读出 BF₁₀`.
- **KaTeX**: $\mathrm{BF}_{10} = \frac{{\color{#155E75}p(D\mid H_1)}}{{\color{#C97A16}p(D\mid H_0)}} = \frac{{\color{#7C8691}p(\theta=0\mid H_1)}}{{\color{#155E75}p(\theta=0\mid D, H_1)}}$

### 2.8 Page `07` (`#/07-loo-cv`) — LOO-CV 与 PSIS-LOO：用样本外预测力评判模型
- **Intuition**: Marginal likelihood depends heavily on the prior over parameters far from the data; cross-validation asks a more practical question: *how well does the posterior built from everyone else predict the left-out point?* And when a single brain outlier carries massive leverage, PSIS-LOO's Pareto $\hat{k}$ flashes an early warning!
- **Pure-TS Solver (`src/engine/modelcomp.ts`)**:
  - Deterministic $n = 28$ dataset following a smooth quadratic pattern with 1 tagged probe point $i^*$ (`x = 0.88`) whose vertical residual offset $\Delta y \in [0, 3.2]$ is controllable.
  - Exact Bayesian polynomial regression (degree $d \in \{1, 2, 3, 5, 7\}$, ridge prior precision $\tau_0 = 0.08$, fixed noise variance $\sigma^2$):
    - Computes exact `lppd_train`, exact closed-form `ELPD_LOO` via Woodbury rank-1 downdate matching explicit refits to `< 1e-10`.
    - Also draws deterministic $S = 800$ exact posterior parameter vectors via Cholesky of posterior covariance, computes importance ratios $r_i^{(s)} \propto 1/p(y_i \mid w^{(s)})$ for each observation, computes `IS-LOO`, and estimates the generalized Pareto tail shape **$\hat{k}_i$** on the upper 20% tail of importance weights via maximum likelihood / Zhang-Stephens empirical Bayes tail estimator! When $\Delta y$ increases on the high-leverage point (especially with flexible $d \ge 5$), $\hat{k}_{i^*}$ reliably exceeds `0.70`, triggering a crisp diagnostic warning while well-behaved points stay `< 0.50`!
- **Interactive Stage**:
  - Left 60%: Data scatter + full posterior predictive curve vs left-out predictive curve around probe point $i^*$ (with glowing amber/red ring when $\hat{k}_{i^*} > 0.7$).
  - Right 40%: Top — Per-observation Pareto $\hat{k}_i$ stem plot with horizontal `0.5` & `0.7` danger lines; Bottom — Train `lppd` vs Exact `ELPD_LOO` across polynomial orders `d = 1..7`.
  - Controls (3): Slider `多项式阶数 d ∈ [1, 7]`, Slider `探测点离群偏移 Δy ∈ [0, 3.2]`, Toggle `对比训练 lppd 与样本外 ELPD_LOO`.
  - Guided micro-steps: `① 高阶 d=7：训练拟合完美但样本外崩盘` · `② 拉偏高杠杆点：Pareto k̂ 突破 0.7 警报线` · `③ 回到最佳阶数 d=2：k̂ 全部安全`.
- **KaTeX**: $\widehat{\mathrm{elpd}}_{\mathrm{loo}} = \sum_{i=1}^n \ln \int {\color{#155E75}p(y_i\mid \theta)}\,{\color{#C97A16}p(\theta\mid y_{-i})}\,\mathrm{d}\theta, \qquad {\color{#D63B2F}\hat{k}_i > 0.7 \Rightarrow \text{高杠杆预警}}$

---

## 3. Mandatory Verification & Screenshot Gates (`tracks/bayesian-info/`)

1. `npx tsc --noEmit` exits `0`.
2. `npm run test` (Vitest) passes **100%** across 4 suites:
   - `maxent.test.ts`: Newton dual moment residuals `< 1e-9` across Uniform/Exponential/Gaussian; constraint-preserving perturbation strictly lowers Shannon entropy and satisfies $|(H(p^*) - H(p)) - D_{\text{KL}}(p \| p^*)| < 10^{-11}$.
   - `bayes-mcmc.test.ts`: Beta-Binomial posterior mean & 95% credible interval coverage accuracy (`betainc` at interval bounds `0.025` & `0.975` within `1e-9`); HMC analytical `gradLogP` matches central finite differences `< 1e-7`; on correlated canyon ($\rho = 0.92$), HMC ESS strictly exceeds tuned RWMH ESS by `> 3×`.
   - `vi-hierarchical.test.ts`: MFVI variance shrinkage matches $\sqrt{1-\rho^2}$ within `1e-12` and KL matches $-\frac{1}{2}\ln(1-\rho^2)$ (`< 1e-12`); on bimodal target, reverse-KL $|\mu|$ stays near mode `> 1.5` with small variance while forward-KL $\mu \approx 0$ covers total variance; Partial Pooling Total MSE strictly smaller than both No Pooling and Complete Pooling.
   - `modelcomp.test.ts`: Exact Cholesky marginal likelihood assigns strictly highest evidence to $M_2$ over $M_1$ & $M_3$ on clean quadratic data even though $M_3$ has higher max likelihood; Savage-Dickey $\mathrm{BF}_{10}$ matches direct marginal likelihood ratio `< 1e-10`; Woodbury closed-form exact LOO equals explicit $n$-fold linear-model refit `< 1e-10`; Pareto $\hat{k}_{i^*} < 0.5$ at $\Delta y = 0$ and $\hat{k}_{i^*} > 0.7$ when outlier $\Delta y = 3.0$ at $d = 5$.
3. `npm run build` exits `0` (`dist/index.html`, single offline IIFE bundle).
4. `npm run test:ui` (`scripts/verify-ui.mjs`) passes **16/16** offline checks (`1440×900` & `390×844`), HTTP/embed link checks (`a.hub-back[href="../../"]`, `a.companion-link[href="../../info-prior/"]`, `a.companion-link[href="../../mcmc/"]`), dark mode toggle & persistence, zero console/page/network errors, zero overflow, smooth 60fps animation verification (`>= 45 fps` reported clearly), and captures 6 screenshots in `.qa/`:
   - `00-overview-light.png`
   - `02-bayes-conjugate-light.png`
   - `03-mcmc-dark.png`
   - `04-vi-light.png`
   - `05-hierarchical-light.png`
   - `07-loo-cv-light.png`
