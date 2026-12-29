import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { appwriteUploadMedia } from './appwrite';
import { refreshDynamicAssets } from './DynamicAssets';
import HtmlFounderControlCenter from './HtmlFounderControlCenter';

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



export default function FounderControlCenter({ api, onBack }) {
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
  const [uniqueIdCatalog, setUniqueIdCatalog] = useState([]);
  const [uniqueIdApplications, setUniqueIdApplications] = useState([]);
  const [uniqueIdCatalogText, setUniqueIdCatalogText] = useState('[]');
  const [uniqueIdSaving, setUniqueIdSaving] = useState(false);
  const [elephantSpecialBusy, setElephantSpecialBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [result, propsResult, eventResult, giftsResult] = await Promise.all([api('/api/founder/control'), api('/api/owner/props/catalog'), api('/api/owner/events'), api('/api/owner/gifts/catalog')]);
      setSettings(result.settings || {});
      setPropItems(Array.isArray(propsResult.items) ? propsResult.items : []);
      setEvents(Array.isArray(eventResult.events) ? eventResult.events : []);
      setGiftItems(Array.isArray(giftsResult.gifts) ? giftsResult.gifts : []);
      try {
        const [catalogResult, reviewResult] = await Promise.all([
          api('/api/unique-id/catalog'),
          api('/api/owner/unique-id/applications')
        ]);
        const rows = Array.isArray(catalogResult.items) ? catalogResult.items : [];
        setUniqueIdCatalog(rows);
        setUniqueIdCatalogText(JSON.stringify(rows, null, 2));
        setUniqueIdApplications(Array.isArray(reviewResult.applications) ? reviewResult.applications : []);
      } catch (uniqueIdError) {
        setUniqueIdCatalog([]);
        setUniqueIdApplications([]);
        setUniqueIdCatalogText('[]');
        console.warn('Special ID Founder tools unavailable; apply the Neon migration first.', uniqueIdError?.message);
      }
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

  const chooseEventImage = async (field, giftIndex = null) => {
    if (!eventDraft) return;
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Allow photo access to upload official event artwork.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: false, quality: 1
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      const mime = asset.mimeType || 'image/jpeg';
      const extension = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const fileName = 'talkzy-event-' + field.replace(/[^a-z0-9]+/gi, '-') + '-' + Date.now() + '.' + extension;
      const url = await appwriteUploadMedia(asset.uri, fileName, mime, 20 * 1024 * 1024);
      setEventDraft(current => {
        if (!current) return current;
        if (giftIndex !== null) {
          const gifts = [...(current.gifts || [])];
          gifts[giftIndex] = { ...gifts[giftIndex], image_url: url };
          return { ...current, gifts };
        }
        return { ...current, [field]: url };
      });
      Alert.alert('Artwork uploaded', 'The image is stored in Appwrite and attached to this event draft.');
    } catch (error) {
      Alert.alert('Event artwork upload failed', error?.message || 'Could not upload the selected image.');
    }
  };

  const saveEvent = async () => {
    if (!eventDraft || eventSaving) return;
    const eventName = String(eventDraft.event_name || '').trim();
    const posterUrl = String(eventDraft.poster_url || '').trim();
    const backgroundUrl = String(eventDraft.background_url || '').trim();
    const borderUrl = String(eventDraft.border_url || '').trim();
    const startAt = new Date(eventDraft.start_at);
    const endAt = new Date(eventDraft.end_at);
    const isHttps = value => { try { return new URL(String(value)).protocol === 'https:'; } catch { return false; } };
    if (!eventName || eventName.length > 120) {
      Alert.alert('Event name required', 'Enter an event name between 1 and 120 characters.'); return;
    }
    if (!isHttps(posterUrl) || (backgroundUrl && !isHttps(backgroundUrl)) || (borderUrl && !isHttps(borderUrl))) {
      Alert.alert('Event artwork required', 'Use secure HTTPS links for the poster and any background or border artwork.'); return;
    }
    if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt || endAt <= new Date()) {
      Alert.alert('Invalid event schedule', 'Choose a valid start date and an end date after the start and in the future.'); return;
    }
    if (!['7_days','1_month'].includes(eventDraft.duration) || !['draft','published'].includes(eventDraft.status)) {
      Alert.alert('Invalid event settings', 'Choose a valid duration and event status.'); return;
    }
    if (!Array.isArray(eventDraft.gifts) || eventDraft.gifts.length !== 3 ||
        eventDraft.gifts.some(g => !String(g?.name || '').trim() || !isHttps(g?.image_url) ||
          !Number.isSafeInteger(Number(g?.coin_value)) || Number(g.coin_value) < 1)) {
      Alert.alert('Complete all 3 event gifts', 'Each gift needs a name, HTTPS image and a positive whole-number coin value.'); return;
    }
    if (!Array.isArray(eventDraft.top_rewards) || eventDraft.top_rewards.length !== 3 ||
        eventDraft.top_rewards.some(reward => !String(reward?.description || '').trim())) {
      Alert.alert('Complete winner rewards', 'Add a reward description for 1st, 2nd and 3rd place.'); return;
    }
    let milestones;
    try { milestones = JSON.parse(eventMilestonesText || '[]'); }
    catch { Alert.alert('Invalid milestones', 'Milestones must be a valid JSON array.'); return; }
    if (!Array.isArray(milestones) || milestones.some(m => !m ||
        !Number.isSafeInteger(Number(m.target)) || Number(m.target) < 1 ||
        !['gift','coins','vip'].includes(m.reward_type) || !String(m.reward_description || '').trim())) {
      Alert.alert('Invalid milestones', 'Each milestone needs a positive whole-number target, a valid reward type (gift, coins or vip), and a reward description.'); return;
    }
    const payload = {
      event_name: eventName, poster_url: posterUrl,
      background_url: backgroundUrl || null, border_url: borderUrl || null,
      start_at: startAt.toISOString(), end_at: endAt.toISOString(),
      duration: eventDraft.duration, status: eventDraft.status,
      rules: String(eventDraft.rules || '').slice(0, 12000),
      gifts: eventDraft.gifts.map(g => ({ name: String(g.name).trim(), coin_value: Number(g.coin_value), image_url: String(g.image_url).trim() })),
      top_rewards: eventDraft.top_rewards.map(reward => ({ description: String(reward.description).trim() })),
      milestones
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

  const saveUniqueIdCatalog = async () => {
    let items;
    try { items = JSON.parse(uniqueIdCatalogText); } catch { Alert.alert('Invalid catalogue JSON','Fix the JSON syntax before publishing.'); return; }
    if (!Array.isArray(items)) { Alert.alert('Invalid catalogue','The catalogue must be a JSON array.'); return; }
    setUniqueIdSaving(true);
    try {
      await api('/api/owner/unique-id/catalog', { method:'PUT', body:JSON.stringify({items}) });
      setUniqueIdCatalog(items);
      Alert.alert('Special ID catalogue published', items.length+' entries are now available.');
      await load();
    } catch (error) { Alert.alert('Publish failed',error?.message||'Could not publish Special IDs.'); }
    finally { setUniqueIdSaving(false); }
  };
  const reviewUniqueIdApplication = async (id,status) => {
    try {
      await api('/api/owner/unique-id/applications/'+encodeURIComponent(id), {method:'PATCH',body:JSON.stringify({status})});
      setUniqueIdApplications(current=>current.filter(item=>item.id!==id));
      Alert.alert('Application updated','The Special ID application was '+status+'.');
    } catch(error) { Alert.alert('Review failed',error?.message||'Could not update the application.'); }
  };

  const handleHtmlAction = (type, value) => {
    const v = value || {};
    switch (type) {
      case 'BACK': onBack?.(); break;
      case 'RELOAD': load(); break;
      case 'ASSET_IMAGE': chooseImageOrVideo(ASSET_SLOTS[Number(v)]); break;
      case 'ASSET_ANIMATION': chooseAnimationFile(ASSET_SLOTS[Number(v)]); break;
      case 'ASSET_DEFAULT': restoreAssetDefault(ASSET_SLOTS[Number(v)]); break;
      case 'PRICE': setSettings(current=>{const prices=[...(current?.vipPrices||[0.63,1.8,6.75,18,45,90,180,360,720,1440])];prices[Number(v.index)]=v.value;return {...(current||{}),vipPrices:prices};}); break;
      case 'PROP_NEW': newPropDraft(); break;
      case 'ID_CATALOG_SAVE': saveUniqueIdCatalog(); break;
      case 'ID_REVIEW': reviewUniqueIdApplication(v.id,v.status); break;
      case 'ELEPHANT_SPECIAL': {
        if (elephantSpecialBusy) break;
        setElephantSpecialBusy(true);
        api('/api/games/lucky-elephant/special-result', {
          method: 'PUT', body: JSON.stringify({ result: v })
        }).then(() => Alert.alert('Lucky Elephant updated', v === 'normal' ? 'The queued special result was cleared. Normal random results are active.' : (v === 'fruit_basket' ? 'Fruit Basket' : 'Chicken Biryani') + ' is queued for the next eligible round.'))
          .catch(error => Alert.alert('Could not update Lucky Elephant', error?.message || 'Please try again.'))
          .finally(() => setElephantSpecialBusy(false));
        break;
      }
      case 'PROP_CATEGORY': setPropDraft(current=>current?({...current,category:v}):current); break;
      case 'PROP_ACTIVE': setPropDraft(current=>current?({...current,active:!current.active}):current); break;
      case 'PROP_SAVE': savePropDraft(); break;
      case 'PROP_CANCEL': setPropDraft(null); break;
      case 'PROP_EDIT': {const item=propItems[Number(v)];if(item)setPropDraft({...item,price:String(item.price??'')});break;}
      case 'PROP_TOGGLE': {const item=propItems[Number(v)];if(item)setPropItems(current=>current.map(row=>row.id===item.id?{...row,active:!row.active}:row));break;}
      case 'PROP_PUBLISH': publishPropCatalog(); break;
      case 'GIFT_TOGGLE': {const item=giftItems[Number(v)];if(item)setGiftItems(current=>current.map((row,index)=>index===Number(v)?{...row,active:!row.active}:row));break;}
      case 'GIFT_SAVE': saveGiftCatalog(); break;
      case 'EVENT_NEW': emptyEventDraft(); break;
      case 'EVENT_DURATION': setEventDraft(current=>current?({...current,duration:v}):current); break;
      case 'EVENT_STATUS': setEventDraft(current=>current?({...current,status:v}):current); break;
      case 'EVENT_IMAGE': chooseEventImage(v.field, v.index ?? null); break;
      case 'EVENT_SAVE': saveEvent(); break;
      case 'EVENT_CANCEL': setEventDraft(null); break;
      case 'EVENT_EDIT': {const event=events[Number(v)];if(event)editEvent(event);break;}
      case 'EVENT_CHANGE': {const event=events[Number(v.index)];if(event)changeEventStatus(event,v.status);break;}
      case 'UPDATE':
        if(v.scope==='setting') setSettings(current=>({...current,[v.key]:v.value}));
        else if(v.scope==='prop') setPropDraft(current=>current?({...current,[v.key]:v.value}):current);
        else if(v.scope==='gift') setGiftItems(current=>current.map((item,index)=>index===Number(v.index)?({...item,[v.key]:v.value}):item));
        else if(v.scope==='event') setEventDraft(current=>current?({...current,[v.key]:v.value}):current);
        else if(v.scope==='eventGift') setEventDraft(current=>current?({...current,gifts:(current.gifts||[]).map((item,index)=>index===Number(v.index)?({...item,[v.key]:v.value}):item)}):current);
        else if(v.scope==='eventReward') setEventDraft(current=>current?({...current,top_rewards:(current.top_rewards||[]).map((item,index)=>index===Number(v.index)?({...item,[v.key]:v.value}):item)}):current);
        else if(v.scope==='milestones') setEventMilestonesText(v.value);
        else if(v.scope==='uniqueIdCatalog') setUniqueIdCatalogText(v.value);
        break;
      case 'SETTINGS_SAVE': save(); break;
      default: break;
    }
  };

  return <HtmlFounderControlCenter
    loading={loading}
    saving={saving}
    assetBusy={assetBusy}
    settings={settings||{}}
    slots={ASSET_SLOTS}
    propItems={propItems}
    propDraft={propDraft}
    propSaving={propSaving}
    giftItems={giftItems}
    giftSaving={giftSaving}
    events={events}
    eventDraft={eventDraft}
    eventMilestonesText={eventMilestonesText}
    eventSaving={eventSaving}
    uniqueIdCatalog={uniqueIdCatalog}
    uniqueIdApplications={uniqueIdApplications}
    uniqueIdCatalogText={uniqueIdCatalogText}
    uniqueIdSaving={uniqueIdSaving}
    elephantSpecialBusy={elephantSpecialBusy}
    elephantArtwork={{
      baby: Image.resolveAssetSource(require('./assets/baby elephant face.png')).uri,
      basket: Image.resolveAssetSource(require('./assets/fruit_basket-removebg-preview.png')).uri,
      biryani: Image.resolveAssetSource(require('./assets/chicken-biryani-isoalated-on-transparent-background-png-removebg-preview.png')).uri
    }}
    onAction={handleHtmlAction}
  />;
}