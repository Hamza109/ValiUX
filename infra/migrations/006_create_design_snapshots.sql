-- Migration 006: design_snapshots (US-042)
CREATE TABLE IF NOT EXISTS design_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_job_id UUID NOT NULL UNIQUE REFERENCES validation_jobs (id) ON DELETE CASCADE,
  storage_ref VARCHAR(512) NOT NULL,
  retention_policy VARCHAR(32) NOT NULL DEFAULT 'ephemeral',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (retention_policy = 'ephemeral')
);

CREATE INDEX IF NOT EXISTS idx_design_snapshots_expires_at ON design_snapshots (expires_at);
