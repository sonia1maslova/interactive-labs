import { MathFormula } from './MathFormula';
export type Metric = [label: string, value: string];
export function TelemetryGrid({ items }: { items: Metric[] }) {
  return (
    <dl className="telemetry">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>
            <MathFormula tex={label} />
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
