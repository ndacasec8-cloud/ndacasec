CREATE TABLE email_template_overrides (
  id text PRIMARY KEY,
  subject text NOT NULL,
  body text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES accounts(id)
);

CREATE TABLE notification_event_overrides (
  event_type text PRIMARY KEY,
  portal_enabled boolean NOT NULL,
  email_enabled boolean NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES accounts(id)
);
