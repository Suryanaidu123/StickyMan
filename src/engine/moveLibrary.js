// Advanced move library & combo choreography for Typing Warrior.
// Each move defines anticipation/hit timing, skeletal pose, physical dash/jump velocity,
// enemy knockback, hitstop, camera zoom, slow-motion, and VFX styling.

export const MOVES = {
  jab: {
    id: 'jab',
    pose: 'jab',
    duration: 0.2,
    hitAt: 0.42,
    dashSpeed: 0.42,
    jumpVy: 0,
    spinSpeed: 0,
    knockbackX: 0.24,
    knockbackY: 0,
    squash: { x: 1.08, y: 0.94 },
    slashRadius: 42,
    slashThickness: 6,
    slashTilt: 0.05,
    damageMult: 0.85,
    reaction: 'hit',
    hitstop: 0,
    shake: 0.1,
    cameraZoom: 1.02,
    slowMo: 1.0,
    sound: 'punch',
  },
  cross: {
    id: 'cross',
    pose: 'punch',
    duration: 0.24,
    hitAt: 0.45,
    dashSpeed: 0.52,
    jumpVy: 0,
    spinSpeed: 0,
    knockbackX: 0.34,
    knockbackY: 0,
    squash: { x: 1.12, y: 0.92 },
    slashRadius: 48,
    slashThickness: 7,
    slashTilt: -0.08,
    damageMult: 1.0,
    reaction: 'hit',
    hitstop: 0.015,
    shake: 0.15,
    cameraZoom: 1.03,
    slowMo: 1.0,
    sound: 'punch',
  },
  hook: {
    id: 'hook',
    pose: 'hook',
    duration: 0.26,
    hitAt: 0.48,
    dashSpeed: 0.48,
    jumpVy: 0,
    spinSpeed: 0,
    knockbackX: 0.42,
    knockbackY: -35,
    squash: { x: 1.14, y: 0.9 },
    slashRadius: 56,
    slashThickness: 8,
    slashTilt: 0.25,
    damageMult: 1.1,
    reaction: 'stumble',
    hitstop: 0.022,
    shake: 0.22,
    cameraZoom: 1.04,
    slowMo: 1.0,
    sound: 'punch',
  },
  uppercut: {
    id: 'uppercut',
    pose: 'uppercut',
    duration: 0.34,
    hitAt: 0.44,
    dashSpeed: 0.55,
    jumpVy: -310,
    spinSpeed: 0,
    knockbackX: 0.52,
    knockbackY: -340,
    squash: { x: 0.88, y: 1.18 },
    slashRadius: 68,
    slashThickness: 10,
    slashTilt: -0.85,
    damageMult: 1.35,
    reaction: 'knockback',
    hitstop: 0.038,
    shake: 0.38,
    cameraZoom: 1.07,
    slowMo: 0.82,
    sound: 'uppercut',
  },
  lowkick: {
    id: 'lowkick',
    pose: 'lowkick',
    duration: 0.24,
    hitAt: 0.45,
    dashSpeed: 0.48,
    jumpVy: 0,
    spinSpeed: 0,
    knockbackX: 0.36,
    knockbackY: -80,
    squash: { x: 1.12, y: 0.92 },
    slashRadius: 52,
    slashThickness: 7,
    slashTilt: 0.5,
    damageMult: 0.95,
    reaction: 'stumble',
    hitstop: 0.018,
    shake: 0.16,
    cameraZoom: 1.02,
    slowMo: 1.0,
    sound: 'kick',
  },
  roundhouse: {
    id: 'roundhouse',
    pose: 'kick',
    duration: 0.32,
    hitAt: 0.46,
    dashSpeed: 0.65,
    jumpVy: -150,
    spinSpeed: 4.5,
    knockbackX: 0.72,
    knockbackY: -180,
    squash: { x: 1.18, y: 0.88 },
    slashRadius: 72,
    slashThickness: 10,
    slashTilt: -0.15,
    damageMult: 1.25,
    reaction: 'knockback',
    hitstop: 0.032,
    shake: 0.32,
    cameraZoom: 1.06,
    slowMo: 0.9,
    sound: 'kick',
  },
  dash_punch: {
    id: 'dash_punch',
    pose: 'special',
    duration: 0.3,
    hitAt: 0.42,
    dashSpeed: 1.35,
    jumpVy: -80,
    spinSpeed: 0,
    knockbackX: 0.78,
    knockbackY: -140,
    squash: { x: 1.24, y: 0.84 },
    slashRadius: 68,
    slashThickness: 11,
    slashTilt: 0,
    damageMult: 1.3,
    reaction: 'knockback',
    hitstop: 0.032,
    shake: 0.34,
    cameraZoom: 1.07,
    slowMo: 0.86,
    sound: 'crit',
  },
  dash_kick: {
    id: 'dash_kick',
    pose: 'flying_kick',
    duration: 0.34,
    hitAt: 0.46,
    dashSpeed: 1.48,
    jumpVy: -250,
    spinSpeed: 0,
    knockbackX: 0.92,
    knockbackY: -210,
    squash: { x: 1.26, y: 0.82 },
    slashRadius: 76,
    slashThickness: 12,
    slashTilt: 0.12,
    damageMult: 1.4,
    reaction: 'knockback',
    hitstop: 0.038,
    shake: 0.42,
    cameraZoom: 1.09,
    slowMo: 0.8,
    sound: 'crit',
  },
  flying_kick: {
    id: 'flying_kick',
    pose: 'flying_kick',
    duration: 0.38,
    hitAt: 0.48,
    dashSpeed: 1.55,
    jumpVy: -360,
    spinSpeed: 0,
    knockbackX: 1.05,
    knockbackY: -280,
    squash: { x: 1.22, y: 0.86 },
    slashRadius: 84,
    slashThickness: 13,
    slashTilt: 0.18,
    damageMult: 1.5,
    reaction: 'knockdown',
    hitstop: 0.046,
    shake: 0.48,
    cameraZoom: 1.11,
    slowMo: 0.7,
    sound: 'crit',
  },
  spinning_kick: {
    id: 'spinning_kick',
    pose: 'spin_kick',
    duration: 0.38,
    hitAt: 0.5,
    dashSpeed: 1.1,
    jumpVy: -330,
    spinSpeed: 14.5,
    knockbackX: 0.96,
    knockbackY: -250,
    squash: { x: 1.15, y: 0.92 },
    slashRadius: 88,
    slashThickness: 12,
    slashTilt: -0.35,
    damageMult: 1.5,
    reaction: 'knockback',
    hitstop: 0.042,
    shake: 0.46,
    cameraZoom: 1.1,
    slowMo: 0.75,
    sound: 'crit',
  },
  jump_attack: {
    id: 'jump_attack',
    pose: 'ground_slam',
    duration: 0.42,
    hitAt: 0.56,
    dashSpeed: 0.92,
    jumpVy: -420,
    spinSpeed: 6.5,
    knockbackX: 0.88,
    knockbackY: -360,
    squash: { x: 0.84, y: 1.24 },
    slashRadius: 96,
    slashThickness: 14,
    slashTilt: 0.65,
    damageMult: 1.6,
    reaction: 'knockdown',
    hitstop: 0.052,
    shake: 0.56,
    cameraZoom: 1.12,
    slowMo: 0.68,
    sound: 'special',
  },
  knee: {
    id: 'knee',
    pose: 'knee',
    duration: 0.25,
    hitAt: 0.44,
    dashSpeed: 0.78,
    jumpVy: -220,
    spinSpeed: 0,
    knockbackX: 0.52,
    knockbackY: -200,
    squash: { x: 0.92, y: 1.14 },
    slashRadius: 54,
    slashThickness: 8,
    slashTilt: -0.45,
    damageMult: 1.15,
    reaction: 'stumble',
    hitstop: 0.025,
    shake: 0.26,
    cameraZoom: 1.05,
    slowMo: 1.0,
    sound: 'kick',
  },

  // === CINEMATIC SPECIAL MOVES ===
  lightning_dash: {
    id: 'lightning_dash',
    label: 'LIGHTNING DASH',
    pose: 'special',
    duration: 0.46,
    hitAt: 0.42,
    dashSpeed: 2.3,
    jumpVy: -120,
    spinSpeed: 0,
    knockbackX: 1.35,
    knockbackY: -290,
    squash: { x: 1.32, y: 0.78 },
    slashRadius: 112,
    slashThickness: 16,
    slashTilt: 0,
    slashColor: '#00e5ff',
    damageMult: 1.9,
    reaction: 'knockdown',
    hitstop: 0.06,
    shake: 0.72,
    cameraZoom: 1.16,
    slowMo: 0.42,
    isSpecial: true,
    sound: 'special',
  },
  shadow_strike: {
    id: 'shadow_strike',
    label: 'SHADOW STRIKE',
    pose: 'uppercut',
    duration: 0.48,
    hitAt: 0.45,
    dashSpeed: 2.1,
    jumpVy: -280,
    spinSpeed: 8.5,
    knockbackX: 1.25,
    knockbackY: -360,
    squash: { x: 0.88, y: 1.22 },
    slashRadius: 118,
    slashThickness: 16,
    slashTilt: -0.65,
    slashColor: '#c084fc',
    damageMult: 2.0,
    reaction: 'knockdown',
    hitstop: 0.065,
    shake: 0.76,
    cameraZoom: 1.17,
    slowMo: 0.4,
    isSpecial: true,
    sound: 'special',
  },
  meteor_kick: {
    id: 'meteor_kick',
    label: 'METEOR KICK',
    pose: 'flying_kick',
    duration: 0.52,
    hitAt: 0.48,
    dashSpeed: 2.25,
    jumpVy: -460,
    spinSpeed: 0,
    knockbackX: 1.5,
    knockbackY: -380,
    squash: { x: 1.28, y: 0.8 },
    slashRadius: 124,
    slashThickness: 18,
    slashTilt: 0.35,
    slashColor: '#f59e0b',
    damageMult: 2.15,
    reaction: 'knockdown',
    hitstop: 0.072,
    shake: 0.82,
    cameraZoom: 1.18,
    slowMo: 0.36,
    isSpecial: true,
    sound: 'special',
  },
  ground_smash: {
    id: 'ground_smash',
    label: 'GROUND SMASH',
    pose: 'ground_slam',
    duration: 0.54,
    hitAt: 0.56,
    dashSpeed: 1.75,
    jumpVy: -480,
    spinSpeed: 10.5,
    knockbackX: 1.4,
    knockbackY: -420,
    squash: { x: 1.34, y: 0.76 },
    slashRadius: 136,
    slashThickness: 20,
    slashTilt: 0.9,
    slashColor: '#facc15',
    damageMult: 2.2,
    reaction: 'knockdown',
    hitstop: 0.075,
    shake: 0.88,
    cameraZoom: 1.18,
    slowMo: 0.35,
    isSpecial: true,
    sound: 'special',
  },
  crouch_launch: {
    id: 'crouch_launch',
    pose: 'crouch',
    duration: 0.14,
    hitAt: 0.99,
    dashSpeed: 0.55,
    jumpVy: 0,
    spinSpeed: 0,
    knockbackX: 0,
    knockbackY: 0,
    squash: { x: 1.24, y: 0.78 },
    slashRadius: 0,
    slashThickness: 0,
    slashTilt: 0,
    damageMult: 0,
    reaction: 'none',
    hitstop: 0,
    shake: 0,
    cameraZoom: 1.03,
    slowMo: 1.0,
    sound: 'jump',
    noHit: true,
  },
  air_combo: {
    id: 'air_combo',
    pose: 'air_combo',
    duration: 0.3,
    hitAt: 0.45,
    dashSpeed: 1.32,
    jumpVy: -380,
    spinSpeed: 10.5,
    knockbackX: 0.85,
    knockbackY: -280,
    squash: { x: 1.12, y: 0.92 },
    slashRadius: 78,
    slashThickness: 12,
    slashTilt: -0.35,
    damageMult: 1.4,
    reaction: 'knockback',
    hitstop: 0.032,
    shake: 0.36,
    cameraZoom: 1.09,
    slowMo: 0.84,
    sound: 'kick',
  },
  ultimate_combo: {
    id: 'ultimate_combo',
    label: 'ULTIMATE COMBO',
    pose: 'spin_kick',
    duration: 0.62,
    hitAt: 0.46,
    dashSpeed: 2.4,
    jumpVy: -420,
    spinSpeed: 18,
    knockbackX: 1.65,
    knockbackY: -440,
    squash: { x: 1.28, y: 0.82 },
    slashRadius: 150,
    slashThickness: 22,
    slashTilt: -0.25,
    slashColor: '#ff3366',
    damageMult: 2.6,
    reaction: 'knockdown',
    hitstop: 0.08,
    shake: 0.95,
    cameraZoom: 1.2,
    slowMo: 0.32,
    isSpecial: true,
    sound: 'special',
  },
};

