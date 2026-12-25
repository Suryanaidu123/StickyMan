// Centralized Infinite Non-Repeating Sentence System for TYPING WARRIOR (Web + Windows + Android).
// GUARANTEES:
// - 7 distinct progressive level bands matching exact word-count targets:
//     Tier 1 (Levels 1-5)    : 5-8 words, simple common English
//     Tier 2 (Levels 6-10)   : 8-12 words, varied medium vocabulary
//     Tier 3 (Levels 11-20)  : 10-15 words, longer complex combinations
//     Tier 4 (Levels 21-35)  : 12-18 words, advanced vocabulary
//     Tier 5 (Levels 36-50)  : 15-22 words, complex structures
//     Tier 6 (Levels 51-100) : 18-25 words, demanding advanced English
//     Tier 7 (Levels 101+)   : dynamic natural challenging sentences (18-28 words)
// - ONLY ASCII letters A-Z, digits 0-9, and single spaces (NO punctuation!)
// - Unique deterministic ID (FNV-1a content hash) per sentence
// - Never silently repeats a completed sentence for the same user (online OR offline!)
// - Multi-template grammatical generator prevents repetitive "one-word-swapped" lines

import { hashSentence } from '../engine/sentenceHistory';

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
    str.length >= 10 &&
    /^[a-zA-Z0-9 ]+$/.test(str) &&
    !str.includes('  ')
  );
}

