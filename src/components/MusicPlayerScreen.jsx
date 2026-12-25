// Dedicated Personal Music Player & 6-Bus Pro Audio Mixer.
// Supports MP3, WAV, OGG local files stored inside IndexedDB (never uploaded!).

import { useEffect, useRef, useState } from 'react';
import {
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioManager } from '../engine/audioManager';
import {
  deleteTrackBlob,
  formatSongTitle,
  isSupportedAudioFile,
  loadPlaylistMeta,
  savePlaylistMeta,
  saveTrackBlob,
} from '../engine/playlistStore';

function formatSec(s) {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function MusicPlayerScreen({ save, onUpdateSettings }) {
  const [meta, setMeta] = useState(() => loadPlaylistMeta());
  const [currentTrackId, setCurrentTrackId] = useState(audioManager.personalTrackId);
  const [isPlaying, setIsPlaying] = useState(audioManager.personalPlaying);
  const [curTime, setCurTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [newListName, setNewListName] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const fileRef = useRef(null);

  const s = save.settings;
  const setSetting = (patch) => onUpdateSettings({ ...s, ...patch });

  const activePlaylist =
    meta.playlists.find((p) => p.id === meta.activePlaylistId) || meta.playlists[0];
  const tracks = activePlaylist?.tracks || [];
  const activeTrack = tracks.find((t) => t.id === currentTrackId) || tracks[0] || null;

  const commitMeta = (next) => {
    setMeta(next);
    savePlaylistMeta(next);
    if (window.suryacoreDesktop?.musicMetaSet) {
      window.suryacoreDesktop.musicMetaSet(next).catch(() => {});
    }
  };

  useEffect(() => {
    if (window.suryacoreDesktop?.musicMetaGet) {
      window.suryacoreDesktop.musicMetaGet().then((deskMeta) => {
        if (deskMeta?.playlists?.length) {
          setMeta(deskMeta);
        }
      }).catch(() => {});
    }
  }, []);

  const playTrack = async (track) => {
    if (!track) return;
    audioManager.unlock();
    const ok = await audioManager.playPersonalTrack(track.id, track.url || null);
    if (ok) {
      setCurrentTrackId(track.id);
      setIsPlaying(true);
      setStatusMsg('');
      if (s.musicMode === 'game' || s.musicMode === 'sfxOnly') {
        setSetting({ musicMode: 'both' });
      }
    } else {
      setStatusMsg('Could not play that file. Try re-adding it (MP3, WAV, or OGG).');
    }
  };

  const handleTogglePlay = async () => {
    audioManager.unlock();
    if (isPlaying) {
      audioManager.pausePersonal();
      setIsPlaying(false);
    } else if (currentTrackId && audioManager.audioEl?.src) {
      const ok = await audioManager.resumePersonal();
      setIsPlaying(ok);
    } else if (tracks.length > 0) {
      await playTrack(tracks[0]);
    } else {
      setStatusMsg('Add MP3, WAV, or OGG songs first using the Add Songs button.');
    }
  };

  const handleNext = () => {
    if (tracks.length === 0) return;
    if (meta.shuffle && tracks.length > 1) {
      const others = tracks.filter((t) => t.id !== currentTrackId);
      playTrack(others[Math.floor(Math.random() * others.length)]);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const nextIdx = (idx + 1) % tracks.length;
    if (meta.repeat === 'off' && idx === tracks.length - 1) {
      audioManager.pausePersonal();
      setIsPlaying(false);
      return;
    }
    playTrack(tracks[nextIdx]);
  };

  const handlePrev = () => {
    if (tracks.length === 0) return;
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    playTrack(tracks[prevIdx]);
  };

  // Wire end & progress callbacks safely
  useEffect(() => {
    audioManager.onPersonalTimeUpdate = (t, d) => {
      setCurTime(t);
      setDuration(d);
    };
    audioManager.onPersonalEnded = () => {
      if (meta.repeat === 'one' && activeTrack) {
        playTrack(activeTrack);
      } else {
        handleNext();
      }
    };
    return () => {
      audioManager.onPersonalTimeUpdate = null;
      audioManager.onPersonalEnded = null;
    };
  });

  const handleFilesAdded = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const added = [];
    let skipped = 0;
    for (const file of files) {
      if (!isSupportedAudioFile(file)) {
        skipped += 1;
        continue;
      }
      const id = `trk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      try {
        await saveTrackBlob(id, file);
        added.push({
          id,
          title: formatSongTitle(file.name),
          fileName: file.name,
          size: file.size,
          addedAt: new Date().toISOString(),
        });
      } catch {
        skipped += 1;
      }
    }

    if (added.length > 0) {
      const updated = {
        ...meta,
        playlists: meta.playlists.map((p) =>
          p.id === activePlaylist.id ? { ...p, tracks: [...p.tracks, ...added] } : p
        ),
      };
      commitMeta(updated);
      setStatusMsg(`Added ${added.length} song(s)${skipped ? ` (${skipped} unsupported skipped)` : ''}.`);
    } else {
      setStatusMsg('Only MP3, WAV, and OGG audio files are supported.');
    }
  };

  const handleRemoveTrack = async (trackId) => {
    const targetTrack = tracks.find((t) => t.id === trackId);
    if (currentTrackId === trackId) {
      audioManager.pausePersonal();
      setIsPlaying(false);
      setCurrentTrackId(null);
    }
    if (targetTrack?.url && window.suryacoreDesktop?.musicDelete) {
      await window.suryacoreDesktop.musicDelete(targetTrack.fileName);
    } else {
      await deleteTrackBlob(trackId);
    }
    commitMeta({
      ...meta,
      playlists: meta.playlists.map((p) =>
        p.id === activePlaylist.id ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) } : p
      ),
    });
  };

  const handleCreatePlaylist = () => {
    const name = newListName.trim();
    if (!name) return;
    const id = `pl_${Date.now()}`;
    commitMeta({
      ...meta,
      activePlaylistId: id,
      playlists: [...meta.playlists, { id, name, tracks: [] }],
    });
    setNewListName('');
  };

  const handleDeletePlaylist = (id) => {
    if (meta.playlists.length <= 1) return;
    const remaining = meta.playlists.filter((p) => p.id !== id);
    commitMeta({
      ...meta,
      activePlaylistId: remaining[0].id,
      playlists: remaining,
    });
  };

  const modes = [
    { id: 'game', label: 'Game BGM Only' },
    { id: 'playlist', label: 'My Playlist Only' },
    { id: 'both', label: 'BGM + Playlist' },
    { id: 'sfxOnly', label: 'Music Off (SFX)' },
  ];

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">AUDIO &amp; MUSIC PLAYER</h1>
          <p className="page-subtitle">
            Mix game soundtracks, combat SFX, and your own MP3 / WAV / OGG playlists locally.
          </p>
        </div>
        <button
          type="button"
          className={`btn ${s.musicMuted ? 'btn-danger' : 'btn-ghost'}`}
          onClick={() => setSetting({ musicMuted: !s.musicMuted })}
        >
          {s.musicMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          {s.musicMuted ? 'Music Muted' : 'Mute Music'}
        </button>
      </div>

      {/* Music Mode Selector */}
      <div className="mode-pills" style={{ flexWrap: 'wrap', alignSelf: 'flex-start' }}>
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`mode-pill ${(s.musicMode || 'game') === m.id ? 'active' : ''}`}
            onClick={() => {
              audioManager.unlock();
              setSetting({ musicMode: m.id, musicMuted: false });
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="settings-grid" style={{ alignItems: 'start' }}>
        {/* 6-Bus Independent Audio Mixer + SFX Preview */}
        <section className="glass-panel" style={{ padding: 24 }}>
          <h2 className="font-hud" style={{ margin: '0 0 10px', fontSize: '1.18rem', color: 'var(--cyan)' }}>
            Audio Mixer
          </h2>

          {[
            { key: 'masterVolume', label: 'Master Volume', val: s.masterVolume ?? 0.9 },
            { key: 'musicVolume', label: 'Game BGM', val: s.musicVolume ?? 0.34 },
            { key: 'personalVolume', label: 'Personal Playlist', val: s.personalVolume ?? 0.28 },
            { key: 'sfxVolume', label: 'Combat SFX', val: s.sfxVolume ?? 0.72 },
            { key: 'typingVolume', label: 'Typing Keyboard', val: s.typingVolume ?? 0.5 },
            { key: 'uiVolume', label: 'Interface Sounds', val: s.uiVolume ?? 0.55 },
          ].map((sl) => (
            <div key={sl.key} className="setting-row">
              <div>
                <strong>{sl.label}</strong>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {Math.round(sl.val * 100)}%
                </div>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                className="range-slider"
                value={sl.val}
                aria-label={sl.label}
                onChange={(e) => setSetting({ [sl.key]: Number(e.target.value) })}
              />
            </div>
          ))}

          <div style={{ marginTop: 14 }}>
            <div className="font-hud" style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 8 }}>
              SOUND PREVIEW
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: '0.8rem' }} onClick={() => { audioManager.unlock(); audioManager.playAttack('punch', 0, false); }}>Punch</button>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: '0.8rem' }} onClick={() => { audioManager.unlock(); audioManager.playSlash(0.3); }}>Katana Slash</button>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: '0.8rem' }} onClick={() => { audioManager.unlock(); audioManager.playAttack('special', 0, true); }}>Special</button>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: '0.8rem' }} onClick={() => { audioManager.unlock(); audioManager.playCoin(); }}>Coin</button>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: '0.8rem' }} onClick={() => { audioManager.unlock(); audioManager.playBossWarning(); }}>Boss Horn</button>
            </div>
          </div>
        </section>

        {/* Personal Music Playlist Player */}
        <section className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <h2 className="font-hud" style={{ margin: 0, fontSize: '1.18rem', color: '#c084fc', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Music size={18} /> Personal Playlists
            </h2>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '8px 14px', fontSize: '0.82rem' }}
              onClick={async () => {
                if (window.suryacoreDesktop?.musicImport) {
                  const imported = await window.suryacoreDesktop.musicImport();
                  if (imported.length > 0) {
                    const updated = {
                      ...meta,
                      playlists: meta.playlists.map((p) =>
                        p.id === activePlaylist.id ? { ...p, tracks: [...p.tracks, ...imported] } : p
                      ),
                    };
                    commitMeta(updated);
                    setStatusMsg(`Imported ${imported.length} song(s) into permanent offline Windows storage!`);
                  }
                } else {
                  fileRef.current?.click();
                }
              }}
            >
              <Upload size={14} /> Add Songs
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg"
              multiple
              hidden
              onChange={handleFilesAdded}
            />
          </div>

          {statusMsg && (
            <div style={{ fontSize: '0.84rem', color: 'var(--cyan)' }}>{statusMsg}</div>
          )}

          {/* Playlist tabs + new playlist input */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {meta.playlists.map((pl) => (
              <div key={pl.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <button
                  type="button"
                  className={`chip ${pl.id === activePlaylist.id ? 'active' : ''}`}
                  onClick={() => commitMeta({ ...meta, activePlaylistId: pl.id })}
                >
                  {pl.name} ({pl.tracks.length})
                </button>
                {meta.playlists.length > 1 && pl.id === activePlaylist.id && (
                  <button
                    type="button"
                    aria-label="Delete playlist"
                    onClick={() => handleDeletePlaylist(pl.id)}
                    style={{ background: 'none', border: 'none', color: '#fb7185', cursor: 'pointer', padding: 2 }}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              placeholder="New playlist name..."
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreatePlaylist()}
              style={{
                flex: 1,
                background: 'rgba(0,0,0,0.35)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 10,
                padding: '8px 12px',
                color: '#fff',
                fontSize: '0.88rem',
              }}
            />
            <button type="button" className="btn btn-ghost" style={{ padding: '8px 12px' }} onClick={handleCreatePlaylist}>
              <Plus size={15} /> Create
            </button>
          </div>

          {/* Now Playing Transport */}
          <div style={{ padding: 14, borderRadius: 14, background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontFamily: 'var(--font-hud)', letterSpacing: '0.08em' }}>
              NOW PLAYING
            </div>
            <div className="font-hud" style={{ fontSize: '1.1rem', fontWeight: 700, margin: '3px 0 8px' }}>
              {activeTrack ? activeTrack.title : 'No song loaded'}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {formatSec(curTime)}
              </span>
              <input
                type="range"
                min="0"
                max={duration || 100}
                value={curTime}
                aria-label="Song progress"
                onChange={(e) => audioManager.seekPersonal(Number(e.target.value))}
                className="range-slider"
                style={{ flex: 1, width: 'auto' }}
              />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {formatSec(duration)}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                className={`btn btn-icon btn-ghost ${meta.shuffle ? 'active' : ''}`}
                style={{ color: meta.shuffle ? 'var(--cyan)' : undefined }}
                onClick={() => commitMeta({ ...meta, shuffle: !meta.shuffle })}
                aria-label="Shuffle"
              >
                <Shuffle size={15} />
              </button>
              <button type="button" className="btn btn-icon btn-ghost" onClick={handlePrev} aria-label="Previous song">
                <SkipBack size={16} />
              </button>
              <button type="button" className="btn btn-primary btn-icon" style={{ width: 44, height: 44 }} onClick={handleTogglePlay} aria-label={isPlaying ? 'Pause' : 'Play'}>
                {isPlaying ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
              </button>
              <button type="button" className="btn btn-icon btn-ghost" onClick={handleNext} aria-label="Next song">
                <SkipForward size={16} />
              </button>
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                style={{ color: meta.repeat !== 'off' ? 'var(--cyan)' : undefined }}
                onClick={() =>
                  commitMeta({
                    ...meta,
                    repeat: meta.repeat === 'all' ? 'one' : meta.repeat === 'one' ? 'off' : 'all',
                  })
                }
                aria-label="Repeat mode"
                title={`Repeat: ${meta.repeat}`}
              >
                {meta.repeat === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
              </button>
            </div>
          </div>

          {/* Track List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
            {tracks.length === 0 ? (
              <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', textAlign: 'center', padding: 14 }}>
                No tracks yet — click <strong>Add Songs</strong> to load local MP3, WAV, or OGG files. They stay on your device only.
              </div>
            ) : (
              tracks.map((t) => (
                <div
                  key={t.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 10,
                    background: t.id === currentTrackId ? 'rgba(0,229,255,0.12)' : 'rgba(255,255,255,0.04)',
                    border: t.id === currentTrackId ? '1px solid rgba(0,229,255,0.35)' : '1px solid transparent',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => playTrack(t)}
                    style={{
                      flex: 1,
                      background: 'none',
                      border: 'none',
                      color: t.id === currentTrackId ? 'var(--cyan)' : '#f8fafc',
                      textAlign: 'left',
                      fontFamily: 'var(--font-hud)',
                      fontSize: '0.94rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {t.title}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${t.title}`}
                    onClick={() => handleRemoveTrack(t.id)}
                    style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

