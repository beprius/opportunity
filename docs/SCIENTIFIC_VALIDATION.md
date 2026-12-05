# Validació científica

> **Principi:** OPPORTUNITY 2.0 reprodueix **exactament** els càlculs de la versió 1.x. Les discrepàncies trobades
> al codi original es documenten aquí amb exemples numèrics i **no s'han corregit unilateralment**. Allà on s'ofereix
> una alternativa (p. ex. agrupació per participant exacte), és seleccionable i està marcada com a
> *Pendent de validació científica*.
>
> Implementació: `src/core/science/*` (TypeScript pur, sense dependències de proveïdor).
> Proves: `src/core/science/__tests__/science.test.ts` (exemples d'aquest document) i `equivalence.test.ts`
> (equivalència amb un port literal del codi original sobre dades sintètiques).
> Referències `fitxer:línia` relatives a `InefFront-master/src/app/`.

## 1. Instruments

| Instrument | Ítems | Codi desat | Valor científic | Escala |
|---|---|---|---|---|
| CATCH (inclusió social) | 19 | 0..4 | codi + 1 (1..5) | Likert 5 punts |
| NATGEN (igualtat de gènere) | 15 | 0..4 | codi + 1 (1..5) | Likert 5 punts |
| GES (emocions: alegria, rebuig, tristesa, ira, por) | 5 | 1..7 | igual | intensitat 1..7 |
| Dificultat | 1 | 0..4 | — | — |

Els textos dels ítems (claus `CATCH_n`, `YOUNG_CATCH_n`, `…_games`, etc.) es conserven **literalment** dels fitxers de
traducció originals. Excepció: el català no tenia ítems a l'original; s'han traduït automàticament a partir de
l'adaptació castellana, **sense validació de l'equip de recerca** (decisió Q-12; fitxer
`src/i18n/locales/supplement/ca.json`). Les dades recollides en català s'han d'interpretar tenint-ho present. Les definicions estan versionades a `questionnaire_versions` (`CATCH@1.0.0`, `NATGEN@1.0.0`,
`GES@1.0.0`) i cada resposta desa `questionnaire_version` i `item_variant`.

## 2. Identificació del participant i variant d'ítems

- Participant = codi de 4 caràcters (en minúscules) + data de naixement, dins d'una activitat.
- Edat (`questionnaire/questionnaire/questionnaire.component.ts:163`):
  `floor(|ara − naixement| / 86 400 000 / 365.25)`; `edat ≤ 17` → variants `YOUNG_` (`:184`).
- `studyType = 'traditional'` → sufix `_games`; altrament ítems d'esport.
- Port: `src/core/questionnaires/variants.ts` (`legacyAge`, `ageGroupFor`, `contextVariantFor`).

### 2.1 Zona horària
L'original interpretava la data com a mitjanit **local del navegador**; la 2.0 la interpreta com a mitjanit UTC.
La diferència d'edat calculada és com a màxim d'1 dia (només rellevant el dia que el participant fa 18 anys).

## 3. Agrupació de respostes per participant (D-02, D-03)

| Estratègia | Clau | Origen | Problema |
|---|---|---|---|
| `legacy-results` | `identifier + any + mes(0-11) + dia de la setmana` | `results/result-details/result-details.component.ts:280` (`getDay()`) | **D-02**: `getDay()` retorna el dia de la setmana, no del mes. Dues dates del mateix mes i mateix dia de la setmana es fusionen. |
| `legacy-details` | `identifier + any + (mes+1) + dia`, sense zeros | `activity/details/details.component.ts:77, 114, 327, 485` | **D-03**: sense farciment de zeros: 2010-01-12 → `2010112` = 2010-11-02. |
| `participant` | identitat exacta (codi + data completa) | 2.0 | Correcció tècnica proposada. |

**Exemple D-02:** codi `leme`, naixements 2010-03-01 i 2010-03-08 (tots dos dilluns) → clau `leme201021` en tots dos
casos: la pantalla de resultats original els tracta com **una sola persona** (PRE de l'un i POST de l'altre).

**Exemple D-03:** codi `leme`, naixements 2010-01-12 i 2010-11-02 → clau `leme2010112` en tots dos casos.

**Estat actual a la 2.0:** l'agrupació per defecte és `participant`; la pantalla de resultats permet triar
`legacy-results` per reproduir l'original exactament. *Pendent de validació científica*: confirmar quina estratègia
és l'oficial (decisió **Q-01**).

## 4. Fórmules de les gràfiques i l'informe PDF (mitjanes)

Font: `results/result-details/result-details.component.ts:376-511`. Port: `scores.ts` (família *chart*).

| Dimensió | Ítems (1-based) | Fórmula |
|---|---|---|
| CATCH D1 actituds positives | 12, 9, 7, 14 | mitjana de (codi+1) |
| CATCH D2 actituds negatives | 6, 2, 10, 15, 17 | mitjana de (codi+1) |
| CATCH D3 cognició social | 3, 11, 13, 1, 18, 16 | mitjana de (codi+1) |
| CATCH D4 conducta d'ajuda | 5, 19, 4, 8 | mitjana de (codi+1) |
| NATGEN D1 conducta sexista | 5, 7, 9, 11, 13 | mitjana de (codi+1) |
| NATGEN D2 diferències físiques | 1, 3, 6, 8, 14 | mitjana de (codi+1) |
| NATGEN D3 igualtat d'oportunitats | 2, 4, 10, 12, 15 | (5 − (c₂+1))/5 + Σ(cᵢ+1)/5 per a 4, 10, 12, 15 (`:484`, `:504`) |
| GES D1 emoció positiva | alegria | valor |
| GES D2 emocions negatives | rebuig, tristesa, ira, por | mitjana |

## 5. Fórmules de l'exportació (sumes) — discrepància D-01

Font: `activity/details/details.component.ts:371-390` (i còpies a `activity-list.component.ts` i
`main-screen.component.ts`). Port: `scores.ts` (família *export*). Un ítem absent compta 0.

| Columna | Fórmula (v = codi+1) |
|---|---|
| `F1_C_POINAT` | v7 + v9 + v12 + v14 |
| `F2_C_NEINAT` | v2 + v6 + v10 + v15 + v17 |
| `F3_C_SOCO` | v1 + v3 + v11 + v13 + v16 + v18 |
| `F4_C_BEHE` | v4 + v5 + v8 + v19 |
| `F1_N_SEBE` | v5 + v7 + v9 + v11 + **(6 − v13)** (`:387`) |
| `F2_N_SEEM` | v1 + v3 + v6 + v8 + v14 |
| `F3_N_EGAT` | v2 + v4 + v10 + **(6 − v12)** + **(6 − v15)** (`:389`) |
| `POEM` / `NEEM` | alegria / mitjana de les 4 negatives |

### D-01 — Inversió d'ítems NATGEN incoherent
- Gràfiques: s'inverteix **l'ítem 2** amb `5 − v` (rang resultant 0..4, no 1..5).
- Exportació: s'inverteixen **els ítems 12, 13 i 15** amb `6 − v` (rang 1..5) i l'ítem 2 és directe.
- A més, D1 i D3 a les gràfiques són mitjanes i a l'exportació sumes (diferència d'escala, coherent en si mateixa).

