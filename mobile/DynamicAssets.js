import React, { useEffect, useState } from 'react';
import { Image, ImageBackground, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LottieView from 'lottie-react-native';
import { TALKZY_API_URL } from './appwrite';

const CACHE_KEY = 'talkzy.dynamic-assets.v1';
let currentAssets = {};
let lastRefresh = 0;
let inFlight = null;
const listeners = new Set();
let pollingTimer = null;
let appStateSubscription = null;

function startAssetPolling() {
  if (appStateSubscription) return;
  const sync = state => {
    if (state === 'active') {
      refreshDynamicAssets(true);
      if (!pollingTimer) pollingTimer = setInterval(() => refreshDynamicAssets(true), 5 * 60 * 1000);
    } else if (pollingTimer) {
      clearInterval(pollingTimer);
      pollingTimer = null;
    }
  };
  appStateSubscription = AppState.addEventListener('change', sync);
  if (AppState.currentState === 'active') sync('active');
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
        notify();
      }
      const response = await fetch(`${TALKZY_API_URL}/api/assets/manifest`, {
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error('Dynamic asset manifest request failed.');
      const manifest = await response.json();
      if (!manifest || typeof manifest.assets !== 'object' || Array.isArray(manifest.assets)) {
        throw new Error('Invalid dynamic asset manifest.');
      }
      currentAssets = manifest.assets;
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
    const update = assets => setAsset(assets[assetKey] || null);
    listeners.add(update);
    update(currentAssets);
    startAssetPolling();
    refreshDynamicAssets();
    return () => listeners.delete(update);
  }, [assetKey]);
  return asset;
}

export function DynamicAssetImage({ assetKey, fallback, style, resizeMode = 'contain', ...props }) {
  const asset = useDynamicAsset(assetKey);
  return <Image source={asset?.url ? { uri: asset.url } : fallback} style={style} resizeMode={resizeMode} {...props} />;
}

export function DynamicAssetImageBackground({ assetKey, fallback, children, imageStyle, style, resizeMode = 'cover', ...props }) {
  const asset = useDynamicAsset(assetKey);
  return (
    <ImageBackground source={asset?.url ? { uri: asset.url } : fallback} style={style} imageStyle={imageStyle} resizeMode={resizeMode} {...props}>
      {children}
    </ImageBackground>
  );
}

export function DynamicAssetLottie({ assetKey, fallbackSource, style, autoPlay = true, loop = true }) {
  const asset = useDynamicAsset(assetKey);
  const source = asset?.type === 'lottie' || asset?.type === 'json'
    ? { uri: asset.url }
    : fallbackSource;
  return <LottieView source={source} style={style} autoPlay={autoPlay} loop={loop} />;
}

export function getDynamicAssetManifest() {
  return currentAssets;
}
