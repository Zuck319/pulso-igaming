import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { calculateMinesMultiplier, secureInt } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import { CasinoWinOverlay } from './CasinoWinOverlay';
import type { InHouseGameProps } from './types';

type MinesPhase = 'idle' | 'playing' | 'busted' | 'cashed_out';
const CHIPS = [1, 5, 10, 25, 50, 100];

const FacetedDiamondSVG: React.FC<{ dimmed?: boolean }> = ({ dimmed }) => (
  <svg
    viewBox="0 0 64 64"
    className={cn(
      'w-9 h-9 sm:w-11 sm:h-11 drop-shadow-[0_0_12px_rgba(16,185,129,0.75)]',
      dimmed && 'opacity-45'
    )}
  >
    <defs>
      <linearGradient id="gemTop" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#A7F3D0" />
        <stop offset="50%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
      <linearGradient id="gemSide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#065F46" />
      </linearGradient>
    </defs>
    <polygon points="18,12 46,12 58,26 32,56 6,26" fill="url(#gemTop)" stroke="#A7F3D0" strokeWidth="1.5" />
    <polygon points="18,12 32,26 6,26" fill="#6EE7B7" opacity="0.65" />
    <polygon points="46,12 58,26 32,26" fill="#059669" opacity="0.7" />
    <polygon points="18,12 46,12 32,26" fill="#D1FAE5" opacity="0.8" />
    <polygon points="6,26 32,26 32,56" fill="url(#gemSide)" opacity="0.9" />
    <polygon points="58,26 32,26 32,56" fill="#047857" opacity="0.85" />
    <circle cx="24" cy="18" r="2.2" fill="#FFFFFF" />
  </svg>
);