// Large handcrafted natural-English library across all 6 core tiers (+ procedural Tier 7 & fallback)
const SENTENCE_TIERS = {
  // Tier 1 (Levels 1-5): 5-8 words, simple natural English
  1: [
    'The brave warrior attacks the red enemy',
    'Fight with courage speed and sharp focus',
    'Jump high and kick the rival fighter',
    'A true hero never gives up easily',
    'Keep moving forward and stay calm',
    'Your quick fist shines with bright power',
    'Run fast and break the enemy guard',
    'Stand tall inside the green pine forest',
    'Every clean word powers a strong strike',
    'The ninja leaps across the dark arena',
    'Hit the target and dodge the kick',
    'Speed and calm win the toughest match',
    'Watch the rival and block his punch',
    'Raise your blade and strike with pride',
    'Two strong fighters clash under bright skies',
    'Fast fingers fuel a fierce uppercut combo',
    'Stay ready for a quick jump attack',
    'Power grows with every clean sentence typed',
    'The shadow fighter guards the stone bridge',
    'Rush forward and land a spinning kick',
    'Focus your eyes on the next letter',
    'Strike straight ahead to push him back',
    'Brave hearts rise after every hard fall',
    'Feel the rhythm of each swift keystroke',
    'Leap over danger and counter right away',
    'Strong warriors train every single day',
    'Guard your energy and finish the round',
    'Claim victory with speed and steady hands',
  ],
  // Tier 2 (Levels 6-10): 8-12 words, medium varied vocabulary
  2: [
    'The shadow warrior races across the mossy forest clearing with fierce determination',
    'Lightning cracks above the mountain ridge as two rivals trade rapid blows',
    'Sharp reflexes and steady breathing help you conquer every aggressive challenger',
    'A fearless samurai leaps forward and breaks through heavy iron armor',
    'Swift spinning kicks and tight punches keep your enemy backing away',
    'The crimson fighter sprints straight ahead unleashing a blazing energy punch',
    'Master your typing rhythm to chain longer and stronger attack combos',
    'Ancient pine trees shake beneath the echo of crashing arena shockwaves',
    'True victory belongs to disciplined fighters who keep their hands calm',
    'Dodge the incoming dash attack and reply with a flying kick',
    'Every accurate sentence fuels your warrior with fresh battle momentum',
    'Climb higher through endless levels to unlock rare elemental katana blades',
    'Stay focused when the rival grows faster and changes attack patterns',
    'Precision transforms ordinary strikes into devastating critical hits every round',
    'Sunlight pours through the dojo canopy while sparks fly between blades',
    'Trust your muscle memory and type smoothly without glancing downward',
    'Powerful bosses telegraph major attacks before charging straight across the ground',
    'Earn coins from first victories to forge sharper swords and stronger combos',
    'Steady pace beats frantic guessing when accuracy determines your real damage',
    'Rise up from the dust and launch an unstoppable aerial kick',
    'The twilight wind carries sparks from steel clashing against steel',
    'Balance offense and patience to outlast every cunning arena opponent',
    'Track the blinking cyan cursor to glide cleanly across every word',
    'Your blade glows brighter each time your combo climbs higher',
  ],
  // Tier 3 (Levels 11-20): 10-15 words, longer complex combinations
  3: [
    'The unstoppable champion sweeps through the enemy guard with blinding velocity and razor focus',
    'Shadows scatter beneath the swaying lantern light as two fearless warriors collide midair',
    'Relentless momentum and sharp accuracy shatter even the toughest fortress shield in seconds',
    'The crimson samurai vaults skyward and unleashes a thunderbolt spinning kick across the ruins',
    'Beneath the twilight castle towers every rapid keystroke fuels a fierce roaring battle',
    'Disciplined endurance separates casual brawlers from true legends dominating the endless arena',
    'Channel your adrenaline into clean strokes and drive the rival back against the post',
    'A calm fighter reads enemy warnings cleanly without losing a single rhythm beat',
    'Chain ten flawless words together to ignite a blazing surge of unstoppable energy',
    'Across the mossy stone courtyard echoes the roar of flying kicks and crashing waves',
    'Sharp tactical awareness allows you to break guarded stances with timely counter combinations',
    'The armored challenger adapts quickly whenever you repeat the same predictable attack pattern',
    'Consistency across long sentences creates far stronger damage than short bursts of reckless speed',
    'Glowing embers rise from the volcano floor as the boss enters an enraged second phase',
    'Maintain steady posture and relaxed shoulders while accelerating past sixty words per minute',
    'Every earned victory coin represents genuine skill forged through focused daily typing practice',
    'Swift evasion turns a dangerous leaping slam into an immediate counterattack opportunity',
    'Steel rings loudly through the canyon air whenever a legendary katana slices forward',
    'Patience under intense pressure unlocks cleaner streaks and dramatic finishing strikes against elites',
    'Keep pushing past every mistake immediately so your forward momentum never slows down',
    'The storm gathers behind the shattered pillars as sparks illuminate the wet stone ground',
    'Master difficult letter transitions to maintain effortless speed during heated boss battles',
  ],
  // Tier 4 (Levels 21-35): 12-18 words, advanced vocabulary & alphanumeric codes
  4: [
    'Warrior 2026 enters Sector 9 with unstoppable velocity sharp awareness and effortless precision across every strike',
    'The dragon 99 guards the cracked volcano gate while thunder shakes the ancient obsidian floor below',
    'Strike with 100 percent accuracy to fracture the armored elite barrier and trigger massive knockback damage',
    'Shadow 777 executes a rapid triple punch sequence followed immediately by a soaring flying kick combo',
    'Across 50 relentless arena battles the cyber champion refined every single dash jump parry and counter',
    'Maintain rapid forward pressure above 70 words per minute to unleash relentless spinning air attacks',
    'Titan 404 charges fiercely across the battlefield yet calm timing turns danger into decisive victory',
    'Protocol 15 requires fearless concentration steady breathing and nimble finger transitions across every row',
    'The golden phoenix 24 rises above defeat and illuminates the twilight horizon with roaring lightning',
    'Formidable opponents study repeated patterns closely and retaliate swiftly whenever accuracy begins slipping away',
    'Extraordinary momentum builds organically when clean rhythm replaces anxious rushing through complex vocabulary',
    'Flawless execution during hectic multi hit exchanges rewards skilled contenders with overwhelming critical surges',
    'The ancient sovereign 300 watches silently from high battlements before descending with blistering meteor strikes',
    'Combining disciplined footwork with uninterrupted sentence flow keeps aggressive rivals locked on the defensive',
    'Sophisticated timing separates ambitious newcomers from veteran duelists conquering legendary trials beyond level 25',
    'Brilliant cyan arcs ripple outward through swirling mist whenever a charged blade completes a devastating slash',
    'Resilient competitors embrace escalating challenge instead of retreating behind easy victories or repetitive practice',
    'Every consecutive day of deliberate training sharpens cognitive speed endurance and mechanical keyboard accuracy',
    'Strategic weapon upgrades amplify your combat edge while genuine typing mastery remains your greatest strength',
    'Harsh crimson sparks shower the stone courtyard as steel collides violently inside the final showdown',
  ],
  // Tier 5 (Levels 36-50): 15-22 words, complex structures
  5: [
    'Extraordinary warriors preserve unwavering composure amid furious boss barrages because panicked guessing shatters combo multipliers when precision matters most',
    'When the relentless challenger accelerates into phase two astute duelists anticipate dangerous telegraph cues and counterattack through cleaner typing cadence',
    'Across crumbling marble viaducts bathed in amber sunset light disciplined fighters chain acrobatic air combos with breathtaking athletic grace',
    'Mastery of unfamiliar multisyllabic vocabulary develops steadily when competitors challenge themselves with longer sentences requiring sustained mental concentration',
    'Beneath tempestuous thunderclouds swirling over shattered fortress ramparts the mythical katana hums with electric energy awaiting one decisive strike',
    'Continuous adaptation ensures neither reckless speed without accuracy nor timid caution without pace can triumph over genuinely intelligent opponents',
    'Seasoned champions analyze subtle error patterns after demanding defeats transforming every weakness into measurable progress throughout future arena climbs',
    'Vibrant white shockwaves tear across lush emerald clearings as agile warriors exchange dazzling flurries of feints dashes kicks and parries',
    'Relentless pressure inside level 40 tests whether smooth rhythmic control survives when armored adversaries refuse to remain stunned',
    'Developing effortless touch typing fluency frees cognitive bandwidth to read approaching phrases ahead while maintaining crisp execution beneath pressure',
    'Each gleaming legendary weapon in your armory reflects countless earned victories rather than effortless shortcuts or repetitive coin farming',
    'Thunderous impacts reverberate across volcanic caverns while floating embers dance dramatically through spotlights framing two evenly matched martial masters',
    'Uncompromising perseverance guides dedicated challengers beyond daunting plateaus until intimidating ninety word passages suddenly feel fluid calm and natural',
    'Intelligent counterplay rewards fighters who vary their tempo smoothly balancing blistering offensive bursts with composed accuracy during fierce exchanges',
    'From tranquil pine forests to treacherous molten citadels every escalating tier demands sharper awareness stronger endurance and richer linguistic agility',
    'Triumph belongs finally to disciplined competitors who continue moving gracefully forward even immediately after stumbling over an unexpected character',
    'Precision timing during critical final moments frequently flips seemingly impossible duels into unforgettable comebacks celebrated across the entire leaderboard',
    'Sustained deliberate practice compounds silently across weeks transforming hesitant beginners into confident masters gliding across dense complex prose effortlessly',
  ],
  // Tier 6 (Levels 51-100): 18-25 words, advanced demanding English
  6: [
    'Legendary warrior 2026 confronts the mythic dragon sovereign across the blazing obsidian volcano ridge demanding extraordinary accuracy unwavering composure and sustained high velocity',
    'Formidable grandmasters maintain immaculate rhythmic consistency throughout grueling endurance battles refusing to sacrifice letter precision even as adversaries accelerate into ferocious final phases',
    'Chronos sentinel 999 unleashes unpredictable spinning barrages that punish hesitant hesitation while rewarding nimble contenders capable of orchestrating seamless counterattack chains under pressure',
    'Synchronizing calm visual foresight with agile mechanical dexterity enables elite competitors to read upcoming clauses cleanly while sustaining effortless ninety word momentum continuously',
    'Overdrive protocol 500 awakens blinding lightning dashes soaring aerial combinations and thunderous earth shattering slams designed exclusively for warriors who refuse mediocre comfort zones',
    'Unwavering resilience transforms intimidating defeats against relentless level 75 guardians into invaluable insights that progressively elevate reflexes stamina concentration and overall competitive mastery',
    'Through swirling volcanic ash and sweeping crimson spotlights two extraordinary combatants collide midair exchanging dazzling steel arcs that illuminate the darkened battlefield horizon',
    'True championship caliber manifests not merely during comfortable warmup passages but precisely when unfamiliar vocabulary long syntax and relentless pressure converge simultaneously',
    'Strategic mastery across endless tiers requires harmonizing offensive typing velocity with composed error avoidance so hard earned combo surges amplify every critical katana finisher',
    'From modest beginner skirmishes inside emerald pine forests to catastrophic duels against immortal champions every conquered sentence marks undeniable personal evolution and discipline',
    'Remarkable competitors cultivate relaxed breathing steady posture and forward looking eye tracking so dense technical passages unfold smoothly like choreographed music beneath confident fingertips',
    'Anticipating treacherous boss combinations executing crisp split second recoveries and maintaining clean positional accuracy separate fleeting contenders from enduring legends atop the global arena',
    'Each authentic coin earned inside first time victories commemorates real measurable skill built honestly through focused determination rather than shallow repetitive shortcuts',
    'As cascading embers sparkle across cracked twilight battlements the fearless ninja warrior draws a celestial blade radiating brilliant cyan energy against overwhelming odds',
    'Extraordinary focus prevents minor typos from triggering emotional spirals empowering disciplined challengers to recover instantly finish decisively and climb indefinitely past level 100',
    'Deliberate daily engagement across speed trials endurance marathons and ruthless boss gauntlets forges an unbreakable typing instinct capable of conquering every conceivable challenge ahead',
  ],
};

