# 专题 III · 统计推断、实验设计与因果图 — Design & Architecture Specification

> **Document Role**: Authoritative pedagogical architecture, reading layout, pure-TS statistical & causal specification, and verification gate for `tracks/statistical-inference/`.  
> **Target Directory**: `D:\Antigravity_projects\interactive-labs\tracks\statistical-inference\`  
> **Governed By**: `D:\Antigravity_projects\interactive-labs\EDITORIAL_PRINCIPLES.md`  
> **Reference Implementation (Read-Only)**: `D:\Antigravity_projects\interactive-labs\tracks\linear-algebra\`

---

## 1. Track Identity, Routing & Editorial Shell

- **Track Title**: `统计推断、实验设计与因果图` · `Track III · Statistical Inference, Design & Causal DAGs`
- **Aesthetic Mode**: **Multi-Page Interactive Editorial Book** identical in visual grammar, typography, archival tokens (`interactive-labs-theme`), 56 px sticky top bar, 248 px collapsible sidebar (mobile drawer below `1024px`), `max-width: 820px` calm reading column, 4-beat chapter choreography, local bundled KaTeX (`font-display: swap`), and classic single-file IIFE Vite build (`base: './'`).
- **Hash Routing (`#/...`)**:
  - `#/` (`00`) — **专题导读与 7 章路线图**
  - `#/01-glm` (`01`) — **第 01 章：GLM 的几何本质（t 检验、方差分析与回归是一张设计矩阵）**
  - `#/02-power-curse` (`02`) — **第 02 章：统计功效与赢家诅咒（为什么低功效的“显著结果”必然高估效应？）**
  - `#/03-multiple-testing` (`03`) — **第 03 章：多重比较谱系（Bonferroni、FDR、Cluster 与 TFCE）**
  - `#/04-lmm` (`04`) — **第 04 章：嵌套数据与混合效应模型（别把重复测量当成独立样本）**
  - `#/05-permutation-spatial` (`05`) — **第 05 章：置换检验与空间零模型（为什么不能随意打乱脑图坐标？）**
  - `#/06-causal-dag` (`06`) — **第 06 章：因果图 DAG 入门（混淆、中介与对撞的三条基本路径）**
  - `#/07-simpson-backdoor` (`07`) — **第 07 章：辛普森悖论与后门准则（同一张散点图，两种完全相反的因果答案）**

### 1.1 Shell Links & Navigation
- Top bar left: `<a className="hub-back" href="../../">← 返回总览</a>` (rendered ONLY when `window.location.protocol !== 'file:'` and `embed !== '1'`), drawer/sidebar toggle, `<span className="book-mark"/> 专题 III · 统计与因果`.
- Sidebar bottom companion link (rendered ONLY when `window.location.protocol !== 'file:'`):
  - `<a className="companion-link" href="../../dependence/">非独立性与伪重复实验室 ↗</a>`

---

## 2. Detailed 8-Page Blueprint & Pure-TS Solvers (`src/engine/`, ZERO React/DOM deps)

### 2.1 Page `00` (`#/`) — 专题导读与 7 章路线图
- Cover `<Canvas>` (`label="从一般线性模型设计矩阵、统计功效检验力分布到三节点因果有向无环图"`): 3-panel slate diagram — design matrix column block + orthogonal projection → null vs alternative power tail shading → Fork/Collider DAG motif.
- 7-step progression roadmap cards with prerequisites, core questions, and `从第 01 章开始 →` CTA.

