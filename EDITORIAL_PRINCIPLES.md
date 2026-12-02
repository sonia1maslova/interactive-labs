# Interactive Atlas Editorial & Engineering Constitution

> **Scope**: Authoritative design, pedagogical, and mathematical principles governing all multi-page interactive tracks (`tracks/*`) and focused laboratories (`labs/*`) in `interactive-labs`.

---

## The Four Non-Negotiable Priorities (In Order)

### 1. Mathematical & Statistical Rigor (准确第一)
- Every mathematical algorithm, numerical solver, statistical test, and simulation **must run genuinely from scratch** in pure TypeScript under `src/engine/` (zero React/DOM dependencies, zero hardcoded fake outcomes).
- Every numerical module must be backed by deterministic **Vitest** unit and calibration tests asserting exact identities, convergence bounds, KKT conditions, orthogonality, or Monte Carlo error control.
- Explicit assumptions and failure boundaries (e.g., collinearity limits, independence assumptions, boundary conditions) must be stated clearly in prose rather than hidden.

### 2. Progressive Cognitive Flow — Zero Leaps (尊重思维的逐步性)
- Never dump advanced results without building the exact mental bridge first.
- Every multi-page Track (`tracks/*`) follows a strict dependency ladder from concrete visual intuition to formal geometry and domain applications.
- Every single chapter page follows a calm **4-Beat Narrative Choreography**:
  1. **直觉引子**：用日常经验或神经科学真实数据问题引出这一页唯一要回答的问题；
  2. **先看后算的动态舞台**：1 个高清 60fps 交互图件，先让眼睛看到变化，再配上 2–3 条可点击的「分步试试看」引导微步；
  3. **数学如何写下这个直觉**：1 个精简的 KaTeX 公式，并用**色标徽章**把公式里的每一项和画布上的图形颜色一一对应；
  4. **一句话带走 & 为什么进入下一节**：明确承上启下，顺滑过渡到下一章。

### 3. Single-Concept Focus & Anti-Overload (每页聚焦单一概念 · 用户友好)
- **No Crowded Dashboards in Reading Tracks**: Use a serene single reading column (`max-width: 820px`) paired with a clean collapsible chapter sidebar (`248px`, mobile drawer below `1024px`).
- **One Page = One Core Question**: Never cram 3 unrelated models onto one screen. If two concepts need different visual setups, give them sequential pages.
- **1–3 Controls per Figure**: Keep only the 1–3 sliders/toggles that directly drive the page's core insight.

### 4. Publication-Grade Aesthetics & 60fps Motion (出版级美观与动态表现力)
- **Unified Visual System**: Archival Paper & Ink (`light`: `#F7F4EE`, `#FCFBF8`, `#EFECE4`, `#18222F`, `#155E75`, `#C97A16`, `#D63B2F`, `#1F8A5B`) and Observatory Slate (`dark`: `#11161D`, `#181F29`, `#212A36`, `#EDF1F5`, `#38BDF8`, `#F59E0B`, `#FB5A4E`, `#34D399`), sharing `localStorage` key `'interactive-labs-theme'` and `T` shortcut across the entire site.
- **60fps Physical Motion**: Eased transitions, live draggable vectors/handles, continuous dynamical flows, and responsive Retina canvas rendering.
- **100% Offline-Safe**: Locally bundled `katex` (`font-display: swap`), system-safe CJK/serif/mono font stacks (`tabular-nums` for all numbers), classic IIFE Vite build (`base: './'`) that works identically via `file://` and GitHub Pages.
