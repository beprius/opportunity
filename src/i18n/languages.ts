/** Languages supported by OPPORTUNITY. Order = original questionnaire selector order, then ca. */
export const LANGUAGES = [
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'ca', nativeName: 'Català', englishName: 'Catalan', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', dir: 'ltr' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', dir: 'ltr' },
  { code: 'hr', nativeName: 'Hrvatski', englishName: 'Croatian', dir: 'ltr' },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
] as const;

export type LangCode = (typeof LANGUAGES)[number]['code'];
export const LANG_CODES = LANGUAGES.map((l) => l.code) as LangCode[];
export const DEFAULT_LANG: LangCode = 'en';

/** Languages offered by the original questionnaire selector (ca had no questionnaire items). */
export const LEGACY_QUESTIONNAIRE_LANGS: LangCode[] = ['en', 'hr', 'pt', 'es', 'ar', 'fr', 'pl', 'ru', 'it'];

export const isLang = (v: unknown): v is LangCode => typeof v === 'string' && (LANG_CODES as string[]).includes(v);
export const langMeta = (code: string) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
export const dirOf = (code: string) => langMeta(code).dir;
