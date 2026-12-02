import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bomb, Diamond, Sparkles } from 'lucide-react';
import { calculateMinesMultiplier, secureInt } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

type MinesPhase = 'idle' | 'playing' | 'busted' | 'cashed_out';
const CHIPS = [1, 5, 10, 25, 50, 100];

export const MinesGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [minesCount, setMinesCount] = useState<number>(3);
  const [phase, setPhase] = useState<MinesPhase>('idle');
  const [activeBet, setActiveBet] = useState<number>(0);
  const [mineIndices, setMineIndices] = useState<Set<number>>(new Set());
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [explodedIndex, setExplodedIndex] = useState<number | null>(null);
  const [winAmount, setWinAmount] = useState<number>(0);

  const safeFound = useMemo(() => {
    let count = 0;
    revealed.forEach((idx) => {
      if (!mineIndices.has(idx)) count += 1;
    });
    return count;
  }, [revealed, mineIndices]);

  const currentMultiplier = useMemo(
    () => (safeFound > 0 ? calculateMinesMultiplier(minesCount, safeFound) : 1.0),
    [minesCount, safeFound]
  );

  const nextMultiplier = useMemo(
    () => calculateMinesMultiplier(minesCount, safeFound + 1),
    [minesCount, safeFound]
  );

  const handleStart = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, `Apuesta Minas (${minesCount} minas)`)) return;

    casinoSounds.chip();
    const mines = new Set<number>();
    while (mines.size < minesCount) {
      mines.add(secureInt(0, 24));
    }

    setMineIndices(mines);
    setRevealed(new Set());
    setExplodedIndex(null);
    setWinAmount(0);
    setActiveBet(bet);
    setPhase('playing');
  };

  const handleTileClick = (index: number) => {
    if (phase !== 'playing' || revealed.has(index)) return;

    const nextRevealed = new Set(revealed);
    nextRevealed.add(index);
    setRevealed(nextRevealed);

    if (mineIndices.has(index)) {
      casinoSounds.pop();
      setExplodedIndex(index);
      setPhase('busted');
      return;
    }

    const nextSafeCount = safeFound + 1;
    casinoSounds.tick(Math.min(12, nextSafeCount));
    const totalSafe = 25 - minesCount;
    if (nextSafeCount >= totalSafe) {
      const maxMult = calculateMinesMultiplier(minesCount, nextSafeCount);
      const payout = Number((activeBet * maxMult).toFixed(2));
      casinoSounds.bigWin();
      onCredit(payout, `Minas 5×5 (${maxMult.toFixed(2)}x)`);
      setWinAmount(payout);
      setPhase('cashed_out');
    }
  };

  const handleCashOut = () => {
    if (phase !== 'playing' || safeFound === 0) return;
    const payout = Number((activeBet * currentMultiplier).toFixed(2));
    casinoSounds.win();
    onCredit(payout, `Minas 5×5 (${currentMultiplier.toFixed(2)}x)`);
    setWinAmount(payout);
    setPhase('cashed_out');
  };

  const showAll = phase === 'busted' || phase === 'cashed_out';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Controls */}
      <div className="lg:col-span-4 rounded-2xl border border-[#252C38] bg-[#14171D] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#9BA3B4]">
            Apuesta (MXN)
          </span>
          <span className="font-mono text-xs text-[#00E676] font-bold">
            Disp: {formatCurrency(availableBalance)}
          </span>
        </div>

        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-[#7D8597]">
            $
          </span>
          <input
            type="number"
            min={1}
            disabled={phase === 'playing'}
            value={bet || ''}
            onChange={(e) => setBet(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-[#2B3240] bg-[#0F1115] pl-7 pr-14 py-2.5 font-mono text-base font-extrabold text-white focus:border-[#00E676] focus:outline-none disabled:opacity-50"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#6E7687]">
            MXN
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={phase === 'playing'}
              onClick={() => setBet(c)}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer disabled:opacity-40',
                bet === c
                  ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                  : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1] hover:text-white'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        {/* Mines selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#9BA3B4]">Número de Minas</span>
            <span className="font-mono font-extrabold text-[#FFB300]">
              {minesCount} minas · {25 - minesCount} diamantes
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={24}
            disabled={phase === 'playing'}
            value={minesCount}
            onChange={(e) => setMinesCount(Number(e.target.value))}
            className="w-full accent-[#FFB300] cursor-pointer disabled:opacity-40"
          />
          <div className="grid grid-cols-5 gap-1">
            {[1, 3, 5, 10, 15].map((m) => (
              <button
                key={m}
                type="button"
                disabled={phase === 'playing'}
                onClick={() => setMinesCount(m)}
                className={cn(
                  'rounded-md border py-1 font-mono text-[11px] font-bold cursor-pointer disabled:opacity-40',
                  minesCount === m
                    ? 'border-[#FFB300] bg-[#FFB300]/15 text-[#FFB300]'
                    : 'border-[#252B37] bg-[#0F1115] text-[#8C95A6]'
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Live Multiplier Info */}
        {phase === 'playing' && (
          <div className="rounded-xl border border-[#00E676]/25 bg-[#0F1115] p-3 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-[10px] text-[#7D8597] block">Actual</span>
              <span className="font-mono text-base font-black text-[#00E676]">
                {currentMultiplier.toFixed(2)}x
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-[#7D8597] block">Siguiente Diamante</span>
              <span className="font-mono text-base font-black text-[#FFB300]">
                {nextMultiplier.toFixed(2)}x
              </span>
            </div>
          </div>
        )}

        {phase === 'playing' ? (
          <button
            type="button"
            disabled={safeFound === 0}
            onClick={handleCashOut}
            className="w-full rounded-xl bg-[#FFB300] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(255,179,0,0.35)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {safeFound === 0
              ? 'Destapa al menos 1 casilla'
              : `Retirar ${formatCurrency(activeBet * currentMultiplier)} (${currentMultiplier.toFixed(2)}x)`}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStart}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Jugar Minas ({formatCurrency(bet)})
          </button>
        )}
      </div>

      {/* Right 5x5 Board */}
      <div className="lg:col-span-8 rounded-2xl border border-[#252C38] bg-[#0B0E14] p-4 sm:p-6 flex flex-col items-center justify-center gap-4">
        {phase === 'cashed_out' && (
          <div className="rounded-xl border border-[#00E676]/40 bg-[#00E676]/15 px-4 py-2 text-xs sm:text-sm font-black text-[#00E676]">
            ¡Retirado en {currentMultiplier.toFixed(2)}x! Ganaste {formatCurrency(winAmount)}
          </div>
        )}
        {phase === 'busted' && (
          <div className="rounded-xl border border-[#FF4D5E]/40 bg-[#FF4D5E]/15 px-4 py-2 text-xs sm:text-sm font-black text-[#FF8A95]">
            ¡BOOM! Pisaste una mina · Intenta de nuevo
          </div>
        )}

        <div className="grid grid-cols-5 gap-2 sm:gap-2.5 w-full max-w-[380px]">
          {Array.from({ length: 25 }).map((_, idx) => {
            const isRevealed = revealed.has(idx);
            const isMine = mineIndices.has(idx);
            const isVisible = isRevealed || showAll;
            const isExploded = explodedIndex === idx;

            return (
              <motion.button
                key={idx}
                type="button"
                whileHover={phase === 'playing' && !isRevealed ? { scale: 1.05 } : undefined}
                whileTap={phase === 'playing' && !isRevealed ? { scale: 0.94 } : undefined}
                disabled={phase !== 'playing' || isRevealed}
                onClick={() => handleTileClick(idx)}
                className={cn(
                  'aspect-square rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:cursor-default',
                  !isVisible
                    ? 'border-[#2B3344] bg-[#181C24] hover:border-[#00E676]/60 hover:bg-[#1E2430] shadow-[inset_0_-3px_0_rgba(0,0,0,0.45)]'
                    : isMine
                    ? isExploded
                      ? 'border-[#FF4D5E] bg-[#FF4D5E]/30 shadow-[0_0_20px_rgba(255,77,94,0.45)]'
                      : 'border-[#FF4D5E]/30 bg-[#1B1418] opacity-65'
                    : isRevealed
                    ? 'border-[#00E676] bg-[#00E676]/20 shadow-[0_0_18px_rgba(0,230,118,0.28)]'
                    : 'border-[#00E676]/20 bg-[#111918] opacity-50'
                )}
              >
                {isVisible &&
                  (isMine ? (
                    <Bomb
                      className={cn(
                        'h-6 w-6 sm:h-7 sm:w-7',
                        isExploded ? 'text-[#FF4D5E]' : 'text-[#FF8A95]'
                      )}
                    />
                  ) : (
                    <Diamond className="h-6 w-6 sm:h-7 sm:w-7 text-[#00E676]" />
                  ))}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
