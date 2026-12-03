import type { DiagnosticReport } from '../engine/types';
export function FprChart({ d }: { d: DiagnosticReport }) {
  const { naive, correct, intercept } = d.calibration;
  const rate = (v: number[]) => v.filter((n) => n < 0.05).length / v.length;
  const items = [
    { text: '天真独立检验', rate: rate(naive), color: 'danger' },
    ...(intercept ? [{ text: '仅随机截距 1|g', rate: rate(intercept), color: 'warn' }] : []),
    { text: '正确依赖建模', rate: rate(correct), color: 'ok' },
  ];
  const max = Math.min(
    1,
    Math.max(0.25, Math.ceil(Math.max(...items.map((i) => i.rate)) * 10) / 10),
  );
  return (
    <div className={d.naiveDirectionReversed ? 'fpr has-reversal' : 'fpr'}>
      <div className="section-caption">
        {d.h0True ? '假阳性率 (H₀ 为真)' : '拒绝率 / 检验功效 (H₁ 为真)'}
        <span>α = 0.05</span>
      </div>
      {items.map((v) => (
        <div className="bar-row" key={v.color}>
          <span>
            {v.text}
            {v.color === 'danger' && d.naiveDirectionReversed && (
              <small className="direction-badge" title="当前样本的合并 OLS 斜率与真实斜率方向相反">
                方向反转
              </small>
            )}
          </span>
          <div className="bar-track">
            <i
              style={{
                width: (v.rate / max) * 100 + '%',
                background: 'var(--semantic-' + v.color + ')',
              }}
            />
            <em style={{ left: (0.05 / max) * 100 + '%' }} />
          </div>
          <b>{(100 * v.rate).toFixed(1)}%</b>
        </div>
      ))}
      <small className="bar-reference">┆ 5% 名义水平</small>
    </div>
  );
}
