import { type ModuleId, moduleIds, moduleNames } from '../modules/types';
import { type Theme } from '../render/themePalette';
import { Icon, Mark } from './Icons';
export function Header({
  module,
  theme,
  choose,
  toggleTheme,
  present,
}: {
  module: ModuleId;
  theme: Theme;
  choose: (m: ModuleId) => void;
  toggleTheme: () => void;
  present: () => void;
}) {
  return (
    <header>
      <div className="brand">
        {typeof window !== 'undefined' &&
          window.location.protocol !== 'file:' &&
          new URLSearchParams(window.location.search).get('embed') !== '1' && (
            <a className="hub-back" href="../" title="返回全部实验室">
              ← 总览
            </a>
          )}
        <Mark />
        <div>
          <strong>矩阵几何实验室</strong>
          <small>LINEAR ALGEBRA LAB</small>
        </div>
      </div>
      <nav aria-label="实验模块">
        {moduleIds.map((m, i) => (
          <button
            aria-current={m === module ? 'page' : undefined}
            key={m}
            onClick={() => choose(m)}
            title={moduleNames[m] + ' (' + (i + 1) + ')'}
          >
            <span>{'0' + (i + 1)}</span>
            {moduleNames[m]}
          </button>
        ))}
      </nav>
      <div className="header-actions">
        <button onClick={toggleTheme} title="切换主题 (T)">
          <Icon name={theme === 'ivory' ? 'sun' : 'moon'} />
          {theme === 'ivory' ? '象牙' : '曜石'}
        </button>
        <button onClick={present} title="录屏纯净模式 (P)">
          <Icon name="record" />
          录屏
        </button>
      </div>
    </header>
  );
}
