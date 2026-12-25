// Authentication & Cloud Sync service for TYPING WARRIOR 2.0.
// Supports REAL Supabase Auth + Postgres database when VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY are set.
// When unconfigured locally, provides a secure client-side fallback using Web Crypto salted PBKDF2-SHA256
// password hashes (NEVER plain-text passwords in LocalStorage!).

import { createClient } from '@supabase/supabase-js';
import { applyRemoteGameConfig } from '../config/gameConfig';
import { createDefaultSave, persistSave } from './saveSystem';
import { clearSyncQueueForUser, enqueueSyncOp, isOnline, mergeProgressSafe } from './syncEngine';

const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const LOCAL_ACCOUNTS_KEY = 'tw_accounts_hashed_v2';
const LOCAL_SESSION_KEY = 'tw_active_session_v2';
const LOCAL_PROFILE_PREFIX = 'tw_profile_v2_';

// Web Crypto salted PBKDF2-SHA256 hash — zero plain-text passwords stored anywhere!
async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBytes = new Uint8Array(saltHex.match(/.{2}/g).map((b) => parseInt(b, 16)));
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSaltHex() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function loadLocalAccounts() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts) {
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function getProfileStorageKey(userId) {
  return `${LOCAL_PROFILE_PREFIX}${userId}`;
}

export async function getActiveSession() {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data?.session?.user;
    if (user) {
      const sess = {
        id: user.id,
        email: user.email,
        username: user.user_metadata?.username || user.email?.split('@')[0] || 'Warrior',
        provider: 'supabase',
      };
      // Cache encrypted session in Windows Desktop vault for offline startup!
      if (window.suryacoreDesktop?.vaultSet) {
        window.suryacoreDesktop.vaultSet('session', sess).catch(() => {});
      }
      return sess;
    }
  }
  // Windows Desktop encrypted offline session fallback
  if (window.suryacoreDesktop?.vaultGet) {
    const cached = await window.suryacoreDesktop.vaultGet('session');
    if (cached?.id) return cached;
  }
  try {
    const raw =
      localStorage.getItem(LOCAL_SESSION_KEY) || sessionStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function registerUser({ username, email, password }) {
  const cleanUser = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanUser.length < 3 || !/^[a-zA-Z0-9_]+$/.test(cleanUser)) {
    throw new Error('Username must be at least 3 letters/numbers (underscores allowed).');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  if (supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { username: cleanUser } },
    });
    if (error) throw new Error(error.message);
    const user = data.user;
    if (!data.session) {
      return {
        needsEmailConfirm: true,
        message: 'Account created! Please check your email inbox and click the confirmation link before logging in.',
      };
    }
    const initial = { ...createDefaultSave(), playerName: cleanUser };
    await supabase.from('player_profiles').upsert({
      id: user.id,
      username: cleanUser,
      save_data: initial,
      updated_at: new Date().toISOString(),
    });
    return {
      id: user.id,
      email: cleanEmail,
      username: cleanUser,
      provider: 'supabase',
    };
  }

  const accounts = loadLocalAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    throw new Error('An account with this email already exists.');
  }
  if (accounts.some((a) => a.username.toLowerCase() === cleanUser.toLowerCase())) {
    throw new Error('This username is already taken.');
  }

  const salt = generateSaltHex();
  const passwordHash = await hashPassword(password, salt);
  const id = `usr_${crypto.randomUUID()}`;
  const account = { id, username: cleanUser, email: cleanEmail, salt, passwordHash, createdAt: new Date().toISOString() };
  accounts.push(account);
  saveLocalAccounts(accounts);

  const initialSave = { ...createDefaultSave(), playerName: cleanUser };
  localStorage.setItem(getProfileStorageKey(id), JSON.stringify(initialSave));

  const session = { id, email: cleanEmail, username: cleanUser, provider: 'local' };
  localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function loginUser({ identifier, password, remember = true }) {
  const cleanId = identifier.trim().toLowerCase();
  if (!cleanId || !password) {
    throw new Error('Please enter your email/username and password.');
  }

  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanId,
      password,
    });
    if (error) throw new Error(error.message);
    const user = data.user;
    return {
      id: user.id,
      email: user.email,
      username: user.user_metadata?.username || user.email?.split('@')[0] || 'Warrior',
      provider: 'supabase',
    };
  }

  const accounts = loadLocalAccounts();
  const account = accounts.find(
    (a) => a.email === cleanId || a.username.toLowerCase() === cleanId
  );
  if (!account) {
    throw new Error('No account found with that email or username.');
  }
  const computed = await hashPassword(password, account.salt);
  if (computed !== account.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }

  const session = { id: account.id, email: account.email, username: account.username, provider: 'local' };
  if (window.suryacoreDesktop?.vaultSet) {
    await window.suryacoreDesktop.vaultSet('session', session).catch(() => {});
  }
  if (remember) {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    sessionStorage.removeItem(LOCAL_SESSION_KEY);
  } else {
    sessionStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    localStorage.removeItem(LOCAL_SESSION_KEY);
  }
  return session;
}

export async function requestPasswordReset(email) {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Enter a valid email address.');
  }
  if (supabase) {
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
    if (error) throw new Error(error.message);
    return 'Password reset email sent. Check your inbox.';
  }
  return 'Cloud password reset requires Supabase credentials in .env. Local accounts can be managed right in this browser.';
}

