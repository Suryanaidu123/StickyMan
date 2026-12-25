// Complete sentence content system for TYPING WARRIOR 2.0.
// GUARANTEES:
// - One complete, readable sentence at a time
// - ONLY letters A-Z, digits 0-9, and single spaces (NO punctuation required!)
// - Strict sanitization so displayed text matches accepted input 1-to-1
// - Anti-repeat history buffer + progressive length & vocabulary scaling across 5 tiers

const SENTENCE_TIERS = {
  // Tier 1 (Levels 1-3): short, crisp warrior sentences
  1: [
    'The warrior attacks the enemy',
    'The warrior fights against the powerful enemy',
    'The brave fighter attacks with incredible speed',
    'The shadow warrior protects the ancient kingdom',
    'Become stronger and defeat every enemy',
    'Fight with courage and speed',
    'Become the strongest fighter',
    'Strike fast and win the battle',
    'The dragon attacks the kingdom',
    'Jump high and kick the rival',
    'A true hero never gives up',
    'Keep moving and stay focused',
    'Your fist shines with power',
    'Run forward and break the guard',
    'Stand strong inside the forest',
    'Every quick strike wins victory',
  ],
  // Tier 2 (Levels 4-8): medium sentences with stronger vocabulary
  2: [
    'The shadow warrior is very powerful',
    'Lightning strikes across the dark mountain ridge',
    'Train your reflexes to conquer every challenger',
    'A fearless samurai never turns away from battle',
    'Swift kicks and sharp punches break heavy armor',
    'The crimson fighter rushes forward with fierce energy',
    'Master your rhythm to chain unstoppable combos',
    'The ancient forest echoes with thunder and steel',
    'Victory belongs to fighters with focus and stamina',
    'Dodge the incoming blow and strike back faster',
    'Every flawless word fuels a stronger counterattack',
    'Rise through the ranks and claim your warrior crown',
    'Keep your calm when the rival grows aggressive',
    'Precision turns simple strikes into devastating power',
  ],
  // Tier 3 (Levels 9-14): longer action sentences with challenging words
  3: [
    'The unstoppable champion sweeps through the enemy guard with blinding velocity',
    'Shadows scatter beneath the lantern light as two fearless warriors clash together',
    'Relentless momentum and sharp accuracy shatter even the strongest fortress defense',
    'The crimson samurai leaps into the air and unleashes a thunderbolt spinning kick',
    'Beneath the twilight castle towers the battle intensifies with every rapid keystroke',
    'Endurance separates ordinary brawlers from legendary masters of the typing arena',
    'Channel your adrenaline into clean strikes and push the rival across the battlefield',
    'A disciplined fighter reacts smoothly under pressure without losing a single beat',
    'Chain ten clean words together to trigger a blazing surge of unstoppable strength',
    'Across the mossy ruins echoes the sound of flying kicks and crashing shockwaves',
  ],
  // Tier 4 (Levels 15-24): long sentences + alphanumeric challenge codes
  4: [
    'Warrior 2026 enters Sector 9 with unstoppable speed and razor sharp precision',
    'The dragon 99 guards the volcano gate while thunder shakes the cracked earth below',
    'Strike with 100 percent accuracy to break through the armored elite shield quickly',
    'Shadow 777 unleashes a triple punch combo followed by a towering flying kick attack',
    'Across 50 relentless battles the cyber champion perfected every single dash and parry',
    'Maintain 60 words per minute to unleash nonstop spinning kicks and heavy knockback',
    'Titan 404 charges straight forward but swift reflexes turn danger into crisp victory',
    'Protocol 15 demands fearless focus steady breathing and blazing fingers across every key',
    'The phoenix 24 rises above defeat and ignites the sky with golden flame and thunder',
  ],
  // Tier 5 (Levels 51-100): extreme advanced vocabulary & long demanding structures
  5: [
    'Legendary warrior 2026 confronts the mythic dragon king across the blazing volcano ridge at maximum speed',
    'Extraordinary champions maintain relentless accuracy through 100 furious battles without surrendering momentum',
    'Chronos breaker 999 trembles beneath a devastating meteor kick launched at over 90 words per minute',
    'Synchronize your mind and hands to conquer shadow 7777 and claim ultimate supremacy inside the endless arena',
    'Overdrive protocol 500 unlocks blinding lightning dashes ferocious uppercuts and thunderous spinning air combos',
    'Invincible endurance transforms every fearless challenger into an eternal grandmaster of pure keyboard combat',
    'Through hurricane winds and volcanic embers the sovereign 888 fights with unwavering courage and precision',
    'Victory in level 25 demands extraordinary velocity unstoppable concentration and total mastery of every keystroke',
    'Uncompromising discipline separates formidable contenders from immortal legends forging triumph through relentless pressure',
    'Anticipate treacherous boss combinations execute instantaneous counterattacks and shatter impenetrable steel defenses',
  ],
};

