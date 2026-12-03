import type { ReactNode } from 'react';
import type { Race } from '../engine/conjugate';
import type { Channel, klExperiment, mutualInfo } from '../engine/entropy';
import type { jeffreysExperiment } from '../engine/jeffreys';
import { scale, type Unit } from '../engine/quadrature';
import { MathFormula } from './MathFormula';
export const fixed = (n: number, d = 3) => (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toFixed(d);
const signed = (n: number) => (n > 0 ? '+' : '') + fixed(n, 2);
type Metric = [string, string, string?];
function Kpis({ rows }: { rows: Metric[] }) {
  return (
    <dl className="kpis">
      {rows.map(([k, v, c]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd className={c ?? ''}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="diag-panel">
      <header>
        <h3>{title}</h3>
        {note && <small>{note}</small>}
      </header>
      {children}
    </section>
  );
}
export function Intuition({
  title,
  tex,
  children,
  cta,
  click,
}: {
  title: string;
  tex: string;
  children: ReactNode;
  cta: string;
  click: () => void;
}) {
  return (
    <section className="intuition">
      <span className="intuition-label">数学直觉</span>
      <h3>{title}</h3>
      <MathFormula tex={tex} />
      <p>{children}</p>
      <button className="cta" onClick={click}>
        {cta}
      </button>
    </section>
  );
}
function Bar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="track">
        <i className={color} style={{ width: (100 * value) / Math.max(max, 1e-15) + '%' }} />
      </div>
      <output>{fixed(value)}</output>
    </div>
  );
}
export function KLDiagnostics({
  k,
  unit,
  reverse,
  flip,
}: {
  k: ReturnType<typeof klExperiment>;
  unit: Unit;
  reverse: boolean;
  flip: () => void;
}) {
  const max = Math.max(k.forward, k.reverse);
  return (
    <>
      <Kpis
        rows={[
          ['目标熵 H(P)', fixed(k.entropy)],
          ['Jensen–Shannon', fixed(k.js)],
          ['正向 KL · P → Q', fixed(k.forward), 'teal'],
          ['反向 KL · Q → P', fixed(k.reverse), 'amber'],
        ]}
      />
      <Panel title="交叉熵分解" note={unit}>
        <div className="stack-text">
          <span>H(P, Q)</span>
          <b>{fixed(k.cross)}</b>
        </div>
        <div className="stack">
          <i className="indigo" style={{ width: (100 * k.entropy) / k.cross + '%' }} />
          <i className="teal" style={{ flex: 1 }} />
        </div>
        <div className="key">
          <span>
            <i className="indigo" />
            目标熵 {fixed(k.entropy)}
          </span>
          <span>
            <i className="teal" />
            正向 KL {fixed(k.forward)}
          </span>
        </div>
      </Panel>
      <Panel title="方向不对称性" note={unit}>
        <Bar label="P → Q" value={k.forward} max={max} color="teal" />
        <Bar label="Q → P" value={k.reverse} max={max} color="amber" />
      </Panel>
      <Intuition
        title={reverse ? '为什么只贴住一个峰？' : '为什么要跨过低谷？'}
        tex={
          reverse
            ? String.raw`D_{\rm KL}(Q\Vert P)=\mathbb E_Q\!\left[\log\tfrac q p\right]`
            : String.raw`H(P,Q)=H(P)+D_{\rm KL}(P\Vert Q)`
        }
        cta={reverse ? '切换为 Forward KL（覆盖双峰）→' : '切换为 Reverse KL（锁定单峰）→'}
        click={flip}
      >
        {reverse
          ? '反向 KL 按 Q 加权。把质量放在目标密度很低的谷底会付出代价，贴近一个峰能减少这项损失。'
          : '正向 KL 按 P 加权。漏掉任何一个峰，那个峰上的样本都会付出很高的信息代价，因此最优高斯同时覆盖双峰。'}
      </Intuition>
    </>
  );
}
function InfoDiagram({ v }: { v: ReturnType<typeof mutualInfo> }) {
  return (
    <svg
      className="venn"
      viewBox="0 0 300 118"
      role="img"
      aria-label="固定几何信息图，圆面积只作示意"
    >
      <defs>
        <clipPath id="left-circle">
          <circle cx="121" cy="65" r="49" />
        </clipPath>
      </defs>
      <circle cx="121" cy="65" r="49" className="venn-x" />
      <circle cx="179" cy="65" r="49" className="venn-y" />
      <circle cx="179" cy="65" r="49" clipPath="url(#left-circle)" className="venn-i" />
      {[
        [63, 12, 'h(X)', v.hx],
        [236, 12, 'h(Y)', v.hy],
        [104, 60, 'h(X|Y)', v.hxy],
        [150, 60, 'I', v.mi],
        [197, 60, 'h(Y|X)', v.hyx],
      ].map(([x, y, n, a]) => (
        <g key={n}>
          <text x={x} y={y}>
            {n}
          </text>
          <text className="vnum" x={x} y={Number(y) + 15}>
            {signed(Number(a))}
          </text>
        </g>
      ))}
    </svg>
  );
}
function SignedBars({ v }: { v: ReturnType<typeof mutualInfo> }) {
  const vals = [v.hy, v.hyx, v.mi];
  const lo = Math.min(0, ...vals);
  const hi = Math.max(...vals);
  const zero = (-lo / (hi - lo)) * 100;
  return (
    <div className="signed-bars">
      {['h(Y)', 'h(Y|X)', 'I(X;Y)'].map((name, i) => (
        <div className="bar-row" key={name}>
          <span>{name}</span>
          <div className="signed-track">
            <b style={{ left: zero + '%' }} />
            <i
              className={['indigo', 'amber', 'teal'][i]}
              style={{
                left: zero + (vals[i] < 0 ? (100 * vals[i]) / (hi - lo) : 0) + '%',
                width: (100 * Math.abs(vals[i])) / (hi - lo) + '%',
              }}
            />
          </div>
          <output>{signed(vals[i])}</output>
        </div>
      ))}
      <span className="signed-axis">竖线为零点 · h(Y) = h(Y|X) + I(X;Y)</span>
    </div>
  );
}
export function MIDiagnostics({
  v,
  unit,
  regime,
  flip,
}: {
  v: ReturnType<typeof mutualInfo>;
  unit: Unit;
  regime: Channel;
  flip: () => void;
}) {
  const linear = regime === 'linear';
  return (
    <>
      <Kpis
        rows={[
          ['互信息 I(X;Y)', fixed(v.mi), 'teal'],
          ['总体 Pearson r', fixed(v.r)],
          ['边际熵 h(X)', fixed(v.hx)],
          ['边际熵 h(Y)', fixed(v.hy), 'indigo'],
        ]}
      />
      <Panel title="信息图与有符号分解" note={'面积示意 · ' + unit}>
        <InfoDiagram v={v} />
        <SignedBars v={v} />
        {(v.hyx < 0 || v.hxy < 0) && (
          <p className="negative-note">连续微分熵可为负，但互信息 I(X;Y) ≥ 0 恒非负。</p>
        )}
      </Panel>
      <Intuition
        title={linear ? '相关能解释多少信息？' : '零相关也可以有依赖'}
        tex={String.raw`I(X;Y)=h(Y)-h(Y\mid X)`}
        cta={linear ? '切换非线性 U 形通道（r ≈ 0 但 I > 0）→' : '切换线性高斯通道 →'}
        click={flip}
      >
        {linear
          ? '固定 X 后，Y 的条件分布变窄。固定前后熵的差，就是知道 X 所获得的关于 Y 的信息。'
          : '正负输入的平方相同，两侧的线性趋势互相抵消。知道 X 仍能确定 Y 的中心位置，因此互信息为正。'}
      </Intuition>
    </>
  );
}
export function JeffDiagnostics({
  r,
  unit,
  flip,
}: {
  r: ReturnType<typeof jeffreysExperiment>;
  unit: Unit;
  flip: () => void;
}) {
  const ok = r.maxAbsDiff < 1e-7;
  return (
    <>
      <Kpis
        rows={[
          ['推送 → 直接 · KL', fixed(r.klDiscrepancy), ok ? 'ok' : 'red'],
          ['对称 Jeffreys 散度', fixed(r.symmetric)],
          ['最大密度差', fixed(r.maxAbsDiff)],
          ['推送概率总量', fixed(r.mass)],
        ]}
      />
      <Panel title="坐标变换检验" note={unit}>
        <div className={'verdict ' + (ok ? 'ok' : 'red')}>{ok ? '✓ 自洽' : '≠ 不自洽'}</div>
        <p className="detail">
          {ok
            ? '从原坐标推送的密度与新坐标直接定义的密度重合。'
            : '先在原坐标取均匀密度再变换，与直接在新坐标取均匀密度产生了差异。'}
        </p>
        <div className="gauge">
          <i
            className={ok ? 'ok' : 'red'}
            style={{ width: 100 * Math.min(1, r.klDiscrepancy / scale(unit)) + '%' }}
          />
        </div>
        <div className="gauge-scale">
          <span>0</span>
          <span>{fixed(0.5 * scale(unit), 2)}</span>
          <span>≥ {fixed(scale(unit), 2)}</span>
        </div>
      </Panel>
      <Intuition
        title="换坐标，概率质量应相同"
        tex={String.raw`\pi_J(\theta)\,d\theta\propto\sqrt{\mathcal I(\theta)}\,d\theta`}
        cta={r.rule === 'flat' ? '切换 Jeffreys 先验消除矛盾 →' : '切换扁平先验比较差异 →'}
        click={flip}
      >
        Fisher 信息衡量模型对参数变化有多敏感。Jeffreys
        先验在每一段相等的统计距离上分配相等的概率质量。
      </Intuition>
    </>
  );
}
export function RaceDiagnostics({ r, unit, action }: { r: Race; unit: Unit; action: () => void }) {
  const k = scale(unit);
  const f = r.config.family;
  const tag = f === 'beta' ? 'Jeffreys 参考' : '弱信息参考';
  const history = r.history.slice(-60);
  const max = history.reduce((a, b) => Math.max(a, b.strong, b.ref), 1e-8);
  const points = (key: 'strong' | 'ref') =>
    history
      .map((v, i) =>
        [3 + (i / Math.max(1, history.length - 1)) * 284, 40 - (36 * v[key]) / max].join(','),
      )
      .join(' ');
  return (
    <>
      <Kpis
        rows={[
          ['样本数 n', String(r.n)],
          ['后验均值差', fixed(Math.abs(r.ref.mean - r.strong.mean)), 'ok'],
          ['偏置后验均值', fixed(r.strong.mean), 'red'],
          ['参考后验均值', fixed(r.ref.mean), 'teal'],
        ]}
      />
      <Panel title="两条后验的更新" note={unit}>
        <table className="race-table">
          <thead>
            <tr>
              <th></th>
              <th>偏置先验</th>
              <th>{tag}</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['单步惊异', fixed(r.strong.step * k), fixed(r.ref.step * k)],
              ['距初始先验 KL', fixed(r.strong.cumulative * k), fixed(r.ref.cumulative * k)],
              ['后验熵', fixed(r.strong.entropy * k), fixed(r.ref.entropy * k)],
              [
                '95% 可信区间',
                r.strong.ci.map((n) => fixed(n, 2)).join('–'),
                r.ref.ci.map((n) => fixed(n, 2)).join('–'),
              ],
            ].map(([title, a, b]) => (
              <tr key={title}>
                <th>{title}</th>
                <td>{a}</td>
                <td>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="spark-label">
          单步惊异轨迹 <span>最近 {Math.min(60, r.n + 1)} 个时点</span>
        </div>
        <svg
          className="spark"
          viewBox="0 0 290 44"
          preserveAspectRatio="none"
          aria-label="两条后验的单步惊异"
        >
          <polyline points={points('ref')} className="ref" />
          <polyline points={points('strong')} className="strong" />
        </svg>
      </Panel>
      <Intuition
        title={f === 'normal' ? '哪次观测改变最大？' : '先验的影响何时褪去？'}
        tex={String.raw`S_t=D_{\rm KL}\!\left(p_t\,\Vert\,p_{t-1}\right)`}
        cta={f === 'normal' ? '注入冲突观测，比较惊异峰 →' : '+80 样本见证先验褪色 →'}
        click={action}
      >
        {f === 'normal'
          ? '单步惊异衡量一次观测引起的后验变化。比较偏置与参考两条轨迹，看同一冲突观测如何改变它们。'
          : '两条轨迹使用完全相同的观测。随着样本增多，数据在后验中的权重增加，两条后验的均值逐渐接近。'}
      </Intuition>
    </>
  );
}
