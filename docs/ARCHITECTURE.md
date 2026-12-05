# Arquitectura

## 1. Visió general

```mermaid
flowchart LR
  P[Participant<br/>mòbil/QR] -->|HTTPS| GH[GitHub Pages<br/>SPA estàtica]
  R[Investigador / Supervisor] -->|HTTPS| GH
  GH -->|supabase-js + clau anon<br/>PostgREST / RPC| SB[(Supabase Postgres<br/>RLS)]
  GH -->|Auth PKCE| AUTH[Supabase Auth]
  GH -->|JWT usuari| EF[Edge Function<br/>admin-users]
  EF -->|service_role| SB
  AUTH -->|SMTP| MAIL[Correu]
```

- **Sense servidor propi:** el frontend és estàtic; la lògica sensible és a Postgres (RLS + RPC) i a una Edge Function.
- **Rutes amb hash** (`#/…`) perquè GitHub Pages no té reescriptura. `404.html` converteix URL amb camí
  (QR antics `…/q/<id>`) a `?p=<camí>`, que `src/lib/legacyRoute.ts` transforma en ruta hash.

## 2. Capes del frontend

```
features/* (pantalles)  →  features/queries.ts (TanStack Query)  →  data/* (repositoris)  →  lib/supabase.ts
           ↘ core/science, core/questionnaires (purs)                     ↘ data/mappers.ts (fila ↔ domini)
```

- **Regla d'arquitectura** (ESLint `no-restricted-imports`): només `src/data/**` i `src/lib/supabase.ts` poden importar
  `@supabase/supabase-js`. Les pantalles treballen amb tipus de `src/domain/types.ts`.
- `src/core/science` no depèn de React ni de Supabase: rep `ScienceResponse[]` i retorna resultats/taules.
- Errors normalitzats a `DataError` (`src/data/errors.ts`) amb codis traduïbles.

## 3. Portabilitat (canvi de proveïdor)

| Peça | Dependència de Supabase | Per substituir-la |
|---|---|---|
| `src/data/*Repository.ts` | Sí (supabase-js) | Reimplementar les mateixes signatures sobre una altra API (REST pròpia, Firebase…) |
| `src/auth/AuthProvider.tsx` | Indirecta (via `authRepository`) | Cap canvi si el repositori manté el contracte |
| `supabase/migrations/*.sql` | Postgres estàndard + objectes `auth.*`, rols `anon`/`authenticated` | Portable a qualsevol Postgres ≥ 15; cal emular `auth.uid()`/`auth.jwt()` (vegeu `tests/db/supabase-shim.sql`) |
| `supabase/functions/admin-users` | API d'administració d'Auth | Reescriure com a endpoint del nou backend |
| `src/core/*` | Cap | — |

Vegeu [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md).

## 4. Pla Free → Pro
Res del codi depèn del pla. En passar a Pro: còpies automàtiques/PITR, sense pausa per inactivitat, més quota de
correu i Edge Functions. Només cal canviar el pla al panell.

## 5. i18n
Tres capes, de menys a més prioritat: textos de l'aplicació (`src/i18n/locales/app/*.json`), textos originals
(`src/i18n/locales/original/*.json`, conservats literalment) i sobreescriptures de la BD (`translation_overrides`,
editades al panell). Un qüestionari només s'ofereix en un idioma si **tots** els textos d'instrument hi són
(per a les dues franges d'edat); la resta de textos d'interfície tornen a l'anglès.

## 6. Proves
| Nivell | Eina | Abast |
|---|---|---|
| Unitàries | Vitest + jsdom | ciència, i18n, fluxos del qüestionari, exportació, esquemes, rutes |
| BD | Vitest + `pg` sobre Postgres 16 | migracions, RLS per rol, RPC públiques, límits, auditoria |
| E2E | Playwright (escriptori + mòbil) | qüestionari complet, autenticació, pantalles privades amb Supabase simulat a nivell de xarxa |
