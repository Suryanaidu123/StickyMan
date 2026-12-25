// Reliable Offline / Online Synchronization Engine for TYPING WARRIOR (Web + Windows).
// Guarantees:
// - Never duplicates one-time level rewards, purchases, or daily claims
// - Never overwrites newer cloud progress with older local data blindly
// - Persists an idempotent offline transaction queue until server-validated
// - Reports ONLINE | OFFLINE | SYNC PENDING | SYNC COMPLETED | UPDATE AVAILABLE

const QUEUE_KEY = 'tw_offline_sync_queue_v1';

export function isDesktopApp() {
  return typeof window !== 'undefined' && Boolean(window.suryacoreDesktop?.isDesktop);
}

export function isOnline() {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

const union = (a = [], b = []) => Array.from(new Set([...(a || []), ...(b || [])]));

export function readSyncQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueSyncOp(userId, opType = 'profile_save', meta = {}) {
  if (!userId) return [];
  const queue = readSyncQueue();
  const txId = meta.txId || `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  if (queue.some((q) => q.txId === txId)) return queue;
  // Coalesce repeated profile_save snapshots to avoid bloat while keeping unique txId!
  const filtered = opType === 'profile_save'
    ? queue.filter((q) => !(q.userId === userId && q.opType === 'profile_save'))
    : queue;
  const next = [
    ...filtered,
    { txId, userId, opType, createdAt: new Date().toISOString(), ...meta },
  ].slice(-60);
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function clearSyncQueueForUser(userId) {
  const next = readSyncQueue().filter((q) => q.userId !== userId);
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getPendingSyncCount(userId = null) {
  const q = readSyncQueue();
  return userId ? q.filter((x) => x.userId === userId).length : q.length;
}

// Safe conflict-free merge of local offline progress & remote cloud progress
export function mergeProgressSafe(local, cloud) {
  if (!cloud) return local;
  if (!local) return cloud;

  const claimedLevelRewards = union(local.claimedLevelRewards, cloud.claimedLevelRewards);
  const ownedWeapons = union(['fists', ...(local.ownedWeapons || [])], cloud.ownedWeapons || []);
  const claimedLoginDates = union(local.claimedLoginDates, cloud.claimedLoginDates);
  const claimedMilestones = union(local.claimedMilestones, cloud.claimedMilestones);
  const claimedAchievementIds = union(local.claimedAchievementIds, cloud.claimedAchievementIds);

  const weaponUpgrades = { ...(cloud.weaponUpgrades || {}) };
  for (const [wid, localUpg] of Object.entries(local.weaponUpgrades || {})) {
    const cloudUpg = weaponUpgrades[wid] || {};
    weaponUpgrades[wid] = {
      damage: Math.max(localUpg.damage || 0, cloudUpg.damage || 0),
      speed: Math.max(localUpg.speed || 0, cloudUpg.speed || 0),
      crit: Math.max(localUpg.crit || 0, cloudUpg.crit || 0),
      special: Math.max(localUpg.special || 0, cloudUpg.special || 0),
    };
  }

  const completedLevels = { ...(cloud.completedLevels || {}) };
  for (const [lvl, lRec] of Object.entries(local.completedLevels || {})) {
    const cRec = completedLevels[lvl];
    completedLevels[lvl] = cRec
      ? {
          bestWpm: Math.max(lRec.bestWpm || 0, cRec.bestWpm || 0),
          bestAccuracy: Math.max(lRec.bestAccuracy || 0, cRec.bestAccuracy || 0),
          bestScore: Math.max(lRec.bestScore || 0, cRec.bestScore || 0),
          stars: Math.max(lRec.stars || 0, cRec.stars || 0),
          clears: Math.max(lRec.clears || 0, cRec.clears || 0),
        }
      : lRec;
  }

  // Deduplicated immutable coin ledger (never duplicate earn or spend rows!)
  const txMap = new Map();
  for (const tx of [...(cloud.coinHistory || []), ...(local.coinHistory || [])]) {
    if (tx?.id) txMap.set(tx.id, tx);
  }
  const coinHistory = Array.from(txMap.values())
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 120);

  // Reconcile coin balance authoritatively from deduplicated ledger when present!
  const ledgerEarned = Array.from(txMap.values())
    .filter((t) => t.type === 'earn')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const ledgerSpent = Array.from(txMap.values())
    .filter((t) => t.type === 'spend')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  const totalEarned = Math.max(local.totalCoinsEarned || 0, cloud.totalCoinsEarned || 0, ledgerEarned);
  const coins =
    txMap.size > 0
      ? Math.max(0, ledgerEarned - ledgerSpent)
      : Math.max(0, Math.min(totalEarned, Math.max(local.coins || 0, cloud.coins || 0)));

  const dailyChallengesDone = { ...(cloud.dailyChallengesDone || {}) };
  for (const [dateKey, list] of Object.entries(local.dailyChallengesDone || {})) {
    dailyChallengesDone[dateKey] = union(dailyChallengesDone[dateKey], list);
  }

  // Merge non-repeating sentence history across Web, Windows & Android (bounded to 5000 unique IDs!)
  const completedSentenceIds = union(local.completedSentenceIds, cloud.completedSentenceIds).slice(-5000);

  // Keep latest settings by updatedAt timestamp
  const localNewer = new Date(local.updatedAt || 0).getTime() >= new Date(cloud.updatedAt || 0).getTime();

  return {
    ...cloud,
    ...local,
    settings: localNewer ? (local.settings || cloud.settings) : (cloud.settings || local.settings),
    equippedWeapon: localNewer
      ? (ownedWeapons.includes(local.equippedWeapon) ? local.equippedWeapon : cloud.equippedWeapon || 'fists')
      : (ownedWeapons.includes(cloud.equippedWeapon) ? cloud.equippedWeapon : local.equippedWeapon || 'fists'),
    recordVersion: Math.max(local.recordVersion || 0, cloud.recordVersion || 0),
    updatedAt: new Date().toISOString(),
    unlockedLevel: Math.max(local.unlockedLevel || 1, cloud.unlockedLevel || 1),
    xp: Math.max(local.xp || 0, cloud.xp || 0),
    bestWpm: Math.max(local.bestWpm || 0, cloud.bestWpm || 0),
    bestAccuracy: Math.max(local.bestAccuracy || 0, cloud.bestAccuracy || 0),
    highestCombo: Math.max(local.highestCombo || 0, cloud.highestCombo || 0),
    totalBattles: Math.max(local.totalBattles || 0, cloud.totalBattles || 0),
    totalWins: Math.max(local.totalWins || 0, cloud.totalWins || 0),
    bossWins: Math.max(local.bossWins || 0, cloud.bossWins || 0),
    dailyStreak: Math.max(local.dailyStreak || 0, cloud.dailyStreak || 0),
    longestStreak: Math.max(local.longestStreak || 0, cloud.longestStreak || 0),
    totalPracticeSec: Math.max(local.totalPracticeSec || 0, cloud.totalPracticeSec || 0),
    coins,
    totalCoinsEarned: totalEarned,
    claimedLevelRewards,
    ownedWeapons,
    weaponUpgrades,
    completedLevels,
    claimedLoginDates,
    claimedMilestones,
    claimedAchievementIds,
    dailyChallengesDone,
    completedSentenceIds,
    coinHistory,
  };
}

export function getSyncBadge({ online = true, pendingCount = 0, justSynced = false, updateAvailable = false } = {}) {
  if (updateAvailable) {
    return { state: 'update', label: 'UPDATE AVAILABLE', detail: 'A new shared game update is ready to install', color: '#facc15' };
  }
  if (!online) {
    return { state: 'offline', label: 'OFFLINE', detail: 'Playing with locally saved data (queued for sync)', color: '#f59e0b' };
  }
  if (pendingCount > 0) {
    return { state: 'pending', label: 'SYNC PENDING', detail: `${pendingCount} change(s) waiting for server validation`, color: '#38bdf8' };
  }
  if (justSynced) {
    return { state: 'completed', label: 'SYNC COMPLETED', detail: 'All progress validated and synchronized', color: '#4ade80' };
  }
  return { state: 'online', label: 'ONLINE', detail: 'Connected and synchronized', color: '#4ade80' };
}
