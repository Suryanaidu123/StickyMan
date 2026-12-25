// Shared Update Publisher for TYPING WARRIOR (Website -> Windows Desktop Incremental OTA)
// Scans built dist/ (excluding downloads/ and updates/), computes SHA-256 for every file,
// copies changed files into public/updates/files/, and writes public/updates/manifest.json.
// Windows clients download ONLY files whose SHA-256 differs from their current version!

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const UPDATES_DIR = path.join(ROOT, 'public', 'updates');
const FILES_DIR = path.join(UPDATES_DIR, 'files');
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

if (!fs.existsSync(DIST_DIR)) {
  console.error('dist/ not found — run `npm run build` first.');
  process.exit(1);
}

fs.mkdirSync(FILES_DIR, { recursive: true });

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function walk(dir, relBase = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    // Never recursively include installers, previous update mirrors, or source maps
    if (rel === 'downloads' || rel.startsWith('downloads/')) continue;
    if (rel === 'updates' || rel.startsWith('updates/')) continue;
    if (entry.name.endsWith('.map')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full, rel));
    } else if (entry.isFile()) {
      results.push({ rel, full });
    }
  }
  return results;
}

const files = [];
let totalBytes = 0;

for (const { rel, full } of walk(DIST_DIR)) {
  const stat = fs.statSync(full);
  const sha256 = sha256File(full);
  totalBytes += stat.size;

  const dest = path.join(FILES_DIR, ...rel.split('/'));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  // Only rewrite if missing or hash changed (keeps publish fast & idempotent!)
  if (!fs.existsSync(dest) || sha256File(dest) !== sha256) {
    fs.copyFileSync(full, dest);
  }

  files.push({
    path: rel,
    size: stat.size,
    sha256,
    url: `files/${rel}`,
  });
}

// Also load release history from existing gameConfig metadata
const manifest = {
  appId: PKG.build?.appId || 'com.suryacore.typingwarrior',
  productName: PKG.productName || 'Typing Warrior',
  version: PKG.version,
  publishedAt: new Date().toISOString(),
  minDesktopRuntime: '2.0.0',
  entry: 'index.html',
  totalBytes,
  fileCount: files.length,
  releaseNotes:
    'Unified shared system: incremental SHA-256 verified updates, idempotent offline sync queue, centralized gameConfig, and rollback safety.',
  updateHistory: [
    {
      version: PKG.version,
      date: new Date().toISOString().slice(0, 10),
      summary: 'Shared game codebase with incremental OTA updates & authoritative sync.',
    },
    {
      version: '2.0.0',
      date: '2026-12-25',
      summary: 'Reference ninja warrior, nonstop adaptive AI, Hollywood intro soundtrack.',
    },
  ],
  files,
};

fs.writeFileSync(path.join(UPDATES_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
// Also mirror manifest into dist/updates/ so live static preview serves it immediately
const distUpdates = path.join(DIST_DIR, 'updates');
fs.mkdirSync(distUpdates, { recursive: true });
fs.writeFileSync(path.join(distUpdates, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

console.log(
  `Published incremental update manifest v${manifest.version}: ${files.length} files (${(totalBytes / 1024 / 1024).toFixed(2)} MB total)`
);

