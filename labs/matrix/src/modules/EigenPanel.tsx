import { eigen2 } from '../math/eigen2';
import { type Vec2 } from '../math/mat2';
import { Editor, type PanelProps, Presets, Readings, Section, Slider } from './PanelParts';
import { fmt } from './types';
export const rootText = ([a, b]: Vec2) =>
  fmt(a) + (b ? (b > 0 ? ' + ' : ' − ') + fmt(Math.abs(b)) + 'i' : '');
export function EigenPanel(props: PanelProps) {
  const { s, set } = props;
  const d = eigen2(s.A);
  const note =
    d.kind === 'complex'
      ? '灰色虚线是单位圆，蓝色细虚线经过两个共轭根。蓝圈在单位圆内时，轨道趋近原点。在单位圆外时，非零轨道向外发散。'
      : d.kind === 'repeated-defective'
        ? '两个根重合，却只有一条独立特征方向。沿这条直线的向量变换后仍留在直线上。'
        : d.kind === 'repeated-scalar'
          ? '矩阵对每个方向做相同的缩放。所有过原点的直线都是不变直线。'
          : '沿金色或紫色直线的向量保持在同一直线上。负特征值会让箭头反向。';
  return (
    <>
      <Editor {...props} />
      <Presets {...props} />
      <Section title="特征根连续过渡">
        <Slider
          name="实根 → 重根 → 复根"
          value={Math.max(-1, Math.min(1, -s.A[2]))}
          min={-1}
          max={1}
          change={(v) => set({ A: [1, 0.72, -v, 1], preset: '' })}
        />
      </Section>
      <Readings
        items={[
          ['\\lambda_1', rootText(d.values[0])],
          ['\\lambda_2', rootText(d.values[1])],
          ['\\Delta', fmt(d.discriminant, 3)],
          ['\\rho(A)', fmt(Math.max(...d.values.map((v) => Math.hypot(...v))), 3)],
        ]}
        note={note}
      />
    </>
  );
}
