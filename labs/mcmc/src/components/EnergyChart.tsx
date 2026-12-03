import { mean } from '../engine/mathUtils';
import { histogram } from '../render/kde';
import { ChartSvg } from './ChartSvg';
export function EnergyChart({
  energies,
  available,
  bfmi,
}: {
  energies: number[][];
  available: boolean;
  bfmi: number | null;
}) {
  if (!available) {
    return (
      <div className="chart-empty">当前算法没有动量变量。选择 HMC 或 NUTS 可查看哈密顿能量。</div>
    );
  }
  const pooled = energies.flat();
  const center = mean(pooled);
  const marginal = pooled.map((e) => e - center);
  const diff = energies.flatMap((c) => c.slice(1).map((e, i) => e - c[i]));
  if (!diff.length) {
    return <div className="chart-empty">每条链至少需要两个预热后能量记录。</div>;
  }
  const all = marginal.concat(diff);
  const lo = all.reduce((a, b) => Math.min(a, b), 0);
  const hi = Math.max(
    lo + 0.01,
    all.reduce((a, b) => Math.max(a, b), 0),
  );
  const bins = [histogram(marginal, lo, hi, 25), histogram(diff, lo, hi, 25)];
  const max = Math.max(...bins.flat(), 1e-9);
  return (
    <div className="energy-chart">
      <div className="energy-key">
        <span>━ 边际能量</span>
        <span>━ 转移能量</span>
        <b className={bfmi !== null && bfmi < 0.3 ? 'warn' : 'ok'}>
          E-BFMI {bfmi?.toFixed(2) ?? '—'}
        </b>
      </div>
      <ChartSvg label="中心化边际能量和相邻能量差的直方图">
        {(h) => {
          const span = Math.max(8, h - 22);
          const base = 6 + span;
          return (
            <>
              {[0, 0.5, 1].map((v) => (
                <g key={v}>
                  <line className="gridline" x1="28" x2="294" y1={6 + span * v} y2={6 + span * v} />
                  <text x="23" y={9 + span * v} textAnchor="end">
                    {((1 - v) * max).toFixed(1)}
                  </text>
                </g>
              ))}
              {bins.map((row, k) => {
                const path =
                  'M28 ' +
                  base +
                  ' ' +
                  row
                    .map(
                      (v, i) =>
                        'V' +
                        (base - (v / max) * span) +
                        ' H' +
                        (28 + ((i + 1) * 266) / row.length),
                    )
                    .join(' ') +
                  ' V' +
                  base +
                  ' Z';
                return (
                  <path
                    key={k}
                    d={path}
                    fill={'var(--chain-' + (k + 1) + ')'}
                    fillOpacity=".18"
                    stroke={'var(--chain-' + (k + 1) + ')'}
                    strokeWidth="1.4"
                  />
                );
              })}
              {[0, 0.5, 1].map((v) => (
                <text key={v} x={28 + 266 * v} y={h - 3} textAnchor="middle">
                  {(lo + v * (hi - lo)).toFixed(1)}
                </text>
              ))}
            </>
          );
        }}
      </ChartSvg>
    </div>
  );
}
