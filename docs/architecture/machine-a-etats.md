# Machine à états d'une salle (COURSE-01)

Le champ `Room.status` contient `EN_ATTENTE`, `DECOMPTE`, `EN_COURSE`, `RESULTATS` ou
`FERMEE`. Les transitions sont définies par `src/lib/rooms/state-machine.ts` et exécutées
par le service sous verrou de la ligne `Room`. Une transition invalide renvoie
`roomInvalidTransition`. L'identité vient de la session Auth.js et l'hôte courant est
vérifié côté serveur, sous le même verrou.

```mermaid
stateDiagram-v2
    [*] --> EN_ATTENTE : création par un compte inscrit
    EN_ATTENTE --> DECOMPTE : hôte lance [≥ 2 participants, dont ≥ 1 humain actif, texte généré]
    DECOMPTE --> EN_COURSE : minuterie serveur [startsAt atteint, après 3 s]
    EN_COURSE --> RESULTATS : tous arrivés ou abandonnés (inactivité 60 s comprise), seuls des bots restants (arrivée calculée), ou temps maximal écoulé
    RESULTATS --> EN_ATTENTE : nouvelle course [hôte courant]
    EN_ATTENTE --> FERMEE : hôte ferme ou dernier humain parti
    DECOMPTE --> FERMEE : hôte ferme ou dernier humain parti
    EN_COURSE --> FERMEE : hôte ferme ou dernier humain parti
    RESULTATS --> FERMEE : hôte ferme ou dernier humain parti
    FERMEE --> [*] : suppression de la salle et de sa course en mémoire
```

- Les bots comptent dans les deux participants requis et dans la capacité ; les
  spectateurs ne comptent dans aucun de ces deux seuils. Au moins un humain non
  spectateur doit courir. Un spectateur reste un humain présent pour la fermeture.
- Le lancement génère le texte avec `loadRaceText` et une graine `crypto.randomInt`.
  En cas de `NOT_ENOUGH_WORDS` ou `NO_PASSAGE`, la salle reste en attente et l'hôte
  reçoit un code d'erreur. Aucun texte n'est exposé en attente.
- Le texte et `startsAt` (millisecondes Unix, horloge serveur) sont diffusés dans
  `room:update` dès le début du décompte et conservés seulement en mémoire serveur.
  `serverNow` permet aux clients d'afficher le décompte même si leurs horloges diffèrent.
  La minuterie serveur passe en course après trois secondes. La limite optionnelle
  commence à `startsAt`, pas au début du décompte.
- Le runtime serveur détient les frappes humaines et les minuteries des bots. Il appelle
  `finishRace` quand il ne reste aucun coureur actif, ou après expiration du temps maximal.
  Un humain sans frappe acceptée pendant 60 s (ou rien tapé 60 s après le départ) est
  marqué abandonné. Dès qu'il ne reste que des bots en course, leur arrivée est calculée
  par rejeu déterministe de leurs frappes et la course se termine aussitôt (ADR 0024).
  Le classement et les statistiques restent en mémoire et dans `PublicRoom.results`
  en `RESULTATS`, jusqu'au reset ou à la fermeture ; aucune persistance des résultats.
- L'hôte peut modifier la configuration et ajouter/retirer des bots en `EN_ATTENTE`
  et `RESULTATS` seulement. Ces changements sont persistés et diffusés à toute la salle.
  Une nouvelle course conserve participants, bots et configuration, et efface texte et résultats.
- On rejoint une salle en attente ou aux résultats ; un participant déjà présent peut se
  reconnecter. En course, la déconnexion conserve sa position pendant 30 s, puis le marque
  abandonné sans retirer sa présence. `room:watch` restitue son texte modifié et sa position.
  Hors course, le départ conserve le délai de grâce et le transfert d'hôte existants.
  Les bots ne deviennent jamais hôtes.
- Fermer la salle, ou retirer le dernier humain, passe par `FERMEE` puis supprime la
  salle et annule sa minuterie. `room:update: null` informe tous les abonnés.
- Au redémarrage du processus, texte et minuteries sont perdus ; les présences
  persistées bénéficient du délai de grâce existant. L'hôte peut fermer la salle.

## Scènes de la salle (refonte, ADR 0021 et 0022)

Après la refonte, la page de salle affiche une scène par état du serveur, chacune dans son
propre fichier. Le choix de la scène dépend seulement de `PublicRoom.status` et de la place
du joueur ; aucune transition nouvelle n'est ajoutée côté serveur.

```mermaid
stateDiagram-v2
    state "Briefing" as Briefing
    state "Face-à-face (3 s)" as FaceAFace
    state "Poursuite" as Poursuite
    state "Révélation" as Revelation
    [*] --> Briefing : EN_ATTENTE
    Briefing --> FaceAFace : DECOMPTE
    FaceAFace --> Poursuite : EN_COURSE
    Poursuite --> Revelation : RESULTATS
    Revelation --> Briefing : EN_ATTENTE (nouvelle manche)
    Briefing --> [*] : FERMEE ou room:removed → retour sur Jouer avec bandeau
    Poursuite --> [*] : FERMEE
    Revelation --> [*] : FERMEE
```

| État du serveur | Scène | Variantes selon le joueur |
| --- | --- | --- |
| `EN_ATTENTE` | Briefing : dossier de l'affaire, équipe, sélecteur d'adversaire | Hôte : « Lancer l'affaire » ; autres : « En attente du chef d'enquête » |
| `DECOMPTE` | Face-à-face : Agence contre Cercle, « VS », 3, 2, 1 | Sans bot du Cercle : Monsieur Corbeau seul ; effets coupés : décompte simple |
| `EN_COURSE` | Poursuite : piste, zone de frappe, trois chiffres | Observateur : piste en grand, sans zone de frappe ; coureur arrivé : résultat provisoire, rang et « en attente de » les coureurs restants |
| `RESULTATS` | Révélation en quatre pages (`?etape=`) : planche manga, rapport, analyse, prochaine course ; barre d'actions collée en bas (ADR 0025) | Arrivée pendant les résultats : « Vous arrivez après l'affaire » (page Rapport) ; hôte : « Nouvelle course » ; non-hôte : « Tu restes dans la salle ; l'hôte lancera la prochaine course » ; tous : « Quitter la salle » |
| `FERMEE` | Aucune : retour sur Jouer | Message en bandeau (expulsion, départ, fermeture) |

- Pendant les 30 s de grâce après une déconnexion, toute scène affiche « Reconnexion… ».
- On ne rejoint toujours pas une salle en course, même en observateur (PERF-03).
- La connexion temps réel (événements, décalage d'horloge, reconnexion) est fournie à toutes
  les scènes par le hook `useRoomConnection` (lot 2).
