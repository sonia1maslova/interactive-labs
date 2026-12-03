import { useMemo, useState } from 'react';
import { pac, trgt } from '../engine/coupling';
import { arrow, circle, line, text } from '../ui/graphics';
import { axis, type Box, chart, panels } from '../ui/plot';
import { Canvas, cssColor, Formula, type Frame, Modes, Range, Stage, Stat } from '../ui/stage';

function drawSources(frame: Frame, signalBox: Box) {
  const { c: ctx, p: palette } = frame;
  text(ctx, '模拟中的信号来源', signalBox.x + 4, signalBox.y + 12, palette.ink, 13);
  const node = (x: number, y: number, label: string, color: string) => {
    circle(ctx, x, y, 16, palette.surface);
    circle(ctx, x, y, 16, color, false, 1.5);
    text(ctx, label, x, y, color, 14, 'center');
  };
  const x1 = signalBox.x + signalBox.w * 0.22;
  const x2 = signalBox.x + signalBox.w * 0.73;
  const y = signalBox.y + signalBox.h * 0.3;
  const central = (x1 + x2) / 2;
  text(ctx, '单向驱动', signalBox.x + 4, y - 34, palette.soft, 11);
  arrow(ctx, [x1 + 18, y], [x2 - 18, y], palette.teal, 2);
  node(x1, y, 'X', palette.teal);
  node(x2, y, 'Y', palette.teal);
  const uY = signalBox.y + signalBox.h * 0.6;
  const outY = signalBox.y + signalBox.h * 0.86;
  text(ctx, '同步共源', signalBox.x + 4, uY - 12, palette.soft, 11);
  arrow(ctx, [central - 8, uY + 15], [x1 + 7, outY - 16], palette.gold, 1.8);
  arrow(ctx, [central + 8, uY + 15], [x2 - 7, outY - 16], palette.gold, 1.8);
  node(central, uY, 'U', palette.gold);
  node(x1, outY, 'X', palette.gold);
  node(x2, outY, 'Y', palette.gold);
}

