import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Alert, Button, ErrorMessage, Input } from '@/components/ui';
import { authRepository } from '@/data/authRepository';
import { DataError } from '@/data/errors';
import { useAuth } from '@/auth/AuthProvider';
import { AuthCard } from './AuthCard';
import { loginSchema, type LoginForm } from './schemas';

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { session, refresh } = useAuth();
  const [error, setError] = useState<unknown>(null);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });
  const from = (location.state as { from?: string } | null)?.from ?? '/welcome';

  if (session) return <Navigate to={from} replace />;

  return (
    <AuthCard title={t('log_in')} footer={<>{t('need_account')} <Link className="font-medium text-brand-700 underline" to="/register">{t('signup')}</Link></>}>
      <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
        setError(null); setUnconfirmed(null);
        try {
          await authRepository.signIn(v.email, v.password);
          await refresh();
          navigate(from, { replace: true });
        } catch (e) {
          if (e instanceof DataError && e.code === 'email_not_confirmed') setUnconfirmed(v.email);
          else setError(e);
        }
      })}>
        <Input label={t('email')} type="email" autoComplete="email" required {...register('email')} error={errors.email && t(errors.email.message!)} />
        <Input label={t('password')} type="password" autoComplete="current-password" required {...register('password')} error={errors.password && t(errors.password.message!)} />
        <div className="text-end text-sm"><Link to="/forgot-password" className="text-brand-700 underline">{t('app.auth.forgotPassword')}</Link></div>
        <ErrorMessage error={error} />
        {unconfirmed && (
          <Alert tone="warning" title={t('app.errors.email_not_confirmed')}>
            {resent ? t('app.auth.confirmationResent') : (
              <button type="button" className="underline" onClick={async () => { await authRepository.resendConfirmation(unconfirmed).catch(() => undefined); setResent(true); }}>
                {t('app.auth.resendConfirmation')}
              </button>
            )}
          </Alert>
        )}
        <Button type="submit" className="w-full" loading={isSubmitting}>{t('login')}</Button>
      </form>
    </AuthCard>
  );
}
