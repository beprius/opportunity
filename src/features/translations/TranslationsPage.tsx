import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { FlaskConical, RotateCcw, Save } from 'lucide-react';
import { Alert, Badge, Button, DataTable, ErrorMessage, PageHeader, PageLoader, Select, Tabs, useConfirm, useToast, type Column } from '@/components/ui';
import { translationRepository } from '@/data/translationRepository';
import { effectiveBundle, loadAllLanguages, pristineBundle, setOverrides } from '@/i18n';
import { LANGUAGES } from '@/i18n/languages';
import { fmtDateTime } from '../format';

/** Same rule as public.is_scientific_translation_key (SQL). */
export function isScientificKey(k: string): boolean {
  return /^(YOUNG_)?(CATCH|NATGEN)_[0-9]+(_games)?$/.test(k) || [
    'GES_JOY', 'GES_REJECTION', 'GES_SADNESS', 'GES_ANGER', 'GES_FEAR', 'GES_instructions', 'GES_instructions2', 'catch_intro', 'catch_intro2',
    'natgen_intro', 'natgen_intro2', 'strongly_disagree', 'disagree', 'cant_decide', 'agree', 'strongly_agree', 'ges_observations',
    'lang_satisfaction', 'satisfaction_1', 'satisfaction_2', 'satisfaction_3', 'satisfaction_4', 'satisfaction_5', 'identification_info',
    'gender', 'male', 'female', 'non_binary', 'birth_country', 'father_country', 'mother_country', 'mother_tongue',
  ].includes(k);
}

interface Row { key: string; reference: string; original: string | undefined; value: string; overridden: boolean; scientific: boolean }
type Filter = 'all' | 'missing' | 'overridden' | 'scientific';

