import React, { useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, Dimensions, Alert } from 'react-native';

const { width } = Dimensions.get('window');
const LEVELS = [
  { name: 'SVIP 1', color: '#AEB8C2', dark: '#27323D', edge: '#DCE4EA', accent: '#F0F4F7', tone: 'Steel' },
  { name: 'SVIP 2', color: '#E34A55', dark: '#42151D', edge: '#FF9299', accent: '#FFE0E2', tone: 'Red' },
  { name: 'SVIP 3', color: '#A8754D', dark: '#38251B', edge: '#D8A77C', accent: '#F3D5B6', tone: 'Brown' },
  { name: 'SVIP 4', color: '#398FE0', dark: '#102B4A', edge: '#83C2FF', accent: '#D9EEFF', tone: 'Blue' },
  { name: 'SVIP 5', color: '#8C2444', dark: '#35101F', edge: '#D86B8D', accent: '#F4D0DC', tone: 'Red Wine' },
  { name: 'SVIP 6', color: '#D6A52D', dark: '#3C2B0B', edge: '#FFE08A', accent: '#FFF0BF', tone: 'Golden' },
  { name: 'SVIP 7', color: '#8A55D6', dark: '#28143F', edge: '#C5A0FF', accent: '#E9DCFF', tone: 'Purple' },
];
const LOGOS = [
  require('./assets/svip 1 logo.png'), require('./assets/svip 2 logo.png'),
  require('./assets/svip 3 logo.png'), require('./assets/svip 4 logo.png'),
  require('./assets/svip 5 logo.png'), require('./assets/svip 6 logo.png'),
  require('./assets/svip 7 logo.png'),
];
const ICONS = [
  require('./assets/svip 1 icon.png'), require('./assets/svip 2 icon.png'),
  require('./assets/svip 3 icon.png'), require('./assets/svip 4 icon.png'),
  require('./assets/svip 5 icon.png'), require('./assets/svip 6 icon.png'),
  require('./assets/svip 7 icon.png'),
];

