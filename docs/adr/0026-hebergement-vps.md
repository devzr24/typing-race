# ADR 0026 — Hébergement sur un VPS

- **Statut :** accepté
- **Date :** 2026-11-20
- **Remplace :** ADR 0001

## Contexte

L'énoncé demande un hébergement sur VPS (exigence TECH-05). Le choix de Railway (ADR 0001)
était un écart, et l'URL Railway renvoie 404 depuis novembre 2026. Le VPS disponible
(Ubuntu 24.04, 4 cœurs, 8 Go) héberge déjà un autre projet : Caddy y occupe les ports 80 et 443,
et un PostgreSQL en conteneur lui est réservé.

## Décision

- **Adresse :** `https://keyclue.duckdns.org`, sous-domaine gratuit DuckDNS pointant vers l'IP du VPS.
- **HTTPS :** le Caddy existant reçoit un bloc de site `keyclue.duckdns.org` qui relaie vers
  `127.0.0.1:3000`. Il obtient et renouvelle seul le certificat Let's Encrypt, et relaie les
  WebSockets de Socket.IO sans configuration particulière.
- **Base :** conteneur Docker `keyclue-db` (PostgreSQL 16), distinct de celui de l'autre projet,
  publié seulement sur `127.0.0.1:5433`, volume `keyclue-pgdata`.
- **Application :** utilisateur système `keyclue`, dépôt dans `/home/keyclue/app`, service systemd
  `keyclue` (`npm start`, redémarrage en cas d'échec), un seul processus (l'état de Socket.IO est en mémoire).
- **Secrets :** dans `/home/keyclue/app/.env` (droits 600), générés sur le serveur ; jamais dans le dépôt.
- **Migrations et seed au démarrage :** déclenchés par `DEPLOYED=1` au lieu de `RAILWAY_ENVIRONMENT`
  (ADR 0008 et 0013 inchangés sur le fond, seule la condition change). `AUTH_URL` est exigée quand `DEPLOYED=1`.
- **Exposition :** avec `DEPLOYED=1`, Node n'écoute que sur 127.0.0.1 ; le pare-feu n'ouvre que 22, 80 et 443.
- **Déploiement continu :** une action GitHub, après une CI réussie sur `master`, se connecte en SSH et lance
  `deploy/deploy.sh` (mise à jour du code, `npm ci`, build, redémarrage, attente de `/api/health`).
  Sa clé SSH est limitée côté serveur (`command=…,restrict`) : elle ne peut que déployer.
  Le VPS lit le dépôt privé avec une clé de déploiement en lecture seule.

## Conséquences

- Conforme à l'énoncé ; aucun coût d'hébergement supplémentaire.
- Maintenance à notre charge : mises à jour du système, sauvegardes de la base (`pg_dump` du conteneur).
- Le fichier de configuration et les procédures sont versionnés dans `deploy/`.
- Le Caddyfile est partagé avec l'autre projet : toute modification se fait par ajout, après sauvegarde
  et `caddy validate`.
- Le build se fait sur le VPS : quelques minutes d'indisponibilité au redémarrage.

## Alternatives écartées

- **Nginx :** Caddy occupe déjà 80/443 et gère les certificats ; deux serveurs web seraient en conflit.
- **Base partagée avec l'autre projet :** couplage des sauvegardes, des versions et des accès.
- **Adresse sslip.io :** fonctionne sans compte, mais dépend de l'IP et reste peu lisible.
- **Image Docker de l'application :** plus de pièces à maintenir pour un seul processus Node.
