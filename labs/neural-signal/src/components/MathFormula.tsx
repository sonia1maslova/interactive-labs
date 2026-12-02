import { useMemo } from 'react'
import katex from 'katex'
export function MathFormula({ tex }: { tex: string }) {
  const html = useMemo(
    () =>
      katex.renderToString(tex, { throwOnError: true, output: 'htmlAndMathml', strict: 'ignore' }),
    [tex],
  )
  return <span className="math" dangerouslySetInnerHTML={{ __html: html }} />
}
