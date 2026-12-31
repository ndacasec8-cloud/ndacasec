CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES opportunities(id),
  applicant_account_id uuid NOT NULL REFERENCES accounts(id),
  status text NOT NULL CHECK (status IN (
    'submitted',
    'under_review',
    'shortlisted',
    'interview_scheduled',
    'rejected',
    'selected',
    'withdrawn'
  )),
  snapshot jsonb NOT NULL,
  internal_note text,
  centre_note text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX applications_active_pair_idx
  ON applications (opportunity_id, applicant_account_id)
  WHERE status <> 'withdrawn';

CREATE INDEX applications_opportunity_idx ON applications (opportunity_id, status);
CREATE INDEX applications_applicant_idx ON applications (applicant_account_id, submitted_at);
CREATE INDEX applications_status_idx ON applications (status, submitted_at);

CREATE TABLE application_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES opportunity_questions(id),
  answer_text text,
  document_id uuid REFERENCES documents(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (application_id, question_id)
);

CREATE TABLE application_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  actor_account_id uuid NOT NULL REFERENCES accounts(id),
  from_status text,
  to_status text NOT NULL,
  note text,
  internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX application_events_application_idx ON application_events (application_id, created_at);

CREATE TABLE interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  scheduled_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 60,
  mode text NOT NULL CHECK (mode IN ('in_person', 'virtual', 'phone')),
  location_or_link text NOT NULL,
  instructions text NOT NULL,
  status text NOT NULL CHECK (status IN ('scheduled', 'rescheduled', 'cancelled', 'completed')),
  created_by uuid NOT NULL REFERENCES accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX interviews_application_idx ON interviews (application_id, scheduled_at);
CREATE INDEX interviews_provider_idx ON interviews (created_by, scheduled_at);

CREATE TABLE deadline_exceptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  applicant_account_id uuid REFERENCES accounts(id),
  granted_by uuid NOT NULL REFERENCES accounts(id),
  expires_at timestamptz NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX deadline_exceptions_lookup_idx
  ON deadline_exceptions (opportunity_id, applicant_account_id, expires_at);
