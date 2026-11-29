import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Modal, SafeAreaView, ScrollView, StatusBar, Text,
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
  { name: 'Pizza', type: 'pizza', multiplier: 25 }
];
const COIN_AMOUNTS = [100, 500, 1000, 5000];

function GlossyFoodSymbol({ type, size }) {
  const w = size * 0.66;
  const h = size * 0.50;
  const base = { position: 'absolute', alignItems: 'center', justifyContent: 'center' };
  const shine = { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.58)', borderRadius: 99 };
  const seed = (left, top, rotate = '0deg') => <View key={left + '-' + top} style={{ position: 'absolute', left, top, width: 3, height: 5, borderRadius: 3, backgroundColor: '#FFE9A5', transform: [{ rotate }] }} />;
  let art = null;

  if (type === 'chicken') art = <>
    <View style={[base, { width: w * .70, height: h * .66, left: w * .08, top: h * .13, borderRadius: 99, backgroundColor: '#A84418', transform: [{ rotate: '-38deg' }], shadowColor: '#71300F', shadowOpacity: .65, shadowRadius: 5, elevation: 7 }]} />
    <View style={[base, { width: w * .65, height: h * .59, left: w * .10, top: h * .08, borderRadius: 99, backgroundColor: '#F59A32', transform: [{ rotate: '-38deg' }] }]} />
    <View style={[shine, { width: w * .35, height: h * .12, left: w * .17, top: h * .17, transform: [{ rotate: '-42deg' }] }]} />
    <View style={{ position: 'absolute', width: w * .34, height: h * .13, right: w * .00, top: h * .61, borderRadius: 9, backgroundColor: '#FFF0D0', transform: [{ rotate: '-38deg' }] }} />
    <View style={{ position: 'absolute', width: w * .17, height: w * .17, right: w * .00, top: h * .55, borderRadius: 99, backgroundColor: '#FFF5E3', borderWidth: 2, borderColor: '#D9B98A' }} />
    <View style={{ position: 'absolute', width: w * .17, height: w * .17, right: w * .02, top: h * .72, borderRadius: 99, backgroundColor: '#FFF5E3', borderWidth: 2, borderColor: '#D9B98A' }} />
  </>;
  if (type === 'apple') art = <>
    <View style={[base, { width: w * .74, height: h * .78, left: w * .12, top: h * .18, borderRadius: 30, backgroundColor: '#9D1022', shadowColor: '#650914', shadowOpacity: .7, shadowRadius: 5, elevation: 7 }]} />
    <View style={[base, { width: w * .68, height: h * .70, left: w * .14, top: h * .14, borderRadius: 30, backgroundColor: '#F32339' }]} />
    <View style={[shine, { width: w * .19, height: h * .42, left: w * .24, top: h * .20, transform: [{ rotate: '18deg' }] }]} />
    <View style={{ position: 'absolute', width: 5, height: h * .20, left: w * .49, top: 0, backgroundColor: '#70401D', borderRadius: 4, transform: [{ rotate: '8deg' }] }} />
    <View style={{ position: 'absolute', width: w * .25, height: h * .14, left: w * .51, top: h * .02, backgroundColor: '#42A83D', borderRadius: 99, transform: [{ rotate: '-28deg' }] }} />
  </>;
  if (type === 'lemon') art = <>
    <View style={[base, { width: w * .92, height: h * .58, left: w * .03, top: h * .23, borderRadius: 99, backgroundColor: '#B8790B', transform: [{ rotate: '-24deg' }], shadowColor: '#8A5A08', shadowOpacity: .6, shadowRadius: 5, elevation: 6 }]} />
    <View style={[base, { width: w * .88, height: h * .55, left: w * .04, top: h * .17, borderRadius: 99, backgroundColor: '#FFD72F', transform: [{ rotate: '-24deg' }] }]} />
    <View style={[shine, { width: w * .48, height: h * .12, left: w * .20, top: h * .25, transform: [{ rotate: '-24deg' }] }]} />
    <View style={{ position: 'absolute', width: 8, height: 8, left: 2, top: h * .39, borderRadius: 99, backgroundColor: '#FFF09B' }} />
    <View style={{ position: 'absolute', width: 8, height: 8, right: 2, top: h * .15, borderRadius: 99, backgroundColor: '#FFF09B' }} />
  </>;
  if (type === 'strawberry') art = <>
    <View style={[base, { width: w * .70, height: h * .84, left: w * .15, top: h * .10, borderRadius: 28, backgroundColor: '#9F1029', transform: [{ rotate: '8deg' }], shadowColor: '#69091D', shadowOpacity: .7, shadowRadius: 5, elevation: 7 }]} />
    <View style={[base, { width: w * .65, height: h * .77, left: w * .17, top: h * .06, borderRadius: 26, backgroundColor: '#F52C48', transform: [{ rotate: '8deg' }] }]} />
    <View style={[shine, { width: w * .18, height: h * .40, left: w * .27, top: h * .15, transform: [{ rotate: '20deg' }] }]} />
    {seed(w * .32, h * .48, '-20deg')}{seed(w * .52, h * .39, '20deg')}{seed(w * .40, h * .67, '10deg')}{seed(w * .61, h * .61, '-20deg')}
    <View style={{ position: 'absolute', width: w * .24, height: h * .16, left: w * .23, top: 0, borderRadius: 99, backgroundColor: '#279344', transform: [{ rotate: '-28deg' }] }} />
    <View style={{ position: 'absolute', width: w * .24, height: h * .16, left: w * .46, top: h * .01, borderRadius: 99, backgroundColor: '#42B34A', transform: [{ rotate: '28deg' }] }} />
  </>;
  if (type === 'mango') art = <>
    <View style={[base, { width: w * .72, height: h * .91, left: w * .12, top: h * .04, borderRadius: 99, backgroundColor: '#B54C13', transform: [{ rotate: '32deg' }], shadowColor: '#74300C', shadowOpacity: .65, shadowRadius: 5, elevation: 7 }]} />
    <View style={[base, { width: w * .67, height: h * .86, left: w * .13, top: h * .01, borderRadius: 99, backgroundColor: '#FFB52F', transform: [{ rotate: '32deg' }] }]} />
    <View style={[shine, { width: w * .17, height: h * .48, left: w * .30, top: h * .13, transform: [{ rotate: '32deg' }] }]} />
    <View style={{ position: 'absolute', width: w * .31, height: h * .15, right: w * .03, top: h * .02, borderRadius: 99, backgroundColor: '#3D9C42', transform: [{ rotate: '-30deg' }] }} />
  </>;
  if (type === 'fish') art = <>
    <View style={{ position: 'absolute', left: 0, top: h * .27, width: 0, height: 0, borderTopWidth: h * .22, borderBottomWidth: h * .22, borderRightWidth: w * .30, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: '#187B9A' }} />
    <View style={[base, { width: w * .75, height: h * .65, left: w * .20, top: h * .17, borderRadius: 99, backgroundColor: '#16718E', shadowColor: '#06475D', shadowOpacity: .7, shadowRadius: 5, elevation: 7 }]} />
    <View style={[base, { width: w * .70, height: h * .60, left: w * .20, top: h * .13, borderRadius: 99, backgroundColor: '#46C2D7' }]} />
    <View style={[shine, { width: w * .40, height: h * .12, left: w * .32, top: h * .20 }]} />
    <View style={{ position: 'absolute', width: 7, height: 7, right: w * .13, top: h * .37, borderRadius: 99, backgroundColor: '#17344A', borderWidth: 1.5, borderColor: '#FFFFFF' }} />
    <View style={{ position: 'absolute', width: w * .22, height: h * .13, left: w * .46, bottom: h * .10, backgroundColor: '#1687A4', borderRadius: 99, transform: [{ rotate: '-25deg' }] }} />
  </>;
  if (type === 'burger') art = <>
    <View style={[base, { width: w * .88, height: h * .27, left: w * .06, top: h * .08, borderRadius: 99, backgroundColor: '#9A4B17', shadowColor: '#6B2D0A', shadowOpacity: .65, shadowRadius: 5, elevation: 7 }]} />
    <View style={[base, { width: w * .88, height: h * .26, left: w * .06, top: h * .03, borderRadius: 99, backgroundColor: '#F6B94F' }]} />
    <View style={{ position: 'absolute', width: w * .86, height: h * .11, left: w * .07, top: h * .30, borderRadius: 8, backgroundColor: '#4C9D37' }} />
    <View style={{ position: 'absolute', width: w * .85, height: h * .16, left: w * .07, top: h * .39, borderRadius: 9, backgroundColor: '#F2C83D' }} />
    <View style={{ position: 'absolute', width: w * .86, height: h * .18, left: w * .07, top: h * .49, borderRadius: 10, backgroundColor: '#8D3D1D' }} />
    <View style={{ position: 'absolute', width: w * .88, height: h * .20, left: w * .06, top: h * .60, borderRadius: 99, backgroundColor: '#D77C25' }} />
    <View style={[shine, { width: w * .43, height: h * .07, left: w * .23, top: h * .09 }]} />
    <View style={{ position: 'absolute', width: 4, height: 4, left: w * .30, top: h * .14, borderRadius: 99, backgroundColor: '#FFF3C8' }} />
    <View style={{ position: 'absolute', width: 4, height: 4, left: w * .52, top: h * .12, borderRadius: 99, backgroundColor: '#FFF3C8' }} />
  </>;
  if (type === 'pizza') art = <>
    <View style={{ position: 'absolute', left: w * .12, top: h * .05, width: 0, height: 0, borderLeftWidth: w * .40, borderRightWidth: w * .40, borderBottomWidth: h * .90, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#A94B19', transform: [{ rotate: '0deg' }] }} />
    <View style={{ position: 'absolute', left: w * .16, top: h * .08, width: 0, height: 0, borderLeftWidth: w * .35, borderRightWidth: w * .35, borderBottomWidth: h * .79, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#F7C44F' }} />
    <View style={[shine, { width: w * .22, height: h * .33, left: w * .38, top: h * .23, transform: [{ rotate: '8deg' }] }]} />
    <View style={{ position: 'absolute', width: 11, height: 11, left: w * .35, top: h * .42, borderRadius: 99, backgroundColor: '#D92D30', borderWidth: 2, borderColor: '#F68A55' }} />
    <View style={{ position: 'absolute', width: 10, height: 10, left: w * .53, top: h * .61, borderRadius: 99, backgroundColor: '#D92D30', borderWidth: 2, borderColor: '#F68A55' }} />
    <View style={{ position: 'absolute', width: 9, height: 9, left: w * .28, top: h * .67, borderRadius: 99, backgroundColor: '#D92D30', borderWidth: 2, borderColor: '#F68A55' }} />
  </>;

  return <View pointerEvents="none" style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>{art}</View>;
}


function FoodCabin({ food, size, selected, highlighted, amount, onPress }) {
  const innerSize = size - 12;
  const ringSize = size - 22;
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={{
      position: 'absolute', width: size, height: size,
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
      <View style={{ position: 'absolute', left: width * 0.2, top: height * 0.12, width: width * 0.22, height: height * 0.48, borderRadius: 99, backgroundColor: highlight, opacity: 0.62, transform: [{ rotate: '18deg' }] }} />
      <View style={{ position: 'absolute', right: width * 0.12, bottom: height * 0.16, width: width * 0.16, height: height * 0.12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.25)' }} />
    </View>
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

function FoodSideShowcase({ screenWidth }) {
  const artSize = Math.max(84, Math.min(116, screenWidth * 0.25));
  const plate = { width: artSize + 18, height: artSize + 13, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#3B174A', borderWidth: 1.5, borderColor: '#D9AD64', shadowColor: '#F7CF78', shadowOpacity: 0.55, shadowRadius: 10, elevation: 8 };
  return (
    <View style={{ marginHorizontal: 16, marginTop: 1, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={[plate, { transform: [{ rotate: '-3deg' }] }]}><PremiumFruitBasket size={artSize} /></View>
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 5 }}>
        <Text style={{ color: '#E8C77D', fontSize: 9, fontWeight: '900', letterSpacing: 1.3 }}>LUCKY ELEPHANT</Text>
        <View style={{ width: 34, height: 2, borderRadius: 2, marginTop: 5, backgroundColor: '#D5A451' }} />
      </View>
      <View style={[plate, { transform: [{ rotate: '3deg' }] }]}><PremiumWholePizza size={artSize} /></View>
    </View>
  );
}


export default function LuckyElephantPanel({ visible, onClose }) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [stake, setStake] = useState(100);
  const [bets, setBets] = useState({});
  const [soundOn, setSoundOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [countdown, setCountdown] = useState(37);
  const [phase, setPhase] = useState('betting');
  const [winningFood, setWinningFood] = useState(null);
  const [winningAmount, setWinningAmount] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [drawingIndex, setDrawingIndex] = useState(-1);
  const [activeSection, setActiveSection] = useState('game');
  const phaseRef = useRef(phase);
  const betsRef = useRef(bets);
  phaseRef.current = phase;
  betsRef.current = bets;

  useEffect(() => {
    if (!visible) {
      setCountdown(37);
      setPhase('betting');
      setWinningFood(null);
      setWinningAmount(0);
      setRoundNumber(1);
      setBets({});
      return undefined;
    }
    if (paused) return undefined;
    const timer = setInterval(() => {
      setCountdown(value => {
        if (value > 1) return value - 1;
        if (phaseRef.current === 'betting') {
          const winner = FOODS[Math.floor(Math.random() * FOODS.length)];
          const userBet = Number(betsRef.current[winner.name] || 0);
          setWinningFood(winner);
          setWinningAmount(userBet * winner.multiplier);
          setPhase('drawing');
          return 10;
        }
        if (phaseRef.current === 'drawing') {
          setPhase('winner');
          return 5;
        }
        setPhase('betting');
        setWinningFood(null);
        setWinningAmount(0);
        setBets({});
        setRoundNumber(value => value + 1);
        return 37;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, paused]);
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
  const cabinSize = Math.max(72, Math.min(158, wheelSize * 0.235));
  const centerSize = wheelSize * 0.34;
  const wheelCenter = wheelSize / 2;
  const orbit = wheelSize * 0.395;
  const total = Object.values(bets).reduce((sum, value) => sum + value, 0);
  const selectedCount = Object.values(bets).filter(value => value > 0).length;
  const positions = useMemo(() => FOODS.map((food, index) => {
    const angle = (Math.PI * 2 * index / FOODS.length) - Math.PI / 2;
    return { left: wheelCenter + Math.cos(angle) * orbit - cabinSize / 2, top: wheelCenter + Math.sin(angle) * orbit - cabinSize / 2 };
  }), [wheelCenter, orbit, cabinSize]);

  const addBet = name => {
    if (phase !== 'betting') return;
    setBets(current => ({ ...current, [name]: (current[name] || 0) + stake }));
  };
  const clearBets = () => setBets({});
  const confirmBets = () => Alert.alert(
    'Betting not connected yet',
    'The panel design is being completed first. Live rounds, wallet deductions and payouts will be connected later.'
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#10051D" />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#210B35' }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 14, backgroundColor: '#210B35' }}>
          <View style={{ minHeight: 166, paddingHorizontal: 18, paddingTop: 12, alignItems: 'center', backgroundColor: '#28103F' }}>
            <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: GOLD, fontSize: 22, fontWeight: '900', letterSpacing: 1.8 }}>✦ TALKZY ✦</Text>
              <View style={{ borderWidth: 1, borderColor: '#A984B4', borderRadius: 24, paddingHorizontal: 14, paddingVertical: 7 }}>
                <Text style={{ color: '#EADCF2', fontSize: 11, fontWeight: '800' }}>LUCKY ELEPHANT</Text>
              </View>
            </View>
            <View style={{ position: 'absolute', top: 18, left: 14 }}>
              <TouchableOpacity onPress={() => setPaused(value => !value)} style={{ width: 42, height: 42, borderRadius: 24, backgroundColor: '#321344', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#FFF2D0', fontSize: 19 }}>{paused ? '▶' : 'Ⅱ'}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ position: 'absolute', top: 18, right: 14 }}>
              <TouchableOpacity onPress={() => setSoundOn(value => !value)} style={{ width: 42, height: 42, borderRadius: 24, backgroundColor: '#321344', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#FFF2D0', fontSize: 19 }}>{soundOn ? '◖))' : '×'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ color: GOLD, fontSize: Math.min(34, screenWidth * 0.075), fontWeight: '900', letterSpacing: 1.1, marginTop: 18, textShadowColor: '#A96E32', textShadowRadius: 8 }}>LUCKY ELEPHANT</Text>
            <Text style={{ color: '#E8D9EF', fontSize: 13, marginTop: 2 }}>Carnival wheel · Pick your lucky symbol</Text>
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
            <View style={{ flex: 1, minHeight: 76, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 15, borderWidth: 1.3, borderColor: '#B78A58', backgroundColor: '#321445', justifyContent: 'center' }}>
              <Text style={{ color: '#D9B8E4', fontSize: 10, fontWeight: '900', letterSpacing: 0.7 }}>TOTAL COINS</Text>
              <Text style={{ color: '#FFE9A5', fontSize: 21, fontWeight: '900', marginTop: 5 }}>{total.toLocaleString('en-IN')}</Text>
            </View>
            <View style={{ flex: 1, minHeight: 76, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 15, borderWidth: 1.3, borderColor: '#B78A58', backgroundColor: '#321445', justifyContent: 'center' }}>
              <Text style={{ color: '#D9B8E4', fontSize: 10, fontWeight: '900', letterSpacing: 0.7 }}>TODAY'S WINNING</Text>
              <Text style={{ color: '#FFE9A5', fontSize: 21, fontWeight: '900', marginTop: 5 }}>0</Text>
              <Text style={{ color: '#BFA5CC', fontSize: 9, marginTop: 1 }}>Awaiting live results</Text>
            </View>
          </View>

          <View style={{ alignItems: 'center', marginTop: -3 }}>
            <View style={{ width: wheelSize, height: wheelSize, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: wheelSize * 0.99, height: wheelSize * 0.99, borderRadius: wheelSize, backgroundColor: '#4B1B60', borderWidth: 3, borderColor: '#F9D978', shadowColor: '#F3CE69', shadowOpacity: 0.9, shadowRadius: 18, elevation: 15 }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.94, height: wheelSize * 0.94, borderRadius: wheelSize, borderWidth: 2, borderColor: '#FFE7A0' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.88, height: wheelSize * 0.88, borderRadius: wheelSize, borderWidth: 5, borderColor: '#D7A74E' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.79, height: wheelSize * 0.79, borderRadius: wheelSize, borderWidth: 8, borderColor: '#A94B9E', backgroundColor: '#552068' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.70, height: wheelSize * 0.70, borderRadius: wheelSize, borderWidth: 2, borderColor: 'rgba(255,220,137,0.30)' }} />
              <WheelDots diameter={wheelSize * 0.91} />
              {FOODS.map((food, index) => <View key={'cabin-'+food.name} style={{ position: 'absolute', left: positions[index].left, top: positions[index].top }}>
                <FoodCabin food={food} size={cabinSize} selected={(bets[food.name] || 0) > 0} highlighted={phase === 'drawing' && drawingIndex === index} amount={bets[food.name] || 0} onPress={() => addBet(food.name)} />
              </View>)}
              <View style={{ width: centerSize, height: centerSize, borderRadius: centerSize / 2, backgroundColor: '#552064', borderWidth: 7, borderColor: '#F1D276', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD978', shadowOpacity: 0.8, shadowRadius: 15, elevation: 14 }}>
                <View style={{ position: 'absolute', width: centerSize - 16, height: centerSize - 16, borderRadius: centerSize, borderWidth: 2, borderColor: '#B98547' }} />
                <Text style={{ fontSize: centerSize * 0.53 }}>🐘</Text>
                <View style={{ marginTop: 1, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: '#2A0D3D', borderWidth: 1.5, borderColor: '#E7BD61', minWidth: centerSize * 0.58, alignItems: 'center', shadowColor: '#FFD978', shadowOpacity: 0.55, shadowRadius: 6, elevation: 5 }}>
                  <Text style={{ color: '#FFE79A', fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>{phase === 'betting' ? 'BET TIME' : phase === 'drawing' ? 'DRAWING' : 'RESULT'}</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: Math.max(17, centerSize * 0.17), fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: 1 }}>{'00:' + String(countdown).padStart(2, '0')}</Text>
                </View>
              </View>
            </View>
          </View>

          <FoodSideShowcase screenWidth={screenWidth} />

          <View style={{ marginHorizontal: 12, marginTop: 5, padding: 12, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#321445', opacity: phase === 'betting' ? 1 : 0.72 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ color: '#FFE9A5', fontSize: 14, fontWeight: '900' }}>SELECT COIN AMOUNT</Text>
              <Text style={{ color: '#E7D7EC', fontSize: 11 }}>Demo balance: <Text style={{ color: GOLD, fontWeight: '900' }}>10,000</Text></Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 7 }}>
              {COIN_AMOUNTS.map(value => <TouchableOpacity key={value} disabled={phase !== 'betting'} onPress={() => setStake(value)} style={{ flex: 1, minHeight: 48, borderRadius: 13, borderWidth: stake === value ? 2.5 : 1.2, borderColor: stake === value ? '#FFF1B8' : '#A77B54', backgroundColor: stake === value ? '#F5D47A' : '#4A285B', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD875', shadowOpacity: stake === value ? 0.65 : 0, shadowRadius: 8, elevation: stake === value ? 5 : 0 }}>
                <Text style={{ color: stake === value ? '#4B214F' : '#FFF5E2', fontSize: 15, fontWeight: '900' }}>{value >= 1000 ? (value / 1000) + 'K' : value}</Text>
              </TouchableOpacity>)}
            </View>
          </View>

          <View style={{ marginHorizontal: 12, marginTop: 10, marginBottom: 8, padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#321445' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ color: '#FFE9A5', fontSize: 14, fontWeight: '900', letterSpacing: 0.6 }}>RECENT WINNING</Text>
              <Text style={{ color: '#D9B8E4', fontSize: 10, fontWeight: '800' }}>LATEST RESULTS</Text>
            </View>
            <View style={{ minHeight: 76, borderRadius: 13, borderWidth: 1, borderColor: '#79518A', backgroundColor: '#281036', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 14 }}>
              <Text style={{ color: '#FFE3A0', fontSize: 13, fontWeight: '800' }}>No winning results yet</Text>
              <Text style={{ color: '#D7C3DF', fontSize: 11, marginTop: 5, textAlign: 'center' }}>Recent round winners will appear here when live game results are connected.</Text>
            </View>
          </View>
          </>
          )}

          {activeSection === 'rules' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18, padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#321445' }}>
              <Text style={{ color: '#FFE9A5', fontSize: 17, fontWeight: '900', marginBottom: 12 }}>LUCKY ELEPHANT RULES</Text>
              {[
                'Each round has 37 seconds for betting, followed by a 10-second drawing animation and a 5-second result display.',
                'Choose a coin amount, then tap any food symbol to place a bet.',
                'You can bet on multiple symbols and add repeated bets to the same symbol.',
                'The amount shown on a food cabin is the total of your bets on that symbol.',
                'Round timing and winner selection currently run as a local demo only; live betting, wallet deductions, shared results and payouts are not connected yet.'
              ].map((rule, index) => (
                <View key={index} style={{ flexDirection: 'row', marginBottom: 10 }}>
                  <Text style={{ color: '#E8C47D', width: 20, fontWeight: '900' }}>{index + 1}.</Text>
                  <Text style={{ color: '#F3EBDD', flex: 1, fontSize: 13, lineHeight: 19 }}>{rule}</Text>
                </View>
              ))}
              <View style={{ height: 1, backgroundColor: '#75502F', marginVertical: 8 }} />
              <Text style={{ color: '#E8C47D', fontSize: 14, fontWeight: '900', marginBottom: 8 }}>SYMBOL PAYOUT MULTIPLIERS</Text>
              {FOODS.map(food => (
                <View key={food.name} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
                  <Text style={{ color: '#F3EBDD', fontSize: 13, fontWeight: '700' }}>{food.name}</Text>
                  <Text style={{ color: '#FFE3A3', fontSize: 14, fontWeight: '900' }}>{food.multiplier}×</Text>
                </View>
              ))}
            </View>
          )}

          {activeSection === 'history' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18, padding: 16, minHeight: 150, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#321445', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFE9A5', fontSize: 16, fontWeight: '900' }}>GAME HISTORY</Text>
              <Text style={{ color: '#D7C3DF', fontSize: 12, marginTop: 9, textAlign: 'center', lineHeight: 19 }}>Round history will appear here when Lucky Elephant is connected to live game records.</Text>
              <Text style={{ color: '#BFA5CC', fontSize: 10, marginTop: 5 }}>No live history is available in this prototype yet.</Text>
            </View>
          )}

          {activeSection === 'top' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18, padding: 16, minHeight: 150, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#321445', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFE9A5', fontSize: 16, fontWeight: '900' }}>TODAY'S HIGHEST WINNER</Text>
              <Text style={{ color: '#D7C3DF', fontSize: 12, marginTop: 9, textAlign: 'center', lineHeight: 19 }}>Today's highest winner and daily ranking will appear here when live winner records are connected.</Text>
              <Text style={{ color: '#BFA5CC', fontSize: 10, marginTop: 5 }}>Daily ranking resets at 00:00 IST once connected.</Text>
            </View>
          )}
        </ScrollView>
        {activeSection === 'game' && phase === 'winner' && winningFood && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.84)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 18 }}>
            <View style={{ width: '100%', maxWidth: 560, borderRadius: 27, borderWidth: 3, borderColor: '#FFE09A', backgroundColor: '#35190F', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 22, shadowColor: '#F8C95E', shadowOpacity: 1, shadowRadius: 30, shadowOffset: { width: 0, height: 0 }, elevation: 26, overflow: 'hidden' }}>
              <View pointerEvents="none" style={{ position: 'absolute', top: 2, left: 8, right: 8, height: 42, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: 'rgba(255,236,183,0.10)' }} />
              <Text style={{ color: '#D9B777', fontSize: 14, letterSpacing: 3, textAlign: 'center', marginBottom: 22 }}>ROUND RESULT</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{ color: '#FFE8A6', fontFamily: 'serif', fontWeight: '900', fontSize: 29, textAlign: 'center', marginBottom: 18 }}>👑 WINNING FOOD</Text>
              <View style={{ alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <View style={{ width: 112, height: 96, alignItems: 'center', justifyContent: 'center' }}>
                  <GlossyFoodSymbol type={winningFood.type} size={112} />
                </View>
              </View>
              <Text style={{ color: '#FFE4A6', fontSize: 17, fontWeight: '800', textAlign: 'center', marginBottom: 8 }}>{winningFood.name} wins at {winningFood.multiplier}×</Text>
              {winningAmount > 0 ? (
                <Text style={{ color: '#F1D5A4', fontSize: 17, textAlign: 'center', marginBottom: 20 }}>Your winning amount: {winningAmount.toLocaleString('en-IN')} coins</Text>
              ) : (
                <Text style={{ color: '#F1D5A4', fontSize: 17, fontWeight: '800', textAlign: 'center', marginTop: 10, marginBottom: 20 }}>YOU DID NOT WIN THIS ROUND</Text>
              )}
              <Text style={{ color: '#D9B777', fontSize: 14, textAlign: 'center', marginBottom: 8 }}>Round {roundNumber} · Next round starts automatically in {countdown} seconds</Text>
              <Text style={{ color: '#BFA5CC', fontSize: 10, textAlign: 'center', letterSpacing: 0.7 }}>DEMO ROUND · LIVE RESULTS AND PAYOUTS NOT CONNECTED</Text>
            </View>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}
