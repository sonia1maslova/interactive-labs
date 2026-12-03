import type { DiagnosticReport } from '../engine/types';
import { FprChart } from './FprChart';
import { type Insight, InsightCard } from './InsightCard';
import { PValueHist } from './PValueHist';
import { SigmaCard } from './SigmaCard';
export function DiagnosticsPanel({
  d,
  dark,
  naive,
  structure,
  insight,
}: {
  d: DiagnosticReport;
  dark: boolean;
  naive: boolean;
  structure: string;
  insight: Insight;
}) {
  return (
    <aside className="diagnostics" aria-label="统计诊断">
      <SigmaCard {...{ d, dark, naive, structure }} />
      <section className="diag-card calibration">
        <h2>
          蒙特卡洛对照 <span className="card-meta">{d.calibration.naive.length} 次模拟</span>
        </h2>
        <FprChart d={d} />
        <PValueHist data={d.calibration} />
      </section>
      <InsightCard {...insight} />
    </aside>
  );
}
