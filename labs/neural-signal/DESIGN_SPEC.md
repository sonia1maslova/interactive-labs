# 神经信号处理与统计陷阱实验室 · Design & Architecture Specification

> **Document Role**: Authoritative visual design system, DSP/neuro-statistics mathematical blueprint, and engineering verification specification for `labs/neural-signal/`.  
> **Target Directory**: `D:\Antigravity_projects\interactive-labs\labs\neural-signal\`  
> **Execution Rule**: Implement strictly per every visual token, layout proportion, signal-processing algorithm, and test threshold below. All waveforms, filters, Hilbert envelopes, Morlet TFR, Tort MI, VAR-Granger TRGT, and IRASA resampling MUST be genuinely computed in pure TypeScript under `src/engine/`.

---

## 1. Aesthetic Identity & Unified Color Tokens

Position at **Distill.pub / Nature Interactive / Swiss museum exhibit** quality, sharing the exact visual language of `labs/mcmc`, `labs/matrix`, `labs/dependence`, and `labs/info-prior`.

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
- `--accent-primary`: `#155E75` / `#38BDF8` (Raw / Reference Signal, Phase carrier, Condition A)
- `--accent-primary-soft`: `rgba(21, 94, 117, 0.10)` / `rgba(56, 189, 248, 0.14)`
- `--semantic-ok`: `#1F8A5B` / `#34D399` (Clean fix / Validated TRGT sign flip / True oscillation)
- `--semantic-warn`: `#C27803` / `#FBBF24` (Harmonic warning / Filter ringing window)
- `--semantic-danger`: `#D63B2F` / `#FB5A4E` (Artifact / Spurious PAC / Fake Granger / False Gamma surge)
- `--semantic-danger-soft`: `rgba(214, 59, 47, 0.10)` / `rgba(251, 90, 78, 0.13)`
- `--accent-amber`: `#C97A16` / `#F59E0B` (Envelope / Condition B flatter 1/f)
- `--accent-indigo`: `#5B4B8A` / `#A78BFA` (Secondary channel $Y_t$ / Time-Reversed Granger)

### 1.2 Perceptual Colormaps (`src/render/colormaps.ts`)
- **Morlet TFR & Comodulogram Magnitude Ramp**:
  - Light: `0.00: #FAF8F3` → `0.25: #E6EFEA` → `0.55: #68A3A2` → `0.80: #C97A16` → `1.00: #B93126` (reads seamlessly on archival rag paper without dark-box harshness!).
  - Dark: `0.00: #131922` → `0.25: #17303C` → `0.55: #2D7A8A` → `0.80: #F59E0B` → `1.00: #FB5A4E`.

### 1.3 Typography, Offline Vite Build & Shortcuts
- Local offline-safe font stack (`Noto Serif SC` serif display, `Noto Sans SC` UI sans, `JetBrains Mono / Cascadia Code` mono with `font-variant-numeric: tabular-nums` on ALL KPI numbers, frequencies, MI, Granger $F$, $p$-values, and $1/f$ slopes).
- Bundle `katex` locally with `font-display: swap` + classic IIFE script build (`base: './'`, matching `labs/dependence/vite.config.ts`). Zero external CDN requests.
- URL query params: `?module=pac|splice|granger|aperiodic&preset=...&theme=light|dark&embed=1&present=1`.
- Keyboard shortcuts: `T` (light/dark), `P` / `Esc` (presentation mode), `Space` (play/pause time sweep / animation where active), `1` / `2` / `3` / `4` (switch module when not focused in input/select).

---

## 2. Zero-Scroll Desktop Architecture (`1440×900` & `1280×800`)

Desktop (`>= 1200px`, `height >= 740px`) MUST fit cleanly in `100vh` with **0 outer scroll** and **0 `.rail`/`.diagnostics` overflow** at BOTH `1440×900` and `1280×800`!

