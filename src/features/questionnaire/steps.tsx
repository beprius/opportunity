import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup, Input, Select, Textarea, cn } from '@/components/ui';
import { asset } from '@/components/Brand';
import { DIFFICULTY_OPTIONS, GES_EMOTIONS, GES_SCALE, LIKERT_OPTIONS } from '@/core/questionnaires/instruments';
import type { ItemVariant } from '@/core/questionnaires/variants';
import { itemKey } from '@/core/questionnaires/variants';
import { LANGUAGES } from '@/i18n/languages';
import type { FlowState, Personal } from './flow';

export function LanguageStep({ value, options, onChange }: { value: string; options: string[]; onChange: (l: string) => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-4">
      <Select label={t('identification_form')} value={value} onChange={(e) => onChange(e.target.value)} className="h-12 text-base" data-testid="q-language">
        {LANGUAGES.filter((l) => options.includes(l.code)).map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>{l.nativeName}</option>
        ))}
      </Select>
    </div>
  );
}

export function IdentificationStep({ state, set, errors }: {
  state: FlowState;
  set: (patch: Partial<FlowState>) => void;
  errors: string[];
}) {
  const { t } = useTranslation();
  const years = useMemo(() => {
    const y = new Date().getUTCFullYear();
    return Array.from({ length: y - 1900 + 1 }, (_, i) => y - i);
  }, []);
  const setBirth = (k: 'day' | 'month' | 'year', v: string) => set({ birth: { ...state.birth, [k]: v ? Number(v) : null } });
  return (
    <div className="space-y-5">
      <p className="whitespace-pre-line text-slate-700">{t('identification_info')}</p>
      <Input label={t('identification_form')} placeholder={t('identification')} value={state.code} maxLength={4} required
        autoComplete="off" autoCapitalize="none" spellCheck={false} className="h-12 max-w-xs text-lg tracking-widest"
        onChange={(e) => set({ code: e.target.value })} error={errors.includes('min_length') ? t('min_length') : undefined} data-testid="q-code" />
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-800">{t('birth_date')}<span aria-hidden className="ms-0.5 text-red-700">*</span></legend>
        <div className="grid max-w-md grid-cols-3 gap-3">
          <Select label={t('day')} value={state.birth.day ?? ''} onChange={(e) => setBirth('day', e.target.value)} className="h-12" data-testid="q-day">
            <option value="">–</option>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
          <Select label={t('month')} value={state.birth.month ?? ''} onChange={(e) => setBirth('month', e.target.value)} className="h-12" data-testid="q-month">
            <option value="">–</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
          <Select label={t('year')} value={state.birth.year ?? ''} onChange={(e) => setBirth('year', e.target.value)} className="h-12" data-testid="q-year">
            <option value="">–</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </div>
        {errors.includes('birth_date') && <p className="mt-1.5 text-sm text-red-700">{t('required_field')}</p>}
      </fieldset>
    </div>
  );
}

export function PersonalStep({ value, onChange, errors }: { value: Personal; onChange: (p: Personal) => void; errors: (keyof Personal)[] }) {
  const { t } = useTranslation();
  const err = (k: keyof Personal) => (errors.includes(k) ? t('required_field') : undefined);
  const field = (k: Exclude<keyof Personal, 'gender'>, labelKey: string) => (
    <Input label={t(labelKey)} placeholder={t(labelKey)} value={value[k]} required maxLength={120} className="h-12"
      onChange={(e) => onChange({ ...value, [k]: e.target.value })} error={err(k)} data-testid={`q-${k}`} />
  );
  return (
    <div className="space-y-5">
      <ChoiceGroup name="gender" legend={t('gender')} value={value.gender || null} onChange={(g) => onChange({ ...value, gender: g })} error={err('gender')}
        options={[{ value: 'male', label: t('male') }, { value: 'female', label: t('female') }, { value: 'nonbinary', label: t('non_binary') }]} />
      {field('birthCountry', 'birth_country')}
      {field('fatherBirthCountry', 'father_country')}
      {field('motherBirthCountry', 'mother_country')}
      {field('motherTongue', 'mother_tongue')}
    </div>
  );
}

