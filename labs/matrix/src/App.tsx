import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { Icon } from './components/Icons';
import { InteractiveCanvas } from './components/InteractiveCanvas';
import { MathFormula } from './components/MathFormula';
import { Spectrum } from './components/Spectrum';
import { TransportDock } from './components/TransportDock';
import { clamp, lerp, smootherstep } from './math/easing';
import { col, dot, mix2, scale, sub, transformAt, unit, type Vec2 } from './math/mat2';
import { mix3 } from './math/mat3';
import { cloudData } from './modules/cloud';
import { EigenPanel } from './modules/EigenPanel';
import { Segments } from './modules/PanelParts';
import { Pca3dPanel } from './modules/Pca3dPanel';
import { ProjectionQrPanel } from './modules/ProjectionQrPanel';
import { defaultSub, initialScene, type Preset, presets } from './modules/presets';
import { SvdPanel } from './modules/SvdPanel';
import { stageInfo } from './modules/stageInfo';
import { TransformPanel } from './modules/TransformPanel';
import {
  type CloudParams,
  type ModuleId,
  moduleIds,
  moduleNames,
  type Scene,
  type Sub,
} from './modules/types';

const panels = {
  transform: TransformPanel,
  svd: SvdPanel,
  eigen: EigenPanel,
  projection: ProjectionQrPanel,
  pca3d: Pca3dPanel,
};
const query = () =>
  new URLSearchParams(
    location.protocol === 'file:' && location.hash.startsWith('#?')
      ? location.hash.slice(2)
      : location.search,
  );