**Exemple numèric** (tots els ítems NATGEN = "totalment d'acord", codi 4, v = 5):
- Gràfica D3 = (5−5)/5 + 5/5·4 = **4,0**; gràfica D1 = **5,0**.
- Exportació `F3_N_EGAT` = 5+5+5+1+1 = **17** (mitjana equivalent 3,4); `F1_N_SEBE` = 5·4+1 = **21** (4,2).
- Per tant la gràfica i l'Excel d'una mateixa persona no són comparables.

**Estat:** es reprodueixen les dues fórmules tal com estan. La definició `NATGEN@1.0.0` marca
`"DISCREPANCY D-01 pending scientific validation"`. *Decisió Q-02*: quins ítems s'han d'invertir i amb quina regla.

## 6. Edició de respostes (correcció tècnica)
`activity/edit-response-modal/edit-response-modal.component.ts:20-28` mostrava tots els arrays amb `n+1` i desava
`n−1`. Per a CATCH/NATGEN és correcte (0..4 → 1..5), però GES ja es desa en 1..7: es mostrava 2..8. Si l'investigador
escrivia el valor real (p. ex. 7), es desava 6. A més, el canvi d'identificador s'ignorava.
**2.0:** cada instrument es mostra en la seva escala real, es valida el rang al servidor (`update_response`) i
cada edició queda auditada. Modificació amb justificació (error d'interfície, no de càlcul).

## 7. Classificació PRE/POST — discrepància D-04

| Regla | Pantalla de detall (`details.component.ts:110-183`) | Pantalla de resultats (`result-details.component.ts:276-370`) |
|---|---|---|
| CATCH/NATGEN | 1a = PRE, 2a = POST, 3a i següents = DISCARDED | 1a = PRE, **última** = POST (les intermèdies se sobreescriuen) |
| GES | n-èsima → sessió ⌈n/2⌉, senar PRE / parell POST; > 2·sessions = DISCARDED | totes en ordre; si el nombre és senar es descarta l'última; sense límit de sessions |
| Resposta única | PRE, emparellament "NOT OK" | si ≥ 80 % dels participants d'aquell instrument en tenen una sola → mode "només POST" i compta com a POST (`:316-318`); si no, s'exclou |

**Exemple:** un participant amb CATCH tot "1" (dia 1), tot "3" (dia 2) i tot "5" (dia 3), i un altre amb una sola
resposta tot "5":
- Detall: dia 1 PRE, dia 2 POST, dia 3 DISCARDED.
- Resultats: PRE = 1,0 (dia 1), POST = **5,0** (dia 3, no el dia 2); el segon participant s'exclou (50 % < 80 %); N = 2.

**Estat:** cada pantalla aplica la seva regla original (`classification.ts`, `results.ts`). La pantalla de resultats
mostra un avís "pendent de validació científica". *Decisió Q-03*: unificar o no les regles i el llindar del 80 %.

## 8. Exportació

- **D-05 Columnes duplicades.** Amb GES d'una sola sessió, CATCH i NATGEN, l'original genera `Pre_Submission`,
  `Pre_Difficulty`, `Post_Submission`, `Post_Difficulty` repetides; en convertir a objecte guanya l'últim valor escrit.
  La 2.0 ofereix dos formats: **`legacy`** (idèntic, per defecte) i **`unambiguous`** (`Pre_C_*`, `Pre_N_*`).
  *Decisió Q-04*: format per defecte.
- **D-06 CSV.** L'original unia amb `;` sense cometes: una observació amb `;` desplaçava columnes. La 2.0 aplica
  cometes RFC 4180 i neutralitza fórmules. No canvia cap valor (correcció tècnica).
- **D-07 Data de naixement.** L'original desava `Date` (timestamp a mitjanit local) i l'exportava com a timestamp ISO
  (p. ex. `2010-02-02T23:00:00.000Z` per a un naixement el 3/2/2010 a Espanya). La 2.0 desa i exporta `YYYY-MM-DD`.
  Per migrar dades reals cal fixar la zona horària d'origen (*decisió Q-05*).
- **D-08 Fase declarada.** L'original no desa si una resposta és PRE o POST; s'infereix per ordre. La 2.0 afegeix
  els camps opcionals `declared_phase` / `declared_session`, **només informatius**; els càlculs segueixen les regles
  originals.

## 9. Altres observacions
- **Gènere:** l'original desava `nonbinary` des del qüestionari i `non_binary` des del modal d'edició. *Decisió Q-06
  (A)*: s'unifica en `nonbinary`; la migració `20260201000100_normalize_gender.sql` converteix els valors existents i
  la base de dades rebutja `non_binary`.
- `genders.js` del backend (`M`/`F`) no s'usava.

## 10. Taula de decisions pendents

| Id | Decisió | Opció implementada ara |
|---|---|---|
| Q-01 | Estratègia d'agrupació oficial (D-02/D-03) | **Decidida (A)**: `participant` per defecte; `legacy-results` seleccionable |
| Q-02 | Inversió NATGEN (D-01) | Reproducció literal de les dues fórmules |
| Q-03 | Regles PRE/POST i llindar 80 % (D-04) | Reproducció literal per pantalla |
| Q-04 | Format d'exportació per defecte (D-05) | `legacy` |
| Q-05 | Zona horària de les dates de naixement 1.x (D-07) | Cap: cal decidir-la abans de qualsevol migració de dades |
| Q-06 | Normalització `nonbinary` / `non_binary` | **Decidida (A)**: `nonbinary` |

Quan es prengui una decisió: actualitzar la funció de `src/core/science`, afegir-hi una prova amb l'exemple
d'aquest document, publicar una nova versió d'instrument si escau i canviar l'estat a FEATURE_PARITY.
