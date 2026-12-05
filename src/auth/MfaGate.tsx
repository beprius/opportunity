import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { Alert, Button, Card, CardBody, ErrorMessage, Input, PageLoader } from '@/components/ui';
import { authRepository } from '@/data/authRepository';
import { useAuth } from './AuthProvider';
import { MfaEnroll } from './MfaEnroll';

/** Second-factor challenge for supervisors (or enrolment if they have no factor yet). */
export function MfaGate() {
  const { t } = useTranslation();
  const { refresh } = useAuth();
  const status = useQuery({ queryKey: ['mfa-status'], queryFn: () => authRepository.mfaStatus() });
  const [code, setCode] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  if (status.isLoading) return <PageLoader />;
  const verified = status.data?.totp.filter((f) => f.status === 'verified') ?? [];
  return (
    <div className="mx-auto max-w-lg p-4 sm:p-6">
      <Card>
        <CardBody className="space-y-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-8 text-brand-700" aria-hidden />
            <h1 className="text-xl font-semibold">{t('app.mfa.title')}</h1>
          </div>
          <Alert tone="info">{t('app.mfa.requiredForSupervisors')}</Alert>
          {verified.length === 0 ? (
            <MfaEnroll onDone={() => { void status.refetch(); void refresh(); }} />
          ) : (
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true); setError(null);
              try {
                await authRepository.mfaVerify(verified[0]!.id, code);
                await refresh();
              } catch (err) { setError(err); } finally { setBusy(false); }
            }}>
              <Input label={t('app.mfa.code')} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} hint={t('app.mfa.codeHint')} />
              <ErrorMessage error={error} />
              <Button type="submit" loading={busy}>{t('app.mfa.verify')}</Button>
            </form>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
