import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, TextInput, Modal,
  ActivityIndicator, Alert, Image, ImageBackground, StyleSheet, Dimensions
} from 'react-native';
import { WebView } from 'react-native-webview';
import HtmlCssIcon from './HtmlCssIcon';
import { DynamicAssetImage, DynamicAssetImageBackground } from './DynamicAssets';

const PINK = '#F45AB5';
const SCREEN_HEIGHT = Dimensions.get('window').height;

const cpCertificateArtwork = {
  1: require('./assets/cp level 1 certificate.png'),
  2: require('./assets/cp level 2 certificate.png'),
  3: require('./assets/cp level 3 certificate.png'),
  4: require('./assets/cp level 4 certificate.png'),
  5: require('./assets/cp level 5 certificate.png'),
  6: require('./assets/cp level 6 certificate.png'),
};
const cpLevelBadges = [
  require('./assets/cp level 1 badge.png'),
  require('./assets/cp level 2 badge.png'),
  require('./assets/cp level 3 badge.png'),
  require('./assets/cp level 4 badge.png'),
  require('./assets/cp level 5 badge.png'),
  require('./assets/cp level 6 badge.png')
];
const cpSpaceBannerImages = [
  require('./assets/cp space banner 01.png'),
  require('./assets/cp space banner 02.png'),
  require('./assets/cp space banner 03.png'),
  require('./assets/cp space banner 04.png'),
  require('./assets/cp space banner 05.png'),
  require('./assets/cp space banner 06.png')
];

const cpSpaceVideoHtml = (level) => {
  const n = Math.max(1, Math.min(6, Number(level) || 1));
  const src = 'https://raw.githubusercontent.com/subha299das-del/TALKZY2/main/mobile/assets/cp%20level%20' + n + '%20space.webm';
  return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}video{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;background:transparent}</style></head><body><video autoplay muted loop playsinline webkit-playsinline preload="auto"><source src="' + src + '" type="video/webm"></video></body></html>';
};

const levels = [
  { n: 1, name: 'Love CP', title: 'LV.1 Love CP', medal: '🌹', rewards: ['CP Ring', 'CP Space', 'CP Certificate'] },
  { n: 2, name: 'Sweet CP', title: 'LV.2 Sweet CP', medal: '💗', rewards: ['CP Ring', 'CP Space', 'CP Certificate', 'Room Theme'] },
  { n: 3, name: 'Sincere CP', title: 'LV.3 Sincere CP', medal: '💞', rewards: ['CP Ring', 'CP Space', 'CP Certificate', 'Room Theme', 'Mic Effect'] },
  { n: 4, name: 'Torrid CP', title: 'LV.4 Torrid CP', medal: '💝', rewards: ['CP Ring', 'CP Space', 'CP Certificate', 'Room Theme', 'Mic Effect', '1-vs-1 Chat Bar'] },
  { n: 5, name: 'Honor CP', title: 'LV.5 Honor CP', medal: '👑', rewards: ['CP Ring', 'CP Space', 'CP Certificate', 'Room Theme', 'Mic Effect', '1-vs-1 Chat Bar', 'Local Chat Bar'] },
  { n: 6, name: 'Peerless CP', title: 'LV.6 Peerless CP', medal: '💎', rewards: ['CP Ring', 'CP Space', 'CP Certificate', 'Room Theme', 'Mic Effect', '1-vs-1 Chat Bar', 'Local Chat Bar', 'Exclusive Ring'] },
];
const levelAnimationHtml = (level) => {
  const data = {
    1: { name:'LOVE CP', roman:'I', gem:'#168fe5', dark:'#0754a8', trim:'#80d5ff', crown:false, gold:false },
    2: { name:'SWEET CP', roman:'II', gem:'#ff65cf', dark:'#bd268e', trim:'#ffdb70', crown:true, gold:false },
    3: { name:'SINCERE CP', roman:'III', gem:'#ff9c38', dark:'#b95016', trim:'#ffe28b', crown:true, gold:true },
    4: { name:'TORRID CP', roman:'IV', gem:'#a45aff', dark:'#5520ad', trim:'#ffe08a', crown:true, gold:true },
    5: { name:'HONOR CP', roman:'V', gem:'#f34c4f', dark:'#a5142d', trim:'#ffe18a', crown:true, gold:true },
    6: { name:'PEERLESS CP', roman:'VI', gem:'#f02e3f', dark:'#9d0928', trim:'#ffe18a', crown:true, gold:true },
  };
  const n = Math.max(1, Math.min(6, Number(level) || 1));
  const d = data[n];
  const feathers = Array.from({length:7},(_,i) => {
    const y = 10 + i*9;
    return '<path d="M-34 '+(y+45)+' Q-104 '+(y-28)+' -139 '+(y-5)+' Q-111 '+(y+50)+' -38 '+(y+66)+'Z" transform="translate(0 '+(-i*2)+')" />';
  }).join('');
  const crown = d.crown ? '<g class="crown"><path d="M-53 -53 L-44 -91 L-14 -67 L0 -111 L16 -67 L45 -91 L54 -53Z" fill="#ffd65a" stroke="#c27a24" stroke-width="5"/><path d="M-53 -54 Q0 -34 53 -54 L45 -34 Q0 -19 -45 -34Z" fill="#fff0a0" stroke="#c27a24" stroke-width="4"/><path d="M0 -106 l7 10 -7 10 -7 -10Z" fill="#ff52c4"/><circle cx="-39" cy="-78" r="6" fill="#7ce4ff"/><circle cx="39" cy="-78" r="6" fill="#ff6cae"/></g>' : '';
  const title = ['Love','Sweet','Sincere','Torrid','Honor','Peerless'][n-1];
  const rewardArt = [
    '<svg viewBox="0 0 64 64"><defs><linearGradient id="rPink" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e94cae"/></linearGradient></defs><path d="M32 56C24 48 7 36 7 21 7 7 25 3 32 18 39 3 57 7 57 21 57 36 40 48 32 56Z" fill="url(#rPink)" stroke="#fff2fb" stroke-width="3"/></svg>',
    '<svg viewBox="0 0 64 64"><defs><linearGradient id="rGold" x2="0" y2="1"><stop stop-color="#fff8c8"/><stop offset="1" stop-color="#e5a72e"/></linearGradient></defs><path d="M32 4 40 17 55 20 45 32 47 48 32 42 17 48 19 32 9 20 24 17Z" fill="url(#rGold)" stroke="#fff5cb" stroke-width="3"/><path d="M22 43 20 60 32 54 44 60 42 43" fill="#e84a9c"/></svg>',
    '<svg viewBox="0 0 64 64"><path d="M15 6H39L50 17V57H15Z" fill="#fff4fd" stroke="#d65ab4" stroke-width="3"/><path d="M39 6V18H50M22 28H42M22 36H42M22 44H38" fill="none" stroke="#d65ab4" stroke-width="3"/></svg>',
    '<svg viewBox="0 0 64 64"><defs><linearGradient id="rGold" x2="0" y2="1"><stop stop-color="#fff8c8"/><stop offset="1" stop-color="#e5a72e"/></linearGradient></defs><path d="M8 23 18 30 25 12 32 25 41 10 47 30 56 23 51 49H13Z" fill="url(#rGold)" stroke="#fff0ad" stroke-width="3"/><path d="M13 49H51V57H13Z" fill="#e34a9c"/></svg>',
    '<svg viewBox="0 0 64 64"><path d="M8 12H56V45H31L19 56V45H8Z" fill="#f9d9f0" stroke="#fff" stroke-width="3"/><path d="M18 24H46M18 33H39" stroke="#c54b9d" stroke-width="4"/></svg>',
    '<svg viewBox="0 0 64 64"><rect x="12" y="9" width="40" height="44" rx="12" fill="#f7d7ef" stroke="#fff" stroke-width="3"/><path d="M22 28Q32 19 42 28V42H22ZM32 42V54M24 54H40" fill="#d74ca8" stroke="#fff" stroke-width="2"/></svg>',
    '<svg viewBox="0 0 64 64"><path d="M7 30 32 8 57 30V56H7Z" fill="#f5c5e5" stroke="#fff" stroke-width="3"/><path d="M25 56V37H39V56" fill="#d74ca8"/></svg>',
    '<svg viewBox="0 0 64 64"><path d="M32 56S8 42 8 24C8 9 26 6 32 20 38 6 56 9 56 24 56 42 32 56 32 56Z" fill="#f7a6d8" stroke="#fff" stroke-width="3"/></svg>',
    '<svg viewBox="0 0 64 64"><path d="M13 8H43L53 18V56H13Z" fill="#fff0fa" stroke="#fff" stroke-width="3"/><path d="M43 8V19H53M24 31H42M24 39H42M24 47H37" stroke="#d44ca5" stroke-width="3"/></svg>',
    '<svg viewBox="0 0 64 64"><defs><linearGradient id="rGold" x2="0" y2="1"><stop stop-color="#fff8c8"/><stop offset="1" stop-color="#e5a72e"/></linearGradient></defs><path d="m32 4 6 17 18 1-14 11 5 18-15-10-15 10 5-18L8 22l18-1Z" fill="url(#rGold)" stroke="#fff2b9" stroke-width="3"/></svg>'
  ];
  const rewardMarkup = levels[n-1].rewards.map((label,i) => '<div class="reward"><div class="rewardIcon">'+rewardArt[i % rewardArt.length]+'</div><small>'+label+'</small></div>').join('');
  const privilegeHeight = 26;
  return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>'+
    '*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Arial,sans-serif}'+
    '.stage{height:100%;position:relative;overflow:hidden;background:linear-gradient(100deg,#ffc4e4,#ffd7ed 48%,#ffb9df)}'+
    '.frame{position:absolute;inset:4% 6% 0;border:5px solid #f18bd7;border-radius:27px 27px 8px 8px;box-shadow:inset 0 0 0 3px #fff,inset 0 0 22px #fff,0 0 0 2px #ffeff9;background:linear-gradient(115deg,#ffd5ed 0%,#ffc1e6 45%,#ffe0f2 100%)}'+
    '.frame:before{content:"";position:absolute;inset:10px;border:2px solid #fff8;border-radius:20px 20px 5px 5px;background:linear-gradient(120deg,transparent 0 31%,#fff5 31.5% 32.5%,transparent 33% 66%,#fff4 67% 68%,transparent 69%)}'+
    '.header{position:absolute;z-index:3;top:4%;left:12%;right:12%;height:15%;display:flex;align-items:center;justify-content:center;clip-path:polygon(8% 0,92% 0,100% 50%,92% 100%,8% 100%,0 50%);background:linear-gradient(180deg,#ffe4fa 0%,#ffb5eb 47%,#fff8b4 100%);border:4px solid #e95cc8;color:#d51b82;font-size:clamp(25px,7.5vw,40px);font-weight:900;text-shadow:0 1px #fff}.header:before,.header:after{content:"♥";font-size:20px;color:#e94b9e;position:absolute}.header:before{left:16%}.header:after{right:16%}'+
    '.sideheart{position:absolute;color:#ff8ecb;text-shadow:0 2px #fff;font-size:28px;opacity:.8}.h1{left:1%;top:21%}.h2{right:1%;top:24%}.h3{left:3%;top:50%;font-size:20px}.h4{right:3%;top:48%;font-size:20px}'+
    '.medal{position:absolute;z-index:2;left:50%;top:43%;width:84%;height:51%;transform:translate(-50%,-50%);filter:drop-shadow(0 7px 5px #a84c8255);animation:float 3s ease-in-out infinite}.medal svg{width:100%;height:100%;overflow:visible}.wing{fill:'+(d.gold?'#fff0ad':'#f4fcff')+';stroke:'+(d.gold?'#e7ae43':'#9bd4fa')+';stroke-width:3;transform-origin:center;animation:wingWave 4.5s ease-in-out infinite}.gem{fill:url(#gem)}.roman{font:bold 57px Georgia;fill:#fff4c8;stroke:#a86a3b;stroke-width:1}.ribbon{fill:#fff0a7;stroke:#d69a35;stroke-width:3}'+
      '.leveltag{position:absolute;z-index:4;left:10%;right:10%;top:60%;height:13%;display:flex;align-items:center;justify-content:center;border:5px solid #fff;border-radius:13px;background:linear-gradient(100deg,#ed50c2,#f777d9,#df40b9);box-shadow:0 0 0 3px #f6a5dc;color:#fff06e;font-size:clamp(25px,7vw,39px);font-weight:900;text-shadow:0 2px 2px #c23e98;white-space:nowrap}.leveltag:before,.leveltag:after{content:"";position:absolute;top:0;bottom:0;width:18px;background:repeating-linear-gradient(0deg,#fff 0 5px,#ec4cb6 5px 10px)}.leveltag:before{left:-20px}.leveltag:after{right:-20px}'+
    '.priv{position:absolute;z-index:5;left:0;right:0;bottom:0;height:30%;background:linear-gradient(115deg,#ffd5ed 0%,#ffc1e6 45%,#ffe0f2 100%);border:5px solid #fff1ff;border-bottom:0;border-radius:18px 18px 0 0;display:flex;flex-direction:column;align-items:center;padding:3% 4% 0;gap:3%}.privTitle{min-width:54%;padding:8px 20px;border:4px double #c75bd8;border-radius:9px;background:linear-gradient(90deg,#d94ee0,#f6a0ee,#d94ee0);color:#fff;font-size:clamp(17px,4.5vw,24px);text-align:center;text-shadow:0 1px #b344ae;clip-path:polygon(10% 0,90% 0,100% 50%,90% 100%,10% 100%,0 50%);box-shadow:0 3px 9px #a43d9955}.rewards{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:64px;gap:6px;overflow-y:auto;padding-bottom:4px}.reward{min-width:0;height:64px;border-radius:10px;background:#b847df;border:2px solid #fff;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;text-align:center}.rewardIcon{height:38px;width:78%;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 3px #812a9c66)}.rewardIcon svg{height:36px;width:36px;overflow:visible}.reward small{font-size:10px;line-height:12px}'+
    '@keyframes float{0%,100%{margin-top:0}50%{margin-top:-7px}}.medal:after{content:\"✦  ✧  ✦\";position:absolute;left:0;right:0;top:4%;text-align:center;color:#fff7bd;font-size:22px;letter-spacing:20px;text-shadow:0 0 9px #fff;animation:twinkle 2.4s ease-in-out infinite}.crown{transform-origin:50% 100%;animation:crownGlow 2.8s ease-in-out infinite}.wing{filter:drop-shadow(0 2px 2px #fff)}@keyframes twinkle{0%,100%{opacity:.35;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}@keyframes crownGlow{0%,100%{filter:drop-shadow(0 0 1px #fff)}50%{filter:drop-shadow(0 0 8px #fff3a1)}}@keyframes wingWave{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.035)}}'+
    '</style></head><body><div class="stage"><div class="frame"></div><div class="header">CP level</div><span class="sideheart h1">♥</span><span class="sideheart h2">♥</span><span class="sideheart h3">♥</span><span class="sideheart h4">♥</span>'+
    '<div class="medal"><svg viewBox="-170 -145 340 300"><defs><radialGradient id="gem" cx="28%" cy="20%"><stop stop-color="#fff"/><stop offset=".2" stop-color="'+d.gem+'"/><stop offset="1" stop-color="'+d.dark+'"/></radialGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff5be"/><stop offset=".5" stop-color="#eab44d"/><stop offset="1" stop-color="#fff1a1"/></linearGradient></defs><g class="wing">'+feathers+'<g transform="scale(-1 1)">'+feathers+'</g><path d="M-38 8 Q-108 -40 -145 -4 Q-122 43 -56 52 L-40 75 Q-108 68 -128 106 Q-55 116 -18 72Z"/><path d="M38 8 Q108 -40 145 -4 Q122 43 56 52 L40 75 Q108 68 128 106 Q55 116 18 72Z"/></g>'+crown+'<circle cx="0" cy="0" r="96" fill="none" stroke="#ffd36b" stroke-width="8"/><circle cx="0" cy="0" r="88" fill="none" stroke="#fff8d8" stroke-width="2" stroke-dasharray="4 5"/><path class="gem" stroke="'+d.trim+'" stroke-width="7" d="M0 82 C-18 63 -94 19 -87 -31 C-80 -77 -25 -84 0 -44 C25 -84 80 -77 87 -31 C94 19 18 63 0 82Z"/><path d="M-52 -38 Q-43 -62 -17 -60" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/><path d="M-72 -6  -91 -12 M72 -6 91 -12 M-42 66 -54 80 M42 66 54 80" stroke="#fff1ae" stroke-width="5" stroke-linecap="round"/><text class="roman" x="0" y="17" text-anchor="middle">'+d.roman+'</text><path class="ribbon" d="M-68 51 Q0 72 68 51 L55 82 Q0 99 -55 82Z"/><text x="0" y="75" text-anchor="middle" fill="#8d4660" font-size="13" font-weight="900">'+d.name+'</text></svg></div>'+
    '<div class="leveltag">LV.'+n+' '+title+' CP</div><div class="priv"><div class="privTitle">Title privilege</div><div class="rewards">'+rewardMarkup+'</div></div></div></body></html>';
};

const animationHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden}
.scene{height:100%;position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 28%,#fff 0%,#ffe8f7 35%,#f9c7ed 72%,#e7b6f1 100%)}
.sky{position:absolute;inset:0;background:linear-gradient(180deg,#d8edff55,#fff0 44%,#fff8)}
.arch{position:absolute;left:-9%;right:-9%;top:20%;height:73%;border:9px double #fff8;border-radius:50% 50% 0 0;background:linear-gradient(90deg,#d6c8ff66,#fff8 17%,#e8dcff66 50%,#fff8 83%,#d6c8ff66);box-shadow:inset 0 0 28px #fff,0 0 25px #fff}
.arch:before{content:"";position:absolute;inset:9% 10% 0;border:4px solid #fff9;border-bottom:0;border-radius:50% 50% 0 0;background:repeating-linear-gradient(90deg,transparent 0 13%,#fff8 13.5% 15%,transparent 15.5% 28%)}
.column{position:absolute;top:39%;bottom:0;width:8%;background:linear-gradient(90deg,#d8c9ff,#fff 35%,#e7d8ff 75%,#fff);border:3px solid #fff;box-shadow:0 0 12px #fff}.c1{left:7%}.c2{right:7%}
.crown{position:absolute;z-index:4;top:5%;left:50%;transform:translateX(-50%);font-size:58px;color:#f5c24c;text-shadow:0 3px #a86b23,0 0 12px #fff;filter:drop-shadow(0 0 5px #fff)}
.wings{position:absolute;z-index:2;left:-3%;right:-3%;top:13%;height:76%;filter:drop-shadow(0 5px 7px #b18ad855)}
.wings svg{width:100%;height:100%}
.bigheart{position:absolute;z-index:3;left:50%;top:52%;width:64%;height:69%;transform:translate(-50%,-50%);filter:drop-shadow(0 12px 10px #b94eaa66);animation:pulse 3s ease-in-out infinite}
.bigheart svg{width:100%;height:100%;overflow:visible}
.glow{position:absolute;z-index:1;left:18%;right:18%;top:26%;height:31%;border-radius:50%;background:#fff9;filter:blur(22px)}
.petal{position:absolute;color:#fff9;font-size:35px;text-shadow:0 0 10px #fff;animation:float 5s ease-in-out infinite}.p1{left:4%;top:4%}.p2{right:5%;top:12%;animation-delay:1s}.p3{left:13%;bottom:12%;animation-delay:2s}.p4{right:13%;bottom:18%;animation-delay:.5s}
.base{position:absolute;left:0;right:0;bottom:-8%;height:25%;border-radius:50% 50% 0 0;background:linear-gradient(180deg,#fff9,#f5b6e5aa);border-top:4px solid #fff;box-shadow:0 -5px 20px #fff}
@keyframes pulse{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-52%) scale(1.035)}}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
</style></head><body><div class="scene"><div class="sky"></div><div class="arch"></div><div class="column c1"></div><div class="column c2"></div><div class="glow"></div><div class="crown">♛</div><div class="wings"><svg viewBox="0 0 500 260"><defs><linearGradient id="feather" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".6" stop-color="#e9e6ff"/><stop offset="1" stop-color="#b9a9f3"/></linearGradient></defs><g fill="url(#feather)" stroke="#fff" stroke-width="2"><path d="M246 132 Q120 -15 5 40 Q65 155 238 174Z"/><path d="M240 150 Q98 55 14 118 Q95 207 244 190Z"/><path d="M234 174 Q107 128 38 190 Q135 239 244 207Z"/><path d="M254 132 Q380 -15 495 40 Q435 155 262 174Z"/><path d="M260 150 Q402 55 486 118 Q405 207 256 190Z"/><path d="M266 174 Q393 128 462 190 Q365 239 256 207Z"/></g></svg></div><div class="bigheart"><svg viewBox="0 0 220 200"><defs><linearGradient id="heart" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff4fb"/><stop offset=".28" stop-color="#ffb9e5"/><stop offset=".65" stop-color="#f46ac4"/><stop offset="1" stop-color="#d82e9c"/></linearGradient></defs><path d="M110 183 C88 159 8 102 8 54 C8 4 74 -8 110 43 C146 -8 212 4 212 54 C212 102 132 159 110 183Z" fill="url(#heart)" stroke="#ffdafa" stroke-width="6"/><path d="M39 48 Q48 15 78 24" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"/></svg></div><span class="petal p1">♡</span><span class="petal p2">♡</span><span class="petal p3">✧</span><span class="petal p4">✧</span><div class="base"></div></div></body></html>`;

const miniLevelMedalHtml = (level) => {
  const n = Math.max(1, Math.min(8, Number(level) || 1));
  return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}.medal{width:100%;height:100%;display:grid;place-items:center;animation:float 3s ease-in-out infinite}.medal svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 2px 2px #0007)}.shine{animation:shine 2.8s ease-in-out infinite}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}@keyframes shine{0%,100%{opacity:.45}50%{opacity:1}}</style></head><body><div class="medal"><svg viewBox="0 0 100 100"><defs><linearGradient id="silver" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".35" stop-color="#cbd0d5"/><stop offset=".7" stop-color="#777d86"/><stop offset="1" stop-color="#f4f4f4"/></linearGradient></defs><g fill="url(#silver)" stroke="#f5f5f5" stroke-width="1.5"><path d="M35 52Q9 24 7 43Q13 66 36 69L28 86Q48 82 50 67Z"/><path d="M65 52Q91 24 93 43Q87 66 64 69L72 86Q52 82 50 67Z"/><path d="M35 53Q14 13 24 10Q43 24 45 48ZM65 53Q86 13 76 10Q57 24 55 48Z"/></g><path d="M50 9 56 19 68 17 66 30 78 37 67 45 69 58 50 64 31 58 33 45 22 37 34 30 32 17 44 19Z" fill="url(#silver)" stroke="#fff" stroke-width="2"/><circle cx="50" cy="39" r="20" fill="#8c929a" stroke="#f6f6f6" stroke-width="2"/><circle cx="50" cy="39" r="16" fill="none" stroke="#e9edf0" stroke-width="1.5"/><text x="50" y="44" text-anchor="middle" font-size="'+ (n===1?'10':n===2?'9':n===3?'8':n===4?'7':n===5?'6':n===6?'5':n===7?'4':'3') + '" font-weight="900" fill="#fff" stroke="#51565c" stroke-width=".6">Lv.'+n+'</text><path d="M32 61Q50 70 68 61L62 76Q50 82 38 76Z" fill="url(#silver)" stroke="#fff" stroke-width="1.5"/><path class="shine" d="M36 25Q41 16 49 18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg></div></body></html>';
};
const announcementHtml = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:Arial,sans-serif}.track{height:100%;display:flex;align-items:center;white-space:nowrap;animation:slide 11s linear infinite;color:#fff6bd;font-size:12px;font-weight:900;text-shadow:0 1px 2px #9b342a}@keyframes slide{0%{transform:translateX(100%)}100%{transform:translateX(-100%)}}</style></head><body><div class="track">💗 CP Space · Send rings and gifts to increase CP value · 💗 CP Space · Send rings and gifts to increase CP value · 💗</div></body></html>';
const cpHeartHtml = (level) => {
  const n = Math.max(1, Math.min(6, Number(level) || 1));
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}
  html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}
  .wrap{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden}
  .skyGlow{position:absolute;width:110%;height:85%;left:-5%;top:8%;border-radius:50%;background:radial-gradient(ellipse,rgba(255,255,255,.48),rgba(255,218,242,.16) 48%,transparent 72%);filter:blur(5px)}
  .cloud{position:absolute;width:35px;height:10px;border-radius:20px;background:rgba(255,255,255,.62);filter:blur(1px);opacity:.7;animation:cloudDrift 7s ease-in-out infinite alternate}
  .cloud:before,.cloud:after{content:"";position:absolute;bottom:2px;border-radius:50%;background:inherit}
  .cloud:before{left:7px;width:15px;height:15px}.cloud:after{left:18px;width:11px;height:11px}
  .c1{left:0;top:22%;transform:scale(.8);animation-delay:-2s}.c2{right:0;bottom:23%;transform:scale(.65);animation-delay:-4s}
  .spark{position:absolute;color:#fff;text-shadow:0 0 7px #ff9bd4;font-size:10px;opacity:0;animation:twinkle 3.2s ease-in-out infinite}
  .s1{left:15%;top:18%}.s2{right:13%;top:27%;animation-delay:1s}.s3{left:22%;bottom:19%;animation-delay:1.8s}
  .heart{position:relative;z-index:2;width:76%;height:72%;filter:drop-shadow(0 4px 8px #ff4ebbaa);transform-origin:50% 55%;animation:skyFloat 4.2s ease-in-out infinite}
  .heart svg{width:100%;height:100%;overflow:visible}
  .lv{font:bold 13px Arial;fill:#fff;text-anchor:middle;paint-order:stroke;stroke:#a31357;stroke-width:2px}
  .ecg{position:absolute;z-index:3;left:0;right:0;bottom:4%;height:23%;filter:drop-shadow(0 0 5px #ff4f9d)}
  .ecg svg{width:100%;height:100%;overflow:visible}
  .line{fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:220;stroke-dashoffset:220;animation:beat 2.4s linear infinite}
  .bubble{position:absolute;z-index:4;color:#ffb6dc;text-shadow:0 0 7px #fff;animation:rise 3.4s ease-in infinite}
  .b1{left:8%;bottom:10%}.b2{right:8%;bottom:4%;animation-delay:1.1s}.b3{left:24%;top:10%;animation-delay:1.8s}
  @keyframes skyFloat{0%,100%{transform:translate3d(0,2px,0) rotate(-3deg) scale(.96)}25%{transform:translate3d(3px,-5px,0) rotate(1deg) scale(1)}50%{transform:translate3d(0,-9px,0) rotate(3deg) scale(1.025)}75%{transform:translate3d(-3px,-4px,0) rotate(-1deg) scale(1)}}
  @keyframes cloudDrift{from{margin-left:-3px;opacity:.35}to{margin-left:8px;opacity:.75}}
  @keyframes twinkle{0%,100%{opacity:0;transform:scale(.5)}50%{opacity:.9;transform:scale(1.2)}}
  @keyframes beat{to{stroke-dashoffset:0}}
  @keyframes rise{0%{transform:translateY(8px) scale(.7);opacity:0}35%{opacity:1}100%{transform:translateY(-24px) scale(1.1);opacity:0}}
  </style></head><body><div class="wrap"><div class="skyGlow"></div><span class="cloud c1"></span><span class="cloud c2"></span><span class="spark s1">✦</span><span class="spark s2">✧</span><span class="spark s3">✦</span><div class="heart"><svg viewBox="0 0 120 110"><defs><linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff4fb"/><stop offset=".35" stop-color="#ff82c7"/><stop offset="1" stop-color="#cf176e"/></linearGradient></defs><path d="M60 100C48 88 7 59 7 31 7 3 43 -5 60 25 77 -5 113 3 113 31 113 59 72 88 60 100Z" fill="url(#h)" stroke="#ffe9f6" stroke-width="4"/><path d="M27 29Q34 12 48 19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/><text class="lv" x="60" y="57">LV.${n}</text></svg></div><div class="ecg"><svg viewBox="0 0 220 40" preserveAspectRatio="none"><path class="line" d="M0 22H54L67 22 77 7 88 34 99 14 108 22H220"/></svg></div><span class="bubble b1">♡</span><span class="bubble b2">♡</span><span class="bubble b3">✦</span></div></body></html>`;
};

export default function CPSpaceScreen({ onClose, api, profile, userId, targetUserId, readOnly = false }) {
  const [page, setPage] = useState('home');
  const [activeSection, setActiveSection] = useState('Privileges');
  const [showIntro, setShowIntro] = useState(false);
  const [showPrivileges, setShowPrivileges] = useState(false);
  const [level, setLevel] = useState(1);
  const [relationship, setRelationship] = useState(null);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [rings, setRings] = useState([]);
  const [ownedRings, setOwnedRings] = useState([]);
  const [ringsError, setRingsError] = useState('');
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [selectedRing, setSelectedRing] = useState(null);
  const [ringCategory, setRingCategory] = useState('CP Ring');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPublicCertificate, setShowPublicCertificate] = useState(readOnly);
  const [showPublicRingGallery, setShowPublicRingGallery] = useState(false);
  const [cpClockNow, setCpClockNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setCpClockNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentLevel = levels[Math.max(0, Math.min(5, level - 1))];
  const displayName = profile?.display_name || 'Me';
  const isFounderPreview = String(profile?.talkzy_id || '') === '1357935';
  const availableLevel = Math.max(0, Math.min(6, Number(relationship?.level || 0)));
  const cpStartDate = relationship?.level_started_at || relationship?.levelStartedAt || relationship?.bound_at || relationship?.boundAt;
  const cpDaysTogether = cpStartDate && Number.isFinite(new Date(cpStartDate).getTime())
    ? Math.max(1, Math.floor((Date.now() - new Date(cpStartDate).getTime()) / 86400000) + 1)
    : null;
  const cpStartTimestamp = cpStartDate && Number.isFinite(new Date(cpStartDate).getTime()) ? new Date(cpStartDate).getTime() : null;
  const cpCountdownMs = cpStartTimestamp === null ? null : Math.max(0, 30 * 86400000 - (cpClockNow - cpStartTimestamp));
  const cpCountdownDays = cpCountdownMs === null ? '--' : String(Math.floor(cpCountdownMs / 86400000)).padStart(2, '0');
  const cpCountdownHours = cpCountdownMs === null ? '--' : String(Math.floor((cpCountdownMs % 86400000) / 3600000)).padStart(2, '0');
  const cpCountdownMinutes = cpCountdownMs === null ? '--' : String(Math.floor((cpCountdownMs % 3600000) / 60000)).padStart(2, '0');
  const cpCountdownSeconds = cpCountdownMs === null ? '--' : String(Math.floor((cpCountdownMs % 60000) / 1000)).padStart(2, '0');
  const cpTotalPoints = Math.max(0, Number(relationship?.cp_value || 0));

  useEffect(() => {
    let live = true;
    (async () => {
      setLoading(true);
      const relationshipRequest = readOnly && targetUserId
        ? api('/api/cp/public/' + encodeURIComponent(String(targetUserId)))
        : api('/api/cp/relationship');
      const [relResult, ringResult, ownedRingResult] = await Promise.allSettled([relationshipRequest, api('/api/cp/rings'), api(readOnly && targetUserId ? '/api/cp/owned-rings?userId=' + encodeURIComponent(String(targetUserId)) : '/api/cp/owned-rings')]);
      if (!live) return;
      if (relResult.status === 'fulfilled') {
        const rel = relResult.value;
        const nextRelationship = rel?.relationship || null;
        setRelationship(nextRelationship);
        setIncomingRequests(readOnly ? [] : (Array.isArray(rel?.incoming_requests) ? rel.incoming_requests : []));
        setOutgoingRequests(readOnly ? [] : (Array.isArray(rel?.outgoing_requests) ? rel.outgoing_requests : []));
        setLevel(Math.max(1, Math.min(6, Number(nextRelationship?.level || rel?.level || 1))));
      } else if (readOnly) setRelationship(null);
      if (ringResult.status === 'fulfilled') {
        const ringData = ringResult.value;
        setRings(Array.isArray(ringData?.rings) ? ringData.rings : []);
        setRingsError('');
      } else {
        setRings([]);
        setRingsError(ringResult.reason?.message || 'CP Ring Gallery is temporarily unavailable.');
      }
      if (ownedRingResult.status === 'fulfilled') {
        setOwnedRings(Array.isArray(ownedRingResult.value?.rings) ? ownedRingResult.value.rings : []);
      } else {
        setOwnedRings([]);
      }
      setLoading(false);
    })();
    return () => { live = false; };
  }, [api, readOnly, targetUserId]);

  const openContacts = async () => {
    setPage('contacts'); setQuery(''); setSelectedContact(null);
    setLoading(true);
    try {
      const result = await api('/api/cp/contacts');
      setContacts(Array.isArray(result?.contacts) ? result.contacts : []);
    } catch (e) {
      setContacts([]);
      Alert.alert('Contacts unavailable', e?.message || 'Could not load your contacts.');
    } finally { setLoading(false); }
  };

  const filteredRings = useMemo(() => rings.filter(r => {
    const category = String(r.category || r.type || '').toLowerCase();
    if (!category) return ringCategory === 'CP Ring';
    return ringCategory === 'Card' ? category.includes('card') : category.includes('ring');
  }), [rings, ringCategory]);

  const filteredContacts = useMemo(() => contacts.filter(c =>
    String(c.display_name || c.name || '').toLowerCase().includes(query.toLowerCase()) ||
    String(c.talkzy_id || c.id || '').includes(query)
  ), [contacts, query]);

  const bindPartner = async () => {
    if (!selectedContact) return Alert.alert('Select a user', 'Choose a contact first.');
    if (!selectedRing) return Alert.alert('Select a ring', 'Choose a ring before sending a CP request.');
    setBusy(true);
    try {
      const result = await api('/api/cp/requests', {
        method: 'POST',
        body: JSON.stringify({ partner_id: selectedContact.user_id || selectedContact.id, ring_id: selectedRing.id })
      });
      Alert.alert('Request sent', result?.message || 'Your CP request has been sent.');
      setPage('home');
      setSelectedContact(null);
      setSelectedRing(null);
      const refreshed = await api('/api/cp/relationship');
      setIncomingRequests(refreshed?.incoming_requests || []);
      setOutgoingRequests(refreshed?.outgoing_requests || []);
    } catch (e) { Alert.alert('Unable to send request', e?.message || 'The CP request could not be sent.'); }
    finally { setBusy(false); }
  };



  const unbindCP = () => Alert.alert('Unbind CP', 'This relationship cannot be restored. CP value and shared privileges will be cleared.', [
    { text: 'Keep relationship', style: 'cancel' },
    { text: 'Unbind', style: 'destructive', onPress: async () => {
      setBusy(true);
      try {
        await api('/api/cp/unbind', { method: 'POST', body: JSON.stringify({}) });
        setRelationship(null);
        Alert.alert('CP unbound', 'The CP relationship has ended.');
      } catch (e) { Alert.alert('Unable to unbind', e?.message || 'Please try again.'); }
      finally { setBusy(false); }
    }}
  ]);

  const respondToRequest = async (requestId, accept) => {
    setBusy(true);
    try {
      await api('/api/cp/requests/' + requestId + '/respond', {
        method: 'POST', body: JSON.stringify({ accept })
      });
      const refreshed = await api('/api/cp/relationship');
      setRelationship(refreshed?.relationship || null);
      setIncomingRequests(refreshed?.incoming_requests || []);
      setOutgoingRequests(refreshed?.outgoing_requests || []);
      setLevel(Math.max(1, Math.min(6, Number(refreshed?.relationship?.level || 1))));
      Alert.alert(accept ? 'CP bound' : 'Request declined', accept ? 'Your CP relationship is now active.' : 'The invitation was declined.');
    } catch (e) { Alert.alert('Unable to respond', e?.message || 'Please try again.'); }
    finally { setBusy(false); }
  };

  const buyRing = async (ring) => {
    if (busy) return;
    Alert.alert('Buy CP ring', 'Purchase ' + ring.name + ' for ' + (Number(ring.price || 0) ? Number(ring.price).toLocaleString('en-IN') + ' Gold Coins' : 'Free') + '? Any price will be deducted from your account, and the ring will be shared by both CP partners.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Buy', onPress: async () => {
        setBusy(true);
        try {
          const result = await api('/api/cp/rings/' + encodeURIComponent(String(ring.id)) + '/purchase', { method: 'POST', body: JSON.stringify({}) });
          const owned = await api('/api/cp/owned-rings');
          setOwnedRings(Array.isArray(owned?.rings) ? owned.rings : []);
          Alert.alert('Purchase successful', result?.already_owned ? 'This ring is already in your shared gallery.' : 'Gold Coins deducted: ' + Number(result?.price || 0).toLocaleString('en-IN') + '. Both CP partners can now see this ring.');
        } catch (e) {
          Alert.alert('Purchase failed', e?.message || 'The ring could not be purchased.');
        } finally { setBusy(false); }
      }}
    ]);
  };

  const chooseRing = (ring) => {
    setSelectedRing(ring);
    setPage('bind');
  };

  const header = (title, back = () => setPage('home')) => (
    <View style={s.header}>
      <TouchableOpacity onPress={back} style={s.back}><HtmlCssIcon name="back" size={25} color="#FFFFFF" /></TouchableOpacity>
      <Text style={s.headerTitle}>{title}</Text>
      <TouchableOpacity onPress={() => setShowIntro(true)}><HtmlCssIcon name="info" size={22} color="#FFFFFF" /></TouchableOpacity>
    </View>
  );

  const pinkButton = (label, onPress, disabled = false) => (
    <TouchableOpacity disabled={disabled} onPress={onPress} style={[s.button, disabled && { opacity: .55 }]}>
      <Text style={s.buttonText}>{label}</Text>
    </TouchableOpacity>
  );

  const rewardGridHtml = (selected) => {
    const icons = {
      'Gift':'<svg viewBox="0 0 64 64"><path d="M32 56C17 42 8 32 12 20 16 8 29 10 32 23 35 10 48 8 52 20 56 32 47 42 32 56Z" fill="#ff4b9e" stroke="#fff0f8" stroke-width="3"/><path d="M32 23Q21 17 23 9M32 23Q43 17 41 9" fill="none" stroke="#fff" stroke-width="3"/><path d="M12 30H52" stroke="#ffd76b" stroke-width="4"/></svg>',
      'CP icon':'<svg viewBox="0 0 64 64"><path d="M32 56C24 48 7 36 7 21 7 7 25 3 32 18 39 3 57 7 57 21 57 36 40 48 32 56Z" fill="#ff69bf" stroke="#fff" stroke-width="3"/></svg>',
      'Badge':'<svg viewBox="0 0 64 64"><circle cx="32" cy="27" r="19" fill="#ffd36b" stroke="#fff2b2" stroke-width="3"/><path d="M22 43 17 61 32 53 47 61 42 43" fill="#e74b9d" stroke="#fff" stroke-width="2"/><path d="m32 12 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z" fill="#fff4b7"/></svg>',
      'Frame':'<svg viewBox="0 0 64 64"><circle cx="32" cy="30" r="22" fill="none" stroke="#ffdc8b" stroke-width="8"/><circle cx="32" cy="30" r="15" fill="none" stroke="#fff" stroke-width="3"/><path d="M32 4 37 13 27 13Z" fill="#f04ba9"/></svg>',
      'Room Background':'<svg viewBox="0 0 64 64"><rect x="7" y="8" width="50" height="48" rx="7" fill="#a9dcff" stroke="#fff" stroke-width="3"/><circle cx="43" cy="20" r="7" fill="#ffe68d"/><path d="M10 46 25 28 35 39 43 31 55 47V53H10Z" fill="#76c99d" stroke="#fff" stroke-width="2"/></svg>',
      'Room emoji':'<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="25" fill="#ffdc62" stroke="#fff" stroke-width="3"/><circle cx="23" cy="27" r="3" fill="#9a4c54"/><circle cx="41" cy="27" r="3" fill="#9a4c54"/><path d="M20 38Q32 52 44 38" fill="none" stroke="#9a4c54" stroke-width="4" stroke-linecap="round"/><path d="M9 14 14 9M55 14 50 9" stroke="#fff" stroke-width="3"/></svg>',
      'Seat Effects':'<svg viewBox="0 0 64 64"><path d="m32 4 7 17 18 1-14 12 5 19-16-10-16 10 5-19L7 22l18-1Z" fill="#ffd36b" stroke="#fff" stroke-width="3"/><path d="M8 8 12 16M56 8 52 16" stroke="#fff" stroke-width="3"/></svg>',
      'Vehicle':'<svg viewBox="0 0 64 64"><path d="M10 38 15 23Q17 18 23 18H42Q47 18 50 24L55 38V49H9V38Z" fill="#8fdcff" stroke="#fff" stroke-width="3"/><path d="M19 24H43L47 35H15Z" fill="#dff8ff"/><circle cx="19" cy="48" r="6" fill="#5b4777" stroke="#fff" stroke-width="2"/><circle cx="46" cy="48" r="6" fill="#5b4777" stroke="#fff" stroke-width="2"/></svg>',
      'CP Background':'<svg viewBox="0 0 64 64"><path d="M32 56C24 48 7 36 7 21 7 7 25 3 32 18 39 3 57 7 57 21 57 36 40 48 32 56Z" fill="#ff69bf" stroke="#fff" stroke-width="3"/><path d="M32 13V48" stroke="#fff" stroke-width="2" opacity=".7"/></svg>',
      'Room Chat Bubbles':'<svg viewBox="0 0 64 64"><path d="M7 12H47Q54 12 54 19V39Q54 46 47 46H25L13 56V46H7Z" fill="#fff0fb" stroke="#d84ca6" stroke-width="3"/><path d="M17 24H43M17 33H37" stroke="#d84ca6" stroke-width="3" stroke-linecap="round"/></svg>',
      'Room Card Background':'<svg viewBox="0 0 64 64"><rect x="7" y="9" width="50" height="46" rx="6" fill="#c5a9ff" stroke="#fff" stroke-width="3"/><rect x="13" y="15" width="38" height="27" rx="3" fill="#ffb9e6"/><path d="M13 38 25 27 34 34 41 26 51 38" fill="#fff2a8"/><path d="M19 49H45" stroke="#fff" stroke-width="3"/></svg>',
      'Mic Effect':'<svg class="micPreview" viewBox="0 0 120 110"><defs><filter id="micGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#micGlow)"><path class="micWave" d="M12 51Q25 12 38 51T64 51T90 51T116 51" fill="none" stroke="#fff0a8" stroke-width="3"/><rect x="48" y="17" width="24" height="52" rx="12" fill="#ff4b91" stroke="#fff" stroke-width="3"/><path d="M36 51Q36 82 60 82Q84 82 84 51M60 82V99M46 99H74" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path class="micSpark" d="M25 20l5 8m65-8-5 8M19 72l8-3m74 3-8-3" stroke="#ffd76b" stroke-width="4" stroke-linecap="round"/><path class="micHeart" d="M29 39c-8-8-18 2 0 16 18-14 8-24 0-16Z" fill="#ff75c7"/><path class="micHeart second" d="M91 28c-6-6-14 2 0 13 14-11 6-19 0-13Z" fill="#ff75c7"/></g></svg>',
      'CP Ring':'<svg viewBox="0 0 120 110"><ellipse cx="60" cy="58" rx="34" ry="27" fill="none" stroke="#ffe9a8" stroke-width="11"/><ellipse cx="60" cy="58" rx="34" ry="27" fill="none" stroke="#fff" stroke-width="3"/><path d="M60 5 68 20 85 22 72 34 76 51 60 42 44 51 48 34 35 22 52 20Z" fill="#fff0a8" stroke="#c94391" stroke-width="3"/><circle cx="60" cy="29" r="7" fill="#ff75c7" stroke="#fff" stroke-width="2"/></svg>',
      'CP Space':'<svg viewBox="0 0 120 110"><path d="M60 91C45 78 17 57 17 34Q17 8 42 15Q54 18 60 37Q72 8 96 17Q115 39 60 91Z" fill="#ff75c7" stroke="#fff0bd" stroke-width="6"/><circle cx="42" cy="42" r="13" fill="#fff" stroke="#d44b9b" stroke-width="3"/><circle cx="78" cy="42" r="13" fill="#fff" stroke="#d44b9b" stroke-width="3"/><path d="M48 66Q60 75 72 66" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>',
      'CP Certificate':'<svg viewBox="0 0 120 110"><defs><linearGradient id="blackCert" x2="0" y2="1"><stop stop-color="#35313b"/><stop offset="1" stop-color="#050508"/></linearGradient></defs><path d="M25 5H95V84H25Z" fill="url(#blackCert)" stroke="#d8b66a" stroke-width="4"/><path d="M32 12H88V77H32Z" fill="none" stroke="#f1d78d" stroke-width="1.8"/><path d="M60 63C48 53 39 45 39 35Q39 23 51 27Q57 29 60 37Q66 23 78 28Q88 40 60 63Z" fill="#d8b66a"/><text x="60" y="21" text-anchor="middle" font-size="7" font-weight="900" fill="#fff0c1">CP CERTIFICATE</text><path d="M43 84 38 105 60 94 82 105 77 84" fill="#b68a3e" stroke="#f5dfa1" stroke-width="2"/></svg>',
      'Room Theme':'<svg viewBox="0 0 120 110"><rect x="14" y="9" width="92" height="92" rx="10" fill="#f7d8ff" stroke="#fff0bd" stroke-width="5"/><path d="M20 75 43 44 59 63 77 39 100 73V95H20Z" fill="#8cbb9b"/><circle cx="82" cy="29" r="10" fill="#fff0a4"/><path d="M30 88Q60 65 90 88" fill="none" stroke="#d64d9d" stroke-width="5"/></svg>',
      '1-vs-1 Chat Bar':'<svg viewBox="0 0 120 110"><path d="M10 17H75Q84 17 84 26V60Q84 69 75 69H42L24 84V69H10Z" fill="#fff" stroke="#d64d9d" stroke-width="5"/><path d="M46 40H108Q115 40 115 48V78Q115 86 108 86H92V100L75 86H46" fill="#ffd8ee" stroke="#a94b9a" stroke-width="4"/><path d="M27 39H65M27 51H57M62 60H99" stroke="#d64d9d" stroke-width="4" stroke-linecap="round"/></svg>',
      'Local Chat Bar':'<svg viewBox="0 0 120 110"><path d="M13 18H107V78H66L45 96V78H13Z" fill="#fff0f8" stroke="#d64d9d" stroke-width="5"/><circle cx="35" cy="48" r="5" fill="#d64d9d"/><circle cx="60" cy="48" r="5" fill="#d64d9d"/><circle cx="85" cy="48" r="5" fill="#d64d9d"/><path d="M28 64H92" stroke="#f3a2d2" stroke-width="4" stroke-linecap="round"/></svg>',
      'Exclusive Ring':'<svg viewBox="0 0 120 110"><ellipse cx="60" cy="67" rx="36" ry="25" fill="none" stroke="#a9e8ff" stroke-width="11"/><ellipse cx="60" cy="67" rx="36" ry="25" fill="none" stroke="#fff" stroke-width="3"/><path d="M60 5 73 26 98 30 80 48 84 73 60 61 36 73 40 48 22 30 47 26Z" fill="#8bdfff" stroke="#fff" stroke-width="4"/><path d="M60 18 65 31 79 32 68 42 71 56 60 49 49 56 52 42 41 32 55 31Z" fill="#fff"/></svg>'
    };
    const tierColors = [
      ['#ffe6f4','#c94391','#fff1b8'],['#f7d8ff','#9b43c4','#ffe28a'],
      ['#ffe4c4','#bb6b35','#fff0a4'],['#e8d5ff','#7540b6','#ffe7a0'],
      ['#ffd8df','#ad294d','#ffe9a1'],['#d5f4ff','#2769a9','#fff0a1'],
      
    ];
    const tier = tierColors[Math.max(0, Math.min(5, Number(selected) - 1))];
    const ornateHeart = '<svg viewBox="0 0 120 110"><defs><linearGradient id="tierHeart" x2="0" y2="1"><stop stop-color="'+tier[0]+'"/><stop offset="1" stop-color="'+tier[1]+'"/></linearGradient></defs><path d="M18 51Q-2 24 14 16Q27 8 39 28Q52 2 68 14Q83 1 97 17Q115 37 94 59L60 92Z" fill="none" stroke="'+tier[2]+'" stroke-width="7"/><path d="M60 88C45 73 19 55 19 37Q19 15 42 21Q54 24 60 39Q72 12 93 23Q111 42 60 88Z" fill="url(#tierHeart)" stroke="'+tier[2]+'" stroke-width="4"/><path d="M31 24 25 8 44 17 60 3 76 17 95 8 89 25" fill="'+tier[2]+'" stroke="'+tier[1]+'" stroke-width="3"/><path d="M15 68Q4 80 22 86M105 68Q116 80 98 86" fill="none" stroke="'+tier[1]+'" stroke-width="6" stroke-linecap="round"/><path d="M32 83Q60 105 88 83" fill="none" stroke="'+tier[2]+'" stroke-width="5"/><text x="60" y="61" text-anchor="middle" font-size="23" font-family="Georgia" font-weight="bold" fill="'+tier[2]+'" stroke="'+tier[1]+'" stroke-width=".8">Lv.'+selected+'</text></svg>';
    const ornateBadge = '<svg viewBox="0 0 120 110"><defs><linearGradient id="badgeGold" x2="0" y2="1"><stop stop-color="#fff8c8"/><stop offset=".5" stop-color="'+tier[2]+'"/><stop offset="1" stop-color="'+tier[1]+'"/></linearGradient></defs><path d="M60 5 73 21 96 17 92 39 111 53 94 68 97 91 73 86 60 105 47 86 23 91 26 68 9 53 28 39 24 17 47 21Z" fill="url(#badgeGold)" stroke="'+tier[2]+'" stroke-width="4"/><path d="M60 17C47 4 29 18 34 36Q38 53 60 68Q82 53 86 36Q91 18 73 17Q64 17 60 30Q56 17 60 17Z" fill="'+tier[1]+'" stroke="#fff" stroke-width="3"/><text x="60" y="53" text-anchor="middle" font-size="20" font-weight="900" fill="#fff4bd">Lv.'+selected+'</text><path d="M37 74 27 105 49 94 60 108 71 94 93 105 83 74" fill="'+tier[1]+'" stroke="'+tier[2]+'" stroke-width="3"/></svg>';
    const ornateFrame = '<svg viewBox="0 0 120 110"><defs><radialGradient id="frameGlow"><stop stop-color="'+tier[0]+'"/><stop offset="1" stop-color="'+tier[1]+'"/></radialGradient></defs><ellipse cx="60" cy="51" rx="40" ry="34" fill="none" stroke="'+tier[2]+'" stroke-width="8"/><ellipse cx="60" cy="51" rx="32" ry="27" fill="none" stroke="'+tier[1]+'" stroke-width="4"/><path d="M60 4 68 19 84 12 81 29 101 31 87 45 101 61 82 65 85 83 67 77 60 96 53 77 35 83 38 65 19 61 33 45 19 31 39 29 36 12 52 19Z" fill="none" stroke="'+tier[2]+'" stroke-width="4"/><path d="M60 9Q66 25 60 34Q54 25 60 9" fill="'+tier[2]+'"/><circle cx="60" cy="51" r="6" fill="url(#frameGlow)"/></svg>';
    icons['CP icon'] = ornateHeart;
    icons['Badge'] = ornateBadge;
    icons['Frame'] = ornateFrame;
    icons['Seat Effects'] = '<svg viewBox="0 0 120 110"><path d="M60 88C43 72 15 52 15 31Q15 5 40 13Q53 17 60 35Q75 5 98 16Q117 39 60 88Z" fill="url(#tierHeart)" stroke="'+tier[2]+'" stroke-width="5"/><path d="M7 91Q27 67 45 91T83 91T113 91" fill="none" stroke="'+tier[1]+'" stroke-width="5"/><path d="M60 3V17M9 28 21 35M111 28 99 35" stroke="'+tier[2]+'" stroke-width="4"/></svg>';
    icons['Room Background'] = '<svg viewBox="0 0 120 110"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#bceaff"/><stop offset="1" stop-color="'+tier[0]+'"/></linearGradient></defs><rect x="17" y="5" width="86" height="100" rx="8" fill="url(#sky)" stroke="'+tier[2]+'" stroke-width="5"/><circle cx="81" cy="27" r="10" fill="#fff1a4"/><path d="M20 72 42 42 58 62 73 45 100 76V100H20Z" fill="#8cbb9b"/><path d="M20 84Q40 65 58 84T100 84V101H20Z" fill="#f2b5d8"/><path d="M28 98Q60 70 92 98" fill="none" stroke="'+tier[2]+'" stroke-width="4"/></svg>';
    const selectedLevel = levels[Math.max(0, Math.min(levels.length - 1, Number(selected) - 1))];
    const levelNo = selectedLevel.n;
    const raw = 'https://raw.githubusercontent.com/subha299das-del/TALKZY2/main/mobile/assets/';
    const cert = '<img class="realPreview certificatePreview" src="'+raw+'cp%20level%20'+levelNo+'%20certificate.png" alt="Level '+levelNo+' CP certificate">';
    const space = '<img class="realPreview spacePreview" src="'+raw+'cp%20space%20banner%200'+levelNo+'.png" alt="Level '+levelNo+' CP Space">';
    const micVideo = (() => {
      const level = Number(levelNo);
      if (level < 3 || level > 6) return icons['Mic Effect'];
      const bubbles = level >= 5 ? '<div class="cpMicBubbles"><i></i><i></i><i></i><i></i><i></i><i></i></div>' : '';
      const hearts = level >= 4 ? '<div class="cpMicLittleHearts"><i>♥</i><i>♥</i><i>♥</i><i>♥</i><i>♥</i><i>♥</i></div>' : '';
      return '<div class="cpMicScene level'+level+'">'+bubbles+hearts+
        '<div class="cpMicHeart"><svg viewBox="0 0 200 190"><defs><linearGradient id="cpMicHeartGradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffc3d4"/><stop offset="35%" stop-color="#ff4778"/><stop offset="70%" stop-color="#e90042"/><stop offset="100%" stop-color="#76001e"/></linearGradient></defs><path class="cpMicHeartBase" d="M100 177 C83 160 15 105 15 58 C15 5 80 -8 100 43 C120 -8 185 5 185 58 C185 105 117 160 100 177Z"/><path class="cpMicFacets" d="M100 43 74 82 100 177 126 82ZM15 58 74 82 83 160M185 58 126 82 117 160" fill="none" stroke="#ffd0df" stroke-width="2" opacity=".52"/><path d="M37 51 C39 21 70 19 84 43" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>'+(level === 3 ? '<path class="cpMicL3Gloss" d="M37 51 C39 21 70 19 84 43" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".7"/><ellipse class="cpMicL3Shine" cx="51" cy="62" rx="13" ry="7" fill="#fff" opacity=".23" transform="rotate(-40 51 62)"/>' : '')+'<path class="cpMicRunningLight" d="M100 177 C83 160 15 105 15 58 C15 5 80 -8 100 43 C120 -8 185 5 185 58 C185 105 117 160 100 177Z"/></svg></div>'+
        '<svg class="cpMicEcg" viewBox="0 0 220 45"><path d="M0 24 L55 24 L68 20 L78 29 L90 4 L104 40 L117 18 L127 24 L220 24"/></svg></div>';
    })();
    const actual = {'CP Certificate':cert,'CP Space':space,'Mic Effect':micVideo};
    const rewards = selectedLevel.rewards;
    const tiles = rewards.map((name, index) => '<div class="tile" style="animation-delay:'+(index*70)+'ms"><div class="art">'+(actual[name] || icons[name] || icons['Badge'])+'</div><small>'+name+'</small></div>').join('');
    return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;min-height:100%;overflow-x:hidden;overflow-y:auto;background:transparent;font-family:Arial,sans-serif}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;padding:3px}.tile{height:132px;border-radius:10px;border:1.5px solid #fff;background:linear-gradient(145deg,#f78bd8,#df61c3);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;box-shadow:0 2px 4px #09061055;animation:appear .35s ease both;padding:5px 3px}.art{height:98px;width:100%;display:grid;place-items:center;overflow:hidden}.art svg{width:84px;height:84px;overflow:visible;filter:drop-shadow(0 3px 2px #8c337866)}.art svg.micPreview{width:86px;height:88px}.realPreview{display:block;max-width:100%;max-height:100%;object-fit:contain}.certificatePreview{width:100%;height:96px}.spacePreview{width:100%;height:96px;border-radius:6px}.micVideo{width:100%;height:96px;object-fit:contain;background:transparent}.cpMicScene{position:relative;width:100%;height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:transparent}.cpMicHeart{width:67px;height:64px;position:relative;z-index:2;animation:cpMicPulse 1.5s ease-in-out infinite;filter:drop-shadow(0 0 5px #ff174f) drop-shadow(0 0 9px #ff174f)}.cpMicHeart svg{width:100%;height:100%;overflow:visible}.cpMicHeartBase{fill:url(#cpMicHeartGradient)}.cpMicRunningLight{fill:none;stroke:#fff4fa;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:34 600;animation:cpMicRun 2.2s linear infinite;filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 6px #ff72a5)}.cpMicEcg{width:116px;height:23px;margin-top:3px;position:relative;z-index:3;overflow:visible}.cpMicEcg path{fill:none;stroke:#ff174f;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:400;stroke-dashoffset:400;filter:drop-shadow(0 0 3px #ff174f) drop-shadow(0 0 6px #ff4778);animation:cpMicEcgRun 1.7s linear infinite}.cpMicBubbles,.cpMicLittleHearts{position:absolute;inset:0;pointer-events:none;z-index:1}.cpMicBubbles i{position:absolute;bottom:3px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#fff,#ff8aad 45%,#ff174f);box-shadow:0 0 6px #ff4778;animation:cpMicBubbleUp 3.8s linear infinite}.cpMicBubbles i:nth-child(1){left:8%;width:5px;height:5px}.cpMicBubbles i:nth-child(2){left:20%;width:4px;height:4px;animation-delay:.7s}.cpMicBubbles i:nth-child(3){left:35%;width:6px;height:6px;animation-delay:1.4s}.cpMicBubbles i:nth-child(4){left:60%;width:5px;height:5px;animation-delay:.4s}.cpMicBubbles i:nth-child(5){left:78%;width:6px;height:6px;animation-delay:1.8s}.cpMicBubbles i:nth-child(6){left:91%;width:4px;height:4px;animation-delay:1s}.cpMicLittleHearts i{position:absolute;bottom:0;color:#ff6b98;text-shadow:0 0 5px #ff4778;font-style:normal;font-size:8px;animation:cpMicHeartUp 4.2s linear infinite}.cpMicLittleHearts i:nth-child(1){left:12%}.cpMicLittleHearts i:nth-child(2){left:28%;animation-delay:1s}.cpMicLittleHearts i:nth-child(3){left:45%;font-size:10px;animation-delay:2s}.cpMicLittleHearts i:nth-child(4){left:65%;animation-delay:.5s}.cpMicLittleHearts i:nth-child(5){left:80%;font-size:9px;animation-delay:1.5s}.cpMicLittleHearts i:nth-child(6){left:94%;animation-delay:2.5s}.cpMicScene.level3 .cpMicHeart{animation:cpMicLevel3Beat 1.5s ease-in-out infinite;filter:drop-shadow(0 10px 10px #ff174c66)}.cpMicScene.level3 .cpMicFacets,.cpMicScene.level3 .cpMicRunningLight{display:none}.cpMicScene.level3 .cpMicHeartBase{stroke:#ff9bb8;stroke-width:2}.cpMicScene.level3 .cpMicEcg{width:100%;height:34px;margin-top:5px;filter:drop-shadow(0 0 5px #ff174f)}.cpMicScene.level3 .cpMicEcg path{stroke-width:3.5;stroke-dasharray:500;stroke-dashoffset:500;animation:cpMicLevel3Ecg 2s linear infinite}.cpMicScene.level3 .cpMicEcg:after{content:"";display:block}@keyframes cpMicLevel3Beat{0%,100%{transform:scale(1)}15%{transform:scale(1.10)}30%{transform:scale(1)}45%{transform:scale(1.07)}60%{transform:scale(1)}}@keyframes cpMicLevel3Ecg{0%{stroke-dashoffset:500;opacity:.4}10%{opacity:1}75%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}@keyframes cpMicRun{to{stroke-dashoffset:-634}}@keyframes cpMicPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}@keyframes cpMicEcgRun{to{stroke-dashoffset:0}}@keyframes cpMicBubbleUp{0%{transform:translateY(0) scale(.5);opacity:0}20%{opacity:.9}100%{transform:translateY(-95px) scale(1.2);opacity:0}}@keyframes cpMicHeartUp{0%{transform:translateY(0) rotate(0) scale(.6);opacity:0}20%{opacity:.9}100%{transform:translateY(-82px) rotate(35deg) scale(1.1);opacity:0}}.micWave{stroke-dasharray:12 7;animation:waveMove .8s linear infinite}.micSpark{animation:sparkPulse 1s ease-in-out infinite alternate}.micHeart{transform-origin:center;animation:heartFloat 1.8s ease-in-out infinite}.micHeart.second{animation-delay:.8s}@keyframes waveMove{to{stroke-dashoffset:-38}}@keyframes sparkPulse{from{opacity:.35;transform:scale(.8)}to{opacity:1;transform:scale(1.12)}}@keyframes heartFloat{0%,100%{opacity:.45;transform:translateY(4px) scale(.8)}50%{opacity:1;transform:translateY(-5px) scale(1.08)}}small{font-size:10px;line-height:12px;font-weight:800;text-align:center;padding:0 2px;text-shadow:0 1px 2px #9e4389}svg defs{display:none}@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}@keyframes appear{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}#pink{stop-color:#fff;stop-opacity:1}#gold{stop-color:#fff2a9;stop-opacity:1}</style></head><body><div class="grid">'+tiles+'</div></body></html>';
  };


  const renderInlineRingGallery = () => (
    <View style={s.inlineRingPanel}>
      <View style={{alignItems:'flex-end',marginBottom:8}}>
        <TouchableOpacity onPress={() => setPage('ringShop')} style={s.ringPreviewButton}><Text style={s.ringPreview}>＋ Buy Rings</Text></TouchableOpacity>
      </View>
      {ownedRings.length ? <View style={s.inlineRingGrid}>
        {ownedRings.map(ring => <View key={ring.id} style={s.inlineRingTile}>
          <Text style={s.inlineRingIcon}>{ring.icon || '💍'}</Text>
          <Text style={s.inlineRingName}>{ring.name}</Text>
          <Text style={s.inlineRingPrice}>Owned by CP pair</Text>
        </View>)}
      </View> : <View style={s.inlineRingEmpty}><Text style={s.inlineRingEmptyIcon}>💍</Text><Text style={s.inlineRingEmptyText}>No purchased rings yet.</Text></View>}
    </View>
  );
  const renderLevel = () => (!relationship?.partner && !isFounderPreview ? (
    <View style={s.levelCard}><Text style={{ color: '#9A287C', fontWeight: '800', textAlign: 'center', padding: 18 }}>Bind a CP partner to unlock and view CP privileges.</Text></View>
  ) : (
    <View style={s.levelCard}>
      {isFounderPreview && !relationship?.partner && <Text style={{ color: '#9A287C', fontWeight: '800', textAlign: 'center', marginBottom: 6 }}>FOUNDER PREVIEW · All 6 CP levels available for inspection only</Text>}
      <ScrollView horizontal style={{height:66,flexGrow:0,flexShrink:0}} showsHorizontalScrollIndicator={false} contentContainerStyle={s.levelSelector}>
        {levels.map(item => (
          <TouchableOpacity key={item.n} disabled={!isFounderPreview && item.n > availableLevel} onPress={() => { if (isFounderPreview || item.n <= availableLevel) setLevel(item.n); }} style={[s.levelTab, level === item.n && s.levelTabActive, level !== item.n && s.levelTabDimmed, !isFounderPreview && item.n > availableLevel && s.levelTabLocked]}>
            {item.n <= cpLevelBadges.length
              ? <DynamicAssetImage assetKey={"cp.badge.level" + item.n} fallback={cpLevelBadges[item.n - 1]} style={s.levelTabMedalWeb} resizeMode="contain" />
              : <WebView originWhitelist={['*']} source={{ html: miniLevelMedalHtml(item.n) }} style={s.levelTabMedalWeb} scrollEnabled={false} javaScriptEnabled />}
            {!isFounderPreview && item.n > availableLevel && <Text style={s.levelTabLock}>🔒</Text>}
            {level === item.n && <View style={s.levelTabUnderline} />}
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={s.levelRewardsViewport}><WebView originWhitelist={['*']} source={{ html: rewardGridHtml(level) }} style={s.levelRewardsWebView} scrollEnabled javaScriptEnabled /></View>
    </View>
  ));

  if (readOnly) return (
    <DynamicAssetImageBackground assetKey="cp.background" fallback={require('./assets/cp background.png')} resizeMode="cover" imageStyle={s.fullScreenBackgroundImage} style={s.fullScreenBackground}>
      <View style={s.cpTopbar}>
        <TouchableOpacity onPress={showPublicRingGallery ? () => setShowPublicRingGallery(false) : onClose} style={s.cpSpaceBack}><Text style={{fontSize:28,color:'#FFFFFF'}}>‹</Text></TouchableOpacity>
        <Text style={s.cpSpaceTitle}>{showPublicRingGallery ? 'CP Ring Gallery' : 'CP Certificate'}</Text>
        <View style={{width:44}} />
      </View>
      {loading ? <View style={s.cpLoading}><ActivityIndicator color={PINK} size="large" /><Text style={s.cpLoadingText}>Loading CP details…</Text></View> : relationship?.partner ? (
        showPublicRingGallery ? (
          <View style={{flex:1,paddingTop:4}}>
            <View style={s.cpPartnerRow}>
              <View style={s.cpPartnerItem}>
                <View style={s.cpAvatarCircle}>
                  {(relationship.owner?.avatar_url || relationship.owner?.photo_url || relationship.owner?.avatar) ? <Image source={{uri:relationship.owner.avatar_url || relationship.owner.photo_url || relationship.owner.avatar}} style={s.cpAvatarImage} resizeMode="cover" /> : <Text style={s.cpAvatarFallback}>👤</Text>}
                </View>
                <Text numberOfLines={1} style={s.cpPartnerName}>{relationship.owner?.display_name || relationship.owner?.name || 'CP Partner'}</Text>
              </View>
              <View style={s.cpCenterHeart}>
                <WebView source={{html:cpHeartHtml(availableLevel || level)}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} style={s.cpCenterHeartWeb} />
              </View>
              <View style={s.cpPartnerItem}>
                <View style={s.cpAvatarCircle}>
                  {(relationship.partner?.avatar_url || relationship.partner?.photo_url || relationship.partner?.avatar) ? <Image source={{uri:relationship.partner.avatar_url || relationship.partner.photo_url || relationship.partner.avatar}} style={s.cpAvatarImage} resizeMode="cover" /> : <Text style={s.cpAvatarFallback}>👤</Text>}
                </View>
                <Text numberOfLines={1} style={s.cpPartnerName}>{relationship.partner?.display_name || relationship.partner?.name || 'CP Partner'}</Text>
              </View>
            </View>
            <View style={{flex:1,marginTop:4}}>
              <Text style={{color:'#FFFFFF',fontSize:19,fontWeight:'900',textAlign:'center',marginBottom:8}}>💍 CP Ring Gallery</Text>
              <View style={[s.referenceBottomPanel,{flex:1,height:undefined}]}>
                <ScrollView contentContainerStyle={s.ringGrid}>
                  {ownedRings.length ? ownedRings.filter(ring => {
                    const category = String(ring.category || ring.type || '').toLowerCase();
                    return !category || category.includes('ring');
                  }).map(ring => (
                    <View key={ring.id} style={s.ringTile}>
                      <Text style={s.ringIcon}>{ring.icon || '💍'}</Text>
                      <Text style={s.rewardLabel}>{ring.name}</Text>
                    </View>
                  )) : <Text style={s.empty}>This couple has not purchased any CP rings yet.</Text>}
                </ScrollView>
              </View>
            </View>
          </View>
        ) : (
          <View style={{flex:1,justifyContent:'center',alignItems:'center',paddingHorizontal:18}}>
            <DynamicAssetImageBackground
              assetKey={"cp.certificate.level" + Math.max(1, Math.min(6, Number(availableLevel || level || 1)))}
              fallback={cpCertificateArtwork[Math.max(1, Math.min(6, Number(availableLevel || level || 1)))]}
              resizeMode="contain"
              style={{height:SCREEN_HEIGHT*0.56,width:'100%',backgroundColor:'transparent',alignItems:'center',justifyContent:'center'}}
            >
              <View style={{width:'100%',flexDirection:'row',alignItems:'center',justifyContent:'space-evenly',paddingHorizontal:12}}>
                <View style={s.publicCpAvatarFrame}>
                  {(relationship.owner?.avatar_url || relationship.owner?.photo_url || relationship.owner?.avatar) ? <Image source={{uri:relationship.owner.avatar_url || relationship.owner.photo_url || relationship.owner.avatar}} style={s.publicCpAvatar} resizeMode="cover" /> : <Text style={s.publicCpAvatarFallback}>👤</Text>}
                </View>
                <View style={s.publicCpAvatarFrame}>
                  {(relationship.partner?.avatar_url || relationship.partner?.photo_url || relationship.partner?.avatar) ? <Image source={{uri:relationship.partner.avatar_url || relationship.partner.photo_url || relationship.partner.avatar}} style={s.publicCpAvatar} resizeMode="cover" /> : <Text style={s.publicCpAvatarFallback}>👤</Text>}
                </View>
              </View>
            </DynamicAssetImageBackground>
            <TouchableOpacity activeOpacity={0.86} onPress={() => setShowPublicRingGallery(true)} style={{height:54,width:'88%',marginTop:13,borderRadius:27,backgroundColor:'#35152F',borderWidth:1.8,borderColor:'#F8D88B',alignItems:'center',justifyContent:'center',flexDirection:'row',shadowColor:'#FF75C7',shadowOpacity:0.38,shadowRadius:12,shadowOffset:{width:0,height:4},elevation:9,overflow:'hidden'}}>
              <View pointerEvents="none" style={{position:'absolute',top:2,left:18,right:18,height:1,borderRadius:2,backgroundColor:'rgba(255,255,255,0.42)'}} />
              <Text style={{fontSize:19,marginRight:9,color:'#FFD98C',textShadowColor:'#FF8FCB',textShadowRadius:7}}>♥</Text>
              <Text style={{color:'#FFF4D5',fontSize:16,fontWeight:'900',letterSpacing:1.1,textShadowColor:'#F06CB9',textShadowRadius:8}}>CP SPACE</Text>
              <Text style={{color:'#F8D88B',fontSize:20,fontWeight:'900',marginLeft:10}}>›</Text>
            </TouchableOpacity>
          </View>
        )
      ) : (
        <View style={s.cpUnavailable}><Text style={s.cpUnavailableIcon}>♡</Text><Text style={s.cpUnavailableTitle}>CP Certificate unavailable</Text><Text style={s.cpUnavailableText}>This user’s CP relationship details are not available right now.</Text></View>
      )}
    </DynamicAssetImageBackground>
  );

  // The CP certificate preview uses the remotely replaceable background wrapper above.
  if (page === 'contacts') return (
    <View style={s.screen}>{header('Contacts')}
      <View style={s.search}><HtmlCssIcon name="search" size={20} color="#B6A0B0" /><TextInput value={query} onChangeText={setQuery} placeholder="Search username/ID" placeholderTextColor="#B9AAB4" style={s.searchInput}/></View>
      {loading ? <ActivityIndicator color={PINK} style={{ marginTop: 30 }}/> :
        <ScrollView>{filteredContacts.map((c, i) => (
          <TouchableOpacity key={c.user_id || c.id || i} onPress={() => { setSelectedContact(c); setPage('bind'); }} style={s.contactRow}>
            {c.avatar_url ? <Image source={{ uri: c.avatar_url }} style={s.avatar}/> : <View style={s.avatar}><Text>👤</Text></View>}
            <View style={{ flex: 1 }}><Text style={s.contactName}>{c.display_name || c.name || 'TALKZY User'}</Text><Text style={s.contactId}>ID: {c.talkzy_id || '—'}</Text></View>
            <Text style={{ color: PINK, fontWeight: '800' }}>Select ›</Text>
          </TouchableOpacity>
        ))}{!filteredContacts.length && <Text style={s.empty}>No contacts found.</Text>}</ScrollView>}
    </View>
  );

  if (page === 'bind') return (
    <View style={s.screen}>{header('Bind CP', () => setPage('contacts'))}
      <View style={s.bindCard}>
        <Text style={s.bindHeart}>💞</Text>
        <Text style={s.sectionTitle}>Choose your CP partner</Text>
        {selectedContact ? <View style={s.contactSelected}>
          {selectedContact.avatar_url ? <Image source={{ uri: selectedContact.avatar_url }} style={s.avatar}/> : <View style={s.avatar}><Text>👤</Text></View>}
          <Text style={s.contactName}>{selectedContact.display_name || selectedContact.name || 'TALKZY User'}</Text>
          <Text style={s.contactId}>ID: {selectedContact.talkzy_id || '—'}</Text>
        </View> : <View style={s.contactSelected}><Text style={s.empty}>Select a contact to continue.</Text>{pinkButton('Choose partner', openContacts)}</View>}
        <Text style={s.sectionTitle}>Selected ring</Text>
        <TouchableOpacity onPress={() => setPage('rings')} style={s.ringPreviewButton}><Text style={s.ringPreview}>{selectedRing?.icon || '💍'} {selectedRing?.name || 'Choose a ring'}  ›</Text></TouchableOpacity>
        {pinkButton(busy ? 'SENDING…' : 'Send CP request', bindPartner, busy || !selectedContact || !selectedRing)}
      </View>
    </View>
  );

  if (page === 'ringShop') return (
    <View style={s.screen}>{header('Buy CP Rings', () => setPage('home'))}
      <ScrollView contentContainerStyle={s.ringGrid}>
        {rings.length ? rings.map(ring => {
          const owned = ownedRings.some(item => String(item.id) === String(ring.id));
          return <View key={ring.id} style={s.ringTile}>
            <Text style={s.ringIcon}>{ring.icon || '💍'}</Text>
            <Text style={s.rewardLabel}>{ring.name}</Text>
            <Text style={s.ringPrice}>{Number(ring.price || 0) ? Number(ring.price).toLocaleString('en-IN') + ' Gold Coins' : 'Free'}</Text>
            {owned
              ? <Text style={s.ringDetails}>Already owned by CP pair</Text>
              : <TouchableOpacity disabled={busy} onPress={() => buyRing(ring)} style={s.button}><Text style={s.buttonText}>{busy ? 'PLEASE WAIT…' : 'Buy Ring'}</Text></TouchableOpacity>}
          </View>;
        }) : <Text style={s.empty}>{ringsError || 'No rings are currently available.'}</Text>}
      </ScrollView>
    </View>
  );

  if (page === 'rings') return (
    <View style={s.screen}>{header('Ring Gallery')}
      <View style={s.storeTabs}>
        {['Card','CP Ring'].map(tab => <TouchableOpacity key={tab} onPress={() => setRingCategory(tab)} style={[s.storeTab, ringCategory===tab && s.storeTabActive]}><Text style={[s.storeTabText,ringCategory===tab&&s.storeTabTextActive]}>{tab}</Text></TouchableOpacity>)}
      </View>
      <ScrollView contentContainerStyle={s.ringGrid}>
        {filteredRings.length ? filteredRings.map(r => (
          <TouchableOpacity key={r.id} onPress={() => chooseRing(r)} style={[s.ringTile, selectedRing?.id === r.id && s.ringSelected]}>
            <Text style={s.ringIcon}>{r.icon || '💍'}</Text><Text style={s.rewardLabel}>{r.name}</Text>
            <Text style={s.ringPrice}>{Number(r.price || 0) ? Number(r.price).toLocaleString('en-IN') + ' coins' : 'Free'}</Text>
            <Text style={s.ringDetails}>Details  ›</Text>
          </TouchableOpacity>
        )) : <Text style={s.empty}>{ringsError || `No ${ringCategory} items are currently available.`}</Text>}
      </ScrollView>
    </View>
  );

  return (
    <ImageBackground source={require('./assets/cp background.png')} resizeMode="cover" imageStyle={s.fullScreenBackgroundImage} style={s.fullScreenBackground}>
      <View style={s.cpTopbar}>
        <TouchableOpacity style={s.cpTopTabActive}><Text style={s.cpTopTabActiveText}>CP</Text></TouchableOpacity>
        <TouchableOpacity style={s.rulesButton} onPress={() => setShowIntro(true)}><Text style={s.rulesButtonText}>Rules</Text></TouchableOpacity>
      </View>
      <View style={{ flex: 1 }}>
        {loading && <ActivityIndicator color={PINK} style={{ marginTop: 4 }}/>}
        <View style={{ flex: 1, minHeight: 132, justifyContent: 'center' }}>
          <View style={[s.cpPartnerRow, { marginTop: 0, marginBottom: 0 }]}>
            <View style={s.cpPartnerItem}>
              <View style={s.cpAvatarCircle}>
                {(profile?.avatar_url || profile?.photo_url || profile?.avatar) ? <Image source={{ uri: profile.avatar_url || profile.photo_url || profile.avatar }} style={s.cpAvatarImage} resizeMode="cover" /> : <Text style={s.cpAvatarFallback}>👤</Text>}
              </View>
              <Text numberOfLines={1} style={s.cpPartnerName}>{displayName}</Text>
            </View>
            <View style={s.cpCenterHeart}>
              <WebView source={{ html: cpHeartHtml(level) }} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} style={s.cpCenterHeartWeb} />
            </View>
            <View style={s.cpPartnerItem}>
              <View style={s.cpAvatarCircle}>
                {relationship?.partner ? ((relationship.partner.avatar_url || relationship.partner.photo_url || relationship.partner.avatar) ? <Image source={{ uri: relationship.partner.avatar_url || relationship.partner.photo_url || relationship.partner.avatar }} style={s.cpAvatarImage} resizeMode="cover" /> : <Text style={s.cpAvatarFallback}>👤</Text>) : null}
              </View>
              {relationship?.partner ? <Text numberOfLines={1} style={s.cpPartnerName}>{relationship.partner.display_name || relationship.partner.name || 'CP Partner'}</Text> : <Text style={s.cpPartnerName}> </Text>}
            </View>
          </View>
        </View>
        <ScrollView style={{ maxHeight: 110, flexGrow: 0 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 4 }}>
          {incomingRequests.length > 0 && <View style={s.inviteCard}><Text style={s.inviteTitle}>CP invitations</Text>{incomingRequests.map(request => <View key={request.id} style={s.requestRow}><Text style={s.requestName}>{request.display_name || 'TALKZY User'} wants to bind CP with you</Text><View style={s.requestActions}><TouchableOpacity disabled={busy} onPress={() => respondToRequest(request.id, true)} style={s.acceptButton}><Text style={s.requestActionText}>Accept</Text></TouchableOpacity><TouchableOpacity disabled={busy} onPress={() => respondToRequest(request.id, false)} style={s.declineButton}><Text style={s.requestActionText}>Decline</Text></TouchableOpacity></View></View>)}</View>}
          {outgoingRequests.length > 0 && <View style={s.inviteCard}><Text style={s.inviteTitle}>Waiting for response</Text>{outgoingRequests.map(request => <Text key={request.id} style={s.inviteCopy}>{request.display_name || 'TALKZY User'} • Invitation pending</Text>)}</View>}
        </ScrollView>
        <View style={[s.referenceBottomPanel,{marginTop:65}]}>
          <View style={s.cpProgressStrip}>
            <View style={s.cpCountdownBlock}>
              <Text style={s.cpProgressEyebrow}>TIME LEFT</Text>
              <View style={s.cpCountdownValues}>
                <View style={s.cpCountdownUnit}><Text style={s.cpCountdownNumber}>{cpCountdownDays}</Text><Text style={s.cpCountdownLabel}>D</Text></View>
                <Text style={s.cpCountdownColon}>:</Text>
                <View style={s.cpCountdownUnit}><Text style={s.cpCountdownNumber}>{cpCountdownHours}</Text><Text style={s.cpCountdownLabel}>H</Text></View>
                <Text style={s.cpCountdownColon}>:</Text>
                <View style={s.cpCountdownUnit}><Text style={s.cpCountdownNumber}>{cpCountdownMinutes}</Text><Text style={s.cpCountdownLabel}>M</Text></View>
                <Text style={s.cpCountdownColon}>:</Text>
                <View style={s.cpCountdownUnit}><Text style={s.cpCountdownNumber}>{cpCountdownSeconds}</Text><Text style={s.cpCountdownLabel}>S</Text></View>
              </View>
            </View>
            <View style={s.cpProgressDetails}>
              <View style={s.cpProgressTopLine}>
                <Text style={s.cpProgressEyebrow}>TOTAL CP POINTS</Text>
                <Text style={s.cpProgressTotal}>{cpTotalPoints.toLocaleString('en-IN')}</Text>
              </View>
              <View style={s.cpProgressTrack}><View style={[s.cpProgressPointer,{left:0}]} /></View>
              <Text style={s.cpPointsRemaining}>Points to next level: Waiting for level targets</Text>
            </View>
          </View>
          <View style={s.referenceSectionTabs}>
            <TouchableOpacity onPress={() => setActiveSection('Privileges')} style={[s.referenceSectionTab, activeSection === 'Privileges' && s.referenceSectionTabActive]}><Text style={s.referenceSectionText}>Privileges</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveSection('Ring Gallery')} style={[s.referenceSectionTab, activeSection === 'Ring Gallery' && s.referenceSectionTabActive]}><Text style={s.referenceSectionText}>Ring Gallery</Text></TouchableOpacity>
          </View>
          {activeSection === 'Privileges' ? renderLevel() : renderInlineRingGallery()}
        </View>
      </View>
            <Modal visible={showIntro} transparent animationType="fade" onRequestClose={() => setShowIntro(false)}>
        <View style={s.overlay}><View style={s.modalCard}>
          <Text style={s.modalTitle}>CP Introduction</Text>
          <ScrollView style={{ maxHeight: 390 }}>
            <Text style={s.modalText}>Level-exclusive gifts</Text>
            <Text style={s.modalText}>Each CP level has corresponding exclusive gifts and benefits. As CP level increases, tier-exclusive gifts are gradually unlocked. Gifts at each level can also unlock medals and collectibles that record relationship advancement.</Text>
            <Text style={s.modalText}>Max Level Celebration Event</Text>
            <Text style={s.modalText}>A CP pair receives one celebration opportunity on first reaching the maximum level. The celebration must be scheduled within 30 days after reaching maximum level.</Text>
            <Text style={s.modalText}>Celebration privileges</Text>
            <Text style={s.modalText}>During the celebration period, both CPs receive limited-time exclusive benefits, including celebration outfits and decorations, exclusive gifts, a 1.1× intimacy bonus and a commemorative ring. CP relationships cannot be dissolved during the celebration period. Cancelling an official room reservation for personal reasons incurs a 100K coin fee. SVIP and celebration intimacy bonuses are either/or, not cumulative.</Text>
            <Text style={s.modalText}>30 Day Rank Retention Card</Text>
            <Text style={s.modalText}>After reaching the specified level, the system sends a retention card to both parties' backpacks. Using it keeps the CP level at the current level for 30 days after the current expiration date. The card is valid for 15 days from issue.</Text>
            <Text style={s.modalText}>How to bind the CP relationship</Text>
            <Text style={s.modalText}>Each user can bind only one CP. Invite a friend; when they agree, you immediately become CP. If they refuse, the coins spent initiating the invitation are returned. If there is no response within 24 hours, the invitation becomes invalid. The invitation can be cancelled before binding succeeds.</Text>
            <Text style={s.modalText}>Unbinding</Text>
            <Text style={s.modalText}>If the other party does not deal with the invitation within 24 hours, it is automatically unbound. Once a CP relationship is unbound, it cannot be restored; CP intimacy is cleared and shared CP titles, rings and privileges disappear.</Text>
            <Text style={s.modalText}>How to get CP value</Text>
            <Text style={s.modalText}>Send gifts or rings to your CP. Gift value of 2 coins equals 1 CP value. CP value is issued after the gift is sent, and both CP parties share the same CP value.</Text>
            <Text style={s.modalText}>CP level rules</Text>
            <Text style={s.modalText}>When the CP level expires, it is re-evaluated according to the current CP value. If the conditions are met, the original level remains; otherwise, the level is downgraded. Once unbound, all CP privileges obtained disappear and cannot be restored.</Text>
          </ScrollView>
          {pinkButton('OK', () => setShowIntro(false))}
        </View></View>
      </Modal>
      <Modal visible={showPrivileges} transparent animationType="fade" onRequestClose={() => setShowPrivileges(false)}>
        <View style={s.overlay}><View style={s.modalCard}>
          <Text style={s.modalTitle}>CP privileges</Text>
          <Text style={s.modalText}>{currentLevel.title}</Text>
          {currentLevel.rewards.map(x => <Text key={x} style={s.modalText}>♥  {x}</Text>)}
          {pinkButton('OK', () => setShowPrivileges(false))}
        </View></View>
      </Modal>
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  screen:{flex:1,backgroundColor:'#FFEAF6'},
  fullScreenBackground:{flex:1,width:'100%',height:'100%',alignSelf:'stretch',backgroundColor:'#FFEAF6'},
  fullScreenBackgroundImage:{width:'100%',height:'100%',resizeMode:'cover'},
  header:{height:50,backgroundColor:'#FFF5FB',alignItems:'center',justifyContent:'center',flexDirection:'row',borderBottomWidth:1,borderBottomColor:'#F9C7E4'},
  back:{position:'absolute',left:12,padding:6},backText:{fontSize:28,color:'#4A263B',lineHeight:30},
  headerTitle:{fontSize:17,fontWeight:'800',color:'#402136'},help:{position:'absolute',right:15,fontSize:20,color:'#A43A79'},
  hero:{height:238,marginHorizontal:0,marginTop:0,borderRadius:0,overflow:'hidden',borderWidth:0,borderColor:'#F7A8D4'},
  animation:{position:'absolute',width:'100%',height:'100%',backgroundColor:'transparent'},
  profilePair:{position:'absolute',top:80,left:18,right:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  person:{alignItems:'center',width:90},avatarLarge:{width:52,height:52,borderRadius:26,borderWidth:2,borderColor:'#FFF'},avatarEmoji:{width:52,height:52,borderRadius:26,backgroundColor:'#F7C9E5',textAlign:'center',textAlignVertical:'center',fontSize:29,overflow:'hidden'},
  personName:{fontSize:11,fontWeight:'800',color:'#8E2D68',marginTop:4},question:{fontSize:26,color:'#C63C8C',fontWeight:'900',marginTop:-20},
  pills:{position:'absolute',top:300,left:8,right:8,flexDirection:'row',justifyContent:'space-around'},cpValueBadge:{position:'absolute',right:12,top:15,minWidth:74,height:38,borderRadius:22,backgroundColor:'#F05BAF',borderWidth:2,borderColor:'#FFE8F5',alignItems:'center',justifyContent:'center'},cpValueText:{color:'#FFF',fontSize:16,fontWeight:'900'},
  bindStage:{position:'absolute',top:375,left:0,right:0,alignItems:'center'},stageHint:{fontSize:10,color:'#B74787',fontWeight:'800',marginTop:3},
  invitePrompt:{marginHorizontal:12,marginTop:8,minHeight:250,borderRadius:14,borderWidth:4,borderColor:'#FFF',backgroundColor:'#F28BE2',padding:24,justifyContent:'center'},inviteHelp:{position:'absolute',right:-5,top:-14,width:34,height:34,borderRadius:17,backgroundColor:'#D94AB4',borderWidth:3,borderColor:'#FFF',alignItems:'center',justifyContent:'center',zIndex:3},inviteHelpText:{color:'#FFF',fontWeight:'900',fontSize:20},invitePromptText:{fontSize:17,color:'#FFF',lineHeight:26,fontWeight:'600'},invitePromptLink:{color:'#A72578',fontWeight:'900'},
  pill:{backgroundColor:'#E948A6',borderRadius:18,paddingHorizontal:12,paddingVertical:8,borderWidth:1,borderColor:'#FFF1FA'},pillText:{color:'#FFF',fontSize:11,fontWeight:'900'},
  inviteCard:{marginHorizontal:9,marginTop:10,backgroundColor:'#F49AD0',borderRadius:10,borderWidth:2,borderColor:'#FFF',padding:13,minHeight:105},
  inviteTitle:{color:'#FFF',fontWeight:'900',fontSize:12},inviteCopy:{color:'#FFF5FB',fontSize:11,marginTop:6,marginBottom:9},
  button:{backgroundColor:'#F344A6',borderRadius:22,alignItems:'center',justifyContent:'center',paddingVertical:10,paddingHorizontal:20,borderWidth:2,borderColor:'#FFB9E0',shadowColor:'#D53A91',shadowOpacity:.2,shadowRadius:4,elevation:2},
  buttonText:{color:'#FFF',fontWeight:'900',fontSize:13},
  bottomAction:{paddingHorizontal:24,paddingVertical:9,backgroundColor:'#FFD5EC',borderTopWidth:1,borderColor:'#F4ACD3'},
  ringBoxButton:{marginHorizontal:24,marginTop:16,marginBottom:8,height:54,borderRadius:28,borderWidth:3,borderColor:'#FFE7A6',backgroundColor:'#F34BAF',alignItems:'center',justifyContent:'center',shadowColor:'#C62E88',shadowOpacity:.28,shadowRadius:7,elevation:4},ringBoxText:{color:'#FFF4B7',fontSize:19,fontWeight:'900',textShadowColor:'#A92D78',textShadowRadius:4},ringBoxArrow:{position:'absolute',right:22,color:'#FFF',fontSize:28,fontWeight:'900'},
  levelCard:{flex:1,minHeight:0,marginHorizontal:8,marginTop:2,marginBottom:3,backgroundColor:'#F7B5DF',borderRadius:12,borderWidth:1.5,borderColor:'#F18BD7',paddingHorizontal:6,paddingTop:2,paddingBottom:6,overflow:'hidden'},
  sectionTitle:{fontSize:15,fontWeight:'900',color:'#8C285F',textAlign:'center',marginBottom:8},
  levelAnimationFrame:{height:690,marginBottom:9,borderRadius:12,overflow:'hidden',borderWidth:1,borderColor:'#FFF'},privilegeOverlay:{position:'absolute',left:'18%',right:'18%',bottom:151,height:54,backgroundColor:'transparent'},levelAnimation:{flex:1,backgroundColor:'transparent'},levelPrev:{position:'absolute',left:8,top:210,width:46,height:46,borderRadius:23,backgroundColor:'#e94cae',borderWidth:2,borderColor:'#fff',alignItems:'center',justifyContent:'center'},levelNext:{position:'absolute',right:8,top:210,width:46,height:46,borderRadius:23,backgroundColor:'#e94cae',borderWidth:2,borderColor:'#fff',alignItems:'center',justifyContent:'center'},levelArrow:{fontSize:36,color:'#fff',lineHeight:40},
  levelHero:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#F9B6DE',borderRadius:12,padding:8},
  arrow:{fontSize:34,color:'#FFF',paddingHorizontal:8},levelMedal:{fontSize:62},levelTitle:{fontSize:15,fontWeight:'900',color:'#FFF',backgroundColor:'#EC58B0',paddingHorizontal:16,paddingVertical:6,borderRadius:15},
  privilegeLink:{alignSelf:'center',marginVertical:10,backgroundColor:'#E95AAE',borderRadius:16,paddingHorizontal:17,paddingVertical:6},privilegeText:{color:'#FFF',fontSize:11,fontWeight:'900'},
  rewardGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'flex-start'},rewardItem:{width:'33.333%',alignItems:'center',paddingVertical:8},rewardIcon:{width:88,height:88,backgroundColor:'#B64AE4',borderRadius:12,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#F9B6DE'},rewardLabel:{fontSize:13,color:'#FFF',fontWeight:'700',textAlign:'center',marginTop:4,minHeight:22},
  overlay:{flex:1,backgroundColor:'rgba(68,19,48,.48)',justifyContent:'center',padding:18},modalCard:{backgroundColor:'#FFF0F8',borderRadius:18,padding:17,borderWidth:2,borderColor:'#F08BC5',maxHeight:'82%'},modalTitle:{fontSize:18,fontWeight:'900',color:'#9A2B69',textAlign:'center',marginBottom:12},modalText:{fontSize:12,color:'#75425D',lineHeight:19,marginBottom:7},
  search:{margin:12,backgroundColor:'#FFF',borderRadius:20,flexDirection:'row',alignItems:'center',paddingHorizontal:14},searchInput:{flex:1,height:40,color:'#47273A',fontSize:13},
  contactRow:{flexDirection:'row',alignItems:'center',padding:12,borderBottomWidth:1,borderColor:'#F5CFE2',backgroundColor:'#FFF'},avatar:{width:42,height:42,borderRadius:21,backgroundColor:'#F8D9EB',alignItems:'center',justifyContent:'center',marginRight:11},contactName:{fontSize:13,fontWeight:'800',color:'#47273A'},contactId:{fontSize:10,color:'#9A7A8C',marginTop:3},empty:{textAlign:'center',color:'#9C6B85',padding:25,fontSize:12},
  ringPreviewButton:{paddingVertical:8,paddingHorizontal:14,backgroundColor:'#FFE0F1',borderRadius:18,marginVertical:8},
  storeTabs:{flexDirection:'row',marginHorizontal:14,marginTop:12,marginBottom:4,padding:4,borderRadius:22,backgroundColor:'#F8D0E7',borderWidth:1,borderColor:'#F0A8CF'},
  storeTab:{flex:1,minHeight:36,alignItems:'center',justifyContent:'center',borderRadius:18,paddingHorizontal:12},
  storeTabActive:{backgroundColor:'#E948A6',borderWidth:1,borderColor:'#FFF'},
  storeTabText:{fontSize:12,fontWeight:'800',color:'#A34A79'},
  storeTabTextActive:{color:'#FFF'},
  requestRow:{paddingVertical:8,borderTopWidth:1,borderColor:'#F8C6E1'},requestName:{fontSize:12,color:'#7A3158',fontWeight:'800'},requestActions:{flexDirection:'row',gap:8,marginTop:8},acceptButton:{backgroundColor:'#E948A6',paddingVertical:7,paddingHorizontal:16,borderRadius:16},declineButton:{backgroundColor:'#C18AA7',paddingVertical:7,paddingHorizontal:16,borderRadius:16},requestActionText:{color:'#FFF',fontWeight:'900',fontSize:11},
  bindCard:{margin:14,backgroundColor:'#FFF5FB',borderRadius:15,padding:16,borderWidth:1,borderColor:'#F6B8D9',alignItems:'center'},bindHeart:{fontSize:62,marginBottom:10},contactSelected:{alignItems:'center',padding:12},ringPreview:{fontSize:17,color:'#9A2B69',marginVertical:14,fontWeight:'800'},ringGrid:{padding:12,flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'},ringTile:{width:'48%',backgroundColor:'#FFF',borderRadius:13,borderWidth:1,borderColor:'#F4B9D8',padding:15,alignItems:'center',marginBottom:10},ringSelected:{borderWidth:2,borderColor:PINK},ringIcon:{fontSize:46},ringPrice:{fontSize:10,color:'#C65A97',marginTop:5},ringDetails:{fontSize:11,color:'#E948A6',fontWeight:'800',marginTop:8},
  cpLoading:{flex:1,alignItems:'center',justifyContent:'center',gap:10},cpLoadingText:{color:'#FFFFFF',fontSize:12,fontWeight:'800'},
  publicCpLayout:{flex:1},publicCpOverview:{flex:1},publicCpOverviewContent:{flexGrow:1,justifyContent:'center',paddingHorizontal:12,paddingVertical:12},
  publicCpHero:{minHeight:190,borderRadius:20,paddingHorizontal:10,paddingVertical:12,backgroundColor:'rgba(45,15,48,0.66)',borderWidth:1.5,borderColor:'#F9D58C',flexDirection:'row',alignItems:'center',justifyContent:'space-between',shadowColor:'#FF62C7',shadowOpacity:.25,shadowRadius:12,elevation:7},
  publicCpPerson:{width:'29%',alignItems:'center',justifyContent:'center'},publicCpAvatarFrame:{width:76,height:76,borderRadius:38,padding:2,backgroundColor:'#F7C9E5',borderWidth:2.5,borderColor:'#FFE6A3',alignItems:'center',justifyContent:'center',overflow:'hidden',elevation:6,shadowColor:'#FF5AB8',shadowOpacity:.5,shadowRadius:8},publicCpAvatar:{width:68,height:68,borderRadius:34,alignSelf:'center'},publicCpAvatarFallback:{fontSize:38,color:'#D95AA8'},publicCpName:{maxWidth:'100%',marginTop:8,paddingHorizontal:3,color:'#FFFFFF',fontSize:11,fontWeight:'900',textAlign:'center',textShadowColor:'#9A286D',textShadowRadius:5},
  publicCpCenter:{width:'38%',height:145,alignItems:'center',justifyContent:'center'},publicCpHeart:{width:'100%',height:116,backgroundColor:'transparent'},publicCpDays:{marginTop:-1,paddingHorizontal:9,paddingVertical:4,borderRadius:12,overflow:'hidden',backgroundColor:'rgba(255,91,177,0.88)',borderWidth:1,borderColor:'#FFE8B0',color:'#FFFFFF',fontSize:10,fontWeight:'900',letterSpacing:1,textAlign:'center'},
  publicCpStats:{marginTop:12,marginHorizontal:4,paddingVertical:12,paddingHorizontal:10,borderRadius:15,backgroundColor:'rgba(255,241,249,0.94)',borderWidth:1,borderColor:'#FFE0F0',flexDirection:'row',alignItems:'center',justifyContent:'space-evenly'},publicCpStat:{flex:1,alignItems:'center'},publicCpStatLabel:{fontSize:9,fontWeight:'900',letterSpacing:1,color:'#A34A79'},publicCpStatValue:{marginTop:4,fontSize:17,fontWeight:'900',color:'#7B2458'},publicCpStatDivider:{width:1,height:30,backgroundColor:'#E8A9CD'},
  cpUnavailable:{flex:1,alignItems:'center',justifyContent:'center',padding:28},cpUnavailableIcon:{fontSize:62,color:'#FFFFFF'},cpUnavailableTitle:{marginTop:8,fontSize:17,fontWeight:'900',color:'#FFFFFF'},cpUnavailableText:{marginTop:6,fontSize:12,color:'#FFF0FA',textAlign:'center',lineHeight:18},
  cpTopbar:{height:48,backgroundColor:'#EBA6D8',flexDirection:'row',alignItems:'center',justifyContent:'center',borderBottomWidth:1,borderColor:'#F8D8EE'},
  cpSpaceBack:{position:'absolute',left:9,top:5,width:38,height:38,alignItems:'center',justifyContent:'center'},
  cpSpaceTitle:{fontSize:18,fontWeight:'900',color:'#FFFFFF',textShadowColor:'#A64A91',textShadowRadius:3},
  cpTopTab:{height:36,minWidth:72,alignItems:'center',justifyContent:'center'},
  cpTopTabActive:{height:36,minWidth:72,alignItems:'center',justifyContent:'center',borderBottomWidth:3,borderColor:'#FFFFFF'},
  cpTopTabText:{fontSize:16,fontWeight:'800',color:'#FFF0FA'},
  cpTopTabActiveText:{fontSize:17,fontWeight:'900',color:'#FFFFFF'},
  rulesButton:{position:'absolute',right:12,top:8,paddingHorizontal:12,paddingVertical:5,borderRadius:15,backgroundColor:'#FF9CBE',borderWidth:1,borderColor:'#FFE7F4'},
  rulesButtonText:{fontSize:11,fontWeight:'900',color:'#FFFFFF'},
  announcementRibbon:{position:'absolute',top:7,left:10,right:10,height:31,borderRadius:18,backgroundColor:'#F04435',borderWidth:2,borderColor:'#FFD46A',justifyContent:'center',paddingHorizontal:12,elevation:4},
  announcementText:{fontSize:10,fontWeight:'900',color:'#FFF8C7',textAlign:'center'},
  referenceProfileRow:{position:'absolute',top:64,left:14,right:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  referencePerson:{width:66,alignItems:'center'},
  referenceAvatar:{width:48,height:48,borderRadius:24,borderWidth:2,borderColor:'#FFFFFF'},
  referenceAvatarFallback:{width:48,height:48,borderRadius:24,overflow:'hidden',textAlign:'center',textAlignVertical:'center',fontSize:27,color:'#FFFFFF',backgroundColor:'#E87CC8',borderWidth:2,borderColor:'#FFFFFF'},
  referencePersonName:{fontSize:9,fontWeight:'900',color:'#FFFFFF',textShadowColor:'#9B4E9C',textShadowRadius:3,marginTop:3,maxWidth:68},
  referenceHeart:{position:'absolute',left:'41%',top:0,width:58,height:55,alignItems:'center',justifyContent:'center'},
  referenceHeartText:{fontSize:52,color:'#FF5DBA',textShadowColor:'#FFFFFF',textShadowRadius:8},
  referenceInviteCircle:{position:'absolute',right:'13%',top:0,width:43,height:43,borderRadius:22,backgroundColor:'#F34DB8',borderWidth:2,borderColor:'#FFFFFF',alignItems:'center',justifyContent:'center',elevation:4},
  referencePlus:{fontSize:32,color:'#FFFFFF',lineHeight:34,fontWeight:'300'},
  referenceInviteCaption:{position:'absolute',top:126,left:0,right:0,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:7},
  referenceInviteText:{fontSize:10,color:'#FFFFFF',fontWeight:'900',textShadowColor:'#A74391',textShadowRadius:3},
  referenceInviteAction:{fontSize:10,color:'#FFFFFF',fontWeight:'900',backgroundColor:'#EC4AB0',paddingHorizontal:10,paddingVertical:4,borderRadius:12,overflow:'hidden'},
  cpValueRibbon:{position:'absolute',right:12,bottom:8,paddingHorizontal:10,paddingVertical:4,borderRadius:14,backgroundColor:'#EF4BAF',borderWidth:1,borderColor:'#FFFFFF'},
  cpValueRibbonText:{fontSize:10,fontWeight:'900',color:'#FFFFFF'},
  cpBackground:{width:'100%',minHeight:190,justifyContent:'flex-start',overflow:'visible',paddingBottom:18},
  cpSpaceBanner:{height:170,width:'100%',marginHorizontal:0,marginTop:8,position:'relative',overflow:'hidden',borderWidth:2,borderColor:'#F8D88A',borderRadius:16,backgroundColor:'#28162D',elevation:8,shadowColor:'#F05AB8',shadowOpacity:.32,shadowRadius:10,shadowOffset:{width:0,height:3}},
  cpSpaceArtwork:{width:'100%',height:'100%',position:'absolute'},
  cpSpaceHeartOverlay:{position:'absolute',left:'27%',right:'27%',top:'27%',height:64,backgroundColor:'transparent'},
  cpSpaceAvatarLeft:{position:'absolute',left:'16%',top:'30%',width:58,height:58,alignItems:'center',justifyContent:'center',borderRadius:29,backgroundColor:'rgba(255,220,242,0.28)',borderWidth:2,borderColor:'#FFE9A8',elevation:8,shadowColor:'#FF70C8',shadowOpacity:.55,shadowRadius:7},
  cpSpaceAvatarRight:{position:'absolute',right:'16%',top:'30%',width:58,height:58,alignItems:'center',justifyContent:'center',borderRadius:29,backgroundColor:'rgba(255,220,242,0.28)',borderWidth:2,borderColor:'#FFE9A8',elevation:8,shadowColor:'#FF70C8',shadowOpacity:.55,shadowRadius:7},
  cpSpaceAvatarRing:{width:54,height:54,borderRadius:27,borderWidth:2,borderColor:'#FFF',backgroundColor:'#F7C9E5',overflow:'hidden',alignItems:'center',justifyContent:'center',elevation:3},
  cpSpaceAvatar:{width:'100%',height:'100%',borderRadius:27},
  cpSpaceAvatarFallback:{fontSize:28,color:'#D95AA8'},
  cpSpaceInviteOverlay:{position:'absolute',right:'16%',top:'30%',width:58,height:58,borderRadius:29,backgroundColor:'#F7C9E5',borderWidth:2,borderColor:'#FFF',alignItems:'center',justifyContent:'center'},
  cpSpaceInviteText:{fontSize:32,color:'#D95AA8',fontWeight:'700'},
  cpSpaceNames:{position:'absolute',left:4,right:4,bottom:5,flexDirection:'row',justifyContent:'space-around',alignItems:'center'},
  cpSpaceName:{width:'42%',textAlign:'center',fontSize:10,fontWeight:'900',color:'#FFF',textShadowColor:'#8D2869',textShadowRadius:4,backgroundColor:'rgba(75,20,64,0.62)',paddingHorizontal:8,paddingVertical:4,borderRadius:12,overflow:'hidden',borderWidth:1,borderColor:'rgba(255,231,168,0.85)'},
  cpPartnerRow:{height:124,marginHorizontal:26,marginTop:10,marginBottom:0,flexDirection:'row',alignItems:'center',justifyContent:'space-between',transform:[{translateY:8}]},
  cpPartnerItem:{width:92,alignItems:'center',justifyContent:'center'},
  cpCenterHeart:{width:94,height:100,alignItems:'center',justifyContent:'center'},
  cpCenterHeartWeb:{width:94,height:100,backgroundColor:'transparent'},
  cpAvatarCircle:{width:76,height:76,borderRadius:38,backgroundColor:'#FFFFFF',borderWidth:3,borderColor:'#FFFFFF',alignItems:'center',justifyContent:'center',overflow:'hidden',elevation:4,shadowColor:'#9B4E86',shadowOpacity:.22,shadowRadius:5},
  cpAvatarImage:{width:'100%',height:'100%',borderRadius:38},
  cpAvatarFallback:{fontSize:36,color:'#D95AA8'},
  cpPartnerName:{maxWidth:110,marginTop:5,fontSize:12,fontWeight:'900',color:'#FFFFFF',textShadowColor:'#9B4E9C',textShadowRadius:4},
  cpPartnerId:{marginTop:2,fontSize:9,fontWeight:'800',color:'#FFF7FC',textShadowColor:'#9B4E9C',textShadowRadius:3},
  cpRelationshipMeta:{alignSelf:'center',marginTop:-2,marginBottom:4,paddingHorizontal:8,paddingVertical:2,borderRadius:10,backgroundColor:'rgba(111,42,91,0.28)'},
  cpRelationshipMetaText:{fontSize:9,fontWeight:'700',color:'#FFFFFF',textAlign:'center',textShadowColor:'#7A3268',textShadowRadius:2},
  cpInviteItem:{width:92,alignItems:'center',justifyContent:'center'},
  cpInviteCircle:{width:76,height:76,borderRadius:38,backgroundColor:'#F34DB8',borderWidth:3,borderColor:'#FFFFFF',alignItems:'center',justifyContent:'center',elevation:5,shadowColor:'#A92D78',shadowOpacity:.3,shadowRadius:6},
  cpInvitePlus:{fontSize:43,color:'#FFFFFF',fontWeight:'300',lineHeight:49},
  cpInviteName:{marginTop:5,fontSize:12,fontWeight:'900',color:'#FFFFFF',textShadowColor:'#9B4E9C',textShadowRadius:4},
  referenceBottomPanel:{height:'48%',minHeight:260,backgroundColor:'transparent',borderTopWidth:0,borderColor:'transparent',paddingTop:3,overflow:'hidden'},
  cpProgressStrip:{height:48,width:'100%',marginHorizontal:0,marginTop:1,marginBottom:2,flexDirection:'row',alignItems:'center',backgroundColor:'transparent'},
  cpCountdownBlock:{width:88,justifyContent:'center',paddingRight:5,backgroundColor:'transparent',borderRightWidth:1,borderRightColor:'rgba(204,85,157,0.35)'},
  cpProgressEyebrow:{fontSize:6,fontWeight:'900',letterSpacing:0.35,color:'#A13B7A'},
  cpCountdownValues:{flexDirection:'row',alignItems:'center',marginTop:1},
  cpCountdownUnit:{flexDirection:'row',alignItems:'baseline'},
  cpCountdownNumber:{fontSize:9,fontWeight:'900',color:'#762451',fontVariant:['tabular-nums']},
  cpCountdownLabel:{fontSize:6,fontWeight:'800',color:'#A13B7A',marginLeft:1},
  cpCountdownColon:{fontSize:8,fontWeight:'900',color:'#C65A9C',marginHorizontal:0.5},
  cpProgressDetails:{flex:1,minWidth:0,paddingLeft:8,justifyContent:'center',backgroundColor:'transparent'},
  cpProgressTopLine:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  cpProgressTotal:{fontSize:10,fontWeight:'900',color:'#762451'},
  cpProgressTrack:{width:'100%',height:5,marginTop:4,borderRadius:5,backgroundColor:'transparent',borderWidth:0,borderColor:'transparent',justifyContent:'center'},
  cpProgressPointer:{position:'absolute',left:0,width:9,height:9,borderRadius:5,backgroundColor:'#E93D9C',borderWidth:1.5,borderColor:'#FFFFFF',elevation:2},
  cpPointsRemaining:{fontSize:7,fontWeight:'800',color:'#A13B7A',marginTop:3},
  referenceSectionTabs:{marginHorizontal:9,marginTop:2,marginBottom:3,height:34,borderRadius:22,backgroundColor:'#F7B5DF',flexDirection:'row',padding:3,borderWidth:1,borderColor:'#FFFFFF'},
  referenceSectionTab:{flex:1,borderRadius:19,alignItems:'center',justifyContent:'center'},
  referenceSectionTabActive:{backgroundColor:'#F34AA8',borderWidth:1,borderColor:'#FFDAEF'},
  referenceSectionText:{fontSize:12,fontWeight:'900',color:'#FFFFFF'},
  referenceBindHint:{marginHorizontal:14,marginBottom:7,alignItems:'center',paddingVertical:8,borderRadius:15,backgroundColor:'#F5A6D7'},
  referenceBindHintText:{fontSize:11,fontWeight:'900',color:'#FFFFFF'},
  referenceUnbind:{alignItems:'center',paddingVertical:7},
  levelSelector:{paddingHorizontal:5,paddingTop:0,paddingBottom:0,alignItems:'center',gap:2,height:66,flexGrow:0},
  levelTab:{width:58,height:62,alignItems:'center',justifyContent:'center',borderRadius:7,backgroundColor:'transparent',borderWidth:1,borderColor:'transparent',paddingTop:2},
  levelTabActive:{backgroundColor:'#302039',borderColor:'#FFD1F0',borderWidth:2,elevation:5},
   levelTabDimmed:{opacity:0.32},
   levelTabLocked:{opacity:0.22},
   levelRewardsViewport:{flex:1,minHeight:0,width:'100%',overflow:'hidden',borderRadius:8},
   levelRewardsWebView:{flex:1,minHeight:0,width:'100%',backgroundColor:'transparent'},
  levelTabMedalWeb:{width:42,height:42,backgroundColor:'transparent'},
  levelTabLabel:{fontSize:19,color:'#9B929F',fontWeight:'700',marginTop:0},
  levelTabLabelActive:{color:'#FF16B1',fontWeight:'900'},
  levelTabUnderline:{width:10,height:4,borderRadius:3,backgroundColor:'#FF16B1',marginTop:3},
  referenceRewardGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:5},
  referenceRewardCard:{width:'32%',height:72,alignItems:'center',justifyContent:'center',backgroundColor:'#E975D1',borderRadius:6,borderWidth:2,borderColor:'#FFFFFF',paddingVertical:3},
  referenceRewardArt:{height:43,width:'100%',alignItems:'center',justifyContent:'center'},
  referenceRewardEmoji:{fontSize:29,textShadowColor:'#9C3A8B',textShadowRadius:4},
  referenceRewardLabel:{fontSize:9,fontWeight:'800',color:'#FFFFFF',textAlign:'center',lineHeight:11},
  selectedLevelMedalWeb:{width:42,height:42,backgroundColor:'transparent'},
  inlineRingPanel:{flex:1,marginHorizontal:8,marginTop:2,marginBottom:2,minHeight:0,backgroundColor:'#F7B5DF',borderRadius:8,borderWidth:2,borderColor:'#E7B9D8',justifyContent:'center',padding:10},
  inlineRingEmpty:{flex:1,minHeight:245,alignItems:'center',justifyContent:'center'},
  inlineRingEmptyIcon:{fontSize:48,color:'#D9E6EF',opacity:.9,marginBottom:12},
  inlineRingEmptyText:{fontSize:13,color:'#F45AB5',fontWeight:'800'},
  inlineRingGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'},
  inlineRingTile:{width:'48%',marginBottom:9,padding:12,alignItems:'center',borderRadius:9,backgroundColor:'#E975D1',borderWidth:2,borderColor:'#FFFFFF'},
  inlineRingIcon:{fontSize:38},
  inlineRingName:{fontSize:11,color:'#FFFFFF',fontWeight:'900',textAlign:'center'},
  inlineRingPrice:{fontSize:10,color:'#FFF4D4',marginTop:4}
});