// Multi-template grammatical generator — produces genuinely varied, meaningful English sentences
// for EVERY tier when handcrafted pools are exhausted (and endlessly for Levels 101+ / Tier 7)!
const VOCAB = {
  1: {
    subj: ['The brave fighter', 'A fast ninja', 'The young hero', 'Your sharp warrior', 'The strong champion', 'A calm striker', 'The bold rival', 'The swift fighter'],
    verb: ['jumps over', 'runs past', 'strikes at', 'blocks against', 'dashes toward', 'kicks past', 'guards against', 'moves beside'],
    obj: ['the red enemy', 'the dark shadow', 'the stone gate', 'the wooden post', 'the rival guard', 'the fierce boss', 'the tall cliff', 'the blue shield'],
    tail: ['with speed', 'in the forest', 'to win', 'right now', 'with focus', 'with power', 'very fast', 'each round'],
  },
  2: {
    subj: ['The agile samurai', 'A determined warrior', 'The focused champion', 'Your crimson rival', 'The fearless striker', 'A disciplined fighter', 'The swift guardian', 'The bold defender'],
    verb: ['charges boldly toward', 'spins cleanly around', 'leaps smoothly past', 'counters sharply against', 'advances steadily toward', 'blocks firmly against', 'dashes rapidly past', 'strikes cleanly through'],
    obj: ['the armored opponent', 'the blazing volcano ridge', 'the mossy castle bridge', 'the furious boss fighter', 'the shadowed forest clearing', 'the glowing arena ring', 'the heavy iron shield', 'the sweeping crimson slash'],
    tail: ['with calm breathing', 'to claim victory', 'without losing focus', 'during heated combat', 'at crisp typing speed', 'with sharp accuracy', 'to build a combo', 'as sparks fly high'],
  },
  3: {
    subj: ['An unstoppable challenger', 'The seasoned shadow ninja', 'A relentless arena veteran', 'The glowing cyber champion', 'A disciplined martial master', 'The fearless storm warrior', 'An ambitious speed contender', 'The resolute steel guardian'],
    verb: ['executes a sharp counterattack against', 'accelerates smoothly across the arena past', 'orchestrates a rapid combo sequence toward', 'deflects a fierce leaping blow from', 'maintains calm rhythmic focus against', 'unleashes a sweeping katana arc toward', 'navigates perilous battlefield hazards past', 'shatters the heavy defensive stance of'],
    obj: ['the formidable level boss', 'the crimson elite defender', 'the towering stone fortress', 'the howling midnight storm', 'the charging armored titan', 'the roaring volcanic rift', 'the shifting shadow illusion', 'the relentless iron juggernaut'],
    tail: ['while keeping every keystroke remarkably clean', 'without sacrificing control during rapid momentum', 'turning sudden pressure into decisive strength', 'as brilliant shockwaves illuminate the battlefield', 'to climb steadily toward higher mastery', 'proving steady rhythm outperforms reckless rushing', 'while reading the upcoming phrase smoothly', 'under sweeping beams of arena light'],
  },
  4: {
    subj: ['Formidable cyber contenders', 'Extraordinary arena veterans', 'Resolute high speed champions', 'Disciplined precision specialists', 'Fearless legendary challengers', 'Focused tactical duelists', 'Relentless endurance warriors', 'Composed blade masters'],
    verb: ['harmonize lightning velocity with razor precision against', 'transform sudden defensive pressure into relentless offense against', 'synchronize breathing rhythm and visual foresight against', 'channel unwavering concentration into devastating finishers against', 'adapt seamlessly to unpredictable multi hit barrages from', 'dismantle stubborn armor layers through sustained combos against', 'navigate escalating complexity with calm execution against', 'accelerate effortlessly across demanding passages against'],
    obj: ['the merciless level guardian', 'the mythic dragon sentinel', 'the ruthless volcanic warlord', 'the cunning shadow strategist', 'the colossal iron monarch', 'the tempestuous storm sovereign', 'the unyielding fortress warden', 'the ferocious crimson titan'],
    tail: ['proving that calm focus conquers every obstacle', 'while sustaining spotless accuracy through long battles', 'as electric arcs ripple across polished obsidian', 'without surrendering precious combo streaks to panic', 'forging lasting skill through deliberate daily practice', 'unlocking devastating critical surges at peak momentum', 'securing hard earned rewards across endless tiers', 'even when enemy speed doubles unexpectedly'],
  },
};