export function TranslationsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<'edit' | 'history'>('edit');
  const [lang, setLang] = useState('ca');
  const [filter, setFilter] = useState<Filter>('all');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const ready = useQuery({ queryKey: ['all-langs'], queryFn: async () => { await loadAllLanguages(); return true; }, staleTime: Infinity });
  const overrides = useQuery({ queryKey: ['translation-overrides'], queryFn: () => translationRepository.overrides() });
  const history = useQuery({ queryKey: ['translation-history'], queryFn: () => translationRepository.history(), enabled: tab === 'history' });

  const save = useMutation({
    mutationFn: async ({ key, value, sci }: { key: string; value: string | null; sci: boolean }) => translationRepository.set(lang, key, value, sci),
    onSuccess: async () => {
      const list = await qc.fetchQuery({ queryKey: ['translation-overrides'], queryFn: () => translationRepository.overrides() });
      setOverrides(list);
      void qc.invalidateQueries({ queryKey: ['translation-history'] });
    },
  });

  const rows = useMemo<Row[]>(() => {
    if (!ready.data || !overrides.data) return [];
    const en = effectiveBundle('en');
    const orig = pristineBundle(lang);
    const eff = effectiveBundle(lang);
    const ov = new Set(overrides.data.filter((o) => o.lang === lang).map((o) => o.key));
    return Object.keys(en).sort().map((key) => ({
      key, reference: en[key] ?? '', original: orig[key], value: eff[key] ?? '', overridden: ov.has(key), scientific: isScientificKey(key),
    })).filter((r) => filter === 'all' || (filter === 'missing' && !r.value.trim()) || (filter === 'overridden' && r.overridden) || (filter === 'scientific' && r.scientific));
  }, [ready.data, overrides.data, lang, filter]);

  const doSave = async (r: Row, value: string | null) => {
    if (r.scientific) {
      const ok = await confirm({ title: t('app.translations.scientificTitle'), message: t('app.translations.scientificBody', { key: r.key }), confirmLabel: t('app.translations.confirmScientific'), tone: 'primary' });
      if (!ok) return;
    }
    try {
      await save.mutateAsync({ key: r.key, value, sci: r.scientific });
      setDrafts((d) => { const n = { ...d }; delete n[r.key]; return n; });
      toast(t('app.common.saved'));
    } catch { toast(t('app.errors.unknown'), 'error'); }
  };

  const columns: Column<Row>[] = [
    { key: 'key', header: t('app.translations.key'), sortValue: (r) => r.key, className: 'max-w-48', cell: (r) => (
      <div className="space-y-1">
        <code className="break-all text-xs">{r.key}</code>
        <div className="flex flex-wrap gap-1">
          {r.scientific && <Badge tone="warning" title={t('app.translations.scientificHelp')}><FlaskConical className="size-3" aria-hidden />{t('app.translations.scientific')}</Badge>}
          {r.overridden && <Badge tone="info">{t('app.translations.edited')}</Badge>}
          {!r.value.trim() && <Badge tone="danger">{t('app.translations.missing')}</Badge>}
        </div>
      </div>
    ) },
    { key: 'en', header: 'English', className: 'max-w-sm text-slate-600', cell: (r) => <p className="line-clamp-4 whitespace-pre-line text-xs">{r.reference}</p> },
    { key: 'value', header: LANGUAGES.find((l) => l.code === lang)?.nativeName ?? lang, className: 'min-w-72', cell: (r) => {
      const draft = drafts[r.key];
      const value = draft ?? r.value;
      return (
        <div className="space-y-1.5">
          <textarea dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} aria-label={`${r.key} (${lang})`} value={value} rows={Math.min(6, Math.max(2, Math.ceil(value.length / 60)))}
            onChange={(e) => setDrafts((d) => ({ ...d, [r.key]: e.target.value }))}
            className="block w-full rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30" />
          <div className="flex gap-1">
            {draft !== undefined && draft !== r.value && (
              <Button size="sm" icon={<Save className="size-3.5" aria-hidden />} loading={save.isPending} onClick={() => doSave(r, draft)}>{t('save')}</Button>
            )}
            {r.overridden && (
              <Button size="sm" variant="ghost" icon={<RotateCcw className="size-3.5" aria-hidden />} onClick={() => doSave(r, null)} title={r.original ?? ''}>{t('app.translations.restore')}</Button>
            )}
          </div>
        </div>
      );
    } },
  ];

  if (ready.isLoading || overrides.isLoading) return <PageLoader />;
  return (
    <div>
      <PageHeader title={t('app.nav.translations')} description={t('app.translations.intro')} />
      <Tabs label={t('app.nav.translations')} value={tab} onChange={setTab} tabs={[{ key: 'edit', label: t('app.translations.editTab') }, { key: 'history', label: t('app.translations.historyTab') }]}>
        {tab === 'edit' ? (
          <div className="space-y-4">
            <Alert tone="warning">{t('app.translations.scientificWarning')}</Alert>
            <ErrorMessage error={overrides.error} />
            <DataTable caption={t('app.nav.translations')} rows={rows} columns={columns} rowKey={(r) => r.key} pageSize={25}
              searchText={(r) => `${r.key} ${r.reference} ${r.value}`}
              toolbar={
                <>
                  <Select label={<span className="sr-only">{t('language')}</span>} value={lang} onChange={(e) => { setLang(e.target.value); setDrafts({}); }} className="h-9 py-1 text-sm" wrapClassName="space-y-0">
                    {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.nativeName}</option>)}
                  </Select>
                  <Select label={<span className="sr-only">{t('app.responses.filter')}</span>} value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="h-9 py-1 text-sm" wrapClassName="space-y-0">
                    <option value="all">{t('app.translations.filterAll')}</option>
                    <option value="missing">{t('app.translations.filterMissing')}</option>
                    <option value="overridden">{t('app.translations.filterEdited')}</option>
                    <option value="scientific">{t('app.translations.filterScientific')}</option>
                  </Select>
                </>
              } />
          </div>
        ) : history.isLoading ? <PageLoader /> : (
          <DataTable caption={t('app.translations.historyTab')} rows={history.data ?? []} rowKey={(h) => String(h.id)} initialSort={{ key: 'date', dir: 'desc' }}
            searchText={(h) => `${h.lang} ${h.key} ${h.newValue ?? ''} ${h.oldValue ?? ''}`}
            columns={[
              { key: 'date', header: t('app.audit.when'), sortValue: (h) => h.changedAt, cell: (h) => fmtDateTime(h.changedAt), className: 'whitespace-nowrap' },
              { key: 'lang', header: t('language'), sortValue: (h) => h.lang, cell: (h) => h.lang },
              { key: 'key', header: t('app.translations.key'), sortValue: (h) => h.key, cell: (h) => <code className="text-xs">{h.key}</code> },
              { key: 'sci', header: t('app.translations.scientific'), cell: (h) => (h.isScientific ? <Badge tone="warning">✓</Badge> : null) },
              { key: 'old', header: t('app.audit.before'), cell: (h) => <p className="line-clamp-3 text-xs text-slate-500">{h.oldValue ?? '—'}</p> },
              { key: 'new', header: t('app.audit.after'), cell: (h) => <p className="line-clamp-3 text-xs">{h.newValue ?? t('app.translations.restored')}</p> },
            ]} />
        )}
      </Tabs>
    </div>
  );
}
