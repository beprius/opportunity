# Registre de decisions

## Decisions preses (tècniques, sense impacte científic)

| Id | Decisió | Motiu |
|---|---|---|
| T-01 | `HashRouter` + `404.html` que converteix camins a hash | GitHub Pages no té reescriptura; els QR antics continuen funcionant |
| T-02 | Contrasenya mestra eliminada | Requisit de l'encàrrec; substituïda per verificació de correu i rol |
| T-03 | Enllaços de validació antics (`/validate/<id>`) no validen | Eren predictibles (V-04) |
| T-04 | Ruta `#/register` separada | Claredat; `/login` continua sent l'entrada |
| T-05 | Pàgina *Documentation* amb contingut | L'original era buida |
| T-06 | PDF amb maquetació A4 estructurada; àrab i rus en anglès | jsPDF no inclou tipus de lletra per a aquests alfabets; incrustar-los augmentaria molt la mida |
| T-07 | Tots 10 idiomes disponibles a la interfície (vegeu Q-08) | Requisit d'idiomes; el qüestionari només s'ofereix en idiomes amb tots els ítems |
| T-08 | Entitat `participants` explícita | Identitat exacta; no altera les regles originals |
| T-09 | Edició de respostes en l'escala real (GES 1..7) | Error d'interfície original |
| T-10 | CSV amb cometes i neutralització de fórmules | Integritat i seguretat (D-06) |
| T-11 | Editor de traduccions restringit a supervisors | V-03 |
| T-12 | Supabase Free, Frankfurt | Cost mínim i ubicació UE |

## Decisions de l'equip (desembre 2026)

| Id | Pregunta | Decisió |
|---|---|---|
| Q-01 | Agrupació de participants als resultats (D-02/D-03) | **A**: codi + data de naixement exacta per defecte; l'algorisme original continua sent seleccionable |
| Q-06 | Normalitzar `nonbinary`/`non_binary` | **A**: un sol valor, `nonbinary` (migració `20260201000100_normalize_gender.sql`) |
| Q-07 | Alternativa d'identificació en lloc de la data de naixement completa | **A**: es manté la data de naixement completa |
| Q-08 | Idiomes d'interfície | **A**: els 10 idiomes, amb traducció automàtica de tots els textos d'interfície i dels textos originals que faltaven, sense revisió (per als textos científics, vegeu Q-12) |
| Q-12 | Traducció dels textos científics dels qüestionaris que faltaven | **Traducció automàtica sense validació de l'equip de recerca**: 142 textos en català (el qüestionari en català ja s'ofereix als participants) i `ges_observations` en it, pt, hr, pl, ru i ar. Basada en l'adaptació castellana de l'equip |
| Q-10 | MFA obligatòria per a supervisors | **A**: sí, configurable a Administració → Configuració sense tocar codi |
| Q-11 | Migració de dades reals 1.x | **No**, de moment. Es tornarà a plantejar més endavant |

## Preguntes obertes (requereixen decisió de l'equip)

| Id | Pregunta | Per defecte ara |
|---|---|---|
| Q-02 | Inversió d'ítems NATGEN (D-01) | Literal |
| Q-03 | Regles PRE/POST i llindar 80 % (D-04) | Literal |
| Q-04 | Format d'exportació per defecte (D-05) | `legacy` |
| Q-05 | Zona horària de les dates de naixement 1.x (D-07) | Sense decidir (només cal si es migren dades) |
| Q-09 | Proveïdor SMTP | Sense configurar; opció en estudi: compte de Gmail dedicat amb contrasenya d'aplicació |
