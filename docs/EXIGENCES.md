# Matrice de traçabilité des exigences

Identifiants : ceux de l'énoncé « Web V — Travail de session ».
Statut : **complet**, **partiel** (une partie livrée, le reste à faire), **non fait**.
Tests : `*.test.ts` = tests unitaires (Vitest) ; `e2e/…` = tests de bout en bout (Playwright).

Mise à jour : 2026-11-19.

Refonte lot 5 (accueil et compte), vérifié le 2026-11-19 : lint, types, 588 tests Vitest,
build et 50 tests Playwright réussis (base QA locale), dont les parcours à 360 px et
l'accessibilité axe ; le test de performance de la piste, sensible à la charge de la machine,
a réussi relancé seul (41 images/s mesurées lors du passage complet, avec un autre serveur actif).

Refonte lot 7 (salle), vérifié le 2026-11-19 : lint, types, 614 tests Vitest, build et
55 tests Playwright réussis (base QA locale), dont la mesure de la piste à 30 coureurs
avec les icônes de tête. Scènes briefing, face-à-face, poursuite et révélation ; rapport d'enquête.
Relecture croisée par Sonnet : matrice corrigée, erreur de lecture du record désormais journalisée.
Non retenu pour ce lot : un index dédié au record (tri des courses terminées du joueur).
**Reste** : la validation sur un vrai téléphone (DES-06).

## Bilan

| Statut | Nombre |
|---|---|
| Complet | 84 |
| Partiel | 6 |
| Non fait | 0 |
| **Total** | **90** |

## 3. Contraintes techniques

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| TECH-01 | complet | `package.json`, `src/app/` | lint, TypeScript, build et Playwright | Next.js 16.4.6 (App Router) et React 19. |
| TECH-02 | complet | `tsconfig.json`, `eslint.config.ts` | CI : `npm run lint`, `npm run typecheck` | Aucun fichier `.js`/`.jsx` suivi par Git ; `strict: true`. `no-explicit-any` et `ban-ts-comment` sont en erreur par héritage de `eslint-config-next/typescript` (recommandé de typescript-eslint) ; aucun `any`, `@ts-ignore` ni `@ts-expect-error` dans le code écrit à la main. Le client Prisma généré (`src/generated/`, ignoré par Git et par ESLint) en contient. |
| TECH-03 | complet | `src/app/globals.css` | — | Tailwind CSS 4. |
| TECH-04 | complet | `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts`, `prisma/corpus/` | `src/server/migrate.test.ts`, `src/server/corpus.test.ts`, `src/server/seed.test.ts` | PostgreSQL + Prisma 7, migrations versionnées et appliquées au démarrage (ADR 0008). Seed idempotent (`npm run db:seed`, lancé au démarrage sur Railway, ADR 0013) : 20 extraits du domaine public et environ 1000 mots par langue, comptes de démonstration `demo` et `demo2`. Historique de démonstration : 12 courses terminées de `demo` et `demo2` contre des bots sur 30 jours (valeurs à graine, records cohérents), créé une seule fois et jamais si un compte de démonstration a déjà des résultats. |
| TECH-05 | partiel | `railway.json`, `server.ts`, `README.md` | `/api/health` | La configuration Railway existe. L’URL publique renvoie 404 « Application not found » le 13 novembre 2026. L’énoncé demande un VPS. Déploiement public, conformité de l’hébergement et parcours OAuth à confirmer. |
| TECH-06 | complet | `server.ts`, `src/server/room-socket.ts`, `src/server/realtime.ts`, `src/server/race-runtime.ts` | `e2e/room.spec.ts`, `src/server/race-runtime.test.ts` | Socket.IO sur le serveur Node (ADR 0002), participants et progression de course diffusés ; événements de course typés et entrées validées par Zod. |
| TECH-07 | complet | `src/lib/auth/schemas.ts`, `src/lib/rooms/schemas.ts`, `src/i18n/schemas.ts` | `src/lib/auth/schemas.test.ts`, `src/lib/rooms/schemas.test.ts`, `src/i18n/schemas.test.ts` | Zod 4 sur toutes les entrées actuelles : actions serveur (authentification, salles, langue et thème), `authorize` des fournisseurs `credentials` et `guest`, message Socket.IO `room:watch`, code de salle dans l'URL (`/rooms/[code]`). Paramètre `next` de `/login` et `/register` validé par `safeNextPath` (`src/lib/routes.ts`, testé dans `src/lib/routes.test.ts`, ADR 0023). Les schémas renvoient des codes `ErrorCode`. Seule route API maison : `/api/health`, sans entrée. Chaque nouvelle entrée devra avoir son schéma. |
| TECH-08 | complet | — | — | Aucun service externe payant. GitHub et Discord OAuth sont gratuits ; les frais Railway sont à la charge de l'étudiant. |
| TECH-09 | complet | `.github/workflows/ci.yml` | exécutions vertes sur GitHub Actions | Chaque push sur `master` et chaque PR : lint, `tsc --noEmit`, tests unitaires, build, tests de bout en bout. |
| TECH-10 | complet | `.env.example`, `.gitignore` | `src/server/env.test.ts` | `.env` n'est jamais commité ; le serveur s'arrête si une variable obligatoire manque en production. |

