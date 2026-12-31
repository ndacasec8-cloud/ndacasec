ALTER TABLE import_jobs DROP CONSTRAINT IF EXISTS import_jobs_kind_check;
ALTER TABLE import_jobs
  ADD CONSTRAINT import_jobs_kind_check
  CHECK (kind IN (
    'student_list',
    'alumni_list',
    'student',
    'alumni',
    'employer',
    'opportunity'
  ));
