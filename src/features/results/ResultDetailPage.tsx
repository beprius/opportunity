import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Chart } from 'chart.js';
import { FileDown, FlaskConical, Info } from 'lucide-react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorMessage, PageHeader, PageLoader, Select, useToast } from '@/components/ui';
import { SafeHtml } from '@/components/SafeHtml';
import { computeActivityResults, type GroupingStrategy } from '@/core/science';
import { GES_EMOTIONS } from '@/core/questionnaires/instruments';
import { i18n } from '@/i18n';
import { fmtDate } from '../format';
import { useActivity, useResponses } from '../queries';
import { PrePostChart, PrePostTable } from './charts';
import { generateResultsPdf, type ReportSection } from './pdfReport';

/** /result/:activityId — charts of the original ResultDetailsComponent, computed by the central science module. */
export function ResultDetailPage() {
  const { activityId = '' } = useParams();
  const { t } = useTranslation();
  const toast = useToast();
  const a = useActivity(activityId);
  const r = useResponses([activityId], !!a.data);
  const [grouping, setGrouping] = useState<GroupingStrategy>('participant');
  const [busy, setBusy] = useState(false);
  const refs = { gesE: useRef<Chart<'bar'>>(null), ges: useRef<Chart<'bar'>>(null), catch: useRef<Chart<'bar'>>(null), natgen: useRef<Chart<'bar'>>(null) };

  const results = useMemo(() => (r.data ? computeActivityResults(r.data, { grouping, postOnlyThreshold: 0.8 }) : null), [r.data, grouping]);

  if (a.isLoading || r.isLoading) return <PageLoader />;
  if (a.error || !a.data) return <ErrorMessage error={a.error} />;
  if (r.error) return <ErrorMessage error={r.error} />;
  const act = a.data;
  const res = results!;
  const L = {
    ges: [t('GES_D1'), t('GES_D2')],
    emotions: GES_EMOTIONS.map((e) => t(e.labelKey)),
    catch: [t('CATCH_D1'), t('CATCH_D2'), t('CATCH_D3'), t('CATCH_D4')],
    natgen: [t('NATGEN_D1'), t('NATGEN_D2'), t('NATGEN_D3')],
  };
  const nTitle = (n: number, postOnly: boolean) => `N = ${n}${postOnly ? ` (${t('app.results.postOnly')})` : ''}`;
  const empty = res.ges.n === 0 && res.catch.n === 0 && res.natgen.n === 0;

  const exportPdf = async () => {
    setBusy(true);
    try {
      // jsPDF standard fonts only cover Latin scripts: Arabic / Cyrillic interfaces get an English report text.
      const tt = ['ar', 'ru'].includes(i18n.language) ? i18n.getFixedT('en') : t;
      const img = (c: React.RefObject<Chart<'bar'> | null>) => (c.current ? [c.current.toBase64Image('image/png', 1)] : []);
      const sections: ReportSection[] = [];
      if (res.ges.n) sections.push({ title: tt('GES_TITLE'), subtitle: nTitle(res.ges.n, res.ges.postOnly), images: [...img(refs.gesE), ...img(refs.ges)],
        table: { labels: [...GES_EMOTIONS.map((e) => tt(e.labelKey)), tt('GES_D1'), tt('GES_D2')], pre: [...res.ges.Epre, res.ges.D1pre, res.ges.D2pre], post: [...res.ges.Epost, res.ges.D1post, res.ges.D2post] },
        description: tt('GES_description_html') });
      if (res.catch.n) sections.push({ title: tt('CATCH_TITLE'), subtitle: nTitle(res.catch.n, res.catch.postOnly), images: img(refs.catch),
        table: { labels: [1, 2, 3, 4].map((i) => tt(`CATCH_D${i}`)), pre: res.catch.pre, post: res.catch.post }, description: tt('CATCH_description_html') });
      if (res.natgen.n) sections.push({ title: tt('NATGEN_TITLE'), subtitle: nTitle(res.natgen.n, res.natgen.postOnly), images: img(refs.natgen),
        table: { labels: [1, 2, 3].map((i) => tt(`NATGEN_D${i}`)), pre: res.natgen.pre, post: res.natgen.post }, description: tt('NATGEN_description_html') });
      await generateResultsPdf({
        activity: act, sections, grouping,
        labels: { activity: tt('activity'), generated: tt('app.results.generated'), pending: tt('app.results.pendingValidation'),
          school: tt('school_name'), country: tt('country'), dates: `${tt('start_date')} – ${tt('end_date')}`, grouping: tt('app.results.grouping') },
      });
    } catch {
      toast(t('app.errors.unknown'), 'error');
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={act.name} description={`${act.school} · ${act.country}, ${act.region}, ${act.location} · ${fmtDate(act.startDate)}`}
        actions={<Button icon={<FileDown className="size-4" aria-hidden />} onClick={exportPdf} loading={busy} disabled={empty}>{t('export')} PDF</Button>} />
      <Alert tone="warning" title={<span className="flex items-center gap-2"><FlaskConical className="size-4" aria-hidden />{t('app.results.pendingTitle')}</span>}>
        {t('app.results.pendingValidation')}
      </Alert>
      <Card>
        <CardBody className="flex flex-wrap items-end gap-4">
          <Select label={t('app.results.grouping')} value={grouping} onChange={(e) => setGrouping(e.target.value as GroupingStrategy)} wrapClassName="max-w-sm"
            hint={t(`app.results.groupingHelp.${grouping}`)}>
            <option value="participant">{t('app.results.groupingOptions.participant')}</option>
            <option value="legacy-results">{t('app.results.groupingOptions.legacyResults')}</option>
          </Select>
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge tone="info">{t('app.results.participants', { count: res.participants })}</Badge>
            <Badge>{t('responses')}: {r.data?.length ?? 0}</Badge>
          </div>
        </CardBody>
      </Card>
      {empty && <EmptyState title={t('app.results.empty')} icon={<Info className="size-10" aria-hidden />}>{t('app.results.emptyHelp')}</EmptyState>}

      {res.ges.n > 0 && (
        <Card>
          <CardHeader title={t('GES_TITLE')} description={nTitle(res.ges.n, res.ges.postOnly)} />
          <CardBody className="grid gap-6 lg:grid-cols-2">
            <div>
              <PrePostChart ref={refs.gesE} labels={L.emotions} pre={res.ges.Epre} post={res.ges.Epost} max={7} title={nTitle(res.ges.n, res.ges.postOnly)} ariaLabel={`${t('GES_TITLE')}: ${L.emotions.join(', ')}`} />
              <PrePostTable labels={L.emotions} pre={res.ges.Epre} post={res.ges.Epost} caption={t('GES_TITLE')} />
            </div>
            <div>
              <PrePostChart ref={refs.ges} labels={L.ges} pre={[res.ges.D1pre, res.ges.D2pre]} post={[res.ges.D1post, res.ges.D2post]} max={7} title={nTitle(res.ges.n, res.ges.postOnly)} ariaLabel={t('GES_TITLE')} />
              <PrePostTable labels={L.ges} pre={[res.ges.D1pre, res.ges.D2pre]} post={[res.ges.D1post, res.ges.D2post]} caption={t('GES_TITLE')} />
            </div>
            <details className="lg:col-span-2"><summary className="cursor-pointer text-sm text-brand-700">{t('app.results.about')}</summary><SafeHtml html={t('GES_description_html')} className="mt-2 text-sm text-slate-700" /></details>
          </CardBody>
        </Card>
      )}
      {res.catch.n > 0 && (
        <Card>
          <CardHeader title={t('CATCH_TITLE')} description={nTitle(res.catch.n, res.catch.postOnly)} />
          <CardBody>
            <PrePostChart ref={refs.catch} labels={L.catch} pre={res.catch.pre} post={res.catch.post} max={5} title={nTitle(res.catch.n, res.catch.postOnly)} ariaLabel={t('CATCH_TITLE')} />
            <PrePostTable labels={L.catch} pre={res.catch.pre} post={res.catch.post} caption={t('CATCH_TITLE')} />
            <details className="mt-3"><summary className="cursor-pointer text-sm text-brand-700">{t('app.results.about')}</summary><SafeHtml html={t('CATCH_description_html')} className="mt-2 text-sm text-slate-700" /></details>
          </CardBody>
        </Card>
      )}
      {res.natgen.n > 0 && (
        <Card>
          <CardHeader title={t('NATGEN_TITLE')} description={nTitle(res.natgen.n, res.natgen.postOnly)} />
          <CardBody>
            <PrePostChart ref={refs.natgen} labels={L.natgen} pre={res.natgen.pre} post={res.natgen.post} max={5} title={nTitle(res.natgen.n, res.natgen.postOnly)} ariaLabel={t('NATGEN_TITLE')} />
            <PrePostTable labels={L.natgen} pre={res.natgen.pre} post={res.natgen.post} caption={t('NATGEN_TITLE')} />
            <details className="mt-3"><summary className="cursor-pointer text-sm text-brand-700">{t('app.results.about')}</summary><SafeHtml html={t('NATGEN_description_html')} className="mt-2 text-sm text-slate-700" /></details>
          </CardBody>
        </Card>
      )}
      <p className="text-sm"><Link to={`/activity/${act.id}`} className="text-brand-700 underline">← {act.name}</Link></p>
    </div>
  );
}
