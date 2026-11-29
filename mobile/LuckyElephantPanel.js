import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal, SafeAreaView, ScrollView, View, Text, TouchableOpacity,
  StatusBar, useWindowDimensions, Animated, Easing
} from 'react-native';

const GOLD = '#F8D77E';
const CABIN_COLORS = ['#E84B4B', '#F29B38', '#2D9D91', '#536ED8', '#A44EC1', '#D94D83', '#4C9A61', '#D17B37'];
const FOODS = [
  { id: 'apple', name: 'Apple', emoji: '🍎', odds: '2×' },
  { id: 'burger', name: 'Burger', emoji: '🍔', odds: '3×' },
  { id: 'corn', name: 'Corn', emoji: '🌽', odds: '4×' },
  { id: 'grapes', name: 'Grapes', emoji: '🍇', odds: '5×' },
  { id: 'pizza', name: 'Pizza', emoji: '🍕', odds: '6×' },
  { id: 'cake', name: 'Cake', emoji: '🍰', odds: '8×' },
  { id: 'chicken', name: 'Chicken', emoji: '🍗', odds: '10×' },
  { id: 'donut', name: 'Donut', emoji: '🍩', odds: '12×' }
];
const CHIPS = [100, 500, 1000, 5000];

function FoodWheel({ size, spinning, onSelect, selected }) {
  const rotation = useRef(new Animated.Value(0)).current;
  const spinLoop = useRef(null);
  useEffect(() => {
    if (spinning) {
      rotation.setValue(0);
      spinLoop.current = Animated.timing(rotation, {
        toValue: 1, duration: 4200, easing: Easing.out(Easing.cubic), useNativeDriver: true
      });
      spinLoop.current.start();
    } else {
      rotation.stopAnimation();
      rotation.setValue(0);
    }
    return () => rotation.stopAnimation();
  }, [spinning, rotation]);
  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '1440deg'] });
  const center = size / 2;
  const radius = size * 0.365;
  const itemSize = size * 0.205;
  return (
    <View style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: size * 0.98, height: size * 0.98, borderRadius: size, backgroundColor: '#38134D', borderWidth: size * 0.035, borderColor: '#F6C95D', shadowColor: '#FFB8F5', shadowOpacity: 0.85, shadowRadius: 20, elevation: 18 }} />
      <View style={{ position: 'absolute', width: size * 0.91, height: size * 0.91, borderRadius: size, borderWidth: size * 0.025, borderColor: '#FFECAB', backgroundColor: '#63216D' }} />
      <View style={{ position: 'absolute', width: size * 0.84, height: size * 0.84, borderRadius: size, borderWidth: size * 0.018, borderColor: '#E98BD4', backgroundColor: '#9B397F' }} />
      {FOODS.map((food, i) => {
        const angle = (-Math.PI / 2) + (Math.PI * 2 * i) / FOODS.length;
        return <View key={'spoke-' + food.id} style={{ position: 'absolute', left: center - size * 0.009, top: center - size * 0.37, width: size * 0.018, height: size * 0.37, borderRadius: 8, backgroundColor: '#F7D98B', opacity: 0.88, transform: [{ rotate: (angle + Math.PI / 2) + 'rad' }] }} />;
      })}
      {Array.from({ length: 32 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 32;
        const r = size * 0.465;
        return <View key={'bulb' + i} style={{ position: 'absolute', left: center + Math.cos(angle) * r - size * 0.012, top: center + Math.sin(angle) * r - size * 0.012, width: size * 0.024, height: size * 0.024, borderRadius: size, backgroundColor: i % 2 ? '#FFF2B6' : '#FFB7EC', borderWidth: 1, borderColor: '#FFF6D5', shadowColor: '#FFF0B1', shadowOpacity: 1, shadowRadius: 6, elevation: 5 }} />;
      })}
      <Animated.View style={{ position: 'absolute', width: size, height: size, borderRadius: size, transform: [{ rotate: spin }] }}>
        {FOODS.map((food, i) => {
          const angle = (-Math.PI / 2) + (Math.PI * 2 * i) / FOODS.length;
          const x = center + Math.cos(angle) * radius - itemSize / 2;
          const y = center + Math.sin(angle) * radius - itemSize / 2;
          const isSelected = selected === food.id;
          return (
            <TouchableOpacity key={food.id} activeOpacity={0.85} onPress={() => onSelect(food.id)}
              style={{ position: 'absolute', left: x, top: y, width: itemSize * 0.98, height: itemSize * 1.08, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: isSelected ? '#FFE49A' : CABIN_COLORS[i], borderWidth: isSelected ? 3 : 2, borderColor: isSelected ? '#FFFFFF' : '#FFE4A0', shadowColor: '#FFDD85', shadowOpacity: 0.95, shadowRadius: 9, elevation: 9 }}>
              <View style={{ position: 'absolute', top: 3, width: '72%', height: 4, borderRadius: 4, backgroundColor: isSelected ? '#A75B27' : '#FFE7A6', opacity: 0.9 }} />
              <Text style={{ fontSize: itemSize * 0.43 }}>{food.emoji}</Text>
              <Text style={{ color: isSelected ? '#4A164C' : '#FFFFFF', fontSize: 10, fontWeight: '900', textShadowColor: '#45203B', textShadowRadius: 2 }}>{food.odds}</Text>
            </TouchableOpacity>
          );
        })}
      </Animated.View>
      <View style={{ width: size * 0.34, height: size * 0.34, borderRadius: size, backgroundColor: '#F9D989', borderWidth: 4, borderColor: '#FFF1BE', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFE5A0', shadowOpacity: 1, shadowRadius: 18, elevation: 20 }}>
        <View style={{ width: '88%', height: '88%', borderRadius: size, backgroundColor: '#8D3A86', borderWidth: 3, borderColor: '#F5BDE9', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: size * 0.19 }}>🐘</Text>
          <Text style={{ color: '#FFF0B9', fontSize: 8, fontWeight: '900', letterSpacing: 1 }}>LUCKY</Text>
        </View>
      </View>
      <View style={{ position: 'absolute', top: -size * 0.015, width: size * 0.12, height: size * 0.14, backgroundColor: '#FFF0B1', borderWidth: 2, borderColor: '#9D5C20', borderBottomLeftRadius: 15, borderBottomRightRadius: 15, alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
        <Text style={{ color: '#7D2B5D', fontSize: 16, fontWeight: '900' }}>▼</Text>
      </View>
    </View>
  );
}

export default function LuckyElephantPanel({ visible, onClose }) {
  const { width, height } = useWindowDimensions();
  const compact = height < 760;
  const wheelSize = Math.min(width - 46, compact ? 292 : 330);
  const [stake, setStake] = useState(100);
  const [selectedFood, setSelectedFood] = useState('apple');
  const [bets, setBets] = useState({});
  const [spinning, setSpinning] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('game');
  const totalBet = Object.values(bets).reduce((sum, amount) => sum + amount, 0);
  const chosenFood = FOODS.find(food => food.id === selectedFood) || FOODS[0];
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      setSpinning(false);
      return;
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 850, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 850, useNativeDriver: true })
    ]));
    loop.start();
    return () => loop.stop();
  }, [visible, pulse]);

  const addBet = () => {
    if (spinning) return;
    setBets(previous => ({ ...previous, [selectedFood]: (Number(previous[selectedFood]) || 0) + stake }));
  };
  const clearBets = () => setBets({});
  const spinWheel = () => {
    if (spinning || totalBet <= 0) return;
    setSpinning(true);
    const outcome = FOODS[Math.floor(Math.random() * FOODS.length)];
    setTimeout(() => {
      setSpinning(false);
      setLastResult(outcome);
      setHistory(previous => [{ id: Date.now(), food: outcome, bet: totalBet, time: new Date() }, ...previous].slice(0, 12));
      setBets({});
    }, 4300);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#07172E' }}>
        <StatusBar barStyle="light-content" backgroundColor="#07172E" />
        <View style={{ flex: 1, backgroundColor: '#07172E' }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '100%', backgroundColor: '#0B2342' }} />
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 8, backgroundColor: '#E94F55' }} />
          <View style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#102D50', borderBottomWidth: 2, borderBottomColor: '#F2C96C' }}>
            <View>
              <Text style={{ color: '#FFE6A0', fontSize: 21, fontWeight: '900', letterSpacing: 1.2, textShadowColor: '#D76DC7', textShadowRadius: 10 }}>LUCKY ELEPHANT</Text>
              <Text style={{ color: '#A9D7F4', fontSize: 9, letterSpacing: 2, fontWeight: '800' }}>THE CARNIVAL FOOD WHEEL</Text>
            </View>
            <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 22, borderWidth: 1.5, borderColor: '#F4D37C', backgroundColor: '#091B31' }}>
              <Text style={{ color: '#FFE7A2', fontSize: 12, fontWeight: '900' }}>🪙 TALKZY COINS</Text>
              <Text style={{ color: '#FFF4D3', fontSize: 10, textAlign: 'center' }}>Wallet sync pending</Text>
            </View>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close Lucky Elephant" style={{ width: 32, height: 32, borderRadius: 18, borderWidth: 1, borderColor: '#F2D07B', alignItems: 'center', justifyContent: 'center', backgroundColor: '#15385B' }}>
              <Text style={{ color: '#FFE9AE', fontSize: 21, fontWeight: '800', lineHeight: 23 }}>×</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingTop: 8, gap: 8 }}>
            {['game', 'history'].map(key => (
              <TouchableOpacity key={key} onPress={() => setTab(key)} style={{ flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: tab === key ? '#FFF0B5' : '#9E5E9B', backgroundColor: tab === key ? '#D94E52' : '#12385B' }}>
                <Text style={{ color: tab === key ? '#FFF8D8' : '#E7BCE5', textAlign: 'center', fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>{key === 'game' ? '🎡 PLAY' : '📜 HISTORY'}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {tab === 'game' ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 18, alignItems: 'center' }}>
              <View style={{ marginTop: 8, marginBottom: 5, alignItems: 'center' }}>
                <Text style={{ color: '#FFE6A0', fontSize: 15, fontWeight: '900', letterSpacing: 1.4 }}>SPIN THE FOOD WHEEL</Text>
                <Text style={{ color: '#E7B5DF', fontSize: 10, marginTop: 2 }}>Pick your lucky food and place your bet</Text>
              </View>
              <View style={{ width: wheelSize + 18, paddingVertical: 8, borderRadius: wheelSize, backgroundColor: '#102C4D', borderWidth: 3, borderColor: '#F3CE75', shadowColor: '#FFB5E8', shadowOpacity: 0.65, shadowRadius: 18, elevation: 12 }}>
                <FoodWheel size={wheelSize} spinning={spinning} selected={selectedFood} onSelect={setSelectedFood} />
              </View>
              <View style={{ width: '100%', paddingHorizontal: 14, marginTop: 9 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
                  <Text style={{ color: '#FFE8AD', fontSize: 12, fontWeight: '900' }}>SELECT BET AMOUNT</Text>
                  <Text style={{ color: '#F2C7E8', fontSize: 10 }}>Selected: {chosenFood.emoji} {chosenFood.name}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 7 }}>
                  {CHIPS.map(amount => (
                    <TouchableOpacity key={amount} onPress={() => setStake(amount)} style={{ flex: 1, paddingVertical: 10, borderRadius: 9, borderWidth: 1.5, borderColor: stake === amount ? '#FFF3BA' : '#A75E9B', backgroundColor: stake === amount ? '#F0CB76' : '#491B59' }}>
                      <Text style={{ color: stake === amount ? '#4B1C4A' : '#FFE9C2', textAlign: 'center', fontSize: 11, fontWeight: '900' }}>{amount.toLocaleString('en-IN')}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 9 }}>
                  <TouchableOpacity onPress={addBet} disabled={spinning} style={{ flex: 1, borderRadius: 10, paddingVertical: 12, backgroundColor: '#D84D55', borderWidth: 1.5, borderColor: '#F7D88B', alignItems: 'center' }}>
                    <Text style={{ color: '#FFF4D4', fontWeight: '900', fontSize: 13 }}>＋ ADD BET</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={clearBets} disabled={spinning} style={{ paddingHorizontal: 16, borderRadius: 10, paddingVertical: 12, backgroundColor: '#102D50', borderWidth: 1, borderColor: '#B879A9', alignItems: 'center' }}>
                    <Text style={{ color: '#EBC7E6', fontWeight: '900', fontSize: 12 }}>CLEAR</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ marginTop: 9, padding: 10, borderRadius: 12, backgroundColor: '#351341', borderWidth: 1, borderColor: '#B879A9' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: '#FFE7A8', fontSize: 11, fontWeight: '900' }}>YOUR BETS</Text>
                    <Text style={{ color: '#FFF1C4', fontSize: 12, fontWeight: '900' }}>TOTAL  🪙 {totalBet.toLocaleString('en-IN')}</Text>
                  </View>
                  {Object.keys(bets).length ? Object.entries(bets).map(([id, amount]) => {
                    const food = FOODS.find(item => item.id === id);
                    return <View key={id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6 }}>
                      <Text style={{ color: '#F4D8EE', fontSize: 11 }}>{food?.emoji} {food?.name}</Text>
                      <Text style={{ color: '#FFE7A8', fontSize: 11, fontWeight: '800' }}>🪙 {Number(amount).toLocaleString('en-IN')}</Text>
                    </View>;
                  }) : <Text style={{ color: '#CFAFD0', fontSize: 10, marginTop: 6 }}>Choose a food and add a bet to build your round.</Text>}
                </View>
                {lastResult && <View style={{ marginTop: 9, padding: 9, borderRadius: 11, borderWidth: 1.5, borderColor: '#FFE39B', backgroundColor: '#174B69', alignItems: 'center' }}>
                  <Text style={{ color: '#FFE9B1', fontSize: 10, fontWeight: '900', letterSpacing: 1 }}>LAST RESULT</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900', marginTop: 2 }}>{lastResult.emoji} {lastResult.name}</Text>
                </View>}
                <TouchableOpacity onPress={spinWheel} disabled={spinning || totalBet <= 0} style={{ marginTop: 10, borderRadius: 13, paddingVertical: 14, alignItems: 'center', backgroundColor: spinning || totalBet <= 0 ? '#76516F' : '#F4D17A', borderWidth: 2, borderColor: '#FFF0B4', opacity: spinning || totalBet <= 0 ? 0.65 : 1, shadowColor: '#FFE6A1', shadowOpacity: 0.7, shadowRadius: 10, elevation: 8 }}>
                  <Text style={{ color: '#4A1B4D', fontSize: 16, fontWeight: '900', letterSpacing: 2 }}>{spinning ? '🎡 SPINNING…' : '🎡 SPIN WHEEL'}</Text>
                </TouchableOpacity>
                <Text style={{ color: '#CFAFD0', textAlign: 'center', fontSize: 9, marginTop: 6 }}>Preview panel · wallet, round settlement and payouts are not connected yet.</Text>
              </View>
            </ScrollView>
          ) : (
            <ScrollView contentContainerStyle={{ padding: 14 }}>
              <Text style={{ color: '#FFE8AD', fontSize: 15, fontWeight: '900', marginBottom: 10 }}>MY RECENT ROUNDS</Text>
              {history.length ? history.map((item, index) => (
                <View key={item.id} style={{ padding: 12, marginBottom: 8, borderRadius: 11, borderWidth: 1, borderColor: '#A75E9B', backgroundColor: '#3B174D', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View><Text style={{ color: '#FFF0BC', fontWeight: '900', fontSize: 12 }}>Round {history.length - index}</Text><Text style={{ color: '#DABBDD', fontSize: 9, marginTop: 3 }}>{item.time.toLocaleTimeString()}</Text></View>
                  <Text style={{ color: '#FFE8AD', fontSize: 15, fontWeight: '900' }}>{item.food.emoji} {item.food.name}</Text>
                  <Text style={{ color: '#E8C5DF', fontSize: 10 }}>Bet {item.bet.toLocaleString('en-IN')}</Text>
                </View>
              )) : <Text style={{ color: '#DABBDD', fontSize: 11 }}>Your round history will appear here during testing.</Text>}
            </ScrollView>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
