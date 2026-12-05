# Seguretat i protecció de dades

## 1. Model d'amenaces resumit

| Actor | Pot fer | Controls |
|---|---|---|
| Visitant anònim | Obrir un enllaç/QR i enviar respostes | RPC públiques mínimes (`get_public_questionnaire`, `check_participant`, `submit_response`, `resolve_legacy_link`); cap `select` directe a taules; límit de peticions per enllaç i per IP; tokens d'enllaç de 128 bits revocables |
| Investigador (`user`) | Gestionar les seves activitats i respostes | RLS `owner_id = auth.uid()`; compte confirmat i actiu (`is_active_user()`) |
| Supervisor | Tot, inclosa l'administració | `is_supervisor()` exigeix rol + compte actiu + **AAL2 (MFA)** si `require_supervisor_mfa` |
| Atacant amb la clau anon | Igual que un visitant anònim | La clau anon és pública per disseny |

## 2. Controls implementats

- **RLS** activat a totes les taules de `public` (11) amb 16 polítiques; privilegis per defecte revocats a `anon`
  i `authenticated` (`20260101000400_management_api.sql`), de manera que una taula nova no queda exposada.
- **Funcions `security definer`** amb `search_path` fix i comprovació explícita de rol.
- **`bootstrap_supervisor`** sense `grant`: només executable des de l'editor SQL de Supabase.
- **Auth:** Supabase Auth amb PKCE, confirmació de correu obligatòria, contrasenya mínima de 10 caràcters,
  restabliment amb `token_hash` d'un sol ús, canvi de contrasenya amb verificació de l'actual, TOTP per a supervisors.
- **Desactivació** d'usuaris (ban a Auth + `is_active = false`) en lloc d'esborrat; esborrat només via Edge Function
  amb comprovació de "darrer supervisor" i d'activitats pendents.
- **Edge Function `admin-users`:** autoritza amb el JWT de qui crida *abans* de crear el client privilegiat;
  la clau `service_role` només existeix com a secret del runtime de Supabase.
- **Duplicats:** `client_submission_id` únic; el client reintenta amb el mateix id.
- **Participants:** cap API retorna respostes prèvies; `check_participant` només diu si el participant existeix.
- **Auditoria:** `audit_logs` (triggers sobre activitats, respostes, perfils i enllaços QR; RPC de configuració, traduccions, esborrat massiu i purga; accions
  d'administració). Només lectura per a supervisors.
- **Exportacions:** neutralització d'injecció de fórmules a CSV/XLSX.
- **HTML de traduccions:** sanejat amb llista blanca (`src/lib/sanitizeHtml.ts`) abans de renderitzar.
- **Retenció:** `purge_expired_data(dry_run)` segons `response_retention_months` / `audit_retention_months`
  (mínim 12 mesos; `null` = sense purga automàtica). Execució manual des del panell.

## 3. Gestió de secrets

| Secret | On viu | Mai a |
|---|---|---|
| `anon` / publishable key | Variables d'Actions (`vars.VITE_SUPABASE_ANON_KEY`) i bundle del frontend | — (és pública) |
| `service_role` / secret key | Només runtime de Supabase (injectada automàticament a les Edge Functions) | Repositori, `VITE_*`, Actions de build |
| Contrasenya de la BD | Gestor de contrasenyes del responsable; secret d'entorn `supabase-production` (opcional) | Repositori, logs |
| Token personal de Supabase CLI | Secret d'entorn `supabase-production` amb revisors obligatoris | Repositori |
| Credencials SMTP | Panell de Supabase (Auth → SMTP) | Repositori |

`.gitignore` exclou `.env*` (excepte `.env.example`), còpies de seguretat i bolcats.

## 4. Vulnerabilitats de la versió original
Vegeu [LEGACY_ANALYSIS §6](LEGACY_ANALYSIS.md). **Acció urgent recomanada:** el repositori original conté en clar
les credencials d'un compte SMTP (`userController.js`); cal revocar la contrasenya d'aplicació i revisar l'historial
de Git d'aquell repositori. No s'han copiat a aquest projecte.

## 5. Protecció de dades (RGPD) — punts que ha de validar el DPD

Supabase **no garanteix per si sol** el compliment del RGPD. Aquesta llista és per a la persona delegada de
protecció de dades (DPD) de la institució responsable:

1. **Responsable i encarregats:** qui és el responsable del tractament; signatura del DPA de Supabase
   (i de GitHub si escau) i verificació dels subencarregats i de les transferències internacionals (Supabase Inc. és
   als EUA tot i que les dades s'allotgin a Frankfurt; cal revisar SCC / DPF).
2. **Base jurídica** del tractament i consentiment informat (participants menors: consentiment parental, gestionat
   fora de l'aplicació).
3. **Categoria de dades:** les respostes són pseudonimitzades (codi + data de naixement + país/llengua de
   naixement dels pares + gènere). La combinació pot permetre reidentificació en grups petits: valorar si cal
   minimitzar (p. ex. any/mes de naixement en lloc de data completa) — decisió científica i de protecció de dades.
4. **Dades d'origen ètnic indirectes** (país de naixement dels pares, llengua materna): avaluar si són necessàries.
5. **AIPD/DPIA** per a tractament de dades de menors amb finalitat de recerca.
6. **Terminis de conservació** i activació de la purga (`response_retention_months`).
7. **Drets dels interessats:** procediment per localitzar i esborrar respostes d'un participant (codi + data, des del
   detall d'activitat) i de comptes d'investigadors (panell d'administració).
8. **IP:** per limitar peticions es desa un hash MD5 de l'adreça IP a `rate_limits` (sense sal; les files s'esborren al cap d'1 hora). És una
   pseudonimització feble; valorar si és acceptable o si cal salar-lo o reduir-ne la conservació.
9. **Correus transaccionals:** proveïdor SMTP i ubicació de les dades.
10. **Registre d'activitats de tractament** i text de les condicions (`terms_and_conditions`) — el text original es
    manté però ha de ser revisat.
11. **Còpies de seguretat:** el pla Free no té còpies automàtiques descarregables; vegeu [BACKUP_RESTORE](BACKUP_RESTORE.md).
12. **Notificació de bretxes** i contacte responsable.

## 6. Recomanacions operatives
- Activar MFA a tots els comptes de supervisor (ja exigit per defecte) i al compte propietari de Supabase i GitHub.
- Protegir la branca `main` i l'entorn `supabase-production` amb revisors.
- Activar Dependabot / alertes de seguretat de GitHub.
- Revisar `audit_logs` periòdicament (pestanya *Auditoria*).
- Rotar la contrasenya de la BD i el token de la CLI si una persona deixa el projecte.
