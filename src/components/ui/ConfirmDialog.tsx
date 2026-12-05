import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Modal } from './Modal';
import { Input } from './Field';

export interface ConfirmOptions {
  title: ReactNode;
  message: ReactNode;
  confirmLabel?: ReactNode;
  tone?: 'danger' | 'primary';
  /** When set, the user must type this text to confirm (destructive bulk operations). */
  typeToConfirm?: string;
}

type ConfirmFn = (o: ConfirmOptions) => Promise<boolean>;
const Ctx = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [typed, setTyped] = useState('');
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const confirm = useCallback<ConfirmFn>((o) => new Promise((resolve) => {
    resolver.current = resolve;
    setTyped('');
    setOpts(o);
  }), []);
  const close = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  };
  const blocked = !!opts?.typeToConfirm && typed.trim() !== opts.typeToConfirm;
  return (
    <Ctx.Provider value={confirm}>
      {children}
      <Modal open={!!opts} onClose={() => close(false)} title={opts?.title} size="sm" footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>{t('cancel')}</Button>
          <Button variant={opts?.tone === 'primary' ? 'primary' : 'danger'} disabled={blocked} onClick={() => close(true)} data-testid="confirm-ok">
            {opts?.confirmLabel ?? t('app.common.confirm')}
          </Button>
        </>
      }>
        <div className="space-y-4 text-sm text-slate-700">
          <div>{opts?.message}</div>
          {opts?.typeToConfirm && (
            <Input label={t('app.common.typeToConfirm', { text: opts.typeToConfirm })} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          )}
        </div>
      </Modal>
    </Ctx.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const c = useContext(Ctx);
  if (!c) throw new Error('useConfirm outside ConfirmProvider');
  return c;
}