const getInitial = () => initialScene(query());
export default function App() {
  const [s, update] = useState(getInitial);
  const [present, setPresent] = useState(() => query().get('present') === '1');
  const [playing, play] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [playbackRun, setPlaybackRun] = useState(0);
  const [hud, setHud] = useState(true);
  const [idle, setIdle] = useState(false);
  const live = useRef(s);
  const morph = useRef(0);
  const idleTimer = useRef(0);
  const saved = useRef(new Map<string, Scene>());
  const lastSub = useRef(new Map<ModuleId, Sub>());
  const panel = useRef<HTMLElement>(null);
  const info = stageInfo(s);
  const Panel = panels[s.module];
  const options = presets(s.module, s.sub);
  const number = '0' + (moduleIds.indexOf(s.module) + 1);
  useLayoutEffect(() => {
    live.current = s;
    document.documentElement.dataset.theme = s.theme;
  }, [s]);
  const stopMorph = useCallback(() => {
    cancelAnimationFrame(morph.current);
    morph.current = 0;
  }, []);
  const set = useCallback(
    (patch: Partial<Scene>) => {
      stopMorph();
      update((v) => ({ ...v, ...patch }));
    },
    [stopMorph],
  );
  const seek = useCallback((t: number) => {
    play(false);
    update((v) => ({ ...v, t: clamp(t) }));
  }, []);
  const toggle = useCallback(() => {
    if (live.current.t >= 1) {
      update((v) => ({ ...v, t: 0 }));
      play(true);
    } else {
      play((v) => !v);
    }
  }, []);
  const theme = useCallback(
    () => update((v) => ({ ...v, theme: v.theme === 'ivory' ? 'obsidian' : 'ivory' })),
    [],
  );
  const wake = useCallback(() => {
    clearTimeout(idleTimer.current);
    setIdle(false);
    idleTimer.current = window.setTimeout(() => setIdle(true), 3000);
  }, []);
  useEffect(() => {
    if (present) {
      wake();
      window.addEventListener('pointermove', wake);
      window.addEventListener('keydown', wake);
    }
    return () => {
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('keydown', wake);
      clearTimeout(idleTimer.current);
    };
  }, [present, wake]);
  const go = useCallback(
    (m: ModuleId, sub?: Sub) => {
      const old = live.current;
      const next = sub ?? lastSub.current.get(m) ?? defaultSub(m);
      if (old.module === m && old.sub === next) {
        return;
      }
      stopMorph();
      play(false);
      saved.current.set(old.module + '/' + old.sub, old);
      lastSub.current.set(m, next);
      const initial =
        saved.current.get(m + '/' + next) ??
        initialScene(new URLSearchParams({ module: m, sub: next }));
      update({ ...initial, theme: old.theme });
      panel.current?.scrollTo(0, 0);
    },
    [stopMorph],
  );
  const choose = useCallback(
    (p: Preset) => {
      stopMorph();
      const old = live.current;
      const patch = p.patch;
      const start = performance.now();
      function tick(time: number) {
        const f = smootherstep((time - start) / 650);
        const next: Partial<Scene> = { preset: p.id };
        if (patch.A) {
          next.A = mix2(old.A, patch.A, f);
        }
        if (patch.B) {
          next.B = mix3(old.B, patch.B, f);
        }
        if (patch.cloud) {
          next.cloud = old.cloud.map((v, i) => lerp(v, patch.cloud![i], f)) as CloudParams;
        }
        if (patch.points) {
          next.points = old.points.map(
            (p, i) => p.map((v, j) => lerp(v, patch.points![i][j], f)) as Vec2,
          );
        }
        if (f < 1) {
          morph.current = requestAnimationFrame(tick);
        } else {
          Object.assign(next, patch);
        }
        update((v) => ({ ...v, ...next }));
      }
      morph.current = requestAnimationFrame(tick);
    },
    [stopMorph],
  );
  useEffect(() => () => stopMorph(), [stopMorph]);
  useEffect(() => {
    if (!playing) {
      return;
    }
    const start = performance.now();
    const from = live.current.t;
    const duration = live.current.module === 'eigen' ? 7800 : 6500;
    let id = 0;
    const step = (now: number) => {
      const t = Math.min(1, from + ((now - start) * speed) / duration);
      update((v) => ({ ...v, t }));
      if (t < 1) {
        id = requestAnimationFrame(step);
      } else {
        play(false);
      }
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [playing, speed, playbackRun]);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        el?.closest('input,textarea,select,[contenteditable="true"]')
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === ' ') {
        e.preventDefault();
        toggle();
      } else if (k === 'r') {
        seek(0);
      } else if (k === 'p') {
        setPresent((v) => !v);
      } else if (k === 'escape') {
        setPresent(false);
      } else if (k === 't') {
        theme();
      } else if (/^[1-5]$/.test(k)) {
        go(moduleIds[Number(k) - 1]);
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [toggle, seek, theme, go]);
  useEffect(() => {
    if (playing) {
      return;
    }
    const params = query();
    params.set('module', s.module);
    params.set('theme', s.theme);
    if (present) {
      params.set('present', '1');
    } else {
      params.delete('present');
    }
    if (s.module === 'projection' || s.module === 'pca3d') {
      params.set('sub', s.sub);
    } else {
      params.delete('sub');
    }
    if (s.preset) {
      params.set('preset', s.preset);
    } else {
      params.delete('preset');
    }
    params.set('t', String(+s.t.toFixed(4)));
    const url = new URL(location.href);
    url.search = params.toString();
    url.hash = '';
    if (location.href === url.href) {
      return;
    }
    try {
      history.replaceState(null, '', url.href);
    } catch {
      const hash = '#?' + params;
      if (location.hash !== hash) {
        history.replaceState(null, '', hash);
      }
    }
  }, [s.module, s.sub, s.theme, s.preset, s.t, present, playing]);
  const replay = useCallback(() => {
    stopMorph();
    live.current = { ...live.current, t: 0 };
    update((v) => ({ ...v, t: 0 }));
    play(true);
    setPlaybackRun((v) => v + 1);
  }, [stopMorph]);
  const grab = useCallback(() => {
    play(false);
    stopMorph();
  }, [stopMorph]);
  const drag = useCallback(
    (key: string, point: Vec2, shift: boolean) => {
      const scene = live.current;
      const p = shift ? (point.map((x) => Math.round(x * 2) / 2) as Vec2) : point;
      if (key === 'v') {
        set({ v: p });
        return;
      }
      if (key.startsWith('point')) {
        const index = Number(key.slice(5));
        set({ preset: '', points: scene.points.map((v, i) => (i === index ? p : v)) });
        return;
      }
      if (key.startsWith('pc')) {
        const index = +key.slice(2);
        const data = cloudData(scene.cloud);
        const axis = col(data.Q, index);
        const angle = Math.atan2(p[1], p[0]) - Math.atan2(axis[1], axis[0]);
        const shape = [...data.values];
        const radius = Math.hypot(...p) / 2;
        shape[index] =
          clamp(
            radius,
            index === 0 ? Math.sqrt(shape[1]) + 0.001 : 0.2,
            index === 0 ? 2.5 : Math.sqrt(shape[0]) - 0.001,
          ) ** 2;
        const a = Math.atan2(data.Q[2], data.Q[0]) + angle;
        // In principal coordinates the covariance is diagonal, even for an originally correlated cloud.
        const rot = Math.atan2(Math.sin(a), Math.cos(a));
        set({ cloud: [Math.sqrt(shape[0]), Math.sqrt(shape[1]), 0, rot], preset: '', t: 0 });
        return;
      }
      const j = key === 'col0' ? 0 : 1;
      const matrix = scene.module === 'transform' ? transformAt(scene.A, scene.t) : scene.A;
      let dest = p;
      if (shift) {
        const other = unit(col(matrix, 1 - j));
        const along = scale(other, dot(point, other));
        if (Math.hypot(...other) && Math.hypot(...sub(point, along)) < 0.14) {
          dest = along;
        }
      }
      const A = [...matrix] as Scene['A'];
      A[j] = dest[0];
      A[j + 2] = dest[1];
      set({ A, t: scene.module === 'transform' ? 1 : scene.t, preset: '' });
    },
    [set],
  );
  const hint = info.hint + ' · 空格播放 · P 录屏';
  return (
    <div className={'lab' + (present ? ' present' : '')} data-ui>
      {!present && (
        <Header
          module={s.module}
          theme={s.theme}
          choose={go}
          toggleTheme={theme}
          present={() => setPresent(true)}
        />
      )}
      <main>
        <div className="stage">
          <InteractiveCanvas s={s} drag={drag} onGrab={grab} />
          {(!present || hud) && (
            <>
              <div className="hud">
                <div className="hud-heading">
                  <i /> {info.title}
                </div>
                <MathFormula tex={info.tex} />
                <div className="hud-detail">{info.detail}</div>
              </div>
              {s.module === 'svd' && <Spectrum A={s.A} />}
            </>
          )}
          {!present && (
            <div className="hint">
              <Icon name="hand" size={13} />
              {hint}
            </div>
          )}
          <TransportDock
            t={s.t}
            playing={playing}
            speed={speed}
            present={present}
            idle={present && idle}
            hud={hud}
            stops={info.stops}
            presets={options}
            selected={s.preset}
            play={toggle}
            reset={() => seek(0)}
            seek={seek}
            changeSpeed={() => setSpeed((v) => (v === 1 ? 1.5 : v === 1.5 ? 0.5 : 1))}
            choose={choose}
            exit={() => setPresent(false)}
            toggleHud={() => setHud((v) => !v)}
          />
        </div>
        {!present && (
          <aside className="panel" ref={panel}>
            <div className="panel-title">
              <span className="module-number">{number}</span>
              <h1>{moduleNames[s.module]}</h1>
            </div>
            {s.module === 'projection' && (
              <div className="sub-nav">
                <Segments<Sub>
                  value={s.sub}
                  items={[
                    ['project', '向量投影'],
                    ['lsq', '最小二乘'],
                    ['qr', 'QR 分解'],
                  ]}
                  change={(sub) => go(s.module, sub)}
                />
              </div>
            )}
            {s.module === 'pca3d' && (
              <div className="sub-nav">
                <Segments<Sub>
                  value={s.sub}
                  items={[
                    ['pca', '协方差与白化'],
                    ['3d', '3D 线性变换'],
                  ]}
                  change={(sub) => go(s.module, sub)}
                />
              </div>
            )}
            <Panel s={s} set={set} choose={choose} replay={replay} />
          </aside>
        )}
      </main>
    </div>
  );
}
