// Core Game Engine: Physics-driven 2D stickman fighting arena with non-blocking attack queue,
// synchronized hit-frames, real knockback/knockdown/getup physics, dynamic camera zoom,
// temporary slow-motion on cinematic specials, and zero-latency typing integration.

import { LEVELS, generateEndlessEnemy, getLevelByNumber } from '../data/levels';
import { AnimationManager } from './animationManager';
import { audioManager } from './audioManager';
import { calculateEnemyAttack, calculatePlayerAttack, calculateXpReward } from './combatEngine';
import { EnemyAI } from './enemyAI';
import { createFighterPose, GameCanvasRenderer, lerpPose } from './gameCanvasRenderer';
import { pickSignatureCombo, pickStreakMove, pickWordFinisherMoves } from './moveLibrary';
import { TypingEngine } from './typingEngine';

const GRAVITY = 1350;
const ARENA_MIN_X = 0.09;
const ARENA_MAX_X = 0.91;

export class GameEngine {
  constructor(canvas, onSnapshot, onBattleEnd) {
    this.canvas = canvas;
    this.onSnapshot = onSnapshot;
    this.onBattleEnd = onBattleEnd;

    this.renderer = new GameCanvasRenderer(canvas);
    this.anim = new AnimationManager();
    this.typing = new TypingEngine(1, 'words');
    this.enemyAI = new EnemyAI(LEVELS[0], 'normal');

    this.rafId = null;
    this.lastTime = 0;
    this.emitAccum = 0;
    this.running = false;
    this.paused = false;
    this.finished = false;
    this.finishTimeout = null;

    this.mode = 'normal';
    this.levelNumber = 1;
    this.wave = 1;
    this.difficulty = 'normal';
    this.enemyConfig = LEVELS[0];

    this.player = this._createPlayerState();
    if (this.weaponStats?.weapon) {
      this.player.weaponStyle = this.weaponStats.weapon.bladeStyle || 'fists';
      this.player.weaponColor = this.weaponStats.weapon.color;
      this.player.weaponGlow = this.weaponStats.weapon.glow;
      this.player.slashColor = this.weaponStats.weapon.slashColor || '#ffffff';
    }
    this.enemyVisual = this._createEnemyVisual(LEVELS[0]);

    // Dynamic camera & cinematic time-dilation
    this.camera = { xNorm: 0.5, zoom: 1.0, targetZoom: 1.0 };
    this.timeScale = 1.0;
    this.slowMoTimer = 0;

    // Attack queue & continuous fighting state
    this.attackQueue = [];
    this.activeMove = null; // { move, elapsed, hitDone, payload }
    this.charStreak = 0;
    this.clashTimer = 0;
    this.afterimageAccum = 0;
    this.enemyReaction = null;
    this.enemyReactionTimer = 0;
    this.playerDamageCooldown = 0;

    this.timeRemaining = 120;
    this.battleDuration = 0;
    this.score = 0;
    this.damageDealt = 0;
    this.damageReceived = 0;
    this.enemiesDefeated = 0;
    this.attackPower = 15;
    this.bannerText = null;
    this.bannerColor = '#00e5ff';
    this.bannerTimer = 0;
    this.errorFlash = false;
    this.errorFlashTimer = 0;
    this.wordPulse = 0;
    this.waveTransitionTimer = 0;
    this.lastScoreGain = 0;
    this.lastScoreId = 0;
    this.lastWasCrit = false;
    this.lastWordCompleteText = '';
    this.lastErrorPulseId = 0;
    this.milestoneEvent = null;
    this.milestoneEventId = 0;
    this.milestoneEventTimer = 0;
    this.transparentBg = false;
    this.lastKeyEvent = null;
    this.lastKeyEventId = 0;
  }

  setTransparentBg(flag) {
    this.transparentBg = !!flag;
  }

  _createPlayerState() {
    return {
      hp: 100,
      maxHp: 100,
      energy: 0,
      xNorm: 0.22,
      homeX: 0.22,
      vx: 0,
      vy: 0,
      jumpOffset: 0,
      rotation: 0,
      squashX: 1,
      squashY: 1,
      state: 'idle',
      stateTimer: 0,
      hitFlash: 0,
      speedLineAlpha: 0,
      scale: 1.08,
      pose: createFighterPose(),
      colors: {
        primary: '#00e5ff',
        glow: '#00e5ff',
        visor: '#ffffff',
        cape: '#1d4ed8',
      },
    };
  }

  _createEnemyVisual(cfg) {
    return {
      xNorm: 0.78,
      homeX: 0.78,
      vx: 0,
      vy: 0,
      jumpOffset: 0,
      rotation: 0,
      squashX: 1,
      squashY: 1,
      state: 'idle',
      hitFlash: 0,
      scale: (cfg.scale || 1) * 1.04,
      weapon: cfg.weapon || 'fists',
      headgear: cfg.headgear || 'none',
      isBoss: cfg.isBoss || false,
      colors: cfg.colors,
      pose: createFighterPose(),
      warningActive: false,
      isSpecialWarning: false,
    };
  }

  applySettings(settings) {
    this.difficulty = settings.difficulty || 'normal';
    this.anim.setPreferences(settings.quality || 'high', !!settings.reducedMotion);
    audioManager.applySettings(settings);
  }

