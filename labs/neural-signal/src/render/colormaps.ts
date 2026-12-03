const stops = [0, 0.25, 0.55, 0.8, 1];
const ramps = [
  ['#FAF8F3', '#E6EFEA', '#68A3A2', '#C97A16', '#B93126'],
  ['#131922', '#17303C', '#2D7A8A', '#F59E0B', '#FB5A4E'],
];
export function colorTable(dark: boolean) {
  const colors = ramps[Number(dark)].map((h) =>
    [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  );
  return Array.from({ length: 256 }, (_, i) => {
    const t = i / 255;
    const upper = Math.max(
      1,
      stops.findIndex((v) => v >= t),
    );
    const lower = upper - 1;
    const w = (t - stops[lower]) / (stops[upper] - stops[lower]);
    return colors[lower].map((v, c) => Math.round(v * (1 - w) + colors[upper][c] * w));
  });
}
