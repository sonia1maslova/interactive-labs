import { analyzeGranger, type GrangerParams, grangerPresets } from './engine/granger';
import { analyzeIrasa, type IrasaParams, irasaPresets } from './engine/irasa';
import { analyzePac, type PacParams, pacPresets } from './engine/pac';
import { analyzeSplice, type SpliceParams, splicePresets } from './engine/splice';
export const ids = ['pac', 'splice', 'granger', 'aperiodic'] as const;
export type Id = (typeof ids)[number];
export type Config =
  | { id: 'pac'; p: PacParams }
  | { id: 'splice'; p: SpliceParams }
  | { id: 'granger'; p: GrangerParams }
  | { id: 'aperiodic'; p: IrasaParams };
export function calculate(c: Config) {
  switch (c.id) {
    case 'pac':
      return { ...c, d: analyzePac(c.p) };
    case 'splice':
      return { ...c, d: analyzeSplice(c.p) };
    case 'granger':
      return { ...c, d: analyzeGranger(c.p) };
    case 'aperiodic':
      return { ...c, d: analyzeIrasa(c.p) };
  }
}
export type Experiment = ReturnType<typeof calculate>;
export const presets: Record<Id, Record<string, string>> = {
  pac: { asymmetry_trap: '尖锐波形 · 假 PAC', true_pac: '真实的 θ–γ 耦合' },
  splice: { seam_ringing: '跨试次接缝振铃', ringing_width: '振铃的时间宽度' },
  granger: { common_source_trap: '共源混叠 · 假方向', true_directed_flow: '真实的定向传递' },
  aperiodic: {
    slope_tilt_trap: '斜率变化 · 假 γ 增强',
    true_gamma_plus_tilt: '斜率变化与真实 γ 峰',
  },
};
export function getPreset(id: Id, key: string): Config {
  switch (id) {
    case 'pac':
      return { id, p: { ...pacPresets[key as keyof typeof pacPresets] } };
    case 'splice':
      return { id, p: { ...splicePresets[key as keyof typeof splicePresets] } };
    case 'granger':
      return { id, p: { ...grangerPresets[key as keyof typeof grangerPresets] } };
    case 'aperiodic':
      return { id, p: { ...irasaPresets[key as keyof typeof irasaPresets] } };
  }
}
export const info = {
  pac: {
    tab: '假 PAC',
    title: '波形制造的耦合',
    en: 'Phase–amplitude coupling',
    intro: '当慢波的波峰变尖，高频振幅也会随相位起伏。检验这份耦合来自哪里。',
    sample: '256 Hz · 2,048 点',
    hud: String.raw`x(t)=\cos(\phi_\theta+\kappa\sin\phi_\theta)+g_\gamma(t)+\varepsilon_t`,
    formula: String.raw`\mathrm{MI}=D_{\mathrm{KL}}(P\Vert U)/\ln 18`,
    guide: '按慢波相位将高频振幅分成 18 组。各组均值越不均匀，调制指数 MI 越大。',
    detail:
      '固定相位，把振幅从 16 个半秒区块中重新排列 199 次。p 值衡量观察到的耦合是否超出这些随机对照。波形本身的谐波也能通过检验。有限阶滤波器会保留过渡带内的部分谐波。',
  },
  splice: {
    tab: '拼接伪迹',
    title: '接缝处的虚假高频',
    en: 'Trial boundaries',
    intro: '四段试次都只含 10 Hz 振荡。改变滤波顺序，观察接缝附近的高频能量。',
    sample: '256 Hz · 4 × 1 s',
    hud: String.raw`x_k(t)=\sin(2\pi\,10t+\phi_k)+d_k+\varepsilon_t`,
    formula: String.raw`R=P_{\mathrm{seam}}/P_{\mathrm{interior}}`,
    guide: '滤波器同时读取一个时间窗内的多个采样点。跨越接缝时，信号的突然跳变会产生振铃。',
    detail:
      '用 25–55 Hz 滤波结果的均方值估计功率。接缝区取 ±35 ms，内部区与接缝相距至少 180 ms。按试次镜像延拓，滤波和小波变换都只读取本试次的数据。',
  },
  granger: {
    tab: '假 Granger',
    title: '谁在预测谁？',
    en: 'Time-reversed Granger',
    intro: '两条记录可能共享同一信号源。把时间反过来，检查预测优势是否跟着反向。',
    sample: '200 Hz · 512 点',
    hud: String.raw`Y_t=mZ_t+cX_{t-2}+\sigma_Y\eta_t`,
    formula: String.raw`\Delta F=F_{X\to Y}-F_{Y\to X}`,
    guide: '在预测 Y 时加入 X 的过去。如果残差方差下降，X 就提供了额外的预测信息。',
    detail:
      '用同样的 VAR 阶数拟合原序列与两条同时倒序的序列。此模拟中，共源与噪声差异产生的净优势通常同号，真实延迟传递通常使净优势翻转。单次符号翻转不能证明观测数据存在因果效应。',
  },
  aperiodic: {
    tab: '1/f · IRASA',
    title: '抬升的频谱背景',
    en: 'Aperiodic separation',
    intro: '同一根 α 峰放在两种频谱背景上。分离背景，检查 γ 频段的功率增加还剩多少。',
    sample: '256 Hz · 2 × 8 s',
    hud: String.raw`S_{\mathrm{mix}}(f)=S_{1/f}(f)+S_{\mathrm{osc}}(f)`,
    formula: String.raw`S_{1/f}=\underset{h}{\mathrm{median}}\sqrt{S_hS_{1/h}}`,
    guide: '用互为倒数的比例拉伸和压缩信号。窄带峰移动，而配对频谱的几何均值保留了非周期背景。',
    detail:
      '在 1.1 到 1.9 的九组比例上取中位数，得到背景估计。混合谱减去背景得到有正有负的振荡残差。原始谱与振荡谱各以条件 A 的对应频段功率为分母。若 A 的振荡残差非正，该百分比无定义。另将残差差值除以 A 的原始 γ 功率，便于比较绝对量级。',
  },
};
export interface Knob {
  key: string;
  name: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
}
const k = (key: string, name: string, min: number, max: number, step: number, unit = ''): Knob => ({
  key,
  name,
  min,
  max,
  step,
  unit,
});
export const knobs: Record<Id, Knob[]> = {
  pac: [
    k('asymmetry', '波形尖锐度 κ', 0, 0.85, 0.01),
    k('trueGamma', '真实 γ 振幅', 0, 1, 0.01),
    k('highLow', '高频通带下限', 10, 40, 1, 'Hz'),
    k('highHigh', '高频通带上限', 22, 75, 1, 'Hz'),
    k('filterOrder', '滤波器阶数', 24, 160, 2),
    k('snrDb', '信噪比', 0, 25, 1, 'dB'),
  ],
  splice: [
    k('phaseJump', '试次相位跳变', 0, Math.PI, Math.PI / 100, 'π'),
    k('dcStep', '接缝电平差', 0, 1.5, 0.05),
    k('filterOrder', '滤波器阶数', 24, 160, 2),
    k('cycles', '小波周期数', 3, 12, 1),
  ],
  granger: [
    k('commonMix', '共源混合权重', 0, 1, 0.01),
    k('noiseRatio', '噪声比 σY / σX', 1, 5, 0.1, '×'),
    k('trueCausal', '真实 X → Y 强度', 0, 1, 0.01),
    k('order', 'VAR 模型阶数', 2, 8, 1),
  ],
  aperiodic: [
    k('slopeA', '条件 A 斜率 χ', 0.7, 2.8, 0.05),
    k('slopeB', '条件 B 斜率 χ', 0.7, 2.8, 0.05),
    k('alphaAmp', '真实 α 振幅', 0, 1, 0.05),
    k('gammaAmp', '真实 γ 振幅', 0, 1, 0.05),
  ],
};
export const numeric = (c: Config, key: string): number => Reflect.get(c.p, key);
export const signed = (v: number, n = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(n);
export const chance = (v: number) => (v < 0.001 ? '< 0.001' : v.toFixed(3));
export type Metric = [string, string, string, string?];
export function metrics(e: Experiment): Metric[] {
  switch (e.id) {
    case 'pac':
      return [
        ['Tort MI', e.d.mi.toFixed(4), '18 个相位分箱'],
        [
          '置换检验 p 值',
          e.d.pValue.toFixed(3),
          'z = ' + e.d.zScore.toFixed(2),
          e.p.trueGamma === 0 && e.d.pValue < 0.05 ? 'danger' : '',
        ],
        ['谐波畸变比', (e.d.harmonicRatio * 100).toFixed(1) + '%', '2–4 次谐波 / 基频'],
        ['有效高频真实幅值', e.p.trueGamma.toFixed(2), '36 Hz 载波', 'ok'],
      ];
    case 'splice':
      return [
        ['接缝附近 γ 功率', e.d.seamPower.toPrecision(3), '接缝 ±35 ms'],
        ['试次内部 γ 功率', e.d.interiorPower.toPrecision(3), '距接缝 ≥180 ms'],
        ['接缝 / 内部', e.d.ratio.toFixed(2) + '×', '25–55 Hz', e.d.ratio > 3 ? 'danger' : 'ok'],
        ['阶数 / 小波周期', e.p.filterOrder + ' / ' + e.p.cycles, 'FIR / Morlet'],
      ];
    case 'granger':
      return [
        [
          'X → Y 预测增益',
          e.d.forward.xToY.toFixed(3),
          'p ' + (e.d.forward.pXtoY < 0.001 ? '' : '= ') + chance(e.d.forward.pXtoY),
        ],
        [
          'Y → X 预测增益',
          e.d.forward.yToX.toFixed(3),
          'p ' + (e.d.forward.pYtoX < 0.001 ? '' : '= ') + chance(e.d.forward.pYtoX),
        ],
        ['原始净方向 ΔF', signed(e.d.forward.net, 3), '正值指向 Y'],
        [
          '倒序净方向 ΔF',
          signed(e.d.reversed.net, 3),
          e.d.forward.net * e.d.reversed.net < 0 ? '净方向翻转' : '净方向同号',
          e.d.forward.net * e.d.reversed.net < 0 ? 'ok' : 'danger',
        ],
      ];
    case 'aperiodic':
      return [
        [
          '原始 γ 功率变化',
          signed(e.d.rawGammaChangePct, 1) + '%',
          'B 相对 A · 30–55 Hz',
          !e.p.gammaAmp && e.d.rawGammaChangePct > 80 ? 'danger' : '',
        ],
        [
          '剥离后 γ 振荡变化',
          Number.isFinite(e.d.oscGammaChangePct) ? signed(e.d.oscGammaChangePct, 1) + '%' : '—',
          Number.isFinite(e.d.oscGammaChangePct) ? '相对 A 的振荡残差' : 'A 的残差功率 ≤ 0',
          'ok',
        ],
        ['估计斜率 χ̂A', e.d.a.slope.toFixed(2), '条件 A · 4–50 Hz'],
        ['估计斜率 χ̂B', e.d.b.slope.toFixed(2), '条件 B · 4–50 Hz'],
      ];
  }
}
