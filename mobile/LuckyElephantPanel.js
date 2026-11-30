import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import {
  Alert, Animated, Image, ImageBackground, Modal, SafeAreaView, ScrollView, StatusBar, Text,
  TouchableOpacity, View, useWindowDimensions
} from 'react-native';

const GOLD = '#F8D982';
const FOODS = [
  { name: 'Chicken', type: 'chicken', multiplier: 45 },
  { name: 'Apple', type: 'apple', multiplier: 5 },
  { name: 'Lemon', type: 'lemon', multiplier: 5 },
  { name: 'Strawberry', type: 'strawberry', multiplier: 5 },
  { name: 'Mango', type: 'mango', multiplier: 5 },
  { name: 'Fish', type: 'fish', multiplier: 10 },
  { name: 'Burger', type: 'burger', multiplier: 15 },
  { name: 'Pizza', displayName: 'Half Pizza', type: 'pizza', multiplier: 25 }
];
const COIN_AMOUNTS = [100, 500, 1000, 5000];

function GlossyFoodSymbol({ type, size }) {
  const w = size * 0.72;
  const h = size * 0.58;
  const layer = (style, key) => <View key={key} pointerEvents="none" style={[{ position: 'absolute' }, style]} />;
  const shine = (left, top, width, height, rotate = '18deg') => layer({
    left, top, width, height, borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.62)',
    transform: [{ rotate }]
  }, 'shine-' + left + '-' + top);
  const spot = (left, top, color, diameter = 5) => layer({
    left, top, width: diameter, height: diameter, borderRadius: diameter,
    backgroundColor: color, borderWidth: 1, borderColor: 'rgba(255,255,255,0.42)'
  }, 'spot-' + left + '-' + top);
  let art = null;

  if (type === 'chicken') art = <>
    {layer({ left:w*.10, top:h*.22, width:w*.67, height:h*.62, borderRadius:99, backgroundColor:'#7C2D12', transform:[{rotate:'-38deg'}], shadowColor:'#3E160B', shadowOpacity:.9, shadowRadius:8, elevation:12 },'meat-shadow')}
    {layer({ left:w*.08, top:h*.12, width:w*.68, height:h*.62, borderRadius:99, backgroundColor:'#C45A1D', transform:[{rotate:'-38deg'}] },'meat-edge')}
    {layer({ left:w*.12, top:h*.09, width:w*.62, height:h*.57, borderRadius:99, backgroundColor:'#F6A33D', transform:[{rotate:'-38deg'}], borderWidth:2, borderColor:'#FFD27B' },'meat')}
    {shine(w*.22,h*.18,w*.28,h*.09,'-40deg')}
    {spot(w*.38,h*.52,'#6E2B12',5)}{spot(w*.52,h*.40,'#7B3012',4)}
    {layer({ right:w*.00, top:h*.55, width:w*.31, height:h*.16, borderRadius:10, backgroundColor:'#E8CDA4', transform:[{rotate:'-38deg'}] },'bone')}
    {layer({ right:w*.00, top:h*.49, width:w*.19, height:w*.19, borderRadius:99, backgroundColor:'#FFF7E7', borderWidth:3, borderColor:'#D6B98D' },'bone-top')}
    {layer({ right:w*.01, top:h*.67, width:w*.19, height:w*.19, borderRadius:99, backgroundColor:'#FFF7E7', borderWidth:3, borderColor:'#D6B98D' },'bone-bottom')}
  </>;
  if (type === 'apple') art = <>
    {layer({ left:w*.13, top:h*.18, width:w*.72, height:h*.76, borderRadius:32, backgroundColor:'#760D20', shadowColor:'#420610', shadowOpacity:1, shadowRadius:9, elevation:13 },'apple-shadow')}
    {layer({ left:w*.12, top:h*.11, width:w*.72, height:h*.75, borderRadius:32, backgroundColor:'#C81732', borderWidth:2, borderColor:'#FF6670' },'apple-edge')}
    {layer({ left:w*.16, top:h*.13, width:w*.64, height:h*.69, borderRadius:30, backgroundColor:'#F52D43' },'apple-core')}
    {layer({ left:w*.39, top:h*.10, width:w*.22, height:h*.10, borderRadius:99, backgroundColor:'#8E1228' },'apple-dimple')}
    {shine(w*.25,h*.20,w*.15,h*.40,'16deg')}
    {layer({ left:w*.49, top:0, width:5, height:h*.20, borderRadius:5, backgroundColor:'#65401F', transform:[{rotate:'8deg'}] },'apple-stem')}
    {layer({ left:w*.53, top:h*.01, width:w*.27, height:h*.15, borderRadius:99, backgroundColor:'#2F963E', borderWidth:1, borderColor:'#8DD66C', transform:[{rotate:'-28deg'}] },'apple-leaf')}
  </>;
  if (type === 'lemon') art = <>
    {layer({ left:w*.03, top:h*.24, width:w*.91, height:h*.58, borderRadius:99, backgroundColor:'#9C6507', transform:[{rotate:'-22deg'}], shadowColor:'#6E4704', shadowOpacity:1, shadowRadius:8, elevation:12 },'lemon-shadow')}
    {layer({ left:w*.02, top:h*.18, width:w*.92, height:h*.56, borderRadius:99, backgroundColor:'#E7A90D', borderWidth:2, borderColor:'#FFF078', transform:[{rotate:'-22deg'}] },'lemon-edge')}
    {layer({ left:w*.06, top:h*.17, width:w*.84, height:h*.52, borderRadius:99, backgroundColor:'#FFDA32', transform:[{rotate:'-22deg'}] },'lemon-body')}
    {shine(w*.22,h*.26,w*.46,h*.10,'-22deg')}
    {layer({ left:0, top:h*.43, width:w*.13, height:h*.13, borderRadius:99, backgroundColor:'#FFF18B' },'lemon-tip-left')}
    {layer({ right:0, top:h*.17, width:w*.13, height:h*.13, borderRadius:99, backgroundColor:'#FFF18B' },'lemon-tip-right')}
    {spot(w*.38,h*.54,'#F5B91E',3)}{spot(w*.62,h*.39,'#F7B91C',3)}
  </>;
  if (type === 'strawberry') art = <>
    {layer({ left:w*.17, top:h*.12, width:w*.66, height:h*.83, borderRadius:28, backgroundColor:'#8C1028', transform:[{rotate:'7deg'}], shadowColor:'#4F0719', shadowOpacity:1, shadowRadius:9, elevation:13 },'berry-shadow')}
    {layer({ left:w*.17, top:h*.07, width:w*.65, height:h*.81, borderRadius:27, backgroundColor:'#C8173C', borderWidth:2, borderColor:'#FF7B86', transform:[{rotate:'7deg'}] },'berry-edge')}
    {layer({ left:w*.20, top:h*.09, width:w*.59, height:h*.76, borderRadius:25, backgroundColor:'#F52D50', transform:[{rotate:'7deg'}] },'berry-body')}
    {shine(w*.29,h*.18,w*.15,h*.36,'20deg')}
    {spot(w*.39,h*.45,'#FFE9A6',4)}{spot(w*.58,h*.39,'#FFE9A6',4)}{spot(w*.34,h*.65,'#FFE9A6',4)}{spot(w*.59,h*.63,'#FFE9A6',4)}{spot(w*.47,h*.76,'#FFE9A6',4)}
    {layer({ left:w*.23, top:0, width:w*.26, height:h*.16, borderRadius:99, backgroundColor:'#21843A', transform:[{rotate:'-28deg'}] },'leaf-left')}
    {layer({ left:w*.45, top:0, width:w*.28, height:h*.16, borderRadius:99, backgroundColor:'#38A94B', transform:[{rotate:'25deg'}] },'leaf-right')}
  </>;
  if (type === 'mango') art = <>
    {layer({ left:w*.13, top:h*.06, width:w*.70, height:h*.88, borderRadius:99, backgroundColor:'#A83D0D', transform:[{rotate:'31deg'}], shadowColor:'#5D2208', shadowOpacity:1, shadowRadius:9, elevation:13 },'mango-shadow')}
    {layer({ left:w*.12, top:h*.02, width:w*.69, height:h*.85, borderRadius:99, backgroundColor:'#E66D18', borderWidth:2, borderColor:'#FFD06B', transform:[{rotate:'31deg'}] },'mango-edge')}
    {layer({ left:w*.16, top:h*.04, width:w*.61, height:h*.79, borderRadius:99, backgroundColor:'#FFB52E', transform:[{rotate:'31deg'}] },'mango-body')}
    {layer({ left:w*.17, top:h*.48, width:w*.56, height:h*.28, borderRadius:99, backgroundColor:'#F47A20', opacity:.48, transform:[{rotate:'31deg'}] },'mango-blush')}
    {shine(w*.30,h*.15,w*.14,h*.45,'31deg')}
    {layer({ right:w*.04, top:h*.01, width:w*.29, height:h*.14, borderRadius:99, backgroundColor:'#328D3B', borderWidth:1, borderColor:'#9AD46A', transform:[{rotate:'-30deg'}] },'mango-leaf')}
  </>;
  if (type === 'fish') art = <>
    {layer({ left:w*.02, top:h*.29, width:0, height:0, borderTopWidth:h*.23, borderBottomWidth:h*.23, borderRightWidth:w*.31, borderTopColor:'transparent', borderBottomColor:'transparent', borderRightColor:'#07516D' },'fish-tail-shadow')}
    {layer({ left:w*.18, top:h*.17, width:w*.70, height:h*.64, borderRadius:99, backgroundColor:'#07516D', shadowColor:'#032F43', shadowOpacity:1, shadowRadius:9, elevation:13 },'fish-shadow')}
    {layer({ left:w*.18, top:h*.12, width:w*.69, height:h*.60, borderRadius:99, backgroundColor:'#1385A7', borderWidth:2, borderColor:'#8DE5E9' },'fish-edge')}
    {layer({ left:w*.23, top:h*.16, width:w*.60, height:h*.51, borderRadius:99, backgroundColor:'#42C4D8' },'fish-body')}
    {layer({ left:w*.42, top:h*.58, width:w*.25, height:h*.13, borderRadius:99, backgroundColor:'#1685A5', transform:[{rotate:'-25deg'}] },'fish-fin')}
    {shine(w*.34,h*.21,w*.35,h*.09,'-8deg')}
    {layer({ right:w*.12, top:h*.36, width:8, height:8, borderRadius:99, backgroundColor:'#102D40', borderWidth:2, borderColor:'#FFFFFF' },'fish-eye')}
    {layer({ left:w*.35, top:h*.40, width:w*.20, height:h*.15, borderRadius:99, borderTopWidth:2, borderColor:'rgba(255,255,255,0.42)', backgroundColor:'transparent' },'fish-gill')}
  </>;
  if (type === 'burger') art = <>
    {layer({ left:w*.06, top:h*.60, width:w*.88, height:h*.24, borderRadius:99, backgroundColor:'#81330F', shadowColor:'#451704', shadowOpacity:1, shadowRadius:9, elevation:13 },'bun-shadow')}
    {layer({ left:w*.07, top:h*.56, width:w*.86, height:h*.23, borderRadius:99, backgroundColor:'#C76A20', borderWidth:2, borderColor:'#F4B45A' },'bottom-bun')}
    {layer({ left:w*.08, top:h*.47, width:w*.84, height:h*.15, borderRadius:9, backgroundColor:'#7B321B' },'patty')}
    {layer({ left:w*.07, top:h*.39, width:w*.86, height:h*.13, borderRadius:9, backgroundColor:'#F3CE36' },'cheese')}
    {layer({ left:w*.08, top:h*.32, width:w*.84, height:h*.12, borderRadius:9, backgroundColor:'#369B43' },'lettuce')}
    {layer({ left:w*.07, top:h*.25, width:w*.86, height:h*.14, borderRadius:9, backgroundColor:'#D94B2E' },'tomato')}
    {layer({ left:w*.06, top:h*.08, width:w*.88, height:h*.27, borderRadius:99, backgroundColor:'#A95B1C', shadowColor:'#5E2B0C', shadowOpacity:.8, shadowRadius:5, elevation:7 },'top-bun-shadow')}
    {layer({ left:w*.07, top:h*.04, width:w*.86, height:h*.27, borderRadius:99, backgroundColor:'#F7B94E', borderWidth:2, borderColor:'#FFE09A' },'top-bun')}
    {shine(w*.23,h*.09,w*.42,h*.07,'-8deg')}
    {spot(w*.30,h*.16,'#FFF0C1',3)}{spot(w*.52,h*.12,'#FFF0C1',3)}{spot(w*.68,h*.19,'#FFF0C1',3)}
  </>;
  if (type === 'pizza') art = <>
    {layer({ left:w*.12, top:h*.06, width:0, height:0, borderLeftWidth:w*.40, borderRightWidth:w*.40, borderBottomWidth:h*.88, borderLeftColor:'transparent', borderRightColor:'transparent', borderBottomColor:'#7B3213', shadowColor:'#3D1709', shadowOpacity:1, shadowRadius:8, elevation:12 },'pizza-crust-shadow')}
    {layer({ left:w*.15, top:h*.08, width:0, height:0, borderLeftWidth:w*.37, borderRightWidth:w*.37, borderBottomWidth:h*.80, borderLeftColor:'transparent', borderRightColor:'transparent', borderBottomColor:'#D88A2E' },'pizza-crust')}
    {layer({ left:w*.19, top:h*.12, width:0, height:0, borderLeftWidth:w*.33, borderRightWidth:w*.33, borderBottomWidth:h*.70, borderLeftColor:'transparent', borderRightColor:'transparent', borderBottomColor:'#F6C64D' },'pizza-cheese')}
    {layer({ left:w*.33, top:h*.27, width:w*.28, height:h*.18, borderRadius:99, backgroundColor:'#D64B2B', opacity:.7 },'pizza-sauce')}
    {spot(w*.42,h*.36,'#A91C29',10)}{spot(w*.60,h*.53,'#A91C29',9)}{spot(w*.29,h*.57,'#A91C29',8)}
    {spot(w*.50,h*.25,'#3C873D',5)}{spot(w*.35,h*.50,'#3C873D',5)}{spot(w*.64,h*.39,'#3C873D',5)}
    {shine(w*.39,h*.20,w*.23,h*.07,'-10deg')}
  </>;

  return (
    <View pointerEvents="none" style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
      <View style={{
        position: 'absolute', left: w * 0.16, bottom: h * 0.025,
        width: w * 0.68, height: h * 0.13, borderRadius: 99,
        backgroundColor: 'rgba(30,12,8,0.24)',
        shadowColor: '#2A1008', shadowOpacity: 0.45, shadowRadius: 7,
        elevation: 5, transform: [{ scaleX: 1.04 }]
      }} />
      {art}
      <View style={{
        position: 'absolute', left: w * 0.19, top: h * 0.075,
        width: w * 0.25, height: h * 0.095, borderRadius: 99,
        backgroundColor: 'rgba(255,255,255,0.30)',
        transform: [{ rotate: '-28deg' }]
      }} />
      <View style={{
        position: 'absolute', left: w * 0.24, top: h * 0.11,
        width: w * 0.10, height: h * 0.045, borderRadius: 99,
        backgroundColor: 'rgba(255,255,255,0.52)',
        transform: [{ rotate: '-28deg' }]
      }} />
      <View style={{
        position: 'absolute', right: w * 0.17, bottom: h * 0.16,
        width: w * 0.16, height: h * 0.055, borderRadius: 99,
        backgroundColor: 'rgba(255,255,255,0.13)',
        transform: [{ rotate: '-24deg' }]
      }} />
    </View>
  );
}

