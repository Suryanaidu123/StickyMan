// Local IndexedDB storage for Personal Music Playlists (MP3, WAV, OGG).
// Never uploads user files; stores Blobs locally so playlists survive page refreshes cleanly.

const DB_NAME = 'typing_warrior_music_db_v1';
const DB_VERSION = 1;
const STORE_TRACKS = 'tracks';
const META_KEY = 'typing_warrior_playlists_v1';

const ALLOWED_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/vorbis',
]);

const ALLOWED_EXT = /\.(mp3|wav|ogg)$/i;

export function isSupportedAudioFile(file) {
  if (!file) return false;
  if (file.type && ALLOWED_TYPES.has(file.type.toLowerCase())) return true;
  return ALLOWED_EXT.test(file.name || '');
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open audio database'));
  });
}

export function loadPlaylistMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.playlists) && parsed.playlists.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt metadata
  }
  return {
    activePlaylistId: 'default',
    shuffle: false,
    repeat: 'all', // 'off' | 'all' | 'one'
    playlists: [{ id: 'default', name: 'My Battle Mix', tracks: [] }],
  };
}

export function savePlaylistMeta(meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // ignore quota errors
  }
  return meta;
}

export async function saveTrackBlob(id, file) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    tx.objectStore(STORE_TRACKS).put({ id, blob: file, name: file.name, type: file.type });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadTrackBlob(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readonly');
    const req = tx.objectStore(STORE_TRACKS).get(id);
    req.onsuccess = () => resolve(req.result?.blob || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteTrackBlob(id) {
  try {
    const db = await openDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_TRACKS, 'readwrite');
      tx.objectStore(STORE_TRACKS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export function formatSongTitle(filename = 'Track') {
  return filename.replace(/\.(mp3|wav|ogg)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Untitled Track';
}

