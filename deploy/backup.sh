#!/bin/bash
set -euo pipefail
umask 077
cd /var/backups/castle-ledger
target="ledger-$(date -u +%Y%m%dT%H%M%SZ).dump.gpg"
temp=$(mktemp -d)
trap 'rm -rf -- "$temp"' EXIT
args=(--batch --pinentry-mode loopback --passphrase-file /etc/castle-ledger/backup.pass --homedir "$temp")
runuser -u postgres -- pg_dump -Fc castleledger | gpg "${args[@]}" --cipher-algo AES256 --symmetric --output "$temp/dump"
gpg "${args[@]}" --decrypt "$temp/dump" | pg_restore --list >/dev/null
mv "$temp/dump" "$target"
find . -maxdepth 1 -name 'ledger-*.dump.gpg' -type f -mtime +30 -delete
