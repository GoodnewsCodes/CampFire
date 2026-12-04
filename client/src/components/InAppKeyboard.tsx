import React, { useEffect, useState } from 'react';
import { ArrowUp, ChevronDown, Delete, Keyboard, Send } from 'lucide-react';
import { playClick, playKeyTick } from '../sound';

interface InAppKeyboardProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  visible: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  submitLabel?: string;
  disabled?: boolean;
}

const QWERTY_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
] as const;

const NUMERIC_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

export const InAppKeyboard: React.FC<InAppKeyboardProps> = ({
  value,
  onChange,
  onSubmit,
  visible,
  collapsed = false,
  onToggleCollapse,
  submitLabel = 'Guess',
  disabled = false,
}) => {
  const [isNumeric, setIsNumeric] = useState(false);
  const [isShift, setIsShift] = useState(false);

  useEffect(() => {
    if (!visible || disabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const isEditableOther =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') &&
        !(target as HTMLInputElement).readOnly;
      if (isEditableOther) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        onChange(value.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (value.trim()) onSubmit();
      } else if (e.key === ' ') {
        e.preventDefault();
        onChange(value + ' ');
      } else if (/^[a-zA-Z0-9]$/.test(e.key)) {
        e.preventDefault();
        onChange(value + e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, disabled, value, onChange, onSubmit]);

  if (!visible) return null;

  const appendChar = (char: string) => {
    if (disabled) return;
    playKeyTick();
    const out = isShift && !isNumeric ? char.toUpperCase() : char;
    onChange(value + out);
  };

  const handleBackspace = () => {
    if (disabled || value.length === 0) return;
    playKeyTick();
    onChange(value.slice(0, -1));
  };

  const handleSpace = () => {
    if (disabled) return;
    playKeyTick();
    onChange(value + ' ');
  };

  const handleSubmit = () => {
    if (disabled || !value.trim()) return;
    playClick();
    onSubmit();
  };

  if (collapsed) {
    return (
      <div className="fixed bottom-3 right-3 z-40">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onToggleCollapse?.();
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-zinc-900/95 border-2 border-orange-400/50 text-orange-300 font-display font-bold text-xs shadow-xl active:scale-95 transition touch-manipulation select-none cursor-pointer"
        >
          <Keyboard className="w-4 h-4" />
          Show Keyboard
        </button>
      </div>
    );
  }

  const keyBaseClass =
    'flex items-center justify-center rounded-xl bg-zinc-800/95 border border-white/10 border-b-[3px] border-b-zinc-950 text-white font-normal shadow-sm active:bg-orange-400 active:text-zinc-950 active:translate-y-0.5 transition-all touch-manipulation select-none cursor-pointer';

  return (
    <div
      data-sound-keyboard="true"
      className="fixed bottom-0 inset-x-0 z-40 bg-zinc-950/95 backdrop-blur-xl border-t-2 border-white/15 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.65)] select-none"
      role="group"
      aria-label="In-app keyboard"
    >
      <div className="max-w-xl mx-auto space-y-1.5">
        {onToggleCollapse && (
          <div className="flex items-center justify-between px-1.5 pb-0.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500">
              {isNumeric ? '123 Numeric' : 'QWERTY'}
            </span>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onToggleCollapse();
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold text-zinc-400 hover:text-white active:scale-95 touch-manipulation cursor-pointer"
              aria-label="Hide keyboard"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              Hide
            </button>
          </div>
        )}

        {!isNumeric ? (
          <>
            {/* Row 1: Q - P */}
            <div className="grid grid-cols-10 gap-1">
              {QWERTY_ROWS[0].map((k) => (
                <button
                  key={k}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    appendChar(k);
                  }}
                  className={`${keyBaseClass} h-11 text-base`}
                >
                  {isShift ? k.toUpperCase() : k}
                </button>
              ))}
            </div>

            {/* Row 2: A - L */}
            <div className="grid grid-cols-9 gap-1 px-3">
              {QWERTY_ROWS[1].map((k) => (
                <button
                  key={k}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    appendChar(k);
                  }}
                  className={`${keyBaseClass} h-11 text-base`}
                >
                  {isShift ? k.toUpperCase() : k}
                </button>
              ))}
            </div>

            {/* Row 3: Shift + Z - M + Backspace */}
            <div className="flex gap-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setIsShift((s) => !s);
                }}
                aria-label="Toggle uppercase"
                className={`w-11 sm:w-12 h-11 rounded-xl border border-b-[3px] flex items-center justify-center transition-all touch-manipulation select-none cursor-pointer ${isShift
                  ? 'bg-orange-400 border-orange-300 border-b-orange-600 text-zinc-950'
                  : 'bg-zinc-900 border-white/10 border-b-zinc-950 text-zinc-300'
                  }`}
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>

              <div className="flex-1 grid grid-cols-7 gap-1">
                {QWERTY_ROWS[2].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      appendChar(k);
                    }}
                    className={`${keyBaseClass} h-11 text-base`}
                  >
                    {isShift ? k.toUpperCase() : k}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleBackspace();
                }}
                aria-label="Backspace"
                className="w-11 sm:w-12 h-11 rounded-xl bg-zinc-900 border border-white/10 border-b-[3px] border-b-zinc-950 text-zinc-200 flex items-center justify-center active:bg-rose-500/30 active:text-rose-200 transition-all touch-manipulation select-none cursor-pointer"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>

            {/* Row 4: 123 Toggle + Space + Submit */}
            <div className="flex gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setIsNumeric(true);
                }}
                className="w-16 sm:w-20 h-11 rounded-xl bg-zinc-900 border border-white/10 border-b-[3px] border-b-zinc-950 text-orange-300 font-display font-bold text-sm flex items-center justify-center active:scale-95 transition-all touch-manipulation select-none cursor-pointer"
              >
                123
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleSpace();
                }}
                className={`${keyBaseClass} flex-1 h-11 text-xs uppercase tracking-wider text-zinc-400`}
              >
                Space
              </button>

              <button
                type="button"
                disabled={disabled || !value.trim()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleSubmit();
                }}
                className="px-4 sm:px-5 h-11 rounded-xl bg-gradient-to-b from-orange-400 to-orange-500 border-b-[3px] border-orange-700 text-zinc-950 font-display font-bold text-sm flex items-center gap-1.5 disabled:opacity-40 active:translate-y-0.5 transition-all touch-manipulation select-none cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submitLabel}
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Numeric Rows 1 - 3 */}
            {NUMERIC_ROWS.map((row, idx) => (
              <div key={idx} className="grid grid-cols-3 gap-1.5">
                {row.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      appendChar(num);
                    }}
                    className={`${keyBaseClass} h-11 text-lg`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            ))}

            {/* Numeric Row 4: ABC + 0 + Space + Backspace + Submit */}
            <div className="flex gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setIsNumeric(false);
                }}
                className="w-16 sm:w-20 h-11 rounded-xl bg-zinc-900 border border-white/10 border-b-[3px] border-b-zinc-950 text-orange-300 font-display font-bold text-sm flex items-center justify-center active:scale-95 transition-all touch-manipulation select-none cursor-pointer"
              >
                ABC
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  appendChar('0');
                }}
                className={`${keyBaseClass} flex-1 h-11 text-lg`}
              >
                0
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleSpace();
                }}
                className={`${keyBaseClass} flex-1 h-11 text-xs uppercase tracking-wider text-zinc-400`}
              >
                Space
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleBackspace();
                }}
                aria-label="Backspace"
                className="w-12 h-11 rounded-xl bg-zinc-900 border border-white/10 border-b-[3px] border-b-zinc-950 text-zinc-200 flex items-center justify-center active:bg-rose-500/30 active:text-rose-200 transition-all touch-manipulation select-none cursor-pointer"
              >
                <Delete className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={disabled || !value.trim()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleSubmit();
                }}
                className="px-4 sm:px-5 h-11 rounded-xl bg-gradient-to-b from-orange-400 to-orange-500 border-b-[3px] border-orange-700 text-zinc-950 font-display font-bold text-sm flex items-center gap-1.5 disabled:opacity-40 active:translate-y-0.5 transition-all touch-manipulation select-none cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submitLabel}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
