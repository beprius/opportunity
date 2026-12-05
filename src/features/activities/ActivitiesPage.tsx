import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { ButtonLink, EmptyState, ErrorMessage, PageHeader, PageLoader, Tabs } from '@/components/ui';
import { useAuth } from '@/auth/AuthProvider';
import { useActivities } from '../queries';
import { ActivitiesTable } from './ActivitiesTable';

export function ActivitiesPage() {
  const { t } = useTranslation();
  const { isSupervisor, aal } = useAuth();
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const q = useActivities(scope);
  const content = q.isLoading ? <PageLoader /> : q.error ? <ErrorMessage error={q.error} /> : q.data!.length === 0 ? (
    <EmptyState title={t('app.activity.none')} action={<ButtonLink to="/activity/new" icon={<Plus className="size-4" aria-hidden />}>{t('newActivity')}</ButtonLink>} />
  ) : <ActivitiesTable activities={q.data!} showOwner={scope === 'all'} />;
  return (
    <div>
      <PageHeader title={t('activities')} actions={<ButtonLink to="/activity/new" icon={<Plus className="size-4" aria-hidden />}>{t('newActivity')}</ButtonLink>} />
      {isSupervisor ? (
        <Tabs label={t('activities')} value={scope} onChange={setScope}
          tabs={[{ key: 'mine', label: t('app.activity.mine') }, { key: 'all', label: t('app.activity.all') }]}>
          {scope === 'all' && aal !== 'aal2' && <p className="mb-3 text-sm text-amber-800">{t('app.activity.allNeedsMfa')}</p>}
          {content}
        </Tabs>
      ) : content}
    </div>
  );
}
