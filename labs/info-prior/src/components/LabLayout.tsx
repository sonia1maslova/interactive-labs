import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';
import type { Unit } from '../engine/quadrature';
import { Group, type Preset, PresetCard, Toggle } from './Controls';
import type { Module } from './Masthead';
import { MathFormula } from './MathFormula';

export const choices: Record<Module, Preset[]> = {
  entropy: ['kl_asymmetry', 'mutual_info'],
  jeffreys: ['flat_trap', 'arcsin_geometry', 'variance_scale'],
  conjugate: ['prior_vs_data', 'surprise_spike'],
};
export interface Session {
  module: Module;
  preset: Preset;
  choose: (p: Preset) => void;
  unit: Unit;
  setUnit: (u: Unit) => void;
  dark: boolean;
  playing: boolean;
  play: (v: boolean) => void;
  modal: boolean;
  close: () => void;
}
export const SessionContext = createContext<Session | null>(null);
export const useSession = () => useContext(SessionContext)!;
export function Playback() {
  const { playing, play } = useSession();
  return (
    <button
      className="play"
      aria-pressed={playing}
      aria-label={playing ? '暂停自动播放' : '自动播放'}
      onClick={() => play(!playing)}
    >
      {playing ? 'Ⅱ 暂停' : '▶ 播放'} <kbd>Space</kbd>
    </button>
  );
}
export type Explanation = [string, string, string];
export function LabLayout({
  controls,
  stage,
  diag,
  reset,
  resetLabel = '↺ 重置参数',
  explain,
}: {
  controls: ReactNode;
  stage: ReactNode;
  diag: ReactNode;
  reset: () => void;
  resetLabel?: string;
  explain: Explanation[];
}) {
  const s = useSession();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (s.modal) {
      dialog.current?.showModal();
    } else {
      dialog.current?.close();
    }
  }, [s.modal]);
  return (
    <main className="workbench">
      <aside className="rail" aria-label="实验控制">
        <Group title="实验预设">
          <div className="presets">
            {choices[s.module].map((p) => (
              <PresetCard key={p} id={p} active={s.preset === p} click={() => s.choose(p)} />
            ))}
          </div>
        </Group>
        {controls}
        <div className="rail-footer">
          <div className="unit-control">
            <span>信息单位</span>
            <Toggle
              label="信息单位"
              choices={[
                ['nats', 'nats'],
                ['bits', 'bits'],
              ]}
              value={s.unit}
              onChange={s.setUnit}
            />
          </div>
          <button className="reset" onClick={reset}>
            {resetLabel}
          </button>
        </div>
      </aside>
      {stage}
      <aside className="diagnostics" aria-label="实时诊断">
        <header className="diag-heading">
          <h2>实时诊断</h2>
          <small>{s.unit}</small>
        </header>
        {diag}
      </aside>
      <dialog
        ref={dialog}
        onCancel={s.close}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            s.close();
          }
        }}
        aria-labelledby="formula-title"
      >
        <article>
          <header>
            <h2 id="formula-title">公式原理</h2>
            <button onClick={s.close} aria-label="关闭公式原理">
              ×
            </button>
          </header>
          {explain.map(([title, tex, body]) => (
            <section key={title}>
              <h3>{title}</h3>
              <MathFormula tex={tex} />
              <p>{body}</p>
            </section>
          ))}
        </article>
      </dialog>
    </main>
  );
}
