import React, { useCallback, useEffect, useMemo, useState } from 'react';
import HtmlCssIcon from './HtmlCssIcon';
import { ActivityIndicator, Alert, Image, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Path, Circle, Ellipse, Rect } from 'react-native-svg';

const STORE_CATEGORIES = ['Headwear', 'Mount', 'LUDO', 'Relationships', 'Room Chatbar'];
const BACKPACK_CATEGORIES = ['Headwear', 'Mounts', 'profile card', 'homepage banner', 'Entry', 'Chatbar', '1v1 Chatbar', 'LUDO', 'Carrom', 'Relationships'];
const GREEN = '#18D9A5';
const PALE = '#FFFFFF';
const MUTED = '#92999A';
const DARK = '#252A32';

const categoryForInventory = value => ({
  Headwear: 'Headwear', Mounts: 'Mount', Mount: 'Mount', 'profile card': 'Relationships', 'Room Chatbar': 'Room Chat',
  'homepage banner': 'Relationships', Entry: 'Room Chat', Chatbar: 'Room Chat',
  '1v1 Chatbar': 'Room Chat', LUDO: 'LUDO', Carrom: 'LUDO', Relationships: 'Relationships'
}[value] || value);

const formatCoins = value => Number(value || 0).toLocaleString('en-IN');

