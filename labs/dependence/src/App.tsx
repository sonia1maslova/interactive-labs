import { useCallback, useEffect, useMemo, useState } from 'react';
import { ControlRail, type Parameters, type ParamPatch } from './components/ControlRail';
import { DiagnosticsPanel } from './components/DiagnosticsPanel';
import { FormulaModal } from './components/FormulaModal';
import type { Insight } from './components/InsightCard';
import { Masthead } from './components/Masthead';
import { type Sample, StageArea } from './components/StageArea';
import { lmmCalibration, lmmSample } from './engine/lmm';
import { defaultPreset, type PresetId, presets } from './engine/presets';
import { spatialCalibration, spatialSample } from './engine/spatial';
import { temporalCalibration, temporalSample, timeFingerprint } from './engine/temporal';
import type {
  DiagnosticReport,
  LmmParams,
  ModuleId,
  SpatialParams,
  TemporalParams,
} from './engine/types';

const qs = new URLSearchParams(location.search);
const m = qs.get('module');
const requested = qs.get('preset');
const moduleParam: ModuleId | null = m === 'lmm' || m === 'temporal' || m === 'spatial' ? m : null;
const initial: PresetId =
  requested &&
  Object.hasOwn(presets, requested) &&
  (!moduleParam || presets[requested as PresetId].module === moduleParam)
    ? (requested as PresetId)
    : defaultPreset[moduleParam ?? 'lmm'];
