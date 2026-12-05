# Manual d'usuari (investigadors)

## 1. Compte
1. **Registre** (*Register*): nom, cognoms, organització, correu i contrasenya (≥ 10 caràcters, majúscules,
   minúscules i dígits). Rebreu un correu: obriu l'enllaç per activar el compte.
2. **Entrar / sortir:** *Login* / *Log out* (menú lateral).
3. **He oblidat la contrasenya:** enllaç a la pantalla d'inici de sessió → correu → nova contrasenya.
4. **Perfil:** dades personals, canvi de correu (cal confirmar el nou), canvi de contrasenya (cal l'actual) i,
   opcionalment, verificació en dos passos (TOTP amb una app d'autenticació).
5. **Idioma:** selector a la part superior.

## 2. Activitats
- **Nova activitat:** *Activities → New*. Pas 1: dades del centre i dates. Pas 2: objecte d'estudi (CATCH,
  NATGEN, GES), tipus d'estudi, context, sessions (només en *didactic*), participants previstos. Pas 3: revisió.
- **Llistat:** cerca, ordenació per columna, paginació; seleccioneu diverses activitats per exportar-les o
  esborrar-les.
- **Detall:** dades, enllaços QR i respostes. *Edit* modifica l'activitat; *Delete* l'esborra amb totes les
  respostes (cal escriure el nom per confirmar).

## 3. Enllaços i codis QR
- **Qüestionari principal** (CATCH/NATGEN): s'aplica a l'inici (PRE) i al final (POST) del programa.
- **Segon enllaç (GES):** a l'inici i al final de cada sessió.
- Accions: copiar, obrir, ampliar (per projectar), descarregar PNG/SVG, imprimir, **desactivar** (deixa de funcionar)
  i **nou enllaç** (invalida l'anterior; els QR impresos antics deixaran de funcionar).

## 4. Com responen els participants
1. Escanegen el QR → trien idioma.
2. Introdueixen un **codi de 4 caràcters** (sempre el mateix) i la **data de naixement**. No necessiten compte.
3. La primera vegada omplen dades personals (gènere, països, llengua materna).
4. Responen els ítems (adaptats a l'edat i al tipus d'activitat) i la dificultat.
L'aplicació mai mostra respostes anteriors. Recordeu als participants que usin sempre el mateix codi i data.

## 5. Respostes
Taula amb codi, data, estat (PRE / POST / PRE-S1… / DISCARDED), instruments i emparellament (OK / NOT OK).
- **Editar** una resposta: es desa amb registre d'auditoria.
- **Esborrar** una, les seleccionades o totes.
Les etiquetes segueixen les regles de la versió original (pendents de validació científica).

## 6. Resultats
*Results → activitat*: gràfiques PRE/POST per dimensió, taula de valors, N, i botó **PDF**. El selector
d'agrupació permet reproduir exactament la versió original.

## 7. Exportació
*Export* (detall o llistat): XLSX (fulls *Responses* i *Dictionary*) o CSV (`;`). Format *legacy* = columnes
idèntiques a la versió 1.x; *unambiguous* = noms de columna sense duplicats.

## 8. Ajuda
*Documentation* al menú lateral descriu els instruments i el procediment.
