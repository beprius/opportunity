# Informe de cobertura de traduccions

Generat amb `npm run i18n:check -- --write`. Els textos que falten es mostren en anglès a la interfície.
Un idioma només s'ofereix als participants del qüestionari si existeix tot el contingut dels instruments (vegeu `src/i18n/questionnaireKeys.ts`).

Capes (de menys a més prioritat): textos nous de la interfície (`app.*`), suplement (traducció automàtica de textos
originals **no científics** que faltaven, `src/i18n/locales/supplement`), textos originals (literals) i modificacions fetes
des de la pantalla Traduccions. Els textos dels instruments científics **no** s'han traduït automàticament: necessiten
una traducció validada per l'equip de recerca.

Els textos nous de la interfície i el suplement s'han traduït automàticament (decisió Q-08, «no cal revisar-ho»).
Es poden corregir des de la pantalla Traduccions sense tornar a desplegar.

| Idioma | Textos originals | Afegits pel suplement | Encara falten | Dels quals ítems de qüestionari | Textos nous de la interfície |
|---|---|---|---|---|---|
| en | 289/289 | 0 | 0 | 0 | 286/286 |
| ca | 122/289 | 25 | 142 | 136 | 286/286 |
| es | 289/289 | 0 | 0 | 0 | 286/286 |
| fr | 289/289 | 0 | 0 | 0 | 286/286 |
| it | 186/289 | 102 | 1 | 0 | 286/286 |
| pt | 280/289 | 8 | 1 | 0 | 286/286 |
| hr | 280/289 | 8 | 1 | 0 | 286/286 |
| pl | 186/289 | 102 | 1 | 0 | 286/286 |
| ru | 186/289 | 102 | 1 | 0 | 286/286 |
| ar | 185/289 | 103 | 1 | 0 | 286/286 |

### ca

Textos sense traducció (142, tots científics: es mostren en anglès o el qüestionari no s'ofereix en aquesta llengua): `ges_observations`, `GES_JOY`, `GES_REJECTION`, `GES_SADNESS`, `GES_ANGER`, `GES_FEAR` + 136 ítems de qüestionari

### it

Textos sense traducció (1, tots científics: es mostren en anglès o el qüestionari no s'ofereix en aquesta llengua): `ges_observations`

### pt

Textos sense traducció (1, tots científics: es mostren en anglès o el qüestionari no s'ofereix en aquesta llengua): `ges_observations`

### hr

Textos sense traducció (1, tots científics: es mostren en anglès o el qüestionari no s'ofereix en aquesta llengua): `ges_observations`

### pl

Textos sense traducció (1, tots científics: es mostren en anglès o el qüestionari no s'ofereix en aquesta llengua): `ges_observations`

### ru

Textos sense traducció (1, tots científics: es mostren en anglès o el qüestionari no s'ofereix en aquesta llengua): `ges_observations`

### ar

Textos sense traducció (1, tots científics: es mostren en anglès o el qüestionari no s'ofereix en aquesta llengua): `ges_observations`