const embed = qs.get('embed') === '1';
export function App() {
  const [preset, setPreset] = useState<PresetId>(initial);
  const [params, setParams] = useState<Parameters>(presets[initial].params);
  const module = presets[preset].module;
  const [seed, setSeed] = useState<number>(presets[initial].seed);
  const [count, setCount] = useState(200);
  const [dark, setDark] = useState(qs.get('theme') === 'dark');
  const [present, setPresent] = useState(qs.get('present') === '1');
  const [formula, setFormula] = useState(false);
  const [play, setPlay] = useState(false);
  const [compare, setCompare] = useState(module === 'lmm');
  const [view, setView] = useState(false);
  const [spatialCorrection, setSpatialCorrection] = useState<'spin' | 'msr'>(
    initial === 'subcortical_msr' ? 'msr' : 'spin',
  );
  const applyPreset = useCallback((id: PresetId) => {
    setPreset(id);
    setSeed(presets[id].seed);
    setParams(presets[id].params);
    setSpatialCorrection(id === 'subcortical_msr' ? 'msr' : 'spin');
    setView(false);
    setCompare(presets[id].module === 'lmm');
    setPlay(false);
  }, []);
  const change = (v: ParamPatch) => {
    if (v.method === 'msr' || v.method === 'spin') {
      setSpatialCorrection(v.method);
    }
    setParams((p) => ({ ...p, ...v }) as Parameters);
    setPlay(false);
  };
  const chooseModule = useCallback((id: ModuleId) => applyPreset(defaultPreset[id]), [applyPreset]);
  const resample = () => setSeed((s) => (s + 1) >>> 0);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === 'Escape') {
        setFormula(false);
        setPresent(false);
        return;
      }
      if (
        formula ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        target.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 't') {
        setDark((d) => !d);
      } else if (k === 'p') {
        setPresent((p) => !p);
      } else if (k === ' ') {
        e.preventDefault();
        setPlay((v) => !v);
      } else if (['1', '2', '3'].includes(k)) {
        chooseModule((['lmm', 'spatial', 'temporal'] as const)[+k - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chooseModule, formula]);
  const data = useMemo<Sample>(() => {
    if (module === 'lmm') {
      const p = params as LmmParams;
      return { kind: module, p, s: lmmSample(p, seed) };
    }
    if (module === 'spatial') {
      const p = params as SpatialParams;
      return { kind: module, p, s: spatialSample(p, seed) };
    }
    const p = params as TemporalParams;
    return { kind: 'temporal', p, s: temporalSample(p, seed) };
  }, [module, params, seed]);
  const calibration = useMemo(() => {
    if (module === 'lmm') {
      return lmmCalibration(params as LmmParams, count, seed);
    }
    if (module === 'spatial') {
      const result = spatialCalibration(params as SpatialParams, count, seed, true);
      return { ...result, correct: result[spatialCorrection] };
    }
    return temporalCalibration(params as TemporalParams, count, seed);
  }, [count, params, module, seed, spatialCorrection]);
  let d: DiagnosticReport;
  let insight: Insight;
  let structure: string;
  const toggle = () => setCompare((v) => !v);
  if (data.kind === 'lmm') {
    const { s, p } = data;
    const slopes = p.slopeSd > 0;
    const full = slopes || p.modelMode === 'ris';
    const fixed = slopes ? p.modelMode === 'ris' : !compare;
    d = {
      n: s.n,
      effective: s.effective,
      naiveP: s.naive.pValue,
      correctP: s.full.pValue,
      effect: s.fit.icc,
      effectLabel: '组内相关 ICC',
      method: full ? '1+x|g' : '1|g',
      h0True: p.trueSlope === 0,
      naiveDirectionReversed: s.naive.b1 * p.trueSlope < 0,
      calibration,
      matrix: s.fingerprint,
    };
    structure = '按组排列 · 块对角';
    insight = {
      fixed,
      title: p.confoundShift
        ? '为何合并斜率会反向？'
        : slopes
          ? '截距能解释斜率差异吗？'
          : '同一组里，多测一次值多少？',
      text: p.confoundShift
        ? '各组的起点随预测变量一起升高，掩盖了组内的负斜率。下方连线显示单组截距向总体估计收缩的幅度。'
        : slopes
          ? '各组的斜率也在变化。只允许截距变化，会低估总体斜率的不确定性。有效样本量仅概括截距聚类。'
          : '同组观测共享一个随机截距。组内相关越强，新增一次观测能提供的独立信息越少。',
      tex: slopes
        ? String.raw`\beta_{1g}=\beta_1+u_{1g}`
        : p.confoundShift
          ? String.raw`\hat u_g=\frac{m_g\lambda}{1+m_g\lambda}\,\bar r_g`
          : String.raw`N_{\rm eff}=\frac{N}{1+(\bar m-1)\,\mathrm{ICC}}`,
      action: slopes
        ? fixed
          ? '对比仅随机截距'
          : '加入随机斜率'
        : compare
          ? '聚焦混合模型'
          : '查看天真假设',
      onClick: slopes ? () => change({ modelMode: fixed ? 'ri' : 'ris' }) : toggle,
    };
  } else if (data.kind === 'spatial') {
    const { s, p } = data;
    const msr = spatialCorrection === 'msr';
    const method = spatialCorrection;
    d = {
      n: 160,
      effective: s.effective,
      naiveP: s.ps.naive,
      correctP: s.ps[method],
      effect: s.moran,
      effectLabel: "Moran's I",
      method: msr ? 'Moran 谱' : 'SO(3) Spin',
      h0True: p.rho === 0,
      calibration,
      matrix: s.fingerprint,
    };
    structure = '邻近分区 · 距离衰减';
    insight = {
      fixed: p.method !== 'naive',
      title: msr ? '没有球面，也能保留空间结构' : '零模型需要保留空间结构',
      text: msr
        ? '在空间特征向量上翻转系数的符号，能保持方差和 Moran’s I。该方法也适用于具有邻接关系的皮层下分区。'
        : '逐点置换打散了脑图原有的平滑斑块。把整张脑图放在球面上旋转，可以用保留空间结构的替代图作比较。',
      tex: msr
        ? String.raw`X^*=U\,\mathrm{diag}(\pm1)\,U^\top X`
        : String.raw`p=\frac{1+\#\{|r^*|\ge |r|\}}{1+B}`,
      action:
        p.method === 'naive'
          ? msr
            ? '使用 Moran 谱随机化'
            : '使用球面 Spin 校正'
          : '对比天真逐点置换',
      onClick: () => change({ method: p.method === 'naive' ? spatialCorrection : 'naive' }),
    };
  } else {
    const { s, p } = data;
    d = {
      n: p.length,
      effective: s.effective,
      naiveP: s.naive.pValue,
      correctP: s.correct,
      effect: compare ? s.whiteAcf[1] : s.ax[1],
      effectLabel: compare ? '残差滞后 ρ₁' : '滞后相关 ρ₁',
      method: { prewhiten: '预白化', circular: '循环移位', phase: '相位随机化' }[p.method],
      h0True: p.rho === 0,
      calibration,
      matrix: timeFingerprint(p.phiX, compare ? s.ax[1] : undefined),
    };
    structure = compare ? '预白化残差 · 近对角' : '时间滞后 · Toeplitz';
    insight = {
      fixed: compare,
      title:
        p.method === 'phase'
          ? '相位改变，哪些量保留下来？'
          : p.method === 'circular'
            ? '移开时间起点会怎样？'
            : '扣除上一个时刻的影响',
      text:
        p.method === 'phase'
          ? '保留傅里叶幅值并随机化相位，替代序列会得到相同的功率谱。点击演示，观察波形与零分布。'
          : p.method === 'circular'
            ? '逐个尝试循环移位，可保留序列的周期结构。将观测相关与所有移位结果比较，得到双侧检验。'
            : '相邻时间点共享慢波。先从每条序列中减去上一步可预测的部分，再检验剩余波动是否相关。',
      tex:
        p.method === 'phase'
          ? String.raw`|X_k^*|^2=|X_k|^2`
          : p.method === 'circular'
            ? String.raw`x_t^*=x_{(t+\tau)\bmod T}`
            : String.raw`\tilde x_t=x_t-\hat\phi_x\,x_{t-1}`,
      action: compare ? '返回原始时间序列' : '查看预白化残差',
      onClick: toggle,
    };
  }
  return (
    <div
      className={'app' + (embed ? ' embed' : '') + (present ? ' present' : '')}
      data-theme={dark ? 'dark' : 'light'}
    >
      <Masthead
        module={module}
        dark={dark}
        embed={embed}
        present={present}
        onModule={chooseModule}
        onTheme={() => setDark((d) => !d)}
        onPresent={() => setPresent((v) => !v)}
        onFormula={() => setFormula(true)}
      />
      <div className="workspace">
        <ControlRail
          {...{ module, preset, params, change, count, setCount, seed, setSeed, resample }}
          onPreset={applyPreset}
        />
        <StageArea
          {...{ data, preset, dark, compare, view, seed, play, resample }}
          toggleView={() => setView((v) => !v)}
          toggleCompare={toggle}
          togglePlay={() => setPlay((v) => !v)}
        />
        <DiagnosticsPanel
          {...{ d, dark, structure, insight }}
          naive={module === 'lmm' && compare}
        />
      </div>
      {formula && <FormulaModal close={() => setFormula(false)} />}
    </div>
  );
}
