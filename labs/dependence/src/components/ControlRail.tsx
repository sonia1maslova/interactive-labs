import { useId } from 'react';
import { type PresetId, presets } from '../engine/presets';
import type { LmmParams, ModuleId, SpatialParams, TemporalParams } from '../engine/types';
export type Parameters = LmmParams | SpatialParams | TemporalParams;
export type ParamPatch = Partial<LmmParams> &
  Partial<Omit<SpatialParams, 'method'>> &
  Partial<Omit<TemporalParams, 'method'>> & {
    method?: SpatialParams['method'] | TemporalParams['method'];
  };
interface Props {
  module: ModuleId;
  preset: PresetId;
  params: Parameters;
  onPreset: (id: PresetId) => void;
  change: (v: ParamPatch) => void;
  count: number;
  setCount: (n: number) => void;
  seed: number;
  setSeed: (n: number) => void;
  resample: () => void;
}
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  change: (v: T) => void;
}) {
  return (
    <div className="segmented" aria-label={label}>
      {options.map(([id, name]) => (
        <button key={id} aria-pressed={value === id} onClick={() => change(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}
function Slider({
  label,
  symbol,
  value,
  min,
  max,
  step,
  change,
}: {
  label: string;
  symbol: string;
  value: number;
  min: number;
  max: number;
  step: number;
  change: (n: number) => void;
}) {
  const id = useId();
  return (
    <label className="slider" htmlFor={id}>
      <span>
        {label} <i>{symbol}</i>
        <output>{step === 1 ? value : value.toFixed(2)}</output>
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(+e.target.value)}
        style={
          {
            '--range-fill': `${((value - min) / (max - min)) * 100}%`,
          } as React.CSSProperties
        }
      />
    </label>
  );
}
export function ControlRail({
  module,
  preset,
  params,
  onPreset,
  change,
  count,
  setCount,
  seed,
  setSeed,
  resample,
}: Props) {
  const l = params as LmmParams;
  const s = params as SpatialParams;
  const t = params as TemporalParams;
  return (
    <aside className="rail">
      <section className="rail-section">
        <h2>教学预设</h2>
        <div className="preset-list">
          {(Object.keys(presets) as PresetId[])
            .filter((k) => presets[k].module === module)
            .map((k) => (
              <button key={k} aria-pressed={k === preset} onClick={() => onPreset(k)}>
                <span className="preset-dot" />
                <span>
                  <strong>{presets[k].title}</strong>
                  <small>{presets[k].hint}</small>
                </span>
                <span className="chev">›</span>
              </button>
            ))}
        </div>
      </section>
      <section className="rail-section">
        <h2>数据与依赖参数</h2>
        {module === 'lmm' ? (
          <>
            <Slider
              label="组数"
              symbol="G"
              min={6}
              max={20}
              step={1}
              value={l.groups}
              change={(groups) => change({ groups })}
            />
            <Slider
              label={l.confoundShift ? '每组平均观测数' : '每组观测数'}
              symbol="m"
              min={6}
              max={24}
              step={1}
              value={l.perGroup}
              change={(perGroup) => change({ perGroup })}
            />
            <Slider
              label="组内相关"
              symbol="ICC"
              min={0}
              max={0.85}
              step={0.05}
              value={l.icc}
              change={(icc) => change({ icc })}
            />
            <Slider
              label="随机斜率标准差"
              symbol="σᵤ₁"
              min={0}
              max={1.2}
              step={0.05}
              value={l.slopeSd}
              change={(slopeSd) => change({ slopeSd })}
            />
            <Slider
              label="真实斜率"
              symbol="β₁"
              min={-1}
              max={1}
              step={0.05}
              value={l.trueSlope}
              change={(trueSlope) => change({ trueSlope })}
            />
            <h3>舞台拟合模型</h3>
            <Segmented
              label="拟合模型"
              value={l.modelMode}
              options={[
                ['ri', '截距 1|g'],
                ['ris', '截距与斜率 1+x|g'],
              ]}
              change={(modelMode) => change({ modelMode })}
            />
          </>
        ) : module === 'spatial' ? (
          <>
            <Slider
              label="空间平滑尺度"
              symbol="ℓ"
              min={0.15}
              max={0.59}
              step={0.01}
              value={s.length}
              change={(length) => change({ length })}
            />
            <Slider
              label="真实场相关"
              symbol="ρ"
              min={0}
              max={0.9}
              step={0.05}
              value={s.rho}
              change={(rho) => change({ rho })}
            />
            <h3>舞台零模型</h3>
            <Segmented
              label="空间零模型"
              value={s.method}
              options={[
                ['naive', '置换'],
                ['spin', 'Spin'],
                ['msr', 'MSR'],
              ]}
              change={(method) => change({ method })}
            />
            <p className="rail-note">在球面上取 160 个分区，用 120 个替代脑图估计零分布。</p>
          </>
        ) : (
          <>
            <h3>序列长度 T</h3>
            <Segmented
              label="序列长度"
              value={t.length}
              options={[
                [64, '64'],
                [128, '128'],
                [256, '256'],
              ]}
              change={(length) => change({ length })}
            />
            <Slider
              label="序列 x 的自相关"
              symbol="φₓ"
              min={0}
              max={0.95}
              step={0.05}
              value={t.phiX}
              change={(phiX) => change({ phiX })}
            />
            <Slider
              label="序列 y 的自相关"
              symbol="φᵧ"
              min={0}
              max={0.95}
              step={0.05}
              value={t.phiY}
              change={(phiY) => change({ phiY })}
            />
            <Slider
              label="新息相关"
              symbol="ρ"
              min={0}
              max={0.9}
              step={0.05}
              value={t.rho}
              change={(rho) => change({ rho })}
            />
            <h3>校正方法</h3>
            <Segmented
              label="时间校正方法"
              value={t.method}
              options={[
                ['prewhiten', '预白化'],
                ['circular', '循环移位'],
                ['phase', '相位随机化'],
              ]}
              change={(method) => change({ method })}
            />
          </>
        )}
      </section>
      <section className="rail-section simulation">
        <h2>蒙特卡洛设置</h2>
        <h3>
          模拟次数{' '}
          <i>
            N<sub>sim</sub>
          </i>
        </h3>
        <Segmented
          label="模拟次数"
          value={count}
          options={[
            [100, '100'],
            [200, '200'],
            [300, '300'],
          ]}
          change={setCount}
        />
        <div className="seed-row">
          <label htmlFor="seed">随机种子</label>
          <input
            id="seed"
            type="number"
            min={0}
            max={4294967295}
            value={seed}
            onChange={(e) =>
              setSeed(Math.max(0, Math.min(4294967295, Math.trunc(+e.target.value))))
            }
          />
          <button onClick={resample} aria-label="重采样">
            ↻
          </button>
        </div>
      </section>
    </aside>
  );
}