## 4. Identité visuelle et design

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| DES-01 | partiel | `src/i18n/messages/`, `docs/DEMARCHE-CREATIVE.md` | — | Nom affiché et premières recherches documentées. Des usages du nom existent dans d’autres secteurs. Noms envisagés, justification du choix et conclusion sur l’originalité à compléter par l’étudiant. |
| DES-02 | partiel | `docs/DEMARCHE-CREATIVE.md`, `public/characters/`, `src/app/favicon.ico`, `src/components/site-header.tsx` | `e2e/header.spec.ts` | Logo et favicon : Kei, personnage original (ADR 0021) ; 36 images de personnages et 2 décors en WebP, PNG originaux hors dépôt. Croquis à fournir par l’étudiant. |
| DES-03 | partiel | `docs/DEMARCHE-CREATIVE.md`, `docs/adr/0021-direction-artistique-bureau-de-l-agence.md`, `src/app/globals.css`, `src/components/ui/`, accueil, compte, invitation et secours de `src/app/` | `src/components/ui/tab-navigation.test.ts`, `e2e/home-account.spec.ts`, `src/app/design-tokens.test.ts` | Lot 5 : papier, tampons, Kei et un bouton principal visible par écran, jetons et composants du lot 4. Moodboard de 3 à 5 références à compléter ; validation visuelle du lot 5 en attente. Correctifs d’audit (2026-11-19) : classes maison en couches CSS (`@layer`), panneau unique `Panel` pour les formulaires (plus de papier emboîté), bouton héros à l’accueil, survol et appui des boutons. Garde-fou Vitest `design-tokens.test.ts` : aucune couleur (hex, `rgb()`, `hsl()`, `oklch()`…, palette Tailwind par défaut) hors de `globals.css`. Points ouverts de l’audit traités : Kei une seule fois sur les pages 404 et d’erreur, séparateur « ou » avant GitHub/Discord. |
| DES-04 | complet | `src/app/globals.css`, `src/app/rooms/[code]/race-track.tsx` | `e2e/race.spec.ts`, `e2e/perf.spec.ts` | Lot 7 : poursuite de nuit, couloirs aux couleurs du camp, icônes de tête des personnages dans le canvas (préchargées une fois), damier d’arrivée, trois chiffres et barre de progression en diagonale. Le canvas conserve son budget dans la mesure locale de 30 coureurs. |
| DES-05 | complet | `src/components/preferences.tsx`, `src/components/gadgets.tsx`, `src/app/layout.tsx`, `src/i18n/server.ts` | `e2e/room.spec.ts` (langue et thème), `e2e/gadgets.spec.ts` | Choix système / clair / sombre ; système par défaut. Le thème est lu dans un cookie et appliqué au rendu serveur : aucun flash au chargement (ADR 0009). Panneau Gadgets (audit) : icône de réglages, état Son et Effets écrit en texte, `aria-pressed` ; `theme-color` clair et sombre tiré du jeton `night` (`src/app/layout.tsx`). |
| DES-06 | partiel | `src/app/globals.css`, `src/app/dossier/profile-forms.tsx`, `src/app/rooms/[code]/typing-zone.tsx`, `src/components/site-header.tsx`, `src/components/header-navigation.tsx` | `e2e/mobile.spec.ts`, `e2e/header.spec.ts` | En-tête sur une ligne à 360 px (menu repliable sous `md`, icône seule avec nom accessible sous `sm`) ; `touch-action: manipulation` sur les éléments interactifs. Couverture Playwright à 360 px de l’accueil, de la connexion, de l’inscription, de l’explorateur, de la salle, de la course, du profil, de l’historique et des résultats enregistrés. Le champ de frappe est remplacé par le message clavier physique sur écran étroit tactile. Vérification sur téléphone physique à faire. |

## 5.2 Comptes et profil

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| AUTH-01 | complet | `src/auth.ts`, `src/app/login/`, `src/app/register/`, `src/lib/auth/`, `src/lib/routes.ts` | `src/lib/auth/username.test.ts`, `src/lib/auth/password.test.ts`, `src/lib/auth/account-linking.test.ts`, `src/lib/auth/auth.test.ts`, `src/lib/routes.test.ts`, `e2e/home-account.spec.ts`, `e2e/guest-account.spec.ts` | Lot 5 : onglet Compte (mot de passe, GitHub/Discord), erreurs OAuth et liens d’inscription conservés ; `next` validé et transmis, convocation annoncée pour invitation/salle seulement. Actions serveur et redirection des sessions connectées inchangées. Nouveaux parcours Playwright réussis. Lot UX 1 : connexion et inscription ouvertes à l’invité (seule une session de compte est redirigée) ; le compte remplace la session invité. Parcours invité → inscription → salle créée réussi. |
| AUTH-02 | complet | `src/auth.ts` (fournisseur `guest`), `src/lib/auth/schemas.ts`, `src/app/login/` | `src/lib/auth/schemas.test.ts`, `src/lib/auth/auth.test.ts`, `e2e/room.spec.ts`, `e2e/home-account.spec.ts` | Lot 5 : onglet Invité accessible au clavier, pseudo obligatoire de 3 à 20 caractères et retour `next` conservés. Session signée inchangée ; parcours adaptés réussis. |
| AUTH-03 | complet | `src/components/avatar.tsx`, `src/lib/rooms/actions.ts`, `src/app/home-actions.tsx`, `src/lib/race/persist.ts`, `src/app/races/[id]/page.tsx`, `src/app/dossier/archives/page.tsx`, `src/lib/profile/actions.ts` | `src/lib/rooms/service.test.ts`, `src/lib/race/persist.test.ts`, `src/app/races/[id]/page.test.ts`, `src/lib/profile/actions.test.ts`, `e2e/room.spec.ts`, `e2e/guest-account.spec.ts` | Un invité ne peut pas créer de salle ; avatar = initiale. Résultats invités sans userId ; historique, profil et téléversement réservés aux inscrits. Lot UX 1 : l’invité voit « Tu joues en invité. Crée un compte pour ouvrir une salle » avec « Créer un compte » et « Se connecter » (création, refus `guestCannotCreateRoom`, partie rapide sans salle) ; `/dossier` renvoie l’invité à la connexion avec retour au dossier. |
| AUTH-04 | complet | `src/lib/profile/actions.ts`, `src/lib/profile/image.ts`, `src/app/dossier/profile-forms.tsx`, `src/app/api/avatars/[userId]/route.ts`, `prisma/schema.prisma` | `src/lib/profile/image.test.ts`, `src/lib/profile/actions.test.ts`, `e2e/profile.spec.ts` | Photo ≤ 2 Mio, signatures JPEG/PNG/WebP, réencodage carré 256 px sans métadonnées avec sharp ; stockage UserAvatar, URL versionnée, JWT rafraîchi. |
| AUTH-05 | complet | `src/lib/profile/actions.ts`, `src/auth.ts`, `src/lib/rooms/identity.ts`, `src/server/socket-identity.ts`, `src/components/site-header.tsx` | `src/lib/profile/actions.test.ts`, `src/lib/auth/auth.test.ts`, `src/server/socket-identity.test.ts`, `e2e/profile.spec.ts` | Pseudonyme d'affichage validé avec les règles invitées (3 à 20 caractères) ; name puis username, présences en salle mises à jour, JWT relu en base sans reconnexion. Refusé s'il reprend le nom d'utilisateur d'un autre inscrit (ADR 0019). |
| AUTH-06 | complet | `src/app/dossier/`, `src/app/page.tsx`, `src/lib/profile/stats.ts`, `src/components/site-header.tsx`, `src/lib/profile/grade.ts` | `src/lib/profile/stats.test.ts`, `e2e/profile.spec.ts`, `src/lib/profile/grade.test.ts`, `e2e/guest-account.spec.ts` | Lot 5 : accueil inscrit avec dernier record (meilleur MPM terminé, une seule ligne lue, `profileStats`) et état sans record. Test ajouté de cohérence accueil/dossier réussi. Statistiques et dossier inchangés (ADR 0019). Lot 8 : dossier refait (carte de détective papier avec matricule et date d’entrée, statistiques en pièces à conviction, échelons de grade avec barre de progression accessible, commentaire de Kei, « Modifier ma carte » sur panneau avec aperçu du nom). Grade calculé à l’affichage par une fonction pure sur le meilleur MPM terminé (seuils 0, 30, 50, 70, 90), testée aux bornes ; aucune migration. Lot UX 1 : un compte sans aucune course voit « Bienvenue » au lieu de « Bon retour ». |

