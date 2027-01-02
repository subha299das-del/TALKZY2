import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { buildWealthBadgeHtml, WEALTH_BADGE_CSS } from './WealthBadge';
import { buildCharmBadgeHtml, CHARM_BADGE_CSS } from './CharmBadge';
import { buildActivityBadgeHtml, ACTIVITY_BADGE_CSS } from './ActivityBadge';

export default function HtmlMeHomeScreen({profile={},avatarUri='',displayName='',personalSignature='',isFounder=false,isCoinSeller=false,onOpenProfile,onOpenSettings,onOpenWallet,onOpenVip,onOpenSvip,onOpenSeller,onOpenItem,onOpenFamily}) {
 const [webViewKey,setWebViewKey]=useState(0);
 const [loadError,setLoadError]=useState(false);
 const html=useMemo(()=>{
  const p=profile||{};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const n=v=>Number(v||0).toLocaleString();
  const avatar=avatarUri||p.avatar_url||'';
  const name=p.display_name||displayName||'TALKZY User';
  const signature=p.bio||personalSignature||'Add your personal signature';
  const item=(emoji,label,color)=>'<button class="item" onclick="send(\'ITEM:'+label+'\')"><span class="ico" style="background:'+color+'">'+emoji+'</span><span class="itemname">'+label+'</span></button>';
  const rows=[['♡','CP'],['🎁','Gift received'],['♧','Invite friends'],['🛍️','Props store'],['🛡️','Special ID'],['🎖️','Title'],['⭐','Achievement'],['👑','Influence'],['🏆','Game Level'],['💚','Level'],['🎭','Mystery'],['?','Help and feedback'],['▤','Ticket Center'],['⚙','Setting']];
  const tools=rows.map(x=>'<button class="row" onclick="send(\'ITEM:'+x[1]+'\')"><span>'+x[0]+'　'+x[1]+'</span><b class="arrow">›</b></button>').join('');
  const seller=isCoinSeller?'<button class="seller" onclick="send(\'SELLER\')"><span>🪙　Coin Seller Panel</span><b class="arrow">›</b></button>':'';
  const founder=isFounder?'<div class="sectionTitle">Founder tools</div><button class="seller" onclick="send(\'ITEM:Founder Control Center\')"><span>👑　Founder Control Center</span><b class="arrow">›</b></button>':'';
  const safe=JSON.stringify({profileId:p.id||'',hasProfile:!!(p.display_name||displayName)}).replace(/</g,'\\u003c');
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  ${WEALTH_BADGE_CSS}${CHARM_BADGE_CSS}${ACTIVITY_BADGE_CSS}
  .levelBadgesRow{display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:4px;flex-wrap:nowrap;margin-top:3px}.levelBadgesRow .wealthBadgeRow,.levelBadgesRow .charmBadgeRow,.levelBadgesRow .activityBadgeRow{display:flex;align-items:center;margin:0;min-height:16px;flex:0 0 auto}.levelBadgesRow .wealthBadge,.levelBadgesRow .charmBadge,.levelBadgesRow .activityBadge{width:42px;min-width:42px;height:16px;padding:1px 4px;gap:2px}.levelBadgesRow .wealthBadge svg,.levelBadgesRow .charmBadge svg,.levelBadgesRow .activityBadge svg{width:11px;height:11px}.levelBadgesRow .wealthBadgeNumber,.levelBadgesRow .charmBadgeNumber,.levelBadgesRow .activityBadgeNumber{font-size:8px;line-height:1}
  *{box-sizing:border-box}html,body{margin:0;width:100%;min-height:100%;background:#f4f5fa;font-family:Arial,sans-serif;color:#202226}.scroll{min-height:100%;overflow:auto;padding-bottom:24px}.hero{padding:20px 18px 16px;background:linear-gradient(115deg,#effff9,#e8fbf6)}.top{display:flex;align-items:center}.avatar{width:82px;height:82px;border-radius:50%;border:2px solid #31c9aa;object-fit:cover;background:#dcefed}.identity{flex:1;min-width:0;margin-left:12px}.name{font-size:19px;font-weight:900;color:#17191d;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.id{font-size:12px;color:#737a80;margin-top:5px}.medal{font-size:11px;color:#a77c24;margin-top:5px}.settings{border:0;background:#fff;border-radius:14px;width:40px;height:40px;font-size:21px;color:#b18a36}.bio{margin:12px 0 0 94px;color:#737e7a;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.stats{background:#fff;padding:17px 4px 16px;display:flex;margin-bottom:13px}.stat{flex:1;text-align:center;border:0;background:none}.number{font-size:21px;font-weight:900;color:#24272b}.label{font-size:12px;color:#92999d;margin-top:5px}.card{background:#fff;margin:0 14px 13px;border-radius:17px;padding:17px;box-shadow:0 2px 10px #172b3a08}.wallet{display:flex;align-items:center;border:0;background:none;width:100%;padding:0 0 15px;text-align:left}.walletTitle{flex:1;font-size:17px;font-weight:800}.offer{font-size:10px;color:#9c6a17;background:#fff2ce;border-radius:12px;padding:6px 9px}.arrow{color:#b99a54;font-size:22px;margin-left:7px}.viprow{display:flex;gap:11px}.vip{flex:1;height:68px;border:0;border-radius:13px;display:flex;align-items:center;justify-content:space-between;padding:0 15px;font-size:17px;font-weight:900;color:#79501d}.sectionTitle{font-size:16px;font-weight:900;margin:17px 17px 10px;color:#25282d}.seller{width:calc(100% - 28px);margin:0 14px 13px;background:white;border:0;border-radius:14px;padding:17px;display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:700;color:#30343a}.gridcard{margin:0 14px 13px;background:#fff;border-radius:17px;padding:16px 9px;box-shadow:0 2px 10px #172b3a08}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px 3px}.item{border:0;background:none;display:flex;align-items:center;flex-direction:column;padding:3px 1px;min-width:0}.ico{width:49px;height:49px;border-radius:16px;display:grid;place-items:center;font-size:24px}.itemname{font-size:10px;font-weight:700;color:#34383d;margin-top:7px;text-align:center;white-space:normal;line-height:13px;min-height:26px}.rows{margin:0 14px 13px;background:#fff;border-radius:16px;overflow:hidden}.row{min-height:52px;padding:0 16px;display:flex;align-items:center;border:0;border-bottom:1px solid #f1f2f4;background:#fff;width:100%;text-align:left;color:#34363a;font-size:14px}.row:last-child{border-bottom:0}.row span:first-child{flex:1}.family{margin:0 14px 13px;background:#fff;border-radius:15px;overflow:hidden}.family .row{border:0;min-height:58px}.desc{font-size:11px;color:#999;margin-right:7px}
  </style></head><body><main class="scroll">
   <header class="hero"><div class="top"><div onclick="send('PROFILE')">${avatar?'<img class="avatar" src="'+esc(avatar)+'">':'<div class="avatar" style="display:grid;place-items:center;font-size:30px">👤</div>'}</div><div class="identity" onclick="send('PROFILE')"><div class="name">${esc(name)}</div><div class="id">TALKZY ID: ${esc(p.talkzy_id||'Not assigned')}</div><div class="levelBadgesRow"><div class="wealthBadgeRow">${buildWealthBadgeHtml(p.experience?.wealth_level ?? p.wealth_level)}</div><div class="charmBadgeRow">${buildCharmBadgeHtml(p.experience?.charm_level ?? p.charm_level)}</div><div class="activityBadgeRow">${buildActivityBadgeHtml(p.experience?.activity_level ?? p.activity_level ?? p.activityLevel)}</div></div><div class="medal">🏅 ${n(p.medal_count)} medals</div></div><button class="settings" onclick="send('SETTINGS')">⚙</button></div><div class="bio" onclick="send('PERSONAL')">✎ ${esc(signature)}</div></header>
   <section class="stats"><button class="stat" onclick="send('STAT:Visitor')"><div class="number">${n(p.visitor_count)}</div><div class="label">Visitors</div></button><button class="stat" onclick="send('STAT:Fans')"><div class="number">${n(p.fans_count)}</div><div class="label">Fans</div></button><button class="stat" onclick="send('STAT:Follow')"><div class="number">${n(p.follow_count)}</div><div class="label">Following</div></button></section>
   <section class="card"><button class="wallet" onclick="send('WALLET')"><span class="walletTitle">Wallet</span><span class="offer">🎁 First Buy Offer</span><span class="arrow">›</span></button></section>
   <div class="sectionTitle">VIP &amp; SVIP</div><section class="card"><div class="viprow"><button class="vip" style="background:#fff0bd" onclick="send('VIP')">VIP <span>👑</span></button><button class="vip" style="background:#f9d7c5" onclick="send('SVIP')">SVIP <span>🏆</span></button></div></section>
   ${seller}
   <div class="sectionTitle">My services</div><section class="gridcard"><div class="grid">${item('♡','CP','#f2eaff')}${item('🎁','Gift received','#fff0df')}${item('♧','Invite friends','#e8f7ee')}${item('🛍️','Props store','#e2faf4')}${item('🛡️','Special ID','#e5f5ff')}${item('🎖️','Title','#ffeaf5')}${item('⭐','Achievement','#fff3d9')}${item('👑','Influence','#f1edff')}${item('🏆','Game Level','#ffe9e2')}${item('💚','Level','#e4fff0')}${item('🎭','Mystery','#f4e9ff')}${item('⚙','Setting','#edf0f4')}</div></section>
   <div class="sectionTitle">More</div><section class="rows">${tools}</section>
   ${seller?'<div class="sectionTitle">Family</div>':''}<section class="family"><button class="row" onclick="send('FAMILY')"><span>♧　Family</span><span class="desc">Explore and manage family</span><b class="arrow">›</b></button></section>${founder}
  </main><script>
   const pageData=${safe};
   function send(value){if(window.ReactNativeWebView&&window.ReactNativeWebView.postMessage)window.ReactNativeWebView.postMessage(value);}
   window.onerror=function(message,source,line){send('WEB_ERROR:'+String(message)+' at line '+line);};
  </script></body></html>`;
 },[profile,avatarUri,displayName,personalSignature,isFounder,isCoinSeller]);
 return <View style={{flex:1,minHeight:0,marginHorizontal:-15,backgroundColor:'#F4F5FA'}}>
  {loadError ? <View style={{flex:1,alignItems:'center',justifyContent:'center',padding:24,backgroundColor:'#F4F5FA'}}>
   <Text style={{fontSize:17,fontWeight:'900',color:'#25272B'}}>Me page could not load</Text>
   <Text style={{fontSize:12,color:'#777D84',textAlign:'center',marginTop:8}}>The page renderer stopped unexpectedly. Your account data has not been changed.</Text>
   <TouchableOpacity onPress={()=>{setLoadError(false);setWebViewKey(v=>v+1);}} style={{marginTop:16,paddingHorizontal:24,paddingVertical:12,borderRadius:10,backgroundColor:'#20B996'}}>
    <Text style={{color:'#FFFFFF',fontWeight:'900'}}>Reload Me page</Text>
   </TouchableOpacity>
  </View> : <WebView key={webViewKey} source={{html}} originWhitelist={['*']} javaScriptEnabled domStorageEnabled onLoadStart={()=>setLoadError(false)}
   onError={()=>setLoadError(true)} onRenderProcessGone={()=>setLoadError(true)}
   onMessage={e=>{const v=String(e.nativeEvent.data||'');if(v.startsWith('WEB_ERROR:')){setLoadError(true);return;}if(v==='PROFILE')onOpenProfile?.();else if(v==='SETTINGS')onOpenSettings?.();else if(v==='PERSONAL')onOpenItem?.('Personal Data');else if(v==='WALLET')onOpenWallet?.();else if(v==='VIP')onOpenVip?.();else if(v==='SVIP')onOpenSvip?.();else if(v==='SELLER')onOpenSeller?.();else if(v==='FAMILY')onOpenFamily?.();else if(v.startsWith('ITEM:'))onOpenItem?.(v.slice(5));else if(v.startsWith('STAT:'))onOpenItem?.(v.slice(5));}}
   style={{flex:1,backgroundColor:'#F4F5FA'}}/>}
 </View>;
}
