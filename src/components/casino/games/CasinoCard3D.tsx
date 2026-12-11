import React from 'react';

export type CardSuit = 'spades' | 'hearts' | 'diamonds' | 'clubs' | '♠' | '♥' | '♦' | '♣';

interface CasinoCard3DProps {
  rank: string;
  suit: CardSuit;
  hidden?: boolean;
  highlight?: boolean;
  dimmed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  delayMs?: number;
  backTheme?: 'crimson' | 'navy';
}

function normalizeSuit(suit: CardSuit): 'spades' | 'hearts' | 'diamonds' | 'clubs' {
  if (suit === '♠' || suit === 'spades') return 'spades';
  if (suit === '♥' || suit === 'hearts') return 'hearts';
  if (suit === '♦' || suit === 'diamonds') return 'diamonds';
  return 'clubs';
}

export const SuitIconSVG: React.FC<{
  suit: CardSuit;
  className?: string;
}> = ({ suit, className = 'w-4 h-4' }) => {
  const s = normalizeSuit(suit);
  const color = s === 'hearts' || s === 'diamonds' ? '#C81E2B' : '#111827';

  if (s === 'hearts') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    );
  }
  if (s === 'diamonds') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
        <path d="M12 2L20.5 12L12 22L3.5 12L12 2Z" />
      </svg>
    );
  }
  if (s === 'spades') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
        <path d="M12 2C9 6.2 4 9.6 4 13.7C4 16.5 6.2 18.5 8.7 18.5C10.1 18.5 11.2 17.8 11.8 16.9L11.2 21H12.8L12.2 16.9C12.8 17.8 13.9 18.5 15.3 18.5C17.8 18.5 20 16.5 20 13.7C20 9.6 15 6.2 12 2Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
      <circle cx="12" cy="7.5" r="4.2" />
      <circle cx="7.4" cy="13.2" r="4.1" />
      <circle cx="16.6" cy="13.2" r="4.1" />
      <path d="M10.4 15.2L9.5 21H14.5L13.6 15.2H10.4Z" />
    </svg>
  );
};

export const CasinoCard3D: React.FC<CasinoCard3DProps> = ({
  rank,
  suit,
  hidden = false,
  highlight = false,
  dimmed = false,
  size = 'md',
  delayMs = 0,
  backTheme = 'navy',
}) => {
  const s = normalizeSuit(suit);
  const isRed = s === 'hearts' || s === 'diamonds';
  const isRoyal = rank === 'A' || rank === 'K' || rank === 'Q' || rank === 'J';

  const dims =
    size === 'sm'
      ? 'w-[54px] h-[78px] rounded-lg'
      : size === 'lg'
        ? 'w-[80px] h-[114px] rounded-xl'
        : 'w-[68px] h-[98px] rounded-xl';

  const rankTextSize =
    size === 'sm' ? 'text-[12px]' : size === 'lg' ? 'text-[17px]' : 'text-[15px]';
  const cornerSuitSize =
    size === 'sm' ? 'w-2.5 h-2.5' : size === 'lg' ? 'w-3.5 h-3.5' : 'w-3 h-3';
  const centerSuitSize =
    size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';

  const backBg =
    backTheme === 'crimson'
      ? 'from-[#7A1224] via-[#4D0B17] to-[#2B060D]'
      : 'from-[#16284C] via-[#0F1B36] to-[#081024]';

  return (
    <div
      className={`animate-casino-deal shrink-0 select-none ${dims}`}
      style={{
        perspective: '900px',
        animationDelay: `${delayMs}ms`,
        opacity: dimmed ? 0.55 : 1,
      }}
    >
      <div
        className="relative w-full h-full transition-transform duration-500 ease-out"
        style={{
          transformStyle: 'preserve-3d',
          transform: hidden ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* FRONT FACE */}
        <div
          className={`absolute inset-0 rounded-[inherit] overflow-hidden flex flex-col justify-between p-1.5 border ${
            highlight
              ? 'border-[#F5C451] ring-2 ring-[#F5C451]/70 shadow-[0_0_24px_rgba(245,196,81,0.45),0_10px_20px_rgba(0,0,0,0.55)]'
              : 'border-[#D6CFC2] shadow-[0_10px_22px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.95)]'
          }`}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            background: 'linear-gradient(155deg, #FFFFFF 0%, #FAF7F0 58%, #ECE6D9 100%)',
          }}
        >
          {/* Subtle inner casino frame */}
          <div
            className={`absolute inset-[3px] rounded-[calc(inherit-2px)] pointer-events-none border ${
              isRoyal ? 'border-[#D4A853]/35' : 'border-black/[0.04]'
            }`}
          />
          {/* Glossy card sheen */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 42%)',
            }}
          />

          {/* Top-left index */}
          <div
            className={`relative z-10 flex flex-col items-center leading-none w-fit ${
              isRed ? 'text-[#C81E2B]' : 'text-[#111827]'
            }`}
          >
            <span className={`font-black tracking-tighter ${rankTextSize}`}>{rank}</span>
            <SuitIconSVG suit={suit} className={`${cornerSuitSize} mt-0.5`} />
          </div>

          {/* Center emblem */}
          <div className="relative z-10 flex items-center justify-center">
            {isRoyal && (
              <div className="absolute w-10 h-10 rounded-full bg-gradient-to-br from-[#F5C451]/20 to-transparent border border-[#D4A853]/30" />
            )}
            <SuitIconSVG suit={suit} className={`${centerSuitSize} drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)]`} />
          </div>

          {/* Bottom-right mirrored index */}
          <div
            className={`relative z-10 flex flex-col items-center leading-none w-fit self-end rotate-180 ${
              isRed ? 'text-[#C81E2B]' : 'text-[#111827]'
            }`}
          >
            <span className={`font-black tracking-tighter ${rankTextSize}`}>{rank}</span>
            <SuitIconSVG suit={suit} className={`${cornerSuitSize} mt-0.5`} />
          </div>
        </div>

        {/* BACK FACE (Luxury Filigree Casino Back) */}
        <div
          className={`absolute inset-0 rounded-[inherit] p-[3px] bg-gradient-to-br from-[#F3E7C8] via-[#E5D3A8] to-[#C8AD72] shadow-[0_10px_22px_rgba(0,0,0,0.55)]`}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div
            className={`relative w-full h-full rounded-[calc(inherit-3px)] bg-gradient-to-br ${backBg} border border-[#E6B84D]/60 overflow-hidden flex items-center justify-center`}
          >
            {/* Geometric lattice pattern */}
            <svg
              className="absolute inset-0 w-full h-full opacity-35"
              viewBox="0 0 60 90"
              preserveAspectRatio="none"
            >
              <defs>
                <pattern id={`card-lattice-${backTheme}`} width="12" height="12" patternUnits="userSpaceOnUse">
                  <path
                    d="M6 0L12 6L6 12L0 6Z"
                    fill="none"
                    stroke="#F5C451"
                    strokeWidth="0.8"
                  />
                  <circle cx="6" cy="6" r="1.1" fill="#F5C451" />
                </pattern>
              </defs>
              <rect width="60" height="90" fill={`url(#card-lattice-${backTheme})`} />
            </svg>

            {/* Center Gold Medallion */}
            <div className="relative z-10 w-8 h-8 rounded-full bg-gradient-to-br from-[#F5C451]/30 to-[#8C5B12]/40 border border-[#F5C451]/70 flex items-center justify-center shadow-inner">
              <span className="font-casino text-[11px] font-black text-[#FDE68A] tracking-wider">
                P
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
