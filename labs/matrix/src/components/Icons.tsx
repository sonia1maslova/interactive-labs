export type IconName =
  | 'sun'
  | 'moon'
  | 'record'
  | 'play'
  | 'pause'
  | 'reset'
  | 'exit'
  | 'eye'
  | 'hidden'
  | 'hand'
  | 'volume'
  | 'rotate';
const paths: Record<IconName, React.ReactNode> = {
  sun: (
    <>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
    </>
  ),
  moon: <path d="M20 15A8.5 8.5 0 0 1 9 4a8.6 8.6 0 1 0 11 11Z" />,
  record: (
    <>
      <rect x="3" y="6" width="12" height="12" rx="1" />
      <path d="m15 10 6-3v10l-6-3" />
    </>
  ),
  play: <path d="m7 4 13 8-13 8Z" fill="currentColor" strokeWidth="0" />,
  pause: <path d="M7 5v14m10-14v14" strokeWidth="4" />,
  reset: (
    <>
      <path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6" />
    </>
  ),
  exit: <path d="M9 3H4v18h5m-1-9h13m-5-5 5 5-5 5" />,
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  hidden: <path d="m3 3 18 18M9 6c6-2 11 5 12 6l-3 3M6 7l-4 5s5 8 13 6" />,
  hand: (
    <path d="M7 13V6a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 5-3 7-7 7-2 0-4-1-5-3l-4-6c-1-2 1-3 3-2l2 2" />
  ),
  volume: <path d="m3 6 9-4 9 4v12l-9 4-9-4Zm0 0 9 5 9-5m-9 5v11" />,
  rotate: <path d="M4 11a8 8 0 1 1 2 7M4 4v7h7" />,
};
export function Icon({ name, size = 17 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
export function Mark() {
  return (
    <svg viewBox="0 0 36 34" width="32" height="32" fill="none" aria-hidden="true">
      <path d="M4 28V9h19v19Z" stroke="var(--ink-muted)" strokeDasharray="2 2" />
      <path
        d="m4 28 8-21h19l-8 21Z"
        fill="var(--math-area-pos)"
        stroke="var(--math-i-hat)"
        strokeWidth="2"
      />
      <path d="m4 28 19-0.1" stroke="var(--math-j-hat)" strokeWidth="2" />
    </svg>
  );
}
