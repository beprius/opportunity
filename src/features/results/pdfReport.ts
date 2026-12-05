import type { Activity } from '@/domain/types';
import { downloadBlob, safeFileName, today } from '@/services/download';

export interface ReportSection {
  title: string;
  subtitle: string;
  images: string[];
  table: { labels: string[]; pre: number[]; post: number[] };
  description: string;
}

function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<li>/gi, '• '), 'text/html');
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Results report (original: html2canvas screenshot of the page saved as "HTML-Document.pdf").
 * Now a structured A4 PDF: activity data, every chart as an image, the values table and the instrument description.
 */
export async function generateResultsPdf(opts: {
  activity: Activity;
  sections: ReportSection[];
  labels: { activity: string; generated: string; pending: string; school: string; country: string; dates: string; grouping: string };
  grouping: string;
}): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const M = 40;
  let y = M;
  const ensure = (h: number) => { if (y + h > H - M) { pdf.addPage(); y = M; } };
  const text = (s: string, size = 10, bold = false, color: [number, number, number] = [30, 41, 59]) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    for (const line of pdf.splitTextToSize(s, W - 2 * M) as string[]) {
      ensure(size * 1.4);
      pdf.text(line, M, y);
      y += size * 1.4;
    }
  };

  const a = opts.activity;
  text('OPPORTUNITY', 9, true, [29, 78, 216]);
  text(a.name, 18, true);
  text(`${opts.labels.school}: ${a.school} · ${opts.labels.country}: ${a.country}, ${a.region}, ${a.location}`, 10);
  text(`${opts.labels.dates}: ${a.startDate} – ${a.endDate}`, 10);
  text(`${opts.labels.grouping}: ${opts.grouping} · ${opts.labels.generated}: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`, 8, false, [100, 116, 139]);
  text(opts.labels.pending, 8, false, [146, 64, 14]);
  y += 8;

  for (const s of opts.sections) {
    ensure(60);
    pdf.setDrawColor(226, 232, 240);
    pdf.line(M, y, W - M, y);
    y += 16;
    text(s.title, 14, true);
    text(s.subtitle, 10, false, [71, 85, 105]);
    y += 4;
    for (const img of s.images) {
      const w = W - 2 * M;
      const h = w * 0.45;
      ensure(h + 10);
      pdf.addImage(img, 'PNG', M, y, w, h);
      y += h + 10;
    }
    // values table
    const colX = [M, W - M - 180, W - M - 110, W - M - 40];
    ensure(16);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9);
    pdf.text('', colX[0]!, y); pdf.text('Pre', colX[1]!, y, { align: 'right' }); pdf.text('Post', colX[2]!, y, { align: 'right' }); pdf.text('Δ', colX[3]!, y, { align: 'right' });
    y += 13;
    pdf.setFont('helvetica', 'normal');
    s.table.labels.forEach((l, i) => {
      ensure(13);
      const pre = s.table.pre[i] ?? 0;
      const post = s.table.post[i] ?? 0;
      pdf.text((pdf.splitTextToSize(l, colX[1]! - M - 70) as string[])[0] ?? l, colX[0]!, y);
      pdf.text(pre.toFixed(2), colX[1]!, y, { align: 'right' });
      pdf.text(post.toFixed(2), colX[2]!, y, { align: 'right' });
      pdf.text((post - pre).toFixed(2), colX[3]!, y, { align: 'right' });
      y += 13;
    });
    y += 6;
    text(htmlToText(s.description), 8, false, [71, 85, 105]);
    y += 8;
  }
  const pages = pdf.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text(`${p} / ${pages}`, W - M, H - 20, { align: 'right' });
  }
  downloadBlob(pdf.output('blob'), `OPPORTUNITY_results_${safeFileName(a.name)}_${today()}.pdf`);
}
