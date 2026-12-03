import { useMemo, useState } from 'react';
import { frequencies, spectrum } from '../engine/aperiodic';
import { computeMorlet, computeSTFT, type Spectrogram } from '../engine/timefreq';
import { fill, line, text } from '../ui/graphics';
import { heatImage } from '../ui/heat';
import { axis, type Box, chart, note, panels } from '../ui/plot';
import { Canvas, cssColor, Formula, type Frame, Modes, Range, Stage, Stat } from '../ui/stage';

function spectrogram(frame: Frame, box: Box, title: string, map: Spectrogram, tiles: boolean) {
  const { c: ctx, p: palette } = frame;
  const plot = chart(
    frame,
    box,
    title,
    axis(0, 2, [0, 0.5, 1, 1.5, 2]),
    axis(2, 75, [10, 30, 52, 75]),
  );
  ctx.drawImage(
    heatImage(map),
    plot.left,
    plot.top,
    plot.right - plot.left,
    plot.bottom - plot.top,
  );
  for (const [t, f] of [
    [1.2, 52],
    [1.31, 52],
    [0.32, 8.5],
    [0.32, 11.5],
  ]) {
    const [x, y] = plot.scale(t, f);
    line(
      ctx,
      [
        [x - 4, y],
        [x + 4, y],
      ],
      '#f9ead1',
      1,
    );
    line(
      ctx,
      [
        [x, y - 3],
        [x, y + 3],
      ],
      '#f9ead1',
      1,
    );
  }
  if (tiles) {
    for (const f of [10, 52]) {
      const tile = map.tile(f);
      const topLeft = plot.scale(0.68 - tile.time, f + tile.frequency);
      const bottomRight = plot.scale(0.68 + tile.time, f - tile.frequency);
      ctx.fillStyle = 'rgba(255,255,255,.13)';
      ctx.fillRect(
        topLeft[0],
        topLeft[1],
        bottomRight[0] - topLeft[0],
        bottomRight[1] - topLeft[1],
      );
      line(ctx, [topLeft, [bottomRight[0], topLeft[1]]], palette.teal, 3);
      line(ctx, [[bottomRight[0], topLeft[1]], bottomRight], palette.gold, 3);
      line(ctx, [bottomRight, [topLeft[0], bottomRight[1]], topLeft], '#e8e7db', 1);
    }
  }
}
export function TimeFreq() {
  const [mode, setMode] = useState(0);
  const [width, setWidth] = useState(0.32);
  const [cycles, setCycles] = useState(9);
  const [tiles, setTiles] = useState(true);
  const stft = useMemo(() => computeSTFT(width), [width]);
  const morlet = useMemo(() => computeMorlet(cycles), [cycles]);
  const tile = (mode === 2 ? morlet : stft).tile(10);
  function preset(nextMode: number, windowWidth: number) {
    setMode(nextMode);
    setWidth(windowWidth);
    setCycles(9);
    setTiles(true);
  }
  function draw(frame: Frame) {
    const { w: canvasWidth, h: height, c: ctx, p: palette } = frame;
    const body = height - 28;
    const [stftBox, morletBox] = panels(canvasWidth, body);
    const whole = { x: 14, y: 12, w: canvasWidth - 28, h: body - 22 };
    if (mode !== 2) {
      spectrogram(
        frame,
        mode === 0 ? stftBox : whole,
        `Hann 窗 · ${Math.round(width * 1000)} ms`,
        stft,
        tiles,
      );
    }
    if (mode !== 1) {
      spectrogram(
        frame,
        mode === 0 ? morletBox : whole,
        `Morlet 小波 · ${cycles} 周期`,
        morlet,
        tiles,
      );
    }
    const y = height - 13;
    const left = 18;
    const gradient = ctx.createLinearGradient(left, 0, left + 70, 0);
    gradient.addColorStop(0, '#131d2c');
    gradient.addColorStop(0.5, '#37808d');
    gradient.addColorStop(1, '#f9c669');
    ctx.fillStyle = gradient;
    ctx.fillRect(left, y - 4, 70, 7);
    text(ctx, '−36 至 +6 dB', left + 78, y, palette.soft, 10);
    text(ctx, '横轴 时间 / s     纵轴 频率 / Hz', canvasWidth - 16, y, palette.soft, 10, 'right');
  }
  return (
    <>
      <Stage
        title="用两种窗口看同一段信号"
        canvas={<Canvas label="带时频不确定度框的短时傅里叶和小波振幅图" draw={draw} />}
        telemetry={
          <>
            <Stat label="10 Hz 处 σₜ" value={`${(tile.time * 1000).toFixed(1)} ms`} />
            <Stat label="频率 σf" value={`${tile.frequency.toFixed(2)} Hz`} color={cssColor.gold} />
            <Stat label="时间 × 频率" value={(tile.time * tile.frequency).toFixed(4)} />
          </>
        }
        caption="十字标记已知的两个 α 频率和两次 γ 爆发。框宽、框高各取两个能量标准差，表示测量范围。并排模式下滑块改变 Hann 窗宽，小波周期数保持固定。"
        controls={
          <>
            <Modes
              label="时频方法"
              names={['并排比较', '仅 STFT', '仅 Morlet']}
              value={mode}
              onChange={setMode}
            />
            {mode === 2 ? (
              <Range label="小波周期数" min={3} max={12} value={cycles} onChange={setCycles} />
            ) : (
              <Range
                label="Hann 窗宽（s）"
                min={0.08}
                max={0.72}
                step={0.01}
                digits={2}
                value={width}
                onChange={setWidth}
              />
            )}
            <button type="button" aria-pressed={tiles} onClick={() => setTiles(!tiles)}>
              测不准框 {tiles ? '开' : '关'}
            </button>
          </>
        }
        steps={[
          ['① 窄窗，找两次 γ 爆发', () => preset(1, 0.08)],
          ['② 宽窗，找两条 α 节律', () => preset(1, 0.72)],
          ['③ 看小波窗随频率收窄', () => preset(2, 0.72)],
        ]}
      />
      <Formula
        tex={String.raw`\htmlClass{teal}{\sigma_t}\,\htmlClass{gold}{\sigma_f}\geqslant\frac{1}{4\pi}`}
        symbols={[
          ['teal', '时间标准差 · 框的横边'],
          ['gold', '频率标准差 · 框的竖边'],
        ]}
        note="这里用平方模（能量）计算宽度，频率单位是 Hz。理想高斯包络达到等号；小波框采用母高斯的能量宽度，低周期数的零均值修正会使实际带宽略有偏离。Hann 窗的两个宽度从离散窗和它的频谱求得。"
      />
    </>
  );
}

