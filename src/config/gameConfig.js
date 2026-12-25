// SINGLE SHARED GAME CONFIGURATION & VERSION SOURCE OF TRUTH
// Used identically by BOTH the Website and the Windows Desktop Application.
// Changing balance, version, or release notes here updates both platforms together!

export const APP_VERSION = '2.2.0';
export const CONFIG_SCHEMA_VERSION = 1;

// Override via VITE_UPDATE_MANIFEST_URL in .env when hosting on your production domain.
export function getUpdateManifestUrl() {
  const configured = import.meta.env?.VITE_UPDATE_MANIFEST_URL?.trim();
  if (configured) return configured;
  if (typeof window !== 'undefined' && /^https?:/i.test(window.location.origin)) {
    return `${window.location.origin}/updates/manifest.json`;
  }
  return 'http://localhost:5173/updates/manifest.json';
}

export const UPDATE_HISTORY = [
  {
    version: '2.2.0',
    date: '2026-12-25',
    channel: 'stable',
    summary: 'Infinite non-repeating 7-tier sentence system synced across Web/Windows/Android + full mobile responsiveness.',
    highlights: [
      '128+ handcrafted sentences + multi-template generator across 7 level bands',
      'Deterministic FNV-1a sentence hashing synced offline & online via Supabase',
      'Zero duplicate sentences across consecutive battles or platforms',
      'Dedicated mobile/tablet/landscape responsive polish across every screen',
    ],
  },
  {
    version: '2.1.0',
    date: '2026-12-25',
    channel: 'stable',
    summary: 'Unified shared system, incremental Windows updates, versioned idempotent cloud sync, and offline transaction queue.',
    highlights: [
      'Centralized shared gameConfig across web and Windows desktop',
      'SHA-256 verified incremental OTA updates with automatic rollback',
      'Idempotent offline sync queue + explicit sync status badges',
      'Live Supabase config & conflict-safe record merging',
    ],
  },
  {
    version: '2.0.0',
    date: '2026-12-25',
    channel: 'stable',
    summary: 'Reference ninja warrior replacement, nonstop adaptive AI, Hollywood 16.4s intro soundtrack, and compact Windows installer.',
    highlights: [
      'Exact reference black/white-outline ninja warrior with crimson headband & cyan visor',
      'Armored counterattacks & WPM-coupled nonstop enemy AI from Level 1',
      'Offline-bundled stereo cinematic intro music & SFX stems',
      'Optimized Windows installer with en-US locale pruning',
    ],
  },
];

// Centralized game balance & economy settings (can also be overridden by Supabase public.game_config!)
export const DEFAULT_GAME_BALANCE = {
  configVersion: CONFIG_SCHEMA_VERSION,
  startingCoins: 0,
  baseLevelCoinReward: 50,
  perLevelCoinStep: 50,
  eliteInterval: 5,
  bossInterval: 10,
  legendaryInterval: 25,
  playerDamageCooldownSec: 0.45,
  enemyAdaptiveSpeedCap: 3.4,
  enemySpeedWpmFactor: 0.011,
  enemySpeedLevelFactor: 0.016,
  enemyMinTelegraphSec: 0.24,
  enemyArmoredCounterHits: 3,
};

let runtimeBalance = { ...DEFAULT_GAME_BALANCE };

export function getGameBalance() {
  return runtimeBalance;
}

export function applyRemoteGameConfig(remoteCfg) {
  if (!remoteCfg || typeof remoteCfg !== 'object') return runtimeBalance;
  runtimeBalance = {
    ...DEFAULT_GAME_BALANCE,
    ...remoteCfg,
  };
  return runtimeBalance;
}

export function compareVersions(a = '0.0.0', b = '0.0.0') {
  const pa = String(a).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

