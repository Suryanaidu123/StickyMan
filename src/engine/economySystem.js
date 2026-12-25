// Strict One-Time Coin Reward Economy, Weapon Transactions & Audit Ledger.
// GUARANTEES:
// - Each normal/elite/boss/legendary level awards completion coins EXACTLY ONCE per player!
// - Replaying any already-claimed level awards ZERO completion coins.
// - Atomic ledger entry recorded for every coin earned or spent.
// - Zero negative balances, zero duplicate claims (login, milestone, challenge, achievement, weapon).

import { ACHIEVEMENTS, DAILY_CHALLENGES, getTodayKey, getYesterdayKey, STREAK_MILESTONES } from '../data/dailyChallenges';
import { getUpgradeCost, getWeaponById, MAX_UPGRADE_LEVEL } from '../data/weapons';

// Precious first-time level reward curve: L1=100, L2=150, L3=200, ... (+ bonuses for Elites/Bosses/Legendaries!)
export function getFirstTimeLevelCoinReward(level = 1, { isElite = false, isBoss = false, isLegendary = false } = {}) {
  const base = 50 + Math.max(1, level) * 50;
  const tierBonus = isLegendary ? 500 : isBoss ? 220 : isElite ? 100 : 0;
  return base + tierBonus;
}

export function appendCoinTx(save, { type, amount, source, level = null, label, firstTime = false }) {
  if (!amount || amount <= 0) return Array.isArray(save.coinHistory) ? save.coinHistory : [];
  const entry = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type, // 'earn' | 'spend'
    amount: Math.round(amount),
    source,
    level,
    label,
    firstTime,
    date: new Date().toISOString(),
  };
  return [entry, ...(Array.isArray(save.coinHistory) ? save.coinHistory : [])].slice(0, 120);
}

// Strict ONE-TIME level completion coin payout!
export function evaluateLevelCoinReward(save, { mode, level, won, isElite, isBoss, isLegendary }) {
  if (mode !== 'normal') {
    // Endless / Time Attack only reward modest bonus on genuine victories
    const coins = won ? 25 : 0;
    return { coins, alreadyClaimed: false, firstTime: won };
  }
  if (!won) {
    return { coins: 0, alreadyClaimed: false, firstTime: false };
  }
  const claimed = Array.isArray(save.claimedLevelRewards) ? save.claimedLevelRewards : [];
  if (claimed.includes(level)) {
    return { coins: 0, alreadyClaimed: true, firstTime: false };
  }
  return {
    coins: getFirstTimeLevelCoinReward(level, { isElite, isBoss, isLegendary }),
    alreadyClaimed: false,
    firstTime: true,
  };
}

export function getEquippedWeaponStats(save) {
  const weapon = getWeaponById(save?.equippedWeapon || 'fists');
  const upg = save?.weaponUpgrades?.[weapon.id] || { damage: 0, speed: 0, crit: 0, special: 0 };
  return {
    weapon,
    upgrades: upg,
    attackBonus: weapon.attackBonus + (upg.damage || 0) * 4,
    speedBonus: weapon.speedBonus + (upg.speed || 0) * 0.03,
    critBonus: Math.min(0.42, weapon.critBonus + (upg.crit || 0) * 0.02),
    specialMult: 1 + (upg.special || 0) * 0.05,
    playerStrength: Math.round(100 + weapon.attackBonus * 2 + (upg.damage || 0) * 8 + (save?.unlockedLevel || 1) * 5),
  };
}

export function claimDailyLogin(save, todayKey = getTodayKey()) {
  const claimedDates = Array.isArray(save.claimedLoginDates) ? save.claimedLoginDates : [];
  if (claimedDates.includes(todayKey)) {
    return { ok: false, error: 'Daily login reward already claimed today.', save };
  }

  const yesterday = getYesterdayKey();
  const prevStreak = save.dailyStreak || 0;
  const nextStreak = save.lastLoginDate === yesterday ? prevStreak + 1 : 1;
  const loginCoins = Math.min(140, 45 + nextStreak * 5);

  const nextSave = {
    ...save,
    coins: Math.max(0, (save.coins || 0) + loginCoins),
    totalCoinsEarned: (save.totalCoinsEarned || 0) + loginCoins,
    dailyStreak: nextStreak,
    longestStreak: Math.max(save.longestStreak || 0, nextStreak),
    lastLoginDate: todayKey,
    claimedLoginDates: [...claimedDates, todayKey].slice(-180),
    coinHistory: appendCoinTx(save, {
      type: 'earn',
      amount: loginCoins,
      source: 'daily_login',
      label: `Daily Login (Day ${nextStreak})`,
    }),
  };

  return { ok: true, coinsAwarded: loginCoins, streak: nextStreak, save: nextSave };
}

export function claimStreakMilestone(save, days) {
  const milestone = STREAK_MILESTONES.find((m) => m.days === days);
  if (!milestone) return { ok: false, error: 'Invalid milestone.', save };
  const claimed = Array.isArray(save.claimedMilestones) ? save.claimedMilestones : [];
  if (claimed.includes(days)) {
    return { ok: false, error: 'Milestone already claimed.', save };
  }
  if ((save.longestStreak || 0) < days && (save.dailyStreak || 0) < days) {
    return { ok: false, error: `Reach a ${days}-day streak to unlock.`, save };
  }

  const nextSave = {
    ...save,
    coins: Math.max(0, (save.coins || 0) + milestone.coins),
    totalCoinsEarned: (save.totalCoinsEarned || 0) + milestone.coins,
    claimedMilestones: [...claimed, days],
    coinHistory: appendCoinTx(save, {
      type: 'earn',
      amount: milestone.coins,
      source: 'streak_milestone',
      label: `${days}-Day Streak Milestone`,
    }),
  };
  return { ok: true, coinsAwarded: milestone.coins, save: nextSave };
}

