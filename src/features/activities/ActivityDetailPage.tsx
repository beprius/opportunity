import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BarChart3, CalendarDays, Download, Hourglass, Layers, MessageSquareText, Pencil, Trash2, Users } from 'lucide-react';
import { Badge, Button, ButtonLink, Card, CardBody, CardHeader, ErrorMessage, Modal, PageHeader, PageLoader, Stat, useConfirm, useToast } from '@/components/ui';
import { useAuth } from '@/auth/AuthProvider';
import { fmtDate } from '../format';
import { remainingDays } from '../format';
import { useActivity, useDeleteActivities, useResponses, useUpdateActivity } from '../queries';
import { ActivityEditForm } from './ActivityForm';
import { StatusBadge } from './ActivitiesTable';
import { ExportDialog } from './ExportDialog';
import { LinksPanel } from './LinksPanel';
import { ResponsesSection } from './ResponsesSection';
import { fromActivity, toActivityInput } from './schema';

export function ActivityDetailPage() {
  const { activityId = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const { isSupervisor, aal } = useAuth();
  const a = useActivity(activityId);
  const responses = useResponses([activityId], !!a.data);
  const update = useUpdateActivity();
  const del = useDeleteActivities();
  const [editing, setEditing] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  if (a.isLoading) return <PageLoader />;
  if (a.error || !a.data) return <ErrorMessage error={a.error} />;
  const act = a.data;
  const locked = act.responseCount > 0 && !(isSupervisor && aal === 'aal2');
  const info: [string, React.ReactNode][] = [
    [t('school_name'), act.school], [t('country'), act.country], [t('region'), act.region], [t('location'), act.location],
    [t('study_object'), act.studyObjects.map((o) => t(o)).join(', ')],
    [t('study_type'), t(act.studyType === 'traditional' ? 'type_game' : 'type_sport')],
    [t('study_context'), t({ session_or_game: 'context_session', didactic: 'context_didactic', festival: 'context_festival', championship: 'context_championship' }[act.context])],
    [t('disabilities_question'), t(act.hasDisabledParticipants ? 'yes' : 'no')],
    [t('study_participants'), act.plannedParticipants],
    [t('study_group'), act.characteristics || '–'], [t('study_observations'), act.other || '–'],
    ...(act.ownerEmail ? [[t('user'), `${act.ownerName ?? ''} <${act.ownerEmail}>`] as [string, React.ReactNode]] : []),
    ...(act.legacyId ? [[t('app.activity.legacyId'), <code key="l" className="text-xs">{act.legacyId}</code>] as [string, React.ReactNode]] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-3">{act.name}<StatusBadge a={act} /></span>}
        description={`${t('activity')} · ${act.school}`}
        actions={
          <>
            <ButtonLink to={`/result/${act.id}`} variant="secondary" icon={<BarChart3 className="size-4" aria-hidden />}>{t('results')}</ButtonLink>
            <Button variant="secondary" icon={<Download className="size-4" aria-hidden />} onClick={() => setExportOpen(true)} disabled={act.responseCount === 0}>{t('export')}</Button>
            <Button variant="secondary" icon={<Pencil className="size-4" aria-hidden />} onClick={() => setEditing(true)}>{t('app.common.edit')}</Button>
            <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />} loading={del.isPending} onClick={async () => {
              const ok = await confirm({
                title: t('app.activity.deleteTitle'), message: t('app.activity.deleteBody', { name: act.name, responses: act.responseCount }),
                confirmLabel: t('app.common.delete'), typeToConfirm: act.responseCount > 0 ? act.name : undefined,
              });
              if (!ok) return;
              await del.mutateAsync([act.id]).then(() => { toast(t('app.activity.deleted', { count: 1 })); navigate('/activities'); })
                .catch(() => toast(t('app.errors.unknown'), 'error'));
            }}>{t('app.common.delete')}</Button>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label={t('start_date')} value={<span className="text-lg">{fmtDate(act.startDate)}</span>} icon={<CalendarDays className="size-5" aria-hidden />} />
        <Stat label={t('end_date')} value={<span className="text-lg">{fmtDate(act.endDate)}</span>} icon={<CalendarDays className="size-5" aria-hidden />} />
        <Stat label={t('remaining')} value={`${remainingDays(act.endDate)} ${t('days')}`} icon={<Hourglass className="size-5" aria-hidden />} />
        <Stat label={t('sessions')} value={act.sessions} icon={<Layers className="size-5" aria-hidden />} />
        <Stat label={t('responses')} value={<span>{act.responseCount} <span className="text-sm font-normal text-slate-500">/ {act.participantCount} {t('app.welcome.participants').toLowerCase()}</span></span>} icon={<MessageSquareText className="size-5" aria-hidden />} />
      </div>
      <LinksPanel activity={act} />
      <Card>
        <CardHeader title={t('app.activity.details')} actions={<Badge tone="neutral"><Users className="size-3" aria-hidden /> {act.plannedParticipants}</Badge>} />
        <CardBody>
          <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {info.map(([k, v]) => (
              <div key={k}>
                <dt className="text-slate-500">{k}</dt>
                <dd className="whitespace-pre-line break-words text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        </CardBody>
      </Card>
      {responses.isLoading ? <PageLoader /> : responses.error ? <ErrorMessage error={responses.error} /> : (
        <ResponsesSection activity={act} responses={responses.data ?? []} />
      )}
      <p className="text-sm"><Link to="/activities" className="text-brand-700 underline">← {t('activities')}</Link></p>

      <Modal open={editing} onClose={() => setEditing(false)} title={t('app.activity.editTitle')} size="lg">
        <ActivityEditForm defaults={fromActivity(act)} locked={locked} saving={update.isPending} error={update.error}
          onCancel={() => setEditing(false)}
          onSave={async (v) => {
            const input = toActivityInput(v);
            const patch = locked
              ? { name: input.name, school: input.school, country: input.country, region: input.region, location: input.location, startDate: input.startDate,
                  endDate: input.endDate, hasDisabledParticipants: input.hasDisabledParticipants, characteristics: input.characteristics, other: input.other,
                  plannedParticipants: input.plannedParticipants }
              : input;
            await update.mutateAsync({ id: act.id, input: patch }).then(() => { toast(t('app.common.saved')); setEditing(false); }).catch(() => undefined);
          }} />
      </Modal>
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} activities={[act]} scope="activity" />
    </div>
  );
}
