// Crisp miniature SVG stickman avatar representing each enemy's actual colors, headgear, and weapon.
export function EnemyAvatar({ level, size = 56 }) {
  const { colors, headgear, weapon, isBoss } = level;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{
        flexShrink: 0,
        borderRadius: 12,
        background: `radial-gradient(circle at 50% 42%, ${colors.glow}30, rgba(6,9,22,0.92) 72%)`,
        border: `1px solid ${colors.glow}55`,
      }}
    >
      {/* Headgear */}
      {headgear === 'horns' && (
        <>
          <path d="M26 16 L20 6 L29 14 Z" fill={colors.glow} />
          <path d="M36 16 L43 6 L39 16 Z" fill={colors.glow} />
        </>
      )}
      {headgear === 'crown' && (
        <path d="M24 14 L24 7 L29 11 L32 5 L35 11 L40 7 L40 14 Z" fill="#facc15" />
      )}
      {headgear === 'ronin' && (
        <path d="M14 19 L32 9 L50 19 Z" fill="#0f172a" stroke={colors.glow} strokeWidth="2" />
      )}
      {headgear === 'halo' && (
        <ellipse cx="32" cy="9" rx="10" ry="3" stroke={colors.glow} strokeWidth="2" />
      )}
      {headgear === 'mech' && (
        <>
          <line x1="27" y1="15" x2="24" y2="6" stroke={colors.glow} strokeWidth="2" />
          <line x1="37" y1="15" x2="40" y2="6" stroke={colors.glow} strokeWidth="2" />
        </>
      )}

      {/* Body */}
      <circle cx="32" cy="21" r={isBoss ? 8 : 7.2} fill="#0b1022" stroke={colors.primary} strokeWidth="2.6" />
      <rect x="28" y="19" width="8" height="3.2" rx="1.5" fill={colors.visor} />
      <line x1="32" y1="29" x2="32" y2="46" stroke={colors.primary} strokeWidth="3.8" strokeLinecap="round" />
      <line x1="32" y1="32" x2="20" y2="40" stroke={colors.primary} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="32" y1="32" x2="44" y2="38" stroke={colors.primary} strokeWidth="2.8" strokeLinecap="round" />
      <line x1="32" y1="45" x2="24" y2="57" stroke={colors.primary} strokeWidth="3" strokeLinecap="round" />
      <line x1="32" y1="45" x2="40" y2="57" stroke={colors.primary} strokeWidth="3" strokeLinecap="round" />

      {/* Weapon accent */}
      {(weapon === 'katana' || weapon === 'greatsword' || weapon === 'demonblade') && (
        <line x1="44" y1="38" x2="55" y2="20" stroke={weapon === 'demonblade' ? '#ff3366' : colors.glow} strokeWidth="2.8" strokeLinecap="round" />
      )}
      {weapon === 'scythe' && (
        <>
          <line x1="44" y1="38" x2="50" y2="14" stroke={colors.primary} strokeWidth="2.4" />
          <path d="M50 14 Q40 12 36 20" stroke={colors.glow} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}
      {weapon === 'hammer' && (
        <>
          <line x1="44" y1="38" x2="52" y2="20" stroke={colors.primary} strokeWidth="2.6" />
          <rect x="46" y="14" width="11" height="8" rx="1.5" fill={colors.glow} />
        </>
      )}
    </svg>
  );
}

