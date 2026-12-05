# Requisits

## Funcionals
- **RF-01 Rols:** `user` (investigador) i `supervisor`.
- **RF-02 Comptes:** registre amb verificació de correu, inici/tancament de sessió, recuperació i canvi de
  contrasenya, perfil, canvi de correu. Sense contrasenya mestra.
- **RF-03 Activitats:** crear (assistent), editar, esborrar, llistar amb cerca, filtres, ordenació, paginació i
  accions massives; supervisors veuen totes les activitats i poden canviar el propietari.
- **RF-04 Enllaços/QR:** principal (CATCH/NATGEN) i GES; veure, ampliar, copiar, descarregar, imprimir, revocar i
  regenerar; tokens no predictibles.
- **RF-05 Qüestionari:** participants sense compte (codi + data de naixement); textos CATCH/NATGEN/GES literals i
  versionats; variants per edat i tipus d'estudi; mai mostrar respostes prèvies; mòbil primer.
- **RF-06 Respostes:** consulta, edició (auditada), esborrat individual, múltiple i total.
- **RF-07 Resultats:** gràfiques PRE/POST, taula, PDF; exportació XLSX/CSV; tot via mòdul científic central.
- **RF-08 i18n:** en (defecte), ca, es, fr, it, pt, hr, pl, ru, ar (RTL); editor de traduccions desat a la BD.
- **RF-09 Administració:** usuaris, activitats, auditoria, configuració (MFA, enllaços antics, límits, retenció).
- **RF-10 Compatibilitat:** totes les rutes originals continuen funcionant (QR impresos inclosos).

## No funcionals
- **RNF-01 Seguretat:** RLS a totes les taules, mínim privilegi, cap secret al frontend, límit de peticions,
  protecció de duplicats, auditoria, MFA, retenció, còpies.
- **RNF-02 Accessibilitat:** WCAG 2.2 AA (contrast, focus visible, etiquetes, objectius tàctils ≥ 24 px, RTL).
- **RNF-03 Cost:** Supabase Free + GitHub Pages; ampliable a Pro sense canvis de codi.
- **RNF-04 Portabilitat:** repositoris/adaptadors; mòdul científic independent; migracions SQL versionades.
- **RNF-05 Qualitat:** TypeScript estricte; proves unitàries, de BD i e2e a CI.
- **RNF-06 Dades:** només sintètiques al repositori; cap migració de dades reals sense autorització.
- **RNF-07 Rigor científic:** cap canvi de fórmula, interpretació o text d'instrument sense validació explícita.