- **Masthead (`52px`; `40px` when `?embed=1`)**:
  - Left: `<a className="hub-back" href="../">← 总览</a>` ONLY when `window.location.protocol !== 'file:' && !embed`; geometric oscillatory-wavelet SVG emblem; **神经信号处理与统计陷阱实验室** · `Neural Signal Atlas`.
  - Center: 4 module tabs: `01 假 PAC` | `02 拼接伪迹` | `03 假 Granger` | `04 1/f · IRASA`.
  - Right: `ƒ 原理总览` (FormulaModal), `录屏 P`, `☾/☀` theme button.
- **Left Rail (`276px`)**: Preset selector (2 presets per module), module-specific 2-row sliders (with `--border-strong` unfilled track), seed input + resample button.
- **Center Hero Stage (`flex: 1; min-width: 520px`)**: Top Editorial Formula HUD bar (`34px`) + High-DPI Retina `<canvas>` + bottom floating transport dock (`58px` bottom reserve inside canvas drawing coordinates).
- **Right Diagnostics Rail (`364px`)**: 2×2 KPI strip, module-specific verification chart (e.g. Harmonic Power Spectrum / Seam-vs-Interior Ratio / Forward-vs-Reversed TRGT Verdict / Raw-vs-IRASA Gamma Bar), and Distill Math Intuition Card with KaTeX + 1-click CTA.

---

## 3. Pure TypeScript DSP & Neuro-Stats Engine (`src/engine/`, ZERO React/DOM deps)

### 3.1 `src/engine/rng.ts` & `src/engine/dsp.ts`
- `SeededRng`: Mulberry32 + Box-Muller + `fork()`.
- `fft(re, im)` & `ifft(re, im)`: Radix-2 Cooley-Tukey complex FFT (for any power-of-two $N$).
- `hannWindow(N)` & `welchPsd(x, fs, nfft, overlap = 0.5)`: Windowed overlapping Welch power spectral density returning `{ freqs, psd }` properly normalized so $\sum P_k \Delta f \approx \mathrm{Var}(x)$.
- `hilbert(x)`: Exact frequency-domain analytic signal ($H(f) = 2$ for $0 < f < f_s/2$, $1$ at DC/Nyquist, $0$ for $f > f_s/2$) returning `{ real, imag, amplitude, phase }`.
- `zeroPhaseBandpass(x, fs, fLow, fHigh, order)`: Linear-phase Blackman/Hamming windowed-sinc FIR bandpass applied forward-backward (`filtfilt`-style with odd/mirror boundary extension of length `min(x.length - 1, 3 * taps)`!) — guarantees exact zero phase lag and crisp stopband attenuation (`> 25 dB` outside passband).
- `morletTfr(x, fs, freqs, cycles)`: Complex Morlet wavelet convolution in frequency domain (FFT length next power of 2 $\ge N + \text{kernel}$), returning 2D power matrix `power[freqIdx][timeIdx]`.
- `modulationIndex(phase, amp, numBins = 18)`: Tort et al. (2010) KL divergence from uniform across 18 phase bins: $\mathrm{MI} = \frac{D_{\mathrm{KL}}(P \| U)}{\ln 18}$, plus `binMeans[18]`.
- `lanczosResample(x, targetLen, lobes = 4)` + optional zero-phase anti-alias lowpass (`0.45 * fs / h`) before downsampling for authentic IRASA!
- `studentTPValue` / `fPValue` via Lentz regularized incomplete beta (`< 1e-7` accuracy).