function FoodCabin({ food, size, selected, highlighted, dimmed, amount, onPress }) {
  const innerSize = size - 12;
  const ringSize = size - 22;
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: dimmed ? 0.22 : 1,
      duration: 220,
      useNativeDriver: true
    }).start();
    return () => opacity.stopAnimation();
  }, [dimmed, opacity]);
  return (
    <Animated.View style={{ position: 'absolute', width: size, height: size, opacity }}>
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={{
      width: size, height: size,
      borderRadius: size / 2, aspectRatio: 1,
      alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      backgroundColor: '#D99B43', borderWidth: 2.5,
      borderColor: highlighted ? '#FFFFFF' : selected ? '#FFFBE0' : '#D79B45',
      borderWidth: highlighted ? 4 : 2.5,
      shadowColor: '#FFD66E', shadowOpacity: highlighted ? 1 : 0.85, shadowRadius: highlighted ? 22 : 9,
      shadowOffset: { width: 0, height: 5 }, elevation: highlighted ? 24 : 12
    }}>
      <View pointerEvents="none" style={{
        position: 'absolute', width: innerSize, height: innerSize,
        borderRadius: innerSize / 2, backgroundColor: '#FFE9A9',
        borderWidth: 1.5, borderColor: '#FFF4CF'
      }} />
      <View pointerEvents="none" style={{
        position: 'absolute', width: ringSize, height: ringSize,
        borderRadius: ringSize / 2, borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.62)'
      }} />
      <View pointerEvents="none" style={{
        position: 'absolute', width: innerSize * 0.78, height: innerSize * 0.30,
        top: size * 0.10, borderRadius: innerSize / 2,
        backgroundColor: 'rgba(255,255,255,0.28)'
      }} />
      <GlossyFoodSymbol type={food.type} size={size} />
      <Text style={{ color: '#713A35', fontSize: Math.max(10, size * 0.14), fontWeight: '900', marginTop: 1 }}>×{food.multiplier}</Text>
      {amount > 0 && <View pointerEvents="none" style={{ position: 'absolute', top: 3, right: 4, minWidth: 42, maxWidth: '88%', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 9, backgroundColor: '#54205F', borderWidth: 1, borderColor: '#FFE9A5', zIndex: 8, elevation: 12 }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FFF3C5', fontSize: 9, lineHeight: 12, fontWeight: '900', textAlign: 'center' }}>🪙 {amount.toLocaleString('en-IN')}</Text>
      </View>}
    </TouchableOpacity>
    </Animated.View>
  );
}

