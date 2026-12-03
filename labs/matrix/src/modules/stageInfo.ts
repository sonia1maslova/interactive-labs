import { smootherstep } from '../math/easing';
import { eigen2 } from '../math/eigen2';
import { det2, transformAt } from '../math/mat2';
import { det3, I3, mix3 } from '../math/mat3';
import { fmt, type Scene } from './types';
export function stageInfo(s: Scene) {
  const t = s.t;
  switch (s.module) {
    case 'transform':
      return {
        title: '线性变换与秩',
        tex: 'T(\\mathbf x)=A\\mathbf x',
        detail: '定向面积  ' + fmt(det2(transformAt(s.A, t)), 3),
        stops: ['I', 'A'],
        hint: '拖拽基向量 · Shift 吸附',
      };
    case 'svd':
      return {
        title: 'SVD 分解剧场',
        tex: 'A=U\\Sigma V^{\\mathsf T}',
        detail:
          t < 1 / 3
            ? '第一幕 · 输入主轴对齐'
            : t < 2 / 3
              ? '第二幕 · 沿主轴拉伸'
              : '第三幕 · 输出空间定向',
        stops: ['I', 'Vᵀ', 'Σ', 'U'],
        hint: '拖动时间轴，观察三幕分解',
      };
    case 'eigen': {
      const k = eigen2(s.A).kind;
      return {
        title: '特征值与相平面',
        tex: 'A\\mathbf v=\\lambda\\mathbf v',
        detail: {
          complex: '共轭复根',
          'real-distinct': '两个不同实根',
          'repeated-scalar': '重根 · 标量矩阵',
          'repeated-defective': '重根 · 亏损矩阵',
        }[k],
        stops: ['k = 0', '2', '4', '6', '8'],
        hint: '拖拽初值 x₀ · 观察离散轨道',
      };
    }
    case 'projection':
      return s.sub === 'qr'
        ? {
            title: 'Gram–Schmidt 正交化',
            tex: 'A=QR',
            detail: [
              '第一幕 · 归一化',
              '第二幕 · 提取投影',
              '第三幕 · 减去平行分量',
              '第四幕 · 单位正交基',
            ][Math.min(3, Math.floor(t * 4))],
            stops: ['a₁', 'q₁', '投影', '正交化', 'q₂'],
            hint: '拖拽两个输入向量',
          }
        : s.sub === 'lsq'
          ? {
              title: '最小二乘回归几何',
              tex: '\\min_{\\beta}\\lVert X\\beta-y\\rVert_2^2',
              detail: '观测点到拟合直线的竖直残差',
              stops: ['观测', '残差'],
              hint: '拖拽任意数据点',
            }
          : {
              title: '向量正交投影',
              tex: '\\hat b=Pb,\\quad e=b-\\hat b',
              detail: '垂足给出到子空间的最近距离',
              stops: ['b', '投影'],
              hint: '拖拽向量 a 与 b',
            };
    case 'pca3d':
      return s.sub === '3d'
        ? {
            title: '三维线性变换',
            tex: 'V(t)=|\\det M(t)|',
            detail: '当前体积  ' + fmt(Math.abs(det3(mix3(I3, s.B, smootherstep(t)))), 3),
            stops: ['I₃', 'A'],
            hint: '拖动旋转视角 · 滚轮缩放',
          }
        : {
            title: '协方差与白化',
            tex:
              s.white === 'pca'
                ? 'W_{\\mathrm{PCA}}=\\Lambda^{-1/2}Q^T'
                : 'W_{\\mathrm{ZCA}}=Q\\Lambda^{-1/2}Q^T',
            detail:
              t === 0
                ? '原始点云 · 样本协方差'
                : t === 1
                  ? '白化完成 · 单位协方差'
                  : '白化变换进行中',
            stops: ['原始', '白化'],
            hint: '原始帧可拖拽主轴 · 滚轮缩放',
          };
  }
}
