ALTER TABLE email_otp_dispatches
  ADD COLUMN failed_count integer NOT NULL DEFAULT 0;