## 5.3 Salles et visibilité

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| SALLE-01 | complet | `src/lib/rooms/service.ts`, `src/lib/rooms/actions.ts`, `src/app/home-actions.tsx`, `src/app/rooms/[code]/room-view.tsx`, `prisma/migrations/20261106120000_room_spectator/` | `src/lib/rooms/service.test.ts`, `e2e/room.spec.ts` | Création réservée aux utilisateurs connectés ; le créateur devient l'hôte et choisit d'être participant (par défaut) ou spectateur (`RoomParticipant.isSpectator`), visible en direct dans la salle. Les spectateurs ne pourront pas taper : à appliquer avec la course (COURSE-05). |
| SALLE-02 | complet | `src/lib/rooms/code.ts`, `src/lib/rooms/code-generator.ts` | `src/lib/rooms/code.test.ts` | 6 caractères, alphabet sans 0/O/1/I/L, générateur cryptographique, unicité en base. |
| SALLE-03 | complet | `src/lib/rooms/service.ts`, `src/app/rooms/[code]/room-configuration.tsx` | `src/lib/rooms/access.test.ts` | Publique (explorateur, partie rapide, code), sur code (code ou lien), privée (lien seulement : le code seul est refusé) (ADR 0017). |
| SALLE-04 | complet | `src/lib/rooms/service.ts`, `src/lib/rooms/prisma-store.ts`, `src/app/invite/[token]/page.tsx`, `src/app/home-actions.tsx`, `src/app/rooms/[code]/room-view.tsx` | `src/lib/rooms/access.test.ts`, `e2e/room.spec.ts`, `e2e/home-account.spec.ts` | Lot 5 : convocation sur papier avec Kei, erreurs annoncées et choix spectateur ; logique serveur, jeton de 256 bits et stockage de son empreinte inchangés (ADR 0017). Retour après connexion couvert par le parcours invitation adapté (réussi). |
| SALLE-05 | complet | `src/lib/rooms/service.ts`, `src/lib/rooms/schemas.ts` | `src/lib/rooms/access.test.ts` | Capacité 2 à 30 ; les bots comptent, les spectateurs non ; une salle pleine accepte encore des spectateurs. |
| SALLE-06 | complet | `prisma/schema.prisma` (`RoomParticipant.key` unique), `src/lib/rooms/service.ts`, `src/app/home-actions.tsx` | `src/lib/rooms/access.test.ts`, `src/lib/rooms/service.test.ts` | Contrainte en base ; l'interface propose de quitter la salle actuelle, qui n'est quittée qu'une fois la salle visée validée. Deuxième onglet : pas de doublon. |
| SALLE-07 | complet | `src/lib/rooms/service.ts`, `src/server/room-socket.ts`, `src/app/rooms/[code]/room-view.tsx` | `src/lib/rooms/access.test.ts`, `src/server/room-socket.test.ts` | Expulsion d'un participant ou d'un spectateur : bannissement (`RoomBan`), liens révoqués, sockets retirés. Limite : un invité expulsé qui recrée une session d'invité obtient une nouvelle identité. |
| SALLE-08 | complet | `src/lib/rooms/service.ts`, `src/server/room-socket.ts` | `src/lib/rooms/service.test.ts`, `src/lib/rooms/access.test.ts` | Au plus ancien humain connecté (participant ou spectateur), jamais un bot ; sinon la salle est fermée (ADR 0006, 0017). |
| SALLE-09 | complet | `src/lib/rooms/service.ts` | `src/lib/rooms/access.test.ts` | Entrée seulement en attente ou aux résultats ; un membre qui se reconnecte reste accepté. |
| SALLE-10 | complet | `src/lib/rooms/code-rate-limit.ts`, `src/lib/rooms/actions.ts` | `src/lib/rooms/code-rate-limit.test.ts` | 10 tentatives par minute et par IP, avant toute lecture en base ; un membre qui recharge sa salle ne consomme pas de tentative (ADR 0012, 0017). |

