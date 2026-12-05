# Còpies de seguretat i restauració

## 1. Situació segons el pla
| Pla | Còpies automàtiques | Recomanació |
|---|---|---|
| Free | No descarregables pel client | **Còpia lògica manual setmanal** (aquest document) |
| Pro | Diàries (7 dies) i PITR opcional (cost addicional) | Mantenir igualment una còpia lògica mensual fora de Supabase |

## 2. Còpia lògica (Supabase CLI)
Requereix la contrasenya de la BD; executeu-ho en un ordinador de confiança, **mai** a GitHub Actions públic.

```bash
npx supabase link --project-ref <PROJECT_REF>
```
```bash
npx supabase db dump --linked -f backups/$(date +%F)-schema.sql
```
```bash
npx supabase db dump --linked --data-only -f backups/$(date +%F)-data.sql
```
```bash
npx supabase db dump --linked --role-only -f backups/$(date +%F)-roles.sql
```
Les dades d'Auth (`auth.users`) s'inclouen al bolcat de dades amb `--schema auth,public` si cal restaurar comptes:
```bash
npx supabase db dump --linked --data-only --schema auth,public -f backups/$(date +%F)-data-auth.sql
```

Xifreu els fitxers abans de desar-los (contenen dades pseudonimitzades de menors):
```bash
gpg --symmetric --cipher-algo AES256 backups/$(date +%F)-data.sql
```
Deseu-los en un emmagatzematge institucional aprovat pel DPD i esborreu les còpies en clar. `backups/`, `*.dump` i
`*.gpg` estan exclosos a `.gitignore`.

## 3. Restauració
1. Creeu un projecte nou (o useu el mateix si és una restauració completa) a la regió de Frankfurt.
2. Apliqueu l'esquema amb les migracions (`npx supabase db push`) — garanteix que coincideix amb el codi.
3. Restaureu les dades:
   ```bash
   psql "<cadena de connexió del projecte nou>" -v ON_ERROR_STOP=1 -f backups/AAAA-MM-DD-data.sql
   ```
4. Torneu a desplegar la Edge Function i els secrets (DEPLOYMENT §5) i actualitzeu les variables `VITE_*` si el
   projecte és nou.
5. Comproveu: inici de sessió, llistat d'activitats, un enllaç QR existent.

## 4. Prova de restauració
Feu una restauració de prova en un projecte temporal **cada 6 mesos** i esborreu-lo després.

## 5. Exportacions funcionals
Les exportacions XLSX/CSV de l'aplicació són útils per als investigadors però **no** substitueixen una còpia:
no inclouen comptes, enllaços ni auditoria.
