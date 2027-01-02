ALTER TABLE announcements DROP CONSTRAINT announcements_audience_check;
ALTER TABLE announcements ADD CONSTRAINT announcements_audience_check
  CHECK (audience IN ('public', 'all', 'student', 'alumni', 'employer', 'counsellor', 'casec_admin', 'system_admin'));
