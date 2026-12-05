import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MailCheck } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { authRepository } from '@/data/authRepository';
import { AuthCard } from './AuthCard';

/** /validate — shown after registration (original: "success" + "validate_body"). */
export function CheckEmailPage() {
  const { t } = useTranslation();
  const email = (useLocation().state as { email?: string } | null)?.email;
  const [sent, setSent] = useState(false);
  return (
    <AuthCard title={t('success')}>
      <div className="flex justify-center"><MailCheck className="size-14 text-brand-700" aria-hidden /></div>
      <p className="whitespace-pre-line text-slate-700">{t('validate_body')}</p>
      <Alert tone="info">{t('app.auth.checkSpam')}</Alert>
      {email && (sent ? <Alert tone="success">{t('app.auth.confirmationResent')}</Alert> : (
        <Button variant="secondary" onClick={async () => { await authRepository.resendConfirmation(email).catch(() => undefined); setSent(true); }}>
          {t('app.auth.resendConfirmation')}
        </Button>
      ))}
      <Link to="/login" className="block text-center text-brand-700 underline">{t('login')}</Link>
    </AuthCard>
  );
}
