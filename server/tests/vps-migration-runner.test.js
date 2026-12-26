'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const { runVpsMigrations, checksum } = require('../vps-migration-runner');

function fakeClient() {
  const records = new Map();
  const calls = [];
  return {
    records,
    calls,
    async query(sql, params = []) {
      calls.push(sql.trim().split(/\\s+/).slice(0, 3).join(' '));
      if (sql.includes('SELECT checksum FROM public.talkzy_vps_schema_migrations')) {
        const row = records.get(params[0]);
        return { rows: row ? [{ checksum: row.checksum }] : [] };
      }
      if (sql.includes('INSERT INTO public.talkzy_vps_schema_migrations')) {
        records.set(params[0], { checksum: params[2], name: params[1] });
      }
      return { rows: [] };
    }
  };
}

test('VPS migration runner applies ordered files once and records checksums', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'talkzy-vps-migrations-'));
  try {
    const first = '20261226030000_create_namespaces.sql';
    const second = '20261226030001_add_marker.sql';
    const sql1 = 'CREATE SCHEMA IF NOT EXISTS identity;';
    const sql2 = 'CREATE TABLE platform.migration_marker(id integer);';
    await fs.writeFile(path.join(dir, second), sql2);
    await fs.writeFile(path.join(dir, first), sql1);
    const client = fakeClient();

    const applied = await runVpsMigrations({ client, migrationsDir: dir });
    assert.deepEqual(applied, [first, second]);
    assert.equal(client.records.get('20261226030000').checksum, checksum(sql1));
    assert.deepEqual(await runVpsMigrations({ client, migrationsDir: dir }), []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('VPS migration runner rejects checksum drift for an applied migration', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'talkzy-vps-migrations-'));
  try {
    const name = '20261226030000_create_namespaces.sql';
    await fs.writeFile(path.join(dir, name), 'CREATE SCHEMA identity;');
    const client = fakeClient();
    await runVpsMigrations({ client, migrationsDir: dir });
    await fs.writeFile(path.join(dir, name), 'DROP SCHEMA identity CASCADE;');
    await assert.rejects(
      () => runVpsMigrations({ client, migrationsDir: dir }),
      /Applied VPS migration was modified/
    );
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
