import React, { useState } from 'react';

interface CropVisualProps {
  imageUrl?: string;
  illustrationKey: string;
  name: string;
  className?: string;
}

const BOTANICAL_THEMES: Record<
  string,
  { bg: string; stroke: string; accent: string; label: string }
> = {
  lentil: {
    bg: 'from-[#FAF5EE] to-[#EFE5D5]',
    stroke: '#14532D',
    accent: '#B45309',
    label: 'Lens culinaris',
  },
  millet: {
    bg: 'from-[#FBF7EA] to-[#F3E8C8]',
    stroke: '#92400E',
    accent: '#CA8A04',
    label: 'Pennisetum glaucum',
  },
  groundnut: {
    bg: 'from-[#F9F4EC] to-[#EADCC7]',
    stroke: '#78350F',
    accent: '#16A34A',
    label: 'Arachis hypogaea',
  },
  sugarcane: {
    bg: 'from-[#EEF7EF] to-[#D9ECDC]',
    stroke: '#14532D',
    accent: '#16A34A',
    label: 'Saccharum officinarum',
  },
  banana: {
    bg: 'from-[#F7F9EC] to-[#E6EFC8]',
    stroke: '#14532D',
    accent: '#EAB308',
    label: 'Musa acuminata',
  },
};

function BotanicalIllustration({
  illustrationKey,
  name,
}: {
  illustrationKey: string;
  name: string;
}) {
  const theme = BOTANICAL_THEMES[illustrationKey] ?? {
    bg: 'from-[#EEF6EE] to-[#DCECE0]',
    stroke: '#14532D',
    accent: '#16A34A',
    label: name,
  };

  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${theme.bg} flex flex-col items-center justify-center p-4 select-none`}
      aria-label={`${name} botanical illustration`}
    >
      <svg
        viewBox="0 0 120 96"
        className="w-24 h-20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {illustrationKey === 'sugarcane' ? (
          <>
            <path d="M46 84V16M74 84V22" stroke={theme.stroke} strokeWidth="5" strokeLinecap="round" />
            <path d="M42 64H50M42 44H50M70 68H78M70 48H78" stroke={theme.accent} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M46 22C34 16 24 22 20 30C30 28 38 26 46 22Z" fill={theme.accent} fillOpacity="0.8" />
            <path d="M74 26C86 20 96 24 102 32C92 30 82 30 74 26Z" fill={theme.stroke} fillOpacity="0.75" />
          </>
        ) : illustrationKey === 'banana' ? (
          <>
            <path d="M60 84V34" stroke={theme.stroke} strokeWidth="5" strokeLinecap="round" />
            <path d="M60 36C40 20 22 24 16 38C30 42 46 42 60 36Z" fill={theme.stroke} fillOpacity="0.8" />
            <path d="M60 36C80 20 98 24 104 38C90 42 74 42 60 36Z" fill={theme.stroke} fillOpacity="0.65" />
            <path d="M56 50C48 58 48 66 56 70C62 66 64 56 56 50Z" fill={theme.accent} />
            <path d="M64 50C72 58 72 66 64 70C58 66 56 56 64 50Z" fill={theme.accent} />
          </>
        ) : illustrationKey === 'millet' ? (
          <>
            <path d="M60 84V38" stroke={theme.stroke} strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="60" cy="26" rx="8" ry="18" fill={theme.accent} />
            <path d="M52 22H68M52 28H68M53 34H67" stroke={theme.stroke} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M60 62C46 56 36 60 32 68C44 68 52 66 60 62Z" fill={theme.stroke} fillOpacity="0.75" />
            <path d="M60 56C74 50 84 54 88 62C76 62 68 60 60 56Z" fill={theme.stroke} fillOpacity="0.75" />
          </>
        ) : (
          <>
            <path d="M60 82V28" stroke={theme.stroke} strokeWidth="3" strokeLinecap="round" />
            <path d="M60 48C46 42 36 46 34 54C44 56 52 54 60 48Z" fill={theme.stroke} fillOpacity="0.8" />
            <path d="M60 40C74 34 84 38 86 46C76 48 68 46 60 40Z" fill={theme.stroke} fillOpacity="0.75" />
            <circle cx="46" cy="68" r="6" fill={theme.accent} />
            <circle cx="60" cy="72" r="6" fill={theme.accent} fillOpacity="0.85" />
            <circle cx="74" cy="68" r="6" fill={theme.accent} />
          </>
        )}
      </svg>
      <span className="text-[11px] font-medium tracking-wide text-[#18251D]/70 italic mt-1">
        {theme.label}
      </span>
    </div>
  );
}

export const CropVisual: React.FC<CropVisualProps> = ({
  imageUrl,
  illustrationKey,
  name,
  className = 'w-full h-44',
}) => {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[var(--surface-raised)] ${className}`}>
        <img
          src={imageUrl}
          alt={`${name} crop field`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <BotanicalIllustration illustrationKey={illustrationKey} name={name} />
    </div>
  );
};
