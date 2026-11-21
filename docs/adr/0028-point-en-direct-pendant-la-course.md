# ADR 0028 — Point « en direct » qui pulse pendant la course

- **Statut :** accepté
- **Date :** 2026-11-20
- **Complète :** ADR 0022 (animations et View Transitions), sans le remplacer

## Contexte

L'audit UI du 2026-11-20 (R2) constate que rien ne dit « en direct » pendant la poursuite. Le lot
UI 3 « Course » ajoute un bandeau d'affaire en cours (bande `cyan`, pastille « ● EN DIRECT »,
chronomètre), repris de l'essai visuel validé par l'utilisateur, où le point de la pastille pulse.
L'ADR 0022 veut une course **immobile** et n'y autorise que deux animations : le déchiffrement des
lettres et l'éclair d'indice. Un ADR accepté ne se modifie pas : l'ajout passe par ce nouvel ADR.

## Décision

- Le catalogue de la poursuite de l'ADR 0022 gagne une troisième animation : le **point de la
  pastille « EN DIRECT »** pulse (un anneau qui grandit et s'efface).
- Réalisation : pseudo-élément animé en `transform: scale` et `opacity` seulement (pas d'ombre
  animée), une boucle lente sur un seul élément, hors du canvas de la piste.
- Le point n'est jamais seul : il accompagne le texte « EN DIRECT ».
- Coupures de l'ADR 0022 inchangées : bouton « Effets » (`fx-off`) et `prefers-reduced-motion` →
  point fixe.
- Budget inchangé : `e2e/perf.spec.ts` (≥ 50 images/s, 30 coureurs, processeur ×4) doit rester vert.

## Conséquences

- Tout le reste de la course reste immobile ; aucune autre animation n'est ajoutée par cet ADR.
- Le chronomètre du bandeau change de texte chaque seconde mais n'est pas animé.

## Alternatives écartées

- **Point fixe** (recommandation de l'audit par défaut) : conforme à l'ADR 0022, mais moins
  parlant que l'essai validé par l'utilisateur.
- **Ombre portée animée (`box-shadow`)**, comme dans l'essai : repeint à chaque image, contraire à
  la règle `transform`/`opacity` de l'ADR 0022.
