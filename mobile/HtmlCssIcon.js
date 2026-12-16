import React, { memo, useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const ICONS = {
  back:['‹','#F7D98B'], close:['×','#F7D98B'], info:['i','#9EDCFF'],
  search:['⌕','#9EDCFF'], refresh:['⟳','#9EDCFF'], history:['▤','#F7D98B'],
  coin:['◉','#FFD36A'], diamond:['◇','#9BE5FF'], wallet:['▰','#FFD36A'],
  home:['⌂','#D4B7FF'], room:['♙','#9BE5FF'], games:['✦','#FFD36A'],
  moment:['◌','#F5A8D4'], message:['▤','#9BE5FF'], profile:['◉','#D4B7FF'],
  mic:['♩','#9BE5FF'], chat:['▤','#9BE5FF'], speaker:['◖','#9BE5FF'],
  bell:['♧','#FFD36A'], grid:['▦','#D4B7FF'], gift:['✧','#FFD36A'],
  members:['♙','#9BE5FF'], medal:['✥','#FFD36A'], theme:['◉','#D4B7FF'],
  props:['◇','#FFD36A'], activity:['✦','#9BE5FF'], clear:['▱','#F7D98B'],
  arrowRight:['›','#F7D98B'], settings:['⚙','#D4B7FF']
};

function HtmlCssIcon({ name='info', size=24, color, style, accessibilityLabel }) {
  const [glyph, base] = ICONS[name] || ICONS.info;
  const tint = color || base;
  const dimension = Math.max(16, Number(size) || 24);
  const html = useMemo(() => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}
  body{display:grid;place-items:center}.icon{width:94%;height:94%;display:grid;place-items:center;position:relative;color:${tint};font:900 ${dimension*.82}px/1 Arial,sans-serif;text-shadow:0 0 5px ${tint}88,0 1px 2px #0008}
  .icon:after{content:"";position:absolute;inset:12%;border:1px solid ${tint}55;border-radius:28%;box-shadow:0 0 5px ${tint}33;pointer-events:none}
  </style></head><body><div class="icon">${glyph}</div></body></html>`, [glyph,tint,dimension]);
  return <View accessible accessibilityLabel={accessibilityLabel || name} style={[{width:dimension,height:dimension,overflow:'hidden',backgroundColor:'transparent'},style]}>
    <WebView originWhitelist={['*']} source={{html}} style={{flex:1,backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}} scrollEnabled={false} javaScriptEnabled={false} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} />
  </View>;
}
export default memo(HtmlCssIcon);
