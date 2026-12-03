import { useLayoutEffect, useRef } from 'react';
import type { DiagnosticReport } from '../engine/types';
import { palettes } from '../render/colormaps';
import { sigmaHeatmap } from '../render/sigmaHeatmap';
export const pText = (v: number) => (v < 0.001 ? '< 0.001' : v.toFixed(3));
export function SigmaCard({
  d,
  dark,
  naive,
  structure,
}: {
  d: DiagnosticReport;
  dark: boolean;
  naive: boolean;
  structure: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    sigmaHeatmap(ref.current!, d.matrix, palettes[dark ? 'dark' : 'light'], naive);
  }, [d.matrix, dark, naive]);
  return (
    <section className="diag-card sigma-card">
      <h2>
        协方差体检 <span className="card-meta">Σ · 48 × 48</span>
      </h2>
      <div className="sigma-body">
        <div className="fingerprint">
          <canvas ref={ref} aria-label={'相关矩阵热图 · ' + structure} />
          <small>{structure}</small>
        </div>
        <div className="compression">
          <h3>
            表面样本 <i>N</i>
          </h3>
          <strong>{d.n}</strong>
          <div className="meter">
            <b />
          </div>
          <h3>
            有效独立样本{' '}
            <i>
              N<sub>eff</sub>
            </i>
          </h3>
          <strong className="teal">{d.effective.toFixed(1)}</strong>
          <div className="meter">
            <b style={{ width: (100 * d.effective) / d.n + '%' }} />
          </div>
          <small>
            样本量虚增 <b>×{(d.n / d.effective).toFixed(1)}</b>
          </small>
        </div>
      </div>
      <div className="kpis">
        <div className={d.naiveP < 0.05 && d.h0True ? 'alert' : ''}>
          <small>天真 p 值</small>
          <b>{pText(d.naiveP)}</b>
        </div>
        <div className="good">
          <small>正确方法 p 值</small>
          <b>{pText(d.correctP)}</b>
        </div>
        <div>
          <small>{d.effectLabel}</small>
          <b>{d.effect.toFixed(3)}</b>
        </div>
        <div>
          <small>校正方法</small>
          <b className="method-kpi">{d.method}</b>
        </div>
      </div>
    </section>
  );
}
