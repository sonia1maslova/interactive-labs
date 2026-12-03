const positions = [0, 0.22, 0.48, 0.76, 1];
const palettes = {
  light: ['FAF8F3', 'ECF1EC', 'C8DDD8', '82ACA7', '2C5D66'],
  dark: ['131922', '172A35', '1E4656', '2B6D7A', '56A3A6'],
};
export type Theme = keyof typeof palettes;
export function colorTable(theme: Theme) {
  const colors = palettes[theme].map((hex) =>
    [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  );
  return Array.from({ length: 256 }, (_, i) => {
    const t = i / 255;
    let k = 0;
    while (k < 3 && t > positions[k + 1]) {
      k++;
    }
    const f = (t - positions[k]) / (positions[k + 1] - positions[k]);
    return colors[k].map((v, j) => Math.round(v + (colors[k + 1][j] - v) * f));
  });
}
