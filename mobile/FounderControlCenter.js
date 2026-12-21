import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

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

export default function FounderControlCenter({ api, onBack }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api('/api/founder/control');
      setSettings(result.settings || {});
    } catch (error) {
      Alert.alert('Founder access', error.message || 'Could not load Founder settings.');
      onBack?.();
    } finally {
      setLoading(false);
    }
  }, [api, onBack]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true);
    try {
      const result = await api('/api/founder/control', {
        method: 'PUT',
        body: JSON.stringify(settings || {})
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
          <Text style={{ color: palette.text, fontSize: 16, fontWeight: '900', marginBottom: 5 }}>Live app settings</Text>
          <Text style={{ color: palette.muted, fontSize: 12, marginBottom: 14 }}>These values are stored in Neon and read by the app through the API.</Text>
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
          <Text style={{ color: '#7E8AA8', fontSize: 11, lineHeight: 17, marginTop: 14 }}>This first control module manages app identity, home banner copy, logo URL and theme colours. Native layouts, new features and bundled assets still require an APK update.</Text>
        </ScrollView>
      )}
    </View>
  );
}
