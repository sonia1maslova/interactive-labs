import { useLayoutEffect, useRef, useState } from 'react';
import type { Experiment } from '../lab';
import { diagnostic } from '../render/diagnostic';
import { Plot } from '../render/plot';
import { stage } from '../render/stage';

interface Props {
  experiment: Experiment;
  dark: boolean;
  progress?: number;
  focus: boolean;
  small?: boolean;
  label: string;
}
export function FigureCanvas({
  experiment,
  dark,
  progress = 0,
  focus,
  small = false,
  label,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState([0, 0, 1]);
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      setSize((old) =>
        old[0] === width && old[1] === height && old[2] === dpr ? old : [width, height, dpr],
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  useLayoutEffect(() => {
    const el = ref.current!;
    const [w, h, ratio] = size;
    if (!w || !h) {
      return;
    }
    const ctx = el.getContext('2d')!;
    const width = Math.round(w * ratio);
    const height = Math.round(h * ratio);
    if (el.width !== width) {
      el.width = width;
    }
    if (el.height !== height) {
      el.height = height;
    }
    ctx.setTransform(width / w, 0, 0, height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const plot = new Plot(ctx, w, h, dark, getComputedStyle(el));
    if (small) {
      diagnostic(plot, experiment, focus);
    } else {
      stage(plot, experiment, progress, focus);
    }
  }, [experiment, dark, progress, focus, small, size]);
  return <canvas ref={ref} role="img" aria-label={label} />;
}
