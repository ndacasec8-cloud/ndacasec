ALTER TABLE opportunities
  ADD COLUMN season_id uuid;

CREATE TABLE siwes_placements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_account_id uuid NOT NULL REFERENCES accounts(id),
  organisation_name text NOT NULL,
  organisation_id uuid REFERENCES organisations(id),
  supervisor_name text,
  starts_on date,
  ends_on date,
  session_label text,
  status text NOT NULL CHECK (status IN (
    'requested',
    'request_approved',
    'rejected',
    'placement_submitted',
    'placement_confirmed',
    'in_progress',
    'midpoint_done',
    'final_submitted',
    'evaluated',
    'completed',
    'incomplete'
  )),
  evaluator_account_id uuid REFERENCES accounts(id),
  remarks text,
  request_document_id uuid REFERENCES documents(id),
  placement_document_id uuid REFERENCES documents(id),
  report_document_id uuid REFERENCES documents(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX siwes_placements_student_idx ON siwes_placements (student_account_id, created_at);
CREATE INDEX siwes_placements_status_idx ON siwes_placements (status, session_label);

CREATE TABLE siwes_log_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL REFERENCES siwes_placements(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  activity text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE siwes_midpoints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL UNIQUE REFERENCES siwes_placements(id) ON DELETE CASCADE,
  student_comment text,
  reviewer_comment text,
  student_done boolean NOT NULL DEFAULT false,
  reviewer_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE siwes_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement_id uuid NOT NULL UNIQUE REFERENCES siwes_placements(id) ON DELETE CASCADE,
  evaluator_account_id uuid REFERENCES accounts(id),
  score integer,
  comments text NOT NULL,
  document_id uuid REFERENCES documents(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE trainee_seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  eligibility jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL CHECK (status IN ('draft', 'open', 'closed')),
  created_by uuid NOT NULL REFERENCES accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE trainee_season_employers (
  season_id uuid NOT NULL REFERENCES trainee_seasons(id) ON DELETE CASCADE,
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  PRIMARY KEY (season_id, organisation_id)
);

ALTER TABLE opportunities
  ADD CONSTRAINT opportunities_season_fk
  FOREIGN KEY (season_id) REFERENCES trainee_seasons(id);

CREATE TABLE directory_entries (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  opted_in boolean NOT NULL DEFAULT false,
  visible_fields jsonb NOT NULL DEFAULT '["fullName","graduationYear","department"]'::jsonb,
  allow_contact boolean NOT NULL DEFAULT false,
  mentoring_available boolean NOT NULL DEFAULT false,
  hidden_by_staff boolean NOT NULL DEFAULT false,
  sector text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE mentoring_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_account_id uuid NOT NULL REFERENCES accounts(id),
  requester_account_id uuid NOT NULL REFERENCES accounts(id),
  message text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  scheduled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX mentoring_active_pair_uidx
  ON mentoring_requests (mentor_account_id, requester_account_id)
  WHERE status IN ('pending', 'accepted');

CREATE TABLE mentoring_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentoring_request_id uuid REFERENCES mentoring_requests(id),
  directory_account_id uuid REFERENCES accounts(id),
  reporter_account_id uuid NOT NULL REFERENCES accounts(id),
  reason text NOT NULL,
  status text NOT NULL CHECK (status IN ('open', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE outcome_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  wave text NOT NULL CHECK (wave IN ('6m', '12m')),
  opens_at timestamptz NOT NULL,
  closes_at timestamptz NOT NULL,
  destination text CHECK (destination IN ('employed', 'nysc', 'further_study', 'unemployed', 'other')),
  organisation_name text,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, wave)
);

CREATE TABLE readiness_scores (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  score integer NOT NULL,
  components jsonb NOT NULL,
  missing_actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
