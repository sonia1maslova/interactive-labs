import { MathFormula } from '../components/MathFormula';
import { col, dot, type Vec2 } from '../math/mat2';
import { mm, project, qr, regress, transpose } from '../math/qrProjection';
import { Editor, type PanelProps, Presets, Readings, Section, Toggle } from './PanelParts';
import { fmt, matrixTex } from './types';
export function ProjectionQrPanel(props: PanelProps) {
  const { s, set } = props;
  const a = col(s.A, 0);
  const b = col(s.A, 1);
  if (s.sub === 'lsq') {
    const f = regress(s.points);
    return (
      <>
        <Section title="拟合直线">
          <MathFormula
            display
            tex={
              '\\hat y = ' +
              fmt(f.intercept) +
              (f.slope < 0 ? ' - ' : ' + ') +
              fmt(Math.abs(f.slope)) +
              'x'
            }
          />
          <MathFormula
            tex={
              s.points.every((p) => p[0] === s.points[0][0])
                ? '\\hat y=\\bar y'
                : '\\hat\\beta=(X^T X)^{-1}X^T y'
            }
          />
        </Section>
        <Presets {...props} />
        <Section title="残差图层">
          <Toggle checked={s.squares} onChange={(v) => set({ squares: v })}>
            显示残差平方
          </Toggle>
        </Section>
        <Readings
          items={[
            ['R^2', fmt(f.r2, 3)],
            ['\\mathrm{RMSE}', fmt(f.rmse, 3)],
            ['\\sum e_i^2', fmt(f.sse, 3)],
            ['n', String(s.points.length)],
          ]}
          note={
            s.points.every((p) => p[0] === s.points[0][0])
              ? '横坐标全部相同，斜率无法唯一确定。图中采用零斜率，截距取观测均值。'
              : '拖动一个观测点，拟合直线会随之调整。竖直残差的平方和在这条直线上最小。'
          }
        />
      </>
    );
  }
  if (s.sub === 'qr') {
    const { Q, R } = qr([
      [s.A[0], s.A[1]],
      [s.A[2], s.A[3]],
    ]);
    const n = R.length;
    const error = Math.hypot(
      ...mm(transpose(Q), Q)
        .flat()
        .map((x, i) => x - +(i % (n + 1) === 0)),
    );
    return (
      <>
        <Editor {...props} labels={['a₁', 'a₂']} />
        <Presets {...props} />
        <Section title="正交分解">
          <div className="equations">
            {n ? (
              <>
                <MathFormula tex={'Q=' + matrixTex(Q.flat(), n)} />
                <MathFormula tex={'R=' + matrixTex(R.flat())} />
              </>
            ) : (
              <span>零矩阵 · 列空间维数为 0</span>
            )}
          </div>
        </Section>
        <Readings
          items={[
            ['\\lVert Q^TQ-I\\rVert_F', error.toExponential(1)],
            ['\\operatorname{rank}(A)', String(n)],
          ]}
          note={
            n < 2
              ? '输入向量未张成整个平面。紧凑 QR 只保留线性无关的方向。'
              : '先将第一列归一化。再从第二列减去平行于第一列的分量，剩下的方向与第一列垂直。'
          }
        />
      </>
    );
  }
  const { P, bHat, e } = project(
    a.map((x) => [x]),
    b,
  );
  const p2 = mm(P, P);
  const zero = Math.hypot(...a) === 0;
  return (
    <>
      <Editor {...props} labels={['a', 'b']} symbol="B" />
      <Presets {...props} />
      <Section title="投影矩阵">
        <div className="equations">
          <MathFormula tex={'P=' + matrixTex(P.flat())} />
          <MathFormula tex={zero ? 'P=0' : 'P=a(a^Ta)^{-1}a^T'} />
          <MathFormula tex={'a^T(b-\\hat x a)=0'} />
        </div>
      </Section>
      <Readings
        items={[
          ['\\lVert e\\rVert', fmt(Math.hypot(...e), 3)],
          ['a^Te', fmt(dot(a, e as Vec2), 3)],
          [
            '\\lVert P^2-P\\rVert_F',
            Math.hypot(...p2.flat().map((x, i) => x - P.flat()[i])).toExponential(1),
          ],
          [
            '\\lVert P^T-P\\rVert_F',
            fmt(
              Math.hypot(
                ...transpose(P)
                  .flat()
                  .map((x, i) => x - P.flat()[i]),
              ),
              2,
            ),
          ],
        ]}
        note={
          zero
            ? '方向向量为零，子空间只含原点。所有向量的投影都是零向量。'
            : '投影点 (' +
              bHat.map((x) => fmt(x)).join(', ') +
              ') 是直线上离 b 最近的点。以 b 为圆心的圆恰好在此处与直线相切。'
        }
      />
    </>
  );
}
