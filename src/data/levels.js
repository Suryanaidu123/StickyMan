// Unlimited endless level progression system for TYPING WARRIOR 2.0.
// Every 5 levels: Elite enemy | Every 10 levels: Major Boss | Every 25 levels: Legendary Warrior.
// Cartoon daytime/atmospheric environments inspired by classic 2D stickman action arenas.

export const ARENA_THEMES = {
  forest: {
    id: 'forest',
    name: 'Emerald Pine Forest',
    skyTop: '#6ce5f0',
    skyMid: '#9ef2f0',
    skyBot: '#cffbe8',
    mountainBack: '#55cfa8',
    mountainMid: '#43b590',
    treeColor: '#3aa685',
    cliffColor: '#8d9b4f',
    cliffEdge: '#6e7c37',
    grassTop: '#7ed932',
    grassMid: '#4caf1f',
    grassInk: '#1b2e13',
    dirtTop: '#7c4421',
    dirtBot: '#562d14',
    dirtSpeck: '#3d1e0c',
    postColor: '#693c1e',
    lanternGlow: '#fef08a',
    accent: '#ffffff',
    particleColor: '#d9f99d',
    isDark: false,
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Mountain Ridge',
    skyTop: '#fb923c',
    skyMid: '#fdba74',
    skyBot: '#fef08a',
    mountainBack: '#c084fc',
    mountainMid: '#9333ea',
    treeColor: '#581c87',
    cliffColor: '#a16207',
    cliffEdge: '#713f12',
    grassTop: '#84cc16',
    grassMid: '#4d7c0f',
    grassInk: '#1a2e05',
    dirtTop: '#6b3410',
    dirtBot: '#431e08',
    dirtSpeck: '#291204',
    postColor: '#4a2511',
    lanternGlow: '#ffedd5',
    accent: '#fef08a',
    particleColor: '#fed7aa',
    isDark: false,
  },
  ruins: {
    id: 'ruins',
    name: 'Ancient Moss Ruins',
    skyTop: '#5eead4',
    skyMid: '#99f6e4',
    skyBot: '#e2e8f0',
    mountainBack: '#64748b',
    mountainMid: '#475569',
    treeColor: '#0f766e',
    cliffColor: '#52796f',
    cliffEdge: '#354f52',
    grassTop: '#4ade80',
    grassMid: '#16a34a',
    grassInk: '#14532d',
    dirtTop: '#57534e',
    dirtBot: '#3f3f46',
    dirtSpeck: '#27272a',
    postColor: '#78716c',
    lanternGlow: '#99f6e4',
    accent: '#ecfeff',
    particleColor: '#bbf7d0',
    isDark: false,
  },
  castle: {
    id: 'castle',
    name: 'Twilight Stone Castle',
    skyTop: '#4338ca',
    skyMid: '#7c3aed',
    skyBot: '#fb7185',
    mountainBack: '#312e81',
    mountainMid: '#1e1b4b',
    treeColor: '#1e293b',
    cliffColor: '#475569',
    cliffEdge: '#334155',
    grassTop: '#22c55e',
    grassMid: '#15803d',
    grassInk: '#052e16',
    dirtTop: '#44403c',
    dirtBot: '#292524',
    dirtSpeck: '#1c1917',
    postColor: '#3f3f46',
    lanternGlow: '#fde047',
    accent: '#ffffff',
    particleColor: '#fef08a',
    isDark: true,
  },
  volcano: {
    id: 'volcano',
    name: 'Crimson Volcano Arena',
    skyTop: '#7f1d1d',
    skyMid: '#dc2626',
    skyBot: '#fb923c',
    mountainBack: '#450a0a',
    mountainMid: '#2a0808',
    treeColor: '#1f1212',
    cliffColor: '#572822',
    cliffEdge: '#3b1510',
    grassTop: '#ef4444',
    grassMid: '#991b1b',
    grassInk: '#290505',
    dirtTop: '#292524',
    dirtBot: '#0c0a09',
    dirtSpeck: '#fb923c',
    postColor: '#1c1917',
    lanternGlow: '#fde047',
    accent: '#fef08a',
    particleColor: '#fdba74',
    isDark: true,
  },
};

const ARENA_CYCLE = ['forest', 'sunset', 'ruins', 'castle', 'volcano'];

const ENEMY_PALETTES = [
  { name: 'Crimson', primary: '#ef233c', glow: '#ff6b7a', visor: '#ffffff', cape: '#b91c1c' },
  { name: 'Azure', primary: '#2563eb', glow: '#60a5fa', visor: '#ffffff', cape: '#1d4ed8' },
  { name: 'Amber', primary: '#f59e0b', glow: '#fcd34d', visor: '#ffffff', cape: '#b45309' },
  { name: 'Violet', primary: '#9333ea', glow: '#c084fc', visor: '#ffffff', cape: '#6b21a8' },
  { name: 'Emerald', primary: '#16a34a', glow: '#4ade80', visor: '#ffffff', cape: '#166534' },
  { name: 'Rose', primary: '#e11d48', glow: '#fb7185', visor: '#ffffff', cape: '#9f1239' },
  { name: 'Cobalt', primary: '#0284c7', glow: '#38bdf8', visor: '#ffffff', cape: '#075985' },
  { name: 'Gold', primary: '#eab308', glow: '#fef08a', visor: '#1e1b4b', cape: '#a16207' },
];

