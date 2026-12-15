 import React, { useEffect, useState, useRef } from 'react';
import {
  SafeAreaView,
  KeyboardAvoidingView,
  View,
  Text,
  TextInput,
  
  TouchableOpacity,
  Pressable,
  ScrollView,
  RefreshControl,
  StatusBar,
    Alert,
  Share,
  Image,
  ActivityIndicator,
Modal,
Platform,
Animated,
Easing,
Dimensions,
  BackHandler,
  Keyboard,
  PanResponder

} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { appwriteSignUp, appwriteSignIn, appwriteGetCurrentSession, appwriteCreateJwt, appwriteSignInWithGoogle, appwriteSignOut, appwriteAccount, appwriteStorage, APPWRITE_PROFILE_BUCKET_ID, APPWRITE_PROFILE_FOLDER_ID, appwriteUniqueId, appwriteProfileFileUrl, appwriteProfileFilePermissions } from './appwrite';
import { useAudioPlayer } from 'expo-audio';
import 'react-native-url-polyfill/auto';
import RoomShortcutIcon from './RoomShortcutIcon';
import PropStoreScreen from './PropStoreScreen';
import UniqueIdScreen from './UniqueIdScreen';
import CoinSellerPanel from './CoinSellerPanel';
import RoomRewards from './RoomRewards';
import RoomLevelPanel from './RoomLevelPanel'; // Shared live room EXP and level progression
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { WebView } from 'react-native-webview';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect } from 'react-native-svg';
import RoomMusicPanel from './RoomMusicPanel';
import RoomGames, { GAMES as ROOM_GAME_CATALOG } from './RoomGames';
import RoyalFruitCrownPanel from './RoyalFruitCrownPanel';
import DivineJackpotPanel from './DivineJackpotPanel';
import LuckyElephantPanel from './LuckyElephantPanel';
import JungleKingdomPanel from './JungleKingdomPanel';
import Royal77Panel from './Royal77Panel';
import Lucky777Panel from './Lucky777Panel';
import RubyJackpotPanel from './RubyJackpotPanel';
import Billionaire9Panel from './Billionaire9Panel';
import RocketRushPanel from './RocketRushPanel';
import ThreePattiPanel from './ThreePattiPanel';
import WalletScreens from './WalletScreens';

WebBrowser.maybeCompleteAuthSession();
const MIC_ON_ICON = require('./assets/mic_on.png');
const TREASURE_ROCKET_IMAGES = [null, require('./assets/IMG_20261209_022709.png'), require('./assets/IMG_20261209_022731.png'), require('./assets/IMG_20261209_022753.png'), require('./assets/IMG_20261209_022811.png'), require('./assets/IMG_20261209_022831.png')];
const ROCKET_RUNNING_BANNER_IMAGES = [null, require('./assets/level 1 rocket banner.png'), require('./assets/level 2 rocket banner.png'), require('./assets/level 3 rocket banner.png'), require('./assets/level 4 rocket banner.png'), require('./assets/level 5 rocket banner.png')];
const MIC_REACTION_FACE_LABELS = ["Welcome", "Thanks", "Like", "Happy", "Gosh", "Wronged", "Nausea", "Left kiss", "Right kiss", "Money face", "Party", "Fear", "Silence", "Cry", "Naughty", "Sweat", "LOL", "Cool", "Angry"];

function MicReactionSticker({ emoji, size = 48, direction }) {
  const motion = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(motion, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.timing(motion, { toValue: 2, duration: 380, useNativeDriver: true }),
      Animated.timing(motion, { toValue: 3, duration: 420, useNativeDriver: true }),
      Animated.timing(motion, { toValue: 0, duration: 380, useNativeDriver: true })
    ]));
    loop.start();
    return () => loop.stop();
  }, [motion]);
  const scale = motion.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [0.92, 1.16, 0.98, 1.08] });
  const lift = motion.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [2, -5, 1, -2] });
  const tilt = motion.interpolate({ inputRange: [0, 1, 2, 3], outputRange: ["-4deg", "5deg", "-3deg", "2deg"] });
  return (
    <Animated.View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", transform: [{ translateY: lift }, { scale }, { rotate: tilt }, ...(direction === "left" ? [{ scaleX: -1 }] : [])] }}>
      <Text style={{ fontSize: size * 0.76, lineHeight: size, textAlign: "center", textShadowColor: "rgba(255,190,70,0.65)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 5 }}>{emoji}</Text>
      <Text style={{ position: "absolute", top: 1, right: 1, fontSize: Math.max(8, size * 0.2), color: "#FFD778", textShadowColor: "#FF9F43", textShadowRadius: 5 }}>✦</Text>
    </Animated.View>
  );
}

const GREEDY_GAMES = [
  { name: 'Royal Fruit Crown', key: 'fruitcrown', dp: require('./assets/royal fruit.png'), available: true },
  { name: 'Divine Jackpot', key: 'divinejackpot', dp: require('./assets/divine jackpot.png'), available: true },
  { name: 'Lucky Elephant', key: 'elephant', dp: require('./assets/lucky elephant.png'), available: true },
  { name: 'Wild Kingdom', key: 'jungle', dp: require('./assets/wild kingdom.png'), available: true },
  { name: 'Royal 77', key: 'royal77', dp: require('./assets/royal.77.png'), available: true },
  { name: 'Ruby Jackpot', key: 'ruby', dp: require('./assets/ruby jackpot.png'), available: true },
  { name: 'Lucky 777', key: 'lucky777', dp: require('./assets/lucky 777.png'), available: true },
  { name: 'Crash Rocket', key: 'rocketrush', dp: require('./assets/crush rocket.png'), available: true },
  { name: 'Billionaire 9 Treasury', key: 'billionaire9', dp: require('./assets/billionaire 9.png'), available: true },
  { name: '3 Patti', key: 'threepatti', dp: require('./assets/3 patti.png'), available: true }
];

const MIC_OFF_ICON = require('./assets/mic_off.png');
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || '';

const SUPABASE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'https://talkzy2.onrender.com'
).replace(/\/+$/, '');

const BUCKET = 'talkzy-profiles'; // Existing Supabase bucket remains in use for non-profile media.

const YOUTUBE_PLAYER_HTML = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body,#player{margin:0;width:100%;height:100%;background:#000;overflow:hidden}</style></head><body><div id="player"></div><script src="https://www.youtube.com/iframe_api"></script><script>let player;function onYouTubeIframeAPIReady(){player=new YT.Player('player',{height:'100%',width:'100%',videoId:'',playerVars:{playsinline:1,controls:0,rel:0,modestbranding:1,fs:0,disablekb:1},events:{onReady:function(){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage('ready')},onStateChange:function(e){if(e.data===0&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage('ended')}}})}setInterval(function(){if(player&&player.getCurrentTime&&player.getPlayerState&&player.getPlayerState()===1&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage('time:'+player.getCurrentTime())},2000);function talkzyLoad(id,seconds,playing){if(!player||!player.loadVideoById)return;if(id){player.loadVideoById({videoId:id,startSeconds:Math.max(0,seconds||0)});if(!playing)player.pauseVideo()}}function talkzySync(seconds,playing){if(!player||!player.getCurrentTime)return;let current=player.getCurrentTime();if(Math.abs(current-(seconds||0))>3)player.seekTo(seconds||0,true);if(playing)player.playVideo();else player.pauseVideo()}function talkzyPlay(){if(player)player.playVideo()}function talkzyPause(){if(player)player.pauseVideo()}function talkzySetVolume(v){if(player&&player.setVolume)player.setVolume(Math.max(0,Math.min(100,Number(v)||0)))}</script></body></html>`;


const C = {
  // Global TALKZY palette for screens outside the room interior.
  bg: '#080B18', panel: '#11172B', panel2: '#1A2340',
  text: '#F5F6FF', muted: '#9CA9C9',
  accent: '#9366FF', primary: '#9366FF', card: '#11172B',
  line: '#293453', danger: '#FF6685', gold: '#FFD27A',
  teal: '#43DCC5', pink: '#F27BC2', glow: 'rgba(147,102,255,0.22)'
};

// Room-only Black Marble Luxury palette. The main app theme remains unchanged.
const ROOM_C = {
  // Cool blue / cyan room palette inspired by the supplied room-interior reference.
  bg: '#061522', panel: '#0B2237', panel2: '#12334F',
  text: '#F0F8FF', muted: '#9CB9CC',
  accent: '#25A9D6', primary: '#25A9D6', card: '#0A1D30',
  line: '#24516D', danger: '#E46D83', gold: '#76D8F1',
  teal: '#4FE0D0', pink: '#9D9BFF', glow: 'rgba(37,169,214,0.22)'
};


const supabase = createClient(
  SUPABASE_URL || 'https://placeholder.supabase.co',
  SUPABASE_KEY || 'placeholder-key',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false
    }
  }
);


const SECURITY_DEVICE_STORAGE_KEY = 'talkzy-security-device-id-v1';

// This random install-scoped ID is only a correlation signal, never proof of identity.
// Server-side authorization always remains tied to the verified Supabase account.
async function getTalkzySecurityDeviceId() {
  try {
    let value = await AsyncStorage.getItem(SECURITY_DEVICE_STORAGE_KEY);
    if (!value || !/^[A-Za-z0-9._:-]{20,128}$/.test(value)) {
      const randomPart = Array.from({ length: 6 }, () =>
        Math.random().toString(36).slice(2, 10)
      ).join('');
      value = 'tz-' + Date.now().toString(36) + '-' + randomPart;
      await AsyncStorage.setItem(SECURITY_DEVICE_STORAGE_KEY, value);
    }
    return value;
  } catch {
    return 'tz-session-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  }
}

async function api(path, options = {}) {
  // Appwrite JWTs are short-lived, so always obtain a fresh token when a
  // session exists. This also replaces old cached tokens passed by callers.
  const suppliedAuthorization =
    options.headers?.Authorization || options.headers?.authorization;
  let accessToken = null;
  try {
    accessToken = await appwriteCreateJwt();
  } catch (error) {
    if (!suppliedAuthorization && error?.code !== 401 && error?.code !== 404) throw error;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);

  try {
    const securityDeviceId = await getTalkzySecurityDeviceId();
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-TALKZY-DEVICE-ID': securityDeviceId,
        ...(options.headers || {}),
        ...(accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : suppliedAuthorization
            ? { Authorization: suppliedAuthorization }
            : {})
      }
    });

    const raw = await response.text();
    let data = {};
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      data = { message: raw };
    }

    if (!response.ok) {
      throw new Error(
        data.error ||
        data.message ||
        `Request failed (${response.status})`
      );
    }
    return data;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('The request timed out. Please try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}



function seatDisplayName(value, compact = false) {
  const name = String(value || 'User').trim() || 'User';
  if (!compact) return name;
  return name.split(/\\s+/).filter(Boolean).slice(0, 2).join(' ');
}

// Keep a room-render failure from terminating the entire Android app.
// The room content is rendered as a child so React can catch errors from its render tree.
class RoomRenderBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('TALKZY room render failure:', error, info?.componentStack || '');
  }
  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, backgroundColor: '#061522', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900', textAlign: 'center' }}>Room could not be displayed</Text>
          <Text selectable style={{ color: '#B9D7E8', fontSize: 12, marginTop: 10, textAlign: 'center' }}>{String(this.state.error?.message || this.state.error)}</Text>
          <TouchableOpacity onPress={() => this.setState({ error: null })} style={{ marginTop: 18, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: '#167AA0' }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>Retry room</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={this.props.onBack} style={{ marginTop: 10, paddingHorizontal: 24, paddingVertical: 10 }}>
            <Text style={{ color: '#B9D7E8', fontWeight: '800' }}>Back to rooms</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

function RoomInteriorRender({ render }) {
  return render();
}

function WorldLuckyBagTicker({ notification, onPress }) {
  const coinMotion = useRef(new Animated.Value(0)).current;
  const shineMotion = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!notification) return undefined;
    const shine = Animated.loop(Animated.timing(shineMotion, {
      toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true
    }));
    shine.start();
    return () => shine.stop();
  }, [notification?.id, shineMotion]);

  useEffect(() => {
    if (!notification) return undefined;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(coinMotion, { toValue: 1, duration: 360, useNativeDriver: true }),
      Animated.timing(coinMotion, { toValue: -1, duration: 360, useNativeDriver: true }),
      Animated.timing(coinMotion, { toValue: 0, duration: 360, useNativeDriver: true })
    ]));
    loop.start();
    return () => loop.stop();
  }, [notification?.id, coinMotion]);

  if (!notification) return null;
  const coinLift = coinMotion.interpolate({ inputRange: [-1, 0, 1], outputRange: [3, 0, -3] });
  const shineX = shineMotion.interpolate({ inputRange: [0, 1], outputRange: [-90, 330] });

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={{
        marginHorizontal: 9,
        marginTop: 4,
        marginBottom: 4,
        height: 46,
        overflow: 'hidden',
        borderRadius: 11,
        borderWidth: 1,
        borderColor: '#FFE2A0',
        backgroundColor: '#5A2D0B',
        shadowColor: '#FFD36A',
        shadowOpacity: 0.62,
        shadowRadius: 9,
        elevation: 10,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 5
      }}
    >
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 13, backgroundColor: 'rgba(255,245,214,0.20)', borderBottomWidth: 1, borderBottomColor: 'rgba(255,225,160,0.18)' }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -8, bottom: -8, width: 34, backgroundColor: 'rgba(255,238,177,0.24)', transform: [{ translateX: shineX }, { skewX: '-20deg' }] }} />
      <Image
        source={require('./assets/lucky bag banner.png')}
        resizeMode="contain"
        style={{ width: 62, height: 40 }}
      />
      {notification.senderAvatarUrl ? (
        <Image source={{ uri: notification.senderAvatarUrl }} style={{
          width: 29, height: 29, borderRadius: 15, marginLeft: 5,
          borderWidth: 1, borderColor: '#FFD36A'
        }} />
      ) : (
        <View style={{
          width: 29, height: 29, borderRadius: 15, marginLeft: 5,
          backgroundColor: '#70451B', alignItems: 'center', justifyContent: 'center'
        }}>
          <Text style={{ color: '#FFE3A0', fontSize: 13, fontWeight: '900' }}>T</Text>
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0, marginLeft: 5, justifyContent: 'center' }}>
        <Text numberOfLines={1} style={{ color: '#FFF0D0', fontSize: 10, fontWeight: '900' }}>
          {notification.senderName || 'TALKZY User'}
        </Text>
        <Text numberOfLines={1} style={{ color: '#FFD36A', fontSize: 10, fontWeight: '900' }}>
          🪙 {Number(notification.coinAmount || 0).toLocaleString()}
        </Text>
      </View>
      <Animated.View style={{ transform: [{ translateY: coinLift }] }}>
        <Text style={{ fontSize: 21, marginHorizontal: 5 }}>🪙</Text>
      </Animated.View>
      <View style={{
        backgroundColor: '#A95D13',
        borderWidth: 1,
        borderColor: '#FFD36A',
        borderRadius: 7,
        paddingHorizontal: 10,
        paddingVertical: 6
      }}>
        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>GO</Text>
      </View>
    </TouchableOpacity>
  );
}
function GiftMilestoneTicker({ notification }) {
  const width = Dimensions.get('window').width;
  const translateX = useRef(new Animated.Value(width)).current;
  const shineMotion = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!notification) return undefined;
    translateX.setValue(width);
    const travel = Animated.timing(translateX, { toValue: -width, duration: 4000, easing: Easing.linear, useNativeDriver: true });
    travel.start();
    return () => travel.stop();
  }, [notification?.id, translateX, width]);
  useEffect(() => {
    if (!notification) return undefined;
    const shine = Animated.loop(Animated.timing(shineMotion, { toValue: 1, duration: 1050, easing: Easing.linear, useNativeDriver: true }));
    shine.start();
    return () => shine.stop();
  }, [notification?.id, shineMotion]);
  if (!notification) return null;
  const recipients = Array.isArray(notification.recipients) ? notification.recipients : [];
  const receiver = recipients[0];
  const giftIcons = { Rose: '🌹', Heart: '❤️', Diamond: '💎', Cake: '🎂', Guitar: '🎸', Crown: '👑', Car: '🚗', 'Gift Box': '🎁' };
  const shineX = shineMotion.interpolate({ inputRange: [0, 1], outputRange: [-90, width + 90] });
  return (
    <View pointerEvents="none" style={{ width, height: 54, overflow: 'hidden', justifyContent: 'center', marginBottom: 3 }}>
      <Animated.View style={{ width: Math.max(300, width - 18), height: 48, marginHorizontal: 9, borderRadius: 11, borderWidth: 1.3, borderColor: '#F5D58B', backgroundColor: '#342342', shadowColor: '#F4C85B', shadowOpacity: 0.65, shadowRadius: 9, elevation: 9, paddingHorizontal: 7, flexDirection: 'row', alignItems: 'center', transform: [{ translateX }] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', width: '22%', minWidth: 0 }}>
          {notification.sender_avatar_url ? <Image source={{ uri: notification.sender_avatar_url }} style={{ width: 25, height: 25, borderRadius: 13, marginRight: 4 }} /> : <Text style={{ fontSize: 18, marginRight: 3 }}>👤</Text>}
          <Text numberOfLines={1} style={{ color: '#FFF4D4', fontSize: 8, fontWeight: '900', flexShrink: 1 }}>{notification.sender_name || 'TALKZY User'}</Text>
        </View>
        <View style={{ width: '26%', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#FFD978', fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>SENT TO</Text>
          <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 8, fontWeight: '800', maxWidth: '100%' }}>{recipients.length > 1 ? 'Everyone' : (receiver?.display_name || 'Room')}</Text>
          <Text numberOfLines={1} style={{ color: '#D8C8F2', fontSize: 7, maxWidth: '100%' }}>{notification.room_name || 'TALKZY Room'}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', width: '22%', minWidth: 0 }}>
          {receiver?.avatar_url ? <Image source={{ uri: receiver.avatar_url }} style={{ width: 24, height: 24, borderRadius: 12, marginRight: 4 }} /> : <Text style={{ fontSize: 17, marginRight: 3 }}>👤</Text>}
          <Text numberOfLines={1} style={{ color: '#FFF4D4', fontSize: 8, fontWeight: '900', flexShrink: 1 }}>{receiver?.display_name || 'Room'}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', width: '30%', minWidth: 0 }}>
          <Text style={{ fontSize: 22, marginRight: 3 }}>{giftIcons[notification.gift_name] || '🎁'}</Text>
          <View style={{ flexShrink: 1 }}>
            <Text numberOfLines={1} style={{ color: '#FFF4D4', fontSize: 8, fontWeight: '900' }}>{notification.gift_name}</Text>
            <Text numberOfLines={1} style={{ color: '#FFD978', fontSize: 8, fontWeight: '800' }}>× {Number(notification.quantity || 0).toLocaleString()}</Text>
          </View>
        </View>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -12, bottom: -12, width: 35, backgroundColor: 'rgba(255,255,255,0.18)', transform: [{ translateX: shineX }, { rotate: '18deg' }] }} />
      </Animated.View>
    </View>
  );
}

function GreedyBigWinTicker({ notification }) {
  const width = Dimensions.get('window').width;
  const translateX = useRef(new Animated.Value(width)).current;
  const shineMotion = useRef(new Animated.Value(0)).current;
  const crownPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!notification) return undefined;
    const shine = Animated.loop(Animated.timing(shineMotion, {
      toValue: 1, duration: 1150, easing: Easing.linear, useNativeDriver: true
    }));
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(crownPulse, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.timing(crownPulse, { toValue: 0, duration: 420, useNativeDriver: true })
    ]));
    shine.start();
    pulse.start();
    return () => { shine.stop(); pulse.stop(); };
  }, [notification?.id, shineMotion, crownPulse]);

  useEffect(() => {
    if (!notification) return undefined;
    translateX.setValue(width);
    const motion = Animated.timing(translateX, {
      toValue: -width,
      duration: 2000,
      easing: Easing.linear,
      useNativeDriver: true
    });
    motion.start();
    return () => motion.stop();
  }, [notification?.id, translateX, width]);

  if (!notification) return null;
  const greedyShineX = shineMotion.interpolate({ inputRange: [0, 1], outputRange: [-80, width + 80] });
  const crownScale = crownPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });

  return (
    <View style={{
      marginHorizontal: 9,
      marginTop: 4,
      marginBottom: 4,
      height: 42,
      overflow: 'hidden',
      borderRadius: 10,
      borderWidth: 1,
      borderColor: '#F6D98A',
      backgroundColor: '#30264B',
      shadowColor: '#D9B65D',
      shadowOpacity: 0.58,
      shadowRadius: 9,
      elevation: 10
    }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderBottomWidth: 1, borderBottomColor: 'rgba(255,226,160,0.22)' }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -6, bottom: -6, width: 30, backgroundColor: 'rgba(255,238,177,0.25)', transform: [{ translateX: greedyShineX }, { skewX: '-20deg' }] }} />
      <Animated.View style={{
        height: 42,
        width: width,
        paddingHorizontal: 7,
        flexDirection: 'row',
        alignItems: 'center',
        transform: [{ translateX }]
      }}>
        <Animated.Text style={{ color: '#FFD66B', fontSize: 19, marginRight: 5, transform: [{ scale: crownScale }] }}>♛</Animated.Text>
        {notification.winnerAvatarUrl ? (
          <Image source={{ uri: notification.winnerAvatarUrl }} style={{
            width: 29, height: 29, borderRadius: 15,
            borderWidth: 1, borderColor: '#FFD66B'
          }} />
        ) : (
          <View style={{
            width: 29, height: 29, borderRadius: 15,
            backgroundColor: '#51406C', alignItems: 'center', justifyContent: 'center'
          }}>
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>T</Text>
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0, marginLeft: 6 }}>
          <Text numberOfLines={1} style={{
            color: '#FFFFFF', fontSize: 10, fontWeight: '900'
          }}>{notification.winnerName || 'TALKZY User'}</Text>
          <Text numberOfLines={1} style={{
            color: '#FFD66B', fontSize: 10, fontWeight: '900'
          }}>+{Number(notification.winAmount || 0).toLocaleString()} Coins</Text>
        </View>
        <Text style={{ fontSize: 20, marginHorizontal: 5 }}>{notification.gameSymbol || '🎰'}</Text>
        <View style={{
          backgroundColor: '#7046C5',
          borderRadius: 7,
          paddingHorizontal: 10,
          paddingVertical: 6
        }}>
          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>GO</Text>
        </View>
      </Animated.View>
    </View>
  );
}
function RocketLaunchTicker({ notification, onPress }) {
  const width = Dimensions.get('window').width;
  const translateX = useRef(new Animated.Value(width)).current;
  const rocketMotion = useRef(new Animated.Value(0)).current;
  const level = Math.max(1, Math.min(5, Number(notification?.level) || 1));

  useEffect(() => {
    if (!notification) return undefined;
    translateX.setValue(width);
    const travel = Animated.timing(translateX, {
      toValue: -width,
      duration: 5000,
      easing: Easing.linear,
      useNativeDriver: true
    });
    travel.start();
    return () => travel.stop();
  }, [notification?.id, translateX, width]);

  useEffect(() => {
    if (!notification) return undefined;
    const motion = Animated.loop(Animated.sequence([
      Animated.timing(rocketMotion, { toValue: 1, duration: 430, useNativeDriver: true }),
      Animated.timing(rocketMotion, { toValue: 2, duration: 430, useNativeDriver: true }),
      Animated.timing(rocketMotion, { toValue: 0, duration: 430, useNativeDriver: true })
    ]));
    motion.start();
    return () => motion.stop();
  }, [notification?.id, rocketMotion]);

  if (!notification) return null;

  return (
    <View style={{ width, height: 60, overflow: 'hidden', justifyContent: 'center', marginBottom: 3 }}>
      <Animated.View style={{
        width: Math.max(300, width - 18),
        height: 54,
        marginHorizontal: 9,
        borderRadius: 14,
        borderWidth: 1.4,
        borderColor: '#F4D58A',
        backgroundColor: '#183454',
        shadowColor: '#EBC66C',
        shadowOpacity: 0.58,
        shadowRadius: 10,
        elevation: 7,
        paddingHorizontal: 7,
        flexDirection: 'row',
        alignItems: 'center',
        transform: [{ translateX }]
      }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 17, backgroundColor: 'rgba(255,255,255,0.17)', borderBottomWidth: 1, borderBottomColor: 'rgba(255,230,180,0.20)' }} />
        <View style={{ width: 37, height: 37, borderRadius: 19, overflow: 'hidden', borderWidth: 1.2, borderColor: '#D7B76B', backgroundColor: '#263A55', alignItems: 'center', justifyContent: 'center' }}>
          {notification.senderAvatarUrl
            ? <Image source={{ uri: notification.senderAvatarUrl }} style={{ width: 35, height: 35, borderRadius: 18 }} />
            : <Text style={{ fontSize: 19 }}>👤</Text>}
        </View>
        <View style={{ flex: 1, minWidth: 0, marginLeft: 7, justifyContent: 'center' }}>
          <Text numberOfLines={1} style={{ color: '#FFF1CE', fontSize: 12, fontWeight: '900' }}>
            {notification.senderName || 'TALKZY User'}
          </Text>
          <Text numberOfLines={1} style={{ color: '#C7D6EB', fontSize: 10, fontWeight: '800', marginTop: 2, letterSpacing: 0.7 }}>
            {String(notification.roomNumber || '').replace(/\D/g, '')}
          </Text>
        </View>
        <View style={{ width: 78, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: 3 }}>
          <View style={{ position: 'absolute', width: 48, height: 22, borderRadius: 20, backgroundColor: '#55BDF5', opacity: 0.13 }} />
          <Animated.View style={{ position: 'absolute', width: 58, height: 28, borderRadius: 18, backgroundColor: '#78D8FF', opacity: rocketMotion.interpolate({ inputRange: [0, 1, 2], outputRange: [0.08, 0.24, 0.08] }), transform: [{ scale: rocketMotion.interpolate({ inputRange: [0, 1, 2], outputRange: [0.88, 1.12, 0.88] }) }] }} />
          <Animated.View style={{
            width: 76,
            height: 46,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [
              { translateY: rocketMotion.interpolate({ inputRange: [0, 1, 2], outputRange: [1, -2, 1] }) },
              { rotate: rocketMotion.interpolate({ inputRange: [0, 1, 2], outputRange: ['-1deg', '2deg', '-1deg'] }) },
              { scale: rocketMotion.interpolate({ inputRange: [0, 1, 2], outputRange: [0.96, 1.04, 0.96] }) }
            ]
          }}>
            <Image source={ROCKET_RUNNING_BANNER_IMAGES[level]} resizeMode="contain" style={{ width: 76, height: 46 }} />
          </Animated.View>
        </View>
        <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={{ width: 45, height: 34, borderRadius: 10, backgroundColor: '#1D805F', borderWidth: 1, borderColor: '#75E0B5', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 }}>GO</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

function Brand({ small = false }) {
  const size = small ? 48 : 92;
  return (
    <View style={{ alignItems: 'center', marginBottom: small ? 8 : 24 }}>
      {!small && <View style={{
        width: 142, height: 142, borderRadius: 71, alignItems: 'center',
        justifyContent: 'center', marginBottom: 8,
        backgroundColor: 'rgba(147,102,255,0.09)',
        borderWidth: 1, borderColor: 'rgba(147,102,255,0.28)'
      }}>
        <View style={{ position: 'absolute', width: 122, height: 122,
          borderRadius: 61, borderWidth: 1, borderColor: 'rgba(67,220,197,0.34)' }} />
        <View style={{ position: 'absolute', width: 106, height: 106,
          borderRadius: 53, backgroundColor: 'rgba(147,102,255,0.16)' }} />
        <Image source={require('./assets/talkzy-icon.png')} style={{
          width: size, height: size, resizeMode: 'contain'
        }} />
        <View style={{ position: 'absolute', right: 12, top: 23, width: 10,
          height: 10, borderRadius: 5, backgroundColor: C.teal }} />
        <View style={{ position: 'absolute', left: 13, bottom: 25, width: 7,
          height: 7, borderRadius: 4, backgroundColor: C.pink }} />
      </View>}
      {small && <Image source={require('./assets/talkzy-icon.png')} style={{
        width: size, height: size, resizeMode: 'contain'
      }} />}
      <Text style={{ color: C.text, fontSize: small ? 21 : 32,
        fontWeight: '900', letterSpacing: small ? 3 : 5, marginTop: small ? 5 : 0 }}>
        TALKZY
      </Text>
      {!small && <>
        <Text style={{ color: C.teal, marginTop: 8, fontSize: 10,
          fontWeight: '900', letterSpacing: 2.4 }}>YOUR VOICE. YOUR PEOPLE.</Text>
        <Text style={{ color: C.muted, marginTop: 7, fontSize: 13 }}>
          Talk. Connect. Belong.
        </Text>
      </>}
    </View>
  );
}

function Button({
  title,
  onPress,
  secondary = false,
  danger = false,
  disabled = false
}) {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      style={{
        backgroundColor: secondary ? C.panel2 : danger ? '#482238' : C.accent,
        borderWidth: 1,
        borderColor: secondary ? '#354365' : danger ? '#8D3B60' : '#B69AFF',
        paddingVertical: 15, paddingHorizontal: 16, borderRadius: 16,
        alignItems: 'center', justifyContent: 'center', marginTop: 11,
        opacity: disabled ? 0.48 : 1,
        shadowColor: secondary ? 'transparent' : C.accent,
        shadowOpacity: secondary ? 0 : 0.28, shadowRadius: 12,
        shadowOffset: { width: 0, height: 5 }, elevation: secondary ? 0 : 4
      }}
    >
      <Text
        style={{
          color: C.text, fontWeight: '900', fontSize: 14, letterSpacing: 0.45
        }}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType
}) {
  return (
    <View style={{ marginTop: 14 }}>
      <Text style={{ color: C.teal, marginBottom: 8, fontSize: 10,
        fontWeight: '900', letterSpacing: 1.25 }}>
        {label}
      </Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#7885A7"
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize="none"
        style={{
          backgroundColor: '#0C1225', color: C.text,
          borderWidth: 1, borderColor: '#303D60', borderRadius: 15,
          paddingHorizontal: 16, paddingVertical: 15, fontSize: 14
        }}
      />
    </View>
  );
}

function Card({ children, style = {} }) {
  return (
    <View
      style={{
        backgroundColor: C.panel, borderWidth: 1, borderColor: '#263252',
        borderRadius: 21, padding: 17, marginBottom: 14,
        shadowColor: '#000000', shadowOpacity: 0.18, shadowRadius: 12,
        shadowOffset: { width: 0, height: 5 }, elevation: 2, ...style
      }}
    >
      {children}
    </View>
  );
}

function Heading({ children }) {
  return (
    <Text
      style={{
        color: C.text, fontSize: 25, fontWeight: '900',
        letterSpacing: -0.55, marginBottom: 9
      }}
    >
      {children}
    </Text>
  );
}

function SectionTitle({ children }) {
  return (
    <Text
      style={{
        color: C.text, fontSize: 16, fontWeight: '900',
        letterSpacing: 0.25, marginTop: 22, marginBottom: 12
      }}
    >
      {children}
    </Text>
  );
}

function Chip({ title, active, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        backgroundColor: active ? 'rgba(147,102,255,0.22)' : '#121A30',
        paddingHorizontal: 17, paddingVertical: 11, borderRadius: 15,
        marginRight: 8, borderWidth: 1,
        borderColor: active ? C.accent : '#2A3655',
        shadowColor: active ? C.accent : 'transparent',
        shadowOpacity: active ? 0.22 : 0, shadowRadius: 8, elevation: active ? 2 : 0
      }}
    >
      <Text style={{ color: active ? '#D7C7FF' : C.muted,
        fontWeight: '900', fontSize: 12, letterSpacing: 0.25 }}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

function ComingSoon({ title, description }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
      <Text style={{ fontSize: 32, marginBottom: 10 }}>✨</Text>

      <Text
        style={{
          color: C.text,
          fontSize: 17,
          fontWeight: '900'
        }}
      >
        {title}
      </Text>

      <Text
        style={{
          color: C.muted,
          textAlign: 'center',
          marginTop: 8,
          lineHeight: 21
        }}
      >
        {description}
      </Text>

      <Text
        style={{
          color: C.gold,
          fontWeight: '800',
          marginTop: 12
        }}
      >
        COMING SOON
      </Text>
    </Card>
  );
          }

const ROOM_GAME_OPTIONS = [
  { name: 'Ludo', art: 'ludo' },
  { name: 'Carrom', art: 'carrom' },
  { name: 'Playcards – Breez', art: 'breez' },
  { name: 'UNO', art: 'uno' },
  { name: 'Monster Crush', art: 'monster' },
  { name: 'Truth and Dare', art: 'truth' },
  { name: 'Snakes and Ladders', art: 'snake' },
  { name: 'Jackaroo', art: 'jackaroo' },
  { name: 'Brainstorm', art: 'brain' },
  { name: '29', art: 'twentynine' }
];

function RoyalGameArtwork({ art }) {
  const gold = '#E8C477';
  const pale = '#F6E7C4';
  const gem = (color, size = 12) => (
    <View style={{ width: size, height: size, backgroundColor: color, borderWidth: 1, borderColor: '#F7DFA5', borderRadius: 3, transform: [{ rotate: '45deg' }], margin: 3 }} />
  );
  if (art === 'ludo') return (
    <View style={{ width: 48, height: 48, borderWidth: 2, borderColor: gold, borderRadius: 10, backgroundColor: '#21182B', padding: 6, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', alignItems: 'center' }}>
      {['#D94B58', '#4E91D6', '#55B879', '#E6B94F'].map((color, i) => <View key={i} style={{ width: 12, height: 12, borderRadius: 7, backgroundColor: color, borderWidth: 1.5, borderColor: '#F8E4B2' }} />)}
      <View style={{ position: 'absolute', width: 15, height: 15, backgroundColor: '#F1E2C1', borderRadius: 4, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: gold }}><Text style={{ color: '#261B2D', fontSize: 10, fontWeight: '900' }}>✦</Text></View>
    </View>
  );
  if (art === 'carrom') return (
    <View style={{ width: 50, height: 50, borderRadius: 9, borderWidth: 2, borderColor: gold, backgroundColor: '#3A2419', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 35, height: 35, borderRadius: 18, borderWidth: 1, borderColor: '#D6A85B', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 14, height: 14, borderRadius: 8, backgroundColor: '#E8C477', borderWidth: 2, borderColor: '#FFF0C7' }} />
        <View style={{ position: 'absolute', top: 3, left: 5, width: 7, height: 7, borderRadius: 5, backgroundColor: '#171018', borderWidth: 1, borderColor: gold }} />
        <View style={{ position: 'absolute', bottom: 3, right: 5, width: 7, height: 7, borderRadius: 5, backgroundColor: '#171018', borderWidth: 1, borderColor: gold }} />
      </View>
    </View>
  );
  if (art === 'breez') return (
    <View style={{ width: 52, height: 50, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 27, height: 39, borderRadius: 5, backgroundColor: '#D9C39A', borderWidth: 1.5, borderColor: gold, transform: [{ rotate: '-17deg' }], left: 4, top: 6 }} />
      <View style={{ position: 'absolute', width: 27, height: 39, borderRadius: 5, backgroundColor: '#F4E9D2', borderWidth: 1.5, borderColor: gold, transform: [{ rotate: '15deg' }], right: 4, top: 6 }} />
      <View style={{ width: 27, height: 39, borderRadius: 5, backgroundColor: '#21172C', borderWidth: 1.5, borderColor: '#F1D38C', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: gold, fontSize: 17, fontWeight: '900' }}>A</Text><Text style={{ color: '#D9B76D', fontSize: 13 }}>♠</Text>
      </View>
    </View>
  );
  if (art === 'uno') return (
    <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: gold, backgroundColor: '#21172C', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', top: 6, left: 17 }}>{gem('#D94B58', 10)}</View>
      <View style={{ position: 'absolute', top: 17, right: 5 }}>{gem('#4E91D6', 10)}</View>
      <View style={{ position: 'absolute', bottom: 6, left: 17 }}>{gem('#55B879', 10)}</View>
      <View style={{ position: 'absolute', top: 17, left: 5 }}>{gem('#E6B94F', 10)}</View>
      <Text style={{ color: gold, fontSize: 13, fontWeight: '900' }}>✦</Text>
    </View>
  );
  if (art === 'monster') return (
    <View style={{ width: 49, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', top: 1, left: 7, width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 3, borderBottomWidth: 15, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: gold, transform: [{ rotate: '-22deg' }] }} />
      <View style={{ position: 'absolute', top: 1, right: 7, width: 0, height: 0, borderLeftWidth: 3, borderRightWidth: 8, borderBottomWidth: 15, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: gold, transform: [{ rotate: '22deg' }] }} />
      <View style={{ width: 40, height: 38, borderRadius: 15, backgroundColor: '#4B2A62', borderWidth: 2, borderColor: gold, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 9 }}><View style={{ width: 7, height: 9, borderRadius: 5, backgroundColor: '#F4E8C9' }} /><View style={{ width: 7, height: 9, borderRadius: 5, backgroundColor: '#F4E8C9' }} /></View>
        <View style={{ width: 15, height: 4, borderBottomWidth: 2, borderColor: '#F4E8C9', borderRadius: 8, marginTop: 5 }} />
      </View>
    </View>
  );
  if (art === 'truth') return (
    <View style={{ width: 49, height: 49, borderRadius: 25, borderWidth: 3, borderColor: gold, backgroundColor: '#302044', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 37, height: 37, borderRadius: 20, borderWidth: 1, borderColor: '#A9844D' }} />
      <Text style={{ color: pale, fontSize: 24, fontWeight: '900' }}>?</Text><Text style={{ position: 'absolute', bottom: 1, right: 5, color: gold, fontSize: 12 }}>✦</Text>
    </View>
  );
  if (art === 'snake') return (
    <View style={{ width: 52, height: 50, borderRadius: 9, borderWidth: 2, borderColor: gold, backgroundColor: '#21172C', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: 12, top: 8, width: 22, height: 33, borderLeftWidth: 3, borderRightWidth: 3, borderColor: '#D9B66D', justifyContent: 'space-evenly' }}>
        {[0,1,2,3].map(i => <View key={i} style={{ height: 2, backgroundColor: '#D9B66D' }} />)}
      </View>
      <Text style={{ color: '#6FC18B', fontSize: 27, fontWeight: '900', textShadowColor: '#D9B66D', textShadowRadius: 5 }}>S</Text>
    </View>
  );
  if (art === 'jackaroo') return (
    <View style={{ width: 52, height: 50, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 40, height: 40, borderRadius: 9, backgroundColor: '#1E1828', borderWidth: 2, borderColor: gold, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: pale, fontSize: 18, fontWeight: '900' }}>♠</Text>
        <View style={{ position: 'absolute', top: 4, left: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: '#D94B58' }} />
        <View style={{ position: 'absolute', top: 4, right: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: '#4E91D6' }} />
        <View style={{ position: 'absolute', bottom: 4, left: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: '#55B879' }} />
        <View style={{ position: 'absolute', bottom: 4, right: 5, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E6B94F' }} />
      </View>
    </View>
  );
  if (art === 'brain') return (
    <View style={{ width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: gold, backgroundColor: '#302044', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#E7C477', fontSize: 28, fontWeight: '900' }}>Ψ</Text>
      <Text style={{ position: 'absolute', top: 1, right: 5, color: pale, fontSize: 12 }}>✦</Text>
    </View>
  );
  return (
    <View style={{ width: 52, height: 50, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 30, height: 41, borderRadius: 5, backgroundColor: '#E8D8B8', borderWidth: 1.5, borderColor: gold, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#25182E', fontSize: 10, fontWeight: '900' }}>29</Text><Text style={{ color: '#9B3443', fontSize: 17 }}>♥</Text>
      </View>
      <Text style={{ position: 'absolute', right: 1, bottom: 1, color: gold, fontSize: 16 }}>♠</Text>
    </View>
  );
}

const RoomSettingCard = ({ icon, title, subtitle, children, animateIcon = false }) => {
  const iconMotion = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!animateIcon) return undefined;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(iconMotion, { toValue: 1, duration: 105, useNativeDriver: true }),
      Animated.timing(iconMotion, { toValue: -1, duration: 105, useNativeDriver: true }),
      Animated.timing(iconMotion, { toValue: 1, duration: 105, useNativeDriver: true }),
      Animated.timing(iconMotion, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.delay(650)
    ]));
    loop.start();
    return () => loop.stop();
  }, [animateIcon, iconMotion]);
  const iconRotate = iconMotion.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  const iconScale = iconMotion.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.04, 1.12, 1.04] });
  return (
    <View style={{ backgroundColor: '#121B2C', borderRadius: 18, borderWidth: 1, borderColor: '#273650', padding: 16, marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: children ? 14 : 0 }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: '#28234B', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <Animated.View style={animateIcon ? { transform: [{ rotate: iconRotate }, { scale: iconScale }] } : undefined}>
            <Text style={{ fontSize: animateIcon ? 25 : 20, lineHeight: animateIcon ? 29 : 24 }}>{icon}</Text>
          </Animated.View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.text, fontSize: 15, fontWeight: '900' }}>{title}</Text>
          {!!subtitle && <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{subtitle}</Text>}
        </View>
      </View>
      {children}
    </View>
  );
};

const RoomSettingRow = ({ icon, title, hint, onPress }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderTopWidth: 1, borderTopColor: '#26334A' }}>
    <Text style={{ width: 30, fontSize: 17 }}>{icon}</Text>
    <View style={{ flex: 1 }}>
      <Text style={{ color: C.text, fontWeight: '700', fontSize: 13 }}>{title}</Text>
      {!!hint && <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{hint}</Text>}
    </View>
    <Text style={{ color: C.muted, fontSize: 21 }}>›</Text>
  </TouchableOpacity>
);

const RoomApprovalRow = ({ title, subtitle, value, onChange }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#26334A' }}>
    <View style={{ flex: 1, paddingRight: 10 }}>
      <Text style={{ color: C.text, fontSize: 13, fontWeight: '800' }}>{title}</Text>
      <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{subtitle}</Text>
    </View>
    <View style={{ flexDirection: 'row', backgroundColor: '#0A1020', borderRadius: 10, padding: 3, borderWidth: 1, borderColor: C.line }}>
      {[true, false].map(option => (
        <TouchableOpacity key={String(option)} onPress={() => onChange(option)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: value === option ? (option ? '#246B58' : '#633448') : 'transparent' }}>
          <Text style={{ color: C.text, fontSize: 11, fontWeight: '900' }}>{option ? 'YES' : 'NO'}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
);

export default function App() {
  const roomRocketLaunchPlayer = useAudioPlayer(require('./assets/rocket_launch.wav'));
  const giftShortcutShake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const shakeLoop = Animated.loop(Animated.sequence([
      Animated.timing(giftShortcutShake, { toValue: 1, duration: 110, useNativeDriver: true }),
      Animated.timing(giftShortcutShake, { toValue: -1, duration: 110, useNativeDriver: true }),
      Animated.timing(giftShortcutShake, { toValue: 1, duration: 110, useNativeDriver: true }),
      Animated.timing(giftShortcutShake, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.delay(650)
    ]));
    shakeLoop.start();
    return () => shakeLoop.stop();
  }, [giftShortcutShake]);
  // ---------------------------------
  // MAIN APP STATES
  // ---------------------------------

  const [session, setSession] = useState(null);
  const [selectedGameRoomFilter, setSelectedGameRoomFilter] = useState('All');
  const [gameRoomLobbies, setGameRoomLobbies] = useState([]);
  const [gameRoomLobbiesLoading, setGameRoomLobbiesLoading] = useState(false);
  const [profile, setProfile] = useState(null);

  const profileLoadRef = useRef(null);
  const activeAuthUserIdRef = useRef(null);
  const authStateVersionRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [screen, setScreen] = useState('login');
 const [selectedOfficialEvent, setSelectedOfficialEvent] = useState(null);
 const [showHotEventsPopup, setShowHotEventsPopup] = useState(false);
 const [eventFrontReturnScreen, setEventFrontReturnScreen] = useState('roomInterior');
 const [activeEventSection, setActiveEventSection] = useState('rank');
 const [eventInfoPopup, setEventInfoPopup] = useState(null);
 const [eventCountdown, setEventCountdown] = useState({
  days: '00',
  hours: '00',
  minutes: '00',
  seconds: '00'
});
  const [popularReturnScreen, setPopularReturnScreen] = useState('main');
  const [activeTab, setActiveTab] = useState('Room');
  const [roomSettingsType, setRoomSettingsType] = useState('public');
const [roomSettingsPassword, setRoomSettingsPassword] = useState('');
 const [showRoomSettingsPasswordPopup, setShowRoomSettingsPasswordPopup] = useState(false);
const [roomSettingName, setRoomSettingName] = useState('');
const [roomSettingAnnouncement, setRoomSettingAnnouncement] = useState('');
const [roomSettingDp, setRoomSettingDp] = useState(null);
const [touristsOnMic, setTouristsOnMic] = useState(true);
const [touristsSendText, setTouristsSendText] = useState(true);
const [touristsSendPic, setTouristsSendPic] = useState(false);
const [roomGameStartPermissions, setRoomGameStartPermissions] = useState({"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"});
const [roomGamePermissionPopup, setRoomGamePermissionPopup] = useState(null);

const [roomSettingSaving, setRoomSettingSaving] = useState(false);
const [roomSettingsSubpage, setRoomSettingsSubpage] = useState(null);
const [roomSettingsAdminMode, setRoomSettingsAdminMode] = useState(false);
const [roomSettingsReturnScreen, setRoomSettingsReturnScreen] = useState('main');
const [roomSettingsReturnToRoomInfo, setRoomSettingsReturnToRoomInfo] = useState(false);
const [roomSettingAdmins, setRoomSettingAdmins] = useState([]);
const [roomSettingKicked, setRoomSettingKicked] = useState([]);
const [roomSettingMembers, setRoomSettingMembers] = useState([]);
const [roomActivities, setRoomActivities] = useState([]);
const [roomRewardsPage, setRoomRewardsPage] = useState('coins');
const [roomActivityDetailsVisible, setRoomActivityDetailsVisible] = useState(false);
const [roomActivityDetails, setRoomActivityDetails] = useState(null);
const [roomActivityDetailsLoading, setRoomActivityDetailsLoading] = useState(false);
const [roomActivityDetailsData, setRoomActivityDetailsData] = useState(null);
const [loadingRoomActivities, setLoadingRoomActivities] = useState(false);
const [showRoomActivityComposer, setShowRoomActivityComposer] = useState(false);
const [roomActivityTitle, setRoomActivityTitle] = useState('');
const [roomActivityDescription, setRoomActivityDescription] = useState('');
const [roomActivityPoster, setRoomActivityPoster] = useState(null);
const [roomActivitySaving, setRoomActivitySaving] = useState(false);
const [roomActivityStartsAt, setRoomActivityStartsAt] = useState('');
const [roomActivityEndsAt, setRoomActivityEndsAt] = useState('');
const [roomActivityEditingId, setRoomActivityEditingId] = useState(null);
const [roomActivityInviteIds, setRoomActivityInviteIds] = useState([]);
const [roomActivityInviteSaving, setRoomActivityInviteSaving] = useState(false);
const [roomActivityGift, setRoomActivityGift] = useState('Rose');
const [roomActivityGiftQuantity, setRoomActivityGiftQuantity] = useState('1');




  // ---------------------------------
  // LOGIN / SIGNUP STATES
  // ---------------------------------

  const [authMode, setAuthMode] = useState('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // ---------------------------------
  // PROFILE STATES
  // ---------------------------------

  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState('Male');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [showDobCalendar, setShowDobCalendar] = useState(false);
  const [dobCalendarMonth, setDobCalendarMonth] = useState(() => {
    const existing = dateOfBirth ? new Date(dateOfBirth + 'T00:00:00') : new Date();
    return Number.isNaN(existing.getTime()) ? new Date() : new Date(existing.getFullYear(), existing.getMonth(), 1);
  });
  const [country, setCountry] = useState('India');
  const [language, setLanguage] = useState('English');
const [bio, setBio] = useState('');
  const [avatarUri, setAvatarUri] = useState(null);
  const [backgroundUri, setBackgroundUri] = useState(null);
  const [mePage, setMePage] = useState('home');
  const [publicProfileUser, setPublicProfileUser] = useState(null);
  const [publicProfileTab, setPublicProfileTab] = useState('Profile');
  const [meDetail, setMeDetail] = useState('');
  const [personalSignature, setPersonalSignature] = useState(profile?.bio || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [broadcastDisplay, setBroadcastDisplay] = useState(false);
  const [micMedalDisplay, setMicMedalDisplay] = useState('VIP');
  const [privacyMode, setPrivacyMode] = useState(false);
  const [profileEditField, setProfileEditField] = useState(null);
  const [profileEditValue, setProfileEditValue] = useState('');
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    let active = true;
    const key = 'talkzy:me-settings:' + userId;
    AsyncStorage.getItem(key).then(raw => {
      if (!active || !raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.broadcastDisplay === 'boolean') setBroadcastDisplay(saved.broadcastDisplay);
      if (typeof saved.privacyMode === 'boolean') setPrivacyMode(saved.privacyMode);
      if (['VIP','SVIP','Off'].includes(saved.micMedalDisplay)) setMicMedalDisplay(saved.micMedalDisplay);
    }).catch(error => console.log('Me settings load failed:', error?.message));
    return () => { active = false; };
  }, [session?.user?.id]);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    const settings = { broadcastDisplay, privacyMode, micMedalDisplay };
    AsyncStorage.setItem('talkzy:me-settings:' + userId, JSON.stringify(settings))
      .catch(error => console.log('Me settings save failed:', error?.message));
  }, [session?.user?.id, broadcastDisplay, privacyMode, micMedalDisplay]);



  // ---------------------------------
  // ROOM STATES
  // ---------------------------------

  const [roomTab, setRoomTab] = useState('Mine');
 const [officialEvents, setOfficialEvents] = useState([]);
const [loadingOfficialEvents, setLoadingOfficialEvents] = useState(false);
 const [eventDraft, setEventDraft] = useState({
  event_name: '',
  poster_uri: null,
  background_uri: null,
  border_uri: null,
  duration: '7_days',
  start_at: '',
  rules: '',
  gifts: [
    { name: '', coin_value: '', image_uri: null },
    { name: '', coin_value: '', image_uri: null },
    { name: '', coin_value: '', image_uri: null }
  ],
  top_rewards: [
    { description: '' },
    { description: '' },
    { description: '' }
  ],
  milestones: []
});
 
 const [showEventPreview, setShowEventPreview] = useState(false);
  const [popularPage, setPopularPage] = useState('main');
  const [mineTab, setMineTab] = useState('Recent');
  const [popularRoomFilter, setPopularRoomFilter] = useState('Hot');
  const [discoverActivityCategory, setDiscoverActivityCategory] = useState('All');
  const [showRoomSearch, setShowRoomSearch] = useState(false);
  const [roomSearchType, setRoomSearchType] = useState('Room');
  const [roomSearchQuery, setRoomSearchQuery] = useState('');
  const [roomSearchHistory, setRoomSearchHistory] = useState([]);
  const [roomSearchResults, setRoomSearchResults] = useState([]);
  const [roomUserSearchResults, setRoomUserSearchResults] = useState([]);
  const [suggestedRoomUsers, setSuggestedRoomUsers] = useState([]);
  const [roomSearchLoading, setRoomSearchLoading] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
 
const [selectedCountry, setSelectedCountry] = useState(null);
const [showCountryRooms, setShowCountryRooms] = useState(false);
const [showCountryRegion, setShowCountryRegion] = useState(false);
 const [countryRoomsFromRegion, setCountryRoomsFromRegion] = useState(false);
         
  // COMMUNITY ACTIVITY STATES
const [showMySubscription, setShowMySubscription] = useState(false);
const [showCreateRoomActivity, setShowCreateRoomActivity] = useState(false);
const [subscriptionTab, setSubscriptionTab] = useState('My Subscription');
const [activityWelcomeMessage, setActivityWelcomeMessage] = useState('');
const [activityGuestTalkzyIds, setActivityGuestTalkzyIds] = useState('');
const [communityActivities, setCommunityActivities] = useState([]);
const [loadingCommunityActivities, setLoadingCommunityActivities] = useState(false);
const [creatingCommunityActivity, setCreatingCommunityActivity] = useState(false);
const [showActivityDiscover, setShowActivityDiscover] = useState(false);

// Keep the Activity hub open while its content is active. Dismiss it only
// when the user navigates away from the main Room area to another app screen.
useEffect(() => {
  if (screen !== 'main' || activeTab !== 'Room') {
    setShowMySubscription(false);
    setShowActivityDiscover(false);
  }
}, [activeTab, screen]);

 
const [activityTitle, setActivityTitle] = useState('');
const [activityDescription, setActivityDescription] = useState('');
const [activitySelectedRoom, setActivitySelectedRoom] = useState(null);
const [activityPoster, setActivityPoster] = useState(null);
 const [showPosterOptions, setShowPosterOptions] = useState(false);
 const [showPosterTemplates, setShowPosterTemplates] = useState(false);
const [showPosterEditor, setShowPosterEditor] = useState(false);
 const [activityPosterTemplate, setActivityPosterTemplate] = useState(null);
 
const [activityDate, setActivityDate] = useState('');
const [activityStartTime, setActivityStartTime] = useState('');
const [activityDuration, setActivityDuration] = useState('2');
const [showActivityDatePicker, setShowActivityDatePicker] = useState(false);
const [showActivityTimePicker, setShowActivityTimePicker] = useState(false);
 
 
  const [hotEventIndex, setHotEventIndex] = useState(0);
const hotEventsScrollRef = useRef(null);
const roomHotEventsScrollRef = useRef(null);
const popularBannerScrollRef = useRef(null);
const [discoverBigWins, setDiscoverBigWins] = useState([]);
  const [discoverActivityFilter, setDiscoverActivityFilter] = useState('All');

  useEffect(() => {
    if (roomTab !== 'Popular' || officialEvents.length < 2) return undefined;
    const timer = setInterval(() => {
      setHotEventIndex(current => {
        const next = (current + 1) % Math.min(officialEvents.length, 8);
        popularBannerScrollRef.current?.scrollTo({ x: next * Dimensions.get('window').width, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [roomTab, officialEvents.length]);


  const [rooms, setRooms] = useState([]);
 const [roomDetailsVisible, setRoomDetailsVisible] = useState(false);
const [roomDetailsTab, setRoomDetailsTab] = useState('Information');
const [roomDetails, setRoomDetails] = useState(null);
const [roomRelationship, setRoomRelationship] = useState({ isOwner: false, isMember: false, isAdmin: false, isFollowing: false });
const [roomRelationshipLoading, setRoomRelationshipLoading] = useState(false);
const [roomActionLoading, setRoomActionLoading] = useState(false);
const [memberSearch, setMemberSearch] = useState('');
 const [roomDetailMembers, setRoomDetailMembers] = useState([]);
 const [loadingRoomDetailMembers, setLoadingRoomDetailMembers] = useState(false);
  const [joinedRooms, setJoinedRooms] = useState([]);
  const [followedRooms, setFollowedRooms] = useState([]);
  const [mineRoomsRefreshing, setMineRoomsRefreshing] = useState(false);
  const [recentRooms, setRecentRooms] = useState([]);
  const [myRooms, setMyRooms] = useState([]);
  const [hasEverCreatedRoom, setHasEverCreatedRoom] = useState(false);

  useEffect(() => {
    let active = true;
    const loadRecentRooms = async () => {
      if (!session?.user?.id) { setRecentRooms([]); return; }
      try {
        const saved = await AsyncStorage.getItem(`talkzy-recent-rooms:${session.user.id}`);
        const parsed = saved ? JSON.parse(saved) : [];
        if (active) setRecentRooms((Array.isArray(parsed) ? parsed.filter(room => room?.id) : []).sort((a, b) => (Date.parse(b.last_visited_at || '') || 0) - (Date.parse(a.last_visited_at || '') || 0)));
      } catch (error) {
        console.log('Recent rooms load error:', error?.message || error);
        if (active) setRecentRooms([]);
      }
    };
    loadRecentRooms();
    return () => { active = false; };
  }, [session?.user?.id]);

  useEffect(() => {
    let active = true;
    if (!session?.user?.id) { setRoomSearchHistory([]); return undefined; }
    AsyncStorage.getItem(`talkzy-room-search-history:${session.user.id}`)
      .then(raw => { const parsed = raw ? JSON.parse(raw) : []; if (active) setRoomSearchHistory(Array.isArray(parsed) ? parsed.slice(0, 12) : []); })
      .catch(error => console.log('Room search history:', error?.message || error));
    return () => { active = false; };
  }, [session?.user?.id]);

  const [roomCreationEligibilityLoaded, setRoomCreationEligibilityLoaded] = useState(false);
  const [roomLoadError, setRoomLoadError] = useState('');

  const [roomName, setRoomName] = useState('');
  const [roomDescription, setRoomDescription] = useState('');

  const [roomType, setRoomType] = useState('public');
  const [roomPassword, setRoomPassword] = useState('');
  const [showCreateRoomPasswordPopup, setShowCreateRoomPasswordPopup] = useState(false);

  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [pendingGameEntryName, setPendingGameEntryName] = useState(null);
  const [gameToOpenInRoom, setGameToOpenInRoom] = useState(null);
  const [roomDpUri, setRoomDpUri] = useState(null);
const [roomDpUploading, setRoomDpUploading] = useState(false);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const selectedRoomIdRef = useRef(null);
  const [roomTrophyDisplay, setRoomTrophyDisplay] = useState(0);
  const [showRoomTrophyPopup, setShowRoomTrophyPopup] = useState(false);
  const [roomTrophyPeriod, setRoomTrophyPeriod] = useState('daily');
  const [roomTrophyLeaderboard, setRoomTrophyLeaderboard] = useState([]);
  const [roomTrophyPeriodTotal, setRoomTrophyPeriodTotal] = useState(0);
  const [roomTrophyLeaderboardLoading, setRoomTrophyLeaderboardLoading] = useState(false);
  const [roomTrophyLeaderboardError, setRoomTrophyLeaderboardError] = useState('');


  useEffect(() => {
    if (!selectedRoom?.id || screen !== 'roomInterior') return undefined;
    let active = true;
    api('/api/rooms/' + selectedRoom.id + '/level').then(levelState => {
      if (active && levelState) setSelectedRoom(previous => previous?.id === selectedRoom.id ? { ...previous, ...levelState } : previous);
    }).catch(error => console.log('Room level expiry:', error.message));
    const channel = supabase.channel('room-level-header-' + selectedRoom.id)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'talkzy_rooms', filter: 'id=eq.' + selectedRoom.id }, payload => {
        if (active && payload.new) setSelectedRoom(previous => previous?.id === payload.new.id ? { ...previous, ...payload.new } : previous);
      }).subscribe();
    return () => { active = false; supabase.removeChannel(channel); };
  }, [selectedRoom?.id, screen]);

  useEffect(() => {
    if (!showRoomTrophyPopup || !selectedRoom?.id) return undefined;
    let active = true;
    setRoomTrophyLeaderboardLoading(true);
    setRoomTrophyLeaderboardError('');
    api('/api/rooms/' + selectedRoom.id + '/trophy-leaderboard?period=' + roomTrophyPeriod)
      .then(result => {
        if (!active) return;
        setRoomTrophyLeaderboard(Array.isArray(result?.leaderboard) ? result.leaderboard : []);
        setRoomTrophyPeriodTotal(Number(result?.total || 0));
      })
      .catch(error => {
        if (active) {
          setRoomTrophyLeaderboard([]);
          setRoomTrophyPeriodTotal(0);
          setRoomTrophyLeaderboardError(error.message || 'Could not load sender rankings.');
        }
      })
      .finally(() => { if (active) setRoomTrophyLeaderboardLoading(false); });
    return () => { active = false; };
  }, [showRoomTrophyPopup, selectedRoom?.id, roomTrophyPeriod]);

  // Keep the room-header trophy amount connected to the room's current gift tally.
  useEffect(() => {
    if (!selectedRoom?.id || screen !== 'roomInterior') {
      setRoomTrophyDisplay(0);
      return undefined;
    }
    let active = true;
    const roomId = selectedRoom.id;
    const refreshRoomTrophy = () => {
      api('/api/rooms/' + roomId + '/coins')
        .then(summary => {
          if (active) setRoomTrophyDisplay(Number(summary?.roomTrophy || 0));
        })
        .catch(error => console.log('Room trophy header:', error.message));
    };
    refreshRoomTrophy();
    const refreshTimer = setInterval(refreshRoomTrophy, 15000);
    const channel = supabase.channel('room-trophy-header-' + roomId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'talkzy_room_gift_transactions', filter: 'room_id=eq.' + roomId }, refreshRoomTrophy)
      .subscribe();
    return () => {
      active = false;
      clearInterval(refreshTimer);
      supabase.removeChannel(channel);
    };
  }, [selectedRoom?.id, screen]);

  useEffect(() => {
  if (screen !== 'roomInterior' || !selectedRoom?.id) return;
  setRoomGameStartPermissions({"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"});
  let cancelled = false;
  api(`/api/rooms/${selectedRoom.id}/game-permissions`).then(result => {
    if (!cancelled) setRoomGameStartPermissions({ ...{"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"}, ...(result.game_start_permissions || {}) });
  }).catch(error => console.log('Room game permissions:', error.message));
  return () => { cancelled = true; };
}, [screen, selectedRoom?.id]);
  selectedRoomIdRef.current = selectedRoom?.id || null;
  const roomDetailsIdRef = useRef(null);
  roomDetailsIdRef.current = roomDetails?.id || null;
  const activeUserIdRef = useRef(null);
  activeUserIdRef.current = session?.user?.id || null;
  const roomDetailsLoadVersionRef = useRef(0);
  const roomActivityLoadVersionRef = useRef(0);
  const roomSettingsLoadVersionRef = useRef(0);
  const [worldLuckyBagNotification, setWorldLuckyBagNotification] = useState(null);
const [worldLuckyBagQueue, setWorldLuckyBagQueue] = useState([]);
const [rocketLaunchNotification, setRocketLaunchNotification] = useState(null);
const [rocketLaunchQueue, setRocketLaunchQueue] = useState([]);
const [greedyWinNotification, setGreedyWinNotification] = useState(null);
const [greedyWinQueue, setGreedyWinQueue] = useState([]);
const greedyWinSeenRef = useRef(new Set());
const greedyWinActiveRef = useRef(false);
greedyWinActiveRef.current = !!greedyWinNotification;
const rocketLaunchSeenRef = useRef(new Set());
 const [isRoomMinimized, setIsRoomMinimized] = useState(false);
 const [miniRoomPosition, setMiniRoomPosition] = useState(() => {
   const { width, height } = Dimensions.get('window');
   return {
     x: Math.max(8, width - 68),
     y: Math.max(72, height - 220)
   };
 });
 const miniRoomDragStart = useRef({ x: 0, y: 0 });
 const miniRoomPositionRef = useRef(miniRoomPosition);
 miniRoomPositionRef.current = miniRoomPosition;
 const miniRoomPanResponder = useRef(PanResponder.create({
   onStartShouldSetPanResponder: () => false,
   onMoveShouldSetPanResponder: (_, gesture) =>
     Math.abs(gesture.dx) > 4 || Math.abs(gesture.dy) > 4,
   onPanResponderGrant: () => {
     miniRoomDragStart.current = miniRoomPositionRef.current;
   },
   onPanResponderMove: (_, gesture) => {
     const { width, height } = Dimensions.get('window');
     const maxX = Math.max(0, width - 60);
     const maxY = Math.max(72, height - 60 - 120);
     setMiniRoomPosition({
       x: Math.max(0, Math.min(maxX, miniRoomDragStart.current.x + gesture.dx)),
       y: Math.max(72, Math.min(maxY, miniRoomDragStart.current.y + gesture.dy))
     });
   },
   onPanResponderRelease: () => {
     const { width } = Dimensions.get('window');
     setMiniRoomPosition(current => ({
       ...current,
       x: current.x + 30 < width / 2 ? 8 : Math.max(8, width - 68)
     }));
   }
 })).current;
 const [showRoomMenu, setShowRoomMenu] = useState(false);
 const [isOnMic, setIsOnMic] = useState(false);
 const [myMicSeat, setMyMicSeat] = useState(null);
 const [isMicMuted, setIsMicMuted] = useState(false);
 const [showMicEmojiPicker, setShowMicEmojiPicker] = useState(false);
 const [showMicChatPopup, setShowMicChatPopup] = useState(false);
 const [showRoomChatComposer, setShowRoomChatComposer] = useState(false);
 const roomChatInputRef = useRef(null);
 const roomChatKeyboardShownRef = useRef(false);
 useEffect(() => {
   const keyboardShown = Keyboard.addListener('keyboardDidShow', () => {
     roomChatKeyboardShownRef.current = true;
   });
   const keyboardHidden = Keyboard.addListener('keyboardDidHide', () => {
     // Android can emit keyboardDidHide while the Modal is mounting.
     // Ignore that initial event; only close after this composer actually showed the keyboard.
     if (showRoomChatComposer && roomChatKeyboardShownRef.current) {
       roomChatKeyboardShownRef.current = false;
       setShowRoomChatComposer(false);
       setShowRoomChatActionMenu(false);
     }
   });
   return () => {
     keyboardShown.remove();
     keyboardHidden.remove();
   };
 }, [showRoomChatComposer]);
 const [showRoomChatActionMenu, setShowRoomChatActionMenu] = useState(false);
 const [isRoomChatMinimized, setIsRoomChatMinimized] = useState(false);
 const [roomReactions, setRoomReactions] = useState([]);
 const roomReactionChannelRef = useRef(null);
 const [micGame, setMicGame] = useState(null);
 const [micCount, setMicCount] = useState(8);
const [micSeats, setMicSeats] = useState([]);
const [micControls, setMicControls] = useState([]);
const [showMicControlPopup, setShowMicControlPopup] = useState(false);
const [micControlSeat, setMicControlSeat] = useState(null);
const [roomPresence, setRoomPresence] = useState([]);
const [roomPresenceLoading, setRoomPresenceLoading] = useState(false);
const [showRoomUsers, setShowRoomUsers] = useState(false);
const micSeatLoadVersionRef = useRef(0);
const micSeatActionVersionRef = useRef(0);
const micSeatActionInFlightRef = useRef(0);
const micSeatActionWaitersRef = useRef([]);

function beginMicSeatAction() {
  micSeatActionInFlightRef.current += 1;
}

function endMicSeatAction() {
  micSeatActionInFlightRef.current = Math.max(0, micSeatActionInFlightRef.current - 1);
  if (micSeatActionInFlightRef.current === 0) {
    micSeatActionWaitersRef.current.splice(0).forEach(resolve => resolve());
  }
}

function waitForMicSeatActions() {
  if (micSeatActionInFlightRef.current === 0) return Promise.resolve();
  return new Promise(resolve => micSeatActionWaitersRef.current.push(resolve));
}
const roomLeaveCleanupRef = useRef({});
const roomExitInProgressRef = useRef({});
const roomChatLocalCutoffRef = useRef({});
const roomChatActiveRoomIdRef = useRef(null);
const roomChatLoadVersionRef = useRef(0);
const worldLuckyBagSeenRef = useRef(new Set());
 const [showMicCountPicker, setShowMicCountPicker] = useState(false);
 const [micLayout, setMicLayout] = useState('eight');
 const MIC_LAYOUTS = {
 seven:{count:7,label:'7 Mics',rows:[[1,2],[3,4,5,6,7]]}, eight:{count:8,label:'8 Mics',rows:[[1,2,3,4],[5,6,7,8]]},
 ten_couple:{count:10,label:'10 Mics · Couple',rows:[[1,2],[3,4,5,6],[7,8,9,10]]}, ten_standard:{count:10,label:'10 Mics · Standard',rows:[[1,2,3,4,5],[6,7,8,9,10]]},
 eleven:{count:11,label:'11 Mics',rows:[[1],[2,3,4,5,6],[7,8,9,10,11]]}, twelve:{count:12,label:'12 Mics',rows:[[1,2],[3,4,5,6,7],[8,9,10,11,12]]},
 fourteen:{count:14,label:'14 Mics',rows:[[1,2],[3,4,5,6],[7,8,9,10],[11,12,13,14]]},
 seventeen:{count:17,label:'17 Mics',rows:[[1,2],[3,4,5,6,7],[8,9,10,11,12],[13,14,15,16,17]]}
 };

 
async function loadRoomMicSeats(roomId) {
  const requestUserId = activeAuthUserIdRef.current;
  if (!roomId || roomChatActiveRoomIdRef.current !== roomId || !requestUserId) return;

  const requestVersion = ++micSeatLoadVersionRef.current;
  const isCurrentRequest = () =>
    requestVersion === micSeatLoadVersionRef.current &&
    roomChatActiveRoomIdRef.current === roomId &&
    activeAuthUserIdRef.current === requestUserId;

  try {
    const result = await api(`/api/rooms/${roomId}/mic-seats`);

    // Ignore responses from an exited room, an old account, or an older seat request.
    if (!isCurrentRequest()) return;

    setMicCount(result.micCount || 8);
    setMicLayout(result.micLayout || 'eight');
    setMicSeats(result.seats || []);
    setMicControls(result.micControls || []);

    const myUserId = requestUserId;

    const mySeat = (result.seats || []).find(
      seat => seat.user_id === myUserId
    );

    if (mySeat) {
      setIsOnMic(true);
      setMyMicSeat(mySeat.seat_number);
      setIsMicMuted(!!mySeat.is_muted);
    } else {
      setIsOnMic(false);
      setMyMicSeat(null);
      setIsMicMuted(false);
    }
  } catch (error) {
    if (isCurrentRequest()) {
      console.log(
        'Microphone seats loading error:',
        error.message
      );
    }
  }
}

async function loadRoomPresence(roomId, showLoader = false) {
  const requestUserId = activeAuthUserIdRef.current;
  if (!roomId || selectedRoomIdRef.current !== roomId || !requestUserId) return;
  const isCurrentRequest = () =>
    selectedRoomIdRef.current === roomId &&
    activeAuthUserIdRef.current === requestUserId;
  if (showLoader) setRoomPresenceLoading(true);
  try {
    const result = await api(`/api/rooms/${roomId}/presence`);
    if (isCurrentRequest()) setRoomPresence(Array.isArray(result.users) ? result.users : []);
  } catch (error) {
    if (isCurrentRequest()) console.log('Room presence loading error:', error.message);
  } finally {
    if (showLoader && isCurrentRequest()) setRoomPresenceLoading(false);
  }
}

// WORLD LUCKY BAG BROADCAST RECEIVER (sender integration will publish on this channel)
useEffect(() => {
  if (!session?.user?.id) return;
  const notificationUserId = session.user.id;
  const channel = supabase.channel('talkzy-world-lucky-bag-notifications')
    .on('broadcast', { event: 'world_lucky_bag' }, ({ payload }) => {
      const bagId = String(payload?.id || '');
      if (!bagId || worldLuckyBagSeenRef.current.has(bagId)) return;
      worldLuckyBagSeenRef.current.add(bagId);
      (async () => {
        try {
          const { data: bag, error } = await supabase.from('talkzy_lucky_bags')
            .select('id,sender_id,room_id,scope,status,expires_at,total_coins')
            .eq('id', bagId).maybeSingle();
          if (error || !bag || bag.scope !== 'world' || bag.status !== 'active' ||
              new Date(bag.expires_at).getTime() <= Date.now() ||
              bag.sender_id === notificationUserId ||
              (payload.roomId && payload.roomId !== bag.room_id) ||
              activeAuthUserIdRef.current !== notificationUserId) {
            worldLuckyBagSeenRef.current.delete(bagId);
            return;
          }
          const { data: sender } = await supabase.from('talkzy_profiles')
            .select('display_name,avatar_url').eq('id', bag.sender_id).maybeSingle();
          if (activeAuthUserIdRef.current !== notificationUserId) {
            worldLuckyBagSeenRef.current.delete(bagId);
            return;
          }
          const cachedRoom = [rooms, joinedRooms, followedRooms, myRooms]
            .flat().find(item => item?.id === bag.room_id) || null;
          const roomFromPayload = payload.room?.id === bag.room_id ? payload.room : null;
          const nextNotification = {
            id: bag.id,
            senderName: sender?.display_name || 'TALKZY User',
            senderAvatarUrl: sender?.avatar_url || null,
            coinAmount: Number(bag.total_coins || 0),
            roomNumber: cachedRoom?.room_talkzy_id || cachedRoom?.room_name || roomFromPayload?.room_talkzy_id || roomFromPayload?.room_name || 'Room',
            roomId: bag.room_id,
            room: cachedRoom || roomFromPayload
          };
          setWorldLuckyBagNotification(current => {
            if (!current && !greedyWinActiveRef.current) return nextNotification;
            setWorldLuckyBagQueue(queue => queue.length < 20 ? [...queue, nextNotification] : queue);
            return current;
          });
        } catch (validationError) {
          worldLuckyBagSeenRef.current.delete(bagId);
          console.log('World Lucky Bag notification validation:', validationError.message);
        }
      })();
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}, [session?.user?.id, rooms, joinedRooms, followedRooms, myRooms]);

// Promote World Lucky Bag notices that arrived while a Greedy banner was active.
useEffect(() => {
  if (greedyWinNotification || worldLuckyBagNotification || !worldLuckyBagQueue.length) return;
  setWorldLuckyBagNotification(worldLuckyBagQueue[0]);
  setWorldLuckyBagQueue(queue => queue.slice(1));
}, [greedyWinNotification?.id, worldLuckyBagNotification?.id, worldLuckyBagQueue.length]);

// Rotate queued World Lucky Bag notices instead of overlapping them.
useEffect(() => {
  if (!worldLuckyBagNotification || greedyWinNotification) return;
  const timer=setTimeout(() => {
    setWorldLuckyBagQueue(queue => {
      if (queue.length) {
        setWorldLuckyBagNotification(queue[0]);
        return queue.slice(1);
      }
      setWorldLuckyBagNotification(null);
      return queue;
    });
  }, 12000);
  return () => clearTimeout(timer);
}, [worldLuckyBagNotification?.id, greedyWinNotification?.id]);

// WORLD ROCKET LAUNCH BROADCAST: every signed-in user sees the same room launch.
useEffect(() => {
  if (!session?.user?.id) return undefined;
  let active = true;
  const enqueueLaunch = row => {
    if (!active || !row?.launch_id || rocketLaunchSeenRef.current.has(row.launch_id)) return;
    rocketLaunchSeenRef.current.add(row.launch_id);
    const roomNumber = String(row.room_talkzy_id || '').replace(/\D/g, '');
    if (!roomNumber || !row.room_id) return;
    const notification = {
      id: row.launch_id,
      level: Number(row.level || 1),
      senderName: row.sender_name || 'TALKZY User',
      senderAvatarUrl: row.sender_avatar_url || null,
      roomNumber,
      room: {
        id: row.room_id,
        owner_id: row.owner_id,
        room_name: row.room_name || 'Room',
        room_talkzy_id: roomNumber,
        room_type: row.room_type || 'public',
        status: row.room_status || 'active',
        room_dp_url: row.room_dp_url || null,
        country_name: row.country_name || '',
        description: row.description || ''
      }
    };
    setRocketLaunchQueue(queue => queue.length < 20 ? [...queue, notification] : queue);
  };
  const channel = supabase.channel('talkzy-world-rocket-launches')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'talkzy_world_rocket_launches' }, payload => enqueueLaunch(payload?.new))
    .subscribe();
  supabase.from('talkzy_world_rocket_launches')
    .select('launch_id,room_id,level,sender_name,sender_avatar_url,room_talkzy_id,room_name,room_type,room_status,room_dp_url,owner_id,country_name,description,created_at')
    .gte('created_at', new Date(Date.now() - 4000).toISOString())
    .order('created_at', { ascending: true })
    .limit(20)
    .then(({ data, error }) => {
      if (error) {
        console.log('Recent world Rocket launches:', error.message);
        return;
      }
      (data || []).forEach(enqueueLaunch);
    });
  return () => {
    active = false;
    supabase.removeChannel(channel);
  };
}, [session?.user?.id]);

// Promote queued launches without overlapping state updates.
useEffect(() => {
  if (greedyWinNotification || rocketLaunchNotification || !rocketLaunchQueue.length) return;
  setRocketLaunchNotification(rocketLaunchQueue[0]);
  setRocketLaunchQueue(queue => queue.slice(1));
}, [greedyWinNotification?.id, rocketLaunchNotification?.id, rocketLaunchQueue.length]);

// Each banner remains visible at the top for five seconds before the next queued launch appears.
useEffect(() => {
  if (!rocketLaunchNotification || greedyWinNotification) return undefined;
  const timer = setTimeout(() => setRocketLaunchNotification(null), 5100);
  return () => clearTimeout(timer);
}, [rocketLaunchNotification?.id, greedyWinNotification?.id]);

// Global live feed for Greedy wins strictly above 40 million coins.
useEffect(() => {
  if (!session?.user?.id) return undefined;
  let active = true;
  const enqueueWin = row => {
    if (!active || !row?.id || greedyWinSeenRef.current.has(row.id)) return;
    if (Number(row.win_amount || 0) <= 40000000) return;
    if (row.created_at && new Date(row.created_at).getTime() < Date.now() - 5000) return;
    greedyWinSeenRef.current.add(row.id);
    if (greedyWinSeenRef.current.size > 500) {
      greedyWinSeenRef.current = new Set([...greedyWinSeenRef.current].slice(-250));
    }
    const notification = {
      id: row.id,
      winnerName: row.winner_name || 'TALKZY User',
      winnerAvatarUrl: row.winner_avatar_url || null,
      gameKey: row.game_key,
      gameName: row.game_name || 'Greedy Game',
      gameSymbol: row.game_symbol || '🎰',
      winAmount: Number(row.win_amount || 0)
    };
    setGreedyWinQueue(queue => queue.length < 30 ? [...queue, notification] : queue);
  };
  const channel = supabase.channel('talkzy-global-greedy-big-wins')
    .on('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'talkzy_greedy_win_announcements'
    }, payload => enqueueWin(payload?.new))
    .subscribe();
  supabase.from('talkzy_greedy_win_announcements')
    .select('id,winner_name,winner_avatar_url,game_key,game_name,game_symbol,win_amount,created_at')
    .gte('created_at', new Date(Date.now() - 5000).toISOString())
    .order('created_at', { ascending: true })
    .limit(30)
    .then(({ data, error }) => {
      if (error) {
        console.log('Recent Greedy big wins:', error.message);
        return;
      }
      (data || []).forEach(enqueueWin);
    });
  return () => {
    active = false;
    supabase.removeChannel(channel);
  };
}, [session?.user?.id]);

// Queue Greedy notices behind other active global banners; never overlap them.
useEffect(() => {
  if (greedyWinNotification || worldLuckyBagNotification || rocketLaunchNotification || worldLuckyBagQueue.length || rocketLaunchQueue.length || !greedyWinQueue.length) return;
  setGreedyWinNotification(greedyWinQueue[0]);
  setGreedyWinQueue(queue => queue.slice(1));
}, [
  greedyWinNotification?.id,
  greedyWinQueue.length,
  worldLuckyBagNotification?.id,
  rocketLaunchNotification?.id,
  worldLuckyBagQueue.length,
  rocketLaunchQueue.length
]);

// Each Greedy big-win banner is visible for exactly two seconds.
useEffect(() => {
  if (!greedyWinNotification || worldLuckyBagNotification || rocketLaunchNotification) return undefined;
  const timer = setTimeout(() => setGreedyWinNotification(null), 2000);
  return () => clearTimeout(timer);
}, [greedyWinNotification?.id, worldLuckyBagNotification?.id, rocketLaunchNotification?.id]);

// // APP-WIDE ANDROID BACK: mirror each screen's Back/Close behaviour.
// Native Modal components continue to use their own onRequestClose handlers.
// The shared YouTube player is intentionally excluded: Android Back must not
// invoke its main Close action.
useEffect(() => {
  const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
    // First dismiss the topmost open popup/panel. Only a subsequent Back
    // press may open the room Minimize / Exit menu.
    if (showRoomTools) { setShowRoomTools(false); return true; }
    if (showSpecialEffectSettings) { setShowSpecialEffectSettings(false); return true; }
    if (showRoomChatComposer) {
      Keyboard.dismiss();
      setShowRoomChatComposer(false);
      setShowRoomChatActionMenu(false);
      return true;
    }
    if (showRoomChatActionMenu) { setShowRoomChatActionMenu(false); return true; }
    if (showRoomShortcutsPage) { setShowRoomShortcutsPage(false); return true; }
    if (showRocketRush) { setShowRocketRush(false); return true; }
    if (showThreePatti) { setShowThreePatti(false); return true; }
    if (showGreedyMenu) { setShowGreedyMenu(false); return true; }
    if (showDivineJackpot) { setShowDivineJackpot(false); return true; }
    if (showRoyal77) { setShowRoyal77(false); return true; }
    if (showRubyJackpot) { setShowRubyJackpot(false); return true; }
    if (showBillionaire9) { setShowBillionaire9(false); return true; }
    if (showLuckyElephant) { setShowLuckyElephant(false); return true; }
    if (showRoyalFruitCrown) { setShowRoyalFruitCrown(false); return true; }
    if (showMicEmojiPicker) { setShowMicEmojiPicker(false); return true; }
    if (showMicControlPopup) { setShowMicControlPopup(false); return true; }
    if (showRoomUsers) { setShowRoomUsers(false); return true; }
    if (showMicCountPicker) { setShowMicCountPicker(false); return true; }
    if (selectedRoomChatUser) { setSelectedRoomChatUser(null); return true; }
    if (showRoomSystemNotifications) { setShowRoomSystemNotifications(false); return true; }
    if (showRoomOfficialNotifications) { setShowRoomOfficialNotifications(false); return true; }
    if (showRoomMessageMenu) { setShowRoomMessageMenu(false); return true; }
    if (showRoomInfo) { setShowRoomInfo(false); return true; }
    if (showRoomGiftQuantityOptions) { setShowRoomGiftQuantityOptions(false); return true; }
    if (showRoomGiftPanel) { setShowRoomGiftPanel(false); return true; }
    if (showRoomGamePanel) { setShowRoomGamePanel(false); return true; }
    if (showRocketPanel) { setShowRocketPanel(false); return true; }
    if (showRoomThemeMenu) { setShowRoomThemeMenu(false); return true; }
    if (showLuckyBagOpenPopup) { setShowLuckyBagOpenPopup(false); return true; }
    if (showLuckyBagPopup) { setShowLuckyBagPopup(false); return true; }
    if (showHotEventsPopup) { setShowHotEventsPopup(false); return true; }
    if (showJoinPassword) { setShowJoinPassword(false); return true; }
    if (roomDetailsVisible) { setRoomDetailsVisible(false); return true; }
    if (showRoomMenu) { setShowRoomMenu(false); return true; }
    if (showMicChatPopup) { setShowMicChatPopup(false); return true; }
    if (showYoutubeVolumePopup) { setShowYoutubeVolumePopup(false); return true; }
    if (showYoutubeQueuePopup) { setShowYoutubeQueuePopup(false); return true; }
    if (showYoutubePicker) { setShowYoutubePicker(false); return true; }
    if (showYoutubePanel) { setShowYoutubePanel(false); return true; }
    if (showMusicPanel) { setShowMusicPanel(false); return true; }
    if (showRoomActivityComposer) { setShowRoomActivityComposer(false); return true; }
    if (showEventPreview) { setShowEventPreview(false); return true; }
    if (showCountryRooms) { setShowCountryRooms(false); return true; }
    if (showCountryRegion) { setShowCountryRegion(false); return true; }
    if (showMySubscription) { setShowMySubscription(false); return true; }
    if (showCreateRoomActivity) { setShowCreateRoomActivity(false); return true; }
    if (showPosterOptions) { setShowPosterOptions(false); return true; }
    if (showPosterTemplates) { setShowPosterTemplates(false); return true; }
    if (showPosterEditor) { setShowPosterEditor(false); return true; }
    if (showCreateRoomPasswordPopup) { setShowCreateRoomPasswordPopup(false); return true; }
    if (showCreateRoom) { setShowCreateRoom(false); return true; }
    if (eventInfoPopup) { setEventInfoPopup(null); return true; }

    if (selectedRoom?.id && screen === 'roomInterior') {
      // Android system Back opens the room's Minimize / Exit menu.
      // Do not route it to the separate chat-options menu.
      setShowRoomMenu(true);
      return true;
    }

    // Profile navigation: Android Back mirrors the visible profile-page Back controls.
    if (screen === 'main' && activeTab === 'Me' && publicProfileUser) {
      setPublicProfileUser(null);
      return true;
    }
    if (screen === 'main' && activeTab === 'Me' && mePage !== 'home') {
      setMePage('home');
      return true;
    }

    if (['walletGold', 'walletDiamond', 'walletHistory', 'walletRecharge'].includes(screen)) { setScreen('wallet'); return true; }
    if (screen === 'wallet') { returnFromWalletPage(); return true; }

    // Full-page flows: mirror their visible Back navigation.
    if (screen === 'eventDetail') {
      setScreen('eventFront');
      return true;
    }
    if (screen === 'eventFront') {
      setScreen(eventFrontReturnScreen || 'roomInterior');
      return true;
    }
    if (screen === 'eventManagement') {
      setScreen('eventManagementList');
      return true;
    }
    if (screen === 'eventManagementList' || screen === 'hotRooms' || screen === 'newRooms' || screen === 'createRoom') {
      setScreen('main');
      return true;
    }
    if (screen === 'roomCoins' || screen === 'roomSupport') { setScreen('roomSettings'); return true; }
    if (screen === 'roomSettings') {
      returnFromRoomSettings();
      return true;
    }
    if (screen !== 'main' && screen !== 'login' && screen !== 'roomInterior') {
      setScreen('main');
      return true;
    }
    if (screen === 'main' && activeTab !== 'Room') {
      setActiveTab('Room');
      return true;
    }
    return false;
  });
  return () => subscription.remove();
}, [
  selectedRoom?.id, screen, eventFrontReturnScreen, roomSettingsReturnScreen, activeTab, greedyWalletReturnGame, walletReturnScreen,
  roomSettingsReturnToRoomInfo, publicProfileUser, mePage, showRoomTools, showSpecialEffectSettings, showRocketRush, showRoomChatComposer, showRoomChatActionMenu,
  showMicCountPicker, showRoomMessageMenu, showRoomInfo, showRoomGiftQuantityOptions,
  showRoomGiftPanel, showRoomGamePanel, showRocketPanel,
  showRoomThemeMenu, showLuckyBagPopup, showHotEventsPopup, showJoinPassword,
  roomDetailsVisible, showRoomMenu, showMicChatPopup, showYoutubeVolumePopup,
  showYoutubeQueuePopup, showYoutubePicker, showYoutubePanel, showMusicPanel,
  showRoomActivityComposer, showEventPreview, showCountryRooms, showCountryRegion,
  showMySubscription, showCreateRoomActivity, showPosterOptions, showPosterTemplates,
  showPosterEditor, showCreateRoomPasswordPopup, showCreateRoom, eventInfoPopup
]);

// REALTIME MICROPHONE SEAT SYNC
useEffect(() => {
  if (!selectedRoom?.id) return;

  const roomId = selectedRoom.id;

  const channel = supabase
    .channel(`room-mic-sync-${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'talkzy_room_mic_seats',
        filter: `room_id=eq.${roomId}`
      },
      () => loadRoomMicSeats(roomId)
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'talkzy_rooms',
        filter: `id=eq.${roomId}`
      },
      payload => {
        if (payload?.new?.status && payload.new.status !== 'active') {
          if (selectedRoom?.id === roomId && !roomExitInProgressRef.current[roomId]) {
            exitCurrentRoom();
            Alert.alert('Room Closed', 'The Main Owner has closed this room.');
          }
          return;
        }
        loadRoomMicSeats(roomId);
      }
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_room_mic_controls', filter: `room_id=eq.${roomId}` }, () => loadRoomMicSeats(roomId))
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, [selectedRoom?.id]);

// REALTIME ROOM APPROVAL SETTING SYNC
useEffect(() => {
  if (!selectedRoom?.id) return;
  const roomId = selectedRoom.id;
  let active = true;
  const loadApproval = async () => {
    const { data, error } = await supabase.from('talkzy_room_settings')
      .select('tourists_on_mic, tourists_send_text, tourists_send_pic')
      .eq('room_id', roomId).maybeSingle();
    if (!active || error || !data) return;
    setTouristsOnMic(data.tourists_on_mic);
    setTouristsSendText(data.tourists_send_text);
    setTouristsSendPic(data.tourists_send_pic);
  };
  loadApproval();
  const channel = supabase.channel(`room-approval-sync-${roomId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_room_settings', filter: `room_id=eq.${roomId}` }, loadApproval)
    .subscribe();
  return () => { active = false; supabase.removeChannel(channel); };
}, [selectedRoom?.id]);

// ROOM-WIDE MIC REACTIONS: ephemeral broadcast, visible to everyone in this room.
function displayRoomReaction(payload) {
  if (!payload?.userId || !payload?.emoji) return;
  const reaction = {
    ...payload,
    id: payload.reactionId || `${payload.userId}-${Date.now()}`,
    progress: new Animated.Value(0)
  };
  setRoomReactions(current => [...current.filter(item => item.userId !== reaction.userId), reaction]);
  Animated.timing(reaction.progress, { toValue: 1, duration: 3000, useNativeDriver: true }).start();
  setTimeout(() => setRoomReactions(current => current.filter(item => item.id !== reaction.id)), 3000);
}

useEffect(() => {
  if (!selectedRoom?.id) {
    roomReactionChannelRef.current = null;
    setRoomReactions([]);
    return;
  }
  const channel = supabase.channel(`room-mic-reactions-${selectedRoom.id}`);
  channel.on('broadcast', { event: 'mic_reaction' }, ({ payload }) => {
    if (payload?.roomId === selectedRoom.id) displayRoomReaction(payload);
  }).subscribe(status => {
    if (status === 'SUBSCRIBED') roomReactionChannelRef.current = channel;
    if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
      if (roomReactionChannelRef.current === channel) roomReactionChannelRef.current = null;
    }
  });
  return () => {
    if (roomReactionChannelRef.current === channel) roomReactionChannelRef.current = null;
    setRoomReactions([]);
    supabase.removeChannel(channel);
  };
}, [selectedRoom?.id]);

useEffect(() => {
  if (!isOnMic) {
    setShowMicEmojiPicker(false);
    setShowMicChatPopup(false);
  }
}, [isOnMic]);

async function sendRoomReaction(reaction) {
  if (!isOnMic || !selectedRoom?.id || !session?.user?.id) return;
  const payload = {
    roomId: selectedRoom.id,
    reactionId: `${session.user.id}-${Date.now()}`,
    userId: session.user.id,
    displayName: profile?.display_name || displayName || 'TALKZY User',
    avatarUrl: profile?.avatar_url || avatarUri || null,
    emoji: reaction.emoji,
    label: reaction.label || null,
    direction: reaction.direction || null
  };
  displayRoomReaction(payload);
  try {
    const channel = roomReactionChannelRef.current;
    if (channel) await channel.send({ type: 'broadcast', event: 'mic_reaction', payload });
  } catch (error) {
    console.log('Mic reaction broadcast error:', error?.message || error);
  }
  setShowMicEmojiPicker(false);
}

// ROOM CHAT REALTIME UPDATES
useEffect(() => {
  if (!selectedRoom?.id) return;
  const roomId = selectedRoom.id;
  const channel = supabase.channel(`room-chat-sync-${roomId}`)
    .on('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'talkzy_room_messages', filter: `room_id=eq.${roomId}`
    }, () => loadRoomMessages(roomId))
    .on('postgres_changes', {
      event: 'DELETE', schema: 'public', table: 'talkzy_room_messages', filter: `room_id=eq.${roomId}`
    }, payload => {
      const deletedId = payload?.old?.id;
      if (deletedId) setRoomChatMessages(prev => prev.filter(item => item.id !== deletedId));
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}, [selectedRoom?.id]);

// Keep live room presence current for members, owners, admins and tourists.
useEffect(() => {
  if (!selectedRoom?.id) {
    setRoomPresence([]);
    return;
  }
  const roomId = selectedRoom.id;
  setRoomPresence([]);
  let active = true;
  const refresh = async () => {
    try {
      await api(`/api/rooms/${roomId}/presence/ping`, { method: 'POST' });
      if (active) await loadRoomPresence(roomId);
    } catch (error) {
      if (active && selectedRoom?.id === roomId && /room is closed/i.test(error?.message || '') && !roomExitInProgressRef.current[roomId]) {
        exitCurrentRoom();
        Alert.alert('Room Closed', 'The Main Owner has closed this room.');
        return;
      }
      console.log('Room presence refresh:', error.message);
    }
  };
  refresh();
  const interval = setInterval(refresh, 20000);
  return () => {
    active = false;
    clearInterval(interval);
  };
}, [selectedRoom?.id]);

useEffect(() => {
  if (!selectedRoom?.id) return;
  let active = true;
  const refreshYoutube = async () => {
    try {
      const result = await api(`/api/rooms/${selectedRoom.id}/youtube`);
      if (!active) return;
      const state = result.state || { video_id: null, queue: [], is_playing: false, current_time_seconds: 0 };
      setYoutubeState(previous => {
        const unchanged =
          previous?.video_id === state.video_id &&
          previous?.is_playing === state.is_playing &&
          previous?.current_time_seconds === state.current_time_seconds &&
          previous?.updated_at === state.updated_at &&
          JSON.stringify(previous?.queue || []) === JSON.stringify(state.queue || []);
        return unchanged ? previous : state;
      });
      if (state.updated_at && state.updated_at !== youtubeLastUpdateRef.current) {
        youtubeLastUpdateRef.current = state.updated_at;
        if (state.video_id) {
          
          const videoChanged = youtubeLoadedVideoRef.current !== state.video_id;
          const js = videoChanged
            ? `window.talkzyLoad && window.talkzyLoad('${state.video_id}', ${Number(state.current_time_seconds || 0)}, ${state.is_playing ? 'true' : 'false'});`
            : `window.talkzySync && window.talkzySync(${Number(state.current_time_seconds || 0)}, ${state.is_playing ? 'true' : 'false'});`;
          youtubeWebViewRef.current?.injectJavaScript(js + 'true;');
          youtubeLoadedVideoRef.current = state.video_id;
        } else {
          setShowYoutubePanel(false);
          youtubeLoadedVideoRef.current = null;
        }
      }
    } catch (error) {
      console.log('YouTube state refresh:', error.message);
    }
  };
  refreshYoutube();
  const interval = setInterval(refreshYoutube, 5000);
  return () => { active = false; clearInterval(interval); };
}, [selectedRoom?.id]);

const [isRoomSpeakerOn, setIsRoomSpeakerOn] = useState(true);
const [isRoomBellOn, setIsRoomBellOn] = useState(true);
const [showRoomMessageMenu, setShowRoomMessageMenu] = useState(false);
const [showRoomSystemNotifications, setShowRoomSystemNotifications] = useState(false);
const [showRoomTools, setShowRoomTools] = useState(false);
const [showSpecialEffectSettings, setShowSpecialEffectSettings] = useState(false);
const [enterRoomEffectEnabled, setEnterRoomEffectEnabled] = useState(false);
const [giftEffectEnabled, setGiftEffectEnabled] = useState(false);
const [giftBannerEnabled, setGiftBannerEnabled] = useState(false);
const [giftBannerPreferenceLoaded, setGiftBannerPreferenceLoaded] = useState(false);

useEffect(() => {
  const userId = session?.user?.id;
  let active = true;
  setGiftBannerPreferenceLoaded(false);
  if (!userId) {
    setGiftBannerEnabled(false);
    setGiftBannerPreferenceLoaded(true);
    return undefined;
  }
  supabase.from('talkzy_user_effect_preferences')
    .select('gift_banner_enabled')
    .eq('user_id', userId)
    .maybeSingle()
    .then(({ data, error }) => {
      if (!active) return;
      if (error) {
        console.warn('Could not load gift banner preference:', error.message);
      } else {
        setGiftBannerEnabled(Boolean(data?.gift_banner_enabled));
      }
      setGiftBannerPreferenceLoaded(true);
    });
  return () => { active = false; };
}, [session?.user?.id]);

const handleGiftBannerToggle = async () => {
  if (!session?.user?.id || !giftBannerPreferenceLoaded) return;
  const nextValue = !giftBannerEnabled;
  setGiftBannerEnabled(nextValue);
  const { error } = await supabase.from('talkzy_user_effect_preferences').upsert({
    user_id: session.user.id,
    gift_banner_enabled: nextValue,
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id' });
  if (error) {
    setGiftBannerEnabled(!nextValue);
    Alert.alert('Gift banner setting', 'Could not save this setting. Please try again.');
    console.warn('Could not save gift banner preference:', error.message);
  }
};
const [showLuckyBagPopup, setShowLuckyBagPopup] = useState(false);
const [showLuckyBagOpenPopup, setShowLuckyBagOpenPopup] = useState(false);
const [selectedLuckyBag, setSelectedLuckyBag] = useState(null);
const [luckyBagTab, setLuckyBagTab] = useState('Room');
const [luckyBagCoins, setLuckyBagCoins] = useState(20000);
const [luckyBagQuantity, setLuckyBagQuantity] = useState(3);
const [luckyBagCustomCoins, setLuckyBagCustomCoins] = useState('500');
const [luckyBagHistoryView, setLuckyBagHistoryView] = useState(false);
const [walletBalance, setWalletBalance] = useState(0);
const [diamondBalance, setDiamondBalance] = useState(0);
const [luckyBagHistoryItems, setLuckyBagHistoryItems] = useState([]);
const [luckyBagHistoryLoading, setLuckyBagHistoryLoading] = useState(false);
const [luckyBagSending, setLuckyBagSending] = useState(false);
const [activeLuckyBags, setActiveLuckyBags] = useState([]);
const luckyBagAutoOpenedRef = useRef(new Set());
const [claimingLuckyBagId, setClaimingLuckyBagId] = useState(null);
const luckyBagPulse = useRef(new Animated.Value(1)).current;
useEffect(() => { const pulse = Animated.loop(Animated.sequence([Animated.timing(luckyBagPulse, { toValue: 1.06, duration: 850, useNativeDriver: true }), Animated.timing(luckyBagPulse, { toValue: 1, duration: 850, useNativeDriver: true })])); pulse.start(); return () => pulse.stop(); }, [luckyBagPulse]);
async function loadLuckyBagHistory() {
  const uid = session?.user?.id;
  if (!uid) return;
  const isCurrentUserRequest = () => activeAuthUserIdRef.current === uid;
  setLuckyBagHistoryLoading(true);
  try {
    const [{data:ledger,error:ledgerError},{data:sent,error:sentError},{data:claims,error:claimsError}] = await Promise.all([
      supabase.from('talkzy_coin_ledger').select('id,amount,balance_after,event_type,reference_id,note,created_at').eq('user_id',uid).order('created_at',{ascending:false}).limit(100),
      supabase.from('talkzy_lucky_bags').select('id,sender_id,room_id,scope,total_coins,remaining_coins,remaining_bags,status,created_at,expires_at').eq('sender_id',uid).order('created_at',{ascending:false}).limit(50),
      supabase.from('talkzy_lucky_bag_claims').select('id,bag_id,claimer_id,reward_coins,claimed_at').eq('claimer_id',uid).order('claimed_at',{ascending:false}).limit(50)
    ]);
    if(ledgerError) throw ledgerError;
    if(sentError) throw sentError;
    if(claimsError) throw claimsError;
    if (!isCurrentUserRequest()) return;
    const sentBagIds=(sent||[]).map(x=>x.id);
    let sentClaims=[];
    if(sentBagIds.length) {
      const {data,error}=await supabase.from('talkzy_lucky_bag_claims').select('bag_id,claimer_id,reward_coins,claimed_at').in('bag_id',sentBagIds).order('claimed_at',{ascending:false});
      if(error) throw error;
      sentClaims=data||[];
      if (!isCurrentUserRequest()) return;
    }
    const bagIds=[...new Set([...(sent||[]).map(x=>x.id),...(claims||[]).map(x=>x.bag_id)])];
    let bagDetails=[];
    if(bagIds.length) {
      const {data,error}=await supabase.from('talkzy_lucky_bags').select('id,sender_id,room_id,scope,total_coins,status,created_at').in('id',bagIds);
      if(error) throw error;
      bagDetails=data||[];
      if (!isCurrentUserRequest()) return;
    }
    const profileIds=[...new Set([...bagDetails.map(x=>x.sender_id),...sentClaims.map(x=>x.claimer_id)])];
    let names={};
    if(profileIds.length) {
      const {data,error}=await supabase.from('talkzy_profiles').select('id,display_name').in('id',profileIds);
      if(error) throw error;
      names=Object.fromEntries((data||[]).map(p=>[p.id,p.display_name||'TALKZY User']));
      if (!isCurrentUserRequest()) return;
    }
    const recipientNamesByBag={};
    sentClaims.forEach(claim => {
      (recipientNamesByBag[claim.bag_id] ||= []).push(names[claim.claimer_id]||'TALKZY User');
    });
    const bagMap=Object.fromEntries(bagDetails.map(b=>[b.id,{...b,recipientNames:recipientNamesByBag[b.id]||[]} ]));
    const events=[
      ...(ledger||[]).map(x=>({key:'ledger-'+x.id,type:x.event_type,amount:x.amount,created_at:x.created_at,note:x.note,reference_id:x.reference_id,balance_after:x.balance_after,bag:bagMap[x.reference_id],senderName:names[bagMap[x.reference_id]?.sender_id]||'TALKZY User'})),
    ];
    events.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
    if (isCurrentUserRequest()) setLuckyBagHistoryItems(events.slice(0,100));
  } catch(error) {
    if (isCurrentUserRequest()) Alert.alert('History unavailable',error?.message||'Please try again.');
  } finally {
    if (isCurrentUserRequest()) setLuckyBagHistoryLoading(false);
  }
}

async function refreshActiveLuckyBags() {
  const roomId = selectedRoom?.id;
  const userId = session?.user?.id;
  if (!userId || !roomId) { setActiveLuckyBags([]); return; }
  const isCurrentRequest = () => selectedRoomIdRef.current === roomId && activeUserIdRef.current === userId;
  try {
    const nowIso = new Date().toISOString();
    const { data: bags, error } = await supabase.from('talkzy_lucky_bags')
      .select('id,sender_id,room_id,scope,total_coins,remaining_coins,remaining_bags,expires_at,created_at')
      .eq('status','active').gt('expires_at',nowIso)
      .or('room_id.eq.' + roomId + ',scope.eq.world')
      .order('created_at',{ascending:false});
    if (error) throw error;
    if (!isCurrentRequest()) return;
    const list = bags || [];
    if (!list.length) { setActiveLuckyBags([]); return []; }
    const senderIds = [...new Set(list.map(b => b.sender_id))];
    const bagIds = list.map(b => b.id);
    const [{ data: profiles }, { data: claims }] = await Promise.all([
      supabase.from('talkzy_profiles').select('id,display_name').in('id',senderIds),
      supabase.from('talkzy_lucky_bag_claims').select('bag_id').eq('claimer_id',userId).in('bag_id',bagIds)
    ]);
    if (!isCurrentRequest()) return;
    const nameMap = new Map((profiles || []).map(p => [p.id,p.display_name]));
    const claimed = new Set((claims || []).map(x => x.bag_id));
    const nextBags = list.map(b => ({...b,senderName:nameMap.get(b.sender_id) || 'TALKZY User',alreadyClaimed:claimed.has(b.id)}));
    const unseenBag = nextBags.find(b => !luckyBagAutoOpenedRef.current.has(b.id) && !b.alreadyClaimed);
    setActiveLuckyBags(nextBags);
    if (unseenBag && !showLuckyBagOpenPopup) {
      luckyBagAutoOpenedRef.current.add(unseenBag.id);
      setSelectedLuckyBag(unseenBag);
      setShowLuckyBagOpenPopup(true);
    }
    return nextBags;
  } catch (error) {
    if (isCurrentRequest()) console.log('Lucky Bag refresh:',error.message);
  }
}

async function claimLuckyBag(bag) {
  if (!bag?.id || claimingLuckyBagId) return;
  if (bag.alreadyClaimed) return Alert.alert('Lucky Bag', 'You already opened this bag.');
  const requestUserId = activeAuthUserIdRef.current;
  if (!requestUserId) return;
  const isCurrentUserRequest = () => activeAuthUserIdRef.current === requestUserId;
  setClaimingLuckyBagId(bag.id);
  try {
    const {data,error}=await supabase.rpc('talkzy_lucky_bag_claim',{p_bag_id:bag.id});
    if(error) throw error;
    if (!isCurrentUserRequest()) return;
    if(data?.expired) {
      Alert.alert('Lucky Bag expired','Unclaimed coins are being refunded to the sender.');
      setShowLuckyBagOpenPopup(false);
      await refreshActiveLuckyBags();
    } else {
      setWalletBalance(Number(data?.balance ?? walletBalance));
      Alert.alert('Lucky Bag opened! 🎉','You received ' + Number(data?.reward_coins || 0).toLocaleString() + ' coins!');
      const refreshedBags = await refreshActiveLuckyBags();
      const nextBag = (refreshedBags || []).find(item => item.id !== bag.id && !item.alreadyClaimed);
      if (nextBag) {
        luckyBagAutoOpenedRef.current.add(nextBag.id);
        setSelectedLuckyBag(nextBag);
        setShowLuckyBagOpenPopup(true);
      } else {
        setShowLuckyBagOpenPopup(false);
      }
    }
  } catch(error) {
    if (isCurrentUserRequest()) {
      Alert.alert('Could not open Lucky Bag',error?.message || 'Please try again.');
      await refreshActiveLuckyBags();
    }
  } finally {
    if (isCurrentUserRequest()) setClaimingLuckyBagId(null);
  }
}

useEffect(() => {
  const roomId = screen === 'roomInterior' ? selectedRoom?.id : null;
  if (!roomId) { setRoomGiftActivities([]); return undefined; }
  let active = true;
  const channel = supabase.channel(`room-gift-feed-${roomId}`)
    .on('broadcast', { event: 'room_gift' }, ({ payload }) => {
      if (!active || !payload || payload.room_id !== roomId || !payload.id) return;
      setRoomGiftActivities(items => items.some(item => item.id === payload.id)
        ? items : [...items, payload].slice(-8));
    })
    .subscribe();
  roomGiftChannelRef.current = channel;
  return () => { active = false; if (roomGiftChannelRef.current === channel) roomGiftChannelRef.current = null; supabase.removeChannel(channel); };
}, [screen, selectedRoom?.id]);

useEffect(() => {
  const bannerUserId = session?.user?.id;
  if (!bannerUserId) { setGiftBannerCurrent(null); setGiftBannerQueue([]); return undefined; }
  const channel = supabase.channel('talkzy-gift-banner-feed-' + bannerUserId)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'talkzy_gift_banner_events' }, payload => {
      const event = payload?.new;
      if (!event?.id) return;
      setGiftBannerQueue(previous => previous.some(item => item.id === event.id) ? previous : [...previous, event]);
    }).subscribe();
  return () => { supabase.removeChannel(channel); };
}, [session?.user?.id]);

useEffect(() => {
  if (giftBannerCurrent || giftBannerQueue.length === 0) return undefined;
  const [next, ...remaining] = giftBannerQueue;
  setGiftBannerCurrent(next);
  setGiftBannerQueue(remaining);
  return undefined;
}, [giftBannerCurrent, giftBannerQueue]);

useEffect(() => {
  if (!giftBannerCurrent) return undefined;
  const timer = setTimeout(() => setGiftBannerCurrent(null), 4000);
  return () => clearTimeout(timer);
}, [giftBannerCurrent?.id]);

useEffect(() => {
  const walletUserId = session?.user?.id;
  let active = true;
  setWalletBalance(0);

  if (!walletUserId || typeof walletUserId !== 'string' || walletUserId === 'undefined') {
    setWalletBalance(0);
    return () => { active = false; };
  }

  async function refreshWallet() {
    if (!active || activeAuthUserIdRef.current !== walletUserId) return;
    const { data, error } = await supabase.from('talkzy_wallets')
      .select('balance').eq('user_id', walletUserId).maybeSingle();
    if (!active || activeAuthUserIdRef.current !== walletUserId) return;
    if (error) { console.log('Wallet balance load:', error.message); return; }
    setWalletBalance(Number(data?.balance || 0));
  }

  refreshWallet();
  const walletChannel = supabase.channel('talkzy-wallet-' + walletUserId)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'talkzy_wallets',
      filter: 'user_id=eq.' + walletUserId
    }, refreshWallet)
    .subscribe();

  return () => {
    active = false;
    supabase.removeChannel(walletChannel);
  };
}, [session?.user?.id]);

useEffect(() => {
  const walletUserId = session?.user?.id;
  let active = true;
  setDiamondBalance(0);
  if (!walletUserId || typeof walletUserId !== 'string') {
    setDiamondBalance(0);
    return () => { active = false; };
  }
  async function refreshDiamondWallet() {
    if (!active || activeAuthUserIdRef.current !== walletUserId) return;
    const { data, error } = await supabase.from('talkzy_diamond_wallets')
      .select('balance').eq('user_id', walletUserId).maybeSingle();
    if (!active || activeAuthUserIdRef.current !== walletUserId) return;
    if (error) { console.log('Diamond wallet balance load:', error.message); return; }
    setDiamondBalance(Number(data?.balance || 0));
  }
  refreshDiamondWallet();
  const diamondWalletChannel = supabase.channel('talkzy-diamond-wallet-' + walletUserId)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'talkzy_diamond_wallets',
      filter: 'user_id=eq.' + walletUserId
    }, refreshDiamondWallet)
    .subscribe();
  return () => {
    active = false;
    supabase.removeChannel(diamondWalletChannel);
  };
}, [session?.user?.id]);

useEffect(() => {
  if (screen !== 'roomInterior' || !selectedRoom?.id || !session?.user?.id) { setActiveLuckyBags([]); return; }
  refreshActiveLuckyBags();
  const channel=supabase.channel('lucky-bag-room-feed-' + selectedRoom.id)
    .on('postgres_changes',{event:'*',schema:'public',table:'talkzy_lucky_bags'},refreshActiveLuckyBags)
    .subscribe();
  const interval=setInterval(refreshActiveLuckyBags,5000);
  return () => { clearInterval(interval); supabase.removeChannel(channel); };
}, [screen,selectedRoom?.id,session?.user?.id]);

async function sendLuckyBag() {
  if (!session?.user?.id) return Alert.alert('Login required', 'Please sign in again.');
  if (!selectedRoom?.id) return Alert.alert('Room required', 'Enter a room before sending a Lucky Bag.');
  const amount = Math.floor(Number(luckyBagCoins));
  const quantity = Math.floor(Number(luckyBagQuantity));
  if (!Number.isFinite(amount) || amount < 1 || !Number.isFinite(quantity) || quantity < 1 || quantity > 100) {
    return Alert.alert('Invalid amount', 'Please choose a valid coin amount and bag quantity.');
  }
  const allowedCoins = luckyBagTab === 'Room' ? [20000,200000,400000,600000] : [1000000,2000000,4000000,6000000];
  const allowedQuantities = luckyBagTab === 'Room' ? [3,9,12,15] : [30,50,70,100];
  if (!allowedCoins.includes(amount) || !allowedQuantities.includes(quantity)) return Alert.alert('Invalid selection', 'Choose one of the available coin and quantity options.');
  const total = amount;
  if (total > walletBalance) return Alert.alert('Insufficient coins', 'Your balance is ' + walletBalance.toLocaleString() + ' coins. You need ' + total.toLocaleString() + ' coins.');
  const requestUserId = session.user.id;
  const requestRoom = selectedRoom;
  const requestScope = luckyBagTab.toLowerCase();
  const isCurrentUserRequest = () => activeAuthUserIdRef.current === requestUserId;
  setLuckyBagSending(true);
  try {
    const authToken = await appwriteCreateJwt();
    if (!authToken || activeAuthUserIdRef.current !== requestUserId) {
      throw new Error('Your login session has expired. Please sign in again.');
    }
    const rpcResponse = await fetch(`${API_BASE_URL}/api/rpc/talkzy_lucky_bag_send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_room_id: requestRoom.id,
        p_scope: requestScope,
        p_total_coins: amount,
        p_bag_count: quantity
      })
    });
    const rpcBody = await rpcResponse.json().catch(() => null);
    if (!rpcResponse.ok) {
      throw new Error(rpcBody?.message || rpcBody?.error_description || rpcBody?.hint || 'Lucky Bag request failed.');
    }
    const data = rpcBody;
    if (!isCurrentUserRequest()) return;
    setWalletBalance(Number(data?.balance ?? walletBalance - total));
    setShowLuckyBagPopup(false);
    luckyBagAutoOpenedRef.current.add(String(data?.bag_id || ''));
    const { data: createdBag, error: createdBagError } = await supabase.from('talkzy_lucky_bags').select('id,sender_id,room_id,scope,total_coins,remaining_coins,remaining_bags,expires_at,created_at').eq('id',data?.bag_id).maybeSingle();
    if (createdBagError) throw createdBagError;
    if (createdBag) { setSelectedLuckyBag({...createdBag,senderName:profile?.display_name || 'TALKZY User',alreadyClaimed:false}); setShowLuckyBagOpenPopup(true); }
    await refreshActiveLuckyBags();
    if (requestScope === 'world') {
      const tickerChannel = supabase.channel('talkzy-world-lucky-bag-notifications');
      tickerChannel.subscribe(status => {
        if (status === 'SUBSCRIBED') {
          tickerChannel.send({ type: 'broadcast', event: 'world_lucky_bag', payload: {
            id: data?.bag_id,
            senderName: profile?.display_name || 'TALKZY User',
            coinAmount: total,
            roomNumber: requestRoom.room_talkzy_id || requestRoom.room_name || 'Room',
            roomId: requestRoom.id,
            room: requestRoom
          }}).finally(() => supabase.removeChannel(tickerChannel));
        }
      });
    }
    Alert.alert('Lucky Bag sent! 🎉', total.toLocaleString() + ' coins deducted. Unclaimed coins will be refunded after 3 minutes.');
  } catch (error) {
    if (isCurrentUserRequest()) {
      Alert.alert('Could not send Lucky Bag', error?.message || 'Please try again.');
      const { data } = await supabase.from('talkzy_wallets').select('balance').eq('user_id', requestUserId).maybeSingle();
      if (isCurrentUserRequest() && data) setWalletBalance(Number(data.balance || 0));
    }
  } finally {
    if (isCurrentUserRequest()) setLuckyBagSending(false);
  }
}

const [showRoomThemeMenu, setShowRoomThemeMenu] = useState(false);
const [roomThemeTab, setRoomThemeTab] = useState('Theme');
const [roomThemePage, setRoomThemePage] = useState('catalog');
const [roomThemeDraftUri, setRoomThemeDraftUri] = useState(null);
const [roomThemeDuration, setRoomThemeDuration] = useState(7);
const [roomThemePreviewUri, setRoomThemePreviewUri] = useState(null);
const [roomThemeOwnItems, setRoomThemeOwnItems] = useState([]);
const [showYoutubePanel, setShowYoutubePanel] = useState(false);
const [showYoutubePicker, setShowYoutubePicker] = useState(false);
const [showYoutubeQueuePopup, setShowYoutubeQueuePopup] = useState(false);
const [showYoutubeVolumePopup, setShowYoutubeVolumePopup] = useState(false);
const [youtubePickedItem, setYoutubePickedItem] = useState(null);
const [showMusicPanel, setShowMusicPanel] = useState(false);
 const [musicMinimized, setMusicMinimized] = useState(false);
const [youtubeUrlInput, setYoutubeUrlInput] = useState('');
const [youtubeSearchQuery, setYoutubeSearchQuery] = useState('');
const [youtubeBrowseTab, setYoutubeBrowseTab] = useState('All');
const [youtubeBrowseUrl, setYoutubeBrowseUrl] = useState('https://www.youtube.com/results?search_query=');
const [youtubeSelectedVideo, setYoutubeSelectedVideo] = useState(null);
const [youtubePreviewVideoId, setYoutubePreviewVideoId] = useState(null);
const youtubeBrowseWebViewRef = useRef(null);
const [youtubeState, setYoutubeState] = useState({ video_id: null, queue: [], is_playing: false, current_time_seconds: 0, updated_at: null });
const youtubeScreenVisible = Boolean(youtubeState.video_id || showYoutubePanel);
const [youtubeLoading, setYoutubeLoading] = useState(false);
const [youtubeSaving, setYoutubeSaving] = useState(false);
const [youtubeVolume, setYoutubeVolume] = useState(70);
const youtubeWebViewRef = useRef(null);
const youtubeLastUpdateRef = useRef(null);
const youtubeLoadedVideoRef = useRef(null);
const youtubePanelDismissedRef = useRef(false);
const youtubeLastPositionWriteRef = useRef(0);
 const [showRoomInfo, setShowRoomInfo] = useState(false);
const [showRoomLevel, setShowRoomLevel] = useState(false);
const [showRoomGiftPanel, setShowRoomGiftPanel] = useState(false);
const [selectedRoomGift, setSelectedRoomGift] = useState('Rose');
const [roomGiftCategory, setRoomGiftCategory] = useState('Popular');
const [roomGiftQuantity, setRoomGiftQuantity] = useState('1');
const [showRoomGiftQuantityOptions, setShowRoomGiftQuantityOptions] = useState(false);
const [roomGiftSending, setRoomGiftSending] = useState(false);
const [selectedRoomGiftRecipientId, setSelectedRoomGiftRecipientId] = useState(null);
const [giftBannerCurrent, setGiftBannerCurrent] = useState(null);
const [giftBannerQueue, setGiftBannerQueue] = useState([]);
const [roomGiftActivities, setRoomGiftActivities] = useState([]);
const roomGiftChannelRef = useRef(null);
const [roomTreasureProgress, setRoomTreasureProgress] = useState(null);
const [roomTreasureLaunch, setRoomTreasureLaunch] = useState(null);
const roomTreasureFlight = useRef(new Animated.Value(0)).current;
const roomTreasureLaunchSeen = useRef(new Set());
const [showGreedyMenu, setShowGreedyMenu] = useState(false);
const [showRoyalFruitCrown, setShowRoyalFruitCrown] = useState(false);
const [showDivineJackpot, setShowDivineJackpot] = useState(false);
const [showRoyal77, setShowRoyal77] = useState(false);
const [showLucky777, setShowLucky777] = useState(false);
const [showRubyJackpot, setShowRubyJackpot] = useState(false);
const [showBillionaire9, setShowBillionaire9] = useState(false);
const [showLuckyElephant, setShowLuckyElephant] = useState(false);
const [showJungleKingdom, setShowJungleKingdom] = useState(false);
const [showRocketRush, setShowRocketRush] = useState(false);
const [showThreePatti, setShowThreePatti] = useState(false);
const [greedyWalletReturnGame, setGreedyWalletReturnGame] = useState(null);
const [walletReturnScreen, setWalletReturnScreen] = useState('main');
const openWallet = () => {
  // Generic Wallet entry points always return to the current app page.
  // Clear any stale Greedy return key; Greedy panels use their own explicit handler.
  setWalletReturnScreen(screen);
  setGreedyWalletReturnGame(null);
  setScreen('wallet');
};
const returnFromWalletPage = () => {
  if (greedyWalletReturnGame) returnFromWallet();
  else setScreen(walletReturnScreen || 'main');
};
const returnFromWallet = () => {
  const game = greedyWalletReturnGame;
  setGreedyWalletReturnGame(null);
  setScreen('main');
  if (game === 'royalFruitCrown') setShowRoyalFruitCrown(true);
  else if (game === 'divineJackpot') setShowDivineJackpot(true);
  else if (game === 'royal77') setShowRoyal77(true);
  else if (game === 'lucky777') setShowLucky777(true);
  else if (game === 'rubyJackpot') setShowRubyJackpot(true);
  else if (game === 'billionaire9') setShowBillionaire9(true);
  else if (game === 'rocketRush') setShowRocketRush(true);
  else if (game === 'threePatti') setShowThreePatti(true);
  else if (game === 'luckyElephant') setShowLuckyElephant(true);
  else if (game === 'jungleKingdom') setShowJungleKingdom(true);
};
const greedyPanelVisible = showGreedyMenu || showRoyalFruitCrown || showDivineJackpot || showRoyal77 || showLucky777 || showRubyJackpot || showBillionaire9 || showLuckyElephant || showJungleKingdom || showRocketRush || showThreePatti;

const [showRoomGamePanel, setShowRoomGamePanel] = useState(false);
const [showRocketPanel, setShowRocketPanel] = useState(false);
const [treasureLevel, setTreasureLevel] = useState(1);
useEffect(() => {
  const roomId = selectedRoom?.id;
  if (!roomId || !session?.user?.id) { setRoomTreasureProgress(null); setRoomTreasureLaunch(null); return; }
  let active = true;
  const loadTreasure = async () => {
    try {
      const data = await api('/api/rooms/' + roomId + '/treasure');
      if (!active || selectedRoomIdRef.current !== roomId) return;
      setRoomTreasureProgress(data);
      setTreasureLevel(Number(data?.current_level || 1));
    } catch (error) {
      if (active) console.log('Room Treasure state:', error.message);
    }
  };
  loadTreasure();
  const istNow = new Date(Date.now() + 330 * 60 * 1000);
  const nextIstMidnightUtc = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + 1) - 330 * 60 * 1000;
  const resetTimer = setTimeout(loadTreasure, Math.max(1000, nextIstMidnightUtc - Date.now() + 500));
  const channel = supabase.channel('room-treasure-' + roomId)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_room_treasure_progress', filter: 'room_id=eq.' + roomId }, loadTreasure)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'talkzy_room_treasure_launches', filter: 'room_id=eq.' + roomId }, payload => {
      const launch = payload?.new;
      if (!launch || launch.room_id !== roomId) return;
      const sequenceKey = roomId + ':' + String(launch.day_ist) + ':' + String(launch.launch_sequence);
      if (roomTreasureLaunchSeen.current.has(sequenceKey)) return;
      roomTreasureLaunchSeen.current.add(sequenceKey);
      setRoomTreasureLaunch({ level: Number(launch.level), sequence: sequenceKey });
      loadTreasure();
    })
    .subscribe();
  return () => { active = false; clearTimeout(resetTimer); supabase.removeChannel(channel); };
}, [selectedRoom?.id, session?.user?.id]);

useEffect(() => {
  if (!roomTreasureLaunch) return;
  try {
    roomRocketLaunchPlayer.seekTo(0);
    roomRocketLaunchPlayer.play();
  } catch (error) {
    console.log('Treasure launch sound unavailable:', error?.message || error);
  }
}, [roomTreasureLaunch?.sequence, roomRocketLaunchPlayer]);

useEffect(() => {
  if (!roomTreasureLaunch) return undefined;
  roomTreasureFlight.setValue(0);
  const flight = Animated.timing(roomTreasureFlight, { toValue: 1, duration: 17000, easing: Easing.linear, useNativeDriver: true });
  flight.start(({ finished }) => {
    if (finished) setRoomTreasureLaunch(null);
  });
  return () => flight.stop();
}, [roomTreasureLaunch?.sequence, roomTreasureFlight]);

async function sendRoomGift() {
  if (roomGiftSending) return;
  if (!selectedRoom?.id || !session?.user?.id) return Alert.alert('Room required', 'Enter a room before sending a gift.');
  const quantity = Number(roomGiftQuantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 7777) return Alert.alert('Invalid quantity', 'Choose a valid gift quantity.');
  const giftRecipient = roomPresence.find(person => person.user_id === selectedRoomGiftRecipientId);
  if (!giftRecipient) return Alert.alert('Choose recipient', 'Select the person who will receive this gift.');
  setRoomGiftSending(true);
  try {
    const result = await api('/api/rooms/' + selectedRoom.id + '/gifts', {
      method: 'POST',
      body: JSON.stringify({ gift_name: selectedRoomGift, quantity, recipient_id: giftRecipient.user_id })
    });
    setWalletBalance(Number(result?.balance ?? walletBalance - quantity * 60000));
    const giftActivity = {
      id: `room-gift-${Date.now()}-${session.user.id}`,
      room_id: selectedRoom.id,
      sender_id: session.user.id,
      sender_name: profile?.display_name || displayName || 'TALKZY User',
      sender_avatar_url: profile?.avatar_url || profile?.photo_url || null,
      recipient_id: giftRecipient.user_id,
      recipient_name: giftRecipient.display_name || 'TALKZY User',
      recipient_avatar_url: giftRecipient.avatar_url || null,
      gift_name: selectedRoomGift,
      quantity,
      created_at: new Date().toISOString()
    };
    setRoomGiftActivities(items => [...items.filter(item => item.id !== giftActivity.id), giftActivity].slice(-8));
    try {
      if (roomGiftChannelRef.current) await roomGiftChannelRef.current.send({
        type: 'broadcast', event: 'room_gift', payload: giftActivity
      });
    } catch (broadcastError) {
      console.log('Room gift live broadcast:', broadcastError?.message || broadcastError);
    }
    setRoomTreasureProgress(current => ({
      ...(current || {}),
      current_level: Number(result?.current_level || current?.current_level || 1),
      level_progress: Number(result?.level_progress || 0),
      daily_gift_total: Number(result?.daily_gift_total || 0),
      target: Number(result?.target || current?.target || 5000000),
      launch_sequence: Number(result?.launch_sequence || 0)
    }));
    setShowRoomGiftPanel(false);
    // Gift sends complete silently; the wallet balance updates immediately.
  } catch (error) {
    Alert.alert('Could not send gift', error?.message || 'Please try again.');
  } finally {
    setRoomGiftSending(false);
  }
}

const treasureRocketFlight = useRef(new Animated.Value(0)).current;
useEffect(() => {
  if (screen !== 'roomInterior' || !selectedRoom) { treasureRocketFlight.setValue(0); return undefined; }
  const float = Animated.loop(Animated.sequence([
    Animated.timing(treasureRocketFlight, {
      toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true
    }),
    Animated.timing(treasureRocketFlight, {
      toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true
    })
  ]));
  float.start();
  return () => float.stop();
}, [screen, selectedRoom?.id, treasureLevel, treasureRocketFlight]);
const [treasureRewardTab, setTreasureRewardTab] = useState('TOP 1');
const [showTreasureRules, setShowTreasureRules] = useState(false);
const [showRoomShortcutsPage, setShowRoomShortcutsPage] = useState(false);
const [roomShortcutCategory, setRoomShortcutCategory] = useState('Treasury');
const [roomChatText, setRoomChatText] = useState('');
 const [roomChatMessages, setRoomChatMessages] = useState([]);
 const roomChatScrollRef = useRef(null);
  const [showJoinPassword, setShowJoinPassword] = useState(false);
const [joinPassword, setJoinPassword] = useState('');
const [joiningRoom, setJoiningRoom] = useState(false);
  const [joinTargetRoom, setJoinTargetRoom] = useState(null);
const [joinMode, setJoinMode] = useState('member');
const [isRoomTourist, setIsRoomTourist] = useState(false);

  // ---------------------------------
  // OTHER TAB STATES
  // ---------------------------------

  const [gameTab, setGameTab] = useState('Hot Games');
  const [momentTab, setMomentTab] = useState('Follow');
  const [momentRows, setMomentRows] = useState([]);
  const [momentLoading, setMomentLoading] = useState(false);
  const [momentComposerVisible, setMomentComposerVisible] = useState(false);
  const [momentDraft, setMomentDraft] = useState('');
  const [momentDraftTopic, setMomentDraftTopic] = useState('');
  const [momentMedia, setMomentMedia] = useState([]);
  const [momentPosting, setMomentPosting] = useState(false);
  const [momentTopicFilter, setMomentTopicFilter] = useState('Popular');
  const [momentJoinedTopics, setMomentJoinedTopics] = useState([]);
  const [momentOpenPost, setMomentOpenPost] = useState(null);
  const [momentCommentDraft, setMomentCommentDraft] = useState('');
  const [momentComments, setMomentComments] = useState([]);
  const [momentCommentsVisible, setMomentCommentsVisible] = useState(false);
  const [momentImageVisible, setMomentImageVisible] = useState(false);
  const [momentSelectedTopic, setMomentSelectedTopic] = useState(null);
  const [momentTopicSubtab, setMomentTopicSubtab] = useState('Hot');
  const [momentFollowingIds, setMomentFollowingIds] = useState([]);
  const [momentProfile, setMomentProfile] = useState({ display_name: 'TALKZY User', avatar_url: null });
  const [momentGiftVisible, setMomentGiftVisible] = useState(false);
  const [momentGiftName, setMomentGiftName] = useState('Rose');
  const [momentGiftQuantity, setMomentGiftQuantity] = useState('1');
  const [momentGiftSending, setMomentGiftSending] = useState(false);
  const momentTopics = [
    { name: 'Sweet memories', category: 'Daily', icon: '🌸', description: 'Share your sweet memories in daily life 🥰' },
    { name: 'My Falla trip', category: 'Talkzy', icon: '🌿', description: 'Come and share the joy 🥳' },
    { name: 'Good Vibe', category: 'Daily', icon: '🌅', description: 'Life is clear and everything is lovely. May your...' },
    { name: 'Quotes', category: 'Daily', icon: '💬', description: 'Quotes | Thoughts | Feelings | Motivation...' },
    { name: 'Happy birthday', category: 'Daily', icon: '🎂', description: 'Wishing you a very happy birthday and...' },
    { name: 'Falla game', category: 'Talkzy', icon: '🎮', description: 'Join the fun and share your game moments.' },
    { name: 'Cricket', category: 'Sports', icon: '🏏', description: 'Talk cricket and match moments.' },
    { name: 'Music', category: 'Daily', icon: '🎵', description: 'Music from every mood.' },
    { name: 'Celebrity', category: 'Daily', icon: '⭐', description: 'News and conversations about celebrities.' }
  ];  const [messageTab, setMessageTab] = useState('Message');
  const [messageDetailType, setMessageDetailType] = useState(null);
  const [showFriendRequestsPage, setShowFriendRequestsPage] = useState(false);
  const [showFriendSearchPage, setShowFriendSearchPage] = useState(false);
  const [friendSearchText, setFriendSearchText] = useState('');
  const [friendSearchResults, setFriendSearchResults] = useState([]);
  const [friendSearchLoading, setFriendSearchLoading] = useState(false);
  const [messageClearMode, setMessageClearMode] = useState(false);

  // One account-scoped Message Center store powers both the main page and room views.
  const [systemNotifications, setSystemNotifications] = useState([]);
  const [officialAnnouncements, setOfficialAnnouncements] = useState([]);
  const [momentNotifications, setMomentNotifications] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [messageFriends, setMessageFriends] = useState([]);
  const [directMessages, setDirectMessages] = useState([]);
  const [selectedRoomChatUser, setSelectedRoomChatUser] = useState(null);
  const [roomChatDraft, setRoomChatDraft] = useState('');
  const [roomChatSending, setRoomChatSending] = useState(false);
  const [showRoomOfficialNotifications, setShowRoomOfficialNotifications] = useState(false);
  const [messageCenterLoading, setMessageCenterLoading] = useState(false);
  const [messageCenterRefreshKey, setMessageCenterRefreshKey] = useState(0);
  const [systemNotificationsLoading, setSystemNotificationsLoading] = useState(false);

  useEffect(() => {
    const userId = session?.user?.id;
    const shouldLoadMessageCenter = (activeTab === 'Message') || showRoomMessageMenu;
    if (!shouldLoadMessageCenter || !userId) return undefined;
    let active = true;

    const safeRows = async (label, request) => {
      try {
        const { data, error } = await request;
        if (error) throw error;
        return Array.isArray(data) ? data : [];
      } catch (error) {
        console.log('Message Center ' + label + ':', error?.message || error);
        return [];
      }
    };

    const loadMessageCenter = async () => {
      if (active) {
        setMessageCenterLoading(true);
        setSystemNotificationsLoading(true);
      }
      const [systemRows, announcementRows, momentRows, requestRows, friendshipRows, messageRows] = await Promise.all([
        safeRows('system notifications', supabase.from('talkzy_user_notifications').select('id,title,body,created_at,is_read').eq('user_id', userId).order('created_at', { ascending: false }).limit(50)),
        safeRows('official announcements', supabase.from('talkzy_official_announcements').select('id,title,body,published_at,created_at').eq('published', true).order('published_at', { ascending: false }).limit(50)),
        safeRows('moment notifications', supabase.from('talkzy_moment_notifications').select('id,recipient_id,actor_id,moment_id,event_type,body,created_at').eq('recipient_id', userId).order('created_at', { ascending: false }).limit(50)),
        safeRows('friend requests', supabase.from('talkzy_friend_requests').select('id,sender_id,recipient_id,status,created_at').or('sender_id.eq.' + userId + ',recipient_id.eq.' + userId).order('created_at', { ascending: false }).limit(100)),
        safeRows('friendships', supabase.from('talkzy_friendships').select('id,user_low,user_high,created_at').or('user_low.eq.' + userId + ',user_high.eq.' + userId).order('created_at', { ascending: false }).limit(500)),
        safeRows('direct messages', supabase.from('talkzy_direct_messages').select('id,sender_id,recipient_id,body,created_at,read_at').or('sender_id.eq.' + userId + ',recipient_id.eq.' + userId).order('created_at', { ascending: false }).limit(100))
      ]);
      const profileIds = [...new Set([
        ...momentRows.map(row => row.actor_id),
        ...requestRows.flatMap(row => [row.sender_id, row.recipient_id]),
        ...friendshipRows.map(row => row.user_low === userId ? row.user_high : row.user_low),
        ...messageRows.flatMap(row => [row.sender_id, row.recipient_id])
      ].filter(Boolean).filter(id => id !== userId))];
      let profileMap = {};
      if (profileIds.length) {
        const { data: profiles, error } = await supabase.from('talkzy_profiles')
          .select('id,display_name,avatar_url,talkzy_id,gender')
          .in('id', profileIds);
        if (!error && Array.isArray(profiles)) {
          profileMap = Object.fromEntries(profiles.map(profile => [profile.id, profile]));
        } else if (error) {
          console.log('Message Center profile lookup:', error.message);
        }
      }
      if (!active) return;
      setSystemNotifications(systemRows);
      setOfficialAnnouncements(announcementRows);
      setMomentNotifications(momentRows.map(row => ({ ...row, actor: profileMap[row.actor_id] || null })));
      setFriendRequests(requestRows.map(row => ({
        ...row,
        otherUser: profileMap[row.sender_id === userId ? row.recipient_id : row.sender_id] || null,
        direction: row.sender_id === userId ? 'sent' : 'received'
      })));
      setMessageFriends(friendshipRows.map(row => {
        const friendId = row.user_low === userId ? row.user_high : row.user_low;
        return { ...row, friend_id: friendId, profile: profileMap[friendId] || null };
      }));
      setDirectMessages(messageRows.map(row => ({
        ...row,
        otherUser: profileMap[row.sender_id === userId ? row.recipient_id : row.sender_id] || null,
        direction: row.sender_id === userId ? 'sent' : 'received'
      })));
      setMessageCenterLoading(false);
      setSystemNotificationsLoading(false);
    };

    loadMessageCenter();
    const channel = supabase.channel('talkzy-shared-message-center-' + userId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_user_notifications', filter: 'user_id=eq.' + userId }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_official_announcements' }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_moment_notifications', filter: 'recipient_id=eq.' + userId }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_friend_requests' }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_friendships' }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_direct_messages' }, loadMessageCenter)
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [activeTab, showRoomMessageMenu, session?.user?.id, messageCenterRefreshKey]);

  
  // Load live event posters when a room is opened so the in-room banner is populated.
  useEffect(() => {
    if (screen === 'roomInterior' && selectedRoom && !loadingOfficialEvents) {
      loadOfficialEvents();
    }
  }, [screen, selectedRoom?.id]);

  // HOT EVENTS AUTO ROTATION — one shared event index and timer for both areas.
  // The room banner stays compact; Popular uses its larger original banner dimensions.
  useEffect(() => {
    const eventCount = Math.min(officialEvents.length, 8);
    if (eventCount < 2) {
      setHotEventIndex(0);
      return undefined;
    }

    const timer = setInterval(() => {
      setHotEventIndex(current => {
        const next = (current + 1) % eventCount;
        hotEventsScrollRef.current?.scrollTo({ x: next * 270, animated: true });
        roomHotEventsScrollRef.current?.scrollTo({ x: next * 235, animated: true });
        popularBannerScrollRef.current?.scrollTo({ x: next * Dimensions.get('window').width, animated: true });
        return next;
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [officialEvents.length]);
  

  // ---------------------------------
  // LOAD SUPABASE SESSION
  // ---------------------------------

  function resetAccountScopedUi() {
    setProfile(null);
    setMyRooms([]);
    setJoinedRooms([]);
    setFollowedRooms([]);
    setHasEverCreatedRoom(false);
    setRoomCreationEligibilityLoaded(false);
    setSelectedRoom(null);
    setRoomDetails(null);
    setRoomRelationship({ isOwner: false, isMember: false, isAdmin: false, isFollowing: false });
    setRoomRelationshipLoading(false);
    setRoomActionLoading(false);
    setRoomDetailsVisible(false);
    setRoomDetailMembers([]);
    setJoiningRoom(false);
    setSaving(false);
    setRoomDpUploading(false);
    setShowJoinPassword(false);
    setJoinPassword('');
    setJoinTargetRoom(null);
    setShowRoomMenu(false);
    setShowRoomTools(false);
    setShowRoomGiftPanel(false);
    setShowRoomThemeMenu(false);
    setShowRoomUsers(false);
    setShowRoomInfo(false);
    setShowRoomMessageMenu(false);
    setSystemNotifications([]);
    setOfficialAnnouncements([]);
    setMomentNotifications([]);
    setFriendRequests([]);
    setMessageFriends([]);
    setDirectMessages([]);
    setShowMicControlPopup(false);
    setShowMicEmojiPicker(false);
    setShowMicCountPicker(false);
    setShowRoomShortcutsPage(false);
    setShowGreedyMenu(false);
    setShowDivineJackpot(false);
    setShowRoyalFruitCrown(false);
    setShowRoyal77(false);
    setShowLucky777(false);
    setShowRubyJackpot(false);
    setShowBillionaire9(false);
    setShowLuckyElephant(false);
    setShowJungleKingdom(false);
    setShowLuckyBagPopup(false);
    setShowLuckyBagOpenPopup(false);
    setSelectedLuckyBag(null);
    setLuckyBagHistoryView(false);
    setShowYoutubePanel(false);
    setShowYoutubePicker(false);
    setShowMusicPanel(false);
    setMusicMinimized(false);
    setShowRoomActivityComposer(false);
    setShowCreateRoomActivity(false);
    setShowPosterOptions(false);
    setShowPosterTemplates(false);
    setShowPosterEditor(false);
    setMicGame(null);
    setShowRoomGamePanel(false);
    setShowRocketPanel(false);
    setShowRocketRush(false);
    setShowThreePatti(false);
    setShowMicChatPopup(false);
    setIsRoomMinimized(false);
    setShowHotEventsPopup(false);
    setRoomChatMessages([]);
    setRoomChatText('');
    setShowRoomChatComposer(false);
    setShowRoomChatActionMenu(false);
    roomChatActiveRoomIdRef.current = null;
    ++roomChatLoadVersionRef.current;
    ++micSeatLoadVersionRef.current;
    ++micSeatActionVersionRef.current;
    setMicSeats([]);
    setMicControls([]);
    setMicCount(8);
    setMicLayout('eight');
    setIsOnMic(false);
    setMyMicSeat(null);
    setIsMicMuted(false);
    setRoomPresence([]);
    setRoomPresenceLoading(false);
    setIsRoomTourist(false);
    setActiveLuckyBags([]);
    setWalletBalance(0);
    setDiamondBalance(0);
    setLuckyBagHistoryItems([]);
    setLuckyBagHistoryLoading(false);
    setLuckyBagSending(false);
    setClaimingLuckyBagId(null);
    setWorldLuckyBagNotification(null);
    setWorldLuckyBagQueue([]);
    setScreen('login');
  }

  useEffect(() => {
    let mounted = true;

    // Wake the Render backend while the login screen is opening.
    // This lets the service start before the user finishes signing in.
    fetch(`${API_BASE_URL}/api/health`).catch(() => {});

    async function loadSession() {
      const requestAuthVersion = authStateVersionRef.current;
      try {
        const currentSession = await appwriteGetCurrentSession();
        if (!mounted || authStateVersionRef.current !== requestAuthVersion) return;

        activeAuthUserIdRef.current = currentSession?.user?.id || null;
        setSession(currentSession);
        if (currentSession) {
          await loadUserProfile(currentSession);
        } else {
          setScreen('login');
        }
      } catch (error) {
        console.log('Appwrite session loading error:', error.message);
        if (mounted) {
          setSession(null);
          activeAuthUserIdRef.current = null;
          setScreen('login');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadSession();

    return () => {
      mounted = false;
    };
}, []);

 // ---------------------------------
// OFFICIAL EVENT COUNTDOWN
// ---------------------------------

useEffect(() => {
  const endTime = selectedOfficialEvent?.end_at;

  if (!endTime) {
    setEventCountdown({
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00'
    });
    return;
  }

  function updateCountdown() {
    const difference =
      new Date(endTime).getTime() - Date.now();

    const remaining = Math.max(0, difference);

    const days = Math.floor(
      remaining / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
      (remaining / (1000 * 60 * 60)) % 24
    );

    const minutes = Math.floor(
      (remaining / (1000 * 60)) % 60
    );

    const seconds = Math.floor(
      (remaining / 1000) % 60
    );

    setEventCountdown({
      days: String(days).padStart(2, '0'),
      hours: String(hours).padStart(2, '0'),
      minutes: String(minutes).padStart(2, '0'),
      seconds: String(seconds).padStart(2, '0')
    });
  }

  updateCountdown();

  const timer = setInterval(updateCountdown, 1000);

  return () => clearInterval(timer);
}, [selectedOfficialEvent?.end_at]);

  // ---------------------------------
  // LOAD USER PROFILE
  // ---------------------------------

  
async function loadUserProfile(currentSession) {
  const userId = currentSession?.user?.id;

  if (!userId) return;

  // Prevent duplicate profile loading for the same user
  if (
    profileLoadRef.current &&
    profileLoadRef.current.userId === userId
  ) {
    return profileLoadRef.current.promise;
  }

  // Start loading the creator's room once, in parallel with the profile lookup.
  // The local cache can populate Mine before the backend request completes.
  loadMyRooms(currentSession);

  const loadPromise = (async () => {
    try {
      const { profile: data, privateProfile, experience } = await api('/api/profile');
      const profileData = {
        ...(data || {}),
        experience: experience || { wealth_exp: 0, charm_exp: 0, wealth_level: 0, charm_level: 0 },
        date_of_birth: privateProfile?.date_of_birth || null
      };

      if (profileLoadRef.current?.promise !== loadPromise) {
        return;
      }

      // Check whether the profile is incomplete
      if (
        !data ||
        !profileData.display_name ||
        !profileData.gender ||
        !profileData.date_of_birth ||
        !profileData.country ||
        !profileData.language ||
        !profileData.bio
      ) {
        setProfile(data ? profileData : null);
        setScreen('profile');
        return;
      }

      // Load completed profile
      setProfile(profileData);
      setDisplayName(profileData.display_name || '');
      setGender(profileData.gender || 'Male');
      setDateOfBirth(profileData.date_of_birth || '');
      setCountry(profileData.country || 'India');
      setLanguage(profileData.language || 'English');
      setBio(profileData.bio || '');
      setAvatarUri(profileData.avatar_url || null);
      setBackgroundUri(profileData.background_url || null);

      setScreen('main');

      loadPublicRooms();
      loadJoinedRooms(currentSession);
      loadFollowedRooms(currentSession);

    } catch (error) {
      if (profileLoadRef.current?.promise !== loadPromise || activeAuthUserIdRef.current !== userId) return;
      console.log('Profile loading error:', error.message);

      Alert.alert(
        'Profile error',
        'Could not load your profile. Please try again.'
      );

      setScreen('profile');

    } finally {
      if (profileLoadRef.current?.promise === loadPromise) {
        profileLoadRef.current = null;
      }
    }
  })();

  profileLoadRef.current = {
    userId,
    promise: loadPromise
  };

  return loadPromise;
}
  

  // ---------------------------------
  // EMAIL SIGNUP
  // ---------------------------------

  async function signUp() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak password', 'Your password must contain at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Password mismatch', 'Both passwords must match.');
      return;
    }
    try {
      setSaving(true);
      const newSession = await appwriteSignUp(
        email.trim().toLowerCase(),
        password,
        email.trim().split('@')[0]
      );
      authStateVersionRef.current += 1;
      activeAuthUserIdRef.current = newSession.user.id;
      setSession(newSession);
      await loadUserProfile(newSession);
    } catch (error) {
      Alert.alert('Signup failed', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  // ---------------------------------
  // EMAIL LOGIN
  // ---------------------------------

  async function signIn() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }
    try {
      setSaving(true);
      const newSession = await appwriteSignIn(email.trim().toLowerCase(), password);
      authStateVersionRef.current += 1;
      activeAuthUserIdRef.current = newSession.user.id;
      setSession(newSession);
      await loadUserProfile(newSession);
    } catch (error) {
      Alert.alert('Login failed', error?.message || 'Please check your credentials.');
    } finally {
      setSaving(false);
    }
  }

  // ---------------------------------
  // GOOGLE SIGN IN
  // ---------------------------------

  async function signInWithGoogle() {
    try {
      setSaving(true);
      const newSession = await appwriteSignInWithGoogle();
      if (!newSession) return;
      authStateVersionRef.current += 1;
      activeAuthUserIdRef.current = newSession.user.id;
      setSession(newSession);
      await loadUserProfile(newSession);
    } catch (error) {
      Alert.alert('Google login failed', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  // ---------------------------------
  // SELECT PROFILE PHOTO
  // ---------------------------------

  async function chooseAvatar() {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Please allow photo access to select your profile picture.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8
      });

      if (!result.canceled && result.assets?.length) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Photo error', error.message);
    }
  }

  // ---------------------------------
  // SELECT ROOM DISPLAY PICTURE
  // ---------------------------------

  async function chooseRoomDp() {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Please allow photo access to select your room picture.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        setRoomDpUri(result.assets[0].uri);
        setRoomSettingDp(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert(
        'Picture error',
        'Could not select the room picture.'
      );
    }
  }

 
  // ---------------------------------
  // EVENTS: SELECT EVENT IMAGES
  // ---------------------------------

  async function chooseEventImage(field, giftIndex = null) {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Please allow photo access to select event images.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        const imageUri = result.assets[0].uri;

        setEventDraft(previous => {
          if (giftIndex !== null) {
            const updatedGifts = [...previous.gifts];

            updatedGifts[giftIndex] = {
              ...updatedGifts[giftIndex],
              image_uri: imageUri
            };

            return {
              ...previous,
              gifts: updatedGifts
            };
          }

          return {
            ...previous,
            [field]: imageUri
          };
        });
      }
    } catch (error) {
      Alert.alert('Image error', error.message);
    }
  }
 
  
  // ---------------------------------
  // SELECT ACTIVITY POSTER
  // ---------------------------------


  // Both entry points open the exact same Activity hub: My Subscription.
  function openActivityHub() {
    // Keep the Activity hub inside the room when opened from the 4-square tool.
    // Discover opens it on the main Room tab.
    if (screen !== 'roomInterior') {
      setActiveTab('Room');
      setScreen('main');
    }
    setSubscriptionTab('My Subscription');
    setShowActivityDiscover(false);
    setShowMySubscription(true);
    loadCommunityActivities('subscriptions');
  }

  function openCommunityActivityDetails(activity) {
    if (!activity?.id) return;
    setSubscriptionTab('My Subscription');
    setShowActivityDiscover(true);
    setShowMySubscription(true);
    loadCommunityActivities('discover');
  }

  async function loadCommunityActivities(tab = 'subscriptions') {
    if (!session?.user?.id) return;
    setLoadingCommunityActivities(true);
    try {
      const result = await api('/api/community-activities?tab=' + encodeURIComponent(tab));
      setCommunityActivities(Array.isArray(result.activities) ? result.activities : []);
    } catch (error) {
      setCommunityActivities([]);
      Alert.alert('Activities', error.message || 'Could not load activities.');
    } finally { setLoadingCommunityActivities(false); }
  }

  async function subscribeToCommunityActivity(activity, subscribe = true) {
    try {
      await api('/api/community-activities/' + activity.id + '/subscribe', { method: subscribe ? 'POST' : 'DELETE' });
      await loadCommunityActivities(showActivityDiscover ? 'discover' : 'subscriptions');
      Alert.alert('Activities', subscribe ? 'You subscribed to this activity.' : 'You unsubscribed from this activity.');
    } catch (error) { Alert.alert('Activities', error.message || 'Could not update subscription.'); }
  }

  async function uploadCommunityActivityPoster() {
    if (!activityPoster || activityPoster.startsWith('https://')) return activityPoster;
    const userId = session?.user?.id;
    if (!userId) throw new Error('Please sign in again.');
    const response = await fetch(activityPoster);
    const body = await response.arrayBuffer();
    const path = userId + '/' + Date.now() + '.jpg';
    const { error } = await supabase.storage.from('talkzy-community-activities').upload(path, body, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from('talkzy-community-activities').getPublicUrl(path);
    return data.publicUrl;
  }

  async function publishCommunityActivity() {
    const hostRoom = activitySelectedRoom || (selectedRoom?.owner_id === session?.user?.id ? selectedRoom : myRooms.find(room => room.owner_id === session?.user?.id && room.status === 'active'));
    if (!hostRoom?.id) return Alert.alert('Room required', 'Only your own active room can host an activity.');
    if (!activityTitle.trim()) return Alert.alert('Activity name required', 'Enter an activity name.');
    if (!activityPoster) return Alert.alert('Poster required', 'Please upload an activity poster.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(activityDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(activityStartTime) || !['2','3','4'].includes(activityDuration)) {
      return Alert.alert('Schedule required', 'Select an activity date, start time and duration.');
    }
    const startsAt = new Date(activityDate + 'T' + activityStartTime + ':00');
    const endsAt = new Date(startsAt.getTime() + Number(activityDuration) * 60 * 60 * 1000);
    if (Number.isNaN(startsAt.getTime()) || startsAt <= new Date()) {
      return Alert.alert('Invalid schedule', 'Choose a future start date and time.');
    }
    setCreatingCommunityActivity(true);
    try {
      const posterUrl = await uploadCommunityActivityPoster();
      const created = await api('/api/community-activities', { method: 'POST', body: JSON.stringify({
        roomId: hostRoom.id, title: activityTitle.trim(), welcomeMessage: activityWelcomeMessage.trim(),
        description: activityDescription.trim(), posterUrl, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString()
      }) });
      const guestIds = activityGuestTalkzyIds.split(/[\s,;]+/).map(value => value.trim()).filter(Boolean);
      if (guestIds.length && created?.activity?.id) {
        try {
          await api('/api/community-activities/' + created.activity.id + '/invites', {
            method: 'PUT', body: JSON.stringify({ talkzyIds: guestIds })
          });
        } catch (inviteError) {
          Alert.alert('Activity published', 'The activity was published and 200 Gold Coins were deducted, but guest invitations could not be saved: ' + inviteError.message);
        }
      }
      setShowCreateRoomActivity(false); setShowMySubscription(true); setShowActivityDiscover(false); setSubscriptionTab('My Post');
      setActivityTitle(''); setActivityWelcomeMessage(''); setActivityDescription(''); setActivityPoster(null); setActivityGuestTalkzyIds('');
      setActivityDate(''); setActivityStartTime(''); setActivityDuration('2');
      await loadCommunityActivities('posts');
      Alert.alert('Activity published', '200 Gold Coins were deducted and your activity has been published.');
    } catch (error) { Alert.alert('Could not create activity', error.message || 'Please try again.'); }
    finally { setCreatingCommunityActivity(false); }
  }

  async function chooseActivityPoster() {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Please allow photo access to select an activity poster.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.85
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        setActivityPoster(result.assets[0].uri);
setActivityPosterTemplate(null);
      }

    } catch (error) {
      Alert.alert(
        'Poster error',
        'Could not select the activity poster.'
      );
    }
  }
 
  // ---------------------------------
  // UPLOAD PROFILE PHOTO
  // ---------------------------------

  async function uploadProfileImage(uri, userId, imageType) {
    if (!uri) return null;
    if (/^https:\/\//i.test(uri)) return uri;
    if (!userId) throw new Error('Please sign in again.');

    const appwriteUser = await appwriteAccount.get();
    const response = await fetch(uri);
    if (!response.ok) throw new Error('Could not read the selected photo.');
    const blob = await response.blob();
    if (!blob?.size) throw new Error('The selected photo is empty.');
    if (blob.size > 10 * 1024 * 1024) throw new Error('Profile images must be smaller than 10 MB.');

    const extension = String(uri.split('?')[0].split('.').pop() || 'jpg')
      .toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const mimeType = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';
    const fileId = appwriteUniqueId();
    const file = {
      name: `${imageType}-${Date.now()}.${extension}`,
      type: mimeType,
      size: blob.size,
      uri,
    };
    try {
      await appwriteStorage.createFolder({ bucketId: APPWRITE_PROFILE_BUCKET_ID, folderId: APPWRITE_PROFILE_FOLDER_ID, name: 'profiles' });
    } catch (folderError) {
      if (folderError?.code !== 409) throw folderError;
    }
    await appwriteStorage.createFile({
      bucketId: APPWRITE_PROFILE_BUCKET_ID,
      fileId,
      file,
      permissions: appwriteProfileFilePermissions(appwriteUser.$id),
      folderId: APPWRITE_PROFILE_FOLDER_ID,
    });
    return appwriteProfileFileUrl(fileId);
  }
  async function uploadAvatar(userId) {
    return uploadProfileImage(avatarUri, userId, 'avatar');
  }

  async function chooseBackground() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Please allow photo access to select your profile background.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.85
      });
      if (!result.canceled && result.assets?.[0]?.uri) setBackgroundUri(result.assets[0].uri);
    } catch (error) {
      Alert.alert('Background photo error', error?.message || 'Could not select the background photo.');
    }
  }

  // ---------------------------------
  // SAVE / COMPLETE PROFILE
  // ---------------------------------

  async function completeProfile() {
    if (!session?.user?.id) {
      Alert.alert('Login required', 'Please sign in again.');
      setScreen('login');
      return;
    }

    if (!displayName.trim()) {
      Alert.alert('Name required', 'Enter your display name.');
      return;
    }

    if (!dateOfBirth.trim()) {
      Alert.alert(
        'Date of birth required',
        'Enter your date of birth in YYYY-MM-DD format.'
      );
      return;
    }
    
if (!gender || !country.trim() || !language.trim() || !bio.trim()) {
  Alert.alert(
    'Incomplete profile',
    'Please complete your gender, country, language and bio.'
  );
  return;
}
    

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      Alert.alert(
        'Invalid date',
        'Use YYYY-MM-DD format, for example 2000-05-15.'
      );
      return;
    }

    const userId = session?.user?.id;
    if (!userId) return Alert.alert('Session expired', 'Please sign in again.');
    const isCurrentUserRequest = () => activeAuthUserIdRef.current === userId;

    try {
      setSaving(true);

      const uploadedAvatar = await uploadAvatar(userId);
      if (!isCurrentUserRequest()) return;

      const publicProfileData = {
  display_name: displayName.trim(),
  gender,
  country: country.trim(),
  language: language.trim(),
  bio: bio.trim()
};

      if (uploadedAvatar) {
        publicProfileData.avatar_url = uploadedAvatar;
      }

      const { profile: data } = await api('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ ...publicProfileData, date_of_birth: dateOfBirth })
      });
      if (!isCurrentUserRequest()) return;

      const completedProfile = { ...data, date_of_birth: dateOfBirth };
      setProfile(completedProfile);
setAvatarUri(data.avatar_url || avatarUri || null);

setScreen('main');

loadPublicRooms();
loadMyRooms(session);
loadJoinedRooms(session);
loadFollowedRooms(session);


      Alert.alert(
        'Welcome to TALKZY!',
        `Your TALKZY ID is ${data.talkzy_id || 'being assigned'}.`
      );
    
} catch (error) {
  if (!isCurrentUserRequest()) return;
  const errorDetails = {
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
    sessionUserId: session?.user?.id,
  };

  console.log(
    'PROFILE SAVE ERROR:',
    JSON.stringify(errorDetails, null, 2)
  );

  Alert.alert(
    'Profile save diagnostic',
    JSON.stringify(errorDetails, null, 2)
  );
} finally {
  if (isCurrentUserRequest()) setSaving(false);
}
}

  // ---------------------------------
  // SIGN OUT
  // ---------------------------------

  async function signOut() {
    try {
      if (selectedRoom?.id) {
        try {
          await waitForMicSeatActions();
          await api(`/api/rooms/${selectedRoom.id}/presence/leave`, { method: 'POST' });
        } catch (cleanupError) { console.log('Sign-out room cleanup:', cleanupError.message); }
      }
      await appwriteSignOut();
      authStateVersionRef.current += 1;
      activeAuthUserIdRef.current = null;

      setProfile(null);
      setSession(null);
      setScreen('login');
      setAuthMode('login');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      Alert.alert('Sign out failed', error.message);
    }
  }

  // ---------------------------------
  // RELOAD PROFILE
  // ---------------------------------

  async function refreshProfile() {
    if (session) {
      await loadUserProfile(session);
    }
}
             
  // =========================================
  // ROOM: LOAD PUBLIC ROOMS
  // =========================================

  async function loadDiscoverBigWins() {
    try {
      const { data, error } = await supabase
        .from('talkzy_greedy_win_announcements')
        .select('id,game_key,game_name,game_symbol,winner_name,win_amount,created_at')
        .order('created_at', { ascending: false })
        .limit(8);
      if (error) throw error;
      setDiscoverBigWins(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log('Discover big wins:', error?.message || error);
      setDiscoverBigWins([]);
    }
  }

  async function loadPublicRooms() {
    try {
      setLoadingRooms(true);

      const result = await api('/api/rooms');

      setRooms(
        Array.isArray(result.rooms)
          ? result.rooms
          : []
      );
    } catch (error) {
      console.log('Public rooms error:', error.message);
      Alert.alert('Rooms', 'Could not load public rooms.');
    } finally {
      setLoadingRooms(false);
    }
  }

// =========================================
// ROOM: OPEN ROOM DETAILS
// =========================================

  async function loadSuggestedRoomUsers() {
    if (!session?.user?.id) { setSuggestedRoomUsers([]); return; }
    try {
      const { data, error } = await supabase.from('talkzy_profiles')
        .select('id,talkzy_id,display_name,avatar_url,country')
        .neq('id', session.user.id).limit(12);
      if (error) throw error;
      setSuggestedRoomUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log('Suggested users:', error?.message || error);
      setSuggestedRoomUsers([]);
    }
  }

  async function runRoomSearch(queryValue = roomSearchQuery, typeValue = roomSearchType) {
    const query = String(queryValue || '').trim();
    if (!query) { setRoomSearchResults([]); setRoomUserSearchResults([]); return; }
    setRoomSearchLoading(true);
    try {
      if (session?.user?.id) {
        const next = [query, ...roomSearchHistory.filter(item => item.toLowerCase() !== query.toLowerCase())].slice(0, 12);
        setRoomSearchHistory(next);
        AsyncStorage.setItem(`talkzy-room-search-history:${session.user.id}`, JSON.stringify(next)).catch(() => {});
      }
      if (typeValue === 'Room') {
        let publicDirectory = rooms;
        if (!publicDirectory.length) {
          const publicResult = await api('/api/rooms');
          publicDirectory = Array.isArray(publicResult.rooms) ? publicResult.rooms : [];
          setRooms(publicDirectory);
        }
        const all = [...publicDirectory, ...recentRooms, ...joinedRooms, ...followedRooms, ...myRooms];
        const unique = Array.from(new Map(all.filter(item => item?.id).map(item => [item.id, item])).values());
        const q = query.toLowerCase();
        setRoomSearchResults(unique.filter(room => [room.room_name, room.room_talkzy_id, room.country_name, room.family_name].some(v => String(v || '').toLowerCase().includes(q))));
        setRoomUserSearchResults([]);
      } else {
        const safe = query.replace(/[,%()]/g, ' ').trim();
        const { data, error } = await supabase.from('talkzy_profiles')
          .select('id,talkzy_id,display_name,avatar_url,country')
          .or(`talkzy_id.ilike.%${safe}%,display_name.ilike.%${safe}%`).limit(20);
        if (error) throw error;
        setRoomUserSearchResults(Array.isArray(data) ? data : []);
        setRoomSearchResults([]);
      }
    } catch (error) {
      console.log('Room search:', error?.message || error);
      setRoomSearchResults([]); setRoomUserSearchResults([]);
      Alert.alert('Search', error?.message || 'Could not complete this search.');
    } finally { setRoomSearchLoading(false); }
  }

  function selectRoomSearchHistory(value) {
    setRoomSearchQuery(value);
    runRoomSearch(value, roomSearchType);
  }

async function openRoomDetails(room) {
  const requestVersion = ++roomDetailsLoadVersionRef.current;
  setRoomDetails(room);
  setRoomDetailsTab('Information');
  setMemberSearch('');
  setRoomDetailMembers([]);
  setRoomRelationship({ isOwner: room?.owner_id === session?.user?.id, isMember: false, isAdmin: false, isFollowing: false });
  setRoomDetailsVisible(true);
  if (!session?.access_token || !room?.id) return;
  const userId = session.user.id;
  setRoomRelationshipLoading(true);
  setLoadingRoomDetailMembers(true);
  try {
    const [relationshipResult, membersResult] = await Promise.all([
      api(`/api/rooms/${room.id}/relationship`),
      api(`/api/rooms/${room.id}/members`)
    ]);
    if (roomDetailsLoadVersionRef.current !== requestVersion ||
        roomDetailsIdRef.current !== room.id || activeUserIdRef.current !== userId) return;
    setRoomRelationship(relationshipResult || { isOwner: false, isMember: false, isAdmin: false, isFollowing: false });
    setRoomDetailMembers(Array.isArray(membersResult.members) ? membersResult.members : []);
  } catch (error) {
    if (roomDetailsLoadVersionRef.current === requestVersion &&
        roomDetailsIdRef.current === room.id && activeUserIdRef.current === userId) {
      console.log('Room details relationship/members:', error.message);
    }
  } finally {
    if (roomDetailsLoadVersionRef.current === requestVersion) {
      setRoomRelationshipLoading(false);
      setLoadingRoomDetailMembers(false);
    }
  }
}

async function joinRoomFromDetails(room) {
  if (!room?.id || roomActionLoading) return;
  if (room.room_type === 'locked') {
    setJoinTargetRoom(room);
    setJoinMode('member');
    setJoinPassword('');
    setShowJoinPassword(true);
    return;
  }
  await submitRoomJoin(room, '');
}

async function unjoinRoomFromDetails(room) {
  if (!room?.id || roomActionLoading) return;
  Alert.alert('Unjoin room?', `You will be removed from ${room.room_name || 'this room'} and must join again to become a member.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Unjoin', style: 'destructive', onPress: async () => {
      try {
        setRoomActionLoading(true);
        await waitForMicSeatActions();
        const result = await api(`/api/rooms/${room.id}/leave`, { method: 'POST' });
        await Promise.all([loadJoinedRooms(), loadFollowedRooms()]);
        setRoomRelationship(current => ({ ...current, isMember: false, isAdmin: false }));
        setRoomDetailMembers(current => current.filter(member => member.user_id !== session?.user?.id));
        setRoomDetailsVisible(false);
        if (selectedRoom?.id === room.id) exitCurrentRoom(true, result?.clearedAt);
        Alert.alert('Room unjoined', 'You have been removed from this room. Your Follow status is unchanged.');
      } catch (error) {
        Alert.alert('Could not unjoin', error.message || 'Could not leave this room.');
      } finally {
        setRoomActionLoading(false);
      }
    }}
  ]);
}

async function toggleRoomDetailsFollow(room) {
  if (!room?.id || !session?.access_token || roomActionLoading) return;
  const nextFollowing = !roomRelationship.isFollowing;
  try {
    setRoomActionLoading(true);
    await api(`/api/rooms/${room.id}/follow`, { method: nextFollowing ? 'POST' : 'DELETE' });
    setRoomRelationship(current => ({ ...current, isFollowing: nextFollowing }));
    await loadFollowedRooms();
  } catch (error) {
    Alert.alert(nextFollowing ? 'Could not follow' : 'Could not unfollow', error.message || 'Please try again.');
  } finally {
    setRoomActionLoading(false);
  }
}
 
// =========================================
// EVENTS: LOAD LIVE OFFICIAL EVENTS
// =========================================

async function loadOfficialEvents() {
  try {
    setLoadingOfficialEvents(true);

    const result = await api('/api/events/live');

    setOfficialEvents(
      Array.isArray(result.events)
        ? result.events
        : []
    );
  } catch (error) {
    console.log('Official events error:', error.message);
    Alert.alert('Events', 'Could not load official events.');
  } finally {
    setLoadingOfficialEvents(false);
  }
}

 // =========================================
// EVENTS: OPEN EVENT DETAIL
// =========================================

function openOfficialEvent(event) {
  setSelectedOfficialEvent(event);
  setActiveEventSection('rank');
  setRoomTab('Events');
  setActiveTab('Room');
  setScreen('eventDetail');
}

function openHotEventFront(event) {
  setSelectedOfficialEvent(event);
  setActiveEventSection('rank');
  setEventFrontReturnScreen('roomInterior');
  setShowHotEventsPopup(false);
  setScreen('eventFront');
}

 
// =========================================
// EVENTS: BACK TO EVENTS LIST
// =========================================

function closeOfficialEvent() {
  setSelectedOfficialEvent(null);
  setActiveTab('Room');
  setRoomTab('Events');
  setScreen('main');
}
 
  // =========================================
  // ROOM: LOAD MY ROOMS
  // =========================================

  
async function loadMyRooms(currentSession = session) {
  if (!currentSession?.access_token || !currentSession?.user?.id) {
    setRoomCreationEligibilityLoaded(false);
    return;
  }
  const requestUserId = currentSession.user.id;
  if (activeAuthUserIdRef.current && activeAuthUserIdRef.current !== requestUserId) return;
  const isCurrentUserRequest = () => activeAuthUserIdRef.current === requestUserId;

  const cacheKey = `talkzy_my_rooms_${requestUserId}`;

  // Render cached room details immediately while the server request runs.
  // This prevents the user's room name/card from waiting for a cold backend.
  let hasCachedData = false;
  try {
    const cachedRaw = await AsyncStorage.getItem(cacheKey);
    if (!isCurrentUserRequest()) return;
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Array.isArray(cached.rooms)) {
        hasCachedData = true;
        setMyRooms(cached.rooms);
        setHasEverCreatedRoom(cached.hasEverCreatedRoom === true);
        setRoomCreationEligibilityLoaded(true);
      }
    }
  } catch (cacheError) {
    console.log('My room cache read:', cacheError.message);
  }

  if (!hasCachedData) setRoomCreationEligibilityLoaded(false);

  // Render's free service can be asleep immediately after app launch.
  // Retry the authenticated room request so one cold-start timeout cannot leave
  // the Mine tab and game-entry flow stuck in the loading state forever.
  setRoomLoadError('');
  let result = null;
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (!isCurrentUserRequest()) return;
    try {
      result = await api('/api/rooms/mine', {
        headers: {
          Authorization: `Bearer ${currentSession.access_token}`
        }
      });
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      if (attempt < 2 && isCurrentUserRequest()) {
        await new Promise(resolve => setTimeout(resolve, 1500 * (attempt + 1)));
      }
    }
  }

  try {
    if (!result) throw lastError || new Error('Could not load your room information.');
    if (!isCurrentUserRequest()) return;
    const allRooms = Array.isArray(result.rooms) ? result.rooms : [];
    const eligibility = result.hasEverCreatedRoom === true;

    setMyRooms(allRooms);
    setHasEverCreatedRoom(eligibility);
    setRoomCreationEligibilityLoaded(true);
    setRoomLoadError('');

    try {
      await AsyncStorage.setItem(cacheKey, JSON.stringify({
        rooms: allRooms,
        hasEverCreatedRoom: eligibility,
        cachedAt: Date.now()
      }));
    } catch (cacheError) {
      console.log('My room cache write:', cacheError.message);
    }
  } catch (error) {
    // Cached room cards remain visible if the backend is asleep/offline.
    if (isCurrentUserRequest()) {
      if (!hasCachedData) {
        setRoomCreationEligibilityLoaded(false);
        setRoomLoadError(error.message || 'Could not load your room information.');
      }
      console.log('My rooms:', error.message);
    }
  }
}
   // ADD THE NEW FUNCTION HERE

async function loadJoinedRooms(currentSession = session) {
  try {
    if (!currentSession?.access_token) return;

    const requestUserId = currentSession.user.id;
    const result = await api('/api/rooms/joined', {
      headers: {
        Authorization: `Bearer ${currentSession.access_token}`
      }
    });
    if (activeAuthUserIdRef.current !== requestUserId) return;

    const allRooms = Array.isArray(result.rooms)
      ? result.rooms
      : [];

    setJoinedRooms(allRooms);

  } catch (error) {
    console.log('Joined rooms:', error.message);
  }
}
  
async function refreshMineRoomList() {
  if (mineRoomsRefreshing) return;
  setMineRoomsRefreshing(true);
  try {
    if (mineTab === 'Joined') await loadJoinedRooms();
    else if (mineTab === 'Follow') await loadFollowedRooms();
    else await loadMyRooms();
  } finally {
    setMineRoomsRefreshing(false);
  }
}

async function refreshCurrentAppContent() {
  if (mineRoomsRefreshing) return;
  setMineRoomsRefreshing(true);
  try {
    if (screen !== 'main') {
      if (screen === 'profile' || screen === 'editProfile') await refreshProfile();
      else if (screen === 'walletGold') {
        const { data } = await supabase.from('talkzy_wallets').select('balance').eq('user_id', session?.user?.id).maybeSingle();
        setWalletBalance(Number(data?.balance || 0));
      } else if (screen === 'walletDiamond') {
        const { data } = await supabase.from('talkzy_diamond_wallets').select('balance').eq('user_id', session?.user?.id).maybeSingle();
        setDiamondBalance(Number(data?.balance || 0));
      } else if (screen === 'eventDetail' || screen === 'eventFront') await loadOfficialEvents();
      return;
    }
    if (activeTab === 'Room') {
      if (roomTab === 'Mine') {
        if (mineTab === 'Joined') await loadJoinedRooms();
        else if (mineTab === 'Follow') await loadFollowedRooms();
        else await loadMyRooms();
      }
      else if (roomTab === 'Popular') await Promise.all([loadPublicRooms(), loadOfficialEvents()]);
      else if (roomTab === 'Events') await loadOfficialEvents();
      else if (roomTab === 'Discover') await Promise.all([loadPublicRooms(), loadOfficialEvents()]);
    } else if (activeTab === 'Moment') {
      await loadCommunityActivities('subscriptions');
    } else if (activeTab === 'Message') {
      setMessageCenterRefreshKey(value => value + 1);
      await Promise.resolve();
    } else if (activeTab === 'Games') {
      const { data } = await supabase.from('talkzy_wallets').select('balance').eq('user_id', session?.user?.id).maybeSingle();
      setWalletBalance(Number(data?.balance || 0));
    } else if (activeTab === 'Profile') {
      await refreshProfile();
    }
  } catch (error) {
    console.log('Pull to refresh:', error?.message || error);
  } finally {
    setMineRoomsRefreshing(false);
  }
}

async function loadFollowedRooms(currentSession = session) {
  try {
    if (!currentSession?.access_token) return;

    const requestUserId = currentSession.user.id;
    const result = await api('/api/rooms/followed', {
      headers: {
        Authorization: `Bearer ${currentSession.access_token}`
      }
    });
    if (activeAuthUserIdRef.current !== requestUserId) return;

    const allRooms = Array.isArray(result.rooms)
      ? result.rooms
      : [];

    setFollowedRooms(allRooms);

  } catch (error) {
    console.log('Followed rooms:', error.message);
  }
}

async function toggleFollowRoom(room) {
  if (!room || !session?.access_token) {
    Alert.alert('Login required', 'Please sign in again.');
    return;
  }

  // Room owners cannot follow their own rooms.
  if (room.owner_id === session?.user?.id) return;

  const isFollowing = followedRooms.some(
    item => item.id === room.id
  );

  try {
    const result = await api(
      `/api/rooms/${room.id}/follow`,
      {
        method: isFollowing ? 'DELETE' : 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      }
    );

    await loadFollowedRooms();

    Alert.alert(
      'Success',
      isFollowing
        ? 'Room unfollowed successfully.'
        : 'Room followed successfully.'
    );

  } catch (error) {
    Alert.alert(
      'Follow error',
      error.message || 'Could not update followed rooms.'
    );
  }
}


  // =========================================
  // ROOM: JOIN ROOM
  // =========================================

  async function joinRoom(room) {
    if (!session?.access_token) return Alert.alert('Login required', 'Please sign in again.');
    setJoinTargetRoom(room);
    setJoinPassword('');
    if (room.room_type === 'locked') {
      setJoinMode('member');
      setShowJoinPassword(true);
      return;
    }
    Alert.alert(
      room.room_name,
      'How would you like to enter this room?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Visit as Tourist', onPress: () => submitRoomVisit(room, '') },
        { text: 'Join as Member', onPress: () => submitRoomJoin(room, '') }
      ]
    );
  }

  // Entry notices are local system chat items for this joining user only.

  async function saveRecentRoom(room, userId = session?.user?.id) {
    if (!room?.id || !userId) return;
    const storageKey = `talkzy-recent-rooms:${userId}`;
    try {
      const saved = await AsyncStorage.getItem(storageKey);
      const parsed = saved ? JSON.parse(saved) : [];
      const previous = Array.isArray(parsed) ? parsed : [];
      const next = [
        { ...room, last_visited_at: new Date().toISOString() },
        ...previous.filter(item => item?.id && item.id !== room.id)
      ].sort((a, b) => (Date.parse(b.last_visited_at || '') || 0) - (Date.parse(a.last_visited_at || '') || 0));
      await AsyncStorage.setItem(storageKey, JSON.stringify(next));
      if (activeAuthUserIdRef.current === userId) setRecentRooms(next);
    } catch (error) {
      console.log('Recent room save error:', error?.message || error);
    }
  }

  // They are not written to the shared room-message table or broadcast to members.
  function createRoomEntryNotices(room) {
    const announcement = String(room?.announcement || room?.description || '').trim();
    return [
      { id: `entry-${room.id}-guidelines-${session?.user?.id}-${Date.now()}`, roomId: room.id, system: true, entryType: 'guidelines', sender: '', text: 'Welcome to the TALKZY. Please respect everyone and speak politely. Abusive language, third-party advertising, fake official information and politically sensitive topics are strictly prohibited. Please report such situations.' },
      { id: `entry-${room.id}-announcement-${session?.user?.id}-${Date.now()}`, roomId: room.id, system: true, entryType: 'announcement', sender: '', text: announcement || 'There is no announcement from the room owner.' },
      { id: `entry-${room.id}-welcome-${session?.user?.id}-${Date.now()}`, roomId: room.id, system: true, entryType: 'welcome', sender: '', text: `Welcome to ${room?.room_name || 'the room'}!` }
    ];
  }

  async function submitRoomJoin(room, password) {
    if (!room || !session?.access_token) {
      Alert.alert('Error', 'Please sign in again.');
      return false;
    }
    const requestUserId = session.user.id;
    const isCurrentUserRequest = () => activeAuthUserIdRef.current === requestUserId;
    try {
      const pendingLeave = roomLeaveCleanupRef.current[room.id];
      if (pendingLeave) await pendingLeave;
      if (!isCurrentUserRequest()) return false;
      setJoiningRoom(true);
      await api(`/api/rooms/${room.id}/join`, {
        method: 'POST',
        body: JSON.stringify({ password })
      });
      if (!isCurrentUserRequest()) return false;
      // Joining a room also places it in the user's Recent list.
      await saveRecentRoom(room, requestUserId);
      if (!isCurrentUserRequest()) return false;
      await loadJoinedRooms();
      if (!isCurrentUserRequest()) return false;
      if (roomDetailsIdRef.current === room.id) {
        setRoomRelationship(current => ({ ...current, isOwner: false, isMember: true, isAdmin: false }));
        const members = await api(`/api/rooms/${room.id}/members`).catch(() => null);
        if (members?.members && roomDetailsIdRef.current === room.id) setRoomDetailMembers(members.members);
      }
      setIsRoomTourist(false);
      setShowJoinPassword(false); setJoinPassword(''); setJoinTargetRoom(null);
      Alert.alert('Success', `You have joined ${room.room_name} as a member.`);
      return true;
    } catch (error) {
      if (isCurrentUserRequest()) Alert.alert('Unable to join', error.message || 'Could not join this room.');
      return false;
    } finally { if (isCurrentUserRequest()) setJoiningRoom(false); }
  }

  async function submitRoomVisit(room, password) {
    if (!room || !session?.access_token) return Alert.alert('Error', 'Please sign in again.');
    const requestUserId = session.user.id;
    const requestAccessToken = session.access_token;
    const isCurrentUserRequest = () => activeAuthUserIdRef.current === requestUserId;
    const cleanUpStaleVisit = async () => {
      try {
        await api(`/api/rooms/${room.id}/leave-visit`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${requestAccessToken}` }
        });
      } catch (cleanupError) {
        console.log('Stale tourist visit cleanup:', cleanupError.message);
      }
    };
    try {
      const pendingLeave = roomLeaveCleanupRef.current[room.id];
      if (pendingLeave) await pendingLeave;
      if (!isCurrentUserRequest()) return;
      setJoiningRoom(true);
      const result = await api(`/api/rooms/${room.id}/visit`, {
        method: 'POST',
        body: JSON.stringify({ password })
      });
      if (!isCurrentUserRequest()) {
        await cleanUpStaleVisit();
        return;
      }
      try {
        await api(`/api/rooms/${room.id}/presence/ping`, { method: 'POST' });
      } catch (presenceError) {
        await cleanUpStaleVisit();
        throw presenceError;
      }
      if (!isCurrentUserRequest()) {
        await cleanUpStaleVisit();
        return;
      }
      await api(`/api/rooms/${room.id}/chat-session/start`, { method: 'POST' });
      if (!isCurrentUserRequest()) {
        await cleanUpStaleVisit();
        return;
      }
      setShowJoinPassword(false); setJoinPassword(''); setJoinTargetRoom(null);
      // A room entry never restores a previous microphone seat. Clear any stale
      // seat for this user before loading the room state, so sitting is manual.
      try { await api(`/api/rooms/${room.id}/mic-seats`, { method: 'DELETE' }); } catch (seatCleanupError) {
        console.log('Stale mic seat cleanup on entry:', seatCleanupError.message);
      }
      if (!isCurrentUserRequest()) {
        await cleanUpStaleVisit();
        return;
      }
      roomChatActiveRoomIdRef.current = room.id;
      ++roomChatLoadVersionRef.current;
      ++micSeatActionVersionRef.current;
      setShowRoomChatComposer(false);
      setRoomChatText('');
      await saveRecentRoom(room, requestUserId);
      setSelectedRoom(room);
      setIsRoomTourist(result.mode === 'tourist');
      setIsRoomMinimized(false); setShowRoomMenu(false);
      setMicCount(8); setMicSeats([]); setIsOnMic(false); setMyMicSeat(null); setIsMicMuted(false);
      setRoomChatMessages(createRoomEntryNotices(room));
      setScreen('roomInterior');
      loadRoomMicSeats(room.id);
      loadRoomMessages(room.id);
    } catch (error) {
      if (isCurrentUserRequest()) Alert.alert('Unable to visit', error.message || 'Could not enter this room as a tourist.');
    } finally { if (isCurrentUserRequest()) setJoiningRoom(false); }
  }

  async function openWorldLuckyBagRoom(notification) {
    if (!notification) return;
    try {
      const { data: bag, error } = await supabase.from('talkzy_lucky_bags')
        .select('id,room_id,scope,status,expires_at')
        .eq('id', notification.id).maybeSingle();
      if (error || !bag || bag.scope !== 'world' || bag.status !== 'active' ||
          new Date(bag.expires_at).getTime() <= Date.now()) {
        return Alert.alert('Lucky Bag Expired', 'This World Lucky Bag is no longer active.');
      }
      const actualRoomId = bag.room_id;
      const room = [rooms, joinedRooms, followedRooms, myRooms]
        .flat().find(item => item?.id === actualRoomId) ||
        (notification.room?.id === actualRoomId ? notification.room : null);
      if (!room) {
        return Alert.alert('Room unavailable', 'This room could not be found or may have closed.');
      }
    if (room.room_type === 'locked') {
      setJoinTargetRoom(room);
      setJoinMode('tourist');
      setJoinPassword('');
      setShowJoinPassword(true);
      return;
    }
    await submitRoomVisit(room, '');
    } catch (validationError) {
      Alert.alert('Lucky Bag', validationError.message || 'Could not verify this notification.');
    }
  }

  async function openRocketLaunchRoom(notification) {
    if (!notification?.room?.id) return;
    const roomId = notification.room.id;
    const room = [rooms, joinedRooms, followedRooms, myRooms]
      .flat().find(item => item?.id === roomId) || notification.room;
    if (room.status && room.status !== 'active') {
      return Alert.alert('Room unavailable', 'This room is no longer active.');
    }
    const isPrivileged = room.owner_id === session?.user?.id ||
      joinedRooms.some(item => item?.id === roomId) ||
      myRooms.some(item => item?.id === roomId);
    if (room.room_type === 'locked' && !isPrivileged) {
      setJoinTargetRoom(room);
      setJoinMode('tourist');
      setJoinPassword('');
      setShowJoinPassword(true);
      return;
    }
    await submitRoomVisit(room, '');
  }

  async function sendRoomImage() {
    if (!selectedRoom?.id) return;
    const roomId = selectedRoom.id;
    if (isRoomTourist && !touristsSendPic) {
      return Alert.alert('Picture sharing disabled', 'The room owner does not allow tourists to share pictures.');
    }
    let uploadedPath = null;
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return Alert.alert('Permission required', 'Allow photo access to share a picture.');
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.82 });
      const asset = picked.assets?.[0];
      if (picked.canceled || !asset?.uri) return;
      if (Number(asset.fileSize || 0) > 10 * 1024 * 1024) {
        return Alert.alert('Image too large', 'Choose a room photo smaller than 10 MB.');
      }
      const mimeType = String(asset.mimeType || 'image/jpeg').toLowerCase();
      const extension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic' })[mimeType];
      if (!extension) return Alert.alert('Unsupported image', 'Choose a JPEG, PNG, WebP or HEIC image.');
      const response = await fetch(asset.uri);
      const bytes = await response.blob();
      if (bytes.size > 10 * 1024 * 1024) return Alert.alert('Image too large', 'Choose a room photo smaller than 10 MB.');
      uploadedPath = `${session.user.id}/rooms/${roomId}/messages/${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from('talkzy-room-chat').upload(uploadedPath, bytes, {
        contentType: mimeType, upsert: false
      });
      if (uploadError) throw uploadError;
      const result = await api(`/api/rooms/${roomId}/messages`, {
        method: 'POST', body: JSON.stringify({ type: 'image', imagePath: uploadedPath })
      });
      const item = result.message;
      if (roomChatActiveRoomIdRef.current === roomId) {
        setRoomChatMessages(prev => prev.some(existing => existing.id === item.id) ? prev : [...prev, {
          id: item.id, roomId, text: '📷 Photo', sender: profile?.display_name || displayName || 'You',
          senderId: session?.user?.id, message_type: 'image', image_url: item.image_url || null
        }]);
      }
    } catch (error) {
      if (uploadedPath) {
        try { await supabase.storage.from('talkzy-room-chat').remove([uploadedPath]); } catch {}
      }
      Alert.alert('Picture not sent', error.message || 'Could not share this picture.');
    }
  }


  async function loadRoomMessages(roomId) {
    if (!roomId || roomChatActiveRoomIdRef.current !== roomId) return;
    const requestVersion = ++roomChatLoadVersionRef.current;
    const isCurrentRoomRequest = () =>
      roomChatActiveRoomIdRef.current === roomId &&
      roomChatLoadVersionRef.current === requestVersion;
    try {
      const pendingLeave = roomLeaveCleanupRef.current[roomId];
      if (pendingLeave) await pendingLeave;
      if (!isCurrentRoomRequest()) return;
      const cutoffKey = `talkzy-room-chat-cutoff:${session?.user?.id || 'unknown'}:${roomId}`;
      const savedCutoff = Number(await AsyncStorage.getItem(cutoffKey)) || 0;
      if (!isCurrentRoomRequest()) return;
      const localCutoff = Math.max(roomChatLocalCutoffRef.current[roomId] || 0, savedCutoff);
      roomChatLocalCutoffRef.current[roomId] = localCutoff;
      const result = await api(`/api/rooms/${roomId}/messages`);
      if (!isCurrentRoomRequest()) return;
      // The server's persisted cutoff is authoritative. Merge it with the
      // device cutoff so a missed/failed local leave write cannot resurrect
      // pre-exit chat when the user re-enters on this device.
      const serverCutoff = result?.clearedAt ? new Date(result.clearedAt).getTime() : 0;
      const effectiveCutoff = Math.max(localCutoff, Number.isFinite(serverCutoff) ? serverCutoff : 0);
      if (effectiveCutoff > localCutoff) {
        roomChatLocalCutoffRef.current[roomId] = effectiveCutoff;
        try { await AsyncStorage.setItem(cutoffKey, String(effectiveCutoff)); } catch {}
      }
      const history = (result.messages || [])
        .filter(item => !effectiveCutoff || new Date(item.created_at).getTime() > effectiveCutoff)
        .map(item => ({
          id: item.id, roomId,
          text: item.message_type === 'image' ? '📷 Photo' : item.message_text,
          sender: item.sender?.display_name || 'TALKZY User',
          senderId: item.sender_id,
          avatar_url: item.sender?.avatar_url || null,
          message_type: item.message_type,
          image_url: item.image_url
        }));
      setRoomChatMessages(prev => [
        ...prev.filter(item => item.system && item.roomId === roomId),
        ...history
      ]);
    } catch (error) {
      if (isCurrentRoomRequest()) console.log('Room chat loading error:', error.message);
    }
  }

  // =========================================
  // ROOM: CREATE ROOM
  // =========================================

  
async function createRoom() {
  if (!roomName.trim()) {
    Alert.alert('Room name', 'Please enter a room name.');
    return;
  }
 if (roomType === 'locked' && !roomPassword.trim()) {
  Alert.alert('Password required', 'Please create a password for your locked room.');
  return;
 }
 if (
  roomType === 'locked' &&
(roomPassword.trim().length < 4 || roomPassword.trim().length > 64)
) {
  Alert.alert(
    'Invalid password',
    'Room password must be between 4 and 64 characters.'
  );
  return;
 }

  if (!session?.access_token) {
    Alert.alert('Login required', 'Please sign in again.');
    return;
  }

  const requestUserId = session.user.id;
  const requestAccessToken = session.access_token;
  const isCurrentUserRequest = () => activeAuthUserIdRef.current === requestUserId;

  try {
    setSaving(true);

    let roomDpUrl = null;

    // Upload room picture
    if (roomDpUri) {
      setRoomDpUploading(true);

      const response = await fetch(roomDpUri);
      const blob = await response.blob();

      const filePath =
        `${session.user.id}/${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('talkzy-rooms')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: false
        });

      if (uploadError) throw uploadError;
      if (!isCurrentUserRequest()) return;

      const { data: publicData } = supabase.storage
        .from('talkzy-rooms')
        .getPublicUrl(filePath);

      roomDpUrl = publicData.publicUrl;
    }

    // Create room
    await api('/api/rooms', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        roomName: roomName.trim(),
        description: roomDescription.trim(),
        roomType: roomType,
password: roomType === 'locked' ? roomPassword : null,
        roomDpUrl
      })
    });
    const gameToStartAfterCreation = pendingGameEntryName;
    if (gameToStartAfterCreation) setPendingGameEntryName(null);
    if (!isCurrentUserRequest()) return;

    // Refresh room lists
    await loadPublicRooms();
    if (!isCurrentUserRequest()) return;
    await loadMyRooms();
    if (!isCurrentUserRequest()) return;

    if (gameToStartAfterCreation) {
      const refreshedRooms = await api('/api/rooms/mine');
      if (!isCurrentUserRequest()) return;
      const createdRoom = (refreshedRooms.rooms || []).find(room => room.owner_id === requestUserId);
      if (createdRoom) {
        setRoomName('');
        setRoomDescription('');
        setRoomPassword('');
        setRoomType('public');
        setRoomDpUri(null);
        await enterOwnRoomForGame(createdRoom, gameToStartAfterCreation);
        return;
      }
    }

    // Clear creation form
    setRoomName('');
    setRoomDescription('');
    setRoomPassword('');
    setRoomType('public');
    setRoomDpUri(null);

    // Return to Mine
    setActiveTab('Room');
    setRoomTab('Mine');
    setMineTab('Recent');
    setScreen('main');

    Alert.alert(
      'Success',
      'Your room has been created successfully.'
    );

  } catch (error) {
    if (isCurrentUserRequest()) Alert.alert(
      'Room creation failed',
      error.message || 'Something went wrong.'
    );
  } finally {
    if (isCurrentUserRequest()) {
      setRoomDpUploading(false);
      setSaving(false);
    }
  }
}
  
  // =========================================
  // ROOM: JOIN ROOM
  // =========================================



function renderCreateRoom() {
  

  return (
    <Card>
      <Heading>Create your room</Heading>

      <Text
        style={{
          color: '#FFFFFF',
          fontSize: 14,
          fontWeight: '600',
          marginBottom: 10
        }}
      >
        Room Display Picture
      </Text>

      <TouchableOpacity
        onPress={chooseRoomDp}
        disabled={saving}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 20,
          padding: 15,
          borderWidth: 1,
          borderColor: '#777777',
          borderStyle: 'dashed',
          borderRadius: 14
        }}
      >
        {roomDpUri ? (
          <Image
            source={{ uri: roomDpUri }}
            style={{
              width: 110,
              height: 110,
              borderRadius: 55
            }}
          />
        ) : (
          <View
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              backgroundColor: '#252535',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text style={{ fontSize: 35, color: '#FFFFFF' }}>
              +
            </Text>
          </View>
        )}

        <Text style={{ color: '#FFFFFF', marginTop: 10 }}>
          {roomDpUri ? 'Change Room Picture' : 'Choose Room Picture'}
        </Text>
      </TouchableOpacity>

      <Field
        label="Room name"
        value={roomName}
        onChangeText={setRoomName}
        placeholder="Enter room name"
      />

      <Field
        label="Room announcement"
        value={roomDescription}
        onChangeText={setRoomDescription}
        placeholder="Write your room announcement"
      />
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => setShowCreateRoomPasswordPopup(true)}
        style={{
          minHeight: 52,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#41445A',
          backgroundColor: '#171827',
          marginTop: 2,
          marginBottom: 8
        }}
      >
        <View>
          <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>Room password</Text>
          <Text style={{ color: '#A6A8B8', fontSize: 11, marginTop: 3 }}>
            {roomType === 'locked' ? 'Password protected' : 'Public room'}
          </Text>
        </View>
        <Text style={{ color: roomType === 'locked' ? '#F5C76B' : '#A6A8B8', fontSize: 12, fontWeight: '900' }}>
          {roomType === 'locked' ? 'LOCKED  ›' : 'UNLOCKED  ›'}
        </Text>
      </TouchableOpacity>

      <Button
        title={
          saving
            ? roomDpUploading
              ? 'Uploading picture...'
              : 'Creating...'
            : 'Create Room'
        }
        onPress={createRoom}
        disabled={saving}
      />

      <Button
  title="Cancel"
  secondary
  onPress={() => {
    setRoomDpUri(null);
    setRoomName('');
    setRoomDescription('');
setRoomType('public');
setRoomPassword('');
setScreen('main');
  }}
/>
    </Card>
  );
          }


          
  // =========================================
  // ROOM: ROOM CARD
  // =========================================

  
function renderRoomCard(room, showJoin = true, isMineHeader = false) {
  const isOwner = room.owner_id === session?.user?.id;
  const countryFlag = countries.find(item => String(item[1]).toLowerCase() === String(room.country_name || '').toLowerCase())?.[0] || '🌍';
  const enterRoom = async () => {
    // The room owner can always enter their own locked room without a password.
    // Admins, members, and visitors must enter the password like other users.
    if (room.room_type === 'locked' && !isOwner) {
      setJoinTargetRoom(room);
      setJoinMode('tourist');
      setJoinPassword('');
      setShowJoinPassword(true);
      return;
    }
    // Unlocked rooms are open to all signed-in users; visiting is not joining.
    await submitRoomVisit(room, '');
  };
  const photoSize = isMineHeader ? 52 : 62;
  return (
    <TouchableOpacity key={room.id} activeOpacity={0.86} onPress={enterRoom}>
      <View style={{
        flexDirection:'row',alignItems:'center',padding:isMineHeader?12:6,
        minHeight:isMineHeader?78:74,marginBottom:7,borderRadius:isMineHeader?12:10,
        backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#EEF0F2',
        shadowColor:'#000000',shadowOpacity:0.035,shadowRadius:3,elevation:1
      }}>
        <View style={{width:photoSize,height:photoSize,marginRight:10}}>
          {room.room_dp_url?<Image source={{uri:room.room_dp_url}} style={{width:photoSize,height:photoSize,borderRadius:9}} resizeMode="cover"/>:
            <View style={{width:photoSize,height:photoSize,borderRadius:9,backgroundColor:'#E1F7F2',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:29}}>🏠</Text></View>}
          {room.room_type==='locked'&&<View style={{position:'absolute',right:-2,bottom:-2,width:19,height:19,borderRadius:10,backgroundColor:'#68727A',borderWidth:1,borderColor:'#FFFFFF',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#FFFFFF',fontSize:10}}>🔒</Text></View>}
        </View>
        <View style={{flex:1,minWidth:0,justifyContent:'center',marginRight:6}}>
          <View style={{flexDirection:'row',alignItems:'center',minWidth:0}}>
            <Text numberOfLines={1} style={{color:'#242A30',fontSize:isMineHeader?16:14,fontWeight:'700',flexShrink:1}}>{room.room_name||'TALKZY Room'}</Text>
            {!isMineHeader&&!!room.family_name&&<View style={{marginLeft:5,backgroundColor:'#FFF2D6',borderRadius:10,paddingHorizontal:5,paddingVertical:2,maxWidth:116}}><Text numberOfLines={1} style={{color:'#B8791D',fontSize:8,fontWeight:'900'}}>👑 {room.family_name}</Text></View>}
            {isOwner&&<TouchableOpacity onPress={event=>{event.stopPropagation?.();openRoomSettings(room);}} style={{marginLeft:5,paddingHorizontal:3}}><Text style={{color:'#A68A4D',fontSize:14}}>⚙</Text></TouchableOpacity>}
          </View>
          {!isMineHeader&&<View style={{flexDirection:'row',alignItems:'center',marginTop:5}}>
            <Text style={{fontSize:13}}>{countryFlag}</Text>
            {!!room.country_name&&<Text numberOfLines={1} style={{color:'#A0A7AE',fontSize:9,marginLeft:4}}>{room.country_name}</Text>}
          </View>}
          <Text numberOfLines={1} ellipsizeMode="tail" style={{color:'#9AA1A8',fontSize:isMineHeader?12:10,marginTop:isMineHeader?8:7}}>{room.description||'welcome'}</Text>
        </View>
        <View style={{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',marginTop:isMineHeader?20:5}}>
          <Text style={{color:'#20C99A',fontSize:14,fontWeight:'900',letterSpacing:-3}}>▂▄▆</Text>
          <Text style={{color:'#777F87',fontSize:11,marginLeft:6}}>{room.active_users??0}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}



// =========================================
// ROOM: ROOM INTERIOR
// =========================================

function isTrustedYouTubeNavigation(value) {
  const raw = String(value || '').trim();
  if (raw === 'about:blank') return true;
  const match = raw.match(/^https:\/\/([^/:?#]+)(?::\d+)?(?:[/?#]|$)/i);
  if (!match) return false;
  const host = match[1].toLowerCase();
  return [
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtu.be',
    'www.youtu.be',
    'youtube-nocookie.com',
    'www.youtube-nocookie.com',
    'consent.youtube.com'
  ].includes(host);
}

function extractYouTubeVideoId(value) {
  const raw = String(value || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
  const match = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/i);
  return match ? match[1] : null;
}

async function loadYoutubeState(showErrors = false) {
  if (!selectedRoom?.id) return;
  try {
    setYoutubeLoading(true);
    const result = await api(`/api/rooms/${selectedRoom.id}/youtube`);
    const state = result.state || { video_id: null, queue: [], is_playing: false, current_time_seconds: 0 };
    setYoutubeState(state);
    if (state.video_id) setShowYoutubePanel(true);
    if (state.updated_at && state.updated_at !== youtubeLastUpdateRef.current) {
      youtubeLastUpdateRef.current = state.updated_at;
      const command = state.video_id
        ? `window.talkzySync && window.talkzySync(${Number(state.current_time_seconds || 0)}, ${state.is_playing ? 'true' : 'false'});`
        : '';
      if (command) youtubeWebViewRef.current?.injectJavaScript(command + 'true;');
    }
  } catch (error) {
    if (showErrors) Alert.alert('YouTube', error.message || 'Could not open YouTube for this room.');
  } finally {
    setYoutubeLoading(false);
  }
}

async function saveYoutubeState(nextState) {
  const canControlYoutube = selectedRoom?.owner_id === session?.user?.id || roomPresence.some(person => person.user_id === session?.user?.id && person.presence_role === 'admin');
  if (!canControlYoutube) {
    Alert.alert('YouTube controls restricted', 'Only the original Room Owner and authorized Room Admins can change the shared video or playlist.');
    return false;
  }
  if (!selectedRoom?.id || youtubeSaving) return false;
  try {
    setYoutubeSaving(true);
    const result = await api(`/api/rooms/${selectedRoom.id}/youtube`, {
      method: 'PUT',
      body: JSON.stringify({
        video_id: nextState.video_id || null,
        queue: Array.isArray(nextState.queue) ? nextState.queue.slice(0, nextState.video_id ? 19 : 20) : [],
        is_playing: Boolean(nextState.is_playing),
        current_time_seconds: Math.max(0, Number(nextState.current_time_seconds || 0))
      })
    });
    setYoutubeState(result.state);
    youtubeLastUpdateRef.current = result.state.updated_at;
    if (result.state.video_id) {
      const videoChanged = youtubeLoadedVideoRef.current !== result.state.video_id;
      const js = videoChanged
        ? `window.talkzyLoad && window.talkzyLoad('${result.state.video_id}', ${Number(result.state.current_time_seconds || 0)}, ${result.state.is_playing ? 'true' : 'false'});`
        : `window.talkzySync && window.talkzySync(${Number(result.state.current_time_seconds || 0)}, ${result.state.is_playing ? 'true' : 'false'});`;
      youtubeWebViewRef.current?.injectJavaScript(js + 'true;');
      youtubeLoadedVideoRef.current = result.state.video_id;
      youtubePanelDismissedRef.current = false;
      setShowYoutubePanel(true);
    } else {
      youtubeLoadedVideoRef.current = null;
    }
    return true;
  } catch (error) {
    Alert.alert('YouTube control', error.message || 'Could not update YouTube.');
    return false;
  } finally {
    setYoutubeSaving(false);
  }
}

async function getYoutubeMetadata(videoId) {
  try {
    const response = await fetch('https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + videoId) + '&format=json');
    if (!response.ok) throw new Error('Metadata unavailable');
    const info = await response.json();
    return { video_id: videoId, title: String(info.title || 'YouTube video').slice(0, 120), author_name: info.author_name || '', thumbnail_url: info.thumbnail_url || ('https://img.youtube.com/vi/' + videoId + '/hqdefault.jpg') };
  } catch {
    return { video_id: videoId, title: 'YouTube video', author_name: '', thumbnail_url: 'https://img.youtube.com/vi/' + videoId + '/hqdefault.jpg' };
  }
}

async function addYoutubeItem(item) {
  const canBrowseYoutube = selectedRoom?.owner_id === session?.user?.id || roomPresence.some(person => person.user_id === session?.user?.id && person.presence_role === 'admin');
  if (!canBrowseYoutube) {
    Alert.alert('YouTube access restricted', 'Only the original Room Owner and authorized Room Admins can browse, add or manage shared YouTube content.');
    return;
  }
  const videoId = extractYouTubeVideoId(item?.video_id || item?.url);
  if (!videoId) return Alert.alert('Invalid YouTube link', 'Choose a valid YouTube video.');
  const count = (youtubeState.queue || []).length + (youtubeState.video_id ? 1 : 0);
  if (count >= 20) return Alert.alert('Playlist full', 'The room playlist is limited to 20 videos.');
  const meta = item?.title ? item : await getYoutubeMetadata(videoId);
  const selectedEntry = { video_id: videoId, title: String(meta.title || 'YouTube video').slice(0, 120), added_by: profile?.display_name || session?.user?.email?.split('@')[0] || 'Member' };
  const alreadyPlaying = Boolean(youtubeState.video_id);
  const next = alreadyPlaying
    ? { ...youtubeState, queue: [...(youtubeState.queue || []), selectedEntry] }
    : { ...youtubeState, video_id: videoId, current_title: selectedEntry.title, is_playing: true, current_time_seconds: 0, queue: [...(youtubeState.queue || [])] };
  const saved = await saveYoutubeState(next);
  if (!saved) return;
  setYoutubeSelectedVideo(null);
  setYoutubePickedItem(null);
  setYoutubeUrlInput('');
  setShowYoutubePicker(false);
  setShowYoutubePanel(true);
  Alert.alert(alreadyPlaying ? 'Added to waiting queue' : 'Now playing', alreadyPlaying ? `${meta.title || 'Video'} will play after the current video.` : (meta.title || 'Video added'));
}

async function closeYoutubeScreen() {
  const canClose = selectedRoom?.owner_id === session?.user?.id || roomPresence.some(person => person.user_id === session?.user?.id && person.presence_role === 'admin');
  if (!canClose) {
    Alert.alert('Not allowed', 'Only the Room Owner or an authorized Admin can close the shared YouTube screen.');
    return;
  }
  const preservedQueue = youtubeState.video_id
    ? [{ video_id: youtubeState.video_id, title: youtubeState.current_title || 'Previously playing video', added_by: 'Room playlist' }, ...(youtubeState.queue || [])].slice(0, 20)
    : [...(youtubeState.queue || [])].slice(0, 20);
  const saved = await saveYoutubeState({ ...youtubeState, video_id: null, queue: preservedQueue, is_playing: false, current_time_seconds: 0 });
  if (!saved) return;
  setShowYoutubePanel(false);
  setShowYoutubePicker(false);
  setShowYoutubeQueuePopup(false);
  setShowYoutubeVolumePopup(false);
  setYoutubeSelectedVideo(null);
  setYoutubePickedItem(null);
  setYoutubeUrlInput('');
  youtubePanelDismissedRef.current = true;
}

async function addYoutubeVideo() {
  const videoId = extractYouTubeVideoId(youtubeUrlInput);
  if (!videoId) return Alert.alert('Invalid YouTube link', 'Paste a valid YouTube video URL or 11-character video ID.');
  const meta = await getYoutubeMetadata(videoId);
  await addYoutubeItem(meta);
}

async function updateYoutubeQueue(nextQueue) {
  return saveYoutubeState({ ...youtubeState, queue: nextQueue });
}

async function removeYoutubeQueueItem(index) {
  const nextQueue = [...(youtubeState.queue || [])];
  nextQueue.splice(index, 1);
  await updateYoutubeQueue(nextQueue);
}

async function moveYoutubeQueueItem(index, direction) {
  const nextQueue = [...(youtubeState.queue || [])];
  const target = index + direction;
  if (target < 0 || target >= nextQueue.length) return;
  [nextQueue[index], nextQueue[target]] = [nextQueue[target], nextQueue[index]];
  await updateYoutubeQueue(nextQueue);
}

async function advanceYoutubeQueue() {
  const queue = [...(youtubeState.queue || [])];
  const nextVideo = queue.shift();
  await saveYoutubeState({ ...youtubeState, video_id: nextVideo?.video_id || null, current_title: nextVideo?.title || null, queue, is_playing: Boolean(nextVideo), current_time_seconds: 0 });
}

useEffect(() => {
  if (!micGame || micGame.phase !== 'spinning') return;
  const roomId = micGame.roomId;
  const gameKind = micGame.kind;
  const spinInterval = setInterval(() => {
    setMicGame(current => {
      if (!current || current.phase !== 'spinning' || current.roomId !== roomId) return current;
      return {
        ...current,
        value: gameKind === 'Lucky Number'
          ? String(Math.floor(Math.random() * 1000)).padStart(3, '0')
          : String(1 + Math.floor(Math.random() * 6))
      };
    });
  }, 85);

  const finishTimer = setTimeout(() => {
    clearInterval(spinInterval);
    const finalValue = gameKind === 'Lucky Number'
      ? String(Math.floor(Math.random() * 1000)).padStart(3, '0')
      : String(1 + Math.floor(Math.random() * 6));
    setMicGame(current => current && current.roomId === roomId
      ? { ...current, phase: 'result', value: finalValue }
      : current);

    (async () => {
      try {
        const chatText = gameKind === 'Lucky Number'
          ? `🍀 Lucky Number: ${finalValue}`
          : `🎲 Dice: ${finalValue}`;
        await api(`/api/rooms/${roomId}/messages`, {
          method: 'POST',
          body: JSON.stringify({ type: 'text', text: chatText })
        });
        await loadRoomMessages(roomId);
      } catch (error) {
        Alert.alert('Game result', 'The result appeared on your mic, but could not be posted in chat.');
      }
    })();
  }, 2300);

  return () => {
    clearInterval(spinInterval);
    clearTimeout(finishTimer);
  };
}, [micGame?.roomId, micGame?.kind, micGame?.phase]);

useEffect(() => {
  if (!micGame || micGame.phase !== 'result') return;
  const clearTimer = setTimeout(() => setMicGame(null), 4500);
  return () => clearTimeout(clearTimer);
}, [micGame?.phase, micGame?.roomId]);

async function sendRoomChatMessage() {
  const message = roomChatText.trim();
  if (!message || !selectedRoom?.id) return;
  if (isRoomTourist && !touristsSendText) {
    return Alert.alert('Text messages disabled', 'The room owner does not allow tourists to send text messages.');
  }
  const roomId = selectedRoom.id;
  try {
    const result = await api(`/api/rooms/${roomId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ type: 'text', text: message })
    });
    const item = result.message;
    if (roomChatActiveRoomIdRef.current === roomId) {
      setRoomChatMessages(prev => prev.some(existing => existing.id === item.id) ? prev : [...prev, {
        id: item.id, roomId, text: item.message_text, sender: profile?.display_name || displayName || 'You',
        senderId: session?.user?.id
      }]);
      setRoomChatText('');
    }
  } catch (error) {
    Alert.alert('Message not sent', error.message || 'Could not send your message.');
  }
}

function renderRoomInterior() {
  // Shadow the global palette only inside this room renderer.
  const C = ROOM_C;
  if (!selectedRoom) {
    return (
      <Card>
        <Heading>Room not selected</Heading>
        <Button
          title="Back to Rooms"
          onPress={() => setScreen('main')}
        />
      </Card>
    );
  }

  const roomIsLocked = selectedRoom.room_type === 'locked';
  // Reserve a fixed vertical footprint for the microphone seats. The chat feed
  // below absorbs the remaining room height, so 14/17-mic rows never drift.
  const configuredMicRows = (MIC_LAYOUTS[micLayout] || MIC_LAYOUTS.eight).rows;
  const visibleMicRows = youtubeScreenVisible
    ? Array.from({ length: Math.ceil(configuredMicRows.flat().length / 8) }, (_, index) => configuredMicRows.flat().slice(index * 8, (index + 1) * 8)).filter(row => row.length > 0)
    : configuredMicRows.filter(row => row.length > 0);
  const micSeatRowHeight = youtubeScreenVisible ? 38 : (micCount >= 17 ? 72 : micCount >= 14 ? 78 : 94);
  const micSeatRowGap = youtubeScreenVisible ? 3 : (micCount >= 14 ? 4 : 7);
  const micSeatAreaHeight = 6 + visibleMicRows.length * (micSeatRowHeight + micSeatRowGap);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, minHeight: 0 }}>
      <RoomLevelPanel key={selectedRoom?.id || selectedRoom?.room_talkzy_id || 'active-room'} visible={showRoomLevel} room={selectedRoom} client={supabase} api={api} onRoomUpdated={levelState => setSelectedRoom(previous => previous?.id === selectedRoom?.id ? { ...previous, ...levelState } : previous)} onClose={() => setShowRoomLevel(false)} />
      {!roomThemePreviewUri && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#061522', overflow: 'hidden' }}>
          {/* Layered ambient lighting creates a full-screen voice lounge rather than a flat black panel. */}
          <View style={{ position: 'absolute', width: 310, height: 310, borderRadius: 155, top: -145, left: -105, backgroundColor: 'rgba(24,143,190,0.24)' }} />
          <View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 130, top: '28%', right: -150, backgroundColor: 'rgba(54,91,190,0.20)' }} />
          <View style={{ position: 'absolute', width: 300, height: 300, borderRadius: 150, bottom: -190, left: '18%', backgroundColor: 'rgba(25,172,177,0.16)' }} />
          <View style={{ position: 'absolute', width: '145%', height: 1, top: '18%', left: '-18%', backgroundColor: 'rgba(105,218,244,0.20)', transform: [{ rotate: '-17deg' }] }} />
          <View style={{ position: 'absolute', width: '118%', height: 1, top: '43%', left: '-8%', backgroundColor: 'rgba(105,218,244,0.12)', transform: [{ rotate: '11deg' }] }} />
          <View style={{ position: 'absolute', width: '132%', height: 1, top: '69%', left: '-15%', backgroundColor: 'rgba(105,218,244,0.15)', transform: [{ rotate: '-9deg' }] }} />
          <View style={{ position: 'absolute', width: 1, height: '68%', top: '8%', left: '23%', backgroundColor: 'rgba(105,218,244,0.07)', transform: [{ rotate: '24deg' }] }} />
          <View style={{ position: 'absolute', width: 1, height: '74%', top: '22%', right: '19%', backgroundColor: 'rgba(105,218,244,0.08)', transform: [{ rotate: '-21deg' }] }} />
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(1,8,18,0.24)' }} />
        </View>
      )}
      {roomThemePreviewUri && (
        <>
          <Image source={{ uri: roomThemePreviewUri }} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', opacity: 0.72 }} />
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(5,8,18,0.24)' }} />
          <TouchableOpacity onPress={() => { setRoomThemePreviewUri(null); setRoomThemePage('custom'); setShowRoomThemeMenu(true); }} style={{ position: 'absolute', right: 12, bottom: Platform.OS === 'android' ? 100 : 78, zIndex: 80, elevation: 30, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 22, backgroundColor: '#5B45A8', borderWidth: 1, borderColor: '#D0C3FF' }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 12 }}>End Preview</Text>
          </TouchableOpacity>
        </>
      )}


      {/* ROOM HEADER */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 12,
          paddingVertical: 12,
        }}
      >

        {/* ROOM DP — square identity tile with a champagne-gold frame; tap for room information */}
        <TouchableOpacity
          activeOpacity={0.86}
          onPress={() => openRoomDetails(selectedRoom)}
          accessibilityRole="button"
          accessibilityLabel="Open room information"
          style={{ width: 48, height: 48, borderRadius: 9, marginRight: 8, padding: 2, borderWidth: 1, borderColor: C.gold, backgroundColor: '#17120A', alignItems: 'center', justifyContent: 'center', shadowColor: C.gold, shadowOpacity: 0.18, shadowRadius: 5, elevation: 3 }}
        >
          {selectedRoom.room_dp_url ? (
            <Image source={{ uri: selectedRoom.room_dp_url }} style={{ width: 42, height: 42, borderRadius: 6, borderWidth: 1, borderColor: '#8F713D' }} />
          ) : (
            <View style={{ width: 42, height: 42, borderRadius: 6, backgroundColor: '#211A10', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 25, color: C.gold }}>♬</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* ROOM DETAILS: name, optional family tag, then ID and level on one row */}
<View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
  <TouchableOpacity
    onPress={() => openRoomDetails(selectedRoom)}
    style={{ alignSelf: 'stretch', minWidth: 0, flexDirection: 'row', alignItems: 'center' }}
  >
    <Text
      style={{
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '900',
        letterSpacing: 0.15,
        flexShrink: 1
      }}
      numberOfLines={1}
    >
      {selectedRoom.room_name || selectedRoom.name || 'Room'}
    </Text>
    {selectedRoom.family_name ? (
      <View
        style={{
          marginLeft: 5,
          paddingHorizontal: 6,
          paddingVertical: 3,
          borderRadius: 7,
          backgroundColor: C.panel2,
          borderWidth: 1,
          borderColor: C.line,
          flexShrink: 1,
          maxWidth: '55%'
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            color: C.text,
            fontSize: 9,
            fontWeight: '800'
          }}
        >
          🏷️ {selectedRoom.family_name}
        </Text>
      </View>
    ) : null}
  </TouchableOpacity>

  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
    <Text
      numberOfLines={1}
      style={{
        color: '#C4B89F',
        fontSize: 10,
        flexShrink: 1
      }}
    >
      ID: {selectedRoom.room_talkzy_id || '—'}
    </Text>
    <TouchableOpacity
      onPress={() => setShowRoomLevel(true)}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`Room Level ${Number(selectedRoom.room_level ?? selectedRoom.level ?? 0) || 0}`}
      style={{ marginLeft: 7, flexShrink: 0 }}
    >
      <Image
        source={[require('./assets/lv 0.png'), require('./assets/lv 1.png'), require('./assets/lv 2.png'), require('./assets/lv 3.png'), require('./assets/lv 4.png'), require('./assets/lv 5.png'), require('./assets/lv 6.png')][Math.max(0, Math.min(6, Number(selectedRoom.room_level ?? selectedRoom.level ?? 0) || 0))]}
        style={{ width: 40, height: 28 }}
        resizeMode="contain"
      />
    </TouchableOpacity>
  </View>

  {isRoomTourist && (
    <Text style={{ color: '#F2C56B', fontSize: 8, fontWeight: '900', marginTop: 1, letterSpacing: 0.5 }}>
      TOURIST VISIT · NOT A MEMBER
    </Text>
  )}
</View>

        {/* TOP-RIGHT ROOM ACTIONS + LIVE USERS PREVIEW */}
        <View style={{ alignItems: 'flex-end', marginLeft: 5 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* ROOM TYPE + MICROPHONE LAYOUT */}
            <TouchableOpacity
              onPress={() => setShowMicCountPicker(true)}
              activeOpacity={0.75}
              style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 19 }}>🏠</Text>
            </TouchableOpacity>

            {/* SHARE */}
            <TouchableOpacity
              activeOpacity={0.75}
              style={{ width: 34, height: 34, marginLeft: 6, borderRadius: 11, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}
              onPress={async () => {
                try {
                  await Share.share({ message: `Join my room "${selectedRoom.room_name}" on TALKZY!` });
                } catch (error) {
                  console.log('Room share error:', error.message);
                }
              }}
            >
              <Text style={{ fontSize: 19, color: C.text }}>↗</Text>
            </TouchableOpacity>

            {/* POWER / EXIT MENU */}
            <TouchableOpacity
              activeOpacity={0.75}
              style={{ width: 34, height: 34, marginLeft: 6, borderRadius: 11, backgroundColor: 'rgba(255, 82, 82, 0.12)', borderWidth: 1, borderColor: 'rgba(255, 82, 82, 0.28)', alignItems: 'center', justifyContent: 'center' }}
              onPress={() => setShowRoomMenu(!showRoomMenu)}
            >
              <Text style={{ fontSize: 21, color: '#FF6666' }}>⏻</Text>
            </TouchableOpacity>
          </View>

          {/* LIVE ROOM USERS PREVIEW */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              setShowRoomUsers(true);
              loadRoomPresence(selectedRoom.id, true);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', marginTop: 7, paddingVertical: 3, paddingHorizontal: 5, borderRadius: 12, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}
          >
            <Text style={{ color: C.muted, fontSize: 12, marginRight: 4 }}>👥</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 5 }}>
              {roomPresence.slice(0, 4).map((person, index) => (
                <View key={person.user_id} style={{ width: 19, height: 19, borderRadius: 10, overflow: 'hidden', borderWidth: 1.5, borderColor: C.panel2, marginLeft: index === 0 ? 0 : -5, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                  {person.avatar_url ? (
                    <Image source={{ uri: person.avatar_url }} style={{ width: 19, height: 19 }} />
                  ) : (
                    <Text style={{ color: C.text, fontSize: 8, fontWeight: '900' }}>{(person.display_name || 'U').slice(0, 1).toUpperCase()}</Text>
                  )}
                </View>
              ))}
            </View>
            <Text style={{ color: C.text, fontSize: 10, fontWeight: '900' }}>{roomPresence.length}</Text>
          </TouchableOpacity>
        </View>

            </View>

      {/* YOUTUBE QUICK CONTROLS — shown only while the shared screen is open */}
      {youtubeScreenVisible && (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginHorizontal: 12, marginTop: 4, marginBottom: 1, gap: 5 }}>
          <TouchableOpacity onPress={() => loadYoutubeState(true)} style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: '#211A10', borderWidth: 1, borderColor: '#53658C', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#F7F0E2', fontSize: 11, lineHeight: 13 }}>↻</Text>
          </TouchableOpacity>
          {(selectedRoom?.owner_id === session?.user?.id || roomPresence.some(person => person.user_id === session?.user?.id && person.presence_role === 'admin')) && (
            <TouchableOpacity onPress={() => setShowYoutubeQueuePopup(true)} style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: '#211A10', borderWidth: 1, borderColor: '#53658C', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#F7F0E2', fontSize: 10, lineHeight: 12 }}>☷</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => setShowYoutubeVolumePopup(true)} style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: '#211A10', borderWidth: 1, borderColor: '#53658C', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#F7F0E2', fontSize: 10, lineHeight: 12 }}>◖))</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* SHARED YOUTUBE SCREEN — visible to the room while active, or locally when opened by a controller */}
      {youtubeScreenVisible && (
      <View style={{ marginHorizontal: 10, marginTop: 5, marginBottom: 5, height: 170, backgroundColor: '#050914', borderRadius: 13, borderWidth: 1, borderColor: '#8F713D', overflow: 'hidden' }}>
          {(selectedRoom?.owner_id === session?.user?.id || roomPresence.some(person => person.user_id === session?.user?.id && person.presence_role === 'admin')) && (
            <TouchableOpacity onPress={closeYoutubeScreen} style={{ position: 'absolute', zIndex: 5, top: 7, right: 7, width: 27, height: 27, borderRadius: 14, backgroundColor: 'rgba(9,12,25,0.88)', borderWidth: 1, borderColor: '#E8C982', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 17, lineHeight: 20, fontWeight: '900' }}>✕</Text>
            </TouchableOpacity>
          )}
          {youtubeState.video_id ? (
            <WebView key={youtubeState.video_id} ref={youtubeWebViewRef} source={{ html: YOUTUBE_PLAYER_HTML }} originWhitelist={['https://www.youtube.com', 'https://www.youtube-nocookie.com', 'about:blank']} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false}
              onShouldStartLoadWithRequest={(request) => isTrustedYouTubeNavigation(request?.url)}
              onMessage={(event) => {
                const message = String(event.nativeEvent.data || '');
                if (message === 'ready' && youtubeState.video_id) {
                  youtubeLoadedVideoRef.current = youtubeState.video_id;
                  youtubeWebViewRef.current?.injectJavaScript(`window.talkzyLoad && window.talkzyLoad('${youtubeState.video_id}', ${Number(youtubeState.current_time_seconds || 0)}, ${youtubeState.is_playing ? 'true' : 'false'});window.talkzySetVolume && window.talkzySetVolume(${youtubeVolume});` + 'true;');
                } else if (message.startsWith('time:')) {
                  const isController = selectedRoom?.owner_id === session?.user?.id || roomPresence.find(person => person.user_id === session?.user?.id)?.presence_role === 'admin';
                  const now = Date.now();
                  if (isController && now - youtubeLastPositionWriteRef.current > 9000) {
                    youtubeLastPositionWriteRef.current = now;
                    const seconds = Number(message.slice(5));
                    if (Number.isFinite(seconds)) saveYoutubeState({ ...youtubeState, current_time_seconds: seconds });
                  }
                } else if (message === 'ended') {
                  const isController = selectedRoom?.owner_id === session?.user?.id || roomPresence.find(person => person.user_id === session?.user?.id)?.presence_role === 'admin';
                  if (isController) advanceYoutubeQueue();
                }
              }}
              style={{ flex: 1, backgroundColor: '#000' }} />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 }}>
              <Text style={{ color: '#E8D7B1', fontSize: 13, fontWeight: '900', marginBottom: 6 }}>TALKZY · SHARED YOUTUBE</Text>
              <Text style={{ color: '#B7A98F', fontSize: 11, textAlign: 'center' }}>
                {selectedRoom?.owner_id === session?.user?.id || roomPresence.some(person => person.user_id === session?.user?.id && person.presence_role === 'admin')
                  ? 'Choose Music or Video, select a result, then press ADD to start playback here.'
                  : 'Waiting for the Room Owner or an authorized Admin to add music or video.'}
              </Text>
            </View>
          )}
        </View>
      )}
      {/* The waiting queue is intentionally available only from the owner/admin queue icon. */}

      {/* OWNER / ADMIN QUEUE POPUP */}
      <Modal visible={showYoutubeQueuePopup} transparent animationType="fade" onRequestClose={() => setShowYoutubeQueuePopup(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(2,4,12,0.82)', justifyContent: 'center', padding: 20 }}>
          <View style={{ maxHeight: '70%', backgroundColor: '#14110D', borderRadius: 18, borderWidth: 1, borderColor: '#8F713D', padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ color: '#F5F6FF', fontSize: 14, fontWeight: '900' }}>YOUTUBE QUEUE · {youtubeState.queue?.length || 0}</Text>
              <TouchableOpacity onPress={() => setShowYoutubeQueuePopup(false)}><Text style={{ color: '#C4B89F', fontSize: 20 }}>✕</Text></TouchableOpacity>
            </View>
            <ScrollView>
              {(youtubeState.queue || []).length === 0 ? (
                <Text style={{ color: '#B7A98F', fontSize: 12, textAlign: 'center', paddingVertical: 22 }}>No videos waiting in the queue.</Text>
              ) : (youtubeState.queue || []).map((item, index) => (
                <View key={`${item.video_id || 'video'}-${index}`} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: index ? 1 : 0, borderTopColor: '#5A4528' }}>
                  <Text numberOfLines={2} style={{ color: '#F7F0E2', fontSize: 11, flex: 1, paddingRight: 8 }}>{index + 1}. {item.title || 'YouTube video'}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <TouchableOpacity disabled={index === 0 || youtubeSaving} onPress={() => moveYoutubeQueueItem(index, -1)} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: '#302719', opacity: index === 0 ? 0.35 : 1 }}><Text style={{ color: '#E3E8FF', fontSize: 11, fontWeight: '900' }}>↑</Text></TouchableOpacity>
                    <TouchableOpacity disabled={index === youtubeState.queue.length - 1 || youtubeSaving} onPress={() => moveYoutubeQueueItem(index, 1)} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: '#302719', opacity: index === youtubeState.queue.length - 1 ? 0.35 : 1 }}><Text style={{ color: '#E3E8FF', fontSize: 11, fontWeight: '900' }}>↓</Text></TouchableOpacity>
                    <TouchableOpacity disabled={youtubeSaving} onPress={() => removeYoutubeQueueItem(index)} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: '#48263A' }}><Text style={{ color: '#FFB5C5', fontSize: 10, fontWeight: '900' }}>✕</Text></TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* PERSONAL VOLUME POPUP — affects only this participant's local player */}
      <Modal visible={showYoutubeVolumePopup} transparent animationType="fade" onRequestClose={() => setShowYoutubeVolumePopup(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(2,4,12,0.82)', justifyContent: 'center', padding: 28 }}>
          <View style={{ backgroundColor: '#14110D', borderRadius: 18, borderWidth: 1, borderColor: '#8F713D', padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <Text style={{ color: '#F5F6FF', fontSize: 14, fontWeight: '900' }}>MY YOUTUBE VOLUME</Text>
              <TouchableOpacity onPress={() => setShowYoutubeVolumePopup(false)}><Text style={{ color: '#C4B89F', fontSize: 20 }}>✕</Text></TouchableOpacity>
            </View>
            <Text style={{ color: '#E8D7B1', fontSize: 13, textAlign: 'center', marginBottom: 14 }}>{youtubeVolume}%</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <TouchableOpacity onPress={() => { const v = Math.max(0, youtubeVolume - 10); setYoutubeVolume(v); youtubeWebViewRef.current?.injectJavaScript(`window.talkzySetVolume && window.talkzySetVolume(${v});true;`); }} style={{ width: 42, height: 38, borderRadius: 10, backgroundColor: '#302719', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 20 }}>−</Text></TouchableOpacity>
              <View style={{ flex: 1, marginHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
                {[0,20,40,60,80,100].map(v => <TouchableOpacity key={v} onPress={() => { setYoutubeVolume(v); youtubeWebViewRef.current?.injectJavaScript(`window.talkzySetVolume && window.talkzySetVolume(${v});true;`); }} style={{ width: 8, height: 22, borderRadius: 4, backgroundColor: youtubeVolume >= v ? '#D8B66D' : '#5A4528' }} />)}
              </View>
              <TouchableOpacity onPress={() => { const v = Math.min(100, youtubeVolume + 10); setYoutubeVolume(v); youtubeWebViewRef.current?.injectJavaScript(`window.talkzySetVolume && window.talkzySetVolume(${v});true;`); }} style={{ width: 42, height: 38, borderRadius: 10, backgroundColor: '#302719', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 20 }}>＋</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* YOUTUBE SEARCH PICKER — separate popup for controllers */}
      <Modal visible={showYoutubePicker} transparent animationType="slide" onRequestClose={() => { setShowYoutubePicker(false); setYoutubePickedItem(null); }}>
        <View style={{ flex: 1, backgroundColor: 'rgba(2,4,12,0.88)', justifyContent: 'flex-end' }}>
          <View style={{ height: '88%', backgroundColor: '#14110D', borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, borderColor: '#8F713D', overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 13, backgroundColor: '#201A12' }}>
              <Text style={{ color: '#F7F0E2', fontSize: 15, fontWeight: '900' }}>Choose YouTube content</Text>
              <TouchableOpacity onPress={() => { setShowYoutubePicker(false); setYoutubePickedItem(null); }}><Text style={{ color: '#C4B89F', fontSize: 22 }}>✕</Text></TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', padding: 8, gap: 6 }}>
              {['Music', 'Video'].map(tab => (
                <TouchableOpacity key={tab} onPress={() => { setYoutubeBrowseTab(tab); setYoutubeSearchQuery(''); setYoutubePickedItem(null); setYoutubeBrowseUrl('https://www.youtube.com/results?search_query=' + encodeURIComponent(tab === 'Music' ? 'music' : 'video')); }}
                  style={{ flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', backgroundColor: youtubeBrowseTab === tab ? '#8F713D' : '#211A10', borderWidth: 1, borderColor: youtubeBrowseTab === tab ? '#D8B66D' : '#5A4528' }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>{tab === 'Music' ? '♫ MUSIC' : '▶ VIDEO'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 9, marginBottom: 8, gap: 6 }}>
              <TextInput value={youtubeSearchQuery} onChangeText={setYoutubeSearchQuery} placeholder={youtubeBrowseTab === 'Music' ? 'Search music…' : 'Search videos…'} placeholderTextColor="#8290AE" autoCapitalize="none" returnKeyType="search"
                onSubmitEditing={() => { const q = youtubeSearchQuery.trim() || (youtubeBrowseTab === 'Music' ? 'music' : 'video'); setYoutubePickedItem(null); setYoutubeBrowseUrl('https://www.youtube.com/results?search_query=' + encodeURIComponent(q)); }}
                style={{ flex: 1, color: '#FFFFFF', fontSize: 12, paddingVertical: 10, paddingHorizontal: 10, backgroundColor: '#080706', borderRadius: 8, borderWidth: 1, borderColor: '#5A4528' }} />
              <TouchableOpacity onPress={() => { const q = youtubeSearchQuery.trim() || (youtubeBrowseTab === 'Music' ? 'music' : 'video'); setYoutubePickedItem(null); setYoutubeBrowseUrl('https://www.youtube.com/results?search_query=' + encodeURIComponent(q)); }}
                style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, backgroundColor: '#D8B45D' }}>
                <Text style={{ color: '#211A12', fontSize: 11, fontWeight: '900' }}>SEARCH</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1, marginHorizontal: 9, marginBottom: 8, borderRadius: 9, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
              <WebView ref={youtubeBrowseWebViewRef} source={{ uri: youtubeBrowseUrl || ('https://www.youtube.com/results?search_query=' + encodeURIComponent(youtubeBrowseTab === 'Music' ? 'music' : 'video')) }} originWhitelist={['*']} setSupportMultipleWindows={false} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback
                injectedJavaScriptBeforeContentLoaded={`(function(){if(window.__talkzyPickerInstalled)return;window.__talkzyPickerInstalled=true;function pick(e){var n=e.target;var a=n&&n.closest?n.closest('a[href]'):null;var h=(a&&a.href)||'';var id=(n&&n.closest&&n.closest('[data-video-id]')&&n.closest('[data-video-id]').getAttribute('data-video-id'))||'';var m=h.match(/[?&]v=([A-Za-z0-9_-]{11})/)||h.match(/youtu\\.be\\/([A-Za-z0-9_-]{11})/)||h.match(/\\/shorts\\/([A-Za-z0-9_-]{11})/)||h.match(/\\/embed\\/([A-Za-z0-9_-]{11})/);id=(m&&m[1])||id;if(id&&/^[A-Za-z0-9_-]{11}$/.test(id)){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage('talkzy-select:'+id);}}document.addEventListener('click',pick,true);})();true;`}
                onMessage={(event) => {
                  const message = String(event.nativeEvent.data || '');
                  if (message.startsWith('talkzy-select:')) {
                    const id = message.slice('talkzy-select:'.length).trim();
                    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
                      setYoutubePickedItem({ video_id: id, title: 'Loading selected video…' });
                      getYoutubeMetadata(id).then(meta => setYoutubePickedItem(meta));
                    }
                  }
                }}
                onShouldStartLoadWithRequest={(request) => {
                  const url = String(request?.url || '');
                  const id = extractYouTubeVideoId(url);
                  // Keep video selection inside TALKZY: capture video links instead of
                  // allowing Android to hand them to the installed YouTube app.
                  if (id && /(?:watch|youtu\.be|shorts|\/embed\/|\/live\/)/i.test(url)) {
                    setYoutubePickedItem({ video_id: id, title: 'Loading selected video…' });
                    getYoutubeMetadata(id).then(meta => setYoutubePickedItem(meta));
                    return false;
                  }
                  // The picker is an in-app browser only. Never hand untrusted redirects
                  // or external links to Android's intent resolver.
                  return isTrustedYouTubeNavigation(url);
                }}
                onOpenWindow={(event) => {
                  const url = String(event?.nativeEvent?.targetUrl || '');
                  const id = extractYouTubeVideoId(url);
                  if (id) {
                    setYoutubePickedItem({ video_id: id, title: 'Loading selected video…' });
                    getYoutubeMetadata(id).then(meta => setYoutubePickedItem(meta));
                  } else if (isTrustedYouTubeNavigation(url)) {
                    setYoutubeBrowseUrl(url);
                  }
                }}
                style={{ flex: 1 }} />
            </View>
            <View style={{ paddingHorizontal: 12, paddingBottom: 14, paddingTop: 8, backgroundColor: '#201A12', borderTopWidth: 1, borderTopColor: '#5A4528' }}>
              <Text numberOfLines={1} style={{ color: youtubePickedItem ? '#FFFFFF' : '#B7A98F', fontWeight: '800', fontSize: 11, marginBottom: 7 }}>
                {youtubePickedItem ? 'SELECTED: ' + (youtubePickedItem.title || 'YouTube video') : 'Select a video above to add it to the room'}
              </Text>
              <TouchableOpacity disabled={!youtubePickedItem || youtubeSaving} onPress={() => youtubePickedItem && addYoutubeItem(youtubePickedItem)} style={{ backgroundColor: youtubePickedItem ? '#8F713D' : '#302719', borderColor: youtubePickedItem ? '#E8C982' : '#5A4528', borderWidth: 1, borderRadius: 12, paddingVertical: 13, alignItems: 'center', opacity: youtubePickedItem && !youtubeSaving ? 1 : 0.65 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>{youtubeSaving ? 'ADDING…' : '＋ ADD ' + (youtubeBrowseTab === 'Music' ? 'SONG' : 'VIDEO')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {/* ROOM TROPHY — permanent lifetime total; tap to view sender activity */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          setRoomTrophyPeriod('daily');
          setShowRoomTrophyPopup(true);
        }}
        style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingTop: 2, paddingBottom: 0, marginTop: -5 }}
      >
        <Text style={{ fontSize: 13, lineHeight: 15 }}>🏆</Text>
        <Text style={{ color: C.text, fontSize: 11, lineHeight: 14, fontWeight: 'bold', marginLeft: 4 }}>
          {Number(roomTrophyDisplay || 0).toLocaleString('en-IN')}
        </Text>
      </TouchableOpacity>
      <Modal visible={showRoomTrophyPopup} transparent animationType="slide" onRequestClose={() => setShowRoomTrophyPopup(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.62)' }}>
          <Pressable onPress={() => setShowRoomTrophyPopup(false)} style={{ flex: 1 }} />
          <View style={{ maxHeight: '78%', minHeight: '48%', backgroundColor: '#0B1726', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: '#31516A', paddingTop: 15, paddingHorizontal: 16, paddingBottom: 22 }}>
            <View style={{ alignItems: 'center', marginBottom: 12 }}>
              <View style={{ width: 42, height: 4, borderRadius: 3, backgroundColor: '#54758A' }} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 5 }}>
              <Text style={{ fontSize: 19 }}>🏆</Text>
              <Text style={{ color: '#F4D18B', fontSize: 17, fontWeight: '900', marginLeft: 7 }}>ROOM TROPHY</Text>
            </View>
            <View style={{ flexDirection: 'row', backgroundColor: '#12283A', borderRadius: 12, padding: 4, marginBottom: 13 }}>
              {['daily', 'weekly', 'monthly'].map(period => (
                <TouchableOpacity key={period} onPress={() => setRoomTrophyPeriod(period)} style={{ flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center', backgroundColor: roomTrophyPeriod === period ? '#D6A64D' : 'transparent' }}>
                  <Text style={{ color: roomTrophyPeriod === period ? '#17202A' : '#C3D5E0', fontSize: 12, fontWeight: '900', textTransform: 'capitalize' }}>{period}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {roomTrophyLeaderboardLoading ? <ActivityIndicator color="#D6A64D" style={{ marginTop: 24 }} /> : roomTrophyLeaderboardError ? (
              <Text style={{ color: '#F29AA5', textAlign: 'center', paddingVertical: 22 }}>{roomTrophyLeaderboardError}</Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {roomTrophyLeaderboard.length ? roomTrophyLeaderboard.map((entry, index) => (
                  <View key={entry.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#20384A' }}>
                    <Text style={{ color: index < 3 ? '#F4D18B' : '#AFC4D2', width: 25, fontSize: 12, fontWeight: '900' }}>{index + 1}</Text>
                    {entry.avatar_url ? <Image source={{ uri: entry.avatar_url }} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#20384A' }} /> : <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#20384A', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#D7E6EF', fontWeight: '900' }}>{(entry.display_name || '?').slice(0,1).toUpperCase()}</Text></View>}
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text numberOfLines={1} style={{ color: '#F0F6FA', fontSize: 12, fontWeight: '800' }}>{entry.display_name || 'TALKZY User'}</Text>
                    </View>
                    <Text style={{ color: '#F4D18B', fontSize: 12, fontWeight: '900' }}>{Number(entry.gold_coins || 0).toLocaleString('en-IN')}</Text>
                  </View>
                )) : <Text style={{ color: '#AFC4D2', textAlign: 'center', paddingVertical: 28 }}>No Gold Coins sent during this period.</Text>}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>


           {/* MICROPHONE SEATS */}
<View
  style={{ height: micSeatAreaHeight, flexGrow: 0, flexShrink: 0, alignSelf: 'stretch', paddingHorizontal: 12, paddingTop: youtubeScreenVisible ? 3 : 4, paddingBottom: 2 }}
>
  {visibleMicRows.map((rowSeats, rowIndex) => {
    const layoutRows = configuredMicRows;
    const maxSeatsPerRow = Math.max(...layoutRows.map(row => row.length));
    const isTopCoupleRow = !youtubeScreenVisible && rowIndex === 0 && rowSeats.length === 2;
    // Give each couple seat the same column width as a regular seat below.
    const couplePairWidth = `${200 / maxSeatsPerRow}%`;
    return (
    <View key={rowIndex} style={{ width: isTopCoupleRow ? couplePairWidth : '100%', flexShrink: 0, alignSelf: 'center', flexDirection: 'row', justifyContent: 'center', alignItems: 'stretch', backgroundColor: isTopCoupleRow ? 'transparent' : youtubeScreenVisible ? '#360D14' : 'transparent', borderWidth: isTopCoupleRow ? 0 : youtubeScreenVisible ? 1.5 : 0, borderColor: '#B88743', borderRadius: youtubeScreenVisible ? 10 : 0, paddingHorizontal: youtubeScreenVisible && !isTopCoupleRow ? 2 : 0, paddingTop: youtubeScreenVisible && !isTopCoupleRow ? 2 : 0, paddingBottom: youtubeScreenVisible && !isTopCoupleRow ? 2 : 0, marginBottom: micSeatRowGap, shadowColor: youtubeScreenVisible && !isTopCoupleRow ? '#D5A64E' : 'transparent', shadowOpacity: youtubeScreenVisible && !isTopCoupleRow ? 0.22 : 0, shadowRadius: youtubeScreenVisible && !isTopCoupleRow ? 7 : 0, elevation: youtubeScreenVisible && !isTopCoupleRow ? 4 : 0 }}>
      {rowSeats.map((seat) => {

    const occupiedSeat = micSeats.find(
      item => item.seat_number === seat
    );

    const isMySeat =
      occupiedSeat?.user_id === session?.user?.id;

    const isOccupied = !!occupiedSeat;
    const seatControl = micControls.find(item => item.seat_number === seat) || {};
    const seatIsClosed = !!seatControl.seat_closed;
    const seatMicIsClosed = !!seatControl.mic_closed;
    const isRoomOwner = selectedRoom?.owner_id === session?.user?.id;
    const isRoomAdmin = roomPresence.some(person => person.user_id === session?.user?.id && person.presence_role === 'admin');
    const canControlMics = isRoomOwner || isRoomAdmin;

    return (
      <TouchableOpacity
        key={seat}
        disabled={isRoomTourist && !touristsOnMic && !canControlMics}
        onPress={async () => {
          if (canControlMics) { setMicControlSeat(seat); setShowMicControlPopup(true); return; }
          if (seatIsClosed) { Alert.alert('Seat closed', 'The room owner or admin has closed this seat.'); return; }
          // Occupied by another person: no request needed.
          if (isOccupied && !isMySeat) {
            Alert.alert(
              'Seat occupied',
              `${occupiedSeat.display_name || 'Someone'} is already on this microphone.`
            );
            return;
          }

          const roomId = selectedRoom.id;
          const userId = session?.user?.id;
          const previousSeats = micSeats;
          const actionVersion = ++micSeatActionVersionRef.current;
          const isCurrentRoomAction = () =>
            actionVersion === micSeatActionVersionRef.current &&
            activeAuthUserIdRef.current === userId &&
            roomChatActiveRoomIdRef.current === roomId;

          // Invalidate any in-flight seat fetch before applying this tap.
          ++micSeatLoadVersionRef.current;
          if (roomChatActiveRoomIdRef.current !== roomId) return;
          beginMicSeatAction();

          try {
            // Optimistic UI: update the seat immediately.
            if (isMySeat) {
              setMicSeats(current => current.filter(
                item => item.user_id !== userId
              ));
              setIsOnMic(false);
              setMyMicSeat(null);
              setIsMicMuted(false);

              await api(`/api/rooms/${roomId}/mic-seats`, {
                method: 'DELETE'
              });
              return;
            }

            const preservedMute = isMicMuted;
            const optimisticSeat = {
              room_id: roomId,
              seat_number: seat,
              user_id: userId,
              display_name: profile?.display_name || displayName || 'You',
              avatar_url: profile?.avatar_url || avatarUri || null,
              is_muted: preservedMute
            };

            setMicSeats(current => [
              ...current.filter(item => item.user_id !== userId),
              optimisticSeat
            ]);
            setIsOnMic(true);
            setMyMicSeat(seat);
            setIsMicMuted(preservedMute);

            await api(
              `/api/rooms/${roomId}/mic-seats/${seat}`,
              { method: 'POST' }
            );
            // Realtime sync updates other participants. Avoid an extra GET here.
          } catch (error) {
            if (!isCurrentRoomAction()) return;
            // Restore authoritative server state if the action fails.
            setMicSeats(previousSeats);
            await loadRoomMicSeats(roomId);
            if (isCurrentRoomAction()) Alert.alert(
              'Microphone error',
              error.message || 'Could not change microphone seat.'
            );
          } finally {
            endMicSeatAction();
          }
        }}
        style={{
          opacity: (isRoomTourist && !touristsOnMic) || (seatIsClosed && !canControlMics) ? 0.4 : 1,
          width: isTopCoupleRow ? '50%' : `${100 / Math.max(...(MIC_LAYOUTS[micLayout] || MIC_LAYOUTS.eight).rows.map(row => row.length))}%`,
          height: micSeatRowHeight,
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'flex-start',
          marginBottom: 0,
          paddingHorizontal: 1,
          paddingTop: youtubeScreenVisible ? 0 : 2,
          backgroundColor: youtubeScreenVisible ? '#581822' : 'transparent',
          borderLeftWidth: youtubeScreenVisible ? 1 : 0,
          borderRightWidth: youtubeScreenVisible ? 1 : 0,
          borderColor: '#7E3B32',
          borderTopLeftRadius: youtubeScreenVisible ? 15 : 0,
          borderTopRightRadius: youtubeScreenVisible ? 15 : 0,
          overflow: youtubeScreenVisible ? 'hidden' : 'visible'
        }}
      >
        <View
          style={{
            width: youtubeScreenVisible ? 22 : (micCount >= 17 ? 52 : micCount >= 14 ? 56 : 58),
            height: youtubeScreenVisible ? 22 : (micCount >= 17 ? 52 : micCount >= 14 ? 56 : 58),
            borderRadius: youtubeScreenVisible ? 11 : (micCount >= 17 ? 26 : micCount >= 14 ? 28 : 29),
            borderWidth: 0,
            backgroundColor: 'rgba(255,255,255,0.4)',
            shadowColor: '#D8B66D',
            shadowOpacity: 0.18,
            shadowRadius: 4,
            elevation: 2,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden'
          }}
        >
          {isOccupied ? (
            <>
              <Image
                source={
                  occupiedSeat.avatar_url
                    ? { uri: occupiedSeat.avatar_url }
                    : MIC_ON_ICON
                }
                style={{
                  width: youtubeScreenVisible ? 20 : (micCount >= 17 ? 49 : micCount >= 14 ? 53 : 55),
                  height: youtubeScreenVisible ? 20 : (micCount >= 17 ? 49 : micCount >= 14 ? 53 : 57),
                  borderRadius: youtubeScreenVisible ? 10 : (micCount >= 17 ? 24.5 : micCount >= 14 ? 26.5 : 27.5),
                  resizeMode: 'cover',
                  opacity: occupiedSeat.avatar_url ? 1 : 0.4
                }}
              />

              {micGame?.roomId === selectedRoom?.id && micGame?.seat === seat && (
                <View style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  backgroundColor: 'rgba(10,12,20,0.88)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: micCount >= 17 ? 25 : micCount >= 14 ? 27 : 29
                }}>
                  <Text style={{ color: '#FFFFFF', fontSize: micGame.kind === 'Lucky Number' ? 15 : 22, fontWeight: '900' }}>
                    {micGame.value}
                  </Text>
                  <Text style={{ color: '#FFD66B', fontSize: 7, fontWeight: '900', marginTop: 1 }}>
                    {micGame.phase === 'spinning' ? 'SPINNING' : micGame.kind === 'Lucky Number' ? 'LUCKY' : 'DICE'}
                  </Text>
                </View>
              )}

              {occupiedSeat.is_muted && (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 2,
                    right: 2,
                    backgroundColor: '#222222',
                    borderRadius: 12,
                    padding: 3
                  }}
                >
                  <Image
                    source={MIC_OFF_ICON}
                    style={{
                      width: 15,
                      height: 15,
                      resizeMode: 'contain',
                      opacity: 0.4
                    }}
                  />
                </View>
              )}
            </>
          ) : (
            <Image
              source={MIC_ON_ICON}
              style={{
                width: 26,
                height: 26,
                resizeMode: 'contain',
                opacity: 0.4
              }}
            />
          )}
          {seatIsClosed && (
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(15,8,27,0.78)', alignItems: 'center', justifyContent: 'center', borderRadius: 30 }}>
              <View style={{ width: 26, height: 20, borderWidth: 2, borderColor: '#D8B66D', borderRadius: 4, transform: [{ rotate: '-8deg' }] }}>
                <View style={{ position: 'absolute', width: 33, height: 3, backgroundColor: '#FF6685', top: 8, left: -4, transform: [{ rotate: '42deg' }] }} />
              </View>
            </View>
          )}
          {seatMicIsClosed && !seatIsClosed && (
            <View style={{ position: 'absolute', bottom: 2, right: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: '#211A10', borderWidth: 1, borderColor: '#D8B66D', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#E8C982', fontSize: 11, fontWeight: '900' }}>×</Text>
            </View>
          )}
        </View>

          {isOccupied && roomReactions.filter(item => item.userId === occupiedSeat.user_id).slice(-1).map(item => (
            <Animated.View key={item.id} pointerEvents="none" style={{
              position: 'absolute', top: youtubeScreenVisible ? -18 : 2, alignSelf: 'center', zIndex: 30, elevation: 12,
              backgroundColor: 'transparent', borderWidth: 0,
              borderRadius: 0, paddingHorizontal: 0, paddingVertical: 0,
              opacity: item.progress.interpolate({ inputRange: [0, 0.12, 0.82, 1], outputRange: [0, 1, 1, 0] }),
              transform: [{ translateX: item.direction === 'left'
                ? item.progress.interpolate({ inputRange: [0, 1], outputRange: [24, -24] })
                : item.direction === 'right'
                  ? item.progress.interpolate({ inputRange: [0, 1], outputRange: [-24, 24] })
                  : item.progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0] }) }]
            }}>
              <MicReactionSticker emoji={item.emoji} size={58} direction={item.direction} />
            </Animated.View>
          ))}

        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.65}
          style={{
            color: isOccupied ? (isMySeat ? C.accent : C.text) : C.text,
            fontSize: youtubeScreenVisible ? 7 : 11,
            marginTop: youtubeScreenVisible ? 0 : 5,
            fontWeight: 'bold',
            width: '100%',
            textAlign: 'center'
          }}
        >
          {isOccupied
            ? seatDisplayName(isMySeat ? (displayName || profile?.display_name || 'You') : (occupiedSeat.display_name || 'User'), true)
            : seat}
        </Text>
        )}
      </TouchableOpacity>
    );
      })}
    </View>
    );
  })}
  {musicMinimized && screen === 'roomInterior' && selectedRoom && !showRoomTools && !showRoomGiftPanel && !showRoomThemeMenu && !showYoutubePanel && (
    <View style={{ width: '100%', alignItems: 'flex-end', paddingRight: 2, paddingTop: 2, paddingBottom: 4 }}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Restore minimized music"
        onPress={() => { setMusicMinimized(false); setShowMusicPanel(true); }}
        style={{
          width: 48,
          height: 48,
          borderRadius: 17,
          backgroundColor: C.accent,
          borderWidth: 2,
          borderColor: '#B9A5FF',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 7,
          shadowOffset: { width: 0, height: 3 },
          elevation: 8
        }}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900', lineHeight: 24 }}>♫</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 7, fontWeight: '900', letterSpacing: 0.7 }}>MUSIC</Text>
      </TouchableOpacity>
    </View>
  )}
</View>

{/* CHAT AREA — anchored immediately below the final microphone row. */}
{(() => {
  // More microphone rows consume more vertical space, so the chat feed
  // progressively gives up height. Flex fills every remaining pixel.
  const boundedMicCount = Math.max(7, Math.min(17, Number(micCount) || 8));
  const chatMinHeight = Math.max(38, Math.round(170 - ((boundedMicCount - 7) * 13.2)));
  return (
  <View style={{ flex: 1, minHeight: chatMinHeight, minWidth: 0, paddingLeft: 12, paddingRight: 104, paddingTop: 7, paddingBottom: 4 }}>
    <ScrollView ref={roomChatScrollRef} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-start', alignItems: 'flex-start' }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {roomChatMessages.slice(-30).map(message => {
        const isPlainEntryNotice = message.system && (message.entryType === 'guidelines' || message.entryType === 'welcome');
        const hasSenderHeading = Boolean(message.sender?.display_name || message.sender) && !message.entryType;
        return (
          <View key={message.id} style={{ alignSelf: 'flex-start', width: '100%', maxWidth: '100%', backgroundColor: 'transparent', borderWidth: 0, borderColor: 'transparent', borderRadius: 0, paddingHorizontal: 0, paddingVertical: 1, marginBottom: 6 }}>
            {hasSenderHeading ? <Text style={{ color: message.system ? '#9CEBFF' : '#79D7EF', fontSize: 11, fontWeight: '900', marginBottom: 3 }}>{message.sender?.display_name || message.sender || 'TALKZY User'}</Text> : null}
            {message.image_url ? <Image source={{ uri: message.image_url }} style={{ width: 150, height: 90, borderRadius: 8 }} resizeMode="cover" /> : <Text style={{ color: C.text, fontSize: 11, lineHeight: 15, fontWeight: message.entryType === 'guidelines' ? '900' : '400' }}>{message.text || message.message_text}</Text>}
          </View>
        );
      })}
      {roomGiftActivities.map(activity => {
        const giftIcons = { Rose: '🌹', Heart: '❤️', Diamond: '💎', Cake: '🎂', Guitar: '🎸', Crown: '👑', Car: '🚗', 'Gift Box': '🎁' };
        return (
          <View key={activity.id} style={{ width: '100%', flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8, paddingVertical: 2 }}>
            {activity.sender_avatar_url
              ? <Image source={{ uri: activity.sender_avatar_url }} style={{ width: 34, height: 34, borderRadius: 17, marginRight: 8 }} />
              : <View style={{ width: 34, height: 34, borderRadius: 17, marginRight: 8, backgroundColor: '#27384A', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>👤</Text></View>}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: C.text, fontSize: 11, fontWeight: '900' }}>{activity.sender_name || 'TALKZY User'}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 3 }}>
                <Text style={{ color: C.text, fontSize: 11 }}>to {activity.recipient_name} </Text>
                {activity.recipient_avatar_url ? <Image source={{ uri: activity.recipient_avatar_url }} style={{ width: 18, height: 18, borderRadius: 9, marginHorizontal: 3 }} /> : null}
                <Text style={{ fontSize: 22, marginHorizontal: 3 }}>{giftIcons[activity.gift_name] || '🎁'}</Text>
                <Text style={{ color: C.text, fontSize: 11, fontWeight: '800' }}>×{Number(activity.quantity || 1).toLocaleString()}</Text>
              </View>
            </View>
          </View>
        );
      })}
    </ScrollView>
  </View>
  );
})()}

<Modal visible={showMicControlPopup} transparent animationType="fade" onRequestClose={() => setShowMicControlPopup(false)}>
  <View style={{ flex: 1, backgroundColor: 'rgba(3,5,14,0.78)', justifyContent: 'center', padding: 22 }}>
    <View style={{ backgroundColor: '#14110D', borderRadius: 24, borderWidth: 1, borderColor: '#A9874A', padding: 18, shadowColor: '#D8B66D', shadowOpacity: 0.4, shadowRadius: 18, elevation: 14 }}>
      <View style={{ alignItems: 'center', marginBottom: 14 }}>
        <Text style={{ color: '#F5F6FF', fontSize: 18, fontWeight: '900' }}>MIC CONTROL · {micControlSeat}</Text>
        <Text style={{ color: '#9CA9C9', fontSize: 11, marginTop: 4 }}>Room owner / admin controls</Text>
      </View>
      <TouchableOpacity onPress={() => {
        setShowMicControlPopup(false);
        const actionRoomId = selectedRoom?.id;
        const actionUserId = session?.user?.id;
        if (!actionRoomId || !actionUserId) return;
        const actionVersion = ++micSeatActionVersionRef.current;
        const isCurrentAction = () =>
          actionVersion === micSeatActionVersionRef.current &&
          activeAuthUserIdRef.current === actionUserId &&
          roomChatActiveRoomIdRef.current === actionRoomId;
        const occupied = micSeats.find(item => item.seat_number === micControlSeat);
        if (micControls.find(x => x.seat_number === micControlSeat)?.seat_closed) { Alert.alert('Seat closed', 'Open the seat first before taking it.'); return; }
        if (occupied && occupied.user_id !== actionUserId) { Alert.alert('Seat occupied', 'This mic is already occupied. Takeover is not enabled.'); return; }
        (async () => { try {
          if (!isCurrentAction()) return;
          if (occupied?.user_id === actionUserId) await api(`/api/rooms/${actionRoomId}/mic-seats`, { method: 'DELETE' });
          else await api(`/api/rooms/${actionRoomId}/mic-seats/${micControlSeat}`, { method: 'POST' });
          if (isCurrentAction()) await loadRoomMicSeats(actionRoomId);
        } catch (e) { if (isCurrentAction()) Alert.alert('Mic error', e.message); } })();
      }} style={{ flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 15, backgroundColor: '#211A10', borderWidth: 1, borderColor: '#B99755', marginBottom: 9 }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#342818', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ fontSize: 23, color: '#E8C982' }}>♬</Text></View>
        <View style={{ flex: 1 }}><Text style={{ color: '#F5F6FF', fontWeight: '900', fontSize: 14 }}>Take the mic</Text><Text style={{ color: '#D9C18F', fontSize: 11, marginTop: 2 }}>Join this seat or leave it if it's yours</Text></View>
      </TouchableOpacity>
      {micSeats.some(item => item.seat_number === micControlSeat) ? (
      <TouchableOpacity onPress={() => {
        const actionRoomId = selectedRoom?.id;
        const actionUserId = session?.user?.id;
        if (!actionRoomId || !actionUserId) return;
        const actionVersion = ++micSeatActionVersionRef.current;
        const isCurrentAction = () =>
          actionVersion === micSeatActionVersionRef.current &&
          activeAuthUserIdRef.current === actionUserId &&
          roomChatActiveRoomIdRef.current === actionRoomId;
        Alert.alert('Remove from microphone?', 'This person will leave the mic seat but will remain in the room.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: async () => {
            try {
              await api(`/api/rooms/${actionRoomId}/mic-seats/${micControlSeat}/control`, {
                method: 'PATCH', body: JSON.stringify({ action: 'remove_occupant' })
              });
              if (!isCurrentAction()) return;
              await loadRoomMicSeats(actionRoomId);
              if (isCurrentAction()) setShowMicControlPopup(false);
            } catch (e) { if (isCurrentAction()) Alert.alert('Remove failed', e.message); }
          }}
        ]);
      }} style={{ flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 15, backgroundColor: '#351A22', borderWidth: 1, borderColor: '#E46B79', marginBottom: 9 }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#51232D', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <Text style={{ color: '#FF9AA5', fontSize: 24, fontWeight: '900' }}>↘</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#F5F6FF', fontWeight: '900', fontSize: 14 }}>Remove user from mic</Text>
          <Text style={{ color: '#F0A7B0', fontSize: 11, marginTop: 2 }}>Unseat them without removing them from the room</Text>
        </View>
      </TouchableOpacity>
      ) : null}
      <TouchableOpacity onPress={async () => {
        const actionRoomId = selectedRoom?.id;
        const actionUserId = session?.user?.id;
        if (!actionRoomId || !actionUserId) return;
        const actionVersion = ++micSeatActionVersionRef.current;
        const isCurrentAction = () =>
          actionVersion === micSeatActionVersionRef.current &&
          activeAuthUserIdRef.current === actionUserId &&
          roomChatActiveRoomIdRef.current === actionRoomId;
        const closed = !!micControls.find(x => x.seat_number === micControlSeat)?.seat_closed; const action = closed ? 'open_seat' : 'close_seat';
        try {
          await api(`/api/rooms/${actionRoomId}/mic-seats/${micControlSeat}/control`, { method: 'PATCH', body: JSON.stringify({ action }) });
          if (!isCurrentAction()) return;
          await loadRoomMicSeats(actionRoomId);
          if (isCurrentAction()) setShowMicControlPopup(false);
        } catch (e) { if (isCurrentAction()) Alert.alert('Control failed', e.message); }
      }} style={{ flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 15, backgroundColor: '#211A10', borderWidth: 1, borderColor: '#A9874A', marginBottom: 9 }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#342818', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <View style={{ width: 24, height: 18, borderWidth: 2, borderColor: '#E8C982', borderRadius: 4 }}><View style={{ position: 'absolute', width: 30, height: 3, backgroundColor: '#B85B52', top: 7, left: -4, transform: [{ rotate: '42deg' }] }} /></View>
        </View>
        <View style={{ flex: 1 }}><Text style={{ color: '#F5F6FF', fontWeight: '900', fontSize: 14 }}>{micControls.find(x => x.seat_number === micControlSeat)?.seat_closed ? 'Open seat' : 'Close seat'}</Text><Text style={{ color: '#D3A5FF', fontSize: 11, marginTop: 2 }}>{micControls.find(x => x.seat_number === micControlSeat)?.seat_closed ? 'Allow anyone to sit again' : 'Block everyone, including owner/admin'}</Text></View>
        <Text style={{ color: '#E8C982', fontSize: 18 }}>{micControls.find(x => x.seat_number === micControlSeat)?.seat_closed ? '↗' : '⛔'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={async () => {
        const actionRoomId = selectedRoom?.id;
        const actionUserId = session?.user?.id;
        if (!actionRoomId || !actionUserId) return;
        const actionVersion = ++micSeatActionVersionRef.current;
        const isCurrentAction = () =>
          actionVersion === micSeatActionVersionRef.current &&
          activeAuthUserIdRef.current === actionUserId &&
          roomChatActiveRoomIdRef.current === actionRoomId;
        const closed = !!micControls.find(x => x.seat_number === micControlSeat)?.mic_closed; const action = closed ? 'open_mic' : 'close_mic';
        try {
          await api(`/api/rooms/${actionRoomId}/mic-seats/${micControlSeat}/control`, { method: 'PATCH', body: JSON.stringify({ action }) });
          if (!isCurrentAction()) return;
          await loadRoomMicSeats(actionRoomId);
          if (isCurrentAction()) setShowMicControlPopup(false);
        } catch (e) { if (isCurrentAction()) Alert.alert('Control failed', e.message); }
      }} style={{ flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 15, backgroundColor: '#142B3B', borderWidth: 1, borderColor: '#43DCC5', marginBottom: 9 }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#1A4051', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ color: '#43DCC5', fontSize: 24, fontWeight: '900' }}>♩</Text><View style={{ position: 'absolute', width: 28, height: 2, backgroundColor: '#FF6685', transform: [{ rotate: '45deg' }] }} /></View>
        <View style={{ flex: 1 }}><Text style={{ color: '#F5F6FF', fontWeight: '900', fontSize: 14 }}>{micControls.find(x => x.seat_number === micControlSeat)?.mic_closed ? 'Open mic' : 'Close mic'}</Text><Text style={{ color: '#A6E8F1', fontSize: 11, marginTop: 2 }}>{micControls.find(x => x.seat_number === micControlSeat)?.mic_closed ? 'Allow the seated user to unmute' : 'Force mute this seat, even for owner'}</Text></View>
        <Text style={{ color: '#43DCC5', fontSize: 18 }}>{micControls.find(x => x.seat_number === micControlSeat)?.mic_closed ? '↗' : '🔇'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setShowMicControlPopup(false)} style={{ alignItems: 'center', paddingVertical: 11 }}><Text style={{ color: '#9CA9C9', fontWeight: '800' }}>Cancel</Text></TouchableOpacity>
    </View>
  </View>
</Modal>

                    
            {/* The chat feed below the microphone seats owns the flexible remaining room height. */}

      {/* ROOM POPUPS: overlay the room without resizing or scrolling the full screen */}
      {(showRoomGiftPanel || showRoomTools) && (
        <View
          style={{
            position: 'absolute',
            left: showRoomGiftPanel ? 10 : 12,
            right: showRoomGiftPanel ? 10 : 12,
            bottom: 86,
            maxHeight: showRoomTools ? '48%' : '58%',
            backgroundColor: showRoomGiftPanel ? '#101114' : C.card,
            borderRadius: showRoomGiftPanel ? 22 : 14,
            padding: showRoomGiftPanel ? 16 : 14,
            borderWidth: 1,
            borderColor: showRoomGiftPanel ? '#34343B' : C.line,
            zIndex: 30,
            elevation: 18
          }}
        >
          {showRoomGiftPanel ? (
            <View style={{ alignItems: 'flex-end', marginBottom: 8 }}>
              <TouchableOpacity onPress={() => { setShowRoomGiftPanel(false); setShowRoomTools(false); }} accessibilityRole="button" accessibilityLabel="Close gift popup" style={{ width: 28, height: 28, borderRadius: 9, backgroundColor: '#25242B', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#C6C5D5', fontSize: 17 }}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Text style={{ color: C.text, fontSize: 15, fontWeight: '900' }}>Room Tools</Text>
              <TouchableOpacity onPress={() => { setShowRoomGiftPanel(false); setShowRoomTools(false); }} accessibilityRole="button" accessibilityLabel="Close popup" style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 19 }}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap' }}
            nestedScrollEnabled
            showsVerticalScrollIndicator
            keyboardShouldPersistTaps="handled"
          >
            {showRoomGiftPanel ? (
              <>
              <View style={{ width: '100%' }}>
                <Text style={{ color: '#F3E8C8', fontSize: 11, fontWeight: '900', marginBottom: 7 }}>SEND GIFT TO</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                  {roomPresence.filter(person => person.user_id !== session?.user?.id).map(person => (
                    <TouchableOpacity key={person.user_id} onPress={() => setSelectedRoomGiftRecipientId(person.user_id)} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 18, borderWidth: 1, borderColor: selectedRoomGiftRecipientId === person.user_id ? '#D9A83C' : '#45454F', backgroundColor: selectedRoomGiftRecipientId === person.user_id ? '#453719' : '#25242B' }}>
                      {person.avatar_url ? <Image source={{ uri: person.avatar_url }} style={{ width: 24, height: 24, borderRadius: 12, marginRight: 5 }} /> : <Text style={{ marginRight: 5 }}>👤</Text>}
                      <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800', maxWidth: 92 }}>{person.display_name || 'TALKZY User'}</Text>
                      {selectedRoomGiftRecipientId === person.user_id ? <Text style={{ color: '#D9A83C', marginLeft: 4 }}>✓</Text> : null}
                    </TouchableOpacity>
                  ))}
                  {roomPresence.filter(person => person.user_id !== session?.user?.id).length === 0 ? <Text style={{ color: '#A7A7B0', fontSize: 10, paddingVertical: 8 }}>No other users are currently in the room.</Text> : null}
                </ScrollView>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                  {['Popular', 'Luxury', 'Love', 'Special', 'Bag'].map(category => (
                    <TouchableOpacity key={category} onPress={() => setRoomGiftCategory(category)} activeOpacity={0.75} style={{ paddingBottom: 7, borderBottomWidth: roomGiftCategory === category ? 2 : 0, borderBottomColor: '#258BFF' }}>
                      <Text style={{ color: roomGiftCategory === category ? '#FFFFFF' : '#92929C', fontSize: 11, fontWeight: roomGiftCategory === category ? '800' : '600' }}>{category}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {roomGiftCategory === 'Bag' ? (
                  // Bag is reserved exclusively for gifts earned from verified events and milestones.
                  // Gifts sent by other users must never be added to this inventory.
                  <View style={{ minHeight: 150, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 34, marginBottom: 7 }}>🎒</Text>
                    <Text style={{ color: '#A7A7B0', fontSize: 11 }}>Event and milestone rewards will appear here</Text>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    {[
                      { icon: '🌹', name: 'Rose', glow: '#492B45' },
                      { icon: '❤️', name: 'Heart', glow: '#482A3A' },
                      { icon: '💎', name: 'Diamond', glow: '#253D55' },
                      { icon: '🎂', name: 'Cake', glow: '#49364A' },
                      { icon: '🎸', name: 'Guitar', glow: '#493A2A' },
                      { icon: '👑', name: 'Crown', glow: '#4A3D25' },
                      { icon: '🚗', name: 'Car', glow: '#293B4E' },
                      { icon: '🎁', name: 'Gift Box', glow: '#3F2D50' }
                    ].map(gift => (
                      <TouchableOpacity
                        key={gift.name}
                        accessibilityRole="button"
                        accessibilityLabel={`Select ${gift.name} gift`}
                        onPress={() => setSelectedRoomGift(gift.name)}
                        activeOpacity={0.78}
                        style={{ width: '23.5%', minHeight: 82, marginBottom: 9, borderRadius: 12, backgroundColor: '#1B1B1F', borderWidth: selectedRoomGift === gift.name ? 2 : 1, borderColor: selectedRoomGift === gift.name ? '#258BFF' : '#34343B', alignItems: 'center', justifyContent: 'center', paddingVertical: 8 }}
                      >
                        <View style={{ width: 43, height: 43, borderRadius: 12, backgroundColor: gift.glow, alignItems: 'center', justifyContent: 'center', marginBottom: 5 }}>
                          <Text style={{ fontSize: 25 }}>{gift.icon}</Text>
                        </View>
                        <Text numberOfLines={1} style={{ color: '#E9E8F2', fontSize: 10, fontWeight: '700' }}>{gift.name}</Text>
                        <Text style={{ color: '#D9A83C', fontSize: 9, fontWeight: '800', marginTop: 2 }}>60,000 coins</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#303039' }}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open wallet" onPress={() => openWallet()} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#25242B', borderRadius: 18, paddingHorizontal: 9, paddingVertical: 7 }}>
                  <Text style={{ fontSize: 13, marginRight: 5 }}>🪙</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>{Number(walletBalance || 0).toLocaleString()}</Text>
                  <Text style={{ color: '#A7A7B0', fontSize: 11, marginLeft: 5 }}>↗</Text>
                </TouchableOpacity>
                <View style={{ position: 'relative', zIndex: 5 }}>
                  {showRoomGiftQuantityOptions ? (
                    <View style={{ position: 'absolute', bottom: 38, right: 0, width: 72, backgroundColor: '#25242B', borderRadius: 9, borderWidth: 1, borderColor: '#45454F', padding: 4, elevation: 8 }}>
                      {['1', '7', '77', '777', '1777', '7777'].map(value => (
                        <TouchableOpacity key={value} onPress={() => { setRoomGiftQuantity(value); setShowRoomGiftQuantityOptions(false); }} style={{ paddingVertical: 5, alignItems: 'center', borderRadius: 5, backgroundColor: roomGiftQuantity === value ? '#343B49' : 'transparent' }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{value}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : null}
                  <TouchableOpacity onPress={() => setShowRoomGiftQuantityOptions(value => !value)} accessibilityRole="button" accessibilityLabel="Select gift quantity" style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#25242B', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: '#41414B' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700', marginRight: 7 }}>{roomGiftQuantity}</Text>
                    <Text style={{ color: '#A7A7B0', fontSize: 12 }}>⌃</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={sendRoomGift} disabled={roomGiftSending} accessibilityRole="button" accessibilityLabel="Send selected gift" style={{ backgroundColor: roomGiftSending ? '#806B3D' : '#D9A83C', borderRadius: 8, paddingHorizontal: 18, paddingVertical: 9, opacity: roomGiftSending ? 0.65 : 1 }}>
                  <Text style={{ color: '#171717', fontSize: 11, fontWeight: '900', letterSpacing: 0.5 }}>{roomGiftSending ? 'SENDING…' : 'SEND'}</Text>
                </TouchableOpacity>
              </View>
              </>
            ) : (
              (() => {
                const isCurrentRoomOwner = selectedRoom?.owner_id === session?.user?.id;
                const myPresence = roomPresence.find(person => person.user_id === session?.user?.id);
                const isCurrentRoomAdmin = myPresence?.presence_role === 'admin';
                // Keep the four-square menu in sync with the Room Shortcuts > Quick Access collection.
                // Visibility follows the same role rules used by the room's owner-only/admin shortcuts.
                const roomToolItems = [
                  { shortcutKey: 'music', title: 'Music' },
                  ...((isCurrentRoomAdmin || isCurrentRoomOwner) ? [{ shortcutKey: 'youtube', title: 'YouTube' }] : []),
                  { shortcutKey: 'effects', title: 'Effect' },
                  { shortcutKey: 'propStore', title: 'My Props' },
                  { shortcutKey: 'luckyNo', title: 'Lucky Number' },
                  { shortcutKey: 'dice', title: 'Dice' },
                  { shortcutKey: 'luckyBag', title: 'Lucky Bag' },
                  ...((isCurrentRoomAdmin || isCurrentRoomOwner) ? [{ shortcutKey: 'clearChat', title: 'Clear Chat' }] : []),
                  { shortcutKey: 'activity', title: 'Activity' },
                  ...(isCurrentRoomOwner ? [{ shortcutKey: 'theme', title: 'Theme' }] : [])
                ];
                return roomToolItems.map(tool => (
                  <TouchableOpacity
                    key={tool.title}
                    onPress={() => {
      >
        <Text
          style={{
            color: C.text,
            fontSize: 17,
            fontWeight: '800',
            marginBottom: 15
          }}
        >
          Event Gifts
        </Text>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 10
          }}
        >
          {(selectedOfficialEvent?.gifts || []).slice(0, 3).map((item, index) => (
            <View
              key={item.id || index}
              style={{
                flex: 1,
                alignItems: 'center',
                backgroundColor: C.panel2,
                borderRadius: 10,
                paddingVertical: 15,
                paddingHorizontal: 5
              }}
            >
              {item.image_url ? (
  <Image
    source={{ uri: item.image_url }}
    style={{
      width: 55,
      height: 55,
      resizeMode: 'contain'
    }}
  />
) : (
  <Text style={{ fontSize: 28 }}>
    🎁
  </Text>
)}

              <Text
                style={{
                  color: C.text,
                  fontSize: 12,
                  fontWeight: '800',
                  marginTop: 8
                }}
              >
                {item.name || `Gift ${index + 1}`}
              </Text>

              <Text
                style={{
                  color: C.gold,
                  fontSize: 12,
                  marginTop: 5
                }}
              >
                {Number(item.coin_value || 0).toLocaleString()} Coins
              </Text>
            </View>
          ))}
        </View>
      </View>

{/* COMPACT EVENT COUNTDOWN */}
<View
  style={{
    backgroundColor: '#24144D',
    borderWidth: 1,
    borderColor: '#9B79FF',
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 16,
    alignItems: 'center'
  }}
>
  <View
    style={{
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 6
    }}
  >
    <Text
      style={{
        color: '#FFD36B',
        fontSize: 10,
        fontWeight: '900'
      }}
    >
      ENDS IN
    </Text>

    <Text
      style={{
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '900'
      }}
    >
      {eventCountdown.days}d : {eventCountdown.hours}h : {eventCountdown.minutes}m : {eventCountdown.seconds}s
    </Text>
  </View>
</View>


           
      {/* RANK AND TASKS NAVIGATION */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: C.panel,
          borderRadius: 12,
          padding: 5,
          marginBottom: 18
        }}
      >
        {['rank', 'tasks'].map(section => (
          <TouchableOpacity
            key={section}
            onPress={() => setActiveEventSection(section)}
            style={{
              flex: 1,
              paddingVertical: 12,
              alignItems: 'center',
              borderRadius: 9,
              backgroundColor:
                activeEventSection === section
                  ? C.accent
                  : 'transparent'
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 15,
                fontWeight: '800'
              }}
            >
              {section === 'rank' ? 'Rank' : 'Tasks'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

         {/* RANK SECTION */}
{activeEventSection === 'rank' && (
  <View
    style={{
      backgroundColor: C.panel,
      borderRadius: 14,
      padding: 14,
      marginBottom: 20
    }}
  >
    {/* LEADERBOARD TITLE */}
    <Text
      style={{
        color: C.text,
        fontSize: 18,
        fontWeight: '900',
        marginBottom: 5
      }}
    >
      🏆 Event Leaderboard
    </Text>

    <Text
      style={{
        color: C.muted,
        fontSize: 11,
        marginBottom: 16
      }}
    >
      Top 30 event participants
    </Text>

    {/* TOP 30 LEADERBOARD */}
    {Array.from({ length: 30 }, (_, index) => index + 1).map(rank => (
      <View
        key={rank}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor:
            rank === 1 ? '#3A3020' :
            rank === 2 ? '#292D38' :
            rank === 3 ? '#382820' :
            C.panel2,
          borderWidth: rank <= 3 ? 1 : 0,
          borderColor:
            rank === 1 ? '#D6A84F' :
            rank === 2 ? '#AAB5C5' :
            rank === 3 ? '#B87950' :
            'transparent',
          borderRadius: rank <= 3 ? 12 : 9,
          padding: rank <= 3 ? 13 : 10,
          marginBottom: 8
        }}
      >
        {/* RANK NUMBER */}
        <View
          style={{
            width: 32,
            alignItems: 'center',
            marginRight: 8
          }}
        >
          <Text
            style={{
              color:
                rank === 1 ? '#FFD36B' :
                rank === 2 ? '#C7D2E0' :
                rank === 3 ? '#CD8B5B' :
                C.muted,
              fontSize: rank <= 3 ? 18 : 13,
              fontWeight: '900'
            }}
          >
            {rank === 1 ? '🥇' :
             rank === 2 ? '🥈' :
             rank === 3 ? '🥉' :
             rank}
          </Text>
        </View>

        {/* PLAYER AVATAR */}
        <View
          style={{
            width: rank <= 3 ? 44 : 34,
            height: rank <= 3 ? 44 : 34,
            borderRadius: rank <= 3 ? 22 : 17,
            backgroundColor: C.panel,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 10,
            borderWidth: rank === 1 ? 2 : 0,
            borderColor: '#D6A84F'
          }}
        >
          <Text style={{ fontSize: rank <= 3 ? 21 : 16 }}>
            👤
          </Text>
        </View>

        {/* PLAYER INFORMATION */}
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: rank === 1 ? '#FFD36B' : C.text,
              fontSize: rank <= 3 ? 14 : 12,
              fontWeight: '900'
            }}
          >
            {rank === 1 ? '👑 Top Champion' :
             rank === 2 ? 'Silver Champion' :
             rank === 3 ? 'Bronze Champion' :
             'Player'}
          </Text>

          <Text
            style={{
              color: C.muted,
              fontSize: 10,
              marginTop: 4
            }}
          >
            TALKZY ID: —
          </Text>
        </View>

        {/* COINS */}
        <View
          style={{
            alignItems: 'flex-end'
          }}
        >
          <Text
            style={{
              color: rank <= 3 ? '#FFD36B' : C.gold,
              fontSize: rank <= 3 ? 13 : 11,
              fontWeight: '900'
            }}
          >
            0
          </Text>

          <Text
            style={{
              color: C.muted,
              fontSize: 9,
              marginTop: 2
            }}
          >
            Coins
          </Text>
        </View>
      </View>
    ))}

    {/* MY CONTRIBUTION */}
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: C.line,
        paddingTop: 16,
        marginTop: 8
      }}
    >
      <Text
        style={{
          color: C.accent,
          fontSize: 15,
          fontWeight: '900',
          marginBottom: 12
        }}
      >
        💎 My Contribution
      </Text>

      <View
        style={{
          backgroundColor: C.panel2,
          borderWidth: 1,
          borderColor: C.accent,
          borderRadius: 12,
          padding: 13,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        {/* MY PROFILE */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flex: 1
          }}
        >
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: C.panel,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 10,
              overflow: 'hidden'
            }}
          >
            {profile?.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={{ width: 42, height: 42 }}
              />
            ) : (
              <Text style={{ fontSize: 20 }}>👤</Text>
            )}
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: C.text,
                fontWeight: '900',
                fontSize: 13
              }}
            >
              {profile?.display_name || 'Your Name'}
            </Text>

            <Text
              style={{
                color: C.muted,
                fontSize: 10,
                marginTop: 4
              }}
            >
              TALKZY ID: {profile?.talkzy_id || '—'}
            </Text>
          </View>
        </View>

        {/* MY COINS */}
        <View style={{ alignItems: 'center' }}>
          <Text
            style={{
              color: C.gold,
              fontSize: 16,
              fontWeight: '900'
            }}
          >
            {walletBalance.toLocaleString()}
          </Text>

          <Text
            style={{
              color: C.muted,
              fontSize: 10,
              marginTop: 2
            }}
          >
            Coins
          </Text>
        </View>
      </View>
    </View>
  </View>
)}

      {/* TASKS SECTION */}
{activeEventSection === 'tasks' && (
  <View
    style={{
      backgroundColor: C.panel,
      borderRadius: 14,
      padding: 14,
      marginBottom: 20
    }}
  >
    {/* SECTION HEADER */}
    <Text
      style={{
        color: C.text,
        fontSize: 18,
        fontWeight: '900',
        marginBottom: 5
      }}
    >
      🏆 Event Milestones
    </Text>

    <Text
      style={{
        color: C.muted,
        fontSize: 11,
        marginBottom: 16
      }}
    >
      Complete milestones to unlock event rewards
    </Text>

    {/* MILESTONE CARDS */}
    {(selectedOfficialEvent?.milestones || []).map((task, index) => (
      <View
        key={task.id || index}
        style={{
          backgroundColor: C.panel2,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 12,
          padding: 14,
          marginBottom: 12
        }}
      >
        {/* MILESTONE TITLE */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <Text
            style={{
              color: C.text,
              fontSize: 14,
              fontWeight: '900'
            }}
          >
            🎯 Milestone {index + 1}
          </Text>

          <View
            style={{
              backgroundColor: '#34264F',
              borderRadius: 7,
              paddingHorizontal: 9,
              paddingVertical: 5
            }}
          >
            <Text
              style={{
                color: '#C7A8FF',
                fontSize: 10,
                fontWeight: '900'
              }}
            >
              TARGET
            </Text>
          </View>
        </View>

        {/* TARGET */}
        <Text
          style={{
            color: C.text,
            fontSize: 13,
            fontWeight: '700',
            marginTop: 10
          }}
        >
          {task.target}
        </Text>

        {/* REWARD */}
        <View
          style={{
            backgroundColor: '#33291A',
            borderRadius: 8,
            padding: 10,
            marginTop: 12
          }}
        >
          <Text
            style={{
              color: '#FFD36B',
              fontSize: 11,
              fontWeight: '900',
              marginBottom: 4
            }}
          >
            🎁 MILESTONE REWARD
          </Text>

          <Text
            style={{
              color: C.gold,
              fontSize: 13,
              fontWeight: '800'
            }}
          >
            {task.reward_description}
          </Text>
        </View>

        {/* PROGRESS */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 14,
            marginBottom: 7
          }}
        >
          <Text
            style={{
              color: C.text,
              fontSize: 11,
              fontWeight: '800'
            }}
          >
            Progress
          </Text>

          <Text
            style={{
              color: C.accent,
              fontSize: 11,
              fontWeight: '900'
            }}
          >
            0%
          </Text>
        </View>

        {/* PROGRESS BAR */}
        <View
          style={{
            height: 8,
            backgroundColor: C.line,
            borderRadius: 10,
            overflow: 'hidden'
          }}
        >
          <View
            style={{
              width: '0%',
              height: 8,
              backgroundColor: C.accent,
              borderRadius: 10
            }}
          />
        </View>

        {/* STATUS */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 10
          }}
        >
          <View
            style={{
              backgroundColor: '#382626',
              borderRadius: 6,
              paddingHorizontal: 8,
              paddingVertical: 5
            }}
          >
            <Text
              style={{
                color: '#FF9999',
                fontSize: 10,
                fontWeight: '900'
              }}
            >
              ● NOT COMPLETED
            </Text>
          </View>

          <Text
            style={{
              color: C.muted,
              fontSize: 10,
              marginLeft: 8
            }}
          >
            Reward not received
          </Text>
        </View>
      </View>
    ))}

    {/* EMPTY STATE */}
    {(selectedOfficialEvent?.milestones || []).length === 0 && (
      <View
        style={{
          backgroundColor: C.panel2,
          borderRadius: 10,
          padding: 22,
          alignItems: 'center'
        }}
      >
        <Text style={{ fontSize: 30 }}>🎯</Text>

        <Text
          style={{
            color: C.text,
            fontWeight: '800',
            marginTop: 10
          }}
        >
          No Milestones Yet
        </Text>

        <Text
          style={{
            color: C.muted,
            fontSize: 11,
            textAlign: 'center',
            marginTop: 6
          }}
        >
          Event milestones will appear here when they are added.
        </Text>
      </View>
    )}
  </View>
)}
      
           

       
      {/* REWARDS & RULES OPTIONS POPUP */}
      <Modal
        visible={eventInfoPopup === 'options'}
        transparent
        animationType="fade"
        onRequestClose={() => setEventInfoPopup(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.75)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 25
          }}
        >
          <View
            style={{
              width: '100%',
              backgroundColor: C.panel,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: C.line
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 19,
                fontWeight: '800',
                textAlign: 'center',
                marginBottom: 22
              }}
            >
              Rewards & Rules
            </Text>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
                onPress={() => setEventInfoPopup('rules')}
                style={{
                  flex: 1,
                  backgroundColor: C.accent,
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                  Rules
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setEventInfoPopup('rewards')}
                style={{
                  flex: 1,
                  backgroundColor: C.accent,
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                  Rewards
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setEventInfoPopup(null)}
              style={{ marginTop: 18, alignItems: 'center' }}
            >
              <Text style={{ color: C.muted, fontWeight: '700' }}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
                 
      {/* EVENT RULES POPUP */}
      <Modal
        visible={eventInfoPopup === 'rules'}
        transparent
        animationType="fade"
        onRequestClose={() => setEventInfoPopup('options')}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.75)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 25
          }}
        >
          <View
            style={{
              width: '100%',
              maxHeight: '75%',
              backgroundColor: C.panel,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: C.line
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 19,
                fontWeight: '800',
                marginBottom: 18
              }}
            >
              Event Rules
            </Text>

            <ScrollView>
              <Text style={{ color: C.muted, fontSize: 14, lineHeight: 23 }}>
                {selectedOfficialEvent?.rules || 'Event rules will appear here once configured by TALKZY management.'}
              </Text>
            </ScrollView>

            <TouchableOpacity
              onPress={() => setEventInfoPopup('options')}
              style={{
                backgroundColor: C.accent,
                padding: 13,
                borderRadius: 10,
                alignItems: 'center',
                marginTop: 18
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                Back
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

   
      {/* EVENT REWARDS POPUP */}
      <Modal
        visible={eventInfoPopup === 'rewards'}
        transparent
        animationType="fade"
        onRequestClose={() => setEventInfoPopup('options')}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.75)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 25
          }}
        >
          <View
            style={{
              width: '100%',
              maxHeight: '75%',
              backgroundColor: C.panel,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: C.line
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 19,
                fontWeight: '800',
                marginBottom: 20
              }}
            >
              Winner Rewards
            </Text>

            {[1, 2, 3].map(rank => (
              <View
                key={rank}
                style={{
                  backgroundColor: C.panel2,
                  borderRadius: 10,
                  padding: 15,
                  marginBottom: 12
                }}
              >
                <Text
                  style={{
                    color: C.gold,
                    fontSize: 15,
                    fontWeight: '800',
                    marginBottom: 6
                  }}
                >
                  {rank === 1 ? '🥇 1st Place' :
                   rank === 2 ? '🥈 2nd Place' :
                   '🥉 3rd Place'}
                </Text>

                <Text style={{ color: C.text, fontSize: 13 }}>
                  {selectedOfficialEvent?.top_rewards?.[rank - 1]?.description ||
                    'Reward details will appear here.'}
                </Text>
              </View>
            ))}

            <TouchableOpacity
              onPress={() => setEventInfoPopup('options')}
              style={{
                backgroundColor: C.accent,
                padding: 13,
                borderRadius: 10,
                alignItems: 'center',
                marginTop: 8
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                Back
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
                 

    </View>
  );
}


function renderMainContent() {
    if (screen === 'wallet') return renderWallet();
    if (screen === 'walletGold') return renderWalletBalance('gold');
    if (screen === 'walletDiamond') return renderWalletBalance('diamond');
    if (screen === 'walletHistory' || screen === 'walletRecharge') return <WalletScreens api={api} screen={screen} setScreen={setScreen} onBack={screen === 'wallet' ? returnFromWalletPage : () => setScreen('wallet')} supabase={supabase} userId={session?.user?.id} walletBalance={walletBalance} diamondBalance={diamondBalance} setWalletBalance={setWalletBalance} setDiamondBalance={setDiamondBalance} />;
    if (screen === 'eventManagementList') {
    return renderEventManagementList();
    }
   if (showEventPreview) {
    return renderEventPreview();
}
    if (screen === 'eventManagement') {
    return renderEventManagement();
    }
   if (screen === 'eventFront') {
    return renderEventFront();
   }
   if (screen === 'eventDetail') {
    return renderEventDetail();
   }
   if (showPosterEditor) {
    return renderPosterEditor();
   }
 if (showPosterTemplates) {
  return renderPosterTemplates();
 }
   if (showPosterOptions) {
    return renderPosterOptions();
   }

  if (showCreateRoomActivity) {
    return renderCreateRoomActivity();
  }

  if (showMySubscription) {
    return renderMySubscription();
  }

  if (showCountryRegion) {
  return renderCountryRegion();
 }
   if (showCountryRooms) {
    return renderCountryRooms();
   }
   if (screen === 'roomInterior') {
    return (
      <RoomRenderBoundary key={selectedRoom?.id || 'room'} onBack={() => setScreen('main')}>
        <RoomInteriorRender render={renderRoomInterior} />
      </RoomRenderBoundary>
    );
   }
  if (screen === 'roomCoins' || screen === 'roomSupport') {
    return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, paddingBottom: Platform.OS === 'android' ? 24 : 0 }}>
      <StatusBar barStyle="light-content" />

      <RoomRewards api={api} roomId={selectedRoom?.id} page={screen === 'roomCoins' ? 'coins' : 'support'} onBack={() => setScreen('roomSettings')} />
    </SafeAreaView>;
  }

  if (screen === 'roomSettings') {
    return renderRoomSettings();
  }

  if (screen === 'createRoom') {
    return renderCreateRoom();
  }

  if (screen === 'hotRooms') {
    return renderHotRooms();
  }

  if (screen === 'newRooms') {
    return renderNewRooms();
  }

  if (activeTab === 'Room') return renderRoom();
  if (activeTab === 'Games') return renderGames();
  if (activeTab === 'Moment') return renderMoment();
  if (activeTab === 'Message') return renderMessageContent();
  if (activeTab === 'Me') return renderProfile();

  return renderRoom();
}

  // =========================================
  // LOADING SCREEN
  // =========================================

  if (loading) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: C.bg,
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        <StatusBar barStyle="light-content" />

        <ActivityIndicator
          size="large"
          color={C.accent}
        />

        <Text style={{ color: C.muted, marginTop: 12 }}>
          Loading...
        </Text>
      </SafeAreaView>
    );
  }

  // =========================================
  // AUTH SCREEN
  // =========================================

  if (!session || screen === 'login') {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: C.bg,
          paddingHorizontal: 18
        }}
      >
        <StatusBar barStyle="light-content" />
        {renderAuth()}
      </SafeAreaView>
    );
  }

  // =========================================
  // PROFILE SETUP SCREEN
  // =========================================

const profileIncomplete =
  !profile ||
  !profile.display_name ||
  !profile.gender ||
  !profile.date_of_birth ||
  !profile.country ||
  !profile.language ||
  !profile.bio;

if (screen === 'profile' || profileIncomplete) {
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: C.bg,
        paddingHorizontal: 18,
        paddingBottom: Platform.OS === 'android' ? 24 : 0
      }}
    >
      <StatusBar barStyle="light-content" />
      {renderProfileSetup()}
    </SafeAreaView>
  );
}


  // =========================================
  // DEDICATED ROOM SETTINGS SCREEN
  // =========================================

  // Render settings outside the main page ScrollView/header so the settings
  // screen is not nested in the room list and taps/navigation work reliably.
  if (screen === 'roomSettings') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0, paddingBottom: Platform.OS === 'android' ? 24 : 0 }}>
        <StatusBar barStyle="light-content" />
        {renderRoomSettings()}
      </SafeAreaView>
    );
  }

  // =========================================
  // FINAL MAIN APP
  // =========================================

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: screen === 'roomInterior' ? 'transparent' : C.bg,
        paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0,
        paddingBottom: Platform.OS === 'android' ? 24 : 0
      }}
    >
      <StatusBar barStyle={screen === 'main' && (activeTab === 'Room' || activeTab === 'Moment' || activeTab === 'Message') ? 'dark-content' : 'light-content'} backgroundColor={screen === 'main' && activeTab === 'Room' ? '#F7F8FA' : screen === 'main' && activeTab === 'Moment' ? '#DDF9EF' : screen === 'main' && activeTab === 'Message' ? '#D9FFF0' : undefined} />
      {(screen === 'main' || screen === 'roomInterior') && giftBannerCurrent && (
        <GiftMilestoneTicker key={giftBannerCurrent.id} notification={giftBannerCurrent} />
      )}
      {greedyWinNotification && !worldLuckyBagNotification && !rocketLaunchNotification && (screen === 'main' || screen === 'roomInterior') && (
        <GreedyBigWinTicker
          key={greedyWinNotification.id}
          notification={greedyWinNotification}
        />
      )}
      {worldLuckyBagNotification && !greedyWinNotification && (screen === 'main' || screen === 'roomInterior') && (
        <WorldLuckyBagTicker
          notification={worldLuckyBagNotification}
          onPress={() => openWorldLuckyBagRoom(worldLuckyBagNotification)}
        />
      )}
      {rocketLaunchNotification && !greedyWinNotification && (
        <RocketLaunchTicker
          key={rocketLaunchNotification.id}
          notification={rocketLaunchNotification}
          onPress={() => openRocketLaunchRoom(rocketLaunchNotification)}
        />
      )}

      <View style={{ flex: 1, backgroundColor: screen === 'roomInterior' ? 'transparent' : C.bg }}>
        {screen !== 'roomInterior' && <>
          <View pointerEvents="none" style={{
            position: 'absolute', top: -95, left: -105,
            width: 250, height: 250, borderRadius: 125,
            backgroundColor: 'rgba(147,102,255,0.075)'
          }} />
          <View pointerEvents="none" style={{
            position: 'absolute', top: 170, right: -145,
            width: 245, height: 245, borderRadius: 123,
            backgroundColor: 'rgba(67,220,197,0.045)'
          }} />
        </>}

        {screen === 'roomInterior' ? (
          // Room interior stays fixed: only designated inner panels may scroll.
          <View style={{ flex: 1, minHeight: 0, backgroundColor: 'transparent' }}>
            {renderMainContent()}
          </View>
        ) : screen === 'main' && activeTab === 'Room' && (showCreateRoomActivity || showPosterOptions || showPosterTemplates || showPosterEditor) ? (
          // Route the complete activity-creation flow above the main Room tab.
          // This keeps the form and poster steps usable from Discover as well.
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#263D5C' }}>
            {renderMainContent()}
          </View>
        ) : screen === 'main' && activeTab === 'Room' && showMySubscription ? (
          // Show Activities as a full-screen page, without the app bottom navigation.
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#263D5C' }}>
            {renderMySubscription()}
          </View>
        ) : screen === 'main' && activeTab === 'Room' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#F7F8FA' }}>
            <View style={{ paddingHorizontal: 12, backgroundColor: '#E4F8F2' }}>
              {renderRoomNavigation()}
            </View>
            <ScrollView
              style={{ flex: 1, minHeight: 0, backgroundColor: '#F7F8FA' }}
              contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 2, paddingBottom: Platform.OS === 'android' ? 36 : 25, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={mineRoomsRefreshing}
                  onRefresh={refreshCurrentAppContent}
                  tintColor={C.accent}
                  colors={[C.accent]}
                  progressBackgroundColor={C.panel}
                />
              }
            >
              {renderRoomContent()}
            </ScrollView>
          </View>
        ) : screen === 'main' && activeTab === 'Moment' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }}>
            {renderMomentNavigation()}
            <ScrollView style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }} contentContainerStyle={{ flexGrow: 1, paddingBottom: 18 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={momentLoading} onRefresh={refreshMomentFeed} tintColor="#20D9B5" colors={['#20D9B5']} />}>
              {renderMomentContent()}
            </ScrollView>
            <TouchableOpacity activeOpacity={0.88} onPress={() => setMomentComposerVisible(true)} style={{ position: 'absolute', right: 17, bottom: 82, width: 54, height: 54, borderRadius: 27, backgroundColor: '#20DCC0', alignItems: 'center', justifyContent: 'center', elevation: 9, shadowColor: '#16CDB8', shadowOpacity: 0.28, shadowRadius: 9, shadowOffset: { width: 0, height: 4 } }}>
              <Text style={{ color: '#FFFFFF', fontSize: 29, fontWeight: '500', lineHeight: 34 }}>✎</Text>
            </TouchableOpacity>
            <Modal visible={momentComposerVisible} animationType="slide" transparent onRequestClose={() => setMomentComposerVisible(false)}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.38)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, minHeight: 360 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: '#202925', fontSize: 17, fontWeight: '900' }}>Create Moment</Text><TouchableOpacity onPress={() => setMomentComposerVisible(false)}><Text style={{ color: '#7D8983', fontSize: 24 }}>×</Text></TouchableOpacity></View>
                  <TextInput value={momentDraft} onChangeText={setMomentDraft} multiline placeholder="Share your moment..." placeholderTextColor="#A0AAA5" style={{ color: '#26312C', minHeight: 105, textAlignVertical: 'top', fontSize: 14, marginTop: 15 }} />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 34, marginTop: 4 }}>
                    {[{ name: 'Sweet memories', icon: '🌸' }, { name: 'My Falla trip', icon: '🌿' }, { name: 'Good Vibe', icon: '🌅' }, { name: 'Quotes', icon: '💬' }, { name: 'Falla game', icon: '🎮' }, { name: 'Cricket', icon: '🏏' }].map(topic => <TouchableOpacity key={topic.name} onPress={() => setMomentDraftTopic(current => current === topic.name ? '' : topic.name)} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 14, marginRight: 7, backgroundColor: momentDraftTopic === topic.name ? '#20D9B5' : '#F0F5F2' }}><Text style={{ color: momentDraftTopic === topic.name ? '#FFFFFF' : '#6F7C75', fontSize: 10, fontWeight: '800' }}>{topic.icon} {topic.name}</Text></TouchableOpacity>)}
                  </ScrollView>
                  {!!momentMedia.length && <ScrollView horizontal style={{ maxHeight: 90 }}>{momentMedia.map(uri => <Image key={uri} source={{ uri }} style={{ width: 78, height: 78, borderRadius: 8, marginRight: 7 }} />)}</ScrollView>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15 }}>
                    <TouchableOpacity onPress={chooseMomentMedia} style={{ backgroundColor: '#E7F8F1', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9 }}><Text style={{ color: '#179F87', fontWeight: '800' }}>＋ Photos ({momentMedia.length}/4)</Text></TouchableOpacity>
                    <TouchableOpacity disabled={momentPosting} onPress={publishMoment} style={{ backgroundColor: '#20D5B5', paddingHorizontal: 22, paddingVertical: 10, borderRadius: 18, opacity: momentPosting ? 0.6 : 1 }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{momentPosting ? 'Posting…' : 'Post'}</Text></TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>
            <Modal visible={momentGiftVisible} animationType="slide" transparent onRequestClose={() => setMomentGiftVisible(false)}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 17, paddingBottom: 26 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
                    <Text style={{ color: '#24312B', fontSize: 17, fontWeight: '900' }}>Send a Gift</Text>
                    <TouchableOpacity onPress={() => setMomentGiftVisible(false)}><Text style={{ color: '#84918B', fontSize: 25 }}>×</Text></TouchableOpacity>
                  </View>
                  <Text style={{ color: '#75827B', fontSize: 11, marginBottom: 12 }}>To {momentOpenPost?.author_name || 'TALKZY User'} · Wallet: {Number(walletBalance || 0).toLocaleString('en-IN')} Gold Coins</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    {[{name:'Rose',icon:'🌹'},{name:'Heart',icon:'❤️'},{name:'Diamond',icon:'💎'},{name:'Cake',icon:'🎂'},{name:'Guitar',icon:'🎸'},{name:'Crown',icon:'👑'},{name:'Car',icon:'🚗'},{name:'Gift Box',icon:'🎁'}].map(gift => (
                      <TouchableOpacity key={gift.name} onPress={() => setMomentGiftName(gift.name)} style={{ width: '23.5%', marginBottom: 9, paddingVertical: 10, borderRadius: 11, alignItems: 'center', borderWidth: 1.5, borderColor: momentGiftName === gift.name ? '#20D6B5' : '#E8EEEA', backgroundColor: momentGiftName === gift.name ? '#E9FBF5' : '#FFFFFF' }}>
                        <Text style={{ fontSize: 25 }}>{gift.icon}</Text>
                        <Text style={{ color: '#35423B', fontSize: 10, fontWeight: '800', marginTop: 4 }}>{gift.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 12 }}>
                    <Text style={{ color: '#46534C', fontSize: 12, fontWeight: '700' }}>Quantity (60,000 coins each)</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <TouchableOpacity onPress={() => setMomentGiftQuantity(String(Math.max(1, Number(momentGiftQuantity || 1) - 1)))} style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: '#EEF4F0', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#26352D', fontSize: 20 }}>−</Text></TouchableOpacity>
                      <TextInput value={momentGiftQuantity} onChangeText={setMomentGiftQuantity} keyboardType="number-pad" selectTextOnFocus style={{ width: 58, textAlign: 'center', color: '#25332B', fontWeight: '900', fontSize: 14 }} />
                      <TouchableOpacity onPress={() => setMomentGiftQuantity(String(Math.min(7777, Number(momentGiftQuantity || 0) + 1)))} style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: '#EEF4F0', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#26352D', fontSize: 20 }}>+</Text></TouchableOpacity>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 }}>
                    <Text style={{ color: '#6E7B74', fontSize: 12 }}>Total</Text>
                    <Text style={{ color: '#1E9E82', fontSize: 15, fontWeight: '900' }}>{(Math.max(0, Number(momentGiftQuantity) || 0) * 60000).toLocaleString('en-IN')} Gold Coins</Text>
                  </View>
                  <TouchableOpacity disabled={momentGiftSending} onPress={sendMomentGift} style={{ height: 46, borderRadius: 14, backgroundColor: momentGiftSending ? '#9ADFD0' : '#20D6B5', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>{momentGiftSending ? 'Sending…' : 'Send Gift'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
            <Modal visible={momentImageVisible} transparent animationType="fade" onRequestClose={() => { setMomentImageVisible(false); setMomentOpenPost(null); }}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.96)', justifyContent: 'center', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => { setMomentImageVisible(false); setMomentOpenPost(null); }} style={{ position: 'absolute', top: 35, right: 18, zIndex: 2, padding: 8 }}><Text style={{ color: '#FFFFFF', fontSize: 28 }}>×</Text></TouchableOpacity>
                {!!momentOpenPost?.media_urls?.[momentOpenPost?._mediaIndex || 0] && <Image source={{ uri: momentOpenPost.media_urls[momentOpenPost._mediaIndex || 0] }} resizeMode="contain" style={{ width: '100%', height: '78%' }} />}
              </View>
            </Modal>
            <Modal visible={momentCommentsVisible} animationType="slide" transparent onRequestClose={() => { setMomentOpenPost(null); setMomentCommentsVisible(false); }}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}><View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '72%', padding: 15 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: '#26312C', fontSize: 16, fontWeight: '900' }}>Comments</Text><TouchableOpacity onPress={() => { setMomentOpenPost(null); setMomentCommentsVisible(false); }}><Text style={{ fontSize: 23, color: '#89938E' }}>×</Text></TouchableOpacity></View>
                <ScrollView style={{ minHeight: 120, marginTop: 10 }}>{momentComments.map(comment => <View key={comment.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F3F2' }}><Text style={{ color: '#27332D', fontSize: 12, fontWeight: '800' }}>{comment.user_name}</Text><Text style={{ color: '#53615A', fontSize: 12, marginTop: 3 }}>{comment.body}</Text></View>)}</ScrollView>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}><TextInput value={momentCommentDraft} onChangeText={setMomentCommentDraft} placeholder="Write a comment..." placeholderTextColor="#9AA49F" style={{ flex: 1, color: '#26312C', backgroundColor: '#F2F6F3', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 }} /><TouchableOpacity onPress={sendMomentComment} style={{ paddingHorizontal: 13 }}><Text style={{ color: '#16B99B', fontWeight: '900' }}>Send</Text></TouchableOpacity></View>
              </View></View>
            </Modal>
          </View>
        ) : screen === 'main' && activeTab === 'Message' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }}>
            {renderMessageNavigation()}
            <ScrollView
              style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }}
              contentContainerStyle={{ paddingBottom: Platform.OS === 'android' ? 12 : 8, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {renderMessageContent()}
            </ScrollView>
          </View>
        ) : screen === 'main' && activeTab === 'Games' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: C.bg }}>
            <View style={{ paddingHorizontal: 15 }}>
              {renderGameCoinBalance()}
            </View>
            <ScrollView
              style={{ flex: 1, minHeight: 0, backgroundColor: C.bg }}
              contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: Platform.OS === 'android' ? 36 : 25, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {renderMainHeader()}
              {renderMainContent()}
            </ScrollView>
          </View>
        ) : screen === 'main' && activeTab === 'Me' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#F4F5FA' }}>
            {renderMainContent()}
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1, backgroundColor: C.bg }}
            contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: Platform.OS === 'android' ? 36 : 25, flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
          >
            {renderMainHeader()}
            {renderMainContent()}
          </ScrollView>
        )}
      </View>

      {/* Greedy game panels are app-level overlays so Discover can open them without entering a room. */}
      <RoyalFruitCrownPanel visible={showRoyalFruitCrown} onClose={() => setShowRoyalFruitCrown(false)} onOpenWallet={() => { setGreedyWalletReturnGame('royalFruitCrown'); setShowRoyalFruitCrown(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <DivineJackpotPanel visible={showDivineJackpot} onClose={() => setShowDivineJackpot(false)} onOpenWallet={() => { setGreedyWalletReturnGame('divineJackpot'); setShowDivineJackpot(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <Royal77Panel visible={showRoyal77} onClose={() => setShowRoyal77(false)} onOpenWallet={() => { setGreedyWalletReturnGame('royal77'); setShowRoyal77(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <Lucky777Panel visible={showLucky777} onClose={() => setShowLucky777(false)} onOpenWallet={() => { setGreedyWalletReturnGame('lucky777'); setShowLucky777(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <RubyJackpotPanel visible={showRubyJackpot} onClose={() => setShowRubyJackpot(false)} onOpenWallet={() => { setGreedyWalletReturnGame('rubyJackpot'); setShowRubyJackpot(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <Billionaire9Panel visible={showBillionaire9} onClose={() => setShowBillionaire9(false)} onOpenWallet={() => { setGreedyWalletReturnGame('billionaire9'); setShowBillionaire9(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <RocketRushPanel visible={showRocketRush} onClose={() => setShowRocketRush(false)} onOpenWallet={() => { setGreedyWalletReturnGame('rocketRush'); setShowRocketRush(false); setScreen('wallet'); }} balance={walletBalance} api={api} />
      <ThreePattiPanel visible={showThreePatti} onClose={() => setShowThreePatti(false)} onOpenWallet={() => { setGreedyWalletReturnGame('threePatti'); setShowThreePatti(false); setScreen('wallet'); }} balance={walletBalance} api={api} />
      <LuckyElephantPanel visible={showLuckyElephant} onClose={() => setShowLuckyElephant(false)} onOpenWallet={() => { setGreedyWalletReturnGame('luckyElephant'); setShowLuckyElephant(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <JungleKingdomPanel visible={showJungleKingdom} onClose={() => setShowJungleKingdom(false)} onOpenWallet={() => { setGreedyWalletReturnGame('jungleKingdom'); setShowJungleKingdom(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />

                 {/* DRAGGABLE FLOATING MINI ROOM */}
      {isRoomMinimized && selectedRoom && screen !== 'roomInterior' && (
        <View
          {...miniRoomPanResponder.panHandlers}
          style={{
            position: 'absolute',
            left: miniRoomPosition.x,
            top: miniRoomPosition.y,
            width: 60,
            height: 60,
            zIndex: 1000,
            elevation: 12
          }}
        >
          <TouchableOpacity
            onPress={() => {
              setIsRoomMinimized(false);
              if (selectedRoom?.id) {
                loadRoomMicSeats(selectedRoom.id);
              }
              setScreen('roomInterior');
            }}
            activeOpacity={0.85}
            style={{
              width: 60,
              height: 60,
              borderRadius: 8,
              overflow: 'hidden',
              backgroundColor: C.card,
              borderWidth: 1,
              borderColor: C.line,
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {selectedRoom.room_dp_url ? (
              <Image
                source={{ uri: selectedRoom.room_dp_url }}
                style={{ width: 60, height: 60 }}
                resizeMode="cover"
              />
            ) : (
              <Text style={{ fontSize: 28 }}>🎙️</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={exitCurrentRoom}
            activeOpacity={0.8}
            hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            style={{
              position: 'absolute',
              top: -7,
              right: -7,
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: '#FF5B5B',
              borderWidth: 2,
              borderColor: C.bg,
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2,
              elevation: 4
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 14, lineHeight: 16, fontWeight: '900' }}>×</Text>
          </TouchableOpacity>
        </View>
      )}

      {!['roomInterior', 'roomSettings', 'roomCoins', 'roomSupport', 'createRoom', 'hotRooms', 'newRooms', 'eventDetail', 'eventManagement', 'eventManagementList', 'wallet', 'walletGold', 'walletDiamond', 'walletHistory', 'walletRecharge'].includes(screen) &&
        !showEventPreview &&
        !showCountryRooms &&
        !showCountryRegion &&
        !showMySubscription &&
        !showCreateRoomActivity &&
        !showPosterOptions &&
        !showPosterTemplates &&
        !showPosterEditor &&
        !(screen === 'main' && activeTab === 'Me' && mePage !== 'home') &&
        renderBottomNavigation()}


{/* =========================================
    ROOM DETAILS POPUP
========================================= */}

<Modal visible={showRoomSearch} animationType="slide" onRequestClose={()=>setShowRoomSearch(false)}>
  <SafeAreaView style={{flex:1,backgroundColor:'#F7F8FA'}}>
    <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingVertical:9,backgroundColor:'#FFFFFF'}}>
      <View style={{flex:1,flexDirection:'row',alignItems:'center',backgroundColor:'#F1F3F5',borderRadius:20,paddingHorizontal:12,height:38}}>
        <Text style={{color:'#A4ADB4',fontSize:18,marginRight:6}}>⌕</Text>
        <TextInput value={roomSearchQuery} onChangeText={setRoomSearchQuery} onSubmitEditing={()=>runRoomSearch()} returnKeyType="search" placeholder="Search for rooms or users" placeholderTextColor="#B0B7BD" autoCapitalize="none" style={{flex:1,color:'#20252B',fontSize:12,paddingVertical:0}}/>
        {!!roomSearchQuery&&<TouchableOpacity onPress={()=>{setRoomSearchQuery('');setRoomSearchResults([]);setRoomUserSearchResults([]);}}><Text style={{color:'#7E8992',fontSize:17}}>×</Text></TouchableOpacity>}
      </View>
      <TouchableOpacity onPress={()=>setShowRoomSearch(false)} style={{paddingLeft:12,paddingVertical:8}}><Text style={{color:'#353D44',fontSize:14}}>Cancel</Text></TouchableOpacity>
    </View>
    <View style={{flexDirection:'row',backgroundColor:'#FFFFFF',borderBottomWidth:1,borderBottomColor:'#E8EAED'}}>
      {['Room','User'].map(item=><TouchableOpacity key={item} onPress={()=>{setRoomSearchType(item);setRoomSearchResults([]);setRoomUserSearchResults([]);if(roomSearchQuery.trim())runRoomSearch(roomSearchQuery,item);else if(item==='User')loadSuggestedRoomUsers();}} style={{flex:1,alignItems:'center',paddingVertical:11}}>
        <Text style={{color:roomSearchType===item?'#20252B':'#929AA2',fontSize:15,fontWeight:roomSearchType===item?'900':'500'}}>{item}</Text>
        {roomSearchType===item&&<View style={{width:24,height:3,borderRadius:3,backgroundColor:'#20C99A',marginTop:5}}/>}
      </TouchableOpacity>)}
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:13,paddingTop:14,paddingBottom:25}}>
      {roomSearchLoading&&<ActivityIndicator color="#20B99A" style={{marginVertical:16}}/>}
      {!roomSearchQuery.trim()?<>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
          <Text style={{color:'#8A9299',fontSize:14}}>History</Text>
          <TouchableOpacity accessibilityLabel="Clear search history" onPress={()=>{setRoomSearchHistory([]);if(session?.user?.id)AsyncStorage.removeItem(`talkzy-room-search-history:${session.user.id}`).catch(()=>{});}}><Text style={{color:'#89929A',fontSize:18}}>▤</Text></TouchableOpacity>
        </View>
        <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:20}}>
          {roomSearchHistory.map((item,index)=><TouchableOpacity key={item+index} onPress={()=>selectRoomSearchHistory(item)} style={{backgroundColor:'#E8E9EC',borderRadius:20,paddingHorizontal:15,paddingVertical:9,marginRight:7,marginBottom:9}}><Text style={{color:'#737B83',fontSize:12}}>{item}</Text></TouchableOpacity>)}
        </View>
        {roomSearchType==='Room'?<>
          <Text style={{color:'#8A9299',fontSize:14,marginBottom:10}}>You may like</Text>
          {rooms.slice(0,8).map(room=><TouchableOpacity key={room.id} onPress={()=>{setShowRoomSearch(false);if(room.room_type==='locked'){setJoinTargetRoom(room);setJoinMode('tourist');setJoinPassword('');setShowJoinPassword(true);}else submitRoomVisit(room,'');}} style={{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',borderRadius:8,padding:8,marginBottom:7}}>
            {room.room_dp_url?<Image source={{uri:room.room_dp_url}} style={{width:42,height:42,borderRadius:8,marginRight:10}}/>:<View style={{width:42,height:42,borderRadius:8,marginRight:10,backgroundColor:'#E1F7F2',alignItems:'center',justifyContent:'center'}}><Text>🏠</Text></View>}
            <View style={{flex:1}}><Text numberOfLines={1} style={{color:'#30363C',fontSize:12,fontWeight:'800'}}>{room.room_name}</Text><Text style={{color:'#929AA2',fontSize:10,marginTop:3}}>{room.country_name||'TALKZY Room'}</Text></View>
          </TouchableOpacity>)}
        </>:<>
          <Text style={{color:'#8A9299',fontSize:14,marginBottom:10}}>People you might want to know</Text>
          {suggestedRoomUsers.map(user=><View key={user.id} style={{flexDirection:'row',alignItems:'center',paddingVertical:9}}>
            {user.avatar_url?<Image source={{uri:user.avatar_url}} style={{width:42,height:42,borderRadius:21,marginRight:10}}/>:<View style={{width:42,height:42,borderRadius:21,marginRight:10,backgroundColor:'#E5F4F0',alignItems:'center',justifyContent:'center'}}><Text>👤</Text></View>}
            <View style={{flex:1}}><Text style={{color:'#4B535A',fontSize:12,fontWeight:'700'}}>{user.display_name||'TALKZY User'}</Text><Text style={{color:'#A1A8AE',fontSize:10,marginTop:3}}>TALKZY ID: {user.talkzy_id||'—'}</Text></View>
          </View>)}
        </>}
      </>:roomSearchType==='Room'?(
        roomSearchResults.length?roomSearchResults.map(room=><TouchableOpacity key={room.id} onPress={()=>{setShowRoomSearch(false);if(room.room_type==='locked'){setJoinTargetRoom(room);setJoinMode('tourist');setJoinPassword('');setShowJoinPassword(true);}else submitRoomVisit(room,'');}} style={{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',borderRadius:8,padding:9,marginBottom:7}}>
          {room.room_dp_url?<Image source={{uri:room.room_dp_url}} style={{width:42,height:42,borderRadius:8,marginRight:10}}/>:<View style={{width:42,height:42,borderRadius:8,marginRight:10,backgroundColor:'#E1F7F2',alignItems:'center',justifyContent:'center'}}><Text>🏠</Text></View>}
          <View style={{flex:1}}><Text style={{color:'#30363C',fontSize:12,fontWeight:'800'}}>{room.room_name}</Text><Text style={{color:'#929AA2',fontSize:10,marginTop:3}}>ID: {room.room_talkzy_id||'—'}</Text></View>
        </TouchableOpacity>):!roomSearchLoading?<Text style={{color:'#929AA2',fontSize:11,textAlign:'center',padding:24}}>No rooms found.</Text>:null
      ):roomUserSearchResults.length?roomUserSearchResults.map(user=><View key={user.id} style={{flexDirection:'row',alignItems:'center',paddingVertical:9}}>
        {user.avatar_url?<Image source={{uri:user.avatar_url}} style={{width:42,height:42,borderRadius:21,marginRight:10}}/>:<View style={{width:42,height:42,borderRadius:21,marginRight:10,backgroundColor:'#E5F4F0',alignItems:'center',justifyContent:'center'}}><Text>👤</Text></View>}
        <View style={{flex:1}}><Text style={{color:'#4B535A',fontSize:12,fontWeight:'700'}}>{user.display_name||'TALKZY User'}</Text><Text style={{color:'#A1A8AE',fontSize:10,marginTop:3}}>TALKZY ID: {user.talkzy_id||'—'}</Text></View>
      </View>):!roomSearchLoading?<Text style={{color:'#929AA2',fontSize:11,textAlign:'center',padding:24}}>No users found.</Text>:null}
    </ScrollView>
  </SafeAreaView>
</Modal>

<Modal
  visible={roomDetailsVisible}
  transparent
  animationType="fade"
  onRequestClose={() => setRoomDetailsVisible(false)}
>
  <View
    style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.80)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 15
    }}
  >
    <View
      style={{
        width: '100%',
        maxHeight: '85%',
        backgroundColor: C.panel,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: C.line,
        overflow: 'hidden'
      }}
    >
      {/* POPUP HEADER */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: C.line
        }}
      >
        <Text
          style={{
            color: C.text,
            fontSize: 19,
            fontWeight: '900',
            flex: 1
          }}
        >
          Room Details
        </Text>

        <TouchableOpacity
          onPress={() => setRoomDetailsVisible(false)}
          style={{ padding: 5 }}
        >
          <Text style={{ color: C.muted, fontSize: 23 }}>
            ✕
          </Text>
        </TouchableOpacity>
      </View>

      {/* THREE TABS */}
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 8,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: C.line
        }}
      >
        {['Information', 'Members', 'Activity'].map(tab => (
          <TouchableOpacity
            key={tab}
            onPress={() => { setRoomDetailsTab(tab); if (tab === 'Activity') loadRoomActivities(roomDetails?.id); }}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 11,
              marginHorizontal: 3,
              borderRadius: 9,
              backgroundColor:
                roomDetailsTab === tab
                  ? C.accent
                  : C.panel2
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 12,
                fontWeight: '900'
              }}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={{ maxHeight: 480 }}
        contentContainerStyle={{ padding: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {roomDetails && (
          <>
            {/* INFORMATION TAB */}
            {roomDetailsTab === 'Information' && (
              <View>
                {/* ROOM IDENTITY HEADER: DP left, aligned details right */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 13,
                    marginBottom: 14,
                    borderRadius: 16,
                    backgroundColor: '#101A31',
                    borderWidth: 1,
                    borderColor: '#354466'
                  }}
                >
                  {roomDetails.room_dp_url ? (
                    <Image
                      source={{ uri: roomDetails.room_dp_url }}
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 18,
                        marginRight: 13,
                        backgroundColor: C.panel2
                      }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 18,
                        marginRight: 13,
                        backgroundColor: '#252044',
                        borderWidth: 1,
                        borderColor: C.accent,
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Text style={{ fontSize: 30 }}>🏠</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
                    <Text
                      numberOfLines={2}
                      ellipsizeMode="tail"
                      style={{
                        color: C.text,
                        fontSize: 18,
                        fontWeight: '900',
                        lineHeight: 22
                      }}
                    >
                      {roomDetails.room_name || 'Room'}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: C.muted,
                        fontSize: 12,
                        marginTop: 6
                      }}
                    >
                      🌍 {roomDetails.country_name || 'Country not set'}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: C.teal,
                        fontSize: 11,
                        fontWeight: '800',
                        marginTop: 5
                      }}
                    >
                      Room ID: {roomDetails.room_talkzy_id || '—'}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    backgroundColor: C.panel2,
                    padding: 14,
                    borderRadius: 12,
                    marginBottom: 12
                  }}
                >
                  <Text style={{ color: C.muted, fontSize: 11 }}>
                    FAMILY
                  </Text>
                  <Text
                    style={{
                      color: C.text,
                      fontSize: 15,
                      fontWeight: '800',
                      marginTop: 5
                    }}
                  >
                    {roomDetails.family_name ||
                      roomDetails.family?.name ||
                      'Not assigned'}
                  </Text>
                </View>

                <View
                  style={{
                    backgroundColor: C.panel2,
                    padding: 14,
                    borderRadius: 12,
                    marginBottom: 12
                  }}
                >
                  <Image
                    source={[require('./assets/lv 0.png'), require('./assets/lv 1.png'), require('./assets/lv 2.png'), require('./assets/lv 3.png'), require('./assets/lv 4.png'), require('./assets/lv 5.png'), require('./assets/lv 6.png')][Math.max(0, Math.min(6, Number(roomDetails.room_level ?? roomDetails.level ?? 0) || 0))]}
                    style={{ width: 76, height: 48, marginTop: 5 }}
                    resizeMode="contain"
                  />
                </View>

                <View
                  style={{
                    backgroundColor: C.panel2,
                    padding: 14,
                    borderRadius: 12,
                    marginBottom: 12
                  }}
                >
                  <Text style={{ color: C.muted, fontSize: 11 }}>
                    ANNOUNCEMENT
                  </Text>
                  <Text
                    style={{
                      color: C.text,
                      fontSize: 13,
                      marginTop: 8,
                      lineHeight: 21
                    }}
                  >
                    {roomDetails.announcement || roomDetails.description ||
                      'No announcement available.'}
                  </Text>
                </View>


                {roomDetails.owner_id === session?.user?.id ? (
                  <TouchableOpacity
                    onPress={() => {
                      setRoomDetailsVisible(false);
                      openRoomSettings(roomDetails, true);
                    }}
                    activeOpacity={0.85}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#5B45C7', paddingVertical: 13, borderRadius: 13, marginTop: 16 }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>⚙️  Settings</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ marginTop: 16, gap: 10 }}>
                    {roomRelationship.isAdmin && (
                      <TouchableOpacity
                        onPress={() => {
                          setRoomDetailsVisible(false);
                          openRoomSettings(roomDetails, true);
                        }}
                        activeOpacity={0.85}
                        style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#5B45C7' }}
                      >
                        <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>🛡️  Admin Room Management</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      disabled={roomActionLoading || roomRelationshipLoading || joiningRoom}
                      onPress={() => roomRelationship.isMember || roomRelationship.isAdmin
                        ? unjoinRoomFromDetails(roomDetails)
                        : joinRoomFromDetails(roomDetails)}
                      activeOpacity={0.85}
                      style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: roomRelationship.isMember || roomRelationship.isAdmin ? '#5A2636' : '#276B58', opacity: roomActionLoading || roomRelationshipLoading ? 0.65 : 1 }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
                        {roomActionLoading || joiningRoom ? 'Please wait…' : roomRelationshipLoading ? 'Loading…' : roomRelationship.isMember || roomRelationship.isAdmin ? 'Unjoin' : 'Join'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={roomActionLoading || roomRelationshipLoading || joiningRoom}
                      onPress={() => toggleRoomDetailsFollow(roomDetails)}
                      activeOpacity={0.85}
                      style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#34466F', opacity: roomActionLoading || roomRelationshipLoading ? 0.65 : 1 }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
                        {roomRelationshipLoading ? 'Loading…' : roomRelationship.isFollowing ? 'Unfollow' : 'Follow'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* MEMBERS TAB */}
            {roomDetailsTab === 'Members' && (
              <View>
                <Text style={{ color: C.text, fontWeight: '900', marginBottom: 10 }}>
                  Room Members ({roomDetailMembers.filter(member => !member.is_visitor).length})
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 12, marginBottom: 12 }}>
                  <Text style={{ color: C.muted, fontSize: 15, marginRight: 8 }}>⌕</Text>
                  <TextInput
                    value={memberSearch}
                    onChangeText={setMemberSearch}
                    placeholder="Search by TALKZY User ID"
                    placeholderTextColor={C.muted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="default"
                    returnKeyType="search"
                    style={{ flex: 1, color: C.text, fontSize: 13, paddingVertical: 11 }}
                  />
                  {!!memberSearch && (
                    <TouchableOpacity onPress={() => setMemberSearch('')} hitSlop={8}>
                      <Text style={{ color: C.accent, fontWeight: '800', padding: 4 }}>Clear</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {loadingRoomDetailMembers ? (
                  <ActivityIndicator color={C.accent} />
                ) : roomDetailMembers.filter(member => !member.is_visitor).length === 0 ? (
                  <Text style={{ color: C.muted, marginTop: 8 }}>
                    No members have joined this room yet.
                  </Text>
                ) : roomDetailMembers
                  .filter(member => !member.is_visitor && (!memberSearch.trim() || String(member.talkzy_id || '').toLowerCase().includes(memberSearch.trim().toLowerCase())))
                  .length === 0 ? (
                    <Text style={{ color: C.muted, marginTop: 8 }}>
                      No joined member found with TALKZY ID "{memberSearch.trim()}".
                    </Text>
                  ) : roomDetailMembers
                  .filter(member => !member.is_visitor && (!memberSearch.trim() || String(member.talkzy_id || '').toLowerCase().includes(memberSearch.trim().toLowerCase())))
                  .map(member => (
                    <View key={member.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
                      {member.avatar_url ? <Image source={{ uri: member.avatar_url }} style={{ width: 44, height: 44, borderRadius: 22, marginRight: 8 }} /> : <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.panel2, marginRight: 8, alignItems: 'center', justifyContent: 'center' }}><Text>👤</Text></View>}
                      <Image
                        source={member.user_id === roomDetails?.owner_id
                          ? require('./assets/owner.png')
                          : member.is_admin
                            ? require('./assets/admin.png')
                            : require('./assets/member.png')}
                        style={{ width: 20, height: 20, marginRight: 6 }}
                        resizeMode="contain"
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: C.text, fontSize: 13, fontWeight: '800' }}>{member.display_name || 'TALKZY User'}</Text>
                      </View>
                    </View>
                  ))}
              </View>
            )}

            {/* ACTIVITY TAB */}
            {roomDetailsTab === 'Activity' && (
              <View>
                {loadingRoomActivities ? <ActivityIndicator color={C.accent} /> :
                  roomActivities.length === 0 ? <Text style={{ color: C.muted, marginTop: 8 }}>No published room activities yet.</Text> : (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                      {roomActivities.map(activity => {
                        const activityDate = activity.starts_at || activity.published_at || activity.created_at;
                        const displayDate = activityDate && !Number.isNaN(Date.parse(activityDate))
                          ? new Date(activityDate).toLocaleDateString()
                          : '';
                        return (
                          <TouchableOpacity key={activity.id} activeOpacity={0.85} onPress={() => openRoomActivityDetails(activity)} style={{ width: '48%', backgroundColor: C.panel2, borderRadius: 12, padding: 8, marginBottom: 12 }}>
                            {activity.poster_url
                              ? <Image source={{ uri: activity.poster_url }} style={{ width: '100%', aspectRatio: 1, borderRadius: 9 }} resizeMode="cover" />
                              : <View style={{ width: '100%', aspectRatio: 1, borderRadius: 9, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 34 }}>🎉</Text></View>}
                            {!!displayDate && <Text style={{ color: C.muted, fontSize: 10, marginTop: 7 }}>{displayDate}</Text>}
                            <Text numberOfLines={2} style={{ color: C.text, fontWeight: '900', fontSize: 12, marginTop: 4 }}>{activity.title}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  </View>
</Modal>
                   

      <Modal visible={roomActivityDetailsVisible} transparent animationType="slide" onRequestClose={() => setRoomActivityDetailsVisible(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'flex-end' }}>
          <View style={{ height: '92%', backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <TouchableOpacity onPress={() => setRoomActivityDetailsVisible(false)} style={{ paddingRight: 14 }}><Text style={{ color: C.text, fontSize: 24 }}>‹</Text></TouchableOpacity>
              <Text style={{ color: C.text, fontSize: 18, fontWeight: '900' }}>Activity details</Text>
            </View>
            {roomActivityDetailsLoading ? <ActivityIndicator color={C.accent} style={{ marginTop: 30 }} /> : (
              <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28 }}>
                {roomActivityDetails?.poster_url ? <Image source={{ uri: roomActivityDetails.poster_url }} style={{ width: '100%', height: 190, borderRadius: 15 }} resizeMode="cover" /> : <View style={{ height: 150, borderRadius: 15, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 52 }}>🎉</Text></View>}
                <Text style={{ color: C.text, fontSize: 21, fontWeight: '900', marginTop: 15 }}>{roomActivityDetails?.title || 'Activity'}</Text>
                {!!roomActivityDetails?.description && <Text style={{ color: C.muted, fontSize: 13, lineHeight: 20, marginTop: 9 }}>{roomActivityDetails.description}</Text>}
                <View style={{ backgroundColor: C.panel, borderRadius: 14, padding: 13, marginTop: 14 }}>
                  <Text style={{ color: C.gold, fontWeight: '900', fontSize: 12 }}>EVENT DATE & TIME</Text>
                  <Text style={{ color: C.text, marginTop: 6 }}>{roomActivityDetails?.starts_at ? new Date(roomActivityDetails.starts_at).toLocaleString() : 'Not scheduled'}</Text>
                  {!!roomActivityDetails?.ends_at && <Text style={{ color: C.muted, marginTop: 4 }}>Ends: {new Date(roomActivityDetails.ends_at).toLocaleString()}</Text>}
                </View>
                <View style={{ backgroundColor: C.panel, borderRadius: 14, padding: 13, marginTop: 12 }}>
                  <Text style={{ color: C.text, fontWeight: '900' }}>Hosting Room</Text>
                  <Text style={{ color: C.muted, marginTop: 5 }}>{roomActivityDetailsData?.hosting_room?.room_name || selectedRoom?.room_name || 'Room'}</Text>
                  <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>Room ID: {roomActivityDetailsData?.hosting_room?.room_number || selectedRoom?.room_number || '—'}</Text>
                  <TouchableOpacity onPress={() => { const host=roomDetails; setRoomActivityDetailsVisible(false); setRoomDetailsVisible(false); if(host?.id){ if(host.room_type==='locked'){setJoinTargetRoom(host);setJoinMode('tourist');setJoinPassword('');setShowJoinPassword(true);} else {submitRoomVisit(host,'');} } }} style={{ alignSelf: 'flex-start', backgroundColor: C.accent, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 9, marginTop: 10 }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>GO</Text></TouchableOpacity>
                </View>
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '900', marginTop: 18 }}>Invited Guests ({roomActivityDetailsData?.invited_guests?.length || 0})</Text>
                {(roomActivityDetailsData?.invited_guests || []).length ? roomActivityDetailsData.invited_guests.map(guest => (
                  <View key={guest.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
                    {guest.avatar_url ? <Image source={{ uri: guest.avatar_url }} style={{ width: 34, height: 34, borderRadius: 17 }} /> : <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.panel2 }} />}
                    <View style={{ marginLeft: 10, flex: 1 }}><Text style={{ color: C.text, fontWeight: '800' }}>{guest.display_name || 'User'}</Text><Text style={{ color: C.muted, fontSize: 10 }}>TALKZY ID: {guest.talkzy_id || '—'}</Text></View>
                  </View>
                )) : <Text style={{ color: C.muted, marginTop: 7 }}>No guests invited yet.</Text>}
                {roomActivityDetailsData?.can_manage && roomActivityDetailsData?.can_edit && <View style={{ marginTop:10,padding:12,backgroundColor:C.panel,borderRadius:12 }}>
                  <Text style={{ color:C.text,fontWeight:'900',marginBottom:8 }}>Manage invited guests</Text>
                  {(roomDetailMembers||[]).filter(member=>member.user_id!==session?.user?.id).map(member=>{
                    const uid=member.user_id||member.id;
                    const checked=roomActivityInviteIds.includes(uid);
                    return <TouchableOpacity key={uid} onPress={()=>setRoomActivityInviteIds(current=>checked?current.filter(id=>id!==uid):[...current,uid])} style={{ flexDirection:'row',alignItems:'center',paddingVertical:7 }}>
                      <Text style={{ color:checked?C.gold:C.muted,width:24 }}>{checked?'☑':'□'}</Text>
                      <Text style={{ color:C.text,flex:1,fontSize:12 }}>{member.display_name||'User'} · {member.talkzy_id||'—'}</Text>
                    </TouchableOpacity>;
                  })}
                  <TouchableOpacity disabled={roomActivityInviteSaving} onPress={saveRoomActivityInvites} style={{ backgroundColor:C.accent,padding:10,borderRadius:9,alignItems:'center',marginTop:8 }}><Text style={{ color:'#FFFFFF',fontWeight:'900' }}>{roomActivityInviteSaving?'Saving...':'Save Guest List'}</Text></TouchableOpacity>
                </View>}
                {roomActivityDetailsData?.can_edit && <TouchableOpacity onPress={editRoomActivity} style={{ backgroundColor:C.panel2,padding:12,borderRadius:10,alignItems:'center',marginTop:12 }}><Text style={{ color:C.text,fontWeight:'900' }}>Edit Activity</Text></TouchableOpacity>}
                {roomActivityDetailsData?.activity?.starts_at && Date.parse(roomActivityDetailsData.activity.starts_at)>Date.now() && <View style={{ backgroundColor:C.panel,borderRadius:13,padding:12,marginTop:16 }}>
                  <Text style={{ color:C.text,fontWeight:'900',marginBottom:9 }}>Contribute to this event</Text>
                  <View style={{ flexDirection:'row',flexWrap:'wrap',gap:7 }}>{['Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box'].map(gift=><TouchableOpacity key={gift} onPress={()=>setRoomActivityGift(gift)} style={{ paddingHorizontal:10,paddingVertical:7,borderRadius:9,backgroundColor:roomActivityGift===gift?C.accent:C.panel2 }}><Text style={{ color:C.text,fontSize:11,fontWeight:'800' }}>{gift}</Text></TouchableOpacity>)}</View>
                  <TextInput value={roomActivityGiftQuantity} onChangeText={setRoomActivityGiftQuantity} keyboardType="number-pad" placeholder="Quantity" placeholderTextColor={C.muted} style={{ color:C.text,backgroundColor:C.bg,borderRadius:9,padding:10,marginTop:9 }} />
                  <TouchableOpacity onPress={sendRoomActivityContribution} style={{ backgroundColor:C.accent,padding:11,borderRadius:10,alignItems:'center',marginTop:9 }}><Text style={{ color:'#FFFFFF',fontWeight:'900' }}>Send Event Gift · 20 coins each</Text></TouchableOpacity>
                </View>}
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '900', marginTop: 18 }}>Activity Ranking</Text>
                {(roomActivityDetailsData?.ranking || []).length ? roomActivityDetailsData.ranking.map(person => (
                  <View key={person.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line }}>
                    <Text style={{ color: C.gold, width: 25, fontWeight: '900' }}>#{person.rank}</Text>
                    {person.avatar_url ? <Image source={{ uri: person.avatar_url }} style={{ width: 36, height: 36, borderRadius: 18 }} /> : <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.panel2 }} />}
                    <View style={{ marginLeft: 9, flex: 1 }}><Text style={{ color: C.text, fontWeight: '800' }}>{person.display_name}</Text><Text style={{ color: C.muted, fontSize: 10 }}>TALKZY ID: {person.talkzy_id || '—'}</Text></View>
                    <Text style={{ color: C.gold, fontWeight: '900' }}>{Number(person.total_coins || 0).toLocaleString()} 🪙</Text>
                  </View>
                )) : <Text style={{ color: C.muted, marginTop: 7 }}>No event contributions yet.</Text>}
                {roomActivityDetailsData?.can_end && <TouchableOpacity onPress={() => endRoomActivity(roomActivityDetails?.id)} style={{ backgroundColor: '#54233A', borderColor: C.danger, borderWidth: 1, borderRadius: 13, padding: 14, alignItems: 'center', marginTop: 22 }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>End</Text></TouchableOpacity>}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal
  visible={showCreateRoomPasswordPopup}
  transparent
  animationType="fade"
  onRequestClose={() => setShowCreateRoomPasswordPopup(false)}
>
  <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', padding: 22 }}>
    <View style={{ backgroundColor: C.panel, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: C.gold }}>
      <Text style={{ color: C.text, fontSize: 20, fontWeight: '900', textAlign: 'center', marginBottom: 18 }}>
        Room password
      </Text>
      <TextInput
        value={roomPassword}
        onChangeText={setRoomPassword}
        placeholder="Enter room password"
        placeholderTextColor={C.muted}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        style={{ color: C.text, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, marginBottom: 18 }}
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            setRoomType('public');
            setRoomPassword('');
            setShowCreateRoomPasswordPopup(false);
          }}
          style={{ flex: 1, minHeight: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}
        >
          <Text style={{ color: C.text, fontSize: 13, fontWeight: '900' }}>Unlock</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            const trimmedPassword = roomPassword.trim();
            if (!trimmedPassword) {
              Alert.alert('Password required', 'Enter a password before locking the room.');
              return;
            }
            if (trimmedPassword.length < 4 || trimmedPassword.length > 64) {
              Alert.alert('Invalid password', 'Room password must be between 4 and 64 characters.');
              return;
            }
            setRoomPassword(trimmedPassword);
            setRoomType('locked');
            setShowCreateRoomPasswordPopup(false);
          }}
          style={{ flex: 1, minHeight: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.accent, borderWidth: 1, borderColor: C.gold }}
        >
          <Text style={{ color: '#17120A', fontSize: 13, fontWeight: '900' }}>Lock</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>

<Modal
  visible={showJoinPassword}
  transparent
  animationType="fade"
  onRequestClose={() => {
    setShowJoinPassword(false);
    setJoinPassword('');
    setJoinTargetRoom(null);
  }}
>
  <View
    style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.75)',
      justifyContent: 'center',
      padding: 22
    }}
  >
    <View
      style={{
        backgroundColor: C.panel,
        padding: 22,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: C.gold
      }}
    >
      <Text
        style={{
          color: C.text,
          fontSize: 21,
          fontWeight: '900',
          textAlign: 'center',
          marginBottom: 10
        }}
      >
        🔒 Private Room
      </Text>

      <Text
        style={{
          color: C.muted,
          textAlign: 'center',
          marginBottom: 18
        }}
      >
        Enter the password to {joinMode === 'tourist' ? 'visit' : 'join'}
        {joinTargetRoom
          ? ` ${joinTargetRoom.room_name}`
          : ' this room'}.
      </Text>

      <TextInput
        value={joinPassword}
        onChangeText={setJoinPassword}
        placeholder="Enter room password"
        placeholderTextColor={C.muted}
        secureTextEntry
        autoCapitalize="none"
        style={{
          color: C.text,
          backgroundColor: C.bg,
          borderWidth: 1,
          borderColor: C.gold,
          borderRadius: 12,
          padding: 14,
          marginBottom: 18
        }}
      />

      <Button
        title={joiningRoom ? 'Please wait...' : joinMode === 'tourist' ? 'Visit as Tourist' : 'Join as Member'}
        onPress={() => joinMode === 'tourist' ? submitRoomVisit(joinTargetRoom, joinPassword) : submitRoomJoin(joinTargetRoom, joinPassword)}
        disabled={joiningRoom || !joinPassword.trim()}
      />

      <Button
        title="Visit as Tourist"
        secondary
        onPress={() => setJoinMode('tourist')}
        disabled={joiningRoom || joinMode === 'tourist'}
      />

      <Button
        title="Cancel"
        secondary
        onPress={() => {
          setShowJoinPassword(false);
          setJoinPassword('');
          setJoinTargetRoom(null);
        }}
      />
    </View>
  </View>
</Modal>
      
          </SafeAreaView>
  );

  function exitCurrentRoom(skipServerCleanup = false, leaveClearedAt = null) {
    const roomId = selectedRoom?.id || null;
    const userId = session?.user?.id || 'unknown';

    // Ignore rapid duplicate taps for the same room.
    if (roomId && roomExitInProgressRef.current[roomId]) return;
    if (roomId) roomExitInProgressRef.current[roomId] = true;

    // Immediately and synchronously leave the room UI. No network/storage wait
    // is allowed to block navigation.
    setShowRoomMenu(false);
    setShowRoomTools(false);
    setShowRoomGiftPanel(false);
    setShowRoomThemeMenu(false);
    setShowRoomUsers(false);
    setShowRoomMessageMenu(false);
    setShowRoomInfo(false);
    setRoomDetailsVisible(false);
    setRoomDetails(null);
    setShowMicControlPopup(false);
    setMicControlSeat(null);
    setShowLuckyBagPopup(false);
    setLuckyBagHistoryView(false);
    setShowYoutubePanel(false);
    setShowYoutubePicker(false);
    setYoutubePickedItem(null);
    setYoutubeSelectedVideo(null);
    setYoutubePreviewVideoId(null);
    setYoutubeUrlInput('');
    setYoutubeSearchQuery('');
    setShowMusicPanel(false);
    setMusicMinimized(false);
    setShowRoomActivityComposer(false);
    setShowCreateRoomActivity(false);
    setActivitySelectedRoom(null);
    setShowPosterOptions(false);
    setShowPosterTemplates(false);
    setShowPosterEditor(false);
    setShowMicCountPicker(false);
    setShowJoinPassword(false);
    setRoomChatText('');
    setMicGame(null);
    setRoomSettingsSubpage(null);
    setIsOnMic(false);
    setMyMicSeat(null);
    setIsMicMuted(false);
    setIsRoomMinimized(false);
    setIsRoomTourist(false);
    setMicSeats([]);
    setRoomPresence([]);
    setRoomChatMessages([]);
    roomChatActiveRoomIdRef.current = null;
    ++roomChatLoadVersionRef.current;
    ++micSeatActionVersionRef.current;
    setShowRoomChatComposer(false);
    setSelectedRoom(null);
    ++micSeatLoadVersionRef.current;
    setActiveTab('Room');
    setScreen('main');

    // Durable chat cutoff + server leave are best-effort background cleanup.
    if (roomId) {
      const cutoff = Math.max(Date.now(), leaveClearedAt ? new Date(leaveClearedAt).getTime() || 0 : 0);
      roomChatLocalCutoffRef.current[roomId] = cutoff;
      const cutoffKey = `talkzy-room-chat-cutoff:${userId}:${roomId}`;

      const cleanup = (async () => {
        try {
          await AsyncStorage.setItem(cutoffKey, String(cutoff));
        } catch (error) {
          console.log('Room exit cutoff save error:', error?.message || error);
        }

        if (!skipServerCleanup) {
          try {
            await waitForMicSeatActions();
            const response = await api(`/api/rooms/${roomId}/presence/leave`, { method: 'POST' });
            const serverCutoff = response?.clearedAt ? new Date(response.clearedAt).getTime() : 0;
            const finalCutoff = Math.max(cutoff, serverCutoff || 0);
            roomChatLocalCutoffRef.current[roomId] = finalCutoff;
            try {
              await AsyncStorage.setItem(cutoffKey, String(finalCutoff));
            } catch (error) {
              console.log('Room exit cutoff update error:', error?.message || error);
            }
          } catch (error) {
            console.log('Room exit server cleanup error:', error?.message || error);
          }
        }
      })();

      roomLeaveCleanupRef.current[roomId] = cleanup;
      cleanup.finally(() => {
        if (roomLeaveCleanupRef.current[roomId] === cleanup) {
          delete roomLeaveCleanupRef.current[roomId];
        }
        // Release the duplicate-tap guard even if the server is unavailable.
        delete roomExitInProgressRef.current[roomId];
      });
    }
  }

  // Return from Room Setting to the exact screen that opened it. When it was
  // opened from the room information popup, restore that popup as well.
  function returnFromRoomSettings() {
    const reopenRoomInfo = roomSettingsReturnToRoomInfo === true;
    // Room Information is a modal hosted by the room interior. Restore that
    // exact host screen explicitly instead of relying on a previously inferred
    // screen value.
    const targetScreen = reopenRoomInfo ? 'roomInterior' : (roomSettingsReturnScreen || 'main');
    setScreen(targetScreen);
    setRoomDetailsVisible(reopenRoomInfo);
    setRoomSettingsReturnToRoomInfo(false);
  }

  function openGreedyGame(game, closeGreedyMenu = false) {
    if (!game?.available) return;
    if (closeGreedyMenu) setShowGreedyMenu(false);
    if (game.key === 'fruitcrown') setShowRoyalFruitCrown(true);
    else if (game.key === 'divinejackpot') setShowDivineJackpot(true);
    else if (game.key === 'elephant') setShowLuckyElephant(true);
    else if (game.key === 'jungle') setShowJungleKingdom(true);
    else if (game.key === 'royal77') setShowRoyal77(true);
    else if (game.key === 'ruby') setShowRubyJackpot(true);
    else if (game.key === 'billionaire9') setShowBillionaire9(true);
    else if (game.key === 'lucky777') setShowLucky777(true);
    else if (game.key === 'rocketrush') setShowRocketRush(true);
    else if (game.key === 'threepatti') setShowThreePatti(true);
  }

  async function openRoomSettings(room, returnToRoomInfo = false) {
    if (!room?.id || !session?.user?.id) return;
    // Capture the navigation origin before any asynchronous permission lookup.
    // The Room Information action must always return to its modal in the room.
    setRoomSettingsReturnScreen(returnToRoomInfo ? 'roomInterior' : (screen === 'roomInterior' ? 'roomInterior' : 'main'));
    setRoomSettingsReturnToRoomInfo(returnToRoomInfo === true);
    const isOwner = room.owner_id === session.user.id;
    let isAdmin = false;
    if (!isOwner) {
      try {
        const relationship = await api(`/api/rooms/${room.id}/relationship`);
        isAdmin = relationship?.isAdmin === true;
      } catch {}
    }
    if (!isOwner && !isAdmin) {
      return Alert.alert('Room Management', 'Only this room’s owner or current administrators can open room management.');
    }
    setRoomSettingsAdminMode(!isOwner);
    const requestVersion = ++roomSettingsLoadVersionRef.current;
    const requestUserId = session.user.id;
    const isCurrentRequest = () =>
      roomSettingsLoadVersionRef.current === requestVersion &&
      activeUserIdRef.current === requestUserId &&
      selectedRoomIdRef.current === room.id;

    // Open immediately with the room card data so the settings screen never
    // appears blank while the latest settings are being fetched.
    const initialRoom = {
      ...room,
      room_name: room.room_name || room.name || '',
      description: room.description || room.announcement || '',
      room_dp_url: room.room_dp_url || room.roomDpUrl || null
    };
    setSelectedRoom(initialRoom);
    setRoomSettingsSubpage(null);
    setRoomSettingName(initialRoom.room_name);
    setRoomSettingAnnouncement(initialRoom.description);
    setRoomSettingDp(initialRoom.room_dp_url);
    setRoomSettingsPassword('');
    setRoomSettingsType(initialRoom.room_type || 'public');
    setTouristsOnMic(true);
    setTouristsSendText(true);
    setTouristsSendPic(false);
    setRoomGameStartPermissions({"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"});
    setRoomGamePermissionPopup(null);
    setScreen('roomSettings');
    if (!isOwner) {
      try {
        const result = await api(`/api/rooms/${room.id}/members`);
        if (roomSettingsLoadVersionRef.current !== requestVersion) return;
        setRoomSettingMembers(result.members || []);
        setRoomSettingsSubpage('members');
      } catch (e) {
        Alert.alert('Room Management', e.message || 'Could not load room members.');
      }
      return;
    }

    try {
      const result = await api(`/api/rooms/${room.id}/settings`);
      if (!isCurrentRequest()) return;
      const latestRoom = {
        ...initialRoom,
        ...(result.room || {}),
        room_name: result.room?.room_name || initialRoom.room_name || 'Your Room',
        description: result.room?.description ?? initialRoom.description,
        room_dp_url: result.room?.room_dp_url ?? initialRoom.room_dp_url
      };
      setSelectedRoom(latestRoom);
      setTouristsOnMic(result.settings?.tourists_on_mic !== false);
      setTouristsSendText(result.settings?.tourists_send_text !== false);
      setTouristsSendPic(result.settings?.tourists_send_pic === true);
      setRoomGameStartPermissions({ ...{"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"}, ...(result.settings?.game_start_permissions || {}) });
      setRoomSettingName(latestRoom.room_name);
      setRoomSettingAnnouncement(latestRoom.description || '');
      setRoomSettingDp(latestRoom.room_dp_url || null);
      setRoomSettingsType(latestRoom.room_type || 'public');
    } catch (e) {
      if (isCurrentRequest()) Alert.alert('Room Settings', e.message || 'Could not load room settings. You can still view the room details already loaded.');
    }
  }

  async function updateRoomPasswordSetting(nextType) {
    if (!selectedRoom?.id || selectedRoom.owner_id !== session?.user?.id) return;
    const password = roomSettingsPassword.trim();
    if (nextType === 'locked' && (password.length < 4 || password.length > 64)) {
      return Alert.alert('Password required', 'Enter a password between 4 and 64 characters to lock this room.');
    }
    try {
      setRoomSettingSaving(true);
      const payload = nextType === 'locked'
        ? { roomType: 'locked', password }
        : { roomType: 'public' };
      const result = await api(`/api/rooms/${selectedRoom.id}/settings`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      setRoomSettingsType(result.room?.room_type || nextType);
      setSelectedRoom(old => ({ ...old, ...result.room }));
      setRoomDetails(old => old?.id === selectedRoom.id ? { ...old, ...result.room, announcement: result.room.description } : old);
      setRoomSettingsPassword('');
      setShowRoomSettingsPasswordPopup(false);
      await Promise.all([loadMyRooms(), loadPublicRooms()]);
      Alert.alert(nextType === 'locked' ? 'Room locked' : 'Room unlocked', nextType === 'locked' ? 'A password is now required to enter this room.' : 'This room is now public and no password is required.');
    } catch (e) {
      Alert.alert('Password update failed', e.message || 'Could not update room password.');
    } finally {
      setRoomSettingSaving(false);
    }
  }

  async function saveRoomSettings() {
    if (!selectedRoom?.id || selectedRoom.owner_id !== session?.user?.id) return;
    if (!roomSettingName.trim()) return Alert.alert('Room name required', 'Enter a room name.');
    try {
      setRoomSettingSaving(true);
      let roomDpUrl = roomSettingDp;
      if (roomDpUrl && !roomDpUrl.startsWith('http')) {
        const response = await fetch(roomDpUrl);
        const bytes = await response.arrayBuffer();
        const path = `${session.user.id}/rooms/${selectedRoom.id}/${Date.now()}.jpg`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
        if (error) throw error;
        roomDpUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const result = await api(`/api/rooms/${selectedRoom.id}/settings`, {
        method: 'PATCH',
        body: JSON.stringify({ roomName: roomSettingName.trim(), announcement: roomSettingAnnouncement, roomDpUrl,
          roomType: roomSettingsType, password: roomSettingsPassword || undefined,
          touristsOnMic, touristsSendText, touristsSendPic, gameStartPermissions: roomGameStartPermissions })
      });
      setSelectedRoom(old => ({ ...old, ...result.room }));
      setRoomDetails(old => old?.id === selectedRoom.id ? { ...old, ...result.room, announcement: result.room.description } : old);
      setRoomSettingDp(result.room.room_dp_url || null); setRoomSettingsPassword('');
      await Promise.all([loadMyRooms(), loadPublicRooms()]);
      Alert.alert('Saved', 'Your room settings have been updated.');
    } catch (e) { Alert.alert('Save failed', e.message); }
    finally { setRoomSettingSaving(false); }
  }

  async function loadRoomSettingsSubpage(page) {
    setRoomSettingsSubpage(page);
    try {
      const suffix = page === 'admins' ? 'admins' : page === 'kicklist' ? 'kicklist' : 'members';
      const result = await api(`/api/rooms/${selectedRoom.id}/${suffix}`);
      if (page === 'admins') setRoomSettingAdmins(result.admins || []);
      else if (page === 'kicklist') setRoomSettingKicked(result.kicked || []);
      else setRoomSettingMembers(result.members || []);
    } catch (e) { Alert.alert('Room Management', e.message); }
  }

  async function addRoomAdmin(userId) {
    try {
      await api(`/api/rooms/${selectedRoom.id}/admins`, { method: 'POST', body: JSON.stringify({ userId }) });
      Alert.alert('Administrator added', 'This member is now a room administrator.');
      await loadRoomSettingsSubpage('admins');
    } catch (e) { Alert.alert('Could not add administrator', e.message); }
  }

  async function chooseRoomActivityPoster() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert('Permission required', 'Allow photo access to choose an activity poster.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.85 });
    if (!result.canceled && result.assets?.[0]?.uri) setRoomActivityPoster(result.assets[0].uri);
  }

  async function createAndPublishRoomActivity() {
    const roomActivityRoomId = selectedRoom?.id || roomDetails?.id;
    if (!roomActivityRoomId) return Alert.alert('Activity', 'Open the hosting room information first.');
    if (!roomActivityTitle.trim()) return Alert.alert('Title required', 'Enter an activity title.');
    try {
      setRoomActivitySaving(true);
      let posterUrl = roomActivityPoster;
      if (posterUrl && !posterUrl.startsWith('http')) {
        const response = await fetch(posterUrl);
        const bytes = await response.arrayBuffer();
        const path = `${session.user.id}/rooms/${roomActivityRoomId}/activities/${Date.now()}.jpg`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
        if (error) throw error;
        posterUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const payload = { title: roomActivityTitle.trim(), description: roomActivityDescription, posterUrl,
        startsAt: roomActivityStartsAt.trim() ? new Date(roomActivityStartsAt).toISOString() : null,
        endsAt: roomActivityEndsAt.trim() ? new Date(roomActivityEndsAt).toISOString() : null };
      if ((roomActivityStartsAt.trim() && Number.isNaN(Date.parse(roomActivityStartsAt))) || (roomActivityEndsAt.trim() && Number.isNaN(Date.parse(roomActivityEndsAt)))) throw new Error('Enter a valid date and time.');
      if (roomActivityEditingId) {
        await api(`/api/rooms/${roomActivityRoomId}/activities/${roomActivityEditingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
      } else {
        const created = await api(`/api/rooms/${roomActivityRoomId}/activities`, { method: 'POST', body: JSON.stringify(payload) });
        await api(`/api/rooms/${roomActivityRoomId}/activities/${created.activity.id}/publish`, { method: 'POST' });
      }
      setShowRoomActivityComposer(false); setRoomActivityTitle(''); setRoomActivityDescription(''); setRoomActivityPoster(null); setRoomActivityStartsAt(''); setRoomActivityEndsAt(''); setRoomActivityEditingId(null);
      await loadRoomActivities(roomActivityRoomId);
      Alert.alert(roomActivityEditingId ? 'Updated' : 'Published', roomActivityEditingId ? 'Your activity was updated.' : 'Your room activity is now visible to room members.');
    } catch (e) { Alert.alert('Activity error', e.message); }
    finally { setRoomActivitySaving(false); }
  }

  async function removeRoomAdmin(userId) {
    try { await api(`/api/rooms/${selectedRoom.id}/admins/${userId}`, { method: 'DELETE' }); setRoomSettingAdmins(items => items.filter(x => x.user_id !== userId)); }
    catch (e) { Alert.alert('Admin List', e.message); }
  }
  async function unkickRoomMember(userId) {
    try { await api(`/api/rooms/${selectedRoom.id}/kicklist/${userId}`, { method: 'DELETE' }); setRoomSettingKicked(items => items.filter(x => x.user_id !== userId)); }
    catch (e) { Alert.alert('Kick List', e.message); }
  }
  async function toggleRoomChatBan(item) {
    if (!selectedRoom?.id || !item?.user_id || item.is_admin) return;
    const nextBanned = !item.is_chat_banned;
    const action = async () => {
      try {
        await api(`/api/rooms/${selectedRoom.id}/chat-bans/${item.user_id}`, {
          method: nextBanned ? 'POST' : 'DELETE'
        });
        setRoomSettingMembers(items => items.map(row => row.user_id === item.user_id
          ? { ...row, is_chat_banned: nextBanned } : row));
        Alert.alert(nextBanned ? 'Room chat banned' : 'Chat ban removed',
          nextBanned
            ? 'This user can remain in the room and use voice/music, but cannot send messages in this room.'
            : 'This user can send messages in this room again.');
      } catch (e) { Alert.alert('Room Chat Moderation', e.message || 'Could not update chat ban.'); }
    };
    Alert.alert(nextBanned ? 'Chat-ban this user?' : 'Remove chat ban?',
      nextBanned
        ? 'They will stay in the room and keep voice/mic access, but cannot send room chat messages.'
        : 'They will be able to send room chat messages again.',
      [{ text: 'Cancel', style: 'cancel' }, { text: nextBanned ? 'Chat Ban' : 'Unban', style: nextBanned ? 'destructive' : 'default', onPress: action }]);
  }
  async function kickRoomMember(userId) {
    Alert.alert('Kick member?', 'This member will be removed and blocked from rejoining until unblocked from the Kick List.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Kick', style: 'destructive', onPress: async () => {
        try { await api(`/api/rooms/${selectedRoom.id}/members/${userId}/kick`, { method: 'POST' }); setRoomSettingMembers(items => items.filter(x => x.user_id !== userId)); }
        catch (e) { Alert.alert('Kick failed', e.message); }
      }}
    ]);
  }
  async function openRoomActivityDetails(activity) {
    const activityRoomId = selectedRoom?.id || roomDetails?.id;
    if (!activityRoomId || !activity?.id) return;
    setRoomActivityDetails(activity); setRoomActivityDetailsData(null);
    setRoomActivityDetailsVisible(true); setRoomActivityDetailsLoading(true);
    try {
      const result = await api(`/api/rooms/${activityRoomId}/activities/${activity.id}/details`);
      setRoomActivityDetailsData(result); setRoomActivityInviteIds((result.invited_guests||[]).map(g=>g.user_id));
    } catch (error) { Alert.alert('Activity', error.message || 'Could not load activity details.'); }
    finally { setRoomActivityDetailsLoading(false); }
  }

  async function editRoomActivity() {
    const activity=roomActivityDetails;
    if(!activity || !roomActivityDetailsData?.can_edit) return;
    setRoomActivityEditingId(activity.id);
    setRoomActivityTitle(activity.title||'');
    setRoomActivityDescription(activity.description||'');
    setRoomActivityPoster(activity.poster_url||null);
    setRoomActivityStartsAt(activity.starts_at ? new Date(activity.starts_at).toISOString().slice(0,16).replace('T',' ') : '');
    setRoomActivityEndsAt(activity.ends_at ? new Date(activity.ends_at).toISOString().slice(0,16).replace('T',' ') : '');
    setRoomActivityDetailsVisible(false);
    setShowRoomActivityComposer(true);
  }

  async function saveRoomActivityInvites() {
    const roomId=selectedRoom?.id||roomDetails?.id;
    if(!roomId||!roomActivityDetails?.id) return;
    try {
      setRoomActivityInviteSaving(true);
      await api(`/api/rooms/${roomId}/activities/${roomActivityDetails.id}/invites`,{method:'PUT',body:JSON.stringify({userIds:roomActivityInviteIds})});
      const result=await api(`/api/rooms/${roomId}/activities/${roomActivityDetails.id}/details`);
      setRoomActivityDetailsData(result);
      Alert.alert('Invitations saved','The invited guest list has been updated.');
    } catch(e){Alert.alert('Invitations',e.message||'Could not save invitations.');}
    finally{setRoomActivityInviteSaving(false);}
  }

  async function sendRoomActivityContribution() {
    const roomId=selectedRoom?.id||roomDetails?.id;
    if(!roomId||!roomActivityDetails?.id) return;
    const quantity=Math.max(1,Math.min(7777,parseInt(roomActivityGiftQuantity,10)||1));
    try {
      const result=await api(`/api/rooms/${roomId}/activities/${roomActivityDetails.id}/contribute`,{method:'POST',body:JSON.stringify({giftName:roomActivityGift,quantity})});
      const data=await api(`/api/rooms/${roomId}/activities/${roomActivityDetails.id}/details`);
      setRoomActivityDetailsData(data);
      Alert.alert('Contribution sent',`${Number(result.total_coins||quantity*20).toLocaleString()} coins contributed to this event.`);
    } catch(e){Alert.alert('Contribution',e.message||'Could not send contribution.');}
  }

  async function endRoomActivity(activityId) {
    const activityRoomId = selectedRoom?.id || roomDetails?.id;
    if (!activityRoomId || !activityId) return;
    Alert.alert('End activity?', 'This activity can only be ended before its scheduled start.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'End activity', style: 'destructive', onPress: async () => {
        try {
          await api(`/api/rooms/${activityRoomId}/activities/${activityId}/end`, { method: 'POST' });
          setRoomActivityDetailsVisible(false); await loadRoomActivities(activityRoomId);
        } catch (error) { Alert.alert('Activity', error.message); }
      }}
    ]);
  }

async function completeRoomActivity(activityId) {
    try {
      await api(`/api/rooms/${selectedRoom.id}/activities/${activityId}/complete`, { method: 'POST' });
      await loadRoomActivities(selectedRoom.id);
    } catch (e) { Alert.alert('Activity', e.message); }
  }

  async function loadRoomActivities(roomId) {
    if (!roomId) return;
    const requestVersion = ++roomActivityLoadVersionRef.current;
    const isCurrentRequest = () =>
      roomActivityLoadVersionRef.current === requestVersion &&
      (roomDetailsIdRef.current === roomId || selectedRoomIdRef.current === roomId);
    setLoadingRoomActivities(true);
    try {
      const result = await api(`/api/rooms/${roomId}/activities`);
      if (isCurrentRequest()) setRoomActivities(result.activities || []);
    } catch (e) {
      if (isCurrentRequest()) { setRoomActivities([]); console.log('Room activities:', e.message); }
    } finally {
      if (roomActivityLoadVersionRef.current === requestVersion) setLoadingRoomActivities(false);
    }
  }
}