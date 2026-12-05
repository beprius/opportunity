import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Alert, Button, ErrorMessage, Input, PageLoader } from '@/components/ui';
import { authRepository } from '@/data/authRepository';
import { useAuth } from '@/auth/AuthProvider';
import { useToast } from '@/components/ui';
import { AuthCard } from './AuthCard';
import { newPasswordSchema, PASSWORD_MIN, type NewPasswordForm } from './schemas';

/** Reached from the recovery e-mail (after /auth/confirm established a recovery session). */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [error, setError] = useState<unknown>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<NewPasswordForm>({ resolver: zodResolver(newPasswordSchema) });
  if (loading) return <PageLoader />;
  if (!session) {
    return (
      <AuthCard title={t('app.auth.linkInvalidTitle')}>
        <Alert tone="danger">{t('app.auth.linkInvalidBody')}</Alert>
        <Link to="/forgot-password" className="block text-center text-brand-700 underline">{t('app.auth.forgotPassword')}</Link>
      </AuthCard>
    );
  }
  const msg = (m?: string) => (m ? t(m, { min: PASSWORD_MIN }) : undefined);
  return (
    <AuthCard title={t('app.auth.chooseNewPassword')}>
      <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
        setError(null);
        try {
          await authRepository.updatePassword(v.password);
          toast(t('app.auth.passwordChanged'));
          navigate('/welcome', { replace: true });
        } catch (e) { setError(e); }
      })}>
        <Input label={t('new_password')} type="password" autoComplete="new-password" required {...register('password')} error={msg(errors.password?.message)}
          hint={t('app.validation.passwordMin', { min: PASSWORD_MIN })} />
        <Input label={t('repeat_password')} type="password" autoComplete="new-password" required {...register('confirmPassword')} error={msg(errors.confirmPassword?.message)} />
        <ErrorMessage error={error} />
        <Button type="submit" className="w-full" loading={isSubmitting}>{t('save')}</Button>
      </form>
    </AuthCard>
  );
}
