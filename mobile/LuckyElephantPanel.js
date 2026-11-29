import React, { useMemo, useState } from 'react';
import {
  Alert, Modal, SafeAreaView, ScrollView, StatusBar, Text,
  TouchableOpacity, View, useWindowDimensions
} from 'react-native';

const GOLD = '#F8D982';
const FOODS = [
  { name: 'Chicken', emoji: '🍗', multiplier: 45 },
  { name: 'Apple', emoji: '🍎', multiplier: 5 },
  { name: 'Lemon', emoji: '🍋', multiplier: 5 },
  { name: 'Strawberry', emoji: '🍓', multiplier: 5 },
  { name: 'Mango', emoji: '🥭', multiplier: 5 },
  { name: 'Fish', emoji: '🐟', multiplier: 10 },
  { name: 'Burger', emoji: '🍔', multiplier: 15 },
  { name: 'Pizza', emoji: '🍕', multiplier: 25 }
];
const COIN_AMOUNTS = [100, 500, 1000, 5000];

function FoodCabin({ food, size, selected, amount, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={{
      position: 'absolute', width: size, height: size, borderRadius: size / 2,
      alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      backgroundColor: '#FFE9A9', borderWidth: 2.5,
      borderColor: selected ? '#FFFBE0' : '#D79B45',
      shadowColor: '#FFD66E', shadowOpacity: 0.85, shadowRadius: 9,
      shadowOffset: { width: 0, height: 5 }, elevation: 12
    }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 2, left: 3, right: 3, height: size * 0.58, borderRadius: size, backgroundColor: 'rgba(255,255,255,0.30)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 5, left: 7, right: 7, bottom: 5, borderRadius: size, borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)' }} />
      <Text style={{ fontSize: size * 0.43, lineHeight: size * 0.49 }}>{food.emoji}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#482044', fontSize: Math.max(10, size * 0.145), fontWeight: '900', maxWidth: '94%' }}>{food.name.toUpperCase()}</Text>
      <Text style={{ color: '#713A35', fontSize: Math.max(10, size * 0.14), fontWeight: '900', marginTop: 1 }}>×{food.multiplier}</Text>
      {amount > 0 && <View style={{ position: 'absolute', bottom: 3, backgroundColor: '#54205F', borderRadius: 9, paddingHorizontal: 5, paddingVertical: 1 }}>
        <Text style={{ color: '#FFF3C5', fontSize: 9, fontWeight: '900' }}>{amount.toLocaleString('en-IN')}</Text>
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

export default function LuckyElephantPanel({ visible, onClose }) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [stake, setStake] = useState(100);
  const [bets, setBets] = useState({});
  const [soundOn, setSoundOn] = useState(true);
  const [paused, setPaused] = useState(false);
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

  const addBet = name => setBets(current => ({ ...current, [name]: (current[name] || 0) + stake }));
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

          <View style={{ alignItems: 'center', marginTop: -3 }}>
            <View style={{ width: wheelSize, height: wheelSize, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: wheelSize * 0.99, height: wheelSize * 0.99, borderRadius: wheelSize, backgroundColor: '#4B1B60', borderWidth: 3, borderColor: '#F9D978', shadowColor: '#F3CE69', shadowOpacity: 0.9, shadowRadius: 18, elevation: 15 }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.94, height: wheelSize * 0.94, borderRadius: wheelSize, borderWidth: 2, borderColor: '#FFE7A0' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.88, height: wheelSize * 0.88, borderRadius: wheelSize, borderWidth: 5, borderColor: '#D7A74E' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.79, height: wheelSize * 0.79, borderRadius: wheelSize, borderWidth: 8, borderColor: '#A94B9E', backgroundColor: '#552068' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.70, height: wheelSize * 0.70, borderRadius: wheelSize, borderWidth: 2, borderColor: 'rgba(255,220,137,0.30)' }} />
              <WheelDots diameter={wheelSize * 0.91} />
              {FOODS.map((food, index) => <View key={'cabin-'+food.name} style={{ position: 'absolute', left: positions[index].left, top: positions[index].top }}>
                <FoodCabin food={food} size={cabinSize} selected={(bets[food.name] || 0) > 0} amount={bets[food.name] || 0} onPress={() => addBet(food.name)} />
              </View>)}
              <View style={{ width: centerSize, height: centerSize, borderRadius: centerSize / 2, backgroundColor: '#552064', borderWidth: 7, borderColor: '#F1D276', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD978', shadowOpacity: 0.8, shadowRadius: 15, elevation: 14 }}>
                <View style={{ position: 'absolute', width: centerSize - 16, height: centerSize - 16, borderRadius: centerSize, borderWidth: 2, borderColor: '#B98547' }} />
                <Text style={{ fontSize: centerSize * 0.53 }}>🐘</Text>
                <Text style={{ color: '#FFE79A', fontSize: 12, fontWeight: '900', letterSpacing: 0.6 }}>LUCKY</Text>
                <Text style={{ color: '#FFE79A', fontSize: 12, fontWeight: '900', letterSpacing: 0.6 }}>ELEPHANT</Text>
              </View>
            </View>
          </View>

          <View style={{ marginHorizontal: 12, marginTop: 5, padding: 12, borderRadius: 18, borderWidth: 1.5, borderColor: '#B78A58', backgroundColor: '#321445' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ color: '#FFE9A5', fontSize: 14, fontWeight: '900' }}>SELECT COIN AMOUNT</Text>
              <Text style={{ color: '#E7D7EC', fontSize: 11 }}>Demo balance: <Text style={{ color: GOLD, fontWeight: '900' }}>10,000</Text></Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 7 }}>
              {COIN_AMOUNTS.map(value => <TouchableOpacity key={value} onPress={() => setStake(value)} style={{ flex: 1, minHeight: 48, borderRadius: 13, borderWidth: stake === value ? 2.5 : 1.2, borderColor: stake === value ? '#FFF1B8' : '#A77B54', backgroundColor: stake === value ? '#F5D47A' : '#4A285B', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD875', shadowOpacity: stake === value ? 0.65 : 0, shadowRadius: 8, elevation: stake === value ? 5 : 0 }}>
                <Text style={{ color: stake === value ? '#4B214F' : '#FFF5E2', fontSize: 15, fontWeight: '900' }}>{value >= 1000 ? (value / 1000) + 'K' : value}</Text>
              </TouchableOpacity>)}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 17 }}>
              <Text style={{ color: '#E8D9EF', fontSize: 13 }}>Selected symbols</Text>
              <Text style={{ color: GOLD, fontSize: 13, fontWeight: '900' }}>{selectedCount} / 8</Text>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
              <Text style={{ color: '#E8D9EF', fontSize: 13 }}>Total coins placed</Text>
              <Text style={{ color: GOLD, fontSize: 13, fontWeight: '900' }}>{total.toLocaleString('en-IN')}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 15 }}>
              <TouchableOpacity onPress={clearBets} style={{ flex: 1, minHeight: 49, borderRadius: 13, backgroundColor: '#56336A', borderWidth: 1.2, borderColor: '#A17CB3', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#FFF1E7', fontSize: 13, fontWeight: '900' }}>CLEAR BETS</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmBets} style={{ flex: 1, minHeight: 49, borderRadius: 13, backgroundColor: '#F5D47A', borderWidth: 1.5, borderColor: '#FFF0B1', alignItems: 'center', justifyContent: 'center', shadowColor: '#F5D47A', shadowOpacity: 0.4, shadowRadius: 7, elevation: 5 }}>
                <Text style={{ color: '#4C2450', fontSize: 13, fontWeight: '900' }}>CONFIRM BETS</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ color: '#E1D0E8', textAlign: 'center', fontSize: 11, lineHeight: 16, marginTop: 12 }}>Tap any symbol to add the selected coin amount. Tap again to increase your bet.</Text>
          </View>
          <Text style={{ color: '#A98AB7', textAlign: 'center', fontSize: 10, fontWeight: '800', marginTop: 13 }}>TALKZY · TALK. CONNECT. BELONG.</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
