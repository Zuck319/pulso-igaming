import React from 'react';
import { motion } from 'framer-motion';
import { Flame, Play, Sparkles, Users } from 'lucide-react';
import type { CasinoGame } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface SlotCardProps {
  game: CasinoGame;
  onPlay: (game: CasinoGame, mode: 'real' | 'demo') => void;
}

export const SlotCard: React.FC<SlotCardProps> = ({ game, onPlay }) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      className="group relative flex flex-col rounded-2xl border border-[#242A36] bg-[#181B20] overflow-hidden hover:border-[#00E676]/55 hover:shadow-[0_14px_34px_rgba(0,0,0,0.48)] transition-all"
    >
      {/* Pure In-House Original Artwork */}
      <div
        className="relative aspect-[4/3] w-full overflow-hidden p-4 flex flex-col justify-between"
        style={{
          background: `linear-gradient(135deg, ${game.gradient[0]} 0%, ${game.gradient[1]} 55%, ${game.gradient[2]} 100%)`,
        }}
      >
        {/* Top Badges */}
        <div className="relative z-10 flex items-center justify-between gap-1.5">
          <span className="rounded-md bg-black/55 backdrop-blur-md border border-white/15 px-2 py-0.5 text-[10px] font-black text-white">
            PULSO ORIGINAL
          </span>
          <div className="flex items-center gap-1">
            {game.isHot && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-[#FF4D5E] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow">
                <Flame className="h-2.5 w-2.5" /> HOT
              </span>
            )}
            {game.isNew && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-[#00E676] px-1.5 py-0.5 text-[9px] font-extrabold text-[#08120C]">
                <Sparkles className="h-2.5 w-2.5" /> NUEVO
              </span>
            )}
          </div>
        </div>

        {/* Center Symbols Showcase */}
        <div className="relative z-10 flex items-center justify-center gap-2 my-auto py-2">
          {game.symbols.slice(0, 3).map((sym, idx) => (
            <span
              key={idx}
              className={`drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-110 ${
                idx === 1 ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl opacity-90'
              }`}
            >
              {sym}
            </span>
          ))}
        </div>

        {/* Bottom RTP + Max Win */}
        <div className="relative z-10 flex items-center justify-between text-[10px] font-mono font-bold text-white/95">
          <span className="rounded bg-black/45 px-1.5 py-0.5">RTP {game.rtp}%</span>
          <span className="rounded bg-black/45 px-1.5 py-0.5 text-[#FFB300]">
            Máx {game.maxWin}
          </span>
        </div>

        {/* Hover Quick-Play Overlay */}
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#0B0E14]/82 opacity-0 group-hover:opacity-100 backdrop-blur-[2px] transition-opacity p-4">
          <button
            type="button"
            onClick={() => onPlay(game, 'real')}
            className="w-full max-w-[180px] flex items-center justify-center gap-1.5 rounded-xl bg-[#00E676] py-2.5 text-xs font-black text-[#08120C] shadow-[0_6px_20px_rgba(0,230,118,0.35)] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Jugar Dinero Real
          </button>
          <button
            type="button"
            onClick={() => onPlay(game, 'demo')}
            className="w-full max-w-[180px] rounded-xl border border-white/25 bg-white/10 py-2 text-[11px] font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            Práctica Gratis
          </button>
        </div>
      </div>

      {/* Card Footer */}
      <div className="p-3.5 flex flex-col justify-between flex-1 gap-2">
        <div>
          <h3 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
            {game.title}
          </h3>
          <p className="text-[11px] text-[#8C95A6] truncate mt-0.5">{game.themeTag}</p>
        </div>

        <div className="flex items-center justify-between text-[10px] text-[#7D8597] pt-2 border-t border-[#222733]">
          <span>Desde {formatCurrency(game.minBet)}</span>
          <span className="inline-flex items-center gap-1 text-[#00E676] font-semibold">
            <Users className="h-3 w-3" /> {game.playersOnline}
          </span>
        </div>
      </div>
    </motion.div>
  );
};
