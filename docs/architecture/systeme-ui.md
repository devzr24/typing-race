# Système UI de Keyclue, étape par étape

Source unique du plan du « système UI » : connaissances, agents, garde-fous et pipeline qui
gardent l'interface cohérente avec la direction de l'utilisateur. Une session qui reprend une
étape lit **ce fichier et la section de son étape**, puis les ADR cités.

Références : [ADR 0021](../adr/0021-direction-artistique-bureau-de-l-agence.md) (direction
artistique), [ADR 0022](../adr/0022-animations-et-view-transitions.md) (animations),
[plan de la refonte](refonte-lots.md) (lots 7 à 10), skill `keyclue-design`
(`.claude/skills/keyclue-design/`).

Règles communes :

- Groupe A ne touche que `.claude/`, `CLAUDE.md` et ce fichier ; groupe B part de `master`
  à jour après fusion de la PR #37 (`fix/ui-fondations-audit`, fusionnée).
- Une branche par étape (ou par paire d'étapes parallèles sans fichier commun) ; fusion en
  commit de fusion, CI verte.
- Captures d'écran coûteuses en tokens : seulement les pages et formats touchés, jamais la
  série complète par défaut (skill `ui-captures`).
- Tout changement de direction artistique = nouvel ADR, validé par l'utilisateur.

## Vue d'ensemble

| Étape | Groupe | Branche | Objectif | Dépend de | Statut |
|---|---|---|---|---|---|
| 1 | A | `chore/ui-systeme` | Skill `keyclue-design` | — | Fusionné (PR #38) |
| 4 | A | idem | Agent `ui-designer` en lecture seule, juge des captures | 1 | Fusionné (PR #38) |
| 5 | A | idem | Skills `ui-captures` et `ui-audit` | 4 | Fusionné (PR #38) |
| 6 | A | `chore/ui-plugins` | Plugins UI externes | — | Fait (`ux-ui-audit`, Design) |
| 7 | A | idem | Pipeline UI dans l'orchestrateur, CLAUDE.md | 1, 4, 5 | Fusionné (PR #38) |
| 2a | B | `test/ui-garde-fous` | Test Vitest : aucune couleur hors de `globals.css` | PR #37 | Fusionné (PR #39) |
| 2b | B | `test/ui-garde-fous` | axe avec le tag `wcag22aa` | PR #37 | Fusionné (PR #39, 0 violation) |
| 3 | B | `feat/ui-catalogue` | Page catalogue `/dev/ui` (développement seulement) | 2a, 2b, lots 7 et 8 fusionnés | Fusionné (PR #44) |
| 2c | B | `test/ui-captures-reference` | Captures de référence Playwright + ADR | 3 | Ignoré (hors énoncé, voir `reste-a-faire.md`) |

Ordre du groupe B : 2a et 2b en parallèle, puis 3, puis 2c. Les lots 7 et 8 ayant démarré le
2026-11-19, 3 et 2c attendent leur fusion : 3 partage `fr.ts`/`en.ts` avec eux et doit montrer
leurs composants ; des captures de référence prises avant seraient à refaire. Le lot 9 met
ensuite à jour ses captures de référence.

## Groupe A — connaissances et processus (`.claude/`)

### Étape 1 — Skill `keyclue-design`

- **Objectif** : connaissance de la direction chargée par tout agent qui touche l'UI.
- **Fichiers** : `.claude/skills/keyclue-design/SKILL.md` (`user-invocable: false`),
  `references/jetons.md`, `composants.md`, `regles.md`, `anti-motifs.md`.
- **Note** : condense les ADR 0021 et 0022 et y renvoie ; à mettre à jour quand un composant
  de `src/components/ui/` est ajouté ou qu'un ADR remplace l'un des deux.

### Étape 4 — Agent `ui-designer` resserré

- **Objectif** : audit en lecture seule, mémoire de projet, jugement des captures avant/après.
- **Fichiers** : `.claude/agents/ui-designer.md` (`tools` sans `Edit`, `memory: project`,
  `skills: keyclue-design, task-handoff`).

### Étape 5 — Skills de processus

- **Objectif** : captures avant/après reproductibles et économes ; audit lancé par l'utilisateur.
- **Fichiers** : `.claude/skills/ui-captures/SKILL.md`, `.claude/skills/ui-audit/SKILL.md`
  (`context: fork`, `agent: ui-designer`, `disable-model-invocation: true`, `/ui-audit [pages]`).

### Étape 6 — Plugins (fait le 2026-11-19)

Installés par l'utilisateur : `ux-ui-audit` (mesures dans le navigateur : contraste, cibles,
focus, jetons, parité FR/EN) et `Design` (Anthropic ; seul `accessibility-review` est branché).
Ajoutés aux `skills:` de `ui-designer` et en étape « Mesures » de `/ui-audit`, **sous condition
de la direction** : les mesures sont des faits, les recommandations de style qui sortent des
ADR 0021/0022 sont écartées ou proposées « à valider ». Écartés : `frontend-design` (goûts par
défaut contraires aux ADR), Axe Accessibility (doublon d'axe dans Playwright) ; `audit-suite`
et `react-view-transitions` introuvables au catalogue (lot 9 : docs Next dans `node_modules`).

### Étape 7 — Pipeline UI

- **Fichiers** : `.claude/workflow/orchestrator.md` (section « Pipeline UI », ligne
  `ui-designer`), `CLAUDE.md` (section Structure).

## Groupe B — garde-fous automatiques (après la PR #37)

### Étape 2a — Aucune couleur en dur

- **Objectif** : test Vitest qui échoue si une couleur hex, `rgb(`, `rgba(`, `hsl(`, `oklch(`
  apparaît dans `src/` hors de `src/app/globals.css` (tolérer les fichiers générés et les
  images).
- **Fichiers** : `src/app/design-tokens.test.ts`, `docs/EXIGENCES.md` (DES-03).
- **Fait** : refuse hex, fonctions de couleur et palette Tailwind par défaut ; test d'auto-détection des motifs.

### Étape 2b — axe WCAG 2.2

- **Objectif** : ajouter le tag `wcag22aa` (avec `wcag2a`, `wcag2aa`, `wcag21aa`) dans
  `e2e/a11y.spec.ts` et corriger ce qu'il trouve.
- **Fichiers** : `e2e/a11y.spec.ts`, `docs/EXIGENCES.md` (A11Y-01).
- **Fait** : 0 violation dans les deux thèmes (cibles de 44 px déjà posées par la PR #37).

### Étape 3 — Catalogue `/dev/ui` (hors checkpoint : accord de l'utilisateur requis)

- **Objectif** : chaque composant de `src/components/ui/` dans tous ses états (repos, survol
  forcé, focus, désactivé, erreur), sur `night`, `card` et `paper`, thèmes clair et sombre.
  Accessible seulement en développement (`notFound()` en production). Textes via i18n.
- **Fichiers** : `src/app/dev/ui/page.tsx`, messages i18n, `docs/EXIGENCES.md`.

### Étape 2c — Captures de référence (en dernier)

- **Objectif** : `toHaveScreenshot` sur 5 pages × 2 thèmes + mobile 360, plus `/dev/ui` ;
  références générées en CI Linux (polices et rendu stables), jamais sous Windows.
- **Fichiers** : `e2e/visual.spec.ts`, `e2e/**/*-snapshots/`, workflow CI, **nouvel ADR**
  (décision structurante : outil, plateforme de génération, procédure de mise à jour).

## Points ouverts de l'audit (hors PR #37)

À planifier dans un lot de la refonte ou une correction dédiée ; chacun passe par le pipeline UI.

- Formulaire de connexion encore sur le papier des onglets (`src/components/ui/tabs.tsx`,
  tabpanel `bg-paper`) — **ignoré** (voir `reste-a-faire.md`).
- ~~En-tête mobile sur deux lignes ; seuil `xl` à passer en `md` ; Menu en icône seule sous `sm`.~~
  Fait (`fix/ui-audit-points-ouverts`).
- ~~Filtres de `/rooms` : légendes visibles, pastilles de filtre (pas `dossier-tab`), masqués si
  la liste est vide, état dans l'URL.~~ Fait (`fix/ui-audit-points-ouverts`).
- ~~Panneau Gadgets : icône `SlidersHorizontal` au lieu de la loupe, état Son/Effets en texte
  visible, `aria-pressed`.~~ Fait (`fix/ui-audit-points-ouverts`).
- ~~404 : Kei affiché en double.~~ Fait (`fix/ui-audit-points-ouverts`).
- ~~« ou » avant les boutons GitHub/Discord.~~ Fait (`fix/ui-audit-points-ouverts`).
- ~~`theme-color` et `touch-action: manipulation`.~~ Fait (`fix/ui-audit-points-ouverts`).
- `fx-off` et `prefers-reduced-motion` coupent tout au lieu de fondus de 120 ms (ADR 0022) ;
  durées non exposées à Tailwind. **Ignoré** (voir `reste-a-faire.md`).
- Ombre des fiches en thème clair — **ignoré** (voir `reste-a-faire.md`).
- Champs sur papier (bordure `mist` ≈ 2:1) : le lot 7 a démarré, il ne doit poser aucun champ
  sur le papier (champs dans un `Panel`).
