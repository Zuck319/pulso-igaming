import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, ShieldCheck } from 'lucide-react';
import { secureRandom } from '../../../services/slotsService';
import { casinoSounds } from '../../../utils/casinoSounds';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

type Difficulty = 'easy' | 'medium' | 'hard' | 'daredevil';

const DIFFICULTIES: Record<
  Difficulty,
  { label: string; crashChance: number; color: string; desc: string }
> = {
  easy: { label: 'Fácil', crashChance: 0.12, color: 'text-[#00E676]', desc: '12% tráfico / carril' },
  medium: { label: 'Medio', crashChance: 0.22, color: 'text-sky-400', desc: '22% tráfico / carril' },
  hard: { label: 'Difícil', crashChance: 0.35, color: 'text-[#FFB300]', desc: '35% tráfico / carril' },
  daredevil: { label: 'Extremo', crashChance: 0.5, color: 'text-[#FF4D5E]', desc: '50% tráfico · 1.98x' },
};

const TOTAL_LANES = 10;
const CHIPS = [1, 5, 10, 25, 50, 100];
const CAR_COLORS = ['#EF4444', '#3B82F6', '#F59E0B', '#10B981', '#A855F7', '#EC4899'];

function laneMultiplier(lane: number, crashChance: number): number {
  if (lane <= 0) return 1;
  const surviveProb = Math.pow(1 - crashChance, lane);
  return Number((0.99 / surviveProb).toFixed(2));
}

const TopDownCarSVG: React.FC<{ color: string; goingDown: boolean }> = ({ color, goingDown }) => (
  <svg
    viewBox="0 0 44 82"
    className={cn('w-9 h-16 drop-shadow-[0_6px_10px_rgba(0,0,0,0.65)]', !goingDown && 'rotate-180')}
  >
    {/* Headlight Beams */}
    <polygon points="8,76 2,82 18,82 15,76" fill="rgba(254,240,138,0.45)" />
    <polygon points="29,76 26,82 42,82 36,76" fill="rgba(254,240,138,0.45)" />
    {/* Tires */}
    <rect x="3" y="14" width="5" height="14" rx="2" fill="#0F172A" />
    <rect x="36" y="14" width="5" height="14" rx="2" fill="#0F172A" />
    <rect x="3" y="52" width="5" height="14" rx="2" fill="#0F172A" />
    <rect x="36" y="52" width="5" height="14" rx="2" fill="#0F172A" />
    {/* Chassis */}
    <rect x="6" y="6" width="32" height="68" rx="9" fill={color} stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
    {/* Windshield & Roof */}
    <rect x="10" y="20" width="24" height="34" rx="5" fill="#0F172A" opacity="0.82" />
    <rect x="12" y="25" width="20" height="20" rx="3" fill={color} opacity="0.92" />
    {/* Taillights (top) & Headlights (bottom) */}
    <rect x="9" y="6" width="8" height="3" rx="1" fill="#FF4D5E" />
    <rect x="27" y="6" width="8" height="3" rx="1" fill="#FF4D5E" />
    <rect x="9" y="71" width="8" height="3" rx="1" fill="#FEF08A" />
    <rect x="27" y="71" width="8" height="3" rx="1" fill="#FEF08A" />
  </svg>
);

const ChickenSVG: React.FC<{ crashed?: boolean }> = ({ crashed }) => (
  <svg viewBox="0 0 48 48" className="w-11 h-11 drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]">
    {crashed ? (
      <g>
        <circle cx="24" cy="24" r="18" fill="rgba(255,77,94,0.35)" />
        <path d="M12 14 L20 22 M36 14 L28 22 M14 34 L22 26 M34 34 L26 26" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
        <circle cx="24" cy="24" r="9" fill="#FFFFFF" />
        <text x="24" y="28" textAnchor="middle" fontSize="12" fontWeight="900" fill="#EF4444">X</text>
      </g>
    ) : (
      <g>
        {/* Ground shadow */}
        <ellipse cx="24" cy="42" rx="12" ry="3.5" fill="rgba(0,0,0,0.45)" />
        {/* Legs */}
        <line x1="20" y1="34" x2="18" y2="41" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="28" y1="34" x2="30" y2="41" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        {/* Body */}
        <ellipse cx="23" cy="26" rx="12" ry="11" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
        {/* Wing */}
        <ellipse cx="19" cy="27" rx="5.5" ry="4" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
        {/* Red Comb */}
        <path d="M21 12 C21 8, 25 8, 25 12 C27 9, 30 11, 28 15 L20 15 Z" fill="#EF4444" />
        {/* Eye */}
        <circle cx="28" cy="21" r="2.2" fill="#0F172A" />
        <circle cx="28.7" cy="20.3" r="0.7" fill="#FFFFFF" />
        {/* Beak */}
        <polygon points="34,22 41,24.5 34,27" fill="#F59E0B" />
        {/* Wattle */}
        <circle cx="33" cy="28" r="2.3" fill="#EF4444" />
      </g>
    )}
  </svg>
);

