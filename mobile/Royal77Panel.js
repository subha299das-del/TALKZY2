import React, { useState } from 'react';
import { Modal, SafeAreaView, ScrollView, View, Text, TouchableOpacity, StatusBar, Alert } from 'react-native';

const GOLD = '#F5D987';
const GOLD_LINE = '#C28D43';
const PANEL = '#2A103A';
const SYMBOLS = [
  { key: '777', label: '777', payout: '3 × 50', color: '#F5D987' },
  { key: '77', label: '77', payout: '3 × 25', color: '#F5D987' },
  { key: '7', label: '7', payout: '3 × 15', color: '#F5D987' },
  { key: 'BAR3', label: 'BAR\nBAR\nBAR', payout: '3 × 8', color: '#F2D7A1' },
  { key: 'BAR2', label: 'BAR\nBAR', payout: '3 × 6', color: '#E8D8FF' },
  { key: 'BAR1', label: 'BAR', payout: '3 × 4', color: '#D7E5FF' },
  { key: 'CHERRY', label: '🍒', payout: '3 × 2', color: '#FFB5B5' }
];
const MULTIPLIERS = ['2×', '3×', '5×', '10×'];
const RULE_TABS = ['PAYTABLE', 'PAYLINE', 'MULTIPLIER', 'RESPIN', 'GAME RULES'];

function SymbolFace({ item, compact = false }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: compact ? 42 : 82, borderRadius: 9, borderWidth: 1, borderColor: '#DDB15D', backgroundColor: '#F1D9A6', padding: 3 }}>
      <Text style={{ color: item.color, fontSize: item.key.startsWith('BAR') ? (compact ? 9 : 13) : (compact ? 17 : 25), fontWeight: '900', textAlign: 'center', lineHeight: item.key.startsWith('BAR') ? 12 : undefined, textShadowColor: '#54210A', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>{item.label}</Text>
    </View>
  );
}

