import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Alert, PageLoader } from '@/components/ui';
import { authRepository, type EmailOtpType } from '@/data/authRepository';
import { useAuth } from '@/auth/AuthProvider';
import { AuthCard } from './AuthCard';

const TYPES: EmailOtpType[] = ['signup', 'recovery', 'email_change', 'email', 'invite'];

/** /auth/confirm?token_hash=…&type=… — target of the e-mail templates (supabase/templates). */
export function AuthConfirmPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [state, setState] = useState<'working' | 'ok' | 'error'>('working');
  const done = useRef(false);
  const type = params.get('type') as EmailOtpType | null;
  const tokenHash = params.get('token_hash');

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    if (!tokenHash || !type || !TYPES.includes(type)) { setState('error'); return; }
    authRepository.verifyEmailLink(tokenHash, type)
      .then(async () => {
        await refresh();
        if (type === 'recovery') navigate('/auth/reset-password', { replace: true });
        else setState('ok');
      })
      .catch(() => setState('error'));
  }, [tokenHash, type, navigate, refresh]);

  if (state === 'working') return <PageLoader />;
  return (
    <AuthCard title={state === 'ok' ? t('success') : t('app.auth.linkInvalidTitle')}>
      {state === 'ok'
        ? <Alert tone="success">{type === 'email_change' ? t('app.auth.emailChanged') : t('validated_successfully')}</Alert>
        : <Alert tone="danger">{t('app.auth.linkInvalidBody')}</Alert>}
      <Link to={state === 'ok' ? '/welcome' : '/login'} className="block text-center text-brand-700 underline">
        {state === 'ok' ? t('app.nav.dashboard') : t('login')}
      </Link>
    </AuthCard>
  );
}
