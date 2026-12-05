import { useTranslation } from 'react-i18next';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Card, CardBody } from '@/components/ui';
import { SafeHtml } from '@/components/SafeHtml';

export function TermsPage() {
  const { t } = useTranslation();
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card>
          <CardBody className="space-y-4 p-6 sm:p-8">
            <h1 className="text-2xl font-bold">{t('terms_title')}</h1>
            <SafeHtml html={t('terms_and_conditions')} className="text-slate-800" />
          </CardBody>
        </Card>
      </div>
    </PublicLayout>
  );
}
