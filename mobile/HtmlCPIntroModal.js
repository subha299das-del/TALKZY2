import React, { useMemo } from 'react';
import { Modal, View } from 'react-native';
import { WebView } from 'react-native-webview';

const sections=[
['Level-exclusive gifts','Each CP level has corresponding exclusive gifts and benefits. As CP level increases, tier-exclusive gifts are gradually unlocked. Gifts at each level can also unlock medals and collectibles that record relationship advancement.'],
['Max Level Celebration Event','A CP pair receives one celebration opportunity on first reaching the maximum level. The celebration must be scheduled within 30 days after reaching maximum level.'],
['Celebration privileges','During the celebration period, both CPs receive limited-time exclusive benefits, including celebration outfits and decorations, exclusive gifts, a 1.1× intimacy bonus and a commemorative ring. CP relationships cannot be dissolved during the celebration period. Cancelling an official room reservation for personal reasons incurs a 100K coin fee. SVIP and celebration intimacy bonuses are either/or, not cumulative.'],
['30 Day Rank Retention Card','After reaching the specified level, the system sends a retention card to both parties\' backpacks. Using it keeps the CP level at the current level for 30 days after the current expiration date. The card is valid for 15 days from issue.'],
['How to bind the CP relationship','Each user can bind only one CP. Invite a friend; when they agree, you immediately become CP. If they refuse, the coins spent initiating the invitation are returned. If there is no response within 24 hours, the invitation becomes invalid. The invitation can be cancelled before binding succeeds.'],
['Unbinding','If the other party does not deal with the invitation within 24 hours, it is automatically unbound. Once a CP relationship is unbound, it cannot be restored; CP intimacy is cleared and shared CP titles, rings and privileges disappear.'],
['How to get CP value','Send gifts or rings to your CP. Gift value of 2 coins equals 1 CP value. CP value is issued after the gift is sent, and both CP parties share the same CP value.'],
['CP level rules','When the CP level expires, it is re-evaluated according to the current CP value. If the conditions are met, the original level remains; otherwise, the level is downgraded. Once unbound, all CP privileges obtained disappear and cannot be restored.']
];

export default function HtmlCPIntroModal({visible,onClose}) {
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:Arial,sans-serif}
 #veil{height:100%;display:flex;align-items:center;justify-content:center;padding:18px;background:#170b1499}
 #card{width:100%;max-width:520px;max-height:92%;display:flex;flex-direction:column;border:1.5px solid #ef9acb;border-radius:19px;background:linear-gradient(155deg,#fff8fd,#ffe5f4);box-shadow:0 16px 42px #0006;overflow:hidden}
 header{padding:17px 18px 12px;text-align:center;color:#8f2868;font-weight:900;font-size:19px;border-bottom:1px solid #f3c5df}
 #body{overflow:auto;padding:12px 16px 6px;overscroll-behavior:contain}
 section{padding:10px 11px;margin-bottom:9px;border-radius:12px;background:#fff;border:1px solid #f4cbe2;box-shadow:0 2px 7px #c75b9a12}
 h3{margin:0 0 6px;color:#9c3474;font-size:13px}p{margin:0;color:#594554;font-size:12px;line-height:1.55}
 footer{padding:10px 16px 14px;border-top:1px solid #f3c5df}button{width:100%;height:43px;border:0;border-radius:13px;background:linear-gradient(90deg,#e54b9d,#b63d91);color:#fff;font-size:14px;font-weight:900;letter-spacing:1px;box-shadow:0 4px 12px #bd438d44}
 </style></head><body><main id="veil"><article id="card"><header>CP Introduction</header><div id="body">${sections.map(([title,body])=>'<section><h3>'+title+'</h3><p>'+body+'</p></section>').join('')}</div><footer><button id="ok">OK</button></footer></article></main><script>document.getElementById('ok').addEventListener('click',()=>window.ReactNativeWebView?.postMessage('CLOSE'));</script></body></html>`,[]);
 return <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose}><View style={{flex:1,backgroundColor:'transparent'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} onMessage={e=>{if(e.nativeEvent.data==='CLOSE')onClose?.();}} style={{flex:1,backgroundColor:'transparent'}} /></View></Modal>;
}
