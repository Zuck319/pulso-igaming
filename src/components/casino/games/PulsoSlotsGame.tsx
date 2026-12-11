import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Minus, Plus, RotateCw, Zap } from 'lucide-react';
import { secureInt } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import { CasinoWinOverlay } from './CasinoWinOverlay';
import type { InHouseGameProps } from './types';

interface SlotSymbol {
  id: string;
  label: string;
  weight: number;
  payout3: number;
  payout4: number;
  payout5: number;
  isWild?: boolean;
  isScatter?: boolean;
}

const SYMBOLS: SlotSymbol[] = [
  { id: 'seven', label: 'SIETE ROJO', weight: 6, payout3: 5, payout4: 20, payout5: 80 },
  { id: 'crown', label: 'CORONA', weight: 9, payout3: 3, payout4: 12, payout5: 40 },
  { id: 'bell', label: 'CAMPANA', weight: 14, payout3: 1.5, payout4: 5, payout5: 18 },
  { id: 'bar', label: 'TRIPLE BAR', weight: 18, payout3: 1, payout4: 3, payout5: 10 },
  { id: 'cherry', label: 'CEREZAS', weight: 20, payout3: 0.8, payout4: 2.2, payout5: 7 },
  { id: 'lemon', label: 'LIMÓN', weight: 22, payout3: 0.6, payout4: 1.8, payout5: 5 },
  { id: 'wild', label: 'WILD', weight: 6, payout3: 10, payout4: 35, payout5: 150, isWild: true },
  { id: 'scatter', label: 'SCATTER', weight: 6, payout3: 2, payout4: 8, payout5: 25, isScatter: true },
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
const CELL_H = 74;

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

const SlotSymbolSVG: React.FC<{ sym: SlotSymbol; size?: 'sm' | 'md'; isWinner?: boolean }> = ({
  sym,
  size = 'md',
  isWinner = false,
}) => {
  const cls = size === 'sm' ? 'w-6 h-6 shrink-0' : 'w-12 h-12 sm:w-14 sm:h-14 shrink-0';

  const renderGraphic = () => {
    switch (sym.id) {
      case 'seven':
        return (
          <svg viewBox="0 0 64 64" className={cls}>
            <defs>
              <linearGradient id="slotSevenGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF6B6B" />
                <stop offset="45%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </linearGradient>
              <linearGradient id="slotSevenGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <path
              d="M12 12 H52 L48 22 L30 54 H17 L35 23 H16 L12 12 Z"
              fill="url(#slotSevenGrad)"
              stroke="url(#slotSevenGold)"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path d="M18 16 H46 L44 20 H20 Z" fill="#FFFFFF" fillOpacity="0.45" />
          </svg>
        );
      case 'crown':
        return (
          <svg viewBox="0 0 64 64" className={cls}>
            <defs>
              <linearGradient id="slotCrownGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
            </defs>
            <path
              d="M10 44 L14 20 L25 31 L32 14 L39 31 L50 20 L54 44 Z"
              fill="url(#slotCrownGold)"
              stroke="#78350F"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <rect x="11" y="44" width="42" height="7" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2" />
            <circle cx="32" cy="14" r="3.5" fill="#FEF08A" stroke="#92400E" strokeWidth="1.5" />
            <circle cx="14" cy="20" r="3" fill="#FEF08A" stroke="#92400E" strokeWidth="1.5" />
            <circle cx="50" cy="20" r="3" fill="#FEF08A" stroke="#92400E" strokeWidth="1.5" />
            <circle cx="32" cy="36" r="3.2" fill="#EF4444" />
            <circle cx="21" cy="37" r="2.4" fill="#10B981" />
            <circle cx="43" cy="37" r="2.4" fill="#10B981" />
          </svg>
        );
      case 'bell':
        return (
          <svg viewBox="0 0 64 64" className={cls}>
            <defs>
              <linearGradient id="slotBellGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="45%" stopColor="#EAB308" />
                <stop offset="100%" stopColor="#854D0E" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="13" r="4.5" fill="#CA8A04" stroke="#713F12" strokeWidth="2" />
            <path
              d="M32 15 C20 15 16 26 15 38 L10 46 H54 L49 38 C48 26 44 15 32 15 Z"
              fill="url(#slotBellGrad)"
              stroke="#713F12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <ellipse cx="32" cy="49" rx="7" ry="5" fill="#B45309" stroke="#713F12" strokeWidth="2" />
            <path d="M23 23 C21 28 20 34 19 39" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.55" fill="none" />
          </svg>
        );
      case 'bar':
        return (
          <svg viewBox="0 0 64 64" className={cls}>
            <defs>
              <linearGradient id="slotBarBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#374151" />
                <stop offset="100%" stopColor="#111827" />
              </linearGradient>
            </defs>
            {[11, 26, 41].map((y, idx) => (
              <g key={y}>
                <rect
                  x="7"
                  y={y}
                  width="50"
                  height="12"
                  rx="3"
                  fill="url(#slotBarBg)"
                  stroke={idx === 1 ? '#F59E0B' : '#9CA3AF'}
                  strokeWidth="1.8"
                />
                <text
                  x="32"
                  y={y + 9.2}
                  textAnchor="middle"
                  fill={idx === 1 ? '#FDE68A' : '#F3F4F6'}
                  fontSize="8.5"
                  fontWeight="900"
                  fontFamily="Inter, sans-serif"
                  letterSpacing="2"
                >
                  BAR
                </text>
              </g>
            ))}
          </svg>
        );
      case 'cherry':
        return (
          <svg viewBox="0 0 64 64" className={cls}>
            <defs>
              <radialGradient id="slotCherryGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FCA5A5" />
                <stop offset="35%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#7F1D1D" />
              </radialGradient>
            </defs>
            <path d="M22 36 C24 22 32 14 40 12 C38 22 41 30 43 38" fill="none" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M39 13 C46 10 53 14 52 21 C46 22 41 19 39 13 Z" fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
            <circle cx="21" cy="43" r="11" fill="url(#slotCherryGrad)" stroke="#7F1D1D" strokeWidth="1.8" />
            <circle cx="43" cy="45" r="11" fill="url(#slotCherryGrad)" stroke="#7F1D1D" strokeWidth="1.8" />
            <ellipse cx="17" cy="39" rx="3.2" ry="2" fill="#FFFFFF" fillOpacity="0.6" transform="rotate(-25 17 39)" />
            <ellipse cx="39" cy="41" rx="3.2" ry="2" fill="#FFFFFF" fillOpacity="0.6" transform="rotate(-25 39 41)" />
          </svg>
        );
      case 'lemon':
        return (
          <svg viewBox="0 0 64 64" className={cls}>
            <defs>
              <radialGradient id="slotLemonGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="45%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#CA8A04" />
              </radialGradient>
            </defs>
            <path
              d="M14 42 C10 30 22 14 38 14 C48 14 54 22 50 34 C46 46 30 54 18 48 C15 46 15 44 14 42 Z"
              fill="url(#slotLemonGrad)"
              stroke="#A16207"
              strokeWidth="2.2"
            />
            <path d="M38 14 C42 8 50 8 52 14 C46 16 42 16 38 14 Z" fill="#22C55E" stroke="#15803D" strokeWidth="1.4" />
            <ellipse cx="28" cy="26" rx="7" ry="3.2" fill="#FFFFFF" fillOpacity="0.55" transform="rotate(-28 28 26)" />
          </svg>
        );
      case 'wild':
        return (
          <svg viewBox="0 0 64 64" className={cls}>
            <defs>
              <linearGradient id="slotWildGem" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="40%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>
            </defs>
            <polygon
              points="18,12 46,12 56,26 32,54 8,26"
              fill="url(#slotWildGem)"
              stroke="#0C4A6E"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon points="18,12 32,26 8,26" fill="#FFFFFF" fillOpacity="0.45" />
            <polygon points="46,12 56,26 32,26" fill="#0284C7" fillOpacity="0.35" />
            <polygon points="18,12 46,12 32,26" fill="#BAE6FD" fillOpacity="0.65" />
            <line x1="8" y1="26" x2="56" y2="26" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.3" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 64 64" className={cls}>
            <defs>
              <linearGradient id="slotScatterBolt" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>
            <polygon
              points="37,6 14,35 29,35 23,58 50,27 34,27"
              fill="url(#slotScatterBolt)"
              stroke="#7C2D12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon points="34,12 20,32 30,32" fill="#FFFFFF" fillOpacity="0.5" />
          </svg>
        );
    }
  };

  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center leading-none transition-transform duration-300',
        isWinner && 'scale-110 drop-shadow-[0_0_12px_rgba(245,158,11,0.85)]'
      )}
    >
      {renderGraphic()}
      {size === 'md' && (sym.isWild || sym.isScatter) && (
        <span
          className={cn(
            'absolute -bottom-1 rounded px-1.5 py-[1px] text-[8px] font-black tracking-wider shadow',
            sym.isWild
              ? 'bg-sky-600 text-white border border-sky-300/60'
              : 'bg-amber-400 text-[#1C0F00] border border-yellow-100/80'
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
  symbols: SlotSymbol[];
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
  const [showWinBanner, setShowWinBanner] = useState(false);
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
    setShowWinBanner(false);
    setWinningCells(new Set());
    setWinningLineIndices([]);
    setScatterBonusPopup(null);
    setResultNote(isFree ? 'Giro Gratis 2x en curso...' : 'Rodillos girando...');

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
          setShowWinBanner(true);
          const hideWin = window.setTimeout(() => setShowWinBanner(false), 2000);
          timersRef.current.push(hideWin);
        }
        onCredit(payout, isFree ? 'Pulso 777 Neon (Giro Gratis 2x)' : 'Pulso 777 Neon');
      }

      if (awardedFreeSpins > 0) {
        setResultNote(`${scatters} SCATTERS ACTIVADOS · +8 Giros Gratis (2x) · ${formatCurrency(payout)}`);
      } else if (payout > 0) {
        setResultNote(
          `PREMIO ${formatCurrency(payout)} en ${linesHit} ${linesHit === 1 ? 'línea' : 'líneas'}${isFree ? ' (2x)' : ''}`
        );
      } else {
        setResultNote(isFree ? 'Giro Gratis completado' : 'Sin premio · Intenta otro giro');
      }
    }, totalMs);

    timersRef.current.push(evalTimer);
  };

  return (
    <div className="mx-auto w-full max-w-[820px] flex flex-col gap-3">
      {/* CLASSIC MECHANICAL VEGAS CABINET */}
      <div className="relative rounded-2xl border-2 border-[#C89B3C]/80 bg-gradient-to-b from-[#2C1014] via-[#170C11] to-[#0A0C12] p-3.5 sm:p-5 shadow-[0_20px_54px_rgba(0,0,0,0.82)] overflow-hidden">
        {/* Top Chasing Vegas Bulbs */}
        <div className="flex items-center justify-between px-2 mb-2.5">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-[#FDE68A] shadow-[0_0_8px_#FACC15]"
              style={{
                animation: `casino-marquee-blink 1.1s ease-in-out ${(i % 4) * 0.25}s infinite`,
              }}
            />
          ))}
        </div>

        {/* Gold Coin Win Celebration */}
        <CasinoWinOverlay
          visible={showWinBanner && lastWin > 0}
          amount={lastWin}
          tier={lastWin >= bet * 15 ? 'mega' : lastWin >= bet * 5 ? 'big' : 'win'}
          subtitle={`${winningLineIndices.length} ${winningLineIndices.length === 1 ? 'línea ganadora' : 'líneas ganadoras'}`}
        />

        {/* Scatter Bonus Overlay */}
        <AnimatePresence>
          {scatterBonusPopup !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            >
              <div className="rounded-2xl border-2 border-[#FACC15] bg-gradient-to-b from-[#2A151B] to-[#120A0E] px-8 py-6 text-center shadow-[0_0_50px_rgba(250,204,21,0.35)]">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/20 border border-amber-400">
                  <Zap className="h-7 w-7 text-[#FACC15] fill-[#FACC15]" />
                </div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FACC15]">
                  {scatterBonusPopup} SCATTERS ACTIVADOS
                </p>
                <h3 className="mt-1 font-casino text-2xl font-black text-white">
                  +8 GIROS GRATIS (2x)
                </h3>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOP MARQUEE CROWN */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#D4A853]/25">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-gradient-to-b from-[#FDE68A] to-[#D97706] px-2 py-0.5 font-mono text-[10px] font-black text-[#120A05] shadow">
              BONUS GAME
            </span>
            {freeSpins > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-[#10B981] px-2 py-0.5 text-[10px] font-black text-[#06130E]">
                <Zap className="h-3 w-3" /> {freeSpins} FREE 2x
              </span>
            )}
          </div>

          <h2 className="font-casino text-base sm:text-xl font-black tracking-wider text-center casino-gold-text drop-shadow-[0_2px_10px_rgba(250,204,21,0.35)]">
            PULSO 777 NEON
          </h2>

          <button
            type="button"
            onClick={() => setShowPaytable((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D4A853]/35 bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-[#FDE68A] hover:bg-black/65 cursor-pointer"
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
                <span className="flex items-center gap-1.5 font-semibold text-white">
                  <SlotSymbolSVG sym={s} size="sm" />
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
        <div className="relative mx-auto max-w-[660px] rounded-xl p-1.5 bg-gradient-to-b from-[#FEF08A] via-[#CA8A04] to-[#713F12] shadow-[0_12px_34px_rgba(0,0,0,0.88)]">
          <div
            style={{ height: `${CELL_H * 3}px` }}
            className="relative rounded-lg overflow-hidden bg-[#0E1015] grid grid-cols-5 gap-[5px] px-[5px] shadow-[inset_0_0_22px_rgba(0,0,0,0.92)]"
          >
            {/* Glowing Animated Payline Lasers */}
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
                    <g key={lineIdx} style={{ animation: 'casino-laser-pulse 0.85s ease-in-out infinite' }}>
                      <polyline
                        points={pts}
                        fill="none"
                        stroke={stroke}
                        strokeWidth="12"
                        strokeOpacity="0.32"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points={pts}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points={pts}
                        fill="none"
                        stroke={stroke}
                        strokeWidth="6"
                        strokeOpacity="0.85"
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
                  <motion.div
                    key={reel.spinId}
                    initial={{ y: reel.spinId === 0 ? 0 : startY }}
                    animate={{ y: 0 }}
                    transition={
                      reel.spinId === 0
                        ? { duration: 0 }
                        : {
                            duration: reel.durationSec,
                            ease: [0.16, 0.88, 0.24, 1.03],
                          }
                    }
                    className={cn('w-full', reel.spinning && 'blur-[0.8px]')}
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
                            isWinner && 'bg-amber-300/40'
                          )}
                        >
                          <SlotSymbolSVG sym={sym} isWinner={isWinner} />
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
                  'linear-gradient(115deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 34%, transparent 35%)',
              }}
            />
          </div>
        </div>

        {/* REAL SLOT CONTROL CONSOLE */}
        <div className="mt-4 rounded-xl border border-[#D4A853]/20 bg-[#0B0D12] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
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
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#FDE68A] via-[#F59E0B] to-[#B45309] px-6 py-2.5 text-xs sm:text-sm font-black text-[#120A05] shadow-[0_4px_18px_rgba(245,158,11,0.4)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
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
          <span className="text-sky-300">DIAMANTE = Comodín Wild</span>
          <span className="text-[#FACC15]">3+ RAYOS = 8 Giros Gratis 2x</span>
        </div>
      </div>
    </div>
  );
};
