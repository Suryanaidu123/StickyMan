// Extreme Hardcore Enemy AI with:
// - 3-6 hit dynamic combo chains
// - Intelligent chase, dodge, consecutive block, and IMMEDIATE counterattack after blocking
// - Repeated-mistake punish lunges
// - Boss PHASE 2 (Enrage Mode) below 45% internal HP (strictly hidden from UI!)

import { DIFFICULTY_MODS } from './combatEngine';

const ENEMY_MOVES = ['punch', 'jab', 'kick', 'hook', 'lowkick', 'flying_kick', 'dash_punch', 'spin_kick'];

const BOSS_PATTERN_MOVES = {
  meteor_rush: ['dash_punch', 'flying_kick', 'ground_slam', 'hook'],
  shadow_flurry: ['jab', 'hook', 'dash_punch', 'spin_kick', 'uppercut'],
  spinning_barrage: ['spin_kick', 'flying_kick', 'roundhouse', 'kick'],
  iron_blitz: ['hook', 'punch', 'uppercut', 'ground_slam', 'dash_punch'],
};

// Real continuous adaptive enemy speed formula driven by live player WPM, accuracy & level.
export function computeAdaptiveEnemySpeed(baseSpeed = 1.0, playerWpm = 0, playerAccuracy = 100, level = 1) {
  const wpmFactor = Math.max(0, playerWpm) * 0.011;
  const levelFactor = Math.max(0, level) * 0.016;
  const accFactor = playerAccuracy >= 95 ? 0.16 : playerAccuracy >= 90 ? 0.08 : 0;
  return Math.min(3.4, Math.max(baseSpeed, baseSpeed + wpmFactor + levelFactor + accFactor));
}

export class EnemyAI {
  constructor(enemyConfig, difficulty = 'normal') {
    this.configure(enemyConfig, difficulty);
  }

  configure(enemyConfig, difficulty = 'normal') {
    this.config = enemyConfig;
    this.difficulty = difficulty;
    this.maxHp = enemyConfig.hp;
    this.hp = enemyConfig.hp;
    this.state = 'idle';
    this.stateTimer = 0;
    this.activeMove = 'punch';
    this.chainRemaining = 0;
    this.phase = 1; // Multi-phase Boss fighting: Phase 1 (100-66%) -> Phase 2 (66-33%) -> Phase 3 (<33%!)
    this.phase2Announced = false;
    this.phase3Announced = false;
    this.consecutiveHitsTaken = 0;
    this.mistakeStreak = 0;
    this.tactic = 'balanced'; // 'pressure' | 'balanced' | 'defensive' | 'combo_breaker'
    this.recentPlayerMoves = []; // Pattern memory for adaptive stronger enemies!
    this.retreatTimer = 0;
    this.adaptiveSpeed = enemyConfig.moveSpeed || 1.35;
    // Start immediately aggressive from Level 1 — no long opening idle!
    this.attackCooldown = Math.max(0.22, Math.min(0.45, enemyConfig.attackInterval * 0.34));
    this.specialCooldown = enemyConfig.specialName ? Math.max(2.2, enemyConfig.specialCooldown * 0.48) : 9999;
    this.telegraphDuration = enemyConfig.isBoss ? 0.44 : 0.34;
    this.hasStruckThisAnim = false;
    this.warningActive = false;
    this.state = 'run';
    this.stateTimer = 0.2;
  }

  resetHp() {
    this.hp = this.maxHp;
    this.phase = 1;
    this.phase2Announced = false;
    this.phase3Announced = false;
    this.chainRemaining = 0;
    this.consecutiveHitsTaken = 0;
    this.mistakeStreak = 0;
    this.tactic = 'balanced';
    this.recentPlayerMoves = [];
    this.retreatTimer = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.warningActive = false;
  }

