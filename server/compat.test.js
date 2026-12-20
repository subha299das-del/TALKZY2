'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createNeonDataClient, Query } = require('./neon-data-client');

test('Neon data client exposes database, Appwrite auth and storage adapters', () => {
  const client = createNeonDataClient();
  assert.equal(typeof client.from, 'function');
  assert.equal(typeof client.rpc, 'function');
  assert.equal(typeof client.auth.getUser, 'function');
  assert.equal(typeof client.storage.from, 'function');
  assert.equal(typeof client.storage.from('talkzy-room-chat').createSignedUrl, 'function');
  assert.equal(typeof client.storage.from('talkzy-room-chat').remove, 'function');
});

test('query builder composes supported filters and pagination', () => {
  const query = new Query('talkzy_profiles')
    .select('id,display_name')
    .eq('active', true)
    .gte('created_at', '2026-01-01T00:00:00.000Z')
    .order('created_at', { ascending: false })
    .range(10, 19);
  assert.equal(query.action, 'select');
  assert.equal(query.projection, 'id,display_name');
  assert.deepEqual(query.filters, [
    { column: 'active', operator: '=', value: true },
    { column: 'created_at', operator: '>=', value: '2026-01-01T00:00:00.000Z' }
  ]);
  assert.deepEqual(query.orders, [{ column: 'created_at', ascending: false, nullsFirst: undefined }]);
  assert.equal(query.offsetValue, 10);
  assert.equal(query.limitValue, 10);
});

test('query builder supports inserts, upserts and returning projections', () => {
  const insert = new Query('talkzy_wallets').insert({ user_id: 'user-1', balance: 10 }).select('user_id,balance');
  assert.equal(insert.action, 'insert');
  assert.equal(insert.returning, true);
  assert.equal(insert.projection, 'user_id,balance');

  const upsert = new Query('talkzy_wallets').upsert({ user_id: 'user-1', balance: 20 }, { onConflict: 'user_id' });
  assert.equal(upsert.action, 'upsert');
  assert.equal(upsert.conflict, 'user_id');
});

test('query builder rejects unsafe SQL identifiers', () => {
  assert.throws(() => new Query('talkzy_profiles; DROP TABLE auth.users'), /Invalid SQL identifier/);
});
