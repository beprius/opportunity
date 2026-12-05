import {
  buildExport, EXPORT_DICTIONARY, toCsv, type ActivityWithResponses, type ExportLayout, type ExportTable, type GroupingStrategy,
} from '@/core/science';
import type { Activity, ResponseRecord } from '@/domain/types';
import { downloadBlob, safeFileName, today } from './download';

export type ExportFormat = 'csv' | 'xlsx';

export interface ExportRequest {
  items: { activity: Activity; responses: ResponseRecord[] }[];
  scope: 'activity' | 'activities';
  layout: ExportLayout;
  format: ExportFormat;
  grouping?: GroupingStrategy;
}

/**
 * Neutralises spreadsheet formula injection in free-text cells (participants type countries, observations…).
 * A leading apostrophe is added to text starting with = + - @ TAB CR, unless the text is a plain number.
 */
export function neutraliseFormulas(table: ExportTable): ExportTable {
  return {
    headers: table.headers,
    rows: table.rows.map((r) => r.map((v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) && !/^[-+]?\d+(\.\d+)?$/.test(v) ? `'${v}` : v))),
  };
}

export function toScienceItems(items: ExportRequest['items']): ActivityWithResponses[] {
  return items.map(({ activity, responses }) => ({
    activity: { id: activity.id, name: activity.name, studyObjects: activity.studyObjects, studyType: activity.studyType, context: activity.context, sessions: activity.sessions },
    responses,
  }));
}

export function buildTable(req: ExportRequest): ExportTable {
  return neutraliseFormulas(buildExport(toScienceItems(req.items), { scope: req.scope, layout: req.layout, grouping: req.grouping ?? 'participant' }));
}

export async function exportResponses(req: ExportRequest, baseName: string): Promise<void> {
  const table = buildTable(req);
  const name = `${safeFileName(baseName)}_${today()}`;
  if (req.format === 'csv') {
    downloadBlob(new Blob([toCsv(table)], { type: 'text/csv;charset=utf-8' }), `${name}.csv`);
    return;
  }
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const header = table.headers.map((h) => ({ value: h, fontWeight: 'bold' as const }));
  const data = [header, ...table.rows.map((r) => r.map((v) => (typeof v === 'number' ? { value: v, type: Number } : { value: String(v), type: String })))];
  const dictionary = [
    [{ value: 'Column', fontWeight: 'bold' as const }, { value: 'Description', fontWeight: 'bold' as const }, { value: 'Values', fontWeight: 'bold' as const }],
    ...EXPORT_DICTIONARY.map((d) => [{ value: d.pattern, type: String }, { value: d.description, type: String }, { value: d.values, type: String }]),
    [],
    [{ value: `Layout: ${req.layout}. Grouping: ${req.grouping ?? 'participant'}. Generated: ${new Date().toISOString()}`, type: String }],
  ];
  const blob = await writeXlsxFile([
    { data: data as never, sheet: 'Responses', stickyRowsCount: 1 },
    { data: dictionary as never, sheet: 'Dictionary', columns: [{ width: 40 }, { width: 80 }, { width: 40 }] },
  ]).toBlob();
  downloadBlob(blob, `${name}.xlsx`);
}
