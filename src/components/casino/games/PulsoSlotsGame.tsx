import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Sparkles, Zap } from 'lucide-react';
import { secureInt } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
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
  gradient: string;
  isWild?: boolean;
  isScatter?: boolean;
}

const SYMBOLS: SlotSymbol[] = [
  { id: 'seven', icon: '7️⃣', label: 'TRIPLE 7', weight: 6, payout3: 5, payout4: 20, payout5: 80, gradient: 'from-rose-600/35 to-amber-500/20' },
  { id: 'crown', icon: '👑', label: 'CORONA', weight: 9, payout3: 3, payout4: 12, payout5: 40, gradient: 'from-amber-500/30 to-yellow-500/15' },
  { id: 'bell', icon: '🔔', label: 'CAMPANA', weight: 14, payout3: 1.5, payout4: 5, payout5: 18, gradient: 'from-orange-500/25 to-amber-600/10' },
  { id: 'cherry', icon: '🍒', label: 'CEREZA', weight: 18, payout3: 1, payout4: 3, payout5: 10, gradient: 'from-pink-600/25 to-rose-700/10' },
  { id: 'lemon', icon: '🍋', label: 'LIMÓN', weight: 20, payout3: 0.8, payout4: 2.2, payout5: 7, gradient: 'from-yellow-400/20 to-lime-500/10' },
  { id: 'club', icon: '🍀', label: 'TRÉBOL', weight: 22, payout3: 0.6, payout4: 1.8, payout5: 5, gradient: 'from-emerald-500/25 to-green-700/10' },
  { id: 'wild', icon: '💎', label: 'WILD', weight: 6, payout3: 10, payout4: 35, payout5: 150, gradient: 'from-sky-400/35 via-cyan-500/25 to-indigo-600/25', isWild: true },
  { id: 'scatter', icon: '⚡', label: 'SCATTER', weight: 6, payout3: 2, payout4: 8, payout5: 25, gradient: 'from-amber-400/40 via-yellow-500/30 to-fuchsia-600/30', isScatter: true },
];

const TOTAL_WEIGHT = SYMBOLS.reduce((acc, s) => acc + s.weight, 0);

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