const REGULAR_NAMES = [
  'Red Fighter',
  'Street Striker',
  'Forest Bandit',
  'Iron Brawler',
  'Blade Scout',
  'Storm Kickboxer',
  'Ruin Guard',
  'Shadow Boxer',
  'Twin Fists',
  'Sky Jumper',
];

const ELITE_NAMES = [
  'Crimson Samurai',
  'Vanguard Crusher',
  'Storm Ronin',
  'Tempest Knight',
  'Iron Executioner',
  'Shadow General',
];

const BOSS_NAMES = [
  'DEMON WARLORD',
  'TITAN OVERLORD',
  'VOID EMPEROR',
  'SCARLET SHOGUN',
  'INFERNO KING',
  'CHRONOS BREAKER',
];

const LEGENDARY_NAMES = [
  'MYTHIC DRAGON KING',
  'CELESTIAL SOVEREIGN',
  'ETERNAL GRANDMASTER',
  'OMEGA CHAMPION',
];

const WEAPONS = ['fists', 'knuckles', 'katana', 'greatsword', 'hammer', 'scythe', 'demonblade'];
const HEADGEAR = ['none', 'bandana', 'ronin', 'helm', 'horns', 'crown', 'halo'];

const SPECIAL_NAMES = [
  'Rapid Combo',
  'Flying Slash',
  'Double Strike',
  'Meteor Slam',
  'Shadow Flurry',
  'Crimson Barrage',
  'Thunder Kick',
];

