import React, { memo } from 'react';
import { View, Text } from 'react-native';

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
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel || name}
      style={[{width:dimension,height:dimension,overflow:'hidden',backgroundColor:'transparent',alignItems:'center',justifyContent:'center'},style]}>
      <View pointerEvents="none" style={{
        position:'absolute',width:'94%',height:'94%',alignItems:'center',justifyContent:'center',
        borderRadius:dimension*.28,borderWidth:1,borderColor:tint+'55',
        shadowColor:tint,shadowOpacity:.2,shadowRadius:4,elevation:1
      }} />
      <Text allowFontScaling={false} style={{
        color:tint,fontSize:dimension*.82,lineHeight:dimension*.98,fontWeight:'900',
        textShadowColor:tint+'88',textShadowRadius:5,textShadowOffset:{width:0,height:1}
      }}>{glyph}</Text>
    </View>
  );
}
export default memo(HtmlCssIcon);
