import { Backpack, Coins, Download, Flame, Lock, LogIn, Monitor, Play, RotateCcw, ShoppingBag, Trophy, User, WifiOff, Zap } from 'lucide-react';
import { getRankInfo } from '../engine/saveSystem';
import { HomeArenaCanvas } from './HomeArenaCanvas';

export function HomeScreen({
  save,
  selectedMode,
  onSelectMode,
  onPlayNow,
  onNavigate,
  session,
  onOpenDownload,
  onReplayIntro,
  isDesktop = false,
  syncBadge = null,
}) {
  const rank = getRankInfo(save.xp);
  const isGuest = !session && !isDesktop;

  const modes = [
    { id: 'normal', label: 'Endless Levels', sub: 'Unlimited Progressive Levels' },
    { id: 'endless', label: 'Survival Waves', sub: 'Non-Stop Enemy Waves' },
    { id: 'timeAttack', label: 'Time Attack', sub: '60s Word Blitz' },
  ];

  return (
    <main className="home-page">
      <HomeArenaCanvas
        reducedMotion={save.settings.reducedMotion}
        quality={save.settings.quality}
      />
      <div className="home-vignette" aria-hidden="true" />

      <div className="home-content">
        <img
          src="./typing-warrior-logo.png"
          alt="TYPING WARRIOR emblem"
          className="hero-logo-emblem"
        />

        <div className="hero-badge" style={{ gap: 10 }}>
          <Zap size={14} /> ULTIMATE TYPING BATTLE GAME
          {syncBadge && (
            <span style={{ color: syncBadge.color, marginLeft: 4 }}>
              ● {syncBadge.label}
            </span>
          )}
        </div>

        <h1 className="hero-title" style={{ letterSpacing: '0.09em' }}>
          TYPING WARRIOR
        </h1>

        <p className="hero-subtitle">
          <strong>TYPE FAST. FIGHT HARD. CONQUER ALL.</strong>{' '}
          {isGuest
            ? 'Try Level 1 free in Guest Demo, or register to unlock unlimited levels, katanas, daily streaks & offline desktop play.'
            : 'Real-time adaptive stickman combat powered by your typing speed, accuracy, and katanas.'}
        </p>

        {!isGuest && (
          <div className="mode-pills" role="tablist" aria-label="Game Mode">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={selectedMode === m.id}
                className={`mode-pill ${selectedMode === m.id ? 'active' : ''}`}
                onClick={() => onSelectMode(m.id)}
                title={m.sub}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        <div className="home-cta-row">
          <button type="button" className="btn btn-primary btn-lg" onClick={onPlayNow}>
            <Play size={20} fill="currentColor" /> {isGuest ? 'PLAY LEVEL 1 DEMO' : 'PLAY NOW'}
          </button>

          {!isDesktop && (
            <button type="button" className="btn btn-lg" style={{ borderColor: 'rgba(0,229,255,0.45)', background: 'rgba(8,20,38,0.88)' }} onClick={onOpenDownload}>
              <Download size={18} color="#00e5ff" /> DOWNLOAD FOR WINDOWS
            </button>
          )}

          {isGuest && (
            <button type="button" className="btn btn-ghost btn-lg" onClick={() => onNavigate('auth')}>
              <LogIn size={18} /> LOGIN / REGISTER
            </button>
          )}
        </div>

        <div className="home-quick-grid">
          <button type="button" className="home-card-btn" onClick={() => onNavigate(isGuest ? 'auth' : 'daily')}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <Flame size={20} color="#f59e0b" />
              {isGuest && <Lock size={14} color="#94a3b8" />}
            </div>
            <span className="label">Daily Streaks</span>
            <span className="desc">{isGuest ? 'Login to unlock daily rewards' : `${save.dailyStreak || 0}-day streak · daily rewards`}</span>
          </button>

          <button type="button" className="home-card-btn" onClick={() => onNavigate(isGuest ? 'auth' : 'store')}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <ShoppingBag size={20} color="#00e5ff" />
              {isGuest && <Lock size={14} color="#94a3b8" />}
            </div>
            <span className="label">Weapon Store</span>
            <span className="desc">{isGuest ? 'Preview 10+ katanas & blades' : '10+ katanas & mythical blades'}</span>
          </button>

          <button type="button" className="home-card-btn" onClick={() => onNavigate(isGuest ? 'auth' : 'inventory')}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <Backpack size={20} color="#a855f7" />
              {isGuest && <Lock size={14} color="#94a3b8" />}
            </div>
            <span className="label">Armory &amp; Forge</span>
            <span className="desc">{isGuest ? 'Register to upgrade weapons' : `${save.ownedWeapons?.length || 1} weapon(s) owned`}</span>
          </button>

          <button type="button" className="home-card-btn" onClick={() => (isDesktop ? onNavigate('music') : onOpenDownload())}>
            {isDesktop ? <Monitor size={20} color="#34d399" /> : <WifiOff size={20} color="#34d399" />}
            <span className="label">{isDesktop ? 'Offline Music' : 'Windows Offline App'}</span>
            <span className="desc">{isDesktop ? 'Permanent MP3/WAV/OGG library' : 'Full offline play & local songs'}</span>
          </button>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          style={{ padding: '6px 14px', fontSize: '0.78rem', opacity: 0.78 }}
          onClick={onReplayIntro}
        >
          <RotateCcw size={13} /> Replay 3D Intro
        </button>
      </div>

      <footer className="home-stats-strip">
        <div className="home-stat-item">
          <span>Warrior</span>
          <strong style={{ color: rank.color }}>{isGuest ? 'Guest Demo' : save.playerName}</strong>
        </div>
        <div className="home-stat-item">
          <span>Rank</span>
          <strong style={{ color: rank.color }}>{rank.rank}</strong>
        </div>
        <div className="home-stat-item">
          <span>Coins</span>
          <strong style={{ color: '#facc15' }}>
            <Coins size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {(save.coins || 0).toLocaleString()}
          </strong>
        </div>
        <div className="home-stat-item">
          <span>Best WPM</span>
          <strong>{save.bestWpm}</strong>
        </div>
        <div className="home-stat-item">
          <span>Victories</span>
          <strong style={{ color: '#34d399' }}>
            <Trophy size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {save.totalWins}
          </strong>
        </div>
        {!isGuest && (
          <button type="button" className="btn btn-ghost" style={{ padding: '5px 10px', fontSize: '0.78rem' }} onClick={() => onNavigate('profile')}>
            <User size={13} /> Profile
          </button>
        )}
      </footer>
    </main>
  );
}
