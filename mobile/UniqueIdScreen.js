import React, { useEffect, useMemo, useState } from 'react';
import HtmlUniqueIdScreen from './HtmlUniqueIdScreen';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Modal } from 'react-native';

const GOLD = '#D8B15C';
const BG = '#211F1D';
const PANEL = '#171615';
const LEVELS = ['L1','L2','L3','L4','L5','L6','L7','L8'];
const EMPTY_CATALOG = [];
const LEVEL_THRESHOLDS_USD = [300, 1000, 3000, 10000, 20000, 40000, 80000, 200000];
const LEVEL_FORMATS = {
  L1: '11112222',
  L2: '111222',
  L3: '11223',
  L4: 'AAA1111',
  L5: '11111',
  L6: '1111',
  L7: '111',
  L8: '1',
};
const getUnlockedLevel = amount => {
  let unlocked = 0;
  LEVEL_THRESHOLDS_USD.forEach((threshold, index) => {
    if (amount >= threshold) unlocked = index + 1;
  });
  return unlocked;
};
const DIGIT_GROUPS = {
  L1: ['7-8 Digits'],
  L2: ['6 Digits'],
  L3: ['5-6 Digits'],
  L4: ['5 Digits AB','6-8 Digits matching','6-8 Straights'],
  L5: ['4 Digits','5 Digits matching','5 Straights'],
  L6: ['3 Digits','4 Digits matching','4 Straights'],
  L7: ['3 Digit, 100 Increments','3 Digits matching','3 Straights'],
  L8: ['2 Digits','2 Digits matching','2 Straights'],
};

