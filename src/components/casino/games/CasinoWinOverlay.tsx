import React, { useMemo } from 'react';

interface CasinoWinOverlayProps {
  visible: boolean;
  amount: number;
  title?: string;
  subtitle?: string;
  tier?: 'win' | 'big' | 'mega';
}

export const CasinoWinOverlay: React.FC<CasinoWinOverlayProps> = ({
  visible,
  amount,
  title,
  subtitle,
  tier = 'win',
}) => {
  const coins = useMemo(
    () =>
      Array.from({ length: tier === 'mega' ? 24 : tier === 'big' ? 18 : 12 }, (_, idx) => ({
        id: idx,
        left: `${6 + ((idx * 17) % 88)}%`,
        delay: `${(idx % 6) * 0.08}s`,
        duration: `${1.15 + (idx % 4) * 0.22}s`,
        drift: `${((idx % 5) - 2) * 26}px`,
        size: 16 + (idx % 3) * 5,
      })),
    [tier],
  );

  if (!visible || amount <= 0) return null;

  const headline =
    title ||
    (tier === 'mega' ? 'MEGA PREMIO' : tier === 'big' ? 'GRAN PREMIO' : 'PREMIO GANADO');

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden flex items-center justify-center rounded-[inherit]">
      {/* Subtle golden vignette glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(245, 196, 81, 0.20) 0%, rgba(16, 185, 129, 0.08) 45%, transparent 75%)',
        }}
      />

      {/* Spinning light rays */}
      <svg
        viewBox="0 0 300 300"
        className="absolute w-[340px] h-[340px] opacity-30"
        style={{ animation: 'casino-ray-spin 16s linear infinite' }}
      >
        <defs>
          <radialGradient id="winRayFade" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>
        </defs>
        {Array.from({ length: 12 }).map((_, i) => (
          <polygon
            key={i}
            points="150,150 138,10 162,10"
            fill="url(#winRayFade)"
            transform={`rotate(${i * 30} 150 150)`}
          />
        ))}
      </svg>

      {/* Cascading 3D metallic gold coins */}
      {coins.map((c) => (
        <div
          key={c.id}
          className="absolute top-0"
          style={
            {
              left: c.left,
              width: c.size,
              height: c.size,
              animation: `casino-coin-fall ${c.duration} ease-in ${c.delay} forwards`,
              ['--coin-drift' as string]: c.drift,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 28 28" className="w-full h-full drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]">
            <defs>
              <radialGradient id={`coinGrad-${c.id}`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </radialGradient>
            </defs>
            <circle cx="14" cy="14" r="12.5" fill={`url(#coinGrad-${c.id})`} stroke="#FDE68A" strokeWidth="1.5" />
            <circle cx="14" cy="14" r="8.5" fill="none" stroke="#FEF3C7" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2.5 2" />
            <text
              x="14"
              y="18"
              textAnchor="middle"
              fill="#78350F"
              fontSize="11"
              fontWeight="900"
              fontFamily="Inter, sans-serif"
            >
              $
            </text>
          </svg>
        </div>
      ))}

      {/* Central Casino Banner */}
      <div className="animate-casino-win-pop relative px-6 py-3.5 rounded-2xl bg-gradient-to-b from-[#1A150B]/95 via-[#120E08]/95 to-[#0A0805]/95 border-2 border-[#F5C451] shadow-[0_0_40px_rgba(245,196,81,0.45),0_18px_36px_rgba(0,0,0,0.75)] text-center overflow-hidden">
        {/* Metallic shimmer sweep */}
        <div
          className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
          style={{ animation: 'casino-shimmer 1.6s ease-in-out infinite' }}
        />
        <p className="relative text-[10px] font-black uppercase tracking-[0.26em] text-[#FDE68A]">
          {headline}
        </p>
        <p className="relative text-2xl sm:text-3xl font-black tabular-nums casino-gold-text drop-shadow-[0_2px_10px_rgba(245,196,81,0.35)] mt-0.5">
          +${amount.toFixed(2)}
        </p>
        {subtitle && (
          <p className="relative text-[10px] font-bold text-emerald-300 uppercase tracking-wider mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};
