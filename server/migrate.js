'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { databaseSslConfig } = require('./database-ssl');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: databaseSslConfig(),
  max: 1,
  connectionTimeoutMillis: 10000
});
const migrationDirectory = path.join(__dirname, 'migrations');
const migrationPattern = /^\d{14}_[a-z0-9_]+\.sql$/;

function loadMigrations() {
  return fs.readdirSync(migrationDirectory)
    .filter(name => migrationPattern.test(name))
    .sort()
    .map(name => {
      const sql = fs.readFileSync(path.join(migrationDirectory, name), 'utf8');
      return {
        name,
        sql,
        checksum: crypto.createHash('sha256').update(sql).digest('hex')
      };
    });
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  const mode = process.argv.includes('--baseline-existing') ? 'baseline'
    : process.argv.includes('--status') ? 'status' : 'apply';
  if (mode === 'baseline' && process.env.TALKZY_CONFIRM_EXISTING_SCHEMA !== '1') {
    throw new Error('Baseline refused. Set TALKZY_CONFIRM_EXISTING_SCHEMA=1 only after verifying every server/migrations SQL change is already present in this database.');
  }

  const migrations = loadMigrations();
  const client = await pool.connect();
  let locked = false;
  try {
    await client.query('SELECT pg_advisory_lock(hashtext($1))', ['talkzy-schema-migrations']);
    locked = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.talkzy_schema_migrations (
        migration_name TEXT PRIMARY KEY,
        checksum_sha256 TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    const result = await client.query(
      'SELECT migration_name, checksum_sha256 FROM public.talkzy_schema_migrations ORDER BY migration_name'
    );
    const applied = new Map(result.rows.map(row => [row.migration_name, row.checksum_sha256]));

    if (mode === 'baseline') {
      if (applied.size > 0) throw new Error('Baseline is only allowed when the migration ledger is empty.');
      for (const migration of migrations) {
        await client.query(
          'INSERT INTO public.talkzy_schema_migrations(migration_name,checksum_sha256) VALUES($1,$2)',
          [migration.name, migration.checksum]
        );
      }
      process.stdout.write('Baseline recorded for ' + migrations.length + ' existing server migrations. No SQL migration was executed.\n');
      return;
    }

    let pending = 0;
    for (const migration of migrations) {
      const previousChecksum = applied.get(migration.name);
      if (previousChecksum) {
        if (previousChecksum !== migration.checksum) {
          throw new Error('Applied migration was modified: ' + migration.name + '. Add a new migration instead of editing an applied file.');
        }
        process.stdout.write('APPLIED ' + migration.name + '\n');
        continue;
      }
      pending += 1;
      if (mode === 'status') {
        process.stdout.write('PENDING ' + migration.name + '\n');
        continue;
      }
      process.stdout.write('APPLYING ' + migration.name + '\n');
      try {
        const executableSql = migration.sql
          .replace(/^\\s*BEGIN\\s*;\\s*/i, '')
          .replace(/\\s*COMMIT\\s*;\\s*$/i, '');
        await client.query('BEGIN');
        await client.query(executableSql);
        await client.query(
          'INSERT INTO public.talkzy_schema_migrations(migration_name,checksum_sha256) VALUES($1,$2)',
          [migration.name, migration.checksum]
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw new Error('Migration failed (' + migration.name + '): ' + error.message);
      }
    }
    process.stdout.write(mode === 'status'
      ? 'Pending migrations: ' + pending + '\n'
      : 'Applied pending migrations: ' + pending + '\n');
  } finally {
    if (locked) await client.query('SELECT pg_advisory_unlock(hashtext($1))', ['talkzy-schema-migrations']).catch(() => {});
    client.release();
    await pool.end();
  }
}

main().catch(error => {
  process.stderr.write((error.stack || error.message || String(error)) + '\n');
  process.exitCode = 1;
  pool.end().catch(() => {});
});