### 3.2 Module 01: `src/engine/pac.ts` (`窄带滤波与非正弦波形造假 PAC`)
- **Signal Synthesis** (`N = 2048`, `fs = 256 Hz`, 8 seconds):
  - Realistic drifting theta oscillation (instantaneous frequency wandering smoothly in $[5.0, 7.0]\text{ Hz}$, avoiding stationary cyclic shift invariance!): $\phi_\theta(t) = \int_0^t 2\pi\big(6.0 + 0.65\sin(2\pi \cdot 0.23 u) + 0.35\cos(2\pi \cdot 0.41 u)\big)\,du$.
  - Non-sinusoidal sharp wave controlled by `asymmetry` $\kappa \in [0, 0.85]$: $s(t) = \cos(\phi_\theta(t) + \kappa \sin\phi_\theta(t))$ (harmonics $2f_\theta, 3f_\theta, \dots$ remain phase-locked to every drifting theta crest!). Plus realistic Gaussian white noise (`snrDb` $\in [0, 25]$) and optional **genuine gamma burst** (`trueGamma` $\in [0, 1.0]$ at $36\text{ Hz}$ modulated by $\frac{1+\cos\phi_\theta(t)}{2}$).
  - **Default `asymmetry_trap` preset**: `asymmetry = 0.75`, `trueGamma = 0.00`, `highBand = [18, 48]` Hz, `filterOrder = 48`, `snrDb = 16`, curated seed where **0 true gamma exists**, yet high-pass filtering picks up phase-locked harmonic ripples at the sharp wave peaks and yields **spurious Tort $\mathrm{MI} > 0.012$, Surrogate $z > 3.0$, $p \le 0.01$**!
  - **Second preset `true_pac`**: `asymmetry = 0.00`, `trueGamma = 0.80`, genuine $36\text{ Hz}$ gamma bursts riding theta crests (`MI > 0.02, z > 4.0, p <= 0.01`), ZERO theta harmonic distortion!
