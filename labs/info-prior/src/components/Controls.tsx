import { type CSSProperties, type ReactNode, useId } from 'react';
export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  digits = 2,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  digits?: number;
}) {
  const id = useId();
  return (
    <div className="slider">
      <div>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{value.toFixed(digits)}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--fill': ((value - min) / (max - min)) * 100 + '%' } as CSSProperties}
      />
    </div>
  );
}
export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="control-group">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
export function Toggle<T extends string>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {choices.map(([key, name]) => (
        <button key={key} aria-pressed={value === key} onClick={() => onChange(key)}>
          {name}
        </button>
      ))}
    </div>
  );
}
export function Select<T extends string>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <label className="select">
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {choices.map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
export const presets = {
  kl_asymmetry: [
    '高斯近似与双峰目标',
    '比较两个方向的 KL 散度',
    'M1 22Q7 22 10 9T19 14T29 13T39 14T47 22',
  ],
  mutual_info: ['互信息与非线性通道', '比较线性相关与统计依赖', 'M1 4Q24 41 47 4'],
  flat_trap: ['扁平先验重参数化陷阱', '从概率换到对数几率', 'M1 23C13 23 13 5 24 5S35 23 47 23'],
  arcsin_geometry: ['Arcsin 几何展平', '等信息距离下的均匀密度', 'M1 3Q6 35 24 19Q41 32 47 3'],
  variance_scale: ['正态方差与精度', '观察尺度改变后的先验', 'M1 2Q6 22 17 22T47 24'],
  prior_vs_data: [
    '先验与数据的拉锯',
    '同一批数据，两条后验轨迹',
    'M1 23C10 23 9 10 16 10S22 23 25 21S30 2 36 6S41 23 47 23',
  ],
  surprise_spike: [
    '冲突观测的惊异峰',
    '第 10 步注入偏离均值的观测',
    'M1 21L9 19L15 21L20 17L25 21L29 2L33 20L39 17L47 20',
  ],
} as const;
export type Preset = keyof typeof presets;
export function PresetCard({
  id,
  active,
  click,
}: {
  id: Preset;
  active: boolean;
  click: () => void;
}) {
  const [name, note, path] = presets[id];
  return (
    <button className="preset" data-preset={id} aria-pressed={active} onClick={click}>
      <svg viewBox="0 0 48 28" fill="none" aria-hidden="true">
        <path d={path} />
      </svg>
      <span>
        <b>{name}</b>
        <small>{note}</small>
      </span>
    </button>
  );
}
