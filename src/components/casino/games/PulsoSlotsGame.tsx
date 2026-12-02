import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Zap } from 'lucide-react';
import { secureInt } from '../../../services/slotsService';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

interface SlotSymbol {
  id: string;
  icon: string;
  label: string;
  weight: number;
  payout3: number;
  payout4: number;
  payout5: number;
  isWild?: boolean;
  isScatter?: boolean;
}

const SYMBOLS: SlotSymbol[] = [
  { id: 'seven', icon: '7️⃣', label: 'Triple 7', weight: 6, payout3: 5, payout4: 20, payout5: 80 },
  { id: 'crown', icon: '👑', label: 'Corona VIP', weight: 9, payout3: 3, payout4: 12, payout5: 40 },
  { id: 'bell', icon: '🔔', label: 'Campana', weight: 14, payout3: 1.5, payout4: 5, payout5: 18 },
  { id: 'cherry', icon: '🍒', label: 'Cerezas', weight: 18, payout3: 1, payout4: 3, payout5: 10 },
  { id: 'lemon', icon: '🍋', label: 'Limón', weight: 20, payout3: 0.8, payout4: 2.2, payout5: 7 },
  { id: 'club', icon: '🍀', label: 'Trébol', weight: 22, payout3: 0.6, payout4: 1.8, payout5: 5 },
  { id: 'wild', icon: '💎', label: 'WILD', weight: 6, payout3: 10, payout4: 35, payout5: 150, isWild: true },
  { id: 'scatter', icon: '⚡', label: 'SCATTER', weight: 5, payout3: 2, payout4: 8, payout5: 25, isScatter: true },
];

const TOTAL_WEIGHT = SYMBOLS.reduce((acc, s) => acc + s.weight, 0);

// 10 classic 5x3 paylines (row indices 0..2 for reels 0..4)
const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [0, 1, 1, 1, 0],
];

const CHIPS = [1, 5, 10, 25, 50, 100];

function pickSymbol(): SlotSymbol {
  let roll = secureInt(1, TOTAL_WEIGHT);
  for (const sym of SYMBOLS) {
    roll -= sym.weight;
    if (roll <= 0) return sym;
  }
  return SYMBOLS[0];
}

function generateGrid(): SlotSymbol[][] {
  // 3 rows x 5 cols
  return Array.from({ length: 3 }, () => Array.from({ length: 5 }, () => pickSymbol()));
}

