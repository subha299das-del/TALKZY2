import React, { useState } from 'react';
import { Modal, SafeAreaView, ScrollView, View, Text, TouchableOpacity, StatusBar, Alert } from 'react-native';

const GOLD = '#FFD45B';
const GOLD_DARK = '#A85B13';
const RED = '#8E061A';
const REEL_SYMBOLS = ['777', '77', '7', 'BAR3', 'BAR2', 'BAR1', 'CHERRY'];
const PAYOUT = { '777': 50, '77': 25, '7': 15, BAR3: 8, BAR2: 6, BAR1: 4, CHERRY: 2 };

function GoldButton({ children, onPress, style }) {
  return <TouchableOpacity onPress={onPress} style={[{ minWidth: 40, minHeight: 40, borderRadius: 12, borderWidth: 3, borderColor: '#FFE58A', backgroundColor: '#B81B20', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, shadowColor: '#6C1600', shadowOpacity: 0.7, shadowRadius: 3, elevation: 4 }, style]}><Text style={{ color: '#FFF1A8', fontWeight: '900', fontSize: 23 }}>{children}</Text></TouchableOpacity>;
}

function PayRow({ symbol, mult, barColor }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 42, gap: 5 }}>
    <View style={{ flex: 1.25, alignItems: 'center' }}><Text style={{ color: symbol === '🍒' ? '#FFB0A5' : '#FFD66A', fontSize: symbol === '🍒' ? 25 : 24, fontWeight: '900', textShadowColor: '#F04A19', textShadowRadius: 5 }}>{symbol}</Text></View>
    <View style={{ flex: 1, borderRadius: 8, borderWidth: 2, borderColor: '#6E2C27', backgroundColor: '#21090D', paddingVertical: 5, alignItems: 'center' }}><Text style={{ color: '#FFE477', fontSize: 21, fontWeight: '900' }}>{mult[0]}</Text></View>
    <View style={{ flex: 1, alignItems: 'center' }}><Text style={{ color: '#FFE58A', fontWeight: '900', fontSize: 11, textAlign: 'center' }}>{mult[1] || ''}</Text><Text style={{ color: barColor || '#F7D45B', fontSize: 12, fontWeight: '900', textAlign: 'center' }}>{mult[2] || ''}</Text></View>
    <View style={{ flex: 1, borderRadius: 8, borderWidth: 2, borderColor: '#6E2C27', backgroundColor: '#21090D', paddingVertical: 5, alignItems: 'center' }}><Text style={{ color: '#FFE477', fontSize: 21, fontWeight: '900' }}>{mult[3]}</Text></View>
  </View>;
}

function ReelCell({ value }) {
  const isBar = value.startsWith('BAR');
  const label = value === 'CHERRY' ? '🍒' : value === 'BAR3' ? 'BAR\nBAR\nBAR' : value === 'BAR2' ? 'BAR\nBAR' : value === 'BAR1' ? 'BAR' : value;
  return <View style={{ flex: 1, height: 190, marginHorizontal: 3, borderRadius: 13, borderWidth: 5, borderColor: '#F7C64E', backgroundColor: '#F9F2E9', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: '#4C0D18', shadowOpacity: 0.7, shadowRadius: 4 }}>
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, backgroundColor: '#E4D6CF' }} />
    <Text style={{ color: isBar ? '#F8D343' : '#C51222', backgroundColor: isBar ? '#07552A' : 'transparent', borderWidth: isBar ? 2 : 0, borderColor: '#E6B638', paddingHorizontal: 4, fontSize: isBar ? 19 : value === 'CHERRY' ? 42 : 37, fontWeight: '900', textAlign: 'center', lineHeight: isBar ? 24 : undefined, textShadowColor: '#7B1B12', textShadowRadius: 2 }}>{label}</Text>
    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 10, backgroundColor: '#E4D6CF' }} />
  </View>;
}

