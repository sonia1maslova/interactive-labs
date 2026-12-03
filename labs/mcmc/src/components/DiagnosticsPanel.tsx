import { useMemo, useState } from 'react';
import { computeACF, computeEBFMI, computeESS, computeRankSplitRhat } from '../engine/diagnostics';
import { mean } from '../engine/mathUtils';
import type { Runner } from '../engine/runner';
import type { Axis, Point, PresetId } from '../engine/types';
import { AcfChart } from './AcfChart';
import { Segment } from './ControlRail';
import { EnergyChart } from './EnergyChart';
import { InsightCard } from './InsightCard';
import { RegressionDataCard } from './RegressionDataCard';
import { TraceChart } from './TraceChart';
export type Tab = 'acf' | 'energy';
const format = (v: number | null, d = 0) =>
  v === null ? '—' : v === Infinity ? '∞' : v.toFixed(d);
function Kpi({
  name,
  value,
  sub,
  title,
  state = '',
}: {
  name: string;
  value: string;
  sub: string;
  title: string;
  state?: string;
}) {
  return (
    <div
      tabIndex={0}
      className={'kpi ' + state}
      title={title}
      aria-label={name + ' ' + value + '。' + title}
    >
      <div>
        <span>{name}</span>
        {state && <i />}
      </div>
      <b>{value}</b>
      <small>{sub}</small>
      <span role="tooltip" className="metric-tip">
        {title}
      </span>
    </div>
  );
}
export function DiagnosticsPanel({
  r,
  version,
  id,
  warm,
  tab,
  setTab,
  act,
  points,
  custom,
}: {
  r: Runner;
  version: number;
  id: PresetId;
  warm: boolean;
  tab: Tab;
  setTab: (t: Tab) => void;
  act: () => void;
  points: (p: Point[]) => void;
  custom: boolean;
}) {
  const [axis, setAxis] = useState<Axis>(0);
  const c = r.config;
  const grad = c.sampler === 'nuts' || c.sampler === 'hmc';
  const labels = r.displayTarget.paramLabels;
  const stats = useMemo(() => {
    const chains = r.chains.map((ch) => ch.records);
    const post = chains.map((ch) => ch.filter((s) => !s.isWarmup));
    const all = post.flat();
    const dimensions = ([0, 1] as const).map((a) => {
      const vals = post.map((ch) => ch.map((s) => s.displayQ[a]));
      const n = Math.min(...vals.map((ch) => ch.length));
      const aligned = vals.map((ch) => ch.slice(ch.length - n));
      return { rhat: computeRankSplitRhat(aligned), ...computeESS(aligned), acf: computeACF(vals) };
    });
    const energies = post.map((ch) =>
      ch.flatMap((s) => (s.energy === undefined ? [] : [s.energy])),
    );
    const [a, b] = dimensions;
    const worst = (x: number | null, y: number | null, fn: (x: number, y: number) => number) =>
      x === null || y === null ? null : fn(x, y);
    const regressionDraws = post.flatMap((ch) =>
      ch.slice(-Math.ceil(24 / chains.length)).map((s) => s.q),
    );
    return {
      chains,
      all,
      energies,
      dimensions,
      regressionDraws,
      rhat: worst(a.rhat, b.rhat, Math.max),
      bulk: worst(a.bulkEss, b.bulkEss, Math.min),
      tail: worst(a.tailEss, b.tailEss, Math.min),
      bfmi: computeEBFMI(energies),
      div: all.filter((s) => s.divergent).length,
      accept: all.length
        ? mean(all.map((s) => (c.sampler === 'nuts' ? s.acceptProb : Number(s.accepted))))
        : null,
    };
  }, [r, version, c.sampler]);
  const breakdown = stats.dimensions
    .map(
      (d, i) =>
        labels[i] +
        ' · R̂ ' +
        format(d.rhat, 3) +
        ' / Bulk ' +
        format(d.bulkEss) +
        ' / Tail ' +
        format(d.tailEss),
    )
    .join('\n');
  return (
    <aside className={'diagnostics' + (c.target === 'bayesian_regression' ? ' with-reg' : '')}>
      <div className="column-label">
        <h2>采样诊断</h2>
        <span>Diagnostics</span>
      </div>
      <section className="kpis">
        <Kpi
          name="Split-R̂"
          value={format(stats.rhat, 3)}
          sub={
            c.chains < 2
              ? '需 ≥ 2 链'
              : stats.rhat === null
                ? r.iteration <= c.warmup
                  ? '预热中'
                  : '链内波动不足'
                : '两维最大值'
          }
          title={breakdown}
          state={
            stats.rhat === null ? '' : stats.rhat > 1.05 ? 'bad' : stats.rhat > 1.01 ? 'warn' : 'ok'
          }
        />
        <Kpi
          name="Bulk-ESS"
          value={format(stats.bulk)}
          sub={'Tail ' + format(stats.tail)}
          title={breakdown}
        />
        <Kpi
          name="接受率"
          value={stats.accept === null ? '—' : format(100 * stats.accept, 1) + '%'}
          sub={grad ? '目标 ' + c.targetAccept.toFixed(2) : '预热后转移'}
          title={
            c.sampler === 'nuts' ? '各预热后树内蛙跳接受概率的逐转移平均' : '预热后接受转移占比'
          }
        />
        <Kpi
          name="发散步"
          value={String(stats.div)}
          sub="预热后转移"
          state={stats.div ? 'diverged bad' : ''}
          title="计数仅含预热后转移。红环标出积分失稳位置；若越出图界，则标出该转移的起点。"
        />
      </section>
      {c.target === 'bayesian_regression' && (
        <RegressionDataCard points={c.points} draws={stats.regressionDraws} change={points} />
      )}
      <section className="charts card">
        <div className="trace-block">
          <div className="card-heading">
            <h3>
              多链轨迹 <small>Trace</small>
            </h3>
            <Segment
              label="诊断维度"
              value={axis}
              items={[
                [0, labels[0]],
                [1, labels[1]],
              ]}
              onChange={setAxis}
            />
          </div>
          <div className="chart-area">
            <TraceChart chains={stats.chains} axis={axis} warmup={c.warmup} showWarm={warm} />
          </div>
          <div className="chart-foot">
            迭代步数{warm && c.warmup > 0 ? ' · 阴影为预热阶段' : ''}
          </div>
        </div>
        <div className="lower-block">
          <Segment
            label="诊断图表"
            value={tab}
            items={[
              ['acf', 'ACF 自相关'],
              ['energy', '哈密顿能量 E-BFMI'],
            ]}
            onChange={setTab}
          />
          <div className="chart-area">
            {tab === 'acf' ? (
              <AcfChart acf={stats.dimensions[axis].acf} n={stats.all.length} />
            ) : (
              <EnergyChart energies={stats.energies} bfmi={stats.bfmi} available={grad} />
            )}
          </div>
          <div className="chart-foot">
            {tab === 'acf' ? '滞后阶数 · 阴影为白噪声 95% 参考区间' : '能量 · 预热后样本'}
          </div>
        </div>
      </section>
      <InsightCard id={id} c={c} divergent={stats.div > 0} act={act} custom={custom} />
    </aside>
  );
}
