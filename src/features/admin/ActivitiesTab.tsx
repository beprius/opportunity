import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { UserCog } from 'lucide-react';
import { Button, DataTable, ErrorMessage, Modal, PageLoader, Select, useToast, type Column } from '@/components/ui';
import { activityRepository } from '@/data/activityRepository';
import { adminRepository } from '@/data/adminRepository';
import type { Activity } from '@/domain/types';
import { fmtDate } from '../format';
import { useActivities } from '../queries';
import { StatusBadge } from '../activities/ActivitiesTable';

function OwnerModal({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();
  const users = useQuery({ queryKey: ['admin-users'], queryFn: () => adminRepository.users() });
  const [owner, setOwner] = useState(activity.ownerId);
  const m = useMutation({
    mutationFn: () => activityRepository.setOwner(activity.id, owner),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['activities'] }); toast(t('app.common.saved')); onClose(); },
  });
  return (
    <Modal open onClose={onClose} title={t('app.admin.changeOwner')} footer={
      <><Button variant="secondary" onClick={onClose}>{t('cancel')}</Button><Button loading={m.isPending} disabled={owner === activity.ownerId} onClick={() => m.mutate()}>{t('save')}</Button></>
    }>
      <div className="space-y-4">
        <p className="text-sm">{activity.name}</p>
        <Select label={t('user')} value={owner} onChange={(e) => setOwner(e.target.value)}>
          {(users.data ?? []).filter((u) => u.isActive).map((u) => <option key={u.id} value={u.id}>{u.name} {u.surname} – {u.email}</option>)}
        </Select>
        <ErrorMessage error={m.error} />
      </div>
    </Modal>
  );
}

/** All activities, with owner reassignment (original admin-activities table, now with RLS-backed supervisor access). */
export function ActivitiesTab() {
  const { t } = useTranslation();
  const q = useActivities('all');
  const [editing, setEditing] = useState<Activity | null>(null);
  if (q.isLoading) return <PageLoader />;
  const columns: Column<Activity>[] = [
    { key: 'name', header: t('name'), sortValue: (a) => a.name, cell: (a) => <Link to={`/activity/${a.id}`} className="font-medium text-brand-700 hover:underline">{a.name}</Link> },
    { key: 'owner', header: t('user'), sortValue: (a) => a.ownerEmail ?? '', cell: (a) => <span>{a.ownerName}<br /><span className="text-xs text-slate-500">{a.ownerEmail}</span></span> },
    { key: 'school', header: t('school_name'), sortValue: (a) => a.school, cell: (a) => a.school },
    { key: 'country', header: t('country'), sortValue: (a) => a.country, cell: (a) => `${a.country} · ${a.region}` },
    { key: 'start', header: t('startdate'), sortValue: (a) => a.startDate, cell: (a) => fmtDate(a.startDate), className: 'whitespace-nowrap' },
    { key: 'end', header: t('enddate'), sortValue: (a) => a.endDate, cell: (a) => fmtDate(a.endDate), className: 'whitespace-nowrap' },
    { key: 'responses', header: t('responses'), sortValue: (a) => a.responseCount, cell: (a) => a.responseCount, className: 'text-end' },
    { key: 'status', header: t('app.activity.statusLabel'), cell: (a) => <StatusBadge a={a} /> },
    { key: 'actions', header: <span className="sr-only">{t('app.common.actions')}</span>, cell: (a) => (
      <Button size="sm" variant="ghost" icon={<UserCog className="size-4" aria-hidden />} onClick={() => setEditing(a)}>{t('app.admin.changeOwner')}</Button>
    ) },
  ];
  return (
    <>
      <ErrorMessage error={q.error} />
      <DataTable caption={t('activities')} rows={q.data ?? []} columns={columns} rowKey={(a) => a.id} initialSort={{ key: 'start', dir: 'desc' }}
        searchText={(a) => `${a.name} ${a.school} ${a.country} ${a.region} ${a.ownerEmail ?? ''} ${a.ownerName ?? ''}`} />
      {editing && <OwnerModal activity={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
