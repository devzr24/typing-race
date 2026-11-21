# Déploiement VPS (ADR 0026)

Ubuntu 24.04 partagé avec un autre projet (`wsb`) : ne jamais toucher à ses services,
à son conteneur `wsb-db-1` ni à son bloc dans le Caddyfile.
Prérequis : Node 24 (`/usr/bin/node`), Docker, Caddy 2.6, pare-feu `ufw` n'ouvrant que 22, 80 et 443.
`keyclue.duckdns.org` pointe vers l'IP du VPS (compte DuckDNS de l'étudiant).
Les commandes ci-dessous sont lancées par l'administrateur (`ubuntu`).

## Installation initiale

1. **Base dédiée** (mot de passe généré, gardé dans `/etc/keyclue/db-password`) :

   ```bash
   sudo install -d -m 700 /etc/keyclue
   openssl rand -hex 24 | sudo tee /etc/keyclue/db-password >/dev/null
   sudo chmod 600 /etc/keyclue/db-password
   sudo docker run -d --name keyclue-db --restart unless-stopped \
     -e POSTGRES_USER=keyclue -e POSTGRES_DB=typing_race \
     -e POSTGRES_PASSWORD="$(sudo cat /etc/keyclue/db-password)" \
     -v keyclue-pgdata:/var/lib/postgresql/data -p 127.0.0.1:5433:5432 \
     --health-cmd "pg_isready -U keyclue" postgres:16.15-bookworm
   ```

2. **Utilisateur et dépôt.** Le dépôt est privé : le VPS le lit avec une clé de déploiement
   en lecture seule (GitHub → Settings → Deploy keys).

   ```bash
   sudo adduser --system --group --home /home/keyclue --shell /bin/bash keyclue
   sudo -u keyclue ssh-keygen -q -t ed25519 -N "" -C keyclue-vps-deploy -f /home/keyclue/.ssh/id_ed25519
   sudo cat /home/keyclue/.ssh/id_ed25519.pub   # à ajouter comme deploy key (lecture seule)
   sudo -u keyclue sh -c 'ssh-keyscan -t ed25519 github.com >> /home/keyclue/.ssh/known_hosts'
   sudo -u keyclue git clone git@github.com:devzr24/typing-race.git /home/keyclue/app
   ```

3. **`.env`** (`/home/keyclue/app/.env`, droits 600, propriétaire `keyclue`, sans `export`) :

   ```
   DATABASE_URL="postgresql://keyclue:<mot de passe>@127.0.0.1:5433/typing_race?schema=public"
   PORT=3000
   AUTH_SECRET="<openssl rand -base64 32>"
   AUTH_URL=https://keyclue.duckdns.org
   DEPLOYED=1
   AUTH_GITHUB_ID=… / AUTH_GITHUB_SECRET=…
   AUTH_DISCORD_ID=… / AUTH_DISCORD_SECRET=…
   ```

   Retours OAuth à enregistrer : `https://keyclue.duckdns.org/api/auth/callback/github`
   et `…/api/auth/callback/discord`. Avec `DEPLOYED=1`, le serveur n'écoute que sur 127.0.0.1.

4. **Service** et droit limité au redémarrage :

   ```bash
   sudo cp /home/keyclue/app/deploy/keyclue.service /etc/systemd/system/
   echo "keyclue ALL=(root) NOPASSWD: /usr/bin/systemctl restart keyclue" | sudo tee /etc/sudoers.d/keyclue
   sudo chmod 440 /etc/sudoers.d/keyclue && sudo visudo -cf /etc/sudoers.d/keyclue
   sudo systemctl daemon-reload && sudo systemctl enable keyclue
   sudo -iu keyclue bash /home/keyclue/app/deploy/deploy.sh
   ```

   Le premier démarrage applique les migrations et charge le seed.

