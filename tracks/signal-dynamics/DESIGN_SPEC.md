# 专题 IV · 信号处理、频谱与神经动力学 — Design & Architecture Specification

> **Document Role**: Authoritative pedagogical architecture, reading layout, pure-TS DSP & dynamical systems specification, and verification gate for `tracks/signal-dynamics/`.  
> **Target Directory**: `D:\Antigravity_projects\interactive-labs\tracks\signal-dynamics\`  
> **Governed By**: `D:\Antigravity_projects\interactive-labs\EDITORIAL_PRINCIPLES.md`  
> **Reference Implementation (Read-Only)**: `D:\Antigravity_projects\interactive-labs\tracks\linear-algebra\`

---

## 1. Track Identity, Routing & Editorial Shell

- **Track Title**: `信号处理、频谱与神经动力学` · `Track IV · Signal Processing, Spectra & Neural Dynamics`
- **Aesthetic Mode**: **Multi-Page Interactive Editorial Book** identical in visual grammar, typography, archival tokens (`interactive-labs-theme`), 56 px sticky top bar, 248 px collapsible sidebar (mobile drawer below `1024px`), `max-width: 820px` calm reading column, 4-beat chapter choreography, local bundled KaTeX (`font-display: swap`), and classic single-file IIFE Vite build (`base: './'`).
- **Hash Routing (`#/...`)**:
  - `#/` (`00`) — **专题导读与 7 章路线图**
  - `#/01-fourier-conv` (`01`) — **第 01 章：傅里叶与卷积直觉（把波形绕在圆上，把平滑写成滑动内积）**
  - `#/02-filter-phase` (`02`) — **第 02 章：滤波器因果性与相位失真（为什么实时滤波会推迟波峰并拖出振铃？）**
  - `#/03-time-freq` (`03`) — **第 03 章：时频测不准原理（为什么时间与频率不可兼得：STFT vs 小波）**
  - `#/04-aperiodic` (`04`) — **第 04 章：非周期 $1/f^\chi$ 背景与真实节律（为什么“α 功率升高”可能是斜率歪了？）**
  - `#/05-coupling` (`05`) — **第 05 章：跨频耦合与定向连接（PAC 与 Granger 为什么容易造假？）**
  - `#/06-phase-plane` (`06`) — **第 06 章：相平面与零倾线（把微分方程画成一张“神经水流地图”）**
  - `#/07-limit-cycle` (`07`) — **第 07 章：极限环、分岔与吸引子（神经节律与工作记忆的动力学涌现）**

### 1.1 Shell Links & Navigation
- Top bar left: `<a className="hub-back" href="../../">← 返回总览</a>` (rendered ONLY when `window.location.protocol !== 'file:'` and `embed !== '1'`), drawer/sidebar toggle, `<span className="book-mark"/> 专题 IV · 信号与动力学`.
- Sidebar bottom companion link (rendered ONLY when `window.location.protocol !== 'file:'`):
  - `<a className="companion-link" href="../../neural-signal/">神经信号与统计陷阱实验室 ↗</a>`

---

## 2. Detailed 8-Page Blueprint & Pure-TS Solvers (`src/engine/`, ZERO React/DOM deps)

### 2.1 Page `00` (`#/`) — 专题导读与 7 章路线图
- Cover `<Canvas>` (`label="从时域波形、时频小波谱到神经极限环相平面的三幕演变"`): clean 3-panel slate diagram — oscillating time trace → Morlet wavelet ridge heatmap → FitzHugh-Nagumo limit cycle phase orbit.
- 7-step progression roadmap cards with prerequisites, core questions, and `从第 01 章开始 →` CTA.

