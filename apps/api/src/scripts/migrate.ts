import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { config } from 'dotenv';
import { Client } from 'pg';

config({ path: join(__dirname, '../../../../.env') });

async function migrate() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  const migrationsDir = join(__dirname, '../../../../infra/migrations');
  const seedsDir = join(__dirname, '../../../../infra/seeds');

  const migrationFiles = readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of migrationFiles) {
    const migrationSql = readFileSync(join(migrationsDir, file), 'utf8');
    await client.query(migrationSql);
    console.log(`Migration ${file} applied`);
  }

  if (process.env.NODE_ENV !== 'production') {
    const seedFiles = readdirSync(seedsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const file of seedFiles) {
      const seedSql = readFileSync(join(seedsDir, file), 'utf8');
      await client.query(seedSql);
      console.log(`Seed ${file} applied`);
    }
  }

  await client.end();
}

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});
