// Persistent LocalStorage save system with strict one-time level reward tracking,
// complete coin transaction history, XP, rank ladder, weapons, daily streaks & settings.

import {
  appendCoinTx,
  evaluateAchievements,
  evaluateDailyChallengesFromBattle,
  evaluateLevelCoinReward,
} from './economySystem';

const STORAGE_KEY = 'typing_warrior_save_v1';

export const RANKS = [
  { name: 'Novice', minXp: 0, color: '#94a3b8' },
  { name: 'Apprentice', minXp: 350, color: '#38bdf8' },
  { name: 'Striker', minXp: 900, color: '#22d3ee' },
  { name: 'Vanguard', minXp: 1700, color: '#34d399' },
  { name: 'Shadow', minXp: 2800, color: '#a855f7' },
  { name: 'Warlord', minXp: 4400, color: '#f59e0b' },
  { name: 'Champion', minXp: 6500, color: '#f97316' },
  { name: 'Titan', minXp: 9200, color: '#f43f5e' },
  { name: 'Mythic', minXp: 13000, color: '#e879f9' },
  { name: 'Typing God', minXp: 18000, color: '#facc15' },
];

export const DEFAULT_SETTINGS = {
  masterVolume: 0.9,
  introMusicVolume: 0.85,
  musicVolume: 0.34,
  personalVolume: 0.28,
  sfxVolume: 0.72,
  typingVolume: 0.5,
  uiVolume: 0.55,
  typingSound: true,
  musicMuted: false,
  musicMode: 'game',
  quality: 'high',
  difficulty: 'normal',
  reducedMotion: false,
  arenaStyle: 'parallax',
};