export default function Royal77Panel({ visible, onClose }) {
  const [activeRule, setActiveRule] = useState('PAYTABLE');
  const [bet, setBet] = useState(100);
  const [demoCoins, setDemoCoins] = useState(10000);
  const [reels, setReels] = useState(['777', '77', 'BAR1']);
  const [lastResult, setLastResult] = useState('Welcome! Demo coins: 10,000');
  const [lastWin, setLastWin] = useState(0);
  const [lastMultiplier, setLastMultiplier] = useState(1);
  const ruleText = {
    PAYTABLE: 'Three matching symbols on the fixed centre payline pay according to the values shown below. The paytable is a visual reference from the supplied slot design; final server payout validation is still pending.',
    PAYLINE: 'The game layout uses three main reels and one fixed horizontal payline through the centre of each main reel. The separate rightmost Special Reel is used for the bonus feature.',
    MULTIPLIER: 'The multiplier symbols shown are 2×, 3×, 5× and 10×. An awarded multiplier is intended to multiply the main-reel winning amount.',
    RESPIN: 'The supplied design includes a Special Reel and a Respin bonus sequence. The exact trigger conditions and sequence must be connected to the verified game rules before live play.',
    'GAME RULES': 'Choose a coin bet and spin the three main reels. The centre payline is evaluated against the paytable. The Special Reel is reserved for the Respin / multiplier feature. This is a demo simulation. Spins use demo coins only; no real wallet debit or payout occurs. Official Special Reel trigger rules remain unverified.'
  };
  const spinDemo = () => {
    if (demoCoins < bet) {
      Alert.alert('Not enough demo coins', 'Reset your demo balance or choose a smaller bet.');
      return;
    }
    const symbols = ['777', '77', '7', 'BAR3', 'BAR2', 'BAR1', 'CHERRY'];
    const next = Array.from({ length: 3 }, () => symbols[Math.floor(Math.random() * symbols.length)]);
    const payoutMap = { '777': 50, '77': 25, '7': 15, 'BAR3': 8, 'BAR2': 6, 'BAR1': 4, 'CHERRY': 2 };
    const multiplierOptions = [2, 3, 5, 10];
    const won = next.every(symbol => symbol === next[0]);
    const baseWin = won ? bet * payoutMap[next[0]] : 0;
    // Demo-only bonus simulation; official Special Reel trigger rules are not yet verified.
    const multiplier = won ? multiplierOptions[Math.floor(Math.random() * multiplierOptions.length)] : 1;
    const totalWin = baseWin * multiplier;
    setDemoCoins(current => current - bet + totalWin);
    setReels(next);
    setLastWin(totalWin);
    setLastMultiplier(multiplier);
    setLastResult(won
      ? `WIN! ${next[0]} • ${baseWin.toLocaleString()} × ${multiplier} = ${totalWin.toLocaleString()} demo coins`
      : 'No win this spin. Try again!');
  };
  const resetDemo = () => {
    setDemoCoins(10000);
    setLastWin(0);
    setLastMultiplier(1);
    setLastResult('Demo balance reset to 10,000 coins.');
  };
  return (
    <Modal visible={!!visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#10051C" />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#10051C' }}>
        <ScrollView contentContainerStyle={{ padding: 10, paddingBottom: 24, gap: 9 }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <TouchableOpacity onPress={onClose} style={{ width: 38, height: 38, borderRadius: 20, borderWidth: 1, borderColor: GOLD_LINE, alignItems: 'center', justifyContent: 'center', backgroundColor: '#351446' }}><Text style={{ color: GOLD, fontSize: 22 }}>‹</Text></TouchableOpacity>
            <View style={{ alignItems: 'center', flex: 1 }}><Text style={{ color: GOLD, fontSize: 27, fontWeight: '900', letterSpacing: 2, textShadowColor: '#9C4C14', textShadowRadius: 8 }}>TALKZY 777</Text><Text style={{ color: '#DAB8EF', fontSize: 9, letterSpacing: 3 }}>ROYAL SLOT • GOLD EDITION</Text></View>
            <View style={{ width: 38 }} />
          </View>
          <View style={{ borderRadius: 10, borderWidth: 1, borderColor: GOLD_LINE, padding: 11, backgroundColor: '#281039', flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#F5DDA8', fontWeight: '900' }}>✦ ROYAL PAYTABLE</Text><Text style={{ color: '#9FF2C1', fontSize: 10, fontWeight: '900' }}>DEMO MODE</Text></View>
          <View style={{ borderRadius: 13, borderWidth: 2, borderColor: GOLD, padding: 8, backgroundColor: '#42123D' }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5 }}>
              {SYMBOLS.map(item => <View key={item.key} style={{ width: '31.5%', minHeight: 72, borderRadius: 8, borderWidth: 1, borderColor: GOLD_LINE, backgroundColor: '#310A2A', alignItems: 'center', justifyContent: 'center', padding: 5 }}><Text style={{ color: item.color, fontSize: item.key.startsWith('BAR') ? 11 : 18, fontWeight: '900', textAlign: 'center' }}>{item.label}</Text><Text style={{ color: '#FFE7A0', fontSize: 12, fontWeight: '900', marginTop: 4 }}>{item.payout}</Text></View>)}
            </View>
          </View>
          <View style={{ borderRadius: 13, borderWidth: 2, borderColor: GOLD, padding: 9, backgroundColor: '#351047' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: GOLD, fontWeight: '900', letterSpacing: 1.4 }}>✦ MULTIPLIER ✦</Text><Text style={{ color: '#F3D7FF', fontSize: 10 }}>BONUS FEATURE</Text></View>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>{MULTIPLIERS.map((m, i) => <View key={m} style={{ flex: 1, minHeight: 65, borderRadius: 9, borderWidth: 1, borderColor: '#FFE08A', backgroundColor: ['#7D2C61', '#6D2B75', '#58318C', '#8C4D21'][i], alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFF0A7', fontSize: 23, fontWeight: '900', textShadowColor: '#6C2800', textShadowRadius: 3 }}>{m}</Text><Text style={{ color: '#FFF0DC', fontSize: 7, fontWeight: '900' }}>{['DOUBLE','TRIPLE','FIVE TIMES','TEN TIMES'][i]}</Text></View>)}</View>
            <Text style={{ color: '#E4C9F4', fontSize: 10, textAlign: 'center', marginTop: 7 }}>Multiplier applies to the main reel win when awarded.</Text>
          </View>
          <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4, backgroundColor: '#080609' }}>
            <Text style={{ color: '#F8D18A', fontSize: 24, lineHeight: 27, textShadowColor: '#E78A3B', textShadowRadius: 8 }}>★</Text>
            <View style={{ width: '82%', borderTopLeftRadius: 105, borderTopRightRadius: 105, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, borderWidth: 5, borderColor: '#A96835', backgroundColor: '#4B102A', paddingTop: 13, paddingBottom: 11, alignItems: 'center', shadowColor: '#FFB85A', shadowOpacity: 0.35, shadowRadius: 9, elevation: 8 }}>
              <View style={{ width: '94%', borderTopLeftRadius: 90, borderTopRightRadius: 90, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, borderWidth: 2, borderColor: '#E7BD70', backgroundColor: '#650E36', paddingVertical: 10, alignItems: 'center' }}>
                <Text style={{ color: '#FFE4A3', fontSize: 11, fontWeight: '900', letterSpacing: 3 }}>TALKZY</Text>
                <Text style={{ color: '#FFF0B2', fontSize: 28, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1, textShadowColor: '#FF5578', textShadowRadius: 10 }}>CASINO</Text>
              </View>
              <View style={{ height: 9, width: '108%', marginTop: 5, borderRadius: 4, borderWidth: 2, borderColor: '#E9BD70', backgroundColor: '#9A572E' }} />
            </View>
            <View style={{ width: '90%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: -1 }}>
              <View style={{ flex: 1, height: 13, borderTopWidth: 4, borderBottomWidth: 3, borderColor: '#D99A50', backgroundColor: '#391323' }} />
              <View style={{ width: '82%', height: 15, borderWidth: 2, borderColor: '#E5B76B', backgroundColor: '#6B2A35', borderRadius: 4 }} />
              <View style={{ flex: 1, height: 13, borderTopWidth: 4, borderBottomWidth: 3, borderColor: '#D99A50', backgroundColor: '#391323' }} />
            </View>
            <View style={{ width: '88%', flexDirection: 'row', alignItems: 'center', padding: 7, borderWidth: 4, borderColor: '#9D5E36', backgroundColor: '#170C17', borderRadius: 9 }}>
              <View style={{ flex: 1, padding: 6, borderRadius: 7, borderWidth: 3, borderColor: '#DDAE61', backgroundColor: '#09070D' }}>
                <View style={{ flexDirection: 'row', gap: 5 }}>
                  {reels.map((label, i) => <View key={i} style={{ flex: 1, height: 118, borderRadius: 5, backgroundColor: '#F3DDB2', borderWidth: 3, borderColor: '#B47A3D', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: '#FFF0C2', shadowOpacity: 0.35, shadowRadius: 4 }}>
                    <View style={{ position: 'absolute', top: 5, left: 0, right: 0, height: 2, backgroundColor: '#9D8060' }} />
                    <Text style={{ color: label.startsWith('BAR') ? '#173F72' : '#B51D31', fontSize: label.startsWith('BAR') ? 13 : label === 'CHERRY' ? 27 : 31, fontWeight: '900', textAlign: 'center', lineHeight: label.startsWith('BAR') ? 15 : undefined, textShadowColor: '#FFF9E7', textShadowRadius: 3 }}>{label === 'CHERRY' ? '🍒' : label === 'BAR3' ? 'BAR\\nBAR\\nBAR' : label === 'BAR2' ? 'BAR\\nBAR' : label === 'BAR1' ? 'BAR' : label}</Text>
                    <View style={{ position: 'absolute', bottom: 5, left: 0, right: 0, height: 2, backgroundColor: '#9D8060' }} />
                  </View>)}
                </View>
                <View style={{ height: 3, backgroundColor: '#D99A50', marginTop: 5, borderRadius: 3 }} />
                <Text style={{ color: '#F8D58E', fontSize: 8, textAlign: 'center', fontWeight: '900', letterSpacing: 2, marginTop: 4 }}>FIXED LUCKY PAYLINE</Text>
              </View>
              <View style={{ width: 35, height: 150, alignItems: 'center', justifyContent: 'center', marginLeft: 2 }}>
                <View style={{ width: 8, height: 118, borderRadius: 8, backgroundColor: '#D9A04B', borderWidth: 1, borderColor: '#FFE09A', transform: [{ rotate: '9deg' }] }} />
                <View style={{ position: 'absolute', top: 0, width: 29, height: 29, borderRadius: 16, backgroundColor: '#E32648', borderWidth: 3, borderColor: '#FFB39B', shadowColor: '#FF244C', shadowOpacity: 0.9, shadowRadius: 8, elevation: 6 }} />
                <View style={{ position: 'absolute', bottom: 3, width: 25, height: 18, borderRadius: 5, backgroundColor: '#8E4B2B', borderWidth: 2, borderColor: '#E7B75E' }} />
              </View>
            </View>
            <View style={{ width: '93%', height: 18, borderWidth: 3, borderColor: '#E3B66C', borderRadius: 5, backgroundColor: '#9B5B34', marginTop: -1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7 }}>
              {['◆','◆','◆','◆','◆'].map((v,i)=><Text key={i} style={{ color: '#FFF0B2', fontSize: 8 }}>{v}</Text>)}
              <Text style={{ color: '#FFF0B2', fontSize: 8, fontWeight: '900' }}>777</Text>
              <Text style={{ color: '#FFF0B2', fontSize: 8 }}>◆</Text>
            </View>
            <View style={{ width: '90%', paddingVertical: 12, borderWidth: 4, borderColor: '#A96A39', borderRadius: 5, backgroundColor: '#54112F', alignItems: 'center', marginTop: 3, shadowColor: '#FFB45D', shadowOpacity: 0.25, shadowRadius: 7 }}>
              <Text style={{ color: '#FFE5A5', fontSize: 23, fontWeight: '900', fontStyle: 'italic', textShadowColor: '#FF567A', textShadowRadius: 8, letterSpacing: 2 }}>ROYAL 777</Text>
              <Text style={{ color: '#E6C5E9', fontSize: 8, letterSpacing: 3, marginTop: 2 }}>JACKPOT • THREE REELS</Text>
            </View>
            <View style={{ width: '86%', height: 24, borderWidth: 3, borderColor: '#A66B3C', backgroundColor: '#27101C', alignItems: 'center', justifyContent: 'center', borderBottomLeftRadius: 9, borderBottomRightRadius: 9 }}>
              <Text style={{ color: '#62C9F2', fontSize: 12, fontWeight: '900', letterSpacing: 4, textShadowColor: '#1677B2', textShadowRadius: 5 }}>TALKZY SLOT</Text>
            </View>
          </View>
          <View style={{ borderRadius: 12, borderWidth: 1, borderColor: GOLD_LINE, backgroundColor: '#281039', padding: 10 }}>
            <Text style={{ color: '#9FF2C1', fontSize: 11, fontWeight: '900', textAlign: 'center' }}>DEMO BALANCE • {demoCoins.toLocaleString()} COINS</Text>
            <Text style={{ color: GOLD, fontWeight: '900', textAlign: 'center', letterSpacing: 1, marginTop: 8 }}>SELECT BET</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>{[50,100,250,500,1000].map(n => <TouchableOpacity key={n} onPress={() => setBet(n)} style={{ flex: 1, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: bet === n ? '#FFF0A5' : GOLD_LINE, backgroundColor: bet === n ? '#B77928' : '#421C50', alignItems: 'center' }}><Text style={{ color: bet === n ? '#2B1232' : '#FFE7A0', fontSize: 10, fontWeight: '900' }}>{n >= 1000 ? '1K' : n}</Text></TouchableOpacity>)}</View>
            <TouchableOpacity onPress={spinDemo} style={{ marginTop: 9, padding: 14, borderRadius: 10, borderWidth: 2, borderColor: '#FFF0A5', backgroundColor: '#176B3D', alignItems: 'center' }}><Text style={{ color: '#FFF3B7', fontSize: 19, fontWeight: '900', letterSpacing: 2 }}>SPIN ↻</Text></TouchableOpacity>
            <Text style={{ color: '#FFF0A5', textAlign: 'center', fontSize: 11, fontWeight: '900', marginTop: 8 }}>{lastResult}</Text>
            <TouchableOpacity onPress={resetDemo} style={{ alignSelf: 'center', marginTop: 8, padding: 8 }}><Text style={{ color: '#D8B9E8', fontSize: 10, fontWeight: '900' }}>RESET DEMO COINS</Text></TouchableOpacity>
            <Text style={{ color: '#E4C9F4', textAlign: 'center', fontSize: 9, marginTop: 4 }}>TEST COINS ONLY • NOT CONNECTED TO YOUR REAL WALLET</Text>
          </View>
          <View style={{ borderRadius: 12, borderWidth: 1, borderColor: GOLD_LINE, backgroundColor: '#281039', padding: 9 }}>
            <Text style={{ color: GOLD, fontWeight: '900', marginBottom: 8 }}>GAME RULES & PAYTABLE</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{RULE_TABS.map(tab => <TouchableOpacity key={tab} onPress={() => setActiveRule(tab)} style={{ paddingVertical: 8, paddingHorizontal: 9, borderRadius: 7, borderWidth: 1, borderColor: activeRule === tab ? '#FFE6A0' : '#865B9B', backgroundColor: activeRule === tab ? '#8C5421' : '#351047' }}><Text style={{ color: activeRule === tab ? '#FFF1C0' : '#E7C9F6', fontSize: 8, fontWeight: '900' }}>{tab}</Text></TouchableOpacity>)}</View>
            <Text style={{ color: '#F5E8FF', fontSize: 12, lineHeight: 19, marginTop: 10 }}>{ruleText[activeRule]}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={{ alignSelf: 'center', padding: 10 }}><Text style={{ color: '#D8B9E8', fontWeight: '900', fontSize: 11 }}>CLOSE GAME</Text></TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
