import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const queries = {
  mcmc: 'preset=canyon&theme=light',
  matrix: 'module=svd&theme=ivory',
  'info-prior': 'module=entropy&preset=kl_asymmetry&theme=light',
  'neural-signal': 'module=splice&preset=seam_ringing&theme=light',
  dependence: 'module=spatial&preset=smooth_null&theme=light',
};

export const trackQueries = {
  'linear-algebra': '#/',
  'bayesian-info': '#/',
  'statistical-inference': '#/',
  'signal-dynamics': '#/',
};

// A selection for only one package kind excludes the other kind.
function select(kind, args) {
  const registry = kind === 'labs' ? queries : trackQueries;
  const other = kind === 'labs' ? 'tracks' : 'labs';
  let selected = Object.keys(registry);
  let ownFlag = false;
  let otherFlag = false;
  for (const arg of args) {
    const match = /^--(labs|tracks|skip)=([a-z0-9,-]+)$/.exec(arg);
    if (!match) {
      throw Error('Unknown argument: ' + arg);
    }
    const [, flag, value] = match;
    const ids = value.split(',');
    for (const id of ids) {
      const valid =
        (flag !== 'tracks' && Object.hasOwn(queries, id)) ||
        (flag !== 'labs' && Object.hasOwn(trackQueries, id));
      if (!valid) {
        throw Error('Unknown id in ' + arg);
      }
    }
    if (flag === other) {
      otherFlag = true;
    }
    if (flag === kind) {
      ownFlag = true;
      selected = selected.filter((id) => ids.includes(id));
    }
    if (flag === 'skip') {
      selected = selected.filter((id) => !ids.includes(id));
    }
  }
  return otherFlag && !ownFlag ? [] : selected;
}

export function selectedLabs(args = process.argv.slice(2)) {
  return select('labs', args);
}

export function selectedTracks(args = process.argv.slice(2)) {
  return select('tracks', args);
}
