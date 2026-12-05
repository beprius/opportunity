import { useTranslation } from 'react-i18next';
import { ArrowRight, ClipboardList, QrCode, BarChart3 } from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { ButtonLink, Card } from '@/components/ui';
import { asset } from '@/components/Brand';
import { useAuth } from '@/auth/AuthProvider';

export function HomePage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const features = [
    { icon: <ClipboardList className="size-6" aria-hidden />, title: t('app.home.f1Title'), body: t('app.home.f1Body') },
    { icon: <QrCode className="size-6" aria-hidden />, title: t('app.home.f2Title'), body: t('app.home.f2Body') },
    { icon: <BarChart3 className="size-6" aria-hidden />, title: t('app.home.f3Title'), body: t('app.home.f3Body') },
  ];
  return (
    <PublicLayout>
      <section className="bg-gradient-to-b from-brand-50 to-slate-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
          <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{t('welcome_title')}</h1>
            <p className="whitespace-pre-line text-lg leading-relaxed text-slate-700">{t('research_introduction')}</p>
            <div className="flex flex-wrap gap-3">
              {session
                ? <ButtonLink to="/welcome" size="lg" icon={<ArrowRight className="size-5 rtl-flip" aria-hidden />}>{t('app.nav.dashboard')}</ButtonLink>
                : <>
                    <ButtonLink to="/login" size="lg">{t('login')}</ButtonLink>
                    <ButtonLink to="/register" size="lg" variant="secondary">{t('signup')}</ButtonLink>
                  </>}
            </div>
          </div>
          <div className="flex flex-col items-center gap-6">
            <img src={asset('brand/logo.jpeg')} alt="OPPORTUNITY" className="w-64 max-w-full rounded-2xl shadow-lg" />
            <img src={asset('brand/EuropeanPicture.png')} alt="Co-funded by the Erasmus+ Programme of the European Union" className="h-14 w-auto" />
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12 md:grid-cols-3">
        {features.map((f) => (
          <Card key={f.title} className="p-6">
            <div className="mb-3 inline-flex rounded-lg bg-brand-50 p-2.5 text-brand-700">{f.icon}</div>
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{f.body}</p>
          </Card>
        ))}
      </section>
    </PublicLayout>
  );
}
