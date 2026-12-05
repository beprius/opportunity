#!/usr/bin/env node
// Translation coverage report (original texts + supplement + new interface texts). Usage: npm run i18n:check [-- --write]
// --write updates docs/I18N_REPORT.md. Exit code is always 0: missing texts fall back to English (except
// questionnaire content, which is checked by src/i18n/questionnaireKeys.test.ts).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['en', 'ca', 'es', 'fr', 'it', 'pt', 'hr', 'pl', 'ru', 'ar'];
const read = (p) => { try { return JSON.parse(readFileSync(join(root, p), 'utf8')); } catch { return {}; } };
const flatten = (o, pre = '', out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    const key = pre ? `${pre}.${k}` : k;
    if (v && typeof v === 'object') flatten(v, key, out); else out[key] = v;
  }
  return out;
};
const ITEM = /^(YOUNG_)?(CATCH|NATGEN)_\d+(_games)?$/;

// Same rule as isScientificKey (TranslationsPage.tsx) and public.is_scientific_translation_key (SQL).
const SCIENTIFIC_EXTRA = new Set(['GES_JOY', 'GES_REJECTION', 'GES_SADNESS', 'GES_ANGER', 'GES_FEAR', 'GES_instructions', 'GES_instructions2',
  'catch_intro', 'catch_intro2', 'natgen_intro', 'natgen_intro2', 'ges_observations', 'lang_satisfaction',
  'satisfaction_1', 'satisfaction_2', 'satisfaction_3', 'satisfaction_4', 'satisfaction_5', 'identification_info',
  'strongly_disagree', 'disagree', 'cant_decide', 'agree', 'strongly_agree', 'gender', 'male', 'female', 'non_binary', 'birth_country', 'father_country', 'mother_country', 'mother_tongue']);
const isScientific = (k) => ITEM.test(k) || SCIENTIFIC_EXTRA.has(k);

const enOrig = read('src/i18n/locales/original/en.json');
const enApp = flatten(read('src/i18n/locales/app/en.json'));
const base = (k) => k.replace(/_(zero|one|two|few|many|other)$/, '');
const enAppBase = [...new Set(Object.keys(enApp).map(base))];
const rows = [];
const sciSupplied = [];
const details = [];
for (const l of LANGS) {
  const o = read(`src/i18n/locales/original/${l}.json`);
  const s = read(`src/i18n/locales/supplement/${l}.json`);
  const a = flatten(read(`src/i18n/locales/app/${l}.json`));
  const has = (d, k) => typeof d[k] === 'string' && d[k].trim() !== '';
  const missO = Object.keys(enOrig).filter((k) => !has(o, k));
  const supplied = missO.filter((k) => has(s, k));
  const stillMissing = missO.filter((k) => !has(s, k));
  const appKeys = new Set(Object.keys(a).map(base));
  const missA = enAppBase.filter((k) => !appKeys.has(k));
  const items = stillMissing.filter((k) => ITEM.test(k)).length;
  const total = Object.keys(enOrig).length;
  rows.push(`| ${l} | ${total - missO.length}/${total} | ${supplied.length} | ${stillMissing.length} | ${items} | ${enAppBase.length - missA.length}/${enAppBase.length} |`);
  const other = stillMissing.filter((k) => !ITEM.test(k));
  if (stillMissing.length) details.push(`### ${l}\n\nTextos sense traducció (${stillMissing.length}; es mostren en anglès): ${other.map((k) => `\`${k}\``).join(', ')}${items ? `${other.length ? ' + ' : ''}${items} ítems de qüestionari` : ''}\n`);
  const sci = supplied.filter(isScientific);
  if (sci.length) sciSupplied.push(`| ${l} | ${sci.length} |`);
}
const md = `# Informe de cobertura de traduccions

Generat amb \`npm run i18n:check -- --write\`. Els textos que falten es mostren en anglès a la interfície.
Un idioma només s'ofereix als participants del qüestionari si existeix tot el contingut dels instruments (vegeu \`src/i18n/questionnaireKeys.ts\`).

Capes (de menys a més prioritat): textos nous de la interfície (\`app.*\`), suplement (traducció automàtica dels textos
originals que faltaven, \`src/i18n/locales/supplement\`), textos originals (literals) i modificacions fetes des de la
pantalla Traduccions.

Els textos nous de la interfície i el suplement s'han traduït automàticament, sense revisió (decisió Q-08). Això inclou
els textos dels instruments científics del qüestionari en català i \`ges_observations\` en it, pt, hr, pl, ru i ar
(decisió Q-12): **no estan validats per l'equip de recerca**.
Es poden corregir des de la pantalla Traduccions sense tornar a desplegar.

| Idioma | Textos originals | Afegits pel suplement | Encara falten | Dels quals ítems de qüestionari | Textos nous de la interfície |
|---|---|---|---|---|---|
${rows.join('\n')}

${details.join('\n')}
## Textos científics traduïts automàticament (no validats)

| Idioma | Textos |
|---|---|
${sciSupplied.join('\n')}
`;
console.log(md);
if (process.argv.includes('--write')) writeFileSync(join(root, 'docs/I18N_REPORT.md'), md);
