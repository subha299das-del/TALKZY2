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
import { appwriteSignUp, appwriteSignIn, appwriteGetCurrentSession, appwriteCreateJwt, appwriteSignInWithGoogle, appwriteSignOut, appwriteAccount, appwriteStorage, APPWRITE_PROFILE_BUCKET_ID, APPWRITE_PROFILE_FOLDER_ID, appwriteUniqueId, appwriteProfileFileUrl, appwriteProfileFilePermissions, appwriteUploadMedia, appwriteDeleteMedia } from './appwrite';
import { useAudioPlayer } from 'expo-audio';
import 'react-native-url-polyfill/auto';
import RoomShortcutIcon from './RoomShortcutIcon';
import HtmlCssIcon from './HtmlCssIcon';
import PropStoreScreen from './PropStoreScreen';
import UniqueIdScreen from './UniqueIdScreen';
import CoinSellerPanel from './CoinSellerPanel';
import RoomRewards from './RoomRewards';
import RoomLevelPanel from './RoomLevelPanel'; // Shared live room EXP and level progression
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { WebView } from 'react-native-webview';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Stop, Rect, Path, Circle } from 'react-native-svg';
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
import CPSpaceScreen from './CPSpaceScreen';
import VipScreen from './VipScreen';
import SVIPScreen from './SVIPScreen';
import FamilyScreen from './FamilyScreen';
import FounderControlCenter from './FounderControlCenter';
import { DynamicAssetImage, DynamicAssetLottie, useDynamicAsset } from './DynamicAssets';
import { useServerRuntimeConfig } from './ServerControlledRuntime';

WebBrowser.maybeCompleteAuthSession();
const MIC_ON_ICON = require('./assets/mic_on.png');
const CP_MIC_EFFECT_HTML = {
  3: "<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1\"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}*{box-sizing:border-box}.wrap{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden}.heart{position:relative;z-index:2;width:76%;height:76%;overflow:visible;filter:drop-shadow(0 0 2px #ff174f);transform-origin:50% 55%;animation:pulse 1.5s ease-in-out infinite}@keyframes pulse{0%,100%{transform:scale(1)}15%{transform:scale(1.12)}30%{transform:scale(1)}45%{transform:scale(1.07)}60%{transform:scale(1)}}.ecg{position:relative;z-index:2;width:100%;height:20%;overflow:visible;filter:drop-shadow(0 0 2px #ff174f)}.line{fill:none;stroke:#ff174f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:400;stroke-dashoffset:400;animation:trace 1.8s linear infinite}@keyframes trace{0%{stroke-dashoffset:400;opacity:.35}12%{opacity:1}82%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}.bubbles{position:absolute;inset:0;z-index:1;pointer-events:none}.bubble{position:absolute;bottom:-12%;left:var(--x);width:var(--s);height:var(--s);border:1px solid #ff9bb8aa;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff9 0 9%,#ff8eae88 28%,#ff174f22 72%,#ff174f08 100%);box-shadow:inset -2px -2px 4px #ff174f33,0 0 5px #ff477855;opacity:0;animation:rise var(--t) ease-in infinite;animation-delay:var(--d)}.bubble:after{content:\"\";position:absolute;left:25%;top:17%;width:23%;height:13%;border-radius:50%;background:#fff9;transform:rotate(-35deg)}@keyframes rise{0%{transform:translate3d(0,0,0) scale(.55);opacity:0}12%{opacity:.85}55%{transform:translate3d(var(--drift),-55%,0) scale(1);opacity:.75}88%{opacity:.55}100%{transform:translate3d(calc(var(--drift)*-.5),-125%,0) scale(.7);opacity:0}}.bubbles{display:none!important}</style></head><body><div class=\"wrap\"><div class=\"bubbles\"><i class=\"bubble\" style=\"--x:8%;--s:5px;--t:3.8s;--d:-1.2s;--drift:7px\"></i><i class=\"bubble\" style=\"--x:22%;--s:4px;--t:4.4s;--d:-3s;--drift:-6px\"></i><i class=\"bubble\" style=\"--x:38%;--s:6px;--t:3.5s;--d:-.5s;--drift:5px\"></i><i class=\"bubble\" style=\"--x:59%;--s:4px;--t:4.1s;--d:-2.4s;--drift:-7px\"></i><i class=\"bubble\" style=\"--x:76%;--s:6px;--t:3.7s;--d:-1.8s;--drift:6px\"></i><i class=\"bubble\" style=\"--x:91%;--s:4px;--t:4.5s;--d:-3.5s;--drift:-5px\"></i></div><svg class=\"heart\" viewBox=\"0 0 200 190\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffb3c8\"/><stop offset=\".32\" stop-color=\"#ff4778\"/><stop offset=\".68\" stop-color=\"#ed003f\"/><stop offset=\"1\" stop-color=\"#79001f\"/></linearGradient></defs><path d=\"M100 177C83 160 15 105 15 58 15 5 80-8 100 43 120-8 185 5 185 58c0 47-68 102-85 119Z\" fill=\"url(#g)\" stroke=\"#ff9bb8\" stroke-width=\"3\"/><path d=\"M37 51C39 21 70 19 84 43\" fill=\"none\" stroke=\"#fff\" stroke-width=\"11\" opacity=\".7\" stroke-linecap=\"round\"/></svg><svg class=\"ecg\" viewBox=\"0 0 400 70\" preserveAspectRatio=\"none\"><path class=\"line\" d=\"M0 36H105L130 36 148 12 165 59 185 3 207 36H400\"/></svg></div></body></html>",
  4: "<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1\"><style>\nhtml,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}*{box-sizing:border-box}\n.wrap{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden}\n.heart{position:relative;z-index:2;width:76%;height:76%;overflow:visible;filter:drop-shadow(0 0 2px #ff174f);transform-origin:50% 55%;animation:pulse 1.5s ease-in-out infinite}\n@keyframes pulse{0%,100%{transform:scale(1)}15%{transform:scale(1.12)}30%{transform:scale(1)}45%{transform:scale(1.07)}60%{transform:scale(1)}}\n.ecg{position:relative;z-index:2;width:100%;height:20%;overflow:visible;filter:drop-shadow(0 0 2px #ff174f)}\n.line{fill:none;stroke:#ff174f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:400;stroke-dashoffset:400;animation:trace 1.8s linear infinite}\n@keyframes trace{0%{stroke-dashoffset:400;opacity:.35}12%{opacity:1}82%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}\n.bubbles{position:absolute;inset:0;z-index:1;pointer-events:none}\n.bubble{position:absolute;bottom:-12%;left:var(--x);width:var(--s);height:var(--s);border:1px solid #ff9bb8aa;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff9 0 9%,#ff8eae88 28%,#ff174f22 72%,#ff174f08 100%);box-shadow:inset -2px -2px 4px #ff174f33,0 0 5px #ff477855;opacity:0;animation:rise var(--t) ease-in infinite;animation-delay:var(--d)}\n.bubble:after{content:\"\";position:absolute;left:25%;top:17%;width:23%;height:13%;border-radius:50%;background:#fff9;transform:rotate(-35deg)}\n@keyframes rise{0%{transform:translate3d(0,0,0) scale(.55);opacity:0}12%{opacity:.85}55%{transform:translate3d(var(--drift),-55%,0) scale(1);opacity:.75}88%{opacity:.55}100%{transform:translate3d(calc(var(--drift)*-.5),-125%,0) scale(.7);opacity:0}}\n</style></head><body><div class=\"wrap\"><div class=\"bubbles\">\n<i class=\"bubble\" style=\"--x:8%;--s:5px;--t:3.8s;--d:-1.2s;--drift:7px\"></i><i class=\"bubble\" style=\"--x:22%;--s:4px;--t:4.4s;--d:-3s;--drift:-6px\"></i><i class=\"bubble\" style=\"--x:38%;--s:6px;--t:3.5s;--d:-.5s;--drift:5px\"></i><i class=\"bubble\" style=\"--x:59%;--s:4px;--t:4.1s;--d:-2.4s;--drift:-7px\"></i><i class=\"bubble\" style=\"--x:76%;--s:6px;--t:3.7s;--d:-1.8s;--drift:6px\"></i><i class=\"bubble\" style=\"--x:91%;--s:4px;--t:4.5s;--d:-3.5s;--drift:-5px\"></i>\n</div><svg class=\"heart\" viewBox=\"0 0 200 190\"><defs><linearGradient id=\"g4\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffb3c8\"/><stop offset=\".32\" stop-color=\"#ff4778\"/><stop offset=\".68\" stop-color=\"#ed003f\"/><stop offset=\"1\" stop-color=\"#79001f\"/></linearGradient></defs><path d=\"M100 177C83 160 15 105 15 58 15 5 80-8 100 43 120-8 185 5 185 58c0 47-68 102-85 119Z\" fill=\"url(#g4)\" stroke=\"#ff9bb8\" stroke-width=\"3\"/><path d=\"M37 51C39 21 70 19 84 43\" fill=\"none\" stroke=\"#fff\" stroke-width=\"11\" opacity=\".7\" stroke-linecap=\"round\"/></svg><svg class=\"ecg\" viewBox=\"0 0 400 70\" preserveAspectRatio=\"none\"><path class=\"line\" d=\"M0 36H105L130 36 148 12 165 59 185 3 207 36H400\"/></svg></div></body></html>",
  5: "<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1\"><style>\nhtml,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}*{box-sizing:border-box}\n.wrap{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden}\n.heart{position:relative;z-index:2;width:76%;height:76%;overflow:visible;filter:drop-shadow(0 0 2px #ff174f);transform-origin:50% 55%;animation:pulse 1.5s ease-in-out infinite}\n@keyframes pulse{0%,100%{transform:scale(1)}15%{transform:scale(1.12)}30%{transform:scale(1)}45%{transform:scale(1.07)}60%{transform:scale(1)}}\n.ecg{position:relative;z-index:2;width:100%;height:20%;overflow:visible;filter:drop-shadow(0 0 2px #ff174f)}\n.line{fill:none;stroke:#ff174f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:400;stroke-dashoffset:400;animation:trace 1.8s linear infinite}\n@keyframes trace{0%{stroke-dashoffset:400;opacity:.35}12%{opacity:1}82%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}\n.bubbles{position:absolute;inset:0;z-index:1;pointer-events:none}\n.bubble{position:absolute;bottom:-12%;left:var(--x);width:var(--s);height:var(--s);border:1px solid #ff9bb8aa;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff9 0 9%,#ff8eae88 28%,#ff174f22 72%,#ff174f08 100%);box-shadow:inset -2px -2px 4px #ff174f33,0 0 5px #ff477855;opacity:0;animation:rise var(--t) ease-in infinite;animation-delay:var(--d)}\n.bubble:after{content:\"\";position:absolute;left:25%;top:17%;width:23%;height:13%;border-radius:50%;background:#fff9;transform:rotate(-35deg)}\n@keyframes rise{0%{transform:translate3d(0,0,0) scale(.55);opacity:0}12%{opacity:.85}55%{transform:translate3d(var(--drift),-55%,0) scale(1);opacity:.75}88%{opacity:.55}100%{transform:translate3d(calc(var(--drift)*-.5),-125%,0) scale(.7);opacity:0}}\n\n.little-hearts{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}\n.little-heart{position:absolute;left:var(--x);bottom:-20px;font-size:var(--s);line-height:1;color:#ff6b98;text-shadow:0 0 4px #ffb2ca,0 0 9px #ff174f;opacity:0;animation:heartRise var(--t) ease-in-out infinite;animation-delay:var(--d)}\n@keyframes heartRise{0%{transform:translate(0,0) scale(.45) rotate(-15deg);opacity:0}15%{opacity:.75}50%{transform:translate(var(--drift),-125px) scale(1) rotate(12deg);opacity:.8}100%{transform:translate(calc(var(--drift)*-1),-285px) scale(.55) rotate(-15deg);opacity:0}}\n</style></head><body><div class=\"wrap\"><div class=\"bubbles\">\n<i class=\"bubble\" style=\"--x:8%;--s:5px;--t:3.8s;--d:-1.2s;--drift:7px\"></i><i class=\"bubble\" style=\"--x:22%;--s:4px;--t:4.4s;--d:-3s;--drift:-6px\"></i><i class=\"bubble\" style=\"--x:38%;--s:6px;--t:3.5s;--d:-.5s;--drift:5px\"></i><i class=\"bubble\" style=\"--x:59%;--s:4px;--t:4.1s;--d:-2.4s;--drift:-7px\"></i><i class=\"bubble\" style=\"--x:76%;--s:6px;--t:3.7s;--d:-1.8s;--drift:6px\"></i><i class=\"bubble\" style=\"--x:91%;--s:4px;--t:4.5s;--d:-3.5s;--drift:-5px\"></i>\n</div><div class=\"little-hearts\"><span class=\"little-heart\" style=\"--x:12%;--s:12px;--t:5s;--d:-1s;--drift:15px\">&#9829;</span><span class=\"little-heart\" style=\"--x:27%;--s:9px;--t:4.2s;--d:-2.5s;--drift:-12px\">&#9829;</span><span class=\"little-heart\" style=\"--x:43%;--s:11px;--t:5.5s;--d:-.5s;--drift:10px\">&#9829;</span><span class=\"little-heart\" style=\"--x:65%;--s:8px;--t:4.5s;--d:-3s;--drift:-14px\">&#9829;</span><span class=\"little-heart\" style=\"--x:82%;--s:13px;--t:5.2s;--d:-1.8s;--drift:12px\">&#9829;</span><span class=\"little-heart\" style=\"--x:94%;--s:9px;--t:4.8s;--d:-3.5s;--drift:-10px\">&#9829;</span></div><svg class=\"heart\" viewBox=\"0 0 200 190\"><defs><linearGradient id=\"g4\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffb3c8\"/><stop offset=\".32\" stop-color=\"#ff4778\"/><stop offset=\".68\" stop-color=\"#ed003f\"/><stop offset=\"1\" stop-color=\"#79001f\"/></linearGradient></defs><path d=\"M100 177C83 160 15 105 15 58 15 5 80-8 100 43 120-8 185 5 185 58c0 47-68 102-85 119Z\" fill=\"url(#g4)\" stroke=\"#ff9bb8\" stroke-width=\"3\"/><path d=\"M37 51C39 21 70 19 84 43\" fill=\"none\" stroke=\"#fff\" stroke-width=\"11\" opacity=\".7\" stroke-linecap=\"round\"/></svg><svg class=\"ecg\" viewBox=\"0 0 400 70\" preserveAspectRatio=\"none\"><path class=\"line\" d=\"M0 36H105L130 36 148 12 165 59 185 3 207 36H400\"/></svg></div></body></html>",
  6: "<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1\"><style>\nhtml,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}*{box-sizing:border-box}\n.wrap{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden}\n.heart{position:relative;z-index:2;width:76%;height:76%;overflow:visible;filter:drop-shadow(0 0 2px #ff174f);transform-origin:50% 55%;animation:pulse 1.5s ease-in-out infinite}\n@keyframes pulse{0%,100%{transform:scale(1)}15%{transform:scale(1.12)}30%{transform:scale(1)}45%{transform:scale(1.07)}60%{transform:scale(1)}}\n.ecg{position:relative;z-index:2;width:100%;height:20%;overflow:visible;filter:drop-shadow(0 0 2px #ff174f)}\n.line{fill:none;stroke:#ff174f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:400;stroke-dashoffset:400;animation:trace 1.8s linear infinite}\n@keyframes trace{0%{stroke-dashoffset:400;opacity:.35}12%{opacity:1}82%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}\n.bubbles{position:absolute;inset:0;z-index:1;pointer-events:none}\n.bubble{position:absolute;bottom:-12%;left:var(--x);width:var(--s);height:var(--s);border:1px solid #ff9bb8aa;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff9 0 9%,#ff8eae88 28%,#ff174f22 72%,#ff174f08 100%);box-shadow:inset -2px -2px 4px #ff174f33,0 0 5px #ff477855;opacity:0;animation:rise var(--t) ease-in infinite;animation-delay:var(--d)}\n.bubble:after{content:\"\";position:absolute;left:25%;top:17%;width:23%;height:13%;border-radius:50%;background:#fff9;transform:rotate(-35deg)}\n@keyframes rise{0%{transform:translate3d(0,0,0) scale(.55);opacity:0}12%{opacity:.85}55%{transform:translate3d(var(--drift),-55%,0) scale(1);opacity:.75}88%{opacity:.55}100%{transform:translate3d(calc(var(--drift)*-.5),-125%,0) scale(.7);opacity:0}}\n.little-hearts{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}\n.little-heart{position:absolute;left:var(--x);bottom:-20px;font-size:var(--s);line-height:1;color:#ff6b98;text-shadow:0 0 4px #ffb2ca,0 0 9px #ff174f;opacity:0;animation:heartRise var(--t) ease-in-out infinite;animation-delay:var(--d)}\n@keyframes heartRise{0%{transform:translate(0,0) scale(.45) rotate(-15deg);opacity:0}15%{opacity:.75}50%{transform:translate(var(--drift),-125px) scale(1) rotate(12deg);opacity:.8}100%{transform:translate(calc(var(--drift)*-1),-285px) scale(.55) rotate(-15deg);opacity:0}}\n.running-light{fill:none;stroke:#fff4fa;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:34 600;stroke-dashoffset:0;filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 7px #ff72a5) drop-shadow(0 0 12px #ff174f);animation:runningLight 2.2s linear infinite;pointer-events:none}\n@keyframes runningLight{to{stroke-dashoffset:-634}}\n</style></head><body><div class=\"wrap\">\n<div class=\"bubbles\">\n<i class=\"bubble\" style=\"--x:8%;--s:5px;--t:3.8s;--d:-1.2s;--drift:7px\"></i><i class=\"bubble\" style=\"--x:22%;--s:4px;--t:4.4s;--d:-3s;--drift:-6px\"></i><i class=\"bubble\" style=\"--x:38%;--s:6px;--t:3.5s;--d:-.5s;--drift:5px\"></i><i class=\"bubble\" style=\"--x:59%;--s:4px;--t:4.1s;--d:-2.4s;--drift:-7px\"></i><i class=\"bubble\" style=\"--x:76%;--s:6px;--t:3.7s;--d:-1.8s;--drift:6px\"></i><i class=\"bubble\" style=\"--x:91%;--s:4px;--t:4.5s;--d:-3.5s;--drift:-5px\"></i>\n</div>\n<div class=\"little-hearts\"><span class=\"little-heart\" style=\"--x:12%;--s:12px;--t:5s;--d:-1s;--drift:15px\">&#9829;</span><span class=\"little-heart\" style=\"--x:27%;--s:9px;--t:4.2s;--d:-2.5s;--drift:-12px\">&#9829;</span><span class=\"little-heart\" style=\"--x:43%;--s:11px;--t:5.5s;--d:-.5s;--drift:10px\">&#9829;</span><span class=\"little-heart\" style=\"--x:65%;--s:8px;--t:4.5s;--d:-3s;--drift:-14px\">&#9829;</span><span class=\"little-heart\" style=\"--x:82%;--s:13px;--t:5.2s;--d:-1.8s;--drift:12px\">&#9829;</span><span class=\"little-heart\" style=\"--x:94%;--s:9px;--t:4.8s;--d:-3.5s;--drift:-10px\">&#9829;</span></div>\n<svg class=\"heart\" viewBox=\"0 0 200 190\"><defs><linearGradient id=\"g6\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffb3c8\"/><stop offset=\".32\" stop-color=\"#ff4778\"/><stop offset=\".68\" stop-color=\"#ed003f\"/><stop offset=\"1\" stop-color=\"#79001f\"/></linearGradient></defs>\n<path d=\"M100 177C83 160 15 105 15 58 15 5 80-8 100 43 120-8 185 5 185 58c0 47-68 102-85 119Z\" fill=\"url(#g6)\" stroke=\"#ff9bb8\" stroke-width=\"3\"/>\n<path d=\"M37 51C39 21 70 19 84 43\" fill=\"none\" stroke=\"#fff\" stroke-width=\"11\" opacity=\".7\" stroke-linecap=\"round\"/>\n<path class=\"running-light\" d=\"M100 177C83 160 15 105 15 58 15 5 80-8 100 43 120-8 185 5 185 58c0 47-68 102-85 119Z\"/>\n</svg>\n<svg class=\"ecg\" viewBox=\"0 0 400 70\" preserveAspectRatio=\"none\"><path class=\"line\" d=\"M0 36H105L130 36 148 12 165 59 185 3 207 36H400\"/></svg>\n</div></body></html>"
};


function DynamicCpMicEffect({ level, effectSize }) {
  const asset = useDynamicAsset('cp.mic.level' + level);
  if (asset?.type === 'lottie' || asset?.type === 'json') {
    return <DynamicAssetLottie assetKey={'cp.mic.level' + level} style={{ width: effectSize, height: effectSize }} />;
  }
  if (asset?.url) {
    return <DynamicAssetImage assetKey={'cp.mic.level' + level} style={{ width: effectSize, height: effectSize }} resizeMode="contain" />;
  }
  return <WebView originWhitelist={['*']} source={{ html: CP_MIC_EFFECT_HTML[level] }} style={{ width: effectSize, height: effectSize, backgroundColor: 'transparent' }} containerStyle={{ backgroundColor: 'transparent' }} javaScriptEnabled scrollEnabled={false} bounces={false} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} overScrollMode="never" pointerEvents="none" />;
}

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
const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'https://talkzy-api.talkzy.workers.dev'
).replace(/\/+$/, '');

const BUCKET = 'talkzy-profiles'; // Legacy media bucket name; storage migration is pending.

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


// Legacy data operations are intentionally disconnected pending API recoding.


const SECURITY_DEVICE_STORAGE_KEY = 'talkzy-security-device-id-v1';

// This random install-scoped ID is only a correlation signal, never proof of identity.
// Server-side authorization must use the verified Appwrite identity.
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




class TalkzyDataQuery {
  constructor(client, table) {
    this.client = client; this.spec = { table, action: 'select', projection: '*', filters: [], orders: [], limit: null, offset: null };
  }
  select(columns = '*', options = {}) { this.spec.projection = columns || '*'; this.spec.selectOptions = options; return this; }
  insert(values) { this.spec.action = 'insert'; this.spec.values = values; return this; }
  upsert(values, options = {}) { this.spec.action = 'upsert'; this.spec.values = values; this.spec.upsertOptions = options; return this; }
  update(values) { this.spec.action = 'update'; this.spec.values = values; return this; }
  delete() { this.spec.action = 'delete'; return this; }
  _filter(operator, column, value) { this.spec.filters.push({ column, operator, value }); return this; }
  eq(c,v) { return this._filter('=',c,v); } neq(c,v) { return this._filter('<>',c,v); }
  gt(c,v) { return this._filter('>',c,v); } gte(c,v) { return this._filter('>=',c,v); }
  lt(c,v) { return this._filter('<',c,v); } lte(c,v) { return this._filter('<=',c,v); }
  is(c,v) { return this._filter('IS',c,v); } in(c,v) { return this._filter('IN',c,v); } ilike(c,v) { return this._filter('ILIKE',c,v); }
  not(c,o,v) { return this._filter('NOT '+o,c,v); } filter(c,o,v) { return this._filter(o,c,v); }
  match(values) { Object.entries(values || {}).forEach(([k,v]) => this.eq(k,v)); return this; }
  or(raw) { this.spec.filters.push({ raw: String(raw) }); return this; }
  order(column, options = {}) { this.spec.orders.push({ column, ascending: options.ascending !== false, nullsFirst: options.nullsFirst }); return this; }
  limit(value) { this.spec.limit = Number(value); return this; }
  range(from,to) { this.spec.offset = Number(from); this.spec.limit = Number(to)-Number(from)+1; return this; }
  single() { this.spec.singleMode = 'single'; return this; }
  maybeSingle() { this.spec.singleMode = 'maybe'; return this; }
  async run() {
    try { return await this.client('/api/data/query', { method: 'POST', body: JSON.stringify(this.spec) }); }
    catch (error) { return { data: null, error: { message: error.message || 'TALKZY data request failed.' }, count: null }; }
  }
  then(resolve,reject) { return this.run().then(resolve,reject); }
  catch(reject) { return this.run().catch(reject); }
  finally(fn) { return this.run().finally(fn); }
}

function createTalkzyDataClient(apiRequest) {
  const channels = new Set();
  return {
    from: table => new TalkzyDataQuery(apiRequest, table),
    rpc: async (name, args = {}) => {
      try {
        if (name === 'talkzy_lucky_bag_claim') {
          const result = await apiRequest('/api/rpc/talkzy_lucky_bag_claim', { method: 'POST', body: JSON.stringify(args) });
          return { data: result, error: null };
        }
        if (name === 'talkzy_moment_send_gift') {
          const result = await apiRequest('/api/rpc/talkzy_moment_send_gift', { method: 'POST', body: JSON.stringify(args) });
          return { data: result, error: null };
        }
        return { data: null, error: { message: 'This TALKZY action is not available yet.' } };
      } catch (error) { return { data: null, error: { message: error.message } }; }
    },
    channel: name => {
      const handlers = []; let timer = null; let active = false; let lastRows = new Map(); let snapshotInitialized = false; const broadcastCursors = new Map();
      const channel = {
        name,
        on(type, config, callback) { handlers.push({ type, config: config || {}, callback }); return channel; },
        subscribe(statusCallback) {
          if (active) return channel;
          active = true; channels.add(channel);
          const poll = async () => {
            if (!active) return;
            for (const handler of handlers) {
              try {
                if (handler.type === 'postgres_changes') {
                  const cfg = handler.config;
                  const parsed = /^([A-Za-z_][A-Za-z0-9_]*)=eq\.(.+)$/.exec(String(cfg.filter || ''));
                  const filters = parsed ? [{ column: parsed[1], operator: '=', value: parsed[2] }] : [];
                  const result = await apiRequest('/api/data/query', { method: 'POST', body: JSON.stringify({ table: cfg.table, action: 'select', projection: '*', filters, limit: 250 }) });
                  const rows = Array.isArray(result.data) ? result.data : result.data ? [result.data] : [];
                  const next = new Map(rows.map(row => [String(row.id || row.launch_id || row.lobby_id || JSON.stringify(row)), row]));
                  if (snapshotInitialized) {
                    for (const [id,row] of next) {
                      const old = lastRows.get(id);
                      if (!old) { if (cfg.event === '*' || cfg.event === 'INSERT') handler.callback?.({ eventType: 'INSERT', new: row, old: {} }); }
                      else if (JSON.stringify(old) !== JSON.stringify(row) && (cfg.event === '*' || cfg.event === 'UPDATE')) handler.callback?.({ eventType: 'UPDATE', new: row, old }); 
                    }
                    for (const [id,row] of lastRows) if (!next.has(id) && (cfg.event === '*' || cfg.event === 'DELETE')) handler.callback?.({ eventType: 'DELETE', new: {}, old: row });
                  }
                  lastRows = next;
                  snapshotInitialized = true;
                } else if (handler.type === 'broadcast') {
                  const cursor = broadcastCursors.has(handler) ? broadcastCursors.get(handler) : null;
                  const response = await apiRequest('/api/realtime/broadcast?channel=' + encodeURIComponent(name) + '&after=' + (cursor === null ? 'latest' : cursor));
                  broadcastCursors.set(handler, Number(response.cursor || cursor || 0));
                  for (const item of response.events || []) if (item.event === handler.config.event) handler.callback?.({ payload: item.payload });
                }
              } catch (error) { console.warn('TALKZY live update poll failed:', error.message); }
            }
          };
          timer = setInterval(poll, 3000);
          poll().then(() => statusCallback?.('SUBSCRIBED'));
          return channel;
        },
        async send(message) {
          try { return await apiRequest('/api/realtime/broadcast', { method: 'POST', body: JSON.stringify({ channel: name, event: message?.event, payload: message?.payload }) }); }
          catch (error) { console.warn('TALKZY broadcast failed:', error.message); return { error }; }
        },
        unsubscribe() { active = false; if (timer) clearInterval(timer); timer = null; channels.delete(channel); return Promise.resolve('ok'); }
      };
      return channel;
    },
    removeChannel: channel => channel?.unsubscribe?.() || Promise.resolve('ok')
  };
}

const talkzyData = createTalkzyDataClient(api);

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
            <DynamicAssetImage assetKey={"room.rocket.banner.level" + level} fallback={ROCKET_RUNNING_BANNER_IMAGES[level]} resizeMode="contain" style={{ width: 76, height: 46 }} />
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
  const [brandConfig, setBrandConfig] = useState(null);
  useEffect(() => {
    let active = true;
    api('/api/config').then(config => { if (active) setBrandConfig(config || {}); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const logoSource = brandConfig?.logoUrl
    ? { uri: brandConfig.logoUrl }
    : require('./assets/talkzy-icon.png');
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
        <DynamicAssetImage assetKey="app.logo" fallback={logoSource} style={{ width: size, height: size, resizeMode: 'contain' }} />
        <View style={{ position: 'absolute', right: 12, top: 23, width: 10,
          height: 10, borderRadius: 5, backgroundColor: C.teal }} />
        <View style={{ position: 'absolute', left: 13, bottom: 25, width: 7,
          height: 7, borderRadius: 4, backgroundColor: C.pink }} />
      </View>}
      {small && <DynamicAssetImage assetKey="app.logo" fallback={logoSource} style={{ width: size, height: size, resizeMode: 'contain' }} />}
      <Text style={{ color: C.text, fontSize: small ? 21 : 32,
        fontWeight: '900', letterSpacing: small ? 3 : 5, marginTop: small ? 5 : 0 }}>
        {brandConfig?.appName || 'TALKZY'}
      </Text>
      {!small && <>
        <Text style={{ color: C.teal, marginTop: 8, fontSize: 10,
          fontWeight: '900', letterSpacing: 2.4 }}>{brandConfig?.tagline || 'YOUR VOICE. YOUR PEOPLE.'}</Text>
        <Text style={{ color: C.muted, marginTop: 7, fontSize: 13 }}>
          {brandConfig?.bannerText || 'Talk. Connect. Belong.'}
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
    <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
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
  const { runtime: serverRuntime } = useServerRuntimeConfig();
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
   const [isCoinSeller, setIsCoinSeller] = useState(false);
   const isFounderAccount = String(profile?.talkzy_id || '') === '1357935';
   useEffect(() => {
     let active = true;
     if (!session?.user?.id) { setIsCoinSeller(false); return () => { active = false; }; }
     api('/api/coin-seller/status').then(result => { if (active) setIsCoinSeller(!!result?.is_coin_seller); })
       .catch(() => { if (active) setIsCoinSeller(false); });
     return () => { active = false; };
   }, [session?.user?.id]);
  const [levelTab, setLevelTab] = useState('Wealth');
  const [publicProfileUser, setPublicProfileUser] = useState(null);
  const [publicProfileMoments, setPublicProfileMoments] = useState([]);
  const [publicProfileMomentsLoading, setPublicProfileMomentsLoading] = useState(false);
  const [publicCpSpaceVisible, setPublicCpSpaceVisible] = useState(false);
  const [cpCertificateVisible, setCpCertificateVisible] = useState(false);
  const [publicCpRelationship, setPublicCpRelationship] = useState(null);
  const [publicCpProfileRelationship, setPublicCpProfileRelationship] = useState(null);
  const [publicCpLoading, setPublicCpLoading] = useState(false);
  const [publicProfileTab, setPublicProfileTab] = useState('Profile');

  useEffect(() => {
    const signedInUserId = session?.user?.id;
    const viewedUserId = publicProfileUser?.id || profile?.id || signedInUserId;
    const isOwnProfile = !!signedInUserId && String(viewedUserId) === String(signedInUserId);
    let active = true;
    setPublicCpProfileRelationship(null);
    if (!viewedUserId) return () => { active = false; };
    // The authenticated relationship endpoint is authoritative for the owner's
    // own profile. The public endpoint is reserved for other users' profiles.
    const request = isOwnProfile
      ? api('/api/cp/relationship')
      : api('/api/cp/public/' + encodeURIComponent(String(viewedUserId)));
    request
      .then(result => {
        const relationship = result?.relationship || null;
        if (active) setPublicCpProfileRelationship(relationship?.partner ? relationship : null);
      })
      .catch(() => {
        if (active) setPublicCpProfileRelationship(null);
      });
    return () => { active = false; };
  }, [publicProfileUser?.id, profile?.id, session?.user?.id, api]);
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
    const channel = talkzyData.channel('room-level-header-' + selectedRoom.id)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'talkzy_rooms', filter: 'id=eq.' + selectedRoom.id }, payload => {
        if (active && payload.new) setSelectedRoom(previous => previous?.id === payload.new.id ? { ...previous, ...payload.new } : previous);
      }).subscribe();
    return () => { active = false; talkzyData.removeChannel(channel); };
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
    const channel = talkzyData.channel('room-trophy-header-' + roomId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'talkzy_room_gift_transactions', filter: 'room_id=eq.' + roomId }, refreshRoomTrophy)
      .subscribe();
    return () => {
      active = false;
      clearInterval(refreshTimer);
      talkzyData.removeChannel(channel);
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
const [cpMicPairEffects, setCpMicPairEffects] = useState([]);
const [micRowWidths, setMicRowWidths] = useState({});
const [micControls, setMicControls] = useState([]);
const [showMicControlPopup, setShowMicControlPopup] = useState(false);
const [micControlSeat, setMicControlSeat] = useState(null);
const [roomPresence, setRoomPresence] = useState([]);
const [roomPresenceLoading, setRoomPresenceLoading] = useState(false);
const [showRoomUsers, setShowRoomUsers] = useState(false);

useEffect(() => {
  let cancelled = false;
  const occupied = [...micSeats].sort((a, b) => Number(a.seat_number) - Number(b.seat_number));
  const adjacentPairs = [];
  for (let i = 0; i < occupied.length - 1; i++) {
    if (Number(occupied[i + 1].seat_number) === Number(occupied[i].seat_number) + 1) adjacentPairs.push([occupied[i], occupied[i + 1]]);
  }
  if (!selectedRoom?.id || !adjacentPairs.length) {
    setCpMicPairEffects([]);
    return () => { cancelled = true; };
  }
  Promise.all(adjacentPairs.map(async ([left, right]) => {
    try {
      const result = await api(`/api/cp/public/${left.user_id}`);
      const relationship = result?.relationship;
      if (relationship?.partner?.user_id === right.user_id && Number(relationship.level) >= 3) {
        return { leftSeat: Number(left.seat_number), rightSeat: Number(right.seat_number), level: Math.min(6, Number(relationship.level)) };
      }
    } catch (e) {}
    return null;
  })).then(results => {
    if (!cancelled) setCpMicPairEffects(results.filter(Boolean));
  });
  return () => { cancelled = true; };
}, [micSeats, selectedRoom?.id]);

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
  const channel = talkzyData.channel('talkzy-world-lucky-bag-notifications')
    .on('broadcast', { event: 'world_lucky_bag' }, ({ payload }) => {
      const bagId = String(payload?.id || '');
      if (!bagId || worldLuckyBagSeenRef.current.has(bagId)) return;
      worldLuckyBagSeenRef.current.add(bagId);
      (async () => {
        try {
          const { data: bag, error } = await talkzyData.from('talkzy_lucky_bags')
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
          const { data: sender } = await talkzyData.from('talkzy_profiles')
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
  return () => { talkzyData.removeChannel(channel); };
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
  const channel = talkzyData.channel('talkzy-world-rocket-launches')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'talkzy_world_rocket_launches' }, payload => enqueueLaunch(payload?.new))
    .subscribe();
  talkzyData.from('talkzy_world_rocket_launches')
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
    talkzyData.removeChannel(channel);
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
  const channel = talkzyData.channel('talkzy-global-greedy-big-wins')
    .on('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'talkzy_greedy_win_announcements'
    }, payload => enqueueWin(payload?.new))
    .subscribe();
  talkzyData.from('talkzy_greedy_win_announcements')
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
    talkzyData.removeChannel(channel);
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
    if (screen === 'main' && activeTab === 'Me' && publicCpSpaceVisible) {
      setPublicCpSpaceVisible(false);
      return true;
    }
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
  selectedRoom?.id, screen, eventFrontReturnScreen, roomSettingsReturnScreen, activeTab, greedyWalletReturnGame, walletReturnScreen, publicCpSpaceVisible,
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

  const channel = talkzyData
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
    talkzyData.removeChannel(channel);
  };
}, [selectedRoom?.id]);

// REALTIME ROOM APPROVAL SETTING SYNC
useEffect(() => {
  if (!selectedRoom?.id) return;
  const roomId = selectedRoom.id;
  let active = true;
  const loadApproval = async () => {
    const { data, error } = await talkzyData.from('talkzy_room_settings')
      .select('tourists_on_mic, tourists_send_text, tourists_send_pic')
      .eq('room_id', roomId).maybeSingle();
    if (!active || error || !data) return;
    setTouristsOnMic(data.tourists_on_mic);
    setTouristsSendText(data.tourists_send_text);
    setTouristsSendPic(data.tourists_send_pic);
  };
  loadApproval();
  const channel = talkzyData.channel(`room-approval-sync-${roomId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_room_settings', filter: `room_id=eq.${roomId}` }, loadApproval)
    .subscribe();
  return () => { active = false; talkzyData.removeChannel(channel); };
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
  const channel = talkzyData.channel(`room-mic-reactions-${selectedRoom.id}`);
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
    talkzyData.removeChannel(channel);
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
  const channel = talkzyData.channel(`room-chat-sync-${roomId}`)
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
  return () => { talkzyData.removeChannel(channel); };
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
  talkzyData.from('talkzy_user_effect_preferences')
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
  const { error } = await talkzyData.from('talkzy_user_effect_preferences').upsert({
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
    const [ledgerResult,{data:sent,error:sentError},{data:claims,error:claimsError}] = await Promise.all([
      api('/api/wallet/history?type=coins&limit=100', { method: 'GET' }),
      talkzyData.from('talkzy_lucky_bags').select('id,sender_id,room_id,scope,total_coins,remaining_coins,remaining_bags,status,created_at,expires_at').eq('sender_id',uid).order('created_at',{ascending:false}).limit(50),
      talkzyData.from('talkzy_lucky_bag_claims').select('id,bag_id,claimer_id,reward_coins,claimed_at').eq('claimer_id',uid).order('claimed_at',{ascending:false}).limit(50)
    ]);
    const ledger = Array.isArray(ledgerResult.records) ? ledgerResult.records : [];
    if(sentError) throw sentError;
    if(claimsError) throw claimsError;
    if (!isCurrentUserRequest()) return;
    const sentBagIds=(sent||[]).map(x=>x.id);
    let sentClaims=[];
    if(sentBagIds.length) {
      const {data,error}=await talkzyData.from('talkzy_lucky_bag_claims').select('bag_id,claimer_id,reward_coins,claimed_at').in('bag_id',sentBagIds).order('claimed_at',{ascending:false});
      if(error) throw error;
      sentClaims=data||[];
      if (!isCurrentUserRequest()) return;
    }
    const bagIds=[...new Set([...(sent||[]).map(x=>x.id),...(claims||[]).map(x=>x.bag_id)])];
    let bagDetails=[];
    if(bagIds.length) {
      const {data,error}=await talkzyData.from('talkzy_lucky_bags').select('id,sender_id,room_id,scope,total_coins,status,created_at').in('id',bagIds);
      if(error) throw error;
      bagDetails=data||[];
      if (!isCurrentUserRequest()) return;
    }
    const profileIds=[...new Set([...bagDetails.map(x=>x.sender_id),...sentClaims.map(x=>x.claimer_id)])];
    let names={};
    if(profileIds.length) {
      const {data,error}=await talkzyData.from('talkzy_profiles').select('id,display_name').in('id',profileIds);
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
    const { data: bags, error } = await talkzyData.from('talkzy_lucky_bags')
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
      talkzyData.from('talkzy_profiles').select('id,display_name').in('id',senderIds),
      talkzyData.from('talkzy_lucky_bag_claims').select('bag_id').eq('claimer_id',userId).in('bag_id',bagIds)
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
    const {data,error}=await talkzyData.rpc('talkzy_lucky_bag_claim',{p_bag_id:bag.id});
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
  const channel = talkzyData.channel(`room-gift-feed-${roomId}`)
    .on('broadcast', { event: 'room_gift' }, ({ payload }) => {
      if (!active || !payload || payload.room_id !== roomId || !payload.id) return;
      setRoomGiftActivities(items => items.some(item => item.id === payload.id)
        ? items : [...items, payload].slice(-8));
    })
    .subscribe();
  roomGiftChannelRef.current = channel;
  return () => { active = false; if (roomGiftChannelRef.current === channel) roomGiftChannelRef.current = null; talkzyData.removeChannel(channel); };
}, [screen, selectedRoom?.id]);

useEffect(() => {
  const bannerUserId = session?.user?.id;
  if (!bannerUserId) { setGiftBannerCurrent(null); setGiftBannerQueue([]); return undefined; }
  const channel = talkzyData.channel('talkzy-gift-banner-feed-' + bannerUserId)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'talkzy_gift_banner_events' }, payload => {
      const event = payload?.new;
      if (!event?.id) return;
      setGiftBannerQueue(previous => previous.some(item => item.id === event.id) ? previous : [...previous, event]);
    }).subscribe();
  return () => { talkzyData.removeChannel(channel); };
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
  setDiamondBalance(0);
  if (!walletUserId || typeof walletUserId !== 'string' || walletUserId === 'undefined') {
    return () => { active = false; };
  }
  async function refreshWalletBalances() {
    if (!active || activeAuthUserIdRef.current !== walletUserId) return;
    try {
      const balances = await api('/api/wallet/balances', { method: 'GET' });
      if (!active || activeAuthUserIdRef.current !== walletUserId) return;
      setWalletBalance(Number(balances.coin_balance || 0));
      setDiamondBalance(Number(balances.diamond_balance || 0));
    } catch (error) {
      if (active) console.log('Wallet balance refresh:', error.message);
    }
  }
  refreshWalletBalances();
  const interval = setInterval(refreshWalletBalances, 15000);
  return () => { active = false; clearInterval(interval); };
}, [session?.user?.id]);

useEffect(() => {
  if (screen !== 'roomInterior' || !selectedRoom?.id || !session?.user?.id) { setActiveLuckyBags([]); return; }
  refreshActiveLuckyBags();
  const channel=talkzyData.channel('lucky-bag-room-feed-' + selectedRoom.id)
    .on('postgres_changes',{event:'*',schema:'public',table:'talkzy_lucky_bags'},refreshActiveLuckyBags)
    .subscribe();
  const interval=setInterval(refreshActiveLuckyBags,5000);
  return () => { clearInterval(interval); talkzyData.removeChannel(channel); };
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
    const { data: createdBag, error: createdBagError } = await talkzyData.from('talkzy_lucky_bags').select('id,sender_id,room_id,scope,total_coins,remaining_coins,remaining_bags,expires_at,created_at').eq('id',data?.bag_id).maybeSingle();
    if (createdBagError) throw createdBagError;
    if (createdBag) { setSelectedLuckyBag({...createdBag,senderName:profile?.display_name || 'TALKZY User',alreadyClaimed:false}); setShowLuckyBagOpenPopup(true); }
    await refreshActiveLuckyBags();
    if (requestScope === 'world') {
      const tickerChannel = talkzyData.channel('talkzy-world-lucky-bag-notifications');
      tickerChannel.subscribe(status => {
        if (status === 'SUBSCRIBED') {
          tickerChannel.send({ type: 'broadcast', event: 'world_lucky_bag', payload: {
            id: data?.bag_id,
            senderName: profile?.display_name || 'TALKZY User',
            coinAmount: total,
            roomNumber: requestRoom.room_talkzy_id || requestRoom.room_name || 'Room',
            roomId: requestRoom.id,
            room: requestRoom
          }}).finally(() => talkzyData.removeChannel(tickerChannel));
        }
      });
    }
    Alert.alert('Lucky Bag sent! 🎉', total.toLocaleString() + ' coins deducted. Unclaimed coins will be refunded after 3 minutes.');
  } catch (error) {
    if (isCurrentUserRequest()) {
      Alert.alert('Could not send Lucky Bag', error?.message || 'Please try again.');
      const balances = await api('/api/wallet/balances', { method: 'GET' });
      if (isCurrentUserRequest()) {
        setWalletBalance(Number(balances.coin_balance || 0));
        setDiamondBalance(Number(balances.diamond_balance || 0));
      }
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
  const channel = talkzyData.channel('room-treasure-' + roomId)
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
  return () => { active = false; clearTimeout(resetTimer); talkzyData.removeChannel(channel); };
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
  const [momentHasMore, setMomentHasMore] = useState(false);
  const [momentFeedOffset, setMomentFeedOffset] = useState(0);
  const [momentPageLoading, setMomentPageLoading] = useState(false);
  const [momentFeedError, setMomentFeedError] = useState('');
  const [momentGiftCatalog, setMomentGiftCatalog] = useState([]);
  const [momentEditingPost, setMomentEditingPost] = useState(null);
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
        safeRows('system notifications', talkzyData.from('talkzy_user_notifications').select('id,title,body,created_at,is_read').eq('user_id', userId).order('created_at', { ascending: false }).limit(50)),
        safeRows('official announcements', talkzyData.from('talkzy_official_announcements').select('id,title,body,published_at,created_at').eq('published', true).order('published_at', { ascending: false }).limit(50)),
        safeRows('moment notifications', talkzyData.from('talkzy_moment_notifications').select('id,recipient_id,actor_id,moment_id,event_type,body,created_at').eq('recipient_id', userId).order('created_at', { ascending: false }).limit(50)),
        safeRows('friend requests', talkzyData.from('talkzy_friend_requests').select('id,sender_id,recipient_id,status,created_at').or('sender_id.eq.' + userId + ',recipient_id.eq.' + userId).order('created_at', { ascending: false }).limit(100)),
        safeRows('friendships', talkzyData.from('talkzy_friendships').select('id,user_low,user_high,created_at').or('user_low.eq.' + userId + ',user_high.eq.' + userId).order('created_at', { ascending: false }).limit(500)),
        safeRows('direct messages', talkzyData.from('talkzy_direct_messages').select('id,sender_id,recipient_id,body,created_at,read_at').or('sender_id.eq.' + userId + ',recipient_id.eq.' + userId).order('created_at', { ascending: false }).limit(100))
      ]);
      const profileIds = [...new Set([
        ...momentRows.map(row => row.actor_id),
        ...requestRows.flatMap(row => [row.sender_id, row.recipient_id]),
        ...friendshipRows.map(row => row.user_low === userId ? row.user_high : row.user_low),
        ...messageRows.flatMap(row => [row.sender_id, row.recipient_id])
      ].filter(Boolean).filter(id => id !== userId))];
      let profileMap = {};
      if (profileIds.length) {
        const { data: profiles, error } = await talkzyData.from('talkzy_profiles')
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
    const channel = talkzyData.channel('talkzy-shared-message-center-' + userId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_user_notifications', filter: 'user_id=eq.' + userId }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_official_announcements' }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_moment_notifications', filter: 'recipient_id=eq.' + userId }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_friend_requests' }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_friendships' }, loadMessageCenter)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_direct_messages' }, loadMessageCenter)
      .subscribe();
    return () => {
      active = false;
      talkzyData.removeChannel(channel);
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
  // RESTORE APPWRITE SESSION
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
        // Do not let a stalled Appwrite/network request trap the app on
        // the launch spinner. Fall back to the login screen after 15 seconds.
        const currentSession = await Promise.race([
          appwriteGetCurrentSession(),
          new Promise(resolve => setTimeout(() => resolve(null), 15000))
        ]);
        if (!mounted || authStateVersionRef.current !== requestAuthVersion) return;

        activeAuthUserIdRef.current = currentSession?.user?.id || null;
        setSession(currentSession);
        if (currentSession) {
          // Bound profile restoration too; the app must remain reachable
          // even if the API is temporarily unavailable.
          await Promise.race([
            loadUserProfile(currentSession),
            new Promise(resolve => setTimeout(resolve, 20000))
          ]);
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
        !profileData.language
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
    return await appwriteUploadMedia(activityPoster, 'community-activity-' + Date.now() + '.jpg', 'image/jpeg', 10 * 1024 * 1024);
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
    // Appwrite Storage SDK has no createFolder API. Store the file directly
    // in the configured bucket; folderId is not a createFile parameter.
    await appwriteStorage.createFile({
      bucketId: APPWRITE_PROFILE_BUCKET_ID,
      fileId,
      file,
      permissions: appwriteProfileFilePermissions(appwriteUser.$id),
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
    
if (!gender || !country.trim() || !language.trim()) {
  Alert.alert(
    'Incomplete profile',
    'Please complete your gender, country and language.'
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
      const { data, error } = await talkzyData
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
      const { data, error } = await talkzyData.from('talkzy_profiles')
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
        const { data, error } = await talkzyData.from('talkzy_profiles')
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
      else if (['wallet','walletGold','walletDiamond','walletHistory','walletRecharge'].includes(screen)) {
        const balances = await api('/api/wallet/balances', { method: 'GET' });
        setWalletBalance(Number(balances.coin_balance || 0));
        setDiamondBalance(Number(balances.diamond_balance || 0));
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
      const balances = await api('/api/wallet/balances', { method: 'GET' });
      setWalletBalance(Number(balances.coin_balance || 0));
      setDiamondBalance(Number(balances.diamond_balance || 0));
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
      const { data: bag, error } = await talkzyData.from('talkzy_lucky_bags')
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
      uploadedPath = await appwriteUploadMedia(asset.uri, `room-${roomId}-chat-${Date.now()}.${extension}`, mimeType, 10 * 1024 * 1024);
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
        try { await appwriteDeleteMedia(uploadedPath); } catch {}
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

      roomDpUrl = await appwriteUploadMedia(roomDpUri, `room-create-${Date.now()}.jpg`, 'image/jpeg', 10 * 1024 * 1024);
      if (!isCurrentUserRequest()) return;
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
      <RoomLevelPanel key={selectedRoom?.id || selectedRoom?.room_talkzy_id || 'active-room'} visible={showRoomLevel} room={selectedRoom} client={talkzyData} api={api} onRoomUpdated={levelState => setSelectedRoom(previous => previous?.id === selectedRoom?.id ? { ...previous, ...levelState } : previous)} onClose={() => setShowRoomLevel(false)} />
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
    <View key={rowIndex} onLayout={event => { const width = event.nativeEvent.layout.width; setMicRowWidths(current => current[rowIndex] === width ? current : { ...current, [rowIndex]: width }); }} style={{ width: isTopCoupleRow ? couplePairWidth : '100%', flexShrink: 0, alignSelf: 'center', flexDirection: 'row', justifyContent: 'center', alignItems: 'stretch', position: 'relative', backgroundColor: isTopCoupleRow ? 'transparent' : youtubeScreenVisible ? '#360D14' : 'transparent', borderWidth: isTopCoupleRow ? 0 : youtubeScreenVisible ? 1.5 : 0, borderColor: '#B88743', borderRadius: youtubeScreenVisible ? 10 : 0, paddingHorizontal: youtubeScreenVisible && !isTopCoupleRow ? 2 : 0, paddingTop: youtubeScreenVisible && !isTopCoupleRow ? 2 : 0, paddingBottom: youtubeScreenVisible && !isTopCoupleRow ? 2 : 0, marginBottom: micSeatRowGap, shadowColor: youtubeScreenVisible && !isTopCoupleRow ? '#D5A64E' : 'transparent', shadowOpacity: youtubeScreenVisible && !isTopCoupleRow ? 0.22 : 0, shadowRadius: youtubeScreenVisible && !isTopCoupleRow ? 7 : 0, elevation: youtubeScreenVisible && !isTopCoupleRow ? 4 : 0 }}>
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
      {cpMicPairEffects.filter(pair => {
        const leftIndex = rowSeats.indexOf(pair.leftSeat);
        return leftIndex >= 0 && rowSeats.indexOf(pair.rightSeat) === leftIndex + 1;
      }).map(pair => {
        const leftIndex = rowSeats.indexOf(pair.leftSeat);
        const cellWidth = (micRowWidths[rowIndex] || 0) / Math.max(1, rowSeats.length);
        const avatarSize = youtubeScreenVisible ? 22 : (micCount >= 17 ? 52 : micCount >= 14 ? 56 : 58);
        // Scale the animation to the actual free gap between the two avatar circles.
        const effectSize = Math.max(1, Math.min(29, cellWidth - avatarSize - 4));
        return (
          <View key={`cp-mic-${pair.leftSeat}-${pair.rightSeat}`} pointerEvents="none" style={{
            position: 'absolute',
            left: `${((leftIndex + 1) / rowSeats.length) * 100}%`,
            top: youtubeScreenVisible ? 0 : 13,
            width: effectSize,
            height: effectSize,
            marginLeft: -effectSize / 2,
            zIndex: 60,
            elevation: 20,
            backgroundColor: 'transparent'
          }}>
            <DynamicCpMicEffect level={pair.level} effectSize={effectSize} />
          </View>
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
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#1A4051', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><HtmlCssIcon name="mic" size={22} color="#F7D98B" /><View style={{ position: 'absolute', width: 28, height: 2, backgroundColor: '#FF6685', transform: [{ rotate: '45deg' }] }} /></View>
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
                      setShowRoomTools(false);
                      if (tool.title === 'My Props') {
                        setMePage('propStore');
                        setActiveTab('Me');
                        setScreen('main');
                      } else if (tool.title === 'Clear Chat') {
                        const clearRoomId = selectedRoom?.id;
                        if (!clearRoomId) return;
                        Alert.alert('Clear Room Chat', 'Are you sure you want to clear all chat messages?', [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Clear', style: 'destructive', onPress: async () => {
                            // Invalidate every in-flight history request before the
                            // server deletes messages; an older response must never
                            // repopulate the cleared chat.
                            const previousCutoff = roomChatLocalCutoffRef.current[clearRoomId] || 0;
                            const clearStartedAt = Date.now();
                            if (roomChatActiveRoomIdRef.current === clearRoomId) {
                              // Apply the cutoff before the server request so a history
                              // fetch already in flight cannot put pre-clear messages back.
                              roomChatLocalCutoffRef.current[clearRoomId] = clearStartedAt;
                              ++roomChatLoadVersionRef.current;
                              setRoomChatMessages([]);
                              try {
                                await AsyncStorage.setItem(
                                  `talkzy-room-chat-cutoff:${session?.user?.id || 'unknown'}:${clearRoomId}`,
                                  String(clearStartedAt)
                                );
                              } catch {}
                            }
                            try {
                              await api(`/api/rooms/${clearRoomId}/messages`, { method: 'DELETE' });
                              if (roomChatActiveRoomIdRef.current === clearRoomId) {
                                ++roomChatLoadVersionRef.current;
                                setRoomChatMessages([]);
                                await loadRoomMessages(clearRoomId);
                              }
                            } catch (error) {
                              if (roomChatActiveRoomIdRef.current === clearRoomId) {
                                // Roll back the local cutoff only when the server clear
                                // failed, then restore the still-existing chat history.
                                roomChatLocalCutoffRef.current[clearRoomId] = previousCutoff;
                                try {
                                  const cutoffKey = `talkzy-room-chat-cutoff:${session?.user?.id || 'unknown'}:${clearRoomId}`;
                                  if (previousCutoff) await AsyncStorage.setItem(cutoffKey, String(previousCutoff));
                                  else await AsyncStorage.removeItem(cutoffKey);
                                } catch {}
                                ++roomChatLoadVersionRef.current;
                                await loadRoomMessages(clearRoomId);
                                Alert.alert('Clear Chat', error.message || 'Could not clear room chat.');
                              }
                            }
                          } }
                        ]);
                      } else if (tool.title === 'Activity') {
                        // Same Activity hub opened from Discover > My Subscription.
                        openActivityHub();
                      } else if (tool.title === 'YouTube') {
                        const canBrowseYoutube = selectedRoom?.owner_id === session?.user?.id || roomPresence.some(person => person.user_id === session?.user?.id && person.presence_role === 'admin');
                        youtubePanelDismissedRef.current = false;
                        setShowYoutubePanel(canBrowseYoutube || Boolean(youtubeState.video_id));
                        if (canBrowseYoutube) {
                          setYoutubeBrowseTab('Music');
                          setYoutubeBrowseUrl('https://www.youtube.com/results?search_query=music');
                          setYoutubePickedItem(null);
                          setShowYoutubePicker(true);
                        }
                        loadYoutubeState(true);
                      } else if (tool.title === 'Music') {
                        setShowMusicPanel(true);
                      } else if (tool.title === 'Theme') {
                        setRoomThemePage('catalog');
                        setShowRoomThemeMenu(true);
                      } else if (tool.title === 'Lucky Number' || tool.title === 'Dice') {
                        if (!isOnMic || myMicSeat == null) {
                          Alert.alert('Sit on a mic first!', 'Please sit on a microphone before playing.');
                        } else if (isRoomTourist && !touristsSendText) {
                          Alert.alert('Game unavailable', 'The room owner does not allow tourists to send text messages.');
                        } else {
                          setMicGame({
                            roomId: selectedRoom.id,
                            seat: myMicSeat,
                            kind: tool.title,
                            phase: 'spinning',
                            value: tool.title === 'Lucky Number' ? '000' : '1'
                          });
                        }
                      } else if (tool.title === 'Lucky Bag') {
                        setLuckyBagTab('Room');
                        setLuckyBagCoins(20000);
                        setLuckyBagQuantity(3);
                        setLuckyBagHistoryView(false);
                        setShowLuckyBagPopup(true);
                      } else if (tool.title === 'Effect') {
                        setShowSpecialEffectSettings(true);
                      } else {
                        Alert.alert(tool.title, `${tool.title} will be available here soon.`);
                      }
                    }}
                    style={{ width: '33.333%', paddingVertical: 12, alignItems: 'center' }}
                  >
                    <RoomShortcutIcon type={tool.shortcutKey} size={48} />
                    <Text style={{ color: C.text, fontSize: 12, marginTop: 5 }}>{tool.title}</Text>
                  </TouchableOpacity>
                ));
              })()
            )}
          </ScrollView>
        </View>
      )}


      <Modal
        visible={showSpecialEffectSettings}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSpecialEffectSettings(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }}>
          <View style={{ width: '100%', maxWidth: 420, backgroundColor: '#11172B', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#394568', elevation: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 17 }}>
              <Text style={{ color: C.text, fontSize: 18, fontWeight: '900' }}>Special effect setting</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close special effect settings"
                onPress={() => setShowSpecialEffectSettings(false)}
                style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: '#252D45', alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={{ color: C.text, fontSize: 17 }}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={{ height: 1, backgroundColor: '#293453', marginBottom: 4 }} />
            {[
              { label: 'Enter room effect', value: enterRoomEffectEnabled, setter: setEnterRoomEffectEnabled },
              { label: 'Gift effect', value: giftEffectEnabled, setter: setGiftEffectEnabled },
              { label: 'Gift banner', value: giftBannerEnabled, setter: setGiftBannerEnabled }
            ].map((item, index) => (
              <View key={item.label}>
                <View style={{ minHeight: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ color: C.text, fontSize: 14, fontWeight: '700', flex: 1 }}>{item.label}</Text>
                  <TouchableOpacity
                    accessibilityRole="switch"
                    accessibilityState={{ checked: item.value }}
                    accessibilityLabel={item.label}
                    activeOpacity={0.85}
                    onPress={() => item.label === 'Gift banner' ? handleGiftBannerToggle() : item.setter(value => !value)}
                    disabled={item.label === 'Gift banner' && !giftBannerPreferenceLoaded}
                    style={{
                      width: 52, height: 30, borderRadius: 16, padding: 3,
                      backgroundColor: item.value ? '#20B765' : '#777D89',
                      justifyContent: 'center', alignItems: item.value ? 'flex-end' : 'flex-start'
                    }}
                  >
                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' }} />
                  </TouchableOpacity>
                </View>
                {index < 2 && <View style={{ height: 1, backgroundColor: '#293453' }} />}
              </View>
            ))}
          </View>
        </View>
      </Modal>


      {roomTreasureLaunch && screen === 'roomInterior' && selectedRoom && (
        <View pointerEvents="none" style={{ position:'absolute',left:0,right:0,top:0,bottom:0,zIndex:120,elevation:120,alignItems:'center',justifyContent:'center',backgroundColor:'rgba(4,5,14,0.34)' }}>
          <Animated.View style={{ position:'absolute',width:'82%',height:'60%',alignItems:'center',justifyContent:'center',transform:[{translateY:roomTreasureFlight.interpolate({inputRange:[0,0.12,0.29,0.47,0.65,0.88,1],outputRange:[Dimensions.get('window').height*0.55,Dimensions.get('window').height*0.55,Dimensions.get('window').height*0.25,0,-Dimensions.get('window').height*0.25,-Dimensions.get('window').height*0.75,-Dimensions.get('window').height*1.1]})},{scale:roomTreasureFlight.interpolate({inputRange:[0,0.12,0.29,0.47,0.65,0.88,1],outputRange:[0.48,0.48,1,1.08,1.08,0.98,0.92]})}],opacity:roomTreasureFlight.interpolate({inputRange:[0,0.88,1],outputRange:[1,1,0]}) }}>
            <DynamicAssetImage assetKey={"room.rocket.art.level" + roomTreasureLaunch.level} fallback={TREASURE_ROCKET_IMAGES[roomTreasureLaunch.level]} resizeMode="contain" style={{ width:'100%',height:'100%' }} />
          </Animated.View>
          <Animated.View style={{ position:'absolute',bottom:20,width:180,height:90,borderRadius:90,backgroundColor:'rgba(205,213,228,0.22)',opacity:roomTreasureFlight.interpolate({inputRange:[0,0.2,0.8,1],outputRange:[0,0.8,0.35,0] }),transform:[{scale:roomTreasureFlight.interpolate({inputRange:[0,1],outputRange:[0.4,2.8]})}] }} />
        </View>
      )}

      {showRocketPanel && screen === 'roomInterior' && selectedRoom && (
        <View style={{ position:'absolute', left:8, right:8, top:44, bottom:70, backgroundColor:'#0D0918', borderRadius:28, padding:16, borderWidth:2, borderColor:'#D8B66D', zIndex:46, elevation:34 }}>
          <View pointerEvents="none" style={{ position:'absolute',top:6,left:6,right:6,bottom:6,borderRadius:23,borderWidth:1,borderColor:'rgba(239,207,137,0.28)' }} />
          <View style={{ position:'absolute',top:0,left:28,right:28,height:3,backgroundColor:'#F2D99B',borderRadius:3 }} />
          <View style={{ flexDirection:'row',alignItems:'center',justifyContent:'flex-end',gap:8,marginBottom:12 }}>
            <TouchableOpacity onPress={()=>setShowTreasureRules(true)} accessibilityRole="button" accessibilityLabel="Treasure rules" style={{ width:24,height:24,borderRadius:12,backgroundColor:'#241630',borderWidth:1,borderColor:'#A9864D',alignItems:'center',justifyContent:'center' }}>
              <Text style={{ color:'#E7C16C',fontSize:13,fontWeight:'900',lineHeight:16 }}>?</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={()=>setShowRocketPanel(false)} accessibilityRole="button" accessibilityLabel="Close Treasure" style={{ width:38,height:38,borderRadius:13,backgroundColor:'#241630',borderWidth:1.3,borderColor:'#C7A15F',alignItems:'center',justifyContent:'center' }}>
              <Text style={{ color:'#F4E8D2',fontSize:23,fontWeight:'700' }}>×</Text>
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom:16 }}>
            <View style={{ alignItems:'center',padding:15,paddingTop:19 }}>
              <View style={{ position:'absolute',top:-55,width:250,height:250,borderRadius:125,borderWidth:1,borderColor:'rgba(211,177,112,0.20)' }} />
              <View style={{ position:'absolute',top:-28,width:195,height:195,borderRadius:98,borderWidth:1,borderColor:'rgba(211,177,112,0.12)' }} />
              <View style={{ position:'absolute',width:220,height:220,borderRadius:110,borderWidth:1,borderColor:'rgba(232,197,126,0.18)',backgroundColor:'rgba(169,126,64,0.035)' }} />
              <Text style={{ color:'#D8BD83',fontSize:9,fontWeight:'900',letterSpacing:2.4 }}>THE ROCKET COLLECTION</Text>
              <Text style={{ color:'#F6EBD7',fontSize:16,fontWeight:'900',letterSpacing:1,marginTop:4 }}>LEVEL {treasureLevel}</Text>
              <View style={{ width:'100%',height:390,alignItems:'center',justifyContent:'center',marginTop:8 }}>
                {Array.from({length:24},(_,i)=><View key={'treasure-star-'+i} style={{position:'absolute',left:((i*47+13)%97)+'%',top:((i*31+7)%91)+'%',width:i%4===0?3:2,height:i%4===0?3:2,borderRadius:3,backgroundColor:i%3===0?'#FFE6A6':'#D7E9FF',opacity:0.45+(i%4)*0.12}} />)}
                <View style={{position:'absolute',width:300,height:300,borderRadius:150,borderWidth:1,borderColor:'rgba(150,195,255,0.16)'}} />
                <View style={{position:'absolute',width:252,height:252,borderRadius:126,borderWidth:1,borderColor:'rgba(150,195,255,0.12)'}} />
                <Animated.View style={{width:'100%',height:'100%',alignItems:'center',justifyContent:'center',transform:[{translateY:treasureRocketFlight.interpolate({inputRange:[0,1],outputRange:[6,-6]})}]}}>
                  <DynamicAssetImage assetKey={"room.rocket.art.level" + treasureLevel} fallback={TREASURE_ROCKET_IMAGES[treasureLevel]} resizeMode="contain" style={{width:'115%',height:390}} />
                </Animated.View>
                <View style={{position:'absolute',bottom:7,width:112,height:11,borderRadius:20,backgroundColor:'#77C9FF',opacity:0.18}} />
              </View>
              <Text style={{ color:'#F3E5C9',fontSize:15,fontWeight:'900',letterSpacing:1.15,marginTop:1 }}>
                {['','EMERALD IGNITION','PURPLE BOOSTER','CRIMSON CLUSTER','SAPPHIRE SHUTTLE','ROYAL ORBITER'][treasureLevel]}
              </Text>
              <Text style={{ color:'#B9AFC8',fontSize:10,marginTop:5,textAlign:'center' }}>
                {treasureLevel===1?'A sleek emerald-powered launch vehicle':treasureLevel===2?'A three-core booster with royal violet trim':treasureLevel===3?'A powerful triple-engine crimson rocket':treasureLevel===4?'A sapphire space shuttle with gold detailing':'The royal orbiter with twin support boosters'}
              </Text>
              <View style={{ width:'100%',marginTop:14,paddingHorizontal:4 }}>
                <View style={{ flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:7 }}>
                  <Text style={{ color:'#E7C16C',fontSize:15,fontWeight:'900' }}>{Math.min(100,Math.floor((Number(roomTreasureProgress?.level_progress || 0) / Math.max(1,Number(roomTreasureProgress?.target || 5000000))) * 100))}%</Text>
                  <Text style={{ color:'#D6A94F',fontSize:10,fontWeight:'800' }}>DAILY PROGRESS</Text>
                </View>
                <View style={{ height:13,width:'100%',borderRadius:10,backgroundColor:'#30243E',borderWidth:1,borderColor:'#80643C',overflow:'hidden' }}>
                  <View style={{ height:'100%',width:(Math.min(100,(Number(roomTreasureProgress?.level_progress || 0) / Math.max(1,Number(roomTreasureProgress?.target || 5000000))) * 100))+'%',borderRadius:10,backgroundColor:'#D6A94F' }} />
                </View>
              </View>
            </View>
            <View style={{ flexDirection:'row',justifyContent:'space-between',marginTop:13,marginBottom:7 }}>
              {[
                {level:1,color:'#65D58A',name:'EMERALD'},
                {level:2,color:'#B78BFF',name:'PURPLE'},
                {level:3,color:'#F06B70',name:'CRIMSON'},
                {level:4,color:'#69B9F0',name:'SAPPHIRE'},
                {level:5,color:'#E7C16C',name:'ROYAL'}
              ].map(item=>(
                <TouchableOpacity key={item.level} onPress={()=>{setTreasureLevel(item.level);setTreasureRewardTab('TOP 1');}} style={{ flex:1,alignItems:'center',paddingVertical:11,marginHorizontal:2,borderRadius:14,backgroundColor:treasureLevel===item.level?'#39254F':'#191225',borderWidth:treasureLevel===item.level?2:1.2,borderColor:treasureLevel===item.level?'#E5C47C':'#574267' }}>
                  <Text style={{ color:item.color,fontSize:12,fontWeight:'900' }}>LV {item.level}</Text>
                  <Text style={{ color:treasureLevel===item.level?'#F3E8D5':'#9D91A9',fontSize:7,marginTop:4,fontWeight:'800',letterSpacing:0.25 }}>{item.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ marginTop:8,marginBottom:5 }}>
              <Text style={{ color:'#F3E5C9',fontSize:16,fontWeight:'900',letterSpacing:0.8,marginBottom:13 }}>RANKING</Text>
              <View style={{ flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between' }}>
                <View style={{ flex:1,alignItems:'center',paddingTop:27 }}>
                  <View style={{ width:58,height:58,borderRadius:29,backgroundColor:'#30243E',borderWidth:2,borderColor:'#C5CBD8',alignItems:'center',justifyContent:'center' }}>
                    <View style={{ width:15,height:15,borderRadius:8,backgroundColor:'#C5CBD8',marginBottom:3 }} />
                    <View style={{ width:29,height:14,borderTopLeftRadius:16,borderTopRightRadius:16,backgroundColor:'#C5CBD8' }} />
                  </View>
                  <Text style={{ color:'#C5CBD8',fontSize:15,fontWeight:'900',marginTop:5 }}>2</Text>
                  <Text numberOfLines={1} style={{ color:'#F5EBDD',fontSize:11,fontWeight:'800',marginTop:5,maxWidth:'100%' }}>—</Text>
                  <Text style={{ color:'#E7C16C',fontSize:11,fontWeight:'900',marginTop:3 }}>0</Text>
                </View>
                <View style={{ flex:1,alignItems:'center' }}>
                  <Text style={{ color:'#E7C16C',fontSize:22,marginBottom:2 }}>♛</Text>
                  <View style={{ width:78,height:78,borderRadius:39,backgroundColor:'#30243E',borderWidth:3,borderColor:'#E7C16C',alignItems:'center',justifyContent:'center' }}>
                    <View style={{ width:19,height:19,borderRadius:10,backgroundColor:'#E7C16C',marginBottom:4 }} />
                    <View style={{ width:39,height:19,borderTopLeftRadius:22,borderTopRightRadius:22,backgroundColor:'#E7C16C' }} />
                  </View>
                  <Text style={{ color:'#E7C16C',fontSize:19,fontWeight:'900',marginTop:4 }}>1</Text>
                  <Text numberOfLines={1} style={{ color:'#F5EBDD',fontSize:12,fontWeight:'900',marginTop:4,maxWidth:'100%' }}>—</Text>
                  <Text style={{ color:'#E7C16C',fontSize:13,fontWeight:'900',marginTop:3 }}>0</Text>
                </View>
                <View style={{ flex:1,alignItems:'center',paddingTop:27 }}>
                  <View style={{ width:58,height:58,borderRadius:29,backgroundColor:'#30243E',borderWidth:2,borderColor:'#C58B61',alignItems:'center',justifyContent:'center' }}>
                    <View style={{ width:15,height:15,borderRadius:8,backgroundColor:'#C58B61',marginBottom:3 }} />
                    <View style={{ width:29,height:14,borderTopLeftRadius:16,borderTopRightRadius:16,backgroundColor:'#C58B61' }} />
                  </View>
                  <Text style={{ color:'#C58B61',fontSize:15,fontWeight:'900',marginTop:5 }}>3</Text>
                  <Text numberOfLines={1} style={{ color:'#F5EBDD',fontSize:11,fontWeight:'800',marginTop:5,maxWidth:'100%' }}>—</Text>
                  <Text style={{ color:'#E7C16C',fontSize:11,fontWeight:'900',marginTop:3 }}>0</Text>
                </View>
              </View>
            </View>
            <View style={{ height:1,backgroundColor:'#80643C',marginVertical:13 }} />
            <Text style={{ color:'#F3E5C9',fontSize:16,fontWeight:'900',letterSpacing:0.8,marginBottom:11 }}>REWARDS</Text>
            <View style={{ flexDirection:'row',gap:8,marginBottom:12 }}>
              {['TOP 1','TOP 2','TOP 3'].map(tab=>(
                <TouchableOpacity key={tab} onPress={()=>setTreasureRewardTab(tab)} style={{ flex:1,alignItems:'center',paddingVertical:12,borderRadius:12,backgroundColor:treasureRewardTab===tab?'#49331B':'#191225',borderWidth:treasureRewardTab===tab?2:1,borderColor:treasureRewardTab===tab?'#E7C16C':'#574267' }}>
                  <Text style={{ color:treasureRewardTab===tab?'#F4D48A':'#C9BBD8',fontSize:12,fontWeight:'900' }}>{tab}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection:'row',justifyContent:'space-around',alignItems:'center',backgroundColor:'#191225',borderRadius:17,borderWidth:1,borderColor:'#80643C',paddingVertical:13,paddingHorizontal:8 }}>
              {[
                {symbol:'♜',color:treasureRewardTab==='TOP 1'?'#E7C16C':'#9A8B75'},
                {symbol:'♛',color:treasureRewardTab==='TOP 2'?'#C5CBD8':'#9A8B75'},
                {symbol:'🏆',color:treasureRewardTab==='TOP 3'?'#C58B61':'#9A8B75'}
              ].map((reward,index)=>(
                <View key={index} style={{ width:72,height:72,borderRadius:15,backgroundColor:'#241A30',borderWidth:1,borderColor:reward.color,alignItems:'center',justifyContent:'center' }}>
                  <Text style={{ color:reward.color,fontSize:35 }}>{reward.symbol}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        {showTreasureRules && (
            <View style={{ position:'absolute',top:0,left:0,right:0,bottom:0,zIndex:80,elevation:80,backgroundColor:'rgba(5,4,12,0.96)',borderRadius:25,padding:18,borderWidth:1.5,borderColor:'#D8B66D' }}>
              <View style={{ flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:18 }}>
                <Text style={{ color:'#F3E5C9',fontSize:17,fontWeight:'900',letterSpacing:1 }}>RULES</Text>
                <TouchableOpacity onPress={()=>setShowTreasureRules(false)} accessibilityRole="button" accessibilityLabel="Close rules" style={{ width:32,height:32,borderRadius:11,backgroundColor:'#241630',borderWidth:1,borderColor:'#C7A15F',alignItems:'center',justifyContent:'center' }}>
                  <Text style={{ color:'#F4E8D2',fontSize:21,fontWeight:'700' }}>×</Text>
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom:12 }}>
                {[
                  'You can increase the energy bar of the rocket by sending gifts in the room.',
                  'When the energy bar of the rocket is full, the rocket will automatically launch and brust various rewards.',
                  'The top 3 contributors will receive verious rewards and rest of the users in the room will have the opportunity to receive lucky rewards.',
                  'The higher the level of rocket, the more valuable the reward.',
                  'The reward will be automatically distributed to the backpack.',
                  'The energy bar of the rocket will be cleared and reset everyday at 00:00 Indian time (GTM + 5:30)'
                ].map((rule,index)=>(
                  <View key={index} style={{ flexDirection:'row',alignItems:'flex-start',marginBottom:16 }}>
                    <View style={{ width:25,height:25,borderRadius:13,backgroundColor:'#39254F',borderWidth:1,borderColor:'#C7A15F',alignItems:'center',justifyContent:'center',marginRight:10,marginTop:1 }}>
                      <Text style={{ color:'#E7C16C',fontSize:12,fontWeight:'900' }}>{index+1}</Text>
                    </View>
                    <Text style={{ flex:1,color:'#F3EBDD',fontSize:13,lineHeight:20,fontWeight:'500' }}>{rule}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      )}

      <RoomGames visible={showRoomGamePanel && screen === 'roomInterior' && !!selectedRoom} initialGameName={gameToOpenInRoom} onInitialGameOpened={() => setGameToOpenInRoom(null)} onClose={() => setShowRoomGamePanel(false)} onGameAvailable={() => setShowRoomGamePanel(true)} suppressRoomGameScreen={greedyPanelVisible} roomId={selectedRoom?.id} roomName={selectedRoom?.room_name || "TALKZY Room"} roomDpUrl={selectedRoom?.room_dp_url || null} creatorName={profile?.display_name || displayName || session?.user?.user_metadata?.full_name || 'Player'} userId={session?.user?.id} isAuthorisedStarter={selectedRoom?.owner_id===session?.user?.id || roomPresence.some(person=>person.user_id===session?.user?.id && person.presence_role==='admin')} gameStartPermissions={roomGameStartPermissions} hasRoomSeat={micSeats.some(seat=>seat.user_id===session?.user?.id)} roomMembers={roomPresence} selfProfile={profile} dataClient={talkzyData} />


      <Modal visible={showGreedyMenu && screen === 'roomInterior' && !!selectedRoom} transparent animationType="fade" onRequestClose={() => setShowGreedyMenu(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.84)', justifyContent: 'center', padding: 16 }}>
          <View style={{ maxHeight: '82%', backgroundColor: '#100B18', borderWidth: 1.8, borderColor: '#D8B66A', borderRadius: 22, padding: 16, shadowColor: '#D8B66A', shadowOpacity: 0.35, shadowRadius: 16, elevation: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
              <View><Text style={{ color: '#F6D987', fontSize: 20, fontWeight: '900', letterSpacing: 1.1 }}>TALKZY GREEDY</Text><Text style={{ color: '#BBAA8A', fontSize: 9, letterSpacing: 1.2, marginTop: 3 }}>SELECT A GAME</Text></View>
              <TouchableOpacity onPress={() => setShowGreedyMenu(false)} accessibilityRole="button" accessibilityLabel="Close Greedy games" style={{ width: 36, height: 36, borderRadius: 12, borderWidth: 1, borderColor: '#8D7144', alignItems: 'center', justifyContent: 'center', backgroundColor: '#24182B' }}><Text style={{ color: '#F6D987', fontSize: 23, fontWeight: '700' }}>×</Text></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingBottom: 4 }}>
              {GREEDY_GAMES.map(game => (
                <TouchableOpacity key={game.key} disabled={!game.available} accessibilityRole="button" accessibilityLabel={game.available ? 'Open ' + game.name : 'Greedy game coming soon'} onPress={() => openGreedyGame(game, true)} style={{ width: '31.5%', minHeight: 116, marginBottom: 8, paddingVertical: 5, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'flex-start', backgroundColor: 'transparent', borderWidth: 0, opacity: game.available ? 1 : 0.58 }}>
                  <View style={{ width: 84, height: 84, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 5, backgroundColor: 'transparent' }}>
                    <DynamicAssetImage assetKey={"game." + game.key + ".icon"} fallback={game.dp} resizeMode="contain" style={{ width: '100%', height: '100%' }} />
                  </View>
                  <Text numberOfLines={2} style={{ width: '100%', minHeight: 26, color: game.available ? '#F7EBD1' : '#A89B89', fontSize: 10, lineHeight: 12, fontWeight: '900', textAlign: 'center' }}>{game.name}</Text>
                  {!game.available && <Text style={{ color: '#A89B89', fontSize: 7, marginTop: 2 }}>COMING SOON</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showRoomThemeMenu && selectedRoom?.owner_id === session?.user?.id}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => {
          if (roomThemePage === 'review') setRoomThemePage('custom');
          else if (roomThemePage === 'custom') setRoomThemePage('catalog');
          else setShowRoomThemeMenu(false);
        }}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#080D19' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 17, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#27334A' }}>
            <TouchableOpacity onPress={() => {
              if (roomThemePage === 'review') setRoomThemePage('custom');
              else if (roomThemePage === 'custom') setRoomThemePage('catalog');
              else setShowRoomThemeMenu(false);
            }} style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: '#172238', alignItems: 'center', justifyContent: 'center' }}>
              <HtmlCssIcon name="back" size={22} color="#F7D98B" />
            </TouchableOpacity>
            <Text style={{ color: '#F7F4EA', fontSize: 17, fontWeight: '900', letterSpacing: 0.3 }}>
              {roomThemePage === 'catalog' ? 'Room Themes' : roomThemePage === 'custom' ? 'Custom Room Theme' : 'Review Image'}
            </Text>
            {roomThemePage === 'catalog' ? (
              <TouchableOpacity onPress={() => { setRoomThemeDraftUri(null); setRoomThemeDuration(7); setRoomThemePage('custom'); }} style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: '#6A50B8', borderWidth: 1, borderColor: '#BDA8FF', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#FFFFFF', fontSize: 26, fontWeight: '500', lineHeight: 29 }}>＋</Text>
              </TouchableOpacity>
            ) : <View style={{ width: 40 }} />}
          </View>

          {roomThemePage === 'catalog' && (
            <>
              <View style={{ flexDirection: 'row', paddingHorizontal: 14, paddingTop: 14, gap: 8 }}>
                {['Theme', 'Premium', 'Own'].map(tab => (
                  <TouchableOpacity key={tab} onPress={() => setRoomThemeTab(tab)} style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: roomThemeTab === tab ? '#6249B4' : '#141F33', borderWidth: 1, borderColor: roomThemeTab === tab ? '#B7A2FF' : '#2A3850', alignItems: 'center' }}>
                    <Text style={{ color: roomThemeTab === tab ? '#FFFFFF' : '#AEBBD2', fontWeight: '900', fontSize: 12 }}>{tab}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
                {roomThemeTab === 'Theme' && (
                  <View>
                    <Text style={{ color: '#EDEAFF', fontSize: 15, fontWeight: '900', marginBottom: 5 }}>Free Company Themes</Text>
                    <Text style={{ color: '#9EABC3', fontSize: 11, lineHeight: 17, marginBottom: 15 }}>Room themes provided by TALKZY. Select a theme to use it for free.</Text>
                    <View style={{ minHeight: 210, borderRadius: 19, borderWidth: 1, borderColor: '#2C3B56', backgroundColor: '#111B2D', alignItems: 'center', justifyContent: 'center', padding: 22 }}>
                      <Text style={{ fontSize: 38 }}>✦</Text>
                      <Text style={{ color: '#F4F1FF', fontWeight: '900', marginTop: 12 }}>Company themes will appear here</Text>
                      <Text style={{ color: '#9EABC3', fontSize: 11, textAlign: 'center', lineHeight: 17, marginTop: 6 }}>Free backgrounds curated and provided by TALKZY.</Text>
                    </View>
                  </View>
                )}
                {roomThemeTab === 'Premium' && (
                  <View>
                    <Text style={{ color: '#F4E9FF', fontSize: 15, fontWeight: '900', marginBottom: 5 }}>Premium Themes</Text>
                    <Text style={{ color: '#C1B1D9', fontSize: 11, lineHeight: 17, marginBottom: 15 }}>Exclusive company themes available to purchase with coins.</Text>
                    <View style={{ minHeight: 210, borderRadius: 19, borderWidth: 1, borderColor: '#70569D', backgroundColor: '#211832', alignItems: 'center', justifyContent: 'center', padding: 22 }}>
                      <Text style={{ fontSize: 38 }}>♛</Text>
                      <Text style={{ color: '#FFF0D1', fontWeight: '900', marginTop: 12 }}>Premium collection</Text>
                      <Text style={{ color: '#C1B1D9', fontSize: 11, textAlign: 'center', lineHeight: 17, marginTop: 6 }}>Paid themes provided by TALKZY will appear here with their coin prices.</Text>
                    </View>
                  </View>
                )}
                {roomThemeTab === 'Own' && (
                  <View>
                    {roomThemeOwnItems.length === 0 ? (
                      <View style={{ alignItems: 'center', paddingVertical: 46, paddingHorizontal: 22, borderRadius: 19, backgroundColor: '#111B2D', borderWidth: 1, borderColor: '#2A3850' }}>
                        <Text style={{ fontSize: 38 }}>▧</Text>
                        <Text style={{ color: '#F4F1FF', fontWeight: '900', marginTop: 12 }}>Your themes will appear here</Text>
                        <Text style={{ color: '#9EABC3', fontSize: 11, textAlign: 'center', lineHeight: 17, marginTop: 6 }}>Only themes you have purchased or custom themes approved by TALKZY administration will be shown here.</Text>
                      </View>
                    ) : roomThemeOwnItems.map((item, index) => (
                      <View key={item.id || index} style={{ flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 14, backgroundColor: '#111B2D', marginBottom: 9 }}>
                        <Image source={{ uri: item.uri }} style={{ width: 58, height: 82, borderRadius: 9 }} />
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{item.name || 'Owned Theme'}</Text>
                          <Text style={{ color: '#AAB7D0', fontSize: 11, marginTop: 4 }}>Owned theme</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            </>
          )}

          {roomThemePage === 'custom' && (
            <ScrollView contentContainerStyle={{ padding: 17, paddingBottom: 34 }}>
              <Text style={{ color: '#F4F1FF', fontSize: 15, fontWeight: '900' }}>Create your room background</Text>
              <Text style={{ color: '#9EABC3', fontSize: 11, lineHeight: 17, marginTop: 5, marginBottom: 17 }}>Choose a vertical image, review it, then confirm to continue.</Text>
              <TouchableOpacity onPress={async () => {
                try {
                  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
                  if (!permission.granted) { Alert.alert('Photo permission required', 'Allow gallery access to choose your room theme.'); return; }
                  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [9, 16], quality: 0.9 });
                  if (!picked.canceled && picked.assets?.[0]?.uri) {
                    setRoomThemeDraftUri(picked.assets[0].uri);
                    setRoomThemePage('review');
                  }
                } catch (error) { Alert.alert('Theme image error', error?.message || 'Could not open your gallery.'); }
              }} style={{ minHeight: 245, borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#8E78D3', backgroundColor: '#131D32', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {roomThemeDraftUri ? (
                  <Image source={{ uri: roomThemeDraftUri }} style={{ width: '100%', height: 245 }} resizeMode="cover" />
                ) : (
                  <>
                    <View style={{ width: 66, height: 66, borderRadius: 22, backgroundColor: '#282047', borderWidth: 1, borderColor: '#9276D8', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#E7DFFF', fontSize: 31 }}>＋</Text>
                    </View>
                    <Text style={{ color: '#F4F1FF', fontWeight: '900', marginTop: 15 }}>Select Part</Text>
                    <Text style={{ color: '#9EABC3', fontSize: 11, marginTop: 5 }}>Tap here to open your phone gallery</Text>
                  </>
                )}
              </TouchableOpacity>
              <Text style={{ color: '#DCE4F5', fontSize: 12, fontWeight: '900', marginTop: 22, marginBottom: 10 }}>Select Duration</Text>
              <View style={{ flexDirection: 'row', gap: 9 }}>
                {[7, 15, 30].map(days => (
                  <TouchableOpacity key={days} onPress={() => setRoomThemeDuration(days)} style={{ flex: 1, paddingVertical: 14, borderRadius: 13, alignItems: 'center', backgroundColor: roomThemeDuration === days ? '#6249B4' : '#152137', borderWidth: 1, borderColor: roomThemeDuration === days ? '#BDA8FF' : '#2B3A54' }}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 15 }}>{days}</Text>
                    <Text style={{ color: '#D2C8F4', fontSize: 10, fontWeight: '800', marginTop: 2 }}>DAYS</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={{ color: '#DCE4F5', fontSize: 12, fontWeight: '900', marginTop: 21, marginBottom: 9 }}>Coins</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, borderRadius: 14, borderWidth: 1, borderColor: '#6E5A32', backgroundColor: '#211D18' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 23, marginRight: 10 }}>🪙</Text>
                  <View>
                    <Text style={{ color: '#FFE4A6', fontWeight: '900', fontSize: 13 }}>Custom theme price</Text>
                    <Text style={{ color: '#B9A98B', fontSize: 10, marginTop: 3 }}>Price configured by TALKZY</Text>
                  </View>
                </View>
                <Text style={{ color: '#FFE4A6', fontWeight: '900', fontSize: 15 }}>—</Text>
              </View>
              <TouchableOpacity disabled={!roomThemeDraftUri} onPress={() => Alert.alert('Purchase not connected yet', 'This is the layout preview. Coin pricing, payment and administration approval will be connected in the next implementation stage.')} style={{ marginTop: 20, paddingVertical: 15, borderRadius: 14, alignItems: 'center', backgroundColor: roomThemeDraftUri ? '#6A50B8' : '#30394A', borderWidth: 1, borderColor: roomThemeDraftUri ? '#BDA8FF' : '#46516A', opacity: roomThemeDraftUri ? 1 : 0.55 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14 }}>BUY WITH COINS</Text>
              </TouchableOpacity>
              <Text style={{ color: '#8492AB', fontSize: 10, textAlign: 'center', marginTop: 10, lineHeight: 15 }}>Your custom theme will be added to Own only after administration approval.</Text>
            </ScrollView>
          )}

          {roomThemePage === 'review' && (
            <View style={{ flex: 1, padding: 17, justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: '#F4F1FF', fontSize: 15, fontWeight: '900' }}>Review your selected image</Text>
                <Text style={{ color: '#9EABC3', fontSize: 11, lineHeight: 17, marginTop: 5, marginBottom: 17 }}>Check the crop before confirming your custom room theme.</Text>
                {roomThemeDraftUri ? <Image source={{ uri: roomThemeDraftUri }} style={{ width: '100%', height: undefined, aspectRatio: 9 / 13, borderRadius: 19, backgroundColor: '#141F33' }} resizeMode="cover" /> : null}
              </View>
              <View style={{ flexDirection: 'row', gap: 10, paddingBottom: 12 }}>
                <TouchableOpacity onPress={async () => {
                  try {
                    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
                    if (!permission.granted) { Alert.alert('Photo permission required', 'Allow gallery access to choose another image.'); return; }
                    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [9, 16], quality: 0.9 });
                    if (!picked.canceled && picked.assets?.[0]?.uri) setRoomThemeDraftUri(picked.assets[0].uri);
                  } catch (error) { Alert.alert('Theme image error', error?.message || 'Could not reopen your gallery.'); }
                }} style={{ flex: 1, paddingVertical: 15, borderRadius: 13, alignItems: 'center', backgroundColor: '#172238', borderWidth: 1, borderColor: '#566581' }}>
                  <Text style={{ color: '#E7EAF4', fontWeight: '900' }}>RESELECT</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setRoomThemePage('custom')} style={{ flex: 1, paddingVertical: 15, borderRadius: 13, alignItems: 'center', backgroundColor: '#6A50B8', borderWidth: 1, borderColor: '#BDA8FF' }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>CONFIRM</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </SafeAreaView>
      </Modal>

      <RoomMusicPanel visible={showMusicPanel} roomId={selectedRoom?.id} userId={session?.user?.id} api={api} uploadMedia={appwriteUploadMedia} colors={C} onClose={() => { setShowMusicPanel(false); setMusicMinimized(false); }} onMinimize={() => { setShowMusicPanel(false); setMusicMinimized(true); }} />
      {showLuckyBagPopup && (
        <Modal
          visible={showLuckyBagPopup}
          transparent
          animationType="fade"
          onRequestClose={() => setShowLuckyBagPopup(false)}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.10)', justifyContent: 'flex-end', paddingHorizontal: 0 }}>
            <View style={{ borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden', borderWidth: 2, borderBottomWidth: 0, borderColor: '#FFE2A0', backgroundColor: '#A9363E', height: '59%', maxHeight: '66%' }}>
              <View style={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, backgroundColor: '#9F3038' }}>
                <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 5, backgroundColor: 'rgba(255,230,220,0.22)' }} />
                <TouchableOpacity onPress={() => Alert.alert('Lucky Bag', 'Choose the total coin amount and number of users. The total is randomly divided among the winners; it is not multiplied by the user count. The selected total is deducted from your wallet. Unclaimed coins are refunded when the 3-minute bag expires.')} style={{ position: 'absolute', right: 52, top: 14, zIndex: 2, width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFE7B5', borderWidth: 1, borderColor: '#9A421D', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#8A3517', fontSize: 14, fontWeight: '900' }}>?</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowLuckyBagPopup(false)} style={{ position: 'absolute', right: 15, top: 14, zIndex: 2, width: 30, height: 30, borderRadius: 15, backgroundColor: '#44266B', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#E9D8FF', fontSize: 17, fontWeight: '800' }}>×</Text>
                </TouchableOpacity>
                <View style={{ alignItems: 'center' }}>
                  <Animated.View style={{ width: 88, height: 88, borderRadius: 27, backgroundColor: '#4B267B', borderWidth: 1.5, borderColor: '#E5C16B', alignItems: 'center', justifyContent: 'center', shadowColor: '#A9874A', shadowOpacity: 0.55, shadowRadius: 18, elevation: 9, transform: [{ scale: luckyBagPulse }] }}>
                    <View style={{ position: 'absolute', width: 70, height: 70, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(226,190,255,0.35)' }} />
                    <View style={{ width: 54, height: 58, marginTop: 9, borderRadius: 13, backgroundColor: '#E8A928', borderWidth: 2, borderColor: '#FFF0A8', alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOpacity: 0.28, shadowRadius: 5, elevation: 5 }}>
                      <View style={{ position: 'absolute', top: -7, width: 32, height: 15, borderRadius: 7, backgroundColor: '#F8D66C', borderWidth: 1.5, borderColor: '#FFF1B5' }} />
                      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFE9A0', borderWidth: 2, borderColor: '#B87916', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#A65B0C', fontSize: 19, fontWeight: '900' }}>★</Text></View>
                      <View style={{ position: 'absolute', bottom: 5, width: 36, height: 3, borderRadius: 2, backgroundColor: '#FFF0A8' }} />
                    </View>
                    <Text style={{ position: 'absolute', bottom: -7, right: -7, fontSize: 24 }}>✨</Text>
                  </Animated.View>
                  <Text style={{ color: '#FFE7A8', fontSize: 19, fontWeight: '900', marginTop: 9, letterSpacing: 0.4 }}>LUCKY BAG</Text>
                  <Text style={{ color: '#CBB6F4', fontSize: 10, marginTop: 3 }}>Spread luck. Share the sparkle.</Text>
                </View>
                <View style={{ flexDirection: 'row', backgroundColor: '#E87548', borderRadius: 28, padding: 4, marginTop: 12, borderWidth: 2, borderColor: '#FFE5B2' }}>
                  {['Room', 'World'].map(tab => (
                    <TouchableOpacity key={tab} onPress={() => { setLuckyBagTab(tab); setLuckyBagCoins(tab === 'Room' ? 20000 : 1000000); setLuckyBagQuantity(tab === 'Room' ? 3 : 30); }} style={{ flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center', backgroundColor: luckyBagTab === tab ? '#F04445' : '#F58A35', borderWidth: luckyBagTab === tab ? 2 : 0, borderColor: '#FFE3A6' }}>
                      <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 11 }}>{tab === 'World' ? '🌍  WORLD' : '🏠  ROOM'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ backgroundColor: '#A9363E' }} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18 }}>
                {luckyBagHistoryView ? (
                  <View style={{ paddingBottom: 12 }}>
                    <View style={{ flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12 }}>
                      <Text style={{ color:'#F3E9FF',fontSize:16,fontWeight:'900' }}>📜 Transaction History</Text>
                      <TouchableOpacity onPress={loadLuckyBagHistory} style={{ paddingHorizontal:11,paddingVertical:7,borderRadius:10,backgroundColor:'#39205D' }}><Text style={{ color:'#DCC8FF',fontWeight:'800',fontSize:11 }}>↻ REFRESH</Text></TouchableOpacity>
                    </View>
                    {luckyBagHistoryLoading ? <Text style={{color:'#AA9BC5',textAlign:'center',padding:24}}>Loading history…</Text> : luckyBagHistoryItems.length===0 ? (
                      <View style={{alignItems:'center',paddingVertical:25}}><Text style={{fontSize:38}}>📭</Text><Text style={{color:'#AA9BC5',marginTop:8,textAlign:'center'}}>No Lucky Bag transactions yet.</Text></View>
                    ) : luckyBagHistoryItems.map(item => {
                      const isReceived=item.type==='lucky_bag_received'||item.type==='lucky_bag_claim';
                      const isRefund=item.type==='lucky_bag_refund';
                      const isSend=item.type==='lucky_bag_send';
                      const label=isReceived?'Lucky Bag Reward':isRefund?'Unclaimed Coins Refunded':isSend?'Lucky Bag Sent':item.type.replace(/_/g,' ');
                      const positive=item.amount>0;
                      const bag=item.bag;
                      return <View key={item.key} style={{padding:12,marginBottom:9,borderRadius:14,backgroundColor:'#211630',borderWidth:1,borderColor:'#49345F'}}>
                        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
                          <Text style={{color:'#EDE0FF',fontWeight:'900',fontSize:12,flex:1}}>{label}</Text>
                          <Text style={{color:positive?'#74E0A7':'#FF9A9A',fontWeight:'900',fontSize:14}}>{positive?'+':''}{Number(item.amount||0).toLocaleString()} 🪙</Text>
                        </View>
                        {isReceived && <Text style={{color:'#BDA8DA',fontSize:11,marginTop:5}}>From: {item.senderName||'TALKZY User'}</Text>}
                        {bag && <Text style={{color:'#BDA8DA',fontSize:11,marginTop:4}}>{bag.scope==='world'?'🌍 World':'🏠 Room'} · Bag {bag.status||''}</Text>}
                        {isSend && bag && <Text style={{color:'#BDA8DA',fontSize:11,marginTop:4}}>Claimed by: {bag.recipientNames.length?bag.recipientNames.join(', '):'No one yet'}</Text>}
                        {item.note && <Text style={{color:'#9F8AB9',fontSize:10,marginTop:4}}>{item.note}</Text>}
                        <Text style={{color:'#8C789F',fontSize:10,marginTop:5}}>{new Date(item.created_at).toLocaleString()} · Balance {Number(item.balance_after||0).toLocaleString()}</Text>
                      </View>;
                    })}
                    <TouchableOpacity onPress={() => setLuckyBagHistoryView(false)} style={{marginTop:8,alignSelf:'center',paddingHorizontal:20,paddingVertical:10,borderRadius:12,backgroundColor:'#39205D'}}><Text style={{color:'#DCC8FF',fontWeight:'800'}}>Back to Lucky Bag</Text></TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <Text style={{ color: '#8A3D13', fontWeight: '900', fontSize: 12, textAlign: 'center', marginBottom: 6 }}>Total Coins</Text>
                    <Text style={{ color: '#A65328', fontSize: 9, textAlign: 'center', marginBottom: 6 }}>This is the full amount shared randomly among the winners.</Text>
                    <View style={{ flexDirection: 'row', backgroundColor: '#F58A35', borderRadius: 28, borderWidth: 3, borderColor: '#FFE3A6', padding: 5, marginBottom: 18 }}>
                      {(luckyBagTab === 'Room' ? [20000,200000,400000,600000] : [1000000,2000000,4000000,6000000]).map(amount => <TouchableOpacity key={amount} onPress={() => setLuckyBagCoins(amount)} style={{ flex: 1, paddingVertical: 13, marginHorizontal: 2, borderRadius: 24, alignItems: 'center', backgroundColor: luckyBagCoins === amount ? '#FFE8B5' : 'transparent', borderWidth: luckyBagCoins === amount ? 2 : 0, borderColor: '#FFF4D8' }}><Text style={{ color: luckyBagCoins === amount ? '#E74662' : '#FFFFFF', fontSize: 10, fontWeight: '900' }}>{amount.toLocaleString('en-IN')}</Text></TouchableOpacity>)}
                    </View>
                    <Text style={{ color: '#8A3D13', fontWeight: '900', fontSize: 12, textAlign: 'center', marginBottom: 6 }}>Number of Users</Text>
                    <View style={{ flexDirection: 'row', backgroundColor: '#F15A3B', borderRadius: 28, borderWidth: 3, borderColor: '#FFE3A6', padding: 5, marginBottom: 18 }}>
                      {(luckyBagTab === 'Room' ? [3,9,12,15] : [30,50,70,100]).map(quantity => <TouchableOpacity key={quantity} onPress={() => setLuckyBagQuantity(quantity)} style={{ flex: 1, paddingVertical: 13, marginHorizontal: 2, borderRadius: 24, alignItems: 'center', backgroundColor: luckyBagQuantity === quantity ? '#FFE8B5' : 'transparent', borderWidth: luckyBagQuantity === quantity ? 2 : 0, borderColor: '#FFF4D8' }}><Text style={{ color: luckyBagQuantity === quantity ? '#E74662' : '#FFFFFF', fontSize: 12, fontWeight: '900' }}>{quantity}</Text></TouchableOpacity>)}
                    </View>
                    <TouchableOpacity disabled={luckyBagSending} onPress={sendLuckyBag} style={{ marginTop: 2, paddingVertical: 15, borderRadius: 32, backgroundColor: '#FFD58A', borderWidth: 3, borderColor: '#FFF0C7', alignItems: 'center' }}><Text style={{ color: '#A52D19', fontSize: 13, fontWeight: '900' }}>{luckyBagSending ? 'SENDING…' : 'Send Lucky Bag'}</Text></TouchableOpacity>
                  </>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#38284C' }}>
                  <View>
                    <Text style={{ color: '#AA9BC5', fontSize: 10, fontWeight: '800' }}>YOUR COIN BALANCE</Text>
                    <Text style={{ color: '#D9C9F4', fontSize: 13, fontWeight: '800', marginTop: 3 }}>🪙 {walletBalance.toLocaleString()} coins</Text>
                  </View>
                  <TouchableOpacity onPress={() => { setLuckyBagHistoryView(true); loadLuckyBagHistory(); }} style={{ borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, backgroundColor: '#2A1B42', borderWidth: 1, borderColor: '#594071' }}>
                    <Text style={{ color: '#DCC5FF', fontSize: 11, fontWeight: '900' }}>📜 HISTORY</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {showLuckyBagOpenPopup && selectedLuckyBag && (
        <Modal visible={showLuckyBagOpenPopup} transparent animationType="fade" onRequestClose={() => setShowLuckyBagOpenPopup(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(10,3,18,0.78)', justifyContent: 'center', paddingHorizontal: 22 }}>
            <View style={{ backgroundColor: '#241044', borderRadius: 26, borderWidth: 2, borderColor: '#E7B84F', padding: 20, alignItems: 'center', overflow: 'hidden' }}>
              <TouchableOpacity onPress={() => setShowLuckyBagOpenPopup(false)} style={{ position: 'absolute', top: 10, right: 12, zIndex: 2, width: 32, height: 32, borderRadius: 16, backgroundColor: '#4B286D', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 21, fontWeight: '900' }}>×</Text></TouchableOpacity>
              <Animated.View style={{ width: 190, height: 190, alignItems: 'center', justifyContent: 'center', transform: [{ scale: luckyBagPulse }] }}>
                <View style={{ width: 112, height: 126, marginTop: 17, borderRadius: 24, backgroundColor: '#D99A20', borderWidth: 3, borderColor: '#FFF0A6', alignItems: 'center', justifyContent: 'center', shadowColor: '#F5C451', shadowOpacity: 0.65, shadowRadius: 18, elevation: 12 }}>
                  <View style={{ position: 'absolute', top: -13, width: 66, height: 27, borderRadius: 12, backgroundColor: '#F5D36C', borderWidth: 2, borderColor: '#FFF1B4' }} />
                  <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFE9A0', borderWidth: 3, borderColor: '#A86B12', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#A65B0C', fontSize: 42, fontWeight: '900' }}>★</Text>
                  </View>
                  <View style={{ position: 'absolute', bottom: 10, width: 76, height: 4, borderRadius: 3, backgroundColor: '#FFF0A8' }} />
                </View>
                <Text style={{ position: 'absolute', top: 12, right: 22, fontSize: 32 }}>✨</Text>
                <Text style={{ position: 'absolute', bottom: 8, left: 20, fontSize: 25 }}>✨</Text>
              </Animated.View>
              <Text style={{ color: '#FFE6A0', fontSize: 25, fontWeight: '900' }}>LUCKY BAG</Text>
              <Text style={{ color: '#F6D68A', fontSize: 13, fontWeight: '800', marginTop: 8 }}>{selectedLuckyBag.senderName || 'TALKZY User'}</Text>
              <Text style={{ color: '#EBDCF8', fontSize: 12, marginTop: 5 }}>{Number(selectedLuckyBag.remaining_coins || 0).toLocaleString('en-IN')} GOLD COINS LEFT</Text>
              <Text style={{ color: '#F9D879', fontSize: 13, fontWeight: '900', marginTop: 9 }}>{selectedLuckyBag.remaining_bags} USERS LEFT</Text>
              <Text style={{ color: '#D9C4EF', fontSize: 12, marginTop: 6 }}>Time left: {Math.max(0,Math.ceil((new Date(selectedLuckyBag.expires_at).getTime()-Date.now())/1000))}s</Text>
              <TouchableOpacity disabled={selectedLuckyBag.alreadyClaimed || claimingLuckyBagId===selectedLuckyBag.id} onPress={async () => { await claimLuckyBag(selectedLuckyBag); }} style={{ marginTop: 20, width: '100%', paddingVertical: 16, borderRadius: 30, backgroundColor: '#F6C85F', borderWidth: 2, borderColor: '#FFF0B8', alignItems: 'center' }}><Text style={{ color: '#54220D', fontSize: 19, fontWeight: '900' }}>{claimingLuckyBagId===selectedLuckyBag.id ? 'OPENING…' : 'OPEN 🎁'}</Text></TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Minimized music is rendered in the mic section, directly below its final right-side seat. */}

{/* RIGHT-SIDE ROOM NAVIGATION: large standalone icons, no tiles or labels */}
<View style={{ position: 'absolute', right: 1, bottom: Platform.OS === 'android' ? 76 : 60, zIndex: 20, elevation: 8, alignItems: 'center', gap: 2, flexDirection: 'column' }}>
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel="Open current Hot Event"
    onPress={() => {
      setShowRoomGiftPanel(false); setShowRoomTools(false);
      setShowRoomGamePanel(false); setShowRocketPanel(false);
      const currentEvent = officialEvents[hotEventIndex] || officialEvents[0];
      if (currentEvent) openHotEventFront(currentEvent);
      else {
        setShowHotEventsPopup(true);
        if (!loadingOfficialEvents) loadOfficialEvents();
      }
    }}
    style={{ width: 94, height: 47, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center', marginRight: 0 }}
  >
    <Animated.View style={{ width: 90, height: 45, borderRadius: 7, overflow: 'hidden', borderWidth: 1.5, borderColor: '#E6BD62', backgroundColor: '#21183D', alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: '#D6A84F', shadowOpacity: 0.45, shadowRadius: 5, transform: [{ translateY: treasureRocketFlight.interpolate({ inputRange: [0, 1], outputRange: [6, -6] }) }] }}>
      {officialEvents[hotEventIndex]?.poster_url ? (
        <Image source={{ uri: officialEvents[hotEventIndex].poster_url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      ) : (
        <View style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#21183D' }}>
          <Text style={{ color: '#F1D38E', fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>HOT EVENT</Text>
          <Text style={{ color: '#D6A84F', fontSize: 9, marginTop: 2 }}>{loadingOfficialEvents ? 'LOADING…' : 'TAP TO VIEW'}</Text>
        </View>
      )}
    </Animated.View>
  </TouchableOpacity>

  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel="Open Greedy games"
    onPress={() => {
      setShowRoomGiftPanel(false); setShowRoomTools(false); setShowRoomGamePanel(false);
      setShowRocketPanel(false); setShowHotEventsPopup(false);
      setShowGreedyMenu(true);
    }}
    style={{ width: 56, height: 56, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}
  >
    <Animated.View style={{ transform: [{ translateY: treasureRocketFlight.interpolate({ inputRange: [0, 1], outputRange: [6, -6] }) }] }}><DynamicAssetImage assetKey="home.greedy.icon" fallback={require('./assets/greedy icon.png')} resizeMode="contain" style={{ width: 56, height: 56 }} /></Animated.View>
  </TouchableOpacity>

  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel="Open room games"
    onPress={() => {
      setShowRoomGiftPanel(false); setShowRoomTools(false);
      setShowRocketPanel(false); setShowHotEventsPopup(false); setShowRoomGamePanel(true);
    }}
    style={{ width: 56, height: 56, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}
  >
    <Animated.View style={{ transform: [{ translateY: treasureRocketFlight.interpolate({ inputRange: [0, 1], outputRange: [6, -6] }) }] }}><DynamicAssetImage assetKey="home.games.icon" fallback={require('./assets/game.png')} resizeMode="contain" style={{ width: 56, height: 56 }} /></Animated.View>
  </TouchableOpacity>

  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel="Open Treasure"
    onPress={() => {
      setShowRoomGiftPanel(false); setShowRoomTools(false);
      setShowRoomGamePanel(false); setShowRocketPanel(false); setShowHotEventsPopup(false);
      setShowRocketPanel(true);
    }}
    style={{ width: 70, height: 70, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}
  >
    <Animated.View style={{ transform: [{ translateY: treasureRocketFlight.interpolate({ inputRange: [0, 1], outputRange: [6, -6] }) }] }}>
      <Image source={TREASURE_ROCKET_IMAGES[Number(roomTreasureProgress?.current_level || 1)]} resizeMode="contain" style={{ width: 70, height: 70 }} />
    </Animated.View>
  </TouchableOpacity>
</View>

<Modal visible={showRoomShortcutsPage && screen === 'roomInterior' && Boolean(selectedRoom)} animationType="slide" transparent onRequestClose={() => setShowRoomShortcutsPage(false)}>
  <View style={{ flex: 1, backgroundColor: 'rgba(1,10,20,0.70)', justifyContent: 'center', paddingHorizontal: 18 }}>
    <View style={{ maxHeight: '78%', borderRadius: 24, padding: 18, backgroundColor: '#090711', borderWidth: 1.3, borderColor: '#A77A39' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#3A2A50', marginBottom: 16 }}>
        <View>
          <Text style={{ color: '#F6EEDB', fontSize: 20, fontWeight: '900', letterSpacing: 0.7 }}>TREASURY</Text>
          <Text style={{ color: '#A99BB9', fontSize: 10, marginTop: 3, letterSpacing: 1 }}>YOUR TALKZY COINS & REWARDS</Text>
        </View>
        <TouchableOpacity onPress={() => setShowRoomShortcutsPage(false)} accessibilityRole="button" accessibilityLabel="Close Treasury" style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: '#21182D', borderWidth: 1, borderColor: '#59456D', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#F4E8D2', fontSize: 23, fontWeight: '700' }}>×</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={{ borderRadius: 22, padding: 18, backgroundColor: '#211331', borderWidth: 1, borderColor: '#A77A39', marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 76, height: 76, borderRadius: 20, backgroundColor: '#382052', borderWidth: 2, borderColor: '#E0BD70', alignItems: 'center', justifyContent: 'center', marginRight: 15, shadowColor: '#C49A45', shadowOpacity: 0.35, shadowRadius: 10, elevation: 8 }}>
              <View style={{ position: 'absolute', top: 7, left: 7, right: 7, bottom: 7, borderRadius: 15, borderWidth: 1, borderColor: '#8D68B2' }} />
              <Text style={{ fontSize: 39 }}>💎</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#E9CC83', fontSize: 17, fontWeight: '900' }}>ENCHANTED TREASURY</Text>
              <Text style={{ color: '#C4B5D5', fontSize: 11, marginTop: 4 }}>Your TALKZY coins and rewards</Text>
              <Text style={{ color: '#FFF0C3', fontSize: 18, fontWeight: '900', marginTop: 8 }}>🪙 {Number(walletBalance || 0).toLocaleString()} coins</Text>
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <TouchableOpacity onPress={() => { setShowRoomShortcutsPage(false); setLuckyBagHistoryView(false); setShowLuckyBagPopup(true); }} style={{ width: '48%', minHeight: 126, flexGrow: 1, borderRadius: 18, padding: 14, backgroundColor: '#21172D', borderWidth: 1, borderColor: '#8D6A43', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 31 }}>🎁</Text><Text style={{ color: '#F0D28B', fontSize: 12, fontWeight: '900', marginTop: 8 }}>LUCKY BAGS</Text><Text style={{ color: '#AFA0BE', fontSize: 9, marginTop: 4 }}>Open room rewards</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setShowRoomShortcutsPage(false); setLuckyBagHistoryView(true); loadLuckyBagHistory(); setShowLuckyBagPopup(true); }} style={{ width: '48%', minHeight: 126, flexGrow: 1, borderRadius: 18, padding: 14, backgroundColor: '#21172D', borderWidth: 1, borderColor: '#8D6A43', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 31 }}>📜</Text><Text style={{ color: '#F0D28B', fontSize: 12, fontWeight: '900', marginTop: 8 }}>TREASURY HISTORY</Text><Text style={{ color: '#AFA0BE', fontSize: 9, marginTop: 4 }}>View reward records</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  </View>
</Modal>

      <Modal
        visible={showHotEventsPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowHotEventsPopup(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(4,8,20,0.78)', justifyContent: 'center', paddingHorizontal: 14 }}>
          <View style={{ backgroundColor: C.panel, borderRadius: 16, borderWidth: 1, borderColor: '#D6A84F', padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>🔥 HOT EVENTS</Text>
              <TouchableOpacity onPress={() => setShowHotEventsPopup(false)} style={{ paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: C.text, fontSize: 23, fontWeight: '800' }}>×</Text>
              </TouchableOpacity>
            </View>
            {loadingOfficialEvents ? (
              <View style={{ paddingVertical: 25, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={C.accent} />
                <Text style={{ color: C.muted, marginTop: 8, fontSize: 11 }}>Loading events...</Text>
              </View>
            ) : officialEvents.length === 0 ? (
              <Text style={{ color: C.muted, textAlign: 'center', paddingVertical: 22, fontSize: 12 }}>No live events available right now.</Text>
            ) : (
              <ScrollView
                ref={roomHotEventsScrollRef}
                horizontal
                snapToInterval={235}
                decelerationRate="fast"
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ flexDirection: 'row', alignItems: 'stretch' }}
              >
                {officialEvents.map((event, index) => (
                  <Pressable
                    key={event.id || event.event_name || index}
                    onPress={() => openOfficialEvent(event)}
                    style={{ width: 225, marginRight: 10, borderRadius: 12, overflow: 'hidden', backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}
                  >
                    {event.poster_url ? (
                      <Image source={{ uri: event.poster_url }} style={{ width: '100%', height: 112.5 }} resizeMode="cover" />
                    ) : (
                      <View style={{ width: '100%', height: 112.5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#21183D' }}>
                        <Text style={{ color: '#D6A84F', fontSize: 26 }}>🏆</Text>
                        <Text style={{ color: C.muted, fontSize: 10 }}>EVENT POSTER</Text>
                      </View>
                    )}
                    <Text numberOfLines={1} style={{ color: C.text, fontSize: 12, fontWeight: '900', padding: 9 }}>
                      {event.event_name || event.name || 'TALKZY EVENT'}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <Text style={{ color: C.muted, fontSize: 10, marginTop: 10, textAlign: 'center' }}>Select an event to view its front page</Text>
          </View>
        </View>
      </Modal>

     {/* MIC EMOJI PICKER */}
<Modal visible={showMicEmojiPicker && isOnMic} transparent animationType="fade" onRequestClose={() => setShowMicEmojiPicker(false)}>
  <Pressable onPress={() => setShowMicEmojiPicker(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end', padding: 14 }}>
    <Pressable onPress={() => {}} style={{ backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 20, padding: 14, marginBottom: Platform.OS === 'android' ? 24 : 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <Text style={{ color: C.text, fontSize: 15, fontWeight: '900' }}>Mic Reactions</Text>
        <TouchableOpacity onPress={() => setShowMicEmojiPicker(false)}><Text style={{ color: C.muted, fontSize: 20 }}>×</Text></TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {[["Welcome","👋"],["Happy","😊"],["Thanks","🙏"],["Gosh","😲"],["Wronged","😞"],["Nausea","🤢"],["Left kiss","😘","left"],["Right kiss","😘","right"],["Money face","🤑"],["Party","🥳"],["Fear","😨"],["Silence","🤫"],["Like","👍"],["Cry","😭"],["Naughty","😜"],["Sweat","😓"],["LOL","😂"],["Cool","😎"],["Angry","😡"]].map(([label, emoji, direction]) => (
          <TouchableOpacity key={label} onPress={() => sendRoomReaction({ label, emoji, direction })} style={{ width: '19%', minHeight: 62, alignItems: 'center', justifyContent: 'center', marginBottom: 7, backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line }}>
            <MicReactionSticker emoji={emoji} size={42} direction={direction} />
            <Text numberOfLines={1} style={{ color: C.muted, fontSize: 8, marginTop: 3 }}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </Pressable>
  </Pressable>
</Modal>

{/* ROOM CHAT COMPOSER — native modal layer stays above the room and follows the keyboard. */}
<Modal
  visible={showRoomChatComposer}
  transparent
  statusBarTranslucent
  animationType="none"
  onShow={() => {
    // The native Modal is now visible and focusable. Request keyboard focus
    // immediately instead of adding an artificial delay on Android.
    roomChatInputRef.current?.focus();
  }}
  onRequestClose={() => {
    Keyboard.dismiss();
    setShowRoomChatComposer(false);
    setShowRoomChatActionMenu(false);
  }}
>
  <KeyboardAvoidingView
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.16)' }}
  >
    <View style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: Platform.OS === 'android' ? 8 : 12, maxHeight: '58%' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 26, paddingLeft: 17, paddingRight: 7, minHeight: 50, borderWidth: 1, borderColor: '#E5E7EB' }}>
        <TextInput
          ref={roomChatInputRef}
          autoFocus={false}
          showSoftInputOnFocus
          value={roomChatText}
          onChangeText={setRoomChatText}
          placeholder={isRoomTourist && !touristsSendText ? 'Tourist chat disabled' : 'Write a message...'}
          placeholderTextColor="#8A929B"
          onSubmitEditing={sendRoomChatMessage}
          editable={!(isRoomTourist && !touristsSendText)}
          returnKeyType="send"
          blurOnSubmit={false}
          style={{ color: '#17212B', fontSize: 14, padding: 0, flex: 1, height: 48 }}
        />
        {roomChatText.trim().length > 0 ? (
          <TouchableOpacity onPress={sendRoomChatMessage} disabled={isRoomTourist && !touristsSendText} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', opacity: isRoomTourist && !touristsSendText ? 0.4 : 1 }} accessibilityRole="button" accessibilityLabel="Send message">
            <Text style={{ fontSize: 22, color: '#168DB5', fontWeight: '900' }}>➤</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={sendRoomImage} disabled={isRoomTourist && !touristsSendPic} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', opacity: isRoomTourist && !touristsSendPic ? 0.35 : 1 }} accessibilityRole="button" accessibilityLabel="Attach image">
            <Text style={{ fontSize: 21, color: '#53616D' }}>▧</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  </KeyboardAvoidingView>
</Modal>

{/* ROOM BOTTOM CONTROLS — centered left controls with fixed right actions */}
<View
  style={{
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: 'rgba(4,19,32,0.96)',
    paddingHorizontal: 7,
    paddingTop: 4,
    paddingBottom: Platform.OS === 'android' ? 14 : 6
  }}
 >
  <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingRight: 8 }}>
  {/* CHAT ENTRY — centered in flexible left area. */}
  {!isOnMic ? (
    <TouchableOpacity
      onPress={() => { roomChatKeyboardShownRef.current = false; setIsRoomChatMinimized(false); setShowRoomChatActionMenu(false); setShowRoomChatComposer(true); }}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Write a room message"
      style={{ width: '100%', flexGrow: 1, flexShrink: 1, minWidth: 0, height: 36, borderRadius: 18, marginRight: 0, paddingHorizontal: 12, backgroundColor: '#0B2B43', alignItems: 'center', flexDirection: 'row', borderWidth: 1.2, borderColor: '#3D9BB8' }}
    >
      <Text style={{ fontSize: 15, marginRight: 8 }}>💬</Text>
      <Text numberOfLines={1} style={{ color: '#B9DCEB', fontSize: 11, flexShrink: 1 }}>Write a message...</Text>
    </TouchableOpacity>
  ) : (
    <TouchableOpacity
      onPress={() => { roomChatKeyboardShownRef.current = false; setIsRoomChatMinimized(false); setShowRoomChatActionMenu(false); setShowRoomChatComposer(true); }}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Open room chat composer"
      style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#0B2B43', borderWidth: 1.2, borderColor: '#3D9BB8', alignItems: 'center', justifyContent: 'center', marginRight: 2, shadowColor: '#2CB8DF', shadowOpacity: 0.24, shadowRadius: 5, elevation: 4 }}
    >
      <Text style={{ fontSize: 15 }}>💬</Text>
    </TouchableOpacity>
  )}

  {/* MIC - MUTE / UNMUTE WHILE REMAINING ON SEAT */}
{isOnMic && (
  <TouchableOpacity
    onPress={async () => {
      const nextMuted = !isMicMuted;
      const previousMuted = isMicMuted;
      const roomId = selectedRoom.id;
      const userId = session?.user?.id;
      const actionVersion = ++micSeatActionVersionRef.current;
      const isCurrentRoomAction = () =>
        actionVersion === micSeatActionVersionRef.current &&
        activeAuthUserIdRef.current === userId &&
        roomChatActiveRoomIdRef.current === roomId;

      // Immediate visual response while the server saves the mute state.
      if (roomChatActiveRoomIdRef.current !== roomId) return;
      beginMicSeatAction();
      ++micSeatLoadVersionRef.current;
      setIsMicMuted(nextMuted);
      setMicSeats(current => current.map(item =>
        item.user_id === userId
          ? { ...item, is_muted: nextMuted }
          : item
      ));

      try {
        const result = await api(
          `/api/rooms/${roomId}/mic-seats/mute`,
          {
            method: 'PATCH',
            body: JSON.stringify({ isMuted: nextMuted })
          }
        );

        if (!isCurrentRoomAction()) return;
        if (result?.seat) {
          setMicSeats(current => current.map(item =>
            item.user_id === userId
              ? { ...item, is_muted: !!result.seat.is_muted }
              : item
          ));
          setIsMicMuted(!!result.seat.is_muted);
        }
      } catch (error) {
        if (!isCurrentRoomAction()) return;
        setIsMicMuted(previousMuted);
        setMicSeats(current => current.map(item =>
          item.user_id === userId
            ? { ...item, is_muted: previousMuted }
            : item
        ));
        await loadRoomMicSeats(roomId);
        if (isCurrentRoomAction()) Alert.alert(
          'Microphone',
          error.message || 'Could not change mute status.'
        );
      } finally {
        endMicSeatAction();
      }
    }}
    style={{
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#0B2B43',
      borderWidth: 1.2,
      borderColor: '#3D9BB8',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#2CB8DF',
      shadowOpacity: 0.24,
      shadowRadius: 5,
      elevation: 4
    }}
  >
    <Image
  source={isMicMuted ? MIC_OFF_ICON : MIC_ON_ICON}
  style={{
    width: 15,
    height: 15,
    resizeMode: 'contain'
  }}
/>
  </TouchableOpacity>
)}

  {/* MIC EMOJI REACTIONS — visible only while seated on mic */}
{isOnMic && (
  <TouchableOpacity onPress={() => setShowMicEmojiPicker(true)} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#0B2B43', borderWidth: 1.2, borderColor: '#3D9BB8', alignItems: 'center', justifyContent: 'center', marginRight: 2, shadowColor: '#2CB8DF', shadowOpacity: 0.24, shadowRadius: 5, elevation: 4 }}>
    <Text style={{ fontSize: 15 }}>😊</Text>
  </TouchableOpacity>
)}

  </View>
  <View style={{ width: 148, flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
  {/* SPEAKER */}
  <TouchableOpacity
    onPress={() => setIsRoomSpeakerOn(!isRoomSpeakerOn)}
    style={{
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#0B2B43',
      borderWidth: 1.2,
      borderColor: '#3D9BB8',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#2CB8DF',
      shadowOpacity: 0.24,
      shadowRadius: 5,
      elevation: 4
    }}
  >
    <Text style={{ fontSize: 15 }}>
      {isRoomSpeakerOn ? '🔊' : '🔇'}
    </Text>
  </TouchableOpacity>

  {/* BELL - OPEN ROOM MESSAGE OPTIONS */}
  <TouchableOpacity
    onPress={() => setShowRoomMessageMenu(true)}
    style={{
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#0B2B43',
      borderWidth: 1.2,
      borderColor: '#3D9BB8',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#2CB8DF',
      shadowOpacity: 0.24,
      shadowRadius: 5,
      elevation: 4
    }}
  >
    <Text style={{ fontSize: 15 }}>🔔</Text>
  </TouchableOpacity>

  {/* FOUR-SQUARE TOOLS */}
  <TouchableOpacity
    onPress={() => {
      setShowRoomTools(!showRoomTools);
      setShowRoomGiftPanel(false);
    }}
    style={{
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#0B2B43',
      borderWidth: 1.2,
      borderColor: '#3D9BB8',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#2CB8DF',
      shadowOpacity: 0.24,
      shadowRadius: 5,
      elevation: 4
    }}
  >
    <Text style={{ fontSize: 15 }}>⊞</Text>
  </TouchableOpacity>

  {/* GIFT — horizontal chat bar shortcut */}
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel="Open gifts"
    onPress={() => {
      setShowRoomTools(false);
      
      setShowRoomGamePanel(false);
      setShowRocketPanel(false);
      setShowHotEventsPopup(false);
      setShowRoomGiftPanel(value => !value);
    }}
    style={{
      width: 36,
      height: 36,
      borderRadius: 18,
      marginLeft: 0,
      backgroundColor: '#0B2B43',
      borderWidth: 1.2,
      borderColor: '#75DDF2',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#2CB8DF',
      shadowOpacity: 0.28,
      shadowRadius: 5,
      elevation: 4
    }}
  >
    <Animated.View style={{ transform: [
      { rotate: giftShortcutShake.interpolate({ inputRange: [-1, 1], outputRange: ['-11deg', '11deg'] }) },
      { scale: giftShortcutShake.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.04, 1.12, 1.04] }) }
    ] }}>
      <Text style={{ fontSize: 18, lineHeight: 21 }}>🎁</Text>
    </Animated.View>
  </TouchableOpacity>
  </View>


</View>
        
            
  

      {/* POWER MENU */}
      {showRoomMenu && (
        <View
          style={{
            position: 'absolute',
            top: 75,
            right: 12,
            zIndex: 100,
            elevation: 10,
            backgroundColor: C.card,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 12,
            width: 150,
            overflow: 'hidden'
          }}
        >

          {/* MINIMIZE */}
          <TouchableOpacity
            style={{
              padding: 14,
              borderBottomWidth: 1,
              borderBottomColor: C.line
            }}
            onPress={() => {
  setShowRoomMenu(false);
  setShowRoomTools(false);
  setShowRoomGiftPanel(false);
  setShowRoomThemeMenu(false);
  setIsRoomMinimized(true);
  setScreen('main');
}}
          >
            <Text style={{ color: C.text, fontSize: 15 }}>
              Minimize
            </Text>
          </TouchableOpacity>

          {/* EXIT */}
          <TouchableOpacity
            activeOpacity={0.65}
            accessibilityRole="button"
            onPress={exitCurrentRoom}
            style={{
              padding: 16,
              minHeight: 50,
              justifyContent: 'center',
              backgroundColor: 'transparent'
            }}
          >
            <Text style={{ color: '#FF5B5B', fontSize: 15, fontWeight: '700' }}>
              Exit Room
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ROOM TYPE / MICROPHONE LAYOUT POPUP */}
      <Modal visible={showMicCountPicker} transparent animationType="fade" onRequestClose={() => setShowMicCountPicker(false)}>
        <View style={{ flex:1, backgroundColor:'rgba(0,0,0,0.72)', justifyContent:'center', alignItems:'center', padding:16 }}>
          <View style={{ width:'100%', maxHeight:'88%', backgroundColor:C.card, borderRadius:18, borderWidth:1, borderColor:C.line, padding:16 }}>
            <Text style={{ color:C.text, fontSize:19, fontWeight:'bold', textAlign:'center' }}>{roomIsLocked ? '🔒 Locked Room' : '🌐 Public Room'}</Text>
            <Text style={{ color:C.muted, fontSize:12, textAlign:'center', marginTop:5, marginBottom:14 }}>{selectedRoom?.owner_id === session?.user?.id ? 'Choose the microphone count and arrangement.' : 'Current microphone arrangement'}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {Object.entries(MIC_LAYOUTS).map(([layoutKey, layout]) => {
                const selected = micLayout === layoutKey;
                const canChange = selectedRoom?.owner_id === session?.user?.id;
                return (
                  <TouchableOpacity key={layoutKey} disabled={!canChange} onPress={async () => {
                    try {
                      const result = await api(`/api/rooms/${selectedRoom.id}/mic-count`, { method:'PATCH', body:JSON.stringify({ micCount:layout.count, micLayout:layoutKey }) });
                      setMicCount(result.micCount || layout.count); setMicLayout(result.micLayout || layoutKey);
                      await loadRoomMicSeats(selectedRoom.id);
                    } catch(error) { Alert.alert('Room Layout', error.message || 'Could not change microphone layout.'); }
                  }} style={{ padding:10, marginBottom:9, borderRadius:12, borderWidth:1.5, borderColor:selected ? C.accent : C.line, backgroundColor:selected ? C.panel2 : 'transparent', opacity:canChange ? 1 : 0.9 }}>
                    <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                      <Text style={{ color:C.text, fontSize:13, fontWeight:'bold' }}>{layout.label}</Text>
                      <Text style={{ color:selected ? C.accent : C.muted, fontSize:11, fontWeight:'bold' }}>{selected ? '✓ Selected' : (canChange ? 'Select' : '')}</Text>
                    </View>
                    {layout.rows.map((previewRow,rowIndex) => {
                      const previewCoupleRow = rowIndex === 0 && previewRow.length === 2;
                      return <View key={rowIndex} style={{ flexDirection:'row', justifyContent:'center', alignSelf:'center', width:previewCoupleRow ? 44 : '100%', marginBottom:4 }}>
                        {previewRow.map(seat => <View key={seat} style={{ width:19, height:19, borderRadius:10, borderWidth:1, borderColor:selected ? C.accent : C.muted, backgroundColor:selected ? C.accent : C.panel2, alignItems:'center', justifyContent:'center', marginHorizontal:previewCoupleRow ? 1 : 3 }}><Text style={{ color:'#FFFFFF', fontSize:8 }}>{seat}</Text></View>)}
                      </View>;
                    })}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <Text style={{ color:C.muted, fontSize:11, textAlign:'center', marginTop:8 }}>Seats above the selected limit are removed automatically. Only the room owner can change this setting.</Text>
            <TouchableOpacity onPress={() => setShowMicCountPicker(false)} style={{ marginTop:12, padding:12, borderRadius:10, backgroundColor:C.panel2, alignItems:'center' }}><Text style={{ color:C.text, fontWeight:'bold' }}>Close</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* BELL: ROOM MESSAGES AND FRIENDS */}
      <Modal visible={showRoomMessageMenu} transparent animationType="slide" onRequestClose={() => {
        if (selectedRoomChatUser) setSelectedRoomChatUser(null);
        else if (showRoomSystemNotifications) setShowRoomSystemNotifications(false);
        else if (showRoomOfficialNotifications) setShowRoomOfficialNotifications(false);
        else setShowRoomMessageMenu(false);
      }}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => { setShowRoomMessageMenu(false); setSelectedRoomChatUser(null); setShowRoomSystemNotifications(false); setShowRoomOfficialNotifications(false); setRoomChatDraft(''); }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <View style={{ height: selectedRoomChatUser || showRoomSystemNotifications || showRoomOfficialNotifications ? '100%' : '84%', backgroundColor: selectedRoomChatUser || showRoomSystemNotifications || showRoomOfficialNotifications ? '#FFFFFF' : '#191919', borderTopLeftRadius: selectedRoomChatUser || showRoomSystemNotifications || showRoomOfficialNotifications ? 0 : 18, borderTopRightRadius: selectedRoomChatUser || showRoomSystemNotifications || showRoomOfficialNotifications ? 0 : 18, overflow: 'hidden' }}>
            {!selectedRoomChatUser && !showRoomSystemNotifications && !showRoomOfficialNotifications ? (
              <>
                <View style={{ flexDirection: 'row', height: 72, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: '#292929' }}>
                  {['Message', 'Friends'].map(tab => {
                    const active = messageTab === tab;
                    return (
                      <TouchableOpacity key={tab} onPress={() => setMessageTab(tab)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderBottomWidth: active ? 3 : 0, borderBottomColor: '#3987FF' }}>
                        <Text style={{ color: active ? '#FFFFFF' : '#A5A5A5', fontSize: 16, fontWeight: active ? '900' : '600' }}>{tab === 'Friends' ? 'Friend' : tab}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 30 }}>
                  {messageTab === 'Message' ? (
                    <>
                      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 22 }}>
                        <TouchableOpacity onPress={() => setShowRoomOfficialNotifications(true)} activeOpacity={0.82} style={{ flex: 1, minHeight: 82, borderRadius: 14, backgroundColor: '#252A3B', padding: 12, flexDirection: 'row', alignItems: 'center' }}>
                          <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: '#7659F5', alignItems: 'center', justifyContent: 'center', marginRight: 9 }}>
                            <Text style={{ color: '#FFFFFF', fontSize: 23, fontWeight: '900' }}>S</Text>
                          </View>
                          <Text style={{ color: '#E6E7EC', fontSize: 13, lineHeight: 17, fontWeight: '800', flex: 1 }}>Official{"\n"}Notification</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => Alert.alert('Help and Support', 'Help and Support')} activeOpacity={0.82} style={{ flex: 1, minHeight: 82, borderRadius: 14, backgroundColor: '#292315', padding: 12, flexDirection: 'row', alignItems: 'center' }}>
                          <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: '#FFA51E', alignItems: 'center', justifyContent: 'center', marginRight: 9 }}>
                            <Text style={{ color: '#FFFFFF', fontSize: 25, fontWeight: '900' }}>?</Text>
                          </View>
                          <Text style={{ color: '#E6E2D9', fontSize: 13, lineHeight: 17, fontWeight: '800', flex: 1 }}>Help and{"\n"}support</Text>
                        </TouchableOpacity>
                      </View>
                      <TouchableOpacity onPress={() => setShowRoomSystemNotifications(true)} activeOpacity={0.78} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, marginBottom: 8 }}>
                        <View style={{ width: 54, height: 54, borderRadius: 17, backgroundColor: '#2189F6', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
                          <Text style={{ color: '#FFFFFF', fontSize: 29 }}>🔔</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: '#F2F2F2', fontSize: 16, fontWeight: '900' }}>System Notification</Text>
                          <Text numberOfLines={1} style={{ color: '#A6A6A6', fontSize: 13, marginTop: 7 }}>{systemNotifications[0]?.body || 'Your TALKZY system notifications will appear here.'}</Text>
                        </View>
                        <Text style={{ color: '#8D8D8D', fontSize: 12, marginLeft: 8 }}>{systemNotifications[0]?.created_at ? new Date(systemNotifications[0].created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</Text>
                      </TouchableOpacity>
                      {(() => {
                        const userId = session?.user?.id;
                        const conversations = Object.values(directMessages.reduce((groups, message) => {
                          const personId = message.sender_id === userId ? message.recipient_id : message.sender_id;
                          if (!personId) return groups;
                          if (!groups[personId]) groups[personId] = { user: message.otherUser, latest: message, unread: 0 };
                          if (!message.read_at && message.recipient_id === userId) groups[personId].unread += 1;
                          return groups;
                        }, {}));
                        return conversations.map((conversation, index) => (
                          <TouchableOpacity key={conversation.latest.id || index} onPress={() => setSelectedRoomChatUser({ ...(conversation.user || {}), id: conversation.latest.sender_id === userId ? conversation.latest.recipient_id : conversation.latest.sender_id })} activeOpacity={0.75} style={{ minHeight: 84, flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: '#292929' }}>
                            {conversation.user?.avatar_url ? <Image source={{ uri: conversation.user.avatar_url }} style={{ width: 54, height: 54, borderRadius: 27, marginRight: 14 }} /> : <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: '#343434', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}><Text style={{ color: '#FFFFFF', fontSize: 22 }}>👤</Text></View>}
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text numberOfLines={1} style={{ color: '#F0F0F0', fontSize: 16, fontWeight: '900' }}>{conversation.user?.display_name || 'TALKZY User'}</Text>
                              <Text numberOfLines={1} style={{ color: '#A0A0A0', fontSize: 13, marginTop: 7 }}>{conversation.latest.body || ''}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                              <Text style={{ color: '#888888', fontSize: 11 }}>{conversation.latest.created_at ? new Date(conversation.latest.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</Text>
                              {conversation.unread > 0 ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF4D5A', marginTop: 10 }} /> : null}
                            </View>
                          </TouchableOpacity>
                        ));
                      })()}
                      {!directMessages.length && !messageCenterLoading ? <View style={{ alignItems: 'center', paddingVertical: 28 }}><Text style={{ color: '#A0A0A0', fontSize: 13 }}>No conversations yet.</Text></View> : null}
                    </>
                  ) : (
                    <>
                      <TouchableOpacity onPress={() => Alert.alert('New Friend', 'Friend requests')} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, marginBottom: 6 }}>
                        <Text style={{ color: '#F2F2F2', fontSize: 16, fontWeight: '700', flex: 1 }}>New Friend</Text>
                        <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
                      </TouchableOpacity>
                      {friendRequests.filter(item => item.status === 'pending').map(item => (
                        <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 0.5, borderBottomColor: '#292929' }}>
                          {item.otherUser?.avatar_url ? <Image source={{ uri: item.otherUser.avatar_url }} style={{ width: 46, height: 46, borderRadius: 23, marginRight: 12 }} /> : <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#343434', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ color: '#FFF' }}>👤</Text></View>}
                          <View style={{ flex: 1 }}><Text style={{ color: '#F2F2F2', fontWeight: '800' }}>{item.otherUser?.display_name || 'TALKZY User'}</Text><Text style={{ color: '#999999', fontSize: 11, marginTop: 3 }}>{item.direction === 'received' ? 'Sent you a friend request' : 'Friend request sent'}</Text></View>
                          {item.direction === 'received' ? <TouchableOpacity onPress={async () => { const { error } = await talkzyData.from('talkzy_friend_requests').update({ status: 'accepted' }).eq('id', item.id).eq('recipient_id', session?.user?.id); if (error) Alert.alert('Friend request', error.message); }} style={{ backgroundColor: '#3987FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9 }}><Text style={{ color: '#FFF', fontWeight: '800', fontSize: 11 }}>Accept</Text></TouchableOpacity> : null}
                        </View>
                      ))}
                      {messageFriends.map(item => (
                        <TouchableOpacity key={item.id} onPress={() => setSelectedRoomChatUser({ ...(item.profile || {}), id: item.friend_id })} activeOpacity={0.75} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 76, paddingVertical: 9, borderBottomWidth: 0.5, borderBottomColor: '#292929' }}>
                          {item.profile?.avatar_url ? <Image source={{ uri: item.profile.avatar_url }} style={{ width: 50, height: 50, borderRadius: 25, marginRight: 13 }} /> : <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: '#343434', alignItems: 'center', justifyContent: 'center', marginRight: 13 }}><Text style={{ color: '#FFF', fontSize: 20 }}>👤</Text></View>}
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap' }}>
                              <Text numberOfLines={1} style={{ color: '#F2F2F2', fontSize: 15, fontWeight: '800', flexShrink: 1 }}>{item.profile?.display_name || 'TALKZY User'}</Text>
                              {item.profile?.gender ? <Text style={{ color: String(item.profile.gender).toLowerCase() === 'female' ? '#F18AB9' : String(item.profile.gender).toLowerCase() === 'male' ? '#55AFFF' : '#A0A0A0', fontSize: 14, fontWeight: '900', marginLeft: 5 }}>{String(item.profile.gender).toLowerCase() === 'female' ? '♀' : String(item.profile.gender).toLowerCase() === 'male' ? '♂' : ''}</Text> : null}
                            </View>
                            <Text style={{ color: '#999999', fontSize: 12, marginTop: 4 }}>ID: {item.profile?.talkzy_id || '—'}</Text>
                          </View>
                          <TouchableOpacity onPress={() => setSelectedRoomChatUser({ ...(item.profile || {}), id: item.friend_id })} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#F2E9FF', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#A64BE8', fontSize: 21 }}>➤</Text></TouchableOpacity>
                        </TouchableOpacity>
                      ))}
                      {!messageFriends.length && !friendRequests.some(item => item.status === 'pending') ? <Text style={{ color: '#999999', textAlign: 'center', paddingVertical: 28 }}>No friends to show.</Text> : null}
                    </>
                  )}
                </ScrollView>
              </>
            ) : selectedRoomChatUser ? (
              <>
                <View style={{ height: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#EEEEEE' }}>
                  <TouchableOpacity onPress={() => setSelectedRoomChatUser(null)} style={{ paddingRight: 14, paddingVertical: 8 }}>
                    <HtmlCssIcon name="back" size={22} color="#F7D98B" />
                  </TouchableOpacity>
                  {selectedRoomChatUser.avatar_url ? <Image source={{ uri: selectedRoomChatUser.avatar_url }} style={{ width: 42, height: 42, borderRadius: 21, marginRight: 12 }} /> : <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#E9E9E9', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ color: '#777777', fontSize: 19 }}>👤</Text></View>}
                  <Text numberOfLines={1} style={{ color: '#171717', fontSize: 17, fontWeight: '800', flex: 1 }}>{selectedRoomChatUser.display_name || 'TALKZY User'}</Text>
                </View>
                <ScrollView
                  ref={undefined}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 22, flexGrow: 1, backgroundColor: '#FFFFFF' }}
                >
                  {(() => {
                    const messages = directMessages.filter(item => (item.sender_id === session?.user?.id ? item.recipient_id : item.sender_id) === selectedRoomChatUser.id).slice().reverse();
                    let previousDay = '';
                    return messages.map((item, index) => {
                      const mine = item.sender_id === session?.user?.id;
                      const day = item.created_at ? new Date(item.created_at).toLocaleDateString() : '';
                      const showDay = day && day !== previousDay;
                      previousDay = day || previousDay;
                      return (
                        <React.Fragment key={item.id || index}>
                          {showDay ? <Text style={{ color: '#A7A7A7', fontSize: 13, textAlign: 'center', marginTop: index === 0 ? 18 : 28, marginBottom: 24 }}>{item.created_at ? new Date(item.created_at).toLocaleString([], { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}</Text> : null}
                          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'flex-start', justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom: 20 }}>
                            {!mine ? (
                              selectedRoomChatUser.avatar_url ? <Image source={{ uri: selectedRoomChatUser.avatar_url }} style={{ width: 44, height: 44, borderRadius: 22, marginRight: 10 }} /> : <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#E9E9E9', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}><Text>👤</Text></View>
                            ) : null}
                            <View style={{ maxWidth: '72%', minHeight: 44, justifyContent: 'center', borderWidth: mine ? 0 : 1, borderColor: '#E2E2E2', backgroundColor: mine ? '#E6EEFF' : '#FFFFFF', borderRadius: 7, paddingHorizontal: 14, paddingVertical: 10 }}>
                              <Text style={{ color: '#171717', fontSize: 16, lineHeight: 22 }}>{item.body}</Text>
                            </View>
                            {mine ? (
                              session?.user?.user_metadata?.avatar_url ? <Image source={{ uri: session.user.user_metadata.avatar_url }} style={{ width: 44, height: 44, borderRadius: 22, marginLeft: 10 }} /> : <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#E9E9E9', alignItems: 'center', justifyContent: 'center', marginLeft: 10 }}><Text>👤</Text></View>
                            ) : null}
                          </View>
                        </React.Fragment>
                      );
                    });
                  })()}
                </ScrollView>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
                  <View style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#EEEEEE', backgroundColor: '#FFFFFF' }}>
                    <TouchableOpacity onPress={() => Alert.alert('Voice message', 'Voice messages are not available yet.')} style={{ width: 34, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                      <Text style={{ color: '#20232A', fontSize: 23 }}>🎙</Text>
                    </TouchableOpacity>
                    <TextInput
                      value={roomChatDraft}
                      onChangeText={setRoomChatDraft}
                      placeholder=""
                      placeholderTextColor="#999999"
                      multiline
                      blurOnSubmit={false}
                      onSubmitEditing={async () => {
                        const body = roomChatDraft.trim();
                        if (!body || !session?.user?.id || !selectedRoomChatUser?.id || roomChatSending) return;
                        setRoomChatSending(true);
                        const { data, error } = await talkzyData.from('talkzy_direct_messages').insert({ sender_id: session.user.id, recipient_id: selectedRoomChatUser.id, body }).select('id,sender_id,recipient_id,body,created_at,read_at').single();
                        setRoomChatSending(false);
                        if (error) { Alert.alert('Message', error.message); return; }
                        setDirectMessages(current => [{ ...data, otherUser: selectedRoomChatUser, direction: 'sent' }, ...current]);
                        setRoomChatDraft('');
                      }}
                      style={{ flex: 1, maxHeight: 90, minHeight: 42, borderRadius: 24, backgroundColor: '#F4F5FA', paddingHorizontal: 15, paddingVertical: 9, color: '#222222', fontSize: 15 }}
                    />
                    <TouchableOpacity onPress={() => setRoomChatDraft(value => value + '😊')} style={{ width: 42, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#20232A', fontSize: 25 }}>☻</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={async () => {
                      const body = roomChatDraft.trim();
                      if (!body || !session?.user?.id || !selectedRoomChatUser?.id || roomChatSending) return;
                      setRoomChatSending(true);
                      const { data, error } = await talkzyData.from('talkzy_direct_messages').insert({ sender_id: session.user.id, recipient_id: selectedRoomChatUser.id, body }).select('id,sender_id,recipient_id,body,created_at,read_at').single();
                      setRoomChatSending(false);
                      if (error) { Alert.alert('Message', error.message); return; }
                      setDirectMessages(current => [{ ...data, otherUser: selectedRoomChatUser, direction: 'sent' }, ...current]);
                      setRoomChatDraft('');
                    }} style={{ width: 42, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#20232A', fontSize: 29, fontWeight: '300' }}>＋</Text>
                    </TouchableOpacity>
                  </View>
                </KeyboardAvoidingView>
              </>
            ) : showRoomSystemNotifications ? (
              <>
                <View style={{ height: 62, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: '#EEEEEE', backgroundColor: '#FFFFFF' }}>
                  <TouchableOpacity onPress={() => setShowRoomSystemNotifications(false)}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
                  <Text style={{ color: '#222222', fontSize: 17, fontWeight: '900' }}>System Notification</Text>
                </View>
                <ScrollView style={{ backgroundColor: '#FFFFFF' }} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
                  {systemNotifications.map(item => (
                    <View key={item.id} style={{ marginBottom: 12 }}>
                      <Text style={{ color: '#A0A0A0', fontSize: 11, textAlign: 'center', marginBottom: 8 }}>{item.created_at ? new Date(item.created_at).toLocaleString() : ''}</Text>
                      <View style={{ backgroundColor: '#F2F2F2', borderRadius: 18, padding: 15 }}>
                        <Text style={{ color: '#292929', fontSize: 14, fontWeight: '900' }}>{item.title || 'TALKZY System'}</Text>
                        <Text style={{ color: '#686868', fontSize: 13, lineHeight: 19, marginTop: 8 }}>{item.body}</Text>
                        <TouchableOpacity onPress={async () => {
                          const { error } = await talkzyData.from('talkzy_user_notifications').update({ is_read: true }).eq('id', item.id).eq('user_id', session?.user?.id);
                          if (error) Alert.alert('Notification', error.message);
                        }} style={{ borderTopWidth: 1, borderTopColor: '#E2E2E2', marginTop: 12, paddingTop: 11, flexDirection: 'row', justifyContent: 'space-between' }}>
                          <Text style={{ color: '#686868', fontSize: 13 }}>View Now</Text><HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                  {!systemNotifications.length ? <Text style={{ color: '#777777', textAlign: 'center', padding: 28 }}>No notifications yet.</Text> : null}
                </ScrollView>
              </>
            ) : (
              <>
                <View style={{ height: 62, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: '#EEEEEE', backgroundColor: '#FFFFFF' }}>
                  <TouchableOpacity onPress={() => setShowRoomOfficialNotifications(false)}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
                  <Text style={{ color: '#222222', fontSize: 17, fontWeight: '900' }}>Official Notification</Text>
                </View>
                <ScrollView style={{ backgroundColor: '#FFFFFF' }} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
                  {officialAnnouncements.map(item => (
                    <View key={item.id} style={{ padding: 14, borderRadius: 14, backgroundColor: '#F2F2F2', marginBottom: 11 }}>
                      <Text style={{ color: '#292929', fontWeight: '900', fontSize: 14 }}>{item.title}</Text>
                      <Text style={{ color: '#686868', fontSize: 13, lineHeight: 19, marginTop: 7 }}>{item.body}</Text>
                      <Text style={{ color: '#999999', fontSize: 10, marginTop: 8 }}>{item.published_at || item.created_at ? new Date(item.published_at || item.created_at).toLocaleString() : ''}</Text>
                    </View>
                  ))}
                  {!officialAnnouncements.length ? <Text style={{ color: '#777777', textAlign: 'center', padding: 28 }}>No official notifications yet.</Text> : null}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* LIVE ROOM USERS LIST */}
      <Modal visible={showRoomUsers} transparent animationType="slide" onRequestClose={() => setShowRoomUsers(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '78%', minHeight: '42%', backgroundColor: C.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, paddingTop: 17, paddingBottom: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontSize: 18, fontWeight: '900' }}>People in this room</Text>
                <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{roomPresence.length} currently online</Text>
              </View>
              <TouchableOpacity onPress={() => loadRoomPresence(selectedRoom?.id, true)} style={{ paddingHorizontal: 10, paddingVertical: 7, marginRight: 7, borderRadius: 9, backgroundColor: C.panel2 }}>
                <Text style={{ color: C.accent, fontSize: 11, fontWeight: '800' }}>Refresh</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowRoomUsers(false)} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: C.text, fontSize: 19 }}>×</Text>
              </TouchableOpacity>
            </View>
            {roomPresenceLoading ? (
              <Text style={{ color: C.muted, textAlign: 'center', padding: 24 }}>Loading room users…</Text>
            ) : roomPresence.length === 0 ? (
              <Text style={{ color: C.muted, textAlign: 'center', padding: 24 }}>No active users found.</Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {roomPresence.map((person) => (
                  <View key={person.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line }}>
                    <View style={{ width: 25, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: 7 }}>
                      <Text style={{ fontSize: 17 }}>
                        {person.presence_role === 'owner' ? '👑' : person.presence_role === 'admin' ? '🛡️' : person.presence_role === 'tourist' ? '🌐' : '👤'}
                      </Text>
                    </View>
                    {person.avatar_url ? (
                      <Image source={{ uri: person.avatar_url }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.line }} />
                    ) : (
                      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: C.text, fontSize: 17, fontWeight: '900' }}>{(person.display_name || 'U').slice(0, 1).toUpperCase()}</Text>
                      </View>
                    )}
                    <View style={{ flex: 1, marginLeft: 11 }}>
                      <Text style={{ color: C.text, fontSize: 13, fontWeight: '900' }} numberOfLines={1}>{person.display_name || 'TALKZY User'}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, minHeight: 18 }}>
                        <Text style={{ color: C.muted, fontSize: 10 }}>Level: {person.level || 'Not assigned'}</Text>
                        {/* Reserved inline space for future profile badges */}
                        <View style={{ flex: 1, minHeight: 18, marginLeft: 8 }} />
                      </View>
                    </View>
                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#35C987', marginLeft: 6 }} />
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

    </View>
  );
                 }

  // =========================================
  // ROOM: SETTINGS SCREEN
  // =========================================

  function renderRoomSettings() {
    if (!selectedRoom) {
      return (
        <View style={{ flex: 1, backgroundColor: C.bg, padding: 18 }}>
          <Button title="Back to Rooms" onPress={() => setScreen('main')} />
        </View>
      );
    }



    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: '#10182A' }}>
          <TouchableOpacity onPress={returnFromRoomSettings} style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#202A40', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
            <HtmlCssIcon name="back" size={22} color="#F7D98B" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontSize: 20, fontWeight: '900' }}>Room Setting</Text>
            <Text style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>{roomSettingsAdminMode ? 'Moderate room chat without changing room membership' : 'Manage your room your way'}</Text>
          </View>
          <View style={{ backgroundColor: '#29234B', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20 }}>
            <Text style={{ color: '#C8BFFF', fontSize: 10, fontWeight: '900' }}>{roomSettingsAdminMode ? 'ADMIN' : 'OWNER'}</Text>
          </View>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 35 }} keyboardShouldPersistTaps="handled">
          <View style={{ borderRadius: 20, padding: 17, marginBottom: 17, backgroundColor: '#211D42', borderWidth: 1, borderColor: '#5546A1' }}>
            <Text style={{ color: '#C8BFFF', fontSize: 10, fontWeight: '900', letterSpacing: 1.5 }}>ROOM CONTROL CENTRE</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '900', marginTop: 7 }}>{roomSettingName || selectedRoom.room_name || selectedRoom.name || 'Your Room'}</Text>
            <Text style={{ color: '#B9B4D8', fontSize: 12, marginTop: 5 }}>{roomSettingsAdminMode ? 'Manage chat access for members and visitors in this room.' : 'Personalise details, manage members and control room access.'}</Text>
          </View>

          {!roomSettingsAdminMode && <>
          <RoomSettingCard icon="🏠" title="1. Room Information" subtitle="Update the identity and details of your room">
            <TouchableOpacity onPress={chooseRoomDp} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#26334A' }}>
              {roomSettingDp || selectedRoom.room_dp_url ? <Image source={{ uri: roomSettingDp || selectedRoom.room_dp_url }} style={{ width: 48, height: 48, borderRadius: 14, marginRight: 12 }} /> : <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: '#29344A', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ fontSize: 22 }}>📷</Text></View>}
              <View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '800', fontSize: 13 }}>Room DP</Text><Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>Change your room picture</Text></View>
              <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
            </TouchableOpacity>
            <View style={{ marginTop: 12 }}>
              <Text style={{ color: C.muted, fontSize: 11, fontWeight: '800', marginBottom: 6 }}>ROOM NAME</Text>
              <TextInput value={roomSettingName} onChangeText={setRoomSettingName} placeholder={selectedRoom.room_name || 'Enter room name'} placeholderTextColor="#71809A" style={{ color: C.text, backgroundColor: '#0B1221', borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }} />
            </View>
            <View style={{ marginTop: 12 }}>
              <Text style={{ color: C.muted, fontSize: 11, fontWeight: '800', marginBottom: 6 }}>ROOM ANNOUNCEMENT</Text>
              <TextInput value={roomSettingAnnouncement} onChangeText={setRoomSettingAnnouncement} multiline placeholder="Write an announcement for your room..." placeholderTextColor="#71809A" style={{ color: C.text, minHeight: 78, textAlignVertical: 'top', backgroundColor: '#0B1221', borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }} />
            </View>
            <TouchableOpacity onPress={() => { setRoomSettingsPassword(''); setShowRoomSettingsPasswordPopup(true); }} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingVertical: 13, borderTopWidth: 1, borderTopColor: '#26334A' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontSize: 13, fontWeight: '900' }}>Password</Text>
                <Text style={{ color: C.muted, fontSize: 11, marginTop: 4 }}>{roomSettingsType === 'locked' ? '🔒 Room is locked' : '🔓 Room is public'}</Text>
              </View>
              <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
            </TouchableOpacity>
          </RoomSettingCard>
          </>}

          <RoomSettingCard icon="🛡️" title={roomSettingsAdminMode ? "Room Chat Moderation" : "3. Room Management"} subtitle={roomSettingsAdminMode ? "Chat-ban or restore members and current visitors" : "Manage trusted people and room access"}>
            {!roomSettingsAdminMode && <RoomSettingRow icon="👑" title="Room Administrator List" hint="View and manage room administrators" onPress={() => loadRoomSettingsSubpage('admins')} />}
            {!roomSettingsAdminMode && <RoomSettingRow icon="🚫" title="Kick List" hint="View members removed from this room" onPress={() => loadRoomSettingsSubpage('kicklist')} />}
            <RoomSettingRow icon="👥" title={roomSettingsAdminMode ? "Manage Room Chat" : "Manage Room Members"} hint={roomSettingsAdminMode ? "Chat-ban or unban a member or visitor" : "Promote members or add administrators"} onPress={() => loadRoomSettingsSubpage('members')} />
          </RoomSettingCard>

          {!roomSettingsAdminMode && <RoomSettingCard icon="🎁" title="4. Room Rewards" subtitle="View your room coin earnings and manage room support" animateIcon>
            <RoomSettingRow icon="🪙" title="Room Coins" hint="View room coin earnings and weekly limits" onPress={() => { setRoomSettingsReturnScreen('roomSettings'); setRoomRewardsPage('coins'); setScreen('roomCoins'); }} />
            <RoomSettingRow icon="🌟" title="Room Support" hint="Manage room support rewards" onPress={() => { setRoomSettingsReturnScreen('roomSettings'); setRoomRewardsPage('support'); setScreen('roomSupport'); }} />
          </RoomSettingCard>}

          <RoomSettingCard icon="🎮" title="5. Tools Game Settings" subtitle="Choose who can start each normal room game">
            <TouchableOpacity key="Ludo" onPress={() => setRoomGamePermissionPopup("Ludo")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>Ludo</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["Ludo"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="Carrom" onPress={() => setRoomGamePermissionPopup("Carrom")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>Carrom</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["Carrom"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="Playcards – Breez" onPress={() => setRoomGamePermissionPopup("Playcards – Breez")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>Playcards-Breez</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["Playcards – Breez"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="UNO" onPress={() => setRoomGamePermissionPopup("UNO")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>UNO</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["UNO"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="Monster Crush" onPress={() => setRoomGamePermissionPopup("Monster Crush")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>Monster Crush</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["Monster Crush"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="Truth and Dare" onPress={() => setRoomGamePermissionPopup("Truth and Dare")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>Truth and Dare</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["Truth and Dare"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="Snakes and Ladders" onPress={() => setRoomGamePermissionPopup("Snakes and Ladders")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>Snakes and Ladders</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["Snakes and Ladders"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="Jackaroo" onPress={() => setRoomGamePermissionPopup("Jackaroo")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>Jackaroo</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["Jackaroo"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="Brainstorm" onPress={() => setRoomGamePermissionPopup("Brainstorm")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>Brainstorm</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["Brainstorm"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
            <TouchableOpacity key="29" onPress={() => setRoomGamePermissionPopup("29")} activeOpacity={0.82} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', flex: 1 }}>29</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: C.muted, fontSize: 10, marginRight: 8 }}>{roomGameStartPermissions["29"] === 'all_members' ? 'All Members' : 'Owner & Admins'}</Text>
                <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
              </View>
            </TouchableOpacity>
          </RoomSettingCard>

          {!roomSettingsAdminMode && <>
          <RoomSettingCard icon="🔐" title="5. Room Approval" subtitle="Choose what visitors are allowed to do">
            <RoomApprovalRow title="Tourists on mic" subtitle="Allow visitors to take a microphone seat" value={touristsOnMic} onChange={setTouristsOnMic} />
            <RoomApprovalRow title="Tourists send text" subtitle="Allow visitors to send chat messages" value={touristsSendText} onChange={setTouristsSendText} />
            <RoomApprovalRow title="Tourists send pic" subtitle="Allow visitors to share pictures in chat" value={touristsSendPic} onChange={setTouristsSendPic} />
          </RoomSettingCard>
          </>}
          {!roomSettingsAdminMode && <TouchableOpacity onPress={saveRoomSettings} disabled={roomSettingSaving} style={{ backgroundColor: '#7657F6', padding: 15, borderRadius: 14, alignItems: 'center', marginBottom: 14 }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{roomSettingSaving ? 'Saving...' : 'Save Room Settings'}</Text>
          </TouchableOpacity>}
        <Modal visible={!!roomGamePermissionPopup} transparent animationType="fade" onRequestClose={() => setRoomGamePermissionPopup(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', padding: 22 }}>
            <View style={{ backgroundColor: C.panel, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 5 }}>{roomGamePermissionPopup || 'Game'} Settings</Text>
              <Text style={{ color: C.muted, fontSize: 11, marginBottom: 16 }}>Who is allowed to start this game in your room?</Text>
              {[
                { value: 'all_members', label: 'All Members', detail: 'All current and future room members can start this game, even if the room has no members yet.' },
                { value: 'owner_admins_only', label: 'Room Owner and Admins Only', detail: 'Regular members cannot start this game.' }
              ].map(option => {
                const active = roomGameStartPermissions[roomGamePermissionPopup] === option.value;
                return <TouchableOpacity key={option.value} onPress={async () => {
                  const next = { ...roomGameStartPermissions, [roomGamePermissionPopup]: option.value };
                  try {
                    setRoomSettingSaving(true);
                    const saved = await api(`/api/rooms/${selectedRoom.id}/game-permissions`, { method: 'PUT', body: JSON.stringify({ gameStartPermissions: next }) });
                    setRoomGameStartPermissions(saved.game_start_permissions || next);
                    setRoomGamePermissionPopup(null);
                  } catch (error) {
                    Alert.alert('Game Settings', error.message || 'Could not save this game permission.');
                  } finally { setRoomSettingSaving(false); }
                }} style={{ borderWidth: 1.5, borderColor: active ? C.accent : C.line, backgroundColor: active ? 'rgba(147,102,255,0.16)' : C.bg, borderRadius: 13, padding: 13, marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ color: C.text, fontWeight: '900', flex: 1 }}>{option.label}</Text>
                    <Text style={{ color: active ? C.teal : C.muted, fontWeight: '900' }}>{active ? '✓' : '○'}</Text>
                  </View>
                  <Text style={{ color: C.muted, fontSize: 10, marginTop: 5 }}>{option.detail}</Text>
                </TouchableOpacity>;
              })}
              <TouchableOpacity onPress={() => setRoomGamePermissionPopup(null)} style={{ padding: 12, alignItems: 'center' }}><Text style={{ color: C.muted, fontWeight: '800' }}>Close</Text></TouchableOpacity>
            </View>
          </View>
        </Modal>
        <Modal visible={showRoomActivityComposer} transparent animationType="slide" onRequestClose={() => setShowRoomActivityComposer(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', padding: 18 }}>
            <View style={{ backgroundColor: C.panel, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.line }}>
              <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 12 }}>{roomActivityEditingId ? 'Edit Room Activity' : 'Create Room Activity'}</Text>
              <TextInput value={roomActivityTitle} onChangeText={setRoomActivityTitle} placeholder="Activity title" placeholderTextColor={C.muted} style={{ color: C.text, backgroundColor: C.bg, borderRadius: 11, padding: 12, marginBottom: 10 }} />
              <TextInput value={roomActivityStartsAt} onChangeText={setRoomActivityStartsAt} placeholder="Start date/time (YYYY-MM-DD HH:mm)" placeholderTextColor={C.muted} style={{ color: C.text, backgroundColor: C.bg, borderRadius: 11, padding: 12, marginBottom: 10 }} />
              <TextInput value={roomActivityEndsAt} onChangeText={setRoomActivityEndsAt} placeholder="End date/time (optional)" placeholderTextColor={C.muted} style={{ color: C.text, backgroundColor: C.bg, borderRadius: 11, padding: 12, marginBottom: 10 }} />
              <TextInput value={roomActivityDescription} onChangeText={setRoomActivityDescription} multiline placeholder="Description (optional)" placeholderTextColor={C.muted} style={{ color: C.text, backgroundColor: C.bg, borderRadius: 11, padding: 12, minHeight: 75, textAlignVertical: 'top', marginBottom: 10 }} />
              <TouchableOpacity onPress={chooseRoomActivityPoster} style={{ padding: 12, borderRadius: 11, backgroundColor: C.panel2, marginBottom: 12, alignItems: 'center' }}><Text style={{ color: C.text, fontWeight: '800' }}>{roomActivityPoster ? '✓ Poster selected · Change poster' : '＋ Choose activity poster'}</Text></TouchableOpacity>
              {roomActivityPoster && <Image source={{ uri: roomActivityPoster }} style={{ width: '100%', height: 120, borderRadius: 10, marginBottom: 12 }} resizeMode="cover" />}
              <TouchableOpacity onPress={createAndPublishRoomActivity} disabled={roomActivitySaving} style={{ backgroundColor: C.accent, padding: 13, borderRadius: 11, alignItems: 'center' }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{roomActivitySaving ? 'Saving...' : roomActivityEditingId ? 'Save Changes' : 'Publish Activity'}</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setShowRoomActivityComposer(false)} style={{ padding: 12, alignItems: 'center' }}><Text style={{ color: C.muted, fontWeight: '800' }}>Cancel</Text></TouchableOpacity>
            </View>
          </View>
        </Modal>
        <Modal visible={showRoomSettingsPasswordPopup} transparent animationType="fade" onRequestClose={() => { setShowRoomSettingsPasswordPopup(false); setRoomSettingsPassword(''); }}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', padding: 22 }}>
            <View style={{ backgroundColor: C.panel, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: C.gold }}>
              <Text style={{ color: C.text, fontSize: 20, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>Set Password</Text>
              <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center', marginBottom: 16 }}>Set a password to make this room private.</Text>
              <TextInput value={roomSettingsPassword} onChangeText={setRoomSettingsPassword} placeholder="Enter room password" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" autoCorrect={false} style={{ color: C.text, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, marginBottom: 18 }} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity activeOpacity={0.85} disabled={roomSettingSaving} onPress={() => updateRoomPasswordSetting('public')} style={{ flex: 1, minHeight: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, opacity: roomSettingSaving ? 0.5 : 1 }}>
                  <Text style={{ color: C.text, fontSize: 13, fontWeight: '900' }}>Unlock</Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} disabled={roomSettingSaving} onPress={() => updateRoomPasswordSetting('locked')} style={{ flex: 1, minHeight: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.accent, borderWidth: 1, borderColor: C.gold, opacity: roomSettingSaving ? 0.5 : 1 }}>
                  <Text style={{ color: '#17120A', fontSize: 13, fontWeight: '900' }}>{roomSettingSaving ? 'Saving...' : 'Lock'}</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity onPress={() => { setShowRoomSettingsPasswordPopup(false); setRoomSettingsPassword(''); }} disabled={roomSettingSaving} style={{ padding: 12, alignItems: 'center', marginTop: 4 }}>
                <Text style={{ color: C.muted, fontWeight: '800' }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
        <Modal visible={!!roomSettingsSubpage} transparent animationType="slide" onRequestClose={() => setRoomSettingsSubpage(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'flex-end' }}>
            <View style={{ height: '78%', backgroundColor: C.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                <TouchableOpacity onPress={() => setRoomSettingsSubpage(null)} style={{ padding: 8, marginRight: 8 }}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
                <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', flex: 1 }}>{roomSettingsSubpage === 'admins' ? 'Room Administrator List' : roomSettingsSubpage === 'kicklist' ? 'Kick List' : (roomSettingsAdminMode ? 'Room Chat Moderation' : 'Room Members')}</Text>
              </View>
              <ScrollView>
                {(roomSettingsSubpage === 'admins' ? roomSettingAdmins : roomSettingsSubpage === 'kicklist' ? roomSettingKicked : roomSettingMembers).map(item => (
                  <View key={item.user_id} style={{ flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderColor: C.line }}>
                    {item.avatar_url ? <Image source={{ uri: item.avatar_url }} style={{ width: 42, height: 42, borderRadius: 21, marginRight: 10 }} /> : <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.panel2, marginRight: 10, alignItems: 'center', justifyContent: 'center' }}><Text>👤</Text></View>}
                    <View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '800' }}>{item.display_name || 'TALKZY User'}</Text><Text style={{ color: C.muted, fontSize: 11 }}>TALKZY ID: {item.talkzy_id || '—'} · {item.is_visitor ? 'VISITOR' : 'MEMBER'}{item.is_chat_banned ? ' · CHAT BANNED' : ''}</Text></View>
                    {roomSettingsSubpage === 'admins' && <TouchableOpacity onPress={() => removeRoomAdmin(item.user_id)}><Text style={{ color: C.danger, fontWeight: '800' }}>Remove</Text></TouchableOpacity>}
                    {roomSettingsSubpage === 'kicklist' && <TouchableOpacity onPress={() => unkickRoomMember(item.user_id)}><Text style={{ color: '#65D6A5', fontWeight: '800' }}>Unblock</Text></TouchableOpacity>}
                    {roomSettingsSubpage === 'members' && <View style={{ alignItems: 'flex-end' }}>
                      {!roomSettingsAdminMode && !item.is_admin && !item.is_visitor && <TouchableOpacity onPress={() => addRoomAdmin(item.user_id)}><Text style={{ color: '#65D6A5', fontWeight: '800', marginBottom: 8 }}>Make Admin</Text></TouchableOpacity>}
                      <TouchableOpacity onPress={() => toggleRoomChatBan(item)}><Text style={{ color: item.is_chat_banned ? '#65D6A5' : '#F0B45B', fontWeight: '800', marginBottom: 8 }}>{item.is_chat_banned ? 'Remove Chat Ban' : 'Chat Ban'}</Text></TouchableOpacity>
                      <TouchableOpacity onPress={() => kickRoomMember(item.user_id)}><Text style={{ color: C.danger, fontWeight: '800' }}>Kick</Text></TouchableOpacity>
                    </View>}
                  </View>
                ))}
                {((roomSettingsSubpage === 'admins' && !roomSettingAdmins.length) || (roomSettingsSubpage === 'kicklist' && !roomSettingKicked.length) || (roomSettingsSubpage === 'members' && !roomSettingMembers.length)) && <Text style={{ color: C.muted, padding: 16 }}>No entries to show.</Text>}
              </ScrollView>
              <TouchableOpacity onPress={() => setRoomSettingsSubpage(null)} style={{ backgroundColor: C.panel2, borderRadius: 12, padding: 13, alignItems: 'center', marginTop: 10 }}><Text style={{ color: C.text, fontWeight: '800' }}>Close</Text></TouchableOpacity>
            </View>
          </View>
        </Modal>
          <Text style={{ color: '#71809A', fontSize: 10, textAlign: 'center', marginTop: 2 }}>{roomSettingsAdminMode ? 'Admin actions are limited to room moderation. Room settings remain owner-only.' : 'Room settings are reserved for the room creator.'}</Text>
        </ScrollView>
      </View>
    );
  }


  // =========================================
  // ROOM: MINE
  // =========================================

  function renderMine() {
    const currentRooms = mineTab === 'Recent' ? recentRooms : mineTab === 'Joined' ? joinedRooms : followedRooms;
    const emptyTitle = mineTab === 'Recent' ? 'No recent rooms' : mineTab === 'Joined' ? 'No joined rooms' : 'No followed rooms';
    const emptyDescription = mineTab === 'Recent' ? 'Rooms you visit will appear here.' : mineTab === 'Joined' ? 'Rooms you join will appear here.' : 'Rooms you follow will appear here.';
    return (
      <>
        {myRooms.length > 0 ? <View style={{ marginBottom: 8 }}>{renderRoomCard(myRooms[0], false, true)}</View>
          : !roomCreationEligibilityLoaded ? <View style={{ paddingVertical: 12, alignItems: 'center' }}><ActivityIndicator color="#20B99A" /></View>
          : !hasEverCreatedRoom ? <TouchableOpacity onPress={() => setScreen('createRoom')} style={{ backgroundColor: '#20B99A', borderRadius: 7, paddingVertical: 10, marginBottom: 9, alignItems: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>＋ Create Your Room</Text></TouchableOpacity>
          : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#E7E9EC', marginBottom: 8 }}>
          {[{ label: 'Recent', value: 'Recent' }, { label: 'Join', value: 'Joined' }, { label: 'Follow', value: 'Follow' }].map(item => {
            const active = mineTab === item.value;
            return <TouchableOpacity key={item.value} onPress={() => { setMineTab(item.value); if (item.value === 'Joined') loadJoinedRooms(); if (item.value === 'Follow') loadFollowedRooms(); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 34 }}>
              <Text style={{ color: active ? '#252A30' : '#929AA2', fontSize: active ? 12 : 11, fontWeight: active ? '900' : '600' }}>{item.label}</Text>
              {active && <View style={{ width: 22, height: 2, borderRadius: 2, backgroundColor: '#20B99A', marginTop: 4 }} />}
            </TouchableOpacity>;
          })}
        </View>
        {currentRooms.length === 0 ? <View style={{ paddingVertical: 22, alignItems: 'center' }}>
          <Text style={{ color: '#A2A9B0', fontSize: 12 }}>{emptyTitle}</Text>
          <Text style={{ color: '#A2A9B0', fontSize: 10, marginTop: 5, textAlign: 'center' }}>{emptyDescription}</Text>
        </View> : currentRooms.map(room => <View key={room.id}>{renderRoomCard(room, false)}</View>)}
      </>
    );
  }



  // =========================================
  // ROOM: POPULAR
  // =========================================

  
function renderHourlyRoomEntry(room) {
  if (!room?.id) return;
  const isOwner=room.owner_id===session?.user?.id;
  const isMember=isOwner||joinedRooms.some(item=>item.id===room.id);
  if(room.room_type==='locked'&&!isMember){setJoinTargetRoom(room);setJoinMode('tourist');setJoinPassword('');setShowJoinPassword(true);return;}
  const requestUserId=session?.user?.id;
  if(!requestUserId)return;
  (async()=>{try{
    const pendingLeave=roomLeaveCleanupRef.current[room.id];if(pendingLeave)await pendingLeave;
    await api(`/api/rooms/${room.id}/mic-seats`,{method:'DELETE'});
    await api(`/api/rooms/${room.id}/presence/ping`,{method:'POST'});
    await api(`/api/rooms/${room.id}/chat-session/start`,{method:'POST'});
    await saveRecentRoom(room,requestUserId);roomChatActiveRoomIdRef.current=room.id;++roomChatLoadVersionRef.current;++micSeatActionVersionRef.current;
    setShowRoomChatComposer(false);setRoomChatText('');setSelectedRoom(room);setIsRoomTourist(false);setIsRoomMinimized(false);
    setMicCount(8);setMicSeats([]);setIsOnMic(false);setMyMicSeat(null);setIsMicMuted(false);setRoomChatMessages(createRoomEntryNotices(room));loadRoomMicSeats(room.id);loadRoomMessages(room.id);setScreen('roomInterior');
  }catch(error){Alert.alert('Unable to enter room',error.message||'Please try again.');}})();
}

function renderPopularRoomCard(room) {
  return renderRoomCard(room, false);
}
function renderPopular() {
  const hotRooms = rooms.slice().sort((a,b)=>(Number(b.active_users)||0)-(Number(a.active_users)||0));
  const newRooms = rooms.slice().sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));
  const visibleRooms = popularRoomFilter === 'Hot' ? hotRooms : newRooms;
  const shortcuts = [{label:'Rank',icon:'🏆'},{label:'CP',icon:'💞'},{label:'Family',icon:'👑'}];
  return (
    <>
      <View style={{height:128,flexGrow:0,flexShrink:0,marginHorizontal:-12,marginBottom:8,overflow:'hidden'}}>
        <ScrollView ref={popularBannerScrollRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={event=>setHotEventIndex(Math.round(event.nativeEvent.contentOffset.x/Dimensions.get('window').width))}
          style={{height:128,flex:0,flexGrow:0,flexShrink:0}} contentContainerStyle={{height:128,alignItems:'stretch'}}>
        {officialEvents.length ? officialEvents.slice(0,8).map((event,index)=><Pressable key={event.id||index} onPress={()=>openHotEventFront(event)}
          style={{width:Dimensions.get('window').width-24,height:128,marginHorizontal:9,borderRadius:5,overflow:'hidden',borderWidth:1.5,borderColor:'#E6BD62',backgroundColor:'#21183D',elevation:5}}>
          {event.poster_url?<Image source={{uri:event.poster_url}} style={{width:'100%',height:'100%'}} resizeMode="cover"/>:<View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text style={{color:'#F1D38E',fontSize:18,fontWeight:'900'}}>HOT EVENT</Text></View>}
        </Pressable>) : <Pressable onPress={()=>{if(!loadingOfficialEvents)loadOfficialEvents();}} style={{width:Dimensions.get('window').width-24,height:128,marginHorizontal:9,borderRadius:5,borderWidth:1.5,borderColor:'#E6BD62',backgroundColor:'#21183D',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#F1D38E',fontSize:18,fontWeight:'900'}}>HOT EVENT</Text></Pressable>}
        </ScrollView>
      </View>
      <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:12}}>
        {shortcuts.map((item,index)=><Pressable key={item.label} onPress={()=>{if(item.label==='Rank')setRoomTab('Popular');}} style={{width:'32%',height:65,borderRadius:10,backgroundColor:index===0?'#DDF7F2':index===1?'#FCE8F3':'#E6F0FF',alignItems:'center',justifyContent:'center',paddingTop:5}}>
          <Text style={{color:'#323A40',fontSize:13,fontWeight:'900',marginBottom:3}}>{item.label}</Text>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center'}}>{(index===0?['🥈','👑','🥉']:index===1?['👩','💗','👨']:['🏅','👑','🏅']).map((face,i)=><View key={i} style={{width:26,height:26,borderRadius:13,backgroundColor:'#FFFFFF',borderWidth:1.5,borderColor:i===1?'#E8B94F':'#C8D4DC',alignItems:'center',justifyContent:'center',marginHorizontal:1}}><Text style={{fontSize:13}}>{face}</Text></View>)}</View>
        </Pressable>)}
      </View>
      <View style={{flexDirection:'row',alignItems:'center',marginBottom:9}}>
        {['Hot','New'].map(tab=>{const active=popularRoomFilter===tab;return <TouchableOpacity key={tab} onPress={()=>setPopularRoomFilter(tab)} style={{marginRight:24,paddingBottom:7,borderBottomWidth:active?3:0,borderBottomColor:'#20C99A'}}><Text style={{color:active?'#22282D':'#A0A7AE',fontSize:16,fontWeight:active?'900':'500'}}>{tab}</Text></TouchableOpacity>;})}
      </View>
      {loadingRooms?<ActivityIndicator color="#20B99A" style={{padding:20}}/>:visibleRooms.length===0?<Text style={{color:'#929AA2',textAlign:'center',padding:20,fontSize:12}}>No {popularRoomFilter.toLowerCase()} rooms available.</Text>:
        visibleRooms.map((room,index)=><React.Fragment key={(popularRoomFilter==='Hot'?'hot-':'new-')+room.id}>
          {renderPopularRoomCard(room)}
        </React.Fragment>)}
    </>
  );
}

function renderCountryRegion() {
  
  const filteredCountries = countries.filter(item =>
    item[1].toLowerCase().includes(countrySearch.toLowerCase())
  );

  const hotCountries = [
  ['🇮🇳', 'India'],
  ['🇧🇩', 'Bangladesh'],
  ['🇳🇵', 'Nepal'],
  ['🇵🇰', 'Pakistan'],
  ['🇺🇸', 'United States']
];

  const openCountry = (item) => {
    setSelectedCountry({
      flag: item[0],
      name: item[1]
    });
    setCountrySearch('');
    loadPublicRooms();
   setCountryRoomsFromRegion(true);
    setShowCountryRegion(false);
    setShowCountryRooms(true);
  };

  return (
    <>
      {/* HEADER */}
      <TouchableOpacity
        onPress={() => {
          setShowCountryRegion(false);
          setCountrySearch('');
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 18
        }}
      >
        <HtmlCssIcon name="back" size={22} color="#F7D98B" />
        <Text style={{
          color: C.text,
          fontSize: 19,
          fontWeight: '900',
          marginLeft: 10
        }}>
          Country and Region
        </Text>
      </TouchableOpacity>

      {/* SEARCH */}
      <TextInput
        value={countrySearch}
        onChangeText={setCountrySearch}
        placeholder="Search country..."
        placeholderTextColor={C.muted}
        style={{
          backgroundColor: C.panel,
          color: C.text,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 12,
          padding: 13,
          marginBottom: 8
        }}
      />

      <Text style={{
        color: C.muted,
        fontSize: 11,
        textAlign: 'right',
        marginBottom: 18
      }}>
        {filteredCountries.length} / {countries.length}
      </Text>

      {/* HOT COUNTRIES */}
      {!countrySearch.trim() && (
        <>
          <SectionTitle>🔥 Hot Countries</SectionTitle>

          <View style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            marginBottom: 18
          }}>
            {hotCountries.map(item => (
              <TouchableOpacity
                key={item[1]}
                onPress={() => openCountry(item)}
                style={{
                  width: '20%',
                  alignItems: 'center',
                  marginBottom: 12
                }}
              >
                <Text style={{ fontSize: 25 }}>{item[0]}</Text>
                <Text style={{
                  color: C.text,
                  fontSize: 10,
                  textAlign: 'center'
                }}>
                  {item[1]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      {/* ALL COUNTRIES */}
      <SectionTitle>🌍 All Countries</SectionTitle>

      {filteredCountries.map(item => (
        <TouchableOpacity
          key={item[1]}
          onPress={() => openCountry(item)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: C.line
          }}
        >
          <Text style={{ fontSize: 23, marginRight: 13 }}>
            {item[0]}
          </Text>
          <Text style={{
            color: C.text,
            fontSize: 14,
            fontWeight: '700'
          }}>
            {item[1]}
          </Text>
        </TouchableOpacity>
      ))}
    </>
  );
                   }
         
function renderCountryRooms() {
  const countryRooms = rooms
    .filter(room =>
      (room.country_name || '').trim().toLowerCase() ===
      (selectedCountry?.name || '').trim().toLowerCase()
    )
    .slice()
    .sort((a, b) => {
      const aLocked = a.room_type === 'private';
      const bLocked = b.room_type === 'private';

      if (aLocked !== bLocked) {
        return aLocked ? 1 : -1;
      }

      return (Number(b.active_users) || 0) -
             (Number(a.active_users) || 0);
    });

  return (
    <>
      {/* COUNTRY ROOMS HEADER */}
      <TouchableOpacity
        onPress={() => {
  setShowCountryRooms(false);

  if (countryRoomsFromRegion) {
    setShowCountryRegion(true);
    setCountryRoomsFromRegion(false);
  }
}}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 18
        }}
      >
        <HtmlCssIcon name="back" size={22} color="#F7D98B" />

        <Text style={{
          color: C.text,
          fontSize: 18,
          fontWeight: '900',
          marginLeft: 10
        }}>
          {selectedCountry?.flag} {selectedCountry?.name} Rooms
        </Text>
      </TouchableOpacity>

      {loadingRooms ? (
        <ActivityIndicator color={C.accent} />
      ) : countryRooms.length === 0 ? (
        <ComingSoon
          title="No rooms yet"
          description={`No rooms are available in ${selectedCountry?.name || 'this country'} yet.`}
        />
      ) : (
        countryRooms.map(room => (
          <Card
            key={room.id}
            style={{
              padding: 9,
              marginBottom: 8,
              borderRadius: 11
            }}
          >
            <View style={{
              flexDirection: 'row',
              alignItems: 'center'
            }}>

              {/* ROOM PICTURE */}
              {room.room_dp_url ? (
                <Image
                  source={{ uri: room.room_dp_url }}
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 9,
                    marginRight: 9
                  }}
                />
              ) : (
                <View style={{
                  width: 58,
                  height: 58,
                  borderRadius: 9,
                  backgroundColor: C.line,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 9
                }}>
                  <Text style={{ fontSize: 24 }}>🎙️</Text>
                </View>
              )}

              {/* ROOM DETAILS */}
              <View style={{ flex: 1 }}>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center'
                }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: C.text,
                      fontSize: 13,
                      fontWeight: '900',
                      flexShrink: 1
                    }}
                  >
                    {room.room_name}
                  </Text>

                  <View style={{
                    backgroundColor: C.accent,
                    paddingHorizontal: 5,
                    paddingVertical: 2,
                    borderRadius: 4,
                    marginLeft: 5
                  }}>
                    <Text style={{
                      color: 'white',
                      fontSize: 8,
                      fontWeight: '900'
                    }}>
                      FAMILY
                    </Text>
                  </View>
                </View>

                <Text style={{
                  color: C.muted,
                  fontSize: 10,
                  marginTop: 4
                }}>
                  {room.country_flag || selectedCountry?.flag}
                  {'  '}
                  {room.medals || '🏅'}
                </Text>

                <Text
                  numberOfLines={1}
                  style={{
                    color: C.muted,
                    fontSize: 10,
                    marginTop: 4
                  }}
                >
                  {room.description || 'Welcome to TALKZY'}
                </Text>
              </View>

              {/* ACTIVE USERS */}
              <View style={{
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 7
              }}>
                <Text style={{
                  color: C.text,
                  fontSize: 12,
                  fontWeight: '800'
                }}>
                  👥 {Number(room.active_users) || 0}
                </Text>

                {room.room_type === 'private' && (
                  <Text style={{ fontSize: 10, marginTop: 3 }}>
                    🔒
                  </Text>
                )}
              </View>

            </View>
          </Card>
        ))
      )}
    </>
  );
                 }
                 

function renderHotRooms() {
  return (
    <>
      <TouchableOpacity
        onPress={() => setScreen('main')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 18
        }}
      >
        <HtmlCssIcon name="back" size={22} color="#F7D98B" />
        <Text style={{ color: C.text, fontSize: 17, fontWeight: '900', marginLeft: 10 }}>
          Hot Rooms
        </Text>
      </TouchableOpacity>

      {loadingRooms ? (
        <ActivityIndicator color={C.accent} />
      ) : rooms.length === 0 ? (
        <ComingSoon
          title="No hot rooms yet"
          description="Public rooms will appear here when owners create them."
        />
      ) : (
        rooms.slice().sort((a, b) => (Number(b.active_users) || 0) - (Number(a.active_users) || 0)).map(room => renderRoomCard(room))
      )}

      <Button
        title="Refresh Hot Rooms"
        secondary
        onPress={loadPublicRooms}
      />
    </>
  );
}

function renderNewRooms() {
  const newRooms = rooms
    .slice()
    .sort((a, b) =>
      new Date(b.created_at || 0) -
      new Date(a.created_at || 0)
    );

  return (
    <>
      <TouchableOpacity
        onPress={() => setScreen('main')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 18
        }}
      >
        <HtmlCssIcon name="back" size={22} color="#F7D98B" />
        <Text style={{ color: C.text, fontSize: 17, fontWeight: '900', marginLeft: 10 }}>
          New Rooms
        </Text>
      </TouchableOpacity>

      {loadingRooms ? (
        <ActivityIndicator color={C.accent} />
      ) : newRooms.length === 0 ? (
        <ComingSoon
          title="No new rooms yet"
          description="Recently created public rooms will appear here."
        />
      ) : (
        newRooms.map(room => renderRoomCard(room))
      )}

      <Button
        title="Refresh New Rooms"
        secondary
        onPress={loadPublicRooms}
      />
    </>
  );
}


// TEMPORARY COUNTRY TEST
  const countries = [
  // ASIA
  ['🇮🇳', 'India'],
  ['🇧🇩', 'Bangladesh'],
  ['🇳🇵', 'Nepal'],
  ['🇵🇰', 'Pakistan'],
  ['🇱🇰', 'Sri Lanka'],
  ['🇧🇹', 'Bhutan'],
  ['🇲🇻', 'Maldives'],
  ['🇦🇫', 'Afghanistan'],
  ['🇮🇷', 'Iran'],
  ['🇮🇶', 'Iraq'],
  ['🇮🇱', 'Israel'],
  ['🇵🇸', 'Palestine'],
  ['🇯🇴', 'Jordan'],
  ['🇱🇧', 'Lebanon'],
  ['🇸🇾', 'Syria'],
  ['🇸🇦', 'Saudi Arabia'],
  ['🇦🇪', 'United Arab Emirates'],
  ['🇶🇦', 'Qatar'],
  ['🇰🇼', 'Kuwait'],
  ['🇧🇭', 'Bahrain'],
  ['🇴🇲', 'Oman'],
  ['🇾🇪', 'Yemen'],
  ['🇹🇷', 'Turkey'],
  ['🇹🇭', 'Thailand'],
  ['🇻🇳', 'Vietnam'],
  ['🇲🇾', 'Malaysia'],
  ['🇸🇬', 'Singapore'],
  ['🇮🇩', 'Indonesia'],
  ['🇵🇭', 'Philippines'],
  ['🇯🇵', 'Japan'],
  ['🇰🇷', 'South Korea'],
  ['🇰🇵', 'North Korea'],
  ['🇲🇳', 'Mongolia'],
  ['🇰🇭', 'Cambodia'],
  ['🇱🇦', 'Laos'],
  ['🇲🇲', 'Myanmar'],
  ['🇧🇳', 'Brunei'],
  ['🇹🇱', 'Timor-Leste'],
  ['🇰🇿', 'Kazakhstan'],
  ['🇺🇿', 'Uzbekistan'],
  ['🇹🇲', 'Turkmenistan'],
  ['🇰🇬', 'Kyrgyzstan'],
  ['🇹🇯', 'Tajikistan'],
  ['🇦🇿', 'Azerbaijan'],
  ['🇦🇲', 'Armenia'],
  ['🇬🇪', 'Georgia'],
  ['🇨🇾', 'Cyprus'],
  ['🇷🇺', 'Russia'],

  // EUROPE
  ['🇬🇧', 'United Kingdom'],
  ['🇮🇪', 'Ireland'],
  ['🇫🇷', 'France'],
  ['🇩🇪', 'Germany'],
  ['🇮🇹', 'Italy'],
  ['🇪🇸', 'Spain'],
  ['🇵🇹', 'Portugal'],
  ['🇳🇱', 'Netherlands'],
  ['🇧🇪', 'Belgium'],
  ['🇱🇺', 'Luxembourg'],
  ['🇨🇭', 'Switzerland'],
  ['🇦🇹', 'Austria'],
  ['🇩🇰', 'Denmark'],
  ['🇸🇪', 'Sweden'],
  ['🇳🇴', 'Norway'],
  ['🇫🇮', 'Finland'],
  ['🇮🇸', 'Iceland'],
  ['🇵🇱', 'Poland'],
  ['🇨🇿', 'Czechia'],
  ['🇸🇰', 'Slovakia'],
  ['🇭🇺', 'Hungary'],
  ['🇷🇴', 'Romania'],
  ['🇧🇬', 'Bulgaria'],
  ['🇬🇷', 'Greece'],
  ['🇺🇦', 'Ukraine'],
  ['🇧🇾', 'Belarus'],
  ['🇲🇩', 'Moldova'],
  ['🇱🇹', 'Lithuania'],
  ['🇱🇻', 'Latvia'],
  ['🇪🇪', 'Estonia'],
  ['🇭🇷', 'Croatia'],
  ['🇸🇮', 'Slovenia'],
  ['🇷🇸', 'Serbia'],
  ['🇲🇪', 'Montenegro'],
  ['🇧🇦', 'Bosnia and Herzegovina'],
  ['🇲🇰', 'North Macedonia'],
  ['🇦🇱', 'Albania'],
  ['🇽🇰', 'Kosovo'],
  ['🇲🇹', 'Malta'],
  ['🇦🇩', 'Andorra'],
  ['🇲🇨', 'Monaco'],
  ['🇱🇮', 'Liechtenstein'],
  ['🇸🇲', 'San Marino'],
  ['🇻🇦', 'Vatican City'],

  // NORTH AMERICA AND CARIBBEAN
  ['🇺🇸', 'United States'],
  ['🇨🇦', 'Canada'],
  ['🇲🇽', 'Mexico'],
  ['🇬🇹', 'Guatemala'],
  ['🇧🇿', 'Belize'],
  ['🇭🇳', 'Honduras'],
   
  ['🇸🇻', 'El Salvador'],
  ['🇳🇮', 'Nicaragua'],
  ['🇨🇷', 'Costa Rica'],
  ['🇵🇦', 'Panama'],
  ['🇨🇺', 'Cuba'],
  ['🇯🇲', 'Jamaica'],
  ['🇭🇹', 'Haiti'],
  ['🇩🇴', 'Dominican Republic'],
  ['🇧🇸', 'Bahamas'],
  ['🇧🇧', 'Barbados'],
  ['🇹🇹', 'Trinidad and Tobago'],
  ['🇦🇬', 'Antigua and Barbuda'],
  ['🇩🇲', 'Dominica'],
  ['🇬🇩', 'Grenada'],
  ['🇰🇳', 'Saint Kitts and Nevis'],
  ['🇱🇨', 'Saint Lucia'],
  ['🇻🇨', 'Saint Vincent and the Grenadines'],

  // SOUTH AMERICA
  ['🇦🇷', 'Argentina'],
  ['🇧🇷', 'Brazil'],
  ['🇨🇱', 'Chile'],
  ['🇨🇴', 'Colombia'],
  ['🇵🇪', 'Peru'],
  ['🇻🇪', 'Venezuela'],
  ['🇪🇨', 'Ecuador'],
  ['🇧🇴', 'Bolivia'],
  ['🇵🇾', 'Paraguay'],
  ['🇺🇾', 'Uruguay'],
  ['🇬🇾', 'Guyana'],
  ['🇸🇷', 'Suriname'],

  // OCEANIA
  ['🇦🇺', 'Australia'],
  ['🇳🇿', 'New Zealand'],
  ['🇫🇯', 'Fiji'],
  ['🇵🇬', 'Papua New Guinea'],
  ['🇼🇸', 'Samoa'],
  ['🇹🇴', 'Tonga'],
  ['🇻🇺', 'Vanuatu'],
  ['🇸🇧', 'Solomon Islands'],
  ['🇰🇮', 'Kiribati'],
  ['🇹🇻', 'Tuvalu'],
  ['🇳🇷', 'Nauru'],
  ['🇵🇼', 'Palau'],
  ['🇲🇭', 'Marshall Islands'],
  ['🇫🇲', 'Micronesia']
];
  // =========================================
  // ROOM: DISCOVER
  // =========================================

function renderDiscover() {
  const formatWin = value => {const amount=Number(value||0);if(amount>=1e9)return(amount/1e9).toFixed(2)+'B';if(amount>=1e6)return(amount/1e6).toFixed(2)+'M';if(amount>=1e3)return(amount/1e3).toFixed(2)+'K';return amount.toLocaleString();};
  const recommended = [['🇮🇳','India'],['🇵🇰','Pakistan'],['🇧🇩','Bangladesh'],['🇱🇰','Sri Lanka'],['🇳🇵','Nepal'],['🇦🇫','Afghanistan'],['🇦🇱','Albania'],['🇦🇺','Australia'],['🇧🇬','Bulgaria']];
  const visibleActivities = communityActivities;
  // Protected artwork: keep every Greedy game's original DP unchanged.
  const gameArt = key => GREEDY_GAMES.find(game=>game.key===key)?.dp || GREEDY_GAMES[0].dp;
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:13}} contentContainerStyle={{paddingRight:6}}>
        {discoverBigWins.slice(0,8).map((win,index)=><Pressable key={win.id||index} onPress={()=>openGreedyGame(GREEDY_GAMES.find(game=>game.key===win.game_key)||GREEDY_GAMES[0])} style={{width:128,height:86,marginRight:8,borderRadius:9,overflow:'hidden',backgroundColor:['#07885F','#8A1A9D','#167C58','#175DAD'][index%4]}}>
          <Image source={gameArt(win.game_key)} style={{width:'100%',height:59}} resizeMode="cover"/>
          <View style={{height:27,backgroundColor:['#087C54','#701184','#126B4E','#154B8E'][index%4],flexDirection:'row',alignItems:'center',justifyContent:'center'}}>
            <Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'900'}}>🪙 {formatWin(win.win_amount)}</Text>
          </View>
        </Pressable>)}
      </ScrollView>
      <Text style={{color:'#242A30',fontSize:15,fontWeight:'900',marginBottom:9}}>Hot Game</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:14}} contentContainerStyle={{paddingRight:8,alignItems:'flex-start'}}>
        {GREEDY_GAMES.filter(game=>game.available).map(game=>(
          <Pressable key={game.key} onPress={()=>openGreedyGame(game)} accessibilityRole="button" accessibilityLabel={'Open '+game.name} style={{width:100,marginRight:8,alignItems:'center',justifyContent:'flex-start',backgroundColor:'transparent'}}>
            <View style={{width:94,height:94,alignItems:'center',justifyContent:'center',marginBottom:5,backgroundColor:'transparent'}}>
              <DynamicAssetImage assetKey={"game." + game.key + ".icon"} fallback={game.dp} resizeMode="contain" style={{width:'100%',height:'100%',backgroundColor:'transparent'}}/>
            </View>
            <Text numberOfLines={2} style={{width:100,minHeight:26,color:'#000000',fontSize:10,fontWeight:'900',textAlign:'center',lineHeight:12}}>{game.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Text style={{color:'#242A30',fontSize:15,fontWeight:'900',marginBottom:8}}>Rank</Text>
      <Pressable onPress={()=>setRoomTab('Popular')} style={{height:64,borderRadius:9,overflow:'hidden',backgroundColor:'#57371F',marginBottom:15,flexDirection:'row',alignItems:'center',paddingHorizontal:10}}>
        <Text style={{fontSize:38,marginRight:7}}>👑</Text>
        <View style={{flex:1}}><Text style={{color:'#FFF0D2',fontSize:15,fontWeight:'900'}}>Falla Celebrity</Text><Text style={{color:'#E9D0A6',fontSize:9}}>›  ›  ›</Text></View>
        <Text style={{fontSize:27}}>🥈  🥇  🥉</Text>
      </Pressable>
      <Text style={{color:'#242A30',fontSize:15,fontWeight:'900',marginBottom:10}}>Recommend Country</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginBottom:12}}>
        {recommended.map(item=><Pressable key={item[1]} onPress={()=>{setSelectedCountry({flag:item[0],name:item[1]});setCountryRoomsFromRegion(false);loadPublicRooms();setShowCountryRooms(true);}} style={{width:'19%',alignItems:'center',marginBottom:13}}>
          <Text style={{fontSize:22}}>{item[0]}</Text><Text numberOfLines={1} style={{color:'#737D85',fontSize:11,marginTop:7}}>{item[1]}</Text>
        </Pressable>)}
        <Pressable onPress={()=>{setCountrySearch('');setShowCountryRegion(true);}} style={{width:'19%',alignItems:'center',marginBottom:13}}><Text style={{fontSize:22,color:'#A0A8AE'}}>•••</Text><Text style={{color:'#737D85',fontSize:11,marginTop:7}}>All</Text></Pressable>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:11}}>
        <Text style={{color:'#242A30',fontSize:16,fontWeight:'900'}}>Activity</Text>
        <TouchableOpacity onPress={openActivityHub}><Text style={{color:'#737D85',fontSize:12}}>My subscription ›</Text></TouchableOpacity>
      </View>
      {loadingCommunityActivities?<ActivityIndicator color="#20B99A" style={{marginTop:12}}/>:
        visibleActivities.length?(
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:12}} contentContainerStyle={{paddingRight:6}}>
            <View style={{flexDirection:'column'}}>
              {[0,1].map(row=><View key={row} style={{flexDirection:'row',marginBottom:row===0?8:0}}>
                {visibleActivities.filter((activity,index)=>index%2===row).map((activity,index)=><Pressable key={activity.id||index} onPress={()=>openCommunityActivityDetails(activity)} style={{width:158,height:112,marginRight:8,borderRadius:9,overflow:'hidden',backgroundColor:'#FFFFFF'}}>
                  {activity.poster_url?<Image source={{uri:activity.poster_url}} style={{width:'100%',height:'100%',position:'absolute'}} resizeMode="cover"/>:<View style={{width:'100%',height:'100%',backgroundColor:'#F4EAF0',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:30}}>🎉</Text></View>}
                  <View style={{position:'absolute',left:5,bottom:5,right:5,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
                    <View style={{backgroundColor:'rgba(20,24,31,0.68)',borderRadius:10,paddingHorizontal:6,paddingVertical:4,flex:1,marginRight:4}}>
                      <Text numberOfLines={1} style={{color:'#FFFFFF',fontSize:8,fontWeight:'700'}}>💬 {activity.activity_type||activity.category||'Chat'} · Room ID: {activity.room_id||activity.hosting_room_id||'—'}</Text>
                    </View>
                    <View style={{backgroundColor:'#D9B9FF',borderRadius:12,paddingHorizontal:7,paddingVertical:4}}><Text style={{color:'#FFFFFF',fontSize:9,fontWeight:'900'}}>🎙</Text></View>
                  </View>
                </Pressable>)}
              </View>)}
            </View>
          </ScrollView>
        ):<Text style={{color:'#929AA2',fontSize:11,textAlign:'center',paddingVertical:22}}>No live room activities available.</Text>}
    </>
  );
}


// =========================================
// ROOM: EVENTS
// =========================================

function renderEvents() {
  if (loadingOfficialEvents) return <View style={{padding:28,alignItems:'center'}}><ActivityIndicator color="#20B99A"/><Text style={{color:'#929AA2',fontSize:10,marginTop:8}}>Loading events...</Text></View>;
  if (!officialEvents.length) return <Text style={{color:'#929AA2',fontSize:11,textAlign:'center',paddingVertical:28}}>Official TALKZY events will appear here.</Text>;
  return <View>{officialEvents.map((event,index)=><Pressable key={event.id||event.event_name||index} onPress={()=>openOfficialEvent(event)} style={{width:'100%',height:78,marginBottom:12,borderRadius:10,overflow:'hidden',backgroundColor:'#E9E2D4'}}>
    {event.poster_url?<Image source={{uri:event.poster_url}} style={{width:'100%',height:'100%'}} resizeMode="cover"/>:<View style={{width:'100%',height:'100%',alignItems:'center',justifyContent:'center',backgroundColor:'#D7C5A2'}}><Text style={{color:'#59432D',fontSize:15,fontWeight:'900'}}>{event.event_name||event.name||'TALKZY EVENT'}</Text></View>}
  </Pressable>)}</View>;
}



  // =========================================
  // ROOM MAIN SCREEN
  // =========================================

  function renderRoomNavigation() {
    return <View style={{flexDirection:'row',alignItems:'center',paddingTop:1,paddingBottom:5,borderBottomWidth:1,borderBottomColor:'#E7E9EC',backgroundColor:'#E4F8F2'}}>
      {['Mine','Popular','Discover','Events'].map(item=>{const active=roomTab===item;return <TouchableOpacity key={item} activeOpacity={0.8} onPress={()=>{
        setRoomTab(item);
        if(item==='Popular'||item==='Mine'){loadPublicRooms();loadMyRooms();if(item==='Mine')loadFollowedRooms();if(item==='Popular'){loadOfficialEvents();}}
        if(item==='Events')loadOfficialEvents();
        if(item==='Discover'){loadPublicRooms();loadCommunityActivities('discover');loadDiscoverBigWins();}
      }} style={{flex:1,minWidth:0,minHeight:37,alignItems:'center',justifyContent:'center',paddingHorizontal:1}}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{color:active?'#20252B':'#8D969F',fontSize:active?13:11,fontWeight:active?'900':'600'}}>{item}</Text>
        {active&&<View style={{width:21,height:2,borderRadius:2,backgroundColor:'#20B99A',marginTop:4}}/>}
      </TouchableOpacity>;})}
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Search rooms and users" onPress={()=>{setRoomSearchQuery('');setRoomSearchType('Room');setRoomSearchResults([]);setRoomUserSearchResults([]);setShowRoomSearch(true);if(!rooms.length)loadPublicRooms();loadSuggestedRoomUsers();}} style={{width:34,height:36,alignItems:'center',justifyContent:'center',marginLeft:2}}><HtmlCssIcon name="search" size={22} color="#F7D98B" /></TouchableOpacity>
    </View>;
  }



  function renderRoomContent() {
    return (
      <>
        {roomTab === 'Mine' && renderMine()}
        {roomTab === 'Popular' && renderPopular()}
        {roomTab === 'Discover' && renderDiscover()}
        {roomTab === 'Events' && renderEvents()}
      </>
    );
  }

  function renderRoom() {
    return (
      <>
        {renderRoomNavigation()}
        {renderRoomContent()}
      </>
    );
  }

  // Enter the creator's own room for a game and automatically take the first available mic.
  async function enterOwnRoomForGame(room, gameName) {
    if (!room?.id || !session?.user?.id) return;
    if (room.owner_id !== session.user.id) {
      Alert.alert('Your room is unavailable', 'You can start a game from your own room only.');
      return;
    }
    setShowRoomGamePanel(false);
    const requestUserId = session.user.id;
    const isCurrentUserRequest = () => activeAuthUserIdRef.current === requestUserId;
    try {
      const pendingLeave = roomLeaveCleanupRef.current[room.id];
      if (pendingLeave) await pendingLeave;
      if (!isCurrentUserRequest()) return;
      try { await api(`/api/rooms/${room.id}/mic-seats`, { method: 'DELETE' }); } catch (e) {
        console.log('Previous mic seat cleanup:', e.message);
      }
      if (!isCurrentUserRequest()) return;
      await api(`/api/rooms/${room.id}/presence/ping`, { method: 'POST' });
      if (!isCurrentUserRequest()) return;
      await api(`/api/rooms/${room.id}/chat-session/start`, { method: 'POST' });
      if (!isCurrentUserRequest()) return;

      await saveRecentRoom(room, requestUserId);
      roomChatActiveRoomIdRef.current = room.id;
      ++roomChatLoadVersionRef.current;
      ++micSeatActionVersionRef.current;
      setShowRoomChatComposer(false);
      setRoomChatText('');
      setSelectedRoom(room);
      setIsRoomTourist(false);
      setIsRoomMinimized(false);
      setMicSeats([]);
      setIsOnMic(false);
      setMyMicSeat(null);
      setIsMicMuted(false);
      setRoomChatMessages(createRoomEntryNotices(room));
      setScreen('roomInterior');

      const seatState = await api(`/api/rooms/${room.id}/mic-seats`);
      if (!isCurrentUserRequest() || roomChatActiveRoomIdRef.current !== room.id) return;
      const seats = Array.isArray(seatState.seats) ? seatState.seats : [];
      const controls = Array.isArray(seatState.micControls) ? seatState.micControls : [];
      const micCountValue = Number(seatState.micCount || 8);
      const occupied = new Set(seats.map(item => Number(item.seat_number)));
      const closed = new Set(controls.filter(item => item.seat_closed).map(item => Number(item.seat_number)));
      const nextSeat = Array.from({ length: micCountValue }, (_, index) => index + 1)
        .find(number => !occupied.has(number) && !closed.has(number));
      setMicCount(micCountValue);
      setMicLayout(seatState.micLayout || 'eight');
      setMicSeats(seats);
      setMicControls(controls);
      if (nextSeat) {
        await api(`/api/rooms/${room.id}/mic-seats/${nextSeat}`, { method: 'POST' });
        if (!isCurrentUserRequest() || roomChatActiveRoomIdRef.current !== room.id) return;
        setMicSeats(current => [...current.filter(item => item.user_id !== requestUserId), {
          room_id: room.id,
          seat_number: nextSeat,
          user_id: requestUserId,
          display_name: profile?.display_name || displayName || 'You',
          avatar_url: profile?.avatar_url || avatarUri || null,
          is_muted: false
        }]);
        setIsOnMic(true);
        setMyMicSeat(nextSeat);
        setIsMicMuted(false);
        setGameToOpenInRoom(gameName);
        setShowRoomGamePanel(true);
      } else {
        Alert.alert('No microphone available', 'You have entered your room, but all microphones are occupied or closed.');
      }
      loadRoomMicSeats(room.id);
      loadRoomMessages(room.id);
      loadRoomPresence(room.id);
    } catch (error) {
      if (isCurrentUserRequest()) Alert.alert('Unable to enter your room', error.message || 'Please try again.');
    }
  }

  function handleMainGamePress(gameName) {
    if (!roomCreationEligibilityLoaded) {
      return Alert.alert('Please wait', 'Your room information is still loading. Try again in a moment.');
    }
    const ownRoom = myRooms.find(room => room?.owner_id === session?.user?.id);
    if (!ownRoom) {
      Alert.alert(
        'Create a room first',
        'You need to create your own room before starting a game.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Create room', onPress: () => { setPendingGameEntryName(gameName); setScreen('createRoom'); } }
        ]
      );
      return;
    }
    enterOwnRoomForGame(ownRoom, gameName);
  }

  // =========================================
  // GAMES SECTION
  // =========================================

  function renderGameCoinBalance() {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, marginHorizontal: -15, paddingHorizontal: 15, backgroundColor: '#E4F8F2' }}>
        <View accessible={false}>
          {profile?.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={{ width: 42, height: 42, borderRadius: 21 }} />
          ) : (
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 21 }}>👤</Text>
            </View>
          )}
        </View>
        <View style={{ flex: 1 }} />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Open wallet. ${Number(walletBalance || 0).toLocaleString()} gold coins`}
          onPress={() => openWallet()}
          activeOpacity={0.82}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#252B3B', borderColor: '#D5A743', borderWidth: 1, borderRadius: 18, paddingHorizontal: 9, paddingVertical: 6, marginRight: 12 }}
        >
          <Text style={{ fontSize: 16, width: 23, textAlign: 'center', marginRight: 3, includeFontPadding: false }}>🪙</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>{Number(walletBalance || 0).toLocaleString('en-IN')}</Text>
          <Text style={{ color: '#C8D0E0', fontSize: 13, marginLeft: 4 }}>＋</Text>
        </TouchableOpacity>
      </View>
    );
  }

  function renderGames() {
    const games = ROOM_GAME_CATALOG;
    const tileWidth = (Dimensions.get('window').width - 58) / 4;
    const featured = [
      { title: 'Ludo', game: 'Ludo', art: 'ludo', color: '#168B69' },
      { title: 'Carrom', game: 'Carrom', art: 'carrom', color: '#A84B35' },
      { title: 'Playcards – Breez', game: 'Playcards – Breez', art: 'breez', color: '#365D9C' },
      { title: 'UNO', game: 'UNO', art: 'uno', color: '#B72D3B' },
      { title: 'Monster Crush', game: 'Monster Crush', art: 'monster', color: '#7437A8' },
      { title: 'Truth and Dare', game: 'Truth and Dare', art: 'truth', color: '#A64E87' },
      { title: 'Snakes and Ladders', game: 'Snakes and Ladders', art: 'snake', color: '#287B9B' },
      { title: 'Jackaroo', game: 'Jackaroo', art: 'jackaroo', color: '#477E37' },
      { title: 'Brainstorm', game: 'Brainstorm', art: 'brain', color: '#7956A5' },
      { title: '29', game: '29', art: 'twentynine', color: '#A36A2D' }
    ];
    const filters = ['All', ...featured.map(item => item.title)];
    const selectedFilter = selectedGameRoomFilter;
    const visibleGames = selectedFilter === 'All'
      ? featured
      : featured.filter(item => item.title === selectedFilter);
    const startGame = gameName => {
      const game = games.find(item => item.name === gameName);
      if (!game) return;
      if (['Truth and Dare', 'Brainstorm'].includes(game.name)) {
        Alert.alert(game.name, 'This game is listed in the catalogue, but its playable rules are not available yet.');
        return;
      }
      handleMainGamePress(game.name);
    };
    return (
      <View style={{ flex: 1, backgroundColor: '#F3F4F9', marginHorizontal: -14, marginTop: -8, paddingHorizontal: 17, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 }}>
          <Text style={{ color: '#303238', fontSize: 19, fontWeight: '900' }}>Games</Text>
          <Text style={{ color: '#858A95', fontSize: 12, fontWeight: '700' }}>{featured.length} games</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {visibleGames.map(item => {
            const unavailable = ['Truth and Dare', 'Brainstorm'].includes(item.game);
            return (
              <TouchableOpacity key={item.game} activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityLabel={'Open ' + item.title}
                onPress={() => startGame(item.game)}
                style={{
                  width: tileWidth,
                  height: 104,
                  marginBottom: 9,
                  borderRadius: 12,
                  overflow: 'hidden',
                  backgroundColor: item.color,
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 4,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.35)',
                  opacity: unavailable ? 0.78 : 1
                }}>
                <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(20,15,35,0.28)', alignItems: 'center', justifyContent: 'center', marginBottom: 5 }}>
                  <View style={{ transform: [{ scale: 1.18 }] }}>
                    <RoyalGameArtwork art={item.art} />
                  </View>
                </View>
                <Text numberOfLines={2} style={{ color: '#FFFFFF', fontSize: 10, lineHeight: 12, fontWeight: '900', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 3 }}>{item.title}</Text>
                {unavailable ? <Text style={{ color: '#F6E9FF', fontSize: 8, fontWeight: '700', marginTop: 2 }}>Coming soon</Text> : null}
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13, marginBottom: 13 }}>
          <Text style={{ color: '#303238', fontSize: 19, fontWeight: '900' }}>Game Rooms</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 12 }} contentContainerStyle={{ paddingRight: 12 }}>
          {filters.map(filter => {
            const active = selectedFilter === filter;
            return (
              <TouchableOpacity key={filter} onPress={() => setSelectedGameRoomFilter(filter)}
                style={{ height: 38, paddingHorizontal: 13, marginRight: 8, borderRadius: 9, backgroundColor: active ? '#12B98D' : '#E2E5EB', alignItems: 'center', justifyContent: 'center' }}>
                <Text numberOfLines={1} style={{ color: active ? '#FFFFFF' : '#737986', fontSize: 12, fontWeight: active ? '800' : '600' }}>{filter}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <View style={{ flex: 1, minHeight: 145, paddingBottom: 16 }}>
          {gameRoomLobbiesLoading && gameRoomLobbies.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 28 }}><ActivityIndicator color="#12B98D" /><Text style={{ color: '#8A909B', fontSize: 11, marginTop: 8 }}>Finding active game rooms…</Text></View>
          ) : gameRoomLobbies.filter(item => selectedFilter === 'All' || item.game_name === selectedFilter).length === 0 ? (
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 24 }}>
              <HtmlCssIcon name="members" size={22} color="#F7D98B" />
              <Text style={{ color: '#777E8B', fontSize: 13, marginTop: 9, fontWeight: '700' }}>No active game rooms</Text>
              <Text style={{ color: '#A0A5AE', fontSize: 11, marginTop: 4, textAlign: 'center' }}>When someone opens a public game lobby, it will appear here.</Text>
            </View>
          ) : gameRoomLobbies.filter(item => selectedFilter === 'All' || item.game_name === selectedFilter).map(item => (
            <TouchableOpacity key={item.lobby_id} activeOpacity={0.86} onPress={() => openDiscoveredGameRoom(item)}
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 13, padding: 11, marginBottom: 9, borderWidth: 1, borderColor: '#E2E6EC' }}>
              {item.room_dp_url ? <Image source={{ uri: item.room_dp_url }} style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: '#E9EDF2' }} /> : <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: '#E9EDF2', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 23 }}>🎮</Text></View>}
              <View style={{ flex: 1, minWidth: 0, marginLeft: 10 }}>
                <Text numberOfLines={1} style={{ color: '#252B36', fontSize: 13, fontWeight: '900' }}>{item.game_name}</Text>
                <Text numberOfLines={1} style={{ color: '#6D7480', fontSize: 11, marginTop: 3 }}>{item.room_name || 'TALKZY Room'} · Host: {item.host_name || 'Player'}</Text>
                <Text style={{ color: '#8A909B', fontSize: 10, marginTop: 3 }}>{Number(item.player_count || 1)}/{Number(item.max_players || 4)} players · {Number(item.bet || 0) > 0 ? Number(item.bet).toLocaleString('en-IN') + ' Gold Coins' : 'Free play'}</Text>
              </View>
              <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, backgroundColor: '#12B98D' }}><Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>JOIN</Text></View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  useEffect(() => {
    if (!session?.user?.id || activeTab !== 'Games' || screen !== 'main') return undefined;
    let active = true;
    const refreshGameRoomLobbies = async () => {
      try {
        const { data, error } = await talkzyData.from('talkzy_room_game_lobbies')
          .select('lobby_id,room_id,host_user_id,game_name,room_name,room_dp_url,host_name,host_avatar_url,bet,mode,player_count,max_players,created_at,expires_at')
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false }).limit(30);
        if (error) throw error;
        if (active) setGameRoomLobbies(Array.isArray(data) ? data : []);
      } catch (error) {
        if (active) console.log('Game room discovery:', error.message);
      } finally {
        if (active) setGameRoomLobbiesLoading(false);
      }
    };
    setGameRoomLobbiesLoading(true);
    refreshGameRoomLobbies();
    const channel = talkzyData.channel('talkzy-public-game-lobbies')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'talkzy_room_game_lobbies' }, refreshGameRoomLobbies)
      .subscribe();
    const timer = setInterval(refreshGameRoomLobbies, 15000);
    return () => { active = false; clearInterval(timer); talkzyData.removeChannel(channel); };
  }, [session?.user?.id, activeTab, screen, talkzyData]);

  async function openDiscoveredGameRoom(lobby) {
    if (!lobby?.room_id || !lobby?.game_name || !session?.user?.id) return;
    try {
      let room = [rooms, joinedRooms, followedRooms, myRooms].flat().find(item => item?.id === lobby.room_id);
      if (!room) {
        const { data, error } = await talkzyData.from('talkzy_rooms').select('*').eq('id', lobby.room_id).maybeSingle();
        if (error) throw error;
        room = data;
      }
      if (!room || room.status !== 'active' || room.room_type !== 'public') {
        setGameRoomLobbies(current => current.filter(item => item.lobby_id !== lobby.lobby_id));
        return Alert.alert('Game room unavailable', 'This room is no longer available.');
      }
      if (room.owner_id === session?.user?.id) {
        await enterOwnRoomForGame(room, lobby.game_name);
        return;
      }
      setGameToOpenInRoom(lobby.game_name);
      await submitRoomVisit(room, '');
      setShowRoomGamePanel(true);
    } catch (error) {
      Alert.alert('Unable to open game room', error.message || 'Please try again.');
    }
  }

  // =========================================
  // MOMENT SECTION
  // =========================================

  // =========================================
  // MOMENT SECTION — reference-matched social feed
  // =========================================

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId || activeTab !== 'Moment') return undefined;
    let live = true;
    const loadMoments = async () => {
      setMomentLoading(true);
      try {
        const { data: profile, error: profileError } = await talkzyData.from('talkzy_profiles').select('display_name,avatar_url').eq('id', userId).maybeSingle();
        if (profileError) console.log('Moment profile:', profileError.message);
        if (live) setMomentProfile({ display_name: profile?.display_name || displayName || 'TALKZY User', avatar_url: profile?.avatar_url || avatarUri || null });
        const { data: giftRows, error: giftError } = await talkzyData.from('talkzy_gift_catalog').select('gift_name,image_url,moment_price,active,sort_order').eq('active', true).order('sort_order', { ascending: true });
        if (!giftError && live) setMomentGiftCatalog(giftRows || []);
        const { data, error } = await talkzyData.from('talkzy_moments')
          .select('id,author_id,author_name,author_avatar,body,media_urls,topic,created_at,like_count,comment_count,gift_count,repost_count')
          .is('deleted_at', null).order('created_at', { ascending: false }).limit(60);
        if (error) throw error;
        if (live) {
          setMomentHasMore((data || []).length === 60);
          setMomentFeedOffset((data || []).length);
          setMomentFeedError('');
          const { data: likedRows } = await talkzyData.from('talkzy_moment_likes').select('moment_id').eq('user_id', userId);
          const likedIds = new Set((likedRows || []).map(row => row.moment_id));
          const { data: repostRows } = await talkzyData.from('talkzy_moment_reposts').select('moment_id').eq('user_id', userId);
          const repostedIds = new Set((repostRows || []).map(row => row.moment_id));
          setMomentRows((data || []).map(row => ({ ...row, liked_by_me: likedIds.has(row.id), reposted_by_me: repostedIds.has(row.id), is_following: momentFollowingIds.includes(row.author_id) })));
        }
        const { data: following, error: followingError } = await talkzyData.from('talkzy_moment_follows').select('followed_id').eq('follower_id', userId);
        if (!followingError && live) {
          const ids = (following || []).map(row => row.followed_id);
          setMomentFollowingIds(ids);
          setMomentRows(rows => rows.map(row => ({ ...row, is_following: ids.includes(row.author_id) })));
        }
        const { data: joined, error: joinedError } = await talkzyData.from('talkzy_moment_topic_members')
          .select('topic_name').eq('user_id', userId);
        if (!joinedError && live) setMomentJoinedTopics((joined || []).map(row => row.topic_name));
      } catch (error) {
        if (live) setMomentFeedError(error?.message || 'Could not load Moment feed. Pull down to retry.');
        console.log('Moment feed:', error?.message || error);
      } finally {
        if (live) setMomentLoading(false);
      }
    };
    loadMoments();
    return () => { live = false; };
  }, [session?.user?.id, activeTab, momentTab]);

  async function refreshMomentFeed() {
    if (!session?.user?.id) return;
    setMomentLoading(true);
    try {
      const { data, error } = await talkzyData.from('talkzy_moments')
        .select('id,author_id,author_name,author_avatar,body,media_urls,topic,created_at,like_count,comment_count,gift_count,repost_count')
        .is('deleted_at', null).order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      setMomentHasMore((data || []).length === 60);
      setMomentFeedOffset((data || []).length);
      setMomentFeedError('');
      const { data: likedRows } = await talkzyData.from('talkzy_moment_likes').select('moment_id').eq('user_id', session.user.id);
      const likedIds = new Set((likedRows || []).map(row => row.moment_id));
      const { data: repostRows } = await talkzyData.from('talkzy_moment_reposts').select('moment_id').eq('user_id', session.user.id);
      const repostedIds = new Set((repostRows || []).map(row => row.moment_id));
      const { data: followingRows } = await talkzyData.from('talkzy_moment_follows').select('followed_id').eq('follower_id', session.user.id);
      const followingIds = (followingRows || []).map(row => row.followed_id);
      setMomentFollowingIds(followingIds);
      setMomentRows((data || []).map(row => ({ ...row, liked_by_me: likedIds.has(row.id), reposted_by_me: repostedIds.has(row.id), is_following: followingIds.includes(row.author_id) })));
    } catch (error) { setMomentFeedError(error.message || 'Could not refresh moments.'); Alert.alert('Moment', error.message || 'Could not refresh moments.'); }
    finally { setMomentLoading(false); }
  }

  async function loadMoreMomentFeed() {
    if (!session?.user?.id || momentPageLoading || !momentHasMore) return;
    setMomentPageLoading(true);
    try {
      const start = momentFeedOffset;
      const { data, error } = await talkzyData.from('talkzy_moments')
        .select('id,author_id,author_name,author_avatar,body,media_urls,topic,created_at,like_count,comment_count,gift_count,repost_count')
        .is('deleted_at', null).order('created_at', { ascending: false }).range(start, start + 59);
      if (error) throw error;
      const page = data || [];
      setMomentFeedOffset(start + page.length);
      setMomentHasMore(page.length === 60);
      const { data: likedRows } = await talkzyData.from('talkzy_moment_likes')
        .select('moment_id').eq('user_id', session.user.id);
      const likedIds = new Set((likedRows || []).map(row => row.moment_id));
      const { data: repostRows } = await talkzyData.from('talkzy_moment_reposts')
        .select('moment_id').eq('user_id', session.user.id);
      const repostedIds = new Set((repostRows || []).map(row => row.moment_id));
      setMomentRows(current => {
        const existing = new Set(current.map(row => row.id));
        return [...current, ...page.filter(row => !existing.has(row.id))
          .map(row => ({ ...row, liked_by_me: likedIds.has(row.id), reposted_by_me: repostedIds.has(row.id), is_following: momentFollowingIds.includes(row.author_id) }))];
      });
    } catch (error) {
      Alert.alert('Moment', error.message || 'Could not load more moments.');
    } finally {
      setMomentPageLoading(false);
    }
  }

  async function toggleMomentRepost(item) {
    const userId = session?.user?.id;
    if (!userId || !item?.id) return;
    try {
      const { data: existing, error: readError } = await talkzyData.from('talkzy_moment_reposts')
        .select('id').eq('moment_id', item.id).eq('user_id', userId).maybeSingle();
      if (readError) throw readError;
      if (existing) {
        const { error } = await talkzyData.from('talkzy_moment_reposts').delete()
          .eq('moment_id', item.id).eq('user_id', userId);
        if (error) throw error;
      } else {
        const { error } = await talkzyData.from('talkzy_moment_reposts')
          .insert({ moment_id: item.id, user_id: userId });
        if (error) throw error;
      }
      setMomentRows(rows => rows.map(row => row.id === item.id
        ? { ...row, repost_count: Math.max(0, Number(row.repost_count || 0) + (existing ? -1 : 1)), reposted_by_me: !existing } : row));
      setPublicProfileMoments(rows => rows.map(row => row.id === item.id
        ? { ...row, repost_count: Math.max(0, Number(row.repost_count || 0) + (existing ? -1 : 1)), reposted_by_me: !existing } : row));
    } catch (error) {
      Alert.alert('Repost', error.message || 'Could not update repost.');
    }
  }

  async function deleteMoment(item) {
    if (!item?.id || item.author_id !== session?.user?.id) return;
    Alert.alert('Delete Moment?', 'This Moment will be hidden from feeds. Its gift and wallet ledger records will be preserved.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          const { error } = await talkzyData.from('talkzy_moments').update({ deleted_at: new Date().toISOString() }).eq('id', item.id).eq('author_id', session.user.id).is('deleted_at', null);
          if (error) throw error;
          setMomentRows(rows => rows.filter(row => row.id !== item.id));
          setPublicProfileMoments(rows => rows.filter(row => row.id !== item.id));
          if (momentOpenPost?.id === item.id) {
            setMomentOpenPost(null); setMomentCommentsVisible(false); setMomentImageVisible(false);
          }
        } catch (error) {
          Alert.alert('Delete Moment', error.message || 'Could not delete this Moment.');
        }
      }}
    ]);
  }

  async function reportMoment(item) {
    if (!item?.id || item.author_id === session?.user?.id) return;
    Alert.alert('Report Moment', 'Choose why you are reporting this Moment.', [
      { text: 'Spam', onPress: () => submitMomentReport(item, 'Spam') },
      { text: 'Harassment', onPress: () => submitMomentReport(item, 'Harassment') },
      { text: 'Inappropriate content', onPress: () => submitMomentReport(item, 'Inappropriate content') },
      { text: 'Scam', onPress: () => submitMomentReport(item, 'Scam') },
      { text: 'Other', onPress: () => submitMomentReport(item, 'Other') },
      { text: 'Cancel', style: 'cancel' }
    ]);
  }

  async function submitMomentReport(item, reason) {
    try {
      const { error } = await talkzyData.from('talkzy_moment_reports').insert({
        moment_id: item.id, reporter_id: session?.user?.id, reason, details: ''
      });
      if (error && !String(error.message || '').toLowerCase().includes('duplicate')) throw error;
      Alert.alert('Report submitted', 'Thank you. Our moderation team will review this Moment.');
    } catch (error) {
      Alert.alert('Report', error.message || 'Could not submit your report.');
    }
  }

  function openMomentActions(item) {
    const ownPost = item.author_id === session?.user?.id;
    const shareAction = { text: 'Share Moment', onPress: () => Share.share({ message: [item.body || 'See this Moment on TALKZY', ...(Array.isArray(item.media_urls) ? item.media_urls : [])].join('\\n') }) };
    const actions = ownPost
      ? [{ text: 'Edit text/topic', onPress: () => { setMomentEditingPost(item); setMomentDraft(item.body || ''); setMomentDraftTopic(item.topic || ''); setMomentMedia([]); setMomentComposerVisible(true); } }, shareAction, { text: 'Delete Moment', style: 'destructive', onPress: () => deleteMoment(item) }, { text: 'Cancel', style: 'cancel' }]
      : [shareAction, { text: 'Report Moment', onPress: () => reportMoment(item) }, { text: 'Cancel', style: 'cancel' }];
    Alert.alert('Moment actions', ownPost ? 'Manage your Moment.' : 'Help keep TALKZY safe.', actions);
  }

  async function chooseMomentMedia() {
    if (momentMedia.length >= 4) return Alert.alert('Media limit', 'You can add up to 4 photos.');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert('Permission required', 'Allow photo access to add photos to your moment.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 4 - momentMedia.length, quality: 0.86 });
    if (result.canceled) return;
    const assets = result.assets || [];
    const invalid = assets.find(asset => String(asset.mimeType || '').toLowerCase() !== 'image/jpeg');
    if (invalid) return Alert.alert('JPEG photos only', 'TALKZY Moment photos currently support JPEG images. Please choose JPG/JPEG photos.');
    const oversized = assets.find(asset => Number(asset.fileSize || 0) > 5 * 1024 * 1024);
    if (oversized) return Alert.alert('Image too large', 'Each Moment photo must be smaller than 5 MB.');
    setMomentMedia(current => [...current, ...assets.map(asset => asset.uri)].slice(0, 4));
  }

  async function publishMoment() {
    const userId = session?.user?.id;
    if (!userId) return Alert.alert('Sign in required', 'Please sign in to publish a moment.');
    if (!momentDraft.trim() && !momentMedia.length) return Alert.alert('Moment is empty', 'Write something or add a photo.');
    const uploadedMomentUrls = [];
    try {
      setMomentPosting(true);
      if (momentEditingPost?.id) {
        const { error } = await talkzyData.from('talkzy_moments').update({
          body: momentDraft.trim(), topic: momentDraftTopic || null
        }).eq('id', momentEditingPost.id).eq('author_id', userId);
        if (error) throw error;
        setMomentRows(rows => rows.map(row => row.id === momentEditingPost.id
          ? { ...row, body: momentDraft.trim(), topic: momentDraftTopic || null } : row));
        setPublicProfileMoments(rows => rows.map(row => row.id === momentEditingPost.id
          ? { ...row, body: momentDraft.trim(), topic: momentDraftTopic || null } : row));
        setMomentEditingPost(null);
        setMomentDraft(''); setMomentDraftTopic(''); setMomentMedia([]); setMomentComposerVisible(false);
        return;
      }
      const urls = uploadedMomentUrls;
      for (let index = 0; index < momentMedia.length; index++) {
        const uri = momentMedia[index];
        urls.push(await appwriteUploadMedia(uri, `moment-${Date.now()}-${index}.jpg`, 'image/jpeg', 5 * 1024 * 1024));
      }
      const { error } = await talkzyData.from('talkzy_moments').insert({
        author_id: userId,
        author_name: momentProfile.display_name || session?.user?.user_metadata?.display_name || 'TALKZY User',
        author_avatar: momentProfile.avatar_url || null,
        body: momentDraft.trim(),
        media_urls: urls,
        topic: momentDraftTopic || null
      });
      if (error) throw error;
      setMomentDraft(''); setMomentDraftTopic(''); setMomentMedia([]); setMomentComposerVisible(false);
      await refreshMomentFeed();
    } catch (error) {
      await Promise.all(uploadedMomentUrls.map(url => appwriteDeleteMedia(url).catch(() => null)));
      Alert.alert('Could not publish', error.message || 'Please try again.');
    }
    finally { setMomentPosting(false); }
  }

  async function toggleMomentLike(item) {
    const userId = session?.user?.id;
    if (!userId) return;
    const { data: existing, error: readError } = await talkzyData.from('talkzy_moment_likes')
      .select('moment_id').eq('moment_id', item.id).eq('user_id', userId).maybeSingle();
    if (readError) return Alert.alert('Like', readError.message);
    if (existing) {
      const { error } = await talkzyData.from('talkzy_moment_likes').delete().eq('moment_id', item.id).eq('user_id', userId);
      if (error) return Alert.alert('Like', error.message);
    } else {
      const { error } = await talkzyData.from('talkzy_moment_likes').insert({ moment_id: item.id, user_id: userId });
      if (error) return Alert.alert('Like', error.message);
    }
    setMomentRows(rows => rows.map(row => row.id === item.id ? { ...row, like_count: Math.max(0, Number(row.like_count || 0) + (existing ? -1 : 1)), liked_by_me: !existing } : row));
    setPublicProfileMoments(rows => rows.map(row => row.id === item.id ? { ...row, like_count: Math.max(0, Number(row.like_count || 0) + (existing ? -1 : 1)), liked_by_me: !existing } : row));
  }

  async function openMomentComments(item) {
    setMomentOpenPost(item); setMomentComments([]); setMomentCommentsVisible(true);
    const { data, error } = await talkzyData.from('talkzy_moment_comments')
      .select('id,user_id,user_name,body,created_at').eq('moment_id', item.id).order('created_at', { ascending: true }).limit(100);
    if (error) return Alert.alert('Comments', error.message);
    setMomentComments(data || []);
  }

  async function sendMomentComment() {
    const userId = session?.user?.id;
    if (!userId || !momentOpenPost?.id || !momentCommentDraft.trim()) return;
    const { error } = await talkzyData.from('talkzy_moment_comments').insert({
      moment_id: momentOpenPost.id, user_id: userId,
      user_name: momentProfile.display_name || 'TALKZY User', body: momentCommentDraft.trim()
    });
    if (error) return Alert.alert('Comment', error.message);
    setMomentCommentDraft('');
    await openMomentComments(momentOpenPost);
    setMomentRows(rows => rows.map(row => row.id === momentOpenPost.id ? { ...row, comment_count: Number(row.comment_count || 0) + 1 } : row));
    setPublicProfileMoments(rows => rows.map(row => row.id === momentOpenPost.id ? { ...row, comment_count: Number(row.comment_count || 0) + 1 } : row));
  }

  async function toggleMomentFollow(authorId) {
    const userId = session?.user?.id;
    if (!userId || !authorId || authorId === userId) return;
    const following = momentFollowingIds.includes(authorId);
    if (following) {
      const { error } = await talkzyData.from('talkzy_moment_follows').delete().eq('follower_id', userId).eq('followed_id', authorId);
      if (error) return Alert.alert('Follow', error.message);
      setMomentFollowingIds(items => items.filter(id => id !== authorId));
    } else {
      const { error } = await talkzyData.from('talkzy_moment_follows').insert({ follower_id: userId, followed_id: authorId });
      if (error) return Alert.alert('Follow', error.message);
      setMomentFollowingIds(items => [...items, authorId]);
    }
    setMomentRows(rows => rows.map(row => row.author_id === authorId ? { ...row, is_following: !following } : row));
  }

  async function toggleMomentTopic(topicName) {
    const userId = session?.user?.id;
    if (!userId) return;
    const joined = momentJoinedTopics.includes(topicName);
    if (joined) {
      const { error } = await talkzyData.from('talkzy_moment_topic_members').delete().eq('user_id', userId).eq('topic_name', topicName);
      if (error) return Alert.alert('Topic', error.message);
      setMomentJoinedTopics(items => items.filter(name => name !== topicName));
    } else {
      const { error } = await talkzyData.from('talkzy_moment_topic_members').insert({ user_id: userId, topic_name: topicName });
      if (error) return Alert.alert('Topic', error.message);
      setMomentJoinedTopics(items => [...items, topicName]);
    }
  }

  function momentTime(value) {
    const date = value ? new Date(value) : new Date();
    const diff = Math.max(0, Date.now() - date.getTime());
    if (diff < 3600000) return Math.max(1, Math.floor(diff / 60000)) + 'm';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h';
    return date.toLocaleDateString();
  }

  function renderMomentNavigation() {
    return (
      <View style={{ height: 43, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, backgroundColor: '#E5F9F2', overflow: 'hidden' }}>
        <Svg pointerEvents="none" width="100%" height="43" viewBox="0 0 360 43" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Defs><SvgLinearGradient id="momentHeaderGradient" x1="0%" y1="0%" x2="100%" y2="0%"><Stop offset="0%" stopColor="#D9FFF0" /><Stop offset="48%" stopColor="#E9F8FF" /><Stop offset="100%" stopColor="#E2FFE9" /></SvgLinearGradient></Defs>
          <Rect x="0" y="0" width="360" height="43" fill="url(#momentHeaderGradient)" />
        </Svg>
        {['Follow', 'Trending', 'Topic'].map(item => {
          const active = momentTab === item;
          return <TouchableOpacity key={item} activeOpacity={0.85} onPress={() => setMomentTab(item)} style={{ flex: 1, height: 43, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: active ? '#101714' : '#71817C', fontSize: active ? 18 : 15, fontWeight: active ? '900' : '600' }}>{item}</Text>
            {active && <View style={{ position: 'absolute', bottom: 0, width: 32, height: 3, borderRadius: 3, backgroundColor: '#19D7B3' }} />}
          </TouchableOpacity>;
        })}
      </View>
    );
  }

  async function sendMomentGift() {
    const userId = session?.user?.id;
    if (!userId || !momentOpenPost?.id || momentGiftSending) return;
    if (!momentGiftCatalog.some(gift => gift.gift_name === momentGiftName && Number(gift.moment_price) > 0)) {
      return Alert.alert('Gift catalogue unavailable', 'Please refresh Moment and try again.');
    }
    const quantity = Number(momentGiftQuantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 7777) {
      return Alert.alert('Invalid quantity', 'Choose a quantity from 1 to 7777.');
    }
    if (momentOpenPost.author_id === userId) {
      return Alert.alert('Gift', 'You cannot send a gift to your own Moment.');
    }
    setMomentGiftSending(true);
    try {
      const { data, error } = await talkzyData.rpc('talkzy_moment_send_gift', {
        p_moment_id: momentOpenPost.id,
        p_gift_name: momentGiftName,
        p_quantity: quantity
      });
      if (error) throw error;
      const newBalance = Number(data?.balance);
      if (Number.isFinite(newBalance)) setWalletBalance(newBalance);
      const updatedPost = {
        ...momentOpenPost,
        gift_count: Number(momentOpenPost.gift_count || 0) + quantity
      };
      setMomentOpenPost(updatedPost);
      setMomentRows(rows => rows.map(row => row.id === updatedPost.id
        ? { ...row, gift_count: updatedPost.gift_count } : row));
      setPublicProfileMoments(rows => rows.map(row => row.id === updatedPost.id
        ? { ...row, gift_count: updatedPost.gift_count } : row));
      setMomentGiftVisible(false);
      setMomentGiftQuantity('1');
      Alert.alert('Gift sent', `${momentGiftName} × ${quantity} sent successfully.`);
    } catch (error) {
      const message = String(error?.message || error);
      if (message.includes('INSUFFICIENT_COINS')) {
        Alert.alert('Not enough Gold Coins', 'Your wallet balance is too low for this gift.');
      } else if (message.includes('CANNOT_GIFT_OWN_MOMENT')) {
        Alert.alert('Gift', 'You cannot send a gift to your own Moment.');
      } else {
        Alert.alert('Gift failed', message);
      }
    } finally {
      setMomentGiftSending(false);
    }
  }

  function renderMomentPost(item) {
    const media = Array.isArray(item.media_urls) ? item.media_urls : [];
    return <View key={item.id} style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#F0F2F2' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {item.author_avatar ? <Image source={{ uri: item.author_avatar }} style={{ width: 38, height: 38, borderRadius: 19, marginRight: 9, borderWidth: 1.5, borderColor: '#20D6B5' }} /> : <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#E5F4EF', alignItems: 'center', justifyContent: 'center', marginRight: 9 }}><Text style={{ fontSize: 19 }}>👤</Text></View>}
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: '#222B29', fontSize: 13, fontWeight: '800' }}>{item.author_name || 'TALKZY User'}</Text>
          <Text style={{ color: '#8A9692', fontSize: 10, marginTop: 2 }}>{momentTime(item.created_at)} · 🌐</Text>
        </View>
        {item.author_id !== session?.user?.id && <TouchableOpacity onPress={() => toggleMomentFollow(item.author_id)} style={{ borderWidth: 1, borderColor: '#21D6B2', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 4, marginRight: 8 }}><Text style={{ color: '#17B99B', fontSize: 10, fontWeight: '800' }}>{momentFollowingIds.includes(item.author_id) ? 'Following' : 'Follow'}</Text></TouchableOpacity>}
        <TouchableOpacity onPress={() => openMomentActions(item)}><Text style={{ color: '#77817E', fontSize: 20 }}>⋮</Text></TouchableOpacity>
      </View>
      {!!item.topic && <View style={{ alignSelf: 'flex-start', backgroundColor: '#E7F8F1', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginTop: 8 }}><Text style={{ color: '#20A98E', fontSize: 10, fontWeight: '700' }}>▸ {item.topic}</Text></View>}
      {!!item.body && <Text style={{ color: '#333B38', fontSize: 13, lineHeight: 19, marginTop: 8 }}>{item.body}</Text>}
      {!!media.length && <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, marginHorizontal: -2 }}>
        {media.slice(0, 4).map((uri, index) => <TouchableOpacity key={uri + index} activeOpacity={0.9} onPress={() => { setMomentOpenPost({ ...item, _mediaIndex: index }); setMomentImageVisible(true); }} style={{ width: media.length === 1 ? '100%' : '50%', height: media.length === 1 ? 230 : 132, padding: 2 }}>
          <Image source={{ uri }} resizeMode="cover" style={{ width: '100%', height: '100%', borderRadius: 5, backgroundColor: '#EEF1EF' }} />
        </TouchableOpacity>)}
      </View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 9 }}>
        <TouchableOpacity onPress={() => toggleMomentRepost(item)} style={{ flexDirection: 'row', alignItems: 'center', minWidth: 54 }}><HtmlCssIcon name="refresh" size={22} color={item.reposted_by_me ? '#20B99B' : '#F7D98B'} /><Text style={{ color: '#87918D', fontSize: 10, marginLeft: 4 }}>{Number(item.repost_count || 0)}</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => openMomentComments(item)} style={{ flexDirection: 'row', alignItems: 'center', minWidth: 54 }}><Text style={{ color: '#8C9692', fontSize: 14 }}>▢</Text><Text style={{ color: '#87918D', fontSize: 10, marginLeft: 4 }}>{Number(item.comment_count || 0)}</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => toggleMomentLike(item)} style={{ flexDirection: 'row', alignItems: 'center', minWidth: 54 }}><Text style={{ color: item.liked_by_me ? '#F15C78' : '#8C9692', fontSize: 15 }}>♡</Text><Text style={{ color: '#87918D', fontSize: 10, marginLeft: 4 }}>{Number(item.like_count || 0)}</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => { setMomentOpenPost(item); setMomentGiftName(momentGiftCatalog[0]?.gift_name || 'Rose'); setMomentGiftQuantity('1'); setMomentGiftVisible(true); }} style={{ flexDirection: 'row', alignItems: 'center', minWidth: 42 }}><HtmlCssIcon name="members" size={22} color="#F7D98B" /><Text style={{ color: '#87918D', fontSize: 10, marginLeft: 4 }}>{Number(item.gift_count || 0)}</Text></TouchableOpacity>
      </View>
    </View>;
  }

  function renderMomentContent() {
    if (momentTab === 'Topic' && momentSelectedTopic) {
      const topicFeed = momentRows.filter(row => row.topic === momentSelectedTopic.name);
      return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EEF1EF' }}>
          <TouchableOpacity onPress={() => setMomentSelectedTopic(null)}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
          <Text style={{ color: '#26312D', fontSize: 15, fontWeight: '900', flex: 1 }}>{momentSelectedTopic.name}</Text>
          <TouchableOpacity onPress={() => toggleMomentTopic(momentSelectedTopic.name)} style={{ backgroundColor: '#20D9B5', borderRadius: 14, paddingHorizontal: 13, paddingVertical: 6 }}><Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>{momentJoinedTopics.includes(momentSelectedTopic.name) ? 'Joined' : '+ Join'}</Text></TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', height: 38, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F2F1' }}>
          {['Hot', 'New'].map(tab => <TouchableOpacity key={tab} onPress={() => setMomentTopicSubtab(tab)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: momentTopicSubtab === tab ? '#202A25' : '#8A9690', fontSize: 12, fontWeight: '800' }}>{tab}</Text>{momentTopicSubtab === tab && <View style={{ position: 'absolute', bottom: 0, width: 28, height: 2, backgroundColor: '#20D9B5' }} />}</TouchableOpacity>)}
        </View>
        {topicFeed.length ? topicFeed.slice().sort((a,b) => momentTopicSubtab === 'Hot' ? Number(b.like_count || 0) - Number(a.like_count || 0) : new Date(b.created_at) - new Date(a.created_at)).map(renderMomentPost) : <View style={{ alignItems: 'center', paddingTop: 65 }}><Text style={{ fontSize: 30 }}>{momentSelectedTopic.icon}</Text><Text style={{ color: '#4B5751', fontWeight: '800', marginTop: 8 }}>No posts in this topic yet</Text></View>}
        {momentHasMore && <TouchableOpacity disabled={momentPageLoading} onPress={loadMoreMomentFeed} style={{ padding: 16, alignItems: 'center' }}><Text style={{ color: '#18B99B', fontSize: 12, fontWeight: '900' }}>{momentPageLoading ? 'Loading…' : 'Load more topic posts'}</Text></TouchableOpacity>}
      </View>;
    }
    if (momentTab === 'Topic') {
      const categories = ['Popular', 'New', 'Talkzy', 'Sports', 'Daily'];
      const topics = momentTopics.filter(item => momentTopicFilter === 'Joined' ? momentJoinedTopics.includes(item.name) : momentTopicFilter === 'Popular' ? true : momentTopicFilter === 'New' ? ['Happy new year', 'Spring', 'Music'].includes(item.name) : momentTopicFilter === 'Sports' ? item.category === 'Sports' : momentTopicFilter === 'Talkzy' ? item.category === 'Talkzy' : item.category === 'Daily');
      return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 42 }} contentContainerStyle={{ paddingHorizontal: 10, alignItems: 'center' }}>
          {['Joined', ...categories].map(name => <TouchableOpacity key={name} onPress={() => setMomentTopicFilter(name)} style={{ paddingHorizontal: 11, paddingVertical: 8, borderRadius: 15, backgroundColor: momentTopicFilter === name ? '#20D9B5' : '#F0F5F2', marginRight: 7 }}><Text style={{ color: momentTopicFilter === name ? '#FFFFFF' : '#65736D', fontSize: 11, fontWeight: '800' }}>{name}</Text></TouchableOpacity>)}
        </ScrollView>
        <View style={{ paddingHorizontal: 13, paddingTop: 7, paddingBottom: 3, flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#252E2B', fontSize: 13, fontWeight: '900' }}>Topics to explore</Text><Text style={{ color: '#9AA49F', fontSize: 10 }}>{topics.length} topics</Text></View>
        {topics.map(item => <View key={item.name} style={{ minHeight: 66, paddingHorizontal: 13, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F3F2', flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={() => { setMomentSelectedTopic(item); setMomentTopicSubtab('Hot'); }} style={{ width: 46, height: 46, borderRadius: 8, backgroundColor: '#EEF8F4', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}><Text style={{ fontSize: 25 }}>{item.icon}</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => { setMomentSelectedTopic(item); setMomentTopicSubtab('Hot'); }} style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: '#29312E', fontSize: 12, fontWeight: '800' }}>{item.name}</Text><Text numberOfLines={2} style={{ color: '#9AA49F', fontSize: 9, marginTop: 3 }}>{item.description}</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => toggleMomentTopic(item.name)} style={{ minWidth: 53, alignItems: 'center', borderWidth: 1, borderColor: '#20D9B5', borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5, marginLeft: 5 }}><Text style={{ color: '#18B99B', fontSize: 10, fontWeight: '800' }}>{momentJoinedTopics.includes(item.name) ? 'Joined' : '+ Join'}</Text></TouchableOpacity>
        </View>)}
      </View>;
    }
    const feed = momentTab === 'Follow' ? momentRows.filter(item => item.author_id === session?.user?.id || momentFollowingIds.includes(item.author_id)) : momentRows.slice().sort((a, b) => (Number(b.like_count || 0) + Number(b.comment_count || 0) * 2) - (Number(a.like_count || 0) + Number(a.comment_count || 0) * 2));
    return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {momentLoading && <ActivityIndicator color="#20CFAE" style={{ marginTop: 18 }} />}
      {!momentLoading && !feed.length && <View style={{ alignItems: 'center', paddingHorizontal: 30, paddingTop: 48 }}><Text style={{ fontSize: 32 }}>🌿</Text><Text style={{ color: '#3C4843', fontSize: 14, fontWeight: '800', marginTop: 8 }}>{momentTab === 'Follow' ? 'Your moments feed is quiet' : 'No moments yet'}</Text><Text style={{ color: '#97A19C', fontSize: 11, textAlign: 'center', marginTop: 5 }}>Be the first to share a photo or a thought with the TALKZY community.</Text></View>}
      {!!momentFeedError && <TouchableOpacity onPress={refreshMomentFeed} style={{ padding: 14, alignItems: 'center' }}><Text style={{ color: '#C65C5C', fontSize: 11 }}>{momentFeedError} · Tap to retry</Text></TouchableOpacity>}
      {feed.map(renderMomentPost)}
      {momentHasMore && <TouchableOpacity disabled={momentPageLoading} onPress={loadMoreMomentFeed} style={{ padding: 16, alignItems: 'center' }}><Text style={{ color: '#18B99B', fontSize: 12, fontWeight: '900' }}>{momentPageLoading ? 'Loading…' : 'Load more Moments'}</Text></TouchableOpacity>}
    </View>;
  }

  function renderMoment() {
    return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>{renderMomentNavigation()}{renderMomentContent()}</View>;
  }

  // =========================================
  // MESSAGE SECTION
  // =========================================

  async function searchMessageFriends(query) {
    const userId = session?.user?.id;
    const value = String(query || '').trim();
    if (!userId || value.length < 2) {
      setFriendSearchResults([]);
      return;
    }
    const safeValue = value.replace(/[,%()]/g, ' ').trim();
    if (!safeValue) return setFriendSearchResults([]);
    setFriendSearchLoading(true);
    try {
      const nameRequest = talkzyData.from('talkzy_profiles')
        .select('id,display_name,avatar_url,talkzy_id,gender')
        .ilike('display_name', '%' + safeValue + '%')
        .neq('id', userId).limit(15);
      const idRequest = talkzyData.from('talkzy_profiles')
        .select('id,display_name,avatar_url,talkzy_id,gender')
        .ilike('talkzy_id', '%' + safeValue + '%')
        .neq('id', userId).limit(15);
      const [names, ids] = await Promise.all([nameRequest, idRequest]);
      if (names.error) throw names.error;
      if (ids.error) throw ids.error;
      const combined = [...(names.data || []), ...(ids.data || [])];
      const unique = [...new Map(combined.map(person => [person.id, person])).values()];
      setFriendSearchResults(unique.filter(person =>
        !messageFriends.some(friend => friend.friend_id === person.id)
      ));
    } catch (error) {
      Alert.alert('Friend search', error.message || 'Could not search users.');
    } finally {
      setFriendSearchLoading(false);
    }
  }

  async function sendMessageFriendRequest(person) {
    const userId = session?.user?.id;
    if (!userId || !person?.id || person.id === userId) return;
    if (messageFriends.some(friend => friend.friend_id === person.id)) {
      return Alert.alert('Already friends', 'This person is already in your friend list.');
    }
    const existing = friendRequests.find(item =>
      (item.sender_id === userId && item.recipient_id === person.id) ||
      (item.sender_id === person.id && item.recipient_id === userId)
    );
    if (existing?.status === 'pending') {
      return Alert.alert('Request pending', 'A friend request already exists between you.');
    }
    try {
      const { data, error } = await talkzyData.from('talkzy_friend_requests')
        .insert({ sender_id: userId, recipient_id: person.id, status: 'pending' })
        .select('id,sender_id,recipient_id,status,created_at').single();
      if (error) throw error;
      setFriendRequests(current => [...current, {
        ...data, otherUser: person, direction: 'sent'
      }]);
      Alert.alert('Friend request sent', 'Your friend request has been sent.');
    } catch (error) {
      Alert.alert('Friend request', error.message || 'Could not send the request.');
    }
  }

  async function updateMessageFriendRequest(item, status) {
    const userId = session?.user?.id;
    if (!userId || !item?.id || item.direction !== 'received' || item.status !== 'pending') return;
    const { error } = await talkzyData.from('talkzy_friend_requests')
      .update({ status }).eq('id', item.id).eq('recipient_id', userId);
    if (error) return Alert.alert('Friend request', error.message);
    setFriendRequests(current => current.map(row => row.id === item.id ? { ...row, status } : row));
    if (status === 'accepted') {
      setMessageCenterRefreshKey(value => value + 1);
    }
  }

  async function markMessageConversationRead(personId) {
    const userId = session?.user?.id;
    if (!userId || !personId) return;
    const { error } = await talkzyData.from('talkzy_direct_messages')
      .update({ read_at: new Date().toISOString() })
      .eq('recipient_id', userId).eq('sender_id', personId).is('read_at', null);
    if (error) console.log('Message read status:', error.message);
    setDirectMessages(current => current.map(row =>
      row.sender_id === personId && row.recipient_id === userId && !row.read_at
        ? { ...row, read_at: new Date().toISOString() } : row
    ));
  }

  function clearMessageUnread() {
    const userId = session?.user?.id;
    if (!userId) return;
    Alert.alert('Tips', 'Confirm to clear the unread status of all chats?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => {
        try {
          const now = new Date().toISOString();
          const [notifications, messages] = await Promise.all([
            talkzyData.from('talkzy_user_notifications').update({ is_read: true })
              .eq('user_id', userId).eq('is_read', false),
            talkzyData.from('talkzy_direct_messages').update({ read_at: now })
              .eq('recipient_id', userId).is('read_at', null)
          ]);
          if (notifications.error) throw notifications.error;
          if (messages.error) throw messages.error;
          setSystemNotifications(current => current.map(row => ({ ...row, is_read: true })));
          setDirectMessages(current => current.map(row =>
            row.recipient_id === userId ? { ...row, read_at: row.read_at || now } : row
          ));
          setMessageClearMode(false);
        } catch (error) {
          Alert.alert('Clear', error.message || 'Could not clear unread items.');
        }
      }}
    ]);
  }

  function renderMessageNavigation() {
    const subPage = showFriendRequestsPage || showFriendSearchPage || !!messageDetailType;
    const pageTitle = showFriendRequestsPage ? 'Friend request'
      : showFriendSearchPage ? 'Add new friend'
      : messageDetailType === 'system' ? 'System Notification'
      : messageDetailType === 'official' ? 'Official Announcement'
      : messageDetailType === 'moment' ? 'Moment Notification' : '';
    const goBack = () => {
      if (showFriendRequestsPage) setShowFriendRequestsPage(false);
      else if (showFriendSearchPage) { setShowFriendSearchPage(false); setFriendSearchText(''); setFriendSearchResults([]); }
      else setMessageDetailType(null);
    };
    return (
      <View style={{ height: subPage ? 54 : 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: subPage ? 14 : 18, backgroundColor: subPage ? '#FFFFFF' : '#E5FFF4', overflow: 'hidden' }}>
        {!subPage ? (
          <Svg pointerEvents="none" width="100%" height="60" viewBox="0 0 360 60" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0 }}>
            <Defs><SvgLinearGradient id="messageHeaderGradientV2" x1="0%" y1="0%" x2="100%" y2="0%"><Stop offset="0%" stopColor="#D8FFF0" /><Stop offset="52%" stopColor="#E5F9FF" /><Stop offset="100%" stopColor="#DFFFF0" /></SvgLinearGradient></Defs>
            <Rect x="0" y="0" width="360" height="60" fill="url(#messageHeaderGradientV2)" />
          </Svg>
        ) : null}
        {subPage ? (
          <>
            <TouchableOpacity onPress={goBack} hitSlop={{top:10,bottom:10,left:10,right:10}} style={{ width: 36, height: 42, alignItems: 'flex-start', justifyContent: 'center' }}>
              <HtmlCssIcon name="back" size={22} color="#F7D98B" />
            </TouchableOpacity>
            <Text numberOfLines={1} style={{ color: '#171D1B', fontSize: 16, fontWeight: '800', flex: 1, textAlign: 'center' }}>{pageTitle}</Text>
            {showFriendRequestsPage ? (
              <TouchableOpacity onPress={clearMessageUnread} style={{ minWidth: 42, alignItems: 'flex-end', justifyContent: 'center' }}>
                <Text style={{ color: '#737D78', fontSize: 12, fontWeight: '500' }}>Clear</Text>
              </TouchableOpacity>
            ) : <View style={{ width: 36 }} />}
          </>
        ) : (
          <>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', height: '100%' }}>
              {['Message', 'Friends'].map(item => {
                const active = messageTab === item;
                return (
                  <TouchableOpacity key={item} activeOpacity={0.85} onPress={() => { setMessageTab(item); setMessageClearMode(false); }} style={{ minWidth: item === 'Message' ? 94 : 78, marginLeft: item === 'Friends' ? 9 : 0, height: '100%', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 2 }}>
                    <Text style={{ color: active ? '#111715' : '#87948E', fontSize: active ? 20 : 15, fontWeight: active ? '900' : '600' }}>{item === 'Friends' ? 'Friend' : item}</Text>
                    {active && <View style={{ position: 'absolute', bottom: 8, left: 0, width: item === 'Message' ? 34 : 27, height: 3, borderRadius: 3, backgroundColor: '#20D8B2' }} />}
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity onPress={clearMessageUnread} activeOpacity={0.8} style={{ height: 25, borderWidth: 1, borderColor: '#D5E5DF', borderRadius: 13, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', marginRight: 12, backgroundColor: 'rgba(255,255,255,0.28)' }}>
              <HtmlCssIcon name="members" size={22} color="#F7D98B" />
              <Text style={{ color: '#87958F', fontSize: 10, fontWeight: '600' }}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setShowFriendSearchPage(true); setFriendSearchText(''); setFriendSearchResults([]); }} activeOpacity={0.8} style={{ width: 29, height: 42, alignItems: 'center', justifyContent: 'center' }}>
              <HtmlCssIcon name="profile" size={22} color="#F7D98B" />
              <Text style={{ position: 'absolute', right: 0, top: 8, color: '#101A16', fontSize: 12, fontWeight: '900' }}>＋</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    );
  }

  function renderMessageAvatar(person, size = 46) {
    return person?.avatar_url
      ? <Image source={{ uri: person.avatar_url }} style={{ width: size, height: size, borderRadius: size / 2, marginRight: 12, backgroundColor: '#F0F3F1' }} />
      : <View style={{ width: size, height: size, borderRadius: size / 2, marginRight: 12, backgroundColor: '#EAF3EF', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#93A39B', fontSize: size * 0.45 }}>●</Text></View>;
  }

  function renderMessageContent() {
    const currentUserId = session?.user?.id;
    const relativeTime = value => {
      if (!value) return '';
      const date = new Date(value);
      const diff = Math.max(0, Date.now() - date.getTime());
      if (diff < 60000) return 'now';
      if (diff < 3600000) return Math.floor(diff / 60000) + 'm';
      if (diff < 86400000) return Math.floor(diff / 3600000) + 'h';
      if (diff < 604800000) return Math.floor(diff / 86400000) + ' days ago';
      return date.toLocaleDateString([], { month: 'numeric', day: 'numeric' });
    };
    const conversations = Object.values(directMessages.reduce((groups, message) => {
      const personId = message.sender_id === currentUserId ? message.recipient_id : message.sender_id;
      if (!personId) return groups;
      const existing = groups[personId];
      if (!existing || new Date(message.created_at || 0) > new Date(existing.latest.created_at || 0)) {
        groups[personId] = { user: message.otherUser, latest: message, unread: existing?.unread || 0, personId };
      }
      if (!message.read_at && message.recipient_id === currentUserId) groups[personId].unread += 1;
      return groups;
    }, {})).sort((a,b) => new Date(b.latest.created_at || 0) - new Date(a.latest.created_at || 0));
    const openConversation = person => {
      const personId = person?.id || person?.friend_id;
      if (!personId) return;
      setSelectedRoomChatUser({ ...(person || {}), id: personId });
      markMessageConversationRead(personId);
    };
    const badge = (label, background, color = '#FFFFFF') => (
      <View style={{ backgroundColor: background, borderRadius: 5, paddingHorizontal: 4, paddingVertical: 1, marginLeft: 4 }}>
        <Text style={{ color, fontSize: 8, fontWeight: '900' }}>{label}</Text>
      </View>
    );
    const notificationIcon = (kind) => {
      const styles = kind === 'system'
        ? { bg: '#DDF1FF', fg: '#42A9F5', glyph: '◖))' }
        : kind === 'official'
        ? { bg: '#D9FFF1', fg: '#20C99C', glyph: 'Talk' }
        : { bg: '#EEE2FF', fg: '#9861E8', glyph: '◈' };
      return <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: styles.bg, alignItems: 'center', justifyContent: 'center', marginRight: 13 }}><Text style={{ color: styles.fg, fontSize: kind === 'official' ? 13 : 21, fontWeight: '900' }}>{styles.glyph}</Text></View>;
    };
    const notificationRow = (type, title, preview, time, unread, onPress) => (
      <TouchableOpacity key={type} activeOpacity={0.78} onPress={onPress} style={{ minHeight: 75, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19, paddingVertical: 8, backgroundColor: 'transparent' }}>
        {notificationIcon(type)}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: '#303633', fontSize: 14, fontWeight: '800' }}>{title}</Text>
          <Text numberOfLines={1} style={{ color: '#A2AAA6', fontSize: 11, marginTop: 4 }}>{preview || ' '}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', justifyContent: 'center', marginLeft: 6 }}>
          <Text style={{ color: '#B6BDB9', fontSize: 10 }}>{time}</Text>
          {unread > 0 ? <View style={{ minWidth: 15, height: 15, borderRadius: 8, backgroundColor: '#F44352', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, marginTop: 5 }}><Text style={{ color: '#FFFFFF', fontSize: 9, fontWeight: '900' }}>{unread > 99 ? '99+' : unread}</Text></View> : null}
        </View>
      </TouchableOpacity>
    );
    if (showFriendRequestsPage) {
      const requests = friendRequests.slice().sort((a,b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      return (
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View>
            {requests.map(item => (
              <View key={item.id} style={{ minHeight: 74, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 8, backgroundColor: '#FFFFFF' }}>
                <TouchableOpacity onPress={()=>openPublicProfile(item.otherUser)}>{renderMessageAvatar(item.otherUser, 43)}</TouchableOpacity>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text numberOfLines={1} style={{ color: '#303633', fontSize: 12, fontWeight: '700', flexShrink: 1 }}>{item.otherUser?.display_name || 'TALKZY User'}</Text>
                  </View>
                  <Text style={{ color: '#B0B7B3', fontSize: 10, marginTop: 4 }}>Let's make friends</Text>
                </View>
                {item.status === 'pending' && item.direction === 'received' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TouchableOpacity onPress={() => updateMessageFriendRequest(item, 'accepted')} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 13, backgroundColor: '#E7F8F1', marginRight: 4 }}><Text style={{ color: '#18B996', fontSize: 10, fontWeight: '800' }}>Accept</Text></TouchableOpacity>
                    <TouchableOpacity onPress={() => updateMessageFriendRequest(item, 'declined')} style={{ paddingHorizontal: 6, paddingVertical: 7 }}><Text style={{ color: '#A1AAA5', fontSize: 10 }}>×</Text></TouchableOpacity>
                  </View>
                ) : (
                  <Text style={{ color: '#A4ADA8', fontSize: 10, marginLeft: 7 }}>{item.status === 'accepted' ? 'Accepted' : item.status === 'declined' ? 'Expired' : 'Added'}</Text>
                )}
              </View>
            ))}
            {!requests.length ? <Text style={{ color: '#AAB2AE', textAlign: 'center', padding: 28, fontSize: 12 }}>No friend requests yet.</Text> : null}
          </View>
        </View>
      );
    }
    if (showFriendSearchPage) {
      return (
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{ height: 42, marginHorizontal: 15, marginTop: 8, marginBottom: 12, borderRadius: 22, backgroundColor: '#F0F3F2', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13 }}>
            <HtmlCssIcon name="search" size={22} color="#F7D98B" />
            <TextInput value={friendSearchText} onChangeText={value => { setFriendSearchText(value); }} onSubmitEditing={() => searchMessageFriends(friendSearchText)} placeholder="Search username/ID" placeholderTextColor="#B8C0BC" returnKeyType="search" style={{ flex: 1, color: '#303A35', fontSize: 12, paddingVertical: 0 }} />
            <TouchableOpacity onPress={() => { setFriendSearchText(''); setFriendSearchResults([]); }}><Text style={{ color: '#7E8983', fontSize: 12 }}>Cancel</Text></TouchableOpacity>
          </View>
          <View style={{ paddingHorizontal: 17, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: '#A2AAA6', fontSize: 11, fontWeight: '600' }}>History</Text>
            <TouchableOpacity onPress={() => setFriendSearchResults([])}><HtmlCssIcon name="history" size={22} color="#F7D98B" /></TouchableOpacity>
          </View>
          <View style={{ flex: 1 }}>
            {friendSearchLoading ? <ActivityIndicator color="#20CFAE" style={{ marginTop: 18 }} /> : null}
            {friendSearchResults.map(person => (
              <View key={person.id} style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 }}>
                <TouchableOpacity onPress={()=>openPublicProfile(person)}>{renderMessageAvatar(person, 43)}</TouchableOpacity>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <TouchableOpacity onPress={()=>openPublicProfile(person)}><Text numberOfLines={1} style={{ color: '#303633', fontSize: 12, fontWeight: '700' }}>{person.display_name || 'TALKZY User'}</Text></TouchableOpacity>
                  <Text style={{ color: '#A2AAA6', fontSize: 10, marginTop: 3 }}>ID:{person.talkzy_id || '—'}</Text>
                </View>
                <TouchableOpacity onPress={() => sendMessageFriendRequest(person)} style={{ width: 33, height: 33, borderRadius: 17, backgroundColor: '#E9F9F3', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#20C99C', fontSize: 18 }}>＋</Text></TouchableOpacity>
              </View>
            ))}
            {!friendSearchLoading && friendSearchText.trim().length >= 2 && !friendSearchResults.length ? <Text style={{ color: '#AAB2AE', textAlign: 'center', padding: 24, fontSize: 12 }}>No users found.</Text> : null}
          </View>
        </View>
      );
    }
    if (messageDetailType) {
      const rows = messageDetailType === 'system' ? systemNotifications
        : messageDetailType === 'official' ? officialAnnouncements : momentNotifications;
      return (
        <View style={{ flex: 1, backgroundColor: '#F7F8FA' }}>
          <View>
            {rows.map(item => (
              <View key={item.id} style={{ backgroundColor: '#FFFFFF', borderRadius: 3, marginBottom: 18, paddingHorizontal: 12, paddingTop: 11, paddingBottom: 12 }}>
                {messageDetailType === 'moment' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 9 }}>
                    <TouchableOpacity onPress={()=>openPublicProfile(item.actor)}>{renderMessageAvatar(item.actor, 37)}</TouchableOpacity>
                    <TouchableOpacity onPress={()=>openPublicProfile(item.actor)} style={{flex:1}}><Text style={{ color: '#303633', fontSize: 12, fontWeight: '700' }}>{item.actor?.display_name || 'TALKZY User'}</Text></TouchableOpacity>
                  </View>
                ) : null}
                <Text style={{ color: '#333B37', fontSize: 13, fontWeight: '700' }}>{item.title || (messageDetailType === 'system' ? 'TALKZY System' : messageDetailType === 'official' ? 'Official Announcement' : 'Moment activity')}</Text>
                <Text style={{ color: '#929B96', fontSize: 11, lineHeight: 17, marginTop: 8 }}>{item.body || (messageDetailType === 'moment' ? item.event_type : '')}</Text>
                <Text style={{ color: '#A5ADA9', fontSize: 9, marginTop: 9 }}>{relativeTime(item.created_at || item.published_at)}</Text>
                {messageDetailType === 'system' ? <TouchableOpacity onPress={async () => {
                  const { error } = await talkzyData.from('talkzy_user_notifications').update({ is_read: true }).eq('id', item.id).eq('user_id', currentUserId);
                  if (error) Alert.alert('Notification', error.message);
                  else setSystemNotifications(current => current.map(row => row.id === item.id ? { ...row, is_read: true } : row));
                }} style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 0.7, borderTopColor: '#EEF0EF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: '#6F7974', fontSize: 11 }}>View Now</Text><HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" /></TouchableOpacity> : null}
              </View>
            ))}
            {!rows.length ? <Text style={{ color: '#AAB2AE', textAlign: 'center', padding: 28, fontSize: 12 }}>No notifications yet.</Text> : null}
          </View>
        </View>
      );
    }
    if (messageTab === 'Message') {
      const unreadSystem = systemNotifications.filter(item => !item.is_read).length;
      const unreadMoments = momentNotifications.length;
      return (
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <Svg pointerEvents="none" width="100%" height="190" viewBox="0 0 360 190" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0 }}>
            <Defs><SvgLinearGradient id="messageBodyFadeV2" x1="0%" y1="0%" x2="0%" y2="100%"><Stop offset="0%" stopColor="#E6FFF5" stopOpacity="0.82" /><Stop offset="72%" stopColor="#F5FFFB" stopOpacity="0.5" /><Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" /></SvgLinearGradient></Defs>
            <Rect x="0" y="0" width="360" height="190" fill="url(#messageBodyFadeV2)" />
          </Svg>
          {notificationRow('system', 'System Notification', systemNotifications[0]?.body || 'Play Lucky777 for free!', relativeTime(systemNotifications[0]?.created_at), unreadSystem, () => setMessageDetailType('system'))}
          {notificationRow('official', 'Official Announcement', officialAnnouncements[0]?.body || 'Happy Victory Day, Bangladesh!', relativeTime(officialAnnouncements[0]?.published_at || officialAnnouncements[0]?.created_at), 0, () => setMessageDetailType('official'))}
          {notificationRow('moment', 'Moment Notification', momentNotifications[0]?.body || 'BLACK mentioned you', relativeTime(momentNotifications[0]?.created_at), unreadMoments, () => setMessageDetailType('moment'))}
          {conversations.map(conversation => (
            <TouchableOpacity key={conversation.personId} onPress={() => openConversation({ ...(conversation.user || {}), id: conversation.personId })} activeOpacity={0.76} style={{ minHeight: 76, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19, paddingVertical: 8, backgroundColor: 'transparent' }}>
              <TouchableOpacity onPress={e=>{e.stopPropagation();openPublicProfile(conversation.user);}}>{renderMessageAvatar(conversation.user, 47)}</TouchableOpacity>
              <View style={{ flex: 1, minWidth: 0 }}>
                <TouchableOpacity onPress={e=>{e.stopPropagation();openPublicProfile(conversation.user);}}><Text numberOfLines={1} style={{ color: '#303633', fontSize: 12, fontWeight: '800' }}>{conversation.user?.display_name || 'TALKZY User'}</Text></TouchableOpacity>
                <Text numberOfLines={1} style={{ color: '#A1AAA5', fontSize: 10, marginTop: 4 }}>{conversation.latest.body || ''}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                <Text style={{ color: '#B1B9B5', fontSize: 10 }}>{relativeTime(conversation.latest.created_at)}</Text>
                {conversation.unread > 0 ? <View style={{ minWidth: 15, height: 15, borderRadius: 8, backgroundColor: '#F23F4D', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, marginTop: 6 }}><Text style={{ color: '#FFFFFF', fontSize: 9, fontWeight: '900' }}>{conversation.unread > 99 ? '99+' : conversation.unread}</Text></View> : null}
              </View>
            </TouchableOpacity>
          ))}
          {!conversations.length && !messageCenterLoading ? <Text style={{ color: '#AAB2AE', textAlign: 'center', paddingVertical: 24, fontSize: 11 }}>No recent conversations.</Text> : null}
          {messageCenterLoading ? <ActivityIndicator color="#20CFAE" style={{ marginTop: 18 }} /> : null}
        </View>
      );
    }
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <View style={{ height: 40, marginHorizontal: 15, marginTop: 6, marginBottom: 5, borderRadius: 22, backgroundColor: '#F0F3F2', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13 }}>
          <HtmlCssIcon name="search" size={22} color="#F7D98B" />
          <TextInput value={friendSearchText} onChangeText={value => { setFriendSearchText(value); if (value.trim().length >= 2) searchMessageFriends(value); else setFriendSearchResults([]); }} onSubmitEditing={() => searchMessageFriends(friendSearchText)} placeholder="Search username/ID" placeholderTextColor="#B8C0BC" returnKeyType="search" style={{ flex: 1, color: '#303A35', fontSize: 11, paddingVertical: 0 }} />
          {friendSearchText ? <TouchableOpacity onPress={() => { setFriendSearchText(''); setFriendSearchResults([]); }}><Text style={{ color: '#829089', fontSize: 12 }}>×</Text></TouchableOpacity> : null}
        </View>
        <TouchableOpacity onPress={() => { setShowFriendRequestsPage(true); }} activeOpacity={0.8} style={{ height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderBottomWidth: 0.5, borderBottomColor: '#F0F2F1' }}>
          <Text style={{ color: '#303633', fontSize: 12, fontWeight: '800', flex: 1 }}>New Friend</Text>
          <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          {friendSearchLoading ? <ActivityIndicator color="#20CFAE" style={{ marginTop: 18 }} /> : null}
          {friendSearchText.trim().length >= 2 ? friendSearchResults.map(person => (
            <View key={person.id} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, borderBottomWidth: 0.5, borderBottomColor: '#F3F4F3' }}>
              {renderMessageAvatar(person, 43)}
              <View style={{ flex: 1 }}><Text style={{ color: '#303633', fontSize: 12, fontWeight: '700' }}>{person.display_name || 'TALKZY User'}</Text><Text style={{ color: '#A2AAA6', fontSize: 10, marginTop: 3 }}>ID:{person.talkzy_id || '—'}</Text></View>
              <TouchableOpacity onPress={() => sendMessageFriendRequest(person)} style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 15, backgroundColor: '#E7F8F1' }}><Text style={{ color: '#18B99B', fontSize: 10, fontWeight: '800' }}>＋ Add</Text></TouchableOpacity>
            </View>
          )) : null}
          {messageFriends.map(item => (
            <TouchableOpacity key={item.id} onPress={() => openConversation({ ...(item.profile || {}), id: item.friend_id })} activeOpacity={0.75} style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 8, backgroundColor: '#FFFFFF' }}>
              <TouchableOpacity onPress={e=>{e.stopPropagation();openPublicProfile(item.profile);}}>{renderMessageAvatar(item.profile, 46)}</TouchableOpacity>
              <View style={{ flex: 1, minWidth: 0 }}>
                <TouchableOpacity onPress={e=>{e.stopPropagation();openPublicProfile(item.profile);}}><Text numberOfLines={1} style={{ color: '#303633', fontSize: 12, fontWeight: '700' }}>{item.profile?.display_name || 'TALKZY User'}</Text></TouchableOpacity>
                <Text style={{ color: '#A2AAA6', fontSize: 10, marginTop: 4 }}>ID:{item.profile?.talkzy_id || '—'}</Text>
              </View>
              <TouchableOpacity onPress={() => openConversation({ ...(item.profile || {}), id: item.friend_id })} style={{ width: 31, height: 31, borderRadius: 16, backgroundColor: '#E9F9F3', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#20C99C', fontSize: 16 }}>➤</Text></TouchableOpacity>
            </TouchableOpacity>
          ))}
          {!messageFriends.length && !friendSearchResults.length ? <Text style={{ color: '#AAB2AE', textAlign: 'center', padding: 25, fontSize: 11 }}>No friends yet.</Text> : null}
        </View>
      </View>
    );
  }

  // =========================================
  // USER WALLET SCREENS
  // =========================================

  function renderWallet() {
    return <WalletScreens api={api} screen={screen} setScreen={setScreen} onBack={screen === 'wallet' ? returnFromWalletPage : () => setScreen('wallet')} walletBalance={walletBalance} diamondBalance={diamondBalance} setWalletBalance={setWalletBalance} setDiamondBalance={setDiamondBalance} />;
  }

  function renderWalletBalance(type) {
    return <WalletScreens api={api} screen={type === 'gold' ? 'walletGold' : 'walletDiamond'} setScreen={setScreen} onBack={screen === 'wallet' ? returnFromWalletPage : () => setScreen('wallet')} walletBalance={walletBalance} diamondBalance={diamondBalance} setWalletBalance={setWalletBalance} setDiamondBalance={setDiamondBalance} />;
  }

  async function loadPublicProfileMoments(userId) {
    if (!userId) { setPublicProfileMoments([]); return; }
    setPublicProfileMomentsLoading(true);
    try {
      const { data: giftRows, error: giftError } = await talkzyData.from('talkzy_gift_catalog').select('gift_name,image_url,moment_price,active,sort_order').eq('active', true).order('sort_order', { ascending: true });
      if (!giftError) setMomentGiftCatalog(giftRows || []);
      const { data, error } = await talkzyData.from('talkzy_moments')
        .select('id,author_id,author_name,author_avatar,body,media_urls,topic,created_at,like_count,comment_count,gift_count,repost_count')
        .eq('author_id', userId).is('deleted_at', null)
        .order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      const { data: likedRows } = await talkzyData.from('talkzy_moment_likes')
        .select('moment_id').eq('user_id', session?.user?.id);
      const likedIds = new Set((likedRows || []).map(row => row.moment_id));
      const { data: repostRows } = await talkzyData.from('talkzy_moment_reposts')
        .select('moment_id').eq('user_id', session?.user?.id);
      const repostedIds = new Set((repostRows || []).map(row => row.moment_id));
      const rows = (data || []).map(row => ({ ...row, liked_by_me: likedIds.has(row.id), reposted_by_me: repostedIds.has(row.id), is_following: momentFollowingIds.includes(row.author_id) }));
      setPublicProfileMoments(rows);
    } catch (error) {
      setPublicProfileMoments([]);
      Alert.alert('Moments unavailable', error.message || 'Could not load this user’s Moments.');
    } finally {
      setPublicProfileMomentsLoading(false);
    }
  }

  async function openPublicProfile(user) {
    if (!user) return;
    const candidate = user.profile || user.user || user;
    if (candidate.id && candidate.id === session?.user?.id) {
      setPublicProfileUser(profile);
      setPublicProfileTab('Profile');
      loadPublicProfileMoments(profile?.id);
      return;
    }
    const lookup = candidate.talkzy_id || candidate.talkzyId;
    if (!lookup) { Alert.alert('Profile unavailable','This user has no TALKZY ID to look up.'); return; }
    try {
      const result = await api('/api/public-profile/' + encodeURIComponent(String(lookup)));
      if (!result?.profile) throw new Error('Profile not found.');
      setPublicProfileUser({ ...result.profile, experience: result.experience || { wealth_exp: 0, charm_exp: 0, wealth_level: 0, charm_level: 0 } });
      setPublicProfileTab('Profile');
      loadPublicProfileMoments(result.profile.id);
    } catch (error) { Alert.alert('Profile unavailable',error?.message || 'Could not load this profile.'); }
  }

  const cpSpaceProfileBannerImages = [
    require('./assets/cp space banner 01.png'), require('./assets/cp space banner 02.png'),
    require('./assets/cp space banner 03.png'), require('./assets/cp space banner 04.png'),
    require('./assets/cp space banner 05.png'), require('./assets/cp space banner 06.png')
  ];

  function renderPublicProfile() {
    if (publicCpSpaceVisible && publicProfileUser?.id) return <CPSpaceScreen onClose={() => setPublicCpSpaceVisible(false)} api={api} profile={publicProfileUser} userId={session?.user?.id} targetUserId={publicProfileUser.id} readOnly />;
    const u = publicProfileUser || profile || {};
    const isSelf = u.id === session?.user?.id;
    const avatar = u.avatar_url || u.photo_url || u.avatar || u.avatarUri;
    const displayNameValue = u.display_name || u.name || 'TALKZY User';
    const cpPartner = publicCpProfileRelationship?.partner || {};
    const cpPartnerAvatar = cpPartner.avatar_url || cpPartner.photo_url || cpPartner.avatar || cpPartner.avatarUri;
    const cpPartnerName = cpPartner.display_name || cpPartner.name || 'CP Partner';
    const cpStartedAt = publicCpProfileRelationship?.created_at || publicCpProfileRelationship?.createdAt || publicCpProfileRelationship?.bound_at || publicCpProfileRelationship?.started_at || publicCpProfileRelationship?.since;
    const cpStartedTime = cpStartedAt ? new Date(cpStartedAt).getTime() : NaN;
    const cpContinuingDays = Number.isFinite(cpStartedTime) ? Math.max(1, Math.floor((Date.now() - cpStartedTime) / 86400000) + 1) : null;
    const count = value => Number(value || 0).toLocaleString();
    const openPublicCpCertificate = async () => {
      if (!u.id) return;
      setCpCertificateVisible(true);
      setPublicCpLoading(true);
      setPublicCpRelationship(null);
      try {
        const result = await api('/api/cp/public/' + encodeURIComponent(String(u.id)));
        setPublicCpRelationship(result?.relationship || null);
      } catch (error) {
        setCpCertificateVisible(false);
        Alert.alert('Certificate unavailable', error?.message || 'Could not load this CP certificate.');
      } finally {
        setPublicCpLoading(false);
      }
    };
    const cpCertificateImages = [
      require('./assets/cp level 1 certificate.png'),
      require('./assets/cp level 2 certificate.png'),
      require('./assets/cp level 3 certificate.png'),
      require('./assets/cp level 4 certificate.png'),
      require('./assets/cp level 5 certificate.png'),
      require('./assets/cp level 6 certificate.png')
    ];
    const cpCertificateLevel = Math.max(1, Math.min(6, Number(publicCpRelationship?.level || 1)));
    const profileRow = (label,value) => <View style={{paddingHorizontal:15,paddingVertical:14,backgroundColor:'#FFFFFF',borderBottomWidth:1,borderBottomColor:'#F0F1F3',flexDirection:'row',alignItems:'center'}}><Text style={{flex:1,fontSize:14,fontWeight:'700',color:'#292D32'}}>{label}</Text><Text style={{fontSize:12,color:'#9299A1'}}>{value || ''}</Text><HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" /></View>;
    return (
      <View style={{flex:1,backgroundColor:'#F3F4F6',marginHorizontal:-15}}>
        <View style={{height:48,backgroundColor:'#20C9A0',flexDirection:'row',alignItems:'center',paddingHorizontal:14}}>
          <TouchableOpacity onPress={()=>setPublicProfileUser(null)} style={{padding:5}}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
          <Text numberOfLines={1} style={{flex:1,textAlign:'center',fontSize:15,fontWeight:'900',color:'#FFFFFF',marginRight:30}}>{displayNameValue}</Text>
          <TouchableOpacity onPress={()=>Alert.alert('Profile','Profile options')}><HtmlCssIcon name="profile" size={22} color="#F7D98B" /></TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:24}}>
          <View style={{height:290,backgroundColor:'#172638',overflow:'hidden'}}>
            {u.background_url ? <Image source={{uri:u.background_url}} style={{width:'100%',height:'100%',position:'absolute'}} resizeMode="cover"/> : null}
            <View style={{position:'absolute',left:18,top:68,alignItems:'flex-start',maxWidth:'65%'}}>
              <View style={{width:112,height:112,borderRadius:56,borderWidth:4,borderColor:'#F4D27A',backgroundColor:'#E7ECEF',overflow:'hidden',alignItems:'center',justifyContent:'center',shadowColor:'#000000',shadowOpacity:0.35,shadowRadius:8,elevation:8}}>
                {avatar ? <Image source={{uri:avatar}} style={{width:'100%',height:'100%'}} resizeMode="cover"/> : <Text style={{fontSize:46}}>👤</Text>}
              </View>
              <Text numberOfLines={1} style={{color:'#FFFFFF',fontSize:18,fontWeight:'900',marginTop:12,textShadowColor:'#000000',textShadowRadius:5}}>{displayNameValue}</Text>
              <Text style={{color:'#FFE18A',fontSize:12,fontWeight:'900',marginTop:3,textShadowColor:'#000000',textShadowRadius:4}}>Level {Number(u.account_level || 1)}</Text>
              <Text style={{color:'#D8E6FF',fontSize:10,fontWeight:'800',marginTop:5,textShadowColor:'#000000',textShadowRadius:4}}>Wealth Lv {Number(u.experience?.wealth_level || 0)} · {Number(u.experience?.wealth_exp || 0).toLocaleString()} EXP</Text>
              <Text style={{color:'#D8E6FF',fontSize:10,fontWeight:'800',marginTop:2,textShadowColor:'#000000',textShadowRadius:4}}>Charm Lv {Number(u.experience?.charm_level || 0)} · {Number(u.experience?.charm_exp || 0).toLocaleString()} EXP</Text>
              <Text style={{color:'#FFFFFF',fontSize:11,marginTop:8,textShadowColor:'#000000',textShadowRadius:4}}>{u.gender || '—'}{u.country ? '  |  '+u.country : ''}</Text>
              <Text style={{color:'#FFFFFF',fontSize:11,marginTop:3,textShadowColor:'#000000',textShadowRadius:4}}>ID: {u.talkzy_id || '—'}</Text>
              <Text style={{color:'#FFFFFF',fontSize:10,marginTop:5,textShadowColor:'#000000',textShadowRadius:4}}>🏅 {count(u.medal_count)} medals</Text>
            </View>
          </View>

          <View style={{backgroundColor:'#FFFFFF',paddingVertical:13,flexDirection:'row',justifyContent:'space-around'}}>
            {[[count(u.follow_count),'Follow'],[count(u.fans_count),'Fans'],[count(u.visitor_count),'Visitor']].map(([n,label])=><View key={label} style={{alignItems:'center',flex:1}}><Text style={{fontSize:18,fontWeight:'900',color:'#25292E'}}>{n}</Text><Text style={{fontSize:11,color:'#9299A1',marginTop:4}}>{label}</Text></View>)}
          </View>
          <View style={{paddingHorizontal:14,paddingVertical:12,backgroundColor:'#FFFFFF',marginTop:8}}>
            <Text style={{fontSize:11,color:'#8A929A'}}>{u.bio || 'Add a personal signature'}</Text>
            <Text style={{fontSize:10,color:'#A0A6AC',marginTop:8}}>◷ Joined TALKZY: {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</Text>
          </View>
          <View style={{flexDirection:'row',marginTop:8,backgroundColor:'#FFFFFF',padding:12,gap:8}}>
            <View style={{flex:1,backgroundColor:'#286BEA',borderRadius:8,padding:10}}><Text style={{color:'#FFFFFF',fontWeight:'900'}}>🏆 {u.game_level || 'Bronze'}</Text><Text style={{color:'#FFFFFF',fontSize:10}}>Game Level</Text></View>
            <View style={{flex:1,backgroundColor:'#C75BE7',borderRadius:8,padding:10}}><Text style={{color:'#FFFFFF',fontWeight:'900'}}>◉ {u.ring_level || 1}</Text><Text style={{color:'#FFFFFF',fontSize:10}}>Ring collection</Text></View>
          </View>
          <View style={{flexDirection:'row',backgroundColor:'#FFFFFF',marginTop:8,paddingHorizontal:14}}>
            {['Profile','Moment'].map(tab=><TouchableOpacity key={tab} onPress={()=>setPublicProfileTab(tab)} style={{paddingVertical:13,marginRight:28,borderBottomWidth:2,borderBottomColor:publicProfileTab===tab?'#20C9A0':'transparent'}}><Text style={{fontSize:14,fontWeight:'900',color:publicProfileTab===tab?'#25292E':'#9AA1A8'}}>{tab}</Text></TouchableOpacity>)}
          </View>
          {publicProfileTab==='Moment' ? <View style={{backgroundColor:'#FFFFFF'}}>{publicProfileMomentsLoading ? <ActivityIndicator color="#20CFAE" style={{marginTop:22}} /> : publicProfileMoments.length ? publicProfileMoments.map(renderMomentPost) : <View style={{padding:28,alignItems:'center'}}><Text style={{color:'#A1A7AD',fontSize:12}}>No moments to display.</Text></View>}</View> : <View style={{marginTop:8,backgroundColor:'#FFFFFF'}}>
            <View style={{padding:15,borderBottomWidth:1,borderBottomColor:'#F0F1F3'}}><Text style={{fontSize:14,fontWeight:'900',color:'#25292E'}}>Family <Text style={{fontSize:11,fontWeight:'500',color:'#8E969E'}}>Family Center</Text></Text><Text style={{fontSize:11,color:'#A1A7AD',marginTop:13}}>No family information yet.</Text></View>
            <View style={{paddingHorizontal:15,paddingTop:15,paddingBottom:8}}><Text style={{fontSize:14,fontWeight:'900',color:'#25292E'}}>Relationship</Text></View>
          {!!publicCpProfileRelationship?.partner && <TouchableOpacity activeOpacity={0.9} onPress={openPublicCpCertificate} style={{marginTop:8,marginHorizontal:2,width:'auto',height:154,overflow:'hidden',backgroundColor:'#28162D'}}>
            <DynamicAssetImage assetKey={"cp.banner.level" + Math.max(1,Math.min(6,Number(publicCpProfileRelationship.level || 1)))} fallback={cpSpaceProfileBannerImages[Math.max(0,Math.min(5,Number(publicCpProfileRelationship.level || 1)-1))]} style={{width:'100%',height:'100%',position:'absolute'}} resizeMode="stretch" />
            <View pointerEvents="none" style={{position:'absolute',left:'8%',top:18,width:'27%',alignItems:'center'}}>
              <View style={{width:52,height:52,borderRadius:26,borderWidth:2,borderColor:'#FFE9A8',backgroundColor:'rgba(255,220,242,0.35)',overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
                {avatar ? <Image source={{uri:avatar}} style={{position:'absolute',left:'-5%',top:'-5%',width:'110%',height:'110%',borderRadius:999}} resizeMode="cover" /> : <Text style={{fontSize:28}}>👤</Text>}
              </View>
              <Text numberOfLines={1} style={{width:'100%',textAlign:'center',marginTop:3,color:'#FFFFFF',fontSize:10,fontWeight:'900',textShadowColor:'#5B174B',textShadowRadius:4}}>{displayNameValue}</Text>
            </View>
            <View pointerEvents="none" style={{position:'absolute',right:'8%',top:18,width:'27%',alignItems:'center'}}>
              <View style={{width:52,height:52,borderRadius:26,borderWidth:2,borderColor:'#FFE9A8',backgroundColor:'rgba(255,220,242,0.35)',overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
                {cpPartnerAvatar ? <Image source={{uri:cpPartnerAvatar}} style={{width:'100%',height:'100%'}} resizeMode="cover" /> : <Text style={{fontSize:28}}>👤</Text>}
              </View>
              <Text numberOfLines={1} style={{width:'100%',textAlign:'center',marginTop:3,color:'#FFFFFF',fontSize:10,fontWeight:'900',textShadowColor:'#5B174B',textShadowRadius:4}}>{cpPartnerName}</Text>
            </View>
            <View pointerEvents="none" style={{position:'absolute',left:'39%',right:'39%',top:23,alignItems:'center'}}>
              <Text style={{fontSize:42,lineHeight:49,color:'#FF5DBA',textShadowColor:'#FFFFFF',textShadowRadius:8}}>♥</Text>
              <Text numberOfLines={1} style={{marginTop:2,paddingHorizontal:5,paddingVertical:3,borderRadius:10,overflow:'hidden',backgroundColor:'rgba(75,20,64,0.72)',color:'#FFFFFF',fontSize:9,fontWeight:'900',textAlign:'center',textShadowColor:'#8D2869',textShadowRadius:3}}>{cpContinuingDays === null ? 'CP' : (cpContinuingDays + (cpContinuingDays === 1 ? ' day' : ' days'))}</Text>
            </View>
          </TouchableOpacity>}

            {profileRow('Supporter','('+count(u.supporter_count)+')')}
            {profileRow('Room','('+count(u.room_count)+')')}
            <View style={{padding:15}}><Text style={{fontSize:14,fontWeight:'900',color:'#25292E'}}>Medal ({count(u.medal_count)})</Text><Text style={{fontSize:11,color:'#A1A7AD',marginTop:12}}>Earned medals and badges will appear here.</Text></View>
            {profileRow('Mount','('+count(u.mount_count)+')')}
            <View style={{padding:15}}><Text style={{fontSize:14,fontWeight:'900',color:'#25292E'}}>Gift ({count(u.gift_count)})</Text><Text style={{fontSize:11,color:'#A1A7AD',marginTop:12}}>Gift collection</Text></View>
          </View>}
          {!isSelf && <View style={{padding:14,backgroundColor:'#FFFFFF',marginTop:8}}><TouchableOpacity onPress={()=>Alert.alert('Follow','Follow feature is not connected yet.')} style={{backgroundColor:'#20C9A0',borderRadius:22,padding:12,alignItems:'center'}}><Text style={{color:'#FFFFFF',fontWeight:'900'}}>Follow</Text></TouchableOpacity></View>}
        </ScrollView>
        <Modal visible={cpCertificateVisible} transparent animationType="fade" onRequestClose={()=>setCpCertificateVisible(false)}>
          <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.82)',justifyContent:'center',alignItems:'center',padding:18}}>
            <TouchableOpacity onPress={()=>setCpCertificateVisible(false)} style={{position:'absolute',top:28,right:22,zIndex:5,width:38,height:38,borderRadius:19,backgroundColor:'rgba(255,255,255,0.18)',alignItems:'center',justifyContent:'center'}}>
              <Text style={{color:'#FFFFFF',fontSize:25,fontWeight:'700'}}>×</Text>
            </TouchableOpacity>
            {publicCpLoading ? <ActivityIndicator size="large" color="#FF78C8" /> : publicCpRelationship ? (
              <>
              <View style={{width:'100%',aspectRatio:429/512,maxHeight:'82%',position:'relative',alignSelf:'center',borderRadius:18,shadowColor:'#FFB7E2',shadowOpacity:.42,shadowRadius:18,shadowOffset:{width:0,height:0},elevation:12}}>
                <DynamicAssetImage assetKey={"cp.certificate.level" + cpCertificateLevel} fallback={cpCertificateImages[cpCertificateLevel-1]} resizeMode="stretch" style={{position:'absolute',width:'100%',height:'100%',borderRadius:18}} />
                <View style={{position:'absolute',left:'25.5%',top:'27.5%',width:'20.5%',aspectRatio:1,borderRadius:999,borderWidth:2.5,borderColor:'#FFE7A5',backgroundColor:'#FFFFFF',overflow:'hidden',alignItems:'center',justifyContent:'center',elevation:5,shadowColor:'#D88A31',shadowOpacity:.35,shadowRadius:5}}>
                  {avatar ? <Image source={{uri:avatar}} style={{width:'100%',height:'100%'}} resizeMode="cover" /> : <Text style={{fontSize:28}}>👤</Text>}
                </View>
                <View style={{position:'absolute',left:'54.5%',top:'27.5%',width:'20.5%',aspectRatio:1,borderRadius:999,borderWidth:2.5,borderColor:'#FFE7A5',backgroundColor:'#FFFFFF',overflow:'hidden',alignItems:'center',justifyContent:'center',elevation:5,shadowColor:'#D88A31',shadowOpacity:.35,shadowRadius:5}}>
                  {(publicCpRelationship.partner?.avatar_url || publicCpRelationship.partner?.photo_url || publicCpRelationship.partner?.avatar)
                    ? <Image source={{uri:publicCpRelationship.partner.avatar_url || publicCpRelationship.partner.photo_url || publicCpRelationship.partner.avatar}} style={{position:'absolute',left:'-5%',top:'-5%',width:'110%',height:'110%',borderRadius:999}} resizeMode="cover" />
                    : <Text style={{fontSize:28}}>👤</Text>}
                </View>
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => { setCpCertificateVisible(false); setPublicCpSpaceVisible(true); }}
                style={{marginTop:14,minWidth:190,paddingHorizontal:30,paddingVertical:13,borderRadius:26,borderWidth:1.5,borderColor:'#FFE6A0',backgroundColor:'#D83D91',alignItems:'center',justifyContent:'center',shadowColor:'#FF78C8',shadowOpacity:0.45,shadowRadius:10,elevation:8}}>
                <Text style={{color:'#FFFFFF',fontSize:15,fontWeight:'900',letterSpacing:1}}>CP SPACE</Text>
              </TouchableOpacity>
              </>
            ) : <Text style={{color:'#FFFFFF',fontSize:14}}>No CP certificate available.</Text>}
          </View>
        </Modal>
      </View>
    );
  }

  // =========================================
  // PROFILE SCREEN
  // =========================================

  function renderProfile() {
    if (publicProfileUser) return renderPublicProfile();
    const pageHeader = (title, onBack) => (
      <View style={{height:54,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',justifyContent:'center',borderBottomWidth:1,borderBottomColor:'#F0F0F2',marginHorizontal:-15,paddingHorizontal:16}}>
        <TouchableOpacity onPress={onBack} style={{position:'absolute',left:16,padding:6}}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
        <Text style={{fontSize:18,fontWeight:'800',color:'#17191D'}}>{title}</Text>
      </View>
    );
    const row = (icon,label,value,onPress,extra) => (
      <TouchableOpacity onPress={onPress || (()=>Alert.alert(label,'This page will be connected in the next Me-section pass.'))} activeOpacity={0.75} style={{minHeight:52,flexDirection:'row',alignItems:'center',paddingHorizontal:16,borderBottomWidth:1,borderBottomColor:'#F2F2F4',backgroundColor:'#FFFFFF'}}>
        <HtmlCssIcon name={({'Account':'profile','Broadcast display':'speaker','Mic medal display':'medal','Privacy':'info','BlackList':'members','Other agreements':'history','Family':'members','Gift received':'gift','Invite friends':'members','Ticket Center':'message','Achievement':'medal','Influence':'medal','Game Level':'games','Level':'activity','Mystery':'gift','Props store':'props','Special ID':'medal','Title':'medal','CP':'members','CP space':'members','VIP':'medal','SVIP':'medal'}[label] || (icon === '▤' ? 'history' : icon === '♙' ? 'profile' : 'members'))} size={23} color="#8B78C8" />
        <Text style={{flex:1,fontSize:14,color:'#34363A',fontWeight:'500'}}>{label}</Text>
        {!!value && <Text numberOfLines={1} style={{maxWidth:'42%',fontSize:12,color:'#9A9DA2',marginRight:8}}>{value}</Text>}
        {extra || <HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" />}
      </TouchableOpacity>
    );
    const savePersonalData = async () => {
      if (!session?.user?.id) return Alert.alert('Login required','Please sign in again.');
      try {
        setProfileSaving(true);
        const uploadedAvatar = avatarUri && avatarUri !== profile?.avatar_url ? await uploadAvatar(session.user.id) : null;
        const uploadedBackground = backgroundUri && backgroundUri !== profile?.background_url ? await uploadProfileImage(backgroundUri, session.user.id, 'background') : null;
        const payload = {
          display_name: displayName.trim() || profile?.display_name || 'TALKZY User',
          gender, country: country.trim() || profile?.country || 'India',
          language: language.trim() || profile?.language || 'English',
          bio: personalSignature.trim() || profile?.bio || '',
          date_of_birth: dateOfBirth || profile?.date_of_birth || ''
        };
        if (uploadedAvatar) payload.avatar_url = uploadedAvatar;
        if (uploadedBackground) payload.background_url = uploadedBackground;
        const result = await api('/api/profile',{method:'PUT',body:JSON.stringify(payload)});
        const updated = result?.profile || result;
        setProfile(updated);
        setAvatarUri(updated?.avatar_url || avatarUri);
        setBackgroundUri(updated?.background_url || backgroundUri);
        setPersonalSignature(payload.bio);
        Alert.alert('Saved','Your personal data has been updated.');
      } catch(e) { Alert.alert('Save failed',e?.message || 'Please try again.'); }
      finally { setProfileSaving(false); }
    };
    const openMeDestination = async (label) => {
      if (label === 'Invite friends') {
        try {
          await Share.share({
            message: 'Join me on TALKZY — Talk. Connect. Belong. Find me with TALKZY ID: ' + (profile?.talkzy_id || 'available in my profile') + '.'
          });
        } catch (error) {
          Alert.alert('Invite friends', error?.message || 'Sharing is unavailable right now.');
        }
        return;
      }
      if (label === 'Setting') { setMePage('settings'); return; }
      if (label === 'Wallet') { openWallet(); return; }
      if (label === 'Props store' || label === 'Prop Store' || label === 'My Props') { setMePage('propStore'); return; }
      if (label === 'Special ID' || label === 'Unique ID') { setMePage('uniqueId'); return; }
      if (label === 'Level') { setMePage('level'); return; }
      if (label === 'VIP') { setMePage('vip'); return; }
      if (label === 'SVIP') { setMePage('svip'); return; }
      if (label === 'CP' || label === 'CP space') { setMePage('cp'); return; }
      if (label === 'Family') { setMePage('family'); return; }
      setMeDetail(label);
      setMePage('detail');
    };
    const lightPage = {flex:1,backgroundColor:'#FFFFFF',marginHorizontal:-15};
    if (mePage === 'propStore') return <PropStoreScreen onClose={() => setMePage('home')} userId={session?.user?.id} api={api} profile={profile} />;
    if (mePage === 'cp' || mePage === 'cpSpace') return <CPSpaceScreen onClose={() => setMePage('home')} userId={session?.user?.id} api={api} profile={profile} />;
    if (mePage === 'uniqueId') return <UniqueIdScreen onClose={() => setMePage('home')} api={api} />;
    if (mePage === 'coinSeller') return <CoinSellerPanel onClose={() => setMePage('home')} api={api} />;
    if (mePage === 'vip') return <VipScreen onClose={() => setMePage('home')} profile={profile} api={api} />;
    if (mePage === 'svip') return <SVIPScreen onClose={() => setMePage('home')} profile={profile} />;
  if (mePage === 'family') return <FamilyScreen onClose={() => setMePage('home')} api={api} profile={profile} countries={countries} onOpenRoom={room => { const isOwner = room?.owner_id === session?.user?.id; if (room?.room_type === 'locked' && !isOwner) { setJoinTargetRoom(room); setJoinMode('tourist'); setJoinPassword(''); setShowJoinPassword(true); return; } submitRoomVisit(room, ''); }} />;
  if (mePage === 'assetStudio' && isFounderAccount) return <FounderControlCenter api={api} runtime={serverRuntime} onBack={() => setMePage('home')} />;
    if (mePage === 'level') {
      const experience = profile?.experience || profile || {};
      const isWealth = levelTab === 'Wealth';
      const isCharm = levelTab === 'Charm';
      const isActive = levelTab === 'Activity' || levelTab === 'Active';
      const currentExp = Number(isWealth ? experience.wealth_exp : isCharm ? experience.charm_exp : (experience.active_exp ?? experience.activity_exp ?? 0)) || 0;
      const currentLevel = Number(isWealth ? experience.wealth_level : isCharm ? experience.charm_level : (experience.activity_level ?? experience.active_level ?? 0)) || 0;
      const nextLevelExp = Number(isWealth ? experience.wealth_next_level_exp : isCharm ? experience.charm_next_level_exp : experience.activity_next_level_exp) || 0;
      const activityExpForLevel = level => level <= 0 ? 0 : Math.round(500000 * level * level * (1 + (level - 1) / 270));
      const activityCurrentFloor = isActive ? activityExpForLevel(currentLevel) : 0;
      const activityNextFloor = isActive && currentLevel < 270 ? activityExpForLevel(currentLevel + 1) : activityCurrentFloor;
      const levelProgress = isActive
        ? (currentLevel >= 270 ? 1 : Math.max(0, Math.min(1, (currentExp - activityCurrentFloor) / Math.max(1, activityNextFloor - activityCurrentFloor))))
        : 0;
      const format = value => Math.max(0, Number(value) || 0).toLocaleString();
      const accent = isWealth ? '#E34BCE' : isCharm ? '#FF8C67' : '#16C6C4';
      const accent2 = isWealth ? '#4779F5' : isCharm ? '#F44C9D' : '#35D5C2';
      const ranges = Array.from({length:27},(_,i)=>({from:i*10+1,to:i*10+10,level:(i+1)*10}));

      const rewardGroups = [
        {title:'Activity level sign',levels:[1,10,20,30,40,50,60,70,80,90,100,110,120,130,140],kind:'sign',bg:'#D9F8F7',colors:['#E9B65B','#50C6E9','#BA75ED','#F06EAB','#47CFA8']},
        {title:'Activity level medal',levels:[30,50,80,100],kind:'medal',bg:'#EAF1FF',colors:['#36B77C','#347FE8','#B14CE0','#D84C3D']},
        {title:'Activity level headwear',levels:[10,20,35],kind:'headwear',bg:'#FFF1E1',colors:['#49BDE8','#DB64C7','#E6A23B']},
        {title:'Activity level mount',levels:[15,25,40],kind:'mount',bg:'#DDF9F0',colors:['#3D9ED8','#E64F4F','#B3B83D']}
      ];
      const renderRewardMark = (group,index,level) => {
        const color = group.colors[index % group.colors.length];
        if (group.kind === 'sign') return <View style={{minWidth:38,height:22,paddingHorizontal:7,borderRadius:13,backgroundColor:color,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.9)'}}><Text style={{fontSize:10,fontWeight:'900',color:'#FFFFFF'}}>★ {level}</Text></View>;
        if (group.kind === 'medal') return <View style={{width:42,height:42,alignItems:'center',justifyContent:'center'}}><Svg width="42" height="42" viewBox="0 0 42 42"><Path d="M11 3 L21 12 L31 3 L29 24 L13 24 Z" fill={color}/><Circle cx="21" cy="21" r="14" fill={color} stroke="#F9D77C" strokeWidth="3"/><Circle cx="21" cy="21" r="9" fill="none" stroke="#FFF3B0" strokeWidth="1.5"/></Svg><Text style={{position:'absolute',fontSize:10,fontWeight:'900',color:'#FFFFFF'}}>{level}</Text></View>;
        if (group.kind === 'headwear') return <View style={{width:43,height:38,alignItems:'center',justifyContent:'center'}}><Svg width="43" height="38" viewBox="0 0 43 38"><Path d="M6 26 C6 8 37 8 37 26" stroke={color} strokeWidth="4" fill="none"/><Path d="M4 27 Q21 33 39 27" stroke="#E7C77A" strokeWidth="3" fill="none"/><Circle cx="21" cy="10" r="4" fill={color}/></Svg></View>;
        return <View style={{width:48,height:36,alignItems:'center',justifyContent:'center'}}><Svg width="48" height="36" viewBox="0 0 48 36"><Path d="M5 22 L13 11 L27 11 L37 18 L44 20 L42 27 L8 27 Z" fill={color} stroke="#FFFFFF" strokeWidth="1.5"/><Circle cx="15" cy="28" r="4" fill="#48515D"/><Circle cx="35" cy="28" r="4" fill="#48515D"/><Path d="M26 11 L30 4 L35 12" stroke="#48515D" strokeWidth="2" fill="none"/></Svg></View>;
      };
      return (
        <View style={lightPage}>
          <View style={{height:52,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',justifyContent:'center',borderBottomWidth:1,borderBottomColor:'#F1F1F3'}}>
            <TouchableOpacity onPress={()=>setMePage('home')} style={{position:'absolute',left:12,padding:8}}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
            <Text style={{fontSize:16,fontWeight:'800',color:'#17191D'}}>Level</Text>
            <TouchableOpacity onPress={()=>setLevelTab(levelTab)} style={{position:'absolute',right:13,padding:8}}><HtmlCssIcon name="refresh" size={22} color="#F7D98B" /></TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:28,backgroundColor:'#FFFFFF'}}>
            <View style={{height:49,marginHorizontal:15,marginTop:8,borderRadius:25,backgroundColor:'#F4EEFF',flexDirection:'row',alignItems:'center',padding:4}}>
              {['Wealth','Charm','Activity'].map(tab=><TouchableOpacity key={tab} onPress={()=>setLevelTab(tab)} style={{flex:1,height:39,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:levelTab===tab?'#FFFFFF':'transparent',elevation:levelTab===tab?1:0}}>
                <Text style={{fontSize:14,fontWeight:levelTab===tab?'800':'600',color:levelTab===tab?'#292B31':'#9996A5'}}>{tab}</Text>
              </TouchableOpacity>)}
            </View>
            <View style={{height:112,marginHorizontal:15,marginTop:11,borderRadius:8,overflow:'hidden',backgroundColor:accent2}}>
              <Svg width="100%" height="100%" style={{position:'absolute'}}>
                <Defs><SvgLinearGradient id="levelCardGradient" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={accent2}/><Stop offset="1" stopColor={accent}/></SvgLinearGradient></Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#levelCardGradient)"/>
              </Svg>
              <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:27,paddingTop:16}}>
                <View style={{width:61,height:61,borderRadius:31,borderWidth:3,borderColor:'rgba(255,255,255,0.85)',backgroundColor:'rgba(255,255,255,0.25)',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                  {profile?.avatar_url?<Image source={{uri:profile.avatar_url}} style={{width:55,height:55,borderRadius:28}}/>:<Text style={{fontSize:27}}>👤</Text>}
                </View>
                <View style={{flex:1,marginLeft:13}}>
                  <Text style={{fontSize:26,fontWeight:'900',color:'#FFFFFF'}}>LV.{currentLevel}</Text>
                  <View style={{height:4,backgroundColor:'rgba(255,255,255,0.5)',marginTop:5,borderRadius:4}}/>
                  <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:5}}>
                    <Text style={{fontSize:10,color:'#FFFFFF'}}>LV.{currentLevel}</Text>
                    <Text style={{fontSize:10,color:'#FFFFFF'}}>LV.{currentLevel+1}</Text>
                  </View>
                </View>
              </View>
            </View>
            <View style={{height:69,marginHorizontal:15,backgroundColor:'#FFFFFF',borderBottomLeftRadius:8,borderBottomRightRadius:8,flexDirection:'row',alignItems:'center'}}>
              <View style={{flex:1,alignItems:'center',borderRightWidth:1,borderRightColor:'#F0F0F0'}}>
                <Text style={{fontSize:23,fontWeight:'800',color:'#34363A'}}>{format(currentExp)}</Text>
                <Text style={{fontSize:13,color:'#A2A2A2'}}>Current experience</Text>
              </View>
              <View style={{flex:1,alignItems:'center'}}>
                <Text style={{fontSize:23,fontWeight:'800',color:'#34363A'}}>{format(nextLevelExp)}</Text>
                <Text style={{fontSize:13,color:'#A2A2A2'}}>Next level experience</Text>
              </View>
            </View>
            {isActive ? (
              <View style={{marginHorizontal:15,marginTop:18}}>
                <View style={{backgroundColor:'#E9FBFA',borderRadius:9,padding:13,marginBottom:13,borderWidth:1,borderColor:'#C7F0ED'}}>
                  <Text style={{fontSize:14,fontWeight:'900',color:'#176E6A',marginBottom:5}}>How to earn Activity EXP</Text>
                  <Text style={{fontSize:12,color:'#426C6A',lineHeight:19}}>Participate in a Room Rocket Launch and finish in the Top 3 to earn Activity EXP. The EXP reward for each rank is configured separately and is not displayed as an invented amount.</Text>
                </View>
                <View style={{backgroundColor:'#FFFFFF',borderRadius:8,padding:13,marginBottom:13}}>
                  <Text style={{fontSize:14,fontWeight:'900',color:'#333333',marginBottom:9}}>Activity level progression</Text>
                  <Text style={{fontSize:12,color:'#777777',lineHeight:19}}>Level 1 starts at 500,000 EXP. Progression increases non-linearly through Level 270.</Text>
                  <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:10}}>
                    <Text style={{fontSize:11,color:'#777777'}}>LV.1 · 500,000 EXP</Text>
                    <Text style={{fontSize:11,color:'#777777'}}>LV.270 · 72,765,000,000 EXP</Text>
                  </View>
                  <View style={{height:5,backgroundColor:'#EAEAEA',borderRadius:5,marginTop:8,overflow:'hidden'}}>
                    <View style={{height:5,width:`${Math.round(levelProgress*100)}%`,backgroundColor:'#16BDB5',borderRadius:5}}/>
                  </View>
                  <Text style={{fontSize:11,color:'#777777',marginTop:7}}>Current level progress: {Math.round(levelProgress*100)}%</Text>
                  <View style={{marginTop:12}}>
                    {Array.from({length:27},(_,i)=>(i+1)*10).map(level=><View key={level} style={{height:30,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#F2F2F2'}}>
                      <Text style={{fontSize:11,color:'#777777'}}>Level {level}</Text>
                      <Text style={{fontSize:11,color:'#555555',fontWeight:'700'}}>{activityExpForLevel(level).toLocaleString()} EXP</Text>
                    </View>)}
                  </View>
                </View>
                {rewardGroups.map((group,groupIndex)=><View key={group.title} style={{marginTop:13,borderRadius:7,overflow:'hidden',backgroundColor:group.bg,paddingHorizontal:10,paddingTop:10,paddingBottom:8}}>
                  <Text style={{fontSize:16,fontWeight:'900',textAlign:'center',color:'#34363A',marginBottom:10}}>{group.title}</Text>
                  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-around'}}>
                    {group.levels.map((level,index)=><View key={level} style={{width:group.kind==='sign'?'19%':'23%',alignItems:'center',justifyContent:'center',marginBottom:group.kind==='sign'?8:12}}>
                      {renderRewardMark(group,index,level)}
                      {group.kind!=='sign'&&<Text style={{fontSize:10,color:'#50545A',marginTop:3}}>Lv.{level}</Text>}
                    </View>)}
                  </View>
                </View>)}
              </View>
            ) : (
              <View style={{marginHorizontal:15,marginTop:14}}>
                <View style={{height:32,flexDirection:'row',alignItems:'center'}}>
                  <Text style={{flex:1,textAlign:'center',fontSize:12,fontWeight:'800',color:'#111111'}}>Level range(Lv.)</Text>
                  <Text style={{flex:1,textAlign:'center',fontSize:12,fontWeight:'800',color:'#111111'}}>Level icon</Text>
                  {isWealth&&<Text style={{flex:1,textAlign:'center',fontSize:12,fontWeight:'800',color:'#111111'}}>Entry effect</Text>}
                </View>
                {ranges.map((item,index)=><View key={item.from} style={{height:42,flexDirection:'row',alignItems:'center'}}>
                  <Text style={{flex:1,textAlign:'center',fontSize:12,color:'#999999'}}>{item.from}-{item.to}</Text>
                  <View style={{flex:1,alignItems:'center'}}>
                    <View style={{minWidth:36,height:17,borderRadius:10,backgroundColor:isCharm?['#F5B2C9','#F37EAF','#EC579D','#F28C65'][index%4]:['#F6D75B','#6ACD9D','#50B8E8','#A77AE8','#F08E55'][index%5],paddingHorizontal:7,alignItems:'center',justifyContent:'center'}}>
                      <Text style={{fontSize:9,fontWeight:'900',color:'#FFFFFF'}}>{item.level}</Text>
                    </View>
                  </View>
                  {isWealth&&<View style={{flex:1,alignItems:'center'}}>
                    <View style={{minWidth:77,height:18,borderRadius:12,backgroundColor:['#58C9A5','#54B6E8','#9C7BE8','#E875A8'][index%4],alignItems:'center',justifyContent:'center',paddingHorizontal:5}}>
                      <Text style={{fontSize:8,fontWeight:'800',color:'#FFFFFF'}}>✦ Entry effect</Text>
                    </View>
                  </View>}
                </View>)}
                {isWealth&&<Text style={{fontSize:11,color:'#A5A5A5',lineHeight:17,marginTop:12,marginBottom:8}}>Note: 10 coins' worth of Gold Gifts sent = 1 Wealth EXP.</Text>}
              </View>
            )}
          </ScrollView>
        </View>
      );
    }
    if (mePage === 'detail') {
      const detailDescriptions = {
        'Achievement': 'Your TALKZY achievements and milestones will appear here when they are available on your account.',
        'Influence': 'Your influence information will appear here when the account service provides it.',
        'Game Level': 'Your game level and game progress will appear here.',
        'Level': 'Your TALKZY level information will appear here.',
        'Mystery': 'Mystery rewards and items will appear here when available.',
        'Props store': 'Available profile props and purchases will appear here.',
        'Special ID': 'Special ID options and eligibility will appear here.',
        'Title': 'Your earned titles will appear here.',
        'CP space': 'Your CP relationship information will appear here.',
        'Family': 'Explore families, join a community, or create one after official approval.',
        'Gift received': 'Your received gift history will appear here.',
        'Help and feedback': 'For help, use the in-app support channel when it is enabled for your account.',
        'Ticket Center': 'Your submitted support tickets will appear here.',
        'VIP': 'VIP membership details and available benefits will appear here.',
        'SVIP': 'SVIP membership details and available benefits will appear here.',
        'BlackList': 'Blocked accounts are managed from your account safety controls. If no blocked accounts are available, this list remains empty.'
      };
      return (
        <View style={lightPage}>
          {pageHeader(meDetail,()=>setMePage('home'))}
          <ScrollView contentContainerStyle={{padding:16,paddingBottom:30}}>
            <View style={{backgroundColor:'#F7F8FA',borderRadius:14,padding:18,marginBottom:14}}>
              <Text style={{fontSize:34,textAlign:'center',marginBottom:10}}>
                {meDetail==='Achievement'?'🏅':meDetail==='Influence'?'👑':meDetail==='Game Level'?'🎮':meDetail==='Level'?'💚':meDetail==='Mystery'?'🎭':meDetail==='Props store'?'🛍️':meDetail==='Special ID'?'🛡️':meDetail==='Title'?'🎖️':meDetail==='Family'?'👨‍👩‍👧':meDetail==='Gift received'?'🎁':meDetail==='Ticket Center'?'🎫':'♡'}
              </Text>
              <Text style={{fontSize:15,fontWeight:'800',color:'#25272B',textAlign:'center'}}>{meDetail}</Text>
              <Text style={{fontSize:13,color:'#777D84',textAlign:'center',lineHeight:20,marginTop:8}}>{detailDescriptions[meDetail] || 'This section is not available yet.'}</Text>
            </View>
            {meDetail==='Achievement' ? (
              <View style={{backgroundColor:'#FFFFFF',borderRadius:12,padding:16}}>
                <Text style={{fontSize:13,color:'#333',fontWeight:'700'}}>Medals earned</Text>
                <Text style={{fontSize:25,color:'#202226',fontWeight:'900',marginTop:6}}>{Number(profile?.medal_count||0).toLocaleString()}</Text>
              </View>
            ) : meDetail==='Invite friends' ? null : null}
            {['Achievement','Influence','Game Level','Level','Mystery','Props store','Special ID','Title','CP space','Family','Gift received','Help and feedback','Ticket Center','VIP','SVIP','BlackList'].includes(meDetail) && (
              <Text style={{fontSize:11,color:'#A0A4A8',textAlign:'center',marginTop:16}}>No account records are currently available to display.</Text>
            )}
          </ScrollView>
        </View>
      );
    }
    if (mePage === 'personal') return (
      <View style={lightPage}>
        {pageHeader('Personal Data',()=>setMePage('home'))}
        <ScrollView contentContainerStyle={{paddingBottom:24}} keyboardShouldPersistTaps="handled">
          <View style={{paddingHorizontal:16,paddingTop:18,paddingBottom:18,borderBottomWidth:1,borderBottomColor:'#F0F0F2'}}>
            <Text style={{fontSize:14,color:'#34363A',fontWeight:'800',marginBottom:12}}>Home Page Background</Text>
            <TouchableOpacity onPress={chooseBackground} style={{height:112,borderRadius:10,backgroundColor:'#F3F4F5',overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
              {backgroundUri || profile?.background_url ? <Image source={{uri:backgroundUri || profile.background_url}} style={{width:'100%',height:'100%'}} resizeMode="cover"/> : <Text style={{fontSize:28,color:'#9DA2A8'}}>＋ Select background photo</Text>}
              <View style={{position:'absolute',right:8,bottom:8,backgroundColor:'#27C7A3',paddingHorizontal:10,paddingVertical:6,borderRadius:14}}><Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'800'}}>Change background</Text></View>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={chooseAvatar} style={{height:82,paddingHorizontal:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#F2F2F4'}}>
            <View><Text style={{fontSize:14,color:'#34363A',fontWeight:'800'}}>Profile DP</Text><Text style={{fontSize:11,color:'#9A9DA2',marginTop:4}}>Shown in your profile header</Text></View>
            {avatarUri || profile?.avatar_url ? <Image source={{uri:avatarUri || profile.avatar_url}} style={{width:58,height:58,borderRadius:29}}/> : <Text style={{fontSize:22}}>＋</Text>}
          </TouchableOpacity>
          {row('','Nickname',displayName || profile?.display_name || 'Add nickname',()=>{setProfileEditField('Nickname');setProfileEditValue(displayName || profile?.display_name || '');})}
          {row('','Sex',gender === 'Male' ? 'Boy' : gender === 'Female' ? 'Girl' : gender,()=>Alert.alert('Sex','Choose your gender.',[{text:'Boy',onPress:()=>setGender('Male')},{text:'Girl',onPress:()=>setGender('Female')},{text:'Other',onPress:()=>setGender('Other')},{text:'Cancel',style:'cancel'}]))}
          {row('','Birthday',dateOfBirth || 'Select date',()=>{const d=dateOfBirth?new Date(dateOfBirth+'T00:00:00'):new Date();setDobCalendarMonth(new Date(d.getFullYear(),d.getMonth(),1));setShowDobCalendar(true);})}
          {row('','Country',country || 'Select country',()=>{setProfileEditField('Country');setProfileEditValue(country || profile?.country || 'India');})}
          {row('','Personal Signature',personalSignature || 'Add personal signature',()=>{setProfileEditField('Personal Signature');setProfileEditValue(personalSignature || profile?.bio || '');})}
          <View style={{paddingHorizontal:16,paddingTop:18}}>
            <TextInput value={personalSignature} onChangeText={setPersonalSignature} placeholder="Enter your personal signature" placeholderTextColor="#A8ADB2" maxLength={100} style={{color:'#33383D',fontSize:13,paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#E9EAEC'}}/>
            <Text style={{color:'#A3A7AC',fontSize:10,textAlign:'right'}}>{personalSignature.length}/100</Text>
            <TouchableOpacity disabled={profileSaving} onPress={savePersonalData} style={{backgroundColor:'#28C7A4',padding:13,borderRadius:8,alignItems:'center',marginTop:14}}><Text style={{color:'#FFFFFF',fontWeight:'800'}}>{profileSaving?'Saving…':'Save'}</Text></TouchableOpacity>
          </View>
        </ScrollView>
        <Modal visible={!!profileEditField} transparent animationType="fade" onRequestClose={()=>setProfileEditField(null)}>
          <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.45)',justifyContent:'center',padding:24}}>
            <View style={{backgroundColor:'#FFFFFF',borderRadius:14,padding:18}}>
              <Text style={{fontSize:17,fontWeight:'800',color:'#222',marginBottom:12}}>{profileEditField}</Text>
              <TextInput value={profileEditValue} onChangeText={setProfileEditValue} autoFocus placeholder={'Enter '+String(profileEditField||'').toLowerCase()} placeholderTextColor="#A8ADB2" style={{borderBottomWidth:1,borderBottomColor:'#DDE0E3',paddingVertical:10,color:'#222',fontSize:15}}/>
              <View style={{flexDirection:'row',justifyContent:'flex-end',marginTop:18}}>
                <TouchableOpacity onPress={()=>setProfileEditField(null)} style={{padding:10}}><Text style={{color:'#777'}}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity onPress={()=>{if(profileEditField==='Nickname')setDisplayName(profileEditValue);else if(profileEditField==='Country')setCountry(profileEditValue);else if(profileEditField==='Personal Signature')setPersonalSignature(profileEditValue);setProfileEditField(null);}} style={{padding:10}}><Text style={{color:'#25C7A3',fontWeight:'800'}}>Confirm</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
        <Modal visible={showDobCalendar} transparent animationType="slide" onRequestClose={()=>setShowDobCalendar(false)}>
          <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.45)',justifyContent:'flex-end'}}>
            <View style={{backgroundColor:'#FFFFFF',padding:18,borderTopLeftRadius:18,borderTopRightRadius:18}}>
              <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
                <TouchableOpacity onPress={()=>setDobCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
                <Text style={{fontWeight:'800',fontSize:16,color:'#222'}}>{dobCalendarMonth.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</Text>
                <TouchableOpacity onPress={()=>setDobCalendarMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}><HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" /></TouchableOpacity>
              </View>
              <View style={{flexDirection:'row',flexWrap:'wrap'}}>
                {Array.from({length:new Date(dobCalendarMonth.getFullYear(),dobCalendarMonth.getMonth(),1).getDay()},(_,i)=><View key={'blank'+i} style={{width:'14.28%',height:42}}/>)}
                {Array.from({length:new Date(dobCalendarMonth.getFullYear(),dobCalendarMonth.getMonth()+1,0).getDate()},(_,i)=>{const day=i+1;const val=dobCalendarMonth.getFullYear()+'-'+String(dobCalendarMonth.getMonth()+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');return <TouchableOpacity key={val} onPress={()=>{setDateOfBirth(val);setShowDobCalendar(false);}} style={{width:'14.28%',height:42,alignItems:'center',justifyContent:'center'}}><Text style={{color:val===dateOfBirth?'#28C7A4':'#333',fontWeight:val===dateOfBirth?'900':'500'}}>{day}</Text></TouchableOpacity>;})}
              </View>
              <TouchableOpacity onPress={()=>setShowDobCalendar(false)} style={{padding:12,alignItems:'center'}}><Text style={{color:'#28C7A4',fontWeight:'800'}}>Cancel</Text></TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
    if (mePage === 'settings') return (
      <View style={lightPage}>
        {pageHeader('Setting',()=>setMePage('home'))}
        <ScrollView contentContainerStyle={{paddingTop:6,paddingBottom:25}}>
          {row('♧','Account','🔴 Unprotected',()=>Alert.alert('Account','Your account is signed in and protected by TALKZY account authentication.'))}
          <View style={{height:10,backgroundColor:'#F5F5F7'}}/>
          {row('♧','Broadcast display',broadcastDisplay?'On':'Off',()=>setBroadcastDisplay(v=>!v))}
          {row('♙','Mic medal display',micMedalDisplay,()=>Alert.alert('Mic medal display','Choose medal display.',[{text:'VIP',onPress:()=>setMicMedalDisplay('VIP')},{text:'SVIP',onPress:()=>setMicMedalDisplay('SVIP')},{text:'Hide',onPress:()=>setMicMedalDisplay('Off')},{text:'Cancel',style:'cancel'}]))}
          {row('♧','Privacy',privacyMode?'Enabled':'',()=>setPrivacyMode(v=>!v))}
          {row('♙','BlackList','',()=>Alert.alert('BlackList','Your blocked users will appear here.'))}
          {row('◎','Language',language,()=>Alert.alert('Language','Choose a language.',[{text:'English',onPress:()=>setLanguage('English')},{text:'Hindi',onPress:()=>setLanguage('Hindi')},{text:'Cancel',style:'cancel'}]))}
          <View style={{height:10,backgroundColor:'#F5F5F7'}}/>
          {row('▧','Appeal Center','',()=>Alert.alert('Appeal Center','No appeals to display.'))}
          {row('▱','Version','V1.0.1',()=>Alert.alert('TALKZY','Version V1.0.1'))}
          {row('▤','Other agreements','',()=>Alert.alert('Agreements','Terms and privacy agreements.'))}
          <View style={{height:10,backgroundColor:'#F5F5F7'}}/>
          {row('♜','clear cache','',()=>Alert.alert('Clear cache','Clear temporary app cache?', [{text:'Cancel',style:'cancel'},{text:'Clear',onPress:()=>Alert.alert('Cache','Temporary cache cleared.')}]))}
          <TouchableOpacity onPress={signOut} style={{height:58,alignItems:'center',justifyContent:'center',backgroundColor:'#FFFFFF',marginTop:10}}><Text style={{fontSize:16,color:'#25C7A3'}}>Logout</Text></TouchableOpacity>
        </ScrollView>
      </View>
    );
    return (
      <View style={{flex:1,backgroundColor:'#F4F5FA',marginHorizontal:-15}}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:18}}>
          <View style={{paddingHorizontal:17,paddingTop:18,paddingBottom:18,backgroundColor:'#F0FFF9'}}>
            <View style={{flexDirection:'row',alignItems:'center'}}>
              <TouchableOpacity onPress={()=>openPublicProfile(profile)}>
                {profile?.avatar_url || avatarUri ? <Image source={{uri:avatarUri || profile.avatar_url}} style={{width:54,height:54,borderRadius:27,borderWidth:2,borderColor:'#31D0B0'}}/> : <View style={{width:54,height:54,borderRadius:27,backgroundColor:'#DDEBE7',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:28}}>👤</Text></View>}
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>openPublicProfile(profile)} style={{flex:1,marginLeft:10}}>
                <Text style={{fontSize:16,fontWeight:'900',color:'#17191D'}}>{profile?.display_name || displayName || 'TALKZY User'} ♂</Text>
                <Text style={{fontSize:11,color:'#737A80',marginTop:4}}>ID:{profile?.talkzy_id || '—'}</Text>
                <Text style={{fontSize:12,marginTop:5}}>🏅  {profile?.medal_count || 0} medals</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>setMePage('settings')}><HtmlCssIcon name="profile" size={22} color="#F7D98B" /></TouchableOpacity>
            </View>
            <TouchableOpacity onPress={()=>setMePage('personal')} style={{marginTop:12,marginLeft:65}}><Text numberOfLines={1} style={{fontSize:11,color:'#A0A4A8'}}>✎ {profile?.bio || personalSignature || 'Add your personal signature'}</Text></TouchableOpacity>
          </View>
          <View style={{backgroundColor:'#FFFFFF',paddingVertical:16,flexDirection:'row',justifyContent:'space-around',marginBottom:12}}>
            {[[String(profile?.visitor_count || 0),'Visitor'],[String(profile?.fans_count || 0),'Fans'],[String(profile?.follow_count || 0),'Follow']].map(([n,l])=><TouchableOpacity key={l} onPress={()=>Alert.alert(l,'Your '+l.toLowerCase()+' list')} style={{alignItems:'center',flex:1}}><Text style={{fontSize:22,fontWeight:'800',color:'#202226'}}>{n}</Text><Text style={{fontSize:12,color:'#A0A3A8',marginTop:5}}>{l}</Text></TouchableOpacity>)}
          </View>
          <View style={{marginHorizontal:16,backgroundColor:'#FFFFFF',borderRadius:14,padding:16,marginBottom:12}}>
            <TouchableOpacity onPress={openWallet} style={{flexDirection:'row',alignItems:'center',marginBottom:14}}><Text style={{fontSize:15,color:'#202226',flex:1}}>Wallet</Text><Text style={{fontSize:11,color:'#FFFFFF',backgroundColor:'#FF9B34',overflow:'hidden',borderRadius:12,paddingHorizontal:9,paddingVertical:4}}>🎁 First Buy Offer</Text><HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" /></TouchableOpacity>
            <View style={{flexDirection:'row',gap:10}}>
              {['VIP','SVIP'].map((v,i)=><TouchableOpacity key={v} onPress={()=>openMeDestination(v)} style={{flex:1,height:67,borderRadius:10,backgroundColor:i===0?'#FFF0BD':'#F9D7C5',flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14}}><Text style={{fontSize:16,fontWeight:'900',color:'#79501D'}}>{v}</Text><Text style={{fontSize:30}}>{i===0?'👑':'🏆'}</Text></TouchableOpacity>)}
            </View>
          </View>
          {isCoinSeller && <TouchableOpacity onPress={()=>setMePage('coinSeller')} style={{marginHorizontal:16,backgroundColor:'#FFFFFF',borderRadius:12,padding:15,marginBottom:12,flexDirection:'row',alignItems:'center'}}><Text style={{fontSize:14,color:'#202226',fontWeight:'700',flex:1}}>Coin Seller Panel</Text><HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" /></TouchableOpacity>}
          {isFounderAccount && (
          <>
          <View style={{marginHorizontal:16,backgroundColor:'#FFFFFF',borderRadius:14,paddingHorizontal:8,paddingVertical:14,marginBottom:12}}>
            <View style={{flexDirection:'row',flexWrap:'wrap'}}>
              {[
                ['⭐','Achievement','#FFF1D9'],['👑','Influence','#F1EEFF'],['🏆','Game Level','#FFE9E2'],['💚','Level','#E4FFF0'],
                ['🎭','Mystery','#F4E9FF'],['🛍️','Props store','#E1FFF7'],['🛡️','Special ID','#E4F7FF'],['🎖️','Title','#FFE9FB']
              ].map(([ic,label,bg])=><TouchableOpacity key={label} onPress={()=>openMeDestination(label)} style={{width:'25%',alignItems:'center',paddingVertical:9}}>
                <View style={{width:50,height:50,borderRadius:17,backgroundColor:bg,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:26}}>{ic}</Text></View>
                <Text style={{fontSize:12,fontWeight:'700',color:'#25272B',marginTop:7}}>{label}</Text>
              </TouchableOpacity>)}
            </View>
          </View>
          <View style={{marginHorizontal:16,backgroundColor:'#FFFFFF',borderRadius:14,overflow:'hidden'}}>
            {row('♡','CP','',()=>openMeDestination('CP'))}
            {row('♙','Gift received','',()=>openMeDestination('Gift received'))}
            {row('♧','Invite friends','',()=>openMeDestination('Invite friends'))}
            {row('?','Help and feedback','',()=>openMeDestination('Help and feedback'))}
            {row('▤','Ticket Center','View all tickets',()=>openMeDestination('Ticket Center'))}
            {row('⚙','Setting','',()=>setMePage('settings'))}
            {isFounderAccount && row('🎨','Founder Control Center','Manage prices, Prop Store, events, artwork and live content',()=>setMePage('assetStudio'))}
          </View>
          </>
          )}
          <View style={{marginHorizontal:16,backgroundColor:'#FFFFFF',borderRadius:14,overflow:'hidden',marginBottom:12}}>
            {row('♧','Family','Explore and join families',()=>openMeDestination('Family'))}
          </View>
        </ScrollView>
      </View>
    );
  }

  // =========================================
  // PROFILE COMPLETION SCREEN
  // =========================================

  function renderProfileSetup() {
    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 35 }}
      >

        <Heading>Complete Your Profile</Heading>

        <Text style={{ color: C.muted, marginBottom: 15 }}>
          Complete your details before entering TALKZY.
        </Text>

        <TouchableOpacity
          onPress={chooseAvatar}
          style={{ alignItems: 'center', marginVertical: 15 }}
        >
          {avatarUri ? (
            <Image
              source={{ uri: avatarUri }}
              style={{
                width: 105,
                height: 105,
                borderRadius: 55
              }}
            />
          ) : (
            <View
              style={{
                width: 105,
                height: 105,
                borderRadius: 55,
                backgroundColor: C.panel2,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: C.accent
              }}
            >
              <Text style={{ fontSize: 36 }}>📷</Text>
            </View>
          )}

          <Text
            style={{
              color: C.accent,
              marginTop: 10,
              fontWeight: '800'
            }}
          >
            Add Profile Picture
          </Text>
        </TouchableOpacity>

        <Field
          label="Display Name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Enter your name"
        />

        <SectionTitle>Gender</SectionTitle>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {['Male', 'Female', 'Other', 'Prefer not to say'].map(item => (
            <Chip
              key={item}
              title={item}
              active={gender === item}
              onPress={() => setGender(item)}
            />
          ))}
        </View>

        <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', marginTop: 15, marginBottom: 7 }}>Date of Birth</Text>
        <Pressable
          onPress={() => {
            const existing = dateOfBirth ? new Date(dateOfBirth + 'T00:00:00') : new Date();
            setDobCalendarMonth(Number.isNaN(existing.getTime()) ? new Date(new Date().getFullYear(), new Date().getMonth(), 1) : new Date(existing.getFullYear(), existing.getMonth(), 1));
            setShowDobCalendar(true);
          }}
          style={{ backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 14, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text style={{ color: dateOfBirth ? C.text : C.muted, fontSize: 14 }}>
            {dateOfBirth ? new Date(dateOfBirth + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Select your date of birth'}
          </Text>
          <HtmlCssIcon name="grid" size={22} color="#F7D98B" />
        </Pressable>
        <Modal visible={showDobCalendar} transparent animationType="slide" onRequestClose={() => setShowDobCalendar(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'flex-end' }}>
            <View style={{ backgroundColor: C.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 28 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                <Text style={{ color: C.text, fontSize: 18, fontWeight: '900' }}>Date of Birth</Text>
                <Pressable onPress={() => setShowDobCalendar(false)}><Text style={{ color: C.accent, fontWeight: '900' }}>CLOSE</Text></Pressable>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <Pressable onPress={() => setDobCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ padding: 10 }}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></Pressable>
                <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>{dobCalendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
                <Pressable
                  disabled={dobCalendarMonth.getFullYear() === new Date().getFullYear() && dobCalendarMonth.getMonth() === new Date().getMonth()}
                  onPress={() => setDobCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                  style={{ padding: 10, opacity: dobCalendarMonth.getFullYear() === new Date().getFullYear() && dobCalendarMonth.getMonth() === new Date().getMonth() ? 0.25 : 1 }}
                ><HtmlCssIcon name="arrowRight" size={22} color="#F7D98B" /></Pressable>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 }}>
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => <Text key={day} style={{ width: '13%', textAlign: 'center', color: C.muted, fontSize: 11, fontWeight: '800' }}>{day}</Text>)}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {Array.from({ length: new Date(dobCalendarMonth.getFullYear(), dobCalendarMonth.getMonth(), 1).getDay() }, (_, i) => <View key={'blank-' + i} style={{ width: '14.2857%', height: 43 }} />)}
                {Array.from({ length: new Date(dobCalendarMonth.getFullYear(), dobCalendarMonth.getMonth() + 1, 0).getDate() }, (_, i) => {
                  const day = i + 1;
                  const date = new Date(dobCalendarMonth.getFullYear(), dobCalendarMonth.getMonth(), day);
                  const value = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
                  const today = new Date(); today.setHours(0,0,0,0);
                  const disabled = date > today;
                  const selected = value === dateOfBirth;
                  return <Pressable key={value} disabled={disabled} onPress={() => { setDateOfBirth(value); setShowDobCalendar(false); }} style={{ width: '14.2857%', height: 43, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 35, height: 35, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? C.accent : 'transparent', borderWidth: !selected && value === (today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0')) ? 1 : 0, borderColor: C.accent }}>
                      <Text style={{ color: disabled ? C.muted : selected ? '#FFFFFF' : C.text, fontWeight: selected ? '900' : '600', opacity: disabled ? 0.35 : 1 }}>{day}</Text>
                    </View>
                  </Pressable>;
                })}
              </View>
              <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center', marginTop: 12 }}>Future dates are unavailable.</Text>
            </View>
          </View>
        </Modal>

        <Field
          label="Country"
          value={country}
          onChangeText={setCountry}
          placeholder="Enter your country"
        />
            <Field
  label="Language"
  value={language}
  onChangeText={setLanguage}
  placeholder="Select your language"
/>

<Field
  label="Bio"
  value={bio}
  onChangeText={setBio}
  placeholder="Tell us about yourself"
/>

        <Button
          title={saving ? 'Saving Profile...' : 'Complete Profile'}
          onPress={completeProfile}
          disabled={saving}
        />
      </ScrollView>
    );
  }

  // =========================================
  // LOGIN / SIGNUP SCREEN
  // =========================================

  function renderAuth() {
    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1, justifyContent: 'center',
          paddingTop: 22, paddingBottom: 42
        }}
      >
        <Brand />
        <View style={{ flexDirection: 'row', alignItems: 'center',
          justifyContent: 'center', marginBottom: 14 }}>
          <View style={{ width: 25, height: 1, backgroundColor: C.teal, opacity: 0.7 }} />
          <Text style={{ color: C.teal, fontSize: 9, fontWeight: '900',
            letterSpacing: 2, marginHorizontal: 10 }}>A WORLD OF VOICES</Text>
          <View style={{ width: 25, height: 1, backgroundColor: C.teal, opacity: 0.7 }} />
        </View>
        <Card style={{ padding: 20, backgroundColor: '#10172D',
          borderColor: '#35416A', borderRadius: 25 }}>
          <View style={{ width: 42, height: 4, borderRadius: 3,
            backgroundColor: C.teal, marginBottom: 17 }} />
          <Heading>
            {authMode === 'login'
              ? 'Welcome Back!'
              : 'Create Account'}
          </Heading>

          <Text style={{ color: C.muted, marginBottom: 10, lineHeight: 20, fontSize: 13 }}>
            {authMode === 'login'
              ? 'Your conversations, communities and favourite rooms are waiting.'
              : 'Find your people, join the conversation and make every moment count.'}
          </Text>

          <Field
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            keyboardType="email-address"
          />

          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry
          />

          {authMode === 'signup' && (
            <Field
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm your password"
              secureTextEntry
            />
          )}

          <Button
            title={
              saving
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Login'
                : 'Create Account'
            }
            onPress={
              authMode === 'login'
                ? signIn
                : signUp
            }
            disabled={saving}
          />

          <Button
            title="Continue with Google"
            secondary
            onPress={signInWithGoogle}
            disabled={saving}
          />

          <View style={{ marginTop: 20, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => {
                setAuthMode(
                  authMode === 'login' ? 'signup' : 'login'
                );

                setPassword('');
                setConfirmPassword('');
              }}
            >
              <Text style={{ color: C.accent, fontWeight: '800' }}>
                {authMode === 'login'
                  ? "Don't have an account? Sign Up"
                  : 'Already have an account? Login'}
              </Text>
            </TouchableOpacity>
          </View>
        </Card>
      </ScrollView>
    );
  }

  // =========================================
  // BOTTOM NAVIGATION
  // =========================================

  function renderBottomNavigation() {
    const tabs=[{name:'Room',icon:'🏠'},{name:'Games',icon:'🎮'},{name:'Moment',icon:'🧭'},{name:'Message',icon:'💬'},{name:'Me',icon:'👤'}];
    return <View style={{flexDirection:'row',backgroundColor:'#FFFFFF',paddingTop:4,paddingBottom:Platform.OS==='android'?7:5,paddingHorizontal:7,borderTopWidth:1,borderTopColor:'#F0F1F2'}}>
      {tabs.map(tab=>{const active=activeTab===tab.name;return <TouchableOpacity key={tab.name} onPress={()=>setActiveTab(tab.name)} style={{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:3,marginHorizontal:4}}>
        <View style={{width:34,height:29,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:active?'#D9F8ED':'transparent'}}><Text style={{fontSize:19,opacity:active?1:0.62}}>{tab.icon}</Text></View>
        <Text style={{color:active?'#20252B':'#A3AAB1',fontWeight:active?'900':'600',fontSize:10,marginTop:2}}>{tab.name}</Text>
      </TouchableOpacity>;})}
    </View>;
  }



  // =========================================
  // MAIN HEADER
  // =========================================

  function renderMainHeader() {
    // The top-right profile shortcut is intentionally removed.
    return null;
  }

  // =========================================
  // MAIN SCREEN CONTENT
  // =========================================

  
function renderMySubscription() {
  const hostRoom = selectedRoom?.owner_id === session?.user?.id ? selectedRoom : myRooms.find(room => room.owner_id === session?.user?.id && room.status === 'active');
  const renderActivityCard = activity => (
    <View key={activity.id} style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 15, overflow: 'hidden', marginBottom: 14 }}>
      {activity.poster_url ? <Image source={{ uri: activity.poster_url }} style={{ width: '100%', height: 145 }} resizeMode="cover" /> : null}
      <View style={{ padding: 13 }}>
        <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>{activity.title}</Text>
        <Text style={{ color: C.muted, fontSize: 12, marginTop: 5 }}>{activity.hosting_room?.room_name || 'TALKZY Room'}</Text>
        <Text style={{ color: C.muted, fontSize: 11, marginTop: 6 }}>{activity.starts_at ? new Date(activity.starts_at).toLocaleString() : 'Schedule pending'}</Text>
        {!!activity.welcome_message && <Text style={{ color: C.text, fontSize: 13, marginTop: 9 }}>{activity.welcome_message}</Text>}
        {!!activity.description && <Text style={{ color: C.muted, fontSize: 12, marginTop: 5 }}>{activity.description}</Text>}
        {showActivityDiscover ? <Pressable onPress={() => subscribeToCommunityActivity(activity, !activity.is_subscribed)} style={{ backgroundColor: activity.is_subscribed ? C.panel2 : C.accent, padding: 11, borderRadius: 10, alignItems: 'center', marginTop: 12 }}>
          <Text style={{ color: C.text, fontWeight: '900' }}>{activity.is_subscribed ? 'Subscribed ✓' : 'Subscribe'}</Text>
        </Pressable> : subscriptionTab === 'My Subscription' ? <Pressable onPress={() => subscribeToCommunityActivity(activity, false)} style={{ backgroundColor: C.panel2, padding: 10, borderRadius: 10, alignItems: 'center', marginTop: 12 }}>
          <Text style={{ color: C.text, fontWeight: '800' }}>Unsubscribe</Text>
        </Pressable> : null}
      </View>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#263D5C' }}>
      <StatusBar barStyle="light-content" backgroundColor="#263D5C" />
      <View style={{ flex: 1, padding: 16, backgroundColor: '#263D5C' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <Pressable onPress={() => { setShowMySubscription(false); setShowActivityDiscover(false); }} style={{ padding: 5 }}><Text style={{ color: C.primary, fontSize: 25, fontWeight: '900' }}>←</Text></Pressable>
        <Text style={{ color: C.text, fontSize: 20, fontWeight: '900' }}>{showActivityDiscover ? 'Subscribe Activity' : 'Activities'}</Text>
        <Pressable onPress={() => {
          if (!hostRoom) return Alert.alert('Room required', 'Only your own room can host an activity.');
          setActivitySelectedRoom(hostRoom); setActivityPoster(null); setActivityPosterTemplate(null);
          setActivityTitle(''); setActivityWelcomeMessage(''); setActivityDescription(''); setActivityGuestTalkzyIds('');
          setActivityDate(''); setActivityStartTime(''); setActivityDuration('2');
          setShowPosterOptions(false); setShowPosterTemplates(false); setShowPosterEditor(false); setShowCreateRoomActivity(true);
        }} style={{ padding: 5 }}><Text style={{ color: C.primary, fontSize: 29, fontWeight: '900' }}>＋</Text></Pressable>
      </View>
      {!showActivityDiscover && <View style={{ flexDirection: 'row', marginBottom: 16 }}>
        {['My Subscription', 'My Post'].map(tab => <Pressable key={tab} onPress={() => {
          setSubscriptionTab(tab); loadCommunityActivities(tab === 'My Post' ? 'posts' : 'subscriptions');
        }} style={{ flex: 1, paddingVertical: 13, borderRadius: 11, alignItems: 'center', marginHorizontal: 4, backgroundColor: subscriptionTab === tab ? C.accent : C.panel2, borderWidth: 1, borderColor: subscriptionTab === tab ? C.accent : C.line }}>
          <Text style={{ color: C.text, fontWeight: '900', fontSize: 13 }}>{tab}</Text>
        </Pressable>)}
      </View>}
      {showActivityDiscover && <Pressable onPress={() => { setShowActivityDiscover(false); loadCommunityActivities('subscriptions'); }} style={{ alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 8 }}>
        <Text style={{ color: C.primary, fontWeight: '800' }}>← Back to My Subscription</Text>
      </Pressable>}
      {loadingCommunityActivities ? <ActivityIndicator color={C.accent} style={{ marginTop: 28 }} /> : communityActivities.length ? communityActivities.map(renderActivityCard) :
        <View style={{ alignItems: 'center', padding: 28, marginTop: 18 }}>
          <Text style={{ fontSize: 38 }}>{subscriptionTab === 'My Post' ? '📝' : '🎉'}</Text>
          <Text style={{ color: C.text, fontWeight: '900', fontSize: 16, marginTop: 10 }}>{showActivityDiscover ? 'No live activities right now' : subscriptionTab === 'My Post' ? 'No activities posted yet' : 'No subscriptions yet'}</Text>
          <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 6 }}>{showActivityDiscover ? 'Live community activities will appear here.' : subscriptionTab === 'My Post' ? 'Tap + to create an activity for your room.' : 'Subscribe to live community activities to see them here.'}</Text>
        </View>}
      </View>
    </SafeAreaView>
  );
}

function renderPosterOptions() {
  return (
    <View style={{ flex: 1, padding: 16 }}>

      {/* HEADER */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 25
      }}>

        <Pressable
          onPress={() => setShowPosterOptions(false)}
          style={{
            position: 'absolute',
            left: 0,
            padding: 5
          }}
        >
          <Text style={{
            color: C.primary,
            fontSize: 25,
            fontWeight: '900'
          }}>
            ←
          </Text>
        </Pressable>

        <Text style={{
          color: C.text,
          fontSize: 20,
          fontWeight: '900'
        }}>
          Choose Activity Poster
        </Text>

      </View>

      {/* APP PROVIDED POSTERS */}
      <Pressable
        onPress={() => setShowPosterTemplates(true)}
        style={{
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 16,
          padding: 22,
          marginBottom: 18
        }}
      >
        <Text style={{ fontSize: 38 }}>🎉</Text>

        <Text style={{
          color: C.text,
          fontSize: 17,
          fontWeight: '900',
          marginTop: 12
        }}>
          App Provided Posters
        </Text>

        <Text style={{
          color: C.muted,
          fontSize: 13,
          marginTop: 6
        }}>
          Choose from TALKZY's ready-made party poster collection.
        </Text>

        <Text style={{
          color: C.primary,
          fontWeight: '900',
          marginTop: 12
        }}>
          Browse Posters →
        </Text>
      </Pressable>

      {/* CUSTOMIZE POSTER */}
      <Pressable
        onPress={() => {
          setShowPosterOptions(false);
          setShowPosterEditor(true);
        }}
        style={{
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 16,
          padding: 22
        }}
      >
        <Text style={{ fontSize: 38 }}>🎨</Text>

        <Text style={{
          color: C.text,
          fontSize: 17,
          fontWeight: '900',
          marginTop: 12
        }}>
          Upload My Own Poster
        </Text>

        <Text style={{
          color: C.muted,
          fontSize: 13,
          marginTop: 6
        }}>
          Upload a poster from your mobile gallery for this party only. Upload it again if you want to use it for another party.
        </Text>

        <Text style={{
          color: C.primary,
          fontWeight: '900',
          marginTop: 12
        }}>
          Choose from Gallery →
        </Text>
      </Pressable>

    </View>
  );
                     }

function renderPosterEditor() {
  return (
    <View style={{ flex: 1, padding: 16 }}>

      {/* HEADER */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 25
      }}>

        <Pressable
          onPress={() => {
            setShowPosterEditor(false);
            setShowPosterOptions(true);
          }}
          style={{
            position: 'absolute',
            left: 0,
            padding: 5
          }}
        >
          <Text style={{
            color: C.primary,
            fontSize: 25,
            fontWeight: '900'
          }}>
            ←
          </Text>
        </Pressable>

        <Text style={{
          color: C.text,
          fontSize: 20,
          fontWeight: '900'
        }}>
          Upload My Own Poster
        </Text>

      </View>

      {/* POSTER PREVIEW */}
      <Pressable
        onPress={chooseActivityPoster}
        style={{
          height: 200,
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 16,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {activityPoster ? (
          <Image
            source={{ uri: activityPoster }}
            style={{
              width: '100%',
              height: '100%'
            }}
            resizeMode="contain"
          />
        ) : (
          <>
            <Text style={{ fontSize: 45 }}>🖼️</Text>

            <Text style={{
              color: C.primary,
              fontWeight: '900',
              marginTop: 12
            }}>
              Choose Poster from Gallery
            </Text>

            <Text style={{
              color: C.muted,
              fontSize: 12,
              marginTop: 6
            }}>
              Select an image from your phone
            </Text>
          </>
        )}
      </Pressable>

      {/* CHOOSE AGAIN */}
      {activityPoster && (
        <Pressable
          onPress={chooseActivityPoster}
          style={{
            padding: 14,
            alignItems: 'center',
            marginTop: 12
          }}
        >
          <Text style={{
            color: C.primary,
            fontWeight: '900'
          }}>
            Choose Another Poster
          </Text>
        </Pressable>
      )}

      {/* USE POSTER */}
      <Pressable
        onPress={() => {
          if (!activityPoster) {
            Alert.alert(
              'Poster Required',
              'Please choose a poster first.'
            );
            return;
          }

          setShowPosterEditor(false);
        }}
        style={{
          backgroundColor: C.primary,
          padding: 16,
          borderRadius: 12,
          alignItems: 'center',
          marginTop: 22
        }}
      >
        <Text style={{
          color: '#FFFFFF',
          fontWeight: '900',
          fontSize: 15
        }}>
          Use This Poster
        </Text>
      </Pressable>

      <Text style={{
        color: C.muted,
        fontSize: 12,
        textAlign: 'center',
        marginTop: 15
      }}>
        This poster will be used for this party only.
      </Text>

    </View>
  );
           }

function renderPosterTemplates() {
  return (
    <View style={{ flex: 1, padding: 16 }}>

      {/* HEADER */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 25
      }}>

        <Pressable
          onPress={() => setShowPosterTemplates(false)}
          style={{
            position: 'absolute',
            left: 0,
            padding: 5
          }}
        >
          <Text style={{
            color: C.primary,
            fontSize: 25,
            fontWeight: '900'
          }}>
            ←
          </Text>
        </Pressable>

        <Text style={{
          color: C.text,
          fontSize: 20,
          fontWeight: '900'
        }}>
          Official TALKZY Posters
        </Text>

      </View>

{/* OFFICIAL POSTER THEMES WILL APPEAR HERE */}

      {/* EMPTY GALLERY */}
      <View style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 25
      }}>

        <Text style={{ fontSize: 55 }}>
          🎉
        </Text>

        <Text style={{
          color: C.text,
          fontSize: 18,
          fontWeight: '900',
          marginTop: 18,
          textAlign: 'center'
        }}>
          No Official Posters Available Yet
        </Text>

        <Text style={{
          color: C.muted,
          fontSize: 13,
          marginTop: 10,
          textAlign: 'center',
          lineHeight: 21
        }}>
          Official TALKZY poster themes will appear here when they are uploaded by the Main Owner or Assistant.
        </Text>

      </View>

    </View>
  );
}

function renderCreateRoomActivity() {
  const hostRoom = activitySelectedRoom || (selectedRoom?.owner_id === session?.user?.id ? selectedRoom : myRooms.find(room => room.owner_id === session?.user?.id && room.status === 'active'));
  const fieldLabel = { color: C.text, fontSize: 14, fontWeight: '900', marginBottom: 7, marginTop: 15 };
  const fieldStyle = { backgroundColor: C.panel2, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 12, fontSize: 14 };
  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: Platform.OS === 'android' ? 40 : 16, paddingBottom: 16, backgroundColor: '#263D5C' }}>
      <Modal visible={showActivityDatePicker} transparent animationType="slide" onRequestClose={()=>setShowActivityDatePicker(false)}>
        <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.65)',justifyContent:'flex-end'}}>
          <View style={{backgroundColor:C.panel,borderTopLeftRadius:20,borderTopRightRadius:20,padding:16,maxHeight:'72%'}}>
            <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
              <Text style={{color:C.text,fontSize:17,fontWeight:'900'}}>Select Activity Date</Text>
              <Pressable onPress={()=>setShowActivityDatePicker(false)}><Text style={{color:C.primary,fontWeight:'900'}}>CLOSE</Text></Pressable>
            </View>
            <ScrollView>
              {Array.from({length:120},(_,index)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+index);const value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return <Pressable key={value} onPress={()=>{setActivityDate(value);setShowActivityDatePicker(false);}} style={{paddingVertical:13,paddingHorizontal:10,borderRadius:9,backgroundColor:activityDate===value?C.panel2:'transparent'}}><Text style={{color:activityDate===value?C.primary:C.text,fontWeight:activityDate===value?'900':'600'}}>{d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</Text></Pressable>;})}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal visible={showActivityTimePicker} transparent animationType="slide" onRequestClose={()=>setShowActivityTimePicker(false)}>
        <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.65)',justifyContent:'flex-end'}}>
          <View style={{backgroundColor:C.panel,borderTopLeftRadius:20,borderTopRightRadius:20,padding:16,maxHeight:'72%'}}>
            <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
              <Text style={{color:C.text,fontSize:17,fontWeight:'900'}}>Select Start Time</Text>
              <Pressable onPress={()=>setShowActivityTimePicker(false)}><Text style={{color:C.primary,fontWeight:'900'}}>CLOSE</Text></Pressable>
            </View>
            <ScrollView>
              {Array.from({length:48},(_,index)=>{const hour=Math.floor(index/2);const minute=index%2?30:0;const value=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');return <Pressable key={value} onPress={()=>{setActivityStartTime(value);setShowActivityTimePicker(false);}} style={{paddingVertical:13,paddingHorizontal:10,borderRadius:9,backgroundColor:activityStartTime===value?C.panel2:'transparent'}}><Text style={{color:activityStartTime===value?C.primary:C.text,fontWeight:activityStartTime===value?'900':'600'}}>{value}</Text></Pressable>;})}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
        <Pressable onPress={() => setShowCreateRoomActivity(false)} style={{ position: 'absolute', left: 0, padding: 5 }}><Text style={{ color: C.primary, fontSize: 25, fontWeight: '900' }}>←</Text></Pressable>
        <Text style={{ color: C.text, fontSize: 20, fontWeight: '900' }}>Create Activity</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={{ backgroundColor: C.panel, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13 }}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '900', marginBottom: 10 }}>Activity Poster</Text>
          <Pressable onPress={() => setShowPosterOptions(true)} style={{ height: 165, borderRadius: 12, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {activityPoster || activityPosterTemplate?.image_url ? <Image source={{ uri: activityPoster || activityPosterTemplate.image_url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> :
              <><Text style={{ fontSize: 38 }}>🖼️</Text><Text style={{ color: C.primary, fontWeight: '900', marginTop: 8 }}>Upload Activity Poster</Text><Text style={{ color: C.muted, fontSize: 11, marginTop: 4 }}>16:9 image · JPG, PNG or WEBP · max 5 MB</Text></>}
          </Pressable>
          <Text style={fieldLabel}>Activity Name</Text>
          <TextInput value={activityTitle} onChangeText={setActivityTitle} placeholder="Enter activity name" placeholderTextColor={C.muted} maxLength={100} style={fieldStyle} />
          <Text style={fieldLabel}>Welcome Message</Text>
          <TextInput value={activityWelcomeMessage} onChangeText={setActivityWelcomeMessage} placeholder="Write a welcome message" placeholderTextColor={C.muted} maxLength={500} style={fieldStyle} />
          <Text style={fieldLabel}>Activity Description</Text>
          <TextInput value={activityDescription} onChangeText={setActivityDescription} placeholder="Describe your activity..." placeholderTextColor={C.muted} multiline numberOfLines={4} maxLength={2000} textAlignVertical="top" style={[fieldStyle, { minHeight: 95 }]} />
        </View>
        <View style={{ backgroundColor: C.panel, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13, marginTop: 13 }}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>Activity Schedule</Text>
          <Text style={fieldLabel}>Activity Date</Text>
          <Pressable onPress={() => setShowActivityDatePicker(true)} style={[fieldStyle,{justifyContent:'center'}]}>
            <Text style={{color:activityDate?C.text:C.muted}}>{activityDate || 'Select date'}</Text>
          </Pressable>
          <Text style={fieldLabel}>Start Time</Text>
          <Pressable onPress={() => setShowActivityTimePicker(true)} style={[fieldStyle,{justifyContent:'center'}]}>
            <Text style={{color:activityStartTime?C.text:C.muted}}>{activityStartTime || 'Select start time'}</Text>
          </Pressable>
          <Text style={fieldLabel}>Duration</Text>
          <View style={{flexDirection:'row',gap:8,marginTop:4}}>
            {['2','3','4'].map(hours=><Pressable key={hours} onPress={()=>setActivityDuration(hours)} style={{flex:1,paddingVertical:12,borderRadius:10,alignItems:'center',backgroundColor:activityDuration===hours?C.accent:C.panel2,borderWidth:1,borderColor:activityDuration===hours?C.primary:C.line}}>
              <Text style={{color:C.text,fontWeight:'900'}}>{hours} hrs</Text>
            </Pressable>)}
          </View>
        </View>
        <View style={{ backgroundColor: C.panel, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13, marginTop: 13 }}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>Invite Guests</Text>
          <Text style={{ color: C.muted, fontSize: 11, marginTop: 5 }}>Optional · Enter TALKZY IDs separated by commas or spaces (up to 100).</Text>
          <TextInput value={activityGuestTalkzyIds} onChangeText={setActivityGuestTalkzyIds} placeholder="e.g. 1234567, 2345678" placeholderTextColor={C.muted} autoCapitalize="none" style={[fieldStyle, { marginTop: 10 }]} />
        </View>
        <TouchableOpacity activeOpacity={0.85} onPress={() => openWallet()} style={{ backgroundColor: C.panel, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13, marginTop: 13 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: C.text, fontWeight: '900' }}>Creation Fee</Text><View style={{ flex: 1 }} /><Text style={{ color: C.gold, fontWeight: '900' }}>🪙 200 Gold Coins</Text></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 7 }}><Text style={{ color: C.muted, fontSize: 11 }}>Available wallet balance</Text><Text style={{ color: C.gold, fontSize: 12, fontWeight: '900' }}>{Number(walletBalance || 0).toLocaleString('en-IN')} coins</Text></View>
          <Text style={{ color: C.muted, fontSize: 10, marginTop: 5 }}>Tap to open Wallet. Fee is deducted only when publishing succeeds.</Text>
        </TouchableOpacity>
        <Pressable disabled={creatingCommunityActivity} onPress={publishCommunityActivity} style={{ backgroundColor: creatingCommunityActivity ? C.panel2 : C.accent, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 16, opacity: creatingCommunityActivity ? 0.7 : 1 }}>
          {creatingCommunityActivity ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 15 }}>CREATE NOW</Text>}
        </Pressable>
      </ScrollView>
    </View>
  );
}

function calculateEventEndAt() {
  if (!eventDraft.start_at) return '';

  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(
      eventDraft.start_at.trim()
    );

  if (!match) return '';

  const [, year, month, day, hour, minute] = match;

  const start = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  );

  if (
    start.getFullYear() !== Number(year) ||
    start.getMonth() !== Number(month) - 1 ||
    start.getDate() !== Number(day) ||
    start.getHours() !== Number(hour) ||
    start.getMinutes() !== Number(minute)
  ) {
    return '';
  }

  const end = new Date(start);

  if (eventDraft.duration === '7_days') {
    end.setDate(end.getDate() + 7);
  } else {
    const originalDay = end.getDate();

    end.setDate(1);
    end.setMonth(end.getMonth() + 1);

    const lastDay = new Date(
      end.getFullYear(),
      end.getMonth() + 1,
      0
    ).getDate();

    end.setDate(Math.min(originalDay, lastDay));
  }

  const pad = value => String(value).padStart(2, '0');

  return (
    `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}` +
    ` ${pad(end.getHours())}:${pad(end.getMinutes())}`
  );
}


  // =========================================
  // EVENTS: OFFICIAL EVENT MANAGEMENT LIST
  // =========================================

  function renderEventManagementList() {
    return (
      <View style={{ padding: 16, paddingBottom: 30 }}>

        <TouchableOpacity
          onPress={() => {
            setScreen('main');
            setActiveTab('Me');
          }}
          style={{
            alignSelf: 'flex-start',
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 10,
            paddingVertical: 10,
            paddingHorizontal: 15,
            marginBottom: 20
          }}
        >
          <Text style={{ color: C.text, fontWeight: '800' }}>
            ← Back
          </Text>
        </TouchableOpacity>

        <Text
          style={{
            color: C.text,
            fontSize: 22,
            fontWeight: '900',
            marginBottom: 22
          }}
        >
          Official Event Management
        </Text>

        <TouchableOpacity
          onPress={() => {
  setEventDraft({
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

  setShowEventPreview(false);
  setScreen('eventManagement');
}}
          style={{
            backgroundColor: C.accent,
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginBottom: 25
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>
            + Create New Event
          </Text>
        </TouchableOpacity>

        {/* SCHEDULED EVENTS */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 12
          }}
        >
          Scheduled Events
        </Text>

        <View
          style={{
            backgroundColor: C.panel,
            padding: 20,
            borderRadius: 12,
            marginBottom: 25
          }}
        >
          <Text style={{ color: C.muted, textAlign: 'center' }}>
            No Scheduled Events
          </Text>
        </View>

        {/* LIVE EVENTS */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 12
          }}
        >
          Live Events
        </Text>

        <View
          style={{
            backgroundColor: C.panel,
            padding: 20,
            borderRadius: 12
          }}
        >
          <Text style={{ color: C.muted, textAlign: 'center' }}>
            No Live Events
          </Text>
        </View>

      </View>
    );
}
           

  // =========================================
  // EVENTS: OFFICIAL EVENT MANAGEMENT
  // =========================================

  function renderEventManagement() {
    return (
      <View style={{ padding: 16, paddingBottom: 30 }}>
         {/* BACK TO EVENT MANAGEMENT LIST */}
      <TouchableOpacity
        onPress={() => {
          setShowEventPreview(false);
          setScreen('eventManagementList');
        }}
        style={{
          alignSelf: 'flex-start',
          backgroundColor: C.panel,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 10,
          paddingVertical: 10,
          paddingHorizontal: 15,
          marginBottom: 18
        }}
      >
        <Text style={{ color: C.text, fontWeight: '800' }}>
          ← Back
        </Text>
      </TouchableOpacity>

        <Text
          style={{
            color: C.text,
            fontSize: 22,
            fontWeight: '900',
            marginBottom: 20
          }}
        >
          Create Official Event
        </Text>

        {/* EVENT NAME */}
        <Text style={{ color: C.text, fontWeight: '800', marginBottom: 8 }}>
          Event Name
        </Text>

        <TextInput
          value={eventDraft.event_name}
          onChangeText={value =>
            setEventDraft(previous => ({
              ...previous,
              event_name: value
            }))
          }
          placeholder="Enter event name"
          placeholderTextColor={C.muted}
          style={{
            backgroundColor: C.panel,
            color: C.text,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: C.line,
            padding: 14,
            marginBottom: 22
          }}
        />

        {/* EVENT POSTER */}
        <Text style={{ color: C.text, fontWeight: '800', marginBottom: 10 }}>
          Event Poster (16:8)
        </Text>

        <TouchableOpacity
          onPress={() => chooseEventImage('poster_uri')}
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.accent,
            borderRadius: 12,
            padding: 15,
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <Text style={{ color: C.text, fontWeight: '800' }}>
            Upload Event Poster
          </Text>
        </TouchableOpacity>

        {eventDraft.poster_uri && (
          <Image
            source={{ uri: eventDraft.poster_uri }}
            style={{
              width: '100%',
              aspectRatio: 2,
              borderRadius: 10,
              marginBottom: 22
            }}
            resizeMode="cover"
          />
        )}

        {/* EVENT BACKGROUND */}
        <Text style={{ color: C.text, fontWeight: '800', marginBottom: 10 }}>
          Event Background
        </Text>

        <TouchableOpacity
          onPress={() => chooseEventImage('background_uri')}
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.accent,
            borderRadius: 12,
            padding: 15,
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <Text style={{ color: C.text, fontWeight: '800' }}>
            Upload Event Background
          </Text>
        </TouchableOpacity>

        {eventDraft.background_uri && (
          <Image
            source={{ uri: eventDraft.background_uri }}
            style={{
              width: '100%',
              height: 150,
              borderRadius: 10,
              marginBottom: 22
            }}
            resizeMode="cover"
          />
        )}

        {/* BORDER DESIGN */}
        <Text style={{ color: C.text, fontWeight: '800', marginBottom: 10 }}>
          Event Border Design (Transparent PNG)
        </Text>

        <TouchableOpacity
          onPress={() => chooseEventImage('border_uri')}
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.accent,
            borderRadius: 12,
            padding: 15,
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <Text style={{ color: C.text, fontWeight: '800' }}>
            Upload Border Design
          </Text>
        </TouchableOpacity>
        {eventDraft.border_uri && (
          <Image
            source={{ uri: eventDraft.border_uri }}
            style={{
              width: '100%',
              height: 150,
              marginBottom: 22
            }}
            resizeMode="contain"
          />
        )}
             

        
        {/* EVENT GIFTS */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 15
          }}
        >
          Event Gifts (Exactly 3)
        </Text>

        {eventDraft.gifts.map((gift, index) => (
          <View
            key={index}
            style={{
              backgroundColor: C.panel,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.line,
              padding: 14,
              marginBottom: 15
            }}
          >
            <Text
              style={{
                color: C.accent,
                fontWeight: '900',
                fontSize: 15,
                marginBottom: 12
              }}
            >
              Gift {index + 1}
            </Text>

            <TouchableOpacity
              onPress={() => chooseEventImage(null, index)}
              style={{
                backgroundColor: C.panel2,
                borderRadius: 10,
                padding: 14,
                alignItems: 'center',
                marginBottom: 12
              }}
            >
              <Text style={{ color: C.text, fontWeight: '800' }}>
                {gift.image_uri ? 'Change Gift Image' : 'Upload Gift Image'}
              </Text>
            </TouchableOpacity>

            {gift.image_uri && (
              <Image
                source={{ uri: gift.image_uri }}
                style={{
                  width: 85,
                  height: 85,
                  alignSelf: 'center',
                  marginBottom: 12
                }}
                resizeMode="contain"
              />
            )}

            <TextInput
              value={gift.name}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updatedGifts = [...previous.gifts];
                  updatedGifts[index] = {
                    ...updatedGifts[index],
                    name: value
                  };
                  return { ...previous, gifts: updatedGifts };
                });
              }}
              placeholder="Enter gift name"
              placeholderTextColor={C.muted}
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12,
                marginBottom: 10
              }}
            />

            <TextInput
              value={gift.coin_value}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updatedGifts = [...previous.gifts];
                  updatedGifts[index] = {
                    ...updatedGifts[index],
                    coin_value: value
                  };
                  return { ...previous, gifts: updatedGifts };
                });
              }}
              placeholder="Gift coin value"
              placeholderTextColor={C.muted}
              keyboardType="numeric"
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12
              }}
            />
          </View>
        ))}
         
        {/* EVENT DURATION */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginTop: 10,
            marginBottom: 12
          }}
        >
          Event Duration
        </Text>

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 22 }}>
          {[
            { label: '7 Days', value: '7_days' },
            { label: '1 Month', value: '1_month' }
          ].map(option => (
            <TouchableOpacity
              key={option.value}
              onPress={() =>
                setEventDraft(previous => ({
                  ...previous,
                  duration: option.value
                }))
              }
              style={{
                flex: 1,
                padding: 15,
                borderRadius: 10,
                alignItems: 'center',
                backgroundColor:
                  eventDraft.duration === option.value
                    ? C.accent
                    : C.panel,
                borderWidth: 1,
                borderColor: C.line
              }}
            >
              <Text style={{ color: C.text, fontWeight: '800' }}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* EVENT START DATE AND TIME */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 10
          }}
        >
          Event Start Date & Time
        </Text>

        <TextInput
          value={eventDraft.start_at}
          onChangeText={value =>
            setEventDraft(previous => ({
              ...previous,
              start_at: value
            }))
          }
          placeholder="YYYY-MM-DDTHH:MM"
          placeholderTextColor={C.muted}
          style={{
            backgroundColor: C.panel,
            color: C.text,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: C.line,
            padding: 14,
            marginBottom: 10
          }}
        />

        <Text style={{ color: C.muted, fontSize: 12, marginBottom: 20 }}>
          Enter the scheduled start time in India local time. The event end
          time will be calculated automatically from the selected duration.
        </Text>

        {/* AUTOMATIC EVENT END TIME */}
        <View
          style={{
            backgroundColor: C.panel,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: C.line,
            padding: 14,
            marginBottom: 22
          }}
        >
          <Text
            style={{
              color: C.text,
              fontWeight: '800',
              marginBottom: 8
            }}
          >
            Automatically Calculated End Date & Time
          </Text>

          <Text
            style={{
              color: C.accent,
              fontSize: 16,
              fontWeight: '900'
            }}
          >
            {calculateEventEndAt() || 'Enter a valid start date and time'}
          </Text>
        </View>


     {/* EVENT RULES */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginTop: 10,
            marginBottom: 12
          }}
        >
          Event Rules
        </Text>

        <TextInput
          value={eventDraft.rules}
          onChangeText={value =>
            setEventDraft(previous => ({
              ...previous,
              rules: value
            }))
          }
          placeholder="Write the rules and conditions of this event..."
          placeholderTextColor={C.muted}
          multiline
          textAlignVertical="top"
          style={{
            backgroundColor: C.panel,
            color: C.text,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: C.line,
            padding: 14,
            minHeight: 130,
            marginBottom: 22
          }}
        />

        {/* TOP 3 WINNER REWARDS */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 14
          }}
        >
          Top 3 Winner Rewards
        </Text>

        {eventDraft.top_rewards.map((reward, index) => (
          <View
            key={index}
            style={{
              backgroundColor: C.panel,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.line,
              padding: 14,
              marginBottom: 12
            }}
          >
            <Text
              style={{
                color: C.gold,
                fontWeight: '900',
                marginBottom: 10
              }}
            >
              {['🥇 First Place', '🥈 Second Place', '🥉 Third Place'][index]}
            </Text>

            <TextInput
              value={reward.description}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updatedRewards = [...previous.top_rewards];

                  updatedRewards[index] = {
                    ...updatedRewards[index],
                    description: value
                  };

                  return {
                    ...previous,
                    top_rewards: updatedRewards
                  };
                });
              }}
              placeholder="Describe the winner reward..."
              placeholderTextColor={C.muted}
              multiline
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12,
                minHeight: 65
              }}
            />
          </View>
        ))}
             
        {/* EVENT MILESTONES */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginTop: 12,
            marginBottom: 12
          }}
        >
          Event Milestones
        </Text>

        <Text
          style={{
            color: C.muted,
            fontSize: 12,
            marginBottom: 14
          }}
        >
          Add as many milestones as needed. Each milestone can reward gifts, coins, or VIP.
        </Text>

        {eventDraft.milestones.map((milestone, index) => (
          <View
            key={milestone.id || index}
            style={{
              backgroundColor: C.panel,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.line,
              padding: 14,
              marginBottom: 14
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14
              }}
            >
              <Text style={{ color: C.accent, fontWeight: '900' }}>
                Milestone {index + 1}
              </Text>

              <TouchableOpacity
                onPress={() =>
                  setEventDraft(previous => ({
                    ...previous,
                    milestones: previous.milestones.filter(
                      (_, i) => i !== index
                    )
                  }))
                }
              >
                <Text style={{ color: C.danger, fontWeight: '800' }}>
                  Remove
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              value={milestone.target}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updated = [...previous.milestones];
                  updated[index] = {
                    ...updated[index],
                    target: value
                  };
                  return { ...previous, milestones: updated };
                });
              }}
              placeholder="Target coins spent"
              placeholderTextColor={C.muted}
              keyboardType="numeric"
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12,
                marginBottom: 14
              }}
            />

            <Text
              style={{
                color: C.text,
                fontWeight: '800',
                marginBottom: 10
              }}
            >
              Reward Type
            </Text>

            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                marginBottom: 14
              }}
            >
              {['gift', 'coins', 'vip'].map(type => (
                <TouchableOpacity
                  key={type}
                  onPress={() => {
                    setEventDraft(previous => {
                      const updated = [...previous.milestones];
                      updated[index] = {
                        ...updated[index],
                        reward_type: type
                      };
                      return { ...previous, milestones: updated };
                    });
                  }}
                  style={{
                    flex: 1,
                    padding: 11,
                    borderRadius: 9,
                    alignItems: 'center',
                    backgroundColor:
                      milestone.reward_type === type
                        ? C.accent
                        : C.panel2
                  }}
                >
                  <Text style={{ color: C.text, fontWeight: '800' }}>
                    {type.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              value={milestone.reward_description}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updated = [...previous.milestones];
                  updated[index] = {
                    ...updated[index],
                    reward_description: value
                  };
                  return { ...previous, milestones: updated };
                });
              }}
              placeholder="Describe the milestone reward..."
              placeholderTextColor={C.muted}
              multiline
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12,
                minHeight: 65
              }}
            />
          </View>
        ))}

        <TouchableOpacity
          onPress={() =>
            setEventDraft(previous => ({
              ...previous,
              milestones: [
                ...previous.milestones,
                {
                  id: `milestone-${Date.now()}`,
                  target: '',
                  reward_type: 'coins',
                  reward_description: ''
                }
              ]
            }))
          }
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.accent,
            borderRadius: 10,
            padding: 15,
            alignItems: 'center',
            marginBottom: 20
          }}
        >
          <Text style={{ color: C.accent, fontWeight: '900' }}>
            + Add Another Milestone
          </Text>
        </TouchableOpacity>
                     {/* PREVIEW EVENT BUTTON */}
        <TouchableOpacity
          onPress={handlePreviewEvent}
          style={{
            backgroundColor: C.accent,
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginTop: 5,
            marginBottom: 20
          }}
        >
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 16,
              fontWeight: '900'
            }}
          >
            Preview Event
          </Text>
        </TouchableOpacity>

      </View>
    );
                 }


function renderEventPreview() {
  return (
    <View style={{ padding: 16, paddingBottom: 35 }}>
   


      {/* BACK TO EVENT EDITING */}
      <TouchableOpacity
        onPress={() => setShowEventPreview(false)}
        style={{
          alignSelf: 'flex-start',
          backgroundColor: C.panel,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 10,
          paddingVertical: 11,
          paddingHorizontal: 16,
          marginBottom: 18
        }}
      >
        <Text style={{ color: C.text, fontWeight: '800' }}>
          ← Back to Edit
        </Text>
      </TouchableOpacity>

      <Text
        style={{
          color: C.text,
          fontSize: 22,
          fontWeight: '900',
          marginBottom: 18
        }}
      >
        Preview Official Event
      </Text>
         
      

      {/* EVENT POSTER */}
      {eventDraft.poster_uri ? (
        <Image
          source={{ uri: eventDraft.poster_uri }}
          style={{
            width: '100%',
            aspectRatio: 2,
            borderRadius: 12,
            marginBottom: 18
          }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={{
            width: '100%',
            aspectRatio: 2,
            backgroundColor: C.panel,
            borderRadius: 12,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 18
          }}
        >
          <Text style={{ color: C.muted }}>
            Event Poster Not Selected
          </Text>
        </View>
      )}

      {/* EVENT NAME */}
      <Text
        style={{
          color: C.text,
          fontSize: 21,
          fontWeight: '900',
          marginBottom: 18
        }}
      >
        {eventDraft.event_name || 'Untitled Event'}
      </Text>

      {/* EVENT BACKGROUND */}
      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 10 }}>
        Event Background
      </Text>

      {eventDraft.background_uri ? (
        <Image
          source={{ uri: eventDraft.background_uri }}
          style={{
            width: '100%',
            height: 150,
            borderRadius: 10,
            marginBottom: 18
          }}
          resizeMode="cover"
        />
      ) : (
        <Text style={{ color: C.muted, marginBottom: 18 }}>
          No background selected
        </Text>
      )}

      {/* BORDER DESIGN */}
      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 10 }}>
        Border Design
      </Text>

      {eventDraft.border_uri ? (
        <Image
          source={{ uri: eventDraft.border_uri }}
          style={{
            width: '100%',
            height: 150,
            marginBottom: 18
          }}
          resizeMode="contain"
        />
      ) : (
        <Text style={{ color: C.muted, marginBottom: 18 }}>
          No border design selected
        </Text>
      )}

      {/* EVENT DURATION */}
      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 8 }}>
        Event Duration
      </Text>

      <Text style={{ color: C.muted, marginBottom: 18 }}>
        {eventDraft.duration === '7_days' ? '7 Days' : '1 Month'}
      </Text>

      {/* EVENT SCHEDULE */}
      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 8 }}>
        Event Start
      </Text>

      <Text style={{ color: C.muted, marginBottom: 14 }}>
        {eventDraft.start_at || 'Not selected'}
      </Text>

      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 8 }}>
        Event End
      </Text>

      <Text style={{ color: C.accent, marginBottom: 22 }}>
        {calculateEventEndAt() || 'Not calculated'}
      </Text>

      {/* EVENT GIFTS */}
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 14 }}>
        Event Gifts
      </Text>

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 22 }}>
        {eventDraft.gifts.map((gift, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              backgroundColor: C.panel,
              borderRadius: 10,
              padding: 8,
              alignItems: 'center'
            }}
          >
            {gift.image_uri ? (
              <Image
                source={{ uri: gift.image_uri }}
                style={{ width: 55, height: 55 }}
                resizeMode="contain"
              />
            ) : (
              <Text style={{ fontSize: 28 }}>🎁</Text>
            )}

            <Text style={{ color: C.text, fontWeight: '800', textAlign: 'center' }}>
              {gift.name || `Gift ${index + 1}`}
            </Text>

            <Text style={{ color: C.gold, fontSize: 12 }}>
              {gift.coin_value || '0'} Coins
            </Text>
          </View>
        ))}
      </View>

      {/* EVENT RULES */}
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 10 }}>
        Event Rules
      </Text>

      <Text style={{ color: C.muted, marginBottom: 22 }}>
        {eventDraft.rules || 'No rules added yet.'}
      </Text>

      {/* TOP 3 REWARDS */}
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 12 }}>
        Top 3 Winner Rewards
      </Text>

      {eventDraft.top_rewards.map((reward, index) => (
        <View
          key={index}
          style={{
            backgroundColor: C.panel,
            padding: 12,
            borderRadius: 10,
            marginBottom: 10
          }}
        >
          <Text style={{ color: C.gold, fontWeight: '900' }}>
            {['🥇 First Place', '🥈 Second Place', '🥉 Third Place'][index]}
          </Text>

          <Text style={{ color: C.muted, marginTop: 6 }}>
            {reward.description || 'No reward added'}
          </Text>
        </View>
      ))}

      {/* MILESTONES */}
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginTop: 14, marginBottom: 12 }}>
        Event Milestones
      </Text>

      {eventDraft.milestones.length === 0 ? (
        <Text style={{ color: C.muted }}>
          No milestones added yet.
        </Text>
      ) : (
        eventDraft.milestones.map((milestone, index) => (
          <View
            key={milestone.id || index}
            style={{
              backgroundColor: C.panel,
              padding: 12,
              borderRadius: 10,
              marginBottom: 10
            }}
          >
            <Text style={{ color: C.accent, fontWeight: '900' }}>
              Milestone {index + 1}
            </Text>

            <Text style={{ color: C.text, marginTop: 6 }}>
              Target: {milestone.target || 'Not set'} Coins
            </Text>

            <Text style={{ color: C.text, marginTop: 5 }}>
              Reward Type: {(milestone.reward_type || 'coins').toUpperCase()}
            </Text>

            <Text style={{ color: C.muted, marginTop: 5 }}>
              {milestone.reward_description || 'No reward description'}
            </Text>
          </View>
        ))
      )}

      {/* PUBLISH EVENT BUTTON */}
      <TouchableOpacity
        disabled={true}
        style={{
          backgroundColor: C.panel2,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 12,
          padding: 17,
          alignItems: 'center',
          marginTop: 22,
          opacity: 0.55
        }}
      >
        <Text
          style={{
            color: C.muted,
            fontSize: 16,
            fontWeight: '900'
          }}
        >
          Publish Event
        </Text>
      </TouchableOpacity>

         
    </View>
  );
         }
           
function handlePreviewEvent() {
  if (!eventDraft.event_name.trim()) {
    Alert.alert('Missing Information', 'Please enter the event name.');
    return;
  }

  if (!eventDraft.poster_uri) {
    Alert.alert('Missing Information', 'Please upload the event poster.');
    return;
  }

  if (!eventDraft.background_uri) {
    Alert.alert('Missing Information', 'Please upload the event background.');
    return;
  }

  if (!eventDraft.border_uri) {
    Alert.alert('Missing Information', 'Please upload the border design.');
    return;
  }

  for (let i = 0; i < 3; i++) {
    const gift = eventDraft.gifts[i];

    if (
      !gift ||
      !gift.image_uri ||
      !gift.name.trim() ||
      !/^[1-9]\d*$/.test(String(gift.coin_value).trim())
    ) {
      Alert.alert(
        'Incomplete Gift',
        `Please complete Gift ${i + 1}: image, name and a valid coin value.`
      );
      return;
    }
  }

  const startValue = eventDraft.start_at.trim();
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(startValue);

  if (!dateMatch) {
    Alert.alert(
      'Invalid Start Time',
      'Enter the date and time in YYYY-MM-DDTHH:MM format.'
    );
    return;
  }

  const [, year, month, day, hour, minute] = dateMatch;
  const startDate = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  );

  if (
    startDate.getFullYear() !== Number(year) ||
    startDate.getMonth() !== Number(month) - 1 ||
    startDate.getDate() !== Number(day) ||
    startDate.getHours() !== Number(hour) ||
    startDate.getMinutes() !== Number(minute)
  ) {
    Alert.alert('Invalid Start Time', 'Please enter a valid date and time.');
    return;
  }

  if (!eventDraft.rules.trim()) {
    Alert.alert('Missing Information', 'Please enter the event rules.');
    return;
  }
   if (startDate.getTime() <= Date.now()) {
    Alert.alert(
      'Invalid Start Time',
      'The event start time must be in the future.'
    );
    return;
   }

  for (let i = 0; i < 3; i++) {
    if (!eventDraft.top_rewards[i]?.description.trim()) {
      Alert.alert(
        'Missing Reward',
        `Please enter the reward for position ${i + 1}.`
      );
      return;
    }
  }

  for (let i = 0; i < eventDraft.milestones.length; i++) {
    const milestone = eventDraft.milestones[i];

    if (
  !/^[1-9]\d*$/.test(String(milestone.target).trim()) ||
  !milestone.reward_description.trim()
){
      Alert.alert(
        'Incomplete Milestone',
        `Please complete Milestone ${i + 1}, or remove it.`
      );
      return;
    }
  }

  setShowEventPreview(true);
                }

           
// =========================================
// EVENTS: HOT EVENT FRONT PAGE
// =========================================

function renderEventFront() {
  const eventName = selectedOfficialEvent?.event_name || selectedOfficialEvent?.name || 'TALKZY Event';
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
        <TouchableOpacity onPress={() => setScreen(eventFrontReturnScreen)} style={{ paddingRight: 14, paddingVertical: 5 }}>
          <HtmlCssIcon name="back" size={22} color="#F7D98B" />
        </TouchableOpacity>
        <Text numberOfLines={1} style={{ color: C.text, fontSize: 18, fontWeight: '900', flex: 1 }}>Event Preview</Text>
      </View>
      <Pressable onPress={() => openOfficialEvent(selectedOfficialEvent)} style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: C.panel, borderWidth: 1, borderColor: '#D6A84F' }}>
        {selectedOfficialEvent?.poster_url ? (
          <Image source={{ uri: selectedOfficialEvent.poster_url }} style={{ width: '100%', aspectRatio: 1.65 }} resizeMode="cover" />
        ) : (
          <View style={{ width: '100%', aspectRatio: 1.65, alignItems: 'center', justifyContent: 'center', backgroundColor: '#21183D' }}>
            <Text style={{ color: '#D6A84F', fontSize: 34 }}>🏆</Text>
            <Text style={{ color: C.muted, marginTop: 6 }}>EVENT POSTER</Text>
          </View>
        )}
        <View style={{ padding: 16 }}>
          <Text style={{ color: C.text, fontSize: 20, fontWeight: '900' }}>{eventName}</Text>
          <Text style={{ color: C.muted, fontSize: 12, marginTop: 7 }}>Tap this event again to open its full event page.</Text>
          <Text style={{ color: C.accent, fontSize: 13, fontWeight: '900', marginTop: 15 }}>OPEN FULL EVENT PAGE  ›</Text>
        </View>
      </Pressable>
    </View>
  );
}

// =========================================
// EVENTS: EVENT DETAIL PAGE
// =========================================

function renderEventDetail() {
  const eventName =
    selectedOfficialEvent?.event_name ||
    selectedOfficialEvent?.name ||
    'Event Details';

  return (
    <View style={{ flex: 1, paddingBottom: 20 }}>

      {/* EVENT DETAIL HEADER */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderBottomColor: C.line,
          marginBottom: 18
        }}
      >
        <TouchableOpacity
          onPress={closeOfficialEvent}
          style={{ paddingRight: 14, paddingVertical: 5 }}
        >
          <Text style={{ color: C.text, fontSize: 28 }}>
            ‹
          </Text>
        </TouchableOpacity>

        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '800',
            flex: 1
          }}
          numberOfLines={1}
        >
          {eventName}
        </Text>
      </View>

      
      {/* EVENT BANNER */}
<View
  style={{
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: '#D6A84F',
    marginBottom: 18
  }}
>
  {selectedOfficialEvent?.poster_url ? (
    <Image
      source={{ uri: selectedOfficialEvent.poster_url }}
      style={{
        width: '100%',
        aspectRatio: 2
      }}
      resizeMode="cover"
    />
  ) : (
    <View
      style={{
        width: '100%',
        aspectRatio: 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#21183D'
      }}
    >
      <Text
        style={{
          color: '#D6A84F',
          fontSize: 16,
          fontWeight: '800'
        }}
      >
        EVENT BANNER
      </Text>
    </View>
  )}
</View>

      {/* REWARDS & RULES BUTTON */}
      <TouchableOpacity
        onPress={() => setEventInfoPopup('options')}
        style={{
          backgroundColor: C.panel,
          borderWidth: 1,
          borderColor: C.accent,
          borderRadius: 12,
          padding: 15,
          marginBottom: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <Text
          style={{
            color: C.text,
            fontSize: 15,
            fontWeight: '800'
          }}
        >
          Rewards & Rules
        </Text>

        <Text style={{ color: C.accent, fontSize: 20 }}>
          ›
        </Text>
      </TouchableOpacity>

{/* EVENT GIFTS */}
      <View
        style={{
          backgroundColor: C.panel,
          borderRadius: 12,
          padding: 15,
          marginBottom: 20
        }}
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
    if (screen === 'walletHistory' || screen === 'walletRecharge') return <WalletScreens api={api} screen={screen} setScreen={setScreen} onBack={screen === 'wallet' ? returnFromWalletPage : () => setScreen('wallet')} walletBalance={walletBalance} diamondBalance={diamondBalance} setWalletBalance={setWalletBalance} setDiamondBalance={setDiamondBalance} />;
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
  !profile.language;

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
            <Modal visible={momentComposerVisible} animationType="slide" transparent onRequestClose={() => { setMomentComposerVisible(false); setMomentEditingPost(null); }}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.38)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, minHeight: 360 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: '#202925', fontSize: 17, fontWeight: '900' }}>{momentEditingPost ? 'Edit Moment' : 'Create Moment'}</Text><TouchableOpacity onPress={() => { setMomentComposerVisible(false); setMomentEditingPost(null); }}><Text style={{ color: '#7D8983', fontSize: 24 }}>×</Text></TouchableOpacity></View>
                  <TextInput value={momentDraft} onChangeText={setMomentDraft} multiline placeholder="Share your moment..." placeholderTextColor="#A0AAA5" style={{ color: '#26312C', minHeight: 105, textAlignVertical: 'top', fontSize: 14, marginTop: 15 }} />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 34, marginTop: 4 }}>
                    {[{ name: 'Sweet memories', icon: '🌸' }, { name: 'My Falla trip', icon: '🌿' }, { name: 'Good Vibe', icon: '🌅' }, { name: 'Quotes', icon: '💬' }, { name: 'Falla game', icon: '🎮' }, { name: 'Cricket', icon: '🏏' }].map(topic => <TouchableOpacity key={topic.name} onPress={() => setMomentDraftTopic(current => current === topic.name ? '' : topic.name)} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 14, marginRight: 7, backgroundColor: momentDraftTopic === topic.name ? '#20D9B5' : '#F0F5F2' }}><Text style={{ color: momentDraftTopic === topic.name ? '#FFFFFF' : '#6F7C75', fontSize: 10, fontWeight: '800' }}>{topic.icon} {topic.name}</Text></TouchableOpacity>)}
                  </ScrollView>
                  {!!momentMedia.length && <ScrollView horizontal style={{ maxHeight: 90 }}>{momentMedia.map(uri => <Image key={uri} source={{ uri }} style={{ width: 78, height: 78, borderRadius: 8, marginRight: 7 }} />)}</ScrollView>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15 }}>
                    <TouchableOpacity onPress={chooseMomentMedia} style={{ backgroundColor: '#E7F8F1', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9 }}><Text style={{ color: '#179F87', fontWeight: '800' }}>＋ Photos ({momentMedia.length}/4)</Text></TouchableOpacity>
                    <TouchableOpacity disabled={momentPosting} onPress={publishMoment} style={{ backgroundColor: '#20D5B5', paddingHorizontal: 22, paddingVertical: 10, borderRadius: 18, opacity: momentPosting ? 0.6 : 1 }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{momentPosting ? (momentEditingPost ? 'Saving…' : 'Posting…') : (momentEditingPost ? 'Save' : 'Post')}</Text></TouchableOpacity>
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
                  {!momentGiftCatalog.length && <Text style={{ color: '#C65C5C', fontSize: 11, textAlign: 'center', paddingVertical: 18 }}>Gift catalogue unavailable. Please close and try again.</Text>}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    {momentGiftCatalog.map(gift => ({ name: gift.gift_name, moment_price: Number(gift.moment_price), icon: ({Rose:'🌹',Heart:'❤️',Diamond:'💎',Cake:'🎂',Guitar:'🎸',Crown:'👑',Car:'🚗','Gift Box':'🎁'})[gift.gift_name] || '🎁' })).map(gift => (
                      <TouchableOpacity key={gift.name} onPress={() => setMomentGiftName(gift.name)} style={{ width: '23.5%', marginBottom: 9, paddingVertical: 10, borderRadius: 11, alignItems: 'center', borderWidth: 1.5, borderColor: momentGiftName === gift.name ? '#20D6B5' : '#E8EEEA', backgroundColor: momentGiftName === gift.name ? '#E9FBF5' : '#FFFFFF' }}>
                        <Text style={{ fontSize: 25 }}>{gift.icon}</Text>
                        <Text style={{ color: '#35423B', fontSize: 10, fontWeight: '800', marginTop: 4 }}>{gift.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 12 }}>
                    <Text style={{ color: '#46534C', fontSize: 12, fontWeight: '700' }}>Quantity ({Number(momentGiftCatalog.find(gift => gift.gift_name === momentGiftName)?.moment_price || 0).toLocaleString('en-IN')} coins each)</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <TouchableOpacity onPress={() => setMomentGiftQuantity(String(Math.max(1, Number(momentGiftQuantity || 1) - 1)))} style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: '#EEF4F0', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#26352D', fontSize: 20 }}>−</Text></TouchableOpacity>
                      <TextInput value={momentGiftQuantity} onChangeText={setMomentGiftQuantity} keyboardType="number-pad" selectTextOnFocus style={{ width: 58, textAlign: 'center', color: '#25332B', fontWeight: '900', fontSize: 14 }} />
                      <TouchableOpacity onPress={() => setMomentGiftQuantity(String(Math.min(7777, Number(momentGiftQuantity || 0) + 1)))} style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: '#EEF4F0', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#26352D', fontSize: 20 }}>+</Text></TouchableOpacity>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 }}>
                    <Text style={{ color: '#6E7B74', fontSize: 12 }}>Total</Text>
                    <Text style={{ color: '#1E9E82', fontSize: 15, fontWeight: '900' }}>{(Math.max(0, Number(momentGiftQuantity) || 0) * Number(momentGiftCatalog.find(gift => gift.gift_name === momentGiftName)?.moment_price || 0)).toLocaleString('en-IN')} Gold Coins</Text>
                  </View>
                  <TouchableOpacity disabled={momentGiftSending || !momentGiftCatalog.length} onPress={sendMomentGift} style={{ height: 46, borderRadius: 14, backgroundColor: momentGiftSending ? '#9ADFD0' : '#20D6B5', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>{momentGiftSending ? 'Sending…' : 'Send Gift'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
            <Modal visible={momentImageVisible} transparent animationType="fade" onRequestClose={() => { setMomentImageVisible(false); setMomentOpenPost(null); }}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.96)', justifyContent: 'center', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => { setMomentImageVisible(false); setMomentOpenPost(null); }} style={{ position: 'absolute', top: 35, right: 18, zIndex: 2, padding: 8 }}><Text style={{ color: '#FFFFFF', fontSize: 28 }}>×</Text></TouchableOpacity>
                {!!momentOpenPost?.media_urls?.length && <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{ x: (momentOpenPost?._mediaIndex || 0) * Dimensions.get('window').width, y: 0 }} style={{ width: '100%', height: '78%' }}>{momentOpenPost.media_urls.map((uri, index) => <View key={uri + index} style={{ width: Dimensions.get('window').width, height: '100%', justifyContent: 'center' }}><Image source={{ uri }} resizeMode="contain" style={{ width: '100%', height: '100%' }} /></View>)}</ScrollView>}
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
        <HtmlCssIcon name="search" size={22} color="#F7D98B" />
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
          <TouchableOpacity accessibilityLabel="Clear search history" onPress={()=>{setRoomSearchHistory([]);if(session?.user?.id)AsyncStorage.removeItem(`talkzy-room-search-history:${session.user.id}`).catch(()=>{});}}><HtmlCssIcon name="history" size={22} color="#F7D98B" /></TouchableOpacity>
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
                  <HtmlCssIcon name="search" size={22} color="#F7D98B" />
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
                ) : roomDetailMembers.length === 0 ? (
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
                        source={member.is_owner || member.user_id === roomDetails?.owner_id
                          ? require('./assets/owner.png')
                          : member.is_admin
                            ? require('./assets/admin.png')
                            : require('./assets/member.png')}
                        style={{ width: 20, height: 20, marginRight: 6 }}
                        resizeMode="contain"
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: C.text, fontSize: 13, fontWeight: '800' }}>{member.display_name || 'TALKZY User'}</Text>
                        <Text style={{ color: C.muted, fontSize: 10, marginTop: 2 }}>
                          {member.is_owner || member.user_id === roomDetails?.owner_id ? 'Owner' : member.is_admin ? 'Admin' : 'Member'}
                        </Text>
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
              <TouchableOpacity onPress={() => setRoomActivityDetailsVisible(false)} style={{ paddingRight: 14 }}><HtmlCssIcon name="back" size={22} color="#F7D98B" /></TouchableOpacity>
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
        roomDpUrl = await appwriteUploadMedia(roomDpUrl, `room-${selectedRoom.id}-dp-${Date.now()}.jpg`, 'image/jpeg', 10 * 1024 * 1024);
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
        posterUrl = await appwriteUploadMedia(posterUrl, `room-${roomActivityRoomId}-activity-${Date.now()}.jpg`, 'image/jpeg', 10 * 1024 * 1024);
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