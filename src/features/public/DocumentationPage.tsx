import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react';
import { Badge, Card, CardBody, CardHeader, PageHeader } from '@/components/ui';
import { SafeHtml } from '@/components/SafeHtml';
import { INSTRUMENTS, QUESTIONNAIRE_BUNDLE_VERSION, type InstrumentId } from '@/core/questionnaires/instruments';

/**
 * /documentation — the original page was empty (only the sidebar). It now documents the instruments with the
 * original descriptions (`*_description_html`) and summarises how to run a study. (FEATURE_PARITY: modified with justification.)
 */
export function DocumentationPage() {
  const { t } = useTranslation();
  const ids: InstrumentId[] = ['CATCH', 'NATGEN', 'GES'];
  const steps = ['step1', 'step2', 'step3', 'step4', 'step5'] as const;
  return (
    <div className="space-y-6">
      <PageHeader title={t('documentation')} description={t('app.docs.intro')} />
      <Card>
        <CardHeader title={t('app.docs.howTo')} />
        <CardBody>
          <ol className="list-decimal space-y-2 ps-5 text-slate-700">
            {steps.map((s) => <li key={s}>{t(`app.docs.${s}`)}</li>)}
          </ol>
        </CardBody>
      </Card>
      <div className="grid gap-6 lg:grid-cols-3">
        {ids.map((id) => (
          <Card key={id}>
            <CardHeader title={<span className="flex items-center gap-2"><BookOpen className="size-5 text-brand-700" aria-hidden />{t(INSTRUMENTS[id].titleKey, id)}</span>}
              actions={<Badge tone="info">v{INSTRUMENTS[id].version}</Badge>} />
            <CardBody><SafeHtml html={t(INSTRUMENTS[id].descriptionKey)} className="text-sm text-slate-700" /></CardBody>
          </Card>
        ))}
      </div>
      <p className="text-xs text-slate-500">{t('app.docs.bundleVersion', { version: QUESTIONNAIRE_BUNDLE_VERSION })}</p>
    </div>
  );
}
