import { Icon } from '../components/Icons';
import { MathFormula } from '../components/MathFormula';
import { mul2, transpose2 } from '../math/mat2';
import { det3, rank3 } from '../math/mat3';
import { principal, whitening } from '../math/pcaWhitening';
import { cloudData } from './cloud';
import {
  Editor,
  type PanelProps,
  Presets,
  Readings,
  Section,
  Segments,
  Slider,
  Toggle,
} from './PanelParts';
import { type CloudParams, fmt, matrixTex } from './types';
export function Pca3dPanel(props: PanelProps) {
  const { s, set } = props;
  if (s.sub === '3d') {
    const d = det3(s.B);
    const r = rank3(s.B);
    return (
      <>
        <Editor {...props} />
        <Presets {...props} />
        <Readings
          items={[
            ['\\det(A)', fmt(d, 3)],
            ['\\operatorname{rank}(A)', String(r)],
            ['|\\det(A)|', fmt(Math.abs(d), 3)],
            ['\\dim\\ker A', String(3 - r)],
          ]}
          note={
            r === 2
              ? '立方体压成平面，体积降为零。金色面给出列空间，玫红虚线给出被压到原点的输入方向。'
              : r === 1
                ? '所有输出都在一条直线上。二维零空间中的向量全部映到原点。'
                : r === 0
                  ? '整个三维空间都映到原点，体积为零。'
                  : d < 0
                    ? '体积按行列式绝对值缩放，三个基向量的定向发生翻转。'
                    : '拖动可从不同角度观察棱和面。三列决定三条基向量，行列式绝对值给出体积倍数。'
          }
        />
      </>
    );
  }
  const data = cloudData(s.cloud);
  const W = whitening(data.cov, s.white, s.t);
  const C = mul2(W, mul2(data.cov, transpose2(W)));
  const [a, b] = principal(C).values;
  const change = (j: number, x: number) => {
    const v = [...s.cloud] as CloudParams;
    v[j] = x;
    set({ cloud: v, preset: '' });
  };
  return (
    <div className="pca-controls">
      <Section title="点云参数" aside="150 个样本">
        <div className="pca-sliders">
          <Slider
            name="横向标准差 σₓ"
            value={s.cloud[0]}
            min={0.2}
            max={2.5}
            change={(x) => change(0, x)}
          />
          <Slider
            name="纵向标准差 σᵧ"
            min={0.2}
            max={2.5}
            value={s.cloud[1]}
            change={(x) => change(1, x)}
          />
          <Slider
            name="相关系数 ρ"
            min={-0.95}
            max={0.95}
            value={s.cloud[2]}
            change={(x) => change(2, x)}
          />
          <Slider
            name="旋转角 θ"
            min={-180}
            max={180}
            step={1}
            unit="°"
            value={(s.cloud[3] * 180) / Math.PI}
            change={(x) => change(3, (x * Math.PI) / 180)}
          />
        </div>
      </Section>
      <Presets {...props} />
      <Section title="白化方式">
        <Segments
          value={s.white}
          items={[
            ['pca', 'PCA 白化'],
            ['zca', 'ZCA 白化'],
          ]}
          change={(v) => set({ white: v })}
        />
        <button className="whiten-play" onClick={props.replay}>
          <Icon name="play" size={12} />
          播放白化动画
        </button>
        <Toggle checked={s.errors} onChange={(v) => set({ errors: v })}>
          显示 PC1 投影与残差
        </Toggle>
      </Section>
      <Section title="当前样本协方差">
        <MathFormula tex={'\\Sigma(t)=' + matrixTex(C)} />
      </Section>
      <Readings
        items={[
          ['\\lambda_1', fmt(a, 3)],
          ['\\lambda_2', fmt(b, 3)],
          ['\\mathrm{PC1}\\;\\%', fmt((100 * a) / (a + b), 1) + '%'],
          ['\\mathrm{SSE}/(n-1)', fmt(b, 3)],
        ]}
        note={
          s.t === 1
            ? '样本协方差达到单位矩阵。两个方向的方差都为 1，等高线成为同心圆。'
            : s.errors
              ? '投到 PC1 后，舍弃的方差等于较小特征值 λ₂。这里以 n−1 为分母，与样本协方差一致。'
              : '金色轴穿过点云最分散的方向。播放白化动画，可观察三条等高椭圆逐步变圆。'
        }
      />
    </div>
  );
}
