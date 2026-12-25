// Silky-smooth 3D Mechanical Gaming Keyboard.
// Uses Web Animations API directly on key DOM nodes so pressing keys triggers ZERO React
// remounts and feels as instantaneous and smooth as a custom mechanical keyboard!

import { memo, useEffect, useRef } from 'react';

const ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'BACK'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
  ['SPACE'],
];

const KeyCap = memo(function KeyCap({ label, isTarget, registerRef, onPress }) {
  const isSpace = label === 'SPACE';
  const isBack = label === 'BACK';
  const keyVal = isSpace ? ' ' : isBack ? 'Backspace' : label.toLowerCase();

  const classes = [
    'mech-key',
    isSpace ? 'mech-key-space' : '',
    isBack ? 'mech-key-back' : '',
    isTarget ? 'key-target' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={(el) => registerRef(label, el)}
      type="button"
      className={classes}
      aria-label={isSpace ? 'Space' : isBack ? 'Backspace' : label}
      onPointerDown={(e) => {
        e.preventDefault();
        onPress?.(keyVal);
      }}
      tabIndex={-1}
    >
      <span className="mech-key-top">
        {isSpace ? 'SPACE' : isBack ? '⌫' : label}
      </span>
    </button>
  );
});

export function MechanicalKeyboard({ targetChar = '', lastKeyEvent = null, onKey }) {
  const keyRefs = useRef({});
  const lastIdRef = useRef(0);

  const registerRef = (label, el) => {
    if (el) keyRefs.current[label] = el;
    else delete keyRefs.current[label];
  };

  useEffect(() => {
    if (!lastKeyEvent || !lastKeyEvent.key || lastKeyEvent.id === lastIdRef.current) return;
    lastIdRef.current = lastKeyEvent.id;

    const norm =
      lastKeyEvent.key === ' '
        ? 'SPACE'
        : lastKeyEvent.key === 'Backspace'
        ? 'BACK'
        : lastKeyEvent.key.toUpperCase();
    const el = keyRefs.current[norm];
    if (!el || typeof el.animate !== 'function') return;

    const ok = lastKeyEvent.correct;
    const keyframes = ok
      ? [
          {
            transform: 'translateY(3.5px)',
            background: 'linear-gradient(180deg, #22c55e 0%, #15803d 100%)',
            boxShadow: '0 1px 0 #052e16, 0 0 18px rgba(74, 222, 128, 0.85)',
          },
          {
            transform: 'translateY(-0.5px)',
            background: 'linear-gradient(180deg, #1f2b3d 0%, #121826 100%)',
            boxShadow: '0 4px 0 #05070e, 0 5px 10px rgba(0, 0, 0, 0.45)',
          },
          {
            transform: 'translateY(0)',
          },
        ]
      : [
          {
            transform: 'translateY(3.5px) translateX(-2px)',
            background: 'linear-gradient(180deg, #ef233c 0%, #9f1239 100%)',
            boxShadow: '0 1px 0 #450a0a, 0 0 18px rgba(239, 35, 60, 0.85)',
          },
          { transform: 'translateY(1.5px) translateX(2px)' },
          { transform: 'translateY(0) translateX(0)' },
        ];

    el.animate(keyframes, {
      duration: ok ? 185 : 220,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }, [lastKeyEvent]);

  const targetNorm =
    targetChar === ' ' ? 'SPACE' : targetChar ? targetChar.toUpperCase() : '';

  return (
    <div className="mech-keyboard-wrap" aria-label="Interactive mechanical gaming keyboard">
      <div className="mech-keyboard-chassis">
        {ROWS.map((row, rIdx) => (
          <div key={rIdx} className={`mech-row mech-row-${rIdx}`}>
            {row.map((label) => (
              <KeyCap
                key={label}
                label={label}
                isTarget={targetNorm === label}
                registerRef={registerRef}
                onPress={onKey}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
