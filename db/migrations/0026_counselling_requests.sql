ALTER TABLE bookings
  ALTER COLUMN slot_id DROP NOT NULL;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS preferred_date date,
  ADD COLUMN IF NOT EXISTS preferred_time text,
  ADD COLUMN IF NOT EXISTS provider_account_id uuid REFERENCES accounts(id),
  ADD COLUMN IF NOT EXISTS confirmed_starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS confirmed_ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'in_person',
  ADD COLUMN IF NOT EXISTS location_or_link text;

ALTER TABLE bookings
  DROP CONSTRAINT IF EXISTS bookings_mode_check;
ALTER TABLE bookings
  ADD CONSTRAINT bookings_mode_check CHECK (mode IN ('in_person', 'online'));

CREATE INDEX IF NOT EXISTS bookings_provider_idx ON bookings (provider_account_id, created_at);
CREATE INDEX IF NOT EXISTS bookings_status_created_idx ON bookings (status, created_at);
