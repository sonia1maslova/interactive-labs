import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
// Fixed horizontal units, responsive vertical extent. Text and markers keep their aspect ratio.
export function ChartSvg({
  label,
  children,
}: {
  label: string;
  children: (height: number) => ReactNode;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [h, setHeight] = useState(100);
  useLayoutEffect(() => {
    const el = ref.current!;
    const resize = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setHeight((302 * height) / width);
      }
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <svg ref={ref} viewBox={'0 0 302 ' + h} role="img" aria-label={label}>
      {children(h)}
    </svg>
  );
}
