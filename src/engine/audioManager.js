// Studio-Grade Web Audio API Sound Engine + Personal Playlist Mixer for TYPING WARRIOR.
// Features:
// - 6 independent buses: Master, Game BGM, Personal Playlist, Combat SFX, Typing, UI
// - Soft dynamics limiter to prevent clipping during rapid intense combat
// - 4 Music Modes: 'game' | 'playlist' | 'both' | 'sfxOnly'
// - 8 distinct looping soundtracks: menu, store, battle, elite, boss, legendary, victory, defeat
// - Dynamic boss phase intensity & smooth announcement ducking
// - Stereo-panned combat SFX synchronized to fighter arena positions
// - Personal MP3/WAV/OGG playback with leak-free ObjectURL lifecycle

import { loadTrackBlob } from './playlistStore';

const NOTE_FREQ = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A1: 55.0, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

function vary(base, spread = 0.14) {
  return base * (1 + (Math.random() * 2 - 1) * spread);
}

class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.typingGain = null;
    this.uiGain = null;

    // Independent mixer levels
    this.masterVolume = 0.9;
    this.introMusicVolume = 0.85;
    this.musicVolume = 0.34;
    this.personalVolume = 0.28;
    this.sfxVolume = 0.72;
    this.typingVolume = 0.5;
    this.uiVolume = 0.55;
    this.typingSound = true;
    this.musicMuted = false;
    this.musicMode = 'game'; // 'game' | 'playlist' | 'both' | 'sfxOnly'

    // Offline-bundled intro soundtrack & SFX stem buffers
    this.introMusicBuffer = null;
    this.introSfxBuffer = null;
    this.introLoadPromise = null;
    this.introMusicSource = null;
    this.introSfxSource = null;
    this.introMusicGain = null;
    this.introSfxGain = null;
    this.introStartCtxTime = null;
    this.introPlaying = false;

    this.currentTrack = null;
    this.intensity = 1.0; // Scales dynamically during boss phases / combos!
    this.duckFactor = 1.0;
    this.duckTimeout = null;
    this.sequencerTimer = null;
    this.step = 0;
    this.unlocked = false;
    this.lastPlayed = {};

    // Personal playlist HTMLAudioElement player
    this.audioEl = typeof Audio !== 'undefined' ? new Audio() : null;
    this.currentObjectUrl = null;
    this.personalPlaying = false;
    this.personalTrackId = null;
    this.onPersonalEnded = null;
    this.onPersonalTimeUpdate = null;

    if (this.audioEl) {
      this.audioEl.preload = 'auto';
      this.audioEl.addEventListener('ended', () => {
        if (this.onPersonalEnded) this.onPersonalEnded();
      });
      this.audioEl.addEventListener('timeupdate', () => {
        if (this.onPersonalTimeUpdate) {
          this.onPersonalTimeUpdate(this.audioEl.currentTime, this.audioEl.duration || 0);
        }
      });
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.ratio.value = 6;
      this.compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.compressor);

      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);

      this.typingGain = this.ctx.createGain();
      this.typingGain.connect(this.masterGain);

      this.uiGain = this.ctx.createGain();
      this.uiGain.connect(this.masterGain);

      this.introMusicGain = this.ctx.createGain();
      this.introMusicGain.connect(this.masterGain);

      this.introSfxGain = this.ctx.createGain();
      this.introSfxGain.connect(this.masterGain);

      this._syncGains(0.02);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.currentTrack && !this.sequencerTimer && this._shouldPlayGameBgm()) {
      this._startSequencer(this.currentTrack);
    }
  }

  _shouldPlayGameBgm() {
    return !this.musicMuted && (this.musicMode === 'game' || this.musicMode === 'both');
  }

  _shouldPlayPersonal() {
    return !this.musicMuted && (this.musicMode === 'playlist' || this.musicMode === 'both');
  }

  _syncGains(rampSec = 0.08) {
    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.masterGain?.gain.setTargetAtTime(this.masterVolume, t, rampSec);
      const bgmLevel = this._shouldPlayGameBgm()
        ? this.musicVolume * 0.52 * this.duckFactor * (this.musicMode === 'both' ? 0.78 : 1)
        : 0;
      this.musicGain?.gain.setTargetAtTime(bgmLevel, t, rampSec);
      this.sfxGain?.gain.setTargetAtTime(this.sfxVolume, t, 0.04);
      this.typingGain?.gain.setTargetAtTime(this.typingSound ? this.typingVolume : 0, t, 0.04);
      this.uiGain?.gain.setTargetAtTime(this.uiVolume, t, 0.04);
      this.introMusicGain?.gain.setTargetAtTime(
        this.musicMuted ? 0 : this.introMusicVolume,
        t,
        0.04
      );
      this.introSfxGain?.gain.setTargetAtTime(
        this.musicMuted ? 0 : this.sfxVolume,
        t,
        0.04
      );
    }
    if (this.audioEl) {
      // Softly balance personal music underneath combat effects
      const base = this.musicMode === 'both' ? this.personalVolume * 0.55 : this.personalVolume;
      this.audioEl.volume = this._shouldPlayPersonal()
        ? Math.max(0, Math.min(1, base * this.masterVolume * this.duckFactor))
        : 0;
    }
  }

  applySettings(settings) {
    if (!settings) return;
    this.masterVolume = settings.masterVolume ?? this.masterVolume;
    this.introMusicVolume = settings.introMusicVolume ?? this.introMusicVolume;
    this.musicVolume = settings.musicVolume ?? this.musicVolume;
    this.personalVolume = settings.personalVolume ?? this.personalVolume;
    this.sfxVolume = settings.sfxVolume ?? this.sfxVolume;
    this.typingVolume = settings.typingVolume ?? this.typingVolume;
    this.uiVolume = settings.uiVolume ?? this.uiVolume;
    this.typingSound = settings.typingSound ?? this.typingSound;
    this.musicMuted = settings.musicMuted ?? this.musicMuted;
    this.musicMode = settings.musicMode ?? this.musicMode;
    this._syncGains(0.08);
    if (this.unlocked && this.currentTrack) {
      if (this._shouldPlayGameBgm() && !this.sequencerTimer) {
        this._startSequencer(this.currentTrack);
      } else if (!this._shouldPlayGameBgm() && this.sequencerTimer) {
        this.stopMusic();
      }
    }
  }

  setIntensity(level = 1.0) {
    this.intensity = Math.max(0.8, Math.min(1.6, level));
  }

  duckMusic(factor = 0.42, durationMs = 1500) {
    this.duckFactor = factor;
    this._syncGains(0.06);
    if (this.duckTimeout) clearTimeout(this.duckTimeout);
    this.duckTimeout = setTimeout(() => {
      this.duckFactor = 1.0;
      this._syncGains(0.28);
    }, durationMs);
  }

  playMusic(trackName) {
    if (this.currentTrack === trackName && this.sequencerTimer) return;
    this.stopMusic();
    this.currentTrack = trackName;
    if (this.unlocked && this.ctx && this._shouldPlayGameBgm()) {
      this._startSequencer(trackName);
    }
  }

  stopMusic() {
    if (this.sequencerTimer) {
      clearInterval(this.sequencerTimer);
      this.sequencerTimer = null;
    }
  }

  _startSequencer(track) {
    this.stopMusic();
    this.step = 0;
    const tempoMap = {
      menu: 205,
      store: 245,
      battle: 122,
      elite: 112,
      boss: 106,
      legendary: 98,
      victory: 165,
      defeat: 260,
    };
    const tempoMs = tempoMap[track] || 126;

    this.sequencerTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this._shouldPlayGameBgm() || this.musicVolume <= 0.01) return;
      const now = this.ctx.currentTime;
      const s = this.step;
      if (track === 'menu') this._stepMenu(now, s);
      else if (track === 'store') this._stepStore(now, s);
      else if (track === 'battle') this._stepBattle(now, s);
      else if (track === 'elite') this._stepElite(now, s);
      else if (track === 'boss') this._stepBoss(now, s);
      else if (track === 'legendary') this._stepLegendary(now, s);
      else if (track === 'victory') this._stepVictory(now, s);
      else if (track === 'defeat') this._stepDefeat(now, s);
      this.step = (this.step + 1) % 32;
    }, tempoMs);
  }

  _stepMenu(now, s) {
    const bass = ['A1', 'A1', 'F2', 'F2', 'G2', 'G2', 'E2', 'E2'];
    if (s % 4 === 0) this._tone(NOTE_FREQ[bass[Math.floor(s / 4) % 8]], 'sawtooth', 0.44, 0.1, now, this.musicGain, 280);
    const arp = ['A3', 'C4', 'E4', 'A4', 'G4', 'E4', 'C4', 'E4', 'F3', 'A3', 'C4', 'E4', 'G3', 'B3', 'D4', 'G4'];
    this._tone(NOTE_FREQ[arp[s % 16]], 'triangle', 0.17, 0.065, now, this.musicGain, 1500);
    if (s % 8 === 0) this._kick(now, 0.18, this.musicGain, 88);
  }

  _stepStore(now, s) {
    const chords = [['C3', 'E3', 'G3'], ['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['G2', 'B2', 'D3']];
    if (s % 8 === 0) {
      const ch = chords[Math.floor(s / 8) % chords.length];
      ch.forEach((n) => this._tone(NOTE_FREQ[n], 'sine', 1.4, 0.055, now, this.musicGain, 900));
    }
    const bell = ['G4', null, 'E4', null, 'C5', null, 'B4', null];
    if (bell[s % 8]) this._tone(NOTE_FREQ[bell[s % 8]], 'triangle', 0.28, 0.045, now, this.musicGain, 2200);
  }

  _stepBattle(now, s) {
    if (s % 4 === 0) this._kick(now, 0.46, this.musicGain, 130);
    if (s % 8 === 4) this._snare(now, 0.2, this.musicGain);
    if (s % 2 === 1) this._hat(now, 0.05, this.musicGain);
    const bass = ['A2', 'A2', 'A2', 'C3', 'A2', 'A2', 'G2', 'A2', 'F2', 'F2', 'F2', 'A2', 'G2', 'G2', 'B2', 'G2'];
    this._tone(NOTE_FREQ[bass[s % 16]], 'sawtooth', 0.1, 0.13 * Math.min(1.2, this.intensity), now, this.musicGain, 430 * this.intensity);
    const lead = ['A4', null, 'C5', 'E5', null, 'D5', 'C5', 'B4', 'A4', null, 'G4', 'A4', 'C5', null, 'E5', 'D5'];
    if (lead[s % 16]) this._tone(NOTE_FREQ[lead[s % 16]], 'square', 0.09, 0.042, now, this.musicGain, 1800);
  }

  _stepElite(now, s) {
    if (s % 4 === 0 || s % 16 === 10) this._kick(now, 0.52, this.musicGain, 140);
    if (s % 8 === 4) this._snare(now, 0.24, this.musicGain);
    this._hat(now, s % 2 === 0 ? 0.04 : 0.072, this.musicGain);
    const bass = ['D2', 'D2', 'F2', 'D2', 'D2', 'G2', 'F2', 'E2', 'C3', 'C3', 'G2', 'C3', 'A2', 'A2', 'G2', 'A2'];
    this._tone(NOTE_FREQ[bass[s % 16]], 'sawtooth', 0.1, 0.15, now, this.musicGain, 560 * this.intensity);
    const arp = ['D4', 'F4', 'A4', 'D5', 'C5', 'A4', 'G4', 'F4', 'E4', 'G4', 'C5', 'E5', 'D5', 'C5', 'A4', 'G4'];
    this._tone(NOTE_FREQ[arp[s % 16]], 'triangle', 0.08, 0.055, now, this.musicGain, 2200);
  }

  _stepBoss(now, s) {
    if (s % 4 === 0 || s % 16 === 14 || (this.intensity >= 1.25 && s % 8 === 6)) {
      this._kick(now, 0.58, this.musicGain, 152);
    }
    if (s % 8 === 4) this._snare(now, 0.28, this.musicGain);
    this._hat(now, s % 2 === 0 ? 0.048 : 0.09, this.musicGain);
    const bass = ['E2', 'E2', 'E2', 'F2', 'E2', 'E2', 'G2', 'E2', 'E2', 'E2', 'E2', 'Ab3', 'G2', 'F2', 'E2', 'D2'];
    this._tone(NOTE_FREQ[bass[s % 16]], 'sawtooth', 0.1, 0.17, now, this.musicGain, 580 * this.intensity);
    const riff = ['E4', 'G4', 'B4', 'E5', 'D5', 'B4', 'A4', 'G4', 'F4', 'A4', 'C5', 'F4', 'E4', 'Eb3', 'B3', 'E4'];
    if (s % 2 === 0 || this.intensity >= 1.2) {
      this._tone(NOTE_FREQ[riff[s % 16]], 'sawtooth', 0.085, 0.058, now, this.musicGain, 2400);
    }
    if (s === 0 || s === 16) {
      this._tone(NOTE_FREQ.E3, 'sawtooth', 0.48, 0.085, now, this.musicGain, 760);
      this._tone(NOTE_FREQ.B3, 'sawtooth', 0.48, 0.06, now, this.musicGain, 980);
    }
  }

  _stepLegendary(now, s) {
    // Epic orchestral dark-fantasy timpani + choir brass stabs!
    if (s % 4 === 0 || s % 16 === 11 || s % 16 === 14) this._kick(now, 0.62, this.musicGain, 118);
    if (s % 8 === 4) this._snare(now, 0.3, this.musicGain);
    if (s % 4 === 0) {
      const root = s < 16 ? NOTE_FREQ.C2 : s < 24 ? NOTE_FREQ.Ab3 * 0.5 : NOTE_FREQ.G2;
      this._tone(root, 'sawtooth', 0.42, 0.16, now, this.musicGain, 480);
      this._tone(root * 1.5, 'sawtooth', 0.42, 0.08, now, this.musicGain, 780);
    }
    const choir = ['C4', 'Eb3', 'G4', 'C5', 'Bb3', 'G4', 'F4', 'Eb3', 'Ab3', 'C4', 'Eb3', 'Ab3', 'G4', 'F4', 'D4', 'G4'];
    if (s % 2 === 0) this._tone(NOTE_FREQ[choir[s % 16]], 'triangle', 0.2, 0.072, now, this.musicGain, 1900);
  }

  _stepVictory(now, s) {
    const seq = ['C4', 'E4', 'G4', 'C5', null, 'G4', 'C5', null];
    if (s < 16 && seq[s % 8]) {
      this._tone(NOTE_FREQ[seq[s % 8]], 'triangle', 0.36, 0.11, now, this.musicGain);
    }
  }

  _stepDefeat(now, s) {
    const seq = ['D3', null, 'C3', null, 'Bb2', null, 'A2', null];
    if (s % 4 === 0 && seq[(s / 4) % 8]) {
      this._tone(NOTE_FREQ[seq[(s / 4) % 8]], 'sawtooth', 0.65, 0.09, now, this.musicGain, 420);
    }
  }

  // ===== PERSONAL MUSIC PLAYLIST PLAYER (supports persistent Electron files + Web IndexedDB!) =====
  async playPersonalTrack(trackId, directUrl = null) {
    if (!this.audioEl) return false;
    try {
      if (this.currentObjectUrl) {
        URL.revokeObjectURL(this.currentObjectUrl);
        this.currentObjectUrl = null;
      }
      if (directUrl) {
        this.audioEl.src = directUrl;
      } else {
        const blob = await loadTrackBlob(trackId);
        if (!blob) return false;
        this.currentObjectUrl = URL.createObjectURL(blob);
        this.audioEl.src = this.currentObjectUrl;
      }
      this.personalTrackId = trackId;
      this._syncGains(0.05);
      await this.audioEl.play();
      this.personalPlaying = true;
      return true;
    } catch {
      this.personalPlaying = false;
      return false;
    }
  }

  async resumePersonal() {
    if (!this.audioEl || !this.audioEl.src) return false;
    try {
      this._syncGains(0.05);
      await this.audioEl.play();
      this.personalPlaying = true;
      return true;
    } catch {
      return false;
    }
  }

  pausePersonal() {
    if (!this.audioEl) return;
    this.audioEl.pause();
    this.personalPlaying = false;
  }

  seekPersonal(sec) {
    if (!this.audioEl || !Number.isFinite(sec)) return;
    this.audioEl.currentTime = Math.max(0, sec);
  }

  // ===== HELPERS WITH STEREO PANNING =====
  _destWithPan(baseDest, pan = 0) {
    if (!baseDest || !this.ctx) return null;
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.05) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(baseDest);
      return panner;
    }
    return baseDest;
  }

  _canPlay(key, cooldownMs = 28) {
    if (!this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    if (this.lastPlayed[key] && now - this.lastPlayed[key] < cooldownMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  _tone(freq, type, duration, volume, startTime, dest, filterFreq = 0) {
    if (!freq || !this.ctx || !dest) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    if (filterFreq > 0) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _noise(duration, volume, startTime, dest, filterFreq = 1200, filterType = 'highpass') {
    if (!this.ctx || !dest) return;
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, startTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(startTime);
  }

  _kick(now, volume = 0.5, dest = this.sfxGain, startFreq = 150) {
    if (!dest) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  _snare(now, volume = 0.25, dest = this.sfxGain) {
    this._noise(0.11, volume, now, dest, 1100);
    this._tone(190, 'triangle', 0.08, volume * 0.45, now, dest);
  }

  _hat(now, volume = 0.08, dest = this.sfxGain) {
    this._noise(0.04, volume, now, dest, 6200);
  }

  // ===== HOLLYWOOD CINEMATIC INTRO SOUNDTRACK & SYNCHRONIZED SFX STEMS =====
  async preloadIntroAudio() {
    this.unlock();
    if (!this.ctx) return false;
    if (this.introMusicBuffer && this.introSfxBuffer) return true;
    if (this.introLoadPromise) return this.introLoadPromise;
    this.introLoadPromise = (async () => {
      try {
        const [mRes, sRes] = await Promise.all([
          fetch('./audio/intro-music.wav'),
          fetch('./audio/intro-sfx.wav'),
        ]);
        if (!mRes.ok || !sRes.ok) return false;
        const [mBuf, sBuf] = await Promise.all([mRes.arrayBuffer(), sRes.arrayBuffer()]);
        const [decMusic, decSfx] = await Promise.all([
          this.ctx.decodeAudioData(mBuf.slice(0)),
          this.ctx.decodeAudioData(sBuf.slice(0)),
        ]);
        this.introMusicBuffer = decMusic;
        this.introSfxBuffer = decSfx;
        return true;
      } catch {
        this.introLoadPromise = null;
        return false;
      }
    })();
    return this.introLoadPromise;
  }

  async startIntroAudio() {
    this.unlock();
    if (!this.ctx) return { started: false, blocked: true };
    const loaded = await this.preloadIntroAudio();
    if (!loaded || !this.introMusicBuffer || !this.introSfxBuffer) {
      return { started: false, blocked: false };
    }
    this.stopIntroAudio(0.05);
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return { started: false, blocked: true };
      }
    }
    if (this.ctx.state !== 'running') {
      return { started: false, blocked: true };
    }

    // Temporarily pause looping menu BGM so the cinematic intro soundtrack owns the stage!
    this.stopMusic();

    const startAt = this.ctx.currentTime + 0.04;
    const mSrc = this.ctx.createBufferSource();
    mSrc.buffer = this.introMusicBuffer;
    mSrc.connect(this.introMusicGain);

    const sSrc = this.ctx.createBufferSource();
    sSrc.buffer = this.introSfxBuffer;
    sSrc.connect(this.introSfxGain);

    this.introMusicGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.introSfxGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.introMusicGain.gain.setValueAtTime(this.musicMuted ? 0 : this.introMusicVolume, this.ctx.currentTime);
    this.introSfxGain.gain.setValueAtTime(this.musicMuted ? 0 : this.sfxVolume, this.ctx.currentTime);

    mSrc.onended = () => {
      if (this.introMusicSource === mSrc) {
        this.introPlaying = false;
        this.introMusicSource = null;
        this.introSfxSource = null;
      }
    };

    mSrc.start(startAt);
    sSrc.start(startAt);
    this.introMusicSource = mSrc;
    this.introSfxSource = sSrc;
    this.introStartCtxTime = startAt;
    this.introPlaying = true;
    return { started: true, blocked: false };
  }

  getIntroElapsed() {
    if (!this.ctx || !this.introPlaying || this.introStartCtxTime === null) return null;
    if (this.ctx.state !== 'running') return null;
    return Math.max(0, this.ctx.currentTime - this.introStartCtxTime);
  }

  stopIntroAudio(fadeSec = 0.65) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const mSrc = this.introMusicSource;
    const sSrc = this.introSfxSource;
    this.introMusicSource = null;
    this.introSfxSource = null;
    this.introPlaying = false;
    this.introStartCtxTime = null;

    if (!mSrc && !sSrc) return;
    if (fadeSec > 0.06) {
      this.introMusicGain?.gain.cancelScheduledValues(t);
      this.introSfxGain?.gain.cancelScheduledValues(t);
      this.introMusicGain?.gain.setTargetAtTime(0, t, fadeSec * 0.28);
      this.introSfxGain?.gain.setTargetAtTime(0, t, fadeSec * 0.24);
      setTimeout(() => {
        try { mSrc?.stop(); } catch { /* already stopped */ }
        try { sSrc?.stop(); } catch { /* already stopped */ }
      }, Math.ceil(fadeSec * 1000) + 60);
    } else {
      try { mSrc?.stop(); } catch { /* already stopped */ }
      try { sSrc?.stop(); } catch { /* already stopped */ }
    }
  }

  // ===== COMBAT & GAMEPLAY SFX =====
  playKey(correct = true, combo = 0) {
    if (!this.typingSound || this.typingVolume <= 0.01 || !this._canPlay('key', 16)) return;
    const now = this.ctx.currentTime;
    if (correct) {
      const pitchBoost = Math.min(200, combo * 4);
      this._tone(vary(165, 0.1), 'sine', 0.03, vary(0.11, 0.12), now, this.typingGain);
      this._tone(vary(590 + pitchBoost, 0.08), 'triangle', 0.025, vary(0.08, 0.12), now, this.typingGain, 2800);
      this._noise(0.015, 0.065, now, this.typingGain, 3400);
    } else {
      this._tone(vary(148, 0.08), 'sawtooth', 0.09, 0.14, now, this.typingGain, 600);
    }
  }

  playWordComplete(combo = 1) {
    if (!this._canPlay('word', 42)) return;
    const now = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const root = scale[Math.min(scale.length - 1, Math.floor((combo - 1) / 2))];
    this._tone(vary(root, 0.02), 'sine', 0.08, 0.11, now, this.sfxGain);
    this._tone(vary(root * 1.25, 0.02), 'triangle', 0.11, 0.09, now + 0.03, this.sfxGain);
  }

  playWhoosh(pan = 0) {
    if (!this._canPlay('whoosh', 55)) return;
    this._noise(0.11, vary(0.15, 0.18), this.ctx.currentTime, this._destWithPan(this.sfxGain, pan), vary(950, 0.25), 'bandpass');
  }

  playSlash(pan = 0) {
    if (!this._canPlay('slash', 48)) return;
    const now = this.ctx.currentTime;
    const d = this._destWithPan(this.sfxGain, pan);
    this._noise(0.15, vary(0.24, 0.14), now, d, vary(2800, 0.22), 'bandpass');
    this._tone(vary(1180, 0.14), 'sawtooth', 0.09, 0.075, now, d, 3200);
  }

  playKatanaDraw() {
    if (!this._canPlay('draw', 120)) return;
    const now = this.ctx.currentTime;
    this._noise(0.2, 0.18, now, this.uiGain, 4200, 'bandpass');
    this._tone(1320, 'sine', 0.18, 0.1, now + 0.03, this.uiGain);
  }

  playJump(pan = 0) {
    if (!this._canPlay('jump', 120)) return;
    const now = this.ctx.currentTime;
    const d = this._destWithPan(this.sfxGain, pan);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(vary(175, 0.1), now);
    osc.frequency.exponentialRampToValueAtTime(vary(430, 0.1), now + 0.11);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(d);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playLand(pan = 0) {
    if (!this._canPlay('land', 110)) return;
    const now = this.ctx.currentTime;
    const d = this._destWithPan(this.sfxGain, pan);
    this._kick(now, vary(0.24, 0.15), d, vary(95, 0.1));
    this._noise(0.06, 0.08, now, d, 500, 'lowpass');
  }

  playKnockback(pan = 0) {
    if (!this._canPlay('kb', 90)) return;
    const now = this.ctx.currentTime;
    const d = this._destWithPan(this.sfxGain, pan);
    this._kick(now, vary(0.48, 0.12), d, vary(165, 0.15));
    this._noise(0.15, 0.22, now, d, vary(720, 0.2), 'lowpass');
  }

  playAttack(type = 'punch', pan = 0, hasWeapon = false) {
    if (!this._canPlay(`atk_${type}`, 42)) return;
    const now = this.ctx.currentTime;
    const d = this._destWithPan(this.sfxGain, pan);
    if (hasWeapon) this.playSlash(pan);
    if (type === 'kick' || type === 'uppercut') {
      this._kick(now, vary(0.46, 0.14), d, vary(215, 0.15));
      this._noise(0.09, vary(0.19, 0.15), now, d, vary(1450, 0.2), 'bandpass');
      this.playWhoosh(pan);
    } else if (type === 'crit') {
      this._kick(now, vary(0.6, 0.1), d, vary(250, 0.12));
      this._tone(vary(680, 0.08), 'triangle', 0.14, 0.15, now, d);
      this.playSlash(pan);
    } else if (type === 'special') {
      this.duckMusic(0.55, 700);
      this._kick(now, 0.72, d, 275);
      this._tone(vary(210, 0.06), 'sawtooth', 0.3, 0.22, now, d, 2100);
      this._tone(vary(880, 0.06), 'triangle', 0.24, 0.18, now + 0.02, d);
      this.playSlash(pan);
    } else {
      this._kick(now, vary(0.32, 0.18), d, vary(175, 0.18));
      this._noise(0.06, vary(0.13, 0.2), now, d, vary(1750, 0.22), 'highpass');
    }
  }

  playEnemyHit(pan = 0.35) {
    if (!this._canPlay('ehit', 52)) return;
    const now = this.ctx.currentTime;
    const d = this._destWithPan(this.sfxGain, pan);
    this._tone(vary(138, 0.16), 'sawtooth', 0.1, vary(0.14, 0.16), now, d, 680);
    this._noise(0.06, vary(0.11, 0.18), now, d, 980);
  }

  playPlayerHit(pan = -0.35) {
    if (!this._canPlay('phit', 135)) return;
    const now = this.ctx.currentTime;
    const d = this._destWithPan(this.sfxGain, pan);
    this._kick(now, vary(0.42, 0.12), d, vary(115, 0.12));
    this._tone(vary(96, 0.12), 'sawtooth', 0.16, 0.18, now, d, 430);
  }

  playBlock(pan = 0) {
    if (!this._canPlay('block', 75)) return;
    const now = this.ctx.currentTime;
    const d = this._destWithPan(this.sfxGain, pan);
    this._tone(vary(980, 0.1), 'sine', 0.11, 0.16, now, d);
    this._tone(vary(1420, 0.08), 'triangle', 0.08, 0.11, now + 0.02, d);
  }

  playComboMilestone(level = 5) {
    if (!this._canPlay('milestone', 160)) return;
    const now = this.ctx.currentTime;
    const chord =
      level >= 50
        ? [523.25, 659.25, 783.99, 1046.5]
        : level >= 25
        ? [440, 554.37, 659.25, 880]
        : [392, 493.88, 587.33];
    chord.forEach((f, i) => this._tone(f, 'triangle', 0.28, 0.14, now + i * 0.045, this.sfxGain));
  }

  playCoin() {
    if (!this._canPlay('coin', 90)) return;
    const now = this.ctx.currentTime;
    this._tone(988, 'sine', 0.09, 0.12, now, this.uiGain);
    this._tone(1319, 'sine', 0.16, 0.11, now + 0.055, this.uiGain);
  }

  playPurchase() {
    if (!this._canPlay('buy', 180)) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this._tone(f, 'triangle', 0.22, 0.12, now + i * 0.05, this.uiGain)
    );
  }

  playBossWarning() {
    if (!this._canPlay('warn', 420)) return;
    this.duckMusic(0.35, 1600);
    const now = this.ctx.currentTime;
    this._tone(290, 'sawtooth', 0.2, 0.16, now, this.sfxGain, 880);
    this._tone(420, 'sawtooth', 0.22, 0.16, now + 0.18, this.sfxGain, 1100);
  }

  playVictory() {
    if (!this._canPlay('win', 500)) return;
    this.playMusic('victory');
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this._tone(f, 'triangle', 0.42, 0.18, now + i * 0.11, this.uiGain)
    );
  }

  playDefeat() {
    if (!this._canPlay('lose', 500)) return;
    this.playMusic('defeat');
    const now = this.ctx.currentTime;
    [293.66, 261.63, 220.0, 174.61].forEach((f, i) =>
      this._tone(f, 'sawtooth', 0.38, 0.14, now + i * 0.14, this.uiGain, 650)
    );
  }

  playUiClick() {
    if (!this._canPlay('click', 40)) return;
    this._tone(vary(760, 0.08), 'sine', 0.05, 0.08, this.ctx.currentTime, this.uiGain);
  }
}

export const audioManager = new AudioManager();
