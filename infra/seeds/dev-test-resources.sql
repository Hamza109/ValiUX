-- Dev-only seed: fixture validation jobs and reports for User A and User B
-- Known UUIDs for integration/E2E test assertions (see role-based-access.spec.ts)

-- User A (designer@test.com) validation job
INSERT INTO validation_jobs (
  id, user_id, figma_file_id, figma_node_id, figma_url, status, created_at
)
SELECT
  'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa1',
  u.id,
  'figma-file-a',
  'node-a',
  'https://www.figma.com/file/figma-file-a',
  'completed',
  now()
FROM users u
WHERE u.email = 'designer@test.com'
ON CONFLICT (id) DO NOTHING;

-- User A report
INSERT INTO reports (
  id, validation_job_id, user_id, executive_summary, validation_summary
)
SELECT
  'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa2',
  'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa1',
  u.id,
  'Test report for User A',
  '{}'::jsonb
FROM users u
WHERE u.email = 'designer@test.com'
ON CONFLICT (id) DO NOTHING;

-- User B (designer-b@test.com) validation job
INSERT INTO validation_jobs (
  id, user_id, figma_file_id, figma_node_id, figma_url, status, created_at
)
SELECT
  'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb1',
  u.id,
  'figma-file-b',
  'node-b',
  'https://www.figma.com/file/figma-file-b',
  'completed',
  now()
FROM users u
WHERE u.email = 'designer-b@test.com'
ON CONFLICT (id) DO NOTHING;

-- User B report
INSERT INTO reports (
  id, validation_job_id, user_id, executive_summary, validation_summary
)
SELECT
  'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb2',
  'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb1',
  u.id,
  'Test report for User B',
  '{}'::jsonb
FROM users u
WHERE u.email = 'designer-b@test.com'
ON CONFLICT (id) DO NOTHING;
