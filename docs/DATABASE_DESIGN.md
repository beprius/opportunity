# Disseny de la base de dades

Migracions versionades a `supabase/migrations/` (s'apliquen en ordre alfabètic):

| Fitxer | Contingut |
|---|---|
| `20260101000100_core_schema.sql` | Taules, restriccions, índexs, `updated_at` |
| `20260101000200_security_functions_rls.sql` | `is_supervisor`, `is_active_user`, `current_aal`, `can_access_activity`, triggers d'Auth → `profiles`, auditoria, RLS |
| `20260101000300_public_questionnaire_api.sql` | RPC públiques del qüestionari i límits de peticions |
| `20260101000400_management_api.sql` | Vistes, RPC de gestió i administració, `bootstrap_supervisor`, purga |
| `20260101000500_questionnaire_versions.sql` | Definicions versionades de CATCH/NATGEN/GES |
| `20260101000900_final_grants.sql` | Permisos finals (`grant execute` explícits) |

## Diagrama entitat-relació

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1:1"
  PROFILES ||--o{ ACTIVITIES : "owner_id"
  ACTIVITIES ||--o{ QUESTIONNAIRE_LINKS : "activity_id"
  ACTIVITIES ||--o{ PARTICIPANTS : "activity_id"
  ACTIVITIES ||--o{ RESPONSES : "activity_id"
  PARTICIPANTS ||--o{ RESPONSES : "participant_id"
  QUESTIONNAIRE_LINKS |o--o{ RESPONSES : "link_id"
  QUESTIONNAIRE_VERSIONS ||--o{ RESPONSES : "questionnaire_version (lògica)"
  PROFILES |o--o{ TRANSLATION_OVERRIDES : "updated_by"
  PROFILES |o--o{ TRANSLATION_HISTORY : "changed_by"
  PROFILES {
    uuid id PK
    text email
    text role "user|supervisor"
    bool validated
    bool is_active
    text legacy_id
  }
  ACTIVITIES {
    uuid id PK
    uuid owner_id FK
    text name
    text_array study_objects
    text study_type
    text context
    int sessions
    date start_date
    date end_date
  }
  PARTICIPANTS {
    uuid id PK
    uuid activity_id FK
    text code "4 caràcters"
    date birth_date
  }
  QUESTIONNAIRE_LINKS {
    uuid id PK
    uuid activity_id FK
    text kind "main|ges"
    text token UK
    bool is_active
  }
  RESPONSES {
    uuid id PK
    uuid activity_id FK
    uuid participant_id FK
    timestamptz submitted_at
    smallint_array ges
    smallint_array catch
    smallint_array natgen
    text questionnaire_version
    uuid client_submission_id UK
  }
```

Taules auxiliars sense relacions rellevants: `app_settings` (una sola fila), `audit_logs`, `rate_limits`.

## Decisions de disseny

1. **Participant explícit.** L'original no tenia entitat participant; la 2.0 en crea una per activitat
   (`unique(activity_id, code, birth_date)`). Permet l'agrupació exacta sense canviar les regles originals.
2. **Arrays d'enters** per a les respostes, amb validació de longitud i rang (`valid_answer_array`). Mantenen la
   correspondència 1:1 amb l'original i simplifiquen la migració.
3. **Enllaços com a tokens** independents de l'id de l'activitat; un sol enllaç actiu per tipus (índex parcial);
   regenerar = revocar + crear.
4. **`legacy_id`** a perfils, activitats i respostes per a una migració futura traçable i idempotent; les rutes
   `q/<ObjectId>` antigues es resolen amb `resolve_legacy_link` si `legacy_links_enabled`.
5. **Esborrats:** activitat → cascada a enllaços, participants i respostes; perfil → `restrict` si té activitats.
6. **Vistes amb `security_invoker`** (`activity_overview`, `response_details`) perquè hi apliqui l'RLS de qui consulta.
7. **Cap accés directe d'`anon`** a cap taula: només RPC concretes.

## Polítiques RLS (resum)

| Taula | `user` | `supervisor` | `anon` |
|---|---|---|---|
| `profiles` | llegir/editar el seu (sense canviar rol ni estat) | tot via RPC | — |
| `activities` | CRUD de les seves | CRUD de totes | — |
| `questionnaire_links` | llegir de les seves; canvis via RPC | igual a totes | — (via RPC) |
| `participants`, `responses` | llegir/esborrar de les seves; editar via `update_response` | totes | — (via `submit_response`) |
| `translation_overrides` | llegir | escriure via `set_translation` | llegir |
| `translation_history`, `audit_logs`, `app_settings` (escriptura) | — | llegir / RPC | — |

La llista exacta és a `20260101000200_security_functions_rls.sql` i està provada a `tests/db/rls.test.ts`.

Diccionari complet: [DATA_DICTIONARY.md](DATA_DICTIONARY.md).
