# Diccionari de dades

Correspondència amb l'original entre parèntesis. Tipus PostgreSQL.

## profiles (User)
| Camp | Tipus | Descripció |
|---|---|---|
| id | uuid PK → auth.users | Identificador d'Auth |
| email | text | Còpia del correu d'Auth (sincronitzada per trigger) |
| name, surname, organization | text | Dades de l'investigador (≤ 120 / 120 / 200) |
| role | text | `user` \| `supervisor` (original `role`) |
| validated | bool | Reflex de `email_confirmed_at` |
| is_active | bool | Compte actiu (desactivació en lloc d'esborrat) |
| legacy_id | text únic | ObjectId 1.x (migració) |
| created_at, updated_at | timestamptz | |

## activities (Activity)
| Camp | Tipus | Descripció |
|---|---|---|
| id | uuid PK | |
| owner_id | uuid → profiles | Investigador propietari (`user`) |
| name, school, country, region, location | text | Dades de l'activitat |
| study_objects | text[] | Subconjunt de `social_inclusion` (CATCH), `gender_inequality` (NATGEN), `GES` (`studyObject`) |
| study_type | text | `traditional` \| `sport` (`studyType`) |
| context | text | `session_or_game` \| `didactic` \| `festival` \| `championship` |
| characteristics, other | text | Lliures (≤ 4000) |
| has_disabled_participants | bool | (`disabled`) |
| start_date, end_date | date | |
| activity_type | smallint | Conservat de l'original, no usat |
| sessions | int 1..100 | Sessions GES (1 si el context no és `didactic`) |
| planned_participants | int | (`participants`) |
| legacy_id | text únic | |

## participants (implícit a l'original)
| Camp | Tipus | Descripció |
|---|---|---|
| activity_id | uuid → activities | |
| code | text(4) minúscules | (`identifier`) |
| birth_date | date | (`birthDate`, vegeu D-07) |

## questionnaire_links
| Camp | Tipus | Descripció |
|---|---|---|
| kind | text | `main` (CATCH/NATGEN) \| `ges` |
| token | text únic | 32 hex aleatoris; URL `#/q/<token>` |
| is_active, revoked_at | bool, timestamptz | Revocació |

## responses (Response)
| Camp | Tipus | Descripció |
|---|---|---|
| activity_id, participant_id, link_id | uuid | |
| submitted_at | timestamptz | (`createdAt`); base de l'ordre PRE/POST |
| lang | text | Idioma del qüestionari |
| first_time | bool | (`firstTime`) |
| gender | text | `male`, `female`, `nonbinary`, `non_binary` (vegeu Q-06) |
| birth_country, father_birth_country, mother_birth_country, mother_tongue | text | |
| difficulty | smallint 0..4 | |
| ges | smallint[5] 1..7 | Alegria, rebuig, tristesa, ira, por |
| ges_observations | text | |
| catch | smallint[19] 0..4 | |
| natgen | smallint[15] 0..4 | |
| item_variant | text | `young-sport`, `young-games`, `adult-sport`, `adult-games` |
| questionnaire_version | text | `OPP-1.0.0` |
| i18n_revision | bigint | Revisió de traduccions vigent en respondre |
| client_submission_id | uuid únic | Idempotència |
| declared_phase, declared_session | text, int | Informatius (D-08) |
| source | text | `questionnaire` \| `legacy_import` \| `manual` |

Almenys un de `ges`, `catch`, `natgen` ha de ser no nul.

## questionnaire_versions
`id` (`CATCH@1.0.0`), `instrument`, `version`, `item_count`, `min_code`, `max_code`, `definition` (jsonb amb
dimensions, ítems invertits i estat de validació), `released_at`.

## translation_overrides / translation_history
Sobreescriptures (`lang`, `key`, `value`, `updated_by`) i historial (`old_value`, `new_value`, `is_scientific`,
`changed_by`, `changed_at`). Les claus d'ítems d'instrument són "científiques" (`is_scientific_translation_key`) i
exigeixen confirmació explícita.

## app_settings (una fila)
| Camp | Defecte | Descripció |
|---|---|---|
| require_supervisor_mfa | true | Exigir AAL2 per a funcions de supervisor |
| legacy_links_enabled | true | Acceptar enllaços `q/<ObjectId>` de la 1.x |
| submissions_per_minute_link | 120 | Límit per enllaç |
| submissions_per_minute_ip | 30 | Límit per IP (hash) |
| response_retention_months | null | Purga de respostes (≥ 12 o sense purga) |
| audit_retention_months | null | Purga d'auditoria |
| i18n_revision | 0 | S'incrementa a cada canvi de traducció |

## audit_logs
`occurred_at`, `actor_id`, `actor_role`, `action`, `entity`, `entity_id`, `activity_id`, `details` (jsonb).

## rate_limits
`bucket` (`<tipus>:link:<uuid>` o `<tipus>:ip:<md5>`), `window_start` (minut), `hits`. Files > 1 h s'esborren.

## Columnes d'exportació
Vegeu `src/core/science/dictionary.ts` (s'inclou com a full *Dictionary* a l'XLSX) i
[SCIENTIFIC_VALIDATION §5 i §8](SCIENTIFIC_VALIDATION.md).
