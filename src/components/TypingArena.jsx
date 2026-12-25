// Clean, premium, keyboard-free Sentence Typing Interface.
// Uses the player's real physical or mobile device keyboard — zero decorative keyboard illustration!
// Features:
// - Sentence progress hairline filling smoothly from 0% to 100%
// - Large readable complete sentence with smooth cross-fade transition between sentences
// - Positional case-insensitive green / red-shake / cyan-caret character highlighting
// - Clean inline stats: WPM · ACC · ERRORS · COMBO + subtle live Enemy AI tactic indicator

import { memo, useEffect, useMemo, useRef } from 'react';
import { Flame, Shield, Zap } from 'lucide-react';
import { requestShowKeyboard } from '../engine/nativePlatform';

const SentenceWord = memo(function SentenceWord({
  word,
  startIdx,
  typedStr,
  cursor,
  wordLockedEnd,
  hasTrailingSpace,
  lastErrorIndex,
  lastErrorPulseId,
}) {
  const endIdx = startIdx + word.length;
  const fullEnd = hasTrailingSpace ? endIdx + 1 : endIdx;
  const isCompleted = fullEnd <= wordLockedEnd;
  const isActive = cursor >= startIdx && cursor < fullEnd;

  let wordHasErr = false;
  if (isCompleted) {
    for (let i = startIdx; i < endIdx; i++) {
      if ((typedStr[i] || '').toLowerCase() !== word[i - startIdx].toLowerCase()) {
        wordHasErr = true;
        break;
      }
    }
  }

  const cls = isCompleted
    ? wordHasErr
      ? 'word-token word-miss'
      : 'word-token word-done'
    : isActive
    ? 'word-token word-active'
    : 'word-token';

  const chars = [];
  for (let i = 0; i < word.length; i++) {
    const absIdx = startIdx + i;
    const ch = word[i];
    let state = 'upcoming';
    if (absIdx < typedStr.length) {
      state = typedStr[absIdx].toLowerCase() === ch.toLowerCase() ? 'correct' : 'incorrect';
    } else if (absIdx === cursor) {
      state = 'current';
    }
    const isFreshErr = state === 'incorrect' && absIdx === lastErrorIndex;
    chars.push(
      <span
        key={isFreshErr ? `${i}-e${lastErrorPulseId}` : i}
        className={`ch ${state}${isFreshErr ? ' ch-shake' : ''}`}
      >
        {ch}
      </span>
    );
  }

  let spaceEl = null;
  if (hasTrailingSpace) {
    const absIdx = endIdx;
    let state = 'upcoming';
    if (absIdx < typedStr.length) {
      state = typedStr[absIdx] === ' ' ? 'correct' : 'incorrect';
    } else if (absIdx === cursor) {
      state = 'current';
    }
    spaceEl = (
      <span className={`ch ch-space ${state}`}>
        {state === 'incorrect' ? '·' : ' '}
      </span>
    );
  }

  return (
    <span className={cls}>
      {chars}
      {spaceEl}
    </span>
  );
});

const TACTIC_LABEL = {
  pressure: { text: 'PRESSURING', color: '#ff4d6d' },
  defensive: { text: 'GUARDING', color: '#38bdf8' },
  combo_breaker: { text: 'COUNTERING', color: '#facc15' },
  balanced: { text: 'ENGAGED', color: '#94a3b8' },
};

