import { type Calibration, histogram } from '../engine/types';
export function PValueHist({ data }: { data: Calibration }) {
  const a = histogram(data.naive);
  const b = histogram(data.correct);
  const n = data.naive.length;
  const max = Math.max(n / 5, ...a, ...b);
  const base = 62;
  const height = 48;
  return (
    <div className="hist">
      <div className="section-caption">
        p 值分布{' '}
        <span>
          <i className="key danger" />
          天真 <i className="key ok" />
          校正
        </span>
      </div>
      <svg viewBox="0 0 310 82" role="img" aria-label="天真与校正检验的十桶 p 值直方图">
        <title>每桶宽 0.10，虚线表示均匀分布每桶占 10%</title>
        {a.map((v, i) => (
          <g key={i}>
            <rect
              x={5 + i * 30.2}
              y={base - (height * v) / max}
              width="11"
              height={(height * v) / max}
              fill="var(--semantic-danger)"
              opacity=".78"
            />
            <rect
              x={16.5 + i * 30.2}
              y={base - (height * b[i]) / max}
              width="11"
              height={(height * b[i]) / max}
              fill="var(--semantic-ok)"
              opacity=".86"
            />
          </g>
        ))}
        <path
          d={'M3 ' + (base - ((0.1 * n) / max) * height) + ' H307'}
          stroke="var(--ink-muted)"
          strokeDasharray="3 3"
        />
        <path d={'M3 ' + base + ' H307'} stroke="var(--border-strong)" />
        <text x="3" y="78">
          0
        </text>
        <text x="155" y="78" textAnchor="middle">
          0.5
        </text>
        <text x="306" y="78" textAnchor="end">
          1
        </text>
      </svg>
    </div>
  );
}
