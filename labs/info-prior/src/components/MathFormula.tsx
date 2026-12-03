import katex from 'katex';
import { useMemo } from 'react';
import 'katex/dist/katex.min.css';
export function MathFormula({ tex }: { tex: string }) {
  const html = useMemo(
    () => katex.renderToString(tex, { throwOnError: true, output: 'htmlAndMathml', trust: false }),
    [tex],
  );
  return <span className="formula" dangerouslySetInnerHTML={{ __html: html }} />;
}
