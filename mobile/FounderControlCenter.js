import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { appwriteUploadMedia } from './appwrite';
import { refreshDynamicAssets } from './DynamicAssets';

const fields = [
  { key: 'appName', label: 'App name', max: 32 },
  { key: 'tagline', label: 'Tagline', max: 80 },
  { key: 'bannerTitle', label: 'Home banner title', max: 80 },
  { key: 'bannerText', label: 'Home banner text', max: 240, multiline: true },
  { key: 'announcement', label: 'Announcement', max: 240, multiline: true },
  { key: 'logoUrl', label: 'Logo image URL (HTTPS)', max: 500 },
  { key: 'primary', label: 'Primary colour', max: 7 },
  { key: 'background', label: 'Background colour', max: 7 },
  { key: 'card', label: 'Card colour', max: 7 }
];

const palette = { bg: '#080B18', panel: '#11172B', line: '#293453', text: '#F5F6FF', muted: '#9CA9C9', accent: '#9366FF' };

const ASSET_SLOTS = [
  {
    "key": "app.logo",
    "label": "App logo",
    "type": "image"
  },
  {
    "key": "vip.background",
    "label": "VIP page background",
    "type": "image"
  },
  {
    "key": "vip.badge.knight",
    "label": "VIP Knight badge",
    "type": "image"
  },
  {
    "key": "vip.badge.baron",
    "label": "VIP Baron badge",
    "type": "image"
  },
  {
    "key": "vip.badge.viscount",
    "label": "VIP Viscount badge",
    "type": "image"
  },
  {
    "key": "vip.badge.eral",
    "label": "VIP Eral badge",
    "type": "image"
  },
  {
    "key": "vip.badge.marquis",
    "label": "VIP Marquis badge",
    "type": "image"
  },
  {
    "key": "vip.badge.duke",
    "label": "VIP Duke badge",
    "type": "image"
  },
  {
    "key": "vip.badge.king",
    "label": "VIP King badge",
    "type": "image"
  },
  {
    "key": "vip.badge.emperor",
    "label": "VIP Emperor badge",
    "type": "image"
  },
  {
    "key": "vip.badge.sultan",
    "label": "VIP Sultan badge",
    "type": "image"
  },
  {
    "key": "vip.badge.legend",
    "label": "VIP Legend badge",
    "type": "image"
  },
  {
    "key": "vip.privilege.medal",
    "label": "VIP privilege: medal",
    "type": "image"
  },
  {
    "key": "vip.privilege.coin",
    "label": "VIP privilege: coin",
    "type": "image"
  },
  {
    "key": "vip.privilege.admin",
    "label": "VIP privilege: admin",
    "type": "image"
  },
  {
    "key": "vip.privilege.nickname",
    "label": "VIP privilege: nickname",
    "type": "image"
  },
  {
    "key": "vip.privilege.entrance",
    "label": "VIP privilege: entrance",
    "type": "image"
  },
  {
    "key": "vip.privilege.profile",
    "label": "VIP privilege: profile",
    "type": "image"
  },
  {
    "key": "vip.privilege.mount",
    "label": "VIP privilege: mount",
    "type": "image"
  },
  {
    "key": "vip.privilege.messageBg",
    "label": "VIP privilege: messageBg",
    "type": "image"
  },
  {
    "key": "vip.privilege.headwear",
    "label": "VIP privilege: headwear",
    "type": "image"
  },
  {
    "key": "vip.privilege.level",
    "label": "VIP privilege: level",
    "type": "image"
  },
  {
    "key": "vip.privilege.speak",
    "label": "VIP privilege: speak",
    "type": "image"
  },
  {
    "key": "vip.privilege.takeMic",
    "label": "VIP privilege: takeMic",
    "type": "image"
  },
  {
    "key": "vip.privilege.gifAvatar",
    "label": "VIP privilege: gifAvatar",
    "type": "image"
  },
  {
    "key": "vip.privilege.support",
    "label": "VIP privilege: support",
    "type": "image"
  },
  {
    "key": "vip.privilege.animatedId",
    "label": "VIP privilege: animatedId",
    "type": "image"
  },
  {
    "key": "vip.privilege.antiMute",
    "label": "VIP privilege: antiMute",
    "type": "image"
  },
  {
    "key": "vip.privilege.roomAvatar",
    "label": "VIP privilege: roomAvatar",
    "type": "image"
  },
  {
    "key": "vip.privilege.roomTheme",
    "label": "VIP privilege: roomTheme",
    "type": "image"
  },
  {
    "key": "vip.privilege.antiKick",
    "label": "VIP privilege: antiKick",
    "type": "image"
  },
  {
    "key": "vip.privilege.privacy",
    "label": "VIP privilege: privacy",
    "type": "image"
  },
  {
    "key": "cp.background",
    "label": "CP Space background",
    "type": "image"
  },
  {
    "key": "cp.banner.level1",
    "label": "CP Space Level 1 banner",
    "type": "image"
  },
  {
    "key": "cp.banner.level2",
    "label": "CP Space Level 2 banner",
    "type": "image"
  },
  {
    "key": "cp.banner.level3",
    "label": "CP Space Level 3 banner",
    "type": "image"
  },
  {
    "key": "cp.banner.level4",
    "label": "CP Space Level 4 banner",
    "type": "image"
  },
  {
    "key": "cp.banner.level5",
    "label": "CP Space Level 5 banner",
    "type": "image"
  },
  {
    "key": "cp.banner.level6",
    "label": "CP Space Level 6 banner",
    "type": "image"
  },
  {
    "key": "cp.mic.level3",
    "label": "CP mic animation Level 3",
    "type": "lottie"
  },
  {
    "key": "cp.mic.level4",
    "label": "CP mic animation Level 4",
    "type": "lottie"
  },
  {
    "key": "cp.mic.level5",
    "label": "CP mic animation Level 5",
    "type": "lottie"
  },
  {
    "key": "cp.mic.level6",
    "label": "CP mic animation Level 6",
    "type": "lottie"
  },
  {
    "key": "room.badge.level1",
    "label": "Room level 1 badge",
    "type": "image"
  },
  {
    "key": "room.badge.level2",
    "label": "Room level 2 badge",
    "type": "image"
  },
  {
    "key": "room.badge.level3",
    "label": "Room level 3 badge",
    "type": "image"
  },
  {
    "key": "room.badge.level4",
    "label": "Room level 4 badge",
    "type": "image"
  },
  {
    "key": "room.badge.level5",
    "label": "Room level 5 badge",
    "type": "image"
  },
  {
    "key": "room.badge.level6",
    "label": "Room level 6 badge",
    "type": "image"
  },
  {
    "key": "game.fruitcrown.icon",
    "label": "Game icon: fruitcrown",
    "type": "image"
  },
  {
    "key": "game.divinejackpot.icon",
    "label": "Game icon: divinejackpot",
    "type": "image"
  },
  {
    "key": "game.lucky777.icon",
    "label": "Game icon: lucky777",
    "type": "image"
  },
  {
    "key": "game.royal77.icon",
    "label": "Game icon: royal77",
    "type": "image"
  },
  {
    "key": "game.rubyjackpot.icon",
    "label": "Game icon: rubyjackpot",
    "type": "image"
  },
  {
    "key": "game.billionaire9.icon",
    "label": "Game icon: billionaire9",
    "type": "image"
  },
  {
    "key": "game.rocket.icon",
    "label": "Game icon: rocket",
    "type": "image"
  },
  {
    "key": "game.jungle.icon",
    "label": "Game icon: junglekingdom",
    "type": "image"
  },
  {
    "key": "game.elephant.icon",
    "label": "Game icon: luckyelephant",
    "type": "image"
  },
  {
    "key": "game.threepatti.icon",
    "label": "Game icon: threepatti",
    "type": "image"
  },
  {
    "key": "cp.certificate.level1",
    "label": "CP certificate Level 1",
    "type": "image"
  },
  {
    "key": "cp.certificate.level2",
    "label": "CP certificate Level 2",
    "type": "image"
  },
  {
    "key": "cp.certificate.level3",
    "label": "CP certificate Level 3",
    "type": "image"
  },
  {
    "key": "cp.certificate.level4",
    "label": "CP certificate Level 4",
    "type": "image"
  },
  {
    "key": "cp.certificate.level5",
    "label": "CP certificate Level 5",
    "type": "image"
  },
  {
    "key": "cp.certificate.level6",
    "label": "CP certificate Level 6",
    "type": "image"
  },
  {
    "key": "cp.space.level1",
    "label": "CP Space animation Level 1",
    "type": "video"
  },
  {
    "key": "cp.space.level2",
    "label": "CP Space animation Level 2",
    "type": "video"
  },
  {
    "key": "cp.space.level3",
    "label": "CP Space animation Level 3",
    "type": "video"
  },
  {
    "key": "cp.space.level4",
    "label": "CP Space animation Level 4",
    "type": "video"
  },
  {
    "key": "cp.space.level5",
    "label": "CP Space animation Level 5",
    "type": "video"
  },
  {
    "key": "cp.space.level6",
    "label": "CP Space animation Level 6",
    "type": "video"
  },
  {
    "key": "home.banner",
    "label": "Home promotional banner",
    "type": "image"
  },
  {
    "key": "home.background",
    "label": "Home page background",
    "type": "image"
  },
  {
    "key": "profile.background",
    "label": "Profile page background",
    "type": "image"
  },
  {
    "key": "moment.banner",
    "label": "Moment page banner",
    "type": "image"
  },
  {
    "key": "room.background",
    "label": "Room background artwork",
    "type": "image"
  },
  {
    "key": "room.entrance",
    "label": "Room entrance animation",
    "type": "lottie"
  },
  {
    "key": "room.gift.effect",
    "label": "Room gift animation",
    "type": "lottie"
  },
  {
    "key": "room.chat.background",
    "label": "Room chat background",
    "type": "image"
  },
  {
    "key": "wallet.background",
    "label": "Wallet page background",
    "type": "image"
  },
  {
    "key": "message.background",
    "label": "Message page background",
    "type": "image"
  },
  {
    "key": "propstore.banner",
    "label": "Prop Store banner",
    "type": "image"
  },
  {
    "key": "event.banner",
    "label": "Events banner",
    "type": "image"
  },
  {
    "key": "game.background",
    "label": "Games lobby background",
    "type": "image"
  },
  {
    "key": "app.loading",
    "label": "App loading animation",
    "type": "lottie"
  },
  {
    "key": "app.default.avatar",
    "label": "Default profile avatar",
    "type": "image"
  },
  {
    "key": "room.mic.effect",
    "label": "Room microphone animation",
    "type": "lottie"
  }
];