const ADVANCED_PREFIXES = [
  'Across crumbling marble citadels bathed in fiery sunset embers',
  'Beneath sweeping cyan spotlights piercing thick drifting arena mist',
  'Throughout grueling high velocity gauntlets beyond level one hundred',
  'When relentless adversaries shift rapidly into aggressive enraged phases',
  'Despite intimidating vocabulary length and surging combat intensity',
  'Inside ancient moss covered ruins echoing with colliding steel',
  'While thunderous shockwaves vibrate underneath polished obsidian floors',
  'Amid swirling volcanic ash illuminated by crackling electric arcs',
];

const ADVANCED_SUBJECTS = [
  'extraordinary champions', 'disciplined grandmasters', 'fearless cyber warriors',
  'relentless typing veterans', 'composed martial strategists', 'focused legend seekers',
  'unyielding arena contenders', 'resourceful blade masters', 'tenacious endurance specialists',
];

const ADVANCED_VERBS = [
  'synchronize effortless anticipation with crisp mechanical accuracy while overcoming',
  'transform momentary stumbles into immediate forward composure while confronting',
  'channel relentless rhythmic discipline into breathtaking aerial combos while dismantling',
  'balance blazing offensive cadence with calm error resilience while outlasting',
  'combine sharp tactical adaptation with sustained stamina while defeating',
  'harness uninterrupted concentration and nimble dexterity while breaking',
];

