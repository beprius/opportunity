import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enOriginal from './locales/original/en.json';
import enApp from './locales/app/en.json';
import { DEFAULT_LANG, LANG_CODES, dirOf, isLang, type LangCode } from './languages';

/**
 * Translation layers (lowest → highest priority):
 *   1. app UI strings added by OPPORTUNITY 2.0 (`app.*`, src/i18n/locales/app/<lang>.json)
 *   2. supplementary translations of original keys that OPPORTUNITY 1.x lacked in a language
 *      (src/i18n/locales/supplement/<lang>.json; machine translations not validated by the research team, including
 *      the Catalan questionnaire items — decisions Q-08 and Q-12, docs/DECISIONS.md)
 *   3. original texts of OPPORTUNITY 1.x (src/i18n/locales/original/<lang>.json, verbatim, versioned, never edited)
 *   4. overrides edited by supervisors in /translations (database table translation_overrides)
 * Missing keys fall back to English, except questionnaire items (see questionnaireKeys.ts).
 */
const originalLoaders = import.meta.glob<{ default: Record<string, string> }>('./locales/original/*.json');
const appLoaders = import.meta.glob<{ default: Record<string, unknown> }>('./locales/app/*.json');
const supplementLoaders = import.meta.glob<{ default: Record<string, string> }>('./locales/supplement/*.json');

export const STORAGE_KEY = 'language';
const loaded = new Set<string>([DEFAULT_LANG]);
/** Pristine copies of each language bundle (original + app), used by the translations editor. */
const pristine: Record<string, Record<string, string>> = {};

export function flatten(obj: Record<string, unknown>, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') flatten(v as Record<string, unknown>, key, out);
    else if (typeof v === 'string') out[key] = v;
  }
  return out;
}

function storeBundle(lang: string, app: Record<string, unknown>, original: Record<string, string>, supplement: Record<string, string> = {}) {
  i18n.addResourceBundle(lang, 'translation', { app }, true, true);
  i18n.addResourceBundle(lang, 'translation', supplement, true, true);
  i18n.addResourceBundle(lang, 'translation', original, true, true);
  pristine[lang] = { ...flatten({ app }), ...supplement, ...original };
}

export function initialLanguage(): LangCode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isLang(stored)) return stored;
  } catch { /* storage unavailable */ }
  const nav = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : DEFAULT_LANG;
  return isLang(nav) ? nav : DEFAULT_LANG;
}

export async function ensureLanguage(lang: string): Promise<void> {
  if (loaded.has(lang) || !isLang(lang)) return;
  const [orig, app, sup] = await Promise.all([
    originalLoaders[`./locales/original/${lang}.json`]?.(),
    appLoaders[`./locales/app/${lang}.json`]?.(),
    supplementLoaders[`./locales/supplement/${lang}.json`]?.(),
  ]);
  // Original texts win over supplementary ones; empty original strings do not hide a supplement.
  const original = Object.fromEntries(Object.entries(orig?.default ?? {}).filter(([, v]) => typeof v === 'string' && v.trim() !== ''));
  storeBundle(lang, app?.default ?? {}, original, sup?.default ?? {});
  applyOverrides(lang);
  loaded.add(lang);
}

let overrides: { lang: string; key: string; value: string }[] = [];

function applyOverrides(lang?: string) {
  for (const o of overrides) {
    if (lang && o.lang !== lang) continue;
    if (!loaded.has(o.lang) && o.lang !== lang) continue;
    i18n.addResource(o.lang, 'translation', o.key, o.value, { silent: true });
  }
}

/** Installs translation overrides coming from the database. */
export function setOverrides(list: { lang: string; key: string; value: string }[]) {
  // Restore pristine values for keys that are no longer overridden.
  for (const o of overrides) {
    const base = pristine[o.lang]?.[o.key];
    if (loaded.has(o.lang) && !list.some((n) => n.lang === o.lang && n.key === o.key)) {
      if (base !== undefined) i18n.addResource(o.lang, 'translation', o.key, base, { silent: true });
      else i18n.addResource(o.lang, 'translation', o.key, '', { silent: true });
    }
  }
  overrides = list;
  applyOverrides();
  i18n.emit('languageChanged', i18n.language);
}

export function getOverrides() {
  return overrides;
}

export function pristineBundle(lang: string): Record<string, string> {
  return pristine[lang] ?? {};
}

/** Effective flat dictionary for a language (after overrides), without fallback. */
export function effectiveBundle(lang: string): Record<string, string> {
  const out = { ...pristineBundle(lang) };
  for (const o of overrides) if (o.lang === lang) out[o.key] = o.value;
  return out;
}

export async function changeLanguage(lang: string, persist = true): Promise<void> {
  const target = isLang(lang) ? lang : DEFAULT_LANG;
  await ensureLanguage(target);
  await i18n.changeLanguage(target);
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, target); } catch { /* ignore */ }
  }
}

export async function loadAllLanguages(): Promise<void> {
  await Promise.all(LANG_CODES.map(ensureLanguage));
}

function syncDocument(lang: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = dirOf(lang);
}

export async function initI18n(lang: string = initialLanguage()): Promise<typeof i18n> {
  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      lng: DEFAULT_LANG,
      fallbackLng: DEFAULT_LANG,
      supportedLngs: LANG_CODES,
      // Original keys are flat; app keys are nested under "app".
      keySeparator: '.',
      nsSeparator: false,
      interpolation: { escapeValue: false },
      returnEmptyString: false,
      resources: {},
      react: { useSuspense: false },
    });
    storeBundle(DEFAULT_LANG, enApp, enOriginal);
    i18n.on('languageChanged', syncDocument);
  }
  await changeLanguage(lang, false);
  syncDocument(i18n.language);
  return i18n;
}

export { i18n };
