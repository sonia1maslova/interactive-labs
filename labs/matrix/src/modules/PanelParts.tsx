import { type ReactNode } from 'react';
import { MatrixEditor } from '../components/MatrixEditor';
import { type Metric, TelemetryGrid } from '../components/TelemetryGrid';
import { type Preset, presets } from './presets';
import { fmt, type Scene, type SetScene } from './types';
export interface PanelProps {
  s: Scene;
  set: SetScene;
  choose: (p: Preset) => void;
  replay: () => void;
}
export function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel-section">
      <div className="section-title">
        <h2>{title}</h2>
        {aside && <small>{aside}</small>}
      </div>
      {children}
    </section>
  );
}
export function Editor({
  s,
  set,
  labels,
  symbol,
}: {
  s: Scene;
  set: SetScene;
  labels?: string[];
  symbol?: string;
}) {
  const three = s.module === 'pca3d' && s.sub === '3d';
  const value = three ? s.B : s.A;
  return (
    <Section title={labels ? '向量坐标' : '变换矩阵'} aside={three ? '3 × 3' : '2 × 2'}>
      <MatrixEditor
        value={value}
        symbol={symbol}
        columns={three ? 3 : 2}
        labels={labels}
        onChange={(v) =>
          set(three ? { B: v as Scene['B'], preset: '' } : { A: v as Scene['A'], preset: '' })
        }
      />
    </Section>
  );
}
function Glyph({ p }: { p: Preset }) {
  const a = p.patch.A;
  if (a) {
    const end = (x: number, y: number) =>
      [9 + 5 * (a[0] * x + a[1] * y), 16 - 5 * (a[2] * x + a[3] * y)].join(',');
    return (
      <svg viewBox="0 0 29 23" aria-hidden="true">
        <path
          d="M9 16V11h5v5Z"
          stroke="currentColor"
          opacity=".38"
          strokeDasharray="1.6 1.4"
          fill="none"
        />
        <polygon
          points={['9,16', end(1, 0), end(1, 1), end(0, 1)].join(' ')}
          fill="var(--math-area-pos)"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <circle cx="9" cy="16" r="1.3" fill="currentColor" />
      </svg>
    );
  }
  if (p.patch.B) {
    return (
      <svg viewBox="0 0 29 23" aria-hidden="true">
        <path
          d={
            p.id === 'rank1'
              ? 'm5 18 18-12'
              : p.id === 'rank2'
                ? 'm4 16 9-9 11 1-9 9Z'
                : 'm5 9 9-4 9 4v8l-9 4-9-4Zm0 0 9 4 9-4m-9 4v8'
          }
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  if (p.patch.cloud) {
    return (
      <svg viewBox="0 0 29 23" aria-hidden="true">
        <ellipse
          cx="14"
          cy="12"
          rx={p.id === 'round' ? 6 : 10}
          ry={p.id === 'narrow' ? 2 : 5}
          transform={'rotate(' + (p.id === 'negative' ? 30 : -30) + ' 14 12)'}
          stroke="currentColor"
          fill="none"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 29 23" aria-hidden="true">
      {p.patch.points?.map(([x, y], i) => (
        <circle key={i} cx={14 + x * 4} cy={12 - y * 4} r="1.55" fill="currentColor" />
      ))}
    </svg>
  );
}
export function Presets({ s, choose }: Pick<PanelProps, 's' | 'choose'>) {
  return (
    <Section title="几何预设">
      <div className="presets">
        {presets(s.module, s.sub).map((p) => (
          <button key={p.id} aria-pressed={p.id === s.preset} onClick={() => choose(p)}>
            <Glyph p={p} />
            {p.name}
          </button>
        ))}
      </div>
    </Section>
  );
}
export function Toggle({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="toggle">
      <span>{children}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}
export function Slider({
  name,
  value,
  min,
  max,
  step = 0.01,
  change,
  unit = '',
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  change: (v: number) => void;
  unit?: string;
}) {
  return (
    <label className="slider">
      <span>
        {name}
        <output>
          {fmt(value, step >= 1 ? 0 : 2)}
          {unit}
        </output>
      </span>
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  );
}
export function Segments<T extends string>({
  value,
  items,
  change,
}: {
  value: T;
  items: [T, string][];
  change: (v: T) => void;
}) {
  return (
    <div className="segments">
      {items.map(([k, name]) => (
        <button key={k} aria-pressed={k === value} onClick={() => change(k)}>
          {name}
        </button>
      ))}
    </div>
  );
}
export function Readings({ items, note }: { items: Metric[]; note: string }) {
  return (
    <>
      <Section title="实时数值">
        <TelemetryGrid items={items} />
      </Section>
      <section className="intuition">
        <h2>几何直觉</h2>
        <p>{note}</p>
      </section>
    </>
  );
}