export function Coupling() {
  const [mode, setMode] = useState(0);
  const [sharp, setSharp] = useState(0.3);
  const [strength, setStrength] = useState(0.25);
  const [mix, setMix] = useState(1);
  const [drive, setDrive] = useState(1);
  const data = useMemo(() => (mode === 0 ? pac(sharp, strength) : null), [mode, sharp, strength]);
  const directed = useMemo(() => (mode === 1 ? trgt('drive', drive) : null), [mode, drive]);
  const shared = useMemo(() => (mode === 1 ? trgt('shared', 1, mix) : null), [mode, mix]);
  function preset(step: number) {
    setMode(step === 3 ? 1 : 0);
    setSharp(step === 2 ? 0.85 : 0);
    setStrength(0);
    setDrive(1);
    setMix(1);
  }
  function draw(frame: Frame) {
    const { c: ctx, p: palette, w: width, h: height } = frame;
    const [signalBox, comparisonBox] = panels(width, height, 0.54);
    if (data) {
      const signalPlot = chart(
        frame,
        signalBox,
        '波形与快波包络 · 秒',
        axis(0, 1, [0, 0.25, 0.5, 0.75, 1]),
        axis(-2.6, 2.6, [-2, 0, 2]),
      );
      signalPlot.trace(data.signal.slice(512, 769), 1 / 256, palette.teal, 1.7);
      signalPlot.trace(data.envelope.slice(512, 769), 1 / 256, palette.red, 2);
      const max = Math.max(0.1, Math.ceil(Math.max(...data.distribution) * 10) / 10);
      const phasePlot = chart(
        frame,
        comparisonBox,
        '相位分组 · 快波振幅占比',
        axis(-180, 180, [-180, -90, 0, 90, 180]),
        axis(0, max, [0, max / 2, max]),
      );
      data.distribution.forEach((v, i) => {
        const [x, y] = phasePlot.scale(-180 + i * 20 + 2, v);
        const [right, base] = phasePlot.scale(-180 + (i + 1) * 20 - 2, 0);
        ctx.fillStyle = palette.red;
        ctx.fillRect(x, y, right - x, base - y);
      });
      line(
        ctx,
        [phasePlot.scale(-180, 1 / 18), phasePlot.scale(180, 1 / 18)],
        palette.muted,
        1.2,
        [4, 4],
      );
    } else if (directed && shared) {
      drawSources(frame, signalBox);
      const limit = Math.max(
        0.4,
        Math.ceil(
          Math.max(
            ...[directed, shared].flatMap((result) => [
              Math.abs(result.fwd.net),
              Math.abs(result.rev.net),
            ]),
          ) * 5,
        ) / 5,
      );
      const plot = chart(
        frame,
        comparisonBox,
        '净 Granger · X → Y 减 Y → X',
        axis(-limit, limit, [-limit, 0, limit]),
        axis(0, 5, []),
      );
      const bars = [
        [4, '单向 · 正放', directed.fwd.net, palette.teal],
        [3, '单向 · 倒放', directed.rev.net, palette.teal],
        [1.65, '共源 · 正放', shared.fwd.net, palette.gold],
        [0.65, '共源 · 倒放', shared.rev.net, palette.gold],
      ] as const;
      for (const [i, label, v, color] of bars) {
        const [x, y] = plot.scale(v, i);
        const zero = plot.scale(0, i)[0];
        text(ctx, label, plot.left, y - 10, palette.soft, 10);
        ctx.fillStyle = color;
        ctx.fillRect(Math.min(x, zero), y, Math.max(1, Math.abs(x - zero)), 6);
      }
      plot.ruleX(0, palette.muted);
    }
  }
  function readouts() {
    if (data) {
      return (
        <>
          <Stat label="调制指数 MI" value={data.mi.toFixed(5)} color={cssColor.red} />
          <Stat label="相位组数" value="18" />
          <Stat label="真耦合 m" value={strength.toFixed(2)} />
        </>
      );
    }
    if (directed && shared) {
      return (
        <>
          <Stat
            label="单向 ΔF 正 / 反"
            value={`${directed.fwd.net.toFixed(3)} / ${directed.rev.net.toFixed(3)}`}
          />
          <Stat
            label="共源 ΔF 正 / 反"
            value={`${shared.fwd.net.toFixed(3)} / ${shared.rev.net.toFixed(3)}`}
            color={cssColor.gold}
          />
        </>
      );
    }
    return null;
  }
  return (
    <>
      <Stage
        title={mode ? '正放与倒放，分别拟合两阶预测模型' : '把快波振幅按慢波相位分组'}
        canvas={<Canvas label="相位振幅耦合或两种生成机制的时间反演检验" draw={draw} />}
        telemetry={readouts()}
        caption={
          mode
            ? 'X → Y 的预测增益由受限模型与完整模型的残差方差比给出。青条对应单向驱动，金条对应同步共源。每个模型先用原记录，再用倒放的记录拟合。'
            : '青线是合成记录，红线是 30–70 Hz 快波的振幅包络。右图横轴是 3–9 Hz 慢波的相位（度），虚线是均匀分布。MI 衡量各组偏离均匀分布的程度。'
        }
        controls={
          <>
            <Modes
              label="连接指标"
              names={['PAC 跨频耦合', 'Granger 与时间反演']}
              value={mode}
              onChange={setMode}
            />
            <Range
              label={mode ? '共源信噪差异' : '波形尖锐度'}
              min={0}
              max={1}
              step={0.05}
              digits={2}
              value={mode ? mix : sharp}
              onChange={mode ? setMix : setSharp}
            />
            <Range
              label={mode ? '单向驱动强度' : '真实耦合强度'}
              min={0}
              max={1}
              step={0.05}
              digits={2}
              value={mode ? drive : strength}
              onChange={mode ? setDrive : setStrength}
            />
          </>
        }
        steps={[
          ['① 光滑慢波，关闭真耦合', () => preset(1)],
          ['② 只加尖峰，重读 MI', () => preset(2)],
          ['③ 比较两组时间反演结果', () => preset(3)],
        ]}
      />
      <Formula
        tex={String.raw`\mathrm{MI}=\frac{\htmlClass{red}{D_{\rm KL}(P_{\rm amp}\|U)}}{\ln 18},\qquad \Delta F_{\rm fwd}\,\Delta F_{\rm rev}<0`}
        symbols={[
          ['red', '相位分组的振幅分布'],
          ['teal', '单向驱动的净预测增益'],
          ['gold', '同步共源的净预测增益'],
        ]}
        note="左式将相位分组的振幅与均匀分布 U 比较。右式只检验时间反演是否翻号。在本页的两个预设中，单向驱动翻号，同步不等信噪比共源同号。如果共同输入先到 X、隔一个采样点才到 Y，两者即使没有直接作用也可能翻号。仅凭这个检验无法确认直接因果。"
      />
    </>
  );
}