export default function UniqueIdScreen({ onClose, catalog = EMPTY_CATALOG, api, historicalRecharge, level = 0, onApply }) {
  const [verifiedPurchasedCoins, setVerifiedPurchasedCoins] = useState(0);
  const [remoteCatalog, setRemoteCatalog] = useState(Array.isArray(catalog) ? catalog : EMPTY_CATALOG);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [rechargeLoading, setRechargeLoading] = useState(true);
  const [applicationChance, setApplicationChance] = useState(false);
  const [applicationSubmitting, setApplicationSubmitting] = useState(false);
  // Declare refreshKey before effects: it is used in their dependency arrays.
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    let active = true;
    if (!api) { setRechargeLoading(false); return () => { active = false; }; }
    setRechargeLoading(true);
    api('/api/unique-id/historical-recharge').then(result => {
      if (active) {
        setVerifiedPurchasedCoins(Math.max(0, Number(result?.eligible_coins) || 0));
        setApplicationChance(!!result?.application_chance);
      }
    }).catch(() => {
      if (active) Alert.alert('Recharge history unavailable', 'Your verified Coin Seller recharge total could not be loaded. Please try again.');
    }).finally(() => { if (active) setRechargeLoading(false); });
    return () => { active = false; };
  }, [api, refreshKey]);
  useEffect(() => {
    let active = true;
    if (!api) { setCatalogLoading(false); return () => { active = false; }; }
    setCatalogLoading(true);
    setCatalogError('');
    api('/api/unique-id/catalog').then(result => {
      if (active) setRemoteCatalog(Array.isArray(result?.items) ? result.items : []);
    }).catch(error => {
      if (active) {
        setRemoteCatalog([]);
        setCatalogError(error?.message || 'The Founder-published ID catalogue could not be loaded.');
      }
    }).finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, [api, refreshKey]);
  const calculatedHistoricalRecharge = historicalRecharge == null
    ? verifiedPurchasedCoins / 4000000
    : Math.max(0, Number(historicalRecharge) || 0);
  const unlockedLevel = getUnlockedLevel(calculatedHistoricalRecharge);
  const [tab, setTab] = useState('Digit');
  const [tier, setTier] = useState('L1');
  const [group, setGroup] = useState(DIGIT_GROUPS.L1[0]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [showRules, setShowRules] = useState(false);
  const letterGroups = ['Ordinary Letters'];
  const groups = tab === 'Digit' ? (DIGIT_GROUPS[tier] || DIGIT_GROUPS.L1) : letterGroups;
  const items = useMemo(() => {
    const source = Array.isArray(remoteCatalog) ? remoteCatalog : [];
    return source.filter(item =>
      String(item.level || 1).replace(/^L/i,'') === tier.slice(1) &&
      String(item.type || 'Digit') === tab &&
      String(item.category || groups[0]) === group &&
      (!query.trim() || String(item.id || '').toLowerCase().includes(query.trim().toLowerCase()))
    );
  }, [remoteCatalog, tier, tab, group, query, refreshKey]);
  const validItems = items.filter(item => item && item.id != null);
  const changeTab = value => {
    if (value === 'Letter' && unlockedLevel < 4) {
      Alert.alert('Letter IDs locked', 'Letter IDs unlock when you reach L4 ($10,000 historical recharge).');
      return;
    }
    setTab(value);
    setSelected(null);
    const nextGroups = value === 'Digit' ? DIGIT_GROUPS[tier] : letterGroups;
    setGroup(nextGroups[0]);
  };
  const changeTier = value => {
    const requestedLevel = Number(String(value).replace('L','')) || 1;
    if (requestedLevel > unlockedLevel) {
      Alert.alert('Level locked', `Reach the ${value} historical recharge requirement of ${LEVEL_THRESHOLDS_USD[requestedLevel - 1].toLocaleString('en-US')} to open this level.`);
      return;
    }
    setTier(value);
    setSelected(null);
    setGroup((tab === 'Digit' ? DIGIT_GROUPS[value] : letterGroups)[0]);
  };
  const apply = async () => {
    if (!selected || applicationSubmitting) return;
    const requiredLevel = Number(String(selected.level || tier).replace('L','')) || 1;
    if (requiredLevel > unlockedLevel) {
      Alert.alert('Level requirement', `Reach L${requiredLevel} by completing $${LEVEL_THRESHOLDS_USD[requiredLevel - 1].toLocaleString('en-US')} in historical recharge to apply for this Special ID.`);
      return;
    }
    if (!applicationChance) {
      Alert.alert('No application chance', 'You need an unused Special ID application chance. Reach the next level after using your current chance.');
      return;
    }
    if (!api) {
      Alert.alert('Unable to apply', 'The secure Special ID application service is not connected.');
      return;
    }
    setApplicationSubmitting(true);
    try {
      const result = await api('/api/unique-id/applications', {
        method: 'POST',
        body: JSON.stringify({ special_id: String(selected.id), type: tab, level: requiredLevel })
      });
      setApplicationChance(false);
      if (onApply) onApply({ ...selected, application: result });
      Alert.alert('Application submitted', 'Your Special ID application has been submitted for review. Your application chance has been used.');
      setSelected(null);
    } catch (error) {
      Alert.alert('Application failed', error?.message || 'Your application was not submitted. Your application chance has not been consumed.');
    } finally {
      setApplicationSubmitting(false);
    }
  };
  return (
    <HtmlUniqueIdScreen
      rechargeLoading={rechargeLoading}
      catalogLoading={catalogLoading}
      catalogError={catalogError}
      calculatedHistoricalRecharge={calculatedHistoricalRecharge}
      unlockedLevel={unlockedLevel}
      applicationChance={applicationChance}
      applicationSubmitting={applicationSubmitting}
      tab={tab}
      tier={tier}
      group={group}
      groups={groups}
      query={query}
      items={validItems}
      selected={selected}
      showRules={showRules}
      onClose={onClose}
      onRefresh={()=>setRefreshKey(v=>v+1)}
      onRules={()=>setShowRules(true)}
      onCloseRules={()=>setShowRules(false)}
      onQuery={setQuery}
      onTab={changeTab}
      onTier={changeTier}
      onGroup={value=>{setGroup(value);setSelected(null);}}
      onSelect={index=>setSelected(validItems[index]||null)}
      onApply={apply}
      onOrdinary={()=>{setTab('Letter');setGroup('Ordinary Letters');setSelected(null);}}
    />
  );
}