export function Aperiodic() {
  const [chi, setChi] = useState(1.2);
  const [alpha, setAlpha] = useState(0.55);
  const [show, setShow] = useState(true);
  const data = useMemo(() => spectrum(chi, alpha), [chi, alpha]);
  const ref = useMemo(() => spectrum(0.8, alpha), [alpha]);
  function preset(step: number) {
    setChi(2.2);
    setAlpha(step === 3 ? 0 : 0.55);
    setShow(step !== 1);
  }
  function draw(frame: Frame) {
    const { w: canvasWidth, h: height, c: ctx, p: palette } = frame;
    const [spectrumBox, summaryBox] = panels(canvasWidth, height, 0.62);
    const log = Math.log10;
    const ticks = [2, 5, 10, 20, 48];
    const plot = chart(
      frame,
      spectrumBox,
      '功率谱密度 · 双对数坐标',
      {
        bounds: [log(2), log(48)],
        ticks: ticks.map(log),
        format: (x) => String(Math.round(10 ** x)),
      },
      axis(-1.5, 2.1, [-1, 0, 1, 2]),
    );
    const xs = frequencies.map(Math.log10);
    const indices = Array.from(frequencies.keys()).filter(
      (i) => frequencies[i] >= 8 && frequencies[i] <= 12,
    );
    const top = indices.map((i) => plot.scale(xs[i], data.logPower[i]));
    const base = indices.map((i) => plot.scale(xs[i], data.baseline[i])).reverse();
    plot.within(() => {
      fill(ctx, [plot.scale(log(8), -1.5), ...top, plot.scale(log(12), -1.5)], palette.gold, 0.22);
      if (show) {
        fill(ctx, [...top, ...base], palette.teal, 0.45);
      }
    });
    plot.curve(xs, data.logPower, palette.teal, 2);
    plot.curve(xs, data.baseline, palette.muted, 2, [5, 4]);
    plot.ruleX(log(20), palette.muted);
    note(frame, '20 Hz 支点', plot.scale(log(20), 0)[0], plot.top + 12, palette.soft, 'center');
    const residualBox = { ...summaryBox, h: summaryBox.h * 0.6 };
    const barsBox = {
      ...summaryBox,
      y: summaryBox.y + summaryBox.h * 0.63,
      h: summaryBox.h * 0.37,
    };
    const flat = chart(
      frame,
      residualBox,
      '扣背景后 · log₁₀ 峰高',
      axis(2, 48, [2, 10, 30, 48]),
      axis(-0.1, 1.3, [0, 0.6, 1.2]),
    );
    if (show) {
      flat.curve(frequencies, data.flat, palette.teal, 2);
    } else {
      note(
        frame,
        '打开「扣除背景」查看',
        0.5 * (flat.left + flat.right),
        0.5 * (flat.top + flat.bottom),
        palette.soft,
        'center',
      );
    }
    text(ctx, '相对浅斜率参考（χ = 0.8）', barsBox.x + 4, barsBox.y + 8, palette.ink, 12);
    for (const [i, label, value, color] of [
      [0, '总功率', data.total / ref.total, palette.gold],
      [1, '峰高', ref.peak > 0.06 ? data.peak / ref.peak : 0, palette.teal],
    ] as const) {
      if (i === 1 && !show) {
        continue;
      }
      const y = barsBox.y + 30 + i * Math.min(26, (barsBox.h - 22) / 2);
      const left = barsBox.x + 50;
      const width = barsBox.w - 103;
      text(ctx, label, barsBox.x + 4, y, palette.soft, 11);
      ctx.fillStyle = palette.grid;
      ctx.fillRect(left, y - 3, width, 6);
      ctx.fillStyle = color;
      ctx.fillRect(left, y - 3, width * Math.min(value / 3.6, 1), 6);
      text(
        ctx,
        i === 1 && ref.peak <= 0.06 ? '无峰' : `${value.toFixed(2)}×`,
        left + width + 5,
        y,
        color,
        11,
      );
    }
  }
  return (
    <>
      <Stage
        title="绕 20 Hz 旋转背景"
        canvas={<Canvas label="双对数功率谱、稳健背景线、扣背景谱与频带比较" draw={draw} />}
        caption="左图横轴为 Hz，纵轴为 log₁₀ 功率。虚线是拟合的背景。金色带标出 8–12 Hz，青色面积表示高于背景的部分。比较条分别以相同峰高、χ = 0.8 的结果为参照。"
        telemetry={
          <>
            <Stat label="8–12 Hz 总功率" value={data.total.toFixed(2)} color={cssColor.gold} />
            <Stat label="估计斜率 χ̂" value={data.chi.toFixed(3)} />
            <Stat label="扣背景峰高" value={`${data.peak.toFixed(3)} log₁₀`} />
          </>
        }
        controls={
          <>
            <Range
              label="背景斜率 χ"
              min={0.6}
              max={2.4}
              step={0.05}
              digits={2}
              value={chi}
              onChange={setChi}
            />
            <Range
              label="α 峰高 A"
              min={0}
              max={1.2}
              step={0.05}
              digits={2}
              value={alpha}
              onChange={setAlpha}
            />
            <button type="button" aria-pressed={show} onClick={() => setShow(!show)}>
              扣除背景 {show ? '开' : '关'}
            </button>
          </>
        }
        steps={[
          ['① 固定峰高，让背景变陡', () => preset(1)],
          ['② 扣除背景，比较峰高', () => preset(2)],
          ['③ 去掉 α 峰，只留背景', () => preset(3)],
        ]}
      />
      <Formula
        tex={String.raw`\log_{10}P(f)=\htmlClass{muted}{b-\chi\log_{10}(f/20)}+\htmlClass{teal}{G(f;10,A,1.6)}`}
        symbols={[
          ['muted', '非周期背景 · 虚线'],
          ['teal', '周期峰 · 背景以上'],
        ]}
        note="b 是 20 Hz 处的背景对数功率。G 是对数功率上的高斯凸起，A 是其高度。总功率在线性尺度上积分；扣背景后的峰高用对数单位报告，两者各自与自己的参照值比较。"
      />
    </>
  );
}
