# Reste à faire : tri du 2026-11-21

Critère : on garde ce qui sert une exigence de l'énoncé (identifiants de `docs/EXIGENCES.md`) ;
on ignore ce qui n'y figure pas et apporte peu. Une tâche ignorée ne se code pas, sauf demande
explicite de l'utilisateur. Ce fichier prime sur les statuts « À faire » des autres plans
(`refonte-lots.md`, `ux-lots.md`, `systeme-ui.md`) pour les tâches listées ici.

## Gardé

| Tâche | Exigences | Statut |
|---|---|---|
| Lot UI 7 « Accueil » (ADR 0027) : finir, vérifier, fusionner | DES-03, JOIN-01 | Fusionné, [PR nº 62](https://github.com/devzr24/typing-race/pull/62) |
| Refonte lot 10, contrôle final : `npm test`, `npm run test:e2e`, `npm run build`, axe, 360 px, matrice à jour | toutes | À faire |
| Lighthouse ≥ 90 sur l'URL de production, après la refonte | PERF-01 | Fait : accueil 95 sur mobile et 98 sur ordinateur (PSI, médiane de 3), commit `ec76e71`, PR nº 64 et 65 |
| Premier déploiement automatique vérifié (push sur `master` → VPS) | TECH-05 | Vérifié, commit `34753e3` |
| Noms envisagés, justification, croquis, moodboard, réflexion sur l'IA | DES-01, DES-02, DES-03, `DEMARCHE-CREATIVE.md`, `IA.md` | À l'étudiant |
| Accès de l'enseignant au dépôt, essai sur un vrai téléphone, validation visuelle | dépôt, DES-06 | À l'étudiant |

## Ignoré (hors énoncé, peu utile)

| Tâche | Origine | Raison |
|---|---|---|
| Captures de référence Playwright (`toHaveScreenshot`) et leur ADR | `systeme-ui.md`, étape 2c | Outillage interne ; axe et `design-tokens.test.ts` gardent déjà l'interface |
| Catalogue d'animations complet et View Transitions | `refonte-lots.md`, lot 9 | Les animations utiles sont livrées écran par écran (lots UI) ; l'énoncé n'en demande pas davantage |
| Fondus de 120 ms sous `fx-off` et mouvement réduit | `systeme-ui.md`, points ouverts | Tout couper respecte déjà `prefers-reduced-motion` |
| Lot UI 2 « Salle » (briefing) et fiches de salles épinglées sur Jouer | `refonte-lots.md`, lot 9 ; `audit-accueil.md`, point 6 | Salle déjà refaite (refonte lot 7) ; exigences de salle complètes |
| Vocabulaire unique (salle / course ou affaire / manche) et son ADR | `ux-lots.md`, lot 6 | Cosmétique ; les textes actuels sont cohérents |
| Formulaire de connexion hors du papier des onglets ; ombre des fiches en thème clair | `systeme-ui.md`, points ouverts | Changements de direction non demandés |
