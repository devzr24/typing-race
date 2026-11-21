@AGENTS.md
@.claude/workflow/orchestrator.md

# Typing Race — projet scolaire (cours Web V)

Plateforme de courses de dactylographie multijoueurs en temps réel.

## Règle d'or

**On n'implémente que ce que le checkpoint en cours demande.** Pas d'anticipation :
si une fonctionnalité (course, statistiques, bots, authentification, salles…) n'est pas
explicitement demandée par le checkpoint, on ne la code pas, même partiellement.

## Contraintes non négociables

- **Next.js (App Router) + React**, **TypeScript uniquement** : aucun fichier `.js`/`.mjs`
  quand une version `.ts` est possible (`next.config.ts`, `eslint.config.ts`, `prisma.config.ts`…).
- **Tailwind CSS** pour le style.
- **PostgreSQL + Prisma** (Prisma 7, adaptateur `@prisma/adapter-pg`).
- **Hébergement sur VPS** (ADR 0026, remplace Railway) : Caddy pour HTTPS, service systemd,
  déploiement à chaque push sur `master` par une action GitHub.
- **Temps réel fait maison** : Socket.IO sur le serveur Node personnalisé `server.ts`,
  qui sert aussi Next.js sur le même port. **Aucun service temps réel externe**
  (pas de Pusher, Ably, Supabase Realtime, etc.).

## Structure

