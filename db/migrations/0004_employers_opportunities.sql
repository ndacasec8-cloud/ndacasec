ALTER TABLE organisations
  ADD COLUMN description text,
  ADD COLUMN website text,
  ADD COLUMN hiring_contact text;

CREATE TABLE organisation_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  document_id uuid NOT NULL UNIQUE REFERENCES documents(id),
  kind text NOT NULL CHECK (kind IN ('cac_certificate', 'company_profile', 'contact_identification')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid REFERENCES organisations(id),
  created_by uuid NOT NULL REFERENCES accounts(id),
  centre_owned boolean NOT NULL DEFAULT false,
  category_slug text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  requirements text NOT NULL,
  qualifications text NOT NULL,
  location text NOT NULL,
  application_instructions text NOT NULL,
  salary_text text,
  deadline timestamptz NOT NULL,
  eligibility jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL CHECK (status IN (
    'draft',
    'pending_review',
    'approved',
    'rejected',
    'paused',
    'withdrawn',
    'closed',
    'expired'
  )),
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX opportunities_status_idx ON opportunities(status);
CREATE INDEX opportunities_category_idx ON opportunities(category_slug);
CREATE INDEX opportunities_deadline_idx ON opportunities(deadline);
CREATE INDEX opportunities_organisation_idx ON opportunities(organisation_id);

CREATE TABLE opportunity_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  prompt text NOT NULL,
  question_type text NOT NULL CHECK (question_type IN (
    'text',
    'long_text',
    'dropdown',
    'yes_no',
    'multiple_choice',
    'file'
  )),
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  required boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
