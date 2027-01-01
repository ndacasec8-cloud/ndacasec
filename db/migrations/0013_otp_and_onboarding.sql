CREATE TABLE email_otp_dispatches (
  email text PRIMARY KEY,
  last_sent_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE e2e_otp_captures (
  email text PRIMARY KEY,
  code text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE student_profiles
  ADD COLUMN academic_status text,
  ADD COLUMN graduation_year integer;

ALTER TABLE student_profiles
  ADD CONSTRAINT student_profiles_academic_status_check
  CHECK (
    academic_status IS NULL
    OR academic_status IN ('current_student', 'graduated')
  );

ALTER TABLE organisations
  ALTER COLUMN cac_number DROP NOT NULL,
  ALTER COLUMN contact_person DROP NOT NULL;

ALTER TABLE profile_documents
  DROP CONSTRAINT IF EXISTS profile_documents_kind_check;

ALTER TABLE profile_documents
  ADD CONSTRAINT profile_documents_kind_check
  CHECK (kind IN (
    'cv',
    'supporting',
    'passport_photo',
    'student_id',
    'admission_letter',
    'graduation_proof'
  ));