- `server.ts` — serveur HTTP unique : Next.js + Socket.IO, port lu depuis `PORT`.
- `src/app/` — pages (App Router).
- `src/server/` — code exécuté côté serveur Node (config, plus tard : logique Socket.IO).
- `src/lib/prisma.ts` — instance unique de Prisma Client.
- `prisma/schema.prisma` — schéma de la base ; client généré dans `src/generated/prisma` (ignoré par Git).
- `src/auth.ts` — configuration Auth.js (GitHub, Discord, nom d'utilisateur + mot de passe, invité).
- `src/lib/auth/` — règles de validation, hachage scrypt, actions serveur des formulaires.
- `src/app/login`, `src/app/register` — pages de connexion et d'inscription.
- `src/lib/rooms/` — salles : codes, service (créer/rejoindre/quitter/transfert d'hôte), stockage
  Prisma et en mémoire (tests), actions serveur, événements Socket.IO typés.
- `src/server/` — côté Socket.IO : identité tirée du cookie Auth.js, abonnements aux salles,
  départs différés ; `realtime.ts` partage l'instance Socket.IO avec les actions de Next.
- `src/app/rooms/[code]` — page de salle (liste des participants en direct).
- `src/i18n/` — langues (ADR 0009) : `messages/fr.ts` (référence) et `en.ts`, `format()`,
  `errorText()`, lecture des cookies `lang`/`theme`.
- `src/app/globals.css` — SEUL endroit des couleurs, polices, durées et effets visuels (ADR 0021 et 0022).
- `src/components/ui/` — composants de base : bouton (principal, secondaire, discret, danger), fiche,
  tampon, onglets, barre d'étapes en liens, carte de joueur, champ, champ de code, bulle de Kei, bandeau.
- `src/components/gadgets.tsx` — panneau Gadgets (thème, Son, Effets) et contexte des sons et effets.
- `public/characters/`, `public/decors/` — images WebP des personnages (icônes 128 px, bustes 512 px) et décors.
- `.claude/` — travail multi-agents : règles d'orchestration (`workflow/`), pont vers Codex
  (`scripts/delegate.ts`), sous-agents Claude (`agents/`) et skills.
- Système UI : skills `keyclue-design` (direction condensée, chargée par tout agent qui touche l'UI),
  `ui-captures` (captures avant/après économes) et `ui-audit` (`/ui-audit [pages]`) ; plan, garde-fous
  à venir et points ouverts dans `docs/architecture/systeme-ui.md`.
- `docs/adr/` — décisions d'architecture (ADR). Toute nouvelle décision structurante = nouvel ADR.

## Interface

- **Aucun texte en dur** dans les composants : tout passe par `src/i18n/messages/` (FR et EN).
  Les validations et actions renvoient des codes d'erreur (`ErrorCode`), jamais des phrases.
- **Aucune couleur ni police en dur** : uniquement les jetons de `globals.css` (ADR 0021) :
  `night` (fond), `card` (panneaux), `line` (décoratif), `ink` (texte), `mist` (texte secondaire,
  bordures de champs), `cyan` (Agence, bouton principal, focus), `cercle` (bots du Cercle),
  `alert` (erreurs, toujours avec icône et texte), `paper` / `paper-ink` (fiches), `stamp` (tampons) ;
  polices `font-logo`, `font-display`, `font-sans`, `font-mono`.
- Texte sur bouton `cyan` : couleur `night`. Boutons : `primaryButtonClass` / `heroButtonClass` / `buttonClass`
  ou le composant `Button` de `src/components/ui/`.
- Ne pas inventer de choix visuels : la direction artistique est celle de l'utilisateur ; ne rien ajouter sans sa demande.
- Tout effet animé passe par le bouton « Effets » (classe `fx-off`) et respecte `prefers-reduced-motion`.
- Animations (ADR 0022) : `motion` seulement pour les ressorts des cartes et la carte de détective, le reste en CSS ;
  n'animer que `transform`/`opacity` ; vérifier le budget (≥ 50 images/s, processeur ×4) avant de fusionner.

## Documentation

- `docs/EXIGENCES.md` : matrice de traçabilité avec les identifiants de l'énoncé ; mettre à jour
  le statut, les fichiers, les tests et les notes de chaque exigence touchée.
  Ne jamais déclarer « complet » ce qui ne l'est pas entièrement.
- `docs/architecture/` : modèle de données (Mermaid `erDiagram`) et machine à états de la salle
  (`stateDiagram`) ; les mettre à jour avec toute migration ou nouvelle transition.
- `docs/architecture/refonte-lots.md` : plan de la refonte Keyclue lot par lot (objectif,
  fichiers, ADR, statut) ; seule source à lire pour une session « Lot N ».
- `docs/architecture/reste-a-faire.md` : tri des tâches restantes (gardées / ignorées car hors énoncé) ; prime sur les « À faire » des autres plans.
- `docs/architecture/ux-lots.md` : plan des corrections d'UX (lots 1 à 7, vagues parallèles,
  une session par lot) ; seule source à lire pour une session « Lot UX N ».

## ADR

- Un ADR **accepté ne se modifie jamais**. Si une décision change, on écrit un **nouvel ADR**
  qui remplace l'ancien ; le nouvel ADR l'indique dans son en-tête (« Remplace : ADR XXXX »).
- Numérotation continue (`0001`, `0002`…), format court : contexte, décision, conséquences,
  alternatives écartées.

## Commandes

- `npm run dev` — serveur de développement (`tsx server.ts`).
- `npm run build` — `prisma generate` puis `next build`.
- `npm start` — production (`NODE_ENV=production tsx server.ts`), utilisé par le service systemd du VPS.
- `npm run db:migrate:deploy` — applique les migrations (`prisma migrate deploy`).
- `npm run lint` — ESLint.
- `npm run typecheck` — types des routes Next puis `tsc --noEmit`.
- `npm test` — Vitest.
- `npm run test:e2e` — Playwright.
- `npx tsx .claude/scripts/delegate.ts <luna|sol> <brief.md>` — délègue une tâche à Codex ;
  `… delegate.ts sol-review <brief.md> --diff <commit>` fait relire par Sol le code écrit par Sonnet ;
  `… delegate.ts quota` affiche le quota Codex restant.

## Déploiement (VPS, ADR 0026)

Production : https://keyclue.duckdns.org (redéployé à chaque push sur `master`).

- VPS Ubuntu 24.04 partagé avec un autre projet : **ne jamais toucher** à ses services
  (`wsb-*`, conteneur `wsb-db-1`, bloc `169-58-142-183.sslip.io` du Caddyfile).
- Caddy (`/etc/caddy/Caddyfile`, bloc `keyclue.duckdns.org`) : HTTPS automatique, relais vers `127.0.0.1:3000`.
  Modification par ajout seulement, après sauvegarde et `caddy validate`.
- Base : conteneur Docker `keyclue-db` (PostgreSQL 16) sur `127.0.0.1:5433`.
- Application : utilisateur `keyclue`, dépôt `/home/keyclue/app`, service systemd `keyclue`,
  secrets dans `/home/keyclue/app/.env` (droits 600), lecture du dépôt par clé de déploiement en lecture seule.
- Mise à jour : `.github/workflows/deploy.yml` lance `deploy/deploy.sh` par SSH ; procédure complète dans `deploy/README.md`.
- `DEPLOYED=1` : migrations et seed au démarrage (ADR 0008, 0013) et `AUTH_URL` exigée.
- Sauvegardes : timer systemd `keyclue-backup` (chaque nuit), `pg_dump` dans `/var/backups/keyclue` (7 derniers jours) ;
  installation et restauration dans `deploy/README.md`.
- Healthcheck : `/api/health` (version, accès base, état des migrations). Node fixé par `engines` (24.x).

Au démarrage en production, `server.ts` s'arrête (code 1, message explicite) si `DATABASE_URL`
ou `AUTH_SECRET` manque, ainsi que `AUTH_URL` quand `DEPLOYED=1` (`src/server/env.ts`).

`AUTH_URL` (production seulement) : `https://keyclue.duckdns.org`. Derrière Caddy, sans elle,
Auth.js pourrait construire ses adresses de retour OAuth avec l'hôte interne. Ne pas la définir en local.

## Variables d'environnement

Voir `.env.example`. `.env` n'est jamais commité. Aucun secret dans le code.
En local, le serveur doit tourner sur le port 3000 : c'est l'adresse de retour OAuth enregistrée.

## Commits

- Format **Conventional Commits** : `type(portée): description courte en français`.
- Types : `feat`, `fix`, `docs`, `test`, `ci`, `chore`, `refactor`, `style`.
- Portées : `auth`, `lobby`, `room`, `db`, `deploy`, `i18n`, `theme`, `ui`, `ci`, `adr`.
- Un commit par étape logique ; première ligne de moins de 72 caractères.
- Toujours montrer `git status` avant de commiter.
- Ne jamais commiter `.env`.
- Ne pousser que sur demande explicite.

## Branches

- **Une branche par feature ou correction**, créée depuis `master` à jour avant la première
  modification : `<type>/<portée>-<description>` en minuscules, ex. `feat/room-visibilite`,
  `fix/auth-invite`, `chore/deps-next`.
- **Jamais de commit directement sur `master`** : on y arrive seulement par fusion.
- Sur demande : push de la branche, puis pull request vers `master` (la CI tourne sur la PR).
  Fusion seulement sur demande et CI verte, en **commit de fusion** (pas de squash : l'historique
  régulier est évalué), puis suppression de la branche.
- La fusion dans `master` déclenche le déploiement sur le VPS.
