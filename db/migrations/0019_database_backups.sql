CREATE TABLE database_backups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL,
  object_key text,
  byte_size integer,
  error text,
  triggered_by uuid REFERENCES accounts(id),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX database_backups_started_idx ON database_backups (started_at);
