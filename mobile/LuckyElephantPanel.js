import React, { useMemo, useState } from 'react';
import {
  Alert, Modal, SafeAreaView, ScrollView, StatusBar, Text,
  TouchableOpacity, View, useWindowDimensions
} from 'react-native';

// Best-effort Lucky Elephant recreation from the published v1.0.9 description.
// This is a visual panel only: no client-side result generation or wallet changes.
const FOODS = [
  { name: 'Apple', emoji: '🍎', multiplier: 2, color: '#E34B43' },
  { name: 'Burger', emoji: '🍔', multiplier: 3, color: '#D98B32' },
  { name: 'Corn', emoji: '🌽', multiplier: 4, color: '#E7B83D' },
  { name: 'Grapes', emoji: '🍇', multiplier: 5, color: '#8757B9' },
  { name: 'Pizza', emoji: '🍕', multiplier: 6, color: '#D85A36' },
  { name: 'Cake', emoji: '🍰', multiplier: 8, color: '#D978A5' },
  { name: 'Chicken', emoji: '🍗', multiplier: 10, color: '#B96A35' },
  { name: 'Donut', emoji: '🍩', multiplier: 12, color: '#B96B9D' }
];
const STAKES = [100, 500, 1000, 5000];

function CarnivalBulb({ color = '#FFE99A', size = 7 }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, marginHorizontal: 3, shadowColor: color, shadowOpacity: 0.9, shadowRadius: 5, elevation: 4 }} />;
}

function FoodCabin({ food, index, selected, onPress, width }) {
  return (
    <TouchableOpacity activeOpacity={0.86} onPress={onPress}
      style={{ width, minHeight: 94, borderRadius: 14, marginBottom: 8, paddingVertical: 8, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? '#FFF0B2' : '#FFF9E8', borderWidth: selected ? 3 : 1.5, borderColor: selected ? '#FFB928' : '#DCA94E', shadowColor: '#4A1A18', shadowOpacity: 0.25, shadowRadius: 5, elevation: 5 }}>
      <View style={{ position: 'absolute', top: -5, width: 18, height: 10, borderTopLeftRadius: 10, borderTopRightRadius: 10, backgroundColor: ['#F45C58','#F2C64C','#55B9A5','#8D70D6'][index % 4], borderWidth: 1, borderColor: '#FFF0BD' }} />
      <Text style={{ fontSize: 31, lineHeight: 38 }}>{food.emoji}</Text>
      <Text numberOfLines={1} style={{ color: '#542B22', fontSize: 11, fontWeight: '900' }}>{food.name}</Text>
      <Text style={{ color: '#A34B20', fontSize: 13, fontWeight: '900' }}>{food.multiplier}×</Text>
    </TouchableOpacity>
  );
}

