ALTER TABLE alumni_profiles
  ADD COLUMN IF NOT EXISTS current_employer text,
  ADD COLUMN IF NOT EXISTS job_title text,
  ADD COLUMN IF NOT EXISTS job_type text,
  ADD COLUMN IF NOT EXISTS industry text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS linkedin_url text,
  ADD COLUMN IF NOT EXISTS highlights text,
  ADD COLUMN IF NOT EXISTS mentoring_availability text NOT NULL DEFAULT 'not_available',
  ADD COLUMN IF NOT EXISTS field_visibility jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE alumni_profiles
  DROP CONSTRAINT IF EXISTS alumni_profiles_mentoring_availability_check;
ALTER TABLE alumni_profiles
  ADD CONSTRAINT alumni_profiles_mentoring_availability_check
  CHECK (mentoring_availability IN ('available', 'limited', 'not_available'));

CREATE TABLE IF NOT EXISTS alumni_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  addressee_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('pending', 'accepted', 'declined', 'blocked')),
  message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (requester_account_id <> addressee_account_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS alumni_connections_pair_uidx
  ON alumni_connections (
    LEAST(requester_account_id, addressee_account_id),
    GREATEST(requester_account_id, addressee_account_id)
  );

CREATE INDEX IF NOT EXISTS alumni_connections_addressee_idx
  ON alumni_connections (addressee_account_id, status);

CREATE INDEX IF NOT EXISTS alumni_connections_requester_idx
  ON alumni_connections (requester_account_id, status);
