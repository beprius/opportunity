# Posada en marxa pas a pas (GitHub + Supabase)

Aquesta guia suposa que **no hi ha res configurat**. Temps estimat: 1–2 hores. Cost: 0 € (Supabase Free + GitHub
Pages en un repositori públic; per a un repositori privat Pages requereix un pla de pagament de GitHub — consulteu-ho
abans).

Valors que anireu anotant (en un gestor de contrasenyes, **mai** al repositori):

| Nom | Exemple | Secret? |
|---|---|---|
| `PROJECT_REF` | `abcdefghijklmnopqrst` | No |
| Project URL | `https://abcdefghijklmnopqrst.supabase.co` | No |
| Clau anon / publishable | `eyJ…` o `sb_publishable_…` | No (pública) |
| Clau service_role / secret | — | **Sí: no la copieu enlloc** |
| Contrasenya de la BD | — | **Sí** |
| URL pública | `https://<usuari>.github.io/opportunity/` | No |

---

## 1. Repositori GitHub

1. Creeu un repositori nou (p. ex. `opportunity`) **sense** README.
2. Pugeu-hi el contingut d'aquest projecte (no hi pugeu mai els repositoris originals ni cap `.env`):
   ```bash
   git init -b main
   ```
   ```bash
   git add . && git commit -m "OPPORTUNITY 2.0"
   ```
   ```bash
   git remote add origin https://github.com/<usuari>/opportunity.git
   ```
   ```bash
   git push -u origin main
   ```
3. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
4. **Settings → Branches:** protegiu `main` (pull request obligatori, checks de CI obligatoris).
5. **Settings → Code security:** activeu Dependabot alerts i secret scanning.

## 2. Projecte Supabase

1. Creeu un compte a supabase.com i activeu-hi **MFA** (Account → Security).
2. **New project:** nom `opportunity`, regió **Central EU (Frankfurt)**, pla Free, contrasenya de BD forta
   (deseu-la al gestor de contrasenyes).
3. **Project Settings → API:** anoteu *Project URL* i la clau **anon / publishable**.
   La clau *service_role / secret* **no s'ha de copiar enlloc**: Supabase la injecta sola a les Edge Functions.

## 3. Base de dades (migracions)

Opció A — **Supabase CLI des del vostre ordinador** (recomanada):
```bash
npx supabase login
```
```bash
npx supabase link --project-ref <PROJECT_REF>
```
```bash
npx supabase db push
```
Opció B — **GitHub Actions** (workflow *Deploy Supabase*): vegeu §7.

Opció C — **SQL Editor** del panell: executeu, **en ordre**, cada fitxer de `supabase/migrations/`.

> No executeu mai `supabase/seed.sql` en producció: és només per a desenvolupament local.

## 4. Autenticació

**Authentication → URL Configuration**
- *Site URL*: `https://<usuari>.github.io/opportunity` (**sense** barra final; les plantilles hi afegeixen `/#/…`).
- *Redirect URLs*: `https://<usuari>.github.io/opportunity/**` i, per a desenvolupament, `http://localhost:5173/**`.

**Authentication → Sign In / Providers → Email**
- Enable Email provider: sí · Confirm email: **sí** · Secure email change: sí · Secure password change: sí.
- Minimum password length: **10**; Password requirements: lletres minúscules, majúscules i dígits.

**Authentication → Multi-Factor:** TOTP activat (enroll + verify).

**Authentication → Emails → Templates:** copieu el contingut de `supabase/templates/confirmation.html`,
`recovery.html` i `email_change.html` a *Confirm signup*, *Reset password* i *Change email address*, amb els
assumptes indicats a `supabase/config.toml`. Les plantilles usen `{{ .TokenHash }}` (flux segur, compatible amb
rutes hash).

**SMTP (obligatori per a producció).** El servei de correu integrat de Supabase només envia a membres de l'equip del
projecte i amb un límit molt baix. Configureu **Authentication → Emails → SMTP Settings** amb el proveïdor que es
decideixi (SMTP institucional de la UdL, o un servei amb pla gratuït; **no** en contracteu cap de pagament sense
aprovació). Les credencials SMTP només es posen en aquest formulari.

