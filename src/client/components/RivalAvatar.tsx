type RivalAvatarProps = { id: string; size?: number };

const palettes: Record<string, { bg: string; body: string; wing: string; belly: string; beak: string; accent: string }> = {
  'bot-prof-peck': { bg: '#ead8b8', body: '#916b4d', wing: '#684a37', belly: '#f3e7cd', beak: '#c78a3d', accent: '#4f443b' },
  'bot-cuckoo-zero': { bg: '#d9d5ce', body: '#44454b', wing: '#292b31', belly: '#a9a7a0', beak: '#d18b48', accent: '#b75a4b' },
  'bot-mother-hen': { bg: '#f0d8a7', body: '#d89b4c', wing: '#b97837', belly: '#f8edcf', beak: '#c96d37', accent: '#b94d43' },
  'bot-magpie-pip': { bg: '#d3e0dc', body: '#303d49', wing: '#276c70', belly: '#e8e8dc', beak: '#d69b4d', accent: '#6da5a0' },
  'bot-wrenny': { bg: '#e6d6bd', body: '#a87c55', wing: '#805a3f', belly: '#f5e8cf', beak: '#c68a47', accent: '#d5ad6d' },
  'bot-blind-beak': { bg: '#dce0df', body: '#a6aaa5', wing: '#7e8582', belly: '#f1eee3', beak: '#d29a50', accent: '#7e9b9b' },
};

export function RivalAvatar({ id, size = 42 }: RivalAvatarProps) {
  const colors = palettes[id] ?? palettes['bot-wrenny']!;
  const professor = id === 'bot-prof-peck';
  const cuckoo = id === 'bot-cuckoo-zero';
  const mother = id === 'bot-mother-hen';
  const magpie = id === 'bot-magpie-pip';
  const wren = id === 'bot-wrenny';
  const blind = id === 'bot-blind-beak';

  return (
    <svg
      className="rival-avatar shrink-0"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" fill={colors.bg} />
      {mother && <path d="M23 11c-4-7 1-10 5-5 2-7 8-7 9 0 6-4 10 1 5 6" fill={colors.accent} />}
      {(cuckoo || wren) && <path d={cuckoo ? "M24 15 19 7l10 4 4-8 4 10 9-4-5 10" : "M27 15 24 8l8 5 5-7 1 9"} fill={colors.accent} />}
      <path d="M15 31c0-12 7-20 17-20s17 8 17 20v10c0 10-7 16-17 16S15 51 15 41V31Z" fill={colors.body} stroke="#594a3c" strokeWidth="1.4" />
      <path d="M15 38c-6 1-9 7-7 14 7 0 12-3 15-8M49 38c6 1 9 7 7 14-7 0-12-3-15-8" fill={colors.wing} stroke="#594a3c" strokeWidth="1.2" strokeLinejoin="round" />
      <ellipse cx="32" cy="42" rx="12" ry="11" fill={colors.belly} />
      {magpie && <path d="M42 36c8 1 11 7 10 15-6-1-11-5-14-10" fill={colors.accent} />}
      {professor ? (
        <>
          <ellipse cx="24" cy="29" rx="7.2" ry="8" fill={colors.belly} />
          <ellipse cx="40" cy="29" rx="7.2" ry="8" fill={colors.belly} />
          <circle cx="24" cy="29" r="5.3" fill="white" />
          <circle cx="40" cy="29" r="5.3" fill="white" />
          <circle cx="25" cy="30" r="2.2" fill="#302c28" />
          <circle cx="39" cy="30" r="2.2" fill="#302c28" />
          <circle cx="24" cy="29" r="7" stroke={colors.accent} strokeWidth="1.8" />
          <circle cx="40" cy="29" r="7" stroke={colors.accent} strokeWidth="1.8" />
          <path d="M31 29h2" stroke={colors.accent} strokeWidth="1.8" />
        </>
      ) : blind ? (
        <>
          <path d="M18 30c3-4 8-4 11 0M35 30c3-4 8-4 11 0" stroke="#424744" strokeWidth="2" strokeLinecap="round" />
          <path d="M20 25c3-2 6-2 9 0M35 25c3-2 6-2 9 0" stroke={colors.accent} strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="24" cy="29" rx={wren ? 4.5 : 5.5} ry={wren ? 5 : 6} fill="white" />
          <ellipse cx="40" cy="29" rx={wren ? 4.5 : 5.5} ry={wren ? 5 : 6} fill="white" />
          <circle cx="25" cy="30" r="2.3" fill="#302c28" />
          <circle cx="39" cy="30" r="2.3" fill="#302c28" />
          {cuckoo && <path d="M20 22 23 18M44 22 41 18" stroke={colors.accent} strokeWidth="2" strokeLinecap="round" />}
        </>
      )}
      <path d="m29 35 3 4 3-4-3-2-3 2Z" fill={colors.beak} stroke="#805b39" strokeWidth="1" strokeLinejoin="round" />
      {mother && <path d="M28 47c2 2 6 2 8 0" stroke="#a95b3b" strokeWidth="1.4" strokeLinecap="round" />}
      {magpie && <path d="M20 44c4 3 7 4 10 4" stroke={colors.accent} strokeWidth="2" strokeLinecap="round" />}
      <path d="M24 54c3 2 13 2 16 0" stroke="#594a3c" strokeWidth="1.2" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}
