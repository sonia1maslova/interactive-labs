import { presetNames } from '../engine/presets';
import type { PresetId } from '../engine/types';
import type { Theme } from '../render/colormap';
export function Masthead({
  activePreset,
  theme,
  select,
  toggle,
  open,
}: {
  activePreset: PresetId | null;
  theme: Theme;
  select: (id: PresetId) => void;
  toggle: () => void;
  open: () => void;
}) {
  return (
    <header className="masthead">
      <div className="brand">
        {typeof window !== 'undefined' &&
          window.location.protocol !== 'file:' &&
          new URLSearchParams(window.location.search).get('embed') !== '1' && (
            <a className="hub-back" href="../" title="返回全部实验室">
              ← 总览
            </a>
          )}
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="1.35" transform="rotate(-38 16 16)">
            <ellipse cx="16" cy="16" rx="15" ry="9" />
            <ellipse cx="16" cy="16" rx="11.2" ry="6.4" />
            <ellipse cx="16" cy="16" rx="7.3" ry="3.8" />
            <ellipse cx="16" cy="16" rx="3.2" ry="1.5" />
          </g>
        </svg>
        <h1>贝叶斯 MCMC 采样器实验室</h1>
        <i className="brand-sub">Atlas</i>
      </div>
      <nav aria-label="教学预设">
        {(Object.entries(presetNames) as [PresetId, string][]).map(([id, name]) => (
          <button key={id} aria-pressed={activePreset === id} onClick={() => select(id)}>
            {name}
          </button>
        ))}
      </nav>
      <div className="mast-actions">
        <button onClick={open}>
          <span className="book-icon" aria-hidden="true">
            ƒ
          </span>{' '}
          公式与原理
        </button>
        <button
          className="theme-btn"
          aria-label={theme === 'light' ? '切换暗夜投影' : '切换宣纸墨青'}
          onClick={toggle}
        >
          {theme === 'light' ? '☾' : '☀'}
        </button>
      </div>
    </header>
  );
}
