import React, { useEffect, useState } from 'react';
import { Image, ImageBackground, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import LottieView from 'lottie-react-native';
import { TALKZY_API_URL } from './appwrite';

const CACHE_KEY = 'talkzy.dynamic-assets.v1';
const FILE_CACHE_KEY = 'talkzy.dynamic-asset-files.v1';
let currentAssets = {};
let currentVersion = '';
let lastRefresh = 0;
let inFlight = null;
const listeners = new Set();
let pollingTimer = null;
let appStateSubscription = null;
let localAssetFiles = {};
let localAssetFilesLoaded = false;
const assetDownloads = new Map();

function startAssetPolling() {
  if (appStateSubscription) return;
  const sync = state => {
    if (state === 'active') {
      refreshDynamicAssets(true);
      if (!pollingTimer) pollingTimer = setInterval(() => refreshDynamicAssets(true), 60 * 1000);
    } else if (pollingTimer) {
      clearInterval(pollingTimer);
      pollingTimer = null;
    }
  };
  appStateSubscription = AppState.addEventListener('change', sync);
  if (AppState.currentState === 'active') sync('active');
}

async function loadLocalAssetFiles() {
  if (localAssetFilesLoaded) return;
  try {
    const raw = await AsyncStorage.getItem(FILE_CACHE_KEY);
    localAssetFiles = raw ? JSON.parse(raw) : {};
  } catch {
    localAssetFiles = {};
  }
  localAssetFilesLoaded = true;
}

async function resolveLocalAsset(assetKey, asset) {
  if (!asset?.url) return asset;
  if (assetDownloads.has(assetKey)) return assetDownloads.get(assetKey);
  const task = (async () => {
    await loadLocalAssetFiles();
    const saved = localAssetFiles[assetKey];
    if (saved?.url === asset.url && saved?.uri) {
      const info = await FileSystem.getInfoAsync(saved.uri).catch(() => ({ exists: false }));
      if (info.exists) return { ...asset, localUri: saved.uri };
    }
    const baseDirectory = (FileSystem.cacheDirectory || '') + 'talkzy-assets/';
    await FileSystem.makeDirectoryAsync(baseDirectory, { intermediates: true }).catch(() => {});
    let extension = asset.type === 'lottie' || asset.type === 'json' ? 'json' :
      asset.type === 'gif' ? 'gif' : asset.type === 'webp' ? 'webp' : 'png';
    try {
      const pathname = new URL(asset.url).pathname;
      const match = pathname.match(/\.([a-z0-9]{2,5})$/i);
      if (match && ['png','jpg','jpeg','webp','gif','json'].includes(match[1].toLowerCase())) extension = match[1].toLowerCase();
    } catch {}
    const target = baseDirectory + encodeURIComponent(assetKey) + '.' + extension;
    await FileSystem.deleteAsync(target, { idempotent: true }).catch(() => {});
    const downloaded = await FileSystem.downloadAsync(asset.url, target);
    localAssetFiles[assetKey] = { url: asset.url, uri: downloaded.uri };
    await AsyncStorage.setItem(FILE_CACHE_KEY, JSON.stringify(localAssetFiles));
    return { ...asset, localUri: downloaded.uri };
  })().finally(() => assetDownloads.delete(assetKey));
  assetDownloads.set(assetKey, task);
  return task;
}

function notify() {
  listeners.forEach(listener => {
    try { listener(currentAssets); } catch {}
  });
}

export async function refreshDynamicAssets(force = false) {
  if (inFlight) return inFlight;
  if (!force && Date.now() - lastRefresh < 60_000) return currentAssets;
  inFlight = (async () => {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEY);
      if (cached && !Object.keys(currentAssets).length) {
        const parsed = JSON.parse(cached);
        currentAssets = parsed.assets || {};
        currentVersion = parsed.version || '';
        notify();
      }
      const headers = { Accept: 'application/json' };
      if (currentVersion) headers['If-None-Match'] = '"' + currentVersion + '"';
      const response = await fetch(`${TALKZY_API_URL}/api/assets/manifest`, { headers });
      if (response.status === 304) {
        lastRefresh = Date.now();
        return currentAssets;
      }
      if (!response.ok) throw new Error('Dynamic asset manifest request failed.');
      const manifest = await response.json();
      if (!manifest || typeof manifest.assets !== 'object' || Array.isArray(manifest.assets)) {
        throw new Error('Invalid dynamic asset manifest.');
      }
      currentAssets = manifest.assets;
      currentVersion = manifest.version || '';
      lastRefresh = Date.now();
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(manifest));
      notify();
      return currentAssets;
    } catch (error) {
      // Keep the last known good cached manifest so offline users retain their assets.
      lastRefresh = Date.now();
      return currentAssets;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

export function useDynamicAsset(assetKey) {
  const [asset, setAsset] = useState(currentAssets[assetKey] || null);
  useEffect(() => {
    let active = true;
    const update = assets => {
      const next = assets[assetKey] || null;
      setAsset(next);
      if (next?.url) resolveLocalAsset(assetKey, next).then(local => {
        if (active) setAsset(local);
      }).catch(() => {});
    };
    listeners.add(update);
    update(currentAssets);
    startAssetPolling();
    refreshDynamicAssets();
    return () => { active = false; listeners.delete(update); };
  }, [assetKey]);
  return asset;
}

export function DynamicAssetImage({ assetKey, fallback, style, resizeMode = 'contain', onError, ...props }) {
  const asset = useDynamicAsset(assetKey);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [assetKey, asset?.url, asset?.localUri]);
  const remoteSource = asset?.localUri || asset?.url;
  const source = !failed && remoteSource ? { uri: remoteSource } : fallback;
  return (
    <Image
      source={source}
      style={style}
      resizeMode={resizeMode}
      onError={event => { setFailed(true); onError?.(event); }}
      {...props}
    />
  );
}

export function DynamicAssetImageBackground({ assetKey, fallback, children, imageStyle, style, resizeMode = 'cover', onError, ...props }) {
  const asset = useDynamicAsset(assetKey);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [assetKey, asset?.url, asset?.localUri]);
  const remoteSource = asset?.localUri || asset?.url;
  const source = !failed && remoteSource ? { uri: remoteSource } : fallback;
  return (
    <ImageBackground
      source={source}
      style={style}
      imageStyle={imageStyle}
      resizeMode={resizeMode}
      onError={event => { setFailed(true); onError?.(event); }}
      {...props}
    >
      {children}
    </ImageBackground>
  );
}

export function DynamicAssetLottie({ assetKey, fallbackSource, style, autoPlay = true, loop = true }) {
  const asset = useDynamicAsset(assetKey);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [assetKey, asset?.url, asset?.localUri]);
  const hasDynamicSource = (asset?.type === 'lottie' || asset?.type === 'json') && !failed;
  const source = hasDynamicSource ? { uri: asset.localUri || asset.url } : fallbackSource;
  if (!source) return null;
  return <LottieView source={source} style={style} autoPlay={autoPlay} loop={loop}
    onAnimationFailure={() => setFailed(true)} />;
}

export function getDynamicAssetManifest() {
  return currentAssets;
}
