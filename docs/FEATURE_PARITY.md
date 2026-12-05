# Matriu de paritat funcional

**Estats:** Pendent · En desenvolupament · Implementada · Verificada · Pendent de validació científica ·
Modificada amb justificació · Eliminada amb autorització.

*Verificada* = coberta per proves automàtiques (unitàries, de BD sobre Postgres 16 o e2e amb Supabase simulat a
nivell de xarxa). Encara cal la **prova d'acceptació** sobre el projecte Supabase real (vegeu DEPLOYMENT §8).

## Rutes

| Ruta original | Ruta 2.0 | Estat | Notes |
|---|---|---|---|
| `/` | `#/` | Verificada | |
| `/login` | `#/login` | Verificada | |
| `/welcome` | `#/welcome` | Verificada | |
| `/activity/new` | `#/activity/new` | Verificada | Assistent en 3 passos |
| `/activity/:id` | `#/activity/:id` | Verificada | |
| `/result/:id` | `#/result/:id` | Verificada | |
| `/validate` | `#/validate` | Modificada amb justificació | Pantalla "revisa el correu"; registre a `#/register` (l'original registrava des de `/login`) |
| `/validate/:userId` | `#/validate/:userId` | Modificada amb justificació | Ja no valida (V-04): explica que cal usar el nou enllaç de correu |
| `/q/:id` | `#/q/:token` | Verificada | Els `q/<ObjectId>` antics es redirigeixen si `legacy_links_enabled` |
| `/q/:id/s` | `#/q/:token` (enllaç GES) / `#/q/<ObjectId>/s` | Verificada | |
| `/sidebar` | redirigeix a `#/welcome` | Modificada amb justificació | El menú lateral és part del layout |
| `/profile` | `#/profile` | Verificada | + canvi de correu, contrasenya i MFA |
| `/documentation` | `#/documentation` | Modificada amb justificació | L'original era buida; ara descriu instruments i ús |
| `/activities` | `#/activities` | Verificada | |
| `/results` | `#/results` | Verificada | |
| `/terms` | `#/terms` | Verificada | Text original |
| `/thanks` | `#/thanks` | Verificada | |
| `/translations` | `#/translations` | Modificada amb justificació | Desa a BD amb historial; restringida a supervisors (a l'original qualsevol podia sobreescriure traduccions, V-03) |
| `/admin` | `#/admin` | Verificada | Pestanyes: tauler, usuaris, activitats, auditoria, configuració |
| — | `#/auth/confirm`, `#/forgot-password`, `#/auth/reset-password`, `#/register` | Implementada | Nous fluxos d'Auth |

## Funcionalitats

| Funcionalitat | Estat | Notes |
|---|---|---|
| Registre amb validació de correu | Verificada | Supabase Auth |
| Contrasenya mestra | Eliminada amb autorització | Requisit explícit de l'encàrrec; substituïda per validació de correu + assignació de rol |
| Inici/tancament de sessió | Verificada | |
| Recuperació i canvi de contrasenya | Implementada | Nou |
| Perfil | Verificada | |
| MFA per a supervisors | Implementada | Nou; configurable |
| Llistat d'activitats: cerca, filtres, ordenació, paginació | Verificada | |
| Accions massives sobre activitats (exportar/esborrar) | Implementada | Esborrat amb confirmació escrita i auditoria |
| Crear / editar / esborrar activitat | Verificada | |
| QR principal i GES: veure, ampliar, copiar, PNG/SVG, imprimir | Verificada | |
| Revocar / regenerar enllaç | Implementada | Nou |
| Qüestionari CATCH/NATGEN/GES, textos literals, variants d'edat i context | Verificada | |
| Qüestionari: identificació sense compte | Verificada | No exposa respostes prèvies |
| Qüestionari mòbil, accessible, RTL àrab | Verificada | e2e en viewport mòbil |
| Taula de respostes amb etiquetes PRE/POST/sessió i OK/NOT OK | Pendent de validació científica | Reproducció literal (D-04) |
| Editar resposta | Modificada amb justificació | Escala real de cada instrument; auditoria (SCIENTIFIC_VALIDATION §6) |
| Esborrar resposta / seleccionades / totes | Verificada | |
| Exportació CSV / XLSX per activitat i múltiple | Pendent de validació científica | Format `legacy` idèntic; `unambiguous` opcional (D-05); CSV segur (D-06); data `YYYY-MM-DD` (D-07) |
| Gràfiques PRE/POST | Pendent de validació científica | Fórmules literals (D-01); agrupació seleccionable (D-02/D-03) |
| Informe PDF | Modificada amb justificació | Mateixes dades i gràfiques; maquetació A4 estructurada. Àrab i rus amb text en anglès (tipus de lletra) |
| Editor de traduccions | Verificada | Desa a BD; historial; confirmació per a textos científics |
| 10 idiomes d'interfície | Modificada amb justificació | L'original només en mostrava part; textos nous traduïts als 10 idiomes (automàticament excepte en/ca/es) i textos originals que faltaven completats automàticament, inclosos els ítems del qüestionari en català, no validats (vegeu DECISIONS Q-08/Q-12 i I18N_REPORT) |
| Administració d'usuaris (editar, rol, confirmar, reenviar, restablir, desactivar, esborrar) | Implementada | Edge Function `admin-users` |
| Canvi de propietari d'activitat | Implementada | |
| Tauler d'estadístiques | Implementada | |
| Auditoria | Implementada | Nou |
| Límit de peticions, duplicats, retenció i purga | Verificada | Proves de BD |
| Còpies de seguretat | Implementada | Procediment documentat (BACKUP_RESTORE) |
