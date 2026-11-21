# Composants de base (`src/components/ui/`)

Réutiliser avant d'écrire du balisage. Un nouveau besoin récurrent → nouveau composant ici
(et mise à jour de ce fichier), pas une variante locale dans une page.

| Composant | Fichier | Matière | Quand l'utiliser |
|---|---|---|---|
| `Button` | `button.tsx` | néon | toute action ; `children` est une chaîne (i18n) |
| `Panel` | `panel.tsx` | nuit (`bg-card`, `rounded-xl`, bordure `line`) | **tout formulaire** et bloc d'action ; un seul niveau |
| `PaperCard` | `paper-card.tsx` | papier (`tilt` −1, 0, 1) | contenu à lire : fiche de salle, rapport, archive |
| `Stamp` | `stamp.tsx` | papier | statut tamponné (« Ouverte », « En cours ») sur une fiche |
| `Tabs` | `tabs.tsx` | onglets de classeur (`dossier-tab`) | alterner des **vues** d'un même contenu (motif APG, flèches) |
| `PlayerCard` | `player-card.tsx` | nuit, bord du camp | joueur ou bot ; `camp` donne la couleur, `campLabel` le mot |
| `Field` | `field.tsx` (→ `form-field.tsx`) | champ | saisie avec libellé, aide, erreur (`aria-describedby`) |
| `CodeField` | `code-field.tsx` | champ mono | code de salle (majuscules, pas de correction) |
| `KeiBubble` | `kei-bubble.tsx` | nuit | conseil ou explication de Kei, le guide |
| `Banner` | `banner.tsx` | nuit | message `info` (`role="status"`) ou `error` (`role="alert"`) |
| `ConfirmDialog` | `confirm-dialog.tsx` | nuit (`Panel`, bord haut `alert`, voile `night`) | confirmer une action irréversible ou qui touche les autres : question en titre, conséquence, « Annuler » (focus) + verbe |
| `TextLink` | `text-link.tsx` | néon (`cyan` sur nuit, `paper-ink` sur papier : `tone`) | lien d'action isolé, sans soulignement, flèche qui avance au survol |

## Variantes de `Button`

| Variante | Classe | Usage |
|---|---|---|
| `hero` | `heroButtonClass` | l'action unique d'une page d'accueil ou d'un écran clé (plus grand) |
| `primary` | `primaryButtonClass` | l'action principale de l'écran — **une seule** par écran |
| `secondary` | `buttonClass` | actions secondaires (contour incliné `cyan`) |
| `discreet` | — | action de faible poids (fond teinté au survol, jamais souligné) |
| `danger` | `button-danger` | action destructive : contour incliné `alert`, rempli à 15 % au survol |
| `dangerSolid` | `button-danger-solid` | **seulement** le bouton de confirmation de `ConfirmDialog` (fond `alert`, texte `night`) |

`hero` et `primary` ne coexistent pas sur un même écran. Pour un lien qui ressemble à un bouton,
appliquer la classe (`primaryButtonClass`, `buttonClass`) sur `<Link>`, pas un `<button>` dans un lien.
Texte sur `cyan` : `text-night` (déjà dans la classe).

## Hors de `ui/`

- `src/components/form-field.tsx` : `FormField`, `inputClass`, `selectClass` et les classes de boutons.
- `src/components/gadgets.tsx` : panneau Gadgets (thème, Son, Effets) et contexte des sons et effets.
- `src/components/site-header.tsx`, `header-navigation.tsx` : en-tête et navigation.
- `src/components/avatar.tsx` : photo de profil ou initiale.

## Choisir

- Lire ou agir ? Lire → `PaperCard` ; agir → `Panel` + `Button`.
- Changer de vue (Connexion / Inscription / Invité) → `Tabs`. **Filtrer une liste** → pastilles
  de filtre (`aria-pressed`) ou `<select>`, pas `Tabs` ni `dossier-tab`.
- Lien isolé (« Créer un compte », « Retour aux salles ») → `TextLink`, jamais `underline`.
- Action irréversible ou qui touche les autres → `Button variant="danger"` qui ouvre un `ConfirmDialog`.
- Erreur de champ → prop `error` du `Field` ; erreur de page → `Banner variant="error"`.
- Un personnage parle → `KeiBubble` ; un participant → `PlayerCard`.
