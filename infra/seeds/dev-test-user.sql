-- Dev-only seed: designer@test.com / password123
-- bcrypt hash generated with bcryptjs rounds=10
INSERT INTO users (email, display_name, password_hash, status)
VALUES (
  'designer@test.com',
  'Test Designer',
  '$2b$10$IDSdjK06I4c8sjiJCZFSs.IchGifPtGJhPcUPPWKah0dT7jYHHBjS',
  'active'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN roles r
WHERE u.email = 'designer@test.com' AND r.name = 'user'
ON CONFLICT DO NOTHING;
