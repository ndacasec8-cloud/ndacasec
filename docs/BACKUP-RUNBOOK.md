# Backup and recovery runbook

## What is backed up

- The worker queues a `database_backup` job once a day.
- The job runs `pg_dump` against `DATABASE_URL` and stores the dump in the private object store under `backups/`.
- The web and worker images install a PostgreSQL 18 dump client, because the live database is PostgreSQL 18. The dump client version must be at least the database server version.
- A system administrator can also run a backup from Backup and recovery and download a completed dump through the portal.
- Uploaded documents stay in the object store. Database restore does not recreate those files.

## Daily check

1. Open System monitoring and confirm the database is reachable.
2. Confirm the last backup status is completed and the time is within the last day.
3. If the last backup failed, open Backup and recovery and run a backup. The stored error text does not include the database address.

## Restore the database

1. Stop the web and worker services.
2. Download the chosen dump from Backup and recovery, or copy it from the object store prefix `backups/`.
3. Restore into an empty database with `psql`, using a local administrator connection. Do not paste the production password into chat or tickets.
4. Point the services at the restored database and start them.
5. Sign in and confirm accounts, applications, and the audit trail are present.

## Restore uploaded files

1. Keep bucket versioning, or copy the bucket to a recovery prefix before a risky change.
2. After the database restore, point `R2_BUCKET` at the recovered bucket or prefix.
3. Open one stored document from the portal and confirm it downloads.

## Local restore test

```bash
bash scripts/backup-restore.sh --restore-test
```

This writes a dump, restores it into the local `casec_restore` database, and prints the recovered account count.
