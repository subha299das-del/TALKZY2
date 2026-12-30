import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

const SETS = {
  mine: [
    { label: 'Created', value: 'Created' },
    { label: 'Recent', value: 'Recent' },
    { label: 'Joined', value: 'Joined' },
    { label: 'Followed', value: 'Follow' }
  ],
  popular: [
    { label: 'Hot', value: 'Hot' },
    { label: 'New', value: 'New' }
  ]
};

export default function NativeRoomListTabs({ mode = 'mine', activeTab = 'Recent', onChange }) {
  const items = SETS[mode] || SETS.mine;
  const popular = mode === 'popular';
  return (
    <View style={{
      height: popular ? 34 : 42,
      flexDirection: 'row',
      alignItems: 'stretch',
      justifyContent: popular ? 'flex-start' : 'space-around',
      gap: popular ? 24 : 0,
      paddingHorizontal: popular ? 2 : 0,
      backgroundColor: '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: '#E7E9EC'
    }}>
      {items.map(item => {
        const selected = item.value === activeTab;
        return (
          <TouchableOpacity
            key={item.value}
            activeOpacity={0.78}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange?.(item.value)}
            style={{
              minWidth: popular ? 42 : 0,
              flex: popular ? 0 : 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: popular ? 0 : 4,
              position: 'relative'
            }}
          >
            <Text style={{
              color: selected ? '#252A30' : '#929AA2',
              fontSize: popular ? 16 : selected ? 12 : 11,
              fontWeight: selected ? '900' : '600'
            }}>{item.label}</Text>
            {selected && <View style={{
              position: 'absolute',
              bottom: 0,
              left: popular ? 0 : '50%',
              marginLeft: popular ? 0 : -11,
              width: popular ? '100%' : 22,
              height: popular ? 3 : 2,
              borderRadius: 3,
              backgroundColor: '#20B99A'
            }} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
