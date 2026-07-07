import { execSync } from 'child_process';
import { resolve } from 'path';

const repoRoot = resolve(__dirname, '../../../..');

export default async function globalSetup() {
  execSync('npm run db:up', { cwd: repoRoot, stdio: 'inherit' });
  execSync('npm run db:migrate:dev -w @ux-validator/api', { cwd: repoRoot, stdio: 'inherit' });
}
