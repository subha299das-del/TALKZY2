import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';

const CATEGORIES = ['Backpack', 'Headwear', 'Mount', 'LUDO', 'Relationships', 'Room Chat'];
const GREEN = '#55CFA5';

export default function PropStoreScreen({ onClose, userId, api }) {
  const [category, setCategory] = useState('Headwear');
  const [catalog, setCatalog] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');

  const loadStore = useCallback(async () => {
    if (!userId) { setLoading(false); setError('Please sign in to use Prop Store.'); return; }
    setLoading(true);
    setError('');
    try {
      const [catalogResult, inventoryResult] = await Promise.all([
        api('/api/props/catalog'),
        api('/api/props/inventory')
      ]);
      setCatalog(Array.isArray(catalogResult.items) ? catalogResult.items : []);
      setInventory(Array.isArray(inventoryResult.items) ? inventoryResult.items : []);
      if (Number.isFinite(Number(inventoryResult.balance))) setBalance(Number(inventoryResult.balance));
    } catch (e) {
      setError(e?.message || 'Could not load the Prop Store.');
    } finally {
      setLoading(false);
    }
  }, [api, userId]);

  useEffect(() => { loadStore(); }, [loadStore]);

  const products = useMemo(() => category === 'Backpack'
    ? inventory.map(row => ({ ...row, id: row.product_id, name: row.name, image_url: row.image_url, quantity: row.quantity }))
    : catalog.filter(item => item.category === category && item.active !== false), [category, catalog, inventory]);

  const purchase = async () => {
    if (!selected || category === 'Backpack' || buying) return;
    if (selected.price == null || !Number.isSafeInteger(Number(selected.price)) || Number(selected.price) < 0) {
      Alert.alert('Not available yet', 'The Founder has not published a coin price for this prop yet.');
      return;
    }
    Alert.alert('Confirm purchase', `Buy ${selected.name} for ${Number(selected.price).toLocaleString()} coins?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'BUY', onPress: async () => {
        setBuying(true);
        try {
          const requestKey = 'prop-' + userId + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
          const result = await api('/api/props/purchase', {
            method: 'POST',
            body: JSON.stringify({ productId: selected.id, requestKey })
          });
          setBalance(Number(result.balance));
          setInventory(Array.isArray(result.inventory) ? result.inventory : inventory);
          Alert.alert('Purchase successful', selected.name + ' has been added to your Backpack.');
          setCategory('Backpack');
          setSelected(null);
        } catch (e) {
          Alert.alert('Purchase failed', e?.message || 'No coins were deducted. Please try again.');
        } finally { setBuying(false); }
      }}
    ]);
  };

  const primaryLabel = category === 'Backpack' ? 'USE' : 'BUY';
  const selectedOwned = category === 'Backpack' || inventory.some(row => row.product_id === selected?.id);

  return <SafeAreaView style={{ flex: 1, backgroundColor: '#F4F8F6' }}>
    <View style={{ backgroundColor: GREEN, paddingHorizontal: 15, paddingTop: 10, paddingBottom: 14 }}>
      <View style={{ height: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity onPress={onClose} style={{ padding: 5 }}><Text style={{ fontSize: 28, color: '#103E32' }}>‹</Text></TouchableOpacity>
        <Text style={{ fontSize: 19, fontWeight: '900', color: '#103E32' }}>Prop Store</Text>
        <View style={{ width: 34 }} />
      </View>
      <Text style={{ color: '#164F40', fontSize: 11, textAlign: 'center', marginTop: 2 }}>Discover props. Personalise your TALKZY presence.</Text>
      <Text style={{ color: '#103E32', fontSize: 11, fontWeight: '800', textAlign: 'center', marginTop: 7 }}>
        {balance == null ? 'Wallet balance loading…' : 'Wallet · ' + balance.toLocaleString() + ' coins'}
      </Text>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 57, backgroundColor: '#FFFFFF' }} contentContainerStyle={{ paddingHorizontal: 8, alignItems: 'center' }}>
      {CATEGORIES.map(c => <TouchableOpacity key={c} onPress={() => { setCategory(c); setSelected(null); }} style={{ paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: category === c ? 3 : 0, borderBottomColor: GREEN }}>
        <Text style={{ fontSize: 12, fontWeight: category === c ? '900' : '600', color: category === c ? '#258B6B' : '#77817D' }}>{c}</Text>
      </TouchableOpacity>)}
    </ScrollView>
    <View style={{ flex: 1, paddingHorizontal: 10, paddingTop: 12 }}>
      {category === 'Backpack' && <Text style={{ fontSize: 12, color: '#7A8580', marginBottom: 10 }}>Your owned props · {inventory.length}</Text>}
      {loading ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={GREEN} /><Text style={{ color: '#7A8580', marginTop: 10 }}>Loading live catalogue…</Text></View>
      : error ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}><Text style={{ color: '#9A4B4B', textAlign: 'center' }}>{error}</Text><TouchableOpacity onPress={loadStore} style={{ marginTop: 14, padding: 12, backgroundColor: GREEN, borderRadius: 9 }}><Text style={{ color: '#103E32', fontWeight: '900' }}>RETRY</Text></TouchableOpacity></View>
      : products.length === 0 ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 42 }}>{category === 'Backpack' ? '🎒' : '🛍️'}</Text><Text style={{ color: '#7A8580', fontSize: 13, marginTop: 8, textAlign: 'center' }}>{category === 'Backpack' ? 'Your Backpack is empty' : 'No props published in this category yet.'}</Text></View>
      : <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {products.map(item => <TouchableOpacity key={item.id} onPress={() => setSelected(item)} activeOpacity={0.8} style={{ width: '32%', backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: selected?.id === item.id ? 2 : 1, borderColor: selected?.id === item.id ? GREEN : '#E5ECE8', padding: 8, marginBottom: 10, alignItems: 'center' }}>
          <View style={{ width: '100%', aspectRatio: 1, backgroundColor: '#EAF7F1', borderRadius: 9, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {item.image_url ? <Image source={{ uri: item.image_url }} resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 43 }}>🎁</Text>}
          </View>
          <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '800', color: '#35413B', marginTop: 7 }}>{item.name}</Text>
          <Text style={{ fontSize: 10, color: '#87928C', marginTop: 4 }}>{category === 'Backpack' ? 'Owned · ' + (item.quantity || 1) : item.price == null ? 'Price not set' : Number(item.price).toLocaleString() + ' coins'}</Text>
        </TouchableOpacity>)}
      </View>}
    </View>
    <View style={{ backgroundColor: '#FFFFFF', padding: 12, borderTopWidth: 1, borderTopColor: '#E5ECE8', flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <TouchableOpacity disabled={buying || loading || !selected || (category !== 'Backpack' && selected.price == null)} onPress={category === 'Backpack' ? () => Alert.alert('Prop selected', 'Equipping props will be connected separately.') : purchase} style={{ flex: 1, backgroundColor: GREEN, opacity: (!selected || (category !== 'Backpack' && selected.price == null) || buying) ? 0.45 : 1, borderRadius: 10, paddingVertical: 13, alignItems: 'center' }}>
        {buying ? <ActivityIndicator color="#103E32" /> : <Text style={{ fontSize: 13, fontWeight: '900', color: '#103E32' }}>{primaryLabel}</Text>}
      </TouchableOpacity>
      <TouchableOpacity onPress={() => Alert.alert('Send prop', 'Prop gifting will be enabled after the inventory transfer feature is added.')} style={{ flex: 1, backgroundColor: '#173D32', borderRadius: 10, paddingVertical: 13, alignItems: 'center' }}>
        <Text style={{ fontSize: 13, fontWeight: '900', color: '#FFFFFF' }}>SEND</Text>
      </TouchableOpacity>
    </View>
  </SafeAreaView>;
}
