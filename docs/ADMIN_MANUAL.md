# Manual d'administració (supervisors)

Els supervisors tenen accés a *Admin* i *Translations*. Si la configuració ho exigeix (per defecte sí), cal
verificació en dos passos (TOTP) per accedir-hi.

## 1. Tauler
Recomptes d'usuaris (i pendents de validar), activitats, participants i respostes; distribució per país i per instrument; activitats recents.

## 2. Usuaris
- **Editar:** nom, cognoms, organització, rol (`user`/`supervisor`) i estat actiu.
- **Accions:** confirmar correu manualment, reenviar confirmació, enviar restabliment de contrasenya,
  desactivar / reactivar, esborrar.
- Esborrar un usuari amb activitats demana confirmació expressa (s'esborren també les activitats). Alternativa
  recomanada: canviar el propietari de les activitats (pestanya *Activitats*) i desactivar l'usuari.
- No es pot esborrar ni desactivar el propi compte ni l'últim supervisor actiu.

## 3. Activitats
Totes les activitats; canvi de propietari.

## 4. Auditoria
Registre de canvis (qui, quan, què). Filtrable i paginat. Només lectura.

## 5. Configuració
| Opció | Efecte |
|---|---|
| Exigir MFA als supervisors | Sense TOTP verificat a la sessió, el supervisor no té privilegis |
| Enllaços de la versió 1.x | Accepta QR antics `q/<id>` |
| Límits d'enviament | Respostes per minut per enllaç i per IP |
| Retenció | Mesos de conservació de respostes i auditoria (buit = indefinit; mínim 12) |
| Purga | *Simular* mostra què s'esborraria; *Executar* ho esborra (irreversible) |

## 6. Traduccions
- Filtre per idioma i cerca; cada fila mostra el text original i el valor actual.
- Desar / restaurar per fila; pestanya *Historial*.
- Els textos d'ítems d'instruments són **científics**: canviar-los requereix confirmació i hauria de comptar amb
  validació de l'equip científic (traducció validada).
- Els textos científics en català (i `ges_observations` en it, pt, hr, pl, ru i ar) són traduccions automàtiques no
  validades (decisió Q-12). Si l'equip en valida una versió, es pot entrar aquí sense tornar a desplegar.

## 7. Nous supervisors
Feu que la persona es registri i confirmi el correu; després canvieu-ne el rol a *supervisor* a *Usuaris*.
El primer supervisor es crea amb `bootstrap_supervisor` (DEPLOYMENT §8).
