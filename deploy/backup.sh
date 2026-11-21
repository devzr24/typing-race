#!/usr/bin/env bash
# Sauvegarde quotidienne de la base de production (conteneur keyclue-db).
# Lancé par root via keyclue-backup.service ; copie installée dans /usr/local/sbin/keyclue-backup.
set -euo pipefail

BACKUP_DIR=/var/backups/keyclue
KEEP=7
target="$BACKUP_DIR/keyclue-$(date -u +%F).dump"

umask 077
install -d -m 700 -o root -g root "$BACKUP_DIR"

tmp="$(mktemp "$BACKUP_DIR/.keyclue-XXXXXX.dump")"
trap 'rm -f "$tmp"' EXIT

docker exec keyclue-db pg_dump -U keyclue -Fc typing_race >"$tmp"

# Une archive illisible par pg_restore est un échec, pas une sauvegarde.
docker exec -i keyclue-db pg_restore --list >/dev/null <"$tmp"

chmod 600 "$tmp"
mv -f "$tmp" "$target"
trap - EXIT

# Rotation : garder les KEEP sauvegardes les plus récentes (une par jour).
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'keyclue-*.dump' -printf '%f\n' \
  | sort -r | tail -n +$((KEEP + 1)) \
  | while read -r old; do rm -f -- "$BACKUP_DIR/$old"; done

echo "Sauvegarde : $target ($(stat -c %s "$target") octets)"
