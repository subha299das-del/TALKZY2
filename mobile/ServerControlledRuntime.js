import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { TALKZY_API_URL } from './api-config';

const CACHE_KEY = 'talkzy.server-runtime.v1';
const REFRESH_INTERVAL = 60 * 1000;
let cached = null;
let etag = '';
let inFlight = null;
const listeners = new Set();

function isValidRuntimeEnvelope(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const config = value.config;
  if (!config || typeof config !== 'object' || Array.isArray(config)) return false;
  if (!Number.isSafeInteger(Number(value.configVersion)) || Number(value.configVersion) < 0) return false;
  if (value.schemaVersion !== 1 || config.schemaVersion !== 1) return false;
  if (typeof config.minRuntimeVersion !== 'string' || !/^\\d+\\.\\d+\\.\\d+$/.test(config.minRuntimeVersion)) return false;
  for (const key of ['featureFlags', 'theme', 'screens', 'assets', 'business']) {
    if (!config[key] || typeof config[key] !== 'object' || Array.isArray(config[key])) return false;
  }
  if (!Array.isArray(config.navigation)) return false;
  return true;
}

function notify() {
  for (const listener of listeners) {
    try { listener(cached); } catch {}
  }
}

export async function refreshServerRuntimeConfig(force = false) {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      if (!cached) {
        const raw = await AsyncStorage.getItem(CACHE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (isValidRuntimeEnvelope(saved)) {
            cached = saved;
            etag = saved.etag || '';
            notify();
          }
        }
      }
      const headers = { Accept: 'application/json' };
      // A forced refresh bypasses conditional caching (e.g. after a founder-triggered update).\n      if (etag && !force) headers['If-None-Match'] = etag;
      const response = await fetch(TALKZY_API_URL + '/api/app/bootstrap', { headers });
      if (response.status === 304) return cached;
      if (!response.ok) throw new Error('Server runtime configuration request failed.');
      const next = await response.json();
      if (!isValidRuntimeEnvelope(next)) {
        throw new Error('Server returned an incompatible runtime configuration.');
      }
      const saved = { ...next, etag: response.headers.get('etag') || '' };
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(saved));
      cached = saved;
      etag = saved.etag;
      notify();
      return cached;
    } catch {
      // Keep last-known-good configuration available during network/VPS outages.
      return cached;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

export function useServerRuntimeConfig() {
  const [runtime, setRuntime] = useState(cached);
  const refresh = useCallback(() => refreshServerRuntimeConfig(true), []);
  useEffect(() => {
    let active = true;
    const listener = value => { if (active) setRuntime(value); };
    listeners.add(listener);
    refreshServerRuntimeConfig().then(value => { if (active && value) setRuntime(value); });
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refreshServerRuntimeConfig(true);
    });
    const timer = setInterval(() => refreshServerRuntimeConfig(true), REFRESH_INTERVAL);
    return () => {
      active = false;
      listeners.delete(listener);
      subscription.remove();
      clearInterval(timer);
    };
  }, []);
  return { runtime, refresh };
}

export function getCachedServerRuntimeConfig() {
  return cached;
}
