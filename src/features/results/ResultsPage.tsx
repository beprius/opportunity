import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BarChart3 } from 'lucide-react';
import { DataTable, EmptyState, ErrorMessage, PageHeader, PageLoader, type Column } from '@/components/ui';
import type { Activity } from '@/domain/types';
import { fmtDate } from '../format';
import { useActivities } from '../queries';

/** /results — list of activities to open their results (original ResultListComponent). */
export function ResultsPage() {
  const { t } = useTranslation();
  const q = useActivities('mine');
  const columns: Column<Activity>[] = [
    { key: 'name', header: t('name'), sortValue: (a) => a.name, cell: (a) => <Link className="inline-flex items-center gap-2 font-medium text-brand-700 hover:underline" to={`/result/${a.id}`}><BarChart3 className="size-4" aria-hidden />{a.name}</Link> },
    { key: 'responses', header: t('responses'), sortValue: (a) => a.responseCount, cell: (a) => a.responseCount, className: 'text-end' },
    { key: 'start', header: t('startdate'), sortValue: (a) => a.startDate, cell: (a) => fmtDate(a.startDate) },
    { key: 'end', header: t('enddate'), sortValue: (a) => a.endDate, cell: (a) => fmtDate(a.endDate) },
  ];
  return (
    <div>
      <PageHeader title={t('results')} />
      {q.isLoading ? <PageLoader /> : q.error ? <ErrorMessage error={q.error} /> : q.data!.length === 0
        ? <EmptyState title={t('app.activity.none')} />
        : <DataTable caption={t('results')} rows={q.data!} columns={columns} rowKey={(a) => a.id} searchText={(a) => `${a.name} ${a.school} ${a.country}`} initialSort={{ key: 'start', dir: 'desc' }} />}
    </div>
  );
}
