// Daily Streak milestones, 5 Daily Typing Challenges, and Career Achievements.

export const STREAK_MILESTONES = [
  { days: 7, label: '7-Day Warrior', coins: 350, badge: 'Bronze Flame' },
  { days: 14, label: '14-Day Veteran', coins: 800, badge: 'Silver Blade' },
  { days: 30, label: '30-Day Champion', coins: 2000, badge: 'Gold Crown' },
  { days: 100, label: '100-Day Legend', coins: 10000, badge: 'Mythic Eternal' },
];

export const DAILY_CHALLENGES = [
  {
    id: 'speed',
    title: 'Speed Challenge',
    desc: 'Reach 45+ WPM in any battle today.',
    coins: 90,
    mode: 'normal',
    check: (ctx) => ctx.wpm >= 45,
  },
  {
    id: 'accuracy',
    title: 'Accuracy Challenge',
    desc: 'Finish a battle with 94%+ typing accuracy.',
    coins: 110,
    mode: 'normal',
    check: (ctx) => ctx.accuracy >= 94,
  },
  {
    id: 'survival60',
    title: '60s Survival Blitz',
    desc: 'Complete a 60-second Time Attack battle.',
    coins: 120,
    mode: 'timeAttack',
    check: (ctx) => ctx.mode === 'timeAttack' && ctx.won,
  },
  {
    id: 'endurance',
    title: 'Sentence Endurance',
    desc: 'Complete 40+ words across a single run.',
    coins: 140,
    mode: 'endless',
    check: (ctx) => ctx.correctWords >= 40,
  },
  {
    id: 'daily_boss',
    title: 'Daily Boss Battle',
    desc: 'Defeat an Elite or Boss warrior today.',
    coins: 220,
    mode: 'boss',
    check: (ctx) => ctx.won && (ctx.isBoss || ctx.isElite),
  },
];

export const ACHIEVEMENTS = [
  { id: 'first_win', title: 'First Victory', desc: 'Win your very first battle.', coins: 80, check: (s) => s.totalWins >= 1 },
  { id: 'wpm_60', title: 'Swift Striker', desc: 'Reach 60 WPM.', coins: 150, check: (s) => s.bestWpm >= 60 },
  { id: 'wpm_90', title: 'Godspeed Typist', desc: 'Reach 90 WPM.', coins: 400, check: (s) => s.bestWpm >= 90 },
  { id: 'acc_98', title: 'Precision Master', desc: 'Achieve 98%+ accuracy.', coins: 200, check: (s) => s.bestAccuracy >= 98 },
  { id: 'boss_1', title: 'Boss Slayer', desc: 'Defeat a Major Boss.', coins: 300, check: (s) => (s.bossWins || 0) >= 1 },
  { id: 'streak_7', title: 'Dedicated Warrior', desc: 'Reach a 7-day daily streak.', coins: 350, check: (s) => (s.longestStreak || 0) >= 7 },
  { id: 'collector_5', title: 'Blade Collector', desc: 'Own 5 different weapons.', coins: 250, check: (s) => (s.ownedWeapons?.length || 1) >= 5 },
  { id: 'level_10', title: 'Arena Challenger', desc: 'Unlock Level 10.', coins: 220, check: (s) => s.unlockedLevel >= 10 },
  { id: 'level_25', title: 'Living Legend', desc: 'Unlock Level 25.', coins: 600, check: (s) => s.unlockedLevel >= 25 },
  { id: 'combo_25', title: 'Unstoppable Combo', desc: 'Hit a 25x word combo.', coins: 280, check: (s) => s.highestCombo >= 25 },
];

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getTodayKey(d);
}

export function getRecentCalendarDays(count = 28) {
  const out = [];
  const today = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({ key: getTodayKey(d), day: d.getDate(), weekday: d.toLocaleDateString('en-US', { weekday: 'short' })[0] });
  }
  return out;
}

