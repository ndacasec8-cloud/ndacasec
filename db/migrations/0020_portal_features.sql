ALTER TABLE events
  ADD COLUMN IF NOT EXISTS ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'in_person',
  ADD COLUMN IF NOT EXISTS meeting_or_registration_url text;

ALTER TABLE events
  DROP CONSTRAINT IF EXISTS events_mode_check;
ALTER TABLE events
  ADD CONSTRAINT events_mode_check CHECK (mode IN ('in_person', 'online'));

ALTER TABLE resources
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'document',
  ADD COLUMN IF NOT EXISTS thumbnail_url text,
  ADD COLUMN IF NOT EXISTS duration text,
  ADD COLUMN IF NOT EXISTS speaker text;

ALTER TABLE resources
  DROP CONSTRAINT IF EXISTS resources_kind_check;
ALTER TABLE resources
  ADD CONSTRAINT resources_kind_check CHECK (kind IN ('document', 'video', 'link'));

ALTER TABLE availability_slots
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'in_person',
  ADD COLUMN IF NOT EXISTS location_or_link text;

ALTER TABLE availability_slots
  DROP CONSTRAINT IF EXISTS availability_slots_mode_check;
ALTER TABLE availability_slots
  ADD CONSTRAINT availability_slots_mode_check CHECK (mode IN ('in_person', 'online'));

ALTER TABLE support_enquiries
  ADD COLUMN IF NOT EXISTS account_id uuid REFERENCES accounts(id);

CREATE TABLE IF NOT EXISTS support_enquiry_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id uuid NOT NULL REFERENCES support_enquiries(id) ON DELETE CASCADE,
  author_account_id uuid REFERENCES accounts(id),
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS support_enquiry_messages_enquiry_idx
  ON support_enquiry_messages (enquiry_id, created_at);

ALTER TABLE newsletter_subscribers
  ADD COLUMN IF NOT EXISTS unsubscribe_token_hash text UNIQUE;

CREATE TABLE IF NOT EXISTS newsletter_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'scheduled', 'sent')),
  sent_at timestamptz,
  recipient_count integer NOT NULL DEFAULT 0,
  created_by uuid NOT NULL REFERENCES accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS newsletter_issues_status_idx ON newsletter_issues (status, created_at);

CREATE TABLE IF NOT EXISTS success_stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alumni_account_id uuid REFERENCES accounts(id),
  quote text NOT NULL,
  attribution text NOT NULL,
  consent boolean NOT NULL DEFAULT false,
  status text NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
  created_by uuid NOT NULL REFERENCES accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS success_stories_status_idx ON success_stories (status, created_at);
