# Pla d'implementació i estat

| Fase | Contingut | Estat |
|---|---|---|
| 0 | Anàlisi del codi original, documentació tècnica, preguntes | Fet |
| 1 | Esquelet (Vite/React/TS/Tailwind), mòdul científic amb proves numèriques i d'equivalència | Fet |
| 2 | Migracions Supabase, RLS, RPC, Edge Function, proves de BD | Fet |
| 3 | Frontend complet: auth, activitats, QR, qüestionari, respostes, resultats, PDF, exportació, traduccions, administració | Fet |
| 4 | i18n (10 idiomes, RTL), accessibilitat, proves e2e escriptori/mòbil | Fet |
| 5 | CI/CD (GitHub Actions), documentació, manuals | Fet |
| 6 | Posada en marxa al projecte real (DEPLOYMENT) i prova d'acceptació | **Pendent (acció manual)** |
| 7 | Decisions científiques Q-01…Q-06 i aplicació | **Pendent (equip científic)** |
| 8 | Revisió del DPD (SECURITY §5) | **Pendent** |
| 9 | Migració de dades 1.x | **No autoritzada** |
| 10 | Traducció dels textos nous de la interfície a fr, it, pt, hr, pl, ru, ar | Pendent (traducció validada) |

## Mètriques actuals
- Proves unitàries: 206 · Proves de BD: 38 · Proves e2e: 19 (escriptori + mòbil).
- Typecheck i lint sense errors; build de producció correcte.

## Riscos
| Risc | Mitigació |
|---|---|
| Correu limitat sense SMTP propi | Configurar SMTP abans d'obrir el registre |
| Pausa del projecte Free per inactivitat | Ús regular o pla Pro |
| Divergència científica no resolta | Avisos a la UI; opcions seleccionables; documentació D-01…D-08 |
| Pèrdua de dades (Free sense còpies) | Còpia lògica setmanal xifrada |