## 5.4 Rejoindre une course

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| JOIN-01 | complet | `src/app/page.tsx`, `src/app/home-actions.tsx`, `src/components/ui/code-field.tsx` | `e2e/room.spec.ts`, `e2e/mobile.spec.ts` | Lot 5 : champ de code conservé sur l’accueil avec libellé et CodeField ; rejoindre comme spectateur, quitter/rejoindre et message de code inexistant conservés. Parcours adaptés réussis. |
| JOIN-02 | complet | `src/app/rooms/`, `src/lib/rooms/service.ts` (`listLobbyRooms`), `src/server/realtime.ts`, `src/server/room-socket.ts` | `src/lib/rooms/access.test.ts`, `e2e/room.spec.ts`, `e2e/jouer.spec.ts` | Page « Jouer » (refonte, lot 6) : partie rapide, code et création à gauche, mur de fiches des salles publiques à droite. Chaque fiche : participants/capacité, langue, complexité, nombre de mots, temps limite, niveaux des bots, hôte et état ; filtres langue et complexité en pastilles avec légendes visibles, masqués sans salle ouverte, gardés dans l’URL (`?langue=…&niveau=…`) ; écran « Aucune affaire ouverte » sans salle publique ; canal Socket.IO `lobby` mis à jour en direct. |
| JOIN-03 | complet | `src/lib/rooms/service.ts` (`quickJoin`), `src/app/home-actions.tsx` | `src/lib/rooms/access.test.ts`, `e2e/room.spec.ts`, `e2e/home-account.spec.ts`, `e2e/jouer.spec.ts`, `e2e/guest-account.spec.ts` | Lot 5 : partie rapide = action principale de l’accueil. Nouveau parcours visiteur → connexion invité → Jouer → recherche → salle ou message d’indisponibilité, réussi. Sélection serveur et création proposée aux inscrits inchangées. Lot UX 1 : sans salle publique, l’invité reçoit les liens de création de compte et de connexion au lieu d’une impasse. |

