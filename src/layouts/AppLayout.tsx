import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BarChart3, BookOpen, ClipboardList, Home, Languages, LogOut, Menu, Shield, User, X } from 'lucide-react';
import { Brand, EuFunding } from '@/components/Brand';
import { LanguageSelector } from '@/components/LanguageSelector';
import { cn } from '@/components/ui';
import { useAuth } from '@/auth/AuthProvider';

function Item({ to, icon, children, onClick }: { to: string; icon: ReactNode; children: ReactNode; onClick?: () => void }) {
  return (
    <NavLink to={to} onClick={onClick} className={({ isActive }) => cn(
      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
    )}>
      <span aria-hidden className="shrink-0">{icon}</span>
      {children}
    </NavLink>
  );
}

export function AppLayout() {
  const { t } = useTranslation();
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const isSupervisor = profile?.role === 'supervisor';

  const nav = (
    <nav aria-label={t('app.nav.main')} className="flex flex-1 flex-col gap-1">
      <Item to="/welcome" icon={<Home className="size-5" />} onClick={close}>{t('home')}</Item>
      <Item to="/activities" icon={<ClipboardList className="size-5" />} onClick={close}>{t('activities')}</Item>
      <Item to="/results" icon={<BarChart3 className="size-5" />} onClick={close}>{t('results')}</Item>
      <Item to="/profile" icon={<User className="size-5" />} onClick={close}>{t('profile')}</Item>
      <Item to="/documentation" icon={<BookOpen className="size-5" />} onClick={close}>{t('documentation')}</Item>
      {isSupervisor && (
        <>
          <div className="mt-4 px-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{t('app.nav.administration')}</div>
          <Item to="/admin" icon={<Shield className="size-5" />} onClick={close}>{t('app.nav.admin')}</Item>
          <Item to="/translations" icon={<Languages className="size-5" />} onClick={close}>{t('app.nav.translations')}</Item>
        </>
      )}
      <div className="mt-auto pt-4">
        <button type="button" onClick={async () => { await signOut(); navigate('/login'); }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
          <LogOut className="size-5 rtl-flip" aria-hidden />{t('app.nav.logout')}
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">{t('app.common.skipToContent')}</a>
      <aside className="hidden w-64 shrink-0 flex-col gap-6 border-e border-slate-200 bg-white px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh no-print">
        <Brand to="/welcome" />
        {nav}
        <EuFunding />
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t('app.nav.main')}>
          <div className="absolute inset-0 bg-slate-900/50" onClick={close} />
          <div className="absolute inset-y-0 start-0 flex w-72 max-w-[85%] flex-col gap-6 bg-white px-4 py-5 shadow-xl">
            <div className="flex items-center justify-between">
              <Brand to="/welcome" />
              <button type="button" onClick={close} aria-label={t('app.common.close')} className="rounded-md p-1.5 hover:bg-slate-100"><X className="size-5" aria-hidden /></button>
            </div>
            {nav}
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur no-print">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpen(true)} className="rounded-md p-1.5 hover:bg-slate-100 lg:hidden" aria-label={t('app.nav.openMenu')}>
              <Menu className="size-6" aria-hidden />
            </button>
            <div className="lg:hidden"><Brand to="/welcome" compact /></div>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSelector />
            {profile && (
              <span className="hidden text-sm text-slate-700 sm:inline" title={profile.email}>
                {profile.name} {profile.surname}
                {isSupervisor && <span className="ms-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">{t('app.roles.supervisor')}</span>}
              </span>
            )}
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
