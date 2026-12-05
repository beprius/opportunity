import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from './locales/app/en.json';
import ca from './locales/app/ca.json';
import es from './locales/app/es.json';
import enOriginal from './locales/original/en.json';
import { flatten } from './index';

const SRC = join(__dirname, '..');
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (statSync(p).isDirectory()) return files(p);
  return /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f) ? [p] : [];
});

/** Removes plural suffixes (key_one / key_other → key). */
const base = (k: string) => k.replace(/_(zero|one|two|few|many|other)$/, '');

const flatEn = flatten({ app: en });
const enKeys = new Set(Object.keys(flatEn).map(base));

const DYNAMIC: Record<string, string[]> = {
  'app.activity.status.': ['upcoming', 'active', 'finished'],
  'app.admin.actionDone.': ['confirm_email', 'resend_confirmation', 'send_password_reset', 'deactivate', 'reactivate', 'delete'],
  'app.docs.': ['step1', 'step2', 'step3', 'step4', 'step5'],
  'app.results.groupingHelp.': ['participant', 'legacy-results', 'legacy-details'],
  'app.roles.': ['user', 'supervisor'],
  'app.errors.': ['invalid_link', 'invalid_payload', 'rate_limited', 'not_found', 'forbidden', 'scientific_key_requires_confirmation', 'network',
    'invalid_credentials', 'email_not_confirmed', 'email_taken', 'weak_password', 'account_disabled', 'last_supervisor', 'science_config_locked',
    'user_has_activities', 'unknown'],
};

describe('application UI strings', () => {
  const used = new Set<string>();
  for (const f of files(SRC)) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/['"`](app\.[A-Za-z0-9_.-]+)['"`]/g)) used.add(m[1]!);
    for (const m of src.matchAll(/\bt\(\s*'([A-Za-z0-9_]+)'/g)) used.add(m[1]!);
  }

  it('every static app.* key used in the code exists in English', () => {
    const missing = [...used].filter((k) => k.startsWith('app.') && !k.endsWith('.') && !enKeys.has(k));
    expect(missing).toEqual([]);
  });

  it('every dynamic key family is complete', () => {
    for (const [prefix, values] of Object.entries(DYNAMIC)) for (const v of values) expect(enKeys.has(prefix + v), prefix + v).toBe(true);
  });

  it('every original (non app.*) key used by t() exists in the original English file', () => {
    const missing = [...used].filter((k) => !k.startsWith('app.') && !(k in enOriginal)
      // keys referenced through constants / instrument definitions or unknown placeholders
      && !['CATCH', 'NATGEN', 'GES', 'social_inclusion', 'gender_inequality'].includes(k));
    expect(missing).toEqual([]);
  });

  it('Catalan and Spanish have exactly the same keys as English', () => {
    const keys = (o: Record<string, unknown>) => Object.keys(flatten({ app: o })).sort();
    expect(keys(ca)).toEqual(keys(en));
    expect(keys(es)).toEqual(keys(en));
  });

  it('interpolation placeholders are preserved in translations', () => {
    const ph = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort().join(',');
    for (const [code, dict] of Object.entries({ ca, es })) {
      const flat = flatten({ app: dict });
      for (const [k, v] of Object.entries(flatEn)) expect({ code, k, ph: ph(flat[k] ?? '') }).toEqual({ code, k, ph: ph(v) });
    }
  });
});