export const PulsoSlotsGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [grid, setGrid] = useState<SlotSymbol[][]>(() => generateGrid());
  const [spinning, setSpinning] = useState(false);
  const [freeSpins, setFreeSpins] = useState(0);
  const [lastWin, setLastWin] = useState(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [bannerText, setBannerText] = useState<string>('10 Líneas · 💎 Comodín · 3+ ⚡ = 8 Giros Gratis (2x)');

  const handleSpin = () => {
    if (spinning) return;
    const isFree = freeSpins > 0;

    if (!isFree) {
      if (bet < 1) return;
      if (availableBalance < bet) {
        onInsufficientBalance();
        return;
      }
      if (!onDebit(bet, 'Giro Pulso 777 Neon')) return;
    } else {
      setFreeSpins((prev) => Math.max(0, prev - 1));
    }

    setSpinning(true);
    setLastWin(0);
    setWinningCells(new Set());

    window.setTimeout(() => {
      const nextGrid = generateGrid();
      setGrid(nextGrid);

      const multFactor = isFree ? 2 : 1;
      let totalMult = 0;
      const winKeys = new Set<string>();
      let linesHit = 0;

      // Evaluate 10 paylines left-to-right
      PAYLINES.forEach((line) => {
        const lineSyms = line.map((row, col) => nextGrid[row][col]);
        const baseSym = lineSyms.find((s) => !s.isWild && !s.isScatter) || lineSyms[0];
        if (baseSym.isScatter) return;

        let matchCount = 0;
        for (let col = 0; col < 5; col++) {
          const cur = lineSyms[col];
          if (cur.id === baseSym.id || cur.isWild) {
            matchCount += 1;
          } else {
            break;
          }
        }

        if (matchCount >= 3) {
          linesHit += 1;
          const pay =
            matchCount === 5
              ? baseSym.payout5
              : matchCount === 4
              ? baseSym.payout4
              : baseSym.payout3;
          totalMult += pay;
          for (let col = 0; col < matchCount; col++) {
            winKeys.add(`${line[col]}_${col}`);
          }
        }
      });

      // Evaluate Scatters anywhere
      let scatters = 0;
      nextGrid.forEach((row, r) =>
        row.forEach((sym, c) => {
          if (sym.isScatter) {
            scatters += 1;
            winKeys.add(`${r}_${c}`);
          }
        })
      );

      let awardedFreeSpins = 0;
      if (scatters >= 3) {
        awardedFreeSpins = 8;
        totalMult += scatters >= 5 ? 25 : scatters === 4 ? 8 : 2;
        setFreeSpins((prev) => prev + awardedFreeSpins);
      }

      const payout = Number((bet * totalMult * multFactor).toFixed(2));
      setWinningCells(winKeys);
      setLastWin(payout);

      if (payout > 0) {
        onCredit(payout, isFree ? 'Pulso 777 Neon (Giro Gratis 2x)' : 'Pulso 777 Neon');
      }

      if (awardedFreeSpins > 0) {
        setBannerText(`⚡ ¡${scatters} SCATTERS! +8 Giros Gratis (2x) y ${formatCurrency(payout)}`);
      } else if (payout > 0) {
        setBannerText(
          `¡Ganaste ${formatCurrency(payout)} en ${linesHit} ${linesHit === 1 ? 'línea' : 'líneas'}${isFree ? ' (2x Free Spin)' : ''}!`
        );
      } else {
        setBannerText(isFree ? 'Giro Gratis completado · ¡Sigue girando!' : 'Sin combinación · Intenta de nuevo');
      }

      setSpinning(false);
    }, 520);
  };

  return (
    <div className="space-y-4">
      {/* Slot Machine Frame */}
      <div className="rounded-3xl border border-fuchsia-500/35 bg-gradient-to-b from-[#1E1030] via-[#130D21] to-[#0D0F15] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/40 px-2.5 py-1 text-[11px] font-black text-fuchsia-300">
              PULSO 777 NEON · 10 LÍNEAS
            </span>
            {freeSpins > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFB300]/20 border border-[#FFB300]/45 px-2.5 py-1 text-[11px] font-black text-[#FFB300] animate-pulse">
                <Zap className="h-3.5 w-3.5" /> {freeSpins} Giros Gratis (2x)
              </span>
            )}
          </div>
          <span className="font-mono text-xs font-bold text-[#00E676]">
            Saldo: {formatCurrency(availableBalance)}
          </span>
        </div>

        {/* 5x3 Reels */}
        <div className="rounded-2xl border border-white/10 bg-[#090B10] p-2.5 sm:p-4 grid grid-cols-5 gap-2 sm:gap-3">
          {Array.from({ length: 5 }).map((_, col) => (
            <div key={col} className="space-y-2 sm:space-y-3">
              {[0, 1, 2].map((row) => {
                const sym = grid[row][col];
                const isWinner = !spinning && winningCells.has(`${row}_${col}`);
                return (
                  <motion.div
                    key={`${row}_${col}_${spinning ? 'spin' : sym.id}`}
                    animate={
                      spinning
                        ? { y: [-8, 8, -4], opacity: 0.65 }
                        : isWinner
                        ? { scale: [1, 1.08, 1] }
                        : { y: 0, opacity: 1 }
                    }
                    transition={{ duration: spinning ? 0.16 : 0.45, repeat: spinning ? Infinity : 0 }}
                    className={cn(
                      'aspect-square rounded-xl border flex flex-col items-center justify-center select-none transition-all',
                      isWinner
                        ? 'border-[#00E676] bg-[#00E676]/20 shadow-[0_0_20px_rgba(0,230,118,0.35)]'
                        : sym.isWild
                        ? 'border-sky-400/35 bg-sky-500/10'
                        : sym.isScatter
                        ? 'border-[#FFB300]/35 bg-[#FFB300]/10'
                        : 'border-[#222836] bg-[#141822]'
                    )}
                  >
                    <span className="text-2xl sm:text-4xl leading-none">{sym.icon}</span>
                    {(sym.isWild || sym.isScatter) && (
                      <span
                        className={cn(
                          'mt-1 text-[8px] sm:text-[9px] font-black tracking-wider',
                          sym.isWild ? 'text-sky-300' : 'text-[#FFB300]'
                        )}
                      >
                        {sym.label}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Status Banner */}
        <div
          className={cn(
            'rounded-xl border px-4 py-2.5 text-center text-xs sm:text-sm font-extrabold',
            lastWin > 0
              ? 'border-[#00E676]/45 bg-[#00E676]/15 text-[#00E676]'
              : 'border-[#252B37] bg-[#14171D] text-[#CBD3E1]'
          )}
        >
          {bannerText}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#252C38] bg-[#14171D] p-3.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-[#8C95A6] mr-1">Apuesta:</span>
          {CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              disabled={spinning || freeSpins > 0}
              onClick={() => setBet(c)}
              className={cn(
                'rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer disabled:opacity-40',
                bet === c
                  ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                  : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1] hover:text-white'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={spinning}
          onClick={handleSpin}
          className="ml-auto inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E676] to-[#22F08C] px-7 py-3 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {spinning
            ? 'Girando...'
            : freeSpins > 0
            ? `Giro Gratis 2x (${freeSpins})`
            : `Girar (${formatCurrency(bet)})`}
        </button>
      </div>
    </div>
  );
};