export function evaluateDailyChallengesFromBattle(save, battleResult, todayKey = getTodayKey()) {
  const doneMap = { ...(save.dailyChallengesDone || {}) };
  const todayDone = new Set(doneMap[todayKey] || []);
  const newlyCompleted = [];

  for (const ch of DAILY_CHALLENGES) {
    if (!todayDone.has(ch.id) && ch.check(battleResult)) {
      todayDone.add(ch.id);
      newlyCompleted.push(ch);
    }
  }

  doneMap[todayKey] = Array.from(todayDone);
  let nextSave = { ...save, dailyChallengesDone: doneMap };
  let bonusCoins = 0;

  for (const ch of newlyCompleted) {
    bonusCoins += ch.coins;
    nextSave = {
      ...nextSave,
      coins: Math.max(0, (nextSave.coins || 0) + ch.coins),
      totalCoinsEarned: (nextSave.totalCoinsEarned || 0) + ch.coins,
      coinHistory: appendCoinTx(nextSave, {
        type: 'earn',
        amount: ch.coins,
        source: 'daily_challenge',
        label: `Daily: ${ch.title}`,
      }),
    };
  }

  return { newlyCompleted, bonusCoins, save: nextSave };
}

export function evaluateAchievements(save) {
  const unlocked = new Set(save.claimedAchievementIds || []);
  const newlyUnlocked = [];
  let bonusCoins = 0;
  let nextSave = { ...save };

  for (const ach of ACHIEVEMENTS) {
    if (!unlocked.has(ach.id) && ach.check(nextSave)) {
      unlocked.add(ach.id);
      newlyUnlocked.push(ach);
      bonusCoins += ach.coins;
      nextSave = {
        ...nextSave,
        coins: Math.max(0, (nextSave.coins || 0) + ach.coins),
        totalCoinsEarned: (nextSave.totalCoinsEarned || 0) + ach.coins,
        coinHistory: appendCoinTx(nextSave, {
          type: 'earn',
          amount: ach.coins,
          source: 'achievement',
          label: `Achievement: ${ach.title}`,
        }),
      };
    }
  }

  return {
    newlyUnlocked,
    bonusCoins,
    save: { ...nextSave, claimedAchievementIds: Array.from(unlocked) },
  };
}

export function purchaseWeapon(save, weaponId) {
  const weapon = getWeaponById(weaponId);
  if (!weapon || weapon.id !== weaponId) return { ok: false, error: 'Weapon not found.', save };

  const owned = Array.isArray(save.ownedWeapons) ? save.ownedWeapons : ['fists'];
  if (owned.includes(weaponId)) return { ok: false, error: 'You already own this weapon.', save };
  if ((save.unlockedLevel || 1) < weapon.unlockLevel) {
    return { ok: false, error: `Requires Level ${weapon.unlockLevel}.`, save };
  }
  const balance = Math.max(0, save.coins || 0);
  if (balance < weapon.price) {
    return { ok: false, error: `Need ${(weapon.price - balance).toLocaleString()} more coins.`, save };
  }

  const nextSave = {
    ...save,
    coins: balance - weapon.price,
    ownedWeapons: [...owned, weaponId],
    coinHistory: appendCoinTx(save, {
      type: 'spend',
      amount: weapon.price,
      source: 'weapon_purchase',
      label: `Bought ${weapon.name}`,
    }),
  };
  return { ok: true, weapon, save: evaluateAchievements(nextSave).save };
}

export function equipWeapon(save, weaponId) {
  const owned = Array.isArray(save.ownedWeapons) ? save.ownedWeapons : ['fists'];
  if (!owned.includes(weaponId)) return { ok: false, error: 'Purchase this weapon first.', save };
  return { ok: true, save: { ...save, equippedWeapon: weaponId } };
}

export function unequipWeapon(save) {
  return { ok: true, save: { ...save, equippedWeapon: 'fists' } };
}

export function upgradeWeapon(save, weaponId, statKey) {
  const owned = Array.isArray(save.ownedWeapons) ? save.ownedWeapons : ['fists'];
  if (!owned.includes(weaponId)) return { ok: false, error: 'Weapon not owned.', save };
  const weapon = getWeaponById(weaponId);
  const allUpgrades = { ...(save.weaponUpgrades || {}) };
  const current = { damage: 0, speed: 0, crit: 0, special: 0, ...(allUpgrades[weaponId] || {}) };
  const curLvl = current[statKey] || 0;
  if (curLvl >= MAX_UPGRADE_LEVEL) return { ok: false, error: 'Stat is maxed out!', save };

  const cost = getUpgradeCost(statKey, curLvl);
  const balance = Math.max(0, save.coins || 0);
  if (balance < cost) return { ok: false, error: `Need ${(cost - balance).toLocaleString()} more coins.`, save };

  current[statKey] = curLvl + 1;
  allUpgrades[weaponId] = current;
  return {
    ok: true,
    cost,
    newLevel: curLvl + 1,
    save: {
      ...save,
      coins: balance - cost,
      weaponUpgrades: allUpgrades,
      coinHistory: appendCoinTx(save, {
        type: 'spend',
        amount: cost,
        source: 'weapon_upgrade',
        label: `Upgraded ${weapon.name} (${statKey} Lv${curLvl + 1})`,
      }),
    },
  };
}
