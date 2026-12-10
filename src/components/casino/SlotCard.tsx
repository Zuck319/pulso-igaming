import React from 'react';
import { Flame, Play, Sparkles } from 'lucide-react';
import type { CasinoGame } from '../../types';
import { GameCoverArt } from './GameCoverArt';

interface SlotCardProps {
  game: CasinoGame;
  onPlay: (game: CasinoGame, mode: 'real' | 'demo') => void;
}

export const SlotCard: React.FC<SlotCardProps> = ({ game, onPlay }) => {
  return (
    <div className="group flex flex-col rounded-2xl border border-purple-400/20 bg-gradient-to-b from-[#1A0D29] via-[#0E142C] to-[#1A0915] overflow-hidden hover:border-[#D4A853]/65 hover:shadow-[0_14px_36px_rgba(168,85,247,0.22)] transition-all duration-300">
      {/* Illustrated Cover */}
      <div
        onClick={() => onPlay(game, 'real')}
        className="relative aspect-[16/10] w-full overflow-hidden cursor-pointer bg-[#0B0E14]"
      >
        <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]">
          <GameCoverArt engineType={game.engineType} />
        </div>

        {/* Status Badges */}
        <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
          {game.isHot && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#D4A853]/40 bg-[#0A0C10]/80 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F0C975]">
              <Flame className="h-3 w-3 text-[#F59E0B]" />
              Hot
            </span>
          )}
          {game.isNew && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#10B981]/40 bg-[#0A0C10]/80 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
              <Sparkles className="h-3 w-3" />
              Nuevo
            </span>
          )}
        </div>

        {/* Hover Action Bar (bottom-anchored so hover animation remains visible) */}
        <div className="absolute inset-0 z-10 flex items-end justify-center bg-gradient-to-t from-[#080A0F]/95 via-[#080A0F]/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-3">
          <div className="flex w-full items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlay(game, 'real');
              }}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4A853] to-[#E6C06E] py-2 text-xs font-bold text-[#0A0C10] shadow-[0_4px_18px_rgba(212,168,83,0.4)] hover:brightness-110 transition-all cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Jugar
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlay(game, 'demo');
              }}
              className="flex-1 rounded-xl border border-white/20 bg-[#0E121A]/85 backdrop-blur-md py-2 text-[11px] font-semibold text-white hover:bg-white/[0.16] transition-colors cursor-pointer"
            >
              Práctica
            </button>
          </div>
        </div>
      </div>

      {/* Luxury Info Footer */}
      <div className="px-4 py-3.5 flex items-center justify-between gap-2 border-t border-white/[0.04]">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-white truncate group-hover:text-[#F0C975] transition-colors">
            {game.title}
          </h3>
          <p className="text-[11px] text-[#6B7280] truncate mt-0.5">{game.themeTag}</p>
        </div>
        <span className="shrink-0 rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#D4A853]">
          RTP {game.rtp}%
        </span>
      </div>
    </div>
  );
};
