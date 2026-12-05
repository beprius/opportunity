import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, Download, Maximize2, Printer, RefreshCw, Power, ExternalLink } from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, Modal, useConfirm, useToast } from '@/components/ui';
import { appUrl } from '@/config/env';
import { instrumentsForLink, linkKindsFor } from '@/core/questionnaires/variants';
import type { Activity, QuestionnaireLink } from '@/domain/types';
import { downloadBlob, safeFileName } from '@/services/download';
import { qrDataUrl, qrSvg } from '@/services/qr';
import { useLinkMutations, useLinks } from '../queries';
import { fmtDateTime } from '../format';

export const linkUrl = (l: QuestionnaireLink) => appUrl(`/q/${l.token}`);

function printQr(dataUrl: string, title: string, url: string) {
  const w = window.open('', '_blank', 'width=800,height=900');
  if (!w) return;
  const doc = w.document;
  doc.title = title;
  const style = doc.createElement('style');
  style.textContent = 'body{font-family:system-ui,sans-serif;text-align:center;padding:24px} img{width:80vmin;height:80vmin} p{word-break:break-all}';
  doc.head.appendChild(style);
  const h = doc.createElement('h1'); h.textContent = title;
  const img = doc.createElement('img'); img.src = dataUrl; img.alt = 'QR';
  const p = doc.createElement('p'); p.textContent = url;
  doc.body.append(h, img, p);
  img.onload = () => { w.focus(); w.print(); };
}

function LinkCard({ activity, link }: { activity: Activity; link: QuestionnaireLink }) {
  const { t } = useTranslation();
  const toast = useToast();
  const confirm = useConfirm();
  const { regenerate, setActive } = useLinkMutations(activity.id);
  const [qr, setQr] = useState<string | null>(null);
  const [big, setBig] = useState(false);
  const url = linkUrl(link);
  const instruments = instrumentsForLink(activity, link.kind);
  const title = `${activity.name} – ${link.kind === 'main' ? t('app.links.main') : t('app.links.ges')}`;

  useEffect(() => { let alive = true; void qrDataUrl(url).then((d) => { if (alive) setQr(d); }); return () => { alive = false; }; }, [url]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast(t('app.links.copied')); } catch { toast(t('app.links.copyFailed'), 'error'); }
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row">
      <button type="button" onClick={() => setBig(true)} className="shrink-0 self-center rounded-lg border border-slate-200 bg-white p-1 hover:shadow" aria-label={t('app.links.enlarge')}>
        {qr ? <img src={qr} alt={t('app.links.qrAlt', { title })} className={`size-36 ${link.isActive ? '' : 'opacity-30'}`} /> : <div className="size-36" />}
      </button>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{link.kind === 'main' ? t('app.links.main') : t('app.links.ges')}</h3>
          {instruments.map((i) => <Badge key={i} tone="info">{i}</Badge>)}
          {link.isActive ? <Badge tone="success">{t('app.links.active')}</Badge> : <Badge tone="danger">{t('app.links.revoked')}</Badge>}
        </div>
        <p className="break-all rounded bg-slate-50 px-2 py-1 font-mono text-xs text-slate-700" data-testid={`link-${link.kind}`}>{url}</p>
        <p className="text-xs text-slate-500">{t('app.links.created', { date: fmtDateTime(link.createdAt) })}</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={<Copy className="size-4" aria-hidden />} onClick={copy}>{t('app.links.copy')}</Button>
          <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium shadow-sm hover:bg-slate-100">
            <ExternalLink className="size-4" aria-hidden />{t('app.links.open')}
          </a>
          <Button size="sm" variant="secondary" icon={<Maximize2 className="size-4" aria-hidden />} onClick={() => setBig(true)}>{t('app.links.enlarge')}</Button>
          <Button size="sm" variant="secondary" icon={<Download className="size-4" aria-hidden />} onClick={async () => {
            const d = await qrDataUrl(url, 1024);
            downloadBlob(await (await fetch(d)).blob(), `QR_${safeFileName(title)}.png`);
          }}>PNG</Button>
          <Button size="sm" variant="secondary" icon={<Download className="size-4" aria-hidden />} onClick={async () => {
            downloadBlob(new Blob([await qrSvg(url)], { type: 'image/svg+xml' }), `QR_${safeFileName(title)}.svg`);
          }}>SVG</Button>
          <Button size="sm" variant="secondary" icon={<Printer className="size-4" aria-hidden />} onClick={async () => printQr(await qrDataUrl(url, 1024), title, url)}>{t('app.links.print')}</Button>
          <Button size="sm" variant="ghost" icon={<Power className="size-4" aria-hidden />} loading={setActive.isPending} onClick={async () => {
            if (link.isActive && !(await confirm({ title: t('app.links.revokeTitle'), message: t('app.links.revokeBody'), confirmLabel: t('app.links.revoke') }))) return;
            await setActive.mutateAsync({ id: link.id, active: !link.isActive }).then(() => toast(t('app.common.saved'))).catch(() => toast(t('app.errors.unknown'), 'error'));
          }}>{link.isActive ? t('app.links.revoke') : t('app.links.reactivate')}</Button>
          <Button size="sm" variant="ghost" icon={<RefreshCw className="size-4" aria-hidden />} loading={regenerate.isPending} onClick={async () => {
            if (!(await confirm({ title: t('app.links.regenerateTitle'), message: t('app.links.regenerateBody'), confirmLabel: t('app.links.regenerate') }))) return;
            await regenerate.mutateAsync(link.kind).then(() => toast(t('app.links.regenerated'))).catch(() => toast(t('app.errors.unknown'), 'error'));
          }}>{t('app.links.regenerate')}</Button>
        </div>
      </div>
      <Modal open={big} onClose={() => setBig(false)} title={title} size="lg">
        {qr && <img src={qr} alt={t('app.links.qrAlt', { title })} className="mx-auto w-full max-w-lg" />}
        <p className="mt-3 break-all text-center font-mono text-sm">{url}</p>
      </Modal>
    </div>
  );
}

export function LinksPanel({ activity }: { activity: Activity }) {
  const { t } = useTranslation();
  const q = useLinks(activity.id);
  const kinds = linkKindsFor(activity);
  const links = (q.data ?? []).filter((l) => kinds.includes(l.kind));
  // Show the active link of each kind (or the latest one if all are revoked).
  const shown = kinds.map((k) => links.filter((l) => l.kind === k).sort((a, b) => Number(b.isActive) - Number(a.isActive) || b.createdAt.localeCompare(a.createdAt))[0]).filter(Boolean) as QuestionnaireLink[];
  return (
    <Card>
      <CardHeader title={t('link')} description={kinds.length > 1 ? t('app.links.twoLinksHelp') : t('app.links.oneLinkHelp')} />
      <CardBody className="space-y-4">
        {shown.map((l) => <LinkCard key={l.id} activity={activity} link={l} />)}
        {!q.isLoading && shown.length === 0 && <p className="text-sm text-slate-600">{t('app.links.none')}</p>}
      </CardBody>
    </Card>
  );
}