### 2.2 Page `01` (`#/01-glm`) — GLM 的几何本质：t 检验、方差分析与回归是一张设计矩阵
- **Intuition**: Students learn $t$-tests, ANOVA, linear regression, and ANCOVA as separate recipes — yet all four solve the exact same equation $y = X\beta + \varepsilon$ by changing only the columns inside $X$!
- **Pure-TS Solver (`src/engine/glm.ts`)**:
  - Builds 4 real cognitive designs ($n = 36$) with controllable effect parameter `effect ∈ [0, 1.5]` and residual noise `sigma ∈ [0.25, 1.2]`:
    1. `ttest`: intercept + binary indicator $X \in \mathbb{R}^{36\times 2}$ (reports $t$, $F = t^2$, exact $p$).
    2. `anova`: intercept + two group dummies $X \in \mathbb{R}^{36\times 3}$ across 3 groups.
    3. `regression`: intercept + continuous stimulus intensity $x$.
    4. `ancova`: intercept + group + baseline covariate.
  - Exact normal equations via Cholesky / Gauss-Jordan solve $\hat{\beta} = (X^\top X)^{-1} X^\top y$, exact ANOVA Pythagorean identity $SS_{\text{total}} = SS_{\text{model}} + SS_{\text{resid}}$ (`R²`), exact $F$-ratio, and exact $p$-value via regularized incomplete Beta `betainc(df2/2, df1/2, df2/(df2 + df1*F))`.
- **Interactive Stage**:
  - Left 30%: Live color-coded Design Matrix $X$ block heatmap (`36 × p`). Right 70%: Observations $y_i$, fitted values $\hat{y}_i$, residual drop lines $e_i$, and horizontal Pythagorean variance bar ($SS_{\text{model}} + SS_{\text{resid}} = SS_{\text{total}}$).
  - Controls (3): Design tabs (`两样本 t 检验` / `三组 ANOVA` / `线性回归` / `ANCOVA`), Slider `效应强度`, Slider `噪声 σ`.
  - Guided micro-steps: `① 两样本 t 检验即两点回归 (t² = F)` · `② 三组 ANOVA 用两个指示列张成平面` · `③ 加入协变量压缩残差平方和`.
