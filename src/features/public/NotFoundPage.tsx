import { useTranslation } from 'react-i18next';
import { PublicLayout } from '@/layouts/PublicLayout';
import { ButtonLink } from '@/components/ui';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <PublicLayout>
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-5xl font-bold text-brand-700">404</p>
        <h1 className="mt-4 text-xl font-semibold">{t('app.notFound.title')}</h1>
        <p className="mt-2 text-slate-600">{t('app.notFound.body')}</p>
        <ButtonLink to="/" className="mt-6">{t('home')}</ButtonLink>
      </div>
    </PublicLayout>
  );
}
