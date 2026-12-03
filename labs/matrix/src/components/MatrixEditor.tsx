import { useRef, useState } from 'react';
import { fmt } from '../modules/types';
import { MathFormula } from './MathFormula';

const columnTex: Record<string, string> = {
  î: '\\hat{\\imath}',
  ĵ: '\\hat{\\jmath}',
  k̂: '\\hat{k}',
  'a₁': 'a_1',
  'a₂': 'a_2',
};

function Cell({
  v,
  label,
  css,
  onChange,
}: {
  v: number;
  label: string;
  css: string;
  onChange: (n: number) => void;
}) {
  const [editing, edit] = useState(false);
  const [draft, setDraft] = useState('');
  const cancelled = useRef(false);
  const drag = useRef<{ x: number; value: number; moved: boolean } | null>(null);
  const startEdit = () => {
    setDraft(String(v));
    cancelled.current = false;
    edit(true);
  };
  if (editing) {
    return (
      <input
        className={css}
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={draft}
        autoFocus
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          const n = Number(draft);
          if (!cancelled.current && draft.trim() && Number.isFinite(n)) {
            onChange(n);
          }
          edit(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur();
          }
          if (e.key === 'Escape') {
            cancelled.current = true;
            e.currentTarget.blur();
          }
        }}
      />
    );
  }
  return (
    <button
      className={css}
      title={label + ' · 左右拖动或点击输入'}
      aria-label={label}
      onPointerDown={(e) => {
        if (e.button !== 0) {
          return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, value: v, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) {
          return;
        }
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 3) {
          d.moved = true;
        }
        if (d.moved) {
          onChange(Number((d.value + dx * (e.shiftKey ? 0.002 : 0.015)).toFixed(4)));
        }
      }}
      onPointerCancel={() => (drag.current = null)}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (d && !d.moved) {
          startEdit();
        }
      }}
      onClick={(e) => {
        if (e.detail === 0) {
          startEdit();
        }
      }}
    >
      {fmt(v)}
    </button>
  );
}
export function MatrixEditor({
  value,
  columns = 2,
  symbol = 'A',
  labels,
  onChange,
}: {
  value: number[];
  columns?: number;
  symbol?: string;
  labels?: string[];
  onChange: (v: number[]) => void;
}) {
  return (
    <div className="matrix-editor">
      <span className="matrix-symbol">{symbol} =</span>
      <div className="matrix-wrap">
        <div className="col-heads" style={{ gridTemplateColumns: 'repeat(' + columns + ',1fr)' }}>
          {(labels ?? ['î', 'ĵ', 'k̂'].slice(0, columns)).map((h, i) => (
            <span key={i} className={'col-' + i}>
              <MathFormula tex={columnTex[h] ?? h} />
            </span>
          ))}
        </div>
        <div
          className="brackets"
          style={{ gridTemplateColumns: 'repeat(' + columns + ',minmax(0,1fr))' }}
        >
          {value.map((v, i) => (
            <Cell
              key={i}
              v={v}
              css={'col-' + (i % columns)}
              label={
                symbol +
                ' 第 ' +
                (Math.floor(i / columns) + 1) +
                ' 行第 ' +
                ((i % columns) + 1) +
                ' 列'
              }
              onChange={(x) => onChange(value.map((old, j) => (j === i ? x : old)))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
