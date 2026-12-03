import type { ModuleId } from '../engine/types';
export const modules: { id: ModuleId; num: string; name: string }[] = [
  { id: 'lmm', num: '01', name: '嵌套 · LMM' },
  { id: 'spatial', num: '02', name: '空间 · Spin & Moran' },
  { id: 'temporal', num: '03', name: '时间 · AR(1) 预白化' },
];
interface Props {
  module: ModuleId;
  dark: boolean;
  embed: boolean;
  present: boolean;
  onModule: (id: ModuleId) => void;
  onTheme: () => void;
  onPresent: () => void;
  onFormula: () => void;
}
export function Masthead({
  module,
  dark,
  embed,
  present,
  onModule,
  onTheme,
  onPresent,
  onFormula,
}: Props) {
  return (
    <header className="masthead">
      <div className="identity">
        {window.location.protocol !== 'file:' && !embed && (
          <a className="hub-back" href="../">
            ← 总览
          </a>
        )}
        <span className="mark" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        <h1>
          非独立性与伪重复实验室 <em>Atlas</em>
        </h1>
      </div>
      <nav aria-label="实验模块">
        {modules.map((m) => (
          <button key={m.id} aria-pressed={module === m.id} onClick={() => onModule(m.id)}>
            <small>{m.num}</small>
            {m.name}
          </button>
        ))}
      </nav>
      <div className="mast-actions">
        <button onClick={onFormula}>
          <b>ƒ</b> 统一框架
        </button>
        <button aria-pressed={present} onClick={onPresent}>
          {present ? '退出录屏' : '录屏'} <kbd>P</kbd>
        </button>
        <button
          className="theme-btn"
          aria-label={dark ? '切换宣纸墨青' : '切换暗夜投影'}
          onClick={onTheme}
        >
          {dark ? '☀' : '☾'}
        </button>
      </div>
    </header>
  );
}
