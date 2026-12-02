import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, ShieldCheck } from 'lucide-react';
import { secureRandom } from '../../../services/slotsService';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

type Difficulty = 'easy' | 'medium' | 'hard' | 'daredevil';

const DIFFICULTIES: Record<
  Difficulty,
  { label: string; crashChance: number; color: string; desc: string }
> = {
  easy: { label: 'Fácil', crashChance: 0.12, color: 'text-[#00E676]', desc: '12% tráfico por carril' },
  medium: { label: 'Medio', crashChance: 0.22, color: 'text-sky-400', desc: '22% tráfico por carril' },
  hard: { label: 'Difícil', crashChance: 0.35, color: 'text-[#FFB300]', desc: '35% tráfico por carril' },
  daredevil: { label: 'Extremo', crashChance: 0.5, color: 'text-[#FF4D5E]', desc: '50% tráfico · 1.98x/carril' },
};

const TOTAL_LANES = 10;
const CHIPS = [1, 5, 10, 25, 50, 100];
const CAR_ICONS = ['🚗', '🚕', '🚙', '🚐', '🏎️', '🚚'];

function laneMultiplier(lane: number, crashChance: number): number {
  if (lane <= 0) return 1;
  const surviveProb = Math.pow(1 - crashChance, lane);
  return Number((0.99 / surviveProb).toFixed(2));
}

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
  const [currentLane, setCurrentLane] = useState<number>(0); // 0 = sidewalk, 1..10 = lanes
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
      // Hit by a car on nextLane!
      setCurrentLane(nextLane);
      setHitLane(nextLane);
      setPhase('splat');
      return;
    }

    setCurrentLane(nextLane);
    if (nextLane >= TOTAL_LANES) {
      const maxMult = laneMultiplier(TOTAL_LANES, cfg.crashChance);
      const payout = Number((activeBet * maxMult).toFixed(2));
      onCredit(payout, `Pollo Cruza la Calle (${maxMult.toFixed(2)}x)`);
      setLastWin(payout);
      setPhase('cashed');
    }
  };

  const handleCashOut = () => {
    if (phase !== 'playing' || currentLane === 0) return;
    const payout = Number((activeBet * currentMult).toFixed(2));
    onCredit(payout, `Pollo Cruza la Calle (${currentMult.toFixed(2)}x)`);
    setLastWin(payout);
    setPhase('cashed');
  };

  return (
    <div className="space-y-4">
      {/* Controls & Difficulty */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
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
                onClick={() => setBet(c)}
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
                Cruzar Carril #{currentLane + 1} ({nextMult.toFixed(2)}x)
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

        {/* Highway Visual Arena */}
        <div className="lg:col-span-8 rounded-2xl border border-[#252C38] bg-[#11161F] p-4 flex flex-col justify-between gap-3 overflow-hidden">
          {/* Status Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
              <ShieldCheck className="h-4 w-4 text-[#00E676]" />
              Carril {currentLane} / {TOTAL_LANES}
            </span>
            {phase === 'cashed' && (
              <span className="rounded-lg bg-[#00E676]/20 border border-[#00E676]/45 px-3 py-1 text-xs font-black text-[#00E676]">
                🐔 ¡Pollo a salvo! Ganaste {formatCurrency(lastWin)} ({currentMult.toFixed(2)}x)
              </span>
            )}
            {phase === 'splat' && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FF4D5E]/20 border border-[#FF4D5E]/45 px-3 py-1 text-xs font-black text-[#FF8A95]">
                <Flame className="h-3.5 w-3.5" /> ¡CRASH en el carril #{hitLane}!
              </span>
            )}
          </div>

          {/* Multi-Lane Asphalt Road */}
          <div className="overflow-x-auto no-scrollbar pb-2">
            <div className="min-w-[660px] grid grid-cols-11 gap-1.5 h-[270px]">
              {/* Sidewalk Start */}
              <div className="relative rounded-xl bg-emerald-950/70 border border-emerald-500/30 flex flex-col items-center justify-between py-3 px-1">
                <span className="text-[9px] font-black uppercase text-emerald-300">INICIO</span>
                {currentLane === 0 && (
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 0.7, repeat: Infinity }}
                    className="text-3xl select-none"
                  >
                    🐔
                  </motion.div>
                )}
                <span className="font-mono text-[10px] font-bold text-emerald-300">1.00x</span>
              </div>

              {/* 10 Traffic Lanes */}
              {Array.from({ length: TOTAL_LANES }).map((_, idx) => {
                const laneNum = idx + 1;
                const mult = laneMultiplier(laneNum, cfg.crashChance);
                const passed = currentLane >= laneNum && hitLane !== laneNum;
                const isCurrent = currentLane === laneNum;
                const isNext = phase === 'playing' && currentLane + 1 === laneNum;
                const isHit = hitLane === laneNum;
                const carIcon = CAR_ICONS[idx % CAR_ICONS.length];

                return (
                  <button
                    key={laneNum}
                    type="button"
                    disabled={!isNext}
                    onClick={handleCrossNextLane}
                    className={cn(
                      'relative rounded-xl border-x border-dashed flex flex-col items-center justify-between py-2.5 px-1 overflow-hidden transition-all',
                      isHit
                        ? 'bg-[#3B1117] border-[#FF4D5E]'
                        : passed
                        ? 'bg-[#122620] border-[#00E676]/50'
                        : isNext
                        ? 'bg-[#252C3B] border-[#FFB300] hover:bg-[#2E384B] cursor-pointer ring-1 ring-[#FFB300]/50'
                        : 'bg-[#1B202B] border-white/15'
                    )}
                  >
                    {/* Animated Moving Car (only on unpassed lanes or the lane that hit the chicken) */}
                    {!passed && (
                      <motion.div
                        animate={
                          isHit
                            ? { y: 95 }
                            : { y: idx % 2 === 0 ? [-45, 290] : [290, -45] }
                        }
                        transition={
                          isHit
                            ? { duration: 0.2 }
                            : {
                                duration: 2.1 + (idx % 3) * 0.65,
                                repeat: Infinity,
                                ease: 'linear',
                                delay: idx * 0.25,
                              }
                        }
                        className="pointer-events-none absolute top-0 text-xl opacity-85 select-none"
                      >
                        {carIcon}
                      </motion.div>
                    )}

                    {/* Top Lane Badge */}
                    <span className="relative z-10 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] font-black text-white">
                      #{laneNum}
                    </span>

                    {/* Chicken or Safe Cone */}
                    <div className="relative z-10 flex items-center justify-center h-10">
                      {isCurrent && (
                        <motion.span
                          initial={{ scale: 0.6, y: -12 }}
                          animate={{ scale: 1, y: 0 }}
                          className="text-3xl select-none drop-shadow-lg"
                        >
                          {isHit ? '💥' : '🐔'}
                        </motion.span>
                      )}
                      {passed && !isCurrent && (
                        <span className="text-lg opacity-85" title="Carril asegurado">
                          🚧
                        </span>
                      )}
                    </div>

                    {/* Multiplier Pill */}
                    <span
                      className={cn(
                        'relative z-10 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black',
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
    </div>
  );
};
