import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, Dimensions, Animated, Easing } from 'react-native';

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

// Values transcribed from the supplied TALKZY SVIP rules recording.
const RULE_ROWS = [
  ['SVIP1', 50000, null], ['SVIP2', 300000, null],
  ['SVIP3', 1300000, 800000], ['SVIP4', 5300000, 3200000],
  ['SVIP5', 15300000, 7000000], ['SVIP6', 40300000, 17500000],
  ['SVIP7', 90300000, 30000000],
];
const fmt = value => value == null ? '—' : Number(value).toLocaleString('en-IN');

function RulesPage({ onBack }) {
  return (
    <SafeAreaView style={r.root}>
      <View style={r.header}>
        <TouchableOpacity onPress={onBack} style={r.back}><Text style={r.backText}>‹</Text></TouchableOpacity>
        <Text style={r.headerTitle}>SVIP rules</Text>
        <View style={{ width: 38 }} />
      </View>
      <ScrollView contentContainerStyle={r.content} showsVerticalScrollIndicator={false}>
        <Text style={r.heading}>1. SVIP level</Text>
        <Text style={r.paragraph}>The SVIP level is divided into 7 levels. SVIP level is determined by SVIP points within the validity period of 90 days. SVIP points can be obtained by recharging coins (1$ = 5000 SVIP Point).</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View style={r.table}>
            <View style={[r.tableRow, r.tableHead]}>
              <Text style={[r.cell, r.headCell, { width: 76 }]}>SVIP level</Text>
              <Text style={[r.cell, r.headCell, { width: 72 }]}>Medal</Text>
              <Text style={[r.cell, r.headCell, { width: 118 }]}>Total Upgrade Points</Text>
              <Text style={[r.cell, r.headCell, { width: 112 }]}>Maintain Points</Text>
            </View>
            {RULE_ROWS.map((row, i) => (
              <View key={row[0]} style={r.tableRow}>
                <Text style={[r.cell, { width: 76 }]}>{row[0]}</Text>
                <View style={[r.cell, { width: 72, alignItems: 'center' }]}>
                  {i < ICONS.length ? <Image source={ICONS[i]} resizeMode="contain" style={{ width: 31, height: 31 }} /> : <Text style={r.missingIcon}>—</Text>}
                </View>
                <Text style={[r.cell, { width: 118 }]}>{fmt(row[1])}</Text>
                <Text style={[r.cell, { width: 112 }]}>{fmt(row[2])}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
        <Text style={r.heading}>2. SVIP validity</Text>
        <Text style={r.paragraph}>Each SVIP level is valid for 90 days. Within 90 days, if your SVIP score meets a higher level, your SVIP level will be upgraded immediately and your SVIP score will be reset to 0.</Text>
        <Text style={r.paragraph}>If your SVIP level is not upgraded nor eligible for maintaining current level during this period, after the expiration your SVIP level will be reset based on the SVIP points you earned during this period, and your SVIP points will be reset to 0. To maintain your SVIP level, you need to accumulate the SVIP points required to maintain the corresponding SVIP level during this period. Please note that maintain level is only effective for SVIP levels ≤ the highest historical level.</Text>
        <Text style={r.heading}>3. SVIP points</Text>
        <Text style={r.paragraph}>You can earn SVIP points by recharging coins. There is no upper limit on the number of SVIP points you can earn every day. If you refund, all SVIP points earned in this purchase will be deducted.</Text>
        <Text style={r.heading}>4. SVIP freeze</Text>
        <Text style={r.paragraph}>If you do not have enough SVIP scores to deduct for the refund, your SVIP will be frozen until you pay off SVIP scores owed.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function SVIPScreen({ onClose, profile }) {
  const [selected, setSelected] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const svipIconFloat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(svipIconFloat, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(svipIconFloat, { toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [svipIconFloat]);
  const svipIconMotion = { transform: [{ translateY: svipIconFloat.interpolate({ inputRange: [0, 1], outputRange: [4, -4] }) }] };
  const theme = LEVELS[selected];
  const points = Number(profile?.svip_points ?? profile?.svipPoints ?? 0) || 0;

  if (showRules) return <RulesPage onBack={() => setShowRules(false)} />;

  return (
    <SafeAreaView style={[s.root, { backgroundColor: theme.dark }]}>
      <View style={[s.top, { borderBottomColor: theme.edge + '66' }]}>
        <TouchableOpacity onPress={onClose} style={s.back}><Text style={[s.backText, { color: theme.accent }]}>‹</Text></TouchableOpacity>
        <Text style={[s.topTitle, { color: theme.accent }]}>SVIP PRIVILEGES</Text>
        <TouchableOpacity onPress={() => setShowRules(true)} style={[s.rulesButton, { borderColor: theme.edge }]}><Text style={[s.rulesText, { color: theme.accent }]}>RULES</Text></TouchableOpacity>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.levelRail}>
          {LEVELS.map((item, index) => (
            <TouchableOpacity key={item.name} onPress={() => setSelected(index)} style={[s.levelTab, selected === index && { borderColor: item.edge, backgroundColor: item.color + '25' }]}>
              <Animated.View style={svipIconMotion}><Image source={ICONS[index]} resizeMode="contain" style={s.tabIcon} /></Animated.View>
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
            {['Title', 'Medal', 'Frame'].map(label => (
              <View key={label} style={[s.identityCard, { borderColor: theme.edge + '88', backgroundColor: theme.color + '18' }]}>
                <Animated.View style={svipIconMotion}><Image source={ICONS[selected]} resizeMode="contain" style={s.identityIcon} /></Animated.View>
                <Text style={[s.identityTitle, { color: theme.accent }]}>{label}</Text>
              </View>
            ))}
          </View>
        </View>
        <TouchableOpacity onPress={() => setShowRules(true)} style={[s.rulesCard, { borderColor: theme.edge + '88', backgroundColor: theme.color + '16' }]}>
          <Animated.View style={svipIconMotion}><Image source={ICONS[selected]} resizeMode="contain" style={s.rulesIcon} /></Animated.View>
          <View style={{ flex: 1 }}>
            <Text style={[s.rulesCardTitle, { color: theme.accent }]}>SVIP RULES</Text>
            <Text style={s.rulesCardSub}>View level points, 90-day validity, maintenance and freeze rules.</Text>
          </View>
          <Text style={[s.arrow, { color: theme.accent }]}>›</Text>
        </TouchableOpacity>
      </ScrollView>
      <View style={[s.bottomBar, { borderTopColor: theme.edge + '88', backgroundColor: theme.dark }]}>
        <View style={{ flex: 1 }}>
          <Text style={[s.pointsCaption, { color: theme.edge }]}>SVIP POINTS</Text>
          <Text style={[s.pointsValue, { color: theme.accent }]}>{points.toLocaleString('en-IN')}</Text>
        </View>
        <View style={[s.recharge, { backgroundColor: theme.color, borderColor: theme.edge }]}>
          <Text style={[s.rechargeText, { color: '#171018' }]}>RECHARGE</Text>
        </View>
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
  rulesButton: { minWidth: 58, borderWidth: 1, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 6, alignItems: 'center' },
  rulesText: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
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
  identityCard: { flex: 1, minHeight: 84, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center', padding: 6 },
  identityIcon: { width: 43, height: 43, marginBottom: 4 },
  identityTitle: { fontSize: 12, fontWeight: '900' },
  rulesCard: { marginHorizontal: 12, marginTop: 13, padding: 12, borderWidth: 1, borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rulesIcon: { width: 44, height: 44 },
  rulesCardTitle: { fontSize: 13, fontWeight: '900', letterSpacing: 1.3 },
  rulesCardSub: { fontSize: 10, lineHeight: 15, color: '#D0C8D5', marginTop: 3 },
  arrow: { fontSize: 28, fontWeight: '700' },
  bottomBar: { minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1 },
  pointsCaption: { fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  pointsValue: { fontSize: 17, fontWeight: '900', marginTop: 2 },
  recharge: { minWidth: 124, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 22, borderWidth: 1 },
  rechargeText: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
});

const r = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F6F8' },
  header: { height: 50, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#E8E5EA' },
  back: { width: 38, height: 42, justifyContent: 'center' },
  backText: { fontSize: 34, lineHeight: 38, color: '#202027' },
  headerTitle: { fontSize: 15, fontWeight: '800', color: '#22212A' },
  content: { padding: 12, paddingBottom: 30 },
  heading: { fontSize: 14, fontWeight: '800', color: '#25232B', marginTop: 13, marginBottom: 8 },
  paragraph: { fontSize: 12, lineHeight: 19, color: '#45414B', marginBottom: 10 },
  table: { backgroundColor: '#4A2B00', borderRadius: 5, overflow: 'hidden', borderWidth: 1, borderColor: '#D9B56D', marginBottom: 4 },
  tableHead: { backgroundColor: '#3C2200' },
  tableRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#A77B32' },
  cell: { minHeight: 40, paddingHorizontal: 5, paddingVertical: 5, justifyContent: 'center', textAlign: 'center', textAlignVertical: 'center', color: '#FFF0C5', fontSize: 10, fontWeight: '700' },
  headCell: { color: '#FFE8A8', fontSize: 9, fontWeight: '900' },
  missingIcon: { color: '#FFF0C5', fontSize: 16 },
  note: { fontSize: 10, lineHeight: 15, color: '#77717C', marginTop: 5, fontStyle: 'italic' },
});
