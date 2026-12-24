# Manteniment

## 1. Noves migracions
1. Creeu un fitxer nou (mai modifiqueu una migració ja aplicada):
   ```bash
   npx supabase migration new descripcio_curta
   ```
2. Escriviu-hi SQL idempotent quan sigui possible. Qualsevol taula nova: `enable row level security`, polítiques
   explícites i `grant` mínims (els privilegis per defecte per a `anon`/`authenticated` estan revocats).
3. Afegiu proves a `tests/db/` i executeu-les en local (`tests/db/README.md`).
4. Obriu un pull request: la CI aplica totes les migracions sobre Postgres 16 i executa les proves.
5. Després del merge: `npx supabase db push` o workflow **Deploy Supabase** (primer `dry_run`).

## 2. Edge Functions
Codi a `supabase/functions/<nom>/index.ts`. Desplegament:
```bash
npx supabase functions deploy <nom> --project-ref <PROJECT_REF>
```
Secrets nous: `npx supabase secrets set NOM=valor` (mai al repositori). Registreu-la també al workflow
`supabase-deploy.yml`.

## 3. Frontend
Cada push a `main` publica a Pages. Proves locals abans de pujar:
```bash
npm run typecheck && npm run lint && npm test && npm run build
```

## 4. Dependències
Dependabot (si s'activa) obrirà PR. Revisió mensual:
```bash
npm outdated
```
```bash
npm audit --omit=dev
```

## 5. Traduccions
- Correccions de textos: editor de traduccions (desa a la BD amb historial).
- Per incorporar-les al codi font: exporteu les sobreescriptures (`select * from translation_overrides`) i
  integreu-les a `src/i18n/locales/*`. Executeu `npm run i18n:check -- --write` per actualitzar `I18N_REPORT.md`.
- Textos d'instruments: **només** amb validació científica; publiqueu una nova versió a `questionnaire_versions`.

## 6. Canvis científics
Vegeu SCIENTIFIC_VALIDATION §10. Tot canvi de fórmula: funció a `src/core/science`, prova amb exemple numèric,
entrada a DECISIONS.md i estat a FEATURE_PARITY.md.

## 7. Tasques periòdiques
| Freqüència | Tasca |
|---|---|
| Setmanal | Còpia lògica (pla Free) |
| Mensual | Revisió d'auditoria, usuaris inactius, `npm audit` |
| Trimestral | Revisió de la configuració d'Auth i SMTP; rotació del token de la CLI |
| Semestral | Prova de restauració; purga segons retenció (simulació primer) |

## 8. Pla Free: pausa per inactivitat
Els projectes Free es pausen després d'un període sense activitat. Si passa, reactiveu-lo des del panell
(*Restore project*); les dades es conserven. Per evitar-ho de manera definitiva cal el pla Pro (consulteu-ho).

El flux de treball **Supabase keep-alive** (`.github/workflows/supabase-keepalive.yml`) fa cada 3 dies una consulta
mínima de només lectura amb la clau pública (la llista de versions dels qüestionaris) perquè el projecte no es consideri
inactiu. No fa servir cap secret ni modifica dades; es pot executar a mà des d'*Actions → Supabase keep-alive → Run
workflow*. Supabase no garanteix que aquesta consulta compti com a activitat suficient: si mai arriba un avís de pausa,
reactiveu el projecte igualment. GitHub desactiva els fluxos programats d'un repositori sense cap canvi durant 60 dies;
en aquest cas envia un correu i es tornen a activar des de la pestanya *Actions*.
