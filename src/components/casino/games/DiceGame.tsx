import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeftRight, Dices } from 'lucide-react';
import { secureRandom } from '../../../services/slotsService';
import { cn, formatCurrency } from '../../../utils/formatters';
import type { InHouseGameProps } from './types';

const CHIPS = [1, 5, 10, 25, 50, 100];

export const DiceGame: React.FC<InHouseGameProps> = ({
  availableBalance,
  onDebit,
  onCredit,
  onInsufficientBalance,
}) => {
  const [bet, setBet] = useState<number>(10);
  const [target, setTarget] = useState<number>(50);
  const [condition, setCondition] = useState<'over' | 'under'>('over');
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [lastWon, setLastWon] = useState<boolean | null>(null);
  const [history, setHistory] = useState<{ roll: number; won: boolean }[]>([]);

  const winChance = useMemo(() => {
    return condition === 'over' ? Number((100 - target).toFixed(2)) : Number(target.toFixed(2));
  }, [condition, target]);

  const multiplier = useMemo(() => {
    if (winChance <= 0) return 1;
    return Number((99 / winChance).toFixed(4));
  }, [winChance]);

  const handleRoll = () => {
    if (bet < 1) return;
    if (availableBalance < bet) {
      onInsufficientBalance();
      return;
    }
    if (!onDebit(bet, 'Apuesta Dados Over/Under')) return;

    const roll = Number((secureRandom() * 100).toFixed(2));
    const won = condition === 'over' ? roll > target : roll < target;
    setLastRoll(roll);
    setLastWon(won);
    setHistory((prev) => [{ roll, won }, ...prev].slice(0, 14));

    if (won) {
      const payout = Number((bet * multiplier).toFixed(2));
      onCredit(payout, `Dados (${multiplier.toFixed(2)}x)`);
    }
  };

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
            value={bet || ''}
            onChange={(e) => setBet(Math.max(1, Number(e.target.value)))}
            className="w-full rounded-xl border border-[#2B3240] bg-[#0F1115] pl-7 pr-14 py-2.5 font-mono text-base font-extrabold text-white focus:border-[#00E676] focus:outline-none"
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
              onClick={() => setBet(c)}
              className={cn(
                'rounded-lg border py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer',
                bet === c
                  ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                  : 'border-[#262C38] bg-[#181B20] text-[#CBD3E1] hover:text-white'
              )}
            >
              ${c}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-[#242A36] bg-[#0F1115] p-3 flex items-center justify-between text-xs">
          <span className="text-[#8C95A6]">Pago si ganas</span>
          <span className="font-mono text-base font-black text-[#00E676]">
            {formatCurrency(bet * multiplier)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleRoll}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00E676] py-3.5 text-sm font-black text-[#08120C] shadow-[0_8px_24px_rgba(0,230,118,0.3)] hover:bg-[#22F08C] transition-colors cursor-pointer"
        >
          <Dices className="h-4 w-4" />
          Lanzar Dado ({formatCurrency(bet)})
        </button>
      </div>

      {/* Right Interactive Slider Board */}
      <div className="lg:col-span-8 rounded-2xl border border-[#252C38] bg-[#0B0E14] p-5 sm:p-6 flex flex-col justify-between gap-6 min-h-[340px]">
        {/* History */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {history.length === 0 ? (
            <span className="text-xs text-[#6E7687]">
              Desliza el objetivo para ajustar tu probabilidad y multiplicador
            </span>
          ) : (
            history.map((item, idx) => (
              <span
                key={idx}
                className={cn(
                  'shrink-0 rounded-lg px-2.5 py-1 font-mono text-xs font-black',
                  item.won
                    ? 'bg-[#00E676]/20 text-[#00E676]'
                    : 'bg-[#FF4D5E]/15 text-[#FF8A95]'
                )}
              >
                {item.roll.toFixed(2)}
              </span>
            ))
          )}
        </div>

        {/* Visual Roll Result + Slider */}
        <div className="space-y-6 my-auto">
          <div className="text-center">
            <span className="text-[11px] uppercase tracking-wider font-bold text-[#7D8597]">
              Resultado del Dado (0.00 – 99.99)
            </span>
            <motion.div
              key={lastRoll ?? 'idle'}
              initial={{ scale: 0.85, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              className={cn(
                'mt-1 font-mono text-5xl sm:text-6xl font-black tabular-nums',
                lastWon === true
                  ? 'text-[#00E676]'
                  : lastWon === false
                  ? 'text-[#FF4D5E]'
                  : 'text-white'
              )}
            >
              {lastRoll !== null ? lastRoll.toFixed(2) : '50.00'}
            </motion.div>
          </div>

          {/* Colored Probability Track */}
          <div className="relative pt-7 pb-2">
            {lastRoll !== null && (
              <motion.div
                animate={{ left: `${Math.min(98, Math.max(2, lastRoll))}%` }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                className={cn(
                  'absolute top-0 -translate-x-1/2 rounded-md px-2 py-0.5 font-mono text-[11px] font-black shadow-lg',
                  lastWon ? 'bg-[#00E676] text-[#08120C]' : 'bg-[#FF4D5E] text-white'
                )}
              >
                {lastRoll.toFixed(2)}
              </motion.div>
            )}

            <div className="h-4 w-full rounded-full overflow-hidden flex border border-white/10">
              <div
                style={{ width: `${target}%` }}
                className={cn(
                  'h-full transition-all',
                  condition === 'under' ? 'bg-[#00E676]' : 'bg-[#FF4D5E]/80'
                )}
              />
              <div
                style={{ width: `${100 - target}%` }}
                className={cn(
                  'h-full transition-all',
                  condition === 'over' ? 'bg-[#00E676]' : 'bg-[#FF4D5E]/80'
                )}
              />
            </div>

            <input
              type="range"
              min={5}
              max={95}
              step={1}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-full -mt-4 relative z-10 opacity-0 h-5 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] font-mono text-[#6E7687] mt-1.5">
              <span>0</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#242B37] bg-[#14171D] p-3">
            <span className="text-[10px] font-bold text-[#7D8597] block">Multiplicador</span>
            <span className="font-mono text-lg font-black text-[#00E676]">
              {multiplier.toFixed(2)}x
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCondition((c) => (c === 'over' ? 'under' : 'over'))}
            className="rounded-xl border border-[#2A3342] bg-[#181C24] hover:border-[#00E676]/50 p-3 text-left transition-colors cursor-pointer"
          >
            <span className="text-[10px] font-bold text-[#7D8597] flex items-center justify-between">
              {condition === 'over' ? 'Mayor que' : 'Menor que'}
              <ArrowLeftRight className="h-3 w-3 text-[#FFB300]" />
            </span>
            <span className="font-mono text-lg font-black text-white">
              {condition === 'over' ? `> ${target.toFixed(2)}` : `< ${target.toFixed(2)}`}
            </span>
          </button>

          <div className="rounded-xl border border-[#242B37] bg-[#14171D] p-3">
            <span className="text-[10px] font-bold text-[#7D8597] block">Probabilidad</span>
            <span className="font-mono text-lg font-black text-sky-400">
              {winChance.toFixed(0)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
