# ADR 0021 — Direction artistique : le bureau de l'agence

- **Statut :** accepté
- **Date :** 2026-11-18
- **Remplace :** ADR 0010 (direction artistique Keyclue)

## Contexte

La refonte de Keyclue refait toute l'interface ; la logique testée ne change pas. Le concept retenu
est « chaque course est une affaire » : le style suit la tension d'un épisode de détective. Le thème
« Rue néon » de l'ADR 0010 (Monoton, Righteous, Nunito, intro néon, réseau d'indices,
image d'accueil reprenant un personnage existant) ne porte pas ce concept et pose un problème
d'originalité (DES-01, DES-02). Aucune interface ancienne n'est gardée.

## Décision

- **Idée** : le bureau de l'agence, la nuit. Trois matières, un rôle chacune : la **nuit** (fond,
  décors, piste), le **papier** (ce qu'on lit : fiches, rapports, carte de détective, archives),
  le **néon** (ce qu'on fait : boutons, focus, progression, camps). Le thème clair est le même bureau
  le jour : mêmes formes, éclairage différent.
- **Signature** : une coupe en diagonale d'environ 12° (boutons principaux, onglets de classeur,
  barre de progression, face-à-face).
- **Styles** : une base commune « jeu moderne » partout ; seuls deux écrans signatures en sortent,
  le face-à-face (arcade) et la révélation (manga). D'un moment à l'autre ne changent que la matière
  du fond, le cadre et le niveau d'animation, jamais les composants.
- **Jetons** (seulement dans `globals.css`, sombre par défaut / clair) : `night` #0D1120 / #F3EFE6,
  `card` #161C31 / #FFFFFF, `line` #2B3352 / #D8D1C2 (décoratif seulement), `ink` #EEF1F8 / #151A2B,
  `mist` #9BA4C0 / #555D78 (texte secondaire, bordures de champs), `cyan` #2DD4E6 / #00788C
  (Agence, bouton principal, focus), `cercle` #F0418F / #B0154F (bots du Cercle, Corbeau),
  `alert` #FF8A3D / #B83A07 (erreurs seulement, toujours avec icône et texte), `paper` #F1EADB /
  #FFFCF5, `paper-ink` #1C2030, `stamp` #B3123F. Les jetons `neon` et `steel` disparaissent.
- **Contrastes** (vérifiés le 2026-11-18) : toutes les paires texte et fond ≥ 4,5:1 ; par exemple
  `ink` sur `night` 16,6 et 15,1, `cyan` 10,4 et 4,5, `cercle` 5,2 et 6,0, `alert` 8,0 et 5,0,
  `paper-ink` sur `paper` 13,5, texte `night` sur bouton `cyan` 10,4. Bordures de champs ≥ 3:1.
- **Polices** (Google Fonts via `next/font`, avec accents français) : Barlow Condensed (logo, titres,
  boutons, chiffres ; jamais sous 20 px) et Barlow (texte) préchargées ; JetBrains Mono (zone de
  frappe, codes de salle) et Bangers (deux écrans signatures, jamais pour du texte à lire) chargées
  seulement là où elles servent. Petit texte jamais sous 14 px.
- **Formes** : grille de 4 px ; rayon 0 pour le papier (incliné de −1° à 1°), 6 px pour les champs,
  12 px pour les panneaux ; pas d'ombre floue sur la nuit, ombre nette de 2 px pour le papier.
  Icônes Lucide.
- **Personnages** : 7 personnages originaux (Kei le guide, cinq bots, Monsieur Corbeau) et deux
  sbires, en deux camps : l'Agence (cyan) et le Cercle (magenta). Le niveau de bot donne le
  personnage ; un second bot du même niveau devient un sbire de son camp (« Complice du Fantôme »).
  Correspondance calculée à l'affichage, aucune migration. Les personnages sombres reçoivent un
  contour fixe de 1 px de leur couleur de camp sur le thème sombre.
- **Images** : copies WebP dans le dépôt (`public/characters`, `public/decors` : icônes ≈ 128 px,
  bustes ≈ 512 px, décors ≈ 1600 px) ; les PNG originaux restent hors dépôt comme sources de DES-02.
  Sur la piste, des icônes de tête, pas des bustes. Logo et favicon : Kei.
- **Règles** : un seul bouton principal par écran ; papier pour lire, néon pour agir ; une couleur ne
  change jamais de sens ; aucune information portée par la couleur seule ; chaque nom de l'histoire
  est accompagné du mot clair ; focus visible (anneau `cyan` 2 px décalé de 2 px) ; tout reste
  utilisable à 360 px.

## Conséquences

- `globals.css`, l'en-tête et les effets de l'ADR 0010 (intro, slogan tapé, réseau d'indices,
  halo, boutons magnétiques, transition de page) sont supprimés au lot 4, ainsi que
  `public/detective-conan.webp`.
- Le mécanisme de thème de l'ADR 0009 (cookie, pas de flash) est conservé ; seules les valeurs changent.
- Le jeton `cercle` est nouveau ; les composants utilisent `primaryButtonClass` et ses variantes
  redéfinies, jamais une couleur en dur.
- L'écran manga dépend des expressions des personnages (victoire, défaite) : elles sont livrées.

## Alternatives écartées

- **Garder « Rue néon » et ajouter les personnages** : deux identités qui se contredisent.
- **Quatre styles complets** (enquête, arcade, course, manga) : coût trop élevé avant la remise et
  perte d'unité ; d'où une base commune et deux écrans signatures.
- **Orbitron, police machine à écrire, lettres découpées** : trop science-fiction, troisième style,
  ou illisibles.
- **Personnages reprenant l'apparence d'une œuvre existante** : droits et originalité (DES-01).
