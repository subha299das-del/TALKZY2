'use strict';

const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');

const LOCK_KEY = 'talkzy:vps:schema-migrations:v1';
const FILE_PATTERN = /^(\\d{14})_([a-z0-9_]+)\\.sql$/;

function checksum(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

async function runVpsMigrations({ client, migrationsDir = path.join(__dirname, 'vps-migrations') }) {
  if (!client || typeof client.query !== 'function') throw new TypeError('A PostgreSQL client is required.');

  await client.query('SELECT pg_advisory_lock(hashtext($1))', [LOCK_KEY]);
  const applied = [];

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.talkzy_vps_schema_migrations (
        version TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const entries = (await fs.readdir(migrationsDir))
      .filter(name => FILE_PATTERN.test(name))
      .sort();

    const seenVersions = new Set();
    for (const name of entries) {
      const match = name.match(FILE_PATTERN);
      const version = match[1];
      if (seenVersions.has(version)) throw new Error('Duplicate VPS migration version: ' + version);
      seenVersions.add(version);

      const fullPath = path.join(migrationsDir, name);
      const content = await fs.readFile(fullPath, 'utf8');
      if (!content.trim()) throw new Error('VPS migration is empty: ' + name);
      const digest = checksum(content);
      const prior = await client.query(
        'SELECT checksum FROM public.talkzy_vps_schema_migrations WHERE version = $1',
        [version]
      );

      if (prior.rows.length) {
        if (prior.rows[0].checksum !== digest) {
          throw new Error('Applied VPS migration was modified: ' + name);
        }
        continue;
      }

      await client.query('BEGIN');
      try {
        await client.query(content);
        await client.query(
          'INSERT INTO public.talkzy_vps_schema_migrations(version, name, checksum) VALUES ($1, $2, $3)',
          [version, name, digest]
        );
        await client.query('COMMIT');
        applied.push(name);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error('VPS migration failed (' + name + '): ' + error.message, { cause: error });
      }
    }
    return applied;
  } finally {
    await client.query('SELECT pg_advisory_unlock(hashtext($1))', [LOCK_KEY]);
  }
}

module.exports = { runVpsMigrations, checksum, FILE_PATTERN };
