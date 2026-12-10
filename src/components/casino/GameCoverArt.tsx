import React from 'react';
import type { CasinoEngineType } from '../../types';

interface GameCoverArtProps {
  engineType: CasinoEngineType;
}

export const GameCoverArt: React.FC<GameCoverArtProps> = ({ engineType }) => {
  switch (engineType) {
    case 'roulette':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <defs>
            <radialGradient id="cvRoulBg" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#3F1616" />
              <stop offset="100%" stopColor="#120B0D" />
            </radialGradient>
          </defs>
          <rect width="280" height="180" fill="url(#cvRoulBg)" />
          <g transform="translate(140, 90)">
            <g className="anim-roulette-wheel">
              <circle r="66" fill="#4B2010" stroke="#F59E0B" strokeWidth="3" />
              <circle r="54" fill="#111827" stroke="#D97706" strokeWidth="1.5" />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, i) => (
                <path
                  key={deg}
                  d="M 0 -53 A 53 53 0 0 1 26.5 -45.9 L 15 -26 A 30 30 0 0 0 0 -30 Z"
                  fill={i === 0 ? '#059669' : i % 2 === 0 ? '#C81E1E' : '#111827'}
                  stroke="#D97706"
                  strokeWidth="0.8"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle r="30" fill="#171C26" stroke="#F59E0B" strokeWidth="2" />
              <line x1="-22" y1="0" x2="22" y2="0" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="0" y1="-22" x2="0" y2="22" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
              <circle r="10" fill="#F59E0B" />
            </g>
            {/* Ivory Ball */}
            <g className="anim-roulette-ball">
              <circle cx="34" cy="-31" r="5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
            </g>
          </g>
        </svg>
      );

    case 'slots':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <defs>
            <linearGradient id="cvSlotBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#26103D" />
              <stop offset="100%" stopColor="#120B1C" />
            </linearGradient>
          </defs>
          <rect width="280" height="180" fill="url(#cvSlotBg)" />
          {/* Machine Frame */}
          <rect x="44" y="34" width="192" height="112" rx="16" fill="#0B0D14" stroke="#E879F9" strokeWidth="2.5" />
          {/* 3 Reels */}
          {[58, 114, 170].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="48" width="48" height="84" rx="10" fill="#171A26" stroke="rgba(255,255,255,0.1)" />
              <text
                x={x + 24}
                y="102"
                textAnchor="middle"
                fill={idx === 1 ? '#FFB300' : '#F472B6'}
                fontSize="38"
                fontWeight="900"
                fontFamily="monospace"
                className={`anim-slot-reel-${idx + 1}`}
              >
                7
              </text>
            </g>
          ))}
          {/* Glowing Win Line */}
          <line x1="48" y1="90" x2="232" y2="90" stroke="#00E676" strokeWidth="2.5" strokeDasharray="6 4" opacity="0.85" />
          {/* Top Lightning Badge */}
          <rect x="108" y="20" width="64" height="22" rx="11" fill="#FFB300" />
          <text x="140" y="35" textAnchor="middle" fill="#08120C" fontSize="11" fontWeight="900">777 NEON</text>
        </svg>
      );

    case 'chicken':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <rect width="280" height="180" fill="#171C24" />
          {/* Grass Strip Left */}
          <rect x="0" y="0" width="52" height="180" fill="#0F5132" />
          <rect x="52" y="0" width="5" height="180" fill="#CBD5E1" />
          {/* Dashed Yellow Road Lines */}
          {[115, 175, 235].map((x) => (
            <line key={x} x1={x} y1="10" x2={x} y2="170" stroke="#FBBF24" strokeWidth="2.5" strokeDasharray="12 10" opacity="0.55" />
          ))}
          {/* Sleek Top-Down Red Sports Car */}
          <g transform="translate(184, 34)" className="anim-chicken-car">
            <polygon points="8,62 2,78 18,78 14,62" fill="rgba(254,240,138,0.35)" />
            <polygon points="28,62 24,78 40,78 34,62" fill="rgba(254,240,138,0.35)" />
            <rect x="6" y="4" width="30" height="60" rx="8" fill="#EF4444" stroke="rgba(255,255,255,0.25)" />
            <rect x="10" y="18" width="22" height="26" rx="4" fill="#0F172A" opacity="0.85" />
            <rect x="9" y="59" width="7" height="3" fill="#FEF08A" />
            <rect x="26" y="59" width="7" height="3" fill="#FEF08A" />
          </g>
          {/* Cute White Chicken Hopping */}
          <g transform="translate(76, 72)" className="anim-chicken-hop">
            <ellipse cx="22" cy="40" rx="14" ry="4" fill="rgba(0,0,0,0.45)" />
            <ellipse cx="22" cy="24" rx="15" ry="13" fill="#FFFFFF" />
            <path d="M18 8 C18 3, 24 3, 24 8 C27 5, 31 8, 28 13 L18 13 Z" fill="#EF4444" />
            <circle cx="28" cy="19" r="2.5" fill="#0F172A" />
            <polygon points="35,20 44,23 35,26" fill="#F59E0B" />
          </g>
          {/* Multiplier Coin on Road */}
          <circle cx="145" cy="118" r="16" fill="#FFB300" opacity="0.2" stroke="#FFB300" strokeWidth="1.5" />
          <text x="145" y="122" textAnchor="middle" fill="#FFE082" fontSize="10" fontWeight="900" fontFamily="monospace">2.8x</text>
        </svg>
      );

    case 'plinko':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <rect width="280" height="180" fill="#0E131F" />
          {/* Peg Pyramid */}
          {[0, 1, 2, 3, 4].map((r) =>
            Array.from({ length: r + 3 }).map((_, c) => {
              const spacing = 26;
              const startX = 140 - ((r + 2) * spacing) / 2;
              return (
                <circle
                  key={`${r}_${c}`}
                  cx={startX + c * spacing}
                  cy={32 + r * 24}
                  r="3.2"
                  fill="#CBD5E1"
                  opacity="0.8"
                />
              );
            })
          )}
          {/* Glowing Orb Trail */}
          <circle cx="136" cy="52" r="4" fill="#00E676" opacity="0.25" />
          <circle cx="148" cy="76" r="5" fill="#00E676" opacity="0.5" />
          <g className="anim-plinko-orb">
            <circle cx="162" cy="100" r="10" fill="rgba(0,230,118,0.28)" />
            <circle cx="162" cy="100" r="6" fill="#00E676" stroke="#FFFFFF" strokeWidth="1.2" />
          </g>
          {/* Buckets */}
          {[
            { x: 54, label: '130x', fill: '#FF4D5E' },
            { x: 96, label: '9x', fill: '#FFB300' },
            { x: 138, label: '1x', fill: '#00E676' },
            { x: 180, label: '9x', fill: '#FFB300' },
            { x: 222, label: '130x', fill: '#FF4D5E' },
          ].map((b) => (
            <g key={b.x}>
              <rect x={b.x - 18} y="144" width="36" height="20" rx="5" fill={b.fill} />
              <text x={b.x} y="158" textAnchor="middle" fill="#08120C" fontSize="9.5" fontWeight="900" fontFamily="monospace">
                {b.label}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'blackjack':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <defs>
            <radialGradient id="cvBjBg" cx="50%" cy="40%" r="65%">
              <stop offset="0%" stopColor="#0E4A32" />
              <stop offset="100%" stopColor="#071E15" />
            </radialGradient>
          </defs>
          <rect width="280" height="180" fill="url(#cvBjBg)" />
          {/* Card 1: Ace of Spades */}
          <g transform="translate(88, 34) rotate(-10)" className="anim-bj-card-1">
            <rect width="64" height="92" rx="9" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <text x="10" y="22" fill="#0F172A" fontSize="16" fontWeight="900">A</text>
            <text x="32" y="60" textAnchor="middle" fill="#0F172A" fontSize="34">♠</text>
          </g>
          {/* Card 2: King of Hearts */}
          <g transform="translate(132, 42) rotate(10)" className="anim-bj-card-2">
            <rect width="64" height="92" rx="9" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <text x="10" y="22" fill="#DC2626" fontSize="16" fontWeight="900">K</text>
            <text x="32" y="60" textAnchor="middle" fill="#DC2626" fontSize="34">♥</text>
          </g>
          {/* Golden 21 Chip */}
          <circle cx="210" cy="128" r="22" fill="#FFB300" stroke="#FEF08A" strokeWidth="2.5" strokeDasharray="6 3" />
          <text x="210" y="134" textAnchor="middle" fill="#08120C" fontSize="16" fontWeight="900" fontFamily="monospace">21</text>
        </svg>
      );

    case 'poker':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <defs>
            <radialGradient id="cvPkBg" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#124E3B" />
              <stop offset="100%" stopColor="#081C18" />
            </radialGradient>
          </defs>
          <rect width="280" height="180" fill="url(#cvPkBg)" />
          {/* Oval Table Rail */}
          <ellipse cx="140" cy="92" rx="118" ry="66" fill="none" stroke="#B45309" strokeWidth="4" opacity="0.55" />
          {/* 3 Mini Community Flop Cards */}
          {[96, 126, 156].map((x, idx) => (
            <g key={x} transform={`translate(${x}, 36)`}>
              <rect width="26" height="36" rx="4" fill="#F8FAFC" />
              <text x="13" y="24" textAnchor="middle" fill={idx === 1 ? '#DC2626' : '#0F172A'} fontSize="13" fontWeight="900">
                {idx === 0 ? 'K♠' : idx === 1 ? 'Q♥' : 'J♠'}
              </text>
            </g>
          ))}
          {/* 2 Hero Pocket Aces */}
          <g transform="translate(96, 86) rotate(-8)" className="anim-poker-hero-1">
            <rect width="46" height="64" rx="7" fill="#FFFFFF" stroke="#FFB300" strokeWidth="2" />
            <text x="23" y="42" textAnchor="middle" fill="#0F172A" fontSize="22" fontWeight="900">A♠</text>
          </g>
          <g transform="translate(138, 86) rotate(8)" className="anim-poker-hero-2">
            <rect width="46" height="64" rx="7" fill="#FFFFFF" stroke="#FFB300" strokeWidth="2" />
            <text x="23" y="42" textAnchor="middle" fill="#DC2626" fontSize="22" fontWeight="900">A♥</text>
          </g>
        </svg>
      );

    case 'baccarat':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <defs>
            <radialGradient id="cvBacBg" cx="50%" cy="40%" r="65%">
              <stop offset="0%" stopColor="#581224" />
              <stop offset="100%" stopColor="#16080D" />
            </radialGradient>
          </defs>
          <rect width="280" height="180" fill="url(#cvBacBg)" />
          {/* Player Side Card */}
          <g transform="translate(56, 46) rotate(-6)" className="anim-bac-left">
            <rect width="58" height="82" rx="8" fill="#FFFFFF" />
            <text x="29" y="52" textAnchor="middle" fill="#0F172A" fontSize="28" fontWeight="900">9♣</text>
          </g>
          <text x="140" y="94" textAnchor="middle" fill="#FFB300" fontSize="16" fontWeight="900">VS</text>
          {/* Banker Side Card */}
          <g transform="translate(166, 46) rotate(6)" className="anim-bac-right">
            <rect width="58" height="82" rx="8" fill="#FFFFFF" />
            <text x="29" y="52" textAnchor="middle" fill="#DC2626" fontSize="28" fontWeight="900">8♦</text>
          </g>
          <text x="140" y="154" textAnchor="middle" fill="#FDE68A" fontSize="11" fontWeight="800" letterSpacing="2">
            PUNTO · BANCA
          </text>
        </svg>
      );

    case 'balloon':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <defs>
            <radialGradient id="cvBalBg" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#3B0D20" />
              <stop offset="100%" stopColor="#100B12" />
            </radialGradient>
            <radialGradient id="cvBal" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="55%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#881337" />
            </radialGradient>
          </defs>
          <rect width="280" height="180" fill="url(#cvBalBg)" />
          <g className="anim-balloon-float">
            <ellipse cx="132" cy="76" rx="44" ry="52" fill="url(#cvBal)" />
            <ellipse cx="114" cy="56" rx="10" ry="20" fill="rgba(255,255,255,0.28)" transform="rotate(-18 114 56)" />
            <polygon points="127,128 137,128 132,136" fill="#E11D48" />
            <text x="132" y="83" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900" fontFamily="monospace">
              8.4x
            </text>
          </g>
          <path d="M132 136 Q152 156 188 152" fill="none" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
          {/* Mini Air Pump */}
          <rect x="188" y="114" width="22" height="44" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <rect x="182" y="100" width="34" height="7" rx="3.5" fill="#FFB300" />
          <rect x="196" y="107" width="6" height="9" fill="#CBD5E1" />
        </svg>
      );

    case 'crash':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <rect width="280" height="180" fill="#0C1320" />
          <path d="M26 146 Q140 138 228 42 L228 146 Z" fill="rgba(0,230,118,0.16)" />
          <path d="M26 146 Q140 138 228 42" fill="none" stroke="#00E676" strokeWidth="4" strokeLinecap="round" />
          {/* Rocket */}
          <g transform="translate(228, 42) rotate(42)" className="anim-crash-rocket">
            <polygon points="-4,10 0,24 4,10" fill="#FFB300" />
            <path d="M0 -14 C6 -6 6 5 4 10 L-4 10 C-6 5 -6 -6 0 -14 Z" fill="#FFFFFF" />
            <circle cx="0" cy="-2" r="2.5" fill="#00E676" />
          </g>
          <text x="115" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="28" fontWeight="900" fontFamily="monospace">
            4.82x
          </text>
        </svg>
      );

    case 'mines':
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <rect width="280" height="180" fill="#121426" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const x = 80 + c * 42;
              const y = 30 + r * 42;
              const isDiamond = (r === 0 && c === 1) || (r === 1 && c === 0) || (r === 2 && c === 2);
              const isBomb = r === 1 && c === 2;
              return (
                <g key={`${r}_${c}`}>
                  <rect
                    x={x}
                    y={y}
                    width="36"
                    height="36"
                    rx="8"
                    fill={isDiamond ? 'rgba(0,230,118,0.2)' : isBomb ? 'rgba(255,77,94,0.25)' : '#1E2336'}
                    stroke={isDiamond ? '#00E676' : isBomb ? '#FF4D5E' : '#2E3650'}
                    strokeWidth="1.6"
                  />
                  {isDiamond && (
                    <polygon
                      points={`${x + 18},${y + 8} ${x + 28},${y + 16} ${x + 18},${y + 28} ${x + 8},${y + 16}`}
                      fill="#00E676"
                      className="anim-mines-gem"
                    />
                  )}
                  {isBomb && (
                    <circle cx={x + 18} cy={y + 19} r="8" fill="#FF4D5E" />
                  )}
                </g>
              );
            })
          )}
        </svg>
      );

    case 'dice':
    default:
      return (
        <svg viewBox="0 0 280 180" className="w-full h-full">
          <rect width="280" height="180" fill="#0B1929" />
          {/* Die 1 */}
          <g transform="translate(78, 38) rotate(-10)" className="anim-dice-1">
            <rect width="58" height="58" rx="12" fill="#FFFFFF" />
            {[
              [16, 16], [42, 16], [16, 29], [42, 29], [16, 42], [42, 42],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="4.5" fill="#0F172A" />
            ))}
          </g>
          {/* Die 2 */}
          <g transform="translate(148, 44) rotate(12)" className="anim-dice-2">
            <rect width="58" height="58" rx="12" fill="#00E676" />
            {[
              [16, 16], [42, 16], [29, 29], [16, 42], [42, 42],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="4.5" fill="#08120C" />
            ))}
          </g>
          {/* Over/Under Bar */}
          <rect x="44" y="132" width="90" height="10" rx="5" fill="#FF4D5E" />
          <rect x="134" y="132" width="102" height="10" rx="5" fill="#00E676" />
          <circle cx="134" cy="137" r="7" fill="#FFFFFF" />
        </svg>
      );
  }
};
