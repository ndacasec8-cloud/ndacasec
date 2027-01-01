ALTER TABLE overlay_config
  ADD COLUMN IF NOT EXISTS draft jsonb,
  ADD COLUMN IF NOT EXISTS published_version integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS overlay_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version integer NOT NULL UNIQUE,
  payload jsonb NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  published_by uuid REFERENCES accounts(id)
);

CREATE TABLE IF NOT EXISTS brand_assets (
  id text PRIMARY KEY,
  object_key text NOT NULL,
  content_type text NOT NULL,
  byte_size integer NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES accounts(id)
);
