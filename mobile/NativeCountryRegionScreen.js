import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity } from 'react-native';

const HOT = [['🇮🇳','India'],['🇧🇩','Bangladesh'],['🇳🇵','Nepal'],['🇵🇰','Pakistan'],['🇺🇸','United States']];
export default function NativeCountryRegionScreen({ countries = [], onBack, onSelectCountry }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => countries.filter(x => String(x[1] || '').toLowerCase().includes(query.trim().toLowerCase())), [countries, query]);
  const choose = item => onSelectCountry?.(item);
  const renderCountry = (item, compact = false) => (
    <TouchableOpacity key={item[1]} onPress={() => choose(item)} style={{
      width: compact ? '19%' : '100%', minHeight: compact ? 66 : 52,
      flexDirection: compact ? 'column' : 'row', alignItems: 'center',
      justifyContent: compact ? 'center' : 'flex-start',
      paddingHorizontal: compact ? 2 : 10, paddingVertical: compact ? 7 : 9,
      borderBottomWidth: compact ? 0 : 1, borderBottomColor: '#29324A'
    }}>
      <Text style={{ fontSize: compact ? 23 : 22, width: compact ? undefined : 42, textAlign: 'center' }}>{item[0]}</Text>
      <Text numberOfLines={1} style={{ color: '#F4F5FF', fontSize: compact ? 10 : 13, fontWeight: '700', marginTop: compact ? 5 : 0, flex: compact ? 0 : 1 }}>{item[1]}</Text>
      {!compact && <Text style={{ color: '#8E9BB9', fontSize: 18 }}>›</Text>}
    </TouchableOpacity>
  );
  return (
    <View style={{ flex: 1, minHeight: 0, paddingHorizontal: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 15 }}>
        <TouchableOpacity onPress={onBack} style={{ width: 38, height: 38, borderRadius: 11, borderWidth: 1, borderColor: '#39415C', backgroundColor: '#171D31', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#F5D78B', fontSize: 24 }}>‹</Text></TouchableOpacity>
        <Text style={{ color: '#F4F5FF', fontSize: 19, fontWeight: '900' }}>Country and Region</Text>
      </View>
      <TextInput value={query} onChangeText={setQuery} placeholder="Search country..." placeholderTextColor="#8995B0" style={{ height: 46, paddingHorizontal: 14, borderWidth: 1, borderColor: '#35405E', borderRadius: 12, backgroundColor: '#11182B', color: '#FFFFFF' }} />
      <Text style={{ color: '#9CA8C4', fontSize: 11, textAlign: 'right', marginVertical: 9 }}>{filtered.length} / {countries.length} countries</Text>
      {!query.trim() && <>
        <Text style={{ color: '#F0DBA8', fontSize: 13, fontWeight: '900', marginVertical: 12 }}>🔥 HOT COUNTRIES</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{HOT.map(item => renderCountry(item, true))}</View>
      </>}
      <Text style={{ color: '#F0DBA8', fontSize: 13, fontWeight: '900', marginVertical: 12 }}>🌍 ALL COUNTRIES</Text>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {filtered.length ? filtered.map(item => renderCountry(item)) : <Text style={{ color: '#9CA8C4', textAlign: 'center', padding: 25, fontSize: 12 }}>No countries match your search.</Text>}
      </ScrollView>
    </View>
  );
}
