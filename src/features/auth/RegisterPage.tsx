import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { Button, Checkbox, ErrorMessage, Input } from '@/components/ui';
import { authRepository } from '@/data/authRepository';
import { AuthCard } from './AuthCard';
import { PASSWORD_MIN, registerSchema, type RegisterForm } from './schemas';

export function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState<unknown>(null);
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });
  const msg = (m?: string) => (m ? t(m, { min: PASSWORD_MIN }) : undefined);

  return (
    <AuthCard title={t('signup')} footer={<>{t('already_member')} <Link className="font-medium text-brand-700 underline" to="/login">{t('login')}</Link></>}>
      <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
        setError(null);
        try {
          await authRepository.signUp(v);
          // Same message whether or not the address already existed (no account enumeration).
          navigate('/validate', { state: { email: v.email } });
        } catch (e) { setError(e); }
      })}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={t('name')} autoComplete="given-name" required {...register('name')} error={msg(errors.name?.message)} />
          <Input label={t('surname')} autoComplete="family-name" required {...register('surname')} error={msg(errors.surname?.message)} />
        </div>
        <Input label={t('organization')} autoComplete="organization" required {...register('organization')} error={msg(errors.organization?.message)} />
        <Input label={t('email')} type="email" autoComplete="email" required {...register('email')} error={msg(errors.email?.message)} />
        <Input label={t('password')} type="password" autoComplete="new-password" required {...register('password')}
          hint={t('app.validation.passwordMin', { min: PASSWORD_MIN })} error={msg(errors.password?.message)} />
        <Input label={t('repeat_password')} type="password" autoComplete="new-password" required {...register('confirmPassword')} error={msg(errors.confirmPassword?.message)} />
        <Controller control={control} name="terms" render={({ field }) => (
          <Checkbox checked={field.value === true} onChange={(e) => field.onChange(e.target.checked)} error={msg(errors.terms?.message)}
            label={<Trans i18nKey="app.auth.acceptTerms" components={{ link: <Link to="/terms" target="_blank" className="text-brand-700 underline" /> }} />} />
        )} />
        <ErrorMessage error={error} />
        <Button type="submit" className="w-full" loading={isSubmitting}>{t('signup')}</Button>
      </form>
    </AuthCard>
  );
}
