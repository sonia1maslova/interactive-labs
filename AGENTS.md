# 项目工作规范

`portal/` 是图集入口，目录数据在 `portal/src/data/`。`tracks/*` 是独立交互读本，`labs/*` 是独立实验室。每个读本和实验室各自安装依赖、测试和构建。`scripts/` 负责组装站点、截图和浏览器验收。

数学计算放在各包的 `src/engine/`，使用纯 TypeScript，保持与 React、DOM 和 Canvas 无关。重构时保留数值计算顺序、导出接口、页面结构和交互行为。

使用两个空格缩进，软行宽 100。一行写一条语句，每个变量独立声明，控制流使用花括号，CSS 属性分行。变量名表达用途，数学公式可以沿用通行符号。优先使用早返回。注释说明数值边界、坐标变换等不直观的原因。

使用 Node.js 24，在根目录运行：

- `npm run format` 格式化四个源码目录。
- `npm run check` 检查格式和静态规则。
- `npm run test:all` 运行全部实验室和读本测试。
- `npm run build` 将门户、实验室和读本组装到 `dist/`。
- `npm run verify:hub` 使用本机 Chrome 或 Edge 验证已构建站点的导航、主题和布局。
