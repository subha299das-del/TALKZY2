const express = require('express');
const crypto = require('crypto');
const path = require('path');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { promisify } = require('util');
const { createClient, pool } = require('./neon-supabase-compat');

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

const supabase = createClient();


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
  const { data, error } = await supabase
    .from('talkzy_config')
    .select('settings')
    .eq('id', 1)
    .single();

  if (error) throw error;
  return { ...initial, ...(data.settings || {}) };
}

async function writeConfig(config) {
  const { error } = await supabase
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
  // Supabase auth.jwt() is therefore unavailable here; perform the same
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
    const { data, error } = await supabase.auth.getUser(match[1]);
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
/* Founder-managed Special ID catalogue. Inventory is shared across all users. */
let uniqueIdCatalogSchemaReady = null;
async function ensureUniqueIdCatalog() {
  if (!uniqueIdCatalogSchemaReady) {
    uniqueIdCatalogSchemaReady = pool.query("CREATE TABLE IF NOT EXISTS public.talkzy_unique_id_catalog (id text PRIMARY KEY, id_type text NOT NULL CHECK (id_type IN ('Digit','Letter')), level integer NOT NULL CHECK (level BETWEEN 1 AND 8), category text NOT NULL, price text, active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now(), CHECK (id ~ '^[A-Za-z0-9]{1,12}$'), CHECK (id_type <> 'Letter' OR level >= 4), CHECK (id_type <> 'Digit' OR id ~ '^[0-9]+$')); CREATE INDEX IF NOT EXISTS talkzy_unique_id_catalog_browse_idx ON public.talkzy_unique_id_catalog(active,id_type,level,category,sort_order)").catch(error => { uniqueIdCatalogSchemaReady = null; throw error; });
  }
  return uniqueIdCatalogSchemaReady;
}
app.get('/api/unique-id/catalog', userAuth, async (req, res) => {
  try {
    await ensureUniqueIdCatalog();
    const type = ['Digit','Letter'].includes(String(req.query.type)) ? String(req.query.type) : null;
    const level = Number(req.query.level);
    const category = String(req.query.category || '').trim();
    const search = String(req.query.search || '').trim().slice(0,32);
    const result = await pool.query("SELECT c.id,c.id_type AS type,c.level,'L' || c.level AS level_label,c.category,c.price FROM public.talkzy_unique_id_catalog c WHERE c.active=true AND ($1::text IS NULL OR c.id_type=$1) AND ($2::integer IS NULL OR c.level=$2) AND ($3::text='' OR c.category=$3) AND ($4::text='' OR c.id ILIKE '%' || $4 || '%') AND NOT EXISTS (SELECT 1 FROM public.talkzy_unique_id_applications a WHERE lower(a.special_id)=lower(c.id) AND a.status IN ('pending_review','approved','active')) ORDER BY c.sort_order,c.id LIMIT 500", [type, Number.isInteger(level)&&level>=1&&level<=8?level:null, category, search]);
    res.set('Cache-Control','no-store').json({items:result.rows});
  } catch(error) { console.error('Special ID catalogue read failed:',error.message); res.status(503).json({error:'Special ID catalogue is temporarily unavailable.'}); }
});
app.put('/api/owner/unique-id/catalog', ownerAuth, async (req, res) => {
  const items=req.body?.items;
  if (!Array.isArray(items) || items.length>5000) return res.status(400).json({error:'Send a catalogue items array (maximum 5,000 IDs).'});
  for (const item of items) {
    const id=String(item?.id||'').trim(), type=String(item?.type||'Digit'), level=Number(item?.level), category=String(item?.category||'').trim();
    if (!/^[A-Za-z0-9]{1,12}$/.test(id) || !['Digit','Letter'].includes(type) || !Number.isInteger(level) || level<1 || level>8 || !category || category.length>80 || (type==='Digit' && !/^\\d+$/.test(id)) || (type==='Letter' && level<4)) return res.status(400).json({error:'One or more catalogue entries have invalid ID, type, level or category.'});
  }
  let client;
  try {
    await ensureUniqueIdCatalog(); client=await pool.connect(); await client.query('BEGIN');
    for(let i=0;i<items.length;i++){ const item=items[i]; await client.query("INSERT INTO public.talkzy_unique_id_catalog(id,id_type,level,category,price,active,sort_order,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,now()) ON CONFLICT(id) DO UPDATE SET id_type=EXCLUDED.id_type,level=EXCLUDED.level,category=EXCLUDED.category,price=EXCLUDED.price,active=EXCLUDED.active,sort_order=EXCLUDED.sort_order,updated_at=now()", [String(item.id).trim(),String(item.type||'Digit'),Number(item.level),String(item.category).trim(),item.price==null?null:String(item.price),item.active!==false,Number.isInteger(Number(item.sort_order))?Number(item.sort_order):i]); }
    await client.query('COMMIT'); res.json({success:true,saved:items.length});
  } catch(error) { if(client) await client.query('ROLLBACK').catch(()=>{}); console.error('Special ID catalogue save failed:',error.message); res.status(503).json({error:'Could not save Special ID catalogue.'}); } finally { client?.release(); }
});

