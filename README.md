# 科研数学与方法直觉实验室 · Interactive Labs Atlas

从一个研究问题进入实验室，改变参数并观察结果。图集收录四本逐章交互读本和五个独立实验室。[打开图集 / Open the atlas](https://sonia1maslova.github.io/interactive-labs/)

Explore sampling, linear transformations, dependence, information theory and neural signals through interactive experiments. Filter the catalogue by status or field, or follow a preset link directly into a lab. Press **T** to switch the portal theme.

## 基础交互专题 / Foundations Interactive Tracks

每本读本有七章，可以按顺序学习，也可以从门户直接进入某一章。

| 专题 | 读本 |
| --- | --- |
| I | [线性代数、矩阵分解与高维几何](https://sonia1maslova.github.io/interactive-labs/tracks/linear-algebra/) |
| II | [概率论、信息论与贝叶斯推断](https://sonia1maslova.github.io/interactive-labs/tracks/bayesian-info/) |
| III | [统计推断、实验设计与因果图](https://sonia1maslova.github.io/interactive-labs/tracks/statistical-inference/) |
| IV | [信号处理、频谱与神经动力学](https://sonia1maslova.github.io/interactive-labs/tracks/signal-dynamics/) |

专题与实验台共用数学准确性、教学顺序和视觉设计规范。[编辑与工程原则](./EDITORIAL_PRINCIPLES.md)

## 独立实验室 / Standalone Labs

| 编号 | 实验室 |
| --- | --- |
| 01 | [贝叶斯 MCMC 采样器实验室](https://sonia1maslova.github.io/interactive-labs/mcmc/) |
| 02 | [矩阵与线性代数几何实验室](https://sonia1maslova.github.io/interactive-labs/matrix/) |
| 03 | [非独立性与伪重复实验室](https://sonia1maslova.github.io/interactive-labs/dependence/) |
| 04 | [信息论与贝叶斯先验沙盘](https://sonia1maslova.github.io/interactive-labs/info-prior/) |
| 05 | [神经信号处理与统计陷阱实验室](https://sonia1maslova.github.io/interactive-labs/neural-signal/) |

## 本地运行 / Local use

使用 Node.js 24。在仓库根目录执行以下命令。Install each package once, then test and build the static site.

```sh
npm install --no-audit --no-fund
npm --prefix portal install --no-audit --no-fund
npm --prefix labs/mcmc install --no-audit --no-fund
npm --prefix labs/matrix install --no-audit --no-fund
npm --prefix labs/dependence install --no-audit --no-fund
npm --prefix labs/info-prior install --no-audit --no-fund
npm --prefix labs/neural-signal install --no-audit --no-fund
npm --prefix tracks/linear-algebra install --no-audit --no-fund
npm --prefix tracks/bayesian-info install --no-audit --no-fund
npm --prefix tracks/statistical-inference install --no-audit --no-fund
npm --prefix tracks/signal-dynamics install --no-audit --no-fund
npm run test:all
npm run build
npm run verify:hub
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

在浏览器打开 `http://127.0.0.1:8000/`。The built site uses local assets and runs without an internet connection. To test Track I alone, run `npm --prefix tracks/linear-algebra test`. For portal-only development, use `npm --prefix portal run dev`.

## 结构 / Architecture

| 路径 / Path | 用途 / Role |
| --- | --- |
| `portal/src/data/labs.ts` | 目录内容、上线状态、预设入口 / Catalogue entries, status and preset links |
| `portal/public/previews/` | 1440 × 900 实机截图 / Captured track and lab previews |
| `portal/src/data/tracks.ts` | 专题状态、章节跳转与配套实验台 |
| `tracks/<id>/` | 独立安装、测试与构建的多章交互读本 |
| `labs/<id>/` | 独立安装、测试与构建的实验室 / Self-contained lab package |
| `scripts/` | 组装站点、截图与浏览器检查 / Packaging, capture and browser checks |
| `dist/` | 门户位于根目录，每个实验室有独立子目录 / Deployable Pages artifact |

更新预览时先构建实验室与专题，再运行 `npm run capture:previews` 和 `npm run build`。截图与验收使用本机 Chrome 或 Edge，可通过 `CHROME_PATH` 指定浏览器。浏览器验收会在 `.qa/` 中保存明暗两套门户截图。

To build a subset, use `npm run build -- --labs=mcmc,matrix` for labs, `npm run build -- --tracks=linear-algebra` for a track, or `npm run build -- --skip=dependence` for all other entries. The same selection flags work for preview capture. A partial build keeps the full catalogue and packages only the selected packages. Combine `--labs=` and `--tracks=` to include both kinds.

新增实验室时，在 `labs/` 下添加软件包，在门户注册表中填写入口与研究问题，并同步更新截图预设、测试和部署清单。Each lab has its own release directory, so exhibits can be split or merged as research questions evolve. GitHub Actions tests all five labs and all four tracks and deploys the static build on pushes to main or manual dispatch.
