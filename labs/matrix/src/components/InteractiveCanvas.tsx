import { useLayoutEffect, useRef } from 'react';
import { clamp } from '../math/easing';
import { eigen2 } from '../math/eigen2';
import { add, scale, sub, type Vec2 } from '../math/mat2';
import { type Camera } from '../math/mat3';
import { type Drag, moduleNames, type Scene } from '../modules/types';
import { Plot, retina, type View } from '../render/canvas2d';
import { type Roots, renderEigen } from '../render/stages/renderEigen';
import { renderPca3d } from '../render/stages/renderPca3d';
import { renderProjectionQr } from '../render/stages/renderProjectionQr';
import { renderSvd } from '../render/stages/renderSvd';
import { renderTransform } from '../render/stages/renderTransform';
export function InteractiveCanvas({
  s,
  drag,
  onGrab,
}: {
  s: Scene;
  drag: Drag;
  onGrab: () => void;
}) {
  const node = useRef<HTMLCanvasElement>(null);
  const live = useRef({ s, drag, onGrab });
  const request = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    live.current = { s, drag, onGrab };
    request.current();
  }, [s, drag, onGrab]);
  useLayoutEffect(() => {
    const canvas = node.current!;
    const view: View = { pan: [0, 0], zoom: 1 };
    const cam: Camera = { yaw: -0.65, pitch: 0.49, distance: 8.5 };
    let frame = 0;
    let plot: Plot | undefined;
    let hover = '';
    let active: { id: number; target: string; last: Vec2; when: number } | null = null;
    let velocity: Vec2 = [0, 0];
    let history: Roots[] = [];
    let lastMatrix = '';
    let previous = 0;
    const is3d = () => live.current.s.module === 'pca3d' && live.current.s.sub === '3d';
    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(paint);
      }
    };
    function paint(now: number) {
      frame = 0;
      const { s } = live.current;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      if (!w || !h) {
        return;
      }
      const dt = Math.min(48, Math.max(1, now - previous));
      previous = now;
      if (is3d() && !active && Math.hypot(...velocity) > 0.000015) {
        cam.yaw += velocity[0] * dt;
        cam.pitch = clamp(cam.pitch + velocity[1] * dt, -1.45, 1.45);
        velocity = scale(velocity, Math.exp(-dt / 135));
        schedule();
      }
      plot = new Plot(
        retina(canvas, w, h, dpr),
        w,
        h,
        dpr,
        s.theme,
        view,
        hover,
        s.module === 'pca3d' ? (is3d() ? 1.24 : 0.78) : 1,
      );
      if (s.module === 'transform') {
        renderTransform(plot, s);
      } else if (s.module === 'svd') {
        renderSvd(plot, s);
      } else if (s.module === 'projection') {
        renderProjectionQr(plot, s);
      } else if (s.module === 'pca3d') {
        renderPca3d(plot, s, cam);
      } else {
        const key = s.A.join();
        if (lastMatrix !== key) {
          history.push(eigen2(s.A).values);
          if (history.length > 60) {
            history.shift();
          }
          lastMatrix = key;
        }
        renderEigen(plot, s, history);
      }
    }
    const local = (e: PointerEvent | WheelEvent): Vec2 => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const hit = (p: Vec2) =>
      plot?.handles
        .map((h) => ({ key: h.key, dist: Math.hypot(...sub(h.screen, p)) }))
        .sort((a, b) => a.dist - b.dist)
        .find((h) => h.dist < 15)?.key ?? '';
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || active || !plot) {
        return;
      }
      const p = local(e);
      const target = hit(p);
      if (target) {
        live.current.onGrab();
      }
      active = { id: e.pointerId, last: p, when: e.timeStamp, target };
      velocity = [0, 0];
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      const p = local(e);
      if (!active) {
        const next = hit(p);
        canvas.style.cursor = next ? 'pointer' : 'grab';
        if (hover !== next) {
          hover = next;
          schedule();
        }
        return;
      }
      if (active.id !== e.pointerId || !plot) {
        return;
      }
      const delta = sub(p, active.last);
      if (active.target) {
        live.current.drag(active.target, plot.world(p), e.shiftKey);
      } else if (is3d()) {
        const dyaw = delta[0] * 0.008;
        const dpitch = delta[1] * 0.006;
        const dt = Math.max(8, e.timeStamp - active.when);
        cam.yaw += dyaw;
        cam.pitch = clamp(cam.pitch + dpitch, -1.45, 1.45);
        velocity = [dyaw / dt, dpitch / dt];
      } else {
        view.pan = add(view.pan, delta);
      }
      active.last = p;
      active.when = e.timeStamp;
      schedule();
    };
    const up = (e: PointerEvent) => {
      if (!active || active.id !== e.pointerId) {
        return;
      }
      if (e.timeStamp - active.when > 100) {
        velocity = [0, 0];
      }
      active = null;
      canvas.style.cursor = hit(local(e)) ? 'pointer' : 'grab';
      schedule();
    };
    const leave = () => {
      if (!active) {
        hover = '';
        schedule();
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!plot) {
        return;
      }
      const amount = Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -200, 200) * 0.0013);
      if (is3d()) {
        cam.distance = clamp(cam.distance / amount, 4, 24);
      } else {
        const p = local(e);
        const next = clamp(view.zoom * amount, 0.28, 5);
        view.pan = add(view.pan, scale(sub(p, plot.origin), 1 - next / view.zoom));
        view.zoom = next;
      }
      schedule();
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(canvas);
    let resolution = matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
    const resolutionChange = () => {
      resolution.removeEventListener('change', resolutionChange);
      resolution = matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)');
      resolution.addEventListener('change', resolutionChange);
      schedule();
    };
    resolution.addEventListener('change', resolutionChange);
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('wheel', wheel, { passive: false });
    request.current = schedule;
    schedule();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      request.current = () => {};
      resolution.removeEventListener('change', resolutionChange);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('lostpointercapture', up);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('wheel', wheel);
    };
  }, [s.module, s.sub]);
  return (
    <canvas ref={node} aria-label={moduleNames[s.module] + '交互画布'}>
      可使用侧栏的数值控件操作几何图形。
    </canvas>
  );
}
