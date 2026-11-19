# ADR 0022 — Animations et View Transitions

- **Statut :** accepté
- **Date :** 2026-11-18
- **Remplace :** ADR 0011 (animations : motion, CSS composité et budget de performance)
- **Conserve :** ADR 0020 (piste en canvas, sans interpolation)

## Contexte

Les effets de l'ADR 0011 (logo qui vacille, halo du curseur, boutons magnétiques, réseau d'indices,
transition de page par `template.tsx`) disparaissent avec l'ancienne interface (ADR 0021). La refonte
veut des animations qui racontent chaque moment de l'affaire, sans gêner la course ni sortir du
budget de PERF-03. Next 16.4 et React 19.3 fournissent `<ViewTransition>` sans configuration ; sans
prise en charge du navigateur, la page marche sans l'animation.

## Décision

- **Trois niveaux** : calme sur les pages d'enquête, explosif au face-à-face et à la révélation,
  immobile pendant la course.
- **Catalogue** (et rien d'autre) :
  - entre les pages : `<ViewTransition>` de React ; la fiche d'une salle devient le dossier du briefing ;
  - enquête : fiches qui s'épinglent au défilement (animations CSS liées au défilement), tampon qui
    s'écrase quand une salle passe de « Ouverte » à « En cours » ;
  - briefing : cartes de joueurs avec ressort, carte d'adversaire retournée en 3D au choix ;
  - face-à-face (3 s) : écran coupé en diagonale, camps qui arrivent de chaque côté, « VS » qui
    frappe, puis 3, 2, 1 ;
  - poursuite : lettres qui se déchiffrent à la frappe, éclair bref pour un indice (bonus) ;
  - révélation : cases manga une à une, image « impact » du vainqueur, tampon « Affaire résolue ! » ;
  - dossier : carte de détective qui s'incline vers la souris avec reflet, grade frappé en tampon.
- **Changements de scène de la salle** : ils viennent du serveur, pas d'une navigation ; la mise à
  jour d'état qui change de scène est enveloppée dans `startTransition` sous un `<ViewTransition>`.
- **Jetons de durée** (dans `globals.css`) : `instant` 120 ms (survol, appui), `quick` 200 ms
  (panneau, onglet), `scene` 320 ms (scène, View Transitions), `impact` 600 ms (tampon, VS, case).
  Une seule courbe (départ rapide, arrivée douce) ; un léger rebond seulement pour tampons et cartes.
- **Outils** : CSS et `<ViewTransition>` par défaut ; `motion` (`motion/react`) seulement pour les
  ressorts des cartes et l'inclinaison de la carte de détective.
- **Propriétés** : uniquement `transform` et `opacity` (et `clip-path` ponctuel dans le face-à-face,
  hors course).
- **Coupures** : bouton « Effets » (classe `fx-off`, cookie `fx`) et `prefers-reduced-motion` →
  simples fondus de 120 ms, aucun tremblement ni flash ; le face-à-face devient un décompte 3, 2, 1
  sur fond fixe.
- **Budget** : ≥ 50 images/s avec 30 coureurs, processeur ralenti ×4 (`e2e/perf.spec.ts`), vérifié
  avant de fusionner tout lot qui ajoute une animation.

## Conséquences

- `src/app/template.tsx`, `motion-effects.tsx`, `cursor-halo.tsx`, `deferred-effects.tsx`,
  `effects.tsx` et `clue-network.tsx` sont supprimés au lot 4 ; les sons et le bouton « Effets » sont
  réécrits dans le panneau Gadgets.
- La course ne reçoit que deux animations (déchiffrement, éclair d'indice) ; la piste reste celle de
  l'ADR 0020 avec un nouveau dessin et des icônes préchargées en petite taille.
- Les animations arrivent au lot 9, une fois les pages en place ; le site doit être complet sans elles.
- Les écrans signatures sont annoncés aux lecteurs d'écran par un texte, pas par l'animation.

## Alternatives écartées

- **Tout en motion** : rendu dépendant du JavaScript, poids, et les View Transitions natives
  couvrent les changements de page.
- **GSAP, Three.js** : licence, poids, disproportionné.
- **Animer la course** (piste interpolée, secousses) : coûte des images par seconde (ADR 0020) et
  gêne la concentration.