export default function PropStoreScreen({ onClose, userId, api, profile }) {
  const [category, setCategory] = useState('Headwear');
  const [subCategory, setSubCategory] = useState('Card');
  const [catalog, setCatalog] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [equipping, setEquipping] = useState(false);
  const [error, setError] = useState('');
  const [backpack, setBackpack] = useState(false);

  const loadStore = useCallback(async () => {
    if (!userId) { setLoading(false); setError('Please sign in to use Prop Store.'); return; }
    setLoading(true); setError('');
    try {
      const [catalogResult, inventoryResult] = await Promise.all([
        api('/api/props/catalog'), api('/api/props/inventory')
      ]);
      setCatalog(Array.isArray(catalogResult.items) ? catalogResult.items : []);
      setInventory(Array.isArray(inventoryResult.items) ? inventoryResult.items : []);
      if (Number.isFinite(Number(inventoryResult.balance))) setBalance(Number(inventoryResult.balance));
    } catch (e) { setError(e?.message || 'Could not load the Prop Store.'); }
    finally { setLoading(false); }
  }, [api, userId]);

  useEffect(() => { loadStore(); }, [loadStore]);

  const subTabs = !backpack && category === 'Relationships' ? ['Card', 'CP Ring']
    : !backpack && category === 'LUDO' ? ['Piece', 'dice', 'chessboard']
    : [];

  const products = useMemo(() => {
    if (backpack) {
      const group = categoryForInventory(category);
      return inventory.filter(row => {
        if (categoryForInventory(row.category) !== group) return false;
        const sub = String(row.sub_category || '').toLowerCase();
        const tab = category.toLowerCase();
        if (['profile card','homepage banner','entry','chatbar','1v1 chatbar','carrom'].includes(tab)) return sub === tab;
        if (['LUDO', 'Carrom'].includes(category)) return !sub || (category === 'Carrom' ? sub === 'carrom' : ['piece','dice','chessboard'].includes(sub));
        if (['profile card','homepage banner'].includes(tab)) return sub === tab;
        if (['entry','chatbar','1v1 chatbar'].includes(tab)) return sub === tab;
        if (category === 'Relationships') return !sub || ['card','cp ring','relationship'].includes(sub);
        return true;
      });
    }
    return catalog.filter(item => item.category === categoryForInventory(category) && item.active !== false)
      .filter(item => !subTabs.length || !item.sub_category || item.sub_category.toLowerCase() === subCategory.toLowerCase());
  }, [backpack, category, catalog, inventory, subCategory, subTabs]);

  const changeCategory = value => { setCategory(value); setSelected(null); setSubCategory(value === 'Relationships' ? 'CP Ring' : value === 'LUDO' ? 'Piece' : value); };

  const purchase = () => {
    if (!selected || backpack || buying) return;
    if (selected.price == null || !Number.isSafeInteger(Number(selected.price)) || Number(selected.price) < 0) {
      Alert.alert('Not available yet', 'The Founder has not published a coin price for this prop yet.'); return;
    }
    Alert.alert('Confirm purchase', `Buy ${selected.name} for ${formatCoins(selected.price)} coins?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'BUY', onPress: async () => {
        setBuying(true);
        try {
          const requestKey = 'prop-' + userId + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
          const result = await api('/api/props/purchase', { method: 'POST', body: JSON.stringify({ productId: selected.id, requestKey }) });
          setBalance(Number(result.balance));
          setInventory(Array.isArray(result.inventory) ? result.inventory : inventory);
          Alert.alert('Purchase successful', selected.name + ' has been added to your Backpack.');
          setBackpack(true); setSelected(null);
        } catch (e) { Alert.alert('Purchase failed', e?.message || 'No coins were deducted. Please try again.'); }
        finally { setBuying(false); }
      }}
    ]);
  };

  const useSelected = async () => {
    if (!selected || equipping) return;
    const productId = selected.product_id || selected.id;
    setEquipping(true);
    try {
      const result = await api('/api/props/equip', {
        method: 'POST',
        body: JSON.stringify({ productId, enabled: !selected.is_equipped })
      });
      setInventory(Array.isArray(result.inventory) ? result.inventory : inventory);
      setSelected(current => current ? { ...current, is_equipped: !current.is_equipped } : current);
    } catch (e) {
      Alert.alert('Could not update prop', e?.message || 'Please try again.');
    } finally { setEquipping(false); }
  };

  const equippedAvatarProp = inventory.find(row => row.is_equipped && ['Relationships', 'Mount', 'Headwear'].includes(row.category) && row.image_url);

  const mainTabs = backpack ? BACKPACK_CATEGORIES : STORE_CATEGORIES;
  const showSubTabs = subTabs.length > 0;

  const EmptyState = ({ message }) => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
    <Svg width="190" height="150" viewBox="0 0 190 150"><Path d="M22 92 C8 58 33 25 73 28 C97 2 147 24 159 54 C185 79 164 126 125 130 L54 130 C31 127 14 113 22 92Z" fill="#E9FBF6"/><Ellipse cx="95" cy="115" rx="43" ry="7" fill="#C9F1E6"/><Rect x="57" y="85" width="77" height="44" rx="5" fill="#7DE3D0"/><Path d="M57 92 L95 108 L134 92" fill="none" stroke="#43CDBA" strokeWidth="3"/><Rect x="88" y="85" width="13" height="44" fill="#B5F6E8"/><Circle cx="94" cy="65" r="17" fill="#FFD9B7"/><Path d="M77 63 Q78 40 97 43 Q112 45 111 62 Q100 51 89 55Z" fill="#273B4C"/><Path d="M111 40 Q133 23 144 34 Q131 48 116 52Z" fill="#6AD6E6"/><Path d="M121 48 Q145 41 151 55 Q134 65 119 59Z" fill="#8AE8E0"/><Circle cx="88" cy="67" r="2" fill="#344A57"/><Circle cx="100" cy="67" r="2" fill="#344A57"/><Path d="M89 75 Q95 80 101 74" fill="none" stroke="#D98E83" strokeWidth="1.5"/></Svg>
    <Text style={{ color: '#B6BABC', fontSize: 14, marginTop: 10, textAlign: 'center' }}>{message}</Text>
  </View>;

  return <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
    {!backpack ? <>
      <View style={{ backgroundColor: '#24D5A0', paddingTop: 8, paddingBottom: 20, overflow: 'hidden', minHeight: 205 }}>
        <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} viewBox="0 0 420 220" preserveAspectRatio="none"><Defs><LinearGradient id="propStoreHeader" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#48D99B"/><Stop offset="1" stopColor="#10CBAA"/></LinearGradient></Defs><Rect x="0" y="0" width="420" height="220" fill="url(#propStoreHeader)" /></Svg>
        <View style={{ height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}>
          <TouchableOpacity onPress={onClose} style={{ width: 62 }}><HtmlCssIcon name="back" size={29} color="#FFFFFF" /></TouchableOpacity>
          <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '800' }}>Props store</Text>
          <TouchableOpacity onPress={() => { setBackpack(true); setSelected(null); }} style={{ width: 82, alignItems: 'flex-end' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 15 }}>Backpack</Text>
          </TouchableOpacity>
        </View>
        <Svg pointerEvents="none" viewBox="0 0 420 105" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: 105 }}>
          <Path d="M0 34 C48 4 78 7 125 35 S205 70 250 35 S340 4 420 34 L420 105 L0 105Z" fill="#FFFFFF" opacity="0.18" />
          <Path d="M0 57 C55 25 88 28 135 54 S205 86 258 53 S345 24 420 54 L420 105 L0 105Z" fill="#FFFFFF" opacity="0.12" />
        </Svg>
        <View style={{ height: 104, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 74, height: 74, borderRadius: 40, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#D8F7EC', alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
            <View style={{ width: 68, height: 68, borderRadius: 35, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {profile?.avatar_url ? <Image source={{ uri: profile.avatar_url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 34 }}>{String(profile?.display_name || 'U').slice(0,1).toUpperCase()}</Text>}
            </View>
            {!!equippedAvatarProp && <Image source={{ uri: equippedAvatarProp.image_url }} resizeMode="contain" style={{ position: 'absolute', width: 104, height: 104, left: -15, top: -15 }} />}
          </View>
        </View>
      </View>
    </> : <View style={{ height: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, backgroundColor: '#FFFFFF' }}>
      <TouchableOpacity onPress={() => { setBackpack(false); setSelected(null); }} style={{ width: 42 }}><HtmlCssIcon name="back" size={28} color="#111111" /></TouchableOpacity>
      <Text style={{ flex: 1, textAlign: 'center', color: '#17191B', fontSize: 18, fontWeight: '800', marginRight: 42 }}>My props</Text>
    </View>}

    <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderTopLeftRadius: backpack ? 0 : 18, borderTopRightRadius: backpack ? 0 : 18, overflow: 'hidden' }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 64, flexGrow: 0, backgroundColor: '#FFFFFF' }} contentContainerStyle={{ paddingHorizontal: 12, alignItems: 'center' }}>
        {mainTabs.map(tab => <TouchableOpacity key={tab} onPress={() => changeCategory(tab)} style={{ paddingHorizontal: 14, height: 56, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: category === tab ? '#292D30' : MUTED, fontSize: 15, fontWeight: category === tab ? '800' : '500' }}>{tab}</Text>
          {category === tab && <View style={{ width: 20, height: 4, borderRadius: 3, backgroundColor: GREEN, marginTop: 7 }} />}
        </TouchableOpacity>)}
      </ScrollView>

      {showSubTabs && !loading && !error && <View style={{ flexDirection: 'row', justifyContent: 'center', paddingBottom: 12, gap: 10 }}>
        {subTabs.map(tab => <TouchableOpacity key={tab} onPress={() => { setSubCategory(tab); setSelected(null); }} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: subCategory === tab ? '#9CEBD7' : '#E0E4E4', backgroundColor: subCategory === tab ? '#DDF8F0' : '#F6F7F7' }}>
          <Text style={{ color: subCategory === tab ? '#246D5A' : '#8C9294', fontSize: 12, fontWeight: '700' }}>{tab === 'CP Ring' ? '💍 ' : ''}{tab}</Text>
        </TouchableOpacity>)}
      </View>}

      {loading ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={GREEN} /><Text style={{ color: MUTED, marginTop: 10 }}>Loading props…</Text></View>
      : error ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22 }}><Text style={{ color: '#9A4B4B', textAlign: 'center' }}>{error}</Text><TouchableOpacity onPress={loadStore} style={{ marginTop: 14, backgroundColor: GREEN, padding: 12, borderRadius: 9 }}><Text style={{ color: '#174B3C', fontWeight: '800' }}>RETRY</Text></TouchableOpacity></View>
      : products.length === 0 ? <EmptyState message={backpack ? 'No data' : 'No props available'} />
      : <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 5, paddingBottom: 18 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {products.map(item => {
            const itemId = item.id || item.product_id;
            const active = selected && (selected.id || selected.product_id) === itemId;
            const price = item.price == null ? null : Number(item.price);
            return <TouchableOpacity key={itemId} onPress={() => setSelected(item)} activeOpacity={0.82} style={{ width: '31.5%', marginBottom: 13, alignItems: 'center' }}>
              <View style={{ width: '100%', aspectRatio: 1, borderRadius: 5, borderWidth: active ? 1.5 : 0, borderColor: GREEN, backgroundColor: '#F0F6F7', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {item.image_url ? <Image source={{ uri: item.image_url }} resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 42 }}>🎁</Text>}
                {backpack && item.is_equipped && <View style={{ position: 'absolute', top: 0, left: 0, backgroundColor: '#FF8B48', paddingHorizontal: 8, paddingVertical: 3, borderBottomRightRadius: 6 }}><Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>Using</Text></View>}
              </View>
              <Text numberOfLines={1} style={{ color: '#8C9294', fontSize: 12, marginTop: 8 }}>{item.name}</Text>
              {backpack ? <Text style={{ color: '#A0A5A6', fontSize: 11, marginTop: 5 }}>◷ {item.remaining || item.duration || ''}</Text>
                : price == null ? <Text style={{ color: '#A0A5A6', fontSize: 11, marginTop: 5 }}>Exclusive</Text>
                : <Text style={{ color: '#F1A000', fontSize: 15, marginTop: 4 }}>🟡 {formatCoins(price)}</Text>}
            </TouchableOpacity>;
          })}
        </View>
      </ScrollView>}
    </View>

    {!loading && !error && <View style={{ minHeight: 58, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#ECEEEE', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      {backpack ? <Text style={{ color: '#5B6062', fontSize: 13 }}>{selected ? (selected.is_equipped ? 'Currently using' : 'Owned · ' + (selected.quantity || 1)) : 'Select a prop'}</Text>
        : category === 'Relationships' ? <Text style={{ color: '#E7A000', fontSize: 13 }}>SVIP reach Lv10 to get</Text>
        : category === 'LUDO' || category === 'Room Chatbar' ? <Text style={{ color: '#E7A000', fontSize: 13 }}>Free for svip10</Text>
        : <Text style={{ color: '#E7A000', fontSize: 13 }}>{balance == null ? ' ' : '🟡 ' + formatCoins(balance)}</Text>}
      {backpack ? <TouchableOpacity onPress={useSelected} disabled={!selected || equipping} style={{ width: 104, borderRadius: 22, paddingVertical: 10, alignItems: 'center', backgroundColor: selected ? GREEN : '#D5DAD9' }}><Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{equipping ? '…' : selected?.is_equipped ? 'Cancel use' : 'Use'}</Text></TouchableOpacity>
        : category === 'Relationships' ? <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity onPress={() => Alert.alert('Details', selected?.description || 'Select a prop to view its details.')} style={{ borderWidth: 1, borderColor: GREEN, borderTopLeftRadius: 20, borderBottomLeftRadius: 20, paddingHorizontal: 16, paddingVertical: 8 }}><Text style={{ color: '#18B997' }}>Details</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => Alert.alert('SVIP benefits', 'SVIP exclusive props and benefits.')} style={{ backgroundColor: GREEN, borderTopRightRadius: 20, borderBottomRightRadius: 20, paddingHorizontal: 12, paddingVertical: 8 }}><Text style={{ color: '#FFFFFF' }}>SVIP ben...</Text></TouchableOpacity>
        </View> : category === 'LUDO' || category === 'Room Chatbar' ? <TouchableOpacity onPress={() => Alert.alert('Details', selected?.description || 'Select a prop to view its details.')} style={{ backgroundColor: GREEN, borderRadius: 20, paddingHorizontal: 24, paddingVertical: 8 }}><Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Details</Text></TouchableOpacity> : <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={() => Alert.alert('Send prop', 'Prop gifting is not available yet.')} style={{ borderWidth: 1, borderColor: GREEN, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 8 }}><Text style={{ color: '#18B997' }}>Send</Text></TouchableOpacity>
          <TouchableOpacity onPress={purchase} disabled={!selected || buying} style={{ backgroundColor: selected ? GREEN : '#B9E8D9', borderRadius: 20, paddingHorizontal: 22, paddingVertical: 8 }}><Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{buying ? '…' : 'Buy'}</Text></TouchableOpacity>
        </View>}
    </View>}
  </SafeAreaView>;
}
