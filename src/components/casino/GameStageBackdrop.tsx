import React from 'react';
import type { CasinoEngineType } from '../../types';

interface GameStageBackdropProps {
  engineType: CasinoEngineType;
}

export const GameStageBackdrop: React.FC<GameStageBackdropProps> = ({ engineType }) => {
  switch (engineType) {
    case 'poker':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#115E43_0%,#082F22_55%,#04140E_100%)]" />
          {/* Poker Table Oval Rail */}
          <div className="absolute inset-3 sm:inset-5 rounded-[48px] border-[6px] border-[#4A2511]/80 shadow-[inset_0_0_40px_rgba(0,0,0,0.65),0_0_0_1px_rgba(212,168,83,0.25)]" />
          <div className="absolute inset-5 sm:inset-7 rounded-[40px] border border-dashed border-[#D4A853]/20" />
          {/* Overhead Spotlight */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,235,180,0.12)_0%,transparent_70%)] blur-2xl" />
        </div>
      );

    case 'blackjack':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,#0F5438_0%,#07281B_60%,#04120C_100%)]" />
          {/* Classic Blackjack Semicircular Arc */}
          <div className="absolute -top-44 left-1/2 -translate-x-1/2 h-[380px] w-[720px] rounded-full border-b-2 border-[#D4A853]/25 shadow-[0_6px_30px_rgba(212,168,83,0.08)]" />
          <div className="absolute inset-3 rounded-2xl border border-[#D4A853]/15" />
        </div>
      );

    case 'baccarat':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#5E1428_0%,#2A0812_60%,#110307_100%)]" />
          {/* VIP Burgundy Table Trim */}
          <div className="absolute inset-3 sm:inset-5 rounded-3xl border border-[#D4A853]/30 shadow-[inset_0_0_50px_rgba(0,0,0,0.6)]" />
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 h-56 w-[480px] rounded-full bg-[radial-gradient(circle,rgba(212,168,83,0.14)_0%,transparent_70%)] blur-2xl" />
        </div>
      );

    case 'roulette':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_45%_45%,#104230_0%,#1E0E0B_68%,#0B0605_100%)]" />
          {/* Mahogany & Brass Rim */}
          <div className="absolute inset-3 rounded-2xl border-2 border-[#7C3F1D]/55 shadow-[inset_0_0_45px_rgba(0,0,0,0.7),0_0_0_1px_rgba(245,158,11,0.2)]" />
          <div className="absolute top-1/2 left-1/4 -translate-y-1/2 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.12)_0%,transparent_70%)] blur-2xl" />
        </div>
      );

    case 'slots':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#2E104D_0%,#140824_58%,#080410_100%)]" />
          {/* Vegas Neon Cabinet Side Light Strips */}
          <div className="absolute inset-y-4 left-2 w-1.5 rounded-full bg-gradient-to-b from-[#EC4899] via-[#F59E0B] to-[#EC4899] opacity-55 blur-[1px] shadow-[0_0_18px_#EC4899]" />
          <div className="absolute inset-y-4 right-2 w-1.5 rounded-full bg-gradient-to-b from-[#EC4899] via-[#F59E0B] to-[#EC4899] opacity-55 blur-[1px] shadow-[0_0_18px_#EC4899]" />
          {/* Marquee Top Glow */}
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 h-48 w-[520px] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.2)_0%,rgba(245,158,11,0.1)_45%,transparent_75%)] blur-2xl" />
        </div>
      );

    case 'crash':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_25%,#0D1F3A_0%,#070D1A_55%,#04060C_100%)]" />
          {/* Subtle Cosmic Grid */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(255,255,255,0.65) 1px, transparent 1px)',
              backgroundSize: '34px 34px',
            }}
          />
          <div className="absolute -bottom-20 left-1/4 h-64 w-96 rounded-full bg-[radial-gradient(circle,rgba(0,230,118,0.12)_0%,transparent_70%)] blur-3xl" />
        </div>
      );

    case 'plinko':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,#141A3A_0%,#0A0D1E_60%,#050710_100%)]" />
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(0,230,118,0.6) 1.2px, transparent 1.2px)',
              backgroundSize: '26px 26px',
            }}
          />
        </div>
      );

    case 'mines':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#151A36_0%,#0B0D1C_60%,#05060D_100%)]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(0,230,118,0.1)_0%,transparent_70%)] blur-3xl" />
        </div>
      );

    case 'chicken':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#111622_0%,#171C28_50%,#0C0F17_100%)]" />
          {/* Subtle Asphalt Lane Lines */}
          <div className="absolute inset-y-0 left-1/3 w-px border-l border-dashed border-[#FBBF24]/15" />
          <div className="absolute inset-y-0 left-2/3 w-px border-l border-dashed border-[#FBBF24]/15" />
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 h-48 w-96 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.1)_0%,transparent_70%)] blur-2xl" />
        </div>
      );

    case 'balloon':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#3D1025_0%,#180915_60%,#09050B_100%)]" />
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 h-60 w-[440px] rounded-full bg-[radial-gradient(circle,rgba(244,63,94,0.15)_0%,transparent_70%)] blur-2xl" />
        </div>
      );

    case 'dice':
    default:
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#0D233A_0%,#071220_60%,#040912_100%)]" />
          <div className="absolute inset-3 rounded-2xl border border-[#00E676]/15" />
        </div>
      );
  }
};
