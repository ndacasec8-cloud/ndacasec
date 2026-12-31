CREATE TABLE availability_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_account_id uuid NOT NULL REFERENCES accounts(id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('open', 'booked', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

CREATE INDEX availability_slots_provider_idx ON availability_slots (provider_account_id, starts_at);
CREATE INDEX availability_slots_open_idx ON availability_slots (status, starts_at);

CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id uuid NOT NULL REFERENCES availability_slots(id),
  requester_account_id uuid REFERENCES accounts(id),
  guest_email text,
  guest_name text,
  purpose text NOT NULL,
  details text,
  status text NOT NULL CHECK (status IN (
    'pending',
    'approved',
    'rejected',
    'rescheduled',
    'cancelled',
    'completed'
  )),
  meeting_link text,
  staff_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (requester_account_id IS NOT NULL OR guest_email IS NOT NULL)
);

CREATE UNIQUE INDEX bookings_active_slot_uidx
  ON bookings (slot_id)
  WHERE status IN ('pending', 'approved', 'rescheduled');

CREATE INDEX bookings_requester_idx ON bookings (requester_account_id, created_at);
CREATE INDEX bookings_guest_email_idx ON bookings (guest_email);

CREATE TABLE case_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_account_id uuid NOT NULL REFERENCES accounts(id),
  author_account_id uuid NOT NULL REFERENCES accounts(id),
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX case_notes_subject_idx ON case_notes (subject_account_id, created_at);

CREATE TABLE follow_up_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_account_id uuid NOT NULL REFERENCES accounts(id),
  author_account_id uuid NOT NULL REFERENCES accounts(id),
  title text NOT NULL,
  due_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('open', 'done')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX follow_up_tasks_subject_idx ON follow_up_tasks (subject_account_id, due_at);

CREATE TABLE at_risk_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_account_id uuid NOT NULL REFERENCES accounts(id),
  reason_category text NOT NULL CHECK (reason_category IN (
    'empty_profile',
    'no_applications',
    'missed_appointments',
    'staff_judgement'
  )),
  note text,
  source text NOT NULL CHECK (source IN ('manual', 'automatic')),
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX at_risk_flags_active_idx ON at_risk_flags (active, subject_account_id);

CREATE TABLE cvs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  title text NOT NULL,
  template text NOT NULL CHECK (template IN ('classic', 'compact', 'modern')),
  sections jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_default boolean NOT NULL DEFAULT false,
  pdf_document_id uuid REFERENCES documents(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX cvs_account_idx ON cvs (account_id, updated_at);
CREATE UNIQUE INDEX cvs_one_default_uidx ON cvs (account_id) WHERE is_default = true;

CREATE TABLE cv_clinic_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id),
  cv_id uuid REFERENCES cvs(id),
  document_id uuid REFERENCES documents(id),
  note text,
  status text NOT NULL CHECK (status IN (
    'submitted',
    'claimed',
    'needs_revision',
    'accepted'
  )),
  reviewer_account_id uuid REFERENCES accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX cv_clinic_cases_status_idx ON cv_clinic_cases (status, created_at);

CREATE TABLE cv_clinic_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES cv_clinic_cases(id) ON DELETE CASCADE,
  actor_account_id uuid NOT NULL REFERENCES accounts(id),
  action text NOT NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX cv_clinic_events_case_idx ON cv_clinic_events (case_id, created_at);
