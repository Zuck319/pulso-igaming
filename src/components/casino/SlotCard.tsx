import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Play, Sparkles, Users } from 'lucide-react';
import type { CasinoGame } from '../../types';
import { formatCompactNumber, formatCurrency } from '../../utils/formatters';

interface SlotCardProps {
  game: CasinoGame;
  onPlay: (game: CasinoGame, mode: 'real' | 'demo') => void;
}

export const SlotCard: React.FC<SlotCardProps> = ({ game, onPlay }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showOfficialImg = Boolean(game.coverImage && !imgFailed);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22 }}
      onClick={() => onPlay(game, game.demoLaunchUrl ? 'demo' : 'real')}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#242934] bg-[#181B20] hover:border-[#FFB300]/50 hover:shadow-[0_12px_32px_rgba(0,0,0,0.5)] transition-all cursor-pointer"
    >
      {/* Visual Artwork Cover */}
      <div
        className="relative aspect-[4/3] w-full overflow-hidden p-3 flex flex-col justify-between"
        style={{
          background: `linear-gradient(135deg, ${game.gradient[0]} 0%, ${game.gradient[1]} 55%, ${game.gradient[2]} 100%)`,
        }}
      >
        {/* Official Provider Artwork Image */}
        {showOfficialImg && (
          <>
            <img
              src={game.coverImage}
              alt={game.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/45" />
          </>
        )}

        {/* Fallback Decorative Glow & Symbols when no external image */}
        {!showOfficialImg && (
          <>
            <div
              className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full blur-2xl opacity-50 group-hover:scale-125 transition-transform duration-500"
              style={{ backgroundColor: game.accentColor }}
            />
          </>
        )}

        {/* Top Badges */}
        <div className="relative z-10 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 flex-wrap">
            {game.demoLaunchUrl && (
              <span className="inline-flex items-center rounded-md bg-[#00E676] px-1.5 py-0.5 text-[9px] font-black text-[#08120C] shadow">
                API OFICIAL
              </span>
            )}
            {game.isHot && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-black/65 backdrop-blur-md px-1.5 py-0.5 text-[10px] font-extrabold text-[#FFB300] border border-[#FFB300]/30">
                <Flame className="h-3 w-3 fill-[#FFB300]" /> HOT
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 rounded-md bg-black/65 backdrop-blur-md px-1.5 py-0.5 text-[10px] font-mono font-semibold text-white/90 shrink-0">
            <Users className="h-2.5 w-2.5 text-[#00E676]" />
            {formatCompactNumber(game.playersOnline)}
          </span>
        </div>

        {/* Center Hero Symbols (only if no official cover image) */}
        {!showOfficialImg && (
          <div className="relative z-10 flex items-center justify-center gap-2 my-auto py-2">
            <span className="text-3xl opacity-75 -rotate-12 group-hover:-rotate-6 transition-transform duration-300">
              {game.symbols[1]}
            </span>
            <span className="text-5xl drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)] group-hover:scale-110 transition-transform duration-300">
              {game.symbols[0]}
            </span>
            <span className="text-3xl opacity-75 rotate-12 group-hover:rotate-6 transition-transform duration-300">
              {game.symbols[2]}
            </span>
          </div>
        )}

        {/* Bottom Tag / Jackpot */}
        <div className="relative z-10 flex items-center justify-between gap-1 mt-auto">
          {game.jackpotAmount ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#FFB300] to-[#FFD54F] px-2 py-0.5 font-mono text-[10px] font-black text-[#08120C] shadow">
              <Sparkles className="h-3 w-3" />
              {formatCurrency(game.jackpotAmount)}
            </span>
          ) : (
            <span className="rounded-md bg-black/65 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold text-white/95 truncate">
              {game.themeTag}
            </span>
          )}
          <span className="rounded-md bg-black/65 backdrop-blur-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#00E676] shrink-0">
            {game.maxWin}
          </span>
        </div>

        {/* Hover Action Overlay */}
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#0F1115]/82 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay(game, 'demo');
            }}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#00E676] py-2.5 text-xs font-extrabold text-[#08120C] shadow-[0_0_20px_rgba(0,230,118,0.4)] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {game.demoLaunchUrl ? 'Jugar Slot Oficial' : 'Modo Demo'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay(game, 'real');
            }}
            className="w-full rounded-xl border border-[#FFB300]/50 bg-[#FFB300]/15 py-2 text-xs font-bold text-[#FFD54F] hover:bg-[#FFB300]/25 transition-colors cursor-pointer"
          >
            Dinero Real (Saldo)
          </button>
        </div>
      </div>

      {/* Card Footer */}
      <div className="p-3 flex flex-col gap-1">
        <h3 className="text-sm font-bold text-white truncate group-hover:text-[#FFB300] transition-colors">
          {game.title}
        </h3>
        <div className="flex items-center justify-between text-[11px] text-[#7D8597]">
          <span className="font-medium truncate">{game.provider}</span>
          <span className="font-mono text-[10px] text-[#9BA3B4] shrink-0">RTP {game.rtp}%</span>
        </div>
      </div>
    </motion.div>
  );
};
