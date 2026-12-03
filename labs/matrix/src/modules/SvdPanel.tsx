import { MathFormula } from '../components/MathFormula';
import { det2, transpose2 } from '../math/mat2';
import { svd2 } from '../math/svd2';
import { Editor, type PanelProps, Presets, Readings, Section, Toggle } from './PanelParts';
import { fmt, matrixTex, significant } from './types';
export function SvdPanel(props: PanelProps) {
  const { s, set } = props;
  const d = svd2(s.A);
  const [a, b] = d.s;
  return (
    <>
      <Editor {...props} />
      <Presets {...props} />
      <Section title="低秩逼近">
        <Toggle checked={s.lowRank} onChange={(v) => set({ lowRank: v })}>
          叠加 Rank-1 与垂直误差
        </Toggle>
      </Section>
      <Section title="分解矩阵">
        <div className="factor-list">
          {[
            ['U', d.U],
            ['Σ', [a, 0, 0, b]],
            ['Vᵀ', transpose2(d.V)],
          ].map(([label, m]) => (
            <div
              key={String(label)}
              title={(m as number[]).map((n) => n.toPrecision(15)).join(', ')}
            >
              <span>{label}</span>
              <MathFormula tex={matrixTex(m as number[], 2, true)} />
            </div>
          ))}
        </div>
      </Section>
      <Readings
        items={[
          ['\\sigma_1', significant(a)],
          ['\\sigma_2', significant(b)],
          ['\\kappa', a ? fmt(b ? a / b : Infinity) : '—'],
          ['E_1', a ? fmt(100 / (1 + (b / a) ** 2), 1) + '%' : '—'],
        ]}
        note={
          !a
            ? '两条主轴都缩为零，所有输入点都落到原点。'
            : !b
              ? '第二个奇异值为零。单位圆压成一条线段，一条轴就能精确表示原变换。'
              : det2(s.A) < 0
                ? '最后一幕含反射。观察有颜色的基向量如何换到椭圆另一侧。'
                : a / b > 10
                  ? '长轴远大于短轴。舍弃第二个方向时，单位向量上的最大误差等于第二个奇异值。'
                  : '先把输入主轴转到坐标轴，再沿两轴拉伸，最后把椭圆转到输出方向。'
        }
      />
    </>
  );
}
