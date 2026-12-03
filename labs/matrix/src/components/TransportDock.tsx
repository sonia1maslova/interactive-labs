import { type Preset } from '../modules/presets';
import { Icon } from './Icons';

interface Props {
  t: number;
  playing: boolean;
  speed: number;
  present: boolean;
  idle: boolean;
  hud: boolean;
  stops: string[];
  presets: Preset[];
  selected: string;
  play: () => void;
  reset: () => void;
  seek: (t: number) => void;
  changeSpeed: () => void;
  choose: (p: Preset) => void;
  exit: () => void;
  toggleHud: () => void;
}
export function TransportDock(p: Props) {
  return (
    <div
      className={'dock' + (p.present ? ' floating' : '') + (p.idle ? ' resting' : '')}
      aria-label="时间轴控制"
    >
      <button
        className="play"
        onClick={p.play}
        aria-label={p.playing ? '暂停' : '播放'}
        title="空格 播放或暂停"
      >
        <Icon name={p.playing ? 'pause' : 'play'} size={15} />
      </button>
      <button
        className="dock-icon"
        onClick={p.reset}
        title="重置到起点 (R)"
        aria-label="重置到起点"
      >
        <Icon name="reset" />
      </button>
      <div className="timeline">
        <input
          type="range"
          aria-label="时间轴进度"
          min="0"
          max="1"
          step=".001"
          value={p.t}
          style={{ '--progress': 100 * p.t + '%' } as React.CSSProperties}
          onChange={(e) => p.seek(+e.target.value)}
        />
        <div className="stops">
          {p.stops.map((x, i) => (
            <button key={i} onClick={() => p.seek(i / (p.stops.length - 1))}>
              {x}
            </button>
          ))}
        </div>
      </div>
      <output className="time-value">{p.t.toFixed(2)}</output>
      <button className="speed" aria-label="切换播放速度" onClick={p.changeSpeed}>
        {p.speed}×
      </button>
      {p.present && (
        <>
          <div className="preset-dots">
            {p.presets.map((v) => (
              <button
                key={v.id}
                className={p.selected === v.id ? 'active' : ''}
                onClick={() => p.choose(v)}
                title={v.name}
                aria-label={v.name}
              />
            ))}
          </div>
          <button
            className="dock-icon"
            title="显示或隐藏画布信息"
            aria-pressed={p.hud}
            onClick={p.toggleHud}
          >
            <Icon name={p.hud ? 'eye' : 'hidden'} />
          </button>
          <button className="exit" onClick={p.exit}>
            <Icon name="exit" />
            退出录屏 <kbd>Esc</kbd>
          </button>
        </>
      )}
    </div>
  );
}
