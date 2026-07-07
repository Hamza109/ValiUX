-- Migration 004: figma_connections (US-005 Figma credential lifecycle)
CREATE TABLE IF NOT EXISTS figma_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users (id),
  token_vault_ref TEXT NOT NULL,
  connection_status VARCHAR(32) NOT NULL,
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_figma_connections_user_id ON figma_connections (user_id);
