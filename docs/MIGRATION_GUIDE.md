# Guia de migració futura

## A. Migrar dades d'OPPORTUNITY 1.x (NO autoritzat encara)
**No s'ha migrat ni s'ha de migrar cap dada real fins a l'autorització explícita** del responsable i del DPD.
Requisits previs: autorització explícita per migrar dades reals (Q-11: de moment, no) i decisió Q-05 (zona horària de
les dates) de SCIENTIFIC_VALIDATION. El gènere `non_binary` de 1.x s'ha de convertir a `nonbinary` (decisió Q-06).

Pla previst:
1. Exportació de MongoDB (`mongoexport` en JSON) feta pel responsable del servidor original; cap accés des d'aquest
   projecte.
2. Script d'importació (a desenvolupar quan s'autoritzi) que:
   - crea `profiles` amb `legacy_id` (els comptes hauran de fer *recuperar contrasenya*: els hash originals no
     es migren);
   - crea `activities` amb `legacy_id`; `questionnaire_links` nous (els QR antics funcionen via `resolve_legacy_link`);
   - crea `participants` i `responses` amb `source = 'legacy_import'`, `submitted_at = createdAt`,
     `birth_date` = data local segons Q-05;
   - és idempotent (`on conflict (legacy_id) do nothing`).
3. Validació: `src/core/science/__tests__/equivalence.test.ts` compara el port literal amb el mòdul nou; la mateixa
   comparació s'ha d'executar sobre les dades importades (resultats i exportacions abans/després).
4. Informe d'importació (recomptes per activitat) i signatura del responsable científic.

## B. Canviar de proveïdor de backend
1. **Base de dades:** les migracions són Postgres estàndard. En un Postgres propi cal proporcionar l'esquema `auth`
   (`auth.uid()`, `auth.jwt()`, taula d'usuaris) — `tests/db/supabase-shim.sql` n'és un exemple mínim — o
   substituir-lo per l'equivalent del nou sistema d'identitat.
2. **API:** PostgREST es pot autoallotjar; si no, implementeu endpoints equivalents a les RPC.
3. **Frontend:** reimplementeu `src/data/*Repository.ts` mantenint les signatures; les pantalles no canvien.
   La regla ESLint garanteix que cap altra part importa supabase-js.
4. **Auth:** substituïu `authRepository.ts` (registre, verificació, MFA) i la Edge Function `admin-users`.
5. **Dades:** bolcat lògic (BACKUP_RESTORE §2) i restauració al nou Postgres.

## C. Canviar d'allotjament del frontend
El build (`dist/`) és estàtic. Qualsevol servidor estàtic serveix; amb domini propi definiu `BASE_PATH=/` i
actualitzeu `VITE_PUBLIC_SITE_URL`, la *Site URL* d'Auth i `ALLOWED_ORIGINS`.
