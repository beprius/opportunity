import { useTranslation } from 'react-i18next';
import { Building2, ClipboardList, Mail, MessageSquareText, Plus, Users } from 'lucide-react';
import { ButtonLink, Card, CardBody, CardHeader, EmptyState, ErrorMessage, PageHeader, PageLoader, Stat } from '@/components/ui';
import { useAuth } from '@/auth/AuthProvider';
import { useActivities } from '../queries';
import { ActivitiesTable } from './ActivitiesTable';

/** /welcome — main screen of the original: user card + own activities with filter and export. */
export function WelcomePage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const q = useActivities('mine');
  const list = q.data ?? [];
  const responses = list.reduce((n, a) => n + a.responseCount, 0);
  const participants = list.reduce((n, a) => n + a.participantCount, 0);
  return (
    <div className="space-y-6">
      <PageHeader title={t('app.welcome.title', { name: profile?.name ?? '' })} description={t('app.welcome.subtitle')}
        actions={<ButtonLink to="/activity/new" icon={<Plus className="size-4" aria-hidden />}>{t('newActivity')}</ButtonLink>} />
      <div className="grid gap-4 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <CardHeader title={t('user')} />
          <CardBody className="space-y-2 text-sm">
            <p className="text-base font-semibold">{profile?.name} {profile?.surname}</p>
            <p className="flex items-center gap-2 text-slate-700"><Mail className="size-4" aria-hidden />{profile?.email}</p>
            <p className="flex items-center gap-2 text-slate-700"><Building2 className="size-4" aria-hidden />{profile?.organization}</p>
          </CardBody>
        </Card>
        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-3">
          <Stat label={t('activities')} value={list.length} icon={<ClipboardList className="size-5" aria-hidden />} />
          <Stat label={t('app.welcome.participants')} value={participants} icon={<Users className="size-5" aria-hidden />} />
          <Stat label={t('responses')} value={responses} icon={<MessageSquareText className="size-5" aria-hidden />} />
        </div>
      </div>
      <section aria-labelledby="my-activities">
        <h2 id="my-activities" className="mb-3 text-lg font-semibold">{t('activities')}</h2>
        {q.isLoading ? <PageLoader /> : q.error ? <ErrorMessage error={q.error} /> : list.length === 0
          ? <EmptyState title={t('app.activity.none')} action={<ButtonLink to="/activity/new">{t('newActivity')}</ButtonLink>}>{t('app.activity.noneHelp')}</EmptyState>
          : <ActivitiesTable activities={list} />}
      </section>
    </div>
  );
}
