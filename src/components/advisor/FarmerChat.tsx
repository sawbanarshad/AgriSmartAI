import React from 'react';
import type { SoilChoice, StartTimingChoice } from '../../types/advisor.ts';

export const SoilTextureIllustration: React.FC<{ soil: SoilChoice }> = ({ soil }) => {
  const palette: Record<SoilChoice, { bg: string; dots: string; layer: string }> = {
    'Black soil': { bg: '#2C2A29', dots: '#4A4644', layer: '#1F1D1C' },
    'Red soil': { bg: '#9C4221', dots: '#C05621', layer: '#7B341E' },
    'Alluvial soil': { bg: '#8D7B68', dots: '#A4907C', layer: '#6B5B4B' },
    'Sandy soil': { bg: '#D6B37C', dots: '#E6CC9F', layer: '#B8935B' },
    'Clay soil': { bg: '#6D5D4B', dots: '#857461', layer: '#524537' },
    'Loamy soil': { bg: '#5C4033', dots: '#7C5846', layer: '#432D23' },
    "I don't know": { bg: '#A8C3A0', dots: '#168653', layer: '#123D2A' },
  };
  const p = palette[soil];
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" className="rounded-lg shrink-0" aria-hidden="true">
      <rect width="36" height="36" rx="8" fill={p.bg} />
      <path d="M0 24C9 21 18 26 36 22V36H0V24Z" fill={p.layer} />
      <circle cx="10" cy="12" r="2" fill={p.dots} />
      <circle cx="22" cy="10" r="1.5" fill={p.dots} />
      <circle cx="27" cy="17" r="2" fill={p.dots} />
      <circle cx="15" cy="18" r="1.5" fill={p.dots} />
    </svg>
  );
};

export const SeasonChoiceSymbol: React.FC<{ timing: StartTimingChoice }> = ({ timing }) => {
  if (timing === 'Kharif') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 14a4 4 0 0 1 .9-7.9A5.5 5.5 0 0 1 17.5 8 3.5 3.5 0 0 1 18 14H6Z" fill="#168653" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" />
        <path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (timing === 'Rabi') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (timing === 'Zaid') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" fill="#D9A441" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.7" />
        <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="3" stroke="currentColor" strokeWidth="1.7" />
      <path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
};
