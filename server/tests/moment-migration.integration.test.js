'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');

const root = path.resolve(__dirname, '../..');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261226050000_complete_moment_actions_and_catalog_pricing.sql'), 'utf8');
const fixture = fs.readFileSync(path.join(__dirname, 'moment-schema-fixture.sql'), 'utf8');

test('Moment migration executes and gifts use the authenticated sender and live catalogue price', {
  skip: !process.env.MOMENT_TEST_DATABASE_URL
}, async () => {
  const client = new Client({ connectionString: process.env.MOMENT_TEST_DATABASE_URL });
  await client.connect();
  try {
    await client.query(fixture);
    await client.query(migration);

    await client.query("UPDATE public.talkzy_gift_catalog SET moment_price=90000 WHERE gift_name='Heart'");
    const sent = await client.query(
      'SELECT public.talkzy_moment_send_gift($1,$2,$3,$4) AS result',
      ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Heart',2,'11111111-1111-4111-8111-111111111111']
    );
    assert.equal(sent.rows[0].result.total_coins, 180000);
    assert.equal(sent.rows[0].result.balance, 820000);

    const wallet = await client.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1',
      ['11111111-1111-4111-8111-111111111111']);
    assert.equal(Number(wallet.rows[0].balance), 820000);

    const gift = await client.query('SELECT unit_price,total_coins FROM public.talkzy_moment_gifts');
    assert.equal(Number(gift.rows[0].unit_price), 90000);
    assert.equal(Number(gift.rows[0].total_coins), 180000);

    const count = await client.query('SELECT gift_count FROM public.talkzy_moments WHERE id=$1',
      ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa']);
    assert.equal(count.rows[0].gift_count, 2);

    await assert.rejects(
      () => client.query('SELECT public.talkzy_moment_send_gift($1,$2,$3,$4)',
        ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Rose',1,'22222222-2222-4222-8222-222222222222']),
      /CANNOT_GIFT_OWN_MOMENT/
    );
    await assert.rejects(
      () => client.query('SELECT public.talkzy_moment_send_gift($1,$2,$3,$4)',
        ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Disabled',1,'11111111-1111-4111-8111-111111111111']),
      /INVALID_GIFT/
    );

    await client.query(
      'INSERT INTO public.talkzy_moment_reposts(moment_id,user_id) VALUES($1,$2)',
      ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111']
    );
    const repostCount = await client.query('SELECT repost_count FROM public.talkzy_moments WHERE id=$1',
      ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa']);
    assert.equal(repostCount.rows[0].repost_count, 1);

    await client.query(
      'INSERT INTO public.talkzy_moment_reports(moment_id,reporter_id,reason) VALUES($1,$2,$3)',
      ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Spam']
    );
    const reports = await client.query('SELECT status FROM public.talkzy_moment_reports');
    assert.equal(reports.rows[0].status, 'pending');
  } finally {
    await client.end();
  }
});
