import React from 'react';

const AURA_THEMES = [
  'bg-soft-aura-sky',
  'bg-soft-aura-rose',
  'bg-soft-aura-mint',
  'bg-soft-aura-lavender',
  'bg-soft-aura-peach',
  'bg-soft-aura-aqua',
  'bg-soft-aura-coral',
  'bg-soft-aura-indigo',
  'bg-soft-aura-teal',
  'bg-soft-aura-amber',
] as const;

interface AmbientBackdropProps {
  pageNum: number;
}

export const AmbientBackdrop: React.FC<AmbientBackdropProps> = ({ pageNum }) => {
  const themeClass = AURA_THEMES[Math.max(0, pageNum - 1) % AURA_THEMES.length];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#f5f6f8]">
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${themeClass}`}
      />
      <div className="bg-soft-grid absolute inset-0" />
    </div>
  );
};
