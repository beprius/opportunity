import { useTranslation } from 'react-i18next';
import { DataError } from '@/data/errors';
import { Alert } from './Alert';

const KNOWN = new Set(['invalid_link', 'invalid_payload', 'rate_limited', 'not_found', 'forbidden', 'scientific_key_requires_confirmation',
  'network', 'invalid_credentials', 'email_not_confirmed', 'email_taken', 'weak_password', 'account_disabled', 'last_supervisor',
  'science_config_locked', 'user_has_activities', 'unknown']);

export function useErrorText() {
  const { t } = useTranslation();
  return (e: unknown): string => {
    const code = e instanceof DataError ? e.code : 'unknown';
    return t(`app.errors.${KNOWN.has(code) ? code : 'unknown'}`);
  };
}

export function ErrorMessage({ error, className }: { error: unknown; className?: string }) {
  const text = useErrorText();
  const { t } = useTranslation();
  if (!error) return null;
  return <Alert tone="danger" title={t('app.errors.title')} className={className}>{text(error)}</Alert>;
}
