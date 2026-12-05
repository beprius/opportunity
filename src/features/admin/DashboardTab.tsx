import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ClipboardList, MessageSquareText, UserCheck, Users } from 'lucide-react';
import { Card, CardBody, CardHeader, ErrorMessage, PageLoader, Stat } from '@/components/ui';
import { adminRepository } from '@/data/adminRepository';
import { fmtDateTime } from '../format';

export function DashboardTab() {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => adminRepository.dashboard() });
  if (q.isLoading) return <PageLoader />;
  if (q.error || !q.data) return <ErrorMessage error={q.error} />;
  const d = q.data;
  const maxCountry = Math.max(1, ...d.by_country.map((c) => c.n));
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t('app.admin.users')} value={d.users} icon={<Users className="size-5" aria-hidden />} />
        <Stat label={t('app.admin.pendingUsers')} value={d.users_pending_validation} icon={<UserCheck className="size-5" aria-hidden />} />
        <Stat label={t('activities')} value={d.activities} icon={<ClipboardList className="size-5" aria-hidden />} />
        <Stat label={t('responses')} value={`${d.responses} / ${d.participants}`} icon={<MessageSquareText className="size-5" aria-hidden />} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title={t('app.admin.byInstrument')} />
          <CardBody>
            <ul className="space-y-2 text-sm">
              {(['CATCH', 'NATGEN', 'GES'] as const).map((k) => <li key={k} className="flex justify-between"><span>{k}</span><span className="font-semibold tabular-nums">{d.by_instrument[k]}</span></li>)}
            </ul>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={t('app.admin.byCountry')} />
          <CardBody>
            <ul className="space-y-2 text-sm">
              {d.by_country.slice(0, 10).map((c) => (
                <li key={c.country}>
                  <div className="flex justify-between"><span>{c.country}</span><span className="tabular-nums">{c.n}</span></div>
                  <div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-full rounded bg-brand-600" style={{ width: `${(c.n / maxCountry) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={t('app.admin.recent')} />
          <CardBody>
            <ul className="space-y-2 text-sm">
              {d.recent_activities.map((a) => (
                <li key={a.id}><Link to={`/activity/${a.id}`} className="font-medium text-brand-700 hover:underline">{a.name}</Link>
                  <p className="text-xs text-slate-500">{a.owner_email} · {a.country} · {fmtDateTime(a.created_at)}</p></li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