### 2.2 Page `01` (`#/01-fourier-conv`) — 傅里叶与卷积直觉：把波形绕在圆上，把平滑写成滑动内积
- **Intuition**: Instead of starting from dry integral formulas, *wind* a composite brain wave around a circle at test frequency $f$. Only when $f$ matches a real hidden rhythm does the wrapped loop pile up lopsidedly, pulling the center of mass far away from the origin! Meanwhile, temporal smoothing is literally sliding a Gaussian template and multiplying point by point — which equals simple pointwise multiplication in frequency space.
- **Pure-TS Solvers (`src/engine/fft.ts`, `src/engine/fourier.ts`)**:
  - Genuine radix-2 Cooley-Tukey complex `fft(re, im)` and `ifft(re, im)` + exact circular/linear convolution verification.
  - Composite signal $x(t) = 0.9 + 0.8\cos(2\pi\cdot 4t) + 0.55\cos(2\pi\cdot 10t)$ ($T = 1.5\text{ s}, N = 512$): computes exact wound curve $z(t) = x(t) e^{-i 2\pi f t}$, complex centroid $(\bar{X}(f), \bar{Y}(f))$, and amplitude spectrum peaking sharply at `4 Hz` and `10 Hz`.
  - Convolution mode: noisy evoked response + sliding normalized Gaussian kernel $h_\sigma$ at cursor $t_0$, computing pointwise product trace + convolved output + live spectral magnitude of $(x, h_\sigma, x * h_\sigma)$ demonstrating low-pass frequency multiplication.
- **Interactive Stage**:
  - Mode A (`缠绕机`): Left — polar winding plane showing glowing loop + bold vector from `(0,0)` to live center of mass; Right — scanned spectrum $|\bar{z}(f)|$ highlighting peaks at `4 Hz` and `10 Hz` as frequency `f` sweeps smoothly at **60fps**.
  - Mode B (`滑动卷积`): Top — signal $x(t)$ with sliding Gaussian template window & shaded dot product; Bottom — smoothed result & spectral product verification.
  - Controls (3): Mode toggle (`傅里叶缠绕机` / `滑动卷积定理`), Slider `探测频率 f` (or `滑窗位置 t₀`), Button `▶ 60fps 自动扫描`.
  - Guided micro-steps: `① f = 4.0 Hz：重心甩出大圆峰值` · `② f = 6.0 Hz：整数周期正负抵消，重心归零` · `③ 切到滑动卷积验证“时域卷 = 频域乘”`.
