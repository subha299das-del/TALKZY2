import React, { useCallback, useEffect, useMemo, useState } from 'react';
import HtmlCssIcon from './HtmlCssIcon';
import HtmlRoomRewards from './HtmlRoomRewards';
import {
  View, Text, ScrollView, TouchableOpacity, ActivityIndicator,
  Alert, RefreshControl, Animated
} from 'react-native';

const C = {
  bg: '#090D18', panel: '#141B2B', panel2: '#1B2540',
  line: '#303B58', text: '#F5F6FC', muted: '#AAB4CC',
  gold: '#F5D477', goldDeep: '#9C6B25', purple: '#7C5CFC',
  green: '#55D6A0', red: '#FF9D9D'
};
const fmt = value => Number(value || 0).toLocaleString('en-IN');
const money = value => fmt(value);
const card = {
  backgroundColor: C.panel, borderRadius: 17, borderWidth: 1,
  borderColor: C.line, padding: 15, marginBottom: 13
};
const heading = { color: C.text, fontSize: 15, fontWeight: '900' };
const sub = { color: C.muted, fontSize: 11, lineHeight: 17 };

const coinFallback = [
  { trophy_min: 0, medal_key: 'base', reward_ratio: 0.05, weekly_limit: 12000000 },
  { trophy_min: 40000000, medal_key: 'medal_40m', reward_ratio: 0.06, weekly_limit: 16000000 },
  { trophy_min: 120000000, medal_key: 'medal_120m', reward_ratio: 0.07, weekly_limit: 20000000 },
  { trophy_min: 400000000, medal_key: 'medal_400m', reward_ratio: 0.08, weekly_limit: 22000000 },
  { trophy_min: 1200000000, medal_key: 'medal_1200m', reward_ratio: 0.09, weekly_limit: 24000000 },
  { trophy_min: 2400000000, medal_key: 'medal_2400m', reward_ratio: 0.10, weekly_limit: 26000000 },
  { trophy_min: 4000000000, medal_key: 'medal_4000m', reward_ratio: 0.11, weekly_limit: 28000000 },
  { trophy_min: 20000000000, medal_key: 'medal_20000m', reward_ratio: 0.11, weekly_limit: 60000000 },
  { trophy_min: 40000000000, medal_key: 'medal_40000m', reward_ratio: 0.11, weekly_limit: 120000000 }
];
const supportFallback = [
  { trophy_min: 800000, owner_reward: 21000, admin_total: 48000, suggested_admin_min: 2, suggested_admin_max: 4, admin_reward_low: 12000, admin_reward_high: 24000, admin_low_quantity: 4, admin_high_quantity: 2 },
  { trophy_min: 4000000, owner_reward: 120000, admin_total: 240000, suggested_admin_min: 2, suggested_admin_max: 4, admin_reward_low: 60000, admin_reward_high: 120000, admin_low_quantity: 4, admin_high_quantity: 2 },
  { trophy_min: 16000000, owner_reward: 600000, admin_total: 720000, suggested_admin_min: 3, suggested_admin_max: 6, admin_reward_low: 120000, admin_reward_high: 240000, admin_low_quantity: 6, admin_high_quantity: 3 },
  { trophy_min: 40000000, owner_reward: 1500000, admin_total: 1920000, suggested_admin_min: 4, suggested_admin_max: 8, admin_reward_low: 240000, admin_reward_high: 480000, admin_low_quantity: 8, admin_high_quantity: 4 },
  { trophy_min: 120000000, owner_reward: 4500000, admin_total: 5400000, suggested_admin_min: 6, suggested_admin_max: 12, admin_reward_low: 450000, admin_reward_high: 900000, admin_low_quantity: 12, admin_high_quantity: 6 },
  { trophy_min: 240000000, owner_reward: 5400000, admin_total: 9000000, suggested_admin_min: 6, suggested_admin_max: 15, admin_reward_low: 600000, admin_reward_high: 1500000, admin_low_quantity: 15, admin_high_quantity: 6 },
  { trophy_min: 400000000, owner_reward: 6000000, admin_total: 18000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 900000, admin_reward_high: 1800000, admin_low_quantity: 20, admin_high_quantity: 10 },
  { trophy_min: 800000000, owner_reward: 12000000, admin_total: 21000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 1050000, admin_reward_high: 2100000, admin_low_quantity: 20, admin_high_quantity: 10 },
  { trophy_min: 1600000000, owner_reward: 18000000, admin_total: 30000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 1500000, admin_reward_high: 3000000, admin_low_quantity: 20, admin_high_quantity: 10 },
  { trophy_min: 2400000000, owner_reward: 22500000, admin_total: 45000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 2250000, admin_reward_high: 4500000, admin_low_quantity: 20, admin_high_quantity: 10 },
  { trophy_min: 4000000000, owner_reward: 30000000, admin_total: 60000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 3000000, admin_reward_high: 6000000, admin_low_quantity: 20, admin_high_quantity: 10 }
];

