'use strict';

const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');

// Keep the backend import isolated from every production secret and database.
process.env.NODE_ENV = 'test';
process.env.OWNER_EMAIL = 'test-owner@example.invalid';
process.env.OWNER_PASSWORD = 'test-only-password-not-used-in-production';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes-long';
process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/talkzy_test';
process.env.APPWRITE_ENDPOINT = 'https://example.invalid/v1';
process.env.APPWRITE_PROJECT_ID = 'talkzy-backup';

const app = require('../server');
let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

async function request(path, options = {}) {
  return fetch(`${baseUrl}${path}`, options);
}

test('health endpoint responds without database or identity-provider access', async () => {
  const response = await request('/api/health');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: 'TALKZY owner backend' });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-powered-by'), null);
});

test('private room and chat APIs reject requests without a user session', async () => {
  const paths = [
    '/api/auth/me',
    '/api/unique-id/catalog',
    '/api/owner/unique-id/applications',
    '/api/wallet/task-progress',
    '/api/wallet/balances',
    '/api/wallet/history?type=coins',
    '/api/wallet/recharge-history',
    '/api/rooms/mine',
    '/api/rooms/test-room/messages',
    '/api/rooms/test-room/access-settings',
    '/api/rooms/test-room/presence',
    '/api/rooms/test-room/music',
    '/api/rooms/test-room/youtube',
    '/api/rooms/test-room/mic-seats',
    '/api/families',
    '/api/families/150775/members',
    '/api/families/150775/rich-rank',
    '/api/families/150775/star-rank?category=honor',
    '/api/families/150775/star-rank?category=charm',
    '/api/families/150775/progress',
    '/api/families/150775/exit-list',
    '/api/families/150775/join-requests',
    '/api/events/00000000-0000-4000-8000-000000000001/progress',
    '/api/games/royal-fruit/state',
    '/api/games/royal-fruit/history',
    '/api/games/royal-fruit/top-winners',
    '/api/games/divine-jackpot/state',
    '/api/games/divine-jackpot/history',
    '/api/games/divine-jackpot/top-winners',
    '/api/games/royal-77/state',
    '/api/games/billionaire9/state',
    '/api/games/lucky-777/state',
    '/api/games/lucky-777/history',
    '/api/games/billionaire9/history',
    '/api/games/billionaire9/top-winners',
    '/api/games/royal-77/history',
    '/api/games/jungle-kingdom/state',
    '/api/games/jungle-kingdom/history',
    '/api/games/jungle-kingdom/top-winners',
    '/api/games/jungle-kingdom/wallet-summary',
    '/api/games/lucky-elephant/state',
    '/api/games/lucky-elephant/history',
    '/api/games/lucky-elephant/top-winners',
    '/api/games/lucky-elephant/wallet-summary',
    '/api/admin/security/events',
    '/api/admin/security/blocks',
  ];

  for (const path of paths) {
    const response = await request(path);
    assert.equal(response.status, 401, `${path} must require authentication`);
    assert.match((await response.json()).error, /sign[- ]in/i);
  }
});

test('room mutations reject unauthenticated requests before processing data', async () => {
  const requests = [
    ['/api/rooms/test-room/messages', 'POST', { message: 'test message' }],
    ['/api/rooms/test-room/music/me', 'PUT', { queue: [] }],
    ['/api/rooms/test-room/youtube', 'PUT', { video_id: null, queue: [] }],
    ['/api/games/royal-fruit/bet', 'POST', { fruit: 'apple', amount: 100, requestKey: 'royal-fruit-test-12345' }],
    ['/api/games/divine-jackpot/spin', 'POST', { amount: 100, requestKey: 'divine-jackpot-test-12345' }],
    ['/api/games/royal-77/spin', 'POST', { amount: 100, requestKey: 'royal-77-test-request-12345' }],
    ['/api/games/billionaire9/spin', 'POST', { lineBet: 20, requestKey: 'billionaire9-test-request-12345' }],
    ['/api/games/lucky-777/spin', 'POST', { amount: 1000, requestKey: 'lucky777-test-request-12345' }],
    ['/api/games/jungle-kingdom/bet', 'POST', { animal: 'Lion', amount: 100, requestKey: 'jungle-kingdom-test-12345' }],
    ['/api/games/jungle-kingdom/special-result', 'PUT', { result: 'salad' }],
    ['/api/games/lucky-elephant/bet', 'POST', { food: 'Chicken', amount: 100, requestKey: 'lucky-elephant-test-12345' }],
    ['/api/games/lucky-elephant/special-result', 'PUT', { result: 'fruit_basket' }],
  ];

  for (const [path, method, body] of requests) {
    const response = await request(path, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body)
    });
    assert.equal(response.status, 401, `${method} ${path} must authenticate before mutation`);
  }
});

test('owner dashboard login rejects incorrect credentials', async () => {
  const response = await request('/api/admin/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'wrong@example.invalid', password: 'wrong-password' })
  });
  assert.equal(response.status, 401);
  assert.match((await response.json()).error, /invalid owner/i);
});

test('malformed JSON is rejected with a client error', async () => {
  const response = await request('/api/rooms', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"roomName":'
  });
  assert.equal(response.status, 400);
});



test('security enforcement and founder restriction APIs reject unauthenticated access', async () => {
  const requests = [
    ['/api/unique-id/applications', 'POST', { special_id:'7777777', type:'Digit', level:1 }],
    ['/api/owner/unique-id/catalog', 'PUT', { items:[] }],
    ['/api/owner/unique-id/applications/test-id', 'PATCH', { status:'approved' }],
    ['/api/admin/security/blocks', 'POST', {
      principalType: 'user',
      identifier: '00000000-0000-4000-8000-000000000001',
      reason: 'test restriction',
      durationMinutes: 15
    }],
    ['/api/admin/security/blocks/test-block-id', 'DELETE', null]
  ];
  for (const [path, method, body] of requests) {
    const response = await request(path, {
      method,
      headers: { 'content-type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    assert.equal(response.status, 401, `${method} ${path} must require owner authentication`);
  }
});

test('device identifier headers do not bypass user authentication', async () => {
  const response = await request('/api/rooms/mine', {
    headers: { 'X-TALKZY-DEVICE-ID': 'tz-test-device-id-1234567890' }
  });
  assert.equal(response.status, 401);
});