export function TypingArena({
  snap,
  focused,
  onFocusChange,
  onKey,
  reducedMotion = false,
  quality = 'high',
}) {
  const inputRef = useRef(null);
  const fxCanvasRef = useRef(null);
  const particlesRef = useRef([]);
  const lastScoreIdRef = useRef(0);

  const typing = snap?.typing;
  const sentence = typing?.text || '';
  const typedStr = typing?.typedStr || '';
  const cursor = typing?.cursor || 0;
  const wordLockedEnd = typing?.wordLockedEnd || 0;
  const wpm = typing?.wpm ?? 0;
  const accuracy = typing?.accuracy ?? 100;
  const errors = typing?.errors ?? 0;
  const combo = typing?.combo ?? 0;
  const nextPreview = typing?.nextPreview || '';
  const progressPct = sentence.length > 0 ? Math.min(100, (cursor / sentence.length) * 100) : 0;
  const tactic = TACTIC_LABEL[snap?.enemyTactic || 'balanced'] || TACTIC_LABEL.balanced;

  const tokens = useMemo(() => {
    if (!sentence) return [];
    const out = [];
    let i = 0;
    while (i < sentence.length) {
      const nextSpace = sentence.indexOf(' ', i);
      if (nextSpace === -1) {
        out.push({ word: sentence.slice(i), startIdx: i, hasTrailingSpace: false });
        break;
      }
      out.push({ word: sentence.slice(i, nextSpace), startIdx: i, hasTrailingSpace: true });
      i = nextSpace + 1;
    }
    return out;
  }, [sentence]);

  // Keep input focused automatically on start, after each sentence & during combat
  useEffect(() => {
    if (!snap?.paused && !snap?.finished) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [snap?.paused, snap?.finished, sentence]);

  // Subtle green/gold celebration sparks on word/sentence completion
  useEffect(() => {
    if (!snap || reducedMotion || quality === 'low') return;
    if (snap.lastScoreId && snap.lastScoreId !== lastScoreIdRef.current) {
      lastScoreIdRef.current = snap.lastScoreId;
      const canvas = fxCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const frac = sentence.length > 0 ? Math.min(0.9, Math.max(0.1, cursor / sentence.length)) : 0.5;
      const originX = rect.width * (0.08 + frac * 0.84);
      const originY = rect.height * 0.45;
      const color = snap.lastWasCrit ? '#facc15' : '#4ade80';
      for (let i = 0; i < (snap.lastWasCrit ? 18 : 10); i++) {
        if (particlesRef.current.length > 75) particlesRef.current.shift();
        const angle = -Math.PI * (0.12 + Math.random() * 0.76);
        const speed = 60 + Math.random() * 155;
        particlesRef.current.push({
          x: originX + (Math.random() - 0.5) * 28,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.8 + Math.random() * 2.6,
          color,
          life: 0.38 + Math.random() * 0.24,
          maxLife: 0.62,
        });
      }
    }
  }, [snap?.lastScoreId, snap?.lastWasCrit, cursor, sentence.length, reducedMotion, quality, snap]);

  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = null;
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const list = particlesRef.current;
      if (list.length > 0) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(100, Math.round(rect.width));
        const h = Math.max(60, Math.round(rect.height));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        ctx.clearRect(0, 0, w, h);
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.life -= dt;
          if (p.life <= 0) {
            list.splice(i, 1);
            continue;
          }
          p.vy += 260 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const a = Math.max(0, p.life / p.maxLife);
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, []);

  const focusInput = () => {
    inputRef.current?.focus({ preventScroll: true });
    requestShowKeyboard();
    onFocusChange?.(true);
  };

  const handleMobileInput = (e) => {
    const val = e.target.value;
    if (val) {
      for (const ch of val) {
        onKey?.(ch);
      }
    }
    e.target.value = '';
  };

  return (
    <section
      className={`clean-dock-v3 ${focused ? 'is-focused' : 'is-blurred'} ${
        snap?.errorFlash ? 'error-flash' : ''
      } ${wpm >= 70 ? 'high-speed' : ''}`}
      onClick={focusInput}
      aria-label="Sentence typing area"
    >
      {/* Subtle sentence progress hairline */}
      <div className="dock-sentence-progress" aria-hidden="true">
        <div
          className="dock-sentence-progress-fill"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <canvas ref={fxCanvasRef} className="typing-fx-canvas" aria-hidden="true" />

      {snap?.milestoneEvent && (
        <div
          key={`ms-${snap.milestoneEventId}`}
          className="milestone-surge"
          style={{ '--ms-color': snap.milestoneEvent.color }}
          aria-live="polite"
        >
          <Zap size={14} fill="currentColor" />
          {snap.milestoneEvent.label}
          <Zap size={14} fill="currentColor" />
        </div>
      )}

      {/* Hidden real keyboard & mobile input */}
      <input
        ref={inputRef}
        type="text"
        inputMode="text"
        enterKeyHint="go"
        className="typing-hidden-input"
        aria-label="Type the displayed sentence"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        defaultValue=""
        onChange={handleMobileInput}
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => {
          onFocusChange?.(false);
          if (!snap?.paused && !snap?.finished) {
            setTimeout(() => {
              const active = document.activeElement;
              if (!active || active === document.body) {
                inputRef.current?.focus({ preventScroll: true });
              }
            }, 60);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || e.ctrlKey || e.metaKey || e.altKey) return;
          if (e.key === 'Backspace') {
            e.preventDefault();
            e.stopPropagation();
            onKey?.('Backspace');
            return;
          }
          if (e.key === 'Enter' || e.key === 'Tab') {
            e.preventDefault();
            return;
          }
          if (e.key.length === 1) {
            e.preventDefault();
            e.stopPropagation();
            onKey?.(e.key);
          }
        }}
      />

      <div className="clean-dock-v3-inner">
        {/* Smooth sentence transition on auto-load */}
        <div key={sentence} className="v3-sentence-display sentence-enter">
          <div className="typing-words-flow">
            {tokens.map((tok) => (
              <SentenceWord
                key={`${sentence.slice(0, 12)}-${tok.startIdx}`}
                word={tok.word}
                startIdx={tok.startIdx}
                typedStr={typedStr}
                cursor={cursor}
                wordLockedEnd={wordLockedEnd}
                hasTrailingSpace={tok.hasTrailingSpace}
                lastErrorIndex={typing?.lastErrorIndex ?? -1}
                lastErrorPulseId={snap?.lastErrorPulseId ?? 0}
              />
            ))}
          </div>
        </div>

        {nextPreview && (
          <div className="v3-next-preview" aria-hidden="true">
            {nextPreview}
          </div>
        )}

        {/* Crisp minimal inline HUD: WPM · ACC · ERRORS · COMBO + AI Tactic */}
        <div className="v3-hud-row">
          <div className="v2-b-stat">
            <span>WPM</span>
            <strong className="cyan" style={{ color: 'var(--cyan)' }}>{wpm}</strong>
          </div>
          <div className="v2-b-stat">
            <span>ACC</span>
            <strong className={accuracy >= 94 ? 'green' : accuracy < 80 ? 'red' : 'gold'}>
              {accuracy.toFixed(0)}%
            </strong>
          </div>
          <div className="v2-b-stat">
            <span>ERRORS</span>
            <strong className={errors > 0 ? 'red' : ''}>{errors}</strong>
          </div>
          <div className="v2-b-stat">
            <span>
              <Flame size={13} style={{ verticalAlign: 'middle', marginRight: 2, color: combo >= 5 ? '#facc15' : undefined }} />
              COMBO
            </span>
            <strong className="gold">{combo}x</strong>
          </div>
          <div className="v3-ai-pill" style={{ color: tactic.color, borderColor: `${tactic.color}44` }}>
            <Shield size={12} /> AI: {tactic.text}
          </div>
        </div>
      </div>
    </section>
  );
}
