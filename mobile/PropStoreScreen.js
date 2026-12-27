import React, { useCallback, useEffect, useMemo, useState } from 'react';
import HtmlPropStore from './HtmlPropStore';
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

  return <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
    <HtmlPropStore
      backpack={backpack}
      profile={profile}
      equippedAvatarProp={equippedAvatarProp}
      category={category}
      mainTabs={mainTabs}
      subTabs={subTabs}
      subCategory={subCategory}
      products={products}
      selected={selected}
      balance={balance}
      loading={loading}
      error={error}
      buying={buying}
      equipping={equipping}
      onAction={event => {
        if (event.action === 'close') onClose?.();
        else if (event.action === 'backpack') { setBackpack(true); setSelected(null); }
        else if (event.action === 'store') { setBackpack(false); setSelected(null); }
        else if (event.action === 'category') changeCategory(event.value);
        else if (event.action === 'subcategory') { setSubCategory(event.value); setSelected(null); }
        else if (event.action === 'select') {
          const item = products.find(row => String(row.id || row.product_id) === String(event.id));
          if (item) setSelected(item);
        }
        else if (event.action === 'retry') loadStore();
        else if (event.action === 'buy') purchase();
        else if (event.action === 'use') useSelected();
        else if (event.action === 'details') Alert.alert('Details', selected?.description || 'Select a prop to view its details.');
        else if (event.action === 'benefits') Alert.alert('SVIP benefits', 'SVIP exclusive props and benefits.');
        else if (event.action === 'send') Alert.alert('Send prop', 'Prop gifting is not available yet.');
      }}
    />
  </SafeAreaView>;
}
