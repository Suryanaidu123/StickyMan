import { useCallback, useEffect, useState } from 'react';
import {
  Backpack,
  Download,
  Flame,
  Home,
  LogIn,
  LogOut,
  Music,
  Settings,
  ShoppingBag,
  Swords,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BattleScreen } from './components/BattleScreen';
import { DailyStreakScreen } from './components/DailyStreakScreen';
import { DownloadModal } from './components/DownloadModal';
import { CoinCounter } from './components/GoldCoin';
import { HomeScreen } from './components/HomeScreen';
import { HowToPlayScreen } from './components/HowToPlayScreen';
import { InventoryScreen } from './components/InventoryScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { MusicPlayerScreen } from './components/MusicPlayerScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { StoreScreen } from './components/StoreScreen';
import { SuryaCoreIntro } from './components/SuryaCoreIntro';
import { UpdateModal } from './components/UpdateModal';
import { getUpdateManifestUrl } from './config/gameConfig';
import { audioManager } from './engine/audioManager';
import { getActiveSession, loadRemoteGameConfig, loadUserSave, logoutUser, saveUserProgress } from './engine/authService';
import {
  claimDailyLogin,
  claimStreakMilestone,
  equipWeapon,
  purchaseWeapon,
  unequipWeapon,
  upgradeWeapon,
} from './engine/economySystem';
import { loadSave, recordBattleResult, resetSave } from './engine/saveSystem';
import { getPendingSyncCount, getSyncBadge, isDesktopApp, isOnline } from './engine/syncEngine';
import { initNativeAndroidUI } from './engine/nativePlatform';

const INTRO_SESSION_KEY = 'suryacore_intro_seen_v1';
const PROTECTED_VIEWS = new Set(['levels', 'daily', 'store', 'inventory', 'music', 'profile']);