export default function SVIPScreen({ onClose, profile }) {
  const [selected, setSelected] = useState(0);
  const theme = LEVELS[selected];
  const points = Number(profile?.svip_points ?? profile?.svipPoints ?? 0) || 0;
  const identity = [
    { title: 'Title', subtitle: 'Exclusive SVIP title' },
    { title: 'Medal', subtitle: 'SVIP level medal' },
    { title: 'Frame', subtitle: 'Exclusive profile frame' },
  ];
  const benefits = [
    { title: 'SVIP Identity', subtitle: 'Distinctive level identity and profile presence', symbol: '✦' },
    { title: 'Exclusive Medal', subtitle: 'Display your selected SVIP emblem', symbol: '♛' },
    { title: 'Premium Profile', subtitle: 'Show your SVIP style across TALKZY', symbol: '◈' },
    { title: 'Special Effects', subtitle: 'Level-themed visual presentation', symbol: '✧' },
  ];
  return (
    <SafeAreaView style={[s.root, { backgroundColor: theme.dark }]}>
      <View style={[s.top, { borderBottomColor: theme.edge + '66' }]}>
        <TouchableOpacity onPress={onClose} style={s.back}><Text style={[s.backText, { color: theme.accent }]}>‹</Text></TouchableOpacity>
        <Text style={[s.topTitle, { color: theme.accent }]}>SVIP PRIVILEGES</Text>
        <View style={{ width: 38 }} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.levelRail}>
          {LEVELS.map((item, index) => (
            <TouchableOpacity key={item.name} onPress={() => setSelected(index)} style={[s.levelTab, selected === index && { borderColor: item.edge, backgroundColor: item.color + '25' }]}>
              <Image source={ICONS[index]} resizeMode="contain" style={s.tabIcon} />
              <Text style={[s.levelLabel, { color: selected === index ? item.accent : '#B8B3C1' }]}>{item.name}</Text>
              {selected === index && <View style={[s.activeLine, { backgroundColor: item.edge }]} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={[s.hero, { borderColor: theme.edge + '99', backgroundColor: theme.color + '18' }]}>
          <View style={[s.heroGlow, { backgroundColor: theme.color + '30' }]} />
          <Image source={LOGOS[selected]} resizeMode="contain" style={s.heroLogo} />
          <Text style={[s.heroTitle, { color: theme.accent }]}>{theme.name}</Text>
          <Text style={[s.heroSubtitle, { color: theme.edge }]}>{theme.tone.toUpperCase()} COLLECTION</Text>
        </View>
        <View style={[s.section, { borderColor: theme.edge + '88', backgroundColor: theme.dark + 'DD' }]}>
          <Text style={[s.sectionTitle, { color: theme.accent }]}>SVIP IDENTITY</Text>
          <View style={s.identityRow}>
            {identity.map((item, index) => (
              <View key={item.title} style={[s.identityCard, { borderColor: theme.edge + '88', backgroundColor: theme.color + '18' }]}>
                <Image source={ICONS[selected]} resizeMode="contain" style={s.identityIcon} />
                <Text style={[s.identityTitle, { color: theme.accent }]}>{item.title}</Text>
                <Text style={s.identitySub}>{item.subtitle}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={[s.section, { borderColor: theme.edge + '88', backgroundColor: theme.dark + 'DD' }]}>
          <Text style={[s.sectionTitle, { color: theme.accent }]}>SVIP PRIVILEGES</Text>
          <View style={s.benefitGrid}>
            {benefits.map((item) => (
              <View key={item.title} style={[s.benefitCard, { borderColor: theme.edge + '66', backgroundColor: theme.color + '16' }]}>
                <View style={[s.benefitSymbol, { borderColor: theme.edge, backgroundColor: theme.color + '30' }]}><Text style={{ color: theme.accent, fontSize: 22 }}>{item.symbol}</Text></View>
                <Text style={[s.benefitTitle, { color: theme.accent }]}>{item.title}</Text>
                <Text style={s.benefitSub}>{item.subtitle}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={[s.bottomBar, { borderTopColor: theme.edge + '88', backgroundColor: theme.dark }]}>
        <View style={{ flex: 1 }}>
          <Text style={[s.pointsCaption, { color: theme.edge }]}>SVIP POINTS</Text>
          <Text style={[s.pointsValue, { color: theme.accent }]}>{points.toLocaleString('en-IN')}</Text>
        </View>
        <TouchableOpacity onPress={() => Alert.alert('SVIP Recharge', 'SVIP purchase and recharge will be connected to the SVIP service when its purchase rules are configured.')} style={[s.recharge, { backgroundColor: theme.color, borderColor: theme.edge }]}>
          <Text style={[s.rechargeText, { color: '#171018' }]}>RECHARGE</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  top: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderBottomWidth: 1, backgroundColor: '#08070B55' },
  back: { width: 38, height: 42, justifyContent: 'center' },
  backText: { fontSize: 34, lineHeight: 38 },
  topTitle: { fontSize: 14, fontWeight: '900', letterSpacing: 1.6 },
  scroll: { paddingBottom: 14 },
  levelRail: { paddingHorizontal: 10, height: 82, alignItems: 'center', gap: 8 },
  levelTab: { width: 72, height: 70, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFFFFF18', borderRadius: 10 },
  tabIcon: { width: 39, height: 39 },
  levelLabel: { fontSize: 10, fontWeight: '900', marginTop: 1 },
  activeLine: { position: 'absolute', bottom: 0, width: 34, height: 3, borderRadius: 3 },
  hero: { marginHorizontal: 12, marginTop: 4, minHeight: Math.min(310, width * .72), borderWidth: 1.5, borderRadius: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingVertical: 15 },
  heroGlow: { position: 'absolute', width: 220, height: 220, borderRadius: 110 },
  heroLogo: { width: '90%', height: Math.min(220, width * .53) },
  heroTitle: { fontSize: 21, fontWeight: '900', letterSpacing: 2, marginTop: 1 },
  heroSubtitle: { fontSize: 9, fontWeight: '800', letterSpacing: 3, marginTop: 4 },
  section: { marginHorizontal: 12, marginTop: 13, borderWidth: 1, borderRadius: 15, padding: 12 },
  sectionTitle: { fontSize: 13, fontWeight: '900', letterSpacing: 1.5, textAlign: 'center', marginBottom: 12 },
  identityRow: { flexDirection: 'row', gap: 7 },
  identityCard: { flex: 1, minHeight: 112, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center', padding: 6 },
  identityIcon: { width: 43, height: 43, marginBottom: 4 },
  identityTitle: { fontSize: 12, fontWeight: '900' },
  identitySub: { fontSize: 8, color: '#D0C8D5', textAlign: 'center', marginTop: 3 },
  benefitGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  benefitCard: { width: '48.5%', minHeight: 124, borderWidth: 1, borderRadius: 11, alignItems: 'center', padding: 9, justifyContent: 'center' },
  benefitSymbol: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  benefitTitle: { fontSize: 11, fontWeight: '900', textAlign: 'center' },
  benefitSub: { fontSize: 9, lineHeight: 13, color: '#D0C8D5', textAlign: 'center', marginTop: 4 },
  bottomBar: { minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1 },
  pointsCaption: { fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  pointsValue: { fontSize: 17, fontWeight: '900', marginTop: 2 },
  recharge: { minWidth: 124, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 22, borderWidth: 1 },
  rechargeText: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
});
