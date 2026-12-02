import React from 'react';
import type { SportEvent } from '../../types';

interface SportArenaCanvasProps {
  sportId: SportEvent['sportId'];
  homeColor: string;
  awayColor: string;
  homeShort: string;
  awayShort: string;
}

export const SportArenaCanvas: React.FC<SportArenaCanvasProps> = ({
  sportId,
  homeColor,
  awayColor,
  homeShort,
  awayShort,
}) => {
  switch (sportId) {
    case 'basketball':
      return (
        <g>
          <defs>
            <linearGradient id="woodCourt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9A6433" />
              <stop offset="50%" stopColor="#B07741" />
              <stop offset="100%" stopColor="#7C4D25" />
            </linearGradient>
            <pattern id="woodPlanks" width="40" height="12" patternUnits="userSpaceOnUse">
              <rect width="40" height="12" fill="none" stroke="#5E3818" strokeOpacity="0.22" strokeWidth="0.8" />
            </pattern>
          </defs>
          {/* Arena Apron */}
          <rect x="0" y="0" width="400" height="225" fill="#181C24" />
          {/* Hardwood Floor */}
          <rect x="14" y="14" width="372" height="197" rx="4" fill="url(#woodCourt)" />
          <rect x="14" y="14" width="372" height="197" rx="4" fill="url(#woodPlanks)" />

          {/* Painted Keys */}
          <rect x="14" y="76" width="66" height="73" fill={homeColor} fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="1.6" />
          <rect x="320" y="76" width="66" height="73" fill={awayColor} fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="1.6" />

          {/* Court Outer Border & Halfcourt */}
          <rect x="14" y="14" width="372" height="197" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="2" />
          <line x1="200" y1="14" x2="200" y2="211" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.8" />
          <circle cx="200" cy="112.5" r="27" fill="#0F1115" fillOpacity="0.35" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="200" cy="112.5" r="9" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" />

          {/* Free Throw Circles */}
          <circle cx="80" cy="112.5" r="22" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.5" />
          <circle cx="320" cy="112.5" r="22" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.5" />

          {/* 3-Point Arcs */}
          <path d="M 14 32 L 54 32 A 84 84 0 0 1 54 193 L 14 193" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.8" />
          <path d="M 386 32 L 346 32 A 84 84 0 0 0 346 193 L 386 193" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.8" />

          {/* Hoops & Backboards */}
          <line x1="24" y1="98" x2="24" y2="127" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="31" cy="112.5" r="5" fill="none" stroke="#FF6D00" strokeWidth="2.2" />
          <line x1="376" y1="98" x2="376" y2="127" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="369" cy="112.5" r="5" fill="none" stroke="#FF6D00" strokeWidth="2.2" />
        </g>
      );

    case 'nfl':
      return (
        <g>
          <defs>
            <linearGradient id="nflTurf" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#144526" />
              <stop offset="100%" stopColor="#0D311A" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="400" height="225" fill="#0B1911" />
          <rect x="10" y="12" width="380" height="201" fill="url(#nflTurf)" />

          {/* End Zones with Team Colors */}
          <rect x="10" y="12" width="42" height="201" fill={homeColor} fillOpacity="0.55" />
          <rect x="348" y="12" width="42" height="201" fill={awayColor} fillOpacity="0.55" />

          {/* End Zone Team Names */}
          <text
            x="31"
            y="112.5"
            fill="#FFFFFF"
            fillOpacity="0.85"
            fontSize="16"
            fontWeight="900"
            textAnchor="middle"
            dominantBaseline="middle"
            transform="rotate(-90 31 112.5)"
            letterSpacing="4"
          >
            {homeShort}
          </text>
          <text
            x="369"
            y="112.5"
            fill="#FFFFFF"
            fillOpacity="0.85"
            fontSize="16"
            fontWeight="900"
            textAnchor="middle"
            dominantBaseline="middle"
            transform="rotate(90 369 112.5)"
            letterSpacing="4"
          >
            {awayShort}
          </text>

          {/* Yard Lines every 10 yards */}
          {[52, 81.6, 111.2, 140.8, 170.4, 200, 229.6, 259.2, 288.8, 318.4, 348].map((x, idx) => {
            const labels = ['', '10', '20', '30', '40', '50', '40', '30', '20', '10', ''];
            return (
              <g key={x}>
                <line
                  x1={x}
                  y1="12"
                  x2={x}
                  y2="213"
                  stroke="#FFFFFF"
                  strokeOpacity={idx === 5 ? 0.9 : 0.45}
                  strokeWidth={idx === 0 || idx === 5 || idx === 10 ? 2 : 1.1}
                />
                {labels[idx] && (
                  <>
                    <text x={x} y="32" fill="#FFFFFF" fillOpacity="0.65" fontSize="9" fontWeight="800" textAnchor="middle">
                      {labels[idx]}
                    </text>
                    <text x={x} y="201" fill="#FFFFFF" fillOpacity="0.65" fontSize="9" fontWeight="800" textAnchor="middle">
                      {labels[idx]}
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* Hash Marks */}
          <line x1="52" y1="88" x2="348" y2="88" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 7" />
          <line x1="52" y1="137" x2="348" y2="137" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 7" />

          {/* Outer Frame */}
          <rect x="10" y="12" width="380" height="201" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="2" />

          {/* Yellow Field Goal Posts */}
          <line x1="12" y1="96" x2="12" y2="129" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="388" y1="96" x2="388" y2="129" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case 'baseball':
      return (
        <g>
          <defs>
            <radialGradient id="outfieldGrad" cx="50%" cy="85%" r="85%">
              <stop offset="0%" stopColor="#165C32" />
              <stop offset="100%" stopColor="#0A2B18" />
            </radialGradient>
            <radialGradient id="dirtGrad" cx="50%" cy="55%" r="55%">
              <stop offset="0%" stopColor="#B67442" />
              <stop offset="100%" stopColor="#854E27" />
            </radialGradient>
          </defs>

          {/* Stadium Background & Outfield Wall */}
          <rect x="0" y="0" width="400" height="225" fill="#0A1711" />
          <path d="M 200 212 L 42 82 A 205 180 0 0 1 358 82 Z" fill="url(#outfieldGrad)" stroke="#00E676" strokeOpacity="0.45" strokeWidth="2.5" />

          {/* Outfield Mowing Arcs */}
          <path d="M 92 123 A 135 120 0 0 1 308 123" fill="none" stroke="#00E676" strokeOpacity="0.16" strokeWidth="18" />

          {/* Infield Dirt Arc */}
          <path d="M 200 212 L 118 144 A 96 86 0 0 1 282 144 Z" fill="url(#dirtGrad)" />

          {/* Inner Grass Diamond */}
          <polygon points="200,196 144,148 200,104 256,148" fill="#176136" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" />

          {/* Foul Lines */}
          <line x1="200" y1="204" x2="42" y2="82" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.8" />
          <line x1="200" y1="204" x2="358" y2="82" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.8" />

          {/* Pitcher's Mound */}
          <circle cx="200" cy="152" r="11" fill="#A06235" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1" />
          <rect x="195" y="151" width="10" height="2.5" fill="#FFFFFF" rx="1" />

          {/* Bases (Home, 1st, 2nd, 3rd) */}
          <polygon points="200,206 195,201 195,197 205,197 205,201" fill="#FFFFFF" />
          <rect x="252" y="144" width="8" height="8" fill="#FFFFFF" transform="rotate(45 256 148)" />
          <rect x="196" y="100" width="8" height="8" fill="#FFFFFF" transform="rotate(45 200 104)" />
          <rect x="140" y="144" width="8" height="8" fill="#FFFFFF" transform="rotate(45 144 148)" />
        </g>
      );

    case 'tennis':
      return (
        <g>
          {/* Outer Court Apron */}
          <rect x="0" y="0" width="400" height="225" fill="#12304F" />
          {/* Playing Surface (Grand Slam Blue) */}
          <rect x="26" y="22" width="348" height="181" fill="#1D5AA6" stroke="#FFFFFF" strokeWidth="2" />

          {/* Doubles Sidelines */}
          <line x1="26" y1="45" x2="374" y2="45" stroke="#FFFFFF" strokeWidth="1.6" />
          <line x1="26" y1="180" x2="374" y2="180" stroke="#FFFFFF" strokeWidth="1.6" />

          {/* Service Lines */}
          <line x1="112" y1="45" x2="112" y2="180" stroke="#FFFFFF" strokeWidth="1.6" />
          <line x1="288" y1="45" x2="288" y2="180" stroke="#FFFFFF" strokeWidth="1.6" />
          {/* Center Service Line */}
          <line x1="112" y1="112.5" x2="288" y2="112.5" stroke="#FFFFFF" strokeWidth="1.6" />

          {/* Baseline Center Marks */}
          <line x1="26" y1="112.5" x2="36" y2="112.5" stroke="#FFFFFF" strokeWidth="1.8" />
          <line x1="364" y1="112.5" x2="374" y2="112.5" stroke="#FFFFFF" strokeWidth="1.8" />

          {/* Central Net with Posts */}
          <line x1="200" y1="14" x2="200" y2="211" stroke="#E2E8F0" strokeWidth="3.5" strokeDasharray="3 2" />
          <circle cx="200" cy="14" r="3.5" fill="#F8FAFC" />
          <circle cx="200" cy="211" r="3.5" fill="#F8FAFC" />
        </g>
      );

    case 'mma':
      return (
        <g>
          <defs>
            <radialGradient id="octagonCanvas" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#262C38" />
              <stop offset="100%" stopColor="#131720" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="400" height="225" fill="#0B0E14" />
          {/* Outer Cage Glow */}
          <polygon
            points="146,16 254,16 320,66 320,159 254,209 146,209 80,159 80,66"
            fill="url(#octagonCanvas)"
            stroke="#64748B"
            strokeWidth="4"
          />
          {/* Inner Warning Track */}
          <polygon
            points="154,30 246,30 304,74 304,151 246,195 154,195 96,151 96,74"
            fill="none"
            stroke="#EF4444"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeDasharray="8 6"
          />
          {/* Red & Blue Corner Accents */}
          <line x1="80" y1="66" x2="80" y2="159" stroke={homeColor} strokeWidth="5" />
          <line x1="320" y1="66" x2="320" y2="159" stroke={awayColor} strokeWidth="5" />
          {/* Center Octagon Emblem */}
          <circle cx="200" cy="112.5" r="34" fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="2" />
          <text x="200" y="116" fill="#FFFFFF" fillOpacity="0.2" fontSize="14" fontWeight="900" textAnchor="middle" letterSpacing="3">
            OCTAGON
          </text>
        </g>
      );

    case 'boxing':
      return (
        <g>
          <rect x="0" y="0" width="400" height="225" fill="#0A0D14" />
          {/* Ring Apron */}
          <rect x="78" y="14" width="244" height="197" rx="8" fill="#182238" stroke="#334155" strokeWidth="2" />
          {/* Canvas */}
          <rect x="96" y="28" width="208" height="169" rx="4" fill="#1E3A6E" stroke="#E2E8F0" strokeWidth="2.5" />
          {/* Ropes */}
          <rect x="103" y="35" width="194" height="155" fill="none" stroke="#EF4444" strokeOpacity="0.65" strokeWidth="1.6" />
          <rect x="108" y="40" width="184" height="145" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
          {/* Corner Posts */}
          <circle cx="96" cy="28" r="7" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle cx="304" cy="197" r="7" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle cx="304" cy="28" r="6" fill="#F8FAFC" />
          <circle cx="96" cy="197" r="6" fill="#F8FAFC" />
          {/* Center Ring Circle */}
          <circle cx="200" cy="112.5" r="30" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
          <text x="200" y="116" fill="#FFFFFF" fillOpacity="0.22" fontSize="12" fontWeight="900" textAnchor="middle" letterSpacing="3">
            RING
          </text>
        </g>
      );

    case 'esports':
      return (
        <g>
          <defs>
            <pattern id="cyberGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#00E676" strokeOpacity="0.12" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="400" height="225" fill="#0B0F17" />
          <rect x="0" y="0" width="400" height="225" fill="url(#cyberGrid)" />
          {/* Tactical Lanes */}
          <rect x="24" y="24" width="352" height="177" rx="10" fill="none" stroke="#26C6DA" strokeOpacity="0.45" strokeWidth="2" />
          {/* Site A & Site B */}
          <rect x="44" y="40" width="76" height="58" rx="6" fill="#00E676" fillOpacity="0.12" stroke="#00E676" strokeWidth="1.6" strokeDasharray="5 3" />
          <text x="82" y="73" fill="#00E676" fontSize="13" fontWeight="900" textAnchor="middle">SITE A</text>

          <rect x="280" y="126" width="76" height="58" rx="6" fill="#F43F5E" fillOpacity="0.12" stroke="#F43F5E" strokeWidth="1.6" strokeDasharray="5 3" />
          <text x="318" y="159" fill="#F43F5E" fontSize="13" fontWeight="900" textAnchor="middle">SITE B</text>

          {/* Mid Control */}
          <polygon points="200,72 242,112.5 200,153 158,112.5" fill="#38BDF8" fillOpacity="0.1" stroke="#38BDF8" strokeWidth="1.5" />
          <text x="200" y="116" fill="#38BDF8" fontSize="11" fontWeight="800" textAnchor="middle">MID</text>
        </g>
      );

    case 'football':
    default:
      return (
        <g>
          <defs>
            <linearGradient id="soccerGrass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#123D26" />
              <stop offset="100%" stopColor="#0A2717" />
            </linearGradient>
            <pattern id="grassStripes" width="48" height="225" patternUnits="userSpaceOnUse">
              <rect x="0" y="0" width="24" height="225" fill="#00E676" fillOpacity="0.06" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="400" height="225" fill="#081C11" />
          <rect x="12" y="10" width="376" height="205" fill="url(#soccerGrass)" />
          <rect x="12" y="10" width="376" height="205" fill="url(#grassStripes)" />

          {/* Outer Pitch Lines */}
          <rect x="12" y="10" width="376" height="205" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.8" />
          {/* Halfway Line & Center Circle */}
          <line x1="200" y1="10" x2="200" y2="215" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />
          <circle cx="200" cy="112.5" r="29" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />
          <circle cx="200" cy="112.5" r="2.6" fill="#FFFFFF" />

          {/* Left Penalty Area & Arc */}
          <rect x="12" y="50" width="58" height="125" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />
          <rect x="12" y="81" width="22" height="63" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />
          <circle cx="52" cy="112.5" r="2" fill="#FFFFFF" />
          <path d="M 70 88 A 28 28 0 0 1 70 137" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />

          {/* Right Penalty Area & Arc */}
          <rect x="330" y="50" width="58" height="125" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />
          <rect x="366" y="81" width="22" height="63" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />
          <circle cx="348" cy="112.5" r="2" fill="#FFFFFF" />
          <path d="M 330 88 A 28 28 0 0 0 330 137" fill="none" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />

          {/* Corner Arcs */}
          <path d="M 12 18 A 8 8 0 0 0 20 10" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />
          <path d="M 12 207 A 8 8 0 0 1 20 215" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />
          <path d="M 380 10 A 8 8 0 0 0 388 18" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />
          <path d="M 380 215 A 8 8 0 0 1 388 207" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />

          {/* Goals with Net Mesh */}
          <rect x="3" y="92" width="9" height="41" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="388" y="92" width="9" height="41" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeWidth="1.8" />
        </g>
      );
  }
};
