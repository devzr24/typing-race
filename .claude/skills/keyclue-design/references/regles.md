# Règles de l'interface et leurs raisons

## Matières (ADR 0021)

- **Papier pour lire, néon pour agir.** Le papier porte des informations (fiche, rapport) ; il ne
  contient pas de formulaire. Les actions vivent sur la nuit, dans un `Panel`.
- **Un seul niveau de papier.** Pas de fiche dans une fiche, pas de papier sur papier.
- **Une couleur ne change jamais de sens** : `cyan` = Agence/agir, `cercle` = Cercle, `alert` =
  erreur ou action destructrice (« attention : irréversible », bouton `danger`, `ConfirmDialog`),
  `stamp` = tampon. Pas de `cercle` pour un bouton, pas d'`alert` pour décorer.
- **Chaque nom de l'histoire est accompagné du mot clair** (« Affaire » + « course »).

## Hiérarchie

- **Un seul bouton principal par écran** (`primary` ou `hero`) ; les autres actions sont
  `secondary` ou `discreet`. Le point focal doit se voir en un coup d'œil.
- Pas de doublon : une même destination n'apparaît qu'une fois par écran (ex. un seul lien Connexion).
- Titres `font-display` ≥ 20 px (règle hors couche dans `globals.css`) ; texte ≥ 14 px ;
  longueur de ligne ≤ ~75 caractères (`max-w-prose`).

## Accessibilité (WCAG 2.2 AA)

- **Couleur jamais seule** : icône + texte (erreurs, camps, états de salle).
- **Focus visible** : `:focus-visible` 2 px décalé de 2 px ; `cyan` sur nuit, `paper-ink` sur
  papier et onglet actif (déjà dans `globals.css`). Champs (`input`, `select`, `textarea`) : un
  seul trait, la bordure passe en `cyan` et l'anneau s'y colle (`outline-offset: 0`). Jamais `outline: none` sans remplaçant ; le
  focus ne doit pas être masqué par un élément collant (2.4.11).
- **Cibles ≥ 44 px** (`min-h-11`, `icon-frame`) ; WCAG exige 24 px, le projet vise 44.
- **Liens sans soulignement** : un lien d'action isolé = `TextLink` (graisse + icône `ArrowRight`).
  Un lien au milieu d'une phrase garde un trait discret (WCAG 1.4.1) ; ce qui lance une action
  est un `Button`, pas un lien.
- **Actions sensibles** : irréversible ou qui touche les autres (fermer la salle, expulser,
  abandonner) → `ConfirmDialog` ; « Annuler » a le focus, le bouton reprend le verbe, jamais « OK ».
- États d'un bouton bascule : `aria-pressed` + texte visible de l'état.
- Motifs ARIA de l'APG (onglets : flèches, `aria-selected`, `tabIndex` itinérant).
- `prefers-reduced-motion` et `fx-off` respectés (voir Animations).

## Mise en page

- Grille de 4 px (multiples Tailwind entiers : `gap-2`, `p-4`, `p-6`).
- **360 px de large** : rien ne déborde (`min-w-0`, `break-words` sur les textes longs, `flex-wrap`).
- Les deux thèmes se vérifient : un réglage qui marche en sombre peut échouer en clair (ombre,
  contraste de `cyan`).

## Couches CSS (Tailwind 4)

Tailwind 4 range ses utilitaires dans `@layer utilities`. Une règle **hors couche** bat toute
couche, quel que soit l'ordre : une classe maison hors couche écrase `md:hidden`, `p-6`, etc.

- Classes maison (`.button-primary`, `.paper-card`, `.dossier-tab`, `.icon-frame`, `.race-*`…) :
  **dans `@layer components`**, pour que les utilitaires puissent les ajuster.
- Styles de base (`body`, `:focus-visible`, titres) : `@layer base`.
- **Exceptions hors couche, volontaires** (elles doivent gagner) :
  - `html.fx-off …` et `@media (prefers-reduced-motion: reduce)` : coupure des effets prioritaire ;
  - `.typing-mobile` / `.typing-desktop` : bascule clavier/tactile qui doit battre `block`/`hidden` ;
  - `:is(h1, h2, h3):is(.text-sm, .text-lg)` : titres jamais sous 20 px malgré un utilitaire.
- Toute nouvelle exception hors couche porte un commentaire qui dit pourquoi.

## États d'interaction

- Survol perceptible (différence de couleur nette, pas 3 %), via `color-mix` sur les jetons.
- Appui : `translateY(1px)` ; désactivé : `opacity-50` et pas de survol (`:not(:disabled)`).
- Découpes en diagonale portées par un pseudo-élément (`::before` + `clip-path`) : le texte et
  l'anneau de focus restent entiers.

## Animations (ADR 0022)

- Catalogue fermé : rien hors de l'ADR 0022. Trois niveaux : calme (enquête), explosif
  (face-à-face, révélation), immobile (course).
- `transform` et `opacity` seulement (`clip-path` ponctuel au face-à-face). Durées par jetons.
- CSS et `<ViewTransition>` par défaut ; `motion` seulement pour ressorts de cartes et carte de détective.
- `fx-off` / `prefers-reduced-motion` → fondus de 120 ms, aucun tremblement ni flash.
- Budget : ≥ 50 images/s, processeur ×4 (`e2e/perf.spec.ts`) avant de fusionner une animation.

## Techniques modernes

Seulement « Baseline largement disponible » (web.dev/baseline), ou avec un repli sans perte
(`@supports`). Déjà en place : `light-dark()`, `color-mix()`, `clip-path`. Utiles : `:has()`,
requêtes de conteneur, `text-wrap: balance`, `<dialog>`/`popover`, `dvh`.