function Panel({ children, style }) {
  return <View style={[card, style]}>{children}</View>;
}
function Metric({ label, value, accent }) {
  return <View style={{ flex: 1, minWidth: 88, padding: 10, borderRadius: 12, backgroundColor: '#101728', marginRight: 7, marginTop: 7 }}>
    <Text style={{ color: C.muted, fontSize: 10 }}>{label}</Text>
    <Text style={{ color: accent || C.text, fontWeight: '900', fontSize: 16, marginTop: 5 }}>{fmt(value)}</Text>
  </View>;
}
function TableCell({ children, width = 112, header = false, last = false, light = false }) {
  return <View style={{ width, minHeight: header ? 48 : 46, paddingHorizontal: 8, paddingVertical: 8, justifyContent: 'center', borderRightWidth: last ? 0 : 1, borderRightColor: light ? '#E5E7EB' : '#34405C', borderBottomWidth: header ? 0 : 1, borderBottomColor: light ? '#E5E7EB' : '#29344D' }}>
    <Text style={{ color: header ? (light ? '#FFFFFF' : C.gold) : (light ? '#273247' : C.text), fontSize: header ? 10 : 11, fontWeight: header ? '900' : '700', textAlign: 'center' }}>{children}</Text>
  </View>;
}
function DataTable({ columns, rows, rowKey, light = false }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator>
    <View style={{ borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: light ? '#DCE2EC' : C.line }}>
      <View style={{ flexDirection: 'row', backgroundColor: light ? '#6550C8' : '#202B43' }}>
        {columns.map((col, i) => <TableCell key={col.key} width={col.width} header light={light} last={i === columns.length - 1}>{col.label}</TableCell>)}
      </View>
      {rows.map((row, index) => <View key={rowKey ? rowKey(row, index) : String(index)} style={{ flexDirection: 'row', backgroundColor: light ? (index % 2 ? '#F7F8FC' : '#FFFFFF') : (index % 2 ? '#121B2C' : '#172238') }}>
        {columns.map((col, i) => <TableCell key={col.key} width={col.width} light={light} last={i === columns.length - 1}>{col.render ? col.render(row) : row[col.key]}</TableCell>)}
      </View>)}
    </View>
  </ScrollView>;
}

