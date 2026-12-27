import React,{useMemo} from 'react';
import {View} from 'react-native';
import {WebView} from 'react-native-webview';

const SETS={mine:[{label:'Recent',value:'Recent'},{label:'Join',value:'Joined'},{label:'Follow',value:'Follow'}],popular:[{label:'Hot',value:'Hot'},{label:'New',value:'New'}]};
export default function HtmlRoomListTabs({mode='mine',activeTab='Recent',onChange}) {
 const items=SETS[mode]||SETS.mine;
 const html=useMemo(()=>{
  const data=JSON.stringify({items,activeTab});
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Arial,sans-serif;background:#fff}
  nav{height:100%;display:flex;align-items:stretch;border-bottom:1px solid #e7e9ec}
  button{position:relative;flex:1;min-width:0;border:0;background:transparent;color:#929aa2;font-size:11px;font-weight:600}
  button.active{color:#252a30;font-size:12px;font-weight:900}
  button.active:after{content:"";position:absolute;left:calc(50% - 11px);bottom:0;width:22px;height:2px;border-radius:2px;background:#20b99a}
  .popular{height:100%;justify-content:flex-start;border:0;gap:24px;padding-left:2px}
  .popular button{flex:0 0 auto;min-width:0;padding:0 0 7px;font-size:16px;text-align:left}
  .popular button.active{font-size:16px}
  .popular button.active:after{left:0;bottom:0;width:100%;height:3px}
  </style></head><body><nav id="nav" class="${mode==='popular'?'popular':''}"></nav><script>
  const d=${data},nav=document.getElementById('nav');
  nav.innerHTML=d.items.map(x=>'<button data-value="'+x.value+'" class="'+(x.value===d.activeTab?'active':'')+'">'+x.label+'</button>').join('');
  nav.addEventListener('click',e=>{const b=e.target.closest('button');if(b)window.ReactNativeWebView?.postMessage(JSON.stringify({type:'ROOM_LIST_TAB',value:b.dataset.value}));});
  </script></body></html>`;
 },[items,activeTab,mode]);
 return <View style={{height:mode==='popular'?34:42,backgroundColor:'#fff'}}>
  <WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false}
   onMessage={event=>{try{const m=JSON.parse(event.nativeEvent.data);if(m.type==='ROOM_LIST_TAB'&&items.some(x=>x.value===m.value))onChange?.(m.value);}catch(_){}}}
   style={{flex:1,backgroundColor:'transparent'}}/>
 </View>;
}
