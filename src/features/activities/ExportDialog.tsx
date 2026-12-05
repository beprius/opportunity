import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button, ChoiceGroup, Modal, useErrorText, useToast } from '@/components/ui';
import type { ExportLayout } from '@/core/science';
import type { Activity } from '@/domain/types';
import { responseRepository } from '@/data/responseRepository';
import { exportResponses, type ExportFormat } from '@/services/exportService';

/** Export of responses (CSV / XLSX). Layout "legacy" reproduces the original columns exactly (D-05). */
export function ExportDialog({ open, onClose, activities, scope }: {
  open: boolean;
  onClose: () => void;
  activities: Activity[];
  scope: 'activity' | 'activities';
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const errorText = useErrorText();
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [layout, setLayout] = useState<ExportLayout>('legacy');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const run = async () => {
    setBusy(true); setError(null);
    try {
      const responses = await responseRepository.forActivities(activities.map((a) => a.id));
      const items = activities.map((a) => ({ activity: a, responses: responses.filter((r) => r.activityId === a.id) }));
      const base = scope === 'activity' && activities[0] ? activities[0].name : 'opportunity_activities';
      await exportResponses({ items, scope, layout, format }, base);
      toast(t('app.export.done'));
      onClose();
    } catch (e) { setError(e); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={t('export')} footer={
      <>
        <Button variant="secondary" onClick={onClose}>{t('cancel')}</Button>
        <Button onClick={run} loading={busy} disabled={activities.length === 0} data-testid="export-run">{t('export')}</Button>
      </>
    }>
      <div className="space-y-5">
        <p className="text-sm text-slate-700">{t('app.export.count', { count: activities.length })}</p>
        <ChoiceGroup name="format" legend={t('app.export.format')} value={format} onChange={setFormat} layout="horizontal"
          options={[{ value: 'xlsx', label: 'Excel (XLSX)' }, { value: 'csv', label: 'CSV (;)' }]} />
        <ChoiceGroup name="layout" legend={t('app.export.layout')} value={layout} onChange={setLayout}
          options={[
            { value: 'legacy', label: <span><b>{t('app.export.legacy')}</b><br /><span className="text-slate-600">{t('app.export.legacyHelp')}</span></span> },
            { value: 'unambiguous', label: <span><b>{t('app.export.unambiguous')}</b><br /><span className="text-slate-600">{t('app.export.unambiguousHelp')}</span></span> },
          ]} />
        <Alert tone="info">{t('app.export.privacy')}</Alert>
        {error != null && <Alert tone="danger">{errorText(error)}</Alert>}
      </div>
    </Modal>
  );
}
