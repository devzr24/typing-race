#!/usr/bin/env bash
set -euo pipefail

cd /home/keyclue/app
git fetch origin
git reset --hard origin/master
npm ci
npm run build
printf 'GIT_COMMIT=%s\n' "$(git rev-parse HEAD)" > .deploy-env
sudo systemctl restart keyclue

deadline=$((SECONDS + 60))
while (( SECONDS < deadline )); do
    remaining=$((deadline - SECONDS))
    status=$(curl --silent --output /dev/null --write-out '%{http_code}' \
        --max-time "$remaining" http://127.0.0.1:3000/api/health) || status=000
    if [[ "$status" == "200" ]]; then
        echo "Déploiement prêt."
        exit 0
    fi
    if (( SECONDS < deadline )); then
        sleep 1
    fi
done

echo "Échec : /api/health ne répond pas 200 après 60 secondes." >&2
exit 1
