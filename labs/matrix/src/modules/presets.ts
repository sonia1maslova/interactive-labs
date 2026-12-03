import { I2, rotation, type Vec2 } from '../math/mat2';
import { I3 } from '../math/mat3';
import { type ModuleId, moduleIds, type Scene, type Sub } from './types';
export interface Preset {
  id: string;
  name: string;
  patch: Partial<Scene>;
}
const p = (id: string, name: string, patch: Partial<Scene>): Preset => ({ id, name, patch });
export const samples: Vec2[] = [
  [-2.4, -1.2],
  [-1.6, -0.15],
  [-0.6, -0.55],
  [0.45, 0.85],
  [1.45, 0.65],
  [2.35, 1.85],
];
const transform = [
  p('identity', '单位矩阵', { A: I2 }),
  p('rotation', '旋转 60°', { A: rotation(Math.PI / 3) }),
  p('shear', '水平剪切', { A: [1, 1.2, 0, 1] }),
  p('scale', '非均匀缩放', { A: [1.8, 0, 0, 0.65] }),
  p('reflection', '镜像反射', { A: [-Math.sqrt(0.75), 0.5, 0.5, Math.sqrt(0.75)] }),
  p('rank1', '秩 1 塌缩', { A: [1.5, 0.75, 0.8, 0.4] }),
  p('projection', '投影至 y = x', { A: [0.5, 0.5, 0.5, 0.5] }),
  p('zero', '零矩阵', { A: [0, 0, 0, 0] }),
];
const svd = [
  p('shear', '剪切拉伸', { A: [1.7, 1.1, 0.2, 1] }),
  p('ill', '高条件数', { A: [1.4, 0, 0, 0.1] }),
  p('rank1', '奇异秩 1', transform[5].patch),
  p('spd', '对称正定', { A: [1.6, 0.6, 0.6, 1.1] }),
  p('reflection', '旋转与反射', { A: [1.4, 0.65, 0.35, -0.8] }),
  p('near-circle', '近圆微扰', { A: [1.02, 0.015, 0.01, 0.99] }),
];
const turn = (r: number) => rotation(0.55).map((x) => x * r) as Scene['A'];
const eigen = [
  p('saddle', '双曲鞍点', { A: [1.28, 0.32, 0.18, 0.62] }),
  p('sink', '稳定节点', { A: [0.66, 0.25, 0, 0.84] }),
  p('jordan', '亏损剪切', { A: [1, 0.7, 0, 1] }),
  p('rotation', '纯旋转中心', { A: rotation(0.63) }),
  p('spiral-in', '螺旋吸引', { A: turn(0.86) }),
  p('spiral-out', '螺旋发散', { A: turn(1.14) }),
];
const project = [
  p('oblique', '斜向投影', { A: [1.8, 0.65, 0.7, 1.9] }),
  p('orthogonal', '正交向量', { A: [1.6, -0.7, 0.7, 1.6] }),
  p('parallel', '平行向量', { A: [1.2, 2.4, 0.6, 1.2] }),
  p('horizontal', '水平子空间', { A: [1.8, 1.2, 0, 1.7] }),
];
const qr = [
  p('oblique', '斜交基', { A: [1.65, 0.7, 0.55, 1.8] }),
  p('orthogonal', '正交基', project[1].patch),
  p('parallel', '线性相关', project[2].patch),
  p('identity', '标准基', { A: I2 }),
];
const lsq = [
  p('sample', '正向趋势', { points: samples }),
  p('negative', '负向趋势', { points: samples.map(([x, y]) => [x, -y]) }),
  p('exact', '精确共线', { points: samples.map(([x]) => [x, 0.6 * x + 0.25]) }),
  p('outlier', '含离群点', { points: samples.map(([x, y], i) => [x, i === 4 ? -1.7 : y]) }),
];
const pca = [
  p('correlated', '正相关点云', { cloud: [1.35, 0.85, 0.74, 0] }),
  p('negative', '负相关点云', { cloud: [1.3, 0.8, -0.8, 0] }),
  p('round', '各向同性', { cloud: [1, 1, 0, 0] }),
  p('narrow', '狭长分布', { cloud: [1.8, 0.45, 0.72, 0.24] }),
];
const three = [
  p('shear', '三维剪切', { B: [1, 0.65, 0, 0, 1, 0.45, 0, 0, 1] }),
  p('rotation', '绕轴旋转', { B: [0.5, -Math.sqrt(0.75), 0, Math.sqrt(0.75), 0.5, 0, 0, 0, 1] }),
  p('scale', '各向异性缩放', { B: [1.6, 0, 0, 0, 0.65, 0, 0, 0, 1.3] }),
  p('reflection', '镜像反射', { B: [-1, 0, 0, 0, 1, 0, 0, 0, 1] }),
  p('rank2', '塌缩至平面', { B: [1, 0, 0.55, 0, 1, 0.45, 0.4, 0.2, 0.31] }),
  p('rank1', '塌缩至直线', { B: [1, 0.65, 0.4, 0.5, 0.325, 0.2, 0.75, 0.4875, 0.3] }),
];
export function presets(module: ModuleId, sub: Sub) {
  switch (module) {
    case 'transform':
      return transform;
    case 'svd':
      return svd;
    case 'eigen':
      return eigen;
    case 'projection':
      return sub === 'lsq' ? lsq : sub === 'qr' ? qr : project;
    case 'pca3d':
      return sub === '3d' ? three : pca;
  }
}
export function defaultSub(m: ModuleId): Sub {
  return m === 'pca3d' ? 'pca' : 'project';
}
export function initialScene(query: URLSearchParams): Scene {
  const m = query.get('module') as ModuleId;
  const module = moduleIds.includes(m) ? m : 'transform';
  const sub =
    ((module === 'projection'
      ? ['project', 'lsq', 'qr']
      : module === 'pca3d'
        ? ['pca', '3d']
        : []
    ).find((k) => k === query.get('sub')) as Sub) ?? defaultSub(module);
  const options = presets(module, sub);
  const preset =
    options.find((p) => p.id === query.get('preset')) ?? options[module === 'transform' ? 2 : 0];
  const raw = query.get('t');
  const t =
    raw !== null && raw.trim() !== '' && Number.isFinite(Number(raw))
      ? Math.max(0, Math.min(1, Number(raw)))
      : module === 'pca3d' && sub === 'pca'
        ? 0
        : 1;
  return {
    module,
    sub,
    A: I2,
    B: I3,
    v: module === 'eigen' ? [1.05, 0.62] : [0.65, 1.7],
    points: samples,
    cloud: [1.35, 0.85, 0.74, 0],
    testVector: false,
    lowRank: false,
    squares: true,
    errors: false,
    white: 'zca',
    theme: query.get('theme') === 'obsidian' ? 'obsidian' : 'ivory',
    t,
    preset: preset.id,
    ...preset.patch,
  };
}
