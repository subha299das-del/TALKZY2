import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';

export default function NativeRoomBrowsePage({
  title,
  loading = false,
  hasRooms = false,
  emptyTitle = 'No rooms yet',
  emptyDescription = 'Public rooms will appear here.',
  onBack,
  onRefresh,
  showRefresh = true,
  children
}) {
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <View style={{
        minHeight: 58,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 2
      }}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={{
            width: 38, height: 38, borderRadius: 12,
            borderWidth: 1, borderColor: '#D9BF7A55',
            backgroundColor: '#202A3D',
            alignItems: 'center', justifyContent: 'center'
          }}
        >
          <Text style={{ color: '#F5D98E', fontSize: 27, lineHeight: 31 }}>‹</Text>
        </TouchableOpacity>
        <Text numberOfLines={1} style={{
          flex: 1, color: '#F7F4EE', fontSize: 19, fontWeight: '900'
        }}>{title || 'Rooms'}</Text>
        {showRefresh && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onRefresh}
            accessibilityRole="button"
            accessibilityLabel="Refresh rooms"
            style={{
              height: 34, paddingHorizontal: 12,
              borderWidth: 1, borderColor: '#D5B66B',
              borderRadius: 18, backgroundColor: '#E8C77C',
              alignItems: 'center', justifyContent: 'center'
            }}
          >
            <Text style={{ color: '#392811', fontSize: 10, fontWeight: '900' }}>↻ REFRESH</Text>
          </TouchableOpacity>
        )}
      </View>
      {loading ? (
        <View style={{
          minHeight: 94, marginTop: 8, marginBottom: 12,
          borderWidth: 1, borderColor: '#FFFFFF14',
          borderRadius: 15, backgroundColor: '#172236',
          alignItems: 'center', justifyContent: 'center'
        }}>
          <ActivityIndicator color="#F4D68A" size="small" />
          <Text style={{ color: '#AEB8C6', fontSize: 10, marginTop: 8 }}>Loading rooms…</Text>
        </View>
      ) : !hasRooms ? (
        <View style={{
          minHeight: 94, marginTop: 8, marginBottom: 12, padding: 17,
          borderWidth: 1, borderColor: '#FFFFFF14',
          borderRadius: 15, backgroundColor: '#172236',
          alignItems: 'center', justifyContent: 'center'
        }}>
          <Text style={{ color: '#F7E7BD', fontSize: 13, fontWeight: '800', textAlign: 'center' }}>{emptyTitle}</Text>
          <Text style={{ color: '#AEB8C6', fontSize: 10, lineHeight: 15, marginTop: 6, textAlign: 'center' }}>{emptyDescription}</Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}