  // Repeated mistakes trigger aggressive counter-lunges!
  onPlayerMistake() {
    this.mistakeStreak += 1;
    if (this.state === 'idle' || this.state === 'approach' || this.state === 'run') {
      const shave = this.mistakeStreak >= 2 ? 0.65 : 0.34;
      this.attackCooldown = Math.max(0.12, this.attackCooldown - shave);
    }
  }

  onPlayerCleanWord() {
    this.mistakeStreak = 0;
  }

  onDamaged(amount, isHeavy = false, isSpecial = false) {
    this.hp = Math.max(0, this.hp - amount);
    this.consecutiveHitsTaken += 1;

    if (this.hp <= 0) {
      this.state = 'defeat';
      this.stateTimer = 2.0;
      this.warningActive = false;
      this.chainRemaining = 0;
      return { defeated: true, countered: false, enteredPhase2: false };
    }

    // Multi-phase Boss & Legendary progression (strictly internal — HP never shown!)
    let enteredPhase2 = false;
    let enteredPhase3 = false;
    if (this.config.isBoss) {
      if (this.phase === 1 && this.hp <= this.maxHp * 0.66) {
        this.phase = 2;
        this.phase2Announced = true;
        enteredPhase2 = true;
        this.attackCooldown = 0.28;
        this.specialCooldown = Math.min(this.specialCooldown, 1.8);
      } else if (this.phase === 2 && this.hp <= this.maxHp * 0.33) {
        this.phase = 3;
        this.phase3Announced = true;
        enteredPhase3 = true;
        this.attackCooldown = 0.16;
        this.specialCooldown = Math.min(this.specialCooldown, 0.9);
      }
    }

    // Poise / Armor counter: after taking 3 hits in a row, enemy breaks out with an aggressive counter-combo!
    if (this.consecutiveHitsTaken >= 3 && !isSpecial && this.state !== 'attack' && this.state !== 'special_attack') {
      this.triggerCounterCombo();
      return { defeated: false, countered: false, enteredPhase2, enteredPhase3, armoredCounter: true };
    }

    const wasWinding = this.state === 'windup' || this.state === 'special_windup';
    const countered = wasWinding && (isHeavy || isSpecial) && Math.random() < 0.42;

    if (countered) {
      this.chainRemaining = 0;
      this.state = 'knockback';
      this.stateTimer = 0.24;
      this.warningActive = false;
      this.attackCooldown = Math.max(0.28, this.config.attackInterval * 0.35);
      return { defeated: false, countered: true, enteredPhase2, enteredPhase3 };
    }

    // Never freeze an active attack, windup, or special combo from light chip typing!
    if (
      this.state !== 'special_windup' &&
      this.state !== 'windup' &&
      this.state !== 'attack' &&
      this.state !== 'special_attack'
    ) {
      this.state = isHeavy || isSpecial ? 'knockback' : 'hit';
      this.stateTimer = isHeavy || isSpecial ? 0.2 : 0.1;
    }
    return { defeated: false, countered: false, enteredPhase2, enteredPhase3 };
  }

  // Trigger an immediate counterattack after blocking consecutive player strikes!
  triggerCounterCombo() {
    this.consecutiveHitsTaken = 0;
    this.chainRemaining = Math.min(3, this.config.comboChainMax || 3);
    this.state = 'attack';
    this.stateTimer = 0.28;
    this.hasStruckThisAnim = false;
    this.activeMove = Math.random() < 0.5 ? 'dash_punch' : 'flying_kick';
  }