export default function LuckyElephantPanel({ visible, onClose }) {
  const { width, height } = useWindowDimensions();
  const compact = height < 760;
  const [stake, setStake] = useState(100);
  const [selectedFood, setSelectedFood] = useState(null);
  const cabinWidth = Math.max(70, Math.min(104, (width - 58) / 4));
  const ferrisCabins = useMemo(() => [0,1,2,3,4,5].map(i => FOODS[(i * 2) % FOODS.length]), []);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#7D2633" />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#8D2638' }}>
        <View style={{ flex: 1, backgroundColor: '#F7C85E' }}>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 22 }} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <View>
                <Text style={{ color: '#7D2633', fontSize: 10, fontWeight: '900', letterSpacing: 2 }}>TALKZY CARNIVAL</Text>
                <Text style={{ color: '#6D2030', fontSize: compact ? 27 : 32, fontWeight: '900', letterSpacing: 1, textShadowColor: '#FFF1B5', textShadowRadius: 5 }}>LUCKY ELEPHANT</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={{ width: 38, height: 38, borderRadius: 20, backgroundColor: '#7D2633', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFE9A0' }}>
                <Text style={{ color: '#FFF4CF', fontSize: 22, fontWeight: '900' }}>×</Text>
              </TouchableOpacity>
            </View>

            <View style={{ borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: '#9D4A35', backgroundColor: '#69BFD0', padding: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 5 }}>
                {Array.from({ length: 13 }).map((_, i) => <CarnivalBulb key={i} color={i % 2 ? '#FFF4B0' : '#F45B50'} size={6} />)}
              </View>
              <View style={{ alignItems: 'center', paddingTop: 3, paddingBottom: 7 }}>
                <Text style={{ color: '#FFF7D8', fontSize: 11, fontWeight: '900', letterSpacing: 2, textShadowColor: '#6E3340', textShadowRadius: 4 }}>STEP RIGHT UP!</Text>
                <Text style={{ color: '#FFF9D8', fontSize: 18, fontWeight: '900', textShadowColor: '#793449', textShadowRadius: 5 }}>THE FOOD FERRIS WHEEL</Text>
              </View>
              <View style={{ alignItems: 'center', justifyContent: 'center', minHeight: compact ? 130 : 154 }}>
                <View style={{ width: Math.min(width - 80, 245), height: Math.min(width - 80, 245), maxHeight: 230, borderRadius: 140, borderWidth: 8, borderColor: '#FCE9A2', backgroundColor: 'rgba(255,245,196,0.16)', alignItems: 'center', justifyContent: 'center', shadowColor: '#6A3042', shadowOpacity: 0.35, shadowRadius: 8, elevation: 6 }}>
                  <View style={{ position: 'absolute', width: '100%', height: 5, backgroundColor: '#FCE9A2' }} />
                  <View style={{ position: 'absolute', width: 5, height: '100%', backgroundColor: '#FCE9A2' }} />
                  <View style={{ position: 'absolute', width: '72%', height: 5, backgroundColor: '#FCE9A2', transform: [{ rotate: '45deg' }] }} />
                  <View style={{ position: 'absolute', width: '72%', height: 5, backgroundColor: '#FCE9A2', transform: [{ rotate: '-45deg' }] }} />
                  {ferrisCabins.map((food, i) => {
                    const angle = (Math.PI * 2 * i) / 6 - Math.PI / 2;
                    const radius = Math.min(width - 80, 245) * 0.40;
                    return <View key={i} style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: Math.cos(angle) * radius - 19, marginTop: Math.sin(angle) * radius - 19, width: 38, height: 38, borderRadius: 10, backgroundColor: ['#F45C58','#F2C64C','#55B9A5','#8D70D6','#F08A4B','#E66F9A'][i], borderWidth: 2, borderColor: '#FFF2C1', alignItems: 'center', justifyContent: 'center', elevation: 5 }}>
                      <Text style={{ fontSize: 22 }}>{food.emoji}</Text>
                    </View>;
                  })}
                  <View style={{ width: 62, height: 62, borderRadius: 34, backgroundColor: '#FFF0B1', borderWidth: 4, borderColor: '#B95D39', alignItems: 'center', justifyContent: 'center', elevation: 8 }}>
                    <Text style={{ fontSize: 35 }}>🐘</Text>
                  </View>
                </View>
                <View style={{ width: 80, height: 18, borderTopWidth: 7, borderLeftWidth: 6, borderRightWidth: 6, borderColor: '#9B4A36', marginTop: -2 }} />
                <View style={{ width: 125, height: 10, borderRadius: 8, backgroundColor: '#9B4A36' }} />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: 4 }}>
                {Array.from({ length: 13 }).map((_, i) => <CarnivalBulb key={i} color={i % 2 ? '#FFF4B0' : '#F45B50'} size={6} />)}
              </View>
            </View>

            <View style={{ marginTop: 10, padding: 11, borderRadius: 16, backgroundColor: '#FFF0C4', borderWidth: 2, borderColor: '#B85D38' }}>
              <Text style={{ color: '#762A35', fontSize: 15, fontWeight: '900', textAlign: 'center', marginBottom: 9 }}>CHOOSE YOUR LUCKY FOOD</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                {FOODS.map(food => <FoodCabin key={food.name} food={food} index={FOODS.indexOf(food)} selected={selectedFood === food.name} onPress={() => setSelectedFood(food.name)} width={cabinWidth} />)}
              </View>
            </View>

            <View style={{ marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: '#7D2633', borderWidth: 2, borderColor: '#FFE29A' }}>
              <Text style={{ color: '#FFF0BD', textAlign: 'center', fontWeight: '900', fontSize: 15 }}>BETTING CONTROLS</Text>
              <Text style={{ color: '#F6DDAA', textAlign: 'center', fontSize: 11, marginTop: 3 }}>Select your stake</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                {STAKES.map(value => <TouchableOpacity key={value} onPress={() => setStake(value)} style={{ flex: 1, marginHorizontal: 3, paddingVertical: 10, borderRadius: 10, backgroundColor: stake === value ? '#FFE49A' : '#A84A45', borderWidth: 1.5, borderColor: '#F9D58A' }}>
                  <Text style={{ color: stake === value ? '#702534' : '#FFF4D4', textAlign: 'center', fontWeight: '900', fontSize: 12 }}>{value.toLocaleString('en-IN')}</Text>
                </TouchableOpacity>)}
              </View>
              <View style={{ marginTop: 10, padding: 9, borderRadius: 10, backgroundColor: '#68202F' }}>
                <Text style={{ color: '#FFE8B1', textAlign: 'center', fontSize: 12 }}>Selected: {selectedFood || 'Choose a food'}  ·  Stake: {stake.toLocaleString('en-IN')} coins</Text>
              </View>
              <TouchableOpacity onPress={() => Alert.alert('Betting not connected', 'This is the visual panel recreation. Server-authoritative betting and wallet integration have not been connected yet.')} style={{ marginTop: 10, paddingVertical: 13, borderRadius: 12, backgroundColor: '#F4C85F', borderWidth: 2, borderColor: '#FFF0B7' }}>
                <Text style={{ color: '#702534', textAlign: 'center', fontSize: 16, fontWeight: '900', letterSpacing: 1 }}>PLACE BET</Text>
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: '#FFF0C4', borderWidth: 2, borderColor: '#B85D38' }}>
              <Text style={{ color: '#762A35', fontSize: 15, fontWeight: '900' }}>🏆 RECENT WINNING</Text>
              <Text style={{ color: '#8D5B45', fontSize: 12, marginTop: 7 }}>Winning results will appear here when the game backend is connected.</Text>
            </View>
            <Text style={{ color: '#7A2937', textAlign: 'center', fontSize: 10, fontWeight: '800', marginTop: 12 }}>TALKZY · TALK. CONNECT. BELONG.</Text>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