export const SPECIAL_POOL = [
  'lightning_dash',
  'shadow_strike',
  'meteor_kick',
  'ground_smash',
];

let lastPickedId = '';

function pickAvoidingRepeat(list) {
  const candidates = list.filter((id) => id !== lastPickedId);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] || list[0];
  lastPickedId = chosen;
  return MOVES[chosen];
}

export const SIGNATURE_COMBOS = [
  // COMBO 1: Dash forward -> Punch -> Uppercut
  ['dash_punch', 'cross', 'uppercut'],
  // COMBO 2: Jump forward (bent-knee anticipation!) -> Flying kick -> Ground slam
  ['crouch_launch', 'flying_kick', 'ground_smash'],
  // COMBO 3: Double punch -> Spinning kick -> Knockback
  ['jab', 'cross', 'spinning_kick'],
  // COMBO 4: Jump attack -> Air combo -> Powerful finishing kick
  ['crouch_launch', 'jump_attack', 'air_combo', 'flying_kick'],
  // COMBO 5: Fast dash -> Multiple punches -> Heavy uppercut
  ['dash_punch', 'jab', 'hook', 'uppercut'],
];

let lastComboIdx = -1;

export function pickSignatureCombo(wpm) {
  if (wpm >= 90) {
    return [MOVES.crouch_launch, MOVES.lightning_dash, MOVES.air_combo, MOVES.ultimate_combo];
  }
  const pool =
    wpm >= 70
      ? [1, 3, 4]
      : wpm >= 50
      ? [0, 1, 2, 3, 4]
      : [0, 2];
  const candidates = pool.filter((i) => i !== lastComboIdx);
  const idx = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
  lastComboIdx = idx;
  return SIGNATURE_COMBOS[idx].map((id) => MOVES[id]);
}