const LINE_COLORS = ['#00E676', '#FFB300', '#38BDF8', '#F472B6', '#A855F7'];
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
  const [reelSpinning, setReelSpinning] = useState<boolean[]>([false, false, false, false, false]);
  const [freeSpins, setFreeSpins] = useState(0);
  const [lastWin, setLastWin] = useState(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [winningLineIndices, setWinningLineIndices] = useState<number[]>([]);
  const [scatterBonusPopup, setScatterBonusPopup] = useState<number | null>(null);
  const [showPaytable, setShowPaytable] = useState(false);
  const [bannerText, setBannerText] = useState<string>(
    '10 Líneas · 💎 WILD Comodín · 3+ ⚡ SCATTER = 8 Giros Gratis (2x)'
  );

  const timersRef = useRef<number[]>([]);
  const isAnySpinning = reelSpinning.some(Boolean);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const landedScatters = (() => {
    let count = 0;
    for (let c = 0; c < 5; c++) {
      if (reelSpinning[c]) continue;
      for (let r = 0; r < 3; r++) {
        if (grid[r][c].isScatter) count += 1;
      }
    }
    return count;
  })();

  const handleSpin = () => {
    if (isAnySpinning) return;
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

    casinoSounds.chip();
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const nextGrid = generateGrid();
    setLastWin(0);
    setWinningCells(new Set());
    setWinningLineIndices([]);
    setScatterBonusPopup(null);
    setReelSpinning([true, true, true, true, true]);
    setBannerText(isFree ? '⚡ Giro Gratis 2x en curso...' : 'Girando rodillos...');

    let scattersSoFar = 0;
    let cumulativeDelay = 280;
    const stopDelays: number[] = [];
    for (let col = 0; col < 5; col++) {
      const extraAnticipation = scattersSoFar >= 2 ? 320 : 0;
      cumulativeDelay += 190 + extraAnticipation;
      stopDelays.push(cumulativeDelay);
      for (let r = 0; r < 3; r++) {
        if (nextGrid[r][col].isScatter) scattersSoFar += 1;
      }
    }

    stopDelays.forEach((delay, col) => {
      const t = window.setTimeout(() => {
        const hasScatterInCol =
          nextGrid[0][col].isScatter || nextGrid[1][col].isScatter || nextGrid[2][col].isScatter;
        casinoSounds.tick(hasScatterInCol ? 6 : col);
        setGrid((prev) =>
          prev.map((rowArr, rIdx) =>
            rowArr.map((cell, cIdx) => (cIdx === col ? nextGrid[rIdx][col] : cell))
          )
        );
        setReelSpinning((prev) => prev.map((s, idx) => (idx === col ? false : s)));
      }, delay);
      timersRef.current.push(t);
    });

    const evalTimer = window.setTimeout(() => {
      const multFactor = isFree ? 2 : 1;
      let totalMult = 0;
      const winKeys = new Set<string>();
      const hitLineIds: number[] = [];
      let linesHit = 0;

      PAYLINES.forEach((line, lineIdx) => {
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
          hitLineIds.push(lineIdx);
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
        setScatterBonusPopup(scatters);
        casinoSounds.bigWin();
        const hidePopup = window.setTimeout(() => setScatterBonusPopup(null), 2600);
        timersRef.current.push(hidePopup);
      }

      const payout = Number((bet * totalMult * multFactor).toFixed(2));
      setWinningCells(winKeys);
      setWinningLineIndices(hitLineIds);
      setLastWin(payout);

      if (payout > 0) {
        if (awardedFreeSpins === 0) {
          if (totalMult >= 5) casinoSounds.bigWin();
          else casinoSounds.win();
        }
        onCredit(payout, isFree ? 'Pulso 777 Neon (Giro Gratis 2x)' : 'Pulso 777 Neon');
      }

      if (awardedFreeSpins > 0) {
        setBannerText(`⚡ ¡${scatters} SCATTERS! +8 Giros Gratis (2x) y ${formatCurrency(payout)}`);
      } else if (payout > 0) {
        setBannerText(
          `¡PREMIO ${formatCurrency(payout)} en ${linesHit} ${linesHit === 1 ? 'línea' : 'líneas'}${isFree ? ' (2x Bonus)' : ''}!`
        );
      } else {
        setBannerText(isFree ? 'Giro Gratis completado · ¡Sigue girando!' : 'Sin combinación · ¡Prueba otro giro!');
      }
    }, stopDelays[4] + 80);

    timersRef.current.push(evalTimer);
  };

  return (
    <div className="space-y-4">
      {/* Neon Slot Machine Cabinet */}
      <div
        className={cn(
          'relative rounded-3xl border p-4 sm:p-6 shadow-2xl space-y-4 overflow-hidden transition-colors',
          freeSpins > 0
            ? 'border-[#FFB300]/70 bg-gradient-to-b from-[#2E1A05] via-[#1B1028] to-[#0D0F15]'
            : 'border-fuchsia-500/40 bg-gradient-to-b from-[#24103B] via-[#140D24] to-[#0D0F15]'
        )}
      >
        {/* Electric Scatter Bonus Celebration Overlay */}
        <AnimatePresence>
          {scatterBonusPopup !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            >
              <div className="rounded-3xl border-2 border-[#FFB300] bg-gradient-to-br from-[#3B0764] via-[#1F1035] to-[#0F1115] px-8 py-6 text-center shadow-[0_0_55px_rgba(255,179,0,0.55)]">
                <div className="text-5xl mb-2 animate-bounce">⚡✨⚡</div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-[#FFB300]">
                  ¡{scatterBonusPopup} SCATTERS ACTIVADOS!
                </p>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-black text-white">
                  +8 GIROS GRATIS (2x)
                </h3>
                <p className="mt-1 text-xs text-fuchsia-200">
                  Todos los premios se duplican automáticamente
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-fuchsia-500/25 border border-fuchsia-400/50 px-2.5 py-1 text-[11px] font-black text-fuchsia-200">
              PULSO 777 NEON · 10 LÍNEAS
            </span>
            {freeSpins > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFB300]/25 border border-[#FFB300] px-2.5 py-1 text-[11px] font-black text-[#FFB300] animate-pulse">
                <Zap className="h-3.5 w-3.5" /> {freeSpins} Giros Gratis (2x)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowPaytable((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-[#CBD3E1] hover:text-white cursor-pointer"
          >
            <Info className="h-3.5 w-3.5 text-[#FFB300]" />
            {showPaytable ? 'Ocultar Pagos' : 'Tabla de Pagos'}
          </button>
        </div>

        {/* Optional Paytable */}
        {showPaytable && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-2xl border border-white/10 bg-black/45 p-3 text-[11px]">
            {SYMBOLS.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#141720] px-2.5 py-1.5"
              >
                <span className="flex items-center gap-1.5 font-bold text-white">
                  <span className="text-lg">{s.icon}</span>
                  <span>{s.label}</span>
                </span>
                <span className="font-mono text-[10px] text-[#00E676]">
                  {s.payout3}x / {s.payout4}x / {s.payout5}x
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 5x3 Reels with Staggered Stop, Scatter Anticipation Glow & Laser Paylines */}
        <div className="relative rounded-2xl border-2 border-fuchsia-500/35 bg-[#080A10] p-2.5 sm:p-4 grid grid-cols-5 gap-2 sm:gap-3 shadow-[inset_0_0_30px_rgba(0,0,0,0.85)]">
          {/* Animated SVG Glowing Laser Paylines */}
          {!isAnySpinning && winningLineIndices.length > 0 && (
            <svg
              viewBox="0 0 500 300"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full p-4"
            >
              {winningLineIndices.map((lineIdx, idx) => {
                const pts = PAYLINES[lineIdx]
                  .map((row, col) => `${col * 100 + 50},${row * 100 + 50}`)
                  .join(' ');
                const stroke = LINE_COLORS[idx % LINE_COLORS.length];
                return (
                  <g key={lineIdx}>
                    <polyline
                      points={pts}
                      fill="none"
                      stroke={stroke}
                      strokeWidth="10"
                      strokeOpacity="0.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polyline
                      points={pts}
                      fill="none"
                      stroke={stroke}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}
            </svg>
          )}
          {Array.from({ length: 5 }).map((_, col) => {
            const spinningCol = reelSpinning[col];
            const isAnticipating = spinningCol && landedScatters >= 2;
            return (
              <div
                key={col}
                className={cn(
                  'space-y-2 sm:space-y-3 rounded-xl p-1 transition-all',
                  isAnticipating &&
                    'ring-2 ring-[#FFB300] bg-[#FFB300]/10 shadow-[0_0_24px_rgba(255,179,0,0.45)]'
                )}
              >
                {[0, 1, 2].map((row) => {
                  const sym = grid[row][col];
                  const isWinner = !isAnySpinning && winningCells.has(`${row}_${col}`);
                  return (
                    <motion.div
                      key={`${row}_${col}_${spinningCol ? 'spin' : sym.id}`}
                      animate={
                        spinningCol
                          ? { y: [-12, 12, -8], opacity: 0.55 }
                          : isWinner
                          ? { scale: [1, 1.1, 1], y: 0, opacity: 1 }
                          : { y: [8, 0], opacity: 1 }
                      }
                      transition={{
                        duration: spinningCol ? 0.14 : isWinner ? 0.55 : 0.22,
                        repeat: spinningCol ? Infinity : isWinner ? Infinity : 0,
                      }}
                      className={cn(
                        'aspect-square rounded-xl border bg-gradient-to-br flex flex-col items-center justify-center select-none relative overflow-hidden',
                        sym.gradient,
                        isWinner
                          ? 'border-[#00E676] shadow-[0_0_24px_rgba(0,230,118,0.5)]'
                          : sym.isScatter
                          ? 'border-[#FFB300] shadow-[0_0_20px_rgba(255,179,0,0.4)]'
                          : sym.isWild
                          ? 'border-sky-400/70 shadow-[0_0_16px_rgba(56,189,248,0.3)]'
                          : 'border-[#252C3B]'
                      )}
                    >
                      <span className="text-2xl sm:text-4xl leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]">
                        {sym.icon}
                      </span>
                      {(sym.isWild || sym.isScatter) && (
                        <span
                          className={cn(
                            'mt-1 rounded px-1 py-0.2 text-[8px] sm:text-[9px] font-black tracking-wider',
                            sym.isWild
                              ? 'bg-sky-400/20 text-sky-200'
                              : 'bg-[#FFB300]/30 text-[#FFE082]'
                          )}
                        >
                          {sym.label}
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Status Banner */}
        <div
          className={cn(
            'rounded-xl border px-4 py-2.5 text-center text-xs sm:text-sm font-extrabold',
            lastWin > 0
              ? 'border-[#00E676] bg-[#00E676]/20 text-[#00E676] shadow-[0_0_20px_rgba(0,230,118,0.25)]'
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
              disabled={isAnySpinning || freeSpins > 0}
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
          disabled={isAnySpinning}
          onClick={handleSpin}
          className="ml-auto inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E676] to-[#22F08C] px-7 py-3 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {isAnySpinning
            ? 'Girando...'
            : freeSpins > 0
            ? `Giro Gratis 2x (${freeSpins})`
            : `Girar (${formatCurrency(bet)})`}
        </button>
      </div>
    </div>
  );
};