5. **Caddy** : ajouter le contenu de `deploy/Caddyfile.keyclue` à la fin de `/etc/caddy/Caddyfile`,
   sans toucher aux autres blocs, après sauvegarde :

   ```bash
   sudo cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.bak-$(date -u +%Y%m%dT%H%M%SZ)
   sudoedit /etc/caddy/Caddyfile
   sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
   sudo systemctl reload caddy
   curl --fail https://keyclue.duckdns.org/api/health
   ```

## Mises à jour

À la main : `sudo -iu keyclue bash /home/keyclue/app/deploy/deploy.sh`.
Le script remplace les fichiers suivis par `origin/master`, installe, construit, enregistre le
commit dans `.deploy-env`, redémarre et attend un HTTP 200 (60 s). Aucun retour arrière automatique :
journal avec `sudo journalctl -u keyclue -n 100 --no-pager`. Une modification de `deploy.sh`
ne s'applique qu'au déploiement suivant (le script en cours est celui d'avant la mise à jour).

**Automatique** : `.github/workflows/deploy.yml` se lance quand la CI réussit sur `master`.
La clé SSH de l'action ne peut **que** lancer le déploiement : dans `~ubuntu/.ssh/authorized_keys`,

```
command="sudo -iu keyclue bash /home/keyclue/app/deploy/deploy.sh",restrict ssh-ed25519 AAAA… github-actions-keyclue-deploy
```

Secrets du dépôt : `VPS_HOST`, `VPS_USER` (`ubuntu`), `VPS_SSH_KEY` (clé privée dédiée)
et `VPS_KNOWN_HOSTS` (sortie de `ssh-keyscan -t ed25519 <IP>`, vérifiée).

## Sauvegardes

Chaque nuit vers 3 h 30 (heure de l'Est), le timer `keyclue-backup.timer` lance
`keyclue-backup.service`, qui exécute `/usr/local/sbin/keyclue-backup` (copie de `deploy/backup.sh`) :
`pg_dump -Fc` de `typing_race` dans `/var/backups/keyclue/keyclue-AAAA-MM-JJ.dump` (date UTC,
dossier root 700, fichiers 600). L'archive est vérifiée par `pg_restore --list` avant d'être gardée ;
seules les 7 plus récentes sont conservées. Échec = service en erreur, visible dans le journal.
Les sauvegardes restent sur le VPS : les copier ailleurs de temps en temps (`scp`).

**Installation** (et après toute modification de ces fichiers ; le script est copié hors du dépôt
pour que l'utilisateur `keyclue` ne puisse pas modifier du code lancé par root) :

```bash
cd /home/keyclue/app/deploy
sudo install -m 700 -o root -g root backup.sh /usr/local/sbin/keyclue-backup
sudo install -m 644 keyclue-backup.service keyclue-backup.timer /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now keyclue-backup.timer
```

**Suivi** : `systemctl list-timers keyclue-backup.timer`, `sudo journalctl -u keyclue-backup -n 20`,
`sudo ls -l /var/backups/keyclue`. Sauvegarde immédiate : `sudo systemctl start keyclue-backup`.

**Restauration**, d'abord dans une base jetable pour vérifier l'archive :

```bash
F=/var/backups/keyclue/keyclue-AAAA-MM-JJ.dump
sudo docker exec keyclue-db createdb -U keyclue keyclue_restore_test
sudo cat "$F" | sudo docker exec -i keyclue-db pg_restore -U keyclue -d keyclue_restore_test --no-owner --exit-on-error
sudo docker exec keyclue-db psql -U keyclue -d keyclue_restore_test -c 'SELECT count(*) FROM "User"'
sudo docker exec keyclue-db dropdb -U keyclue keyclue_restore_test
```

Remplacer la production (perte de tout ce qui a suivi la sauvegarde) : arrêter le service, restaurer
en vidant les objets existants, redémarrer.

```bash
sudo systemctl stop keyclue
sudo cat "$F" | sudo docker exec -i keyclue-db pg_restore -U keyclue -d typing_race --clean --if-exists --no-owner --exit-on-error
sudo systemctl start keyclue && curl --fail https://keyclue.duckdns.org/api/health
```
