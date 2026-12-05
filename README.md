# OPPORTUNITY 2.0

Reimplementació de l'aplicació de recerca **OPPORTUNITY** (projecte Erasmus+) per a la recollida de qüestionaris
CATCH (inclusió social), NATGEN (igualtat de gènere) i GES (emocions) en activitats de jocs tradicionals i esport,
i per a l'anàlisi PRE/POST dels resultats.

| Capa | Tecnologia |
|---|---|
| Frontend | React 19 + TypeScript estricte + Vite + Tailwind CSS 4 (SPA amb `HashRouter`, publicada a GitHub Pages) |
| Formularis | React Hook Form + Zod |
| Dades remotes | TanStack Query sobre repositoris (`src/data/*`) |
| Backend | Supabase (Postgres + Auth + RLS + RPC + Edge Functions), regió Frankfurt (`eu-central-1`) |
| Ciència | Mòdul independent del proveïdor (`src/core/science`) amb proves numèriques |
| i18n | i18next, 10 idiomes (en per defecte, ca, es, fr, it, pt, hr, pl, ru, ar amb RTL) i editor de traduccions a la BD |
| Exportació | XLSX / CSV (amb neutralització d'injecció de fórmules), PDF (jsPDF), QR (PNG/SVG/impressió) |
| Proves | Vitest (unitàries i de BD sobre Postgres 16), Playwright (e2e escriptori + mòbil) |

## Inici ràpid (desenvolupament local)

```bash
npm ci
```

```bash
cp .env.example .env.local   # i omple VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY i VITE_PUBLIC_SITE_URL
```

```bash
npm run dev
```

Sense un projecte Supabase l'aplicació mostra una pantalla d'error de configuració (no simula dades).
Per treballar contra un Supabase local vegeu [docs/DEPLOYMENT.md §9](docs/DEPLOYMENT.md).

## Ordres

| Ordre | Què fa |
|---|---|
| `npm run dev` | Servidor de desenvolupament |
| `npm run build` | Typecheck + build de producció a `dist/` (inclou `404.html` per a GitHub Pages) |
| `npm run typecheck` / `npm run lint` | Comprovacions estàtiques (inclosa la regla d'arquitectura: només `src/data` parla amb Supabase) |
| `npm test` | Proves unitàries (mòdul científic, i18n, fluxos, exportació…) |
| `npm run test:db` | Proves de migracions, RLS i API sobre Postgres (vegeu `tests/db/README.md`) |
| `npm run test:e2e` | Proves extrem a extrem amb Supabase simulat a nivell de xarxa |
| `npm run i18n:check` | Informe de completesa de traduccions (`--write` actualitza `docs/I18N_REPORT.md`) |

## Estructura

```
src/
  core/science        càlculs científics purs (sense dependències de proveïdor)
  core/questionnaires definició versionada dels instruments i variants
  data/               repositoris: ÚNIC lloc que importa supabase-js
  domain/             tipus de domini
  features/           pantalles (auth, activities, questionnaire, results, admin, translations, profile, public)
  components/ui       components accessibles reutilitzables
  i18n/               càrrega en capes: textos de l'app < textos originals < sobreescriptures de la BD
supabase/
  migrations/         migracions SQL versionades (esquema, RLS, RPC)
  functions/          Edge Functions (admin-users)
  templates/          plantilles de correu d'Auth
  seed.sql            dades SINTÈTIQUES de demostració
tests/db, tests/e2e   proves de base de dades i extrem a extrem
docs/                 documentació (en català)
```

## Documentació

| Document | Contingut |
|---|---|
| [LEGACY_ANALYSIS](docs/LEGACY_ANALYSIS.md) | Anàlisi de l'aplicació original |
| [REQUIREMENTS](docs/REQUIREMENTS.md) | Requisits funcionals i no funcionals |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Arquitectura i portabilitat |
| [DATABASE_DESIGN](docs/DATABASE_DESIGN.md) / [DATA_DICTIONARY](docs/DATA_DICTIONARY.md) | Model de dades |
| [FEATURE_PARITY](docs/FEATURE_PARITY.md) | Matriu de paritat funcional |
| [SCIENTIFIC_VALIDATION](docs/SCIENTIFIC_VALIDATION.md) | Fórmules, discrepàncies i decisions pendents |
| [SECURITY](docs/SECURITY.md) | Seguretat, RGPD i llista per al DPD |
| [IMPLEMENTATION_PLAN](docs/IMPLEMENTATION_PLAN.md) | Pla i estat d'implementació |
| [DECISIONS](docs/DECISIONS.md) | Registre de decisions i preguntes obertes |
| [DEPLOYMENT](docs/DEPLOYMENT.md) | **Posada en marxa pas a pas (GitHub + Supabase)** |
| [BACKUP_RESTORE](docs/BACKUP_RESTORE.md) | Còpies de seguretat i restauració |
| [USER_MANUAL](docs/USER_MANUAL.md) / [ADMIN_MANUAL](docs/ADMIN_MANUAL.md) | Manuals d'usuari i de supervisor |
| [MAINTENANCE](docs/MAINTENANCE.md) | Manteniment, noves migracions i funcions |
| [MIGRATION_GUIDE](docs/MIGRATION_GUIDE.md) | Migració futura de proveïdor i de dades 1.x |

## Seguretat en una línia

El frontend només conté la clau **anon/publishable** (pública per disseny; tot està protegit per RLS).
Cap clau `service_role`, contrasenya de BD, secret SMTP ni token privilegiat ha d'entrar mai al repositori
ni a les variables `VITE_*`. Vegeu [docs/SECURITY.md](docs/SECURITY.md).

## Dades

El repositori conté **només dades sintètiques**. No s'ha migrat cap dada real de l'aplicació original.

## Llicència i finançament

Cofinançat pel programa Erasmus+ de la Unió Europea. Llicència: pendent de definir pel consorci del projecte.
