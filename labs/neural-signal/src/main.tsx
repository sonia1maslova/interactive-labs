import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FigureCanvas } from './components/FigureCanvas';
import { Masthead } from './components/Masthead';
import { MathFormula } from './components/MathFormula';
import {
  type Config,
  calculate,
  getPreset,
  type Id,
  ids,
  info,
  type Knob,
  knobs,
  metrics,
  numeric,
  presets,
  signed,
} from './lab';
import { diagTitles } from './render/diagnostic';
import 'katex/dist/katex.min.css';
import './styles/tokens.css';
import './styles/atlas.css';

const query = new URLSearchParams(window.location.search);
const requested = query.get('module') as Id | null;
const qPreset = query.get('preset') || '';
const initialId =
  requested && ids.includes(requested)
    ? requested
    : ids.find((id) => Object.hasOwn(presets[id], qPreset)) || 'pac';
const initialKey = Object.hasOwn(presets[initialId], qPreset)
  ? qPreset
  : Object.keys(presets[initialId])[0];
const embed = query.get('embed') === '1';
const rangeStyle = (value: number, min: number, max: number) =>
  ({ '--fill': (100 * (value - min)) / (max - min) + '%' }) as CSSProperties;
function pretty(k: Knob, v: number) {
  if (k.unit === 'π') {
    return (v / Math.PI).toFixed(2) + ' π';
  }
  return (
    (k.step === 1 || k.step === 2 ? v.toFixed(0) : k.step === 0.1 ? v.toFixed(1) : v.toFixed(2)) +
    (k.unit ? ' ' + k.unit : '')
  );
}
function FormulaModal({ id, onClose }: { id: Id; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [chosen, select] = useState(id);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="formula-title"
      onCancel={onClose}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-inner">
        <div className="modal-head">
          <h2 id="formula-title">原理总览</h2>
          <button onClick={onClose} aria-label="关闭原理总览">
            ×
          </button>
        </div>
        <div className="modal-tabs">
          {ids.map((v) => (
            <button key={v} aria-pressed={chosen === v} onClick={() => select(v)}>
              {info[v].tab}
            </button>
          ))}
        </div>
        <h3>{info[chosen].title}</h3>
        <p>{info[chosen].guide}</p>
        <div className="modal-math">
          <MathFormula tex={info[chosen].formula} />
        </div>
        <p>{info[chosen].detail}</p>
      </div>
    </dialog>
  );
}
function App() {
  const [config, setConfig] = useState<Config>(() => getPreset(initialId, initialKey));
  const [preset, setPreset] = useState(initialKey);
  const [dark, setDark] = useState(query.get('theme') === 'dark');
  const [present, setPresent] = useState(query.get('present') === '1');
  const [modal, setModal] = useState(false);
  const [focus, setFocus] = useState(false);
  const [playing, play] = useState(false);
  const [progress, scrub] = useState(0);
  const { id } = config;
  const meta = info[id];
  const exp = useMemo(() => calculate(config), [config]);
  const [seedText, setSeedText] = useState(String(config.p.seed));
  useEffect(() => {
    setSeedText(String(config.p.seed));
  }, [config.p.seed]);
  const choose = (next: Id, key = Object.keys(presets[next])[0]) => {
    setPreset(key);
    setConfig(getPreset(next, key));
    setSeedText(String(getPreset(next, key).p.seed));
    setFocus(false);
    play(false);
    scrub(0);
  };
  const setValue = (key: string, v: number) =>
    setConfig((prev) => {
      const p = { ...prev.p, [key]: v };
      return { ...prev, p } as Config;
    });
  const commitSeed = () => {
    const value = Number(seedText);
    if (seedText.trim() && Number.isInteger(value) && value >= 0 && value <= 4294967295) {
      if (value !== config.p.seed) {
        setValue('seed', value);
      }
    } else {
      setSeedText(String(config.p.seed));
    }
  };
  useEffect(() => {
    const u = new URL(window.location.href);
    u.searchParams.set('module', id);
    u.searchParams.set('preset', preset);
    u.searchParams.set('theme', dark ? 'dark' : 'light');
    if (present) {
      u.searchParams.set('present', '1');
    } else {
      u.searchParams.delete('present');
    }
    // Browsers restrict History API URL changes for opaque file origins.
    if (location.protocol !== 'file:') {
      history.replaceState(null, '', u);
    }
  }, [id, preset, dark, present]);
  useEffect(() => {
    const handle = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.altKey || ev.metaKey || modal || ev.repeat) {
        return;
      }
      const target = ev.target as HTMLElement;
      const key = ev.key.toLowerCase();
      if (key === 'escape') {
        setPresent(false);
        return;
      }
      if (target.matches('input,select,textarea,[contenteditable="true"]')) {
        return;
      }
      if (key === 't') {
        setDark((v) => !v);
      }
      if (key === 'p') {
        setPresent((v) => !v);
      }
      if (key === ' ' && !target.matches('a')) {
        ev.preventDefault();
        play((v) => !v);
      }
      if (['1', '2', '3', '4'].includes(key)) {
        choose(ids[Number(key) - 1]);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [modal]);
  useEffect(() => {
    if (!playing) {
      return;
    }
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      scrub((v) => (v + dt / 10) % 1);
    }, 50);
    return () => clearInterval(timer);
  }, [playing]);
  const action = () => {
    switch (config.id) {
      case 'pac':
        if (config.p.asymmetry > 0) {
          setValue('asymmetry', 0);
        } else if (config.p.trueGamma > 0) {
          setValue('trueGamma', 0);
        } else {
          const original = getPreset(id, preset);
          setConfig({ ...original, p: { ...original.p, seed: config.p.seed } } as Config);
        }
        break;
      case 'splice':
        setConfig({
          ...config,
          p: {
            ...config.p,
            mode: config.p.mode === 'concat_first' ? 'trial_first' : 'concat_first',
          },
        });
        break;
      case 'granger':
        choose(id, preset === 'common_source_trap' ? 'true_directed_flow' : 'common_source_trap');
        break;
      case 'aperiodic':
        setFocus((v) => !v);
        break;
    }
  };
  const cta =
    config.id === 'pac'
      ? config.p.asymmetry > 0
        ? '消除波形尖锐度检验真伪 →'
        : config.p.trueGamma > 0
          ? '移除真实 γ 振荡 →'
          : '恢复预设波形 →'
      : config.id === 'splice'
        ? config.p.mode === 'concat_first'
          ? '切换为单试次独立滤波 →'
          : '恢复先拼接后滤波 →'
        : config.id === 'granger'
          ? preset === 'common_source_trap'
            ? '对照真实定向传递 →'
            : '回到共源混叠检验 →'
          : focus
            ? '取消 γ 频段高亮 →'
            : '高亮对比剥离 1/f 前后差异 →';
  const diagNote =
    exp.id === 'pac'
      ? '纵轴为功率谱密度（dB/Hz），标线为基频与整数倍。'
      : exp.id === 'splice'
        ? '阴影标出用于功率估计的接缝区。'
        : exp.id === 'granger'
          ? exp.d.forward.net * exp.d.reversed.net < 0
            ? '倒序后净方向翻转。'
            : '倒序后，两条净方向仍然同号。'
          : '实心为原始功率，空心为振荡残差。';
  const status =
    exp.id === 'pac'
      ? exp.p.trueGamma === 0
        ? exp.d.pValue < 0.05
          ? '检出耦合 · 真实 γ 为零'
          : '未检出显著耦合'
        : '已加入真实 γ 振荡'
      : exp.id === 'splice'
        ? exp.p.mode === 'trial_first'
          ? '逐试次处理'
          : '先拼接后滤波'
        : exp.id === 'granger'
          ? exp.p.trueCausal > 0
            ? '存在 X → Y 延迟通路'
            : exp.p.commonMix > 0
              ? '共源 · 无直接通路'
              : '各通道独立'
          : exp.p.gammaAmp > 0
            ? '两条件含相同 γ 振荡'
            : '两条件均无 γ 振荡';
  const isArtifact =
    exp.id === 'pac'
      ? exp.p.trueGamma === 0 && exp.d.pValue < 0.05
      : exp.id === 'splice'
        ? exp.p.mode === 'concat_first' && exp.d.ratio > 3
        : exp.id === 'granger'
          ? exp.p.trueCausal === 0 && exp.d.forward.pXtoY < 0.05
          : exp.p.gammaAmp === 0 && exp.d.rawGammaChangePct > 80;
  const method =
    exp.id === 'pac'
      ? ['区块置换检验', '16 个半秒区块 · 199 次随机重排', '最小可报告 p 值为 0.005。']
      : exp.id === 'splice'
        ? ['试次与接缝', '4 段试次 · 每段 1 秒', '1、2、3 秒处为试次边界。']
        : exp.id === 'granger'
          ? [
              '预测模型',
              '双通道 VAR(' + exp.p.order + ') · 含截距',
              '先丢弃 50 点，再拟合 512 点记录。',
            ]
          : ['成对重采样', 'h = 1.1–1.9 · 9 对比例', 'Welch 窗长为 256 点，频率间隔为 0.5 Hz。'];
  const timeLabel =
    id === 'pac'
      ? (progress * 6).toFixed(2) + ' s'
      : id === 'splice'
        ? (progress * 4).toFixed(2) + ' s'
        : id === 'granger'
          ? (progress * 1.76).toFixed(2) + ' s'
          : (2 + progress * 58).toFixed(1) + ' Hz';
  return (
    <div
      className={'atlas' + (embed ? ' embed' : '') + (present ? ' present' : '')}
      data-theme={dark ? 'dark' : 'light'}
      data-module={id}
      data-preset={preset}
      data-focus={focus}
    >
      <Masthead
        id={id}
        embed={embed}
        dark={dark}
        present={present}
        onSelect={choose}
        onTheme={() => setDark(!dark)}
        onPresent={() => setPresent(!present)}
        onFormula={() => setModal(true)}
      />
      <main className="workspace">
        <aside className="rail">
          <h2>实验设置</h2>
          <label className="preset-label" htmlFor="preset">
            信号预设
          </label>
          <select id="preset" value={preset} onChange={(ev) => choose(id, ev.target.value)}>
            {Object.entries(presets[id]).map(([v, s]) => (
              <option key={v} value={v}>
                {s}
              </option>
            ))}
          </select>
          <p className="intro">{meta.intro}</p>
          <div className="param-head">
            <h3>生成与分析参数</h3>
            <button className="text-button" onClick={() => choose(id, preset)}>
              重置
            </button>
          </div>
          <div className="knobs">
            {knobs[id].map((k) => {
              const val = numeric(config, k.key);
              const min =
                k.key === 'highHigh' ? Math.max(k.min, numeric(config, 'highLow') + 2) : k.min;
              const max =
                k.key === 'highLow' ? Math.min(k.max, numeric(config, 'highHigh') - 2) : k.max;
              return (
                <label className="knob" key={k.key}>
                  <span>
                    {k.name}
                    <output>{pretty(k, val)}</output>
                  </span>
                  <input
                    aria-label={k.name}
                    type="range"
                    min={min}
                    max={max}
                    step={k.step}
                    value={val}
                    style={rangeStyle(val, min, max)}
                    onChange={(ev) => setValue(k.key, Number(ev.target.value))}
                  />
                </label>
              );
            })}
          </div>
          {config.id === 'splice' && (
            <div className="mode-picker" aria-label="滤波顺序">
              {(['concat_first', 'trial_first'] as const).map((mode, i) => (
                <button
                  key={mode}
                  aria-pressed={config.p.mode === mode}
                  onClick={() => setConfig({ ...config, p: { ...config.p, mode } })}
                >
                  {i ? '逐试次滤波' : '先拼接'}
                </button>
              ))}
            </div>
          )}
          <div className="method">
            <strong>{method[0]}</strong>
            <span>{method[1]}</span>
            <span>{method[2]}</span>
          </div>
          <div className="seed">
            <label htmlFor="seed">随机种子</label>
            <div>
              <input
                id="seed"
                type="number"
                min="0"
                max="4294967295"
                value={seedText}
                onChange={(ev) => setSeedText(ev.target.value)}
                onBlur={commitSeed}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter') {
                    ev.currentTarget.blur();
                  }
                }}
              />
              <button
                onClick={() => {
                  const v = crypto.getRandomValues(new Uint32Array(1))[0];
                  setValue('seed', v);
                }}
              >
                ↻ 重新采样
              </button>
            </div>
          </div>
        </aside>
        <section className="hero" aria-label="实验主图">
          <div className="hero-head">
            <div className="module-caption">
              实验 0{ids.indexOf(id) + 1}
              <i /> {meta.en}
            </div>
            <h1>{meta.title}</h1>
            <span className="sample">{meta.sample}</span>
          </div>
          <div className="formula-hud">
            <span>生成式</span>
            <MathFormula tex={meta.hud} />
          </div>
          <div className="stage">
            <FigureCanvas
              experiment={exp}
              dark={dark}
              progress={progress}
              focus={focus}
              label={meta.title + '的计算结果'}
            />
            <div className="dock">
              <button
                aria-label={playing ? '暂停扫描' : '播放扫描'}
                aria-pressed={playing}
                onClick={() => play(!playing)}
              >
                {playing ? 'Ⅱ' : '▶'}
              </button>
              <span>{id === 'aperiodic' ? '频率扫描' : '时间扫描'}</span>
              <input
                aria-label="扫描位置"
                type="range"
                min="0"
                max="1"
                step=".001"
                value={progress}
                style={rangeStyle(progress, 0, 1)}
                onChange={(ev) => {
                  play(false);
                  scrub(Number(ev.target.value));
                }}
              />
              <output>{timeLabel}</output>
            </div>
          </div>
        </section>
        <aside className="diagnostics" aria-label="诊断指标">
          <div className="diag-head">
            <h2>诊断读数</h2>
            <span className={'status ' + (isArtifact ? 'alert' : '')}>{status}</span>
          </div>
          <dl className="metrics">
            {metrics(exp).map(([name, val, sub, tone]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd className={tone || ''}>{val}</dd>
                <small>{sub}</small>
              </div>
            ))}
          </dl>
          <section className="evidence">
            <h3>{diagTitles[id]}</h3>
            <div className="mini">
              <FigureCanvas
                small
                experiment={exp}
                dark={dark}
                focus={focus}
                label={diagTitles[id]}
              />
            </div>
            <p>{diagNote}</p>
          </section>
          <section className="intuition">
            <h3>如何读这组结果</h3>
            <div className="equation">
              <MathFormula tex={meta.formula} />
            </div>
            <p>{meta.guide}</p>
            <p>
              {id === 'pac'
                ? '尖峰携带的谐波也能形成相位偏好。保持种子不变，消除尖锐度后再看 p 值。'
                : id === 'splice'
                  ? '逐试次处理后，用同一组试次比较接缝功率。'
                  : id === 'granger'
                    ? '比较正序和倒序的净方向，再用已知的真实通路作对照。'
                    : exp.id === 'aperiodic'
                      ? '振荡残差的 B−A 差值占 A 原始 γ 功率的 ' +
                        signed(exp.d.residualDiffPctOfRaw, 2) +
                        '%。基线残差接近零时，应对照这一量级。'
                      : ''}
            </p>
            <button className="cta" onClick={action}>
              {cta}
            </button>
          </section>
        </aside>
      </main>
      {modal && <FormulaModal id={id} onClose={() => setModal(false)} />}
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
