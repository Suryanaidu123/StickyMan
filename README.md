<div align="center">
  <img src="./public/typing-warrior-logo.png" alt="TYPING WARRIOR Logo" width="160" />
  <h1>TYPING WARRIOR</h1>
  <p><strong>TYPE FAST. FIGHT HARD. CONQUER ALL.</strong></p>
  <p><em>Presented by <strong>SURYA CORE</strong></em></p>

  <p>
    <img src="https://img.shields.io/badge/Version-2.2.0-00e5ff?style=for-the-badge" alt="Version 2.2.0" />
    <img src="https://img.shields.io/badge/Web-React_19_%2B_Vite-61dafb?style=for-the-badge" alt="React 19 + Vite" />
    <img src="https://img.shields.io/badge/Windows-Electron_NSIS-47848f?style=for-the-badge" alt="Windows Electron" />
    <img src="https://img.shields.io/badge/Android-Capacitor_9-3ddc84?style=for-the-badge" alt="Android Capacitor" />
    <img src="https://img.shields.io/badge/Backend-Supabase-3ecf8e?style=for-the-badge" alt="Supabase" />
  </p>
</div>

---

## Overview

**TYPING WARRIOR** is a cross-platform, real-time stickman fighting game where your **typing speed and accuracy** drive aggressive martial arts combat, katana combos, and special attacks. Built from **one shared codebase** with **one unified account & database**, the exact same game runs on the **Website**, **Windows Desktop**, and **Android**.

---

## Play Online & Downloads (`v2.2.0`)

