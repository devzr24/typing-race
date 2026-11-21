# Jetons (ADR 0021, 0022)

Définis **seulement** dans `src/app/globals.css` (`@theme` pour couleurs et polices,
`:root` pour les durées). Couleurs en `light-dark(clair, sombre)` : un seul jeton sert aux deux
thèmes, la classe `light`/`dark` sur `<html>` (cookie `theme`, ADR 0009) force `color-scheme`.

## Couleurs (sombre / clair) et rôle unique

| Jeton | Sombre | Clair | Rôle — n'en change jamais |
|---|---|---|---|
| `night` | #0D1120 | #F3EFE6 | fond ; texte sur bouton `cyan` |
| `card` | #161C31 | #FFFFFF | panneaux d'action, formulaires, cartes de joueur |
| `line` | #2B3352 | #D8D1C2 | **décoratif seulement** (séparateurs, contours de panneau) |
| `ink` | #EEF1F8 | #151A2B | texte principal |
| `mist` | #9BA4C0 | #555D78 | texte secondaire, bordures de champs, placeholders |
| `cyan` | #2DD4E6 | #00788C | l'Agence, bouton principal, focus, progression |
| `cercle` | #F0418F | #B0154F | bots du Cercle, Monsieur Corbeau |
| `alert` | #FF8A3D | #B83A07 | erreurs (toujours icône + texte) et actions destructrices (`danger`, `ConfirmDialog`) |
| `paper` | #F1EADB | #FFFCF5 | fiches, rapports, archives (lecture) |
| `paper-ink` | #1C2030 | #1C2030 | texte et focus sur papier, ombre nette du papier |
| `stamp` | #B3123F | #B3123F | tampons |

Utilitaires Tailwind : `bg-night`, `text-ink`, `border-mist`, `text-cercle`… Variantes calculées
(survol) : `color-mix(in oklab, var(--color-cyan), var(--color-ink) 15%)` dans `globals.css`,
jamais une nouvelle valeur.

## Contrastes vérifiés (2026-11-18, sombre / clair)

Toutes les paires texte/fond ≥ 4,5:1. Repères : `ink`/`night` 16,6 et 15,1 ; `cyan` 10,4 et 4,5 ;
`cercle` 5,2 et 6,0 ; `alert` 8,0 et 5,0 ; `paper-ink`/`paper` 13,5 ; `night` sur `cyan` 10,4.
Bordures de champs ≥ 3:1 **sur `night` et `card`** — pas sur `paper` (`mist` ≈ 2:1, point ouvert).
`line` n'atteint pas 3:1 : jamais pour une bordure qui porte une information.
`cyan` en clair est à la limite (4,5) : pas de `cyan` sur `card` grisé ni en opacité réduite pour du texte.

## Polices

| Classe | Police | Graisses chargées | Usage |
|---|---|---|---|
| `font-logo` | Barlow Condensed italique | 800 | logo seulement |
| `font-display` | Barlow Condensed | 600, 800 | titres, boutons, chiffres — **jamais sous 20 px** |
| `font-sans` | Barlow | 400, 500, 600 | texte courant (défaut du `body`) |
| `font-mono` | JetBrains Mono | (variable, non préchargée) | zone de frappe, codes de salle |
| Bangers | — | chargée seulement là | face-à-face et révélation, jamais du texte à lire |

Graisses utilisables : `font-display` → `font-semibold` (600) ou `font-extrabold` (800) ;
`font-sans` → `font-normal`, `font-medium`, `font-semibold`. Toute autre graisse est synthétisée
par le navigateur (voir anti-motifs). `--text-xs` vaut 14 px : rien n'est plus petit.

## Formes

Grille de 4 px. Rayons : 0 pour le papier (incliné de −1° à 1° via `data-tilt`), 6 px (`rounded-md`)
pour les champs, 12 px (`rounded-xl`) pour les panneaux. Pas d'ombre floue sur la nuit ; ombre nette
de 2 px (`paper-ink`) pour le papier. Coupe diagonale 12° : boutons, onglets de classeur, progression.
Icônes Lucide (`lucide-react`), `aria-hidden` quand un texte les accompagne.

## Durées et courbe (ADR 0022)

| Jeton | Valeur | Usage |
|---|---|---|
| `--duration-instant` | 120 ms | survol, appui ; fondu de repli quand les effets sont coupés |
| `--duration-quick` | 200 ms | panneau, onglet |
| `--duration-scene` | 320 ms | changement de scène, View Transitions |
| `--duration-impact` | 600 ms | tampon, VS, case manga |

Une seule courbe `--ease` (départ rapide, arrivée douce) ; léger rebond seulement pour tampons
et cartes. Les durées ne sont pas encore exposées à Tailwind (point ouvert) : les utiliser en CSS
(`var(--duration-instant)`) dans `globals.css`.
