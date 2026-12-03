import React from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import type { CasinoGame } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { GameCoverArt } from './GameCoverArt';

interface SlotCardProps {
  game: CasinoGame;
  onPlay: (game: CasinoGame, mode: 'real' | 'demo') => void;
}

export const SlotCard: React.FC<SlotCardProps> = ({ game, onPlay }) => {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col rounded-2xl border border-white/[0.07] bg-[#14171D] overflow-hidden hover:border-[#00E676]/45 transition-all"
    >
      {/* Bespoke Illustrated Game Cover */}
      <div
        onClick={() => onPlay(game, 'real')}
        className="relative aspect-[16/10] w-full overflow-hidden cursor-pointer bg-[#0D1017]"
      >
        <div className="h-full w-full transition-transform duration-300 group-hover:scale-105">
          <GameCoverArt engineType={game.engineType} />
        </div>

        {/* Subtle bottom scrim for legibility */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#14171D] via-[#14171D]/40 to-transparent" />

        {/* Minimal RTP Pill */}
        <span className="absolute top-2.5 right-2.5 rounded-md bg-black/60 backdrop-blur-md border border-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-white/90">
          RTP {game.rtp}%
        </span>

        {/* Clean Hover Overlay */}
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#0B0E14]/78 opacity-0 group-hover:opacity-100 backdrop-blur-[2px] transition-opacity p-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay(game, 'real');
            }}
            className="w-full max-w-[170px] flex items-center justify-center gap-1.5 rounded-xl bg-[#00E676] py-2.5 text-xs font-black text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Jugar Ahora
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay(game, 'demo');
            }}
            className="w-full max-w-[170px] rounded-xl border border-white/20 bg-white/10 py-1.5 text-[11px] font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            Práctica Gratis
          </button>
        </div>
      </div>

      {/* Clean Minimalist Card Footer */}
      <div className="px-4 py-3.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
            {game.title}
          </h3>
          <p className="text-[11px] text-[#7D8597] truncate mt-0.5">{game.themeTag}</p>
        </div>
        <span className="shrink-0 font-mono text-[10px] font-bold text-[#9BA3B4] bg-[#0F1115] border border-white/[0.06] rounded-lg px-2 py-1">
          {formatCurrency(game.minBet)}+
        </span>
      </div>
    </motion.div>
  );
};
