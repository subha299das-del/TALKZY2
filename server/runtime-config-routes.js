'use strict';

const crypto = require('crypto');

const COMPONENTS = new Set([
  'Screen', 'Container', 'Row', 'Column', 'Text', 'Image', 'Button',
  'Icon', 'Badge', 'Card', 'List', 'Tabs', 'Modal', 'Lottie'
]);
const PROP_KEYS = new Set([
  'text', 'value', 'label', 'title', 'description', 'assetKey', 'source',
  'variant', 'color', 'size', 'visible', 'disabled', 'route',
  'accessibilityLabel', 'styleToken', 'items', 'aspectRatio', 'numberOfLines'
]);
const ROOT_KEYS = new Set([
  'schemaVersion', 'minRuntimeVersion', 'featureFlags', 'theme',
  'navigation', 'screens', 'assets', 'business'
]);

const DEFAULT_RUNTIME_CONFIG = Object.freeze({
  schemaVersion: 1,
  minRuntimeVersion: '1.6.0',
  featureFlags: {},
  theme: {},
  navigation: [],
  screens: {},
  assets: {},
  business: {}
});

function validateTree(node, state, depth = 0) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) throw new Error('Each screen node must be an object.');
  if (depth > 12) throw new Error('Screen layout nesting exceeds 12 levels.');
  state.nodes += 1;
  if (state.nodes > 300) throw new Error('A screen may contain at most 300 components.');
  if (typeof node.type !== 'string' || !COMPONENTS.has(node.type)) throw new Error('Unknown screen component: ' + String(node.type || 'missing'));
  for (const key of Object.keys(node)) {
    if (!['type', 'key', 'props', 'children'].includes(key)) throw new Error('Unsupported screen node field: ' + key);
  }
  if (node.key !== undefined && (typeof node.key !== 'string' || node.key.length > 100)) throw new Error('Component key must be text under 100 characters.');
  const props = node.props === undefined ? {} : node.props;
  if (!props || typeof props !== 'object' || Array.isArray(props)) throw new Error('Component props must be an object.');
  for (const [key, value] of Object.entries(props)) {
    if (!PROP_KEYS.has(key)) throw new Error('Unsupported ' + node.type + ' property: ' + key);
    if (typeof value === 'function' || (typeof value === 'string' && value.length > 2000)) throw new Error('Invalid component property value: ' + key);
    if (key === 'route') {
      if (typeof value !== 'string' || !/^[a-z][a-z0-9_-]{0,49}$/.test(value)) throw new Error('Button route must be a valid navigation ID.');
      state.routes.push(value);
    }
    if (key === 'visible' || key === 'disabled') if (typeof value !== 'boolean') throw new Error(key + ' must be boolean.');
  }
  if (node.children !== undefined) {
    if (!Array.isArray(node.children)) throw new Error('Component children must be an array.');
    for (const child of node.children) validateTree(child, state, depth + 1);
  }
}

function validateRuntimeConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Runtime configuration must be an object.');
  for (const key of Object.keys(input)) if (!ROOT_KEYS.has(key)) throw new Error('Unsupported runtime configuration field: ' + key);
  if (input.schemaVersion !== 1) throw new Error('Unsupported runtime schema version.');
  if (typeof input.minRuntimeVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(input.minRuntimeVersion)) throw new Error('minRuntimeVersion must use semantic version format.');
  for (const key of ['featureFlags', 'theme', 'screens', 'assets', 'business']) {
    if (!input[key] || typeof input[key] !== 'object' || Array.isArray(input[key])) throw new Error(key + ' must be an object.');
  }
  for (const [key, enabled] of Object.entries(input.featureFlags)) {
    if (!/^[a-z][a-zA-Z0-9_.-]{0,79}$/.test(key) || typeof enabled !== 'boolean') throw new Error('Feature flags must have valid names and boolean values.');
  }
  for (const [key, value] of Object.entries(input.theme)) {
    if (!/^[a-z][a-zA-Z0-9_-]{0,79}$/.test(key) || typeof value !== 'string' || value.length > 100) throw new Error('Theme tokens must be short text values.');
  }
  if (!Array.isArray(input.navigation) || input.navigation.length > 30) throw new Error('navigation must be an array of at most 30 entries.');
  for (const item of input.navigation) {
    if (!item || typeof item !== 'object' || Array.isArray(item) ||
        !/^[a-z][a-z0-9_-]{0,49}$/.test(String(item.id || '')) ||
        typeof item.label !== 'string' || item.label.length > 60 ||
        typeof item.screen !== 'string' || !Object.prototype.hasOwnProperty.call(input.screens, item.screen) ||
        (item.icon !== undefined && (typeof item.icon !== 'string' || item.icon.length > 60)) ||
        (item.visible !== undefined && typeof item.visible !== 'boolean')) {
      throw new Error('Each navigation item needs a valid id, label and existing screen.');
    }
    for (const key of Object.keys(item)) if (!['id', 'label', 'screen', 'icon', 'visible'].includes(key)) throw new Error('Unsupported navigation property: ' + key);
  }
  const state = { nodes: 0, routes: [] };
  for (const [screenId, tree] of Object.entries(input.screens)) {
    if (!/^[a-z][a-zA-Z0-9_-]{0,79}$/.test(screenId)) throw new Error('Invalid screen identifier.');
    validateTree(tree, state);
  }
  const navigationIds = new Set(input.navigation.map(item => item.id));
  for (const route of state.routes) if (!navigationIds.has(route)) throw new Error('Screen button references an unknown navigation route: ' + route);
  for (const [assetKey, asset] of Object.entries(input.assets)) {
    if (!/^[a-z][a-zA-Z0-9_.-]{0,99}$/.test(assetKey) || !asset || typeof asset !== 'object' || Array.isArray(asset) ||
        typeof asset.url !== 'string' || !/^https:\/\//i.test(asset.url) ||
        !['image', 'lottie', 'gif', 'json', 'webp'].includes(asset.type) ||
        (asset.sha256 !== undefined && (typeof asset.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(asset.sha256)))) {
      throw new Error('Each asset needs a safe key, HTTPS URL and supported type.');
    }
    for (const key of Object.keys(asset)) if (!['url', 'type', 'sha256'].includes(key)) throw new Error('Unsupported asset metadata field: ' + key);
  }
  const encoded = JSON.stringify(input);
  if (Buffer.byteLength(encoded, 'utf8') > 512 * 1024) throw new Error('Runtime configuration exceeds 512 KB.');
  return JSON.parse(encoded);
}

function etagFor(configVersion, config) {
  return '"' + crypto.createHash('sha256').update(String(configVersion) + ':' + JSON.stringify(config)).digest('hex').slice(0, 24) + '"';
}

