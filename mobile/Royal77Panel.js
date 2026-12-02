import React, { useMemo, useState } from 'react';
import { Modal, SafeAreaView, ScrollView, View, Text, TouchableOpacity, Pressable, StatusBar, Alert, useWindowDimensions } from 'react-native';

const C = { bg: '#100B1B', panel: '#21152F', panel2: '#181123', gold: '#E9BD62', gold2: '#FFF0C2', pink: '#9B5A88', white: '#FFF8EC', green: '#27C978' };
const REEL_SYMBOLS = ['777', '77', '7', 'BAR3', 'BAR2', 'BAR1', 'CHERRY'];
const PAYOUT = { '777': 50, '77': 25, '7': 15, BAR3: 8, BAR2: 6, BAR1: 4, CHERRY: 2 };
const MULTIPLIERS = [2, 3, 5, 10];

function GoldButton({ children, onPress, style, textStyle }) {
  return <TouchableOpacity activeOpacity={0.82} onPress={onPress} style={[{ minWidth: 34, minHeight: 34, borderRadius: 10, borderWidth: 1.5, borderColor: '#8E704A', backgroundColor: '#24182F', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 }, style]}>
    <Text style={[{ color: C.gold2, fontWeight: '900', fontSize: 18 }, textStyle]}>{children}</Text>
  </TouchableOpacity>;
}
function PayCell({ title, payout, emoji, height = 38 }) {
  return <View style={{ height, flex: 1, borderRadius: 7, borderWidth: 1, borderColor: '#9D7848', backgroundColor: '#2B2035', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1, paddingVertical: 1 }}>
    <Text style={{ color: '#F3D58C', fontSize: 10, lineHeight: 12, fontWeight: '900', textAlign: 'center' }}>{emoji ? emoji + ' ' : ''}{title}</Text>
    <Text style={{ color: '#FFF8EC', fontSize: 10, fontWeight: '900', marginTop: 1 }}>{payout}</Text>
  </View>;
}
function ReelCell({ value, width }) {
  const isBar = value.startsWith('BAR');
  const label = value === 'CHERRY' ? '🍒' : value === 'BAR3' ? 'BAR' : value === 'BAR2' ? '🔥 7' : value === 'BAR1' ? '🔥 777' : value === '777' ? '🔥 777' : value === '77' ? '🔥 77' : '🔥 7';
  return <View style={{ flex: 1, height: width < 380 ? 102 : 106, marginHorizontal: 2, borderRadius: 12, borderWidth: 3, borderColor: '#9A7540', backgroundColor: '#F8E8C2', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
    <Text style={{ color: isBar ? '#FFE65A' : '#C52A22', backgroundColor: isBar ? '#0754A0' : 'transparent', borderWidth: isBar ? 2 : 0, borderColor: '#E5B73C', paddingHorizontal: 4, fontSize: isBar ? 24 : width < 380 ? 27 : 34, fontWeight: '900', textAlign: 'center', textShadowColor: '#8A3A18', textShadowRadius: 2 }}>{label}</Text>
  </View>;
}
export default function Royal77Panel({ visible, onClose }) {
  const { width } = useWindowDimensions();
  const compact = width < 380;
  const [bet, setBet] = useState(100);
  const [demoCoins, setDemoCoins] = useState(42146);
  const [reels, setReels] = useState(['BAR3', '7', '777']);
  const [multiplier, setMultiplier] = useState(2);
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
    setReels(next);
    setLastWin(win);
    setDemoCoins(current => current - bet + win);
    setSpinning(false);
  };
  const resetDemo = () => { setDemoCoins(42146); setLastWin(0); setReels(['BAR3', '7', '777']); setMultiplier(2); };

  return <Modal visible={!!visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    <StatusBar barStyle="light-content" backgroundColor={C.bg} />
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: compact ? 10 : 10, paddingTop: 2, paddingBottom: 18, backgroundColor: C.bg }}>
        <View style={{ height: 46, borderRadius: 48, borderWidth: 1.5, borderColor: '#8E704A', backgroundColor: '#21172C', alignItems: 'center', justifyContent: 'center', marginBottom: 10, paddingHorizontal: 48 }}>
          <GoldButton onPress={onClose} style={{ position: 'absolute', left: 4, width: 34, height: 34, borderRadius: 20, backgroundColor: '#260A32' }}>Ⅱ</GoldButton>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: '#FFD36A', fontSize: compact ? 25 : 29, fontWeight: '900', letterSpacing: 2, textShadowColor: '#8C401D', textShadowRadius: 5 }}>TALKZY 777</Text>
            <Text style={{ color: '#F7DDF2', fontSize: compact ? 8 : 9, fontWeight: '900', letterSpacing: 4 }}>ROYAL SLOT · GOLD EDITION</Text>
          </View>
          <GoldButton onPress={() => Alert.alert('Sound', 'Sound controls will be connected when game audio is added.')} style={{ position: 'absolute', right: 4, width: 34, height: 34, borderRadius: 20, backgroundColor: '#260A32' }}>◖))</GoldButton>
        </View>

        <View style={{ height: 44, marginBottom: 10, paddingHorizontal: 15, borderRadius: 15, borderWidth: 1.5, borderColor: '#8E704A', backgroundColor: '#21172C', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#FFE49B', fontSize: compact ? 16 : 19, fontWeight: '900' }}>🪙 COIN BALANCE</Text>
          <Text style={{ color: '#FFF1D7', fontSize: compact ? 18 : 22, fontWeight: '900' }}>{demoCoins.toLocaleString('en-IN')}</Text>
        </View>
        <Text style={{ textAlign: 'center', color: '#E8C9EB', fontSize: compact ? 11 : 14, letterSpacing: 1.5, lineHeight: 21, marginBottom: 12 }}>✦ 3 SYMBOL REELS · 1 MULTIPLIER REEL ✦</Text>

        <View style={{ borderRadius: 13, borderWidth: 1, borderColor: '#8E704A', padding: 4, backgroundColor: '#21172C', marginBottom: 7 }}>
          <Text style={{ textAlign: 'center', color: '#F0D28B', fontSize: compact ? 13 : 15, fontWeight: '900', letterSpacing: 0.7, marginBottom: 4 }}>✦ ROYAL PAYTABLE ✦</Text>
          <View style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
            <PayCell title="777" emoji="🔥" payout="3 × 50" height={36} /><PayCell title="77" emoji="🔥" payout="3 × 25" height={36} /><PayCell title="7" emoji="🔥" payout="3 × 15" height={36} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
            <PayCell title={'BAR\nBAR\nBAR'} payout="3 × 8" height={50} /><PayCell title={'BAR\nBAR'} payout="3 × 6" height={50} /><PayCell title="BAR" payout="3 × 4" height={50} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <PayCell title="CHERRY" emoji="🍒" payout="3 × 2" height={36} /><PayCell title="ANY 777" payout="3 × 5" height={36} /><PayCell title="ANY BAR" payout="3 × 1" height={36} />
          </View>
        </View>

        <View style={{ borderRadius: 13, borderWidth: 1, borderColor: '#8E704A', padding: 5, backgroundColor: '#21172C', marginBottom: 7 }}>
          <Text style={{ color: '#F0D28B', fontSize: compact ? 12 : 14, fontWeight: '900', letterSpacing: 0.5, textAlign: 'center', marginBottom: 4 }}>✦ MULTIPLIER ✦</Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {MULTIPLIERS.map((m, i) => <Pressable key={m} onPress={() => setMultiplier(m)} accessibilityRole="button" accessibilityLabel={`Select ${m} times multiplier`} accessibilityState={{ selected: multiplier === m }} hitSlop={6} style={({ pressed }) => [{ flex: 1, minHeight: 46, borderRadius: 8, borderWidth: multiplier === m ? 2.5 : 1.5, borderColor: multiplier === m ? '#FFF0A4' : '#E6B9DA', backgroundColor: multiplier === m ? '#77512F' : '#38243F', alignItems: 'center', justifyContent: 'center', paddingVertical: 5, paddingHorizontal: 2, opacity: pressed ? 0.72 : 1 }]}>
              <Text style={{ color: '#FFF0A8', fontSize: compact ? 14 : 16, fontWeight: '900', textShadowColor: '#793016', textShadowRadius: 3 }}>{m}×</Text>
              <Text style={{ color: '#FFF8ED', fontSize: compact ? 6 : 7, fontWeight: '900', marginTop: 1 }}>{['DOUBLE WIN', 'TRIPLE WIN', 'FIVE TIMES', 'TEN TIMES'][i]}</Text>
            </Pressable>)}
          </View>
          <Text style={{ textAlign: 'center', color: '#EAC9E8', fontSize: compact ? 9 : 10, marginTop: 3 }}>Multiplier is applied to the main reel winning.</Text>
        </View>

        <View style={{ borderRadius: 22, borderWidth: 2, borderColor: '#8E704A', padding: 9, backgroundColor: '#21172C', marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 4, alignItems: 'stretch' }}>
            {reels.map((value, i) => <ReelCell key={i} value={value} width={width} />)}
            <View style={{ flex: 1, height: width < 380 ? 102 : 106, marginHorizontal: 2, borderRadius: 12, borderWidth: 3, borderColor: '#E9BD62', backgroundColor: '#38243F', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
              <Text style={{ color: '#FFF0C2', fontSize: compact ? 8 : 10, fontWeight: '900', textAlign: 'center' }}>MULTI</Text>
              <Text style={{ color: '#FFE45C', fontSize: compact ? 23 : 29, fontWeight: '900', textAlign: 'center', textShadowColor: '#8A3A18', textShadowRadius: 3 }}>{multiplier}×</Text>
            </View>
          </View>
          <View style={{ marginTop: 8, minHeight: 64, borderRadius: 13, borderWidth: 1.5, borderColor: '#765C83', backgroundColor: '#171020', paddingHorizontal: 12, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: '#E9C9F0', fontSize: compact ? 11 : 15, fontWeight: '900', letterSpacing: 0.7, flex: 1 }}>3 MAIN REELS</Text>
            <Text style={{ color: '#FFDC79', fontSize: compact ? 16 : 20, fontWeight: '900', flex: 1, textAlign: 'center' }}>+ MULTIPLIER REEL</Text>
          </View>
        </View>

        <Text style={{ textAlign: 'center', color: '#F0D28B', fontSize: compact ? 29 : 37, fontWeight: '900', marginTop: 2, marginBottom: 10 }}>WIN {lastWin.toLocaleString('en-IN')}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <GoldButton onPress={() => setBet(v => Math.max(10, v - 10))} style={{ width: compact ? 38 : 44, height: 44 }}>−</GoldButton>
          <View style={{ minWidth: compact ? 92 : 112, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: '#8E704A', backgroundColor: '#260A32', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFF0C8', fontSize: compact ? 17 : 20, fontWeight: '900' }}>BET {bet}</Text></View>
          <GoldButton onPress={() => setBet(v => Math.min(50000, v + 10))} style={{ width: compact ? 38 : 44, height: 44 }}>+</GoldButton>
          <GoldButton onPress={() => setBet(Math.min(50000, demoCoins))} style={{ minWidth: compact ? 54 : 64, height: 44, fontSize: 19 }}><Text style={{ color: C.gold2, fontSize: compact ? 17 : 21, fontWeight: '900' }}>MAX</Text></GoldButton>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={() => setTurbo(v => !v)} style={{ flex: 1, height: compact ? 52 : 58, borderRadius: 15, borderWidth: 2, borderColor: '#8E704A', backgroundColor: turbo ? '#74318A' : '#48135C', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFE7A8', fontSize: compact ? 13 : 16, fontWeight: '900' }}>⚡ TURBO</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setAuto(v => !v)} style={{ flex: 1, height: compact ? 52 : 58, borderRadius: 15, borderWidth: 2, borderColor: '#8E704A', backgroundColor: auto ? '#74318A' : '#48135C', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFE7A8', fontSize: compact ? 13 : 16, fontWeight: '900' }}>{auto ? 'Ⅱ STOP' : '⟳ AUTO'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={spinDemo} disabled={spinning} style={{ flex: 1.25, height: compact ? 52 : 58, borderRadius: 17, borderWidth: 3, borderColor: '#C6F4A2', backgroundColor: '#159B62', alignItems: 'center', justifyContent: 'center', opacity: spinning ? 0.65 : 1 }}><Text style={{ color: 'white', fontSize: compact ? 18 : 23, fontWeight: '900' }}>{spinning ? '...' : 'SPIN ↻'}</Text></TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => setRulesOpen(v => !v)} style={{ alignItems: 'center', paddingVertical: 9 }}><Text style={{ color: '#FFE29A', fontWeight: '900', fontSize: 13 }}>📖 RULES {rulesOpen ? '−' : '+'}</Text></TouchableOpacity>
        {rulesOpen ? <View style={{ borderWidth: 1, borderColor: '#765C83', borderRadius: 12, padding: 12, backgroundColor: '#171020' }}><Text style={{ color: C.white, lineHeight: 21, fontWeight: '600' }}>Match three identical symbols on the fixed payline to win according to the Royal Paytable. The selected multiplier applies to the main-reel payout. The special reel currently awards no extra bonus. Demo coins only; this panel is not connected to the production wallet.</Text><TouchableOpacity onPress={resetDemo} style={{ marginTop: 10, alignSelf: 'flex-start' }}><Text style={{ color: C.gold, fontWeight: '900' }}>RESET DEMO BALANCE</Text></TouchableOpacity></View> : null}
        <Text style={{ textAlign: 'center', color: '#D8B5DC', fontSize: 10, marginTop: 8 }}>DEMO COINS ONLY · NOT CONNECTED TO THE REAL TALKZY WALLET</Text>
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}
