# ADR 0024 — Fin de course sans attente : inactivité et arrivée calculée des bots

- **Statut :** accepté
- **Date :** 2026-11-19
- **Complète :** ADR 0018 (moteur de course côté serveur)

## Contexte

L'ADR 0018 termine la course quand tous les coureurs ont fini ou abandonné, ou au temps
maximal (COURSE-09). Sans temps maximal, un humain qui ne tape plus mais garde l'onglet
ouvert bloque la course indéfiniment : dans un essai, le gagnant a fini à 138 s et les
résultats sont arrivés à 983 s. De même, un humain arrivé attend en temps réel la fin
des bots les plus lents (un bot Novice peut mettre plusieurs minutes). Enfin, le Fantôme
(niveau Impossible, 140 à 170 MPM) finissait à 135 MPM net en course réelle alors que la
simulation tient la plage : les frappes des bots étaient planifiées par délais relatifs
enchaînés, et le retard de chaque minuterie s'accumulait.

## Décision

- **Abandon pour inactivité.** Un coureur humain sans message de frappe accepté par le
  serveur pendant 60 s (`INACTIVITY_LIMIT_MS`), ou qui n'a rien tapé 60 s après le départ,
  est marqué `abandoned` par le serveur, exactement comme un abandon volontaire
  (progression figée). C'est un abandon au sens de COURSE-09 : la règle de fin ne change pas.
  Les bots ne sont jamais concernés. La vérification se fait à chaque échantillonnage (1 s).
- **Arrivée calculée des bots.** Dès qu'il ne reste en course que des bots, le serveur
  arrête leurs minuteries et rejoue la suite de leurs frappes en temps virtuel : mêmes
  runners déterministes (même graine, même suite d'appels), même fonction `applyKeys`,
  mêmes bonus et mêmes échantillons de série, à l'horodatage où chaque frappe aurait eu
  lieu. Le classement et les temps sont donc ceux qu'on aurait obtenus en attendant ;
  le temps maximal reste respecté (`timeout` à la limite). La course passe aussitôt en
  `RESULTATS`. La logique de rejeu est pure, dans `src/lib/race/engine.ts`.
- **Échéances absolues.** Chaque frappe de bot est planifiée sur une échéance absolue
  (départ + somme des délais du runner) et non sur un délai relatif à la frappe précédente :
  le retard des minuteries ne s'accumule plus.
- **Attente visible.** Pendant la course, un coureur arrivé voit son rang et la liste des
  coureurs encore en course avec leur progression (« Tu as terminé 1er · en attente de :
  … »). Le `race:state` publie `finishMs` pour classer les arrivés.

## Conséquences

- Une course ne peut plus durer plus de 60 s après la dernière frappe humaine, même sans
  temps maximal.
- Un joueur qui réfléchit plus de 60 s sans taper est éliminé ; c'est accepté pour une
  course de dactylographie (le temps maximal reste disponible pour les courses longues).
- Les résultats des bots peuvent porter un temps d'arrivée postérieur au moment où ils
  sont affichés : c'est le temps qu'ils auraient réalisé.
- La déconnexion de plus de 30 s (ADR 0018) reste un abandon distinct, plus rapide.

## Alternatives écartées

- **Terminer dès la première arrivée** : contraire à COURSE-09 (chacun finit ou abandonne).
- **Bouton « Terminer la course » pour l'hôte** : demande une action humaine, ne règle
  pas l'attente des bots, et l'hôte peut lui-même être l'absent.
- **Classer les bots restants par progression au moment de l'arrêt** : classement différent
  de celui qu'ils auraient obtenu ; le rejeu déterministe donne le même résultat.
- **Accélérer les minuteries des bots** : garde une attente et fausse les séries de MPM.
