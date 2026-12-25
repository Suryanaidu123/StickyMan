// Seamless continuous sentence-typing engine for TYPING WARRIOR.
// GUARANTEES:
// - Displays one complete punctuation-free sentence at a time (A-Z, 0-9, spaces)
// - Case-insensitive matching ("The Warrior" matches "the warrior")
// - Automatic cursor advance after EVERY character — INCLUDING wrong characters!
// - NEVER freezes or forces Backspace/Enter to continue
// - Auto-triggers attacks on word completion AND powerful finisher on sentence completion
// - Automatically loads the next sentence immediately with zero click or Enter required

import { ContentGenerator } from '../data/wordBanks';
import { loadSentenceHistory, mergeSentenceHistories, recordSentenceCompleted } from './sentenceHistory';

const ALLOWED_KEY_REGEX = /^[a-zA-Z0-9 ]$/;

export const COMBO_MILESTONES = [
  { count: 5, label: 'COMBO x5', color: '#38bdf8', bonusDamage: 0, special: false },
  { count: 10, label: 'COMBO x10', color: '#a855f7', bonusDamage: 8, special: false },
  { count: 25, label: 'POWER ATTACK', color: '#f59e0b', bonusDamage: 32, special: true },
  { count: 50, label: 'EPIC COMBO', color: '#ef233c', bonusDamage: 75, special: true },
];

export class TypingEngine {
  constructor(tier = 1, userId = null, initialSeenIds = []) {
    this.userId = userId;
    this.completedSentenceIds = [];
    const merged = mergeSentenceHistories(loadSentenceHistory(userId), initialSeenIds);
    this.generator = new ContentGenerator(tier, merged);
    this.reset(tier, userId, merged);
  }

  reset(tier = 1, userId = this.userId, initialSeenIds = []) {
    this.userId = userId ?? null;
    this.completedSentenceIds = [];
    const merged = mergeSentenceHistories(loadSentenceHistory(this.userId), initialSeenIds);
    this.generator.syncSeenIds(merged);
    this.generator.setConfig(tier);
    this.text = '';
    this.nextPreview = '';
    this.upcoming = [];
    this.typed = [];
    this.wordStartIdx = 0;
    this.wordLockedEnd = 0;
    this.lastErrorIndex = -1;
    this.lastErrorTime = 0;
    this.lastCompletedWord = null;
    this.lastCompletedTime = 0;

    this.activeElapsedSec = 0;
    this.typingStarted = false;
    this.totalKeystrokes = 0;
    this.correctKeystrokes = 0;
    this.errors = 0;
    this.correctChars = 0;
    this.correctWords = 0;
    this.wrongWords = 0;
    this.sentencesCompleted = 0;
    this.combo = 0;
    this.highestCombo = 0;
    this.streakChars = 0;

    this.loadNextSentence();
  }

  setDifficulty(tier) {
    this.generator.setConfig(tier);
    this.upcoming = this.generator.peekUpcoming(1);
    this.nextPreview = this.upcoming[0] || '';
  }

  loadNextSentence() {
    this.text = this.generator.nextSentence();
    this.upcoming = this.generator.peekUpcoming(1);
    this.nextPreview = this.upcoming[0] || '';
    this.typed = [];
    this.wordStartIdx = 0;
    this.wordLockedEnd = 0;
    this.lastErrorIndex = -1;
  }

  // Compatibility alias
  loadNextWord() {
    this.loadNextSentence();
  }

  tick(dt) {
    if (this.typingStarted) {
      this.activeElapsedSec += dt;
    }
  }

  getStats() {
    const elapsedMin = this.typingStarted ? Math.max(this.activeElapsedSec, 2.2) / 60 : 1;
    const wpm = this.typingStarted ? Math.round((this.correctChars / 5) / elapsedMin) : 0;
    const rawWpm = this.typingStarted ? Math.round((this.correctKeystrokes / 5) / elapsedMin) : 0;
    const accuracy =
      this.totalKeystrokes > 0
        ? Math.min(100, Math.round((this.correctKeystrokes / this.totalKeystrokes) * 1000) / 10)
        : 100;

    return {
      wpm: Math.min(260, wpm),
      rawWpm: Math.min(280, rawWpm),
      accuracy,
      errors: this.errors,
      correctChars: this.correctChars,
      totalChars: this.totalKeystrokes,
      correctWords: this.correctWords,
      wrongWords: this.wrongWords,
      sentencesCompleted: this.sentencesCompleted,
      combo: this.combo,
      highestCombo: this.highestCombo,
      elapsedSec: this.activeElapsedSec,
    };
  }

