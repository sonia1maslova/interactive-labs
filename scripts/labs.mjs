import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const queries = {
  mcmc: 'preset=canyon&theme=light',
  matrix: 'module=svd&theme=ivory',
  'info-prior': 'module=entropy&preset=kl_asymmetry&theme=light',
  'neural-signal': 'module=splice&preset=seam_ringing&theme=light',
  dependence: 'module=spatial&preset=smooth_null&theme=light',
}

export function selectedLabs(args = process.argv.slice(2)) {
  let selected = Object.keys(queries)
  for (const arg of args) {
    const match = /^--(labs|skip)=([a-z,-]+)$/.exec(arg)
    if (!match) throw Error('Unknown argument: ' + arg)
    const ids = match[2].split(',')
    if (ids.some(id => !Object.hasOwn(queries, id))) throw Error('Unknown lab in ' + arg)
    selected = selected.filter(id => match[1] === 'labs' ? ids.includes(id) : !ids.includes(id))
  }
  return selected
}
