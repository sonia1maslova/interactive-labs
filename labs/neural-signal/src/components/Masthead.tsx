import { type Id, ids, info } from '../lab';

interface Props {
  id: Id;
  embed: boolean;
  dark: boolean;
  present: boolean;
  onSelect: (id: Id) => void;
  onTheme: () => void;
  onPresent: () => void;
  onFormula: () => void;
}
export function Masthead({
  id,
  embed,
  dark,
  present,
  onSelect,
  onTheme,
  onPresent,
  onFormula,
}: Props) {
  return (
    <header className="masthead">
      <div className="brand">
        {window.location.protocol !== 'file:' && !embed && (
          <a className="hub-back" href="../">
            ← 总览
          </a>
        )}
        <svg aria-hidden="true" width="32" height="28" viewBox="0 0 34 28">
          <path
            d="M1 15h5l2-3 3 9 3-19 4 24 3-19 3 12 3-6 2 2h4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
        <div>
          <strong>神经信号处理与统计陷阱实验室</strong>
          <small>Neural Signal Atlas</small>
        </div>
      </div>
      <nav aria-label="实验模块">
        {ids.map((v, i) => (
          <button key={v} aria-current={id === v ? 'page' : undefined} onClick={() => onSelect(v)}>
            <span>0{i + 1}</span> {info[v].tab}
          </button>
        ))}
      </nav>
      <div className="tools">
        <button onClick={onFormula}>ƒ 原理总览</button>
        <button onClick={onPresent} aria-pressed={present} title="切换演示布局（P）">
          {present ? '退出录屏' : '录屏'} <kbd>P</kbd>
        </button>
        <button
          onClick={onTheme}
          aria-label={dark ? '切换为浅色' : '切换为深色'}
          title="切换主题（T）"
        >
          {dark ? '☀' : '☾'}
        </button>
      </div>
    </header>
  );
}
