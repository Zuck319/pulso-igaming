import React from 'react';
import { Play } from 'lucide-react';
import type { CasinoGame } from '../../types';
import { GameCoverArt } from './GameCoverArt';

interface SlotCardProps {
  game: CasinoGame;
  onPlay: (game: CasinoGame, mode: 'real' | 'demo') => void;
}

export const SlotCard: React.FC<SlotCardProps> = ({ game, onPlay }) => {
  return (
    <div className="group flex flex-col rounded-xl border border-white/[0.06] bg-[#11141A] overflow-hidden hover:border-white/[0.15] transition-colors">
      {/* Clean Illustrated Cover */}
      <div
        onClick={() => onPlay(game, 'real')}
        className="relative aspect-[16/10] w-full overflow-hidden cursor-pointer bg-[#0D1016]"
      >
        <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]">
          <GameCoverArt engineType={game.engineType} />
        </div>

        {/* Subtle Hover Action */}
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#0A0C10]/75 opacity-0 group-hover:opacity-100 backdrop-blur-[2px] transition-opacity p-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay(game, 'real');
            }}
            className="w-full max-w-[160px] flex items-center justify-center gap-1.5 rounded-lg bg-[#10B981] py-2 text-xs font-semibold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer"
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
            className="w-full max-w-[160px] rounded-lg border border-white/15 bg-white/[0.06] py-1.5 text-[11px] font-medium text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
          >
            Práctica gratis
          </button>
        </div>
      </div>

      {/* Minimalist Info Footer */}
      <div className="px-4 py-3.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold text-white truncate">
            {game.title}
          </h3>
          <p className="text-[11px] text-[#6B7280] truncate mt-0.5">{game.themeTag}</p>
        </div>
        <span className="shrink-0 font-mono text-[10px] text-[#9CA3AF]">
          {game.rtp}%
        </span>
      </div>
    </div>
  );
};
