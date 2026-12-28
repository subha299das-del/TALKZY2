import React, { useMemo } from 'react';
import { Image } from 'react-native';
import { WebView } from 'react-native-webview';

const LEVELS = [
  { name:'SVIP 1', color:'#AEB8C2', dark:'#27323D', edge:'#DCE4EA', accent:'#F0F4F7' },
  { name:'SVIP 2', color:'#E34A55', dark:'#42151D', edge:'#FF9299', accent:'#FFE0E2' },
  { name:'SVIP 3', color:'#A8754D', dark:'#38251B', edge:'#D8A77C', accent:'#F3D5B6' },
  { name:'SVIP 4', color:'#398FE0', dark:'#102B4A', edge:'#83C2FF', accent:'#D9EEFF' },
  { name:'SVIP 5', color:'#8C2444', dark:'#35101F', edge:'#D86B8D', accent:'#F4D0DC' },
  { name:'SVIP 6', color:'#D6A52D', dark:'#3C2B0B', edge:'#FFE08A', accent:'#FFF0BF' },
  { name:'SVIP 7', color:'#8A55D6', dark:'#28143F', edge:'#C5A0FF', accent:'#E9DCFF' },
];
const LOGOS = [
  require('./assets/svip 1 logo.png'), require('./assets/svip 2 logo.png'),
  require('./assets/svip 3 logo.png'), require('./assets/svip 4 logo.png'),
  require('./assets/svip 5 logo.png'), require('./assets/svip 6 logo.png'),
  require('./assets/svip 7 logo.png'),
];
const ICONS = [
  require('./assets/svip 1 icon.png'), require('./assets/svip 2 icon.png'),
  require('./assets/svip 3 icon.png'), require('./assets/svip 4 icon.png'),
  require('./assets/svip 5 icon.png'), require('./assets/svip 6 icon.png'),
  require('./assets/svip 7 icon.png'),
];
const RULE_ROWS = [
  ['SVIP1',50000,null],['SVIP2',300000,null],['SVIP3',1300000,800000],
  ['SVIP4',5300000,3200000],['SVIP5',15300000,7000000],
  ['SVIP6',40300000,17500000],['SVIP7',90300000,30000000],
];
const fmt = value => value == null ? '—' : Number(value).toLocaleString('en-IN');

