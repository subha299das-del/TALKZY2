'use strict';

const { Client } = require('pg');
const { runVpsMigrations } = require('./vps-migration-runner');

async function main() {
  const connectionString = String(process.env.DATABASE_URL || '').trim();
  if (!connectionString) throw new Error('DATABASE_URL is required to run VPS migrations.');

  const client = new Client({
    connectionString,
    ssl: process.env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: false }
  });

  await client.connect();
  try {
    const applied = await runVpsMigrations({ client });
    process.stdout.write(JSON.stringify({ ok: true, applied }, null, 2) + '\\n');
  } finally {
    await client.end();
  }
}

main().catch(error => {
  process.stderr.write((error.stack || error.message || String(error)) + '\\n');
  process.exitCode = 1;
});
