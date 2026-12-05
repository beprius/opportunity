import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, DataTable, Select, useConfirm, useToast, type Column } from '@/components/ui';
import { classifyForDetails, instrumentsOf, pairingStatus } from '@/core/science';
import type { Activity, ResponseRecord } from '@/domain/types';
import { fmtDate, fmtDateTime } from '../format';
import { useDeleteAllResponses, useDeleteResponses } from '../queries';
import { EditResponseModal } from './EditResponseModal';

type Filter = 'all' | 'valid' | 'discarded' | 'unpaired';

/** Responses of an activity with the original PRE/POST/session labels (details rules, see SCIENTIFIC_VALIDATION D-04). */
export function ResponsesSection({ activity, responses }: { activity: Activity; responses: ResponseRecord[] }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const delMany = useDeleteResponses();
  const delAll = useDeleteAllResponses();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<ResponseRecord | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const status = useMemo(() => classifyForDetails(activity, responses), [activity, responses]);
  const pairing = useMemo(() => pairingStatus(responses), [responses]);
  const rows = useMemo(() => responses.filter((r) => {
    const s = status.get(r.id);
    if (filter === 'discarded') return s?.discarded;
    if (filter === 'valid') return !s?.discarded;
    if (filter === 'unpaired') return Object.values(pairing.get(r.id) ?? {}).includes('NOT OK');
    return true;
  }), [responses, status, pairing, filter]);

  const columns: Column<ResponseRecord>[] = [
    { key: 'code', header: t('app.responses.code'), sortValue: (r) => `${r.code}|${r.submittedAt}`, cell: (r) => <span className="font-mono">{r.code}</span> },
    { key: 'birth', header: t('birth_date'), sortValue: (r) => r.birthDate, cell: (r) => fmtDate(r.birthDate), className: 'whitespace-nowrap' },
    { key: 'status', header: t('app.responses.status'), sortValue: (r) => status.get(r.id)?.label ?? '', cell: (r) => {
      const s = status.get(r.id);
      return s?.discarded ? <Badge tone="danger">DISCARDED</Badge> : <Badge tone="info">{s?.label || '–'}</Badge>;
    } },
    { key: 'date', header: t('app.responses.submitted'), sortValue: (r) => r.submittedAt, cell: (r) => fmtDateTime(r.submittedAt), className: 'whitespace-nowrap' },
    { key: 'instr', header: t('questionnaire'), cell: (r) => <div className="flex flex-wrap gap-1">{instrumentsOf(r).map((i) => <Badge key={i}>{i}</Badge>)}</div> },
    { key: 'pair', header: t('app.responses.pairing'), cell: (r) => (
      <div className="flex flex-wrap gap-1">
        {Object.entries(pairing.get(r.id) ?? {}).map(([k, v]) => <Badge key={k} tone={v === 'OK' ? 'success' : 'warning'}>{k}: {v}</Badge>)}
      </div>
    ) },
    { key: 'lang', header: t('language'), sortValue: (r) => r.lang, cell: (r) => r.lang.toUpperCase() },
    { key: 'id', header: 'ID', cell: (r) => <span className="font-mono text-xs text-slate-500" title={r.id}>{r.id.slice(0, 8)}</span> },
    { key: 'actions', header: <span className="sr-only">{t('app.common.actions')}</span>, cell: (r) => (
      <div className="flex justify-end gap-1">
        <Button size="sm" variant="ghost" aria-label={t('app.common.edit')} title={t('app.common.edit')} onClick={() => setEditing(r)}><Pencil className="size-4" aria-hidden /></Button>
        <Button size="sm" variant="ghost" aria-label={t('app.common.delete')} title={t('app.common.delete')} onClick={async () => {
          if (!(await confirm({ title: t('app.responses.deleteOneTitle'), message: t('app.responses.deleteOneBody', { code: r.code, date: fmtDateTime(r.submittedAt) }), confirmLabel: t('app.common.delete') }))) return;
          await delMany.mutateAsync([r.id]).then(() => toast(t('app.responses.deleted', { count: 1 }))).catch(() => toast(t('app.errors.unknown'), 'error'));
        }}><Trash2 className="size-4 text-red-700" aria-hidden /></Button>
      </div>
    ) },
  ];

  return (
    <Card>
      <CardHeader title={`${t('responses')} (${responses.length})`} description={t('app.responses.rulesNote')} actions={
        <Button variant="danger" size="sm" disabled={responses.length === 0} loading={delAll.isPending} icon={<Trash2 className="size-4" aria-hidden />} onClick={async () => {
          const ok = await confirm({ title: t('deleteall'), message: t('app.responses.deleteAllBody', { count: responses.length }), confirmLabel: t('deleteall'), typeToConfirm: t('app.common.deleteWord') });
          if (!ok) return;
          await delAll.mutateAsync(activity.id).then((n) => toast(t('app.responses.deleted', { count: n }))).catch(() => toast(t('app.errors.unknown'), 'error'));
          setSelected(new Set());
        }}>{t('deleteall')}</Button>
      } />
      <CardBody>
        <DataTable
          caption={t('responses')}
          rows={rows}
          columns={columns}
          rowKey={(r) => r.id}
          searchText={(r) => `${r.code} ${r.birthDate} ${r.lang} ${status.get(r.id)?.label ?? ''}`}
          initialSort={{ key: 'code', dir: 'asc' }}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          rowClassName={(r) => (status.get(r.id)?.discarded ? 'bg-red-50/40' : undefined)}
          toolbar={
            <>
              <Select label={<span className="sr-only">{t('app.responses.filter')}</span>} value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="h-9 py-1 text-sm" wrapClassName="space-y-0">
                <option value="all">{t('app.responses.filterAll')}</option>
                <option value="valid">{t('app.responses.filterValid')}</option>
                <option value="discarded">{t('app.responses.filterDiscarded')}</option>
                <option value="unpaired">{t('app.responses.filterUnpaired')}</option>
              </Select>
              <Button size="sm" variant="danger" disabled={selected.size === 0} loading={delMany.isPending} icon={<Trash2 className="size-4" aria-hidden />} onClick={async () => {
                const ok = await confirm({ title: t('app.responses.deleteManyTitle', { count: selected.size }), message: t('app.responses.deleteManyBody', { count: selected.size }), confirmLabel: t('app.common.delete') });
                if (!ok) return;
                await delMany.mutateAsync([...selected]).then(() => toast(t('app.responses.deleted', { count: selected.size }))).catch(() => toast(t('app.errors.unknown'), 'error'));
                setSelected(new Set());
              }}>{t('app.responses.deleteSelected')}</Button>
            </>
          }
        />
      </CardBody>
      {editing && <EditResponseModal response={editing} onClose={() => setEditing(null)} />}
    </Card>
  );
}
