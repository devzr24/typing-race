# ADR 0023 — Adresses de la refonte et retour après connexion

- **Statut :** accepté
- **Date :** 2026-11-18

## Contexte

La refonte réorganise les pages : « Jouer » réunit partie rapide, code, création et salles
publiques ; historique et profil deviennent un « Dossier » à deux onglets. Aujourd'hui toute
connexion renvoie vers `/` (`redirectTo: "/"` dans `src/lib/auth/actions.ts`) : un lien
d'invitation ou de salle ouvert par une personne déconnectée est perdu. Les adresses sont écrites
en dur dans les pages et les actions.

## Décision

- **Adresses cibles** : `/`, `/login`, `/register`, `/rooms` (Jouer), `/rooms/[code]` (salle),
  `/invite/[token]` (inchangée), `/races/[id]` (inchangée), `/dossier` (profil),
  `/dossier/archives` (historique paginé). `/dossier` et `/dossier/archives` partagent un layout
  à onglets.
- **Redirections permanentes** dans `next.config.ts` : `/salles` → `/rooms`, `/room/:code` →
  `/rooms/:code`, `/profile` → `/dossier`, `/history` → `/dossier/archives` (paramètre `page` conservé).
- **Une seule source** : `src/lib/routes.ts` fournit une fonction par adresse (`roomPath(code)`…) ;
  aucune adresse écrite en dur ailleurs (lot 2 pour l'extraction, lot 3 pour les nouvelles valeurs).
- **Retour après connexion** : paramètre `next` sur `/login` et `/register`, validé côté serveur :
  accepté seulement s'il commence par un seul `/`, sans `//`, sans `\`, sans schéma ni caractère de
  contrôle ; sinon `/`. Il est transmis comme `redirectTo` à Auth.js pour GitHub, Discord, mot de
  passe et invité. Retour selon le départ : invitation ou salle → la salle ; partie rapide →
  recherche relancée ; Mon dossier → le dossier ; sinon l'accueil. L'écran de connexion l'explique
  (« Une convocation vous attend »).
- **Après une expulsion ou un départ** : retour sur `/rooms` avec le message en bandeau.

## Conséquences

- Les anciens liens partagés (`/room/ABCD`) continuent de marcher.
- Tests Vitest de la validation du chemin de retour (adresse externe, `//`, `\`, schémas) ;
  test Playwright : invitation ouverte déconnecté → connexion → arrivée dans la salle.
- Les tests et sélecteurs Playwright qui visent les anciennes adresses sont mis à jour au lot 3.
- Auth.js valide déjà que `redirectTo` reste sur le même domaine ; la validation serveur reste
  nécessaire pour refuser les chemins ambigus et choisir le repli.

## Alternatives écartées

- **Garder les adresses françaises** (`/salles`, `/room`) : mélange de langues dans les adresses et
  route `/room` au singulier pour une liste au pluriel.
- **Retour mémorisé dans un cookie** : état caché, plus difficile à tester qu'un paramètre validé.
- **Accepter toute URL du même domaine sans validation propre** : on dépendrait d'un comportement
  interne d'Auth.js pour la sécurité (redirection ouverte).
