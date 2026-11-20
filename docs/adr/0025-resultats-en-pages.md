# ADR 0025 — Résultats de la salle découpés en pages

- **Statut :** accepté
- **Date :** 2026-11-19

## Contexte

La scène des résultats d'une salle (`RESULTATS`) empile la planche manga, le rapport d'enquête,
le podium, le classement, le graphique, le clavier des touches manquées puis toute la salle :
environ 3 600 px, soit 4,6 écrans. « Nouvelle course » se trouve au troisième écran, et
« Retour à l'accueil » fait quitter la salle sans le dire. L'utilisateur veut garder le visuel
de chaque bloc (ADR 0021) et seulement le répartir.

## Décision

- **Quatre pages**, une seule rendue à la fois : Révélation (planche manga), Rapport (chiffres,
  podium, classement, lien vers les résultats enregistrés), Analyse (graphique et clavier, dans le
  même cadre papier), Prochaine course (réglages, bots, invitations, participants, fermeture).
- **Étape dans l'adresse** : `?etape=revelation|rapport|analyse|suite`, Révélation par défaut
  (paramètre absent ou inconnu). Changement d'étape par `window.history.pushState`, lu par
  `useSearchParams` : pas d'aller-retour serveur, retour arrière du navigateur fonctionnel. Le
  paramètre est purgé hors `RESULTATS` : une nouvelle course repart de la Révélation.
- **Barre d'étapes en liens** (`<nav>` + `aria-current="page"`, composant `StepNav`), pas en
  onglets ARIA : chaque étape est une adresse. Focus déplacé sur le titre `h1` après chaque
  changement d'étape, jamais au premier rendu ; aucune région live en plus.
- **Barre d'actions collée en bas d'écran** : « Nouvelle course » (hôte) et « Quitter la salle »,
  qui remplace « Retour à l'accueil » ; pour le non-hôte, « Tu restes dans la salle ; l'hôte
  lancera la prochaine course ». L'erreur d'une action y est aussi affichée. Un `scroll-padding`
  empêche la barre de masquer l'élément focalisé (WCAG 2.4.11).
- **Rapport partagé** : `RaceResults` est scindé en `RaceReport` et `RaceAnalysis` ; la page
  `/races/[id]` rend toujours les deux, à l'identique.
- Transition entre pages : fondu d'opacité court, coupé par « Effets » et
  `prefers-reduced-motion` (ADR 0022).

## Conséquences

- La scène tient en une à deux hauteurs d'écran par page ; les actions restent visibles.
- Le compteur « Participants (n) » compte aussi les bots affichés.
- Les tests de bout en bout qui lisent le rapport doivent d'abord ouvrir l'étape voulue.

## Alternatives écartées

- **Composant `Tabs`** (onglets ARIA) : état local sans adresse, flèches imposées, panneaux papier.
- **`router.push`** : rejoue la page serveur (adhésion à la salle, base) à chaque clic.
- **Garder une seule page et ajouter une table des matières** : n'enlève pas la longueur ni le
  problème des actions hors écran.
- **Réduire les doublons de la planche** (tampon et verdict répétés) : changement de direction,
  écarté par l'utilisateur pour ce lot.