export default function HtmlSVIPScreen({ onClose, profile }) {
  const payload = useMemo(() => ({
    levels: LEVELS,
    logos: LOGOS.map(item => Image.resolveAssetSource(item)?.uri || ''),
    icons: ICONS.map(item => Image.resolveAssetSource(item)?.uri || ''),
    background: Image.resolveAssetSource(require('./assets/svip background dp 1.png'))?.uri || '',
    points: Number(profile?.svip_points ?? profile?.svipPoints ?? 0) || 0,
    rules: RULE_ROWS.map(row => [row[0], fmt(row[1]), fmt(row[2])]),
  }), [profile?.svip_points, profile?.svipPoints]);
  const data = JSON.stringify(payload).replace(/</g, '\\u003c');
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Arial,sans-serif;color:#fff;background:#100d18}body{background:#100d18 url('${payload.background}') center/cover fixed}
button{font:inherit;border:0;cursor:pointer}.app{height:100dvh;display:flex;flex-direction:column;background:linear-gradient(180deg,#09070a55,#100b1dcc)}.top{height:52px;flex-shrink:0;display:flex;align-items:center;justify-content:space-between;padding:0 12px;border-bottom:1px solid #ffffff28}.back{width:42px;background:transparent;color:#fff;font-size:32px;text-align:left}.headlogo{width:116px;height:38px;object-fit:contain}.rules{border:1px solid var(--edge);border-radius:15px;padding:7px 11px;background:#08070b66;color:var(--accent);font-size:10px;font-weight:900;letter-spacing:1px}
main{flex:1;overflow:auto;overscroll-behavior:contain;padding-bottom:10px}.rail{height:86px;display:flex;align-items:center;gap:7px;padding:0 10px;overflow-x:auto;scrollbar-width:none}.tab{position:relative;flex:0 0 70px;height:72px;background:transparent;border:1px solid transparent;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}.tab img{width:40px;height:40px;object-fit:contain}.tab span{font-size:10px;font-weight:900;color:#b8b3c1;white-space:nowrap}.tab.active{border-color:var(--edge);background:color-mix(in srgb,var(--color) 16%,transparent)}.tab.active span{color:var(--accent)}.tab.active:after{content:'';position:absolute;bottom:0;width:34px;height:3px;border-radius:3px;background:var(--edge)}
.hero{height:min(42vh,340px);min-height:230px;position:relative;display:flex;align-items:flex-end;justify-content:center;margin-top:8px}.heroArt{position:absolute;bottom:36px;width:min(70vw,270px);height:min(70vw,270px);object-fit:contain;animation:float 3s ease-in-out infinite;filter:drop-shadow(0 0 22px var(--edge))}.heroArt:after{content:''}.hero:after{content:'';position:absolute;bottom:40px;width:min(70vw,270px);height:min(70vw,270px);pointer-events:none;background:linear-gradient(110deg,transparent 38%,#ffffffaa 49%,#fff0d888 52%,transparent 64%);background-size:220% 100%;background-position:-120% 0;animation:shine 3s ease-in-out infinite;mask-image:var(--mask);-webkit-mask-image:var(--mask);mask-size:contain;-webkit-mask-size:contain;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat;mask-position:center;-webkit-mask-position:center}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}@keyframes shine{0%,25%{background-position:-120% 0}70%,100%{background-position:130% 0}}
.cards{margin:22px 12px 10px;padding:12px;border:1px solid var(--edge);border-radius:15px;background:var(--dark);display:flex;gap:8px}.identity{flex:1;min-height:86px;border:1px solid color-mix(in srgb,var(--edge) 65%,transparent);border-radius:11px;background:color-mix(in srgb,var(--color) 12%,transparent);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}.identity img{width:90px;height:50px;object-fit:contain}.identity.medal img{width:50px;height:50px}.identity b{font-size:12px;color:var(--accent);letter-spacing:.5px}
.bottom{min-height:72px;flex-shrink:0;border-top:1px solid var(--edge);display:flex;align-items:center;padding:8px 16px;gap:12px;background:#09070a55}.points{flex:1}.caption{font-size:9px;letter-spacing:1.5px;font-weight:900;color:var(--edge)}.value{font-size:18px;font-weight:900;color:var(--accent);margin-top:3px}.pointer{margin:4px 0 0 20px;width:30px;height:9px;border-top:3px solid #ffd400}.recharge{min-width:124px;border:1px solid var(--edge);border-radius:22px;padding:12px 16px;background:var(--color);color:#171018;font-size:12px;font-weight:900;letter-spacing:1px}
.overlay{position:fixed;inset:0;background:#05030fc9;display:none;align-items:center;justify-content:center;padding:24px;z-index:5}.overlay.show{display:flex}.modal{width:100%;max-width:340px;min-height:280px;border-radius:22px;padding:16px;background:#54218f;border:1.5px solid #c9a4ff;display:flex;flex-direction:column}.modalhead{text-align:center;font-weight:900;letter-spacing:1.5px;position:relative}.close{position:absolute;right:0;top:-9px;background:transparent;color:#fff;font-size:28px}.modalbody{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px}.modalbody img{width:220px;height:130px;object-fit:contain}.modalbody img.medal{width:170px;height:170px}.modalbody strong{font-size:13px;color:#f4e8ff;letter-spacing:1px}
.rulesPage{display:none;position:absolute;inset:0;background:#f7f6f8;color:#25232b;z-index:8;flex-direction:column}.rulesPage.show{display:flex}.rulesHead{height:50px;flex-shrink:0;background:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 12px;border-bottom:1px solid #e8e5ea}.rulesHead button{background:none;font-size:30px;color:#222}.rulesHead b{font-size:15px}.rulesContent{overflow:auto;padding:12px 12px 30px}.rulesContent h3{font-size:14px;margin:14px 0 8px}.rulesContent p{font-size:12px;line-height:19px;color:#45414b;margin:0 0 10px}.tableWrap{overflow-x:auto;margin-bottom:6px}.ruleTable{border-collapse:collapse;background:#4a2b00;color:#fff0c5;min-width:378px;width:100%;font-size:10px}.ruleTable th,.ruleTable td{padding:9px 5px;border:1px solid #a77b32;text-align:center}.ruleTable th{background:#3c2200;color:#ffe8a8}
</style></head><body><div class="app" id="app"><div class="top"><button class="back" onclick="send('CLOSE')">‹</button><img class="headlogo" id="headlogo"><button class="rules" onclick="showRules(true)">RULES</button></div><main><div class="rail" id="rail"></div><div class="hero" id="hero"><img class="heroArt" id="heroArt"></div><div class="cards" id="cards"><button class="identity" onclick="showPrivilege('TITLE')"><img id="titleImg"><b>TITLE</b></button><button class="identity medal" onclick="showPrivilege('MEDAL')"><img id="medalImg"><b>MEDAL</b></button></div></main><div class="bottom"><div class="points"><div class="caption">SVIP POINTS</div><div class="value" id="points"></div><div class="pointer"></div></div><button class="recharge" type="button" aria-label="Recharge">RECHARGE</button></div></div><div class="overlay" id="overlay" onclick="if(event.target===this)hidePrivilege()"><div class="modal"><div class="modalhead" id="modalhead">TITLE<button class="close" onclick="hidePrivilege()">×</button></div><div class="modalbody"><img id="modalImg"><strong id="modalLevel"></strong></div></div></div><section class="rulesPage" id="rulesPage"><div class="rulesHead"><button onclick="showRules(false)">‹</button><b>SVIP rules</b><span style="width:38px"></span></div><div class="rulesContent"><h3>1. SVIP level</h3><p>The SVIP level is divided into 7 levels. SVIP level is determined by SVIP points within the validity period of 90 days. SVIP points can be obtained by recharging coins (1$ = 5000 SVIP Point).</p><div class="tableWrap"><table class="ruleTable"><thead><tr><th>SVIP level</th><th>Medal</th><th>Total Upgrade Points</th><th>Maintain Points</th></tr></thead><tbody id="ruleRows"></tbody></table></div><h3>2. SVIP validity</h3><p>Each SVIP level is valid for 90 days. Within 90 days, if your SVIP score meets a higher level, your SVIP level will be upgraded immediately and your SVIP score will be reset to 0.</p><p>If your SVIP level is not upgraded nor eligible for maintaining current level during this period, after the expiration your SVIP level will be reset based on the SVIP points you earned during this period, and your SVIP points will be reset to 0. To maintain your SVIP level, you need to accumulate the SVIP points required to maintain the corresponding SVIP level during this period. Please note that maintain level is only effective for SVIP levels ≤ the highest historical level.</p><h3>3. SVIP points</h3><p>You can earn SVIP points by recharging coins. There is no upper limit on the number of SVIP points you can earn every day. If you refund, all SVIP points earned in this purchase will be deducted.</p><h3>4. SVIP freeze</h3><p>If you do not have enough SVIP scores to deduct for the refund, your SVIP will be frozen until you pay off SVIP scores owed.</p></div></section><script>
const D=${data};let selected=0;let active='';const $=id=>document.getElementById(id);
function send(type){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type}));}
function theme(){return D.levels[selected]}
function paint(){const t=theme();$('app').style.setProperty('--color',t.color);$('app').style.setProperty('--dark',t.dark);$('app').style.setProperty('--edge',t.edge);$('app').style.setProperty('--accent',t.accent);$('headlogo').src=D.logos[selected];$('heroArt').src=D.icons[selected];$('hero').style.setProperty('--mask','url("'+D.icons[selected]+'")');$('titleImg').src=D.logos[selected];$('medalImg').src=D.icons[selected];$('points').textContent=D.points.toLocaleString('en-IN');$('rail').innerHTML=D.levels.map((x,i)=>'<button class="tab '+(i===selected?'active':'')+'" style="--color:'+x.color+';--edge:'+x.edge+';--accent:'+x.accent+'" onclick="selectLevel('+i+')"><img src="'+D.icons[i]+'"><span>'+x.name+'</span></button>').join('');}
function selectLevel(i){selected=i;hidePrivilege();paint()}
function showPrivilege(kind){active=kind;$('modalhead').firstChild.textContent=kind;$('modalImg').src=kind==='TITLE'?D.logos[selected]:D.icons[selected];$('modalImg').className=kind==='MEDAL'?'medal':'';$('modalLevel').textContent=theme().name;$('overlay').classList.add('show')}
function hidePrivilege(){$('overlay').classList.remove('show')}
function showRules(on){$('rulesPage').classList.toggle('show',on);if(on&&!$('ruleRows').children.length){$('ruleRows').innerHTML=D.rules.map((r,i)=>'<tr><td>'+r[0]+'</td><td><img src="'+D.icons[i]+'" style="width:31px;height:31px;object-fit:contain"></td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>').join('')}}
paint();
</script></body></html>`;
  return <WebView
    source={{ html }}
    originWhitelist={['*']}
    javaScriptEnabled
    domStorageEnabled
    allowFileAccess
    allowFileAccessFromFileURLs
    mixedContentMode="always"
    onMessage={event => {
      try { const message = JSON.parse(event.nativeEvent.data || '{}'); if (message.type === 'CLOSE') onClose?.(); } catch (_) {}
    }}
    style={{ flex: 1, backgroundColor: '#100d18' }}
  />;
}
