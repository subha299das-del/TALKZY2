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
  }
];



export default function FounderControlCenter({ api, onBack }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assetBusy, setAssetBusy] = useState('');
  const [propItems, setPropItems] = useState([]);
  const [propDraft, setPropDraft] = useState(null);
  const [propSaving, setPropSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [result, propsResult] = await Promise.all([api('/api/founder/control'), api('/api/owner/props/catalog')]);
      setSettings(result.settings || {});
      setPropItems(Array.isArray(propsResult.items) ? propsResult.items : []);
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
      mediaTypes: ['images'],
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
                    {assetBusy === slot.key ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>Upload image</Text>}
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
      )}
    </View>
  );
}
