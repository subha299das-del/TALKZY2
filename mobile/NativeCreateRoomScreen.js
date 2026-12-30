import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Image } from 'react-native';

export default function NativeCreateRoomScreen({
  roomName, roomDescription, roomType, roomPassword, roomDpUri,
  saving, roomDpUploading, onNameChange, onDescriptionChange,
  onChooseDp, onPassword, onTypeChange, onCreate, onCancel
}) {
  const locked = roomType === 'locked';
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#090D18' }} contentContainerStyle={{ padding: 16, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View style={{ backgroundColor: '#141B2B', borderWidth: 1, borderColor: '#28344B', borderRadius: 18, padding: 16 }}>
        <Text style={{ color: '#F4F5FF', fontSize: 21, fontWeight: '900' }}>Create your room</Text>
        <Text style={{ color: '#9BA8BD', fontSize: 12, marginTop: 5, marginBottom: 18 }}>Set up your own TALKZY space</Text>
        <TouchableOpacity onPress={onChooseDp} style={{ alignSelf: 'center', alignItems: 'center', marginBottom: 18 }}>
          <View style={{ width: 104, height: 104, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#7C5CFC', backgroundColor: '#202A40', alignItems: 'center', justifyContent: 'center' }}>
            {roomDpUri ? <Image source={{ uri: roomDpUri }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ color: '#FFFFFF', fontSize: 34 }}>＋</Text>}
          </View>
          <Text style={{ color: '#D7CBFF', fontSize: 12, fontWeight: '800', marginTop: 8 }}>{roomDpUploading ? 'Uploading picture…' : 'Choose room picture'}</Text>
        </TouchableOpacity>
        <Text style={{ color: '#CBD4E4', fontSize: 12, fontWeight: '800', marginBottom: 7 }}>ROOM NAME</Text>
        <TextInput value={roomName} onChangeText={onNameChange} maxLength={40} placeholder="Enter room name" placeholderTextColor="#8390A5" style={{ borderWidth: 1, borderColor: '#34415B', borderRadius: 11, backgroundColor: '#0E1523', color: '#FFFFFF', padding: 13, marginBottom: 14 }} />
        <Text style={{ color: '#CBD4E4', fontSize: 12, fontWeight: '800', marginBottom: 7 }}>ROOM ANNOUNCEMENT</Text>
        <TextInput value={roomDescription} onChangeText={onDescriptionChange} maxLength={500} multiline textAlignVertical="top" placeholder="Write your room announcement" placeholderTextColor="#8390A5" style={{ minHeight: 96, borderWidth: 1, borderColor: '#34415B', borderRadius: 11, backgroundColor: '#0E1523', color: '#FFFFFF', padding: 13, marginBottom: 14 }} />
        <Text style={{ color: '#CBD4E4', fontSize: 12, fontWeight: '800', marginBottom: 8 }}>ROOM ACCESS</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[{ value: 'public', label: 'UNLOCKED' }, { value: 'locked', label: 'PASSWORD LOCK' }].map(item => <TouchableOpacity key={item.value} onPress={() => onTypeChange?.(item.value)} style={{ flex: 1, padding: 12, borderRadius: 11, alignItems: 'center', backgroundColor: roomType === item.value ? '#5A43BD' : '#202A40', borderWidth: 1, borderColor: roomType === item.value ? '#C0ADFF' : '#39465E' }}><Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>{item.label}</Text></TouchableOpacity>)}
        </View>
        {locked && <>
          <Text style={{ color: '#CBD4E4', fontSize: 12, fontWeight: '800', marginTop: 14, marginBottom: 7 }}>ROOM PASSWORD</Text>
          <TextInput value={roomPassword} onChangeText={value => onPassword?.(value)} secureTextEntry maxLength={64} placeholder="At least 4 characters" placeholderTextColor="#8390A5" style={{ borderWidth: 1, borderColor: '#34415B', borderRadius: 11, backgroundColor: '#0E1523', color: '#FFFFFF', padding: 13 }} />
          <Text style={{ color: '#9BA8BD', fontSize: 11, marginTop: 8 }}>Only people with the password can enter as a visitor or member.</Text>
        </>}
        <View style={{ flexDirection: 'row', gap: 9, marginTop: 18 }}>
          <TouchableOpacity onPress={onCancel} disabled={saving} style={{ flex: 1, padding: 13, borderRadius: 11, alignItems: 'center', backgroundColor: '#202A40', borderWidth: 1, borderColor: '#39465E' }}><Text style={{ color: '#E4E9F4', fontWeight: '900' }}>Cancel</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => onCreate?.({ roomType, roomName: roomName || '', roomDescription: roomDescription || '', roomPassword: roomPassword || '' })} disabled={saving || roomDpUploading} style={{ flex: 1, padding: 13, borderRadius: 11, alignItems: 'center', backgroundColor: '#7C5CFC', opacity: saving || roomDpUploading ? 0.6 : 1 }}>
            {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>Create Room</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}
