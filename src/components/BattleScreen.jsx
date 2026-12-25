// TYPING WARRIOR 2.0 Battle Screen — EXACT clean hierarchy:
// TOP: Current Level, Player Name, PLAYER HEALTH BAR ONLY (NO enemy HP anywhere!), WPM, Timer, Level Progress Bar
// CENTER: Huge vibrant cartoon stickman fighting arena
// BOTTOM: Large single target word, mobile-ready input, Accuracy, Mistakes, Combo

import { useEffect, useMemo, useRef, useState } from 'react';
import { Home, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { audioManager } from '../engine/audioManager';
import { getEquippedWeaponStats } from '../engine/economySystem';
import { GameEngine } from '../engine/gameEngine';
import { getRankInfo } from '../engine/saveSystem';
import { Arena3DBackground } from './Arena3DBackground';
import { TypingArena } from './TypingArena';
import { bindAndroidLifecycle } from '../engine/nativePlatform';

export function BattleScreen({
  mode,
  levelNumber,
  save,
  userId = null,
  onToggleMute,
  onBattleEnd,
  onExitHome,
  onRestartRequested,
}) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [snap, setSnap] = useState(null);
  const [focused, setFocused] = useState(true);
  const [kbOpen, setKbOpen] = useState(false);
  const [vvHeight, setVvHeight] = useState(null);

  const rank = useMemo(() => getRankInfo(save.xp), [save.xp]);
  const weaponStats = useMemo(() => getEquippedWeaponStats(save), [save]);
  const use3D = save.settings?.arenaStyle === '3d';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(
      canvas,
      (nextSnap) => setSnap(nextSnap),
      (result) => onBattleEnd(result)
    );
    engineRef.current = engine;
    engine.setTransparentBg(use3D);
    engine.start({
      mode,
      levelNumber,
      settings: save.settings,
      weaponStats,
      userId,
      seenSentenceIds: save.completedSentenceIds || [],
    });

    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);

    const onKeyDown = (e) => {
      audioManager.unlock();
      if (e.key === 'Escape') {
        e.preventDefault();
        engine.togglePause();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Backspace' || e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
      }
      if (e.key === 'Tab') return;
      engine.handleKey(e.key);
    };

    const onBeforeUnload = (e) => {
      if (engine.running && !engine.finished) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    const onBlur = () => setFocused(false);
    const onFocus = () => setFocused(true);

    // Pause cleanly on mobile background / phone call / tab switch!
    const onVisibility = () => {
      if (document.hidden && engine.running && !engine.finished && !engine.paused) {
        engine.togglePause();
        audioManager.pausePersonal();
      }
    };
    let unbindNative = () => {};
    bindAndroidLifecycle({
      onPause: () => {
        if (engine.running && !engine.finished && !engine.paused) {
          engine.togglePause();
        }
        audioManager.pausePersonal();
      },
      onResume: () => {
        engine.resize();
      },
    }).then((fn) => { unbindNative = fn; });

    // Android soft-keyboard viewport tracking so fighters + sentence stay above the keyboard!
    const vv = window.visualViewport;
    const onVvResize = () => {
      if (!vv) return;
      const open = vv.height < window.screen.height * 0.72 || vv.height < window.innerHeight * 0.8;
      setKbOpen(open);
      setVvHeight(Math.round(vv.height));
      setTimeout(() => engine.resize(), 40);
    };
    if (vv) {
      vv.addEventListener('resize', onVvResize);
      onVvResize();
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      if (vv) vv.removeEventListener('resize', onVvResize);
      unbindNative();
      engine.stop();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, levelNumber, onRestartRequested]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.applySettings(save.settings);
    }
  }, [save.settings]);

  const formatTimer = (sec) => {
    const s = Math.max(0, sec || 0);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };

  const pHpPct = snap ? Math.max(0, (snap.playerHp / snap.playerMaxHp) * 100) : 100;
  const wpm = snap?.typing?.wpm ?? 0;

  return (
    <div
      className={`battle-v2 ${kbOpen ? 'kb-open' : ''}`}
      style={vvHeight && kbOpen ? { height: `${vvHeight}px`, minHeight: `${vvHeight}px` } : undefined}
      role="application"
      aria-label="Typing Warrior Battle Arena"
    >
      {/* CLEAN TOP BAR: Level, Player Name, Player HP ONLY, WPM, Timer, Rank Progress */}
      <header className="v2-top-bar">
        <div className="v2-player-side">
          <div className="v2-level-pill">
            {mode === 'endless'
              ? `WAVE ${snap?.wave || 1}`
              : mode === 'timeAttack'
              ? 'TIME ATTACK'
              : `LVL ${levelNumber}`}
          </div>
          <div className="v2-hp-block">
            <div className="v2-hp-meta">
              <span className="v2-player-name">{save.playerName}</span>
              <span className="v2-hp-val">
                {snap ? `${Math.ceil(snap.playerHp)} / ${snap.playerMaxHp} HP` : '100 / 100 HP'}
              </span>
            </div>
            <div className="v2-hp-track" aria-label="Player health">
              <div
                className={`v2-hp-fill ${pHpPct <= 30 ? 'low' : ''}`}
                style={{ width: `${pHpPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="v2-center-stats">
          <div className="v2-stat-chip">
            <span className="lbl">WPM</span>
            <strong className="cyan">{wpm}</strong>
          </div>
          {snap?.hasTimer && (
            <div className={`v2-stat-chip ${snap.timeRemaining <= 15 ? 'urgent' : ''}`}>
              <span className="lbl">TIME</span>
              <strong>{formatTimer(snap.timeRemaining)}</strong>
            </div>
          )}
        </div>

        <div className="v2-right-side">
          <div className="v2-xp-mini" title={`Rank: ${rank.rank}`}>
            <span style={{ color: rank.color }}>{rank.rank}</span>
            <div className="v2-xp-track">
              <div className="v2-xp-fill" style={{ width: `${Math.round(rank.progress * 100)}%` }} />
            </div>
          </div>
          <div className="arena-hud-btns">
            <button
              type="button"
              className="hud-ghost-btn"
              onClick={() => engineRef.current?.togglePause()}
              aria-label={snap?.paused ? 'Resume' : 'Pause'}
              title="Pause (Esc)"
            >
              {snap?.paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
            <button
              type="button"
              className="hud-ghost-btn"
              onClick={() =>
                engineRef.current?.start({
                  mode,
                  levelNumber,
                  settings: save.settings,
                  weaponStats,
                  userId,
                  seenSentenceIds: save.completedSentenceIds || [],
                })
              }
              aria-label="Restart"
              title="Restart"
            >
              <RotateCcw size={14} />
            </button>
            <button
              type="button"
              className="hud-ghost-btn"
              onClick={onToggleMute}
              aria-label={save.settings.musicMuted ? 'Unmute music' : 'Mute music'}
              title="Toggle Music"
            >
              {save.settings.musicMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>
        </div>
      </header>

      {/* LUSH PARALLAX CARTOON OR 3D FUTURISTIC STADIUM ARENA */}
      <section className="v2-arena-stage">
        {use3D && (
          <Arena3DBackground
            arenaKey={snap?.arenaKey || 'forest'}
            isBoss={!!snap?.enemyIsBoss}
            isElite={!!snap?.enemyIsElite}
            isLegendary={!!snap?.enemyIsLegendary}
            quality={save.settings.quality}
            reducedMotion={save.settings.reducedMotion}
            pulseKey={snap?.lastScoreId || 0}
          />
        )}
        <canvas ref={canvasRef} className={`battle-canvas ${use3D ? 'battle-canvas-overlay' : ''}`} />

        {/* Subtle enemy identity tag (NO HEALTH BAR / NO HP NUMBERS!) */}
        {snap?.enemyName && (
          <div className="v2-enemy-tag" style={{ '--ec': snap.enemyColor || '#ef233c' }}>
            {snap.enemyIsLegendary ? 'LEGENDARY · ' : snap.enemyIsBoss ? 'BOSS · ' : snap.enemyIsElite ? 'ELITE · ' : ''}
            {snap.enemyName}
          </div>
        )}

        {snap?.bannerText && (
          <div
            className="arena-callout"
            style={{ '--banner-color': snap.bannerColor || '#ffffff' }}
            role="status"
            aria-live="polite"
          >
            {snap.bannerText}
          </div>
        )}
      </section>

      {/* CLEAN BOTTOM WORD-ONLY TYPING BAR */}
      <TypingArena
        snap={snap}
        focused={focused}
        onFocusChange={setFocused}
        onKey={(k) => {
          audioManager.unlock();
          engineRef.current?.handleKey(k);
        }}
        reducedMotion={save.settings.reducedMotion}
        quality={save.settings.quality}
      />

      {/* PAUSE OVERLAY */}
      {snap?.paused && (
        <div className="pause-overlay" role="dialog" aria-modal="true" aria-label="Game paused">
          <div className="glass-panel pause-card">
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.8rem', letterSpacing: '0.08em' }}>
              PAUSED
            </h2>
            <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.94rem' }}>
              Press ESC or click Resume to jump back into battle.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => engineRef.current?.resume()}
              >
                <Play size={16} fill="currentColor" /> Resume Battle
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  engineRef.current?.start({ mode, levelNumber, settings: save.settings, weaponStats })
                }
              >
                <RotateCcw size={16} /> Restart Battle
              </button>
              <button type="button" className="btn btn-ghost" onClick={onExitHome}>
                <Home size={16} /> Return Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