const GlossyBombSVG: React.FC<{ exploded?: boolean }> = ({ exploded }) => (
  <svg
    viewBox="0 0 64 64"
    className={cn(
      'w-9 h-9 sm:w-11 sm:h-11',
      exploded
        ? 'drop-shadow-[0_0_18px_rgba(239,68,68,0.95)]'
        : 'drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)] opacity-65'
    )}
  >
    <defs>
      <radialGradient id="bombBody" cx="35%" cy="32%" r="65%">
        <stop offset="0%" stopColor="#475569" />
        <stop offset="45%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#020617" />
      </radialGradient>
    </defs>
    <path d="M35 17 Q42 8 50 11" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
    <circle cx="51" cy="11" r="4.5" fill="#FDE047" />
    <circle cx="51" cy="11" r="2.2" fill="#EF4444" />
    <rect x="27" y="15" width="10" height="6" rx="2" fill="#64748B" />
    <circle cx="32" cy="38" r="19" fill="url(#bombBody)" stroke={exploded ? '#EF4444' : '#334155'} strokeWidth="2" />
    <ellipse cx="25" cy="31" rx="4.5" ry="7" fill="rgba(255,255,255,0.22)" transform="rotate(-25 25 31)" />
    {exploded && (
      <path d="M25 31 L39 45 M39 31 L25 45" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
    )}
  </svg>
);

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
  const [shakeKey, setShakeKey] = useState<number>(0);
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
      setShakeKey((k) => k + 1);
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
      <div className="lg:col-span-4 rounded-2xl border border-white/[0.07] bg-[#11141A] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Apuesta (MXN)
          </span>
          <span className="font-mono text-xs text-[#10B981] font-semibold">
            Disp: {formatCurrency(availableBalance)}
          </span>
        </div>

        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-[#6B7280]">
            $
          </span>
          <input
            type="number"
            min={1}
            disabled={phase === 'playing'}
            value={bet || ''}
            onChange={(e) => setBet(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-white/[0.08] bg-[#0A0C10] pl-7 pr-14 py-2.5 font-mono text-base font-bold text-white focus:border-white/[0.2] focus:outline-none disabled:opacity-50"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-[#6B7280]">
            MXN
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={phase === 'playing'}
              onClick={() => {
                casinoSounds.chip();
                setBet(c);
              }}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40',
                bet === c
                  ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                  : 'border-white/[0.06] bg-[#161A22] text-[#CBD5E1]'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#9CA3AF]">Minas</span>
            <span className="font-mono font-bold text-[#D4A853]">
              {minesCount} bombas · {25 - minesCount} gemas
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={24}
            disabled={phase === 'playing'}
            value={minesCount}
            onChange={(e) => setMinesCount(Number(e.target.value))}
            className="w-full accent-[#D4A853] cursor-pointer disabled:opacity-40"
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
                    ? 'border-[#D4A853] bg-[#D4A853]/15 text-[#D4A853]'
                    : 'border-white/[0.06] bg-[#0A0C10] text-[#9CA3AF]'
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {phase === 'playing' && (
          <div className="rounded-xl border border-white/[0.07] bg-[#0A0C10] p-3 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-[10px] text-[#6B7280] block">Multiplicador</span>
              <span className="font-mono text-base font-black text-[#10B981]">
                {currentMultiplier.toFixed(2)}x
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-[#6B7280] block">Siguiente Gema</span>
              <span className="font-mono text-base font-black text-[#D4A853]">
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
            className="w-full rounded-xl bg-[#D4A853] py-3 text-sm font-bold text-[#0A0C10] hover:brightness-110 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {safeFound === 0
              ? 'Destapa al menos 1 casilla'
              : `Retirar ${formatCurrency(activeBet * currentMultiplier)} (${currentMultiplier.toFixed(2)}x)`}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStart}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#10B981] py-3 text-sm font-bold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Jugar Minas ({formatCurrency(bet)})
          </button>
        )}
      </div>

      <motion.div
        key={shakeKey}
        animate={shakeKey > 0 ? { x: [-8, 8, -5, 5, -2, 2, 0] } : undefined}
        transition={{ duration: 0.35 }}
        className="lg:col-span-8 relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[radial-gradient(ellipse_at_top,#161B29_0%,#0B0D13_75%)] p-4 sm:p-6 flex flex-col items-center justify-center gap-4"
      >
        <CasinoWinOverlay
          visible={phase === 'cashed_out' && winAmount > 0}
          amount={winAmount}
          title="DIAMANTES ASEGURADOS"
          subtitle={`Multiplicador ${currentMultiplier.toFixed(2)}x`}
          tier={currentMultiplier >= 5 ? 'big' : 'win'}
        />
        {phase === 'cashed_out' && (
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="rounded-xl border border-[#10B981]/50 bg-[#10B981]/15 px-4 py-2 text-xs sm:text-sm font-bold text-[#10B981]"
          >
            Retirado en {currentMultiplier.toFixed(2)}x · Ganaste {formatCurrency(winAmount)}
          </motion.div>
        )}
        {phase === 'busted' && (
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/15 px-4 py-2 text-xs sm:text-sm font-bold text-[#FCA5A5]"
          >
            Detonaste una mina · Intenta otra partida
          </motion.div>
        )}

        <div className="grid grid-cols-5 gap-2.5 sm:gap-3 w-full max-w-[400px] p-3 rounded-2xl bg-[#090B10] border border-white/[0.06] shadow-[inset_0_0_24px_rgba(0,0,0,0.85)]">
          {Array.from({ length: 25 }).map((_, idx) => {
            const isRevealed = revealed.has(idx);
            const isMine = mineIndices.has(idx);
            const isVisible = isRevealed || showAll;
            const isExploded = explodedIndex === idx;

            return (
              <motion.button
                key={idx}
                type="button"
                whileHover={phase === 'playing' && !isRevealed ? { y: -2, scale: 1.03 } : undefined}
                whileTap={phase === 'playing' && !isRevealed ? { y: 2, scale: 0.94 } : undefined}
                disabled={phase !== 'playing' || isRevealed}
                onClick={() => handleTileClick(idx)}
                className={cn(
                  'relative aspect-square rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:cursor-default overflow-hidden',
                  !isVisible
                    ? 'border-[#2D3548] bg-gradient-to-b from-[#252C3D] to-[#171B26] shadow-[0_5px_0_#0D1017,inset_0_1px_0_rgba(255,255,255,0.14)] hover:from-[#2D364B] hover:border-[#10B981]/50'
                    : isMine
                    ? isExploded
                      ? 'border-[#EF4444] bg-gradient-to-b from-[#45131B] to-[#23090D] shadow-[inset_0_0_20px_rgba(239,68,68,0.55)]'
                      : 'border-[#EF4444]/25 bg-[#171216]'
                    : isRevealed
                    ? 'border-[#10B981] bg-gradient-to-b from-[#0E3629] to-[#081E17] shadow-[inset_0_0_18px_rgba(16,185,129,0.35)]'
                    : 'border-white/[0.05] bg-[#101618]'
                )}
              >
                {!isVisible && (
                  <div className="h-2.5 w-2.5 rounded-full bg-white/[0.06] shadow-inner" />
                )}
                {isVisible && (
                  <motion.div
                    initial={{ scale: 0.3, rotate: isMine ? -25 : 20, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  >
                    {isMine ? (
                      <GlossyBombSVG exploded={isExploded} />
                    ) : (
                      <FacetedDiamondSVG dimmed={!isRevealed} />
                    )}
                  </motion.div>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
