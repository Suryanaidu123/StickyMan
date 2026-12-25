// Premium 3D metallic Gold Coin SVG icon + animated count-up display.
import { useEffect, useState } from 'react';

export function GoldCoin({ size = 20, className = '' }) {
  const uid = `gc-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={`gold-coin-svg ${className}`}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: 'drop-shadow(0 2px 5px rgba(245, 158, 11, 0.45))' }}
    >
      <defs>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <radialGradient id={`${uid}-face`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="30%" stopColor="#fde047" />
          <stop offset="72%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
      </defs>
      {/* 3D thickness edge */}
      <ellipse cx="18" cy="19.5" rx="15" ry="14.5" fill="#78350f" />
      {/* Outer beveled rim */}
      <circle cx="18" cy="17.5" r="15" fill={`url(#${uid}-rim)`} />
      {/* Inner recessed coin face */}
      <circle cx="18" cy="17.5" r="11.6" fill={`url(#${uid}-face)`} stroke="#92400e" strokeWidth="1" />
      {/* Engraved warrior star */}
      <path
        d="M18 10.6 L20 15.2 L25 15.6 L21.2 18.8 L22.4 23.6 L18 21 L13.6 23.6 L14.8 18.8 L11 15.6 L16 15.2 Z"
        fill="#fef9c3"
        stroke="#b45309"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Specular gleam highlight */}
      <ellipse cx="13.5" cy="11.5" rx="4.2" ry="1.8" transform="rotate(-28 13.5 11.5)" fill="#ffffff" opacity="0.55" />
    </svg>
  );
}

export function CoinCounter({ value = 0, size = 18, showLabel = false }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (diff === 0) return;
    const duration = Math.min(600, Math.max(220, Math.abs(diff) * 2));
    const started = performance.now();
    let raf = null;

    const step = (now) => {
      const t = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + diff * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span className="coin-counter-wrap">
      <GoldCoin size={size} />
      <span className="coin-counter-val">{display.toLocaleString()}</span>
      {showLabel && <span className="coin-counter-lbl">COINS</span>}
    </span>
  );
}

