import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button, ErrorMessage, Input, Modal, Select, Textarea } from '@/components/ui';
import { DIFFICULTY_OPTIONS, GES_EMOTIONS, LIKERT_OPTIONS } from '@/core/questionnaires/instruments';
import type { ResponseRecord, ResponseUpdate } from '@/domain/types';
import { LANGUAGES } from '@/i18n/languages';
import { useUpdateResponse } from '../queries';

/**
 * Edition of a response (original EditResponseModal). Improvements: values are shown on their TRUE scale (the
 * original showed GES with a +1 offset), the participant code can be changed (the original silently ignored it),
 * and every change is recorded in the audit log with old and new values.
 */
export function EditResponseModal({ response, onClose }: { response: ResponseRecord; onClose: () => void }) {
  const { t } = useTranslation();
  const update = useUpdateResponse();
  const [v, setV] = useState({
    code: response.code, birthDate: response.birthDate, lang: response.lang, gender: response.gender,
    birthCountry: response.birthCountry, fatherBirthCountry: response.fatherBirthCountry, motherBirthCountry: response.motherBirthCountry,
    motherTongue: response.motherTongue, difficulty: response.difficulty, gesObservations: response.gesObservations ?? '',
    ges: response.ges ? [...response.ges] : null, catch: response.catch ? [...response.catch] : null, natgen: response.natgen ? [...response.natgen] : null,
  });
  const [localError, setLocalError] = useState<string | null>(null);
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((s) => ({ ...s, [k]: val }));
  const setItem = (k: 'ges' | 'catch' | 'natgen', i: number, val: number) => setV((s) => {
    const arr = [...(s[k] ?? [])];
    arr[i] = val;
    return { ...s, [k]: arr };
  });

  const save = async () => {
    setLocalError(null);
    if ([...v.code.trim()].length !== 4) { setLocalError(t('min_length')); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.birthDate)) { setLocalError(t('app.validation.birthDate')); return; }
    const patch: ResponseUpdate = {};
    const cmp = <T,>(a: T, b: T) => JSON.stringify(a) !== JSON.stringify(b);
    if (v.code.trim().toLowerCase() !== response.code) patch.code = v.code.trim().toLowerCase();
    if (v.birthDate !== response.birthDate) patch.birth_date = v.birthDate;
    if (v.lang !== response.lang) patch.lang = v.lang;
    if (v.gender !== response.gender) patch.gender = v.gender;
    if (v.birthCountry !== response.birthCountry) patch.birth_country = v.birthCountry.trim();
    if (v.fatherBirthCountry !== response.fatherBirthCountry) patch.father_birth_country = v.fatherBirthCountry.trim();
    if (v.motherBirthCountry !== response.motherBirthCountry) patch.mother_birth_country = v.motherBirthCountry.trim();
    if (v.motherTongue !== response.motherTongue) patch.mother_tongue = v.motherTongue.trim();
    if (v.difficulty !== response.difficulty) patch.difficulty = v.difficulty;
    if (v.gesObservations !== (response.gesObservations ?? '')) patch.ges_observations = v.gesObservations;
    if (v.ges && cmp(v.ges, response.ges)) patch.ges = v.ges;
    if (v.catch && cmp(v.catch, response.catch)) patch.catch = v.catch;
    if (v.natgen && cmp(v.natgen, response.natgen)) patch.natgen = v.natgen;
    if (Object.keys(patch).length === 0) { onClose(); return; }
    await update.mutateAsync({ id: response.id, patch }).then(onClose).catch(() => undefined);
  };

  const genders = ['male', 'female', 'nonbinary', ...(response.gender === 'non_binary' ? ['non_binary'] : [])];
  const likert = LIKERT_OPTIONS.map((o) => ({ value: o.code, label: `${o.code} – ${t(o.labelKey)}` }));

  return (
    <Modal open onClose={onClose} size="lg" title={t('app.responses.editTitle')} footer={
      <>
        <Button variant="secondary" onClick={onClose}>{t('cancel')}</Button>
        <Button onClick={save} loading={update.isPending}>{t('save')}</Button>
      </>
    }>
      <div className="space-y-5">
        <Alert tone="warning">{t('app.responses.editWarning')}</Alert>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label={t('app.responses.code')} value={v.code} maxLength={4} onChange={(e) => set('code', e.target.value)} />
          <Input type="date" label={t('birth_date')} value={v.birthDate} min="1900-01-01" onChange={(e) => set('birthDate', e.target.value)} />
          <Select label={t('language')} value={v.lang} onChange={(e) => set('lang', e.target.value)}>
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.nativeName}</option>)}
          </Select>
          <Select label={t('gender')} value={v.gender} onChange={(e) => set('gender', e.target.value)}>
            {genders.map((g) => <option key={g} value={g}>{g === 'nonbinary' || g === 'non_binary' ? `${t('non_binary')} (${g})` : t(g)}</option>)}
          </Select>
          <Input label={t('birth_country')} value={v.birthCountry} onChange={(e) => set('birthCountry', e.target.value)} />
          <Input label={t('father_birth_country')} value={v.fatherBirthCountry} onChange={(e) => set('fatherBirthCountry', e.target.value)} />
          <Input label={t('mother_birth_country')} value={v.motherBirthCountry} onChange={(e) => set('motherBirthCountry', e.target.value)} />
          <Input label={t('mother_tongue')} value={v.motherTongue} onChange={(e) => set('motherTongue', e.target.value)} />
          <Select label={t('difficulty')} value={v.difficulty} onChange={(e) => set('difficulty', Number(e.target.value))}>
            {DIFFICULTY_OPTIONS.map((o) => <option key={o.code} value={o.code}>{o.code} – {t(o.labelKey)}</option>)}
          </Select>
        </div>
        {v.ges && (
          <fieldset className="space-y-3">
            <legend className="font-semibold">GES (1–7)</legend>
            <div className="grid gap-3 sm:grid-cols-5">
              {GES_EMOTIONS.map((e, i) => (
                <Select key={e.id} label={t(e.labelKey)} value={v.ges![i]} onChange={(ev) => setItem('ges', i, Number(ev.target.value))}>
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              ))}
            </div>
            <Textarea label={t('ges_observations')} value={v.gesObservations} onChange={(e) => set('gesObservations', e.target.value)} />
          </fieldset>
        )}
        {(['catch', 'natgen'] as const).map((k) => v[k] && (
          <fieldset key={k} className="space-y-3">
            <legend className="font-semibold">{k.toUpperCase()} (0–4)</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {v[k]!.map((val, i) => (
                <Select key={i} label={`${k.toUpperCase()}_${i + 1}`} value={val} onChange={(ev) => setItem(k, i, Number(ev.target.value))}>
                  {likert.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              ))}
            </div>
          </fieldset>
        ))}
        {localError && <Alert tone="danger">{localError}</Alert>}
        <ErrorMessage error={update.error} />
      </div>
    </Modal>
  );
}