export function App() {
  const isDesktop = isDesktopApp();
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [save, setSave] = useState(() => loadSave());
  const [view, setView] = useState('home');
  const [selectedMode, setSelectedMode] = useState('normal');
  const [activeLevel, setActiveLevel] = useState(1);
  const [restartSeed, setRestartSeed] = useState(0);
  const [lastOutcome, setLastOutcome] = useState(null);
  const [online, setOnline] = useState(() => isOnline());
  const [pendingSync, setPendingSync] = useState(() => getPendingSyncCount());
  const [justSynced, setJustSynced] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(() => {
    try {
      return !sessionStorage.getItem(INTRO_SESSION_KEY);
    } catch {
      return true;
    }
  });

  // Restore session, load shared remote game_config & check incremental updates!
  useEffect(() => {
    let mounted = true;
    initNativeAndroidUI().catch(() => {});
    (async () => {
      loadRemoteGameConfig().catch(() => {});
      const active = await getActiveSession();
      if (mounted && active) {
        setSession(active);
        const userSave = await loadUserSave(active);
        if (mounted && userSave) setSave(userSave);
        setPendingSync(getPendingSyncCount(active.id));
      }
      if (mounted) setAuthReady(true);

      // Automatic background check for shared updates on Windows Desktop
      if (mounted && isDesktopApp() && window.suryacoreDesktop?.updateCheck && isOnline()) {
        window.suryacoreDesktop
          .updateCheck(getUpdateManifestUrl())
          .then((res) => {
            if (mounted && res?.ok) setUpdateInfo(res);
          })
          .catch(() => {});
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Track online / offline connectivity live & automatically flush pending sync queue!
  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      loadRemoteGameConfig().catch(() => {});
      if (session) {
        saveUserProgress(session, save)
          .then((res) => {
            if (res?.status === 'completed') {
              if (res.save) setSave(res.save);
              setPendingSync(0);
              setJustSynced(true);
              setTimeout(() => setJustSynced(false), 3500);
            } else {
              setPendingSync(getPendingSyncCount(session.id));
            }
          })
          .catch(() => {});
      }
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [session, save]);

  useEffect(() => {
    audioManager.applySettings(save.settings);
  }, [save.settings]);

  useEffect(() => {
    const unlock = () => audioManager.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (showIntro) return;
    if (view === 'store' || view === 'inventory') {
      audioManager.playMusic('store');
    } else if (view !== 'battle' && view !== 'results') {
      audioManager.playMusic('menu');
    }
  }, [view, showIntro]);

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore
    }
    setShowIntro(false);
  }, []);

  const navigate = useCallback(
    (nextView) => {
      audioManager.unlock();
      audioManager.playUiClick();
      // Guest access gating on website: protect full features behind login!
      if (!session && PROTECTED_VIEWS.has(nextView)) {
        setView('auth');
        return;
      }
      setView(nextView);
    },
    [session]
  );

  const persistCurrent = useCallback(
    (updated) => {
      if (!online) setPendingSync((n) => Math.max(1, n));
      saveUserProgress(session, updated)
        .then((res) => {
          if (res?.status === 'completed') {
            setPendingSync(0);
            setJustSynced(true);
            setTimeout(() => setJustSynced(false), 3200);
          } else if (res?.status === 'pending') {
            setPendingSync(getPendingSyncCount(session?.id));
          }
        })
        .catch(() => {});
    },
    [session, online]
  );

  const commitSave = useCallback(
    (next) => {
      setSave(next);
      persistCurrent(next);
    },
    [persistCurrent]
  );

  const updateSettings = useCallback(
    (nextSettings) => {
      setSave((prev) => {
        const updated = { ...prev, settings: nextSettings };
        persistCurrent(updated);
        return updated;
      });
    },
    [persistCurrent]
  );

  const toggleMute = useCallback(() => {
    audioManager.unlock();
    setSave((prev) => {
      const updated = {
        ...prev,
        settings: { ...prev.settings, musicMuted: !prev.settings.musicMuted },
      };
      persistCurrent(updated);
      return updated;
    });
  }, [persistCurrent]);

  const startBattle = useCallback(
    (mode, levelNum = 1) => {
      audioManager.unlock();
      audioManager.playUiClick();
      // Guest Demo: strictly Level 1 Normal only!
      if (!session) {
        if (isDesktop) {
          setView('auth');
          return;
        }
        setSelectedMode('normal');
        setActiveLevel(1);
        setRestartSeed((s) => s + 1);
        setView('battle');
        return;
      }
      setSelectedMode(mode);
      setActiveLevel(levelNum);
      setRestartSeed((s) => s + 1);
      setView('battle');
    },
    [session, isDesktop]
  );

  const handlePlayNow = useCallback(() => {
    if (!session) {
      startBattle('normal', 1);
      return;
    }
    const targetLevel = Math.max(1, save.unlockedLevel);
    startBattle(selectedMode, selectedMode === 'normal' ? targetLevel : 1);
  }, [session, save.unlockedLevel, selectedMode, startBattle]);

  const handleBattleEnd = useCallback(
    (result) => {
      setSave((prev) => {
        const outcome = recordBattleResult(prev, result);
        // Merge completed sentence IDs so Web, Windows & Android never repeat them!
        const nextIds = Array.from(
          new Set([...(outcome.save.completedSentenceIds || []), ...(result.completedSentenceIds || [])])
        ).slice(-5000);
        const withSentences = { ...outcome.save, completedSentenceIds: nextIds };
        if (session) persistCurrent(withSentences);
        setLastOutcome({ result, ...outcome, save: withSentences });
        return withSentences;
      });
      setView('results');
    },
    [persistCurrent, session]
  );

  const handleClaimLogin = useCallback(() => {
    const res = claimDailyLogin(save);
    if (res.ok) {
      audioManager.playCoin();
      commitSave(res.save);
    }
    return res;
  }, [save, commitSave]);

  const handleClaimMilestone = useCallback(
    (days) => {
      const res = claimStreakMilestone(save, days);
      if (res.ok) {
        audioManager.playComboMilestone(50);
        commitSave(res.save);
      }
      return res;
    },
    [save, commitSave]
  );

  const handleBuyWeapon = useCallback(
    (id) => {
      const res = purchaseWeapon(save, id);
      if (res.ok) {
        audioManager.playPurchase();
        commitSave(res.save);
      }
      return res;
    },
    [save, commitSave]
  );

  const handleEquipWeapon = useCallback(
    (id) => {
      const res = equipWeapon(save, id);
      if (res.ok) {
        audioManager.playKatanaDraw();
        commitSave(res.save);
      }
      return res;
    },
    [save, commitSave]
  );

  const handleUnequipWeapon = useCallback(() => {
    const res = unequipWeapon(save);
    audioManager.playUiClick();
    commitSave(res.save);
  }, [save, commitSave]);

  const handleUpgradeWeapon = useCallback(
    (id, statKey) => {
      const res = upgradeWeapon(save, id, statKey);
      if (res.ok) {
        audioManager.playComboMilestone(25);
        commitSave(res.save);
      }
      return res;
    },
    [save, commitSave]
  );

  const handlePlayChallenge = useCallback(
    (mode) => {
      if (mode === 'boss') {
        const nextBoss = Math.max(10, Math.ceil((save.unlockedLevel || 1) / 5) * 5);
        startBattle('normal', Math.min(save.unlockedLevel || 1, nextBoss));
      } else {
        startBattle(mode, Math.max(1, save.unlockedLevel || 1));
      }
    },
    [save.unlockedLevel, startBattle]
  );

  const handleAuthenticated = useCallback(async (newSession) => {
    setSession(newSession);
    const loaded = await loadUserSave(newSession);
    if (loaded) setSave(loaded);
    setView('home');
  }, []);

  const handleLogout = useCallback(async () => {
    await logoutUser();
    setSession(null);
    setSave(loadSave());
    setView('home');
  }, []);

  const handleUpdateName = useCallback(
    (name) => {
      setSave((prev) => {
        const updated = { ...prev, playerName: name };
        persistCurrent(updated);
        return updated;
      });
    },
    [persistCurrent]
  );

  const handleResetProgress = useCallback(() => {
    const fresh = resetSave();
    persistCurrent(fresh);
    setSave(fresh);
    setActiveLevel(1);
    setView('home');
  }, [persistCurrent]);

  const syncBadge = getSyncBadge({
    online,
    pendingCount: pendingSync,
    justSynced,
    updateAvailable: Boolean(updateInfo?.updateAvailable),
  });

  // Show cinematic 3D stickman intro once per session
  if (showIntro) {
    return (
      <SuryaCoreIntro
        onFinish={finishIntro}
        reducedMotion={save.settings.reducedMotion}
        settings={save.settings}
        onUpdateSettings={updateSettings}
      />
    );
  }

  // WINDOWS DESKTOP APP: Require authentication — zero guest gameplay!
  if (isDesktop && authReady && !session) {
    return (
      <div className="app-shell">
        <AuthScreen onAuthenticated={handleAuthenticated} onBack={() => {}} />
      </div>
    );
  }

  return (
    <div className="app-shell">
      {view !== 'home' && view !== 'battle' && (
        <nav className="top-nav" aria-label="Main navigation">
          <button type="button" className="nav-brand" onClick={() => navigate('home')}>
            <img
              src="./typing-warrior-logo.png"
              alt="Typing Warrior logo"
              className="nav-brand-logo"
            />
            TYPING WARRIOR
          </button>

          <div className="nav-links">
            <button type="button" className={`nav-link ${view === 'levels' ? 'active' : ''}`} onClick={() => navigate('levels')}>
              <Swords size={15} /> Game
            </button>
            <button type="button" className={`nav-link ${view === 'daily' ? 'active' : ''}`} onClick={() => navigate('daily')}>
              <Flame size={15} /> Streaks
            </button>
            <button type="button" className={`nav-link ${view === 'store' ? 'active' : ''}`} onClick={() => navigate('store')}>
              <ShoppingBag size={15} /> Store
            </button>
            <button type="button" className={`nav-link ${view === 'inventory' ? 'active' : ''}`} onClick={() => navigate('inventory')}>
              <Backpack size={15} /> Armory
            </button>
            <button type="button" className={`nav-link ${view === 'music' ? 'active' : ''}`} onClick={() => navigate('music')}>
              <Music size={15} /> Audio
            </button>
            <button type="button" className={`nav-link ${view === 'profile' ? 'active' : ''}`} onClick={() => navigate('profile')}>
              <User size={15} /> Profile
            </button>
            <button type="button" className={`nav-link ${view === 'settings' ? 'active' : ''}`} onClick={() => navigate('settings')}>
              <Settings size={15} /> Settings
            </button>
            <button type="button" className={`nav-link ${view === 'home' ? 'active' : ''}`} onClick={() => navigate('home')}>
              <Home size={15} /> Home
            </button>
          </div>

          <div className="nav-right">
            <button
              type="button"
              className="sync-status-pill"
              style={{
                color: syncBadge.color,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 6px',
              }}
              title={syncBadge.detail}
              onClick={() => setUpdateOpen(true)}
            >
              ● {syncBadge.label}
            </button>
            {!isDesktop && (
              <button type="button" className="btn btn-icon btn-ghost" onClick={() => setDownloadOpen(true)} title="Download Windows App" aria-label="Download for Windows">
                <Download size={15} />
              </button>
            )}
            <button type="button" className="mini-rank-pill coin-hud-pill" onClick={() => navigate('store')} title="View Coin Balance & Store">
              <CoinCounter value={save.coins || 0} size={18} />
            </button>
            {session ? (
              <button type="button" className="btn btn-icon btn-ghost" onClick={handleLogout} title="Logout" aria-label="Logout">
                <LogOut size={15} />
              </button>
            ) : (
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px', fontSize: '0.82rem' }} onClick={() => navigate('auth')}>
                <LogIn size={14} /> Login
              </button>
            )}
            <button type="button" className="btn btn-icon btn-ghost" onClick={toggleMute} aria-label={save.settings.musicMuted ? 'Unmute music' : 'Mute music'}>
              {save.settings.musicMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </nav>
      )}

      {view === 'home' && (
        <HomeScreen
          save={save}
          selectedMode={selectedMode}
          onSelectMode={(m) => {
            audioManager.unlock();
            audioManager.playUiClick();
            setSelectedMode(m);
          }}
          onPlayNow={handlePlayNow}
          onNavigate={navigate}
          session={session}
          onOpenDownload={() => setDownloadOpen(true)}
          onReplayIntro={() => setShowIntro(true)}
          isDesktop={isDesktop}
          syncBadge={syncBadge}
        />
      )}

      {view === 'auth' && (
        <AuthScreen onAuthenticated={handleAuthenticated} onBack={() => navigate('home')} />
      )}

      {view === 'levels' && (
        <LevelSelectScreen save={save} onStartLevel={(lvl) => startBattle('normal', lvl)} />
      )}

      {view === 'daily' && (
        <DailyStreakScreen
          save={save}
          onClaimLogin={handleClaimLogin}
          onClaimMilestone={handleClaimMilestone}
          onPlayChallenge={handlePlayChallenge}
        />
      )}

      {view === 'store' && (
        <StoreScreen save={save} onBuyWeapon={handleBuyWeapon} onEquipWeapon={handleEquipWeapon} />
      )}

      {view === 'inventory' && (
        <InventoryScreen
          save={save}
          onEquipWeapon={handleEquipWeapon}
          onUnequipWeapon={handleUnequipWeapon}
          onUpgradeWeapon={handleUpgradeWeapon}
        />
      )}

      {view === 'music' && (
        <MusicPlayerScreen save={save} onUpdateSettings={updateSettings} />
      )}

      {view === 'battle' && (
        <BattleScreen
          mode={selectedMode}
          levelNumber={activeLevel}
          save={save}
          userId={session?.id || null}
          onToggleMute={toggleMute}
          onBattleEnd={handleBattleEnd}
          onExitHome={() => navigate('home')}
          onRestartRequested={restartSeed}
        />
      )}

      {view === 'results' && (
        <ResultsScreen
          outcome={lastOutcome}
          save={save}
          onRetry={() => startBattle(selectedMode, activeLevel)}
          onNextLevel={() => (session ? startBattle('normal', activeLevel + 1) : navigate('auth'))}
          onSelectLevels={() => navigate(session ? 'levels' : 'auth')}
          onHome={() => navigate('home')}
        />
      )}

      {view === 'profile' && (
        <ProfileScreen
          save={save}
          onUpdateName={handleUpdateName}
          session={session}
          onOpenAuth={() => navigate('auth')}
          onLogout={handleLogout}
        />
      )}

      {view === 'settings' && (
        <SettingsScreen
          save={save}
          onUpdateSettings={updateSettings}
          onResetProgress={handleResetProgress}
          onReplayIntro={() => {
            audioManager.unlock();
            setShowIntro(true);
          }}
        />
      )}

      {view === 'howto' && (
        <HowToPlayScreen onStartBattle={() => startBattle(selectedMode, session ? Math.max(1, save.unlockedLevel) : 1)} />
      )}

      <DownloadModal open={downloadOpen} onClose={() => setDownloadOpen(false)} />
      <UpdateModal
        open={updateOpen}
        onClose={() => setUpdateOpen(false)}
        initialCheck={updateInfo}
        onUpdateStateChanged={(info) => setUpdateInfo((prev) => ({ ...(prev || {}), ...info }))}
      />
    </div>
  );
}

export default App;