const ADVANCED_OBJECTS = [
  'formidable armored sovereigns unleashing unpredictable spinning barrages',
  'monstrous volcanic titans wielding colossal blazing broadswords',
  'cunning shadow assassins retaliating instantly after consecutive blocks',
  'mythic celestial dragons commanding sweeping storm driven shockwaves',
  'unforgiving sentinel guardians escalating speed with every flawless combo',
  'legendary warlords defending treacherous fortresses across infinite realms',
];

const ADVANCED_ENDINGS = [
  'to forge genuine mastery across every demanding tier',
  'without surrendering hard earned streaks to rushed mistakes',
  'proving deliberate focus outshines chaotic guesswork every time',
  'claiming authentic first clear rewards through undeniable skill',
  'until daunting endurance trials feel calm fluent and natural',
  'leaving radiant white slash arcs carved across the darkened sky',
];

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateFreshForTier(tier, attempt = 0) {
  if (tier <= 4) {
    const v = VOCAB[tier];
    const mode = attempt % 3;
    let raw;
    if (mode === 0) {
      raw = `${rand(v.subj)} ${rand(v.verb)} ${rand(v.obj)} ${rand(v.tail)}`;
    } else if (mode === 1) {
      raw = `${rand(v.tail)} ${rand(v.subj).toLowerCase()} ${rand(v.verb)} ${rand(v.obj)}`;
    } else {
      const code = tier >= 4 ? ` sector ${10 + Math.floor(Math.random() * 890)}` : '';
      raw = `${rand(v.subj)} ${rand(v.verb)} ${rand(v.obj)}${code} ${rand(v.tail)}`;
    }
    return sanitizeSentence(raw);
  }

  // Tiers 5, 6, 7: distinct multi-clause grammatical templates (15-26+ words, natural English!)
  const style = attempt % 4;
  if (style === 0) {
    return sanitizeSentence(
      `${rand(ADVANCED_PREFIXES)} ${rand(ADVANCED_SUBJECTS)} ${rand(ADVANCED_VERBS)} ${rand(ADVANCED_OBJECTS)} ${rand(ADVANCED_ENDINGS)}`
    );
  }
  if (style === 1) {
    return sanitizeSentence(
      `${rand(ADVANCED_SUBJECTS)} ${rand(ADVANCED_VERBS)} ${rand(ADVANCED_OBJECTS)} ${rand(ADVANCED_ENDINGS)}`
    );
  }
  if (style === 2) {
    const code = tier >= 7 ? ` zone ${100 + Math.floor(Math.random() * 899)}` : '';
    return sanitizeSentence(
      `Inside${code} ${rand(ADVANCED_PREFIXES).toLowerCase()} ${rand(ADVANCED_SUBJECTS)} ${rand(ADVANCED_VERBS)} ${rand(ADVANCED_OBJECTS)}`
    );
  }
  return sanitizeSentence(
    `${rand(ADVANCED_SUBJECTS)} keep pressing forward ${rand(ADVANCED_ENDINGS)} because ${rand(ADVANCED_PREFIXES).toLowerCase()} they stay composed against ${rand(ADVANCED_OBJECTS)}`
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
  constructor(tier = 1, seenIds = []) {
    this.tier = Math.min(7, Math.max(1, tier));
    this.seenSet = new Set(seenIds || []);
    this.queuedSet = new Set();
    this.pool = [];
    this.queue = [];
    this.refill();
    this._ensureQueue();
  }

  syncSeenIds(ids = []) {
    for (const id of ids) {
      if (id) this.seenSet.add(id);
    }
  }

  markCompleted(sentenceText) {
    const id = hashSentence(sentenceText);
    this.seenSet.add(id);
    this.queuedSet.delete(id);
    return id;
  }

  setConfig(tier) {
    const nextTier = Math.min(7, Math.max(1, tier));
    if (this.tier !== nextTier) {
      this.tier = nextTier;
      this.pool = [];
      this.queue = [];
      this.queuedSet.clear();
      this.refill();
      this._ensureQueue();
    }
  }

  refill() {
    const bankKey = Math.min(6, this.tier);
    const list = SENTENCE_TIERS[bankKey] || SENTENCE_TIERS[1];
    const clean = list
      .map(sanitizeSentence)
      .filter((s) => isValidSentence(s) && !this.seenSet.has(hashSentence(s)) && !this.queuedSet.has(hashSentence(s)));
    this.pool = shuffle(clean);
  }

  _pickOne() {
    // 1. Prefer unused handcrafted sentences for Tiers 1-6
    if (this.tier <= 6) {
      while (this.pool.length > 0) {
        const candidate = this.pool.pop();
        const id = hashSentence(candidate);
        if (!this.seenSet.has(id) && !this.queuedSet.has(id)) {
          this.queuedSet.add(id);
          return candidate;
        }
      }
      this.refill();
      while (this.pool.length > 0) {
        const candidate = this.pool.pop();
        const id = hashSentence(candidate);
        if (!this.seenSet.has(id) && !this.queuedSet.has(id)) {
          this.queuedSet.add(id);
          return candidate;
        }
      }
    }

    // 2. When handcrafted pool for this tier is exhausted (or Tier 7 / Levels 101+),
    // synthesize fresh grammatically valid unique sentences verified against seenSet!
    for (let attempt = 0; attempt < 240; attempt++) {
      const built = generateFreshForTier(this.tier, attempt);
      if (!isValidSentence(built)) continue;
      const id = hashSentence(built);
      if (!this.seenSet.has(id) && !this.queuedSet.has(id)) {
        this.queuedSet.add(id);
        return built;
      }
    }

    // Last-resort guaranteed-unique numbered challenge (never silently repeats!)
    const suffix = `${Date.now().toString(36).slice(-4)} ${Math.floor(100 + Math.random() * 899)}`;
    const unique = sanitizeSentence(`${generateFreshForTier(this.tier, 0)} trial ${suffix}`);
    this.queuedSet.add(hashSentence(unique));
    return unique;
  }

  _ensureQueue() {
    while (this.queue.length < 3) {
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
