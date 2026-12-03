import { useEffect, useRef, useState } from 'react';
export function usePlayback(initial: number, end: number, perSecond: number) {
  const [value, setValue] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const frame = useRef(0);
  const position = useRef(initial);
  function write(v: number) {
    position.current = v;
    setValue(v);
  }
  function stop() {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  }
  function jump(v: number) {
    stop();
    write(v);
  }
  function toggle() {
    if (playing) {
      stop();
      return;
    }
    if (position.current >= end) {
      write(0);
    }
    const start = performance.now();
    const from = position.current;
    setPlaying(true);
    function next(now: number) {
      // The first animation timestamp can precede a click handled in the same frame.
      const elapsed = Math.max(0, now - start);
      const v = Math.min(end, from + (elapsed * perSecond) / 1000);
      write(v);
      if (v < end) {
        frame.current = requestAnimationFrame(next);
      } else {
        setPlaying(false);
      }
    }
    frame.current = requestAnimationFrame(next);
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { value, playing, jump, toggle, stop };
}
