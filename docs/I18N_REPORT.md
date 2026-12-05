# Informe de cobertura de traduccions

Generat amb `npm run i18n:check -- --write`. Els textos que falten es mostren en anglès a la interfície.
Un idioma només s'ofereix als participants del qüestionari si existeix tot el contingut dels instruments (vegeu `src/i18n/questionnaireKeys.ts`).

Capes (de menys a més prioritat): textos nous de la interfície (`app.*`), suplement (traducció automàtica dels textos
originals que faltaven, `src/i18n/locales/supplement`), textos originals (literals) i modificacions fetes des de la
pantalla Traduccions.

Els textos nous de la interfície i el suplement s'han traduït automàticament, sense revisió (decisió Q-08). Això inclou
els textos dels instruments científics del qüestionari en català i `ges_observations` en it, pt, hr, pl, ru i ar
(decisió Q-12): **no estan validats per l'equip de recerca**.
Es poden corregir des de la pantalla Traduccions sense tornar a desplegar.

| Idioma | Textos originals | Afegits pel suplement | Encara falten | Dels quals ítems de qüestionari | Textos nous de la interfície |
|---|---|---|---|---|---|
| en | 289/289 | 0 | 0 | 0 | 286/286 |
| ca | 122/289 | 167 | 0 | 0 | 286/286 |
| es | 289/289 | 0 | 0 | 0 | 286/286 |
| fr | 289/289 | 0 | 0 | 0 | 286/286 |
| it | 186/289 | 103 | 0 | 0 | 286/286 |
| pt | 280/289 | 9 | 0 | 0 | 286/286 |
| hr | 280/289 | 9 | 0 | 0 | 286/286 |
| pl | 186/289 | 103 | 0 | 0 | 286/286 |
| ru | 186/289 | 103 | 0 | 0 | 286/286 |
| ar | 185/289 | 104 | 0 | 0 | 286/286 |


## Textos científics traduïts automàticament (no validats)

| Idioma | Textos |
|---|---|
| ca | 142 |
| it | 1 |
| pt | 1 |
| hr | 1 |
| pl | 1 |
| ru | 1 |
| ar | 1 |