function registerRuntimeConfigRoutes(app, { pool, userAuth, founderAuth }) {
  app.get('/api/app/bootstrap', async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT r.id, r.config_version, r.config, r.published_at
           FROM public.talkzy_app_runtime_state s
           JOIN public.talkzy_app_runtime_releases r ON r.id = s.published_release_id
          WHERE s.singleton = true LIMIT 1`
      );
      const row = result.rows[0];
      const config = row ? row.config : DEFAULT_RUNTIME_CONFIG;
      const version = row ? Number(row.config_version) : 0;
      const etag = etagFor(version, config);
      res.set('ETag', etag).set('Cache-Control', 'public, max-age=30, stale-while-revalidate=300');
      if (req.get('If-None-Match') === etag) return res.status(304).end();
      res.json({
        configVersion: version,
        schemaVersion: config.schemaVersion,
        minRuntimeVersion: config.minRuntimeVersion,
        publishedAt: row?.published_at || null,
        config
      });
    } catch (error) {
      console.error('Runtime bootstrap failed:', error.message);
      res.status(503).json({ error: 'TALKZY configuration is temporarily unavailable.' });
    }
  });

  app.get('/api/founder/runtime/releases', userAuth, founderAuth, async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT id, config_version, status, created_at, published_at
           FROM public.talkzy_app_runtime_releases
          ORDER BY config_version DESC LIMIT 50`
      );
      res.set('Cache-Control', 'no-store').json({ releases: result.rows });
    } catch (error) {
      console.error('Runtime release list failed:', error.message);
      res.status(503).json({ error: 'Could not load runtime releases.' });
    }
  });

  app.post('/api/founder/runtime/drafts', userAuth, founderAuth, async (req, res) => {
    let config;
    try { config = validateRuntimeConfig(req.body?.config); }
    catch (error) { return res.status(400).json({ error: error.message }); }
    try {
      const result = await pool.query(
        `INSERT INTO public.talkzy_app_runtime_releases
           (config_version, status, config, created_by)
         VALUES (DEFAULT, 'draft', $1::jsonb, $2)
         RETURNING id, config_version, status, created_at`,
        [JSON.stringify(config), req.talkzyUser.id]
      );
      res.status(201).set('Cache-Control', 'no-store').json({ release: result.rows[0], valid: true });
    } catch (error) {
      console.error('Runtime draft creation failed:', error.message);
      res.status(503).json({ error: 'Could not save runtime draft.' });
    }
  });

  app.post('/api/founder/runtime/publish/:releaseId', userAuth, founderAuth, async (req, res) => {
    const releaseId = Number(req.params.releaseId);
    if (!Number.isSafeInteger(releaseId) || releaseId < 1) return res.status(400).json({ error: 'Invalid release ID.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const release = await client.query(
        'SELECT id, config_version, config, status FROM public.talkzy_app_runtime_releases WHERE id=$1 FOR UPDATE',
        [releaseId]
      );
      if (!release.rowCount || release.rows[0].status !== 'draft') {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'A saved draft release was not found.' });
      }
      const config = validateRuntimeConfig(release.rows[0].config);
      await client.query(
        `INSERT INTO public.talkzy_app_runtime_state(singleton, published_release_id, updated_at)
         VALUES(true, $1, clock_timestamp())
         ON CONFLICT(singleton) DO UPDATE SET published_release_id=EXCLUDED.published_release_id, updated_at=EXCLUDED.updated_at`,
        [releaseId]
      );
      await client.query(
        `UPDATE public.talkzy_app_runtime_releases SET status='published', published_at=clock_timestamp()
          WHERE id=$1`, [releaseId]
      );
      await client.query(
        `INSERT INTO public.talkzy_app_runtime_audit(actor_user_id, action, release_id, metadata)
         VALUES($1, 'publish', $2, $3::jsonb)`,
        [req.talkzyUser.id, releaseId, JSON.stringify({ configVersion: release.rows[0].config_version })]
      );
      await client.query('COMMIT');
      res.set('Cache-Control', 'no-store').json({ success: true, configVersion: Number(release.rows[0].config_version), config });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('Runtime publish failed:', error.message);
      res.status(400).json({ error: error.message || 'Could not publish runtime configuration.' });
    } finally { client.release(); }
  });

  app.post('/api/founder/runtime/rollback/:releaseId', userAuth, founderAuth, async (req, res) => {
    const releaseId = Number(req.params.releaseId);
    if (!Number.isSafeInteger(releaseId) || releaseId < 1) return res.status(400).json({ error: 'Invalid release ID.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const release = await client.query(
        `SELECT id, config_version, config FROM public.talkzy_app_runtime_releases
          WHERE id=$1 AND status='published' FOR UPDATE`, [releaseId]
      );
      if (!release.rowCount) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Published release not found.' });
      }
      const config = validateRuntimeConfig(release.rows[0].config);
      await client.query(
        `UPDATE public.talkzy_app_runtime_state SET published_release_id=$1, updated_at=clock_timestamp()
          WHERE singleton=true`, [releaseId]
      );
      await client.query(
        `INSERT INTO public.talkzy_app_runtime_audit(actor_user_id, action, release_id, metadata)
         VALUES($1, 'rollback', $2, $3::jsonb)`,
        [req.talkzyUser.id, releaseId, JSON.stringify({ configVersion: release.rows[0].config_version })]
      );
      await client.query('COMMIT');
      res.set('Cache-Control', 'no-store').json({ success: true, configVersion: Number(release.rows[0].config_version), config });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('Runtime rollback failed:', error.message);
      res.status(400).json({ error: error.message || 'Could not roll back runtime configuration.' });
    } finally { client.release(); }
  });
}

module.exports = { DEFAULT_RUNTIME_CONFIG, validateRuntimeConfig, registerRuntimeConfigRoutes };
