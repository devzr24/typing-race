# Plan des corrections d'UX, lot par lot

Source unique du plan. Une session « Lot N » lit **ce fichier et la section de son lot**, puis
les ADR cités. Origine : les remarques de l'utilisateur du 19 novembre 2026 (essai à deux
joueurs : invité, compte, bot) et le passage complet du plan de test manuel le même jour.

Règles communes :

- Un lot à la fois, dans l'ordre ; une branche par lot depuis `master` à jour ; fusion en
  commit de fusion, sur demande, CI verte. L'utilisateur valide chaque lot avant le suivant.
- La direction artistique reste celle de l'ADR 0021 : on réorganise, on ne redessine pas.
  Tout changement visible passe par le pipeline UI (captures avant/après, `ui-designer`).
- Aucun texte en dur (FR et EN), aucune couleur en dur, effets derrière `fx-off`.
- Chaque lot met à jour ses tests (Vitest pour les règles, Playwright pour les parcours)
  et `docs/EXIGENCES.md`.

## Vue d'ensemble

| Lot | Branche | Objectif | Taille | ADR | Statut |
|---|---|---|---|---|---|
| 1 | `fix/auth-invite-parcours` | Débloquer l'invité (connexion, inscription, partie rapide) | Petit | — | Fusionné (PR #48) |
| 2 | `feat/room-fin-de-course` | Une course ne peut plus rester bloquée par un absent | Moyen | 0024 | Fusionné (PR #49) |
| 3 | `fix/room-zone-de-frappe` | La zone de frappe montre ce que l'on tape | Petit | — | Fusionné (PR #47) |
| 4 | `feat/ui-resultats-pages` | Résultats découpés en pages, même visuel | Moyen | 0025 | Fait (PR #50) |
| 5 | `feat/auth-formulaires` | Afficher/masquer le mot de passe, mots de passe courants refusés | Petit | — | Fait |
| 6 | `feat/room-clarte` | Salle et liste des salles : états, hôte, fermeture (vocabulaire reporté) | Moyen | — | Fait, sans le vocabulaire (reporté après le lot UI 7) |
| 7 | `feat/ui-accueil-vitrine` | Remplacé par le lot UI 7 « Accueil » (vitrine de l'affaire) | Grand | 0027 | Fait, validation visuelle en attente |

## Sessions et parallélisme

Chaque lot a **sa propre session**, dans son propre worktree et sur sa propre branche. Une
session reçoit seulement ce fichier et le numéro de son lot.

| Vague | Lots en parallèle | Condition de départ | Fichiers propres à chaque lot |
|---|---|---|---|
| A | 1, 2, 3, 4 | ce plan fusionné dans `master` | 1 : pages `login`, `register`, `dossier`, accueil, `home-actions.tsx` · 2 : `engine.ts`, `race-runtime.ts`, `chase-scene.tsx` · 3 : `typing-zone.tsx`, `typing-state.ts` · 4 : `reveal-scene.tsx`, `room-scene-parts.tsx`, `room-view.tsx` |
| B | 5 | lot 1 fusionné (mêmes pages de compte) | `login-forms.tsx`, `register-form.tsx`, validation des mots de passe |
| C | 6 | lots 1 à 5 fusionnés et vocabulaire choisi | touche les textes de partout et `lobby-view.tsx` |
| D | 7 | lot 6 fusionné | accueil |

Fichiers partagés par toute la vague A : `src/i18n/messages/fr.ts` et `en.ts`,
`docs/EXIGENCES.md`, `docs/architecture/machine-a-etats.md`. Chaque lot n'y **ajoute** que ses
lignes ; on fusionne les PR une par une, et la branche suivante reprend `master` avant sa
fusion pour résoudre ces conflits. Numéros d'ADR réservés : 0024 (lot 2), 0025 (lot 4),
0026 (lot 6).

Hors lots (TINY, à faire avec le lot 1) : supprimer le worktree oublié
`.claude/worktrees/ui-audit-points-ouverts-*` et ignorer `.claude/worktrees/**` dans
`eslint.config.ts` (381 fausses erreurs de lint).

## Lot 1 — Parcours de l'invité

Constats vérifiés : `/login` et `/register` redirigent toute session, invité compris
(`src/app/login/page.tsx:29`, `src/app/register/page.tsx:20`) : « Aller à la page de
connexion » ne fait rien. `/dossier` renvoie l'invité à l'accueil au lieu de la connexion.
La partie rapide sans salle publique laisse l'invité sans issue. Un compte tout neuf voit
« Bon retour ».

- Connexion et inscription ouvertes à l'invité ; seule une session de compte est redirigée.
  À la connexion ou à l'inscription, le compte remplace la session invité.
- Textes pour l'invité : « Tu joues en invité. Crée un compte pour ouvrir une salle »,
  avec « Créer un compte » (principal) et « Se connecter ».
- Partie rapide sans salle : invité → mêmes deux boutons ; compte → inchangé
  (« Créer une salle publique », déjà conforme).
- `/dossier` pour un invité → connexion avec retour au dossier.
- Accueil d'un compte sans course : « Bienvenue » au lieu de « Bon retour ».

Tests : Playwright (invité → connexion → compte → créer une salle).

## Lot 2 — Fin de course

Constat reproduit : contre le Fantôme et Pépin, sans temps maximal, les deux bots arrivent
(18 s et 152 s) et la course reste « En course » tant que l'humain inactif n'abandonne pas.
Dans l'essai de l'utilisateur, le gagnant a fini à 138 s et les résultats sont arrivés à
983 s. Cause : `isOver` attend que tous les coureurs aient fini (`src/lib/race/engine.ts:142`).

- Inactivité : un coureur humain sans frappe acceptée pendant 60 s (ou qui n'a rien tapé
  60 s après le départ) est marqué abandonné par le serveur. C'est un abandon : compatible
  avec COURSE-09.
- Quand il ne reste que des bots en course, le serveur calcule leur arrivée à partir de leur
  vitesse et de leur graine, et termine la course tout de suite (même classement que s'ils
  avaient tapé jusqu'au bout).
- Coureur arrivé : bandeau « Tu as terminé 1er · en attente de : teste (11 %) » au lieu du
  seul « Résultat provisoire ».
- À vérifier au passage : le Fantôme finit à 135 MPM net pour une plage annoncée de 140 à 170.

ADR 0024 (complète l'ADR 0018) ; machine à états et EXIGENCES (COURSE-01, COURSE-09) à jour.
Tests : Vitest (inactivité, fin anticipée des bots), Playwright (arrivée → résultats sans attente).

## Lot 3 — Zone de frappe

Constat : le champ est vidé à chaque touche (`typing-zone.tsx:106`) ; il paraît mort.

- Le champ affiche le mot en cours et se vide à l'espace validé ; la faute reste surlignée
  dans le texte au-dessus. Le protocole (`seq`, `keys`) ne change pas.

Tests : Playwright (le champ montre la saisie, collage toujours refusé).

## Lot 4 — Résultats en pages

Constat : la scène des résultats fait environ 4,6 écrans (3 500 px pour 768 px de haut) :
planche manga, rapport, podium, tableau, graphique, clavier, puis toute la salle.

On garde chaque visuel tel quel, réparti en pages avec une barre d'étapes :

1. **Révélation** : la planche manga actuelle.
2. **Rapport** : rang, MPM, précision, podium, classement complet.
3. **Analyse** : évolution du MPM, touches manquées.
4. **Prochaine course** : réglages, bots, invitations, participants.

- « Suivant » / « Précédent » et onglets atteignables au clavier ; page dans l'adresse
  (retour arrière du navigateur) ; focus déplacé sur le titre à chaque page.
- Barre d'actions toujours visible : « Nouvelle course » (hôte), « Quitter la salle »
  (remplace « Retour à l'accueil », qui faisait quitter la salle sans le dire). Non-hôte :
  « Tu restes dans la salle ; l'hôte lancera la prochaine course ».
- Compteur de participants : humains et bots (« Participants (1) » s'affiche aujourd'hui
  avec quatre cartes), dans `room-scene-parts.tsx`.
- Transition entre pages derrière `fx-off` et `prefers-reduced-motion` (ADR 0022).

ADR 0025. Pipeline UI complet (audit de la scène, captures avant/après).

## Lot 5 — Formulaires de compte

- Bouton afficher/masquer sur chaque mot de passe (connexion, inscription), nom accessible
  et état annoncé (`aria-pressed`) ; suppression du champ « Confirmer » (non exigé).
- Refus des mots de passe courants (liste locale, NIST 800-63B) : « password » est accepté
  aujourd'hui.
- Retrait du bandeau « Connecte-toi pour reprendre là où tu en étais » de l'inscription.

Tests : Vitest (liste), Playwright (afficher/masquer au clavier).

## Lot 6 — Clarté de la salle et de la liste

- Transfert d'hôte annoncé : « Tu es maintenant l'hôte » ; confirmation avant
  « Fermer la salle ».
- Liste des salles : salles joignables d'abord ; salle en course grisée avec « Tu pourras
  entrer aux résultats ». Message du code : « Une course est en cours dans cette salle,
  réessaie dans un moment » au lieu de « n'accepte plus ».
- Vocabulaire unique (salle / course, ou affaire / manche) : choix de l'utilisateur. **Reporté après le lot UI 7**
  (ADR 0027), qui réécrit des textes partout ; le numéro 0026 est pris par l'hébergement VPS, l'ADR du vocabulaire
  prendra le prochain numéro libre.

Statut (2026-11-21) : fait sans le vocabulaire. Confirmation avant « Fermer la salle » déjà livrée (PR #55).
Ajouts tirés de l'audit `audit-accueil.md` : point 4 (`/rooms` : une seule couche de titre, ligne d'aide + lien pour
le visiteur et l'invité au lieu de « Créer une salle ») et point 6 (fiches de salle compactes, niveaux de bots
dédupliqués, case spectateur seulement si la salle est pleine). Tests : `src/lib/rooms/lobby-clarte.test.ts`,
`e2e/room-clarte.spec.ts`.

## Lot 7 — Accueil (remplacé par le lot UI 7, ADR 0027)

L'audit `ui-designer` (`docs/architecture/audit-accueil.md`, points 1, 2, 3, 5 et 7
repris) a été suivi de l'essai visuel validé par l'utilisatrice. L'ADR 0027 « Accueil : la vitrine
de l'affaire » remplace ce lot : l'accueil devient la vitrine de l'affaire, avec les animations de
l'essai et uniquement des données réelles.

Branche `feat/ui-accueil-vitrine`, deux sous-lots en parallèle sans fichier commun
(zones séparées dans `globals.css` et les messages) :

| Sous-lot | Objectif | Fichiers | Statut |
|---|---|---|---|
| 7A | Héros (logotype, décor en calques, parallaxe), compteurs, dépêches, suspects, décrets, appel final, écran d'ouverture ; parcours du visiteur sans erreur, champ de code conservé (JOIN-01) | `src/app/page.tsx`, `home-actions.tsx`, `src/components/home/`, `src/lib/home/dispatches.ts`, `counters.ts` | Fait |
| 7B | Fil de l'affaire et ses quatre scènes en démonstration (briefing, face-à-face rejouable, poursuite jouable sans serveur, cases manga), carte de détective (vrai profil ou « Exemple ») | `src/components/home/case-thread/`, `home-detective.tsx`, `src/lib/home/chase-demo.ts` | Fait |

Hors lot : les fiches de salles qui s'épinglent sur la page Jouer (`src/app/rooms/`, réservé au lot UI 2 Salle).
