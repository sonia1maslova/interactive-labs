// Sample the curves in SVG coordinates so each plate scales with its card.
function curve(steps: number, point: (t: number) => number[]) {
  return Array.from(
    { length: steps + 1 },
    (_, i) =>
      (i ? 'L' : 'M') +
      point(i / steps)
        .map((coordinate) => coordinate.toFixed(2))
        .join(' '),
  ).join(' ');
}
export function Surface() {
  function project(x: number, y: number) {
    const z =
      Math.exp(-((x + 0.22) ** 2 * 4 + (y - 0.12) ** 2 * 3)) +
      0.67 * Math.exp(-((x - 0.63) ** 2 * 7 + (y + 0.55) ** 2 * 5));
    return [180 + 98 * x + 64 * y, 114 - 19 * x + 27 * y - 93 * z];
  }
  return (
    <svg className="surface" viewBox="0 0 360 166" fill="none" aria-hidden="true">
      {Array.from({ length: 31 }, (_, i) => {
        const gridCoordinate = i / 15 - 1;
        return (
          <g key={i} stroke="currentColor" strokeWidth=".8">
            <path d={curve(64, (t) => project(gridCoordinate, 2 * t - 1))} />
            <path d={curve(64, (t) => project(2 * t - 1, gridCoordinate))} />
          </g>
        );
      })}
    </svg>
  );
}
export function Plate({ kind }: { kind: 'entropy' | 'signal' | 'preview' }) {
  if (kind === 'preview') {
    return (
      <div className="plate fallback">
        <Surface />
        <small>实验室预览待更新</small>
      </div>
    );
  }
  return (
    <svg
      className="plate"
      viewBox="0 0 400 250"
      role="img"
      aria-label={kind === 'entropy' ? '两条概率密度曲线' : '振荡信号与相位分布'}
    >
      <g fill="none" stroke="currentColor">
        {kind === 'entropy' ? (
          <>
            <path opacity=".4" d="M40 189h320M50 198V48" />
            {[
              [0.4, 0.1],
              [0.62, 0.15],
            ].map(([mu, s], i) => (
              <path
                key={mu}
                strokeWidth="2.2"
                strokeDasharray={i ? '5 3' : undefined}
                fill="currentColor"
                fillOpacity=".05"
                d={curve(140, (t) => [
                  50 + 300 * t,
                  188 - (13 / s) * Math.exp(-0.5 * ((t - mu) / s) ** 2),
                ])}
              />
            ))}
          </>
        ) : (
          <>
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                strokeWidth="1.6"
                d={curve(220, (t) => [
                  24 + 192 * t,
                  78 +
                    i * 46 -
                    (8 + 6 * Math.cos(t * Math.PI * 4)) * Math.sin(t * Math.PI * (6 + i * 7)),
                ])}
              />
            ))}
            {[20, 39, 58].map((radius) => (
              <circle key={radius} cx="305" cy="126" r={radius} opacity=".30" />
            ))}
            <path d="M242 126h126M305 63v126" opacity=".32" />
            {Array.from({ length: 32 }, (_, i) => {
              const angle = (i * Math.PI) / 16;
              const radius = 10 + 44 * Math.exp(2.8 * (Math.cos(angle - 0.7) - 1));
              return (
                <path
                  key={i}
                  strokeWidth="2"
                  d={`M305 126l${radius * Math.cos(angle)} ${-radius * Math.sin(angle)}`}
                />
              );
            })}
          </>
        )}
      </g>
      <g fill="currentColor" fontFamily="Georgia, serif" fontSize="14" fontStyle="italic">
        {kind === 'entropy' ? (
          <>
            <text x="141" y="45">
              p(x)
            </text>
            <text x="252" y="88">
              q(x)
            </text>
          </>
        ) : (
          <>
            <text x="25" y="46">
              x(t)
            </text>
            <text x="297" y="48">
              φ
            </text>
          </>
        )}
      </g>
    </svg>
  );
}