export default function FounderControlCenter({ api, onBack, runtime }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assetBusy, setAssetBusy] = useState('');
  const [propItems, setPropItems] = useState([]);
  const [giftItems, setGiftItems] = useState([]);
  const [giftSaving, setGiftSaving] = useState(false);
  const [propDraft, setPropDraft] = useState(null);
  const [propSaving, setPropSaving] = useState(false);
  const [events, setEvents] = useState([]);
  const [eventDraft, setEventDraft] = useState(null);
  const [eventMilestonesText, setEventMilestonesText] = useState('[]');
  const [eventSaving, setEventSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [result, propsResult, eventResult, giftsResult] = await Promise.all([api('/api/founder/control'), api('/api/owner/props/catalog'), api('/api/owner/events'), api('/api/owner/gifts/catalog')]);
      setSettings(result.settings || {});
      setPropItems(Array.isArray(propsResult.items) ? propsResult.items : []);
      setEvents(Array.isArray(eventResult.events) ? eventResult.events : []);
      setGiftItems(Array.isArray(giftsResult.gifts) ? giftsResult.gifts : []);
    } catch (error) {
      Alert.alert('Founder access', error.message || 'Could not load Founder settings.');
      onBack?.();
    } finally {
      setLoading(false);
    }
  }, [api, onBack]);

  useEffect(() => { load(); }, [load]);

  const publishAsset = async (slot, file) => {
    if (!file?.uri) return;
    setAssetBusy(slot.key);
    try {
      const name = file.name || file.fileName || (slot.key.replace(/[^a-z0-9]+/gi, '-') + '.bin');
      const mime = file.mimeType || file.type || (
        /\.gif$/i.test(name) ? 'image/gif' :
        /\.webp$/i.test(name) ? 'image/webp' :
        /\.json$/i.test(name) ? 'application/json' :
        /\.mp4$/i.test(name) ? 'video/mp4' : 'image/png'
      );
      const type = mime === 'application/json' ? 'lottie' :
        mime === 'image/gif' ? 'gif' :
        mime === 'image/webp' ? 'webp' :
        mime.startsWith('video/') ? 'video' :
        mime.startsWith('image/') ? 'image' : slot.type;
      const url = await appwriteUploadMedia(file.uri, name, mime, 20 * 1024 * 1024);
      const dynamicAssets = { ...(settings?.dynamicAssets || {}), [slot.key]: { url, type } };
      const result = await api('/api/founder/control', {
        method: 'PUT',
        body: JSON.stringify({ dynamicAssets: { [slot.key]: { url, type } } })
      });
      setSettings(current => ({ ...(current || {}), ...(result.settings || {}), dynamicAssets }));
      await refreshDynamicAssets(true);
      Alert.alert('Published', slot.label + ' is now live. TALKZY will refresh this asset without an APK update.');
    } catch (error) {
      Alert.alert('Asset update failed', error.message || 'Could not upload and publish this asset.');
    } finally {
      setAssetBusy('');
    }
  };

  const restoreAssetDefault = async slot => {
    Alert.alert('Restore default asset', 'Replace the custom ' + slot.label + ' with the built-in TALKZY asset?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restore', style: 'destructive', onPress: async () => {
        setAssetBusy(slot.key);
        try {
          const result = await api('/api/founder/control', {
            method: 'PUT',
            body: JSON.stringify({ dynamicAssets: { [slot.key]: null } })
          });
          setSettings(current => ({ ...(current || {}), ...(result.settings || {}) }));
          await refreshDynamicAssets(true);
          Alert.alert('Restored', 'The built-in asset is active again.');
        } catch (error) {
          Alert.alert('Restore failed', error.message || 'Could not restore the built-in asset.');
        } finally {
          setAssetBusy('');
        }
      }}
    ]);
  };

  const chooseImageOrVideo = async slot => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Allow photo library access to choose an asset.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: false,
      quality: 1
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    await publishAsset(slot, {
      uri: asset.uri,
      name: asset.fileName || (slot.key.replace(/[^a-z0-9]+/gi, '-') + (asset.mimeType?.startsWith('video/') ? '.mp4' : '.png')),
      mimeType: asset.mimeType || 'image/png'
    });
  };

  const chooseAnimationFile = async slot => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/gif', 'image/webp', 'application/json', 'video/mp4'],
      copyToCacheDirectory: true,
      multiple: false
    });
    if (result.canceled || !result.assets?.[0]) return;
    await publishAsset(slot, result.assets[0]);
  };


  const newPropDraft = () => setPropDraft({
    id: '', category: 'Headwear', sub_category: '', name: '', image_url: '', price: '0', active: true, sort_order: propItems.length
  });

  const savePropDraft = async () => {
    if (!propDraft || !String(propDraft.name || '').trim()) {
      Alert.alert('Product name required', 'Enter a name for this Prop Store item.');
      return;
    }
    const id = String(propDraft.id || (String(propDraft.category).toLowerCase() + '-' + String(propDraft.name).toLowerCase()))
      .trim().replace(/[^a-z0-9._:-]+/g, '-').replace(/^-|-$/g, '').slice(0,100);
    const price = propDraft.price === '' ? null : Number(propDraft.price);
    if (!id || (price !== null && (!Number.isSafeInteger(price) || price < 0))) {
      Alert.alert('Invalid product', 'Use a unique product ID and a whole-number coin price.');
      return;
    }
    if (propDraft.image_url && !String(propDraft.image_url).startsWith('https://')) {
      Alert.alert('Invalid image URL', 'Product images must use an HTTPS URL.');
      return;
    }
    const item = { ...propDraft, id, name: String(propDraft.name).trim(), price, sort_order: Number(propDraft.sort_order) || 0 };
    const next = [...propItems.filter(row => row.id !== id), item];
    setPropSaving(true);
    try {
      await api('/api/owner/props/catalog', { method: 'PUT', body: JSON.stringify({ items: next }) });
      setPropItems(next);
      setPropDraft(null);
      Alert.alert('Published', 'The Prop Store item and its price are now live for users.');
    } catch (error) {
      Alert.alert('Could not publish product', error.message || 'Try again.');
    } finally { setPropSaving(false); }
  };

  const publishPropCatalog = async () => {
    setPropSaving(true);
    try {
      await api('/api/owner/props/catalog', { method: 'PUT', body: JSON.stringify({ items: propItems }) });
      Alert.alert('Prop Store updated', 'The catalogue is live for all users.');
    } catch (error) {
      Alert.alert('Save failed', error.message || 'Could not update the catalogue.');
    } finally { setPropSaving(false); }
  };


  const saveGiftCatalog = async () => {
    if (!giftItems.length) {
      Alert.alert('Gift catalogue unavailable', 'Load the existing gift catalogue before saving.');
      return;
    }
    const invalid = giftItems.find(g => !Number.isSafeInteger(Number(g.room_price)) || Number(g.room_price) < 0 ||
      !Number.isSafeInteger(Number(g.moment_price)) || Number(g.moment_price) < 0 ||
      (g.image_url && !/^https:\/\//i.test(String(g.image_url))));
    if (invalid) {
      Alert.alert('Invalid gift details', 'Gift prices must be whole non-negative Gold amounts and image URLs must use HTTPS.');
      return;
    }
    setGiftSaving(true);
    try {
      const result = await api('/api/owner/gifts/catalog', {
        method: 'PUT',
        body: JSON.stringify({ gifts: giftItems.map((g, index) => ({
          gift_name: g.gift_name, category: g.category, image_url: g.image_url || '',
          room_price: Number(g.room_price), moment_price: Number(g.moment_price),
          active: !!g.active, sort_order: Number(g.sort_order ?? index)
        })) })
      });
      setGiftItems(Array.isArray(result.gifts) ? result.gifts : giftItems);
      Alert.alert('Gift catalogue published', 'Gift images, availability and Room / Moment prices are now live.');
    } catch (error) {
      Alert.alert('Gift update failed', error.message || 'Could not publish gift changes.');
    } finally { setGiftSaving(false); }
  };

  const emptyEventDraft = () => {
    setEventDraft({
      event_name: '', poster_url: '', background_url: '', border_url: '',
      start_at: '', end_at: '', duration: '7_days', status: 'draft', rules: '',
      gifts: [{name:'',coin_value:'1',image_url:''},{name:'',coin_value:'1',image_url:''},{name:'',coin_value:'1',image_url:''}],
      top_rewards: [{description:''},{description:''},{description:''}]
    });
    setEventMilestonesText('[]');
  };

  const editEvent = event => {
    setEventDraft({
      ...event,
      start_at: event.start_at || '',
      end_at: event.end_at || '',
      gifts: Array.isArray(event.gifts) ? event.gifts : [],
      top_rewards: Array.isArray(event.top_rewards) ? event.top_rewards : []
    });
    setEventMilestonesText(JSON.stringify(event.milestones || [], null, 2));
  };

  const saveEvent = async () => {
    if (!eventDraft) return;
    let milestones;
    try { milestones = JSON.parse(eventMilestonesText || '[]'); }
    catch { Alert.alert('Invalid milestones', 'Milestones must be a valid JSON array.'); return; }
    const payload = {
      event_name: eventDraft.event_name, poster_url: eventDraft.poster_url,
      background_url: eventDraft.background_url || null, border_url: eventDraft.border_url || null,
      start_at: eventDraft.start_at, end_at: eventDraft.end_at,
      duration: eventDraft.duration, status: eventDraft.status, rules: eventDraft.rules,
      gifts: eventDraft.gifts, top_rewards: eventDraft.top_rewards, milestones
    };
    setEventSaving(true);
    try {
      const result = await api(eventDraft.id ? '/api/owner/events/' + eventDraft.id : '/api/owner/events', {
        method: eventDraft.id ? 'PUT' : 'POST', body: JSON.stringify(payload)
      });
      const saved = result.event;
      setEvents(current => [saved, ...current.filter(item => item.id !== saved.id)]);
      setEventDraft(null);
      Alert.alert('Event saved', 'The event details have been saved. Published events are visible to users.');
    } catch (error) {
      Alert.alert('Could not save event', error.message || 'Check the event details and try again.');
    } finally { setEventSaving(false); }
  };

  const changeEventStatus = async (event, status) => {
    try {
      await api('/api/owner/events/' + event.id + '/status', { method: 'PATCH', body: JSON.stringify({ status }) });
      setEvents(current => current.map(item => item.id === event.id ? { ...item, status } : item));
    } catch (error) { Alert.alert('Event update failed', error.message || 'Could not change event status.'); }
  };

  const save = async () => {
    setSaving(true);
    try {
      const { dynamicAssets, ...settingsToSave } = settings || {};
      const result = await api('/api/founder/control', {
        method: 'PUT',
        body: JSON.stringify(settingsToSave)
      });
      setSettings(result.settings || settings);
      Alert.alert('Saved', 'These server settings are now live. No APK rebuild is required for these fields.');
    } catch (error) {
      Alert.alert('Save failed', error.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={{ height: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: palette.line }}>
        <TouchableOpacity onPress={onBack} style={{ paddingVertical: 10, paddingRight: 18 }}>
          <Text style={{ color: palette.accent, fontSize: 15, fontWeight: '800' }}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={{ color: palette.text, fontSize: 17, fontWeight: '900' }}>Founder Control Center</Text>
      </View>
      {loading ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={palette.accent} size="large" /></View> : (
        <>
        <View style={{ marginHorizontal: 14, marginTop: 10, marginBottom: 4, padding: 10, borderRadius: 10, backgroundColor: '#101A2D', borderWidth: 1, borderColor: palette.line }}>
        <Text style={{ color: palette.text, fontSize: 12, fontWeight: '800' }}>Server runtime: {runtime ? 'Connected' : 'Using saved/default settings'}</Text>
        <Text style={{ color: palette.muted, fontSize: 10, marginTop: 3 }}>Published configuration version: {runtime?.configVersion ?? 0}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
          <View style={{ backgroundColor: palette.panel, borderRadius: 14, borderWidth: 1, borderColor: palette.line, padding: 15, marginBottom: 16 }}>
            <Text style={{ color: '#D9C8FF', fontSize: 12, fontWeight: '900', letterSpacing: 1 }}>VERIFIED FOUNDER</Text>
            <Text style={{ color: palette.text, fontSize: 21, fontWeight: '900', marginTop: 5 }}>TALKZY ID 1357935</Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 6 }}>Changes are checked by the server against your signed-in Appwrite identity.</Text>
          </View>
          <View style={{ backgroundColor: palette.panel, borderRadius: 14, borderWidth: 1, borderColor: palette.line, padding: 14, marginBottom: 18 }}>
            <Text style={{ color: '#E9D6FF', fontSize: 16, fontWeight: '900' }}>LIVE ASSET STUDIO</Text>
            <Text style={{ color: palette.muted, fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 12 }}>Replace artwork, badges, icons and supported animations. Uploads go to Appwrite Storage and publish to every user's app without an APK rebuild.</Text>
            {ASSET_SLOTS.map(slot => (
              <View key={slot.key} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: palette.line }}>
                <Text style={{ color: palette.text, fontSize: 13, fontWeight: '800' }}>{slot.label}</Text>
                <Text style={{ color: palette.muted, fontSize: 10, marginTop: 2 }}>{settings?.dynamicAssets?.[slot.key] ? 'Custom asset published' : 'Using built-in default'}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 7 }}>
                  <TouchableOpacity disabled={!!assetBusy} onPress={() => chooseImageOrVideo(slot)} style={{ flex: 1, minHeight: 36, borderRadius: 8, backgroundColor: '#30264D', alignItems: 'center', justifyContent: 'center', opacity: assetBusy === slot.key ? 0.5 : 1 }}>
                    {assetBusy === slot.key ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>Upload image / video</Text>}
                  </TouchableOpacity>
                  <TouchableOpacity disabled={!!assetBusy} onPress={() => chooseAnimationFile(slot)} style={{ flex: 1, minHeight: 36, borderRadius: 8, borderWidth: 1, borderColor: '#66518F', alignItems: 'center', justifyContent: 'center', opacity: assetBusy ? 0.5 : 1 }}>
                    <Text style={{ color: '#D9C8FF', fontSize: 11, fontWeight: '800' }}>GIF / Lottie file</Text>
                  </TouchableOpacity>
                  {settings?.dynamicAssets?.[slot.key] ? <TouchableOpacity disabled={!!assetBusy} onPress={() => restoreAssetDefault(slot)} style={{ minHeight: 36, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: '#8A5B5B', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FFC3C3', fontSize: 11, fontWeight: '800' }}>Default</Text>
                  </TouchableOpacity> : null}
                </View>
              </View>
            ))}
          </View>

          <View style={{ backgroundColor: palette.panel, borderRadius: 14, borderWidth: 1, borderColor: palette.line, padding: 14, marginBottom: 18 }}>
            <Text style={{ color: '#E9D6FF', fontSize: 16, fontWeight: '900' }}>VIP PRICING</Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 5, marginBottom: 10 }}>Change tier prices in millions of Gold. Renewal remains automatically 25% off.</Text>
            {['Knight','Baron','Viscount','Eral','Marquis','Duke','King','Emperor','Sultan','Legend'].map((name,index)=>(
              <View key={name} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 5 }}>
                <Text style={{ color: palette.text, fontSize: 13, width: '38%' }}>{name}</Text>
                <TextInput keyboardType="decimal-pad" value={String(settings?.vipPrices?.[index] ?? [0.63,1.8,6.75,18,45,90,180,360,720,1440][index])}
                  onChangeText={value=>setSettings(current=>{const prices=[...(current?.vipPrices || [0.63,1.8,6.75,18,45,90,180,360,720,1440])];prices[index]=value;return {...(current||{}),vipPrices:prices};})}
                  style={{ width: '55%', color: palette.text, backgroundColor: '#080B18', borderWidth: 1, borderColor: palette.line, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, textAlign: 'right' }} />
              </View>
            ))}
          </View>
          <View style={{ backgroundColor: palette.panel, borderRadius: 14, borderWidth: 1, borderColor: palette.line, padding: 14, marginBottom: 18 }}>
            <Text style={{ color: '#E9D6FF', fontSize: 16, fontWeight: '900' }}>PROP STORE CATALOGUE</Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 5, marginBottom: 10 }}>Add products to existing Prop Store categories, set prices, images and availability. Existing purchases remain in Backpacks.</Text>
            <TouchableOpacity onPress={newPropDraft} style={{ backgroundColor: '#30264D', borderRadius: 9, padding: 11, alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>+ ADD NEW PROP</Text>
            </TouchableOpacity>
            {propDraft && <View style={{ borderWidth: 1, borderColor: '#66518F', borderRadius: 10, padding: 10, marginBottom: 12, gap: 8 }}>
              <Text style={{ color: '#E9D6FF', fontWeight: '900' }}>{propDraft.id ? 'EDIT PROP' : 'NEW PROP'}</Text>
              <TextInput value={propDraft.name} onChangeText={value=>setPropDraft(current=>({...current,name:value}))} placeholder="Product name" placeholderTextColor="#77809A" style={{ color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 9 }} />
              <Text style={{ color: palette.muted, fontSize: 11 }}>Category</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {['Headwear','Mount','LUDO','Relationships','Room Chat'].map(value=><TouchableOpacity key={value} onPress={()=>setPropDraft(current=>({...current,category:value}))} style={{ paddingHorizontal: 9, paddingVertical: 7, borderRadius: 7, backgroundColor: propDraft.category===value?'#6D4BA6':'#080B18', borderWidth: 1, borderColor: palette.line }}><Text style={{ color: '#FFFFFF', fontSize: 10 }}>{value}</Text></TouchableOpacity>)}
              </View>
              <TextInput value={propDraft.sub_category || ''} onChangeText={value=>setPropDraft(current=>({...current,sub_category:value}))} placeholder="Sub-category (optional)" placeholderTextColor="#77809A" style={{ color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 9 }} />
              <TextInput value={String(propDraft.price ?? '')} onChangeText={value=>setPropDraft(current=>({...current,price:value}))} keyboardType="numeric" placeholder="Price in Gold coins" placeholderTextColor="#77809A" style={{ color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 9 }} />
              <TextInput value={propDraft.image_url || ''} onChangeText={value=>setPropDraft(current=>({...current,image_url:value}))} placeholder="Image HTTPS URL" placeholderTextColor="#77809A" autoCapitalize="none" style={{ color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 9 }} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity onPress={()=>setPropDraft(current=>({...current,active:!current.active}))} style={{ flex: 1, borderRadius: 8, backgroundColor: propDraft.active?'#175642':'#513333', padding: 10, alignItems: 'center' }}><Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{propDraft.active?'AVAILABLE':'HIDDEN'}</Text></TouchableOpacity>
                <TouchableOpacity disabled={propSaving} onPress={savePropDraft} style={{ flex: 1, borderRadius: 8, backgroundColor: palette.accent, padding: 10, alignItems: 'center' }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{propSaving?'PUBLISHING...':'PUBLISH PROP'}</Text></TouchableOpacity>
                <TouchableOpacity onPress={()=>setPropDraft(null)} style={{ borderRadius: 8, borderWidth: 1, borderColor: palette.line, padding: 10 }}><Text style={{ color: palette.text }}>Cancel</Text></TouchableOpacity>
              </View>
            </View>}
            {propItems.map(item=><View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: palette.line, paddingVertical: 8, gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.text, fontSize: 12, fontWeight: '800' }}>{item.name}</Text>
                <Text style={{ color: palette.muted, fontSize: 10 }}>{item.category} · {item.price == null ? 'Exclusive' : Number(item.price).toLocaleString('en-IN') + ' Gold'} · {item.active ? 'Live' : 'Hidden'}</Text>
              </View>
              <TouchableOpacity onPress={()=>setPropDraft({...item,price:String(item.price ?? '')})} style={{ padding: 8, borderRadius: 7, backgroundColor: '#30264D' }}><Text style={{ color: '#FFFFFF', fontSize: 11 }}>Edit</Text></TouchableOpacity>
              <TouchableOpacity onPress={()=>setPropItems(current=>current.map(row=>row.id===item.id?{...row,active:!row.active}:row))} style={{ padding: 8, borderRadius: 7, borderWidth: 1, borderColor: palette.line }}><Text style={{ color: palette.text, fontSize: 11 }}>{item.active?'Hide':'Show'}</Text></TouchableOpacity>
            </View>)}
            <TouchableOpacity disabled={propSaving} onPress={publishPropCatalog} style={{ marginTop: 10, padding: 11, alignItems: 'center', borderRadius: 9, borderWidth: 1, borderColor: '#66518F' }}><Text style={{ color: '#D9C8FF', fontWeight: '900' }}>{propSaving?'SAVING...':'SAVE CATALOGUE CHANGES'}</Text></TouchableOpacity>
          </View>

          <View style={{ backgroundColor: palette.panel, borderRadius: 14, borderWidth: 1, borderColor: palette.line, padding: 14, marginBottom: 18 }}>
            <Text style={{ color: '#E9D6FF', fontSize: 16, fontWeight: '900' }}>LIVE GIFT CATALOGUE</Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 5, marginBottom: 10 }}>Control the existing gifts used in Rooms and Moments, including both prices and artwork.</Text>
            {giftItems.map((gift, index) => (
              <View key={gift.gift_key || gift.gift_name} style={{ borderTopWidth: 1, borderTopColor: palette.line, paddingVertical: 10, gap: 7 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ color: palette.text, fontWeight: '900', fontSize: 13 }}>{gift.gift_name}</Text>
                  <TouchableOpacity onPress={() => setGiftItems(current => current.map((item, i) => i === index ? { ...item, active: !item.active } : item))} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 7, backgroundColor: gift.active ? '#175642' : '#513333' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>{gift.active ? 'LIVE' : 'HIDDEN'}</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 7 }}>
                  <TextInput value={String(gift.room_price ?? 0)} onChangeText={value => setGiftItems(current => current.map((item, i) => i === index ? { ...item, room_price: value } : item))} keyboardType="numeric" placeholder="Room price" placeholderTextColor="#77809A" style={{ flex: 1, color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 8 }} />
                  <TextInput value={String(gift.moment_price ?? 0)} onChangeText={value => setGiftItems(current => current.map((item, i) => i === index ? { ...item, moment_price: value } : item))} keyboardType="numeric" placeholder="Moment price" placeholderTextColor="#77809A" style={{ flex: 1, color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 8 }} />
                </View>
                <TextInput value={gift.image_url || ''} onChangeText={value => setGiftItems(current => current.map((item, i) => i === index ? { ...item, image_url: value } : item))} placeholder="Gift artwork HTTPS URL" placeholderTextColor="#77809A" autoCapitalize="none" style={{ color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 8 }} />
              </View>
            ))}
            <TouchableOpacity disabled={giftSaving || !giftItems.length} onPress={saveGiftCatalog} style={{ marginTop: 8, padding: 11, alignItems: 'center', borderRadius: 9, backgroundColor: palette.accent, opacity: giftSaving || !giftItems.length ? 0.5 : 1 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{giftSaving ? 'PUBLISHING...' : 'PUBLISH GIFT CATALOGUE'}</Text>
            </TouchableOpacity>
          </View>

          <View style={{ backgroundColor: palette.panel, borderRadius: 14, borderWidth: 1, borderColor: palette.line, padding: 14, marginBottom: 18 }}>
            <Text style={{ color: '#E9D6FF', fontSize: 16, fontWeight: '900' }}>OFFICIAL EVENTS</Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 5, marginBottom: 10 }}>Create, edit, publish or cancel official events. Event content and rewards are managed live without an APK rebuild.</Text>
            <TouchableOpacity onPress={emptyEventDraft} style={{ backgroundColor: '#30264D', borderRadius: 9, padding: 11, alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>+ CREATE EVENT</Text>
            </TouchableOpacity>
            {eventDraft && <View style={{ borderWidth: 1, borderColor: '#66518F', borderRadius: 10, padding: 10, marginBottom: 12, gap: 8 }}>
              <Text style={{ color: '#E9D6FF', fontWeight: '900' }}>{eventDraft.id ? 'EDIT EVENT' : 'NEW EVENT'}</Text>
              {[
                ['event_name','Event name'],['poster_url','Poster image HTTPS URL'],['background_url','Background image HTTPS URL'],['border_url','Border image HTTPS URL'],['start_at','Start date/time (ISO 8601)'],['end_at','End date/time (ISO 8601)']
              ].map(([key,label])=><TextInput key={key} value={String(eventDraft[key] || '')} onChangeText={value=>setEventDraft(current=>({...current,[key]:value}))} placeholder={label} placeholderTextColor="#77809A" autoCapitalize={key.endsWith('_url')?'none':'sentences'} style={{ color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 9 }} />)}
              <TextInput value={eventDraft.rules || ''} onChangeText={value=>setEventDraft(current=>({...current,rules:value}))} placeholder="Event rules / description" placeholderTextColor="#77809A" multiline style={{ minHeight: 70, textAlignVertical: 'top', color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 9 }} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['7_days','1_month'].map(value=><TouchableOpacity key={value} onPress={()=>setEventDraft(current=>({...current,duration:value}))} style={{ flex: 1, padding: 9, borderRadius: 8, backgroundColor: eventDraft.duration===value?'#6D4BA6':'#080B18' }}><Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 11 }}>{value==='7_days'?'7 Days':'1 Month'}</Text></TouchableOpacity>)}
                {['draft','published'].map(value=><TouchableOpacity key={value} onPress={()=>setEventDraft(current=>({...current,status:value}))} style={{ flex: 1, padding: 9, borderRadius: 8, backgroundColor: eventDraft.status===value?'#175642':'#080B18' }}><Text style={{ color: '#FFFFFF', textAlign: 'center', fontSize: 11 }}>{value.toUpperCase()}</Text></TouchableOpacity>)}
              </View>
              <Text style={{ color: '#E9D6FF', fontWeight: '800', marginTop: 5 }}>Three event gifts (name, coin value, image URL)</Text>
              {(eventDraft.gifts || []).map((gift,index)=><View key={index} style={{ borderTopWidth: 1, borderTopColor: palette.line, paddingTop: 7, gap: 6 }}>
                <Text style={{ color: palette.muted, fontSize: 11 }}>Gift {index+1}</Text>
                {['name','coin_value','image_url'].map(key=><TextInput key={key} value={String(gift[key] ?? '')} onChangeText={value=>setEventDraft(current=>({...current,gifts:current.gifts.map((row,i)=>i===index?{...row,[key]:key==='coin_value'?value:value}:row)}))} placeholder={key==='name'?'Gift name':key==='coin_value'?'Coin value':'Gift image HTTPS URL'} placeholderTextColor="#77809A" keyboardType={key==='coin_value'?'numeric':'default'} autoCapitalize={key==='image_url'?'none':'sentences'} style={{ color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 8 }} />)}
              </View>)}
              <Text style={{ color: '#E9D6FF', fontWeight: '800', marginTop: 5 }}>Three winner rewards</Text>
              {(eventDraft.top_rewards || []).map((reward,index)=><TextInput key={index} value={reward.description || ''} onChangeText={value=>setEventDraft(current=>({...current,top_rewards:current.top_rewards.map((row,i)=>i===index?{description:value}:row)}))} placeholder={'Winner reward '+(index+1)} placeholderTextColor="#77809A" style={{ color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 8 }} />)}
              <Text style={{ color: '#E9D6FF', fontWeight: '800', marginTop: 5 }}>Milestones (JSON array)</Text>
              <TextInput value={eventMilestonesText} onChangeText={setEventMilestonesText} multiline autoCapitalize="none" placeholder='[{"target":1000,"reward_type":"gift","reward_description":"Reward"}]' placeholderTextColor="#77809A" style={{ minHeight: 90, textAlignVertical: 'top', color: palette.text, borderWidth: 1, borderColor: palette.line, borderRadius: 8, padding: 9, fontSize: 11 }} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity disabled={eventSaving} onPress={saveEvent} style={{ flex: 1, borderRadius: 8, backgroundColor: palette.accent, padding: 11, alignItems: 'center' }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{eventSaving?'SAVING...':'SAVE EVENT'}</Text></TouchableOpacity>
                <TouchableOpacity onPress={()=>setEventDraft(null)} style={{ borderRadius: 8, borderWidth: 1, borderColor: palette.line, padding: 11 }}><Text style={{ color: palette.text }}>Cancel</Text></TouchableOpacity>
              </View>
            </View>}
            {events.map(event=><View key={event.id} style={{ borderTopWidth: 1, borderTopColor: palette.line, paddingVertical: 9, gap: 6 }}>
              <Text style={{ color: palette.text, fontWeight: '800', fontSize: 13 }}>{event.event_name}</Text>
              <Text style={{ color: palette.muted, fontSize: 10 }}>{String(event.status || '').toUpperCase()} · {event.start_at || ''}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity onPress={()=>editEvent(event)} style={{ padding: 8, borderRadius: 7, backgroundColor: '#30264D' }}><Text style={{ color: '#FFFFFF', fontSize: 11 }}>Edit</Text></TouchableOpacity>
                <TouchableOpacity onPress={()=>changeEventStatus(event,event.status==='published'?'draft':'published')} style={{ padding: 8, borderRadius: 7, borderWidth: 1, borderColor: palette.line }}><Text style={{ color: palette.text, fontSize: 11 }}>{event.status==='published'?'Unpublish':'Publish'}</Text></TouchableOpacity>
                <TouchableOpacity onPress={()=>changeEventStatus(event,'cancelled')} style={{ padding: 8, borderRadius: 7, borderWidth: 1, borderColor: '#8A5B5B' }}><Text style={{ color: '#FFC3C3', fontSize: 11 }}>Cancel event</Text></TouchableOpacity>
              </View>
            </View>)}
          </View>
          <Text style={{ color: palette.text, fontSize: 16, fontWeight: '900', marginBottom: 5 }}>Live app settings</Text>
          <Text style={{ color: palette.muted, fontSize: 12, marginBottom: 14 }}>These values are stored in Neon and read by the app through the API. Asset files are stored in Appwrite.</Text>
          {fields.map(field => (
            <View key={field.key} style={{ marginBottom: 13 }}>
              <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>{field.label}</Text>
              <TextInput
                value={String(settings?.[field.key] ?? '')}
                onChangeText={value => setSettings(current => ({ ...(current || {}), [field.key]: value }))}
                maxLength={field.max}
                multiline={!!field.multiline}
                autoCapitalize={field.key === 'logoUrl' ? 'none' : 'sentences'}
                placeholder={field.label}
                placeholderTextColor="#66718D"
                style={{ minHeight: field.multiline ? 82 : 48, textAlignVertical: field.multiline ? 'top' : 'center', color: palette.text, backgroundColor: palette.panel, borderWidth: 1, borderColor: palette.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14 }}
              />
            </View>
          ))}
          <TouchableOpacity disabled={saving} onPress={save} style={{ minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.accent, marginTop: 8, opacity: saving ? 0.65 : 1 }}>
            {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 15 }}>Save live settings</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={load} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
            <Text style={{ color: palette.muted, fontWeight: '700' }}>Reload from server</Text>
          </TouchableOpacity>
          <Text style={{ color: '#7E8AA8', fontSize: 11, lineHeight: 17, marginTop: 14 }}>Dynamic artwork, icons, GIFs and Lottie JSON can be replaced here. Native layouts, new features, launcher icons and native splash screens still require an APK update.</Text>
        </ScrollView>
        </>
      )}
    </View>
  );
}
