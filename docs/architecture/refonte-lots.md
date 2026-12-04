# Plan de la refonte Keyclue, lot par lot

Source unique du plan de la refonte. Chaque session « Lot N » lit **ce fichier et la
section de son lot**, puis les ADR cités : elle n'a rien d'autre à chercher (ni
transcriptions de sessions passées, ni document externe).

Règles communes à tous les lots :

- La logique testée ne change pas ; seule l'interface est refaite. **Aucune ancienne
  interface n'est gardée** (`globals.css`, en-tête, effets actuels) ; les textes i18n et
  l'accessibilité le sont.
- Une branche par lot, créée depuis `master` à jour ; fusion en commit de fusion, sur
  demande, CI verte. Le lot suivant part du `master` qui contient le précédent.
- Fichiers partagés (`src/i18n/messages/fr.ts` et `en.ts`, `package.json`, `globals.css`,
  `docs/`) : un seul agent à la fois, ou modifiés par l'orchestrateur.
- Chaque lot met à jour ses tests Playwright (sélecteurs par rôle et par texte) et
  `docs/EXIGENCES.md`.
- Ne jamais commiter `public/detective-conan.webp` ; aucun personnage ne doit ressembler à
  ceux d'une œuvre existante.
- Images originales (39) : `C:\Users\6336749\Documents\Codex\2026-11-18\original-character-design-modern-anime-manga\outputs`
  (poste d'école ; copies WebP versées au dépôt au lot 4a).

Références de conception : [ADR 0021](../adr/0021-direction-artistique-bureau-de-l-agence.md)
(direction artistique : couleurs, typographie, personnages, composants, pages),
[ADR 0022](../adr/0022-animations-et-view-transitions.md) (animations),
[ADR 0023](../adr/0023-adresses-de-la-refonte.md) (adresses),
[machine à états](machine-a-etats.md) (états du serveur et scènes de la salle).

## Vue d'ensemble

| Lot | Branche | Objectif | Taille | Dépend de | Statut |
|---|---|---|---|---|---|
| 0 | `codex/fix-reprise-et-finalisation` | Finir et fusionner le travail en cours | — | — | Fusionné (PR #27) |
| 1 | `docs/adr-refonte` | ADR 0021 à 0023, correspondance états/scènes | Petit | 0 | Fusionné (PR #28) |
| 2 | `refactor/room-extraction` | Extraire les comportements cachés, sans changement visible | Moyen | 0 (parallèle au 1) | Fusionné (PR #29) |
| 3 | `feat/ui-adresses-refonte` | Nouvelles adresses, redirections, retour après connexion | Moyen | 2 | Fusionné (PR #30) |
| 4 | `feat/ui-fondations` | Jetons, polices, images, composants de base, en-tête, suppression de l'ancienne interface | Grand | 3 | Fusionné (PR #32) |
| 5 | `feat/ui-accueil-compte` | Accueil, connexion, inscription, convocation, 404, erreur | Moyen | 4 | Fusionné (PR #33) |
| 6 | `feat/ui-jouer` | Page Jouer, fiches, « Aucune affaire ouverte » | Moyen | 4 (parallèle au 5) | Fusionné (PR #35) |
| 7 | `feat/ui-salle` | Les quatre scènes, sélecteur d'adversaire, piste, rapport | Grand | 4 | Fusionné (PR #41) |
| 8 | `feat/ui-dossier` | Dossier, archives, grade | Moyen | 4 (parallèle au 7) | Fusionné (PR #40) |
| 9 | `feat/ui-animations` | Catalogue d'animations et View Transitions | Moyen | 5 à 8 | Réparti dans les lots UI (PR #55 à #59, lot UI 7) ; lot UI 2 Salle à faire |
| 10 | `test/qa-refonte` | Contrôle final, documentation, déploiement | Moyen | 9 | À faire |

Mettre à jour la colonne **Statut** (et le numéro de PR) à chaque fusion.

## Lot 0 — Travail en cours (fusionné)

Erreurs restaurées après reconnexion (`wrongPositions`, `currentError`), décompte relancé
après une panne du stockage, enregistrement des résultats retenté, Next.js 16.4.6.

## Lot 1 — ADR et schémas (fusionné)

- ADR 0021 « Direction artistique : le bureau de l'agence » (remplace 0010).
- ADR 0022 « Animations et View Transitions » (remplace 0011).
- ADR 0023 « Adresses de la refonte ».
- `docs/architecture/machine-a-etats.md` : correspondance états du serveur → scènes.

## Lot 2 — Extraction (fusionné)

- `src/app/rooms/[code]/use-room-connection.ts` : événements Socket.IO, décalage d'horloge,
  reconnexion, sortis de `room-view.tsx`.
- `src/lib/routes.ts` : une fonction par adresse (`roomPath(code)`, `roomsPath()`…).
- `typing-zone.tsx` reste branchée sur `typing-state` et `input-batcher`.

## Lot 3 — Adresses (fusionné)

- Routes `/rooms`, `/rooms/[code]`, `/dossier`, `/dossier/archives`.
- Redirections permanentes dans `next.config.ts` (`/salles`, `/room/:code`, `/profile`,
  `/history`).
- Paramètre de retour vérifié côté serveur (chemin interne seulement) dans
  `src/lib/routes.ts` et `src/lib/auth/actions.ts`, avec tests.

## Lot 4 — Fondations de l'interface

**ADR** : 0021 (jetons, typographie, composants), 0022 (bouton Effets, durées).
Découpé en trois sous-lots vérifiés séparément.

- **4a** — `src/app/globals.css` réécrit avec les jetons sombre et clair de l'ADR 0021 ;
  polices par `next/font` dans `src/app/layout.tsx` (Barlow et Barlow Condensed
  préchargées ; JetBrains Mono et Bangers seulement là où elles servent) ; images en WebP
  dans `public/characters/` et `public/decors/` ; favicon de Kei (`src/app/favicon.ico`).
- **4b** — `src/components/ui/` : bouton (4 variantes), fiche, tampon, onglets, carte de
  joueur, champ, champ de code, bulle de Kei, bandeau.
- **4c** — nouvel en-tête (`src/components/site-header.tsx`, `header-navigation.tsx`),
  panneau Gadgets (`preferences.tsx`), logo, lien d'évitement ; **suppression** de
  `src/components/effects.tsx`, `clue-network.tsx`, `motion-effects.tsx`,
  `cursor-halo.tsx`, `deferred-effects.tsx`, `src/app/template.tsx` et des anciens
  jetons. Les pages qui importaient ces fichiers sont adaptées au minimum.

Critère : lint, types, Vitest et Playwright passent ; plus aucune référence aux fichiers
supprimés.

Livré (à connaître pour les lots suivants) : images `public/characters/<nom>-icone.webp`
(128 px) et `<nom>-neutre|victoire|defaite.webp` (512 px ; Kei a aussi `reflexion`, `surpris`),
noms `bourdon`, `complice`, `corbeau`, `doc-vega`, `fantome`, `kei`, `onyx`, `pepin`, `recrue` ;
décors `decor-bureau-nuit`, `decor-ville-vs`. Bouton : variantes `primary`, `secondary`,
`discreet`, `danger`. Bangers pas encore chargée (lot 7). À reprendre au lot 6 : le `h2` du
code de salle dans `lobby-view.tsx` hérite de Barlow Condensed (règle `h1,h2,h3`) au lieu de `font-mono`.

## Lot 5 — Accueil et compte

**ADR** : 0021, 0023. Fichiers : `src/app/page.tsx`, `home-actions.tsx`,
`src/app/login/`, `src/app/register/`, `src/app/invite/[token]/`, nouveaux
`src/app/not-found.tsx` et `src/app/error.tsx` (avec Kei).

Accueil visiteur et inscrit (dernier record, champ de code gardé pour JOIN-01), connexion
à onglets, inscription, convocation. Playwright : parcours visiteur → partie rapide.

Livré pour relecture : composants du lot 4, traductions FR/EN, record limité à la meilleure
course terminée (une ligne lue, calcul `profileStats`), onglets compte/invité, retour `next`
conservé et convocation annoncée seulement pour une salle ou une invitation. Pages 404 et
erreur avec Kei ; réessai par `retry`. Actions serveur inchangées. Spécifications Playwright
adaptées (clavier, mobile, accessibilité, record et parcours visiteur → partie rapide).

## Lot 6 — Jouer (fusionné)

**ADR** : 0021, 0023. Fichiers : `src/app/rooms/page.tsx`, `lobby-view.tsx`, le type
`LobbyRoom` dans `src/lib/rooms/`.

Page à deux colonnes, mur de fiches en direct, filtres en onglets, écran « Aucune affaire
ouverte », bandeau après exclusion. `LobbyRoom` reçoit le nombre de mots, le temps limite
et les niveaux des bots (test Vitest). Playwright : rejoindre par code, par fiche, partie
rapide sans salle.

Livré : `LobbyRoom` porte `wordCount`, `timeLimitSec`, `botLevels` ; filtres en boutons
`dossier-tab` avec `aria-pressed` (style ajouté dans `globals.css`) ; le bouton « Rejoindre »
d'une fiche est sous le papier (le néon `cyan` n'a pas le contraste sur `paper`) ; le code
de salle est un `span.font-mono` dans le titre, car la règle `h1,h2,h3` non stratifiée de
`globals.css` écrase une classe utilitaire posée sur le titre lui-même. Les formulaires
restent ceux de `home-actions.tsx` (lot 5) : le bouton « Rejoindre » du code doit y être
secondaire pour garder un seul bouton principal sur `/rooms`. Le nettoyage de base de
`e2e/jouer.spec.ts` ne tourne que sur une base `localhost`.

## Lot 7 — Salle

**ADR** : 0021 (VS, révélation), 0020 (piste en canvas). Fichiers : `src/app/rooms/[code]/`
(une scène par fichier), `src/components/race-results.tsx`, `src/app/races/[id]/`.
Découpé en trois sous-lots.

- **7a** — briefing, sélecteur d'adversaire, face-à-face (VS). Nouveau module
  `src/lib/bots/characters.ts` : niveau → personnage, premier bot = le personnage,
  suivants = sbires (« Complice du Fantôme », « Recrue de Bourdon ») ; calculé à
  l'affichage, aucune migration (tests Vitest). Messages : arrivée pendant les résultats,
  attente de l'hôte, reconnexion ; pas d'entrée pendant une course.
- **7b** — poursuite : zone de frappe restylée, piste en canvas avec les icônes de tête
  (préchargées une fois, mesure à 30 coureurs), indicateur de reconnexion, vue observateur.
- **7c** — révélation en planche manga, titres selon le vainqueur, rapport `/races/[id]` ;
  `race-results.test.ts` et `races/[id]/page.test.ts` adaptés en gardant leurs garanties.

Livré : `room-view.tsx` aiguille vers `briefing-scene.tsx`, `face-off-scene.tsx`, `chase-scene.tsx`,
`reveal-scene.tsx` (parties communes dans `room-scene-parts.tsx`). Correspondance niveau → personnage
(choisie d'après les images, aucune source antérieure) : NOOB Pépin (Cercle), BEGINNER Bourdon (Agence),
INTERMEDIATE Doc Vega (Agence), EXPERT Onyx (Cercle), IMPOSSIBLE le Fantôme (Cercle) ; sbires
« Complice de … » (Cercle) et « Recrue de … » (Agence), numérotés. Les humains sont dans l'Agence.
Monsieur Corbeau seulement au face-à-face sans bot du Cercle ; absent de la révélation (pas d'image
de victoire/défaite, il ne court pas) ; le vainqueur humain est illustré par Kei `victoire`.
Bangers auto-hébergée (`public/fonts/`, `@font-face` de `src/app/globals.css`) (jeton `font-manga`). Avec Effets coupés
ou mouvement réduit, le face-à-face se réduit au décompte. L'archive `/races/[id]` ne connaît pas le
niveau des bots : icône générique et nom enregistré. Le sélecteur d'adversaire remplace le `<select>`
« Niveau du bot » (sélecteurs e2e : bouton nommé « … bot <Niveau> … », « Lancer l'affaire »).

## Lot 8 — Dossier

**ADR** : 0021, 0023. Fichiers : `src/app/dossier/` (layout à onglets Profil/Archives),
`profile-forms.tsx`, nouveau `src/lib/profile/grade.ts`.

Profil, archives (sans filtres), « Modifier ma carte ». Grade : fonction pure avec seuils
et tests Vitest (premier élément retiré si le temps manque).

## Lot 9 — Animations

**Réparti dans les lots UI de l'essai** (2026-11-20) : les animations du catalogue sont livrées écran
par écran avec chaque lot UI (fondations, course, bilan, en-tête, dossier : PR #55 à #59 ; accueil :
lot UI 7, ADR 0027, voir `ux-lots.md`). Reste le lot UI 2 Salle (briefing). Texte d'origine :

**ADR** : 0022. View Transitions (`<ViewTransition>` de React autour des changements de
scène), fiches au défilement, tampons, cartes retournées, VS, déchiffrement, cases manga,
carte inclinée. Tout passe par le bouton Effets et `prefers-reduced-motion`. Budget :
≥ 50 images/s, processeur ralenti ×4, 30 coureurs.

## Lot 10 — Contrôle final

`npm test`, `npm run test:e2e`, `npm run build`, accessibilité, mobile à 360 px,
Lighthouse ; `docs/EXIGENCES.md` et `docs/DEMARCHE-CREATIVE.md` complétés ; déploiement.

## Brief type d'une session « Lot N »

> Refonte Keyclue, lot N. Lis `docs/architecture/refonte-lots.md` (règles communes et
> section « Lot N ») et les ADR qu'elle cite, puis suis `.claude/workflow/orchestrator.md`.
> Crée la branche indiquée depuis `master` à jour.
