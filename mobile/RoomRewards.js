import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  { trophy_min: 800000, owner_reward: 7000, admin_total: 16000, suggested_admin_min: 2, suggested_admin_max: 4, admin_reward_low: 4000, admin_reward_high: 8000, admin_low_quantity: 4, admin_high_quantity: 2 },
  { trophy_min: 4000000, owner_reward: 40000, admin_total: 80000, suggested_admin_min: 2, suggested_admin_max: 4, admin_reward_low: 20000, admin_reward_high: 40000, admin_low_quantity: 4, admin_high_quantity: 2 },
  { trophy_min: 16000000, owner_reward: 200000, admin_total: 240000, suggested_admin_min: 3, suggested_admin_max: 6, admin_reward_low: 40000, admin_reward_high: 80000, admin_low_quantity: 6, admin_high_quantity: 3 },
  { trophy_min: 40000000, owner_reward: 500000, admin_total: 640000, suggested_admin_min: 4, suggested_admin_max: 8, admin_reward_low: 80000, admin_reward_high: 160000, admin_low_quantity: 8, admin_high_quantity: 4 },
  { trophy_min: 120000000, owner_reward: 1500000, admin_total: 1800000, suggested_admin_min: 6, suggested_admin_max: 12, admin_reward_low: 150000, admin_reward_high: 300000, admin_low_quantity: 12, admin_high_quantity: 6 },
  { trophy_min: 240000000, owner_reward: 1800000, admin_total: 3000000, suggested_admin_min: 6, suggested_admin_max: 15, admin_reward_low: 200000, admin_reward_high: 500000, admin_low_quantity: 15, admin_high_quantity: 6 },
  { trophy_min: 400000000, owner_reward: 2000000, admin_total: 6000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 300000, admin_reward_high: 600000, admin_low_quantity: 20, admin_high_quantity: 10 },
  { trophy_min: 800000000, owner_reward: 4000000, admin_total: 7000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 350000, admin_reward_high: 700000, admin_low_quantity: 20, admin_high_quantity: 10 },
  { trophy_min: 1600000000, owner_reward: 6000000, admin_total: 10000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 500000, admin_reward_high: 1000000, admin_low_quantity: 20, admin_high_quantity: 10 },
  { trophy_min: 2400000000, owner_reward: 7500000, admin_total: 15000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 750000, admin_reward_high: 1500000, admin_low_quantity: 20, admin_high_quantity: 10 },
  { trophy_min: 4000000000, owner_reward: 10000000, admin_total: 20000000, suggested_admin_min: 10, suggested_admin_max: 20, admin_reward_low: 1000000, admin_reward_high: 2000000, admin_low_quantity: 20, admin_high_quantity: 10 }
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
      Alert.alert(successTitle, successMessage || result?.message || 'Your request was completed.');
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

  return <View style={{ flex: 1, backgroundColor: '#F5F7FC' }}>
    <View style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: '#E7EAF2', backgroundColor: '#FFFFFF' }}>
      <TouchableOpacity onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to room settings" style={{ width: 44, height: 48, justifyContent: 'center' }}>
        <Text style={{ color: '#202536', fontSize: 30 }}>‹</Text>
      </TouchableOpacity>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <Animated.Text style={{ fontSize: 22, marginRight: 8, transform: [{ rotate: giftMotion.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) }] }}>🎁</Animated.Text>
        <Text style={{ color: '#202536', fontSize: 18, fontWeight: '900' }}>{title}</Text>
      </View>
      <TouchableOpacity onPress={() => load(true)} accessibilityRole="button" accessibilityLabel="Refresh" style={{ width: 44, height: 48, alignItems: 'flex-end', justifyContent: 'center' }}>
        <Text style={{ color: '#7158D8', fontSize: 22 }}>↻</Text>
      </TouchableOpacity>
    </View>

    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ backgroundColor: '#F5F7FC' }}
      contentContainerStyle={{ padding: 16, paddingBottom: 34 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(true); }} tintColor="#C9B9FF" />}
    >
      {isCoins ? <>
        <Panel style={isCoins ? { backgroundColor: '#FFFFFF', borderColor: '#DED9F5', borderRadius: 22, padding: 18, shadowColor: '#4D3A9B', shadowOpacity: 0.10, shadowRadius: 12, elevation: 3 } : { backgroundColor: '#211D3C', borderColor: '#66538F' }}>
          <Text style={{ color: '#6D5AC2', fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>ROOM ACCOUNT BALANCE  ·  {ratio}% GIFT SHARE</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 11 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#202536', fontSize: 31, fontWeight: '900' }}>{fmt(claimable)} 🪙</Text>
              <Text style={[sub, { color: '#778197' }]}>Available to collect</Text>
            </View>
            <TouchableOpacity
              disabled={busy || !data?.isOwner || claimable <= 0}
              onPress={() => runAction(`/api/rooms/${roomId}/coins/claim`, 'Room Coins collected', `${fmt(claimable)} coins have been added to your main account balance.`)}
              style={{ backgroundColor: '#7158D8', paddingHorizontal: 23, paddingVertical: 12, borderRadius: 13, opacity: !data?.isOwner || claimable <= 0 || busy ? 0.45 : 1 }}
            >
              {busy ? <ActivityIndicator color="#3D2A0B" /> : <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>GET</Text>}
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', marginTop: 14 }}>
            <Metric label="Today reward" value={data?.todayReward} accent={C.gold} />
            <Metric label="This week" value={data?.weekReward} accent={C.green} />
            <Metric label="Last week" value={data?.lastWeekReward} />
          </View>
          <Text style={{ color: '#778197', fontSize: 11, lineHeight: 17, marginTop: 12 }}>A share of every gift is added automatically to this room account. The owner can transfer the available balance to their main account using GET.</Text>
          {!data?.isOwner && <Text style={{ color: '#9A7A35', fontSize: 11, marginTop: 8 }}>Only the room owner can collect these coins.</Text>}
        </Panel>

        <Panel style={{ backgroundColor: '#FFFFFF', borderColor: '#E1E5EF', borderRadius: 20, shadowColor: '#26334D', shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 }}>
          <Text style={{ color: '#252D40', fontSize: 16, fontWeight: '900', textAlign: 'center' }}>ROOM TROPHY · {fmt(trophy)}</Text>
          <Text style={{ color: '#788297', fontSize: 10, textAlign: 'center', marginTop: 4 }}>Weekly trophy determines the room coin reward tier.</Text>
          <View style={{ marginTop: 13 }}>
            <DataTable
              columns={[
                { key: 'trophy_min', label: 'ROOM TROPHY', width: 125, render: row => row.trophy_min === 0 ? 'Starting tier' : fmt(row.trophy_min) },
                { key: 'medal_key', label: 'MEDAL', width: 120, render: row => row.trophy_min === 0 ? '—' : (Number(row.trophy_min) >= 1000000000 ? `${Number(row.trophy_min) / 1000000000}B` : `${Number(row.trophy_min) / 1000000}M`) },
                { key: 'reward_ratio', label: 'REWARD RATIO', width: 112, render: row => `${Math.round(Number(row.reward_ratio) * 100)}%` },
                { key: 'weekly_limit', label: 'WEEKLY LIMIT', width: 125, render: row => fmt(row.weekly_limit) }
              ]}
              rows={coinRules}
            />
          </View>
        </Panel>

        <Panel style={isCoins ? { backgroundColor: '#FFFFFF', borderColor: '#E1E5EF', borderRadius: 18 } : undefined}>
          <TouchableOpacity onPress={() => setShowRules(value => !value)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[heading, isCoins ? { color: '#252D40' } : null]}>Room Coin Rules</Text>
            <Text style={{ color: isCoins ? '#7158D8' : C.gold, fontWeight: '900' }}>{showRules ? '−' : '+'}</Text>
          </TouchableOpacity>
          {showRules && <View style={{ marginTop: 10 }}>
            <Text style={[sub, isCoins ? { color: '#657087' } : null]}>• The room owner collects the room coin reward.</Text>
            <Text style={[sub, { marginTop: 6 }, isCoins ? { color: '#657087' } : null]}>• Reward is calculated from eligible weekly room gift trophies and the applicable reward ratio.</Text>
            <Text style={[sub, { marginTop: 6 }, isCoins ? { color: '#657087' } : null]}>• The weekly reward cannot exceed the limit shown for the room's trophy tier.</Text>
            <Text style={[sub, { marginTop: 6 }, isCoins ? { color: '#657087' } : null]}>• Once collected, the same weekly reward cannot be claimed again.</Text>
            <Text style={[sub, { marginTop: 8 }, isCoins ? { color: '#657087' } : null]}>• Medal tiers by room trophy: 40M, 120M, 400M, 1.2B, 2.4B, 4B, 20B and 40B. The starting 0 tier has no medal.
            <Text style={[sub, { marginTop: 8 }, isCoins ? { color: '#657087' } : null]}>• Weekly limits by room trophy tier: 0 = 12M, 40M = 16M, 120M = 20M, 400M = 22M, 1.2B = 24M, 2.4B = 26M, 4B = 28M, 20B = 60M and 40B = 120M Room Coins.</Text></Text>
          </View>}
        </Panel>
      </> : <>
        <Panel style={{ backgroundColor: '#FFFFFF', borderColor: '#DED9F5', borderRadius: 22, padding: 18, shadowColor: '#4D3A9B', shadowOpacity: 0.10, shadowRadius: 12, elevation: 3 }}>
          <Text style={{ color: '#6D5AC2', fontSize: 18, fontWeight: '900', textAlign: 'center', letterSpacing: 1 }}>★ ROOM REWARDS ★</Text>
          <Text style={{ color: '#657087', fontSize: 13, lineHeight: 21, marginTop: 11, textAlign: 'center' }}>
            Register your room for weekly support rewards. The only registration requirement is at least 800,000 weekly room trophies.
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 14 }}>
            <View style={{ backgroundColor: '#F0ECFF', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 22 }}>
              <Text style={{ color: '#7158D8', fontWeight: '900' }}>800K WEEKLY MINIMUM</Text>
            </View>
          </View>
        </Panel>

        <Panel style={{ backgroundColor: '#FFFFFF', borderColor: '#E1E5EF', borderRadius: 20, shadowColor: '#26334D', shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 }}>
          <Text style={[heading, { color: '#252D40' }]}>This Week's Room Trophy</Text>
          <Text style={{ color: '#7158D8', fontSize: 30, fontWeight: '900', marginTop: 7 }}>{fmt(trophy)}</Text>
          <Text style={[sub, { color: '#788297' }]}>Registration requirement: 800,000 weekly room trophies</Text>
          <View style={{ height: 8, borderRadius: 8, backgroundColor: '#E8EAF2', overflow: 'hidden', marginTop: 12 }}>
            <View style={{ height: 8, width: `${Math.min(100, trophy / 800000 * 100)}%`, backgroundColor: '#7158D8', borderRadius: 8 }} />
          </View>
          <TouchableOpacity
            disabled={busy || !canRegister}
            onPress={() => runAction(`/api/rooms/${roomId}/support/register`, 'Registration successful', 'You have been added to this room’s weekly reward candidate list.')}
            style={{ backgroundColor: '#7158D8', borderRadius: 13, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 15, opacity: busy || !canRegister ? 0.45 : 1 }}
          >
            {busy ? <ActivityIndicator color="#3D2A0B" /> : <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 15 }}>{registered ? 'REGISTERED' : trophy < 800000 ? 'NOT ELIGIBLE YET' : 'REGISTER NOW'}</Text>}
          </TouchableOpacity>
          {registered && <TouchableOpacity disabled={busy} onPress={() => Alert.alert('Quit registration?', 'You will leave this room’s weekly reward candidate list.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Quit', style: 'destructive', onPress: () => runAction(`/api/rooms/${roomId}/support/quit`, 'Registration removed', 'You have left the candidate list.') }])} style={{ padding: 12, alignItems: 'center' }}>
            <Text style={{ color: '#C94B58', fontWeight: '800' }}>Quit registration</Text>
          </TouchableOpacity>}
        </Panel>

        <Panel style={{ backgroundColor: '#FFFFFF', borderColor: '#E1E5EF', borderRadius: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 }}>
            <Text style={[heading, { color: '#252D40' }]}>Registered Candidates</Text>
            <Text style={{ color: '#7158D8', fontWeight: '900' }}>{(data?.candidates || []).length}/20</Text>
          </View>
          {(data?.candidates || []).length === 0 ? <Text style={[sub, { color: '#788297' }]}>No candidates have registered yet.</Text> : (data.candidates || []).map((candidate, index) =>
            <View key={candidate.id || candidate.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderTopWidth: index ? 1 : 0, borderTopColor: '#E7EAF2' }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#F0ECFF', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                <Text style={{ color: '#7158D8', fontWeight: '900' }}>{candidate.candidate_role === 'owner' ? '👑' : '🛡️'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#252D40', fontWeight: '800' }}>{candidate.display_name || 'TALKZY User'}</Text>
                <Text style={[sub, { color: '#788297' }]}>{candidate.candidate_role === 'owner' ? 'Room Owner' : 'Room Admin'}{candidate.talkzy_id ? ` · ${candidate.talkzy_id}` : ''}</Text>
              </View>
              {candidate.user_id === data?.me
                ? <Text style={{ color: '#21865F', fontSize: 10, fontWeight: '900' }}>YOU</Text>
                : data?.isOwner && candidate.candidate_role === 'admin'
                  ? <TouchableOpacity disabled={busy} onPress={() => removeCandidate(candidate)}><Text style={{ color: '#C94B58', fontWeight: '800', padding: 7 }}>Remove</Text></TouchableOpacity>
                  : null}
            </View>
          )}
        </Panel>

        <Panel style={{ backgroundColor: '#FFFFFF', borderColor: '#E1E5EF', borderRadius: 20 }}>
          <Text style={[heading, { color: '#252D40', marginBottom: 11 }]}>Weekly Reward Structure</Text>
          <DataTable
            columns={[
              { key: 'trophy_min', label: 'WEEKLY TROPHY', width: 125, render: row => `${fmt(row.trophy_min)}+` },
              { key: 'owner_reward', label: 'OWNER REWARD', width: 115, render: row => fmt(row.owner_reward) },
              { key: 'admin_total', label: 'ADMIN TOTAL', width: 110, render: row => fmt(row.admin_total) },
              { key: 'suggested_admins', label: 'SUGGESTED ADMINS', width: 125, render: row => `${row.suggested_admin_min}–${row.suggested_admin_max}` },
              { key: 'admin_reward', label: 'EACH ADMIN', width: 125, render: row => `${fmt(row.admin_reward_low)}–${fmt(row.admin_reward_high)}` }
            ]}
            rows={supportRules}
            light
          />
          {activeSupportRule && <Text style={[sub, { color: '#788297', marginTop: 10 }]}>Current tier: owner reward {fmt(activeSupportRule.owner_reward)} · admin reward {fmt(activeSupportRule.admin_reward_low)}–{fmt(activeSupportRule.admin_reward_high)} each.</Text>}
        </Panel>

        <Panel style={{ backgroundColor: '#FFFFFF', borderColor: '#E1E5EF', borderRadius: 20 }}>
          <Text style={[heading, { color: '#252D40' }]}>Important Rules</Text>
          <Text style={[sub, { color: '#657087', marginTop: 9 }]}>• Registration opens at 800K weekly room trophies.</Text>
          <Text style={[sub, { color: '#657087', marginTop: 6 }]}>• Only the room owner and current room admins can register as candidates.</Text>
          <Text style={[sub, { marginTop: 6 }]}>• A candidate can be active in only one room at a time.</Text>
          <Text style={[sub, { marginTop: 6 }]}>• A room can have up to 20 registered candidates.</Text>
          <Text style={[sub, { marginTop: 6 }]}>• The room owner can remove registered admin candidates.</Text>
          <Text style={[sub, { marginTop: 6 }]}>• Rewards and eligibility are calculated by the server using the weekly room trophy rules.</Text>
        </Panel>
      </>}
    </ScrollView>
  </View>;
}
