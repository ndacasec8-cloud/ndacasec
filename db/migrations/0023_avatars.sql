ALTER TABLE accounts
  ADD COLUMN IF NOT EXISTS avatar_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS avatar_updated_at timestamptz;

ALTER TABLE accounts
  DROP CONSTRAINT IF EXISTS accounts_avatar_status_check;
ALTER TABLE accounts
  ADD CONSTRAINT accounts_avatar_status_check
  CHECK (avatar_status IN ('none', 'processing', 'ready'));