- **KaTeX**: $\hat{x}(f) = \frac{1}{T}\int_0^T x(t)\,{\color{#155E75}e^{-i 2\pi f t}}\,\mathrm{d}t, \qquad \mathcal{F}(x * h) = \mathcal{F}(x)\cdot {\color{#C97A16}\mathcal{F}(h)}$

### 2.3 Page `02` (`#/02-filter-phase`) — 滤波器因果性与相位失真：为什么实时滤波会推迟波峰并拖出振铃？
- **Intuition**: Real-time ("causal") filtering can only read the *past* — which forces high-order filters to lag behind events and distort waveform timing. Forward-backward zero-phase filtering (`filtfilt`) fixes the lag by running backwards too, but leaks sharp future events *into the pre-stimulus baseline*!
- **Pure-TS Solver (`src/engine/filters.ts`)**:
  - Exact bilinear-transform $n$-th order Butterworth low-pass biquad cascade ($n \in \{2, 4, 6\}$) computed from analog pole pairs $s_k = \omega_c e^{i\pi (2k + n + 1)/(2n)}$.
  - Genuine `filterCausal(x, order, fc, fs)` (Direct Form II transposed biquads) and `filterZeroPhase(x, order, fc, fs)` (edge-reflected forward + backward pass).
  - Exact analytical complex frequency response $H(f)$, magnitude $|H(f)|$, unwrapped phase delay & **group delay $\tau_g(f)$ (ms)**.
  - Test signal containing an isolated evoked ERP Gaussian pulse (`t = 0.50 s`) + sharp step transient (`t = 1.20 s`), reporting exact measured causal peak latency shift (`+Δt ms`) vs zero-phase (`0 ms`) + pre-step acausal ringing energy (`t < 1.20 s`)!
- **Interactive Stage**:
  - Top: Time-domain signal (raw muted trace, causal filtered coral trace showing peak lag, `filtfilt` cyan trace showing zero lag + pre-event ripples before the step!). Bottom: Magnitude $|H(f)|$ + Group Delay $\tau_g(f)$ peaking right near cutoff $f_c$.
  - Controls (3): Mode toggle (`因果 vs 零相位对比` / `仅看因果滞后` / `仅看零相位回渗`), Slider `截止频率 f_c ∈ [4, 30] Hz`, Selector `阶数 (2 / 4 / 6 阶)`.
  - Guided micro-steps: `① 因果 6 阶 8 Hz：波峰被推迟 >50 ms` · `② 切零相位 filtfilt：波峰对准但出现阶跃前预振铃` · `③ 降低阶数减轻群延迟`.
- **KaTeX**: $\tau_g(f) = -\frac{1}{2\pi}\frac{\mathrm{d}\,\angle H(f)}{\mathrm{d}f}, \qquad {\color{#155E75}H_{\mathrm{zero}}(f)} = |{\color{#D63B2F}H_{\mathrm{causal}}(f)}|^2 \in \mathbb{R}_{\ge 0}$

### 2.4 Page `03` (`#/03-time-freq`) — 时频测不准原理：为什么时间与频率不可兼得（STFT vs Morlet 小波）？
- **Intuition**: Want exact frequency? You need a long time window that smears sudden transients together. Want millisecond timing? You need a tiny window that blurs nearby frequencies together. STFT locks one fixed tile shape everywhere; Morlet wavelets trade frequency precision at high frequencies to buy crisp gamma timing!
- **Pure-TS Solver (`src/engine/timefreq.ts`)**:
  - Composite signal ($f_s = 256\text{ Hz}, T = 2.0\text{ s}, N = 512$) combining:
    - Twin closely spaced sustained alpha rhythms (`8.5 Hz` & `11.5 Hz`, separated by only `3 Hz`), AND
    - Twin closely spaced brief gamma bursts (`52 Hz`, centers at `1.20 s` and `1.31 s` — only `110 ms` apart!).
  - Genuine **STFT** (`computeSTFT`, Hann window width $W \in [0.08, 0.72]\text{ s}$ -> explicit time SD $\sigma_t$ & freq SD $\sigma_f$) AND **Complex Morlet Wavelet** (`computeMorlet`, cycles $n_{\text{cyc}} \in [3, 12]$ where $\sigma_t(f) = \frac{n_{\text{cyc}}}{2\pi f}$, $\sigma_f(f) = \frac{f}{n_{\text{cyc}}}$, verifying exact Heisenberg bound $\sigma_t \sigma_f \approx \frac{1}{4\pi}$ or $\frac{1}{2\pi}$ per Gabor norm convention!).
- **Interactive Stage**:
  - Side-by-side or single spectrogram (`2–75 Hz` across `0–2 s`) with clean perceptually uniform slate/amber/cyan heatmap, optional overlaid Heisenberg uncertainty tiles ($\Delta t \times \Delta f$ constant-area rectangles!), and clear cross-hair callouts on the `8.5 / 11.5 Hz` doublet vs the `110 ms` gamma doublet.
  - Controls (3): Method toggle (`并排对比 STFT vs 小波` / `仅 STFT` / `仅 Morlet 小波`), Slider `STFT 窗宽 W / 小波周期数`, Toggle `叠加 Heisenberg 测不准砖块`.
  - Guided micro-steps: `① 窄 STFT 窗：看清两发 γ 爆发，却糊掉 8.5/11.5 Hz` · `② 宽 STFT 窗：分清双 α 峰，γ 双脉冲融成一团` · `③ Morlet 小波：自动用宽低频块 + 窄高频块兼顾两端`.
- **KaTeX**: ${\color{#155E75}\sigma_t} \cdot {\color{#C97A16}\sigma_f} \ge \frac{1}{4\pi}$

### 2.5 Page `04` (`#/04-aperiodic`) — 非周期 $1/f^\chi$ 背景与真实节律：为什么“α 功率升高”可能是斜率歪了？
- **Intuition**: Traditional EEG papers integrate 8–12 Hz band power and declare "alpha oscillation increased". Yet neural power spectra sit atop a steep $1/f^\chi$ aperiodic slope: simply tilting the broadband exponent $\chi$ changes total 8–12 Hz power dramatically even when the true periodic bump hasn't moved an inch!
- **Pure-TS Solver (`src/engine/aperiodic.ts`)**:
  - Generates realistic log-power spectrum on `f ∈ [2, 48] Hz` (`93` bins):
    $$\log_{10} P(f) = b(\chi) - \chi \log_{10}(f / 20) + A_{\alpha} \exp\!\left(-\frac{(f - 10)^2}{2 \cdot 1.6^2}\right) + \epsilon_{\text{Welch}}$$
    anchored nicely near pivot `20 Hz` (just like cortical E/I balance rotation!), plus controllable $\chi \in [0.6, 2.4]$ and true periodic bump height $A_\alpha \in [0, 1.2]$.
  - Genuine iterative robust log-log baseline estimator (2-pass IRLS / Huber-weighted regression in log-log space ignoring peak bins > `1.5 MAD` above linear fit, recovering $\hat{\chi}$ within `< 0.08`!) separating `Aperiodic Background` from `Flattened Periodic Spectrum`!
  - Reports: (1) **Naive Total 8–12 Hz Power** (dramatically confounded by $\chi$), (2) **Estimated Slope $\hat{\chi}$**, and (3) **True Periodic Peak Power** (nearly invariant when $\chi$ rotates!).
- **Interactive Stage**:
  - Left 62%: Log-log PSD plot displaying noisy spectrum, dashed linear $1/f^\chi$ fit rotating smoothly around its pivot, shaded total 8–12 Hz area vs true above-line periodic area.
  - Right 38%: Bottom/side flattened spectrum $P_{\text{flat}}(f)$ + twin comparison bars proving naive band power jumps wildly with $\chi$ while flattened periodic power isolates true rhythm!
  - Controls (3): Slider `非周期斜率 χ ∈ [0.6, 2.4]`, Slider `真实 α 节律振幅 A ∈ [0, 1.2]`, Toggle `显示扣除 1/f 后的纯周期峰`.
  - Guided micro-steps: `① 保持 A=0.55 不变，把斜率变陡 (χ=2.2)：传统 α 功率暴涨` · `② 扣除 1/f 基线后真实周期峰几乎不变` · `③ 纯 1/f 背景 (A=0) 也能骗过窄带功率`.
- **KaTeX**: $\log_{10} P(f) = \underbrace{\big({\color{#7C8691}b - \chi \log_{10} f}\big)}_{\text{非周期 } 1/f^\chi \text{ 背景}} + \underbrace{{\color{#155E75}G(f; f_0, A, \sigma)}}_{\text{真实周期振荡}}$

### 2.6 Page `05` (`#/05-coupling`) — 跨频耦合与定向连接：PAC 与 Granger 为什么容易造假？
- **Intuition**: Two flagship connectivity metrics suffer from notorious statistical traps: (1) sharp sawtooth/mu waveforms carry high-frequency harmonics phase-locked to the fundamental cycle — producing sky-high Phase-Amplitude Coupling (PAC) with ZERO genuine gamma burst! (2) Two regions driven asymmetrically by a shared noisy source make standard Granger Causality point confidently in the wrong direction unless you test **Time Reversal (TRGT)**!
- **Pure-TS Solvers (`src/engine/coupling.ts`)**:
  - **Mode A (`PAC 跨频耦合陷阱`)**: Drifting theta (`5–7 Hz`) + optional true 45 Hz gamma burst (`coupling m ∈ [0, 1]`) + controllable non-sinusoidal sharpness (`sharpness s ∈ [0, 1]`); genuine FFT Hilbert analytic signal for slow phase $\phi_\theta(t)$ & fast envelope $a_\gamma(t)$, exact 18-bin Tort **Modulation Index (MI)** (`0` for smooth $m=0$, sharply inflated `> 5×` when $s = 0.85, m = 0$!).
  - **Mode B (`Granger 与时间反演 TRGT`)**: Genuine OLS bivariate VAR(2) fitting forward GC ($F_{X\to Y}, F_{Y\to X}, \Delta F_{\text{fwd}}$) and time-reversed GC ($\Delta F_{\text{rev}}$) on two regimes (`真实 X → Y 定向驱动` vs `同步共源混合 + 信噪比差异`). Proves true causal flow flips sign ($\Delta F_{\text{fwd}} > 0, \Delta F_{\text{rev}} < 0$), whereas instantaneous SNR confound fails to flip ($\Delta F_{\text{fwd}} > 0, \Delta F_{\text{rev}} > 0$). **Failure boundary (state explicitly in prose)**: sign flip cleanly separates these two presets and rules out zero-lag SNR mixing, but a *lagged* common-source confound ($X_t = U_t + \varepsilon_t, Y_t = U_{t-1} + \eta_t$) can still flip sign — so TRGT alone is a necessity check against instantaneous mixing, not sufficient proof of direct causality.
- **Interactive Stage**:
  - Mode A: Signal waveform zoom + theta phase-vs-gamma envelope 18-bin polar/bar plot + MI telemetry. Mode B: Signal schematic + forward vs time-reversed net Granger bar diagram (`正反翻号 · 通过预设区分` vs `同号不翻 · 同步 SNR 伪迹`).
  - Controls (3): Mode toggle (`PAC 跨频耦合` / `Granger 与时间反演`), Slider `波形尖锐度 / 同步共源混淆`, Slider `真实耦合强度`.
  - Guided micro-steps: `① m=0 + 光滑正弦：无耦合，MI ≈ 0` · `② 仅加尖锐锯齿 (m 仍为 0)：假 PAC 飙升` · `③ Granger 时间反演：真驱动翻号，同步共源不翻`.
- **KaTeX**: $\mathrm{MI} = \frac{{\color{#D63B2F}D_{\mathrm{KL}}(P_{\mathrm{amp}}(\phi)\,\|\,U)}}{\ln N}, \qquad \text{时间反演翻号检验：}\Delta F_{\mathrm{fwd}}\cdot \Delta F_{\mathrm{rev}} < 0$

### 2.7 Page `06` (`#/06-phase-plane`) — 相平面与零倾线：把微分方程画成一张“神经水流地图”
- **Intuition**: Differential equations look intimidating as symbols — yet for two coupled neural variables (fast membrane voltage $v$ and slow recovery $w$), drawing the curves where $\dot{v} = 0$ and $\dot{w} = 0$ divides the plane into four regions where every trajectory flows smoothly like water!
- **Pure-TS Solver (`src/engine/dynamics.ts`)**:
  - Exact FitzHugh-Nagumo oscillator:
    $$\dot{v} = v - \frac{v^3}{3} - w + I_{\mathrm{ext}}, \qquad \dot{w} = \frac{v + 0.7 - 0.8 w}{12.5}$$
  - Exact cubic nullcline $w = v - v^3/3 + I_{\mathrm{ext}}$, linear nullcline $w = (v + 0.7)/0.8$, damped Newton solver finding exact equilibrium $(v^*, w^*)$ (`residual < 1e-12`), exact $2\times 2$ Jacobian eigenvalues, and genuine 4th-order Runge-Kutta (`rk4Step`) integrator!
- **Interactive Stage**:
  - Left 60%: Interactive $(v, w)$ phase plane with normalized directional vector field, glowing cubic & linear nullclines, clickable/draggable launch point seeding live **60fps RK4 streamlines**!
  - Right 40%: Real-time voltage trace $v(t)$ evolving in sync as the trajectory glides across the phase plane!
  - Controls (3): Slider `输入电流 I_ext ∈ [0.0, 0.90]`, Toggle `显示零倾线与向量场`, Button `触发兴奋脉冲 / 重置起点`.
  - Guided micro-steps: `① 低电流 I=0.10：单次冲动后回到静息平衡点` · `② 点击相平面触发全有或全无动作电位绕行` · `③ 高电流 I=0.55：平衡点失稳，节律脉冲自发涌现`.
- **KaTeX**: $\dot{v} = {\color{#155E75}v - \tfrac{v^3}{3} - w + I_{\mathrm{ext}}}, \qquad \tau\dot{w} = {\color{#C97A16}v + a - b w}$

### 2.8 Page `07` (`#/07-limit-cycle`) — 极限环、分岔与吸引子：神经节律与工作记忆的动力学涌现
- **Intuition**: How does increasing a single smooth input current suddenly ignite sustained brain oscillations (**Hopf Bifurcation**), and how can a neural circuit remember a brief stimulus long after input turns back to zero (**Bistable Attractor**)? Both are pure geometry of stable closed loops and valleys!
- **Pure-TS Solver (`src/engine/dynamics.ts`)**:
  - **Mode A (`Hopf 分岔与极限环`)**: Computes exact critical Hopf threshold ($I_c \approx 0.3313$, where Jacobian trace $\mathrm{tr}(J) = 1 - {v^*}^2 - b/\tau = 0$). Launches TWO synced trajectories simultaneously — one from *inside* near $(v^*+0.08, w^*)$ and one from *far outside* $(1.9, -0.5)$ — watching them collide into the exact same stable **Limit Cycle** above $I_c$, paired with live bifurcation peak-to-peak amplitude curve vs $I_{\text{ext}}$!
  - **Mode B (`双稳态吸引子与工作记忆`)**: Energy landscape $U(x) = -\frac{r}{2}x^2 + \frac{1}{4}x^4 - h(t)x$ ($\dot{x} = rx - x^3 + h(t) + \text{tiny noise}$). Interactive transient input buttons (`施加正脉冲 +` / `施加负脉冲 -` for `0.6 s` before $h$ returns strictly to `0`) roll a live state ball down the morphing potential bowl into `+√r` or `-√r` and stay latched indefinitely — modeling cortical working memory!
- **Interactive Stage**:
  - Clean dual view (Mode A: inside+outside FHN spirals + Hopf bifurcation diagram; Mode B: animated potential well $U(x)$ with rolling particle + persistent trace $x(t)$ proving zero-input memory maintenance!).
  - Controls (3): Mode toggle (`Hopf 极限环` / `双稳态工作记忆`), Slider `控制参数 I_ext / 自激励 r`, Action button (`内外双轨齐发` / `施加短暂脉冲`).
  - Guided micro-steps: `① I_ext < 0.33：内外交汇回静息点` · `② 越过 Hopf 阈值 I_ext=0.55：内外同归唯一极限环` · `③ 双稳态势阱：短暂刺激撤去后记忆态持续保持`.
- **KaTeX**: $\text{Hopf: }\mathrm{tr}\,J(I_c) = 0, \qquad \text{Attractor: }\dot{x} = -\frac{\mathrm{d}{\color{#155E75}U(x)}}{\mathrm{d}x} = {\color{#C97A16}r x} - x^3 + h(t)$

---

## 3. Mandatory Verification & Screenshot Gates (`tracks/signal-dynamics/`)

1. `npx tsc --noEmit` exits `0`.
2. `npm run test` (Vitest) passes **100%** across 4 suites:
   - `fft-filters.test.ts`: FFT Parseval energy conservation `< 1e-11`; circular convolution matches frequency product `< 1e-11`; Butterworth `filterZeroPhase` exhibits symmetric impulse response & zero phase lag (`peakIdx === pulseIdx`) while `filterCausal` strictly lags (`peakIdx > pulseIdx`).
   - `timefreq-aperiodic.test.ts`: Morlet wavelet time-freq bandwidth satisfies uncertainty bound; narrow-window STFT detects double gamma dip separating two bursts while missing alpha doublet, whereas wide STFT separates 8.5 vs 11.5 Hz while smearing gamma; aperiodic fitter recovers simulated slope $\chi$ within `0.08` and preserves periodic peak height within `10%` across $\chi \in [0.8, 2.2]$ while naive band power shifts wildly.
   - `coupling.test.ts`: Smooth zero-coupling waveform produces `MI < 0.002`, while sharp sawtooth with `coupling = 0` inflates `MI > 0.01`; true VAR(2) causal `X -> Y` yields positive forward net GC and negative time-reversed net GC (clean sign flip), while unequal-SNR common source produces positive net GC in *both* forward & reversed directions.
   - `dynamics.test.ts`: FHN Newton equilibrium residuals `< 1e-12`; Jacobian trace crosses `0` between $I=0.30$ (`< 0`) and $I=0.40$ (`> 0`); at $I=0.55$, inside and outside initial conditions converge to identical periodic amplitude within `< 0.05` after burn-in; bistable attractor ($r=1.0$) latches positive after `+pulse` then `h=0` and negative after `-pulse` then `h=0`.
3. `npm run build` exits `0` (`dist/index.html`, single offline IIFE bundle).
4. `npm run test:ui` (`scripts/verify-ui.mjs`) passes **16/16** offline checks (`1440×900` & `390×844`), HTTP/embed link checks (`a.hub-back[href="../../"]`, `a.companion-link[href="../../neural-signal/"]`), theme persistence, 0 errors/0 overflow, 60fps animation verification (`>= 45 fps`), and captures 6 screenshots in `.qa/`:
   - `00-overview-light.png`
   - `02-filter-phase-light.png`
   - `03-time-freq-light.png`
   - `04-aperiodic-dark.png`
   - `06-phase-plane-light.png`
   - `07-limit-cycle-light.png`
