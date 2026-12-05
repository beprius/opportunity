import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Checkbox, ChoiceGroup, ErrorMessage, Input, Textarea } from '@/components/ui';
import { STUDY_OBJECTS } from '@/core/questionnaires/instruments';
import { hasSecondGesLink } from '@/core/questionnaires/variants';
import { step1Schema, step2Schema, type ActivityFormValues, type Step1, type Step2 } from './schema';

const STUDY_LABEL: Record<string, string> = { social_inclusion: 'social_inclusion', gender_inequality: 'gender_inequality', GES: 'GES' };

/** Step 1 of the original wizard: identification of the activity. */
export function Step1Fields({ defaults, onNext, onCancel, submitLabel }: {
  defaults: Partial<Step1>;
  onNext: (v: Step1) => void;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const { t } = useTranslation();
  const { register, handleSubmit, formState: { errors } } = useForm<Step1>({ resolver: zodResolver(step1Schema), defaultValues: defaults });
  const e = (m?: string) => (m ? t(m) : undefined);
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(onNext)}>
      <Input label={t('activity_title')} required {...register('name')} error={e(errors.name?.message)} />
      <Input label={t('school_name')} required {...register('school')} error={e(errors.school?.message)} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label={t('country')} required {...register('country')} error={e(errors.country?.message)} />
        <Input label={t('region')} required {...register('region')} error={e(errors.region?.message)} />
        <Input label={t('location')} required {...register('location')} error={e(errors.location?.message)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input type="date" label={t('start_date')} required min="2000-01-01" max="2100-12-31" {...register('startDate')} error={e(errors.startDate?.message)} />
        <Input type="date" label={t('end_date')} required min="2000-01-01" max="2100-12-31" {...register('endDate')} error={e(errors.endDate?.message)} />
      </div>
      <div className="flex justify-between gap-3 pt-2">
        {onCancel ? <Button variant="secondary" onClick={onCancel}>{t('cancel')}</Button> : <span />}
        <Button type="submit">{submitLabel ?? t('next')}</Button>
      </div>
    </form>
  );
}

/** Step 2 of the original wizard: study configuration. */
export function Step2Fields({ defaults, onSubmit, onBack, submitLabel, locked }: {
  defaults: Partial<Step2>;
  onSubmit: (v: Step2) => void;
  onBack?: () => void;
  submitLabel?: string;
  /** Scientific configuration frozen because the activity already has responses (server rule). */
  locked?: boolean;
}) {
  const { t } = useTranslation();
  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<Step2>({
    resolver: zodResolver(step2Schema),
    defaultValues: { socialInclusion: false, genderInequality: false, ges: false, characteristics: '', other: '', sessions: null, ...defaults },
  });
  const e = (m?: string) => (m ? t(m) : undefined);
  const context = watch('context');
  const objs = STUDY_OBJECTS.filter((o) => watch(o === 'social_inclusion' ? 'socialInclusion' : o === 'gender_inequality' ? 'genderInequality' : 'ges'));
  const secondLink = context ? hasSecondGesLink({ studyObjects: objs, context }) : false;
  return (
    <form noValidate className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
      {locked && <Alert tone="warning">{t('app.activity.scienceLocked')}</Alert>}
      <fieldset disabled={locked} className="space-y-6 disabled:opacity-70">
        <fieldset>
          <legend className="mb-2 text-base font-medium">{t('study_object')}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(['socialInclusion', 'genderInequality', 'ges'] as const).map((k, i) => (
              <Checkbox key={k} label={t(STUDY_LABEL[STUDY_OBJECTS[i]!]!)} {...register(k)} />
            ))}
          </div>
          {errors.ges?.message && <p className="mt-1.5 text-sm text-red-700">{t(errors.ges.message)}</p>}
        </fieldset>
        <Controller control={control} name="studyType" render={({ field }) => (
          <ChoiceGroup name="studyType" legend={t('study_type')} value={field.value} onChange={field.onChange} error={e(errors.studyType?.message)}
            options={[{ value: 'traditional', label: t('type_game') }, { value: 'sport', label: t('type_sport') }]} />
        )} />
        <Controller control={control} name="context" render={({ field }) => (
          <ChoiceGroup name="context" legend={t('study_context')} value={field.value} onChange={field.onChange} error={e(errors.context?.message)}
            options={[
              { value: 'session_or_game', label: t('context_session') }, { value: 'didactic', label: t('context_didactic') },
              { value: 'festival', label: t('context_festival') }, { value: 'championship', label: t('context_championship') },
            ]} />
        )} />
        {context === 'didactic' && (
          <Input type="number" label={t('didactic_sessions')} min={1} max={100} required className="max-w-40"
            {...register('sessions', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })} error={e(errors.sessions?.message)} />
        )}
        {secondLink && <Alert tone="info">{t('app.activity.secondLinkInfo')}</Alert>}
      </fieldset>
      <Controller control={control} name="disabled" render={({ field }) => (
        <ChoiceGroup name="disabled" legend={t('disabilities_question')} value={field.value} onChange={field.onChange} error={e(errors.disabled?.message)}
          layout="horizontal" options={[{ value: 'yes', label: t('yes') }, { value: 'no', label: t('no') }]} />
      )} />
      <Textarea label={t('study_group')} {...register('characteristics')} error={e(errors.characteristics?.message)} />
      <Input type="number" label={t('study_participants')} min={0} required className="max-w-40"
        {...register('plannedParticipants', { setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)) })} error={e(errors.plannedParticipants?.message)} />
      <Textarea label={t('study_observations')} {...register('other')} error={e(errors.other?.message)} />
      <div className="flex justify-between gap-3 pt-2">
        {onBack ? <Button variant="secondary" onClick={onBack}>{t('back')}</Button> : <span />}
        <Button type="submit">{submitLabel ?? t('next')}</Button>
      </div>
    </form>
  );
}

export type { ActivityFormValues };

/** Combined edit form used in the activity detail page. */
export function ActivityEditForm({ defaults, onSave, onCancel, saving, error, locked }: {
  defaults: ActivityFormValues;
  onSave: (v: ActivityFormValues) => void;
  onCancel: () => void;
  saving: boolean;
  error: unknown;
  locked: boolean;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState<1 | 2>(1);
  const [s1, setS1] = useState<Step1>(defaults);
  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-slate-600">{t(step === 1 ? 'step1' : 'step2')}</p>
      {step === 1
        ? <Step1Fields defaults={s1} onCancel={onCancel} onNext={(v) => { setS1(v); setStep(2); }} />
        : <Step2Fields defaults={defaults} locked={locked} onBack={() => setStep(1)} submitLabel={saving ? '…' : t('save')} onSubmit={(v) => onSave({ ...s1, ...v })} />}
      <ErrorMessage error={error} />
    </div>
  );
}
