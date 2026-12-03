import { useEffect, useState } from 'react';
import { Group, Select, Slider } from '../components/Controls';
import { fixed, RaceDiagnostics } from '../components/Diagnostics';
import { type Explanation, LabLayout, Playback, useSession } from '../components/LabLayout';
import { Stage } from '../components/Stage';
import {
  advance,
  appendData,
  type Config,
  type Family,
  initialRace,
  presetRace,
  settings,
} from '../engine/conjugate';

const names: Record<Family, string> = {
  beta: 'Beta–Binomial',
  normal: 'Normal–Normal',
  gamma: 'Gamma–Poisson',
};
const formulas: Record<Family, string> = {
  beta: String.raw`\theta\mid x_{1:n}\sim\mathrm{Beta}(\alpha_0+\sum x_i,\,\beta_0+n-\sum x_i)`,
  normal: String.raw`\mu\mid x_{1:n}\sim\mathcal N(\mu_n,\tau_n^2),\quad \tau_n^{-2}=\tau_0^{-2}+n/\sigma^2`,
  gamma: String.raw`\lambda\mid x_{1:n}\sim\mathrm{Gamma}(\alpha_0+\sum x_i,\,\beta_0+n)`,
};
const labels: Record<Family, string> = {
  beta: 'Jeffreys 参考先验 Beta(0.5, 0.5)',
  normal: '弱信息参考先验 N(0, 10²)',
  gamma: '弱信息参考先验 Gamma(0.5, 0.01)',
};
export function Conjugate() {
  const s = useSession();
  const [r, setRace] = useState(() =>
    presetRace(settings[s.preset === 'surprise_spike' ? 'normal' : 'beta']),
  );
  const { config } = r;
  const f = config.family;
  const normal = f === 'normal';
  const beta = f === 'beta';
  const changeFamily = (family: Family) => {
    s.play(false);
    setRace(presetRace(settings[family]));
  };
  const parameter = (key: 'truth' | 'a' | 'b', v: number) => {
    s.play(false);
    setRace((old) => {
      const cfg: Config = { ...old.config, [key]: v };
      return key === 'truth' ? presetRace(cfg) : appendData(initialRace(cfg), old.observations);
    });
  };
  const add = (n: number, conflict = false) => setRace((old) => advance(old, n, conflict));
  useEffect(() => {
    if (!s.playing) {
      return;
    }
    const id = setInterval(() => setRace((old) => advance(old, 1)), 480);
    return () => clearInterval(id);
  }, [s.playing]);
  const explain: Explanation[] = [
    [
      '共轭更新',
      formulas[f],
      normal
        ? '已知观测标准差 σ = 1.2。后验均值等于先验均值和样本均值按精度加权的平均。'
        : beta
          ? '成功和失败次数分别加到先验的两个形状参数。'
          : '形状参数加上计数总和，速率参数加上观测次数。Gamma 采用形状–速率参数化。',
    ],
    [
      '单步惊异与累计 KL',
      String.raw`S_t=D(p_t\Vert p_{t-1}),\qquad K_t=D(p_t\Vert p_0)`,
      '两者均由同族分布的闭式 KL 计算。95% 等尾可信区间的两个端点分别取后验的 2.5% 与 97.5% 分位数。',
    ],
    [
      '参考先验',
      beta
        ? String.raw`\pi_J=\mathrm{Beta}(1/2,1/2)`
        : normal
          ? String.raw`\pi_0=\mathcal N(0,10^2)`
          : String.raw`\pi_0=\mathrm{Gamma}(0.5,0.01)`,
      beta
        ? '伯努利的 Jeffreys 先验可归一化，可直接计算距初始先验的 KL。'
        : '该族在无界参数域上的 Jeffreys 先验不可归一化。使用适当的弱信息参考先验，使 n = 0 时和后续的累计 KL 均有明确定义。',
    ],
  ];
  return (
    <LabLayout
      reset={() => {
        s.play(false);
        setRace(initialRace(config));
      }}
      resetLabel="↺ 重置至 n = 0"
      controls={
        <>
          <Group title="数据与先验">
            <Select
              label="共轭族"
              choices={(Object.keys(names) as Family[]).map((f) => [f, names[f]])}
              value={f}
              onChange={changeFamily}
            />
            <Slider
              label={beta ? '真实概率 θ' : normal ? '真实均值 μ' : '真实速率 λ'}
              min={beta ? 0.05 : normal ? -3 : 0.2}
              max={beta ? 0.95 : normal ? 3 : 10}
              value={config.truth}
              onChange={(v) => parameter('truth', v)}
              step={beta ? 0.01 : 0.1}
            />
            <Slider
              label={normal ? '先验均值 μ₀' : '先验形状 α₀'}
              min={normal ? -4 : 0.5}
              max={normal ? 4 : 40}
              step={normal ? 0.1 : 0.5}
              value={config.a}
              onChange={(v) => parameter('a', v)}
            />
            <Slider
              label={normal ? '先验标准差 τ₀' : beta ? '先验形状 β₀' : '先验速率 β₀'}
              min={normal ? 0.1 : 0.5}
              max={normal ? 4 : 40}
              step={normal ? 0.1 : 0.5}
              value={config.b}
              onChange={(v) => parameter('b', v)}
            />
          </Group>
          <div className="reference">
            <b>{labels[f]}</b>
            <p>
              {beta
                ? '两条后验共用同一条伯努利观测序列。'
                : normal
                  ? '观测标准差为 1.2。采用可归一化的参考先验，使起点 n = 0 的 KL 有定义。'
                  : '速率参数为 0.01。参考先验可归一化，使起点 n = 0 的 KL 有定义。'}
            </p>
          </div>
        </>
      }
      stage={
        <Stage
          title={normal ? '一次冲突观测改变了什么？' : '同一组数据，两条后验'}
          subtitle={
            names[f] +
            ' 共轭更新 · ' +
            (r.last === null
              ? '尚未加入观测。'
              : '最新观测 x = ' + fixed(r.last, normal ? 2 : 0) + '，已累计 ' + r.n + ' 个样本。')
          }
          formula={formulas[f]}
          legend={[
            ['偏置后验', 'red'],
            ['参考后验', 'teal'],
            ['生成真值', 'ghost'],
          ]}
          experiment={{ kind: 'race', race: r, unit: s.unit }}
          dark={s.dark}
          onDrag={() => {}}
        >
          <Playback />
          {[1, 10, 80].map((n) => (
            <button key={n} onClick={() => add(n)}>
              +{n} 样本
            </button>
          ))}
          <button className="conflict" onClick={() => add(1, true)}>
            ⚡ 注入冲突观测
          </button>
        </Stage>
      }
      diag={
        <RaceDiagnostics r={r} unit={s.unit} action={() => (normal ? add(1, true) : add(80))} />
      }
      explain={explain}
    />
  );
}
