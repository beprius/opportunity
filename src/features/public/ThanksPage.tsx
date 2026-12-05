import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { asset } from '@/components/Brand';

/** /thanks — end of the questionnaire. Participants have no account, so no navigation to the private area. */
export function ThanksPage() {
  const { t } = useTranslation();
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-brand-50 to-slate-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-lg">
        <div className="mb-6 flex items-center justify-center gap-6">
          <img src={asset('brand/logo.jpeg')} alt="OPPORTUNITY" className="h-20 w-auto rounded-lg" />
          <img src={asset('brand/EuropeanPicture.png')} alt="Co-funded by the Erasmus+ Programme of the European Union" className="h-12 w-auto" />
        </div>
        <CheckCircle2 className="mx-auto mb-4 size-14 text-emerald-600" aria-hidden />
        <h1 className="text-2xl font-semibold text-slate-900">{t('questionnaire_thanks')}</h1>
        <p className="mt-3 text-slate-600">{t('you_are_done')}</p>
      </div>
    </main>
  );
}
