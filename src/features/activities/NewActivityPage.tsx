import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { Button, Card, CardBody, ErrorMessage, PageHeader, cn, useToast } from '@/components/ui';
import { useCreateActivity } from '../queries';
import { fmtDate } from '../format';
import { Step1Fields, Step2Fields } from './ActivityForm';
import { toActivityInput, type Step1, type Step2 } from './schema';

/** /activity/new — 3-step wizard of the original (identification, study, confirmation). */
export function NewActivityPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const create = useCreateActivity();
  const [step, setStep] = useState(0);
  const today = new Date().toISOString().slice(0, 10);
  const [s1, setS1] = useState<Partial<Step1>>({ startDate: today, endDate: today });
  const [s2, setS2] = useState<Partial<Step2>>({});
  const steps = [t('step1'), t('step2'), t('step3')];
  const values = { ...s1, ...s2 } as Step1 & Step2;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t('newActivity')} />
      <ol className="mb-6 flex items-center gap-2" aria-label={t('app.common.progress')}>
        {steps.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={i === step ? 'step' : undefined}>
            <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
              i < step ? 'bg-emerald-600 text-white' : i === step ? 'bg-brand-700 text-white' : 'bg-slate-200 text-slate-600')}>
              {i < step ? <Check className="size-4" aria-hidden /> : i + 1}
            </span>
            <span className={cn('hidden text-sm sm:inline', i === step ? 'font-semibold text-slate-900' : 'text-slate-600')}>{label}</span>
            {i < steps.length - 1 && <span aria-hidden className="h-px flex-1 bg-slate-300" />}
          </li>
        ))}
      </ol>
      <Card>
        <CardBody className="p-5 sm:p-6">
          {step === 0 && <Step1Fields defaults={s1} onCancel={() => navigate(-1)} onNext={(v) => { setS1(v); setStep(1); }} />}
          {step === 1 && <Step2Fields defaults={s2} onBack={() => setStep(0)} onSubmit={(v) => { setS2(v); setStep(2); }} />}
          {step === 2 && (
            <div className="space-y-5">
              <p className="text-slate-700">{t('you_are_done')}</p>
              <dl className="grid gap-x-6 gap-y-2 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-500">{t('activity_title')}</dt><dd className="font-medium">{values.name}</dd></div>
                <div><dt className="text-slate-500">{t('school_name')}</dt><dd className="font-medium">{values.school}</dd></div>
                <div><dt className="text-slate-500">{t('country')}</dt><dd>{values.country} · {values.region} · {values.location}</dd></div>
                <div><dt className="text-slate-500">{t('start_date')} – {t('end_date')}</dt><dd>{fmtDate(values.startDate)} – {fmtDate(values.endDate)}</dd></div>
                <div><dt className="text-slate-500">{t('study_object')}</dt><dd>{toActivityInput(values).studyObjects.map((o) => t(o)).join(', ')}</dd></div>
                <div><dt className="text-slate-500">{t('sessions')}</dt><dd>{toActivityInput(values).sessions}</dd></div>
              </dl>
              <ErrorMessage error={create.error} />
              <div className="flex justify-between gap-3">
                <Button variant="secondary" onClick={() => setStep(1)}>{t('back')}</Button>
                <Button loading={create.isPending} onClick={async () => {
                  const a = await create.mutateAsync(toActivityInput(values)).catch(() => null);
                  if (a) { toast(t('app.activity.created')); navigate(`/activity/${a.id}`, { replace: true }); }
                }}>{t('submit')}</Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
