import { type Mat2, type Vec2 } from '../math/mat2';
import { type Mat3 } from '../math/mat3';
import { type Theme } from '../render/themePalette';
export const moduleNames = {
  transform: '线性变换与秩',
  svd: 'SVD 分解剧场',
  eigen: '特征值与相平面',
  projection: '正交投影与 QR',
  pca3d: '协方差·PCA·3D',
};
export type ModuleId = keyof typeof moduleNames;
export const moduleIds = Object.keys(moduleNames) as ModuleId[];
export type Sub = 'project' | 'lsq' | 'qr' | 'pca' | '3d';
export type CloudParams = [sx: number, sy: number, rho: number, angle: number];
export interface Scene {
  module: ModuleId;
  sub: Sub;
  A: Mat2;
  B: Mat3;
  v: Vec2;
  points: Vec2[];
  cloud: CloudParams;
  testVector: boolean;
  lowRank: boolean;
  squares: boolean;
  errors: boolean;
  white: 'pca' | 'zca';
  theme: Theme;
  t: number;
  preset: string;
}
export type Drag = (key: string, p: Vec2, shift: boolean) => void;
export const fmt = (n: number, d = 2) =>
  Number.isFinite(n)
    ? (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toFixed(d)
    : n === Infinity
      ? '∞'
      : '—';
export const significant = (n: number, digits = 4) =>
  n === 0 || !Number.isFinite(n) ? fmt(n) : Number(n.toPrecision(digits)).toString();
export const matrixTex = (a: number[], cols = 2, precise = false) =>
  '\\begin{bmatrix}' +
  Array.from({ length: Math.ceil(a.length / cols) }, (_, i) =>
    a
      .slice(i * cols, i * cols + cols)
      .map((v) => (precise ? significant(v).replace(/e([+-]?\d+)/, '\\cdot10^{$1}') : fmt(v)))
      .join('&'),
  ).join('\\\\') +
  '\\end{bmatrix}';
export type SetScene = (patch: Partial<Scene>) => void;
