import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Brand, EuFunding } from '@/components/Brand';
import { LanguageSelector } from '@/components/LanguageSelector';
import { buttonClass } from '@/components/ui';
import { useAuth } from '@/auth/AuthProvider';

export function PublicLayout({ children, hideAuthLinks = false }: { children: ReactNode; hideAuthLinks?: boolean }) {
  const { t } = useTranslation();
  const { session } = useAuth();
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">{t('app.common.skipToContent')}</a>
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur no-print">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Brand />
          <div className="flex items-center gap-2">
            <LanguageSelector />
            {!hideAuthLinks && (session
              ? <Link to="/welcome" className={buttonClass('primary', 'sm')}>{t('app.nav.dashboard')}</Link>
              : <Link to="/login" className={buttonClass('primary', 'sm')}>{t('login')}</Link>)}
          </div>
        </div>
      </header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-sm text-slate-600">
          <EuFunding />
          <nav aria-label={t('app.nav.footer')} className="flex flex-wrap gap-4">
            <Link to="/terms" className="hover:text-slate-900 hover:underline">{t('terms')}</Link>
            <Link to="/documentation" className="hover:text-slate-900 hover:underline">{t('documentation')}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
