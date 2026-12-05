import { useId } from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { changeLanguage } from '@/i18n';
import { LANGUAGES } from '@/i18n/languages';
import { cn } from './ui/cn';

/** Interface language selector (all supported languages; missing texts fall back to English). */
export function LanguageSelector({ className, codes, onChange, persist = true }: {
  className?: string;
  codes?: readonly string[];
  onChange?: (lang: string) => void;
  persist?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const list = codes ? LANGUAGES.filter((l) => codes.includes(l.code)) : LANGUAGES;
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <label htmlFor={id} className="sr-only">{t('app.common.interfaceLanguage')}</label>
      <Globe className="size-4 text-slate-500" aria-hidden />
      <select id={id} value={i18n.language} onChange={async (e) => { await changeLanguage(e.target.value, persist); onChange?.(e.target.value); }}
        className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm shadow-sm">
        {list.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.nativeName}</option>)}
      </select>
    </div>
  );
}
