CREATE TABLE IF NOT EXISTS event_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  alt text,
  status text NOT NULL DEFAULT 'processing',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status IN ('processing', 'ready')),
  CHECK (position >= 0 AND position < 3)
);

CREATE INDEX IF NOT EXISTS event_images_event_idx ON event_images (event_id, position);

ALTER TABLE opportunities
  ADD COLUMN IF NOT EXISTS listing_type text,
  ADD COLUMN IF NOT EXISTS image_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS image_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS external_apply_url text;

UPDATE opportunities
SET listing_type = CASE
  WHEN category_slug IN ('employment', 'graduate-programme', 'internship', 'trainee-placement', 'service-placement', 'scholarship') THEN category_slug
  WHEN category_slug IN ('graduate', 'graduate-programme', 'graduate_programme') THEN 'graduate-programme'
  WHEN category_slug IN ('intern', 'internship', 'siwes') THEN 'internship'
  WHEN category_slug IN ('trainee', 'trainee-place', 'trainee-placement') THEN 'trainee-placement'
  WHEN category_slug IN ('service', 'nysc', 'service-placement') THEN 'service-placement'
  WHEN category_slug IN ('scholarship', 'scholarships') THEN 'scholarship'
  ELSE 'employment'
END
WHERE listing_type IS NULL;

ALTER TABLE opportunities
  ALTER COLUMN listing_type SET DEFAULT 'employment',
  ALTER COLUMN listing_type SET NOT NULL;

INSERT INTO categories (kind, name, slug, active)
VALUES
  ('opportunity', 'Employment', 'employment', true),
  ('opportunity', 'Graduate Programme', 'graduate-programme', true),
  ('opportunity', 'Internship', 'internship', true),
  ('opportunity', 'Trainee Placement', 'trainee-placement', true),
  ('opportunity', 'Service Placement', 'service-placement', true),
  ('opportunity', 'Scholarship', 'scholarship', true)
ON CONFLICT (kind, slug) DO UPDATE SET name = EXCLUDED.name, active = true;
