import { useEffect, useMemo, useRef, useState } from 'react';
import { causal, type Structure, simpson } from '../engine/causal';
import { type Design, glm } from '../engine/glm';
import { calibration } from '../engine/lmm';
import { calibrate } from '../engine/multitest';
import { studies } from '../engine/power';
import { spatial } from '../engine/spatial';
import {
  Canvas,
  cssColor,
  Formula,
  Modes,
  Range,
  Stage,
  Stat,
  type SymbolKey,
  useTween,
} from '../ui/stage';
import { drawGLM, drawLMM, drawMap, drawPower, methodNames } from './modelPlots';
import { drawCausal, drawSpatial } from './pathPlots';

type Reading = [string, string, SymbolKey?];
function Readings({ values }: { values: Reading[] }) {
  return (
    <>
      {values.map(([label, value, key]) => (
        <Stat key={label} label={label} value={value} color={cssColor[key || 'teal']} />
      ))}
    </>
  );
}
const formatNumber = (n: number) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2);
const formatPercent = (v: number) => (100 * v).toFixed(1) + '%';
const formatPValue = (v: number) => (v < 0.0001 ? v.toExponential(1) : v.toFixed(4));
function Toggle({ label, value, change }: { label: string; value: boolean; change: () => void }) {
  return (
    <button type="button" className="switch" aria-pressed={value} onClick={change}>
      <span aria-hidden="true">{value ? '☑' : '☐'} </span>
      {label}
    </button>
  );
}
const designs: Design[] = ['ttest', 'anova', 'regression', 'ancova'];
export function Glm() {
  const [mode, setMode] = useState(2);
  const [effect, setEffect] = useState(0.9);
  const [noise, setNoise] = useState(0.65);
  const result = useMemo(() => glm(designs[mode], effect, noise), [mode, effect, noise]);
  return (
    <>
      <Stage
        title="把 36 名被试排成一张设计矩阵"
        caption="一行对应一名被试。青点是记忆得分，绿线连接拟合值，红线给出残差。两组模型与 ANCOVA 使用相同的成绩，便于比较加入基线前后的剩余变异。"
        canvas={
          <Canvas
            label="设计矩阵热图、观测得分与残差平方和分解"
            draw={(frame) => drawGLM(frame, result)}
          />
        }
        telemetry={
          <Readings
            values={[
              ['设计矩阵', '36 × ' + result.X[0].length, 'gold'],
              ['R²', formatNumber(result.r2), 'green'],
              ['F', formatNumber(result.F)],
              ['p', formatPValue(result.p)],
              ...(mode === 0 ? [['t', formatNumber(result.t)] as Reading] : []),
              ['残差平方和', formatNumber(result.resid), 'red'],
            ]}
          />
        }
        controls={
          <>
            <Modes
              label="实验设计"
              value={mode}
              names={['两样本 t 检验', '三组 ANOVA', '线性回归', 'ANCOVA']}
              onChange={setMode}
            />
            <Range
              label="效应强度"
              min={0}
              max={1.5}
              step={0.05}
              digits={2}
              value={effect}
              onChange={setEffect}
            />
            <Range
              label="噪声 σ"
              min={0.25}
              max={1.2}
              step={0.05}
              digits={2}
              value={noise}
              onChange={setNoise}
            />
          </>
        }
        steps={[
          ['① 两组比较，核对 t² = F', () => setMode(0)],
          ['② 三组需要两个指示列', () => setMode(1)],
          ['③ 两组加入基线，比较残差', () => setMode(3)],
        ]}
      />
      <Formula
        tex={
          '\\begin{gathered}\\htmlClass{teal}{y}=\\htmlClass{gold}{X}\\beta+\\htmlClass{red}{\\varepsilon}\\\\ \\|y-\\bar y\\mathbf{1}\\|^2=\\htmlClass{green}{SS_{\\rm model}}+\\htmlClass{red}{SS_{\\rm resid}}\\end{gathered}'
        }
        symbols={[
          ['teal', '观测 y'],
          ['gold', '设计 X'],
          ['green', '模型解释'],
          ['red', '残差'],
        ]}
        note="模型含截距且各列线性独立。最小二乘使残差与每个设计列正交，因此两个平方和可以直接相加。F 比较完整模型与仅含截距的模型。ANCOVA 的整体 F 同时检验组别和基线。双侧两组 t 检验满足 t² = F。这里的检验假定误差独立、正态且方差相等。"
      />
    </>
  );
}
export function Power() {
  const [n, setSampleSize] = useState(24);
  const [d, setEffect] = useState(0.35);
  const [seed, setSeed] = useState(2026);
  const result = useMemo(() => studies(n, d, seed), [n, d, seed]);
  const preset = (size: number, effect: number) => {
    setSampleSize(size);
    setEffect(effect);
  };
  return (
    <>
      <Stage
        title="只保留越过红线的研究"
        caption="上图阴影是有效应时越过双侧门槛的概率。下图每点代表一次研究，横轴是研究序号，纵轴是估计效应。青虚线标出真实值；红点是显著且方向错误的结果。"
        canvas={
          <Canvas
            label="两条抽样密度及 500 次研究的效应估计"
            draw={(frame) => drawPower(frame, result, d)}
          />
        }
        telemetry={
          <Readings
            values={[
              ['理论功效', formatPercent(result.exact.power)],
              ['模拟功效', formatPercent(result.power)],
              ['理论 M', formatNumber(result.exact.typeM) + '×'],
              ['模拟 M', result.typeM === null ? '—' : formatNumber(result.typeM) + '×'],
              ['理论 S', formatPercent(result.exact.typeS), 'red'],
              ['模拟 S', result.typeS === null ? '—' : formatPercent(result.typeS), 'red'],
            ]}
          />
        }
        controls={
          <>
            <Range label="每组样本量 n" value={n} onChange={setSampleSize} min={8} max={120} />
            <Range
              label="真实效应量 d"
              value={d}
              onChange={setEffect}
              min={0.15}
              max={0.9}
              step={0.05}
              digits={2}
            />
            <button type="button" onClick={() => setSeed((s) => s + 1)}>
              重抽 500 项研究
            </button>
          </>
        }
        steps={[
          ['① 每组 12 人，显著结果平均约 2.87 倍', () => preset(12, 0.35)],
          ['② 每组 100 人，降至约 1.20 倍', () => preset(100, 0.35)],
          ['③ 微弱效应，观察符号反转', () => preset(8, 0.15)],
        ]}
      />
      <Formula
        tex={
          '\\mathrm{Type\\ M}=\\frac{\\mathbb E[|\\hat d|\\mid \\htmlClass{red}{p<0.05}]}{\\htmlClass{teal}{d_{\\rm true}}}'
        }
        symbols={[
          ['red', '双侧显著门槛'],
          ['teal', '真实效应 d'],
        ]}
        note="两组独立、等样本量，总体标准差已知且为 1，估计效应的标准误为 √(2/n)。Type M 是显著研究中效应绝对值的平均倍数。Type S 是这些研究中符号错误的比例。理论值由正态分布给出，500 次模拟会围绕它波动。"
      />
    </>
  );
}
let bank: ReturnType<typeof calibrate> | undefined;
export function Multiple() {
  const [which, setMethod] = useState(2);
  const [u, setThreshold] = useState(2.3);
  const [show, setShowTruth] = useState(true);
  const field = useMemo(() => {
    bank ??= calibrate();
    return bank;
  }, []);
  const maps = useMemo(() => field.maps(u), [field, u]);
  const result = maps.methods[which];
  return (
    <>
      <Stage
        title="一座尖峰与一片平台"
        caption="琥珀虚线围住植入信号，深青方格是检出位置。右侧或下方的色条分别统计真阳性与假阳性。背景暖色为正、紫色为负。切换方法时，底图保持相同。"
        canvas={
          <Canvas
            label="512 个位置的脑图及五种校正方法的检出比较"
            draw={(frame) => drawMap(frame, field, maps, which, show)}
          />
        }
        telemetry={
          <Readings
            values={[
              ['检出', String(result.detected)],
              ['真阳性', String(result.tp)],
              ['假阳性', String(result.fp), 'red'],
              ['实际错误比例', formatPercent(result.fdp), 'red'],
              ...(which === 3 ? [['簇门槛', '> ' + maps.clusterCut + ' 个'] as Reading] : []),
            ]}
          />
        }
        controls={
          <>
            <Modes label="校正方法" value={which} names={methodNames} onChange={setMethod} />
            <Range
              label="簇形成阈值 u"
              value={u}
              onChange={setThreshold}
              min={1.8}
              max={3.8}
              step={0.1}
              digits={1}
            />
            <Toggle label="叠加真实激活范围" value={show} change={() => setShowTruth(!show)} />
          </>
        }
        steps={[
          [
            '① 未校正，清点误报',
            () => {
              setMethod(0);
              setShowTruth(true);
            },
          ],
          ['② Bonferroni 漏掉平台', () => setMethod(1)],
          ['③ TFCE 累积空间支持', () => setMethod(4)],
        ]}
      />
      <Formula
        tex={
          '\\mathrm{TFCE}(v)=\\int_0^{\\htmlClass{gold}{h_v}}\\htmlClass{teal}{e(h)}^{1/2}\\,h^2\\,\\mathrm dh'
        }
        symbols={[
          ['gold', '位置高度 hᵥ'],
          ['teal', '连通范围 e(h)'],
        ]}
        note="在每个高度 h，e(h) 是包含该位置的同号四邻接簇大小。TFCE 用 30 层近似积分。置换白噪声再按同一宽度平滑，用 200 张零图的全图最大值校准 TFCE 与簇大小。簇检验支持簇整体。BH 控制多次研究中错误发现比例的期望，本图的实际比例可以更高。此示例中的零误报也不代表所有样本都没有误报。"
      />
    </>
  );
}
export function Lmm() {
  const [m, setTrialCount] = useState(18);
  const [icc, setIcc] = useState(0.35);
  const [view, setView] = useState(1);
  const [mix, setMix] = useState(1);
  const { animate } = useTween();
  const change = (next: number) => {
    setView(next);
    animate((t) => setMix(mix + (next - mix) * t), 380);
  };
  const result = useMemo(() => calibration(m, icc), [m, icc]);
  return (
    <>
      <Stage
        title="让没有训练效应的实验重复 200 次"
        caption={
          view
            ? '每列是一名被试的全部试次，横杠为个人均值。红线连接两组均值；两种模型在这个平衡设计中估计相同的组间差异，但标准误可不同。'
            : '每种颜色各有 200 个 p 值。红色为普通回归，青色为随机截距模型。第一格记录 p < 0.05 的误报次数。'
        }
        canvas={
          <Canvas
            label="被试聚类散点图与两种模型的零假设 p 值分布"
            draw={(frame) => drawLMM(frame, result, mix)}
          />
        }
        telemetry={
          <Readings
            values={[
              ['设计效应', formatNumber(result.deff), 'red'],
              ['有效样本量', formatNumber(result.neff)],
              ['OLS 误报', formatPercent(result.fprOLS), 'red'],
              ['LMM 误报', formatPercent(result.fprLMM)],
              [
                '标准误 OLS / LMM',
                formatNumber(result.example.seOLS) + ' / ' + formatNumber(result.example.seLMM),
              ],
            ]}
          />
        }
        controls={
          <>
            <Range
              label="组内相关 ICC"
              min={0}
              max={0.85}
              step={0.05}
              digits={2}
              value={icc}
              onChange={setIcc}
            />
            <Range label="每名被试试次数 m" min={4} max={40} value={m} onChange={setTrialCount} />
            <Modes
              label="图形"
              value={view}
              names={['假阳性校准 · 200 次模拟', '被试聚类结构']}
              onChange={change}
            />
          </>
        }
        steps={[
          [
            '① ICC = 0，设计效应为 1',
            () => {
              setIcc(0);
              setTrialCount(25);
              change(0);
            },
          ],
          [
            '② ICC = 0.60，查看共享基线',
            () => {
              setIcc(0.6);
              setTrialCount(25);
              change(1);
            },
          ],
          [
            '③ 比较 200 次实验的误报',
            () => {
              setIcc(0.6);
              setTrialCount(25);
              change(0);
            },
          ],
        ]}
      />
      <Formula
        tex={
          '\\begin{gathered}N_{\\rm eff}=\\frac{Jm}{\\htmlClass{red}{1+(m-1)\\mathrm{ICC}}}\\\\ y_{ij}=\\beta_0+\\beta_1 x_i+\\htmlClass{teal}{u_i}+\\varepsilon_{ij}\\end{gathered}'
        }
        symbols={[
          ['red', '设计效应'],
          ['teal', '被试共享基线 uᵢ'],
        ]}
        note="独立被试、平衡组间设计、每人试次数相等。uᵢ 是第 i 人的随机截距。模型用限制最大似然估计两层方差，当被试间方差估计为正时，组间检验有 10 个自由度；估计落在零边界时，采用合并残差检验。ICC = 0 时总体设计效应等于 1，有限样本估计仍会波动。"
      />
    </>
  );
}
export function Spatial() {
  const [sigma, setSigma] = useState(4);
  const [seed, setSeed] = useState(18);
  const [playing, setPlaying] = useState(false);
  const angle = useRef(0);
  const last = useRef<number | null>(null);
  const result = useMemo(() => spatial(sigma, seed), [sigma, seed]);
  const play = (on: boolean) => {
    last.current = null;
    setPlaying(on);
  };
  const preset = (s: number, on: boolean) => {
    setSigma(s);
    setSeed(18);
    angle.current = 0;
    play(on);
  };
  return (
    <>
      <Stage
        title="转动内圈，让宽峰保持完整"
        caption="两圈用相同颜色编码标准化信号，暖色为正、青色为负。转动只改变相对角度。直方图叠加了 999 次逐点乱序与全部 120 个旋转位置的结果。虚线固定在原始对齐的相关值。"
        canvas={
          <Canvas
            label="两条平滑圆环与乱序和旋转零分布"
            continuous={playing}
            draw={(frame) => {
              if (playing) {
                if (last.current !== null) {
                  angle.current += (frame.time - last.current) * 0.00085;
                }
                last.current = frame.time;
              }
              drawSpatial(frame, result, angle.current);
            }}
          />
        }
        telemetry={
          <Readings
            values={[
              ['观测 r', formatNumber(result.observed), 'gold'],
              ['乱序 p', result.pNaive.toFixed(3), 'red'],
              ['旋转 p', result.pSpin.toFixed(3)],
              [
                '标准差 乱序 / 旋转',
                formatNumber(result.sdNaive) + ' / ' + formatNumber(result.sdSpin),
              ],
            ]}
          />
        }
        controls={
          <>
            <Range
              label="空间平滑宽度 σ"
              value={sigma}
              min={0.5}
              max={14}
              step={0.5}
              digits={1}
              onChange={setSigma}
            />
            <button type="button" aria-pressed={playing} onClick={() => play(!playing)}>
              {playing ? 'Ⅱ 暂停旋转' : '▶ 旋转零模型动画'}
            </button>
            <button type="button" onClick={() => setSeed(seed + 1)}>
              换一对独立平滑脑图
            </button>
          </>
        }
        steps={[
          ['① σ = 0.5，比较两种零分布', () => preset(0.5, false)],
          ['② σ = 10，乱序低估波动', () => preset(10, false)],
          ['③ 旋转并保留邻近关系', () => preset(10, true)],
        ]}
      />
      <Formula
        tex={
          '\\begin{gathered}r_{\\rm shuffle}=r(X,\\htmlClass{red}{\\pi Y})\\\\ r_{\\rm spin}(\\theta)=r(X,\\htmlClass{teal}{R_\\theta Y})\\end{gathered}'
        }
        symbols={[
          ['red', 'π · 打乱位置'],
          ['teal', 'Rθ · 刚性旋转'],
        ]}
        note="乱序检验的双侧 p 值为（同样或更极端的次数 + 1）/1000。旋转穷举包含原图的 120 个位置，直接计数并除以 120。这里的旋转检验以圆环上的旋转不变性为前提。预设的一对独立脑图展示了巧合对齐；重抽可观察其他结果。"
      />
    </>
  );
}
const structures: Structure[] = ['fork', 'chain', 'collider'];
function PathScene({ story }: { story: boolean }) {
  const [mode, setMode] = useState(0);
  const [adjust, setAdjust] = useState(false);
  const [strength, setStrength] = useState(story ? 0.8 : 1);
  const [mix, setMix] = useState(0);
  const modelMode = story ? 0 : mode;
  const result = useMemo(
    () => (story ? simpson(strength) : causal(structures[modelMode], strength)),
    [story, strength, modelMode],
  );
  const { animate } = useTween();
  const change = (val: boolean) => {
    setAdjust(val);
    const end = +val;
    animate((t) => setMix(mix + (end - mix) * t), 720);
  };
  const [reduce, setReducedMotion] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(motionPreference.matches);
    motionPreference.addEventListener('change', update);
    return () => motionPreference.removeEventListener('change', update);
  }, []);
  const structure = structures[mode];
  const storyAdvice = [
    '估计总效应时，按治疗前的严重度调整 Z。',
    '估计总效应时，保留通过治疗后中介传递的作用。',
  ];
  const pathAdvice = [
    '共同原因 Z 打开后门。固定 Z 后，X 与 Y 的关联接近零。',
    '在链式路径上固定 Z，会截断经过中介的总效应。',
    '在共同结果 Z 上分层，会引入负向的条件关联。',
  ];
  const verdict = (story ? storyAdvice : pathAdvice)[mode];
  return (
    <>
      <Stage
        title={story ? '保留 240 个点，只改变因果故事' : '沿着箭头追踪 X 与 Y 的联系'}
        caption={
          verdict +
          (story
            ? ' 青、紫、琥珀分别代表 Z 的低、中、高三组。组间偏移越大，各组共同覆盖的 X 范围越窄。'
            : ' 青、紫、琥珀三色按 Z 的低、中、高三等分着色。调整线来自连续 Z 模型，在各组平均 Z 处绘制。')
        }
        canvas={
          <Canvas
            label="因果图、按 Z 着色的散点与回归斜率"
            continuous={!reduce}
            draw={(frame) =>
              drawCausal(frame, result, structure, adjust, mix, story, reduce ? 0 : frame.time)
            }
          />
        }
        telemetry={
          <Readings
            values={[
              ['观测数', String(result.points.length)],
              ['合并斜率', formatNumber(result.pooled[1])],
              ['调整斜率', formatNumber(result.adjusted[1]), 'gold'],
              ['当前比较', adjust ? '固定 Z' : '合并全部'],
            ]}
          />
        }
        controls={
          <>
            <Modes
              label={story ? '因果故事' : '路径结构'}
              names={
                story
                  ? ['故事 A · 前置混淆', '故事 B · 后置中介']
                  : ['混淆 Fork', '中介 Chain', '对撞 Collider']
              }
              value={mode}
              onChange={setMode}
            />
            <Toggle
              label={story ? '分层控制 Z' : '控制变量 Z'}
              value={adjust}
              change={() => change(!adjust)}
            />
            <Range
              label={story ? '组间偏移强度 Δ' : '路径强度 w'}
              value={strength}
              min={story ? 0.5 : 0.4}
              max={story ? 4 : 1.4}
              step={0.1}
              digits={1}
              onChange={setStrength}
            />
          </>
        }
        steps={
          story
            ? [
                [
                  '① 整体拟合，斜率为正',
                  () => {
                    setMode(0);
                    change(false);
                  },
                ],
                [
                  '② 分层比较，三组斜率为负',
                  () => {
                    setMode(0);
                    change(true);
                  },
                ],
                [
                  '③ 同一批点，切换到中介故事',
                  () => {
                    setMode(1);
                    change(false);
                  },
                ],
              ]
            : [
                [
                  '① 控制共同原因，堵住后门',
                  () => {
                    setMode(0);
                    change(true);
                  },
                ],
                [
                  '② 控制中介，截断机制',
                  () => {
                    setMode(1);
                    change(true);
                  },
                ],
                [
                  '③ 控制对撞点，产生负关联',
                  () => {
                    setMode(2);
                    change(true);
                  },
                ],
              ]
        }
      />
      {story ? (
        <Formula
          tex={'P(Y\\mid\\mathrm{do}(x))=\\sum_z P(Y\\mid x,z)\\,\\htmlClass{teal}{P(z)}'}
          symbols={[
            ['teal', '故事 A · 按总体组别比例加权'],
            ['gold', '直接路径 X → Y'],
          ]}
          note="do(x) 表示把 X 设为 x。故事 A 中，若图正确、没有遗漏混淆、各组对所比较的处理值均有支持，可先在组内比较，再按总体比例加权。故事 B 的 Z 处于治疗之后，固定它会排除间接作用。这两种解释依赖研究设计和时间顺序。"
        />
      ) : (
        <Formula
          tex={
            '\\begin{gathered}\\mathrm{Fork}:\\quad X\\leftarrow\\htmlClass{gold}{[Z]}\\to Y\\\\ \\mathrm{Collider}:\\quad X\\to\\htmlClass{gold}{[Z]}\\leftarrow Y\\end{gathered}'
          }
          symbols={[
            ['gold', '方框 · 条件化 Z'],
            ['teal', '脉冲 · 开放路径'],
          ]}
          note="方括号表示比较相同 Z 下的 X 和 Y。在这三个线性模拟中，误差项相互独立，箭头由生成方程指定。回归本身无法从这些斜率判断箭头方向。"
        />
      )}
    </>
  );
}
export function Causal() {
  return <PathScene story={false} />;
}
export function Simpson() {
  return <PathScene story />;
}
