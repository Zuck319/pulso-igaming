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
  isWild?: boolean;
  isScatter?: boolean;
}

const SYMBOLS: SlotSymbol[] = [
  { id: 'seven', icon: '7', label: 'SIETE ROJO', weight: 6, payout3: 5, payout4: 20, payout5: 80 },
  { id: 'crown', icon: '👑', label: 'CORONA', weight: 9, payout3: 3, payout4: 12, payout5: 40 },
  { id: 'bell', icon: '🔔', label: 'CAMPANA', weight: 14, payout3: 1.5, payout4: 5, payout5: 18 },
  { id: 'grape', icon: '🍇', label: 'UVAS', weight: 18, payout3: 1, payout4: 3, payout5: 10 },
  { id: 'cherry', icon: '🍒', label: 'CEREZAS', weight: 20, payout3: 0.8, payout4: 2.2, payout5: 7 },
  { id: 'lemon', icon: '🍋', label: 'LIMÓN', weight: 22, payout3: 0.6, payout4: 1.8, payout5: 5 },
  { id: 'wild', icon: '💎', label: 'WILD', weight: 6, payout3: 10, payout4: 35, payout5: 150, isWild: true },
  { id: 'scatter', icon: '⚡', label: 'SCATTER', weight: 6, payout3: 2, payout4: 8, payout5: 25, isScatter: true },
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

const LINE_COLORS = ['#10B981', '#F59E0B', '#EF4444', '#38BDF8', '#A855F7'];
const BET_STEPS = [1, 2, 5, 10, 20, 50, 100, 250, 500];
const CELL_H = 74; // px per visible symbol row (3 rows = 222px drum window)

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

const SymbolGraphic: React.FC<{ sym: SlotSymbol; isWinner?: boolean }> = ({ sym, isWinner }) => {
  if (sym.id === 'seven') {
    return (
      <div className="relative flex items-center justify-center">
        <span
          className={cn(
            'font-display text-4xl sm:text-5xl font-black italic leading-none select-none',
            'text-[#DC2626] drop-shadow-[0_2px_0_#7F1D1D]'
          )}
          style={{ WebkitTextStroke: '1.5px #111827' }}
        >
          7
        </span>
        <span className="absolute right-0 top-1/2 -translate-y-1/2 text-xs text-[#FACC15]">✦</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center leading-none">
      <span
        className={cn(
          'text-3xl sm:text-4xl select-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.28)]',
          isWinner && 'scale-110 transition-transform'
        )}
      >
        {sym.icon}
      </span>
      {(sym.isWild || sym.isScatter) && (
        <span
          className={cn(
            'mt-0.5 rounded px-1 text-[8px] font-black tracking-wider',
            sym.isWild
              ? 'bg-sky-600 text-white'
              : 'bg-amber-500 text-black'
          )}
        >
          {sym.label}
        </span>
      )}
    </div>
  );
};

interface ReelStripState {
  spinId: number;
  symbols: SlotSymbol[]; // index 0,1,2 are the final visible symbols at top
  durationSec: number;
  spinning: boolean;
}

export const PulsoSlotsGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [betIndex, setBetIndex] = useState<number>(3);
  const bet = BET_STEPS[betIndex];
  const [grid, setGrid] = useState<SlotSymbol[][]>(() => generateGrid());
  const [reels, setReels] = useState<ReelStripState[]>(() => {
    const initial = generateGrid();
    return Array.from({ length: 5 }, (_, col) => ({
      spinId: 0,
      symbols: [initial[0][col], initial[1][col], initial[2][col]],
      durationSec: 0,
      spinning: false,
    }));
  });
  const [freeSpins, setFreeSpins] = useState(0);
  const [lastWin, setLastWin] = useState(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [winningLineIndices, setWinningLineIndices] = useState<number[]>([]);
  const [scatterBonusPopup, setScatterBonusPopup] = useState<number | null>(null);
  const [showPaytable, setShowPaytable] = useState(false);
  const [resultNote, setResultNote] = useState<string>('Presiona GIRAR para rotar los rodillos');

  const spinCounterRef = useRef<number>(1);
  const timersRef = useRef<number[]>([]);
  const isAnySpinning = reels.some((r) => r.spinning);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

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
    const nextSpinId = spinCounterRef.current++;

    setLastWin(0);
    setWinningCells(new Set());
    setWinningLineIndices([]);
    setScatterBonusPopup(null);
    setResultNote(isFree ? '⚡ Giro Gratis 2x girando...' : 'Rodillos girando...');

    // Build mechanical vertical strip per reel: [final 3 at top, ...random filler..., previous 3 at bottom]
    let scattersSoFar = 0;
    const durationsSec: number[] = [];
    const nextReels: ReelStripState[] = Array.from({ length: 5 }, (_, col) => {
      const fillerCount = 12 + col * 4 + (scattersSoFar >= 2 ? 6 : 0);
      const dur = Number((0.95 + col * 0.26 + (scattersSoFar >= 2 ? 0.35 : 0)).toFixed(2));
      durationsSec.push(dur);

      for (let r = 0; r < 3; r++) {
        if (nextGrid[r][col].isScatter) scattersSoFar += 1;
      }

      const filler = Array.from({ length: fillerCount }, () => pickSymbol());
      const prevThree = [grid[0][col], grid[1][col], grid[2][col]];
      const finalThree = [nextGrid[0][col], nextGrid[1][col], nextGrid[2][col]];

      return {
        spinId: nextSpinId,
        symbols: [...finalThree, ...filler, ...prevThree],
        durationSec: dur,
        spinning: true,
      };
    });

    setReels(nextReels);
    setGrid(nextGrid);

    // Mechanical reel stop clicks & state updates
    durationsSec.forEach((durSec, col) => {
      const t = window.setTimeout(() => {
        const hasScatterInCol =
          nextGrid[0][col].isScatter || nextGrid[1][col].isScatter || nextGrid[2][col].isScatter;
        casinoSounds.tick(hasScatterInCol ? 7 : col + 1);
        setReels((prev) =>
          prev.map((r, idx) => (idx === col ? { ...r, spinning: false } : r))
        );
      }, durSec * 1000);
      timersRef.current.push(t);
    });

    // Final evaluation right when reel 5 locks in
    const totalMs = Math.max(...durationsSec) * 1000 + 80;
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
        setResultNote(isFree ? 'Giro Gratis completado' : 'Sin premio · ¡Intenta otro giro!');
      }
    }, totalMs);

    timersRef.current.push(evalTimer);
  };

  return (
    <div className="mx-auto w-full max-w-[820px] flex flex-col gap-3">
      {/* CLASSIC MECHANICAL VEGAS CABINET */}
      <div className="relative rounded-2xl border-2 border-[#B8860B]/75 bg-gradient-to-b from-[#2A1111] via-[#150E12] to-[#0B0D12] p-3.5 sm:p-5 shadow-[0_18px_48px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Scatter Bonus Overlay */}
        <AnimatePresence>
          {scatterBonusPopup !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            >
              <div className="rounded-2xl border-2 border-[#FACC15] bg-[#1D0F14] px-8 py-6 text-center shadow-2xl">
                <div className="text-4xl mb-2">⚡✨⚡</div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FACC15]">
                  ¡{scatterBonusPopup} SCATTERS ACTIVADOS!
                </p>
                <h3 className="mt-1 font-display text-2xl font-black text-white">
                  +8 GIROS GRATIS (2x)
                </h3>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOP MARQUEE CROWN (Título + Mini Tabla Bonus estilo máquina real) */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#D4A853]/25">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-[#FACC15] px-2 py-0.5 font-mono text-[10px] font-black text-[#120A05]">
              BONUS GAME
            </span>
            {freeSpins > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-[#10B981] px-2 py-0.5 text-[10px] font-black text-[#06130E]">
                <Zap className="h-3 w-3" /> {freeSpins} FREE 2x
              </span>
            )}
          </div>

          <h2 className="font-display text-base sm:text-xl font-black tracking-wide text-center text-[#FDE68A] drop-shadow-[0_2px_8px_rgba(250,204,21,0.35)]">
            PULSO 777 NEON
          </h2>

          <button
            type="button"
            onClick={() => setShowPaytable((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D4A853]/35 bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-[#FDE68A] hover:bg-black/60 cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{showPaytable ? 'Cerrar' : 'Pagos'}</span>
          </button>
        </div>

        {/* Optional Paytable */}
        {showPaytable && (
          <div className="mb-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl border border-[#D4A853]/25 bg-black/60 p-2.5 text-[10px]">
            {SYMBOLS.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#15171F] px-2 py-1"
              >
                <span className="flex items-center gap-1 font-semibold text-white">
                  <span className="text-sm font-black text-[#EF4444]">{s.icon}</span>
                  <span>{s.label}</span>
                </span>
                <span className="font-mono text-[#10B981]">
                  {s.payout3}/{s.payout4}/{s.payout5}x
                </span>
              </div>
            ))}
          </div>
        )}

        {/* GOLDEN BEZEL FRAME + 5 CURVED 3D WHITE CYLINDRICAL REELS */}
        <div className="relative mx-auto max-w-[660px] rounded-xl p-1.5 bg-gradient-to-b from-[#FDE047] via-[#CA8A04] to-[#713F12] shadow-[0_10px_30px_rgba(0,0,0,0.85)]">
          <div
            style={{ height: `${CELL_H * 3}px` }}
            className="relative rounded-lg overflow-hidden bg-[#111318] grid grid-cols-5 gap-[5px] px-[5px] shadow-[inset_0_0_20px_rgba(0,0,0,0.9)]"
          >
            {/* Glowing Paylines Overlay */}
            {!isAnySpinning && winningLineIndices.length > 0 && (
              <svg
                viewBox="0 0 500 300"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-20 h-full w-full"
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
                        strokeOpacity="0.28"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points={pts}
                        fill="none"
                        stroke={stroke}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })}
              </svg>
            )}

            {/* Center Payline Glass Guide Line */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-red-500/25 z-10" />

            {/* 5 Mechanical Cylindrical White Reels */}
            {reels.map((reel, col) => {
              const startY = -(reel.symbols.length - 3) * CELL_H;
              return (
                <div
                  key={col}
                  className="relative h-full overflow-hidden rounded-[3px] bg-gradient-to-r from-[#D6DCE5] via-[#FFFFFF] to-[#D6DCE5] shadow-[inset_0_0_8px_rgba(0,0,0,0.35)]"
                >
                  {/* Scrolling Mechanical Symbol Strip */}
                  <motion.div
                    key={reel.spinId}
                    initial={{ y: reel.spinId === 0 ? 0 : startY }}
                    animate={{ y: 0 }}
                    transition={
                      reel.spinId === 0
                        ? { duration: 0 }
                        : {
                            duration: reel.durationSec,
                            ease: [0.16, 0.88, 0.24, 1.03], // Fast mechanical spin + crisp bounce settle
                          }
                    }
                    className={cn('w-full', reel.spinning && 'blur-[0.7px]')}
                  >
                    {reel.symbols.map((sym, rowIdx) => {
                      const isWinner =
                        !isAnySpinning && rowIdx < 3 && winningCells.has(`${rowIdx}_${col}`);
                      return (
                        <div
                          key={`${reel.spinId}_${col}_${rowIdx}`}
                          style={{ height: `${CELL_H}px` }}
                          className={cn(
                            'w-full flex items-center justify-center border-b border-black/[0.06] relative',
                            isWinner && 'bg-amber-300/35'
                          )}
                        >
                          <SymbolGraphic sym={sym} isWinner={isWinner} />
                        </div>
                      );
                    })}
                  </motion.div>

                  {/* 3D Cylindrical Drum Curved Top & Bottom Shading Overlay */}
                  <div
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.18) 18%, rgba(255,255,255,0.14) 50%, rgba(0,0,0,0.18) 82%, rgba(0,0,0,0.65) 100%)',
                    }}
                  />
                </div>
              );
            })}

            {/* Subtle Diagonal Glass Glare Reflection */}
            <div
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                background:
                  'linear-gradient(115deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 34%, transparent 35%)',
              }}
            />
          </div>
        </div>

        {/* REAL SLOT CONTROL CONSOLE */}
        <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#0B0D12] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-5">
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

          <button
            type="button"
            disabled={isAnySpinning}
            onClick={handleSpin}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#FACC15] to-[#D97706] px-6 py-2.5 text-xs sm:text-sm font-black text-[#120A05] shadow-[0_4px_16px_rgba(250,204,21,0.3)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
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
        <div className="mt-2 text-center text-[11px] font-semibold">
          <span className={lastWin > 0 ? 'text-[#10B981]' : 'text-[#9CA3AF]'}>{resultNote}</span>
        </div>
      </div>

      {/* GAME INSTRUCTIONS AT THE BOTTOM */}
      <div className="rounded-xl border border-white/[0.06] bg-[#11141A] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#9CA3AF]">
        <p>
          <strong className="text-white">Cómo jugar:</strong> Ajusta tu apuesta con{' '}
          <strong className="text-white">- / +</strong> y presiona <strong className="text-[#FACC15]">GIRAR</strong>. Alinea 3, 4 o 5 símbolos iguales de izquierda a derecha en 10 líneas de pago.
        </p>
        <div className="flex items-center gap-3 shrink-0 text-[10px] font-medium">
          <span className="text-sky-300">💎 WILD = Comodín</span>
          <span className="text-[#FACC15]">3+ ⚡ = 8 Giros Gratis 2x</span>
        </div>
      </div>
    </div>
  );
};
