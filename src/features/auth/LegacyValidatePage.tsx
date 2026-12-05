import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Alert } from '@/components/ui';
import { AuthCard } from './AuthCard';

/**
 * /validate/:userId — validation links of OPPORTUNITY 1.x contained the internal user id, which allowed anyone to
 * validate any account. They are no longer accepted: e-mail confirmation now uses single-use signed tokens.
 */
export function LegacyValidatePage() {
  const { t } = useTranslation();
  return (
    <AuthCard title={t('app.auth.legacyValidationTitle')}>
      <Alert tone="warning">{t('app.auth.legacyValidationBody')}</Alert>
      <Link to="/login" className="block text-center text-brand-700 underline">{t('login')}</Link>
    </AuthCard>
  );
}
