import React, { useEffect, useRef, useState } from 'react';
import HtmlCssIcon from './HtmlCssIcon';
import HtmlRoomMusicPanel from './HtmlRoomMusicPanel';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert
} from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as MediaLibrary from 'expo-media-library';
import { File as ExpoFile } from 'expo-file-system';

export default function RoomMusicPanel({ visible, roomId, userId, speakerEnabled = true, api, uploadMedia, colors, onClose, onMinimize }) {
  const [minimized, setMinimized] = useState(false);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off');
  const [shuffle, setShuffle] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [musicPage, setMusicPage] = useState('player');
  const [localAssets, setLocalAssets] = useState([]);
  const [selectedLocalIds, setSelectedLocalIds] = useState([]);
  const [localSearch, setLocalSearch] = useState('');
  const [librarySearch, setLibrarySearch] = useState('');
  const [loadingLocal, setLoadingLocal] = useState(false);
  const [streams, setStreams] = useState([]);
  const playerRef = useRef(null);
  const localPathRef = useRef(null);
  const remotePlayersRef = useRef({});
  const queueRef = useRef([]);
  const indexRef = useRef(0);
  const repeatRef = useRef('off');
  const shuffleRef = useRef(false);
  const volumeRef = useRef(0.8);
  const playingRef = useRef(false);
  const lastWriteRef = useRef(0);
  const syncBusyRef = useRef(false);
  const endHandlerRef = useRef(null);
  const activeRoomIdRef = useRef(roomId);
  const refreshGenerationRef = useRef(0);
  activeRoomIdRef.current = roomId;

  useEffect(() => {
    if (playerRef.current) playerRef.current.volume = speakerEnabled ? volumeRef.current : 0;
    Object.values(remotePlayersRef.current).forEach(entry => {
      if (entry?.player) entry.player.volume = speakerEnabled ? Math.min(1, Math.max(0, Number(entry.player.__talkzyStreamVolume ?? 0.8))) : 0;
    });
  }, [speakerEnabled]);

  const applyState = state => {
    if (!state) return;
    const nextQueue = state.queue || [];
    queueRef.current = nextQueue;
    indexRef.current = Number(state.current_index || 0);
    repeatRef.current = state.repeat_mode || 'off';
    shuffleRef.current = !!state.shuffle;
    volumeRef.current = Number(state.volume ?? 0.8);
    playingRef.current = !!state.is_playing;
    setQueue(nextQueue);
    setCurrentIndex(indexRef.current);
    setRepeatMode(repeatRef.current);
    setShuffle(shuffleRef.current);
    setVolume(volumeRef.current);
    setPlaying(playingRef.current);
  };

  const saveState = async (next = {}) => {
    if (!roomId) return null;
    const requestRoomId = roomId;
    const requestGeneration = refreshGenerationRef.current;
    const list = Array.isArray(next.queue) ? next.queue : queueRef.current;
    const result = await api(`/api/rooms/${requestRoomId}/music/me`, {
      method: 'PUT',
      body: JSON.stringify({
        queue: list.map(item => ({ object_path: item.object_path, title: item.title })),
        current_index: Number(next.current_index ?? indexRef.current),
        is_playing: Boolean(next.is_playing ?? playingRef.current),
        current_time_seconds: Math.max(0, Number(next.current_time_seconds ?? currentTime ?? 0)),
        repeat_mode: next.repeat_mode ?? repeatRef.current,
        shuffle: next.shuffle ?? shuffleRef.current,
        volume: next.volume ?? volumeRef.current
      })
    });
    if (activeRoomIdRef.current === requestRoomId && refreshGenerationRef.current === requestGeneration) {
      applyState(result.state);
      lastWriteRef.current = Date.now();
    }
    return result.state;
  };

  const playAt = async (index, restart = true) => {
    const item = queueRef.current[index];
    if (!item?.url) return;
    const requestRoomId = roomId;
    const requestGeneration = refreshGenerationRef.current;
    const isCurrentRequest = () =>
      activeRoomIdRef.current === requestRoomId &&
      refreshGenerationRef.current === requestGeneration;
    try {
      await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: true });
      if (!isCurrentRequest()) return;
      const player = playerRef.current || createAudioPlayer(null, { updateInterval: 500 });
      if (!playerRef.current) {
        playerRef.current = player;
        player.addListener('playbackStatusUpdate', status => {
          if (status?.didJustFinish) endHandlerRef.current?.();
        });
      }
      if (localPathRef.current !== item.object_path) {
        player.replace(item.url);
        localPathRef.current = item.object_path;
      }
      if (restart) {
        await player.seekTo(0);
        if (!isCurrentRequest()) return;
      }
      player.volume = speakerEnabled ? volumeRef.current : 0;
      player.play();
      if (!isCurrentRequest()) { player.pause(); return; }
      indexRef.current = index;
      playingRef.current = true;
      setCurrentIndex(index);
      setPlaying(true);
      setCurrentTime(restart ? 0 : Number(player.currentTime || 0));
      await saveState({ current_index: index, is_playing: true, current_time_seconds: restart ? 0 : Number(player.currentTime || 0) });
    } catch (error) {
      if (isCurrentRequest()) Alert.alert('Music player', error.message || 'Could not start this song.');
    }
  };

  const skip = async direction => {
    const list = queueRef.current;
    if (!list.length) return;
    const current = indexRef.current;
    let next = current + direction;
    if (direction > 0 && shuffleRef.current && list.length > 1) {
      do { next = Math.floor(Math.random() * list.length); } while (next === current);
    } else if (next < 0 || next >= list.length) {
      if (repeatRef.current === 'all') next = (next + list.length) % list.length;
      else if (direction < 0) next = 0;
      else {
        playerRef.current?.pause();
        playingRef.current = false;
        setPlaying(false);
        await saveState({ is_playing: false, current_time_seconds: 0 });
        return;
      }
    }
    await playAt(next, true);
  };

  endHandlerRef.current = async () => {
    if (repeatRef.current === 'one') await playAt(indexRef.current, true);
    else await skip(1);
  };

  const togglePlayback = async () => {
    if (!queueRef.current.length) {
      Alert.alert('My Music', 'Choose an audio file from your phone first.');
      return;
    }
    const player = playerRef.current;
    if (playingRef.current) {
      const seconds = Number(player?.currentTime || currentTime || 0);
      player?.pause();
      playingRef.current = false;
      setPlaying(false);
      try { await saveState({ is_playing: false, current_time_seconds: seconds }); }
      catch (error) { Alert.alert('Music', error.message || 'Could not pause your stream.'); }
    } else if (!player || !localPathRef.current) {
      await playAt(indexRef.current, false);
    } else {
      if (duration > 0 && currentTime >= duration - 0.5) await player.seekTo(0);
      player.volume = volumeRef.current;
      player.play();
      playingRef.current = true;
      setPlaying(true);
      try { await saveState({ is_playing: true, current_time_seconds: Number(player.currentTime || 0) }); }
      catch (error) { Alert.alert('Music', error.message || 'Could not resume your stream.'); }
    }
  };

  const openMyMusic = () => { setMusicPage('library'); setLibrarySearch(''); };
  const loadLocalMusic = async () => {
    if (loadingLocal) return; setLoadingLocal(true);
    try {
      const permission = await MediaLibrary.requestPermissionsAsync(false, ['audio']);
      if (!permission.granted) { Alert.alert('Permission needed', 'Allow TALKZY to access audio files on your phone.'); return; }
      const result = await MediaLibrary.getAssetsAsync({ mediaType: MediaLibrary.MediaType.audio, first: 500, sortBy: [MediaLibrary.SortBy.creationTime] });
      setLocalAssets(result.assets || []); setSelectedLocalIds([]); setLocalSearch(''); setMusicPage('local');
    } catch (error) { Alert.alert('My Local Music', error.message || 'Could not read music from your phone.'); }
    finally { setLoadingLocal(false); }
  };
  const toggleLocalSelection = id => setSelectedLocalIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const uploadSelectedMusic = async () => {
    if (!roomId || uploading || !selectedLocalIds.length) return;
    const selected = localAssets.filter(asset => selectedLocalIds.includes(asset.id)); const existing = queueRef.current;
    if (existing.length + selected.length > 20) { Alert.alert('My Music', 'Your playlist can contain up to 20 songs.'); return; }
    const requestRoomId = roomId;
    const requestGeneration = refreshGenerationRef.current;
    const uploadedPaths = [];
    let playlistSaved = false;
    setUploading(true);
    try {
      const additions = [];
      for (let i = 0; i < selected.length; i += 1) {
        const asset = selected[i]; const info = await MediaLibrary.getAssetInfoAsync(asset); const uri = info.localUri || asset.uri;
        const file = new ExpoFile(uri); const name = asset.filename || ('track-' + (i + 1) + '.mp3');
        const fileSize = Number(file.size || asset.fileSize || 0);
        if (fileSize > 20 * 1024 * 1024) throw new Error(name + ' is larger than the 20 MB limit.');
        const bytes = await file.bytes();
        if (!bytes?.length) throw new Error('Could not read ' + name + ' from your phone. Please choose another file.');
        if (bytes.byteLength > 20 * 1024 * 1024) throw new Error(name + ' is larger than the 20 MB limit.');
        const safeName = String(name).replace(/[^A-Za-z0-9._-]/g, '_').slice(-90);
        let mediaUrl; let lastUploadError;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            mediaUrl = await uploadMedia(uri, `room-${requestRoomId}-${Date.now()}-${i}-${safeName}`, asset.mimeType || 'audio/mpeg', 20 * 1024 * 1024);
            break;
          } catch (uploadError) {
            lastUploadError = uploadError;
            if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 900 * (attempt + 1)));
          }
        }
        if (!mediaUrl) throw new Error('Upload failed after 3 attempts: ' + (lastUploadError?.message || 'Network connection failed.'));
        uploadedPaths.push(mediaUrl);
        additions.push({ object_path: mediaUrl, title: String(name).replace(/\.[^.]+$/, '').slice(0, 120) });
      }
      const nextQueue = [...existing, ...additions]; const first = existing.length === 0;
      let state; let lastSaveError;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          state = await saveState({ queue: nextQueue, current_index: first ? 0 : indexRef.current, is_playing: first ? true : playingRef.current, current_time_seconds: first ? 0 : currentTime });
          break;
        } catch (saveError) {
          lastSaveError = saveError;
          if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 1200 * (attempt + 1)));
        }
      }
      if (!state) throw new Error('Songs uploaded, but TALKZY could not sync your playlist: ' + (lastSaveError?.message || 'Network error. Please retry when connection is stable.'));
      playlistSaved = true;
      if (activeRoomIdRef.current !== requestRoomId || refreshGenerationRef.current !== requestGeneration) {
        throw new Error('The room changed while your songs were uploading. The incomplete upload will be cleaned up.');
      }
      if (first && state?.queue?.[0]?.url) { queueRef.current = state.queue; await playAt(0, true); }
      setSelectedLocalIds([]); setMusicPage('library'); setMinimized(false);
    } catch (error) {
      if (uploadedPaths.length && !playlistSaved) {
        console.log('Room music uploads remain in the Appwrite media bucket after playlist sync failed.');
      }
      const message = error?.message || 'Could not upload selected songs.';
      const networkLike = /network|fetch|timeout|connection|offline/i.test(message);
      Alert.alert('Music upload', networkLike ? message + '\n\nPlease check your internet connection and try again. Your selected songs are still selected.' : message);
    }
    finally { setUploading(false); }
  };
  const chooseFiles = () => openMyMusic();

  const stopMyStream = async () => {
    const requestRoomId = roomId;
    const requestGeneration = refreshGenerationRef.current;
    try {
      await api(`/api/rooms/${requestRoomId}/music/me`, { method: 'DELETE' });
    } catch (error) {
      if (activeRoomIdRef.current === requestRoomId && refreshGenerationRef.current === requestGeneration) {
        Alert.alert('Music', error.message || 'Could not stop your stream.');
      }
      return;
    }
    if (activeRoomIdRef.current !== requestRoomId || refreshGenerationRef.current !== requestGeneration) return;
    playerRef.current?.pause();
    playerRef.current?.remove();
    playerRef.current = null;
    localPathRef.current = null;
    queueRef.current = [];
    indexRef.current = 0;
    playingRef.current = false;
    setQueue([]);
    setCurrentIndex(0);
    setPlaying(false);
    setRepeatMode('off');
    repeatRef.current = 'off';
    setShuffle(false);
    shuffleRef.current = false;
    setVolume(0.8);
    volumeRef.current = 0.8;
    setCurrentTime(0);
    setDuration(0);
  };

  const refreshStreams = async () => {
    if (!roomId || syncBusyRef.current) return;
    const requestRoomId = roomId;
    const requestGeneration = refreshGenerationRef.current;
    const isCurrentRequest = () =>
      activeRoomIdRef.current === requestRoomId &&
      refreshGenerationRef.current === requestGeneration;
    syncBusyRef.current = true;
    try {
      const result = await api(`/api/rooms/${requestRoomId}/music`);
      if (!isCurrentRequest()) return;
      const list = Array.isArray(result.streams) ? result.streams : [];
      setStreams(list);

      // Restore this user's own saved stream when the panel first mounts or the
      // room is re-entered. Each user still controls only their own player.
      const mine = list.find(stream => stream.user_id === userId);
      if (mine) {
        applyState(mine);
        const ownItem = mine.queue?.[mine.current_index];
        if (ownItem?.url) {
          let ownPlayer = playerRef.current;
          const isNewOwnPlayer = !ownPlayer;
          if (!ownPlayer) {
            ownPlayer = createAudioPlayer(ownItem.url, { updateInterval: 500 });
            playerRef.current = ownPlayer;
            ownPlayer.addListener('playbackStatusUpdate', status => {
              if (status?.didJustFinish) endHandlerRef.current?.();
            });
            localPathRef.current = ownItem.object_path;
          } else if (localPathRef.current !== ownItem.object_path) {
            ownPlayer.replace(ownItem.url);
            localPathRef.current = ownItem.object_path;
          }
          const ownExpected = Number(mine.current_time_seconds || 0) +
            (mine.is_playing && mine.updated_at ? Math.max(0, (Date.now() - new Date(mine.updated_at).getTime()) / 1000) : 0);
          if (isNewOwnPlayer || Math.abs(Number(ownPlayer.currentTime || 0) - ownExpected) > 3) {
            try { await ownPlayer.seekTo(ownExpected); } catch {}
            if (!isCurrentRequest()) return;
          }
          if (!isCurrentRequest()) return;
          ownPlayer.volume = speakerEnabled ? Math.min(1, Math.max(0, Number(mine.volume ?? 0.8))) : 0;
          if (mine.is_playing && !ownPlayer.playing) ownPlayer.play();
          if (!mine.is_playing && ownPlayer.playing) ownPlayer.pause();
          setCurrentTime(ownExpected);
          setDuration(Number(ownPlayer.duration || 0));
        }
      } else {
        playerRef.current?.pause();
        playerRef.current?.remove();
        playerRef.current = null;
        localPathRef.current = null;
        queueRef.current = [];
        indexRef.current = 0;
        playingRef.current = false;
        setQueue([]);
        setCurrentIndex(0);
        setPlaying(false);
        setRepeatMode('off');
        repeatRef.current = 'off';
        setShuffle(false);
        shuffleRef.current = false;
        setVolume(0.8);
        volumeRef.current = 0.8;
        setCurrentTime(0);
        setDuration(0);
      }

      const keep = new Set();
      for (const stream of list) {
        if (!isCurrentRequest()) return;
        if (stream.user_id === userId) continue;
        const item = stream.queue?.[stream.current_index];
        if (!item?.url) continue;
        keep.add(stream.user_id);
        let entry = remotePlayersRef.current[stream.user_id];
        if (!entry || entry.objectPath !== item.object_path) {
          if (entry?.player) { entry.player.pause(); entry.player.remove(); }
          entry = { player: createAudioPlayer(item.url, { updateInterval: 1000 }), objectPath: item.object_path };
          remotePlayersRef.current[stream.user_id] = entry;
        }
        const remote = entry.player;
        remote.__talkzyStreamVolume = Math.min(1, Math.max(0, Number(stream.volume ?? 0.8))); remote.volume = speakerEnabled ? remote.__talkzyStreamVolume : 0;
        const expected = Number(stream.current_time_seconds || 0) +
          (stream.is_playing && stream.updated_at ? Math.max(0, (Date.now() - new Date(stream.updated_at).getTime()) / 1000) : 0);
        if (stream.is_playing) {
          if (Math.abs(Number(remote.currentTime || 0) - expected) > 3) {
            try { await remote.seekTo(expected); } catch {}
            if (!isCurrentRequest()) return;
          }
          if (!isCurrentRequest()) return;
          if (!remote.playing) remote.play();
        } else if (remote.playing) remote.pause();
      }
      if (!isCurrentRequest()) return;
      Object.keys(remotePlayersRef.current).forEach(id => {
        if (!keep.has(id)) {
          const entry = remotePlayersRef.current[id];
          entry?.player?.pause();
          entry?.player?.remove();
          delete remotePlayersRef.current[id];
        }
      });
    } catch (error) {
      console.log('Room music sync error:', error.message);
    } finally {
      syncBusyRef.current = false;
    }
  };

  useEffect(() => { if (visible) { setMinimized(false); setMusicPage('player'); } }, [visible]);

  useEffect(() => {
    if (!roomId) return undefined;
    refreshGenerationRef.current += 1;
    activeRoomIdRef.current = roomId;
    let active = true;
    queueRef.current = [];
    indexRef.current = 0;
    playingRef.current = false;
    setQueue([]);
    setCurrentIndex(0);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setStreams([]);
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: true }).catch(() => {});
    const refresh = () => { if (active) refreshStreams(); };
    refresh();
    const poll = setInterval(refresh, 3500);
    const progress = setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      setCurrentTime(Number(player.currentTime || 0));
      setDuration(Number(player.duration || 0));
      if (playingRef.current && Date.now() - lastWriteRef.current > 8000) {
        saveState({ current_time_seconds: Number(player.currentTime || 0), is_playing: true })
          .catch(error => console.log('Music position sync:', error.message));
      }
    }, 1000);
    return () => {
      active = false;
      refreshGenerationRef.current += 1;
      clearInterval(poll);
      clearInterval(progress);
      api(`/api/rooms/${roomId}/music/me`, { method: 'DELETE' }).catch(() => {});
      playerRef.current?.pause();
      playerRef.current?.remove();
      playerRef.current = null;
      localPathRef.current = null;
      queueRef.current = [];
      indexRef.current = 0;
      playingRef.current = false;
      Object.values(remotePlayersRef.current).forEach(entry => {
        entry?.player?.pause();
        entry?.player?.remove();
      });
      remotePlayersRef.current = {};
    };
  }, [roomId]);

  if (!visible) return null;

  const currentTitle = queue[currentIndex]?.title || 'My Music';
  const otherStreams = streams.filter(item => item.user_id !== userId && item.is_playing);
  const filteredQueue = queue.filter(item => String(item.title || '').toLowerCase().includes(librarySearch.toLowerCase()));
  const filteredLocal = localAssets.filter(asset => String(asset.filename || '').toLowerCase().includes(localSearch.toLowerCase()));
  const toggleRepeat = () => {
    const next = repeatMode === 'off' ? 'one' : repeatMode === 'one' ? 'all' : 'off';
    repeatRef.current = next;
    setRepeatMode(next);
    saveState({ repeat_mode: next }).catch(error => Alert.alert('Music', error.message));
  };
  const toggleShuffle = () => {
    const next = !shuffle;
    shuffleRef.current = next;
    setShuffle(next);
    saveState({ shuffle: next }).catch(error => Alert.alert('Music', error.message));
  };
  const changeVolume = amount => {
    const next = Math.min(1, Math.max(0, Math.round((volume + amount) * 10) / 10));
    volumeRef.current = next;
    setVolume(next);
    if (playerRef.current) playerRef.current.volume = next;
    saveState({ volume: next }).catch(() => {});
  };

  return (
    <HtmlRoomMusicPanel
      musicPage={musicPage}
      minimized={minimized}
      queue={queue}
      currentIndex={currentIndex}
      playing={playing}
      repeatMode={repeatMode}
      shuffle={shuffle}
      volume={volume}
      currentTime={currentTime}
      duration={duration}
      uploading={uploading}
      loadingLocal={loadingLocal}
      filteredLocal={filteredLocal}
      selectedLocalIds={selectedLocalIds}
      otherStreams={otherStreams}
      librarySearch={librarySearch}
      localSearch={localSearch}
      onBack={() => musicPage === 'player' ? onClose() : setMusicPage(musicPage === 'local' ? 'library' : 'player')}
      onMinimize={() => { setMinimized(true); onMinimize?.(); }}
      onPlay={togglePlayback}
      onSkip={skip}
      onRepeat={toggleRepeat}
      onShuffle={toggleShuffle}
      onVolume={changeVolume}
      onPlayAt={index => playAt(Number(index), true)}
      onLoadLocal={loadLocalMusic}
      onChooseFiles={chooseFiles}
      onStop={stopMyStream}
      onSelectAll={() => setSelectedLocalIds(selectedLocalIds.length === filteredLocal.length && filteredLocal.length ? [] : filteredLocal.map(asset => asset.id))}
      onToggleLocal={index => toggleLocalSelection(filteredLocal[Number(index)]?.id)}
      onUploadSelected={uploadSelectedMusic}
      onLibrarySearch={setLibrarySearch}
      onLocalSearch={setLocalSearch}
    />
  );
}