export default function Royal77Panel({ visible, onClose }) {
  const [bet, setBet] = useState(2500);
  const [demoCoins, setDemoCoins] = useState(437961);
  const [reels, setReels] = useState(['CHERRY', 'BAR1', 'CHERRY']);
  const [bonus, setBonus] = useState('1×');
  const [lastWin, setLastWin] = useState(0);
  const [auto, setAuto] = useState(false);
  const [turbo, setTurbo] = useState(false);

  const spinDemo = () => {
    if (demoCoins < bet) {
      Alert.alert('Not enough demo coins', 'Choose a smaller bet or reset the demo balance.');
      return;
    }
    const next = Array.from({ length: 3 }, () => REEL_SYMBOLS[Math.floor(Math.random() * REEL_SYMBOLS.length)]);
    const won = next.every(symbol => symbol === next[0]);
    const bonusValue = ['1×', '2×', '3×', '5×', '10×'][Math.floor(Math.random() * 5)];
    const multiplier = Number(bonusValue.replace('×', ''));
    const win = won ? bet * PAYOUT[next[0]] * multiplier : 0;
    setReels(next);
    setBonus(bonusValue);
    setLastWin(win);
    setDemoCoins(current => current - bet + win);
  };

  const resetDemo = () => { setDemoCoins(437961); setLastWin(0); setReels(['CHERRY', 'BAR1', 'CHERRY']); setBonus('1×'); };

  return <Modal visible={!!visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    <StatusBar barStyle="light-content" backgroundColor="#270078" />
    <SafeAreaView style={{ flex: 1, backgroundColor: '#260071' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8, backgroundColor: '#3B087F' }}>
        <View style={{ height: 94, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#4C09B5' }}>
          <GoldButton onPress={onClose} style={{ width: 54, height: 54, borderRadius: 30 }}>↶</GoldButton>
          <GoldButton onPress={() => {}} style={{ width: 54, height: 54, borderRadius: 30 }}>◖</GoldButton>
          <View style={{ flex: 1, alignItems: 'center' }}><Text style={{ color: '#65FF65', fontSize: 25, fontWeight: '900' }}>▮▮▮</Text><Text style={{ color: '#75FF5C', fontWeight: '900' }}>148MS</Text></View>
          <GoldButton onPress={() => Alert.alert('Royal 77', 'Demo slot game')}>🏆</GoldButton>
          <GoldButton onPress={() => Alert.alert('Help', 'Match three symbols on the centre payline. Demo coins only.')}>?</GoldButton>
          <GoldButton onPress={resetDemo}>▣</GoldButton>
        </View>

        <View style={{ marginHorizontal: 12, marginTop: 3, padding: 9, borderRadius: 24, borderWidth: 8, borderColor: '#FFD34C', backgroundColor: '#9B061D', shadowColor: '#FFEC78', shadowOpacity: 0.9, shadowRadius: 7, elevation: 8 }}>
          <View style={{ borderTopWidth: 5, borderBottomWidth: 5, borderColor: '#E9B52F', paddingVertical: 7 }}>
            <View style={{ backgroundColor: '#760017', borderRadius: 12, padding: 6, borderWidth: 2, borderColor: '#F2B83D' }}>
              <PayRow symbol="🎰" mult={['X50', 'BAR', 'BAR', 'X8']} />
              <PayRow symbol="🎰" mult={['X25', 'BAR', 'BAR', 'X6']} barColor="#5DEB79" />
              <PayRow symbol="7 7 7" mult={['X15', 'BAR', 'BAR', 'X4']} barColor="#68BFFF" />
              <PayRow symbol="🍒" mult={['X2', 'ANY 777', 'ANY BAR', 'X1']} />
            </View>
            <View style={{ flexDirection: 'row', marginTop: 7, gap: 6 }}>
              <View style={{ flex: 1, backgroundColor: '#5B071A', borderRadius: 12, borderWidth: 2, borderColor: '#E5B33C', padding: 6, alignItems: 'center' }}>
                <Text style={{ color: '#FFE36A', fontWeight: '900', fontSize: 16 }}>MULTIPLIER</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>{['10×', '5×', '3×', '2×'].map(v => <Text key={v} style={{ color: '#FFE66E', fontWeight: '900', fontSize: 18, width: '45%', textAlign: 'center' }}>{v}</Text>)}</View>
              </View>
              <TouchableOpacity onPress={() => Alert.alert('Respin', 'Respin feature is shown in the reference layout; trigger rules are not connected in this demo.')} style={{ flex: 1, backgroundColor: '#5B071A', borderRadius: 12, borderWidth: 2, borderColor: '#E5B33C', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFE36A', fontWeight: '900', fontSize: 19 }}>RESPIN</Text><Text style={{ color: '#FFE36A', fontSize: 24, fontWeight: '900' }}>✧</Text></TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={{ marginTop: 0, paddingHorizontal: 10, paddingTop: 10, paddingBottom: 8, backgroundColor: '#D58A12', borderWidth: 5, borderColor: '#FFE05B', borderRadius: 26, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 3.2, borderRadius: 22, borderWidth: 6, borderColor: '#3C126C', backgroundColor: '#170A34', padding: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>{reels.map((r, i) => <ReelCell key={i} value={r} />)}</View>
            <View style={{ height: 5, backgroundColor: '#E71920', marginTop: -98, marginHorizontal: -5, borderWidth: 1, borderColor: '#FFD84D' }} />
            <View style={{ height: 90 }} />
          </View>
          <View style={{ flex: 1.1, alignItems: 'center', paddingLeft: 5 }}>
            <Text style={{ color: '#8C250A', fontSize: 18, fontWeight: '900', textAlign: 'center' }}>BONUS REEL</Text>
            <View style={{ height: 130, width: '100%', marginTop: 8, borderRadius: 17, borderWidth: 6, borderColor: '#FFD34C', backgroundColor: '#710D83', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#E8FF77', fontWeight: '900', fontSize: 12 }}>SINGLE</Text><Text style={{ color: '#FFF36A', fontWeight: '900', fontSize: 40, textShadowColor: '#0B5AA1', textShadowRadius: 6 }}>{bonus}</Text><Text style={{ color: '#FFF5B5', fontWeight: '900', fontSize: 12 }}>★ WIN ★</Text>
            </View>
          </View>
        </View>

        <View style={{ marginHorizontal: 22, marginTop: 8, paddingVertical: 7, borderRadius: 14, borderWidth: 5, borderColor: '#FFD34C', backgroundColor: '#3A1017', alignItems: 'center', flexDirection: 'row', justifyContent: 'center' }}>
          <Text style={{ color: '#FFE56A', fontSize: 35, fontWeight: '900' }}>WIN </Text><Text style={{ color: '#D88BFF', fontSize: 36, fontWeight: '900' }}>{lastWin.toLocaleString()}</Text>
        </View>

        <View style={{ marginTop: 10, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#8A4A0D', borderTopWidth: 7, borderColor: '#F6C54A', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ width: 70, height: 70, borderRadius: 38, borderWidth: 4, borderColor: '#FFD65A', backgroundColor: '#452C25', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 32 }}>👤</Text></View>
            <View style={{ marginTop: 5, backgroundColor: '#5A250D', borderWidth: 3, borderColor: '#F8C947', borderRadius: 22, paddingHorizontal: 8, paddingVertical: 5 }}><Text style={{ color: '#FFF078', fontWeight: '900', fontSize: 15 }}>◉ {demoCoins.toLocaleString()}</Text></View>
          </View>
          <View style={{ flex: 1.7, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <GoldButton onPress={() => setBet(v => Math.max(50, v - 500))} style={{ width: 48, height: 48 }}>−</GoldButton>
              <Text style={{ color: '#FFF4D2', fontSize: 23, fontWeight: '900', minWidth: 62, textAlign: 'center' }}>{bet >= 1000 ? (bet / 1000).toFixed(bet % 1000 ? 1 : 0) + 'K' : bet}</Text>
              <GoldButton onPress={() => setBet(v => Math.min(50000, v + 500))} style={{ width: 48, height: 48 }}>＋</GoldButton>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
              <TouchableOpacity onPress={() => setTurbo(v => !v)} style={{ padding: 9, borderRadius: 9, borderWidth: 3, borderColor: '#EFC04A', backgroundColor: turbo ? '#D68A18' : '#6D2C0B' }}><Text style={{ color: '#FFE8A0', fontWeight: '900', fontSize: 12 }}>ϟ TURBO</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setAuto(v => !v)} style={{ padding: 9, borderRadius: 9, borderWidth: 3, borderColor: '#EFC04A', backgroundColor: auto ? '#D68A18' : '#6D2C0B' }}><Text style={{ color: '#FFE8A0', fontWeight: '900', fontSize: 12 }}>⟳ AUTO</Text></TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity onPress={spinDemo} style={{ width: 126, height: 126, borderRadius: 68, borderWidth: 8, borderColor: '#FFD65B', backgroundColor: '#19D51D', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFF08A', shadowOpacity: 0.8, shadowRadius: 8, elevation: 9 }}><Text style={{ color: '#FFF58B', fontSize: 68, fontWeight: '900', lineHeight: 76 }}>⟳</Text></TouchableOpacity>
        </View>
        <Text style={{ textAlign: 'center', color: '#FFF1B3', fontSize: 9, backgroundColor: '#65310B', paddingBottom: 5 }}>DEMO COINS ONLY • NOT CONNECTED TO REAL TALKZY WALLET</Text>
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}
