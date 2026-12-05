import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, X, XCircle, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

type Tone = 'success' | 'error' | 'info';
interface ToastItem { id: number; tone: Tone; message: ReactNode }
type ToastFn = (message: ReactNode, tone?: Tone) => void;

const Ctx = createContext<ToastFn | null>(null);
let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [items, setItems] = useState<ToastItem[]>([]);
  const dismiss = (id: number) => setItems((l) => l.filter((x) => x.id !== id));
  const toast = useCallback<ToastFn>((message, tone = 'success') => {
    const id = ++seq;
    setItems((l) => [...l, { id, tone, message }]);
    setTimeout(() => dismiss(id), tone === 'error' ? 9000 : 5000);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 no-print">
        {items.map((i) => {
          const Icon = i.tone === 'success' ? CheckCircle2 : i.tone === 'error' ? XCircle : Info;
          return (
            <div key={i.id} role={i.tone === 'error' ? 'alert' : 'status'} className={cn(
              'pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-lg border bg-white p-3 text-sm shadow-lg',
              i.tone === 'success' && 'border-emerald-300', i.tone === 'error' && 'border-red-300', i.tone === 'info' && 'border-brand-200',
            )}>
              <Icon aria-hidden className={cn('size-5 shrink-0', i.tone === 'success' && 'text-emerald-700', i.tone === 'error' && 'text-red-700', i.tone === 'info' && 'text-brand-700')} />
              <div className="flex-1">{i.message}</div>
              <button type="button" onClick={() => dismiss(i.id)} aria-label={t('app.common.close')} className="text-slate-500 hover:text-slate-800">
                <X className="size-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastFn {
  const c = useContext(Ctx);
  if (!c) throw new Error('useToast outside ToastProvider');
  return c;
}
