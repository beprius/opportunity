import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden className={cn('animate-spin', className ?? 'size-5')} />;
}

export function PageLoader({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center gap-3 text-slate-600">
      <Spinner className="size-6" />
      <span>{label ?? t('app.common.loading')}</span>
    </div>
  );
}
