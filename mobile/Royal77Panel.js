import React, { useMemo, useState } from 'react';
import { Modal, SafeAreaView, ScrollView, View, Text, TouchableOpacity, StatusBar, Alert, useWindowDimensions } from 'react-native';

const C = { bg: '#17051F', panel: '#35103F', panel2: '#260A32', gold: '#FFD36A', gold2: '#FFE9A6', pink: '#8E286F', white: '#FFF1E4', green: '#20D957' };
const REEL_SYMBOLS = ['777', '77', '7', 'BAR3', 'BAR2', 'BAR1', 'CHERRY'];
const PAYOUT = { '777': 50, '77': 25, '7': 15, BAR3: 8, BAR2: 6, BAR1: 4, CHERRY: 2 };
const MULTIPLIERS = [2, 3, 5, 10];

function GoldButton({ children, onPress, style, textStyle }) {
  return <TouchableOpacity activeOpacity={0.82} onPress={onPress} style={[{ minWidth: 42, minHeight: 42, borderRadius: 12, borderWidth: 1.5, borderColor: C.gold, backgroundColor: '#42124D', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }, style]}>
    <Text style={[{ color: C.gold2, fontWeight: '900', fontSize: 22 }, textStyle]}>{children}</Text>
  </TouchableOpacity>;
}
function PayCell({ title, payout, emoji }) {
  return <View style={{ minHeight: 88, flex: 1, borderRadius: 12, borderWidth: 1.3, borderColor: '#D9A943', backgroundColor: '#3B1038', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, paddingVertical: 7 }}>
    <Text style={{ color: '#FFE28C', fontSize: 15, fontWeight: '900', textAlign: 'center' }}>{emoji ? emoji + ' ' : ''}{title}</Text>
    <Text style={{ color: '#FFF8EC', fontSize: 17, fontWeight: '900', marginTop: 5 }}>{payout}</Text>
  </View>;
}
function ReelCell({ value, width }) {
  const isBar = value.startsWith('BAR');
  const label = value === 'CHERRY' ? '🍒' : value === 'BAR3' ? 'BAR' : value === 'BAR2' ? '🔥 7' : value === 'BAR1' ? '🔥 777' : value === '777' ? '🔥 777' : value === '77' ? '🔥 77' : '🔥 7';
  return <View style={{ flex: 1, height: width < 380 ? 116 : 142, marginHorizontal: 2, borderRadius: 12, borderWidth: 3, borderColor: '#895023', backgroundColor: '#FFE49A', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
    <Text style={{ color: isBar ? '#FFE65A' : '#C52A22', backgroundColor: isBar ? '#0754A0' : 'transparent', borderWidth: isBar ? 2 : 0, borderColor: '#E5B73C', paddingHorizontal: 4, fontSize: isBar ? 24 : width < 380 ? 27 : 34, fontWeight: '900', textAlign: 'center', textShadowColor: '#8A3A18', textShadowRadius: 2 }}>{label}</Text>
  </View>;
}
export default function Royal77Panel({ visible, onClose }) {
  const { width } = useWindowDimensions();
  const compact = width < 380;
  const [bet, setBet] = useState(100);
  const [demoCoins, setDemoCoins] = useState(42146);
  const [reels, setReels] = useState(['BAR1', '7', '777']);
  const [specialReel, setSpecialReel] = useState(['BAR', '🔥 7', '🔥 777']);
  const [multiplier, setMultiplier] = useState(1);
  const [lastWin, setLastWin] = useState(0);
  const [auto, setAuto] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const symbols = useMemo(() => REEL_SYMBOLS, []);

  const spinDemo = () => {
    if (spinning) return;
    if (demoCoins < bet) {
      Alert.alert('Not enough demo coins', 'Choose a smaller bet or reset the demo balance.');
      return;
    }
    setSpinning(true);
    const next = Array.from({ length: 3 }, () => symbols[Math.floor(Math.random() * symbols.length)]);
    const won = next.every(symbol => symbol === next[0]);
    const baseWin = won ? bet * PAYOUT[next[0]] : 0;
    const win = baseWin * multiplier;
    const nextSpecial = ['BAR', '🔥 7', '🔥 777'];
    setReels(next);
    setSpecialReel(nextSpecial);
    setLastWin(win);
    setDemoCoins(current => current - bet + win);
    setSpinning(false);
  };
  const resetDemo = () => { setDemoCoins(42146); setLastWin(0); setReels(['BAR1', '7', '777']); setSpecialReel(['BAR', '🔥 7', '🔥 777']); setMultiplier(1); };

  return <Modal visible={!!visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    <StatusBar barStyle="light-content" backgroundColor={C.bg} />
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: compact ? 10 : 16, paddingTop: 8, paddingBottom: 24, backgroundColor: C.bg }}>
        <View style={{ minHeight: 88, borderRadius: 48, borderWidth: 1.5, borderColor: C.gold, backgroundColor: '#32103D', alignItems: 'center', justifyContent: 'center', marginBottom: 10, paddingHorizontal: 48 }}>
          <GoldButton onPress={onClose} style={{ position: 'absolute', left: 4, width: 44, height: 44, borderRadius: 25, backgroundColor: '#260A32' }}>Ⅱ</GoldButton>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: '#FFD36A', fontSize: compact ? 29 : 38, fontWeight: '900', letterSpacing: 1.5, textShadowColor: '#8C401D', textShadowRadius: 5 }}>TALKZY 777</Text>
            <Text style={{ color: '#F7DDF2', fontSize: compact ? 9 : 12, fontWeight: '900', letterSpacing: 4 }}>ROYAL SLOT · GOLD EDITION</Text>
          </View>
          <GoldButton onPress={() => Alert.alert('Sound', 'Sound controls will be connected when game audio is added.')} style={{ position: 'absolute', right: 4, width: 44, height: 44, borderRadius: 25, backgroundColor: '#260A32' }}>◖))</GoldButton>
        </View>

        <View style={{ minHeight: 68, marginBottom: 12, paddingHorizontal: 15, borderRadius: 15, borderWidth: 1.5, borderColor: C.gold, backgroundColor: '#2C0D38', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#FFE49B', fontSize: compact ? 18 : 24, fontWeight: '900' }}>🪙 COIN BALANCE</Text>
          <Text style={{ color: '#FFF1D7', fontSize: compact ? 21 : 27, fontWeight: '900' }}>{demoCoins.toLocaleString('en-IN')}</Text>
        </View>
        <Text style={{ textAlign: 'center', color: '#E8C9EB', fontSize: compact ? 11 : 14, letterSpacing: 1.5, lineHeight: 21, marginBottom: 12 }}>✦ 3 MAIN REELS · 1 FIXED PAYLINE · SPECIAL REEL ✦</Text>

        <View style={{ borderRadius: 22, borderWidth: 4, borderColor: C.gold, padding: 10, backgroundColor: '#35103F', marginBottom: 14 }}>
          <Text style={{ textAlign: 'center', color: '#FFDA78', fontSize: compact ? 21 : 27, fontWeight: '900', letterSpacing: 1.5, marginBottom: 10 }}>✦ ROYAL PAYTABLE ✦</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
            <PayCell title="777" emoji="🔥" payout="3 × 50" /><PayCell title="77" emoji="🔥" payout="3 × 25" /><PayCell title="7" emoji="🔥" payout="3 × 15" />
          </View>
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
            <PayCell title={'BAR / BAR /\nBAR'} payout="3 × 8" /><PayCell title="BAR / BAR" payout="3 × 6" /><PayCell title="BAR" payout="3 × 4" />
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <PayCell title="CHERRY" emoji="🍒" payout="3 × 2" /><PayCell title="ANY 777" payout="3 × 5" /><PayCell title="ANY BAR" payout="3 × 1" />
          </View>
        </View>

        <View style={{ borderRadius: 22, borderWidth: 3, borderColor: C.gold, padding: 10, backgroundColor: '#2F0D3B', marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 3, marginBottom: 10 }}>
            <Text style={{ color: '#FFDA78', fontSize: compact ? 17 : 23, fontWeight: '900', letterSpacing: 1 }}>✦ MULTIPLIER ✦</Text>
            <Text style={{ color: '#FFDA78', fontSize: compact ? 16 : 22, fontWeight: '900' }}>CURRENT: {multiplier}×</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 7 }}>
            {MULTIPLIERS.map((m, i) => <TouchableOpacity key={m} onPress={() => setMultiplier(m)} activeOpacity={0.85} style={{ flex: 1, minHeight: compact ? 92 : 112, borderRadius: 14, borderWidth: multiplier === m ? 3 : 1.2, borderColor: multiplier === m ? '#FFF0A4' : '#E6B9DA', backgroundColor: ['#C47A78', '#A84D83', '#B33B80', '#9B3677'][i], alignItems: 'center', justifyContent: 'center', paddingVertical: 5 }}>
              <Text style={{ color: '#FFF0A8', fontSize: compact ? 28 : 37, fontWeight: '900', textShadowColor: '#793016', textShadowRadius: 3 }}>{m}×</Text>
              <Text style={{ color: '#FFF8ED', fontSize: compact ? 8 : 10, fontWeight: '900', marginTop: 5 }}>{['DOUBLE WIN', 'TRIPLE WIN', 'FIVE TIMES', 'TEN TIMES'][i]}</Text>
            </TouchableOpacity>)}
          </View>
          <Text style={{ textAlign: 'center', color: '#EAC9E8', fontSize: compact ? 12 : 15, marginTop: 9 }}>Multiplier is applied to the main reel winning.</Text>
        </View>

        <View style={{ borderRadius: 24, borderWidth: 5, borderColor: C.gold, padding: 10, backgroundColor: '#32103D', marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {specialReel.map((value, i) => <View key={i} style={{ flex: 1, height: compact ? 110 : 145, borderRadius: 13, borderWidth: 4, borderColor: '#875024', backgroundColor: '#FFE49A', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: value === 'BAR' ? '#FFD85D' : '#C52A22', backgroundColor: value === 'BAR' ? '#0863B0' : 'transparent', borderWidth: value === 'BAR' ? 3 : 0, borderColor: '#E8BC3E', fontSize: compact ? 25 : 34, fontWeight: '900', paddingHorizontal: 4 }}>{value}</Text>
            </View>)}
          </View>
          <View style={{ marginTop: 10, minHeight: 72, borderRadius: 13, borderWidth: 1.5, borderColor: '#C48AD9', backgroundColor: '#280A37', paddingHorizontal: 12, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: '#E9C9F0', fontSize: compact ? 11 : 15, fontWeight: '900', letterSpacing: 0.7, flex: 1 }}>RIGHTMOST SPECIAL{ '\n' }REEL</Text>
            <Text style={{ color: '#FFDC79', fontSize: compact ? 19 : 25, fontWeight: '900', flex: 1, textAlign: 'center' }}>NO EXTRA{ '\n' }BONUS</Text>
          </View>
        </View>

        <Text style={{ textAlign: 'center', color: '#FFDA78', fontSize: compact ? 29 : 37, fontWeight: '900', marginTop: 2, marginBottom: 10 }}>WIN {lastWin.toLocaleString('en-IN')}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <GoldButton onPress={() => setBet(v => Math.max(10, v - 10))} style={{ width: compact ? 50 : 62, height: 60 }}>−</GoldButton>
          <View style={{ minWidth: compact ? 116 : 150, height: 60, borderRadius: 14, borderWidth: 1.5, borderColor: C.gold, backgroundColor: '#260A32', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFF0C8', fontSize: compact ? 21 : 27, fontWeight: '900' }}>BET {bet}</Text></View>
          <GoldButton onPress={() => setBet(v => Math.min(50000, v + 10))} style={{ width: compact ? 50 : 62, height: 60 }}>+</GoldButton>
          <GoldButton onPress={() => setBet(Math.min(50000, demoCoins))} style={{ minWidth: compact ? 70 : 88, height: 60, fontSize: 19 }}><Text style={{ color: C.gold2, fontSize: compact ? 17 : 21, fontWeight: '900' }}>MAX</Text></GoldButton>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={() => setTurbo(v => !v)} style={{ flex: 1, height: compact ? 70 : 82, borderRadius: 15, borderWidth: 2, borderColor: C.gold, backgroundColor: turbo ? '#74318A' : '#48135C', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFE7A8', fontSize: compact ? 16 : 22, fontWeight: '900' }}>⚡ TURBO</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setAuto(v => !v)} style={{ flex: 1, height: compact ? 70 : 82, borderRadius: 15, borderWidth: 2, borderColor: C.gold, backgroundColor: auto ? '#74318A' : '#48135C', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFE7A8', fontSize: compact ? 16 : 22, fontWeight: '900' }}>{auto ? 'Ⅱ STOP' : '⟳ AUTO'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={spinDemo} disabled={spinning} style={{ flex: 1.25, height: compact ? 70 : 82, borderRadius: 17, borderWidth: 3, borderColor: '#C6F4A2', backgroundColor: '#18C94D', alignItems: 'center', justifyContent: 'center', opacity: spinning ? 0.65 : 1 }}><Text style={{ color: 'white', fontSize: compact ? 23 : 32, fontWeight: '900' }}>{spinning ? '...' : 'SPIN ↻'}</Text></TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => setRulesOpen(v => !v)} style={{ alignItems: 'center', paddingVertical: 14 }}><Text style={{ color: '#FFE29A', fontWeight: '900', fontSize: 15 }}>📖 RULES {rulesOpen ? '−' : '+'}</Text></TouchableOpacity>
        {rulesOpen ? <View style={{ borderWidth: 1, borderColor: '#C48AD9', borderRadius: 12, padding: 12, backgroundColor: '#280A37' }}><Text style={{ color: C.white, lineHeight: 21, fontWeight: '600' }}>Match three identical symbols on the fixed payline to win according to the Royal Paytable. The selected multiplier applies to the main-reel payout. The special reel currently awards no extra bonus. Demo coins only; this panel is not connected to the production wallet.</Text><TouchableOpacity onPress={resetDemo} style={{ marginTop: 10, alignSelf: 'flex-start' }}><Text style={{ color: C.gold, fontWeight: '900' }}>RESET DEMO BALANCE</Text></TouchableOpacity></View> : null}
        <Text style={{ textAlign: 'center', color: '#D8B5DC', fontSize: 10, marginTop: 8 }}>DEMO COINS ONLY · NOT CONNECTED TO THE REAL TALKZY WALLET</Text>
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}