export function createDefaultSave() {
  return {
    version: 3,
    playerName: 'CyberWarrior',
    xp: 0,
    unlockedLevel: 1,
    completedLevels: {},
    claimedLevelRewards: [], // STRICT ONE-TIME coin reward tracker per level!
    totalBattles: 0,
    totalWins: 0,
    bossWins: 0,
    eliteWins: 0,
    totalEnemiesDefeated: 0,
    totalPracticeSec: 0,
    bestWpm: 0,
    bestAccuracy: 0,
    highestCombo: 0,
    totalScore: 0,
    totalWordsTyped: 0,
    totalCharsTyped: 0,
    totalCorrectChars: 0,
    endlessBestScore: 0,
    endlessBestWave: 0,
    coins: 0,
    totalCoinsEarned: 0,
    coinHistory: [],
    ownedWeapons: ['fists'],
    equippedWeapon: 'fists',
    weaponUpgrades: {},
    dailyStreak: 0,
    longestStreak: 0,
    lastLoginDate: null,
    claimedLoginDates: [],
    claimedMilestones: [],
    dailyChallengesDone: {},
    claimedAchievementIds: [],
    completedSentenceIds: [], // Persistent unique FNV-1a hashes synced across Web/Windows/Android!
    timeAttackLeaderboard: [],
    history: [],
    tutorialSeen: false,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function getRankInfo(xp) {
  let current = RANKS[0];
  let next = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  const progress = next
    ? Math.min(1, Math.max(0, (xp - current.minXp) / (next.minXp - current.minXp)))
    : 1;
  return {
    rank: current.name,
    color: current.color,
    currentXp: xp,
    tierMinXp: current.minXp,
    nextRank: next ? next.name : 'MAX',
    nextRankXp: next ? next.minXp : current.minXp,
    progress,
    rankIndex: RANKS.indexOf(current) + 1,
  };
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    const base = createDefaultSave();
    return {
      ...base,
      ...parsed,
      coins: Math.max(0, Number(parsed.coins ?? 0)),
      claimedLevelRewards: Array.isArray(parsed.claimedLevelRewards) ? parsed.claimedLevelRewards : [],
      coinHistory: Array.isArray(parsed.coinHistory) ? parsed.coinHistory.slice(0, 120) : [],
      ownedWeapons: Array.isArray(parsed.ownedWeapons) && parsed.ownedWeapons.length > 0
        ? Array.from(new Set(['fists', ...parsed.ownedWeapons]))
        : ['fists'],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      completedLevels: parsed.completedLevels || {},
      weaponUpgrades: parsed.weaponUpgrades || {},
      claimedLoginDates: Array.isArray(parsed.claimedLoginDates) ? parsed.claimedLoginDates : [],
      claimedMilestones: Array.isArray(parsed.claimedMilestones) ? parsed.claimedMilestones : [],
      dailyChallengesDone: parsed.dailyChallengesDone || {},
      claimedAchievementIds: Array.isArray(parsed.claimedAchievementIds) ? parsed.claimedAchievementIds : [],
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 50) : [],
      timeAttackLeaderboard: Array.isArray(parsed.timeAttackLeaderboard)
        ? parsed.timeAttackLeaderboard.slice(0, 15)
        : [],
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
  return data;
}

export function resetSave() {
  const fresh = createDefaultSave();
  persistSave(fresh);
  return fresh;
}

export function calculateStars(accuracy, wpm, won) {
  if (!won) return 0;
  if (accuracy >= 95 && wpm >= 50) return 3;
  if (accuracy >= 88 && wpm >= 30) return 2;
  return 1;
}

export function recordBattleResult(currentSave, result) {
  let save = {
    ...currentSave,
    completedLevels: { ...currentSave.completedLevels },
    claimedLevelRewards: Array.isArray(currentSave.claimedLevelRewards) ? [...currentSave.claimedLevelRewards] : [],
    coinHistory: Array.isArray(currentSave.coinHistory) ? [...currentSave.coinHistory] : [],
    history: [...currentSave.history],
    timeAttackLeaderboard: [...currentSave.timeAttackLeaderboard],
  };

  const prevRank = getRankInfo(save.xp);
  save.xp += result.xpEarned || 0;
  const newRank = getRankInfo(save.xp);
  const rankedUp = newRank.rankIndex > prevRank.rankIndex;

  save.totalBattles += 1;
  save.totalPracticeSec = (save.totalPracticeSec || 0) + (result.duration || 0);
  if (result.won) {
    save.totalWins += 1;
    if (result.isBoss) save.bossWins = (save.bossWins || 0) + 1;
    if (result.isElite) save.eliteWins = (save.eliteWins || 0) + 1;
  }
  save.totalEnemiesDefeated += result.enemiesDefeated || (result.won ? 1 : 0);
  save.bestWpm = Math.max(save.bestWpm, result.wpm || 0);
  save.bestAccuracy = Math.max(save.bestAccuracy, result.accuracy || 0);
  save.highestCombo = Math.max(save.highestCombo, result.highestCombo || 0);
  save.totalScore += result.score || 0;
  save.totalWordsTyped += result.correctWords || 0;
  save.totalCharsTyped += result.totalChars || 0;
  save.totalCorrectChars += result.correctChars || 0;

  // STRICT ONE-TIME LEVEL COIN REWARD!
  const rewardEval = evaluateLevelCoinReward(save, result);
  const battleCoins = rewardEval.coins;
  if (battleCoins > 0) {
    save.coins = Math.max(0, (save.coins || 0) + battleCoins);
    save.totalCoinsEarned = (save.totalCoinsEarned || 0) + battleCoins;
    if (result.mode === 'normal' && rewardEval.firstTime) {
      save.claimedLevelRewards.push(result.level);
    }
    save.coinHistory = appendCoinTx(save, {
      type: 'earn',
      amount: battleCoins,
      source: result.mode === 'normal' ? 'level_first_clear' : result.mode,
      level: result.mode === 'normal' ? result.level : null,
      label:
        result.mode === 'normal'
          ? `Level ${result.level} First Clear`
          : `${result.mode === 'endless' ? 'Endless' : 'Time Attack'} Victory`,
      firstTime: rewardEval.firstTime,
    });
  }

  let unlockedNewLevel = null;

  if (result.mode === 'normal') {
    if (result.won) {
      const stars = calculateStars(result.accuracy, result.wpm, true);
      const prev = save.completedLevels[result.level];
      save.completedLevels[result.level] = {
        bestWpm: Math.max(prev?.bestWpm || 0, result.wpm),
        bestAccuracy: Math.max(prev?.bestAccuracy || 0, result.accuracy),
        bestScore: Math.max(prev?.bestScore || 0, result.score),
        stars: Math.max(prev?.stars || 0, stars),
        clears: (prev?.clears || 0) + 1,
      };
      if (save.unlockedLevel <= result.level) {
        save.unlockedLevel = result.level + 1;
        unlockedNewLevel = result.level + 1;
      }
    }
  } else if (result.mode === 'endless') {
    save.endlessBestScore = Math.max(save.endlessBestScore, result.score || 0);
    save.endlessBestWave = Math.max(save.endlessBestWave, result.waveReached || 1);
  } else if (result.mode === 'timeAttack') {
    save.timeAttackLeaderboard.push({
      playerName: save.playerName || 'CyberWarrior',
      score: result.score || 0,
      wpm: result.wpm || 0,
      accuracy: result.accuracy || 0,
      words: result.correctWords || 0,
      combo: result.highestCombo || 0,
      date: new Date().toISOString(),
    });
    save.timeAttackLeaderboard.sort((a, b) => b.score - a.score);
    save.timeAttackLeaderboard = save.timeAttackLeaderboard.slice(0, 15);
  }

  save.history.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    mode: result.mode,
    level: result.level,
    enemyName: result.enemyName,
    won: result.won,
    wpm: result.wpm,
    accuracy: result.accuracy,
    errors: result.errors,
    score: result.score,
    xpEarned: result.xpEarned,
    coinsEarned: battleCoins,
    rewardAlreadyClaimed: rewardEval.alreadyClaimed,
    highestCombo: result.highestCombo,
    duration: result.duration,
    date: new Date().toISOString(),
  });
  save.history = save.history.slice(0, 50);

  const chEval = evaluateDailyChallengesFromBattle(save, result);
  save = chEval.save;
  const achEval = evaluateAchievements(save);
  save = achEval.save;

  persistSave(save);
  return {
    save,
    unlockedNewLevel,
    rankedUp,
    prevRank,
    newRank,
    battleCoins,
    rewardAlreadyClaimed: rewardEval.alreadyClaimed,
    challengeBonusCoins: chEval.bonusCoins,
    challengesCompleted: chEval.newlyCompleted,
    achievementBonusCoins: achEval.bonusCoins,
    achievementsUnlocked: achEval.newlyUnlocked,
  };
}
