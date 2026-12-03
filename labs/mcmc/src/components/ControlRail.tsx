import { targetNames } from '../engine/targets';
import type { Config, SamplerId, TargetId } from '../engine/types';
export type Change = (patch: Partial<Config>) => void;
export function Segment<T extends string | number>({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {items.map(([id, name]) => (
        <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}
function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="range">
      <span>
        {label}
        <output>{step < 1 ? value.toFixed(2) : value}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.currentTarget.value)}
        style={{
          background: `linear-gradient(to right,var(--accent-primary) ${(100 * (value - min)) / (max - min)}%,var(--border-subtle) 0)`,
        }}
      />
    </label>
  );
}
export function Switch({ label, on, change }: { label: string; on: boolean; change: () => void }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={on} onChange={change} />
      <span className="track" aria-hidden="true" />
      {label}
    </label>
  );
}
function Profile({ id }: { id: TargetId }) {
  return (
    <svg
      viewBox="0 0 26 18"
      width="26"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
    >
      {id === 'neals_funnel' ? (
        <>
          <path d="M2 2 Q10 5 11 16 M24 2 Q16 5 15 16 M6 3 Q12 8 12 16 M20 3 Q14 8 14 16" />
          <ellipse cx="13" cy="3" rx="10" ry="2" />
        </>
      ) : id === 'rosenbrock' ? (
        <>
          <path d="M2 2 Q10 21 24 6 Q11 27 2 2Z" />
          <path d="M3 5 Q11 20 21 10" />
        </>
      ) : id === 'bimodal_mixture' ? (
        <>
          <ellipse cx="7" cy="12" rx="5" ry="3" />
          <ellipse cx="19" cy="6" rx="5" ry="3" />
          <circle cx="7" cy="12" r="1" />
          <circle cx="19" cy="6" r="1" />
        </>
      ) : (
        <g transform={id === 'bayesian_regression' ? 'rotate(29 13 9)' : 'rotate(-29 13 9)'}>
          <ellipse cx="13" cy="9" rx="11" ry="4.7" />
          <ellipse cx="13" cy="9" rx="7.2" ry="2.8" />
          <ellipse cx="13" cy="9" rx="3.3" ry="1" />
        </g>
      )}
    </svg>
  );
}
const samplerNames: Record<SamplerId, string> = {
  rwmh: '随机游走',
  gibbs: '条件采样',
  hmc: '哈密顿',
  nuts: '无掉头',
};
export function ControlRail({
  c,
  change,
  warm,
  trails,
  toggleWarm,
  toggleTrails,
}: {
  c: Config;
  change: Change;
  warm: boolean;
  trails: boolean;
  toggleWarm: () => void;
  toggleTrails: () => void;
}) {
  const grad = c.sampler === 'nuts' || c.sampler === 'hmc';
  return (
    <aside className="rail">
      <section>
        <h2>采样算法</h2>
        <div className="algos">
          {(Object.keys(samplerNames) as SamplerId[]).map((id) => (
            <button
              key={id}
              aria-pressed={c.sampler === id}
              onClick={() => change({ sampler: id, targetAccept: id === 'hmc' ? 0.65 : 0.8 })}
            >
              <b>{id === 'gibbs' ? 'Gibbs' : id.toUpperCase()}</b>
              <small>{samplerNames[id]}</small>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2>目标后验分布</h2>
        <div className="targets">
          {(Object.keys(targetNames) as TargetId[]).map((id) => (
            <button key={id} aria-pressed={c.target === id} onClick={() => change({ target: id })}>
              <Profile id={id} />
              <span>{targetNames[id][0]}</span>
              <i />
            </button>
          ))}
        </div>
        {c.target === 'correlated_gaussian' && (
          <Range
            label="相关系数 ρ"
            value={c.rho}
            min={-0.98}
            max={0.98}
            step={0.01}
            onChange={(rho) => change({ rho })}
          />
        )}
        {c.target === 'rosenbrock' && (
          <Range
            label="弯曲程度 b"
            value={c.curvature}
            min={0.15}
            max={0.8}
            step={0.01}
            onChange={(curvature) => change({ curvature })}
          />
        )}
        {c.target === 'bimodal_mixture' && (
          <>
            <div className="inline-row">
              <span>峰数</span>
              <Segment
                label="峰数"
                value={c.modes}
                items={[
                  [2, '双峰'],
                  [3, '三峰'],
                ]}
                onChange={(modes) => change({ modes })}
              />
            </div>
            <Range
              label="峰间距 d"
              value={c.separation}
              min={1.2}
              max={3.2}
              step={0.05}
              onChange={(separation) => change({ separation })}
            />
          </>
        )}
        {c.target === 'neals_funnel' && (
          <div className="inline-row">
            <span>显示空间</span>
            <Segment
              label="显示空间"
              value={c.viewSpace}
              items={[
                ['sampling', '采样'],
                ['original', '原始'],
              ]}
              onChange={(viewSpace) => change({ viewSpace })}
            />
          </div>
        )}
      </section>
      <section>
        <h2>核心超参数</h2>
        {c.sampler === 'gibbs' ? (
          <p className="muted">依次按两个条件分布更新坐标。</p>
        ) : (
          <Range
            label={grad ? '积分步长 ε' : '提议步长 ε'}
            value={c.epsilon}
            min={0.01}
            max={2}
            step={0.01}
            onChange={(epsilon) => change({ epsilon })}
          />
        )}
        {c.sampler === 'hmc' && (
          <Range
            label="蛙跳步数 L"
            value={c.steps}
            min={1}
            max={50}
            step={1}
            onChange={(steps) => change({ steps })}
          />
        )}
        {c.sampler === 'nuts' && (
          <Range
            label="最大树深"
            value={c.maxTreeDepth}
            min={1}
            max={10}
            step={1}
            onChange={(maxTreeDepth) => change({ maxTreeDepth })}
          />
        )}
        {grad && (
          <>
            <div className="switches">
              <Switch
                label="适配步长"
                on={c.adaptStepSize}
                change={() => change({ adaptStepSize: !c.adaptStepSize })}
              />
              <Switch
                label="适配质量"
                on={c.adaptMassMatrix}
                change={() => change({ adaptMassMatrix: !c.adaptMassMatrix })}
              />
            </div>
            {c.adaptStepSize && (
              <Range
                label="目标接受率 δ"
                value={c.targetAccept}
                min={0.55}
                max={0.99}
                step={0.01}
                onChange={(targetAccept) => change({ targetAccept })}
              />
            )}
          </>
        )}
      </section>
      <section>
        <h2>链与展示设置</h2>
        <div className="inline-row">
          <span>并行链数</span>
          <Segment
            label="并行链数"
            value={c.chains}
            items={[
              [1, '1'],
              [2, '2'],
              [3, '3'],
              [4, '4'],
            ]}
            onChange={(chains) => change({ chains })}
          />
        </div>
        <div className="fields">
          {(
            [
              ['warmup', '预热步数', 0, 4000],
              ['seed', '随机种子', 0, 4294967295],
            ] as const
          ).map(([key, label, min, max]) => (
            <label key={key}>
              {label}
              <input
                key={c[key]}
                type="number"
                min={min}
                max={max}
                defaultValue={c[key]}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                onBlur={(e) => {
                  const n = e.currentTarget.valueAsNumber;
                  if (Number.isInteger(n) && n >= min && n <= max && n !== c[key]) {
                    change({ [key]: n });
                  } else {
                    e.currentTarget.value = String(c[key]);
                  }
                }}
              />
            </label>
          ))}
        </div>
        <div className="switches">
          <Switch label="显示预热" on={warm} change={toggleWarm} />
          <Switch label="步内轨迹" on={trails} change={toggleTrails} />
        </div>
      </section>
    </aside>
  );
}