// Pick a snappy strike for continuous mid-sentence typing based on exact WPM bands
export function pickStreakMove(charStreak, wpm) {
  if (charStreak > 0 && charStreak % 50 === 0) {
    return [MOVES.crouch_launch, MOVES.lightning_dash, MOVES.meteor_kick, MOVES.ultimate_combo];
  }
  if (charStreak > 0 && charStreak % 30 === 0) {
    return [MOVES.crouch_launch, MOVES.flying_kick, MOVES.spinning_kick];
  }
  if (charStreak > 0 && charStreak % 20 === 0) {
    return [MOVES.dash_punch, MOVES.uppercut];
  }
  if (charStreak > 0 && charStreak % 15 === 0) {
    return [MOVES.hook, MOVES.roundhouse];
  }
  if (charStreak > 0 && charStreak % 10 === 0) {
    return [MOVES.jab, MOVES.cross];
  }

  if (wpm >= 90) {
    return pickSignatureCombo(wpm);
  }
  if (wpm >= 70) {
    return [pickAvoidingRepeat(['flying_kick', 'air_combo', 'spinning_kick', 'jump_attack', 'dash_kick'])];
  }
  if (wpm >= 50) {
    return [pickAvoidingRepeat(['dash_punch', 'spinning_kick', 'roundhouse', 'dash_kick', 'uppercut'])];
  }
  if (wpm >= 30) {
    return [pickAvoidingRepeat(['jab', 'cross', 'hook', 'flying_kick', 'lowkick', 'knee'])];
  }
  return [pickAvoidingRepeat(['jab', 'cross', 'lowkick'])];
}

// Pick an explosive combo chain when finishing a word cleanly
export function pickWordFinisherMoves(wpm, combo, milestone) {
  if (milestone?.count >= 50) {
    return [MOVES.lightning_dash, MOVES.shadow_strike, MOVES.ultimate_combo];
  }
  if (milestone?.count >= 25) {
    return [MOVES.dash_punch, MOVES.meteor_kick];
  }
  if (wpm >= 90) {
    return [MOVES.dash_punch, MOVES.spinning_kick, MOVES[SPECIAL_POOL[Math.floor(Math.random() * SPECIAL_POOL.length)]]];
  }
  if (wpm >= 60) {
    return [pickAvoidingRepeat(['flying_kick', 'spinning_kick', 'jump_attack', 'dash_kick']), MOVES.uppercut];
  }
  if (wpm >= 35 || combo >= 5) {
    return [pickAvoidingRepeat(['cross', 'hook', 'roundhouse', 'dash_punch', 'knee'])];
  }
  return [pickAvoidingRepeat(['cross', 'lowkick', 'roundhouse', 'uppercut'])];
}

