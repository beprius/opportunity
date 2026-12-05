# Anàlisi de l'aplicació original (OPPORTUNITY 1.x)

> Font: `InefBack-master.zip` i `InefFront-master.zip`, analitzats en local i **només en lectura**. No s'ha executat
> cap configuració original, no s'ha accedit a cap base de dades real i no s'ha copiat cap credencial.
> Les referències `fitxer:línia` són relatives a l'arrel de cada repositori original.

## 1. Pila tecnològica

| Part | Tecnologia |
|---|---|
| Backend (`InefBack`) | Node.js, Express 4.17, Mongoose 5.10 (MongoDB), Passport 0.4, `jsonwebtoken` 8, `express-jwt` 6, Nodemailer, `multer`, `cors` |
| Frontend (`InefFront`) | Angular 17.3, Angular Material, `ngx-translate`, Chart.js 4 + `ng2-charts`, jsPDF 2.5.1, `xlsx` 0.18.5, `angularx-qrcode` |
| Traduccions | `src/assets/i18n/{ar,ca,en,es,fr,hr,it,pl,pt,ru}.json` (claus planes) |
| Desplegament | El backend serveix el build d'Angular (`routes.js`: `router.get('*')` → `public/index.html`) |

## 2. Model de dades (MongoDB)

| Col·lecció | Camps principals | Observacions |
|---|---|---|
| `User` (`api/models/User.js`) | email, name, surname, organization, hash/salt, role, validated | Contrasenya amb PBKDF2 propi; JWT signat amb un secret de configuració |
| `Activity` (`api/models/Activity.js`) | name, school, country, region, location, studyObject[], studyType, context, characteristics, other, disabled, startDate, endDate, activityType, sessions, participants, user | `activityType` no s'usa a la UI |
| `Response` (`api/models/Response.js`) | identifier, birthDate (`Date`), gender, lang, firstTime, birthCountry, fatherBirthCountry, motherBirthCountry, motherTongue, GES[], gesObservations, CATCH[], NATGEN[], difficulty, activity, timestamps | No hi ha entitat participant: s'identifica per `identifier` + `birthDate` |
| `MasterPass` (`api/models/MasterPass.js`) | contrasenya mestra | Usada per restringir el registre; **s'elimina** a la 2.0 |
| `genders.js` | `Male: 'M', Female: 'F'` | No coincideix amb els valors realment desats (`male`, `female`, `nonbinary`, `non_binary`) |

## 3. API REST (`api/routes/routes.js`)

| Mètode i ruta | Autenticació efectiva | Funció |
|---|---|---|
| `PUT /masterPass` | **cap** | Canvia la contrasenya mestra |
| `POST /signup`, `POST /login` | — | Registre (envia correu de validació) i inici de sessió |
| `DELETE /user/:id` | **cap** | Esborra un usuari |
| `GET /user`, `GET /user/all` | JWT | Perfil propi / tots els usuaris |
| `PUT /user`, `PUT /userAdmin` | JWT verificat dins del controlador | Edició de perfil / edició d'administrador |
| `POST /validate` | **cap** | Valida el compte amb l'ObjectId de l'usuari (enllaç endevinable) |
| `GET /activities/all`, `GET /activities/user`, `GET /activities/:id` | **cap** | Llistats i detall d'activitats |
| `POST /activities`, `DELETE /activities/:id` | **cap** | Crear / esborrar activitat |
| `PUT /activitiesAdmin` | JWT dins del controlador | Edició d'administrador |
| `POST /responses` | públic (qüestionari) | Desa una resposta |
| `GET /responses/answered` | públic | Indica si un `identifier`+data ja ha respost (sense límit de peticions) |
| `GET /responses/:id`, `PUT /responses/:id`, `DELETE /responses/:id`, `DELETE /responses/:id/all` | **cap** | Llegeix / edita / esborra respostes |
| `POST /translations` | **cap** | Sobreescriu fitxers de traducció |

## 4. Rutes del frontend (`src/app/app-routing.module.ts`)

`''` (inici), `login`, `welcome`, `activity/new`, `activity/:activityId`, `result/:activityId`, `validate`,
`validate/:userId`, `q/:questionnaireId`, `q/:questionnaireId/s` (GES), `sidebar`, `profile`, `documentation`,
`activities`, `results`, `terms`, `thanks`, `translations`, `admin` (amb `AdminGuard`).
Totes es mantenen a la 2.0 (vegeu [FEATURE_PARITY](FEATURE_PARITY.md)).

