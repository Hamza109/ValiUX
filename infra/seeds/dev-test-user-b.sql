-- Dev-only seed: designer-b@test.com / password123
-- bcrypt hash generated with bcryptjs rounds=10 (same password as User A)
INSERT INTO users (email, display_name, password_hash, status)
VALUES (
  'designer-b@test.com',
  'Test Designer B',
  '$2b$10$IDSdjK06I4c8sjiJCZFSs.IchGifPtGJhPcUPPWKah0dT7jYHHBjS',
  'active'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN roles r
WHERE u.email = 'designer-b@test.com' AND r.name = 'user'
ON CONFLICT DO NOTHING;
