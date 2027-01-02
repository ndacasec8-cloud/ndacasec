ALTER TABLE accounts ADD COLUMN IF NOT EXISTS faculty text;
ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS faculty text;
ALTER TABLE alumni_profiles ADD COLUMN IF NOT EXISTS faculty text;
ALTER TABLE verification_list_rows ADD COLUMN IF NOT EXISTS faculty text;

CREATE INDEX IF NOT EXISTS student_profiles_faculty_idx ON student_profiles (faculty);
CREATE INDEX IF NOT EXISTS alumni_profiles_faculty_idx ON alumni_profiles (faculty);