// Procedural endless sentence generator for Levels 51+ and 101+ (infinite unique content!)
const PROC_SUBJECTS = [
  'The relentless grandmaster', 'An unstoppable shadow champion', 'The armored crimson warlord',
  'Mythic sovereign 2026', 'The fearless cyber samurai', 'Titan breaker 9000',
  'The invincible forest guardian', 'Storm emperor 777', 'The legendary arena challenger',
];
const PROC_ACTIONS = [
  'unleashes a devastating avalanche of spinning kicks',
  'executes an extraordinary sequence of lightning dashes and uppercuts',
  'overwhelms formidable defenses with razor sharp precision and velocity',
  'accelerates through treacherous storm winds chaining relentless counterattacks',
  'shatters impenetrable titanium armor beneath thunderous airborne combinations',
  'commands supreme concentration while trading blistering high speed strikes',
];
const PROC_ENDINGS = [
  'to claim eternal supremacy beyond level 100',
  'without surrendering a single heartbeat of unstoppable momentum',
  'across the crumbling twilight castle above blazing volcanic depths',
  'proving that disciplined accuracy conquers every monstrous challenger',
  'under ferocious pressure requiring sustained speed and fierce resolve',
  'as radiant white shockwaves echo throughout the endless battlefield',
];

function buildEndlessHardcoreSentence(tier) {
  const s = PROC_SUBJECTS[Math.floor(Math.random() * PROC_SUBJECTS.length)];
  const a = PROC_ACTIONS[Math.floor(Math.random() * PROC_ACTIONS.length)];
  const e = PROC_ENDINGS[Math.floor(Math.random() * PROC_ENDINGS.length)];
  const extra =
    tier >= 6
      ? ` while sustaining blazing reflexes through combo ${100 + Math.floor(Math.random() * 900)}`
      : '';
  return sanitizeSentence(`${s} ${a} ${e}${extra}`);
}

// Keep ONLY ASCII letters, digits, and single collapsed spaces (no punctuation required!)
export function sanitizeSentence(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isValidSentence(str) {
  return (
    typeof str === 'string' &&
    str.length >= 4 &&
    /^[a-zA-Z0-9 ]+$/.test(str) &&
    !str.includes('  ')
  );
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class ContentGenerator {
  constructor(tier = 1) {
    this.tier = Math.min(6, Math.max(1, tier));
    this.pool = [];
    this.recent = [];
    this.queue = [];
    this.refill();
    this._ensureQueue();
  }

  setConfig(tier) {
    const nextTier = Math.min(6, Math.max(1, tier));
    if (this.tier !== nextTier) {
      this.tier = nextTier;
      this.pool = [];
      this.queue = [];
      this.refill();
      this._ensureQueue();
    }
  }

  refill() {
    const bankKey = Math.min(5, this.tier);
    const list = SENTENCE_TIERS[bankKey] || SENTENCE_TIERS[1];
    const clean = list.map(sanitizeSentence).filter(isValidSentence);
    this.pool = shuffle(clean);
  }

  _pickOne() {
    // Tier 6 (Level 101+) and 50% of Tier 5 generate fresh endless hardcore sentences!
    if (this.tier >= 6 || (this.tier === 5 && Math.random() < 0.55)) {
      const built = buildEndlessHardcoreSentence(this.tier);
      this.recent.push(built.toLowerCase());
      if (this.recent.length > 10) this.recent.shift();
      return built;
    }
    let candidate = '';
    for (let attempt = 0; attempt < 8; attempt++) {
      if (this.pool.length === 0) this.refill();
      candidate = this.pool.pop() || 'The warrior attacks the enemy';
      if (!this.recent.includes(candidate.toLowerCase())) break;
    }
    candidate = sanitizeSentence(candidate) || 'The warrior attacks the enemy';
    this.recent.push(candidate.toLowerCase());
    if (this.recent.length > 10) this.recent.shift();
    return candidate;
  }

  _ensureQueue() {
    while (this.queue.length < 2) {
      this.queue.push(this._pickOne());
    }
  }

  peekNextSentence() {
    this._ensureQueue();
    return this.queue[0];
  }

  nextSentence() {
    this._ensureQueue();
    const s = this.queue.shift();
    this._ensureQueue();
    return s;
  }

  // Compatibility aliases
  peekNextWord() {
    return this.peekNextSentence();
  }

  peekUpcoming(count = 1) {
    this._ensureQueue();
    return this.queue.slice(0, count);
  }

  nextWord() {
    return this.nextSentence();
  }

  nextSegment() {
    return this.nextSentence();
  }
}

export const SENTENCE_BANKS = SENTENCE_TIERS;
export const WORD_BANKS = SENTENCE_TIERS;