  _pickMove() {
    const pattern = this.config.bossPattern && BOSS_PATTERN_MOVES[this.config.bossPattern];
    const pool = pattern || ENEMY_MOVES;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  _pickComboLength() {
    const min = this.config.comboChainMin || 2;
    const bonus = this.phase === 3 ? 2 : this.phase === 2 ? 1 : 0;
    const max = (this.config.comboChainMax || 4) + bonus;
    return Math.min(6, min + Math.floor(Math.random() * (max - min + 1)));
  }

  // True adaptive intelligence: learns repeated player move patterns & adjusts tactic!
  observePlayerAttack(moveId, wpm = 0, combo = 0) {
    if (moveId) {
      this.recentPlayerMoves.push(moveId);
      if (this.recentPlayerMoves.length > 8) this.recentPlayerMoves.shift();
    }
    if (combo >= 12) {
      this.tactic = 'combo_breaker';
    } else if (wpm >= 60) {
      this.tactic = 'defensive';
    } else if (wpm < 30) {
      this.tactic = 'pressure';
    } else {
      this.tactic = 'balanced';
    }
  }

  getAdaptedDefenseChance(moveId) {
    const repeats = this.recentPlayerMoves.filter((m) => m === moveId).length;
    const learnSkill = Math.min(1, 0.25 + (this.config.level || 1) * 0.025);
    const repeatAdapt = repeats >= 2 ? (repeats - 1) * 0.1 * learnSkill : 0;
    const tacticBlockBonus =
      this.tactic === 'combo_breaker' ? 0.14 :
      this.tactic === 'defensive' ? 0.1 :
      this.tactic === 'pressure' ? -0.06 : 0;
    return {
      block: Math.max(0.06, Math.min(0.62, (this.config.blockChance || 0.16) + repeatAdapt + tacticBlockBonus)),
      dodge: Math.max(0.04, Math.min(0.42, (this.config.dodgeChance || 0.08) + repeatAdapt * 0.7 + (this.tactic === 'defensive' ? 0.08 : 0))),
      isAdapted: repeats >= 3,
    };
  }

  update(dt, { playerWpm = 0, playerAccuracy = 100, playerCombo = 0, playerHp = 100, battleActive = true }) {
    if (!battleActive) return null;
    if (this.state === 'defeat' || this.state === 'victory') return null;

    // Continuously recompute true enemy speed from live player WPM, accuracy & level!
    const baseSpd = this.config.moveSpeed || 1.25;
    this.adaptiveSpeed = computeAdaptiveEnemySpeed(baseSpd, playerWpm, playerAccuracy, this.config.level || 1);
    const speedRatio = Math.min(2.4, Math.max(0.95, this.adaptiveSpeed / Math.max(0.8, baseSpd)));

    // Continuously react to live player speed, combo & low HP!
    if (playerCombo >= 12) this.tactic = 'combo_breaker';
    else if (playerWpm >= 60) this.tactic = 'defensive';
    else if (playerWpm < 30) this.tactic = 'pressure';
    else this.tactic = 'balanced';

    if (this.retreatTimer > 0) this.retreatTimer = Math.max(0, this.retreatTimer - dt);

    const diff = DIFFICULTY_MODS[this.difficulty] || DIFFICULTY_MODS.normal;
    const phaseBoost = this.phase === 3 ? 1.44 : this.phase === 2 ? 1.22 : 1.0;
    const tacticBoost = this.tactic === 'pressure' ? 1.2 : this.tactic === 'combo_breaker' ? 1.15 : 1.0;
    const lowHpThreat = playerHp <= 35 ? 1.16 : 1.0;
    // Higher player WPM genuinely speeds up enemy attacks, combos & reactions!
    const pressure = speedRatio * diff.enemySpeedMult * phaseBoost * tacticBoost * lowHpThreat;
    const stepDurScale = Math.max(0.58, 1 / Math.sqrt(speedRatio * phaseBoost));

    if (this.stateTimer > 0) {
      this.stateTimer -= dt;
    }

    if (
      this.state === 'idle' ||
      this.state === 'approach' ||
      this.state === 'run' ||
      this.state === 'hit' ||
      this.state === 'knockback'
    ) {
      this.attackCooldown -= dt * pressure;
      if (this.config.specialName) {
        this.specialCooldown -= dt * pressure;
      }
    }

    if (this.state === 'windup') {
      this.warningActive = true;
      if (this.stateTimer <= 0) {
        this.chainRemaining = this._pickComboLength();
        this.state = 'attack';
        this.stateTimer = 0.26;
        this.hasStruckThisAnim = false;
        this.activeMove = this._pickMove();
      }
      return null;
    }

    if (this.state === 'special_windup') {
      this.warningActive = true;
      if (this.stateTimer <= 0) {
        this.chainRemaining = this.phase === 2 ? 3 : 2;
        this.state = 'special_attack';
        this.stateTimer = 0.42;
        this.hasStruckThisAnim = false;
        this.activeMove = Math.random() < 0.5 ? 'flying_kick' : 'spin_kick';
      }
      return null;
    }

    if (this.state === 'attack') {
      if (!this.hasStruckThisAnim && this.stateTimer < 0.16) {
        this.hasStruckThisAnim = true;
        this.warningActive = false;
        this.chainRemaining = Math.max(0, this.chainRemaining - 1);
        return {
          type: 'attack',
          isSpecial: false,
          move: this.activeMove,
          isComboStep: this.chainRemaining > 0,
        };
      }
      if (this.stateTimer <= 0) {
        if (this.chainRemaining > 0) {
          // Immediately chain next aggressive strike — scaled by live adaptive speed!
          this.state = 'attack';
          this.stateTimer = Math.max(0.15, (this.phase === 3 ? 0.18 : 0.24) * stepDurScale);
          this.hasStruckThisAnim = false;
          this.activeMove = this._pickMove();
        } else {
          this.attackCooldown = Math.max(0.22, (this.config.attackInterval / (phaseBoost * Math.sqrt(speedRatio))) * (0.42 + Math.random() * 0.28));
          this.state = 'run';
          this.stateTimer = Math.max(0.08, 0.16 * stepDurScale);
        }
      }
      return null;
    }

    if (this.state === 'special_attack') {
      if (!this.hasStruckThisAnim && this.stateTimer < 0.26) {
        this.hasStruckThisAnim = true;
        this.warningActive = false;
        this.chainRemaining = Math.max(0, this.chainRemaining - 1);
        return {
          type: 'attack',
          isSpecial: true,
          specialName: this.config.specialName,
          move: this.activeMove,
        };
      }
      if (this.stateTimer <= 0) {
        if (this.chainRemaining > 0) {
          this.state = 'attack';
          this.stateTimer = 0.22;
          this.hasStruckThisAnim = false;
          this.activeMove = this._pickMove();
        } else {
          this.specialCooldown = (this.config.specialCooldown / phaseBoost) * (0.75 + Math.random() * 0.28);
          this.attackCooldown = Math.max(0.55, this.config.attackInterval * 0.58);
          this.state = 'run';
          this.stateTimer = 0.24;
        }
      }
      return null;
    }

    if (
      (this.state === 'hit' ||
        this.state === 'knockback' ||
        this.state === 'block' ||
        this.state === 'run' ||
        this.state === 'stumble' ||
        this.state === 'knockdown' ||
        this.state === 'getup') &&
      this.stateTimer <= 0
    ) {
      this.state = 'idle';
    }

    if (this.state === 'idle' || this.state === 'approach') {
      if (this.config.specialName && this.specialCooldown <= 0) {
        this.state = 'special_windup';
        this.stateTimer = this.phase === 2 ? 0.62 : this.config.isBoss ? 0.78 : 0.68;
        this.warningActive = true;
        return { type: 'warning', isSpecial: true, specialName: this.config.specialName };
      }
      if (this.attackCooldown <= 0) {
        this.state = 'windup';
        // Crisp fair telegraph scaling down with level & live WPM (minimum 0.24s!)
        this.stateTimer = Math.max(0.24, (this.telegraphDuration / phaseBoost) * stepDurScale);
        this.warningActive = true;
        return { type: 'warning', isSpecial: false };
      }
      this.state = 'run';
      this.stateTimer = 0.14;
    }

    return null;
  }

  isWindingUp() {
    return this.state === 'windup' || this.state === 'special_windup';
  }
}
