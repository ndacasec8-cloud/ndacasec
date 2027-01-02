CREATE TABLE IF NOT EXISTS mentor_profiles (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  offering boolean NOT NULL DEFAULT false,
  expertise text[] NOT NULL DEFAULT '{}',
  industry text,
  availability text NOT NULL DEFAULT 'not_available',
  capacity integer NOT NULL DEFAULT 3,
  preferred_mode text NOT NULL DEFAULT 'either',
  bio text,
  hidden_by_staff boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (availability IN ('available', 'limited', 'not_available')),
  CHECK (preferred_mode IN ('online', 'in_person', 'either'))
);

ALTER TABLE mentoring_requests
  ADD COLUMN IF NOT EXISTS goal text,
  ADD COLUMN IF NOT EXISTS decision_note text;
