import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, Image, ImageBackground, StyleSheet, Dimensions, Animated, Easing, Modal } from 'react-native';
import Svg, { Rect, Defs, Mask, Image as SvgImage, LinearGradient, Stop } from 'react-native-svg';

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
const AnimatedSvipRect = Animated.createAnimatedComponent(Rect);

function MainSvipLight({ size, source }) {
  const sweep = useRef(new Animated.Value(-1)).current;
  const floatY = useRef(new Animated.Value(0)).current;
  const imageSource = Image.resolveAssetSource(source)?.uri;
  useEffect(() => {
    const shineAnimation = Animated.loop(Animated.sequence([
      Animated.timing(sweep, { toValue: 1, duration: 1900, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      Animated.delay(650),
      Animated.timing(sweep, { toValue: -1, duration: 0, useNativeDriver: false }),
      Animated.delay(250),
    ]));
    const floatAnimation = Animated.loop(Animated.sequence([
      Animated.timing(floatY, { toValue: -7, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(floatY, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    shineAnimation.start();
    floatAnimation.start();
    return () => {
      shineAnimation.stop();
      floatAnimation.stop();
    };
  }, [sweep, floatY]);
  const shineX = sweep.interpolate({ inputRange: [-1, 1], outputRange: [-size * .35, size * 1.05] });
  return (
    <Animated.View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', transform: [{ translateY: floatY }] }}>
      <Image source={source} resizeMode="contain" style={{ width: size, height: size, backgroundColor: 'transparent' }} />
      {!!imageSource && <Svg pointerEvents="none" width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <Mask id="svip-emblem-alpha-mask" x="0" y="0" width={size} height={size} maskUnits="userSpaceOnUse">
            <SvgImage href={imageSource} x="0" y="0" width={size} height={size} preserveAspectRatio="xMidYMid meet" />
          </Mask>
          <LinearGradient id="svip-emblem-shine" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.12" />
            <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.82" />
            <Stop offset="0.58" stopColor="#FFF1C9" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <AnimatedSvipRect x={shineX} y="0" width={size * .34} height={size} fill="url(#svip-emblem-shine)" mask="url(#svip-emblem-alpha-mask)" />
      </Svg>}
    </Animated.View>
  );
}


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
  const [activePrivilege, setActivePrivilege] = useState(null);
  const theme = LEVELS[selected];
  const points = Number(profile?.svip_points ?? profile?.svipPoints ?? 0) || 0;

  if (showRules) return <RulesPage onBack={() => setShowRules(false)} />;

  return (
    <ImageBackground source={require('./assets/svip background dp 1.png')} resizeMode="cover" imageStyle={s.pageBackgroundImage} style={s.pageBackground}>
      <SafeAreaView style={[s.root, { backgroundColor: 'transparent' }]}>
      <View style={[s.top, { borderBottomColor: theme.edge + '66' }]}>
        <TouchableOpacity onPress={onClose} style={s.back}><Text style={[s.backText, { color: theme.accent }]}>‹</Text></TouchableOpacity>
        <Image source={LOGOS[selected]} resizeMode="contain" style={s.headerLogo} />
        <TouchableOpacity onPress={() => setShowRules(true)} style={[s.rulesButton, { borderColor: theme.edge }]}><Text style={[s.rulesText, { color: theme.accent }]}>RULES</Text></TouchableOpacity>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.levelRail}>
          {LEVELS.map((item, index) => (
            <TouchableOpacity
              key={item.name}
              activeOpacity={0.7}
              onPress={() => {
                setSelected(index);
                setActivePrivilege(null);
              }}
              style={[s.levelTab, selected === index && { borderColor: item.edge, backgroundColor: item.color + '25' }]}
              accessibilityRole="button"
              accessibilityLabel={item.name}
              accessibilityState={{ selected: selected === index }}
              hitSlop={8}
            >
              <Image pointerEvents="none" source={ICONS[index]} resizeMode="contain" style={s.tabIcon} />
              <Text pointerEvents="none" style={[s.levelLabel, { color: selected === index ? item.accent : '#B8B3C1' }]}>{item.name}</Text>
              {selected === index && <><View style={[s.activeLine, { backgroundColor: item.edge }]} /><View style={s.levelPointer}><View style={s.maintenancePointerLine} /><View style={[s.pointerTip, { borderTopColor: item.edge }]} /></View></>}
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={s.hero}>
          <View style={s.heroIconPosition}>
            <MainSvipLight size={Math.min(270, width * .70)} source={ICONS[selected]} />
          </View>
        </View>
        <View style={[s.section, { borderColor: theme.edge + '88', backgroundColor: theme.dark + 'DD' }]}>
          <View style={s.identityRow}>
            <TouchableOpacity activeOpacity={0.85} onPress={() => setActivePrivilege('TITLE')} style={[s.identityCard, { borderColor: theme.edge + '88', backgroundColor: theme.color + '18' }]}>
              <Image source={LOGOS[selected]} resizeMode="contain" style={s.identityLogo} />
              <Text style={[s.identityTitle, { color: theme.accent }]}>TITLE</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} onPress={() => setActivePrivilege('MEDAL')} style={[s.identityCard, { borderColor: theme.edge + '88', backgroundColor: theme.color + '18' }]}>
              <Image source={ICONS[selected]} resizeMode="contain" style={s.identityIcon} />
              <Text style={[s.identityTitle, { color: theme.accent }]}>MEDAL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      <View style={[s.bottomBar, { borderTopColor: theme.edge + '88', backgroundColor: 'transparent' }]}>
        <View style={{ flex: 1 }}>
          <Text style={[s.pointsCaption, { color: theme.edge }]}>SVIP POINTS</Text>
          <Text style={[s.pointsValue, { color: theme.accent }]}>{points.toLocaleString('en-IN')}</Text>
          <View style={s.svipPointsPointer}>
            <View style={s.svipPointsPointerLine} />
            <View style={[s.svipPointsPointerTip, { borderBottomColor: theme.edge }]} />
          </View>
        </View>
        <View style={[s.recharge, { backgroundColor: theme.color, borderColor: theme.edge }]}>
          <Text style={[s.rechargeText, { color: '#171018' }]}>RECHARGE</Text>
        </View>
      </View>
      <Modal visible={activePrivilege !== null} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setActivePrivilege(null)}>
        <View style={s.privilegeModalBackdrop}>
          <View style={s.privilegeModal}>
            <View style={s.privilegeModalHeader}>
              <Text style={s.privilegeModalHeading}>{activePrivilege === 'TITLE' ? 'TITLE' : 'MEDAL'}</Text>
              <TouchableOpacity onPress={() => setActivePrivilege(null)} style={s.privilegeModalClose}>
                <Text style={s.privilegeModalCloseText}>×</Text>
              </TouchableOpacity>
            </View>
            <View style={s.privilegeModalContent}>
              {activePrivilege === 'TITLE' ? (
                <View style={s.modalTitleShineClip}>
                  <Image source={LOGOS[selected]} resizeMode="contain" style={s.privilegeModalTitleImage} />
                </View>
              ) : (
                <View style={s.modalMedalShineClip}>
                  <Image source={ICONS[selected]} resizeMode="contain" style={s.privilegeModalMedalImage} />
                </View>
              )}
              <Text style={s.privilegeModalLevel}>{LEVELS[selected].name}</Text>
            </View>
          </View>
        </View>
      </Modal>
      </SafeAreaView>
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  pageBackground: { flex: 1, width: '100%' },
  pageBackgroundImage: { width: '100%', height: '100%' },
  root: { flex: 1 },
  top: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderBottomWidth: 1, backgroundColor: '#08070B55' },
  back: { width: 38, height: 42, justifyContent: 'center' },
  backText: { fontSize: 34, lineHeight: 38 },
  headerLogo: { width: 116, height: 38 },
  rulesButton: { minWidth: 58, borderWidth: 1, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 6, alignItems: 'center' },
  rulesText: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  scroll: { paddingBottom: 14 },
  levelRail: { paddingHorizontal: 10, height: 82, alignItems: 'center', gap: 8 },
  levelTab: { width: 72, height: 70, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderWidth: 0 },
  tabIcon: { width: 39, height: 39 },
  levelLabel: { fontSize: 10, fontWeight: '900', marginTop: 1 },
  activeLine: { position: 'absolute', bottom: 0, width: 34, height: 3, borderRadius: 3 },
  levelPointer: { position: 'absolute', bottom: -11, alignItems: 'center', justifyContent: 'center', width: 24, height: 12, zIndex: 3 },
  maintenancePointerLine: { width: 20, height: 3, borderRadius: 2, backgroundColor: '#FFD400', marginBottom: 1 },
  pointerTip: { width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 6, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  hero: { marginHorizontal: 0, marginTop: 50, width: '100%', height: Math.min(340, width * .86), alignItems: 'center', justifyContent: 'flex-end', overflow: 'visible' },
  heroIconPosition: { position: 'absolute', bottom: 118, alignItems: 'center', justifyContent: 'center' },
  heroIcon: { width: Math.min(270, width * .70), height: Math.min(270, width * .70) },
  heroIconShineClip: { width: Math.min(270, width * .70), height: Math.min(270, width * .70), overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  iconLightSweep: { position: 'absolute', top: -24, bottom: -24, width: 30, backgroundColor: 'rgba(255,255,255,0.48)', opacity: 0.75, borderRadius: 20 },
  modalTitleShineClip: { width: 220, height: 130, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  modalMedalShineClip: { width: 170, height: 170, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  section: { marginHorizontal: 12, marginTop: 63, borderWidth: 1, borderRadius: 15, padding: 12 },
  identityRow: { flexDirection: 'row', gap: 7 },
  identityCard: { flex: 1, minHeight: 84, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center', padding: 6 },
  identityIcon: { width: 48, height: 48, marginBottom: 4 },
  identityLogo: { width: 92, height: 48, marginBottom: 4 },
  identityTitle: { fontSize: 12, fontWeight: '900' },
  privilegeModalBackdrop: { flex: 1, backgroundColor: 'rgba(5, 3, 15, 0.76)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  privilegeModal: { width: '100%', maxWidth: 340, minHeight: 280, borderRadius: 22, padding: 16, backgroundColor: '#54218F', borderWidth: 1.5, borderColor: '#C9A4FF', shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 14 },
  privilegeModalHeader: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  privilegeModalHeading: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', letterSpacing: 1.5 },
  privilegeModalClose: { position: 'absolute', right: 0, top: -7, width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  privilegeModalCloseText: { color: '#FFFFFF', fontSize: 30, lineHeight: 32, fontWeight: '300' },
  privilegeModalContent: { flex: 1, minHeight: 210, alignItems: 'center', justifyContent: 'center', gap: 14, paddingVertical: 16 },
  privilegeModalTitleImage: { width: 220, height: 130 },
  privilegeModalMedalImage: { width: 170, height: 170 },
  privilegeModalLevel: { color: '#F4E8FF', fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  bottomBar: { minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1 },
  pointsCaption: { fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  pointsValue: { fontSize: 17, fontWeight: '900', marginTop: 2 },
  svipPointsPointer: { alignItems: 'center', alignSelf: 'flex-start', marginTop: 4, marginLeft: 22, width: 34, height: 14, justifyContent: 'flex-start' },
  svipPointsPointerLine: { width: 30, height: 3, borderRadius: 2, backgroundColor: '#FFD400', marginBottom: 1 },
  svipPointsPointerTip: { width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderBottomWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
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
