import { useEffect, useLayoutEffect, useState } from 'react';
import { ControlRail } from './components/ControlRail';
import { DiagnosticsPanel, type Tab } from './components/DiagnosticsPanel';
import { FormulaModal } from './components/FormulaModal';
import { JointStage } from './components/JointStage';
import { Masthead } from './components/Masthead';
import { centered } from './components/RegressionDataCard';
import { presets } from './engine/presets';
import { Runner } from './engine/runner';
import { defaultPoints } from './engine/targets';
import type { Config, PresetId, Speed } from './engine/types';
import type { Theme } from './render/colormap';

const query = new URLSearchParams(location.search);
const requested = query.get('preset') ?? 'canyon';
const first: PresetId = Object.hasOwn(presets, requested) ? (requested as PresetId) : 'canyon';
const firstConfig = { ...presets[first] };
if (firstConfig.target === 'neals_funnel') {
  if (query.get('param') === 'ncp') {
    firstConfig.parameterization = 'ncp';
  }
  if (query.get('view') === 'sampling') {
    firstConfig.viewSpace = 'sampling';
  }
}
function initialRunner() {
  const raw = query.get('burst');
  const n =
    raw !== null && /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw))
      ? Number(raw)
      : firstConfig.initialBurst;
  return new Runner(firstConfig).run(n);
}
export function App() {
  const [r, setRunner] = useState(initialRunner);
  const [id, setId] = useState<PresetId>(first);
  const [version, setVersion] = useState(0);
  const [theme, setTheme] = useState<Theme>(query.get('theme') === 'dark' ? 'dark' : 'light');
  const [modal, setModal] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(firstConfig.speed);
  const [warm, setWarm] = useState(true);
  const [trails, setTrails] = useState(true);
  const [tab, setTab] = useState<Tab>(
    query.get('tab') === 'energy' || (query.get('tab') !== 'acf' && first === 'explosion')
      ? 'energy'
      : 'acf',
  );
  const [manualSampler, setManualSampler] = useState(false);
  const c = r.config;
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  function update(n: number) {
    r.run(n);
    setVersion((v) => v + 1);
  }
  useEffect(() => {
    if (!playing || modal) {
      return;
    }
    const timer = window.setInterval(
      () => {
        r.run(speed === 'fast' ? 8 : 1);
        setVersion((v) => v + 1);
      },
      speed === 'slow' ? 1000 : speed === 'medium' ? 200 : 100,
    );
    return () => clearInterval(timer);
  }, [r, playing, speed, modal]);
  function replace(config: Config, n = config.initialBurst) {
    setPlaying(false);
    setRunner(new Runner(config).run(n));
    setVersion((v) => v + 1);
  }
  function select(p: PresetId) {
    setManualSampler(false);
    setId(p);
    setSpeed(presets[p].speed);
    setTab(p === 'explosion' ? 'energy' : 'acf');
    replace({ ...presets[p] });
  }
  function change(patch: Partial<Config>) {
    if (patch.viewSpace && Object.keys(patch).length === 1) {
      r.setView(patch.viewSpace);
      setVersion((v) => v + 1);
      return;
    }
    replace({ ...c, ...patch });
  }
  function changeControls(patch: Partial<Config>) {
    if (patch.sampler) {
      setManualSampler(patch.sampler !== presets[id].sampler);
    }
    change(patch);
  }
  const custom = c.target !== presets[id].target || manualSampler;
  function comparison() {
    if (custom) {
      select(id);
      return;
    }
    if (id === 'canyon') {
      change(
        c.sampler === 'nuts'
          ? { sampler: 'rwmh', epsilon: 0.32, adaptStepSize: false }
          : { sampler: 'nuts', epsilon: 0.25, adaptStepSize: true, targetAccept: 0.8 },
      );
    }
    if (id === 'explosion') {
      change({
        sampler: 'hmc',
        epsilon: c.epsilon === 0.16 ? 0.7 : 0.16,
        adaptStepSize: false,
        adaptMassMatrix: false,
      });
    }
    if (id === 'funnel') {
      change({ parameterization: c.parameterization === 'cp' ? 'ncp' : 'cp' });
    }
    if (id === 'bimodal') {
      change({ sampler: 'rwmh', epsilon: c.epsilon === 1.6 ? 0.45 : 1.6 });
    }
    if (id === 'regression') {
      change({
        points:
          Math.abs(c.points.reduce((s, p) => s + p.x, 0)) < 1e-8
            ? defaultPoints
            : centered(c.points),
      });
    }
  }
  return (
    <div className={'app' + (query.get('embed') === '1' ? ' embed' : '')} data-theme={theme}>
      <Masthead
        activePreset={custom ? null : id}
        theme={theme}
        select={select}
        toggle={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        open={() => setModal(true)}
      />
      <div className="workspace">
        <ControlRail
          c={c}
          change={changeControls}
          warm={warm}
          trails={trails}
          toggleWarm={() => setWarm(!warm)}
          toggleTrails={() => setTrails(!trails)}
        />
        <JointStage
          runner={r}
          version={version}
          theme={theme}
          warm={warm}
          trails={trails}
          playing={playing}
          speed={speed}
          toggle={() => setPlaying(!playing)}
          advance={(n) => {
            setPlaying(false);
            update(n);
          }}
          reset={() => replace(c, 0)}
          setSpeed={setSpeed}
          restart={(q) => {
            r.restartFirst(q);
            setVersion((v) => v + 1);
          }}
          change={changeControls}
        />
        <DiagnosticsPanel
          r={r}
          version={version}
          id={id}
          warm={warm}
          tab={tab}
          setTab={setTab}
          act={comparison}
          points={(points) => change({ points })}
          custom={custom}
        />
      </div>
      {modal && <FormulaModal close={() => setModal(false)} />}
    </div>
  );
}