// Progressive infinite difficulty formula: always stronger, always fair & beatable!
export function generateLevel(rawLevelNum = 1) {
  const level = Math.max(1, Math.floor(rawLevelNum));
  const isLegendary = level % 25 === 0;
  const isBoss = !isLegendary && level % 10 === 0;
  const isElite = !isLegendary && !isBoss && level % 5 === 0;

  const tierLabel = isLegendary
    ? 'LEGENDARY'
    : isBoss
    ? 'BOSS BATTLE'
    : isElite
    ? 'ELITE'
    : `STAGE ${level}`;

  // Name & palette cycle deterministically per level
  const palette = isLegendary
    ? { name: 'Legendary', primary: '#eab308', glow: '#fef08a', visor: '#1e1b4b', cape: '#7f1d1d' }
    : isBoss
    ? { name: 'Boss', primary: '#dc2626', glow: '#fb923c', visor: '#fef08a', cape: '#450a0a' }
    : ENEMY_PALETTES[(level - 1) % ENEMY_PALETTES.length];

  const name = isLegendary
    ? `${LEGENDARY_NAMES[Math.floor((level / 25 - 1) % LEGENDARY_NAMES.length)]} ${level > 25 ? `LV${level}` : ''}`.trim()
    : isBoss
    ? `${BOSS_NAMES[Math.floor((level / 10 - 1) % BOSS_NAMES.length)]}`
    : isElite
    ? `${ELITE_NAMES[Math.floor((level / 5 - 1) % ELITE_NAMES.length)]}`
    : `${REGULAR_NAMES[(level - 1) % REGULAR_NAMES.length]}`;

  // HARDCORE balanced infinite scaling — genuinely challenging yet mathematically beatable!
  const targetWpm =
    level <= 5 ? Math.round(25 + (level - 1) * 2.5) :
    level <= 10 ? Math.round(35 + (level - 5) * 2.0) :
    level <= 20 ? Math.round(45 + (level - 10) * 1.5) :
    level <= 35 ? Math.round(60 + (level - 20) * 1.0) :
    level <= 50 ? Math.round(75 + (level - 35) * 1.0) :
    level <= 100 ? Math.round(90 + (level - 50) * 0.4) :
    Math.min(135, Math.round(110 + (level - 100) * 0.25));

  const targetAccuracy =
    level <= 5 ? 85 :
    level <= 10 ? 88 :
    level <= 20 ? 90 :
    level <= 35 ? 92 :
    level <= 50 ? 94 :
    level <= 100 ? 95 : 96;

  // Minimum correct characters required so victories cannot be rushed or cheesed!
  const minCorrectChars = Math.min(480, 45 + level * 7 + (isBoss ? 25 : 0));

  const mult = isLegendary ? 1.48 : isBoss ? 1.28 : isElite ? 1.14 : 1.0;
  // Calibrated mathematically against target WPM DPS for tense, beatable 22-45s duels at EVERY level!
  const hp = Math.round((115 + targetWpm * 6.8 + level * 4.5) * mult);
  // Frequent aggressive hits with FAIR individual damage so skilled players survive nail-biting fights!
  const damage = Math.min(
    5,
    Math.max(
      1,
      Math.round(
        level <= 8 ? 1 :
        level <= 18 ? 2 :
        level <= 45 ? 3 :
        level <= 95 ? 4 : 5
      )
    )
  );
  // Aggressive fast intervals + multi-hit chains scaling indefinitely!
  const attackInterval = Math.max(
    0.55,
    1.36 - Math.log2(level + 1) * 0.13 - (isBoss || isLegendary ? 0.1 : isElite ? 0.06 : 0)
  );
  const moveSpeed = Math.min(2.2, 1.25 + Math.sqrt(level) * 0.1 + (isElite || isBoss ? 0.2 : 0));
  const comboChainMin = isLegendary ? 4 : isBoss ? 3 : level >= 15 ? 3 : 2;
  const comboChainMax = isLegendary ? 6 : isBoss ? 6 : level >= 20 ? 5 : level >= 6 ? 4 : 3;
  // Distinct boss fighting pattern assigned per boss tier
  const bossPatterns = ['meteor_rush', 'shadow_flurry', 'spinning_barrage', 'iron_blitz'];
  const bossPattern = isBoss || isLegendary ? bossPatterns[Math.floor((level / 10) % bossPatterns.length)] : null;

  // Exact 7 progressive typing difficulty bands:
  // L1-5 -> T1 (5-8w), L6-10 -> T2 (8-12w), L11-20 -> T3 (10-15w),
  // L21-35 -> T4 (12-18w), L36-50 -> T5 (15-22w), L51-100 -> T6 (18-25w), L101+ -> T7 (endless)
  const typingTier =
    level <= 5 ? 1 :
    level <= 10 ? 2 :
    level <= 20 ? 3 :
    level <= 35 ? 4 :
    level <= 50 ? 5 :
    level <= 100 ? 6 : 7;

  // Arena environment rotates every 2-3 levels (bosses & legendaries get dramatic arenas!)
  const arena = isLegendary
    ? 'volcano'
    : isBoss
    ? (level % 20 === 0 ? 'volcano' : 'castle')
    : ARENA_CYCLE[Math.floor((level - 1) / 2) % 4]; // forest, sunset, ruins, castle

  const weapon = isLegendary
    ? 'demonblade'
    : isBoss
    ? WEAPONS[(3 + Math.floor(level / 10)) % WEAPONS.length]
    : isElite
    ? WEAPONS[(2 + Math.floor(level / 5)) % 5]
    : level >= 4
    ? WEAPONS[level % 3]
    : 'fists';

  const headgear = isLegendary
    ? 'crown'
    : isBoss
    ? (level % 20 === 0 ? 'crown' : 'horns')
    : isElite
    ? HEADGEAR[2 + (level % 3)]
    : level >= 3
    ? 'bandana'
    : 'none';

  return {
    level,
    tierLabel,
    name,
    rank: isLegendary ? 'Legendary' : isBoss ? 'Boss' : isElite ? 'Elite' : `Level ${level}`,
    archetype: isLegendary || isBoss ? 'boss' : isElite ? 'berserker' : level % 3 === 0 ? 'assassin' : 'brawler',
    hp,
    damage,
    attackInterval,
    moveSpeed,
    specialName: level >= 2 ? SPECIAL_NAMES[level % SPECIAL_NAMES.length] : null,
    specialCooldown: Math.max(3.8, 7.2 - Math.log2(level + 1) * 0.65),
    specialDamageMult: isLegendary ? 1.85 : isBoss ? 1.65 : 1.38,
    typingTier,
    contentMode: 'words', // STRICT WORD-ONLY MODE
    timeLimit: isLegendary ? 180 : isBoss ? 150 : 120,
    difficulty: isLegendary ? 'Legendary' : isBoss ? 'Boss' : isElite ? 'Elite' : level <= 3 ? 'Easy' : level <= 9 ? 'Medium' : 'Hard',
    xpReward: Math.round((100 + level * 28) * mult),
    coinReward: 50 + level * 50 + (isLegendary ? 500 : isBoss ? 220 : isElite ? 100 : 0),
    isBoss: isBoss || isLegendary,
    isElite,
    isLegendary,
    arena,
    colors: palette,
    weapon,
    headgear,
    scale: isLegendary ? 1.24 : isBoss ? 1.18 : isElite ? 1.09 : 1.02,
    blockChance: Math.min(0.48, 0.16 + level * 0.011 + (isBoss ? 0.08 : 0)),
    dodgeChance: Math.min(0.32, 0.08 + level * 0.007 + (isElite || isBoss ? 0.05 : 0)),
    comboChainMin,
    comboChainMax,
    bossPattern,
    targetWpm,
    targetAccuracy,
    minCorrectChars,
  };
}

// Keep convenient helpers for existing imports
export function getLevelByNumber(num) {
  return generateLevel(num);
}

export function generateEndlessEnemy(wave) {
  return generateLevel(wave);
}

// Preview list for level selector (dynamically extends as player progresses!)
export function getLevelsRange(start = 1, count = 25) {
  const out = [];
  for (let i = start; i < start + count; i++) {
    out.push(generateLevel(i));
  }
  return out;
}

export const LEVELS = getLevelsRange(1, 25);
