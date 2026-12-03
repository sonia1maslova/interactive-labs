import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Preset } from './components/Controls';
import { choices, SessionContext } from './components/LabLayout';
import { Masthead, type Module, modules } from './components/Masthead';
import type { Unit } from './engine/quadrature';
import { Conjugate } from './modules/Conjugate';
import { KL, MI } from './modules/Entropy';
import { Jeffreys } from './modules/Jeffreys';
import './styles/tokens.css';
import './styles/layout.css';

const params = new URLSearchParams(location.search);
const requested = params.get('module');
const initial: Module =
  requested && Object.hasOwn(modules, requested) ? (requested as Module) : 'entropy';
const initialPreset = params.get('preset') as Preset;
const embed = params.get('embed') === '1';
function App() {
  const [module, setModule] = useState(initial);
  const [preset, setPreset] = useState(
    choices[initial].includes(initialPreset) ? initialPreset : choices[initial][0],
  );
  const [version, setVersion] = useState(0);
  const [dark, setDark] = useState(params.get('theme') === 'dark');
  const [present, setPresent] = useState(params.get('present') === '1');
  const [unit, setUnit] = useState<Unit>('nats');
  const [modal, setModal] = useState(false);
  const [playing, play] = useState(false);
  function choose(p: Preset) {
    setPreset(p);
    setVersion((v) => v + 1);
    play(false);
    setModal(false);
  }
  function change(m: Module) {
    if (m !== module) {
      setModule(m);
      choose(choices[m][0]);
    }
  }
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('module', module);
    url.searchParams.set('preset', preset);
    url.searchParams.set('theme', dark ? 'dark' : 'light');
    if (present) {
      url.searchParams.set('present', '1');
    } else {
      url.searchParams.delete('present');
    }
    try {
      history.replaceState(null, '', url);
    } catch {
      /* Some file URL origins restrict history replacement. */
    }
  }, [module, preset, dark, present]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      if (e.key === 'Escape') {
        if (modal) {
          setModal(false);
        } else {
          setPresent(false);
        }
        return;
      }
      const el = e.target as HTMLElement;
      if (modal || el.closest('input, select, textarea, [contenteditable="true"]')) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 't') {
        setDark((v) => !v);
      } else if (key === 'p') {
        setPresent((v) => !v);
      } else if (key === ' ') {
        e.preventDefault();
        if (!e.repeat) {
          play((v) => !v);
        }
      } else if (['1', '2', '3'].includes(key)) {
        change((Object.keys(modules) as Module[])[Number(key) - 1]);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [module, modal]);
  const session = {
    module,
    preset,
    choose,
    unit,
    setUnit,
    dark,
    playing,
    play,
    modal,
    close: () => setModal(false),
  };
  return (
    <div
      className={'app' + (embed ? ' embed' : '') + (present ? ' present' : '')}
      data-theme={dark ? 'dark' : 'light'}
    >
      <Masthead
        module={module}
        change={change}
        embed={embed}
        dark={dark}
        present={present}
        theme={() => setDark((v) => !v)}
        presentation={() => setPresent((v) => !v)}
        formula={() => {
          play(false);
          setModal(true);
        }}
      />
      <SessionContext.Provider value={session} key={version}>
        {module === 'entropy' ? (
          preset === 'mutual_info' ? (
            <MI />
          ) : (
            <KL />
          )
        ) : module === 'jeffreys' ? (
          <Jeffreys />
        ) : (
          <Conjugate />
        )}
      </SessionContext.Provider>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
