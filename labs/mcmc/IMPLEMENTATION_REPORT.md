# 贝叶斯 MCMC 采样器实验室交付报告

[打开离线实验室](dist/index.html) · [查看设计规格](DESIGN_SPEC.md)

发布时复制整个 `dist` 文件夹。在本机可直接打开 `index.html`。在网站中可将同一目录挂在任意子路径，或将入口作为 iframe 的 `src`。例如，`index.html?preset=funnel&param=ncp&view=original&theme=dark&embed=1&tab=energy` 会直接展示原始空间中的非中心化漏斗和能量诊断。另可用 `burst` 指定启动时每条链运行的步数。

## 验收结果

环境为 Windows、Node.js 24.13.0、npm 11.6.2、Vitest 3.2.4 和 Vite 6.4.1。

| 命令 | 结果 |
| --- | --- |
| `npx tsc --noEmit` | 退出码 0，未报告类型错误 |
| `npm run test` | 退出码 0，4 个套件、41 项测试全部通过 |
| `npm run build` | 退出码 0，58 个模块参与转换，最终一次 Vite 构建耗时 1.58 秒 |
| `npm run test:ui` | 本机 Chromium 验收离线文件、嵌入页、桌面尺寸及交互 |

| 测试套件 | 通过 | 检查内容 |
| --- | ---: | --- |
| targets.test.ts | 19 | 七种目标配置各 16 个内点的梯度、边际密度归一化、宽尾积分参考值、回归共轭后验、漏斗雅可比和切片更新的条件二阶矩 |
| leapfrog.test.ts | 4 | 相关高斯和香蕉形分布连续 25 步的时间反演、全局二阶能量误差和质量适配的方差收缩 |
| samplers.test.ts | 11 | 四种采样器的均值、方差和相关系数，随机流复现，逐链重启，NUTS 树、掉头和预热，发散对照，坐标空间切换 |
| diagnostics.test.ts | 7 | 秩与折叠秩、奇数链长、并列秩、Bulk/Tail-ESS、自相关和 E-BFMI |

