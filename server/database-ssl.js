'use strict';

function databaseSslConfig(env = process.env) {
  if (String(env.DATABASE_SSL || '').toLowerCase() === 'disable') return false;
  const ca = String(env.DATABASE_SSL_CA || '').trim();
  return ca ? { rejectUnauthorized: true, ca } : { rejectUnauthorized: true };
}

module.exports = { databaseSslConfig };
