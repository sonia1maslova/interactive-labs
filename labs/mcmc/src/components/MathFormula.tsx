import { useMemo } from 'react'
import katex from 'katex'
export function MathFormula({ tex, block = false }: { tex: string; block?: boolean }) {
  const html = useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode: block,
        output: 'htmlAndMathml',
        throwOnError: true,
        trust: false,
        strict: 'ignore',
      }),
    [tex, block],
  )
  return <span className="math" dangerouslySetInnerHTML={{ __html: html }} />
}
