import katex from 'katex';
import { memo, useMemo } from 'react';
export const MathFormula = memo(function MathFormula({
  tex,
  display = false,
}: {
  tex: string;
  display?: boolean;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: true,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return null;
    }
  }, [tex, display]);
  return html === null ? (
    <code>{tex}</code>
  ) : (
    <span className="formula" dangerouslySetInnerHTML={{ __html: html }} />
  );
});
