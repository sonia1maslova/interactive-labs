export const modules = {
  entropy: '熵与 KL 非对称',
  jeffreys: 'Jeffreys 不变性',
  conjugate: '共轭逐样本更新',
};
export type Module = keyof typeof modules;
interface Props {
  module: Module;
  change: (m: Module) => void;
  embed: boolean;
  dark: boolean;
  present: boolean;
  theme: () => void;
  presentation: () => void;
  formula: () => void;
}
export function Masthead({
  module,
  change,
  embed,
  dark,
  present,
  theme,
  presentation,
  formula,
}: Props) {
  return (
    <header className="masthead">
      <div className="brand">
        {window.location.protocol !== 'file:' && !embed && (
          <a className="hub-back" href="../">
            ← 总览
          </a>
        )}
        <svg className="emblem" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path d="M3 24C3 17 9 5 18 5c8 0 15 13 15 19s-7 8-15 7S3 30 3 24Z" />
          <path d="M8 23c0-5 5-13 10-13s10 8 10 13-5 5-10 5-10-1-10-5Z" />
          <path d="M13 22c0-3 2-7 5-7s5 4 5 7-3 3-5 3-5 0-5-3Z" />
        </svg>
        <div>
          <h1>信息论与贝叶斯先验沙盒</h1>
          <span className="atlas">Prior &amp; Info Atlas</span>
        </div>
      </div>
      <nav aria-label="实验模块">
        {(Object.keys(modules) as Module[]).map((m, i) => (
          <button key={m} aria-pressed={m === module} onClick={() => change(m)}>
            <small>0{i + 1}</small>
            {modules[m]}
          </button>
        ))}
      </nav>
      <div className="head-actions">
        <button onClick={formula}>ƒ 公式原理</button>
        <button aria-pressed={present} onClick={presentation}>
          {present ? '退出' : '录屏'} <kbd>P</kbd>
        </button>
        <button aria-label="切换主题" title="切换主题 (T)" onClick={theme}>
          {dark ? '☀' : '☾'}
        </button>
      </div>
    </header>
  );
}