export async function logoutUser() {
  if (supabase) {
    await supabase.auth.signOut().catch(() => {});
  }
  if (window.suryacoreDesktop?.vaultDelete) {
    await window.suryacoreDesktop.vaultDelete('session').catch(() => {});
  }
  localStorage.removeItem(LOCAL_SESSION_KEY);
  sessionStorage.removeItem(LOCAL_SESSION_KEY);
}

export async function loadRemoteGameConfig() {
  if (!supabase || !isOnline()) return null;
  try {
    const { data, error } = await supabase
      .from('game_config')
      .select('version, config')
      .eq('id', 'default')
      .maybeSingle();
    if (!error && data?.config) {
      applyRemoteGameConfig(data.config);
      return data;
    }
  } catch {
    // Offline resilient: fall back to bundled shared config
  }
  return null;
}

export async function loadUserSave(session) {
  if (!session) return null;
  let localSave = null;
  let vaultSave = null;
  let cloudSave = null;

  try {
    const raw = localStorage.getItem(getProfileStorageKey(session.id));
    if (raw) localSave = JSON.parse(raw);
  } catch {
    // ignore
  }

  if (window.suryacoreDesktop?.vaultGet) {
    try {
      vaultSave = await window.suryacoreDesktop.vaultGet(`save_${session.id}`);
    } catch {
      // ignore
    }
  }

  if (supabase && session.provider === 'supabase' && isOnline()) {
    try {
      const { data } = await supabase
        .from('player_profiles')
        .select('save_data, coins, record_version')
        .eq('id', session.id)
        .maybeSingle();
      if (data?.save_data) {
        cloudSave = {
          ...data.save_data,
          coins: Number(data.coins ?? data.save_data.coins ?? 0),
          recordVersion: Number(data.record_version ?? data.save_data.recordVersion ?? 1),
        };
      }
    } catch {
      // ignore
    }
  }

  const base = createDefaultSave();
  const mergedLocal = mergeProgressSafe(localSave, vaultSave);
  const reconciled = mergeProgressSafe(mergedLocal, cloudSave);
  const finalSave = reconciled
    ? { ...base, ...reconciled, playerName: session.username }
    : { ...base, playerName: session.username };

  // Mirror reconciled state back locally & into encrypted desktop vault
  localStorage.setItem(getProfileStorageKey(session.id), JSON.stringify(finalSave));
  if (window.suryacoreDesktop?.vaultSet) {
    window.suryacoreDesktop.vaultSet(`save_${session.id}`, finalSave).catch(() => {});
  }
  return finalSave;
}

export async function saveUserProgress(session, saveData) {
  const stamped = {
    ...saveData,
    updatedAt: new Date().toISOString(),
  };
  persistSave(stamped);
  if (!session) return { status: 'local', save: stamped };

  localStorage.setItem(getProfileStorageKey(session.id), JSON.stringify(stamped));
  if (window.suryacoreDesktop?.vaultSet) {
    window.suryacoreDesktop.vaultSet(`save_${session.id}`, stamped).catch(() => {});
  }

  if (!(supabase && session.provider === 'supabase')) {
    return { status: 'local', save: stamped };
  }

  if (!isOnline()) {
    enqueueSyncOp(session.id, 'profile_save', { recordVersion: stamped.recordVersion || 0 });
    return { status: 'pending', save: stamped };
  }

  try {
    const expectedVersion = Number(stamped.recordVersion || 0);
    const { data, error } = await supabase.rpc('sync_profile_versioned', {
      p_username: stamped.playerName || session.username,
      p_coins: Math.max(0, Math.round(stamped.coins || 0)),
      p_expected_version: expectedVersion,
      p_save_data: stamped,
    });

    if (!error && data) {
      if (data.conflict && data.save_data) {
        // Safe automatic conflict resolution: merge cloud + local, then re-commit at server version!
        const merged = mergeProgressSafe(stamped, {
          ...data.save_data,
          coins: Number(data.coins ?? data.save_data.coins ?? 0),
          recordVersion: Number(data.record_version ?? expectedVersion),
        });
        const retry = await supabase.rpc('sync_profile_versioned', {
          p_username: merged.playerName || session.username,
          p_coins: Math.max(0, Math.round(merged.coins || 0)),
          p_expected_version: Number(data.record_version || 0),
          p_save_data: merged,
        });
        if (!retry.error && retry.data?.applied) {
          const synced = { ...merged, recordVersion: Number(retry.data.record_version || merged.recordVersion) };
          localStorage.setItem(getProfileStorageKey(session.id), JSON.stringify(synced));
          persistSave(synced);
          clearSyncQueueForUser(session.id);
          return { status: 'completed', save: synced };
        }
      } else if (data.applied) {
        const synced = { ...stamped, recordVersion: Number(data.record_version || expectedVersion + 1) };
        localStorage.setItem(getProfileStorageKey(session.id), JSON.stringify(synced));
        persistSave(synced);
        clearSyncQueueForUser(session.id);
        return { status: 'completed', save: synced };
      }
    }

    // Fallback upsert if server has not yet added sync_profile_versioned RPC
    if (error) {
      const { error: upErr } = await supabase.from('player_profiles').upsert({
        id: session.id,
        username: stamped.playerName || session.username,
        coins: Math.max(0, Math.round(stamped.coins || 0)),
        save_data: stamped,
        updated_at: stamped.updatedAt,
      });
      if (!upErr) {
        clearSyncQueueForUser(session.id);
        return { status: 'completed', save: stamped };
      }
    }
  } catch {
    // Offline resilient: queue safely for retry on reconnect!
  }

  enqueueSyncOp(session.id, 'profile_save', { recordVersion: stamped.recordVersion || 0 });
  return { status: 'pending', save: stamped };
}

