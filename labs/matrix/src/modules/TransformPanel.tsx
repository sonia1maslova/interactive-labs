import { det2, frobeniusNorm2, rank2, trace2 } from '../math/mat2';
import { Editor, type PanelProps, Presets, Readings, Section, Toggle } from './PanelParts';
import { fmt } from './types';
export function TransformPanel(props: PanelProps) {
  const { s, set } = props;
  const d = det2(s.A);
  const r = rank2(s.A);
  const note =
    r === 0
      ? '所有向量都落到原点。整个输入平面都是零空间。'
      : r === 1
        ? '整个平面压到一条直线上。沿玫红虚线的向量全部落到原点。'
        : d < 0
          ? '两个基向量的绕行方向反转。斜线区域的面积是原单位正方形的 ' + fmt(Math.abs(d)) + ' 倍。'
          : Math.abs(d - 1) < 1e-9
            ? '单位正方形变换后的面积仍为 1。观察两条基向量的夹角和长度，便能看出形状是否改变。'
            : '单位正方形的面积变为 ' + fmt(d) + '。两列分别给出横向与纵向单位向量的落点。';
  return (
    <>
      <Editor {...props} />
      <Presets {...props} />
      <Section title="画布图层">
        <Toggle checked={s.testVector} onChange={(v) => set({ testVector: v })}>
          测试向量 v 与它的像 Av
        </Toggle>
      </Section>
      <Readings
        items={[
          [String.raw`\det(A)`, fmt(d)],
          [String.raw`\operatorname{rank}(A)`, String(r)],
          [String.raw`\operatorname{tr}(A)`, fmt(trace2(s.A))],
          [String.raw`\lVert A\rVert_F`, fmt(frobeniusNorm2(s.A))],
        ]}
        note={note}
      />
    </>
  );
}
