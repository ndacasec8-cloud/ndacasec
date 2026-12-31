ALTER TABLE accounts
  ADD COLUMN matric_number text,
  ADD COLUMN department text,
  ADD COLUMN level text,
  ADD COLUMN graduation_year integer,
  ADD COLUMN phone text,
  ADD COLUMN preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN privacy_notice_version text,
  ADD COLUMN privacy_accepted_at timestamptz,
  ADD COLUMN organisation_id uuid;

CREATE UNIQUE INDEX accounts_matric_live_idx
  ON accounts (matric_number)
  WHERE matric_number IS NOT NULL
    AND role IN ('student', 'alumni')
    AND status <> 'deactivated';

CREATE TABLE organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cac_number text NOT NULL,
  official_email text NOT NULL,
  contact_person text NOT NULL,
  phone text,
  industry text,
  address text,
  status text NOT NULL CHECK (status IN (
    'incomplete',
    'pending_review',
    'approved',
    'rejected',
    'suspended',
    'deactivated'
  )),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX organisations_cac_live_idx
  ON organisations (cac_number)
  WHERE status <> 'rejected';

ALTER TABLE accounts
  ADD CONSTRAINT accounts_organisation_id_fkey
  FOREIGN KEY (organisation_id) REFERENCES organisations(id);

CREATE TABLE employer_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL UNIQUE REFERENCES organisations(id),
  account_id uuid NOT NULL UNIQUE REFERENCES accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE verification_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('student', 'alumni')),
  imported_by uuid REFERENCES accounts(id),
  row_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE verification_list_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL REFERENCES verification_lists(id) ON DELETE CASCADE,
  matric_number text NOT NULL,
  full_name text NOT NULL,
  department text,
  level text,
  graduation_year integer,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX verification_list_rows_matric_idx
  ON verification_list_rows(list_id, matric_number);

CREATE TABLE verification_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL UNIQUE REFERENCES accounts(id),
  kind text NOT NULL CHECK (kind IN ('student', 'alumni')),
  status text NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
  evidence_document_id uuid REFERENCES documents(id),
  reason text,
  reviewed_by uuid REFERENCES accounts(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE staff_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('counsellor', 'casec_admin', 'system_admin')),
  token_hash text NOT NULL UNIQUE,
  invited_by uuid NOT NULL REFERENCES accounts(id),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('student_list', 'alumni_list')),
  actor_account_id uuid REFERENCES accounts(id),
  accepted_count integer NOT NULL DEFAULT 0,
  rejected_count integer NOT NULL DEFAULT 0,
  error_report jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
