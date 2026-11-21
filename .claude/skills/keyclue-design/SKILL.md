---
name: keyclue-design
description: Pour tout travail qui touche l'interface de Keyclue (composants, pages, styles, audit, captures) — direction artistique « bureau de l'agence » condensée (jetons, composants de src/components/ui, règles, anti-motifs). À charger avant d'écrire, relire ou juger du code visuel.
user-invocable: false
---
# Keyclue — direction de l'interface

La direction appartient à l'utilisateur. Sources faisant foi : ADR 0021 (direction artistique) et
ADR 0022 (animations) dans `docs/adr/`. Ce skill les condense ; en cas d'écart, les ADR priment.
Tu améliores l'**exécution** (hiérarchie, espacement, états, accessibilité, finition) ; toute
nouvelle couleur, police, forme ou concept est une **proposition** → nouvel ADR validé par l'utilisateur.

## L'idée en une phrase

Le bureau de l'agence, la nuit. Trois matières, un rôle chacune :
- **nuit** (`night`, `card`) : fond, décors, piste ;
- **papier** (`paper`, `paper-ink`, `stamp`) : ce qu'on **lit** (fiches, rapports, archives) ;
- **néon** (`cyan`, `cercle`) : ce qu'on **fait** (boutons, focus, progression, camps).

Le thème clair est le même bureau le jour. Signature : coupe en diagonale d'environ 12°.

## Règles qui ne se discutent pas

1. Couleurs, polices, durées : **uniquement** les jetons de `src/app/globals.css`. Jamais de hex,
   `rgb()`, `hsl()` ni durée en ms ailleurs. Détail : [jetons](references/jetons.md).
2. Aucun texte en dur : tout passe par `src/i18n/messages/fr.ts` et `en.ts`.
3. Réutiliser `src/components/ui/` avant d'écrire du balisage : [composants](references/composants.md).
4. Un seul bouton principal (`primary` ou `hero`) par écran.
5. Formulaires dans un `Panel` (`bg-card`), jamais sur le papier.
6. Couleur jamais seule : icône + texte (erreurs `alert` toujours avec `CircleAlert`). `alert` sert
   aussi aux actions destructrices (`danger`, `ConfirmDialog`).
7. Focus visible : anneau 2 px décalé de 2 px, `cyan` sur nuit, `paper-ink` sur papier ; champs :
   bordure `cyan` et anneau collé (un seul trait). Liens isolés : `TextLink`, jamais `underline`.
8. Cibles ≥ 44 px (`min-h-11`), petit texte ≥ 14 px, titres en `font-display` ≥ 20 px.
9. Tout tient à 360 px de large, sans défilement horizontal.
10. Animations : `transform`/`opacity` seulement, coupées par `fx-off` et `prefers-reduced-motion`,
    durées par jetons (`--duration-*`).
11. Classes maison de `globals.css` dans `@layer components` (sinon elles battent les utilitaires
    Tailwind) ; exceptions listées dans [règles](references/regles.md).

Règles complètes et raisons : [regles.md](references/regles.md).
Erreurs déjà commises à ne pas reproduire : [anti-motifs.md](references/anti-motifs.md).

## Avant d'écrire du code UI

- Lire le composant de base concerné et la partie de `globals.css` qu'il utilise.
- Next 16 diffère de la mémoire : guide utile dans `node_modules/next/dist/docs/`.
- Se demander pour chaque élément : matière (nuit, papier, néon) ? lire ou agir ? quel jeton ?
- Prévoir les états : repos, survol, appui, focus, désactivé, erreur, vide, chargement.
- Vérifier les deux thèmes (`light-dark()` dans les jetons) et 360 px.

## Avant de juger une capture

Grille rapide, dans l'ordre :
1. Point focal unique ? Un seul bouton principal ?
2. Bonne matière pour chaque bloc (papier = lecture, panneau `card` = action) ? Pas de papier emboîté ?
3. Rythme sur la grille de 4 px, alignements, densité.
4. États visibles (survol perceptible, focus lisible sur sa matière) ?
5. Lisibilité : tailles, contrastes, longueur de ligne ; mobile 360 px ; thème clair.
6. Anti-motifs connus ([anti-motifs.md](references/anti-motifs.md)).

Chaque constat : écran, ce qu'on voit, correction, fichier, et « dans la direction » ou
« change la direction (à valider) ».

## Où regarder

| Besoin | Fichier |
|---|---|
| Jetons, couches CSS | `src/app/globals.css` |
| Classes de boutons, champ | `src/components/form-field.tsx` |
| Composants de base | `src/components/ui/` |
| Panneau Gadgets (thème, Son, Effets) | `src/components/gadgets.tsx` |
| Images | `public/characters/`, `public/decors/` |
| Plan du système UI, points ouverts | `docs/architecture/systeme-ui.md` |
