import { ChartSvg } from './ChartSvg';
export function AcfChart({ acf, n }: { acf: number[]; n: number }) {
  if (!acf.length) {
    return (
      <div className="chart-empty">{n ? '链内尚无波动，暂无法估计自相关。' : '等待预热后样本'}</div>
    );
  }
  const band = 1.96 / Math.sqrt(n);
  const low = Math.min(-0.12, -band, ...acf);
  const top = Math.max(1, band);
  return (
    <ChartSvg label="滞后 0 到 30 的样本自相关">
      {(height) => {
        const y = (v: number) => 6 + ((top - v) / (top - low)) * Math.max(8, height - 23);
        return (
          <>
            <rect
              x="26"
              y={y(band)}
              width="268"
              height={y(-band) - y(band)}
              fill="var(--accent-primary-soft)"
            />
            {[1, 0.5, 0].map((a) => (
              <g key={a}>
                <text x="21" y={y(a) + 3} textAnchor="end">
                  {a}
                </text>
                <line className="gridline" x1="26" x2="294" y1={y(a)} y2={y(a)} />
              </g>
            ))}
            {acf.map((v, i) => (
              <g key={i}>
                <line
                  x1={28 + i * 8.8}
                  x2={28 + i * 8.8}
                  y1={y(0)}
                  y2={y(v)}
                  stroke="var(--accent-primary)"
                  strokeWidth="2"
                  opacity={1 - (0.45 * i) / 30}
                />
                <circle cx={28 + i * 8.8} cy={y(v)} r="1.8" fill="var(--accent-primary)" />
              </g>
            ))}
            {[0, 10, 20, 30].map((i) => (
              <text key={i} x={28 + i * 8.8} y={height - 3} textAnchor="middle">
                {i}
              </text>
            ))}
          </>
        );
      }}
    </ChartSvg>
  );
}
