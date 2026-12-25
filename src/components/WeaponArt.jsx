// Custom SVG illustrations for every weapon archetype & rarity glow.
import { RARITY_COLORS } from '../data/weapons';

export function WeaponArt({ weapon, size = 76 }) {
  const rarityCol = RARITY_COLORS[weapon.rarity] || '#94a3b8';
  const style = weapon.bladeStyle || 'fists';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      style={{
        flexShrink: 0,
        borderRadius: 14,
        background: `radial-gradient(circle at 50% 45%, ${weapon.glow}32, rgba(8,12,26,0.95) 75%)`,
        border: `1.5px solid ${rarityCol}77`,
        boxShadow: `0 0 18px ${rarityCol}28`,
      }}
    >
      {style === 'katana' && (
        <g transform="rotate(-38 48 48)">
          <rect x="14" y="45" width="22" height="6" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="35" y="40" width="5" height="16" rx="2" fill={weapon.glow} />
          <path d="M40 44 L86 46 Q90 48 86 50 L40 50 Z" fill={weapon.glow} stroke="#0f172a" strokeWidth="1.5" />
          <line x1="42" y1="46.5" x2="84" y2="47.2" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
      {style === 'greatsword' && (
        <g transform="rotate(-40 48 48)">
          <rect x="14" y="45" width="20" height="6" rx="2" fill="#334155" />
          <rect x="33" y="34" width="6" height="28" rx="2" fill={weapon.color} stroke={weapon.glow} strokeWidth="1.5" />
          <polygon points="39,41 80,43 88,48 80,53 39,55" fill={weapon.glow} stroke="#0f172a" strokeWidth="1.8" />
          <line x1="42" y1="48" x2="78" y2="48" stroke="#ffffff" strokeWidth="1.8" />
        </g>
      )}
      {style === 'dual' && (
        <>
          <g transform="rotate(-42 44 50)">
            <rect x="18" y="46" width="16" height="5" rx="2" fill="#1e293b" />
            <path d="M34 45 L76 46 L82 49 L34 50 Z" fill={weapon.glow} stroke="#0f172a" strokeWidth="1.4" />
          </g>
          <g transform="rotate(42 52 50)">
            <rect x="18" y="46" width="16" height="5" rx="2" fill="#1e293b" />
            <path d="M34 45 L76 46 L82 49 L34 50 Z" fill={weapon.color} stroke={weapon.glow} strokeWidth="1.4" />
          </g>
        </>
      )}
      {style === 'hammer' && (
        <g transform="rotate(-38 48 48)">
          <rect x="16" y="45.5" width="54" height="5" rx="2" fill="#475569" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="58" y="28" width="20" height="40" rx="4" fill={weapon.glow} stroke="#0f172a" strokeWidth="2" />
          <rect x="64" y="32" width="8" height="32" rx="2" fill="#ffffff" opacity="0.45" />
        </g>
      )}
      {style === 'scythe' && (
        <g transform="rotate(-28 48 48)">
          <rect x="14" y="47" width="62" height="5" rx="2" fill={weapon.color} stroke="#0f172a" strokeWidth="1.5" />
          <path d="M72 47 Q66 16 26 24 Q52 28 62 47 Z" fill={weapon.glow} stroke="#0f172a" strokeWidth="1.8" />
        </g>
      )}
      {style === 'fists' && (
        <g>
          <circle cx="48" cy="48" r="20" fill="#111827" stroke="#ffffff" strokeWidth="3.2" />
          <path d="M38 48 Q48 36 58 48" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" fill="none" />
          <circle cx="48" cy="54" r="5" fill="#ffffff" />
        </g>
      )}
    </svg>
  );
}

