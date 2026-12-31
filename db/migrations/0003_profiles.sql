CREATE TABLE student_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE,
  phone text,
  address text,
  programme text,
  department text,
  level text,
  qualification text,
  matric_number text,
  cgpa numeric(4, 2),
  skills text[] NOT NULL DEFAULT '{}',
  interests text[] NOT NULL DEFAULT '{}',
  career_objectives text,
  biography text,
  links jsonb NOT NULL DEFAULT '[]'::jsonb,
  cv_document_id uuid REFERENCES documents(id),
  completeness integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX student_profiles_department_idx ON student_profiles(department);
CREATE INDEX student_profiles_completeness_idx ON student_profiles(completeness);

CREATE TABLE alumni_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE,
  phone text,
  address text,
  programme text,
  department text,
  graduation_year integer,
  qualification text,
  matric_number text,
  cgpa numeric(4, 2),
  skills text[] NOT NULL DEFAULT '{}',
  interests text[] NOT NULL DEFAULT '{}',
  career_objectives text,
  biography text,
  links jsonb NOT NULL DEFAULT '[]'::jsonb,
  employment_status text,
  cv_document_id uuid REFERENCES documents(id),
  completeness integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX alumni_profiles_department_idx ON alumni_profiles(department);
CREATE INDEX alumni_profiles_completeness_idx ON alumni_profiles(completeness);

CREATE TABLE profile_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  document_id uuid NOT NULL UNIQUE REFERENCES documents(id),
  kind text NOT NULL CHECK (kind IN ('cv', 'supporting')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX profile_documents_account_idx ON profile_documents(account_id);