固定诊断基准采用 3 条各 43 次取值的链，含并列值。参考计算的秩归一化 Split-R̂ 为 1.0544052112，Bulk-ESS 为 90.75054969，Tail-ESS 为 97.94149254。三项均通过数值对照。参考计算使用原作者实现中的诊断函数。[ArviZ 0.21.0 诊断源码](https://github.com/arviz-devs/arviz/blob/v0.21.0/arviz/stats/diagnostics.py)

## 预设与对照

下表记录本机 Chromium 打开生产入口时的实测值。预热后样本数是所有链之和。R̂ 取两维的较大值，Bulk-ESS 取较小值，表内 ESS 与界面一样取整。

| 预设 | 预热后样本数 | Split-R̂ | Bulk-ESS | 接受率 | 预热后发散 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 峡谷漫步 | 320 | 2.026 | 3 | 63.4% | 0 |
| 步长爆炸 | 160 | 4.619 | 2 | 0.6% | 159 |
| 漏斗魔咒（CP） | 360 | 1.028 | 44 | 78.7% | 12 |
| 双峰困陷 | 560 | 1.603 | 7 | 64.5% | 0 |
| 交互回归 | 320 | 1.031 | 65 | 94.3% | 0 |

- 爆炸预设使用种子 218。它保留一次接受的转移，使首屏 ACF 和两种 ESS 均可计算。浏览器内将步长从 0.70 降到 0.16 后，发散从 159 次降到 0 次。
- 漏斗的两种参数化均使用种子 8、两条链、每链 180 次预热和 180 次预热后采样。Chromium 中 CP 与 NCP 分别发散 12 和 0 次。Node 单独运行相同配置时分别为 25 和 0 次，NCP 的尺度变量样本标准差为 2.496，理论值为 2.5。复现测试比较同一运行时中的完整轨迹。
- 其余预设默认种子为 42。回归采用初始步长 0.12，同时启用步长和对角质量适配。峡谷的 Node 对照中，切换至 NUTS 后，较小的两维 Bulk-ESS 从 2.84 升至 55.27。

## 布局与离线交互

五个预设均在 1440 × 900 和 1280 × 800 下逐一测量。桌面页眉高 52 像素，两侧栏分别宽 276 和 364 像素。页面和侧栏均无滚动溢出。顶部边际图左右边缘与主图一致，右侧边际图上下边缘与主图一致，四项实测偏差均为 0 像素。播放栏与坐标刻度之间保留了正间距。另检查了 390 像素窄屏宽度。

浏览器验收覆盖断网后的磁盘直开、相对子路径内的真实 iframe、40 像素嵌入页眉、主题、公式弹窗、单步、连续播放、批量推进、切换预设、坐标悬停、单链重新初始化、CP/NCP 与显示空间切换，以及回归点的拖动、增删、数量上下限、中心化和重置。文件直开验收中，HTTP 与 HTTPS 请求数为 0。iframe 测试由本地拦截器提供真实构建文件。

## 发布文件

| 文件 | 字节 |
| --- | ---: |
| [dist/index.html](dist/index.html) | 548 |
| [应用脚本](dist/assets/index-DpIl282v.js) | 251,426 |
| [KaTeX 脚本](dist/assets/katex-0.16.25.min.js) | 276,654 |
| [样式与 20 个内嵌 WOFF2 字体](dist/assets/style-CBattDPR.css) | 386,481 |
| [第三方许可](dist/assets/licenses.txt) | 4,409 |
| **合计** | **919,518** |

## 其他新增文件

| 用途 | 文件 |
| --- | --- |
| 工程入口与配置 | [index.html](index.html)、[package.json](package.json)、[package-lock.json](package-lock.json)、[tsconfig.json](tsconfig.json)、[vite.config.ts](vite.config.ts)、[vitest.config.ts](vitest.config.ts)、[.npmrc](.npmrc)、[.gitignore](.gitignore) |
| 应用入口 | [main.tsx](src/main.tsx)、[App.tsx](src/App.tsx) |
| 分布与数值引擎 | [types.ts](src/engine/types.ts)、[rng.ts](src/engine/rng.ts)、[mathUtils.ts](src/engine/mathUtils.ts)、[targets.ts](src/engine/targets.ts)、[leapfrog.ts](src/engine/leapfrog.ts)、[adaptation.ts](src/engine/adaptation.ts)、[diagnostics.ts](src/engine/diagnostics.ts)、[runner.ts](src/engine/runner.ts)、[presets.ts](src/engine/presets.ts) |
| 采样器 | [index.ts](src/engine/samplers/index.ts)、[rwmh.ts](src/engine/samplers/rwmh.ts)、[gibbs.ts](src/engine/samplers/gibbs.ts)、[hmc.ts](src/engine/samplers/hmc.ts)、[nuts.ts](src/engine/samplers/nuts.ts) |
| 绘图 | [colormap.ts](src/render/colormap.ts)、[contours.ts](src/render/contours.ts)、[kde.ts](src/render/kde.ts) |
| 界面组件 | [Masthead.tsx](src/components/Masthead.tsx)、[ControlRail.tsx](src/components/ControlRail.tsx)、[JointStage.tsx](src/components/JointStage.tsx)、[DiagnosticsPanel.tsx](src/components/DiagnosticsPanel.tsx)、[ChartSvg.tsx](src/components/ChartSvg.tsx)、[TraceChart.tsx](src/components/TraceChart.tsx)、[AcfChart.tsx](src/components/AcfChart.tsx)、[EnergyChart.tsx](src/components/EnergyChart.tsx)、[RegressionDataCard.tsx](src/components/RegressionDataCard.tsx)、[InsightCard.tsx](src/components/InsightCard.tsx)、[FormulaModal.tsx](src/components/FormulaModal.tsx)、[MathFormula.tsx](src/components/MathFormula.tsx) |
| 样式 | [tokens.css](src/styles/tokens.css)、[global.css](src/styles/global.css) |
| 数值测试 | [targets.test.ts](src/__tests__/targets.test.ts)、[leapfrog.test.ts](src/__tests__/leapfrog.test.ts)、[samplers.test.ts](src/__tests__/samplers.test.ts)、[diagnostics.test.ts](src/__tests__/diagnostics.test.ts) |
| 浏览器验收 | [verify-ui.mjs](scripts/verify-ui.mjs) |
| 验收截图 | [canyon-1440.png](.qa/canyon-1440.png)、[regression-1280.png](.qa/regression-1280.png)、[funnel-dark.png](.qa/funnel-dark.png) |
| 交付记录 | [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md) |

npm 安装的第三方依赖及工具缓存位于 `node_modules/`，锁定版本见 [package-lock.json](package-lock.json)。
