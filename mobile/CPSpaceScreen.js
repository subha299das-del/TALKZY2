import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, TextInput, Modal,
  ActivityIndicator, Alert, Image, StyleSheet
} from 'react-native';
import { WebView } from 'react-native-webview';

const PINK = '#F45AB5';
const levels = [
  { n: 1, name: 'Love CP', title: 'LV.1 Love CP', medal: '💗', rewards: ['CP space','CP medal','CP Certificate'] },
  { n: 2, name: 'Sweet CP', title: 'LV.2 Sweet CP', medal: '🥈', rewards: ['CP space','CP medal','CP Certificate','CP headwear'] },
  { n: 3, name: 'Sincere CP', title: 'LV.3 Sincere CP', medal: '🥇', rewards: ['CP space','CP medal','CP Certificate','CP headwear','1v1 chat','Mic effect'] },
  { n: 4, name: 'Torrid CP', title: 'LV.4 Torrid CP', medal: '🏆', rewards: ['CP space','CP medal','CP Certificate','CP headwear','1v1 chat','Mic effect','Room chat','CP background'] },
  { n: 5, name: 'Honor CP', title: 'LV.5 Honor CP', medal: '👑', rewards: ['CP space','CP medal','CP Certificate','CP headwear','1v1 chat','Mic effect','Room chat','CP background','Enter room'] },
  { n: 6, name: 'Peerless CP', title: 'LV.6 Peerless CP', medal: '💎', rewards: ['CP space','CP medal','CP Certificate','CP headwear','1v1 chat','Mic effect','Room chat','CP background','Enter room','Adjacent seat dynamic effect'] }
];
const levelAnimationHtml = (level) => {
  const scenes = {
    1: { theme:'one', symbol:'💗', side:['💕','💞','💖','♥'], title:'LOVE CP' },
    2: { theme:'two', symbol:'🦋', side:['🌸','🌷','🌺','✨'], title:'SWEET CP' },
    3: { theme:'three', symbol:'🌟', side:['✦','✨','⭐','✧'], title:'SINCERE CP' },
    4: { theme:'four', symbol:'🔥', side:['❤️‍🔥','💓','🔥','✦'], title:'TORRID CP' },
    5: { theme:'five', symbol:'👑', side:['💎','✨','♛','💫'], title:'HONOR CP' },
    6: { theme:'six', symbol:'💠', side:['💎','✧','❖','✨'], title:'PEERLESS CP' }
  };
  const item = scenes[level] || scenes[1];
  const css = '<style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden}.stage{height:100%;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 50%,var(--hi),var(--mid) 58%,var(--low))}.stage:before,.stage:after{content:"";position:absolute;width:190px;height:110px;border:2px solid var(--line);border-radius:50%;animation:orbit 7s linear infinite;box-shadow:0 0 20px var(--glow)}.stage:after{width:145px;height:78px;animation-duration:5s;animation-direction:reverse}.halo{position:absolute;width:95px;height:95px;border-radius:50%;background:var(--glow);filter:blur(22px);animation:halo 2.6s ease-in-out infinite}.symbol{position:relative;z-index:2;font-size:67px;filter:drop-shadow(0 5px 9px var(--shadow));animation:hero 2.3s ease-in-out infinite}.label{position:absolute;z-index:3;bottom:8px;letter-spacing:4px;font:900 10px Arial;color:var(--text)}.particle{position:absolute;z-index:1;font-size:22px;animation:drift 4s ease-in-out infinite;filter:drop-shadow(0 2px 5px var(--shadow))}.p0{left:10%;top:18%}.p1{right:12%;top:14%;animation-delay:-1s}.p2{left:16%;bottom:18%;animation-delay:-2s}.p3{right:16%;bottom:20%;animation-delay:-3s}.one{--hi:#fff8fc;--mid:#ffd2e9;--low:#ed78b8;--line:#fff;--glow:#ffadd8;--shadow:#df4f9b;--text:#a52e6c}.two{--hi:#fffdf5;--mid:#fce8b9;--low:#eaa9c7;--line:#fff6d9;--glow:#ffe7a6;--shadow:#c78b65;--text:#9c5c67}.three{--hi:#fffde8;--mid:#ffe58a;--low:#dba54b;--line:#fff6c6;--glow:#ffe36d;--shadow:#bd842a;--text:#81521b}.four{--hi:#fff0f5;--mid:#ff9fbe;--low:#d94b83;--line:#ffe2ef;--glow:#ff7eae;--shadow:#a92d65;--text:#fff}.five{--hi:#fffbe5;--mid:#f4d16d;--low:#c48a3e;--line:#fff1b2;--glow:#ffe58b;--shadow:#94601f;--text:#754313}.six{--hi:#f3ffff;--mid:#a9e8ef;--low:#8577d6;--line:#e6ffff;--glow:#b9f5ff;--shadow:#6657ba}.two .symbol{animation:butterfly 3s ease-in-out infinite}.three .symbol{animation:star 3s ease-in-out infinite}.four .symbol{animation:flame 1.8s ease-in-out infinite}.five .symbol{animation:royal 3s ease-in-out infinite}.six .symbol{animation:prism 4s ease-in-out infinite}@keyframes hero{0%,100%{transform:scale(.92) translateY(2px)}50%{transform:scale(1.12) translateY(-8px)}}@keyframes butterfly{0%,100%{transform:translateY(3px) rotate(-8deg) scale(.95)}50%{transform:translateY(-10px) rotate(8deg) scale(1.1)}}@keyframes star{0%,100%{transform:rotate(-12deg) scale(.9)}50%{transform:rotate(12deg) scale(1.18)}}@keyframes flame{0%,100%{transform:scale(.95) skewX(-3deg)}50%{transform:scale(1.12) skewX(3deg) translateY(-5px)}}@keyframes royal{0%,100%{transform:translateY(2px) rotate(-5deg)}50%{transform:translateY(-8px) rotate(5deg) scale(1.12)}}@keyframes prism{0%,100%{transform:rotateY(0) scale(.95)}50%{transform:rotateY(22deg) scale(1.12)}}@keyframes orbit{to{transform:rotate(342deg)}}@keyframes halo{50%{transform:scale(1.45);opacity:.65}}@keyframes drift{0%,100%{transform:translateY(0) rotate(-12deg);opacity:.65}50%{transform:translateY(-17px) rotate(12deg);opacity:1}}</style>';
  return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">'+css+'</head><body><div class="stage '+item.theme+'"><div class="halo"></div><span class="particle p0">'+item.side[0]+'</span><span class="particle p1">'+item.side[1]+'</span><span class="particle p2">'+item.side[2]+'</span><span class="particle p3">'+item.side[3]+'</span><div class="symbol">'+item.symbol+'</div><div class="label">'+item.title+'</div></div></body></html>';
};

const animationHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}
.scene{height:100%;position:relative;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 44%,#fffaff 0%,#ffe7f7 35%,#ffc5e6 68%,#f69bd0 100%);overflow:hidden}.scene:before{content:'';position:absolute;inset:8% 5% 7%;border:2px solid rgba(255,255,255,.55);border-radius:48% 48% 18% 18%;box-shadow:0 0 28px rgba(255,255,255,.75),inset 0 0 24px rgba(255,255,255,.45)}.scene:after{content:'';position:absolute;left:8%;right:8%;bottom:0;height:22%;border-radius:50% 50% 0 0;background:linear-gradient(180deg,rgba(255,255,255,.7),rgba(244,91,178,.28));border-top:2px solid rgba(255,255,255,.9);box-shadow:0 -5px 20px rgba(255,255,255,.6)}
.heart{position:absolute;font-size:34px;animation:float 4s ease-in-out infinite;filter:drop-shadow(0 4px 5px #f58ac5)}
.h1{left:8%;top:12%;animation-delay:-1s}.h2{right:8%;top:18%;font-size:25px;animation-delay:-2s}.h3{left:18%;bottom:12%;font-size:22px;animation-delay:-3s}.h4{right:18%;bottom:8%;font-size:30px;animation-delay:-.5s}
.main{position:relative;z-index:2;font-size:88px;line-height:1;animation:pulse 2.4s ease-in-out infinite;filter:drop-shadow(0 7px 8px #e778b6)}
.crown{position:absolute;top:5%;font-size:32px;animation:shine 2s ease-in-out infinite}
.spark{position:absolute;color:#fff;font-size:17px;animation:twinkle 1.8s ease-in-out infinite}
.s1{left:30%;top:22%}.s2{right:28%;top:28%;animation-delay:.7s}.s3{left:45%;bottom:14%;animation-delay:1.2s}
@keyframes float{0%,100%{transform:translateY(0) rotate(-8deg)}50%{transform:translateY(-13px) rotate(8deg)}}
@keyframes pulse{0%,100%{transform:scale(.96)}50%{transform:scale(1.06)}}
@keyframes shine{0%,100%{transform:scale(1);opacity:.8}50%{transform:scale(1.15);opacity:1}}
@keyframes twinkle{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.3)}}
</style></head><body><div class="scene"><span class="crown">👑</span><span class="heart h1">💗</span><span class="heart h2">💕</span><span class="heart h3">💞</span><span class="heart h4">💖</span><span class="main">💝</span><span class="spark s1">✦</span><span class="spark s2">✧</span><span class="spark s3">✦</span></div></body></html>`;

export default function CPSpaceScreen({ onClose, api, profile, userId }) {
  const [page, setPage] = useState('home');
  const [showIntro, setShowIntro] = useState(false);
  const [showPrivileges, setShowPrivileges] = useState(false);
  const [level, setLevel] = useState(1);
  const [relationship, setRelationship] = useState(null);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [rings, setRings] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [selectedRing, setSelectedRing] = useState(null);
  const [ringCategory, setRingCategory] = useState('CP Ring');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const currentLevel = levels[Math.max(0, Math.min(5, level - 1))];
  const displayName = profile?.display_name || 'Me';

  useEffect(() => {
    let live = true;
    (async () => {
      setLoading(true);
      try {
        const [rel, ringData] = await Promise.all([
          api('/api/cp/relationship'),
          api('/api/cp/rings')
        ]);
        if (!live) return;
        setRelationship(rel?.relationship || null);
        setIncomingRequests(Array.isArray(rel?.incoming_requests) ? rel.incoming_requests : []);
        setOutgoingRequests(Array.isArray(rel?.outgoing_requests) ? rel.outgoing_requests : []);
        setLevel(Math.max(1, Number(rel?.relationship?.level || rel?.level || 1)));
        setRings(Array.isArray(ringData?.rings) ? ringData.rings : []);
      } catch (e) {
        // The screen remains usable for browsing even if the CP service is not yet configured.
      } finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, [api]);

  const openContacts = async () => {
    setPage('contacts'); setQuery(''); setSelectedContact(null);
    setLoading(true);
    try {
      const result = await api('/api/cp/contacts');
      setContacts(Array.isArray(result?.contacts) ? result.contacts : []);
    } catch (e) {
      setContacts([]);
      Alert.alert('Contacts unavailable', e?.message || 'Could not load your contacts.');
    } finally { setLoading(false); }
  };

  const filteredContacts = useMemo(() => contacts.filter(c =>
    String(c.display_name || c.name || '').toLowerCase().includes(query.toLowerCase()) ||
    String(c.talkzy_id || c.id || '').includes(query)
  ), [contacts, query]);

  const bindPartner = async () => {
    if (!selectedContact) return Alert.alert('Select a user', 'Choose a contact first.');
    if (!selectedRing) return Alert.alert('Select a ring', 'Choose a ring before sending a CP request.');
    setBusy(true);
    try {
      const result = await api('/api/cp/requests', {
        method: 'POST',
        body: JSON.stringify({ partner_id: selectedContact.user_id || selectedContact.id, ring_id: selectedRing.id })
      });
      Alert.alert('Request sent', result?.message || 'Your CP request has been sent.');
      setPage('home');
      setSelectedContact(null);
      setSelectedRing(null);
      const refreshed = await api('/api/cp/relationship');
      setIncomingRequests(refreshed?.incoming_requests || []);
      setOutgoingRequests(refreshed?.outgoing_requests || []);
    } catch (e) { Alert.alert('Unable to send request', e?.message || 'The CP request could not be sent.'); }
    finally { setBusy(false); }
  };



  const unbindCP = () => Alert.alert('Unbind CP', 'This relationship cannot be restored. CP value and shared privileges will be cleared.', [
    { text: 'Keep relationship', style: 'cancel' },
    { text: 'Unbind', style: 'destructive', onPress: async () => {
      setBusy(true);
      try {
        await api('/api/cp/unbind', { method: 'POST', body: JSON.stringify({}) });
        setRelationship(null);
        Alert.alert('CP unbound', 'The CP relationship has ended.');
      } catch (e) { Alert.alert('Unable to unbind', e?.message || 'Please try again.'); }
      finally { setBusy(false); }
    }}
  ]);

  const respondToRequest = async (requestId, accept) => {
    setBusy(true);
    try {
      await api('/api/cp/requests/' + requestId + '/respond', {
        method: 'POST', body: JSON.stringify({ accept })
      });
      const refreshed = await api('/api/cp/relationship');
      setRelationship(refreshed?.relationship || null);
      setIncomingRequests(refreshed?.incoming_requests || []);
      setOutgoingRequests(refreshed?.outgoing_requests || []);
      setLevel(Math.max(1, Number(refreshed?.relationship?.level || 1)));
      Alert.alert(accept ? 'CP bound' : 'Request declined', accept ? 'Your CP relationship is now active.' : 'The invitation was declined.');
    } catch (e) { Alert.alert('Unable to respond', e?.message || 'Please try again.'); }
    finally { setBusy(false); }
  };

  const chooseRing = (ring) => {
    setSelectedRing(ring);
    setPage('bind');
  };

  const header = (title, back = () => setPage('home')) => (
    <View style={s.header}>
      <TouchableOpacity onPress={back} style={s.back}><Text style={s.backText}>‹</Text></TouchableOpacity>
      <Text style={s.headerTitle}>{title}</Text>
      <TouchableOpacity onPress={() => setShowIntro(true)}><Text style={s.help}>ⓘ</Text></TouchableOpacity>
    </View>
  );

  const pinkButton = (label, onPress, disabled = false) => (
    <TouchableOpacity disabled={disabled} onPress={onPress} style={[s.button, disabled && { opacity: .55 }]}>
      <Text style={s.buttonText}>{label}</Text>
    </TouchableOpacity>
  );

  const renderLevel = () => (
    <View style={s.levelCard}>
      <Text style={s.sectionTitle}>CP level</Text>
      <View style={s.levelAnimationFrame}><WebView originWhitelist={['*']} source={{ html: levelAnimationHtml(currentLevel.n) }} style={s.levelAnimation} scrollEnabled={false} javaScriptEnabled /><TouchableOpacity onPress={() => setLevel(v => Math.max(1, v - 1))} style={s.levelPrev}><Text style={s.levelArrow}>‹</Text></TouchableOpacity><TouchableOpacity onPress={() => setLevel(v => Math.min(6, v + 1))} style={s.levelNext}><Text style={s.levelArrow}>›</Text></TouchableOpacity></View>
      <View style={s.levelHero}>
        <TouchableOpacity onPress={() => setLevel(v => Math.max(1, v - 1))}><Text style={s.arrow}>‹</Text></TouchableOpacity>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={s.levelMedal}>{currentLevel.medal}</Text>
          <Text style={s.levelTitle}>{currentLevel.title}</Text>
        </View>
        <TouchableOpacity onPress={() => setLevel(v => Math.min(6, v + 1))}><Text style={s.arrow}>›</Text></TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => setShowPrivileges(true)} style={s.privilegeLink}><Text style={s.privilegeText}>〈  CP privileges  〉</Text></TouchableOpacity>
      <View style={s.rewardGrid}>
        {currentLevel.rewards.map((item, i) => (
          <View key={item} style={s.rewardItem}>
            <View style={s.rewardIcon}><Text style={{ fontSize: 24 }}>{['💗','🏅','📜','👑','💬','🎙️','🏠','🌸','🚪','✨'][i]}</Text></View>
            <Text numberOfLines={2} style={s.rewardLabel}>{item}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  if (page === 'contacts') return (
    <View style={s.screen}>{header('Contacts')}
      <View style={s.search}><Text style={{ color: '#B6A0B0' }}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="Search username/ID" placeholderTextColor="#B9AAB4" style={s.searchInput}/></View>
      {loading ? <ActivityIndicator color={PINK} style={{ marginTop: 30 }}/> :
        <ScrollView>{filteredContacts.map((c, i) => (
          <TouchableOpacity key={c.user_id || c.id || i} onPress={() => { setSelectedContact(c); setPage('bind'); }} style={s.contactRow}>
            {c.avatar_url ? <Image source={{ uri: c.avatar_url }} style={s.avatar}/> : <View style={s.avatar}><Text>👤</Text></View>}
            <View style={{ flex: 1 }}><Text style={s.contactName}>{c.display_name || c.name || 'TALKZY User'}</Text><Text style={s.contactId}>ID: {c.talkzy_id || '—'}</Text></View>
            <Text style={{ color: PINK, fontWeight: '800' }}>Select ›</Text>
          </TouchableOpacity>
        ))}{!filteredContacts.length && <Text style={s.empty}>No contacts found.</Text>}</ScrollView>}
    </View>
  );

  if (page === 'bind') return (
    <View style={s.screen}>{header('Bind CP', () => setPage('contacts'))}
      <View style={s.bindCard}>
        <Text style={s.bindHeart}>💞</Text>
        <Text style={s.sectionTitle}>Choose your CP partner</Text>
        {selectedContact ? <View style={s.contactSelected}>
          {selectedContact.avatar_url ? <Image source={{ uri: selectedContact.avatar_url }} style={s.avatar}/> : <View style={s.avatar}><Text>👤</Text></View>}
          <Text style={s.contactName}>{selectedContact.display_name || selectedContact.name || 'TALKZY User'}</Text>
          <Text style={s.contactId}>ID: {selectedContact.talkzy_id || '—'}</Text>
        </View> : <View style={s.contactSelected}><Text style={s.empty}>Select a contact to continue.</Text>{pinkButton('Choose partner', openContacts)}</View>}
        <Text style={s.sectionTitle}>Selected ring</Text>
        <TouchableOpacity onPress={() => setPage('rings')} style={s.ringPreviewButton}><Text style={s.ringPreview}>{selectedRing?.icon || '💍'} {selectedRing?.name || 'Choose a ring'}  ›</Text></TouchableOpacity>
        {pinkButton(busy ? 'SENDING…' : 'Send CP request', bindPartner, busy || !selectedContact || !selectedRing)}
      </View>
    </View>
  );

  if (page === 'rings') return (
    <View style={s.screen}>{header('Ring Gallery')}
      <View style={s.storeTabs}>
        {['Card','CP Ring'].map(tab => <TouchableOpacity key={tab} onPress={() => setRingCategory(tab)} style={[s.storeTab, ringCategory===tab && s.storeTabActive]}><Text style={[s.storeTabText,ringCategory===tab&&s.storeTabTextActive]}>{tab}</Text></TouchableOpacity>)}
      </View>
      <ScrollView contentContainerStyle={s.ringGrid}>
        {(rings.length ? rings : [
          { id: 'rose', name: 'Angel Cat Ring', icon: '🌸', price: 80000 },
          { id: 'heart', name: 'Ocean Ring', icon: '💍', price: 30000 },
          { id: 'diamond', name: 'Lucky Ring', icon: '💎', price: 30000 },
          { id: 'crown', name: 'Sweet Dream', icon: '💗', price: 80000 },
          { id: 'power', name: 'Power Ring', icon: '💖', price: 30000 },
          { id: 'wing', name: 'Angel Wings Ring', icon: '🪽', price: 50000 }
        ]).map(r => (
          <TouchableOpacity key={r.id} onPress={() => chooseRing(r)} style={[s.ringTile, selectedRing?.id === r.id && s.ringSelected]}>
            <Text style={s.ringIcon}>{r.icon || '💍'}</Text><Text style={s.rewardLabel}>{r.name}</Text>
            <Text style={s.ringPrice}>{Number(r.price || 0) ? Number(r.price).toLocaleString('en-IN') + ' coins' : 'Free'}</Text>
            <Text style={s.ringDetails}>Details  ›</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={s.screen}>
      {page === 'home' ? <View style={s.header}>
        <TouchableOpacity onPress={onClose} style={s.back}><Text style={s.backText}>‹</Text></TouchableOpacity>
        <Text style={s.headerTitle}>CP space</Text>
        <TouchableOpacity onPress={() => setShowIntro(true)}><Text style={s.help}>•••</Text></TouchableOpacity>
      </View> : header('CP space')}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={s.hero}>
          <WebView originWhitelist={['*']} source={{ html: animationHtml }} style={s.animation} scrollEnabled={false} javaScriptEnabled={true} />
          <View style={s.profilePair}>
            <View style={s.person}>
              {profile?.avatar_url ? <Image source={{ uri: profile.avatar_url }} style={s.avatarLarge}/> : <Text style={s.avatarEmoji}>👤</Text>}
              <Text style={s.personName}>{displayName}</Text>
            </View>
            <Text style={s.question}>?</Text>
            <View style={s.person}>
              {relationship?.partner?.avatar_url ? <Image source={{ uri: relationship.partner.avatar_url }} style={s.avatarLarge}/> : <Text style={s.avatarEmoji}>?</Text>}
              <Text style={s.personName}>{relationship?.partner?.display_name || 'Bind CP'}</Text>
            </View>
          </View>
          <View style={s.pills}>
            <TouchableOpacity onPress={() => setPage('rings')} style={s.pill}><Text style={s.pillText}>💍 Ring Gallery</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setShowPrivileges(true)} style={s.pill}><Text style={s.pillText}>👑 Level privileges</Text></TouchableOpacity>
          </View>
          {!relationship?.partner && <View style={s.bindStage}>{pinkButton('Bind now', openContacts)}<Text style={s.stageHint}>Please bind CP first</Text></View>}
        </View>
        {incomingRequests.length > 0 && <View style={s.inviteCard}>
          <Text style={s.inviteTitle}>CP invitations</Text>
          {incomingRequests.map(request => <View key={request.id} style={s.requestRow}>
            <Text style={s.requestName}>{request.display_name || 'TALKZY User'} wants to bind CP with you</Text>
            <View style={s.requestActions}>
              <TouchableOpacity disabled={busy} onPress={() => respondToRequest(request.id, true)} style={s.acceptButton}><Text style={s.requestActionText}>Accept</Text></TouchableOpacity>
              <TouchableOpacity disabled={busy} onPress={() => respondToRequest(request.id, false)} style={s.declineButton}><Text style={s.requestActionText}>Decline</Text></TouchableOpacity>
            </View>
          </View>)}
        </View>}
        {outgoingRequests.length > 0 && <View style={s.inviteCard}>
          <Text style={s.inviteTitle}>Waiting for response</Text>
          {outgoingRequests.map(request => <Text key={request.id} style={s.inviteCopy}>{request.display_name || 'TALKZY User'} • Invitation pending</Text>)}
        </View>}
        {relationship?.partner && <View style={s.inviteCard}>{pinkButton(busy ? 'PLEASE WAIT…' : 'Unbind CP', unbindCP, busy)}</View>}
        <View style={s.inviteCard}>
          <Text style={s.inviteTitle}>Invite friends  Bind CP to give rings to each other</Text>
          <Text style={s.inviteCopy}>Create a special CP relationship and unlock romantic privileges together.</Text>
          {pinkButton(relationship?.partner ? 'CP relationship active' : 'Bind now', relationship?.partner ? () => setShowIntro(true) : openContacts)}
        </View>
        {renderLevel()}
      </ScrollView>

      <Modal visible={showIntro} transparent animationType="fade" onRequestClose={() => setShowIntro(false)}>
        <View style={s.overlay}><View style={s.modalCard}>
          <Text style={s.modalTitle}>CP Introduction</Text>
          <ScrollView style={{ maxHeight: 390 }}>
            <Text style={s.modalText}>Level-exclusive gifts</Text>
            <Text style={s.modalText}>Each CP level has corresponding exclusive gifts and benefits. As CP level increases, tier-exclusive gifts are gradually unlocked. Gifts at each level can also unlock medals and collectibles that record relationship advancement.</Text>
            <Text style={s.modalText}>Max Level Celebration Event</Text>
            <Text style={s.modalText}>A CP pair receives one celebration opportunity on first reaching the maximum level. The celebration must be scheduled within 30 days after reaching maximum level.</Text>
            <Text style={s.modalText}>Celebration privileges</Text>
            <Text style={s.modalText}>During the celebration period, both CPs receive limited-time exclusive benefits, including celebration outfits and decorations, exclusive gifts, a 1.1× intimacy bonus and a commemorative ring. CP relationships cannot be dissolved during the celebration period. Cancelling an official room reservation for personal reasons incurs a 100K coin fee. SVIP and celebration intimacy bonuses are either/or, not cumulative.</Text>
            <Text style={s.modalText}>30 Day Rank Retention Card</Text>
            <Text style={s.modalText}>After reaching the specified level, the system sends a retention card to both parties' backpacks. Using it keeps the CP level at the current level for 30 days after the current expiration date. The card is valid for 15 days from issue.</Text>
            <Text style={s.modalText}>How to bind the CP relationship</Text>
            <Text style={s.modalText}>Each user can bind only one CP. Invite a friend; when they agree, you immediately become CP. If they refuse, the coins spent initiating the invitation are returned. If there is no response within 24 hours, the invitation becomes invalid. The invitation can be cancelled before binding succeeds.</Text>
            <Text style={s.modalText}>Unbinding</Text>
            <Text style={s.modalText}>If the other party does not deal with the invitation within 24 hours, it is automatically unbound. Once a CP relationship is unbound, it cannot be restored; CP intimacy is cleared and shared CP titles, rings and privileges disappear.</Text>
            <Text style={s.modalText}>How to get CP value</Text>
            <Text style={s.modalText}>Send gifts or rings to your CP. Gift value of 2 coins equals 1 CP value. CP value is issued after the gift is sent, and both CP parties share the same CP value.</Text>
            <Text style={s.modalText}>CP level rules</Text>
            <Text style={s.modalText}>When the CP level expires, it is re-evaluated according to the current CP value. If the conditions are met, the original level remains; otherwise, the level is downgraded. Once unbound, all CP privileges obtained disappear and cannot be restored.</Text>
          </ScrollView>
          {pinkButton('OK', () => setShowIntro(false))}
        </View></View>
      </Modal>
      <Modal visible={showPrivileges} transparent animationType="fade" onRequestClose={() => setShowPrivileges(false)}>
        <View style={s.overlay}><View style={s.modalCard}>
          <Text style={s.modalTitle}>CP privileges</Text>
          <Text style={s.modalText}>{currentLevel.title}</Text>
          {currentLevel.rewards.map(x => <Text key={x} style={s.modalText}>♥  {x}</Text>)}
          {pinkButton('OK', () => setShowPrivileges(false))}
        </View></View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  screen:{flex:1,backgroundColor:'#FFEAF6'},
  header:{height:50,backgroundColor:'#FFF5FB',alignItems:'center',justifyContent:'center',flexDirection:'row',borderBottomWidth:1,borderBottomColor:'#F9C7E4'},
  back:{position:'absolute',left:12,padding:6},backText:{fontSize:28,color:'#4A263B',lineHeight:30},
  headerTitle:{fontSize:17,fontWeight:'800',color:'#402136'},help:{position:'absolute',right:15,fontSize:20,color:'#A43A79'},
  hero:{height:360,marginHorizontal:9,marginTop:5,borderRadius:14,overflow:'hidden',borderWidth:1,borderColor:'#F7A8D4'},
  animation:{position:'absolute',width:'100%',height:'100%',backgroundColor:'transparent'},
  profilePair:{position:'absolute',top:63,left:18,right:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  person:{alignItems:'center',width:90},avatarLarge:{width:52,height:52,borderRadius:26,borderWidth:2,borderColor:'#FFF'},avatarEmoji:{width:52,height:52,borderRadius:26,backgroundColor:'#F7C9E5',textAlign:'center',textAlignVertical:'center',fontSize:29,overflow:'hidden'},
  personName:{fontSize:11,fontWeight:'800',color:'#8E2D68',marginTop:4},question:{fontSize:26,color:'#C63C8C',fontWeight:'900',marginTop:-20},
  pills:{position:'absolute',bottom:63,left:8,right:8,flexDirection:'row',justifyContent:'space-around'},
  bindStage:{position:'absolute',bottom:8,left:0,right:0,alignItems:'center'},stageHint:{fontSize:10,color:'#B74787',fontWeight:'800',marginTop:3},
  pill:{backgroundColor:'#E948A6',borderRadius:18,paddingHorizontal:12,paddingVertical:8,borderWidth:1,borderColor:'#FFF1FA'},pillText:{color:'#FFF',fontSize:11,fontWeight:'900'},
  inviteCard:{marginHorizontal:9,marginTop:10,backgroundColor:'#F49AD0',borderRadius:10,borderWidth:2,borderColor:'#FFF',padding:13,minHeight:105},
  inviteTitle:{color:'#FFF',fontWeight:'900',fontSize:12},inviteCopy:{color:'#FFF5FB',fontSize:11,marginTop:6,marginBottom:9},
  button:{backgroundColor:'#F344A6',borderRadius:22,alignItems:'center',justifyContent:'center',paddingVertical:10,paddingHorizontal:20,borderWidth:2,borderColor:'#FFB9E0',shadowColor:'#D53A91',shadowOpacity:.2,shadowRadius:4,elevation:2},
  buttonText:{color:'#FFF',fontWeight:'900',fontSize:13},
  bottomAction:{paddingHorizontal:24,paddingVertical:9,backgroundColor:'#FFD5EC',borderTopWidth:1,borderColor:'#F4ACD3'},
  levelCard:{margin:10,backgroundColor:'#F58BCB',borderRadius:13,borderWidth:2,borderColor:'#FFF',padding:12},
  sectionTitle:{fontSize:15,fontWeight:'900',color:'#8C285F',textAlign:'center',marginBottom:8},
  levelAnimationFrame:{height:360,marginBottom:9,borderRadius:12,overflow:'hidden',borderWidth:1,borderColor:'#FFF'},levelAnimation:{flex:1,backgroundColor:'transparent'},levelPrev:{position:'absolute',left:8,top:145,width:46,height:46,borderRadius:23,backgroundColor:'#e94cae',borderWidth:2,borderColor:'#fff',alignItems:'center',justifyContent:'center'},levelNext:{position:'absolute',right:8,top:145,width:46,height:46,borderRadius:23,backgroundColor:'#e94cae',borderWidth:2,borderColor:'#fff',alignItems:'center',justifyContent:'center'},levelArrow:{fontSize:36,color:'#fff',lineHeight:40},
  levelHero:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#F9B6DE',borderRadius:12,padding:8},
  arrow:{fontSize:34,color:'#FFF',paddingHorizontal:8},levelMedal:{fontSize:62},levelTitle:{fontSize:15,fontWeight:'900',color:'#FFF',backgroundColor:'#EC58B0',paddingHorizontal:16,paddingVertical:6,borderRadius:15},
  privilegeLink:{alignSelf:'center',marginVertical:10,backgroundColor:'#E95AAE',borderRadius:16,paddingHorizontal:17,paddingVertical:6},privilegeText:{color:'#FFF',fontSize:11,fontWeight:'900'},
  rewardGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'flex-start'},rewardItem:{width:'25%',alignItems:'center',paddingVertical:8},rewardIcon:{width:48,height:45,backgroundColor:'#FFE0F1',borderRadius:9,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#F9B6DE'},rewardLabel:{fontSize:9,color:'#71304F',fontWeight:'700',textAlign:'center',marginTop:4,minHeight:22},
  overlay:{flex:1,backgroundColor:'rgba(68,19,48,.48)',justifyContent:'center',padding:18},modalCard:{backgroundColor:'#FFF0F8',borderRadius:18,padding:17,borderWidth:2,borderColor:'#F08BC5',maxHeight:'82%'},modalTitle:{fontSize:18,fontWeight:'900',color:'#9A2B69',textAlign:'center',marginBottom:12},modalText:{fontSize:12,color:'#75425D',lineHeight:19,marginBottom:7},
  search:{margin:12,backgroundColor:'#FFF',borderRadius:20,flexDirection:'row',alignItems:'center',paddingHorizontal:14},searchInput:{flex:1,height:40,color:'#47273A',fontSize:13},
  contactRow:{flexDirection:'row',alignItems:'center',padding:12,borderBottomWidth:1,borderColor:'#F5CFE2',backgroundColor:'#FFF'},avatar:{width:42,height:42,borderRadius:21,backgroundColor:'#F8D9EB',alignItems:'center',justifyContent:'center',marginRight:11},contactName:{fontSize:13,fontWeight:'800',color:'#47273A'},contactId:{fontSize:10,color:'#9A7A8C',marginTop:3},empty:{textAlign:'center',color:'#9C6B85',padding:25,fontSize:12},
  ringPreviewButton:{paddingVertical:8,paddingHorizontal:14,backgroundColor:'#FFE0F1',borderRadius:18,marginVertical:8},
  requestRow:{paddingVertical:8,borderTopWidth:1,borderColor:'#F8C6E1'},requestName:{fontSize:12,color:'#7A3158',fontWeight:'800'},requestActions:{flexDirection:'row',gap:8,marginTop:8},acceptButton:{backgroundColor:'#E948A6',paddingVertical:7,paddingHorizontal:16,borderRadius:16},declineButton:{backgroundColor:'#C18AA7',paddingVertical:7,paddingHorizontal:16,borderRadius:16},requestActionText:{color:'#FFF',fontWeight:'900',fontSize:11},
  bindCard:{margin:14,backgroundColor:'#FFF5FB',borderRadius:15,padding:16,borderWidth:1,borderColor:'#F6B8D9',alignItems:'center'},bindHeart:{fontSize:62,marginBottom:10},contactSelected:{alignItems:'center',padding:12},ringPreview:{fontSize:17,color:'#9A2B69',marginVertical:14,fontWeight:'800'},ringGrid:{padding:12,flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'},ringTile:{width:'48%',backgroundColor:'#FFF',borderRadius:13,borderWidth:1,borderColor:'#F4B9D8',padding:15,alignItems:'center',marginBottom:10},ringSelected:{borderWidth:2,borderColor:PINK},ringIcon:{fontSize:46},ringPrice:{fontSize:10,color:'#C65A97',marginTop:5}
});
