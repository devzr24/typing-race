# Audit de l'accueil et de la page Jouer (lot 7, étape 1)

Audit `ui-designer` du 20 novembre 2026, sur `master` (3528eaf) : code et captures visiteur
(bureau et 360 px, base de test Docker). Variantes invité et compte déduites du code.
Priorités **à valider par l'utilisateur** avant le développement du lot 7 (voir `ux-lots.md`).

**Rôles proposés.** L'accueil est la vitrine qui oriente : la promesse, un seul bouton, et pour
le membre son dossier. Jouer (`/rooms`) est le poste de commande : partie rapide, code, création
de salle et liste des salles publiques. Aujourd'hui le doublon est total : `page.tsx:61-76` et
`home-actions.tsx` réaffichent les trois formulaires de `rooms/page.tsx:17-30`.

Aucun constat ne change la direction artistique (ADR 0021) : tout passe par les composants et
jetons existants. Pas d'ADR nécessaire.

| # | Constat | Preuve | Proposition | Effort |
|---|---|---|---|---|
| 1 | Le bouton principal du visiteur mène à une erreur (`loginRequired`) puis à un lien de connexion | `src/lib/rooms/actions.ts:65-66`, `home-actions.tsx:35-41` | Visiteur sans session : un lien `heroButtonClass` vers la connexion avec retour sur Jouer (onglet Invité déjà présent), même libellé, sans bandeau | S |
| 2 | Les panneaux « Rejoindre » et « Nouvelle salle » de l'accueil doublent Jouer ; pour le visiteur, « Nouvelle salle » n'est qu'un refus ; page mobile ≈ 1 236 px | `page.tsx:61-76` | Supprimer les deux panneaux ; un lien discret vers Jouer. JOIN-01 (`EXIGENCES.md` : « champ de code conservé sur l'accueil ») : recommandé de garder une ligne compacte « Tu as un code ? » (champ + bouton secondaire, sans case spectateur) | S-M |
| 3 | Deux boutons principaux chez l'invité (« Créer un compte » + bouton héros) | `home-actions.tsx:28` | « Créer un compte » en secondaire, « Se connecter » en lien discret | S |
| 4 | Jouer : titres répétés par le libellé ou le bouton qui suit (lus deux fois au lecteur d'écran) ; section « Créer une salle » inutile pour visiteur et invité | `rooms/page.tsx:23` | Une seule couche de titre ; pour visiteur/invité, une ligne d'aide + lien au lieu de la section. Vocabulaire (partie rapide / course) : laissé au lot 6 | S-M |
| 5 | Accueil membre : fiche record et bulle de Kei disent la même chose et citent des boutons qui disparaîtront (point 2) | `page.tsx:51-58` | Bulle de Kei pour le visiteur seulement ; membre : fiche + « Voir mon dossier » + lien vers Jouer | S |
| 6 | Fiches de salle de Jouer trop hautes (≈ 460 px) ; niveaux de bots répétés par bot | `rooms/lobby-view.tsx:67` | Code et tampon sur une ligne, réglages sur une ligne, niveaux dédupliqués (`new Set`) ; case spectateur seulement si la salle est pleine | M |
| 7 | Mobile : grande image de Kei entre le bouton et la bulle ; marges différentes entre les deux pages | captures 360 px | Après le point 2, viser ≈ 700 px ; phrase de présentation en `text-base sm:text-lg` ; mêmes marges et espacements sur les deux pages | S |

**Meilleur rapport effet/coût** : points 1, 2 et 3.

**Recouvrement avec le lot 6** : le point 6 touche `lobby-view.tsx`, déjà dans le périmètre du
lot 6 (liste des salles) ; à confier à un seul des deux lots.
