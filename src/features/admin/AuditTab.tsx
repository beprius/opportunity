import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Badge, DataTable, ErrorMessage, PageLoader, Select } from '@/components/ui';
import { adminRepository } from '@/data/adminRepository';
import { fmtDateTime } from '../format';

const ENTITIES = ['', 'activities', 'responses', 'profiles', 'questionnaire_links', 'translations', 'app_settings', 'auth.users'];

export function AuditTab() {
  const { t } = useTranslation();
  const [entity, setEntity] = useState('');
  const q = useQuery({ queryKey: ['audit', entity], queryFn: () => adminRepository.audit({ limit: 1000, ...(entity ? { entity } : {}) }) });
  if (q.isLoading) return <PageLoader />;
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">{t('app.audit.intro')}</p>
      <ErrorMessage error={q.error} />
      <DataTable caption={t('app.admin.audit')} rows={q.data ?? []} rowKey={(e) => String(e.id)} initialSort={{ key: 'when', dir: 'desc' }}
        searchText={(e) => `${e.action} ${e.entity} ${e.entityId ?? ''} ${e.actorId ?? ''} ${JSON.stringify(e.details)}`}
        toolbar={
          <Select label={<span className="sr-only">{t('app.audit.entity')}</span>} value={entity} onChange={(e) => setEntity(e.target.value)} className="h-9 py-1 text-sm" wrapClassName="space-y-0">
            {ENTITIES.map((x) => <option key={x} value={x}>{x || t('app.audit.allEntities')}</option>)}
          </Select>
        }
        columns={[
          { key: 'when', header: t('app.audit.when'), sortValue: (e) => e.occurredAt, cell: (e) => fmtDateTime(e.occurredAt), className: 'whitespace-nowrap' },
          { key: 'action', header: t('app.audit.action'), sortValue: (e) => e.action, cell: (e) => <Badge tone={e.action.includes('delete') ? 'danger' : 'neutral'}>{e.action}</Badge> },
          { key: 'entity', header: t('app.audit.entity'), sortValue: (e) => e.entity, cell: (e) => <span><code className="text-xs">{e.entity}</code><br /><code className="text-xs text-slate-500">{e.entityId?.slice(0, 8)}</code></span> },
          { key: 'actor', header: t('app.audit.actor'), cell: (e) => <span className="text-xs">{e.actorRole ?? 'system'}<br /><code className="text-slate-500">{e.actorId?.slice(0, 8) ?? '—'}</code></span> },
          { key: 'details', header: t('app.audit.details'), cell: (e) => (
            <details><summary className="cursor-pointer text-xs text-brand-700">JSON</summary><pre className="mt-1 max-h-60 max-w-xl overflow-auto rounded bg-slate-50 p-2 text-xs">{JSON.stringify(e.details, null, 2)}</pre></details>
          ) },
        ]} />
    </div>
  );
}