  start({ mode = 'normal', levelNumber = 1, settings = {}, weaponStats = null, userId = null, seenSentenceIds = [] }) {
    this.stop();
    this.applySettings(settings);
    this.weaponStats = weaponStats;

    this.mode = mode;
    this.levelNumber = levelNumber;
    this.wave = 1;
    this.finished = false;
    this.paused = false;
    this.running = true;

    if (mode === 'normal') {
      this.enemyConfig = getLevelByNumber(levelNumber);
      this.timeRemaining = this.enemyConfig.timeLimit || 120;
    } else if (mode === 'endless') {
      this.enemyConfig = generateEndlessEnemy(1);
      this.timeRemaining = 0;
    } else {
      this.enemyConfig = {
        ...LEVELS[0],
        name: 'Chrono Drone',
        rank: 'Time Attack',
        hp: 9999,
        damage: 0,
        attackInterval: 999,
        specialName: null,
        typingTier: 2,
        contentMode: 'words',
        timeLimit: 60,
        arena: 'forest',
        colors: { primary: '#ef233c', glow: '#ff6b7a', visor: '#ffffff', cape: '#b91c1c' },
        weapon: 'fists',
        headgear: 'none',
      };
      this.timeRemaining = 60;
    }

    this.renderer.setArena(this.enemyConfig.arena || 'forest');
    this.renderer.resize();
    this.anim.clear();
    this.player = this._createPlayerState();
    if (this.weaponStats?.weapon) {
      this.player.weaponStyle = this.weaponStats.weapon.bladeStyle || 'fists';
      this.player.weaponColor = this.weaponStats.weapon.color;
      this.player.weaponGlow = this.weaponStats.weapon.glow;
      this.player.slashColor = this.weaponStats.weapon.slashColor || '#ffffff';
    }
    this.enemyVisual = this._createEnemyVisual(this.enemyConfig);
    this.enemyAI.configure(this.enemyConfig, this.difficulty);
    this.typing.reset(this.enemyConfig.typingTier, userId, seenSentenceIds);

    this.camera = { xNorm: 0.5, zoom: 1.0, targetZoom: 1.0 };
    this.timeScale = 1.0;
    this.slowMoTimer = 0;
    this.attackQueue = [];
    this.activeMove = null;
    this.charStreak = 0;
    this.clashTimer = 0;
    this.enemyReaction = null;
    this.enemyReactionTimer = 0;
    this.playerDamageCooldown = 0;

    this.battleDuration = 0;
    this.score = 0;
    this.damageDealt = 0;
    this.damageReceived = 0;
    this.enemiesDefeated = 0;
    this.attackPower = 15;
    this.waveTransitionTimer = 0;
    this.errorFlash = false;
    this.errorFlashTimer = 0;
    this.wordPulse = 0;
    this.lastScoreGain = 0;
    this.lastScoreId = 0;
    this.lastWasCrit = false;
    this.lastWordCompleteText = '';
    this.lastErrorPulseId = 0;
    this.milestoneEvent = null;
    this.milestoneEventTimer = 0;

    this._showBanner(
      mode === 'timeAttack'
        ? 'TIME ATTACK — 60s!'
        : this.enemyConfig.isBoss
        ? `BOSS: ${this.enemyConfig.name}`
        : `FIGHT: ${this.enemyConfig.name}`,
      this.enemyConfig.isBoss ? '#ff3366' : '#00e5ff',
      1.55
    );

    audioManager.setIntensity(
      this.enemyConfig.isLegendary ? 1.35 : this.enemyConfig.isBoss ? 1.15 : 1.0
    );
    audioManager.playMusic(
      this.enemyConfig.isLegendary
        ? 'legendary'
        : this.enemyConfig.isBoss
        ? 'boss'
        : this.enemyConfig.isElite
        ? 'elite'
        : 'battle'
    );

    this.lastTime = performance.now();
    this._emitSnapshot(true);
    this.rafId = requestAnimationFrame(this._loop);
  }

  _showBanner(text, color = '#00e5ff', duration = 1.35) {
    this.bannerText = text;
    this.bannerColor = color;
    this.bannerTimer = duration;
  }

  pause() {
    if (!this.running || this.finished) return;
    this.paused = true;
    this._emitSnapshot(true);
  }

  resume() {
    if (!this.running || this.finished) return;
    this.paused = false;
    this.lastTime = performance.now();
    this._emitSnapshot(true);
  }

  togglePause() {
    if (this.paused) this.resume();
    else this.pause();
  }

