import { betaI, mean, random, ss } from './math';
export type Design = 'ttest' | 'anova' | 'regression' | 'ancova';
export function fit(X: number[][], y: number[]) {
  const n = y.length;
  const p = X[0].length;
  const aug = Array.from({ length: p }, (_, j) => [
    ...Array.from({ length: p }, (_, k) => X.reduce((s, row) => s + row[j] * row[k], 0)),
    ...Array.from({ length: p }, (_, k) => Number(k === j)),
    X.reduce((s, row, i) => s + row[j] * y[i], 0),
  ]);
  for (let j = 0; j < p; j++) {
    let pivot = j;
    for (let k = j + 1; k < p; k++) {
      if (Math.abs(aug[k][j]) > Math.abs(aug[pivot][j])) {
        pivot = k;
      }
    }
    [aug[j], aug[pivot]] = [aug[pivot], aug[j]];
    const scale = aug[j][j];
    if (Math.abs(scale) < 1e-12) {
      throw Error('设计矩阵列不独立');
    }
    aug[j] = aug[j].map((v) => v / scale);
    aug.forEach((row, k) => {
      if (k !== j) {
        const factor = row[j];
        for (let i = 0; i < row.length; i++) {
          row[i] -= factor * aug[j][i];
        }
      }
    });
  }
  const beta = aug.map((row) => row[2 * p]);
  const fitted = X.map((row) => row.reduce((s, v, j) => s + v * beta[j], 0));
  const residual = y.map((v, i) => v - fitted[i]);
  const total = ss(y);
  const model = ss(fitted, mean(y));
  const resid = ss(residual, 0);
  const df = n - p;
  const F = model / (p - 1) / (resid / df);
  const t = beta[1] / Math.sqrt((resid / df) * aug[1][p + 1]);
  return {
    X,
    y,
    beta,
    fitted,
    residual,
    total,
    model,
    resid,
    F,
    t,
    p: betaI(df / 2, (p - 1) / 2, df / (df + (p - 1) * F)),
    r2: model / total,
    df,
  };
}
export function glm(design: Design, effect: number, sigma: number) {
  const rng = random(1731);
  const X: number[][] = [];
  const y: number[] = [];
  for (let i = 0; i < 36; i++) {
    const group = Number(i >= 18);
    const level = Math.floor(i / 12);
    const intensity = (i - 17.5) / 10;
    const baseline = rng.normal();
    let predictor = design === 'regression' ? intensity : group;
    let row = [1, predictor];
    if (design === 'anova') {
      predictor = level;
      row = [1, Number(level === 1), Number(level === 2)];
    } else if (design === 'ancova') {
      row = [1, group, baseline];
    }
    // The two-group and ANCOVA views use identical observations.
    const baselineEffect = design === 'ttest' || design === 'ancova' ? 0.68 * baseline : 0;
    y.push(2 + effect * predictor + baselineEffect + sigma * rng.normal());
    X.push(row);
  }
  return fit(X, y);
}