export default function RoomRewards({ api, roomId, page, onBack }) {
  const isCoins = page === 'coins';
  const title = isCoins ? 'Room Coins' : 'Room Rewards';
  const giftMotion = React.useRef(new Animated.Value(0)).current;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(giftMotion, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(giftMotion, { toValue: -1, duration: 180, useNativeDriver: true }),
      Animated.timing(giftMotion, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.delay(900)
    ]));
    animation.start();
    return () => animation.stop();
  }, [giftMotion]);

  const load = useCallback(async (quiet = false) => {
    if (!roomId) {
      setLoading(false);
      return;
    }
    if (!quiet) setLoading(true);
    try {
      const result = await api(isCoins
        ? `/api/rooms/${roomId}/coins`
        : `/api/rooms/${roomId}/support`);
      setData(result || {});
    } catch (error) {
      Alert.alert('Could not load', error?.message || `Unable to load ${title.toLowerCase()}.`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [api, roomId, isCoins, title]);

  useEffect(() => { load(); }, [load]);

  const runAction = useCallback(async (path, successTitle, successMessage) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await api(path, { method: 'POST', body: JSON.stringify({}) });
      await load(true);
      if (!isCoins) Alert.alert(successTitle, successMessage || result?.message || 'Your request was completed.');
    } catch (error) {
      Alert.alert('TALKZY', error?.message || 'The request could not be completed.');
    } finally {
      setBusy(false);
    }
  }, [api, busy, load]);

  const coinRules = useMemo(() => {
    const rules = Array.isArray(data?.coinRules) && data.coinRules.length ? data.coinRules : coinFallback;
    return [...rules].sort((a, b) => Number(a.trophy_min) - Number(b.trophy_min));
  }, [data?.coinRules]);
  const supportRules = useMemo(() => {
    const rules = Array.isArray(data?.rewardRules) && data.rewardRules.length ? data.rewardRules : supportFallback;
    return [...rules].sort((a, b) => Number(a.trophy_min) - Number(b.trophy_min));
  }, [data?.rewardRules]);
  const activeSupportRule = useMemo(() => supportRules.filter(rule => Number(rule.trophy_min) <= Number(data?.roomTrophy || 0)).slice(-1)[0], [supportRules, data?.roomTrophy]);

  const removeCandidate = useCallback((candidate) => {
    Alert.alert('Remove admin?', 'Remove this administrator from the room reward candidate list?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        setBusy(true);
        try {
          await api(`/api/rooms/${roomId}/support/candidates/${candidate.id}`, { method: 'DELETE' });
          await load(true);
        } catch (error) {
          Alert.alert('TALKZY', error?.message || 'Could not remove this candidate.');
        } finally { setBusy(false); }
      }}
    ]);
  }, [api, roomId, load]);

  const ratio = Number(data?.ratio || 0);
  const claimable = Number(data?.claimable || 0);
  const trophy = Number(data?.roomTrophy || 0);
  const registered = data?.registered === true;
  const canRegister = (data?.isOwner || data?.isAdmin) && !registered && trophy >= 800000 && Number(data?.candidateCount ?? data?.candidates?.length ?? 0) < 20;

  if (loading) return <View style={{ flex: 1, backgroundColor: '#F5F7FC', alignItems: 'center', justifyContent: 'center' }}>
    <ActivityIndicator color={C.purple} size="large" />
    <Text style={{ color: C.muted, marginTop: 12 }}>Loading {title}…</Text>
  </View>;

  return (
    <HtmlRoomRewards
      isCoins={isCoins}
      title={title}
      data={data}
      ratio={ratio}
      claimable={claimable}
      trophy={trophy}
      registered={registered}
      canRegister={canRegister}
      busy={busy}
      coinRules={coinRules}
      supportRules={supportRules}
      activeSupportRule={activeSupportRule}
      showRules={showRules}
      onBack={onBack}
      onRefresh={() => { setRefreshing(true); load(true); }}
      onToggleRules={() => setShowRules(value => !value)}
      onClaim={() => runAction(`/api/rooms/${roomId}/coins/claim`, 'Room Coins collected', `${fmt(claimable)} coins have been added to your main account balance.`)}
      onRegister={() => runAction(`/api/rooms/${roomId}/support/register`, 'Registration successful', 'You have been added to this room’s weekly reward candidate list.')}
      onQuit={() => Alert.alert('Quit registration?', 'You will leave this room’s weekly reward candidate list.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Quit', style: 'destructive', onPress: () => runAction(`/api/rooms/${roomId}/support/quit`, 'Registration removed', 'You have left the candidate list.') }
      ])}
    />
  );
}