function WheelDots({ diameter, count = 72 }) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count;
    const radius = diameter / 2;
    const dot = 3.2;
    return <View key={i} pointerEvents="none" style={{
      position: 'absolute', left: radius + Math.cos(angle) * radius - dot / 2,
      top: radius + Math.sin(angle) * radius - dot / 2,
      width: dot, height: dot, borderRadius: dot / 2,
      backgroundColor: i % 2 ? '#FFF0A8' : '#D99A43',
      opacity: i % 3 ? 0.95 : 0.55
    }} />;
  });
}

function PremiumFruitBasket({ size = 104 }) {
  const fruit = (color, left, top, width, height, highlight = '#FFFFFF') => (
    <View key={left + '-' + top} style={{ position: 'absolute', left, top, width, height, borderRadius: height * 0.48, backgroundColor: color, borderWidth: 1.2, borderColor: 'rgba(255,238,190,0.85)', shadowColor: color, shadowOpacity: 0.9, shadowRadius: 5, elevation: 6 }}>
      <View style={{ position: 'absolute', left: width * 0.2, top: height * 0.12, width: width * 0.22, height: height * 0.48, borderRadius: 99, backgroundColor: highlight, opacity: 0.62, transform: [{ rotate: '18deg' }] }} />      <View style={{ position: 'absolute', right: width * 0.12, bottom: height * 0.16, width: width * 0.16, height: height * 0.12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.25)' }} />    </View>
  );
  return (
    <View pointerEvents="none" style={{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', top: size * 0.02, width: size * 0.60, height: size * 0.40, borderTopWidth: 5, borderColor: '#D7A45A', borderTopLeftRadius: size, borderTopRightRadius: size, opacity: 0.95 }} />
      <View style={{ position: 'absolute', top: size * 0.13, left: size * 0.18, width: size * 0.65, height: size * 0.42, borderRadius: size * 0.42, backgroundColor: '#4A9B47', borderWidth: 1, borderColor: '#A8D66D', transform: [{ rotate: '-8deg' }] }} />
      {fruit('#D51F37', size * 0.25, size * 0.16, size * 0.30, size * 0.34)}
      {fruit('#F7C52F', size * 0.49, size * 0.20, size * 0.28, size * 0.32)}
      {fruit('#F28B24', size * 0.37, size * 0.02, size * 0.31, size * 0.35)}
      {fruit('#A82B67', size * 0.16, size * 0.28, size * 0.18, size * 0.20)}
      {fruit('#7B3C9D', size * 0.66, size * 0.30, size * 0.16, size * 0.18)}
      <View style={{ position: 'absolute', bottom: size * 0.02, width: size * 0.84, height: size * 0.40, borderBottomLeftRadius: size * 0.28, borderBottomRightRadius: size * 0.28, borderTopLeftRadius: size * 0.12, borderTopRightRadius: size * 0.12, backgroundColor: '#A96A2D', borderWidth: 2.5, borderColor: '#F0C47A', overflow: 'hidden', shadowColor: '#F6C56E', shadowOpacity: 0.9, shadowRadius: 8, elevation: 10 }}>
        {Array.from({ length: 7 }, (_, i) => <View key={'weave-h-' + i} style={{ position: 'absolute', left: -4, right: -4, top: 5 + i * size * 0.047, height: 4, borderRadius: 4, backgroundColor: i % 2 ? '#D69A4E' : '#7E471F', borderTopWidth: 1, borderColor: '#F3C77B' }} />)}
        {Array.from({ length: 6 }, (_, i) => <View key={'weave-v-' + i} style={{ position: 'absolute', top: -4, bottom: -4, left: 5 + i * size * 0.14, width: 5, backgroundColor: i % 2 ? '#8A4D22' : '#DCA65D', borderLeftWidth: 1, borderColor: '#F3CB85', transform: [{ rotate: i % 2 ? '5deg' : '-5deg' }] }} />)}
        <View style={{ position: 'absolute', top: 3, left: 8, right: 8, height: 5, borderRadius: 9, backgroundColor: 'rgba(255,238,190,0.55)' }} />
      </View>
      <View style={{ position: 'absolute', bottom: size * 0.37, width: size * 0.90, height: 8, borderRadius: 8, backgroundColor: '#E4B66E', borderWidth: 1.5, borderColor: '#FFE2A6', shadowColor: '#FFE2A6', shadowOpacity: 0.8, shadowRadius: 4, elevation: 6 }} />
    </View>
  );
}

function PremiumWholePizza({ size = 104 }) {
  return (
    <View pointerEvents="none" style={{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.90, height: size * 0.76, borderRadius: size, backgroundColor: '#8E3F16', borderWidth: 3, borderColor: '#6B2B12', shadowColor: '#FFB84E', shadowOpacity: 0.95, shadowRadius: 9, shadowOffset: { width: 0, height: 6 }, elevation: 12, transform: [{ rotate: '-8deg' }] }}>
        <View style={{ position: 'absolute', top: 2, left: 2, right: 2, bottom: 5, borderRadius: size, backgroundColor: '#E9A33D', borderWidth: 3, borderColor: '#FFD477' }}>
          <View style={{ position: 'absolute', top: 6, left: 6, right: 6, bottom: 8, borderRadius: size, backgroundColor: '#C94325', borderWidth: 2, borderColor: '#F8D36D' }} />
          <View style={{ position: 'absolute', top: 9, left: 9, right: 9, bottom: 11, borderRadius: size, backgroundColor: '#F5C34F', borderWidth: 1, borderColor: '#FFE7A0' }} />
          {[[0.27,0.23],[0.57,0.19],[0.72,0.47],[0.43,0.58],[0.20,0.57],[0.54,0.42]].map(([x,y],i) => <View key={'pep-' + i} style={{ position: 'absolute', left: size * x, top: size * y, width: size * 0.12, height: size * 0.12, borderRadius: size, backgroundColor: '#B8202D', borderWidth: 2, borderColor: '#F48A63', shadowColor: '#7A171F', shadowOpacity: 0.8, shadowRadius: 3, elevation: 4 }} />)}
          {[[0.40,0.17],[0.68,0.34],[0.31,0.43],[0.57,0.62],[0.18,0.38]].map(([x,y],i) => <View key={'olive-' + i} style={{ position: 'absolute', left: size * x, top: size * y, width: size * 0.065, height: size * 0.065, borderRadius: size, backgroundColor: '#39743B', borderWidth: 1, borderColor: '#A4D56A' }} />)}
          <View style={{ position: 'absolute', top: size * 0.13, left: size * 0.20, width: size * 0.35, height: size * 0.075, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.48)', transform: [{ rotate: '-24deg' }] }} />
          <View style={{ position: 'absolute', top: size * 0.28, right: size * 0.15, width: size * 0.13, height: size * 0.055, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.32)', transform: [{ rotate: '35deg' }] }} />
        </View>
      </View>
      <View style={{ position: 'absolute', bottom: 1, width: size * 0.70, height: 5, borderRadius: 99, backgroundColor: 'rgba(255,211,128,0.65)' }} />
    </View>
  );
}

function resolveLuckyElephantResult(value) {
  if (value === 'Fruit Basket') return {
    name: 'Fruit Basket', special: 'fruit_basket', category: 'VEG',
    description: 'Apple, Lemon, Strawberry and Mango bets win.'
  };
  if (value === 'Chicken Biryani') return {
    name: 'Chicken Biryani', special: 'chicken_biryani', category: 'NON-VEG',
    description: 'Chicken, Fish, Burger and Half Pizza bets win.'
  };
  const food = FOODS.find(item => item.name === value);
  return food ? { ...food, label: food.displayName || food.name } : null;
}


export default function LuckyElephantPanel({ visible, onClose, api }) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [fontsLoaded] = useFonts({ DelicatePenScript: require('./assets/BadScript-Regular.ttf') });
  const [stake, setStake] = useState(100);
  const [bets, setBets] = useState({});
  const [soundOn, setSoundOn] = useState(true);
  const [countdown, setCountdown] = useState(37);
  const [phase, setPhase] = useState('betting');
  const [winningFood, setWinningFood] = useState(null);
  const [winningAmount, setWinningAmount] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [drawingIndex, setDrawingIndex] = useState(-1);
  const [activeSection, setActiveSection] = useState('game');
  const [accountBalance, setAccountBalance] = useState(null);
  const [todayWins, setTodayWins] = useState(null);
  const [recentWinningSymbols, setRecentWinningSymbols] = useState([]);
  const [roundWinners, setRoundWinners] = useState([]);
  const [timerDeadline, setTimerDeadline] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [topWinners, setTopWinners] = useState([]);
  const [topWinnersLoading, setTopWinnersLoading] = useState(false);
  const [topWinnersError, setTopWinnersError] = useState('');

  useEffect(() => {
    if (!visible || typeof api !== 'function') return undefined;
    let cancelled = false;
    let inFlight = false;
    const syncWalletSummary = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const summary = await api('/api/games/lucky-elephant/wallet-summary');
        if (cancelled) return;
        setAccountBalance(Number(summary?.balance || 0));
        setTodayWins(Number(summary?.today_wins || 0));
      } catch (error) {
        if (!cancelled) console.log('Lucky Elephant account totals:', error?.message || error);
      } finally {
        inFlight = false;
      }
    };
    syncWalletSummary();
    const interval = setInterval(syncWalletSummary, 15000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [visible, api]);

  useEffect(() => {
    if (!visible || typeof api !== 'function') return undefined;
    let cancelled = false;
    let inFlight = false;
    const syncGameState = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const state = await api('/api/games/lucky-elephant/state');
        if (cancelled) return;
        setAccountBalance(Number(state?.balance || 0));
        setTodayWins(Number(state?.today_wins || 0));
        const recentSymbols = Array.isArray(state?.recent_winning_symbols) ? state.recent_winning_symbols : [];
        setRecentWinningSymbols(recentSymbols.slice(0, 8).map(resolveLuckyElephantResult).filter(Boolean));
        setRoundWinners(Array.isArray(state?.leaders) ? state.leaders.map(winner => ({
          userId: winner.user_id,
          name: winner.display_name || 'Player',
          talkzyId: winner.talkzy_id || '',
          avatarUrl: winner.avatar_url || null,
          initials: String(winner.display_name || 'P').slice(0, 2).toUpperCase(),
          payout: Number(winner.coins || 0)
        })) : []);
        const round = state?.round;
        if (round) {
          setRoundNumber(Number(state?.daily_round_number ?? round.number ?? 1));
          setPhase(round.phase === 'betting' ? 'betting' : round.phase === 'drawing' ? 'drawing' : 'winner');
          const result = resolveLuckyElephantResult(round.winning_food);
          setWinningFood(result);
          setWinningAmount(Number(state?.my_winning_amount || 0));
          const deadline = round.phase === 'betting' ? round.bet_closes_at
            : round.phase === 'drawing' ? round.animation_ends_at : round.result_ends_at;
          setTimerDeadline(deadline ? new Date(deadline).getTime() : null);
          const nextBets = state?.my_bets && typeof state.my_bets === 'object' ? state.my_bets : {};
          setBets(Object.fromEntries(Object.entries(nextBets).map(([name, amount]) => [name, Number(amount || 0)])));
        }
      } catch (error) {
        if (!cancelled) console.log('Lucky Elephant live state:', error?.message || error);
      } finally {
        inFlight = false;
      }
    };
    syncGameState();
    const interval = setInterval(syncGameState, 1000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [visible, api]);

  useEffect(() => {
    if (!visible || !timerDeadline) return undefined;
    const updateCountdown = () => setCountdown(Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000)));
    updateCountdown();
    const interval = setInterval(updateCountdown, 100);
    return () => clearInterval(interval);
  }, [visible, timerDeadline]);

  useEffect(() => {
    if (!visible) {
      setCountdown(37);
      setPhase('betting');
      setWinningFood(null);
      setWinningAmount(0);
      setRoundNumber(1);
      setBets({});
      setTimerDeadline(null);
    }
  }, [visible]);

  useEffect(() => {
    if (phase !== 'drawing') {
      setDrawingIndex(-1);
      return undefined;
    }
    let index = 0;
    setDrawingIndex(0);
    const animation = setInterval(() => {
      index = (index + 1) % FOODS.length;
      setDrawingIndex(index);
    }, 250);
    return () => clearInterval(animation);
  }, [phase]);

  const wheelSize = Math.min(screenWidth - 20, Math.max(286, screenHeight * 0.79), 700);
  const cabinSize = Math.max(76, Math.min(166, wheelSize * 0.25));
  const centerSize = wheelSize * 0.34;
  const wheelCenter = wheelSize / 2;
  const orbit = wheelSize * 0.395;
  const total = Object.values(bets).reduce((sum, value) => sum + value, 0);
  const selectedCount = Object.values(bets).filter(value => value > 0).length;
  const positions = useMemo(() => FOODS.map((food, index) => {
    const angle = (Math.PI * 2 * index / FOODS.length) - Math.PI / 2;
    return { left: wheelCenter + Math.cos(angle) * orbit - cabinSize / 2, top: wheelCenter + Math.sin(angle) * orbit - cabinSize / 2 };
  }), [wheelCenter, orbit, cabinSize]);

  useEffect(() => {
    if (!visible || activeSection !== 'history' || typeof api !== 'function') return undefined;
    let cancelled = false;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const result = await api('/api/games/lucky-elephant/history?limit=20&offset=0');
        if (cancelled) return;
        const rows = Array.isArray(result?.history) ? result.history : [];
        setHistoryRows(rows);
        setHistoryHasMore(Boolean(result?.hasMore));
        setHistoryOffset(rows.length);
      } catch (error) {
        if (!cancelled) setHistoryError(error?.message || 'Could not load game history.');
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };
    loadHistory();
    return () => { cancelled = true; };
  }, [visible, activeSection, api]);

  const loadMoreHistory = async () => {
    if (historyLoading || !historyHasMore || typeof api !== 'function') return;
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const result = await api('/api/games/lucky-elephant/history?limit=20&offset=' + historyOffset);
      const rows = Array.isArray(result?.history) ? result.history : [];
      setHistoryRows(current => [...current, ...rows]);
      setHistoryOffset(current => current + rows.length);
      setHistoryHasMore(Boolean(result?.hasMore));
    } catch (error) {
      setHistoryError(error?.message || 'Could not load more history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadTopWinners = async () => {
    if (topWinnersLoading || typeof api !== 'function') return;
    setTopWinnersLoading(true);
    setTopWinnersError('');
    try {
      const result = await api('/api/games/lucky-elephant/top-winners');
      setTopWinners(Array.isArray(result?.winners) ? result.winners : []);
    } catch (error) {
      setTopWinnersError(error?.message || 'Could not load today’s winners.');
    } finally {
      setTopWinnersLoading(false);
    }
  };

  useEffect(() => {
    if (visible && activeSection === 'top') loadTopWinners();
  }, [visible, activeSection, api]);

  const addBet = async name => {
    if (phase !== 'betting' || typeof api !== 'function') return;
    const selectedStake = stake;
    try {
      const result = await api('/api/games/lucky-elephant/bet', {
        method: 'POST',
        body: JSON.stringify({
          food: name,
          amount: selectedStake,
          requestKey: 'lucky-elephant-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12)
        })
      });
      if (!result?.accepted) throw new Error('The server did not confirm this bet.');
      setAccountBalance(Number(result.balance || 0));
      setBets(current => ({ ...current, [name]: Number(current[name] || 0) + selectedStake }));
      try {
        const state = await api('/api/games/lucky-elephant/state');
        setAccountBalance(Number(state?.balance ?? result.balance ?? 0));
        setTodayWins(Number(state?.today_wins || 0));
        if (state?.my_bets && typeof state.my_bets === 'object') {
          setBets(Object.fromEntries(Object.entries(state.my_bets).map(([food, amount]) => [food, Number(amount || 0)])));
        }
      } catch (syncError) {
        console.log('Lucky Elephant bet accepted; state refresh pending:', syncError?.message || syncError);
      }    } catch (error) {
      Alert.alert('Bet not accepted', error?.message || 'Please try again.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF8E8" />
      <ImageBackground source={require('./assets/greedy elephant background.jpg')} resizeMode="cover" style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(255, 248, 235, 0.78)' }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '58%', backgroundColor: 'rgba(255,255,255,0.42)', borderBottomLeftRadius: 90, borderBottomRightRadius: 90 }} />
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 12, right: 12, height: 3, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.34)' }} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 14, backgroundColor: 'transparent' }}>
          <View style={{ minHeight: 166, paddingHorizontal: 18, paddingTop: 12, alignItems: 'center', backgroundColor: 'rgba(255, 247, 225, 0.92)' }}>
            <View style={{ position: 'absolute', top: 18, left: 14, minWidth: 48, height: 34, paddingHorizontal: 10, borderRadius: 18, backgroundColor: '#17452F', borderWidth: 1, borderColor: '#69D69A', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
              <Text style={{ color: '#B9FFD4', fontSize: 10, fontWeight: '900', letterSpacing: 1 }}>LIVE</Text>
            </View>
            <View style={{ position: 'absolute', top: 18, right: 14, zIndex: 2 }}>
              <TouchableOpacity onPress={() => setSoundOn(value => !value)} style={{ width: 42, height: 42, borderRadius: 24, backgroundColor: '#FFF0D0', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#63436B', fontSize: 19 }}>{soundOn ? '◖))' : '×'}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ alignItems: 'center', marginTop: 17, paddingHorizontal: 58 }}>
              <Text style={{ color: GOLD, fontFamily: fontsLoaded ? 'DelicatePenScript' : 'serif', fontSize: Math.min(48, screenWidth * 0.115), fontWeight: '400', lineHeight: Math.min(58, screenWidth * 0.135), letterSpacing: 0.2, textShadowColor: '#A96E32', textShadowRadius: 9, textShadowOffset: { width: 0, height: 2 } }}>Talkzy</Text>
              <Text style={{ color: '#76501F', fontFamily: fontsLoaded ? 'DelicatePenScript' : 'serif', fontSize: 20, fontWeight: '400', marginTop: -1, textShadowColor: '#8D5D2E', textShadowRadius: 5 }}>Lucky Elephant</Text>
              <Text style={{ color: '#76501F', fontSize: 11, fontWeight: '900', letterSpacing: 1.4, marginTop: 5 }}>ROUND {roundNumber}</Text>
            </View>
          </View>

          <View style={{ marginHorizontal: 12, marginTop: 10, marginBottom: 4, flexDirection: 'row', gap: 6 }}>
            {[
              { key: 'game', label: 'GAME' },
              { key: 'rules', label: 'RULES' },
              { key: 'history', label: 'HISTORY' },
              { key: 'top', label: 'TOP WINNER' }
            ].map(tab => (
              <TouchableOpacity key={tab.key} onPress={() => setActiveSection(tab.key)}
                style={{ flex: 1, minHeight: 38, paddingHorizontal: 3, borderRadius: 11, borderWidth: 1.2, borderColor: activeSection === tab.key ? '#FFE29A' : '#956A3B', backgroundColor: activeSection === tab.key ? '#F5D47A' : '#321445', alignItems: 'center', justifyContent: 'center' }}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: activeSection === tab.key ? '#35190D' : '#FFE3A3', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 }}>{tab.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeSection === 'game' && (
          <>
          <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 8, flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, minHeight: 76, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 15, borderWidth: 1.3, borderColor: '#B78A58', backgroundColor: '#FFF4DE', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#E8B9FF', shadowOpacity: 0.22, shadowRadius: 10, elevation: 5, justifyContent: 'center' }}>
              <Text style={{ color: '#725B79', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 4 }}>MAIN BALANCE</Text>
              <Text style={{ color: '#76501F', fontSize: 23, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{accountBalance === null ? '—' : accountBalance.toLocaleString('en-IN')}</Text>
            </View>
            <View style={{ flex: 1, minHeight: 76, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 15, borderWidth: 1.3, borderColor: '#B78A58', backgroundColor: '#FFF4DE', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#E8B9FF', shadowOpacity: 0.22, shadowRadius: 10, elevation: 5, justifyContent: 'center' }}>
              <Text style={{ color: '#725B79', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 4 }}>TODAY’S WINNINGS</Text>
              <Text style={{ color: '#76501F', fontSize: 23, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{todayWins === null ? '—' : todayWins.toLocaleString('en-IN')}</Text>
            </View>
          </View>

          <View style={{ alignItems: 'center', marginTop: -3 }}>
            <View style={{ width: wheelSize, height: wheelSize, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: wheelSize * 0.99, height: wheelSize * 0.99, borderRadius: wheelSize, backgroundColor: '#F2DDF4', borderWidth: 3, borderColor: '#F9D978', shadowColor: '#F3CE69', shadowOpacity: 0.9, shadowRadius: 18, elevation: 15 }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.94, height: wheelSize * 0.94, borderRadius: wheelSize, borderWidth: 2, borderColor: '#FFE7A0' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.88, height: wheelSize * 0.88, borderRadius: wheelSize, borderWidth: 5, borderColor: '#D7A74E' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.79, height: wheelSize * 0.79, borderRadius: wheelSize, borderWidth: 8, borderColor: '#A94B9E', backgroundColor: '#EAD7F0' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.70, height: wheelSize * 0.70, borderRadius: wheelSize, borderWidth: 2, borderColor: 'rgba(255,220,137,0.30)' }} />
              <WheelDots diameter={wheelSize * 0.91} />
              {FOODS.map((food, index) => <View key={'cabin-'+food.name} style={{ position: 'absolute', left: positions[index].left, top: positions[index].top }}>
                <FoodCabin food={food} size={cabinSize} selected={(bets[food.name] || 0) > 0} highlighted={phase === 'drawing' && drawingIndex === index} dimmed={phase === 'drawing' && drawingIndex !== index} amount={bets[food.name] || 0} onPress={() => addBet(food.name)} />
              </View>)}
              <View style={{ width: centerSize, height: centerSize, borderRadius: centerSize / 2, backgroundColor: '#EAD8F0', borderWidth: 7, borderColor: '#F1D276', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD978', shadowOpacity: 0.8, shadowRadius: 15, elevation: 14 }}>
                <View style={{ position: 'absolute', width: centerSize - 16, height: centerSize - 16, borderRadius: centerSize, borderWidth: 2, borderColor: '#B98547' }} />
                <Image source={require('./assets/baby elephant face.png')} resizeMode="contain" style={{ width: centerSize * 0.66, height: centerSize * 0.59 }} />
                <View style={{ marginTop: 1, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: '#79518A', borderWidth: 1.5, borderColor: '#E7BD61', minWidth: centerSize * 0.58, alignItems: 'center', shadowColor: '#FFD978', shadowOpacity: 0.55, shadowRadius: 6, elevation: 5 }}>
                  <Text style={{ color: '#FFF8E8', fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>{phase === 'betting' ? 'BET TIME' : phase === 'drawing' ? 'DRAWING' : 'RESULT'}</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: Math.max(17, centerSize * 0.17), fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: 1 }}>{'00:' + String(countdown).padStart(2, '0')}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={{ marginHorizontal: 12, marginTop: 5, padding: 12, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#FFF4DE', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#E8B9FF', shadowOpacity: 0.22, shadowRadius: 10, elevation: 5, opacity: phase === 'betting' ? 1 : 0.72 }}>
<View style={{ flexDirection: 'row', gap: 7 }}>
              {COIN_AMOUNTS.map(value => <TouchableOpacity key={value} disabled={phase !== 'betting'} onPress={() => setStake(value)} style={{ flex: 1, minHeight: 48, borderRadius: 13, borderWidth: stake === value ? 2.5 : 1.2, borderColor: stake === value ? '#FFF1B8' : '#A77B54', backgroundColor: stake === value ? '#F5D47A' : '#4A285B', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD875', shadowOpacity: stake === value ? 0.65 : 0, shadowRadius: 8, elevation: stake === value ? 5 : 0 }}>
                <Text style={{ color: stake === value ? '#4B214F' : '#FFF5E2', fontSize: 15, fontWeight: '900' }}>{value >= 1000 ? (value / 1000) + 'K' : value}</Text>
              </TouchableOpacity>)}
            </View>
          </View>

          <View style={{ marginHorizontal: 12, marginTop: 10, marginBottom: 8, padding: 12, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#FFF4DE', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#E8B9FF', shadowOpacity: 0.22, shadowRadius: 10, elevation: 5 }}>
            <Text style={{ color: '#76501F', fontSize: 11, fontWeight: '900', letterSpacing: 1.1, marginBottom: 7 }}>RECENT WINNING SYMBOLS</Text>
            <View style={{ minHeight: 52, flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', justifyContent: 'space-between', gap: 0 }}>
              {recentWinningSymbols.slice(0, 8).map((food, index) => (
                <View key={food.name + '-' + index} style={{ flex: 1, minWidth: 0, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                  {food.special === 'fruit_basket' ? (
                    <Image source={require('./assets/fruit_basket-removebg-preview.png')} resizeMode="contain" style={{ width: 46, height: 46 }} />
                  ) : food.special === 'chicken_biryani' ? (
                    <Image source={require('./assets/chicken-biryani-isoalated-on-transparent-background-png-removebg-preview.png')} resizeMode="contain" style={{ width: 46, height: 42 }} />
                  ) : (
                    <GlossyFoodSymbol type={food.type} size={Math.min(44, Math.max(38, (screenWidth - 100) / 8))} />
                  )}
                </View>
              ))}
            </View>
          </View>
          </>
          )}

          {activeSection === 'rules' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18, padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#FFF4DE', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#E8B9FF', shadowOpacity: 0.22, shadowRadius: 10, elevation: 5 }}>
              <Text style={{ color: '#76501F', fontSize: 17, fontWeight: '900', marginBottom: 12 }}>LUCKY ELEPHANT RULES</Text>
              {[
                'Each round has 37 seconds for betting, followed by a 10-second drawing animation and a 5-second result display.',
                'The round number and daily winnings reset at midnight India Standard Time (IST).',
                'The eight food symbols are the only bettable choices. Fruit Basket and Chicken Biryani are occasional Founder-triggered special results, never betting tiles.',
                'A Fruit Basket special result pays accepted bets on Apple, Lemon, Strawberry and Mango; a Chicken Biryani special result pays accepted bets on Chicken, Fish, Burger and Half Pizza.',
                'The same winning result appears in the result popup and the recent winning symbols section. When no special result is triggered, one of the eight food symbols is selected randomly.',
                'Choose a coin amount, then tap any food symbol to place a bet.',
                'You can bet on multiple symbols and add repeated bets to the same symbol.',
                'The amount shown on a food cabin is the total of your accepted bets on that symbol.',
                'Rounds and winner selection are shared across all users. Your stake is deducted from your main TALKZY wallet immediately after the server accepts the bet.',
                'If your selected food wins, your accepted bet amount multiplied by that food’s displayed multiplier is credited automatically to your main TALKZY wallet. Losing bets are not refunded.',
                'All wallet deductions and winning payouts are processed once by the server; duplicate requests cannot charge or pay the same bet twice.'
              ].map((rule, index) => (
                <View key={index} style={{ flexDirection: 'row', marginBottom: 10 }}>
                  <Text style={{ color: '#E8C47D', width: 20, fontWeight: '900' }}>{index + 1}.</Text>
                  <Text style={{ color: '#4B3B50', flex: 1, fontSize: 13, lineHeight: 19 }}>{rule}</Text>
                </View>
              ))}
              <View style={{ height: 1, backgroundColor: '#75502F', marginVertical: 8 }} />
              <Text style={{ color: '#E8C47D', fontSize: 14, fontWeight: '900', marginBottom: 8 }}>SYMBOL PAYOUT MULTIPLIERS</Text>
              {FOODS.map(food => (
                <View key={food.name} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
                  <Text style={{ color: '#4B3B50', fontSize: 13, fontWeight: '700' }}>{food.name}</Text>
                  <Text style={{ color: '#FFE3A3', fontSize: 14, fontWeight: '900' }}>{food.multiplier}×</Text>
                </View>
              ))}
            </View>
          )}

          {activeSection === 'history' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18 }}>
              <Text style={{ color: '#76501F', fontSize: 16, fontWeight: '900', textAlign: 'center', marginBottom: 10 }}>GAME HISTORY</Text>
              {historyLoading && historyRows.length === 0 ? (
                <Text style={{ color: '#6E5577', textAlign: 'center', padding: 24 }}>Loading your history…</Text>
              ) : historyError && historyRows.length === 0 ? (
                <Text style={{ color: '#FFD4C8', textAlign: 'center', padding: 20 }}>{historyError}</Text>
              ) : historyRows.length === 0 ? (
                <View style={{ padding: 20, minHeight: 130, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#FFF4DE', justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ color: '#76501F', fontWeight: '900', fontSize: 15 }}>NO COMPLETED BET ROUNDS YET</Text>
                  <Text style={{ color: '#725B79', textAlign: 'center', marginTop: 8, lineHeight: 19 }}>Your completed Lucky Elephant rounds and bets will appear here.</Text>
                </View>
              ) : historyRows.map((item, index) => (
                <View key={String(item.round_number) + '-' + index} style={{ marginBottom: 10, padding: 13, borderRadius: 16, borderWidth: 1.3, borderColor: '#B78A58', backgroundColor: '#FFF4DE' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                    <Text style={{ color: '#76501F', fontWeight: '900', fontSize: 14 }}>ROUND #{item.round_number}</Text>
                    <Text style={{ color: '#725B79', fontSize: 10 }}>{item.started_at ? new Date(item.started_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }) : ''}</Text>
                  </View>
                  {(Array.isArray(item.bets) ? item.bets : []).map((bet, betIndex) => (
                    <View key={bet.food + '-' + betIndex} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
                      <Text style={{ color: '#4B3B50', fontSize: 12 }}>{bet.food === 'Pizza' ? 'Half Pizza' : bet.food}</Text>
                      <Text style={{ color: '#FFE3A3', fontSize: 12, fontWeight: '800' }}>{Number(bet.amount || 0).toLocaleString('en-IN')} coins</Text>
                    </View>
                  ))}
                  <View style={{ height: 1, backgroundColor: '#87603D', marginVertical: 7 }} />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#725B79', fontSize: 12 }}>Winning result: <Text style={{ color: '#76501F', fontWeight: '900' }}>{item.winning_food === 'Fruit Basket' ? 'Fruit Basket (VEG special)' : item.winning_food === 'Chicken Biryani' ? 'Chicken Biryani (NON-VEG special)' : item.winning_food === 'Pizza' ? 'Half Pizza' : item.winning_food || 'Pending'}</Text></Text>
                    {Number(item.winning_amount || 0) > 0 && <Text style={{ color: '#8FF0A5', fontSize: 12, fontWeight: '900' }}>Won {Number(item.winning_amount).toLocaleString('en-IN')}</Text>}
                  </View>
                </View>
              ))}
              {historyError ? <Text style={{ color: '#FFD4C8', textAlign: 'center', marginVertical: 8 }}>{historyError}</Text> : null}
              {historyHasMore && <TouchableOpacity onPress={loadMoreHistory} disabled={historyLoading} style={{ padding: 13, alignItems: 'center' }}><Text style={{ color: '#76501F', fontWeight: '900' }}>{historyLoading ? 'Loading…' : 'LOAD MORE'}</Text></TouchableOpacity>}
            </View>
          )}

          {activeSection === 'top' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18, gap: 10 }}>
              <Text style={{ color: '#76501F', fontSize: 17, fontWeight: '900', textAlign: 'center', marginBottom: 3 }}>TODAY’S TOP WINNERS</Text>
              <Text style={{ color: '#725B79', fontSize: 10, textAlign: 'center', marginBottom: 5 }}>DAILY RANKING · RESETS AT 00:00 IST</Text>
              {topWinners.map((winner, index) => (
                <View key={winner.user_id || index} style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.2, borderColor: index === 0 ? '#E9C36D' : '#8B639F', borderRadius: 15, backgroundColor: '#FFF4DE', padding: 10 }}>
                  <Text style={{ color: '#E9C36D', width: 27, fontSize: 16, fontWeight: '900' }}>{winner.rank || index + 1}</Text>
                  {winner.avatar_url ? (
                    <Image source={{ uri: winner.avatar_url }} style={{ width: 43, height: 43, borderRadius: 22, backgroundColor: '#65452D' }} />
                  ) : (
                    <View style={{ width: 43, height: 43, borderRadius: 22, backgroundColor: '#DDBB80', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#321B13', fontWeight: '900' }}>{String(winner.display_name || 'P').slice(0, 2).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text numberOfLines={1} style={{ color: '#4B3B50', fontSize: 13, fontWeight: '900' }}>{winner.display_name || 'Player'}</Text>
                    <Text style={{ color: '#725B79', fontSize: 10 }}>ID: {winner.talkzy_id || '—'}</Text>
                  </View>
                  <Text style={{ color: '#FFE3A3', fontSize: 12, fontWeight: '900' }}>{Number(winner.coins || 0).toLocaleString('en-IN')} coins</Text>
                </View>
              ))}
              {topWinnersError ? <Text style={{ color: '#FFD4C8', textAlign: 'center', padding: 8 }}>{topWinnersError}</Text> : null}
              {topWinners.length === 0 && !topWinnersLoading && !topWinnersError ? <Text style={{ color: '#725B79', textAlign: 'center', paddingVertical: 28 }}>No winners yet today</Text> : null}
              {topWinnersLoading ? <Text style={{ color: '#725B79', textAlign: 'center', padding: 12 }}>Loading…</Text> : null}
              <TouchableOpacity onPress={loadTopWinners} disabled={topWinnersLoading} style={{ alignSelf: 'center', borderWidth: 1, borderColor: '#B78A58', borderRadius: 12, paddingHorizontal: 22, paddingVertical: 10, marginTop: 4 }}>
                <Text style={{ color: '#FFE3A3', fontWeight: '900', fontSize: 12 }}>{topWinnersLoading ? 'LOADING…' : 'REFRESH'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
        {activeSection === 'game' && phase === 'winner' && winningFood && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,248,232,0.88)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 18 }}>
            <View style={{ width: '100%', maxWidth: 560, borderRadius: 27, borderWidth: 3, borderColor: '#FFE09A', backgroundColor: '#35190F', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 22, shadowColor: '#F8C95E', shadowOpacity: 1, shadowRadius: 30, shadowOffset: { width: 0, height: 0 }, elevation: 26, overflow: 'hidden' }}>
              <View pointerEvents="none" style={{ position: 'absolute', top: 2, left: 8, right: 8, height: 42, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: 'rgba(255,236,183,0.10)' }} />
              <Text style={{ color: '#76501F', fontSize: 14, letterSpacing: 3, textAlign: 'center', marginBottom: 22 }}>ROUND RESULT</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{ color: '#FFE8A6', fontFamily: 'serif', fontWeight: '900', fontSize: 29, textAlign: 'center', marginBottom: 18 }}>{winningFood.special ? '✨ SPECIAL RESULT' : '👑 WINNING FOOD'}</Text>
              <View style={{ alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <View style={{ width: 126, height: 108, alignItems: 'center', justifyContent: 'center' }}>
                  {winningFood.special === 'fruit_basket' ? (
                    <Image source={require('./assets/fruit_basket-removebg-preview.png')} resizeMode="contain" style={{ width: 124, height: 104 }} />
                  ) : winningFood.special === 'chicken_biryani' ? (
                    <Image source={require('./assets/chicken-biryani-isoalated-on-transparent-background-png-removebg-preview.png')} resizeMode="contain" style={{ width: 124, height: 100 }} />
                  ) : (
                    <GlossyFoodSymbol type={winningFood.type} size={112} />
                  )}
                </View>
              </View>
              <Text style={{ color: '#FFE4A6', fontSize: 17, fontWeight: '800', textAlign: 'center', marginBottom: 8 }}>
                {winningFood.special ? winningFood.name + ' — ' + winningFood.category + ' wins' : (winningFood.label || winningFood.name) + ' wins at ' + winningFood.multiplier + '×'}
              </Text>
              {winningFood.special ? (
                <Text style={{ color: '#5E4A39', fontSize: 13, textAlign: 'center', marginBottom: 12 }}>{winningFood.description}</Text>
              ) : null}
              {winningAmount > 0 ? (
                <Text style={{ color: '#5E4A39', fontSize: 17, textAlign: 'center', marginBottom: 20 }}>Your winning amount: {winningAmount.toLocaleString('en-IN')} coins</Text>
              ) : (
                <Text style={{ color: '#5E4A39', fontSize: 17, fontWeight: '800', textAlign: 'center', marginTop: 10, marginBottom: 20 }}>YOU DID NOT WIN THIS ROUND</Text>
              )}
              {roundWinners.length > 0 ? (
                <>
                  <Text style={{ color: '#76501F', fontSize: 14, letterSpacing: 2.2, textAlign: 'center', marginBottom: 14 }}>TOP 3 WINNERS THIS ROUND</Text>
                  <View style={{ flexDirection: 'row', gap: 7, marginBottom: 20 }}>
                    {roundWinners.slice(0, 3).map((winner, index) => (
                      <View key={winner.userId || index} style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: '#8E6339', borderRadius: 13, backgroundColor: '#F5E8CF', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 3 }}>
                        {winner.avatarUrl ? (
                          <Image source={{ uri: winner.avatarUrl }} style={{ width: 43, height: 43, borderRadius: 22, borderWidth: 2, borderColor: '#F3D17D', backgroundColor: '#E8C77D', marginBottom: 7 }} />
                        ) : (
                          <View style={{ width: 43, height: 43, borderRadius: 22, borderWidth: 2, borderColor: '#F3D17D', backgroundColor: '#E8C77D', alignItems: 'center', justifyContent: 'center', marginBottom: 7 }}>
                            <Text style={{ color: '#3C210F', fontSize: 16, fontWeight: '900' }}>{winner.initials || '—'}</Text>
                          </View>
                        )}
                        <Text numberOfLines={1} style={{ color: '#5E4939', fontSize: 12, marginBottom: 5 }}>{winner.name}</Text>
                        <Text style={{ color: '#76501F', fontSize: 12, fontWeight: '900' }}>🪙 {winner.payout.toLocaleString('en-IN')}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : (
                <Text style={{ color: '#5E4A39', fontSize: 17, fontWeight: '800', textAlign: 'center', marginTop: 10, marginBottom: 20 }}>NO ONE WINS IN THIS ROUND</Text>
              )}
              <Text style={{ color: '#76501F', fontSize: 14, textAlign: 'center' }}>Next round starts automatically in {countdown} seconds</Text>
            </View>
          </View>
        )}
      </SafeAreaView>
      </ImageBackground>
    </Modal>
  );
}