*Opció amb Gmail (gratuïta):* creeu un compte de Gmail **dedicat** a l'aplicació (mai el compte de l'aplicació
original, la contrasenya d'aplicació del qual s'ha de revocar), activeu-hi la verificació en dos passos i genereu una
*contrasenya d'aplicació* (Compte de Google → Seguretat → Contrasenyes d'aplicació). A Supabase: *Host* `smtp.gmail.com`,
*Port* `587`, *Username* l'adreça del compte, *Password* la contrasenya d'aplicació, *Sender email* la mateixa adreça.
Gmail limita els enviaments (uns 500 diaris), suficient per a registres i restabliments de contrasenya.

## 5. Edge Function `admin-users`

```bash
npx supabase functions deploy admin-users --project-ref <PROJECT_REF>
```
```bash
npx supabase secrets set --project-ref <PROJECT_REF> PUBLIC_SITE_URL=https://<usuari>.github.io/opportunity/ ALLOWED_ORIGINS=https://<usuari>.github.io
```
`SUPABASE_URL`, `SUPABASE_ANON_KEY` i `SUPABASE_SERVICE_ROLE_KEY` les proporciona Supabase automàticament.

## 6. Publicació del frontend (GitHub Pages)

**GitHub → Settings → Secrets and variables → Actions → Variables** (pestanya *Variables*, no *Secrets*):

| Variable | Valor |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | clau anon / publishable |
| `VITE_PUBLIC_SITE_URL` | `https://<usuari>.github.io/opportunity/` (amb barra final) |
| `BASE_PATH` (opcional) | `/` només si useu un domini propi |

Després: **Actions → Deploy to GitHub Pages → Run workflow** (o qualsevol push a `main`).

## 7. (Opcional) Desplegament de BD i funcions des d'Actions

1. **Settings → Environments → New environment** `supabase-production`; *Required reviewers*: vosaltres.
2. A l'entorn, *Secrets*: `SUPABASE_ACCESS_TOKEN` (supabase.com → Account → Access Tokens) i
   `SUPABASE_DB_PASSWORD`. *Variables*: `SUPABASE_PROJECT_REF`.
3. **Actions → Deploy Supabase → Run workflow**: primer amb `dry_run = true` per veure les migracions pendents,
   després amb `false`.

## 8. Primer supervisor i prova d'acceptació

1. Obriu la URL pública → **Register** amb el vostre correu → confirmeu-lo des del correu rebut.
2. Al panell de Supabase, **SQL Editor**, executeu (només un cop):
   ```sql
   select public.bootstrap_supervisor('vostre-correu@exemple.org');
   ```
   Aquesta funció no és accessible per l'API: només des de l'editor SQL.
3. Torneu a entrar a l'aplicació. Com que `require_supervisor_mfa` està activat, se us demanarà configurar TOTP.
4. Llista de comprovació:
   - [ ] Crear una activitat amb CATCH, NATGEN i GES (context *didactic*, 2 sessions).
   - [ ] Obrir el QR principal des d'un mòbil i respondre amb un codi sintètic (p. ex. `test`, 01/01/2012).
   - [ ] Respondre el QR GES dues vegades; revisar les etiquetes PRE-S1 / POST-S1 al detall.
   - [ ] Exportar XLSX i CSV; generar el PDF de resultats.
   - [ ] Revocar un enllaç i comprovar que deixa de funcionar.
   - [ ] Recuperar contrasenya (rebre el correu i canviar-la).
   - [ ] Panell d'administració: tauler, usuaris, auditoria.
   - [ ] Esborrar les dades de prova.

## 9. Desenvolupament local amb Supabase local (opcional, requereix Docker)

```bash
npx supabase start
```
```bash
npx supabase db reset
```
`db reset` aplica migracions i `seed.sql` (comptes de demostració indicats al capçal del fitxer). Copieu l'URL i la
clau anon que mostra `supabase start` a `.env.local` i executeu `npm run dev`.

## 10. Actualitzacions posteriors
Vegeu [MAINTENANCE.md](MAINTENANCE.md) (noves migracions, funcions i versions).