- **KaTeX**: ${\color{#155E75}y} = {\color{#C97A16}X}\beta + {\color{#D63B2F}\varepsilon}, \qquad \|y-\bar{y}\|_2^2 = {\color{#118A62}SS_{\mathrm{model}}} + {\color{#D63B2F}SS_{\mathrm{resid}}}$

### 2.3 Page `02` (`#/02-power-curse`) — 统计功效与赢家诅咒：为什么低功效的“显著结果”必然高估效应？
- **Intuition**: When sample size is tiny, true signal alone rarely passes $p < 0.05$ — only experiments boosted by lucky noise survive the significance filter! So conditioning on "$p < 0.05$" systematically exaggerates reported effect sizes (**Type M**) and can even flip signs (**Type S**).
- **Pure-TS Solver (`src/engine/power.ts`)**:
  - Exact analytical two-sample $z/t$ test distribution + exact normal CDF (`erfc`) calculating exact power $1 - \beta$ for per-group $n \in [8, 120]$ and true Cohen's $d \in [0.15, 0.90]$ ($\alpha = 0.05$, two-sided).
  - Deterministic seeded 500-study Monte Carlo ensemble (`seed`, reshuffleable via button): returns all 500 $(\hat{d}_k, p_k)$ pairs, empirical power, exact **Type M exaggeration factor** $\mathbb{E}[|\hat{d}| \mid p<0.05]/d$, and **Type S error rate** $\mathbb{P}(\hat{d} < 0 \mid p < 0.05)$.
- **Interactive Stage**:
  - Top strip: $H_0$ vs $H_1$ sampling densities with rejection boundary $|d_{\text{crit}}|$ and shaded power tail. Main plot: 500 simulated studies plotted by estimated $\hat{d}$ (significant "winners" glowing cyan/coral above threshold, non-significant muted below) with horizontal dashed line at true $d$ showing winners dramatically overshooting truth at $n = 12$.
  - Controls (3): Slider `每组样本量 n ∈ [8, 120]`, Slider `真实效应量 d ∈ [0.15, 0.90]`, Button `重抽 500 项研究`.
  - Guided micro-steps: `① n = 12, d = 0.35：功效仅 ~13.8%，显著结果平均高估 ~2.87 倍` · `② 扩增至 n = 100：功效升至 ~69.7%，夸大倍数降至 ~1.20 倍` · `③ 微弱效应下的 Type S 符号反转`.
- **KaTeX**: $\text{Type M} = \frac{\mathbb{E}\big[\,|\hat{d}| \;\big|\; {\color{#D63B2F}p < 0.05}\,\big]}{{\color{#155E75}d_{\mathrm{true}}}}$

### 2.4 Page `03` (`#/03-multiple-testing`) — 多重比较谱系：Bonferroni、FDR、Cluster 与 TFCE
- **Intuition**: Testing 512 brain voxels guarantees dozens of false alarms by chance alone. Yet harsh Bonferroni kills extended weak signals; Cluster extent needs an arbitrary threshold $u$; TFCE integrates spatial support and height cleanly across thresholds!
- **Pure-TS Solver (`src/engine/multitest.ts`)**:
  - Deterministic smooth cortical 2D patch (`32 × 16 = 512` voxels) generated from correlated Gaussian smoothing of noise (`σ = 1.4` px) plus 2 implanted true activation blobs:
    - Blob A: small focal high-intensity peak (`σ ≈ 1.4, peak z ≈ 4.6`).
    - Blob B: broad moderate-intensity plateau (`σ ≈ 3.4, peak z ≈ 3.1` — often misses strict Bonferroni `z > 3.89`!).
  - Computes 5 genuine inference maps on the exact voxel $z$-scores & two-sided $p$-values:
    1. `uncorrected`: $p < 0.05$ (`|z| > 1.96`)
    2. `bonferroni`: $p < 0.05 / 512$
    3. `fdr`: exact Benjamini-Hochberg step-up procedure ($q = 0.05$)
    4. `cluster`: 4-connected BFS connected-component cluster size thresholded against cluster-forming threshold $u \in [1.8, 3.8]$ (calibrated against smooth permutation FWER `0.05` size cutoff)
    5. `tfce`: exact Smith & Nichols TFCE integral $\sum_h e(h)^{0.5} h^2 \Delta h$ across 30 threshold levels via 4-connected BFS, calibrated against pre-computed/live 200-null smooth permutation FWER 95th percentile!
  - Reports exact `True Positives`, `False Positives`, `Empirical FDP`, and `Detected Voxels`.
- **Interactive Stage**:
  - Large high-contrast cortical heatmap with crisp overlaid contour boundaries for ground-truth blobs (`amber dashed`) and glowing surviving detections (`cyan/emerald`), plus side summary bars comparing FP vs TP across all 5 methods!
  - Controls (3): Method selector (`未校正` / `Bonferroni` / `BH-FDR` / `Cluster 簇` / `TFCE`), Slider `簇形成阈值 u ∈ [1.8, 3.8]`, Toggle `叠加真实激活范围`.
  - Guided micro-steps: `① 未校正：25+ 个假阳性雪花斑点` · `② Bonferroni：零假阳性但漏掉大片中等激活` · `③ TFCE：无需选定硬阈值即稳健检出两大激活区`.
- **KaTeX**: $\mathrm{TFCE}(v) = \int_{0}^{{\color{#C97A16}h_v}} {\color{#155E75}e(h)}^{0.5}\,h^{2}\,\mathrm{d}h$

### 2.5 Page `04` (`#/04-lmm`) — 嵌套数据与混合效应模型（LMM）：别把重复测量当成独立样本
- **Intuition**: Measuring 30 trials from each of 12 participants does not give 360 independent degrees of freedom — trials inside the same person share baseline offsets ($\mathrm{ICC}$). Pooling them in OLS fools the test into claiming tiny random noise is $p < 0.0001$!
- **Pure-TS Solver (`src/engine/lmm.ts`)**:
  - Balanced nested design ($J = 12$ subjects, $m \in [4, 40]$ trials/subject, $\mathrm{ICC} \in [0, 0.85]$).
  - Exact closed-form OLS vs exact REML Random-Intercept LMM (`varU`, `varE`, exact Satterthwaite/effective-subject $t$-test) + exact Design Effect $\mathrm{DEFF} = 1 + (m-1)\mathrm{ICC}$ & effective sample size $N_{\text{eff}} = \frac{Jm}{\mathrm{DEFF}}$.
  - Live 200-study Null Monte Carlo calibration computing side-by-side null $p$-value histograms and empirical False Positive Rates (`OLS FPR` jumping `> 40%` while `LMM FPR ≈ 5%`)!
- **Interactive Stage**:
  - Animated mode switching seamlessly between **被试聚类散点图** (showing subject-colored trial clouds vs inflated naive OLS slope) and **200 次零假设假阳性校准直方图** (red overflowing tail for OLS vs calm 5% dashed boundary for LMM).
  - Controls (3): Slider `组内相关 ICC ∈ [0, 0.85]`, Slider `每名被试试次数 m ∈ [4, 40]`, View toggle (`假阳性校准 · 200 次模拟` / `被试聚类结构`).
  - Guided micro-steps: `① ICC = 0：总体设计效应 DEFF = 1，OLS 与 LMM 假阳性率均受控在 ~5%（有限样本 REML 估计量可与 OLS 略有差异）` · `② ICC = 0.6, m = 25：假阳性率飙升至 >45%` · `③ LMM 正确计入被试方差，将误差锁回 5%`.
- **KaTeX**: $N_{\mathrm{eff}} = \frac{J\,m}{{\color{#D63B2F}1 + (m-1)\,\mathrm{ICC}}}, \qquad y_{ij} = \beta_0 + \beta_1 x_{ij} + {\color{#155E75}u_i} + \varepsilon_{ij}$

### 2.6 Page `05` (`#/05-permutation-spatial`) — 置换检验与空间零模型：为什么不能随意打乱脑图坐标？
- **Intuition**: Two completely independent brain maps — say myelin density and resting-state gradient — both vary smoothly across cortex. If a standard permutation test shuffles vertices like independent coins, it destroys smoothness and calls a totally coincidental overlap "statistically significant (e.g. $p_{\text{naive}} \le 0.005$)"!
- **Pure-TS Solver (`src/engine/spatial.ts`)**:
  - Synthesizes two independent smooth signals ($X$, $Y$) on a $K = 120$-node cortical ring via circular Gaussian smoothing (`sigma ∈ [0.5, 14]` nodes), seeded cleanly to produce an illustrative smooth coincidental correlation $|r_{\text{obs}}| > 0.35$.
  - Computes:
    1. **Naive shuffle null** ($B = 999$ random permutations, Phipson-Smyth $p_{\text{naive}} = (b + 1)/1000$, destroying smoothness → ultra-narrow null distribution).
    2. **Exact circular Spin Null** (all $K = 120$ rigid rotations `shift = 0..119` preserving exact autocorrelation $\Rightarrow$ much wider null distribution SD, realistic non-significant $p_{\text{spin}}$).
- **Interactive Stage**:
  - Top/Left: Dual concentric cortical rings ($X$ outer ring, rotated $Y(\theta)$ inner ring) with **60fps smooth angular rotation animation** showing how aligned bumps overlap at certain angles!
  - Bottom/Right: Overlapping null histograms (`Naive 乱序零分布` tight at center vs `Spin 旋转零分布` wide + observed $|r_{\text{obs}}|$ vertical pin).
  - Controls (3): Slider `空间平滑宽度 σ ∈ [0.5, 14]`, Button `▶ 旋转零模型动画 (60fps)`, Button `换一对独立平滑脑图`.
  - Guided micro-steps: `① 关闭平滑 σ=0.5：乱序与 Spin 零分布一致` · `② 高空间平滑 σ=10：乱序零分布塌缩，制造假阳性` · `③ Spin 旋转保真自相关，拆穿巧合相关`.
- **KaTeX**: ${\color{#D63B2F}r(X,\,\pi_{\mathrm{rand}}Y)} \perp\!\!\!\perp \text{空间自相关} \quad \text{vs} \quad {\color{#155E75}r(X,\,R_\theta Y)} \text{ 保留平滑结构}$

### 2.7 Page `06` (`#/06-causal-dag`) — 因果图（DAG）入门：混淆、中介与对撞的三条基本路径
- **Intuition**: Adding a control variable $Z$ into regression is NOT harmless "just in case"! Depending on arrow directions in a 3-node DAG, controlling for $Z$ can **remove bias** (Confounder), **block the true mechanism** (Mediator), or **invent a fake correlation out of thin air** (Collider bias)!
- **Pure-TS Solver (`src/engine/causal.ts`)**:
  - Generates deterministic structural datasets ($n = 300$) and runs exact OLS (`Y ~ X` vs `Y ~ X + Z`) across 3 canonical DAGs with controllable path strength $w \in [0.4, 1.4]$:
    1. **Fork (混淆)** $X \leftarrow Z \to Y$ (true $X \to Y$ is `0`): Unadjusted $\hat{\beta}_{X}$ is strongly positive/spurious; adjusting for $Z$ collapses $\hat{\beta}_{X|Z} \approx 0$.
    2. **Chain (中介)** $X \to Z \to Y$ (true total effect $> 0.5$): Unadjusted captures full causal effect; adjusting for $Z$ blocks the pathway and collapses $\hat{\beta}_{X|Z} \approx 0$ (overcontrol bias!).
    3. **Collider (对撞)** $X \to Z \leftarrow Y$ (independent $X \perp Y$, true effect `0`): Unadjusted gives $\hat{\beta}_{X} \approx 0$; conditioning on $Z$ induces a spurious **negative** correlation ($\hat{\beta}_{X|Z} < -0.30$)!
- **Interactive Stage**:
  - Left 38%: Crisp interactive 3-node SVG/Canvas DAG showing animated particle pulses along OPEN paths vs crossed-out/blocked gates when `Z` is conditioned (`[ Z ]` box!).
  - Right 62%: $(X, Y)$ scatter colored by tercile strata of $Z$ (low/mid/high), smoothly morphing between global pooled regression line and within-stratum adjusted slope (`60fps` tween)!
  - Controls (3): Structure tabs (`混淆 Fork` / `中介 Chain` / `对撞 Collider`), Toggle `控制变量 Z`, Slider `路径强度 w`.
  - Guided micro-steps: `① 混淆 Fork：必须控制 Z 堵住后门` · `② 中介 Chain：控制 Z 会掐断真实机制` · `③ 对撞 Collider：控制 Z 无中生出假负相关`.
- **KaTeX**: $\text{Fork: } X\leftarrow [Z]\to Y\;\text{(阻断)} \qquad \text{Collider: } X\to [Z]\leftarrow Y\;\text{(意外打开！)}$

### 2.8 Page `07` (`#/07-simpson-backdoor`) — 辛普森悖论与后门准则：同一张散点图，两种完全相反的因果答案
- **Intuition**: Data alone CANNOT tell you whether to stratify by subgroup $Z$. Here are two scenarios yielding the *exact same numbers* — in one, pooled regression lies; in the other, stratified regression lies! Only the causal DAG resolves Simpson's Paradox.
- **Pure-TS Solver (`src/engine/causal.ts`)**:
  - Generates an exact $n = 240$ 3-stratum dataset with controllable group offset $\Delta \in [0.5, 4.0]$ where:
    - Within every stratum, slope $\hat{\beta}_{X|Z} < -0.45$ (negative).
    - Across strata combined, pooled slope $\hat{\beta}_{X} > +0.50$ (positive!).
  - Lets the reader toggle the *causal story* over the identical point cloud:
    - **故事 A（年龄/严重度 $Z$ 是共同原因 · Confounder：$Z \to X, Z \to Y, X \to Y$）**: Backdoor path open → **必须控制 $Z$** → True causal effect is **负效应**（pooled slope was confounding bias!）。
    - **故事 B（血压/中间反应 $Z$ 是治疗中介 · Mediator：$X \to Z \to Y, X \to Y$）**: Direct + indirect causal paths → **不可控制 $Z$** → True total effect is **正效应**（conditioning on $Z$ suffers collider/mediator bias!）。
- **Interactive Stage**:
  - Split view: Top/Left interactive 3-node DAG switching between Story A & Story B with live Backdoor Verdict banner (`建议做法：控制 Z` vs `建议做法：禁止控制 Z`); Main plot: Same 240 data points with animated 60fps slope sweep switching smoothly between global positive line and 3 parallel negative within-group lines!
  - Controls (3): Story toggle (`故事 A：Z 为前置混淆` / `故事 B：Z 为后置中介`), Toggle `分层控制 Z`, Slider `组间偏移强度 Δ`.
  - Guided micro-steps: `① 整体拟合：斜率为正 (+)` · `② 分层控制 Z：三组全反转成负 (-)` · `③ 保持数据零改动，切换故事反转结论`.
- **KaTeX**: $P(Y \mid \mathrm{do}(X=x)) = \sum_z P(Y \mid X=x, Z=z)\,{\color{#155E75}P(Z=z)} \quad \text{(后门调整仅适用故事 A)}$

---

## 3. Mandatory Verification & Screenshot Gates (`tracks/statistical-inference/`)

1. `npx tsc --noEmit` exits `0`.
2. `npm run test` (Vitest) passes **100%** across 4 suites:
   - `glm-power.test.ts`: $SS_{\text{total}} = SS_{\text{model}} + SS_{\text{resid}}$ (`< 1e-10`) across all 4 designs; $t$-test satisfies $t^2 = F$ (`< 1e-10`); power strictly increases with $n$ & $d$; analytical Type M matches exact normal theory (`n=12, d=0.35`: power `~0.138`, Type M `~2.87 > 2.5`; `n=100, d=0.35`: power `~0.697`, Type M in `[1.18, 1.23]`; `n=120, d=0.50`: Type M `< 1.08`), and 500-study Monte Carlo empirical power & Type M agree with analytical theory within natural sampling tolerance (no cherry-picked seed).
   - `multitest.test.ts`: Bonferroni detected count `<=` BH-FDR detected count `<=` uncorrected count; BH step-up never rejects higher $p$ while failing to reject lower $p$; TFCE recovers extended Blob B voxels that Bonferroni misses while keeping 0 false positives under FWER calibration.
   - `lmm-spatial.test.ts`: Design Effect matches $1+(m-1)\mathrm{ICC}$; at high $\mathrm{ICC}=0.60, m=25$, 200-run OLS null FPR `> 0.35` while LMM FPR stays in `[0.01, 0.12]`; under strong spatial smoothing (`σ=10`), Spin Null empirical SD is strictly `> 2.0×` Naive Shuffle Null SD.
   - `causal.test.ts`: Fork unadjusted `|b| > 0.35` collapses to `|b_adj| < 0.12`; Chain unadjusted `> 0.45` drops `< 0.12` on adjustment; Collider unadjusted `|b| < 0.12` jumps to `< -0.30` on adjustment; Simpson dataset yields $\hat{\beta}_{\text{pooled}} > +0.40$ and $\hat{\beta}_{\text{adj}} < -0.35$ on the identical points.
3. `npm run build` exits `0` (`dist/index.html`, single offline IIFE bundle).
4. `npm run test:ui` (`scripts/verify-ui.mjs`) passes **16/16** offline checks (`1440×900` & `390×844`), HTTP/embed check (`a.hub-back[href="../../"]`, `a.companion-link[href="../../dependence/"]`), theme persistence, 0 errors/0 overflow, 60fps spin animation check (`>= 45 fps`), and captures 6 screenshots in `.qa/`:
   - `00-overview-light.png`
   - `02-power-curse-light.png`
   - `03-multiple-testing-light.png`
   - `04-lmm-dark.png`
   - `06-causal-dag-light.png`
   - `07-simpson-backdoor-light.png`