- **Analyses**:
  - Extract phase (`[4, 8] Hz`) and amplitude (`highLow..highHigh`) via `zeroPhaseBandpass` + `hilbert`.
  - Compute Tort `MI`, **epoch/block-shuffled surrogates** (`K = 16` contiguous `0.5s` blocks of the high-frequency amplitude envelope randomly permuted relative to the phase blocks, `B = 199` surrogates → exact resolution $p_{\min} = 1/200 = 0.005$ via $p = \frac{1 + \#\{\mathrm{MI}^* \ge \mathrm{MI}_{\text{obs}}\}}{B + 1}$, plus surrogate `zScore`!), **Harmonic Ratio** (Welch PSD ratio at $2f_\theta, 3f_\theta, 4f_\theta$ vs fundamental $f_\theta$), and a crisp `6 × 8` **Comodulogram** (`fPhase: 4..10 Hz`, `fAmp: 15..55 Hz`).
- **Hero Canvas**:
  - Top panel: `2.0s` zoom window of raw signal $x(t)$ + overlaid filtered high-freq "ghost ripple" & amplitude envelope (highlighting sharp crests where fake bursts lock!).
  - Bottom-left: **18-Bin Phase-Amplitude Distribution** (`[-π, π]` radial/bar chart vs dashed uniform baseline).
  - Bottom-right: **Comodulogram Heatmap** (`f_phase` × `f_amp`).
- **Right Diagnostics**: `Tort MI`, `置换检验 p 值` (displaying exact $p$ with $B=199$ resolution e.g. `0.005` + `z = ...`, crimson alert when `trueGamma === 0 && p < 0.05`!), `谐波畸变比`, `有效高频真实幅值`; lower chart shows **Low-Freq PSD with $f_0, 2f_0, 3f_0, 4f_0$ Harmonic Markers**; CTA: `消除波形尖锐度检验真伪 →`!

### 3.3 Module 02: `src/engine/splice.ts` (`跨试次拼接伪迹与滤波器振铃`)
- **Signal Synthesis** (`4` discontinuous trials × `1.0s` each at `fs = 256 Hz`, total `N = 1024` samples):
  - Each trial $k \in \{1..4\}$ is a clean **$10\text{ Hz}$ alpha sinusoid** + mild noise (`SNR = 20 dB`) with **ZERO true gamma (`> 20 Hz`) activity**, but each trial begins with a random phase jump (`phaseJump` $\in [0, \pi]$) and optional DC/amplitude step (`dcStep` $\in [0, 1.5]$) at seams $t = 1.0\text{s}, 2.0\text{s}, 3.0\text{s}$.
- **Trap vs Fix Comparison**:
  - `mode = 'concat_first'` (**Trap · 先拼接后滤波**): Concatenate all 4 trials into one array → run `zeroPhaseBandpass(25, 55 Hz, order)` and `morletTfr(4..60 Hz, cycles)`. Vertical edge discontinuities at seams ring violently across `25–60 Hz`!
  - `mode = 'trial_first'` (**Fix · 逐试次镜像滤波再拼接**): Run `zeroPhaseBandpass` & `morletTfr` **per 1s trial independently with mirror reflection padding**, then stitch outputs together. Seam ringing drops near zero!
- **Hero Canvas**:
  - Top: Full `4s` waveform with crisp vertical dashed seam markers (`试次接缝 t=1s, 2s, 3s`) + zoomed filtered `[25–55 Hz]` ringing envelope.
  - Bottom: Full **`4–60 Hz` Morlet Time-Frequency Spectrogram (TFR)** vividly exposing vertical broadband ringing towers at every trial seam in Trap mode and disappearing in Fix mode!
- **Right Diagnostics**: `接缝附近 Gamma 功率` vs `试次内部 Gamma 功率` (`Seam / Interior Ratio`, e.g., `+500%+` red badge → `~1.0×` green badge!), `滤波器阶数 / 小波周期数`, lower **Seam Cross-Section Gamma Envelope Profile** across `[-0.25s, +0.25s]` centered on seams, and 1-click CTA `切换为单试次独立滤波 →`.
- **Presets**: (1) `seam_ringing` (`concat_first`, `phaseJump = π`, `dcStep = 0.8`, `cycles = 6`); (2) `ringing_width` (`concat_first`, high filter order / `cycles = 10` illustrating uncertainty principle time-smearing).

### 3.4 Module 03: `src/engine/granger.ts` (`共源混叠造假 Granger 因果 & TRGT`)
- **Signal Synthesis** (`T = 512`, `fs = 200 Hz`, 50-sample burn-in discarded):
  - Latent common oscillatory source $Z_t$: stationary AR(2) process around ~18 Hz.
  - Observed channels:
    - $X_t = \text{mix} \cdot Z_t + \sigma_{eX} \eta_{Xt}$
    - $Y_t = \text{mix} \cdot Z_t + \text{trueCausal} \cdot X_{t-2} + \sigma_{eY} \eta_{Yt}$
  - Asymmetric noise ratio `noiseRatio` $= \sigma_{eY} / \sigma_{eX} \in [1.0, 5.0]$ (default `4.0` in `common_source_trap`!). Because $X$ observes $Z$ with cleaner SNR than $Y$, $X_{t-k}$ helps predict noisy $Y_t$ better than $Y_{t-k}$ helps predict clean $X_t$ — creating **massive spurious directed Granger causality $X \to Y$ even when `trueCausal = 0`**!
- **Exact VAR(p) & Time-Reversed Granger Testing (TRGT, Winkler et al. 2016)**:
  - Fit restricted AR($p$) and unrestricted bivariate VAR($p$) (`p` $\in [2, 8]$, default `4`) via normal equations Cholesky solver.
  - Compute exact log-variance-ratio Granger $F_{X\to Y} = \ln\frac{\mathrm{Var}(\varepsilon_{\text{res},Y})}{\mathrm{Var}(\varepsilon_{\text{full},Y})}$ and exact OLS $F$-test $p$-values (`pXtoY`, `pYtoX`), plus net Granger $\Delta F = F_{X\to Y} - F_{Y\to X}$.
  - Reverse both arrays `[...X].reverse()`, `[...Y].reverse()`, refit VAR($p$), compute **Time-Reversed Net Granger** $\Delta F^{\text{rev}} = F^{\text{rev}}_{X\to Y} - F^{\text{rev}}_{Y\to X}$!
  - **TRGT Decision**: Under genuine causal flow $X \to Y$, reversing time reverses causation ($Y \to X$), so $\Delta F$ and $\Delta F^{\text{rev}}$ have **OPPOSITE SIGNS** ($\Delta F \cdot \Delta F^{\text{rev}} < 0$)! Under common-source SNR asymmetry, the cleaner channel STILL wins after time-reversal, so $\Delta F$ and $\Delta F^{\text{rev}}$ keep the **SAME SIGN**!
- **Hero Canvas**:
  - Top: Clean **Generative vs Inferred Graph Schematic** (showing true hidden $Z \to X, Y$ vs apparent $X \to Y$) alongside synced `0.8s` waveforms of $(X_t, Y_t)$.
  - Bottom: **Forward vs Time-Reversed Granger Comparison Chart** (`F_{X→Y}`, `F_{Y→X}`, `ΔF 原始`, `ΔF 时间反转`) with vivid TRGT verdict banner!
- **Presets**:
  1. `common_source_trap` (Default for Module 03: `commonMix = 0.90, noiseRatio = 4.0, trueCausal = 0.0`, curated seed where $F_{X\to Y}$ has $p < 0.001$ AND $\Delta F > 0, \Delta F^{\text{rev}} > 0$ same sign!).
  2. `true_directed_flow` (`commonMix = 0.0, noiseRatio = 1.0, trueCausal = 0.55`, showing genuine causal flow where $\Delta F > 0.15$ and $\Delta F^{\text{rev}} < -0.15$ cleanly flip sign!).

### 3.5 Module 04: `src/engine/irasa.ts` (`1/f 非周期斜率变化伪装频段功率上升 · IRASA`)
- **Signal Synthesis** (`N = 2048`, `fs = 256 Hz`):
  - Two conditions (`Condition A` steep $\chi_A = 2.1$ vs `Condition B` flatter $\chi_B = 1.3$):
    - Synthesize pink/aperiodic background via exact FFT amplitude shaping ($|X_k| \propto f_k^{-\chi/2}$ with random phase), normalized to matched low-frequency anchor or comparable broadband scale around pivot $f_{\text{pivot}} = 4\text{ Hz}$ so flattening $\chi$ dramatically lifts high-frequency `[30–60 Hz]` broadband power!
    - Add identical genuine narrowband oscillations in BOTH conditions: `alphaAmp` (at $10\text{ Hz}$, default `0.45`) and `gammaAmp` (at $42\text{ Hz}$, default `0.00`).
- **Authentic IRASA (Wen & Liu 2016)**:
  - For $h \in \{1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9\}$:
    - Upsample signal to length $\lfloor h N \rfloor$ via `lanczosResample` → treated at nominal $f_s$, compute Welch PSD (`winLen = 256, nfft = 512`) → $S_h(f)$.
    - Apply zero-phase anti-alias lowpass at $0.45 f_s / h$, downsample to length $\lfloor N / h \rfloor$ via `lanczosResample` → treated at nominal $f_s$, compute Welch PSD (`winLen = 256, nfft = 512`) → $S_{1/h}(f)$.
    - Geometric mean $G_h(f) = \sqrt{S_h(f) \cdot S_{1/h}(f)}$ at each frequency bin $f \in [2, 55]\text{ Hz}$.
  - Pointwise **median across all 9 $h$-factors** gives `aperiodicPsd(f)`!
  - `oscillatoryPsd(f) = mixPsd(f) - aperiodicPsd(f)`.
  - Fit log-log OLS slope $\hat{\chi}$ on `aperiodicPsd` over $[4, 50]\text{ Hz}$!
  - Compute **Raw Gamma Power Change** (`B vs A` over `[30, 55] Hz` on total PSD) vs **IRASA Oscillatory Gamma Change** (`B vs A` over `[30, 55] Hz` on $S_{\text{osc}}$)!
- **Hero Canvas**:
  - Top: **Log-Log Power Spectrum (`2–60 Hz`)** with shaded `α (8–12 Hz)` and `γ (30–55 Hz)` bands, plotting Cond A & Cond B raw spectra + dashed IRASA $1/f$ aperiodic fits!
  - Bottom: **IRASA Separated Oscillatory Spectrum ($S_{\text{osc}}(f)$)** proving both conditions share the exact same $10\text{ Hz}$ alpha peak and ~0 gamma!
- **Right Diagnostics**: `原始 Gamma 功率变化` (`+150%+` crimson false-alarm!) vs `IRASA 剥离后振荡 Gamma 变化` (`~0%` emerald calibrated!), estimated slopes $\hat{\chi}_A, \hat{\chi}_B$, lower bar chart comparing Band Powers ($\alpha / \beta / \gamma$) Raw vs IRASA, and 1-click CTA `高亮对比剥离 1/f 前后差异 →` (or toggle `gammaAmp` / `slopeDelta`).
- **Presets**:
  1. `slope_tilt_trap` (Default for Module 04: $\chi_A = 2.1, \chi_B = 1.3$, `alphaAmp = 0.45, gammaAmp = 0.00` — massive raw gamma illusion with zero true gamma oscillation!).
  2. `true_gamma_plus_tilt` ($\chi_A = 2.1, \chi_B = 1.4$, `alphaAmp = 0.40, gammaAmp = 0.45` — showing IRASA preserving a true $42\text{ Hz}$ oscillatory peak!).

---

## 4. Mandatory Quality & Verification Gates (`labs/neural-signal/`)

1. `npx tsc --noEmit` exits `0`.
2. `npm run test` (Vitest) passes **100%** across 4 suites (`dsp.test.ts`, `pac.test.ts`, `granger.test.ts`, `irasa.test.ts`):
   - `dsp.test.ts`: FFT/IFFT roundtrip & Parseval `< 1e-11`; analytic Hilbert amplitude `1.0 ± 1e-2` & linear phase; zero-phase bandpass out-of-band attenuation `> 25 dB` & peak lag `0`; Morlet TFR peaks within `±1 Hz` of `f0`.
   - `pac.test.ts`: Pure symmetric sinusoid `MI < 0.003` (`pValue > 0.10`); asymmetric sharp wave (`trueGamma = 0`, `asymmetry = 0.75`) produces spurious `MI > 0.012`, `zScore > 3.0`, & `pValue <= 0.01` (`B = 199` block-shuffled surrogates); true coupled theta-gamma (`trueGamma = 0.80`, `asymmetry = 0`) yields significant `MI > 0.02`, `zScore > 4.0`, & `pValue <= 0.01`; `splice` trap mode produces strictly higher seam-to-interior gamma power ratio (`> 3.0×`) than single-trial mirror-padded fix (`< 1.5×`).
   - `granger.test.ts`: Independent white noise yields `pXtoY > 0.05` & `pYtoX > 0.05`; true directed VAR coupling gives `F_{X->Y} > 0.15, p < 0.001` AND **TRGT sign flip** (`netForward > 0.10 && netReversed < -0.10`); common-source + asymmetric SNR (`trueCausal = 0`) yields spurious `F_{X->Y} > 0.06, p < 0.01` AND **TRGT same sign** (`netForward > 0 && netReversed > 0`).
   - `irasa.test.ts`: Pure $1/f^\chi$ signal recovers IRASA slope within `±0.25` for $\chi \in \{1.3, 2.1\}$; added $10\text{ Hz}$ alpha peak appears cleanly in $S_{\text{osc}}$ near `10 Hz`; slope change `2.1 -> 1.3` with `gammaAmp = 0` produces raw `[30, 55] Hz` gamma surge `> +80%` while IRASA oscillatory gamma residual remains near zero (`|oscGammaChangePct| < 25%` or tiny compared to raw surge!).
3. `npm run build` exits `0` producing self-contained `dist/index.html`.
4. `npm run test:ui` (`scripts/verify-ui.mjs`) passes offline via local Chrome/Edge with 0 errors, 0 external HTTP, 0 overflow at `1440×900` & `1280×800`, 52px/40px masthead, 1-click CTAs verified, and 6 screenshots in `labs/neural-signal/.qa/`:
   - `pac-trap-1440.png`
   - `splice-tfr-1440.png`
   - `granger-trgt-1440.png`
   - `irasa-light-1440.png`
   - `irasa-dark-1440.png`
   - `pac-trap-1280.png`
