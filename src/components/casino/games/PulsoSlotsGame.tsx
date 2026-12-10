import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Minus, Plus, RotateCw, Zap } from 'lucide-react';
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

const LINE_COLORS = ['#10B981', '#F59E0B', '#38BDF8', '#F472B6', '#A855F7'];
const BET_STEPS = [1, 2, 5, 10, 20, 50, 100, 250, 500];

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
  const [betIndex, setBetIndex] = useState<number>(3); // $10 default
  const bet = BET_STEPS[betIndex];
  const [grid, setGrid] = useState<SlotSymbol[][]>(() => generateGrid());
  const [reelSpinning, setReelSpinning] = useState<boolean[]>([false, false, false, false, false]);
  const [freeSpins, setFreeSpins] = useState(0);
  const [lastWin, setLastWin] = useState(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [winningLineIndices, setWinningLineIndices] = useState<number[]>([]);
  const [scatterBonusPopup, setScatterBonusPopup] = useState<number | null>(null);
  const [showPaytable, setShowPaytable] = useState(false);
  const [resultNote, setResultNote] = useState<string>('Listo para girar');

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
    setResultNote(isFree ? '⚡ Giro Gratis 2x en curso...' : 'Girando...');

    let scattersSoFar = 0;
    let cumulativeDelay = 260;
    const stopDelays: number[] = [];
    for (let col = 0; col < 5; col++) {
      const extraAnticipation = scattersSoFar >= 2 ? 300 : 0;
      cumulativeDelay += 180 + extraAnticipation;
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
        const hidePopup = window.setTimeout(() => setScatterBonusPopup(null), 2400);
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
        setResultNote(`⚡ ¡${scatters} SCATTERS! +8 Giros Gratis (2x) · ${formatCurrency(payout)}`);
      } else if (payout > 0) {
        setResultNote(
          `¡PREMIO ${formatCurrency(payout)} en ${linesHit} ${linesHit === 1 ? 'línea' : 'líneas'}${isFree ? ' (2x)' : ''}!`
        );
      } else {
        setResultNote(isFree ? 'Giro Gratis completado' : 'Sin premio · ¡Intenta de nuevo!');
      }
    }, stopDelays[4] + 80);

    timersRef.current.push(evalTimer);
  };

  return (
    <div className="mx-auto w-full max-w-[780px] flex flex-col gap-3">
      {/* REAL SLOT MACHINE CABINET */}
      <div
        className={cn(
          'relative rounded-2xl border-2 p-3.5 sm:p-5 shadow-2xl overflow-hidden transition-colors',
          freeSpins > 0
            ? 'border-[#D4A853] bg-gradient-to-b from-[#251608] via-[#15101F] to-[#0C0E14]'
            : 'border-white/[0.1] bg-gradient-to-b from-[#1B122A] via-[#12111C] to-[#0B0D12]'
        )}
      >
        {/* Scatter Bonus Overlay */}
        <AnimatePresence>
          {scatterBonusPopup !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            >
              <div className="rounded-2xl border-2 border-[#D4A853] bg-[#141022] px-8 py-6 text-center shadow-2xl">
                <div className="text-4xl mb-2">⚡✨⚡</div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D4A853]">
                  ¡{scatterBonusPopup} SCATTERS!
                </p>
                <h3 className="mt-1 font-display text-2xl font-black text-white">
                  +8 GIROS GRATIS (2x)
                </h3>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOP MARQUEE TITLE (Título arriba, estilo máquina real) */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#D4A853] bg-[#D4A853]/12 border border-[#D4A853]/30 rounded px-2 py-0.5">
              MÁX 500x
            </span>
            {freeSpins > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-[#D4A853] px-2 py-0.5 text-[10px] font-black text-[#0A0C10]">
                <Zap className="h-3 w-3" /> {freeSpins} FREE SPINS 2x
              </span>
            )}
          </div>

          <h2 className="font-display text-base sm:text-xl font-black tracking-wide text-center bg-gradient-to-r from-[#F472B6] via-[#FDE68A] to-[#38BDF8] bg-clip-text text-transparent">
            PULSO 777 NEON
          </h2>

          <button
            type="button"
            onClick={() => setShowPaytable((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
          >
            <Info className="h-3.5 w-3.5 text-[#D4A853]" />
            <span className="hidden sm:inline">{showPaytable ? 'Cerrar' : 'Pagos'}</span>
          </button>
        </div>

        {/* Collapsible Paytable */}
        {showPaytable && (
          <div className="mb-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl border border-white/[0.08] bg-black/50 p-2.5 text-[10px]">
            {SYMBOLS.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#141720] px-2 py-1"
              >
                <span className="flex items-center gap-1 font-semibold text-white">
                  <span className="text-base">{s.icon}</span>
                  <span>{s.label}</span>
                </span>
                <span className="font-mono text-[#10B981]">
                  {s.payout3}/{s.payout4}/{s.payout5}x
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 5x3 REAL REEL DRUM WINDOW */}
        <div className="relative mx-auto max-w-[600px] rounded-xl border-2 border-[#D4A853]/35 bg-[#07090E] p-2 sm:p-3 shadow-[inset_0_0_28px_rgba(0,0,0,0.9)]">
          {/* Glowing SVG Laser Paylines */}
          {!isAnySpinning && winningLineIndices.length > 0 && (
            <svg
              viewBox="0 0 500 300"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full p-3"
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
                      strokeWidth="9"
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

          {/* 5 Reel Columns with metallic dividers */}
          <div className="grid grid-cols-5 divide-x divide-white/[0.08]">
            {Array.from({ length: 5 }).map((_, col) => {
              const spinningCol = reelSpinning[col];
              const isAnticipating = spinningCol && landedScatters >= 2;
              return (
                <div
                  key={col}
                  className={cn(
                    'px-1 sm:px-1.5 space-y-1.5 sm:space-y-2 transition-all',
                    isAnticipating && 'bg-[#D4A853]/12 ring-1 ring-[#D4A853]/70 rounded-lg'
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
                            ? { y: [-10, 10, -6], opacity: 0.55 }
                            : isWinner
                            ? { scale: [1, 1.07, 1], y: 0, opacity: 1 }
                            : { y: [6, 0], opacity: 1 }
                        }
                        transition={{
                          duration: spinningCol ? 0.13 : isWinner ? 0.55 : 0.2,
                          repeat: spinningCol ? Infinity : isWinner ? Infinity : 0,
                        }}
                        className={cn(
                          'h-16 sm:h-20 rounded-lg border bg-gradient-to-br flex flex-col items-center justify-center select-none',
                          sym.gradient,
                          isWinner
                            ? 'border-[#10B981] shadow-[0_0_16px_rgba(16,185,129,0.4)]'
                            : sym.isScatter
                            ? 'border-[#D4A853]/70'
                            : sym.isWild
                            ? 'border-sky-400/60'
                            : 'border-white/[0.07]'
                        )}
                      >
                        <span className="text-2xl sm:text-3xl leading-none">{sym.icon}</span>
                        {(sym.isWild || sym.isScatter) && (
                          <span
                            className={cn(
                              'mt-0.5 text-[8px] font-black tracking-wider',
                              sym.isWild ? 'text-sky-300' : 'text-[#FDE68A]'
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
        </div>

        {/* REAL SLOT CONTROL CONSOLE (Saldo · Premio · Apuesta · Botón Girar) */}
        <div className="mt-3.5 rounded-xl border border-white/[0.07] bg-[#0B0D12] px-3.5 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* LED Readouts */}
          <div className="flex items-center gap-4">
            <div>
              <span className="block text-[9px] uppercase tracking-wider text-[#6B7280]">Saldo</span>
              <span className="font-mono text-xs sm:text-sm font-bold text-white tabular-nums">
                {formatCurrency(availableBalance)}
              </span>
            </div>
            <div>
              <span className="block text-[9px] uppercase tracking-wider text-[#6B7280]">Premio</span>
              <span
                className={cn(
                  'font-mono text-xs sm:text-sm font-bold tabular-nums',
                  lastWin > 0 ? 'text-[#10B981]' : 'text-[#9CA3AF]'
                )}
              >
                {formatCurrency(lastWin)}
              </span>
            </div>
          </div>

          {/* Bet Stepper (- / $10 / +) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isAnySpinning || freeSpins > 0 || betIndex <= 0}
              onClick={() => {
                casinoSounds.chip();
                setBetIndex((i) => Math.max(0, i - 1));
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#14171D] text-white hover:bg-white/[0.08] disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <div className="min-w-[78px] text-center">
              <span className="block text-[9px] uppercase tracking-wider text-[#6B7280]">Apuesta</span>
              <span className="font-mono text-sm font-black text-white tabular-nums">
                {formatCurrency(bet)}
              </span>
            </div>
            <button
              type="button"
              disabled={isAnySpinning || freeSpins > 0 || betIndex >= BET_STEPS.length - 1}
              onClick={() => {
                casinoSounds.chip();
                setBetIndex((i) => Math.min(BET_STEPS.length - 1, i + 1));
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#14171D] text-white hover:bg-white/[0.08] disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Round Vegas-Style Spin CTA */}
          <button
            type="button"
            disabled={isAnySpinning}
            onClick={handleSpin}
            className="inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-2.5 text-xs sm:text-sm font-black text-[#06130E] hover:bg-[#34D399] transition-all cursor-pointer disabled:opacity-50 active:scale-95"
          >
            <RotateCw className={cn('h-4 w-4 stroke-[2.5]', isAnySpinning && 'animate-spin')} />
            {isAnySpinning
              ? 'GIRANDO'
              : freeSpins > 0
              ? `GRATIS 2x (${freeSpins})`
              : 'GIRAR'}
          </button>
        </div>

        {/* Live Result Ticker */}
        <div className="mt-2 text-center text-[11px] font-semibold text-[#CBD5E1]">
          <span className={lastWin > 0 ? 'text-[#10B981]' : 'text-[#9CA3AF]'}>{resultNote}</span>
        </div>
      </div>

      {/* GAME INSTRUCTIONS AT THE BOTTOM (Instrucciones abajo) */}
      <div className="rounded-xl border border-white/[0.06] bg-[#11141A] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#9CA3AF]">
        <p>
          <strong className="text-white">Cómo jugar:</strong> Ajusta tu apuesta con{' '}
          <strong className="text-white">- / +</strong> y presiona <strong className="text-[#10B981]">GIRAR</strong>. Ganas al alinear 3, 4 o 5 símbolos iguales de izquierda a derecha en cualquiera de las 10 líneas.
        </p>
        <div className="flex items-center gap-3 shrink-0 text-[10px] font-medium">
          <span className="text-sky-300">💎 WILD = Comodín</span>
          <span className="text-[#D4A853]">3+ ⚡ = 8 Giros Gratis 2x</span>
        </div>
      </div>
    </div>
  );
};