export function LikertStep({ instrument, variant, values, onChange, showErrors }: {
  instrument: 'CATCH' | 'NATGEN';
  variant: ItemVariant;
  values: (number | null)[];
  onChange: (index: number, v: number) => void;
  showErrors: boolean;
}) {
  const { t } = useTranslation();
  const intro = instrument === 'CATCH' ? ['catch_intro', 'catch_intro2'] : ['natgen_intro', 'natgen_intro2'];
  const options = LIKERT_OPTIONS.map((o) => ({ value: o.code, label: t(o.labelKey) }));
  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-lg bg-slate-50 p-4 text-slate-700">
        {intro.map((k) => <p key={k} className="whitespace-pre-line">{t(k)}</p>)}
      </div>
      <ol className="space-y-5">
        {values.map((v, i) => (
          <li key={i} id={`item-${instrument}-${i}`} tabIndex={-1} className={cn('rounded-xl border bg-white p-4 shadow-sm',
            showErrors && v == null ? 'border-red-400' : 'border-slate-200')}>
            <ChoiceGroup name={`${instrument}_${i}`} layout="horizontal" value={v} onChange={(x) => onChange(i, x)}
              legend={<><span className="me-2 text-sm font-normal text-slate-500">{i + 1}/{values.length}</span>{t(itemKey(instrument, i, variant))}</>}
              options={options} error={showErrors && v == null ? t('required_field') : undefined} />
          </li>
        ))}
      </ol>
    </div>
  );
}

export function GesStep({ values, observations, onChange, onObservations, showErrors }: {
  values: (number | null)[];
  observations: string;
  onChange: (index: number, v: number) => void;
  onObservations: (v: string) => void;
  showErrors: boolean;
}) {
  const { t } = useTranslation();
  const scale = GES_SCALE.map((n) => ({ value: n as number, label: String(n) }));
  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-lg bg-slate-50 p-4 text-slate-700">
        <p className="whitespace-pre-line">{t('GES_instructions')}</p>
        <p className="whitespace-pre-line">{t('GES_instructions2')}</p>
      </div>
      <ol className="space-y-5">
        {GES_EMOTIONS.map((e, i) => (
          <li key={e.id} id={`item-GES-${i}`} tabIndex={-1} className={cn('rounded-xl border bg-white p-4 shadow-sm',
            showErrors && values[i] == null ? 'border-red-400' : 'border-slate-200')}>
            <div className="mb-3 grid grid-cols-4 gap-2" aria-hidden>
              {e.images.map((img) => <img key={img} src={asset(`ges/${img}`)} alt="" loading="lazy" className="aspect-square w-full rounded-lg object-cover" />)}
            </div>
            <ChoiceGroup name={`GES_${e.id}`} layout="scale" legend={<span className="text-lg font-semibold">{t(e.labelKey)}</span>}
              value={values[i] ?? null} onChange={(x) => onChange(i, x)} options={scale}
              error={showErrors && values[i] == null ? t('required_field') : undefined} />
          </li>
        ))}
      </ol>
      <Textarea label={t('ges_observations')} value={observations} maxLength={2000} onChange={(ev) => onObservations(ev.target.value)} />
    </div>
  );
}

export function DifficultyStep({ value, onChange, showErrors }: { value: number | null; onChange: (v: number) => void; showErrors: boolean }) {
  const { t } = useTranslation();
  return (
    <ChoiceGroup name="difficulty" legend={t('lang_satisfaction')} value={value} onChange={onChange}
      options={DIFFICULTY_OPTIONS.map((o) => ({ value: o.code, label: t(o.labelKey) }))}
      error={showErrors && value == null ? t('required_field') : undefined} />
  );
}