- **Live Website:** [https://suryanaidu123.github.io/StickyMan/](https://suryanaidu123.github.io/StickyMan/) *(auto-deployed on every push to `main` via GitHub Pages)*

| Platform | File | Size | Download |
| :--- | :--- | ---: | :--- |
| **Windows (10/11, 64-bit)** | `TypingWarrior-Setup.exe` | `115.81 MB` | [Download Windows Installer](https://github.com/Suryanaidu123/StickyMan/releases/download/v2.2.0/TypingWarrior-Setup.exe) |
| **Android (Signed Release)** | `TypingWarrior-v2.2.0-release-signed.apk` | `10.12 MB` | [Download Signed APK](https://github.com/Suryanaidu123/StickyMan/raw/main/public/downloads/TypingWarrior-v2.2.0-release-signed.apk) |
| **Android (Debug)** | `TypingWarrior-v2.2.0-debug.apk` | `11.32 MB` | [Download Debug APK](https://github.com/Suryanaidu123/StickyMan/raw/main/public/downloads/TypingWarrior-v2.2.0-debug.apk) |
| **All Releases** | Release Page (`v2.2.0`) | — | [View GitHub Releases](https://github.com/Suryanaidu123/StickyMan/releases/tag/v2.2.0) |

> **Note:** Binary installers (`.exe` and `.apk`) are published on the [GitHub Releases](https://github.com/Suryanaidu123/StickyMan/releases/tag/v2.2.0) page rather than stored inside Git history.

### Quick Install Guide

#### Windows Desktop (`.exe`)
1. Download `TypingWarrior-Setup.exe` from the Releases page above.
2. Run the installer and follow the setup wizard.
3. Launch **Typing Warrior** and sign in once online to unlock full **offline mode** (encrypted vault + persistent offline personal music library).
4. Future shared game updates arrive automatically via **SHA-256 verified incremental OTA updates** inside the app — your songs, coins, weapons, and progress are never overwritten.

#### Android Phone (`.apk`)
1. Download `TypingWarrior-v2.1.0-release-signed.apk` (Android 8.0 / API 26+).
2. Open the APK from your phone's **Files** app.
3. When prompted, enable **"Install unknown apps"** for your file manager.
4. Tap **Install**, open **Typing Warrior**, and sign in with the **same account** used on Web or Windows.

---

## Key Features

### Real-Time Typing Combat
- **Positional Sentence Typing:** Complete sentences with case-insensitive `A–Z`, `0–9`, and spaces. Incorrect letters highlight red and advance immediately — no freezing, no mandatory Backspace or Enter.
- **Exact Ninja Warrior Character:** Articulated black, white-outlined stickman fighter with flowing crimson headband tails, electric-cyan visor, and equipped katana rendering.
- **Nonstop Adaptive Enemy AI:** Aggressive Level 1+ enemies with full-arena pursuit, spin kicks, flying kicks, dash attacks, 3–6 hit combos, armored `COUNTER!` breaks, pattern learning, and WPM-coupled speed scaling.
- **Unlimited Progression:** Endless levels, **Elite** every 5 levels, **3-Phase Bosses** every 10 levels, and **Legendary** enemies every 25 levels — enemy HP stays hidden for true fighting tension.
- **Mandatory Skill Gates:** Levels unlock only when defeating the enemy **and** meeting target WPM, accuracy, and character counts.

### Economy, Armory & Daily Streaks
- **Strict One-Time Coin Rewards:** First clear pays coins once; replays award `0` completion coins to prevent farming. Atomic Postgres RPC prevents duplicate claims.
- **Weapon Store & Katana Collection:** 17 weapons across 6 rarities (`Common` → `Mythical`), including 10 unique katanas with upgrades up to Level 5.
- **Daily Streaks & Challenges:** Login rewards, 7/14/30/100-day milestones, 5 daily challenges, and full coin ledger history.

### Cinematic Intro & 6-Bus Audio System
- **16.4s Hollywood-Style 3D Stickman Intro:** Real Three.js articulated stickman fighting sequence synchronized to original 44.1 kHz stereo music & SFX stems (`intro-music.wav`, `intro-sfx.wav`), 100% bundled offline, ending with the **`TYPING WARRIOR`** logo reveal and **`PRESENTED BY SURYA CORE`** credit.
- **Independent Volume Controls:** Intro Music, Game BGM, Combat SFX, Personal Playlist (MP3/WAV/OGG stored offline on Windows), Typing Keys, and UI Sounds.

### One Shared System (`Web + Windows + Android`)
- **Single Codebase:** All gameplay, combat, AI, levels, weapons, UI, and config live in `src/`.
- **Single Account & Database:** Supabase Auth + Postgres with RLS, versioned sync RPC (`sync_profile_versioned`), and idempotent offline sync queues.
- **Live Status Badges:** `ONLINE`, `OFFLINE`, `SYNC PENDING`, `SYNC COMPLETED`, and `UPDATE AVAILABLE`.
- **Android Mobile UX:** Soft-keyboard `adjustResize` + `visualViewport` tracking so fighters and sentences stay above the keyboard, plus automatic pause/resume on backgrounding.

---

## Project Structure

```text
typingwarrior/
├── src/
│   ├── config/gameConfig.js     # Single source of truth for version & balance
│   ├── data/                    # Endless levels, sentence banks, weapons, challenges
│   ├── engine/                  # Combat, typing, enemy AI, audio, sync, auth, native bridge
│   └── components/              # Battle arena, typing dock, store, intro, update modal
├── electron/                    # Windows desktop wrapper, DPAPI vault, OTA updater
├── android/                     # Capacitor 9 native Android project (v2.1.0 / code 210)
├── public/
│   ├── audio/                   # Offline-bundled 16.4s stereo intro music & SFX stems
│   ├── sw.js                    # Lightweight offline website asset cache
│   └── typing-warrior-logo.png  # Original metallic emblem logo
├── scripts/publish-update.mjs   # Incremental SHA-256 OTA manifest generator
├── supabase_schema.sql          # Full Postgres schema, RLS & atomic RPCs
└── capacitor.config.json        # Android app config (com.suryacore.typingwarrior)
```

---

## Developer Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase (Optional — falls back to local PBKDF2 accounts)
1. Copy `.env.example` to `.env` and fill in your credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
2. Run `supabase_schema.sql` in your **Supabase Dashboard → SQL Editor**.
3. For quick local testing, toggle off **Authentication → Providers → Email → Confirm email** (or confirm users via email/dashboard).

### 3. Run & Build All Platforms

```bash
# Website (dev server)
npm run dev

# Production web build + lint
npm run lint
npm run build

# Publish incremental OTA update manifest for Windows apps
npm run update:publish

# Build Windows NSIS installer (.exe)
npm run desktop:build

# Sync & build Android APKs
npm run android:sync
cd android
./gradlew assembleDebug assembleRelease
```

---

## Tech Stack
- **Frontend & Game Engine:** React 19, Vite 8, HTML5 Canvas 2D, Three.js, Web Audio API
- **Backend & Sync:** Supabase (Auth, Postgres, RLS, Atomic RPCs), IndexedDB, DPAPI `safeStorage`
- **Desktop:** Electron 45 + `electron-builder` (NSIS, `compression: maximum`, `en-US` locale pruning)
- **Mobile:** Capacitor 9 (Android API 26–37, `@capacitor/app`, `keyboard`, `status-bar`, `splash-screen`)

---

## Credits
**TYPING WARRIOR** — *Presented by **SURYA CORE***.
