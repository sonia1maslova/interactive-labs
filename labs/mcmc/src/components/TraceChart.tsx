import type { Axis, StepRecord } from '../engine/types';
import { ChartSvg } from './ChartSvg';
export function TraceChart({
  chains,
  axis,
  warmup,
  showWarm,
}: {
  chains: StepRecord[][];
  axis: Axis;
  warmup: number;
  showWarm: boolean;
}) {
  const rows = showWarm ? chains : chains.map((c) => c.slice(warmup));
  const length = Math.max(0, ...rows.map((c) => c.length));
  if (!length) {
    return <div className="chart-empty">等待采样记录</div>;
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const c of rows) {
    for (const s of c) {
      lo = Math.min(lo, s.displayQ[axis]);
      hi = Math.max(hi, s.displayQ[axis]);
    }
  }
  const pad = (hi - lo) * 0.06 || 0.5;
  lo -= pad;
  hi += pad;
  const xpos = (i: number) => 34 + (260 * i) / Math.max(1, length - 1);
  const boundary = xpos(Math.max(0, Math.min(warmup, length) - 0.5));
  return (
    <ChartSvg label="各链的参数轨迹，红线标记发散迭代">
      {(h) => {
        const span = Math.max(8, h - 26);
        const ypos = (y: number) => 8 + (span * (hi - y)) / (hi - lo);
        return (
          <>
            {showWarm && warmup > 0 && (
              <>
                <rect
                  x="34"
                  y="6"
                  width={Math.min(260, boundary - 34)}
                  height={span + 2}
                  fill="var(--bg-surface-subtle)"
                />
                <line
                  x1={boundary}
                  x2={boundary}
                  y1="6"
                  y2={8 + span}
                  stroke="var(--ink-muted)"
                  strokeDasharray="3 3"
                />
              </>
            )}
            {[0, 0.5, 1].map((v) => (
              <g key={v}>
                <line className="gridline" x1="34" x2="294" y1={8 + v * span} y2={8 + v * span} />
                <text x="29" y={11 + v * span} textAnchor="end">
                  {(hi - v * (hi - lo)).toFixed(1)}
                </text>
              </g>
            ))}
            {rows.map((c, k) => {
              const stride = Math.max(1, Math.floor(c.length / 950));
              const p = c.filter((_, i) => i % stride === 0 || i === c.length - 1);
              return (
                <g key={k}>
                  <polyline
                    fill="none"
                    stroke={'var(--chain-' + (k + 1) + ')'}
                    strokeWidth="1.15"
                    vectorEffect="non-scaling-stroke"
                    points={p
                      .map(
                        (s, j) =>
                          xpos(Math.min(j * stride, c.length - 1)) + ',' + ypos(s.displayQ[axis]),
                      )
                      .join(' ')}
                  />
                  <path
                    stroke="var(--semantic-danger)"
                    strokeWidth="1.2"
                    d={c.map((s, i) => (s.divergent ? 'M' + xpos(i) + ' 2v4' : '')).join('')}
                  />
                </g>
              );
            })}
            {[0, 0.5, 1].map((v) => (
              <text
                key={v}
                x={34 + 260 * v}
                y={h - 3}
                textAnchor={v === 0 ? 'start' : v === 1 ? 'end' : 'middle'}
              >
                {Math.round(1 + v * (length - 1) + (showWarm ? 0 : warmup))}
              </text>
            ))}
          </>
        );
      }}
    </ChartSvg>
  );
}
