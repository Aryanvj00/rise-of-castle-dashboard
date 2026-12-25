# Castle Ledger operations

## Service and secrets

The service runs as the non-login Linux account `castleledger`. Peer authentication maps the local Unix socket connection to the PostgreSQL login of the same name. The separate database owner `castleowner` cannot log in. PostgreSQL does not need a TCP listener. Keep the HTTP service on 127.0.0.1 behind HTTPS with request inspection disabled. Do not log bodies, authorization headers, environment files or query parameters.

The application is installed under `/opt/castle-ledger/current` and Chromium under `/opt/castle-ledger/browser`. The edited checkout is separate. The systemd service reads a 32-byte binary key via LoadCredential. User login keys are represented by keyed verifiers. Existing SHA-256 fingerprints are wrapped with HMAC during import. Names and JSON documents are encrypted with AES-256-GCM and bound to their owner and record type. IDs, roles, counters, dates and event identifiers remain available to the database. Only the authenticated profile selects a document owner. The service is trusted to set the PostgreSQL transaction scope. A compromised application host could read account data.

**Recovery requires both files in /etc/castle-ledger.** Store an independent, access-controlled copy of `ledger.key` and `backup.pass` in an approved secrets vault. Keep encrypted backups separately off the VM. Neither belongs in Git or the web directory. Never overwrite or regenerate a key for an existing installation. Restrict the directory to root mode 0700 and files to 0600. The encrypted pre-import archive includes the original administrator credential and must be treated as sensitive.

## Initial import on a fresh host

1. Install PostgreSQL 16, Node, Chromium dependencies, GnuPG and the Linux service account. Use local peer auth and a dedicated PostgreSQL instance. Create a NOLOGIN owner and an unprivileged LOGIN role as above, both NOSUPERUSER NOBYPASSRLS. Create database `castleledger` owned by `castleowner`, revoke public database privileges and grant CONNECT to `castleledger`.
2. Run [schema.sql](db/schema.sql) with `SET ROLE castleowner` in this fresh database. Generate the protected files once using `openssl rand -out ledger.key 32` and `openssl rand -hex 32 > backup.pass` under umask 077. Build using `npm ci && npm run build`. Install matching Chromium with `PLAYWRIGHT_BROWSERS_PATH=/opt/castle-ledger/browser ./node_modules/.bin/playwright install chromium --only-shell`.
3. Stop legacy writes, make and verify an encrypted legacy archive, and stage the source on private tmpfs. It contains the original .env, login.json and data tree. Temporarily grant SELECT, INSERT on ledger.members and INSERT on ledger.validation to the runtime role. With no web process running, run `node dist/migrate.js PRIVATE_SOURCE_DIRECTORY ADMIN_DISPLAY_NAME` as the service account using PGDATABASE and CREDENTIALS_DIRECTORY pointing to a protected temporary credential directory. It refuses a populated database and checks every imported document before commit. Run [finish-import.sql](deploy/finish-import.sql) as owner immediately, including on failure. Remove temporary copies. Keep the original archive for recovery.
4. Install a root-owned release with dist, public, package files and production node_modules. Point the current symlink to it. Install the three units from deploy into /etc/systemd/system and deploy/backup.sh as /usr/local/sbin/castle-ledger-backup mode 0750. Create /var/backups/castle-ledger mode 0700 owned by root. Reload systemd and enable the service and backup timer. Only one instance should schedule claims. The default schedule runs at 02:45 UTC with retries.

## Updates and tests

Run `npm ci`, `npm run typecheck`, `npm test` and `npm run build` in the checkout. The profile test additionally requires an empty isolated database named `castleledger_test` with the same schema and temporary import privileges, its own random test key and PGDATABASE set explicitly. Set TEST_BROWSER=yes and PLAYWRIGHT_BROWSERS_PATH to exercise sign-in and creation in Chromium. Use synthetic credentials only. Destroy the disposable test database after verification.

Deploy a new, clean release directory. Keep release contents read-only to the service user. Update the current symlink and restart with `sudo systemctl restart castle-ledger`. Check `curl -fsS http://127.0.0.1:7901/health` and `sudo systemctl is-active castle-ledger`. Changing files in the checkout alone does not update a running release. Avoid restarting mid-claim. Restarts end sessions and clear pending retry timers.

## Backups and recovery

`sudo systemctl start castle-ledger-backup.service` runs a backup now. Check the result and next run with `sudo systemctl list-timers castle-ledger-backup.timer`. The timer creates encrypted custom-format dumps daily around 03:40 UTC. It checks the archive catalog and retains about a month locally. The legacy tar archive is separate.

For a restore drill, create an isolated database with matching roles and restrict CONNECT. Run the following from a root shell, supplying the selected archive path and a fresh, empty restore database. Keep the pipeline local.

```bash
set -euo pipefail
gpg --batch --pinentry-mode loopback --passphrase-file /etc/castle-ledger/backup.pass \
  --decrypt "$ARCHIVE" | runuser -u postgres -- pg_restore --exit-on-error -d "$RESTORE_DB"
```

Verify table contents, roles, sign-in and saved plans using the matching application key and CRON_SCHEDULE=off on a separate loopback port before switching production. Store recovery material independently. For a legacy tar archive use the same decryption step with tar in a protected temporary directory instead of pg_restore. Never print credentials.

## Access controls

Sign-in creates an in-memory server session with 15 minutes idle and an eight-hour maximum. A SameSite=Strict HttpOnly cookie (Secure with the __Host- prefix over the HTTPS tunnel) is paired with a tab selector sent in a custom header. Session storage contains the selector and active page only. A selector alone cannot authenticate. Refresh revalidates the session and reloads the saved plan. Logout revokes that session and clears its cookie. Background rewards polling does not extend idle time. Login attempts and authenticated actions are rate-limited per process. Only role-authorized server-rendered administration is available. Use a privileged database operator to disable a member by setting enabled=false for their verified UUID. The service checks status and role on each request. Stop any active worker before emergency revocation. Granting administration is deliberately outside the website.

Production readiness also depends on host patching, restricted operator access, key management, monitoring, restore drills, independent security review and an incident response process. API keys are single-factor credentials.
