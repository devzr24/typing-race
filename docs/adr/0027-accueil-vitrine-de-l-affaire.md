# ADR 0027 — Accueil : la vitrine de l'affaire

- **Statut :** proposé (à valider par l'utilisatrice avant le code du lot UI 7)
- **Date :** 2026-11-20
- **Complète :** ADR 0021 (direction artistique) et ADR 0022 (animations), sans les remplacer

## Contexte

L'utilisatrice a validé un essai visuel (hors dépôt, `keyclue-essai/`) inspiré de cinq sites
de jeux et d'histoires, et a demandé « le même UI que l'essai, adapté au backend, avec les
animations ». Les lots UI 2 à 6 reprennent déjà les scènes de l'essai écran par écran, dans le
catalogue de l'ADR 0022. L'accueil de l'essai va plus loin que ce catalogue : grand logotype,
décor en calques, bandeau qui défile, fil lumineux, fichier des suspects, décrets, écran
d'ouverture. L'accueil actuel est sobre et ne porte pas le concept « chaque course est une affaire ».
Un ADR accepté ne se modifie pas : ces ajouts passent par celui-ci.

## Décision

- **L'accueil devient la vitrine de l'affaire**, dans cet ordre : héros, bandeau des dépêches,
  fil de l'affaire (briefing, face-à-face, poursuite, révélation), fichier des suspects, décrets
  de l'Agence, appel final. Toujours un seul bouton principal par écran.
- **Données réelles seulement** (aucun chiffre ni nom inventé), lues côté serveur au rendu de la
  page, en lecture seule, sans temps réel :
  - compteurs « agents en ligne » et « salles ouvertes », masqués à 0 ou si la donnée manque ;
  - dépêches : les dernières courses terminées (8 au plus), avec le **nom d'affichage** du vainqueur,
    sa vitesse et le numéro de la course. **Jamais les invités ni les bots**, **jamais le code d'une
    salle** (une salle privée resterait joignable). Bandeau masqué s'il n'y a aucune course ;
  - suspects : les personnages, camps et niveaux de `src/lib/bots/characters.ts` ; présentations dans
    les messages FR et EN ;
  - décrets : les vraies règles du jeu (salle par code, la mauvaise lettre bloque, bots du Cercle qui
    comblent les places vides).
- **Animations ajoutées au catalogue de l'ADR 0022, pour l'accueil seulement** :
  - logotype « KEYCLUE » pleine largeur qui se déchiffre une fois au chargement (décoratif,
    `aria-hidden` ; le vrai titre reste un `h1`) ;
  - décor du bureau en calques avec une parallaxe légère au défilement et à la souris ;
  - bandeau des dépêches qui défile, en pause au survol et au focus ;
  - point lumineux du fil de l'affaire lié au défilement (animation CSS liée au défilement si le
    navigateur la prend en charge, sinon fil fixe) ;
  - changement de suspect : balayage lumineux et nom qui se déchiffre ;
  - reflet qui passe sur le bouton principal du héros ;
  - **écran d'ouverture « Dossier ouvert »** : à la première visite seulement (cookie), 1,2 s au plus,
    bouton « Passer », superposé à une page déjà rendue côté serveur (il ne retarde pas le contenu).
- **Règles inchangées de l'ADR 0022** : `transform` et `opacity` seulement, jetons de durée, bouton
  « Effets » (`fx-off`) et `prefers-reduced-motion` coupent tout (bandeau statique, pas d'écran
  d'ouverture, pas de parallaxe, fil fixe), aucune nouvelle bibliothèque (ni défilement doux, ni GSAP).
  Sur mobile (< 768 px), la parallaxe à la souris est coupée.
- **Accessibilité** : bandeau lisible comme une liste avec un bouton pause, écran d'ouverture annoncé
  (`role="status"`) et passable au clavier, couleurs toujours accompagnées d'un mot (Agence, Cercle).

## Conséquences

- Le lot UI 7 « Accueil » remplace le lot UX 7 de `docs/architecture/ux-lots.md`.
- Nouveaux composants d'accueil et une lecture serveur pour les compteurs et les dépêches ; aucune
  migration Prisma, aucune écriture en base, aucun changement de Socket.IO.
- Tests : Vitest sur la sélection des dépêches (invités et bots exclus, pas de code de salle) ;
  Playwright sur l'accueil (sections visibles, écran d'ouverture à la première visite seulement,
  rien n'anime en `fx-off`), et `e2e/perf.spec.ts` toujours vert.
- Le décor du héros est préchargé ; le score Lighthouse de l'accueil est vérifié au lot 10.

## Alternatives écartées

- **Garder l'accueil actuel** : en dessous du niveau de l'essai validé, et ne raconte pas l'affaire.
- **Écran d'ouverture à chaque visite** : retarde l'accès et coûte en performance.
- **Chiffres d'exemple ou dépêches inventées** : trompeur ; on masque plutôt la section.
- **Compteurs en temps réel par Socket.IO** : plus de code et de charge pour un gain faible ; à revoir
  plus tard si besoin.
- **Bibliothèques de défilement doux ou d'animation** (Lenis, GSAP) : déjà écartées par l'ADR 0022.
