import React from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';

const money = value => Number(value || 0).toLocaleString('en-IN');
const Section = ({ title, action, children }) => (
  <View style={{ marginTop: 13 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }}>
      <Text style={{ color: '#222A34', fontSize: 15, fontWeight: '900' }}>{title}</Text>
      {action}
    </View>
    {children}
  </View>
);

export default function NativeRoomDiscovery({
  games = [], wins = [], activities = [], countries = [],
  loadingActivities = false, activitiesError = '',
  loadingWins = false, winsError = '',
  onRetryActivities, onRetryWins, onOpenGame, onOpenRank,
  onSelectCountry, onAllCountries, onOpenActivity, onOpenSubscription
}) {
  return (
    <View style={{ width: '100%', paddingBottom: 12 }}>
      <Section title="Big Wins">
        {loadingWins ? <ActivityIndicator color="#20B99A" style={{ padding: 20 }} /> :
          winsError ? <View style={{ alignItems: 'center', padding: 18 }}><Text style={{ color: '#818A96', fontSize: 11, textAlign: 'center' }}>{winsError}</Text><TouchableOpacity onPress={onRetryWins} style={{ marginTop: 8, padding: 8 }}><Text style={{ color: '#167F6D', fontWeight: '800' }}>Retry</Text></TouchableOpacity></View> :
          wins.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {wins.map((win, i) => <View key={win.id || i} style={{ width: 154, minHeight: 112, borderRadius: 10, overflow: 'hidden', backgroundColor: '#183C35', marginRight: 8 }}>
              <View style={{ height: 54, flexDirection: 'row', alignItems: 'center', padding: 6, backgroundColor: '#214A40' }}>
                {win.winner_avatar_url ? <Image source={{ uri: win.winner_avatar_url }} style={{ width: 38, height: 38, borderRadius: 19 }} /> : <Text style={{ width: 38, height: 38, textAlign: 'center', textAlignVertical: 'center', color: '#fff', backgroundColor: '#45665B', borderRadius: 19 }}>👤</Text>}
                <View style={{ flex: 1, marginLeft: 7 }}><Text numberOfLines={1} style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>{win.winner_name || 'TALKZY Player'}</Text><Text numberOfLines={1} style={{ color: '#C9E5D8', fontSize: 9, marginTop: 3 }}>{win.game_symbol || ''} {win.game_name || ''}</Text></View>
              </View>
              <Text style={{ color: '#FFE7A1', backgroundColor: '#087C54', textAlign: 'center', paddingVertical: 7, fontSize: 12, fontWeight: '900' }}>🪙 {money(win.amount)}</Text>
              <Text style={{ color: '#D7E8DF', textAlign: 'center', padding: 4, fontSize: 9 }}>{win.created_at ? new Date(win.created_at).toLocaleDateString() : 'Recent win'}</Text>
            </View>)}
          </ScrollView> : <Text style={{ color: '#9099A3', fontSize: 11, textAlign: 'center', padding: 20 }}>No recent verified wins</Text>}
      </Section>
      <Section title="Featured Greedy Games">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {games.map(game => <TouchableOpacity key={game.key} onPress={() => onOpenGame?.(game.key)} style={{ width: 94, alignItems: 'center', marginRight: 8 }}>
            {!!game.dp && <Image source={typeof game.dp === 'number' ? game.dp : { uri: game.dp }} resizeMode="contain" style={{ width: 78, height: 78 }} />}
            <Text numberOfLines={2} style={{ color: '#17202B', fontSize: 10, fontWeight: '900', textAlign: 'center', minHeight: 25 }}>{game.name}</Text>
          </TouchableOpacity>)}
        </ScrollView>
      </Section>
      <Section title="Celebrity Ranking">
        <TouchableOpacity onPress={onOpenRank} style={{ width: '100%', borderRadius: 10, backgroundColor: '#76502D', padding: 11, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 34, marginRight: 10 }}>👑</Text><Text style={{ color: '#FFF1D5', fontSize: 15, fontWeight: '900', flex: 1 }}>Celebrity Ranking</Text><Text style={{ color: '#FFF1D5', fontSize: 10, fontWeight: '800' }}>Coming soon</Text>
        </TouchableOpacity>
      </Section>
      <Section title="Explore Countries">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {countries.map(country => <TouchableOpacity key={country[1]} onPress={() => onSelectCountry?.(country)} style={{ width: '19%', alignItems: 'center', paddingVertical: 7 }}>
            <Text style={{ fontSize: 23 }}>{country[0]}</Text><Text numberOfLines={1} style={{ color: '#6F7984', fontSize: 10, marginTop: 5 }}>{country[1]}</Text>
          </TouchableOpacity>)}
          <TouchableOpacity onPress={onAllCountries} style={{ width: '19%', alignItems: 'center', paddingVertical: 7 }}><Text style={{ fontSize: 23 }}>•••</Text><Text style={{ color: '#6F7984', fontSize: 10, marginTop: 5 }}>All</Text></TouchableOpacity>
        </View>
      </Section>
      <Section title="Activity" action={<TouchableOpacity onPress={onOpenSubscription}><Text style={{ color: '#7B8490', fontSize: 11 }}>My subscription ›</Text></TouchableOpacity>}>
        {loadingActivities ? <ActivityIndicator color="#20B99A" style={{ padding: 20 }} /> :
          activitiesError ? <View style={{ alignItems: 'center', padding: 18 }}><Text style={{ color: '#9099A3', fontSize: 11, textAlign: 'center' }}>{activitiesError}</Text><TouchableOpacity onPress={onRetryActivities} style={{ marginTop: 8, padding: 8 }}><Text style={{ color: '#167F6D', fontWeight: '800' }}>Retry</Text></TouchableOpacity></View> :
          activities.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {activities.map(activity => <TouchableOpacity key={activity.id} onPress={() => onOpenActivity?.(activity.id)} style={{ width: 174, height: 142, borderRadius: 10, overflow: 'hidden', marginRight: 8, backgroundColor: '#5B4760' }}>
              {activity.poster_url ? <Image source={{ uri: activity.poster_url }} style={{ width: '100%', height: '100%', position: 'absolute' }} resizeMode="cover" /> : <Text style={{ fontSize: 32, textAlign: 'center', marginTop: 25 }}>🎉</Text>}
              <Text style={{ position: 'absolute', right: 7, top: 7, color: '#39264E', backgroundColor: '#D9B9FF', overflow: 'hidden', borderRadius: 12, paddingHorizontal: 7, paddingVertical: 4, fontSize: 9, fontWeight: '900' }}>{activity.is_subscribed ? '✓ Subscribed' : 'LIVE'}</Text>
              <View style={{ position: 'absolute', bottom: 5, left: 5, right: 5, borderRadius: 9, backgroundColor: '#20242ADD', padding: 7 }}>
                <Text numberOfLines={1} style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>{activity.title}</Text><Text numberOfLines={1} style={{ color: '#fff', fontSize: 10 }}>{activity.room_name}</Text><Text style={{ color: '#E4E8ED', fontSize: 9, marginTop: 3 }}>Room ID: {activity.room_id || '—'}</Text>
              </View>
            </TouchableOpacity>)}
          </ScrollView> : <Text style={{ color: '#9099A3', fontSize: 11, textAlign: 'center', padding: 20 }}>No live room activities available.</Text>}
      </Section>
    </View>
  );
}
