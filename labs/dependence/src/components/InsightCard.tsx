import { MathFormula } from './MathFormula';
export interface Insight {
  title: string;
  text: string;
  tex: string;
  action: string;
  fixed: boolean;
  onClick: () => void;
}
export function InsightCard({ title, text, tex, action, fixed, onClick }: Insight) {
  return (
    <section className={'diag-card insight ' + (fixed ? 'fixed' : '')}>
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="insight-formula">
        <MathFormula tex={tex} />
      </div>
      <button onClick={onClick}>
        {action} <span>→</span>
      </button>
    </section>
  );
}
