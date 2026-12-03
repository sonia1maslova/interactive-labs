export const palettes = {
  light: {
    bg: '#FAF8F3',
    surface: '#FCFBF8',
    subtle: '#EFECE4',
    line: '#E4DFD3',
    strong: '#CFC8B8',
    ink: '#18222F',
    secondary: '#4C5866',
    muted: '#7C8691',
    accent: '#155E75',
    danger: '#D63B2F',
    ok: '#1F8A5B',
    amber: '#C97A16',
    indigo: '#5B4B8A',
    neutral: '#EAE6DC',
    groups: [
      '#155E75',
      '#C97A16',
      '#5B4B8A',
      '#1F8A5B',
      '#B45309',
      '#2563EB',
      '#9D174D',
      '#4D7C0F',
    ],
  },
  dark: {
    bg: '#131922',
    surface: '#181F29',
    subtle: '#212A36',
    line: '#2A3544',
    strong: '#3C4B60',
    ink: '#EDF1F5',
    secondary: '#A6B3C2',
    muted: '#6E7D8F',
    accent: '#38BDF8',
    danger: '#FB5A4E',
    ok: '#34D399',
    amber: '#F59E0B',
    indigo: '#A78BFA',
    neutral: '#293445',
    groups: [
      '#38BDF8',
      '#F59E0B',
      '#A78BFA',
      '#34D399',
      '#FB923C',
      '#60A5FA',
      '#F472B6',
      '#A3E635',
    ],
  },
};
export type Palette = typeof palettes.light;
const channels = new Map<string, number[]>();
function rgb(hex: string) {
  let x = channels.get(hex);
  if (!x) {
    x = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    channels.set(hex, x);
  }
  return x;
}
export function blend(a: string, b: string, f: number, light = 1) {
  const u = rgb(a);
  const v = rgb(b);
  const t = Math.max(0, Math.min(1, f));
  return (
    'rgb(' +
    u.map((c, i) => Math.round(Math.min(255, light * (c + (v[i] - c) * t)))).join(',') +
    ')'
  );
}
export const sigmaColor = (v: number, p: Palette) =>
  v < 0
    ? blend(p.bg, p.indigo, -v)
    : v < 0.5
      ? blend(p.bg, p.amber, 2 * v)
      : blend(p.amber, p.accent, 2 * v - 1);
export const fieldColor = (v: number, p: Palette, light = 1) =>
  blend(p.neutral, v < 0 ? p.accent : p.danger, Math.abs(v) / 2.5, light);
