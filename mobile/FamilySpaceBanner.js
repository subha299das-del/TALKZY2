import React from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const THEMES = {
  Bronze: { light:'#16864d', mid:'#07552e', dark:'#00160e', f1:'#39a86a66', f2:'#001c1055', f3:'#5acb8066', f4:'#36a66a44', top:'#147c47', side:'#0b6839', bottom:'#023a24', glow:'#5fe69b' },
  Silver: { light:'#397bdc', mid:'#12458f', dark:'#061c48', f1:'#8dbbff66', f2:'#061b4c55', f3:'#74aaff66', f4:'#9acaff44', top:'#2465bd', side:'#123f8c', bottom:'#0b285f', glow:'#70aaff' },
  Amethyst: { light:'#a15be2', mid:'#6524a5', dark:'#250943', f1:'#d7a1ff66', f2:'#23083f55', f3:'#c28aff66', f4:'#d3a0ff44', top:'#853cc5', side:'#58218e', bottom:'#35105e', glow:'#c78aff' },
  Gold: { light:'#e6bd52', mid:'#a87619', dark:'#422605', f1:'#ffe7a366', f2:'#4c2c0755', f3:'#ffe18a66', f4:'#ffdf7744', top:'#bd8a25', side:'#916013', bottom:'#633c08', glow:'#ffdb75' },
  Obsidian: { light:'#f28b32', mid:'#b84c0c', dark:'#421605', f1:'#ffc07866', f2:'#3c100555', f3:'#ffad5c66', f4:'#ffb16b44', top:'#d86b1d', side:'#a9430c', bottom:'#612308', glow:'#ff9c48' }
};

export default function FamilySpaceBanner({ tier='Bronze', style, children }) {
  const t = THEMES[tier] || THEMES.Bronze;
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}
  .space{position:relative;width:100%;height:100%;overflow:hidden;isolation:isolate;border:2px solid #d9b65c;background:radial-gradient(ellipse at 50% 48%,${t.light},${t.mid} 48%,${t.dark} 100%);box-shadow:inset 0 0 24px #0008}
  .facets{position:absolute;inset:0;z-index:-1;background:linear-gradient(145deg,transparent 0 18%,${t.f1} 18.2% 18.6%,transparent 19%),linear-gradient(35deg,transparent 0 27%,${t.f2} 27.2% 27.6%,transparent 28%),linear-gradient(160deg,transparent 0 65%,${t.f3} 65.2% 65.6%,transparent 66%),linear-gradient(20deg,${t.dark},transparent 30%,${t.f4} 50%,transparent 72%,${t.dark})}
  .facet{position:absolute;width:0;height:0;opacity:.75;filter:drop-shadow(0 0 5px ${t.glow})}
  .f1{left:0;top:0;border-top:100px solid ${t.top};border-right:180px solid transparent}
  .f2{right:0;top:0;border-top:120px solid ${t.side};border-left:210px solid transparent}
  .f3{left:0;bottom:0;border-bottom:115px solid ${t.bottom};border-right:200px solid transparent}
  .f4{right:0;bottom:0;border-bottom:120px solid ${t.side};border-left:210px solid transparent}
  .frame{position:absolute;inset:7px;border:1px solid #e9ca77;box-shadow:inset 0 0 0 2px #8b6426,inset 0 0 15px #001c10,0 0 8px #e4c36b88}
  .frame:before,.frame:after{content:"";position:absolute;left:10px;right:10px;height:2px;background:linear-gradient(90deg,transparent,#f8df96,#a8792b,#f8df96,transparent)}
  .frame:before{top:5px}.frame:after{bottom:5px}
  .corner{position:absolute;width:30px;height:30px;border:2px solid #e8c36c;filter:drop-shadow(0 0 4px #f4d77d)}
  .tl{top:6px;left:6px;border-right:0;border-bottom:0}.tr{top:6px;right:6px;border-left:0;border-bottom:0}
  .bl{bottom:6px;left:6px;border-right:0;border-top:0}.br{bottom:6px;right:6px;border-left:0;border-top:0}
  .hanging{position:absolute;top:0;width:2px;height:25%;background:linear-gradient(#f9e8ad,#9e7027)}
  .one{left:18%}.two{right:18%}.hanging:after{content:"◆";position:absolute;bottom:-10px;left:-6px;color:#f4d27a;font-size:13px;text-shadow:0 0 8px #f9dc8d}
  .gem{position:absolute;width:17px;height:17px;top:47%;transform:rotate(45deg);background:linear-gradient(135deg,#f9e5a0,#a87c30 45%,#fff0b0);box-shadow:0 0 9px #e8c66c}
  .left{left:8%}.right{right:8%}.gem:after{content:"";position:absolute;inset:4px;background:linear-gradient(135deg,${t.light},${t.dark});border:1px solid #f5d98b}
  .center{position:absolute;width:21px;height:21px;left:50%;top:50%;transform:translate(-50%,-50%) rotate(45deg);background:linear-gradient(135deg,#e8d58d,#fff1b7 35%,#98702b 70%,#f4d77e);box-shadow:0 0 12px #f7d97c}
  .center:after{content:"";position:absolute;inset:4px;background:linear-gradient(135deg,${t.light},${t.dark});border:1px solid #f5d98b}
  .bottom{position:absolute;bottom:2%;left:50%;transform:translateX(-50%);color:#f0d181;font-size:17px;text-shadow:0 0 8px #f4d37a}
  .spark{position:absolute;color:#fff1b7;font-size:11px;text-shadow:0 0 8px #fff;animation:shine 2.4s ease-in-out infinite alternate}
  .s1{left:25%;top:23%}.s2{right:25%;top:23%;animation-delay:.7s}.s3{left:12%;bottom:22%;animation-delay:1.1s}.s4{right:12%;bottom:22%;animation-delay:.4s}
  @keyframes shine{from{opacity:.25;transform:scale(.7)}to{opacity:1;transform:scale(1.2) rotate(45deg)}}
  .shine{position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 20%,#ffffff0a 40%,#ffffff20 50%,transparent 65%);animation:glow 7s ease-in-out infinite}
  @keyframes glow{0%,100%{transform:translateX(-35%)}50%{transform:translateX(35%)}}
  </style></head><body><div class="space"><div class="facets"></div><i class="facet f1"></i><i class="facet f2"></i><i class="facet f3"></i><i class="facet f4"></i><div class="frame"></div><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i><i class="hanging one"></i><i class="hanging two"></i><i class="gem left"></i><i class="gem right"></i><i class="center"></i><span class="bottom">✦ ❖ ✦</span><b class="spark s1">✦</b><b class="spark s2">✧</b><b class="spark s3">✦</b><b class="spark s4">✧</b><div class="shine"></div></div></body></html>`;
  return <View style={[{ width:'100%', aspectRatio:16/5, overflow:'hidden' }, style]}>
    <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled={false} scrollEnabled={false} bounces={false} overScrollMode="never" showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} style={{ flex:1, backgroundColor:'transparent' }} />
    {children ? <View pointerEvents="box-none" style={{ position:'absolute', left:0, right:0, top:0, bottom:0 }}>{children}</View> : null}
  </View>;
}
