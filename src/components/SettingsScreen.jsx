import { useEffect, useState } from 'react';
import { Maximize, Minimize, Play, RotateCcw, Volume2 } from 'lucide-react';
import { audioManager } from '../engine/audioManager';
import { ConfirmDialog } from './ConfirmDialog';

export function SettingsScreen({ save, onUpdateSettings, onResetProgress, onReplayIntro }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(!!document.fullscreenElement);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const s = save.settings;

  const set = (patch) => onUpdateSettings({ ...s, ...patch });

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in some embedded environments
    }
  };

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">SETTINGS</h1>
          <p className="page-subtitle">
            Tune audio, performance, difficulty, and accessibility preferences.
          </p>
        </div>
      </div>

      <section className="settings-grid">
        {/* Audio Card */}
        <div className="glass-panel" style={{ padding: 24 }}>
          <h2 className="font-hud" style={{ margin: '0 0 8px', fontSize: '1.2rem', color: 'var(--cyan)' }}>
            Audio & Sound
          </h2>

          <div className="setting-row">
            <div>
              <strong>Intro Music Volume</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {Math.round((s.introMusicVolume ?? 0.85) * 100)}% · Cinematic intro soundtrack
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              className="range-slider"
              value={s.introMusicVolume ?? 0.85}
              aria-label="Intro music volume"
              onChange={(e) => set({ introMusicVolume: Number(e.target.value), musicMuted: false })}
            />
          </div>

          <div className="setting-row">
            <div>
              <strong>Game BGM</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {Math.round(s.musicVolume * 100)}% · Mode: {(s.musicMode || 'game').toUpperCase()}
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              className="range-slider"
              value={s.musicVolume}
              aria-label="Background music volume"
              onChange={(e) => set({ musicVolume: Number(e.target.value), musicMuted: false })}
            />
          </div>

          <div className="setting-row">
            <div>
              <strong>Personal Playlist Volume</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {Math.round((s.personalVolume ?? 0.28) * 100)}% · Manage songs in Audio tab
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              className="range-slider"
              value={s.personalVolume ?? 0.28}
              aria-label="Personal playlist volume"
              onChange={(e) => set({ personalVolume: Number(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <div>
              <strong>Interface Sounds</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {Math.round((s.uiVolume ?? 0.55) * 100)}%
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              className="range-slider"
              value={s.uiVolume ?? 0.55}
              aria-label="Interface sound volume"
              onChange={(e) => set({ uiVolume: Number(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <div>
              <strong>Sound Effects</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {Math.round(s.sfxVolume * 100)}%
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              className="range-slider"
              value={s.sfxVolume}
              aria-label="Sound effects volume"
              onChange={(e) => set({ sfxVolume: Number(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <div>
              <strong>Typing Key Sound</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {s.typingSound ? `${Math.round((s.typingVolume ?? 0.52) * 100)}%` : 'Off'}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                className="range-slider"
                style={{ width: 110 }}
                disabled={!s.typingSound}
                value={s.typingVolume ?? 0.52}
                aria-label="Typing sound volume"
                onChange={(e) => set({ typingVolume: Number(e.target.value) })}
              />
              <button
                type="button"
                role="switch"
                aria-checked={s.typingSound}
                className={`toggle-btn ${s.typingSound ? 'on' : ''}`}
                onClick={() => set({ typingSound: !s.typingSound })}
              >
                <span className="knob" />
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <strong>Test SFX</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Preview combat impact audio
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '8px 14px', fontSize: '0.86rem' }}
              onClick={() => {
                audioManager.unlock();
                audioManager.playComboMilestone(25);
              }}
            >
              <Volume2 size={15} /> Test Sound
            </button>
          </div>

          {onReplayIntro && (
            <div className="setting-row">
              <div>
                <strong>Cinematic Intro</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Replay 3D stickman intro with full soundtrack
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '8px 14px', fontSize: '0.86rem' }}
                onClick={() => onReplayIntro()}
              >
                <Play size={14} /> Replay Intro
              </button>
            </div>
          )}
        </div>

        {/* Gameplay & Graphics Card */}
        <div className="glass-panel" style={{ padding: 24 }}>
          <h2 className="font-hud" style={{ margin: '0 0 8px', fontSize: '1.2rem', color: '#c084fc' }}>
            Gameplay & Visuals
          </h2>

          <div className="setting-row">
            <div>
              <strong>Difficulty</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Adjusts enemy damage, speed & XP multiplier
              </div>
            </div>
            <div className="chip-group">
              {['easy', 'normal', 'hard'].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip ${s.difficulty === d ? 'active' : ''}`}
                  onClick={() => set({ difficulty: d })}
                >
                  {d.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div>
              <strong>Arena Background</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Switch between Parallax Cartoon &amp; 3D Stadium
              </div>
            </div>
            <div className="chip-group">
              {[
                { id: 'parallax', label: 'CARTOON' },
                { id: '3d', label: '3D ARENA' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`chip ${(s.arenaStyle || 'parallax') === opt.id ? 'active' : ''}`}
                  onClick={() => set({ arenaStyle: opt.id })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div>
              <strong>Animation Quality</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Controls particles, glow & afterimages
              </div>
            </div>
            <div className="chip-group">
              {['low', 'medium', 'high'].map((q) => (
                <button
                  key={q}
                  type="button"
                  className={`chip ${s.quality === q ? 'active' : ''}`}
                  onClick={() => set({ quality: q })}
                >
                  {q.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div>
              <strong>Reduced Motion</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Disables screen shake & hitstop flashes
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={s.reducedMotion}
              className={`toggle-btn ${s.reducedMotion ? 'on' : ''}`}
              onClick={() => set({ reducedMotion: !s.reducedMotion })}
            >
              <span className="knob" />
            </button>
          </div>

          <div className="setting-row">
            <div>
              <strong>Fullscreen Arena</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Expand for distraction-free fighting
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '8px 14px', fontSize: '0.86rem' }}
              onClick={toggleFullscreen}
            >
              {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
              {isFullscreen ? 'Exit' : 'Enter'}
            </button>
          </div>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="glass-panel" style={{ padding: 24, borderColor: 'rgba(255,51,102,0.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h2 className="font-hud" style={{ margin: 0, fontSize: '1.15rem', color: '#ff6b8b' }}>
              Reset Game Progress
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Permanently erases unlocked levels, XP, rank, battle history, and leaderboard records.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmOpen(true)}
          >
            <RotateCcw size={16} /> Reset Progress
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Reset All Progress?"
        message="This will permanently clear your unlocked levels, XP, rank, battle history, and saved high scores. This action cannot be undone."
        confirmLabel="Erase Progress"
        cancelLabel="Keep Progress"
        destructive
        onConfirm={() => {
          setConfirmOpen(false);
          onResetProgress();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </main>
  );
}

