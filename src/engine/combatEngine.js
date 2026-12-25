// Combat engine: fair, responsive damage calculation with WPM scaling bands,
// accuracy power bonuses, combo multipliers, critical hits, and defensive parries.

export const DIFFICULTY_MODS = {
  easy: { enemyDamageMult: 0.72, enemySpeedMult: 0.85, playerDamageMult: 1.18, xpMult: 0.85 },
  normal: { enemyDamageMult: 1.0, enemySpeedMult: 1.0, playerDamageMult: 1.0, xpMult: 1.0 },
  hard: { enemyDamageMult: 1.28, enemySpeedMult: 1.18, playerDamageMult: 0.92, xpMult: 1.35 },
};

export function getWpmBand(wpm) {
  if (wpm < 20) return { label: 'SLOW', speedBonus: 0.85, dmgMult: 0.88, critBonus: 0, enemyPressure: 1.22 };
  if (wpm < 40) return { label: 'STEADY', speedBonus: 1.0, dmgMult: 1.0, critBonus: 0.04, enemyPressure: 1.0 };
  if (wpm < 60) return { label: 'SWIFT', speedBonus: 1.18, dmgMult: 1.16, critBonus: 0.1, enemyPressure: 0.92 };
  if (wpm < 90) return { label: 'BLAZING', speedBonus: 1.35, dmgMult: 1.34, critBonus: 0.2, enemyPressure: 0.85 };
  return { label: 'GODSPEED', speedBonus: 1.55, dmgMult: 1.52, critBonus: 0.34, enemyPressure: 0.78 };
}

export function calculatePlayerAttack({
  word,
  wpm,
  accuracy,
  combo,
  milestone,
  difficulty = 'normal',
  enemyIsWindingUp = false,
  targetWpm = 25,
  targetAccuracy = 85,
  weaponStats = null,
}) {
  const diff = DIFFICULTY_MODS[difficulty] || DIFFICULTY_MODS.normal;
  const band = getWpmBand(wpm);

  // Skill check vs level target: slow or sloppy typing deals noticeably weaker blows!
  const wpmRatio = Math.max(0.55, Math.min(1.45, wpm / Math.max(20, targetWpm)));
  const accPenalty = accuracy < targetAccuracy - 10 ? 0.62 : accuracy < targetAccuracy ? 0.84 : 1.08;

  // Base damage scales gently with word length & difficulty + equipped weapon (capped to preserve typing skill priority!)
  const hasDigits = /\d/.test(word);
  const lengthBonus = Math.min(12, Math.max(0, word.length - 3) * 1.2);
  const complexityBonus = hasDigits ? 3.5 : 0;
  const weaponAtkBonus = weaponStats ? Math.min(28, (weaponStats.attackBonus || 0) * 0.36) : 0;

  const baseDamage = (9.5 + lengthBonus + complexityBonus + weaponAtkBonus) * wpmRatio * accPenalty;

  // Accuracy multiplier (high precision hits harder!)
  const accMult =
    accuracy >= 98 ? 1.38 :
    accuracy >= 95 ? 1.24 :
    accuracy >= 90 ? 1.12 :
    accuracy >= 80 ? 1.0 :
    0.82;

  // Combo multiplier
  const comboMult = 1 + Math.min(0.95, combo * 0.032);

  // Critical hit chance based on WPM band, accuracy & equipped weapon
  const weaponCrit = weaponStats ? Math.min(0.18, (weaponStats.critBonus || 0) * 0.5) : 0;
  const critChance = Math.min(0.68, band.critBonus + weaponCrit + (accuracy >= 96 ? 0.12 : 0) + (combo >= 10 ? 0.08 : 0));
  const isCrit = Boolean(Math.random() < critChance || (milestone && milestone.special));

  let totalDamage = baseDamage * band.dmgMult * accMult * comboMult * diff.playerDamageMult;

  if (milestone?.special) {
    totalDamage += milestone.bonusDamage;
  }
  if (isCrit) {
    totalDamage *= milestone?.count >= 50 ? 1.85 : milestone?.count >= 25 ? 1.6 : 1.45;
  }

  // Counter-hit bonus when striking during an enemy windup!
  const isCounter = enemyIsWindingUp;
  if (isCounter) {
    totalDamage *= 1.22;
  }

  totalDamage = Math.max(8, Math.round(totalDamage));

  // Pick crisp animation type
  let anim = 'punch';
  if (milestone?.count >= 50) {
    anim = 'special';
  } else if (milestone?.count >= 25) {
    anim = 'special';
  } else if (isCrit) {
    anim = word.length >= 6 ? 'uppercut' : 'kick';
  } else {
    const roll = combo % 3;
    anim = roll === 0 ? 'uppercut' : roll === 1 ? 'punch' : 'kick';
  }

  // Energy gained (0-100)
  const energyGain = Math.min(22, 6 + word.length * 0.8 + (isCrit ? 6 : 0));

  // Score points
  const scoreGain = Math.round(
    totalDamage * 4 + combo * 12 + (isCrit ? 80 : 0) + (isCounter ? 50 : 0) + (milestone?.special ? 300 : 0)
  );

  return {
    damage: totalDamage,
    isCrit,
    isCounter,
    anim,
    energyGain,
    scoreGain,
    band,
    attackPowerDisplay: Math.round(baseDamage * band.dmgMult * accMult * diff.playerDamageMult),
    milestone,
  };
}

export function calculateEnemyAttack({ enemy, wpm, accuracy, isSpecial = false, difficulty = 'normal' }) {
  const diff = DIFFICULTY_MODS[difficulty] || DIFFICULTY_MODS.normal;
  let dmg = enemy.damage * diff.enemyDamageMult;
  if (isSpecial) {
    dmg *= enemy.specialDamageMult || 1.5;
  }
  // High accuracy softens incoming grazing blows slightly (fair & rewarding)
  if (accuracy >= 96 && !isSpecial) {
    dmg *= 0.86;
  } else if (accuracy < 80) {
    dmg *= 1.15;
  }
  if (wpm < 20) {
    dmg *= 1.1;
  }
  return Math.max(1, Math.round(dmg));
}

export function calculateXpReward({ levelConfig, mode, won, wpm, accuracy, highestCombo, enemiesDefeated, difficulty = 'normal' }) {
  const diff = DIFFICULTY_MODS[difficulty] || DIFFICULTY_MODS.normal;
  if (mode === 'timeAttack') {
    const base = Math.round(enemiesDefeated * 20 + wpm * 2.2 + accuracy * 1.4 + highestCombo * 4);
    return Math.round(Math.max(40, base * diff.xpMult));
  }
  if (mode === 'endless') {
    const base = Math.round(enemiesDefeated * 95 + wpm * 2 + highestCombo * 5);
    return Math.round(Math.max(50, base * diff.xpMult));
  }
  const baseXp = levelConfig?.xpReward || 120;
  const winFactor = won ? 1.0 : 0.25;
  const perfBonus = Math.round(wpm * 1.6 + Math.max(0, accuracy - 70) * 2.2 + highestCombo * 3.5);
  const bossBonus = won && levelConfig?.isBoss ? 150 : 0;
  return Math.round(Math.max(25, (baseXp * winFactor + perfBonus + bossBonus) * diff.xpMult));
}