  handleKey(key) {
    if (key === 'Backspace') {
      if (this.typed.length === 0) return { type: 'ignored' };
      this.typed.pop();
      if (this.typed.length < this.wordStartIdx) {
        const prevSpace = this.text.lastIndexOf(' ', Math.max(0, this.typed.length - 1));
        this.wordStartIdx = prevSpace === -1 ? 0 : prevSpace + 1;
        this.wordLockedEnd = this.wordStartIdx;
      }
      return { type: 'backspace' };
    }

    // Ignore non-alphanumeric/space keys (punctuation is never required!)
    if (typeof key !== 'string' || key.length !== 1 || !ALLOWED_KEY_REGEX.test(key)) {
      return { type: 'ignored' };
    }

    if (!this.typingStarted) {
      this.typingStarted = true;
    }

    const idx = this.typed.length;
    if (idx >= this.text.length) {
      this.loadNextSentence();
      return { type: 'ignored' };
    }

    const expected = this.text[idx];
    // Case-insensitive match ("The" === "the")
    const isCorrect = key.toLowerCase() === expected.toLowerCase();

    // ALWAYS advance cursor after every keystroke — even wrong characters!
    this.typed.push(key);
    this.totalKeystrokes += 1;

    if (isCorrect) {
      this.correctKeystrokes += 1;
      this.correctChars += 1;
      this.streakChars += 1;
    } else {
      this.errors += 1;
      this.streakChars = 0;
      this.lastErrorIndex = idx;
      this.lastErrorTime = performance.now();
    }

    const brokeCombo = !isCorrect && this.combo >= 3;
    if (!isCorrect) {
      this.combo = 0;
    }

    // ===== 1. AUTOMATIC SENTENCE COMPLETION (no Enter required!) =====
    if (this.typed.length >= this.text.length) {
      const completedSentence = this.text;
      const lastWord = completedSentence.slice(this.wordStartIdx);
      let lastWordOk = true;
      for (let i = this.wordStartIdx; i < completedSentence.length; i++) {
        if ((this.typed[i] || '').toLowerCase() !== completedSentence[i].toLowerCase()) {
          lastWordOk = false;
          break;
        }
      }

      this.sentencesCompleted += 1;
      const sentenceId = this.generator.markCompleted(completedSentence);
      recordSentenceCompleted(this.userId, completedSentence);
      if (sentenceId && !this.completedSentenceIds.includes(sentenceId)) {
        this.completedSentenceIds.push(sentenceId);
      }
      if (lastWordOk && lastWord.trim().length > 0) {
        this.correctWords += 1;
        this.combo += 1;
        this.highestCombo = Math.max(this.highestCombo, this.combo);
      } else {
        this.wrongWords += 1;
        this.combo = 0;
      }

      const milestone = COMBO_MILESTONES.find((m) => m.count === this.combo) || null;
      this.lastCompletedWord = lastWord || completedSentence;
      this.lastCompletedTime = performance.now();

      // Immediately load next sentence with zero interruption!
      this.loadNextSentence();

      return {
        type: 'wordComplete',
        word: lastWord || completedSentence,
        sentence: completedSentence,
        sentenceId,
        sentenceComplete: true,
        combo: this.combo,
        milestone,
        correct: lastWordOk,
      };
    }

    // ===== 2. AUTOMATIC WORD COMPLETION WHEN CROSSING A SPACE =====
    if (expected === ' ') {
      const wordText = this.text.slice(this.wordStartIdx, idx);
      let wordClean = wordText.length > 0;
      for (let i = this.wordStartIdx; i < idx; i++) {
        if ((this.typed[i] || '').toLowerCase() !== this.text[i].toLowerCase()) {
          wordClean = false;
          break;
        }
      }
      this.wordStartIdx = idx + 1;
      this.wordLockedEnd = idx + 1;

      if (wordClean) {
        this.correctWords += 1;
        this.combo += 1;
        this.highestCombo = Math.max(this.highestCombo, this.combo);
        this.lastCompletedWord = wordText;
        this.lastCompletedTime = performance.now();
        const milestone = COMBO_MILESTONES.find((m) => m.count === this.combo) || null;
        return {
          type: 'wordComplete',
          word: wordText,
          combo: this.combo,
          milestone,
          correct: true,
        };
      }
      this.wrongWords += 1;
      this.combo = 0;
      return {
        type: 'wordMiss',
        word: wordText,
        combo: 0,
        correct: false,
      };
    }

    // ===== 3. NORMAL MID-WORD CHARACTER (cursor already moved forward!) =====
    return {
      type: 'char',
      correct: isCorrect,
      char: key,
      expected,
      index: idx,
      brokeCombo,
    };
  }

  getSnapshot() {
    return {
      text: this.text,
      nextPreview: this.nextPreview,
      upcoming: this.upcoming,
      typedStr: this.typed.join(''),
      cursor: this.typed.length,
      wordLockedEnd: this.wordLockedEnd,
      lastErrorIndex: this.lastErrorIndex,
      lastErrorTime: this.lastErrorTime,
      lastCompletedWord: this.lastCompletedWord,
      lastCompletedTime: this.lastCompletedTime,
      ...this.getStats(),
    };
  }
}
