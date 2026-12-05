import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from './locales/app/en.json';
import enOriginal from './locales/original/en.json';
import { flatten } from './index';

const LOCALES = join(__dirname, 'locales');
const readJson = (p: string): Record<string, unknown> => JSON.parse(readFileSync(p, 'utf8')) as Record<string, unknown>;
const langsIn = (dir: string) => readdirSync(join(LOCALES, dir)).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));
const APP_LANGS = langsIn('app').filter((l) => l !== 'en');
const SUPPLEMENT_LANGS = langsIn('supplement');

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

  it('every language has all English keys, with the plural forms that language needs', () => {
    const enBase = Object.keys(flatEn);
    const families = new Set(enBase.filter((k) => /_(one|other)$/.test(k)).map(base));
    for (const lang of APP_LANGS) {
      const cats = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
      const expected = [...new Set(enBase.map(base))].flatMap((k) => (families.has(k) ? cats.map((c) => `${k}_${c}`) : [k])).sort();
      const actual = Object.keys(flatten({ app: readJson(join(LOCALES, 'app', `${lang}.json`)) })).sort();
      expect({ lang, keys: actual }).toEqual({ lang, keys: expected });
    }
  });

  it('interpolation placeholders and markup are preserved in translations', () => {
    const ph = (s: string) => (s.match(/\{\{\w+\}\}|<\/?link>/g) ?? []).sort().join(',');
    for (const lang of APP_LANGS) {
      const flat = flatten({ app: readJson(join(LOCALES, 'app', `${lang}.json`)) });
      for (const [k, v] of Object.entries(flatEn)) {
        const variants = Object.keys(flat).filter((fk) => base(fk) === base(k));
        // Plural forms such as "one" may legitimately omit {{count}} ("Activity deleted.").
        const required = ph(v).split(',').filter((p) => p && !(p === '{{count}}' && base(k) !== k));
        for (const fk of variants) for (const p of required) expect({ lang, fk, has: (flat[fk] ?? '').includes(p) }).toEqual({ lang, fk, has: true });
      }
    }
  });

  it('supplement files only fill texts that exist in English and are missing in that language\'s original file', () => {
    for (const lang of SUPPLEMENT_LANGS) {
      const sup = readJson(join(LOCALES, 'supplement', `${lang}.json`));
      const orig = readJson(join(LOCALES, 'original', `${lang}.json`));
      for (const [k, v] of Object.entries(sup)) {
        const inOriginal = typeof orig[k] === 'string' && (orig[k] as string).trim() !== '';
        expect({ lang, k, known: k in enOriginal, inOriginal, string: typeof v === 'string' && v.trim() !== '' })
          .toEqual({ lang, k, known: true, inOriginal: false, string: true });
      }
    }
  });
});
