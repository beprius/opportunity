import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Download, Trash2 } from 'lucide-react';
import { Badge, Button, DataTable, useConfirm, useToast, type Column } from '@/components/ui';
import type { Activity } from '@/domain/types';
import { activityStatus, fmtDate } from '../format';
import { useDeleteActivities } from '../queries';
import { ExportDialog } from './ExportDialog';

export function StatusBadge({ a }: { a: Activity }) {
  const { t } = useTranslation();
  const s = activityStatus(a);
  return <Badge tone={s === 'active' ? 'success' : s === 'upcoming' ? 'info' : 'neutral'}>{t(`app.activity.status.${s}`)}</Badge>;
}

/** Activity list with search, sort, pagination, multi-selection, export and bulk deletion. */
export function ActivitiesTable({ activities, showOwner = false, allowDelete = true }: { activities: Activity[]; showOwner?: boolean; allowDelete?: boolean }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const del = useDeleteActivities();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [exportOpen, setExportOpen] = useState(false);
  const chosen = activities.filter((a) => selected.has(a.id));

  const columns: Column<Activity>[] = [
    { key: 'name', header: t('name'), sortValue: (a) => a.name, cell: (a) => (
      <div>
        <Link to={`/activity/${a.id}`} className="font-medium text-brand-700 hover:underline">{a.name}</Link>
        <div className="text-xs text-slate-500">{a.school} · {a.country}</div>
      </div>
    ) },
    ...(showOwner ? [{ key: 'owner', header: t('user'), sortValue: (a: Activity) => a.ownerEmail ?? '', cell: (a: Activity) => <span className="text-slate-700">{a.ownerName}<br /><span className="text-xs text-slate-500">{a.ownerEmail}</span></span> }] : []),
    { key: 'start', header: t('startdate'), sortValue: (a) => a.startDate, cell: (a) => fmtDate(a.startDate), className: 'whitespace-nowrap' },
    { key: 'end', header: t('enddate'), sortValue: (a) => a.endDate, cell: (a) => fmtDate(a.endDate), className: 'whitespace-nowrap' },
    { key: 'sessions', header: t('sessions'), sortValue: (a) => a.sessions, cell: (a) => a.sessions, className: 'text-end' },
    { key: 'responses', header: t('responses'), sortValue: (a) => a.responseCount, cell: (a) => a.responseCount, className: 'text-end' },
    { key: 'status', header: t('app.activity.statusLabel'), sortValue: (a) => activityStatus(a), cell: (a) => <StatusBadge a={a} /> },
  ];

  const removeSelected = async () => {
    const responses = chosen.reduce((n, a) => n + a.responseCount, 0);
    const ok = await confirm({
      title: t('app.activity.deleteManyTitle', { count: chosen.length }),
      message: t('app.activity.deleteManyBody', { count: chosen.length, responses }),
      confirmLabel: t('app.common.delete'),
      typeToConfirm: responses > 0 ? t('app.common.deleteWord') : undefined,
    });
    if (!ok) return;
    try {
      await del.mutateAsync(chosen.map((a) => a.id));
      toast(t('app.activity.deleted', { count: chosen.length }));
      setSelected(new Set());
    } catch {
      toast(t('app.errors.unknown'), 'error');
    }
  };

  return (
    <>
      <DataTable
        caption={t('activities')}
        rows={activities}
        columns={columns}
        rowKey={(a) => a.id}
        searchText={(a) => [a.name, a.school, a.country, a.region, a.location, a.ownerEmail ?? '', a.ownerName ?? ''].join(' ')}
        initialSort={{ key: 'start', dir: 'desc' }}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        toolbar={
          <>
            <Button variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} disabled={chosen.length === 0} onClick={() => setExportOpen(true)}>
              {t('export')}{chosen.length > 0 && ` (${chosen.length})`}
            </Button>
            {allowDelete && (
              <Button variant="danger" size="sm" icon={<Trash2 className="size-4" aria-hidden />} disabled={chosen.length === 0} loading={del.isPending} onClick={removeSelected}>
                {t('app.common.delete')}
              </Button>
            )}
          </>
        }
      />
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} activities={chosen} scope="activities" />
    </>
  );
}
