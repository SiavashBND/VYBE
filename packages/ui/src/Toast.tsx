'use client';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { cx } from './cx';

type Tone = 'default' | 'success';
interface ToastItem {
  id: number;
  text: string;
  tone: Tone;
  action?: { label: string; onClick: () => void };
}
type Show = (
  text: string,
  opts?: { tone?: Tone; action?: ToastItem['action']; ms?: number },
) => void;

const Ctx = createContext<Show>(() => undefined);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const show = useCallback<Show>((text, opts = {}) => {
    const id = Date.now() + Math.random();
    setItems((xs) => [...xs, { id, text, tone: opts.tone ?? 'default', action: opts.action }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), opts.ms ?? 3000);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cx(
              'pointer-events-auto flex max-w-md items-center gap-3 rounded-button px-4 py-3 text-sm shadow-soft',
              t.tone === 'success' ? 'bg-success text-bg font-bold' : 'bg-surface-raised text-text',
            )}
          >
            <span>{t.text}</span>
            {t.action && (
              <button className="min-h-touch font-bold underline" onClick={t.action.onClick}>
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
