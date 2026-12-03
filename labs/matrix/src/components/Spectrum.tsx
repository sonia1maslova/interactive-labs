import { type Mat2 } from '../math/mat2';
import { svd2 } from '../math/svd2';
import { fmt } from '../modules/types';
export function Spectrum({ A }: { A: Mat2 }) {
  const [a, b] = svd2(A).s;
  return (
    <aside className="spectrum">
      <h3>奇异值谱</h3>
      {[a, b].map((v, i) => (
        <div className="spectrum-row" key={i}>
          <span>{i ? 'σ₂' : 'σ₁'}</span>
          <i>
            <b
              style={{
                width: (a ? (100 * v) / a : 0) + '%',
                background: i ? 'var(--math-eigen2)' : 'var(--math-eigen1)',
              }}
            />
          </i>
          <output>{fmt(v)}</output>
        </div>
      ))}
      <small>
        主轴能量 {a ? fmt(100 / (1 + (b / a) ** 2), 1) + '%' : '—'}　κ{' '}
        {a ? fmt(b ? a / b : Infinity, 1) : '—'}
      </small>
    </aside>
  );
}
