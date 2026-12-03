import { useEffect, useMemo, useState } from 'react';
import { Group, Select, Slider, Toggle } from '../components/Controls';
import { JeffDiagnostics } from '../components/Diagnostics';
import { LabLayout, Playback, useSession } from '../components/LabLayout';
import { Stage } from '../components/Stage';
import {
  coordinates,
  type Family,
  jeffreysExperiment,
  type Rule,
  type Transform,
  thetaSymbol,
  transforms,
} from '../engine/jeffreys';

const formulas: Record<Transform, string> = {
  logit: String.raw`\eta=\log\tfrac{\theta}{1-\theta}`,
  arcsin: String.raw`\alpha=2\arcsin\sqrt\theta`,
  odds: String.raw`\omega=\tfrac{\theta}{1-\theta}`,
  variance: String.raw`v=\sigma^2`,
  precision: String.raw`\tau=1/\sigma^2`,
  log_sd: String.raw`\xi=\log\sigma`,
  sqrt: String.raw`u=\sqrt\lambda`,
  log: String.raw`\nu=\log\lambda`,
};
const families: readonly (readonly [Family, string])[] = [
  ['binomial', '伯努利概率 θ'],
  ['normal_sd', '正态标准差 σ'],
  ['poisson', '泊松速率 λ'],
];
export function Jeffreys() {
  const s = useSession();
  const [tr, setTr] = useState<Transform>(
    s.preset === 'arcsin_geometry'
      ? 'arcsin'
      : s.preset === 'variance_scale'
        ? 'precision'
        : 'logit',
  );
  const [rule, setRule] = useState<Rule>(s.preset === 'arcsin_geometry' ? 'jeffreys' : 'flat');
  const [mark, setMark] = useState(7);
  const r = useMemo(() => jeffreysExperiment(tr, rule, s.unit), [tr, rule, s.unit]);
  const family = r.c.family;
  const symbol = thetaSymbol[family];
  useEffect(() => {
    if (!s.playing) {
      return;
    }
    const id = setInterval(() => setMark((i) => (i + 1) % 16), 320);
    return () => clearInterval(id);
  }, [s.playing]);
  return (
    <LabLayout
      reset={() => s.choose(s.preset)}
      controls={
        <>
          <Group title="坐标与先验">
            <Select
              label="似然族"
              choices={families}
              value={family}
              onChange={(f) => setTr(transforms(f)[0])}
            />
            <Select
              label="新坐标"
              value={tr}
              choices={transforms(family).map((t) => [
                t,
                coordinates[t].label + ' ' + coordinates[t].symbol,
              ])}
              onChange={setTr}
            />
            <Toggle
              label="先验规则"
              choices={[
                ['flat', '扁平 Flat'],
                ['jeffreys', 'Jeffreys'],
              ]}
              value={rule}
              onChange={setRule}
            />
          </Group>
          <Group title="Fisher 标尺">
            <Slider
              label="高亮区段"
              min={1}
              max={16}
              step={1}
              digits={0}
              value={mark + 1}
              onChange={(v) => {
                s.play(false);
                setMark(v - 1);
              }}
            />
          </Group>
        </>
      }
      stage={
        <Stage
          title={rule === 'flat' ? '扁平先验的坐标陷阱' : 'Jeffreys 先验的坐标不变性'}
          subtitle={
            '把同一条先验从 ' +
            symbol +
            ' 推送到 ' +
            r.c.symbol +
            '，再与新坐标上直接定义的先验比较。'
          }
          formula={
            formulas[tr] +
            String.raw`,\qquad \pi_{\rm push}(\phi)=\pi(\theta)\left|\frac{d\theta}{d\phi}\right|`
          }
          legend={[
            ['原先验 / 推送', 'teal'],
            ['直接定义', 'red dash'],
            ['归一化 √Fisher', 'indigo dash'],
          ]}
          experiment={{ kind: 'jeff', result: r, transform: tr, mark: mark / 16 }}
          dark={s.dark}
          onDrag={() => {}}
        >
          <Playback />
          <span className="dock-status">等距区段 {mark + 1} / 16</span>
        </Stage>
      }
      diag={
        <JeffDiagnostics
          r={r}
          unit={s.unit}
          flip={() => setRule(rule === 'flat' ? 'jeffreys' : 'flat')}
        />
      }
      explain={[
        [
          '密度随坐标改变',
          String.raw`\pi_{\phi}(\phi)=\pi_{\theta}(g^{-1}(\phi))\left|\frac{d\theta}{d\phi}\right|`,
          '两个坐标表示相同事件的概率时，需要乘以雅可比因子的绝对值。所有先验在各自图示的有界区间上归一化。',
        ],
        [
          'Fisher 信息',
          String.raw`\mathcal I(\theta)=\mathbb E_\theta\!\left[(\partial_\theta\log p(X\mid\theta))^2\right]`,
          '伯努利概率、正态标准差和泊松速率的 Fisher 信息分别为 1/[θ(1−θ)]、2/σ² 和 1/λ。',
        ],
        [
          'Jeffreys 规则',
          String.raw`\pi_J(\phi)\propto\sqrt{\mathcal I(\phi)}=\sqrt{\mathcal I(\theta)}\left|\frac{d\theta}{d\phi}\right|`,
          '在任一坐标中直接应用 Jeffreys 规则，得到同一个概率测度。反正弦变换把概率参数的 Jeffreys 密度展平为 1/π。',
        ],
      ]}
    />
  );
}
