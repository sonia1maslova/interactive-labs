import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { series } from '../engine/fft';
import { filterDemo, type Order, response } from '../engine/filters';
import { evokedConvolution, wind, windingSpectrum } from '../engine/fourier';
import { arrow, circle, fill, line, text, type Vec2 } from '../ui/graphics';
import { axis, chart, note, panels } from '../ui/plot';
import { Canvas, cssColor, Formula, type Frame, Modes, Range, Stage, Stat } from '../ui/stage';
export function Fourier() {
  const [mode, setMode] = useState(0);
  const [f, setF] = useState(3.2);
  const [position, setPosition] = useState(100);
  const [playing, setPlaying] = useState(false);
  const spectrum = useMemo(windingSpectrum, []);
  const conv = useMemo(evokedConvolution, []);
  const wound = useMemo(() => wind(f), [f]);
  const window = useMemo(() => conv.windowAt(position), [conv, position]);
  // Scrubbing stops playback. Sample both controls only when a new scan starts.
  const playbackStart = useEffectEvent(() => ({ position, frequency: f }));
  useEffect(() => {
    if (!playing) {
      return;
    }
    let animationId = 0;
    let prev = 0;
    const start = playbackStart();
    let positionFloat = start.position;
    let currentFrequency = start.frequency;
    function tick(now: number) {
      if (prev) {
        const dt = Math.min((now - prev) / 1000, 0.06);
        if (!mode) {
          currentFrequency = (currentFrequency + dt * 1.35) % 14;
          setF(currentFrequency);
        } else {
          positionFloat = (positionFloat + dt * 45) % 256;
          setPosition(Math.floor(positionFloat));
        }
      }
      prev = now;
      animationId = requestAnimationFrame(tick);
    }
    animationId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationId);
  }, [playing, mode]);
  function preset(nextMode: number, v: number) {
    setPlaying(false);
    setMode(nextMode);
    if (nextMode) {
      setPosition(v);
    } else {
      setF(v);
    }
  }
  function drawWinding(frame: Frame) {
    const { c: ctx, w: width, h: height, p: palette } = frame;
    const [windingBox, spectrumBox] = panels(width, height);
    text(ctx, '缠绕平面 · 实部 / 虚部', windingBox.x + 3, windingBox.y + 10, palette.ink, 13);
    // Keep equal physical units on both dimensions even in a wide viewport.
    const side = Math.min(windingBox.w - 44, windingBox.h - 58);
    const origin: Vec2 = [windingBox.x + windingBox.w / 2, windingBox.y + windingBox.h / 2 + 5];
    const point = (x: number, y: number): Vec2 => [
      origin[0] + (x * side) / 4.7,
      origin[1] - (y * side) / 4.7,
    ];
    const right = point(2.25, 0);
    const up = point(0, 2.25);
    line(ctx, [point(-2.25, 0), right], palette.strong);
    line(ctx, [point(0, -2.25), up], palette.strong);
    for (const r of [1, 2]) {
      circle(ctx, ...origin, (r * side) / 4.7, palette.grid, false);
    }
    text(ctx, '实', right[0] + 2, right[1] + 9, palette.soft, 10);
    text(ctx, '虚', up[0] + 5, up[1], palette.soft, 10);
    line(
      ctx,
      Array.from(wound.re, (x, i) => point(x, wound.im[i])),
      palette.teal,
      1.7,
    );
    const tip = point(wound.x, wound.y);
    if (wound.amplitude > 0.01) {
      arrow(ctx, origin, tip, palette.gold, 3);
    }
    circle(ctx, ...tip, 4.5, palette.gold);
    note(frame, '重心', tip[0] + 6, tip[1] - 11, palette.gold);
    const spectrumPlot = chart(
      frame,
      spectrumBox,
      '重心距原点 · 随探测频率（Hz）',
      axis(0, 14, [0, 4, 6, 10, 14]),
      axis(0, 1, [0, 0.4, 0.8]),
    );
    spectrumPlot.trace(spectrum, 0.04, palette.teal);
    spectrumPlot.ruleX(f, palette.gold);
    circle(ctx, ...spectrumPlot.scale(f, wound.amplitude), 4, palette.gold);
    for (const freq of [4, 10]) {
      const pointOnPlot = spectrumPlot.scale(freq, spectrum[freq * 25]);
      note(frame, `${freq} Hz`, pointOnPlot[0], pointOnPlot[1] - 12, palette.teal, 'center');
    }
  }
  function drawConvolution(frame: Frame) {
    const { c: ctx, w: width, h: height, p: palette } = frame;
    const [signalBox, outputBox] = panels(width, height, 0.5, true);
    const signalPlot = chart(
      frame,
      signalBox,
      '诱发波形与高斯窗 · 时间（s）',
      axis(0, 1, [0, 0.25, 0.5, 0.75, 1]),
      axis(-0.7, 1.35, [-0.5, 0, 0.5, 1]),
    );
    signalPlot.trace(conv.x, 1 / 256, palette.muted, 1.2);
    signalPlot.trace(
      window.weights.map((v) => v / conv.kernel[20]),
      1 / 256,
      palette.gold,
    );
    const product = Array.from(window.product, (v, i) => signalPlot.scale(i / 256, v * 13));
    fill(ctx, [signalPlot.scale(0, 0), ...product, signalPlot.scale(1, 0)], palette.gold, 0.26);
    signalPlot.ruleX(position / 256, palette.gold);
    signalPlot.trace(conv.output, 1 / 256, palette.teal, 2.2);
    const outputPlot = chart(
      frame,
      outputBox,
      '频域乘积 · 幅值（相对输入谱最大值）',
      axis(0, 64, [0, 16, 32, 48, 64]),
      axis(0, 1.1, [0, 0.5, 1]),
    );
    const max = Math.max(...conv.sx);
    outputPlot.trace(
      conv.sx.map((v) => v / max),
      0.5,
      palette.muted,
    );
    outputPlot.trace(conv.sh, 0.5, palette.gold);
    outputPlot.trace(
      conv.sy.map((v) => v / max),
      0.5,
      palette.teal,
      3.8,
    );
    outputPlot.curve(
      series(conv.sx.length, (i) => i * 0.5),
      conv.sx.map((v, i) => (v * conv.sh[i]) / max),
      palette.violet,
      1.3,
      [3, 4],
    );
  }
  return (
    <>
      <Stage
        title={mode ? '滑动一扇高斯窗' : '旋转探针与频率扫描'}
        caption={
          mode
            ? '灰线为输入，金线为峰值归一的窗形，金色阴影为逐点乘积（放大显示）。青线为平滑结果。下图青线与紫色虚线重合，分别来自卷积输出和频谱相乘。'
            : '青线由 512 个样本依次缠绕而成。金点是这些点的重心，右图把重心距原点的距离记在相同的探测频率上。'
        }
        canvas={
          <Canvas
            label="缠绕平面与重心频谱，或滑动高斯窗与卷积频谱"
            draw={mode ? drawConvolution : drawWinding}
          />
        }
        telemetry={
          mode ? (
            <>
              <Stat label="窗中心" value={`${(position / 256).toFixed(3)} s`} />
              <Stat
                label="加权和"
                value={window.product.reduce((a, b) => a + b, 0).toFixed(4)}
                color={cssColor.gold}
              />
              <Stat label="卷积输出" value={conv.output[position].toFixed(4)} />
            </>
          ) : (
            <>
              <Stat label="探测频率" value={`${f.toFixed(2)} Hz`} />
              <Stat label="重心距离" value={wound.amplitude.toFixed(4)} color={cssColor.gold} />
            </>
          )
        }
        controls={
          <>
            <Modes
              label="变换模式"
              names={['傅里叶缠绕机', '滑动卷积定理']}
              value={mode}
              onChange={(nextMode) => {
                setMode(nextMode);
                setPlaying(false);
              }}
            />
            {mode ? (
              <Range
                label="滑窗位置（采样点）"
                value={position}
                min={0}
                max={255}
                onChange={(v) => preset(1, v)}
              />
            ) : (
              <Range
                label="探测频率 f（Hz）"
                value={f}
                min={0}
                max={14}
                step={0.02}
                digits={2}
                onChange={(v) => preset(0, v)}
              />
            )}
            <button type="button" onClick={() => setPlaying(!playing)}>
              {playing ? 'Ⅱ 暂停' : '▶ 自动扫描'}
            </button>
          </>
        }
        steps={[
          ['① 转到 4 Hz，观察重心偏移', () => preset(0, 4)],
          ['② 转到 6 Hz，看重心归零', () => preset(0, 6)],
          ['③ 滑窗验证频谱相乘', () => preset(1, 94)],
        ]}
      />
      <Formula
        tex={String.raw`\hat x(f)=\frac{1}{T}\int_0^T x(t)\,\htmlClass{teal}{e^{-i2\pi ft}}\,\mathrm dt,\qquad \mathcal F(x*h)=\mathcal F(x)\,\htmlClass{gold}{\mathcal F(h)}`}
        symbols={[
          ['teal', '缠绕轨迹'],
          ['gold', '高斯窗及其频谱'],
        ]}
        note="左式取有限观测时长内的平均。6 Hz 在 1.5 秒内正好转 9 圈，与常数、4 Hz 和 10 Hz 分量正交。右式在本例中用零填充后的离散变换验证线性卷积。"
      />
    </>
  );
}
export function Filters() {
  const [mode, setMode] = useState(0);
  const [fc, setFc] = useState(12);
  const [order, setOrder] = useState<Order>(4);
  const data = useMemo(() => filterDemo(order, fc), [order, fc]);
  const responses = useMemo(
    () => Array.from({ length: 241 }, (_, i) => response(i / 4, order, fc, data.fs)),
    [fc, order, data.fs],
  );
  function preset(nextMode: number, nextOrder: Order) {
    setMode(nextMode);
    setOrder(nextOrder);
    setFc(8);
  }
  function draw(frame: Frame) {
    const { p: palette, w: width, h: height, c: ctx } = frame;
    const [traceBox, responseBox] = panels(width, height, 0.5, true);
    const tracePlot = chart(
      frame,
      traceBox,
      '事件波形 · 时间（s）',
      axis(0, 2, [0, 0.5, 1, 1.2, 1.5, 2]),
      axis(-0.2, 1.18, [0, 0.5, 1]),
    );
    tracePlot.trace(data.raw, 1 / data.fs, palette.muted, 1.3);
    if (mode !== 2) {
      tracePlot.trace(data.causal, 1 / data.fs, palette.red, 2);
    }
    if (mode !== 1) {
      tracePlot.trace(data.zero, 1 / data.fs, palette.teal, 2);
    }
    tracePlot.ruleX(0.5, palette.muted);
    tracePlot.ruleX(1.2, palette.muted);
    note(frame, '脉冲', tracePlot.scale(0.5, 0)[0], tracePlot.top + 2, palette.soft, 'center');
    note(frame, '阶跃', tracePlot.scale(1.2, 0)[0], tracePlot.top + 2, palette.soft, 'center');
    const gap = 14;
    const gainBox = { ...responseBox, w: (responseBox.w - gap) * 0.48 };
    const delayBox = {
      ...responseBox,
      x: responseBox.x + gainBox.w + gap,
      w: responseBox.w - gainBox.w - gap,
    };
    const gainPlot = chart(
      frame,
      gainBox,
      '幅值响应 · Hz',
      axis(0, 60, [0, 30, 60]),
      axis(0, 1.05, [0, 0.5, 1]),
    );
    const gain = Float64Array.from(responses, (sample) => sample.gain);
    if (mode !== 2) {
      gainPlot.trace(gain, 0.25, palette.red);
    }
    if (mode !== 1) {
      gainPlot.trace(
        gain.map((x) => x * x),
        0.25,
        palette.teal,
      );
    }
    gainPlot.ruleX(fc, palette.gold);
    const delay = Float64Array.from(responses, (sample) => sample.delayMs);
    const max = Math.max(10, Math.ceil(Math.max(...delay) / 10) * 10);
    const delayPlot = chart(
      frame,
      delayBox,
      '群延迟（ms）· 频率（Hz）',
      axis(0, 60, [0, 30, 60]),
      axis(0, max, [0, max / 2, max]),
    );
    if (mode !== 2) {
      delayPlot.trace(delay, 0.25, palette.red);
    }
    if (mode !== 1) {
      line(ctx, [delayPlot.scale(0, 0), delayPlot.scale(60, 0)], palette.teal, 2);
    }
    delayPlot.ruleX(fc, palette.gold);
  }
  return (
    <>
      <Stage
        title="同一事件，两种滤波方向"
        caption="灰线为输入。比较峰顶的位置，再看阶跃之前的青线。表中回渗能量只计算阶跃本身的响应，排除了先前脉冲的贡献。金色虚线标出截止频率。"
        canvas={<Canvas label="脉冲和阶跃的因果与零相位滤波、幅值响应及群延迟" draw={draw} />}
        telemetry={
          <>
            <Stat
              label="因果峰延迟"
              value={`${data.causalLag.toFixed(1)} ms`}
              color={cssColor.red}
            />
            <Stat label="双向峰延迟" value={`${data.zeroLag.toFixed(1)} ms`} />
            <Stat label="阶跃前能量" value={data.preEnergy.toExponential(2)} />
          </>
        }
        controls={
          <>
            <Modes
              label="显示方式"
              names={['并列对照', '仅看因果', '仅看零相位']}
              value={mode}
              onChange={setMode}
            />
            <Range label="截止频率（Hz）" min={4} max={30} value={fc} onChange={setFc} />
            <label className="select">
              阶数
              <select value={order} onChange={(event) => setOrder(+event.target.value as Order)}>
                {[2, 4, 6].map((k) => (
                  <option key={k} value={k}>
                    {k} 阶
                  </option>
                ))}
              </select>
            </label>
          </>
        }
        steps={[
          ['① 6 阶、8 Hz 看波峰延迟', () => preset(1, 6)],
          ['② 双向滤波，看阶跃前回渗', () => preset(2, 6)],
          ['③ 降到 2 阶比较群延迟', () => preset(0, 2)],
        ]}
      />
      <Formula
        tex={String.raw`\tau_g(f)=-\frac{1}{2\pi}\frac{\mathrm d\angle H(f)}{\mathrm df},\qquad \htmlClass{teal}{H_{\rm zero}(f)}=|\htmlClass{red}{H_{\rm causal}(f)}|^2`}
        symbols={[
          ['red', '因果滤波'],
          ['teal', '双向零相位'],
        ]}
        note="群延迟是相位随频率变化的负斜率。不同频率可以有不同延迟。双向滤波使通带边缘的幅值再衰减一次；有限记录的端点还受到反射填充的影响。"
      />
    </>
  );
}
