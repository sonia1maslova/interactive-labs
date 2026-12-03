import { useEffect, useMemo, useState } from 'react';
import { Group, Slider, Toggle } from '../components/Controls';
import { KLDiagnostics, MIDiagnostics } from '../components/Diagnostics';
import { LabLayout, Playback, useSession } from '../components/LabLayout';
import { Stage } from '../components/Stage';
import {
  type Channel,
  type Fit,
  klExperiment,
  mixture,
  momentMatching,
  mutualInfo,
  reverseFit,
  scatter,
} from '../engine/entropy';

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export function KL() {
  const sess = useSession();
  const [weight, setWeight] = useState(0.5);
  const [manualFit, setManualFit] = useState<Fit>(() => momentMatching());
  const [mode, setMode] = useState<'forward' | 'reverse' | 'manual'>('forward');
  const p = useMemo(() => ({ ...mixture, w: weight }), [weight]);
  const forward = useMemo(() => momentMatching(p), [p]);
  const reverse = useMemo(() => reverseFit(p), [p]);
  const q = mode === 'forward' ? forward : mode === 'reverse' ? reverse : manualFit;
  const k = useMemo(() => klExperiment(p, q, sess.unit), [p, q, sess.unit]);
  function fit(rev: boolean) {
    sess.play(false);
    setMode(rev ? 'reverse' : 'forward');
  }
  function drag(key: 'm' | 's', v: number) {
    sess.play(false);
    setMode('manual');
    setManualFit({ ...q, [key]: clamp(v, key === 'm' ? -4 : 0.35, key === 'm' ? 4 : 3.8) });
  }
  function weightChange(w: number) {
    sess.play(false);
    setWeight(w);
  }
  useEffect(() => {
    if (!sess.playing) {
      return;
    }
    const start = performance.now();
    const id = window.setInterval(() => {
      const a = (1 - Math.cos(((performance.now() - start) * Math.PI) / 2200)) / 2;
      setManualFit({
        m: forward.m + (reverse.m - forward.m) * a,
        s: forward.s + (reverse.s - forward.s) * a,
      });
      setMode('manual');
    }, 50);
    return () => clearInterval(id);
  }, [sess.playing, forward, reverse]);
  const rev = mode === 'reverse';
  const status = rev
    ? '反向最优 · 锁定单峰'
    : mode === 'forward'
      ? '正向最优 · 覆盖双峰'
      : '手动高斯近似';
  return (
    <LabLayout
      reset={() => sess.choose('kl_asymmetry')}
      controls={
        <>
          <Group title="目标混合分布">
            <Slider label="左峰权重 w" value={weight} min={0.1} max={0.9} onChange={weightChange} />
            <p className="control-note">两个峰位于 −2.6 与 +2.6，标准差均为 0.65。</p>
          </Group>
          <Group title="高斯近似 Q">
            <Slider
              label="中心位置 m"
              value={q.m}
              min={-4}
              max={4}
              onChange={(v) => drag('m', v)}
            />
            <Slider
              label="标准差 s"
              value={q.s}
              min={0.35}
              max={3.8}
              onChange={(v) => drag('s', v)}
            />
          </Group>
        </>
      }
      stage={
        <Stage
          title="双峰分布的高斯近似"
          subtitle="拖动曲线上的两个圆点，观察中心和宽度如何改变两个方向的损失。"
          formula={String.raw`P=w\,\mathcal N_1+(1-w)\,\mathcal N_2,\quad Q=\mathcal N(m,s^2)`}
          legend={[
            ['目标 P', 'teal'],
            ['近似 Q', 'amber'],
            [rev ? '正向最优轮廓' : '反向最优轮廓', 'ghost'],
          ]}
          experiment={{
            kind: 'kl',
            p,
            q,
            ghost: rev ? forward : reverse,
            metrics: k,
            unit: sess.unit,
          }}
          dark={sess.dark}
          onDrag={drag}
        >
          <Playback />
          <span className="dock-status">{status}</span>
        </Stage>
      }
      diag={<KLDiagnostics k={k} unit={sess.unit} reverse={rev} flip={() => fit(!rev)} />}
      explain={[
        [
          '交叉熵与方向',
          String.raw`H(P,Q)=-\int p\log q\,dx=H(P)+D_{\rm KL}(P\Vert Q)`,
          '正向 KL 由目标 P 加权，反向 KL 由近似 Q 加权。逐点贡献可以为负。完整归一化分布的 KL 散度非负。',
        ],
        [
          '两个最优高斯',
          String.raw`m_F=\mathbb E_P[X],\quad s_F^2=\operatorname{Var}_P(X)`,
          '正向最优解匹配混合分布的一阶与二阶矩。反向解从两个峰及矩匹配解出发搜索，取反向损失最低的解。',
        ],
        [
          'Jensen–Shannon 散度',
          String.raw`M=(P+Q)/2,\quad JS=\tfrac12 D(P\Vert M)+\tfrac12 D(Q\Vert M)`,
          '交换 P 和 Q 后该值保持相同。图中显示 [−6.5, 6.5]，数值积分区间为 [−10, 10]，使用 800 个 Simpson 子区间。',
        ],
      ]}
    />
  );
}
export function MI() {
  const s = useSession();
  const [regime, setRegime] = useState<Channel>('linear');
  const [rho, setRho] = useState(0.85);
  const [noise, setNoise] = useState(0.35);
  const [slice, setSlice] = useState(1);
  const [seed, setSeed] = useState(472);
  const linear = regime === 'linear';
  const v = useMemo(() => mutualInfo(regime, rho, noise, s.unit), [regime, rho, noise, s.unit]);
  const points = useMemo(() => scatter(regime, rho, noise, seed), [regime, rho, noise, seed]);
  const change = (regime: Channel) => {
    s.play(false);
    setRegime(regime);
  };
  useEffect(() => {
    if (!s.playing) {
      return;
    }
    let phase = 0;
    const id = setInterval(() => {
      phase += 0.07;
      setSlice(2 * Math.sin(phase));
    }, 60);
    return () => clearInterval(id);
  }, [s.playing]);
  return (
    <LabLayout
      reset={() => s.choose('mutual_info')}
      controls={
        <>
          <Group title="生成通道">
            <Toggle
              label="生成通道"
              value={regime}
              choices={[
                ['linear', '线性高斯'],
                ['u_shape', '非线性 U 形'],
              ]}
              onChange={change}
            />
            {linear ? (
              <Slider label="线性相关 ρ" min={-0.96} max={0.96} value={rho} onChange={setRho} />
            ) : (
              <Slider
                label="噪声标准差 σε"
                min={0.15}
                max={1.5}
                value={noise}
                onChange={setNoise}
              />
            )}
          </Group>
          <Group title="条件切片">
            <Slider
              label="固定输入 x"
              min={-2.5}
              max={2.5}
              value={slice}
              onChange={(v) => {
                s.play(false);
                setSlice(v);
              }}
            />
            <p className="control-note">竖线标记给定的 X。下图显示此处 Y 的条件概率密度。</p>
            <button className="secondary" onClick={() => setSeed((v) => v + 1)}>
              重新抽取 350 个散点
            </button>
          </Group>
        </>
      }
      stage={
        <Stage
          title={linear ? '线性高斯通道' : '非线性 U 形通道'}
          subtitle="比较联合分布与条件切片，观察知道 X 后，Y 的不确定性减少了多少。"
          formula={
            linear
              ? String.raw`Y=\rho X+\sqrt{1-\rho^2}\,\eta,\quad X,\eta\sim\mathcal N(0,1)\ {\rm indep.}`
              : String.raw`Y=X^2+\sigma_\varepsilon\eta,\quad X,\eta\sim\mathcal N(0,1)\ {\rm indep.}`
          }
          legend={[
            ['观测散点', 'teal'],
            ['等联合密度线', 'indigo'],
            ['条件切片', 'amber'],
          ]}
          experiment={{ kind: 'mi', regime, rho, noise, slice, points }}
          dark={s.dark}
          onDrag={() => {}}
        >
          <Playback />
          <span className="dock-status">扫描条件切片 · 350 个样本</span>
        </Stage>
      }
      diag={
        <MIDiagnostics
          v={v}
          unit={s.unit}
          regime={regime}
          flip={() => change(linear ? 'u_shape' : 'linear')}
        />
      }
      explain={[
        [
          '信息增益',
          String.raw`I(X;Y)=h(Y)-h(Y\mid X)=h(X)-h(X\mid Y)`,
          '连续变量使用微分熵。信息图标注真实数值，圆的面积固定。条形图用零点区分正负。',
        ],
        [
          '线性高斯通道',
          String.raw`I(X;Y)=-\tfrac12\log(1-\rho^2)`,
          'X 与 Y 的边际方差均为 1。给定 X 后，Y 的方差缩小为 1−ρ²。',
        ],
        [
          '平方通道',
          String.raw`p_Y(y)=\int \varphi(x)\,\varphi_{\sigma_\varepsilon}(y-x^2)\,dx`,
          '先积分求 Y 的边际密度，再积分求熵。对称性给出总体 Pearson r = 0。随机散点仅用于显示。',
        ],
      ]}
    />
  );
}