## 5.5 Configuration de la course

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| CONF-01 | complet | `src/lib/rooms/schemas.ts`, `src/lib/rooms/service.ts`, `src/app/rooms/[code]/room-configuration.tsx` | `src/lib/rooms/race.test.ts`, `e2e/room.spec.ts` | Aucun temps maximal ou de 30 à 600 s (Zod) ; à la fin du temps, la salle passe en RESULTATS. |
| CONF-02 | complet | `src/lib/rooms/schemas.ts`, `src/lib/rooms/service.ts`, `src/app/rooms/[code]/room-configuration.tsx`, `src/lib/text/load.ts` | `src/lib/rooms/race.test.ts`, `e2e/room.spec.ts` | Français ou anglais, indépendant de la langue de l'interface. |
| CONF-03 | complet | `src/lib/rooms/schemas.ts`, `src/lib/rooms/service.ts`, `src/app/rooms/[code]/room-configuration.tsx`, `src/lib/text/generate.ts`, `src/lib/text/complexity.ts`, `src/lib/text/load.ts`, `docs/adr/0016-generation-du-texte.md` | `src/lib/text/generate.test.ts`, `src/lib/text/load.test.ts` | Cohérent : passages du corpus en base (`Passage`) ; aléatoire : mots du dictionnaire en base (`Word`). |
| CONF-04 | complet | `src/lib/rooms/schemas.ts`, `src/lib/rooms/service.ts`, `src/app/rooms/[code]/room-configuration.tsx`, `src/lib/text/generate.ts` | `src/lib/rooms/race.test.ts`, `e2e/room.spec.ts`, `src/lib/text/generate.test.ts`, `src/lib/text/load.test.ts` | De 10 à 200 mots ; le texte contient exactement ce nombre de mots. |
| CONF-05 | complet | `src/lib/text/generate.ts`, `src/lib/text/complexity.ts`, `src/lib/text/load.ts`, `docs/adr/0016-generation-du-texte.md` | `src/lib/text/generate.test.ts`, `src/lib/text/load.test.ts` | Critères chiffrés (ADR 0016). Aléatoire : facile = rang de fréquence ≤ 300 et ≤ 6 lettres, moyen = rang ≤ 700 et ≤ 9 lettres, difficile = tout le dictionnaire, ≥ 4 lettres, tirage pondéré vers les mots longs et rares. Cohérent : score de passage (longueur moyenne des mots, part de caractères non alphabétiques) avec seuils par langue, au moins 2 passages par niveau (vérifié par test). |
| CONF-06 | complet | `src/lib/rooms/schemas.ts`, `src/lib/rooms/service.ts`, `src/app/rooms/[code]/room-configuration.tsx`, `src/lib/text/generate.ts` | `src/lib/text/generate.test.ts`, `src/lib/text/load.test.ts` | Ponctuation, nombres, majuscules et accents (français) activables ; appliqués aux deux modes (insertion en aléatoire, retrait en cohérent). |
| CONF-07 | complet | `src/lib/rooms/schemas.ts`, `src/lib/rooms/service.ts`, `src/app/rooms/[code]/room-configuration.tsx`, `src/lib/text/generate.ts`, `docs/adr/0016-generation-du-texte.md` | `src/lib/text/generate.test.ts`, `src/lib/text/load.test.ts` | Texte aléatoire : aucun mot ne contient un caractère exclu ; chaque mot contient au moins un caractère inclus (casse et accents ignorés) ; moins de 20 mots candidats → erreur affichée à l'hôte. Mode cohérent : option ignorée (comportement documenté, ADR 0016). |
| CONF-08 | complet | `src/lib/rooms/schemas.ts`, `src/lib/race/engine.ts`, `src/app/rooms/[code]/room-configuration.tsx`, `src/app/rooms/[code]/typing-zone.tsx` | `src/lib/rooms/race.test.ts`, `src/lib/race/engine.test.ts`, `e2e/room.spec.ts`, `src/lib/race/typing-state.test.ts`, `e2e/race.spec.ts`  | Modes correction et libre appliqués au serveur et à la prédiction locale ; erreurs visibles, correction sans retour arrière. |
| CONF-09 | complet | `src/lib/rooms/schemas.ts`, `src/lib/race/engine.ts`, `src/app/rooms/[code]/room-configuration.tsx` | `src/lib/rooms/race.test.ts`, `src/lib/race/engine.test.ts`, `e2e/room.spec.ts` | Bonus activés ou non par l'hôte ; ce réglage contrôle effectivement l'allocation pendant la course. |
| CONF-10 | complet | `src/lib/rooms/schemas.ts`, `src/lib/rooms/service.ts`, `src/app/rooms/[code]/opponent-picker.tsx`, `src/lib/bots/characters.ts`, `src/lib/rooms/prisma-store.ts` (`RoomBot`) | `src/lib/rooms/race.test.ts`, `src/lib/bots/characters.test.ts`, `e2e/room.spec.ts` | L'hôte ajoute un bot en choisissant la carte d'un personnage (lot 7 : Novice Pépin, Débutant Bourdon, Intermédiaire Doc Vega, Expert Onyx, Impossible le Fantôme ; un second bot du même niveau devient un sbire numéroté, calculé à l'affichage sans migration) ou le retire ; refus si la capacité est atteinte ; bots listés avec leur personnage, leur camp et le mot clair du niveau. |
| CONF-11 | complet | `src/app/rooms/[code]/room-configuration.tsx`, `src/lib/rooms/schemas.ts` | `src/lib/rooms/access.test.ts`, `e2e/room.spec.ts` | Visibilité et capacité réglées par l’hôte en attente ou aux résultats, diffusées en direct. |
| CONF-12 | complet | `src/lib/rooms/schemas.ts`, `src/lib/rooms/service.ts`, `src/app/rooms/[code]/room-configuration.tsx`, `src/server/room-socket.ts` | `src/lib/rooms/race.test.ts`, `e2e/room.spec.ts` | Configuration et bots diffusés à toute la salle par `room:update` à chaque changement ; formulaire en lecture seule pour les non-hôtes. Modifiable seulement en attente ou sur les résultats. |

## 5.6 Déroulement d'une course

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| COURSE-01 | complet | `src/lib/rooms/state-machine.ts`, `src/lib/rooms/service.ts`, `src/server/race-runtime.ts`, `docs/architecture/machine-a-etats.md` | `src/lib/rooms/state-machine.test.ts`, `src/lib/rooms/race.test.ts`, `src/server/race-runtime.test.ts` | Décompte serveur de 3 s ; passage EN_COURSE → RESULTATS quand tous sont arrivés ou abandonnés, ou au temps maximal. Au redémarrage, les courses interrompues reviennent en attente. |
| COURSE-02 | complet | `src/lib/rooms/state-machine.ts`, `src/lib/rooms/service.ts`, `src/server/room-socket.ts` | `src/lib/rooms/state-machine.test.ts`, `src/lib/rooms/race.test.ts`, `e2e/room.spec.ts` | Lancement par l'hôte seulement si au moins 2 participants non spectateurs, bots compris, dont au moins 1 humain ; bouton désactivé avec la raison sinon. |
| COURSE-03 | complet | `src/lib/rooms/service.ts`, `src/lib/race/engine.ts`, `src/server/race-runtime.ts`, `src/app/rooms/[code]/room-view.tsx`, `src/app/rooms/[code]/typing-zone.tsx` | `src/lib/rooms/race.test.ts`, `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts`, `e2e/room.spec.ts` | Texte individuel fourni par race:self ; zone activée en course, temps local corrigé par serverNow. Parcours Playwright ajouté pour la CI. |
| COURSE-04 | complet | `src/lib/race/engine.ts`, `src/server/room-socket.ts`, `src/app/rooms/[code]/typing-zone.tsx` | `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts`, `src/lib/race/typing-state.test.ts`, `e2e/race.spec.ts`, `e2e/typing-zone.spec.ts`  | Zone accessible, caractères validés/erronés/courants, prédiction immédiate puis autorité des acks ; paste, drop et beforeinput insertFromPaste refusés. Le champ affiche le mot en cours (seuls les caractères nouveaux sont envoyés) et se vide à l'espace validé ; en mode correction, la faute n'y entre pas et reste surlignée dans le texte ; après rechargement, il reprend le début du mot. Tests de rendu pur et parcours CI. |
| COURSE-05 | complet | `src/lib/race/engine.ts`, `src/server/race-runtime.ts`, `src/app/rooms/[code]/race-track.tsx` | `src/server/race-runtime.test.ts`, `e2e/race.spec.ts` (CI) | Piste avec avatar, bot identifié, progression, MPM et statut ; bordure locale et lignes memo. Points dessinés dans un canvas, positions à 10 Hz sans interpolation (ADR 0020), MPM arrondis échantillonnés à 2 Hz (valeurs finales immédiates). Spectateurs : piste seule. |
| COURSE-06 | complet | `src/lib/race/metrics.ts`, `src/lib/race/engine.ts`, `src/server/race-runtime.ts`, `src/server/room-socket.ts`, `src/app/rooms/[code]/typing-zone.tsx` | `src/lib/race/metrics.test.ts`, `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts`, `src/lib/race/typing-state.test.ts`, `e2e/race.spec.ts`  | Le client transmet uniquement seq et keys ; réconciliation des acks, MPM net et précision calculés avec metrics.ts. |
| COURSE-07 | complet | `src/server/room-socket.ts`, `src/server/race-runtime.ts`, `src/lib/race/engine.ts`, `src/app/rooms/[code]/typing-zone.tsx` | `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts` | Confirmation dans un dialogue natif accessible avant race:abandon ; saisie figée puis résultat provisoire et piste. |
| COURSE-08 | complet | `src/server/room-socket.ts`, `src/lib/race/engine.ts`, `src/lib/race/typing-state.ts` | `src/server/race-runtime.test.ts`, `src/lib/race/typing-state.test.ts`, `e2e/race.spec.ts` | Reprise dans les 30 s avec le texte, la progression et les erreurs, y compris le surlignage des erreurs du mode libre. Les courses actives sont en mémoire et reviennent en attente au redémarrage du serveur. |
| COURSE-09 | complet | `src/lib/race/engine.ts`, `src/server/race-runtime.ts`, `src/lib/rooms/service.ts` | `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts`, `src/lib/rooms/race.test.ts` | Fin lorsque chacun termine ou abandonne ou lorsque le temps maximal expire. Une transition de décompte ou de fin ayant échoué temporairement est retentée tant que la course est active. |
| COURSE-10 | complet | `src/lib/race/ranking.ts`, `src/lib/race/engine.ts`, `src/lib/rooms/service.ts`, `src/components/race-results.tsx` | `src/lib/race/ranking.test.ts`, `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts`, `e2e/race.spec.ts`  | Classement final : arrivés par temps, timeout par progression, puis abandons par progression figée. Statistiques diffusées, affichées et conservées en mémoire jusqu'au reset/close. |
| COURSE-11 | complet | `src/app/rooms/[code]/reveal-scene.tsx`, `src/lib/rooms/service.ts` | `src/lib/rooms/race.test.ts` | En résultats : hôte = nouvelle course / fermer ; autres restent (comportement par défaut) ou quittent. Configuration et participants conservés. |

## 5.7 Bots

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| BOT-01 | complet | `src/lib/bots/levels.ts`, `src/server/race-runtime.ts`, `docs/adr/0015-moteur-des-bots.md` | `src/lib/bots/engine.test.ts`, `src/server/race-runtime.test.ts` | Cinq niveaux existants exécutés par minuteries serveur ; Impossible borné à 170 MPM (ADR 0015). |
| BOT-02 | complet | `src/lib/bots/engine.ts`, `src/server/race-runtime.ts` | `src/lib/bots/engine.test.ts`, `src/server/race-runtime.test.ts` | Rythme, difficultés et hésitations du moteur existant appliqués par les minuteries serveur. |
| BOT-03 | complet | `src/lib/bots/engine.ts`, `src/lib/race/engine.ts`, `src/server/race-runtime.ts` | `src/lib/bots/engine.test.ts`, `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts` | Même validation et comptage que les humains ; mode d'erreur de la salle transmis au moteur des bots. |
| BOT-04 | complet | `src/lib/bots/engine.ts`, `src/lib/race/engine.ts`, `src/server/race-runtime.ts`, `src/app/rooms/[code]/race-track.tsx` | `src/lib/bots/engine.test.ts`, `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts` | Bonus serveur identiques pour bots et humains ; piste avec Avatar, icône Bot et libellé traduit. |
| BOT-05 | complet | `src/lib/bots/random.ts`, `src/server/race-runtime.ts` | `src/lib/bots/random.test.ts`, `src/lib/bots/engine.test.ts`, `src/lib/race/engine.test.ts` | Graine de course conservée en mémoire, graine de bot dérivée de celle-ci et de son id ; aucun `Math.random`. |

## 5.8 Bonus de remontée

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| BONUS-01 | complet | `src/lib/race/bonus.ts`, `src/lib/race/engine.ts` | `src/lib/race/bonus.test.ts`, `src/lib/race/engine.test.ts` | Allocation après avancée serveur ; checkpoints stricts 25/50/75 %, une fois chacun, au plus trois bonus par retardataire, tirage déterministe à graine. |
| BONUS-02 | complet | `src/lib/race/bonus.ts`, `src/lib/race/engine.ts`, `src/server/race-runtime.ts`, `src/app/rooms/[code]/typing-zone.tsx` | `src/lib/race/bonus.test.ts`, `src/lib/race/engine.test.ts`, `src/server/race-runtime.test.ts` | Texte individuel mis à jour par race:self ; brouillard sur les mots suivants pendant fogUntil, remplacé par une opacité statique avec fx-off ou réduction des mouvements. |
| BONUS-03 | complet | `src/lib/rooms/events.ts`, `src/server/race-runtime.ts`, `src/app/rooms/[code]/race-track.tsx`, `src/app/rooms/[code]/typing-zone.tsx` | `src/server/race-runtime.test.ts`, `e2e/race.spec.ts` | Badge temporaire sur bénéficiaire et cible ; annonce aria-live polite chez la cible, traductions FR/EN. Test de bout en bout reproductible sans porte dérobée : bonus activés, le bot Impossible franchit 25 % pendant que le joueur reste dernier : le joueur reçoit le bonus et son badge d'annonce est vérifié quel que soit le type tiré par la graine. Non couvert en e2e : la région aria-live, qui n'annonce que le bonus dont le joueur est la cible (−3 mots), le type dépendant de la graine. |
| BONUS-04 | complet | `src/lib/race/bonus.ts`, `src/lib/race/engine.ts`, `src/lib/race/metrics.ts` | `src/lib/race/bonus.test.ts`, `src/lib/race/engine.test.ts`, `src/lib/race/metrics.test.ts` | Progression sur longueur courante, MPM sur frappes correctes ; préfixe validé et dernier mot non terminé préservés, textes terminés inchangés. |

## 5.9 Résultats et statistiques

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| RES-01 | complet | `src/components/race-results.tsx`, `src/app/rooms/[code]/reveal-scene.tsx`, `src/app/rooms/[code]/reveal.ts` | `e2e/race.spec.ts`, `src/components/race-results.test.ts`, `src/app/rooms/[code]/reveal.test.ts` | Podium des trois premiers, avatars, noms et MPM. Lot 7 : planche manga (vainqueur, vaincus, titre selon le camp gagnant ; Monsieur Corbeau absent faute d'images de victoire/défaite et parce qu'il ne court pas) puis rapport d'enquête sur papier ; dans la salle, les bots portent le nom et l'icône de leur personnage, l'archive garde le nom enregistré. |
| RES-02 | complet | `src/components/race-results.tsx`, `src/i18n/messages/` | `e2e/race.spec.ts` | Classement complet ; métriques, durées et nombres formatés avec Intl en FR/EN. |
| RES-03 | complet | `src/components/race-results.tsx`, `src/lib/race/results-visuals.ts` | `src/lib/race/results-visuals.test.ts` | SVG commun, axes gradués, motifs distincts, légende et résumé ; clavier AZERTY/QWERTY avec intensités et comptes accessibles. |
| RES-04 | complet | `src/lib/race/persist.ts`, `src/components/race-results.tsx` | `src/lib/race/persist.test.ts` | Record strict au-dessus du meilleur MPM précédent (une première course n'est pas un record battu), courses terminées uniquement, indiqué au joueur local. |
| RES-05 | complet | `prisma/schema.prisma`, `src/lib/race/persist.ts`, `src/server/race-runtime.ts` | `src/lib/race/persist.test.ts`, `src/server/race-runtime.test.ts`, `e2e/room.spec.ts` | Transaction finale dédupliquée si au moins un inscrit court. Résultats immédiats, puis lien d’historique après enregistrement. En cas d’erreur, quatre nouvelles tentatives avec délais croissants (2, 4, 8 et 16 s). Au-delà, l’échec est journalisé et la course peut manquer à l’historique. |

## 5.10 Historique

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| HIST-01 | complet | `src/app/dossier/archives/page.tsx`, `src/lib/profile/pagination.ts`, `src/components/site-header.tsx` | `src/lib/profile/pagination.test.ts`, `e2e/profile.spec.ts` | Résultats de l'inscrit du plus récent au plus ancien ; pagination serveur de dix lignes, bornes et état vide ; invités redirigés vers la connexion. Dates et nombres via Intl. Lot 8 : registre des affaires sur papier ligné, numéro d’affaire chronologique selon la pagination, tampon « Résolue » pour une victoire, état vide avec Kei et lien vers Jouer ; pas de filtres. |
| HIST-02 | complet | `src/app/dossier/archives/page.tsx`, `src/app/races/[id]/page.tsx`, `src/components/race-results.tsx` | `src/app/races/[id]/page.test.ts`, `e2e/race.spec.ts`, `e2e/profile.spec.ts` | Chaque ligne d'historique ouvre le classement complet ; réaffichage réservé aux inscrits participants (sinon 404), métadonnées i18n. |

## 5.11 Internationalisation

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| I18N-01 | complet | `src/i18n/messages/fr.ts`, `src/i18n/messages/en.ts` | `src/i18n/messages.test.ts`, `e2e/home-account.spec.ts` | Lot 5 : tous les nouveaux textes accueil/compte/convocation/404/erreur traduits en FR/EN ; test de parité réussi. Parcours 404 dans les deux langues ajouté et réussi (ADR 0009). |
| I18N-02 | complet | `src/components/preferences.tsx`, `src/i18n/server.ts`, `src/i18n/accept-language.ts` | `src/i18n/accept-language.test.ts`, `e2e/langue.spec.ts`, `e2e/room.spec.ts` (langue et thème) | Sélecteur dans l'en-tête de toutes les pages, choix conservé dans un cookie. Sans cookie, la langue suit `Accept-Language`, puis le français (ADR 0014). |
| I18N-03 | complet | `src/i18n/format.ts`, `src/components/race-results.tsx`, `src/app/dossier/archives/page.tsx`, `src/app/dossier/page.tsx`, `src/app/rooms/[code]/room-configuration.tsx`, `src/app/rooms/[code]/room-view.tsx`, `src/app/rooms/lobby-view.tsx` | `e2e/race.spec.ts`, `e2e/profile.spec.ts` | Dates, MPM, précision et durées déjà via Intl. Décompte, places, participants et numéros d'invitation désormais formatés selon FR/EN. |

## 6.1 Tests

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| TEST-01 | complet | `src/**/*.test.ts` | Vitest, 48 fichiers et 528 tests | Logique du jeu, configuration, accès, reconnexion, nouvelles tentatives après erreur de stockage, validation, profil, corpus et seed. |
| TEST-02 | complet | `e2e/`, `playwright.config.ts` | Playwright Chromium | Deux sessions navigateur, course complète et historique, rechargement en mode libre, mobile à 360 px, profil, historique, langue, clavier et audits axe dans les deux thèmes. Mesure à 30 coureurs locale, hors CI. |
| TEST-03 | complet | `e2e/room.spec.ts` | idem TEST-02 | Aucun test n'utilise OAuth : les comptes sont créés par nom d'utilisateur + mot de passe, les autres joueurs sont des invités. |

## 6.2 Performance

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| PERF-01 | partiel | `src/app/`, `docs/adr/0020-piste-en-canvas.md` | Lighthouse 13.6.0 (mesures locales du 13 novembre 2026) | Mesures antérieures à la refonte (lot 4 : anciens effets supprimés) ; à refaire au lot 10. Build Next.js 16.4.6 sur boucle locale. Trois passages mobiles et un passage bureau à 100 dans les quatre catégories. Les mesures antérieures sur une autre machine donnaient une médiane mobile de 88 à 89. Vérifier le seuil de 90 sur l’URL finale. |
| PERF-02 | complet | `src/server/race-runtime.ts`, `src/server/room-socket.ts`, `src/app/rooms/[code]/typing-zone.tsx`, `src/lib/race/input-batcher.ts` | `src/server/race-runtime.test.ts`, `src/lib/race/input-batcher.test.ts` | Tampon client : au plus un paquet de 20 caractères toutes les 100 ms, ordre et séquence croissante ; serveur inchangé. Tests à fausses minuteries. |
| PERF-03 | complet | `src/app/rooms/[code]/race-track.tsx`, `src/app/rooms/[code]/track-canvas.ts`, `src/app/rooms/[code]/chase-scene.tsx`, `src/app/rooms/[code]/typing-zone.tsx`, `src/lib/race/typing-state.ts`, `src/app/globals.css`, `docs/adr/0020-piste-en-canvas.md` | `e2e/perf.spec.ts` (local, hors CI), `e2e/race.spec.ts` (canvas dessiné) | Mesure locale, build de production, 30 coureurs (29 bots), CPU ×4, piste à l'écran, souris en mouvement, composition GPU activée comme dans un navigateur ordinaire : **51,7–54,7 img/s, 20 passages sur 20 ≥ 50** (avant : 41–48). Sans GPU (Chromium headless par défaut) : 49–50 (avant : 35–41). Les points des coureurs sont dessinés dans **un seul canvas** une fois par état reçu (ADR 0020) ; lignes et textes restent en DOM (liste textuelle pour les lecteurs d'écran). Écartés après mesure : interpolation (−13 à −18 img/s), `OffscreenCanvas` dans un Worker, un canvas par barre. Acquis précédents : magasin externe des états de course, textes %/MPM à 2 Hz, lignes isolées (`contain`), effets figés pendant la course. Le test `e2e/perf.spec.ts` n'est plus en `fixme`. | La vérification locale du 13 novembre 2026 avec les repères et le damier a également passé le seuil de 50 images/s.

## 6.3 Accessibilité

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| A11Y-01 | complet | `src/app/globals.css`, `src/components/preferences.tsx` | `e2e/a11y.spec.ts` | Ajustements de mist clair/foncé, cyan clair et neon clair pour les contrastes AA calculés sur night/card. Nom des options FR/EN aligné sur le texte visible. Audit axe ajouté sur pages publiques, salle, frappe/dialogue, résultats enregistrés, profil et historique, cookies light/dark. 0 violation WCAG AA détectée par axe dans les deux thèmes (pages, salle, course, dialogue, résultats ; états survol et canvas du réseau d’indices non audités automatiquement) ; e2e exécuté sur une base de QA. Système UI (2026-11-19) : axe vérifie aussi WCAG 2.2 AA (`wcag22aa`, taille des cibles) ; 0 violation dans les deux thèmes. |
| A11Y-02 | complet | `src/components/site-header.tsx`, `src/app/layout.tsx`, pages de `src/app/`, `src/components/race-results.tsx` | `e2e/a11y.spec.ts` | Navigation nommée et footer global, un h1 par page, sous-titres des résultats adaptés au contexte. Classement et historique déjà en table avec caption et en-têtes. |
| A11Y-03 | complet | `src/components/form-field.tsx`, `src/components/avatar.tsx`, `src/components/site-header.tsx`, `src/components/race-results.tsx`, `src/app/dossier/page.tsx` | `e2e/a11y.spec.ts` | Champs avec libellés, avatars décoratifs toujours accompagnés du nom, logo nommé une fois avec copies décoratives masquées. Graphiques SVG avec title/desc. |
| A11Y-04 | complet | `src/app/globals.css`, `src/app/layout.tsx`, pages de `src/app/` | `e2e/a11y.spec.ts`, `e2e/header.spec.ts`, `e2e/home-account.spec.ts` | Lot 5 : main#contenu focalisable conservé, onglets avec flèches/Home et erreurs annoncées ; audit axe étendu à l’onglet invité et à la 404 dans les deux thèmes. Ces ajouts sont réussis ; focus global et parcours précédents inchangés. Correctifs d’audit (2026-11-19) : focus `paper-ink` sur papier (contraste ≥ 3:1), cases et boutons radio en cibles de 44 px, placeholder en `mist`. |

## 6.4 Sécurité

| ID | Statut | Fichiers principaux | Tests associés | Notes et choix |
|---|---|---|---|---|
| SEC-01 | complet | `src/lib/rooms/service.ts`, `src/server/room-socket.ts`, `src/lib/rooms/schemas.ts`, `src/app/invite/[token]/page.tsx` | `src/lib/rooms/race.test.ts`, `src/lib/rooms/access.test.ts` | Lancer, configurer, ajouter ou retirer un bot, nouvelle course et fermer, générer des liens, expulser, régler visibilité et capacité : session relue côté serveur, hôte vérifié sous verrou, état de la salle vérifié, commandes validées par Zod. |
| SEC-02 | complet | `src/lib/profile/actions.ts`, `src/lib/profile/image.ts`, `src/app/api/avatars/[userId]/route.ts` | `src/lib/profile/image.test.ts`, `src/lib/profile/actions.test.ts` | Inscrits seulement ; taille contrôlée avant lecture complète, type réel par octets magiques, décodage limité et réencodage sharp sans métadonnées, dix tentatives par heure par utilisateur ; MIME fixé et nosniff. |
| SEC-03 | complet | `src/lib/auth/password.ts`, `src/lib/auth/rate-limit.ts`, `src/auth.ts` | `src/lib/auth/password.test.ts`, `src/lib/auth/password-concurrency.test.ts`, `src/lib/auth/rate-limit.test.ts`, `src/lib/auth/actions.test.ts` | scrypt avec sel aléatoire, comparaison à temps constant, hachage factice pour les noms inconnus ; aucun mot de passe journalisé. Limitation des tentatives (connexion par IP et par nom, inscription par IP) et plafond de 2 hachages simultanés (ADR 0012). |

## Livrables de la remise finale (section 8)

| Livrable | Statut | Notes |
|---|---|---|
| Dépôt GitHub et historique régulier | partiel | https://github.com/devzr24/typing-race : une branche et une pull request par feature, commits Conventional Commits, fusions par commit de fusion. **Manque** : accès de l'enseignant à confirmer. |
| URL de production | partiel | L’adresse Railway renvoie 404. Le démarrage en mode production et le diagnostic de santé ont été vérifiés localement. Déployer sur un hébergement validé. |
| `README.md` | complet | Présentation, captures d'écran (`docs/captures/`), technologies, installation avec PostgreSQL via Docker Compose, variables d'environnement, commandes de tests, comptes de démonstration. |
| `docs/ARCHITECTURE.md` | complet | Version finale : vue d'ensemble, modèle de données, machine à états, événements et flux temps réel d'une course, gestion des bots, liste des ADR (temps réel : ADR 0002 ; bots : ADR 0015 et 0018). |
| `docs/EXIGENCES.md` | complet | Ce fichier. |
| `docs/DEMARCHE-CREATIVE.md` | partiel | Palette, typographies et recherche sur le nom. Noms envisagés, justification, croquis, logo et moodboard à ajouter. |
| `docs/IA.md` | partiel | Outils, instructions et trois erreurs documentés. Réflexion personnelle à compléter par l’étudiant. |

## Choix documentés (ambiguïtés, section 2.2)

- **Hébergement (TECH-05)** : Railway plutôt qu'un VPS (ADR 0001). HTTPS et déploiement à chaque push sont automatiques. Écart à faire valider.
- **Temps réel (TECH-06)** : Socket.IO sur le même serveur Node que Next.js, sans service externe (ADR 0002).
- **Transfert d’hôte (SALLE-08)** : à l’humain connecté présent depuis le plus longtemps (participant ou spectateur, jamais un bot), après un délai de grâce de 30 s en cas de déconnexion (ADR 0006).