  stop() {
    this.running = false;
    if (this.finishTimeout !== null) {
      clearTimeout(this.finishTimeout);
      this.finishTimeout = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resize() {
    this.renderer.resize();
  }

  // ==================== NON-BLOCKING KEYBOARD INPUT ====================
  handleKey(key) {
    if (!this.running || this.paused || this.finished || this.waveTransitionTimer > 0) return;

    const event = this.typing.handleKey(key);
    if (event.type === 'ignored') return;

    if (event.type === 'backspace') {
      this.lastKeyEventId += 1;
      this.lastKeyEvent = { id: this.lastKeyEventId, key: 'Backspace', correct: true };
      audioManager.playKey(true, 0);
      this._emitSnapshot(true);
      return;
    }

    if (event.type === 'char') {
      this.lastKeyEventId += 1;
      this.lastKeyEvent = { id: this.lastKeyEventId, key, correct: event.correct };
      audioManager.playKey(event.correct, this.typing.combo);
      if (event.correct) {
        this.charStreak += 1;
        this.clashTimer = 1.45;
        this._queueStreakAttacks();
      } else {
        this.charStreak = 0;
        this.errorFlash = true;
        this.errorFlashTimer = 0.22;
        this.lastErrorPulseId += 1;
        this.enemyAI.onPlayerMistake();
        this._triggerMistakeCounter();
        this.anim.addFlash('#ff2d55', 0.1);
        this.anim.addShake(0.2);
        if (event.brokeCombo) {
          const px = this.player.xNorm * this.renderer.width;
          this.anim.spawnText(px, this.renderer.height * 0.38, 'COMBO LOST', '#f43f5e', 18);
        }
      }
      this._emitSnapshot(true);
      return;
    }

    if (event.type === 'wordMiss') {
      this.charStreak = 0;
      audioManager.playKey(false, 0);
      this.errorFlash = true;
      this.errorFlashTimer = 0.24;
      this.enemyAI.onPlayerMistake();
      this._triggerMistakeCounter();
      const px = this.player.xNorm * this.renderer.width;
      this.anim.spawnText(px, this.renderer.height * 0.4, 'MISS!', '#f87171', 20);
      this._emitSnapshot(true);
      return;
    }

    if (event.type === 'wordComplete') {
      this.lastKeyEventId += 1;
      this.lastKeyEvent = { id: this.lastKeyEventId, key, correct: event.correct };
      this.charStreak += 1;
      this.clashTimer = event.sentenceComplete ? 2.1 : 1.75;
      if (event.correct || event.sentenceComplete) {
        this._queueWordFinisher({
          ...event,
          // Guarantee every completed sentence feels like a big attack!
          word: event.correct ? event.word : (event.sentence?.split(' ')[0] || 'strike'),
        });
      }
      this._emitSnapshot(true);
    }
  }

  _enqueueMoves(moves, payloadBuilder) {
    // Keep queue brisk & responsive so animations never pile up lazily
    moves.forEach((move, idx) => {
      if (this.attackQueue.length >= 4) {
        this.attackQueue.shift();
      }
      this.attackQueue.push({
        move,
        payload: payloadBuilder ? payloadBuilder(move, idx) : null,
      });
    });
    if (!this.activeMove) {
      this._startNextQueuedMove();
    }
  }

  _queueStreakAttacks() {
    const stats = this.typing.getStats();
    const moves = pickStreakMove(this.charStreak, stats.wpm);
    // Avoid overcrowding mid-word when a finisher is already playing
    if (this.attackQueue.length >= 2 && !moves.some((m) => m.isSpecial)) return;

    this._enqueueMoves(moves, (move) => ({
      kind: 'streak',
      chipDamage:
        this.mode === 'timeAttack'
          ? 0
          : move.isSpecial
          ? Math.round(10 * move.damageMult)
          : this.charStreak % 2 === 0
          ? Math.max(1, Math.round((stats.wpm >= 60 ? 3 : 2) * move.damageMult))
          : 0,
      score: move.isSpecial ? 120 : 8,
    }));
  }

  _queueWordFinisher(wordEvent) {
    const stats = this.typing.getStats();
    const isWinding = this.enemyAI.isWindingUp();

    const atk = calculatePlayerAttack({
      word: wordEvent.word,
      wpm: stats.wpm,
      accuracy: stats.accuracy,
      combo: wordEvent.combo,
      milestone: wordEvent.milestone,
      difficulty: this.difficulty,
      enemyIsWindingUp: isWinding,
      targetWpm: this.enemyConfig.targetWpm || 25,
      targetAccuracy: this.enemyConfig.targetAccuracy || 85,
      weaponStats: this.weaponStats,
    });
    this.enemyAI.onPlayerCleanWord();

    this.attackPower = atk.attackPowerDisplay;
    this.score += atk.scoreGain;
    this.lastScoreGain = atk.scoreGain;
    this.lastScoreId += 1;
    this.lastWasCrit = atk.isCrit;
    this.lastWordCompleteText = wordEvent.word;
    this.wordPulse = 1.0;
    this.player.energy = Math.min(100, this.player.energy + atk.energyGain);

    audioManager.playWordComplete(wordEvent.combo);

    if (wordEvent.milestone) {
      audioManager.playComboMilestone(wordEvent.milestone.count);
      this._showBanner(wordEvent.milestone.label, wordEvent.milestone.color, 1.35);
      this.milestoneEvent = wordEvent.milestone;
      this.milestoneEventId += 1;
      this.milestoneEventTimer = 1.4;
    }

    const chain =
      wordEvent.milestone?.special || stats.wpm >= 90
        ? pickWordFinisherMoves(stats.wpm, wordEvent.combo, wordEvent.milestone)
        : pickSignatureCombo(stats.wpm);
    const perHitDmg = Math.max(6, Math.round(atk.damage / chain.length));

    // Jump right into finisher chain for snappy responsiveness
    this.attackQueue = [];
    this._enqueueMoves(chain, (move, idx) => ({
      kind: 'finisher',
      damage: perHitDmg,
      isCrit: atk.isCrit || move.isSpecial,
      isCounter: isWinding && idx === 0,
      scoreGain: atk.scoreGain,
      word: wordEvent.word,
    }));
  }

  _startNextQueuedMove() {
    if (this.attackQueue.length === 0 || this.finished) {
      this.activeMove = null;
      return;
    }
    const entry = this.attackQueue.shift();
    const { move } = entry;
    this.activeMove = {
      move,
      payload: entry.payload,
      elapsed: 0,
      hitDone: false,
    };

    // Immediate physical launch: aggressive dash forward + vertical jump velocity + squash/stretch!
    this.player.state = move.pose;
    this.player.stateTimer = move.duration;
    const distToEnemy = this.enemyVisual.xNorm - this.player.xNorm;
    const desiredDash = distToEnemy > 0.14 ? move.dashSpeed : move.dashSpeed * 0.25;
    this.player.vx = desiredDash;
    if (move.jumpVy !== 0 && this.player.jumpOffset >= -6) {
      this.player.vy = move.jumpVy;
      audioManager.playJump((this.player.xNorm - 0.5) * 1.4);
    }
    this.player.squashX = move.squash.x;
    this.player.squashY = move.squash.y;

    // Dramatic anticipation & camera kick on specials / high-speed dashes
    if (move.isSpecial) {
      this._showBanner(move.label, move.slashColor || '#00e5ff', 1.05);
      this.camera.targetZoom = move.cameraZoom;
      this.player.speedLineAlpha = 0.55;
      if (!this.anim.reducedMotion) {
        this.slowMoTimer = 0.26;
        this.timeScale = move.slowMo || 0.4;
      }
      this.anim.spawnDust(this.player.xNorm * this.renderer.width, this.renderer.height * 0.82, -1, 14);
    } else if (move.dashSpeed >= 1.1 || move.jumpVy <= -240) {
      this.player.speedLineAlpha = Math.max(this.player.speedLineAlpha || 0, 0.34);
      this.anim.spawnDust(this.player.xNorm * this.renderer.width, this.renderer.height * 0.82, -1, 9);
    }
  }

  // Hit-frame fires damage, VFX, knockback, and sound precisely when fist/foot connects!
  _executeHitFrame(entry) {
    const { move, payload } = entry;
    if (this.finished || move.noHit) return;

    const w = this.renderer.width;
    const h = this.renderer.height;
    const isFinisher = payload?.kind === 'finisher';
    const isSpecial = !!move.isSpecial;

    // Ensure warrior snaps close on contact so hits visually connect cleanly!
    const contactGap = isSpecial ? 0.115 : 0.105;
    if (this.enemyVisual.xNorm - this.player.xNorm > contactGap + 0.04) {
      this.player.xNorm = Math.min(ARENA_MAX_X - 0.12, this.enemyVisual.xNorm - contactGap);
    }

    const hitX = ((this.player.xNorm + this.enemyVisual.xNorm) * 0.5) * w;
    const hitY = h * (move.pose === 'lowkick' ? 0.7 : move.pose === 'ground_slam' ? 0.74 : 0.56) + this.enemyVisual.jumpOffset * 0.5;
    const color =
      move.slashColor ||
      (payload?.isCrit ? '#facc15' : this.player.slashColor || (this.typing.combo >= 15 ? '#c084fc' : '#00e5ff'));

    const hitPan = Math.max(-0.8, Math.min(0.8, (((this.player.xNorm + this.enemyVisual.xNorm) * 0.5) - 0.5) * 1.6));
    const hasBlade = Boolean(this.player.weaponStyle && this.player.weaponStyle !== 'fists');
    audioManager.playAttack(move.sound, hitPan, hasBlade);
    this.anim.spawnSlash(hitX, hitY, 1, color, move.slashRadius, move.slashThickness);
    this.anim.spawnSparks(hitX, hitY, color, isSpecial ? 36 : isFinisher ? 20 : 10, isSpecial ? 430 : 270);
    this.anim.addShake(move.shake);
    this.camera.targetZoom = Math.max(this.camera.targetZoom, move.cameraZoom);

    if (move.hitstop > 0) {
      this.anim.addHitstop(move.hitstop);
    }
    if (isSpecial || payload?.isCrit) {
      this.anim.spawnShockwave(hitX, hitY, color, isSpecial ? 175 : 105, isSpecial ? 6 : 4);
      this.anim.addFlash(color, isSpecial ? 0.25 : 0.12);
    }

    // Time Attack mode: score blitz against holographic sparring drone
    if (this.mode === 'timeAttack') {
      this.enemyVisual.hitFlash = isSpecial ? 0.18 : 0.1;
      this.enemyVisual.vx = move.knockbackX * 0.55;
      this.enemyVisual.vy = Math.min(-60, move.knockbackY * 0.45);
      this.enemiesDefeated = this.typing.correctWords;
      if (isFinisher) {
        this.anim.spawnText(hitX, hitY - 48, `+${payload.scoreGain}`, color, payload.isCrit ? 28 : 22, payload.isCrit);
      }
      return;
    }

    const dmg = isFinisher ? payload.damage : payload?.chipDamage || 0;

    // Notify adaptive AI of the exact player move, WPM & combo!
    const liveStats = this.typing.getStats();
    this.enemyAI.observePlayerAttack(move.id, liveStats.wpm, liveStats.combo);

    // Enemy dynamically blocks, dodges, retreats, or counters based on adapted pattern memory!
    const canReactDefensively =
      !isFinisher &&
      !isSpecial &&
      !this.enemyAI.isWindingUp() &&
      this.enemyReaction === null &&
      this.enemyAI.state !== 'defeat';

    const defRoll = Math.random();
    const adapted = this.enemyAI.getAdaptedDefenseChance(move.id);

    if (canReactDefensively && defRoll < adapted.block + adapted.dodge) {
      if (defRoll < adapted.block) {
        this.enemyAI.state = 'block';
        this.enemyAI.stateTimer = 0.22;
        this.enemyVisual.vx = move.knockbackX * 0.35;
        audioManager.playBlock(hitPan);
        this.anim.spawnSparks(hitX + 8, hitY, '#ffffff', 9, 220);
        // Immediate counterattack after blocking consecutive attacks or adapting to spam!
        if (this.enemyAI.consecutiveHitsTaken >= 3 || adapted.isAdapted) {
          this.enemyAI.triggerCounterCombo();
          audioManager.playWhoosh(hitPan);
          this.anim.spawnText(hitX + 14, hitY - 40, adapted.isAdapted ? 'READ!' : 'COUNTER!', '#ef233c', 18, false);
        }
      } else {
        this.enemyReaction = 'dodge';
        this.enemyReactionTimer = 0.22;
        this.enemyAI.retreatTimer = this.enemyAI.tactic === 'defensive' ? 0.45 : 0;
        this.enemyVisual.vx = 0.85;
        audioManager.playWhoosh(hitPan);
      }
      return;
    }

    if (dmg <= 0) {
      this.enemyVisual.hitFlash = 0.08;
      this.enemyVisual.vx = Math.max(this.enemyVisual.vx, move.knockbackX * 0.45);
      this._applyEnemyReaction('hit', 0.2);
      return;
    }

    this.damageDealt += dmg;
    const dmgResult = this.enemyAI.onDamaged(dmg, isFinisher || isSpecial, isSpecial);
    this.enemyVisual.hitFlash = isSpecial ? 0.22 : 0.14;
    this.enemyVisual.squashX = 0.86;
    this.enemyVisual.squashY = 1.16;

    // Physics-driven backward launch!
    const kbMult = dmgResult.countered ? 1.25 : 1.0;
    this.enemyVisual.vx = move.knockbackX * kbMult;
    if (move.knockbackY < 0 && this.enemyVisual.jumpOffset >= -25) {
      this.enemyVisual.vy = move.knockbackY * kbMult;
      if (isFinisher || isSpecial) audioManager.playKnockback();
    }

    // Floating impact callouts — NEVER display enemy HP numbers or damage figures!
    if (isFinisher || isSpecial) {
      const lbl = dmgResult.countered
        ? 'COUNTER!'
        : payload?.isCrit || isSpecial
        ? 'CRITICAL!'
        : 'STRIKE!';
      this.anim.spawnText(hitX + 18, hitY - 56, lbl, dmgResult.countered ? '#38bdf8' : color, isSpecial || payload?.isCrit ? 30 : 24, isSpecial || payload?.isCrit);
      audioManager.playEnemyHit(hitPan);
    }

    if (dmgResult.enteredPhase2) {
      this._showBanner('PHASE 2 — SURGE!', '#f59e0b', 1.35);
      audioManager.setIntensity(1.3);
      audioManager.playBossWarning();
      this.anim.spawnShockwave(hitX, hitY, '#f59e0b', 160, 5);
      this.anim.addShake(0.55);
      this.anim.addFlash('#f59e0b', 0.16);
    } else if (dmgResult.enteredPhase3) {
      this._showBanner('FINAL PHASE — FURY!', '#ef233c', 1.5);
      audioManager.setIntensity(1.52);
      audioManager.playBossWarning();
      this.anim.spawnShockwave(hitX, hitY, '#ef233c', 200, 7);
      this.anim.addShake(0.8);
      this.anim.addFlash('#ff1f4b', 0.24);
    }

    if (dmgResult.countered) {
      this.anim.spawnShockwave(hitX, hitY, '#38bdf8', 120, 5);
      this._showBanner('COUNTER STRIKE!', '#38bdf8', 0.9);
    }

    if (dmgResult.defeated) {
      this.enemyVisual.vx = 1.25;
      this.enemyVisual.vy = -380;
      this.enemyReaction = null;
      this.enemiesDefeated += 1;
      this.score += this.enemyConfig.isBoss ? 1200 : 450;
      this.anim.spawnShockwave(hitX, hitY, '#ff3366', 200, 6);
      this.anim.spawnSparks(hitX, hitY, this.enemyConfig.colors.glow, 48, 460);
      this.anim.addHitstop(0.08);
      this.anim.addShake(0.88);
      this.slowMoTimer = 0.45;
      this.timeScale = 0.35;

      if (this.mode === 'endless') {
        this.wave += 1;
        this.waveTransitionTimer = 1.7;
        this._showBanner(`WAVE ${this.wave - 1} CLEARED!`, '#34d399', 1.5);
        audioManager.playComboMilestone(50);
      } else {
        this._finishBattle(true);
      }
      return;
    }

    if (dmgResult.armoredCounter) {
      this.enemyReaction = null;
      this.enemyReactionTimer = 0;
      this.anim.spawnShockwave(hitX, hitY, '#facc15', 86, 4);
      this.anim.spawnText(hitX, hitY - 56, 'COUNTER!', '#facc15', 22, true);
      audioManager.playBlock(hitPan);
      return;
    }

    // Visual reaction escalation — never perma-stun the opponent!
    if (this.enemyAI.state === 'attack' || this.enemyAI.state === 'special_attack' || this.enemyAI.state === 'windup') {
      // Opponent powers through light hits during active attacks!
      return;
    }
    if (isSpecial) {
      this._applyEnemyReaction('knockback', 0.38);
    } else if (move.reaction === 'knockback' && Math.random() < 0.55) {
      this._applyEnemyReaction('knockback', 0.28);
    } else if (move.reaction === 'stumble' && Math.random() < 0.5) {
      this._applyEnemyReaction('stumble', 0.2);
    } else {
      this._applyEnemyReaction('hit', 0.12);
    }
  }

  _applyEnemyReaction(type, duration) {
    if (this.enemyAI.state === 'defeat') return;
    if (this.enemyAI.state === 'special_windup' && type !== 'knockback' && type !== 'knockdown') return;
    this.enemyReaction = type;
    this.enemyReactionTimer = duration;
    this.enemyAI.state = type;
    this.enemyAI.stateTimer = duration;
  }

  _triggerMistakeCounter() {
    if (this.finished || this.mode === 'timeAttack') return;
    if (this.clashTimer > 0.1 && !this.enemyAI.isWindingUp() && this.enemyAI.state !== 'defeat') {
      this.attackQueue = [];
      this.player.state = 'hit';
      this.player.stateTimer = 0.22;
      this.player.hitFlash = 0.14;
      this.player.vx = -0.58;
      this.enemyAI.state = 'attack';
      this.enemyAI.stateTimer = 0.24;
      this.enemyAI.hasStruckThisAnim = true; // Visual counter-flick only
      this.enemyVisual.vx = -0.6;
      const w = this.renderer.width;
      const h = this.renderer.height;
      this.anim.spawnSparks(this.player.xNorm * w + 20, h * 0.56, '#ff3366', 10, 220);
    }
  }

  _advanceEndlessWave() {
    this.enemyConfig = generateEndlessEnemy(this.wave);
    this.enemyAI.configure(this.enemyConfig, this.difficulty);
    this.enemyVisual = this._createEnemyVisual(this.enemyConfig);
    this.enemyReaction = null;
    this.renderer.setArena(this.enemyConfig.arena);
    this.typing.setDifficulty(this.enemyConfig.typingTier);
    this.typing.loadNextWord();
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
    this._showBanner(
      this.enemyConfig.isBoss
        ? `BOSS WAVE ${this.wave}: ${this.enemyConfig.name}`
        : `WAVE ${this.wave}: ${this.enemyConfig.name}`,
      this.enemyConfig.isBoss ? '#ff3366' : '#00e5ff',
      1.5
    );
    audioManager.setIntensity(
      this.enemyConfig.isLegendary ? 1.35 : this.enemyConfig.isBoss ? 1.15 : 1.0
    );
    audioManager.playMusic(
      this.enemyConfig.isLegendary
        ? 'legendary'
        : this.enemyConfig.isBoss
        ? 'boss'
        : this.enemyConfig.isElite
        ? 'elite'
        : 'battle'
    );
    this._emitSnapshot(true);
  }

  _handleEnemyAction(action) {
    const w = this.renderer.width;
    const h = this.renderer.height;

    if (action.type === 'warning') {
      this.enemyVisual.warningActive = true;
      this.enemyVisual.isSpecialWarning = action.isSpecial;
      if (action.isSpecial) {
        audioManager.playBossWarning();
        this._showBanner(`⚠ ${action.specialName.toUpperCase()}!`, '#ff3366', 1.15);
      }
      return;
    }

    if (action.type === 'attack') {
      this.enemyVisual.warningActive = false;
      this.enemyVisual.vx = action.move === 'dash_punch' ? -1.75 : -1.45;
      if (action.move === 'flying_kick' || action.move === 'spin_kick') {
        this.enemyVisual.vy = -245;
        this.enemyVisual.rotation = action.move === 'spin_kick' ? -Math.PI * 2 : 0;
        audioManager.playWhoosh((this.enemyVisual.xNorm - 0.5) * 1.4);
      } else {
        audioManager.playSlash((this.enemyVisual.xNorm - 0.5) * 1.4);
      }
      const stats = this.typing.getStats();

      // Short damage invulnerability window keeps rapid enemy assaults fair & readable!
      if (this.playerDamageCooldown > 0) {
        this.anim.spawnSparks(this.player.xNorm * w + 28, h * 0.56, '#ffffff', 8, 190);
        return;
      }

      const canAutoBlock =
        !action.isSpecial &&
        ((stats.wpm >= 50 && stats.accuracy >= 92 && Math.random() < 0.34) ||
          (this.activeMove && Math.random() < 0.28));

      if (canAutoBlock) {
        // Aggressive back-dodge + immediate counter-strike launch!
        this.player.state = 'backflip';
        this.player.stateTimer = 0.32;
        this.player.vx = -0.68;
        this.player.vy = -190;
        this.player.speedLineAlpha = 0.3;
        this.playerDamageCooldown = 0.32;
        audioManager.playWhoosh();
        this.anim.spawnSparks(this.player.xNorm * w + 32, h * 0.58, '#ffffff', 12, 230);
        this.anim.spawnText(this.player.xNorm * w, h * 0.4, 'DODGE!', '#38bdf8', 20, false);
        if (this.attackQueue.length < 2) {
          this._enqueueMoves(pickSignatureCombo(Math.max(40, stats.wpm)), () => ({
            kind: 'streak',
            chipDamage: 5,
            score: 40,
          }));
        }
        return;
      }

      const dmg = calculateEnemyAttack({
        enemy: this.enemyConfig,
        wpm: stats.wpm,
        accuracy: stats.accuracy,
        isSpecial: action.isSpecial,
        difficulty: this.difficulty,
      });

      this.playerDamageCooldown = 0.45;
      this.player.hp = Math.max(0, this.player.hp - dmg);
      this.damageReceived += dmg;
      this.player.hitFlash = 0.18;
      if (!this.activeMove) {
        this.player.state = action.isSpecial ? 'knockback' : 'hit';
        this.player.stateTimer = action.isSpecial ? 0.4 : 0.26;
      }
      this.player.vx = action.isSpecial ? -0.82 : -0.45;
      if (action.isSpecial) this.player.vy = -170;

      audioManager.playPlayerHit((this.player.xNorm - 0.5) * 1.4);
      const px = this.player.xNorm * w;
      const py = h * 0.56;
      this.anim.spawnSlash(px + 22, py, -1, '#ffffff', action.isSpecial ? 78 : 50, action.isSpecial ? 12 : 8);
      this.anim.spawnSparks(px + 10, py, '#ff3366', action.isSpecial ? 24 : 12, 280);
      this.anim.spawnText(px, py - 50, `-${dmg}`, '#ff3366', action.isSpecial ? 24 : 19, action.isSpecial);
      this.anim.addShake(action.isSpecial ? 0.48 : 0.22);
      this.anim.addFlash('#ff1f4b', action.isSpecial ? 0.2 : 0.09);

      if (this.player.hp <= 0) {
        this._finishBattle(false);
      }
      this._emitSnapshot(true);
    }
  }

  _finishBattle(enemyDefeated) {
    if (this.finished) return;
    this.finished = true;
    this.attackQueue = [];
    this.activeMove = null;
    this.enemyVisual.warningActive = false;

    const stats = this.typing.getStats();
    const isNormal = this.mode === 'normal';
    const reqWpm = isNormal ? (this.enemyConfig.targetWpm || 25) : 0;
    const reqAcc = isNormal ? (this.enemyConfig.targetAccuracy || 85) : 0;
    const reqChars = isNormal ? (this.enemyConfig.minCorrectChars || 40) : 0;

    // Mandatory performance-based level completion gate!
    const failReasons = [];
    if (!enemyDefeated) failReasons.push('Enemy was not defeated');
    if (isNormal && enemyDefeated && stats.wpm < reqWpm) {
      failReasons.push(`WPM ${stats.wpm} below required ${reqWpm} WPM`);
    }
    if (isNormal && enemyDefeated && stats.accuracy < reqAcc) {
      failReasons.push(`Accuracy ${stats.accuracy}% below required ${reqAcc}%`);
    }
    if (isNormal && enemyDefeated && stats.correctChars < reqChars) {
      failReasons.push(`Typed ${stats.correctChars} chars (need ${reqChars})`);
    }
    const won = enemyDefeated && failReasons.length === 0;

    if (won) {
      this.player.state = 'victory';
      this.enemyAI.state = 'defeat';
      audioManager.playVictory();
    } else {
      this.player.state = enemyDefeated ? 'idle' : 'defeat';
      this.enemyAI.state = enemyDefeated ? 'defeat' : 'victory';
      audioManager.playDefeat();
    }

    const xpEarned = calculateXpReward({
      levelConfig: this.enemyConfig,
      mode: this.mode,
      won,
      wpm: stats.wpm,
      accuracy: stats.accuracy,
      highestCombo: stats.highestCombo,
      enemiesDefeated: this.enemiesDefeated,
      difficulty: this.difficulty,
    });

    const result = {
      mode: this.mode,
      level: this.levelNumber,
      waveReached: this.wave,
      enemyName: this.enemyConfig.name,
      enemyRank: this.enemyConfig.rank,
      isBoss: !!this.enemyConfig.isBoss,
      isElite: !!this.enemyConfig.isElite,
      isLegendary: !!this.enemyConfig.isLegendary,
      enemyDefeated,
      won,
      failReasons,
      requiredWpm: reqWpm,
      requiredAccuracy: reqAcc,
      requiredChars: reqChars,
      completedSentenceIds: this.typing.completedSentenceIds || [],
      wpm: stats.wpm,
      accuracy: stats.accuracy,
      errors: stats.errors,
      correctWords: stats.correctWords,
      totalChars: stats.totalChars,
      correctChars: stats.correctChars,
      highestCombo: stats.highestCombo,
      damageDealt: undefined, // Hidden per game design: enemy HP & damage stats remain secret
      damageReceived: this.damageReceived,
      duration: Math.max(1, Math.round(this.battleDuration)),
      score: Math.round(this.score + (won ? stats.accuracy * 5 + stats.wpm * 8 : 0)),
      xpEarned,
      enemiesDefeated: this.enemiesDefeated,
    };

    this._emitSnapshot(true);
    this.finishTimeout = setTimeout(() => {
      this.finishTimeout = null;
      this.stop();
      if (this.onBattleEnd) this.onBattleEnd(result);
    }, 1150);
  }

  _loop = (now) => {
    if (!this.running) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const realDt = Math.min(0.05, Math.max(0.001, rawDt));

    if (!this.paused) {
      this._update(realDt);
    }

    this.renderer.render({
      dt: this.paused ? 0 : realDt * this.timeScale,
      player: this.player,
      enemy: this.enemyVisual,
      anim: this.anim,
      quality: this.anim.quality,
      combo: this.typing.combo,
      camera: this.camera,
      transparentBg: this.transparentBg,
    });

    this.emitAccum += realDt;
    if (this.emitAccum >= 0.1) {
      this.emitAccum = 0;
      this._emitSnapshot(false);
    }

    this.rafId = requestAnimationFrame(this._loop);
  };

  _update(realDt) {
    // Slow-motion decays smoothly back to 1.0 real-time
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= realDt;
      if (this.slowMoTimer <= 0) {
        this.timeScale = 1.0;
      }
    } else {
      this.timeScale += (1.0 - this.timeScale) * Math.min(1, realDt * 8);
    }

    const dt = realDt * this.timeScale;
    this.anim.update(dt);

    if (this.anim.hitstop > 0) return;

    // Timers use realDt so typing timer & UI banners are never slowed!
    if (this.playerDamageCooldown > 0) {
      this.playerDamageCooldown = Math.max(0, this.playerDamageCooldown - realDt);
    }
    if (this.errorFlashTimer > 0) {
      this.errorFlashTimer -= realDt;
      if (this.errorFlashTimer <= 0) this.errorFlash = false;
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= realDt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }
    if (this.wordPulse > 0) this.wordPulse = Math.max(0, this.wordPulse - realDt * 3.5);
    if (this.milestoneEventTimer > 0) {
      this.milestoneEventTimer -= realDt;
      if (this.milestoneEventTimer <= 0) this.milestoneEvent = null;
    }

    if (!this.finished) {
      this.battleDuration += realDt;
      this.typing.tick(realDt);

      if (this.timeRemaining > 0) {
        this.timeRemaining = Math.max(0, this.timeRemaining - realDt);
        if (this.timeRemaining <= 0) {
          this._finishBattle(this.mode === 'timeAttack');
          return;
        }
      }

      if (this.waveTransitionTimer > 0) {
        this.waveTransitionTimer -= realDt;
        if (this.waveTransitionTimer <= 0) this._advanceEndlessWave();
      } else if (this.mode !== 'timeAttack') {
        const aiStats = this.typing.getStats();
        const aiAction = this.enemyAI.update(dt, {
          playerWpm: aiStats.wpm,
          playerAccuracy: aiStats.accuracy,
          playerCombo: aiStats.combo,
          playerHp: this.player.hp,
          battleActive: true,
        });
        if (aiAction) this._handleEnemyAction(aiAction);
      }
    }

    // ===== ACTIVE ATTACK MOVE LIFECYCLE & HIT-FRAME SYNC =====
    if (this.clashTimer > 0 && !this.finished) {
      this.clashTimer = Math.max(0, this.clashTimer - realDt);
    }

    if (this.activeMove) {
      this.activeMove.elapsed += dt;
      const { move } = this.activeMove;
      const progress = Math.min(1, this.activeMove.elapsed / move.duration);

      // Spin rotation for spinning kicks / airborne flips!
      if (move.spinSpeed) {
        this.player.rotation += move.spinSpeed * dt;
      } else {
        this.player.rotation *= Math.max(0, 1 - dt * 16);
      }

      // Dynamic afterimage trail on fast dashes/specials
      this.afterimageAccum += dt;
      if ((move.dashSpeed >= 0.85 || move.isSpecial) && this.afterimageAccum >= 0.045) {
        this.afterimageAccum = 0;
        const trailColor = move.slashColor || (move.isSpecial ? '#facc15' : '#00e5ff');
        this.anim.spawnAfterimage(
          this.player.xNorm * this.renderer.width,
          this.renderer.height * 0.82 + this.player.jumpOffset,
          1,
          trailColor,
          this.player.pose,
          this.player.scale
        );
      }

      // Fire hit-frame ONCE at exact contact moment!
      if (!this.activeMove.hitDone && progress >= move.hitAt) {
        this.activeMove.hitDone = true;
        this._executeHitFrame(this.activeMove);
      }

      if (progress >= 1) {
        this.activeMove = null;
        this.player.rotation = 0;
        this._startNextQueuedMove();
      }
    } else if (!this.finished) {
      this.player.rotation *= Math.max(0, 1 - dt * 14);
      if (this.player.stateTimer > 0) {
        this.player.stateTimer -= dt;
        if (this.player.stateTimer <= 0) {
          this.player.state = this.clashTimer > 0.2 ? 'run' : 'idle';
        }
      } else if (this.clashTimer > 0.15) {
        // Keep black warrior aggressively moving forward & chaining attacks while typing!
        this.player.state = 'run';
        if (this.attackQueue.length === 0 && !this.waveTransitionTimer) {
          const wpm = this.typing.getStats().wpm;
          this._enqueueMoves(pickStreakMove(this.charStreak, wpm), (move) => ({
            kind: 'streak',
            chipDamage: this.mode === 'timeAttack' ? 0 : Math.max(1, Math.round(1.5 * move.damageMult)),
            score: 5,
          }));
        }
      } else {
        this.player.state = 'idle';
      }
    }

    // ===== FIGHTER 2D PHYSICS (velocity, gravity, bounce, ground squash) =====
    this._stepPhysics(this.player, dt, true);
    this._stepPhysics(this.enemyVisual, dt, false);

    // Keep fighters from overlapping completely (minimum personal spacing)
    const minSep = 0.095;
    if (this.enemyVisual.xNorm - this.player.xNorm < minSep) {
      const mid = (this.player.xNorm + this.enemyVisual.xNorm) * 0.5;
      this.player.xNorm = Math.max(ARENA_MIN_X, mid - minSep * 0.5);
      this.enemyVisual.xNorm = Math.min(ARENA_MAX_X, mid + minSep * 0.5);
    }

    // Smoothly guide fighters when not actively knocked back or executing a dash
    if (!this.activeMove && !this.finished) {
      const targetP = this.clashTimer > 0.2 ? Math.max(ARENA_MIN_X, this.enemyVisual.xNorm - 0.145) : this.player.homeX;
      this.player.xNorm += (targetP - this.player.xNorm) * Math.min(1, dt * (this.clashTimer > 0.2 ? 6.5 : 3.6));
    }

    // Enemy knockdown -> getup chain!
    if (this.enemyReaction && !this.finished) {
      this.enemyReactionTimer -= dt;
      if (this.enemyReactionTimer <= 0) {
        if (this.enemyReaction === 'knockback' && this.enemyVisual.jumpOffset === 0) {
          this.enemyReaction = 'knockdown';
          this.enemyReactionTimer = 0.34;
          this.enemyAI.state = 'knockdown';
          this.anim.spawnDust(this.enemyVisual.xNorm * this.renderer.width, this.renderer.height * 0.82, 1, 10);
        } else if (this.enemyReaction === 'knockdown') {
          this.enemyReaction = 'getup';
          this.enemyReactionTimer = 0.28;
          this.enemyAI.state = 'getup';
        } else {
          this.enemyReaction = null;
          if (this.enemyAI.state !== 'defeat' && this.enemyAI.state !== 'victory') {
            this.enemyAI.state = 'idle';
          }
        }
      }
    }

    // Smooth enemy spin-kick rotation recovery
    if (Math.abs(this.enemyVisual.rotation) > 0.05) {
      this.enemyVisual.rotation *= Math.max(0, 1 - dt * 11);
    } else {
      this.enemyVisual.rotation = 0;
    }

    if (!this.enemyReaction && !this.finished && this.enemyAI.state !== 'attack' && this.enemyAI.state !== 'special_attack') {
      // Aggressive full-arena pursuit scaling directly with live adaptive enemy speed!
      const chaseSpeed = Math.min(10.5, 4.2 * (this.enemyAI.adaptiveSpeed || this.enemyConfig.moveSpeed || 1));
      const retreatOffset = this.enemyAI.retreatTimer > 0 ? 0.16 : 0;
      const desiredE = Math.min(
        ARENA_MAX_X,
        Math.max(ARENA_MIN_X + 0.12, this.player.xNorm + (this.enemyAI.tactic === 'pressure' ? 0.125 : 0.155) + retreatOffset)
      );
      this.enemyVisual.xNorm += (desiredE - this.enemyVisual.xNorm) * Math.min(1, dt * chaseSpeed);
    }

    // Flash, speed lines & squash-stretch recovery
    if (this.player.hitFlash > 0) this.player.hitFlash -= realDt;
    if (this.enemyVisual.hitFlash > 0) this.enemyVisual.hitFlash -= realDt;
    if (this.player.speedLineAlpha > 0) {
      this.player.speedLineAlpha = Math.max(0, this.player.speedLineAlpha - realDt * 1.35);
    }
    this.player.squashX += (1 - this.player.squashX) * Math.min(1, realDt * 14);
    this.player.squashY += (1 - this.player.squashY) * Math.min(1, realDt * 14);
    this.enemyVisual.squashX += (1 - this.enemyVisual.squashX) * Math.min(1, realDt * 12);
    this.enemyVisual.squashY += (1 - this.enemyVisual.squashY) * Math.min(1, realDt * 12);

    // ===== DYNAMIC CAMERA TRACKING =====
    const midX = (this.player.xNorm + this.enemyVisual.xNorm) * 0.5;
    const clampedCamX = Math.min(0.6, Math.max(0.4, midX));
    this.camera.xNorm += (clampedCamX - this.camera.xNorm) * Math.min(1, realDt * 6);
    this.camera.targetZoom += (1.0 - this.camera.targetZoom) * Math.min(1, realDt * 3.2);
    this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * Math.min(1, realDt * 7.5);

    // ===== SKELETAL POSE INTERPOLATION =====
    this.enemyVisual.state = this.enemyAI.state;
    this.enemyVisual.warningActive = this.enemyAI.isWindingUp();
    this.enemyVisual.isSpecialWarning = this.enemyAI.state === 'special_windup';

    const pPoseTarget = this.player.state;
    const ePoseTarget =
      this.enemyAI.state === 'special_windup'
        ? 'windup'
        : this.enemyAI.state === 'special_attack'
        ? this.enemyAI.activeMove || 'special'
        : this.enemyAI.state === 'attack'
        ? this.enemyAI.activeMove || 'punch'
        : this.enemyAI.state;

    lerpPose(this.player.pose, pPoseTarget, dt * 19, this.renderer.time);
    lerpPose(this.enemyVisual.pose, ePoseTarget, dt * 15, this.renderer.time);
  }

  _stepPhysics(fighter, dt, isPlayer) {
    // Horizontal movement + crisp friction damping
    fighter.xNorm += fighter.vx * dt;
    fighter.vx *= Math.max(0, 1 - dt * 5.8);

    // Arena edge wall bounce for juicy corner slams!
    if (fighter.xNorm < ARENA_MIN_X) {
      fighter.xNorm = ARENA_MIN_X;
      fighter.vx = Math.abs(fighter.vx) * 0.35;
    } else if (fighter.xNorm > ARENA_MAX_X) {
      fighter.xNorm = ARENA_MAX_X;
      if (!isPlayer && fighter.vx > 0.45) {
        this.anim.spawnDust(ARENA_MAX_X * this.renderer.width, this.renderer.height * 0.82, -1, 8);
        this.anim.addShake(0.24);
      }
      fighter.vx = -Math.abs(fighter.vx) * 0.3;
    }

    // Vertical gravity & landing squash
    if (fighter.jumpOffset < 0 || fighter.vy < 0) {
      fighter.vy += GRAVITY * dt;
      fighter.jumpOffset += fighter.vy * dt;
      if (fighter.jumpOffset >= 0) {
        const impact = Math.abs(fighter.vy);
        fighter.jumpOffset = 0;
        fighter.vy = 0;
        if (impact > 220) {
          fighter.squashX = 1.22;
          fighter.squashY = 0.82;
          audioManager.playLand((fighter.xNorm - 0.5) * 1.4);
          this.anim.spawnDust(fighter.xNorm * this.renderer.width, this.renderer.height * 0.82, isPlayer ? 1 : -1, 7);
        }
      }
    }
  }

  _emitSnapshot(immediate = false) {
    if (!this.onSnapshot) return;
    const typing = this.typing.getSnapshot();
    this.onSnapshot({
      immediate,
      mode: this.mode,
      levelNumber: this.levelNumber,
      wave: this.wave,
      paused: this.paused,
      finished: this.finished,
      playerHp: this.player.hp,
      playerMaxHp: this.player.maxHp,
      playerEnergy: Math.round(this.player.energy),
      enemyName: this.enemyConfig.name,
      enemyRank: this.enemyConfig.rank,
      enemyTierLabel: this.enemyConfig.tierLabel,
      // Enemy HP is intentionally hidden from the player HUD!
      enemyTactic: this.enemyAI.tactic || 'balanced',
      arenaKey: this.enemyConfig.arena || 'forest',
      enemyIsBoss: !!this.enemyConfig.isBoss,
      enemyIsElite: !!this.enemyConfig.isElite,
      enemyIsLegendary: !!this.enemyConfig.isLegendary,
      enemyColor: this.enemyConfig.colors.primary,
      lastKeyEvent: this.lastKeyEvent,
      enemyWarning: this.enemyVisual.warningActive,
      enemySpecialWarning: this.enemyVisual.isSpecialWarning,
      enemySpecialName: this.enemyConfig.specialName,
      timeRemaining: Math.ceil(this.timeRemaining),
      hasTimer: this.mode !== 'endless',
      score: Math.round(this.score),
      attackPower: this.attackPower,
      enemiesDefeated: this.enemiesDefeated,
      bannerText: this.bannerText,
      bannerColor: this.bannerColor,
      errorFlash: this.errorFlash,
      wordPulse: this.wordPulse,
      lastScoreGain: this.lastScoreGain,
      lastScoreId: this.lastScoreId,
      lastWasCrit: this.lastWasCrit,
      lastWordCompleteText: this.lastWordCompleteText,
      lastErrorPulseId: this.lastErrorPulseId,
      milestoneEvent: this.milestoneEvent,
      milestoneEventId: this.milestoneEventId,
      typing,
    });
  }
}