## 5. Fluxos funcionals

1. **Registre** amb contrasenya mestra → correu amb enllaç `…/validate/<ObjectId>` → validació.
2. **Activitat**: assistent en 3 passos (dades, objecte d'estudi, confirmació); genera QR principal
   (`/q/<id>`, CATCH/NATGEN) i, si s'estudia GES, QR secundari (`/q/<id>/s`).
3. **Qüestionari** (participant sense compte): idioma → identificació (codi de 4 caràcters + data de naixement) →
   dades personals (primera vegada) → ítems CATCH/NATGEN o GES → dificultat → gràcies.
   La variant d'ítems depèn de l'edat (≤ 17 → `YOUNG_`) i del tipus d'estudi (`traditional` → `_games`).
4. **Detall d'activitat** (`details.component.ts`): taula de respostes amb etiquetes PRE/POST/sessió,
   emparellament "OK / NOT OK", edició i esborrat de respostes, exportació CSV/XLSX.
5. **Resultats** (`result-details.component.ts`): gràfiques PRE/POST per dimensió i informe PDF.
6. **Exportació múltiple** (`activity-list.component.ts`, `main-screen.component.ts`).
7. **Administració**: usuaris, activitats, contrasenya mestra. **Traduccions**: editor que desa al servidor.

## 6. Vulnerabilitats i problemes detectats

| # | Problema | Ubicació | Tractament a la 2.0 |
|---|---|---|---|
| V-01 | Credencials SMTP (compte i contrasenya d'aplicació) escrites en clar al codi | `api/controllers/userController.js:8-16` | No copiades. SMTP configurat només al panell de Supabase. **Cal revocar la contrasenya d'aplicació exposada.** |
| V-02 | Secret JWT per defecte escrit al codi quan `NODE_ENV` no és producció | `api/config/index.js` | Supabase Auth (claus gestionades pel proveïdor) |
| V-03 | La majoria d'endpoints de lectura/escriptura no exigeixen autenticació (activitats, respostes, usuaris, traduccions, contrasenya mestra) | `api/routes/routes.js` | RLS a totes les taules + RPC `security definer` amb comprovació de rol |
| V-04 | Enllaç de validació = ObjectId de l'usuari (predictible, no caduca) | `userController.js` (`/validate`) | Confirmació d'Auth amb `token_hash` d'un sol ús i caducitat |
| V-05 | Contrasenya mestra compartida | `MasterPass` | Eliminada; registre amb verificació de correu i rol assignat per supervisor |
| V-06 | `cors()` sense restricció d'origen | `app.js:78` | PostgREST amb clau anon + RLS; Edge Function amb `ALLOWED_ORIGINS` |
| V-07 | Sense limitació de peticions a `POST /responses` i `GET /responses/answered` (enumeració de participants) | `responseController.js:5,121` | `hit_rate_limit` per enllaç i per IP (hash), configurable |
| V-08 | Sense protecció d'enviaments duplicats | `responseController.js:5` | `client_submission_id` únic + reintent idempotent |
| V-09 | Exportació CSV sense escapar `;`, cometes ni fórmules | `details.component.ts:423` | Cometes RFC 4180 i neutralització de fórmules (`=`, `+`, `-`, `@`, tab, CR) |
| V-10 | Sense registre d'auditoria | — | `audit_logs` amb triggers i accions d'administració |
| V-11 | Sense MFA | — | TOTP per a supervisors (configurable, activat per defecte) |
| V-12 | Respostes prèvies consultables pel participant via API | `GET /responses/:id` sense auth | Cap lectura pública de respostes; `check_participant` només retorna sí/no amb límit |

## 7. Errors funcionals detectats (no científics)

- En tornar enrere al qüestionari no es recalcula la variant d'edat (`YOUNG_`) si es canvia la data → corregit.
- El modal d'edició de respostes desplaçava GES +1 i ignorava el canvi de codi → corregit (vegeu SCIENTIFIC_VALIDATION §6).
- La pàgina `documentation` era buida → s'hi ha afegit contingut descriptiu (modificació justificada).

Les discrepàncies que afecten resultats científics **no s'han corregit unilateralment**: vegeu
[SCIENTIFIC_VALIDATION.md](SCIENTIFIC_VALIDATION.md).
