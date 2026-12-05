import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Card, CardBody, CardHeader, Checkbox, ErrorMessage, Input, PageLoader, useConfirm, useToast } from '@/components/ui';
import { adminRepository } from '@/data/adminRepository';
import { useSettings } from '@/auth/guards';

export function SettingsTab() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const s = useSettings();
  const [v, setV] = useState<Record<string, unknown>>({});
  const [purge, setPurge] = useState<{ activities: number; responses: number; audit_logs: number } | null>(null);
  useEffect(() => {
    if (s.data) setV({
      require_supervisor_mfa: s.data.requireSupervisorMfa, legacy_links_enabled: s.data.legacyLinksEnabled,
      submissions_per_minute_link: s.data.submissionsPerMinuteLink, submissions_per_minute_ip: s.data.submissionsPerMinuteIp,
      response_retention_months: s.data.responseRetentionMonths ?? '', audit_retention_months: s.data.auditRetentionMonths ?? '',
    });
  }, [s.data]);
  const save = useMutation({
    mutationFn: () => adminRepository.updateSettings({
      ...v,
      response_retention_months: v.response_retention_months === '' ? null : Number(v.response_retention_months),
      audit_retention_months: v.audit_retention_months === '' ? null : Number(v.audit_retention_months),
      submissions_per_minute_link: Number(v.submissions_per_minute_link), submissions_per_minute_ip: Number(v.submissions_per_minute_ip),
    }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['settings'] }); toast(t('app.common.saved')); },
  });
  const purgeM = useMutation({ mutationFn: (dry: boolean) => adminRepository.purge(dry) });
  if (s.isLoading) return <PageLoader />;
  const num = (k: string, label: string, hint?: string) => (
    <Input type="number" min={0} label={label} hint={hint} value={String(v[k] ?? '')} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="max-w-40" />
  );
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={t('app.settings.security')} />
        <CardBody className="space-y-4">
          <Checkbox label={t('app.settings.requireMfa')} checked={!!v.require_supervisor_mfa} onChange={(e) => setV({ ...v, require_supervisor_mfa: e.target.checked })} />
          <Checkbox label={t('app.settings.legacyLinks')} checked={!!v.legacy_links_enabled} onChange={(e) => setV({ ...v, legacy_links_enabled: e.target.checked })} />
          <div className="grid gap-4 sm:grid-cols-2">
            {num('submissions_per_minute_link', t('app.settings.rateLink'))}
            {num('submissions_per_minute_ip', t('app.settings.rateIp'))}
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={t('app.settings.retention')} description={t('app.settings.retentionHelp')} />
        <CardBody className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {num('response_retention_months', t('app.settings.responseRetention'), t('app.settings.emptyNoLimit'))}
            {num('audit_retention_months', t('app.settings.auditRetention'), t('app.settings.emptyNoLimit'))}
          </div>
          <ErrorMessage error={save.error} />
          <Button loading={save.isPending} onClick={() => save.mutate()}>{t('save')}</Button>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={t('app.settings.purgeTitle')} description={t('app.settings.purgeHelp')} />
        <CardBody className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" loading={purgeM.isPending} onClick={async () => setPurge(await purgeM.mutateAsync(true).catch(() => null))}>{t('app.settings.purgeDry')}</Button>
            <Button variant="danger" disabled={!purge || (purge.activities + purge.responses + purge.audit_logs === 0)} onClick={async () => {
              const ok = await confirm({ title: t('app.settings.purgeTitle'), message: t('app.settings.purgeConfirm', purge ?? {}), confirmLabel: t('app.common.delete'), typeToConfirm: t('app.common.deleteWord') });
              if (!ok) return;
              const r = await purgeM.mutateAsync(false).catch(() => null);
              if (r) { toast(t('app.settings.purgeDone', r)); setPurge(null); void qc.invalidateQueries(); }
            }}>{t('app.settings.purgeRun')}</Button>
          </div>
          {purge && <Alert tone="info">{t('app.settings.purgePreview', purge)}</Alert>}
          <ErrorMessage error={purgeM.error} />
        </CardBody>
      </Card>
    </div>
  );
}