export const ChickenCrossGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [phase, setPhase] = useState<'idle' | 'playing' | 'splat' | 'cashed'>('idle');
  const [activeBet, setActiveBet] = useState<number>(0);
  const [currentLane, setCurrentLane] = useState<number>(0);
  const [hitLane, setHitLane] = useState<number | null>(null);
  const [lastWin, setLastWin] = useState<number>(0);

  const cfg = DIFFICULTIES[difficulty];
  const currentMult = useMemo(
    () => laneMultiplier(currentLane, cfg.crashChance),
    [currentLane, cfg.crashChance]
  );
  const nextMult = useMemo(
    () => laneMultiplier(currentLane + 1, cfg.crashChance),
    [currentLane, cfg.crashChance]
  );

  const handleStart = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, `Apuesta Pollo Cruza la Calle (${cfg.label})`)) return;

    casinoSounds.chip();
    setActiveBet(bet);
    setCurrentLane(0);
    setHitLane(null);
    setLastWin(0);
    setPhase('playing');
  };

  const handleCrossNextLane = () => {
    if (phase !== 'playing') return;
    const nextLane = currentLane + 1;
    const roll = secureRandom();

    if (roll < cfg.crashChance) {
      casinoSounds.pop();
      setCurrentLane(nextLane);
      setHitLane(nextLane);
      setPhase('splat');
      return;
    }

    casinoSounds.hop();
    setCurrentLane(nextLane);
    if (nextLane >= TOTAL_LANES) {
      const maxMult = laneMultiplier(TOTAL_LANES, cfg.crashChance);
      const payout = Number((activeBet * maxMult).toFixed(2));
      casinoSounds.bigWin();
      onCredit(payout, `Pollo Cruza la Calle (${maxMult.toFixed(2)}x)`);
      setLastWin(payout);
      setPhase('cashed');
    }
  };

  const handleCashOut = () => {
    if (phase !== 'playing' || currentLane === 0) return;
    const payout = Number((activeBet * currentMult).toFixed(2));
    casinoSounds.win();
    onCredit(payout, `Pollo Cruza la Calle (${currentMult.toFixed(2)}x)`);
    setLastWin(payout);
    setPhase('cashed');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Controls */}
      <div className="lg:col-span-4 rounded-2xl border border-[#252C38] bg-[#14171D] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#9BA3B4]">
            Apuesta (MXN)
          </span>
          <span className="font-mono text-xs font-bold text-[#00E676]">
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
              onClick={() => {
                casinoSounds.chip();
                setBet(c);
              }}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer disabled:opacity-40',
                bet === c
                  ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                  : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1]'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#9BA3B4] block">Dificultad del Tráfico</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                disabled={phase === 'playing'}
                onClick={() => setDifficulty(d)}
                className={cn(
                  'rounded-xl border p-2 text-left transition-all cursor-pointer disabled:opacity-40',
                  difficulty === d
                    ? 'border-[#FFB300] bg-[#FFB300]/15 text-white'
                    : 'border-[#252B37] bg-[#0F1115] text-[#8C95A6]'
                )}
              >
                <span className={cn('block text-xs font-black', DIFFICULTIES[d].color)}>
                  {DIFFICULTIES[d].label}
                </span>
                <span className="text-[10px] text-[#7D8597]">{DIFFICULTIES[d].desc}</span>
              </button>
            ))}
          </div>
        </div>

        {phase === 'playing' ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleCrossNextLane}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
            >
              Saltar al Carril #{currentLane + 1} ({nextMult.toFixed(2)}x)
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={currentLane === 0}
              onClick={handleCashOut}
              className="w-full rounded-xl bg-[#FFB300] py-3 text-xs sm:text-sm font-black text-[#08120C] hover:brightness-110 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {currentLane === 0
                ? 'Cruza 1 carril para retirar'
                : `Retirar ${formatCurrency(activeBet * currentMult)} (${currentMult.toFixed(2)}x)`}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleStart}
            className="w-full rounded-xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            Iniciar Cruce ({formatCurrency(bet)})
          </button>
        )}
      </div>

      {/* Right Highway Visual Stage */}
      <div className="lg:col-span-8 rounded-2xl border border-[#252C38] bg-[#0C1018] p-4 flex flex-col justify-between gap-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
            <ShieldCheck className="h-4 w-4 text-[#00E676]" />
            Autopista PULSO · Carril {currentLane} / {TOTAL_LANES}
          </span>
          {phase === 'cashed' && (
            <span className="rounded-lg bg-[#00E676]/20 border border-[#00E676]/45 px-3 py-1 text-xs font-black text-[#00E676]">
              ¡Pollo a salvo! Ganaste {formatCurrency(lastWin)} ({currentMult.toFixed(2)}x)
            </span>
          )}
          {phase === 'splat' && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FF4D5E]/20 border border-[#FF4D5E]/45 px-3 py-1 text-xs font-black text-[#FF8A95]">
              <Flame className="h-3.5 w-3.5" /> ¡Atropellado en el carril #{hitLane}!
            </span>
          )}
        </div>

        <div className="overflow-x-auto no-scrollbar pb-1">
          <div className="min-w-[680px] grid grid-cols-11 h-[310px] rounded-2xl overflow-hidden border-2 border-[#2A3242] shadow-2xl">
            {/* Green Grass Sidewalk Start */}
            <div className="relative bg-gradient-to-b from-[#0F5132] via-[#146C43] to-[#0D462B] border-r-4 border-slate-300/80 flex flex-col items-center justify-between py-3 px-1">
              <span className="rounded bg-black/50 px-1.5 py-0.5 text-[8px] font-black uppercase text-emerald-200">
                BANQUETA
              </span>
              {currentLane === 0 && (
                <motion.div
                  animate={{ y: [0, -7, 0] }}
                  transition={{ duration: 0.75, repeat: Infinity }}
                >
                  <ChickenSVG />
                </motion.div>
              )}
              <span className="font-mono text-[10px] font-black text-emerald-200">1.00x</span>
            </div>

            {/* 10 Realistic Asphalt Lanes */}
            {Array.from({ length: TOTAL_LANES }).map((_, idx) => {
              const laneNum = idx + 1;
              const mult = laneMultiplier(laneNum, cfg.crashChance);
              const passed = currentLane >= laneNum && hitLane !== laneNum;
              const isCurrent = currentLane === laneNum;
              const isNext = phase === 'playing' && currentLane + 1 === laneNum;
              const isHit = hitLane === laneNum;
              const carColor = CAR_COLORS[idx % CAR_COLORS.length];
              const goingDown = idx % 2 === 0;

              return (
                <button
                  key={laneNum}
                  type="button"
                  disabled={!isNext}
                  onClick={handleCrossNextLane}
                  className={cn(
                    'relative border-r border-dashed border-amber-300/35 flex flex-col items-center justify-between py-3 px-1 overflow-hidden transition-all',
                    isHit
                      ? 'bg-[#361219]'
                      : passed
                      ? 'bg-[#172822]'
                      : isNext
                      ? 'bg-[#232A38] hover:bg-[#2C3547] cursor-pointer shadow-[inset_0_0_24px_rgba(255,179,0,0.28)]'
                      : 'bg-[#181C24]'
                  )}
                >
                  {/* Animated Top-Down SVG Car with Headlights */}
                  {!passed && (
                    <motion.div
                      animate={
                        isHit
                          ? { y: 105 }
                          : { y: goingDown ? [-85, 340] : [340, -85] }
                      }
                      transition={
                        isHit
                          ? { duration: 0.18 }
                          : {
                              duration: 1.85 + (idx % 3) * 0.55,
                              repeat: Infinity,
                              ease: 'linear',
                              delay: idx * 0.22,
                            }
                      }
                      className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
                    >
                      <TopDownCarSVG color={carColor} goingDown={goingDown} />
                    </motion.div>
                  )}

                  {/* Safe Traffic Barrier if Passed */}
                  <div className="relative z-10">
                    {passed ? (
                      <div className="rounded bg-[#00E676] px-1.5 py-0.5 text-[8px] font-black text-[#08120C] shadow">
                        SEGURO
                      </div>
                    ) : (
                      <span className="rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#9BA3B4]">
                        #{laneNum}
                      </span>
                    )}
                  </div>

                  {/* Center Manhole / Chicken */}
                  <div className="relative z-10 flex items-center justify-center h-12">
                    {isCurrent ? (
                      <motion.div
                        initial={{ scale: 0.5, y: -16 }}
                        animate={{ scale: 1, y: 0 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                      >
                        <ChickenSVG crashed={isHit} />
                      </motion.div>
                    ) : (
                      <div
                        className={cn(
                          'h-10 w-10 rounded-full border-2 flex items-center justify-center font-mono text-[9px] font-black shadow-inner transition-all',
                          passed
                            ? 'border-[#00E676] bg-[#00E676]/20 text-[#00E676]'
                            : isNext
                            ? 'border-[#FFB300] bg-[#FFB300]/25 text-[#FFE082] animate-pulse'
                            : 'border-white/15 bg-black/45 text-[#9BA3B4]'
                        )}
                      >
                        {mult}x
                      </div>
                    )}
                  </div>

                  {/* Bottom Multiplier Tag */}
                  <span
                    className={cn(
                      'relative z-10 rounded px-1.5 py-0.5 font-mono text-[9px] font-black',
                      passed
                        ? 'bg-[#00E676] text-[#08120C]'
                        : isNext
                        ? 'bg-[#FFB300] text-[#08120C]'
                        : 'bg-black/65 text-[#CBD3E1]'
                    )}
                  >
                    {mult}x
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
