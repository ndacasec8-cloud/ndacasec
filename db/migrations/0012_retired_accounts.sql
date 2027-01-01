ALTER TABLE accounts DROP CONSTRAINT IF EXISTS accounts_status_check;

ALTER TABLE accounts
  ADD CONSTRAINT accounts_status_check
  CHECK (status = ANY (ARRAY[
    'unverified',
    'pending_verification',
    'active',
    'rejected',
    'suspended',
    'deactivated',
    'retired'
  ]));
