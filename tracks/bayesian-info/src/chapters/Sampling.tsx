import { useMemo, useState } from 'react';
import { type Chain, ess, type Point, runHMC, runRWMH, type Target } from '../engine/mcmc';
import { line, path } from '../ui/graphics';
import { usePlayback } from '../ui/playback';
import { type Box, plot, split, whole } from '../ui/plot';
import { Canvas, Formula, type Frame, Modes, Range, Stage, Stat } from '../ui/stage';

const total = 480;
function terrain(
  frame: Frame,
  box: Box,
  chain: Chain,
  pos: number,
  target: Target,
  name: string,
  ink: string,
) {
  const { c: ctx, p: palette } = frame;
  const chart = plot(frame, box, -3.6, 3.6, -3.4, 4.1, name, '参数 x', 'y');
  for (const level of [0.75, 1.5, 2.25, 3]) {
    const contour = path(100, (u) => {
      const angle = u * 2 * Math.PI;
      const z = level * Math.cos(angle);
      const v = level * Math.sin(angle);
      return target === 'canyon'
        ? [z, 0.92 * z + Math.sqrt(1 - 0.92 ** 2) * v]
        : [1.15 * z, 0.55 * ((1.15 * z) ** 2 - 1) + 0.34 * v];
    });
    chart.trace(contour, palette.teal, 1);
  }
  const completed = Math.floor(pos);
  const bins = Array<number>(24).fill(0);
  for (let i = 0; i < completed; i++) {
    const x = chain.moves[i].point[0];
    const k = Math.floor(((x + 3.6) / 7.2) * bins.length);
    if (k >= 0 && k < bins.length) {
      bins[k]++;
    }
  }
  const peak = Math.max(1, ...bins);
  chart.inside(() =>
    bins.forEach((v, i) => {
      const left = chart.l + (i * (chart.r - chart.l)) / bins.length;
      const height = (v / peak) * (chart.bt - chart.t) * 0.14;
      ctx.fillStyle = palette.strong;
      ctx.fillRect(left, chart.bt - height, (chart.r - chart.l) / bins.length - 1, height);
    }),
  );
  const recent = chain.moves.slice(Math.max(0, completed - 38), completed);
  for (const move of recent) {
    if (move.accepted) {
      chart.trace(move.path, ink, 1.4);
    } else if (move.proposal.every(Number.isFinite)) {
      const [x, y] = move.proposal;
      if (x >= -3.6 && x <= 3.6 && y >= -3.4 && y <= 4.1) {
        chart.inside(() => {
          const [u, v] = chart.xy(x, y);
          line(
            ctx,
            [
              [u - 2.5, v - 2.5],
              [u + 2.5, v + 2.5],
            ],
            palette.red,
          );
          line(
            ctx,
            [
              [u - 2.5, v + 2.5],
              [u + 2.5, v - 2.5],
            ],
            palette.red,
          );
        });
      }
    }
  }
  let tip: Point = completed ? chain.moves[completed - 1].point : [0, 0];
  if (completed < chain.moves.length) {
    const move = chain.moves[completed];
    const part = (pos - completed) * (move.path.length - 1);
    if (move.accepted) {
      const j = Math.floor(part);
      const s = part - j;
      const nextPoint = move.path[j + 1] ?? move.path[j];
      tip = [
        move.path[j][0] + s * (nextPoint[0] - move.path[j][0]),
        move.path[j][1] + s * (nextPoint[1] - move.path[j][1]),
      ];
      chart.trace([...move.path.slice(0, j + 1), tip], ink, 2);
    }
  }
  chart.point(...tip, ink, 4);
  chart.point(...tip, palette.bg, 1.5);
}
export function Sampling() {
  const [mode, setMode] = useState(2);
  const [target, setTarget] = useState<Target>('canyon');
  const [scale, setScale] = useState(0.8);
  const clock = usePlayback(100, total, 24);
  const n = Math.floor(clock.value);
  const chains = useMemo(
    () => [runRWMH(target, total, 0.9 * scale), runHMC(target, total, 0.25 * scale)],
    [target, scale],
  );
  const stats = useMemo(
    () =>
      chains.map((chain, index) => {
        const rows = chain.moves.slice(0, n);
        return {
          sampler: index === 0 ? 'MH' : 'HMC',
          ess: ess(rows.map((r) => r.point[0])),
          rate: rows.filter((move) => move.accepted).length / Math.max(1, n),
        };
      }),
    [chains, n],
  );
  function preset(nextMode: number, t: Target, s: number) {
    setMode(nextMode);
    setTarget(t);
    setScale(s);
    clock.jump(140);
  }
  function drawSamplers(frame: Frame) {
    const { p: palette } = frame;
    const boxes = mode === 2 ? split(frame, 0.5) : [whole(frame)];
    boxes.forEach((box, i) => {
      const j = mode === 2 ? i : mode;
      terrain(
        frame,
        box,
        chains[j],
        clock.value,
        target,
        j ? 'HMC · 十二步蛙跳' : 'Metropolis · 随机漫步',
        palette.gold,
      );
    });
  }

  return (
    <>
      <Stage
        title="在同一幅后验地形上行走"
        caption="青色等高线围出高概率区，琥珀路径显示最近的已接受移动，红叉标记被拒提议，底边直方图累计 x 样本。有效样本量（ESS）按 x 方向的自相关估计；负相关时估计值可超过步数。"
        canvas={
          <Canvas label="目标等高线、漫步与哈密顿轨迹、拒绝点和边缘直方图" draw={drawSamplers} />
        }
        telemetry={
          <>
            {stats.map(
              (s, j) =>
                (mode === 2 || mode === j) && (
                  <Stat
                    key={s.sampler}
                    label={`${s.sampler} · ESS / 步数`}
                    value={`${s.ess.toFixed(0)} / ${n} · 接受 ${(100 * s.rate).toFixed(0)}%`}
                  />
                ),
            )}
          </>
        }
        controls={
          <>
            <Modes
              label="采样器"
              names={['Metropolis 漫步', 'HMC 哈密顿', '并排对比']}
              value={mode}
              onChange={setMode}
            />
            <Modes
              label="目标地形"
              names={['相关峡谷', '香蕉弯道']}
              value={Number(target === 'banana')}
              onChange={(v) => setTarget(v ? 'banana' : 'canyon')}
            />
            <Range
              label="步长缩放"
              min={0.15}
              max={1.8}
              step={0.05}
              digits={2}
              value={scale}
              onChange={setScale}
            />
          </>
        }
        playback={
          <button type="button" onClick={clock.toggle}>
            {clock.playing ? 'Ⅱ 暂停轨迹' : '▶ 播放轨迹'}
          </button>
        }
        steps={[
          ['① 漫步受困于相关峡谷', () => preset(0, 'canyon', 0.35)],
          ['② HMC 沿动量横穿弯道', () => preset(1, 'banana', 0.75)],
          ['③ 大步长带来更多拒绝', () => preset(1, 'banana', 1.8)],
        ]}
      />
      <Formula
        tex={String.raw`\begin{aligned}H(q,p)&=\htmlClass{teal}{U(q)}+\tfrac12\htmlClass{gold}{p^\top M^{-1}p}\\ \dot q&=p,\qquad\dot p=-\nabla_q U(q)\end{aligned}`}
        symbols={[
          ['teal', 'U(q) · 目标地形'],
          ['gold', 'p · 轨迹的动量'],
          ['red', '× · 拒绝提议'],
        ]}
        note="位置 q 代表模型参数，U 是对数后验取负，p 是每轮重新抽取的动量。此处质量矩阵 M 为单位阵。蛙跳积分后还要按能量变化决定是否接受；被拒时保留原位置。图中按转移次数比较，HMC 每次转移还要计算多次梯度。"
      />
    </>
  );
}
