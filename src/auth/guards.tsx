import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, PageLoader } from '@/components/ui';
import { adminRepository } from '@/data/adminRepository';
import { useAuth } from './AuthProvider';
import { MfaGate } from './MfaGate';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, session, profile, signOut } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();
  if (loading) return <PageLoader />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (profile && !profile.isActive) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <Alert tone="danger" title={t('app.auth.disabledTitle')}>{t('app.auth.disabledBody')}</Alert>
        <Button className="mt-4" variant="secondary" onClick={() => void signOut()}>{t('app.nav.logout')}</Button>
      </div>
    );
  }
  return <>{children}</>;
}

export function useSettings() {
  const { session } = useAuth();
  return useQuery({ queryKey: ['settings'], queryFn: () => adminRepository.settings(), enabled: !!session, staleTime: 60_000 });
}

/**
 * Supervisor-only area. Server-side, supervisor powers already require role + active + aal2 (when MFA is required);
 * this guard only provides the user experience (second-factor challenge or enrolment).
 */
export function RequireSupervisor({ children }: { children: ReactNode }) {
  const { profile, aal, loading } = useAuth();
  const settings = useSettings();
  const { t } = useTranslation();
  if (loading || settings.isLoading) return <PageLoader />;
  if (profile?.role !== 'supervisor') {
    return (
      <div className="mx-auto max-w-lg p-6">
        <Alert tone="warning" title={t('app.auth.forbiddenTitle')}>{t('app.auth.forbiddenBody')}</Alert>
      </div>
    );
  }
  const requireMfa = settings.data?.requireSupervisorMfa ?? true;
  if (requireMfa && aal !== 'aal2') return <MfaGate />;
  return <>{children}</>;
}
