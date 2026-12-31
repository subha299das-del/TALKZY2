import React from 'react';
import { View, Text, TouchableOpacity, Pressable, StyleSheet } from 'react-native';

export default function HtmlRoomMicControlPopup({
  seat,
  ownSeat = false,
  occupiedByOther = false,
  occupantName = '',
  seatClosed = false,
  micClosed = false,
  onAction
}) {
  const send = action => {
    if (typeof onAction === 'function') onAction(action);
  };

  const Action = ({ action, icon, title, detail, tone = 'gold', state, disabled = false }) => {
    const palette = tone === 'red'
      ? { bg: '#351A22', border: '#E46B79', iconBg: '#51232D', icon: '#FF9AA5', detail: '#F0A7B0' }
      : tone === 'teal'
        ? { bg: '#142B3B', border: '#43DCC5', iconBg: '#1A4051', icon: '#F7D98B', detail: '#A6E8F1' }
        : { bg: '#211A10', border: '#A9874A', iconBg: '#342818', icon: '#E8C982', detail: '#D9C18F' };

    return (
      <TouchableOpacity
        accessibilityRole="button"
        activeOpacity={0.72}
        disabled={disabled}
        onPress={() => send(action)}
        style={[styles.action, { backgroundColor: palette.bg, borderColor: palette.border, opacity: disabled ? 0.45 : 1 }]}
      >
        <View style={[styles.symbol, { backgroundColor: palette.iconBg }]}>
          <Text style={{ color: palette.icon, fontSize: 23, fontWeight: '900' }}>{icon}</Text>
        </View>
        <View style={styles.copy}>
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={[styles.detail, { color: palette.detail }]}>{detail}</Text>
        </View>
        {state ? <Text style={[styles.state, tone === 'teal' && { color: '#43DCC5', backgroundColor: '#1A4051' }]}>{state}</Text> : null}
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.shade}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close microphone controls" onPress={() => send('CLOSE_POPUP')} style={StyleSheet.absoluteFill} />
      <View style={styles.panel}>
        <View style={styles.head}>
          <Text style={styles.heading}>MIC CONTROL <Text style={styles.seat}>· {seat}</Text></Text>
          <Text style={styles.subtitle}>Room owner / admin controls</Text>
          {occupiedByOther && occupantName ? <Text style={styles.occupant}>Occupied by {occupantName}</Text> : null}
        </View>

        {!occupiedByOther ? (
          <Action
            action={ownSeat ? 'LEAVE_MIC' : 'JOIN_MIC'}
            icon="♬"
            title={ownSeat ? 'Leave the mic' : 'Take the mic'}
            detail={ownSeat ? 'Leave your current microphone seat' : 'Join this microphone seat'}
            tone="gold"
          />
        ) : null}

        {occupiedByOther ? (
          <Action action="REMOVE_USER" icon="↘" title="Remove user from mic" detail="Unseat them without removing them from the room" tone="red" />
        ) : null}

        {!occupiedByOther ? (
          <>
            <Action
              action={seatClosed ? 'OPEN_SEAT' : 'CLOSE_SEAT'}
              icon={seatClosed ? '↗' : '▣'}
              title={seatClosed ? 'Open seat' : 'Close seat'}
              detail={seatClosed ? 'Allow anyone to sit again' : 'Block others from joining this seat'}
              state={seatClosed ? 'CLOSED' : 'OPEN'}
              tone="gold"
            />
            <Action
              action={micClosed ? 'UNMUTE_MIC' : 'MUTE_MIC'}
              icon={micClosed ? '↗' : '♩'}
              title={micClosed ? 'Open mic' : 'Close mic'}
              detail={micClosed ? 'Allow the seated user to unmute' : 'Force mute this microphone'}
              state={micClosed ? 'MUTED' : 'OPEN'}
              tone="teal"
            />
          </>
        ) : null}

        <TouchableOpacity accessibilityRole="button" activeOpacity={0.7} onPress={() => send('CLOSE_POPUP')} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(3,5,14,0.78)' },
  panel: { width: '100%', maxWidth: 480, maxHeight: '92%', backgroundColor: '#15110D', borderWidth: 1, borderColor: '#A9874A', borderRadius: 24, padding: 18, elevation: 18, shadowColor: '#000', shadowOpacity: 0.48, shadowRadius: 22, shadowOffset: { width: 0, height: 10 } },
  head: { alignItems: 'center', marginBottom: 16 },
  heading: { color: '#F5F6FF', fontSize: 18, fontWeight: '900', letterSpacing: 1 },
  seat: { color: '#E8C982' },
  subtitle: { color: '#9CA9C9', fontSize: 11, marginTop: 5 },
  occupant: { color: '#F0A7B0', fontSize: 11, marginTop: 7, fontWeight: '700' },
  action: { width: '100%', minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 11, marginBottom: 9, borderRadius: 15, borderWidth: 1 },
  symbol: { width: 42, height: 42, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  copy: { flex: 1, minWidth: 0 },
  actionTitle: { color: '#F5F6FF', fontSize: 14, fontWeight: '900' },
  detail: { fontSize: 11, lineHeight: 15, marginTop: 4 },
  state: { color: '#E8C982', fontSize: 9, fontWeight: '900', letterSpacing: 0.5, paddingVertical: 5, paddingHorizontal: 7, borderRadius: 8, backgroundColor: '#342818' },
  chevron: { color: '#9CA9C9', fontSize: 22 },
  cancel: { width: '100%', paddingVertical: 13, alignItems: 'center' },
  cancelText: { color: '#9CA9C9', fontSize: 13, fontWeight: '800' }
});
