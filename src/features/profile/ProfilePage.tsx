import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, ErrorMessage, Input, PageHeader, PageLoader, useConfirm, useToast } from '@/components/ui';
import { useAuth } from '@/auth/AuthProvider';
import { MfaEnroll } from '@/auth/MfaEnroll';
import { authRepository } from '@/data/authRepository';
import { profileRepository } from '@/data/profileRepository';
import { newPasswordSchema, PASSWORD_MIN } from '../auth/schemas';
import { fmtDateTime } from '../format';

const profileSchema = z.object({
  name: z.string().trim().min(1, 'required_field').max(100),
  surname: z.string().trim().min(1, 'required_field').max(100),
  organization: z.string().trim().min(1, 'required_field').max(200),
});
type ProfileForm = z.infer<typeof profileSchema>;

function PersonalData() {
  const { t } = useTranslation();
  const { profile, refresh } = useAuth();
  const toast = useToast();
  const [error, setError] = useState<unknown>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting, isDirty } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema), values: { name: profile?.name ?? '', surname: profile?.surname ?? '', organization: profile?.organization ?? '' },
  });
  return (
    <Card>
      <CardHeader title={t('profile')} />
      <CardBody>
        <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
          setError(null);
          try { await profileRepository.updateOwn(profile!.id, v); await refresh(); toast(t('app.common.saved')); } catch (e) { setError(e); }
        })}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('name')} required autoComplete="given-name" {...register('name')} error={errors.name && t(errors.name.message!)} />
            <Input label={t('surname')} required autoComplete="family-name" {...register('surname')} error={errors.surname && t(errors.surname.message!)} />
          </div>
          <Input label={t('organization')} required autoComplete="organization" {...register('organization')} error={errors.organization && t(errors.organization.message!)} />
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>{t('app.profile.role')}:</span>
            <Badge tone={profile?.role === 'supervisor' ? 'warning' : 'neutral'}>{t(`app.roles.${profile?.role ?? 'user'}`)}</Badge>
          </div>
          <ErrorMessage error={error} />
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>{t('save')}</Button>
        </form>
      </CardBody>
    </Card>
  );
}

function EmailChange() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <CardHeader title={t('email')} description={profile?.email} />
      <CardBody>
        {done ? <Alert tone="success">{t('app.profile.emailChangeSent')}</Alert> : (
          <form className="space-y-4" onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true); setError(null);
            try { await authRepository.updateEmail(email); setDone(true); } catch (err) { setError(err); } finally { setBusy(false); }
          }}>
            <Input label={t('app.profile.newEmail')} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} hint={t('app.profile.emailChangeHelp')} />
            <ErrorMessage error={error} />
            <Button type="submit" variant="secondary" loading={busy}>{t('app.profile.changeEmail')}</Button>
          </form>
        )}
      </CardBody>
    </Card>
  );
}

const pwSchema = z.intersection(z.object({ current: z.string().min(1, 'required_field') }), newPasswordSchema);
type PwForm = z.infer<typeof pwSchema>;

function PasswordChange() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const toast = useToast();
  const [error, setError] = useState<unknown>(null);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<PwForm>({ resolver: zodResolver(pwSchema) });
  const msg = (m?: string) => (m ? t(m, { min: PASSWORD_MIN }) : undefined);
  return (
    <Card>
      <CardHeader title={t('app.profile.passwordTitle')} />
      <CardBody>
        <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
          setError(null);
          try {
            await authRepository.verifyPassword(profile!.email, v.current);
            await authRepository.updatePassword(v.password);
            reset();
            toast(t('app.auth.passwordChanged'));
          } catch (e) { setError(e); }
        })}>
          <Input label={t('current_password')} type="password" autoComplete="current-password" required {...register('current')} error={msg(errors.current?.message)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t('new_password')} type="password" autoComplete="new-password" required {...register('password')} error={msg(errors.password?.message)} hint={t('app.validation.passwordMin', { min: PASSWORD_MIN })} />
            <Input label={t('repeat_password')} type="password" autoComplete="new-password" required {...register('confirmPassword')} error={msg(errors.confirmPassword?.message)} />
          </div>
          <ErrorMessage error={error} />
          <Button type="submit" variant="secondary" loading={isSubmitting}>{t('save')}</Button>
        </form>
      </CardBody>
    </Card>
  );
}

function MfaSection() {
  const { t } = useTranslation();
  const { profile, refresh } = useAuth();
  const confirm = useConfirm();
  const toast = useToast();
  const status = useQuery({ queryKey: ['mfa-status'], queryFn: () => authRepository.mfaStatus() });
  const [enrolling, setEnrolling] = useState(false);
  const verified = status.data?.totp.filter((f) => f.status === 'verified') ?? [];
  return (
    <Card>
      <CardHeader title={<span className="flex items-center gap-2"><ShieldCheck className="size-5 text-brand-700" aria-hidden />{t('app.mfa.title')}</span>}
        description={profile?.role === 'supervisor' ? t('app.mfa.requiredForSupervisors') : t('app.mfa.optional')} />
      <CardBody className="space-y-4">
        {status.isLoading ? <PageLoader /> : (
          <>
            {verified.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm">
                <div><p className="font-medium">{f.friendly_name ?? 'TOTP'}</p><p className="text-slate-500">{fmtDateTime(f.created_at)}</p></div>
                <Button size="sm" variant="ghost" icon={<Trash2 className="size-4 text-red-700" aria-hidden />} onClick={async () => {
                  if (!(await confirm({ title: t('app.mfa.removeTitle'), message: t('app.mfa.removeBody'), confirmLabel: t('app.common.delete') }))) return;
                  try { await authRepository.mfaUnenroll(f.id); await refresh(); await status.refetch(); toast(t('app.common.saved')); } catch { toast(t('app.errors.unknown'), 'error'); }
                }}>{t('app.common.delete')}</Button>
              </div>
            ))}
            {verified.length === 0 && (enrolling
              ? <MfaEnroll onDone={() => { setEnrolling(false); void status.refetch(); void refresh(); toast(t('app.mfa.enabled')); }} />
              : <Button variant="secondary" onClick={() => setEnrolling(true)}>{t('app.mfa.enrollStart')}</Button>)}
          </>
        )}
      </CardBody>
    </Card>
  );
}

export function ProfilePage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t('profile')} />
      <PersonalData />
      <EmailChange />
      <PasswordChange />
      <MfaSection />
    </div>
  );
}
