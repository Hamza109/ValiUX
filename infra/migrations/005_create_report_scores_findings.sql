-- Migration 005: report_scores and findings (US-033, US-034)
CREATE TABLE IF NOT EXISTS report_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports (id) ON DELETE CASCADE,
  score_type VARCHAR(32) NOT NULL,
  score_value SMALLINT NOT NULL CHECK (score_value >= 0 AND score_value <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (report_id, score_type)
);

CREATE INDEX IF NOT EXISTS idx_report_scores_report_id ON report_scores (report_id);

CREATE TABLE IF NOT EXISTS findings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports (id) ON DELETE CASCADE,
  source VARCHAR(32) NOT NULL,
  category VARCHAR(64) NOT NULL,
  severity VARCHAR(32) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  reason TEXT NOT NULL,
  recommendation TEXT NOT NULL,
  impact TEXT NOT NULL,
  affected_component_ref VARCHAR(255),
  rule_id VARCHAR(128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_findings_report_id ON findings (report_id);
CREATE INDEX IF NOT EXISTS idx_findings_report_severity ON findings (report_id, severity);
CREATE INDEX IF NOT EXISTS idx_findings_report_category ON findings (report_id, category);
