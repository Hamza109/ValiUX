-- Migration 003: validation_jobs and reports (US-004 ownership)
CREATE TABLE IF NOT EXISTS validation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id),
  figma_file_id VARCHAR(64) NOT NULL,
  figma_node_id VARCHAR(64),
  figma_url TEXT NOT NULL,
  status VARCHAR(32) NOT NULL,
  current_stage VARCHAR(64),
  error_code VARCHAR(64),
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_validation_jobs_user_id_created_at
  ON validation_jobs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_validation_jobs_status ON validation_jobs (status);
CREATE INDEX IF NOT EXISTS idx_validation_jobs_figma_file_node
  ON validation_jobs (figma_file_id, figma_node_id);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_job_id UUID NOT NULL UNIQUE REFERENCES validation_jobs (id),
  user_id UUID NOT NULL REFERENCES users (id),
  executive_summary TEXT NOT NULL,
  validation_summary JSONB NOT NULL DEFAULT '{}',
  strengths JSONB NOT NULL DEFAULT '[]',
  improvement_areas JSONB NOT NULL DEFAULT '[]',
  recommendations JSONB NOT NULL DEFAULT '[]',
  component_analysis JSONB NOT NULL DEFAULT '[]',
  report_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_user_id_created_at
  ON reports (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_validation_job_id ON reports (validation_job_id);
