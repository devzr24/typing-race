# Utilisation de l’IA

## Outils et règles du projet

Claude Code (Opus) a découpé les tâches, rédigé les briefs et arbitré les constats
de relecture. Codex a développé la majorité des fonctionnalités et des tests.
Claude Sonnet a relu les changements ou pris le relais en développement, avec
une relecture par Codex. Claude Haiku a exploré le code et les bibliothèques.
Vitest, Playwright, axe, Lighthouse et GitHub Actions ont servi à vérifier
les changements.

Les instructions et rôles sont versionnés dans [CLAUDE.md](../CLAUDE.md),
[AGENTS.md](../AGENTS.md), [les fiches des agents](../.claude/agents/) et
[le guide d’orchestration](../.claude/workflow/orchestrator.md).
L’énoncé réserve à l’étudiant la création du nom et du logo.

## Trois erreurs détectées et corrigées

### 1. Une course bloquée après un départ

Le moteur abandonnait un joueur déconnecté depuis 30 secondes, mais gardait
en course un joueur parti volontairement ou expulsé. La relecture de Sonnet
a relevé que, sans limite de temps, la manche pouvait rester bloquée après
l’arrivée du dernier joueur présent. Elle a aussi repéré un verrou PostgreSQL
pris à chaque paquet de frappes.

Le départ et l’expulsion marquent désormais le coureur comme ayant abandonné.
Le serveur valide les frappes en mémoire et limite leur débit par joueur.
Des tests couvrent les deux types de départ et la fin de course sans limite.

### 2. Le pseudonyme changeait en base, mais restait identique dans l’en-tête

La première implémentation mettait à jour le jeton de session et rafraîchissait
la page côté serveur. Un parcours Playwright avec PostgreSQL a montré que
l’en-tête gardait l’ancien nom, même si le formulaire affichait le nouveau.
Le rendu lisait encore les cookies de la requête entrante.

Après un enregistrement réussi, le client appelle `router.refresh()`. La
nouvelle requête transporte le jeton mis à jour. Le test vérifie le nouveau nom
dans le formulaire et dans l’en-tête.

### 3. Une piste annoncée fluide tournait à 5 images par seconde

Une première optimisation s’appuyait sur l’isolation CSS et la mémoïsation.
La mesure en Chromium avec un processeur ralenti quatre fois a montré que la
piste restait saccadée. En mesurant avec différents éléments masqués, l’équipe
a isolé le coût de la zone de frappe et de la route animée.

Le texte est désormais rendu par segments et les compteurs de la piste sont
échantillonnés à 2 Hz. Les marqueurs sont ensuite passés à un canvas unique.
Le test local à 30 coureurs a été réactivé. Les conditions de mesure et les
résultats sont consignés dans [l’ADR 0020](adr/0020-piste-en-canvas.md) et
la [matrice des exigences](EXIGENCES.md).

## Réflexion personnelle

À compléter par l’étudiant avec ce qu’il a appris, les décisions qu’il a prises
et ce qu’il changerait dans sa façon de travailler avec les agents.
