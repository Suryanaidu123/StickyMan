// Centralized Per-User & Guest Persistent Sentence History Manager.
// Shared identically across Website, Windows Electron, and Android Capacitor.
// Uses deterministic FNV-1a content hashes so every sentence has a unique ID
// across all platforms and offline/online sessions!

const GUEST_KEY = 'tw_sentence_hist_guest_v1';
const USER_PREFIX = 'tw_sentence_hist_user_v1_';
const MAX_HISTORY = 5000;

export function hashSentence(text = '') {
  const norm = String(text).toLowerCase().replace(/\s+/g, ' ').trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < norm.length; i++) {
    h ^= norm.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `s_${(h >>> 0).toString(16).padStart(8, '0')}`;
}

function storageKey(userId) {
  return userId ? `${USER_PREFIX}${userId}` : GUEST_KEY;
}

export function loadSentenceHistory(userId = null) {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSentenceHistory(userId = null, ids = []) {
  try {
    if (typeof localStorage === 'undefined') return ids;
    const dedup = Array.from(new Set(ids)).slice(-MAX_HISTORY);
    localStorage.setItem(storageKey(userId), JSON.stringify(dedup));
    return dedup;
  } catch {
    return ids;
  }
}

export function recordSentenceCompleted(userId, sentenceText) {
  if (!sentenceText) return null;
  const id = hashSentence(sentenceText);
  const current = loadSentenceHistory(userId);
  if (!current.includes(id)) {
    current.push(id);
    saveSentenceHistory(userId, current);
  }
  return { id, totalSeen: current.length };
}

export function mergeSentenceHistories(a = [], b = []) {
  const merged = Array.from(new Set([...(a || []), ...(b || [])]));
  return merged.length > MAX_HISTORY ? merged.slice(-MAX_HISTORY) : merged;
}

export { MAX_HISTORY };

