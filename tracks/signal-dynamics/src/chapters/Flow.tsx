import { useMemo, useRef, useState } from 'react';
import {
  cubic,
  eigenvalues,
  equilibrium,
  field,
  hopfCurrent,
  memoryStep,
  orbitAmplitude,
  type Point,
  potential,
  recovery,
  rk4Step,
  trajectory,
} from '../engine/dynamics';
import { series } from '../engine/fft';
import { circle, line, text } from '../ui/graphics';
import { axis, type Box, chart, note, panels } from '../ui/plot';
import {
  ButtonGroup,
  Canvas,
  cssColor,
  type Drag,
  Formula,
  type Frame,
  Modes,
  Range,
  Stage,
  Stat,
} from '../ui/stage';

type Orbit = { state: Point; history: Point[] };
function orbit(initial: Point, I: number, warmup = 0): Orbit {
  const history = [initial, ...trajectory(initial, I, warmup)];
  return { state: history[history.length - 1], history };
}
function advance(orbitState: Orbit, I: number, steps: number) {
  for (let i = 0; i < steps; i++) {
    orbitState.state = rk4Step(orbitState.state, I);
    orbitState.history.push(orbitState.state);
  }
  if (orbitState.history.length > 820) {
    orbitState.history.splice(0, orbitState.history.length - 820);
  }
}
function clock() {
  let previous = 0;
  let fraction = 0;
  return (time: number) => {
    if (!previous) {
      previous = time;
      return 0;
    }
    const dt = Math.min(0.08, Math.max(0, (time - previous) / 1000));
    previous = time;
    fraction += dt * 180;
    const steps = Math.floor(fraction);
    fraction -= steps;
    return steps;
  };
}
const planeX = axis(-2.4, 2.4, [-2, -1, 0, 1, 2]);
const planeY = axis(-0.9, 2.1, [-0.5, 0, 0.5, 1, 1.5, 2]);
function plane(
  frame: Frame,
  box: Box,
  I: number,
  background: boolean | 'arrows',
  orbits: Orbit[],
  colors: string[],
) {
  const { c: ctx, p: palette } = frame;
  const plot = chart(frame, box, '相平面 · 电压 v / 恢复量 w', planeX, planeY);
  if (background) {
    const sx = (plot.right - plot.left) / 4.8;
    const sy = (plot.bottom - plot.top) / 3;
    plot.within(() => {
      ctx.beginPath();
      for (let v = -2.25; v < 2.4; v += 0.32) {
        for (let w = -0.8; w < 2.1; w += 0.25) {
          const [dv, dw] = field(v, w, I);
          const [x, y] = plot.scale(v, w);
          const norm = Math.hypot(dv * sx, dw * sy) || 1;
          const dx = (dv * sx) / norm;
          const dy = (-dw * sy) / norm;
          ctx.moveTo(x - 3 * dx, y - 3 * dy);
          ctx.lineTo(x + 3 * dx, y + 3 * dy);
          ctx.lineTo(x + dx - 1.3 * dy, y + dy + 1.3 * dx);
        }
      }
      ctx.strokeStyle = palette.strong;
      ctx.lineWidth = 0.85;
      ctx.stroke();
    });
    if (background !== 'arrows') {
      const vs = series(151, (i) => -2.4 + (4.8 * i) / 150);
      plot.curve(
        vs,
        vs.map((v) => cubic(v, I)),
        palette.teal,
        1.6,
      );
      plot.curve(vs, vs.map(recovery), palette.gold, 1.6);
    }
  }
  plot.within(() => {
    orbits.forEach((orbitState, i) => {
      line(
        ctx,
        orbitState.history.map(([v, w]) => plot.scale(v, w)),
        colors[i],
        1.8,
      );
      circle(ctx, ...plot.scale(...orbitState.state), 4, colors[i]);
    });
    const star = plot.scale(...equilibrium(I));
    circle(ctx, ...star, 4, palette.bg);
    circle(ctx, ...star, 4, palette.ink, false, 1.6);
  });
  return plot;
}
export function PhasePlane() {
  const [show, setShow] = useState(true);
  const [launch, setLaunch] = useState({ current: 0.1, origin: [0.4, -0.3] as Point, warmup: 260 });
  const { current: I, origin } = launch;
  const flow = useMemo(
    () => ({
      orbit: orbit(launch.origin, launch.current, launch.warmup),
      tick: clock(),
    }),
    [launch],
  );
  const geometry = useRef<ReturnType<typeof chart> | null>(null);
  const fixedPoint = equilibrium(I);
  const eigen = eigenvalues(fixedPoint[0]);
  function reset(current: number, start: Point, pre = 0) {
    setLaunch({ current, origin: start, warmup: pre });
  }
  const drag: Drag = (kind, x, y) => {
    const plot = geometry.current;
    if (
      kind === 'up' ||
      !plot ||
      x < plot.left ||
      x > plot.right ||
      y < plot.top ||
      y > plot.bottom
    ) {
      return;
    }
    reset(I, plot.unscale(x, y));
  };
  function draw(frame: Frame) {
    const { w: width, h: height, p: palette, c: ctx } = frame;
    const [phaseBox, traceBox] = panels(width, height, 0.6);
    advance(flow.orbit, I, flow.tick(frame.time));
    geometry.current = plane(frame, phaseBox, I, show, [flow.orbit], [palette.violet]);
    const plot = chart(
      frame,
      traceBox,
      '同步电压 · 最近 48 个时间单位',
      axis(-48, 0, [-48, -24, 0]),
      axis(-2.2, 2.2, [-2, 0, 2]),
    );
    const history = flow.orbit.history.slice(-801);
    plot.trace(
      history.map((v) => v[0]),
      0.06,
      palette.violet,
      1.9,
      -0.06 * (history.length - 1),
    );
    circle(ctx, ...plot.scale(0, flow.orbit.state[0]), 3.4, palette.violet);
    note(
      frame,
      `v = ${flow.orbit.state[0].toFixed(2)}`,
      plot.right - 3,
      plot.top + 10,
      palette.violet,
      'right',
    );
  }
  return (
    <>
      <Stage
        title="从一个初始状态放开轨迹"
        canvas={
          <Canvas
            label="可点击或拖动的相平面、零倾线和同步电压记录"
            continuous
            draw={draw}
            drag={drag}
          />
        }
        telemetry={
          <>
            <Stat
              label="平衡点 (v*, w*)"
              value={`(${fixedPoint.map((v) => v.toFixed(3)).join(', ')})`}
            />
            <Stat
              label="最大特征值实部"
              value={Math.max(...eigen.real).toFixed(3)}
              color={cssColor.gold}
            />
            <Stat
              label="局部状态"
              value={eigen.trace < 0 ? '稳定' : '失稳'}
              color={cssColor.violet}
            />
          </>
        }
        caption={
          '当前起点 (' +
          origin.map((v) => v.toFixed(2)).join(', ') +
          ')。淡箭头给出变化方向，青线和金线分别表示电压与恢复变量的变化率为零。空心圆是平衡点。点击或拖动图内起点，紫点与电压曲线同步更新，时间为模型单位。'
        }
        controls={
          <>
            <Range
              label="输入电流 I"
              min={0}
              max={0.9}
              step={0.01}
              digits={2}
              value={I}
              onChange={(v) => reset(v, origin, 100)}
            />
            <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>
              零倾线与向量场 {show ? '开' : '关'}
            </button>
            <button type="button" onClick={() => reset(I, [0.45, fixedPoint[1]])}>
              触发兴奋脉冲
            </button>
          </>
        }
        steps={[
          [
            '① 低电流，看放电后恢复',
            () => {
              setShow(true);
              reset(0.1, [0.5, -0.35]);
            },
          ],
          ['② 换一个起点，再拖动紫点', () => reset(0.1, [-0.1, -0.38])],
          [
            '③ 高电流，观察持续放电',
            () => {
              setShow(true);
              reset(0.55, [fixedPoint[0] + 0.12, 0.1], 540);
            },
          ],
        ]}
      />
      <Formula
        tex={String.raw`\dot v=\htmlClass{teal}{v-v^3/3-w+I},\qquad \tau\dot w=\htmlClass{gold}{v+a-bw}`}
        symbols={[
          ['teal', '电压零倾线'],
          ['gold', '恢复零倾线'],
          ['violet', '状态轨迹与电压'],
        ]}
        note="这里 a = 0.7，b = 0.8，τ = 12.5。令两个变化率同时等于零便得到平衡点；特征值的实部决定小扰动在局部衰减还是增长。轨迹用四阶 Runge–Kutta 法积分。"
      />
    </>
  );
}
export function LimitCycle() {
  const [mode, setMode] = useState(0);
  const [launch, setLaunch] = useState({ current: 0.55, warmup: 460 });
  const I = launch.current;
  const [r, setR] = useState(1);
  const telemetry = useRef<HTMLOutputElement>(null);
  const flow = useMemo(() => {
    const [v, w] = equilibrium(launch.current);
    return {
      inside: orbit([v + 0.08, w], launch.current, launch.warmup),
      outside: orbit([1.9, -0.5], launch.current, launch.warmup),
      tick: clock(),
    };
  }, [launch]);
  const amplitudes = useMemo(
    () =>
      series(61, (i) => {
        const cur = i * 0.015;
        const [v, w] = equilibrium(cur);
        return orbitAmplitude([v + 0.08, w], cur);
      }),
    [],
  );
  const currentAmplitude = useMemo(() => {
    const [v, w] = equilibrium(I);
    return orbitAmplitude([v + 0.08, w], I);
  }, [I]);
  const memory = useRef({
    x: -1,
    previous: 0,
    history: [] as Point[],
    t: 0,
    pulseEnd: 0,
    sign: 1,
    displayAt: 0,
  });
  function pulse(sign: number) {
    const memoryState = memory.current;
    memoryState.sign = sign;
    memoryState.pulseEnd = performance.now() + 600;
  }
  function setFlow(value: number, history = 0) {
    setLaunch({ current: value, warmup: history });
  }
  function launchMemory() {
    memory.current = {
      x: -Math.sqrt(r),
      previous: 0,
      history: [],
      t: 0,
      pulseEnd: 0,
      sign: 1,
      displayAt: 0,
    };
    setMode(1);
    pulse(1);
  }
  function drawLimitCycle(frame: Frame) {
    const { w: width, h: height, c: ctx, p: palette } = frame;
    const [stateBox, summaryBox] = panels(width, height, 0.57);
    const steps = flow.tick(frame.time);
    advance(flow.inside, I, steps);
    advance(flow.outside, I, steps);
    plane(frame, stateBox, I, 'arrows', [flow.inside, flow.outside], [palette.teal, palette.gold]);
    const plot = chart(
      frame,
      summaryBox,
      '长期峰峰值 · 输入电流 I',
      axis(0, 0.9, [0, 0.3, 0.6, 0.9]),
      axis(0, 4.4, [0, 2, 4]),
    );
    plot.trace(amplitudes, 0.015, palette.violet, 2);
    plot.ruleX(hopfCurrent, palette.muted);
    circle(ctx, ...plot.scale(I, currentAmplitude), 4, palette.violet);
    const pointOnPlot = plot.scale(hopfCurrent, 0);
    note(frame, 'I꜀ ≈ 0.3313', pointOnPlot[0], plot.top + 10, palette.soft, 'center');
  }
  function drawMemory(frame: Frame) {
    const { w: width, h: height, c: ctx, p: palette } = frame;
    const [stateBox, summaryBox] = panels(width, height, 0.57);
    const memoryState = memory.current;
    const previous = memoryState.previous || frame.time;
    const dt = Math.min(0.08, Math.max(0, (frame.time - previous) / 1000));
    memoryState.previous = frame.time;
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < steps; i++) {
      const t = frame.time - (1 - (i + 0.5) / steps) * dt * 1000;
      const input = t < memoryState.pulseEnd ? memoryState.sign * 5 : 0;
      memoryState.x = memoryStep(
        memoryState.x,
        r,
        input,
        dt / steps,
        0.0006 * Math.sin(53 * memoryState.t),
      );
      memoryState.t += dt / steps;
    }
    const input = frame.time < memoryState.pulseEnd ? memoryState.sign * 5 : 0;
    memoryState.history.push([memoryState.t, memoryState.x]);
    while (memoryState.history.length > 1 && memoryState.history[0][0] < memoryState.t - 8) {
      memoryState.history.shift();
    }
    const plot = chart(
      frame,
      stateBox,
      '势能 U(x) · 当前状态 x',
      axis(-2, 2, [-2, -1, 0, 1, 2]),
      axis(input ? -12 : -0.8, input ? 12 : 2.4, input ? [-8, 0, 8] : [-0.5, 0, 1, 2]),
    );
    const xs = series(201, (i) => -2 + i * 0.02);
    plot.curve(
      xs,
      xs.map((x) => potential(x, r, input)),
      palette.teal,
      2.3,
    );
    circle(ctx, ...plot.scale(memoryState.x, potential(memoryState.x, r, input)), 6, palette.gold);
    const trace = chart(
      frame,
      summaryBox,
      '记忆状态 · 最近 8 秒',
      axis(-8, 0, [-8, -4, 0]),
      axis(-2.2, 2.2, [-2, 0, 2]),
    );
    line(
      ctx,
      memoryState.history.map(([t, x]) => trace.scale(t - memoryState.t, x)),
      palette.gold,
      2,
    );
    circle(ctx, ...trace.scale(0, memoryState.x), 3.5, palette.gold);
    text(ctx, `h = ${input.toFixed(1)}`, plot.right - 5, plot.top + 10, palette.soft, 12, 'right');
    if (frame.time >= memoryState.displayAt && telemetry.current) {
      telemetry.current.textContent = `h = ${input.toFixed(1)}  ·  x = ${memoryState.x.toFixed(3)}`;
      memoryState.displayAt = frame.time + 80;
    }
  }
  return (
    <>
      <Stage
        title={mode ? '短脉冲过后，状态停在哪一侧？' : '从环内、环外同时出发'}
        canvas={
          <Canvas
            label="极限环双轨迹与分岔曲线，或势阱与记忆轨迹"
            draw={mode ? drawMemory : drawLimitCycle}
            continuous
          />
        }
        telemetry={
          mode ? (
            <>
              <Stat label="脉冲时长" value="0.60 s" color={cssColor.gold} />
              <output ref={telemetry} aria-label="输入和记忆状态" />
            </>
          ) : (
            <>
              <Stat label="Hopf 阈值 I꜀" value={hopfCurrent.toFixed(4)} />
              <Stat
                label="长期峰峰值"
                value={currentAmplitude.toFixed(3)}
                color={cssColor.violet}
              />
            </>
          )
        }
        caption={
          mode
            ? '点击正或负脉冲，观察金点跨过中央势垒。输入持续 0.60 秒后自动归零。右图记录相同状态的时间轨迹。'
            : '青线从平衡点附近出发，金线从远处出发。右图用相同近点初态逐个扫描电流，丢弃过渡段后测量峰峰值。临界附近收敛慢，曲线受有限积分时长影响。'
        }
        controls={
          <>
            <Modes
              label="动力学模式"
              names={['Hopf 极限环', '双稳态工作记忆']}
              value={mode}
              onChange={(nextMode) => {
                if (nextMode === 1) {
                  memory.current.previous = 0;
                }
                setMode(nextMode);
              }}
            />
            {mode ? (
              <Range
                label="自激励 r"
                min={0.4}
                max={1.5}
                step={0.05}
                digits={2}
                value={r}
                onChange={setR}
              />
            ) : (
              <Range
                label="输入电流 I"
                min={0}
                max={0.9}
                step={0.01}
                digits={2}
                value={I}
                onChange={(v) => setFlow(v, 150)}
              />
            )}
            {mode ? (
              <ButtonGroup label="施加 0.6 秒脉冲">
                <button type="button" onClick={() => pulse(1)}>
                  正脉冲 +
                </button>
                <button type="button" onClick={() => pulse(-1)}>
                  负脉冲 −
                </button>
              </ButtonGroup>
            ) : (
              <button type="button" onClick={() => setFlow(I)}>
                内外双轨齐发
              </button>
            )}
          </>
        }
        steps={[
          [
            '① 低电流，观察回到静息点',
            () => {
              setMode(0);
              setFlow(0.1);
            },
          ],
          [
            '② 越过阈值，追踪两条轨道',
            () => {
              setMode(0);
              setFlow(0.55, 230);
            },
          ],
          ['③ 撤去脉冲，查看记忆状态', launchMemory],
        ]}
      />
      <Formula
        tex={String.raw`\mathrm{tr}\,J(I_c)=0,\qquad \dot x=-\frac{\mathrm d\htmlClass{teal}{U}}{\mathrm dx}=\htmlClass{gold}{rx}-x^3+h(t)`}
        symbols={[
          ['teal', '势能曲线 U'],
          ['gold', '势阱中的状态'],
          ['violet', '轨道峰峰值'],
        ]}
        note="本模型在下方 Hopf 临界点的行列式为正，雅可比矩阵的迹变号。双稳态模型满足 r > 0，撤去输入后有两个稳定点 ±√r。只有足以跨过两个吸引域分界的脉冲才能翻转状态。"
      />
    </>
  );
}
