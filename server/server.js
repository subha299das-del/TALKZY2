const express = require('express');
const crypto = require('crypto');
const path = require('path');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { promisify } = require('util');
const { createNeonDataClient, pool, Query } = require('./neon-data-client');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const OWNER_EMAIL = String(process.env.OWNER_EMAIL || '').trim().toLowerCase();
const OWNER_PASSWORD = String(process.env.OWNER_PASSWORD || '');
const JWT_SECRET = String(process.env.JWT_SECRET || '');
const DATABASE_URL = String(process.env.DATABASE_URL || '').trim();
const production = process.env.NODE_ENV === 'production';
const scryptAsync = promisify(crypto.scrypt);

if (process.env.RENDER === 'true' || process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

if (
  !OWNER_EMAIL ||
  OWNER_PASSWORD.length < 16 ||
  Buffer.byteLength(JWT_SECRET, 'utf8') < 32
) {
  throw new Error(
    'Set OWNER_EMAIL, OWNER_PASSWORD (16+ characters), and JWT_SECRET (32+ bytes).'
  );
}

if (!DATABASE_URL) {
  throw new Error('Set DATABASE_URL to the Neon PostgreSQL connection string in Render.');
}

const db = createNeonDataClient();


// Royal Fruit Crown's global clock and round transitions are database-driven.
// The API reconciles the fixed PostgreSQL epoch on state reads and bet requests;
// no in-process timer or always-awake Render instance is required.

const initial = {
  appName: 'TALKZY',
  tagline: 'Talk • Connect • Earn',
  primary: '#8B5CF6',
  background: '#0B0812',
  card: '#171225',
  bannerTitle: 'Your voice. Your community.',
  bannerText: 'Join conversations and meet new people.',
  announcement: 'Welcome to TALKZY!',
  logoUrl: ''
};

const fieldLimits = {
  appName: 32,
  tagline: 80,
  bannerTitle: 80,
  bannerText: 240,
  announcement: 240,
  logoUrl: 500
};

const colourFields = ['primary', 'background', 'card'];

async function readConfig() {
  const { data, error } = await db
    .from('talkzy_config')
    .select('settings')
    .eq('id', 1)
    .single();

  if (error) throw error;
  return { ...initial, ...(data.settings || {}) };
}

async function writeConfig(config) {
  const { error } = await db
    .from('talkzy_config')
    .upsert({ id: 1, settings: config }, { onConflict: 'id' });

  if (error) throw error;
}

function constantTimeEqual(left, right) {
  const a = crypto.createHash('sha256').update(String(left)).digest();
  const b = crypto.createHash('sha256').update(String(right)).digest();
  return crypto.timingSafeEqual(a, b);
}

async function makePasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, 64);
  return `${salt}:${derived.toString('hex')}`;
}

async function checkPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.includes(':')) return false;

  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !/^[a-f0-9]{128}$/i.test(expectedHex || '')) return false;

  const actual = await scryptAsync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');

  return expected.length === actual.length &&
    crypto.timingSafeEqual(actual, expected);
}

// Security identifiers are HMACed before storage. Raw device IDs and IP addresses
// are never written to the security tables.
const securityDeviceSeenAt = new Map();
function securityHash(value) {
  return crypto.createHmac('sha256', JWT_SECRET).update(String(value)).digest('hex');
}
function getSecurityDeviceId(req) {
  const value = String(req.get('x-talkzy-device-id') || '').trim();
  return /^[A-Za-z0-9._:-]{20,128}$/.test(value) ? value : '';
}
function getSecurityIpHash(req) {
  return securityHash('ip:' + String(req.ip || req.socket?.remoteAddress || 'unknown'));
}
async function recordSecurityEvent(event) {
  try {
    await pool.query(
      `INSERT INTO public.talkzy_security_events
       (user_id, device_hash, ip_hash, event_type, severity, route, method, http_status, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,
      [event.userId || null, event.deviceHash || null, event.ipHash || null,
       event.type, event.severity || 'low', String(event.route || '').slice(0,180) || null,
       String(event.method || '').slice(0,12) || null,
       Number.isInteger(event.status) ? event.status : null,
       JSON.stringify(event.metadata && typeof event.metadata === 'object' ? event.metadata : {})]
    );
  } catch (error) {
    console.warn('TALKZY security event write failed:', error.message);
  }
}
async function findActiveSecurityBlock(principalHashes) {
  if (!principalHashes.length) return null;
  const result = await pool.query(
    `SELECT id, principal_type, reason, severity, expires_at
       FROM public.talkzy_security_blocks
      WHERE principal_hash = ANY($1::text[])
        AND active = true
        AND (expires_at IS NULL OR expires_at > clock_timestamp())
      ORDER BY created_at DESC
      LIMIT 20`,
    [principalHashes]
  );
  return result.rows[0] || null;
}
async function checkPersistentRateLimit(scope, principalHash, limit, windowSeconds = 60) {
  // The API now verifies Appwrite sessions and connects to Neon directly.
  // Database auth context is unavailable here; perform the same
  // atomic persistent counter update through the trusted server DB connection.
  const result = await pool.query(
    `INSERT INTO public.talkzy_security_rate_limits AS current_limit
       (scope, principal_hash, window_started_at, request_count, updated_at)
     VALUES ($1, $2, clock_timestamp(), 1, clock_timestamp())
     ON CONFLICT (scope, principal_hash) DO UPDATE
       SET window_started_at = CASE
             WHEN current_limit.window_started_at <= clock_timestamp() - make_interval(secs => $3)
             THEN clock_timestamp()
             ELSE current_limit.window_started_at
           END,
           request_count = CASE
             WHEN current_limit.window_started_at <= clock_timestamp() - make_interval(secs => $3)
             THEN 1
             ELSE current_limit.request_count + 1
           END,
           updated_at = clock_timestamp()
     RETURNING request_count`,
    [scope, principalHash, windowSeconds]
  );
  return Number(result.rows[0]?.request_count || 0) <= limit;
}


app.disable('x-powered-by');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  }
}));

app.use((req, res, next) => {
  if (production && !req.secure) {
    return res.status(400).send('HTTPS is required. Open the secure https:// address.');
  }
  next();
});

app.use(express.json({ limit: '20kb', strict: true }));

app.use(express.static(path.join(__dirname, 'public'), {
  etag: true,
  maxAge: production ? '1h' : 0
}));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Wait 15 minutes and try again.' }
});

const roomCreateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many room creation attempts. Please wait and try again.' }
});

const roomEntryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many room entry/password attempts. Wait 15 minutes and try again.' }
});

const roomGiftLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'You are sending gifts too quickly. Please wait a moment.' }
});

const roomMessageLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'You are sending messages too quickly. Please wait a moment.' }
});

const fruitBetLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 45,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many bets. Please wait before betting again.' }
});

const divineSpinLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 45,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many spins. Please wait before spinning again.' }
});

async function ownerAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return res.status(401).json({ error: 'Owner sign-in required.' });
  let payload;
  try {
    payload = jwt.verify(match[1], JWT_SECRET, {
      algorithms: ['HS256'], issuer: 'talkzy-owner-api', audience: 'talkzy-owner-dashboard'
    });
    if (payload.role !== 'owner' || payload.sub !== OWNER_EMAIL) throw new Error('Invalid role');
  } catch {
    return res.status(401).json({ error: 'Your owner session expired. Sign in again.' });
  }
  try {
    const deviceId = getSecurityDeviceId(req);
    const hashes = [securityHash('owner:' + OWNER_EMAIL)];
    if (deviceId) hashes.push(securityHash('device:' + deviceId));
    const block = await findActiveSecurityBlock(hashes);
    if (block) {
      await recordSecurityEvent({
        type: 'blocked_owner_access', severity: 'critical',
        deviceHash: deviceId ? securityHash('device:' + deviceId) : null,
        ipHash: getSecurityIpHash(req), route: req.path, method: req.method, status: 403,
        metadata: { block_id: block.id, principal_type: block.principal_type }
      });
      return res.status(403).json({ error: 'This owner session or device is security-restricted.' });
    }
    req.owner = payload;
    next();
  } catch (error) {
    console.error('Owner security verification failed:', error.message);
    return res.status(503).json({ error: 'Security verification is temporarily unavailable.' });
  }
}

async function userAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return res.status(401).json({ error: 'Please sign in first.' });
  try {
    const { data, error } = await db.auth.getUser(match[1]);
    if (error || !data.user) {
      return res.status(401).json({ error: 'Invalid or expired session.' });
    }
    const deviceId = getSecurityDeviceId(req);
    const deviceHash = deviceId ? securityHash('device:' + deviceId) : null;
    const userHash = securityHash('user:' + data.user.id);
    const hashes = [userHash];
    if (deviceHash) hashes.push(deviceHash);
    const block = await findActiveSecurityBlock(hashes);
    if (block) {
      await recordSecurityEvent({
        type: 'blocked_user_access', severity: block.severity || 'high',
        userId: data.user.id, deviceHash, ipHash: getSecurityIpHash(req),
        route: req.path, method: req.method, status: 403,
        metadata: { block_id: block.id, principal_type: block.principal_type }
      });
      return res.status(403).json({ error: 'This account or device is security-restricted. Contact TALKZY support.' });
    }
    if (deviceHash) {
      const deviceCacheKey = data.user.id + ':' + deviceHash;
      const lastRecordedAt = securityDeviceSeenAt.get(deviceCacheKey) || 0;
      if (Date.now() - lastRecordedAt >= 5 * 60 * 1000) {
        await pool.query(
          `INSERT INTO public.talkzy_security_devices
             (user_id, device_hash, last_seen_at, last_ip_hash)
           VALUES ($1,$2,clock_timestamp(),$3)
           ON CONFLICT (user_id, device_hash) DO UPDATE
             SET last_seen_at = EXCLUDED.last_seen_at,
                 last_ip_hash = EXCLUDED.last_ip_hash`,
          [data.user.id, deviceHash, getSecurityIpHash(req)]
        );
        securityDeviceSeenAt.set(deviceCacheKey, Date.now());
        if (securityDeviceSeenAt.size > 10000) {
          const oldestKey = securityDeviceSeenAt.keys().next().value;
          if (oldestKey) securityDeviceSeenAt.delete(oldestKey);
        }
      }
    }
    if (!['GET','HEAD','OPTIONS'].includes(req.method.toUpperCase())) {
      const userAllowed = await checkPersistentRateLimit('user_write', userHash, 120, 60);
      const deviceAllowed = deviceHash
        ? await checkPersistentRateLimit('device_write', deviceHash, 180, 60)
        : true;
      if (!userAllowed || !deviceAllowed) {
        await recordSecurityEvent({
          type: 'persistent_write_rate_limit', severity: 'medium',
          userId: data.user.id, deviceHash, ipHash: getSecurityIpHash(req),
          route: req.path, method: req.method, status: 429,
          metadata: { user_limit: 120, device_limit: 180, window_seconds: 60 }
        });
        return res.status(429).json({ error: 'TALKZY security protection has temporarily limited requests. Please wait one minute and try again.' });
      }
    }
    req.talkzyUser = data.user;
    req.talkzyDeviceHash = deviceHash;
    next();
  } catch (error) {
    console.error('User security verification failed:', error.message);
    return res.status(503).json({ error: 'Security verification is temporarily unavailable. Please try again.' });
  }
}

app.get('/api/coin-seller/status', userAuth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT active FROM public.talkzy_coin_sellers WHERE user_id=$1',
      [req.talkzyUser.id]
    );
    res.set('Cache-Control', 'no-store').json({ is_coin_seller: !!result.rows[0]?.active });
  } catch (error) {
    console.error('Coin Seller status lookup failed:', error.message);
    res.status(503).json({ error: 'Coin Seller status is temporarily unavailable.' });
  }
});

// Only the Founder/owner session can designate or deactivate Coin Sellers.
app.put('/api/owner/coin-sellers/:userId', ownerAuth, async (req, res) => {
  const userId = String(req.params.userId || '').trim();
  const active = req.body?.active;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId) || typeof active !== 'boolean') {
    return res.status(400).json({ error: 'A valid user ID and active true/false value are required.' });
  }
  try {
    if (active) {
      await pool.query(
        `INSERT INTO public.talkzy_coin_sellers(user_id,active,updated_at)
         VALUES($1,true,now())
         ON CONFLICT(user_id) DO UPDATE SET active=true,updated_at=now()`,
        [userId]
      );
    } else {
      await pool.query(
        'UPDATE public.talkzy_coin_sellers SET active=false,updated_at=now() WHERE user_id=$1',
        [userId]
      );
    }
    res.set('Cache-Control', 'no-store').json({ user_id: userId, active });
  } catch (error) {
    console.error('Coin Seller designation failed:', error.message);
    res.status(503).json({ error: 'Could not update Coin Seller access.' });
  }
});

app.post('/api/coin-seller/transfers', userAuth, async (req, res) => {
  const recipientTalkzyId = String(req.body?.recipient_talkzy_id || '').trim();
  const coins = Number(req.body?.coins);
  const requestId = String(req.body?.request_id || '').trim();
  if (!/^\d{7}$/.test(recipientTalkzyId) || !Number.isSafeInteger(coins) || coins <= 0 || coins > 1000000000000 ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    return res.status(400).json({ error: 'Enter a valid 7-digit TALKZY ID, coin amount and request ID.' });
  }
  const sellerId = req.talkzyUser.id;
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    // Serialize requests sharing the same id before checking prior completion.
    // This closes the race where two simultaneous retries both see no prior row.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [requestId]);
    const seller = await client.query(
      'SELECT active FROM public.talkzy_coin_sellers WHERE user_id=$1 FOR SHARE',
      [sellerId]
    );
    if (!seller.rows[0]?.active) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Your account is not an active Coin Seller.' });
    }
    const sellerProfileResult = await client.query(
      'SELECT talkzy_id,display_name FROM public.talkzy_profiles WHERE id=$1 LIMIT 1',
      [sellerId]
    );
    const sellerProfile = sellerProfileResult.rows[0] || {};
    const recipient = await client.query(
      'SELECT id,talkzy_id,display_name FROM public.talkzy_profiles WHERE talkzy_id=$1 LIMIT 1',
      [recipientTalkzyId]
    );
    if (!recipient.rowCount || recipient.rows[0].id === sellerId) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Receiver not found. Check the TALKZY ID.' });
    }
    const recipientId = recipient.rows[0].id;
    const prior = await client.query(
      'SELECT * FROM public.talkzy_coin_seller_transfers WHERE request_id=$1',
      [requestId]
    );
    if (prior.rowCount) {
      const row = prior.rows[0];
      if (row.seller_user_id !== sellerId || row.recipient_user_id !== recipientId || Number(row.coins) !== coins) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'This request ID was already used for a different transfer.' });
      }
      await client.query('COMMIT');
      return res.json({ success:true, already_processed:true, coins, seller_balance:Number(row.seller_balance_after), recipient_balance:Number(row.recipient_balance_after), receiver:recipient.rows[0] });
    }
    const sellerWallet = await client.query(
      'SELECT balance FROM public.talkzy_wallets WHERE user_id=$1 FOR UPDATE', [sellerId]
    );
    if (!sellerWallet.rowCount || Number(sellerWallet.rows[0].balance || 0) < coins) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Insufficient Gold Coins in your seller wallet.' });
    }
    await client.query(
      'INSERT INTO public.talkzy_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING',
      [recipientId]
    );
    const debit = await client.query(
      'UPDATE public.talkzy_wallets SET balance=balance-$2,updated_at=now() WHERE user_id=$1 AND balance >= $2 RETURNING balance',
      [sellerId, coins]
    );
    if (!debit.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Insufficient Gold Coins. Refresh your balance and try again.' });
    }
    const credit = await client.query(
      'UPDATE public.talkzy_wallets SET balance=balance+$2,updated_at=now() WHERE user_id=$1 RETURNING balance',
      [recipientId, coins]
    );
    await client.query(
      `INSERT INTO public.talkzy_coin_seller_transfers
       (request_id,seller_user_id,recipient_user_id,coins,seller_balance_after,recipient_balance_after)
       VALUES($1,$2,$3,$4,$5,$6)`,
      [requestId,sellerId,recipientId,coins,Number(debit.rows[0].balance),Number(credit.rows[0].balance)]
    );
    await client.query(
      `INSERT INTO public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
       VALUES($1,$2,$3,'coin_seller_transfer_out',$4,$5),
             ($6,$7,$8,'coin_seller_transfer_in',$4,$9)`,
      [sellerId,-coins,Number(debit.rows[0].balance),requestId,'Gold Coins sent to TALKZY ID '+recipientTalkzyId,
       recipientId,coins,Number(credit.rows[0].balance),'Gold Coins received from Coin Seller']
    );
    await client.query(
      `INSERT INTO public.talkzy_recharge_history
       (user_id,coins,amount_paid,currency,payment_provider,provider_order_id,provider_payment_id,status,seller_user_id,seller_talkzy_id)
       VALUES($1,$2,0,'COIN','coin_seller',$3,$3,'completed',$4,$5)`,
      [recipientId,coins,requestId,sellerId,sellerProfile.talkzy_id || null]
    );
    await client.query(
      `INSERT INTO public.talkzy_user_notifications(user_id,notification_type,title,body,data)
       VALUES($1,'coin_seller_received','Gold Coins Received',$2,$3::jsonb)`,
      [recipientId,
       'You received '+coins.toLocaleString('en-IN')+' Gold Coins from Coin Seller '+(sellerProfile.display_name || 'a Coin Seller')+'.',
       JSON.stringify({event:'coin_seller_transfer',transfer_id:requestId,amount:coins,seller_user_id:sellerId,seller_talkzy_id:sellerProfile.talkzy_id || null})]
    );
    await client.query('COMMIT');
    res.set('Cache-Control','no-store').json({
      success:true, coins, seller_balance:Number(debit.rows[0].balance),
      recipient_balance:Number(credit.rows[0].balance),
      receiver:{talkzy_id:recipientTalkzyId,display_name:recipient.rows[0].display_name}
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Coin Seller transfer failed:', error.message);
    res.status(500).json({ error: 'Coin transfer failed. No wallet balance was changed.' });
  } finally {
    client?.release();
  }
});

app.get('/api/unique-id/historical-recharge', userAuth, async (req, res) => {
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    const recharge = await client.query(
      `SELECT COALESCE(SUM(coins), 0)::bigint AS eligible_coins
         FROM public.talkzy_recharge_history
        WHERE user_id = $1 AND lower(status) = 'completed' AND payment_provider = 'coin_seller'`,
      [req.talkzyUser.id]
    );
    const eligibleCoins = Number(recharge.rows[0]?.eligible_coins || 0);
    const historicalUsd = eligibleCoins / 4000000;
    const thresholds = [300,1000,3000,10000,20000,40000,80000,200000];
    let unlockedLevel = 0;
    thresholds.forEach((threshold, index) => { if (historicalUsd >= threshold) unlockedLevel = index + 1; });
    await client.query(
      `INSERT INTO public.talkzy_unique_id_state(user_id,last_level_seen,application_chance)
       VALUES($1,0,false) ON CONFLICT(user_id) DO NOTHING`,
      [req.talkzyUser.id]
    );
    const stateResult = await client.query(
      'SELECT last_level_seen,application_chance FROM public.talkzy_unique_id_state WHERE user_id=$1 FOR UPDATE',
      [req.talkzyUser.id]
    );
    const state = stateResult.rows[0];
    let chance = !!state.application_chance;
    const lastLevelSeen = Number(state.last_level_seen || 0);
    if (unlockedLevel > lastLevelSeen) {
      // Several level-ups while a chance is unused still leave exactly one chance.
      if (!chance) chance = true;
      await client.query(
        'UPDATE public.talkzy_unique_id_state SET last_level_seen=$2,application_chance=$3,updated_at=now() WHERE user_id=$1',
        [req.talkzyUser.id, unlockedLevel, chance]
      );
    }
    await client.query('COMMIT');
    res.set('Cache-Control', 'no-store').json({
      eligible_coins: eligibleCoins,
      historical_recharge_usd: Math.floor(historicalUsd * 100) / 100,
      coins_per_usd: 4000000,
      unlocked_level: unlockedLevel,
      application_chance: chance,
      next_level_usd: unlockedLevel >= 8 ? null : thresholds[unlockedLevel]
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Unique ID historical recharge read failed:', error.message);
    res.status(503).json({ error: 'Verified Coin Seller recharge history is temporarily unavailable.' });
  } finally {
    client?.release();
  }
});

app.post('/api/unique-id/applications', userAuth, async (req, res) => {
  const specialId = String(req.body?.special_id || '').trim();
  const type = String(req.body?.type || 'Digit').trim();
  const requestedLevel = Number(req.body?.level);
  if (!/^[A-Za-z0-9]{1,12}$/.test(specialId) || !['Digit','Letter'].includes(type) ||
      !Number.isInteger(requestedLevel) || requestedLevel < 1 || requestedLevel > 8 ||
      (type === 'Digit' && !/^\\d+$/.test(specialId)) ||
      (type === 'Letter' && requestedLevel < 4)) {
    return res.status(400).json({ error: 'Choose a valid Special ID, type and level.' });
  }
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    const recharge = await client.query(
      `SELECT COALESCE(SUM(coins),0)::bigint AS eligible_coins FROM public.talkzy_recharge_history
        WHERE user_id=$1 AND lower(status)='completed' AND payment_provider='coin_seller'`,
      [req.talkzyUser.id]
    );
    const usd = Number(recharge.rows[0]?.eligible_coins || 0) / 4000000;
    const thresholds = [300,1000,3000,10000,20000,40000,80000,200000];
    let unlockedLevel = 0;
    thresholds.forEach((threshold,index)=>{if(usd>=threshold)unlockedLevel=index+1;});
    if (requestedLevel > unlockedLevel) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Your historical recharge has not unlocked this ID level.' });
    }
    await client.query(
      'INSERT INTO public.talkzy_unique_id_state(user_id,last_level_seen,application_chance) VALUES($1,0,false) ON CONFLICT(user_id) DO NOTHING',
      [req.talkzyUser.id]
    );
    const state = await client.query(
      'SELECT application_chance FROM public.talkzy_unique_id_state WHERE user_id=$1 FOR UPDATE',
      [req.talkzyUser.id]
    );
    if (!state.rows[0]?.application_chance) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'You do not have an unused Special ID application chance. Refresh your recharge status.' });
    }
    const pending = await client.query(
      `INSERT INTO public.talkzy_unique_id_applications(user_id,special_id,id_type,level,status)
       VALUES($1,$2,$3,$4,'pending_review') RETURNING id,created_at`,
      [req.talkzyUser.id,specialId,type,requestedLevel]
    );
    await client.query(
      'UPDATE public.talkzy_unique_id_state SET application_chance=false,updated_at=now() WHERE user_id=$1',
      [req.talkzyUser.id]
    );
    await client.query('COMMIT');
    res.status(201).set('Cache-Control','no-store').json({
      success:true, application_id:pending.rows[0].id, special_id:specialId,
      status:'pending_review', created_at:pending.rows[0].created_at, application_chance:false
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') {
      return res.status(409).json({ error: 'This Special ID is already reserved or in use. Choose another ID.' });
    }
    console.error('Special ID application failed:', error.message);
    res.status(503).json({ error: 'Your Special ID application could not be submitted. No application chance was consumed.' });
  } finally {
    client?.release();
  }
});

app.get('/api/wallet/balances', userAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         COALESCE((SELECT balance FROM public.talkzy_wallets WHERE user_id=$1),0)::bigint AS coin_balance,
         COALESCE((SELECT balance FROM public.talkzy_diamond_wallets WHERE user_id=$1),0)::bigint AS diamond_balance`,
      [req.talkzyUser.id]
    );
    res.set('Cache-Control','no-store').json({
      coin_balance:Number(result.rows[0]?.coin_balance || 0),
      diamond_balance:Number(result.rows[0]?.diamond_balance || 0)
    });
  } catch (error) {
    console.error('Wallet balance read failed:', error.message);
    res.status(503).json({ error:'Wallet balances are temporarily unavailable.' });
  }
});

app.get('/api/wallet/task-progress', userAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         COALESCE(SUM(amount_paid) FILTER (
           WHERE created_at >= date_trunc('week', now())
             AND upper(currency) = 'USD'
         ),0)::numeric AS weekly_paid_usd,
         COALESCE(SUM(amount_paid) FILTER (
           WHERE created_at >= date_trunc('month', now())
             AND upper(currency) = 'USD'
         ),0)::numeric AS monthly_paid_usd
       FROM public.talkzy_recharge_history
       WHERE user_id=$1
         AND lower(status)='completed'
         AND payment_provider IS DISTINCT FROM 'coin_seller'`,
      [req.talkzyUser.id]
    );
    res.set('Cache-Control','no-store').json({
      weekly_paid_usd:Number(result.rows[0]?.weekly_paid_usd || 0),
      monthly_paid_usd:Number(result.rows[0]?.monthly_paid_usd || 0),
      weekly_target_usd:5
    });
  } catch (error) {
    console.error('Wallet task progress read failed:', error.message);
    res.status(503).json({error:'Recharge task progress is temporarily unavailable.'});
  }
});

app.get('/api/wallet/history', userAuth, async (req, res) => {
  const type = String(req.query.type || 'coins');
  if (!['coins','diamonds'].includes(type)) return res.status(400).json({error:'Choose coins or diamonds.'});
  const limit = Math.min(7000, Math.max(1, Number(req.query.limit) || 7000));
  try {
    const table = type === 'coins' ? 'talkzy_coin_ledger' : 'talkzy_diamond_ledger';
    const result = await pool.query(
      `SELECT id,amount,balance_after,event_type,note,created_at
         FROM public.${table}
        WHERE user_id=$1
        ORDER BY created_at DESC,id DESC
        LIMIT $2`,
      [req.talkzyUser.id, limit]
    );
    res.set('Cache-Control','no-store').json({records:result.rows});
  } catch (error) {
    console.error('Wallet history read failed:', error.message);
    res.status(503).json({error:'Wallet history is temporarily unavailable.'});
  }
});

app.get('/api/wallet/recharge-history', userAuth, async (req, res) => {
  const offset = Math.max(0, Math.min(10000000, Number(req.query.offset) || 0));
  const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 100));
  try {
    const result = await pool.query(
      `SELECT id,coins,amount_paid,currency,payment_provider,provider_order_id,
              provider_payment_id,status,created_at
         FROM public.talkzy_recharge_history
        WHERE user_id=$1
        ORDER BY created_at DESC,id DESC
        LIMIT $2 OFFSET $3`,
      [req.talkzyUser.id, limit, offset]
    );
    res.set('Cache-Control','no-store').json({records:result.rows,offset,limit,has_more:result.rows.length===limit});
  } catch (error) {
    console.error('Recharge history read failed:', error.message);
    res.status(503).json({error:'Recharge history is temporarily unavailable.'});
  }
});

app.post('/api/wallet/convert-diamonds', userAuth, async (req, res) => {
  const rawAmount = req.body?.diamonds;
  const amount = Number(rawAmount);
  const requestId = String(req.body?.request_id || '').trim();
  if (!Number.isSafeInteger(amount) || amount < 100 || amount % 10 !== 0 || amount > 1000000000) {
    return res.status(400).json({ error: 'Enter at least 100 diamonds in multiples of 10.' });
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    return res.status(400).json({ error: 'A valid conversion request ID is required.' });
  }
  const userId = req.talkzyUser.id;
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    // Lock first so simultaneous retries for this user serialize before idempotency is checked.
    const diamond = await client.query(
      'SELECT balance FROM public.talkzy_diamond_wallets WHERE user_id = $1 FOR UPDATE',
      [userId]
    );
    // A retry with the same request ID returns the original result, never a second credit.
    const previous = await client.query(
      `SELECT amount, balance_after FROM public.talkzy_coin_ledger
        WHERE user_id = $1 AND event_type = 'diamond_to_coin_conversion' AND reference_id = $2
        LIMIT 1`,
      [userId, requestId]
    );
    if (previous.rowCount) {
      if (Number(previous.rows[0].amount) !== amount) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'This conversion request ID was already used for a different amount.' });
      }
      const current = await client.query(
        'SELECT (SELECT balance FROM public.talkzy_diamond_wallets WHERE user_id=$1) AS diamond_balance, (SELECT balance FROM public.talkzy_wallets WHERE user_id=$1) AS coin_balance',
        [userId]
      );
      await client.query('COMMIT');
      return res.json({
        converted_diamonds: amount,
        received_coins: amount,
        diamond_balance: Number(current.rows[0]?.diamond_balance || 0),
        coin_balance: Number(current.rows[0]?.coin_balance || previous.rows[0].balance_after),
        already_processed: true
      });
    }
    const available = Number(diamond.rows[0]?.balance || 0);
    if (available < amount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Insufficient diamonds.', diamond_balance: available });
    }
    const debit = await client.query(
      'UPDATE public.talkzy_diamond_wallets SET balance = balance - $2, updated_at = now() WHERE user_id = $1 AND balance >= $2 RETURNING balance',
      [userId, amount]
    );
    if (!debit.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Insufficient diamonds. Please refresh your wallet.' });
    }
    const credit = await client.query(
      'INSERT INTO public.talkzy_wallets (user_id, balance) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET balance = public.talkzy_wallets.balance + EXCLUDED.balance, updated_at = now() RETURNING balance',
      [userId, amount]
    );
    // The database trigger on talkzy_diamond_wallets records the diamond debit.
    await client.query(
      `INSERT INTO public.talkzy_coin_ledger (user_id, amount, balance_after, event_type, reference_id, note)
       VALUES ($1, $2, $3, 'diamond_to_coin_conversion', $4, 'Received from 1:1 Diamond conversion')`,
      [userId, amount, Number(credit.rows[0].balance), requestId]
    );
    await client.query('COMMIT');
    return res.json({
      converted_diamonds: amount,
      received_coins: amount,
      diamond_balance: Number(debit.rows[0].balance),
      coin_balance: Number(credit.rows[0].balance),
      already_processed: false
    });
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Diamond-to-coin conversion failed:', error.message);
    return res.status(500).json({ error: 'Conversion failed. No balance was changed.' });
  } finally {
    client?.release();
  }
});

function talkzyExperienceLevel(exp, category) {
  const value = Math.max(0, Number(exp || 0));
  for (let level = 270; level >= 1; level -= 1) {
    const wealthRequired = Math.round(10000 * level * level * (1 + (level - 1) / 270));
    const required = category === 'charm' ? wealthRequired * 3 : wealthRequired;
    if (value >= required) return level;
  }
  return 0;
}

function talkzyActivityLevel(exp) {
  const value = Math.max(0, Number(exp || 0));
  for (let level = 270; level >= 1; level -= 1) {
    const required = Math.round(500000 * level * level * (1 + (level - 1) / 270));
    if (value >= required) return level;
  }
  return 0;
}

function talkzyActivityNextLevelExp(level) {
  const nextLevel = Math.min(270, Math.max(0, Number(level || 0)) + 1);
  return nextLevel === 0 ? 0 : Math.round(500000 * nextLevel * nextLevel * (1 + (nextLevel - 1) / 270));
}

app.get('/api/auth/me', userAuth, (req, res) => {
  res.json({ user: req.talkzyUser });
});

app.get('/api/profile', userAuth, async (req, res) => {
  try {
    const [{ data: profile, error }, { data: privateProfile, error: privateError }, { data: experience, error: experienceError }] = await Promise.all([
      db.from('talkzy_profiles').select('*').eq('id', req.talkzyUser.id).maybeSingle(),
      db.from('talkzy_profile_private').select('date_of_birth').eq('user_id', req.talkzyUser.id).maybeSingle(),
      db.from('talkzy_user_experience').select('wealth_exp,charm_exp,active_exp,wealth_coin_remainder,charm_coin_remainder').eq('user_id', req.talkzyUser.id).maybeSingle()
    ]);
    if (error) throw error;
    if (privateError) throw privateError;
    if (experienceError) throw experienceError;
    const experienceStats = experience || { wealth_exp: 0, charm_exp: 0, active_exp: 0 };
    const activityLevel = talkzyActivityLevel(experienceStats.active_exp);
    return res.json({ profile, privateProfile, experience: {
      ...experienceStats,
      wealth_level: talkzyExperienceLevel(experienceStats.wealth_exp, 'wealth'),
      charm_level: talkzyExperienceLevel(experienceStats.charm_exp, 'charm'),
      activity_level: activityLevel,
      activity_next_level_exp: activityLevel >= 270 ? 0 : talkzyActivityNextLevelExp(activityLevel)
    } });
  } catch (error) {
    console.error('Profile read failed:', error.message);
    return res.status(500).json({ error: 'Could not load profile.' });
  }
});

app.get('/api/public-profile/:talkzyId', userAuth, async (req, res) => {
  try {
    const lookup = String(req.params.talkzyId || '').trim();
    if (!lookup) return res.status(400).json({ error: 'TALKZY ID is required.' });
    const { data: profile, error } = await db.from('talkzy_profiles')
      .select('id, talkzy_id, display_name, avatar_url, background_url, account_level, gender, country, bio, created_at, medal_count')
      .eq('talkzy_id', lookup).maybeSingle();
    if (error) throw error;
    if (!profile) return res.status(404).json({ error: 'Profile not found.' });
    const { data: experience, error: experienceError } = await db.from('talkzy_user_experience')
      .select('wealth_exp,charm_exp,wealth_level,charm_level,wealth_coins_sent,charm_coins_received')
      .eq('user_id', profile.id).maybeSingle();
    if (experienceError) throw experienceError;
    const experienceStats = experience || { wealth_exp: 0, charm_exp: 0 };
    return res.json({ profile, experience: {
      ...experienceStats,
      wealth_level: talkzyExperienceLevel(experienceStats.wealth_exp, 'wealth'),
      charm_level: talkzyExperienceLevel(experienceStats.charm_exp, 'charm')
    } });
  } catch (error) {
    console.error('Public profile read failed:', error.message);
    return res.status(500).json({ error: 'Could not load public profile.' });
  }
});

app.put('/api/profile', userAuth, async (req, res) => {
  const body = req.body || {};
  const display_name = String(body.display_name || '').trim();
  const gender = String(body.gender || '').trim();
  const country = String(body.country || '').trim();
  const language = String(body.language || '').trim();
  const bio = String(body.bio || '').trim();
  const date_of_birth = String(body.date_of_birth || '').trim();

  // Validate a real calendar date, not just a YYYY-MM-DD-shaped string.
  const dobMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date_of_birth);
  const dobDate = dobMatch ? new Date(Date.UTC(+dobMatch[1], +dobMatch[2] - 1, +dobMatch[3])) : null;
  const validDob = !!dobDate && dobDate.getUTCFullYear() === +dobMatch[1] &&
    dobDate.getUTCMonth() === +dobMatch[2] - 1 && dobDate.getUTCDate() === +dobMatch[3] &&
    dobDate.getTime() < Date.now() && +dobMatch[1] >= 1900;
  if (!display_name || !gender || !country || !language || !validDob) {
    return res.status(400).json({ error: 'Enter your name, gender, country, language and a valid date of birth.' });
  }
  if (display_name.length > 80 || gender.length > 30 || country.length > 80 ||
      language.length > 80 || bio.length > 500) {
    return res.status(400).json({ error: 'One or more profile fields are too long.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const userId = req.talkzyUser.id;
    const existing = await client.query(
      'SELECT id,talkzy_id FROM public.talkzy_profiles WHERE id=$1 FOR UPDATE', [userId]
    );
    let profile;
    if (existing.rowCount) {
      const updated = await client.query(
        `UPDATE public.talkzy_profiles
            SET display_name=$2,gender=$3,country=$4,language=$5,bio=$6,
                avatar_url=CASE WHEN $7::text IS NULL THEN avatar_url ELSE $7 END,
                background_url=CASE WHEN $8::text IS NULL THEN background_url ELSE $8 END
          WHERE id=$1 RETURNING *`,
        [userId, display_name, gender, country, language, bio,
         typeof body.avatar_url === 'string' && body.avatar_url.startsWith('https://') ? body.avatar_url : null,
         typeof body.background_url === 'string' && body.background_url.startsWith('https://') ? body.background_url : null]
      );
      profile = updated.rows[0];
    } else {
      // Recover accounts whose Appwrite identity exists but whose TALKZY profile
      // row was never created. Allocate a unique 7-digit ID without changing
      // any existing user's ID.
      let created = false;
      for (let attempt = 0; attempt < 30 && !created; attempt++) {
        const talkzyId = String(1000000 + crypto.randomInt(0, 9000000));
        try {
          const inserted = await client.query(
            `INSERT INTO public.talkzy_profiles
               (id,talkzy_id,display_name,gender,country,language,bio,avatar_url,background_url)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
             ON CONFLICT (id) DO UPDATE SET
               display_name=EXCLUDED.display_name,gender=EXCLUDED.gender,
               country=EXCLUDED.country,language=EXCLUDED.language,bio=EXCLUDED.bio,
               avatar_url=coalesce(EXCLUDED.avatar_url,public.talkzy_profiles.avatar_url),
               background_url=coalesce(EXCLUDED.background_url,public.talkzy_profiles.background_url)
             RETURNING *`,
            [userId, talkzyId, display_name, gender, country, language, bio,
             typeof body.avatar_url === 'string' && body.avatar_url.startsWith('https://') ? body.avatar_url : null,
             typeof body.background_url === 'string' && body.background_url.startsWith('https://') ? body.background_url : null]
          );
          profile = inserted.rows[0];
          created = !!profile;
        } catch (error) {
          if (error.code !== '23505') throw error;
        }
      }
      if (!created) throw new Error('Could not allocate a unique TALKZY ID. Please retry.');
    }

    await client.query(
      `INSERT INTO public.talkzy_profile_private(user_id,date_of_birth)
       VALUES($1,$2::date)
       ON CONFLICT(user_id) DO UPDATE SET date_of_birth=EXCLUDED.date_of_birth`,
      [userId, date_of_birth]
    );
    await client.query('COMMIT');
    return res.json({ profile });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Profile save failed:', error.message);
    return res.status(500).json({ error: 'Could not save your profile right now. Please try again.' });
  } finally {
    client.release();
  }
});

app.post('/api/rpc/talkzy_lucky_bag_send', userAuth, async (req, res) => {
  try {
    const { p_room_id, p_scope, p_total_coins, p_bag_count } = req.body || {};
    if (!p_room_id || !['world', 'home'].includes(String(p_scope || '').toLowerCase()) ||
        !Number.isSafeInteger(Number(p_total_coins)) || Number(p_total_coins) <= 0 ||
        !Number.isInteger(Number(p_bag_count)) || Number(p_bag_count) <= 0) {
      return res.status(400).json({ error: 'Invalid Lucky Bag details.' });
    }
    const { data, error } = await db.rpc('talkzy_lucky_bag_send', {
      p_room_id, p_scope: String(p_scope).toLowerCase(),
      p_total_coins: Number(p_total_coins), p_bag_count: Number(p_bag_count)
    });
    if (error) throw error;
    return res.json(data);
  } catch (error) {
    console.error('Lucky Bag send failed:', error.message);
    return res.status(400).json({ error: error.message || 'Lucky Bag request failed.' });
  }
});


const MOBILE_DATA_POLICIES = {
  talkzy_profiles: { read: 'public' },
  talkzy_world_rocket_launches: { read: 'public' },
  talkzy_greedy_win_announcements: { read: 'public' },
  talkzy_room_game_lobbies: { read: 'public', owner: 'host_user_id', insertOwner: 'host_user_id', updateOwner: 'host_user_id', insertFields: ['lobby_id','room_id','host_user_id','game_name','room_name','room_dp_url','host_name','host_avatar_url','bet','mode','player_count','max_players','expires_at'], writeFields: ['lobby_id','room_id','host_user_id','game_name','room_name','room_dp_url','host_name','host_avatar_url','bet','mode','player_count','max_players','expires_at'] },
  talkzy_room_mic_seats: { read: 'room' },
  talkzy_room_mic_controls: { read: 'room' },
  talkzy_room_treasure_launches: { read: 'room' },
  talkzy_room_gift_transactions: { read: 'room' },
  talkzy_room_messages: { read: 'room' },
  talkzy_room_treasure_progress: { read: 'room' },
  talkzy_gift_banner_events: { read: 'owner', owner: 'user_id' },
  talkzy_rooms: { read: 'public' },
  talkzy_official_announcements: { read: 'published' },
  talkzy_moments: { read: 'public', insertOwner: 'author_id', insertFields: ['author_id','author_name','author_avatar','body','media_urls','topic'] },
  talkzy_moment_comments: { read: 'public', insertOwner: 'user_id', insertFields: ['moment_id','user_id','user_name','body'] },
  talkzy_lucky_bags: { read: 'active-or-owner', owner: 'sender_id' },
  talkzy_lucky_bag_claims: { read: 'owner-or-bag-sender', owner: 'claimer_id' },
  talkzy_room_settings: { read: 'room' },
  talkzy_user_effect_preferences: { read: 'owner', owner: 'user_id', upsertOwner: 'user_id', writeFields: ['user_id','gift_banner_enabled','updated_at'] },
  talkzy_user_notifications: { read: 'owner', owner: 'user_id', updateOwner: 'user_id', writeFields: ['is_read'] },
  talkzy_moment_notifications: { read: 'owner', owner: 'recipient_id' },
  talkzy_friend_requests: { read: 'sender-or-recipient', insertOwner: 'sender_id', insertFields: ['sender_id','recipient_id','status'], updateOwner: 'recipient_id', writeFields: ['status'] },
  talkzy_friendships: { read: 'either-user' },
  talkzy_direct_messages: { read: 'sender-or-recipient', insertOwner: 'sender_id', insertFields: ['sender_id','recipient_id','body'], updateOwner: 'recipient_id', writeFields: ['read_at'] },
  talkzy_moment_likes: { read: 'owner', owner: 'user_id', insertOwner: 'user_id', insertFields: ['moment_id','user_id'] },
  talkzy_moment_follows: { read: 'owner', owner: 'follower_id', insertOwner: 'follower_id', insertFields: ['follower_id','followed_id'] },
  talkzy_moment_topic_members: { read: 'owner', owner: 'user_id', insertOwner: 'user_id', insertFields: ['user_id','topic_name'] }
};

app.post('/api/data/query', userAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const table = String(body.table || '');
    const action = String(body.action || 'select');
    const policy = MOBILE_DATA_POLICIES[table];
    if (!policy || !['select','insert','upsert','update','delete'].includes(action)) {
      return res.status(400).json({ error: 'This data operation is not available.' });
    }
    const userId = req.talkzyUser.id;
    const query = new Query(table);
    if (action === 'select') query.select(body.projection || '*', body.selectOptions || {});
    if (action === 'insert') query.insert(body.values);
    if (action === 'upsert') query.upsert(body.values, body.upsertOptions || {});
    if (action === 'update') query.update(body.values || {});
    if (action === 'delete') query.delete();
    if (action !== 'select') query.select(body.projection || '*');

    const filters = Array.isArray(body.filters) ? body.filters : [];
    if (filters.length > 30) return res.status(400).json({ error: 'Too many query filters.' });
    for (const filter of filters) {
      if (filter.raw) {
        if (typeof filter.raw !== 'string' || filter.raw.length > 500) throw new Error('Invalid query filter.');
        query.or(filter.raw);
      } else {
        const method = ({'=':'eq','<>':'neq','>':'gt','>=':'gte','<':'lt','<=':'lte','IN':'in','IS':'is','ILIKE':'ilike','NOT is':'not','NOT in':'not'})[filter.operator];
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(filter.column || '')) || !method) throw new Error('Unsupported query filter.');
        if (method === 'not') query.not(filter.column, filter.operator === 'NOT in' ? 'in' : 'is', filter.value);
        else query[method](filter.column, filter.value);
      }
    }
    for (const order of (Array.isArray(body.orders) ? body.orders.slice(0,5) : [])) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(order.column || ''))) throw new Error('Invalid sort field.');
      query.order(order.column, { ascending: order.ascending !== false, nullsFirst: order.nullsFirst });
    }
    if (body.limit !== null && body.limit !== undefined) query.limit(Math.min(500, Math.max(0, Number(body.limit) || 0)));
    if (body.offset !== null && body.offset !== undefined) query.offsetValue = Math.max(0, Number(body.offset) || 0);
    if (body.singleMode === 'single') query.single();
    else if (body.singleMode === 'maybe') query.maybeSingle();

    if (action === 'select') {
      if (policy.read === 'owner') query.eq(policy.owner, userId);
      else if (policy.read === 'owner-or-bag-sender') {
        const sentBags = await pool.query('SELECT id FROM public.talkzy_lucky_bags WHERE sender_id=$1 LIMIT 500', [userId]);
        const sentIds = sentBags.rows.map(row => String(row.id));
        if (sentIds.length) query.or('claimer_id.eq.'+userId+',bag_id.in.('+sentIds.join(',')+')');
        else query.eq('claimer_id', userId);
      }
      else if (policy.read === 'sender-or-recipient') query.or('sender_id.eq.'+userId+',recipient_id.eq.'+userId);
      else if (policy.read === 'either-user') query.or('user_low.eq.'+userId+',user_high.eq.'+userId);
      else if (policy.read === 'active-or-owner') query.or('status.eq.active,sender_id.eq.'+userId);
      else if (policy.read === 'published') query.eq('published', true);
      else if (policy.read === 'room') {
        const roomFilter = filters.find(x => x.column === 'room_id' && x.operator === '=');
        const roomId = roomFilter?.value;
        if (!roomId) return res.status(403).json({ error: 'Room access is required.' });
        const room = await getRoom(roomId);
        if (!room || !(await canEnterRoom(room, userId))) return res.status(403).json({ error: 'Enter the room first.' });
      }
    } else {
      const rows = Array.isArray(body.values) ? body.values : [body.values || {}];
      const ownerField = action === 'insert' || action === 'upsert' ? policy.insertOwner || policy.upsertOwner : policy.updateOwner || policy.owner;
      const allowedFields = action === 'delete' ? [] : action === 'insert' ? policy.insertFields : policy.writeFields;
      if (!ownerField || !allowedFields) return res.status(403).json({ error: 'This table is read-only.' });
      if (rows.some(row => !row || typeof row !== 'object' || Object.keys(row).some(key => !allowedFields.includes(key)))) {
        return res.status(403).json({ error: 'One or more fields cannot be changed.' });
      }
      if (action === 'insert' || action === 'upsert') {
        if (rows.some(row => row[ownerField] !== userId)) return res.status(403).json({ error: 'You can only create your own records.' });
      } else {
        query.eq(ownerField, userId);
      }
    }
    const result = await query.run();
    if (result.error) throw result.error;
    return res.json(result);
  } catch (error) {
    console.error('Mobile data API failed:', error.message);
    return res.status(400).json({ error: error.message || 'Data request failed.' });
  }
});


app.post('/api/rpc/talkzy_lucky_bag_claim', userAuth, async (req, res) => {
  try {
    const bagId = String(req.body?.p_bag_id || '').trim();
    if (!bagId || bagId.length > 80) return res.status(400).json({ error: 'Invalid Lucky Bag.' });
    const { data, error } = await db.rpc('talkzy_lucky_bag_claim', { p_bag_id: bagId });
    if (error) throw error;
    return res.json(data);
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Could not claim Lucky Bag.' });
  }
});

app.post('/api/rpc/talkzy_moment_send_gift', userAuth, async (req, res) => {
  try {
    const momentId = String(req.body?.p_moment_id || '').trim();
    const giftName = String(req.body?.p_gift_name || '').trim().slice(0, 80);
    const quantity = Number(req.body?.p_quantity);
    if (!momentId || !giftName || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      return res.status(400).json({ error: 'Invalid Moment gift details.' });
    }
    const { data, error } = await db.rpc('talkzy_moment_send_gift', {
      p_moment_id: momentId, p_gift_name: giftName, p_quantity: quantity
    });
    if (error) throw error;
    return res.json(data);
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Could not send Moment gift.' });
  }
});

let talkzyBroadcastTableReady = null;
async function ensureTalkzyBroadcastTable() {
  if (!talkzyBroadcastTableReady) {
    talkzyBroadcastTableReady = pool.query(`
      CREATE TABLE IF NOT EXISTS public.talkzy_api_broadcast_events (
        id BIGSERIAL PRIMARY KEY,
        channel TEXT NOT NULL,
        event TEXT NOT NULL,
        payload JSONB NOT NULL DEFAULT '{}'::jsonb,
        sender_id UUID NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
      );
      CREATE INDEX IF NOT EXISTS talkzy_api_broadcast_channel_id_idx
        ON public.talkzy_api_broadcast_events(channel, id);
    `).catch(error => { talkzyBroadcastTableReady = null; throw error; });
  }
  return talkzyBroadcastTableReady;
}

async function canAccessRealtimeChannel(channel, userId, payload = null, operation = 'read') {
  if (!String(channel).startsWith('room-games-')) return true;
  const privateMatch = /^room-games-private-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-([0-9]+-[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.exec(String(channel));
  const roomMatch = /^room-games-([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.exec(String(channel));
  const roomId = privateMatch?.[1] || roomMatch?.[1];
  if (!roomId) return false;
  const room = await getRoom(roomId);
  if (!room || !(await canEnterRoom(room, userId))) return false;
  if (privateMatch) {
    const hostId = privateMatch[3];
    const recipientId = privateMatch[4];
    if (operation === 'read') return userId === recipientId || userId === hostId;
    return userId === hostId && payload?.userId === hostId && payload?.recipientId === recipientId;
  }
  return operation === 'read' || payload?.userId === userId;
}

app.post('/api/realtime/broadcast', userAuth, async (req, res) => {
  try {
    const channel = String(req.body?.channel || '').slice(0, 120);
    const event = String(req.body?.event || '').slice(0, 80);
    const payload = req.body?.payload && typeof req.body.payload === 'object' ? req.body.payload : {};
    if (!channel || !event || Buffer.byteLength(JSON.stringify(payload)) > 12000) {
      return res.status(400).json({ error: 'Invalid realtime event.' });
    }
    if (!(await canAccessRealtimeChannel(channel, req.talkzyUser.id, payload, 'write'))) return res.status(403).json({ error: 'Enter the room to use its game channel.' });
    await ensureTalkzyBroadcastTable();
    const result = await pool.query(
      'INSERT INTO public.talkzy_api_broadcast_events(channel,event,payload,sender_id) VALUES($1,$2,$3::jsonb,$4) RETURNING id',
      [channel, event, JSON.stringify(payload), req.talkzyUser.id]
    );
    res.json({ id: result.rows[0].id });
  } catch (error) {
    console.error('TALKZY realtime broadcast failed:', error.message);
    res.status(503).json({ error: 'Realtime event could not be sent.' });
  }
});

app.get('/api/realtime/broadcast', userAuth, async (req, res) => {
  try {
    const channel = String(req.query.channel || '').slice(0, 120);
    const afterParam = String(req.query.after || '0');
    if (!channel) return res.status(400).json({ error: 'Realtime channel is required.' });
    if (!(await canAccessRealtimeChannel(channel, req.talkzyUser.id, null, 'read'))) return res.status(403).json({ error: 'Enter the room to use its game channel.' });
    await ensureTalkzyBroadcastTable();
    if (afterParam === 'latest') {
      const latest = await pool.query('SELECT COALESCE(MAX(id),0) AS cursor FROM public.talkzy_api_broadcast_events WHERE channel=$1', [channel]);
      return res.json({ events: [], cursor: Number(latest.rows[0]?.cursor || 0) });
    }
    const after = Math.max(0, Number(afterParam) || 0);
    const result = await pool.query(
      'SELECT id,event,payload FROM public.talkzy_api_broadcast_events WHERE channel=$1 AND id>$2 ORDER BY id ASC LIMIT 100',
      [channel, after]
    );
    const events = result.rows.map(row => ({ id: Number(row.id), event: row.event, payload: row.payload }));
    res.json({ events, cursor: events.length ? events[events.length - 1].id : after });
  } catch (error) {
    console.error('TALKZY realtime poll failed:', error.message);
    res.status(503).json({ error: 'Realtime updates are temporarily unavailable.' });
  }
});

async function getRoom(roomId) {
  const { data, error } = await db
    .from('talkzy_rooms')
    .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, closed_at, room_talkzy_id, country_name, room_level')
    .eq('id', roomId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function isRoomAdmin(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_admins')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function isRoomMember(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_members')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function isRoomVisitor(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_visitors')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .gt('last_seen_at', new Date(Date.now() - 5 * 60 * 1000).toISOString())
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

async function getRoomTouristPermissions(roomId) {
  const { data, error } = await db.from('talkzy_room_settings')
    .select('tourists_on_mic, tourists_send_text, tourists_send_pic')
    .eq('room_id', roomId).maybeSingle();
  if (error) throw error;
  return data || { tourists_on_mic: true, tourists_send_text: true, tourists_send_pic: false };
}

async function canEnterRoom(room, userId) {
  if (!room || room.status !== 'active') return false;
  return room.owner_id === userId ||
    await isRoomAdmin(room.id, userId) ||
    await isRoomMember(room.id, userId) ||
    await isRoomVisitor(room.id, userId);
}

async function canManageRoom(room, userId) {
  if (!room || room.status !== 'active') return false;
  return room.owner_id === userId || await isRoomAdmin(room.id, userId);
}

async function requireRoom(req, res) {
  const room = await getRoom(req.params.roomId);

  if (!room) {
    res.status(404).json({ error: 'Room not found.' });
    return null;
  }

  return room;
}

async function removeUserRoomMusic(roomId, userId) {
  const { data: previous, error: readError } = await db.from('talkzy_room_music_state')
    .select('queue').eq('room_id', roomId).eq('user_id', userId).maybeSingle();
  if (readError) throw readError;
  const paths = (Array.isArray(previous?.queue) ? previous.queue : [])
    .map(item => item?.object_path)
    .filter(path => typeof path === 'string' && (path.startsWith(`${userId}/${roomId}/`) || /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(path)) && !path.includes('..'));
  const { error: deleteError } = await db.from('talkzy_room_music_state')
    .delete().eq('room_id', roomId).eq('user_id', userId);
  if (deleteError) throw deleteError;
  if (paths.length) {
    const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
    if (storageError) throw storageError;
  }
}

async function clearUserRoomChat(roomId, userId) {
  const { error } = await db.from('talkzy_room_chat_clears')
    .upsert({ room_id: roomId, user_id: userId, cleared_at: new Date().toISOString() }, { onConflict: 'room_id,user_id' });
  if (error) throw error;
}


// Room Level: process a 30-day validity boundary before returning the shared room state.
app.get('/api/rooms/:roomId/level', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its level.' });
    }
    const { data, error } = await db.rpc('talkzy_room_level_process_expiry', { p_room_id: room.id });
    if (error) throw error;
    const state = Array.isArray(data) ? data[0] : data;
    res.set('Cache-Control', 'no-store').json(state || {});
  } catch (error) {
    console.error('Could not process room level:', error.message);
    res.status(500).json({ error: 'Could not load this room level.' });
  }
});

// Shared room gifts and daily IST Treasure rocket progression.
app.get('/api/rooms/:roomId/treasure', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its Treasure progress.' });
    }
    const { data, error } = await db.rpc('talkzy_room_treasure_get_state', { p_room_id: room.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Could not load room Treasure progress:', error.message);
    res.status(500).json({ error: 'Could not load this room’s Treasure progress.' });
  }
});

app.post('/api/rooms/:roomId/gifts', userAuth, roomGiftLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    if (!(await canEnterRoom(room, userId))) {
      return res.status(403).json({ error: 'Enter the room before sending a gift.' });
    }
    const giftName = String(req.body?.gift_name || '');
    const quantity = Number(req.body?.quantity);
    const recipientId = String(req.body?.recipient_id || '');
    const { data: liveGift, error: giftLookupError } = await db.from('talkzy_gift_catalog')
      .select('gift_name,active').eq('gift_name', giftName).maybeSingle();
    if (giftLookupError) throw giftLookupError;
    const allowedGifts = ['Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box'];
    if (!allowedGifts.includes(giftName) || !liveGift?.active || !Number.isInteger(quantity) || quantity < 1 || quantity > 7777 || !recipientId) {
      return res.status(400).json({ error: 'Choose a valid gift, quantity and recipient.' });
    }
    const { data, error } = await db.rpc('talkzy_room_gift_send', {
      p_room_id: room.id,
      p_user_id: userId,
      p_recipient_id: recipientId,
      p_gift_name: giftName,
      p_quantity: quantity
    });
    if (error) {
      if (/INSUFFICIENT_COINS/i.test(error.message || '')) return res.status(409).json({ error: 'Insufficient coins.' });
      if (/ROOM_UNAVAILABLE/i.test(error.message || '')) return res.status(409).json({ error: 'This room is no longer available.' });
      if (/INVALID_GIFT/i.test(error.message || '')) return res.status(400).json({ error: 'Invalid gift selection.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Could not send room gift:', error.message);
    res.status(500).json({ error: 'Could not send this gift. Your wallet was not charged.' });
  }
});

// Lucky Elephant account summary: authenticated user's main wallet and today's game winnings (IST).
app.get('/api/games/lucky-elephant/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'lucky_elephant_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Lucky Elephant wallet summary error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky Elephant account totals.' });
  }
});

// Lucky Elephant uses the same authenticated main wallet as Royal Fruit Crown.
app.get('/api/games/lucky-elephant/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_lucky_elephant_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky Elephant state error:', error.message);
    res.status(503).json({ error: 'Lucky Elephant is temporarily unavailable.' });
  }
});

// Founder-only queue for the next Lucky Elephant special result.
// The normal random-food result remains active unless the Founder queues a special result.
app.put('/api/games/lucky-elephant/special-result', ownerAuth, async (req, res) => {
  const requested = req.body?.result;
  const specialResult = requested === 'fruit_basket' ? 'Fruit Basket'
    : requested === 'chicken_biryani' ? 'Chicken Biryani'
    : requested === 'normal' ? null : undefined;
  if (specialResult === undefined) {
    return res.status(400).json({ error: 'Choose fruit_basket, chicken_biryani, or normal.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_set_next_special', {
      p_result: specialResult
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      success: true,
      queued_result: specialResult,
      cleared: specialResult === null,
      state: data || {}
    });
  } catch (error) {
    console.error('Lucky Elephant Founder special-result error:', error.message);
    res.status(503).json({ error: 'Could not update the next Lucky Elephant result.' });
  }
});

app.get('/api/games/lucky-elephant/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Lucky Elephant daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Lucky Elephant winners.' });
  }
});

app.get('/api/games/lucky-elephant/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Lucky Elephant history error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky Elephant history.' });
  }
});

app.post('/api/games/lucky-elephant/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const food = String(req.body?.food || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'].includes(food)) {
    return res.status(400).json({ error: 'Invalid food selection.' });
  }
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_place_bet', {
      p_user_id: req.talkzyUser.id, p_food: food, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky Elephant bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Jungle Kingdom uses the authenticated TALKZY main wallet and a shared global round engine.
app.get('/api/games/jungle-kingdom/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'jungle_kingdom_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Jungle Kingdom wallet summary error:', error.message);
    res.status(503).json({ error: 'Could not load your Jungle Kingdom account totals.' });
  }
});

app.get('/api/games/jungle-kingdom/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_jungle_kingdom_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_state', {
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Jungle Kingdom state error:', error.message);
    res.status(503).json({ error: 'Jungle Kingdom is temporarily unavailable.' });
  }
});

// Only the Main Owner/Founder may queue Salad or Meat for the next round.
app.put('/api/games/jungle-kingdom/special-result', ownerAuth, async (req, res) => {
  const requested = req.body?.result;
  const specialResult = requested === 'salad' ? 'Salad'
    : requested === 'meat' ? 'Meat'
    : requested === 'normal' ? null : undefined;
  if (specialResult === undefined) {
    return res.status(400).json({ error: 'Choose salad, meat, or normal.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_set_next_special', {
      p_result: specialResult
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      success: true,
      queued_result: specialResult,
      cleared: specialResult === null,
      state: data || {}
    });
  } catch (error) {
    console.error('Jungle Kingdom Founder special-result error:', error.message);
    res.status(503).json({ error: 'Could not update the next Jungle Kingdom result.' });
  }
});

app.get('/api/games/jungle-kingdom/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Jungle Kingdom daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Jungle Kingdom winners.' });
  }
});

app.get('/api/games/jungle-kingdom/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Jungle Kingdom history error:', error.message);
    res.status(503).json({ error: 'Could not load your Jungle Kingdom history.' });
  }
});

app.post('/api/games/jungle-kingdom/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const animal = String(req.body?.animal || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse'].includes(animal)) {
    return res.status(400).json({ error: 'Invalid animal selection.' });
  }
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_place_bet', {
      p_user_id: req.talkzyUser.id, p_animal: animal, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Jungle Kingdom bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Ruby Jackpot wallet summary mirrors the established wallet-summary endpoints used by the other Greedy games.
app.get('/api/games/ruby-jackpot/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'ruby_jackpot_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Ruby Jackpot wallet summary error:', error.message);
    return res.status(503).json({ error: 'Ruby Jackpot wallet summary is temporarily unavailable.' });
  }
});

// Ruby Jackpot uses global server-clock rounds and the authenticated TALKZY main wallet.
app.get('/api/games/ruby-jackpot/state', userAuth, async (req, res) => {
  try {
    // Round advancement is also driven by Neon scheduled job. A transient tick error
    // must not prevent users from reading their wallet and the current round.
    const { data: advancedRound, error: advanceError } =
      await db.rpc('talkzy_ruby_jackpot_advance_round');
    if (advanceError) console.warn('Ruby Jackpot round tick warning:', advanceError.message);

    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_state', {
      p_user_id: req.talkzyUser.id
    });
    if (!error && data) {
      return res.set('Cache-Control', 'no-store').json(data);
    }

    // Wallet display fallback: read the authenticated user's wallet and today's
    // Ruby Jackpot payouts directly, even if the combined game-state RPC fails.
    if (error) console.error('Ruby Jackpot combined state warning:', error.message);
    const userId = req.talkzyUser.id;
    const [{ data: wallet, error: walletError }, { data: ledger, error: ledgerError }] =
      await Promise.all([
        db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
        db.from('talkzy_coin_ledger').select('amount')
          .eq('user_id', userId).eq('event_type', 'ruby_jackpot_win')
          .gte('created_at', (() => {
            const indiaNow = new Date(Date.now() + 330 * 60 * 1000);
            const day = indiaNow.toISOString().slice(0, 10);
            return day + 'T00:00:00+05:30';
          })())
      ]);
    if (walletError) throw walletError;
    if (ledgerError) throw ledgerError;
    const todayWins = (ledger || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return res.set('Cache-Control', 'no-store').json({
      round: advancedRound || null,
      balance: Number(wallet?.balance || 0),
      today_wins: todayWins,
      my_bets: {},
      recent_results: []
    });
  } catch (error) {
    console.error('Ruby Jackpot state error:', error.message);
    res.status(503).json({ error: 'Ruby Jackpot wallet could not be loaded. Please retry.' });
  }
});

app.get('/api/games/ruby-jackpot/round-winners', userAuth, async (req, res) => {
  try {
    const roundId = String(req.query.round_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roundId)) {
      return res.status(400).json({ error: 'A valid round ID is required.' });
    }
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_round_winners', {
      p_round_id: roundId,
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      my_win: Number(data?.my_win || 0),
      winners: Array.isArray(data?.winners) ? data.winners : [],
      winning_symbol: data?.winning_symbol || null
    });
  } catch (error) {
    console.error('Ruby Jackpot round winners error:', error.message);
    res.status(503).json({ error: 'Could not load this round’s winners.' });
  }
});

app.get('/api/games/ruby-jackpot/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_daily_top_winners', { p_limit: 30 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Ruby Jackpot daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Ruby Jackpot winners.' });
  }
});

app.get('/api/games/ruby-jackpot/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 30, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Ruby Jackpot history error:', error.message);
    res.status(503).json({ error: 'Could not load Ruby Jackpot history.' });
  }
});

app.post('/api/games/ruby-jackpot/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const symbol = String(req.body?.symbol || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['🍉','🥭','77'].includes(symbol)) return res.status(400).json({ error: 'Invalid Ruby Jackpot symbol.' });
  if (![1000,5000,10000,50000,100000,250000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_place_bet', {
      p_user_id: req.talkzyUser.id, p_symbol: symbol, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Ruby Jackpot bet error:', error.message);
    res.status(503).json({ error: 'Your Ruby Jackpot bet could not be processed. Refresh and try again.' });
  }
});

// Royal Fruit Crown uses the authenticated TALKZY account and shared wallet.
app.get('/api/games/royal-fruit/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_royal_fruit_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_state_for_user', {
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal Fruit Crown state error:', error.message);
    res.status(503).json({ error: 'Royal Fruit Crown is temporarily unavailable.' });
  }
});

app.get('/api/games/royal-fruit/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_history', {
      p_user_id: req.talkzyUser.id,
      p_limit: limit,
      p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Royal Fruit Crown history error:', error.message);
    res.status(503).json({ error: 'Could not load your Royal Fruit Crown history.' });
  }
});

app.get('/api/games/royal-fruit/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Royal Fruit Crown daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Royal Fruit Crown winners.' });
  }
});

app.post('/api/games/royal-fruit/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const fruit = String(req.body?.fruit || '').trim().toLowerCase();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  const allowedFruits = ['apple','mango','orange','grapes','watermelon','cherries','pineapple','strawberry'];
  if (!allowedFruits.includes(fruit)) return res.status(400).json({ error: 'Invalid fruit selection.' });
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_place_bet', {
      p_user_id: req.talkzyUser.id,
      p_fruit: fruit,
      p_amount: amount,
      p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET_AMOUNT|INVALID_FRUIT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal Fruit Crown bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Divine Jackpot uses the authenticated TALKZY main wallet and coin ledger.
app.get('/api/games/divine-jackpot/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_state_for_user', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Divine Jackpot state error:', error.message);
    res.status(503).json({ error: 'Divine Jackpot is temporarily unavailable.' });
  }
});

app.get('/api/games/divine-jackpot/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_history', { p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Divine Jackpot history error:', error.message);
    res.status(503).json({ error: 'Could not load your Divine Jackpot history.' });
  }
});

app.get('/api/games/divine-jackpot/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Divine Jackpot daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Divine Jackpot winners.' });
  }
});

app.post('/api/games/divine-jackpot/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (![50,100,250,500,1000].includes(amount)) return res.status(400).json({ error: 'Choose a valid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid spin request.' });
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_spin', { p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Divine Jackpot spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});
// Royal 77 uses shared one-minute slot results and the authenticated TALKZY main wallet.
app.get('/api/games/royal-77/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_royal77_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal 77 state error:', error.message);
    res.status(503).json({ error: 'Royal 77 is temporarily unavailable.' });
  }
});

app.get('/api/games/royal-77/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_royal77_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Royal 77 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Royal 77 history.' });
  }
});

app.post('/api/games/royal-77/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!Number.isSafeInteger(amount) || amount < 10 || amount > 50000 || amount % 10 !== 0) {
    return res.status(400).json({ error: 'Choose a valid bet amount.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_royal77_spin', {
      p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal 77 spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

// Billionaire 9 uses the same authenticated wallet and globally shared one-second result model as Royal 77.
app.get('/api/games/billionaire9/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Billionaire 9 state error:', error.message);
    res.status(503).json({ error: 'Billionaire 9 is temporarily unavailable.' });
  }
});

app.get('/api/games/billionaire9/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Billionaire 9 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Billionaire 9 history.' });
  }
});

app.get('/api/games/billionaire9/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data?.top_winners) ? data.top_winners : [] });
  } catch (error) {
    console.error('Billionaire 9 leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Billionaire 9 winners.' });
  }
});

app.post('/api/games/billionaire9/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const lineBet = Number(req.body?.lineBet);
  const requestKey = String(req.body?.requestKey || '');
  if (!Number.isSafeInteger(lineBet) || lineBet < 1 || lineBet > 100000) {
    return res.status(400).json({ error: 'Choose a valid line bet.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_spin', {
      p_user_id: req.talkzyUser.id, p_line_bet: lineBet, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Billionaire 9 spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

// Lucky 777 pays every winning line from its five fixed Classic Slots paylines.
app.get('/api/games/lucky-777/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky 777 state error:', error.message);
    res.status(503).json({ error: 'Lucky 777 is temporarily unavailable.' });
  }
});

app.get('/api/games/lucky-777/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Lucky 777 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky 777 history.' });
  }
});

app.post('/api/games/lucky-777/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  const allowedBets = [1000,5000,10000,50000,100000,500000,1000000,5000000];
  if (!Number.isSafeInteger(amount) || !allowedBets.includes(amount)) {
    return res.status(400).json({ error: 'Choose a valid Lucky 777 bet amount.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_spin', {
      p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky 777 spin error:', error.message);
    res.status(503).json({ error: 'Your Lucky 777 spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

app.get('/api/health', (req, res) =>
  res.set('Cache-Control', 'no-store').json({
    ok: true,
    service: 'TALKZY owner backend'
  })
);

app.get('/api/admin/security/events', ownerAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  try {
    const { data, error } = await db.from('talkzy_security_events')
      .select('id,user_id,device_hash,ip_hash,event_type,severity,route,method,http_status,metadata,created_at')
      .order('created_at', { ascending: false }).limit(limit);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Security event list failed:', error.message);
    res.status(503).json({ error: 'Could not load security events.' });
  }
});

app.get('/api/admin/security/devices', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_devices')
      .select('user_id,device_hash,first_seen_at,last_seen_at,last_ip_hash')
      .order('last_seen_at', { ascending: false }).limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ devices: data || [] });
  } catch (error) {
    console.error('Security device list failed:', error.message);
    res.status(503).json({ error: 'Could not load registered devices.' });
  }
});

app.get('/api/admin/security/blocks', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_blocks')
      .select('id,principal_type,principal_hash,reason,severity,active,evidence,created_at,expires_at,revoked_at')
      .order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ blocks: data || [] });
  } catch (error) {
    console.error('Security block list failed:', error.message);
    res.status(503).json({ error: 'Could not load security restrictions.' });
  }
});

app.post('/api/admin/security/blocks', ownerAuth, async (req, res) => {
  const principalType = String(req.body?.principalType || '');
  const identifier = String(req.body?.identifier || '').trim();
  const reason = String(req.body?.reason || '').trim();
  const permanent = req.body?.permanent === true;
  const durationMinutes = Number(req.body?.durationMinutes);
  if (!['user','device','owner'].includes(principalType) || reason.length < 8 || reason.length > 500) {
    return res.status(400).json({ error: 'Provide a valid target type and a reason between 8 and 500 characters.' });
  }
  if (principalType === 'user' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier)) {
    return res.status(400).json({ error: 'Invalid TALKZY user ID.' });
  }
  if (principalType === 'device' && !/^[a-f0-9]{64}$/i.test(identifier)) {
    return res.status(400).json({ error: 'For a device restriction, use the 64-character device_hash shown in the security devices or events list.' });
  }
  if (principalType === 'owner' && identifier.toLowerCase() !== OWNER_EMAIL) {
    return res.status(400).json({ error: 'Owner restriction target must match the configured owner account.' });
  }
  if (!permanent && (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 525600)) {
    return res.status(400).json({ error: 'Choose a temporary duration from 1 to 525600 minutes, or explicitly set permanent=true.' });
  }
  const normalizedIdentifier = principalType === 'user' || principalType === 'owner' ? identifier.toLowerCase() : identifier;
  const principalHash = principalType === 'device'
    ? normalizedIdentifier.toLowerCase()
    : securityHash(principalType + ':' + normalizedIdentifier);
  try {
    const { data, error } = await db.from('talkzy_security_blocks').insert({
      principal_type: principalType, principal_hash: principalHash, reason,
      severity: 'critical', active: true,
      evidence: { created_by: 'founder_api', enforcement: 'manual_reviewed' },
      expires_at: permanent ? null : new Date(Date.now() + durationMinutes * 60000).toISOString()
    }).select('id,principal_type,reason,severity,active,created_at,expires_at').single();
    if (error) throw error;
    await recordSecurityEvent({ type: 'founder_security_block_created', severity: 'critical',
      route: req.path, method: req.method, status: 201,
      metadata: { block_id: data.id, principal_type: principalType, permanent } });
    res.status(201).set('Cache-Control', 'no-store').json({ success: true, block: data });
  } catch (error) {
    console.error('Security block creation failed:', error.message);
    res.status(503).json({ error: 'Could not create the security restriction.' });
  }
});

app.delete('/api/admin/security/blocks/:blockId', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_blocks')
      .update({ active: false, revoked_at: new Date().toISOString(), revoked_by: OWNER_EMAIL })
      .eq('id', req.params.blockId).eq('active', true).select('id').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Active security restriction not found.' });
    await recordSecurityEvent({ type: 'founder_security_block_revoked', severity: 'high',
      route: req.path, method: req.method, status: 200, metadata: { block_id: data.id } });
    res.set('Cache-Control', 'no-store').json({ success: true });
  } catch (error) {
    console.error('Security block revocation failed:', error.message);
    res.status(503).json({ error: 'Could not revoke the security restriction.' });
  }
});


app.get('/api/config', async (req, res) => {
  try {
    const config = await readConfig();
    res.set('Cache-Control', 'no-store').json(config);
  } catch (error) {
    console.error('Could not load interface config:', error.message);
    res.status(500).json({ error: 'Could not load saved settings.' });
  }
});

app.post('/api/admin/login', loginLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const ipHash = getSecurityIpHash(req);
  try {
    if (process.env.NODE_ENV !== 'test') {
      const allowed = await checkPersistentRateLimit('owner_login_ip', ipHash, 5, 900);
      if (!allowed) {
        await recordSecurityEvent({ type: 'owner_login_rate_limit', severity: 'high',
          ipHash, route: req.path, method: req.method, status: 429 });
        return res.status(429).json({ error: 'Too many owner sign-in attempts. Wait 15 minutes and try again.' });
      }
    }
    if (!constantTimeEqual(email, OWNER_EMAIL) || !constantTimeEqual(password, OWNER_PASSWORD)) {
      if (process.env.NODE_ENV !== 'test') {
        await recordSecurityEvent({ type: 'owner_login_failed', severity: 'medium',
          ipHash, route: req.path, method: req.method, status: 401 });
      }
      return res.status(401).json({ error: 'Invalid owner email or password.' });
    }
    const token = jwt.sign({ role: 'owner' }, JWT_SECRET, {
      algorithm: 'HS256', subject: OWNER_EMAIL, issuer: 'talkzy-owner-api',
      audience: 'talkzy-owner-dashboard', expiresIn: '2h'
    });
    res.set('Cache-Control', 'no-store').json({ token, expiresIn: 7200 });
  } catch (error) {
    console.error('Owner login security check failed:', error.message);
    res.status(503).json({ error: 'Security verification is temporarily unavailable.' });
  }
});

app.put('/api/config', ownerAuth, async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Send interface settings as a JSON object.' });
  }

  try {
    const next = await readConfig();

    for (const key of Object.keys(fieldLimits)) {
      if (req.body[key] !== undefined) {
        if (typeof req.body[key] !== 'string' || req.body[key].length > fieldLimits[key]) {
          return res.status(400).json({
            error: `${key} must be text with no more than ${fieldLimits[key]} characters.`
          });
        }

        if (key === 'logoUrl' && req.body[key] !== '' &&
            !/^https:\/\/\S+$/i.test(req.body[key])) {
          return res.status(400).json({ error: 'Logo URL must start with https://.' });
        }

        next[key] = req.body[key];
      }
    }

    for (const key of colourFields) {
      if (req.body[key] !== undefined) {
        if (typeof req.body[key] !== 'string' ||
            !/^#[0-9a-fA-F]{6}$/.test(req.body[key])) {
          return res.status(400).json({
            error: `${key} must be a six-digit hex colour, such as #8B5CF6.`
          });
        }

        next[key] = req.body[key];
      }
    }

    await writeConfig(next);
    res.set('Cache-Control', 'no-store').json(next);
  } catch (error) {
    console.error('Could not save interface config:', error.message);
    res.status(500).json({
      error: 'Could not save settings. Check the Neon database connection.'
    });
  }
});

// List active public rooms. Locked rooms are never listed here.
// Official TALKZY events are published by the platform owner and read by signed-in users.
// Live Founder-managed gift catalogue. Prices remain governed by the existing transactional RPC rules.
app.get('/api/gifts/catalog', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_gift_catalog')
      .select('gift_key,gift_name,category,image_url,room_price,moment_price,active,sort_order')
      .eq('active', true).order('sort_order', { ascending: true });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not load live gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not load gifts.' });
  }
});

app.get('/api/owner/gifts/catalog', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_gift_catalog')
      .select('*').order('sort_order', { ascending: true });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not load Founder gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not load gift management data.' });
  }
});

app.put('/api/owner/gifts/catalog', ownerAuth, async (req, res) => {
  const items = Array.isArray(req.body?.gifts) ? req.body.gifts : [];
  const allowed = new Set(['Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box']);
  if (!items.length || items.length > 8 || items.some((g, i) =>
    !g || !allowed.has(String(g.gift_name || '')) ||
    !['Popular','Luxury','Love','Special'].includes(String(g.category || '')) ||
    (g.image_url && !/^https:\/\//i.test(String(g.image_url))) ||
    !Number.isInteger(Number(g.sort_order ?? i)) ||
    typeof g.active !== 'boolean'
  ) || new Set(items.map(g => String(g.gift_name))).size !== items.length) {
    return res.status(400).json({ error: 'Use the existing gift names, valid categories, HTTPS image URLs, unique gifts and active flags.' });
  }
  try {
    const rows = items.map((g, i) => ({
      gift_key: String(g.gift_name).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      gift_name: String(g.gift_name),
      category: String(g.category),
      image_url: g.image_url ? String(g.image_url) : null,
      active: g.active,
      sort_order: Number(g.sort_order ?? i)
    }));
    const { data, error } = await db.from('talkzy_gift_catalog')
      .upsert(rows, { onConflict: 'gift_key' })
      .select('gift_key,gift_name,category,image_url,room_price,moment_price,active,sort_order');
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not save Founder gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not save gift catalogue.' });
  }
});

app.get('/api/events/management-access', userAuth, (req, res) => {
  const email = String(req.talkzyUser.email || '').trim().toLowerCase();
  res.set('Cache-Control', 'no-store').json({ can_manage: Boolean(OWNER_EMAIL && email === OWNER_EMAIL) });
});

app.get('/api/events/live', userAuth, async (req, res) => {
  try {
    const now = new Date().toISOString();
    const { data, error } = await db
      .from('talkzy_official_events')
      .select('id,event_name,poster_url,background_url,border_url,duration,start_at,end_at,rules,gifts,top_rewards,milestones,status,published_at,created_at')
      .eq('status', 'published')
      .gte('end_at', now)
      .order('start_at', { ascending: true })
      .limit(60);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Could not load official events:', error.message);
    res.status(500).json({ error: 'Could not load official events.' });
  }
});

app.get('/api/owner/events', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_official_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Could not load owner event list:', error.message);
    res.status(500).json({ error: 'Could not load official event management data.' });
  }
});

app.post('/api/owner/events', ownerAuth, async (req, res) => {
  const body = req.body || {};
  const eventName = String(body.event_name || '').trim();
  const posterUrl = String(body.poster_url || '').trim();
  const startAt = new Date(body.start_at);
  const endAt = new Date(body.end_at);
  const duration = body.duration === '1_month' ? '1_month' : body.duration === '7_days' ? '7_days' : null;
  const status = body.status === 'published' ? 'published' : body.status === 'draft' ? 'draft' : null;
  const validUrl = value => { try { return new URL(value).protocol === 'https:'; } catch { return false; } };
  const gifts = Array.isArray(body.gifts) ? body.gifts : [];
  const rewards = Array.isArray(body.top_rewards) ? body.top_rewards : [];
  const milestones = Array.isArray(body.milestones) ? body.milestones : [];
  if (!eventName || eventName.length > 120 || !validUrl(posterUrl) ||
      !Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt ||
      !duration || !status || gifts.length !== 3 || rewards.length !== 3 ||
      gifts.some(g => !g || !String(g.name || '').trim() || !validUrl(String(g.image_url || '')) || !Number.isSafeInteger(Number(g.coin_value)) || Number(g.coin_value) < 1) ||
      rewards.some(r => !r || !String(r.description || '').trim()) ||
      milestones.some(m => !m || !Number.isSafeInteger(Number(m.target)) || Number(m.target) < 1 || !['gift','coins','vip'].includes(m.reward_type) || !String(m.reward_description || '').trim())) {
    return res.status(400).json({ error: 'Complete the event name, secure poster URL, schedule, exactly three gifts, three winner rewards, and valid milestones.' });
  }
  const optionalHttps = value => !value || validUrl(String(value));
  if (!optionalHttps(body.background_url) || !optionalHttps(body.border_url)) {
    return res.status(400).json({ error: 'Event background and border must use secure HTTPS URLs.' });
  }
  try {
    const now = new Date().toISOString();
    const payload = {
      event_name: eventName,
      poster_url: posterUrl,
      background_url: body.background_url || null,
      border_url: body.border_url || null,
      duration,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      rules: String(body.rules || '').slice(0, 12000),
      gifts: gifts.map(g => ({ name: String(g.name).trim().slice(0, 80), coin_value: Number(g.coin_value), image_url: String(g.image_url) })),
      top_rewards: rewards.map(r => ({ description: String(r.description).trim().slice(0, 500) })),
      milestones: milestones.map(m => ({ target: Number(m.target), reward_type: m.reward_type, reward_description: String(m.reward_description).trim().slice(0, 500) })),
      status,
      created_by: OWNER_EMAIL,
      published_at: status === 'published' ? now : null
    };
    const { data, error } = await db.from('talkzy_official_events').insert(payload).select('*').single();
    if (error) throw error;
    res.status(201).set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not create official event:', error.message);
    res.status(500).json({ error: 'Could not create official event.' });
  }
});

app.put('/api/owner/events/:eventId', ownerAuth, async (req, res) => {
  const id = String(req.params.eventId || '');
  const body = req.body || {};
  const eventName = String(body.event_name || '').trim();
  const startAt = new Date(body.start_at);
  const endAt = new Date(body.end_at);
  const secureUrl = value => { try { return new URL(String(value)).protocol === 'https:'; } catch { return false; } };
  const gifts = Array.isArray(body.gifts) ? body.gifts : [];
  const rewards = Array.isArray(body.top_rewards) ? body.top_rewards : [];
  const milestones = Array.isArray(body.milestones) ? body.milestones : [];
  if (!/^[0-9a-f-]{36}$/i.test(id) || !eventName || eventName.length > 120 ||
      !secureUrl(body.poster_url) || !Number.isFinite(startAt.getTime()) ||
      !Number.isFinite(endAt.getTime()) || endAt <= startAt ||
      !['7_days','1_month'].includes(body.duration) ||
      gifts.length !== 3 || rewards.length !== 3 ||
      gifts.some(g => !g || !String(g.name || '').trim() || !secureUrl(g.image_url) ||
        !Number.isSafeInteger(Number(g.coin_value)) || Number(g.coin_value) < 1) ||
      rewards.some(r => !String(r?.description || '').trim()) ||
      milestones.some(m => !m || !Number.isSafeInteger(Number(m.target)) ||
        Number(m.target) < 1 || !['gift','coins','vip'].includes(m.reward_type) ||
        !String(m.reward_description || '').trim())) {
    return res.status(400).json({ error: 'Complete all required event details, three gifts, three winner rewards and valid milestones.' });
  }
  if ((body.background_url && !secureUrl(body.background_url)) || (body.border_url && !secureUrl(body.border_url))) {
    return res.status(400).json({ error: 'Event background and border must use HTTPS URLs.' });
  }
  try {
    const { data, error } = await db.from('talkzy_official_events').update({
      event_name: eventName, poster_url: String(body.poster_url),
      background_url: body.background_url || null, border_url: body.border_url || null,
      duration: body.duration, start_at: startAt.toISOString(), end_at: endAt.toISOString(),
      rules: String(body.rules || '').slice(0, 12000),
      gifts: gifts.map(g => ({ name: String(g.name).trim().slice(0,80), coin_value: Number(g.coin_value), image_url: String(g.image_url) })),
      top_rewards: rewards.map(r => ({ description: String(r.description).trim().slice(0,500) })),
      milestones: milestones.map(m => ({ target: Number(m.target), reward_type: m.reward_type, reward_description: String(m.reward_description).trim().slice(0,500) })),
      updated_at: new Date().toISOString()
    }).eq('id', id).select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Event not found.' });
    res.set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not edit official event:', error.message);
    res.status(500).json({ error: 'Could not update official event.' });
  }
});

app.patch('/api/owner/events/:eventId/status', ownerAuth, async (req, res) => {
  const status = ['draft','published','cancelled'].includes(req.body?.status) ? req.body.status : null;
  if (!status || !/^[0-9a-f-]{36}$/i.test(String(req.params.eventId || ''))) {
    return res.status(400).json({ error: 'Choose a valid event and status.' });
  }
  try {
    const patch = { status, updated_at: new Date().toISOString(), published_at: status === 'published' ? new Date().toISOString() : null };
    const { data, error } = await db.from('talkzy_official_events')
      .update(patch).eq('id', req.params.eventId).select('id,status,published_at,updated_at').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Event not found.' });
    res.set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not update official event status:', error.message);
    res.status(500).json({ error: 'Could not update official event status.' });
  }
});

app.get('/api/discover/big-wins', userAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_greedy_win_announcements')
      .select('id, winner_name, winner_avatar_url, game_key, game_name, game_symbol, win_amount, created_at')
      .order('created_at', { ascending: false })
      .limit(24);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: data || [] });
  } catch (error) {
    console.error('Could not load Discover big-win history:', error.message);
    res.status(500).json({ error: 'Could not load verified big-win history.' });
  }
});

app.get('/api/discover/activities', userAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_room_activities')
      .select('id, room_id, title, description, poster_url, starts_at, ends_at, published_at, created_at, room:talkzy_rooms(id, owner_id, room_name, room_dp_url, room_type, status)')
      .in('status', ['published', 'completed'])
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(60);
    if (error) throw error;
    const activities = (data || []).filter(item => item.room && item.room.status === 'active' && item.room.room_type === 'public');
    res.set('Cache-Control', 'no-store').json({ activities });
  } catch (error) {
    console.error('Could not load Discover activities:', error.message);
    res.status(500).json({ error: 'Could not load Discover activities.' });
  }
});

app.post('/api/events', userAuth, async (req, res) => {
  try {
    const email = String(req.talkzyUser.email || '').trim().toLowerCase();
    if (!OWNER_EMAIL || email !== OWNER_EMAIL) return res.status(403).json({ error: 'Only the TALKZY official management account can publish events.' });
    const body = req.body || {};
    const eventName = String(body.event_name || '').trim();
    const startAt = new Date(body.start_at);
    const endAt = new Date(body.end_at);
    if (!eventName || eventName.length > 120) return res.status(400).json({ error: 'Enter a valid event name.' });
    if (!body.poster_url || !body.background_url || !body.border_url) return res.status(400).json({ error: 'Upload the event poster, background and border.' });
    if (!Number.isFinite(startAt.getTime()) || startAt.getTime() <= Date.now()) return res.status(400).json({ error: 'Event start time must be in the future.' });
    if (!Number.isFinite(endAt.getTime()) || endAt <= startAt) return res.status(400).json({ error: 'Event end time is invalid.' });
    if (!Array.isArray(body.gifts) || body.gifts.length !== 3 || body.gifts.some(g => !g.name || !g.image_url || !Number.isFinite(Number(g.coin_value)) || Number(g.coin_value) <= 0)) return res.status(400).json({ error: 'Complete all three event gifts.' });
    if (!Array.isArray(body.top_rewards) || body.top_rewards.length !== 3 || body.top_rewards.some(r => !String(r.description || '').trim())) return res.status(400).json({ error: 'Complete the top three event rewards.' });
    const { data, error } = await db.from('talkzy_official_events').insert({
      event_name: eventName, poster_url: String(body.poster_url), background_url: String(body.background_url),
      border_url: String(body.border_url), duration: body.duration === '1_month' ? '1_month' : '7_days',
      start_at: startAt.toISOString(), end_at: endAt.toISOString(), rules: String(body.rules || '').slice(0, 5000),
      gifts: body.gifts, top_rewards: body.top_rewards, milestones: Array.isArray(body.milestones) ? body.milestones : [],
      status: 'published', created_by: req.talkzyUser.id, published_at: new Date().toISOString()
    }).select('id,event_name,poster_url,start_at,end_at,status').single();
    if (error) throw error;
    res.status(201).json({ event: data });
  } catch (error) {
    console.error('Could not publish official event:', error.message);
    res.status(500).json({ error: 'Could not publish the official event.' });
  }
});

app.get('/api/rooms/hourly-top', userAuth, async (req, res) => {
  try {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data, error } = await db
      .from('talkzy_room_visit_events')
      .select('room_id, user_id, entered_at, room:talkzy_rooms(id, owner_id, room_name, description, room_dp_url, room_type, status, room_talkzy_id, country_name)')
      .gte('entered_at', since)
      .order('entered_at', { ascending: false })
      .range(0, 9999);
    if (error) throw error;
    const grouped = new Map();
    for (const visit of data || []) {
      const room = visit.room;
      if (!room || room.status !== 'active' || room.room_type !== 'public') continue;
      if (!grouped.has(room.id)) grouped.set(room.id, { ...room, hourly_visitors: 0, hourly_visits: 0, _users: new Set() });
      const item = grouped.get(room.id);
      item.hourly_visits += 1;
      item._users.add(visit.user_id);
    }
    const rooms = Array.from(grouped.values())
      .map(({ _users, ...room }) => ({ ...room, hourly_visitors: _users.size }))
      .sort((a, b) => b.hourly_visitors - a.hourly_visitors || b.hourly_visits - a.hourly_visits)
      .slice(0, 8);
    res.set('Cache-Control', 'no-store').json({ rooms, window_minutes: 60 });
  } catch (error) {
    console.error('Could not load hourly top rooms:', error.message);
    res.status(500).json({ error: 'Could not load hourly top rooms.' });
  }
});

app.get('/api/rooms', async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .eq('status', 'active')
      .eq('room_type', 'public')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    const roomRows = data || [];
    let activeCounts = new Map();
    if (roomRows.length) {
      const { data: presence, error: presenceError } = await db
        .from('talkzy_room_presence')
        .select('room_id,user_id')
        .in('room_id', roomRows.map(room => room.id))
        .gte('last_seen_at', new Date(Date.now() - 2 * 60 * 1000).toISOString())
        .range(0, 9999);
      if (presenceError) throw presenceError;
      activeCounts = new Map();
      for (const person of presence || []) {
        activeCounts.set(person.room_id, (activeCounts.get(person.room_id) || 0) + 1);
      }
    }

    res.set('Cache-Control', 'no-store').json({
      rooms: roomRows.map(room => ({ ...room, active_users: activeCounts.get(room.id) || 0 })),
      count: roomRows.length
    });
  } catch (error) {
    console.error('Could not load public rooms:', error.message);
    res.status(500).json({ error: 'Could not load public rooms.' });
  }
});

// =========================================
// GET MY ROOMS (PUBLIC + LOCKED)
// =========================================

app.get('/api/rooms/mine', userAuth, async (req, res) => {
  try {
    // Fetch the owner's room history once. Active rooms are displayed in Mine,
    // while any historical room keeps the one-time creation restriction in place.
    const { data: ownedRooms, error } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .eq('owner_id', req.talkzyUser.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const allOwnedRooms = ownedRooms || [];
    const activeRooms = allOwnedRooms.filter(room => room.status === 'active');

    res.set('Cache-Control', 'no-store').json({
      rooms: activeRooms,
      count: activeRooms.length,
      hasEverCreatedRoom: allOwnedRooms.length > 0
    });
  } catch (error) {
    console.error('Could not load owner rooms:', error.message);
    res.status(500).json({
      error: 'Could not load your rooms.'
    });
  }
});


// Create a new public room.

// Create a new room — public or locked.
// Each user can create only one room ever.

app.post('/api/rooms', userAuth, roomCreateLimiter, async (req, res) => {
  const roomName = String(req.body?.roomName || '').trim();
  const description = String(req.body?.description || '').trim();
  const roomDpUrl = String(req.body?.roomDpUrl || '').trim();
  const roomType = String(req.body?.roomType || 'public');
  const password = String(req.body?.password || '');

  if (roomName.length < 3 || roomName.length > 40) return res.status(400).json({ error: 'Room name must be between 3 and 40 characters.' });
  if (description.length > 200) return res.status(400).json({ error: 'Description cannot exceed 200 characters.' });
  if (!['public', 'locked'].includes(roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
  if (roomType === 'locked' && !password.trim()) return res.status(400).json({ error: 'A password is required for a locked room.' });
  if (roomType === 'locked' && (password.length < 4 || password.length > 64)) return res.status(400).json({ error: 'Room password must be between 4 and 64 characters.' });
  if (roomDpUrl.length > 1000) return res.status(400).json({ error: 'Room picture URL is too long.' });
  if (roomDpUrl) {
    try {
      const parsedUrl = new URL(roomDpUrl);
      if (parsedUrl.protocol !== 'https:') throw new Error('HTTPS required');
    } catch {
      return res.status(400).json({ error: 'Room picture must be a valid HTTPS URL.' });
    }
  }

  try {
    const passwordHash = roomType === 'locked' ? await makePasswordHash(password) : null;
    const { data, error } = await db.rpc('talkzy_create_room_atomic', {
      p_owner_id: req.talkzyUser.id,
      p_room_name: roomName,
      p_description: description,
      p_room_type: roomType,
      p_room_dp_url: roomDpUrl || null,
      p_password_hash: passwordHash
    });
    if (error) {
      if (error.code === '23505' || /one room|unique/i.test(error.message || '')) {
        return res.status(409).json({ error: 'You have already created a room. Each user can create only one room ever.' });
      }
      if (/Room name|description|room type|password/i.test(error.message || '')) return res.status(400).json({ error: error.message });
      throw error;
    }
    return res.status(201).json({ room: data?.room || null });
  } catch (error) {
    console.error('Room creation failed:', error.message);
    return res.status(500).json({ error: 'Could not create room.' });
  }
});

// ENTER A PUBLIC/LOCKED ROOM AS A VISITOR WITHOUT CREATING MEMBERSHIP
app.post('/api/rooms/:roomId/visit', userAuth, roomEntryLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    let verifiedPasswordHash = null;
    const isPrivilegedMember = room.owner_id === userId || await isRoomAdmin(room.id, userId) || await isRoomMember(room.id, userId);
    if (room.room_type === 'locked' && !isPrivilegedMember) {
      const password = String(req.body?.password || '');
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      if (!data || !await checkPassword(password, data.password_hash)) return res.status(403).json({ error: 'Incorrect room password.' });
      verifiedPasswordHash = data.password_hash;
    }
    const { data, error } = await db.rpc('talkzy_visit_room_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_verified_password_hash: verifiedPasswordHash
    });
    if (error) {
      if (/user_kicked/i.test(error.message || '')) return res.status(403).json({ error: 'You are on this room’s Kick List.' });
      if (/locked_room_password_required/i.test(error.message || '')) return res.status(403).json({ error: 'Incorrect room password.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const { error: visitEventError } = await db.from('talkzy_room_visit_events')
      .insert({ room_id: room.id, user_id: userId });
    if (visitEventError) console.error('Could not record hourly room visit:', visitEventError.message);
    res.set('Cache-Control', 'no-store').json(data || { visited: true, mode: 'tourist', roomId: room.id });
  } catch (error) {
    console.error('Could not enter room as tourist:', error.message);
    res.status(500).json({ error: 'Could not enter this room as a tourist.' });
  }
});

app.post('/api/rooms/:roomId/visit/ping', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_room_visitor_ping_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id
    });
    if (error) {
      if (/VISIT_EXPIRED|USER_KICKED|42501/i.test(error.message || '')) return res.status(403).json({ error: 'Your tourist visit has expired. Re-enter the room.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { active: true });
  } catch (error) {
    console.error('Could not refresh tourist visit:', error.message);
    res.status(500).json({ error: 'Could not refresh your room visit.' });
  }
});

app.post('/api/rooms/:roomId/leave-visit', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id, p_user_id: userId, p_remove_membership: false
    });
    if (error) {
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'Your room visit has already expired.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    const paths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (paths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
      if (storageError) console.error('Tourist exit music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not leave tourist visit:', error.message);
    res.status(500).json({ error: 'Could not leave this room.' });
  }
});

// Start a fresh private room-chat session on every entry. This also handles
// force-closed or reinstalled apps whose previous leave request never ran.
app.post('/api/rooms/:roomId/chat-session/start', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!await canEnterRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Enter the room first.' });
    const clearedAt = new Date().toISOString();
    const { error } = await db.from('talkzy_room_chat_clears').upsert({
      room_id: room.id, user_id: req.talkzyUser.id, cleared_at: clearedAt
    }, { onConflict: 'room_id,user_id' });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ clearedAt });
  } catch (error) {
    console.error('Could not start room chat session:', error.message);
    res.status(500).json({ error: 'Could not start room chat.' });
  }
});

app.get('/api/rooms/:roomId/messages', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!await canEnterRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Enter the room first.' });
    const { data: clearMarker, error: markerError } = await db.from('talkzy_room_chat_clears')
      .select('cleared_at').eq('room_id', room.id).eq('user_id', req.talkzyUser.id).maybeSingle();
    if (markerError) throw markerError;
    let messageQuery = db.from('talkzy_room_messages')
      .select('id, sender_id, message_type, message_text, image_url, created_at')
      .eq('room_id', room.id).order('created_at', { ascending: false }).limit(100);
    if (clearMarker?.cleared_at) messageQuery = messageQuery.gt('created_at', clearMarker.cleared_at);
    const { data, error } = await messageQuery;
    if (error) throw error;
    const ids = [...new Set((data || []).map(m => m.sender_id))];
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, display_name, avatar_url, talkzy_id').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const latestMessagesChronological = (data || []).slice().reverse();
    const messages = await Promise.all(latestMessagesChronological.map(async m => {
      let imageUrl = m.image_url;
      if (m.message_type === 'image' && imageUrl && !/^https:\/\//i.test(imageUrl)) {
        const { data: signed, error: signError } = await db.storage.from('talkzy-room-chat').createSignedUrl(imageUrl, 3600);
        if (signError) {
          console.error('Could not sign room chat image:', signError.message);
          imageUrl = null;
        } else imageUrl = signed?.signedUrl || null;
      }
      return { ...m, image_url: imageUrl, sender: (profiles || []).find(p => p.id === m.sender_id) || null };
    }));
    res.set('Cache-Control', 'no-store').json({
      messages,
      // Return the persisted per-user cutoff so clients can enforce it too,
      // even if local storage was cleared or an older request races a re-entry.
      clearedAt: clearMarker?.cleared_at || null
    });
  } catch (error) {
    console.error('Could not load room messages:', error.message);
    res.status(500).json({ error: 'Could not load room messages.' });
  }
});

app.delete('/api/rooms/:roomId/messages', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_clear_room_messages_atomic', {
      p_room_id: room.id,
      p_actor_id: req.talkzyUser.id
    });
    if (error) {
      if (/ONLY_ROOM_OWNER_OR_ADMIN|42501/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Only the room owner or an admin can clear room chat.' });
      }
      if (/ROOM_CLOSED|55000/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND|P0002/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }

    // Keep a visible audit notice with the actor's display name after the clear.
    // The INSERT realtime event makes every participant refresh and see who cleared it.
    const { data: actorProfile, error: actorProfileError } = await db
      .from('talkzy_profiles').select('display_name').eq('id', req.talkzyUser.id).maybeSingle();
    if (actorProfileError) throw actorProfileError;
    const actorName = String(actorProfile?.display_name || 'User').trim();
    const { error: noticeError } = await db.from('talkzy_room_messages').insert({
      room_id: room.id,
      sender_id: req.talkzyUser.id,
      message_type: 'text',
      message_text: `${actorName} Cleared the room message`
    });
    if (noticeError) throw noticeError;

    const privateImagePaths = [];
    const legacyPublicImagePaths = [];
    for (const item of Array.isArray(data?.images) ? data.images : []) {
      const stored = String(item?.image_url || '');
      const senderId = String(item?.sender_id || '');
      if (stored && !/^https:\/\//i.test(stored) &&
          stored.startsWith(`${senderId}/rooms/${room.id}/messages/`) &&
          !stored.includes('..')) {
        privateImagePaths.push(stored);
        continue;
      }
      const publicPrefix = '/storage/v1/object/public/talkzy-rooms/';
      const index = stored.indexOf(publicPrefix);
      if (index >= 0) {
        try {
          const legacyPath = decodeURIComponent(stored.slice(index + publicPrefix.length).split('?')[0]);
          if (legacyPath.includes(`/rooms/${room.id}/messages/`) && !legacyPath.includes('..')) {
            legacyPublicImagePaths.push(legacyPath);
          }
        } catch {}
      }
    }
    if (privateImagePaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-chat').remove(privateImagePaths);
      if (storageError) console.error('Could not remove private room chat images:', storageError.message);
    }
    if (legacyPublicImagePaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-rooms').remove(legacyPublicImagePaths);
      if (storageError) console.error('Could not remove legacy room chat images:', storageError.message);
    }

    res.set('Cache-Control', 'no-store').json({
      cleared: true,
      deletedCount: Number(data?.deleted_count || 0)
    });
  } catch (error) {
    console.error('Could not clear room chat:', error.message);
    res.status(500).json({ error: 'Could not clear room chat.' });
  }
});

// Room-scoped chat moderation. Owner and current room admins can ban/unban
// members or active visitors without removing their room membership or mic access.
app.post('/api/rooms/:roomId/chat-bans/:targetUserId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const actorId = req.talkzyUser.id;
    const targetId = String(req.params.targetUserId || '');
    if (!await canManageRoom(room, actorId)) return res.status(403).json({ error: 'Only the room owner or a current admin can chat-ban users.' });
    if (!targetId || targetId === room.owner_id || targetId === actorId || await isRoomAdmin(room.id, targetId)) {
      return res.status(400).json({ error: 'The room owner and administrators cannot be chat-banned.' });
    }
    const [member, visitor] = await Promise.all([
      db.from('talkzy_room_members').select('user_id').eq('room_id', room.id).eq('user_id', targetId).maybeSingle(),
      db.from('talkzy_room_visitors').select('user_id').eq('room_id', room.id).eq('user_id', targetId)
        .gt('last_seen_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()).maybeSingle()
    ]);
    if (member.error) throw member.error;
    if (visitor.error) throw visitor.error;
    if (!member.data && !visitor.data) return res.status(404).json({ error: 'This user is not a current room member or visitor.' });
    const { error } = await db.from('talkzy_room_chat_bans').upsert({
      room_id: room.id, user_id: targetId, banned_by: actorId, created_at: new Date().toISOString()
    }, { onConflict: 'room_id,user_id' });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ banned: true, userId: targetId });
  } catch (error) {
    console.error('Could not chat-ban room user:', error.message);
    res.status(500).json({ error: 'Could not chat-ban this user.' });
  }
});

app.delete('/api/rooms/:roomId/chat-bans/:targetUserId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!await canManageRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Only the room owner or a current admin can remove chat bans.' });
    const { error } = await db.from('talkzy_room_chat_bans').delete()
      .eq('room_id', room.id).eq('user_id', req.params.targetUserId);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ banned: false, userId: req.params.targetUserId });
  } catch (error) {
    console.error('Could not remove room chat ban:', error.message);
    res.status(500).json({ error: 'Could not remove this chat ban.' });
  }
});

app.post('/api/rooms/:roomId/messages', userAuth, roomMessageLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const type = req.body?.type;
    if (!['text', 'image'].includes(type)) return res.status(400).json({ error: 'Message type must be text or image.' });
    const messageText = type === 'text' ? String(req.body?.text || '').trim() : '';
    const imagePath = type === 'image' ? String(req.body?.imagePath || '').trim() : null;
    if (type === 'text' && (!messageText || messageText.length > 1000)) return res.status(400).json({ error: 'Text must be 1–1000 characters.' });
    const appwriteMediaUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(imagePath || '');
    if (type === 'image' && (!imagePath || (!imagePath.startsWith(`${userId}/rooms/${room.id}/messages/`) && !appwriteMediaUrl) || imagePath.includes('..') || imagePath.length > 1200)) {
      return res.status(400).json({ error: 'A valid TALKZY media URL is required.' });
    }
    const { data, error } = await db.rpc('talkzy_send_room_message_atomic', {
      p_room_id: room.id, p_user_id: userId, p_message_type: type,
      p_message_text: messageText, p_image_path: imagePath
    });
    if (error) {
      if (/NOT_IN_ROOM/.test(error.message || '')) return res.status(403).json({ error: 'Enter the room first.' });
      if (/CHAT_BANNED/.test(error.message || '')) return res.status(403).json({ error: 'You are chat-banned in this room. You can still stay in the room and use voice features.' });
      if (/TOURIST_TEXT_DISABLED/.test(error.message || '')) return res.status(403).json({ error: 'The room owner has disabled text messages for tourists.' });
      if (/TOURIST_IMAGE_DISABLED/.test(error.message || '')) return res.status(403).json({ error: 'The room owner has disabled picture sharing for tourists.' });
      if (/ROOM_CLOSED/.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/INVALID_MESSAGE|INVALID_IMAGE_PATH/.test(error.message || '')) return res.status(400).json({ error: 'The message content or image path is invalid.' });
      throw error;
    }
    let message = data;
    if (type === 'image' && data?.image_url) {
      const { data: signed, error: signError } = await db.storage.from('talkzy-room-chat').createSignedUrl(data.image_url, 3600);
      if (!signError) message = { ...data, image_url: signed?.signedUrl || null };
      else console.error('Could not sign newly sent room chat image:', signError.message);
    }
    res.status(201).json({ message });
  } catch (error) {
    console.error('Could not send room message:', error.message);
    res.status(500).json({ error: 'Could not send room message.' });
  }
});

app.post('/api/rooms/:roomId/join', userAuth, roomEntryLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    let passwordVerified = false;
    const isPrivilegedMember = room.owner_id === userId || await isRoomAdmin(room.id, userId) || await isRoomMember(room.id, userId);
    if (room.room_type === 'locked' && !isPrivilegedMember) {
      const password = String(req.body?.password || '');
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      passwordVerified = Boolean(data) && await checkPassword(password, data.password_hash);
      if (!passwordVerified) return res.status(403).json({ error: 'Incorrect room password.' });
    }
    const { data, error } = await db.rpc('talkzy_join_room_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_password_verified: passwordVerified
    });
    if (error) {
      if (/user_kicked/i.test(error.message || '')) return res.status(403).json({ error: 'You are on this room’s kick list and cannot rejoin.' });
      if (/locked_room_password_required/i.test(error.message || '')) return res.status(403).json({ error: 'Incorrect room password.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { joined: true, roomId: room.id, mode: 'member' });
  } catch (error) {
    console.error('Could not join room:', error.message);
    res.status(500).json({ error: 'Could not join this room.' });
  }
});

// =========================================
// GET MY JOINED ROOMS
// =========================================

app.get('/api/rooms/joined', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;

    // Find rooms this user has joined.
    const [membershipResult, adminResult] = await Promise.all([
      db.from('talkzy_room_members').select('room_id').eq('user_id', userId),
      db.from('talkzy_room_admins').select('room_id').eq('user_id', userId)
    ]);

    if (membershipResult.error) throw membershipResult.error;
    if (adminResult.error) throw adminResult.error;

    const roomIds = [...new Set([
      ...(membershipResult.data || []).map(item => item.room_id),
      ...(adminResult.data || []).map(item => item.room_id)
    ])];

    if (roomIds.length === 0) {
      return res.json({
        rooms: [],
        count: 0
      });
    }

    // Get the active rooms from those memberships.
    const { data: rooms, error: roomError } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .in('id', roomIds)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (roomError) throw roomError;

    return res.json({
      rooms: rooms || [],
      count: rooms?.length || 0
    });

  } catch (error) {
    console.error('Could not load joined rooms:', error.message);

    return res.status(500).json({
      error: 'Could not load joined rooms.'
    });
  }
});

 // =========================================
 // GET MY FOLLOWED ROOMS
 // =========================================

app.get('/api/rooms/followed', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;

    const { data: follows, error: followError } = await db
      .from('talkzy_room_follows')
      .select('room_id')
      .eq('user_id', userId);

    if (followError) throw followError;

    const roomIds = (follows || []).map(item => item.room_id);

    if (roomIds.length === 0) {
      return res.json({ rooms: [], count: 0 });
    }

    const { data: rooms, error: roomError } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .in('id', roomIds)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (roomError) throw roomError;

    return res.json({
      rooms: rooms || [],
      count: rooms?.length || 0
    });

  } catch (error) {
    console.error('Could not load followed rooms:', error.message);
    return res.status(500).json({
      error: 'Could not load followed rooms.'
    });
  }
});


// Return the signed-in user's independent membership and follow state for a room.
app.get('/api/rooms/:roomId/relationship', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const [isMember, isAdmin, followResult] = await Promise.all([
      isRoomMember(room.id, userId),
      isRoomAdmin(room.id, userId),
      db.from('talkzy_room_follows').select('room_id')
        .eq('room_id', room.id).eq('user_id', userId).maybeSingle()
    ]);
    if (followResult.error) throw followResult.error;
    res.set('Cache-Control', 'no-store').json({
      isOwner: room.owner_id === userId,
      isMember: isMember || isAdmin,
      isAdmin,
      isFollowing: Boolean(followResult.data)
    });
  } catch (error) {
    console.error('Could not load room relationship:', error.message);
    res.status(500).json({ error: 'Could not load room relationship.' });
  }
});

// =========================================
// FOLLOW A ROOM
// =========================================

app.post('/api/rooms/:roomId/follow', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const { error } = await db
      .from('talkzy_room_follows')
      .upsert(
        {
          user_id: req.talkzyUser.id,
          room_id: room.id
        },
        {
          onConflict: 'user_id,room_id',
          ignoreDuplicates: true
        }
      );

    if (error) throw error;

    return res.json({ followed: true, roomId: room.id });

  } catch (error) {
    console.error('Could not follow room:', error.message);
    return res.status(500).json({
      error: 'Could not follow this room.'
    });
  }
});


// =========================================
// UNFOLLOW A ROOM
// =========================================

app.delete('/api/rooms/:roomId/follow', userAuth, async (req, res) => {
  try {
    const { error } = await db
      .from('talkzy_room_follows')
      .delete()
      .eq('user_id', req.talkzyUser.id)
      .eq('room_id', req.params.roomId);

    if (error) throw error;

    return res.json({ followed: false });

  } catch (error) {
    console.error('Could not unfollow room:', error.message);
    return res.status(500).json({
      error: 'Could not unfollow this room.'
    });
  }
});




// Leave a room. Room owners cannot leave their own room.
app.post('/api/rooms/:roomId/leave', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id === req.talkzyUser.id) return res.status(403).json({ error: 'Room owners cannot leave their own room.' });
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id, p_user_id: userId, p_remove_membership: true
    });
    if (error) {
      if (/room_owner_cannot_leave/i.test(error.message || '')) return res.status(403).json({ error: 'Room owners cannot leave their own room.' });
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'You are not a member of this room.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room leave music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, roomId: room.id, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not leave room:', error.message);
    res.status(500).json({ error: 'Could not leave this room.' });
  }
});

// =========================================
// CLOSE ROOM — MAIN OWNER ONLY
// =========================================

app.post('/api/rooms/:roomId/close', ownerAuth, async (req, res) => {
  const roomId = req.params.roomId;
  try {
    const { data, error } = await db.rpc('talkzy_close_room_atomic', { p_room_id: roomId });
    if (error) {
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.includes(`/${roomId}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room closure music-file cleanup:', storageError.message);
    }
    res.json({ closed: true, roomId, alreadyClosed: data?.already_closed === true });
  } catch (error) {
    console.error('Could not close room:', error.message);
    res.status(500).json({ error: 'Could not close room.' });
  }
});

// Change a room between public and locked. Only the owner can change this.
app.patch('/api/rooms/:roomId/type', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room owner can change room privacy.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const roomType = String(req.body?.roomType || '');
    const password = String(req.body?.password || '');
    if (!['public', 'locked'].includes(roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
    let passwordHash = null;
    const writePassword = roomType === 'locked';
    if (writePassword) {
      if (password.trim().length < 4 || password.length > 64) return res.status(400).json({ error: 'A new locked-room password must be 4 to 64 characters.' });
      passwordHash = await makePasswordHash(password);
    }
    const { data, error } = await db.rpc('talkzy_update_room_settings_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_room_patch: { room_type: roomType },
      p_approval: {},
      p_write_password: writePassword,
      p_password_hash: passwordHash,
      p_delete_password: roomType === 'public'
    });
    if (error) {
      if (/42501/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can change room privacy.' });
      if (/55000/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json({ room: data?.room || null });
  } catch (error) {
    console.error('Could not change room privacy:', error.message);
    res.status(500).json({ error: 'Could not change room privacy.' });
  }
});

// Add a room admin. The target user must already be a room member.
app.post('/api/rooms/:roomId/admins', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const targetId = String(req.body?.userId || '').trim();
    if (!targetId) return res.status(400).json({ error: 'Enter a valid member user ID.' });
    const { data, error } = await db.rpc('talkzy_add_room_admin_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: targetId
    });
    if (error) {
      if (/42501|Only the original room creator/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can appoint admins.' });
      if (/current room member/i.test(error.message || '')) return res.status(400).json({ error: 'That user must join the room before becoming an admin.' });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.status(201).json({ adminAdded: true, userId: targetId, result: data });
  } catch (error) {
    console.error('Could not add room admin:', error.message);
    res.status(500).json({ error: 'Could not add this room admin.' });
  }
});

// Remove a room admin. Only the owner can do this.
app.delete('/api/rooms/:roomId/admins/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_remove_room_admin_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: req.params.userId
    });
    if (error) {
      if (/42501|Only the original room creator/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can remove room admins.' });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.json({ adminRemoved: true, result: data });
  } catch (error) {
    console.error('Could not remove room admin:', error.message);
    res.status(500).json({ error: 'Could not remove this room admin.' });
  }
});

// Promote a member to speaker or return them to listener. Owner/admin only.
app.patch('/api/rooms/:roomId/members/:userId/role', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const role = String(req.body?.role || '');
    if (!['listener', 'speaker'].includes(role)) return res.status(400).json({ error: 'Role must be listener or speaker.' });
    const { data, error } = await db.rpc('talkzy_set_room_member_role_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: req.params.userId, p_role: role
    });
    if (error) {
      if (/42501|Only the owner|Only a room admin/i.test(error.message || '')) return res.status(403).json({ error: 'Only the owner or a room admin can manage speakers.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/ROOM_MEMBER_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room member not found.' });
      if (/creator role cannot be changed/i.test(error.message || '')) return res.status(400).json({ error: 'The room owner role cannot be changed.' });
      throw error;
    }
    res.json(data);
  } catch (error) {
    console.error('Could not change member role:', error.message);
    res.status(500).json({ error: 'Could not change member role.' });
  }
});

// Remove a member from a room. Owner or admin only.
app.delete('/api/rooms/:roomId/members/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const actorId = req.talkzyUser.id;
    const targetId = req.params.userId;
    const { data, error } = await db.rpc('talkzy_remove_room_member_atomic', {
      p_room_id: room.id, p_actor_id: actorId, p_target_id: targetId
    });
    if (error) {
      if (/42501|Only the owner|Only the room owner/i.test(error.message || '')) return res.status(403).json({ error: error.message });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND|Room not found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/owner cannot be removed/i.test(error.message || '')) return res.status(400).json({ error: 'The room owner cannot be removed.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${targetId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Removed member music-file cleanup:', storageError.message);
    }
    res.json({ removed: true });
  } catch (error) {
    console.error('Could not remove room member:', error.message);
    res.status(500).json({ error: 'Could not remove room member.' });
  }
});

// Live room presence: active members, owner, admins and tourist visitors.
app.post('/api/rooms/:roomId/presence/ping', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_room_presence_ping_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id
    });
    if (error) {
      if (/NOT_IN_ROOM/i.test(error.message || '')) return res.status(403).json({ error: 'Enter the room to appear in its live user list.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { active: true });
  } catch (error) {
    console.error('Could not update room presence:', error.message);
    res.status(500).json({ error: 'Could not update room presence.' });
  }
});

// Personal room music streams. Each participant owns and controls only their own stream.
const roomMusicSignedUrlCache = new Map();
const ROOM_MUSIC_SIGNED_URL_TTL_MS = 50 * 60 * 1000;

async function getRoomMusicSignedUrl(objectPath) {
  const now = Date.now();
  const cached = roomMusicSignedUrlCache.get(objectPath);
  if (cached && cached.expiresAt > now + 60_000) return cached.url;

  if (/^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath)) return objectPath;
  const { data, error } = await db.storage
    .from('talkzy-room-music').createSignedUrl(objectPath, 3600);
  if (error || !data?.signedUrl) {
    if (error) throw error;
    throw new Error('Could not sign room music file.');
  }

  // Keep the in-memory cache shorter than the storage URL lifetime so clients
  // never receive URLs close to expiration during normal room polling.
  roomMusicSignedUrlCache.set(objectPath, {
    url: data.signedUrl,
    expiresAt: now + ROOM_MUSIC_SIGNED_URL_TTL_MS
  });

  if (roomMusicSignedUrlCache.size > 1000) {
    for (const [key, entry] of roomMusicSignedUrlCache) {
      if (entry.expiresAt <= now || roomMusicSignedUrlCache.size > 900) {
        roomMusicSignedUrlCache.delete(key);
      }
    }
  }
  return data.signedUrl;
}

async function buildRoomMusicState(roomId, userId) {
  const { data: rows, error } = await db.from('talkzy_room_music_state')
    .select('room_id, user_id, queue, current_index, is_playing, current_time_seconds, repeat_mode, shuffle, volume, updated_at')
    .eq('room_id', roomId);
  if (error) throw error;
  const activeRows = rows || [];
  const userIds = activeRows.map(row => row.user_id);
  let profiles = [];
  if (userIds.length) {
    const { data, error: profileError } = await db.from('talkzy_profiles')
      .select('id, display_name, avatar_url').in('id', userIds);
    if (profileError) throw profileError;
    profiles = data || [];
  }
  const profileMap = new Map(profiles.map(profile => [profile.id, profile]));
  const streams = [];
  for (const row of activeRows) {
    const queue = Array.isArray(row.queue) ? row.queue : [];
    const originalCurrentPath = queue[Number(row.current_index) || 0]?.object_path || null;
    const signedQueue = [];
    for (const item of queue) {
      const objectPath = typeof item?.object_path === 'string' ? item.object_path : '';
      const appwriteMusicUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath);
      if ((!objectPath.startsWith(`${row.user_id}/${roomId}/`) && !appwriteMusicUrl) ||
          objectPath.includes('..') || objectPath.length > 1200) continue;
      try {
        const signedUrl = await getRoomMusicSignedUrl(objectPath);
        signedQueue.push({
          title: String(item.title || 'Untitled song').slice(0, 120),
          object_path: objectPath,
          url: signedUrl
        });
      } catch (signError) {
        console.error('Skipping unavailable room music object:', signError.message || objectPath);
      }
    }
    const currentIndex = signedQueue.findIndex(item => item.object_path === originalCurrentPath);
    const hasCurrentTrack = currentIndex >= 0;
    streams.push({
      user_id: row.user_id,
      display_name: profileMap.get(row.user_id)?.display_name || 'TALKZY User',
      avatar_url: profileMap.get(row.user_id)?.avatar_url || null,
      queue: signedQueue,
      current_index: hasCurrentTrack ? currentIndex : 0,
      is_playing: Boolean(row.is_playing && hasCurrentTrack && signedQueue.length > 0),
      current_time_seconds: hasCurrentTrack ? row.current_time_seconds : 0,
      repeat_mode: row.repeat_mode || 'off',
      shuffle: Boolean(row.shuffle),
      volume: Number(row.volume ?? 0.8),
      updated_at: row.updated_at,
      is_mine: row.user_id === userId
    });
  }
  return streams;
}

app.get('/api/rooms/:roomId/music', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to hear its music streams.' });
    }
    const streams = await buildRoomMusicState(room.id, req.talkzyUser.id);
    res.set('Cache-Control', 'no-store').json({ streams });
  } catch (error) {
    console.error('Could not load room music streams:', error.message);
    res.status(500).json({ error: 'Could not load room music streams.' });
  }
});

app.put('/api/rooms/:roomId/music/me', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room before sharing music.' });
    }
    const body = req.body || {};
    const inputQueue = body.queue === undefined ? [] : body.queue;
    if (!Array.isArray(inputQueue) || inputQueue.length > 20) {
      return res.status(400).json({ error: 'Your music list can contain up to 20 songs.' });
    }
    const queue = [];
    for (const item of inputQueue) {
      const objectPath = String(item?.object_path || '');
      const title = String(item?.title || '').trim().slice(0, 120);
      const appwriteMusicUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath);
      if ((!objectPath.startsWith(`${req.talkzyUser.id}/${room.id}/`) && !appwriteMusicUrl) ||
          objectPath.includes('..') || !title || objectPath.length > 1200) {
        return res.status(400).json({ error: 'One of your music files is invalid.' });
      }
      queue.push({ object_path: objectPath, title });
    }
    const currentIndex = Number(body.current_index ?? 0);
    if (!Number.isInteger(currentIndex) || currentIndex < 0 ||
        (queue.length ? currentIndex >= queue.length : currentIndex !== 0)) {
      return res.status(400).json({ error: 'Invalid current song selection.' });
    }
    const currentTime = Number(body.current_time_seconds ?? 0);
    if (!Number.isFinite(currentTime) || currentTime < 0 || currentTime > 86400) {
      return res.status(400).json({ error: 'Invalid music playback position.' });
    }
    const volume = Number(body.volume ?? 0.8);
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
      return res.status(400).json({ error: 'Invalid music volume.' });
    }
    const musicState = {
      queue,
      current_index: currentIndex,
      is_playing: Boolean(body.is_playing) && queue.length > 0,
      current_time_seconds: currentTime,
      repeat_mode: ['off', 'one', 'all'].includes(body.repeat_mode) ? body.repeat_mode : 'off',
      shuffle: Boolean(body.shuffle),
      volume
    };
    const { error } = await db.rpc('talkzy_update_room_music_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_state: musicState
    });
    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) return res.status(403).json({ error: 'Enter the room before sharing music.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/INVALID_MUSIC/i.test(error.message || '')) return res.status(400).json({ error: 'Your music settings or playlist are invalid.' });
      throw error;
    }
    const streams = await buildRoomMusicState(room.id, req.talkzyUser.id);
    const state = streams.find(stream => stream.user_id === req.talkzyUser.id) || null;
    res.set('Cache-Control', 'no-store').json({ state });
  } catch (error) {
    console.error('Could not update personal room music:', error.message);
    res.status(500).json({ error: 'Could not update your room music.' });
  }
});

app.delete('/api/rooms/:roomId/music/me', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_delete_room_music_atomic', {
      p_room_id: room.id, p_user_id: userId
    });
    if (error) throw error;
    const paths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (paths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
      if (storageError) console.error('Could not remove stopped room music files:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ stopped: true });
  } catch (error) {
    console.error('Could not stop personal room music:', error.message);
    res.status(500).json({ error: 'Could not stop your music stream.' });
  }
});

app.get('/api/rooms/:roomId/youtube', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its YouTube player.' });
    }
    const { data, error } = await db.from('talkzy_room_youtube_state')
      .select('room_id, video_id, queue, is_playing, current_time_seconds, updated_by, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      state: data || { room_id: room.id, video_id: null, queue: [], is_playing: false, current_time_seconds: 0, updated_by: null, updated_at: null }
    });
  } catch (error) {
    console.error('Could not load shared YouTube state:', error.message);
    res.status(500).json({ error: 'Could not load the room YouTube player.' });
  }
});

app.put('/api/rooms/:roomId/youtube', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canManageRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Only the room owner or an admin can control YouTube.' });
    }
    const body = req.body || {};
    const videoId = body.video_id == null || body.video_id === '' ? null : String(body.video_id);
    if (videoId && !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      return res.status(400).json({ error: 'Enter a valid YouTube video link or ID.' });
    }
    const queueInput = body.queue === undefined ? [] : body.queue;
    const maxQueuedItems = videoId ? 19 : 20;
    if (!Array.isArray(queueInput) || queueInput.length > maxQueuedItems) {
      return res.status(400).json({ error: 'The room YouTube playlist can contain up to 20 videos including the current video.' });
    }
    const queue = [];
    for (const item of queueInput) {
      const id = String(item?.video_id || '');
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
        return res.status(400).json({ error: 'The queue contains an invalid YouTube video.' });
      }
      queue.push({ video_id: id, title: String(item?.title || 'YouTube video').slice(0, 120), added_by: String(item?.added_by || 'Member').slice(0, 40) });
    }
    const currentTime = Number(body.current_time_seconds ?? 0);
    if (!Number.isFinite(currentTime) || currentTime < 0 || currentTime > 86400) {
      return res.status(400).json({ error: 'Invalid YouTube playback position.' });
    }
    const payload = {
      room_id: room.id,
      video_id: videoId,
      queue,
      is_playing: Boolean(body.is_playing),
      current_time_seconds: currentTime,
      updated_by: req.talkzyUser.id,
      updated_at: new Date().toISOString()
    };
    const { data, error } = await db.from('talkzy_room_youtube_state')
      .upsert(payload, { onConflict: 'room_id' })
      .select('room_id, video_id, queue, is_playing, current_time_seconds, updated_by, updated_at')
      .single();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ state: data });
  } catch (error) {
    console.error('Could not update shared YouTube state:', error.message);
    res.status(500).json({ error: 'Could not update the room YouTube player.' });
  }
});

app.get('/api/rooms/:roomId/presence', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const allowed = room.owner_id === userId || await isRoomAdmin(room.id, userId) ||
      await isRoomMember(room.id, userId) || await isRoomVisitor(room.id, userId);
    if (!allowed) return res.status(403).json({ error: 'Enter the room to view its live users.' });
    const cutoff = new Date(Date.now() - 75000).toISOString();
    const { error: staleCleanupError } = await db.from('talkzy_room_presence')
      .delete().eq('room_id', room.id).lt('last_seen_at', cutoff);
    if (staleCleanupError) throw staleCleanupError;
    const { data, error } = await db.from('talkzy_room_presence')
      .select('user_id, presence_role, last_seen_at').eq('room_id', room.id)
      .gte('last_seen_at', cutoff).order('last_seen_at', { ascending: false });
    if (error) throw error;
    const rows = data || [];
    const ids = rows.map(row => row.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url, country').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const users = rows.map(row => {
      const profile = (profiles || []).find(item => item.id === row.user_id);
      const role = row.presence_role;
      return {
        user_id: row.user_id,
        display_name: profile?.display_name || 'TALKZY User',
        talkzy_id: profile?.talkzy_id || null,
        avatar_url: profile?.avatar_url || null,
        country: profile?.country || null,
        level: null,
        badges: [role === 'owner' ? 'Room Owner' : role === 'admin' ? 'Admin' : role === 'tourist' ? 'Tourist' : 'Member'],
        presence_role: role,
        last_seen_at: row.last_seen_at
      };
    });
    res.set('Cache-Control', 'no-store').json({ users, total: users.length });
  } catch (error) {
    console.error('Could not load live room users:', error.message);
    res.status(500).json({ error: 'Could not load live room users.' });
  }
});

app.post('/api/rooms/:roomId/presence/leave', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_remove_membership: false
    });
    if (error) {
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'You are no longer in this room.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room exit music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not complete room exit cleanup:', error.message);
    res.status(500).json({ error: 'Could not complete room exit cleanup.' });
  }
});

// List room members.
app.get('/api/rooms/:roomId/members', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') {
  return res.status(409).json({
    error: 'This room is closed.'
  });
    }

    // Room membership is publicly viewable from the Room Details popup.
    // Only authenticated users can reach this endpoint because userAuth is required.
    const { data, error } = await db
      .from('talkzy_room_members')
      .select('user_id, role, joined_at')
      .eq('room_id', room.id);

    if (error) throw error;

    const userIds = (data || []).map(member => member.user_id);
    const { data: adminRows, error: adminRowsError } = await db.from('talkzy_room_admins')
      .select('user_id').eq('room_id', room.id);
    if (adminRowsError) throw adminRowsError;
    const adminIds = new Set((adminRows || []).map(item => item.user_id));
    // The public directory contains only the owner, admins, and joined members.
    // Current visitors are deliberately excluded from this endpoint.
    const allIds = [...new Set([room.owner_id, ...userIds, ...adminIds].filter(Boolean))];
    const { data: allProfiles, error: allProfileError } = allIds.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id,display_name,avatar_url,country').in('id', allIds)
      : { data: [], error: null };
    if (allProfileError) throw allProfileError;
    const { data: chatBans, error: chatBanError } = await db.from('talkzy_room_chat_bans')
      .select('user_id').eq('room_id', room.id);
    if (chatBanError) throw chatBanError;
    const bannedIds = new Set((chatBans || []).map(row => row.user_id));
    const membershipRows = (data || []).map(member => ({ ...member, is_visitor: false }));
    for (const adminId of adminIds) {
      if (!membershipRows.some(member => member.user_id === adminId)) {
        membershipRows.push({ user_id: adminId, role: 'admin', is_visitor: false });
      }
    }
    if (room.owner_id && !membershipRows.some(member => member.user_id === room.owner_id)) {
      membershipRows.unshift({ user_id: room.owner_id, role: 'owner', is_visitor: false });
    }
    const membersWithProfiles = membershipRows.map(member => {
      const profile = (allProfiles || []).find(item => item.id === member.user_id);
      const isOwner = member.user_id === room.owner_id;
      return {
        ...member,
        role: isOwner ? 'owner' : adminIds.has(member.user_id) ? 'admin' : 'member',
        talkzy_id: profile?.talkzy_id || null,
        display_name: profile?.display_name || 'TALKZY User',
        avatar_url: profile?.avatar_url || null,
        country: profile?.country || null,
        is_owner: isOwner,
        is_admin: !isOwner && adminIds.has(member.user_id),
        is_chat_banned: bannedIds.has(member.user_id)
      };
    });
    res.set('Cache-Control', 'no-store').json({ members: membersWithProfiles });
  } catch (error) {
    console.error('Could not load room members:', error.message);
    res.status(500).json({ error: 'Could not load room members.' });
  }
});

// =========================================
// ROOM CREATOR SETTINGS, ADMIN/KICK LISTS AND ROOM ACTIVITIES
// =========================================


function roomWeekStartGmt3(now = new Date()) {
  const shifted = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const day = shifted.getUTCDay();
  shifted.setUTCDate(shifted.getUTCDate() - ((day + 6) % 7));
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - 3 * 60 * 60 * 1000);
}
async function roomGiftTotals(roomId, from, to) {
  let total=0, offset=0, rows=[];
  do {
    let query = db.from('talkzy_room_gift_transactions')
      .select('total_coins,created_at').eq('room_id', roomId).gte('created_at', from.toISOString())
      .order('created_at',{ascending:true}).range(offset,offset+999);
    if (to) query = query.lt('created_at', to.toISOString());
    const { data, error } = await query;
    if (error) throw error;
    rows=data||[];
    total += rows.reduce((sum,row)=>sum+Number(row.total_coins||0),0);
    offset += rows.length;
  } while(rows.length===1000);
  return total;
}
const ROOM_COIN_RULE_FALLBACK = [
  { trophy_min: 0, medal_key: 'base', reward_ratio: 0.05, weekly_limit: 12000000 },
  { trophy_min: 40000000, medal_key: 'medal_40m', reward_ratio: 0.06, weekly_limit: 16000000 },
  { trophy_min: 120000000, medal_key: 'medal_120m', reward_ratio: 0.07, weekly_limit: 20000000 },
  { trophy_min: 400000000, medal_key: 'medal_400m', reward_ratio: 0.08, weekly_limit: 22000000 },
  { trophy_min: 1200000000, medal_key: 'medal_1200m', reward_ratio: 0.09, weekly_limit: 24000000 },
  { trophy_min: 2400000000, medal_key: 'medal_2400m', reward_ratio: 0.10, weekly_limit: 26000000 },
  { trophy_min: 4000000000, medal_key: 'medal_4000m', reward_ratio: 0.11, weekly_limit: 28000000 },
  { trophy_min: 20000000000, medal_key: 'medal_20000m', reward_ratio: 0.11, weekly_limit: 60000000 },
  { trophy_min: 40000000000, medal_key: 'medal_40000m', reward_ratio: 0.11, weekly_limit: 120000000 }
];

async function roomCoinSummary(room) {
  const now = new Date();
  const weekStart = roomWeekStartGmt3(now);
  const lastWeekStart = new Date(weekStart.getTime() - 7 * 86400000);
  const tomorrow = new Date(now); tomorrow.setUTCHours(0,0,0,0); tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
  const localShift = new Date(now.getTime()+3*60*60*1000); localShift.setUTCHours(0,0,0,0);
  const todayStart = new Date(localShift.getTime()-3*60*60*1000);
  const [lifetimeTrophy,weekTrophy,todayTrophy,lastWeekTrophy,rules,account] = await Promise.all([
    roomGiftTotals(room.id,new Date(0),null),
    roomGiftTotals(room.id,weekStart,null),
    roomGiftTotals(room.id,todayStart,null),
    roomGiftTotals(room.id,lastWeekStart,weekStart),
    db.from('talkzy_room_coin_rules').select('*').order('trophy_min',{ascending:true}),
    db.from('talkzy_room_coin_accounts').select('balance,lifetime_earned,lifetime_claimed').eq('room_id',room.id).maybeSingle()
  ]);
  if (rules.error) throw rules.error;
  if (account.error) throw account.error;
  const rows=Array.isArray(rules.data) && rules.data.length ? rules.data : ROOM_COIN_RULE_FALLBACK;
  const rule=rows.filter(x=>Number(x.trophy_min)<=lifetimeTrophy).slice(-1)[0]||{reward_ratio:0.05,weekly_limit:12000000};
  const ratio=Number(rule.reward_ratio);
  const totalReward=Math.min(Math.floor(weekTrophy*ratio),Number(rule.weekly_limit));
  const todayReward=Math.min(Math.floor(todayTrophy*ratio),Number(rule.weekly_limit));
  const lastWeekReward=Math.min(Math.floor(lastWeekTrophy*ratio),Number(rule.weekly_limit));
  const roomAccountBalance=Number(account.data?.balance||0);
  return {weekStart:weekStart.toISOString().slice(0,10),roomTrophy:lifetimeTrophy,weeklyGiftCoins:weekTrophy,todayGiftCoins:todayTrophy,ratio:Math.round(ratio*100),claimable:roomAccountBalance,roomAccountBalance,lifetimeEarned:Number(account.data?.lifetime_earned||0),lifetimeClaimed:Number(account.data?.lifetime_claimed||0),todayReward,weekReward:totalReward,lastWeekReward,weeklyLimit:Number(rule.weekly_limit),coinRules:rows};
}

app.get('/api/rooms/:roomId/trophy-leaderboard', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view its trophy.'});
    const period=String(req.query.period||'daily').toLowerCase();
    if(!['daily','weekly','monthly'].includes(period)) return res.status(400).json({error:'Invalid trophy period.'});
    // All leaderboard periods use India Standard Time boundaries.
    const IST_OFFSET=330*60*1000;
    const shiftedNow=new Date(Date.now()+IST_OFFSET);
    const startShifted=new Date(shiftedNow);
    if(period==='daily') startShifted.setUTCHours(0,0,0,0);
    if(period==='weekly') {
      startShifted.setUTCHours(0,0,0,0);
      startShifted.setUTCDate(startShifted.getUTCDate()-((startShifted.getUTCDay()+6)%7));
    }
    if(period==='monthly') { startShifted.setUTCHours(0,0,0,0); startShifted.setUTCDate(1); }
    const from=new Date(startShifted.getTime()-IST_OFFSET);
    const {data:transactions,error}=await db.from('talkzy_room_gift_transactions')
      .select('sender_id,total_coins').eq('room_id',room.id).gte('created_at',from.toISOString()).order('created_at',{ascending:true});
    if(error) throw error;
    const totals=new Map();
    for(const tx of (transactions||[])) totals.set(tx.sender_id,(totals.get(tx.sender_id)||0)+Number(tx.total_coins||0));
    const ids=Array.from(totals.keys());
    let profiles=[];
    if(ids.length) {
      const {data,error:profileError}=await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id',ids);
      if(profileError) throw profileError;
      profiles=data||[];
    }
    const leaderboard=ids.map(userId=>{
      const profile=profiles.find(item=>item.id===userId)||{};
      return {user_id:userId,display_name:profile.display_name||'TALKZY User',avatar_url:profile.avatar_url||null,gold_coins:totals.get(userId)||0};
    }).sort((a,b)=>b.gold_coins-a.gold_coins);
    const total=leaderboard.reduce((sum,item)=>sum+item.gold_coins,0);
    res.set('Cache-Control','no-store').json({period,from:from.toISOString(),total,leaderboard});
  } catch(error) {
    console.error('Room trophy leaderboard failed:',error.message);
    res.status(500).json({error:'Could not load room trophy rankings.'});
  }
});

app.get('/api/rooms/:roomId/coins', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view its rewards.'});
    const summary=await roomCoinSummary(room);
    res.set('Cache-Control','no-store').json({...summary,isOwner:room.owner_id===req.talkzyUser.id});
  } catch(error){ console.error('Room coin summary failed:',error.message); res.status(500).json({error:'Could not load room rewards.'}); }
});

app.post('/api/rooms/:roomId/coins/claim', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id) return res.status(403).json({error:'Only the room owner can collect Room Coins.'});
    const {data,error}=await db.rpc('talkzy_room_coin_claim',{p_room_id:room.id,p_user_id:req.talkzyUser.id});
    if(error) throw error;
    res.set('Cache-Control','no-store').json(data);
  } catch(error){ console.error('Room coin claim failed:',error.message); res.status(400).json({error:error.message||'Could not collect Room Coins.'}); }
});

app.get('/api/rooms/:roomId/support', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view Room Support.'});
    const summary=await roomCoinSummary(room);
    const isOwner=room.owner_id===req.talkzyUser.id;
    const isAdmin=!isOwner && await isRoomAdmin(room.id,req.talkzyUser.id);
    const [{data:candidateRows,error:candidateError},{data:profiles,error:profileError},{data:rules,error:ruleError}]=await Promise.all([
      db.from('talkzy_room_support_candidates').select('id,user_id,candidate_role,registered_at').eq('room_id',room.id).eq('active',true).order('registered_at',{ascending:true}),
      db.from('talkzy_profiles').select('id,display_name,avatar_url,talkzy_id'),
      db.from('talkzy_room_support_reward_rules').select('*').order('trophy_min',{ascending:true})
    ]);
    if(candidateError)throw candidateError;if(profileError)throw profileError;if(ruleError)throw ruleError;
    const candidates=(candidateRows||[]).map(x=>({...x,...((profiles||[]).find(p=>p.id===x.user_id)||{})}));
    const {data:ownCandidate,error:ownError}=await db.from('talkzy_room_support_candidates').select('id').eq('user_id',req.talkzyUser.id).eq('active',true).maybeSingle();
    if(ownError)throw ownError;
    res.set('Cache-Control','no-store').json({...summary,candidates,registered:!!ownCandidate,me:req.talkzyUser.id,isOwner,isAdmin,rewardRules:rules||[]});
  } catch(error){console.error('Room support summary failed:',error.message);res.status(500).json({error:'Could not load Room Support.'});}
});

app.post('/api/rooms/:roomId/support/register', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room before registering.'});
    const isOwner=room.owner_id===req.talkzyUser.id;
    const isAdmin=await isRoomAdmin(room.id,req.talkzyUser.id);
    if(!isOwner&&!isAdmin) return res.status(403).json({error:'Only this room owner or an admin can register.'});
    const summary=await roomCoinSummary(room);
    if(summary.weeklyGiftCoins<800000) return res.status(400).json({error:'Registration requires at least 800,000 Gold Coins sent inside the room this week.'});
    const {count,error:countError}=await db.from('talkzy_room_support_candidates').select('id',{count:'exact',head:true}).eq('room_id',room.id).eq('active',true);
    if(countError)throw countError;
    if(count>=20) return res.status(409).json({error:'This room already has the maximum of 20 candidates.'});
    const {data,error}=await db.from('talkzy_room_support_candidates').upsert({room_id:room.id,user_id:req.talkzyUser.id,candidate_role:isOwner?'owner':'admin',active:true},{onConflict:'room_id,user_id'}).select('id').single();
    if(error&&error.code==='23505') return res.status(409).json({error:'You are already registered in a room. Quit that registration first.'});
    if(error)throw error;
    res.json({success:true,candidate:data});
  } catch(error){console.error('Room support registration failed:',error.message);res.status(400).json({error:error.message||'Could not register.'});}
});

app.delete('/api/rooms/:roomId/support/candidates/:candidateId', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id) return res.status(403).json({error:'Only the room owner can edit the support candidate list.'});
    const {data,error}=await db.from('talkzy_room_support_candidates')
      .update({active:false}).eq('id',req.params.candidateId).eq('room_id',room.id).eq('candidate_role','admin').eq('active',true).select('id');
    if(error)throw error;
    if(!data?.length)return res.status(404).json({error:'Active admin candidate not found.'});
    res.json({success:true});
  } catch(error){console.error('Room support candidate removal failed:',error.message);res.status(400).json({error:error.message||'Could not remove candidate.'});}
});

app.post('/api/rooms/:roomId/support/quit', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    const {data,error}=await db.from('talkzy_room_support_candidates').update({active:false}).eq('room_id',room.id).eq('user_id',req.talkzyUser.id).eq('active',true).select('id');
    if(error)throw error;
    if(!data?.length) return res.status(404).json({error:'You are not registered in this room.'});
    res.json({success:true});
  } catch(error){console.error('Room support quit failed:',error.message);res.status(400).json({error:error.message||'Could not quit registration.'});}
});

app.get('/api/rooms/:roomId/settings', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can view these settings.' });
    const { data, error } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic, tourists_send_text, tourists_send_pic, game_start_permissions, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      room: { id: room.id, room_name: room.room_name, description: room.description,
        room_dp_url: room.room_dp_url, room_type: room.room_type },
      settings: data || { tourists_on_mic: true, tourists_send_text: true, tourists_send_pic: false, game_start_permissions: {"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"} }
    });
  } catch (error) {
    console.error('Could not load room settings:', error.message);
    res.status(500).json({ error: 'Could not load room settings.' });
  }
});

app.get('/api/rooms/:roomId/game-permissions', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) return res.status(403).json({ error: 'Enter the room to view game permissions.' });
    const { data, error } = await db.from('talkzy_room_settings')
      .select('game_start_permissions').eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ game_start_permissions: data?.game_start_permissions || {"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"} });
  } catch (error) {
    console.error('Could not load room game permissions:', error.message);
    res.status(500).json({ error: 'Could not load room game permissions.' });
  }
});

app.put('/api/rooms/:roomId/game-permissions', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can change game permissions.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });

    const allowedGames = ["Ludo","Carrom","Playcards – Breez","UNO","Monster Crush","Truth and Dare","Snakes and Ladders","Jackaroo","Brainstorm","29"];
    const input = req.body?.gameStartPermissions;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return res.status(400).json({ error: 'Game permissions must be an object.' });
    }
    const permissions = {};
    for (const game of allowedGames) {
      const value = input[game];
      if (value !== 'all_members' && value !== 'owner_admins_only') {
        return res.status(400).json({ error: 'Choose a valid permission for ' + game + '.' });
      }
      permissions[game] = value;
    }

    const { data: existing, error: readError } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic,tourists_send_text,tourists_send_pic')
      .eq('room_id', room.id).maybeSingle();
    if (readError) throw readError;

    const { error: saveError } = await db.from('talkzy_room_settings').upsert({
      room_id: room.id,
      tourists_on_mic: existing?.tourists_on_mic ?? true,
      tourists_send_text: existing?.tourists_send_text ?? true,
      tourists_send_pic: existing?.tourists_send_pic ?? false,
      game_start_permissions: permissions
    }, { onConflict: 'room_id' });
    if (saveError) throw saveError;

    res.set('Cache-Control', 'no-store').json({ game_start_permissions: permissions });
  } catch (error) {
    console.error('Could not save room game permissions:', error.message);
    res.status(500).json({ error: 'Could not save room game permissions.' });
  }
});

app.patch('/api/rooms/:roomId/settings', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can change settings.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });

    const body = req.body || {};
    const patch = {};
    if (body.roomName !== undefined) {
      const value = String(body.roomName).trim();
      if (!value || value.length > 40) return res.status(400).json({ error: 'Room name must be 1–40 characters.' });
      patch.room_name = value;
    }
    if (body.announcement !== undefined) {
      const value = String(body.announcement);
      if (value.length > 240) return res.status(400).json({ error: 'Announcement must be 240 characters or fewer.' });
      patch.description = value.trim();
    }
    if (body.roomDpUrl !== undefined) {
      const value = body.roomDpUrl === null ? null : String(body.roomDpUrl).trim();
      if (value && value.length > 1000) return res.status(400).json({ error: 'Room DP URL is too long.' });
      if (value) {
        try {
          const parsed = new URL(value);
          if (parsed.protocol !== 'https:') throw new Error('HTTPS required');
        } catch {
          return res.status(400).json({ error: 'Room DP must be a valid HTTPS URL.' });
        }
      }
      patch.room_dp_url = value;
    }

    let nextType = room.room_type;
    if (body.roomType !== undefined) {
      if (!['public', 'locked'].includes(body.roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
      nextType = body.roomType;
    }
    const password = body.password === undefined ? '' : String(body.password);
    const writePassword = password.length > 0;
    let passwordHash = null;
    if (writePassword) {
      if (password.trim().length < 4 || password.length > 64) return res.status(400).json({ error: 'Room password must be 4–64 non-whitespace characters.' });
      passwordHash = await makePasswordHash(password);
      nextType = 'locked';
    } else if (room.room_type === 'locked') {
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      passwordHash = data?.password_hash || null;
    }
    if (nextType === 'locked' && !passwordHash && !writePassword) {
      return res.status(400).json({ error: 'Set a room password before switching this room to locked.' });
    }
    if (body.roomType !== undefined || writePassword) patch.room_type = nextType;

    let gameStartPermissions = null;
    if (body.gameStartPermissions !== undefined) {
      const allowedGames = ["Ludo","Carrom","Playcards – Breez","UNO","Monster Crush","Truth and Dare","Snakes and Ladders","Jackaroo","Brainstorm","29"];
      const input = body.gameStartPermissions;
      if (!input || typeof input !== 'object' || Array.isArray(input)) return res.status(400).json({ error: 'Game permissions must be an object.' });
      gameStartPermissions = {};
      for (const game of allowedGames) {
        const value = input[game];
        if (value !== 'all_members' && value !== 'owner_admins_only') return res.status(400).json({ error: 'Choose a valid permission for ' + game + '.' });
        gameStartPermissions[game] = value;
      }
    }

    const approval = {};
    for (const [key, column] of [
      ['touristsOnMic', 'tourists_on_mic'],
      ['touristsSendText', 'tourists_send_text'],
      ['touristsSendPic', 'tourists_send_pic']
    ]) {
      if (body[key] !== undefined) {
        if (typeof body[key] !== 'boolean') return res.status(400).json({ error: key + ' must be true or false.' });
        approval[column] = body[key];
      }
    }

    const { data, error } = await db.rpc('talkzy_update_room_settings_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_room_patch: patch,
      p_approval: approval,
      p_write_password: writePassword,
      p_password_hash: writePassword ? passwordHash : null,
      p_delete_password: nextType === 'public' && (body.roomType !== undefined || body.password !== undefined)
    });
    if (error) {
      if (/42501|Only the original room owner/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room creator can change settings.' });
      if (/55000|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/P0002|Room not found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/Invalid|Unsupported|password/i.test(error.message || '')) return res.status(400).json({ error: error.message });
      throw error;
    }
    if (gameStartPermissions) {
      const { error: seedError } = await db.from('talkzy_room_settings').upsert({
        room_id: room.id,
        tourists_on_mic: true,
        tourists_send_text: true,
        tourists_send_pic: false,
        game_start_permissions: gameStartPermissions
      }, { onConflict: 'room_id', ignoreDuplicates: true });
      if (seedError) throw seedError;
      const { error: permissionError } = await db.from('talkzy_room_settings')
        .update({ game_start_permissions: gameStartPermissions }).eq('room_id', room.id);
      if (permissionError) throw permissionError;
    }
    const { data: savedSettings, error: savedSettingsError } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic, tourists_send_text, tourists_send_pic, game_start_permissions, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (savedSettingsError) throw savedSettingsError;
    res.set('Cache-Control', 'no-store').json({ room: data?.room || room, settings: savedSettings || data?.settings || null });
  } catch (error) {
    console.error('Could not save room settings:', error.message);
    res.status(500).json({ error: 'Could not save room settings.' });
  }
});

app.get('/api/rooms/:roomId/admins', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can manage administrators.' });
    const { data, error } = await db.from('talkzy_room_admins')
      .select('user_id, created_at').eq('room_id', room.id).order('created_at', { ascending: false });
    if (error) throw error;
    const ids = (data || []).map(x => x.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    res.json({ admins: (data || []).map(x => ({ ...x, ...(profiles || []).find(p => p.id === x.user_id) })) });
  } catch (error) {
    console.error('Could not load room admins:', error.message);
    res.status(500).json({ error: 'Could not load room administrators.' });
  }
});

app.get('/api/rooms/:roomId/kicklist', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can view the kick list.' });
    const { data, error } = await db.from('talkzy_room_kicklist')
      .select('user_id, kicked_by, reason, created_at').eq('room_id', room.id).order('created_at', { ascending: false });
    if (error) throw error;
    const ids = (data || []).map(x => x.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    res.json({ kicked: (data || []).map(x => ({ ...x, ...(profiles || []).find(p => p.id === x.user_id) })) });
  } catch (error) {
    console.error('Could not load room kick list:', error.message);
    res.status(500).json({ error: 'Could not load the kick list.' });
  }
});

app.delete('/api/rooms/:roomId/kicklist/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can remove people from the kick list.' });
    const { error } = await db.from('talkzy_room_kicklist').delete()
      .eq('room_id', room.id).eq('user_id', req.params.userId);
    if (error) throw error;
    res.json({ removed: true });
  } catch (error) {
    console.error('Could not update room kick list:', error.message);
    res.status(500).json({ error: 'Could not update the kick list.' });
  }
});

app.post('/api/rooms/:roomId/members/:userId/kick', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const targetId = req.params.userId;
    const { data, error } = await db.rpc('talkzy_kick_room_member_atomic', {
      p_room_id: room.id,
      p_actor_id: req.talkzyUser.id,
      p_target_id: targetId,
      p_reason: String(req.body?.reason || '').trim().slice(0, 200)
    });
    if (error) {
      if (/42501|Only the room creator|Only the room owner|administrator can kick/i.test(error.message || '')) return res.status(403).json({ error: error.message });
      if (/room_owner_cannot_be_kicked/i.test(error.message || '')) return res.status(400).json({ error: 'The room creator cannot be kicked.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${targetId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Kicked member music-file cleanup:', storageError.message);
    }
    res.json({ kicked: true });
  } catch (error) {
    console.error('Could not kick room member:', error.message);
    res.status(500).json({ error: 'Could not kick room member.' });
  }
});

app.get('/api/rooms/:roomId/activities', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const owner = room.owner_id === req.talkzyUser.id;
    const member = owner || await isRoomMember(room.id, req.talkzyUser.id);
    const tourist = !member && await isRoomVisitor(room.id, req.talkzyUser.id);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room to view its activities.' });
    // Room Information shows only owner-created activities that have been
    // published (upcoming/ongoing) or completed (past). Drafts stay private.
    const query = db.from('talkzy_room_activities')
      .select('id, room_id, created_by, title, welcome_message, description, poster_url, starts_at, ends_at, status, published_at, created_at')
      .eq('room_id', room.id)
      .eq('created_by', room.owner_id)
      .in('status', ['published', 'completed'])
      .order('starts_at', { ascending: true, nullsFirst: false });
    const { data, error } = await query;
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ activities: data || [] });
  } catch (error) {
    console.error('Could not load room activities:', error.message);
    res.status(500).json({ error: 'Could not load room activities.' });
  }
});

app.post('/api/rooms/:roomId/activities', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can create room activities.' });
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const posterUrl = req.body?.posterUrl ? String(req.body.posterUrl).trim() : null;
    const startsAt = req.body?.startsAt ? String(req.body.startsAt) : null;
    const endsAt = req.body?.endsAt ? String(req.body.endsAt) : null;
    if (!title || title.length > 100) return res.status(400).json({ error: 'Activity title must be 1–100 characters.' });
    if (description.length > 2000) return res.status(400).json({ error: 'Activity description must be 2,000 characters or less.' });
    if (posterUrl && (posterUrl.length > 2048 || !/^https:\/\/\S+$/i.test(posterUrl))) return res.status(400).json({ error: 'Poster must be a secure URL under 2,048 characters.' });
    if (startsAt && Number.isNaN(Date.parse(startsAt))) return res.status(400).json({ error: 'Activity start time is invalid.' });
    if (endsAt && Number.isNaN(Date.parse(endsAt))) return res.status(400).json({ error: 'Activity end time is invalid.' });
    if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) return res.status(400).json({ error: 'Activity end time must be after its start time.' });
    const { data, error } = await db.from('talkzy_room_activities').insert({
      room_id: room.id, created_by: req.talkzyUser.id, title, description,
      poster_url: posterUrl, starts_at: startsAt, ends_at: endsAt
    }).select('*').single();
    if (error) throw error;
    res.status(201).json({ activity: data });
  } catch (error) {
    console.error('Could not create room activity:', error.message);
    res.status(500).json({ error: 'Could not create room activity.' });
  }
});

app.patch('/api/rooms/:roomId/activities/:activityId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can edit activities.' });
    const { data: existing, error: readError } = await db.from('talkzy_room_activities')
      .select('*').eq('id', req.params.activityId).eq('room_id', room.id).maybeSingle();
    if (readError) throw readError;
    if (!existing) return res.status(404).json({ error: 'Room activity not found.' });
    if (existing.status !== 'draft' && (existing.status !== 'published' || (existing.starts_at && Date.parse(existing.starts_at) <= Date.now()))) return res.status(409).json({ error: 'Activities cannot be edited after they start.' });
    const patch = {};
    if (req.body?.title !== undefined) {
      patch.title = String(req.body.title).trim();
      if (!patch.title || patch.title.length > 100) return res.status(400).json({ error: 'Activity title must be 1–100 characters.' });
    }
    if (req.body?.description !== undefined) {
      patch.description = String(req.body.description).trim();
      if (patch.description.length > 2000) return res.status(400).json({ error: 'Activity description must be 2,000 characters or less.' });
    }
    if (req.body?.posterUrl !== undefined) {
      patch.poster_url = req.body.posterUrl ? String(req.body.posterUrl).trim() : null;
      if (patch.poster_url && (patch.poster_url.length > 2048 || !/^https:\/\/\S+$/i.test(patch.poster_url))) return res.status(400).json({ error: 'Poster must be a secure URL under 2,048 characters.' });
    }
    if (req.body?.startsAt !== undefined) {
      patch.starts_at = req.body.startsAt ? String(req.body.startsAt) : null;
      if (patch.starts_at && Number.isNaN(Date.parse(patch.starts_at))) return res.status(400).json({ error: 'Activity start time is invalid.' });
    }
    if (req.body?.endsAt !== undefined) {
      patch.ends_at = req.body.endsAt ? String(req.body.endsAt) : null;
      if (patch.ends_at && Number.isNaN(Date.parse(patch.ends_at))) return res.status(400).json({ error: 'Activity end time is invalid.' });
    }
    const nextStart = patch.starts_at !== undefined ? patch.starts_at : existing.starts_at;
    const nextEnd = patch.ends_at !== undefined ? patch.ends_at : existing.ends_at;
    if (nextStart && nextEnd && Date.parse(nextEnd) <= Date.parse(nextStart)) return res.status(400).json({ error: 'Activity end time must be after its start time.' });
    if (!Object.keys(patch).length) return res.status(400).json({ error: 'No activity changes provided.' });
    const { data, error } = await db.from('talkzy_room_activities').update(patch)
      .eq('id', existing.id).select('*').single();
    if (error) throw error;
    res.json({ activity: data });
  } catch (error) {
    if (/PUBLISHED_POSTER_LOCKED|ROOM_ACTIVITY_STARTED_LOCKED|ROOM_ACTIVITY_FINAL_LOCKED/.test(error.message || '')) return res.status(409).json({ error: 'This activity is locked and cannot be changed after it starts or finishes.' });
    console.error('Could not update room activity:', error.message);
    res.status(500).json({ error: 'Could not update room activity.' });
  }
});

app.post('/api/rooms/:roomId/activities/:activityId/publish', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can publish activities.' });
    const { data, error } = await db.from('talkzy_room_activities')
      .update({ status: 'published', published_at: new Date().toISOString() })
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'draft')
      .select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'Only a draft activity can be published.' });
    res.json({ activity: data });
  } catch (error) {
    console.error('Could not publish room activity:', error.message);
    res.status(500).json({ error: 'Could not publish room activity.' });
  }
});

app.post('/api/rooms/:roomId/activities/:activityId/complete', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can complete activities.' });
    const { data: current, error: readError } = await db.from('talkzy_room_activities')
      .select('id,ends_at').eq('id',req.params.activityId).eq('room_id',room.id).eq('status','published').maybeSingle();
    if(readError) throw readError;
    if(!current || !current.ends_at || Date.parse(current.ends_at)>Date.now())
      return res.status(409).json({ error: 'An activity can only be marked completed after its scheduled end time. It cannot be ended once it starts.' });
    const { data, error } = await db.from('talkzy_room_activities')
      .update({ status: 'completed' })
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'published')
      .lte('ends_at',new Date().toISOString()).select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'The activity is not yet eligible for completion.' });
    res.json({ activity: data });
  } catch (error) {
    console.error('Could not complete room activity:', error.message);
    res.status(500).json({ error: 'Could not complete room activity.' });
  }
});

app.delete('/api/rooms/:roomId/activities/:activityId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can delete activities.' });
    const { data, error } = await db.from('talkzy_room_activities').delete()
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'draft')
      .select('id').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'Only draft activities can be deleted.' });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Could not delete room activity:', error.message);
    res.status(500).json({ error: 'Could not delete room activity.' });
  }
});

// Activity details include only event-specific contributions and owner-managed guests.
app.get('/api/rooms/:roomId/activities/:activityId/details', userAuth, async (req,res) => {
  try {
    const room=await requireRoom(req,res); if(!room) return;
    const owner=room.owner_id===req.talkzyUser.id;
    const member=owner||await isRoomMember(room.id,req.talkzyUser.id);
    const tourist=!member&&await isRoomVisitor(room.id,req.talkzyUser.id);
    if(!member&&!tourist) return res.status(403).json({error:'Enter the room to view this activity.'});
    const {data:activity,error}=await db.from('talkzy_room_activities').select('*')
      .eq('id',req.params.activityId).eq('room_id',room.id).in('status',['published','completed']).maybeSingle();
    if(error) throw error;
    if(!activity) return res.status(404).json({error:'Activity not found.'});
    const [{data:invites,error:inviteError},{data:contributions,error:contributionError}] = await Promise.all([
      db.from('talkzy_room_activity_invites').select('user_id,created_at').eq('activity_id',activity.id).order('created_at'),
      db.from('talkzy_room_activity_contributions').select('sender_id,total_coins').eq('activity_id',activity.id)
    ]);
    if(inviteError) throw inviteError; if(contributionError) throw contributionError;
    const ids=[...new Set([...(invites||[]).map(x=>x.user_id),...(contributions||[]).map(x=>x.sender_id)])];
    const {data:profiles,error:profileError}=ids.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id,display_name,avatar_url').in('id',ids)
      : {data:[],error:null};
    if(profileError) throw profileError;
    const byId=new Map((profiles||[]).map(p=>[p.id,p]));
    const totals=new Map();
    for(const row of contributions||[]) totals.set(row.sender_id,(totals.get(row.sender_id)||0)+Number(row.total_coins||0));
    const ranking=[...totals.entries()].sort((a,b)=>b[1]-a[1]).map(([id,total],i)=>({
      rank:i+1,user_id:id,display_name:byId.get(id)?.display_name||'User',
      talkzy_id:byId.get(id)?.talkzy_id||null,avatar_url:byId.get(id)?.avatar_url||null,total_coins:total
    }));
    res.set('Cache-Control','no-store').json({
      activity,hosting_room:{id:room.id,room_name:room.room_name,room_number:room.room_number,room_type:room.room_type,owner_id:room.owner_id},
      invited_guests:(invites||[]).map(x=>({user_id:x.user_id,...(byId.get(x.user_id)||{})})),
      ranking,can_manage:owner,can_edit:owner&&activity.status==='draft'||owner&&activity.status==='published'&&(!activity.starts_at||Date.parse(activity.starts_at)>Date.now()),
      can_end:owner&&activity.status==='published'&&(!activity.starts_at||Date.parse(activity.starts_at)>Date.now())
    });
  } catch(error){ console.error('Room activity details:',error.message); res.status(500).json({error:'Could not load activity details.'}); }
});

app.put('/api/rooms/:roomId/activities/:activityId/invites', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id)return res.status(403).json({error:'Only the room owner can manage invited guests.'});
    const {data:activity,error:readError}=await db.from('talkzy_room_activities').select('id,status,starts_at')
      .eq('id',req.params.activityId).eq('room_id',room.id).maybeSingle();
    if(readError)throw readError;
    if(!activity)return res.status(404).json({error:'Activity not found.'});
    if(activity.status!=='draft'&&(activity.status!=='published'||(activity.starts_at&&Date.parse(activity.starts_at)<=Date.now())))return res.status(409).json({error:'Invitations can only be changed before the activity starts.'});
    const ids=[...new Set(Array.isArray(req.body?.userIds)?req.body.userIds.map(String):[])];
    if(ids.length>100||ids.some(id=>!/^[0-9a-f-]{36}$/i.test(id)))return res.status(400).json({error:'Choose up to 100 valid guests.'});
    if(ids.length){
      const {data:valid,error:validError}=await db.from('talkzy_profiles').select('id').in('id',ids);
      if(validError)throw validError;
      if((valid||[]).length!==ids.length)return res.status(400).json({error:'One or more selected guests were not found.'});
    }
    const {error:deleteError}=await db.from('talkzy_room_activity_invites').delete().eq('activity_id',activity.id);
    if(deleteError)throw deleteError;
    if(ids.length){
      const {error:insertError}=await db.from('talkzy_room_activity_invites').insert(ids.map(user_id=>({
        activity_id:activity.id,room_id:room.id,user_id,invited_by:req.talkzyUser.id
      })));
      if(insertError)throw insertError;
    }
    res.json({saved:true,invited_count:ids.length});
  }catch(error){console.error('Save activity invites:',error.message);res.status(500).json({error:'Could not save invited guests.'});}
});

app.post('/api/rooms/:roomId/activities/:activityId/contribute', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    const allowed=await canEnterRoom(room,req.talkzyUser.id);
    if(!allowed)return res.status(403).json({error:'Enter the hosting room before contributing.'});
    const giftName=String(req.body?.giftName||''); const quantity=Number(req.body?.quantity);
    const {data,error}=await db.rpc('talkzy_room_activity_gift_send',{
      p_activity_id:req.params.activityId,p_room_id:room.id,p_user_id:req.talkzyUser.id,
      p_gift_name:giftName,p_quantity:quantity
    });
    if(error){
      if(/INSUFFICIENT_COINS/.test(error.message||''))return res.status(409).json({error:'Not enough coins.'});
      if(/ACTIVITY_STARTED|ACTIVITY_UNAVAILABLE/.test(error.message||''))return res.status(409).json({error:'This activity is no longer accepting contributions.'});
      if(/INVALID_GIFT/.test(error.message||''))return res.status(400).json({error:'Choose a valid gift and quantity.'});
      throw error;
    }
    res.json(data||{});
  }catch(error){console.error('Activity contribution:',error.message);res.status(503).json({error:'Could not send activity contribution.'});}
});

app.post('/api/rooms/:roomId/activities/:activityId/end', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id)return res.status(403).json({error:'Only the room owner can end an activity before it starts.'});
    const {data,error}=await db.from('talkzy_room_activities').update({status:'cancelled'})
      .eq('id',req.params.activityId).eq('room_id',room.id).eq('status','published')
      .or('starts_at.is.null,starts_at.gt.'+new Date().toISOString()).select('id').maybeSingle();
    if(error)throw error;
    if(!data)return res.status(409).json({error:'An activity cannot be ended after it has started.'});
    res.json({ended:true});
  }catch(error){console.error('End room activity:',error.message);res.status(500).json({error:'Could not end this activity.'});}
});


/* COMMUNITY ACTIVITIES HUB */
app.get('/api/community-activities', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;
    const tab = ['posts', 'discover', 'live'].includes(req.query.tab) ? req.query.tab : 'subscriptions';
    let activities = [];
    const now = new Date().toISOString();
    let subscribedIds = [];
    const { data: subscriptions, error: subError } = await db
      .from('talkzy_community_activity_subscriptions')
      .select('activity_id').eq('user_id', userId);
    if (subError) throw subError;
    subscribedIds = (subscriptions || []).map(row => row.activity_id);
    if (tab === 'posts') {
      const { data, error } = await db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .eq('created_by', userId).eq('status', 'published')
        .order('starts_at', { ascending: true });
      if (error) throw error;
      activities = data || [];
    } else if (tab === 'discover' || tab === 'live') {
      let query = db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .eq('status', 'published')
        .lte('starts_at', now).gt('ends_at', now);
      if (tab === 'discover') query = query.neq('created_by', userId);
      const { data, error } = await query.order('starts_at', { ascending: true });
      if (error) throw error;
      activities = (data || []).map(row => ({ ...row, is_subscribed: subscribedIds.includes(row.id) }));
    } else if (subscribedIds.length) {
      const { data, error } = await db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .in('id', subscribedIds).eq('status', 'published')
        .lte('starts_at', now).gt('ends_at', now)
        .order('starts_at', { ascending: true });
      if (error) throw error;
      activities = data || [];
    }
    const roomIds = [...new Set(activities.map(row => row.room_id))];
    const { data: rooms, error: roomError } = roomIds.length
      ? await db.from('talkzy_rooms').select('id,room_name,room_talkzy_id,room_dp_url,owner_id').in('id', roomIds)
      : { data: [], error: null };
    if (roomError) throw roomError;
    const roomMap = new Map((rooms || []).map(room => [room.id, room]));
    res.set('Cache-Control', 'no-store').json({
      activities: activities.map(activity => ({ ...activity, hosting_room: roomMap.get(activity.room_id) || null }))
    });
  } catch (error) {
    console.error('Community activities list:', error.message);
    res.status(500).json({ error: 'Could not load community activities.' });
  }
});

app.post('/api/community-activities', userAuth, async (req, res) => {
  try {
    const title = String(req.body?.title || '').trim();
    const welcomeMessage = String(req.body?.welcomeMessage || '').trim();
    const description = String(req.body?.description || '').trim();
    const posterUrl = req.body?.posterUrl ? String(req.body.posterUrl).trim() : null;
    const startsAt = req.body?.startsAt ? new Date(req.body.startsAt) : null;
    const endsAt = req.body?.endsAt ? new Date(req.body.endsAt) : null;
    const roomId = String(req.body?.roomId || '');
    if (!/^[0-9a-f-]{36}$/i.test(roomId)) return res.status(400).json({ error: 'Choose your hosting room.' });
    if (!title || title.length > 100) return res.status(400).json({ error: 'Activity name must be 1–100 characters.' });
    if (welcomeMessage.length > 500 || description.length > 2000) return res.status(400).json({ error: 'Welcome message or description is too long.' });
    if (!startsAt || !endsAt || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt || startsAt <= new Date()) {
      return res.status(400).json({ error: 'Choose a future start time and an end time after it.' });
    }
    if (posterUrl && (posterUrl.length > 2048 || !/^https:\/\/\S+$/i.test(posterUrl))) return res.status(400).json({ error: 'Poster URL is invalid.' });
    const { data, error } = await db.rpc('create_community_activity', {
      p_user_id: req.talkzyUser.id, p_room_id: roomId, p_title: title,
      p_welcome_message: welcomeMessage, p_description: description,
      p_poster_url: posterUrl, p_starts_at: startsAt.toISOString(), p_ends_at: endsAt.toISOString()
    });
    if (error) {
      if (/INSUFFICIENT_COINS/.test(error.message || '')) return res.status(409).json({ error: 'You need at least 200 Gold Coins to create an activity.' });
      if (/ROOM_OWNER_REQUIRED/.test(error.message || '')) return res.status(403).json({ error: 'Only your own active room can host this activity.' });
      if (/INVALID_/.test(error.message || '')) return res.status(400).json({ error: 'Please check the activity details and schedule.' });
      throw error;
    }
    res.status(201).json(data || {});
  } catch (error) {
    console.error('Community activity create:', error.message);
    res.status(500).json({ error: 'Could not publish the activity.' });
  }
});


app.put('/api/community-activities/:activityId/invites', userAuth, async (req, res) => {
  try {
    const { data: activity, error: readError } = await db.from('talkzy_room_activities')
      .select('id,room_id,created_by,status,starts_at').eq('id', req.params.activityId).maybeSingle();
    if (readError) throw readError;
    if (!activity) return res.status(404).json({ error: 'Activity not found.' });
    if (activity.created_by !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the activity owner can invite guests.' });
    if (activity.status !== 'published' || (activity.starts_at && Date.parse(activity.starts_at) <= Date.now())) {
      return res.status(409).json({ error: 'Invitations are locked after the activity starts.' });
    }
    const talkzyIds = [...new Set((Array.isArray(req.body?.talkzyIds) ? req.body.talkzyIds : [])
      .map(value => String(value).trim()).filter(Boolean))];
    if (talkzyIds.length > 100 || talkzyIds.some(value => value.length > 32)) {
      return res.status(400).json({ error: 'Enter up to 100 valid TALKZY IDs.' });
    }
    const { data: profiles, error: profileError } = talkzyIds.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id').in('talkzy_id', talkzyIds)
      : { data: [], error: null };
    if (profileError) throw profileError;
    if ((profiles || []).length !== talkzyIds.length) return res.status(400).json({ error: 'One or more TALKZY IDs were not found.' });
    const { error: deleteError } = await db.from('talkzy_room_activity_invites').delete().eq('activity_id', activity.id);
    if (deleteError) throw deleteError;
    if (profiles?.length) {
      const { error } = await db.from('talkzy_room_activity_invites').insert(profiles.map(profile => ({
        activity_id: activity.id, room_id: activity.room_id, user_id: profile.id, invited_by: req.talkzyUser.id
      })));
      if (error) throw error;
    }
    res.json({ saved: true, invited_count: profiles?.length || 0 });
  } catch (error) {
    console.error('Community activity invites:', error.message);
    res.status(500).json({ error: 'Could not save invited guests.' });
  }
});

app.post('/api/community-activities/:activityId/subscribe', userAuth, async (req, res) => {
  try {
    const { data: activity, error: activityError } = await db.from('talkzy_room_activities')
      .select('id,room_id,created_by,status,starts_at,ends_at').eq('id', req.params.activityId).maybeSingle();
    if (activityError) throw activityError;
    const now = Date.now();
    if (!activity || activity.status !== 'published' || !activity.starts_at || !activity.ends_at ||
        Date.parse(activity.starts_at) > now || Date.parse(activity.ends_at) <= now) {
      return res.status(409).json({ error: 'This activity is not currently live.' });
    }
    if (activity.created_by === req.talkzyUser.id) return res.status(400).json({ error: 'You cannot subscribe to your own activity.' });
    const { error } = await db.from('talkzy_community_activity_subscriptions')
      .upsert({ activity_id: activity.id, user_id: req.talkzyUser.id }, { onConflict: 'activity_id,user_id', ignoreDuplicates: true });
    if (error) throw error;
    res.json({ subscribed: true });
  } catch (error) {
    console.error('Community activity subscribe:', error.message);
    res.status(500).json({ error: 'Could not subscribe to this activity.' });
  }
});

app.delete('/api/community-activities/:activityId/subscribe', userAuth, async (req, res) => {
  try {
    const { error } = await db.from('talkzy_community_activity_subscriptions')
      .delete().eq('activity_id', req.params.activityId).eq('user_id', req.talkzyUser.id);
    if (error) throw error;
    res.json({ subscribed: false });
  } catch (error) {
    console.error('Community activity unsubscribe:', error.message);
    res.status(500).json({ error: 'Could not unsubscribe from this activity.' });
  }
});

// =========================================
// TALKZY MICROPHONE SEAT API
// =========================================

// GET ROOM MICROPHONE SEATS
app.get('/api/rooms/:roomId/mic-seats', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const userId = req.talkzyUser.id;
    const allowed = await canEnterRoom(room, userId);
    if (!allowed) return res.status(403).json({ error: 'Enter the room first.' });

    const { data: roomSettings, error: settingsError } = await db
  .from('talkzy_rooms')
  .select('mic_count, mic_layout')
  .eq('id', room.id)
  .single();

if (settingsError) throw settingsError;

const { data, error } = await db
  .from('talkzy_room_mic_seats')
  .select('room_id, seat_number, user_id, is_muted, updated_at')
  .eq('room_id', room.id)
  .order('seat_number');


if (error) throw error;

// LOAD PROFILES OF MICROPHONE SEAT OCCUPANTS
const userIds = (data || []).map(seat => seat.user_id);

let profiles = [];

if (userIds.length > 0) {
  const { data: profileData, error: profileError } = await db
    .from('talkzy_profiles')
    .select('id, display_name, avatar_url')
    .in('id', userIds);

  if (profileError) throw profileError;

  profiles = profileData || [];
}

// ATTACH PROFILE DETAILS TO EACH SEAT
const { data: micControls, error: controlsError } = await db
  .from('talkzy_room_mic_controls')
  .select('seat_number, seat_closed, mic_closed, updated_by, updated_at')
  .eq('room_id', room.id);
if (controlsError) throw controlsError;

const seatsWithProfiles = (data || []).map(seat => {
  const profile = profiles.find(
    item => item.id === seat.user_id
  );

  return {
    ...seat,
    display_name: profile?.display_name || 'User',
    avatar_url: profile?.avatar_url || null
  };
});

res.set('Cache-Control', 'no-store').json({
  micCount: roomSettings.mic_count,
  micLayout: roomSettings.mic_layout || 'eight',
  seats: seatsWithProfiles,
  micControls: micControls || []
});
    
  } catch (error) {
    console.error('Could not load microphone seats:', error.message);
    res.status(500).json({ error: 'Could not load microphone seats.' });
  }
});


// CHANGE ROOM MICROPHONE COUNT AND LAYOUT (OWNER ONLY)
app.patch('/api/rooms/:roomId/mic-count', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) {
      return res.status(403).json({ error: 'Only the room owner can change microphone layout.' });
    }

    const micCount = req.body?.micCount;
    const micLayout = req.body?.micLayout;
    const layouts = {
      seven: 7, eight: 8, ten_couple: 10, ten_standard: 10,
      eleven: 11, twelve: 12, fourteen: 14, seventeen: 17
    };
    if (!Object.prototype.hasOwnProperty.call(layouts, micLayout) || layouts[micLayout] !== micCount) {
      return res.status(400).json({ error: 'Choose a valid microphone layout and matching seat count.' });
    }

    // The RPC changes room settings and removes excess seats atomically.
    const { data, error } = await db.rpc('talkzy_set_room_mic_count', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_mic_count: micCount,
      p_mic_layout: micLayout
    });

    if (error) {
      if (/OWNER_ONLY/.test(error.message || '')) {
        return res.status(403).json({ error: 'Only the room owner can change microphone layout.' });
      }
      if (/ROOM_NOT_FOUND/.test(error.message || '')) {
        return res.status(409).json({ error: 'This room is no longer active.' });
      }
      if (error.code === '42883' || /talkzy_set_room_mic_count|mic_layout/i.test(error.message || '')) {
        return res.status(503).json({ error: 'Room layout database migration is required before this setting can be used.' });
      }
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({
      success: true,
      micCount: data.micCount,
      micLayout: data.micLayout
    });
  } catch (error) {
    console.error('Could not change microphone layout:', error.message);
    res.status(500).json({ error: 'Could not change microphone layout.' });
  }
});

// TAKE OR SWITCH MICROPHONE SEAT
app.post('/api/rooms/:roomId/mic-seats/:seatNumber', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const userId = req.talkzyUser.id;
    const member = await canManageRoom(room, userId) || await isRoomMember(room.id, userId);
    const tourist = !member && await isRoomVisitor(room.id, userId);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room first.' });
    if (tourist) {
      const permissions = await getRoomTouristPermissions(room.id);
      if (!permissions.tourists_on_mic) return res.status(403).json({ error: 'The room owner has disabled microphone access for tourists.' });
    }

    const seatNumber = Number(req.params.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 17) {
      return res.status(400).json({ error: 'Invalid microphone seat.' });
    }

    const { data: roomSettings, error: settingsError } = await db
  .from('talkzy_rooms')
  .select('mic_count')
  .eq('id', room.id)
  .single();

if (settingsError) throw settingsError;

const { data: seatControl } = await db
  .from('talkzy_room_mic_controls')
  .select('seat_closed')
  .eq('room_id', room.id)
  .eq('seat_number', seatNumber)
  .maybeSingle();
if (seatControl?.seat_closed) {
  return res.status(403).json({ error: 'This microphone seat is closed by the room owner or admin.' });
}

if (
  !Number.isInteger(seatNumber) ||
  seatNumber < 1 ||
  seatNumber > roomSettings.mic_count
) {
  return res.status(400).json({
    error: `Choose a seat from 1 to ${roomSettings.mic_count}.`
  });
}

    // The RPC atomically checks the seat, moves the user, and preserves mute state.
    const { data, error } = await db.rpc('talkzy_take_mic_seat', {
      p_room_id: room.id,
      p_seat_number: seatNumber,
      p_user_id: userId
    });

    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Your live room connection has expired. Please re-enter the room and try again.' });
      }
      if (error.message.includes('TOURIST_MIC_DISABLED')) {
        return res.status(403).json({ error: 'The room owner has disabled tourist microphone access.' });
      }
      if (error.message.includes('SEAT_TAKEN')) {
        return res.status(409).json({ error: 'This microphone is already occupied.' });
      }
      if (error.message.includes('SEAT_CLOSED')) {
        return res.status(403).json({ error: 'This microphone seat is closed by the room owner or admin.' });
      }
      if (error.message.includes('INVALID_SEAT')) {
        return res.status(400).json({ error: 'Invalid microphone seat.' });
      }
      if (error.message.includes('ROOM_NOT_FOUND')) {
        return res.status(409).json({ error: 'This room is no longer active.' });
      }
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({ success: true, seat: data });
  } catch (error) {
    console.error('Could not take microphone seat:', error.message);
    res.status(500).json({ error: 'Could not take microphone seat.' });
  }
});


// LEAVE MICROPHONE SEAT
app.delete('/api/rooms/:roomId/mic-seats', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_leave_mic_seat_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_expected_seat_number: null
    });
    if (error) {
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { success: true });
  } catch (error) {
    console.error('Could not leave microphone seat:', error.message);
    res.status(500).json({ error: 'Could not leave microphone seat.' });
  }
});

// ROOM OWNER / ADMIN MIC CONTROL: lock seat or force-close mic.
app.patch('/api/rooms/:roomId/mic-seats/:seatNumber/control', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    if (!(await canManageRoom(room, userId))) {
      return res.status(403).json({ error: 'Only the room owner or room admin can control microphone seats.' });
    }
    const seatNumber = Number(req.params.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 17) {
      return res.status(400).json({ error: 'Invalid microphone seat.' });
    }
    const action = req.body?.action;
    if (!['close_seat', 'open_seat', 'close_mic', 'open_mic', 'remove_occupant'].includes(action)) {
      return res.status(400).json({ error: 'Invalid microphone control action.' });
    }
    const { data, error } = await db.rpc('talkzy_control_mic_seat_atomic', {
      p_room_id: room.id,
      p_actor_id: userId,
      p_seat_number: seatNumber,
      p_action: action
    });
    if (error) {
      if (error.message.includes('FORBIDDEN')) return res.status(403).json({ error: 'Only the room owner or room admin can control microphone seats.' });
      if (error.message.includes('INVALID_SEAT')) return res.status(400).json({ error: 'Invalid microphone seat.' });
      if (error.message.includes('ROOM_CLOSED') || error.message.includes('ROOM_NOT_FOUND')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json({ success: true, control: data });
  } catch (error) {
    console.error('Could not update mic seat control:', error.message);
    res.status(500).json({ error: 'Could not update microphone seat control.' });
  }
});

// MUTE OR UNMUTE MICROPHONE
app.patch('/api/rooms/:roomId/mic-seats/mute', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const member = await canManageRoom(room, userId) || await isRoomMember(room.id, userId);
    const tourist = !member && await isRoomVisitor(room.id, userId);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room first.' });
    if (tourist) {
      const permissions = await getRoomTouristPermissions(room.id);
      if (!permissions.tourists_on_mic) return res.status(403).json({ error: 'The room owner has disabled microphone access for tourists.' });
    }

    const isMuted = req.body?.isMuted;

    if (typeof isMuted !== 'boolean') {
      return res.status(400).json({ error: 'Mute status must be true or false.' });
    }

    const { data, error } = await db.rpc('talkzy_set_mic_mute_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_is_muted: isMuted
    });
    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Your live room connection has expired. Please re-enter the room and try again.' });
      }
      if (error.message.includes('NOT_ON_MIC')) return res.status(404).json({ error: 'You are not occupying a microphone seat.' });
      if (error.message.includes('MIC_CLOSED')) return res.status(403).json({ error: 'This microphone is closed by the room owner or admin.' });
      if (error.message.includes('ROOM_CLOSED')) return res.status(409).json({ error: 'This room is closed.' });
      if (error.message.includes('INVALID_MUTE_STATE')) return res.status(400).json({ error: 'Mute status must be true or false.' });
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({ success: true, seat: data });
  } catch (error) {
    console.error('Could not update microphone mute status:', error.message);
    res.status(500).json({ error: 'Could not update microphone mute status.' });
  }
});
      




/* 3 Patti: server-authoritative automatic rounds, bets, live presence and streak leaders. */
app.get('/api/games/three-patti/state', userAuth, async (req, res) => {
  try {
    const { data: clock, error: clockError } = await db.rpc('talkzy_three_patti_advance', { p_user_id: req.talkzyUser.id });
    if (clockError) throw clockError;
    const [{ data: round, error: roundError }, { data: wallet, error: walletError }] = await Promise.all([
      db.from('talkzy_three_patti_rounds').select('*').eq('id', clock.round_id).single(),
      db.from('talkzy_wallets').select('balance').eq('user_id', req.talkzyUser.id).maybeSingle()
    ]);
    if (roundError) throw roundError;
    if (walletError) throw walletError;
    const istDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const istMidnight = new Date(istDay + 'T00:00:00+05:30').toISOString();
    const { data: todayWinRows, error: todayWinError } = await db.from('talkzy_coin_ledger')
      .select('amount').eq('user_id', req.talkzyUser.id).eq('event_type', 'three_patti_win')
      .gte('created_at', istMidnight);
    if (todayWinError) throw todayWinError;
    const todayWinning = (todayWinRows || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const [{ data: myBets, error: betsError }, { data: roundBets, error: roundBetsError }] = await Promise.all([
      db.from('talkzy_three_patti_bets').select('seat,amount').eq('round_id', round.id).eq('user_id', req.talkzyUser.id),
      db.from('talkzy_three_patti_bets').select('seat,amount').eq('round_id', round.id)
    ]);
    if (betsError) throw betsError;
    if (roundBetsError) throw roundBetsError;
    const { data: onlineRows, error: onlineError } = await db.from('talkzy_three_patti_presence')
      .select('user_id').gte('last_seen_at', new Date(Date.now() - 60000).toISOString());
    if (onlineError) throw onlineError;

    // Hourly leaderboard: total winning credits in the current India Standard Time clock-hour.
    const istParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const istPart = type => istParts.find(part => part.type === type)?.value;
    const istHourStart = new Date(`${istPart('year')}-${istPart('month')}-${istPart('day')}T${istPart('hour')}:00:00+05:30`).toISOString();
    const { data: hourlyWinRows, error: hourlyWinError } = await db.from('talkzy_coin_ledger')
      .select('user_id,amount').eq('event_type', 'three_patti_win').gte('created_at', istHourStart);
    if (hourlyWinError) throw hourlyWinError;
    const hourlyTotals = new Map();
    for (const row of hourlyWinRows || []) {
      hourlyTotals.set(row.user_id, (hourlyTotals.get(row.user_id) || 0) + Number(row.amount || 0));
    }
    const hourlyTop = [...hourlyTotals.entries()]
      .filter(([, total]) => total > 0)
      .sort((a, b) => b[1] - a[1]).slice(0, 3);
    const hourlyIds = hourlyTop.map(([id]) => id);
    const { data: hourlyProfiles, error: hourlyProfilesError } = hourlyIds.length
      ? await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id', hourlyIds)
      : { data: [], error: null };
    if (hourlyProfilesError) throw hourlyProfilesError;
    const hourlyProfileMap = new Map((hourlyProfiles || []).map(item => [item.id, item]));
    const hourlyWinnersPayload = hourlyTop.map(([userId, total]) => ({
      user_id: userId,
      display_name: hourlyProfileMap.get(userId)?.display_name || 'Player',
      avatar_url: hourlyProfileMap.get(userId)?.avatar_url || null,
      total_won: Math.round(total)
    }));
    const betsBySeat = { A: 0, B: 0, C: 0 };
    const potBySeat = { A: 0, B: 0, C: 0 };
    for (const bet of myBets || []) betsBySeat[bet.seat] += Number(bet.amount || 0);
    for (const bet of roundBets || []) potBySeat[bet.seat] += Number(bet.amount || 0);
    res.set('Cache-Control','no-store').json({
      round: clock, hands: ['highlight','result','completed'].includes(round.phase) ? round.hands : null, winning_seat: ['highlight','result','completed'].includes(round.phase) ? round.winning_seat : null,
      balance: Number(wallet?.balance || 0), today_winning: todayWinning, my_bets: betsBySeat, pot_by_seat: potBySeat,
      total_online: (onlineRows || []).length, hourly_winners: hourlyWinnersPayload
    });
  } catch (error) {
    console.error('3 Patti state error:', error.message);
    res.status(503).json({ error: '3 Patti is temporarily unavailable.' });
  }
});

app.post('/api/games/three-patti/bet', userAuth, async (req, res) => {
  const seat = String(req.body?.seat || '');
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['A','B','C'].includes(seat) || ![100,1000,10000,50000,100000].includes(amount)
    || requestKey.length < 12 || requestKey.length > 120) {
    return res.status(400).json({ error: 'Choose a valid seat and chip amount.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_three_patti_place_bet', {
      p_user_id: req.talkzyUser.id, p_seat: seat, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting is closed. Wait for the next round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid 3 Patti bet.' });
      throw error;
    }
    res.set('Cache-Control','no-store').json(data || {});
  } catch (error) {
    console.error('3 Patti bet error:', error.message);
    res.status(503).json({ error: 'Your 3 Patti bet could not be processed. Please retry.' });
  }
});

app.get('/api/games/three-patti/history', userAuth, async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit,10) || 30,100));
    const offset = Math.max(0, Number.parseInt(req.query.offset,10) || 0);
    const { data, error } = await db.from('talkzy_greedy_history')
      .select('payload,source_created_at,id')
      .eq('game_key','three_patti').eq('user_id',req.talkzyUser.id)
      .order('source_created_at',{ascending:false}).order('id',{ascending:false})
      .range(offset,offset+limit);
    if (error) throw error;
    const rows=data || [];
    res.set('Cache-Control','no-store').json({history:rows.slice(0,limit).map(row=>row.payload),hasMore:rows.length>limit});
  } catch (error) {
    console.error('3 Patti history error:', error.message);
    res.status(503).json({ error: 'Could not load 3 Patti history.' });
  }
});

/* 3 Patti autonomous round driver. The DB function safely catches up missed phases. */
let greedyClockDriverBusy = false;
async function advanceGreedyGameClocks() {
  if (greedyClockDriverBusy) return;
  greedyClockDriverBusy = true;
  try {
    const result = await pool.query('select public.talkzy_game_clock_dispatcher() as result');
    const games = result.rows?.[0]?.result?.games || {};
    const failed = Object.entries(games).filter(([, status]) => status !== 'ok');
    if (failed.length) console.error('TALKZY Greedy clock failures:', failed.map(([game]) => game).join(', '));
  } catch (error) {
    console.error('TALKZY Greedy clock dispatcher error:', error.message);
  } finally {
    greedyClockDriverBusy = false;
  }
}
function startGreedyGameClockDriver() {
  if (globalThis.__talkzyGreedyClockDriverStarted) return;
  globalThis.__talkzyGreedyClockDriverStarted = true;
  advanceGreedyGameClocks();
  setInterval(advanceGreedyGameClocks, 1000);
}

let threePattiDriverBusy = false;
async function advanceThreePattiClock() {
  if (threePattiDriverBusy) return;
  threePattiDriverBusy = true;
  try {
    await pool.query('select public.talkzy_three_patti_cron_tick()');
  } catch (error) {
    console.error('3 Patti clock driver error:', error.message);
  } finally {
    threePattiDriverBusy = false;
  }
}
function startThreePattiClockDriver() {
  if (globalThis.__talkzyThreePattiDriverStarted) return;
  globalThis.__talkzyThreePattiDriverStarted = true;
  advanceThreePattiClock();
  setInterval(advanceThreePattiClock, 5000);
}

/* Crash Rocket background clock. Keep rounds moving even when no player is polling the API.
   The database tick owns phase transitions and settlement timing; this process only invokes it. */
let crashRocketClockBusy = false;
async function advanceCrashRocketClock() {
  if (crashRocketClockBusy) return;
  crashRocketClockBusy = true;
  try {
    // Refresh the provisional result during the 20-second betting window before
    // the autonomous tick closes betting and locks the last available result.
    await pool.query('select public.talkzy_crash_rocket_provisional_tick()');
    await pool.query('select public.talkzy_crash_rocket_autonomous_tick()');
  } catch (error) {
    console.error('Crash Rocket clock driver error:', error.message);
  } finally {
    crashRocketClockBusy = false;
  }
}
function startCrashRocketClockDriver() {
  if (globalThis.__talkzyCrashRocketClockStarted) return;
  globalThis.__talkzyCrashRocketClockStarted = true;
  advanceCrashRocketClock();
  setInterval(advanceCrashRocketClock, 1000);
}

/* Crash Rocket autonomous round driver. All crash points are generated server-side with crypto RNG. */
const CRASH_ROCKET_GROWTH_PER_SECOND = 1.06;
async function advanceCrashRocketRound() {
  const { data: active, error: activeError } = await db.from('talkzy_crash_rocket_rounds')
    .select('id,phase,flight_started_at,crashed_at,result_ends_at,crash_multiplier')
    .not('phase', 'in', '(completed,blocked)')
    .order('round_number', { ascending: false }).limit(1).maybeSingle();
  if (activeError) throw activeError;

  if (active) {
    const now = Date.now();
    const flightStart = Date.parse(active.flight_started_at);
    const elapsed = Math.max(0, (now - flightStart) / 1000);
    const currentMultiplier = active.phase === 'betting' || elapsed < 1
      ? 0
      : Math.min(Number(active.crash_multiplier), Math.round(Math.pow(CRASH_ROCKET_GROWTH_PER_SECOND, elapsed) * 100) / 100);
    const { data: advanced, error: advanceError } = await db.rpc('talkzy_crash_rocket_record_second', {
      p_round_id: active.id, p_multiplier: currentMultiplier
    });
    if (advanceError) throw advanceError;
    if (advanced?.phase !== 'completed') return advanced;
  }

  // The database refreshes a provisional crash point every second during betting.
  // A safe 30x placeholder keeps the round in flight until the DB trigger locks
  // the latest provisional value exactly when betting closes.
  const crashMultiplier = 30;
  const flightSeconds = Math.max(0.1, Math.log(crashMultiplier) / Math.log(CRASH_ROCKET_GROWTH_PER_SECOND));
  const { data: started, error: startError } = await db.rpc('talkzy_crash_rocket_start_round', {
    p_crash_multiplier: crashMultiplier, p_flight_seconds: flightSeconds
  });
  if (startError) throw startError;

  const roundId = started?.round_id;
  if (roundId) {
    const { data: advanced, error: advanceError } = await db.rpc('talkzy_crash_rocket_record_second', {
      p_round_id: roundId, p_multiplier: 0
    });
    if (advanceError) throw advanceError;
    return advanced;
  }
  return started;
}

/* Crash Rocket: universal shared game API. All identity comes from verified Appwrite authentication. */
app.get('/api/games/crash-rocket/state', userAuth, async (req, res) => {
  try {
    await advanceCrashRocketRound();
    const { data, error } = await db.rpc('talkzy_crash_rocket_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || { enabled: true, round: null, balance: 0 });
  } catch (error) {
    console.error('Crash Rocket state error:', error.message);
    res.status(503).json({ error: 'Crash Rocket is temporarily unavailable.' });
  }
});

app.post('/api/games/crash-rocket/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (![1000,10000,100000,500000,1000000].includes(amount)) return res.status(400).json({ error: 'Choose one of the available Crash Rocket bet amounts.' });
  if (requestKey.length < 12 || requestKey.length > 120) return res.status(400).json({ error: 'A valid unique bet request is required.' });
  try {
    await advanceCrashRocketRound();
    const { data, error } = await db.rpc('talkzy_crash_rocket_place_bet', {
      p_user_id: req.talkzyUser.id, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/FOUNDER_INSUFFICIENT_FUNDS|FOUNDER_RESERVE_REQUIRED/i.test(message)) return res.status(409).json({ error: 'Crash Rocket betting is paused until the Founder Account has enough reserve to cover the maximum 30.00x cashout.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting is closed. Wait for the next global round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid Crash Rocket bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Crash Rocket bet error:', error.message);
    res.status(503).json({ error: 'Your Crash Rocket bet could not be processed. Please retry.' });
  }
});

app.post('/api/games/crash-rocket/cashout', userAuth, fruitBetLimiter, async (req, res) => {
  const roundId = String(req.body?.roundId || '');
  const requestKey = String(req.body?.requestKey || '');
  if (!/^[0-9a-f-]{36}$/i.test(roundId) || requestKey.length < 12 || requestKey.length > 120) {
    return res.status(400).json({ error: 'A valid round and cashout request are required.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_crash_rocket_cashout', {
      p_user_id: req.talkzyUser.id, p_round_id: roundId, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/CRASH_ALREADY_OCCURRED/i.test(message)) return res.status(409).json({ error: 'The rocket has already crashed.' });
      if (/NO_ACTIVE_BET/i.test(message)) return res.status(409).json({ error: 'You have no active bet in this round.' });
      if (/ALREADY_CASHED_OUT/i.test(message)) return res.status(409).json({ error: 'You already collected this round.' });
      if (/FOUNDER_INSUFFICIENT_FUNDS/i.test(message)) return res.status(409).json({ error: 'The Founder Account does not have enough coins to complete this cashout. Contact TALKZY support.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Crash Rocket cashout error:', error.message);
    res.status(503).json({ error: 'Cashout could not be completed. Please retry.' });
  }
});

app.get('/api/games/crash-rocket/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 30, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.from('talkzy_greedy_history')
      .select('payload,source_created_at,id')
      .eq('game_key', 'crash_rocket').eq('user_id', req.talkzyUser.id)
      .order('source_created_at', { ascending: false }).order('id', { ascending: false })
      .range(offset, offset + limit);
    if (error) throw error;
    const rows = data || [];
    res.set('Cache-Control', 'no-store').json({
      history: rows.slice(0, limit).map(row => row.payload),
      hasMore: rows.length > limit
    });
  } catch (error) {
    console.error('Crash Rocket history error:', error.message);
    res.status(503).json({ error: 'Could not load Crash Rocket history.' });
  }
});

app.get('/api/games/crash-rocket/top-winners', userAuth, async (req, res) => {
  try {
    const indiaNow = new Date(Date.now() + 330 * 60 * 1000);
    const dayStart = new Date(Date.UTC(indiaNow.getUTCFullYear(), indiaNow.getUTCMonth(), indiaNow.getUTCDate()) - 330 * 60 * 1000).toISOString();
    const { data, error } = await db.from('talkzy_crash_rocket_cashouts')
      .select('user_id,payout_amount,invested_amount,cashout_multiplier,collected_at')
      .gte('collected_at', dayStart).order('payout_amount', { ascending: false }).limit(30);
    if (error) throw error;
    const ids = [...new Set((data || []).map(row => row.user_id))];
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const byId = new Map((profiles || []).map(profile => [profile.id, profile]));
    res.set('Cache-Control', 'no-store').json({ winners: (data || []).map(row => ({ ...row, profile: byId.get(row.user_id) || null })) });
  } catch (error) {
    console.error('Crash Rocket leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Crash Rocket winners.' });
  }
});

// Founder-only configuration is persisted but deliberately cannot activate live rounds yet.
app.get('/api/owner/crash-rocket/settings', ownerAuth, async (req, res) => {
  try {
    const [{ data, error }, { data: wallet, error: walletError }] = await Promise.all([
      db.from('talkzy_crash_rocket_settings').select('*').eq('singleton', true).single(),
      db.from('talkzy_founder_wallet').select('balance,updated_at').eq('account_key', 'founder').single()
    ]);
    if (error) throw error;
    if (walletError) throw walletError;
    res.set('Cache-Control', 'no-store').json({ settings: data, founder_account: wallet });
  } catch (error) {
    console.error('Crash Rocket Founder settings read error:', error.message);
    res.status(503).json({ error: 'Could not load Crash Rocket Founder settings.' });
  }
});

app.put('/api/owner/crash-rocket/settings', ownerAuth, async (req, res) => {
  const criteria = req.body?.resultCriteria;
  if (!criteria || typeof criteria !== 'object' || Array.isArray(criteria) || Buffer.byteLength(JSON.stringify(criteria), 'utf8') > 8000) {
    return res.status(400).json({ error: 'Provide a valid result-criteria object (maximum 8 KB).' });
  }
  try {
    const { data: previous, error: readError } = await db.from('talkzy_crash_rocket_settings')
      .select('criteria_version').eq('singleton', true).single();
    if (readError) throw readError;
    const { data, error } = await db.from('talkzy_crash_rocket_settings').update({
      result_criteria: criteria, criteria_version: Number(previous.criteria_version || 0) + 1,
      configured_at: new Date().toISOString(), enabled: false, updated_at: new Date().toISOString()
    }).eq('singleton', true).select('*').single();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      saved: true, enabled: false, settings: data,
      notice: 'Criteria saved. Live rounds remain locked until the criteria interpreter and cashout curve are configured.'
    });
  } catch (error) {
    console.error('Crash Rocket Founder criteria save error:', error.message);
    res.status(503).json({ error: 'Could not save Crash Rocket result criteria.' });
  }
});



/* CP Space persistence and invitation API. */
let cpSpaceSchemaReady = null;
async function ensureCPSpaceSchema() {
  if (!cpSpaceSchemaReady) cpSpaceSchemaReady = pool.query(
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_rings (id text PRIMARY KEY,name text NOT NULL,icon text NOT NULL DEFAULT '💍',price bigint NOT NULL DEFAULT 0 CHECK(price>=0),active boolean NOT NULL DEFAULT true,sort_order integer NOT NULL DEFAULT 0,updated_at timestamptz NOT NULL DEFAULT now());" +
    "INSERT INTO public.talkzy_cp_rings(id,name,icon,price,sort_order) VALUES ('rose','Rose Ring','🌹',0,1),('heart','Heart Ring','💗',0,2),('diamond','Diamond Ring','💎',0,3),('crown','Crown Ring','👑',0,4) ON CONFLICT(id) DO NOTHING;" +
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),sender_id uuid NOT NULL,recipient_id uuid NOT NULL,ring_id text NOT NULL,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','cancelled','expired')),created_at timestamptz NOT NULL DEFAULT now(),responded_at timestamptz,expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',CHECK(sender_id<>recipient_id));" +
    "CREATE INDEX IF NOT EXISTS talkzy_cp_requests_recipient_idx ON public.talkzy_cp_requests(recipient_id,status,created_at DESC);" +
    "CREATE UNIQUE INDEX IF NOT EXISTS talkzy_cp_one_pending_pair_idx ON public.talkzy_cp_requests(sender_id,recipient_id) WHERE status='pending';" +
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_relationships (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_a uuid NOT NULL,user_b uuid NOT NULL,ring_id text NOT NULL,cp_value bigint NOT NULL DEFAULT 0 CHECK(cp_value>=0),level integer NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 6),bound_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_a),UNIQUE(user_b),CHECK(user_a<user_b));"
  ).catch(error=>{cpSpaceSchemaReady=null;throw error;});
  return cpSpaceSchemaReady;
}
function cpPair(a,b){return String(a)<String(b)?[a,b]:[b,a];}

app.get('/api/cp/rings',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query('SELECT id,name,icon,price FROM public.talkzy_cp_rings WHERE active=true ORDER BY sort_order,name');res.set('Cache-Control','no-store').json({rings:r.rows.map(x=>({...x,price:Number(x.price)}))});}
  catch(e){console.error('CP rings:',e.message);res.status(503).json({error:'CP Ring Gallery is temporarily unavailable.'});}
});
app.get('/api/cp/contacts',userAuth,async(req,res)=>{
  const q=String(req.query.q||'').trim().slice(0,60);
  try{await ensureCPSpaceSchema();const r=await pool.query(
    "SELECT p.id AS user_id,p.talkzy_id,p.display_name,p.avatar_url FROM public.talkzy_profiles p WHERE p.id<>$1 AND ($2='' OR p.display_name ILIKE '%'||$2||'%' OR p.talkzy_id::text LIKE '%'||$2||'%') AND NOT EXISTS(SELECT 1 FROM public.talkzy_cp_relationships x WHERE x.user_a=p.id OR x.user_b=p.id) ORDER BY p.display_name NULLS LAST LIMIT 100",
    [req.talkzyUser.id,q]);res.set('Cache-Control','no-store').json({contacts:r.rows});}
  catch(e){console.error('CP contacts:',e.message);res.status(503).json({error:'Could not load TALKZY users.'});}
});
app.get('/api/cp/relationship',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();
    const r=await pool.query("SELECT x.id,x.ring_id,x.cp_value,x.level,x.bound_at,p.id AS partner_id,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_relationships x JOIN public.talkzy_profiles p ON p.id=CASE WHEN x.user_a=$1 THEN x.user_b ELSE x.user_a END WHERE x.user_a=$1 OR x.user_b=$1 LIMIT 1",[req.talkzyUser.id]);
    const incoming=await pool.query("SELECT q.id,q.sender_id,q.ring_id,q.created_at,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_requests q JOIN public.talkzy_profiles p ON p.id=q.sender_id WHERE q.recipient_id=$1 AND q.status='pending' AND q.expires_at>now() ORDER BY q.created_at DESC LIMIT 20",[req.talkzyUser.id]);
    const outgoing=await pool.query("SELECT q.id,q.recipient_id,q.ring_id,q.created_at,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_requests q JOIN public.talkzy_profiles p ON p.id=q.recipient_id WHERE q.sender_id=$1 AND q.status='pending' AND q.expires_at>now() ORDER BY q.created_at DESC LIMIT 20",[req.talkzyUser.id]);
    const x=r.rows[0];res.set('Cache-Control','no-store').json({relationship:x?{id:x.id,ring_id:x.ring_id,cp_value:Number(x.cp_value),level:Number(x.level),bound_at:x.bound_at,partner:{user_id:x.partner_id,display_name:x.display_name,avatar_url:x.avatar_url,talkzy_id:x.talkzy_id}}:null,incoming_requests:incoming.rows,outgoing_requests:outgoing.rows});
  }catch(e){console.error('CP relationship:',e.message);res.status(503).json({error:'Could not load CP Space information.'});}
});
app.get('/api/cp/public/:userId',userAuth,async(req,res)=>{
  const target=String(req.params.userId||'');
  if(!/^[0-9a-f-]{36}$/i.test(target)) return res.status(400).json({error:'Invalid profile.'});
  try{
    await ensureCPSpaceSchema();
    const r=await pool.query("SELECT x.id,x.level,x.cp_value,x.bound_at,p.id AS partner_id,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_relationships x JOIN public.talkzy_profiles p ON p.id=CASE WHEN x.user_a=$1 THEN x.user_b ELSE x.user_a END WHERE x.user_a=$1 OR x.user_b=$1 LIMIT 1",[target]);
    const x=r.rows[0];
    res.set('Cache-Control','no-store').json({relationship:x?{id:x.id,level:Number(x.level),cp_value:Number(x.cp_value),bound_at:x.bound_at,partner:{user_id:x.partner_id,display_name:x.display_name,avatar_url:x.avatar_url,talkzy_id:x.talkzy_id}}:null});
  }catch(e){console.error('Public CP profile:',e.message);res.status(503).json({error:'CP certificate is temporarily unavailable.'});}
});

app.post('/api/cp/requests',userAuth,async(req,res)=>{
  const partner=String(req.body?.partner_id||''),ring=String(req.body?.ring_id||'');
  if(!/^[0-9a-f-]{36}$/i.test(partner)||!/^[A-Za-z0-9._:-]{1,80}$/.test(ring)||partner===req.talkzyUser.id)return res.status(400).json({error:'Select a valid TALKZY user and CP ring.'});
  const client=await pool.connect();
  try{await ensureCPSpaceSchema();await client.query('BEGIN');
    const lockIds=[req.talkzyUser.id,partner].sort();
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[0]]);
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[1]]);
    const exists=await client.query('SELECT id FROM public.talkzy_profiles WHERE id=ANY($1::uuid[])',[ [req.talkzyUser.id,partner] ]);
    const ringRow=await client.query('SELECT id FROM public.talkzy_cp_rings WHERE id=$1 AND active=true',[ring]);
    if(exists.rowCount!==2||!ringRow.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'Selected user or ring is unavailable.'});}
    const occupied=await client.query('SELECT id FROM public.talkzy_cp_relationships WHERE user_a=ANY($1::uuid[]) OR user_b=ANY($1::uuid[]) LIMIT 1',[ [req.talkzyUser.id,partner] ]);
    if(occupied.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'You or this user already has a CP relationship.'});}
    const prior=await client.query("SELECT id FROM public.talkzy_cp_requests WHERE status='pending' AND expires_at>now() AND ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1)) LIMIT 1",[req.talkzyUser.id,partner]);
    if(prior.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'A CP invitation between these users is already pending.'});}
    const created=await client.query('INSERT INTO public.talkzy_cp_requests(sender_id,recipient_id,ring_id) VALUES($1,$2,$3) RETURNING id,expires_at',[req.talkzyUser.id,partner,ring]);
    await client.query('COMMIT');res.status(201).set('Cache-Control','no-store').json({sent:true,request:created.rows[0],message:'CP request sent. The other user must accept within 24 hours.'});
  }catch(e){try{await client.query('ROLLBACK')}catch{}console.error('CP request:',e.message);res.status(503).json({error:'Could not send the CP invitation.'});}finally{client.release();}
});
app.post('/api/cp/requests/:requestId/respond',userAuth,async(req,res)=>{
  const id=String(req.params.requestId||''),accept=req.body?.accept===true;
  if(!/^[0-9a-f-]{36}$/i.test(id))return res.status(400).json({error:'Invalid CP request.'});
  const client=await pool.connect();
  try{await ensureCPSpaceSchema();await client.query('BEGIN');
    const got=await client.query("SELECT * FROM public.talkzy_cp_requests WHERE id=$1 AND recipient_id=$2 AND status='pending' AND expires_at>now() FOR UPDATE",[id,req.talkzyUser.id]);
    if(!got.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'This CP invitation has expired or is unavailable.'});}
    const q=got.rows[0];
    const lockIds=[q.sender_id,q.recipient_id].sort();
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[0]]);
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[1]]);
    if(accept){
      const pair=cpPair(q.sender_id,q.recipient_id);
      const occupied=await client.query('SELECT id FROM public.talkzy_cp_relationships WHERE user_a=ANY($1::uuid[]) OR user_b=ANY($1::uuid[]) LIMIT 1',[pair]);
      if(occupied.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'One of these users already has a CP relationship.'});}
      const rel=await client.query('INSERT INTO public.talkzy_cp_relationships(user_a,user_b,ring_id) VALUES($1,$2,$3) RETURNING id,ring_id,cp_value,level,bound_at',[pair[0],pair[1],q.ring_id]);
      await client.query("UPDATE public.talkzy_cp_requests SET status='accepted',responded_at=now() WHERE id=$1",[id]);
      await client.query("UPDATE public.talkzy_cp_requests SET status='cancelled',responded_at=now() WHERE status='pending' AND (sender_id=ANY($1::uuid[]) OR recipient_id=ANY($1::uuid[])) AND id<>$2",[pair,id]);
      await client.query('COMMIT');return res.set('Cache-Control','no-store').json({accepted:true,relationship:rel.rows[0]});
    }
    await client.query("UPDATE public.talkzy_cp_requests SET status='declined',responded_at=now() WHERE id=$1",[id]);
    await client.query('COMMIT');res.set('Cache-Control','no-store').json({declined:true});
  }catch(e){try{await client.query('ROLLBACK')}catch{}console.error('CP respond:',e.message);res.status(503).json({error:'Could not process this CP invitation.'});}finally{client.release();}
});
app.post('/api/cp/requests/:requestId/cancel',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query("UPDATE public.talkzy_cp_requests SET status='cancelled',responded_at=now() WHERE id=$1 AND sender_id=$2 AND status='pending' RETURNING id",[req.params.requestId,req.talkzyUser.id]);if(!r.rowCount)return res.status(404).json({error:'Pending CP invitation not found.'});res.json({cancelled:true});}
  catch(e){console.error('CP cancel:',e.message);res.status(503).json({error:'Could not cancel the CP invitation.'});}
});
app.post('/api/cp/unbind',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query('DELETE FROM public.talkzy_cp_relationships WHERE user_a=$1 OR user_b=$1 RETURNING id',[req.talkzyUser.id]);if(!r.rowCount)return res.status(404).json({error:'No active CP relationship was found.'});res.set('Cache-Control','no-store').json({unbound:true});}
  catch(e){console.error('CP unbind:',e.message);res.status(503).json({error:'Could not end the CP relationship.'});}
});

/* Dynamic Prop Store. Catalogue is Founder-managed and fetched live by every client. */
let propStoreSchemaReady = null;
async function ensurePropStoreSchema() {
  if (!propStoreSchemaReady) {
    propStoreSchemaReady = pool.query(`
      CREATE TABLE IF NOT EXISTS public.talkzy_prop_catalog (
        id text PRIMARY KEY,
        category text NOT NULL CHECK (category IN ('Headwear','Mount','LUDO','Relationships','Room Chat')),
        sub_category text, name text NOT NULL, image_url text, price bigint CHECK (price IS NULL OR price >= 0),
        active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS talkzy_prop_catalog_visible_idx ON public.talkzy_prop_catalog(active,category,sort_order);
      ALTER TABLE public.talkzy_prop_catalog ADD COLUMN IF NOT EXISTS sub_category text;
      CREATE TABLE IF NOT EXISTS public.talkzy_user_props (
        user_id uuid NOT NULL, product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id),
        quantity integer NOT NULL DEFAULT 1 CHECK(quantity > 0), acquired_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,product_id)
      );
      CREATE TABLE IF NOT EXISTS public.talkzy_prop_purchases (
        id bigserial PRIMARY KEY, user_id uuid NOT NULL,
        product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id),
        request_key text NOT NULL, amount bigint NOT NULL CHECK(amount >= 0),
        created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,request_key)
      );
      CREATE TABLE IF NOT EXISTS public.talkzy_user_prop_equipment (
        user_id uuid NOT NULL, category text NOT NULL CHECK(category IN ('Headwear','Mount','LUDO','Relationships','Room Chat')),
        product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id) ON DELETE CASCADE,
        equipped_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,category)
      );
    `).catch(error => { propStoreSchemaReady = null; throw error; });
  }
  return propStoreSchemaReady;
}

app.get('/api/props/catalog', async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const result = await pool.query(
      "SELECT id,category,sub_category,name,image_url,price,active,sort_order FROM public.talkzy_prop_catalog WHERE active=true ORDER BY category,sort_order,name"
    );
    res.set('Cache-Control','no-store').json({ items: result.rows.map(row => ({...row, price: row.price == null ? null : Number(row.price)})) });
  } catch (error) {
    console.error('Prop Store catalogue error:', error.message);
    res.status(503).json({ error: 'Prop Store is temporarily unavailable.' });
  }
});

app.get('/api/props/inventory', userAuth, async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const [items, wallet] = await Promise.all([
      pool.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
        (e.product_id IS NOT NULL) AS is_equipped
        FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
        LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
        WHERE p.user_id=$1 ORDER BY p.acquired_at DESC`, [req.talkzyUser.id]),
      pool.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1', [req.talkzyUser.id])
    ]);
    res.set('Cache-Control','no-store').json({ items: items.rows, balance: Number(wallet.rows[0]?.balance || 0) });
  } catch (error) {
    console.error('Prop Store inventory error:', error.message);
    res.status(503).json({ error: 'Could not load your Backpack or wallet balance.' });
  }
});

app.post('/api/props/purchase', userAuth, async (req, res) => {
  const productId = String(req.body?.productId || '').trim();
  const requestKey = String(req.body?.requestKey || '').trim();
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(productId) || requestKey.length < 12 || requestKey.length > 160) {
    return res.status(400).json({ error: 'Choose a valid prop and retry the purchase.' });
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    const previous = await client.query(
      'SELECT amount FROM public.talkzy_prop_purchases WHERE user_id=$1 AND request_key=$2',
      [req.talkzyUser.id, requestKey]
    );
    if (previous.rowCount) {
      const wallet = await client.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1', [req.talkzyUser.id]);
      const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
        (e.product_id IS NOT NULL) AS is_equipped
        FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
        LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
        WHERE p.user_id=$1`, [req.talkzyUser.id]);
      await client.query('COMMIT');
      return res.set('Cache-Control','no-store').json({ already_processed:true, balance:Number(wallet.rows[0]?.balance || 0), inventory:inventory.rows });
    }
    const product = await client.query(
      'SELECT id,name,price,active FROM public.talkzy_prop_catalog WHERE id=$1 FOR SHARE', [productId]
    );
    if (!product.rowCount || !product.rows[0].active || product.rows[0].price == null) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'This prop is not published for purchase yet.' });
    }
    const price = Number(product.rows[0].price);
    if (!Number.isSafeInteger(price) || price < 0) throw new Error('Invalid catalogue price');
    const wallet = await client.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1 FOR UPDATE', [req.talkzyUser.id]);
    if (!wallet.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Your TALKZY wallet is not ready yet.' });
    }
    const currentBalance = Number(wallet.rows[0].balance || 0);
    if (currentBalance < price) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Not enough coins in your TALKZY wallet.', balance:currentBalance });
    }
    const debit = await client.query(
      'UPDATE public.talkzy_wallets SET balance=balance-$2,updated_at=now() WHERE user_id=$1 AND balance >= $2 RETURNING balance',
      [req.talkzyUser.id, price]
    );
    if (!debit.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Not enough coins in your TALKZY wallet.' });
    }
    await client.query(
      'INSERT INTO public.talkzy_prop_purchases(user_id,product_id,request_key,amount) VALUES($1,$2,$3,$4)',
      [req.talkzyUser.id, productId, requestKey, price]
    );
    await client.query(
      `INSERT INTO public.talkzy_user_props(user_id,product_id,quantity)
       VALUES($1,$2,1) ON CONFLICT(user_id,product_id)
       DO UPDATE SET quantity=public.talkzy_user_props.quantity+1,updated_at=now()`,
      [req.talkzyUser.id, productId]
    );
    await client.query(
      `INSERT INTO public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
       VALUES($1,$2,$3,'prop_purchase',$4,$5)`,
      [req.talkzyUser.id, -price, Number(debit.rows[0].balance), requestKey, 'Prop Store purchase: '+product.rows[0].name]
    );
    const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
      (e.product_id IS NOT NULL) AS is_equipped
      FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
      WHERE p.user_id=$1`, [req.talkzyUser.id]);
    await client.query('COMMIT');
    res.set('Cache-Control','no-store').json({ purchased:true, balance:Number(debit.rows[0].balance), inventory:inventory.rows });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Prop Store purchase error:', error.message);
    res.status(503).json({ error: 'Purchase could not be completed. No successful purchase was recorded.' });
  } finally {
    client.release();
  }
});

app.post('/api/props/equip', userAuth, async (req, res) => {
  const productId = String(req.body?.productId || '').trim();
  const enabled = req.body?.enabled !== false;
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(productId)) {
    return res.status(400).json({ error: 'Choose a valid owned prop.' });
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    const owned = await client.query(`SELECT c.id,c.category FROM public.talkzy_user_props p
      JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      WHERE p.user_id=$1 AND p.product_id=$2 AND c.active=true FOR UPDATE`,
      [req.talkzyUser.id, productId]);
    if (!owned.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'This prop is not in your Backpack.' });
    }
    const { category } = owned.rows[0];
    if (enabled) {
      await client.query(`INSERT INTO public.talkzy_user_prop_equipment(user_id,category,product_id)
        VALUES($1,$2,$3) ON CONFLICT(user_id,category)
        DO UPDATE SET product_id=EXCLUDED.product_id,equipped_at=now()`,
        [req.talkzyUser.id, category, productId]);
    } else {
      await client.query('DELETE FROM public.talkzy_user_prop_equipment WHERE user_id=$1 AND product_id=$2',
        [req.talkzyUser.id, productId]);
    }
    const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
      (e.product_id IS NOT NULL) AS is_equipped
      FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
      WHERE p.user_id=$1 ORDER BY p.acquired_at DESC`, [req.talkzyUser.id]);
    await client.query('COMMIT');
    return res.set('Cache-Control','no-store').json({ success:true, inventory:inventory.rows });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Prop equip error:', error.message);
    return res.status(503).json({ error: 'Could not update your equipped prop.' });
  } finally { client.release(); }
});

app.get('/api/owner/props/catalog', ownerAuth, async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const result = await pool.query(
      'SELECT id,category,sub_category,name,image_url,price,active,sort_order,updated_at FROM public.talkzy_prop_catalog ORDER BY category,sort_order,name'
    );
    res.set('Cache-Control','no-store').json({
      items: result.rows.map(row => ({...row, price: row.price == null ? null : Number(row.price)}))
    });
  } catch (error) {
    console.error('Founder Prop Store catalogue read error:', error.message);
    res.status(503).json({ error: 'Could not load the Founder Prop Store catalogue.' });
  }
});

/* Founder Panel writes the shared catalogue; changes are live for all clients. */
app.put('/api/owner/props/catalog', ownerAuth, async (req, res) => {
  const items = req.body?.items;
  if (!Array.isArray(items) || items.length > 300) {
    return res.status(400).json({ error: 'Send a catalogue items array (maximum 300 props).' });
  }
  const allowedCategories = new Set(['Headwear','Mount','LUDO','Relationships','Room Chat']);
  for (const item of items) {
    if (!item || !/^[A-Za-z0-9._:-]{1,100}$/.test(String(item.id || ''))
      || !allowedCategories.has(item.category) || (item.sub_category != null && String(item.sub_category).length > 40) || !String(item.name || '').trim()
      || String(item.name).length > 100
      || (item.price !== null && item.price !== undefined && (!Number.isSafeInteger(Number(item.price)) || Number(item.price) < 0))
      || (item.image_url && (!/^https:\/\//i.test(item.image_url) || String(item.image_url).length > 2000))) {
      return res.status(400).json({ error: 'One or more prop entries contain invalid fields.' });
    }
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    for (const item of items) {
      await client.query(`INSERT INTO public.talkzy_prop_catalog(id,category,sub_category,name,image_url,price,active,sort_order,updated_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,now())
        ON CONFLICT(id) DO UPDATE SET category=EXCLUDED.category,sub_category=EXCLUDED.sub_category,name=EXCLUDED.name,image_url=EXCLUDED.image_url,
        price=EXCLUDED.price,active=EXCLUDED.active,sort_order=EXCLUDED.sort_order,updated_at=now()`,
        [item.id,item.category,item.sub_category || null,String(item.name).trim(),item.image_url || null,
         item.price === undefined ? null : item.price, item.active !== false,
         Number.isSafeInteger(Number(item.sort_order)) ? Number(item.sort_order) : 0]);
    }
    await client.query('COMMIT');
    res.set('Cache-Control','no-store').json({ saved:true, count:items.length });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Founder Prop Store catalogue save error:', error.message);
    res.status(503).json({ error: 'Could not save the Prop Store catalogue.' });
  } finally { client.release(); }
});

// Handle unexpected errors.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  // Treat malformed client JSON as a request error, not an internal server failure.
  if (error instanceof SyntaxError && error.status === 400 && Object.prototype.hasOwnProperty.call(error, 'body')) {
    return res.status(400).json({ error: 'Request body must contain valid JSON.' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }

  console.error('Unexpected server error:', error.message);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TALKZY owner backend listening on port ${PORT}`);
    startGreedyGameClockDriver();
    startThreePattiClockDriver();
    // Crash Rocket is already advanced by talkzy_game_clock_dispatcher();
    // do not start a second per-second driver for the same database clocks.
  });
}

module.exports = app;

, 'i').exec(String(channel));
  const roomMatch = new RegExp('^room-games-(' + uuid + ')

app.post('/api/realtime/broadcast', userAuth, async (req, res) => {
  try {
    const channel = String(req.body?.channel || '').slice(0, 120);
    const event = String(req.body?.event || '').slice(0, 80);
    const payload = req.body?.payload && typeof req.body.payload === 'object' ? req.body.payload : {};
    if (!channel || !event || Buffer.byteLength(JSON.stringify(payload)) > 12000) {
      return res.status(400).json({ error: 'Invalid realtime event.' });
    }
    if (!(await canAccessRealtimeChannel(channel, req.talkzyUser.id))) return res.status(403).json({ error: 'Enter the room to use its game channel.' });
    await ensureTalkzyBroadcastTable();
    const result = await pool.query(
      'INSERT INTO public.talkzy_api_broadcast_events(channel,event,payload,sender_id) VALUES($1,$2,$3::jsonb,$4) RETURNING id',
      [channel, event, JSON.stringify(payload), req.talkzyUser.id]
    );
    res.json({ id: result.rows[0].id });
  } catch (error) {
    console.error('TALKZY realtime broadcast failed:', error.message);
    res.status(503).json({ error: 'Realtime event could not be sent.' });
  }
});

app.get('/api/realtime/broadcast', userAuth, async (req, res) => {
  try {
    const channel = String(req.query.channel || '').slice(0, 120);
    const afterParam = String(req.query.after || '0');
    if (!channel) return res.status(400).json({ error: 'Realtime channel is required.' });
    if (!(await canAccessRealtimeChannel(channel, req.talkzyUser.id))) return res.status(403).json({ error: 'Enter the room to use its game channel.' });
    await ensureTalkzyBroadcastTable();
    if (afterParam === 'latest') {
      const latest = await pool.query('SELECT COALESCE(MAX(id),0) AS cursor FROM public.talkzy_api_broadcast_events WHERE channel=$1', [channel]);
      return res.json({ events: [], cursor: Number(latest.rows[0]?.cursor || 0) });
    }
    const after = Math.max(0, Number(afterParam) || 0);
    const result = await pool.query(
      'SELECT id,event,payload FROM public.talkzy_api_broadcast_events WHERE channel=$1 AND id>$2 ORDER BY id ASC LIMIT 100',
      [channel, after]
    );
    const events = result.rows.map(row => ({ id: Number(row.id), event: row.event, payload: row.payload }));
    res.json({ events, cursor: events.length ? events[events.length - 1].id : after });
  } catch (error) {
    console.error('TALKZY realtime poll failed:', error.message);
    res.status(503).json({ error: 'Realtime updates are temporarily unavailable.' });
  }
});

async function getRoom(roomId) {
  const { data, error } = await db
    .from('talkzy_rooms')
    .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, closed_at, room_talkzy_id, country_name, room_level')
    .eq('id', roomId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function isRoomAdmin(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_admins')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function isRoomMember(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_members')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function isRoomVisitor(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_visitors')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .gt('last_seen_at', new Date(Date.now() - 5 * 60 * 1000).toISOString())
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

async function getRoomTouristPermissions(roomId) {
  const { data, error } = await db.from('talkzy_room_settings')
    .select('tourists_on_mic, tourists_send_text, tourists_send_pic')
    .eq('room_id', roomId).maybeSingle();
  if (error) throw error;
  return data || { tourists_on_mic: true, tourists_send_text: true, tourists_send_pic: false };
}

async function canEnterRoom(room, userId) {
  if (!room || room.status !== 'active') return false;
  return room.owner_id === userId ||
    await isRoomAdmin(room.id, userId) ||
    await isRoomMember(room.id, userId) ||
    await isRoomVisitor(room.id, userId);
}

async function canManageRoom(room, userId) {
  if (!room || room.status !== 'active') return false;
  return room.owner_id === userId || await isRoomAdmin(room.id, userId);
}

async function requireRoom(req, res) {
  const room = await getRoom(req.params.roomId);

  if (!room) {
    res.status(404).json({ error: 'Room not found.' });
    return null;
  }

  return room;
}

async function removeUserRoomMusic(roomId, userId) {
  const { data: previous, error: readError } = await db.from('talkzy_room_music_state')
    .select('queue').eq('room_id', roomId).eq('user_id', userId).maybeSingle();
  if (readError) throw readError;
  const paths = (Array.isArray(previous?.queue) ? previous.queue : [])
    .map(item => item?.object_path)
    .filter(path => typeof path === 'string' && (path.startsWith(`${userId}/${roomId}/`) || /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(path)) && !path.includes('..'));
  const { error: deleteError } = await db.from('talkzy_room_music_state')
    .delete().eq('room_id', roomId).eq('user_id', userId);
  if (deleteError) throw deleteError;
  if (paths.length) {
    const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
    if (storageError) throw storageError;
  }
}

async function clearUserRoomChat(roomId, userId) {
  const { error } = await db.from('talkzy_room_chat_clears')
    .upsert({ room_id: roomId, user_id: userId, cleared_at: new Date().toISOString() }, { onConflict: 'room_id,user_id' });
  if (error) throw error;
}


// Room Level: process a 30-day validity boundary before returning the shared room state.
app.get('/api/rooms/:roomId/level', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its level.' });
    }
    const { data, error } = await db.rpc('talkzy_room_level_process_expiry', { p_room_id: room.id });
    if (error) throw error;
    const state = Array.isArray(data) ? data[0] : data;
    res.set('Cache-Control', 'no-store').json(state || {});
  } catch (error) {
    console.error('Could not process room level:', error.message);
    res.status(500).json({ error: 'Could not load this room level.' });
  }
});

// Shared room gifts and daily IST Treasure rocket progression.
app.get('/api/rooms/:roomId/treasure', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its Treasure progress.' });
    }
    const { data, error } = await db.rpc('talkzy_room_treasure_get_state', { p_room_id: room.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Could not load room Treasure progress:', error.message);
    res.status(500).json({ error: 'Could not load this room’s Treasure progress.' });
  }
});

app.post('/api/rooms/:roomId/gifts', userAuth, roomGiftLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    if (!(await canEnterRoom(room, userId))) {
      return res.status(403).json({ error: 'Enter the room before sending a gift.' });
    }
    const giftName = String(req.body?.gift_name || '');
    const quantity = Number(req.body?.quantity);
    const recipientId = String(req.body?.recipient_id || '');
    const { data: liveGift, error: giftLookupError } = await db.from('talkzy_gift_catalog')
      .select('gift_name,active').eq('gift_name', giftName).maybeSingle();
    if (giftLookupError) throw giftLookupError;
    const allowedGifts = ['Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box'];
    if (!allowedGifts.includes(giftName) || !liveGift?.active || !Number.isInteger(quantity) || quantity < 1 || quantity > 7777 || !recipientId) {
      return res.status(400).json({ error: 'Choose a valid gift, quantity and recipient.' });
    }
    const { data, error } = await db.rpc('talkzy_room_gift_send', {
      p_room_id: room.id,
      p_user_id: userId,
      p_recipient_id: recipientId,
      p_gift_name: giftName,
      p_quantity: quantity
    });
    if (error) {
      if (/INSUFFICIENT_COINS/i.test(error.message || '')) return res.status(409).json({ error: 'Insufficient coins.' });
      if (/ROOM_UNAVAILABLE/i.test(error.message || '')) return res.status(409).json({ error: 'This room is no longer available.' });
      if (/INVALID_GIFT/i.test(error.message || '')) return res.status(400).json({ error: 'Invalid gift selection.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Could not send room gift:', error.message);
    res.status(500).json({ error: 'Could not send this gift. Your wallet was not charged.' });
  }
});

// Lucky Elephant account summary: authenticated user's main wallet and today's game winnings (IST).
app.get('/api/games/lucky-elephant/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'lucky_elephant_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Lucky Elephant wallet summary error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky Elephant account totals.' });
  }
});

// Lucky Elephant uses the same authenticated main wallet as Royal Fruit Crown.
app.get('/api/games/lucky-elephant/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_lucky_elephant_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky Elephant state error:', error.message);
    res.status(503).json({ error: 'Lucky Elephant is temporarily unavailable.' });
  }
});

// Founder-only queue for the next Lucky Elephant special result.
// The normal random-food result remains active unless the Founder queues a special result.
app.put('/api/games/lucky-elephant/special-result', ownerAuth, async (req, res) => {
  const requested = req.body?.result;
  const specialResult = requested === 'fruit_basket' ? 'Fruit Basket'
    : requested === 'chicken_biryani' ? 'Chicken Biryani'
    : requested === 'normal' ? null : undefined;
  if (specialResult === undefined) {
    return res.status(400).json({ error: 'Choose fruit_basket, chicken_biryani, or normal.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_set_next_special', {
      p_result: specialResult
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      success: true,
      queued_result: specialResult,
      cleared: specialResult === null,
      state: data || {}
    });
  } catch (error) {
    console.error('Lucky Elephant Founder special-result error:', error.message);
    res.status(503).json({ error: 'Could not update the next Lucky Elephant result.' });
  }
});

app.get('/api/games/lucky-elephant/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Lucky Elephant daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Lucky Elephant winners.' });
  }
});

app.get('/api/games/lucky-elephant/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Lucky Elephant history error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky Elephant history.' });
  }
});

app.post('/api/games/lucky-elephant/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const food = String(req.body?.food || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'].includes(food)) {
    return res.status(400).json({ error: 'Invalid food selection.' });
  }
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_place_bet', {
      p_user_id: req.talkzyUser.id, p_food: food, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky Elephant bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Jungle Kingdom uses the authenticated TALKZY main wallet and a shared global round engine.
app.get('/api/games/jungle-kingdom/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'jungle_kingdom_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Jungle Kingdom wallet summary error:', error.message);
    res.status(503).json({ error: 'Could not load your Jungle Kingdom account totals.' });
  }
});

app.get('/api/games/jungle-kingdom/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_jungle_kingdom_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_state', {
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Jungle Kingdom state error:', error.message);
    res.status(503).json({ error: 'Jungle Kingdom is temporarily unavailable.' });
  }
});

// Only the Main Owner/Founder may queue Salad or Meat for the next round.
app.put('/api/games/jungle-kingdom/special-result', ownerAuth, async (req, res) => {
  const requested = req.body?.result;
  const specialResult = requested === 'salad' ? 'Salad'
    : requested === 'meat' ? 'Meat'
    : requested === 'normal' ? null : undefined;
  if (specialResult === undefined) {
    return res.status(400).json({ error: 'Choose salad, meat, or normal.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_set_next_special', {
      p_result: specialResult
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      success: true,
      queued_result: specialResult,
      cleared: specialResult === null,
      state: data || {}
    });
  } catch (error) {
    console.error('Jungle Kingdom Founder special-result error:', error.message);
    res.status(503).json({ error: 'Could not update the next Jungle Kingdom result.' });
  }
});

app.get('/api/games/jungle-kingdom/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Jungle Kingdom daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Jungle Kingdom winners.' });
  }
});

app.get('/api/games/jungle-kingdom/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Jungle Kingdom history error:', error.message);
    res.status(503).json({ error: 'Could not load your Jungle Kingdom history.' });
  }
});

app.post('/api/games/jungle-kingdom/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const animal = String(req.body?.animal || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse'].includes(animal)) {
    return res.status(400).json({ error: 'Invalid animal selection.' });
  }
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_place_bet', {
      p_user_id: req.talkzyUser.id, p_animal: animal, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Jungle Kingdom bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Ruby Jackpot wallet summary mirrors the established wallet-summary endpoints used by the other Greedy games.
app.get('/api/games/ruby-jackpot/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'ruby_jackpot_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Ruby Jackpot wallet summary error:', error.message);
    return res.status(503).json({ error: 'Ruby Jackpot wallet summary is temporarily unavailable.' });
  }
});

// Ruby Jackpot uses global server-clock rounds and the authenticated TALKZY main wallet.
app.get('/api/games/ruby-jackpot/state', userAuth, async (req, res) => {
  try {
    // Round advancement is also driven by Neon scheduled job. A transient tick error
    // must not prevent users from reading their wallet and the current round.
    const { data: advancedRound, error: advanceError } =
      await db.rpc('talkzy_ruby_jackpot_advance_round');
    if (advanceError) console.warn('Ruby Jackpot round tick warning:', advanceError.message);

    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_state', {
      p_user_id: req.talkzyUser.id
    });
    if (!error && data) {
      return res.set('Cache-Control', 'no-store').json(data);
    }

    // Wallet display fallback: read the authenticated user's wallet and today's
    // Ruby Jackpot payouts directly, even if the combined game-state RPC fails.
    if (error) console.error('Ruby Jackpot combined state warning:', error.message);
    const userId = req.talkzyUser.id;
    const [{ data: wallet, error: walletError }, { data: ledger, error: ledgerError }] =
      await Promise.all([
        db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
        db.from('talkzy_coin_ledger').select('amount')
          .eq('user_id', userId).eq('event_type', 'ruby_jackpot_win')
          .gte('created_at', (() => {
            const indiaNow = new Date(Date.now() + 330 * 60 * 1000);
            const day = indiaNow.toISOString().slice(0, 10);
            return day + 'T00:00:00+05:30';
          })())
      ]);
    if (walletError) throw walletError;
    if (ledgerError) throw ledgerError;
    const todayWins = (ledger || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return res.set('Cache-Control', 'no-store').json({
      round: advancedRound || null,
      balance: Number(wallet?.balance || 0),
      today_wins: todayWins,
      my_bets: {},
      recent_results: []
    });
  } catch (error) {
    console.error('Ruby Jackpot state error:', error.message);
    res.status(503).json({ error: 'Ruby Jackpot wallet could not be loaded. Please retry.' });
  }
});

app.get('/api/games/ruby-jackpot/round-winners', userAuth, async (req, res) => {
  try {
    const roundId = String(req.query.round_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roundId)) {
      return res.status(400).json({ error: 'A valid round ID is required.' });
    }
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_round_winners', {
      p_round_id: roundId,
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      my_win: Number(data?.my_win || 0),
      winners: Array.isArray(data?.winners) ? data.winners : [],
      winning_symbol: data?.winning_symbol || null
    });
  } catch (error) {
    console.error('Ruby Jackpot round winners error:', error.message);
    res.status(503).json({ error: 'Could not load this round’s winners.' });
  }
});

app.get('/api/games/ruby-jackpot/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_daily_top_winners', { p_limit: 30 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Ruby Jackpot daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Ruby Jackpot winners.' });
  }
});

app.get('/api/games/ruby-jackpot/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 30, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Ruby Jackpot history error:', error.message);
    res.status(503).json({ error: 'Could not load Ruby Jackpot history.' });
  }
});

app.post('/api/games/ruby-jackpot/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const symbol = String(req.body?.symbol || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['🍉','🥭','77'].includes(symbol)) return res.status(400).json({ error: 'Invalid Ruby Jackpot symbol.' });
  if (![1000,5000,10000,50000,100000,250000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_place_bet', {
      p_user_id: req.talkzyUser.id, p_symbol: symbol, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Ruby Jackpot bet error:', error.message);
    res.status(503).json({ error: 'Your Ruby Jackpot bet could not be processed. Refresh and try again.' });
  }
});

// Royal Fruit Crown uses the authenticated TALKZY account and shared wallet.
app.get('/api/games/royal-fruit/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_royal_fruit_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_state_for_user', {
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal Fruit Crown state error:', error.message);
    res.status(503).json({ error: 'Royal Fruit Crown is temporarily unavailable.' });
  }
});

app.get('/api/games/royal-fruit/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_history', {
      p_user_id: req.talkzyUser.id,
      p_limit: limit,
      p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Royal Fruit Crown history error:', error.message);
    res.status(503).json({ error: 'Could not load your Royal Fruit Crown history.' });
  }
});

app.get('/api/games/royal-fruit/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Royal Fruit Crown daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Royal Fruit Crown winners.' });
  }
});

app.post('/api/games/royal-fruit/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const fruit = String(req.body?.fruit || '').trim().toLowerCase();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  const allowedFruits = ['apple','mango','orange','grapes','watermelon','cherries','pineapple','strawberry'];
  if (!allowedFruits.includes(fruit)) return res.status(400).json({ error: 'Invalid fruit selection.' });
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_place_bet', {
      p_user_id: req.talkzyUser.id,
      p_fruit: fruit,
      p_amount: amount,
      p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET_AMOUNT|INVALID_FRUIT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal Fruit Crown bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Divine Jackpot uses the authenticated TALKZY main wallet and coin ledger.
app.get('/api/games/divine-jackpot/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_state_for_user', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Divine Jackpot state error:', error.message);
    res.status(503).json({ error: 'Divine Jackpot is temporarily unavailable.' });
  }
});

app.get('/api/games/divine-jackpot/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_history', { p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Divine Jackpot history error:', error.message);
    res.status(503).json({ error: 'Could not load your Divine Jackpot history.' });
  }
});

app.get('/api/games/divine-jackpot/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Divine Jackpot daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Divine Jackpot winners.' });
  }
});

app.post('/api/games/divine-jackpot/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (![50,100,250,500,1000].includes(amount)) return res.status(400).json({ error: 'Choose a valid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid spin request.' });
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_spin', { p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Divine Jackpot spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});
// Royal 77 uses shared one-minute slot results and the authenticated TALKZY main wallet.
app.get('/api/games/royal-77/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_royal77_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal 77 state error:', error.message);
    res.status(503).json({ error: 'Royal 77 is temporarily unavailable.' });
  }
});

app.get('/api/games/royal-77/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_royal77_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Royal 77 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Royal 77 history.' });
  }
});

app.post('/api/games/royal-77/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!Number.isSafeInteger(amount) || amount < 10 || amount > 50000 || amount % 10 !== 0) {
    return res.status(400).json({ error: 'Choose a valid bet amount.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_royal77_spin', {
      p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal 77 spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

// Billionaire 9 uses the same authenticated wallet and globally shared one-second result model as Royal 77.
app.get('/api/games/billionaire9/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Billionaire 9 state error:', error.message);
    res.status(503).json({ error: 'Billionaire 9 is temporarily unavailable.' });
  }
});

app.get('/api/games/billionaire9/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Billionaire 9 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Billionaire 9 history.' });
  }
});

app.get('/api/games/billionaire9/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data?.top_winners) ? data.top_winners : [] });
  } catch (error) {
    console.error('Billionaire 9 leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Billionaire 9 winners.' });
  }
});

app.post('/api/games/billionaire9/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const lineBet = Number(req.body?.lineBet);
  const requestKey = String(req.body?.requestKey || '');
  if (!Number.isSafeInteger(lineBet) || lineBet < 1 || lineBet > 100000) {
    return res.status(400).json({ error: 'Choose a valid line bet.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_spin', {
      p_user_id: req.talkzyUser.id, p_line_bet: lineBet, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Billionaire 9 spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

// Lucky 777 pays every winning line from its five fixed Classic Slots paylines.
app.get('/api/games/lucky-777/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky 777 state error:', error.message);
    res.status(503).json({ error: 'Lucky 777 is temporarily unavailable.' });
  }
});

app.get('/api/games/lucky-777/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Lucky 777 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky 777 history.' });
  }
});

app.post('/api/games/lucky-777/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  const allowedBets = [1000,5000,10000,50000,100000,500000,1000000,5000000];
  if (!Number.isSafeInteger(amount) || !allowedBets.includes(amount)) {
    return res.status(400).json({ error: 'Choose a valid Lucky 777 bet amount.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_spin', {
      p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky 777 spin error:', error.message);
    res.status(503).json({ error: 'Your Lucky 777 spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

app.get('/api/health', (req, res) =>
  res.set('Cache-Control', 'no-store').json({
    ok: true,
    service: 'TALKZY owner backend'
  })
);

app.get('/api/admin/security/events', ownerAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  try {
    const { data, error } = await db.from('talkzy_security_events')
      .select('id,user_id,device_hash,ip_hash,event_type,severity,route,method,http_status,metadata,created_at')
      .order('created_at', { ascending: false }).limit(limit);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Security event list failed:', error.message);
    res.status(503).json({ error: 'Could not load security events.' });
  }
});

app.get('/api/admin/security/devices', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_devices')
      .select('user_id,device_hash,first_seen_at,last_seen_at,last_ip_hash')
      .order('last_seen_at', { ascending: false }).limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ devices: data || [] });
  } catch (error) {
    console.error('Security device list failed:', error.message);
    res.status(503).json({ error: 'Could not load registered devices.' });
  }
});

app.get('/api/admin/security/blocks', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_blocks')
      .select('id,principal_type,principal_hash,reason,severity,active,evidence,created_at,expires_at,revoked_at')
      .order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ blocks: data || [] });
  } catch (error) {
    console.error('Security block list failed:', error.message);
    res.status(503).json({ error: 'Could not load security restrictions.' });
  }
});

app.post('/api/admin/security/blocks', ownerAuth, async (req, res) => {
  const principalType = String(req.body?.principalType || '');
  const identifier = String(req.body?.identifier || '').trim();
  const reason = String(req.body?.reason || '').trim();
  const permanent = req.body?.permanent === true;
  const durationMinutes = Number(req.body?.durationMinutes);
  if (!['user','device','owner'].includes(principalType) || reason.length < 8 || reason.length > 500) {
    return res.status(400).json({ error: 'Provide a valid target type and a reason between 8 and 500 characters.' });
  }
  if (principalType === 'user' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier)) {
    return res.status(400).json({ error: 'Invalid TALKZY user ID.' });
  }
  if (principalType === 'device' && !/^[a-f0-9]{64}$/i.test(identifier)) {
    return res.status(400).json({ error: 'For a device restriction, use the 64-character device_hash shown in the security devices or events list.' });
  }
  if (principalType === 'owner' && identifier.toLowerCase() !== OWNER_EMAIL) {
    return res.status(400).json({ error: 'Owner restriction target must match the configured owner account.' });
  }
  if (!permanent && (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 525600)) {
    return res.status(400).json({ error: 'Choose a temporary duration from 1 to 525600 minutes, or explicitly set permanent=true.' });
  }
  const normalizedIdentifier = principalType === 'user' || principalType === 'owner' ? identifier.toLowerCase() : identifier;
  const principalHash = principalType === 'device'
    ? normalizedIdentifier.toLowerCase()
    : securityHash(principalType + ':' + normalizedIdentifier);
  try {
    const { data, error } = await db.from('talkzy_security_blocks').insert({
      principal_type: principalType, principal_hash: principalHash, reason,
      severity: 'critical', active: true,
      evidence: { created_by: 'founder_api', enforcement: 'manual_reviewed' },
      expires_at: permanent ? null : new Date(Date.now() + durationMinutes * 60000).toISOString()
    }).select('id,principal_type,reason,severity,active,created_at,expires_at').single();
    if (error) throw error;
    await recordSecurityEvent({ type: 'founder_security_block_created', severity: 'critical',
      route: req.path, method: req.method, status: 201,
      metadata: { block_id: data.id, principal_type: principalType, permanent } });
    res.status(201).set('Cache-Control', 'no-store').json({ success: true, block: data });
  } catch (error) {
    console.error('Security block creation failed:', error.message);
    res.status(503).json({ error: 'Could not create the security restriction.' });
  }
});

app.delete('/api/admin/security/blocks/:blockId', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_blocks')
      .update({ active: false, revoked_at: new Date().toISOString(), revoked_by: OWNER_EMAIL })
      .eq('id', req.params.blockId).eq('active', true).select('id').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Active security restriction not found.' });
    await recordSecurityEvent({ type: 'founder_security_block_revoked', severity: 'high',
      route: req.path, method: req.method, status: 200, metadata: { block_id: data.id } });
    res.set('Cache-Control', 'no-store').json({ success: true });
  } catch (error) {
    console.error('Security block revocation failed:', error.message);
    res.status(503).json({ error: 'Could not revoke the security restriction.' });
  }
});


app.get('/api/config', async (req, res) => {
  try {
    const config = await readConfig();
    res.set('Cache-Control', 'no-store').json(config);
  } catch (error) {
    console.error('Could not load interface config:', error.message);
    res.status(500).json({ error: 'Could not load saved settings.' });
  }
});

app.post('/api/admin/login', loginLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const ipHash = getSecurityIpHash(req);
  try {
    if (process.env.NODE_ENV !== 'test') {
      const allowed = await checkPersistentRateLimit('owner_login_ip', ipHash, 5, 900);
      if (!allowed) {
        await recordSecurityEvent({ type: 'owner_login_rate_limit', severity: 'high',
          ipHash, route: req.path, method: req.method, status: 429 });
        return res.status(429).json({ error: 'Too many owner sign-in attempts. Wait 15 minutes and try again.' });
      }
    }
    if (!constantTimeEqual(email, OWNER_EMAIL) || !constantTimeEqual(password, OWNER_PASSWORD)) {
      if (process.env.NODE_ENV !== 'test') {
        await recordSecurityEvent({ type: 'owner_login_failed', severity: 'medium',
          ipHash, route: req.path, method: req.method, status: 401 });
      }
      return res.status(401).json({ error: 'Invalid owner email or password.' });
    }
    const token = jwt.sign({ role: 'owner' }, JWT_SECRET, {
      algorithm: 'HS256', subject: OWNER_EMAIL, issuer: 'talkzy-owner-api',
      audience: 'talkzy-owner-dashboard', expiresIn: '2h'
    });
    res.set('Cache-Control', 'no-store').json({ token, expiresIn: 7200 });
  } catch (error) {
    console.error('Owner login security check failed:', error.message);
    res.status(503).json({ error: 'Security verification is temporarily unavailable.' });
  }
});

app.put('/api/config', ownerAuth, async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Send interface settings as a JSON object.' });
  }

  try {
    const next = await readConfig();

    for (const key of Object.keys(fieldLimits)) {
      if (req.body[key] !== undefined) {
        if (typeof req.body[key] !== 'string' || req.body[key].length > fieldLimits[key]) {
          return res.status(400).json({
            error: `${key} must be text with no more than ${fieldLimits[key]} characters.`
          });
        }

        if (key === 'logoUrl' && req.body[key] !== '' &&
            !/^https:\/\/\S+$/i.test(req.body[key])) {
          return res.status(400).json({ error: 'Logo URL must start with https://.' });
        }

        next[key] = req.body[key];
      }
    }

    for (const key of colourFields) {
      if (req.body[key] !== undefined) {
        if (typeof req.body[key] !== 'string' ||
            !/^#[0-9a-fA-F]{6}$/.test(req.body[key])) {
          return res.status(400).json({
            error: `${key} must be a six-digit hex colour, such as #8B5CF6.`
          });
        }

        next[key] = req.body[key];
      }
    }

    await writeConfig(next);
    res.set('Cache-Control', 'no-store').json(next);
  } catch (error) {
    console.error('Could not save interface config:', error.message);
    res.status(500).json({
      error: 'Could not save settings. Check the Neon database connection.'
    });
  }
});

// List active public rooms. Locked rooms are never listed here.
// Official TALKZY events are published by the platform owner and read by signed-in users.
// Live Founder-managed gift catalogue. Prices remain governed by the existing transactional RPC rules.
app.get('/api/gifts/catalog', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_gift_catalog')
      .select('gift_key,gift_name,category,image_url,room_price,moment_price,active,sort_order')
      .eq('active', true).order('sort_order', { ascending: true });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not load live gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not load gifts.' });
  }
});

app.get('/api/owner/gifts/catalog', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_gift_catalog')
      .select('*').order('sort_order', { ascending: true });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not load Founder gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not load gift management data.' });
  }
});

app.put('/api/owner/gifts/catalog', ownerAuth, async (req, res) => {
  const items = Array.isArray(req.body?.gifts) ? req.body.gifts : [];
  const allowed = new Set(['Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box']);
  if (!items.length || items.length > 8 || items.some((g, i) =>
    !g || !allowed.has(String(g.gift_name || '')) ||
    !['Popular','Luxury','Love','Special'].includes(String(g.category || '')) ||
    (g.image_url && !/^https:\/\//i.test(String(g.image_url))) ||
    !Number.isInteger(Number(g.sort_order ?? i)) ||
    typeof g.active !== 'boolean'
  ) || new Set(items.map(g => String(g.gift_name))).size !== items.length) {
    return res.status(400).json({ error: 'Use the existing gift names, valid categories, HTTPS image URLs, unique gifts and active flags.' });
  }
  try {
    const rows = items.map((g, i) => ({
      gift_key: String(g.gift_name).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      gift_name: String(g.gift_name),
      category: String(g.category),
      image_url: g.image_url ? String(g.image_url) : null,
      active: g.active,
      sort_order: Number(g.sort_order ?? i)
    }));
    const { data, error } = await db.from('talkzy_gift_catalog')
      .upsert(rows, { onConflict: 'gift_key' })
      .select('gift_key,gift_name,category,image_url,room_price,moment_price,active,sort_order');
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not save Founder gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not save gift catalogue.' });
  }
});

app.get('/api/events/management-access', userAuth, (req, res) => {
  const email = String(req.talkzyUser.email || '').trim().toLowerCase();
  res.set('Cache-Control', 'no-store').json({ can_manage: Boolean(OWNER_EMAIL && email === OWNER_EMAIL) });
});

app.get('/api/events/live', userAuth, async (req, res) => {
  try {
    const now = new Date().toISOString();
    const { data, error } = await db
      .from('talkzy_official_events')
      .select('id,event_name,poster_url,background_url,border_url,duration,start_at,end_at,rules,gifts,top_rewards,milestones,status,published_at,created_at')
      .eq('status', 'published')
      .gte('end_at', now)
      .order('start_at', { ascending: true })
      .limit(60);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Could not load official events:', error.message);
    res.status(500).json({ error: 'Could not load official events.' });
  }
});

app.get('/api/owner/events', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_official_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Could not load owner event list:', error.message);
    res.status(500).json({ error: 'Could not load official event management data.' });
  }
});

app.post('/api/owner/events', ownerAuth, async (req, res) => {
  const body = req.body || {};
  const eventName = String(body.event_name || '').trim();
  const posterUrl = String(body.poster_url || '').trim();
  const startAt = new Date(body.start_at);
  const endAt = new Date(body.end_at);
  const duration = body.duration === '1_month' ? '1_month' : body.duration === '7_days' ? '7_days' : null;
  const status = body.status === 'published' ? 'published' : body.status === 'draft' ? 'draft' : null;
  const validUrl = value => { try { return new URL(value).protocol === 'https:'; } catch { return false; } };
  const gifts = Array.isArray(body.gifts) ? body.gifts : [];
  const rewards = Array.isArray(body.top_rewards) ? body.top_rewards : [];
  const milestones = Array.isArray(body.milestones) ? body.milestones : [];
  if (!eventName || eventName.length > 120 || !validUrl(posterUrl) ||
      !Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt ||
      !duration || !status || gifts.length !== 3 || rewards.length !== 3 ||
      gifts.some(g => !g || !String(g.name || '').trim() || !validUrl(String(g.image_url || '')) || !Number.isSafeInteger(Number(g.coin_value)) || Number(g.coin_value) < 1) ||
      rewards.some(r => !r || !String(r.description || '').trim()) ||
      milestones.some(m => !m || !Number.isSafeInteger(Number(m.target)) || Number(m.target) < 1 || !['gift','coins','vip'].includes(m.reward_type) || !String(m.reward_description || '').trim())) {
    return res.status(400).json({ error: 'Complete the event name, secure poster URL, schedule, exactly three gifts, three winner rewards, and valid milestones.' });
  }
  const optionalHttps = value => !value || validUrl(String(value));
  if (!optionalHttps(body.background_url) || !optionalHttps(body.border_url)) {
    return res.status(400).json({ error: 'Event background and border must use secure HTTPS URLs.' });
  }
  try {
    const now = new Date().toISOString();
    const payload = {
      event_name: eventName,
      poster_url: posterUrl,
      background_url: body.background_url || null,
      border_url: body.border_url || null,
      duration,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      rules: String(body.rules || '').slice(0, 12000),
      gifts: gifts.map(g => ({ name: String(g.name).trim().slice(0, 80), coin_value: Number(g.coin_value), image_url: String(g.image_url) })),
      top_rewards: rewards.map(r => ({ description: String(r.description).trim().slice(0, 500) })),
      milestones: milestones.map(m => ({ target: Number(m.target), reward_type: m.reward_type, reward_description: String(m.reward_description).trim().slice(0, 500) })),
      status,
      created_by: OWNER_EMAIL,
      published_at: status === 'published' ? now : null
    };
    const { data, error } = await db.from('talkzy_official_events').insert(payload).select('*').single();
    if (error) throw error;
    res.status(201).set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not create official event:', error.message);
    res.status(500).json({ error: 'Could not create official event.' });
  }
});

app.put('/api/owner/events/:eventId', ownerAuth, async (req, res) => {
  const id = String(req.params.eventId || '');
  const body = req.body || {};
  const eventName = String(body.event_name || '').trim();
  const startAt = new Date(body.start_at);
  const endAt = new Date(body.end_at);
  const secureUrl = value => { try { return new URL(String(value)).protocol === 'https:'; } catch { return false; } };
  const gifts = Array.isArray(body.gifts) ? body.gifts : [];
  const rewards = Array.isArray(body.top_rewards) ? body.top_rewards : [];
  const milestones = Array.isArray(body.milestones) ? body.milestones : [];
  if (!/^[0-9a-f-]{36}$/i.test(id) || !eventName || eventName.length > 120 ||
      !secureUrl(body.poster_url) || !Number.isFinite(startAt.getTime()) ||
      !Number.isFinite(endAt.getTime()) || endAt <= startAt ||
      !['7_days','1_month'].includes(body.duration) ||
      gifts.length !== 3 || rewards.length !== 3 ||
      gifts.some(g => !g || !String(g.name || '').trim() || !secureUrl(g.image_url) ||
        !Number.isSafeInteger(Number(g.coin_value)) || Number(g.coin_value) < 1) ||
      rewards.some(r => !String(r?.description || '').trim()) ||
      milestones.some(m => !m || !Number.isSafeInteger(Number(m.target)) ||
        Number(m.target) < 1 || !['gift','coins','vip'].includes(m.reward_type) ||
        !String(m.reward_description || '').trim())) {
    return res.status(400).json({ error: 'Complete all required event details, three gifts, three winner rewards and valid milestones.' });
  }
  if ((body.background_url && !secureUrl(body.background_url)) || (body.border_url && !secureUrl(body.border_url))) {
    return res.status(400).json({ error: 'Event background and border must use HTTPS URLs.' });
  }
  try {
    const { data, error } = await db.from('talkzy_official_events').update({
      event_name: eventName, poster_url: String(body.poster_url),
      background_url: body.background_url || null, border_url: body.border_url || null,
      duration: body.duration, start_at: startAt.toISOString(), end_at: endAt.toISOString(),
      rules: String(body.rules || '').slice(0, 12000),
      gifts: gifts.map(g => ({ name: String(g.name).trim().slice(0,80), coin_value: Number(g.coin_value), image_url: String(g.image_url) })),
      top_rewards: rewards.map(r => ({ description: String(r.description).trim().slice(0,500) })),
      milestones: milestones.map(m => ({ target: Number(m.target), reward_type: m.reward_type, reward_description: String(m.reward_description).trim().slice(0,500) })),
      updated_at: new Date().toISOString()
    }).eq('id', id).select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Event not found.' });
    res.set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not edit official event:', error.message);
    res.status(500).json({ error: 'Could not update official event.' });
  }
});

app.patch('/api/owner/events/:eventId/status', ownerAuth, async (req, res) => {
  const status = ['draft','published','cancelled'].includes(req.body?.status) ? req.body.status : null;
  if (!status || !/^[0-9a-f-]{36}$/i.test(String(req.params.eventId || ''))) {
    return res.status(400).json({ error: 'Choose a valid event and status.' });
  }
  try {
    const patch = { status, updated_at: new Date().toISOString(), published_at: status === 'published' ? new Date().toISOString() : null };
    const { data, error } = await db.from('talkzy_official_events')
      .update(patch).eq('id', req.params.eventId).select('id,status,published_at,updated_at').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Event not found.' });
    res.set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not update official event status:', error.message);
    res.status(500).json({ error: 'Could not update official event status.' });
  }
});

app.get('/api/discover/big-wins', userAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_greedy_win_announcements')
      .select('id, winner_name, winner_avatar_url, game_key, game_name, game_symbol, win_amount, created_at')
      .order('created_at', { ascending: false })
      .limit(24);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: data || [] });
  } catch (error) {
    console.error('Could not load Discover big-win history:', error.message);
    res.status(500).json({ error: 'Could not load verified big-win history.' });
  }
});

app.get('/api/discover/activities', userAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_room_activities')
      .select('id, room_id, title, description, poster_url, starts_at, ends_at, published_at, created_at, room:talkzy_rooms(id, owner_id, room_name, room_dp_url, room_type, status)')
      .in('status', ['published', 'completed'])
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(60);
    if (error) throw error;
    const activities = (data || []).filter(item => item.room && item.room.status === 'active' && item.room.room_type === 'public');
    res.set('Cache-Control', 'no-store').json({ activities });
  } catch (error) {
    console.error('Could not load Discover activities:', error.message);
    res.status(500).json({ error: 'Could not load Discover activities.' });
  }
});

app.post('/api/events', userAuth, async (req, res) => {
  try {
    const email = String(req.talkzyUser.email || '').trim().toLowerCase();
    if (!OWNER_EMAIL || email !== OWNER_EMAIL) return res.status(403).json({ error: 'Only the TALKZY official management account can publish events.' });
    const body = req.body || {};
    const eventName = String(body.event_name || '').trim();
    const startAt = new Date(body.start_at);
    const endAt = new Date(body.end_at);
    if (!eventName || eventName.length > 120) return res.status(400).json({ error: 'Enter a valid event name.' });
    if (!body.poster_url || !body.background_url || !body.border_url) return res.status(400).json({ error: 'Upload the event poster, background and border.' });
    if (!Number.isFinite(startAt.getTime()) || startAt.getTime() <= Date.now()) return res.status(400).json({ error: 'Event start time must be in the future.' });
    if (!Number.isFinite(endAt.getTime()) || endAt <= startAt) return res.status(400).json({ error: 'Event end time is invalid.' });
    if (!Array.isArray(body.gifts) || body.gifts.length !== 3 || body.gifts.some(g => !g.name || !g.image_url || !Number.isFinite(Number(g.coin_value)) || Number(g.coin_value) <= 0)) return res.status(400).json({ error: 'Complete all three event gifts.' });
    if (!Array.isArray(body.top_rewards) || body.top_rewards.length !== 3 || body.top_rewards.some(r => !String(r.description || '').trim())) return res.status(400).json({ error: 'Complete the top three event rewards.' });
    const { data, error } = await db.from('talkzy_official_events').insert({
      event_name: eventName, poster_url: String(body.poster_url), background_url: String(body.background_url),
      border_url: String(body.border_url), duration: body.duration === '1_month' ? '1_month' : '7_days',
      start_at: startAt.toISOString(), end_at: endAt.toISOString(), rules: String(body.rules || '').slice(0, 5000),
      gifts: body.gifts, top_rewards: body.top_rewards, milestones: Array.isArray(body.milestones) ? body.milestones : [],
      status: 'published', created_by: req.talkzyUser.id, published_at: new Date().toISOString()
    }).select('id,event_name,poster_url,start_at,end_at,status').single();
    if (error) throw error;
    res.status(201).json({ event: data });
  } catch (error) {
    console.error('Could not publish official event:', error.message);
    res.status(500).json({ error: 'Could not publish the official event.' });
  }
});

app.get('/api/rooms/hourly-top', userAuth, async (req, res) => {
  try {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data, error } = await db
      .from('talkzy_room_visit_events')
      .select('room_id, user_id, entered_at, room:talkzy_rooms(id, owner_id, room_name, description, room_dp_url, room_type, status, room_talkzy_id, country_name)')
      .gte('entered_at', since)
      .order('entered_at', { ascending: false })
      .range(0, 9999);
    if (error) throw error;
    const grouped = new Map();
    for (const visit of data || []) {
      const room = visit.room;
      if (!room || room.status !== 'active' || room.room_type !== 'public') continue;
      if (!grouped.has(room.id)) grouped.set(room.id, { ...room, hourly_visitors: 0, hourly_visits: 0, _users: new Set() });
      const item = grouped.get(room.id);
      item.hourly_visits += 1;
      item._users.add(visit.user_id);
    }
    const rooms = Array.from(grouped.values())
      .map(({ _users, ...room }) => ({ ...room, hourly_visitors: _users.size }))
      .sort((a, b) => b.hourly_visitors - a.hourly_visitors || b.hourly_visits - a.hourly_visits)
      .slice(0, 8);
    res.set('Cache-Control', 'no-store').json({ rooms, window_minutes: 60 });
  } catch (error) {
    console.error('Could not load hourly top rooms:', error.message);
    res.status(500).json({ error: 'Could not load hourly top rooms.' });
  }
});

app.get('/api/rooms', async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .eq('status', 'active')
      .eq('room_type', 'public')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    const roomRows = data || [];
    let activeCounts = new Map();
    if (roomRows.length) {
      const { data: presence, error: presenceError } = await db
        .from('talkzy_room_presence')
        .select('room_id,user_id')
        .in('room_id', roomRows.map(room => room.id))
        .gte('last_seen_at', new Date(Date.now() - 2 * 60 * 1000).toISOString())
        .range(0, 9999);
      if (presenceError) throw presenceError;
      activeCounts = new Map();
      for (const person of presence || []) {
        activeCounts.set(person.room_id, (activeCounts.get(person.room_id) || 0) + 1);
      }
    }

    res.set('Cache-Control', 'no-store').json({
      rooms: roomRows.map(room => ({ ...room, active_users: activeCounts.get(room.id) || 0 })),
      count: roomRows.length
    });
  } catch (error) {
    console.error('Could not load public rooms:', error.message);
    res.status(500).json({ error: 'Could not load public rooms.' });
  }
});

// =========================================
// GET MY ROOMS (PUBLIC + LOCKED)
// =========================================

app.get('/api/rooms/mine', userAuth, async (req, res) => {
  try {
    // Fetch the owner's room history once. Active rooms are displayed in Mine,
    // while any historical room keeps the one-time creation restriction in place.
    const { data: ownedRooms, error } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .eq('owner_id', req.talkzyUser.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const allOwnedRooms = ownedRooms || [];
    const activeRooms = allOwnedRooms.filter(room => room.status === 'active');

    res.set('Cache-Control', 'no-store').json({
      rooms: activeRooms,
      count: activeRooms.length,
      hasEverCreatedRoom: allOwnedRooms.length > 0
    });
  } catch (error) {
    console.error('Could not load owner rooms:', error.message);
    res.status(500).json({
      error: 'Could not load your rooms.'
    });
  }
});


// Create a new public room.

// Create a new room — public or locked.
// Each user can create only one room ever.

app.post('/api/rooms', userAuth, roomCreateLimiter, async (req, res) => {
  const roomName = String(req.body?.roomName || '').trim();
  const description = String(req.body?.description || '').trim();
  const roomDpUrl = String(req.body?.roomDpUrl || '').trim();
  const roomType = String(req.body?.roomType || 'public');
  const password = String(req.body?.password || '');

  if (roomName.length < 3 || roomName.length > 40) return res.status(400).json({ error: 'Room name must be between 3 and 40 characters.' });
  if (description.length > 200) return res.status(400).json({ error: 'Description cannot exceed 200 characters.' });
  if (!['public', 'locked'].includes(roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
  if (roomType === 'locked' && !password.trim()) return res.status(400).json({ error: 'A password is required for a locked room.' });
  if (roomType === 'locked' && (password.length < 4 || password.length > 64)) return res.status(400).json({ error: 'Room password must be between 4 and 64 characters.' });
  if (roomDpUrl.length > 1000) return res.status(400).json({ error: 'Room picture URL is too long.' });
  if (roomDpUrl) {
    try {
      const parsedUrl = new URL(roomDpUrl);
      if (parsedUrl.protocol !== 'https:') throw new Error('HTTPS required');
    } catch {
      return res.status(400).json({ error: 'Room picture must be a valid HTTPS URL.' });
    }
  }

  try {
    const passwordHash = roomType === 'locked' ? await makePasswordHash(password) : null;
    const { data, error } = await db.rpc('talkzy_create_room_atomic', {
      p_owner_id: req.talkzyUser.id,
      p_room_name: roomName,
      p_description: description,
      p_room_type: roomType,
      p_room_dp_url: roomDpUrl || null,
      p_password_hash: passwordHash
    });
    if (error) {
      if (error.code === '23505' || /one room|unique/i.test(error.message || '')) {
        return res.status(409).json({ error: 'You have already created a room. Each user can create only one room ever.' });
      }
      if (/Room name|description|room type|password/i.test(error.message || '')) return res.status(400).json({ error: error.message });
      throw error;
    }
    return res.status(201).json({ room: data?.room || null });
  } catch (error) {
    console.error('Room creation failed:', error.message);
    return res.status(500).json({ error: 'Could not create room.' });
  }
});

// ENTER A PUBLIC/LOCKED ROOM AS A VISITOR WITHOUT CREATING MEMBERSHIP
app.post('/api/rooms/:roomId/visit', userAuth, roomEntryLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    let verifiedPasswordHash = null;
    const isPrivilegedMember = room.owner_id === userId || await isRoomAdmin(room.id, userId) || await isRoomMember(room.id, userId);
    if (room.room_type === 'locked' && !isPrivilegedMember) {
      const password = String(req.body?.password || '');
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      if (!data || !await checkPassword(password, data.password_hash)) return res.status(403).json({ error: 'Incorrect room password.' });
      verifiedPasswordHash = data.password_hash;
    }
    const { data, error } = await db.rpc('talkzy_visit_room_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_verified_password_hash: verifiedPasswordHash
    });
    if (error) {
      if (/user_kicked/i.test(error.message || '')) return res.status(403).json({ error: 'You are on this room’s Kick List.' });
      if (/locked_room_password_required/i.test(error.message || '')) return res.status(403).json({ error: 'Incorrect room password.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const { error: visitEventError } = await db.from('talkzy_room_visit_events')
      .insert({ room_id: room.id, user_id: userId });
    if (visitEventError) console.error('Could not record hourly room visit:', visitEventError.message);
    res.set('Cache-Control', 'no-store').json(data || { visited: true, mode: 'tourist', roomId: room.id });
  } catch (error) {
    console.error('Could not enter room as tourist:', error.message);
    res.status(500).json({ error: 'Could not enter this room as a tourist.' });
  }
});

app.post('/api/rooms/:roomId/visit/ping', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_room_visitor_ping_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id
    });
    if (error) {
      if (/VISIT_EXPIRED|USER_KICKED|42501/i.test(error.message || '')) return res.status(403).json({ error: 'Your tourist visit has expired. Re-enter the room.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { active: true });
  } catch (error) {
    console.error('Could not refresh tourist visit:', error.message);
    res.status(500).json({ error: 'Could not refresh your room visit.' });
  }
});

app.post('/api/rooms/:roomId/leave-visit', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id, p_user_id: userId, p_remove_membership: false
    });
    if (error) {
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'Your room visit has already expired.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    const paths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (paths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
      if (storageError) console.error('Tourist exit music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not leave tourist visit:', error.message);
    res.status(500).json({ error: 'Could not leave this room.' });
  }
});

// Start a fresh private room-chat session on every entry. This also handles
// force-closed or reinstalled apps whose previous leave request never ran.
app.post('/api/rooms/:roomId/chat-session/start', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!await canEnterRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Enter the room first.' });
    const clearedAt = new Date().toISOString();
    const { error } = await db.from('talkzy_room_chat_clears').upsert({
      room_id: room.id, user_id: req.talkzyUser.id, cleared_at: clearedAt
    }, { onConflict: 'room_id,user_id' });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ clearedAt });
  } catch (error) {
    console.error('Could not start room chat session:', error.message);
    res.status(500).json({ error: 'Could not start room chat.' });
  }
});

app.get('/api/rooms/:roomId/messages', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!await canEnterRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Enter the room first.' });
    const { data: clearMarker, error: markerError } = await db.from('talkzy_room_chat_clears')
      .select('cleared_at').eq('room_id', room.id).eq('user_id', req.talkzyUser.id).maybeSingle();
    if (markerError) throw markerError;
    let messageQuery = db.from('talkzy_room_messages')
      .select('id, sender_id, message_type, message_text, image_url, created_at')
      .eq('room_id', room.id).order('created_at', { ascending: false }).limit(100);
    if (clearMarker?.cleared_at) messageQuery = messageQuery.gt('created_at', clearMarker.cleared_at);
    const { data, error } = await messageQuery;
    if (error) throw error;
    const ids = [...new Set((data || []).map(m => m.sender_id))];
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, display_name, avatar_url, talkzy_id').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const latestMessagesChronological = (data || []).slice().reverse();
    const messages = await Promise.all(latestMessagesChronological.map(async m => {
      let imageUrl = m.image_url;
      if (m.message_type === 'image' && imageUrl && !/^https:\/\//i.test(imageUrl)) {
        const { data: signed, error: signError } = await db.storage.from('talkzy-room-chat').createSignedUrl(imageUrl, 3600);
        if (signError) {
          console.error('Could not sign room chat image:', signError.message);
          imageUrl = null;
        } else imageUrl = signed?.signedUrl || null;
      }
      return { ...m, image_url: imageUrl, sender: (profiles || []).find(p => p.id === m.sender_id) || null };
    }));
    res.set('Cache-Control', 'no-store').json({
      messages,
      // Return the persisted per-user cutoff so clients can enforce it too,
      // even if local storage was cleared or an older request races a re-entry.
      clearedAt: clearMarker?.cleared_at || null
    });
  } catch (error) {
    console.error('Could not load room messages:', error.message);
    res.status(500).json({ error: 'Could not load room messages.' });
  }
});

app.delete('/api/rooms/:roomId/messages', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_clear_room_messages_atomic', {
      p_room_id: room.id,
      p_actor_id: req.talkzyUser.id
    });
    if (error) {
      if (/ONLY_ROOM_OWNER_OR_ADMIN|42501/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Only the room owner or an admin can clear room chat.' });
      }
      if (/ROOM_CLOSED|55000/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND|P0002/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }

    // Keep a visible audit notice with the actor's display name after the clear.
    // The INSERT realtime event makes every participant refresh and see who cleared it.
    const { data: actorProfile, error: actorProfileError } = await db
      .from('talkzy_profiles').select('display_name').eq('id', req.talkzyUser.id).maybeSingle();
    if (actorProfileError) throw actorProfileError;
    const actorName = String(actorProfile?.display_name || 'User').trim();
    const { error: noticeError } = await db.from('talkzy_room_messages').insert({
      room_id: room.id,
      sender_id: req.talkzyUser.id,
      message_type: 'text',
      message_text: `${actorName} Cleared the room message`
    });
    if (noticeError) throw noticeError;

    const privateImagePaths = [];
    const legacyPublicImagePaths = [];
    for (const item of Array.isArray(data?.images) ? data.images : []) {
      const stored = String(item?.image_url || '');
      const senderId = String(item?.sender_id || '');
      if (stored && !/^https:\/\//i.test(stored) &&
          stored.startsWith(`${senderId}/rooms/${room.id}/messages/`) &&
          !stored.includes('..')) {
        privateImagePaths.push(stored);
        continue;
      }
      const publicPrefix = '/storage/v1/object/public/talkzy-rooms/';
      const index = stored.indexOf(publicPrefix);
      if (index >= 0) {
        try {
          const legacyPath = decodeURIComponent(stored.slice(index + publicPrefix.length).split('?')[0]);
          if (legacyPath.includes(`/rooms/${room.id}/messages/`) && !legacyPath.includes('..')) {
            legacyPublicImagePaths.push(legacyPath);
          }
        } catch {}
      }
    }
    if (privateImagePaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-chat').remove(privateImagePaths);
      if (storageError) console.error('Could not remove private room chat images:', storageError.message);
    }
    if (legacyPublicImagePaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-rooms').remove(legacyPublicImagePaths);
      if (storageError) console.error('Could not remove legacy room chat images:', storageError.message);
    }

    res.set('Cache-Control', 'no-store').json({
      cleared: true,
      deletedCount: Number(data?.deleted_count || 0)
    });
  } catch (error) {
    console.error('Could not clear room chat:', error.message);
    res.status(500).json({ error: 'Could not clear room chat.' });
  }
});

// Room-scoped chat moderation. Owner and current room admins can ban/unban
// members or active visitors without removing their room membership or mic access.
app.post('/api/rooms/:roomId/chat-bans/:targetUserId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const actorId = req.talkzyUser.id;
    const targetId = String(req.params.targetUserId || '');
    if (!await canManageRoom(room, actorId)) return res.status(403).json({ error: 'Only the room owner or a current admin can chat-ban users.' });
    if (!targetId || targetId === room.owner_id || targetId === actorId || await isRoomAdmin(room.id, targetId)) {
      return res.status(400).json({ error: 'The room owner and administrators cannot be chat-banned.' });
    }
    const [member, visitor] = await Promise.all([
      db.from('talkzy_room_members').select('user_id').eq('room_id', room.id).eq('user_id', targetId).maybeSingle(),
      db.from('talkzy_room_visitors').select('user_id').eq('room_id', room.id).eq('user_id', targetId)
        .gt('last_seen_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()).maybeSingle()
    ]);
    if (member.error) throw member.error;
    if (visitor.error) throw visitor.error;
    if (!member.data && !visitor.data) return res.status(404).json({ error: 'This user is not a current room member or visitor.' });
    const { error } = await db.from('talkzy_room_chat_bans').upsert({
      room_id: room.id, user_id: targetId, banned_by: actorId, created_at: new Date().toISOString()
    }, { onConflict: 'room_id,user_id' });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ banned: true, userId: targetId });
  } catch (error) {
    console.error('Could not chat-ban room user:', error.message);
    res.status(500).json({ error: 'Could not chat-ban this user.' });
  }
});

app.delete('/api/rooms/:roomId/chat-bans/:targetUserId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!await canManageRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Only the room owner or a current admin can remove chat bans.' });
    const { error } = await db.from('talkzy_room_chat_bans').delete()
      .eq('room_id', room.id).eq('user_id', req.params.targetUserId);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ banned: false, userId: req.params.targetUserId });
  } catch (error) {
    console.error('Could not remove room chat ban:', error.message);
    res.status(500).json({ error: 'Could not remove this chat ban.' });
  }
});

app.post('/api/rooms/:roomId/messages', userAuth, roomMessageLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const type = req.body?.type;
    if (!['text', 'image'].includes(type)) return res.status(400).json({ error: 'Message type must be text or image.' });
    const messageText = type === 'text' ? String(req.body?.text || '').trim() : '';
    const imagePath = type === 'image' ? String(req.body?.imagePath || '').trim() : null;
    if (type === 'text' && (!messageText || messageText.length > 1000)) return res.status(400).json({ error: 'Text must be 1–1000 characters.' });
    const appwriteMediaUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(imagePath || '');
    if (type === 'image' && (!imagePath || (!imagePath.startsWith(`${userId}/rooms/${room.id}/messages/`) && !appwriteMediaUrl) || imagePath.includes('..') || imagePath.length > 1200)) {
      return res.status(400).json({ error: 'A valid TALKZY media URL is required.' });
    }
    const { data, error } = await db.rpc('talkzy_send_room_message_atomic', {
      p_room_id: room.id, p_user_id: userId, p_message_type: type,
      p_message_text: messageText, p_image_path: imagePath
    });
    if (error) {
      if (/NOT_IN_ROOM/.test(error.message || '')) return res.status(403).json({ error: 'Enter the room first.' });
      if (/CHAT_BANNED/.test(error.message || '')) return res.status(403).json({ error: 'You are chat-banned in this room. You can still stay in the room and use voice features.' });
      if (/TOURIST_TEXT_DISABLED/.test(error.message || '')) return res.status(403).json({ error: 'The room owner has disabled text messages for tourists.' });
      if (/TOURIST_IMAGE_DISABLED/.test(error.message || '')) return res.status(403).json({ error: 'The room owner has disabled picture sharing for tourists.' });
      if (/ROOM_CLOSED/.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/INVALID_MESSAGE|INVALID_IMAGE_PATH/.test(error.message || '')) return res.status(400).json({ error: 'The message content or image path is invalid.' });
      throw error;
    }
    let message = data;
    if (type === 'image' && data?.image_url) {
      const { data: signed, error: signError } = await db.storage.from('talkzy-room-chat').createSignedUrl(data.image_url, 3600);
      if (!signError) message = { ...data, image_url: signed?.signedUrl || null };
      else console.error('Could not sign newly sent room chat image:', signError.message);
    }
    res.status(201).json({ message });
  } catch (error) {
    console.error('Could not send room message:', error.message);
    res.status(500).json({ error: 'Could not send room message.' });
  }
});

app.post('/api/rooms/:roomId/join', userAuth, roomEntryLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    let passwordVerified = false;
    const isPrivilegedMember = room.owner_id === userId || await isRoomAdmin(room.id, userId) || await isRoomMember(room.id, userId);
    if (room.room_type === 'locked' && !isPrivilegedMember) {
      const password = String(req.body?.password || '');
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      passwordVerified = Boolean(data) && await checkPassword(password, data.password_hash);
      if (!passwordVerified) return res.status(403).json({ error: 'Incorrect room password.' });
    }
    const { data, error } = await db.rpc('talkzy_join_room_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_password_verified: passwordVerified
    });
    if (error) {
      if (/user_kicked/i.test(error.message || '')) return res.status(403).json({ error: 'You are on this room’s kick list and cannot rejoin.' });
      if (/locked_room_password_required/i.test(error.message || '')) return res.status(403).json({ error: 'Incorrect room password.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { joined: true, roomId: room.id, mode: 'member' });
  } catch (error) {
    console.error('Could not join room:', error.message);
    res.status(500).json({ error: 'Could not join this room.' });
  }
});

// =========================================
// GET MY JOINED ROOMS
// =========================================

app.get('/api/rooms/joined', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;

    // Find rooms this user has joined.
    const [membershipResult, adminResult] = await Promise.all([
      db.from('talkzy_room_members').select('room_id').eq('user_id', userId),
      db.from('talkzy_room_admins').select('room_id').eq('user_id', userId)
    ]);

    if (membershipResult.error) throw membershipResult.error;
    if (adminResult.error) throw adminResult.error;

    const roomIds = [...new Set([
      ...(membershipResult.data || []).map(item => item.room_id),
      ...(adminResult.data || []).map(item => item.room_id)
    ])];

    if (roomIds.length === 0) {
      return res.json({
        rooms: [],
        count: 0
      });
    }

    // Get the active rooms from those memberships.
    const { data: rooms, error: roomError } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .in('id', roomIds)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (roomError) throw roomError;

    return res.json({
      rooms: rooms || [],
      count: rooms?.length || 0
    });

  } catch (error) {
    console.error('Could not load joined rooms:', error.message);

    return res.status(500).json({
      error: 'Could not load joined rooms.'
    });
  }
});

 // =========================================
 // GET MY FOLLOWED ROOMS
 // =========================================

app.get('/api/rooms/followed', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;

    const { data: follows, error: followError } = await db
      .from('talkzy_room_follows')
      .select('room_id')
      .eq('user_id', userId);

    if (followError) throw followError;

    const roomIds = (follows || []).map(item => item.room_id);

    if (roomIds.length === 0) {
      return res.json({ rooms: [], count: 0 });
    }

    const { data: rooms, error: roomError } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .in('id', roomIds)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (roomError) throw roomError;

    return res.json({
      rooms: rooms || [],
      count: rooms?.length || 0
    });

  } catch (error) {
    console.error('Could not load followed rooms:', error.message);
    return res.status(500).json({
      error: 'Could not load followed rooms.'
    });
  }
});


// Return the signed-in user's independent membership and follow state for a room.
app.get('/api/rooms/:roomId/relationship', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const [isMember, isAdmin, followResult] = await Promise.all([
      isRoomMember(room.id, userId),
      isRoomAdmin(room.id, userId),
      db.from('talkzy_room_follows').select('room_id')
        .eq('room_id', room.id).eq('user_id', userId).maybeSingle()
    ]);
    if (followResult.error) throw followResult.error;
    res.set('Cache-Control', 'no-store').json({
      isOwner: room.owner_id === userId,
      isMember: isMember || isAdmin,
      isAdmin,
      isFollowing: Boolean(followResult.data)
    });
  } catch (error) {
    console.error('Could not load room relationship:', error.message);
    res.status(500).json({ error: 'Could not load room relationship.' });
  }
});

// =========================================
// FOLLOW A ROOM
// =========================================

app.post('/api/rooms/:roomId/follow', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const { error } = await db
      .from('talkzy_room_follows')
      .upsert(
        {
          user_id: req.talkzyUser.id,
          room_id: room.id
        },
        {
          onConflict: 'user_id,room_id',
          ignoreDuplicates: true
        }
      );

    if (error) throw error;

    return res.json({ followed: true, roomId: room.id });

  } catch (error) {
    console.error('Could not follow room:', error.message);
    return res.status(500).json({
      error: 'Could not follow this room.'
    });
  }
});


// =========================================
// UNFOLLOW A ROOM
// =========================================

app.delete('/api/rooms/:roomId/follow', userAuth, async (req, res) => {
  try {
    const { error } = await db
      .from('talkzy_room_follows')
      .delete()
      .eq('user_id', req.talkzyUser.id)
      .eq('room_id', req.params.roomId);

    if (error) throw error;

    return res.json({ followed: false });

  } catch (error) {
    console.error('Could not unfollow room:', error.message);
    return res.status(500).json({
      error: 'Could not unfollow this room.'
    });
  }
});




// Leave a room. Room owners cannot leave their own room.
app.post('/api/rooms/:roomId/leave', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id === req.talkzyUser.id) return res.status(403).json({ error: 'Room owners cannot leave their own room.' });
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id, p_user_id: userId, p_remove_membership: true
    });
    if (error) {
      if (/room_owner_cannot_leave/i.test(error.message || '')) return res.status(403).json({ error: 'Room owners cannot leave their own room.' });
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'You are not a member of this room.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room leave music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, roomId: room.id, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not leave room:', error.message);
    res.status(500).json({ error: 'Could not leave this room.' });
  }
});

// =========================================
// CLOSE ROOM — MAIN OWNER ONLY
// =========================================

app.post('/api/rooms/:roomId/close', ownerAuth, async (req, res) => {
  const roomId = req.params.roomId;
  try {
    const { data, error } = await db.rpc('talkzy_close_room_atomic', { p_room_id: roomId });
    if (error) {
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.includes(`/${roomId}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room closure music-file cleanup:', storageError.message);
    }
    res.json({ closed: true, roomId, alreadyClosed: data?.already_closed === true });
  } catch (error) {
    console.error('Could not close room:', error.message);
    res.status(500).json({ error: 'Could not close room.' });
  }
});

// Change a room between public and locked. Only the owner can change this.
app.patch('/api/rooms/:roomId/type', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room owner can change room privacy.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const roomType = String(req.body?.roomType || '');
    const password = String(req.body?.password || '');
    if (!['public', 'locked'].includes(roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
    let passwordHash = null;
    const writePassword = roomType === 'locked';
    if (writePassword) {
      if (password.trim().length < 4 || password.length > 64) return res.status(400).json({ error: 'A new locked-room password must be 4 to 64 characters.' });
      passwordHash = await makePasswordHash(password);
    }
    const { data, error } = await db.rpc('talkzy_update_room_settings_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_room_patch: { room_type: roomType },
      p_approval: {},
      p_write_password: writePassword,
      p_password_hash: passwordHash,
      p_delete_password: roomType === 'public'
    });
    if (error) {
      if (/42501/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can change room privacy.' });
      if (/55000/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json({ room: data?.room || null });
  } catch (error) {
    console.error('Could not change room privacy:', error.message);
    res.status(500).json({ error: 'Could not change room privacy.' });
  }
});

// Add a room admin. The target user must already be a room member.
app.post('/api/rooms/:roomId/admins', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const targetId = String(req.body?.userId || '').trim();
    if (!targetId) return res.status(400).json({ error: 'Enter a valid member user ID.' });
    const { data, error } = await db.rpc('talkzy_add_room_admin_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: targetId
    });
    if (error) {
      if (/42501|Only the original room creator/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can appoint admins.' });
      if (/current room member/i.test(error.message || '')) return res.status(400).json({ error: 'That user must join the room before becoming an admin.' });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.status(201).json({ adminAdded: true, userId: targetId, result: data });
  } catch (error) {
    console.error('Could not add room admin:', error.message);
    res.status(500).json({ error: 'Could not add this room admin.' });
  }
});

// Remove a room admin. Only the owner can do this.
app.delete('/api/rooms/:roomId/admins/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_remove_room_admin_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: req.params.userId
    });
    if (error) {
      if (/42501|Only the original room creator/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can remove room admins.' });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.json({ adminRemoved: true, result: data });
  } catch (error) {
    console.error('Could not remove room admin:', error.message);
    res.status(500).json({ error: 'Could not remove this room admin.' });
  }
});

// Promote a member to speaker or return them to listener. Owner/admin only.
app.patch('/api/rooms/:roomId/members/:userId/role', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const role = String(req.body?.role || '');
    if (!['listener', 'speaker'].includes(role)) return res.status(400).json({ error: 'Role must be listener or speaker.' });
    const { data, error } = await db.rpc('talkzy_set_room_member_role_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: req.params.userId, p_role: role
    });
    if (error) {
      if (/42501|Only the owner|Only a room admin/i.test(error.message || '')) return res.status(403).json({ error: 'Only the owner or a room admin can manage speakers.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/ROOM_MEMBER_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room member not found.' });
      if (/creator role cannot be changed/i.test(error.message || '')) return res.status(400).json({ error: 'The room owner role cannot be changed.' });
      throw error;
    }
    res.json(data);
  } catch (error) {
    console.error('Could not change member role:', error.message);
    res.status(500).json({ error: 'Could not change member role.' });
  }
});

// Remove a member from a room. Owner or admin only.
app.delete('/api/rooms/:roomId/members/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const actorId = req.talkzyUser.id;
    const targetId = req.params.userId;
    const { data, error } = await db.rpc('talkzy_remove_room_member_atomic', {
      p_room_id: room.id, p_actor_id: actorId, p_target_id: targetId
    });
    if (error) {
      if (/42501|Only the owner|Only the room owner/i.test(error.message || '')) return res.status(403).json({ error: error.message });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND|Room not found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/owner cannot be removed/i.test(error.message || '')) return res.status(400).json({ error: 'The room owner cannot be removed.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${targetId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Removed member music-file cleanup:', storageError.message);
    }
    res.json({ removed: true });
  } catch (error) {
    console.error('Could not remove room member:', error.message);
    res.status(500).json({ error: 'Could not remove room member.' });
  }
});

// Live room presence: active members, owner, admins and tourist visitors.
app.post('/api/rooms/:roomId/presence/ping', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_room_presence_ping_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id
    });
    if (error) {
      if (/NOT_IN_ROOM/i.test(error.message || '')) return res.status(403).json({ error: 'Enter the room to appear in its live user list.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { active: true });
  } catch (error) {
    console.error('Could not update room presence:', error.message);
    res.status(500).json({ error: 'Could not update room presence.' });
  }
});

// Personal room music streams. Each participant owns and controls only their own stream.
const roomMusicSignedUrlCache = new Map();
const ROOM_MUSIC_SIGNED_URL_TTL_MS = 50 * 60 * 1000;

async function getRoomMusicSignedUrl(objectPath) {
  const now = Date.now();
  const cached = roomMusicSignedUrlCache.get(objectPath);
  if (cached && cached.expiresAt > now + 60_000) return cached.url;

  if (/^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath)) return objectPath;
  const { data, error } = await db.storage
    .from('talkzy-room-music').createSignedUrl(objectPath, 3600);
  if (error || !data?.signedUrl) {
    if (error) throw error;
    throw new Error('Could not sign room music file.');
  }

  // Keep the in-memory cache shorter than the storage URL lifetime so clients
  // never receive URLs close to expiration during normal room polling.
  roomMusicSignedUrlCache.set(objectPath, {
    url: data.signedUrl,
    expiresAt: now + ROOM_MUSIC_SIGNED_URL_TTL_MS
  });

  if (roomMusicSignedUrlCache.size > 1000) {
    for (const [key, entry] of roomMusicSignedUrlCache) {
      if (entry.expiresAt <= now || roomMusicSignedUrlCache.size > 900) {
        roomMusicSignedUrlCache.delete(key);
      }
    }
  }
  return data.signedUrl;
}

async function buildRoomMusicState(roomId, userId) {
  const { data: rows, error } = await db.from('talkzy_room_music_state')
    .select('room_id, user_id, queue, current_index, is_playing, current_time_seconds, repeat_mode, shuffle, volume, updated_at')
    .eq('room_id', roomId);
  if (error) throw error;
  const activeRows = rows || [];
  const userIds = activeRows.map(row => row.user_id);
  let profiles = [];
  if (userIds.length) {
    const { data, error: profileError } = await db.from('talkzy_profiles')
      .select('id, display_name, avatar_url').in('id', userIds);
    if (profileError) throw profileError;
    profiles = data || [];
  }
  const profileMap = new Map(profiles.map(profile => [profile.id, profile]));
  const streams = [];
  for (const row of activeRows) {
    const queue = Array.isArray(row.queue) ? row.queue : [];
    const originalCurrentPath = queue[Number(row.current_index) || 0]?.object_path || null;
    const signedQueue = [];
    for (const item of queue) {
      const objectPath = typeof item?.object_path === 'string' ? item.object_path : '';
      const appwriteMusicUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath);
      if ((!objectPath.startsWith(`${row.user_id}/${roomId}/`) && !appwriteMusicUrl) ||
          objectPath.includes('..') || objectPath.length > 1200) continue;
      try {
        const signedUrl = await getRoomMusicSignedUrl(objectPath);
        signedQueue.push({
          title: String(item.title || 'Untitled song').slice(0, 120),
          object_path: objectPath,
          url: signedUrl
        });
      } catch (signError) {
        console.error('Skipping unavailable room music object:', signError.message || objectPath);
      }
    }
    const currentIndex = signedQueue.findIndex(item => item.object_path === originalCurrentPath);
    const hasCurrentTrack = currentIndex >= 0;
    streams.push({
      user_id: row.user_id,
      display_name: profileMap.get(row.user_id)?.display_name || 'TALKZY User',
      avatar_url: profileMap.get(row.user_id)?.avatar_url || null,
      queue: signedQueue,
      current_index: hasCurrentTrack ? currentIndex : 0,
      is_playing: Boolean(row.is_playing && hasCurrentTrack && signedQueue.length > 0),
      current_time_seconds: hasCurrentTrack ? row.current_time_seconds : 0,
      repeat_mode: row.repeat_mode || 'off',
      shuffle: Boolean(row.shuffle),
      volume: Number(row.volume ?? 0.8),
      updated_at: row.updated_at,
      is_mine: row.user_id === userId
    });
  }
  return streams;
}

app.get('/api/rooms/:roomId/music', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to hear its music streams.' });
    }
    const streams = await buildRoomMusicState(room.id, req.talkzyUser.id);
    res.set('Cache-Control', 'no-store').json({ streams });
  } catch (error) {
    console.error('Could not load room music streams:', error.message);
    res.status(500).json({ error: 'Could not load room music streams.' });
  }
});

app.put('/api/rooms/:roomId/music/me', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room before sharing music.' });
    }
    const body = req.body || {};
    const inputQueue = body.queue === undefined ? [] : body.queue;
    if (!Array.isArray(inputQueue) || inputQueue.length > 20) {
      return res.status(400).json({ error: 'Your music list can contain up to 20 songs.' });
    }
    const queue = [];
    for (const item of inputQueue) {
      const objectPath = String(item?.object_path || '');
      const title = String(item?.title || '').trim().slice(0, 120);
      const appwriteMusicUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath);
      if ((!objectPath.startsWith(`${req.talkzyUser.id}/${room.id}/`) && !appwriteMusicUrl) ||
          objectPath.includes('..') || !title || objectPath.length > 1200) {
        return res.status(400).json({ error: 'One of your music files is invalid.' });
      }
      queue.push({ object_path: objectPath, title });
    }
    const currentIndex = Number(body.current_index ?? 0);
    if (!Number.isInteger(currentIndex) || currentIndex < 0 ||
        (queue.length ? currentIndex >= queue.length : currentIndex !== 0)) {
      return res.status(400).json({ error: 'Invalid current song selection.' });
    }
    const currentTime = Number(body.current_time_seconds ?? 0);
    if (!Number.isFinite(currentTime) || currentTime < 0 || currentTime > 86400) {
      return res.status(400).json({ error: 'Invalid music playback position.' });
    }
    const volume = Number(body.volume ?? 0.8);
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
      return res.status(400).json({ error: 'Invalid music volume.' });
    }
    const musicState = {
      queue,
      current_index: currentIndex,
      is_playing: Boolean(body.is_playing) && queue.length > 0,
      current_time_seconds: currentTime,
      repeat_mode: ['off', 'one', 'all'].includes(body.repeat_mode) ? body.repeat_mode : 'off',
      shuffle: Boolean(body.shuffle),
      volume
    };
    const { error } = await db.rpc('talkzy_update_room_music_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_state: musicState
    });
    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) return res.status(403).json({ error: 'Enter the room before sharing music.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/INVALID_MUSIC/i.test(error.message || '')) return res.status(400).json({ error: 'Your music settings or playlist are invalid.' });
      throw error;
    }
    const streams = await buildRoomMusicState(room.id, req.talkzyUser.id);
    const state = streams.find(stream => stream.user_id === req.talkzyUser.id) || null;
    res.set('Cache-Control', 'no-store').json({ state });
  } catch (error) {
    console.error('Could not update personal room music:', error.message);
    res.status(500).json({ error: 'Could not update your room music.' });
  }
});

app.delete('/api/rooms/:roomId/music/me', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_delete_room_music_atomic', {
      p_room_id: room.id, p_user_id: userId
    });
    if (error) throw error;
    const paths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (paths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
      if (storageError) console.error('Could not remove stopped room music files:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ stopped: true });
  } catch (error) {
    console.error('Could not stop personal room music:', error.message);
    res.status(500).json({ error: 'Could not stop your music stream.' });
  }
});

app.get('/api/rooms/:roomId/youtube', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its YouTube player.' });
    }
    const { data, error } = await db.from('talkzy_room_youtube_state')
      .select('room_id, video_id, queue, is_playing, current_time_seconds, updated_by, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      state: data || { room_id: room.id, video_id: null, queue: [], is_playing: false, current_time_seconds: 0, updated_by: null, updated_at: null }
    });
  } catch (error) {
    console.error('Could not load shared YouTube state:', error.message);
    res.status(500).json({ error: 'Could not load the room YouTube player.' });
  }
});

app.put('/api/rooms/:roomId/youtube', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canManageRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Only the room owner or an admin can control YouTube.' });
    }
    const body = req.body || {};
    const videoId = body.video_id == null || body.video_id === '' ? null : String(body.video_id);
    if (videoId && !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      return res.status(400).json({ error: 'Enter a valid YouTube video link or ID.' });
    }
    const queueInput = body.queue === undefined ? [] : body.queue;
    const maxQueuedItems = videoId ? 19 : 20;
    if (!Array.isArray(queueInput) || queueInput.length > maxQueuedItems) {
      return res.status(400).json({ error: 'The room YouTube playlist can contain up to 20 videos including the current video.' });
    }
    const queue = [];
    for (const item of queueInput) {
      const id = String(item?.video_id || '');
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
        return res.status(400).json({ error: 'The queue contains an invalid YouTube video.' });
      }
      queue.push({ video_id: id, title: String(item?.title || 'YouTube video').slice(0, 120), added_by: String(item?.added_by || 'Member').slice(0, 40) });
    }
    const currentTime = Number(body.current_time_seconds ?? 0);
    if (!Number.isFinite(currentTime) || currentTime < 0 || currentTime > 86400) {
      return res.status(400).json({ error: 'Invalid YouTube playback position.' });
    }
    const payload = {
      room_id: room.id,
      video_id: videoId,
      queue,
      is_playing: Boolean(body.is_playing),
      current_time_seconds: currentTime,
      updated_by: req.talkzyUser.id,
      updated_at: new Date().toISOString()
    };
    const { data, error } = await db.from('talkzy_room_youtube_state')
      .upsert(payload, { onConflict: 'room_id' })
      .select('room_id, video_id, queue, is_playing, current_time_seconds, updated_by, updated_at')
      .single();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ state: data });
  } catch (error) {
    console.error('Could not update shared YouTube state:', error.message);
    res.status(500).json({ error: 'Could not update the room YouTube player.' });
  }
});

app.get('/api/rooms/:roomId/presence', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const allowed = room.owner_id === userId || await isRoomAdmin(room.id, userId) ||
      await isRoomMember(room.id, userId) || await isRoomVisitor(room.id, userId);
    if (!allowed) return res.status(403).json({ error: 'Enter the room to view its live users.' });
    const cutoff = new Date(Date.now() - 75000).toISOString();
    const { error: staleCleanupError } = await db.from('talkzy_room_presence')
      .delete().eq('room_id', room.id).lt('last_seen_at', cutoff);
    if (staleCleanupError) throw staleCleanupError;
    const { data, error } = await db.from('talkzy_room_presence')
      .select('user_id, presence_role, last_seen_at').eq('room_id', room.id)
      .gte('last_seen_at', cutoff).order('last_seen_at', { ascending: false });
    if (error) throw error;
    const rows = data || [];
    const ids = rows.map(row => row.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url, country').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const users = rows.map(row => {
      const profile = (profiles || []).find(item => item.id === row.user_id);
      const role = row.presence_role;
      return {
        user_id: row.user_id,
        display_name: profile?.display_name || 'TALKZY User',
        talkzy_id: profile?.talkzy_id || null,
        avatar_url: profile?.avatar_url || null,
        country: profile?.country || null,
        level: null,
        badges: [role === 'owner' ? 'Room Owner' : role === 'admin' ? 'Admin' : role === 'tourist' ? 'Tourist' : 'Member'],
        presence_role: role,
        last_seen_at: row.last_seen_at
      };
    });
    res.set('Cache-Control', 'no-store').json({ users, total: users.length });
  } catch (error) {
    console.error('Could not load live room users:', error.message);
    res.status(500).json({ error: 'Could not load live room users.' });
  }
});

app.post('/api/rooms/:roomId/presence/leave', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_remove_membership: false
    });
    if (error) {
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'You are no longer in this room.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room exit music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not complete room exit cleanup:', error.message);
    res.status(500).json({ error: 'Could not complete room exit cleanup.' });
  }
});

// List room members.
app.get('/api/rooms/:roomId/members', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') {
  return res.status(409).json({
    error: 'This room is closed.'
  });
    }

    // Room membership is publicly viewable from the Room Details popup.
    // Only authenticated users can reach this endpoint because userAuth is required.
    const { data, error } = await db
      .from('talkzy_room_members')
      .select('user_id, role, joined_at')
      .eq('room_id', room.id);

    if (error) throw error;

    const userIds = (data || []).map(member => member.user_id);
    const { data: adminRows, error: adminRowsError } = await db.from('talkzy_room_admins')
      .select('user_id').eq('room_id', room.id);
    if (adminRowsError) throw adminRowsError;
    const adminIds = new Set((adminRows || []).map(item => item.user_id));
    // The public directory contains only the owner, admins, and joined members.
    // Current visitors are deliberately excluded from this endpoint.
    const allIds = [...new Set([room.owner_id, ...userIds, ...adminIds].filter(Boolean))];
    const { data: allProfiles, error: allProfileError } = allIds.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id,display_name,avatar_url,country').in('id', allIds)
      : { data: [], error: null };
    if (allProfileError) throw allProfileError;
    const { data: chatBans, error: chatBanError } = await db.from('talkzy_room_chat_bans')
      .select('user_id').eq('room_id', room.id);
    if (chatBanError) throw chatBanError;
    const bannedIds = new Set((chatBans || []).map(row => row.user_id));
    const membershipRows = (data || []).map(member => ({ ...member, is_visitor: false }));
    for (const adminId of adminIds) {
      if (!membershipRows.some(member => member.user_id === adminId)) {
        membershipRows.push({ user_id: adminId, role: 'admin', is_visitor: false });
      }
    }
    if (room.owner_id && !membershipRows.some(member => member.user_id === room.owner_id)) {
      membershipRows.unshift({ user_id: room.owner_id, role: 'owner', is_visitor: false });
    }
    const membersWithProfiles = membershipRows.map(member => {
      const profile = (allProfiles || []).find(item => item.id === member.user_id);
      const isOwner = member.user_id === room.owner_id;
      return {
        ...member,
        role: isOwner ? 'owner' : adminIds.has(member.user_id) ? 'admin' : 'member',
        talkzy_id: profile?.talkzy_id || null,
        display_name: profile?.display_name || 'TALKZY User',
        avatar_url: profile?.avatar_url || null,
        country: profile?.country || null,
        is_owner: isOwner,
        is_admin: !isOwner && adminIds.has(member.user_id),
        is_chat_banned: bannedIds.has(member.user_id)
      };
    });
    res.set('Cache-Control', 'no-store').json({ members: membersWithProfiles });
  } catch (error) {
    console.error('Could not load room members:', error.message);
    res.status(500).json({ error: 'Could not load room members.' });
  }
});

// =========================================
// ROOM CREATOR SETTINGS, ADMIN/KICK LISTS AND ROOM ACTIVITIES
// =========================================


function roomWeekStartGmt3(now = new Date()) {
  const shifted = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const day = shifted.getUTCDay();
  shifted.setUTCDate(shifted.getUTCDate() - ((day + 6) % 7));
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - 3 * 60 * 60 * 1000);
}
async function roomGiftTotals(roomId, from, to) {
  let total=0, offset=0, rows=[];
  do {
    let query = db.from('talkzy_room_gift_transactions')
      .select('total_coins,created_at').eq('room_id', roomId).gte('created_at', from.toISOString())
      .order('created_at',{ascending:true}).range(offset,offset+999);
    if (to) query = query.lt('created_at', to.toISOString());
    const { data, error } = await query;
    if (error) throw error;
    rows=data||[];
    total += rows.reduce((sum,row)=>sum+Number(row.total_coins||0),0);
    offset += rows.length;
  } while(rows.length===1000);
  return total;
}
const ROOM_COIN_RULE_FALLBACK = [
  { trophy_min: 0, medal_key: 'base', reward_ratio: 0.05, weekly_limit: 12000000 },
  { trophy_min: 40000000, medal_key: 'medal_40m', reward_ratio: 0.06, weekly_limit: 16000000 },
  { trophy_min: 120000000, medal_key: 'medal_120m', reward_ratio: 0.07, weekly_limit: 20000000 },
  { trophy_min: 400000000, medal_key: 'medal_400m', reward_ratio: 0.08, weekly_limit: 22000000 },
  { trophy_min: 1200000000, medal_key: 'medal_1200m', reward_ratio: 0.09, weekly_limit: 24000000 },
  { trophy_min: 2400000000, medal_key: 'medal_2400m', reward_ratio: 0.10, weekly_limit: 26000000 },
  { trophy_min: 4000000000, medal_key: 'medal_4000m', reward_ratio: 0.11, weekly_limit: 28000000 },
  { trophy_min: 20000000000, medal_key: 'medal_20000m', reward_ratio: 0.11, weekly_limit: 60000000 },
  { trophy_min: 40000000000, medal_key: 'medal_40000m', reward_ratio: 0.11, weekly_limit: 120000000 }
];

async function roomCoinSummary(room) {
  const now = new Date();
  const weekStart = roomWeekStartGmt3(now);
  const lastWeekStart = new Date(weekStart.getTime() - 7 * 86400000);
  const tomorrow = new Date(now); tomorrow.setUTCHours(0,0,0,0); tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
  const localShift = new Date(now.getTime()+3*60*60*1000); localShift.setUTCHours(0,0,0,0);
  const todayStart = new Date(localShift.getTime()-3*60*60*1000);
  const [lifetimeTrophy,weekTrophy,todayTrophy,lastWeekTrophy,rules,account] = await Promise.all([
    roomGiftTotals(room.id,new Date(0),null),
    roomGiftTotals(room.id,weekStart,null),
    roomGiftTotals(room.id,todayStart,null),
    roomGiftTotals(room.id,lastWeekStart,weekStart),
    db.from('talkzy_room_coin_rules').select('*').order('trophy_min',{ascending:true}),
    db.from('talkzy_room_coin_accounts').select('balance,lifetime_earned,lifetime_claimed').eq('room_id',room.id).maybeSingle()
  ]);
  if (rules.error) throw rules.error;
  if (account.error) throw account.error;
  const rows=Array.isArray(rules.data) && rules.data.length ? rules.data : ROOM_COIN_RULE_FALLBACK;
  const rule=rows.filter(x=>Number(x.trophy_min)<=lifetimeTrophy).slice(-1)[0]||{reward_ratio:0.05,weekly_limit:12000000};
  const ratio=Number(rule.reward_ratio);
  const totalReward=Math.min(Math.floor(weekTrophy*ratio),Number(rule.weekly_limit));
  const todayReward=Math.min(Math.floor(todayTrophy*ratio),Number(rule.weekly_limit));
  const lastWeekReward=Math.min(Math.floor(lastWeekTrophy*ratio),Number(rule.weekly_limit));
  const roomAccountBalance=Number(account.data?.balance||0);
  return {weekStart:weekStart.toISOString().slice(0,10),roomTrophy:lifetimeTrophy,weeklyGiftCoins:weekTrophy,todayGiftCoins:todayTrophy,ratio:Math.round(ratio*100),claimable:roomAccountBalance,roomAccountBalance,lifetimeEarned:Number(account.data?.lifetime_earned||0),lifetimeClaimed:Number(account.data?.lifetime_claimed||0),todayReward,weekReward:totalReward,lastWeekReward,weeklyLimit:Number(rule.weekly_limit),coinRules:rows};
}

app.get('/api/rooms/:roomId/trophy-leaderboard', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view its trophy.'});
    const period=String(req.query.period||'daily').toLowerCase();
    if(!['daily','weekly','monthly'].includes(period)) return res.status(400).json({error:'Invalid trophy period.'});
    // All leaderboard periods use India Standard Time boundaries.
    const IST_OFFSET=330*60*1000;
    const shiftedNow=new Date(Date.now()+IST_OFFSET);
    const startShifted=new Date(shiftedNow);
    if(period==='daily') startShifted.setUTCHours(0,0,0,0);
    if(period==='weekly') {
      startShifted.setUTCHours(0,0,0,0);
      startShifted.setUTCDate(startShifted.getUTCDate()-((startShifted.getUTCDay()+6)%7));
    }
    if(period==='monthly') { startShifted.setUTCHours(0,0,0,0); startShifted.setUTCDate(1); }
    const from=new Date(startShifted.getTime()-IST_OFFSET);
    const {data:transactions,error}=await db.from('talkzy_room_gift_transactions')
      .select('sender_id,total_coins').eq('room_id',room.id).gte('created_at',from.toISOString()).order('created_at',{ascending:true});
    if(error) throw error;
    const totals=new Map();
    for(const tx of (transactions||[])) totals.set(tx.sender_id,(totals.get(tx.sender_id)||0)+Number(tx.total_coins||0));
    const ids=Array.from(totals.keys());
    let profiles=[];
    if(ids.length) {
      const {data,error:profileError}=await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id',ids);
      if(profileError) throw profileError;
      profiles=data||[];
    }
    const leaderboard=ids.map(userId=>{
      const profile=profiles.find(item=>item.id===userId)||{};
      return {user_id:userId,display_name:profile.display_name||'TALKZY User',avatar_url:profile.avatar_url||null,gold_coins:totals.get(userId)||0};
    }).sort((a,b)=>b.gold_coins-a.gold_coins);
    const total=leaderboard.reduce((sum,item)=>sum+item.gold_coins,0);
    res.set('Cache-Control','no-store').json({period,from:from.toISOString(),total,leaderboard});
  } catch(error) {
    console.error('Room trophy leaderboard failed:',error.message);
    res.status(500).json({error:'Could not load room trophy rankings.'});
  }
});

app.get('/api/rooms/:roomId/coins', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view its rewards.'});
    const summary=await roomCoinSummary(room);
    res.set('Cache-Control','no-store').json({...summary,isOwner:room.owner_id===req.talkzyUser.id});
  } catch(error){ console.error('Room coin summary failed:',error.message); res.status(500).json({error:'Could not load room rewards.'}); }
});

app.post('/api/rooms/:roomId/coins/claim', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id) return res.status(403).json({error:'Only the room owner can collect Room Coins.'});
    const {data,error}=await db.rpc('talkzy_room_coin_claim',{p_room_id:room.id,p_user_id:req.talkzyUser.id});
    if(error) throw error;
    res.set('Cache-Control','no-store').json(data);
  } catch(error){ console.error('Room coin claim failed:',error.message); res.status(400).json({error:error.message||'Could not collect Room Coins.'}); }
});

app.get('/api/rooms/:roomId/support', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view Room Support.'});
    const summary=await roomCoinSummary(room);
    const isOwner=room.owner_id===req.talkzyUser.id;
    const isAdmin=!isOwner && await isRoomAdmin(room.id,req.talkzyUser.id);
    const [{data:candidateRows,error:candidateError},{data:profiles,error:profileError},{data:rules,error:ruleError}]=await Promise.all([
      db.from('talkzy_room_support_candidates').select('id,user_id,candidate_role,registered_at').eq('room_id',room.id).eq('active',true).order('registered_at',{ascending:true}),
      db.from('talkzy_profiles').select('id,display_name,avatar_url,talkzy_id'),
      db.from('talkzy_room_support_reward_rules').select('*').order('trophy_min',{ascending:true})
    ]);
    if(candidateError)throw candidateError;if(profileError)throw profileError;if(ruleError)throw ruleError;
    const candidates=(candidateRows||[]).map(x=>({...x,...((profiles||[]).find(p=>p.id===x.user_id)||{})}));
    const {data:ownCandidate,error:ownError}=await db.from('talkzy_room_support_candidates').select('id').eq('user_id',req.talkzyUser.id).eq('active',true).maybeSingle();
    if(ownError)throw ownError;
    res.set('Cache-Control','no-store').json({...summary,candidates,registered:!!ownCandidate,me:req.talkzyUser.id,isOwner,isAdmin,rewardRules:rules||[]});
  } catch(error){console.error('Room support summary failed:',error.message);res.status(500).json({error:'Could not load Room Support.'});}
});

app.post('/api/rooms/:roomId/support/register', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room before registering.'});
    const isOwner=room.owner_id===req.talkzyUser.id;
    const isAdmin=await isRoomAdmin(room.id,req.talkzyUser.id);
    if(!isOwner&&!isAdmin) return res.status(403).json({error:'Only this room owner or an admin can register.'});
    const summary=await roomCoinSummary(room);
    if(summary.weeklyGiftCoins<800000) return res.status(400).json({error:'Registration requires at least 800,000 Gold Coins sent inside the room this week.'});
    const {count,error:countError}=await db.from('talkzy_room_support_candidates').select('id',{count:'exact',head:true}).eq('room_id',room.id).eq('active',true);
    if(countError)throw countError;
    if(count>=20) return res.status(409).json({error:'This room already has the maximum of 20 candidates.'});
    const {data,error}=await db.from('talkzy_room_support_candidates').upsert({room_id:room.id,user_id:req.talkzyUser.id,candidate_role:isOwner?'owner':'admin',active:true},{onConflict:'room_id,user_id'}).select('id').single();
    if(error&&error.code==='23505') return res.status(409).json({error:'You are already registered in a room. Quit that registration first.'});
    if(error)throw error;
    res.json({success:true,candidate:data});
  } catch(error){console.error('Room support registration failed:',error.message);res.status(400).json({error:error.message||'Could not register.'});}
});

app.delete('/api/rooms/:roomId/support/candidates/:candidateId', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id) return res.status(403).json({error:'Only the room owner can edit the support candidate list.'});
    const {data,error}=await db.from('talkzy_room_support_candidates')
      .update({active:false}).eq('id',req.params.candidateId).eq('room_id',room.id).eq('candidate_role','admin').eq('active',true).select('id');
    if(error)throw error;
    if(!data?.length)return res.status(404).json({error:'Active admin candidate not found.'});
    res.json({success:true});
  } catch(error){console.error('Room support candidate removal failed:',error.message);res.status(400).json({error:error.message||'Could not remove candidate.'});}
});

app.post('/api/rooms/:roomId/support/quit', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    const {data,error}=await db.from('talkzy_room_support_candidates').update({active:false}).eq('room_id',room.id).eq('user_id',req.talkzyUser.id).eq('active',true).select('id');
    if(error)throw error;
    if(!data?.length) return res.status(404).json({error:'You are not registered in this room.'});
    res.json({success:true});
  } catch(error){console.error('Room support quit failed:',error.message);res.status(400).json({error:error.message||'Could not quit registration.'});}
});

app.get('/api/rooms/:roomId/settings', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can view these settings.' });
    const { data, error } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic, tourists_send_text, tourists_send_pic, game_start_permissions, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      room: { id: room.id, room_name: room.room_name, description: room.description,
        room_dp_url: room.room_dp_url, room_type: room.room_type },
      settings: data || { tourists_on_mic: true, tourists_send_text: true, tourists_send_pic: false, game_start_permissions: {"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"} }
    });
  } catch (error) {
    console.error('Could not load room settings:', error.message);
    res.status(500).json({ error: 'Could not load room settings.' });
  }
});

app.get('/api/rooms/:roomId/game-permissions', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) return res.status(403).json({ error: 'Enter the room to view game permissions.' });
    const { data, error } = await db.from('talkzy_room_settings')
      .select('game_start_permissions').eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ game_start_permissions: data?.game_start_permissions || {"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"} });
  } catch (error) {
    console.error('Could not load room game permissions:', error.message);
    res.status(500).json({ error: 'Could not load room game permissions.' });
  }
});

app.put('/api/rooms/:roomId/game-permissions', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can change game permissions.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });

    const allowedGames = ["Ludo","Carrom","Playcards – Breez","UNO","Monster Crush","Truth and Dare","Snakes and Ladders","Jackaroo","Brainstorm","29"];
    const input = req.body?.gameStartPermissions;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return res.status(400).json({ error: 'Game permissions must be an object.' });
    }
    const permissions = {};
    for (const game of allowedGames) {
      const value = input[game];
      if (value !== 'all_members' && value !== 'owner_admins_only') {
        return res.status(400).json({ error: 'Choose a valid permission for ' + game + '.' });
      }
      permissions[game] = value;
    }

    const { data: existing, error: readError } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic,tourists_send_text,tourists_send_pic')
      .eq('room_id', room.id).maybeSingle();
    if (readError) throw readError;

    const { error: saveError } = await db.from('talkzy_room_settings').upsert({
      room_id: room.id,
      tourists_on_mic: existing?.tourists_on_mic ?? true,
      tourists_send_text: existing?.tourists_send_text ?? true,
      tourists_send_pic: existing?.tourists_send_pic ?? false,
      game_start_permissions: permissions
    }, { onConflict: 'room_id' });
    if (saveError) throw saveError;

    res.set('Cache-Control', 'no-store').json({ game_start_permissions: permissions });
  } catch (error) {
    console.error('Could not save room game permissions:', error.message);
    res.status(500).json({ error: 'Could not save room game permissions.' });
  }
});

app.patch('/api/rooms/:roomId/settings', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can change settings.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });

    const body = req.body || {};
    const patch = {};
    if (body.roomName !== undefined) {
      const value = String(body.roomName).trim();
      if (!value || value.length > 40) return res.status(400).json({ error: 'Room name must be 1–40 characters.' });
      patch.room_name = value;
    }
    if (body.announcement !== undefined) {
      const value = String(body.announcement);
      if (value.length > 240) return res.status(400).json({ error: 'Announcement must be 240 characters or fewer.' });
      patch.description = value.trim();
    }
    if (body.roomDpUrl !== undefined) {
      const value = body.roomDpUrl === null ? null : String(body.roomDpUrl).trim();
      if (value && value.length > 1000) return res.status(400).json({ error: 'Room DP URL is too long.' });
      if (value) {
        try {
          const parsed = new URL(value);
          if (parsed.protocol !== 'https:') throw new Error('HTTPS required');
        } catch {
          return res.status(400).json({ error: 'Room DP must be a valid HTTPS URL.' });
        }
      }
      patch.room_dp_url = value;
    }

    let nextType = room.room_type;
    if (body.roomType !== undefined) {
      if (!['public', 'locked'].includes(body.roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
      nextType = body.roomType;
    }
    const password = body.password === undefined ? '' : String(body.password);
    const writePassword = password.length > 0;
    let passwordHash = null;
    if (writePassword) {
      if (password.trim().length < 4 || password.length > 64) return res.status(400).json({ error: 'Room password must be 4–64 non-whitespace characters.' });
      passwordHash = await makePasswordHash(password);
      nextType = 'locked';
    } else if (room.room_type === 'locked') {
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      passwordHash = data?.password_hash || null;
    }
    if (nextType === 'locked' && !passwordHash && !writePassword) {
      return res.status(400).json({ error: 'Set a room password before switching this room to locked.' });
    }
    if (body.roomType !== undefined || writePassword) patch.room_type = nextType;

    let gameStartPermissions = null;
    if (body.gameStartPermissions !== undefined) {
      const allowedGames = ["Ludo","Carrom","Playcards – Breez","UNO","Monster Crush","Truth and Dare","Snakes and Ladders","Jackaroo","Brainstorm","29"];
      const input = body.gameStartPermissions;
      if (!input || typeof input !== 'object' || Array.isArray(input)) return res.status(400).json({ error: 'Game permissions must be an object.' });
      gameStartPermissions = {};
      for (const game of allowedGames) {
        const value = input[game];
        if (value !== 'all_members' && value !== 'owner_admins_only') return res.status(400).json({ error: 'Choose a valid permission for ' + game + '.' });
        gameStartPermissions[game] = value;
      }
    }

    const approval = {};
    for (const [key, column] of [
      ['touristsOnMic', 'tourists_on_mic'],
      ['touristsSendText', 'tourists_send_text'],
      ['touristsSendPic', 'tourists_send_pic']
    ]) {
      if (body[key] !== undefined) {
        if (typeof body[key] !== 'boolean') return res.status(400).json({ error: key + ' must be true or false.' });
        approval[column] = body[key];
      }
    }

    const { data, error } = await db.rpc('talkzy_update_room_settings_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_room_patch: patch,
      p_approval: approval,
      p_write_password: writePassword,
      p_password_hash: writePassword ? passwordHash : null,
      p_delete_password: nextType === 'public' && (body.roomType !== undefined || body.password !== undefined)
    });
    if (error) {
      if (/42501|Only the original room owner/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room creator can change settings.' });
      if (/55000|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/P0002|Room not found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/Invalid|Unsupported|password/i.test(error.message || '')) return res.status(400).json({ error: error.message });
      throw error;
    }
    if (gameStartPermissions) {
      const { error: seedError } = await db.from('talkzy_room_settings').upsert({
        room_id: room.id,
        tourists_on_mic: true,
        tourists_send_text: true,
        tourists_send_pic: false,
        game_start_permissions: gameStartPermissions
      }, { onConflict: 'room_id', ignoreDuplicates: true });
      if (seedError) throw seedError;
      const { error: permissionError } = await db.from('talkzy_room_settings')
        .update({ game_start_permissions: gameStartPermissions }).eq('room_id', room.id);
      if (permissionError) throw permissionError;
    }
    const { data: savedSettings, error: savedSettingsError } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic, tourists_send_text, tourists_send_pic, game_start_permissions, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (savedSettingsError) throw savedSettingsError;
    res.set('Cache-Control', 'no-store').json({ room: data?.room || room, settings: savedSettings || data?.settings || null });
  } catch (error) {
    console.error('Could not save room settings:', error.message);
    res.status(500).json({ error: 'Could not save room settings.' });
  }
});

app.get('/api/rooms/:roomId/admins', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can manage administrators.' });
    const { data, error } = await db.from('talkzy_room_admins')
      .select('user_id, created_at').eq('room_id', room.id).order('created_at', { ascending: false });
    if (error) throw error;
    const ids = (data || []).map(x => x.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    res.json({ admins: (data || []).map(x => ({ ...x, ...(profiles || []).find(p => p.id === x.user_id) })) });
  } catch (error) {
    console.error('Could not load room admins:', error.message);
    res.status(500).json({ error: 'Could not load room administrators.' });
  }
});

app.get('/api/rooms/:roomId/kicklist', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can view the kick list.' });
    const { data, error } = await db.from('talkzy_room_kicklist')
      .select('user_id, kicked_by, reason, created_at').eq('room_id', room.id).order('created_at', { ascending: false });
    if (error) throw error;
    const ids = (data || []).map(x => x.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    res.json({ kicked: (data || []).map(x => ({ ...x, ...(profiles || []).find(p => p.id === x.user_id) })) });
  } catch (error) {
    console.error('Could not load room kick list:', error.message);
    res.status(500).json({ error: 'Could not load the kick list.' });
  }
});

app.delete('/api/rooms/:roomId/kicklist/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can remove people from the kick list.' });
    const { error } = await db.from('talkzy_room_kicklist').delete()
      .eq('room_id', room.id).eq('user_id', req.params.userId);
    if (error) throw error;
    res.json({ removed: true });
  } catch (error) {
    console.error('Could not update room kick list:', error.message);
    res.status(500).json({ error: 'Could not update the kick list.' });
  }
});

app.post('/api/rooms/:roomId/members/:userId/kick', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const targetId = req.params.userId;
    const { data, error } = await db.rpc('talkzy_kick_room_member_atomic', {
      p_room_id: room.id,
      p_actor_id: req.talkzyUser.id,
      p_target_id: targetId,
      p_reason: String(req.body?.reason || '').trim().slice(0, 200)
    });
    if (error) {
      if (/42501|Only the room creator|Only the room owner|administrator can kick/i.test(error.message || '')) return res.status(403).json({ error: error.message });
      if (/room_owner_cannot_be_kicked/i.test(error.message || '')) return res.status(400).json({ error: 'The room creator cannot be kicked.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${targetId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Kicked member music-file cleanup:', storageError.message);
    }
    res.json({ kicked: true });
  } catch (error) {
    console.error('Could not kick room member:', error.message);
    res.status(500).json({ error: 'Could not kick room member.' });
  }
});

app.get('/api/rooms/:roomId/activities', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const owner = room.owner_id === req.talkzyUser.id;
    const member = owner || await isRoomMember(room.id, req.talkzyUser.id);
    const tourist = !member && await isRoomVisitor(room.id, req.talkzyUser.id);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room to view its activities.' });
    // Room Information shows only owner-created activities that have been
    // published (upcoming/ongoing) or completed (past). Drafts stay private.
    const query = db.from('talkzy_room_activities')
      .select('id, room_id, created_by, title, welcome_message, description, poster_url, starts_at, ends_at, status, published_at, created_at')
      .eq('room_id', room.id)
      .eq('created_by', room.owner_id)
      .in('status', ['published', 'completed'])
      .order('starts_at', { ascending: true, nullsFirst: false });
    const { data, error } = await query;
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ activities: data || [] });
  } catch (error) {
    console.error('Could not load room activities:', error.message);
    res.status(500).json({ error: 'Could not load room activities.' });
  }
});

app.post('/api/rooms/:roomId/activities', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can create room activities.' });
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const posterUrl = req.body?.posterUrl ? String(req.body.posterUrl).trim() : null;
    const startsAt = req.body?.startsAt ? String(req.body.startsAt) : null;
    const endsAt = req.body?.endsAt ? String(req.body.endsAt) : null;
    if (!title || title.length > 100) return res.status(400).json({ error: 'Activity title must be 1–100 characters.' });
    if (description.length > 2000) return res.status(400).json({ error: 'Activity description must be 2,000 characters or less.' });
    if (posterUrl && (posterUrl.length > 2048 || !/^https:\/\/\S+$/i.test(posterUrl))) return res.status(400).json({ error: 'Poster must be a secure URL under 2,048 characters.' });
    if (startsAt && Number.isNaN(Date.parse(startsAt))) return res.status(400).json({ error: 'Activity start time is invalid.' });
    if (endsAt && Number.isNaN(Date.parse(endsAt))) return res.status(400).json({ error: 'Activity end time is invalid.' });
    if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) return res.status(400).json({ error: 'Activity end time must be after its start time.' });
    const { data, error } = await db.from('talkzy_room_activities').insert({
      room_id: room.id, created_by: req.talkzyUser.id, title, description,
      poster_url: posterUrl, starts_at: startsAt, ends_at: endsAt
    }).select('*').single();
    if (error) throw error;
    res.status(201).json({ activity: data });
  } catch (error) {
    console.error('Could not create room activity:', error.message);
    res.status(500).json({ error: 'Could not create room activity.' });
  }
});

app.patch('/api/rooms/:roomId/activities/:activityId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can edit activities.' });
    const { data: existing, error: readError } = await db.from('talkzy_room_activities')
      .select('*').eq('id', req.params.activityId).eq('room_id', room.id).maybeSingle();
    if (readError) throw readError;
    if (!existing) return res.status(404).json({ error: 'Room activity not found.' });
    if (existing.status !== 'draft' && (existing.status !== 'published' || (existing.starts_at && Date.parse(existing.starts_at) <= Date.now()))) return res.status(409).json({ error: 'Activities cannot be edited after they start.' });
    const patch = {};
    if (req.body?.title !== undefined) {
      patch.title = String(req.body.title).trim();
      if (!patch.title || patch.title.length > 100) return res.status(400).json({ error: 'Activity title must be 1–100 characters.' });
    }
    if (req.body?.description !== undefined) {
      patch.description = String(req.body.description).trim();
      if (patch.description.length > 2000) return res.status(400).json({ error: 'Activity description must be 2,000 characters or less.' });
    }
    if (req.body?.posterUrl !== undefined) {
      patch.poster_url = req.body.posterUrl ? String(req.body.posterUrl).trim() : null;
      if (patch.poster_url && (patch.poster_url.length > 2048 || !/^https:\/\/\S+$/i.test(patch.poster_url))) return res.status(400).json({ error: 'Poster must be a secure URL under 2,048 characters.' });
    }
    if (req.body?.startsAt !== undefined) {
      patch.starts_at = req.body.startsAt ? String(req.body.startsAt) : null;
      if (patch.starts_at && Number.isNaN(Date.parse(patch.starts_at))) return res.status(400).json({ error: 'Activity start time is invalid.' });
    }
    if (req.body?.endsAt !== undefined) {
      patch.ends_at = req.body.endsAt ? String(req.body.endsAt) : null;
      if (patch.ends_at && Number.isNaN(Date.parse(patch.ends_at))) return res.status(400).json({ error: 'Activity end time is invalid.' });
    }
    const nextStart = patch.starts_at !== undefined ? patch.starts_at : existing.starts_at;
    const nextEnd = patch.ends_at !== undefined ? patch.ends_at : existing.ends_at;
    if (nextStart && nextEnd && Date.parse(nextEnd) <= Date.parse(nextStart)) return res.status(400).json({ error: 'Activity end time must be after its start time.' });
    if (!Object.keys(patch).length) return res.status(400).json({ error: 'No activity changes provided.' });
    const { data, error } = await db.from('talkzy_room_activities').update(patch)
      .eq('id', existing.id).select('*').single();
    if (error) throw error;
    res.json({ activity: data });
  } catch (error) {
    if (/PUBLISHED_POSTER_LOCKED|ROOM_ACTIVITY_STARTED_LOCKED|ROOM_ACTIVITY_FINAL_LOCKED/.test(error.message || '')) return res.status(409).json({ error: 'This activity is locked and cannot be changed after it starts or finishes.' });
    console.error('Could not update room activity:', error.message);
    res.status(500).json({ error: 'Could not update room activity.' });
  }
});

app.post('/api/rooms/:roomId/activities/:activityId/publish', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can publish activities.' });
    const { data, error } = await db.from('talkzy_room_activities')
      .update({ status: 'published', published_at: new Date().toISOString() })
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'draft')
      .select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'Only a draft activity can be published.' });
    res.json({ activity: data });
  } catch (error) {
    console.error('Could not publish room activity:', error.message);
    res.status(500).json({ error: 'Could not publish room activity.' });
  }
});

app.post('/api/rooms/:roomId/activities/:activityId/complete', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can complete activities.' });
    const { data: current, error: readError } = await db.from('talkzy_room_activities')
      .select('id,ends_at').eq('id',req.params.activityId).eq('room_id',room.id).eq('status','published').maybeSingle();
    if(readError) throw readError;
    if(!current || !current.ends_at || Date.parse(current.ends_at)>Date.now())
      return res.status(409).json({ error: 'An activity can only be marked completed after its scheduled end time. It cannot be ended once it starts.' });
    const { data, error } = await db.from('talkzy_room_activities')
      .update({ status: 'completed' })
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'published')
      .lte('ends_at',new Date().toISOString()).select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'The activity is not yet eligible for completion.' });
    res.json({ activity: data });
  } catch (error) {
    console.error('Could not complete room activity:', error.message);
    res.status(500).json({ error: 'Could not complete room activity.' });
  }
});

app.delete('/api/rooms/:roomId/activities/:activityId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can delete activities.' });
    const { data, error } = await db.from('talkzy_room_activities').delete()
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'draft')
      .select('id').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'Only draft activities can be deleted.' });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Could not delete room activity:', error.message);
    res.status(500).json({ error: 'Could not delete room activity.' });
  }
});

// Activity details include only event-specific contributions and owner-managed guests.
app.get('/api/rooms/:roomId/activities/:activityId/details', userAuth, async (req,res) => {
  try {
    const room=await requireRoom(req,res); if(!room) return;
    const owner=room.owner_id===req.talkzyUser.id;
    const member=owner||await isRoomMember(room.id,req.talkzyUser.id);
    const tourist=!member&&await isRoomVisitor(room.id,req.talkzyUser.id);
    if(!member&&!tourist) return res.status(403).json({error:'Enter the room to view this activity.'});
    const {data:activity,error}=await db.from('talkzy_room_activities').select('*')
      .eq('id',req.params.activityId).eq('room_id',room.id).in('status',['published','completed']).maybeSingle();
    if(error) throw error;
    if(!activity) return res.status(404).json({error:'Activity not found.'});
    const [{data:invites,error:inviteError},{data:contributions,error:contributionError}] = await Promise.all([
      db.from('talkzy_room_activity_invites').select('user_id,created_at').eq('activity_id',activity.id).order('created_at'),
      db.from('talkzy_room_activity_contributions').select('sender_id,total_coins').eq('activity_id',activity.id)
    ]);
    if(inviteError) throw inviteError; if(contributionError) throw contributionError;
    const ids=[...new Set([...(invites||[]).map(x=>x.user_id),...(contributions||[]).map(x=>x.sender_id)])];
    const {data:profiles,error:profileError}=ids.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id,display_name,avatar_url').in('id',ids)
      : {data:[],error:null};
    if(profileError) throw profileError;
    const byId=new Map((profiles||[]).map(p=>[p.id,p]));
    const totals=new Map();
    for(const row of contributions||[]) totals.set(row.sender_id,(totals.get(row.sender_id)||0)+Number(row.total_coins||0));
    const ranking=[...totals.entries()].sort((a,b)=>b[1]-a[1]).map(([id,total],i)=>({
      rank:i+1,user_id:id,display_name:byId.get(id)?.display_name||'User',
      talkzy_id:byId.get(id)?.talkzy_id||null,avatar_url:byId.get(id)?.avatar_url||null,total_coins:total
    }));
    res.set('Cache-Control','no-store').json({
      activity,hosting_room:{id:room.id,room_name:room.room_name,room_number:room.room_number,room_type:room.room_type,owner_id:room.owner_id},
      invited_guests:(invites||[]).map(x=>({user_id:x.user_id,...(byId.get(x.user_id)||{})})),
      ranking,can_manage:owner,can_edit:owner&&activity.status==='draft'||owner&&activity.status==='published'&&(!activity.starts_at||Date.parse(activity.starts_at)>Date.now()),
      can_end:owner&&activity.status==='published'&&(!activity.starts_at||Date.parse(activity.starts_at)>Date.now())
    });
  } catch(error){ console.error('Room activity details:',error.message); res.status(500).json({error:'Could not load activity details.'}); }
});

app.put('/api/rooms/:roomId/activities/:activityId/invites', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id)return res.status(403).json({error:'Only the room owner can manage invited guests.'});
    const {data:activity,error:readError}=await db.from('talkzy_room_activities').select('id,status,starts_at')
      .eq('id',req.params.activityId).eq('room_id',room.id).maybeSingle();
    if(readError)throw readError;
    if(!activity)return res.status(404).json({error:'Activity not found.'});
    if(activity.status!=='draft'&&(activity.status!=='published'||(activity.starts_at&&Date.parse(activity.starts_at)<=Date.now())))return res.status(409).json({error:'Invitations can only be changed before the activity starts.'});
    const ids=[...new Set(Array.isArray(req.body?.userIds)?req.body.userIds.map(String):[])];
    if(ids.length>100||ids.some(id=>!/^[0-9a-f-]{36}$/i.test(id)))return res.status(400).json({error:'Choose up to 100 valid guests.'});
    if(ids.length){
      const {data:valid,error:validError}=await db.from('talkzy_profiles').select('id').in('id',ids);
      if(validError)throw validError;
      if((valid||[]).length!==ids.length)return res.status(400).json({error:'One or more selected guests were not found.'});
    }
    const {error:deleteError}=await db.from('talkzy_room_activity_invites').delete().eq('activity_id',activity.id);
    if(deleteError)throw deleteError;
    if(ids.length){
      const {error:insertError}=await db.from('talkzy_room_activity_invites').insert(ids.map(user_id=>({
        activity_id:activity.id,room_id:room.id,user_id,invited_by:req.talkzyUser.id
      })));
      if(insertError)throw insertError;
    }
    res.json({saved:true,invited_count:ids.length});
  }catch(error){console.error('Save activity invites:',error.message);res.status(500).json({error:'Could not save invited guests.'});}
});

app.post('/api/rooms/:roomId/activities/:activityId/contribute', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    const allowed=await canEnterRoom(room,req.talkzyUser.id);
    if(!allowed)return res.status(403).json({error:'Enter the hosting room before contributing.'});
    const giftName=String(req.body?.giftName||''); const quantity=Number(req.body?.quantity);
    const {data,error}=await db.rpc('talkzy_room_activity_gift_send',{
      p_activity_id:req.params.activityId,p_room_id:room.id,p_user_id:req.talkzyUser.id,
      p_gift_name:giftName,p_quantity:quantity
    });
    if(error){
      if(/INSUFFICIENT_COINS/.test(error.message||''))return res.status(409).json({error:'Not enough coins.'});
      if(/ACTIVITY_STARTED|ACTIVITY_UNAVAILABLE/.test(error.message||''))return res.status(409).json({error:'This activity is no longer accepting contributions.'});
      if(/INVALID_GIFT/.test(error.message||''))return res.status(400).json({error:'Choose a valid gift and quantity.'});
      throw error;
    }
    res.json(data||{});
  }catch(error){console.error('Activity contribution:',error.message);res.status(503).json({error:'Could not send activity contribution.'});}
});

app.post('/api/rooms/:roomId/activities/:activityId/end', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id)return res.status(403).json({error:'Only the room owner can end an activity before it starts.'});
    const {data,error}=await db.from('talkzy_room_activities').update({status:'cancelled'})
      .eq('id',req.params.activityId).eq('room_id',room.id).eq('status','published')
      .or('starts_at.is.null,starts_at.gt.'+new Date().toISOString()).select('id').maybeSingle();
    if(error)throw error;
    if(!data)return res.status(409).json({error:'An activity cannot be ended after it has started.'});
    res.json({ended:true});
  }catch(error){console.error('End room activity:',error.message);res.status(500).json({error:'Could not end this activity.'});}
});


/* COMMUNITY ACTIVITIES HUB */
app.get('/api/community-activities', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;
    const tab = ['posts', 'discover', 'live'].includes(req.query.tab) ? req.query.tab : 'subscriptions';
    let activities = [];
    const now = new Date().toISOString();
    let subscribedIds = [];
    const { data: subscriptions, error: subError } = await db
      .from('talkzy_community_activity_subscriptions')
      .select('activity_id').eq('user_id', userId);
    if (subError) throw subError;
    subscribedIds = (subscriptions || []).map(row => row.activity_id);
    if (tab === 'posts') {
      const { data, error } = await db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .eq('created_by', userId).eq('status', 'published')
        .order('starts_at', { ascending: true });
      if (error) throw error;
      activities = data || [];
    } else if (tab === 'discover' || tab === 'live') {
      let query = db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .eq('status', 'published')
        .lte('starts_at', now).gt('ends_at', now);
      if (tab === 'discover') query = query.neq('created_by', userId);
      const { data, error } = await query.order('starts_at', { ascending: true });
      if (error) throw error;
      activities = (data || []).map(row => ({ ...row, is_subscribed: subscribedIds.includes(row.id) }));
    } else if (subscribedIds.length) {
      const { data, error } = await db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .in('id', subscribedIds).eq('status', 'published')
        .lte('starts_at', now).gt('ends_at', now)
        .order('starts_at', { ascending: true });
      if (error) throw error;
      activities = data || [];
    }
    const roomIds = [...new Set(activities.map(row => row.room_id))];
    const { data: rooms, error: roomError } = roomIds.length
      ? await db.from('talkzy_rooms').select('id,room_name,room_talkzy_id,room_dp_url,owner_id').in('id', roomIds)
      : { data: [], error: null };
    if (roomError) throw roomError;
    const roomMap = new Map((rooms || []).map(room => [room.id, room]));
    res.set('Cache-Control', 'no-store').json({
      activities: activities.map(activity => ({ ...activity, hosting_room: roomMap.get(activity.room_id) || null }))
    });
  } catch (error) {
    console.error('Community activities list:', error.message);
    res.status(500).json({ error: 'Could not load community activities.' });
  }
});

app.post('/api/community-activities', userAuth, async (req, res) => {
  try {
    const title = String(req.body?.title || '').trim();
    const welcomeMessage = String(req.body?.welcomeMessage || '').trim();
    const description = String(req.body?.description || '').trim();
    const posterUrl = req.body?.posterUrl ? String(req.body.posterUrl).trim() : null;
    const startsAt = req.body?.startsAt ? new Date(req.body.startsAt) : null;
    const endsAt = req.body?.endsAt ? new Date(req.body.endsAt) : null;
    const roomId = String(req.body?.roomId || '');
    if (!/^[0-9a-f-]{36}$/i.test(roomId)) return res.status(400).json({ error: 'Choose your hosting room.' });
    if (!title || title.length > 100) return res.status(400).json({ error: 'Activity name must be 1–100 characters.' });
    if (welcomeMessage.length > 500 || description.length > 2000) return res.status(400).json({ error: 'Welcome message or description is too long.' });
    if (!startsAt || !endsAt || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt || startsAt <= new Date()) {
      return res.status(400).json({ error: 'Choose a future start time and an end time after it.' });
    }
    if (posterUrl && (posterUrl.length > 2048 || !/^https:\/\/\S+$/i.test(posterUrl))) return res.status(400).json({ error: 'Poster URL is invalid.' });
    const { data, error } = await db.rpc('create_community_activity', {
      p_user_id: req.talkzyUser.id, p_room_id: roomId, p_title: title,
      p_welcome_message: welcomeMessage, p_description: description,
      p_poster_url: posterUrl, p_starts_at: startsAt.toISOString(), p_ends_at: endsAt.toISOString()
    });
    if (error) {
      if (/INSUFFICIENT_COINS/.test(error.message || '')) return res.status(409).json({ error: 'You need at least 200 Gold Coins to create an activity.' });
      if (/ROOM_OWNER_REQUIRED/.test(error.message || '')) return res.status(403).json({ error: 'Only your own active room can host this activity.' });
      if (/INVALID_/.test(error.message || '')) return res.status(400).json({ error: 'Please check the activity details and schedule.' });
      throw error;
    }
    res.status(201).json(data || {});
  } catch (error) {
    console.error('Community activity create:', error.message);
    res.status(500).json({ error: 'Could not publish the activity.' });
  }
});


app.put('/api/community-activities/:activityId/invites', userAuth, async (req, res) => {
  try {
    const { data: activity, error: readError } = await db.from('talkzy_room_activities')
      .select('id,room_id,created_by,status,starts_at').eq('id', req.params.activityId).maybeSingle();
    if (readError) throw readError;
    if (!activity) return res.status(404).json({ error: 'Activity not found.' });
    if (activity.created_by !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the activity owner can invite guests.' });
    if (activity.status !== 'published' || (activity.starts_at && Date.parse(activity.starts_at) <= Date.now())) {
      return res.status(409).json({ error: 'Invitations are locked after the activity starts.' });
    }
    const talkzyIds = [...new Set((Array.isArray(req.body?.talkzyIds) ? req.body.talkzyIds : [])
      .map(value => String(value).trim()).filter(Boolean))];
    if (talkzyIds.length > 100 || talkzyIds.some(value => value.length > 32)) {
      return res.status(400).json({ error: 'Enter up to 100 valid TALKZY IDs.' });
    }
    const { data: profiles, error: profileError } = talkzyIds.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id').in('talkzy_id', talkzyIds)
      : { data: [], error: null };
    if (profileError) throw profileError;
    if ((profiles || []).length !== talkzyIds.length) return res.status(400).json({ error: 'One or more TALKZY IDs were not found.' });
    const { error: deleteError } = await db.from('talkzy_room_activity_invites').delete().eq('activity_id', activity.id);
    if (deleteError) throw deleteError;
    if (profiles?.length) {
      const { error } = await db.from('talkzy_room_activity_invites').insert(profiles.map(profile => ({
        activity_id: activity.id, room_id: activity.room_id, user_id: profile.id, invited_by: req.talkzyUser.id
      })));
      if (error) throw error;
    }
    res.json({ saved: true, invited_count: profiles?.length || 0 });
  } catch (error) {
    console.error('Community activity invites:', error.message);
    res.status(500).json({ error: 'Could not save invited guests.' });
  }
});

app.post('/api/community-activities/:activityId/subscribe', userAuth, async (req, res) => {
  try {
    const { data: activity, error: activityError } = await db.from('talkzy_room_activities')
      .select('id,room_id,created_by,status,starts_at,ends_at').eq('id', req.params.activityId).maybeSingle();
    if (activityError) throw activityError;
    const now = Date.now();
    if (!activity || activity.status !== 'published' || !activity.starts_at || !activity.ends_at ||
        Date.parse(activity.starts_at) > now || Date.parse(activity.ends_at) <= now) {
      return res.status(409).json({ error: 'This activity is not currently live.' });
    }
    if (activity.created_by === req.talkzyUser.id) return res.status(400).json({ error: 'You cannot subscribe to your own activity.' });
    const { error } = await db.from('talkzy_community_activity_subscriptions')
      .upsert({ activity_id: activity.id, user_id: req.talkzyUser.id }, { onConflict: 'activity_id,user_id', ignoreDuplicates: true });
    if (error) throw error;
    res.json({ subscribed: true });
  } catch (error) {
    console.error('Community activity subscribe:', error.message);
    res.status(500).json({ error: 'Could not subscribe to this activity.' });
  }
});

app.delete('/api/community-activities/:activityId/subscribe', userAuth, async (req, res) => {
  try {
    const { error } = await db.from('talkzy_community_activity_subscriptions')
      .delete().eq('activity_id', req.params.activityId).eq('user_id', req.talkzyUser.id);
    if (error) throw error;
    res.json({ subscribed: false });
  } catch (error) {
    console.error('Community activity unsubscribe:', error.message);
    res.status(500).json({ error: 'Could not unsubscribe from this activity.' });
  }
});

// =========================================
// TALKZY MICROPHONE SEAT API
// =========================================

// GET ROOM MICROPHONE SEATS
app.get('/api/rooms/:roomId/mic-seats', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const userId = req.talkzyUser.id;
    const allowed = await canEnterRoom(room, userId);
    if (!allowed) return res.status(403).json({ error: 'Enter the room first.' });

    const { data: roomSettings, error: settingsError } = await db
  .from('talkzy_rooms')
  .select('mic_count, mic_layout')
  .eq('id', room.id)
  .single();

if (settingsError) throw settingsError;

const { data, error } = await db
  .from('talkzy_room_mic_seats')
  .select('room_id, seat_number, user_id, is_muted, updated_at')
  .eq('room_id', room.id)
  .order('seat_number');


if (error) throw error;

// LOAD PROFILES OF MICROPHONE SEAT OCCUPANTS
const userIds = (data || []).map(seat => seat.user_id);

let profiles = [];

if (userIds.length > 0) {
  const { data: profileData, error: profileError } = await db
    .from('talkzy_profiles')
    .select('id, display_name, avatar_url')
    .in('id', userIds);

  if (profileError) throw profileError;

  profiles = profileData || [];
}

// ATTACH PROFILE DETAILS TO EACH SEAT
const { data: micControls, error: controlsError } = await db
  .from('talkzy_room_mic_controls')
  .select('seat_number, seat_closed, mic_closed, updated_by, updated_at')
  .eq('room_id', room.id);
if (controlsError) throw controlsError;

const seatsWithProfiles = (data || []).map(seat => {
  const profile = profiles.find(
    item => item.id === seat.user_id
  );

  return {
    ...seat,
    display_name: profile?.display_name || 'User',
    avatar_url: profile?.avatar_url || null
  };
});

res.set('Cache-Control', 'no-store').json({
  micCount: roomSettings.mic_count,
  micLayout: roomSettings.mic_layout || 'eight',
  seats: seatsWithProfiles,
  micControls: micControls || []
});
    
  } catch (error) {
    console.error('Could not load microphone seats:', error.message);
    res.status(500).json({ error: 'Could not load microphone seats.' });
  }
});


// CHANGE ROOM MICROPHONE COUNT AND LAYOUT (OWNER ONLY)
app.patch('/api/rooms/:roomId/mic-count', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) {
      return res.status(403).json({ error: 'Only the room owner can change microphone layout.' });
    }

    const micCount = req.body?.micCount;
    const micLayout = req.body?.micLayout;
    const layouts = {
      seven: 7, eight: 8, ten_couple: 10, ten_standard: 10,
      eleven: 11, twelve: 12, fourteen: 14, seventeen: 17
    };
    if (!Object.prototype.hasOwnProperty.call(layouts, micLayout) || layouts[micLayout] !== micCount) {
      return res.status(400).json({ error: 'Choose a valid microphone layout and matching seat count.' });
    }

    // The RPC changes room settings and removes excess seats atomically.
    const { data, error } = await db.rpc('talkzy_set_room_mic_count', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_mic_count: micCount,
      p_mic_layout: micLayout
    });

    if (error) {
      if (/OWNER_ONLY/.test(error.message || '')) {
        return res.status(403).json({ error: 'Only the room owner can change microphone layout.' });
      }
      if (/ROOM_NOT_FOUND/.test(error.message || '')) {
        return res.status(409).json({ error: 'This room is no longer active.' });
      }
      if (error.code === '42883' || /talkzy_set_room_mic_count|mic_layout/i.test(error.message || '')) {
        return res.status(503).json({ error: 'Room layout database migration is required before this setting can be used.' });
      }
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({
      success: true,
      micCount: data.micCount,
      micLayout: data.micLayout
    });
  } catch (error) {
    console.error('Could not change microphone layout:', error.message);
    res.status(500).json({ error: 'Could not change microphone layout.' });
  }
});

// TAKE OR SWITCH MICROPHONE SEAT
app.post('/api/rooms/:roomId/mic-seats/:seatNumber', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const userId = req.talkzyUser.id;
    const member = await canManageRoom(room, userId) || await isRoomMember(room.id, userId);
    const tourist = !member && await isRoomVisitor(room.id, userId);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room first.' });
    if (tourist) {
      const permissions = await getRoomTouristPermissions(room.id);
      if (!permissions.tourists_on_mic) return res.status(403).json({ error: 'The room owner has disabled microphone access for tourists.' });
    }

    const seatNumber = Number(req.params.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 17) {
      return res.status(400).json({ error: 'Invalid microphone seat.' });
    }

    const { data: roomSettings, error: settingsError } = await db
  .from('talkzy_rooms')
  .select('mic_count')
  .eq('id', room.id)
  .single();

if (settingsError) throw settingsError;

const { data: seatControl } = await db
  .from('talkzy_room_mic_controls')
  .select('seat_closed')
  .eq('room_id', room.id)
  .eq('seat_number', seatNumber)
  .maybeSingle();
if (seatControl?.seat_closed) {
  return res.status(403).json({ error: 'This microphone seat is closed by the room owner or admin.' });
}

if (
  !Number.isInteger(seatNumber) ||
  seatNumber < 1 ||
  seatNumber > roomSettings.mic_count
) {
  return res.status(400).json({
    error: `Choose a seat from 1 to ${roomSettings.mic_count}.`
  });
}

    // The RPC atomically checks the seat, moves the user, and preserves mute state.
    const { data, error } = await db.rpc('talkzy_take_mic_seat', {
      p_room_id: room.id,
      p_seat_number: seatNumber,
      p_user_id: userId
    });

    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Your live room connection has expired. Please re-enter the room and try again.' });
      }
      if (error.message.includes('TOURIST_MIC_DISABLED')) {
        return res.status(403).json({ error: 'The room owner has disabled tourist microphone access.' });
      }
      if (error.message.includes('SEAT_TAKEN')) {
        return res.status(409).json({ error: 'This microphone is already occupied.' });
      }
      if (error.message.includes('SEAT_CLOSED')) {
        return res.status(403).json({ error: 'This microphone seat is closed by the room owner or admin.' });
      }
      if (error.message.includes('INVALID_SEAT')) {
        return res.status(400).json({ error: 'Invalid microphone seat.' });
      }
      if (error.message.includes('ROOM_NOT_FOUND')) {
        return res.status(409).json({ error: 'This room is no longer active.' });
      }
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({ success: true, seat: data });
  } catch (error) {
    console.error('Could not take microphone seat:', error.message);
    res.status(500).json({ error: 'Could not take microphone seat.' });
  }
});


// LEAVE MICROPHONE SEAT
app.delete('/api/rooms/:roomId/mic-seats', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_leave_mic_seat_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_expected_seat_number: null
    });
    if (error) {
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { success: true });
  } catch (error) {
    console.error('Could not leave microphone seat:', error.message);
    res.status(500).json({ error: 'Could not leave microphone seat.' });
  }
});

// ROOM OWNER / ADMIN MIC CONTROL: lock seat or force-close mic.
app.patch('/api/rooms/:roomId/mic-seats/:seatNumber/control', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    if (!(await canManageRoom(room, userId))) {
      return res.status(403).json({ error: 'Only the room owner or room admin can control microphone seats.' });
    }
    const seatNumber = Number(req.params.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 17) {
      return res.status(400).json({ error: 'Invalid microphone seat.' });
    }
    const action = req.body?.action;
    if (!['close_seat', 'open_seat', 'close_mic', 'open_mic', 'remove_occupant'].includes(action)) {
      return res.status(400).json({ error: 'Invalid microphone control action.' });
    }
    const { data, error } = await db.rpc('talkzy_control_mic_seat_atomic', {
      p_room_id: room.id,
      p_actor_id: userId,
      p_seat_number: seatNumber,
      p_action: action
    });
    if (error) {
      if (error.message.includes('FORBIDDEN')) return res.status(403).json({ error: 'Only the room owner or room admin can control microphone seats.' });
      if (error.message.includes('INVALID_SEAT')) return res.status(400).json({ error: 'Invalid microphone seat.' });
      if (error.message.includes('ROOM_CLOSED') || error.message.includes('ROOM_NOT_FOUND')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json({ success: true, control: data });
  } catch (error) {
    console.error('Could not update mic seat control:', error.message);
    res.status(500).json({ error: 'Could not update microphone seat control.' });
  }
});

// MUTE OR UNMUTE MICROPHONE
app.patch('/api/rooms/:roomId/mic-seats/mute', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const member = await canManageRoom(room, userId) || await isRoomMember(room.id, userId);
    const tourist = !member && await isRoomVisitor(room.id, userId);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room first.' });
    if (tourist) {
      const permissions = await getRoomTouristPermissions(room.id);
      if (!permissions.tourists_on_mic) return res.status(403).json({ error: 'The room owner has disabled microphone access for tourists.' });
    }

    const isMuted = req.body?.isMuted;

    if (typeof isMuted !== 'boolean') {
      return res.status(400).json({ error: 'Mute status must be true or false.' });
    }

    const { data, error } = await db.rpc('talkzy_set_mic_mute_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_is_muted: isMuted
    });
    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Your live room connection has expired. Please re-enter the room and try again.' });
      }
      if (error.message.includes('NOT_ON_MIC')) return res.status(404).json({ error: 'You are not occupying a microphone seat.' });
      if (error.message.includes('MIC_CLOSED')) return res.status(403).json({ error: 'This microphone is closed by the room owner or admin.' });
      if (error.message.includes('ROOM_CLOSED')) return res.status(409).json({ error: 'This room is closed.' });
      if (error.message.includes('INVALID_MUTE_STATE')) return res.status(400).json({ error: 'Mute status must be true or false.' });
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({ success: true, seat: data });
  } catch (error) {
    console.error('Could not update microphone mute status:', error.message);
    res.status(500).json({ error: 'Could not update microphone mute status.' });
  }
});
      




/* 3 Patti: server-authoritative automatic rounds, bets, live presence and streak leaders. */
app.get('/api/games/three-patti/state', userAuth, async (req, res) => {
  try {
    const { data: clock, error: clockError } = await db.rpc('talkzy_three_patti_advance', { p_user_id: req.talkzyUser.id });
    if (clockError) throw clockError;
    const [{ data: round, error: roundError }, { data: wallet, error: walletError }] = await Promise.all([
      db.from('talkzy_three_patti_rounds').select('*').eq('id', clock.round_id).single(),
      db.from('talkzy_wallets').select('balance').eq('user_id', req.talkzyUser.id).maybeSingle()
    ]);
    if (roundError) throw roundError;
    if (walletError) throw walletError;
    const istDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const istMidnight = new Date(istDay + 'T00:00:00+05:30').toISOString();
    const { data: todayWinRows, error: todayWinError } = await db.from('talkzy_coin_ledger')
      .select('amount').eq('user_id', req.talkzyUser.id).eq('event_type', 'three_patti_win')
      .gte('created_at', istMidnight);
    if (todayWinError) throw todayWinError;
    const todayWinning = (todayWinRows || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const [{ data: myBets, error: betsError }, { data: roundBets, error: roundBetsError }] = await Promise.all([
      db.from('talkzy_three_patti_bets').select('seat,amount').eq('round_id', round.id).eq('user_id', req.talkzyUser.id),
      db.from('talkzy_three_patti_bets').select('seat,amount').eq('round_id', round.id)
    ]);
    if (betsError) throw betsError;
    if (roundBetsError) throw roundBetsError;
    const { data: onlineRows, error: onlineError } = await db.from('talkzy_three_patti_presence')
      .select('user_id').gte('last_seen_at', new Date(Date.now() - 60000).toISOString());
    if (onlineError) throw onlineError;

    // Hourly leaderboard: total winning credits in the current India Standard Time clock-hour.
    const istParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const istPart = type => istParts.find(part => part.type === type)?.value;
    const istHourStart = new Date(`${istPart('year')}-${istPart('month')}-${istPart('day')}T${istPart('hour')}:00:00+05:30`).toISOString();
    const { data: hourlyWinRows, error: hourlyWinError } = await db.from('talkzy_coin_ledger')
      .select('user_id,amount').eq('event_type', 'three_patti_win').gte('created_at', istHourStart);
    if (hourlyWinError) throw hourlyWinError;
    const hourlyTotals = new Map();
    for (const row of hourlyWinRows || []) {
      hourlyTotals.set(row.user_id, (hourlyTotals.get(row.user_id) || 0) + Number(row.amount || 0));
    }
    const hourlyTop = [...hourlyTotals.entries()]
      .filter(([, total]) => total > 0)
      .sort((a, b) => b[1] - a[1]).slice(0, 3);
    const hourlyIds = hourlyTop.map(([id]) => id);
    const { data: hourlyProfiles, error: hourlyProfilesError } = hourlyIds.length
      ? await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id', hourlyIds)
      : { data: [], error: null };
    if (hourlyProfilesError) throw hourlyProfilesError;
    const hourlyProfileMap = new Map((hourlyProfiles || []).map(item => [item.id, item]));
    const hourlyWinnersPayload = hourlyTop.map(([userId, total]) => ({
      user_id: userId,
      display_name: hourlyProfileMap.get(userId)?.display_name || 'Player',
      avatar_url: hourlyProfileMap.get(userId)?.avatar_url || null,
      total_won: Math.round(total)
    }));
    const betsBySeat = { A: 0, B: 0, C: 0 };
    const potBySeat = { A: 0, B: 0, C: 0 };
    for (const bet of myBets || []) betsBySeat[bet.seat] += Number(bet.amount || 0);
    for (const bet of roundBets || []) potBySeat[bet.seat] += Number(bet.amount || 0);
    res.set('Cache-Control','no-store').json({
      round: clock, hands: ['highlight','result','completed'].includes(round.phase) ? round.hands : null, winning_seat: ['highlight','result','completed'].includes(round.phase) ? round.winning_seat : null,
      balance: Number(wallet?.balance || 0), today_winning: todayWinning, my_bets: betsBySeat, pot_by_seat: potBySeat,
      total_online: (onlineRows || []).length, hourly_winners: hourlyWinnersPayload
    });
  } catch (error) {
    console.error('3 Patti state error:', error.message);
    res.status(503).json({ error: '3 Patti is temporarily unavailable.' });
  }
});

app.post('/api/games/three-patti/bet', userAuth, async (req, res) => {
  const seat = String(req.body?.seat || '');
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['A','B','C'].includes(seat) || ![100,1000,10000,50000,100000].includes(amount)
    || requestKey.length < 12 || requestKey.length > 120) {
    return res.status(400).json({ error: 'Choose a valid seat and chip amount.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_three_patti_place_bet', {
      p_user_id: req.talkzyUser.id, p_seat: seat, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting is closed. Wait for the next round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid 3 Patti bet.' });
      throw error;
    }
    res.set('Cache-Control','no-store').json(data || {});
  } catch (error) {
    console.error('3 Patti bet error:', error.message);
    res.status(503).json({ error: 'Your 3 Patti bet could not be processed. Please retry.' });
  }
});

app.get('/api/games/three-patti/history', userAuth, async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit,10) || 30,100));
    const offset = Math.max(0, Number.parseInt(req.query.offset,10) || 0);
    const { data, error } = await db.from('talkzy_greedy_history')
      .select('payload,source_created_at,id')
      .eq('game_key','three_patti').eq('user_id',req.talkzyUser.id)
      .order('source_created_at',{ascending:false}).order('id',{ascending:false})
      .range(offset,offset+limit);
    if (error) throw error;
    const rows=data || [];
    res.set('Cache-Control','no-store').json({history:rows.slice(0,limit).map(row=>row.payload),hasMore:rows.length>limit});
  } catch (error) {
    console.error('3 Patti history error:', error.message);
    res.status(503).json({ error: 'Could not load 3 Patti history.' });
  }
});

/* 3 Patti autonomous round driver. The DB function safely catches up missed phases. */
let greedyClockDriverBusy = false;
async function advanceGreedyGameClocks() {
  if (greedyClockDriverBusy) return;
  greedyClockDriverBusy = true;
  try {
    const result = await pool.query('select public.talkzy_game_clock_dispatcher() as result');
    const games = result.rows?.[0]?.result?.games || {};
    const failed = Object.entries(games).filter(([, status]) => status !== 'ok');
    if (failed.length) console.error('TALKZY Greedy clock failures:', failed.map(([game]) => game).join(', '));
  } catch (error) {
    console.error('TALKZY Greedy clock dispatcher error:', error.message);
  } finally {
    greedyClockDriverBusy = false;
  }
}
function startGreedyGameClockDriver() {
  if (globalThis.__talkzyGreedyClockDriverStarted) return;
  globalThis.__talkzyGreedyClockDriverStarted = true;
  advanceGreedyGameClocks();
  setInterval(advanceGreedyGameClocks, 1000);
}

let threePattiDriverBusy = false;
async function advanceThreePattiClock() {
  if (threePattiDriverBusy) return;
  threePattiDriverBusy = true;
  try {
    await pool.query('select public.talkzy_three_patti_cron_tick()');
  } catch (error) {
    console.error('3 Patti clock driver error:', error.message);
  } finally {
    threePattiDriverBusy = false;
  }
}
function startThreePattiClockDriver() {
  if (globalThis.__talkzyThreePattiDriverStarted) return;
  globalThis.__talkzyThreePattiDriverStarted = true;
  advanceThreePattiClock();
  setInterval(advanceThreePattiClock, 5000);
}

/* Crash Rocket background clock. Keep rounds moving even when no player is polling the API.
   The database tick owns phase transitions and settlement timing; this process only invokes it. */
let crashRocketClockBusy = false;
async function advanceCrashRocketClock() {
  if (crashRocketClockBusy) return;
  crashRocketClockBusy = true;
  try {
    // Refresh the provisional result during the 20-second betting window before
    // the autonomous tick closes betting and locks the last available result.
    await pool.query('select public.talkzy_crash_rocket_provisional_tick()');
    await pool.query('select public.talkzy_crash_rocket_autonomous_tick()');
  } catch (error) {
    console.error('Crash Rocket clock driver error:', error.message);
  } finally {
    crashRocketClockBusy = false;
  }
}
function startCrashRocketClockDriver() {
  if (globalThis.__talkzyCrashRocketClockStarted) return;
  globalThis.__talkzyCrashRocketClockStarted = true;
  advanceCrashRocketClock();
  setInterval(advanceCrashRocketClock, 1000);
}

/* Crash Rocket autonomous round driver. All crash points are generated server-side with crypto RNG. */
const CRASH_ROCKET_GROWTH_PER_SECOND = 1.06;
async function advanceCrashRocketRound() {
  const { data: active, error: activeError } = await db.from('talkzy_crash_rocket_rounds')
    .select('id,phase,flight_started_at,crashed_at,result_ends_at,crash_multiplier')
    .not('phase', 'in', '(completed,blocked)')
    .order('round_number', { ascending: false }).limit(1).maybeSingle();
  if (activeError) throw activeError;

  if (active) {
    const now = Date.now();
    const flightStart = Date.parse(active.flight_started_at);
    const elapsed = Math.max(0, (now - flightStart) / 1000);
    const currentMultiplier = active.phase === 'betting' || elapsed < 1
      ? 0
      : Math.min(Number(active.crash_multiplier), Math.round(Math.pow(CRASH_ROCKET_GROWTH_PER_SECOND, elapsed) * 100) / 100);
    const { data: advanced, error: advanceError } = await db.rpc('talkzy_crash_rocket_record_second', {
      p_round_id: active.id, p_multiplier: currentMultiplier
    });
    if (advanceError) throw advanceError;
    if (advanced?.phase !== 'completed') return advanced;
  }

  // The database refreshes a provisional crash point every second during betting.
  // A safe 30x placeholder keeps the round in flight until the DB trigger locks
  // the latest provisional value exactly when betting closes.
  const crashMultiplier = 30;
  const flightSeconds = Math.max(0.1, Math.log(crashMultiplier) / Math.log(CRASH_ROCKET_GROWTH_PER_SECOND));
  const { data: started, error: startError } = await db.rpc('talkzy_crash_rocket_start_round', {
    p_crash_multiplier: crashMultiplier, p_flight_seconds: flightSeconds
  });
  if (startError) throw startError;

  const roundId = started?.round_id;
  if (roundId) {
    const { data: advanced, error: advanceError } = await db.rpc('talkzy_crash_rocket_record_second', {
      p_round_id: roundId, p_multiplier: 0
    });
    if (advanceError) throw advanceError;
    return advanced;
  }
  return started;
}

/* Crash Rocket: universal shared game API. All identity comes from verified Appwrite authentication. */
app.get('/api/games/crash-rocket/state', userAuth, async (req, res) => {
  try {
    await advanceCrashRocketRound();
    const { data, error } = await db.rpc('talkzy_crash_rocket_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || { enabled: true, round: null, balance: 0 });
  } catch (error) {
    console.error('Crash Rocket state error:', error.message);
    res.status(503).json({ error: 'Crash Rocket is temporarily unavailable.' });
  }
});

app.post('/api/games/crash-rocket/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (![1000,10000,100000,500000,1000000].includes(amount)) return res.status(400).json({ error: 'Choose one of the available Crash Rocket bet amounts.' });
  if (requestKey.length < 12 || requestKey.length > 120) return res.status(400).json({ error: 'A valid unique bet request is required.' });
  try {
    await advanceCrashRocketRound();
    const { data, error } = await db.rpc('talkzy_crash_rocket_place_bet', {
      p_user_id: req.talkzyUser.id, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/FOUNDER_INSUFFICIENT_FUNDS|FOUNDER_RESERVE_REQUIRED/i.test(message)) return res.status(409).json({ error: 'Crash Rocket betting is paused until the Founder Account has enough reserve to cover the maximum 30.00x cashout.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting is closed. Wait for the next global round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid Crash Rocket bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Crash Rocket bet error:', error.message);
    res.status(503).json({ error: 'Your Crash Rocket bet could not be processed. Please retry.' });
  }
});

app.post('/api/games/crash-rocket/cashout', userAuth, fruitBetLimiter, async (req, res) => {
  const roundId = String(req.body?.roundId || '');
  const requestKey = String(req.body?.requestKey || '');
  if (!/^[0-9a-f-]{36}$/i.test(roundId) || requestKey.length < 12 || requestKey.length > 120) {
    return res.status(400).json({ error: 'A valid round and cashout request are required.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_crash_rocket_cashout', {
      p_user_id: req.talkzyUser.id, p_round_id: roundId, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/CRASH_ALREADY_OCCURRED/i.test(message)) return res.status(409).json({ error: 'The rocket has already crashed.' });
      if (/NO_ACTIVE_BET/i.test(message)) return res.status(409).json({ error: 'You have no active bet in this round.' });
      if (/ALREADY_CASHED_OUT/i.test(message)) return res.status(409).json({ error: 'You already collected this round.' });
      if (/FOUNDER_INSUFFICIENT_FUNDS/i.test(message)) return res.status(409).json({ error: 'The Founder Account does not have enough coins to complete this cashout. Contact TALKZY support.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Crash Rocket cashout error:', error.message);
    res.status(503).json({ error: 'Cashout could not be completed. Please retry.' });
  }
});

app.get('/api/games/crash-rocket/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 30, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.from('talkzy_greedy_history')
      .select('payload,source_created_at,id')
      .eq('game_key', 'crash_rocket').eq('user_id', req.talkzyUser.id)
      .order('source_created_at', { ascending: false }).order('id', { ascending: false })
      .range(offset, offset + limit);
    if (error) throw error;
    const rows = data || [];
    res.set('Cache-Control', 'no-store').json({
      history: rows.slice(0, limit).map(row => row.payload),
      hasMore: rows.length > limit
    });
  } catch (error) {
    console.error('Crash Rocket history error:', error.message);
    res.status(503).json({ error: 'Could not load Crash Rocket history.' });
  }
});

app.get('/api/games/crash-rocket/top-winners', userAuth, async (req, res) => {
  try {
    const indiaNow = new Date(Date.now() + 330 * 60 * 1000);
    const dayStart = new Date(Date.UTC(indiaNow.getUTCFullYear(), indiaNow.getUTCMonth(), indiaNow.getUTCDate()) - 330 * 60 * 1000).toISOString();
    const { data, error } = await db.from('talkzy_crash_rocket_cashouts')
      .select('user_id,payout_amount,invested_amount,cashout_multiplier,collected_at')
      .gte('collected_at', dayStart).order('payout_amount', { ascending: false }).limit(30);
    if (error) throw error;
    const ids = [...new Set((data || []).map(row => row.user_id))];
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const byId = new Map((profiles || []).map(profile => [profile.id, profile]));
    res.set('Cache-Control', 'no-store').json({ winners: (data || []).map(row => ({ ...row, profile: byId.get(row.user_id) || null })) });
  } catch (error) {
    console.error('Crash Rocket leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Crash Rocket winners.' });
  }
});

// Founder-only configuration is persisted but deliberately cannot activate live rounds yet.
app.get('/api/owner/crash-rocket/settings', ownerAuth, async (req, res) => {
  try {
    const [{ data, error }, { data: wallet, error: walletError }] = await Promise.all([
      db.from('talkzy_crash_rocket_settings').select('*').eq('singleton', true).single(),
      db.from('talkzy_founder_wallet').select('balance,updated_at').eq('account_key', 'founder').single()
    ]);
    if (error) throw error;
    if (walletError) throw walletError;
    res.set('Cache-Control', 'no-store').json({ settings: data, founder_account: wallet });
  } catch (error) {
    console.error('Crash Rocket Founder settings read error:', error.message);
    res.status(503).json({ error: 'Could not load Crash Rocket Founder settings.' });
  }
});

app.put('/api/owner/crash-rocket/settings', ownerAuth, async (req, res) => {
  const criteria = req.body?.resultCriteria;
  if (!criteria || typeof criteria !== 'object' || Array.isArray(criteria) || Buffer.byteLength(JSON.stringify(criteria), 'utf8') > 8000) {
    return res.status(400).json({ error: 'Provide a valid result-criteria object (maximum 8 KB).' });
  }
  try {
    const { data: previous, error: readError } = await db.from('talkzy_crash_rocket_settings')
      .select('criteria_version').eq('singleton', true).single();
    if (readError) throw readError;
    const { data, error } = await db.from('talkzy_crash_rocket_settings').update({
      result_criteria: criteria, criteria_version: Number(previous.criteria_version || 0) + 1,
      configured_at: new Date().toISOString(), enabled: false, updated_at: new Date().toISOString()
    }).eq('singleton', true).select('*').single();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      saved: true, enabled: false, settings: data,
      notice: 'Criteria saved. Live rounds remain locked until the criteria interpreter and cashout curve are configured.'
    });
  } catch (error) {
    console.error('Crash Rocket Founder criteria save error:', error.message);
    res.status(503).json({ error: 'Could not save Crash Rocket result criteria.' });
  }
});



/* CP Space persistence and invitation API. */
let cpSpaceSchemaReady = null;
async function ensureCPSpaceSchema() {
  if (!cpSpaceSchemaReady) cpSpaceSchemaReady = pool.query(
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_rings (id text PRIMARY KEY,name text NOT NULL,icon text NOT NULL DEFAULT '💍',price bigint NOT NULL DEFAULT 0 CHECK(price>=0),active boolean NOT NULL DEFAULT true,sort_order integer NOT NULL DEFAULT 0,updated_at timestamptz NOT NULL DEFAULT now());" +
    "INSERT INTO public.talkzy_cp_rings(id,name,icon,price,sort_order) VALUES ('rose','Rose Ring','🌹',0,1),('heart','Heart Ring','💗',0,2),('diamond','Diamond Ring','💎',0,3),('crown','Crown Ring','👑',0,4) ON CONFLICT(id) DO NOTHING;" +
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),sender_id uuid NOT NULL,recipient_id uuid NOT NULL,ring_id text NOT NULL,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','cancelled','expired')),created_at timestamptz NOT NULL DEFAULT now(),responded_at timestamptz,expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',CHECK(sender_id<>recipient_id));" +
    "CREATE INDEX IF NOT EXISTS talkzy_cp_requests_recipient_idx ON public.talkzy_cp_requests(recipient_id,status,created_at DESC);" +
    "CREATE UNIQUE INDEX IF NOT EXISTS talkzy_cp_one_pending_pair_idx ON public.talkzy_cp_requests(sender_id,recipient_id) WHERE status='pending';" +
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_relationships (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_a uuid NOT NULL,user_b uuid NOT NULL,ring_id text NOT NULL,cp_value bigint NOT NULL DEFAULT 0 CHECK(cp_value>=0),level integer NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 6),bound_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_a),UNIQUE(user_b),CHECK(user_a<user_b));"
  ).catch(error=>{cpSpaceSchemaReady=null;throw error;});
  return cpSpaceSchemaReady;
}
function cpPair(a,b){return String(a)<String(b)?[a,b]:[b,a];}

app.get('/api/cp/rings',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query('SELECT id,name,icon,price FROM public.talkzy_cp_rings WHERE active=true ORDER BY sort_order,name');res.set('Cache-Control','no-store').json({rings:r.rows.map(x=>({...x,price:Number(x.price)}))});}
  catch(e){console.error('CP rings:',e.message);res.status(503).json({error:'CP Ring Gallery is temporarily unavailable.'});}
});
app.get('/api/cp/contacts',userAuth,async(req,res)=>{
  const q=String(req.query.q||'').trim().slice(0,60);
  try{await ensureCPSpaceSchema();const r=await pool.query(
    "SELECT p.id AS user_id,p.talkzy_id,p.display_name,p.avatar_url FROM public.talkzy_profiles p WHERE p.id<>$1 AND ($2='' OR p.display_name ILIKE '%'||$2||'%' OR p.talkzy_id::text LIKE '%'||$2||'%') AND NOT EXISTS(SELECT 1 FROM public.talkzy_cp_relationships x WHERE x.user_a=p.id OR x.user_b=p.id) ORDER BY p.display_name NULLS LAST LIMIT 100",
    [req.talkzyUser.id,q]);res.set('Cache-Control','no-store').json({contacts:r.rows});}
  catch(e){console.error('CP contacts:',e.message);res.status(503).json({error:'Could not load TALKZY users.'});}
});
app.get('/api/cp/relationship',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();
    const r=await pool.query("SELECT x.id,x.ring_id,x.cp_value,x.level,x.bound_at,p.id AS partner_id,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_relationships x JOIN public.talkzy_profiles p ON p.id=CASE WHEN x.user_a=$1 THEN x.user_b ELSE x.user_a END WHERE x.user_a=$1 OR x.user_b=$1 LIMIT 1",[req.talkzyUser.id]);
    const incoming=await pool.query("SELECT q.id,q.sender_id,q.ring_id,q.created_at,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_requests q JOIN public.talkzy_profiles p ON p.id=q.sender_id WHERE q.recipient_id=$1 AND q.status='pending' AND q.expires_at>now() ORDER BY q.created_at DESC LIMIT 20",[req.talkzyUser.id]);
    const outgoing=await pool.query("SELECT q.id,q.recipient_id,q.ring_id,q.created_at,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_requests q JOIN public.talkzy_profiles p ON p.id=q.recipient_id WHERE q.sender_id=$1 AND q.status='pending' AND q.expires_at>now() ORDER BY q.created_at DESC LIMIT 20",[req.talkzyUser.id]);
    const x=r.rows[0];res.set('Cache-Control','no-store').json({relationship:x?{id:x.id,ring_id:x.ring_id,cp_value:Number(x.cp_value),level:Number(x.level),bound_at:x.bound_at,partner:{user_id:x.partner_id,display_name:x.display_name,avatar_url:x.avatar_url,talkzy_id:x.talkzy_id}}:null,incoming_requests:incoming.rows,outgoing_requests:outgoing.rows});
  }catch(e){console.error('CP relationship:',e.message);res.status(503).json({error:'Could not load CP Space information.'});}
});
app.get('/api/cp/public/:userId',userAuth,async(req,res)=>{
  const target=String(req.params.userId||'');
  if(!/^[0-9a-f-]{36}$/i.test(target)) return res.status(400).json({error:'Invalid profile.'});
  try{
    await ensureCPSpaceSchema();
    const r=await pool.query("SELECT x.id,x.level,x.cp_value,x.bound_at,p.id AS partner_id,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_relationships x JOIN public.talkzy_profiles p ON p.id=CASE WHEN x.user_a=$1 THEN x.user_b ELSE x.user_a END WHERE x.user_a=$1 OR x.user_b=$1 LIMIT 1",[target]);
    const x=r.rows[0];
    res.set('Cache-Control','no-store').json({relationship:x?{id:x.id,level:Number(x.level),cp_value:Number(x.cp_value),bound_at:x.bound_at,partner:{user_id:x.partner_id,display_name:x.display_name,avatar_url:x.avatar_url,talkzy_id:x.talkzy_id}}:null});
  }catch(e){console.error('Public CP profile:',e.message);res.status(503).json({error:'CP certificate is temporarily unavailable.'});}
});

app.post('/api/cp/requests',userAuth,async(req,res)=>{
  const partner=String(req.body?.partner_id||''),ring=String(req.body?.ring_id||'');
  if(!/^[0-9a-f-]{36}$/i.test(partner)||!/^[A-Za-z0-9._:-]{1,80}$/.test(ring)||partner===req.talkzyUser.id)return res.status(400).json({error:'Select a valid TALKZY user and CP ring.'});
  const client=await pool.connect();
  try{await ensureCPSpaceSchema();await client.query('BEGIN');
    const lockIds=[req.talkzyUser.id,partner].sort();
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[0]]);
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[1]]);
    const exists=await client.query('SELECT id FROM public.talkzy_profiles WHERE id=ANY($1::uuid[])',[ [req.talkzyUser.id,partner] ]);
    const ringRow=await client.query('SELECT id FROM public.talkzy_cp_rings WHERE id=$1 AND active=true',[ring]);
    if(exists.rowCount!==2||!ringRow.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'Selected user or ring is unavailable.'});}
    const occupied=await client.query('SELECT id FROM public.talkzy_cp_relationships WHERE user_a=ANY($1::uuid[]) OR user_b=ANY($1::uuid[]) LIMIT 1',[ [req.talkzyUser.id,partner] ]);
    if(occupied.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'You or this user already has a CP relationship.'});}
    const prior=await client.query("SELECT id FROM public.talkzy_cp_requests WHERE status='pending' AND expires_at>now() AND ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1)) LIMIT 1",[req.talkzyUser.id,partner]);
    if(prior.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'A CP invitation between these users is already pending.'});}
    const created=await client.query('INSERT INTO public.talkzy_cp_requests(sender_id,recipient_id,ring_id) VALUES($1,$2,$3) RETURNING id,expires_at',[req.talkzyUser.id,partner,ring]);
    await client.query('COMMIT');res.status(201).set('Cache-Control','no-store').json({sent:true,request:created.rows[0],message:'CP request sent. The other user must accept within 24 hours.'});
  }catch(e){try{await client.query('ROLLBACK')}catch{}console.error('CP request:',e.message);res.status(503).json({error:'Could not send the CP invitation.'});}finally{client.release();}
});
app.post('/api/cp/requests/:requestId/respond',userAuth,async(req,res)=>{
  const id=String(req.params.requestId||''),accept=req.body?.accept===true;
  if(!/^[0-9a-f-]{36}$/i.test(id))return res.status(400).json({error:'Invalid CP request.'});
  const client=await pool.connect();
  try{await ensureCPSpaceSchema();await client.query('BEGIN');
    const got=await client.query("SELECT * FROM public.talkzy_cp_requests WHERE id=$1 AND recipient_id=$2 AND status='pending' AND expires_at>now() FOR UPDATE",[id,req.talkzyUser.id]);
    if(!got.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'This CP invitation has expired or is unavailable.'});}
    const q=got.rows[0];
    const lockIds=[q.sender_id,q.recipient_id].sort();
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[0]]);
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[1]]);
    if(accept){
      const pair=cpPair(q.sender_id,q.recipient_id);
      const occupied=await client.query('SELECT id FROM public.talkzy_cp_relationships WHERE user_a=ANY($1::uuid[]) OR user_b=ANY($1::uuid[]) LIMIT 1',[pair]);
      if(occupied.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'One of these users already has a CP relationship.'});}
      const rel=await client.query('INSERT INTO public.talkzy_cp_relationships(user_a,user_b,ring_id) VALUES($1,$2,$3) RETURNING id,ring_id,cp_value,level,bound_at',[pair[0],pair[1],q.ring_id]);
      await client.query("UPDATE public.talkzy_cp_requests SET status='accepted',responded_at=now() WHERE id=$1",[id]);
      await client.query("UPDATE public.talkzy_cp_requests SET status='cancelled',responded_at=now() WHERE status='pending' AND (sender_id=ANY($1::uuid[]) OR recipient_id=ANY($1::uuid[])) AND id<>$2",[pair,id]);
      await client.query('COMMIT');return res.set('Cache-Control','no-store').json({accepted:true,relationship:rel.rows[0]});
    }
    await client.query("UPDATE public.talkzy_cp_requests SET status='declined',responded_at=now() WHERE id=$1",[id]);
    await client.query('COMMIT');res.set('Cache-Control','no-store').json({declined:true});
  }catch(e){try{await client.query('ROLLBACK')}catch{}console.error('CP respond:',e.message);res.status(503).json({error:'Could not process this CP invitation.'});}finally{client.release();}
});
app.post('/api/cp/requests/:requestId/cancel',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query("UPDATE public.talkzy_cp_requests SET status='cancelled',responded_at=now() WHERE id=$1 AND sender_id=$2 AND status='pending' RETURNING id",[req.params.requestId,req.talkzyUser.id]);if(!r.rowCount)return res.status(404).json({error:'Pending CP invitation not found.'});res.json({cancelled:true});}
  catch(e){console.error('CP cancel:',e.message);res.status(503).json({error:'Could not cancel the CP invitation.'});}
});
app.post('/api/cp/unbind',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query('DELETE FROM public.talkzy_cp_relationships WHERE user_a=$1 OR user_b=$1 RETURNING id',[req.talkzyUser.id]);if(!r.rowCount)return res.status(404).json({error:'No active CP relationship was found.'});res.set('Cache-Control','no-store').json({unbound:true});}
  catch(e){console.error('CP unbind:',e.message);res.status(503).json({error:'Could not end the CP relationship.'});}
});

/* Dynamic Prop Store. Catalogue is Founder-managed and fetched live by every client. */
let propStoreSchemaReady = null;
async function ensurePropStoreSchema() {
  if (!propStoreSchemaReady) {
    propStoreSchemaReady = pool.query(`
      CREATE TABLE IF NOT EXISTS public.talkzy_prop_catalog (
        id text PRIMARY KEY,
        category text NOT NULL CHECK (category IN ('Headwear','Mount','LUDO','Relationships','Room Chat')),
        sub_category text, name text NOT NULL, image_url text, price bigint CHECK (price IS NULL OR price >= 0),
        active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS talkzy_prop_catalog_visible_idx ON public.talkzy_prop_catalog(active,category,sort_order);
      ALTER TABLE public.talkzy_prop_catalog ADD COLUMN IF NOT EXISTS sub_category text;
      CREATE TABLE IF NOT EXISTS public.talkzy_user_props (
        user_id uuid NOT NULL, product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id),
        quantity integer NOT NULL DEFAULT 1 CHECK(quantity > 0), acquired_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,product_id)
      );
      CREATE TABLE IF NOT EXISTS public.talkzy_prop_purchases (
        id bigserial PRIMARY KEY, user_id uuid NOT NULL,
        product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id),
        request_key text NOT NULL, amount bigint NOT NULL CHECK(amount >= 0),
        created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,request_key)
      );
      CREATE TABLE IF NOT EXISTS public.talkzy_user_prop_equipment (
        user_id uuid NOT NULL, category text NOT NULL CHECK(category IN ('Headwear','Mount','LUDO','Relationships','Room Chat')),
        product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id) ON DELETE CASCADE,
        equipped_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,category)
      );
    `).catch(error => { propStoreSchemaReady = null; throw error; });
  }
  return propStoreSchemaReady;
}

app.get('/api/props/catalog', async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const result = await pool.query(
      "SELECT id,category,sub_category,name,image_url,price,active,sort_order FROM public.talkzy_prop_catalog WHERE active=true ORDER BY category,sort_order,name"
    );
    res.set('Cache-Control','no-store').json({ items: result.rows.map(row => ({...row, price: row.price == null ? null : Number(row.price)})) });
  } catch (error) {
    console.error('Prop Store catalogue error:', error.message);
    res.status(503).json({ error: 'Prop Store is temporarily unavailable.' });
  }
});

app.get('/api/props/inventory', userAuth, async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const [items, wallet] = await Promise.all([
      pool.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
        (e.product_id IS NOT NULL) AS is_equipped
        FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
        LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
        WHERE p.user_id=$1 ORDER BY p.acquired_at DESC`, [req.talkzyUser.id]),
      pool.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1', [req.talkzyUser.id])
    ]);
    res.set('Cache-Control','no-store').json({ items: items.rows, balance: Number(wallet.rows[0]?.balance || 0) });
  } catch (error) {
    console.error('Prop Store inventory error:', error.message);
    res.status(503).json({ error: 'Could not load your Backpack or wallet balance.' });
  }
});

app.post('/api/props/purchase', userAuth, async (req, res) => {
  const productId = String(req.body?.productId || '').trim();
  const requestKey = String(req.body?.requestKey || '').trim();
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(productId) || requestKey.length < 12 || requestKey.length > 160) {
    return res.status(400).json({ error: 'Choose a valid prop and retry the purchase.' });
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    const previous = await client.query(
      'SELECT amount FROM public.talkzy_prop_purchases WHERE user_id=$1 AND request_key=$2',
      [req.talkzyUser.id, requestKey]
    );
    if (previous.rowCount) {
      const wallet = await client.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1', [req.talkzyUser.id]);
      const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
        (e.product_id IS NOT NULL) AS is_equipped
        FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
        LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
        WHERE p.user_id=$1`, [req.talkzyUser.id]);
      await client.query('COMMIT');
      return res.set('Cache-Control','no-store').json({ already_processed:true, balance:Number(wallet.rows[0]?.balance || 0), inventory:inventory.rows });
    }
    const product = await client.query(
      'SELECT id,name,price,active FROM public.talkzy_prop_catalog WHERE id=$1 FOR SHARE', [productId]
    );
    if (!product.rowCount || !product.rows[0].active || product.rows[0].price == null) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'This prop is not published for purchase yet.' });
    }
    const price = Number(product.rows[0].price);
    if (!Number.isSafeInteger(price) || price < 0) throw new Error('Invalid catalogue price');
    const wallet = await client.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1 FOR UPDATE', [req.talkzyUser.id]);
    if (!wallet.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Your TALKZY wallet is not ready yet.' });
    }
    const currentBalance = Number(wallet.rows[0].balance || 0);
    if (currentBalance < price) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Not enough coins in your TALKZY wallet.', balance:currentBalance });
    }
    const debit = await client.query(
      'UPDATE public.talkzy_wallets SET balance=balance-$2,updated_at=now() WHERE user_id=$1 AND balance >= $2 RETURNING balance',
      [req.talkzyUser.id, price]
    );
    if (!debit.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Not enough coins in your TALKZY wallet.' });
    }
    await client.query(
      'INSERT INTO public.talkzy_prop_purchases(user_id,product_id,request_key,amount) VALUES($1,$2,$3,$4)',
      [req.talkzyUser.id, productId, requestKey, price]
    );
    await client.query(
      `INSERT INTO public.talkzy_user_props(user_id,product_id,quantity)
       VALUES($1,$2,1) ON CONFLICT(user_id,product_id)
       DO UPDATE SET quantity=public.talkzy_user_props.quantity+1,updated_at=now()`,
      [req.talkzyUser.id, productId]
    );
    await client.query(
      `INSERT INTO public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
       VALUES($1,$2,$3,'prop_purchase',$4,$5)`,
      [req.talkzyUser.id, -price, Number(debit.rows[0].balance), requestKey, 'Prop Store purchase: '+product.rows[0].name]
    );
    const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
      (e.product_id IS NOT NULL) AS is_equipped
      FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
      WHERE p.user_id=$1`, [req.talkzyUser.id]);
    await client.query('COMMIT');
    res.set('Cache-Control','no-store').json({ purchased:true, balance:Number(debit.rows[0].balance), inventory:inventory.rows });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Prop Store purchase error:', error.message);
    res.status(503).json({ error: 'Purchase could not be completed. No successful purchase was recorded.' });
  } finally {
    client.release();
  }
});

app.post('/api/props/equip', userAuth, async (req, res) => {
  const productId = String(req.body?.productId || '').trim();
  const enabled = req.body?.enabled !== false;
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(productId)) {
    return res.status(400).json({ error: 'Choose a valid owned prop.' });
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    const owned = await client.query(`SELECT c.id,c.category FROM public.talkzy_user_props p
      JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      WHERE p.user_id=$1 AND p.product_id=$2 AND c.active=true FOR UPDATE`,
      [req.talkzyUser.id, productId]);
    if (!owned.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'This prop is not in your Backpack.' });
    }
    const { category } = owned.rows[0];
    if (enabled) {
      await client.query(`INSERT INTO public.talkzy_user_prop_equipment(user_id,category,product_id)
        VALUES($1,$2,$3) ON CONFLICT(user_id,category)
        DO UPDATE SET product_id=EXCLUDED.product_id,equipped_at=now()`,
        [req.talkzyUser.id, category, productId]);
    } else {
      await client.query('DELETE FROM public.talkzy_user_prop_equipment WHERE user_id=$1 AND product_id=$2',
        [req.talkzyUser.id, productId]);
    }
    const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
      (e.product_id IS NOT NULL) AS is_equipped
      FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
      WHERE p.user_id=$1 ORDER BY p.acquired_at DESC`, [req.talkzyUser.id]);
    await client.query('COMMIT');
    return res.set('Cache-Control','no-store').json({ success:true, inventory:inventory.rows });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Prop equip error:', error.message);
    return res.status(503).json({ error: 'Could not update your equipped prop.' });
  } finally { client.release(); }
});

app.get('/api/owner/props/catalog', ownerAuth, async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const result = await pool.query(
      'SELECT id,category,sub_category,name,image_url,price,active,sort_order,updated_at FROM public.talkzy_prop_catalog ORDER BY category,sort_order,name'
    );
    res.set('Cache-Control','no-store').json({
      items: result.rows.map(row => ({...row, price: row.price == null ? null : Number(row.price)}))
    });
  } catch (error) {
    console.error('Founder Prop Store catalogue read error:', error.message);
    res.status(503).json({ error: 'Could not load the Founder Prop Store catalogue.' });
  }
});

/* Founder Panel writes the shared catalogue; changes are live for all clients. */
app.put('/api/owner/props/catalog', ownerAuth, async (req, res) => {
  const items = req.body?.items;
  if (!Array.isArray(items) || items.length > 300) {
    return res.status(400).json({ error: 'Send a catalogue items array (maximum 300 props).' });
  }
  const allowedCategories = new Set(['Headwear','Mount','LUDO','Relationships','Room Chat']);
  for (const item of items) {
    if (!item || !/^[A-Za-z0-9._:-]{1,100}$/.test(String(item.id || ''))
      || !allowedCategories.has(item.category) || (item.sub_category != null && String(item.sub_category).length > 40) || !String(item.name || '').trim()
      || String(item.name).length > 100
      || (item.price !== null && item.price !== undefined && (!Number.isSafeInteger(Number(item.price)) || Number(item.price) < 0))
      || (item.image_url && (!/^https:\/\//i.test(item.image_url) || String(item.image_url).length > 2000))) {
      return res.status(400).json({ error: 'One or more prop entries contain invalid fields.' });
    }
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    for (const item of items) {
      await client.query(`INSERT INTO public.talkzy_prop_catalog(id,category,sub_category,name,image_url,price,active,sort_order,updated_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,now())
        ON CONFLICT(id) DO UPDATE SET category=EXCLUDED.category,sub_category=EXCLUDED.sub_category,name=EXCLUDED.name,image_url=EXCLUDED.image_url,
        price=EXCLUDED.price,active=EXCLUDED.active,sort_order=EXCLUDED.sort_order,updated_at=now()`,
        [item.id,item.category,item.sub_category || null,String(item.name).trim(),item.image_url || null,
         item.price === undefined ? null : item.price, item.active !== false,
         Number.isSafeInteger(Number(item.sort_order)) ? Number(item.sort_order) : 0]);
    }
    await client.query('COMMIT');
    res.set('Cache-Control','no-store').json({ saved:true, count:items.length });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Founder Prop Store catalogue save error:', error.message);
    res.status(503).json({ error: 'Could not save the Prop Store catalogue.' });
  } finally { client.release(); }
});

// Handle unexpected errors.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  // Treat malformed client JSON as a request error, not an internal server failure.
  if (error instanceof SyntaxError && error.status === 400 && Object.prototype.hasOwnProperty.call(error, 'body')) {
    return res.status(400).json({ error: 'Request body must contain valid JSON.' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }

  console.error('Unexpected server error:', error.message);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TALKZY owner backend listening on port ${PORT}`);
    startGreedyGameClockDriver();
    startThreePattiClockDriver();
    // Crash Rocket is already advanced by talkzy_game_clock_dispatcher();
    // do not start a second per-second driver for the same database clocks.
  });
}

module.exports = app;

, 'i').exec(String(channel));
  const roomId = privateMatch?.[1] || roomMatch?.[1];
  if (!roomId) return false;
  const room = await getRoom(roomId);
  if (!room || !(await canEnterRoom(room, userId))) return false;
  if (privateMatch) {
    const hostId = privateMatch[3];
    const recipientId = privateMatch[4];
    if (operation === 'read') return userId === recipientId;
    return userId === hostId && payload?.userId === hostId && payload?.recipientId === recipientId;
  }
  return operation === 'read' || payload?.userId === userId;
}

app.post('/api/realtime/broadcast', userAuth, async (req, res) => {
  try {
    const channel = String(req.body?.channel || '').slice(0, 120);
    const event = String(req.body?.event || '').slice(0, 80);
    const payload = req.body?.payload && typeof req.body.payload === 'object' ? req.body.payload : {};
    if (!channel || !event || Buffer.byteLength(JSON.stringify(payload)) > 12000) {
      return res.status(400).json({ error: 'Invalid realtime event.' });
    }
    if (!(await canAccessRealtimeChannel(channel, req.talkzyUser.id))) return res.status(403).json({ error: 'Enter the room to use its game channel.' });
    await ensureTalkzyBroadcastTable();
    const result = await pool.query(
      'INSERT INTO public.talkzy_api_broadcast_events(channel,event,payload,sender_id) VALUES($1,$2,$3::jsonb,$4) RETURNING id',
      [channel, event, JSON.stringify(payload), req.talkzyUser.id]
    );
    res.json({ id: result.rows[0].id });
  } catch (error) {
    console.error('TALKZY realtime broadcast failed:', error.message);
    res.status(503).json({ error: 'Realtime event could not be sent.' });
  }
});

app.get('/api/realtime/broadcast', userAuth, async (req, res) => {
  try {
    const channel = String(req.query.channel || '').slice(0, 120);
    const afterParam = String(req.query.after || '0');
    if (!channel) return res.status(400).json({ error: 'Realtime channel is required.' });
    if (!(await canAccessRealtimeChannel(channel, req.talkzyUser.id))) return res.status(403).json({ error: 'Enter the room to use its game channel.' });
    await ensureTalkzyBroadcastTable();
    if (afterParam === 'latest') {
      const latest = await pool.query('SELECT COALESCE(MAX(id),0) AS cursor FROM public.talkzy_api_broadcast_events WHERE channel=$1', [channel]);
      return res.json({ events: [], cursor: Number(latest.rows[0]?.cursor || 0) });
    }
    const after = Math.max(0, Number(afterParam) || 0);
    const result = await pool.query(
      'SELECT id,event,payload FROM public.talkzy_api_broadcast_events WHERE channel=$1 AND id>$2 ORDER BY id ASC LIMIT 100',
      [channel, after]
    );
    const events = result.rows.map(row => ({ id: Number(row.id), event: row.event, payload: row.payload }));
    res.json({ events, cursor: events.length ? events[events.length - 1].id : after });
  } catch (error) {
    console.error('TALKZY realtime poll failed:', error.message);
    res.status(503).json({ error: 'Realtime updates are temporarily unavailable.' });
  }
});

async function getRoom(roomId) {
  const { data, error } = await db
    .from('talkzy_rooms')
    .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, closed_at, room_talkzy_id, country_name, room_level')
    .eq('id', roomId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function isRoomAdmin(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_admins')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function isRoomMember(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_members')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function isRoomVisitor(roomId, userId) {
  const { data, error } = await db
    .from('talkzy_room_visitors')
    .select('room_id')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .gt('last_seen_at', new Date(Date.now() - 5 * 60 * 1000).toISOString())
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

async function getRoomTouristPermissions(roomId) {
  const { data, error } = await db.from('talkzy_room_settings')
    .select('tourists_on_mic, tourists_send_text, tourists_send_pic')
    .eq('room_id', roomId).maybeSingle();
  if (error) throw error;
  return data || { tourists_on_mic: true, tourists_send_text: true, tourists_send_pic: false };
}

async function canEnterRoom(room, userId) {
  if (!room || room.status !== 'active') return false;
  return room.owner_id === userId ||
    await isRoomAdmin(room.id, userId) ||
    await isRoomMember(room.id, userId) ||
    await isRoomVisitor(room.id, userId);
}

async function canManageRoom(room, userId) {
  if (!room || room.status !== 'active') return false;
  return room.owner_id === userId || await isRoomAdmin(room.id, userId);
}

async function requireRoom(req, res) {
  const room = await getRoom(req.params.roomId);

  if (!room) {
    res.status(404).json({ error: 'Room not found.' });
    return null;
  }

  return room;
}

async function removeUserRoomMusic(roomId, userId) {
  const { data: previous, error: readError } = await db.from('talkzy_room_music_state')
    .select('queue').eq('room_id', roomId).eq('user_id', userId).maybeSingle();
  if (readError) throw readError;
  const paths = (Array.isArray(previous?.queue) ? previous.queue : [])
    .map(item => item?.object_path)
    .filter(path => typeof path === 'string' && (path.startsWith(`${userId}/${roomId}/`) || /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(path)) && !path.includes('..'));
  const { error: deleteError } = await db.from('talkzy_room_music_state')
    .delete().eq('room_id', roomId).eq('user_id', userId);
  if (deleteError) throw deleteError;
  if (paths.length) {
    const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
    if (storageError) throw storageError;
  }
}

async function clearUserRoomChat(roomId, userId) {
  const { error } = await db.from('talkzy_room_chat_clears')
    .upsert({ room_id: roomId, user_id: userId, cleared_at: new Date().toISOString() }, { onConflict: 'room_id,user_id' });
  if (error) throw error;
}


// Room Level: process a 30-day validity boundary before returning the shared room state.
app.get('/api/rooms/:roomId/level', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its level.' });
    }
    const { data, error } = await db.rpc('talkzy_room_level_process_expiry', { p_room_id: room.id });
    if (error) throw error;
    const state = Array.isArray(data) ? data[0] : data;
    res.set('Cache-Control', 'no-store').json(state || {});
  } catch (error) {
    console.error('Could not process room level:', error.message);
    res.status(500).json({ error: 'Could not load this room level.' });
  }
});

// Shared room gifts and daily IST Treasure rocket progression.
app.get('/api/rooms/:roomId/treasure', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its Treasure progress.' });
    }
    const { data, error } = await db.rpc('talkzy_room_treasure_get_state', { p_room_id: room.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Could not load room Treasure progress:', error.message);
    res.status(500).json({ error: 'Could not load this room’s Treasure progress.' });
  }
});

app.post('/api/rooms/:roomId/gifts', userAuth, roomGiftLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    if (!(await canEnterRoom(room, userId))) {
      return res.status(403).json({ error: 'Enter the room before sending a gift.' });
    }
    const giftName = String(req.body?.gift_name || '');
    const quantity = Number(req.body?.quantity);
    const recipientId = String(req.body?.recipient_id || '');
    const { data: liveGift, error: giftLookupError } = await db.from('talkzy_gift_catalog')
      .select('gift_name,active').eq('gift_name', giftName).maybeSingle();
    if (giftLookupError) throw giftLookupError;
    const allowedGifts = ['Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box'];
    if (!allowedGifts.includes(giftName) || !liveGift?.active || !Number.isInteger(quantity) || quantity < 1 || quantity > 7777 || !recipientId) {
      return res.status(400).json({ error: 'Choose a valid gift, quantity and recipient.' });
    }
    const { data, error } = await db.rpc('talkzy_room_gift_send', {
      p_room_id: room.id,
      p_user_id: userId,
      p_recipient_id: recipientId,
      p_gift_name: giftName,
      p_quantity: quantity
    });
    if (error) {
      if (/INSUFFICIENT_COINS/i.test(error.message || '')) return res.status(409).json({ error: 'Insufficient coins.' });
      if (/ROOM_UNAVAILABLE/i.test(error.message || '')) return res.status(409).json({ error: 'This room is no longer available.' });
      if (/INVALID_GIFT/i.test(error.message || '')) return res.status(400).json({ error: 'Invalid gift selection.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Could not send room gift:', error.message);
    res.status(500).json({ error: 'Could not send this gift. Your wallet was not charged.' });
  }
});

// Lucky Elephant account summary: authenticated user's main wallet and today's game winnings (IST).
app.get('/api/games/lucky-elephant/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'lucky_elephant_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Lucky Elephant wallet summary error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky Elephant account totals.' });
  }
});

// Lucky Elephant uses the same authenticated main wallet as Royal Fruit Crown.
app.get('/api/games/lucky-elephant/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_lucky_elephant_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky Elephant state error:', error.message);
    res.status(503).json({ error: 'Lucky Elephant is temporarily unavailable.' });
  }
});

// Founder-only queue for the next Lucky Elephant special result.
// The normal random-food result remains active unless the Founder queues a special result.
app.put('/api/games/lucky-elephant/special-result', ownerAuth, async (req, res) => {
  const requested = req.body?.result;
  const specialResult = requested === 'fruit_basket' ? 'Fruit Basket'
    : requested === 'chicken_biryani' ? 'Chicken Biryani'
    : requested === 'normal' ? null : undefined;
  if (specialResult === undefined) {
    return res.status(400).json({ error: 'Choose fruit_basket, chicken_biryani, or normal.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_set_next_special', {
      p_result: specialResult
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      success: true,
      queued_result: specialResult,
      cleared: specialResult === null,
      state: data || {}
    });
  } catch (error) {
    console.error('Lucky Elephant Founder special-result error:', error.message);
    res.status(503).json({ error: 'Could not update the next Lucky Elephant result.' });
  }
});

app.get('/api/games/lucky-elephant/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Lucky Elephant daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Lucky Elephant winners.' });
  }
});

app.get('/api/games/lucky-elephant/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Lucky Elephant history error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky Elephant history.' });
  }
});

app.post('/api/games/lucky-elephant/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const food = String(req.body?.food || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'].includes(food)) {
    return res.status(400).json({ error: 'Invalid food selection.' });
  }
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_lucky_elephant_place_bet', {
      p_user_id: req.talkzyUser.id, p_food: food, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky Elephant bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Jungle Kingdom uses the authenticated TALKZY main wallet and a shared global round engine.
app.get('/api/games/jungle-kingdom/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'jungle_kingdom_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Jungle Kingdom wallet summary error:', error.message);
    res.status(503).json({ error: 'Could not load your Jungle Kingdom account totals.' });
  }
});

app.get('/api/games/jungle-kingdom/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_jungle_kingdom_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_state', {
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Jungle Kingdom state error:', error.message);
    res.status(503).json({ error: 'Jungle Kingdom is temporarily unavailable.' });
  }
});

// Only the Main Owner/Founder may queue Salad or Meat for the next round.
app.put('/api/games/jungle-kingdom/special-result', ownerAuth, async (req, res) => {
  const requested = req.body?.result;
  const specialResult = requested === 'salad' ? 'Salad'
    : requested === 'meat' ? 'Meat'
    : requested === 'normal' ? null : undefined;
  if (specialResult === undefined) {
    return res.status(400).json({ error: 'Choose salad, meat, or normal.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_set_next_special', {
      p_result: specialResult
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      success: true,
      queued_result: specialResult,
      cleared: specialResult === null,
      state: data || {}
    });
  } catch (error) {
    console.error('Jungle Kingdom Founder special-result error:', error.message);
    res.status(503).json({ error: 'Could not update the next Jungle Kingdom result.' });
  }
});

app.get('/api/games/jungle-kingdom/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Jungle Kingdom daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Jungle Kingdom winners.' });
  }
});

app.get('/api/games/jungle-kingdom/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Jungle Kingdom history error:', error.message);
    res.status(503).json({ error: 'Could not load your Jungle Kingdom history.' });
  }
});

app.post('/api/games/jungle-kingdom/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const animal = String(req.body?.animal || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse'].includes(animal)) {
    return res.status(400).json({ error: 'Invalid animal selection.' });
  }
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_jungle_kingdom_place_bet', {
      p_user_id: req.talkzyUser.id, p_animal: animal, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Jungle Kingdom bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Ruby Jackpot wallet summary mirrors the established wallet-summary endpoints used by the other Greedy games.
app.get('/api/games/ruby-jackpot/wallet-summary', userAuth, async (req, res) => {
  try {
    const now = new Date();
    const istNow = new Date(now.getTime() + 330 * 60 * 1000);
    const istDayStart = new Date(Date.UTC(
      istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()
    ) - 330 * 60 * 1000).toISOString();
    const userId = req.talkzyUser.id;
    const [walletResult, winsResult] = await Promise.all([
      db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      db.from('talkzy_coin_ledger').select('amount')
        .eq('user_id', userId).eq('event_type', 'ruby_jackpot_win')
        .gte('created_at', istDayStart).gt('amount', 0)
    ]);
    if (walletResult.error) throw walletResult.error;
    if (winsResult.error) throw winsResult.error;
    const todayWins = (winsResult.data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return res.set('Cache-Control', 'no-store').json({
      balance: Number(walletResult.data?.balance || 0),
      today_wins: todayWins
    });
  } catch (error) {
    console.error('Ruby Jackpot wallet summary error:', error.message);
    return res.status(503).json({ error: 'Ruby Jackpot wallet summary is temporarily unavailable.' });
  }
});

// Ruby Jackpot uses global server-clock rounds and the authenticated TALKZY main wallet.
app.get('/api/games/ruby-jackpot/state', userAuth, async (req, res) => {
  try {
    // Round advancement is also driven by Neon scheduled job. A transient tick error
    // must not prevent users from reading their wallet and the current round.
    const { data: advancedRound, error: advanceError } =
      await db.rpc('talkzy_ruby_jackpot_advance_round');
    if (advanceError) console.warn('Ruby Jackpot round tick warning:', advanceError.message);

    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_state', {
      p_user_id: req.talkzyUser.id
    });
    if (!error && data) {
      return res.set('Cache-Control', 'no-store').json(data);
    }

    // Wallet display fallback: read the authenticated user's wallet and today's
    // Ruby Jackpot payouts directly, even if the combined game-state RPC fails.
    if (error) console.error('Ruby Jackpot combined state warning:', error.message);
    const userId = req.talkzyUser.id;
    const [{ data: wallet, error: walletError }, { data: ledger, error: ledgerError }] =
      await Promise.all([
        db.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
        db.from('talkzy_coin_ledger').select('amount')
          .eq('user_id', userId).eq('event_type', 'ruby_jackpot_win')
          .gte('created_at', (() => {
            const indiaNow = new Date(Date.now() + 330 * 60 * 1000);
            const day = indiaNow.toISOString().slice(0, 10);
            return day + 'T00:00:00+05:30';
          })())
      ]);
    if (walletError) throw walletError;
    if (ledgerError) throw ledgerError;
    const todayWins = (ledger || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return res.set('Cache-Control', 'no-store').json({
      round: advancedRound || null,
      balance: Number(wallet?.balance || 0),
      today_wins: todayWins,
      my_bets: {},
      recent_results: []
    });
  } catch (error) {
    console.error('Ruby Jackpot state error:', error.message);
    res.status(503).json({ error: 'Ruby Jackpot wallet could not be loaded. Please retry.' });
  }
});

app.get('/api/games/ruby-jackpot/round-winners', userAuth, async (req, res) => {
  try {
    const roundId = String(req.query.round_id || '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roundId)) {
      return res.status(400).json({ error: 'A valid round ID is required.' });
    }
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_round_winners', {
      p_round_id: roundId,
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      my_win: Number(data?.my_win || 0),
      winners: Array.isArray(data?.winners) ? data.winners : [],
      winning_symbol: data?.winning_symbol || null
    });
  } catch (error) {
    console.error('Ruby Jackpot round winners error:', error.message);
    res.status(503).json({ error: 'Could not load this round’s winners.' });
  }
});

app.get('/api/games/ruby-jackpot/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_daily_top_winners', { p_limit: 30 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Ruby Jackpot daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Ruby Jackpot winners.' });
  }
});

app.get('/api/games/ruby-jackpot/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 30, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Ruby Jackpot history error:', error.message);
    res.status(503).json({ error: 'Could not load Ruby Jackpot history.' });
  }
});

app.post('/api/games/ruby-jackpot/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const symbol = String(req.body?.symbol || '').trim();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['🍉','🥭','77'].includes(symbol)) return res.status(400).json({ error: 'Invalid Ruby Jackpot symbol.' });
  if (![1000,5000,10000,50000,100000,250000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_ruby_jackpot_place_bet', {
      p_user_id: req.talkzyUser.id, p_symbol: symbol, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Ruby Jackpot bet error:', error.message);
    res.status(503).json({ error: 'Your Ruby Jackpot bet could not be processed. Refresh and try again.' });
  }
});

// Royal Fruit Crown uses the authenticated TALKZY account and shared wallet.
app.get('/api/games/royal-fruit/state', userAuth, async (req, res) => {
  try {
    const { error: advanceError } = await db.rpc('talkzy_royal_fruit_advance_round');
    if (advanceError) throw advanceError;
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_state_for_user', {
      p_user_id: req.talkzyUser.id
    });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal Fruit Crown state error:', error.message);
    res.status(503).json({ error: 'Royal Fruit Crown is temporarily unavailable.' });
  }
});

app.get('/api/games/royal-fruit/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_history', {
      p_user_id: req.talkzyUser.id,
      p_limit: limit,
      p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Royal Fruit Crown history error:', error.message);
    res.status(503).json({ error: 'Could not load your Royal Fruit Crown history.' });
  }
});

app.get('/api/games/royal-fruit/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Royal Fruit Crown daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Royal Fruit Crown winners.' });
  }
});

app.post('/api/games/royal-fruit/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const fruit = String(req.body?.fruit || '').trim().toLowerCase();
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  const allowedFruits = ['apple','mango','orange','grapes','watermelon','cherries','pineapple','strawberry'];
  if (!allowedFruits.includes(fruit)) return res.status(400).json({ error: 'Invalid fruit selection.' });
  if (![100,500,1000,5000].includes(amount)) return res.status(400).json({ error: 'Invalid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid bet request.' });
  try {
    const { data, error } = await db.rpc('talkzy_royal_fruit_place_bet', {
      p_user_id: req.talkzyUser.id,
      p_fruit: fruit,
      p_amount: amount,
      p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting has closed for this round.' });
      if (/INVALID_BET_AMOUNT|INVALID_FRUIT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal Fruit Crown bet error:', error.message);
    res.status(503).json({ error: 'Your bet could not be processed. Please refresh and try again.' });
  }
});

// Divine Jackpot uses the authenticated TALKZY main wallet and coin ledger.
app.get('/api/games/divine-jackpot/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_state_for_user', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Divine Jackpot state error:', error.message);
    res.status(503).json({ error: 'Divine Jackpot is temporarily unavailable.' });
  }
});

app.get('/api/games/divine-jackpot/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 20, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_history', { p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Divine Jackpot history error:', error.message);
    res.status(503).json({ error: 'Could not load your Divine Jackpot history.' });
  }
});

app.get('/api/games/divine-jackpot/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_get_daily_top_winners', { p_limit: 10 });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data) ? data : [] });
  } catch (error) {
    console.error('Divine Jackpot daily leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Divine Jackpot winners.' });
  }
});

app.post('/api/games/divine-jackpot/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (![50,100,250,500,1000].includes(amount)) return res.status(400).json({ error: 'Choose a valid bet amount.' });
  if (requestKey.length < 12 || requestKey.length > 100) return res.status(400).json({ error: 'Invalid spin request.' });
  try {
    const { data, error } = await db.rpc('talkzy_divine_jackpot_spin', { p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Divine Jackpot spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});
// Royal 77 uses shared one-minute slot results and the authenticated TALKZY main wallet.
app.get('/api/games/royal-77/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_royal77_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal 77 state error:', error.message);
    res.status(503).json({ error: 'Royal 77 is temporarily unavailable.' });
  }
});

app.get('/api/games/royal-77/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_royal77_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Royal 77 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Royal 77 history.' });
  }
});

app.post('/api/games/royal-77/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!Number.isSafeInteger(amount) || amount < 10 || amount > 50000 || amount % 10 !== 0) {
    return res.status(400).json({ error: 'Choose a valid bet amount.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_royal77_spin', {
      p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Royal 77 spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

// Billionaire 9 uses the same authenticated wallet and globally shared one-second result model as Royal 77.
app.get('/api/games/billionaire9/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Billionaire 9 state error:', error.message);
    res.status(503).json({ error: 'Billionaire 9 is temporarily unavailable.' });
  }
});

app.get('/api/games/billionaire9/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Billionaire 9 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Billionaire 9 history.' });
  }
});

app.get('/api/games/billionaire9/top-winners', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: Array.isArray(data?.top_winners) ? data.top_winners : [] });
  } catch (error) {
    console.error('Billionaire 9 leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Billionaire 9 winners.' });
  }
});

app.post('/api/games/billionaire9/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const lineBet = Number(req.body?.lineBet);
  const requestKey = String(req.body?.requestKey || '');
  if (!Number.isSafeInteger(lineBet) || lineBet < 1 || lineBet > 100000) {
    return res.status(400).json({ error: 'Choose a valid line bet.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_billionaire9_spin', {
      p_user_id: req.talkzyUser.id, p_line_bet: lineBet, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Billionaire 9 spin error:', error.message);
    res.status(503).json({ error: 'Your spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

// Lucky 777 pays every winning line from its five fixed Classic Slots paylines.
app.get('/api/games/lucky-777/state', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky 777 state error:', error.message);
    res.status(503).json({ error: 'Lucky 777 is temporarily unavailable.' });
  }
});

app.get('/api/games/lucky-777/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_get_history', {
      p_user_id: req.talkzyUser.id, p_limit: limit, p_offset: offset
    });
    if (error) throw error;
    const history = Array.isArray(data) ? data : [];
    res.set('Cache-Control', 'no-store').json({ history, hasMore: history.length === limit });
  } catch (error) {
    console.error('Lucky 777 history error:', error.message);
    res.status(503).json({ error: 'Could not load your Lucky 777 history.' });
  }
});

app.post('/api/games/lucky-777/spin', userAuth, divineSpinLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  const allowedBets = [1000,5000,10000,50000,100000,500000,1000000,5000000];
  if (!Number.isSafeInteger(amount) || !allowedBets.includes(amount)) {
    return res.status(400).json({ error: 'Choose a valid Lucky 777 bet amount.' });
  }
  if (requestKey.length < 12 || requestKey.length > 100) {
    return res.status(400).json({ error: 'Invalid spin request.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_lucky777_spin', {
      p_user_id: req.talkzyUser.id, p_bet_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/INVALID_BET_AMOUNT|INVALID_REQUEST_KEY/i.test(message)) return res.status(400).json({ error: 'Invalid spin request.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Lucky 777 spin error:', error.message);
    res.status(503).json({ error: 'Your Lucky 777 spin could not be processed. Refresh and check your balance before trying again.' });
  }
});

app.get('/api/health', (req, res) =>
  res.set('Cache-Control', 'no-store').json({
    ok: true,
    service: 'TALKZY owner backend'
  })
);

app.get('/api/admin/security/events', ownerAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 100));
  try {
    const { data, error } = await db.from('talkzy_security_events')
      .select('id,user_id,device_hash,ip_hash,event_type,severity,route,method,http_status,metadata,created_at')
      .order('created_at', { ascending: false }).limit(limit);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Security event list failed:', error.message);
    res.status(503).json({ error: 'Could not load security events.' });
  }
});

app.get('/api/admin/security/devices', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_devices')
      .select('user_id,device_hash,first_seen_at,last_seen_at,last_ip_hash')
      .order('last_seen_at', { ascending: false }).limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ devices: data || [] });
  } catch (error) {
    console.error('Security device list failed:', error.message);
    res.status(503).json({ error: 'Could not load registered devices.' });
  }
});

app.get('/api/admin/security/blocks', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_blocks')
      .select('id,principal_type,principal_hash,reason,severity,active,evidence,created_at,expires_at,revoked_at')
      .order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ blocks: data || [] });
  } catch (error) {
    console.error('Security block list failed:', error.message);
    res.status(503).json({ error: 'Could not load security restrictions.' });
  }
});

app.post('/api/admin/security/blocks', ownerAuth, async (req, res) => {
  const principalType = String(req.body?.principalType || '');
  const identifier = String(req.body?.identifier || '').trim();
  const reason = String(req.body?.reason || '').trim();
  const permanent = req.body?.permanent === true;
  const durationMinutes = Number(req.body?.durationMinutes);
  if (!['user','device','owner'].includes(principalType) || reason.length < 8 || reason.length > 500) {
    return res.status(400).json({ error: 'Provide a valid target type and a reason between 8 and 500 characters.' });
  }
  if (principalType === 'user' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier)) {
    return res.status(400).json({ error: 'Invalid TALKZY user ID.' });
  }
  if (principalType === 'device' && !/^[a-f0-9]{64}$/i.test(identifier)) {
    return res.status(400).json({ error: 'For a device restriction, use the 64-character device_hash shown in the security devices or events list.' });
  }
  if (principalType === 'owner' && identifier.toLowerCase() !== OWNER_EMAIL) {
    return res.status(400).json({ error: 'Owner restriction target must match the configured owner account.' });
  }
  if (!permanent && (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 525600)) {
    return res.status(400).json({ error: 'Choose a temporary duration from 1 to 525600 minutes, or explicitly set permanent=true.' });
  }
  const normalizedIdentifier = principalType === 'user' || principalType === 'owner' ? identifier.toLowerCase() : identifier;
  const principalHash = principalType === 'device'
    ? normalizedIdentifier.toLowerCase()
    : securityHash(principalType + ':' + normalizedIdentifier);
  try {
    const { data, error } = await db.from('talkzy_security_blocks').insert({
      principal_type: principalType, principal_hash: principalHash, reason,
      severity: 'critical', active: true,
      evidence: { created_by: 'founder_api', enforcement: 'manual_reviewed' },
      expires_at: permanent ? null : new Date(Date.now() + durationMinutes * 60000).toISOString()
    }).select('id,principal_type,reason,severity,active,created_at,expires_at').single();
    if (error) throw error;
    await recordSecurityEvent({ type: 'founder_security_block_created', severity: 'critical',
      route: req.path, method: req.method, status: 201,
      metadata: { block_id: data.id, principal_type: principalType, permanent } });
    res.status(201).set('Cache-Control', 'no-store').json({ success: true, block: data });
  } catch (error) {
    console.error('Security block creation failed:', error.message);
    res.status(503).json({ error: 'Could not create the security restriction.' });
  }
});

app.delete('/api/admin/security/blocks/:blockId', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_security_blocks')
      .update({ active: false, revoked_at: new Date().toISOString(), revoked_by: OWNER_EMAIL })
      .eq('id', req.params.blockId).eq('active', true).select('id').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Active security restriction not found.' });
    await recordSecurityEvent({ type: 'founder_security_block_revoked', severity: 'high',
      route: req.path, method: req.method, status: 200, metadata: { block_id: data.id } });
    res.set('Cache-Control', 'no-store').json({ success: true });
  } catch (error) {
    console.error('Security block revocation failed:', error.message);
    res.status(503).json({ error: 'Could not revoke the security restriction.' });
  }
});


app.get('/api/config', async (req, res) => {
  try {
    const config = await readConfig();
    res.set('Cache-Control', 'no-store').json(config);
  } catch (error) {
    console.error('Could not load interface config:', error.message);
    res.status(500).json({ error: 'Could not load saved settings.' });
  }
});

app.post('/api/admin/login', loginLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const ipHash = getSecurityIpHash(req);
  try {
    if (process.env.NODE_ENV !== 'test') {
      const allowed = await checkPersistentRateLimit('owner_login_ip', ipHash, 5, 900);
      if (!allowed) {
        await recordSecurityEvent({ type: 'owner_login_rate_limit', severity: 'high',
          ipHash, route: req.path, method: req.method, status: 429 });
        return res.status(429).json({ error: 'Too many owner sign-in attempts. Wait 15 minutes and try again.' });
      }
    }
    if (!constantTimeEqual(email, OWNER_EMAIL) || !constantTimeEqual(password, OWNER_PASSWORD)) {
      if (process.env.NODE_ENV !== 'test') {
        await recordSecurityEvent({ type: 'owner_login_failed', severity: 'medium',
          ipHash, route: req.path, method: req.method, status: 401 });
      }
      return res.status(401).json({ error: 'Invalid owner email or password.' });
    }
    const token = jwt.sign({ role: 'owner' }, JWT_SECRET, {
      algorithm: 'HS256', subject: OWNER_EMAIL, issuer: 'talkzy-owner-api',
      audience: 'talkzy-owner-dashboard', expiresIn: '2h'
    });
    res.set('Cache-Control', 'no-store').json({ token, expiresIn: 7200 });
  } catch (error) {
    console.error('Owner login security check failed:', error.message);
    res.status(503).json({ error: 'Security verification is temporarily unavailable.' });
  }
});

app.put('/api/config', ownerAuth, async (req, res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Send interface settings as a JSON object.' });
  }

  try {
    const next = await readConfig();

    for (const key of Object.keys(fieldLimits)) {
      if (req.body[key] !== undefined) {
        if (typeof req.body[key] !== 'string' || req.body[key].length > fieldLimits[key]) {
          return res.status(400).json({
            error: `${key} must be text with no more than ${fieldLimits[key]} characters.`
          });
        }

        if (key === 'logoUrl' && req.body[key] !== '' &&
            !/^https:\/\/\S+$/i.test(req.body[key])) {
          return res.status(400).json({ error: 'Logo URL must start with https://.' });
        }

        next[key] = req.body[key];
      }
    }

    for (const key of colourFields) {
      if (req.body[key] !== undefined) {
        if (typeof req.body[key] !== 'string' ||
            !/^#[0-9a-fA-F]{6}$/.test(req.body[key])) {
          return res.status(400).json({
            error: `${key} must be a six-digit hex colour, such as #8B5CF6.`
          });
        }

        next[key] = req.body[key];
      }
    }

    await writeConfig(next);
    res.set('Cache-Control', 'no-store').json(next);
  } catch (error) {
    console.error('Could not save interface config:', error.message);
    res.status(500).json({
      error: 'Could not save settings. Check the Neon database connection.'
    });
  }
});

// List active public rooms. Locked rooms are never listed here.
// Official TALKZY events are published by the platform owner and read by signed-in users.
// Live Founder-managed gift catalogue. Prices remain governed by the existing transactional RPC rules.
app.get('/api/gifts/catalog', userAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_gift_catalog')
      .select('gift_key,gift_name,category,image_url,room_price,moment_price,active,sort_order')
      .eq('active', true).order('sort_order', { ascending: true });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not load live gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not load gifts.' });
  }
});

app.get('/api/owner/gifts/catalog', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db.from('talkzy_gift_catalog')
      .select('*').order('sort_order', { ascending: true });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not load Founder gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not load gift management data.' });
  }
});

app.put('/api/owner/gifts/catalog', ownerAuth, async (req, res) => {
  const items = Array.isArray(req.body?.gifts) ? req.body.gifts : [];
  const allowed = new Set(['Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box']);
  if (!items.length || items.length > 8 || items.some((g, i) =>
    !g || !allowed.has(String(g.gift_name || '')) ||
    !['Popular','Luxury','Love','Special'].includes(String(g.category || '')) ||
    (g.image_url && !/^https:\/\//i.test(String(g.image_url))) ||
    !Number.isInteger(Number(g.sort_order ?? i)) ||
    typeof g.active !== 'boolean'
  ) || new Set(items.map(g => String(g.gift_name))).size !== items.length) {
    return res.status(400).json({ error: 'Use the existing gift names, valid categories, HTTPS image URLs, unique gifts and active flags.' });
  }
  try {
    const rows = items.map((g, i) => ({
      gift_key: String(g.gift_name).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      gift_name: String(g.gift_name),
      category: String(g.category),
      image_url: g.image_url ? String(g.image_url) : null,
      active: g.active,
      sort_order: Number(g.sort_order ?? i)
    }));
    const { data, error } = await db.from('talkzy_gift_catalog')
      .upsert(rows, { onConflict: 'gift_key' })
      .select('gift_key,gift_name,category,image_url,room_price,moment_price,active,sort_order');
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ gifts: data || [] });
  } catch (error) {
    console.error('Could not save Founder gift catalogue:', error.message);
    res.status(500).json({ error: 'Could not save gift catalogue.' });
  }
});

app.get('/api/events/management-access', userAuth, (req, res) => {
  const email = String(req.talkzyUser.email || '').trim().toLowerCase();
  res.set('Cache-Control', 'no-store').json({ can_manage: Boolean(OWNER_EMAIL && email === OWNER_EMAIL) });
});

app.get('/api/events/live', userAuth, async (req, res) => {
  try {
    const now = new Date().toISOString();
    const { data, error } = await db
      .from('talkzy_official_events')
      .select('id,event_name,poster_url,background_url,border_url,duration,start_at,end_at,rules,gifts,top_rewards,milestones,status,published_at,created_at')
      .eq('status', 'published')
      .gte('end_at', now)
      .order('start_at', { ascending: true })
      .limit(60);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Could not load official events:', error.message);
    res.status(500).json({ error: 'Could not load official events.' });
  }
});

app.get('/api/owner/events', ownerAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_official_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ events: data || [] });
  } catch (error) {
    console.error('Could not load owner event list:', error.message);
    res.status(500).json({ error: 'Could not load official event management data.' });
  }
});

app.post('/api/owner/events', ownerAuth, async (req, res) => {
  const body = req.body || {};
  const eventName = String(body.event_name || '').trim();
  const posterUrl = String(body.poster_url || '').trim();
  const startAt = new Date(body.start_at);
  const endAt = new Date(body.end_at);
  const duration = body.duration === '1_month' ? '1_month' : body.duration === '7_days' ? '7_days' : null;
  const status = body.status === 'published' ? 'published' : body.status === 'draft' ? 'draft' : null;
  const validUrl = value => { try { return new URL(value).protocol === 'https:'; } catch { return false; } };
  const gifts = Array.isArray(body.gifts) ? body.gifts : [];
  const rewards = Array.isArray(body.top_rewards) ? body.top_rewards : [];
  const milestones = Array.isArray(body.milestones) ? body.milestones : [];
  if (!eventName || eventName.length > 120 || !validUrl(posterUrl) ||
      !Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt ||
      !duration || !status || gifts.length !== 3 || rewards.length !== 3 ||
      gifts.some(g => !g || !String(g.name || '').trim() || !validUrl(String(g.image_url || '')) || !Number.isSafeInteger(Number(g.coin_value)) || Number(g.coin_value) < 1) ||
      rewards.some(r => !r || !String(r.description || '').trim()) ||
      milestones.some(m => !m || !Number.isSafeInteger(Number(m.target)) || Number(m.target) < 1 || !['gift','coins','vip'].includes(m.reward_type) || !String(m.reward_description || '').trim())) {
    return res.status(400).json({ error: 'Complete the event name, secure poster URL, schedule, exactly three gifts, three winner rewards, and valid milestones.' });
  }
  const optionalHttps = value => !value || validUrl(String(value));
  if (!optionalHttps(body.background_url) || !optionalHttps(body.border_url)) {
    return res.status(400).json({ error: 'Event background and border must use secure HTTPS URLs.' });
  }
  try {
    const now = new Date().toISOString();
    const payload = {
      event_name: eventName,
      poster_url: posterUrl,
      background_url: body.background_url || null,
      border_url: body.border_url || null,
      duration,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      rules: String(body.rules || '').slice(0, 12000),
      gifts: gifts.map(g => ({ name: String(g.name).trim().slice(0, 80), coin_value: Number(g.coin_value), image_url: String(g.image_url) })),
      top_rewards: rewards.map(r => ({ description: String(r.description).trim().slice(0, 500) })),
      milestones: milestones.map(m => ({ target: Number(m.target), reward_type: m.reward_type, reward_description: String(m.reward_description).trim().slice(0, 500) })),
      status,
      created_by: OWNER_EMAIL,
      published_at: status === 'published' ? now : null
    };
    const { data, error } = await db.from('talkzy_official_events').insert(payload).select('*').single();
    if (error) throw error;
    res.status(201).set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not create official event:', error.message);
    res.status(500).json({ error: 'Could not create official event.' });
  }
});

app.put('/api/owner/events/:eventId', ownerAuth, async (req, res) => {
  const id = String(req.params.eventId || '');
  const body = req.body || {};
  const eventName = String(body.event_name || '').trim();
  const startAt = new Date(body.start_at);
  const endAt = new Date(body.end_at);
  const secureUrl = value => { try { return new URL(String(value)).protocol === 'https:'; } catch { return false; } };
  const gifts = Array.isArray(body.gifts) ? body.gifts : [];
  const rewards = Array.isArray(body.top_rewards) ? body.top_rewards : [];
  const milestones = Array.isArray(body.milestones) ? body.milestones : [];
  if (!/^[0-9a-f-]{36}$/i.test(id) || !eventName || eventName.length > 120 ||
      !secureUrl(body.poster_url) || !Number.isFinite(startAt.getTime()) ||
      !Number.isFinite(endAt.getTime()) || endAt <= startAt ||
      !['7_days','1_month'].includes(body.duration) ||
      gifts.length !== 3 || rewards.length !== 3 ||
      gifts.some(g => !g || !String(g.name || '').trim() || !secureUrl(g.image_url) ||
        !Number.isSafeInteger(Number(g.coin_value)) || Number(g.coin_value) < 1) ||
      rewards.some(r => !String(r?.description || '').trim()) ||
      milestones.some(m => !m || !Number.isSafeInteger(Number(m.target)) ||
        Number(m.target) < 1 || !['gift','coins','vip'].includes(m.reward_type) ||
        !String(m.reward_description || '').trim())) {
    return res.status(400).json({ error: 'Complete all required event details, three gifts, three winner rewards and valid milestones.' });
  }
  if ((body.background_url && !secureUrl(body.background_url)) || (body.border_url && !secureUrl(body.border_url))) {
    return res.status(400).json({ error: 'Event background and border must use HTTPS URLs.' });
  }
  try {
    const { data, error } = await db.from('talkzy_official_events').update({
      event_name: eventName, poster_url: String(body.poster_url),
      background_url: body.background_url || null, border_url: body.border_url || null,
      duration: body.duration, start_at: startAt.toISOString(), end_at: endAt.toISOString(),
      rules: String(body.rules || '').slice(0, 12000),
      gifts: gifts.map(g => ({ name: String(g.name).trim().slice(0,80), coin_value: Number(g.coin_value), image_url: String(g.image_url) })),
      top_rewards: rewards.map(r => ({ description: String(r.description).trim().slice(0,500) })),
      milestones: milestones.map(m => ({ target: Number(m.target), reward_type: m.reward_type, reward_description: String(m.reward_description).trim().slice(0,500) })),
      updated_at: new Date().toISOString()
    }).eq('id', id).select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Event not found.' });
    res.set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not edit official event:', error.message);
    res.status(500).json({ error: 'Could not update official event.' });
  }
});

app.patch('/api/owner/events/:eventId/status', ownerAuth, async (req, res) => {
  const status = ['draft','published','cancelled'].includes(req.body?.status) ? req.body.status : null;
  if (!status || !/^[0-9a-f-]{36}$/i.test(String(req.params.eventId || ''))) {
    return res.status(400).json({ error: 'Choose a valid event and status.' });
  }
  try {
    const patch = { status, updated_at: new Date().toISOString(), published_at: status === 'published' ? new Date().toISOString() : null };
    const { data, error } = await db.from('talkzy_official_events')
      .update(patch).eq('id', req.params.eventId).select('id,status,published_at,updated_at').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Event not found.' });
    res.set('Cache-Control', 'no-store').json({ event: data });
  } catch (error) {
    console.error('Could not update official event status:', error.message);
    res.status(500).json({ error: 'Could not update official event status.' });
  }
});

app.get('/api/discover/big-wins', userAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_greedy_win_announcements')
      .select('id, winner_name, winner_avatar_url, game_key, game_name, game_symbol, win_amount, created_at')
      .order('created_at', { ascending: false })
      .limit(24);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ winners: data || [] });
  } catch (error) {
    console.error('Could not load Discover big-win history:', error.message);
    res.status(500).json({ error: 'Could not load verified big-win history.' });
  }
});

app.get('/api/discover/activities', userAuth, async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_room_activities')
      .select('id, room_id, title, description, poster_url, starts_at, ends_at, published_at, created_at, room:talkzy_rooms(id, owner_id, room_name, room_dp_url, room_type, status)')
      .in('status', ['published', 'completed'])
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(60);
    if (error) throw error;
    const activities = (data || []).filter(item => item.room && item.room.status === 'active' && item.room.room_type === 'public');
    res.set('Cache-Control', 'no-store').json({ activities });
  } catch (error) {
    console.error('Could not load Discover activities:', error.message);
    res.status(500).json({ error: 'Could not load Discover activities.' });
  }
});

app.post('/api/events', userAuth, async (req, res) => {
  try {
    const email = String(req.talkzyUser.email || '').trim().toLowerCase();
    if (!OWNER_EMAIL || email !== OWNER_EMAIL) return res.status(403).json({ error: 'Only the TALKZY official management account can publish events.' });
    const body = req.body || {};
    const eventName = String(body.event_name || '').trim();
    const startAt = new Date(body.start_at);
    const endAt = new Date(body.end_at);
    if (!eventName || eventName.length > 120) return res.status(400).json({ error: 'Enter a valid event name.' });
    if (!body.poster_url || !body.background_url || !body.border_url) return res.status(400).json({ error: 'Upload the event poster, background and border.' });
    if (!Number.isFinite(startAt.getTime()) || startAt.getTime() <= Date.now()) return res.status(400).json({ error: 'Event start time must be in the future.' });
    if (!Number.isFinite(endAt.getTime()) || endAt <= startAt) return res.status(400).json({ error: 'Event end time is invalid.' });
    if (!Array.isArray(body.gifts) || body.gifts.length !== 3 || body.gifts.some(g => !g.name || !g.image_url || !Number.isFinite(Number(g.coin_value)) || Number(g.coin_value) <= 0)) return res.status(400).json({ error: 'Complete all three event gifts.' });
    if (!Array.isArray(body.top_rewards) || body.top_rewards.length !== 3 || body.top_rewards.some(r => !String(r.description || '').trim())) return res.status(400).json({ error: 'Complete the top three event rewards.' });
    const { data, error } = await db.from('talkzy_official_events').insert({
      event_name: eventName, poster_url: String(body.poster_url), background_url: String(body.background_url),
      border_url: String(body.border_url), duration: body.duration === '1_month' ? '1_month' : '7_days',
      start_at: startAt.toISOString(), end_at: endAt.toISOString(), rules: String(body.rules || '').slice(0, 5000),
      gifts: body.gifts, top_rewards: body.top_rewards, milestones: Array.isArray(body.milestones) ? body.milestones : [],
      status: 'published', created_by: req.talkzyUser.id, published_at: new Date().toISOString()
    }).select('id,event_name,poster_url,start_at,end_at,status').single();
    if (error) throw error;
    res.status(201).json({ event: data });
  } catch (error) {
    console.error('Could not publish official event:', error.message);
    res.status(500).json({ error: 'Could not publish the official event.' });
  }
});

app.get('/api/rooms/hourly-top', userAuth, async (req, res) => {
  try {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data, error } = await db
      .from('talkzy_room_visit_events')
      .select('room_id, user_id, entered_at, room:talkzy_rooms(id, owner_id, room_name, description, room_dp_url, room_type, status, room_talkzy_id, country_name)')
      .gte('entered_at', since)
      .order('entered_at', { ascending: false })
      .range(0, 9999);
    if (error) throw error;
    const grouped = new Map();
    for (const visit of data || []) {
      const room = visit.room;
      if (!room || room.status !== 'active' || room.room_type !== 'public') continue;
      if (!grouped.has(room.id)) grouped.set(room.id, { ...room, hourly_visitors: 0, hourly_visits: 0, _users: new Set() });
      const item = grouped.get(room.id);
      item.hourly_visits += 1;
      item._users.add(visit.user_id);
    }
    const rooms = Array.from(grouped.values())
      .map(({ _users, ...room }) => ({ ...room, hourly_visitors: _users.size }))
      .sort((a, b) => b.hourly_visitors - a.hourly_visitors || b.hourly_visits - a.hourly_visits)
      .slice(0, 8);
    res.set('Cache-Control', 'no-store').json({ rooms, window_minutes: 60 });
  } catch (error) {
    console.error('Could not load hourly top rooms:', error.message);
    res.status(500).json({ error: 'Could not load hourly top rooms.' });
  }
});

app.get('/api/rooms', async (req, res) => {
  try {
    const { data, error } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .eq('status', 'active')
      .eq('room_type', 'public')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    const roomRows = data || [];
    let activeCounts = new Map();
    if (roomRows.length) {
      const { data: presence, error: presenceError } = await db
        .from('talkzy_room_presence')
        .select('room_id,user_id')
        .in('room_id', roomRows.map(room => room.id))
        .gte('last_seen_at', new Date(Date.now() - 2 * 60 * 1000).toISOString())
        .range(0, 9999);
      if (presenceError) throw presenceError;
      activeCounts = new Map();
      for (const person of presence || []) {
        activeCounts.set(person.room_id, (activeCounts.get(person.room_id) || 0) + 1);
      }
    }

    res.set('Cache-Control', 'no-store').json({
      rooms: roomRows.map(room => ({ ...room, active_users: activeCounts.get(room.id) || 0 })),
      count: roomRows.length
    });
  } catch (error) {
    console.error('Could not load public rooms:', error.message);
    res.status(500).json({ error: 'Could not load public rooms.' });
  }
});

// =========================================
// GET MY ROOMS (PUBLIC + LOCKED)
// =========================================

app.get('/api/rooms/mine', userAuth, async (req, res) => {
  try {
    // Fetch the owner's room history once. Active rooms are displayed in Mine,
    // while any historical room keeps the one-time creation restriction in place.
    const { data: ownedRooms, error } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .eq('owner_id', req.talkzyUser.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const allOwnedRooms = ownedRooms || [];
    const activeRooms = allOwnedRooms.filter(room => room.status === 'active');

    res.set('Cache-Control', 'no-store').json({
      rooms: activeRooms,
      count: activeRooms.length,
      hasEverCreatedRoom: allOwnedRooms.length > 0
    });
  } catch (error) {
    console.error('Could not load owner rooms:', error.message);
    res.status(500).json({
      error: 'Could not load your rooms.'
    });
  }
});


// Create a new public room.

// Create a new room — public or locked.
// Each user can create only one room ever.

app.post('/api/rooms', userAuth, roomCreateLimiter, async (req, res) => {
  const roomName = String(req.body?.roomName || '').trim();
  const description = String(req.body?.description || '').trim();
  const roomDpUrl = String(req.body?.roomDpUrl || '').trim();
  const roomType = String(req.body?.roomType || 'public');
  const password = String(req.body?.password || '');

  if (roomName.length < 3 || roomName.length > 40) return res.status(400).json({ error: 'Room name must be between 3 and 40 characters.' });
  if (description.length > 200) return res.status(400).json({ error: 'Description cannot exceed 200 characters.' });
  if (!['public', 'locked'].includes(roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
  if (roomType === 'locked' && !password.trim()) return res.status(400).json({ error: 'A password is required for a locked room.' });
  if (roomType === 'locked' && (password.length < 4 || password.length > 64)) return res.status(400).json({ error: 'Room password must be between 4 and 64 characters.' });
  if (roomDpUrl.length > 1000) return res.status(400).json({ error: 'Room picture URL is too long.' });
  if (roomDpUrl) {
    try {
      const parsedUrl = new URL(roomDpUrl);
      if (parsedUrl.protocol !== 'https:') throw new Error('HTTPS required');
    } catch {
      return res.status(400).json({ error: 'Room picture must be a valid HTTPS URL.' });
    }
  }

  try {
    const passwordHash = roomType === 'locked' ? await makePasswordHash(password) : null;
    const { data, error } = await db.rpc('talkzy_create_room_atomic', {
      p_owner_id: req.talkzyUser.id,
      p_room_name: roomName,
      p_description: description,
      p_room_type: roomType,
      p_room_dp_url: roomDpUrl || null,
      p_password_hash: passwordHash
    });
    if (error) {
      if (error.code === '23505' || /one room|unique/i.test(error.message || '')) {
        return res.status(409).json({ error: 'You have already created a room. Each user can create only one room ever.' });
      }
      if (/Room name|description|room type|password/i.test(error.message || '')) return res.status(400).json({ error: error.message });
      throw error;
    }
    return res.status(201).json({ room: data?.room || null });
  } catch (error) {
    console.error('Room creation failed:', error.message);
    return res.status(500).json({ error: 'Could not create room.' });
  }
});

// ENTER A PUBLIC/LOCKED ROOM AS A VISITOR WITHOUT CREATING MEMBERSHIP
app.post('/api/rooms/:roomId/visit', userAuth, roomEntryLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    let verifiedPasswordHash = null;
    const isPrivilegedMember = room.owner_id === userId || await isRoomAdmin(room.id, userId) || await isRoomMember(room.id, userId);
    if (room.room_type === 'locked' && !isPrivilegedMember) {
      const password = String(req.body?.password || '');
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      if (!data || !await checkPassword(password, data.password_hash)) return res.status(403).json({ error: 'Incorrect room password.' });
      verifiedPasswordHash = data.password_hash;
    }
    const { data, error } = await db.rpc('talkzy_visit_room_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_verified_password_hash: verifiedPasswordHash
    });
    if (error) {
      if (/user_kicked/i.test(error.message || '')) return res.status(403).json({ error: 'You are on this room’s Kick List.' });
      if (/locked_room_password_required/i.test(error.message || '')) return res.status(403).json({ error: 'Incorrect room password.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const { error: visitEventError } = await db.from('talkzy_room_visit_events')
      .insert({ room_id: room.id, user_id: userId });
    if (visitEventError) console.error('Could not record hourly room visit:', visitEventError.message);
    res.set('Cache-Control', 'no-store').json(data || { visited: true, mode: 'tourist', roomId: room.id });
  } catch (error) {
    console.error('Could not enter room as tourist:', error.message);
    res.status(500).json({ error: 'Could not enter this room as a tourist.' });
  }
});

app.post('/api/rooms/:roomId/visit/ping', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_room_visitor_ping_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id
    });
    if (error) {
      if (/VISIT_EXPIRED|USER_KICKED|42501/i.test(error.message || '')) return res.status(403).json({ error: 'Your tourist visit has expired. Re-enter the room.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { active: true });
  } catch (error) {
    console.error('Could not refresh tourist visit:', error.message);
    res.status(500).json({ error: 'Could not refresh your room visit.' });
  }
});

app.post('/api/rooms/:roomId/leave-visit', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id, p_user_id: userId, p_remove_membership: false
    });
    if (error) {
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'Your room visit has already expired.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    const paths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (paths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
      if (storageError) console.error('Tourist exit music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not leave tourist visit:', error.message);
    res.status(500).json({ error: 'Could not leave this room.' });
  }
});

// Start a fresh private room-chat session on every entry. This also handles
// force-closed or reinstalled apps whose previous leave request never ran.
app.post('/api/rooms/:roomId/chat-session/start', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!await canEnterRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Enter the room first.' });
    const clearedAt = new Date().toISOString();
    const { error } = await db.from('talkzy_room_chat_clears').upsert({
      room_id: room.id, user_id: req.talkzyUser.id, cleared_at: clearedAt
    }, { onConflict: 'room_id,user_id' });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ clearedAt });
  } catch (error) {
    console.error('Could not start room chat session:', error.message);
    res.status(500).json({ error: 'Could not start room chat.' });
  }
});

app.get('/api/rooms/:roomId/messages', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!await canEnterRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Enter the room first.' });
    const { data: clearMarker, error: markerError } = await db.from('talkzy_room_chat_clears')
      .select('cleared_at').eq('room_id', room.id).eq('user_id', req.talkzyUser.id).maybeSingle();
    if (markerError) throw markerError;
    let messageQuery = db.from('talkzy_room_messages')
      .select('id, sender_id, message_type, message_text, image_url, created_at')
      .eq('room_id', room.id).order('created_at', { ascending: false }).limit(100);
    if (clearMarker?.cleared_at) messageQuery = messageQuery.gt('created_at', clearMarker.cleared_at);
    const { data, error } = await messageQuery;
    if (error) throw error;
    const ids = [...new Set((data || []).map(m => m.sender_id))];
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, display_name, avatar_url, talkzy_id').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const latestMessagesChronological = (data || []).slice().reverse();
    const messages = await Promise.all(latestMessagesChronological.map(async m => {
      let imageUrl = m.image_url;
      if (m.message_type === 'image' && imageUrl && !/^https:\/\//i.test(imageUrl)) {
        const { data: signed, error: signError } = await db.storage.from('talkzy-room-chat').createSignedUrl(imageUrl, 3600);
        if (signError) {
          console.error('Could not sign room chat image:', signError.message);
          imageUrl = null;
        } else imageUrl = signed?.signedUrl || null;
      }
      return { ...m, image_url: imageUrl, sender: (profiles || []).find(p => p.id === m.sender_id) || null };
    }));
    res.set('Cache-Control', 'no-store').json({
      messages,
      // Return the persisted per-user cutoff so clients can enforce it too,
      // even if local storage was cleared or an older request races a re-entry.
      clearedAt: clearMarker?.cleared_at || null
    });
  } catch (error) {
    console.error('Could not load room messages:', error.message);
    res.status(500).json({ error: 'Could not load room messages.' });
  }
});

app.delete('/api/rooms/:roomId/messages', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_clear_room_messages_atomic', {
      p_room_id: room.id,
      p_actor_id: req.talkzyUser.id
    });
    if (error) {
      if (/ONLY_ROOM_OWNER_OR_ADMIN|42501/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Only the room owner or an admin can clear room chat.' });
      }
      if (/ROOM_CLOSED|55000/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND|P0002/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }

    // Keep a visible audit notice with the actor's display name after the clear.
    // The INSERT realtime event makes every participant refresh and see who cleared it.
    const { data: actorProfile, error: actorProfileError } = await db
      .from('talkzy_profiles').select('display_name').eq('id', req.talkzyUser.id).maybeSingle();
    if (actorProfileError) throw actorProfileError;
    const actorName = String(actorProfile?.display_name || 'User').trim();
    const { error: noticeError } = await db.from('talkzy_room_messages').insert({
      room_id: room.id,
      sender_id: req.talkzyUser.id,
      message_type: 'text',
      message_text: `${actorName} Cleared the room message`
    });
    if (noticeError) throw noticeError;

    const privateImagePaths = [];
    const legacyPublicImagePaths = [];
    for (const item of Array.isArray(data?.images) ? data.images : []) {
      const stored = String(item?.image_url || '');
      const senderId = String(item?.sender_id || '');
      if (stored && !/^https:\/\//i.test(stored) &&
          stored.startsWith(`${senderId}/rooms/${room.id}/messages/`) &&
          !stored.includes('..')) {
        privateImagePaths.push(stored);
        continue;
      }
      const publicPrefix = '/storage/v1/object/public/talkzy-rooms/';
      const index = stored.indexOf(publicPrefix);
      if (index >= 0) {
        try {
          const legacyPath = decodeURIComponent(stored.slice(index + publicPrefix.length).split('?')[0]);
          if (legacyPath.includes(`/rooms/${room.id}/messages/`) && !legacyPath.includes('..')) {
            legacyPublicImagePaths.push(legacyPath);
          }
        } catch {}
      }
    }
    if (privateImagePaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-chat').remove(privateImagePaths);
      if (storageError) console.error('Could not remove private room chat images:', storageError.message);
    }
    if (legacyPublicImagePaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-rooms').remove(legacyPublicImagePaths);
      if (storageError) console.error('Could not remove legacy room chat images:', storageError.message);
    }

    res.set('Cache-Control', 'no-store').json({
      cleared: true,
      deletedCount: Number(data?.deleted_count || 0)
    });
  } catch (error) {
    console.error('Could not clear room chat:', error.message);
    res.status(500).json({ error: 'Could not clear room chat.' });
  }
});

// Room-scoped chat moderation. Owner and current room admins can ban/unban
// members or active visitors without removing their room membership or mic access.
app.post('/api/rooms/:roomId/chat-bans/:targetUserId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const actorId = req.talkzyUser.id;
    const targetId = String(req.params.targetUserId || '');
    if (!await canManageRoom(room, actorId)) return res.status(403).json({ error: 'Only the room owner or a current admin can chat-ban users.' });
    if (!targetId || targetId === room.owner_id || targetId === actorId || await isRoomAdmin(room.id, targetId)) {
      return res.status(400).json({ error: 'The room owner and administrators cannot be chat-banned.' });
    }
    const [member, visitor] = await Promise.all([
      db.from('talkzy_room_members').select('user_id').eq('room_id', room.id).eq('user_id', targetId).maybeSingle(),
      db.from('talkzy_room_visitors').select('user_id').eq('room_id', room.id).eq('user_id', targetId)
        .gt('last_seen_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()).maybeSingle()
    ]);
    if (member.error) throw member.error;
    if (visitor.error) throw visitor.error;
    if (!member.data && !visitor.data) return res.status(404).json({ error: 'This user is not a current room member or visitor.' });
    const { error } = await db.from('talkzy_room_chat_bans').upsert({
      room_id: room.id, user_id: targetId, banned_by: actorId, created_at: new Date().toISOString()
    }, { onConflict: 'room_id,user_id' });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ banned: true, userId: targetId });
  } catch (error) {
    console.error('Could not chat-ban room user:', error.message);
    res.status(500).json({ error: 'Could not chat-ban this user.' });
  }
});

app.delete('/api/rooms/:roomId/chat-bans/:targetUserId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (!await canManageRoom(room, req.talkzyUser.id)) return res.status(403).json({ error: 'Only the room owner or a current admin can remove chat bans.' });
    const { error } = await db.from('talkzy_room_chat_bans').delete()
      .eq('room_id', room.id).eq('user_id', req.params.targetUserId);
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ banned: false, userId: req.params.targetUserId });
  } catch (error) {
    console.error('Could not remove room chat ban:', error.message);
    res.status(500).json({ error: 'Could not remove this chat ban.' });
  }
});

app.post('/api/rooms/:roomId/messages', userAuth, roomMessageLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const type = req.body?.type;
    if (!['text', 'image'].includes(type)) return res.status(400).json({ error: 'Message type must be text or image.' });
    const messageText = type === 'text' ? String(req.body?.text || '').trim() : '';
    const imagePath = type === 'image' ? String(req.body?.imagePath || '').trim() : null;
    if (type === 'text' && (!messageText || messageText.length > 1000)) return res.status(400).json({ error: 'Text must be 1–1000 characters.' });
    const appwriteMediaUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(imagePath || '');
    if (type === 'image' && (!imagePath || (!imagePath.startsWith(`${userId}/rooms/${room.id}/messages/`) && !appwriteMediaUrl) || imagePath.includes('..') || imagePath.length > 1200)) {
      return res.status(400).json({ error: 'A valid TALKZY media URL is required.' });
    }
    const { data, error } = await db.rpc('talkzy_send_room_message_atomic', {
      p_room_id: room.id, p_user_id: userId, p_message_type: type,
      p_message_text: messageText, p_image_path: imagePath
    });
    if (error) {
      if (/NOT_IN_ROOM/.test(error.message || '')) return res.status(403).json({ error: 'Enter the room first.' });
      if (/CHAT_BANNED/.test(error.message || '')) return res.status(403).json({ error: 'You are chat-banned in this room. You can still stay in the room and use voice features.' });
      if (/TOURIST_TEXT_DISABLED/.test(error.message || '')) return res.status(403).json({ error: 'The room owner has disabled text messages for tourists.' });
      if (/TOURIST_IMAGE_DISABLED/.test(error.message || '')) return res.status(403).json({ error: 'The room owner has disabled picture sharing for tourists.' });
      if (/ROOM_CLOSED/.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/INVALID_MESSAGE|INVALID_IMAGE_PATH/.test(error.message || '')) return res.status(400).json({ error: 'The message content or image path is invalid.' });
      throw error;
    }
    let message = data;
    if (type === 'image' && data?.image_url) {
      const { data: signed, error: signError } = await db.storage.from('talkzy-room-chat').createSignedUrl(data.image_url, 3600);
      if (!signError) message = { ...data, image_url: signed?.signedUrl || null };
      else console.error('Could not sign newly sent room chat image:', signError.message);
    }
    res.status(201).json({ message });
  } catch (error) {
    console.error('Could not send room message:', error.message);
    res.status(500).json({ error: 'Could not send room message.' });
  }
});

app.post('/api/rooms/:roomId/join', userAuth, roomEntryLimiter, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    let passwordVerified = false;
    const isPrivilegedMember = room.owner_id === userId || await isRoomAdmin(room.id, userId) || await isRoomMember(room.id, userId);
    if (room.room_type === 'locked' && !isPrivilegedMember) {
      const password = String(req.body?.password || '');
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      passwordVerified = Boolean(data) && await checkPassword(password, data.password_hash);
      if (!passwordVerified) return res.status(403).json({ error: 'Incorrect room password.' });
    }
    const { data, error } = await db.rpc('talkzy_join_room_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_password_verified: passwordVerified
    });
    if (error) {
      if (/user_kicked/i.test(error.message || '')) return res.status(403).json({ error: 'You are on this room’s kick list and cannot rejoin.' });
      if (/locked_room_password_required/i.test(error.message || '')) return res.status(403).json({ error: 'Incorrect room password.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { joined: true, roomId: room.id, mode: 'member' });
  } catch (error) {
    console.error('Could not join room:', error.message);
    res.status(500).json({ error: 'Could not join this room.' });
  }
});

// =========================================
// GET MY JOINED ROOMS
// =========================================

app.get('/api/rooms/joined', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;

    // Find rooms this user has joined.
    const [membershipResult, adminResult] = await Promise.all([
      db.from('talkzy_room_members').select('room_id').eq('user_id', userId),
      db.from('talkzy_room_admins').select('room_id').eq('user_id', userId)
    ]);

    if (membershipResult.error) throw membershipResult.error;
    if (adminResult.error) throw adminResult.error;

    const roomIds = [...new Set([
      ...(membershipResult.data || []).map(item => item.room_id),
      ...(adminResult.data || []).map(item => item.room_id)
    ])];

    if (roomIds.length === 0) {
      return res.json({
        rooms: [],
        count: 0
      });
    }

    // Get the active rooms from those memberships.
    const { data: rooms, error: roomError } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .in('id', roomIds)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (roomError) throw roomError;

    return res.json({
      rooms: rooms || [],
      count: rooms?.length || 0
    });

  } catch (error) {
    console.error('Could not load joined rooms:', error.message);

    return res.status(500).json({
      error: 'Could not load joined rooms.'
    });
  }
});

 // =========================================
 // GET MY FOLLOWED ROOMS
 // =========================================

app.get('/api/rooms/followed', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;

    const { data: follows, error: followError } = await db
      .from('talkzy_room_follows')
      .select('room_id')
      .eq('user_id', userId);

    if (followError) throw followError;

    const roomIds = (follows || []).map(item => item.room_id);

    if (roomIds.length === 0) {
      return res.json({ rooms: [], count: 0 });
    }

    const { data: rooms, error: roomError } = await db
      .from('talkzy_rooms')
      .select('id, owner_id, room_name, description, room_dp_url, room_type, status, created_at, room_talkzy_id, country_name, room_level')
      .in('id', roomIds)
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (roomError) throw roomError;

    return res.json({
      rooms: rooms || [],
      count: rooms?.length || 0
    });

  } catch (error) {
    console.error('Could not load followed rooms:', error.message);
    return res.status(500).json({
      error: 'Could not load followed rooms.'
    });
  }
});


// Return the signed-in user's independent membership and follow state for a room.
app.get('/api/rooms/:roomId/relationship', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const [isMember, isAdmin, followResult] = await Promise.all([
      isRoomMember(room.id, userId),
      isRoomAdmin(room.id, userId),
      db.from('talkzy_room_follows').select('room_id')
        .eq('room_id', room.id).eq('user_id', userId).maybeSingle()
    ]);
    if (followResult.error) throw followResult.error;
    res.set('Cache-Control', 'no-store').json({
      isOwner: room.owner_id === userId,
      isMember: isMember || isAdmin,
      isAdmin,
      isFollowing: Boolean(followResult.data)
    });
  } catch (error) {
    console.error('Could not load room relationship:', error.message);
    res.status(500).json({ error: 'Could not load room relationship.' });
  }
});

// =========================================
// FOLLOW A ROOM
// =========================================

app.post('/api/rooms/:roomId/follow', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const { error } = await db
      .from('talkzy_room_follows')
      .upsert(
        {
          user_id: req.talkzyUser.id,
          room_id: room.id
        },
        {
          onConflict: 'user_id,room_id',
          ignoreDuplicates: true
        }
      );

    if (error) throw error;

    return res.json({ followed: true, roomId: room.id });

  } catch (error) {
    console.error('Could not follow room:', error.message);
    return res.status(500).json({
      error: 'Could not follow this room.'
    });
  }
});


// =========================================
// UNFOLLOW A ROOM
// =========================================

app.delete('/api/rooms/:roomId/follow', userAuth, async (req, res) => {
  try {
    const { error } = await db
      .from('talkzy_room_follows')
      .delete()
      .eq('user_id', req.talkzyUser.id)
      .eq('room_id', req.params.roomId);

    if (error) throw error;

    return res.json({ followed: false });

  } catch (error) {
    console.error('Could not unfollow room:', error.message);
    return res.status(500).json({
      error: 'Could not unfollow this room.'
    });
  }
});




// Leave a room. Room owners cannot leave their own room.
app.post('/api/rooms/:roomId/leave', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id === req.talkzyUser.id) return res.status(403).json({ error: 'Room owners cannot leave their own room.' });
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id, p_user_id: userId, p_remove_membership: true
    });
    if (error) {
      if (/room_owner_cannot_leave/i.test(error.message || '')) return res.status(403).json({ error: 'Room owners cannot leave their own room.' });
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'You are not a member of this room.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room leave music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, roomId: room.id, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not leave room:', error.message);
    res.status(500).json({ error: 'Could not leave this room.' });
  }
});

// =========================================
// CLOSE ROOM — MAIN OWNER ONLY
// =========================================

app.post('/api/rooms/:roomId/close', ownerAuth, async (req, res) => {
  const roomId = req.params.roomId;
  try {
    const { data, error } = await db.rpc('talkzy_close_room_atomic', { p_room_id: roomId });
    if (error) {
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.includes(`/${roomId}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room closure music-file cleanup:', storageError.message);
    }
    res.json({ closed: true, roomId, alreadyClosed: data?.already_closed === true });
  } catch (error) {
    console.error('Could not close room:', error.message);
    res.status(500).json({ error: 'Could not close room.' });
  }
});

// Change a room between public and locked. Only the owner can change this.
app.patch('/api/rooms/:roomId/type', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room owner can change room privacy.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const roomType = String(req.body?.roomType || '');
    const password = String(req.body?.password || '');
    if (!['public', 'locked'].includes(roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
    let passwordHash = null;
    const writePassword = roomType === 'locked';
    if (writePassword) {
      if (password.trim().length < 4 || password.length > 64) return res.status(400).json({ error: 'A new locked-room password must be 4 to 64 characters.' });
      passwordHash = await makePasswordHash(password);
    }
    const { data, error } = await db.rpc('talkzy_update_room_settings_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_room_patch: { room_type: roomType },
      p_approval: {},
      p_write_password: writePassword,
      p_password_hash: passwordHash,
      p_delete_password: roomType === 'public'
    });
    if (error) {
      if (/42501/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can change room privacy.' });
      if (/55000/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json({ room: data?.room || null });
  } catch (error) {
    console.error('Could not change room privacy:', error.message);
    res.status(500).json({ error: 'Could not change room privacy.' });
  }
});

// Add a room admin. The target user must already be a room member.
app.post('/api/rooms/:roomId/admins', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const targetId = String(req.body?.userId || '').trim();
    if (!targetId) return res.status(400).json({ error: 'Enter a valid member user ID.' });
    const { data, error } = await db.rpc('talkzy_add_room_admin_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: targetId
    });
    if (error) {
      if (/42501|Only the original room creator/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can appoint admins.' });
      if (/current room member/i.test(error.message || '')) return res.status(400).json({ error: 'That user must join the room before becoming an admin.' });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.status(201).json({ adminAdded: true, userId: targetId, result: data });
  } catch (error) {
    console.error('Could not add room admin:', error.message);
    res.status(500).json({ error: 'Could not add this room admin.' });
  }
});

// Remove a room admin. Only the owner can do this.
app.delete('/api/rooms/:roomId/admins/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_remove_room_admin_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: req.params.userId
    });
    if (error) {
      if (/42501|Only the original room creator/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room owner can remove room admins.' });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.json({ adminRemoved: true, result: data });
  } catch (error) {
    console.error('Could not remove room admin:', error.message);
    res.status(500).json({ error: 'Could not remove this room admin.' });
  }
});

// Promote a member to speaker or return them to listener. Owner/admin only.
app.patch('/api/rooms/:roomId/members/:userId/role', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const role = String(req.body?.role || '');
    if (!['listener', 'speaker'].includes(role)) return res.status(400).json({ error: 'Role must be listener or speaker.' });
    const { data, error } = await db.rpc('talkzy_set_room_member_role_atomic', {
      p_room_id: room.id, p_actor_id: req.talkzyUser.id, p_target_id: req.params.userId, p_role: role
    });
    if (error) {
      if (/42501|Only the owner|Only a room admin/i.test(error.message || '')) return res.status(403).json({ error: 'Only the owner or a room admin can manage speakers.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/ROOM_MEMBER_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room member not found.' });
      if (/creator role cannot be changed/i.test(error.message || '')) return res.status(400).json({ error: 'The room owner role cannot be changed.' });
      throw error;
    }
    res.json(data);
  } catch (error) {
    console.error('Could not change member role:', error.message);
    res.status(500).json({ error: 'Could not change member role.' });
  }
});

// Remove a member from a room. Owner or admin only.
app.delete('/api/rooms/:roomId/members/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const actorId = req.talkzyUser.id;
    const targetId = req.params.userId;
    const { data, error } = await db.rpc('talkzy_remove_room_member_atomic', {
      p_room_id: room.id, p_actor_id: actorId, p_target_id: targetId
    });
    if (error) {
      if (/42501|Only the owner|Only the room owner/i.test(error.message || '')) return res.status(403).json({ error: error.message });
      if (/ROOM_CLOSED|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND|Room not found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/owner cannot be removed/i.test(error.message || '')) return res.status(400).json({ error: 'The room owner cannot be removed.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${targetId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Removed member music-file cleanup:', storageError.message);
    }
    res.json({ removed: true });
  } catch (error) {
    console.error('Could not remove room member:', error.message);
    res.status(500).json({ error: 'Could not remove room member.' });
  }
});

// Live room presence: active members, owner, admins and tourist visitors.
app.post('/api/rooms/:roomId/presence/ping', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_room_presence_ping_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id
    });
    if (error) {
      if (/NOT_IN_ROOM/i.test(error.message || '')) return res.status(403).json({ error: 'Enter the room to appear in its live user list.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { active: true });
  } catch (error) {
    console.error('Could not update room presence:', error.message);
    res.status(500).json({ error: 'Could not update room presence.' });
  }
});

// Personal room music streams. Each participant owns and controls only their own stream.
const roomMusicSignedUrlCache = new Map();
const ROOM_MUSIC_SIGNED_URL_TTL_MS = 50 * 60 * 1000;

async function getRoomMusicSignedUrl(objectPath) {
  const now = Date.now();
  const cached = roomMusicSignedUrlCache.get(objectPath);
  if (cached && cached.expiresAt > now + 60_000) return cached.url;

  if (/^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath)) return objectPath;
  const { data, error } = await db.storage
    .from('talkzy-room-music').createSignedUrl(objectPath, 3600);
  if (error || !data?.signedUrl) {
    if (error) throw error;
    throw new Error('Could not sign room music file.');
  }

  // Keep the in-memory cache shorter than the storage URL lifetime so clients
  // never receive URLs close to expiration during normal room polling.
  roomMusicSignedUrlCache.set(objectPath, {
    url: data.signedUrl,
    expiresAt: now + ROOM_MUSIC_SIGNED_URL_TTL_MS
  });

  if (roomMusicSignedUrlCache.size > 1000) {
    for (const [key, entry] of roomMusicSignedUrlCache) {
      if (entry.expiresAt <= now || roomMusicSignedUrlCache.size > 900) {
        roomMusicSignedUrlCache.delete(key);
      }
    }
  }
  return data.signedUrl;
}

async function buildRoomMusicState(roomId, userId) {
  const { data: rows, error } = await db.from('talkzy_room_music_state')
    .select('room_id, user_id, queue, current_index, is_playing, current_time_seconds, repeat_mode, shuffle, volume, updated_at')
    .eq('room_id', roomId);
  if (error) throw error;
  const activeRows = rows || [];
  const userIds = activeRows.map(row => row.user_id);
  let profiles = [];
  if (userIds.length) {
    const { data, error: profileError } = await db.from('talkzy_profiles')
      .select('id, display_name, avatar_url').in('id', userIds);
    if (profileError) throw profileError;
    profiles = data || [];
  }
  const profileMap = new Map(profiles.map(profile => [profile.id, profile]));
  const streams = [];
  for (const row of activeRows) {
    const queue = Array.isArray(row.queue) ? row.queue : [];
    const originalCurrentPath = queue[Number(row.current_index) || 0]?.object_path || null;
    const signedQueue = [];
    for (const item of queue) {
      const objectPath = typeof item?.object_path === 'string' ? item.object_path : '';
      const appwriteMusicUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath);
      if ((!objectPath.startsWith(`${row.user_id}/${roomId}/`) && !appwriteMusicUrl) ||
          objectPath.includes('..') || objectPath.length > 1200) continue;
      try {
        const signedUrl = await getRoomMusicSignedUrl(objectPath);
        signedQueue.push({
          title: String(item.title || 'Untitled song').slice(0, 120),
          object_path: objectPath,
          url: signedUrl
        });
      } catch (signError) {
        console.error('Skipping unavailable room music object:', signError.message || objectPath);
      }
    }
    const currentIndex = signedQueue.findIndex(item => item.object_path === originalCurrentPath);
    const hasCurrentTrack = currentIndex >= 0;
    streams.push({
      user_id: row.user_id,
      display_name: profileMap.get(row.user_id)?.display_name || 'TALKZY User',
      avatar_url: profileMap.get(row.user_id)?.avatar_url || null,
      queue: signedQueue,
      current_index: hasCurrentTrack ? currentIndex : 0,
      is_playing: Boolean(row.is_playing && hasCurrentTrack && signedQueue.length > 0),
      current_time_seconds: hasCurrentTrack ? row.current_time_seconds : 0,
      repeat_mode: row.repeat_mode || 'off',
      shuffle: Boolean(row.shuffle),
      volume: Number(row.volume ?? 0.8),
      updated_at: row.updated_at,
      is_mine: row.user_id === userId
    });
  }
  return streams;
}

app.get('/api/rooms/:roomId/music', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to hear its music streams.' });
    }
    const streams = await buildRoomMusicState(room.id, req.talkzyUser.id);
    res.set('Cache-Control', 'no-store').json({ streams });
  } catch (error) {
    console.error('Could not load room music streams:', error.message);
    res.status(500).json({ error: 'Could not load room music streams.' });
  }
});

app.put('/api/rooms/:roomId/music/me', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room before sharing music.' });
    }
    const body = req.body || {};
    const inputQueue = body.queue === undefined ? [] : body.queue;
    if (!Array.isArray(inputQueue) || inputQueue.length > 20) {
      return res.status(400).json({ error: 'Your music list can contain up to 20 songs.' });
    }
    const queue = [];
    for (const item of inputQueue) {
      const objectPath = String(item?.object_path || '');
      const title = String(item?.title || '').trim().slice(0, 120);
      const appwriteMusicUrl = /^https:\/\/sgp\.cloud\.appwrite\.io\/v1\/storage\/buckets\/talkzy_backup_media\/files\/[A-Za-z0-9_-]+\/view\?project=talkzy-backup(?:&.*)?$/i.test(objectPath);
      if ((!objectPath.startsWith(`${req.talkzyUser.id}/${room.id}/`) && !appwriteMusicUrl) ||
          objectPath.includes('..') || !title || objectPath.length > 1200) {
        return res.status(400).json({ error: 'One of your music files is invalid.' });
      }
      queue.push({ object_path: objectPath, title });
    }
    const currentIndex = Number(body.current_index ?? 0);
    if (!Number.isInteger(currentIndex) || currentIndex < 0 ||
        (queue.length ? currentIndex >= queue.length : currentIndex !== 0)) {
      return res.status(400).json({ error: 'Invalid current song selection.' });
    }
    const currentTime = Number(body.current_time_seconds ?? 0);
    if (!Number.isFinite(currentTime) || currentTime < 0 || currentTime > 86400) {
      return res.status(400).json({ error: 'Invalid music playback position.' });
    }
    const volume = Number(body.volume ?? 0.8);
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
      return res.status(400).json({ error: 'Invalid music volume.' });
    }
    const musicState = {
      queue,
      current_index: currentIndex,
      is_playing: Boolean(body.is_playing) && queue.length > 0,
      current_time_seconds: currentTime,
      repeat_mode: ['off', 'one', 'all'].includes(body.repeat_mode) ? body.repeat_mode : 'off',
      shuffle: Boolean(body.shuffle),
      volume
    };
    const { error } = await db.rpc('talkzy_update_room_music_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_state: musicState
    });
    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) return res.status(403).json({ error: 'Enter the room before sharing music.' });
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/INVALID_MUSIC/i.test(error.message || '')) return res.status(400).json({ error: 'Your music settings or playlist are invalid.' });
      throw error;
    }
    const streams = await buildRoomMusicState(room.id, req.talkzyUser.id);
    const state = streams.find(stream => stream.user_id === req.talkzyUser.id) || null;
    res.set('Cache-Control', 'no-store').json({ state });
  } catch (error) {
    console.error('Could not update personal room music:', error.message);
    res.status(500).json({ error: 'Could not update your room music.' });
  }
});

app.delete('/api/rooms/:roomId/music/me', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_delete_room_music_atomic', {
      p_room_id: room.id, p_user_id: userId
    });
    if (error) throw error;
    const paths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (paths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(paths);
      if (storageError) console.error('Could not remove stopped room music files:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ stopped: true });
  } catch (error) {
    console.error('Could not stop personal room music:', error.message);
    res.status(500).json({ error: 'Could not stop your music stream.' });
  }
});

app.get('/api/rooms/:roomId/youtube', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Enter the room to view its YouTube player.' });
    }
    const { data, error } = await db.from('talkzy_room_youtube_state')
      .select('room_id, video_id, queue, is_playing, current_time_seconds, updated_by, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      state: data || { room_id: room.id, video_id: null, queue: [], is_playing: false, current_time_seconds: 0, updated_by: null, updated_at: null }
    });
  } catch (error) {
    console.error('Could not load shared YouTube state:', error.message);
    res.status(500).json({ error: 'Could not load the room YouTube player.' });
  }
});

app.put('/api/rooms/:roomId/youtube', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canManageRoom(room, req.talkzyUser.id))) {
      return res.status(403).json({ error: 'Only the room owner or an admin can control YouTube.' });
    }
    const body = req.body || {};
    const videoId = body.video_id == null || body.video_id === '' ? null : String(body.video_id);
    if (videoId && !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      return res.status(400).json({ error: 'Enter a valid YouTube video link or ID.' });
    }
    const queueInput = body.queue === undefined ? [] : body.queue;
    const maxQueuedItems = videoId ? 19 : 20;
    if (!Array.isArray(queueInput) || queueInput.length > maxQueuedItems) {
      return res.status(400).json({ error: 'The room YouTube playlist can contain up to 20 videos including the current video.' });
    }
    const queue = [];
    for (const item of queueInput) {
      const id = String(item?.video_id || '');
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
        return res.status(400).json({ error: 'The queue contains an invalid YouTube video.' });
      }
      queue.push({ video_id: id, title: String(item?.title || 'YouTube video').slice(0, 120), added_by: String(item?.added_by || 'Member').slice(0, 40) });
    }
    const currentTime = Number(body.current_time_seconds ?? 0);
    if (!Number.isFinite(currentTime) || currentTime < 0 || currentTime > 86400) {
      return res.status(400).json({ error: 'Invalid YouTube playback position.' });
    }
    const payload = {
      room_id: room.id,
      video_id: videoId,
      queue,
      is_playing: Boolean(body.is_playing),
      current_time_seconds: currentTime,
      updated_by: req.talkzyUser.id,
      updated_at: new Date().toISOString()
    };
    const { data, error } = await db.from('talkzy_room_youtube_state')
      .upsert(payload, { onConflict: 'room_id' })
      .select('room_id, video_id, queue, is_playing, current_time_seconds, updated_by, updated_at')
      .single();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ state: data });
  } catch (error) {
    console.error('Could not update shared YouTube state:', error.message);
    res.status(500).json({ error: 'Could not update the room YouTube player.' });
  }
});

app.get('/api/rooms/:roomId/presence', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const allowed = room.owner_id === userId || await isRoomAdmin(room.id, userId) ||
      await isRoomMember(room.id, userId) || await isRoomVisitor(room.id, userId);
    if (!allowed) return res.status(403).json({ error: 'Enter the room to view its live users.' });
    const cutoff = new Date(Date.now() - 75000).toISOString();
    const { error: staleCleanupError } = await db.from('talkzy_room_presence')
      .delete().eq('room_id', room.id).lt('last_seen_at', cutoff);
    if (staleCleanupError) throw staleCleanupError;
    const { data, error } = await db.from('talkzy_room_presence')
      .select('user_id, presence_role, last_seen_at').eq('room_id', room.id)
      .gte('last_seen_at', cutoff).order('last_seen_at', { ascending: false });
    if (error) throw error;
    const rows = data || [];
    const ids = rows.map(row => row.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url, country').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const users = rows.map(row => {
      const profile = (profiles || []).find(item => item.id === row.user_id);
      const role = row.presence_role;
      return {
        user_id: row.user_id,
        display_name: profile?.display_name || 'TALKZY User',
        talkzy_id: profile?.talkzy_id || null,
        avatar_url: profile?.avatar_url || null,
        country: profile?.country || null,
        level: null,
        badges: [role === 'owner' ? 'Room Owner' : role === 'admin' ? 'Admin' : role === 'tourist' ? 'Tourist' : 'Member'],
        presence_role: role,
        last_seen_at: row.last_seen_at
      };
    });
    res.set('Cache-Control', 'no-store').json({ users, total: users.length });
  } catch (error) {
    console.error('Could not load live room users:', error.message);
    res.status(500).json({ error: 'Could not load live room users.' });
  }
});

app.post('/api/rooms/:roomId/presence/leave', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const userId = req.talkzyUser.id;
    const { data, error } = await db.rpc('talkzy_room_exit_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_remove_membership: false
    });
    if (error) {
      if (/user_not_in_room/i.test(error.message || '')) return res.status(403).json({ error: 'You are no longer in this room.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${userId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Room exit music-file cleanup:', storageError.message);
    }
    res.set('Cache-Control', 'no-store').json({ left: true, clearedAt: data?.cleared_at || null });
  } catch (error) {
    console.error('Could not complete room exit cleanup:', error.message);
    res.status(500).json({ error: 'Could not complete room exit cleanup.' });
  }
});

// List room members.
app.get('/api/rooms/:roomId/members', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') {
  return res.status(409).json({
    error: 'This room is closed.'
  });
    }

    // Room membership is publicly viewable from the Room Details popup.
    // Only authenticated users can reach this endpoint because userAuth is required.
    const { data, error } = await db
      .from('talkzy_room_members')
      .select('user_id, role, joined_at')
      .eq('room_id', room.id);

    if (error) throw error;

    const userIds = (data || []).map(member => member.user_id);
    const { data: adminRows, error: adminRowsError } = await db.from('talkzy_room_admins')
      .select('user_id').eq('room_id', room.id);
    if (adminRowsError) throw adminRowsError;
    const adminIds = new Set((adminRows || []).map(item => item.user_id));
    // The public directory contains only the owner, admins, and joined members.
    // Current visitors are deliberately excluded from this endpoint.
    const allIds = [...new Set([room.owner_id, ...userIds, ...adminIds].filter(Boolean))];
    const { data: allProfiles, error: allProfileError } = allIds.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id,display_name,avatar_url,country').in('id', allIds)
      : { data: [], error: null };
    if (allProfileError) throw allProfileError;
    const { data: chatBans, error: chatBanError } = await db.from('talkzy_room_chat_bans')
      .select('user_id').eq('room_id', room.id);
    if (chatBanError) throw chatBanError;
    const bannedIds = new Set((chatBans || []).map(row => row.user_id));
    const membershipRows = (data || []).map(member => ({ ...member, is_visitor: false }));
    for (const adminId of adminIds) {
      if (!membershipRows.some(member => member.user_id === adminId)) {
        membershipRows.push({ user_id: adminId, role: 'admin', is_visitor: false });
      }
    }
    if (room.owner_id && !membershipRows.some(member => member.user_id === room.owner_id)) {
      membershipRows.unshift({ user_id: room.owner_id, role: 'owner', is_visitor: false });
    }
    const membersWithProfiles = membershipRows.map(member => {
      const profile = (allProfiles || []).find(item => item.id === member.user_id);
      const isOwner = member.user_id === room.owner_id;
      return {
        ...member,
        role: isOwner ? 'owner' : adminIds.has(member.user_id) ? 'admin' : 'member',
        talkzy_id: profile?.talkzy_id || null,
        display_name: profile?.display_name || 'TALKZY User',
        avatar_url: profile?.avatar_url || null,
        country: profile?.country || null,
        is_owner: isOwner,
        is_admin: !isOwner && adminIds.has(member.user_id),
        is_chat_banned: bannedIds.has(member.user_id)
      };
    });
    res.set('Cache-Control', 'no-store').json({ members: membersWithProfiles });
  } catch (error) {
    console.error('Could not load room members:', error.message);
    res.status(500).json({ error: 'Could not load room members.' });
  }
});

// =========================================
// ROOM CREATOR SETTINGS, ADMIN/KICK LISTS AND ROOM ACTIVITIES
// =========================================


function roomWeekStartGmt3(now = new Date()) {
  const shifted = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const day = shifted.getUTCDay();
  shifted.setUTCDate(shifted.getUTCDate() - ((day + 6) % 7));
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - 3 * 60 * 60 * 1000);
}
async function roomGiftTotals(roomId, from, to) {
  let total=0, offset=0, rows=[];
  do {
    let query = db.from('talkzy_room_gift_transactions')
      .select('total_coins,created_at').eq('room_id', roomId).gte('created_at', from.toISOString())
      .order('created_at',{ascending:true}).range(offset,offset+999);
    if (to) query = query.lt('created_at', to.toISOString());
    const { data, error } = await query;
    if (error) throw error;
    rows=data||[];
    total += rows.reduce((sum,row)=>sum+Number(row.total_coins||0),0);
    offset += rows.length;
  } while(rows.length===1000);
  return total;
}
const ROOM_COIN_RULE_FALLBACK = [
  { trophy_min: 0, medal_key: 'base', reward_ratio: 0.05, weekly_limit: 12000000 },
  { trophy_min: 40000000, medal_key: 'medal_40m', reward_ratio: 0.06, weekly_limit: 16000000 },
  { trophy_min: 120000000, medal_key: 'medal_120m', reward_ratio: 0.07, weekly_limit: 20000000 },
  { trophy_min: 400000000, medal_key: 'medal_400m', reward_ratio: 0.08, weekly_limit: 22000000 },
  { trophy_min: 1200000000, medal_key: 'medal_1200m', reward_ratio: 0.09, weekly_limit: 24000000 },
  { trophy_min: 2400000000, medal_key: 'medal_2400m', reward_ratio: 0.10, weekly_limit: 26000000 },
  { trophy_min: 4000000000, medal_key: 'medal_4000m', reward_ratio: 0.11, weekly_limit: 28000000 },
  { trophy_min: 20000000000, medal_key: 'medal_20000m', reward_ratio: 0.11, weekly_limit: 60000000 },
  { trophy_min: 40000000000, medal_key: 'medal_40000m', reward_ratio: 0.11, weekly_limit: 120000000 }
];

async function roomCoinSummary(room) {
  const now = new Date();
  const weekStart = roomWeekStartGmt3(now);
  const lastWeekStart = new Date(weekStart.getTime() - 7 * 86400000);
  const tomorrow = new Date(now); tomorrow.setUTCHours(0,0,0,0); tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
  const localShift = new Date(now.getTime()+3*60*60*1000); localShift.setUTCHours(0,0,0,0);
  const todayStart = new Date(localShift.getTime()-3*60*60*1000);
  const [lifetimeTrophy,weekTrophy,todayTrophy,lastWeekTrophy,rules,account] = await Promise.all([
    roomGiftTotals(room.id,new Date(0),null),
    roomGiftTotals(room.id,weekStart,null),
    roomGiftTotals(room.id,todayStart,null),
    roomGiftTotals(room.id,lastWeekStart,weekStart),
    db.from('talkzy_room_coin_rules').select('*').order('trophy_min',{ascending:true}),
    db.from('talkzy_room_coin_accounts').select('balance,lifetime_earned,lifetime_claimed').eq('room_id',room.id).maybeSingle()
  ]);
  if (rules.error) throw rules.error;
  if (account.error) throw account.error;
  const rows=Array.isArray(rules.data) && rules.data.length ? rules.data : ROOM_COIN_RULE_FALLBACK;
  const rule=rows.filter(x=>Number(x.trophy_min)<=lifetimeTrophy).slice(-1)[0]||{reward_ratio:0.05,weekly_limit:12000000};
  const ratio=Number(rule.reward_ratio);
  const totalReward=Math.min(Math.floor(weekTrophy*ratio),Number(rule.weekly_limit));
  const todayReward=Math.min(Math.floor(todayTrophy*ratio),Number(rule.weekly_limit));
  const lastWeekReward=Math.min(Math.floor(lastWeekTrophy*ratio),Number(rule.weekly_limit));
  const roomAccountBalance=Number(account.data?.balance||0);
  return {weekStart:weekStart.toISOString().slice(0,10),roomTrophy:lifetimeTrophy,weeklyGiftCoins:weekTrophy,todayGiftCoins:todayTrophy,ratio:Math.round(ratio*100),claimable:roomAccountBalance,roomAccountBalance,lifetimeEarned:Number(account.data?.lifetime_earned||0),lifetimeClaimed:Number(account.data?.lifetime_claimed||0),todayReward,weekReward:totalReward,lastWeekReward,weeklyLimit:Number(rule.weekly_limit),coinRules:rows};
}

app.get('/api/rooms/:roomId/trophy-leaderboard', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view its trophy.'});
    const period=String(req.query.period||'daily').toLowerCase();
    if(!['daily','weekly','monthly'].includes(period)) return res.status(400).json({error:'Invalid trophy period.'});
    // All leaderboard periods use India Standard Time boundaries.
    const IST_OFFSET=330*60*1000;
    const shiftedNow=new Date(Date.now()+IST_OFFSET);
    const startShifted=new Date(shiftedNow);
    if(period==='daily') startShifted.setUTCHours(0,0,0,0);
    if(period==='weekly') {
      startShifted.setUTCHours(0,0,0,0);
      startShifted.setUTCDate(startShifted.getUTCDate()-((startShifted.getUTCDay()+6)%7));
    }
    if(period==='monthly') { startShifted.setUTCHours(0,0,0,0); startShifted.setUTCDate(1); }
    const from=new Date(startShifted.getTime()-IST_OFFSET);
    const {data:transactions,error}=await db.from('talkzy_room_gift_transactions')
      .select('sender_id,total_coins').eq('room_id',room.id).gte('created_at',from.toISOString()).order('created_at',{ascending:true});
    if(error) throw error;
    const totals=new Map();
    for(const tx of (transactions||[])) totals.set(tx.sender_id,(totals.get(tx.sender_id)||0)+Number(tx.total_coins||0));
    const ids=Array.from(totals.keys());
    let profiles=[];
    if(ids.length) {
      const {data,error:profileError}=await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id',ids);
      if(profileError) throw profileError;
      profiles=data||[];
    }
    const leaderboard=ids.map(userId=>{
      const profile=profiles.find(item=>item.id===userId)||{};
      return {user_id:userId,display_name:profile.display_name||'TALKZY User',avatar_url:profile.avatar_url||null,gold_coins:totals.get(userId)||0};
    }).sort((a,b)=>b.gold_coins-a.gold_coins);
    const total=leaderboard.reduce((sum,item)=>sum+item.gold_coins,0);
    res.set('Cache-Control','no-store').json({period,from:from.toISOString(),total,leaderboard});
  } catch(error) {
    console.error('Room trophy leaderboard failed:',error.message);
    res.status(500).json({error:'Could not load room trophy rankings.'});
  }
});

app.get('/api/rooms/:roomId/coins', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view its rewards.'});
    const summary=await roomCoinSummary(room);
    res.set('Cache-Control','no-store').json({...summary,isOwner:room.owner_id===req.talkzyUser.id});
  } catch(error){ console.error('Room coin summary failed:',error.message); res.status(500).json({error:'Could not load room rewards.'}); }
});

app.post('/api/rooms/:roomId/coins/claim', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id) return res.status(403).json({error:'Only the room owner can collect Room Coins.'});
    const {data,error}=await db.rpc('talkzy_room_coin_claim',{p_room_id:room.id,p_user_id:req.talkzyUser.id});
    if(error) throw error;
    res.set('Cache-Control','no-store').json(data);
  } catch(error){ console.error('Room coin claim failed:',error.message); res.status(400).json({error:error.message||'Could not collect Room Coins.'}); }
});

app.get('/api/rooms/:roomId/support', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room to view Room Support.'});
    const summary=await roomCoinSummary(room);
    const isOwner=room.owner_id===req.talkzyUser.id;
    const isAdmin=!isOwner && await isRoomAdmin(room.id,req.talkzyUser.id);
    const [{data:candidateRows,error:candidateError},{data:profiles,error:profileError},{data:rules,error:ruleError}]=await Promise.all([
      db.from('talkzy_room_support_candidates').select('id,user_id,candidate_role,registered_at').eq('room_id',room.id).eq('active',true).order('registered_at',{ascending:true}),
      db.from('talkzy_profiles').select('id,display_name,avatar_url,talkzy_id'),
      db.from('talkzy_room_support_reward_rules').select('*').order('trophy_min',{ascending:true})
    ]);
    if(candidateError)throw candidateError;if(profileError)throw profileError;if(ruleError)throw ruleError;
    const candidates=(candidateRows||[]).map(x=>({...x,...((profiles||[]).find(p=>p.id===x.user_id)||{})}));
    const {data:ownCandidate,error:ownError}=await db.from('talkzy_room_support_candidates').select('id').eq('user_id',req.talkzyUser.id).eq('active',true).maybeSingle();
    if(ownError)throw ownError;
    res.set('Cache-Control','no-store').json({...summary,candidates,registered:!!ownCandidate,me:req.talkzyUser.id,isOwner,isAdmin,rewardRules:rules||[]});
  } catch(error){console.error('Room support summary failed:',error.message);res.status(500).json({error:'Could not load Room Support.'});}
});

app.post('/api/rooms/:roomId/support/register', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(!(await canEnterRoom(room,req.talkzyUser.id))) return res.status(403).json({error:'Enter this room before registering.'});
    const isOwner=room.owner_id===req.talkzyUser.id;
    const isAdmin=await isRoomAdmin(room.id,req.talkzyUser.id);
    if(!isOwner&&!isAdmin) return res.status(403).json({error:'Only this room owner or an admin can register.'});
    const summary=await roomCoinSummary(room);
    if(summary.weeklyGiftCoins<800000) return res.status(400).json({error:'Registration requires at least 800,000 Gold Coins sent inside the room this week.'});
    const {count,error:countError}=await db.from('talkzy_room_support_candidates').select('id',{count:'exact',head:true}).eq('room_id',room.id).eq('active',true);
    if(countError)throw countError;
    if(count>=20) return res.status(409).json({error:'This room already has the maximum of 20 candidates.'});
    const {data,error}=await db.from('talkzy_room_support_candidates').upsert({room_id:room.id,user_id:req.talkzyUser.id,candidate_role:isOwner?'owner':'admin',active:true},{onConflict:'room_id,user_id'}).select('id').single();
    if(error&&error.code==='23505') return res.status(409).json({error:'You are already registered in a room. Quit that registration first.'});
    if(error)throw error;
    res.json({success:true,candidate:data});
  } catch(error){console.error('Room support registration failed:',error.message);res.status(400).json({error:error.message||'Could not register.'});}
});

app.delete('/api/rooms/:roomId/support/candidates/:candidateId', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id) return res.status(403).json({error:'Only the room owner can edit the support candidate list.'});
    const {data,error}=await db.from('talkzy_room_support_candidates')
      .update({active:false}).eq('id',req.params.candidateId).eq('room_id',room.id).eq('candidate_role','admin').eq('active',true).select('id');
    if(error)throw error;
    if(!data?.length)return res.status(404).json({error:'Active admin candidate not found.'});
    res.json({success:true});
  } catch(error){console.error('Room support candidate removal failed:',error.message);res.status(400).json({error:error.message||'Could not remove candidate.'});}
});

app.post('/api/rooms/:roomId/support/quit', userAuth, async (req,res)=>{
  try {
    const room=await requireRoom(req,res); if(!room)return;
    const {data,error}=await db.from('talkzy_room_support_candidates').update({active:false}).eq('room_id',room.id).eq('user_id',req.talkzyUser.id).eq('active',true).select('id');
    if(error)throw error;
    if(!data?.length) return res.status(404).json({error:'You are not registered in this room.'});
    res.json({success:true});
  } catch(error){console.error('Room support quit failed:',error.message);res.status(400).json({error:error.message||'Could not quit registration.'});}
});

app.get('/api/rooms/:roomId/settings', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can view these settings.' });
    const { data, error } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic, tourists_send_text, tourists_send_pic, game_start_permissions, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      room: { id: room.id, room_name: room.room_name, description: room.description,
        room_dp_url: room.room_dp_url, room_type: room.room_type },
      settings: data || { tourists_on_mic: true, tourists_send_text: true, tourists_send_pic: false, game_start_permissions: {"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"} }
    });
  } catch (error) {
    console.error('Could not load room settings:', error.message);
    res.status(500).json({ error: 'Could not load room settings.' });
  }
});

app.get('/api/rooms/:roomId/game-permissions', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (!(await canEnterRoom(room, req.talkzyUser.id))) return res.status(403).json({ error: 'Enter the room to view game permissions.' });
    const { data, error } = await db.from('talkzy_room_settings')
      .select('game_start_permissions').eq('room_id', room.id).maybeSingle();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ game_start_permissions: data?.game_start_permissions || {"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"} });
  } catch (error) {
    console.error('Could not load room game permissions:', error.message);
    res.status(500).json({ error: 'Could not load room game permissions.' });
  }
});

app.put('/api/rooms/:roomId/game-permissions', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can change game permissions.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });

    const allowedGames = ["Ludo","Carrom","Playcards – Breez","UNO","Monster Crush","Truth and Dare","Snakes and Ladders","Jackaroo","Brainstorm","29"];
    const input = req.body?.gameStartPermissions;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return res.status(400).json({ error: 'Game permissions must be an object.' });
    }
    const permissions = {};
    for (const game of allowedGames) {
      const value = input[game];
      if (value !== 'all_members' && value !== 'owner_admins_only') {
        return res.status(400).json({ error: 'Choose a valid permission for ' + game + '.' });
      }
      permissions[game] = value;
    }

    const { data: existing, error: readError } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic,tourists_send_text,tourists_send_pic')
      .eq('room_id', room.id).maybeSingle();
    if (readError) throw readError;

    const { error: saveError } = await db.from('talkzy_room_settings').upsert({
      room_id: room.id,
      tourists_on_mic: existing?.tourists_on_mic ?? true,
      tourists_send_text: existing?.tourists_send_text ?? true,
      tourists_send_pic: existing?.tourists_send_pic ?? false,
      game_start_permissions: permissions
    }, { onConflict: 'room_id' });
    if (saveError) throw saveError;

    res.set('Cache-Control', 'no-store').json({ game_start_permissions: permissions });
  } catch (error) {
    console.error('Could not save room game permissions:', error.message);
    res.status(500).json({ error: 'Could not save room game permissions.' });
  }
});

app.patch('/api/rooms/:roomId/settings', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can change settings.' });
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });

    const body = req.body || {};
    const patch = {};
    if (body.roomName !== undefined) {
      const value = String(body.roomName).trim();
      if (!value || value.length > 40) return res.status(400).json({ error: 'Room name must be 1–40 characters.' });
      patch.room_name = value;
    }
    if (body.announcement !== undefined) {
      const value = String(body.announcement);
      if (value.length > 240) return res.status(400).json({ error: 'Announcement must be 240 characters or fewer.' });
      patch.description = value.trim();
    }
    if (body.roomDpUrl !== undefined) {
      const value = body.roomDpUrl === null ? null : String(body.roomDpUrl).trim();
      if (value && value.length > 1000) return res.status(400).json({ error: 'Room DP URL is too long.' });
      if (value) {
        try {
          const parsed = new URL(value);
          if (parsed.protocol !== 'https:') throw new Error('HTTPS required');
        } catch {
          return res.status(400).json({ error: 'Room DP must be a valid HTTPS URL.' });
        }
      }
      patch.room_dp_url = value;
    }

    let nextType = room.room_type;
    if (body.roomType !== undefined) {
      if (!['public', 'locked'].includes(body.roomType)) return res.status(400).json({ error: 'Room type must be public or locked.' });
      nextType = body.roomType;
    }
    const password = body.password === undefined ? '' : String(body.password);
    const writePassword = password.length > 0;
    let passwordHash = null;
    if (writePassword) {
      if (password.trim().length < 4 || password.length > 64) return res.status(400).json({ error: 'Room password must be 4–64 non-whitespace characters.' });
      passwordHash = await makePasswordHash(password);
      nextType = 'locked';
    } else if (room.room_type === 'locked') {
      const { data, error } = await db.from('talkzy_room_passwords')
        .select('password_hash').eq('room_id', room.id).maybeSingle();
      if (error) throw error;
      passwordHash = data?.password_hash || null;
    }
    if (nextType === 'locked' && !passwordHash && !writePassword) {
      return res.status(400).json({ error: 'Set a room password before switching this room to locked.' });
    }
    if (body.roomType !== undefined || writePassword) patch.room_type = nextType;

    let gameStartPermissions = null;
    if (body.gameStartPermissions !== undefined) {
      const allowedGames = ["Ludo","Carrom","Playcards – Breez","UNO","Monster Crush","Truth and Dare","Snakes and Ladders","Jackaroo","Brainstorm","29"];
      const input = body.gameStartPermissions;
      if (!input || typeof input !== 'object' || Array.isArray(input)) return res.status(400).json({ error: 'Game permissions must be an object.' });
      gameStartPermissions = {};
      for (const game of allowedGames) {
        const value = input[game];
        if (value !== 'all_members' && value !== 'owner_admins_only') return res.status(400).json({ error: 'Choose a valid permission for ' + game + '.' });
        gameStartPermissions[game] = value;
      }
    }

    const approval = {};
    for (const [key, column] of [
      ['touristsOnMic', 'tourists_on_mic'],
      ['touristsSendText', 'tourists_send_text'],
      ['touristsSendPic', 'tourists_send_pic']
    ]) {
      if (body[key] !== undefined) {
        if (typeof body[key] !== 'boolean') return res.status(400).json({ error: key + ' must be true or false.' });
        approval[column] = body[key];
      }
    }

    const { data, error } = await db.rpc('talkzy_update_room_settings_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_room_patch: patch,
      p_approval: approval,
      p_write_password: writePassword,
      p_password_hash: writePassword ? passwordHash : null,
      p_delete_password: nextType === 'public' && (body.roomType !== undefined || body.password !== undefined)
    });
    if (error) {
      if (/42501|Only the original room owner/i.test(error.message || '')) return res.status(403).json({ error: 'Only the room creator can change settings.' });
      if (/55000|Room is closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/P0002|Room not found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      if (/Invalid|Unsupported|password/i.test(error.message || '')) return res.status(400).json({ error: error.message });
      throw error;
    }
    if (gameStartPermissions) {
      const { error: seedError } = await db.from('talkzy_room_settings').upsert({
        room_id: room.id,
        tourists_on_mic: true,
        tourists_send_text: true,
        tourists_send_pic: false,
        game_start_permissions: gameStartPermissions
      }, { onConflict: 'room_id', ignoreDuplicates: true });
      if (seedError) throw seedError;
      const { error: permissionError } = await db.from('talkzy_room_settings')
        .update({ game_start_permissions: gameStartPermissions }).eq('room_id', room.id);
      if (permissionError) throw permissionError;
    }
    const { data: savedSettings, error: savedSettingsError } = await db.from('talkzy_room_settings')
      .select('tourists_on_mic, tourists_send_text, tourists_send_pic, game_start_permissions, updated_at')
      .eq('room_id', room.id).maybeSingle();
    if (savedSettingsError) throw savedSettingsError;
    res.set('Cache-Control', 'no-store').json({ room: data?.room || room, settings: savedSettings || data?.settings || null });
  } catch (error) {
    console.error('Could not save room settings:', error.message);
    res.status(500).json({ error: 'Could not save room settings.' });
  }
});

app.get('/api/rooms/:roomId/admins', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can manage administrators.' });
    const { data, error } = await db.from('talkzy_room_admins')
      .select('user_id, created_at').eq('room_id', room.id).order('created_at', { ascending: false });
    if (error) throw error;
    const ids = (data || []).map(x => x.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    res.json({ admins: (data || []).map(x => ({ ...x, ...(profiles || []).find(p => p.id === x.user_id) })) });
  } catch (error) {
    console.error('Could not load room admins:', error.message);
    res.status(500).json({ error: 'Could not load room administrators.' });
  }
});

app.get('/api/rooms/:roomId/kicklist', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can view the kick list.' });
    const { data, error } = await db.from('talkzy_room_kicklist')
      .select('user_id, kicked_by, reason, created_at').eq('room_id', room.id).order('created_at', { ascending: false });
    if (error) throw error;
    const ids = (data || []).map(x => x.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id, talkzy_id, display_name, avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    res.json({ kicked: (data || []).map(x => ({ ...x, ...(profiles || []).find(p => p.id === x.user_id) })) });
  } catch (error) {
    console.error('Could not load room kick list:', error.message);
    res.status(500).json({ error: 'Could not load the kick list.' });
  }
});

app.delete('/api/rooms/:roomId/kicklist/:userId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can remove people from the kick list.' });
    const { error } = await db.from('talkzy_room_kicklist').delete()
      .eq('room_id', room.id).eq('user_id', req.params.userId);
    if (error) throw error;
    res.json({ removed: true });
  } catch (error) {
    console.error('Could not update room kick list:', error.message);
    res.status(500).json({ error: 'Could not update the kick list.' });
  }
});

app.post('/api/rooms/:roomId/members/:userId/kick', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const targetId = req.params.userId;
    const { data, error } = await db.rpc('talkzy_kick_room_member_atomic', {
      p_room_id: room.id,
      p_actor_id: req.talkzyUser.id,
      p_target_id: targetId,
      p_reason: String(req.body?.reason || '').trim().slice(0, 200)
    });
    if (error) {
      if (/42501|Only the room creator|Only the room owner|administrator can kick/i.test(error.message || '')) return res.status(403).json({ error: error.message });
      if (/room_owner_cannot_be_kicked/i.test(error.message || '')) return res.status(400).json({ error: 'The room creator cannot be kicked.' });
      if (/room_closed/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/room_not_found/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    const musicPaths = (Array.isArray(data?.music_paths) ? data.music_paths : [])
      .filter(path => typeof path === 'string' && path.startsWith(`${targetId}/${room.id}/`) && !path.includes('..'));
    if (musicPaths.length) {
      const { error: storageError } = await db.storage.from('talkzy-room-music').remove(musicPaths);
      if (storageError) console.error('Kicked member music-file cleanup:', storageError.message);
    }
    res.json({ kicked: true });
  } catch (error) {
    console.error('Could not kick room member:', error.message);
    res.status(500).json({ error: 'Could not kick room member.' });
  }
});

app.get('/api/rooms/:roomId/activities', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const owner = room.owner_id === req.talkzyUser.id;
    const member = owner || await isRoomMember(room.id, req.talkzyUser.id);
    const tourist = !member && await isRoomVisitor(room.id, req.talkzyUser.id);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room to view its activities.' });
    // Room Information shows only owner-created activities that have been
    // published (upcoming/ongoing) or completed (past). Drafts stay private.
    const query = db.from('talkzy_room_activities')
      .select('id, room_id, created_by, title, welcome_message, description, poster_url, starts_at, ends_at, status, published_at, created_at')
      .eq('room_id', room.id)
      .eq('created_by', room.owner_id)
      .in('status', ['published', 'completed'])
      .order('starts_at', { ascending: true, nullsFirst: false });
    const { data, error } = await query;
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({ activities: data || [] });
  } catch (error) {
    console.error('Could not load room activities:', error.message);
    res.status(500).json({ error: 'Could not load room activities.' });
  }
});

app.post('/api/rooms/:roomId/activities', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can create room activities.' });
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const posterUrl = req.body?.posterUrl ? String(req.body.posterUrl).trim() : null;
    const startsAt = req.body?.startsAt ? String(req.body.startsAt) : null;
    const endsAt = req.body?.endsAt ? String(req.body.endsAt) : null;
    if (!title || title.length > 100) return res.status(400).json({ error: 'Activity title must be 1–100 characters.' });
    if (description.length > 2000) return res.status(400).json({ error: 'Activity description must be 2,000 characters or less.' });
    if (posterUrl && (posterUrl.length > 2048 || !/^https:\/\/\S+$/i.test(posterUrl))) return res.status(400).json({ error: 'Poster must be a secure URL under 2,048 characters.' });
    if (startsAt && Number.isNaN(Date.parse(startsAt))) return res.status(400).json({ error: 'Activity start time is invalid.' });
    if (endsAt && Number.isNaN(Date.parse(endsAt))) return res.status(400).json({ error: 'Activity end time is invalid.' });
    if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) return res.status(400).json({ error: 'Activity end time must be after its start time.' });
    const { data, error } = await db.from('talkzy_room_activities').insert({
      room_id: room.id, created_by: req.talkzyUser.id, title, description,
      poster_url: posterUrl, starts_at: startsAt, ends_at: endsAt
    }).select('*').single();
    if (error) throw error;
    res.status(201).json({ activity: data });
  } catch (error) {
    console.error('Could not create room activity:', error.message);
    res.status(500).json({ error: 'Could not create room activity.' });
  }
});

app.patch('/api/rooms/:roomId/activities/:activityId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can edit activities.' });
    const { data: existing, error: readError } = await db.from('talkzy_room_activities')
      .select('*').eq('id', req.params.activityId).eq('room_id', room.id).maybeSingle();
    if (readError) throw readError;
    if (!existing) return res.status(404).json({ error: 'Room activity not found.' });
    if (existing.status !== 'draft' && (existing.status !== 'published' || (existing.starts_at && Date.parse(existing.starts_at) <= Date.now()))) return res.status(409).json({ error: 'Activities cannot be edited after they start.' });
    const patch = {};
    if (req.body?.title !== undefined) {
      patch.title = String(req.body.title).trim();
      if (!patch.title || patch.title.length > 100) return res.status(400).json({ error: 'Activity title must be 1–100 characters.' });
    }
    if (req.body?.description !== undefined) {
      patch.description = String(req.body.description).trim();
      if (patch.description.length > 2000) return res.status(400).json({ error: 'Activity description must be 2,000 characters or less.' });
    }
    if (req.body?.posterUrl !== undefined) {
      patch.poster_url = req.body.posterUrl ? String(req.body.posterUrl).trim() : null;
      if (patch.poster_url && (patch.poster_url.length > 2048 || !/^https:\/\/\S+$/i.test(patch.poster_url))) return res.status(400).json({ error: 'Poster must be a secure URL under 2,048 characters.' });
    }
    if (req.body?.startsAt !== undefined) {
      patch.starts_at = req.body.startsAt ? String(req.body.startsAt) : null;
      if (patch.starts_at && Number.isNaN(Date.parse(patch.starts_at))) return res.status(400).json({ error: 'Activity start time is invalid.' });
    }
    if (req.body?.endsAt !== undefined) {
      patch.ends_at = req.body.endsAt ? String(req.body.endsAt) : null;
      if (patch.ends_at && Number.isNaN(Date.parse(patch.ends_at))) return res.status(400).json({ error: 'Activity end time is invalid.' });
    }
    const nextStart = patch.starts_at !== undefined ? patch.starts_at : existing.starts_at;
    const nextEnd = patch.ends_at !== undefined ? patch.ends_at : existing.ends_at;
    if (nextStart && nextEnd && Date.parse(nextEnd) <= Date.parse(nextStart)) return res.status(400).json({ error: 'Activity end time must be after its start time.' });
    if (!Object.keys(patch).length) return res.status(400).json({ error: 'No activity changes provided.' });
    const { data, error } = await db.from('talkzy_room_activities').update(patch)
      .eq('id', existing.id).select('*').single();
    if (error) throw error;
    res.json({ activity: data });
  } catch (error) {
    if (/PUBLISHED_POSTER_LOCKED|ROOM_ACTIVITY_STARTED_LOCKED|ROOM_ACTIVITY_FINAL_LOCKED/.test(error.message || '')) return res.status(409).json({ error: 'This activity is locked and cannot be changed after it starts or finishes.' });
    console.error('Could not update room activity:', error.message);
    res.status(500).json({ error: 'Could not update room activity.' });
  }
});

app.post('/api/rooms/:roomId/activities/:activityId/publish', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can publish activities.' });
    const { data, error } = await db.from('talkzy_room_activities')
      .update({ status: 'published', published_at: new Date().toISOString() })
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'draft')
      .select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'Only a draft activity can be published.' });
    res.json({ activity: data });
  } catch (error) {
    console.error('Could not publish room activity:', error.message);
    res.status(500).json({ error: 'Could not publish room activity.' });
  }
});

app.post('/api/rooms/:roomId/activities/:activityId/complete', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can complete activities.' });
    const { data: current, error: readError } = await db.from('talkzy_room_activities')
      .select('id,ends_at').eq('id',req.params.activityId).eq('room_id',room.id).eq('status','published').maybeSingle();
    if(readError) throw readError;
    if(!current || !current.ends_at || Date.parse(current.ends_at)>Date.now())
      return res.status(409).json({ error: 'An activity can only be marked completed after its scheduled end time. It cannot be ended once it starts.' });
    const { data, error } = await db.from('talkzy_room_activities')
      .update({ status: 'completed' })
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'published')
      .lte('ends_at',new Date().toISOString()).select('*').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'The activity is not yet eligible for completion.' });
    res.json({ activity: data });
  } catch (error) {
    console.error('Could not complete room activity:', error.message);
    res.status(500).json({ error: 'Could not complete room activity.' });
  }
});

app.delete('/api/rooms/:roomId/activities/:activityId', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
        if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the room creator can delete activities.' });
    const { data, error } = await db.from('talkzy_room_activities').delete()
      .eq('id', req.params.activityId).eq('room_id', room.id).eq('status', 'draft')
      .select('id').maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'Only draft activities can be deleted.' });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Could not delete room activity:', error.message);
    res.status(500).json({ error: 'Could not delete room activity.' });
  }
});

// Activity details include only event-specific contributions and owner-managed guests.
app.get('/api/rooms/:roomId/activities/:activityId/details', userAuth, async (req,res) => {
  try {
    const room=await requireRoom(req,res); if(!room) return;
    const owner=room.owner_id===req.talkzyUser.id;
    const member=owner||await isRoomMember(room.id,req.talkzyUser.id);
    const tourist=!member&&await isRoomVisitor(room.id,req.talkzyUser.id);
    if(!member&&!tourist) return res.status(403).json({error:'Enter the room to view this activity.'});
    const {data:activity,error}=await db.from('talkzy_room_activities').select('*')
      .eq('id',req.params.activityId).eq('room_id',room.id).in('status',['published','completed']).maybeSingle();
    if(error) throw error;
    if(!activity) return res.status(404).json({error:'Activity not found.'});
    const [{data:invites,error:inviteError},{data:contributions,error:contributionError}] = await Promise.all([
      db.from('talkzy_room_activity_invites').select('user_id,created_at').eq('activity_id',activity.id).order('created_at'),
      db.from('talkzy_room_activity_contributions').select('sender_id,total_coins').eq('activity_id',activity.id)
    ]);
    if(inviteError) throw inviteError; if(contributionError) throw contributionError;
    const ids=[...new Set([...(invites||[]).map(x=>x.user_id),...(contributions||[]).map(x=>x.sender_id)])];
    const {data:profiles,error:profileError}=ids.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id,display_name,avatar_url').in('id',ids)
      : {data:[],error:null};
    if(profileError) throw profileError;
    const byId=new Map((profiles||[]).map(p=>[p.id,p]));
    const totals=new Map();
    for(const row of contributions||[]) totals.set(row.sender_id,(totals.get(row.sender_id)||0)+Number(row.total_coins||0));
    const ranking=[...totals.entries()].sort((a,b)=>b[1]-a[1]).map(([id,total],i)=>({
      rank:i+1,user_id:id,display_name:byId.get(id)?.display_name||'User',
      talkzy_id:byId.get(id)?.talkzy_id||null,avatar_url:byId.get(id)?.avatar_url||null,total_coins:total
    }));
    res.set('Cache-Control','no-store').json({
      activity,hosting_room:{id:room.id,room_name:room.room_name,room_number:room.room_number,room_type:room.room_type,owner_id:room.owner_id},
      invited_guests:(invites||[]).map(x=>({user_id:x.user_id,...(byId.get(x.user_id)||{})})),
      ranking,can_manage:owner,can_edit:owner&&activity.status==='draft'||owner&&activity.status==='published'&&(!activity.starts_at||Date.parse(activity.starts_at)>Date.now()),
      can_end:owner&&activity.status==='published'&&(!activity.starts_at||Date.parse(activity.starts_at)>Date.now())
    });
  } catch(error){ console.error('Room activity details:',error.message); res.status(500).json({error:'Could not load activity details.'}); }
});

app.put('/api/rooms/:roomId/activities/:activityId/invites', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id)return res.status(403).json({error:'Only the room owner can manage invited guests.'});
    const {data:activity,error:readError}=await db.from('talkzy_room_activities').select('id,status,starts_at')
      .eq('id',req.params.activityId).eq('room_id',room.id).maybeSingle();
    if(readError)throw readError;
    if(!activity)return res.status(404).json({error:'Activity not found.'});
    if(activity.status!=='draft'&&(activity.status!=='published'||(activity.starts_at&&Date.parse(activity.starts_at)<=Date.now())))return res.status(409).json({error:'Invitations can only be changed before the activity starts.'});
    const ids=[...new Set(Array.isArray(req.body?.userIds)?req.body.userIds.map(String):[])];
    if(ids.length>100||ids.some(id=>!/^[0-9a-f-]{36}$/i.test(id)))return res.status(400).json({error:'Choose up to 100 valid guests.'});
    if(ids.length){
      const {data:valid,error:validError}=await db.from('talkzy_profiles').select('id').in('id',ids);
      if(validError)throw validError;
      if((valid||[]).length!==ids.length)return res.status(400).json({error:'One or more selected guests were not found.'});
    }
    const {error:deleteError}=await db.from('talkzy_room_activity_invites').delete().eq('activity_id',activity.id);
    if(deleteError)throw deleteError;
    if(ids.length){
      const {error:insertError}=await db.from('talkzy_room_activity_invites').insert(ids.map(user_id=>({
        activity_id:activity.id,room_id:room.id,user_id,invited_by:req.talkzyUser.id
      })));
      if(insertError)throw insertError;
    }
    res.json({saved:true,invited_count:ids.length});
  }catch(error){console.error('Save activity invites:',error.message);res.status(500).json({error:'Could not save invited guests.'});}
});

app.post('/api/rooms/:roomId/activities/:activityId/contribute', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    const allowed=await canEnterRoom(room,req.talkzyUser.id);
    if(!allowed)return res.status(403).json({error:'Enter the hosting room before contributing.'});
    const giftName=String(req.body?.giftName||''); const quantity=Number(req.body?.quantity);
    const {data,error}=await db.rpc('talkzy_room_activity_gift_send',{
      p_activity_id:req.params.activityId,p_room_id:room.id,p_user_id:req.talkzyUser.id,
      p_gift_name:giftName,p_quantity:quantity
    });
    if(error){
      if(/INSUFFICIENT_COINS/.test(error.message||''))return res.status(409).json({error:'Not enough coins.'});
      if(/ACTIVITY_STARTED|ACTIVITY_UNAVAILABLE/.test(error.message||''))return res.status(409).json({error:'This activity is no longer accepting contributions.'});
      if(/INVALID_GIFT/.test(error.message||''))return res.status(400).json({error:'Choose a valid gift and quantity.'});
      throw error;
    }
    res.json(data||{});
  }catch(error){console.error('Activity contribution:',error.message);res.status(503).json({error:'Could not send activity contribution.'});}
});

app.post('/api/rooms/:roomId/activities/:activityId/end', userAuth, async(req,res)=>{
  try{
    const room=await requireRoom(req,res); if(!room)return;
    if(room.owner_id!==req.talkzyUser.id)return res.status(403).json({error:'Only the room owner can end an activity before it starts.'});
    const {data,error}=await db.from('talkzy_room_activities').update({status:'cancelled'})
      .eq('id',req.params.activityId).eq('room_id',room.id).eq('status','published')
      .or('starts_at.is.null,starts_at.gt.'+new Date().toISOString()).select('id').maybeSingle();
    if(error)throw error;
    if(!data)return res.status(409).json({error:'An activity cannot be ended after it has started.'});
    res.json({ended:true});
  }catch(error){console.error('End room activity:',error.message);res.status(500).json({error:'Could not end this activity.'});}
});


/* COMMUNITY ACTIVITIES HUB */
app.get('/api/community-activities', userAuth, async (req, res) => {
  try {
    const userId = req.talkzyUser.id;
    const tab = ['posts', 'discover', 'live'].includes(req.query.tab) ? req.query.tab : 'subscriptions';
    let activities = [];
    const now = new Date().toISOString();
    let subscribedIds = [];
    const { data: subscriptions, error: subError } = await db
      .from('talkzy_community_activity_subscriptions')
      .select('activity_id').eq('user_id', userId);
    if (subError) throw subError;
    subscribedIds = (subscriptions || []).map(row => row.activity_id);
    if (tab === 'posts') {
      const { data, error } = await db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .eq('created_by', userId).eq('status', 'published')
        .order('starts_at', { ascending: true });
      if (error) throw error;
      activities = data || [];
    } else if (tab === 'discover' || tab === 'live') {
      let query = db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .eq('status', 'published')
        .lte('starts_at', now).gt('ends_at', now);
      if (tab === 'discover') query = query.neq('created_by', userId);
      const { data, error } = await query.order('starts_at', { ascending: true });
      if (error) throw error;
      activities = (data || []).map(row => ({ ...row, is_subscribed: subscribedIds.includes(row.id) }));
    } else if (subscribedIds.length) {
      const { data, error } = await db.from('talkzy_room_activities')
        .select('id,room_id,created_by,title,welcome_message,description,poster_url,starts_at,ends_at,status,published_at,created_at')
        .in('id', subscribedIds).eq('status', 'published')
        .lte('starts_at', now).gt('ends_at', now)
        .order('starts_at', { ascending: true });
      if (error) throw error;
      activities = data || [];
    }
    const roomIds = [...new Set(activities.map(row => row.room_id))];
    const { data: rooms, error: roomError } = roomIds.length
      ? await db.from('talkzy_rooms').select('id,room_name,room_talkzy_id,room_dp_url,owner_id').in('id', roomIds)
      : { data: [], error: null };
    if (roomError) throw roomError;
    const roomMap = new Map((rooms || []).map(room => [room.id, room]));
    res.set('Cache-Control', 'no-store').json({
      activities: activities.map(activity => ({ ...activity, hosting_room: roomMap.get(activity.room_id) || null }))
    });
  } catch (error) {
    console.error('Community activities list:', error.message);
    res.status(500).json({ error: 'Could not load community activities.' });
  }
});

app.post('/api/community-activities', userAuth, async (req, res) => {
  try {
    const title = String(req.body?.title || '').trim();
    const welcomeMessage = String(req.body?.welcomeMessage || '').trim();
    const description = String(req.body?.description || '').trim();
    const posterUrl = req.body?.posterUrl ? String(req.body.posterUrl).trim() : null;
    const startsAt = req.body?.startsAt ? new Date(req.body.startsAt) : null;
    const endsAt = req.body?.endsAt ? new Date(req.body.endsAt) : null;
    const roomId = String(req.body?.roomId || '');
    if (!/^[0-9a-f-]{36}$/i.test(roomId)) return res.status(400).json({ error: 'Choose your hosting room.' });
    if (!title || title.length > 100) return res.status(400).json({ error: 'Activity name must be 1–100 characters.' });
    if (welcomeMessage.length > 500 || description.length > 2000) return res.status(400).json({ error: 'Welcome message or description is too long.' });
    if (!startsAt || !endsAt || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt || startsAt <= new Date()) {
      return res.status(400).json({ error: 'Choose a future start time and an end time after it.' });
    }
    if (posterUrl && (posterUrl.length > 2048 || !/^https:\/\/\S+$/i.test(posterUrl))) return res.status(400).json({ error: 'Poster URL is invalid.' });
    const { data, error } = await db.rpc('create_community_activity', {
      p_user_id: req.talkzyUser.id, p_room_id: roomId, p_title: title,
      p_welcome_message: welcomeMessage, p_description: description,
      p_poster_url: posterUrl, p_starts_at: startsAt.toISOString(), p_ends_at: endsAt.toISOString()
    });
    if (error) {
      if (/INSUFFICIENT_COINS/.test(error.message || '')) return res.status(409).json({ error: 'You need at least 200 Gold Coins to create an activity.' });
      if (/ROOM_OWNER_REQUIRED/.test(error.message || '')) return res.status(403).json({ error: 'Only your own active room can host this activity.' });
      if (/INVALID_/.test(error.message || '')) return res.status(400).json({ error: 'Please check the activity details and schedule.' });
      throw error;
    }
    res.status(201).json(data || {});
  } catch (error) {
    console.error('Community activity create:', error.message);
    res.status(500).json({ error: 'Could not publish the activity.' });
  }
});


app.put('/api/community-activities/:activityId/invites', userAuth, async (req, res) => {
  try {
    const { data: activity, error: readError } = await db.from('talkzy_room_activities')
      .select('id,room_id,created_by,status,starts_at').eq('id', req.params.activityId).maybeSingle();
    if (readError) throw readError;
    if (!activity) return res.status(404).json({ error: 'Activity not found.' });
    if (activity.created_by !== req.talkzyUser.id) return res.status(403).json({ error: 'Only the activity owner can invite guests.' });
    if (activity.status !== 'published' || (activity.starts_at && Date.parse(activity.starts_at) <= Date.now())) {
      return res.status(409).json({ error: 'Invitations are locked after the activity starts.' });
    }
    const talkzyIds = [...new Set((Array.isArray(req.body?.talkzyIds) ? req.body.talkzyIds : [])
      .map(value => String(value).trim()).filter(Boolean))];
    if (talkzyIds.length > 100 || talkzyIds.some(value => value.length > 32)) {
      return res.status(400).json({ error: 'Enter up to 100 valid TALKZY IDs.' });
    }
    const { data: profiles, error: profileError } = talkzyIds.length
      ? await db.from('talkzy_profiles').select('id,talkzy_id').in('talkzy_id', talkzyIds)
      : { data: [], error: null };
    if (profileError) throw profileError;
    if ((profiles || []).length !== talkzyIds.length) return res.status(400).json({ error: 'One or more TALKZY IDs were not found.' });
    const { error: deleteError } = await db.from('talkzy_room_activity_invites').delete().eq('activity_id', activity.id);
    if (deleteError) throw deleteError;
    if (profiles?.length) {
      const { error } = await db.from('talkzy_room_activity_invites').insert(profiles.map(profile => ({
        activity_id: activity.id, room_id: activity.room_id, user_id: profile.id, invited_by: req.talkzyUser.id
      })));
      if (error) throw error;
    }
    res.json({ saved: true, invited_count: profiles?.length || 0 });
  } catch (error) {
    console.error('Community activity invites:', error.message);
    res.status(500).json({ error: 'Could not save invited guests.' });
  }
});

app.post('/api/community-activities/:activityId/subscribe', userAuth, async (req, res) => {
  try {
    const { data: activity, error: activityError } = await db.from('talkzy_room_activities')
      .select('id,room_id,created_by,status,starts_at,ends_at').eq('id', req.params.activityId).maybeSingle();
    if (activityError) throw activityError;
    const now = Date.now();
    if (!activity || activity.status !== 'published' || !activity.starts_at || !activity.ends_at ||
        Date.parse(activity.starts_at) > now || Date.parse(activity.ends_at) <= now) {
      return res.status(409).json({ error: 'This activity is not currently live.' });
    }
    if (activity.created_by === req.talkzyUser.id) return res.status(400).json({ error: 'You cannot subscribe to your own activity.' });
    const { error } = await db.from('talkzy_community_activity_subscriptions')
      .upsert({ activity_id: activity.id, user_id: req.talkzyUser.id }, { onConflict: 'activity_id,user_id', ignoreDuplicates: true });
    if (error) throw error;
    res.json({ subscribed: true });
  } catch (error) {
    console.error('Community activity subscribe:', error.message);
    res.status(500).json({ error: 'Could not subscribe to this activity.' });
  }
});

app.delete('/api/community-activities/:activityId/subscribe', userAuth, async (req, res) => {
  try {
    const { error } = await db.from('talkzy_community_activity_subscriptions')
      .delete().eq('activity_id', req.params.activityId).eq('user_id', req.talkzyUser.id);
    if (error) throw error;
    res.json({ subscribed: false });
  } catch (error) {
    console.error('Community activity unsubscribe:', error.message);
    res.status(500).json({ error: 'Could not unsubscribe from this activity.' });
  }
});

// =========================================
// TALKZY MICROPHONE SEAT API
// =========================================

// GET ROOM MICROPHONE SEATS
app.get('/api/rooms/:roomId/mic-seats', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const userId = req.talkzyUser.id;
    const allowed = await canEnterRoom(room, userId);
    if (!allowed) return res.status(403).json({ error: 'Enter the room first.' });

    const { data: roomSettings, error: settingsError } = await db
  .from('talkzy_rooms')
  .select('mic_count, mic_layout')
  .eq('id', room.id)
  .single();

if (settingsError) throw settingsError;

const { data, error } = await db
  .from('talkzy_room_mic_seats')
  .select('room_id, seat_number, user_id, is_muted, updated_at')
  .eq('room_id', room.id)
  .order('seat_number');


if (error) throw error;

// LOAD PROFILES OF MICROPHONE SEAT OCCUPANTS
const userIds = (data || []).map(seat => seat.user_id);

let profiles = [];

if (userIds.length > 0) {
  const { data: profileData, error: profileError } = await db
    .from('talkzy_profiles')
    .select('id, display_name, avatar_url')
    .in('id', userIds);

  if (profileError) throw profileError;

  profiles = profileData || [];
}

// ATTACH PROFILE DETAILS TO EACH SEAT
const { data: micControls, error: controlsError } = await db
  .from('talkzy_room_mic_controls')
  .select('seat_number, seat_closed, mic_closed, updated_by, updated_at')
  .eq('room_id', room.id);
if (controlsError) throw controlsError;

const seatsWithProfiles = (data || []).map(seat => {
  const profile = profiles.find(
    item => item.id === seat.user_id
  );

  return {
    ...seat,
    display_name: profile?.display_name || 'User',
    avatar_url: profile?.avatar_url || null
  };
});

res.set('Cache-Control', 'no-store').json({
  micCount: roomSettings.mic_count,
  micLayout: roomSettings.mic_layout || 'eight',
  seats: seatsWithProfiles,
  micControls: micControls || []
});
    
  } catch (error) {
    console.error('Could not load microphone seats:', error.message);
    res.status(500).json({ error: 'Could not load microphone seats.' });
  }
});


// CHANGE ROOM MICROPHONE COUNT AND LAYOUT (OWNER ONLY)
app.patch('/api/rooms/:roomId/mic-count', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    if (room.owner_id !== req.talkzyUser.id) {
      return res.status(403).json({ error: 'Only the room owner can change microphone layout.' });
    }

    const micCount = req.body?.micCount;
    const micLayout = req.body?.micLayout;
    const layouts = {
      seven: 7, eight: 8, ten_couple: 10, ten_standard: 10,
      eleven: 11, twelve: 12, fourteen: 14, seventeen: 17
    };
    if (!Object.prototype.hasOwnProperty.call(layouts, micLayout) || layouts[micLayout] !== micCount) {
      return res.status(400).json({ error: 'Choose a valid microphone layout and matching seat count.' });
    }

    // The RPC changes room settings and removes excess seats atomically.
    const { data, error } = await db.rpc('talkzy_set_room_mic_count', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_mic_count: micCount,
      p_mic_layout: micLayout
    });

    if (error) {
      if (/OWNER_ONLY/.test(error.message || '')) {
        return res.status(403).json({ error: 'Only the room owner can change microphone layout.' });
      }
      if (/ROOM_NOT_FOUND/.test(error.message || '')) {
        return res.status(409).json({ error: 'This room is no longer active.' });
      }
      if (error.code === '42883' || /talkzy_set_room_mic_count|mic_layout/i.test(error.message || '')) {
        return res.status(503).json({ error: 'Room layout database migration is required before this setting can be used.' });
      }
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({
      success: true,
      micCount: data.micCount,
      micLayout: data.micLayout
    });
  } catch (error) {
    console.error('Could not change microphone layout:', error.message);
    res.status(500).json({ error: 'Could not change microphone layout.' });
  }
});

// TAKE OR SWITCH MICROPHONE SEAT
app.post('/api/rooms/:roomId/mic-seats/:seatNumber', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;

    if (room.status !== 'active') {
      return res.status(409).json({ error: 'This room is closed.' });
    }

    const userId = req.talkzyUser.id;
    const member = await canManageRoom(room, userId) || await isRoomMember(room.id, userId);
    const tourist = !member && await isRoomVisitor(room.id, userId);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room first.' });
    if (tourist) {
      const permissions = await getRoomTouristPermissions(room.id);
      if (!permissions.tourists_on_mic) return res.status(403).json({ error: 'The room owner has disabled microphone access for tourists.' });
    }

    const seatNumber = Number(req.params.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 17) {
      return res.status(400).json({ error: 'Invalid microphone seat.' });
    }

    const { data: roomSettings, error: settingsError } = await db
  .from('talkzy_rooms')
  .select('mic_count')
  .eq('id', room.id)
  .single();

if (settingsError) throw settingsError;

const { data: seatControl } = await db
  .from('talkzy_room_mic_controls')
  .select('seat_closed')
  .eq('room_id', room.id)
  .eq('seat_number', seatNumber)
  .maybeSingle();
if (seatControl?.seat_closed) {
  return res.status(403).json({ error: 'This microphone seat is closed by the room owner or admin.' });
}

if (
  !Number.isInteger(seatNumber) ||
  seatNumber < 1 ||
  seatNumber > roomSettings.mic_count
) {
  return res.status(400).json({
    error: `Choose a seat from 1 to ${roomSettings.mic_count}.`
  });
}

    // The RPC atomically checks the seat, moves the user, and preserves mute state.
    const { data, error } = await db.rpc('talkzy_take_mic_seat', {
      p_room_id: room.id,
      p_seat_number: seatNumber,
      p_user_id: userId
    });

    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Your live room connection has expired. Please re-enter the room and try again.' });
      }
      if (error.message.includes('TOURIST_MIC_DISABLED')) {
        return res.status(403).json({ error: 'The room owner has disabled tourist microphone access.' });
      }
      if (error.message.includes('SEAT_TAKEN')) {
        return res.status(409).json({ error: 'This microphone is already occupied.' });
      }
      if (error.message.includes('SEAT_CLOSED')) {
        return res.status(403).json({ error: 'This microphone seat is closed by the room owner or admin.' });
      }
      if (error.message.includes('INVALID_SEAT')) {
        return res.status(400).json({ error: 'Invalid microphone seat.' });
      }
      if (error.message.includes('ROOM_NOT_FOUND')) {
        return res.status(409).json({ error: 'This room is no longer active.' });
      }
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({ success: true, seat: data });
  } catch (error) {
    console.error('Could not take microphone seat:', error.message);
    res.status(500).json({ error: 'Could not take microphone seat.' });
  }
});


// LEAVE MICROPHONE SEAT
app.delete('/api/rooms/:roomId/mic-seats', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    const { data, error } = await db.rpc('talkzy_leave_mic_seat_atomic', {
      p_room_id: room.id,
      p_user_id: req.talkzyUser.id,
      p_expected_seat_number: null
    });
    if (error) {
      if (/ROOM_CLOSED/i.test(error.message || '')) return res.status(409).json({ error: 'This room is closed.' });
      if (/ROOM_NOT_FOUND/i.test(error.message || '')) return res.status(404).json({ error: 'Room not found.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || { success: true });
  } catch (error) {
    console.error('Could not leave microphone seat:', error.message);
    res.status(500).json({ error: 'Could not leave microphone seat.' });
  }
});

// ROOM OWNER / ADMIN MIC CONTROL: lock seat or force-close mic.
app.patch('/api/rooms/:roomId/mic-seats/:seatNumber/control', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    if (!(await canManageRoom(room, userId))) {
      return res.status(403).json({ error: 'Only the room owner or room admin can control microphone seats.' });
    }
    const seatNumber = Number(req.params.seatNumber);
    if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 17) {
      return res.status(400).json({ error: 'Invalid microphone seat.' });
    }
    const action = req.body?.action;
    if (!['close_seat', 'open_seat', 'close_mic', 'open_mic', 'remove_occupant'].includes(action)) {
      return res.status(400).json({ error: 'Invalid microphone control action.' });
    }
    const { data, error } = await db.rpc('talkzy_control_mic_seat_atomic', {
      p_room_id: room.id,
      p_actor_id: userId,
      p_seat_number: seatNumber,
      p_action: action
    });
    if (error) {
      if (error.message.includes('FORBIDDEN')) return res.status(403).json({ error: 'Only the room owner or room admin can control microphone seats.' });
      if (error.message.includes('INVALID_SEAT')) return res.status(400).json({ error: 'Invalid microphone seat.' });
      if (error.message.includes('ROOM_CLOSED') || error.message.includes('ROOM_NOT_FOUND')) return res.status(409).json({ error: 'This room is closed.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json({ success: true, control: data });
  } catch (error) {
    console.error('Could not update mic seat control:', error.message);
    res.status(500).json({ error: 'Could not update microphone seat control.' });
  }
});

// MUTE OR UNMUTE MICROPHONE
app.patch('/api/rooms/:roomId/mic-seats/mute', userAuth, async (req, res) => {
  try {
    const room = await requireRoom(req, res);
    if (!room) return;
    if (room.status !== 'active') return res.status(409).json({ error: 'This room is closed.' });
    const userId = req.talkzyUser.id;
    const member = await canManageRoom(room, userId) || await isRoomMember(room.id, userId);
    const tourist = !member && await isRoomVisitor(room.id, userId);
    if (!member && !tourist) return res.status(403).json({ error: 'Enter the room first.' });
    if (tourist) {
      const permissions = await getRoomTouristPermissions(room.id);
      if (!permissions.tourists_on_mic) return res.status(403).json({ error: 'The room owner has disabled microphone access for tourists.' });
    }

    const isMuted = req.body?.isMuted;

    if (typeof isMuted !== 'boolean') {
      return res.status(400).json({ error: 'Mute status must be true or false.' });
    }

    const { data, error } = await db.rpc('talkzy_set_mic_mute_atomic', {
      p_room_id: room.id,
      p_user_id: userId,
      p_is_muted: isMuted
    });
    if (error) {
      if (/NOT_IN_ROOM|USER_KICKED/i.test(error.message || '')) {
        return res.status(403).json({ error: 'Your live room connection has expired. Please re-enter the room and try again.' });
      }
      if (error.message.includes('NOT_ON_MIC')) return res.status(404).json({ error: 'You are not occupying a microphone seat.' });
      if (error.message.includes('MIC_CLOSED')) return res.status(403).json({ error: 'This microphone is closed by the room owner or admin.' });
      if (error.message.includes('ROOM_CLOSED')) return res.status(409).json({ error: 'This room is closed.' });
      if (error.message.includes('INVALID_MUTE_STATE')) return res.status(400).json({ error: 'Mute status must be true or false.' });
      throw error;
    }

    res.set('Cache-Control', 'no-store').json({ success: true, seat: data });
  } catch (error) {
    console.error('Could not update microphone mute status:', error.message);
    res.status(500).json({ error: 'Could not update microphone mute status.' });
  }
});
      




/* 3 Patti: server-authoritative automatic rounds, bets, live presence and streak leaders. */
app.get('/api/games/three-patti/state', userAuth, async (req, res) => {
  try {
    const { data: clock, error: clockError } = await db.rpc('talkzy_three_patti_advance', { p_user_id: req.talkzyUser.id });
    if (clockError) throw clockError;
    const [{ data: round, error: roundError }, { data: wallet, error: walletError }] = await Promise.all([
      db.from('talkzy_three_patti_rounds').select('*').eq('id', clock.round_id).single(),
      db.from('talkzy_wallets').select('balance').eq('user_id', req.talkzyUser.id).maybeSingle()
    ]);
    if (roundError) throw roundError;
    if (walletError) throw walletError;
    const istDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const istMidnight = new Date(istDay + 'T00:00:00+05:30').toISOString();
    const { data: todayWinRows, error: todayWinError } = await db.from('talkzy_coin_ledger')
      .select('amount').eq('user_id', req.talkzyUser.id).eq('event_type', 'three_patti_win')
      .gte('created_at', istMidnight);
    if (todayWinError) throw todayWinError;
    const todayWinning = (todayWinRows || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const [{ data: myBets, error: betsError }, { data: roundBets, error: roundBetsError }] = await Promise.all([
      db.from('talkzy_three_patti_bets').select('seat,amount').eq('round_id', round.id).eq('user_id', req.talkzyUser.id),
      db.from('talkzy_three_patti_bets').select('seat,amount').eq('round_id', round.id)
    ]);
    if (betsError) throw betsError;
    if (roundBetsError) throw roundBetsError;
    const { data: onlineRows, error: onlineError } = await db.from('talkzy_three_patti_presence')
      .select('user_id').gte('last_seen_at', new Date(Date.now() - 60000).toISOString());
    if (onlineError) throw onlineError;

    // Hourly leaderboard: total winning credits in the current India Standard Time clock-hour.
    const istParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const istPart = type => istParts.find(part => part.type === type)?.value;
    const istHourStart = new Date(`${istPart('year')}-${istPart('month')}-${istPart('day')}T${istPart('hour')}:00:00+05:30`).toISOString();
    const { data: hourlyWinRows, error: hourlyWinError } = await db.from('talkzy_coin_ledger')
      .select('user_id,amount').eq('event_type', 'three_patti_win').gte('created_at', istHourStart);
    if (hourlyWinError) throw hourlyWinError;
    const hourlyTotals = new Map();
    for (const row of hourlyWinRows || []) {
      hourlyTotals.set(row.user_id, (hourlyTotals.get(row.user_id) || 0) + Number(row.amount || 0));
    }
    const hourlyTop = [...hourlyTotals.entries()]
      .filter(([, total]) => total > 0)
      .sort((a, b) => b[1] - a[1]).slice(0, 3);
    const hourlyIds = hourlyTop.map(([id]) => id);
    const { data: hourlyProfiles, error: hourlyProfilesError } = hourlyIds.length
      ? await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id', hourlyIds)
      : { data: [], error: null };
    if (hourlyProfilesError) throw hourlyProfilesError;
    const hourlyProfileMap = new Map((hourlyProfiles || []).map(item => [item.id, item]));
    const hourlyWinnersPayload = hourlyTop.map(([userId, total]) => ({
      user_id: userId,
      display_name: hourlyProfileMap.get(userId)?.display_name || 'Player',
      avatar_url: hourlyProfileMap.get(userId)?.avatar_url || null,
      total_won: Math.round(total)
    }));
    const betsBySeat = { A: 0, B: 0, C: 0 };
    const potBySeat = { A: 0, B: 0, C: 0 };
    for (const bet of myBets || []) betsBySeat[bet.seat] += Number(bet.amount || 0);
    for (const bet of roundBets || []) potBySeat[bet.seat] += Number(bet.amount || 0);
    res.set('Cache-Control','no-store').json({
      round: clock, hands: ['highlight','result','completed'].includes(round.phase) ? round.hands : null, winning_seat: ['highlight','result','completed'].includes(round.phase) ? round.winning_seat : null,
      balance: Number(wallet?.balance || 0), today_winning: todayWinning, my_bets: betsBySeat, pot_by_seat: potBySeat,
      total_online: (onlineRows || []).length, hourly_winners: hourlyWinnersPayload
    });
  } catch (error) {
    console.error('3 Patti state error:', error.message);
    res.status(503).json({ error: '3 Patti is temporarily unavailable.' });
  }
});

app.post('/api/games/three-patti/bet', userAuth, async (req, res) => {
  const seat = String(req.body?.seat || '');
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (!['A','B','C'].includes(seat) || ![100,1000,10000,50000,100000].includes(amount)
    || requestKey.length < 12 || requestKey.length > 120) {
    return res.status(400).json({ error: 'Choose a valid seat and chip amount.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_three_patti_place_bet', {
      p_user_id: req.talkzyUser.id, p_seat: seat, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting is closed. Wait for the next round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid 3 Patti bet.' });
      throw error;
    }
    res.set('Cache-Control','no-store').json(data || {});
  } catch (error) {
    console.error('3 Patti bet error:', error.message);
    res.status(503).json({ error: 'Your 3 Patti bet could not be processed. Please retry.' });
  }
});

app.get('/api/games/three-patti/history', userAuth, async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit,10) || 30,100));
    const offset = Math.max(0, Number.parseInt(req.query.offset,10) || 0);
    const { data, error } = await db.from('talkzy_greedy_history')
      .select('payload,source_created_at,id')
      .eq('game_key','three_patti').eq('user_id',req.talkzyUser.id)
      .order('source_created_at',{ascending:false}).order('id',{ascending:false})
      .range(offset,offset+limit);
    if (error) throw error;
    const rows=data || [];
    res.set('Cache-Control','no-store').json({history:rows.slice(0,limit).map(row=>row.payload),hasMore:rows.length>limit});
  } catch (error) {
    console.error('3 Patti history error:', error.message);
    res.status(503).json({ error: 'Could not load 3 Patti history.' });
  }
});

/* 3 Patti autonomous round driver. The DB function safely catches up missed phases. */
let greedyClockDriverBusy = false;
async function advanceGreedyGameClocks() {
  if (greedyClockDriverBusy) return;
  greedyClockDriverBusy = true;
  try {
    const result = await pool.query('select public.talkzy_game_clock_dispatcher() as result');
    const games = result.rows?.[0]?.result?.games || {};
    const failed = Object.entries(games).filter(([, status]) => status !== 'ok');
    if (failed.length) console.error('TALKZY Greedy clock failures:', failed.map(([game]) => game).join(', '));
  } catch (error) {
    console.error('TALKZY Greedy clock dispatcher error:', error.message);
  } finally {
    greedyClockDriverBusy = false;
  }
}
function startGreedyGameClockDriver() {
  if (globalThis.__talkzyGreedyClockDriverStarted) return;
  globalThis.__talkzyGreedyClockDriverStarted = true;
  advanceGreedyGameClocks();
  setInterval(advanceGreedyGameClocks, 1000);
}

let threePattiDriverBusy = false;
async function advanceThreePattiClock() {
  if (threePattiDriverBusy) return;
  threePattiDriverBusy = true;
  try {
    await pool.query('select public.talkzy_three_patti_cron_tick()');
  } catch (error) {
    console.error('3 Patti clock driver error:', error.message);
  } finally {
    threePattiDriverBusy = false;
  }
}
function startThreePattiClockDriver() {
  if (globalThis.__talkzyThreePattiDriverStarted) return;
  globalThis.__talkzyThreePattiDriverStarted = true;
  advanceThreePattiClock();
  setInterval(advanceThreePattiClock, 5000);
}

/* Crash Rocket background clock. Keep rounds moving even when no player is polling the API.
   The database tick owns phase transitions and settlement timing; this process only invokes it. */
let crashRocketClockBusy = false;
async function advanceCrashRocketClock() {
  if (crashRocketClockBusy) return;
  crashRocketClockBusy = true;
  try {
    // Refresh the provisional result during the 20-second betting window before
    // the autonomous tick closes betting and locks the last available result.
    await pool.query('select public.talkzy_crash_rocket_provisional_tick()');
    await pool.query('select public.talkzy_crash_rocket_autonomous_tick()');
  } catch (error) {
    console.error('Crash Rocket clock driver error:', error.message);
  } finally {
    crashRocketClockBusy = false;
  }
}
function startCrashRocketClockDriver() {
  if (globalThis.__talkzyCrashRocketClockStarted) return;
  globalThis.__talkzyCrashRocketClockStarted = true;
  advanceCrashRocketClock();
  setInterval(advanceCrashRocketClock, 1000);
}

/* Crash Rocket autonomous round driver. All crash points are generated server-side with crypto RNG. */
const CRASH_ROCKET_GROWTH_PER_SECOND = 1.06;
async function advanceCrashRocketRound() {
  const { data: active, error: activeError } = await db.from('talkzy_crash_rocket_rounds')
    .select('id,phase,flight_started_at,crashed_at,result_ends_at,crash_multiplier')
    .not('phase', 'in', '(completed,blocked)')
    .order('round_number', { ascending: false }).limit(1).maybeSingle();
  if (activeError) throw activeError;

  if (active) {
    const now = Date.now();
    const flightStart = Date.parse(active.flight_started_at);
    const elapsed = Math.max(0, (now - flightStart) / 1000);
    const currentMultiplier = active.phase === 'betting' || elapsed < 1
      ? 0
      : Math.min(Number(active.crash_multiplier), Math.round(Math.pow(CRASH_ROCKET_GROWTH_PER_SECOND, elapsed) * 100) / 100);
    const { data: advanced, error: advanceError } = await db.rpc('talkzy_crash_rocket_record_second', {
      p_round_id: active.id, p_multiplier: currentMultiplier
    });
    if (advanceError) throw advanceError;
    if (advanced?.phase !== 'completed') return advanced;
  }

  // The database refreshes a provisional crash point every second during betting.
  // A safe 30x placeholder keeps the round in flight until the DB trigger locks
  // the latest provisional value exactly when betting closes.
  const crashMultiplier = 30;
  const flightSeconds = Math.max(0.1, Math.log(crashMultiplier) / Math.log(CRASH_ROCKET_GROWTH_PER_SECOND));
  const { data: started, error: startError } = await db.rpc('talkzy_crash_rocket_start_round', {
    p_crash_multiplier: crashMultiplier, p_flight_seconds: flightSeconds
  });
  if (startError) throw startError;

  const roundId = started?.round_id;
  if (roundId) {
    const { data: advanced, error: advanceError } = await db.rpc('talkzy_crash_rocket_record_second', {
      p_round_id: roundId, p_multiplier: 0
    });
    if (advanceError) throw advanceError;
    return advanced;
  }
  return started;
}

/* Crash Rocket: universal shared game API. All identity comes from verified Appwrite authentication. */
app.get('/api/games/crash-rocket/state', userAuth, async (req, res) => {
  try {
    await advanceCrashRocketRound();
    const { data, error } = await db.rpc('talkzy_crash_rocket_get_state', { p_user_id: req.talkzyUser.id });
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json(data || { enabled: true, round: null, balance: 0 });
  } catch (error) {
    console.error('Crash Rocket state error:', error.message);
    res.status(503).json({ error: 'Crash Rocket is temporarily unavailable.' });
  }
});

app.post('/api/games/crash-rocket/bet', userAuth, fruitBetLimiter, async (req, res) => {
  const amount = Number(req.body?.amount);
  const requestKey = String(req.body?.requestKey || '');
  if (![1000,10000,100000,500000,1000000].includes(amount)) return res.status(400).json({ error: 'Choose one of the available Crash Rocket bet amounts.' });
  if (requestKey.length < 12 || requestKey.length > 120) return res.status(400).json({ error: 'A valid unique bet request is required.' });
  try {
    await advanceCrashRocketRound();
    const { data, error } = await db.rpc('talkzy_crash_rocket_place_bet', {
      p_user_id: req.talkzyUser.id, p_amount: amount, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/INSUFFICIENT_COINS/i.test(message)) return res.status(409).json({ error: 'Not enough coins in your main balance.' });
      if (/FOUNDER_INSUFFICIENT_FUNDS|FOUNDER_RESERVE_REQUIRED/i.test(message)) return res.status(409).json({ error: 'Crash Rocket betting is paused until the Founder Account has enough reserve to cover the maximum 30.00x cashout.' });
      if (/BETTING_CLOSED/i.test(message)) return res.status(409).json({ error: 'Betting is closed. Wait for the next global round.' });
      if (/INVALID_BET/i.test(message)) return res.status(400).json({ error: 'Invalid Crash Rocket bet.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Crash Rocket bet error:', error.message);
    res.status(503).json({ error: 'Your Crash Rocket bet could not be processed. Please retry.' });
  }
});

app.post('/api/games/crash-rocket/cashout', userAuth, fruitBetLimiter, async (req, res) => {
  const roundId = String(req.body?.roundId || '');
  const requestKey = String(req.body?.requestKey || '');
  if (!/^[0-9a-f-]{36}$/i.test(roundId) || requestKey.length < 12 || requestKey.length > 120) {
    return res.status(400).json({ error: 'A valid round and cashout request are required.' });
  }
  try {
    const { data, error } = await db.rpc('talkzy_crash_rocket_cashout', {
      p_user_id: req.talkzyUser.id, p_round_id: roundId, p_request_key: requestKey
    });
    if (error) {
      const message = String(error.message || '');
      if (/CRASH_ALREADY_OCCURRED/i.test(message)) return res.status(409).json({ error: 'The rocket has already crashed.' });
      if (/NO_ACTIVE_BET/i.test(message)) return res.status(409).json({ error: 'You have no active bet in this round.' });
      if (/ALREADY_CASHED_OUT/i.test(message)) return res.status(409).json({ error: 'You already collected this round.' });
      if (/FOUNDER_INSUFFICIENT_FUNDS/i.test(message)) return res.status(409).json({ error: 'The Founder Account does not have enough coins to complete this cashout. Contact TALKZY support.' });
      throw error;
    }
    res.set('Cache-Control', 'no-store').json(data || {});
  } catch (error) {
    console.error('Crash Rocket cashout error:', error.message);
    res.status(503).json({ error: 'Cashout could not be completed. Please retry.' });
  }
});

app.get('/api/games/crash-rocket/history', userAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 30, 100));
  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  try {
    const { data, error } = await db.from('talkzy_greedy_history')
      .select('payload,source_created_at,id')
      .eq('game_key', 'crash_rocket').eq('user_id', req.talkzyUser.id)
      .order('source_created_at', { ascending: false }).order('id', { ascending: false })
      .range(offset, offset + limit);
    if (error) throw error;
    const rows = data || [];
    res.set('Cache-Control', 'no-store').json({
      history: rows.slice(0, limit).map(row => row.payload),
      hasMore: rows.length > limit
    });
  } catch (error) {
    console.error('Crash Rocket history error:', error.message);
    res.status(503).json({ error: 'Could not load Crash Rocket history.' });
  }
});

app.get('/api/games/crash-rocket/top-winners', userAuth, async (req, res) => {
  try {
    const indiaNow = new Date(Date.now() + 330 * 60 * 1000);
    const dayStart = new Date(Date.UTC(indiaNow.getUTCFullYear(), indiaNow.getUTCMonth(), indiaNow.getUTCDate()) - 330 * 60 * 1000).toISOString();
    const { data, error } = await db.from('talkzy_crash_rocket_cashouts')
      .select('user_id,payout_amount,invested_amount,cashout_multiplier,collected_at')
      .gte('collected_at', dayStart).order('payout_amount', { ascending: false }).limit(30);
    if (error) throw error;
    const ids = [...new Set((data || []).map(row => row.user_id))];
    const { data: profiles, error: profileError } = ids.length
      ? await db.from('talkzy_profiles').select('id,display_name,avatar_url').in('id', ids)
      : { data: [], error: null };
    if (profileError) throw profileError;
    const byId = new Map((profiles || []).map(profile => [profile.id, profile]));
    res.set('Cache-Control', 'no-store').json({ winners: (data || []).map(row => ({ ...row, profile: byId.get(row.user_id) || null })) });
  } catch (error) {
    console.error('Crash Rocket leaderboard error:', error.message);
    res.status(503).json({ error: 'Could not load today’s Crash Rocket winners.' });
  }
});

// Founder-only configuration is persisted but deliberately cannot activate live rounds yet.
app.get('/api/owner/crash-rocket/settings', ownerAuth, async (req, res) => {
  try {
    const [{ data, error }, { data: wallet, error: walletError }] = await Promise.all([
      db.from('talkzy_crash_rocket_settings').select('*').eq('singleton', true).single(),
      db.from('talkzy_founder_wallet').select('balance,updated_at').eq('account_key', 'founder').single()
    ]);
    if (error) throw error;
    if (walletError) throw walletError;
    res.set('Cache-Control', 'no-store').json({ settings: data, founder_account: wallet });
  } catch (error) {
    console.error('Crash Rocket Founder settings read error:', error.message);
    res.status(503).json({ error: 'Could not load Crash Rocket Founder settings.' });
  }
});

app.put('/api/owner/crash-rocket/settings', ownerAuth, async (req, res) => {
  const criteria = req.body?.resultCriteria;
  if (!criteria || typeof criteria !== 'object' || Array.isArray(criteria) || Buffer.byteLength(JSON.stringify(criteria), 'utf8') > 8000) {
    return res.status(400).json({ error: 'Provide a valid result-criteria object (maximum 8 KB).' });
  }
  try {
    const { data: previous, error: readError } = await db.from('talkzy_crash_rocket_settings')
      .select('criteria_version').eq('singleton', true).single();
    if (readError) throw readError;
    const { data, error } = await db.from('talkzy_crash_rocket_settings').update({
      result_criteria: criteria, criteria_version: Number(previous.criteria_version || 0) + 1,
      configured_at: new Date().toISOString(), enabled: false, updated_at: new Date().toISOString()
    }).eq('singleton', true).select('*').single();
    if (error) throw error;
    res.set('Cache-Control', 'no-store').json({
      saved: true, enabled: false, settings: data,
      notice: 'Criteria saved. Live rounds remain locked until the criteria interpreter and cashout curve are configured.'
    });
  } catch (error) {
    console.error('Crash Rocket Founder criteria save error:', error.message);
    res.status(503).json({ error: 'Could not save Crash Rocket result criteria.' });
  }
});



/* CP Space persistence and invitation API. */
let cpSpaceSchemaReady = null;
async function ensureCPSpaceSchema() {
  if (!cpSpaceSchemaReady) cpSpaceSchemaReady = pool.query(
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_rings (id text PRIMARY KEY,name text NOT NULL,icon text NOT NULL DEFAULT '💍',price bigint NOT NULL DEFAULT 0 CHECK(price>=0),active boolean NOT NULL DEFAULT true,sort_order integer NOT NULL DEFAULT 0,updated_at timestamptz NOT NULL DEFAULT now());" +
    "INSERT INTO public.talkzy_cp_rings(id,name,icon,price,sort_order) VALUES ('rose','Rose Ring','🌹',0,1),('heart','Heart Ring','💗',0,2),('diamond','Diamond Ring','💎',0,3),('crown','Crown Ring','👑',0,4) ON CONFLICT(id) DO NOTHING;" +
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),sender_id uuid NOT NULL,recipient_id uuid NOT NULL,ring_id text NOT NULL,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','cancelled','expired')),created_at timestamptz NOT NULL DEFAULT now(),responded_at timestamptz,expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',CHECK(sender_id<>recipient_id));" +
    "CREATE INDEX IF NOT EXISTS talkzy_cp_requests_recipient_idx ON public.talkzy_cp_requests(recipient_id,status,created_at DESC);" +
    "CREATE UNIQUE INDEX IF NOT EXISTS talkzy_cp_one_pending_pair_idx ON public.talkzy_cp_requests(sender_id,recipient_id) WHERE status='pending';" +
    "CREATE TABLE IF NOT EXISTS public.talkzy_cp_relationships (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_a uuid NOT NULL,user_b uuid NOT NULL,ring_id text NOT NULL,cp_value bigint NOT NULL DEFAULT 0 CHECK(cp_value>=0),level integer NOT NULL DEFAULT 1 CHECK(level BETWEEN 1 AND 6),bound_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_a),UNIQUE(user_b),CHECK(user_a<user_b));"
  ).catch(error=>{cpSpaceSchemaReady=null;throw error;});
  return cpSpaceSchemaReady;
}
function cpPair(a,b){return String(a)<String(b)?[a,b]:[b,a];}

app.get('/api/cp/rings',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query('SELECT id,name,icon,price FROM public.talkzy_cp_rings WHERE active=true ORDER BY sort_order,name');res.set('Cache-Control','no-store').json({rings:r.rows.map(x=>({...x,price:Number(x.price)}))});}
  catch(e){console.error('CP rings:',e.message);res.status(503).json({error:'CP Ring Gallery is temporarily unavailable.'});}
});
app.get('/api/cp/contacts',userAuth,async(req,res)=>{
  const q=String(req.query.q||'').trim().slice(0,60);
  try{await ensureCPSpaceSchema();const r=await pool.query(
    "SELECT p.id AS user_id,p.talkzy_id,p.display_name,p.avatar_url FROM public.talkzy_profiles p WHERE p.id<>$1 AND ($2='' OR p.display_name ILIKE '%'||$2||'%' OR p.talkzy_id::text LIKE '%'||$2||'%') AND NOT EXISTS(SELECT 1 FROM public.talkzy_cp_relationships x WHERE x.user_a=p.id OR x.user_b=p.id) ORDER BY p.display_name NULLS LAST LIMIT 100",
    [req.talkzyUser.id,q]);res.set('Cache-Control','no-store').json({contacts:r.rows});}
  catch(e){console.error('CP contacts:',e.message);res.status(503).json({error:'Could not load TALKZY users.'});}
});
app.get('/api/cp/relationship',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();
    const r=await pool.query("SELECT x.id,x.ring_id,x.cp_value,x.level,x.bound_at,p.id AS partner_id,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_relationships x JOIN public.talkzy_profiles p ON p.id=CASE WHEN x.user_a=$1 THEN x.user_b ELSE x.user_a END WHERE x.user_a=$1 OR x.user_b=$1 LIMIT 1",[req.talkzyUser.id]);
    const incoming=await pool.query("SELECT q.id,q.sender_id,q.ring_id,q.created_at,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_requests q JOIN public.talkzy_profiles p ON p.id=q.sender_id WHERE q.recipient_id=$1 AND q.status='pending' AND q.expires_at>now() ORDER BY q.created_at DESC LIMIT 20",[req.talkzyUser.id]);
    const outgoing=await pool.query("SELECT q.id,q.recipient_id,q.ring_id,q.created_at,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_requests q JOIN public.talkzy_profiles p ON p.id=q.recipient_id WHERE q.sender_id=$1 AND q.status='pending' AND q.expires_at>now() ORDER BY q.created_at DESC LIMIT 20",[req.talkzyUser.id]);
    const x=r.rows[0];res.set('Cache-Control','no-store').json({relationship:x?{id:x.id,ring_id:x.ring_id,cp_value:Number(x.cp_value),level:Number(x.level),bound_at:x.bound_at,partner:{user_id:x.partner_id,display_name:x.display_name,avatar_url:x.avatar_url,talkzy_id:x.talkzy_id}}:null,incoming_requests:incoming.rows,outgoing_requests:outgoing.rows});
  }catch(e){console.error('CP relationship:',e.message);res.status(503).json({error:'Could not load CP Space information.'});}
});
app.get('/api/cp/public/:userId',userAuth,async(req,res)=>{
  const target=String(req.params.userId||'');
  if(!/^[0-9a-f-]{36}$/i.test(target)) return res.status(400).json({error:'Invalid profile.'});
  try{
    await ensureCPSpaceSchema();
    const r=await pool.query("SELECT x.id,x.level,x.cp_value,x.bound_at,p.id AS partner_id,p.display_name,p.avatar_url,p.talkzy_id FROM public.talkzy_cp_relationships x JOIN public.talkzy_profiles p ON p.id=CASE WHEN x.user_a=$1 THEN x.user_b ELSE x.user_a END WHERE x.user_a=$1 OR x.user_b=$1 LIMIT 1",[target]);
    const x=r.rows[0];
    res.set('Cache-Control','no-store').json({relationship:x?{id:x.id,level:Number(x.level),cp_value:Number(x.cp_value),bound_at:x.bound_at,partner:{user_id:x.partner_id,display_name:x.display_name,avatar_url:x.avatar_url,talkzy_id:x.talkzy_id}}:null});
  }catch(e){console.error('Public CP profile:',e.message);res.status(503).json({error:'CP certificate is temporarily unavailable.'});}
});

app.post('/api/cp/requests',userAuth,async(req,res)=>{
  const partner=String(req.body?.partner_id||''),ring=String(req.body?.ring_id||'');
  if(!/^[0-9a-f-]{36}$/i.test(partner)||!/^[A-Za-z0-9._:-]{1,80}$/.test(ring)||partner===req.talkzyUser.id)return res.status(400).json({error:'Select a valid TALKZY user and CP ring.'});
  const client=await pool.connect();
  try{await ensureCPSpaceSchema();await client.query('BEGIN');
    const lockIds=[req.talkzyUser.id,partner].sort();
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[0]]);
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[1]]);
    const exists=await client.query('SELECT id FROM public.talkzy_profiles WHERE id=ANY($1::uuid[])',[ [req.talkzyUser.id,partner] ]);
    const ringRow=await client.query('SELECT id FROM public.talkzy_cp_rings WHERE id=$1 AND active=true',[ring]);
    if(exists.rowCount!==2||!ringRow.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'Selected user or ring is unavailable.'});}
    const occupied=await client.query('SELECT id FROM public.talkzy_cp_relationships WHERE user_a=ANY($1::uuid[]) OR user_b=ANY($1::uuid[]) LIMIT 1',[ [req.talkzyUser.id,partner] ]);
    if(occupied.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'You or this user already has a CP relationship.'});}
    const prior=await client.query("SELECT id FROM public.talkzy_cp_requests WHERE status='pending' AND expires_at>now() AND ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1)) LIMIT 1",[req.talkzyUser.id,partner]);
    if(prior.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'A CP invitation between these users is already pending.'});}
    const created=await client.query('INSERT INTO public.talkzy_cp_requests(sender_id,recipient_id,ring_id) VALUES($1,$2,$3) RETURNING id,expires_at',[req.talkzyUser.id,partner,ring]);
    await client.query('COMMIT');res.status(201).set('Cache-Control','no-store').json({sent:true,request:created.rows[0],message:'CP request sent. The other user must accept within 24 hours.'});
  }catch(e){try{await client.query('ROLLBACK')}catch{}console.error('CP request:',e.message);res.status(503).json({error:'Could not send the CP invitation.'});}finally{client.release();}
});
app.post('/api/cp/requests/:requestId/respond',userAuth,async(req,res)=>{
  const id=String(req.params.requestId||''),accept=req.body?.accept===true;
  if(!/^[0-9a-f-]{36}$/i.test(id))return res.status(400).json({error:'Invalid CP request.'});
  const client=await pool.connect();
  try{await ensureCPSpaceSchema();await client.query('BEGIN');
    const got=await client.query("SELECT * FROM public.talkzy_cp_requests WHERE id=$1 AND recipient_id=$2 AND status='pending' AND expires_at>now() FOR UPDATE",[id,req.talkzyUser.id]);
    if(!got.rowCount){await client.query('ROLLBACK');return res.status(404).json({error:'This CP invitation has expired or is unavailable.'});}
    const q=got.rows[0];
    const lockIds=[q.sender_id,q.recipient_id].sort();
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[0]]);
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[lockIds[1]]);
    if(accept){
      const pair=cpPair(q.sender_id,q.recipient_id);
      const occupied=await client.query('SELECT id FROM public.talkzy_cp_relationships WHERE user_a=ANY($1::uuid[]) OR user_b=ANY($1::uuid[]) LIMIT 1',[pair]);
      if(occupied.rowCount){await client.query('ROLLBACK');return res.status(409).json({error:'One of these users already has a CP relationship.'});}
      const rel=await client.query('INSERT INTO public.talkzy_cp_relationships(user_a,user_b,ring_id) VALUES($1,$2,$3) RETURNING id,ring_id,cp_value,level,bound_at',[pair[0],pair[1],q.ring_id]);
      await client.query("UPDATE public.talkzy_cp_requests SET status='accepted',responded_at=now() WHERE id=$1",[id]);
      await client.query("UPDATE public.talkzy_cp_requests SET status='cancelled',responded_at=now() WHERE status='pending' AND (sender_id=ANY($1::uuid[]) OR recipient_id=ANY($1::uuid[])) AND id<>$2",[pair,id]);
      await client.query('COMMIT');return res.set('Cache-Control','no-store').json({accepted:true,relationship:rel.rows[0]});
    }
    await client.query("UPDATE public.talkzy_cp_requests SET status='declined',responded_at=now() WHERE id=$1",[id]);
    await client.query('COMMIT');res.set('Cache-Control','no-store').json({declined:true});
  }catch(e){try{await client.query('ROLLBACK')}catch{}console.error('CP respond:',e.message);res.status(503).json({error:'Could not process this CP invitation.'});}finally{client.release();}
});
app.post('/api/cp/requests/:requestId/cancel',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query("UPDATE public.talkzy_cp_requests SET status='cancelled',responded_at=now() WHERE id=$1 AND sender_id=$2 AND status='pending' RETURNING id",[req.params.requestId,req.talkzyUser.id]);if(!r.rowCount)return res.status(404).json({error:'Pending CP invitation not found.'});res.json({cancelled:true});}
  catch(e){console.error('CP cancel:',e.message);res.status(503).json({error:'Could not cancel the CP invitation.'});}
});
app.post('/api/cp/unbind',userAuth,async(req,res)=>{
  try{await ensureCPSpaceSchema();const r=await pool.query('DELETE FROM public.talkzy_cp_relationships WHERE user_a=$1 OR user_b=$1 RETURNING id',[req.talkzyUser.id]);if(!r.rowCount)return res.status(404).json({error:'No active CP relationship was found.'});res.set('Cache-Control','no-store').json({unbound:true});}
  catch(e){console.error('CP unbind:',e.message);res.status(503).json({error:'Could not end the CP relationship.'});}
});

/* Dynamic Prop Store. Catalogue is Founder-managed and fetched live by every client. */
let propStoreSchemaReady = null;
async function ensurePropStoreSchema() {
  if (!propStoreSchemaReady) {
    propStoreSchemaReady = pool.query(`
      CREATE TABLE IF NOT EXISTS public.talkzy_prop_catalog (
        id text PRIMARY KEY,
        category text NOT NULL CHECK (category IN ('Headwear','Mount','LUDO','Relationships','Room Chat')),
        sub_category text, name text NOT NULL, image_url text, price bigint CHECK (price IS NULL OR price >= 0),
        active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS talkzy_prop_catalog_visible_idx ON public.talkzy_prop_catalog(active,category,sort_order);
      ALTER TABLE public.talkzy_prop_catalog ADD COLUMN IF NOT EXISTS sub_category text;
      CREATE TABLE IF NOT EXISTS public.talkzy_user_props (
        user_id uuid NOT NULL, product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id),
        quantity integer NOT NULL DEFAULT 1 CHECK(quantity > 0), acquired_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,product_id)
      );
      CREATE TABLE IF NOT EXISTS public.talkzy_prop_purchases (
        id bigserial PRIMARY KEY, user_id uuid NOT NULL,
        product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id),
        request_key text NOT NULL, amount bigint NOT NULL CHECK(amount >= 0),
        created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,request_key)
      );
      CREATE TABLE IF NOT EXISTS public.talkzy_user_prop_equipment (
        user_id uuid NOT NULL, category text NOT NULL CHECK(category IN ('Headwear','Mount','LUDO','Relationships','Room Chat')),
        product_id text NOT NULL REFERENCES public.talkzy_prop_catalog(id) ON DELETE CASCADE,
        equipped_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,category)
      );
    `).catch(error => { propStoreSchemaReady = null; throw error; });
  }
  return propStoreSchemaReady;
}

app.get('/api/props/catalog', async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const result = await pool.query(
      "SELECT id,category,sub_category,name,image_url,price,active,sort_order FROM public.talkzy_prop_catalog WHERE active=true ORDER BY category,sort_order,name"
    );
    res.set('Cache-Control','no-store').json({ items: result.rows.map(row => ({...row, price: row.price == null ? null : Number(row.price)})) });
  } catch (error) {
    console.error('Prop Store catalogue error:', error.message);
    res.status(503).json({ error: 'Prop Store is temporarily unavailable.' });
  }
});

app.get('/api/props/inventory', userAuth, async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const [items, wallet] = await Promise.all([
      pool.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
        (e.product_id IS NOT NULL) AS is_equipped
        FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
        LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
        WHERE p.user_id=$1 ORDER BY p.acquired_at DESC`, [req.talkzyUser.id]),
      pool.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1', [req.talkzyUser.id])
    ]);
    res.set('Cache-Control','no-store').json({ items: items.rows, balance: Number(wallet.rows[0]?.balance || 0) });
  } catch (error) {
    console.error('Prop Store inventory error:', error.message);
    res.status(503).json({ error: 'Could not load your Backpack or wallet balance.' });
  }
});

app.post('/api/props/purchase', userAuth, async (req, res) => {
  const productId = String(req.body?.productId || '').trim();
  const requestKey = String(req.body?.requestKey || '').trim();
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(productId) || requestKey.length < 12 || requestKey.length > 160) {
    return res.status(400).json({ error: 'Choose a valid prop and retry the purchase.' });
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    const previous = await client.query(
      'SELECT amount FROM public.talkzy_prop_purchases WHERE user_id=$1 AND request_key=$2',
      [req.talkzyUser.id, requestKey]
    );
    if (previous.rowCount) {
      const wallet = await client.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1', [req.talkzyUser.id]);
      const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
        (e.product_id IS NOT NULL) AS is_equipped
        FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
        LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
        WHERE p.user_id=$1`, [req.talkzyUser.id]);
      await client.query('COMMIT');
      return res.set('Cache-Control','no-store').json({ already_processed:true, balance:Number(wallet.rows[0]?.balance || 0), inventory:inventory.rows });
    }
    const product = await client.query(
      'SELECT id,name,price,active FROM public.talkzy_prop_catalog WHERE id=$1 FOR SHARE', [productId]
    );
    if (!product.rowCount || !product.rows[0].active || product.rows[0].price == null) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'This prop is not published for purchase yet.' });
    }
    const price = Number(product.rows[0].price);
    if (!Number.isSafeInteger(price) || price < 0) throw new Error('Invalid catalogue price');
    const wallet = await client.query('SELECT balance FROM public.talkzy_wallets WHERE user_id=$1 FOR UPDATE', [req.talkzyUser.id]);
    if (!wallet.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Your TALKZY wallet is not ready yet.' });
    }
    const currentBalance = Number(wallet.rows[0].balance || 0);
    if (currentBalance < price) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Not enough coins in your TALKZY wallet.', balance:currentBalance });
    }
    const debit = await client.query(
      'UPDATE public.talkzy_wallets SET balance=balance-$2,updated_at=now() WHERE user_id=$1 AND balance >= $2 RETURNING balance',
      [req.talkzyUser.id, price]
    );
    if (!debit.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Not enough coins in your TALKZY wallet.' });
    }
    await client.query(
      'INSERT INTO public.talkzy_prop_purchases(user_id,product_id,request_key,amount) VALUES($1,$2,$3,$4)',
      [req.talkzyUser.id, productId, requestKey, price]
    );
    await client.query(
      `INSERT INTO public.talkzy_user_props(user_id,product_id,quantity)
       VALUES($1,$2,1) ON CONFLICT(user_id,product_id)
       DO UPDATE SET quantity=public.talkzy_user_props.quantity+1,updated_at=now()`,
      [req.talkzyUser.id, productId]
    );
    await client.query(
      `INSERT INTO public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
       VALUES($1,$2,$3,'prop_purchase',$4,$5)`,
      [req.talkzyUser.id, -price, Number(debit.rows[0].balance), requestKey, 'Prop Store purchase: '+product.rows[0].name]
    );
    const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
      (e.product_id IS NOT NULL) AS is_equipped
      FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
      WHERE p.user_id=$1`, [req.talkzyUser.id]);
    await client.query('COMMIT');
    res.set('Cache-Control','no-store').json({ purchased:true, balance:Number(debit.rows[0].balance), inventory:inventory.rows });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Prop Store purchase error:', error.message);
    res.status(503).json({ error: 'Purchase could not be completed. No successful purchase was recorded.' });
  } finally {
    client.release();
  }
});

app.post('/api/props/equip', userAuth, async (req, res) => {
  const productId = String(req.body?.productId || '').trim();
  const enabled = req.body?.enabled !== false;
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(productId)) {
    return res.status(400).json({ error: 'Choose a valid owned prop.' });
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    const owned = await client.query(`SELECT c.id,c.category FROM public.talkzy_user_props p
      JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      WHERE p.user_id=$1 AND p.product_id=$2 AND c.active=true FOR UPDATE`,
      [req.talkzyUser.id, productId]);
    if (!owned.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'This prop is not in your Backpack.' });
    }
    const { category } = owned.rows[0];
    if (enabled) {
      await client.query(`INSERT INTO public.talkzy_user_prop_equipment(user_id,category,product_id)
        VALUES($1,$2,$3) ON CONFLICT(user_id,category)
        DO UPDATE SET product_id=EXCLUDED.product_id,equipped_at=now()`,
        [req.talkzyUser.id, category, productId]);
    } else {
      await client.query('DELETE FROM public.talkzy_user_prop_equipment WHERE user_id=$1 AND product_id=$2',
        [req.talkzyUser.id, productId]);
    }
    const inventory = await client.query(`SELECT p.product_id,c.category,c.sub_category,c.name,c.image_url,p.quantity,p.acquired_at,
      (e.product_id IS NOT NULL) AS is_equipped
      FROM public.talkzy_user_props p JOIN public.talkzy_prop_catalog c ON c.id=p.product_id
      LEFT JOIN public.talkzy_user_prop_equipment e ON e.user_id=p.user_id AND e.product_id=p.product_id
      WHERE p.user_id=$1 ORDER BY p.acquired_at DESC`, [req.talkzyUser.id]);
    await client.query('COMMIT');
    return res.set('Cache-Control','no-store').json({ success:true, inventory:inventory.rows });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Prop equip error:', error.message);
    return res.status(503).json({ error: 'Could not update your equipped prop.' });
  } finally { client.release(); }
});

app.get('/api/owner/props/catalog', ownerAuth, async (req, res) => {
  try {
    await ensurePropStoreSchema();
    const result = await pool.query(
      'SELECT id,category,sub_category,name,image_url,price,active,sort_order,updated_at FROM public.talkzy_prop_catalog ORDER BY category,sort_order,name'
    );
    res.set('Cache-Control','no-store').json({
      items: result.rows.map(row => ({...row, price: row.price == null ? null : Number(row.price)}))
    });
  } catch (error) {
    console.error('Founder Prop Store catalogue read error:', error.message);
    res.status(503).json({ error: 'Could not load the Founder Prop Store catalogue.' });
  }
});

/* Founder Panel writes the shared catalogue; changes are live for all clients. */
app.put('/api/owner/props/catalog', ownerAuth, async (req, res) => {
  const items = req.body?.items;
  if (!Array.isArray(items) || items.length > 300) {
    return res.status(400).json({ error: 'Send a catalogue items array (maximum 300 props).' });
  }
  const allowedCategories = new Set(['Headwear','Mount','LUDO','Relationships','Room Chat']);
  for (const item of items) {
    if (!item || !/^[A-Za-z0-9._:-]{1,100}$/.test(String(item.id || ''))
      || !allowedCategories.has(item.category) || (item.sub_category != null && String(item.sub_category).length > 40) || !String(item.name || '').trim()
      || String(item.name).length > 100
      || (item.price !== null && item.price !== undefined && (!Number.isSafeInteger(Number(item.price)) || Number(item.price) < 0))
      || (item.image_url && (!/^https:\/\//i.test(item.image_url) || String(item.image_url).length > 2000))) {
      return res.status(400).json({ error: 'One or more prop entries contain invalid fields.' });
    }
  }
  const client = await pool.connect();
  try {
    await ensurePropStoreSchema();
    await client.query('BEGIN');
    for (const item of items) {
      await client.query(`INSERT INTO public.talkzy_prop_catalog(id,category,sub_category,name,image_url,price,active,sort_order,updated_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,now())
        ON CONFLICT(id) DO UPDATE SET category=EXCLUDED.category,sub_category=EXCLUDED.sub_category,name=EXCLUDED.name,image_url=EXCLUDED.image_url,
        price=EXCLUDED.price,active=EXCLUDED.active,sort_order=EXCLUDED.sort_order,updated_at=now()`,
        [item.id,item.category,item.sub_category || null,String(item.name).trim(),item.image_url || null,
         item.price === undefined ? null : item.price, item.active !== false,
         Number.isSafeInteger(Number(item.sort_order)) ? Number(item.sort_order) : 0]);
    }
    await client.query('COMMIT');
    res.set('Cache-Control','no-store').json({ saved:true, count:items.length });
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('Founder Prop Store catalogue save error:', error.message);
    res.status(503).json({ error: 'Could not save the Prop Store catalogue.' });
  } finally { client.release(); }
});

// Handle unexpected errors.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  // Treat malformed client JSON as a request error, not an internal server failure.
  if (error instanceof SyntaxError && error.status === 400 && Object.prototype.hasOwnProperty.call(error, 'body')) {
    return res.status(400).json({ error: 'Request body must contain valid JSON.' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }

  console.error('Unexpected server error:', error.message);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TALKZY owner backend listening on port ${PORT}`);
    startGreedyGameClockDriver();
    startThreePattiClockDriver();
    // Crash Rocket is already advanced by talkzy_game_clock_dispatcher();
    // do not start a second per-second driver for the same database clocks.
  });
}

module.exports = app;

