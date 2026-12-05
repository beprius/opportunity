import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Alert, Button, ErrorMessage, Input } from '@/components/ui';
import { authRepository } from '@/data/authRepository';
import { DataError } from '@/data/errors';
import { AuthCard } from './AuthCard';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  return (
    <AuthCard title={t('app.auth.forgotPassword')} footer={<Link className="text-brand-700 underline" to="/login">{t('login')}</Link>}>
      {sent ? <Alert tone="success">{t('app.auth.resetSent')}</Alert> : (
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setError(null);
          try {
            await authRepository.requestPasswordReset(email);
            setSent(true);
          } catch (err) {
            // Do not reveal whether the account exists; only surface rate limiting / network problems.
            if (err instanceof DataError && (err.code === 'network' || err.code === 'rate_limited')) setError(err);
            else setSent(true);
          } finally { setBusy(false); }
        }}>
          <p className="text-sm text-slate-700">{t('app.auth.forgotIntro')}</p>
          <Input label={t('email')} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <ErrorMessage error={error} />
          <Button type="submit" className="w-full" loading={busy}>{t('app.auth.sendResetLink')}</Button>
        </form>
      )}
    </AuthCard>
  );
}
